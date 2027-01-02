(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const root=document.querySelector('#app');if(!root)return;
const endpoint='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-gallery-packs/';
const artEndpoint='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
const idOK=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const frameTitle=(value,id)=>value===id?'':String(value??'').trim().replace(/^[\s\u115f\u1160\u3164\uffa0\u200b\ufeff]*$/u,'');
const editorTitle=(a)=>frameTitle(a.title??arts.get(a.id)?.title,a.id);
const heroNames=window.FoxRoster?.names||{MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'};
const labels=['Бесплатно','Basic','Premium','VIP'],sides={default:'Общая',home:'Главная',feed:'Лента',gallery:'Галерея'};
const route=()=>location.hash.replace(/^#/,'')||'home';
const account=()=>window.foxieAccount;
let quickPack=false;
const admin=()=>account()?.isAdmin()===true&&(route()==='admin'||quickPack&&route()==='gallery');
const defaults=()=>({title:'',description:'',mode:'mixed',tier:1,items:[],covers:{},heroes:[],pin:false,popular:true});
const message={too_big:'Изображение слишком большое. Попробуй файл поменьше.',format:'Не удалось подготовить WebP. Попробуй другой файл.',login:'Войди, чтобы продолжить.',access:'Нужен уровень клуба.',conflict:'Изменения уже сохранены в другой вкладке. Открой коллекцию заново.',art:'Одна из работ скрыта, снята с публикации или требует более высокий уровень.',invalid:'Проверь поля и добавь хотя бы один арт.',missing:'Коллекция недоступна.',admin:'Нужны права администратора.'};
let cache=null,stamp=0,job=null,ticket=0,raf=0,studio=false,model,books=[],arts=new Map(),cursor,pack,index=-1,opener,reqKey,lastComment;
let studioBusy=false,archiveAsk=false,cataloguePending=false,catalogueError='',reloadQueued=false;
let fresh=new Map(),previews=new Map(),previewJobs=new Map(),uploading=false,uploadErrors=[],uploadRun=0,previewEpoch=0;
let savedEditorData='',studioThumbObserver=null;
const coverSources=new Map();
const timelineModule=()=>import('./foxie-collection-video-timeline.mjs?v=1');
let stopSlide=null;
function disposeSlide(){stopSlide?.();stopSlide=null;}
function mixedRefs(d){
 const arts=new Set(d.items.map(a=>a.id)),videos=new Set((d.videoSlots??[]).map(v=>v.id)),seen=new Set();
 const out=[];
 for(const a of d.timeline??[]){const ids=a.type==='art'?arts:a.type==='video'?videos:null,k=a.type+':'+a.id;if(ids?.has(a.id)&&!seen.has(k)){seen.add(k);out.push(a);}}
 for(const [type,ids] of [['art',arts],['video',videos]])for(const id of ids)if(!seen.has(type+':'+id))out.push({type,id});
 return out;
}
function saveMixedRefs(d,refs){
 if(!d.videoSlots?.length){delete d.timeline;delete d.videoSlots;return;}
 const byId=new Map(d.items.map(x=>[x.id,x]));
 d.timeline=refs;d.items=refs.filter(a=>a.type==='art').map(a=>byId.get(a.id));
}
function videoLabel(d,v){return d.mode==='club'?'VIP':d.mode==='open'||v.access==='free'?'Бесплатно':'VIP';}
function stageVideoFiles(files){
 if(!studio||!admin()||!model||order||uploading||!window.foxieVideo?.stageForCollection)return;
 const m=model,t=++uploadRun;uploading=true;studioPaint();
 const errors=[];
 void (async()=>{
  for(const file of files){
   if(m!==model||t!==uploadRun||!admin())return;
   if((m.data.videoSlots?.length??0)>=8){errors.push('В коллекции максимум 8 видео.');break;}
   try{
    alert('Готовлю видео: '+file.name);
    const v=await window.foxieVideo.stageForCollection(file);
    if(m!==model||t!==uploadRun||!admin())return;
    if(!idOK(v?.id))throw Error('Сервер не подтвердил загрузку видео.');
    const d=m.data;d.videoSlots??=[];d.videoSlots.push({id:v.id,title:[...file.name.replace(/\.mp4$/i,'').trim()].slice(0,120).join('')||'Видео коллекции',access:d.mode==='open'?'free':'vip'});
    d.timeline=mixedRefs(d);
   }catch(e){errors.push(file.name+': '+e.message);}
  }
 })().finally(()=>{if(m===model&&t===uploadRun){uploading=false;studioPaint();alert(errors.length?errors.join(' · '):'Видео добавлены. Сохрани коллекцию, чтобы опубликовать новый порядок.',!errors.length);}});
}
let order=null,thumbPress=null,skipThumbClick=null;
const hasUnsavedEditor=()=>!!model&&(JSON.stringify(model.data)!==savedEditorData||uploadErrors.length>0||coverSources.size>0);
function mayLeaveEditor(){return !uploading&&!studioBusy&&(!hasUnsavedEditor()||window.confirm('Выйти из редактора без сохранения коллекции?'));}
function releaseStudio(){
 order=null;clearThumbPress();skipThumbClick=null;coverSources.clear();
 studioThumbObserver?.disconnect();studioThumbObserver=null;
 dismissStudioPreview(false);
 savedEditorData='';
 previewEpoch++;uploadRun++;uploading=false;studioBusy=false;archiveAsk=false;cataloguePending=false;catalogueError='';uploadErrors=[];
 for(const url of previews.values())URL.revokeObjectURL(url);
 previews.clear();previewJobs.clear();fresh.clear();
}
const imageBytes=1280*1024;
const imageMaxEdge=1600;
const hashOK=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function webpEncoder(bitmap){
 return (cap,quality)=>{
  const ratio=Math.min(1,cap/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#101016';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return new Promise((ok,no)=>canvas.toBlob(b=>b?.type==='image/webp'?ok(b):no(Error('Браузер не смог подготовить WebP.')),'image/webp',quality));
 };
}
async function displayWebp(make){
 for(const [cap,quality] of [[imageMaxEdge,.9],[imageMaxEdge,.8],[1400,.75],[1100,.7]]){
  const image=await make(cap,quality);
  if(image.size<=imageBytes)return image;
 }
 throw Error('Файл не поместился в лимит после обработки.');
}
async function publicCoverFiles(id,style){
 const art=arts.get(id);
 const chosen=coverSources.get(id);
 let source=chosen;
 if(!source&&art?.upload){const cached=previews.get(id);source=cached?await (await fetch(cached)).blob():await call('studio-image/'+id,undefined,true);}
 else if(!source&&art?.tier>0)source=await account().clubPreview(id);
 else if(!source){
  const res=await fetch(artEndpoint+'artworks/'+id+'/preview',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(res.ok)source=await res.blob();
  else source=await account().clubPreview(id);
 }
 const bitmap=await createImageBitmap(source);
 try{
  const make=webpEncoder(bitmap);
  const fd=new FormData();fd.set('soft',await make(22,.6),'soft.webp');
  if(style==='clear'){
   const canReuse=!chosen&&source.type==='image/webp'&&source.size<=imageBytes&&Math.max(bitmap.width,bitmap.height)<=imageMaxEdge;
   fd.set('sharp',canReuse?source:await displayWebp(make),'cover.webp');
  }
  return fd;
 }finally{bitmap.close();}
}
async function prepareCoverMedia(data,alive){
 if(!data.coverStyle||!data.items.length)return data;
 const coverMedia={},ids=new Set([data.covers.default?.id??data.items[0].id,...Object.values(data.covers).map(c=>c.id)]);
 for(const id of ids){
  const existing=data.coverMedia?.[id];
  if(hashOK(existing?.soft)&&(data.coverStyle==='blur'||hashOK(existing?.sharp))){coverMedia[id]=existing;continue;}
  if(!alive())throw Error('Редактор закрыт.');
  let files;
  try{files=await publicCoverFiles(id,data.coverStyle);}
  catch{throw Error('Не удалось получить выбранный арт для обложки. В разделе «Обложки витрин» выбери файл этого кадра. Правки не потеряны.');}
  if(!alive())throw Error('Редактор закрыт.');
  const result=await call('studio-cover/'+id,files);
  if(!hashOK(result?.soft)||data.coverStyle==='clear'&&!hashOK(result?.sharp))throw Error('Не удалось подтвердить загрузку обложки.');
  coverMedia[id]=result;
 }
 return {...data,coverMedia};
}
async function decode(file){
 if(!file?.size||file.size>32*1024*1024)throw Error('Размер файла должен быть до 32 МБ.');
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)&&!(/\.(png|jpe?g|webp)$/i.test(file.name)&&!file.type))throw Error('Поддерживаются JPG, PNG и WebP.');
 let bitmap, local;
 try{
  try{bitmap=await createImageBitmap(file);}catch{
   local=URL.createObjectURL(file);bitmap=new Image();bitmap.src=local;await bitmap.decode();
  }
  if(Math.min(bitmap.width,bitmap.height)<8)throw Error('Изображение слишком маленькое.');
  const make=webpEncoder(bitmap);
  const display=await displayWebp(make);
  const teaser=await make(22,.6);
  return {display,teaser};
 }finally{if(local)URL.revokeObjectURL(local);bitmap?.close?.();}
}
function loadPrivatePreview(im){
 const epoch=previewEpoch,id=im.dataset.privatePreview,ready=previews.get(id);
 if(ready){if(im.src!==ready)im.src=ready;return;}
 let task=previewJobs.get(id);
 if(!task){
  task=call('studio-image/'+id,undefined,true).then(b=>{
   if(epoch!==previewEpoch||!studio||!admin())return '';
   if(previews.has(id))return previews.get(id);
   const url=URL.createObjectURL(b);previews.set(id,url);return url;
  }).catch(()=>null).finally(()=>{if(previewJobs.get(id)===task)previewJobs.delete(id);});
  previewJobs.set(id,task);
 }
 void task.then(url=>{if(url&&im.isConnected&&epoch===previewEpoch)im.src=url;});
}
function paintPreviews(container=dialog){
 for(const im of container.querySelectorAll('img[data-private-preview]:not([data-studio-thumb])'))loadPrivatePreview(im);
}
function studioThumbnail(a,i){
 const title=editorTitle(a)||'Кадр '+(i+1);
 return `<button class="pack-studio-thumb" type="button" data-porder-thumb="${a.id}" aria-label="Посмотреть: ${esc(title)}"><img data-studio-thumb="${a.id}" alt="" loading="lazy" decoding="async" width="92" height="112" draggable="false"><span data-porder-number hidden aria-hidden="true"></span></button>`;
}
const orderAvailable=()=>studio&&admin()&&!studioPreview&&!uploading&&!studioBusy&&model?.data.items.length>1;
function syncOrder(){
 const controls=dialog.querySelector('[data-porder-controls]');if(!controls)return;
 controls.hidden=!order;
 dialog.classList.toggle('pack-order-active',!!order);
 const regular=dialog.querySelector('[data-porder-regular]');regular.hidden=!!order;
 const count=dialog.querySelector('[data-porder-count]'),apply=dialog.querySelector('[data-porder-apply]');
 count.textContent='Выбрано: '+(order?.length??0);
 apply.disabled=!order||order.length<2||!orderAvailable();
 const positions=new Map((order??[]).map((id,i)=>[id,i+1]));
 for(const [i,thumb] of dialog.querySelectorAll('[data-porder-thumb]').entries()){
  const a=model.data.items[i],title=editorTitle(a)||'Кадр '+(i+1),n=positions.get(a.id);
  const marker=thumb.querySelector('[data-porder-number]');
  marker.hidden=!n;marker.textContent=n??'';
  if(order)thumb.setAttribute('aria-pressed',String(!!n));else thumb.removeAttribute('aria-pressed');
  thumb.setAttribute('aria-label',(order?(n?'Снять номер '+n+': ':'Выбрать: '):'Посмотреть: ')+title);
 }
 if(order)for(const el of dialog.querySelectorAll('[data-pcover-source],[data-pcover-refresh],[data-pfiles],[data-padd],[data-pretry],[data-pmove],[data-premove],button[value=draft],button[value=published],button[value=archived], [data-ptransition],[data-pvideo-files],[data-pshift],[data-pvideo-remove], [data-parchive]'))el.disabled=true;
}
function beginOrder(id){
 if(!orderAvailable())return;
 order??=[];if(id)toggleOrder(id);else syncOrder();
}
function toggleOrder(id){
 if(!order||!orderAvailable()||!model.data.items.some(a=>a.id===id))return;
 const i=order.indexOf(id);
 if(i===-1)order.push(id);else order.splice(i,1);
 syncOrder();
}
function finishOrder(apply){
 if(!order)return false;
 if(apply){
  if(order.length<2||!orderAvailable())return false;
  const items=new Map(model.data.items.map(a=>[a.id,a]));
  if(order.some(id=>!items.has(id)))return false;
  const marked=new Set(order),selected=order.map(id=>items.get(id));
  const d=model.data,refs=mixedRefs(d);
  let i=0;d.items=d.items.map(a=>marked.has(a.id)?selected[i++]:a);
  if(d.videoSlots?.length){let j=0;saveMixedRefs(d,refs.map(a=>a.type==='art'?{type:'art',id:d.items[j++].id}:a));}
 }
 order=null;skipThumbClick=null;clearThumbPress();
 studioPaint();
 if(apply)alert('Порядок изменён. Сохрани коллекцию, чтобы закрепить его.',true);
 dialog.querySelector('[data-porder-start]')?.focus({preventScroll:true});
 return true;
}
function clearThumbPress(){
 if(thumbPress)clearTimeout(thumbPress.timer);
 thumbPress=null;
}
function paintStudioThumbnails(){
 studioThumbObserver?.disconnect();studioThumbObserver=null;
 if(!studio||!model||!admin())return;
 if(typeof IntersectionObserver==='function')studioThumbObserver=new IntersectionObserver((entries,observer)=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   observer.unobserve(entry.target);
   if(entry.target.isConnected&&studio&&admin())loadPrivatePreview(entry.target);
  }
 },{root:dialog,rootMargin:'120px'});
 for(const im of dialog.querySelectorAll('img[data-studio-thumb]')){
  const id=im.dataset.studioThumb,art=arts.get(id);if(!art||im.hasAttribute('src'))continue;
  im.onload=()=>{im.hidden=false;};im.onerror=()=>{im.hidden=true;};
  if(art.upload){
   im.dataset.privatePreview=id;
   if(studioThumbObserver&&!previews.has(id))studioThumbObserver.observe(im);
   else loadPrivatePreview(im);
  }else im.src=artEndpoint+'artworks/'+id+'/'+(art.tier?'teaser':'preview');
 }
}
function recoverMedia(r){
 for(const a of r.assets??[])if(idOK(a?.id)&&typeof a.title==='string'){
  const item={title:frameTitle(a.title,a.id),tier:0,upload:true,packId:a.packId??null};fresh.set(a.id,item);arts.set(a.id,item);
 }
}
async function addFiles(rows){
 if(!studio||!admin()||!model||uploading||order)return;
 const t=++uploadRun,m=model;uploading=true;uploadErrors=[];studioPaint();
 let count=0;
 try{
  for(const [i,row] of rows.entries()){
   if(t!==uploadRun||!studio||m!==model||!admin())return;
   if(m.data.items.length>=100){uploadErrors.push(...rows.slice(i).map(x=>({...x,error:'В коллекции максимум 100 артов.'})));break;}
   alert('Загружаю '+(i+1)+' из '+rows.length+': '+row.file.name);
   try{
    row.ready??=await decode(row.file);
    if(t!==uploadRun||!studio||m!==model||!admin())return;
    const fd=new FormData();fd.set('title','');
    fd.set('display',row.ready.display,'display.webp');fd.set('teaser',row.ready.teaser,'teaser.webp');
    const a=await call('upload/'+row.id,fd);
    if(t!==uploadRun||!studio||m!==model||!admin())return;
    if(a.id!==row.id)throw Error('Сервер не подтвердил загрузку.');
    recoverMedia({assets:[a]});m.data.items.push({id:a.id,tier:0,title:frameTitle(a.title,a.id)});
    previews.set(a.id,URL.createObjectURL(row.ready.display));count++;
   }catch(e){if(t===uploadRun)uploadErrors.push({...row,error:e.message});}
  }
 }finally{
  if(t===uploadRun&&studio&&m===model&&admin()){
   uploading=false;studioPaint();
   alert(count?'Добавлено: '+count+'. Проверь порядок и доступ, затем сохрани коллекцию.':'Файлы не добавлены. Проверь сообщения ниже.',count>0);
  }
 }
}
let studioPreview=null,previewTrigger=null;
function dismissStudioPreview(restore=true){
 if(!studioPreview)return false;
 const panel=studioPreview, trigger=previewTrigger;
 studioPreview=null;previewTrigger=null;
 panel.querySelector('video')?.pause();
 if(panel.open)panel.close();
 panel.remove();
 if(restore&&dialog.open&&trigger?.isConnected)trigger.focus({preventScroll:true});
 return true;
}
function studioFrame(i,trigger){
 const a=model?.data.items[i];if(!a||studioPreview)return;
 const art=arts.get(a.id),panel=document.createElement('dialog');
 panel.className='foxpack foxpack-studio-preview';
 panel.setAttribute('aria-labelledby','fox-pack-preview-title');
 panel.innerHTML=`<div class="pack-row pack-between"><button type="button" data-pstudio-back autofocus>← Назад к редактированию</button><button type="button" data-pstudio-preview-close aria-label="Закрыть предпросмотр">✕</button></div><h2 id="fox-pack-preview-title">${esc(editorTitle(a)||'Кадр '+(i+1))}</h2><p>${i+1} / ${model.data.items.length}</p><div class="pack-photo">${art?.upload?`<img data-private-preview="${a.id}" alt="Предпросмотр арта">`:art?`<img alt="Предпросмотр арта" src="${artEndpoint}artworks/${a.id}/${art.tier?'teaser':'preview'}">`:'<p>Арт недоступен для предпросмотра.</p>'}</div>`;
 studioPreview=panel;previewTrigger=trigger;
 panel.addEventListener('cancel',e=>{e.preventDefault();dismissStudioPreview();});
 panel.addEventListener('click',e=>{if(e.target.closest('[data-pstudio-back],[data-pstudio-preview-close]'))dismissStudioPreview();});
 document.body.append(panel);panel.showModal();paintPreviews(panel);
}
function studioVideo(v,trigger){
 if(!v||studioPreview)return;
 const panel=document.createElement('dialog');panel.className='foxpack foxpack-studio-preview';
 panel.setAttribute('aria-label','Предпросмотр видео');
 panel.innerHTML='<div class="pack-row pack-between"><button type="button" data-pstudio-back autofocus>← Назад к редактированию</button><button type="button" data-pstudio-preview-close aria-label="Закрыть предпросмотр">✕</button></div><p role="status">Загружаю видео…</p><video controls playsinline></video>';
 studioPreview=panel;previewTrigger=trigger;
 panel.addEventListener('cancel',e=>{e.preventDefault();dismissStudioPreview();});
 panel.addEventListener('click',e=>{if(e.target.closest('[data-pstudio-back],[data-pstudio-preview-close]'))dismissStudioPreview();});
 document.body.append(panel);panel.showModal();
 void window.foxieVideo.previewCollectionDraft(v.id).then(src=>{
  if(studioPreview!==panel||!panel.open)return;
  panel.querySelector('p').textContent='';panel.querySelector('video').src=src;
 }).catch(e=>{if(studioPreview===panel)panel.querySelector('p').textContent=e.message;});
}
const dialog=document.createElement('dialog');dialog.className='foxpack foxpack-editor';dialog.setAttribute('aria-label','Коллекция FOXIE');document.body.append(dialog);
let viewer=null;
const $=(s,r=viewer||dialog)=>r.querySelector(s);
const dlg=(html,keep=false)=>{const y=keep?dialog.scrollTop:0;dialog.innerHTML='<div class="pack-row pack-between"><span class="pack-tag">FOXIE · Коллекции</span><button type="button" data-pclose aria-label="Закрыть">✕</button></div>'+html;dialog.scrollTop=y;};
function alert(m,success=false){const p=$('[data-status]');if(p){p.textContent=m;p.className=success?'pack-success':'pack-status';}}
let slides=[],viewId,pendingFocus,info=false;
let thumbnailEpoch=0,thumbnailObserver=null,thumbs=new Map(),thumbJobs=new Map(),pendingThumbs=[],activeThumbs=0;
function clearThumbnails(){
 thumbnailEpoch++;thumbnailObserver?.disconnect();thumbnailObserver=null;pendingThumbs=[];thumbJobs.clear();
 for(const url of thumbs.values())URL.revokeObjectURL(url);
 thumbs.clear();
}
function loadThumbnails(){
 const generation=thumbnailEpoch,id=pack?.id;
 if(!id)return;
 thumbnailObserver?.disconnect();
 const observe=typeof IntersectionObserver==='function';
 if(observe)thumbnailObserver=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   thumbnailObserver.unobserve(entry.target);pendingThumbs.push([entry.target,id,generation]);
  }drainThumbnails();
 },{root:viewer,rootMargin:'140px'});
 for(const im of viewer.querySelectorAll('img[data-pack-allowed]')){
  if(observe)thumbnailObserver.observe(im);
  else pendingThumbs.push([im,id,generation]);
 }
 drainThumbnails();
}
function frameMedia(id,art,generation=thumbnailEpoch){
 const key=id+':'+art;
 if(thumbs.has(key))return Promise.resolve(thumbs.get(key));
 if(thumbJobs.has(key))return thumbJobs.get(key);
 activeThumbs++;
 const task=call('asset/'+id+'/'+art+'/image',undefined,true).then(blob=>{
  if(generation!==thumbnailEpoch||!viewer?.open)return null;
  const url=URL.createObjectURL(blob);thumbs.set(key,url);return url;
 }).finally(()=>{if(thumbJobs.get(key)===task)thumbJobs.delete(key);activeThumbs--;drainThumbnails();});
 thumbJobs.set(key,task);return task;
}
function drainThumbnails(){
 while(activeThumbs<4&&pendingThumbs.length){
  const [im,id,generation]=pendingThumbs.shift();if(!im.isConnected||generation!==thumbnailEpoch)continue;
  void frameMedia(id,im.dataset.packAllowed,generation).then(url=>{if(url&&im.isConnected&&generation===thumbnailEpoch)im.src=url;}).catch(()=>{});
 }
}
function frameCover(a){
 if(a.allowed===false){
  const shot=String(a.shot||'');
  const src=teaserPath(shot)||teaserPath(shot.replace(/\/(image|cover)$/,'/teaser'));
  return src?`<span class="pack-cover"><img class="fm3-lock-soft" alt="" src="${src}"></span>`:'';
 }
 if(a.tier>0)return `<span class="pack-cover"><img alt="" data-pack-allowed="${a.id}"></span>`;
 return cover({path:a.shot,x:50,y:50});
}
const safePath=s=>typeof s==='string'&&/^asset\/[a-f0-9-]{36}\/[a-f0-9-]{36}\/(?:image|teaser|cover|cover-soft)$/.test(s)?(window.foxiePublicPacks?.asset(s)||endpoint+s):'';
const teaserPath=s=>typeof s==='string'&&/\/(teaser|cover-soft)$/.test(s)?safePath(s):'';
function lockedPackCover(v,pack){
 if(!v?.path||pack?.allows!==false)return v;
 const path=String(v.path).replace(/\/(cover|image)$/,'/cover-soft');
 return {...v,path,clear:false,blurred:true};
}
function cover(v,surface,pack){
 v=lockedPackCover(v,pack);
 const s=safePath(v?.path),blurred=!!teaserPath(v?.path),clear=s&&v.clear===true&&v.path.endsWith('/cover');
 return '<span class="pack-cover'+(blurred?' pack-cover-blurred':clear?' pack-cover-clear':'')+'">'+(s?`<img alt="" loading="lazy" src="${s}" style="object-position:${clear&&surface!=='home'?'50% 50%':(Number(v.x)||0)+'% '+(Number(v.y)||0)+'%'}" data-pack-img ${blurred?`data-mia-preview="${esc(v.path)}"`:''}>`:'')+'</span>';
}
function packLink(id){return '/?collection='+encodeURIComponent(id)+'#gallery';}
function publicPackLink(id){return new URL(packLink(id),location.origin).href;}
async function shareCollection(button,copy=false){
 const current=pack;if(!current||!viewer?.contains(button))return;
 const url=publicPackLink(current.id);
 const data={title:current.title||'Коллекция FOXIE',url};
 if(!copy&&typeof navigator.share==='function'){
  try{if(!navigator.canShare||navigator.canShare(data)){await navigator.share(data);return;}}
  catch(e){if(e?.name==='AbortError')return;}
 }
 let copied=false;
 try{await navigator.clipboard.writeText(url);copied=true;}catch{}
 if(!viewer?.open||pack!==current)return;
 if(!info)detail();
 const box=$('[data-pshare-url]'),message=$('[data-pshare-status]');
 if(message)message.textContent=copied?'Ссылка скопирована.':'Скопируй ссылку из поля.';
 if(!copied&&box){box.focus({preventScroll:true});box.select();}
}
function card(p,k){return `<a class="pack-card ${k==='gallery'?'pack-portrait':''}" data-popen="${p.id}" href="${esc(packLink(p.id))}">${(window.foxieVideo?.coverForPack(p.id)||cover(p.covers[k],k,p))}<span class="pack-caption"><small class="pack-tag">Коллекция · ${mediaCount(p.count,p.videoCount)}${p.tier?' · '+labels[p.tier]:''}</small><strong>${esc(p.title)}</strong>${k==='feed'?'<span>Открыть коллекцию →</span>':''}</span></a>`;}
function section(title,rows,k){return rows.length?`<h2>${title}</h2><div class="pack-grid">${rows.map(p=>card(p,k)).join('')}</div>`:'';}
function sync(){
 const r=route(),shell=root.querySelector('.foxie-studio-shell');
 if(shell&&admin()&&!shell.querySelector('[data-pstudio]')){
  const bar=document.createElement('div');bar.className='foxpack';bar.dataset.packStudio='1';bar.style.margin='10px 0';
  bar.innerHTML='<button data-pstudio type="button">Коллекции артов</button>';
  const h=shell.querySelector('h1');if(h)h.after(bar);else shell.prepend(bar);
 }
 if(r==='club'||r==='club-compare'){refresh();return;}
 if(r==='gallery'||r==='feed'||r.startsWith('hero-')){root.querySelector('[data-pack-route]')?.remove();if(!cache||!stamp)refresh();return;}
 if(r!=='home'){root.querySelector('[data-pack-route]')?.remove();return;}
 if(!cache){refresh();return;}
 const old=root.querySelector('[data-pack-route]'),mark=r+':'+stamp;
 if(old?.dataset.packMark===mark)return;
 old?.remove();
 const rows=cache;
 let html;
 if(r==='home'){
  const pinned=rows.filter(p=>p.pin),popular=rows.filter(p=>!p.pin&&p.popular&&p.recent>0).sort((a,b)=>b.recent-a.recent).slice(0,6),seen=new Set([...pinned,...popular].map(p=>p.id));
  html=section('Коллекции FOXIE',pinned.slice(0,6),r)+section('Популярные коллекции',popular,r)+section('Новые коллекции',rows.filter(p=>!seen.has(p.id)).slice(0,4),r);
 }
 if(!html)return;
 const shellMount=root.querySelector('[data-bd-section=feed],.fx44-home-feed');
 const box=document.createElement('section');box.className='foxpack foxpack-vitrine';box.dataset.packRoute=r;box.dataset.packMark=mark;box.innerHTML=html;
 const gallery=root.querySelector('.fx44-home-wrap > #home-gallery');
 if(gallery){
  // Group each shelf with its title so sparse collections share a row.
  for(const heading of [...box.querySelectorAll('h2')]){
   const group=document.createElement('div'), grid=heading.nextElementSibling;
   group.className='pack-shelf';
   heading.before(group);group.append(heading,grid);
  }
  gallery.after(box);
  const videos=root.querySelector('[data-fox-video-home]');
  if(videos)box.after(videos);
 }else if(shellMount)shellMount.after(box);else root.prepend(box);
}
function collectionBadge(a){
 const total=Number(a.count)+(Number(a.videoCount)||0);
 return `<span class="fx-media-badge" aria-label="${esc(mediaCount(a.count,a.videoCount))}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>${total}</span>`;
}
let heartAccount=0,heartRevision=0;
function paintFeedHeart(id,{likes,liked}){
 for(const button of root.querySelectorAll('button[data-fx-pack-like="'+id+'"]')){
  button.setAttribute('aria-pressed',String(liked===true));
  const count=button.querySelector('span');
  if(count&&Number.isInteger(likes)&&count.textContent!==String(likes))count.textContent=likes;
 }
}
function syncHeart(id,{likes,liked}){
 heartRevision++;
 const row=cache?.find(item=>item.id===id);
 if(row)Object.assign(row,{likes,liked});
 paintFeedHeart(id,{likes,liked});
 if(pack?.id===id){
  Object.assign(pack,{likes,liked});
  const b=viewer?.querySelector('[data-plike]');
  if(b){b.textContent=(liked?'♥ ':'♡ ')+likes;b.setAttribute('aria-pressed',String(liked));}
 }
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-fx-pack-like]');if(!b||b.disabled)return;
 const id=b.dataset.fxPackLike;if(!idOK(id))return;
 if(!account()?.isSignedIn())return account()?.openLogin?.(b);
 const active=heartAccount;
 b.disabled=true;
 try{
  const detail=await call('detail/'+id);
  if(!b.isConnected||active!==heartAccount)return;
  const r=await call('detail/'+id+'/like',{liked:!detail.liked});
  if(active===heartAccount)syncHeart(id,r);
 }catch(err){alert(err.message);}finally{b.disabled=false;}
});
for(const event of ['foxie:feed-account-change','foxie:club-session-cleared'])window.addEventListener(event,()=>{
 heartAccount++;
 for(const item of cache??[]){item.liked=false;paintFeedHeart(item.id,item);}
 if(['feed','gallery','home','club','club-compare'].includes(route()))refresh(true);
 else stamp=0;
});
function packHeart(a){
 const {likes,liked}=cache?.find(item=>item.id===a.packId)??a;
 return `<div class="lf-actions"><button type="button" data-fx-pack-like="${a.packId}" aria-label="Нравится" aria-pressed="${liked===true}"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M12 21 3.5 12.4C-2 6.5 6 0 12 6.1 18 0 26 6.5 20.5 12.4Z"/></svg><span>${Number.isInteger(likes)?likes:''}</span></button></div>`;
}
// The public list also contains pinned collections. Publication time, not
// pinning, edits or the reader's current filters, determines this feature.
function galleryBanner(){
 const now=Date.now();
 let current,latest=-Infinity;
 for(const p of cache||[]){
  const time=Date.parse(p.publishedAt);
  if(time>latest&&time<=now&&frameTitle(p.title,p.id)){
   current=p;latest=time;
  }
 }
 if(!current)return '';
 const {id,covers,title,description,count,videoCount}=current;
 const source=cache?.find(p=>p.id===id);
 const art=lockedPackCover([covers?.gallery,covers?.default].find(c=>safePath(c?.path)),source);
 const soft=art&&(art.blurred||teaserPath(art.path));
 const name=frameTitle(title,id);
 const words=name.split(/\s+/);
 const last=words.pop();
 const copy=frameTitle(description,id)||mediaCount(count,videoCount);
 const size=name.length>40?'long':name.length>16?'medium':'short';
 const position=axis=>Number.isFinite(axis)&&axis>=0&&axis<=100?axis:50;
 const crop=art&&art.y!==50&&Number.isFinite(art.y)?'--pack-y:'+position(art.y)+'%;':'';
 return `<a class="pack-midnight" href="${esc(packLink(id))}" data-popen="${id}" data-length="${size}" aria-label="Смотреть коллекцию «${esc(name)}»">
  ${art?`<img class="pack-midnight-art" data-pack-img alt="" decoding="async" fetchpriority="high" src="${safePath(art.path)}" style="--pack-x:${position(art.x)}%;${crop}" ${soft?`data-soft data-mia-preview="${esc(art.path)}"`:''}>`:''}
  <span class="pack-midnight-copy">
   <span class="pack-midnight-kicker">Новая коллекция</span>
   <span class="pack-midnight-name">${words.length?esc(words.join(' '))+' ':''}<em>${esc(last)}</em></span>
   <span class="pack-midnight-text">${esc(copy)}</span>
   <span class="pack-midnight-action">Смотреть коллекцию <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16 16 4M5 4h11v11"/></svg></span>
  </span>
  <span class="pack-midnight-meta">FOXIE STUDIO</span>
 </a>`;
}
window.foxieGalleryPacks=Object.freeze({
 galleryBanner,
 prepareFeed(){if(!cache&&!stamp)refresh();return job;},
 galleryRecords(){return (cache??[]).map(p=>({id:'pack-'+p.id,packId:p.id,galleryPack:true,kind:'arts',title:p.title,desc:p.description,
  publishedAt:Date.parse(p.publishedAt)||0,heroes:(p.heroes??[]).map(h=>heroNames[h]).filter(Boolean),collection:p.title,
  access:p.hasClub&&!p.hasFree?'club':'free',hasClub:!!p.hasClub,hasFree:!!p.hasFree,poster:p.covers.gallery,count:p.count,videoCount:p.videoCount}));},
 feedRecords(){return (cache??[]).map(p=>({id:'pack-'+p.id,packId:p.id,galleryPack:true,serverKind:'art',serverFeed:true,type:'Иллюстрации',title:p.title,desc:p.description,
  publishedAt:Date.parse(p.publishedAt)||0,heroes:(p.heroes??[]).map(h=>heroNames[h]).filter(Boolean),teamPost:true,hasClub:!!p.hasClub,likes:p.likes,liked:p.liked,poster:p.covers.feed,count:p.count,videoCount:p.videoCount}));},
 feedTile(a){if(a.foxVideo)return window.foxieVideo?.standaloneTile(a,'feed')||'';const pack=cache?.find(p=>p.id===a.packId);return `<article class="lf-post lf-type-collection" data-lf-post="${esc(a.id)}"><header class="lf-editorial-head"><span class="lf-editorial-kicker">Коллекция</span></header><a class="foxpack pack-feed-cover" data-popen="${a.packId}" href="${esc(packLink(a.packId))}" aria-label="${esc('Открыть коллекцию «'+a.title+'»')}">${(window.foxieVideo?.coverForPack(a.packId)||cover(a.poster,undefined,pack))}${collectionBadge(a)}</a><div class="lf-copy">${packHeart(a)}<h3>${esc(a.title)}</h3>${a.desc?`<p>${esc(a.desc)}</p>`:''}<a class="lf-btn" data-popen="${a.packId}" href="${esc(packLink(a.packId))}">Открыть коллекцию →</a></div></article>`;},
 openGalleryPack(trigger,id,focus){
  if(route()!=='gallery'||account()?.isAdmin()!==true||!root.contains(trigger)||!idOK(id)||dialog.open||viewer?.open)return false;
  quickPack=true;dialog.classList.add('fox-gallery-edit');void studioOpen(trigger,id,focus);return true;
 },
 invalidate(){refresh(true);},
 galleryTile(a){if(a.foxVideo)return window.foxieVideo?.standaloneTile(a,'gallery')||'';const pack=cache?.find(p=>p.id===a.packId);return `<article class="fm3-tile foxpack foxpack-inline" data-g-card="${a.id}"><a class="fm3-open" href="${esc(packLink(a.packId))}" data-popen="${a.packId}" aria-label="${esc(a.title+' · Коллекция')}">${(window.foxieVideo?.coverForPack(a.packId)||cover(a.poster,undefined,pack))}${collectionBadge(a)}<span class="pack-gallery-label">${esc(a.title)}</span></a></article>`;},
 packPoster(id){
  const p=cache?.find(x=>x.id===id);if(!p)return '';
  const v=lockedPackCover(p.covers?.gallery||p.covers?.default||p.covers?.feed,p);
  return safePath(v?.path)||'';
 },
 async viewerPack(id){
  if(!idOK(id))throw Error('Коллекция недоступна.');
  const p=window.foxiePublicPacks?.detail(id)||await call('detail/'+id);
  const slides=Array.isArray(p.entries)&&p.entries.length?p.entries:projection(p);
  return {detail:p,slides};
 },
 async viewerFrame(packId,slide){
  if(!slide||slide.gate){
   const src=teaserPath(slide?.cover?.path)||'';
   return {locked:true,src,title:slide?.whole?'Коллекция':'Закрытые арты',tiers:slide?.tiers||[]};
  }
  if(slide.allowed===false){
   const shot=String(slide.shot||'');
   const teaser=teaserPath(shot)||teaserPath(shot.replace(/\/(image|cover)$/,'/teaser'));
   return {locked:true,src:teaser,title:frameTitle(slide.title,slide.id),tiers:[slide.tier].filter(Boolean)};
  }
  if(slide.tier>0){
   const blob=await call('asset/'+packId+'/'+slide.id+'/image',undefined,true);
   return {locked:false,src:URL.createObjectURL(blob),title:frameTitle(slide.title,slide.id),tiers:[]};
  }
  return {locked:false,src:safePath(slide.shot),title:frameTitle(slide.title,slide.id),tiers:[]};
 },
 cinemaPacks(){return (cache??[]).map(p=>({id:p.id,title:p.title,allows:p.allows!==false}));},
 cinemaCurrent(){return viewId;},
 openAdjacentPack(delta){
  const rows=cache??[];if(!rows.length||!viewId)return false;
  const i=rows.findIndex(p=>p.id===viewId);if(i<0)return false;
  const next=rows[(i+delta+rows.length)%rows.length];
  if(!next||next.id===viewId)return false;
  void openPack(next.id,opener,null,false);return true;
 },
 async preloadOpenPack(){
  if(!pack||!viewer?.open)return;
  const jobs=[];
  for(const a of slides){
   if(a.gate||a.isVideo||a.allowed===false)continue;
   if(a.tier>0)jobs.push(frameMedia(pack.id,a.id).then(src=>{if(!src)return;const im=new Image();im.src=src;return im.decode?.().catch(()=>{});}));
   else{const src=safePath(a.shot);if(src)jobs.push(new Promise(r=>{const im=new Image();im.onload=im.onerror=()=>{(im.decode?im.decode():Promise.resolve()).catch(()=>{}).then(r)};im.src=src;}));}
  }
  await Promise.all(jobs);
 }
});
function ping(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;sync();});}
let retryTimer,failures=0;
function refresh(force=false){
 if(job){if(force)reloadQueued=true;return;}
 if(!force&&Date.now()-stamp<30000)return;stamp=Date.now();
 const active=heartAccount,revision=heartRevision;
 job=(async()=>await window.foxiePublicPacks?.list()||call('list'))().then(r=>{
  if(reloadQueued||active!==heartAccount)return;
  if(revision!==heartRevision){reloadQueued=true;return;}
  if(!Array.isArray(r.items))throw Error('catalog');
  failures=0;clearTimeout(retryTimer);
  const next=r.items.filter(p=>idOK(p.id));
  const content=rows=>JSON.stringify(rows?.map(({likes,liked,...item})=>item));
  const changed=content(cache)!==content(next);
  cache=next;stamp=Date.now();
  if(!changed)for(const item of next)paintFeedHeart(item.id,item);
  if(changed&&['gallery','club','club-compare'].includes(route()))window.fm2Gallery?.refreshStudio?.();
  if(changed&&route()==='feed')window.foxieLivingFeed?.serverRefresh?.();
  if(changed&&route().startsWith('hero-'))window.foxNoirHeroes?.refresh();
 }).catch(()=>{
  clearTimeout(retryTimer);
  if(failures<2&&navigator.onLine)retryTimer=setTimeout(()=>{
   if(['home','gallery','feed'].includes(route())&&!document.hidden)refresh(true);
  },[1500,5000][failures++]);
 }).finally(()=>{job=null;if(reloadQueued){reloadQueued=false;refresh(true);}ping();});
}
async function call(path,body,media=false){
 const r=await account().galleryPackRequest(path,body);
 if(media&&r.ok){const b=await r.blob();if(b.type!=='image/webp'||!b.size)throw Error('Не удалось открыть изображение.');return b;}
 const d=await r.json();if(!r.ok)throw Error(message[d.error]||'Не удалось загрузить. Попробуй ещё раз.');return d;
}
function status(){return '<p role="status" data-status class="pack-status"></p>';}
function signIn(){const trigger=opener;if(viewer?.open)window.fm2Gallery.closeCollection(()=>account()?.openLogin?.(trigger));else{close();account()?.openLogin?.(trigger);}}
function clearViewer(){
 disposeSlide();ticket++;clearThumbnails();opener=null;viewId=null;pendingFocus=null;index=-1;slides=[];info=false;pack=null;viewer=null;
}
function close(){
 if(viewer?.open){window.fm2Gallery.closeCollection();return;}
 ticket++;if(studio)releaseStudio();if(dialog.open)dialog.close();quickPack=false;dialog.classList.remove('fox-gallery-edit');opener?.focus?.({preventScroll:true});studio=false;opener=null;
}
function loginBox(){return '<p>Войди, чтобы поставить лайк или оставить комментарий.</p><button type="button" data-plogin>Войти</button>';}
const opts=(n,min=0)=>labels.map((v,i)=>i<min?'':`<option value="${i}" ${i===n?'selected':''}>${v}</option>`).join('');
const lockIcon='<svg class="pack-lock-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>';
const artCount=n=>n+' '+(n%100>=11&&n%100<=14?'артов':n%10===1?'арт':n%10>=2&&n%10<=4?'арта':'артов');
const mediaCount=(n,v)=>artCount(n)+(Number.isInteger(v)&&v>0&&v<=8?' · '+v+' видео':'');
function projection(p){
 // Locked frames stay in the swipe order. Collapsing them into one gate made
 // a guest skip every paid frame.
 if(!p.allows){
  if(Array.isArray(p.entries)&&p.entries.length)return p.entries.map(a=>({...a,allowed:false}));
  return [{gate:true,whole:true,count:p.count,tiers:[p.tier],cover:p.lockedCover??p.covers.default??{}}];
 }
 return (p.entries||[]).map(a=>a.allowed?a:{...a,allowed:false});
}
function currentFocus(){
 const a=slides[index];return a?.gate?{gate:true,ids:a.ids||[]}:a?{id:a.id}:pendingFocus;
}
function viewerStart(p,selected){
 const visible=slides.findIndex(a=>!a.gate),gate=slides.findIndex(a=>a.gate);
 if(selected?.id){const i=slides.findIndex(a=>a.id===selected.id);if(i>=0)return i;if(gate>=0)return gate;}
 if(selected?.gate){
  const opened=selected.ids?.map(id=>slides.findIndex(a=>a.id===id)).find(i=>i>=0);
  if(opened!==undefined)return opened;if(gate>=0)return gate;
 }
 return visible>=0?visible:gate;
}
function paint(data){window.fm2Gallery?.paintCollection(data);}
async function openPack(id,trigger,selected,keepInfo=false){
 if(window.foxieMiaOpenPack&&idOK(id)){const items=location.hash.startsWith('#gallery')?window.foxieGalleryBrowse?.():window.foxieGalleryStudio?.feedBrowse?.();return window.foxieMiaOpenPack(id,items);}
 if(!idOK(id)||dialog.open||viewer?.classList.contains('fm3-video-view')||!window.fm2Gallery?.openCollection)return;
 if(!viewer){
  opener=trigger;viewer=window.fm2Gallery.openCollection(trigger,{step(d){
   if(!info&&slides.length){showFrame((index+d+slides.length)%slides.length);($(d<0?'.fm3-prev':'.fm3-next')||$('.fm3-stage'))?.focus({preventScroll:true});}
  },closed:clearViewer,cancel(){if(info){showFrame(index);return true;}return false;}});
  if(!viewer)return;
 }
 disposeSlide();clearThumbnails();studio=false;viewId=id;pendingFocus=selected;index=-1;slides=[];pack=null;info=false;reqKey=null;lastComment=null;
 const t=++ticket;
 paint({title:'Коллекция FOXIE',stage:'<p class="fm3-no-art" role="status">Загружаю коллекцию…</p>'});
 try{
  const p=await call('detail/'+id);if(t!==ticket)return;pack=p;
  slides=projection(p);
  if(p.videoCount&&Array.isArray(p.timeline)&&window.foxieVideo?.collectionSlides){
   try{
    const [{projectTimeline},videos]=await Promise.all([timelineModule(),window.foxieVideo.collectionSlides(id)]);
    if(t!==ticket)return;
    slides=projectTimeline({artSlides:slides,videoSlides:videos.map(v=>({...v,isVideo:true})),order:p.timeline,collectionLocked:!p.allows,wholeGate:p.allows?null:slides[0]});
   }catch{if(t!==ticket)return;alert('Видео не загрузились. Открой коллекцию снова, чтобы повторить.');}
  }
  const i=!p.allows&&!selected&&slides.length?0:viewerStart(p,selected);if(i<0)throw Error('В коллекции пока нет артов.');
  pendingFocus=null;
  if(keepInfo){index=i;detail();}else showFrame(i);
 }catch(e){if(t===ticket){paint({title:'Не удалось открыть коллекцию',stage:`<div class="pack-native-empty" role="status"><p>${esc(e.message)}</p><button class="lf-btn" type="button" data-popen="${id}">Повторить</button></div>`});}}
}
function comments(){return `<h3>Комментарии</h3><ul class="pack-list">${pack.comments.map(c=>`<li><strong>${esc(c.name)}</strong> · ${esc(c.text)}</li>`).join('')}</ul>${account()?.isSignedIn()?'<form data-pcomment><label class="pack-field">Твой комментарий<textarea name="comment" maxlength="800" required></textarea></label><button>Отправить</button></form>':loginBox()}`;}
function detail(keep=false){disposeSlide();info=true;
 const y=keep?$('.pack-native-panel')?.scrollTop:0;
 paint({title:pack.title,panel:`<section class="foxpack pack-native-panel"><button type="button" data-pback>← К просмотру</button><h2 id="fox-pack-info-title">${esc(pack.title)}</h2><p class="pack-tag">${artCount(pack.count)}</p><p class="pack-desc">${esc(pack.description)}</p><div class="pack-row"><button type="button" data-plike aria-pressed="${pack.liked}">♡ ${pack.likes}</button><button type="button" data-pshare>Поделиться</button><button type="button" data-pcopy>Копировать ссылку</button></div><label class="pack-field">Ссылка на коллекцию<input type="url" readonly data-pshare-url value="${esc(publicPackLink(pack.id))}"></label><p role="status" data-pshare-status></p>${comments()}${status()}</section>`});
 $('.pack-native-panel').scrollTop=y||0;
 $('[data-pback]')?.focus({preventScroll:true});
}
function showFrame(i){
 const a=slides[i];if(!a)return;disposeSlide();index=i;info=false;const t=++ticket;
 const title=a.gate?(a.whole?'Коллекция · '+artCount(a.count):'Ещё '+artCount(a.count)):frameTitle(a.title,a.id);
 const tierText=a.gate?a.tiers.map(t=>labels[t]).join(' · '):'';
 const previous=viewer.querySelector('.fm3-film')?.contains(document.activeElement);
 const lockedSlide=!!a.gate||a.allowed===false;
 const need=a.gate?(a.tiers||[])[0]:a.tier;
 const tierName=['','Basic','Premium','VIP'][need]||'';
 const gate=lockedSlide?`<div class="fm3-lock fm3-studio-lock-glass pack-native-lock"><div class="pack-native-stack">${lockIcon}<strong>${esc(title||'Закрытый арт')}</strong><span>${tierName?'Доступно в '+tierName:esc(tierText)}</span><button type="button" class="fx5-lock-cta" data-pclub>Открыть FOXIE CLUB</button></div></div>`:'';
 const lockedSrc=a.gate?teaserPath(a.cover?.path):teaserPath(a.shot)||teaserPath(String(a.shot||'').replace(/\/(image|cover)$/,'/teaser'));
 const stage=a.isVideo?window.foxieVideo.slideMarkup(a):lockedSlide?`${lockedSrc?`<img class="pack-native-teaser fm3-lock-soft" alt="" src="${lockedSrc}" data-pack-img>`:''}${gate}`:'<div class="fm3-no-art" role="status" data-pack-photo>Загружаю арт…</div>';
 const film=slides.length>1?slides.map((v,j)=>`<button type="button" data-pframe="${j}" aria-label="${esc(v.gate||v.allowed===false?'Закрытый арт':frameTitle(v.title,v.id)||'Кадр '+(j+1))}" ${j===i?'aria-current="true"':''}>${v.gate&&!v.shot?`<span class="pack-strip-more">+${v.count}</span>`:v.isVideo?`<span class="pack-video-thumb"><img alt="" src="${esc(v.poster)}"><small>▶</small></span>`:frameCover(v)}</button>`).join(''):'';
 paint({title:pack.title,label:a.gate?'Коллекция · '+artCount(pack.count):title?'Коллекция · '+title:'Коллекция',meta:a.isVideo?'Видео':a.gate?tierText:artCount(pack.count),position:slides.length>1?`${i+1} / ${slides.length}`:'',stage,film,nav:[slides.length>1,slides.length>1],actions:'<button type="button" data-pinfo>О коллекции</button><button type="button" data-pshare>Поделиться</button>'+(window.foxieVideo?.hasPack(pack.id)?'<button type="button" data-pplay-video>Смотреть видео</button>':'')});
 if(previous)$('[aria-current=true]')?.focus({preventScroll:true});else if(!viewer.contains(document.activeElement))$('[data-g-action=dismiss]')?.focus({preventScroll:true});
 if(a.isVideo)stopSlide=window.foxieVideo.mountSlide(a,$('.fm3-stage'));
 else if(!lockedSlide){
  const ready=a.tier>0?frameMedia(pack.id,a.id):Promise.resolve(safePath(a.shot));
  void ready.then(src=>{
   if(t!==ticket||!viewer?.open)return;
   if(!src)throw Error('Не удалось открыть изображение.');
   const im=new Image();im.alt=title||'Иллюстрация';
   im.onload=()=>{if(t===ticket&&viewer?.open)$('[data-pack-photo]')?.replaceWith(im);};
   im.onerror=()=>{if(t===ticket&&viewer?.open)frameError();};
   im.src=src;
  }).catch(()=>{if(t===ticket&&viewer?.open)frameError();});
 }
 loadThumbnails();
}
function frameError(){
 const box=$('[data-pack-photo]');if(box)box.innerHTML='<div><p>Не удалось открыть изображение.</p><button type="button" data-preload-frame>Повторить</button></div>';
}
async function studioOpen(trigger,selected,focus){
 if(!admin()||viewer?.open||studioBusy||uploading||studioPreview)return;
 pack=null;studio=true;if(trigger?.isConnected&&!dialog.contains(trigger))opener=trigger;
 model=null;order=null;savedEditorData='';archiveAsk=false;arts=new Map();books=[];cursor=null;cataloguePending=false;catalogueError='';
 const t=++ticket;
 dlg('<h2>Коллекции артов</h2>'+status());if(!dialog.open)dialog.showModal();alert('Загружаю список коллекций…');
 void loadArts().catch(()=>{});
 try{
  const r=await call('studio');if(t!==ticket||!admin())return;
  if(!Array.isArray(r.packs))throw Error('Не удалось прочитать список коллекций.');
  books=r.packs.filter(p=>idOK(p?.id)&&p.data&&Array.isArray(p.data.items));recoverMedia(r);
  if(selected){const item=books.find(p=>p.id===selected);if(!item)throw Error('Коллекция недоступна.');model=structuredClone(item);savedEditorData=JSON.stringify(model.data);}
  studioPaint();
  if(focus==='heroes')$('[data-phero]',dialog)?.focus();
  if(focus==='access')$('[name=mode]',dialog)?.focus();
 }catch(e){if(t===ticket){dlg('<h2>Коллекции артов</h2>'+status()+'<button type="button" data-pstudio data-pstudio-retry="1">Повторить загрузку списка</button>');alert(e.message);}}
}
async function loadArts(){
 if(cataloguePending)return;
 const t=ticket,registry=arts;cataloguePending=true;catalogueError='';
 try{
  const url=artEndpoint+'gallery'+(cursor?'?'+new URLSearchParams({cursor}):'');
  const response=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Не удалось загрузить каталог артов.');
  const r=await response.json();
  if(!Array.isArray(r.items)||r.nextCursor!==null&&!/^[A-Za-z0-9_-]{1,160}$/.test(r.nextCursor??''))throw Error('Не удалось прочитать каталог артов.');
  if(t!==ticket||!admin()||arts!==registry)return;
  for(const a of r.items){if(idOK(a.artId)&&['free','club'].includes(a.access))arts.set(a.artId,{title:a.title,tier:a.access==='club'?Number(a.clubTier):0});}
  cursor=r.nextCursor;
 }catch(e){if(t===ticket)catalogueError=e.message;}
 finally{
  if(t===ticket){cataloguePending=false;syncCatalogue();}
 }
}
const packStatus={published:'На сайте',draft:'Черновик',archived:'В архиве'};
function studioCards(){
 if(!books.length)return '<p>Коллекций пока нет. Создай первую, чтобы добавить арты.</p>';
 return '<ul class="pack-manage-list">'+books.map(p=>`<li><div><strong>${esc(p.data.title)}</strong><small>${packStatus[p.status]??''} · ${artCount(p.data.items.length)}</small></div><div class="pack-row"><button type="button" data-pedit="${p.id}" aria-label="Редактировать: ${esc(p.data.title)}">Редактировать</button><button type="button" data-pmanage="${p.id}" aria-label="${p.status==='archived'?'Восстановить':'В архив'}: ${esc(p.data.title)}">${p.status==='archived'?'Восстановить':'В архив'}</button></div></li>`).join('')+'</ul>';
}
function catalogueMarkup(d){
 return `<label class="pack-field">Добавить опубликованный арт<select data-padd ${cataloguePending?'disabled':''}><option value="">${cataloguePending?'Загружаю…':'Выбери работу'}</option>${[...arts].filter(([id,a])=>!a.upload&&!d.items.some(v=>v.id===id)).map(([id,a])=>`<option value="${id}">${esc(a.title)} · ${labels[a.tier]}</option>`).join('')}</select></label>${catalogueError?'<p>Каталог артов не загрузился. Коллекцию всё равно можно редактировать.</p><button type="button" data-pmore>Повторить загрузку каталога</button>':cursor?'<button type="button" data-pmore>Загрузить ещё арты</button>':''}`;
}
function syncCatalogue(){
 const target=$('[data-pack-catalogue]',dialog);
 if(model&&target&&!studioBusy&&!uploading){target.innerHTML=catalogueMarkup(model.data);paintPreviews();paintStudioThumbnails();syncOrder();}
}
function studioPaint(){
 clearThumbPress();
 const head='<h2>Коллекции артов</h2>';
 if(!model){studioThumbObserver?.disconnect();studioThumbObserver=null;dlg(head+'<button type="button" data-pnew class="pack-primary">Создать коллекцию</button>'+studioCards()+status(),true);return;}
 const d=model.data;
 const archived=model.status==='archived',draft=model.status==='draft',saved=Boolean(model.id);
 const saveValue=archived?'archived':draft?'draft':'published';
 const saveLabel=archived?'Сохранить в архиве':draft?'Сохранить черновик':saved?'Сохранить изменения':'Опубликовать';
 const restoreLabel=model.published_at?'Вернуть на сайт':'Вернуть в черновики';
 const toolBar=`<div class="pack-manage-bar pack-row"><button type="button" data-pstudio-list>← К списку</button>${archived?`<button type="button" data-ptransition="restore">${restoreLabel}</button>`:saved?`<button type="button" data-parchive>В архив</button>`:''}<button form="fox-pack-editor" name="result" type="submit" value="${saveValue}" class="pack-primary">${saveLabel}</button></div>`;
 const confirm=archiveAsk?`<section class="pack-archive-confirm" role="group" aria-label="Подтверждение архива"><strong>Убрать «${esc(d.title)}» в архив?</strong><p>${draft?'Черновик можно будет восстановить.':'Коллекция исчезнет с сайта. Отдельно опубликованные арты не изменятся.'}</p><div class="pack-row"><button type="button" data-ptransition="archive">Подтвердить архив</button><button type="button" data-parchive-cancel>Отмена</button></div></section>`:'';
 const actual=(a)=>d.mode==='club'?d.tier:d.mode==='mixed'?a.tier:0;
 const warning=d.items.some(a=>arts.has(a.id)&&!arts.get(a.id).upload&&actual(a)>arts.get(a.id).tier)?'<p class="pack-warning">Работы с более низким доступом вне коллекции останутся доступны отдельно. Чтобы закрыть и отдельный арт, измени его уровень в редакторе артов.</p>':'';
 const covers=Object.entries(sides).map(([k,name])=>{
   const f=d.covers[k],g=f??d.covers.default??(d.items[0]?{id:d.items[0].id,x:50,y:50}:null);
   const item=g&&arts.get(g.id),img=item&&!item.upload&&(item.tier>0?artEndpoint+'artworks/'+g.id+'/teaser':artEndpoint+'artworks/'+g.id+'/preview');
   return `<fieldset><legend>${name}</legend>${item?.upload?`<img class="pack-crop" data-private-preview="${g.id}" data-surface="${k}" style="object-position:${g.x}% ${g.y}%" alt="">`:img?`<img class="pack-crop" data-surface="${k}" src="${img}" style="object-position:${g.x}% ${g.y}%" alt="" data-pack-img>`:''}
   <select data-pcover="${k}" aria-label="Кадр: ${name}"><option value="">${k==='default'?'Первый арт':'Общая обложка'}</option>${d.items.map((a,i)=>`<option value="${a.id}" ${f?.id===a.id?'selected':''}>${esc(editorTitle(a)||'Кадр '+(i+1))}</option>`).join('')}</select>
   ${d.coverStyle==='clear'&&g&&hashOK(d.coverMedia?.[g.id]?.sharp)?`<button type="button" data-pcover-refresh="${g.id}">Обновить обложку из этого арта</button>`:''}
   ${d.coverStyle&&g?`<details class="pack-cover-source"><summary>${coverSources.has(g.id)?'Файл обложки выбран':'Выбрать файл кадра при необходимости'}</summary><label class="pack-field">Файл того же кадра<input type="file" data-pcover-source="${g.id}" accept="image/jpeg,image/png,image/webp"></label></details>`:''}
   ${f&&(d.coverStyle!=='clear'||k==='home'||k==='default')?`<label class="pack-field">По горизонтали<input type="range" min="0" max="100" value="${f.x}" data-ppos="${k}:x"></label><label class="pack-field">По вертикали<input type="range" min="0" max="100" value="${f.y}" data-ppos="${k}:y"></label>`:''}</fieldset>`;
 }).join('');
 dlg(head+`<div class="pack-studio-tools"><div data-porder-regular class="pack-row">${toolBar}${d.items.length>1?'<button type="button" data-porder-start>Расставить арты</button>':''}</div><div data-porder-controls hidden><p>Нажимай на миниатюры в нужном порядке.</p><div class="pack-row"><button type="button" class="pack-primary" data-porder-apply>Применить</button><button type="button" data-porder-cancel>Отмена</button><small data-porder-count aria-live="polite"></small></div></div>${status()}</div>`+confirm+`<form id="fox-pack-editor" data-pform><label class="pack-field">Название<input name="title" value="${esc(d.title)}" maxlength="90" required></label><label class="pack-field">Описание<textarea name="description" maxlength="1200">${esc(d.description)}</textarea></label>
 <div class="pack-fields"><label class="pack-field">Доступ<select name="mode"><option value="open" ${d.mode==='open'?'selected':''}>Открытая</option><option value="mixed" ${d.mode==='mixed'?'selected':''}>Смешанная</option><option value="club" ${d.mode==='club'?'selected':''}>Целиком по подписке</option></select></label>${d.mode==='club'?'<label class="pack-field">Уровень всей коллекции<select name="tier">'+opts(d.tier,1)+'</select></label>':''}</div>
 <fieldset><legend>Работы и порядок</legend>
 <label class="pack-field">Загрузить новые арты<input type="file" data-pfiles multiple accept="image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp" ${uploading?'disabled':''}></label>
 <small>JPG, PNG или WebP, до 32 МБ за файл. Выбрать можно сразу несколько.</small>
 ${window.foxieVideo?.stageForCollection?'<label class="pack-field">Добавить видео<input type="file" data-pvideo-files multiple accept="video/mp4,.mp4"></label><small>MP4 до 32 МБ и 60 секунд, максимум 8 видео. Обложка коллекции не меняется.</small>':''}
 ${uploadErrors.length?`<ul class="pack-list">${uploadErrors.map(x=>`<li>${esc(x.file.name)}: ${esc(x.error)}</li>`).join('')}</ul><button type="button" data-pretry>Повторить неудачные загрузки</button>`:''}
 ${[...fresh].some(([id,x])=>(!x.packId||x.packId===model.id)&&!d.items.some(a=>a.id===id))?`<label class="pack-field">Добавить из загруженных ранее<select data-padd><option value="">Выбери работу</option>${[...fresh].filter(([id,x])=>(!x.packId||x.packId===model.id)&&!d.items.some(a=>a.id===id)).map(([id,a])=>`<option value="${id}">${esc(a.title||'Арт '+id.slice(0,8))}</option>`).join('')}</select></label>`:''}
 <ol class="pack-list">${mixedRefs(d).map((ref,pos,refs)=>{
 const movement=`<button type="button" data-pshift="${pos}:-1" ${pos===0?'disabled':''} aria-label="Поднять">↑</button><button type="button" data-pshift="${pos}:1" ${pos===refs.length-1?'disabled':''} aria-label="Опустить">↓</button>`;
 if(ref.type==='video'){
  const v=d.videoSlots.find(s=>s.id===ref.id);
  return `<li class="pack-studio-item"><span class="pack-video-item-mark" aria-hidden="true">▶</span><div class="pack-studio-item-fields"><strong>${pos+1}. Видео · ${esc(videoLabel(d,v))}</strong><label class="pack-field">Название видео<input data-pvideo-title="${v.id}" value="${esc(v.title)}" maxlength="120" required></label>${d.mode==='mixed'?`<label class="pack-field">Доступ видео<select data-pvideo-access="${v.id}"><option value="free" ${v.access==='free'?'selected':''}>Бесплатно</option><option value="vip" ${v.access==='vip'?'selected':''}>VIP</option></select></label>`:''}<div class="pack-row"><button type="button" data-pvideo-preview="${v.id}">Посмотреть</button>${movement}<button type="button" data-pvideo-remove="${v.id}">Убрать</button></div></div></li>`;
 }
 const i=d.items.findIndex(a=>a.id===ref.id),a=d.items[i];
 return `<li class="pack-studio-item">${studioThumbnail(a,i)}<div class="pack-studio-item-fields"><strong>${pos+1}. ${esc(editorTitle(a)||'Без названия')}</strong>${`<label class="pack-field">Название кадра (необязательно)<input data-ptitle="${i}" value="${esc(editorTitle(a))}" maxlength="90" placeholder="Можно оставить пустым"></label>`}<div class="pack-row"><button type="button" data-pstudio-frame="${i}">Посмотреть</button>${movement}<button type="button" data-premove="${i}">Убрать</button></div>${d.mode==='mixed'?'<select data-part-tier="'+i+'" aria-label="Уровень арта">'+opts(a.tier,arts.get(a.id)?.tier??0)+'</select>':''}</div></li>`;}).join('')}</ol>
 <div data-pack-catalogue>${catalogueMarkup(d)}</div>${warning}</fieldset>
 <fieldset><legend>Героини коллекции</legend><div class="pack-row">${Object.entries(heroNames).map(([id,name])=>`<label ${window.FoxRoster?.shown(id)===false?'style="display:none"':''}><input type="checkbox" data-phero="${id}" ${(d.heroes??[]).includes(id)?'checked':''}> ${name}</label>`).join('')}</div><small>Коллекция попадёт в фильтры выбранных героинь, а также героинь уже опубликованных артов внутри.</small></fieldset>
 <h3>Обложки витрин</h3><label class="pack-field">Вид обложек для всех<select name="coverStyle"><option value="" ${d.coverStyle?'':'selected'}>Как сейчас</option><option value="blur" ${d.coverStyle==='blur'?'selected':''}>Размытые</option><option value="clear" ${d.coverStyle==='clear'?'selected':''}>Чёткие, целиком</option></select></label><p class="pack-desc">Для Главной, Ленты и Галереи. Чёткая обложка (до ${imageMaxEdge} пикселей по длинной стороне) видна всем. Доступ к платному кадру в просмотрщике по подписке.</p><div class="pack-fields ${d.coverStyle==='clear'?'pack-studio-covers-clear':d.coverStyle==='blur'?'pack-studio-covers-blur':''}">${covers}</div><div class="pack-row"><label><input type="checkbox" name="pin" ${d.pin?'checked':''}> Закрепить на Главной</label><label><input type="checkbox" name="popular" ${d.popular?'checked':''}> Участвует в «Популярных»</label></div>
 <div class="pack-row">${!saved?'<button name="result" value="draft">Сохранить черновик</button>':''}<button name="result" value="${draft?'draft':saveValue}" class="pack-primary">${saveLabel}</button>${draft?'<button name="result" value="published" type="submit">Опубликовать</button>':''}</div></form>`,true);
 if(uploading||studioBusy){for(const x of dialog.querySelectorAll('input,textarea,select,button:not([data-pclose])'))x.disabled=true;}
 paintPreviews();paintStudioThumbnails();syncOrder();
}
function updateBook(res){archiveAsk=false;for(const x of res.data?.items??[])if(fresh.has(x.id))fresh.get(x.id).packId=res.id;books=[res,...books.filter(p=>p.id!==res.id)];model=structuredClone(res);coverSources.clear();savedEditorData=JSON.stringify(model.data);studioPaint();refresh(true);window.dispatchEvent(new Event('foxie:gallery-packs-changed'));}
document.addEventListener('error',e=>{if(e.target.matches?.('img[data-pack-img]'))e.target.hidden=true;},true);
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-popen],[data-pstudio],dialog.foxpack-editor button,.fm3-collection-view button[data-pframe],.fm3-collection-view button[data-pinfo],.fm3-collection-view button[data-pshare],.fm3-collection-view button[data-pcopy],.fm3-collection-view button[data-pback],.fm3-collection-view button[data-pclub],.fm3-collection-view button[data-plike],.fm3-collection-view button[data-plogin],.fm3-collection-view button[data-preload-frame]');if(!b)return;
 const d=b.dataset;
 if(d.popen){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();return openPack(d.popen,b,viewer?.contains(b)?pendingFocus:null);}
 if('pstudio' in d)return studioOpen(b);
 if('pclose' in d){if(dismissStudioPreview()||finishOrder(false))return;if(!studio||mayLeaveEditor())close();return;}
 if('plogin' in d)return signIn();
 if('pback' in d||'preloadFrame' in d)return showFrame(index);
 if('pplayVideo' in d&&pack){const id=pack.id;return window.foxieVideo?.openCover(id,b,()=>openPack(id,opener,currentFocus(),info));}
 if('pinfo' in d){ticket++;return detail();}
 if('pshare' in d||'pcopy' in d)return shareCollection(b,'pcopy' in d);
 if('pclub' in d){try{sessionStorage.setItem('fox-pack-return',JSON.stringify({id:pack.id,focus:currentFocus(),origin:route()}));}catch{}window.fm2Gallery.closeCollection(()=>{location.hash='#club';});return;}
 if(d.pframe!==undefined)return showFrame(Number(d.pframe));
 if(d.pstep)return showFrame(index+Number(d.pstep));
 if('plike' in d){
  if(!account()?.isSignedIn())return signIn();const p=pack,active=heartAccount;b.disabled=true;
  try{const r=await call('detail/'+p.id+'/like',{liked:!p.liked});if(active===heartAccount)syncHeart(p.id,r);}catch(e){alert(e.message);}finally{b.disabled=false;}return;
 }
 if(!studio||!admin()||uploading||studioBusy)return;
 function startEdit(p,ask=false){if(!p)return;model=structuredClone(p);order=null;coverSources.clear();savedEditorData=JSON.stringify(model.data);uploadErrors=[];archiveAsk=ask;dialog.scrollTop=0;studioPaint();if(ask)$('[data-ptransition=archive]')?.focus();}
 if('porderStart' in d)return beginOrder();
 if('porderCancel' in d)return finishOrder(false);
 if('porderApply' in d)return finishOrder(true);
 if(d.porderThumb){
  if(e.detail&&skipThumbClick?.button===b&&performance.now()<skipThumbClick.until){skipThumbClick=null;return;}
  if(order)return toggleOrder(d.porderThumb);
  return studioFrame(model?.data.items.findIndex(a=>a.id===d.porderThumb),b);
 }
 if(d.pstudioFrame!==undefined)return studioFrame(Number(d.pstudioFrame),b);
 if(order&&('pstudioList' in d||'premove' in d||'pmove' in d||'ptransition' in d||'parchive' in d))return;
 if('pretry' in d)return addFiles(uploadErrors);
 if('pstudioList' in d){if(!mayLeaveEditor())return;model=null;coverSources.clear();savedEditorData='';uploadErrors=[];archiveAsk=false;dialog.scrollTop=0;return studioPaint();}
 if('pnew' in d)return startEdit({data:defaults()});
 if(d.pedit)return startEdit(books.find(p=>p.id===d.pedit));
 if(d.pmanage){
  const p=books.find(p=>p.id===d.pmanage);startEdit(p,p?.status!=='archived');
  if(p?.status==='archived')$('[data-ptransition=restore]')?.focus();
  return;
 }
 if('parchive' in d){archiveAsk=true;dialog.scrollTop=0;studioPaint();return $('[data-ptransition=archive]')?.focus();}
 if('parchiveCancel' in d){archiveAsk=false;return studioPaint();}
 if(!model)return;
 const data=model.data;
 if(d.pcoverRefresh){
  const id=d.pcoverRefresh;
  if(order||data.coverStyle!=='clear'||!hashOK(data.coverMedia?.[id]?.sharp))return;
  const surface=b.closest('fieldset').querySelector('[data-pcover]').dataset.pcover;
  delete data.coverMedia[id];studioPaint();$(`[data-pcover="${surface}"]`,dialog)?.focus({preventScroll:true});
  return alert('Обложка обновится из выбранного арта при сохранении коллекции. Можно также выбрать файл кадра.',true);
 }
 if(d.pvideoPreview)return studioVideo(data.videoSlots?.find(v=>v.id===d.pvideoPreview),b);
 if(d.pvideoRemove){if(order)return;data.videoSlots=data.videoSlots?.filter(v=>v.id!==d.pvideoRemove);saveMixedRefs(data,mixedRefs(data));return studioPaint();}
 if(d.pshift){
  if(order)return;
  const refs=mixedRefs(data),[i,delta]=d.pshift.split(':').map(Number),j=i+delta;
  if(refs[i]&&refs[j]){[refs[i],refs[j]]=[refs[j],refs[i]];if(data.videoSlots?.length)saveMixedRefs(data,refs);else{const m=new Map(data.items.map(a=>[a.id,a]));data.items=refs.map(r=>m.get(r.id));}}
  return studioPaint();
 }
 if(d.premove!==undefined){const [a]=data.items.splice(+d.premove,1);for(const k of Object.keys(data.covers))if(data.covers[k].id===a.id)delete data.covers[k];return studioPaint();}
 if(d.pmove){const [i,n]=d.pmove.split(':').map(Number),j=i+n;if(data.items[j])[data.items[i],data.items[j]]=[data.items[j],data.items[i]];return studioPaint();}
 if('pmore' in d){void loadArts();syncCatalogue();return;}
 if(d.ptransition){
  const action=d.ptransition,t=ticket,m=model;
  if(action==='archive'&&!archiveAsk)return;
  studioBusy=true;studioPaint();alert('Сохраняю…');
  try{
   const res=await call('studio/'+m.id+'/'+action,{revision:m.revision});if(t!==ticket||!admin())return;
   studioBusy=false;updateBook(res);alert(action==='archive'?'Коллекция в архиве.':res.status==='draft'?'Коллекция вернулась в черновики.':'Коллекция вернулась на сайт.',true);
  }catch(e){if(t===ticket){studioBusy=false;studioPaint();alert(e.message);}}
 }

});
dialog.addEventListener('input',e=>{
 if(!studio||!model||!admin())return;const a=e.target,d=model.data;
 if(['title','description'].includes(a.name))d[a.name]=a.value;
 if(a.dataset.pvideoTitle){const v=d.videoSlots?.find(v=>v.id===a.dataset.pvideoTitle);if(v)v.title=a.value;}
 if(a.dataset.ptitle!==undefined)d.items[Number(a.dataset.ptitle)].title=frameTitle(a.value,d.items[Number(a.dataset.ptitle)].id);
 if(a.dataset.ppos){const [k,p]=a.dataset.ppos.split(':');d.covers[k][p]=Number(a.value);for(const im of dialog.querySelectorAll('.pack-crop')){const f=d.covers[im.dataset.surface]??d.covers.default;if(f)im.style.objectPosition=f.x+'% '+f.y+'%';}}
});
dialog.addEventListener('change',e=>{
 if(!studio||!model||!admin())return;const a=e.target,d=model.data;
 if('pvideoFiles' in a.dataset&&a.files?.length)return stageVideoFiles([...a.files]);
 if(a.dataset.pvideoAccess){const v=d.videoSlots?.find(v=>v.id===a.dataset.pvideoAccess);if(v)v.access=a.value;return studioPaint();}
 if('pfiles' in a.dataset&&a.files?.length)return addFiles([...a.files].map(file=>({file,id:crypto.randomUUID()})));
 if(a.dataset.pcoverSource&&d.items.some(x=>x.id===a.dataset.pcoverSource)){
  const file=a.files?.[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>32*1024*1024){a.value='';return alert('Для обложки выбери JPG, PNG или WebP до 32 МБ.');}
  const id=a.dataset.pcoverSource;coverSources.set(id,file);if(d.coverMedia)delete d.coverMedia[id];studioPaint();return alert('Файл обложки выбран. Сохрани коллекцию, чтобы применить его.',true);
 }
 if(a.name==='coverStyle'){if(a.value)d.coverStyle=a.value;else{delete d.coverStyle;delete d.coverMedia;}return studioPaint();}
 if(a.name==='mode'){d.mode=a.value;return studioPaint();}
 if(a.name==='tier'){d.tier=Number(a.value);return studioPaint();}
 if(['pin','popular'].includes(a.name))d[a.name]=a.checked;
 if(a.dataset.phero){const h=a.dataset.phero;d.heroes=[...new Set([...(d.heroes??[]).filter(v=>v!==h),...(a.checked?[h]:[])])];}
 if(a.dataset.pcover){if(a.value)d.covers[a.dataset.pcover]={id:a.value,x:50,y:50};else delete d.covers[a.dataset.pcover];return studioPaint();}
 if(a.dataset.partTier!==undefined){d.items[Number(a.dataset.partTier)].tier=Number(a.value);return studioPaint();}
 if('padd' in a.dataset&&arts.has(a.value)){const item=arts.get(a.value);d.items.push({id:a.value,tier:item.tier,...item.upload?{title:item.title}:{}});return studioPaint();}
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!dialog.contains(f)&&!(viewer?.contains(f)&&f.matches('[data-pcomment]')))return;
 e.preventDefault();const b=e.submitter;if(!b)return;b.disabled=true;
 try{
  if('pform' in f.dataset&&studio&&admin()&&!uploading&&!studioBusy&&!order){
   const t=ticket,m=model,intent=b.value;
   studioBusy=true;studioPaint();alert('Сохраняю…');
   try{
    const alive=()=>t===ticket&&studio&&model===m&&admin();
    if(m.data.coverStyle)alert('Готовлю обложки…');
    const compiled={...m.data};
    if(m.data.videoSlots?.length){
     compiled.videoSlots=m.data.videoSlots.map(v=>({...v,title:v.title.trim()||'Видео коллекции',access:m.data.mode==='club'?'vip':m.data.mode==='open'?'free':v.access}));
     compiled.timeline=mixedRefs(m.data);
    }
    const data=await prepareCoverMedia(compiled,alive);
    if(!alive())return;
    const res=await call(m.id?'studio/'+m.id+'/save':'create',{...data,status:intent,revision:m.revision});
    if(t!==ticket||!admin())return;
    studioBusy=false;updateBook(res);alert(m.status==='published'?'Изменения сохранены.':res.status==='published'?'Коллекция опубликована.':'Коллекция сохранена.',true);
   }catch(e){if(t===ticket){studioBusy=false;studioPaint();alert(e.message);}}
  }
  if('pcomment' in f.dataset&&pack){
   const text=f.elements.comment.value.trim(),p=pack;
   if(lastComment!==text){reqKey=crypto.randomUUID();lastComment=text;}
   Object.assign(p,await call('detail/'+p.id+'/comment',{text,key:reqKey}));if(pack!==p||!viewer?.open)return;
   reqKey=lastComment=null;detail(true);alert('Комментарий опубликован.',true);
  }
 }catch(e){alert(e.message);}finally{b.disabled=false;}
});
dialog.addEventListener('pointerdown',e=>{
 const button=e.target.closest('[data-porder-thumb]');
 if(!button||!e.isPrimary||e.button!==0||!orderAvailable())return;
 clearThumbPress();skipThumbClick=null;
 const press={id:e.pointerId,x:e.clientX,y:e.clientY,button,timer:setTimeout(()=>{
  if(thumbPress!==press||!button.isConnected||!orderAvailable())return;
  skipThumbClick={button,until:Infinity};beginOrder(button.dataset.porderThumb);
 },480)};
 thumbPress=press;
});
window.addEventListener('pointermove',e=>{
 if(thumbPress?.id===e.pointerId&&Math.hypot(e.clientX-thumbPress.x,e.clientY-thumbPress.y)>9)clearThumbPress();
},{passive:true});
for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
 if(!e.isPrimary)return;
 if(skipThumbClick)skipThumbClick.until=performance.now()+500;
 if(thumbPress?.id===e.pointerId)clearThumbPress();
});
dialog.addEventListener('contextmenu',e=>{if(e.target.closest('[data-porder-thumb]'))e.preventDefault();});
dialog.addEventListener('cancel',e=>{e.preventDefault();if(!dismissStudioPreview()&&!finishOrder(false)&&(!studio||mayLeaveEditor()))close();});
 new MutationObserver(ping).observe(root,{childList:true,subtree:true});
 addEventListener('hashchange',()=>{if(dialog.open)close();ping();try{const p=JSON.parse(sessionStorage.getItem('fox-pack-return'));if(p?.id&&(route()==='gallery'||route()===p.origin)){sessionStorage.removeItem('fox-pack-return');openPack(p.id,null,p.focus??(p.art?{id:p.art}:null));}}catch{}});
 for(const type of ['foxie:club-session-cleared','foxie:feed-account-change','foxie:club-access-changed','foxie:club-status-confirmed'])addEventListener(type,()=>{if(studio&&!admin())close();else if(viewId&&viewer?.open)openPack(viewId,opener,currentFocus(),info);ping();});
 // Refresh an open gallery without polling other routes or interrupting edits.
 function checkGallery(){
  if(route()==='gallery'&&!document.hidden&&!viewer?.open&&!dialog.open&&
    !document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))refresh();
 }
 addEventListener('hashchange',checkGallery);
 setInterval(checkGallery,60000);
 document.addEventListener('visibilitychange',checkGallery);
 addEventListener('focus',()=>refresh());
 addEventListener('online',()=>{if(['home','gallery','feed'].includes(route())){failures=0;refresh(true);}});
 addEventListener('foxie:studio-public-change',()=>refresh(true));
 const link=new URL(location.href).searchParams.get('collection');if(idOK(link))openPack(link);ping();
})();
