import {mountInterfaceEditor} from './foxie-interface-editor.mjs';
import {interfaceTransport} from './foxie-interface-transport.mjs';
import {applyGalleryAppearance,validateGalleryManifest,interfaceTargets} from './foxie-interface-gallery.mjs';

const origin='https://msrbkztfdemgntujpygh.supabase.co';
const manifestUrl=origin+'/functions/v1/foxie-interface/foxie-interface/manifest';
if(window.foxieInterfaceConfig?.enabled===true && location.origin==='https://miafan.ru')start();
function start(){
 let app, observer, mounted, host, queued=false, manifest=new Map(), requestTime=0, inflight;
 let priorTargets=[], priorDevice=null, priorManifest=null;
 const desktop=()=>!(document.documentElement.hasAttribute('data-fox-mobile2')||document.documentElement.classList.contains('fox-phone')||document.documentElement.classList.contains('fox-compact'));
 function refresh(){
  if(inflight||Date.now()-requestTime<15_000)return;
  requestTime=Date.now();
  inflight=fetch(manifestUrl,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)})
    .then(async r=>{if(!r.ok)return;const data=await r.json();if(data?.schema===1&&Array.isArray(data.slots)){manifest=validateGalleryManifest(data,origin);queue();}})
    .catch(()=>{}).finally(()=>{inflight=null;});
 }
 function repaint(){
  queued=false;
  const isHere=location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
  const nextHost=isHere&&app?.querySelector('[data-foxie-interface-pilot]');
  if(nextHost!==host){
   mounted?.destroy();mounted=null;host=nextHost;
   if(host)mounted=mountInterfaceEditor(host,{...interfaceTransport(window.foxieAccount),initialSlot:'home.hero'});
  }
  if(!app)return;
  const targets=interfaceTargets(app),d=desktop()?'desktop':'mobile';
  if(priorDevice!==d || priorManifest!==manifest || targets.length!==priorTargets.length ||
     targets.some((node,i)=>node!==priorTargets[i])){
   priorTargets=targets;priorDevice=d;priorManifest=manifest;
   void applyGalleryAppearance(app,manifest,d);
  }
  if(!targets.length)return;
  refresh();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(repaint);}}
 function bind(){app=document.getElementById('app');if(!app)return;observer=new MutationObserver(queue);observer.observe(app,{childList:true,subtree:true});queue();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 window.addEventListener('hashchange',queue);window.addEventListener('resize',queue);window.addEventListener('foxie:account',queue);
 window.addEventListener('focus',()=>{requestTime=0;priorManifest=null;queue();});
}
