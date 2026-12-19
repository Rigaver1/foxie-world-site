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
 '<p role="status" aria-live="polite"></p>'+
 '<form data-find><label>Поиск по имени, ID или точному email<input name="query" type="search" maxlength="80" autocomplete="off"></label> <div data-buttons><button class="btn" type="submit">Найти</button> <button class="btn outline" data-reset type="button">Все профили</button></div></form>'+
 '<div data-directory><p class="fox-member-date-note">Сначала новые. Дата и время регистрации показываются по времени устройства.</p><div data-list></div><button class="btn outline" type="button" data-more hidden>Показать ещё профили</button></div>'+
 '<form data-assign hidden><h3 data-member></h3>'+
 '<label data-date>Доступ до (местное время)<input name="until" type="datetime-local"></label><label>Причина изменения<input name="reason" minlength="2" maxlength="240" required></label>'+
 '<p data-access></p><div data-buttons><button class="btn" type="submit" data-save>Проверить изменение</button> <button class="btn outline" data-cancel type="button">К списку</button></div></form>';
document.body.append(dialog);
const $=q=>dialog.querySelector(q);
const find=$('[data-find]'), form=$('[data-assign]'), save=$('[data-save]'), cancel=$('[data-cancel]'), status=$('[role=status]'), list=$('[data-list]'), more=$('[data-more]');
const fields=form.elements;
let member=null,pending=null,busy=false,generation=0,opener=null,rowOpener=null,rows=[],cursor=null,query='',choice=0,retryPage=false;
const still=t=>dialog.open&&t===generation&&location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
const dateText=iso=>new Date(iso).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'});
const validTier=x=>[0,1,2,3].includes(x);
const validDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const validMember=x=>x&&idPattern.test(x.id)&&
 (x.name===null||typeof x.name==='string'&&x.name.length<=200)&&
 (x.emailHint===null||typeof x.emailHint==='string'&&x.emailHint.length<=200)&&
 typeof x.editable==='boolean'&&Number.isSafeInteger(x.version)&&x.version>=0&&validTier(x.tier)&&validTier(x.activeTier)&&
 (x.expiresAt===null||validDate(x.expiresAt))&&
 (x.registeredAt==null||validDate(x.registeredAt))&&(x.subscriptionTier===undefined||validTier(x.subscriptionTier));
