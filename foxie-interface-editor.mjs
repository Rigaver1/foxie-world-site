import {slots, getPreset, normalizeView, dragView, zoomView, pixelRect} from './foxie-interface-crop.mjs';

const devices = ['desktop','mobile'];
export const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const supported = new Set(['image/png','image/jpeg','image/webp']);
export function makeCropSession(slot, width, height, saved={}) {
  const size = Object.freeze({width,height});
  const initial = device => normalizeView(size,slot,device,saved[device]||{});
  const views = {desktop:initial('desktop'), mobile:initial('mobile')};
  const get = d => {getPreset(slot,d);return views[d];};
  const set = (d, v) => {getPreset(slot,d);views[d]=v;return snapshot(d);};
  const snapshot = d => {const {x,y,zoom,rect}=get(d);return {x,y,zoom,rect:{...rect}};};
  return Object.freeze({
    size, view:snapshot,
    reset:d=>set(d,normalizeView(size,slot,d)),
    drag:(d,dx,dy,w,h)=>set(d,dragView(size,slot,d,get(d),dx,dy,w,h)),
    zoom:(d,scale,ax,ay)=>set(d,zoomView(size,slot,d,get(d),scale,ax,ay)),
    save:()=>Object.fromEntries(devices.map(d=>{const {x,y,zoom}=snapshot(d);return [d,{x,y,zoom}];}))
  });
}
const canvasBlob = (canvas,mime,quality) => new Promise((resolve,reject) => {
  canvas.toBlob(b => {
    if(!b || b.type!==mime) {reject(new Error('Браузер не смог подготовить изображение'));return;}
    resolve(b);
  },mime,quality);
});
function draw(canvas, image, size, view) {
  const r = pixelRect(size,view.rect);
  const c = canvas.getContext('2d',{alpha:true});
  if(!c)throw new Error('Предпросмотр недоступен в этом браузере');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.imageSmoothingQuality='high';
  c.drawImage(image,r.x,r.y,r.width,r.height,0,0,canvas.width,canvas.height);
}
const defaultDecode = async file => createImageBitmap(file,{imageOrientation:'from-image'});
export async function inspectSource(blob) {
  if(!blob || !supported.has(blob.type) || blob.size<20 || blob.size>MAX_SOURCE_BYTES) {
    throw new Error('Выберите PNG, JPEG или WebP до 8 МБ');
  }
  const b = new Uint8Array(await blob.slice(0,20).arrayBuffer());
  const magic = blob.type==='image/png' ? [137,80,78,71,13,10,26,10] :
    blob.type==='image/jpeg' ? [255,216,255] : [82,73,70,70];
  if(!magic.every((v,i)=>b[i]===v) || blob.type==='image/webp' &&
    ![87,69,66,80].every((v,i)=>b[i+8]===v)) throw new Error('Файл не соответствует указанному формату');
}
export function mountInterfaceEditor(host, options={}) {
  if (!host?.ownerDocument) throw new TypeError('Не найден контейнер редактора');
  const doc = host.ownerDocument;
  const abort = new (doc.defaultView?.AbortController ?? AbortController)();
  const listen = (e,k,fn) => e.addEventListener(k,fn,{signal:abort.signal});
  const groups = [['home','Главная'],['feed','Лента'],['gallery','Галерея'],['characters','Героини'],['shop','Магазин'],['club','FOXIE CLUB'],['manga','Манга']];
  const picked = options.initialSlot ?? 'gallery.hero';
  const initialSlot = Object.hasOwn(slots,picked) ? picked : 'gallery.hero';
  const choices = groups.map(([route,label])=>`<optgroup label="${label}">${Object.entries(slots).filter(([,p])=>p.route===route)
    .map(([key,p])=>`<option value="${key}"${key===initialSlot?' selected':''}>${p.label}</option>`).join('')}</optgroup>`).join('');
  host.innerHTML = `<section class="fui-editor" aria-label="Интерфейс сайта"><h2>Интерфейс</h2>
  <div class="fui-layout"><fieldset><legend>Изображения сайта</legend>
  <label>Место<select data-fui-slot>${choices}</select></label>
  <label>Новое изображение<input type="file" accept="image/png,image/jpeg,image/webp" data-fui-file></label>
  <div role="group" aria-label="Версия сайта"><button type="button" data-fui-device="desktop" aria-pressed="true">ПК</button>
  <button type="button" data-fui-device="mobile" aria-pressed="false">Телефон</button></div></fieldset>
  <div><p data-fui-label></p><canvas tabindex="0" data-fui-preview aria-label="Кадр изображения. Стрелки перемещают, плюс и минус приближают." hidden></canvas>
  <p data-fui-note></p>
  <label>Приближение <input data-fui-zoom type="range" min="1" max="5" step="0.05" value="1" disabled></label>
  <button type="button" data-fui-reset disabled>Сбросить кадр</button>
  <button type="button" data-fui-save hidden>Сохранить черновик</button>
  <button type="button" data-fui-publish hidden>Опубликовать</button>
  <button type="button" data-fui-revert hidden>Вернуть исходное</button>
  <button type="button" data-fui-rollback hidden>Откатить замену</button>
  <p data-fui-status role="status" aria-live="polite"></p></div></div></section>`;
  const q = key => host.querySelector('[data-fui-'+key+']');
  const canvas = q('preview'), zoom = q('zoom'), file = q('file'), select = q('slot');
  let device = 'desktop', slot = initialSlot, loaded = null, pending = false, loading = false;
  let generation = 0, destroyed = false;
  const sessions = new Map(), pointers = new Map(), states = new Map();
  const state = () => states.get(slot) ?? options.snapshot?.(slot) ?? {revision:0,published:false,rollback:false};
  const status = msg => {if(!destroyed)q('status').textContent=msg;};
  const mark = (btn,label) => {btn.hidden=!options[label];};
  for (const [k,v] of [['save','save'],['publish','publish'],['revert','restore'],['rollback','rollback']])mark(q(k),v);
  function paint() {
    const p = getPreset(slot,device), isCircle = p.shape==='circle';
    canvas.hidden=!loaded;
    canvas.classList.toggle('fui-circle',isCircle);
    canvas.classList.toggle('fui-phone',device==='mobile');
    q('label').textContent=slots[slot].label+' · '+(device==='desktop'?'ПК':'Телефон');
    q('note').textContent = loaded ? '' : 'Выберите изображение, чтобы настроить кадр.';
    const view = loaded?.crop.view(device);
    if(loaded && view) {
      const px=pixelRect(loaded.crop.size,view.rect);
      q('note').textContent = px.width < p.width || px.height < p.height ? 'Этот кадр меньше рекомендуемого разрешения.' : '';
      const factor = Math.min(1,960/p.width);
      const width=Math.round(p.width*factor),height=Math.round(p.height*factor);
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      draw(canvas,loaded.image,loaded.crop.size,view);
    }
    file.disabled=select.disabled=pending;
    zoom.value=view?.zoom??1;
    zoom.disabled=q('reset').disabled=q('save').disabled=q('publish').disabled=pending||loading||!loaded;
    q('revert').disabled=pending||loading||!state().published;
    q('rollback').disabled=pending||loading||!state().rollback;
    host.querySelectorAll('[data-fui-device]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fuiDevice===device)));
  }
  const closeImage = img => img?.close?.();
  async function load(source,saved) {
    if(pending||destroyed)return false;
    const thisSlot=slot, stamp=++generation;
    loading=true;paint();
    status('Готовлю предпросмотр…');
    let image;
    try {
      await inspectSource(source);
      image = await (options.decode ?? defaultDecode)(source);
      if(stamp!==generation || thisSlot!==slot || destroyed) {closeImage(image);return false;}
      const crop = makeCropSession(slot,image.width,image.height,saved);
      closeImage(loaded?.image);
      loaded={source,crop,image};sessions.set(slot,loaded);
      paint();status('Кадры ещё не опубликованы.');return true;
    } catch (e) {
      closeImage(image);
      if(!destroyed && stamp===generation)status(e.message||'Не удалось открыть изображение.');
      return false;
    } finally {if(!destroyed&&stamp===generation){loading=false;paint();}}
  }
  listen(file,'change',()=>{const source=file.files?.[0];file.value='';if(source)void load(source);});
  async function fetchSlot() {
    if(!options.read||loaded)return;
    const id=slot, stamp=generation;
    try {
      const server=await options.read(id);
      if(destroyed||stamp!==generation||id!==slot)return;
      states.set(id,server);paint();
      if(server.crops&&options.readSource){
        const source=await options.readSource(id);
        if(!destroyed&&stamp===generation&&id===slot)await load(source,server.crops);
      }
    } catch { if(!destroyed&&stamp===generation)status('Не удалось получить сохранённый кадр.'); }
  }
  listen(select,'change',()=>{if(!Object.hasOwn(slots,select.value))return;++generation;loading=false;slot=select.value;pointers.clear();loaded=sessions.get(slot)||null;status('');paint();void fetchSlot();});
  host.querySelectorAll('[data-fui-device]').forEach(b=>listen(b,'click',()=>{device=b.dataset.fuiDevice;pointers.clear();paint();}));
  listen(zoom,'input',()=>{if(loaded&&!pending){loaded.crop.zoom(device,Number(zoom.value));paint();}});
  listen(q('reset'),'click',()=>{loaded?.crop.reset(device);paint();});
  function shift(dx,dy,rect=canvas.getBoundingClientRect()) {
    if(loaded&&!pending&&rect.width>0&&rect.height>0){
      loaded.crop.drag(device,dx,dy,rect.width,rect.height);paint();
    }
  }
  listen(canvas,'keydown',e=>{
    if(!loaded||pending)return;
    const offsets={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]};
    if(offsets[e.key]){e.preventDefault();shift(...offsets[e.key]);}
    else if(['+','=','-'].includes(e.key)){e.preventDefault();loaded.crop.zoom(device,loaded.crop.view(device).zoom+(e.key==='-'?-.1:.1));paint();}
  });
  const point=e=>({x:e.clientX,y:e.clientY});
  listen(canvas,'pointerdown',e=>{if(loaded&&!pending&&e.button===0&&pointers.size<2){pointers.set(e.pointerId,point(e));canvas.setPointerCapture?.(e.pointerId);}});
  for(const key of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,key,e=>pointers.delete(e.pointerId));
  listen(canvas,'pointermove',e=>{
    const before=pointers.get(e.pointerId); if(!before||!loaded||pending)return;
    const after=point(e), rect=canvas.getBoundingClientRect();
    const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];
    pointers.set(e.pointerId,after);
    if(!other){shift(after.x-before.x,after.y-before.y,rect);return;}
    const len=Math.hypot(before.x-other.x,before.y-other.y);
    if(len<5||!rect.width||!rect.height)return;
    const scale=Math.hypot(after.x-other.x,after.y-other.y)/len;
    const x=((before.x+other.x)/2-rect.x)/rect.width,y=((before.y+other.y)/2-rect.y)/rect.height;
    loaded.crop.zoom(device,loaded.crop.view(device).zoom*scale,x,y);
    shift((after.x-before.x)/2,(after.y-before.y)/2,rect);
  });
  async function act(key) {
    if(pending||loading||destroyed||!options[key])return;
    if((key==='save'||key==='publish')&&!loaded)return;
    pending=true; pointers.clear(); paint();status(key==='publish'?'Подготавливаю два кадра к публикации…':'Сохраняю…');
    try {
      const before=state(), request={slot,expectedRevision:before.revision};
      if(key==='save'||key==='publish'){
        request.source=loaded.source;
        request.views=loaded.crop.save();
        request.onProgress=(sent,total)=>{
          if(total>0&&sent>=total){status('Файл отправлен. Сервер проверяет запись…');return;}
          if(total>0)status('Загружаю изображение: '+Math.min(99,Math.floor(100*sent/total))+'%');
          else status('Загружаю изображение…');
        };
      }
      if(key==='publish'){
        request.variants={};
        for(const d of devices) {
          const p=getPreset(slot,d), c=doc.createElement('canvas');
          c.width=p.width;c.height=p.height;
          draw(c,loaded.image,loaded.crop.size,loaded.crop.view(d));
          request.variants[d]=await canvasBlob(c,'image/webp',.88);
        }
      }
      const result=await options[key](request);
      if(!Number.isSafeInteger(result?.revision)||result.revision<=before.revision)throw new Error('Сервер не подтвердил новую версию. Обновите состояние редактора.');
      states.set(slot,{revision:result.revision,published:result.published===true,rollback:result.rollback===true});
      if(key==='restore'||key==='rollback') {closeImage(loaded?.image); sessions.delete(slot);loaded=null;}
      status({publish:'Опубликовано.', save:'Черновик сохранён.',restore:'Исходное оформление восстановлено.',rollback:'Восстановлена предыдущая версия.'}[key]);
    } catch(e) {status(e.message||'Не удалось сохранить. Кадры не потеряны.');}
    finally {pending=false;if(!destroyed)paint();}
  }
  for(const [k,v] of [['save','save'],['publish','publish'],['revert','restore'],['rollback','rollback']])listen(q(k),'click',()=>void act(v));
  paint();void fetchSlot();
  return Object.freeze({load,destroy(){destroyed=true;++generation;abort.abort();pointers.clear();for(const val of sessions.values())closeImage(val.image);sessions.clear();host.replaceChildren();}});
}
