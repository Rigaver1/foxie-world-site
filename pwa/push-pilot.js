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
  const remove=mk('button','Отключить на этом устройстве');remove.type='button';remove.hidden=true;
  section.append(mk('h2','Уведомления FOXIE'),status,send,remove);host.after(section);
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
    remove.hidden=!(await reg.pushManager.getSubscription());
    status.textContent='Тест только для этого устройства. После отправки сверни FOXIE: уведомление откроет раздел манги.';
    send.disabled=false;
    send.onclick=async()=>{
     send.disabled=true;
     try{
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission!=='granted'){status.textContent='Уведомления не разрешены. Их можно включить в настройках браузера.';return;}
      if(!alive())return;
      let sub=await reg.pushManager.getSubscription();
      if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      if(!alive())return;
      const r=await request('send_self',sub.toJSON());remove.hidden=false;
      status.textContent=r?.queued?'Пуш запланирован через 10 секунд. Можешь свернуть FOXIE.':r?.error==='wait_before_retry'?'Подожди 30 секунд и повтори.':r?.error==='device_gone'?'Устройство нужно подключить заново. Нажми «Отключить», затем повтори.':'Не удалось отправить тестовый пуш.';
     }catch{status.textContent='Не удалось подключить уведомления на этом устройстве.';}
     finally{send.disabled=false;}
    };
    remove.onclick=async()=>{try{const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();remove.hidden=true;status.textContent='Уведомления отключены на этом устройстве.';}catch{status.textContent='Не удалось отключить уведомления.';}};
   }catch{if(alive())status.textContent='Тестовые уведомления пока недоступны.';}
  })();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(mount);}}
 if(app)new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',queue);addEventListener('foxie:feed-account-change',queue);queue();
})();
