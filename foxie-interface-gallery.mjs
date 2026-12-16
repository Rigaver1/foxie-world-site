import {outputFrame} from './foxie-interface-zone.mjs?v=max1';
import {getPreset, slots} from './foxie-interface-crop.mjs?v=heroes8a';
const gallerySelectors = new Map([
  ['gallery.hero','.ob-gallery .ob-banner > img'],
  ['gallery.filter.mia','.ob-gallery .ob-heroes [data-g-action="hero"][data-id="Мия"] .ob-portrait > img']
]);
const heroFallback=slot=>{
 const match=/^(gallery\.filter|home\.heroines|characters\.(?:stage|scene|profile|roster|compare)|feed\.author)\.(ayame|alice|si)$/.exec(slot);
 if(!match)return null;
 const icon=/^(?:gallery\.filter|characters\.roster|feed\.author)$/.test(match[1]);
 return './assets/heroines/'+match[2]+(icon?'-icon':'')+'.webp';
};
const backgroundProperty = slot=>slot.startsWith('characters.scene.')?'--cu-scene':slot==='characters.quiz'?'--quiz-cover':null;
const selectorFor = slot=>gallerySelectors.get(slot) ?? (backgroundProperty(slot)?'[data-fui-bg="'+slot+'"]':'img[data-fui-image="'+slot+'"]');
const findTargets = (root,slot)=>root.querySelectorAll
 ? Array.from(root.querySelectorAll(selectorFor(slot)))
 : [root.querySelector(selectorFor(slot))].filter(Boolean);
export const interfaceTargets = root=>Object.keys(slots).flatMap(slot=>findTargets(root,slot));
const immutableKey = /^(?:\/functions\/v1\/foxie-interface)?\/foxie-interface\/published\/[a-f0-9]{64}\.webp$/;
const blankImage='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const directPhotos='https://storage.yandexcloud.net/miafan-public-interface/foxie-interface/published/';
const directKey=/^[a-f0-9]{64}\.webp$/;
const variants = ['desktop','mobile'];
export function validateGalleryManifest(raw, mediaOrigin) {
  const valid = new Map();
  if (raw?.schema !== 1 || !Array.isArray(raw.slots) || raw.slots.length > 100) return valid;
  const duplicate = new Set();
  for (const entry of raw.slots) {
    if (!Object.hasOwn(slots,entry?.slot)) continue;
    if (duplicate.has(entry.slot)) {valid.delete(entry.slot); continue;}
    duplicate.add(entry.slot);
    if (!entry || !Number.isSafeInteger(entry.revision) || entry.revision < 1 ||
        entry.status !== 'published') continue;
    const safe = {};
    for (const device of variants) {
      const o = entry.variants?.[device];
      const p = getPreset(entry.slot,device);
      const frame=outputFrame(entry.slot,device,p);
      if(!o||o.width!==p.width||(o.height!==p.height&&o.height!==frame.height)||typeof o.url!=='string')break;
      try {
        const u = new URL(o.url);
        if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||
           !((u.origin===mediaOrigin&&immutableKey.test(u.pathname))||(u.href.startsWith(directPhotos)&&directKey.test(u.href.slice(directPhotos.length))))) break;
        safe[device]=u.href;
      } catch { break; }
    }
    if (safe.desktop && safe.mobile) valid.set(entry.slot,Object.freeze(safe));
  }
  return valid;
}
const requested = new WeakMap();
async function decode(url) {
  const img = new Image();
  img.decoding = 'async';
  let timer;
  try {
    img.src=url;
    await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Image timed out')),22000);})]);
  } finally {clearTimeout(timer);}
}
function publicLoadState(node,ready){
  if(ready)node.setAttribute?.('data-fui-image-ready','');
  else node.removeAttribute?.('data-fui-image-ready');
}
export async function applyGalleryAppearance(root, manifest, device, preload=decode, sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms))) {
  if (!variants.includes(device)) return 0;
  let applied = 0;
  await Promise.all(Object.keys(slots).flatMap(slot => findTargets(root,slot).map(async node => {
    const property=backgroundProperty(slot);
    const override=manifest.get(slot)?.[device]||heroFallback(slot);
    const intended=override||null;
    const previous=requested.get(node);
    if(previous?.url===intended&&previous.override===!!override&&!previous.failed)return;
    const job={url:intended,override:!!override,failed:false};
    requested.set(node,job);
    const isCurrent=()=>requested.get(node)===job&&node.isConnected&&findTargets(root,slot).includes(node);
    const reveal=()=>{if(isCurrent())publicLoadState(node,true);};
    node.removeAttribute?.('data-fui-image-error');
    if(!override){
      if(isCurrent()){
        if(property)node.style.removeProperty(property);
        else if(node.getAttribute('src')!==blankImage)node.setAttribute('src',blankImage);
        node.style.removeProperty(property||'object-position');
        publicLoadState(node,false);
      }
      return;
    }
    try {
      if(!intended)return;
      for(let attempt=0;attempt<2&&isCurrent();attempt++){
        try {
          await preload(intended);
          if(!isCurrent())return;
          if(property)node.style.setProperty(property,`url("${intended}")`);
          else {
            if(node.getAttribute('src')!==intended)node.setAttribute('src',intended);
            node.style.setProperty('object-position','center');
          }
          reveal();applied++;
          return;
        }catch{
          if(!isCurrent())return;
          if(!attempt)await sleep(250);
        }
      }
      job.failed=true;
    }finally{
      if(job.failed&&isCurrent())node.setAttribute?.('data-fui-image-error','');
    }
  })));
  return applied;
}
