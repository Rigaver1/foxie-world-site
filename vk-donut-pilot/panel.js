(()=>{'use strict';
if(location.origin!=='https://miafan.ru'||window.top!==window||new URLSearchParams(location.search).get('vk-pilot')!=='1')return;
const account=window.foxieAccount;
if(!account?.vkDonutPilotRequest)return;
const storageKey='foxie.vk-pilot.return.v1';
let callback;
try{callback=JSON.parse(sessionStorage.getItem(storageKey));sessionStorage.removeItem(storageKey);}catch{}
const dlg=document.createElement('dialog');
dlg.style.cssText='max-width:min(440px,calc(100% - 32px));color:#fff;background:#211e28;border:1px solid #6c5979;border-radius:20px;padding:24px';
dlg.innerHTML='<h2 id="vk-pilot-title">Проверка VK Донат</h2><p>Тестовая проверка. Ничего не списываем и не меняем доступ.</p><p role="status" aria-live="polite"></p><details hidden><summary>Диагностика пилота</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></details><button type="button" data-start>Проверить через VK ID</button> <button type="button" data-close>Закрыть</button>';
dlg.setAttribute('aria-labelledby','vk-pilot-title');document.body.append(dlg);dlg.showModal();
const status=dlg.querySelector('[role=status]'), start=dlg.querySelector('[data-start]'), debug=dlg.querySelector('details');
dlg.querySelector('[data-close]').onclick=()=>dlg.close();
const labels={active:'ВК подтвердил действующую подписку.',not_subscribed:'Действующая подписка на наше сообщество не найдена.',unconfirmed:'Не удалось подтвердить подписку этим способом. Это не значит, что подписки нет.',pilot_not_allowed:'Пилот доступен только тестовым аккаунтам.',pilot_disabled:'Проверка пока не включена.',invalid_state:'Тестовая сессия истекла или изменилась. Начни проверку заново.',SESSION_REQUIRED:'Войди в FOXIE в этой вкладке и снова открой проверку.'};
async function run(action,payload){
 start.disabled=true;debug.hidden=true;debug.querySelector('pre').textContent='';status.textContent='Проверяем…';
 try{
  const result=await account.vkDonutPilotRequest(action,payload);
  if(action==='start'&&typeof result.authorizeUrl==='string'){
   const url=new URL(result.authorizeUrl);
   if(url.origin==='https://id.vk.ru'&&url.pathname==='/authorize'){location.assign(url);return;}
  }
  if(result.diagnostics){debug.querySelector('pre').textContent=JSON.stringify(result.diagnostics,null,2);debug.hidden=false;}
  status.textContent=labels[result.result||result.error]||'Проверку завершить не удалось. Попробуй ещё раз.';
 }catch(e){status.textContent=labels[e.message]||'Нет ответа от сервера. Попробуй ещё раз.';}
 finally{start.disabled=false;}
}
start.onclick=()=>run('start');
if(callback?.cancelled)status.textContent='Вход через VK не завершён.';
else if(callback&&Date.now()-callback.at<120000)void run('finish',callback);
})();
