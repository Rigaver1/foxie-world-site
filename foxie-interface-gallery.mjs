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
        if(u.protocol!=='https:'||u.origin!==mediaOrigin||u.username||u.password||u.search||u.hash||
           !immutableKey.test(u.pathname)) break;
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
  const test = new Image();
  test.decoding = 'async';
  test.src = url;
  await test.decode();
}
export async function applyGalleryAppearance(root, manifest, device, preload=decode) {
  if (!variants.includes(device)) return 0;
  let applied = 0;
  await Promise.all(Object.keys(slots).flatMap(slot => findTargets(root,slot).map(async img => {
    const property = backgroundProperty(slot);
    const before = snapshot(img, property);
    const target = manifest.get(slot)?.[device];
    const generation = Symbol();
    requested.set(img,generation);
    if (!target) {restore(img,before); return;}
    if (property ? img.style.getPropertyValue(property)===`url("${target}")` : img.getAttribute('src')===target) return;
    try { await preload(target); }
    catch {
      if (requested.get(img) === generation && img.isConnected) restore(img,before);
      return;
    }
    if (requested.get(img) !== generation || !img.isConnected || !findTargets(root,slot).includes(img)) return;
    if (property) img.style.setProperty(property,`url("${target}")`);
    else {
      if (img.getAttribute('src') !== target) img.setAttribute('src',target);
      img.style.setProperty('object-position','center');
    }
    applied++;
  })));
  return applied;
}
