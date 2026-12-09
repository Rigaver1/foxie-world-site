const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const digest = async value => b64(await crypto.subtle.digest('SHA-256', enc.encode(value)));
const postBound = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
const vkId = v => (typeof v === 'string' || (typeof v === 'number' && Number.isSafeInteger(v))) && /^[1-9]\d{0,15}$/.test(String(v)) ? String(v) : null;
const methodRoot = 'https://api.vk.com/method/';
const TTL = 600;
class PilotError extends Error {
  constructor(stage, http = 400) { super(stage); this.http = http; }
}
/** @typedef {{get:(user:string)=>Promise<string|null>,add:(user:string,id:string)=>Promise<boolean>,remove:(user:string)=>Promise<void>}} Links */
const noLinks = () => /** @type {Links | undefined} */(undefined);
export function createPilot({ clientId, groupId, redirect, secret, allowedUsers, fetcher = fetch, now = Date.now, links = noLinks() }) {
  const redirectUrl = new URL(redirect);
  if (!vkId(clientId) || !vkId(groupId) || redirectUrl.origin !== 'https://miafan.ru' || redirectUrl.pathname !== '/vk-donut-pilot/' ||
      redirectUrl.search || redirectUrl.hash || redirectUrl.username || redirectUrl.password || !/^[a-f0-9]{64,}$/i.test(secret) || !allowedUsers?.size) throw new Error('pilot_not_configured');
  const ownerId = '-' + groupId;
  const key = crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);
  async function sign(value) {
    return b64(await crypto.subtle.sign('HMAC', await key, enc.encode(value)));
  }
  async function verified(signature, value) {
    const bytes = Uint8Array.from(atob(signature.replaceAll('-','+').replaceAll('_','/')+'='), c=>c.charCodeAt(0));
    return crypto.subtle.verify('HMAC', await key, bytes, enc.encode(value));
  }
  function bound(user, session, value) {
    return JSON.stringify([String(clientId), ownerId, redirect, user, session, value]);
  }
  async function request(url, fields, stage) {
    let resp, obj;
    try {
      resp = await fetcher(url, {method:'POST', body:new URLSearchParams(fields), redirect:'error', signal:AbortSignal.timeout(6000)});
      obj = await resp.json();
    } catch { throw new PilotError(stage+'_unavailable', 502); }
    if (!resp.ok || !obj || typeof obj !== 'object') throw new PilotError(stage+'_unavailable', 502);
    return obj;
  }
  function apiError(obj) { return Number.isInteger(obj?.error?.error_code) ? obj.error.error_code : null; }
  async function method(name, token, params) {
    return request(methodRoot + name, { v:'5.199', access_token:token, ...params }, name);
  }
  return async function run({ action, state, code, deviceId, purpose }, { user, session }) {
    if (!session) throw new PilotError('sign_in_required',401);
    const purchaseAvailable=allowedUsers.has(user);
    if (!purchaseAvailable && !links) throw new PilotError('pilot_not_allowed',403);
    if (action === 'status') return { available:!!links, bound:!!(await links?.get(user)), purchaseAvailable, permissionsChanged:false };
    if (action === 'unlink') {
      if (!links) throw new PilotError('binding_unavailable',503);
      await links.remove(user);
      return { result:'unlinked', bound:false, permissionsChanged:false };
    }
    const epoch = Math.floor(now()/1000);
    if (action === 'start') {
      const prefix = epoch + '.' + b64(crypto.getRandomValues(new Uint8Array(24)));
      if (purpose != null && !['check','bind'].includes(purpose)) throw new PilotError('invalid_purpose');
      if (purpose !== 'bind' && !purchaseAvailable) throw new PilotError('pilot_not_allowed',403);
      if (purpose === 'bind' && !links) throw new PilotError('binding_unavailable',503);
      state = prefix + '.' + await sign((purpose === 'bind' ? 'bind:' : 'state:') + bound(user,session,prefix));
      const verifier = await sign('verifier:' + bound(user,session,state));
      const url = new URL('https://id.vk.ru/authorize');
      url.search = new URLSearchParams({ response_type:'code', client_id:clientId, redirect_uri:redirect,
        code_challenge_method:'S256', code_challenge: await digest(verifier), state });
      return { authorizeUrl:url.href };
    }
    if (action !== 'finish' || !postBound(code,2048) || !postBound(deviceId,512) || typeof state !== 'string' ||
        !/^\d{10}\.[\w-]{32}\.[\w-]{43}$/.test(state)) throw new PilotError('invalid_callback');
    const [ts, nonce, signature] = state.split('.');
    if (+ts > epoch || epoch - +ts > TTL) throw new PilotError('invalid_state');
    const material=bound(user,session,ts+'.'+nonce);
    const binding=await verified(signature,'bind:'+material);
    if (!binding && !await verified(signature,'state:'+material)) throw new PilotError('invalid_state');
    if (!binding && !purchaseAvailable) throw new PilotError('pilot_not_allowed',403);
    if (binding && !links) throw new PilotError('binding_unavailable',503);
    const tokenQuery = new URLSearchParams({grant_type:'authorization_code', client_id:clientId,
      redirect_uri:redirect, code_verifier:await sign('verifier:' + bound(user,session,state)), state, device_id:deviceId});
    const token = await request('https://id.vk.ru/oauth2/auth?'+tokenQuery, {code}, 'vk_id');
    if (token.error || token.state !== state || !postBound(token.access_token,4096) || !vkId(token.user_id)) throw new PilotError('vk_exchange_rejected', 422);
    const info = await request('https://id.vk.ru/oauth2/user_info?'+new URLSearchParams({client_id:clientId}), {access_token:token.access_token}, 'vk_identity');
    if (info.error || vkId(info.user?.user_id) !== vkId(token.user_id)) throw new PilotError('vk_identity_unconfirmed',422);
    const id=vkId(token.user_id);
    const existing=await links?.get(user);
    if (existing && existing!==id) throw new PilotError('different_vk_account',409);
    if (binding) {
      if (!existing && !await links.add(user,id)) throw new PilotError('vk_link_conflict',409);
      return { result:'linked', identityVerified:true, bound:true, purchaseAvailable, permissionsChanged:false };
    }
    // Compare the same token's VK API identity against the OAuth identity before interpreting Donut results.
    const legacy = await method('users.get', token.access_token, {});
    const sameIdentity = vkId(legacy.response?.[0]?.id) === vkId(token.user_id);
    const yesNo = await method('donut.isDon', token.access_token, {owner_id:ownerId});
    const details = await method('donut.getSubscription', token.access_token, {owner_id:ownerId});
    const data = details.response;
    const ownerMatches = !!data && String(data.owner_id) === ownerId;
    const don = yesNo.response === 1 || yesNo.response === true ? true : yesNo.response === 0 || yesNo.response === false ? false : null;
    const status = ownerMatches && ['active','expiring'].includes(data.status) ? data.status : null;
    const level=({4151:'BASIC',4152:'PREMIUM',4127:'VIP'})[vkId(data?.level_id)];
    const knownTier=sameIdentity && don===true && status && level ? level : null;
    return {
      bound:!!existing, purchaseAvailable, knownTier,
      identityVerified:true, apiIdentityMatches:sameIdentity, permissionsChanged:false,
      result: sameIdentity && don === true && status ? 'active' : sameIdentity && don === false && !data && apiError(details) === 104 ? 'not_subscribed' : 'unconfirmed',
      diagnostics: { usersGetError:apiError(legacy), isDonError:apiError(yesNo), subscriptionError:apiError(details),
        isDon:don, communityMatches:ownerMatches, status,
        nextPaymentDatePresent:ownerMatches && Number.isSafeInteger(data.next_payment_date) && data.next_payment_date > 0,
        fieldNames:ownerMatches ? Object.keys(data).filter(x=>/^[a-z][a-z0-9_]{0,50}$/.test(x)).slice(0,40) : [] }
    };
  };
}
