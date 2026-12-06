(() => {
 'use strict';
 if (window.self!==window.top || location.origin!=='https://miafan.ru') return;
 const desktop=matchMedia('(min-width: 860px)');
 const root=document.getElementById('app');
 if(!root) return;
 const widths=[320,360,393,430,480,520];
 const routes=new Map([
   ['home','Главная'],['feed','Лента'],['gallery','Галерея'],['manga','Манга'],
   ['characters','Героини'],['shop','Магазин'],['club','Клуб'],['profile','Профиль'],['admin','Studio'],
 ]);
 let dialog, frame, launch, widthControl, routeControl, surface, readout;
 let applied=false;
 const visible=()=>desktop.matches && location.hash==='#admin' && window.foxieAccount?.isAdmin()===true;
 function currentURL(route){
   const u=new URL('/',location.origin);
   u.searchParams.set('foxieMobilePreview','1');
   u.hash=route;
   return u.href;
 }
 function chooseWidth(){
   const width=Number(widthControl.value);
   if(!widths.includes(width))return;
   surface.style.setProperty('--fox-preview-width',width+'px');
   readout.textContent=width+' px';
 }
 function chooseRoute(){
   const route=routeControl.value;
   if(!dialog?.open||!routes.has(route))return;
   try {
     const f=frame.contentWindow.location;
     if(f.origin===location.origin && new URLSearchParams(f.search).get('foxieMobilePreview')==='1'){
       f.hash=route;
       return;
     }
   } catch {}
   frame.src=currentURL(route);
 }
 function mount(){
   if(dialog)return;
   dialog=document.createElement('dialog');
   dialog.id='fox-mobile-preview';
   dialog.setAttribute('aria-labelledby','fox-mobile-preview-title');
   dialog.innerHTML='<header><div><h2 id="fox-mobile-preview-title">Мобильный предпросмотр</h2><p>Живой miafan.ru в рамке телефона</p></div><button type="button" aria-label="Закрыть мобильный предпросмотр">×</button></header><div class="fox-preview-controls"><label>Ширина экрана <select name="width"></select></label><label>Раздел <select name="route"></select></label><output aria-label="Выбранная ширина"></output></div><p class="fox-preview-caption">Начинается без входа; в профиль и Studio можно войти отдельно. Действия внутри происходят на сайте. Проверка ширины не заменяет тест на телефоне.</p><div class="fox-preview-scroll"><div class="fox-preview-shell"><iframe title="Мобильная версия FOXIE" sandbox="allow-scripts allow-same-origin allow-forms" referrerpolicy="same-origin" allow="fullscreen"></iframe></div></div>';
   widthControl=dialog.querySelector('[name=width]');
   routeControl=dialog.querySelector('[name=route]');
   surface=dialog.querySelector('.fox-preview-shell');
   readout=dialog.querySelector('output');
   frame=dialog.querySelector('iframe');
   for(const width of widths){const option=new Option(width+' px',String(width));widthControl.add(option);}
   for(const [route,title] of routes)routeControl.add(new Option(title,route));
   frame.addEventListener('load',()=>{
     if(!dialog.open)return;
     // Keep the frame on our site; do not inspect or trust another origin.
     try {if(frame.contentWindow.location.origin===location.origin){applied=true;return;}} catch {}
     if(applied){applied=false;frame.src=currentURL('home');routeControl.value='home';}
   });
   widthControl.addEventListener('change',chooseWidth);
   routeControl.addEventListener('change',chooseRoute);
   dialog.querySelector('header button').addEventListener('click',()=>dialog.close());
   dialog.addEventListener('close',()=>{
     applied=false;frame.removeAttribute('src');if(launch?.isConnected)launch.focus();
   });
   document.body.append(dialog);
 }
 function show(control){
   if(!visible())return;
   mount();if(dialog.open)return;
   launch=control;widthControl.value='393';routeControl.value='home';chooseWidth();
   frame.src=currentURL('home');dialog.showModal();widthControl.focus();
 }
 function sync(){
   const banner=document.getElementById('foxie-account-studio-note');
   const old=banner?.querySelector('[data-fox-mobile-preview]');
   if(!visible()){
     old?.remove();
     if(dialog?.open)dialog.close();
     return;
   }
   if(!banner||old)return;
   const control=document.createElement('button');
   control.type='button';control.className='btn outline';control.dataset.foxMobilePreview='1';
   control.textContent='Мобильный предпросмотр';
   control.addEventListener('click',()=>show(control));banner.append(control);
 }
 new MutationObserver(sync).observe(root,{childList:true,subtree:true});
 window.addEventListener('hashchange',sync);
 desktop.addEventListener('change',sync);
 sync();
})();
