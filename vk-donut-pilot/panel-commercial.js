(()=>{'use strict';
if(location.origin!=='https://miafan.ru'||window.top!==window)return;
const account=window.foxieAccount;
if(!account?.vkDonutPilotRequest)return;
const storageKey='foxie.vk-pilot.return.v1';
const community='https://vk.ru/miaemi';
const offerIds=Object.freeze({BASIC:4151,PREMIUM:4152,VIP:4127});
const uiKey='foxie.vk-donut.ui.v1';
let source='club', mode='check', tier=null, returnToProfile=false;
function offerUrl(plan){
 const u=new URL(community);u.searchParams.set('w','donut_payment-240755451');u.searchParams.set('levelId',String(offerIds[plan]));return u.href;
}
const labels={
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
let callback,savedUi,epoch=0,available=false,bound=false,eligible=false,confirmedSubscription=false;
const track=(name,plan)=>window.royaleTrack?.(name,plan);
let automaticCheck=false;
addEventListener('foxie:feed-account-change',()=>{confirmedSubscription=false;});
try{callback=JSON.parse(sessionStorage.getItem(storageKey));sessionStorage.removeItem(storageKey);if(callback){savedUi=JSON.parse(sessionStorage.getItem(uiKey));sessionStorage.removeItem(uiKey);}}catch{}
const style=document.createElement('style'); style.textContent=`
#foxie-vk-panel{box-sizing:border-box;width:min(460px,calc(100% - 28px));max-height:calc(100dvh - 28px);overflow:auto;color:#f6e8ed;background:#18131d;border:1px solid #bd749352;border-radius:20px;padding:clamp(16px,5vw,25px);box-shadow:0 20px 70px #000b}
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
.fox-club-detail-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail]{font:600 14px/1.3 system-ui;min-height:44px;background:#342131!important;color:#ffe9f5!important;border:1px solid #bb789b80!important;border-radius:12px;padding:8px 13px;box-shadow:none!important;text-decoration:none}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail=purchase]{background:#75334f!important;color:#fff4f9!important}
html body :is(#foxieRoyalSheet#foxieRoyalSheet,#dialog#dialog) .fox-club-detail-actions button[data-vk-detail]:hover{background:#914564!important}
.fox-club-detail-actions button:focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
@media(max-width:440px){.fox-club-detail-actions button{flex:1 1 134px}}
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
async function run(action,payload,initial='Связываемся с FOXIE…'){
 const ticket=++epoch;
 check.disabled=bind.disabled=unlink.disabled=true;debug.hidden=true;debug.querySelector('pre').textContent='';status.textContent=initial;
 try{
  const result=await account.vkDonutPilotRequest(action,payload);
  if((action==='finish'&&result?.result==='linked'&&result.bound===true)||
     (action==='unlink'&&result?.result==='unlinked'&&result.bound===false)){
   window.dispatchEvent(new Event('foxie:vk-link-changed'));
  }
  if(ticket!==epoch||!dlg.open)return;
  if(action==='start'&&typeof result.authorizeUrl==='string'){
   const url=new URL(result.authorizeUrl);
   if(url.origin==='https://id.vk.ru'&&url.pathname==='/authorize'){if(payload?.purpose==='check')track('club_access_check',tier);status.textContent='Открываем VK ID…';try{sessionStorage.setItem(uiKey,JSON.stringify({source,mode,tier,at:Date.now()}));}catch{}location.assign(url);return;}
  }
  if(result.available===true)available=true;
  if(typeof result.purchaseAvailable==='boolean')eligible=result.purchaseAvailable;
  if(typeof result.bound==='boolean'){bound=result.bound;available=true;}
  if(result.result==='unlinked')eligible=false;
  if(action==='status'&&automaticCheck){
   automaticCheck=false;
   if(result.error||result.result||result.available!==true||typeof result.bound!=='boolean') {
    status.textContent=labels[result.error||result.result]||'Не удалось проверить привязку VK ID. Попробуй ещё раз.';
    return;
   }
   if(!bound){
    mode='bind';
    void run('start',{purpose:'bind'},'Открываем окно привязки VK ID…');
   }else if(eligible){
    void run('start',{purpose:'check'},'Открываем VK ID для проверки подписки…');
   }else status.textContent=labels.pilot_not_allowed;
   return;
  }
  const detected=result.knownTier;
  if(action==='finish'&&result.result==='active'){confirmedSubscription=true;track('club_subscription_verified',detected);}
  if(result.result==='unlinked'||result.result==='not_subscribed')confirmedSubscription=false;
  status.textContent=result.result==='active'&&Object.hasOwn(offerIds,detected)?('VK подтвердил подписку '+detected+'. Доступ FOXIE пока не изменён.'):action==='status'&&result.available?(bound?'VK ID привязан.':eligible?'VK ID ещё не привязан. Можно привязать его или проверить действующую подписку.':'VK ID ещё не привязан.'):labels[result.result||result.error]||'Проверку завершить не удалось. Попробуй ещё раз.';
 }catch(e){if(ticket===epoch&&dlg.open)status.textContent=labels[e.name]||labels[e.message]||'Нет ответа от сервера. Попробуй ещё раз.';}
 finally{if(ticket===epoch){check.disabled=bind.disabled=unlink.disabled=false;paint();if(action==='unlink'&&!bound)void run('status');}}
}
let opener=null;
function open(from,area='club',intent='check',requestedTier=null,forced=false){
 if(!forced&&!account.isSignedIn()){account.openLogin(from);return;}
 opener=from;source=area==='profile'?'profile':'club';
 automaticCheck=!forced&&source==='club'&&intent==='check';
 mode=['purchase','bind','check'].includes(intent)?intent:'check';
 tier=Object.hasOwn(offerIds,requestedTier)?requestedTier:null;
 available=bound=eligible=false;paint();
 if(!dlg.open)dlg.showModal();
 if(callback?.cancelled){callback=null;void run('status');return;}
 if(callback&&Date.now()-callback.at<120000){const payload=callback;callback=null;void run('finish',payload,'Подтверждаем возврат из VK…');return;}
 callback=null;void run('status');
}
dlg.querySelector('[data-close]').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{
 epoch++;automaticCheck=false;
 if(returnToProfile){returnToProfile=false;location.hash='profile-settings';return;}
 if(opener?.isConnected)opener.focus();
});
pay.addEventListener('click',()=>{if(!pay.hidden&&pay.hasAttribute('href'))track('club_purchase_click',tier);});
check.onclick=()=>{automaticCheck=true;void run('status');};
bind.onclick=()=>run('start',{purpose:'bind'},'Подготавливаем привязку VK ID…');
unlink.onclick=()=>{if(window.confirm('Отвязать VK ID от этого аккаунта FOXIE?'))void run('unlink');};
Object.defineProperty(window,'foxieVkDonut',{value:Object.freeze({open:(from,area,mode,tier)=>open(from,area,mode,tier)}),writable:false});
async function startPurchase(button,host,plan){
 if(button.disabled)return;
 if(!account.isSignedIn()){account.openLogin(button);return;}
 let note=host.querySelector('[data-vk-purchase-status]');
 if(!note){note=document.createElement('p');note.dataset.vkPurchaseStatus='';note.setAttribute('role','status');host.after(note);}
 button.disabled=true;note.textContent='Открываем оформление…';
 try{
  const result=await account.vkDonutPilotRequest('status');
  if(!button.isConnected||!button.getClientRects().length||!account.isSignedIn())return;
  if(result.purchaseAvailable!==true){note.textContent=labels[result.error||result.result]||(result.purchaseAvailable===false?labels.pilot_not_allowed:'Не удалось открыть оформление. Попробуй ещё раз.');return;}
  if(confirmedSubscription){note.textContent='Подписка уже подтверждена. Не оформляй её повторно.';return;}
  track('club_purchase_click',plan);
  location.assign(offerUrl(plan));
 }catch(e){note.textContent=labels[e.name]||labels[e.message]||'Не удалось открыть оформление. Попробуй ещё раз.';}
 finally{button.disabled=false;}
}
addEventListener('pageshow',()=>{document.querySelectorAll('[data-vk-purchase-status]').forEach(n=>{if(n.textContent==='Открываем оформление…')n.textContent='';});});
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-vk-detail]');
 const host=button?.closest('[data-fox-club-detail]');
 if(!host||!Object.hasOwn(offerIds,host.dataset.foxClubDetail))return;
 const intent=button.dataset.vkDetail;
 if(intent==='check'){open(button,'club',intent,host.dataset.foxClubDetail);return;}
 if(intent==='purchase')void startPurchase(button,host,host.dataset.foxClubDetail);
});
if(callback||new URLSearchParams(location.search).get('vk-pilot')==='1'){
 if(savedUi&&Date.now()-savedUi.at<600000){
  returnToProfile=savedUi.source==='profile';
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
 const make=(tag,label)=>{const node=document.createElement(tag);node.textContent=label;return node;};
 let scheduled=false;
 function mount(){
  const profile=app.querySelector('.pw-profile');
  const content=profile?.querySelector('#fox-profile-content,#fp-body');
  const host=content?.querySelector(':scope > [data-profile-inline-settings]');
  const settings=location.hash==='#profile-settings'||(location.hash==='#profile'&&profile?.dataset.pwPane==='settings');
  const ready=settings&&host&&window.foxieAccount?.isSignedIn()&&typeof window.foxieVkDonut?.open==='function';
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
  function show(state){
   section.dataset.vkBinding=state;
   controls.replaceChildren();
   if(state==='checking'){status.textContent='Проверяем привязку…';return;}
   if(state==='bound'){
    const mark=make('span','✓');mark.setAttribute('aria-hidden','true');
    status.replaceChildren(mark,document.createTextNode(' VK ID привязан'));return;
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
    show(result.bound?'bound':'unbound');
   }catch{if(section.isConnected&&window.foxieAccount.isSignedIn())show('error');}
  }
  void checkStatus();
 }
 const css=make('style',`
 #app [data-foxie-profile-vk]{box-sizing:border-box;min-width:0;margin-block:12px 0;padding:16px;border:1px solid #bd74934a;border-radius:16px;background:#1c1520;color:#f4dfeb}
 #app [data-foxie-profile-vk] h2{color:#ffdfed;margin:0 0 6px}
 #app [data-foxie-profile-vk] p{overflow-wrap:anywhere;line-height:1.55;color:#dfc5d4;margin:0 0 12px}
 #app [data-foxie-profile-vk][data-vk-binding=bound] [data-vk-profile-status]{display:inline-flex;align-items:center;gap:6px;margin:0;font-weight:650;color:#a6e8bb}
 #app [data-foxie-profile-vk][data-vk-binding=bound] [data-vk-profile-status] span{font-size:1.15em}
 #app [data-foxie-profile-vk] button{font:600 14px/1.3 system-ui;min-height:44px;max-width:100%;padding:8px 13px;border:1px solid #bb789b80!important;border-radius:12px;background:#75334f!important;color:#fff4f9!important;box-shadow:none!important;white-space:normal;cursor:pointer}
 #app [data-foxie-profile-vk] button:hover{background:#914564!important}
 #app [data-foxie-profile-vk] button:focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
 `);
 document.head.append(css);
 function queue(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount();});}
 new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 window.addEventListener('hashchange',queue);
 function recheck(){app.querySelector('['+mark+']')?.remove();queue();}
 window.addEventListener('foxie:feed-account-change',recheck);
 window.addEventListener('foxie:vk-link-changed',recheck);
 window.addEventListener('pageshow',event=>{if(event.persisted)recheck();});
 mount();
})();
