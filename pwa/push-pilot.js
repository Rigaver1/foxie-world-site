(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||self!==top)return;
 const app=document.getElementById('app');
 let state=null,queued=false;
 const request=(...args)=>window.foxieAccount.pushPilotRequest(...args);
 const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
 const mk=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 function mount(){
  queued=false;
  const host=app?.querySelector('[data-profile-inline-settings]');
  const onSettings=location.hash==='#profile-settings'||(location.hash==='#profile'&&app?.querySelector('.pw-profile')?.dataset.pwPane==='settings');
  const account=window.foxieAccount;
  if(!host||!onSettings||account?.isAdmin?.()!==true||typeof account.pushPilotRequest!=='function'){
   state?.element.remove();state=null;return;
  }
  if(state?.element.isConnected)return;
  const section=mk('section','');section.className='fox-pwa-ui';section.style.marginBlock='12px';
  const status=mk('p','');status.setAttribute('role','status');
  const send=mk('button','Отправить тестовый пуш');send.type='button';send.disabled=true;
  const permissionBtn=mk('button','Разрешить уведомления');permissionBtn.type='button';permissionBtn.hidden=true;
  const permissionState=mk('p','');permissionState.setAttribute('role','status');
  const localTest=mk('button','Проверить показ на телефоне');localTest.type='button';localTest.hidden=true;
  const remove=mk('button','Отключить на этом устройстве');remove.type='button';remove.hidden=true;
  section.append(mk('h2','Уведомления FOXIE'),permissionState,permissionBtn,status,send,localTest,remove);host.after(section);
  const local=state={element:section};
  const alive=()=>state===local&&section.isConnected&&window.foxieAccount?.isAdmin?.()===true;
  (async()=>{
   try{
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
     status.textContent='Для пушей на iPhone сначала установи FOXIE на главный экран. На Android открой сайт в Chrome.';send.hidden=true;return;
    }
    const [reg,res]=await Promise.all([navigator.serviceWorker.ready,request('key')]);if(!alive())return;
    if(res?.error==='admin_only'){section.hidden=true;return;}
    if(!/^[A-Za-z0-9_-]{87}$/.test(res?.publicKey??''))throw Error('not_ready');
    const key=bytes(res.publicKey);
    function showPermission(value=Notification.permission){
     if(!alive())return;
     permissionBtn.hidden=value==='granted';
     permissionState.textContent=value==='granted'?'Уведомления для FOXIE разрешены.':
       value==='denied'?'Браузер заблокировал запрос. Открой разрешения miafan.ru и включи уведомления.':
       'Нажми «Разрешить уведомления»: FOXIE откроет системный запрос.';
    }
    showPermission();
    permissionBtn.onclick=async()=>{
     permissionBtn.disabled=true;
     try{
      // Must be called directly from the click, not after loading anything.
      const result=await Notification.requestPermission();
      showPermission(result);
      if(result==='default'&&alive())permissionState.textContent='Разрешение не получено: окно закрыли или браузер не показал запрос.';
     }catch{if(alive())permissionState.textContent='Браузер не открыл окно разрешения.';}
     finally{permissionBtn.disabled=false;}
    };
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)showPermission();});
    let device=await reg.pushManager.getSubscription();
    if(!alive())return;
    remove.hidden=!device;
    status.textContent='«Отправить» проверяет доставку с сервера. «Проверить показ» проверяет только уведомления Android или iPhone.';
    send.disabled=false;localTest.hidden=false;
    localTest.onclick=async()=>{
     localTest.disabled=true;
     try{
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      showPermission(permission);
      if(permission!=='granted'){status.textContent='Телефон не разрешил уведомления для FOXIE.';return;}
      await reg.showNotification('FOXIE: проверка телефона',{body:'Проверяем показ на устройстве. Сервер не участвовал.',icon:'/pwa/fox-white-192.png',tag:'foxie-local-test',data:{path:'/#manga'}});
      status.textContent='Телефон принял локальное уведомление. Проверь шторку. Это ещё не серверная доставка.';
     }catch{status.textContent='Телефон не смог показать локальное уведомление.';}
     finally{localTest.disabled=false;}
    };
    send.onclick=async()=>{
     send.disabled=true;
     let phase='device',timer;
     try{
      if(Notification.permission==='denied'){status.textContent='Уведомления запрещены в настройках браузера.';return;}
      status.textContent='Подключаем телефон к службе доставки…';
      timer=setTimeout(()=>{if(alive())status.textContent='Служба доставки долго не отвечает. Ждём подключение телефона…';},12000);
      // Start subscribe during the tap itself; do not await any request beforehand.
      if(!device)device=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      if(!alive())return;
      clearTimeout(timer);
      remove.hidden=false;phase='server';status.textContent='Телефон подключён. Передаём запрос серверу FOXIE…';
      const r=await request('send_self',device.toJSON());
      status.textContent=r?.queued?'Пуш запланирован через 10 секунд. Можешь свернуть FOXIE.':r?.error==='wait_before_retry'?'Подожди 30 секунд и повтори.':r?.error==='unsupported_push_service'?'Телефон подключён, но сервер FOXIE пока не поддерживает его службу доставки.':r?.error==='device_gone'?'Устройство нужно подключить заново. Нажми «Отключить», затем повтори.':'Телефон подключён, но сервер FOXIE не принял запрос.';
     }catch(e){
      if(phase==='server'){status.textContent='Телефон подключён. Не удалось связаться с сервером FOXIE.';}
      else if(e?.name==='NotAllowedError'){status.textContent='Браузер не разрешил регистрацию пушей (NotAllowedError).';}
      else if(e?.name==='InvalidStateError'){status.textContent='На телефоне осталось старое подключение. Нажми «Отключить», затем повтори.';remove.hidden=false;}
      else if(e?.name==='AbortError'){status.textContent='Браузер не смог зарегистрировать телефон в службе доставки (AbortError).';}
      else{status.textContent='Телефон не зарегистрировался в службе доставки. Серверный пуш не отправлен.';}
     }finally{clearTimeout(timer);send.disabled=false;}
    };
    remove.onclick=async()=>{try{const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();device=null;remove.hidden=true;status.textContent='Уведомления отключены на этом устройстве.';}catch{status.textContent='Не удалось отключить уведомления.';}};
   }catch{if(alive())status.textContent='Тестовые уведомления пока недоступны.';}
  })();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(mount);}}
 if(app)new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',queue);addEventListener('foxie:feed-account-change',queue);queue();
})();
