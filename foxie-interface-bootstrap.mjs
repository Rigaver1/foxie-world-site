import {mountInterfaceEditor} from './foxie-interface-editor.mjs?v=hero3';
import {mountStudioWorkflows} from './foxie-studio-workflows.mjs?v=2';
import {mountStudioWorkspace} from './foxie-studio-workspace.mjs?v=2';
import {interfaceTransport} from './foxie-interface-transport.mjs';
import {applyGalleryAppearance,validateGalleryManifest,interfaceTargets} from './foxie-interface-gallery.mjs?v=fox-loader1';

const origin='https://msrbkztfdemgntujpygh.supabase.co';
const manifestUrl=origin+'/functions/v1/foxie-interface/foxie-interface/manifest';
if(window.foxieInterfaceConfig?.enabled===true && location.origin==='https://miafan.ru')start();
function start(){
 let app, observer, mounted, host, queued=false, manifest=null, signature=null, requestTime=0, inflight, retryTimer;
 let priorTargets=[], priorDevice=null, priorManifest=null;
 const desktop=()=>!(document.documentElement.hasAttribute('data-fox-mobile2')||document.documentElement.classList.contains('fox-phone')||document.documentElement.classList.contains('fox-compact'));
 function refresh(){
  if(inflight||Date.now()-requestTime<15_000)return;
  requestTime=Date.now();
  const device=desktop()?'desktop':'mobile';
  const url=navigator.serviceWorker?.controller?manifestUrl+'?foxie_device='+device:manifestUrl;
  inflight=fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)})
    .then(async r=>{if(!r.ok)throw Error('Manifest unavailable');const data=await r.json();if(data?.schema!==1||!Array.isArray(data.slots)||data.slots.length>100)throw Error('Invalid manifest');const next=validateGalleryManifest(data,origin),key=JSON.stringify([...next].sort(([a],[b])=>a.localeCompare(b)));if(key!==signature){manifest=next;signature=key;mounted?.refreshStageBackdrop();queue();}})
    .catch(()=>{clearTimeout(retryTimer);retryTimer=setTimeout(()=>{requestTime=0;queue();},manifest?15000:2200);}).finally(()=>{inflight=null;});
 }
 function repaint(){
  queued=false;
  const isHere=location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
  const panel=app?.querySelector('.foxie-studio-entries')?.closest('.foxie-studio-panel');
  let own=panel?.querySelector('[data-fui-studio-entry]');
  if(isHere&&panel&&!own){
   own=document.createElement('details');
   own.dataset.fuiStudioEntry='';
   own.style.cssText='margin-top:16px;border:1px solid #625064;border-radius:12px;padding:12px;background:#1a1520;color:#f6e8f4';
   const label=document.createElement('summary');label.textContent='Интерфейс сайта';label.style.cursor='pointer';
   const surface=document.createElement('div');surface.dataset.fuiStudioSurface='';
   own.append(label,surface);own.addEventListener('toggle',queue);panel.append(own);
  }
  if(!isHere)own?.remove();
  const nextHost=isHere&&(own?.open?own.querySelector('[data-fui-studio-surface]'):app?.querySelector('[data-foxie-interface-pilot]'));
  if(nextHost!==host){
   mounted?.destroy();mounted=null;host=nextHost;
   if(host)mounted=mountInterfaceEditor(host,{...interfaceTransport(window.foxieAccount),initialSlot:'home.hero',stageBackdrop(slot,device){
    const key=slot.slice('characters.stage.'.length), fallback=window.foxieCharacterStageBackdrop?.(key);
    return {accent:fallback?.accent,url:manifest?.get('characters.scene.'+key)?.[device]||fallback?.url};
   }});
  }
  if(!app)return;
  const targets=interfaceTargets(app),d=desktop()?'desktop':'mobile';
  if(priorDevice!==d || priorManifest!==manifest || targets.length!==priorTargets.length ||
     targets.some((node,i)=>node!==priorTargets[i])){
   priorTargets=targets;priorDevice=d;priorManifest=manifest;
   if(manifest)void applyGalleryAppearance(app,manifest,d);
  }
  if(!targets.length&&!host)return;
  refresh();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(repaint);}}
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./foxie-studio-workspace.css?v=4',import.meta.url);document.head.append(css);
 function bind(){mountStudioWorkspace();mountStudioWorkflows();app=document.getElementById('app');if(!app)return;observer=new MutationObserver(queue);observer.observe(app,{childList:true,subtree:true});queue();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 window.addEventListener('hashchange',queue);window.addEventListener('resize',queue);window.addEventListener('foxie:account',queue);
 let warmTimer;
 function warmPublic(){
  clearTimeout(warmTimer);
  if(location.hash==='#admin'||location.search||navigator.onLine===false||navigator.connection?.saveData)return;
  warmTimer=setTimeout(()=>navigator.serviceWorker?.controller?.postMessage({type:'foxie-warm-public-screens'}),2200);
 }
 if(document.readyState==='complete')warmPublic();else window.addEventListener('load',warmPublic,{once:true});
 window.addEventListener('online',warmPublic);
 navigator.serviceWorker?.addEventListener('controllerchange',warmPublic);
 navigator.serviceWorker?.addEventListener('controllerchange',()=>{requestTime=0;setTimeout(queue,250);});
 navigator.serviceWorker?.addEventListener('message',e=>{
  if(e.source!==navigator.serviceWorker.controller||e.data?.type!=='foxie-appearance-updated'||e.data.device!==(desktop()?'desktop':'mobile'))return;
  requestTime=0;if(inflight)void inflight.finally(queue);else queue();
 });
 navigator.serviceWorker?.startMessages?.();
 for(const e of ['focus','online'])window.addEventListener(e,()=>{requestTime=0;queue();});
}
