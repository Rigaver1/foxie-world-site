(()=>{
 'use strict';
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||installed;
 const iphone=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const android=/Android/.test(navigator.userAgent);
 const hintKey='foxie.install.hint.v1';
 let installed=false,lastSigned=false,shownThisPage=false,pending=false,installing=false;
 const mk=(tag,copy,cls)=>{let n=document.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;};
 const style=mk('style');
 style.textContent=`
 .fox-pwa-ui{font:550 14px/1.5 system-ui;color:#f8e9f4;background:#211624;border:1px solid #aa728b77;border-radius:20px;box-sizing:border-box;padding:16px;max-width:calc(100vw - 28px)}
 .fox-pwa-ui::backdrop{background:#100a12bb}.fox-pwa-ui h2{color:#fff3fa;font-size:19px;margin:0 0 8px}.fox-pwa-ui p{margin:0 0 12px;color:#e5cbdc}
 .fox-pwa-ui button,.fox-pwa-action{border:1px solid #bc829a80!important;border-radius:12px;background:#64354f!important;color:#fff4fb!important;min-height:44px;padding:8px 13px;font:650 14px/1.25 system-ui;cursor:pointer}
 .fox-pwa-ui button+button{margin-inline-start:8px}.fox-pwa-ui button:focus-visible,.fox-pwa-action:focus-visible{outline:2px solid #f0aed1;outline-offset:2px}
 #fox-pwa-install-hint{position:fixed;z-index:190;inset:auto 12px calc(88px + env(safe-area-inset-bottom)) auto;width:320px;box-shadow:0 12px 35px #0009}
 #fox-pwa-install-hint[hidden],.fox-pwa-action[hidden]{display:none!important}
 #fm2-menu .fox-pwa-action{max-width:100%;white-space:normal} #fox-pwa-help{width:420px}
 @media(min-width:941px){#fox-pwa-install-hint{bottom:22px;right:22px}}
 `;
 document.head.append(style);
 const dialog=mk('dialog','', 'fox-pwa-ui');dialog.id='fox-pwa-help';dialog.setAttribute('aria-labelledby','fox-pwa-title');
 const title=mk('h2','Установить FOXIE');title.id='fox-pwa-title';
 const instructions=mk('p');instructions.textContent=iphone?'Открой miafan.ru в Safari, нажми «Поделиться» и выбери «На экран „Домой“». Если увидишь «Открывать как веб-приложение», оставь это включённым.':android?'Если системное окно не открылось, открой miafan.ru напрямую в Chrome. В меню ⋮ выбери «Добавить на главный экран» → «Установить». Вариант «Создать ярлык» не устанавливает приложение.':'Открой меню Chrome или Edge и выбери «Установить приложение».';
 const close=mk('button','Понятно');close.type='button';close.onclick=()=>dialog.close();
 dialog.append(title,instructions,close);
 if(android){
  const chrome=mk('button','Открыть в Chrome');chrome.type='button';
  chrome.onclick=()=>{location.href='intent://miafan.ru/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fmiafan.ru%2F;end';};
  dialog.insertBefore(chrome,close);
 }
 const hint=mk('aside','', 'fox-pwa-ui');hint.id='fox-pwa-install-hint';hint.hidden=true;hint.setAttribute('aria-label','Установка FOXIE');
 const installBtn=mk('button','Установить FOXIE'),later=mk('button','Не сейчас');
 for(const b of [installBtn,later])b.type='button';
 hint.append(mk('h2','FOXIE на главном экране'),mk('p','Открывай мангу и галерею прямо с иконки.'),installBtn,later);
 function hideHint(){hint.hidden=true;shownThisPage=true;try{localStorage.setItem(hintKey,'1')}catch{}}
 function seen(){try{return localStorage.getItem(hintKey)==='1'}catch{return shownThisPage;}}
 async function install(){
  if(standalone()||installing)return;
  installing=true;
  const buttons=[installBtn,...document.querySelectorAll('[data-fox-pwa-install]')];
  for(const button of buttons){button.disabled=true;button.textContent='Открываем установку…';}
  try{
   const result=await window.foxiePwaPrompt?.();
   hideHint();
   if(!result&&!dialog.open)dialog.showModal();
  }catch{hideHint();if(!dialog.open)dialog.showModal();}
  finally{
   installing=false;
   for(const button of buttons){button.disabled=false;button.textContent='Установить FOXIE';}
  }
 }
 installBtn.onclick=install;later.onclick=hideHint;
 document.body.append(dialog,hint);
 function draw(){
  pending=false;
  const hosts=[document.querySelector('#fm2-menu .fm2-menu-utils')];
  if(!hosts[0])hosts.push(document.getElementById('navlinks'));
  for(const host of hosts.filter(Boolean)){
   let b=host.querySelector(':scope > [data-fox-pwa-install]');
   if(!b){b=mk('button','Установить FOXIE','fox-pwa-action');b.type='button';b.dataset.foxPwaInstall='';b.onclick=install;host.append(b);}
   b.hidden=standalone();
  }
 }
 function update(){if(!pending){pending=true;requestAnimationFrame(draw);}}
 function accountUpdate(){
  const signed=window.foxieAccount?.isSignedIn?.()===true;
  if(signed&&!lastSigned&&!standalone()&&!seen()&&!shownThisPage&&!location.hash.startsWith('#admin')){
   shownThisPage=true;hint.hidden=false;
  }
  if(!signed||standalone())hint.hidden=true;
  lastSigned=signed;
  update();
 }
 new MutationObserver(update).observe(document.body,{childList:true,subtree:true});
 window.addEventListener('appinstalled',()=>{installed=true;hideHint();update();});
 window.addEventListener('foxie:feed-account-change',accountUpdate);
 window.addEventListener('pageshow',accountUpdate);
 window.addEventListener('foxie:pwa-install-ready',update);
 window.matchMedia('(display-mode: standalone)').addEventListener('change',()=>{accountUpdate();update();});
 accountUpdate();
 if('serviceWorker' in navigator){
  if(new URLSearchParams(location.search).get('foxie_sw')==='off')navigator.serviceWorker.getRegistrations().then(rows=>rows.forEach(r=>r.unregister())).catch(()=>{});
  else navigator.serviceWorker.register('/foxie-sw.js?v=perf3',{scope:'/',updateViaCache:'none'}).catch(()=>{});
 }
 for(const name of ['foxie:club-session-cleared','foxie:feed-account-change'])window.addEventListener(name,()=>{
  navigator.serviceWorker?.controller?.postMessage({type:'FOXIE_PURGE_PRIVATE'});
  window.Mia?.releaseBlobs?.();
 });
})();

;(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||self!==top)return;
 function mount(){
  if(window.foxieAccount?.isAdmin?.()!==true||document.querySelector('script[data-fox-push-pilot]'))return;
  const script=document.createElement('script');script.dataset.foxPushPilot='';script.src='/pwa/push-pilot.js?v=3';document.head.append(script);
 }
 addEventListener('foxie:feed-account-change',mount);addEventListener('hashchange',mount);mount();
})();
