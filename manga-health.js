/* Keep both flags OFF until live health confirms the Edge capability. */
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru'||window.foxieStudioConfig?.enabled!==true)return;
 const endpoint='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/studio-art-health';
 let state=Object.freeze({reader:false,studio:false}), flight=null, last=0;
 Object.defineProperty(window,'foxieMangaFeatures',{get:()=>state,configurable:false});
 function set(next){if(state.reader===next.reader&&state.studio===next.studio)return;
  state=Object.freeze(next);window.dispatchEvent(new Event('foxie:manga-features'));
 }
 function check(){
  if(flight||Date.now()-last<15000)return;
  last=Date.now();
  flight=(async()=>{
   try{
    const r=await fetch(endpoint,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!r.ok||r.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error();
    const flags=await r.json();const reader=flags?.enabled===true&&flags.mangaReader===true;
    set({reader,studio:reader&&flags.mangaStudio===true});
   }catch{set({reader:false,studio:false});}
   finally{flight=null;}
  })();
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
 window.addEventListener('focus',check);check();
})();
