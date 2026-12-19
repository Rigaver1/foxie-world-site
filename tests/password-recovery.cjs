// Node 24, @electric-sql/pglite and Playwright. No live credentials or external requests.
'use strict';
const {PGlite}=require('@electric-sql/pglite');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
const db=new PGlite();
const id='00000000-0000-4000-8000-000000000033';
const email='nick-'+'0'.repeat(32)+'@accounts.miafan.invalid';
const user={id,email,app_metadata:{foxie_nickname:true}};
const password='offline-password',nickname='Лисёнок';
let changed=0,limited=false;
const fake=async(url,options)=>{
 const p=new URL(url).pathname,body=options.body?JSON.parse(options.body):{};
 if(p.endsWith('foxie_nick_attempt_v1'))return Response.json(limited?{state:'limited'}:{state:'ok',alias:body.p_nick===nickname.toLowerCase()?email:null});
 if(p.endsWith('/auth/v1/user'))return Response.json(options.headers.Authorization==='Bearer offline-test-only'?user:{});
 if(p.endsWith('/auth/v1/token'))return body.password===password?Response.json({user,access_token:'fresh'}):new Response(null,{status:400});
 if(p.endsWith('/auth/v1/logout'))return new Response(null,{status:204});
 if(p.endsWith('/foxie_reader_recovery_v1')){
  const result=await db.query('select public.foxie_reader_recovery_v1($1,$2,$3,$4) as reader',[body.p_alias,body.p_digest,body.p_issue_for,body.p_rejected_for]);
  return Response.json(result.rows[0].reader);
 }
 if(p==='/auth/v1/admin/users/'+id&&body.password==='rejected-password')return Response.json({error_code:'weak_password'},{status:422});
 if(p==='/auth/v1/admin/users/'+id&&options.method==='PUT'&&body.password==='new-offline-password'){
  changed++;return Response.json(user);
 }
 throw Error('Unexpected request');
};
async function run(){
 await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create schema studio_private;create schema auth;
 create table auth.users(id uuid primary key,email text, raw_app_meta_data jsonb,deleted_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
 create table auth.mfa_factors(user_id uuid,status text);
 create table public.foxie_studio_admins(user_id uuid);
 insert into auth.users(id,email,raw_app_meta_data) values('${id}','${email}','{"foxie_nickname":true}');`);
 await db.exec(fs.readFileSync(path.join(root,'supabase/migrations/202612190001_foxie_reader_recovery.sql'),'utf8'));
 for(const role of ['anon','authenticated']){
  const check=await db.query("select has_function_privilege($1::name,'public.foxie_reader_recovery_v1(text,text,uuid,uuid)','execute') as allowed, has_table_privilege($1::name,'studio_private.reader_recovery_codes','select') as exposed",[role]);
  assert.deepEqual(check.rows,[{allowed:false,exposed:false}]);
 }
 global.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://auth.invalid':'offline'}};
 const original=global.fetch;
 const {recover}=await import('../supabase/functions/foxie-recovery/handler.ts');
 global.fetch=fake;
 const send=(body,token='')=>recover(new Request(origin,{method:'POST',headers:{origin,'content-type':'application/json',authorization:token},body:JSON.stringify(body)}));
 const issue=async()=>{const r=await send({action:'issue',nickname,password},'Bearer offline-test-only');assert.equal(r.status,200);return (await r.json()).code;};
 const reset=code=>send({action:'reset',nickname,password:'new-offline-password',code});
 assert.equal((await send({action:'issue',nickname,password})).status,400);
 assert.equal((await send({action:'issue',nickname,password:'wrong'},'Bearer offline-test-only')).status,400);
 const one=await issue(),two=await issue();
 assert.notEqual(one,two);
 assert.equal((await reset(one)).status,400);
 limited=true;assert.equal((await reset(two)).status,429);limited=false;
 await db.exec(`insert into public.foxie_studio_admins values('${id}')`);
 assert.equal((await reset(two)).status,400);
 await db.exec(`delete from public.foxie_studio_admins;insert into auth.mfa_factors values('${id}','verified')`);
 assert.equal((await reset(two)).status,400);
 await db.exec("delete from auth.mfa_factors;update studio_private.reader_recovery_codes set expires_at=now()-interval '1 day'");
 assert.equal((await reset(two)).status,400);
 const three=await issue();
 assert.equal((await send({action:'reset',nickname,code:three,password:'rejected-password'})).status,422);
 assert.deepEqual((await Promise.all([reset(three),reset(three)])).map(r=>r.status).sort(),[200,400]);
 assert.equal(changed,1);
 console.log('PASS SQL permissions, session and password, expiry, replacement, Studio, MFA, simultaneous redemption');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7500);
  await page.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url()),p=url.pathname;
   if(url.origin===origin){
    const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));
    if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
   }
   const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type,apikey','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
   const ok=json=>r.fulfill({json,headers});
   if(p.endsWith('/foxie-recovery')){
    const res=await send(req.postDataJSON(),req.headers().authorization);
    return r.fulfill({status:res.status,json:await res.json(),headers});
   }
   if(p.endsWith('/foxie-nick-auth'))return ok({access_token:'offline-test-only',refresh_token:'offline-refresh',expires_in:3600});
   if(p.endsWith('/foxie_studio_admins'))return ok([]);
   if(p.endsWith('/foxie_profile_card'))return ok({name:'Читатель',avatar:null,version:1});
   if(p.endsWith('/studio-art-health'))return ok({enabled:true,version:1});
   if(p.endsWith('/logout'))return ok({});
   return r.abort();
  });
  const click=s=>page.locator(s+':visible').first().click(),fill=(field,value)=>page.locator('#fox-recovery [name='+field+']').fill(value);
  await page.goto(origin+'/#profile',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:16000});
  await click('.foxie-profile-gate button');
  await page.fill('#foxie-account-login [name=email]',nickname);
  await page.fill('#foxie-account-login [name=password]',password);
  await click('#foxie-account-login [type=submit]');
  await page.waitForSelector('.pw-profile[data-commercial-session=member]');
  await page.evaluate(()=>location.hash='profile-settings');
  await click('.fox-recovery-settings button');
  await fill('nickname',nickname);await fill('password',password);await click('#fox-recovery [type=submit]');
  await page.waitForSelector('#fox-recovery code');
  const code=await page.textContent('#fox-recovery code');
  assert.match(code,/^[a-f0-9-]{47}$/);
  await click('#fox-recovery [data-back]');
  assert.equal(await page.textContent('#fox-recovery code'),'');
  await click('[data-foxie-account-entry=logout]');
  await page.waitForFunction(()=>!window.foxieAccount.isSignedIn());
  await page.evaluate(()=>location.hash='profile');
  await click('.foxie-profile-gate button');await click('#fox-forgot');
  await fill('nickname',nickname);await fill('code',code);await fill('password','new-offline-password');
  await fill('repeat','different');await click('#fox-recovery [type=submit]');
  assert.match(await page.textContent('#fox-recovery [role=status]'),/не совпадают/);
  await fill('repeat','new-offline-password');await click('#fox-recovery [type=submit]');
  await page.waitForSelector('#fox-recovery',{state:'hidden'});
  assert.match(await page.textContent('#foxie-account-status'),/Пароль изменён/);
  assert(!await page.evaluate(code=>window.foxieAccount.isSignedIn()||[location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(x=>x.includes(code)),code));
  assert.deepEqual(errors,[]);await page.close();console.log('PASS reader recovery',width);
 }
 }finally{await browser.close();global.fetch=original;}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.close());
