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
  const bytes = new Uint8Array(2048);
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
export async function recover(req: Request) {
  if (req.headers.get('origin') !== origin) return response(403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return response(405);
  if (!service || !anon || !base) return response(503);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return response(415);
  let body;
  try {
    body = await read(req);
  } catch {
    return response(400);
  }
  const issue = body?.action === 'issue';
  if (
    (!issue && body?.action !== 'reset') || typeof body.nickname !== 'string' ||
    typeof body.password !== 'string'
  ) return response(400);
  const nick = body.nickname.trim().normalize('NFC').toLowerCase(), password = body.password;
  if (
    !/^([a-z0-9][a-z0-9_.-]{2,23}|[а-яё0-9][а-яё0-9_.-]{2,23})$/.test(nick) || !/[a-zа-яё]/.test(nick)
  ) return response(400);
  if (!password || enc.encode(password).length > 72 || (!issue && Array.from(password).length < 10)) {
    return response(422);
  }
  const code = issue
    ? hex(crypto.getRandomValues(new Uint8Array(20)))
    : String(body.code ?? '').replace(/[\s-]/g, '').toLowerCase();
  if (!/^[a-f0-9]{40}$/.test(code)) return response(400);
  const start = Date.now();
  const denied = async () => {
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 700 - (Date.now() - start))));
    return response(400, { code: 'invalid' });
  };
  try {
    // Resolve the original immutable nickname, never a public profile display name.
    const addr = req.headers.get('x-real-ip') ||
      req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
    const network = /^[0-9a-f:.]{2,64}$/i.test(addr) ? addr : 'unknown';
    const quota = await call('/rest/v1/rpc/foxie_nick_attempt_v1', service, {
      p_action: 'login',
      p_nick: nick,
      p_network: await digest(service + ':' + network),
    });
    if (!quota.ok) return response(503);
    const row = await quota.json();
    if (row?.state === 'limited') return response(429);
    const email = row?.alias;
    if (row?.state !== 'ok' || !/^nick-[0-9a-f]{32}@accounts\.miafan\.invalid$/.test(email)) {
      return denied();
    }
    let owner = null;
    if (issue) {
      const auth = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i);
      if (!auth) return denied();
      const user = await call('/auth/v1/user', anon, undefined, auth[1], 'GET');
      if (!user.ok) return denied();
      const u = await user.json();
      if (!u?.id || u.email !== email || u.app_metadata?.foxie_nickname !== true) return denied();
      // Require the current password as well as a matching authenticated session.
      const proof = await call('/auth/v1/token?grant_type=password', anon, { email, password });
      if (proof.status === 429) return response(429);
      if (!proof.ok) return denied();
      const fresh = await proof.json();
      if (fresh?.user?.id !== u.id || !fresh.access_token) return denied();
      const done = await call('/auth/v1/logout?scope=local', anon, undefined, fresh.access_token);
      if (!done.ok) return response(503);
      owner = u.id;
    }
    const rpc = '/rest/v1/rpc/foxie_reader_recovery_v1';
    const fields = {
      p_alias: email,
      p_digest: await digest('FOXIE:recovery:v1:' + email + ':' + code),
      p_issue_for: owner,
    };
    const result = await call(rpc, service, { ...fields, p_rejected_for: null });
    if (!result.ok) return response(503);
    const id = await result.json();
    if (typeof id !== 'string' || !/^([a-f0-9]{8})-([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) {
      return denied();
    }
    if (issue) return id === owner ? response(200, { code: code.match(/.{5}/g)!.join('-') }) : denied();
    // No session is created on reset. Never return Auth records to the caller.
    const updated = await call('/auth/v1/admin/users/' + id, service, { password }, service, 'PUT');
    if (updated.status === 422 || updated.status === 400) {
      // Fail closed on network errors or an ambiguous write. Never revive a rotated code.
      const reason = await updated.json();
      if (['weak_password', 'same_password'].includes(reason?.error_code)) {
        const restored = await call(rpc, service, { ...fields, p_rejected_for: id });
        if (restored.ok && await restored.json() === id) return response(422);
      }
    }
    if (!updated.ok) return response(503);
    return response(200, { changed: true });
  } catch {
    return response(503);
  }
}
