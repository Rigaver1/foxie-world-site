/* Keep both flags OFF until live health confirms the Edge capability. */
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||window.foxieStudioConfig?.enabled!==true)return;
 const endpoint='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/studio-art-health';
 let state=Object.freeze({reader:false,studio:false}), flight=null, last=-Infinity, retry=null, failures=0;
 const checkInterval=15000, maxRetries=3;
 Object.defineProperty(window,'foxieMangaFeatures',{get:()=>state,configurable:false});
 function set(next){if(state.reader===next.reader&&state.studio===next.studio)return;
  state=Object.freeze(next);window.dispatchEvent(new Event('foxie:manga-features'));
 }
 function check(force=false){
  if(flight||(force!==true&&Date.now()-last<checkInterval))return;
  if(retry!==null){clearTimeout(retry);retry=null;}
  last=Date.now();
  flight=(async()=>{
   try{
    const r=await fetch(endpoint,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!r.ok||r.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error();
    const flags=await r.json();if(typeof flags?.enabled!=='boolean')throw Error();
    failures=0;
    const reader=flags.enabled===true&&flags.mangaReader===true;
    set({reader,studio:reader&&flags.mangaStudio===true});
    if(!reader)window.dispatchEvent(new Event('foxie:manga-unavailable'));
   }catch{
    // Connectivity is not an authoritative feature disable. Keep the last
    // confirmed flags (initially off); Studio still independently requires admin
    // and each privileged action is authorized by the server.
    if(!state.reader)window.dispatchEvent(new Event('foxie:manga-unavailable'));
    failures++;
    if(failures<=maxRetries&&!document.hidden)retry=setTimeout(()=>{
     retry=null;
     if(!document.hidden)check();
    },checkInterval);
   }
   finally{flight=null;}
  })();
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
 window.addEventListener('focus',check);
 for(const event of ['online','foxie:retry-catalog'])window.addEventListener(event,()=>{failures=0;check(true);});check();
})();
