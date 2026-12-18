import {slots, getPreset, normalizeView, pixelRect} from './foxie-interface-crop.mjs?v=sion1';
import {siteImageFrame,centeredCover,projectBox,imageBox,frameCenter,outputFrame,normalizeFrameView} from './foxie-interface-zone.mjs?v=max1';

import {isStageSlot,makeStageSession,checkStageSource,drawStage} from './foxie-interface-stage.mjs?v=heroes8a';

const devices = ['desktop','mobile'];
export const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const supported = new Set(['image/png','image/jpeg','image/webp']);
export function makeCropSession(slot, width, height, saved={}) {
  const size = Object.freeze({width,height});
  const target=d=>outputFrame(slot,d,getPreset(slot,d));
  const norm=(d,v={})=>target(d).frame===2?normalizeFrameView(size,target(d),v):normalizeView(size,slot,d,v);
  const initial = d => {
    const old=saved?.[d];
    if(!old||target(d).frame!==2||old.frame===2)return norm(d,old);
    const previous=normalizeView(size,slot,d,old),p=target(d);
    const visible=centeredCover(previous.rect,size,p.width/p.height),c=frameCenter(visible);
    // Translate old drafts without changing their visible composition.
    return norm(d,{...c,zoom:norm(d).rect.width/visible.width});
  };
  const views=Object.fromEntries(devices.map(d=>[d,initial(d)]));
  const get=d=>{getPreset(slot,d);return views[d];};
  const snapshot=d=>({...get(d),rect:{...get(d).rect}});
  const set=(d,v)=>{views[d]=v;return snapshot(d);};
  return Object.freeze({
    size,view:snapshot,
    position:(d,x,y,zoom=get(d).zoom)=>set(d,norm(d,{x,y,zoom})),
    reset:d=>set(d,norm(d)),
    drag:(d,dx,dy,w,h,visible=get(d).rect)=>{
      const v=get(d);
      return set(d,norm(d,{x:v.x-dx/w*visible.width,y:v.y-dy/h*visible.height,zoom:v.zoom}));
    },
    zoom:(d,scale,ax=.5,ay=.5)=>{
      const v=get(d),next=norm(d,{...v,zoom:scale});
      return set(d,norm(d,{x:v.x+(ax-.5)*(v.rect.width-next.rect.width),y:v.y+(ay-.5)*(v.rect.height-next.rect.height),zoom:next.zoom}));
    },
    save:()=>Object.fromEntries(devices.map(d=>{const {x,y,zoom}=get(d);return [d,{x,y,zoom,...(target(d).frame===2?{frame:2}:{})}];}))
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
// The storage registry keeps old IDs for existing manifests and saved drafts.
// Only current public image placements belong in the picker.
const interfaceSections=[
  ['home','Zero · стартовая страница'],['feed','Лента'],['gallery','Галерея'],['characters','Героини'],
  ['manga','Манга'],['shop','Магазин'],['club','Foxy Club']
];
const dormantPlaces=new Set(['home.collections','home.manga','home.studio','feed.hero','club.experience.products','club.vault','club.lounge']);
const sharedPromoRoutes=new Set(['feed','gallery','characters','manga','shop']);
const featuredPlaces={
  home:['home.hero'],
  feed:['feed.studio'],
  gallery:['gallery.hero','gallery.filter.mia'],
  characters:['characters.stage.mia','characters.scene.mia'],
  club:['club.hero','club.plan.basic','club.plan.premium','club.plan.vip']
};
const placeLabels={
  'home.hero':'Zero · обложка до запуска видео',
  'club.hero':'Foxy Club · обложка с лепестками',
  'club.plan.basic':'Basic · карточка и окно «Подробнее»',
  'club.plan.premium':'Premium · карточка и окно «Подробнее»',
  'club.plan.vip':'VIP · карточка и окно «Подробнее»',
  'home.story':'Карточка манги · если нет рекомендованной главы',
  'home.library':'Библиотека · запасная иллюстрация на ПК',
  'club.experience.arts':'Карточка каталога · Иллюстрации',
  'club.experience.chapters':'Карточка каталога · Манга и комиксы',
  'club.experience.collections':'Карточка каталога · Коллекции',
  'club.promo':'Общий баннер FOXIE CLUB'
};
// Separate the characters landing scene from the individual profile pages.
const heroPlaceGroups=[
  ['Витрина героинь',id=>/^characters\.(stage|scene|roster)\./.test(id)],
  ['Профили героинь',id=>id.startsWith('characters.profile.')],
  ['Сравнение и тест · ПК',id=>id==='characters.quiz'||id.startsWith('characters.compare.')],
  ['Рекомендации · телефон',id=>id.startsWith('characters.pick.')],
  ['Общие изображения',()=>true]
];
function interfacePlaces(route){
  if(route==='home')return [['home.hero',slots['home.hero']]];
  const featured=featuredPlaces[route]||[];
  const eligible=Object.entries(slots).filter(([id,p])=>p.route===route&&id!=='club.promo'&&!dormantPlaces.has(id));
  const places=[...featured.map(id=>[id,slots[id]]),...eligible.filter(([id])=>!featured.includes(id))];
  if(sharedPromoRoutes.has(route))places.push(['club.promo',slots['club.promo']]);
  return places;
}
const placeLabel=(id,p)=>placeLabels[id]||p.label;
export function mountInterfaceEditor(host, options={}) {
  if (!host?.ownerDocument) throw new TypeError('Не найден контейнер редактора');
  const doc = host.ownerDocument;
  const abort = new (doc.defaultView?.AbortController ?? AbortController)();
  const listen = (e,k,fn) => e.addEventListener(k,fn,{signal:abort.signal});
  const picked = options.initialSlot ?? 'home.hero';
  const requestedSection=Object.hasOwn(slots,picked)?slots[picked].route:'home';
  const initialSection=interfaceSections.some(([route])=>route===requestedSection)?requestedSection:'home';
  const initialChoices=interfacePlaces(initialSection);
  const initialSlot=initialChoices.some(([id])=>id===picked)?picked:initialChoices[0][0];
  host.innerHTML = `<section class="fui-editor" aria-label="Интерфейс сайта"><h2>Интерфейс</h2>
  <div class="fui-layout"><fieldset><legend>Изображения сайта</legend>
  <label>Раздел сайта<select data-fui-section aria-label="Раздел сайта">${interfaceSections.map(([route,label])=>`<option value="${route}"${route===initialSection?' selected':''}>${label}</option>`).join('')}</select></label>
  <label>Место<select data-fui-slot aria-label="Место" aria-describedby="fui-place-note"></select></label>
  <small id="fui-place-note" data-fui-place-note hidden></small>
  <label>Новое изображение<input type="file" accept="image/png,image/jpeg,image/webp" data-fui-file></label>
  <div role="group" aria-label="Версия сайта"><button type="button" data-fui-device="desktop" aria-pressed="true">ПК</button>
  <button type="button" data-fui-device="mobile" aria-pressed="false">Телефон</button></div></fieldset>
  <div class="fui-workspace"><p class="fui-title" data-fui-label></p>
  <div class="fui-zone-panel" data-fui-zone-panel hidden><strong>Зона на исходном изображении</strong>
    <p>Двигай рамку по исходнику или выбери точку касанием. Потяни за угол, чтобы приблизить или отдалить. Розовая рамка показывает, что видно на сайте.</p>
    <canvas tabindex="0" data-fui-zone width="800" height="510" aria-label="Выбор зоны. Стрелки двигают рамку, плюс и минус меняют масштаб."></canvas>
  </div>
  <div class="fui-preview-panel"><strong data-fui-preview-title>Предпросмотр кадра</strong>
    <label data-fui-width-field hidden>Ширина окна ПК <output data-fui-width-value>1348 px</output>
      <input data-fui-width type="range" min="960" max="1920" step="4" value="1348"></label>
    <div data-fui-scene-preview><canvas tabindex="0" data-fui-preview aria-label="Кадр изображения. Стрелки перемещают, плюс и минус приближают." hidden></canvas></div>
    <p data-fui-frame-info hidden></p><p data-fui-note></p>
  </div>
  <div class="fui-crop-controls">
    <label>Приближение <output data-fui-percent>100%</output><input data-fui-zoom type="range" min="1" max="5" step="0.05" value="1" disabled></label>
    <div class="fui-actions"><button type="button" data-fui-center disabled>По центру</button><button type="button" data-fui-reset disabled>Максимум изображения</button></div><div class="fui-actions" data-fui-pan role="group" aria-label="Сдвинуть рамку"><button type="button" data-pan="-1,0" aria-label="Сдвинуть рамку влево">←</button><button type="button" data-pan="0,-1" aria-label="Сдвинуть рамку вверх">↑</button><button type="button" data-pan="0,1" aria-label="Сдвинуть рамку вниз">↓</button><button type="button" data-pan="1,0" aria-label="Сдвинуть рамку вправо">→</button></div>
  </div><div class="fui-actions fui-publish-actions">
  <button type="button" data-fui-save hidden>Сохранить черновик</button>
  <button type="button" data-fui-publish hidden>Опубликовать</button>
  <button type="button" data-fui-revert hidden>Вернуть исходное</button>
  <button type="button" data-fui-rollback hidden>Откатить замену</button>
  </div><p data-fui-status role="status" aria-live="polite"></p></div></div></section>`;
  const q = key => host.querySelector('[data-fui-'+key+']');
  const canvas = q('preview'), zone=q('zone'), widthControl=q('width'), zoom = q('zoom'), file = q('file'), select = q('slot'), sectionSelect=q('section');
  let section=initialSection, sectionChoices=initialChoices;
  const movie=doc.createElement('section');
  movie.style.cssText='padding:16px;margin-block:14px;background:#ffffff09;border:1px solid #ffffff24;border-radius:16px;display:grid;gap:12px';
  movie.innerHTML=`<h3>Zero · видео</h3><p>Общий ролик для телефона и ПК. MP4 (H.264), до 32 МБ. Видео будет доступно всем посетителям. Обложка настраивается отдельно ниже.</p>
   <video controls muted playsinline preload="none" style="width:100%;max-height:300px;background:#100e18;border-radius:12px"></video>
   <input type="file" accept="video/mp4" aria-label="Выбрать видео Zero">
   <button type="button" disabled>Опубликовать видео</button><button type="button">Вернуть исходное видео</button><small role="status"></small>`;
  sectionSelect.closest('label').after(movie);
  const clip=movie.querySelector('video'),picker=movie.querySelector('input'),[publishClip,resetClip]=movie.querySelectorAll('button'),note=movie.querySelector('small');
  let localURL='',readyClip=false,busyClip=false;
  const setMovie=()=>{clip.src=window.FoxieZeroMedia?.current?.()||'./zero/assets/mia-world.mp4';};
  setMovie();
  function discardClip(){if(localURL)URL.revokeObjectURL(localURL);localURL='';readyClip=false;publishClip.disabled=true;}
  abort.signal.addEventListener('abort',()=>{clip.pause();discardClip();});
  listen(picker,'change',()=>{
   discardClip();const f=picker.files[0];
   if(!f||f.type!=='video/mp4'||!f.size||f.size>33554432){setMovie();note.textContent='Выбери MP4 до 32 МБ.';return;}
   localURL=URL.createObjectURL(f);clip.src=localURL;clip.preload='auto';clip.load();note.textContent='Проверяю видео…';
  });
  listen(clip,'loadeddata',()=>{
   if(!localURL||clip.currentSrc!==localURL||!clip.videoWidth||!Number.isFinite(clip.duration))return;
   readyClip=true;publishClip.disabled=busyClip;note.textContent='Предпросмотр · '+clip.videoWidth+' × '+clip.videoHeight+' · '+Math.ceil(clip.duration)+' с';
  });
  listen(clip,'error',()=>{if(localURL){readyClip=false;publishClip.disabled=true;note.textContent='Не удалось воспроизвести MP4.';}});
  listen(window,'foxie:zero-media',()=>{if(!localURL)setMovie();});
  async function saveClip(reset){
   if(busyClip||(!reset&&!readyClip))return;
   if(reset&&!window.confirm('Вернуть исходное видео Мии на Zero?'))return;
   busyClip=true;picker.disabled=publishClip.disabled=resetClip.disabled=true;
   note.textContent='Публикую…';
   try{
    const result=await window.foxieAccount.publishZeroVideo(reset?null:picker.files[0]);
    window.FoxieZeroMedia?.apply(result.file);
    discardClip();picker.value='';setMovie();note.textContent=reset?'Исходное видео восстановлено.':'Видео опубликовано на Zero.';
   }catch(error){note.textContent=error.message||'Ошибка публикации.';}
   finally{busyClip=false;picker.disabled=resetClip.disabled=false;publishClip.disabled=!readyClip;}
  }
  listen(publishClip,'click',()=>saveClip(false));listen(resetClip,'click',()=>saveClip(true));
  const lastPlace=new Map([[section,initialSlot]]);
  let device = 'desktop', slot = initialSlot, loaded = null, pending = false, loading = false;
  let generation = 0, destroyed = false, zoneGesture=null;
  const previewFrame=()=>siteImageFrame(slot,device,Number(widthControl.value));
  const scene=q('scene-preview');
  const visibleRect=(view,frame=previewFrame())=>frame?centeredCover(view.rect,loaded.crop.size,frame.ratio):view.rect;
  const stageMode=()=>isStageSlot(slot);
  let sceneKey='';
  const sessions = new Map(), pointers = new Map(), states = new Map();
  const state = () => states.get(slot) ?? options.snapshot?.(slot) ?? {revision:0,published:false,rollback:false};
  const status = msg => {if(!destroyed)q('status').textContent=msg;};
  function paintPlaces(){
    const makeOption=([id,p])=>{
      const option=doc.createElement('option');
      option.value=id;option.textContent=placeLabel(id,p);
      return option;
    };
    if(section==='characters'){
      const remaining=new Map(sectionChoices);
      const groups=[];
      for(const [label,contains] of heroPlaceGroups){
        const group=doc.createElement('optgroup');group.label=label;
        for(const [id,p] of remaining)if(contains(id)){
          group.append(makeOption([id,p]));remaining.delete(id);
        }
        if(group.children.length)groups.push(group);
      }
      select.replaceChildren(...groups);
    }else select.replaceChildren(...sectionChoices.map(makeOption));
    select.value=slot;
  }
  const mark = (btn,label) => {btn.hidden=!options[label];};
  for (const [k,v] of [['save','save'],['publish','publish'],['revert','restore'],['rollback','rollback']])mark(q(k),v);
  function drawZone(saved,visible,circle){
    const c=zone.getContext('2d',{alpha:true});
    if(!c||typeof c.fillRect!=='function')return;
    const source=loaded.crop.size;
    const zoneHeight=Math.round(zone.width/Math.min(1.75,Math.max(.92,source.width/source.height)));
    if(zone.height!==zoneHeight)zone.height=zoneHeight;
    const box=imageBox(source.width,source.height,zone.width,zone.height);
    const crop=projectBox(saved,box), target=projectBox(visible,box);
    c.clearRect(0,0,zone.width,zone.height);
    c.drawImage(loaded.image,box.x,box.y,box.width,box.height);
    c.fillStyle='rgba(12,9,18,.65)';
    if(circle&&typeof c.ellipse==='function'){
      c.beginPath();c.rect(box.x,box.y,box.width,box.height);
      c.ellipse(target.x+target.width/2,target.y+target.height/2,target.width/2,target.height/2,0,0,Math.PI*2);c.fill('evenodd');
    }else{
      c.fillRect(box.x,box.y,box.width,target.y-box.y);
      c.fillRect(box.x,target.y+target.height,box.width,box.y+box.height-target.y-target.height);
      c.fillRect(box.x,target.y,target.x-box.x,target.height);
      c.fillRect(target.x+target.width,target.y,box.x+box.width-target.x-target.width,target.height);
    }
    c.strokeStyle='#ffdded';c.lineWidth=1;c.setLineDash([6,4]);c.strokeRect(crop.x,crop.y,crop.width,crop.height);c.setLineDash([]);
    c.lineWidth=3;c.strokeStyle='#ff77b7';
    if(circle&&typeof c.ellipse==='function'){
      c.beginPath();c.ellipse(target.x+target.width/2,target.y+target.height/2,target.width/2,target.height/2,0,0,Math.PI*2);c.stroke();
    }else c.strokeRect(target.x,target.y,target.width,target.height);
    c.fillStyle='#ff77b7';
    for (const x of [target.x,target.x+target.width])for(const y of [target.y,target.y+target.height])c.fillRect(x-5,y-5,10,10);
  }
  function paint() {
    movie.style.display=section==='home'?'grid':'none';
    if(section!=='home'&&!clip.paused)clip.pause();
    const stage=stageMode();
    const p = getPreset(slot,device), isCircle = p.shape==='circle';
    canvas.hidden=!loaded;
    canvas.classList.toggle('fui-circle',isCircle);
    canvas.classList.toggle('fui-phone',device==='mobile');
    q('label').textContent=placeLabel(slot,slots[slot])+' · '+(device==='desktop'?'ПК':'Телефон');
    q('note').textContent = loaded ? '' : 'Выберите изображение, чтобы настроить кадр.';
    const view = loaded?.crop.view(device);
    scene.classList.toggle('fui-stage-preview',stage&&!!loaded);
    scene.dataset.device=device;
    file.accept=stage?'image/png,image/webp':'image/png,image/jpeg,image/webp';
    zoom.min=stage?'50':'1';zoom.max=stage?'100':outputFrame(slot,device,p).frame===2?'10':'5';zoom.step=stage?'1':'0.05';
    if(stage&&loaded&&view){
      const look=options.stageBackdrop?.(slot,device);
      const key=slot+'|'+device+'|'+(look?.url||'');
      if(sceneKey!==key){
        sceneKey=key;scene.style.setProperty('--fui-stage-accent',look?.accent||'#ed91bb');
        if(look?.url)scene.style.setProperty('--fui-stage-backdrop','url("'+look.url+'")');
        else scene.style.removeProperty('--fui-stage-backdrop');
      }
      canvas.classList.remove('fui-home-pc');
      if(canvas.width!==p.width)canvas.width=p.width;
      if(canvas.height!==p.height)canvas.height=p.height;
      drawStage(canvas,loaded.image,view);
      q('preview-title').textContent='Фигура на сцене · '+(device==='desktop'?'ПК':'Телефон');
      q('note').textContent='Передвигай фигуру и меняй масштаб. Фон и круги не сохраняются в файл.';
      q('width-field').hidden=true;
    } else if(loaded && view) {
      const px=pixelRect(loaded.crop.size,view.rect);
      q('note').textContent = px.width < p.width || px.height < p.height ? 'Этот кадр меньше рекомендуемого разрешения.' : '';
      const frame=previewFrame(), ratio=frame?.ratio ?? p.width/p.height;
      const w=Math.min(900,p.width), h=Math.max(1,Math.round(w/ratio));
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      const visible=visibleRect(view,frame);
      draw(canvas,loaded.image,loaded.crop.size,{rect:visible});
      canvas.classList.toggle('fui-home-pc',frame?.kind==='home-desktop');
      q('preview-title').textContent=frame?'Как кадр ляжет на сайт':'Предпросмотр выбранного кадра';
      q('width-field').hidden=frame?.kind!=='home-desktop';
      q('width-value').textContent=widthControl.value+' px';
      if(frame)q('note').textContent=(q('note').textContent?q('note').textContent+' ':'')+
        (frame.kind==='home-desktop'?'Слева на сайте есть фирменное затемнение. ПК и телефон сохраняются отдельно.':frame.kind==='home-mobile'?'На телефоне баннер занимает рамку 4:3. ПК и телефон сохраняются отдельно.':'Розовая рамка показывает видимую часть в выбранном разделе. ПК и телефон сохраняются отдельно.');
      if(!frame&&(slot==='club.hero'||slot==='club.promo'||slot==='shop.hero'))
        q('note').textContent=(q('note').textContent?q('note').textContent+' ':'')+
          'На сайте рамка зависит от ширины экрана и текста. Здесь показан сохранённый кадр.';
      drawZone(view.rect,visible,isCircle);
    } else {
      q('width-field').hidden=true;
      q('preview-title').textContent=stage?'Фигура на сцене':'Предпросмотр выбранного кадра';
      if(stage)q('note').textContent='Загрузи PNG или WebP с прозрачным фоном. Задник сцены останется прежним.';
    }
    const info=q('frame-info');
    info.hidden=!loaded||stage;
    if(loaded&&!stage&&view){
      const size=loaded.crop.size,preset=outputFrame(slot,device,p),r=visibleRect(view);
      info.textContent='Исходник: '+size.width+' × '+size.height+' · Файл для '+(device==='mobile'?'телефона':'ПК')+': '+preset.width+' × '+preset.height+' · Видно '+Math.round(r.width*r.height*100)+'% исходника.';
    }
    q('reset').textContent=stage?'Сбросить положение':'Максимум изображения';
    const pan=q('pan');pan.hidden=!loaded||stage;
    if(pan.hidden)pan.style.display='none';else pan.style.removeProperty('display');
    for(const button of pan.querySelectorAll('button'))button.disabled=pending||loading||!loaded;
    q('zone-panel').hidden=!loaded||stage;
    const scale=stage?Math.round(50+12.5*((view?.zoom??4.6)-1)):Math.round(100*(view?.zoom??1));
    q('percent').textContent=scale+'%';
    const note=q('place-note');
    const hint=slot==='club.promo'?'Баннер общий: замена появится во всех разделах, где есть приглашение в клуб.':
      slot.startsWith('club.experience.')?'Карточка видна на сайте, когда в этой категории есть опубликованные материалы.':'';
    note.hidden=!hint;note.textContent=hint;
    file.disabled=select.disabled=sectionSelect.disabled=pending;
    zoom.value=stage?scale:view?.zoom??1;
    zoom.disabled=q('reset').disabled=q('center').disabled=q('save').disabled=q('publish').disabled=pending||loading||!loaded;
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
      if(stageMode()&&!['image/png','image/webp'].includes(source?.type))throw Error('Для фигуры нужен прозрачный PNG или WebP.');
      await inspectSource(source);
      image = await (options.decode ?? defaultDecode)(source);
      if(stamp!==generation || thisSlot!==slot || destroyed) {closeImage(image);return false;}
      let crop;
      if(stageMode()){
        // Validate image dimensions with the existing upload constraints.
        makeCropSession(slot,image.width,image.height);
        checkStageSource(doc,image);
        crop=makeStageSession(Object.freeze({width:image.width,height:image.height}));
        for(const d of devices)if(saved?.[d]){const v=saved[d];crop.position(d,v.x,v.y,v.zoom);}
      }else crop=makeCropSession(slot,image.width,image.height,saved);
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
  function choosePlace(next,updateList=false){
    if(pending||!sectionChoices.some(([id])=>id===next))return;
    ++generation;loading=false;slot=next;lastPlace.set(section,next);
    pointers.clear();zoneGesture=null;loaded=sessions.get(slot)||null;
    if(updateList)paintPlaces();
    status('');paint();void fetchSlot();
  }
  listen(sectionSelect,'change',()=>{
    const next=sectionSelect.value;
    if(pending||!interfaceSections.some(([route])=>route===next)){sectionSelect.value=section;return;}
    if(next===section)return;
    section=next;sectionChoices=interfacePlaces(section);
    choosePlace(lastPlace.get(section)||sectionChoices[0][0],true);
  });
  listen(select,'change',()=>{
    if(!sectionChoices.some(([id])=>id===select.value)||pending){select.value=slot;return;}
    if(select.value!==slot)choosePlace(select.value);
  });
  host.querySelectorAll('[data-fui-device]').forEach(b=>listen(b,'click',()=>{device=b.dataset.fuiDevice;pointers.clear();zoneGesture=null;paint();}));
  listen(zoom,'input',()=>{if(loaded&&!pending){loaded.crop.zoom(device,stageMode()?1+(Number(zoom.value)-50)/12.5:Number(zoom.value));paint();}});
  listen(q('reset'),'click',()=>{loaded?.crop.reset(device);paint();});
  listen(widthControl,'input',()=>{zoneGesture=null;paint();});
  listen(q('pan'),'click',e=>{const step=e.target.closest('[data-pan]')?.dataset.pan?.split(',').map(Number);if(!step||!loaded||pending||stageMode())return;const v=loaded.crop.view(device);loaded.crop.position(device,v.x+step[0]*.025,v.y+step[1]*.025);paint();});
  listen(q('center'),'click',()=>{if(!loaded||pending)return;loaded.crop.position(device,.5,.5);paint();});
  const zonePoint=e=>{
    const rect=zone.getBoundingClientRect();
    return rect.width>0&&rect.height>0?{x:(e.clientX-rect.left)*zone.width/rect.width,y:(e.clientY-rect.top)*zone.height/rect.height}:null;
  };
  listen(zone,'pointerdown',e=>{
    if(!loaded||pending||stageMode()||e.button!==0||zoneGesture)return;
    const at=zonePoint(e);if(!at)return;
    const src=loaded.crop.size, box=imageBox(src.width,src.height,zone.width,zone.height);
    if(at.x<box.x||at.x>box.x+box.width||at.y<box.y||at.y>box.y+box.height)return;
    const view=loaded.crop.view(device),visible=visibleRect(view);
    const v=projectBox(visible,box),center=frameCenter(v);
    const hit=zone.width/Math.max(1,zone.getBoundingClientRect().width)*13;
    const near=([v.x,v.x+v.width].some(x=>Math.abs(x-at.x)<hit)&&[v.y,v.y+v.height].some(y=>Math.abs(y-at.y)<hit));
    const inside=at.x>=v.x&&at.x<=v.x+v.width&&at.y>=v.y&&at.y<=v.y+v.height;
    if(!near&&!inside)loaded.crop.position(device,(at.x-box.x)/box.width,(at.y-box.y)/box.height);
    const current=loaded.crop.view(device);
    zoneGesture={id:e.pointerId,at,box,center,startDist:Math.hypot(at.x-center.x,at.y-center.y),zoom:current.zoom,x:current.x,y:current.y,resize:near};
    zone.setPointerCapture?.(e.pointerId);e.preventDefault();paint();
  });
  listen(zone,'pointermove',e=>{
    if(e.pointerId!==zoneGesture?.id||!loaded||pending)return;
    const at=zonePoint(e);if(!at)return;
    const g=zoneGesture;
    if(g.resize&&g.startDist>4){
      const d=Math.hypot(at.x-g.center.x,at.y-g.center.y);
      loaded.crop.position(device,g.x,g.y,g.zoom*g.startDist/Math.max(4,d));
    }else{
      loaded.crop.position(device,g.x+(at.x-g.at.x)/g.box.width,g.y+(at.y-g.at.y)/g.box.height);
    }
    paint();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])listen(zone,name,e=>{
    if(e.pointerId===zoneGesture?.id)zoneGesture=null;
  });
  listen(zone,'keydown',e=>{
    if(!loaded||pending)return;
    if(stageMode())return;
    const step=e.shiftKey?.04:.01, offsets={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    const v=loaded.crop.view(device);
    if(offsets[e.key]){
      e.preventDefault();loaded.crop.position(device,v.x+offsets[e.key][0],v.y+offsets[e.key][1]);paint();
    }else if(['+','=','-'].includes(e.key)){
      e.preventDefault();loaded.crop.zoom(device,v.zoom+(e.key==='-'?-.1:.1));paint();
    }
  });
  function shift(dx,dy,rect=canvas.getBoundingClientRect()) {
    if(loaded&&!pending&&rect.width>0&&rect.height>0){
      loaded.crop.drag(device,dx,dy,rect.width,rect.height,stageMode()?undefined:visibleRect(loaded.crop.view(device)));paint();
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
    pending=true; pointers.clear();zoneGesture=null; paint();status(key==='publish'?'Подготавливаю два кадра к публикации…':'Сохраняю…');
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
          const p=outputFrame(slot,d,getPreset(slot,d)), c=doc.createElement('canvas');
          c.width=p.width;c.height=p.height;
          if(stageMode())drawStage(c,loaded.image,loaded.crop.view(d));
          else draw(c,loaded.image,loaded.crop.size,loaded.crop.view(d));
          request.variants[d]=await canvasBlob(c,'image/webp',.88);
        }
      }
      const result=await options[key](request);
      if(!Number.isSafeInteger(result?.revision)||result.revision<=before.revision)throw new Error('Сервер не подтвердил новую версию. Обновите состояние редактора.');
      states.set(slot,{revision:result.revision,published:result.published===true,rollback:result.rollback===true});
      if(key==='restore'||key==='rollback') {closeImage(loaded?.image); sessions.delete(slot);loaded=null;}
      if(key==='publish'&&result.published!==true)throw new Error('Сервер не подтвердил публикацию.');
      if(key==='publish'&&!destroyed&&doc.defaultView)doc.defaultView.dispatchEvent(new doc.defaultView.CustomEvent('foxie:studio-published',{detail:{scope:host,kind:'interface'}}));
      status({publish:'Опубликовано.', save:'Черновик сохранён.',restore:'Исходное оформление восстановлено.',rollback:'Восстановлена предыдущая версия.'}[key]);
    } catch(e) {status(e.message||'Не удалось сохранить. Кадры не потеряны.');}
    finally {pending=false;if(!destroyed)paint();}
  }
  for(const [k,v] of [['save','save'],['publish','publish'],['revert','restore'],['rollback','rollback']])listen(q(k),'click',()=>void act(v));
  paintPlaces();paint();void fetchSlot();
  return Object.freeze({load,refreshStageBackdrop(){if(stageMode()&&loaded)paint();},destroy(){destroyed=true;++generation;abort.abort();pointers.clear();for(const val of sessions.values())closeImage(val.image);sessions.clear();host.replaceChildren();}});
}
