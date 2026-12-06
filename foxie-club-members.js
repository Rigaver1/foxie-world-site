(() => {
'use strict';
if(location.origin!=='https://miafan.ru'||!window.foxieStudioPublic)return;
const tiers=['Нет доступа','Basic','Premium','VIP'];
const idPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const root=document.getElementById('app');
if(!root)return;
const dialog=document.createElement('dialog');
dialog.id='foxie-club-members';
dialog.className='fsap-dialog';
dialog.setAttribute('aria-labelledby','foxie-club-members-title');
dialog.innerHTML='<header><h2 id="foxie-club-members-title">Участники FOXIE CLUB</h2><button type="button" class="btn outline" data-close aria-label="Закрыть участников">×</button></header>'+
 '<p role="status" aria-live="polite"></p><form data-find><label>Точный email аккаунта<input name="email" type="email" maxlength="254" autocomplete="off" required></label> <button class="btn" type="submit">Найти</button></form>'+
 '<form data-assign hidden><p data-member></p><label>Тариф<select name="tier"><option value="1">Basic</option><option value="2">Premium</option><option value="3">VIP</option><option value="0">Отозвать доступ</option></select></label>'+
 '<label data-date>Доступ до (местное время)<input name="until" type="datetime-local"></label><label>Причина изменения<input name="reason" minlength="2" maxlength="240" required></label>'+
 '<p data-access></p><button class="btn" type="submit" data-save>Проверить изменение</button> <button class="btn outline" data-cancel type="button" hidden>Отмена</button></form>';
document.body.append(dialog);
const $=q=>dialog.querySelector(q);
const find=$('[data-find]'), form=$('[data-assign]'), save=$('[data-save]'), cancel=$('[data-cancel]'), status=$('[role=status]');
const fields=form.elements;
let member=null,pending=null,busy=false,generation=0,opener=null;
const still=t=>dialog.open&&t===generation&&location.hash==='#admin'&&window.foxieAccount?.isAdmin();
const dateText=iso=>new Date(iso).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'});
function localInput(date){
 const n=new Date(date);n.setMinutes(n.getMinutes()-n.getTimezoneOffset());return n.toISOString().slice(0,16);
}
function options(){
 const selected=Number(fields.tier.value), isConfirm=!!pending;
 $('[data-date]').hidden=selected===0;fields.until.required=selected!==0;
 for(const el of [fields.until,fields.tier,fields.reason])el.disabled=busy||isConfirm;
 find.querySelector('button').disabled=busy;find.elements.email.disabled=busy;
 cancel.hidden=!isConfirm;cancel.disabled=busy;save.disabled=busy;
 save.textContent=isConfirm?'Подтвердить изменение':'Проверить изменение';
 $('[data-access]').textContent=selected===0?'Клубные арты закроются.':('Откроются арты: '+tiers.slice(1,selected+1).join(', ')+'.');
}
function install(data){
 member=data;pending=null;form.hidden=!data;form.reset();
 if(data){
  const active=tiers[data.activeTier];
  $('[data-member]').textContent=data.email+' · '+active+(data.activeTier&&data.expiresAt?' до '+dateText(data.expiresAt):'');
  fields.tier.value=String(data.activeTier||data.tier||1);
  // A new grant starts with no preset date; an existing grant retains its current cutoff for tier changes.
  fields.until.value=data.activeTier&&data.expiresAt?localInput(data.expiresAt):'';
 }
 options();
}
function reset(){generation++;busy=false;opener=null;find.reset();install(null);status.textContent='';}
async function api(action,body,key){
 const response=await window.foxieAccount.studioRequest('/api/v1/studio/club-members/'+action,
  {method:'POST',headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(body)});
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error('Server request failed'),{code:data?.error||data?.code,status:response.status});
 return data;
}
const messages={CLUB_MEMBER_NOT_FOUND:'Подтверждённый аккаунт с таким email не найден.',CLUB_MEMBERSHIP_CHANGED:'Тариф уже изменили. Найди аккаунт заново.',SESSION_REQUIRED:'Войди в Studio заново.',STUDIO_REQUIRED:'У этого аккаунта нет доступа к Studio.',INVALID_CLUB_ASSIGNMENT:'Проверь тариф, срок и причину изменения.'};
find.addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;const t=generation,email=find.elements.email.value.trim();
 busy=true;install(null);status.textContent='Ищу аккаунт…';
 try{
  const data=await api('find',{email});
  if(!still(t))return;
  if(!idPattern.test(data?.id)||typeof data.email!=='string'||!Number.isSafeInteger(data.version)||
     ![0,1,2,3].includes(data.tier)||![0,1,2,3].includes(data.activeTier))throw Error('Unexpected response');
  install(data);status.textContent='Аккаунт найден. Выбери тариф и срок.';
 }catch(error){if(still(t))status.textContent=messages[error.code]||'Не удалось найти аккаунт. Попробуй снова.';}
 finally{if(still(t)){busy=false;options();if(member)fields.tier.focus();}}
});
fields.tier.addEventListener('change',options);
cancel.addEventListener('click',()=>{pending=null;status.textContent='Изменение не отправлено. Если сервер не ответил на предыдущую попытку, найди аккаунт заново.';options();fields.tier.focus();});
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!member||busy)return;
 if(!pending){
  const tier=Number(fields.tier.value), reason=fields.reason.value.trim();
  const date=tier?new Date(fields.until.value):null;
  if(reason.length<2||date&&(!Number.isFinite(date.valueOf())||date.valueOf()<=Date.now())){status.textContent='Выбери будущую дату окончания и введи причину.';return;}
  const unchangedCutoff=tier&&member.activeTier&&member.expiresAt&&fields.until.value===localInput(member.expiresAt);
  pending={key:crypto.randomUUID(),body:{id:member.id,tier,expiresAt:date?(unchangedCutoff?new Date(member.expiresAt).toISOString():date.toISOString()):null,version:member.version,reason}};
  status.textContent=member.email+': '+(tier?tiers[tier]+' до '+dateText(pending.body.expiresAt):'отозвать доступ')+'.';
  options();save.focus();return;
 }
 const t=generation;busy=true;options();status.textContent='Сохраняю тариф…';
 try{
  const sent=pending.body,data=await api('assign',sent,pending.key);
  if(!still(t))return;
  if(data?.tier!==sent.tier||data?.version!==sent.version+1||data?.expiresAt!==null&&!Number.isFinite(Date.parse(data.expiresAt)))throw Error('Unexpected response');
  // A retried request may return an earlier receipt. Refresh before showing current access.
  const current=await api('find',{email:member.email});
  if(!still(t))return;
  if(current?.id!==sent.id||!Number.isSafeInteger(current.version)||current.version<data.version)throw Error('Unexpected response');
  install(current);status.textContent=current.version!==data.version?'Изменение сохранено. Ниже показан более новый тариф.':sent.tier?'Тариф сохранён.':'Доступ отозван.';
 }catch(error){
  if(!still(t))return;
  if(error.code==='CLUB_MEMBERSHIP_CHANGED'){install(null);status.textContent=messages[error.code];}
  else status.textContent=messages[error.code]||'Сервер не подтвердил результат. Повтори подтверждение или найди аккаунт заново.';
 }finally{if(still(t)){busy=false;options();}}
});
$('[data-close]').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{const previous=opener;reset();if(previous?.isConnected)previous.focus();});
let capability=false,checked=false;
async function sync(){
 const host=document.getElementById('foxie-account-studio-note');
 const allowed=location.hash==='#admin'&&window.foxieAccount?.isAdmin();
 if(!allowed){if(dialog.open)dialog.close();host?.querySelector('[data-club-members]')?.remove();return;}
 if(!host||host.querySelector('[data-club-members]'))return;
 if(!checked){
  checked=true;
  try{
   const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
   const response=await fetch(base+'studio-art-health',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)});
   capability=response.ok&&(await response.json()).clubAdmin===true;
  }catch{checked=false;return;}
  if(capability)await sync();
  return;
 }
 if(!capability)return;
 const b=document.createElement('button');b.type='button';b.className='btn outline';
 b.dataset.clubMembers='1';b.textContent='Участники FOXIE CLUB';
 b.addEventListener('click',()=>{if(dialog.open||!window.foxieAccount?.isAdmin())return;reset();opener=b;dialog.showModal();find.elements.email.focus();});
 host.append(b);
}
new MutationObserver(sync).observe(root,{childList:true,subtree:true});
window.addEventListener('hashchange',sync);sync();
})();
