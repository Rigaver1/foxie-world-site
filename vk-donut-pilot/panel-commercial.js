(()=>{'use strict';
if(location.origin!=='https://miafan.ru'||window.top!==window)return;
const account=window.foxieAccount;
if(!account?.vkDonutPilotRequest)return;
const storageKey='foxie.vk-pilot.return.v1';
const community='https://vk.ru/miaemi';
const offerIds=Object.freeze({BASIC:4151,PREMIUM:4152,VIP:4127});
const uiKey='foxie.vk-donut.ui.v1';
let source='club', mode='check', tier=null, returnToProfile=false;
let returnHash='#profile-settings';
const foxMark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 4.5l8 6.1c3-1.6 7-1.6 10 0l8-6.1-1.8 13.2c-.4 3.9-3.1 7.6-8.8 10.1a5.9 5.9 0 0 1-4.8 0c-5.7-2.5-8.4-6.2-8.8-10.1z"/><path fill="#10251d" d="M7.4 10.1l4.8 3.3-3.8 2.4zm17.2 0l-4.8 3.3 3.8 2.4z"/><path d="M11 20l3.3 3.3L21 16.8" fill="none" stroke="#10251d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let successNotice,timer;
function hideBindingSuccess(){clearTimeout(timer);successNotice?.remove();successNotice=null;}
function showBindingSuccess(message='VK ID подключён'){
 hideBindingSuccess();
 successNotice=document.createElement('div');
 successNotice.id='foxie-vk-binding-success';
 successNotice.setAttribute('role','status');
 document.body.append(successNotice);
 // Populate after mounting so assistive technology announces the confirmation.
 requestAnimationFrame(()=>{if(successNotice?.isConnected){successNotice.innerHTML=foxMark+'<strong></strong>';successNotice.lastElementChild.textContent=message;}});
 timer=setTimeout(hideBindingSuccess,4300);
}
function offerUrl(plan){
 const u=new URL(community);u.searchParams.set('w','donut_payment-240755451');u.searchParams.set('levelId',String(offerIds[plan]));return u.href;
}
const labels={
 vk_cancelled:'Подтверждение в VK отменено. Можно попробовать ещё раз.',
 vk_binding_required:'Сначала подключи VK ID к аккаунту FOXIE.',
 vk_check_unavailable:'VK Донат не ответил. Попробуй проверить ещё раз.',
 active:'ВК подтвердил действующую подписку, но не вернул точный уровень. Доступ пока не изменён.',
 not_subscribed:'Действующая подписка на наше сообщество не найдена.',
 unconfirmed:'ВК не подтвердил подписку этим способом. Это не значит, что её нет.',
 linked:'VK ID привязан к твоему аккаунту FOXIE. Теперь можно проверить подписку.',
 unlinked:'VK ID отвязан. Твой вход в FOXIE и доступы не изменились.',
 pilot_not_allowed:'Оформление и проверка доступа пока доступны участникам раннего подключения.',
 pilot_disabled:'Проверка сейчас недоступна.',
 binding_unavailable:'Сервис привязки сейчас недоступен. Попробуй позже.',
 invalid_state:'Сессия ВК истекла или изменилась. Начни заново в этой вкладке.',
 vk_id_unavailable:'ВК не принял авторизацию. Начни заново в этой вкладке.',
 vk_exchange_rejected:'ВК не подтвердил возврат. Начни заново в этой вкладке.',
 vk_identity_unconfirmed:'Не удалось подтвердить, какой VK ID вошёл.',
 vk_link_conflict:'Этот VK ID уже связан с другим аккаунтом FOXIE.',
 different_vk_account:'В ВК вошёл другой аккаунт. Выбери привязанный VK ID или сначала отвяжи его в FOXIE.',
 sign_in_required:'Войди в FOXIE и попробуй снова.',
 SESSION_REQUIRED:'Войди в FOXIE и попробуй снова.',
 PILOT_DISABLED:'Обнови страницу, чтобы подгрузить новую версию проверки.',
 TimeoutError:'Сервер не ответил вовремя. Попробуй ещё раз.',
 foxie_auth_unavailable:'Сервер входа временно недоступен. Попробуй ещё раз.'
};
let clubReturnResult=null;
let callback,savedUi,epoch=0,available=false,bound=false,eligible=false,confirmedSubscription=false;
const track=(name,plan)=>window.royaleTrack?.(name,plan);
addEventListener('foxie:feed-account-change',()=>{confirmedSubscription=false;if(!account.isSignedIn())hideBindingSuccess();});
try{callback=JSON.parse(sessionStorage.getItem(storageKey));sessionStorage.removeItem(storageKey);if(callback){savedUi=JSON.parse(sessionStorage.getItem(uiKey));sessionStorage.removeItem(uiKey);}}catch{}
const isOAuthReturn=Boolean(callback)||new URLSearchParams(location.search).get('vk-pilot')==='1';
const style=document.createElement('style'); style.textContent=`
#foxie-vk-panel{box-sizing:border-box;width:min(460px,calc(100% - 28px));max-height:calc(100dvh - 28px);overflow:auto;color:#f6e8ed;background:#18131d;border:1px solid #bd749352;border-radius:20px;padding:clamp(16px,5vw,25px);box-shadow:0 20px 70px #000b}
#foxie-vk-binding-success{position:fixed;z-index:2147483645;inset:50% auto auto 50%;transform:translate(-50%,-50%);pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:8px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);padding:16px 22px;background:#10251d;color:#a8f0c1;border:1px solid #65be8e99;border-radius:20px;box-shadow:0 12px 40px #000a;font:650 15px/1.4 system-ui;text-align:center;animation:foxie-vk-success-in .2s ease-out both}
#foxie-vk-binding-success:empty{visibility:hidden}
#foxie-vk-binding-success svg{width:42px;height:42px;flex:none}
@keyframes foxie-vk-success-in{from{opacity:0;transform:translate(-50%,-44%) scale(.96)}}
@media(prefers-reduced-motion:reduce){#foxie-vk-binding-success{animation:none}}
#foxie-vk-panel::backdrop{background:#09070bd1}
#foxie-vk-panel h2{color:#f9e8ef;margin:0 0 8px}#foxie-vk-panel p{line-height:1.55;color:#e3cfd9;margin:0 0 14px}
#foxie-vk-panel footer,#foxie-vk-entry .vk-actions{display:flex;flex-wrap:wrap;gap:8px}
#foxie-vk-panel button,#foxie-vk-panel a[data-pay],#foxie-vk-entry button,#foxie-vk-entry a,[data-vk-card-actions] button{font:600 14px/1.3 system-ui;min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-align:center;padding:8px 13px;border-radius:12px;border:1px solid #bb789b80!important;color:#ffe9f5!important;background:#342131!important;text-decoration:none!important;box-shadow:none!important;white-space:normal;cursor:pointer}
#foxie-vk-panel button[data-kind=primary],#foxie-vk-panel a[data-pay],[data-vk-card-actions] button[data-vk-connect],#foxie-vk-entry button{background:#75334f!important;color:#fff4f9!important}
#foxie-vk-panel button:hover:not(:disabled),#foxie-vk-entry :is(button,a):hover{background:#914564!important}
#foxie-vk-panel button:focus-visible,#foxie-vk-entry :is(button,a):focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
#foxie-vk-panel button:disabled{opacity:.55;cursor:wait}#foxie-vk-panel [hidden]{display:none!important}
#foxie-vk-entry{margin:0 0 16px;padding:clamp(12px,4vw,18px);border:1px solid #bd74934a;border-radius:16px;background:#1c1520;color:#f4dfeb}
#foxie-vk-entry strong{display:block;color:#ffdfed}#foxie-vk-entry p{margin:5px 0 10px;color:#dfc5d4;line-height:1.5}
[data-vk-card-actions]{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
[data-vk-card-actions] button:hover,#foxie-vk-panel a[data-pay]:hover{background:#914564!important}
[data-vk-card-actions] button:focus-visible,#foxie-vk-panel a[data-pay]:focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
#foxie-vk-panel a[data-pay]{align-self:flex-start;margin:0 0 14px}
.fox-club-detail-actions{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:16px}.fox-club-detail-actions .vk-existing-caption{margin:6px 0 0;font:550 13px/1.4 system-ui;color:#cbbcc8}.fox-club-detail-actions .vk-existing-caption[hidden]{display:none!important}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail]{font:600 14px/1.3 system-ui;min-height:44px;background:#342131!important;color:#ffe9f5!important;border:1px solid #bb789b80!important;border-radius:12px;padding:8px 13px;box-shadow:none!important;text-decoration:none}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail=purchase]{background:#75334f!important;color:#fff4f9!important}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail]:hover{background:#914564!important}
.fox-club-detail-actions button:focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
@media(max-width:440px){.fox-club-detail-actions button{flex:1 1 134px}}
[data-vk-detail][hidden],.fox-club-detail-actions[hidden]{display:none!important}
[data-vk-access],#foxie-vk-panel [data-vk-access-state]{margin:10px 0 0;font:550 14px/1.5 system-ui;color:#e3cfd9}
[data-vk-access-state=denied],[data-vk-access-state=error],#foxie-vk-panel [data-vk-access-state=denied],#foxie-vk-panel [data-vk-access-state=error]{color:#ffabab}
[data-vk-access-state=granted],#foxie-vk-panel [data-vk-access-state=granted]{color:#a8f0c1}
html body :is(#foxieRoyalSheet,#dialog) p.roy-club3-account-note[data-vk-access-state=owned]{display:flex;align-items:center;gap:10px;box-sizing:border-box;min-width:0;max-width:100%;margin-top:12px;padding:12px 14px;border:1px solid #38805b;border-radius:14px;background:#10291e!important;color:#b5f7ce!important;font-weight:700;overflow-wrap:anywhere}
html body :is(#foxieRoyalSheet,#dialog) p.roy-club3-account-note[data-vk-access-state=owned]>span{flex:0 0 24px;width:24px;height:24px;margin:0;background:#1f4633;color:#b5f7ce;border-color:#76cf9b}

[data-vk-access-state] > span{display:inline-grid;place-items:center;width:20px;height:20px;margin-right:3px;border:1px solid currentColor;border-radius:50%;font-weight:750}
#foxie-vk-panel pre{white-space:pre-wrap;overflow-wrap:anywhere}
`;document.head.append(style);
const dlg=document.createElement('dialog');dlg.id='foxie-vk-panel';
dlg.setAttribute('aria-labelledby','vk-pilot-title');
dlg.innerHTML='<h2 id="vk-pilot-title">VK Донат и FOXIE CLUB</h2><p>VK ID привязывается к текущему аккаунту FOXIE. Пароль FOXIE не меняется. Проверка не списывает деньги.</p><p data-pay-note hidden></p><a data-pay hidden target="_blank" rel="noopener noreferrer">Открыть оформление в VK ↗</a><p role="status" aria-live="polite"></p><details hidden><summary>Диагностика</summary><pre></pre></details><footer><button type="button" data-kind="primary" data-bind hidden>Привязать VK ID</button><button type="button" data-check>Проверить доступ</button><button type="button" data-unlink hidden>Отвязать VK ID</button><button type="button" data-close>Закрыть</button></footer>';
document.body.append(dlg);
const status=dlg.querySelector('[role=status]'),check=dlg.querySelector('[data-check]'),bind=dlg.querySelector('[data-bind]'),unlink=dlg.querySelector('[data-unlink]'),debug=dlg.querySelector('details'),pay=dlg.querySelector('[data-pay]'),note=dlg.querySelector('[data-pay-note]'),title=dlg.querySelector('h2');
function paint(){
 bind.hidden=!available||bound;unlink.hidden=!available||!bound;
 check.hidden=available&&!eligible;
 const payment=mode==='purchase'&&Boolean(tier);
 title.textContent=payment?'Подключить '+tier:source==='profile'?'VK ID в профиле':'VK Донат и FOXIE CLUB';
 note.hidden=!payment;
 note.textContent=!payment?'':confirmedSubscription?'Подписка уже подтверждена. Не оформляй её повторно.':!eligible?'Оформление через FOXIE пока открыто участникам раннего подключения.':!bound?'Сначала привяжи VK ID. В VK используй тот же аккаунт, чтобы мы смогли подтвердить подписку.':'Если подписка уже есть, сначала нажми «Проверить доступ». В ВК ты увидишь условия оплаты и продления. Оплата пока не открывает уровень на FOXIE автоматически.';
 pay.hidden=!(payment&&eligible&&bound&&!confirmedSubscription);
 if(pay.hidden)pay.removeAttribute('href');else pay.href=offerUrl(tier);
}
async function run(action,payload,initial='Связываемся с FOXIE…',quietReturn=false){
 const ticket=++epoch;
 check.disabled=bind.disabled=unlink.disabled=true;delete status.dataset.vkAccessState;debug.hidden=true;debug.querySelector('pre').textContent='';status.textContent=initial;
 try{
  const result=await account.vkDonutPilotRequest(action,payload);
  if((action==='finish'&&result?.result==='linked'&&result.bound===true)||
     (action==='unlink'&&result?.result==='unlinked'&&result.bound===false)){
   window.dispatchEvent(new Event('foxie:vk-link-changed'));
  }
  if(ticket!==epoch||(!quietReturn&&!dlg.open))return;
  if(action==='finish'&&result?.result==='linked'&&result.bound===true&&!result.error&&account.isSignedIn()){
   const url=new URL(location.href);
   url.searchParams.delete('vk-pilot');
   if(returnToProfile)url.hash=returnHash;
   returnToProfile=false;
   history.replaceState(history.state,'',url);
   if(source==='club'&&tier)restoreClubDetail(tier,null);
   if(source==='profile')window.dispatchEvent(new HashChangeEvent('hashchange'));
   if(dlg.open)dlg.close();
   showBindingSuccess();
   return;
  }
  if(action==='finish'&&quietReturn&&source==='profile'&&mode==='auto'){
   const url=new URL(location.href);url.searchParams.delete('vk-pilot');url.hash=returnHash;
   returnToProfile=false;
   history.replaceState(history.state,'',url);
   window.dispatchEvent(new HashChangeEvent('hashchange'));
   if(result?.autoState==='ready'){
    if(dlg.open)dlg.close();
    window.dispatchEvent(new Event('foxie:vk-link-changed'));
    if(result.permissionsChanged)window.dispatchEvent(new Event('foxie:feed-account-change'));
    showBindingSuccess('Автопроверка подписки включена');
   }else{
    if(!dlg.open)dlg.showModal();
    status.textContent=result?.result==='not_subscribed'?'Активной подписки нет. Автопроверка не включена.':'Не удалось включить автопроверку. Попробуй ещё раз.';
    window.dispatchEvent(new Event('foxie:vk-link-changed'));
   }
   return;
  }
  if(action==='finish'&&quietReturn&&source==='club' &&tier&&mode==='diagnostic'){
   if(result?.permissionsChanged===true)window.dispatchEvent(new Event('foxie:feed-account-change'));
   const url=new URL(location.href);url.searchParams.delete('vk-pilot');
   history.replaceState(history.state,'',url);
   restoreClubDetail(tier,result);
   return;
  }
  if(quietReturn&&!dlg.open)dlg.showModal();
  if(action==='start'&&typeof result.authorizeUrl==='string'){
   const url=new URL(result.authorizeUrl);
   if(url.origin==='https://id.vk.ru'&&url.pathname==='/authorize'){status.textContent='Открываем VK ID…';try{sessionStorage.setItem(uiKey,JSON.stringify({source,mode,tier,returnHash,at:Date.now()}));}catch{}location.assign(url);return;}
  }
  if(result.available===true)available=true;
  if(typeof result.purchaseAvailable==='boolean')eligible=result.purchaseAvailable;
  if(typeof result.bound==='boolean'){bound=result.bound;available=true;}
  if(result.result==='unlinked')eligible=false;
   const detected=result.knownTier;
  if(action==='finish'&&result.result==='active'){confirmedSubscription=true;track('club_subscription_verified',detected);}
  if(result.result==='unlinked'||result.result==='not_subscribed')confirmedSubscription=false;
  status.textContent=result.result==='active'&&Object.hasOwn(offerIds,detected)?('VK подтвердил подписку '+detected+'. Доступ FOXIE пока не изменён.'):action==='status'&&result.available?(bound?'VK ID привязан.':eligible?'VK ID ещё не привязан. Можно привязать его или проверить действующую подписку.':'VK ID ещё не привязан.'):labels[result.result||result.error]||'Проверку завершить не удалось. Попробуй ещё раз.';
 }catch(e){if(ticket===epoch&&quietReturn&&!dlg.open)dlg.showModal();if(ticket===epoch&&dlg.open)status.textContent=labels[e.name]||labels[e.message]||'Нет ответа от сервера. Попробуй ещё раз.';}
 finally{if(ticket===epoch){check.disabled=bind.disabled=unlink.disabled=false;paint();if(action==='unlink'&&!bound)void run('status');}}
}
let opener=null;
function open(from,area='club',intent='check',requestedTier=null,forced=false){
 if(!forced&&!account.isSignedIn()){account.openLogin(from);return;}
 opener=from;source=area==='profile'?'profile':'club';
 if(!forced&&source==='profile')returnHash=from?.closest('[data-foxie-profile-vk-overview]')?'#profile':'#profile-settings';
 mode=['purchase','bind','check','diagnostic','auto'].includes(intent)?intent:'check';
 tier=Object.hasOwn(offerIds,requestedTier)?requestedTier:null;
 available=bound=eligible=false;paint();
 const quietReturn=callback&&!callback.cancelled&&Date.now()-callback.at<120000;
 if(!quietReturn&&!dlg.open)dlg.showModal();
 if(callback?.cancelled){
  callback=null;
  if(source==='club'&&tier&&mode==='diagnostic'){
   const url=new URL(location.href);url.searchParams.delete('vk-pilot');history.replaceState(history.state,'',url);
   if(dlg.open)dlg.close();
   restoreClubDetail(tier,{result:'vk_cancelled'});
  }else void run('status');
  return;
 }
 if(callback&&Date.now()-callback.at<120000){const payload=callback;callback=null;void run('finish',payload,'Подтверждаем возврат из VK…',true);return;}
 callback=null;void run('status');
}
dlg.querySelector('[data-close]').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{
 epoch++;
 if(returnToProfile){returnToProfile=false;location.hash=returnHash;return;}
 if(opener?.isConnected)opener.focus();
});
pay.addEventListener('click',()=>{if(!pay.hidden&&pay.hasAttribute('href'))track('club_purchase_click',tier);});
check.onclick=()=>void verifyClubAccess(check,dlg,tier);
bind.onclick=()=>run('start',{purpose:'bind'},'Подготавливаем привязку VK ID…');
unlink.onclick=()=>{if(window.confirm('Отвязать VK ID от этого аккаунта FOXIE?'))void run('unlink');};
function startAuto(from){
 if(!account.isSignedIn())return;
 opener=from;source='profile';mode='auto';tier=null;returnHash='#profile-settings';available=bound=true;eligible=false;
 if(!dlg.open)dlg.showModal();
 paint();
 void run('start',{purpose:'auto_check'},'Открываем подтверждение в VK…');
}
Object.defineProperty(window,'foxieVkDonut' ,{value:Object.freeze({open:(from,area,mode,tier)=>open(from,area,mode,tier),startAuto}),writable:false});
const ranks=['','BASIC','PREMIUM','VIP'];
const waitingForCheck='Проверяем доступ…';
function clubCheckMessage(node,state,message){
 node.dataset.vkAccessState=state;
 node.replaceChildren();
 if(state==='denied'||state==='error'||state==='owned'){
  const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=state==='owned'?'✓':'!';
  node.append(icon,document.createTextNode(' '));
 }
 node.append(document.createTextNode(message));
}
async function verifyClubAccess(button,host,plan){
 if(button.disabled)return;
 if(!account.isSignedIn()){account.openLogin(button);return;}
 const isDialog=host===dlg;
 let feedback=isDialog?status:host.nextElementSibling;
 if(!isDialog&&!feedback?.matches('[data-vk-access]')){
  feedback=document.createElement('p');feedback.dataset.vkAccess='';feedback.setAttribute('role','status');host.after(feedback);
 }
 const usable=()=>button.isConnected&&button.getClientRects().length>0&&account.isSignedIn();
 button.disabled=true;
 clubCheckMessage(feedback,'loading',waitingForCheck);
 track('club_access_check',plan);
 try{
  const rank=await account.clubTier();
  if(!usable())return;
  if(![0,1,2,3].includes(rank))throw Error('Unconfirmed access');
  if(rank>0&&rank>=Math.max(1,ranks.indexOf(plan))){
   const label='Доступ открыт · '+ranks[rank];
   clubCheckMessage(feedback,'granted',label);
   if(isDialog)dlg.close();
   const sheet=button.closest('#foxieRoyalSheet');
   if(sheet?.open){
    const sheetState={...history.state};delete sheetState.fc2Sheet;
    history.replaceState(sheetState,'',location.href);
    sheet.querySelector('[data-fc2=close]')?.click();
   }else if(button.closest('#dialog')&&typeof window.closeModal==='function')window.closeModal();
   if(window.fm2Gallery?.openClubWorks)window.fm2Gallery.openClubWorks();else location.hash='gallery';
   showBindingSuccess(label);
   return;
  }
  if(rank>0){
   clubCheckMessage(feedback,'denied','У тебя открыт '+ranks[rank]+'. Для этих материалов нужен '+plan+'.');
   return;
  }
  const link=await account.vkDonutPilotRequest('status');
  if(!usable())return;
  if(link?.available!==true||typeof link.bound!=='boolean'||link.error)throw Error('Unconfirmed binding');
  if(!link.bound){
   clubCheckMessage(feedback,'denied','Сначала привяжи VK ID к аккаунту FOXIE.');
   if(!isDialog){open(button,'club','bind',plan);return;}
   available=true;bound=false;paint();return;
  }
  clubCheckMessage(feedback,'denied','Доступ пока не открыт. Если ты уже оформил подписку, не оплачивай её повторно.');
 }catch{
  if(usable())clubCheckMessage(feedback,'error','Не удалось проверить доступ. Попробуй ещё раз.');
 }finally{button.disabled=false;}
}
const checkoutReturnKey='foxie.vk-checkout-return.v1';
function pendingCheckout(){
 try{
  const memo=JSON.parse(sessionStorage.getItem(checkoutReturnKey));
  if(Object.hasOwn(offerIds,memo?.plan)&&Number.isSafeInteger(memo.at)&&Date.now()>=memo.at&&Date.now()-memo.at<45*60000)return memo;
 }catch{}
 return null;
}
function clearCheckout(plan){
 if(pendingCheckout()?.plan===plan){try{sessionStorage.removeItem(checkoutReturnKey);}catch{}}
}
function startPurchase(button,host,plan){
 if(button.disabled||confirmedSubscription||!account.isSignedIn())return;
 // Visiting the VK checkout is not proof of purchase.
 try{sessionStorage.setItem(checkoutReturnKey,JSON.stringify({plan,at:Date.now()}));}catch{}
 button.hidden=true;stateOf(host).caption.hidden=true;
 stateOf(host).feedback.textContent='Когда оформится подписка, вернись сюда и нажми «Проверить доступ».';
 track('club_purchase_click',plan);
 location.assign(offerUrl(plan));
}
const planControls=new WeakMap();
const detailSelector='[data-fox-club-detail]';
function stateOf(host){
 let state=planControls.get(host);
 if(!state){
  const feedback=host.nextElementSibling;
  const caption=document.createElement('p');
  caption.textContent='Уже есть подписка VK Донат?';caption.className='vk-existing-caption';caption.hidden=true;
  const verify=host.querySelector('button:not([data-vk-detail=purchase])');
  const autoNotice=document.createElement('p');
  autoNotice.className='vk-existing-caption';
  autoNotice.textContent='При проверке FOXIE подключит автоматическую сверку подписки с VK, если ты её не отключил. Управлять ей можно в настройках профиля.';
  autoNotice.hidden=true;
  if(verify)verify.before(caption,autoNotice);
  state={busy:false,loaded:false,feedback,caption,autoNotice};
  planControls.set(host,state);
 }
 return state;
}
function showControl(host,name,label){
 const button=host.querySelector('button[data-vk-detail]:not([data-vk-detail=purchase])');
 if(button){button.dataset.vkDetail=name;button.textContent=label;button.disabled=name==='loading';}
}
async function prepareDetail(host){
 if(!host?.isConnected)return;
 const state=stateOf(host),plan=host.dataset.foxClubDetail;
 const ticket=(state.ticket||0)+1;state.ticket=ticket;
 const purchase=host.querySelector('[data-vk-detail=purchase]');
 const verify=host.querySelector('button:not([data-vk-detail=purchase])');
 const grantedState=(rank)=>{
  purchase.hidden=true;state.caption.hidden=true;state.autoNotice.hidden=true;if(verify)verify.hidden=true;
  host.hidden=true;
  clubCheckMessage(state.feedback,'owned','Доступ открыт · '+ranks[rank]);
 };
 purchase.textContent='Подключить';
 purchase.hidden=true;state.caption.hidden=true;state.autoNotice.hidden=true;host.hidden=false;
 if(verify)verify.hidden=false;
 if(!account.isSignedIn()){
  state.loaded=false;
  showControl(host,'login','Войти в FOXIE');
  return;
 }
 state.loaded=true;
 let returnOutput;
 if(clubReturnResult?.plan===plan){returnOutput=clubReturnResult;clubReturnResult=null;}
 const target=ranks.indexOf(plan);
 if(returnOutput?.output?.effectiveTier>=target&&target>0&&returnOutput.output.effectiveTier<=3){
  if(returnOutput.output.result==='active'){confirmedSubscription=true;clearCheckout(plan);track('club_subscription_verified',returnOutput.output.knownTier);}
  grantedState(returnOutput.output.effectiveTier);return;
 }
 if(!returnOutput?.output||!Number.isInteger(returnOutput.output.effectiveTier)){
  if(verify)verify.hidden=true;
  if(!state.feedback.dataset.vkAccessState)clubCheckMessage(state.feedback,'loading','Уточняем доступ…');
  let rank;
  try{rank=await account.clubTier();}catch{}
  if(state.ticket!==ticket||!host.isConnected||!account.isSignedIn())return;
  if(Number.isInteger(rank)&&target>0&&rank>=target&&rank<=3){grantedState(rank);return;}
  if(state.feedback.dataset.vkAccessState==='loading'||state.feedback.dataset.vkAccessState==='granted'||state.feedback.dataset.vkAccessState==='owned'){delete state.feedback.dataset.vkAccessState;state.feedback.textContent='';}
  if(verify)verify.hidden=false;
 }
 const pending=pendingCheckout()?.plan===plan;
 purchase.hidden=Boolean(pending||confirmedSubscription);state.caption.hidden=purchase.hidden;
 showControl(host,'verify','Проверить доступ');
 state.autoNotice.hidden=false;
 if(returnOutput){
   const output=returnOutput.output;
   if(output){
    if(output.result==='active'){confirmedSubscription=true;clearCheckout(plan);}
    if(output.result==='not_subscribed'){confirmedSubscription=false;clearCheckout(plan);}
    const known=Object.hasOwn(offerIds,output.knownTier)?output.knownTier:null;
    const effective=Number.isInteger(output.effectiveTier)?ranks[output.effectiveTier]:null;
    const requested=ranks.indexOf(plan);
    const granted=!!effective&&output.effectiveTier>=requested;
    const resultText=granted?'Доступ открыт · '+effective:
     effective?'У тебя открыт '+effective+'. Для этого уровня нужен '+plan+'.':
     output.grantError?'Подписка подтверждена, но доступ пока не сохранился. Попробуй ещё раз.':
     output.result==='active'&&output.vkTier===0?'Подписка активна, но её сумма вне диапазонов. Доступ можно уточнить у поддержки.':
     known&&output.result==='active'?'VK подтвердил подписку '+known+'. Доступ FOXIE пока не изменён.':
     labels[output.result||output.error]||'Проверку завершить не удалось. Попробуй ещё раз.';
    clubCheckMessage(state.feedback,granted?'granted':output.grantError?'error':output.result==='not_subscribed'||effective?'denied':output.result==='active'?'granted':'error',resultText);
    if(output.result==='active')track('club_subscription_verified',known);
    purchase.hidden=!(output.result==='not_subscribed'&&!effective);state.caption.hidden=purchase.hidden;
   }else if(!state.feedback.dataset.vkAccessState)state.feedback.textContent='Если ты уже оформил подписку в VK, нажми «Проверить доступ».';
 }else if(!state.feedback.dataset.vkAccessState){
   state.feedback.textContent=pending?'Если ты уже оформил подписку в VK, нажми «Проверить доступ».':'';
 }
}
function restoreClubDetail(plan,output){
 clubReturnResult={plan,output};
 let tries=0;
 const attempt=()=>{
  const existing=[...document.querySelectorAll(detailSelector)].find(x=>x.dataset.foxClubDetail===plan&&x.getClientRects().length);
  if(existing){prepareDetail(existing);return;}
  const trigger=[...document.querySelectorAll('[data-fc2=pick]')].find(x=>x.dataset.key===plan&&x.getClientRects().length);
  if(trigger){trigger.click();return;}
  if(++tries<26)setTimeout(attempt,75);
  else if(typeof window.foxClubOpenCheckout==='function')window.foxClubOpenCheckout(plan);
 };
 setTimeout(attempt,0);
}
const detailsObserver=new MutationObserver(records=>{
 for(const record of records)for(const node of record.addedNodes)if(node.nodeType===1){
  if(node.matches(detailSelector))void prepareDetail(node);
  for(const host of node.querySelectorAll(detailSelector))void prepareDetail(host);
 }
});
detailsObserver.observe(document.body,{childList:true,subtree:true});
document.querySelectorAll(detailSelector).forEach(host=>void prepareDetail(host));
addEventListener('foxie:feed-account-change',()=>document.querySelectorAll(detailSelector).forEach(host=>{if(!account.isSignedIn()||!stateOf(host).loaded)prepareDetail(host);}));
let checkoutRestored=false;
function restorePurchaseReturn(){
 const memo=pendingCheckout();
 if(checkoutRestored||!memo||location.hash!=='#club'||!account.isSignedIn()||isOAuthReturn)return;
 checkoutRestored=true;
 restoreClubDetail(memo.plan,null);
}
addEventListener('pageshow',()=>{checkoutRestored=false;restorePurchaseReturn();});
addEventListener('foxie:feed-account-change',restorePurchaseReturn);
document.addEventListener('click',async event=>{
 const button=event.target.closest('button[data-vk-detail]');
 const host=button?.closest(detailSelector),plan=host?.dataset.foxClubDetail;
 if(!host||!Object.hasOwn(offerIds,plan))return;
 const intent=button.dataset.vkDetail;
 if(intent==='login'){account.openLogin(button);return;}
 const state=stateOf(host);
 if(intent==='purchase'){if(!button.hidden)startPurchase(button,host,plan);return;}
 if(intent!=='verify'||state.busy||!state.loaded||!account.isSignedIn())return;
 state.busy=true;button.disabled=true;
 try{
  track('club_access_check',plan);
  clubCheckMessage(state.feedback,'loading','Готовим проверку…');
  const link=await account.vkDonutPilotRequest('status');
  if(!host.isConnected||!account.isSignedIn())return;
  if(link?.available!==true||typeof link.bound!=='boolean'||link.error)throw Error('Binding unavailable');
  if(!link.bound)clubCheckMessage(state.feedback,'loading','Сначала подтверждаем VK ID, затем проверяем подписку.');
  const result=await account.vkDonutPilotRequest('start',{purpose:link.bound?'auto_club':'auto_bind_check'});
  if(!host.isConnected||!account.isSignedIn())return;
  if(!result?.authorizeUrl){clubCheckMessage(state.feedback,'error',labels[result?.error]||'Не удалось открыть VK. Попробуй ещё раз.');return;}
  const url=new URL(result.authorizeUrl);
  if(url.origin!=='https://id.vk.ru'||url.pathname!=='/authorize')throw Error('Invalid VK URL');
  sessionStorage.setItem(uiKey,JSON.stringify({source:'club',mode:'diagnostic',tier:plan,at:Date.now()}));
  location.assign(url);
 }catch{clubCheckMessage(state.feedback,'error','Не удалось начать проверку. Попробуй ещё раз.');}
 finally{state.busy=false;button.disabled=false;}
});
if(callback||new URLSearchParams(location.search).get('vk-pilot')==='1'){
 if(savedUi&&Date.now()-savedUi.at<600000){
  returnToProfile=savedUi.source==='profile';
  returnHash=savedUi.returnHash==='#profile'?'#profile':'#profile-settings';
  open(null,savedUi.source,savedUi.mode,savedUi.tier,true);
 }else open(null,'club','check',null,true);
}
})();
/* VK ID in the server-backed profile settings (desktop and mobile). */
;(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||window.top!==window)return;
 const app=document.getElementById('app');
 if(!app)return;
 const mark='data-foxie-profile-vk';
 const overviewMark='data-foxie-profile-vk-overview';
 const make=(tag,label)=>{const node=document.createElement(tag);node.textContent=label;return node;};
 let scheduled=false;
 function mountOverview(profile, signedIn){
  const mobile=profile?.querySelector('.fx5-profile-shell > .fx5-profile-head');
  const desktop=profile?.querySelector('.pw-identity-text');
  const host=location.hash==='#profile'&&profile?.dataset.pwPane==='overview'&&signedIn&&(mobile||desktop);
  const old=app.querySelector('['+overviewMark+']');
  if(!host){old?.remove();return;}
  if(mobile?old?.previousElementSibling===host:old?.parentNode===host)return;
  old?.remove();
  const slot=make('div','');
  slot.setAttribute(overviewMark,'');
  const status=make('span','');status.setAttribute('role','status');
  slot.append(status);
  if(mobile)host.after(slot);else host.append(slot);
  function paintOverview(state){
   slot.dataset.vkBinding=state;
   slot.querySelector('button')?.remove();
   status.textContent=state==='checking'?'Проверяем VK ID…':state==='bound'?'✓ VK ID подключён':state==='error'?'Не удалось проверить VK ID.':'';
   if(state!=='unbound'&&state!=='error')return;
   const button=make('button',state==='unbound'?'Привязать VK ID':'Повторить проверку');button.type='button';
   if(state==='unbound'){
    button.setAttribute('aria-haspopup','dialog');
    button.onclick=()=>window.foxieVkDonut.open(button,'profile','bind');
   }else button.onclick=readStatus;
   slot.append(button);
  }
  async function readStatus(){
   paintOverview('checking');
   try{
    const result=await window.foxieAccount.vkDonutPilotRequest('status');
    if(!slot.isConnected||!window.foxieAccount.isSignedIn())return;
    if(result?.available!==true||typeof result.bound!=='boolean'||result.error)throw new Error('Unconfirmed binding status');
    paintOverview(result.bound?'bound':'unbound');
   }catch{if(slot.isConnected&&window.foxieAccount.isSignedIn())paintOverview('error');}
  }
  void readStatus();
 }
 function mount(){
  const profile=app.querySelector('.pw-profile');
  const content=profile?.querySelector('#fox-profile-content,#fp-body');
  const host=content?.querySelector(':scope > [data-profile-inline-settings]');
  const settings=location.hash==='#profile-settings'||(location.hash==='#profile'&&profile?.dataset.pwPane==='settings');
  const signedIn=window.foxieAccount?.isSignedIn()&&typeof window.foxieVkDonut?.open==='function';
  mountOverview(profile,signedIn);
  const ready=settings&&host&&signedIn;
  const existing=app.querySelector('['+mark+']');
  if(!ready){existing?.remove();return;}
  if(existing?.previousElementSibling===host)return;
  existing?.remove();
  const section=make('section','');
  section.className=content.id==='fp-body'?'fp-panel':'bodybox panel';
  section.setAttribute(mark,'');
  section.setAttribute('aria-labelledby','foxie-profile-vk-title');
  const title=make('h2','VK ID');title.id='foxie-profile-vk-title';
  const status=make('p','');status.dataset.vkProfileStatus='';status.setAttribute('role','status');
  const controls=make('div','');
  section.append(title,status,controls);
  host.after(section);
  function show(state,autoState){
   section.dataset.vkBinding=state;
   controls.replaceChildren();
   if(state==='checking'){status.textContent='Проверяем привязку…';return;}
   if(state==='bound'){
    const mark=make('span','✓');mark.setAttribute('aria-hidden','true');
    status.replaceChildren(mark,document.createTextNode(' VK ID привязан'));
    if(!autoState)return;
    const autoTitle=make('h3','Автопроверка подписки');
    const on=autoState==='ready'||autoState==='retry';
    const note=make('p',autoState==='needs_vk'?'VK просит подтвердить вход заново. Доступ до конца оплаченного срока сохраняется.':
      on?'FOXIE сверяет продление с VK без твоего участия.':'Разреши FOXIE автоматически проверять твою подписку VK Донат. Зашифрованный ключ хранится на сервере до отключения автопроверки.');
    const action=make('button',on?'Выключить автопроверку':autoState==='needs_vk'?'Подтвердить VK заново':'Разрешить автопроверку');
    action.type='button';
    action.onclick=async()=>{
      if(!on){window.foxieVkDonut.startAuto(action);return;}
      action.disabled=true;
      try{
       const r=await window.foxieAccount.vkDonutPilotRequest('start',{purpose:'auto_off'});
       if(r?.autoState!=='off')throw Error('off_failed');
       show('bound','off');
      }catch{note.textContent='Не удалось выключить автопроверку. Попробуй ещё раз.';action.disabled=false;}
    };
    controls.append(autoTitle,note,action);return;
   }
   status.textContent=state==='unbound'?'Привяжи VK к своему аккаунту FOXIE, чтобы проверять доступ по подписке VK Донат.':'Не удалось проверить привязку VK ID.';
   const button=make('button',state==='unbound'?'Привязать VK ID':'Повторить проверку');button.type='button';
   if(state==='unbound'){
    button.setAttribute('aria-haspopup','dialog');
    button.addEventListener('click',()=>window.foxieVkDonut.open(button,'profile','bind'));
   }else button.addEventListener('click',checkStatus);
   controls.append(button);
  }
  async function checkStatus(){
   show('checking');
   try{
    const result=await window.foxieAccount.vkDonutPilotRequest('status');
    if(!section.isConnected||!window.foxieAccount.isSignedIn())return;
    if(result?.available!==true||typeof result.bound!=='boolean'||result.error)throw new Error('Unconfirmed binding status');
    show(result.bound?'bound':'unbound',result.autoState);
   }catch{if(section.isConnected&&window.foxieAccount.isSignedIn())show('error');}
  }
  void checkStatus();
 }
 const css=make('style',`
 #app [data-foxie-profile-vk]{box-sizing:border-box;min-width:0;margin-block:12px 0;padding:16px;border:1px solid #bd74934a;border-radius:16px;background:#1c1520;color:#f4dfeb}
 #app [data-foxie-profile-vk] h2{color:#ffdfed;margin:0 0 6px}
 #app [data-foxie-profile-vk] p{overflow-wrap:anywhere;line-height:1.55;color:#dfc5d4;margin:0 0 12px}
 #app [data-foxie-profile-vk][data-vk-binding=bound] [data-vk-profile-status]{display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:650;color:#a6e8bb}
 #app [data-foxie-profile-vk] h3{margin:14px 0 6px;font-size:1rem;color:#ffdfed}
 #app [data-foxie-profile-vk][data-vk-binding=bound] [data-vk-profile-status] span{font-size:1.15em}
 #app [data-foxie-profile-vk-overview]{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0;margin-top:8px;font:550 13px/1.4 system-ui;color:#d9cbd5}
 #app .fx5-profile-head+[data-foxie-profile-vk-overview]{margin:0 0 4px}
 #app [data-foxie-profile-vk-overview] [role=status]:empty{display:none}
 #app [data-foxie-profile-vk-overview][data-vk-binding=bound] [role=status]{display:inline-flex;align-items:center;box-sizing:border-box;max-width:100%;padding:5px 10px;border:1px solid #62c78b66;border-radius:999px;background:#112c21;color:#adf2c8;font-weight:650}
 #app :is([data-foxie-profile-vk],[data-foxie-profile-vk-overview]) button{font:600 14px/1.3 system-ui;min-height:44px;max-width:100%;padding:8px 13px;border:1px solid #bb789b80!important;border-radius:12px;background:#75334f!important;color:#fff4f9!important;box-shadow:none!important;white-space:normal;cursor:pointer}
 #app :is([data-foxie-profile-vk],[data-foxie-profile-vk-overview]) button:hover{background:#914564!important}
 #app :is([data-foxie-profile-vk],[data-foxie-profile-vk-overview]) button:focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
 `);
 document.head.append(css);
 function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount();});}
 new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 window.addEventListener('hashchange',queue);
 function recheck(){app.querySelector('['+mark+']')?.remove();app.querySelector('['+overviewMark+']')?.remove();queue();}
 window.addEventListener('foxie:feed-account-change',recheck);
 window.addEventListener('foxie:vk-link-changed',recheck);
 window.addEventListener('pageshow',event=>{if(event.persisted)recheck();});
 mount();
})();

