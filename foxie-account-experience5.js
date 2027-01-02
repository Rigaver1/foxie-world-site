(()=>{'use strict';
const config=window.foxieAuthConfig;
const API=config?.url||'https://msrbkztfdemgntujpygh.supabase.co';
const KEY=config?.key||'sb_publishable_0tKUV9vbjrrYF5ZYex6vrw_n8C_Uvmt';
const dlg=document.createElement('dialog');
dlg.id='foxie-account-dlg';
dlg.setAttribute('aria-labelledby','foxie-account-title');
dlg.innerHTML='<header><h2 id="foxie-account-title">Вход в FOXIE</h2><button type="button" id="foxie-account-close" aria-label="Закрыть окно аккаунта">×</button></header><p id="foxie-account-status" role="status" aria-live="polite"></p><form id="foxie-account-login"><label>Электронная почта<input type="email" name="email" maxlength="254" autocomplete="username" required></label><label>Пароль<input type="password" name="password" autocomplete="current-password" required></label><button type="submit">Войти</button></form><div class="acct-actions" id="foxie-account-actions" hidden><button type="button" id="foxie-account-profile">Мой профиль</button><button type="button" id="foxie-account-studio" hidden>FOXIE Studio</button><button type="button" id="foxie-account-logout">Выйти</button></div><section id="foxie-account-drafts" hidden><p>Черновики сохранены в базе. Они не видны в Галерее или Ленте.</p><form id="foxie-account-draft-form"><label>Название<input name="title" maxlength="120" required></label><label>Текст<textarea name="body" maxlength="2000" rows="4"></textarea></label><button type="submit">Сохранить черновик</button></form><ul id="foxie-account-draft-list"></ul><button type="button" id="foxie-account-back">Назад к аккаунту</button></section>';
document.body.append(dlg);
const get=s=>document.getElementById('foxie-account-'+s);
const login=get('login'), draftForm=get('draft-form');
const signupsEnabled=location.origin==='https://miafan.ru'&&API.replace(/\/$/,'')==='https://msrbkztfdemgntujpygh.supabase.co'&&
 document.querySelector('meta[name="foxie-nick-auth"]')?.content==='enabled'&&window.self===window.top;
let signupBusy=false, signupTicket=0;
const nickLabel='Ник или электронная почта';
if(signupsEnabled){
 const field=login.elements.email;
 field.type='text';field.autocapitalize='none';field.spellcheck=false;
 field.parentElement.firstChild.nodeValue=nickLabel;
}
const signupToggle=document.createElement('button');
signupToggle.type='button';signupToggle.textContent='Создать аккаунт';signupToggle.hidden=true;login.after(signupToggle);
const signup=document.createElement('form');
signup.id='foxie-account-signup';signup.hidden=true;
signup.innerHTML='<label>Ник<input type="text" name="nickname" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><small>3–24 символа: русские или латинские буквы, цифры, точка, дефис или подчёркивание.</small><label>Пароль<input type="password" name="password" autocomplete="new-password" minlength="6" maxlength="72" required></label><small>Не меньше 6 символов. Лучше выбрать длиннее. Сохрани пароль: восстановить его по почте не получится.</small><button type="submit">Создать аккаунт</button><button type="button" data-signup-back>Вернуться ко входу</button>';
const nickValid=v=>/^([A-Za-z0-9][A-Za-z0-9_.-]{2,23}|[А-Яа-яЁё0-9][А-Яа-яЁё0-9_.-]{2,23})$/.test(v)&&/[a-zа-яё]/i.test(v);
const nickAuthPath='/functions/v1/foxie-nick-auth';
const nickAuth=(action,nickname,password)=>request(nickAuthPath,{method:'POST',body:{action,nickname,password}});
signupToggle.after(signup);
const RESUME_KEY='foxie.auth.tab.v1'+(config?'.'+new URL(API).hostname:'');
const BROWSER_KEY=RESUME_KEY.replace('.tab.v1','.browser.v1');
// Legacy open tabs still expect an `until` property. It is not a session limit.
const LEGACY_NO_LIMIT=8640000000000000;
let current=null, epoch=0, opener=null, mode='account', refreshTimer, renewal=null;
let resumeToken='';let restoring=false, recoveryPending=false, rolePending=false;
const INVALID_REFRESH=new Set(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_not_found','user_banned','invalid_grant']);
// A preview frame remains independent. If the browser does not support a safe
// same-origin refresh lock or persistent storage, retain the old tab behavior.
const embeddedAccount=window.self!==window.top;
let browserStore=null;
if(!embeddedAccount&&location.origin==='https://miafan.ru'&&navigator.locks?.request&&typeof crypto.randomUUID==='function'){
 try{browserStore=window.localStorage;browserStore.getItem(BROWSER_KEY);}catch{browserStore=null;}
}
function browserState(){
 try{
  const raw=browserStore?.getItem(BROWSER_KEY);
  if(!raw)return null;
  const row=JSON.parse(raw);
  if(typeof row.id==='string'&&typeof row.refresh==='string')return row;
 }catch{}
 return null;
}
function readTab(){if(embeddedAccount)return '';try{return sessionStorage.getItem(RESUME_KEY)||'';}catch{return '';}}
function writeTab(value){if(!embeddedAccount){try{if(value)sessionStorage.setItem(RESUME_KEY,value);else sessionStorage.removeItem(RESUME_KEY);}catch{}}}
const bootRecord=browserState();
let generation=bootRecord?.id||null;
resumeToken=bootRecord?bootRecord.refresh:readTab();
function writeResume(value,fresh=false){
 resumeToken=value||'';
 if(browserStore){
  const next={id:fresh||!generation||!value?crypto.randomUUID():generation,until:value?LEGACY_NO_LIMIT:0,refresh:resumeToken};
  try{
   browserStore.setItem(BROWSER_KEY,JSON.stringify(next));generation=next.id;
   writeTab('');return;
  }catch{browserStore=null;generation=null;}
 }
 writeTab(resumeToken);
}
const underRefreshLock=task=>browserStore?navigator.locks.request(BROWSER_KEY,{signal:AbortSignal.timeout(18000)},task):task();
const admin=()=>!!current&&current.admin&&Date.now()<current.expires;
/* Keep bearer tokens in this closure. Logical routes are not arbitrary URLs,
   and production remote writes require an explicit switch and exact origin. */
const STUDIO_ORIGIN='https://msrbkztfdemgntujpygh.supabase.co';
const STUDIO_EDGE=STUDIO_ORIGIN+'/functions/v1/foxie-studio-art/';
const STUDIO_UUID='[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}';
/*
Insert this named function inside foxie-account-news.js, after STUDIO_UUID.
In studioPath(), just after the existing path.startsWith('/api/v1/') guard:
  const manga=studioMangaPath(endpoint,method);
  if(manga)return manga;
Do not relax the destination, allowed headers, or session checks.
*/
function studioMangaPath(endpoint,method){
 const id=STUDIO_UUID;
 const revision='[1-9][0-9]{0,9}';
 const root='^studio/manga/';
 const match=s=>new RegExp(root+s+'$').test(endpoint);
 if(method==='GET'&&(
  match('series(?:\\?after='+id+')?')||
  match('series/'+id+'/volumes(?:\\?after='+id+')?')||
  match('volumes/'+id+'/chapters(?:\\?after=[1-9][0-9]{0,3})?')||
  match('chapters/'+id)||
  match('chapters/'+id+'/pages/'+id+'/preview\\?revision='+revision)
 ))return endpoint;
 if(method==='POST'&&(
  match('(?:series|volumes|chapters)')||
  match('chapters/'+id+'(?:/order|/release|/(?:pages|covers)/'+id+'/upload)?')
 ))return endpoint;
 return '';
}

function studioDestination(){
 if(location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname))return '/api/v1/';
 if(location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true&&
    (API===STUDIO_ORIGIN||API===STUDIO_ORIGIN+'/'))return STUDIO_EDGE;
 return '';
}
function studioPath(path,method){
 if(typeof path!=='string'||path.length>900)return '';
 if(method==='GET'&&(path==='/api/v1/studio/media'||path.startsWith('/api/v1/studio/media?'))){
  const query=new URLSearchParams(path.split('?').slice(1).join('?'));
  for(const name of query.keys())if(!['q','after'].includes(name)||query.getAll(name).length!==1)return '';
  const search=query.get('q')||'',after=query.get('after');
  if([...search].length>60||search.includes('\0')||after!==null&&!new RegExp('^'+STUDIO_UUID+'$').test(after))return '';
  return 'studio/media'+(query.size?'?'+query:'');
 }
 if(path.length>256)return '';
 const endpoint=path.slice('/api/v1/'.length);
 if(!path.startsWith('/api/v1/'))return '';
 if(window.foxieInterfaceConfig?.enabled===true){
  const match=/^studio\/interface\/([a-z]+(?:[.][a-z]+){1,2})(?:\/(source|save|publish|restore|rollback))?$/.exec(endpoint);
  const allow=new Set(['characters.quiz','home.hero','home.library','home.story','home.manga','home.collections','home.studio','feed.hero','feed.studio','manga.hero','manga.collector','shop.hero','home.heroines.mia','characters.stage.mia','characters.scene.mia','characters.profile.mia','characters.roster.mia','characters.compare.mia','feed.author.mia','gallery.filter.emi','home.heroines.emi','characters.stage.emi','characters.scene.emi','characters.profile.emi','characters.roster.emi','characters.compare.emi','feed.author.emi','gallery.filter.akane','home.heroines.akane','characters.stage.akane','characters.scene.akane','characters.profile.akane','characters.roster.akane','characters.compare.akane','feed.author.akane','gallery.filter.rin','home.heroines.rin','characters.stage.rin','characters.scene.rin','characters.profile.rin','characters.roster.rin','characters.compare.rin','feed.author.rin','gallery.filter.yuna','home.heroines.yuna','characters.stage.yuna','characters.scene.yuna','characters.profile.yuna','characters.roster.yuna','characters.compare.yuna','feed.author.yuna','characters.pick.gallery','characters.pick.manga','characters.pick.akane','characters.pick.feed','gallery.hero','gallery.filter.mia','club.hero','club.experience.arts','club.experience.chapters','club.experience.collections','club.experience.products','club.plan.basic','club.plan.premium','club.plan.vip','club.vault','club.lounge','club.promo','gallery.filter.ayame','home.heroines.ayame','characters.stage.ayame','characters.scene.ayame','characters.profile.ayame','characters.roster.ayame','characters.compare.ayame','feed.author.ayame','gallery.filter.alice','home.heroines.alice','characters.stage.alice','characters.scene.alice','characters.profile.alice','characters.roster.alice','characters.compare.alice','feed.author.alice','gallery.filter.si','home.heroines.si','characters.stage.si','characters.scene.si','characters.profile.si','characters.roster.si','characters.compare.si','feed.author.si']);
  if(match&&allow.has(match[1])&&(method==='GET'&&(!match[2]||match[2]==='source')
     ||method==='POST'&&['save','publish','restore','rollback'].includes(match[2])))return endpoint;
 }
 if(window.foxieMangaFeatures?.studio===true){
  const manga=studioMangaPath(endpoint,method);
  if(manga)return manga;
 }
 if(method==='POST'&&new RegExp('^studio/artworks/'+STUDIO_UUID+'/(?:viewer|teaser)$').test(endpoint))return endpoint;
 if(endpoint==='studio/shop/products'&&['GET','POST'].includes(method))return endpoint;
 {
  const u=STUDIO_UUID, prefix='^studio/shop/(?:art|manga)/';
  const matches=s=>new RegExp(prefix+s+'$').test(endpoint);
  if(method==='GET'&&(matches('(?:sets|sources)(?:\\?after='+u+')?')||matches('sets/'+u+'(?:/covers/'+u+'/preview)?')))return endpoint;
  if(method==='POST'&&(matches('sets')||matches('sets/'+u+'/(?:publish|archive|covers/'+u+'/upload)')))return endpoint;
  if(method==='PATCH'&&matches('sets/'+u))return endpoint;
 }
 if(/^(?:GET|POST)$/.test(method)&&/^studio\/news-drafts(?:\?cursor=[A-Za-z0-9_-]{1,160})?$/.test(endpoint)
    &&(method==='GET'||endpoint==='studio/news-drafts'))return endpoint;
 if(['GET','PATCH'].includes(method)&&new RegExp('^studio/news-drafts/'+STUDIO_UUID+'$').test(endpoint))return endpoint;
 if(method==='POST'&&new RegExp('^studio/news-drafts/'+STUDIO_UUID+'/(publish|archive)$').test(endpoint))return endpoint;
 if(endpoint==='studio/art-drafts'&&['GET','POST'].includes(method))return endpoint;
 if(method==='POST'&&(endpoint==='studio/club-members/find'||endpoint==='studio/club-members/assign'))return endpoint;
 if(endpoint==='studio/art-collections'&&['GET','POST'].includes(method))return endpoint;
 const row=new RegExp('^studio/art-drafts/('+STUDIO_UUID+')(?:/(upload|publish|preview))?(\\?[^#]*)?$').exec(endpoint);
 if(row){
  const [,id,action,query]=row;
  const canonical='studio/art-drafts/'+id+(action?'/'+action:'');
  if(!query&&(!action&&['GET','PATCH'].includes(method)||['upload','publish'].includes(action)&&method==='POST'))return canonical;
  if(action==='preview'&&method==='GET'&&query){
   const params=new URLSearchParams(query), revision=params.get('revision'), check=params.get('check');
   if([...params].length===2&&/^[1-9][0-9]{0,9}$/.test(revision||'')&&new RegExp('^'+STUDIO_UUID+'$').test(check||''))
     return canonical+'?'+new URLSearchParams({revision,check});
  }
 }
 if(method==='POST'&&new RegExp('^studio/artworks/'+STUDIO_UUID+'/archive$').test(endpoint))return endpoint;
 return '';
}
function uploadRequest(url, method, headers, body, progress, signal, timeout=25000){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  const abort=()=>xhr.abort();
  if(signal?.aborted){reject(signal.reason);return;}
  xhr.open(method,url);
  xhr.timeout=timeout;
  for(const [name,value] of headers)xhr.setRequestHeader(name,value);
  xhr.upload.addEventListener('progress',event=>{
   const total=Number.isFinite(body.size)?body.size:event.lengthComputable?event.total:0;
   progress(total?Math.min(event.loaded,total):event.loaded,total);
  });
  xhr.addEventListener('loadend',()=>signal?.removeEventListener('abort',abort),{once:true});
  xhr.addEventListener('load',()=>{
   if(xhr.responseURL!==new URL(url,location.href).href){reject(new Error('Unexpected Studio response URL'));return;}
   resolve(new Response(xhr.status===204?null:xhr.responseText,{status:xhr.status}));
  },{once:true});
  for(const event of ['error','timeout'])xhr.addEventListener(event,()=>reject(Object.assign(new Error('Studio upload interrupted'),{name:event==='timeout'?'TimeoutError':'NetworkError'})),{once:true});
  xhr.addEventListener('abort',()=>reject(Object.assign(new Error('Upload canceled'),{code:'UPLOAD_CANCELED'})),{once:true});
  signal?.addEventListener('abort',abort,{once:true});
  xhr.send(body);
 });
}
async function galleryPackRequest(path,body){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/'))throw Error('Коллекции недоступны на этом сайте.');
 const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
 const write=body!==undefined,upload=body instanceof FormData,studio=/^(?:studio(?:[-/]|$)|upload\/|create$)/.test(path);
 const rx=upload?'^(?:upload|studio-cover)/'+uuid+'$':write?'^(?:create|studio/'+uuid+'/(?:save|archive|restore)|detail/'+uuid+'/(?:like|comment))$':'^(?:list|studio|studio-image/'+uuid+'|detail/'+uuid+'|asset/'+uuid+'/'+uuid+'/(?:image|teaser))$';
 if(typeof path!=='string'||!new RegExp(rx).test(path))throw Error('Недопустимый запрос коллекций.');
 if(studio&&!admin()||write&&!isSignedIn())throw Error('Войди с подходящими правами.');
 const active=isSignedIn()?current:null,ticket=epoch,h=new Headers();
 if(active)h.set('Authorization','Bearer '+active.token);
 if(write&&!upload)h.set('Content-Type','application/json');
 const send=()=>fetch(STUDIO_ORIGIN+'/functions/v1/foxie-gallery-packs/'+path,{method:write?'POST':'GET',headers:h,
  body:upload?body:write?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(upload?40000:18000)});
 let r=await send();
 if(path==='list'&&active&&[401,403].includes(r.status)&&ticket===epoch&&active===current){h.delete('Authorization');r=await send();}
 if(ticket!==epoch||active&&active!==current||studio&&!admin())throw Error('Сессия поменялась. Повтори действие.');
 return r;
}
async function studioVideoRequest(url,{method='GET',body}={}){
 if(location.origin!=='https://miafan.ru'||API.replace(/\/$/,'')!==STUDIO_ORIGIN)throw Error('Видео недоступно.');
 const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
 const route=String(url),upload=route==='stage'||route==='cover';
 const media=/^(?:play|poster)\?/.test(route);
 const path=method==='GET'?new RegExp('^(?:list|(?:preview|play|poster)\\?id='+uuid+')$'):method==='POST'?/^(?:stage|cover|publish|archive)$/:null;
 if(!path?.test(route)||upload&&!(body instanceof FormData)||media&&!isSignedIn()||!media&&!admin())throw Error('Войди с подходящими правами.');
 const active=current,ticket=epoch,h=new Headers({Authorization:'Bearer '+active.token});
 if(body!==undefined&&!upload)h.set('Content-Type','application/json');
 const r=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-video-studio/'+route,{method,headers:h,body:upload?body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(upload?95000:20000)});
 if(ticket!==epoch||active!==current||!media&&!admin())throw Error('Сессия поменялась. Повтори действие.');
 return r;
}
async function studioRequest(path,{method='GET',body,headers,onUploadProgress,signal}={}){
 const endpoint=studioPath(path,method), browserBase=studioDestination();
 const base=browserBase===STUDIO_EDGE&&endpoint.startsWith('studio/interface/')
   ? STUDIO_ORIGIN+'/functions/v1/foxie-interface/' : browserBase;
 if(!base||!endpoint)throw new Error('Unsupported Studio request');
 if(!admin())throw Object.assign(new Error('Studio session required'),{code:'SESSION_REQUIRED'});
 const ticket=epoch, active=current, args=new Headers();
 for(const [key,value] of new Headers(headers)){
  if(!['content-type','idempotency-key','x-foxie-draft-revision'].includes(key))throw new Error('Unsupported Studio header');
  args.set(key,value);
 }
 args.set('Authorization','Bearer '+active.token);
 const isInterfaceFile=method==='POST'&&/^studio\/interface\/[a-z]+(?:[.][a-z]+){1,2}\/(save|publish)$/.test(endpoint)&&body instanceof FormData;
 if(onUploadProgress&&!isInterfaceFile&&(!endpoint.endsWith('/upload')||!(body instanceof Blob)))throw new Error('Unsupported Studio upload');
 const timeout=isInterfaceFile?180000:25000;
 const response=onUploadProgress
  ?await uploadRequest(base+endpoint,method,args,body,onUploadProgress,signal,timeout)
  :await fetch(base+endpoint,{method,headers:args,body,credentials:base.startsWith('https:')?'omit':'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(timeout)});
 if(ticket!==epoch||!admin())throw Object.assign(new Error('Studio session changed'),{code:'SESSION_REQUIRED'});
 if(response.status===403&&active===current){
  // Edge or VPN proxy denial is not an authoritative role lookup. Fail closed
  // immediately, then recheck the role without discarding the editor route.
  rolePending=true;suspendStudio();paint('Вход сохранён. Перепроверяю права Studio.');scheduleRecovery();
 }
 return response;
}
const clubId=new RegExp('^'+STUDIO_UUID+'$');
const CLUB_LOOK_KEY='foxie.club.display.v1';
const CLUB_HINT_MS=24*60*60*1000, CLUB_CHECK_MS=30*1000;
let clubMemo=null, clubRequest=null, clubExpiry=null,clubEndTimer;
function warmClubStatus(){
 if(!isSignedIn()||restoring||clubRequest?.epoch===epoch||clubMemo?.epoch===epoch)return;
 void clubTier().catch(()=>{});
}
function watchClubEnd(memo){
 clearTimeout(clubEndTimer);
 if(!memo.tier||!memo.expiresAt)return;
 const left=Date.parse(memo.expiresAt)-Date.now();
 if(left>0){
  clubEndTimer=setTimeout(()=>{if(clubMemo===memo&&memo.epoch===epoch)watchClubEnd(memo);},Math.min(left+1,2147483647));
  return;
 }
 clubMemo={epoch,tier:0,at:Date.now(),expiresAt:null};
 saveClubHint(0);
 window.dispatchEvent(new Event('foxie:club-status-confirmed'));
 void clubTier({fresh:true}).catch(()=>{});
}
window.addEventListener('online',warmClubStatus);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||!isSignedIn()||restoring)return;
 if(clubMemo?.epoch===epoch&&clubMemo.tier&&Date.parse(clubMemo.expiresAt)<=Date.now())watchClubEnd(clubMemo);
 else void clubTier().catch(()=>{});
});
function clubIdentity(){
 // The existing random browser session rotates on login/account change; no
 // email, access token, refresh token or media is put in the display record.
 const row=browserState();
 return generation&&row?.id===generation&&row.refresh&&resumeToken?generation:null;
}
function clubHint(){
 const id=clubIdentity();
 if(!id)return null;
 try{
  const row=JSON.parse(browserStore.getItem(CLUB_LOOK_KEY));
  const now=Date.now();
  if(row?.id===id&&[1,2,3].includes(row.tier)&&Number.isSafeInteger(row.at)&&row.at<=now&&now-row.at<CLUB_HINT_MS)return row.tier;
 }catch{}
 return null;
}
function saveClubHint(tier){
 const id=clubIdentity();if(!id)return;
 try{
  if(tier===0)browserStore.removeItem(CLUB_LOOK_KEY);
  else browserStore.setItem(CLUB_LOOK_KEY,JSON.stringify({id,tier,at:Date.now()}));
 }catch{}
}
function clearClubCheck(removeHint=false){
 clearTimeout(clubEndTimer);
 if(removeHint)saveClubHint(0);
 clubMemo=null;clubRequest=null;
}
const clubCurrent=()=>isSignedIn()&&clubMemo?.epoch===epoch?clubMemo.tier:null;
const clubExpiryAt=()=>isSignedIn()&&clubMemo?.epoch===epoch?clubMemo.expiresAt||null:null;
function clubTier(options){
 if(!isSignedIn()||restoring)return readClubTier();
 const id=epoch,now=Date.now();
 if(clubRequest?.epoch===id)return clubRequest.promise;
 if(options?.fresh!==true&&clubMemo?.epoch===id&&now-clubMemo.at<CLUB_CHECK_MS)return Promise.resolve(clubMemo.tier);
 const job={epoch:id,promise:null};
 job.promise=readClubTier().then(tier=>{
  if(id!==epoch||!isSignedIn()||clubRequest!==job)throw Error('Account changed');
  if(clubExpiry&&Date.parse(clubExpiry)<=Date.now())tier=0;
  const changed=clubMemo?.tier!==tier;
  clubMemo={epoch:id,tier,at:Date.now(),expiresAt:clubExpiry};saveClubHint(tier);watchClubEnd(clubMemo);
  if(changed)window.dispatchEvent(new Event('foxie:club-status-confirmed'));
  return tier;
 }).catch(error=>{
  if(id===epoch&&clubRequest===job)clubMemo=null;
  throw error;
 }).finally(()=>{if(clubRequest===job)clubRequest=null;});
 clubRequest=job;
 return job.promise;
}
async function readClubTier(){
 const base=studioDestination();
 if(!base)throw new Error('Unsupported Club request');
 if(restoring)throw new Error('Account restoring');
 if(!isSignedIn())return 0;
 const signed=current,ticket=epoch;
 const response=await fetch(base+'club/membership',{headers:{Authorization:'Bearer '+signed.token},credentials:base===STUDIO_EDGE?'omit':'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!response.ok||ticket!==epoch||signed!==current)throw new Error('Could not confirm Club access');
 const result=await response.json();
 if(ticket!==epoch||signed!==current||![0,1,2,3].includes(result?.tier))throw new Error('Could not confirm Club access');
 const until=result.expiresAt||result.expires_at||null;
 clubExpiry=typeof until==='string'&&Number.isFinite(Date.parse(until))?until:null;
 return result.tier;
}
async function clubPreview(id,hd=false){
 const base=studioDestination();
 if(typeof id!=='string'||!clubId.test(id)||!base)throw new Error('Unsupported art');
 const active=current,ticket=epoch;
 if(!active?.token||Date.now()>=active.expires)throw Object.assign(new Error('Account sign-in required'),{code:'SESSION_REQUIRED'});
 const response=await fetch(hd===true?base+'club/artworks/'+id+'/viewer':base+'artworks/'+id+'/club-preview',{headers:{Authorization:'Bearer '+active.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(ticket!==epoch||active!==current)throw Object.assign(new Error('Account changed'),{code:'SESSION_REQUIRED'});
 if(!response.ok)throw Object.assign(new Error('Club art not available'),{status:response.status});
 if(response.headers.get('Content-Type')?.split(';')[0]!=='image/webp')throw Error('Unexpected artwork format');
 const blob=await response.blob();
 if(ticket!==epoch||active!==current||Date.now()>=active.expires)throw Object.assign(new Error('Account changed'),{code:'SESSION_REQUIRED'});
 if(!blob.size||blob.size>(hd===true?1310720:524288))throw Error('Unexpected artwork size');
 return blob;
}
const FEED_EDGE=STUDIO_ORIGIN+'/functions/v1/foxie-feed-engagement/';
const feedId=new RegExp('^'+STUDIO_UUID+'$');
const isSignedIn=()=>!!current?.token&&Date.now()<current.expires;
// Account-scoped Shop state; never exports a token or a generic authenticated fetch.
async function shopAccountRequest(op,input={}){
 const base=studioDestination();
 if(location.origin!=='https://miafan.ru'||base!==STUDIO_EDGE||window.foxieStudioPublic?.shopSetsActive?.()!==true)
  throw Error('Shop is not configured');
 const {id,after,field,selected,expectedRevision}=input;
 const isId=x=>typeof x==='string'&&feedId.test(x);
 let endpoint='shop/account', body;
 if((op==='list'||op==='favorites')&&(after==null||isId(after))){
  if(op==='favorites')endpoint+='/favorites';
  endpoint+=after?'?'+new URLSearchParams({after}):'';
 }
 else if(op==='read'&&isId(id))endpoint+='/'+id;
 else if(op==='update'&&isId(id)&&['favorite','cart'].includes(field)&&typeof selected==='boolean'){
  body={field,selected};endpoint+='/'+id;
  if(field==='cart'&&selected){
   if(!Number.isInteger(expectedRevision)||expectedRevision<1||expectedRevision>2147483647)throw Error('Missing product revision');
   body.expectedRevision=expectedRevision;
  }
 }else throw Error('Unsupported Shop request');
 const active=current,ticket=epoch;
 const needSession=()=>{if(ticket!==epoch||active!==current||!isSignedIn())
  throw Object.assign(Error('Shop sign-in required'),{code:'SESSION_REQUIRED'});};
 needSession();
 const headers={Accept:'application/json',Authorization:'Bearer '+active.token};
 if(body)headers['Content-Type']='application/json';
 const response=await fetch(base+endpoint,{method:body?'PATCH':'GET',headers,body:body?JSON.stringify(body):undefined,
  credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 needSession();
 if(response.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error('Unexpected Shop response');
 const result=await response.json();needSession();
 if(!response.ok)throw Object.assign(Error('Shop request rejected'),{code:response.status===401?'SESSION_REQUIRED':
  response.status===409?['SET_CHANGED','SET_ARCHIVED'].find(x=>[result?.code,result?.error?.code,result?.error].includes(x))||'SET_CHANGED':'SHOP_REQUEST_FAILED'});
 return result;
}
function makeFeedEngagementRequest(op,input){
 if(!input||typeof input!=='object')throw new Error('Unsupported Feed request');
 const {ids,postId,after,liked,body,requestId}=input;
 if(op==='summary'&&Array.isArray(ids)&&ids.length>0&&ids.length<=30&&ids.every(id=>typeof id==='string'&&feedId.test(id)))
  return {path:'summary?'+new URLSearchParams({ids:[...new Set(ids)].join(',')}),needLogin:false};
 if(typeof postId!=='string'||!feedId.test(postId))throw new Error('Unsupported Feed request');
 const path='posts/'+postId+'/';
 if(op==='comments'&&(after==null||typeof after==='string'&&feedId.test(after)))return {path:path+'comments'+(after?'?'+new URLSearchParams({after}):''),needLogin:false};
 if(op==='like'&&typeof liked==='boolean')return {path:path+'like',needLogin:true,body:{liked}};
 if(op==='addComment'&&typeof body==='string'&&body===body.trim()&&[...body].length>=1&&[...body].length<=1000&&!body.includes('\0')&&typeof requestId==='string'&&feedId.test(requestId))
  return {path:path+'comments',needLogin:true,body:{body,requestId}};
 throw new Error('Unsupported Feed request');
}
async function feedEngagementRequest(op,input){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/'))throw new Error('Feed is not configured');
 const route=makeFeedEngagementRequest(op,input),active=isSignedIn()?current:null,ticket=epoch;
 if(route.needLogin&&!active)throw Object.assign(new Error('Account sign-in required'),{code:'SESSION_REQUIRED'});
 const headers={Accept:'application/json'};
 if(active)headers.Authorization='Bearer '+active.token;
 if(route.body)headers['Content-Type']='application/json';
 const response=await fetch(FEED_EDGE+route.path,{method:route.body?'POST':'GET',headers,body:route.body?JSON.stringify(route.body):undefined,
  credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
 if(ticket!==epoch||active!==null&&!isSignedIn()||active===null&&isSignedIn())
  throw Object.assign(new Error('Account changed'),{code:'SESSION_CHANGED'});
 if(!response.ok)throw Object.assign(new Error('Feed request rejected'),{code:response.status===401?'SESSION_REQUIRED':'FEED_REQUEST_FAILED',status:response.status});
 if(response.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw new Error('Unexpected Feed response');
 const result=await response.json();
 if(ticket!==epoch||active!==null&&!isSignedIn()||active===null&&isSignedIn())
  throw Object.assign(new Error('Account changed'),{code:'SESSION_CHANGED'});
 return result;
}
let lastFeedSigned=false;
function syncFeedAccount(){
 const signed=isSignedIn();
 if(lastFeedSigned===signed)return;
 lastFeedSigned=signed;
 if(signed)warmClubStatus();
 window.dispatchEvent(new Event('foxie:feed-account-change'));
}
/* Included inside the existing, private Account closure. Not a generic authenticated fetch. */
async function mangaRequest(op,input={},signal){
 const base=studioDestination();
 if(location.origin!=='https://miafan.ru'||base!==STUDIO_EDGE)throw Error('Manga is not configured');
 const {chapterId,release,position,cursor}=input;
 const media=op==='page',isId=x=>typeof x==='string'&&new RegExp('^'+STUDIO_UUID+'$').test(x);
 const n=(x,max)=>Number.isSafeInteger(x)&&x>=1&&x<=max;
 let path;
 if(op==='list'&&(cursor==null||typeof cursor==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(cursor)))
  path='manga/catalog'+(cursor?'?'+new URLSearchParams({cursor}):'');
 else if(op==='detail'&&isId(chapterId))path='manga/chapters/'+chapterId;
 else if(media&&isId(chapterId)&&n(release,2147483647)&&n(position,200))
  path='manga/chapters/'+chapterId+'/pages/'+position+'?'+new URLSearchParams({release});
 else throw Error('Unsupported Manga request');
 if(media&&restoring)throw Object.assign(Error('Вход ещё восстанавливается.'),{code:'SESSION_RESTORING'});
 const active=media&&isSignedIn()?current:null,ticket=epoch;
 const stillActive=()=>!media||ticket===epoch&&(active?active===current&&isSignedIn():!isSignedIn()&&!restoring);
 // Discard the old response even during same-account token rotation. In that case
 // keep the reader on the same page and let it request a fresh authorization.
 const sessionChanged=()=>ticket===epoch&&active&&(restoring||isSignedIn())
  ?Object.assign(Error('Вход обновляется.'),{code:'SESSION_RESTORING'})
  :Object.assign(Error('Сменился аккаунт.'),{code:'SESSION_CHANGED'});
 const headers={Accept:media?'image/png, image/jpeg, image/webp':'application/json'};
 if(active)headers.Authorization='Bearer '+active.token;
 const timer=AbortSignal.timeout(media?20000:8000),abortSignal=signal?AbortSignal.any([signal,timer]):timer;
 const response=await fetch(base+path,{headers,credentials:'omit',cache:'no-store',redirect:'error',signal:abortSignal});
 if(!stillActive()){await response.body?.cancel().catch(()=>{});throw sessionChanged();}
 const type=response.headers.get('Content-Type')?.split(';')[0];
 const bounded=async max=>{
  const length=response.headers.get('content-length');
  if(length!==null&&(!/^\d+$/.test(length)||Number(length)>max)){await response.body?.cancel().catch(()=>{});throw Error('Manga response too large');}
  const reader=response.body?.getReader();
  if(!reader)throw Error('Empty Manga response');
  const chunks=[];let total=0;
  try{
   for(;;){const {done,value}=await reader.read();if(done)break;
    total+=value.byteLength;
    if(total>max||!stillActive()||abortSignal.aborted){await reader.cancel().catch(()=>{});if(!stillActive())throw sessionChanged();throw Error('Manga response interrupted');}
    chunks.push(value);
   }
  }finally{reader.releaseLock();}
  if(!stillActive())throw sessionChanged();
  if(abortSignal.aborted||total===0)throw Error('Manga response interrupted');
  return new Blob(chunks,{type});
 };
 if(!response.ok){
  let code;
  if(type==='application/json'){
   try{code=JSON.parse(await (await bounded(4096)).text()).code;}
   catch(e){if(e?.code==='SESSION_CHANGED'||e?.code==='SESSION_RESTORING')throw e;}
  }else await response.body?.cancel().catch(()=>{});
  if(!stillActive())throw sessionChanged();
  throw Object.assign(Error('Не удалось открыть мангу.'),{status:response.status,
   code:['MANGA_PAGE_LOCKED','MANGA_RELEASE_CHANGED','PAGE_NOT_FOUND','SESSION_REQUIRED','STORAGE_UNAVAILABLE'].includes(code)?code:'MANGA_REQUEST_FAILED'});
 }
 if(media){
  if(!['image/png','image/jpeg','image/webp'].includes(type)){await response.body?.cancel().catch(()=>{});throw Error('Unexpected Manga image');}
  return await bounded(8388608);
 }
 if(type!=='application/json'){await response.body?.cancel().catch(()=>{});throw Error('Unexpected Manga response');}
 return JSON.parse(await (await bounded(65536)).text());
}

const isStudioRecovering=()=>!admin()&&!!resumeToken&&(restoring||rolePending||recoveryPending);
// This URL switch requests the pilot; only the backend can authorize a test account.
const mangaProgressAvailable=()=>!embeddedAccount&&location.origin==='https://miafan.ru'&&
 new URLSearchParams(location.search).get('qa-manga-progress')==='1'&&isSignedIn();
async function mangaProgress(chapter,release,position,signal){
 if(!mangaProgressAvailable()||
  (API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/')||typeof chapter!=='string'||!clubId.test(chapter)||
  !Number.isSafeInteger(release)||release<1||release>2147483647||
  (position!==null&&(!Number.isSafeInteger(position)||position<1||position>200)))return null;
 const active=current,ticket=epoch;
 const limit=AbortSignal.timeout(position===null?1500:7000);
 const cancel=signal?AbortSignal.any([signal,limit]):limit;
 const stillActive=()=>!cancel.aborted&&ticket===epoch&&active===current&&isSignedIn();
 if(!stillActive())return null;
 try{
  const path=position===null?'foxie_manga_progress':'foxie_manga_progress_save';
  const body={p_chapter:chapter,p_release:release};
  if(position!==null)body.p_page=position;
  const response=await fetch(STUDIO_ORIGIN+'/rest/v1/rpc/'+path,{
   method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+active.token,'Content-Type':'application/json'},
   body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',signal:cancel
  });
  if(!stillActive()||!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='application/json')return null;
  const progress=await response.json();
  if(!stillActive()||progress?.chapterId!==chapter||progress.release!==release)return null;
  const valid=n=>n===null||Number.isSafeInteger(n)&&n>=1&&n<=200;
  return valid(progress.fragment)&&valid(progress.full)?{fragment:progress.fragment,full:progress.full}:null;
 }catch{return null;}
}
// A narrow transport for public editorial associations and admin writes. No auth tokens leave this closure.
async function heroLinks(op,payload){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/'))throw Error('Links are unavailable');
 const kind=k=>['chapter','news','shop'].includes(k);
 const target=x=>x&&kind(x.kind)&&typeof x.id==='string'&&clubId.test(x.id);
 const write=op==='save', active=current, ticket=epoch;
 let body;
 if(write){
  if(!admin()||!target(payload)||!Number.isSafeInteger(payload.version)||payload.version<0||payload.version>2147483647||
    !Array.isArray(payload.heroIds)||payload.heroIds.length>8||payload.heroIds.some(h=>window.FoxRoster?!Object.hasOwn(FoxRoster.names,h):!['MIA','EMI','AKANE','RIN','YUNA','AYAME','ALICE','SI'].includes(h)))throw Error('Invalid association');
  body={p_kind:payload.kind,p_id:payload.id,p_heroes:payload.heroIds,p_version:payload.version};
 }else{
  if(op!=='read'||!Array.isArray(payload)||payload.length>100||payload.some(x=>!target(x)))throw Error('Invalid associations');
  body={p_targets:payload.map(({kind,id})=>({kind,id}))};
 }
 const name=write?'foxie_hero_links_save':'foxie_hero_links_public';
 const headers={apikey:KEY,'Content-Type':'application/json'};
 if(write)headers.Authorization='Bearer '+active.token;
 const r=await fetch(STUDIO_ORIGIN+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),
    credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9000)});
 if(write&&(active!==current||ticket!==epoch||!admin()))throw Error('Session changed');
 if(!r.ok)throw Object.assign(Error('Association unavailable'),{status:r.status});
 const data=await r.json();
 if(write&&(active!==current||ticket!==epoch||!admin()))throw Error('Session changed');
 return data;
}
async function setArtLikeChoice(draft,key,amount){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/')||!admin()||!feedId.test(draft)||!feedId.test(key)||!Number.isInteger(amount)||amount<0||amount>200)throw Error('Invalid Studio choice');
 const user=current,ticket=epoch;
 const ok=await request('/rest/v1/rpc/foxie_art_like_choice',{method:'POST',token:user.token,body:{p_draft:draft,p_key:key,p_amount:amount}});
 if(ok!==true||ticket!==epoch||user!==current||!admin())throw Error('Studio choice not confirmed');
}
async function profileCard(op,input={}){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/')||!isSignedIn())
  throw Error('Profile requires sign-in');
 const user=current,ticket=epoch;let path,body;
 if(op==='read'){path='foxie_profile_card';body={};}
 else if(op==='save'&&typeof input.name==='string'&&input.name.length>=1&&input.name.length<=60&&
  (input.avatar===undefined||input.avatar===null||profileAvatarOK(input.avatar))&&Number.isInteger(input.version)&&input.version>=0&&input.version<=2147483647){
  path='foxie_profile_card_save';
  body={p_name:input.name,p_avatar:input.avatar??null,p_change_avatar:input.avatar!==undefined,p_version:input.version};
 }else throw Error('Invalid profile request');
 const row=await request('/rest/v1/rpc/'+path,{method:'POST',token:user.token,body});
 if(ticket!==epoch||user!==current||!isSignedIn())throw Error('Profile session changed');
 if(!row||!Number.isInteger(row.version)||row.version<0||!(row.name===null||typeof row.name==='string'&&row.name.length<=60)
  ||!(row.avatar===null||profileAvatarOK(row.avatar)))throw Error('Unexpected profile response');
 return row;
}
const profileAvatarOK=v=>typeof v==='string'&&v.length<=131072&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
async function heroPreference(op,input={}){
 const HERO_IDS=window.FoxRoster?Object.keys(FoxRoster.names):['MIA','EMI','AKANE','RIN','YUNA','AYAME','ALICE','SI'];
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/')||!isSignedIn())
  throw Error('Account required');
 const user=current,ticket=epoch;let path,body;
 if(op==='read'){path='foxie_reader_hero_preferences';body={};}
 else if(op==='set'&&HERO_IDS.includes(input.id)&&['follow','favorite'].includes(input.kind)&&typeof input.selected==='boolean'){
  path='foxie_reader_hero_preference_set';body={p_hero:input.id,p_kind:input.kind,p_selected:input.selected};
 }else throw Error('Invalid preference');
 const row=await request('/rest/v1/rpc/'+path,{method:'POST',token:user.token,body});
 if(ticket!==epoch||user!==current||!isSignedIn())throw Error('Preference session changed');
 if(op==='read'){
  if(!['follow','favorite'].every(k=>Array.isArray(row?.[k])&&row[k].length<=HERO_IDS.length&&row[k].every(id=>HERO_IDS.includes(id))))throw Error('Unexpected preferences');
 }else if(row?.hero!==input.id||row.kind!==input.kind||row.selected!==input.selected)throw Error('Unexpected preference');
 return row;
}
async function savedMaterial(op,input={}){
 if(location.origin!=='https://miafan.ru'||(API!==STUDIO_ORIGIN&&API!==STUDIO_ORIGIN+'/')||!isSignedIn())
  throw Error('Account required');
 const user=current,ticket=epoch;let path,body;
 const kind=['art','feed'].includes(input.kind);
 if(op==='ids'){path='foxie_saved_materials_ids';body={};}
 else if(op==='list'&&kind&&(input.after==null||typeof input.after==='string'&&clubId.test(input.after))){
  path='foxie_saved_materials_list';body={p_kind:input.kind,p_after:input.after??null};
 }else if(op==='set'&&kind&&typeof input.id==='string'&&clubId.test(input.id)&&typeof input.selected==='boolean'){
  path='foxie_saved_material_set';body={p_kind:input.kind,p_id:input.id,p_selected:input.selected};
 }else throw Error('Invalid saved material operation');
 const row=await request('/rest/v1/rpc/'+path,{method:'POST',token:user.token,body});
 if(ticket!==epoch||user!==current||!isSignedIn())throw Error('Saved materials session changed');
 if(op==='ids'&&!['art','feed'].every(k=>Array.isArray(row?.[k])&&row[k].length<=2000&&row[k].every(x=>typeof x==='string'&&clubId.test(x))))throw Error('Invalid saved IDs');
 if(op==='list'&&(!Array.isArray(row?.items)||row.items.length>30||!(row.nextCursor===null||typeof row.nextCursor==='string'&&clubId.test(row.nextCursor))))throw Error('Invalid saved list');
 if(op==='set'&&(row?.id!==input.id||row.kind!==input.kind||row.selected!==input.selected))throw Error('Unexpected saved item');
 return row;
}
async function recoveryAdmin(op,target,invitation){
 if(!admin()||location.hash!=='#admin'||!['status','invite','cancel','revoke','manual_status','manual_issue','manual_revoke'].includes(op))throw Error('Studio required');
 const active=current;
 const result=await request('/functions/v1/foxie-vk-recovery',{method:'POST',token:active.token,body:{op,target,invitation}});
 if(!admin()||active!==current||location.hash!=='#admin')throw Error('Studio required');
 return result;
}
async function vkDonutPilotRequest(action,input={}){
 if(location.origin!=='https://miafan.ru'||!['start','finish','status','unlink'].includes(action))throw Error('PILOT_DISABLED');
 if(!isSignedIn()&&renewal)await renewal;
 const active=current,ticket=epoch;
 if(!isSignedIn())throw Error('SESSION_REQUIRED');
 const body=action==='start'?{action,purpose:input.purpose}:action==='finish'?{action,state:input.state,code:input.code,deviceId:input.deviceId}:{action};
 const response=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-vk-donut-pilot',{
  method:'POST',headers:{Authorization:'Bearer '+active.token,'Content-Type':'application/json'},
  body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)});
 if(ticket!==epoch||!isSignedIn())throw Error('SESSION_REQUIRED');
 return response.json();
}
async function pushPilotRequest(action,subscription){
 if(location.origin!=='https://miafan.ru'||!admin()||!['key','send_self'].includes(action))throw Error('Push pilot disabled');
 const ticket=epoch,authorization='Bearer '+current.token;
 const response=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-push-pilot',{
  method:'POST',headers:{Authorization:authorization,'Content-Type':'application/json'},
  body:JSON.stringify({action,...(action==='send_self'?{subscription}:{})}),credentials:'omit',cache:'no-store',redirect:'error',keepalive:true,signal:AbortSignal.timeout(24000)
 });
 if(ticket!==epoch||!admin())throw Error('Session changed');
 return response.json();
}
async function studioLaunchArchive(action,input={}){
 if(location.origin!=='https://miafan.ru'||!admin()||!(location.hash==='#admin'||location.hash==='#gallery'&&action==='hide_one'&&input.kinds?.length===1&&input.kinds[0]==='art'))throw Error('Studio required');
 const kinds=['art','manga','shop','news'];
 const body={p_action:action};
 if(['preview','archive','lookup','hide_one','show_one'].includes(action)){
  if(!Array.isArray(input.kinds)||input.kinds.length<1||input.kinds.length>4||!input.kinds.every(k=>kinds.includes(k)))throw Error('Invalid archive sections');
  body.p_kinds=input.kinds;
 }
 if(action==='archive'){if(!/^[a-f0-9]{64}$/.test(input.token))throw Error('Invalid confirmation');body.p_token=input.token;}
 if(action==='restore'){if(!clubId.test(input.batch))throw Error('Invalid batch');body.p_batch=input.batch;}
 if(action==='hide_one'||action==='show_one'){if(input.kinds.length!==1||!clubId.test(input.id))throw Error('Invalid publication');body.p_id=input.id;}
 if(action==='lookup'){
  if(input.kinds.length!==1||!Array.isArray(input.ids)||!input.ids.length||input.ids.length>200||!input.ids.every(x=>clubId.test(x)))throw Error('Invalid archive lookup');
  body.p_ids=input.ids;
 }
 const mode={preview:'preview',archive:'archived',restore:'restored',lookup:'lookup',hide_one:'archived',show_one:'restored'};
 if(!Object.hasOwn(mode,action))throw Error('Unsupported archive operation');
 const active=current,ticket=epoch;
 const row=await request('/rest/v1/rpc/foxie_studio_launch_visibility_v2',{method:'POST',token:active.token,body});
 if(ticket!==epoch||active!==current||!admin())throw Error('Studio changed');
 if(row?.state!==mode[action])throw Error('Invalid archive response');
 const counts=x=>kinds.every(k=>Number.isSafeInteger(x?.[k])&&x[k]>=0);
 if(action==='lookup'){
  if(!Array.isArray(row.items)||row.items.length>input.ids.length||row.items.some(x=>!input.ids.includes(x?.id)||typeof x.hidden!=='boolean'))throw Error('Invalid records');
 }else if(action==='hide_one'||action==='show_one'){
  if(row.id!==input.id)throw Error('Invalid record');
 }else{
  if(!counts(row))throw Error('Invalid totals');
  if(action==='preview'&&(!/^[a-f0-9]{64}$/.test(row.token)||row.latest!==null&&(!counts(row.latest)||!clubId.test(row.latest?.id))))throw Error('Invalid preview');
 }
 return row;
}
async function saveCharacter(form){
 if(location.origin!=='https://miafan.ru'||!admin()||!(form instanceof FormData))throw Error('Требуется вход администратора.');
 const active=current,ticket=epoch;
 const response=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-characters',{method:'POST',body:form,headers:{Authorization:'Bearer '+active.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(90000)});
 if(ticket!==epoch||active!==current||!admin())throw Error('Войди в Студию повторно.');
 if(!response.ok)throw Error(response.status===409?'Каталог изменился. Обнови страницу.':response.status===422?'Проверь имя и описание. Не используй символы <, > и &.':'Не удалось сохранить героиню ('+response.status+').');
 return response.json();
}
async function publishZeroVideo(file){
 if(location.origin!=='https://miafan.ru'||!admin())throw Error('Требуется вход администратора.');
 if(file!==null&&(!(file instanceof File)||file.type!=='video/mp4'||file.size>32*1024*1024))throw Error('Выбери MP4 до 32 МБ.');
 const active=current,ticket=epoch;
 const response=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-zero-studio/'+(file?'publish':'reset'),{
  method:'POST',headers:{Authorization:'Bearer '+active.token,'Content-Type':'video/mp4'},
  body:file,credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(120000)
 });
 if(ticket!==epoch||active!==current||!admin())throw Error('Сессия поменялась.');
 if(!response.ok)throw Error('Не удалось опубликовать видео ('+response.status+').');
 return response.json();
}
async function visitorSummary(){
 if(location.origin!=='https://miafan.ru'||API.replace(/\/$/,'')!==STUDIO_ORIGIN||!admin())throw Error('Статистика недоступна.');
 const active=current,ticket=epoch;
 const r=await fetch(STUDIO_ORIGIN+'/functions/v1/foxie-visitors/summary',{headers:{Authorization:'Bearer '+active.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(14000)});
 if(ticket!==epoch||active!==current||!admin())throw Error('Сессия поменялась.');
 if(!r.ok)throw Object.assign(Error('Статистика недоступна.'),{status:r.status});
 const data=await r.json();
 if(ticket!==epoch||active!==current||!admin())throw Error('Сессия поменялась.');
 return data;
}
Object.defineProperty(window,'foxieAccount',{value:Object.freeze({saveCharacter,publishZeroVideo,setArtLikeChoice,visitorSummary,galleryPackRequest,studioVideoRequest,studioLaunchArchive,isAdmin:admin,isStudioRecovering,studioRequest,clubPreview,clubTier,clubHint,clubCurrent,clubExpiry:clubExpiryAt,feedEngagementRequest,isSignedIn,shopAccountRequest,mangaRequest,mangaProgressAvailable,mangaProgress,heroLinks,profileCard,heroPreference,savedMaterial,openLogin:openFrom,openRecoveryCode:()=>openRecovery(true),canRegister:()=>signupsEnabled,openRegistration,openStudioFromMenu,recoveryAdmin,vkDonutPilotRequest,pushPilotRequest}),writable:false,configurable:false});
function notify(value){get('status').textContent=value}
function openFrom(el){opener=el?.isConnected?el:document.activeElement;mode='account';paint();if(!dlg.open)dlg.showModal();(restoring?get('logout'):isSignedIn()?get('profile'):login.elements.email).focus();}
// Password recovery is independent of the session refresh and Studio flows.
const forgot=document.createElement('button');
forgot.type='button';forgot.textContent='Забыли пароль?';forgot.id='fox-forgot';
const studioLogin=document.createElement('button');
studioLogin.type='button';studioLogin.id='fox-studio-login';studioLogin.textContent='Войти по коду Studio';
if(signupsEnabled)login.append(studioLogin,forgot);
const recovery=document.createElement('dialog');
recovery.id='fox-recovery';
recovery.setAttribute('aria-labelledby','fox-recovery-title');
recovery.innerHTML=`
 <div class="fr-head"><h2 id="fox-recovery-title"></h2><button type="button" aria-label="Закрыть" data-close>×</button></div>
 <p data-intro></p><a data-studio-code hidden href="/recover/">Ввести код от Foxie Studio</a>
 <form method="dialog">
  <label>Ник при регистрации<input name="nickname" autocomplete="username" maxlength="24" autocapitalize="none" spellcheck="false" required></label>
  <label data-reset>Резервный код<input name="code" autocomplete="off" maxlength="80" autocapitalize="none" spellcheck="false"></label>
  <label><span data-password></span><input type="password" name="password" required></label>
  <label data-reset>Повторите пароль<input type="password" name="repeat" autocomplete="new-password"></label>
  <button type="submit"></button>
 </form>
 <div data-result hidden><code tabindex="0"></code><button type="button" data-copy>Скопировать код</button></div>
 <p role="status" aria-live="polite"></p>
 <button type="button" data-back></button>`;
if(signupsEnabled)document.body.append(recovery);
const rec=s=>recovery.querySelector(s), formRecovery=rec('form');
const rf=formRecovery.elements, reportRecovery=msg=>{rec('[role=status]').textContent=msg;};
let recoverySerial=0;
function wipeRecovery(){
 ++recoverySerial;formRecovery.reset();rec('code').textContent='';
 rec('[data-result]').hidden=true;reportRecovery('');
}
function closeRecovery(){
 wipeRecovery();if(recovery.open)recovery.close();
}
function openRecovery(issue){
 if(!signupsEnabled||restoring||issue!==isSignedIn()||admin()||recovery.open)return;
 wipeRecovery();
 recovery.dataset.action=issue?'issue':'reset';
 rec('[data-studio-code]').hidden=issue;
 rec('[data-studio-code]').textContent='Ввести код от Foxie Studio';
 rf.code.parentElement.firstChild.nodeValue='Резервный код';
 rf.nickname.parentElement.hidden=rf.password.parentElement.hidden=false;
 rf.nickname.required=rf.password.required=true;
 rec('h2').textContent=issue?'Резервный код':'Восстановление пароля';
 rec('[data-intro]').textContent=issue?
  'Код позволит сменить забытый пароль по нику. Он действует 365 дней и только один раз. После выпуска прежний код перестанет работать.':
  'Введите ник и код, который вы сохранили в настройках профиля. Если код выдала команда FOXIE, выберите «Ввести код от Foxie Studio». Никому не сообщайте пароль или код.';
 login.elements.password.value='';
 if(!issue&&!login.elements.email.value.includes('@'))rf.nickname.value=login.elements.email.value;
 for(const node of recovery.querySelectorAll('[data-reset]')){node.hidden=issue;node.querySelector('input').required=!issue;}
 rec('[data-password]').textContent=issue?'Текущий пароль':'Новый пароль · от 10 символов';
 rf.password.autocomplete=issue?'current-password':'new-password';
 const submit=rec('button[type=submit]');
 formRecovery.hidden=false;submit.disabled=false;submit.textContent=issue?'Получить новый код':'Сменить пароль';
 rec('[data-back]').textContent=issue?'Отмена':'Назад ко входу';
 recovery.showModal();rf.nickname.focus();
}
function openStudioLogin(){
 if(!signupsEnabled||isSignedIn()||restoring||recovery.open||resumeToken)return;
 openRecovery(false);
 if(!recovery.open)return;
 recovery.dataset.action='studio-login';
 rec('h2').textContent='Вход по коду';
 rec('[data-intro]').textContent='Вставьте одноразовый код, который вам лично отправила команда FOXIE. Пароль останется прежним.';
 rec('[data-studio-code]').textContent='Сменить пароль с помощью кода';
 for(const field of [rf.nickname,rf.password,rf.repeat]){
  field.required=false;field.parentElement.hidden=true;field.value='';
 }
 rf.code.parentElement.firstChild.nodeValue='Код от Foxie Studio';
 rec('button[type=submit]').textContent='Войти';
 rf.code.focus();
}
studioLogin.addEventListener('click',openStudioLogin);
forgot.addEventListener('click',()=>openRecovery(false));
for(const b of recovery.querySelectorAll('[data-close],[data-back]'))b.onclick=closeRecovery;
recovery.addEventListener('cancel',e=>{e.preventDefault();closeRecovery();});
window.addEventListener('pagehide',closeRecovery);
window.addEventListener('hashchange',closeRecovery);
rec('[data-copy]').onclick=async()=>{
 const ticket=recoverySerial;
 try{await navigator.clipboard.writeText(rec('code').textContent);
  if(ticket===recoverySerial)reportRecovery('Код скопирован. Сохраните его в менеджере паролей.');
 }catch{if(ticket===recoverySerial)reportRecovery('Выделите код и скопируйте вручную.');}
};
formRecovery.onsubmit=async e=>{
 e.preventDefault();
 const issue=recovery.dataset.action==='issue',submit=rec('button[type=submit]');
 if(submit.disabled||!recovery.open||issue!==isSignedIn()||admin())return;
 const nickname=rf.nickname.value.trim().normalize('NFC'),password=rf.password.value;
 const code=rf.code.value.replace(/[\s-]/g,'').toLowerCase();
 if(recovery.dataset.action==='studio-login'){
  if(!/^[a-f0-9]{40}$/.test(code))return reportRecovery('Вставьте весь код из сообщения.');
  if(resumeToken||restoring||isSignedIn())return;
  const serial=++recoverySerial,attempt=++epoch;
  submit.disabled=true;reportRecovery('Входим в FOXIE…');
  try{
   const result=await request('/functions/v1/foxie-vk-recovery',{method:'POST',body:{op:'manual_login',code}});
   if(serial!==recoverySerial||!recovery.open||attempt!==epoch)return;
   await acceptLogin(result,attempt,'profile');
  }catch(err){
   if(serial===recoverySerial)reportRecovery([400,403].includes(err.status)?
    'Код неверный, использован или истёк. Проверьте код или запросите новый.':
    'Вход не подтверждён. Если код уже использован, запросите новый у команды FOXIE.');
  }finally{if(serial===recoverySerial)submit.disabled=false;}
  return;
 }
 if(!nickValid(nickname))return reportRecovery('Укажите ник при регистрации, а не имя профиля.');
 if(!issue&&!/^[a-f0-9]{40}$/.test(code))return reportRecovery('Проверьте код. В нём 8 групп по 5 символов.');
 if(new TextEncoder().encode(password).length>72)return reportRecovery('Пароль длиннее 72 байт.');
 if(!issue&&Array.from(password).length<10)return reportRecovery('Введите не менее 10 символов.');
 if(!issue&&rf.repeat.value!==password)return reportRecovery('Пароли не совпадают.');
 const ticket=++recoverySerial;
 submit.disabled=true;reportRecovery('Проверяем данные…');
 try{
  const result=await request('/functions/v1/foxie-recovery',{method:'POST',token:issue?current.token:undefined,
    body:issue?{action:'issue',nickname,password}:{action:'reset',nickname,code,password}});
  if(ticket!==recoverySerial||!recovery.open||issue!==isSignedIn())return;
  if(issue){
   if(!/^[a-f0-9]{5}(-[a-f0-9]{5}){7}$/.test(result?.code))throw Error();
   formRecovery.reset();formRecovery.hidden=true;
   rec('[data-intro]').textContent='Сохраните код отдельно от пароля. Он показывается один раз. Никому его не отправляйте.';
   rec('[data-result]').hidden=false;rec('code').textContent=result.code;
   rec('[data-back]').textContent='Готово';reportRecovery('');rec('code').focus();
  }else{
   if(result?.changed!==true)throw Error();
   closeRecovery();login.elements.email.value=nickname;login.elements.password.value='';
   paint('Пароль изменён. Войдите и создайте новый резервный код в настройках.');login.elements.password.focus();
  }
 }catch(err){
  if(ticket!==recoverySerial)return;
  reportRecovery(err.status===429?'Слишком много попыток. Попробуйте позже.':
   err.status===400||err.status===401?(issue?'Проверьте ник и текущий пароль.':'Проверьте ник и код. Возможно, код использован или истёк.'):
   err.status===422?'Выберите другой пароль. Код по-прежнему действует.':
   issue?'Не удалось подтвердить выпуск. Попробуйте создать новый код.':'Нет подтверждения смены пароля. Проверьте вход с новым паролем.');
 }finally{if(ticket===recoverySerial)submit.disabled=false;}
};
function openRegistration(el){
 if(!signupsEnabled||isSignedIn()||restoring)return;
 if(el?.isConnected)opener=el;
 if(!login.elements.email.value.includes('@'))signup.elements.nickname.value=login.elements.email.value;
 mode='signup';paint();if(!dlg.open)dlg.showModal();signup.elements.nickname.focus();
}
signupToggle.addEventListener('click',()=>openRegistration());
signup.querySelector('[data-signup-back]').addEventListener('click',()=>{
 ++signupTicket;signupBusy=false;signup.querySelector('[type=submit]').disabled=false;
 if(signup.elements.nickname.value)login.elements.email.value=signup.elements.nickname.value;signup.reset();mode='account';paint();login.elements.email.focus();
});
signup.addEventListener('submit',async e=>{
 e.preventDefault();
 if(!signupsEnabled||signupBusy||mode!=='signup'||isSignedIn()||restoring)return;
 const nickname=signup.elements.nickname.value.trim().normalize('NFC'),password=signup.elements.password.value;
 if(!nickValid(nickname)){notify('Проверь ник: 3–24 символа, один алфавит и хотя бы одна буква.');signup.elements.nickname.focus();return;}
 if(new TextEncoder().encode(password).length>72||Array.from(password).length<6){notify('Пароль должен содержать не меньше 6 символов и не больше 72 байт.');return;}
 signupBusy=true;const ticket=++signupTicket, authEpoch=epoch, btn=signup.querySelector('[type=submit]');btn.disabled=true;
 const stillOpen=()=>ticket===signupTicket&&authEpoch===epoch&&mode==='signup'&&dlg.open;
 let created=false;
 notify('Создаю аккаунт…');
 try{
  const result=await nickAuth('signup',nickname,password);
  if(!stillOpen())return;
  if(result?.created!==true)throw new Error('Registration not confirmed');
  created=true;
  signup.elements.password.value='';
  notify('Аккаунт создан. Вхожу…');
  const session=await nickAuth('login',nickname,password);
  if(!stillOpen())return;
  await acceptLogin(session,authEpoch,'profile');
 }catch(err){
  if(!stillOpen())return;
  if(created){
   login.elements.email.value=nickname;signup.reset();mode='account';
   paint('Аккаунт создан, но автоматически войти не удалось. Войди с ником и паролем.');
   login.elements.password.focus();
  }else notify(err.status===429?'Слишком много попыток. Попробуй чуть позже.':err.status===409?'Этот ник недоступен. Выбери другой.':err.authCode==='weak_password'?'Выбери более надёжный пароль.':'Не удалось подтвердить создание аккаунта. Если уже отправлял запрос, попробуй войти с этим ником.');
 }finally{if(ticket===signupTicket){btn.disabled=false;signupBusy=false;}}
});
// Closed alpha. Only this authenticated site context holds the session token.
let gameDialog100=null
function clearGame100(){
 gameDialog100?.close();hub101.close();reset102()
 try{localStorage.removeItem('foxie.mia.active')}catch{}
}
async function launchMia100(){
 if(!isSignedIn()||gameDialog100)return
 const release={version:'1.0.0-beta.102',bytes:38633231,folder:'102',commit:'ec99b6a8fc181d04a0759745171fea30e0b06606'}
 const githubBuild='94d0e8ae0c94be7b5eff5741f586e5a64ebd880ab36f0a0a98ebd8062b672bca'
 let deliveryKey
 async function readGithubPiece(piece,token){
  if(!Number.isInteger(piece)||piece<0||piece>=Math.ceil(release.bytes/393216))throw Error()
  if(!deliveryKey)deliveryKey=request('/rest/v1/rpc/mia_delivery_key',{method:'POST',token,body:{build_id_input:githubBuild}})
    .then(r=>crypto.subtle.importKey('raw',Uint8Array.from(atob(r.key),c=>c.charCodeAt(0)),'AES-CBC',false,['decrypt']))
    .catch(e=>{deliveryKey=null;throw e})
  const key=await deliveryKey
  const path='/games/mia-pack/'+release.folder+'/'+piece+'.bin'
  for(const base of ['https://raw.githubusercontent.com/Rigaver1/foxie-world-site/'+release.commit]){
   try{
    const response=await fetch(base+path,{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10500)})
    if(!response.ok)continue
    const bytes=new Uint8Array(await response.arrayBuffer())
    const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-CBC',iv:bytes.slice(0,16)},key,bytes.slice(16)))
    if(plain.length!==Math.min(393216,release.bytes-piece*393216))continue
    let str=''
    for(let i=0;i<plain.length;i+=16384)str+=String.fromCharCode(...plain.subarray(i,i+16384))
    return {body:btoa(str)}
   }catch{}
  }
  throw Error('Mia package unavailable')
 }
 const ownerSession=epoch
 const modal=document.createElement('dialog'),child=document.createElement('iframe')
 const movie=document.querySelector('#foxie-zero-world:not([hidden]) video'),resume=movie&&!movie.paused
 if(resume)movie.pause()
 gameDialog100=modal
 modal.style.cssText='padding:0;border:0;width:100vw;max-width:none;height:100dvh;max-height:none;background:#140b18'
 child.title='FOXIE · Лисья хитрость'
 child.style.cssText='width:100%;height:100%;display:block;border:none'
 child.src='/games/fox-trick/'
 modal.append(child)
 const listen=async e=>{
  if(e.origin!==location.origin||e.source!==child.contentWindow||!e.data||!modal.open)return
  const {kind,id,op,arg}=e.data
  if(kind==='closeMia'){modal.close();return}
  if(kind!=='mia100'||!Number.isSafeInteger(id))return
  const send=(value,error)=>child.contentWindow?.postMessage({kind:'reply100',id,value,error},location.origin)
  try{
   if(!isSignedIn()||ownerSession!==epoch)throw Error()
   const token=current.token
   let data
   if(op==='access')data=await request('/rest/v1/rpc/mia100_access',{token,method:'POST',body:{}})
   else if(op==='read'&&arg.bid===githubBuild)data=await readGithubPiece(arg.piece,token)
   else if(op==='latest')data={id:githubBuild,version:release.version,bytes:release.bytes}
   else if(op==='sync')data=await request('/rest/v1/rpc/mia100_sync',{token,method:'POST',body:{account_id:arg.owner,expected_revision:arg.version,payload:arg.state,write_id:arg.write}})
else throw Error()
   if(ownerSession!==epoch)throw Error()
   send(data)
  }catch{send(null,'unavailable')}
 }
 window.addEventListener('message',listen)
 modal.onclose=()=>{window.removeEventListener('message',listen);modal.remove();gameDialog100=null;if(resume&&movie.isConnected&&!movie.closest("[hidden]"))movie.play().catch(()=>{})}
 document.body.append(modal);modal.showModal()
}
const miaEntry100=document.createElement('button')
miaEntry100.className='miaGame101';miaEntry100.type='button';miaEntry100.textContent='Игры'
miaEntry100.onclick=showGames101
miaEntry100.hidden=true
get('profile').after(miaEntry100)
const gameStyle101=document.createElement('style')
gameStyle101.textContent=`
#zeroMia101{display:none}
html[data-fox-zero-world] #zeroMia101:not([hidden]),html body #zeroMia101:not([hidden]){display:flex;position:fixed;left:50%;transform:translateX(-50%);bottom:calc(94px + env(safe-area-inset-bottom));z-index:45;align-items:center;gap:14px;width:max-content;max-width:90vw;border:1px solid #e6b07f9c;background:linear-gradient(120deg,#492038ec,#1b101ee8);backdrop-filter:blur(14px);border-radius:19px;color:#ffe1bf;box-shadow:0 12px 35px #0e051659;padding:12px 18px;font:600 16px system-ui;cursor:pointer}
#zeroMia101 small{display:block;color:#ffb6ce;font:600 10px system-ui;letter-spacing:1.6px;text-align:left}
#zeroMia101 em{font:24px Georgia;color:#ffce96}
@media(max-width:940px){html:not([data-fox-zero-world]) body #zeroMia101{display:none!important}}
@media(min-width:941px){html body #zeroMia101:not([hidden]){display:flex!important;position:fixed!important;left:auto;right:24px;transform:none;bottom:24px;z-index:10001;cursor:pointer;pointer-events:auto}
html[data-fox-zero-world] #zeroMia101:not([hidden]){left:auto;right:4vw;transform:none;bottom:7vh}}
.miaGame101[hidden]{display:none!important}
html body button.miaGame101:not([hidden]),html body #zeroMia101:not([hidden]){
 appearance:none!important;background:linear-gradient(120deg,#492038,#251426)!important;color:#ffe1bf!important;
 -webkit-text-fill-color:currentColor;border:1px solid #e6b07f99!important;cursor:pointer;box-sizing:border-box
}
html body button.miaGame101:not([hidden]){padding:9px 15px!important;border-radius:14px!important;font:600 14px/1.3 system-ui!important;white-space:nowrap}
html body #fm2-menu .fm2-menu-items button.miaGame101:not([hidden]){
 display:flex!important;align-items:center!important;justify-content:space-between!important;grid-column:1/-1!important;
 position:static!important;transform:none!important;margin:0!important;width:100%!important;min-height:52px!important;padding:12px 16px!important;text-align:left!important
}
#fm2-menu button.miaGame101::after{content:'›';font-size:22px;color:#ffce96}
@media(max-width:940px){
 html[data-fox-zero-world] body #zeroMia101:not([hidden]){bottom:calc(80px + env(safe-area-inset-bottom,0px))!important;padding:10px 16px!important;min-height:44px;gap:8px;font-size:14px;max-width:calc(100vw - 32px)}
 #zeroMia101 small{display:none}
}
html body button.miaGame101:focus-visible,html body #zeroMia101:focus-visible{outline:2px solid #ffce96;outline-offset:3px}
#miaHub101{background:radial-gradient(ellipse at top right,#613044,#1a111e 72%);color:#fff2e4;width:min(92vw,400px);border:1px solid #e2b48680;border-radius:22px;padding:24px;font:15px/1.5 system-ui}
#miaHub101::backdrop{background:#100815c4;backdrop-filter:blur(6px)}
#miaHub101 h2{color:#ffdcad;font:32px Georgia;margin:8px 0 20px}
#miaHub101 small{color:#ffb0ca;letter-spacing:2px}
#miaHub101 button{border:1px solid #ffe6bc52;cursor:pointer;padding:14px;width:100%;margin-top:10px;border-radius:14px;background:#41253a;color:#fff4ea;font:600 15px system-ui}
#miaHub101 button:first-of-type{background:linear-gradient(125deg,#ffedc8,#e6a970);color:#341726}
`
document.head.append(gameStyle101)
const zero101=document.createElement('button'),hub101=document.createElement('dialog')
zero101.id='zeroMia101';zero101.hidden=true;zero101.type='button'
zero101.innerHTML='<em>✦</em><span><small>ИГРЫ · БЕТА</small>Сыграть с Мией</span><em>›</em>'
hub101.id='miaHub101'
hub101.setAttribute('aria-label','Игры FOXIE')
hub101.innerHTML='<small>FOXIE CLUB　/　БЕТА</small><h2>Игры</h2><strong>Лисья хитрость</strong><p>Пять раундов с Мией. Ищи карту, распознавай блеф и меняйся с ней ролями.</p><button>Сыграть с Мией</button><button>Закрыть</button>'
document.body.append(zero101,hub101)
const panel102=document.createElement('details')
panel102.hidden=true;panel102.id='miaBeta102'
panel102.innerHTML='<summary>Управление бета-доступом</summary><form><input type="search" placeholder="Поиск по имени или ID" aria-label="Поиск игрока"><select required aria-label="Пользователь"></select><select aria-label="Срок доступа"><option value="1">На сутки</option><option value="7" selected>На 7 дней</option><option value="30">На 30 дней</option><option value="90">На 90 дней</option></select><button>Выдать доступ</button></form><p role="status"></p><div></div><p>После отзыва сохранённая офлайн-копия может работать до 72 часов.</p>'
hub101.lastElementChild.before(panel102)
gameStyle101.textContent+=`
#miaBeta102{margin-top:16px;border:1px solid #ffcc9a50;border-radius:16px;padding:12px;font:14px/1.45 system-ui;color:#ffebda}
#miaBeta102[hidden]{display:none!important}
#miaBeta102 summary{cursor:pointer;color:#ffce9c;font-weight:600}
#miaBeta102 input,#miaBeta102 select{width:100%;margin-top:6px;border:1px solid #f6bd8855;border-radius:10px;padding:10px;background:#1f1220;color:white;font:16px system-ui}
#miaBeta102 article{padding:10px 0;border-top:1px solid #ffc1af30;overflow-wrap:anywhere}
#miaBeta102 article button{padding:8px;font-size:13px;background:#45213a;color:#ffc9d4}
#miaBeta102 p{font-size:13px;color:#dabecf}
#miaHub101{max-height:92dvh;overflow:auto;overscroll-behavior:contain}
`
const form102=panel102.querySelector('form'),note102=panel102.querySelector('[role=status]'),list102=panel102.querySelector('div')
{
const info=document.createElement('p')
info.textContent='Обновления игры публикуются через GitHub. Загрузка пакетов в Supabase отключена.'
panel102.append(info)
}
const [player102,term102]=form102.querySelectorAll('select'),search102=form102.querySelector('input')
let view102=0,members102=[]
const label102=p=>(p.is_new?'🟢 Новый · ':'')+[...new Set([p.name,p.display].filter(Boolean)),p.id.slice(0,8)].join(' · ')
function filter102(){
 const q=search102.value.trim().toLowerCase()
 const found=members102.filter(p=>(label102(p)+' '+p.id).toLowerCase().includes(q))
 player102.replaceChildren(new Option(found.length?'Выберите игрока ('+found.length+')':'Нет совпадений',''),...found.map(p=>new Option(label102(p)+(p.active?' · доступ есть':''),p.id)))
 player102.value=''
}
search102.oninput=filter102
function reset102(){
 members102=[];player102.replaceChildren();view102++;panel102.hidden=true;panel102.open=false;list102.replaceChildren();form102.reset();note102.textContent=''
}
hub101.addEventListener('close',reset102)
form102.onsubmit=e=>{e.preventDefault();if(player102.value)manage102('grant',player102.value)}
async function manage102(op='list',target_id=null){
 const version=++view102,account=current,days=Number(term102.value)
 if(!isSignedIn())return
 const lock=v=>panel102.querySelectorAll('button,input,select').forEach(b=>b.disabled=v)
 lock(true)
 try{
 const r=await request('/rest/v1/rpc/mia_beta_members',{method:'POST',token:account.token,body:{op,target_id,days}})
 if(version!==view102||account!==current)return
 if(!r?.owner){reset102();return}
 panel102.hidden=false
 if(r.error){note102.textContent=r.error==='owner'?'У владельца уже есть доступ.':'Подтверждённый аккаунт не найден.';return}
 members102=r.users
 search102.value=''
 filter102()
 note102.textContent=(op==='grant'?'Доступ выдан. ':op==='revoke'?'Доступ отозван. ':'')+'Активных тестеров — '+members102.filter(p=>p.active).length
 if(op==='grant')form102.querySelector('input').value=''
 list102.replaceChildren()
 for(const p of members102.filter(p=>p.active||p.expires)){
 const row=document.createElement('article'),btn=document.createElement('button')
 row.textContent=label102(p)+' · '+(p.active?'до '+new Date(p.expires).toLocaleString('ru-RU'):'доступ закрыт')
 btn.type='button';btn.textContent=p.active?'Отозвать доступ':'Выдать снова'
 btn.onclick=()=>{if(p.active){if(confirm('Закрыть доступ для '+label102(p)+'?'))manage102('revoke',p.id)}else{search102.value='';filter102();player102.value=p.id;player102.focus()}}
 row.append(btn);list102.append(row)
 }
 }catch{if(version===view102)note102.textContent='Не удалось проверить доступ. Открой раздел заново.'}
 finally{if(version===view102)lock(false)}
}

function showGames101(){
 if(miaEntry100.hidden||!isSignedIn())return
 if(!hub101.open){hub101.showModal();manage102()}
}
zero101.onclick=launchMia100
hub101.querySelector('button').onclick=()=>{hub101.close();launchMia100()}
hub101.lastElementChild.onclick=()=>hub101.close()
function syncStudioBeta(){
 const panel=document.querySelector('.foxie-studio-entries')?.closest('.foxie-studio-panel')
 if(!panel)return
 let btn=panel.querySelector('[data-mia-members]')
 if(miaEntry100.hidden||!admin()){btn?.remove();return}
 if(btn)return
 btn=document.createElement('button')
 btn.type='button';btn.dataset.miaMembers='';btn.textContent='Бета-доступ к игре'
 btn.style.cssText='margin-top:12px;padding:12px;border:1px solid #625064;border-radius:12px;background:#1a1520;color:#ffce9c;cursor:pointer'
 btn.onclick=()=>{showGames101();panel102.open=true}
 panel.append(btn)
}
new MutationObserver(syncStudioBeta).observe(document.body,{subtree:true,childList:true})
function syncGames101(){
 syncStudioBeta()
 zero101.hidden=miaEntry100.hidden
 if(miaEntry100.hidden&&hub101.open)hub101.close()
 for(const nav of [document.getElementById('navlinks'),document.querySelector('#fm2-menu .fm2-menu-items'),document.getElementById('foxie-account-profile-tools')]){
  if(!nav)continue
  let btn=nav.querySelector('.miaGame101')
  if(!btn&&!miaEntry100.hidden){
   btn=document.createElement('button');btn.className='miaGame101';btn.type='button';btn.textContent='Игры'
   if(nav.closest('#fm2-menu')){
    btn.textContent='Игры · Лисья хитрость'
    btn.onclick=()=>{closeMobileMenu();showGames101()}
    const studio=nav.querySelector('[data-fm2-dest="admin"]')
    if(studio)studio.before(btn);else nav.append(btn)
   }else{btn.onclick=showGames101;nav.append(btn)}
  }
  if(btn&&btn.hidden!==miaEntry100.hidden)btn.hidden=miaEntry100.hidden
 }
}

let checkedMia100=null
function eligibility100(signed){
 if(!signed){checkedMia100=null;miaEntry100.hidden=true;syncGames101();return}
 if(checkedMia100===current)return
 const owner=current;checkedMia100=owner
 request('/rest/v1/rpc/mia100_allowed',{token:owner.token,method:'POST',body:{}}).then(ok=>{
  if(owner===current)miaEntry100.hidden=ok!==true;syncGames101()
 }).catch(()=>{if(owner===current){checkedMia100=null;miaEntry100.hidden=true;syncGames101()}})
}

function paint(msg=''){
 const signed=isSignedIn(), work=mode==='drafts'&&admin();
 const creating=mode==='signup'&&signupsEnabled&&!signed&&!restoring;
 get('title').textContent=work?'Серверные черновики':signed?'Ваш аккаунт FOXIE':creating?'Создай свой аккаунт FOXIE':'Вход в FOXIE';
 signup.hidden=!creating;signupToggle.hidden=!signupsEnabled||signed||restoring||creating;
 login.hidden=signed||restoring||creating;get('actions').hidden=(!signed&&!restoring)||work;get('profile').hidden=!signed;eligibility100(signed);
 get('studio').hidden=!admin();
 get('drafts').hidden=!work;
 notify(msg||(restoring?'Восстанавливаю вход…':signed?(admin()?'Администратор FOXIE':rolePending?'Вход сохранён. Права Studio ещё проверяются.':'Аккаунт читателя'):creating?'Новый аккаунт понадобится, чтобы сохранять любимое и читать дальше с того же места.' :signupsEnabled?'Войди с ником и паролем. Если аккаунт уже был, можно войти по электронной почте.':'Войди с почтой и паролем или закрой окно, чтобы продолжить как гость.'));
}
function goHomeIfAdmin(){
 if(!/^#admin(?:[/?-]|$)/i.test(location.hash))return;
 history.replaceState(history.state,'','#home');
 if(typeof render==='function')render();
}
function clear(publish=false){
 clearGame100();
 closeRecovery();
 clearClubCheck(publish);
 ++epoch;current=null;restoring=false;recoveryPending=false;rolePending=false;
 if(publish)writeResume('');else{resumeToken='';writeTab('');}
 clearTimeout(refreshTimer);mode='account';
 profileMembership.clear();window.dispatchEvent(new Event('foxie:club-session-cleared'));syncFeedAccount();
 login.reset();draftForm.reset();get('draft-list').replaceChildren();goHomeIfAdmin();syncStudio();syncEntries();
}
async function request(path,{method='GET',body,token}={}){
 const headers={apikey:KEY, 'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const r=await fetch(API+path,{method,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(['/functions/v1/foxie-recovery','/functions/v1/foxie-vk-recovery'].includes(path)?35000:12000),body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok){
  let authCode;
  // Only the Auth endpoint can establish permanent refresh-token failure. A blocked role
  // request, a proxy response, or a timeout is not evidence that the session was revoked.
  if((path==='/auth/v1/token?grant_type=refresh_token'||path===nickAuthPath)&&[400,401,403,422].includes(r.status)){
   try{const data=await r.json();authCode=data?.error_code||data?.code||data?.error;}catch{}
  }
  throw Object.assign(new Error('Request rejected'),{status:r.status,authCode});
 }
 const text=await r.text();return text?JSON.parse(text):null;
}
function chooseRole(rows){return Array.isArray(rows)&&rows.length===1;}
async function confirmRole(expected=current){
 if(!expected||expected!==current||Date.now()>=expected.expires)return false;
 const rows=await request('/rest/v1/foxie_studio_admins?select=user_id&limit=1',{token:expected.token});
 if(expected!==current||Date.now()>=expected.expires)return false;
 if(!Array.isArray(rows))throw new Error('Invalid Studio role response');
 rolePending=false;expected.admin=chooseRole(rows);if(!expected.admin){mode='account';goHomeIfAdmin();syncStudio();}syncEntries();
 return expected.admin;
}
function sessionOf(result){
 const ttl=Number(result?.expires_in);
 if(typeof result?.access_token!=='string'||!result.access_token||typeof result.refresh_token!=='string'||!result.refresh_token||!Number.isFinite(ttl)||ttl<=0)throw new Error('Empty session');
 return {token:result.access_token,refresh:result.refresh_token,expires:Date.now()+ttl*1000,admin:false};
}
function scheduleRefresh(){
 clearTimeout(refreshTimer);
 if(current&&resumeToken){
  const ttl=current.expires-Date.now();
  refreshTimer=setTimeout(()=>renew(),Math.max(1000,ttl-Math.min(60000,ttl/2)));
 }
}
function scheduleRecovery(){
 clearTimeout(refreshTimer);recoveryPending=true;
 if(resumeToken)refreshTimer=setTimeout(()=>renew(),15000);
}
function suspendStudio(){
 if(current)current.admin=false;
 if(mode==='drafts')mode='account';
 sync();
}
function followBrowser(row=browserState()){
 if(!browserStore)return false;
 const next=row?.id||null;
 if(next===generation){
  if(row?.refresh)resumeToken=row.refresh;
  return false;
 }
 clear();generation=next;
 if(row?.refresh){
  resumeToken=row.refresh;restoring=true;paint();sync();
  const ticket=epoch;
  if(renewal)void renewal.finally(()=>{if(ticket===epoch&&resumeToken)void renew(true);});
  else void renew(true);
 }else{paint('Вы вышли из аккаунта.');sync();}
 return true;
}
let pendingBrowserFollow=false;
function refreshExpected(ticket){
 if(ticket!==epoch)return false;
 if(browserStore&&(browserState()?.id||null)!==generation){
  pendingBrowserFollow=true;
  return false;
 }
 return true;
}
function renew(initial=false){
 if(renewal||!resumeToken)return renewal;
 clearTimeout(refreshTimer);
 const ticket=epoch;
 if(initial||!isSignedIn()){restoring=true;suspendStudio();paint();}
 renewal=(async()=>{
  try{
   if(!rolePending||!isSignedIn()){
    const updated=await underRefreshLock(async()=>{
     if(!refreshExpected(ticket))return false;
     const row=browserState(),seed=row?.refresh||resumeToken;
     let next;
     try{next=sessionOf(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:seed}}));}
     catch(e){
      if(!refreshExpected(ticket))return false;
      if(INVALID_REFRESH.has(e.authCode)){clear(true);paint('Сеанс закончился. Войди снова.');sync();return false;}
      throw e;
     }
     if(!refreshExpected(ticket))return false;
     writeResume(next.refresh);current=next;rolePending=true;
     return true;
    });
    if(!updated)return;
   }
   if(!refreshExpected(ticket))return;
   restoring=false;
   await confirmRole();
   if(!refreshExpected(ticket))return;
   recoveryPending=false;
   if(admin()&&location.hash==='#admin'&&!document.querySelector('#app .foxie-studio-shell')&&typeof render==='function')render();
   paint();sync();scheduleRefresh();
  }catch(e){
   if(!refreshExpected(ticket))return;
   if(rolePending&&e.status===401)rolePending=false;
   restoring=!isSignedIn();
   scheduleRecovery();suspendStudio();
   paint(restoring?'Связь прервалась. Восстановлю вход, когда сеть появится.':'Вход сохранён. Не удалось перепроверить права Studio, пробую снова.');
  }
 })().finally(()=>{renewal=null;if(pendingBrowserFollow){pendingBrowserFollow=false;followBrowser();}});
 return renewal;
}
const retryConnection=()=>{if(followBrowser())return;if(resumeToken&&(recoveryPending||!isSignedIn()))void renew();};
window.addEventListener('storage',e=>{if(browserStore&&e.storageArea===browserStore&&(e.key===BROWSER_KEY||e.key===null))followBrowser();});
window.addEventListener('online',retryConnection);
window.addEventListener('focus',retryConnection);
window.addEventListener('pageshow',retryConnection);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryConnection();});
async function acceptLogin(result,ticket,destination){
 if(ticket!==epoch)return;
 // Keep the initiating view only when the login came from its own controls.
 // The user still has to confirm each store or club action after sign-in.
 const trigger=dlg.open&&opener?.isConnected?opener:null;
 const startHash=location.hash;
 const keepView=trigger?.closest('.foxie-profile-gate,[data-fox-shop-cart],[data-fox-shop-account]')||
   trigger?.matches('[data-fox-native="account-login"]');
 const next=sessionOf(result);
 closeRecovery();
 const accepted=await underRefreshLock(()=>{
  if(ticket!==epoch||followBrowser())return false;
  current=next;writeResume(current.refresh,true);rolePending=true;return true;
 });
 if(!accepted||ticket!==epoch)return;
  try{await confirmRole();if(ticket!==epoch)return;recoveryPending=false;scheduleRefresh();}
  catch{if(ticket!==epoch)return;suspendStudio();scheduleRecovery();}
  signup.reset();login.reset();
  // Stay at the already-open Club offer when its own action asked for sign-in.
  // Never save or follow a destination supplied by the URL or initiate payment.
  const offer=opener?.closest('[data-fox-club-detail]');
  const continueClub=location.hash==='#club'&&dlg.open&&opener?.isConnected&&opener.getClientRects().length>0&&
   opener.matches('button[data-vk-detail="login"],button[data-vk-detail="check"],button[data-vk-detail="purchase"]')&&
   ['BASIC','PREMIUM','VIP'].includes(offer?.dataset.foxClubDetail);
  const stay=continueClub||(keepView&&dlg.open&&location.hash===startHash);
 mode='account';paint();if(dlg.open)dlg.close();
 if(!stay)go(destination);
 sync();
}
login.addEventListener('submit',async e=>{
 e.preventDefault();const button=login.querySelector('button');if(button.disabled||restoring)return;
 const values=new FormData(login);
 const identity=String(values.get('email')).trim().normalize('NFC');
 const byNick=signupsEnabled&&!identity.includes('@');
 if(byNick&&!nickValid(identity)){
  notify('Проверь ник: от 3 до 24 символов, один алфавит и хотя бы одна буква.');
  login.elements.email.focus();return;
 }
 if(!byNick){
  const email=document.createElement('input');email.type='email';email.required=true;email.value=identity;
  if(!email.checkValidity()){notify('Проверь адрес электронной почты.');login.elements.email.focus();return;}
 }
 button.disabled=true;const ticket=++epoch;
 login.elements.password.value='';notify('Проверяю вход…');
 try{
  const password=String(values.get('password'));
  const result=byNick?await nickAuth('login',identity,password):
   await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:identity,password}});
  if(ticket!==epoch)return;
  await acceptLogin(result,ticket,'home');
 }catch(e){if(ticket===epoch){clear();login.elements.email.value=String(values.get('email')).trim();login.elements.password.focus();paint(e.status===400||e.status===401?(signupsEnabled?'Не удалось войти. Проверь ник или почту и пароль.':'Не удалось войти. Проверь почту и пароль.'):e.status===429?'Слишком много попыток. Попробуй чуть позже.':'Не удалось проверить вход. Попробуй ещё раз.');}}
 finally{button.disabled=false;}
});
async function signOut(){
 if(followBrowser())return;
 const token=current?.token;clear(true);paint('Вы вышли из аккаунта.');
 if(dlg.open)dlg.close();go('home');syncEntries();
 if(token)try{await request('/auth/v1/logout?scope=local',{method:'POST',token});}catch{}
}
get('logout').addEventListener('click',signOut);
get('profile').addEventListener('click',()=>{dlg.close();go('profile')});
function closeMobileMenu(){
 const menu=document.getElementById('fm2-menu');
 if(!menu?.open)return;
 menu.close();
 document.querySelector('[aria-controls="fm2-menu"]')?.setAttribute('aria-expanded','false');
 if(history.state?.fm2Menu)history.replaceState({...history.state,fm2Menu:null},'',location.href);
}
function openStudioFromMenu(control,navigate){
 if(!control?.closest('#fm2-menu[open] .fm2-menu-items')||typeof navigate!=='function')return;
 return openStudio(control,navigate);
}
async function openStudio(button,navigate){
 const expected=current;if(!admin()||button.getAttribute('aria-busy')==='true'||button.disabled)return;
 button.setAttribute('aria-busy','true');if(button instanceof HTMLButtonElement)button.disabled=true;try{
  if(!await confirmRole(expected)){
   if(expected===current&&dlg.open)paint('У этого аккаунта нет доступа к Studio.');
   return;
  }
  if(navigate){navigate();return;}
  if(dlg.open)dlg.close();closeMobileMenu();go('admin');syncStudio();
 }catch{
  if(expected===current){rolePending=true;suspendStudio();scheduleRecovery();if(!navigate){openFrom(button);paint('Не удалось проверить права Studio. Попробую снова.');}}
 }finally{button.removeAttribute('aria-busy');if(button instanceof HTMLButtonElement)button.disabled=false;}
}
get('studio').addEventListener('click',e=>openStudio(e.currentTarget));
async function loadDrafts(expected){
 const rows=await request('/rest/v1/foxie_studio_drafts?select=id,title,created_at&order=created_at.desc&limit=20',{token:expected.token});
 if(expected!==current||!admin())return;
 get('draft-list').replaceChildren(...rows.map(row=>{const el=document.createElement('li');el.textContent=row.title;return el;}));
}
async function draftScreen(button){
 if(!admin())return;const expected=current;openFrom(button);
 try{if(await confirmRole(expected)){mode='drafts';paint();await loadDrafts(expected);draftForm.elements.title.focus();}}
 catch{paint('Не удалось открыть серверные черновики.');}
}
draftForm.addEventListener('submit',async e=>{
 e.preventDefault();const expected=current, button=draftForm.querySelector('button');if(!admin()||button.disabled)return;
 const payload=new FormData(draftForm), title=String(payload.get('title')).trim();if(!title){notify('Введите название.');return;}
 button.disabled=true;
 try{
  await request('/rest/v1/foxie_studio_drafts',{method:'POST',token:expected.token,body:{title,body:String(payload.get('body'))}});
  if(expected!==current)return;draftForm.reset();notify('Черновик сохранён. Он не опубликован.');
  try{await loadDrafts(expected);}catch{if(expected===current)notify('Черновик сохранён, но список пока не обновился.');}
 }catch(e){if(expected===current)notify(e.status===401||e.status===403?'Нет доступа. Войдите снова.':'Не удалось сохранить. Введённый текст оставлен.');}
 finally{button.disabled=false;}
});
get('back').addEventListener('click',()=>{mode='account';paint();get('profile').focus()});
get('close').addEventListener('click',()=>dlg.close());
dlg.addEventListener('close',()=>{if(mode==='signup'){++signupTicket;signupBusy=false;signup.reset();signup.querySelector('[type=submit]').disabled=false;mode='account';}if(opener?.isConnected)opener.focus({preventScroll:true});});
document.addEventListener('click',e=>{
 const hit=e.target.closest('button,a');if(!hit||dlg.contains(hit))return;
 if(location.hash==='#admin'&&hit.matches('button[data-studio-module="arts"]')&&
    studioDestination()&&!window.foxieStudioPublic){
  e.preventDefault();e.stopImmediatePropagation();
  const status=document.querySelector('[data-fsap-availability]');
  if(status)status.textContent='Редактор ещё не загрузился. Проверьте сеть и обновите страницу.';
  return;
 }
 const label=(hit.getAttribute('aria-label')||hit.textContent).trim();
 if(label!=='Профиль')return;
 if(!hit.closest('header,#fm2-menu')&&hit.getAttribute('href')!=='#profile')return;
 if(current&&(hit.closest('#fm2-menu')||hit.getAttribute('href')==='#profile'))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(current){go('profile');return;}
 closeMobileMenu();openFrom(hit);
},true);
// The public domain has no local write fallback. Keep the offline editor in the
// portable build, without changing or deleting any saved browser data.
const publicStudio=location.origin==='https://miafan.ru';
if(publicStudio&&window.visualViewport){
 const viewport=window.visualViewport,doc=document.documentElement;
 const updateStudioViewport=()=>{
  const keyboard=location.hash==='#admin'&&viewport.scale===1&&innerHeight-viewport.height>80;
  doc.toggleAttribute('data-foxie-studio-keyboard',keyboard);
  if(keyboard){
   doc.style.setProperty('--foxie-studio-view-height',viewport.height+'px');
   doc.style.setProperty('--foxie-studio-view-top',viewport.offsetTop+'px');
  }
 };
 viewport.addEventListener('resize',updateStudioViewport);
 viewport.addEventListener('scroll',updateStudioViewport);
 window.addEventListener('hashchange',updateStudioViewport);
}

