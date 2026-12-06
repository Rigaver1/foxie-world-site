(()=>{'use strict';
const API='https://msrbkztfdemgntujpygh.supabase.co';
const KEY='sb_publishable_0tKUV9vbjrrYF5ZYex6vrw_n8C_Uvmt';
const dlg=document.createElement('dialog');
dlg.id='foxie-account-dlg';
dlg.setAttribute('aria-labelledby','foxie-account-title');
dlg.innerHTML='<header><h2 id="foxie-account-title">Вход в FOXIE</h2><button type="button" id="foxie-account-close" aria-label="Закрыть окно аккаунта">×</button></header><p id="foxie-account-status" role="status" aria-live="polite"></p><form id="foxie-account-login"><label>Электронная почта<input type="email" name="email" maxlength="254" autocomplete="username" required></label><label>Пароль<input type="password" name="password" autocomplete="current-password" required></label><button type="submit">Войти</button></form><div class="acct-actions" id="foxie-account-actions" hidden><button type="button" id="foxie-account-profile">Мой профиль</button><button type="button" id="foxie-account-studio" hidden>FOXIE Studio</button><button type="button" id="foxie-account-logout">Выйти</button></div><section id="foxie-account-drafts" hidden><p>Черновики сохранены в базе. Они не видны в Галерее или Ленте.</p><form id="foxie-account-draft-form"><label>Название<input name="title" maxlength="120" required></label><label>Текст<textarea name="body" maxlength="2000" rows="4"></textarea></label><button type="submit">Сохранить черновик</button></form><ul id="foxie-account-draft-list"></ul><button type="button" id="foxie-account-back">Назад к аккаунту</button></section>';
document.body.append(dlg);
const get=s=>document.getElementById('foxie-account-'+s);
const login=get('login'), draftForm=get('draft-form');
let current=null, epoch=0, opener=null, mode='account', refreshTimer;
const admin=()=>!!current&&current.admin&&Date.now()<current.expires;
Object.defineProperty(window,'foxieAccount',{value:Object.freeze({isAdmin:admin}),writable:false,configurable:false});
function notify(value){get('status').textContent=value}
function openFrom(el){opener=el?.isConnected?el:document.activeElement;mode='account';paint();if(!dlg.open)dlg.showModal();(current?get('profile'):login.elements.email).focus();}
function paint(msg=''){
 const signed=!!current, work=mode==='drafts'&&admin();
 get('title').textContent=work?'Серверные черновики':signed?'Ваш аккаунт FOXIE':'Вход в FOXIE';
 login.hidden=signed;get('actions').hidden=!signed||work;get('studio').hidden=!admin();
 get('drafts').hidden=!work;
 notify(msg||(signed?(admin()?'Администратор FOXIE':'Аккаунт читателя'):'Войди с почтой и паролем или закрой окно, чтобы продолжить как гость.'));
}
function goHomeIfAdmin(){
 if(!/^#admin(?:[/?-]|$)/i.test(location.hash))return;
 history.replaceState(history.state,'','#home');
 if(typeof render==='function')render();
}
function clear(){
 ++epoch;current=null;clearTimeout(refreshTimer);mode='account';
 login.reset();draftForm.reset();get('draft-list').replaceChildren();goHomeIfAdmin();syncStudio();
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
 expected.admin=chooseRole(rows);if(!expected.admin){mode='account';goHomeIfAdmin();syncStudio();}
 return expected.admin;
}
login.addEventListener('submit',async e=>{
 e.preventDefault();const button=login.querySelector('button');if(button.disabled)return;
 button.disabled=true;const values=new FormData(login);const ticket=++epoch;
 login.elements.password.value='';notify('Проверяю вход…');
 try{
  const result=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email:String(values.get('email')).trim(),password:String(values.get('password'))}});
  if(ticket!==epoch)return;
  if(!result?.access_token||!Number.isFinite(Number(result.expires_in))||Number(result.expires_in)<1)throw new Error('Empty session');
  current={token:result.access_token,expires:Date.now()+Number(result.expires_in)*1000,admin:false};
  await confirmRole();if(ticket!==epoch)return;
  login.reset();refreshTimer=setTimeout(()=>{clear();paint('Сеанс закончился. Войдите снова.');},Math.min(Number(result.expires_in)*1000,3600000));
  mode='account';paint();if(dlg.open)get('profile').focus();syncStudio();
 }catch(e){if(ticket===epoch){clear();paint(e.status===400||e.status===401?'Не удалось войти. Проверьте почту и пароль.':'Не удалось проверить вход. Попробуйте ещё раз.');}}
 finally{button.disabled=false;}
});
get('logout').addEventListener('click',async()=>{
 const token=current?.token;clear();paint('Вы вышли из аккаунта.');login.elements.email.focus();
 if(token)try{await request('/auth/v1/logout?scope=local',{method:'POST',token});}catch{}
});
get('profile').addEventListener('click',()=>{dlg.close();go('profile')});
get('studio').addEventListener('click',async()=>{
 const button=get('studio'), expected=current;if(!admin()||button.disabled)return;
 button.disabled=true;try{
  if(!await confirmRole(expected)){paint('У этого аккаунта нет доступа к Studio.');return;}
  dlg.close();go('admin');syncStudio();
 }catch{paint('Не удалось проверить права Studio. Попробуй ещё раз.');}
 finally{button.disabled=false;}
});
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
 const label=(hit.getAttribute('aria-label')||hit.textContent).trim();
 if(label!=='Профиль')return;
 if(!hit.closest('header,#fm2-menu')&&hit.getAttribute('href')!=='#profile')return;
 e.preventDefault();e.stopImmediatePropagation();
 const menu=hit.closest('dialog');if(menu?.open)menu.close();
 openFrom(hit);
},true);
function syncStudio(){
 const old=document.getElementById('foxie-account-studio-note');
 const root=document.getElementById('app');
 const present=admin()&&location.hash==='#admin';
 if(!present){old?.remove();return;}
 if(old||!root)return;
 const banner=document.createElement('aside');banner.id='foxie-account-studio-note';
 const note=document.createElement('span');note.textContent='Доступ администратора подтверждён. Редакторы ниже пока локальные.';
 const button=document.createElement('button');button.type='button';button.className='btn outline';button.textContent='Серверные черновики';
 button.addEventListener('click',()=>draftScreen(button));banner.append(note,button);root.prepend(banner);
}
window.addEventListener('hashchange',()=>{if(!admin())goHomeIfAdmin();syncStudio();});
new MutationObserver(syncStudio).observe(document.getElementById('app'),{childList:true});
if(!admin())goHomeIfAdmin();
})();
