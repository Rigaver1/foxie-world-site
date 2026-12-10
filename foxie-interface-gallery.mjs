import {getPreset, slots} from './foxie-interface-crop.mjs';
const gallerySelectors = new Map([
  ['gallery.hero','.ob-gallery .ob-banner > img'],
  ['gallery.filter.mia','.ob-gallery .ob-heroes [data-g-action="hero"][data-id="Мия"] .ob-portrait > img']
]);
const backgroundProperty = slot=>slot.startsWith('characters.scene.')?'--cu-scene':slot==='characters.quiz'?'--quiz-cover':null;
const selectorFor = slot=>gallerySelectors.get(slot) ?? (backgroundProperty(slot)?'[data-fui-bg="'+slot+'"]':'img[data-fui-image="'+slot+'"]');
const findTargets = (root,slot)=>root.querySelectorAll
 ? Array.from(root.querySelectorAll(selectorFor(slot)))
 : [root.querySelector(selectorFor(slot))].filter(Boolean);
export const interfaceTargets = root=>Object.keys(slots).flatMap(slot=>findTargets(root,slot));
const immutableKey = /^(?:\/functions\/v1\/foxie-interface)?\/foxie-interface\/published\/[a-f0-9]{64}\.webp$/;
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
      if (o?.width !== p.width || o?.height !== p.height || typeof o.url !== 'string') break;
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
const defaultAttributes = new WeakMap();
const requested = new WeakMap();
function snapshot(img,property) {
  if (!defaultAttributes.has(img)) defaultAttributes.set(img, {
    src: property?null:img.getAttribute('src'),
    property,
    position: img.style.getPropertyValue(property||'object-position'),
    priority: img.style.getPropertyPriority(property||'object-position')
  });
  return defaultAttributes.get(img);
}
function restore(img,current) {
  if (!current.property) {
    if (current.src === null) img.removeAttribute('src');
    else if (img.getAttribute('src') !== current.src) img.setAttribute('src',current.src);
  }
  const key=current.property||'object-position';
  if(current.position) img.style.setProperty(key,current.position,current.priority);
  else img.style.removeProperty(key);
}
async function decode(url) {
  const img = new Image();
  img.decoding = 'async';
  let timer;
  try {
    img.src=url;
    await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Image timed out')),22000);})]);
  } finally {clearTimeout(timer);}
}
const urlFromCss=value=>{
  const m=/^url\(\s*(?:"([^"]+)"|'([^']+)'|([^)]*))\s*\)$/.exec(value.trim());
  return m?.[1]||m?.[2]||m?.[3]?.trim()||'';
};
function publicLoadState(node,ready){
  if(ready)node.setAttribute?.('data-fui-image-ready','');
  else node.removeAttribute?.('data-fui-image-ready');
}
export async function applyGalleryAppearance(root, manifest, device, preload=decode, sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms))) {
  if (!variants.includes(device)) return 0;
  let applied = 0;
  await Promise.all(Object.keys(slots).flatMap(slot => findTargets(root,slot).map(async node => {
    const property=backgroundProperty(slot);
    const before=snapshot(node,property);
    const override=manifest.get(slot)?.[device];
    const intended=override||(property?urlFromCss(before.position):before.src);
    const previous=requested.get(node);
    if(previous?.url===intended&&previous.override===!!override&&!previous.failed)return;
    const job={url:intended,override:!!override,failed:false};
    requested.set(node,job);
    // Reveal the embedded image after a short wait even if the override is stuck.
    // Once an image is visible, a new attempt never brings the loading fox back.
    const isCurrent=()=>requested.get(node)===job&&node.isConnected&&findTargets(root,slot).includes(node);
    const reveal=()=>{if(isCurrent())publicLoadState(node,true);};
    node.removeAttribute?.('data-fui-image-error');
    if(!override){
      if(intended)try{await preload(intended);}catch{if(isCurrent()){job.failed=true;node.setAttribute?.('data-fui-image-error','');}return;}
      if(isCurrent()){restore(node,before);reveal();applied++;}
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