const dashboardRows=[["Галерея",[["GAL-01","Предпросмотр файла","На сайте","Проверить без сети и после выбора другого файла на телефоне"],["GAL-02","Одиночный выпуск → Галерея, Лента, Viewer","Проверено на сайте","Повторить на телефоне и проверить обновление без дубля"],["GAL-03","Пакетная загрузка","На сайте","Проверить частичный отказ и повтор только неудачных файлов"],["GAL-04","Автор, героиня и категории","Частично","Сверить выбор, фильтры, отображение и редактирование"],["GAL-05","Уровень доступа к арту","Частично","Проверить Basic/Premium/VIP на аккаунтах и после отзыва"],["GAL-06","Правка, архив, восстановление","Частично","Проверить редакции, две вкладки, архив и ссылки; без удаления купленного"]]],["Публикации и новости",[["PUB-01","Черновик и предпросмотр новости","На сайте","Полный цикл на телефоне и ПК"],["PUB-02","Выпуск новости в Ленту","Проверено на сайте","Тестовая новость появляется один раз"],["PUB-03","Правка, архив, расписание","Частично","Проверить правку/архив на отдельной записи; расписание и повтор задачи разработать"],["PUB-04","Подборки артов и релизы манги в Ленте","Частично","Подборка только по явной команде; одна карточка главы на все редакции"]]],["Медиатека",[["MED-01","Поиск и открытие арта без повторной загрузки","Проверено на ПК","Проверить поиск, навигацию и открытие на телефоне"],["MED-02","Связи файлов, фильтры и состояние обработки","Частично","Связать файл с материалом; показывать статус, ошибку и повтор"],["MED-03","Крупные файлы и восстановление загрузок","Частично","Проверить лимиты, замерить задержку; довести восстановление очереди"]]],["Манга",[["MAN-01","Серия → том → черновик главы","Тестовая сборка","Проверить в Studio на сайте после подключения хранилища"],["MAN-02","Загрузка, порядок, предпросмотр страниц","Ждёт доступа к Яндексу","Проверить одну непубличную главу с телефона и ПК"],["MAN-03","Публикация → Каталог, Лента, читалка","Тестовая сборка","Включить отдельно после приёмки черновика и проверять на разрешённой главе"],["MAN-04","Обложка, бесплатный фрагмент, уровни","Частично","Доработать обложку; проверить фрагмент и закрытые страницы в реальных ролях"],["MAN-05","Прогресс чтения на двух устройствах","Тестовая сборка","Применить отдельное изменение БД и пройти сценарии восстановления"]]],["Каталог магазина",[["SHOP-01","Карточка, цена, предпросмотр, черновик","Тестовая сборка","Включить только внутренний редактор, без публикации и оплаты"],["SHOP-02","Подбор состава наборов из артов и глав","Не готово","Связать товар с материалами; сохранять состав и версии при покупке"],["SHOP-03","Публикация, обновление цены, архив","Частично","Держать публичный каталог выключенным до проверки корзины и состава"]]],["Заказы",[["ORD-01","Серверная корзина, цена и сумма заказа","Не готово","Подтвердить расчёт на сервере, повтор и параллельные вкладки"],["ORD-02","История заказа и доступ в библиотеке","Не готово","Один заказ, одна выдача прав; старые покупки не меняются"],["ORD-03","Отмена, возврат, оплата","Не готово","Проверить в песочнице; не включать реальные списания"]]],["Участники FOXIE CLUB",[["MEM-01","Поиск участника и выдача уровня","На сайте","Проверить выдачу и продление на отдельной тестовой учётке"],["MEM-02","Смена, отзыв уровня, истечение","Частично","Проверить правила на сайте после повторного входа и на другом устройстве"]]],["Клубный контент",[["CLUB-01","Клубный доступ к артам и замки","Частично","Гостевой замок проверен; проверить матрицу Basic/Premium/VIP и отозванный уровень"],["CLUB-02","Редактор тарифов, календаря и материалов клуба","Не готово","Проработать выпуск материалов и отображение по уровню; не смешивать подписку с покупкой"]]],["Героини",[["HER-01","Привязка контента к героине","Частично","Проверить, что фильтры, Лента и профиль героини используют один ID"],["HER-02","Имя, описание, обложка, галерея героини","Не готово","Серверный редактор с предпросмотром; не дублировать выбор героинь в профиле"]]],["Главная и оформление",[["LOOK-01","Реестр слотов изображений для всех страниц","Тестовая сборка","Развести общие и отдельные слоты и проверить текущие версии экранов"],["LOOK-02","Замена баннера, мобильный/ПК предпросмотр","Частично","Подключить серверную загрузку и независимые превью"],["LOOK-03","Публикация одной правки, история и откат","Тестовая сборка","Проверить замену одного слота и возврат предыдущей версии на сайте"]]],["Пользователи и журнал",[["USER-01","Вход, выход, доступ Studio только админу","На сайте","Пройти вход, F5 и выход на ПК/телефоне: гость, читатель, админ"],["USER-02","Профиль, библиотека, синхронизация действий","Частично","Проверить с двух устройств без локальных подмен и без влияния на чужие данные"],["USER-03","Редактор ролей и журнал операций","Не готово","Кто, когда, что изменил, версия, результат; без токенов, паролей и файлов"]]],["Обзор и настройки",[["DASH-01","Дашборд готовности по функциям","Проект","Заменить общий блок «В разработке» группами с действиями и статусами"],["DASH-02","Настройки, состояние сервисов и ошибки","Не готово","Показывать состояние GitHub/Supabase/Яндекс без секретов; отдельно от готовности функций"],["DASH-03","Мобильная шапка, навигация и читаемость","Нужно исправить","На снимке шапка перекрывает заголовок; учесть верхний, нижний отступы и safe area"],["DASH-04","Сквозная приёмка и откат","Не готово","Проверить роли и критические пути на ПК/телефоне, сеть, повтор, восстановление"]]]];
const studioEsc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function studioStatus(status){
 return status.startsWith('Проверено')?'verified':status==='На сайте'?'live':
  status.startsWith('Ждёт')?'blocked':status==='Частично'||status==='Нужно исправить'?'check':'work';
}
function studioDashboard(){
 return `<section class="foxie-studio-panel" data-studio-dashboard aria-labelledby="fox-studio-progress">
  <div><p class="fsd-kicker">Проверки по функциям · 7 декабря</p><h2 id="fox-studio-progress">Готовность Studio</h2></div>
  <div class="fsd-next"><strong>Сейчас: Арты</strong><p>Проверяем путь от выбора файла до публикации и доступа в Галерее. Другие разделы пока не меняем.</p><button type="button" data-fsd-arts>К функциям артов</button></div>
  <div class="fsd-filters"><label>Поиск по функциям<input type="search" data-fsd-search placeholder="Например, предпросмотр"></label><label>Статус<select data-fsd-filter><option value="">Все</option><option value="verified">Проверено на сайте</option><option value="live">На сайте</option><option value="check">Нужно проверить</option><option value="work">В работе</option><option value="blocked">Заблокировано</option></select></label></div>
  <p role="status" data-fsd-count>40 функций</p>
  <div class="fsd-groups">${dashboardRows.map(([name,rows],i)=>`<details data-fsd-group ${i===0?'open':''}><summary>${studioEsc(i===0?'Арты · Галерея':name)} <small>${rows.length}</small></summary><div class="fsd-rows">${rows.map(([id,title,status,next])=>`<details data-fsd-row data-fsd-state="${studioStatus(status)}"><summary><span>${studioEsc(title)}</span><small>${studioEsc(status)}</small></summary><div><p>${studioEsc(next)}</p><p class="fsd-id">${studioEsc(id)}</p></div></details>`).join('')}</div></details>`).join('')}</div></section>`;
}
const fsdStyle=document.createElement('style');fsdStyle.textContent=`
#app .foxie-studio-shell [data-fsd-group][hidden],#app .foxie-studio-shell [data-fsd-row][hidden],#app .foxie-studio-shell .fsd-legacy[hidden]{display:none!important}
#app .foxie-studio-shell:has([data-studio-dashboard]) .fsd-kicker,#app .foxie-studio-shell .fsd-id{color:#ccc4d8;font-size:.81rem;margin:0 0 .25rem}
#app .foxie-studio-shell [data-studio-dashboard]{background:#1b1922}
#app .foxie-studio-shell .fsd-next{background:#242433;border:1px solid #625772;border-radius:12px;padding:12px}
#app .foxie-studio-shell .fsd-next p{margin:6px 0 10px}
#app .foxie-studio-shell .fsd-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
#app .foxie-studio-shell .fsd-filters label{display:grid;min-width:0;gap:4px}
#app .foxie-studio-shell .fsd-filters :is(input,select){min-height:44px;width:100%;min-width:0;padding:7px 10px;color:#fff;background:#2c2938;border:1px solid #82738f;border-radius:8px;font-size:1rem}
#app .foxie-studio-shell .fsd-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:10px}
#app .foxie-studio-shell .fsd-groups>details{min-width:0;border:1px solid #665b70;border-radius:12px;background:#282333;scroll-margin-block-start:84px}
#app .foxie-studio-shell .fsd-groups summary{min-height:44px;padding:11px 12px;box-sizing:border-box;cursor:pointer;overflow-wrap:anywhere}
#app .foxie-studio-shell .fsd-groups summary:focus-visible{outline:2px solid #e6ecff;outline-offset:-3px;border-radius:8px}
#app .foxie-studio-shell .fsd-rows{padding:0 8px 8px}
#app .foxie-studio-shell [data-fsd-row]{border-top:1px solid #62586b}
#app .foxie-studio-shell [data-fsd-row] :is(summary>small,.fsd-id){display:block;color:#ddd5e7;font-size:.82rem;margin-top:3px}
#app .foxie-studio-shell [data-fsd-row]>div{padding:0 12px 9px}
#app .foxie-studio-shell [data-fsd-row]>div p{margin:0 0 4px}
@media (max-width:760px){#app .foxie-studio-shell:has([data-studio-dashboard]){padding-block-start:calc(68px + env(safe-area-inset-top,0px));padding-block-end:calc(82px + env(safe-area-inset-bottom,0px))}
#app .foxie-studio-shell .fsd-groups,#app .foxie-studio-shell .fsd-filters{grid-template-columns:minmax(0,1fr)}}
`;
function filterStudioDashboard(event){
 const target=event.target;
 if(!target.matches?.('[data-fsd-search],[data-fsd-filter]')||location.hash!=='#admin'||!admin())return;
 const view=target.closest('[data-studio-dashboard]');if(!view)return;
 const q=view.querySelector('[data-fsd-search]').value.trim().toLocaleLowerCase('ru');
 const state=view.querySelector('[data-fsd-filter]').value;let shown=0;
 for(const group of view.querySelectorAll('[data-fsd-group]')){
  let count=0;const section=group.firstElementChild.textContent.toLocaleLowerCase('ru');
  for(const row of group.querySelectorAll('[data-fsd-row]')){
   row.hidden=!!((state&&row.dataset.fsdState!==state)||(q&&!(section+' '+row.textContent.toLocaleLowerCase('ru')).includes(q)));
   if(!row.hidden)count++;
  }
  group.hidden=!count;if(count&&(q||state))group.open=true;shown+=count;
 }
 view.querySelector('[data-fsd-count]').textContent=shown?'Найдено: '+shown:'Функции не найдены';
}
if(publicStudio&&typeof adminPage==='function'){
 document.head.append(fsdStyle);
 document.addEventListener('input',filterStudioDashboard);
 document.addEventListener('change',filterStudioDashboard);
 document.addEventListener('click',event=>{
  const action=event.target.closest?.('[data-fsd-arts]');
  if(!action||location.hash!=='#admin'||!admin())return;
  const group=action.closest('[data-studio-dashboard]')?.querySelector('[data-fsd-group]');
  if(!group)return;
  const view=action.closest('[data-studio-dashboard]');
  view.querySelector('[data-fsd-search]').value='';
  const filter=view.querySelector('[data-fsd-filter]');filter.value='';
  filter.dispatchEvent(new Event('change',{bubbles:true}));
  group.open=true;group.firstElementChild.focus({preventScroll:true});group.scrollIntoView({block:'start'});
 });
 adminPage=function(){
  if(!admin())return page('FOXIE Studio','Для работы нужен аккаунт администратора.', '');
  return `<div class="foxie-studio-shell" role="region" aria-labelledby="foxie-studio-title">
    <h1 id="foxie-studio-title">FOXIE Studio</h1>
    <section class="foxie-studio-panel" aria-labelledby="fox-studio-sections">
     <h2 id="fox-studio-sections">Публикации</h2>
     <nav class="foxie-studio-entries" aria-label="Редакторы Studio">
      <button type="button" aria-label="Редактор артов" data-studio-module="arts" aria-haspopup="dialog">
       <strong>Опубликовать арт</strong><small>Галерея и Лента FOXIE</small>
      </button>
     </nav>
     <div data-foxie-studio-tools></div>
    </section>
    ${studioDashboard()}
    <section class="foxie-studio-panel fsd-legacy" hidden aria-label="Служебное состояние модулей">
     <ul class="foxie-studio-pending">
      <li data-news-coming>Новости и публикации</li><li data-manga-coming>Манга</li><li data-shop-coming>Каталог магазина</li><li>Заказы</li>
      <li>Клубный контент</li><li>Героини</li><li>Главная и оформление</li>
      <li data-media-coming>Медиатека</li><li>Пользователи и журнал</li><li>Обзор и настройки</li>
     </ul>
    </section>
   </div>`;
 };
}
function syncStudio(){
 const old=document.getElementById('foxie-account-studio-note');
 const root=document.getElementById('app');
 const present=admin()&&location.hash==='#admin';
 if(!present){old?.remove();return;}
 if(old||!root)return;
 const banner=document.createElement('aside');banner.id='foxie-account-studio-note';
 const note=document.createElement('span');
 note.textContent=publicStudio?'Серверная Studio. Черновики видны только редакторам.':
  studioDestination()?'Галерея публикует арты на сайт. Остальные редакторы сохраняют изменения в этом браузере.':'Локальные инструменты работают только в этом браузере.';
 const availability=document.createElement('span');availability.dataset.fsapAvailability='1';availability.setAttribute('role','status');
 const button=document.createElement('button');button.type='button';button.className='btn outline';button.textContent='Черновики текстов';button.dataset.studioTextNotes='1';
 button.addEventListener('click',()=>draftScreen(button));
 const tools=root.querySelector('[data-foxie-studio-tools]');
 if(tools){banner.append(button,availability);tools.append(banner);}
 else{banner.append(note,button,availability);root.prepend(banner);}
}
function accountButton(action,label){
 const button=document.createElement('button');button.type='button';
 button.dataset.foxieAccountEntry=action;button.textContent=label;
 button.addEventListener('click',()=>action==='studio'?openStudio(button):signOut());
 return button;
}
function ensureMenu(container){
 if(!container)return;
 const existing=container.querySelector(':scope > [data-fm2-dest=admin],:scope > [data-foxie-account-entry="studio"]');
 if(!admin()){container.querySelectorAll(':scope > [data-fm2-dest=admin],:scope > [data-foxie-account-entry="studio"]').forEach(el=>el.remove());return;}
 if(existing)return;
 if(!container.closest('#fm2-menu')){container.append(accountButton('studio','FOXIE Studio'));return;}
 const row=document.createElement('a');row.href='#admin';row.dataset.fm2Dest='admin';
 row.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 19l4-1 10-10-3-3L6 15zM13 8l3 3"/></svg><span><strong>FOXIE Studio</strong><small>Управление публикациями</small></span><b aria-hidden="true">›</b>';
 container.append(row);
}
function syncEntries(){
 syncGames101();
 ensureMenu(document.getElementById('navlinks'));
 ensureMenu(document.querySelector('#fm2-menu .fm2-menu-items'));
 const body=document.querySelector('#fox-profile-content');
 const root=document.getElementById('app');
 const old=document.getElementById('foxie-account-profile-tools');
 if(!isSignedIn()||!/^#profile(?:$|-)/.test(location.hash)||!root){old?.remove();return;}
 const fx5=root.querySelector('.fx5-profile');
 if(fx5&&fx5.dataset.pwPane!=='settings'){old?.remove();return;}
 const kind=admin()?'admin':'reader';
 if(old?.dataset.kind===kind&&(fx5?old.parentElement===fx5.querySelector('#fp-body'):body?old.previousElementSibling===body:old.parentElement===root))return;
 old?.remove();
 const tools=document.createElement('section');tools.id='foxie-account-profile-tools';tools.dataset.kind=kind;
 tools.setAttribute('aria-label','Аккаунт FOXIE');
 const label=document.createElement('p');label.textContent=kind==='admin'?'Аккаунт FOXIE · Администратор':'Аккаунт FOXIE · Читатель';
 tools.append(label);
 if(kind==='admin')tools.append(accountButton('studio','FOXIE Studio'));
 tools.append(accountButton('logout','Выйти'));if(fx5)fx5.querySelector('#fp-body')?.append(tools);else if(body)body.after(tools);else root.prepend(tools);
}
/* Only profile presentation uses this cache. Art and Manga retain their server checks. */
const profileMembership=(()=>{
 if(!publicStudio||typeof window.foxPrivateTier!=='function')return {sync(){},clear(){}};
 const tiers=['free','basic','premium','vip'];
 const ui=()=>document.querySelector('#app .pw-profile');
 const onProfile=()=>/^#profile(?:$|-)/.test(location.hash);
 const blocked=()=>!!document.querySelector('#modal.open, dialog[open]')||!!document.activeElement?.closest('[data-profile-inline-settings]');
 let state='idle',rank=0,request=0,checkTimer=0,entered=false,painted=new WeakMap();
 window.foxPrivateTier=()=>tiers[clubCurrent()??clubHint()??0];
 const make=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n;};
 // Restore the old Private World medallion within the current profile header.
 function restoreCrest(root,tier){
  const head=root.querySelector('.fx5-profile-head'),avatar=head?.querySelector('.fx5-avatar');
  if(!avatar)return;
  const orbit=head.querySelector(':scope > .fx5-profile-orbit');
  if(tier==='free'){
   if(orbit){orbit.replaceWith(avatar);head.removeAttribute('data-foxie-profile-crest');}
   return;
  }
  if(orbit&&head.dataset.foxieProfileCrest===tier)return;
  const next=orbit||make('div','');
  next.className='pw-orbit fx5-profile-orbit';
  if(!orbit){avatar.before(next);next.append(avatar);}
  const seal=next.querySelector('.pw-tier-seal')||make('span','');
  seal.className='pw-tier-seal';
  seal.setAttribute('aria-hidden','true');
  const icon={basic:'award',premium:'gem',vip:'crown'}[tier];
  if(icon&&typeof I==='function')seal.innerHTML=I(icon);
  if(!seal.isConnected)next.append(seal);
  head.dataset.foxieProfileCrest=tier;
 }
 function draws(){
  const root=ui();
  if(!onProfile()||!root)return;
  const tier=window.foxPrivateTier();
  // Avoid closing a modal or replacing a form while it is being used.
  if(root.dataset.pwTier!==tier&&!blocked()&&typeof render==='function'){
   render(false);
   if(ui()!==root)return draws();
  }
  restoreCrest(root,root.dataset.pwTier===tier?tier:'free');
  const stamp=state+':'+tier+':'+isSignedIn();
  if(painted.get(root)===stamp)return;
  painted.set(root,stamp);
  const expiry=root.querySelector('.pw-expiry');
  const hint=state!=='ready'&&clubHint();
  if(expiry)expiry.textContent=state==='ready'&&rank>0?'Активный доступ FOXIE CLUB':
   hint?'Последний подтверждённый уровень: '+tiers[hint].toUpperCase():
   state==='loading'?'Проверяем тариф…':state==='error'?'Тариф не удалось проверить':'Обычный аккаунт';
  const panel=root.querySelector('.pw-club');
  if(!panel)return;
  const active=state==='ready'&&rank>0&&isSignedIn();
  const badge=make('span','FOXIE CLUB');badge.className='pw-kicker';
  const heading=make('h2',active?'Ваш тариф: '+tier.toUpperCase():hint?'Последний уровень: '+tiers[hint].toUpperCase():'FOXIE CLUB');
  const message=make('p',active?'Материалы вашего уровня и всех предыдущих уровней доступны.':
   state==='loading'||hint&&state==='idle'?'Проверяем доступ по аккаунту…':
   state==='error'?'Не удалось проверить тариф. Это не означает, что доступ закончился.':
   state==='ready'?'Активного клубного тарифа нет.':'Войдите, чтобы проверить клубный доступ.');
  message.setAttribute('role','status');
  const link=(text,href)=>{const a=make('a',text);a.href=href;a.className='pw-primary';return a;};
  panel.replaceChildren(badge,heading,message);
  if(active){
   const links=make('div','');links.className='pw-club-links';
   links.append(link('Клубные арты →','#gallery'),link('Читать мангу →','#manga'));
   panel.append(links);
  }else if(state==='error'){
   const retry=make('button','Проверить снова');retry.type='button';retry.className='pw-primary';
   retry.addEventListener('click',()=>refresh(true,true));panel.append(retry);
  }else if(state!=='loading')panel.append(link('Открыть FOXIE CLUB →','#club'));
 }
 function clear(){
  ++request;clearTimeout(checkTimer);rank=0;state='idle';entered=false;draws();
 }
 function refresh(showLoading=false,fresh=false){
  if(!onProfile()||!isSignedIn()){if(state!=='idle')clear();draws();return;}
  if(state==='loading')return;
  clearTimeout(checkTimer);
  const id=++request;
  if(showLoading||state==='idle'||state==='error'){state='loading';draws();}
  void clubTier({fresh}).then(value=>{
   if(id!==request||!isSignedIn()||!onProfile())return;
   rank=value;state='ready';draws();
  },()=>{
   if(id!==request||!isSignedIn()||!onProfile())return;
   state='error';rank=0;draws();
  }).finally(()=>{
   if(id===request&&onProfile()&&isSignedIn())checkTimer=setTimeout(()=>refresh(),60000);
  });
 }
 function sync(){
  const here=onProfile();
  if(entered&&!here){clear();return;}
  if(here&&!entered){entered=true;refresh(true);}
  else if(here&&isSignedIn()&&state==='idle')refresh(true);
  draws();
 }
 window.addEventListener('foxie:club-status-confirmed',()=>{
  if(!onProfile())return;const next=clubCurrent();if(next===null)return;rank=next;state='ready';draws();
 });
 window.addEventListener('focus',()=>{if(onProfile()&&document.visibilityState!=='hidden')refresh();});
 window.addEventListener('online',()=>{if(onProfile())refresh();});
 document.addEventListener('visibilitychange',()=>{if(onProfile()&&!document.hidden)refresh();});
 document.addEventListener('close',()=>{if(onProfile())draws();},true);
 return {sync,clear};
})();

