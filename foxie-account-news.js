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
let resumeToken='';let restoring=false;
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
 if(endpoint==='studio/shop/products'&&['GET','POST'].includes(method))return endpoint;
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
 const ticket=epoch, args=new Headers();
 for(const [key,value] of new Headers(headers)){
  if(!['content-type','idempotency-key','x-foxie-draft-revision'].includes(key))throw new Error('Unsupported Studio header');
  args.set(key,value);
 }
 args.set('Authorization','Bearer '+current.token);
 if(onUploadProgress&&(!endpoint.endsWith('/upload')||!(body instanceof Blob)))throw new Error('Unsupported Studio upload');
 const response=onUploadProgress
  ?await uploadRequest(base+endpoint,method,args,body,onUploadProgress,signal)
  :await fetch(base+endpoint,{method,headers:args,body,credentials:base===STUDIO_EDGE?'omit':'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
 if(ticket!==epoch||!admin())throw Object.assign(new Error('Studio session changed'),{code:'SESSION_REQUIRED'});
 if(response.status===403){current.admin=false;goHomeIfAdmin();sync();}
 return response;
}
const clubId=new RegExp('^'+STUDIO_UUID+'$');
async function clubPreview(id){
 const base=studioDestination();
 if(typeof id!=='string'||!clubId.test(id)||!base)throw new Error('Unsupported art');
 const active=current,ticket=epoch;
 if(!active?.token||Date.now()>=active.expires)throw Object.assign(new Error('Account sign-in required'),{code:'SESSION_REQUIRED'});
 const response=await fetch(base+'artworks/'+id+'/club-preview',{headers:{Authorization:'Bearer '+active.token},credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(ticket!==epoch||active!==current)throw Object.assign(new Error('Account changed'),{code:'SESSION_REQUIRED'});
 if(!response.ok)throw Object.assign(new Error('Club art not available'),{status:response.status});
 if(response.headers.get('Content-Type')?.split(';')[0]!=='image/webp')throw Error('Unexpected artwork format');
 const blob=await response.blob();
 if(ticket!==epoch||active!==current||Date.now()>=active.expires)throw Object.assign(new Error('Account changed'),{code:'SESSION_REQUIRED'});
 if(!blob.size||blob.size>524288)throw Error('Unexpected artwork size');
 return blob;
}
Object.defineProperty(window,'foxieAccount',{value:Object.freeze({isAdmin:admin,studioRequest,clubPreview}),writable:false,configurable:false});
function notify(value){get('status').textContent=value}
function openFrom(el){opener=el?.isConnected?el:document.activeElement;mode='account';paint();if(!dlg.open)dlg.showModal();(restoring?get('close'):current?get('profile'):login.elements.email).focus();}
function paint(msg=''){
 const signed=!!current, work=mode==='drafts'&&admin();
 get('title').textContent=work?'Серверные черновики':signed?'Ваш аккаунт FOXIE':'Вход в FOXIE';
 login.hidden=signed||restoring;get('actions').hidden=!signed||work||restoring;get('studio').hidden=!admin()||restoring;
 get('drafts').hidden=!work;
 notify(msg||(restoring?'Восстанавливаю вход…':signed?(admin()?'Администратор FOXIE':'Аккаунт читателя'):'Войди с почтой и паролем или закрой окно, чтобы продолжить как гость.'));
}
function goHomeIfAdmin(){
 if(!/^#admin(?:[/?-]|$)/i.test(location.hash))return;
 history.replaceState(history.state,'','#home');
 if(typeof render==='function')render();
}
function clear(){
 ++epoch;current=null;restoring=false;writeResume('');clearTimeout(refreshTimer);mode='account';
 window.dispatchEvent(new Event('foxie:club-session-cleared'));
 login.reset();draftForm.reset();get('draft-list').replaceChildren();goHomeIfAdmin();syncStudio();syncEntries();
}
async function request(path,{method='GET',body,token}={}){
 const headers={apikey:KEY, 'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const r=await fetch(API+path,{method,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok)throw Object.assign(new Error('Request rejected'),{status:r.status});
 const text=await r.text();return text?JSON.parse(text):null;
}
function chooseRole(rows){return Array.isArray(rows)&&rows.length===1;}
async function confirmRole(expected=current){
 if(!expected||expected!==current||Date.now()>=expected.expires)return false;
 const rows=await request('/rest/v1/foxie_studio_admins?select=user_id&limit=1',{token:expected.token});
 if(expected!==current)return false;
 expected.admin=chooseRole(rows);if(!expected.admin){mode='account';goHomeIfAdmin();syncStudio();}syncEntries();
 return expected.admin;
}
function sessionOf(result){
 const ttl=Number(result?.expires_in);
 if(typeof result?.access_token!=='string'||!result.access_token||typeof result.refresh_token!=='string'||!result.refresh_token||!Number.isFinite(ttl)||ttl<=0)throw new Error('Empty session');
 return {token:result.access_token,refresh:result.refresh_token,expires:Date.now()+ttl*1000,admin:false};
}
function scheduleRefresh(){
 clearTimeout(refreshTimer);
 if(current&&resumeToken)refreshTimer=setTimeout(()=>renew(false),Math.max(1000,current.expires-Date.now()-Math.min(60000,(current.expires-Date.now())/2)));
}
function renew(initial){
 if(renewal||!resumeToken)return renewal;
 clearTimeout(refreshTimer);
 const ticket=epoch, previous=current, seed=resumeToken;
 if(initial){restoring=true;paint();}
 renewal=(async()=>{
  try{
   const next=sessionOf(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:seed}}));
   if(ticket!==epoch)return;
   writeResume(next.refresh);
   const rows=await request('/rest/v1/foxie_studio_admins?select=user_id&limit=1',{token:next.token});
   if(ticket!==epoch)return;
   next.admin=chooseRole(rows);current=next;restoring=false;
   if(!admin()){mode='account';goHomeIfAdmin();}
   else if(initial&&location.hash==='#admin'&&typeof render==='function')render();
   paint();sync();scheduleRefresh();
  }catch(e){
   if(ticket!==epoch)return;
   if(e.status===400||e.status===401||e.status===403){clear();paint('Сеанс закончился. Войдите снова.');return;}
   restoring=false;
   if(initial||!previous||Date.now()>=previous.expires){
    current=null;mode='account';goHomeIfAdmin();sync();
    paint('Не удалось восстановить вход. При доступной сети попробуйте снова.');
   }else{
    previous.admin=false;mode='account';goHomeIfAdmin();sync();paint('Не удалось перепроверить права. Пробую восстановить соединение.');
   }
   refreshTimer=setTimeout(()=>renew(!current),30000);
  }
 })().finally(()=>{renewal=null;});
 return renewal;
}
window.addEventListener('online',()=>{if(resumeToken&&!current)renew(true);});
login.addEventListener('submit',async e=>{
 e.preventDefault();const button=login.querySelector('button');if(button.disabled||restoring)return;
 button.disabled=true;const values=new FormData(login);const ticket=++epoch;
 login.elements.password.value='';notify('Проверяю вход…');
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:String(values.get('email')).trim(),password:String(values.get('password'))}});
  if(ticket!==epoch)return;
  current=sessionOf(result);
  await confirmRole();if(ticket!==epoch)return;
  writeResume(current.refresh);login.reset();scheduleRefresh();
  mode='account';paint();if(dlg.open)dlg.close();go('home');syncEntries();syncStudio();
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
  if(expected===current){openFrom(button);paint('Не удалось проверить права Studio. Попробуй ещё раз.');}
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
if(publicStudio&&typeof adminPage==='function'){
 adminPage=function(){
  if(!admin())return page('FOXIE Studio','Для работы нужен аккаунт администратора.', '');
  return `<main class="foxie-studio-shell" aria-labelledby="foxie-studio-title">
    <h1 id="foxie-studio-title">FOXIE Studio</h1>
    <section class="foxie-studio-panel" aria-labelledby="fox-studio-sections">
     <h2 id="fox-studio-sections">Публикации</h2>
     <nav class="foxie-studio-entries" aria-label="Редакторы Studio">
      <button type="button" aria-label="Редактор артов" data-studio-module="arts" aria-haspopup="dialog">
       <strong>Галерея</strong><small>Загрузить и опубликовать арт</small>
      </button>
     </nav>
     <div data-foxie-studio-tools></div>
    </section>
    <section class="foxie-studio-panel" aria-labelledby="fox-studio-progress">
     <h2 id="fox-studio-progress">В разработке</h2>
     <ul class="foxie-studio-pending">
      <li data-news-coming>Новости и публикации</li><li data-manga-coming>Манга</li><li data-shop-coming>Каталог магазина</li><li>Заказы</li>
      <li>Клубный контент</li><li>Героини</li><li>Главная и оформление</li>
      <li data-media-coming>Медиатека</li><li>Пользователи и журнал</li><li>Обзор и настройки</li>
     </ul>
    </section>
   </main>`;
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
 if(!current||!/^#profile(?:$|-)/.test(location.hash)||!root){old?.remove();return;}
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
function sync(){syncEntries();syncStudio();}
window.addEventListener('hashchange',()=>{if(!admin())goHomeIfAdmin();sync();});
const watcher=new MutationObserver(sync);
watcher.observe(document.getElementById('app'),{childList:true,subtree:true});
watcher.observe(document.getElementById('navlinks'),{childList:true});
function observeMobile(){const target=document.querySelector('#fm2-menu .fm2-menu-items');if(target)watcher.observe(target,{childList:true});syncEntries();}
new MutationObserver(observeMobile).observe(document.body,{childList:true});
observeMobile();
if(publicStudio&&location.hash==='#admin'&&typeof render==='function')render(false);
if(resumeToken)renew(true);else if(!admin())goHomeIfAdmin();
})();

