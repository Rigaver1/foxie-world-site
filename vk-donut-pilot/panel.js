(()=>{'use strict';
if(location.origin!=='https://miafan.ru'||window.top!==window)return;
const account=window.foxieAccount;
if(!account?.vkDonutPilotRequest)return;
const storageKey='foxie.vk-pilot.return.v1';
const community='https://vk.ru/miaemi';
const labels={
 active:'ВК подтвердил действующую подписку. Проверка не меняет уровень FOXIE CLUB.',
 not_subscribed:'Действующая подписка на наше сообщество не найдена.',
 unconfirmed:'ВК не подтвердил подписку этим способом. Это не значит, что её нет.',
 linked:'VK ID привязан к твоему аккаунту FOXIE. Теперь можно проверить подписку.',
 unlinked:'VK ID отвязан. Твой вход в FOXIE и доступы не изменились.',
 pilot_not_allowed:'Проверка пока доступна только тестовым аккаунтам.',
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
 TimeoutError:'Сервер не ответил вовремя. Попробуй ещё раз.'
};
let callback,epoch=0,available=false,bound=false;
try{callback=JSON.parse(sessionStorage.getItem(storageKey));sessionStorage.removeItem(storageKey);}catch{}
const style=document.createElement('style'); style.textContent=`
#foxie-vk-panel{box-sizing:border-box;width:min(460px,calc(100% - 28px));max-height:calc(100dvh - 28px);overflow:auto;color:#f6e8ed;background:#18131d;border:1px solid #bd749352;border-radius:20px;padding:clamp(16px,5vw,25px);box-shadow:0 20px 70px #000b}
#foxie-vk-panel::backdrop{background:#09070bd1}
#foxie-vk-panel h2{color:#f9e8ef;margin:0 0 8px}#foxie-vk-panel p{line-height:1.55;color:#e3cfd9;margin:0 0 14px}
#foxie-vk-panel footer,#foxie-vk-entry .vk-actions{display:flex;flex-wrap:wrap;gap:8px}
#foxie-vk-panel button,#foxie-vk-entry button,#foxie-vk-entry a{font:600 14px/1.3 system-ui;min-height:44px;display:inline-flex;align-items:center;justify-content:center;text-align:center;padding:8px 13px;border-radius:12px;border:1px solid #bb789b80!important;color:#ffe9f5!important;background:#342131!important;text-decoration:none!important;box-shadow:none!important;white-space:normal;cursor:pointer}
#foxie-vk-panel button[data-kind=primary],#foxie-vk-entry button{background:#75334f!important;color:#fff4f9!important}
#foxie-vk-panel button:hover:not(:disabled),#foxie-vk-entry :is(button,a):hover{background:#914564!important}
#foxie-vk-panel button:focus-visible,#foxie-vk-entry :is(button,a):focus-visible{outline:2px solid #eba1c4;outline-offset:2px}
#foxie-vk-panel button:disabled{opacity:.55;cursor:wait}#foxie-vk-panel [hidden]{display:none!important}
#foxie-vk-entry{margin:0 0 16px;padding:clamp(12px,4vw,18px);border:1px solid #bd74934a;border-radius:16px;background:#1c1520;color:#f4dfeb}
#foxie-vk-entry strong{display:block;color:#ffdfed}#foxie-vk-entry p{margin:5px 0 10px;color:#dfc5d4;line-height:1.5}
#foxie-vk-panel pre{white-space:pre-wrap;overflow-wrap:anywhere}
`;document.head.append(style);
const dlg=document.createElement('dialog');dlg.id='foxie-vk-panel';
dlg.setAttribute('aria-labelledby','vk-pilot-title');
dlg.innerHTML='<h2 id="vk-pilot-title">VK Донат и FOXIE CLUB</h2><p>VK ID привязывается к текущему аккаунту FOXIE. Пароль FOXIE не меняется. Проверка не списывает деньги и не меняет уровень доступа.</p><p role="status" aria-live="polite"></p><details hidden><summary>Диагностика</summary><pre></pre></details><footer><button type="button" data-kind="primary" data-bind hidden>Привязать VK ID</button><button type="button" data-check>Проверить подписку</button><button type="button" data-unlink hidden>Отвязать VK ID</button><button type="button" data-close>Закрыть</button></footer>';
document.body.append(dlg);
const status=dlg.querySelector('[role=status]'),check=dlg.querySelector('[data-check]'),bind=dlg.querySelector('[data-bind]'),unlink=dlg.querySelector('[data-unlink]'),debug=dlg.querySelector('details');
function paint(){bind.hidden=!available||bound;unlink.hidden=!available||!bound;}
async function run(action,payload,initial='Связываемся с FOXIE…'){
 const ticket=++epoch;
 check.disabled=bind.disabled=unlink.disabled=true;debug.hidden=true;debug.querySelector('pre').textContent='';status.textContent=initial;
 try{
  const result=await account.vkDonutPilotRequest(action,payload);
  if(ticket!==epoch||!dlg.open)return;
  if(action==='start'&&typeof result.authorizeUrl==='string'){
   const url=new URL(result.authorizeUrl);
   if(url.origin==='https://id.vk.ru'&&url.pathname==='/authorize'){status.textContent='Открываем VK ID…';location.assign(url);return;}
  }
  if(result.available===true)available=true;
  if(typeof result.bound==='boolean'){bound=result.bound;available=true;}
  if(result.diagnostics){debug.querySelector('pre').textContent=JSON.stringify(result.diagnostics,null,2);debug.hidden=false;}
  if(result.error&&!labels[result.error]&&/^[a-zA-Z0-9._]{1,60}$/.test(result.error)){debug.querySelector('pre').textContent=result.error;debug.hidden=false;}
  status.textContent=action==='status'&&result.available?(bound?'VK ID привязан. Можно проверить подписку.':'VK ID ещё не привязан. Можно привязать его или проверить действующую подписку.'):labels[result.result||result.error]||'Проверку завершить не удалось. Попробуй ещё раз.';
 }catch(e){if(ticket===epoch&&dlg.open)status.textContent=labels[e.name]||labels[e.message]||'Нет ответа от сервера. Попробуй ещё раз.';}
 finally{if(ticket===epoch){check.disabled=bind.disabled=unlink.disabled=false;paint();}}
}
let opener=null;
function open(from,forced=false){
 if(!forced&&!account.isSignedIn()){account.openLogin(from);return;}
 opener=from;available=bound=false;paint();
 if(!dlg.open)dlg.showModal();
 if(callback?.cancelled){callback=null;void run('status');return;}
 if(callback&&Date.now()-callback.at<120000){const payload=callback;callback=null;void run('finish',payload,'Подтверждаем возврат из VK…');return;}
 callback=null;void run('status');
}
dlg.querySelector('[data-close]').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{epoch++;if(opener?.isConnected)opener.focus();});
check.onclick=()=>run('start',{purpose:'check'},'Подготавливаем вход через VK ID…');
bind.onclick=()=>run('start',{purpose:'bind'},'Подготавливаем привязку VK ID…');
unlink.onclick=()=>{if(window.confirm('Отвязать VK ID от этого аккаунта FOXIE?'))void run('unlink');};
function mount(){
 const plans=document.querySelector('#app #fxPlans');
 if(!plans||plans.querySelector('#foxie-vk-entry'))return;
 const box=document.createElement('aside'); box.id='foxie-vk-entry';box.setAttribute('aria-label','VK Донат');
 box.innerHTML='<strong>Уже подписан в VK Донат?</strong><p>Привяжи VK ID к FOXIE или проверь действующую подписку. Автоматическое подключение уровней пока не запущено.</p><div class="vk-actions"><button type="button">VK ID и подписка</button> <a href="'+community+'" target="_blank" rel="noopener noreferrer">Сообщество в VK ↗</a></div>';
 box.querySelector('button').onclick=e=>open(e.currentTarget);
 const before=plans.querySelector('.roy-plans');if(before)before.before(box);else plans.append(box);
}
const app=document.getElementById('app');
if(app)new MutationObserver(mount).observe(app,{childList:true,subtree:true});
mount();
if(callback||new URLSearchParams(location.search).get('vk-pilot')==='1')open(null,true);
})();