let studioPhase='neither';
function sync(){
 warmClubStatus();profileMembership.sync();syncEntries();syncStudio();syncFeedAccount();
 const next=admin()?'ready':isStudioRecovering()?'recovering':'neither';
 if(next!==studioPhase){studioPhase=next;window.dispatchEvent(new Event('foxie:studio-session-change'));}
}
window.addEventListener('foxie:club-access-changed',()=>{if(isSignedIn())void clubTier({fresh:true}).catch(()=>{});});
window.addEventListener('hashchange',()=>{if(!admin()&&!isStudioRecovering())goHomeIfAdmin();sync();});
const watcher=new MutationObserver(sync);
watcher.observe(document.getElementById('app'),{childList:true,subtree:true});
watcher.observe(document.getElementById('navlinks'),{childList:true});
function observeMobile(){const target=document.querySelector('#fm2-menu .fm2-menu-items');if(target)watcher.observe(target,{childList:true});syncEntries();}
new MutationObserver(observeMobile).observe(document.body,{childList:true});
observeMobile();
profileMembership.sync();
if(publicStudio&&location.hash==='#admin'&&typeof render==='function')render(false);
if(resumeToken)renew(true);else if(!admin())goHomeIfAdmin();
if(signupsEnabled&&!resumeToken&&new URLSearchParams(location.search).get('studio-code')==='1'){
 history.replaceState(history.state,'',location.pathname+location.hash);
 openStudioLogin();
}
})();

