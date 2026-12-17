/* Deferred optional Manga assets. No change to existing pages while the server flag is off. */
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||window.foxieStudioConfig?.enabled!==true)return;
 const revision='manga22';
 const url=name=>new URL('/'+name+'?v='+(name==='manga-health.js'?'health28':name==='manga-catalog.js'?'2026b':name==='manga-reader.js'?'experience5.5':name==='manga-reader.css'?'experience5.4':name.startsWith('foxie-studio-manga.')?'preview-back1':revision),location.origin).href;
 const loaded=new Map();
 function asset(name,style=false){
  if(loaded.has(name))return loaded.get(name);
  const el=document.createElement(style?'link':'script');
  if(style){el.rel='stylesheet';el.href=url(name);}else el.src=url(name);
  const done=new Promise((resolve,reject)=>{
   el.onload=resolve;
   el.onerror=()=>{el.remove();loaded.delete(name);reject(Error('Manga asset unavailable'));};
   document.head.append(el);
  });
  loaded.set(name,done);return done;
 }
 let boot=null,readerReady=false,studioReady=false;
 async function bootFeatures(){
  if(boot||window.foxieMangaFeatures?.reader!==true)return;
  boot=(async()=>{
   try{
    if(!readerReady){
     await asset('manga-reader.css',true);
     await asset('manga-catalog.css',true);
     await asset('manga-public.js');
     await asset('manga-reader.js');
     await asset('manga-catalog.js');
     readerReady=true;
     window.dispatchEvent(new Event('foxie:manga-public-ready'));
    }
    if(!studioReady&&window.foxieMangaFeatures?.studio===true){
     await asset('foxie-studio-manga.css',true);
     await asset('foxie-studio-manga.js');studioReady=true;
    }
   }catch{if(!readerReady)window.dispatchEvent(new Event('foxie:manga-unavailable'));}
   finally{boot=null;}
  })();
 }
 window.addEventListener('foxie:manga-features',bootFeatures);
 window.addEventListener('focus',bootFeatures);
 function start(){
  if(!window.foxieMangaFeatures)void asset('manga-health.js').catch(()=>window.dispatchEvent(new Event('foxie:manga-unavailable')));
  else void bootFeatures();
 }
 for(const event of ['online','foxie:retry-catalog','hashchange'])window.addEventListener(event,start);
 start();
})();
