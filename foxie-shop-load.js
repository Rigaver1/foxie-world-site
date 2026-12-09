/* Load no catalog assets or account transport while the server storefront is disabled. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 let pending=false;
 const active=()=>window.foxieStudioPublic?.shopSetsActive?.()===true;
 function asset(type,path){
  return new Promise((resolve,reject)=>{
   const el=document.createElement(type);
   if(type==='link'){el.rel='stylesheet';el.href=path;}else el.src=path;
   el.addEventListener('load',resolve,{once:true});
   el.addEventListener('error',()=>{el.remove();reject(Error('Shop asset unavailable'));},{once:true});
   document.head.append(el);
  });
 }
 let styling=false;
 async function boot(){
  if(!active()||pending||window.foxieShopNative)return;
  pending=true;
  try{
   if(!styling){await asset('link','/foxie-shop-bundles.css?v=gated1');styling=true;}
   if(!window.foxieShopBundleData)await asset('script','/foxie-shop-bundles.js?v=gated1');
   await asset('script','/foxie-shop-native.js?v=experience5.5');
  }catch{}finally{pending=false;}
 }
 for(const event of ['foxie:studio-public-ready','hashchange','online'])window.addEventListener(event,boot);
 void boot();
})();