/* Optional Manga loader; keep the existing HTML and legacy script order unchanged. */
(()=>{
 if(location.origin!=='https://miafan.ru'||window.foxieStudioConfig?.enabled!==true)return;
 let bootstrap;
 const load=()=>{
  if(bootstrap||!/^#(?:manga|kiri|chapter|series|admin)(?:$|[-/?])/.test(location.hash))return;
  bootstrap=document.createElement('script');bootstrap.src='/manga-bootstrap.js?v=2026d';
  bootstrap.onerror=()=>{bootstrap.remove();bootstrap=null;window.dispatchEvent(new Event('foxie:manga-unavailable'));};
  document.head.append(bootstrap);
 };
 window.addEventListener('hashchange',load);
 window.addEventListener('foxie:retry-catalog',load);
 window.addEventListener('online',load);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();

/* Commercial profile: server identity, real saved Store sets, no test orders. */
(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const app=document.getElementById('app'),account=()=>window.foxieAccount;
const here=()=>/^#profile(?:$|-)/.test(location.hash);
const make=(tag,label)=>{const x=document.createElement(tag);if(label)x.textContent=label;return x;};
const button=(label,fn)=>{const b=make('button',label);b.type='button';b.className='btn outline';b.addEventListener('click',fn);return b;};
const p=(x,label)=>[...x.querySelectorAll('h2')].find(h=>h.textContent.trim()===label)?.parentElement;
let card=null,phase='idle',ticket=0,edit=null;
function setText(node,value){if(node&&node.textContent!==value)node.textContent=value;}
function notifyAvatar(){
 window.dispatchEvent(new CustomEvent('foxie:profile-avatar',{detail:account()?.isSignedIn()&&card?.avatar||''}));
}
addEventListener('foxie:avatar-request',()=>{notifyAvatar();queue();});
function request(force=false){
 if(!account()?.isSignedIn()||phase==='loading'||!force&&phase!=='idle')return;
 const t=++ticket;phase='loading';paint();
 account().profileCard('read').then(row=>{if(t!==ticket)return;card=row;phase='ready';notifyAvatar();},
  ()=>{if(t!==ticket)return;phase='error';}).finally(()=>{if(t===ticket){paint();if(edit?.host?.isConnected)edit.refresh?.();}});
}
function explain(el,heading,note){
 if(!el||el.dataset.foxProfileCommercial===heading)return;
 el.dataset.foxProfileCommercial=heading;
 el.replaceChildren(make('h2',heading),make('p',note));
 const a=make('a','Открыть магазин →');a.className='btn outline';a.href='#shop';el.append(a);
}
function paint(){
 const profile=app?.querySelector('.pw-profile');
 if(!here()||!profile)return;
 const signed=account()?.isSignedIn()===true;
 if(profile.dataset.commercialSession!==(signed?'member':'guest'))profile.dataset.commercialSession=signed?'member':'guest';
 let gate=profile.querySelector(':scope > .foxie-profile-gate');
 if(!signed){
  if(!gate){
   gate=make('section');gate.className='bodybox panel foxie-profile-gate';
   gate.append(make('h1','Личный кабинет FOXIE'),make('p','Войди, чтобы открыть свой профиль и клубный доступ.'),
   button('Войти',e=>account().openLogin(e.currentTarget)));
   if(account()?.canRegister())gate.append(button('Создать аккаунт',e=>account().openRegistration(e.currentTarget)));
   profile.append(gate);
  }
  return;
 }
 gate?.remove();
 setText(profile.querySelector('.pw-name,.fx5-profile-head h1'),card?.name||'Читатель FOXIE');
 const pic=profile.querySelector('img.pw-avatar-img'), src=card?.avatar||foxProfileAvatarFallback();
 if(pic?.closest('.fx5-avatar')){const avatar=card?.avatar||'';if(avatar&&pic.getAttribute('src')!==avatar)pic.setAttribute('src',avatar);if(pic.hidden===!!avatar)pic.hidden=!avatar;}
 else if(pic&&src&&pic.getAttribute('src')!==src)pic.setAttribute('src',src);
 const content=profile.querySelector('#fox-profile-content,#fp-body');
 const pane=profile.dataset.pwPane||location.hash.slice(9)||'overview';
 if(!content)return;
 if(profile.dataset.commercialPane!==pane)profile.dataset.commercialPane=pane;
 if(pane==='orders'){
  explain(p(content,'История заказов')||content,'История заказов','Здесь появятся твои оформленные заказы. Оплата в магазине пока недоступна.');
 }
 if(pane==='overview'||pane==='library'){
  const title=[...content.querySelectorAll('h2')].find(h=>['Моя библиотека','Библиотека'].includes(h.textContent.trim()));
  const section=title?.closest('section');
  if(section){if(pane==='overview')section.hidden=true;else mountLibrary(section);}
 }
 if(profile.classList.contains('fx5-profile')&&pane==='favorites'){
  for(const h of content.querySelectorAll('.fp-panel > h2'))if(['История чтения','Закладки читалки'].includes(h.textContent))h.parentElement.hidden=true;
 }
 if(pane==='settings'&&!content.querySelector('[data-profile-inline-settings]')){
  const host=make('section');host.className='bodybox panel foxie-inline-identity';host.dataset.profileInlineSettings='1';
  content.replaceChildren(host);open(host);
  if(profile.classList.contains('nc-profile-sub')){
   const settings=window.foxNoirView;
   if(settings?.appearance){
    const appearance=make('section');appearance.className='nc-settings-links nc-appearance';appearance.append(make('h2','Оформление'));
    for(const [key,text] of [['color','Цветные иллюстрации'],['still','Отключить анимации']]){
     const label=make('label',text),input=make('input');input.type='checkbox';input.checked=settings.appearance()[key];input.dataset.ncAppearance=key;
     input.addEventListener('change',()=>settings.setAppearance(key,input.checked));label.append(input);appearance.append(label);
    }
    content.prepend(appearance);
   }
   const links=make('section');links.className='nc-settings-links';links.append(make('h2','Аккаунт'));
   const entry=(label,href)=>{const a=make('a',label);a.href=href;a.className='nc-settings-row';return a;};
   const login=button('Управление аккаунтом',e=>account().openLogin(e.currentTarget));login.className='nc-settings-row';
   links.append(login,entry('Конфиденциальность','#info-privacy'),entry('Поддержка','#info-support'));
   links.append(entry('Уведомления','#info-notifications'));
   content.append(links);
  }
 }
 for(const x of profile.querySelectorAll('button,a')){
  const name=x.textContent.trim().replace(/\s+/g,' ');
  if(name==='История тестовых заказов'||name==='Тестовая админ-панель'||name==='История заказов'||name==='Заказы'||name.startsWith('Мои заказы')){if(!x.hidden)x.hidden=true;continue;}
  if(name==='FOXIE Studio'&&!account().isAdmin()&&!x.hidden)x.hidden=true;
 }
 if(pane==='favorites'){
  const old=[...content.querySelectorAll('h2')].find(h=>h.textContent.trim()==='Список желаний')?.closest('section');
  if(old&&!old.hidden)old.hidden=true;
  const legacy=content.querySelector('[onclick="foxProfileWishlist()"]');if(legacy&&!legacy.hidden)legacy.hidden=true;
  let section=content.querySelector('[data-profile-store-favorites]');
  if(!section){section=make('section');section.className='bodybox panel';section.dataset.profileStoreFavorites='1';section.append(make('h2','Избранное магазина'),make('div'));content.append(section);}
  const box=section.lastChild,shop=window.foxieShopNative;
  if(shop){const markup=shop.results({filters:{access:'Избранное'},quick:'wish',showAll:true});if(box.dataset.profileMarkup!==markup){
   box.dataset.profileMarkup=markup;box.innerHTML=markup;
  }}else setText(box,'Загружаем избранное магазина…');
 }
}
const ownLibrary=new WeakSet();
async function catalogPages(read){
 const list=[],seen=new Set();let cursor=null;
 for(let n=0;n<40;n++){
  const result=await read(cursor);
  if(!Array.isArray(result?.items))throw Error('Invalid catalog');
  list.push(...result.items);
  if(!result.nextCursor)return list;
  if(seen.has(result.nextCursor))throw Error('Repeated page');
  seen.add(result.nextCursor);cursor=result.nextCursor;
 }
 throw Error('Catalog limit');
}
function mountLibrary(section){
 if(ownLibrary.has(section))return;
 ownLibrary.add(section);
 const title=make('h2','Мои наборы'), status=make('p','Загружаю доступные материалы…');
 status.setAttribute('role','status');
 const output=make('div');output.className='fox-profile-library-live';
 section.replaceChildren(title,status,output);
 const current=t=>section.isConnected&&account()?.isSignedIn()&&ticket===t;
 const uid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
 function entry(label,to,desc){
  const item=make('li'),a=make('a',label);a.href=to;a.className='btn outline';
  item.append(a,make('small',desc));return item;
 }
 async function load(){
  const t=ticket;status.textContent='Загружаю доступные материалы…';output.replaceChildren();
  try{
   if(!window.foxieStudioPublic?.active())await new Promise(resolve=>{
    let timer;const done=()=>{clearTimeout(timer);removeEventListener('foxie:studio-public-ready',done);resolve();};
    addEventListener('foxie:studio-public-ready',done,{once:true});timer=setTimeout(done,5000);
   });
   const api=window.foxieStudioPublic;
   if(!api?.active()||!current(t))throw Error('No catalog');
   const [feed,libraryTier,art]=await Promise.allSettled([
    catalogPages(c=>api.livingFeed(c)),
    account().clubTier(),
    catalogPages(c=>api.list('gallery',c))
   ]);
   if(!current(t))return;
   const chapters=feed.status==='fulfilled'?feed.value.filter(x=>x.type==='chapter'&&uid(x.chapterId)&&typeof x.title==='string'&&(!x.minimumTier||x.freePages>0||libraryTier.status==='fulfilled'&&x.minimumTier<=libraryTier.value)):[];
   const club=libraryTier.status==='fulfilled'&&libraryTier.value>0&&art.status==='fulfilled'?art.value.filter(x=>uid(x.artId)&&typeof x.title==='string'&&x.access==='club'&&[1,2,3].includes(x.clubTier)&&x.clubTier<=libraryTier.value):[];
   function group(label,rows,empty,action,href){
    const block=make('div'),ul=make('ul');block.append(make('h3',label));
    if(rows.length){ul.append(...rows);block.append(ul);}else block.append(make('p',empty));
    const a=make('a',action);a.className='btn outline';a.href=href;block.append(a);output.append(block);
   }
   status.textContent='Оплаченных покупок пока нет: оплата не запущена.';
   const browse=make('a','Выбрать набор');browse.className='btn outline';browse.href='#shop';output.append(browse);
   const reading=make('div');reading.append(make('h3','Продолжить чтение'));
   const history=make('a','История чтения');history.href='#profile-reading';history.className='btn outline';reading.append(history);output.append(reading);
   group('Доступные главы',chapters.map(x=>entry(x.title,'#manga-chapter-'+x.chapterId,!x.minimumTier?'Бесплатная глава':x.minimumTier<=Number(libraryTier.value||0)?'Доступна по подписке':'Бесплатный фрагмент')),feed.status==='fulfilled'?'Доступных глав пока нет.':'Не удалось загрузить главы.','Вся Манга →','#manga');
   const clubEmpty=libraryTier.status==='rejected'?'Не удалось проверить клубный доступ.':libraryTier.value===0?'Активного клубного тарифа нет.':art.status==='rejected'?'Не удалось загрузить клубные арты.':'На твоём тарифе пока нет опубликованных артов.';
   group('Клубный доступ',club.map(x=>entry(x.title,'#studio-art-'+x.artId,['','Basic','Premium','VIP'][x.clubTier])),clubEmpty,'Открыть FOXIE CLUB →','#club');
   if(feed.status==='rejected'||libraryTier.status==='rejected'||art.status==='rejected')output.append(button('Обновить',()=>void load()));
  }catch{if(current(t)){status.textContent='Не удалось загрузить библиотеку.';output.replaceChildren(button('Повторить',()=>void load()));}}
 }
 void load();
}
async function preview(file){
 const png=await foxProfilePrepareAvatar(file);
 const img=new Image();img.src=png;await img.decode();
 const canvas=document.createElement('canvas'),len=Math.min(256,img.naturalWidth);
 canvas.width=canvas.height=len;
 const context=canvas.getContext('2d');context.fillStyle='#211926';context.fillRect(0,0,len,len);
 context.drawImage(img,0,0,len,len);
 return canvas.toDataURL('image/jpeg',.84);
}
function open(host){
 if(!here()||!(host instanceof HTMLElement)||!account()?.isSignedIn())return;
 const title=make('h2','Имя и аватар');
 const form=make('form'), name=make('input'), pic=make('img'), avatar=make('input'), status=make('p');
 name.required=true;name.maxLength=60;name.autocomplete='nickname';name.placeholder='Имя в FOXIE';
 avatar.type='file';avatar.accept='image/png,image/jpeg,image/webp';pic.alt='Предпросмотр аватара';status.setAttribute('role','status');
 const label=(title,child)=>{const l=make('label',title);l.append(child);return l;};
 const save=make('button','Сохранить');save.type='submit';save.className='btn';
 let changed,submitting=false,lifetime=0,hasCard=false,version=0;
 const live=()=>host.isConnected&&host.contains(form)&&here()&&account()?.isSignedIn();
 const setPic=()=>{const src=(changed===undefined?card?.avatar:changed)||foxProfileAvatarFallback();pic.hidden=!src;if(src)pic.src=src;else pic.removeAttribute('src');};
 pic.addEventListener('error',()=>{pic.hidden=true;});
 const reset=button('Стандартный аватар',()=>{++lifetime;changed=null;setPic();save.disabled=false;setText(status,'Изменение применится после сохранения.');});
 form.append(label('Имя',name),pic,label('Новый аватар',avatar),reset,status,save);
 host.replaceChildren(title,form);edit={host,refresh:null};
 if(account().canRegister()&&!account().isAdmin()){
  const block=make('section');block.className='fox-recovery-settings';
  block.append(make('h2','Восстановление пароля'),make('p','Для входа по нику сохраните одноразовый код заранее. Для его выпуска нужен текущий пароль.'),
   button('Получить резервный код',()=>account().openRecoveryCode()));
  host.append(block);
 }
 const syncForm=()=>{
  if(!live()||hasCard)return;
  if(phase==='ready'){hasCard=true;version=card.version;name.value=card.name||'';setPic();name.disabled=avatar.disabled=reset.disabled=save.disabled=false;}
  else{name.disabled=avatar.disabled=reset.disabled=save.disabled=true;setPic();}
 };
 syncForm();
 const load=()=>{if(live()&&!hasCard){
  syncForm();
  if(phase==='error')setText(status,'Не удалось загрузить профиль. Обнови страницу и попробуй снова.');
  else if(phase==='ready')setText(status,'Имя и фото будут видны в твоём профиле после входа.');
 }};
 edit.refresh=load;
 load();
 if(phase==='error'||phase==='idle')request(true);
 avatar.onchange=async()=>{
  const f=avatar.files?.[0];avatar.value='';if(!f||submitting)return;
  const t=++lifetime;save.disabled=true;setText(status,'Готовлю фото…');
  try{const img=await preview(f);if(live()&&t===lifetime){changed=img;setPic();setText(status,'Фото готово к сохранению.');}}
  catch{if(live()&&t===lifetime)setText(status,'Не удалось открыть фото. Выбери PNG, JPEG или WebP до 8 МБ.');}
  finally{if(live()&&t===lifetime)save.disabled=false;}
 };
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!hasCard||submitting||save.disabled)return;
  const value=name.value.trim();if(!value){setText(status,'Введи имя.');return;}
  submitting=true;name.disabled=avatar.disabled=reset.disabled=save.disabled=true;
  const v=version,submitted=changed, t=ticket;setText(status,'Сохраняю в аккаунте…');
  try{
   const row=await account().profileCard('save',{name:value,avatar:submitted,version:v});
   if(t!==ticket||!account()?.isSignedIn())return;
   card=row;phase='ready';notifyAvatar();paint();if(live()){version=row.version;changed=undefined;setPic();setText(status,'Профиль сохранён.');toast('Профиль сохранён');}
  }catch(error){
   if(t===ticket&&live()){
    if(error?.status===409){hasCard=false;changed=undefined;setText(status,'Профиль изменился на другом устройстве. Загружаю свежие данные.');phase='idle';request(true);}
    else setText(status,'Сохранение не подтверждено. Попробуй ещё раз.');
   }
  }finally{if(live()){submitting=false;name.disabled=avatar.disabled=reset.disabled=save.disabled=!hasCard;}}
 });
}
const direct=window.foxProfileEdit;
window.foxProfileEdit=function(...args){if(here())return open();return direct?.apply(this,args);};
const css=make('style',`
#foxie-account-dlg[open]{overflow:auto}
#foxie-account-dlg #fox-forgot{border:0;background:transparent;color:#ffc6e0;min-height:44px}
#fox-recovery{box-sizing:border-box;width:min(440px,94vw);max-height:92dvh;overflow:auto;padding:21px;border:1px solid #ffffff25;border-radius:24px;color:#fff4fb;background:linear-gradient(145deg,#2c1e39,#15121f);font:500 15px/1.45 var(--f26-font,system-ui)}
#fox-recovery::backdrop{background:#0b0615bc;backdrop-filter:blur(8px)}
#fox-recovery .fr-head{display:flex;align-items:center;justify-content:space-between;gap:6px}
#fox-recovery h2{font-size:clamp(20px,5vw,25px);margin:0}
#fox-recovery p,.fox-recovery-settings p{font-size:14px;line-height:1.55;color:#dfcfe3;margin:10px 0}
#fox-recovery [hidden],#fox-recovery p:empty{display:none!important}
#fox-recovery label,#fox-recovery code{display:block;margin:12px 0}
#fox-recovery :is(button,input,code){box-sizing:border-box;width:100%;min-width:0;margin-top:5px;border-radius:13px;border:1px solid #ffffff30;color:inherit;background:#130f1db8;padding:11px;font-size:16px;min-height:44px}
#fox-recovery code{overflow-wrap:anywhere;user-select:all;line-height:1.6;letter-spacing:1px}
#fox-recovery button[data-close]{width:44px;flex-shrink:0;font-size:20px;border:0;background:none}
#fox-recovery button:is([type=submit],[data-copy]){font-weight:700;background:#ffc2df;color:#271126}
#fox-recovery [role=status]{color:#ffcae5}
#fox-recovery :focus-visible{outline:2px solid #ffd1ed;outline-offset:2px}
#fox-recovery button:disabled{opacity:.6}
#app .fox-recovery-settings{margin-top:22px;border-top:1px solid #ffffff26;padding-top:20px;min-width:0}
#foxie-account-dlg form input{box-sizing:border-box;min-width:0;width:100%}
#foxie-account-dlg #foxie-account-signup small{color:#c6bbce}
#app .pw-profile[data-commercial-session=guest] > :not(.foxie-profile-gate){display:none!important}
#app .pw-profile [hidden]{display:none!important}
#app .pw-profile[data-commercial-pane=settings] .pw-desktop-aside{display:none!important}
#app .pw-profile[data-commercial-pane=settings] .pw-desktop-layout{grid-template-columns:minmax(0,1fr)!important}
#app .fox-profile-library-live{display:grid;gap:14px}
#app .fox-profile-library-live li{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0}
#app .foxie-profile-gate{padding:24px;margin:20px auto;max-width:640px}
.foxie-profile-editor-box{color:#ffeff8;background:#211a29;border:1px solid #79586d;border-radius:20px;width:min(480px,calc(100vw - 28px));max-height:85dvh;overflow:auto;padding:20px}
.foxie-profile-editor-box::backdrop{background:#09050bd4}
.foxie-profile-editor-box form,.foxie-profile-editor-box label,.foxie-inline-identity form,.foxie-inline-identity label{display:grid;gap:12px}
.foxie-profile-editor-box img,.foxie-inline-identity img{width:96px;height:96px;border-radius:50%;object-fit:cover}
.foxie-profile-editor-box input,.foxie-inline-identity input{width:100%;min-height:42px}
`);document.head.append(css);
function update(){
 paint();
 if((here()||document.getElementById('noir-shell'))&&account()?.isSignedIn())request();
 if(edit?.host?.isConnected)edit.refresh?.();
}
let scheduled=false;
function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;update();});}
if(app)new MutationObserver(queue).observe(app,{childList:true,subtree:true});
addEventListener('hashchange',()=>{if(!here())edit=null;queue();});
addEventListener('foxie:feed-account-change',()=>{++ticket;card=null;phase='idle';notifyAvatar();if(edit?.host?.isConnected)edit.host.remove();edit=null;queue();});
for(const event of ['foxie:shop-native-paint','foxie:shop-account-changed','foxie:studio-public-ready','pageshow'])addEventListener(event,queue);
queue();
})();

