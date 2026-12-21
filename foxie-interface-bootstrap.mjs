import {applyGalleryAppearance,validateGalleryManifest,interfaceTargets} from './foxie-interface-gallery.mjs?v=roster2';

const origin='https://msrbkztfdemgntujpygh.supabase.co';
const manifestUrl=origin+'/functions/v1/foxie-interface/foxie-interface/manifest';
const directManifest='https://storage.yandexcloud.net/miafan-public-interface/foxie-interface/manifest.json';
if(window.foxieInterfaceConfig?.enabled===true && location.origin==='https://miafan.ru')start();
function start(){
 let adminLoading=false, mountInterfaceEditor, interfaceTransport;
 async function loadStudio(){
  if(adminLoading||mountInterfaceEditor)return;
  adminLoading=true;
  try {
   const [editor,workflows,workspace,transport]=await Promise.all([
    import('./foxie-interface-editor.mjs?v=zero26'),
    import('./foxie-studio-workflows.mjs?v=desk22'),
    import('./foxie-studio-workspace.mjs?v=desk22'),
    import('./foxie-interface-transport.mjs?v=sion1')
   ]);
   mountInterfaceEditor=editor.mountInterfaceEditor;
   interfaceTransport=transport.interfaceTransport;
   document.head.append(css);
   workspace.mountStudioWorkspace();
   workflows.mountStudioWorkflows();
   queue();
  } catch(error){console.error('Studio modules unavailable',error);}
  finally{adminLoading=false;}
 }
 let app, observer, mounted, host, queued=false, manifest=null, signature=null, requestTime=0, inflight, retryTimer, failures=0, recheck=0;
 let priorTargets=[], priorDevice=null, priorManifest=null, priorRecheck=0;
 const desktop=()=>!(document.documentElement.hasAttribute('data-fox-mobile2')||document.documentElement.classList.contains('fox-phone')||document.documentElement.classList.contains('fox-compact'));
 function refresh(){
  if(inflight||Date.now()-requestTime<15_000)return;
  requestTime=Date.now();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),28000);
  const pick=async (target,direct)=>{
   const r=await fetch(target,{cache:direct?'no-cache':'no-store',credentials:'omit',redirect:'error',signal:direct?AbortSignal.timeout(2300):controller.signal});
   if(!r.ok||(direct&&r.url!==target)||r.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error('Manifest unavailable');
   const data=await r.json();if(data?.schema!==1||!Array.isArray(data.slots)||data.slots.length>100)throw Error('Invalid manifest');
   const next=validateGalleryManifest(data,origin);
   if(direct&&(next.size!==data.slots.length||[...next.values()].some(v=>[v.desktop,v.mobile].some(u=>!u.startsWith(directManifest.replace('manifest.json','published/'))))))throw Error('Invalid direct manifest');
   // Earlier banners belonged to the retired layouts. Keep the new defaults until republished.
   for(const item of data.slots){
    if((item?.slot==='home.hero'&&item.revision<=10)||(item?.slot==='club.hero'&&item.revision<=2))next.delete(item.slot);
   }
   return next;
  };
  inflight=pick(directManifest,true).catch(()=>pick(manifestUrl,false))
    .then(next=>{const key=JSON.stringify([...next].sort(([a],[b])=>a.localeCompare(b)));clearTimeout(retryTimer);failures=0;window.dispatchEvent(new CustomEvent('foxie:startup-appearance',{detail:{slots:[...next.keys()]}}));if(key!==signature){manifest=next;signature=key;mounted?.refreshStageBackdrop();queue();}})
    .catch(()=>{clearTimeout(retryTimer);if(navigator.onLine!==false&&failures<2){const delay=[3500,12000][failures++];retryTimer=setTimeout(()=>{requestTime=0;queue();},delay);}}).finally(()=>{clearTimeout(timeout);inflight=null;});
 }
 const originals=new WeakMap(),pendingCovers=new WeakMap();
 let lastPoster;
 function applyClub(node,device){
  const tier=node.closest('[data-vk-tier],[data-roy-plan]');
  const id=tier?.dataset.vkTier||tier?.dataset.royPlan;
  const slot=id?'club.plan.'+id.toLowerCase():'club.hero';
  if(!originals.has(node))originals.set(node,node.getAttribute('src'));
  const url=manifest?.get(slot)?.[device];
  if(!url){pendingCovers.delete(node);if(node.getAttribute('src')!==originals.get(node))node.src=originals.get(node);return;}
  if(pendingCovers.get(node)===url)return;
  pendingCovers.set(node,url);
  const img=new Image();
  img.onload=()=>{if(node.isConnected&&pendingCovers.get(node)===url)node.src=url;};
  img.onerror=()=>{if(pendingCovers.get(node)===url)pendingCovers.delete(node);};
  img.src=url;
 }
 function repaint(){
  queued=false;
  const isHere=location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
  const panel=app?.querySelector('.foxie-studio-entries')?.closest('.foxie-studio-panel');
  let own=panel?.querySelector('[data-fui-studio-entry]');
  if(isHere&&!mountInterfaceEditor)void loadStudio();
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
  if((!nextHost||mountInterfaceEditor)&&nextHost!==host){
   mounted?.destroy();mounted=null;host=nextHost;
   if(host)mounted=mountInterfaceEditor(host,{...interfaceTransport(window.foxieAccount),initialSlot:'home.hero',stageBackdrop(slot,device){
    const key=slot.slice('characters.stage.'.length), fallback=window.foxieCharacterStageBackdrop?.(key);
    return {accent:fallback?.accent,url:manifest?.get('characters.scene.'+key)?.[device]||fallback?.url};
   }});
  }
  if(!app)return;
  const targets=interfaceTargets(app),d=desktop()?'desktop':'mobile';
  const world=document.documentElement.hasAttribute('data-fox-zero-world');
  const clubImages=document.querySelectorAll('.fc26 .fcBanner>img,.fc26 [data-vk-tier]>img,[data-roy-plan] .fcOffer>img');
  for(const node of clubImages)applyClub(node,d);
  if(world){
   const poster=manifest?.get('home.hero')?.[d]||'';
   if(lastPoster!==poster){lastPoster=poster;window.dispatchEvent(new CustomEvent('foxie:zero-cover',{detail:poster}));}
  }
  const appearance=manifest;
  if(priorDevice!==d || priorManifest!==appearance || priorRecheck!==recheck || targets.length!==priorTargets.length ||
     targets.some((node,i)=>node!==priorTargets[i])){
   priorTargets=targets;priorDevice=d;priorManifest=appearance;priorRecheck=recheck;
   void applyGalleryAppearance(app,appearance??new Map(),d);
  }
  if(!targets.length&&!host&&!world&&!clubImages.length)return;
  refresh();
 }
 function queue(){if(!queued){queued=true;requestAnimationFrame(repaint);}}
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./foxie-studio-workspace.css?v=desk22',import.meta.url);
 function bind(){
  new MutationObserver(queue).observe(document.documentElement,{attributes:true,attributeFilter:['data-fox-zero-world','data-fox-mobile2']});
  new MutationObserver(changes=>{
   if(changes.some(c=>Array.from(c.addedNodes).some(n=>n.nodeType===1&&(n.matches('dialog,.fcOffer')||n.querySelector('.fcOffer')))))queue();
  }).observe(document.body,{childList:true,subtree:true});
  app=document.getElementById('app');if(!app)return;observer=new MutationObserver(queue);observer.observe(app,{childList:true,subtree:true});queue();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 window.addEventListener('hashchange',queue);window.addEventListener('resize',queue);window.addEventListener('foxie:account',queue);
 window.addEventListener('foxie:studio-published',e=>{
  if(location.hash!=='#admin'||e.detail?.kind!=='interface')return;
  requestTime=0;
  if(inflight)void inflight.finally(()=>{requestTime=0;setTimeout(queue,100);});else setTimeout(queue,100);
 });
 for(const e of ['focus','online'])window.addEventListener(e,()=>{requestTime=0;failures=0;recheck++;queue();});
}
