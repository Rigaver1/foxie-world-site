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
const RESUME_KEY='foxie.auth.tab.v1'+(config?'.'+new URL(API).hostname:'');
let current=null, epoch=0, opener=null, mode='account', refreshTimer, renewal=null;
let resumeToken='';let restoring=false, recoveryPending=false, rolePending=false;
const INVALID_REFRESH=new Set(['refresh_token_not_found','refresh_token_already_used','session_not_found','session_expired','user_not_found','user_banned','invalid_grant']);
// Keep a signed-in preview frame independent of the desktop session.
const embeddedAccount=window.self!==window.top;
function readResume(){if(embeddedAccount)return '';try{return sessionStorage.getItem(RESUME_KEY)||'';}catch{return '';}}
function writeResume(value){
 resumeToken=value||'';
 if(embeddedAccount)return;
 try{if(resumeToken)sessionStorage.setItem(RESUME_KEY,resumeToken);else sessionStorage.removeItem(RESUME_KEY);}catch{}
}
resumeToken=readResume();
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
function uploadRequest(url, method, headers, body, progress, signal){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  const abort=()=>xhr.abort();
  if(signal?.aborted){reject(signal.reason);return;}
  xhr.open(method,url);
  xhr.timeout=25000;
  for(const [name,value] of headers)xhr.setRequestHeader(name,value);
  xhr.upload.addEventListener('progress',event=>progress(Math.min(event.loaded,body.size),body.size));
  xhr.addEventListener('loadend',()=>signal?.removeEventListener('abort',abort),{once:true});
  xhr.addEventListener('load',()=>{
   if(xhr.responseURL!==new URL(url,location.href).href){reject(new Error('Unexpected Studio response URL'));return;}
   resolve(new Response(xhr.status===204?null:xhr.responseText,{status:xhr.status}));
  },{once:true});
  for(const event of ['error','timeout'])xhr.addEventListener(event,()=>reject(new Error('Studio upload interrupted')),{once:true});
  xhr.addEventListener('abort',()=>reject(Object.assign(new Error('Upload canceled'),{code:'UPLOAD_CANCELED'})),{once:true});
  signal?.addEventListener('abort',abort,{once:true});
  xhr.send(body);
 });
}
async function studioRequest(path,{method='GET',body,headers,onUploadProgress,signal}={}){
 const base=studioDestination(),endpoint=studioPath(path,method);
 if(!base||!endpoint)throw new Error('Unsupported Studio request');
 if(!admin())throw Object.assign(new Error('Studio session required'),{code:'SESSION_REQUIRED'});
 const ticket=epoch, active=current, args=new Headers();
 for(const [key,value] of new Headers(headers)){
  if(!['content-type','idempotency-key','x-foxie-draft-revision'].includes(key))throw new Error('Unsupported Studio header');
  args.set(key,value);
 }
 args.set('Authorization','Bearer '+active.token);
 if(onUploadProgress&&(!endpoint.endsWith('/upload')||!(body instanceof Blob)))throw new Error('Unsupported Studio upload');
 const response=onUploadProgress
  ?await uploadRequest(base+endpoint,method,args,body,onUploadProgress,signal)
  :await fetch(base+endpoint,{method,headers:args,body,credentials:base===STUDIO_EDGE?'omit':'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 if(ticket!==epoch||!admin())throw Object.assign(new Error('Studio session changed'),{code:'SESSION_REQUIRED'});
 if(response.status===403&&active===current){
  // Edge or VPN proxy denial is not an authoritative role lookup. Fail closed
  // immediately, then recheck the role without discarding the editor route.
  rolePending=true;suspendStudio();paint('Вход сохранён. Перепроверяю права Studio.');scheduleRecovery();
 }
 return response;
}
const clubId=new RegExp('^'+STUDIO_UUID+'$');
async function clubTier(){
 const base=studioDestination();
 if(!base)throw new Error('Unsupported Club request');
 if(restoring)throw new Error('Account restoring');
 if(!isSignedIn())return 0;
 const signed=current,ticket=epoch;
 const response=await fetch(base+'club/membership',{headers:{Authorization:'Bearer '+signed.token},credentials:base===STUDIO_EDGE?'omit':'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!response.ok||ticket!==epoch||signed!==current)throw new Error('Could not confirm Club access');
 const result=await response.json();
 if(ticket!==epoch||signed!==current||![0,1,2,3].includes(result?.tier))throw new Error('Could not confirm Club access');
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
    !Array.isArray(payload.heroIds)||payload.heroIds.length>5||payload.heroIds.some(h=>!['MIA','EMI','AKANE','RIN','YUNA'].includes(h)))throw Error('Invalid association');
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
const HERO_IDS=['MIA','EMI','AKANE','RIN','YUNA'];
async function heroPreference(op,input={}){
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
  if(!['follow','favorite'].every(k=>Array.isArray(row?.[k])&&row[k].length<=5&&row[k].every(id=>HERO_IDS.includes(id))))throw Error('Unexpected preferences');
 }else if(row?.hero!==input.id||row.kind!==input.kind||row.selected!==input.selected)throw Error('Unexpected preference');
 return row;
}
Object.defineProperty(window,'foxieAccount',{value:Object.freeze({isAdmin:admin,isStudioRecovering,studioRequest,clubPreview,clubTier,feedEngagementRequest,isSignedIn,shopAccountRequest,mangaRequest,mangaProgressAvailable,mangaProgress,heroLinks,profileCard,heroPreference,openLogin:openFrom}),writable:false,configurable:false});
function notify(value){get('status').textContent=value}
function openFrom(el){opener=el?.isConnected?el:document.activeElement;mode='account';paint();if(!dlg.open)dlg.showModal();(restoring?get('logout'):isSignedIn()?get('profile'):login.elements.email).focus();}
function paint(msg=''){
 const signed=isSignedIn(), work=mode==='drafts'&&admin();
 get('title').textContent=work?'Серверные черновики':signed?'Ваш аккаунт FOXIE':'Вход в FOXIE';
 login.hidden=signed||restoring;get('actions').hidden=(!signed&&!restoring)||work;get('profile').hidden=!signed;
 get('studio').hidden=!admin();
 get('drafts').hidden=!work;
 notify(msg||(restoring?'Восстанавливаю вход…':signed?(admin()?'Администратор FOXIE':rolePending?'Вход сохранён. Права Studio ещё проверяются.':'Аккаунт читателя'):'Войди с почтой и паролем или закрой окно, чтобы продолжить как гость.'));
}
function goHomeIfAdmin(){
 if(!/^#admin(?:[/?-]|$)/i.test(location.hash))return;
 history.replaceState(history.state,'','#home');
 if(typeof render==='function')render();
}
function clear(){
 ++epoch;current=null;restoring=false;recoveryPending=false;rolePending=false;writeResume('');clearTimeout(refreshTimer);mode='account';
 profileMembership.clear();window.dispatchEvent(new Event('foxie:club-session-cleared'));syncFeedAccount();
 login.reset();draftForm.reset();get('draft-list').replaceChildren();goHomeIfAdmin();syncStudio();syncEntries();
}
async function request(path,{method='GET',body,token}={}){
 const headers={apikey:KEY, 'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const r=await fetch(API+path,{method,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok){
  let authCode;
  // Only the Auth endpoint can establish permanent refresh-token failure. A blocked role
  // request, a proxy response, or a timeout is not evidence that the session was revoked.
  if(path==='/auth/v1/token?grant_type=refresh_token'&&[400,401,403,422].includes(r.status)){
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
 if(current&&resumeToken)refreshTimer=setTimeout(()=>renew(),Math.max(1000,current.expires-Date.now()-Math.min(60000,(current.expires-Date.now())/2)));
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
function renew(initial=false){
 if(renewal||!resumeToken)return renewal;
 clearTimeout(refreshTimer);
 const ticket=epoch, seed=resumeToken;
 if(initial||!isSignedIn()){restoring=true;suspendStudio();paint();}
 renewal=(async()=>{
  try{
   if(!rolePending||!isSignedIn()){
    const next=sessionOf(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:seed}}));
    if(ticket!==epoch)return;
    writeResume(next.refresh);current=next;rolePending=true;
   }
   restoring=false;
   await confirmRole();
   if(ticket!==epoch)return;
   recoveryPending=false;
   if(admin()&&location.hash==='#admin'&&!document.querySelector('#app .foxie-studio-shell')&&typeof render==='function')render();
   paint();sync();scheduleRefresh();
  }catch(e){
   if(ticket!==epoch)return;
   if(INVALID_REFRESH.has(e.authCode)){clear();paint('Сеанс закончился. Войдите снова.');return;}
   if(rolePending&&e.status===401)rolePending=false;
   restoring=!isSignedIn();
   scheduleRecovery();
   suspendStudio();
   paint(restoring?'Связь прервалась. Восстановлю вход, когда сеть появится.':'Вход сохранён. Не удалось перепроверить права Studio, пробую снова.');
  }
 })().finally(()=>{renewal=null;});
 return renewal;
}
const retryConnection=()=>{if(resumeToken&&(recoveryPending||!isSignedIn()))void renew();};
window.addEventListener('online',retryConnection);
window.addEventListener('focus',retryConnection);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryConnection();});
login.addEventListener('submit',async e=>{
 e.preventDefault();const button=login.querySelector('button');if(button.disabled||restoring)return;
 button.disabled=true;const values=new FormData(login);const ticket=++epoch;
 login.elements.password.value='';notify('Проверяю вход…');
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:String(values.get('email')).trim(),password:String(values.get('password'))}});
  if(ticket!==epoch)return;
  current=sessionOf(result);writeResume(current.refresh);rolePending=true;
  try{await confirmRole();if(ticket!==epoch)return;recoveryPending=false;scheduleRefresh();}
  catch{if(ticket!==epoch)return;suspendStudio();scheduleRecovery();}
  login.reset();
  mode='account';paint();if(dlg.open)dlg.close();go('home');sync();
 }catch(e){if(ticket===epoch){clear();paint(e.status===400||e.status===401?'Не удалось войти. Проверьте почту и пароль.':'Не удалось проверить вход. Попробуйте ещё раз.');}}
 finally{button.disabled=false;}
});
async function signOut(){
 const token=current?.token;clear();paint('Вы вышли из аккаунта.');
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
async function openStudio(button){
 const expected=current;if(!admin()||button.disabled)return;
 button.disabled=true;try{
  if(!await confirmRole(expected)){
   if(expected===current&&dlg.open)paint('У этого аккаунта нет доступа к Studio.');
   return;
  }
  if(dlg.open)dlg.close();closeMobileMenu();go('admin');syncStudio();
 }catch{
  if(expected===current){rolePending=true;suspendStudio();scheduleRecovery();openFrom(button);paint('Не удалось проверить права Studio. Попробую снова.');}
 }finally{button.disabled=false;}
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
dlg.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});});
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
 const existing=container.querySelector(':scope > [data-foxie-account-entry="studio"]');
 if(!admin()){existing?.remove();return;}
 if(!existing)container.append(accountButton('studio','FOXIE Studio'));
}
function syncEntries(){
 ensureMenu(document.getElementById('navlinks'));
 ensureMenu(document.querySelector('#fm2-menu .fm2-menu-items'));
 const body=document.querySelector('#fox-profile-content');
 const root=document.getElementById('app');
 const old=document.getElementById('foxie-account-profile-tools');
 if(!isSignedIn()||!/^#profile(?:$|-)/.test(location.hash)||!root){old?.remove();return;}
 const kind=admin()?'admin':'reader';
 if(old?.dataset.kind===kind&&(body?old.previousElementSibling===body:old.parentElement===root))return;
 old?.remove();
 const tools=document.createElement('section');tools.id='foxie-account-profile-tools';tools.dataset.kind=kind;
 tools.setAttribute('aria-label','Аккаунт FOXIE');
 const label=document.createElement('p');label.textContent=kind==='admin'?'Аккаунт FOXIE · Администратор':'Аккаунт FOXIE · Читатель';
 tools.append(label);
 if(kind==='admin')tools.append(accountButton('studio','FOXIE Studio'));
 tools.append(accountButton('logout','Выйти'));if(body)body.after(tools);else root.prepend(tools);
}
/* Only profile presentation uses this cache. Art and Manga retain their server checks. */
const profileMembership=(()=>{
 if(!publicStudio||typeof window.foxPrivateTier!=='function')return {sync(){},clear(){}};
 const tiers=['free','basic','premium','vip'];
 const ui=()=>document.querySelector('#app .pw-profile');
 const onProfile=()=>/^#profile(?:$|-)/.test(location.hash);
 const blocked=()=>!!document.querySelector('#modal.open, dialog[open]');
 let state='idle',rank=0,request=0,checkTimer=0,entered=false,painted=new WeakMap();
 window.foxPrivateTier=()=>tiers[state==='ready'&&isSignedIn()?rank:0];
 const make=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n;};
 function draws(){
  const root=ui();
  if(!onProfile()||!root)return;
  const tier=window.foxPrivateTier();
  // Avoid closing a modal or replacing a form while it is being used.
  if(root.dataset.pwTier!==tier&&!blocked()&&typeof render==='function'){
   render(false);
   if(ui()!==root)return draws();
  }
  const stamp=state+':'+tier+':'+isSignedIn();
  if(painted.get(root)===stamp)return;
  painted.set(root,stamp);
  const expiry=root.querySelector('.pw-expiry');
  if(expiry)expiry.textContent=state==='ready'&&rank>0?'Активный доступ FOXIE CLUB':
   state==='loading'?'Проверяем тариф…':state==='error'?'Тариф не удалось проверить':'Обычный аккаунт';
  const panel=root.querySelector('.pw-club');
  if(!panel)return;
  const active=state==='ready'&&rank>0&&isSignedIn();
  const badge=make('span','FOXIE CLUB');badge.className='pw-kicker';
  const heading=make('h2',active?'Ваш тариф: '+tier.toUpperCase():'FOXIE CLUB');
  const message=make('p',active?'Материалы вашего уровня и всех предыдущих уровней доступны.':
   state==='loading'?'Проверяем доступ по аккаунту…':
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
   retry.addEventListener('click',()=>refresh(true));panel.append(retry);
  }else if(state!=='loading')panel.append(link('Открыть FOXIE CLUB →','#club'));
 }
 function clear(){
  ++request;clearTimeout(checkTimer);rank=0;state='idle';entered=false;draws();
 }
 function refresh(showLoading=false){
  if(!onProfile()||!isSignedIn()){if(state!=='idle')clear();draws();return;}
  if(state==='loading')return;
  clearTimeout(checkTimer);
  const id=++request;
  if(showLoading||state==='idle'||state==='error'){state='loading';draws();}
  void clubTier().then(value=>{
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
 window.addEventListener('focus',()=>{if(onProfile()&&document.visibilityState!=='hidden')refresh();});
 window.addEventListener('online',()=>{if(onProfile())refresh();});
 document.addEventListener('visibilitychange',()=>{if(onProfile()&&!document.hidden)refresh();});
 document.addEventListener('close',()=>{if(onProfile())draws();},true);
 return {sync,clear};
})();

let studioPhase='neither';
function sync(){
 profileMembership.sync();syncEntries();syncStudio();syncFeedAccount();
 const next=admin()?'ready':isStudioRecovering()?'recovering':'neither';
 if(next!==studioPhase){studioPhase=next;window.dispatchEvent(new Event('foxie:studio-session-change'));}
}
window.addEventListener('hashchange',()=>{if(!admin()&&!resumeToken)goHomeIfAdmin();sync();});
const watcher=new MutationObserver(sync);
watcher.observe(document.getElementById('app'),{childList:true,subtree:true});
watcher.observe(document.getElementById('navlinks'),{childList:true});
function observeMobile(){const target=document.querySelector('#fm2-menu .fm2-menu-items');if(target)watcher.observe(target,{childList:true});syncEntries();}
new MutationObserver(observeMobile).observe(document.body,{childList:true});
observeMobile();
profileMembership.sync();
if(publicStudio&&location.hash==='#admin'&&typeof render==='function')render(false);
if(resumeToken)renew(true);else if(!admin())goHomeIfAdmin();
})();

/* Optional Manga loader; keep the existing HTML and legacy script order unchanged. */
(()=>{
 if(location.origin!=='https://miafan.ru'||window.foxieStudioConfig?.enabled!==true)return;
 const load=()=>{const script=document.createElement('script');script.src='/manga-bootstrap.js?v=content1';document.head.append(script);};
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
let card=null,phase='idle',ticket=0,edit=null,opener=null,watching=false;
function setText(node,value){if(node&&node.textContent!==value)node.textContent=value;}
function request(force=false){
 if(!here()||!account()?.isSignedIn()||phase==='loading'||!force&&phase!=='idle')return;
 const t=++ticket;phase='loading';paint();
 account().profileCard('read').then(row=>{if(t!==ticket)return;card=row;phase='ready';},
  ()=>{if(t!==ticket)return;phase='error';}).finally(()=>{if(t===ticket){paint();document.dispatchEvent(new Event('foxie:profile-card-state'));}});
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
   profile.append(gate);
  }
  return;
 }
 gate?.remove();
 setText(profile.querySelector('.pw-name'),card?.name||'Читатель FOXIE');
 const pic=profile.querySelector('img.pw-avatar-img'), src=card?.avatar||foxProfileAvatarFallback();
 if(pic&&src&&pic.getAttribute('src')!==src)pic.setAttribute('src',src);
 const content=profile.querySelector('#fox-profile-content,#fp-body');
 const pane=profile.dataset.pwPane||location.hash.slice(9)||'overview';
 if(!content)return;
 if(pane==='orders'){
  explain(p(content,'История заказов')||content,'История заказов','Приём оплат пока не запущен. Тестовые заказы здесь не отображаются.');
 }
 if(pane==='overview'||pane==='library'){
  const title=[...content.querySelectorAll('h2')].find(h=>['Моя библиотека','Библиотека'].includes(h.textContent.trim()));
  const section=title?.closest('section');
  if(section){if(pane==='overview')section.hidden=true;else explain(section,'Моя библиотека','Покупки пока недоступны. Клубные материалы можно открывать сразу из Галереи и Манги.');}
 }
 if(pane==='settings'){
  const title=[...content.querySelectorAll('h2')].find(h=>h.textContent.trim()==='Настройки');
  const copy=title?.parentElement?.querySelector('p')||title?.closest('section')?.querySelector('p');
  if(copy?.textContent.includes('браузере'))setText(copy,'Имя и аватар сохраняются в аккаунте FOXIE. Язык: русский.');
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
async function preview(file){
 const png=await foxProfilePrepareAvatar(file);
 const img=new Image();img.src=png;await img.decode();
 const canvas=document.createElement('canvas'),len=Math.min(256,img.naturalWidth);
 canvas.width=canvas.height=len;
 const context=canvas.getContext('2d');context.fillStyle='#211926';context.fillRect(0,0,len,len);
 context.drawImage(img,0,0,len,len);
 return canvas.toDataURL('image/jpeg',.84);
}
function open(){
 if(!here())return;
 if(!account()?.isSignedIn()){account()?.openLogin(document.activeElement);return;}
 if(edit?.open)return;
 opener=document.activeElement;
 if(!edit){
  edit=make('dialog');edit.className='foxie-profile-editor-box';edit.setAttribute('aria-labelledby','foxie-profile-editor-heading');
  document.body.append(edit);
  edit.addEventListener('close',()=>{if(opener?.isConnected)opener.focus();});
 }
 const title=make('h2','Имя и аватар');title.id='foxie-profile-editor-heading';
 const close=button('Отмена',()=>edit.close()), form=make('form'), name=make('input'), pic=make('img'), avatar=make('input'), status=make('p');
 name.required=true;name.maxLength=60;name.autocomplete='nickname';name.placeholder='Имя в FOXIE';
 avatar.type='file';avatar.accept='image/png,image/jpeg,image/webp';pic.alt='Предпросмотр аватара';status.setAttribute('role','status');
 const label=(title,child)=>{const l=make('label',title);l.append(child);return l;};
 const save=make('button','Сохранить');save.type='submit';save.className='btn';
 let changed,submitting=false,lifetime=0,hasCard=false,version=0;
 const live=()=>edit.open&&edit.contains(form);
 const setPic=()=>{pic.src=(changed===undefined?card?.avatar:changed)||foxProfileAvatarFallback();};
 const reset=button('Стандартный аватар',()=>{++lifetime;changed=null;setPic();save.disabled=false;setText(status,'Изменение применится после сохранения.');});
 form.append(label('Имя',name),pic,label('Новый аватар',avatar),reset,status,save,close);
 edit.replaceChildren(title,form);edit.showModal();close.focus();
 const syncForm=()=>{
  if(!live()||hasCard)return;
  if(phase==='ready'){hasCard=true;version=card.version;name.value=card.name||'';setPic();name.disabled=avatar.disabled=reset.disabled=save.disabled=false;name.focus();}
  else{name.disabled=avatar.disabled=reset.disabled=save.disabled=true;setPic();}
 };
 syncForm();
 const load=()=>{if(live()&&!hasCard){
  syncForm();
  if(phase==='error')setText(status,'Не удалось загрузить профиль. Закрой окно и попробуй снова.');
  else if(phase==='ready')setText(status,'Имя и фото будут видны в твоём профиле после входа.');
 }};
 const profileListener=()=>load();
 document.addEventListener('foxie:profile-card-state',profileListener);
 edit.addEventListener('close',()=>document.removeEventListener('foxie:profile-card-state',profileListener),{once:true});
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
   card=row;phase='ready';paint();if(live()){edit.close();toast('Профиль сохранён');}
  }catch(error){
   if(t===ticket&&live()){
    if(error?.status===409){hasCard=false;setText(status,'Профиль уже изменился. Закрой окно, чтобы загрузить свежую версию.');phase='idle';}
    else setText(status,'Сохранение не подтверждено. Попробуй ещё раз.');
   }
  }finally{if(live()){submitting=false;name.disabled=avatar.disabled=reset.disabled=save.disabled=!hasCard;}}
 });
}
const direct=window.foxProfileEdit;
window.foxProfileEdit=function(...args){if(here())return open();return direct?.apply(this,args);};
const css=make('style',`
#app .pw-profile[data-commercial-session=guest] > :not(.foxie-profile-gate){display:none!important}
#app .pw-profile [hidden]{display:none!important}
#app .foxie-profile-gate{padding:24px;margin:20px auto;max-width:640px}
.foxie-profile-editor-box{color:#ffeff8;background:#211a29;border:1px solid #79586d;border-radius:20px;width:min(480px,calc(100vw - 28px));max-height:85dvh;overflow:auto;padding:20px}
.foxie-profile-editor-box::backdrop{background:#09050bd4}
.foxie-profile-editor-box form,.foxie-profile-editor-box label{display:grid;gap:12px}
.foxie-profile-editor-box img{width:96px;height:96px;border-radius:50%;object-fit:cover}
.foxie-profile-editor-box input{width:100%;min-height:42px}
`);document.head.append(css);
function update(){
 paint();
 if(here()&&account()?.isSignedIn())request();
 if(edit?.open)document.dispatchEvent(new Event('foxie:profile-card-state'));
}
let scheduled=false;
function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;update();});}
if(app)new MutationObserver(queue).observe(app,{childList:true,subtree:true});
addEventListener('hashchange',()=>{if(!here()&&edit?.open)edit.close();queue();});
addEventListener('foxie:feed-account-change',()=>{++ticket;card=null;phase='idle';if(edit?.open)edit.close();queue();});
for(const event of ['foxie:shop-native-paint','foxie:shop-account-changed','foxie:studio-public-ready','pageshow'])addEventListener(event,queue);
queue();
})();

/* "My heroines": signed-in readers use a server list, not the device's guest state. */
(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const names={Мия:'MIA',Эми:'EMI',Акане:'AKANE',Рин:'RIN',Юна:'YUNA'};
const ids=new Set(Object.values(names)), account=()=>window.foxieAccount;
const relevant=()=>/^#(?:characters$|hero-(?:MIA|EMI|AKANE|RIN|YUNA|compare)$|profile(?:$|-)|feed$|gallery$)/.test(location.hash);
const redrawable=()=>/^#(?:characters$|hero-(?:MIA|EMI|AKANE|RIN|YUNA)$|profile(?:$|-))/.test(location.hash);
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