/* "My heroines": signed-in readers use a server list, not the device's guest state. */
(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const names=window.FoxRoster?Object.fromEntries(FoxRoster.rows.map(r=>[r.name,r.id])):{Мия:'MIA',Эми:'EMI',Акане:'AKANE',Рин:'RIN',Юна:'YUNA',Аяме:'AYAME',Элис:'ALICE',Сион:'SI'};
const ids=new Set(Object.values(names)), account=()=>window.foxieAccount;
addEventListener('foxie:roster-updated',()=>{
 ids.clear();
 for(const name of Object.keys(names))delete names[name];
 for(const row of FoxRoster.rows){names[row.name]=row.id;ids.add(row.id);}
});
const relevant=()=>route()==='characters'||/^#(?:hero-(?:MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI|H[0-9A-F]{12}|compare)$|profile(?:$|-)|feed$|gallery$)/.test(location.hash);
const redrawable=()=>route()==='characters'||/^#(?:hero-(?:MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI|H[0-9A-F]{12})$|profile(?:$|-))/.test(location.hash);
const focusKeys=['data-cu-action','data-hero-profile-follow','data-hero-favorite','data-fh'];
const state=()=>({follow:new Set(),favorite:new Set()});
let lists=state(),generation=0,loaded=false,inflight=null,checked=0;
const pending=new Map();
function read(force=false){
 if(!account()?.isSignedIn())return Promise.resolve(false);
 if(inflight)return inflight;
 if(loaded&&(!force||pending.size))return Promise.resolve(true);
 const t=generation;let call;
 call=account().heroPreference('read').then(row=>{
  if(t!==generation||!account()?.isSignedIn())return false;
  lists={follow:new Set(row.follow),favorite:new Set(row.favorite)};loaded=true;checked=Date.now();
  return true;
 }).catch(()=>false).finally(()=>{if(inflight===call)inflight=null;});
 inflight=call;return call;
}
function where(action,who){
 if(action==='heroFollow'&&Object.hasOwn(names,who))return ['follow',names[who]];
 if(action==='heroFavorite'&&ids.has(who))return ['favorite',who];
 return null;
}
window.foxieHeroAccount=Object.freeze({
 has(action,who){
  const pair=where(action,who);if(!pair||!account()?.isSignedIn())return null;
  return lists[pair[0]].has(pair[1]);
 },
 async toggle(action,who){
  const pair=where(action,who);if(!pair||!account()?.isSignedIn())return null;
  const [kind,id]=pair,t=generation,key=kind+':'+id;
  if(pending.has(key))return false;
  if(!await read()||t!==generation||pending.has(key)){
   if(generation===t)toast('Не удалось загрузить список героинь. Попробуй ещё раз.');
   return false;
  }
  const selected=!lists[kind].has(id),job={};pending.set(key,job);
  try{
   await account().heroPreference('set',{kind,id,selected});
   if(t!==generation||!account().isSignedIn())return false;
   if(selected)lists[kind].add(id);else lists[kind].delete(id);
   checked=Date.now();
   return true;
  }catch{if(generation===t){loaded=false;toast('Сохранение не подтверждено. Попробуй ещё раз.');}return false;}
  finally{if(pending.get(key)===job)pending.delete(key);}
 }
});
function update(){
 if(!redrawable()||document.querySelector('dialog[open],#modal:not([hidden])'))return;
 const y=scrollY,old=document.activeElement;
 const key=focusKeys.find(k=>old?.hasAttribute(k));
 const attr=key&&old.getAttribute(key), id=old?.getAttribute('data-id');
 render(false);if(Math.abs(scrollY-y)>3)scrollTo(0,y);
 if(key)[...document.querySelectorAll('['+key+']')].find(x=>x.getAttribute(key)===attr&&x.getAttribute('data-id')===id)?.focus({preventScroll:true});
}
function enter(force=false){
 if(!relevant()||!account()?.isSignedIn()||inflight||pending.size||loaded&&(!force||Date.now()-checked<20000))return;
 void read(force).then(ok=>{if(ok)update();});
}
addEventListener('hashchange',()=>enter(true));
addEventListener('focus',()=>enter(true));
addEventListener('online',()=>enter(true));
addEventListener('foxie:feed-account-change',()=>{
 ++generation;lists=state();loaded=false;checked=0;inflight=null;pending.clear();
 if(!account()?.isSignedIn())update();else enter();
});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>enter(),{once:true});else enter();
})();

