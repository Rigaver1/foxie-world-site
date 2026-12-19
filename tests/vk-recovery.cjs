// Node 24, PGlite and Playwright. VK, Studio and Auth are isolated fixtures.
const {PGlite}=require('@electric-sql/pglite');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const db=new PGlite();
const origin='https://miafan.ru',id=n=>'00000000-0000-4000-8000-00000000000'+n;
const actor=id(1),sid=id(2),target=id(3);
const jwt='test.'+Buffer.from(JSON.stringify({session_id:sid})).toString('base64url')+'.test';
let expected,identity='123',updates=0;
async function fake(url,opts){
 const u=new URL(url),p=u.pathname;
 const email='nick-'+'1'.repeat(32)+'@accounts.miafan.invalid';
 if(p==='/auth/v1/admin/users/'+target&&opts.method==='GET')return Response.json({id:target,email,app_metadata:{foxie_nickname:true},email_confirmed_at:'2026-01-01'});
 if(p==='/auth/v1/admin/generate_link'){
  assert.deepEqual(JSON.parse(opts.body),{type:'magiclink',email});
  return Response.json({id:target,verification_type:'magiclink',hashed_token:'fixture-hash'});
 }
 if(p==='/auth/v1/verify'){
  assert.deepEqual(JSON.parse(opts.body),{type:'magiclink',token_hash:'fixture-hash'});
  return Response.json({user:{id:target},access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600});
 }
 if(p==='/auth/v1/user')return Response.json({id:actor});
 if(p.endsWith('/rpc/foxie_manual_reset_v1')){
  const b=JSON.parse(opts.body);
  const a=['op','actor','sid','target','proof'].map(k=>b[k]??null);
  const data=await db.query('select public.foxie_manual_reset_v1($1,$2,$3,$4,$5) result',a);
  return Response.json(data.rows[0].result);
 }
 if(p.endsWith('/rpc/foxie_vk_reset_v1')){
  const b=JSON.parse(opts.body);
  const a=['op','actor','sid','target','invitation','vk','proof'].map(k=>b[k]??null);
  const data=await db.query('select public.foxie_vk_reset_v1($1,$2,$3,$4,$5,$6,$7) result',a);
  return Response.json(data.rows[0].result);
 }
 if(p==='/oauth2/auth'){
  const challenge=require('node:crypto').createHash('sha256').update(u.searchParams.get('code_verifier')).digest('base64url');
  if(challenge!==expected)return Response.json({error:'invalid'});
  return Response.json({state:u.searchParams.get('state'),access_token:'fixture',user_id:identity});
 }
 if(p==='/oauth2/user_info')return Response.json({user:{user_id:identity}});
 if(p==='/auth/v1/admin/users/'+target&&opts.method==='PUT'){
  if(JSON.parse(opts.body).password==='test-rejected')return Response.json({error_code:'weak_password'},{status:422});
  updates++;return Response.json({id:target,user_metadata:{name:'Reader'}});}
 throw Error('Unexpected request');
}
async function run(){
 await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create schema studio_private;create schema auth;
 create table auth.users(id uuid primary key,email text, raw_app_meta_data jsonb,deleted_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
 create table auth.mfa_factors(user_id uuid,status text);
 create table public.foxie_studio_admins(user_id uuid);
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 insert into auth.sessions values('${sid}','${actor}',null);
 insert into public.foxie_studio_admins values('${actor}');
 insert into auth.users(id,email,raw_app_meta_data) values('${target}','nick-'||repeat('1',32)||'@accounts.miafan.invalid','{"foxie_nickname":true}');`);
 for(const p of ['pilot/vk-donut/foxie_vk_identity_links.sql','supabase/migrations/202612190001_foxie_reader_recovery.sql','supabase/migrations/202612190002_foxie_vk_recovery.sql','supabase/migrations/202612190003_foxie_manual_recovery.sql'])await db.exec(fs.readFileSync(p,'utf8'));
 const env={SUPABASE_URL:'https://example.invalid',VK_PILOT_APP_ID:'123',VK_PILOT_STATE_SECRET:'f'.repeat(64),VK_PILOT_ENABLED:'1'};
 global.Deno={env:{get:k=>env[k]||'offline'}};
 const {recoverVK}=await import('../supabase/functions/foxie-vk-recovery/handler.ts');
 const original=global.fetch;global.fetch=fake;
 async function send(b,admin=false){
  const res=await recoverVK(new Request(origin,{method:'POST',headers:{origin,'content-type':'application/json',authorization:admin?'Bearer '+jwt:''},body:JSON.stringify(b)}));
  return {status:res.status,...await res.json()};
 }
 const admin=(op,invitation)=>send({op,invitation,target},true);
 assert.equal((await send({op:'status',target})).status,403);
 assert.equal((await admin('status')).linked,false);
 assert.equal((await admin('invite')).status,403);
 await db.exec(`insert into public.foxie_vk_identity_links(user_id,vk_user_id) values('${target}','123');insert into studio_private.reader_recovery_codes(user_id,digest_hex,expires_at) values('${target}',repeat('0',64),now()+interval '1 day')`);
 assert((await admin('status')).issued);assert.equal((await admin('revoke')).issued,null);
 const invitation=(await admin('invite')).request.id;
 const begin={op:'start',invitation,browser:'a'.repeat(64)};
 const first=await send(begin);
 expected=new URL(first.url).searchParams.get('code_challenge');
 const verify={...begin,op:'verify',state:first.state,code:'fixture',deviceId:'fixture'};
 assert.equal((await send({...verify,browser:'b'.repeat(64)})).status,403);
 identity='456';assert.equal((await send(verify)).status,403);
 identity='123';const {ticket}=await send(verify);assert(ticket);
 const consume={op:'consume',ticket,invitation,password:'offline-test-only'};
 assert.equal((await send({...consume,password:'test-rejected'})).status,422);
 await db.exec("update public.foxie_vk_identity_links set linked_at=linked_at-interval '1 day'");
 assert.equal((await send(consume)).status,403);
 const next=(await admin('invite')).request.id;
 await admin('cancel',next);
 assert.equal((await send({...begin,invitation:next})).status,403);
 await admin('invite');
 await db.exec("update studio_private.reader_vk_resets set expires_at=now()-interval '1 minute'");
 assert.equal((await admin('status')).request,null);
 await db.exec(`insert into public.foxie_studio_admins values('${target}')`);
 assert.equal((await admin('invite')).status,403);
 await db.exec(`delete from public.foxie_studio_admins where user_id='${target}'`);
 console.log('PASS roles, backup revocation, unlinked, wrong VK, browser binding, relink, cancel, expiry');
 // Manual codes do not depend on VK or on knowing the user's nickname.
 await db.exec('delete from public.foxie_vk_identity_links');
 env.VK_PILOT_ENABLED='0';
 assert.equal((await send({op:'manual_issue',target})).status,403);
 assert.equal((await admin('manual_status')).issued,null);
 const old=(await admin('manual_issue')).code;assert(old);
 const fresh=(await admin('manual_issue')).code;assert(fresh&&old!==fresh);
 const manual=(code,password='offline-test-only')=>send({op:'manual_consume',code,password});
 assert.equal((await manual(old)).status,403);
 assert.equal((await manual(fresh,'test-rejected')).status,422);
 assert.equal((await admin('manual_status')).code,undefined);
 await admin('manual_revoke');assert.equal((await manual(fresh)).status,403);
 const expired=(await admin('manual_issue')).code;
 await db.exec("update studio_private.reader_manual_resets set expires_at=now()-interval '1 minute'");
 assert.equal((await manual(expired)).status,403);
 await db.exec(`insert into public.foxie_studio_admins values('${target}')`);
 assert.equal((await admin('manual_issue')).status,403);
 await db.exec(`delete from public.foxie_studio_admins where user_id='${target}'`);
 console.log('PASS manual without VK, authorization, rotation, rejection, revocation and expiry');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:830},serviceWorkers:'block'});
  page.setDefaultTimeout(7500);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let last;
  await page.exposeFunction('studio',admin);
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),p=u.pathname,headers={'access-control-allow-origin':origin,'access-control-allow-headers':'content-type','access-control-allow-methods':'POST, OPTIONS'};
   if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(p.endsWith('studio-art-health'))return r.fulfill({headers,json:{clubAdmin:true}});
   if(p.endsWith('foxie-vk-recovery')){
    const b=r.request().postDataJSON();if(b.op==='manual_consume')last=b;
    const {status,...json}=await send(b);return r.fulfill({status,headers,json});
   }
   if(u.hostname==='id.vk.ru'){
    expected=u.searchParams.get('code_challenge');
    const callback=origin+'/vk-donut-pilot/?code=test&device_id=fixture&state='+u.searchParams.get('state');
    return r.fulfill({contentType:'text/html',body:'<script>location.replace('+JSON.stringify(callback)+')</script>'});
   }
   if(u.origin!==origin)return r.abort();
   if(p==='/')return r.fulfill({contentType:'text/html; charset=utf-8',body:`<link rel="stylesheet" href="/foxie-club-members.css"><div id="app"><div id="foxie-account-studio-note"></div></div><script>
    window.foxieStudioPublic=true;window.foxieAccount={isAdmin:()=>true,recoveryAdmin:(op,id,inv)=>id==='${target}'?studio(op,inv):Promise.resolve({}),
    studioRequest:async()=>Response.json({items:[{id:'${id(4)}',name:'Adjacent',registeredAt:null,emailHint:null,editable:true,version:1,tier:0,activeTier:0,expiresAt:null},{id:'${target}',name:'Reader',registeredAt:null,emailHint:null,editable:true,version:1,tier:0,activeTier:0,expiresAt:null}],nextCursor:null})};</script><script src="/foxie-club-members.js"></script>`});
   return r.fulfill({path:'.'+p+(p.endsWith('/')?'index.html':'')});
  });
  await page.goto(origin+'/#admin');
  await page.click('[data-club-members]');await page.getByText('Код для Adjacent',{exact:true}).click();
  await page.getByText('Код для Reader',{exact:true}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.fox-member-recovery[open]').length===1);
  assert.equal(await page.locator('.fox-member-head + .fox-member-recovery[open]').count(),1);
  page.on('dialog',d=>d.accept());
  await page.getByText('Сгенерировать код на 24 часа').click();
  const input=page.getByRole('textbox',{name:'Одноразовый код восстановления'});
  await input.waitFor();
  const code=await input.inputValue();
  const active=page.locator('li:has(.fox-member-recovery[open])');
  assert.equal(await active.locator('strong').innerText(),'Reader');
  assert.equal(await active.locator('.fox-code-owner').innerText(),'Reader · ID '+target.slice(0,8));
  assert.equal(await active.getByText('Копировать код для Reader').count(),1);
  assert(await active.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.goto(origin+'/recover/');await page.waitForSelector('#code');
  await page.fill('#code','0'.repeat(40));
  await page.fill('#password','offline-test-only');await page.fill('#repeat','offline-test-only');
  await page.click('form button');await page.getByText('Код неверный, использован или истёк.',{exact:false}).waitFor();
  await page.fill('#code',code);
  await page.fill('#password','offline-test-only');await page.fill('#repeat','offline-test-only');
  await page.click('form button');await page.waitForSelector('#receipt[open]');
  assert.equal(await page.inputValue('#nick'),'Reader');
  assert.equal(await page.getAttribute('#saved','type'),'password');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.copied=v;}}}));
  for(const [id,value] of [['copy-nick','Reader'],['copy-password','offline-test-only']]){
   await page.click('#'+id);assert.equal(await page.evaluate(()=>window.copied),value);
  }
  await page.click('#reveal');assert.equal(await page.getAttribute('#saved','type'),'text');
  await page.keyboard.press('Escape');await page.waitForSelector('#receipt',{state:'hidden'});
  assert.equal(await page.inputValue('#saved'),'');assert.equal(await page.inputValue('#nick'),'');
  assert(!await page.evaluate(()=>[location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(x=>x.includes('offline-test-only'))));
  assert.equal((await send(last)).status,403);assert.deepEqual(errors,[]);
  console.log('PASS Studio, code-only form and single use',width);await page.close();
 }
 assert.equal(updates,2);
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
  const code=(await admin('manual_issue')).code;
  await page.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url()),p=url.pathname;
   if(url.origin===origin){
    const f='.'+(p==='/'?'/index.html':p);
    if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
   }
   const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type,apikey','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   if(p.endsWith('foxie-vk-recovery')){
    const b=req.postDataJSON();assert.equal(b.op,'manual_login');
    const {status,...json}=await send(b);return r.fulfill({status,headers,json});
   }
   if(p.endsWith('/foxie_studio_admins'))return r.fulfill({json:[],headers});
   if(p.endsWith('/foxie_profile_card'))return r.fulfill({json:{name:'Reader',avatar:null,version:1},headers});
   if(p.endsWith('/studio-art-health'))return r.fulfill({json:{enabled:true,version:1},headers});
   return r.abort();
  });
  await page.goto(origin+(width===390?'/?studio-code=1#profile':'/#profile'),{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:16000});
  if(width!==390){
   await page.locator('.foxie-profile-gate button:visible').first().click();
   await page.click('#fox-studio-login');
  }
  await page.waitForSelector('#fox-recovery [name=code]');
  assert.equal(await page.locator('#fox-recovery input:visible').count(),1);
  await page.fill('#fox-recovery [name=code]',code);
  await page.click('#fox-recovery [type=submit]');
  await page.waitForFunction(()=>window.foxieAccount.isSignedIn());
  await page.waitForSelector('.pw-profile[data-commercial-session=member]');
  assert.equal((await send({op:'manual_login',code})).status,403);
  assert.equal((await manual(code)).status,403);
  assert(!await page.evaluate(code=>[location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(x=>x.includes(code)),code));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS direct login and profile',width);
 }
 assert.equal(updates,2);
 }finally{global.fetch=original;await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.close());
