;(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||self!==top)return;
 if(!document.querySelector('link[rel=manifest]')){
   const link=document.createElement('link');link.rel='manifest';link.href='/manifest.webmanifest';document.head.append(link);
 }
 const touch=document.querySelector('link[rel="apple-touch-icon"]');
 if(touch)touch.href='/pwa/fox-white-192.png';
 let prompt=null;
 window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault();prompt=event;
   window.dispatchEvent(new Event('foxie:pwa-install-ready'));
 });
 window.foxiePwaPrompt=async()=>{
   if(prompt){
     const event=prompt;prompt=null;
     try{await event.prompt();return (await event.userChoice).outcome;}
     finally{window.dispatchEvent(new Event('foxie:pwa-install-ready'));}
   }
   if(typeof navigator.install==='function'){
     try{await navigator.install();return 'accepted';}
     catch(error){if(error?.name==='AbortError')return 'dismissed';}
   }
   return null;
 };
 const dismissSplash=()=>document.documentElement.setAttribute('data-fox-pwa-ready','');
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dismissSplash,{once:true});
 else dismissSplash();
 const script=document.createElement('script');script.defer=true;script.src='/pwa/controls.js?v=3';document.head.append(script);
})();