/* Saved published Gallery and Feed items. No legacy purchases, previews or data import. */
(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
const id=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const acct=()=>window.foxieAccount;
const signed=()=>acct()?.isSignedIn()===true;
const app=document.getElementById('app'),key=(kind,id)=>kind+':'+id;
const sets=()=>({art:new Set(),feed:new Set()});
const make=(tag,label)=>{const a=document.createElement(tag);if(label)a.textContent=label;return a;};
const btn=(label,fn)=>{const b=make('button',label);b.type='button';b.className='btn outline';if(fn)b.addEventListener('click',fn);return b;};
const relative=()=>['#feed','#gallery'].includes(location.hash)||/^#profile(?:$|-)/.test(location.hash)||/^#studio-art-/.test(location.hash);
const favorites=()=>app.querySelector('.pw-profile')?.dataset.pwPane==='favorites'||['#profile-favorites','#profile-saved'].includes(location.hash);
let generation=0,chosen=sets(),ready=false,task=null,seenAt=0,panel=null,scheduled=false,story=null;
const pending=new Map(), sections=new Map();
function remote(op,v){return acct().savedMaterial(op,v);}
function read(force=false){
 if(!signed())return Promise.resolve(false);
 if(task)return task;
 if(ready&&(!force||pending.size))return Promise.resolve(true);
 const t=generation;let job;
 job=remote('ids').then(r=>{
  if(t!==generation||!signed())return false;
  chosen={art:new Set(r.art),feed:new Set(r.feed)};ready=true;seenAt=Date.now();return true;
 }).catch(()=>false).finally(()=>{if(task===job)task=null;});
 task=job;return job;
}
const currentText=(kind,selected)=>kind==='art'?(selected?'♥ В избранном':'♡ В избранное'):(selected?'✓ В закладках':'＋ В закладки');
function paintButtons(){
 for(const b of document.querySelectorAll('[data-fox-save-kind]')){
  const {foxSaveKind:k,foxSaveId:x,foxSaveSmall:s}=b.dataset, on=chosen[k].has(x);
  const label=currentText(k,on);
  const visual=s==='1'?(on?'♥':'♡'):label;
  if(b.textContent!==visual)b.textContent=visual;
  b.setAttribute('aria-label',s==='1'?(on?'Убрать из избранного':'Добавить в избранное'):label);
  b.setAttribute('aria-pressed',String(on));
  b.disabled=pending.has(key(k,x));
 }
}
async function toggle(kind,id,source,desired){
 if(!signed()){acct()?.openLogin(source);return;}
 const t=generation,k=key(kind,id);
 if(!await read()||t!==generation||pending.has(k)){if(t===generation&&!ready)toast('Не удалось загрузить сохранённое. Попробуй ещё раз.');return;}
 const selected=desired??!chosen[kind].has(id),work={};
 pending.set(k,work);paintButtons();
 try{
  await remote('set',{kind,id,selected});
  if(t!==generation||!signed())return;
  if(selected)chosen[kind].add(id);else chosen[kind].delete(id);
  if(favorites())refreshSection(kind);
  if(location.hash==='#gallery'&&document.querySelector('[data-g-action=tab][data-id=fav][aria-pressed=true]'))
   window.fm2Gallery?.refreshStudio?.();
  if(location.hash==='#feed'&&document.querySelector('#lf2 [data-lf-select=mode]')?.value==='Закладки')
   window.foxieLivingFeed?.serverRefresh?.();
  toast(selected?(kind==='art'?'Арт сохранён':'Публикация сохранена'):'Удалено из сохранённого');
 }catch(e){if(t===generation){ready=false;toast(e?.status===409?'Список заполнен. Удали ненужные материалы.':'Сохранение не подтверждено. Попробуй ещё раз.');}}
 finally{if(pending.get(k)===work)pending.delete(k);paintButtons();}
}
window.foxieSavedAccount=Object.freeze({
 has(kind,value){return signed()&&id.test(value||'')?chosen[kind]?.has(value)??false:null;},
 toggle(kind,value,source){if(!['art','feed'].includes(kind)||!id.test(value||''))return;return toggle(kind,value,source);}
});
function control(host,kind,value,small=false){
 if(!id.test(value||'')||!host)return;
 const existing=host.querySelector(':scope > [data-fox-save-kind]');
 if(existing&&existing.dataset.foxSaveId===value)return;
 existing?.remove();
 const b=btn('',ev=>void toggle(kind,value,ev.currentTarget));b.dataset.foxSaveKind=kind;
 b.dataset.foxSaveId=value;if(small)b.dataset.foxSaveSmall='1';host.append(b);
}
function row(item,kind){
 if(!item||!id.test(item.id||'')||!id.test(item.contentId||'')||!['art','news','chapter'].includes(item.media)||typeof item.title!=='string')return null;
 const n=make('li'),wrap=make('div');n.className='fox-saved-row';
 const art=id.test(item.coverId||'')&&['preview','teaser'].includes(item.coverKind);
 const manga=id.test(item.coverId||'')&&item.coverKind==='chapter'&&item.media==='chapter';
 if(art||manga){const img=make('img');img.alt='';img.loading='lazy';img.src=art?base+'artworks/'+item.coverId+'/'+item.coverKind:base+'manga/chapters/'+item.contentId+'/cover/'+item.coverId;n.append(img);}
 wrap.append(make('strong',item.title));
 if(item.media==='news'){
  wrap.append(btn('Открыть публикацию',()=>{
   if(!signed())return;
   if(!story){story=make('dialog');story.className='foxie-profile-editor-box';document.body.append(story);}
   story.setAttribute('aria-label',item.title);
   const detail=make('p',typeof item.body==='string'?item.body:'');detail.style.whiteSpace='pre-wrap';
   story.replaceChildren(make('h2',item.title),detail,btn('Закрыть',()=>story.close()));story.showModal();
  }));
 }else{
  const a=make('a',item.media==='art'?'Открыть арт →':'Читать главу →');a.className='btn outline';
  a.href=(item.media==='art'?'#studio-art-':'#manga-chapter-')+item.contentId;wrap.append(a);
 }
 const remove=btn('Убрать',async e=>{const b=e.currentTarget;b.disabled=true;await toggle(kind,item.id,b,false);if(b.isConnected)b.disabled=false;});
 remove.setAttribute('aria-label','Убрать: '+item.title);
 n.append(wrap,remove);return n;
}
function section(kind){
 const root=make('section');root.className='bodybox panel';root.dataset.foxSavedSection=kind;
 const status=make('p'), list=make('ul');status.setAttribute('role','status');list.className='fox-saved-rows';
 root.append(make('h2',kind==='art'?'Любимые арты':'Закладки Ленты'),status,list);
 const more=btn('Показать ещё',()=>void loadList(kind,true));more.hidden=true;
 const retry=btn('Повторить',()=>void loadList(kind,retry.dataset.more==='1'));retry.hidden=true;root.append(more,retry);
 const data={root,status,list,more,retry,seen:new Set(),after:null,busy:false,again:false};sections.set(kind,data);
 return root;
}
async function loadList(kind,append=false){
 const show=sections.get(kind);
 if(!show||!signed()||show.busy||append&&!show.after)return;
 const t=generation,cursor=append?show.after:null;
 show.busy=true;show.retry.hidden=true;show.more.disabled=true;
 show.status.textContent=append?'Загружаем ещё…':'Загружаем сохранённое…';
 try{
  const result=await remote('list',{kind,after:cursor});
  if(t!==generation||sections.get(kind)!==show||!show.root.isConnected)return;
  if(result.nextCursor&&result.nextCursor===cursor)throw Error('Repeated page');
  const seen=append?new Set(show.seen):new Set(),nodes=[];
  for(const item of result.items){if(seen.has(item.id))continue;const n=row(item,kind);if(!n)throw Error('Invalid saved row');seen.add(item.id);nodes.push(n);}
  if(append)show.list.append(...nodes);else show.list.replaceChildren(...nodes);
  show.seen=seen;show.after=result.nextCursor;show.more.hidden=!show.after;
  show.status.textContent=show.seen.size?'':kind==='art'?'Пока нет сохранённых артов.':'Пока нет закладок в Ленте.';
 }catch{if(t===generation&&show.root.isConnected){show.status.textContent='Не удалось загрузить сохранённое.';show.retry.hidden=false;show.retry.dataset.more=append?'1':'0';}}
 finally{if(t===generation&&sections.get(kind)===show){show.busy=false;show.more.disabled=false;if(show.again){show.again=false;void loadList(kind);}}}
}
function refreshSection(kind){const s=sections.get(kind);if(s?.busy)s.again=true;else void loadList(kind);}
function mount(){
 if(!app)return;
 if(location.hash==='#feed'){
  for(const post of app.querySelectorAll('#lf2 [data-studio-feed-id]'))control(post.querySelector('.lf-copy,.lf-body')||post,'feed',post.dataset.studioFeedId);
 }
 const viewer=document.querySelector('dialog.fm3-view-dialog[open]'), key=viewer?.querySelector('.fm3-film [aria-current=true]')?.dataset.id;
 if(key?.startsWith('studio-'))control(viewer.querySelector('.fm3-v-actions'),'art',key.slice(7));
 const direct=app.querySelector('#fsap-view[data-art]');
 if(direct?.querySelector('h1,h2')&&direct.querySelector('img, .fsap-locked'))control(direct,'art',direct.dataset.art);
 paintButtons();
 if(signed())for(const stat of app.querySelectorAll('.pw-profile :is(.pw-desktop-stats .stat,.fp-stats>div)')){
  const label=stat.querySelector('span,dt')?.textContent.trim().toLowerCase();
  if(label==='в библиотеке'||label==='глав прочитано'){if(!stat.hidden)stat.hidden=true;}
  else if(label==='сохранено'){
   const n=stat.querySelector('strong,dd'),value=ready?String(chosen.art.size+chosen.feed.size):'—';
   if(n&&n.textContent!==value)n.textContent=value;
  }
 }
 if(!favorites()||!signed()){panel=null;sections.clear();return;}
 const body=app.querySelector('#fox-profile-content,#fp-body');if(!body||panel?.parentElement===body)return;
 sections.clear();panel=make('div');panel.className='fox-saved-sections';
 for(const head of body.querySelectorAll('h2')){
  if(['Избранное','Любимые арты','Закладки ленты'].includes(head.textContent.trim())){
   const old=head.closest('section');if(old)old.hidden=true;
  }
 }
 const savedOnly=location.hash==='#profile-saved',artOnly=location.hash==='#profile-favorites'&&!!app.querySelector('.fx5-profile:not(.nc-profile-sub)');
 if(!savedOnly)panel.append(section('art'));
 if(!artOnly)panel.append(section('feed'));
 body.prepend(panel);
 if(!savedOnly)void loadList('art');if(!artOnly)void loadList('feed');
}
function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount();});}
function enter(force=false){
 queue();if(!relative()||!signed()||task||pending.size||ready&&(!force||Date.now()-seenAt<20000))return;
 void read(force).then(ok=>{if(!ok)return;queue();if(location.hash==='#gallery'&&!document.querySelector('dialog[open]'))window.fm2Gallery?.refreshStudio?.();
 if(location.hash==='#feed'&&document.querySelector('#lf2 [data-lf-select=mode]')?.value==='Закладки')window.foxieLivingFeed?.serverRefresh?.();});
}
const css=make('style',`
#app [data-g-card^=studio-]{position:relative}
[data-fox-save-small]{position:absolute!important;z-index:3;top:7px;right:7px;padding:0!important;min-width:44px;min-height:44px;background:#1a1025d9!important;color:#ffd2e6!important;border:1px solid #d88cad!important;border-radius:16px!important}
#lf2 button[data-fox-save-kind=feed]{padding:6px 12px;min-height:38px;margin-block:8px 0}
#app .fox-saved-sections{display:grid;gap:12px}
#app .fox-saved-rows{padding:0;display:grid;gap:8px}
#app .fox-saved-row{list-style:none;display:flex;align-items:center;gap:9px;overflow-wrap:anywhere;flex-wrap:wrap}
#app .fox-saved-row img{width:46px;height:60px;object-fit:cover;border-radius:6px}
#app .fox-saved-row>div{flex:1;min-width:115px;display:grid;gap:6px;justify-items:start}
`);document.head.append(css);
if(app)new MutationObserver(queue).observe(app,{childList:true,subtree:true});
new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
addEventListener('hashchange',()=>{if(story?.open)story.close();enter(true);});
addEventListener('focus',()=>enter(true));
addEventListener('online',()=>enter(true));
addEventListener('foxie:feed-account-change',()=>{
 ++generation;ready=false;task=null;chosen=sets();pending.clear();seenAt=0;
 if(story?.open)story.close();panel?.remove();panel=null;sections.clear();enter();
});
enter();
})();
