const origin = 'https://miafan.ru';
const base = Deno.env.get('SUPABASE_URL')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
  'Vary': 'Origin',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json',
  'X-Content-Type-Options': 'nosniff',
};
const response = (status: number, body: object = {}) =>
  new Response(JSON.stringify(body), { status, headers });
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const enc = new TextEncoder();
const digest = async (value: string) =>
  hex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(value))));
const call = (path: string, key: string, body?: object, token = key, method = 'POST') =>
  fetch(base + path, {
    method,
    headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
  });
async function read(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) throw Error();
  const bytes = new Uint8Array(6144);
  let used = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes.set(value, used);
      used += value.length;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, used)));
}
const app = Deno.env.get('VK_PILOT_APP_ID') || '';
const secret = Deno.env.get('VK_PILOT_STATE_SECRET') || '';
const callback = origin + '/vk-donut-pilot/';
const uuid = (s: unknown) =>
  typeof s === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s);
const b64 = (buffer: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer))).replaceAll('+', '-').replaceAll('/', '_').replace(
    /=+$/,
    '',
  );
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)).buffer);
async function verifier(invitation: string, browser: string, state: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return b64(
    await crypto.subtle.sign(
      'HMAC',
      key,
      enc.encode(JSON.stringify(['reader-recovery-v1', app, callback, invitation, browser, state])),
    ),
  );
}
async function rpc(args: object) {
  const r = await call('/rest/v1/rpc/foxie_vk_reset_v1', service, args);
  if (!r.ok) throw Error();
  return await r.json();
}
async function manual(args: object) {
  const r = await call('/rest/v1/rpc/foxie_manual_reset_v1', service, args);
  if (!r.ok) throw Error();
  return await r.json();
}
async function vk(path: string, params: Record<string, string>, body: Record<string, string>) {
  const r = await fetch(
    'https://id.vk.ru/oauth2/' + path + '?' + new URLSearchParams({ client_id: app, ...params }),
    {
      method: 'POST',
      body: new URLSearchParams(body),
      redirect: 'error',
      signal: AbortSignal.timeout(7000),
    },
  );
  if (!r.ok) return null;
  const data = await r.json();
  return data?.error ? null : data;
}
export async function recoverVK(req: Request) {
  if (req.headers.get('origin') !== origin) return response(403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST' || req.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return response(400);
  }
  if (!base || !service || !anon) return response(503);
  let b;
  try {
    b = await read(req);
  } catch {
    return response(400);
  }
  const op = b?.op, invitation = b?.invitation;
  const enabled = /^[1-9]\d+$/.test(app) && secret.length >= 64 &&
    Deno.env.get('VK_PILOT_ENABLED') === '1';
  try {
    if (['status', 'revoke', 'invite', 'cancel', 'manual_status', 'manual_issue', 'manual_revoke'].includes(op)) {
      const jwt = req.headers.get('authorization')?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/)?.[1];
      if (!jwt || !uuid(b.target)) return response(403);
      const auth = await call('/auth/v1/user', anon, undefined, jwt, 'GET');
      if (!auth.ok) return response(403);
      const actor = (await auth.json()).id;
      const sid =
        JSON.parse(atob(jwt.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'))).session_id;
      if (!uuid(actor) || !uuid(sid)) return response(403);
      if (op.startsWith('manual_')) {
        const code = op === 'manual_issue' ? hex(crypto.getRandomValues(new Uint8Array(20))) : null;
        const data = await manual({
          op: op.slice(7), actor, sid, target: b.target,
          proof: code ? await digest('FOXIE:studio-reset:v1:' + code) : null,
        });
        if (!data) return response(403);
        return response(200, code ? { ...data, code: code.match(/.{5}/g)!.join('-') } : data);
      }
      if (op === 'invite' && !enabled) return response(503);
      if (op === 'cancel' && !uuid(invitation)) return response(400);
      const data = await rpc({
        op,
        actor,
        sid,
        target: b.target,
        invitation: op === 'cancel' ? invitation : null,
      });
      return data ? response(200, { ...data, enabled }) : response(403);
    }
    if (op === 'manual_consume' || op === 'manual_login') {
      const code = typeof b.code === 'string' ? b.code.replace(/[\s-]/g, '').toLowerCase() : '';
      if (!/^[a-f0-9]{40}$/.test(code)) return response(400);
      if (op === 'manual_consume' && (typeof b.password !== 'string' ||
          Array.from(b.password).length < 10 || enc.encode(b.password).length > 72)) return response(422);
      const proof = await digest('FOXIE:studio-reset:v1:' + code);
      const record = await manual({ op: 'consume', proof });
      if (!uuid(record?.reader)) return response(403);
      if (op === 'manual_login') {
        // Only the atomic redemption above selects the account. Never trust a client email or ID.
        const user = await call('/auth/v1/admin/users/' + record.reader, service, undefined, service, 'GET');
        if (!user.ok) return response(503);
        const account = await user.json();
        if (account?.id !== record.reader || account.app_metadata?.foxie_nickname !== true ||
            !/^nick-[a-f0-9]{32}@accounts\.miafan\.invalid$/.test(account.email) ||
            !account.email_confirmed_at) return response(403);
        const issued = await call('/auth/v1/admin/generate_link', service, {
          type: 'magiclink', email: account.email,
        });
        if (!issued.ok) return response(503);
        const link = await issued.json();
        if (link?.id !== record.reader || link.verification_type !== 'magiclink' ||
            typeof link.hashed_token !== 'string' || !link.hashed_token) return response(503);
        const verified = await call('/auth/v1/verify', anon, {
          type: 'magiclink', token_hash: link.hashed_token,
        });
        if (!verified.ok) return response(503);
        const session = await verified.json();
        if (session?.user?.id !== record.reader || !session.access_token ||
            !session.refresh_token || !(session.expires_in > 0)) return response(503);
        return response(200, {
          access_token: session.access_token, refresh_token: session.refresh_token,
          expires_in: session.expires_in,
        });
      }
      const updated = await call('/auth/v1/admin/users/' + record.reader, service,
        { password: b.password }, service, 'PUT');
      if (updated.ok) {
        await manual({ op: 'changed', proof });
        const account = await updated.json();
        const nickname = account?.id === record.reader ? account.user_metadata?.name : undefined;
        return response(200, { changed: true,
          nickname: typeof nickname === 'string' && /^[a-zа-яё0-9_.-]{3,24}$/i.test(nickname)
            ? nickname : undefined,
        });
      }
      if ([400, 422].includes(updated.status)) {
        const reason = await updated.json();
        if (['weak_password', 'same_password'].includes(reason?.error_code) &&
            (await manual({ op: 'rejected', proof }))?.ok) return response(422);
      }
      return response(503);
    }
    if (!enabled) return response(503);
    if (!uuid(invitation)) return response(400);
    if (op === 'consume') {
      if (typeof b.ticket !== 'string' || !/^[-\w]{43}$/.test(b.ticket)) return response(400);
      if (
        typeof b.password !== 'string' || Array.from(b.password).length < 10 ||
        enc.encode(b.password).length > 72
      ) return response(422);
      const proof = await digest(b.ticket);
      const record = await rpc({ op, invitation, proof });
      if (!uuid(record?.reader)) return response(403);
      const updated = await call(
        '/auth/v1/admin/users/' + record.reader,
        service,
        { password: b.password },
        service,
        'PUT',
      );
      if (updated.ok) {
        await rpc({ op: 'changed', invitation, proof });
        return response(200, { changed: true });
      }
      if ([400, 422].includes(updated.status)) {
        const reason = await updated.json();
        if (
          ['weak_password', 'same_password'].includes(reason?.error_code) &&
          (await rpc({ op: 'rejected', invitation, proof }))?.ok
        ) return response(422);
      }
      return response(503);
    }
    if (
      !['start', 'verify'].includes(op) || typeof b.browser !== 'string' ||
      !/^[a-f0-9]{64}$/.test(b.browser)
    ) return response(400);
    if (!(await rpc({ op: 'start', invitation }))?.ok) return response(403);
    if (op === 'start') {
      const state = 'fr1_' + random();
      const challenge = b64(
        await crypto.subtle.digest('SHA-256', enc.encode(await verifier(invitation, b.browser, state))),
      );
      const q = new URLSearchParams({
        response_type: 'code',
        client_id: app,
        redirect_uri: callback,
        code_challenge_method: 'S256',
        code_challenge: challenge,
        state,
      });
      return response(200, { url: 'https://id.vk.ru/authorize?' + q, state });
    }
    const { state, code, deviceId } = b;
    if (
      typeof state !== 'string' || !/^fr1_[\w-]{43}$/.test(state) || typeof code !== 'string' || !code ||
      code.length > 2048 ||
      typeof deviceId !== 'string' || !deviceId || deviceId.length > 512
    ) return response(400);
    const token = await vk('auth', {
      grant_type: 'authorization_code',
      redirect_uri: callback,
      code_verifier: await verifier(invitation, b.browser, state),
      state,
      device_id: deviceId,
    }, { code });
    if (!token?.access_token || token.state !== state || !/^\d{1,16}$/.test(String(token.user_id))) {
      return response(403);
    }
    const info = await vk('user_info', {}, { access_token: token.access_token });
    const identity = String(token.user_id);
    if (String(info?.user?.user_id) !== identity) return response(403);
    const ticket = random();
    const ok = await rpc({ op, invitation, vk: identity, proof: await digest(ticket) });
    return ok?.ok ? response(200, { ticket }) : response(403);
  } catch {
    return response(503);
  }
}