const display=x=>x.name||x.emailHint||'Профиль '+x.id.slice(0,8);
function localInput(date){
 const n=new Date(date);n.setMinutes(n.getMinutes()-n.getTimezoneOffset());return n.toISOString().slice(0,16);
}
function options(){
 const confirming=!!pending, selected=!!member;
 form.hidden=!selected;
 $('[data-directory]').hidden=selected;
 find.hidden=selected;
 $('[data-date]').hidden=choice===0;fields.until.required=choice!==0;
 for(const el of [fields.until,fields.reason])el.disabled=busy||confirming;
 for(const el of [find.elements.query,...find.querySelectorAll('button'),more,...list.querySelectorAll('button')])el.disabled=busy;
 cancel.disabled=busy;save.disabled=busy;
 save.textContent=confirming?(choice?'Выдать '+tiers[choice]:'Подтвердить снятие'):'Проверить изменение';
 $('[data-access]').textContent=choice===0?'Клубные арты и главы закроются.':('Будут доступны материалы: '+tiers.slice(1,choice+1).join(', ')+'.');
 more.hidden=!cursor&&!retryPage;
 more.textContent=retryPage?'Повторить загрузку':'Показать ещё профили';
}
const registered=x=>x.registeredAt?Date.parse(x.registeredAt):-Infinity;
function newest(a,b){return registered(a)===registered(b)?(b.id>a.id?1:b.id<a.id?-1:0):registered(b)>registered(a)?1:-1;}
function subscribed(x){return (x.subscriptionTier??x.activeTier)>0;}
function recoveryPanel(x){
 const box=document.createElement('details'),heading=document.createElement('summary'),body=document.createElement('div');
 const owner=display(x)+' · ID '+x.id.slice(0,8);
 box.className='fox-member-recovery';heading.textContent='Код для '+display(x);
 heading.setAttribute('aria-label','Код для '+owner);
 body.className='fox-code-body';
 box.append(heading,body);
 let pending=false;
 const line=text=>{const p=document.createElement('p');p.textContent=text;body.append(p);return p;};
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn outline';b.textContent=label;b.onclick=fn;body.append(b);};
 async function run(op,invitation){
  if(pending||!box.isConnected||!still(generation))return;
  const t=generation;pending=true;body.replaceChildren();line('Проверяем…');
  try{
   const data=await window.foxieAccount.recoveryAdmin(op,x.id,invitation);
   if(!still(t)||!box.isConnected||!box.open)return;
   body.replaceChildren();
   line(data.used?'Одноразовый код использован · '+dateText(data.used):!data.expires?'Нет активного кода':
     Date.parse(data.expires)<=Date.now()?'Код истёк':'Одноразовый код действует до '+dateText(data.expires));
   if(data.code&&/^[a-f0-9]{5}(-[a-f0-9]{5}){7}$/.test(data.code)){
    line(owner).className='fox-code-owner';
    const input=document.createElement('input');input.readOnly=true;input.setAttribute('aria-label','Одноразовый код восстановления');
    input.value=data.code;input.autocomplete='off';input.onclick=()=>input.select();body.append(input);
    button('Копировать код для '+display(x),async e=>{
     const b=e.currentTarget;
     if(Date.parse(data.expires)<=Date.now())return run('manual_status');
     try{await navigator.clipboard.writeText(input.value);b.textContent='Скопирован код для '+display(x);}
     catch{input.focus();input.select();b.textContent='Скопируйте выделенный код';}
    });
    line('Код виден до закрытия или обновления карточки. Отправьте его только владельцу.');
   }
   button('Сгенерировать код на 24 часа',()=>{
    if(confirm('Выдать код для '+owner+'?\n\nСверьте ник и ID с получателем. Код открывает доступ к этому аккаунту. Предыдущий код перестанет действовать.'))run('manual_issue');
   });
   if(!data.used&&Date.parse(data.expires)>Date.now())button('Аннулировать код',()=>{
    if(confirm('Аннулировать одноразовый код пользователя «'+display(x)+'»?'))run('manual_revoke');
   });
   button('Обновить',()=>run('manual_status'));
   const reserve=document.createElement('details'),label=document.createElement('summary');
   label.textContent='Личный резервный код и ссылки VK';reserve.append(label);body.append(reserve);
   reserve.ontoggle=async()=>{
    if(!reserve.open)return;
    const note=document.createElement('p');note.textContent='Проверяем…';reserve.replaceChildren(label,note);
    try{
     const info=await window.foxieAccount.recoveryAdmin('status',x.id);
     if(!still(t)||!reserve.isConnected||!reserve.open)return;
     const active=!info.used&&Date.parse(info.expires)>Date.now();
     note.textContent=active?'Личный резервный код до '+dateText(info.expires):'Нет действующего личного резервного кода.';
     for(const [op,title] of [['revoke','Аннулировать личный резервный код'],['cancel','Отменить ссылку VK']]){
      if(op==='revoke'?!active:!info.request)continue;
      const b=document.createElement('button');b.type='button';b.className='btn outline';b.textContent=title;
      b.onclick=async()=>{
       if(!confirm(title+' для «'+display(x)+'»?'))return;
       b.disabled=true;
       try{await window.foxieAccount.recoveryAdmin(op,x.id,op==='cancel'?info.request.id:undefined);b.remove();note.textContent='Готово';}
       catch{b.disabled=false;note.textContent='Не удалось отменить. Обновите статус.';}
      };reserve.append(b);
     }
    }catch{note.textContent='Статус недоступен.';}
   };
  }catch(e){
   if(!still(t)||!box.isConnected||!box.open)return;
   body.replaceChildren();line(e.status===403?'Восстановление недоступно для этого профиля или сеанса Studio.':'Не удалось проверить статус. Повторите попытку.');
   button('Обновить',()=>run('manual_status'));
  }finally{pending=false;}
 }
 box.ontoggle=()=>{
  if(!box.open){body.replaceChildren();return;}
  for(const other of list.querySelectorAll('.fox-member-recovery[open]')){
   if(other!==box){other.open=false;other.lastElementChild.replaceChildren();}
  }
  run('manual_status');
 };
 return box;
}
function memberRow(x){
 const row=document.createElement('li');
 const title=document.createElement('strong');title.textContent=display(x);
 const identity=document.createElement('p');
 const info=document.createElement('p'),parts=[];
 if(x.subscriptionTier)parts.push('VK Donut · '+tiers[x.subscriptionTier]);
 if(x.activeTier)parts.push((x.subscriptionTier===undefined?'':'Ручной доступ · ')+tiers[x.activeTier]+(x.expiresAt?' до '+dateText(x.expiresAt):''));
 if(!parts.length)parts.push(x.tier?'Доступ истёк':'Нет доступа');
 info.textContent=parts.join(' · ');
 const joined=document.createElement('p');joined.className='fox-member-registered';joined.append('Регистрация: ');
 if(x.registeredAt){const time=document.createElement('time');time.dateTime=x.registeredAt;time.textContent=dateText(x.registeredAt);joined.append(time);}
 else joined.append('дата недоступна');
 const head=document.createElement('div');head.className='fox-member-head';
 const shortId=document.createElement('span');shortId.textContent='ID '+x.id.slice(0,8);
 head.append(title,shortId);row.append(head);
 if(x.editable)row.append(recoveryPanel(x));
 identity.textContent=[x.name?x.emailHint:null,!x.editable?'Аккаунт не подтверждён':null].filter(Boolean).join(' · ');
 if(identity.textContent)row.append(identity);
 row.append(joined,info);
 if(x.editable){
  const actions=document.createElement('div');actions.dataset.buttons='';
  for(const v of x.tier?[1,2,3,0]:[1,2,3]){
   const b=document.createElement('button');b.className='btn outline';b.type='button';
   b.textContent=v?tiers[v]:'Снять доступ';
   b.setAttribute('aria-label',(v?'Выдать '+tiers[v]:'Снять доступ')+' · '+display(x));
   b.addEventListener('click',()=>selectMember(x,v,b));actions.append(b);
  }
  row.append(actions);
 }
 return row;
}
function render(){
 list.replaceChildren();
 const sorted=[...rows].sort(newest);
 for(const [active,label] of [[true,'С активной подпиской'],[false,'Без активной подписки']]){
  const group=document.createElement('section');group.className='fox-member-group';
  const heading=document.createElement('h3'),key='fox-members-group-'+active;
  heading.id=key;heading.textContent=label;
  const items=document.createElement('ul');items.setAttribute('aria-labelledby',key);
  const local=sorted.filter(x=>subscribed(x)===active);
  group.append(heading);
  if(local.length){items.append(...local.map(memberRow));group.append(items);}
  else if(!busy){const empty=document.createElement('p');empty.textContent=cursor?'Среди загруженных профилей пока нет.':'Нет профилей.';group.append(empty);}
  list.append(group);
 }
 options();
}
function selectMember(x,tier,button){
 if(busy||!x.editable)return;
 member=x;choice=tier;pending=null;rowOpener=button;form.reset();
 $('[data-member]').textContent=display(x)+' · '+(tier?'Выдать '+tiers[tier]:'Снять доступ');
 fields.until.value=tier&&x.activeTier&&x.expiresAt?localInput(x.expiresAt):'';
 status.textContent='Доступ изменится только после подтверждения.';
 options();(tier?fields.until:fields.reason).focus();
}
function returnToList(){
 const previous=rowOpener;
 member=null;pending=null;rowOpener=null;choice=0;form.reset();options();
 if(previous?.isConnected)previous.focus();else find.elements.query.focus();
}
function reset(){
 generation++;busy=false;opener=null;member=null;pending=null;rowOpener=null;
 rows=[];cursor=null;query='';choice=0;retryPage=false;find.reset();form.reset();
 status.textContent='';render();
}
async function api(action,body,key){
 const response=await window.foxieAccount.studioRequest('/api/v1/studio/club-members/'+action,
  {method:'POST',headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(body)});
 const data=await response.json();
 if(!response.ok)throw Object.assign(new Error('Server request failed'),{code:data?.error||data?.code,status:response.status});
 return data;
}
const messages={CLUB_MEMBER_NOT_FOUND:'Этот профиль больше недоступен.',CLUB_MEMBERSHIP_CHANGED:'Тариф уже изменили. Список обновлён.',SESSION_REQUIRED:'Войди в Studio заново.',STUDIO_REQUIRED:'У этого аккаунта нет доступа к Studio.',INVALID_CLUB_ASSIGNMENT:'Проверь тариф, срок и причину изменения.'};
async function load(resetList){
 if(busy)return;
 const t=generation, after=resetList?null:cursor;
 if(resetList){rows=[];cursor=null;}
 retryPage=false;busy=true;render();status.textContent='Загружаю профили…';
 try{
  const result=await api('find',{mode:'list',query,after});
  if(!still(t))return;
  if(!Array.isArray(result?.items)||result.items.length>20||
     !result.items.every((x,i)=>validMember(x)&&!rows.some(r=>r.id===x.id)&&result.items.findIndex(r=>r.id===x.id)===i)||
     (result.nextCursor!==null&&(result.items.length!==20||result.nextCursor!==result.items[19].id)))throw Error('Unexpected response');
  rows.push(...result.items);cursor=result.nextCursor;
  status.textContent=rows.length?(cursor?'Показано профилей: '+rows.length+'.':'Профилей: '+rows.length+'.'):
   query?'Не нашёл профилей по этому запросу.':'Профилей пока нет.';
 }catch(error){
  if(!still(t))return;
  retryPage=true;status.textContent=messages[error.code]||'Не удалось загрузить список. Повтори попытку.';
 }finally{if(still(t)){busy=false;render();}}
}
find.addEventListener('submit',e=>{e.preventDefault();if(busy)return;query=find.elements.query.value.trim();void load(true);});
$('[data-reset]').onclick=()=>{if(busy)return;find.reset();query='';void load(true);};
more.onclick=()=>void load(false);
cancel.onclick=()=>{if(!busy){status.textContent=pending?'Если подтверждение уже отправлялось, обнови список, чтобы проверить результат.':'';returnToList();}};
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!member||busy)return;
 if(!pending){
  const tier=choice, reason=fields.reason.value.trim();
  const date=tier?new Date(fields.until.value):null;
  if(reason.length<2||date&&(!Number.isFinite(date.valueOf())||date.valueOf()<=Date.now())){status.textContent='Выбери будущую дату окончания и введи причину.';return;}
  const unchangedCutoff=tier&&member.activeTier&&member.expiresAt&&fields.until.value===localInput(member.expiresAt);
  pending={key:crypto.randomUUID(),body:{id:member.id,tier,expiresAt:date?(unchangedCutoff?new Date(member.expiresAt).toISOString():date.toISOString()):null,version:member.version,reason}};
  status.textContent=display(member)+': '+(tier?tiers[tier]+' до '+dateText(pending.body.expiresAt):'снять доступ')+'.';
  options();save.focus();return;
 }
 const t=generation;busy=true;options();status.textContent='Сохраняю тариф…';
 try{
  const sent=pending.body,data=await api('assign',sent,pending.key);
  if(!still(t))return;
  if(data?.tier!==sent.tier||data?.version!==sent.version+1||data?.expiresAt!==null&&!validDate(data.expiresAt))throw Error('Unexpected response');
  const current=await api('find',{mode:'profile',id:sent.id});
  if(!still(t))return;
  if(!validMember(current)||current.id!==sent.id||current.version<data.version)throw Error('Unexpected response');
  rows=rows.map(x=>x.id===current.id?current:x);
  returnToList();render();find.elements.query.focus();
  status.textContent=current.version!==data.version?'Изменение сохранено. Показан более новый тариф.':sent.tier?'Тариф сохранён.':'Доступ отозван.';
 }catch(error){
  if(!still(t))return;
  if(error.code==='CLUB_MEMBERSHIP_CHANGED'||error.code==='CLUB_MEMBER_NOT_FOUND'){
   const message=messages[error.code];returnToList();busy=false;await load(true);if(still(t)&&!retryPage)status.textContent=message;
  }else status.textContent=messages[error.code]||'Сервер не подтвердил результат. Повтори подтверждение с тем же запросом.';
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
 b.addEventListener('click',()=>{if(dialog.open||!window.foxieAccount?.isAdmin())return;reset();opener=b;dialog.showModal();$('[data-close]').focus();void load(true);});
 host.append(b);
}
new MutationObserver(sync).observe(root,{childList:true,subtree:true});
window.addEventListener('hashchange',sync);window.addEventListener('foxie:feed-account-change',sync);sync();
})();
