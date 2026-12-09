import { createPilot } from "./pilot.mjs";

import { createLinks } from "./links.mjs";

const origin = "https://miafan.ru";
const read = (key: string) => Deno.env.get(key) ?? "";
const cors = { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type", "Cache-Control":"no-store", Vary:"Origin" };
const reply = (body: object, status = 200) => Response.json(body, { status, headers: cors });
const allowedUsers = new Set(read("VK_PILOT_USERS").split(",").map(x=>x.trim()).filter(x=>/^[\da-f-]{36}$/i.test(x)));
let pilot: ReturnType<typeof createPilot> | undefined;
try {
  if (read("VK_PILOT_ENABLED") === "1") pilot = createPilot({
    clientId:read("VK_PILOT_APP_ID"), groupId:read("VK_PILOT_COMMUNITY_ID"), redirect:origin+"/vk-donut-pilot/",
    secret:read("VK_PILOT_STATE_SECRET"), allowedUsers,
    links:createLinks(read("SUPABASE_URL"), read("SUPABASE_SERVICE_ROLE_KEY"))
  });
} catch { /* Missing configuration fails closed. */ }
Deno.serve(async req => {
  if (req.headers.get("origin") !== origin) return reply({error:"origin_not_allowed"},403);
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
  if (req.method !== "POST") return reply({error:"method_not_allowed"},405);
  if (!pilot) return reply({error:"pilot_disabled"},503);
  const authorization = req.headers.get("authorization") ?? "";
  const supabase = read("SUPABASE_URL");
  const apiKey = read("SUPABASE_ANON_KEY");
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization) || !supabase || !apiKey) return reply({error:"sign_in_required"},401);
  try {
    const auth = await fetch(supabase+"/auth/v1/user", { headers:{authorization,apikey:apiKey}, signal:AbortSignal.timeout(6000), redirect:"error" });
    if (auth.status >= 500) return reply({error:"foxie_auth_unavailable"},503);
    if (!auth.ok) return reply({error:"sign_in_required"},401);
    const {id:user} = await auth.json();
    const base64 = authorization.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(base64),c=>c.charCodeAt(0))));
    if (claims.sub !== user || !/^[\da-f-]{36}$/i.test(claims.session_id ?? "")) return reply({error:"sign_in_required"},401);
    const reader = req.body?.getReader();
    if (!reader) return reply({error:"invalid_request"},400);
    let size = 0, body = "";
    const decoder = new TextDecoder();
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) { await reader.cancel(); return reply({error:"invalid_request"},413); }
      body += decoder.decode(value,{stream:true});
    }
    let input;
    try { input=JSON.parse(body+decoder.decode()); }
    catch { return reply({error:"invalid_request"},400); }
    if (!input || typeof input !== "object" || Array.isArray(input)) return reply({error:"invalid_request"},400);
    const result = await pilot(input,{user,session:claims.session_id});
    if (input.action === "finish" && allowedUsers.has(user) && "result" in result) {
      // Operational outcomes only, never trace credentials, identifiers, payment amounts, or raw VK data.
      const level = "knownTier" in result ? result.knownTier : null;
      console.info("foxie_vk_pilot_outcome " + JSON.stringify({
        result:result.result, knownTier:level,
        fields:"diagnostics" in result ? result.diagnostics?.fieldNames ?? [] : [],
      }));
    }
    return reply(result);
  } catch (e) {
    if (e instanceof Error && "http" in e && typeof e.http === "number") return reply({error:e.message},e.http);
    return reply({error:"pilot_unavailable"},503);
  }
});
