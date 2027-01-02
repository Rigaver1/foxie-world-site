(()=>{'use strict';
const api='/api/v1/';
const loopback=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname);
const publicBase=loopback?api:location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true
 ?'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/':'';
const drafts='studio/art-drafts', root=document.getElementById('app');
const nativeArtEntry='button[data-studio-module="arts"]';
let healthRequest=null, newsEnabled=false;
let mediaLibraryEnabled=false, viewerHdEnabled=false, viewerHdGenerate=false;
let shopEnabled=false, shopSetsEnabled=false;
const uid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const newKey=()=>crypto.randomUUID();
const describe={START_LIKES:'Не удалось сохранить стартовые лайки. Повторите публикацию.',ART_ACCESS_FIXED:'Доступ уже опубликованного арта нельзя изменить. Создайте новый арт с нужным доступом.',SESSION_REQUIRED:'Сеанс закончился. Войдите снова.',STUDIO_REQUIRED:'У аккаунта больше нет доступа к Studio.',
  INVALID_DRAFT:'Проверьте название и описание.',INVALID_IMAGE:'Сервер не смог проверить изображение или подготовить превью. Попробуйте пересохранить файл как статичный PNG, JPEG или WebP.',
  UPLOAD_CANCELED:'Загрузка остановлена. Можно повторить отправку файла.',TOO_LARGE:'Файл больше 8 МиБ.',DRAFT_CHANGED:'Этот черновик изменился. Текст в форме оставлен. Загрузите актуальную версию перед следующим действием.',
  PREVIEW_CHANGED:'Проверенное изображение изменилось. Откройте актуальную версию.',PREVIEW_NOT_READY:'Проверенного превью пока нет.',
  ART_CHANGED:'Публикация изменена в другом окне. Откройте актуальную версию.',ART_ARCHIVED:'Этот арт в архиве.',
  KEY_REUSED:'Запрос расходится с предыдущим. Откройте актуальную версию.',NOT_FOUND:'Материал недоступен.',
  STORAGE_UNAVAILABLE:'Файл временно недоступен. Повторите действие.',WRITE_RETRYABLE:'Не удалось подтвердить результат. Повторите то же действие.'};
const idOK=v=>typeof v==='string'&&uid.test(v);
let galleryEdit=null;
let enabled=false, opener, model=null, lifetime=0, working=false, previewURL='', approved='', pending=null, source='gallery', checkedName='';
let mounted=null, section=null, lastCursor=null, sourceTrigger=null;
const adapters=new Set();
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node;};
const button=(text,action,cls='')=>{const node=el('button',text,cls);node.type='button';node.addEventListener('click',action);return node;};
const artLink=(id)=>'#studio-art-'+id;
const currentRoute=()=>location.hash.replace(/^#/,'')||'home';
const dialog=el('dialog',null,'fsap-editor foxie-publisher');dialog.id='fsap-art-dialog';dialog.setAttribute('aria-labelledby','fsap-title');
dialog.innerHTML=`<div class="foxie-publisher-heading"><h2 id="fsap-title">Публикация арта</h2><button type="button" data-action="close" aria-label="Закрыть публикацию арта">×</button></div><div class="foxie-publisher-body">
<p data-part="stage" class="fsap-stage"></p><p data-part="status" role="status" aria-live="polite" aria-atomic="true" tabindex="-1"></p><div class="fsap-layout">
<aside><details class="fsap-drafts"><summary>Незавершённое и опубликованное</summary><button type="button" data-action="new">Новый арт</button><ul data-part="drafts"></ul></details></aside>
<section><div data-part="asset"><div class="fsap-file"><label for="fsap-art-image"><span class="fsap-file-button">Выбрать арты</span><input id="fsap-art-image" type="file" name="image" multiple accept="image/png,image/jpeg,image/webp" aria-describedby="fsap-file-limits"></label><small id="fsap-file-limits">PNG, JPEG или WebP. От 1 до 20 файлов, до 8 МиБ на файл и до 40 МиБ вместе. Оригиналы хранятся закрыто.</small></div><p data-part="fileSummary" class="fsap-file-summary"></p>
<section data-part="batch" hidden aria-label="Очередь артов"><h3>Очередь артов</h3><p data-part="batchStatus" role="status" aria-live="polite"></p><ul data-part="batchRows"></ul></section>
<div class="fsap-actions"><button type="button" data-action="showPreview" hidden>Посмотреть арт</button><button type="button" data-action="review" hidden>Загрузить предпросмотр</button><button type="button" data-action="reload" hidden>Обновить версию, не теряя текст</button></div>
<div data-part="uploadProgress" hidden><label>Отправка оригинала <progress max="1" value="0"></progress></label> <button type="button" data-action="cancelUpload">Остановить загрузку</button></div><figure data-part="preview" hidden><img alt="Предпросмотр одного арта"><figcaption>Предпросмотр · не публикует материал</figcaption><small class="fsap-format" data-part="imageFormat" hidden></small><button type="button" data-action="previewBack">← Назад к редактированию</button></figure>
<form data-part="form" id="fsap-art-form" hidden><label>Название (необязательно)<input name="title" maxlength="120" placeholder="Можно оставить пустым"></label><label>Описание<textarea name="body" maxlength="2000" rows="4"></textarea></label><div data-part="attribution" hidden><input type="hidden" name="author" value="studio"><fieldset data-part="heroes"><legend>Героини на арте</legend><strong data-part="byline" aria-live="polite"></strong><small>Первая выбранная героиня станет автором. Арт появится в профилях всех отмеченных героинь.</small></fieldset><div><strong>Теги</strong><ul data-part="tags" aria-label="Автоматические теги"></ul></div><label>В какую подборку<select name="collectionId"></select></label><div class="fsap-actions"><button type="button" data-action="collectionsRetry" hidden>Обновить список подборок</button></div><details data-part="newCollection"><summary>Создать подборку</summary><label>Название новой подборки<input name="collectionName" maxlength="80"></label><button type="button" data-action="collectionCreate">Создать</button></details></div><div data-part="accessMode" hidden><label>Доступ к арту<select name="access"><option value="free">Бесплатно</option><option value="paid">Платный арт</option></select></label><label data-part="clubTierField" hidden>Минимальный тариф<select name="clubTier"><option value="1">Basic</option><option value="2">Premium</option><option value="3">VIP</option></select></label><small data-part="accessHelp"></small></div><label style="display:flex!important;align-items:center;gap:12px;padding:14px;background:#203458;border:1px solid #699bff;border-radius:12px;color:white;cursor:pointer"><input type="checkbox" data-part="addGame" style="display:block!important;position:static!important;appearance:auto!important;opacity:1!important;visibility:visible!important;width:24px!important;height:24px!important;accent-color:#528aff;cursor:pointer"><span>Добавить в крутки игры</span></label><small>Приз за 5 побед до второго поражения. Доступно для бесплатных и клубных артов.</small></form>
<div data-part="queueActions" class="fsap-actions" hidden><div class="fsap-actions"><button type="button" data-action="batchApply" hidden>Применить настройки ко всем</button><button type="button" data-action="batchUpload">Опубликовать арт</button><button type="button" data-action="batchRetry" hidden>Повторить только ошибки</button></div></div><div class="fsap-actions"><button type="button" data-action="generateTeaser" hidden>Подготовить размытое превью</button><button type="button" data-action="generateHd" hidden>Подготовить чёткую копию для просмотра</button><button type="button" data-action="archive" hidden>Архивировать арт</button></div>
<div data-part="archiveConfirm" hidden><p>Арт исчезнет из Галереи и Ленты. Файлы и прежние связи останутся.</p><div class="fsap-actions"><button type="button" data-action="archiveYes">Подтвердить архив</button><button type="button" data-action="archiveNo">Отмена</button></div></div>
<div data-part="links" hidden><p>Где видно: Галерея, Лента FOXIE.</p><div class="fsap-actions"><a data-part="openArt">Открыть арт</a><a href="#gallery">В Галерею</a><a href="#feed">В Ленту</a></div></div></div></section></div></div><div class="fsap-release foxie-publisher-actions" data-part="release" hidden><span>Готово к выпуску в Галерею и Ленту</span><button type="submit" form="fsap-art-form" data-action="publish">Опубликовать арт</button></div>`;
const queueStyle=el('style',`
.fsap-score{display:grid;gap:6px;padding:12px;border-radius:16px;background:#ffffff0b;border:1px solid #ffffff1f;margin-bottom:12px}
.fsap-score[hidden]{display:none!important}.fsap-score>div{display:flex;align-items:center;gap:10px}.fsap-score input{min-width:0;flex:1}.fsap-score small{opacity:.75}

#fsap-art-dialog [data-part="preview"]>img{width:auto;height:auto;max-width:100%;max-height:min(56vh,540px);object-fit:contain;display:block;margin-inline:auto}
#fsap-art-dialog .fsap-format:not([hidden]){display:block;color:#e3cce4;margin-block-start:3px}
/* Preserve the entire frame on desktop and on the Mobile 2 viewer, without changing its tile or zoom. */
html body dialog.fm3-dialog.fm3-view-dialog .fm3-stage>img{object-fit:contain!important;object-position:center}
#fsap-view .fsap-public-item .fsap-figure>img{width:auto;height:auto;max-width:100%;max-height:min(78vh,1000px);max-height:min(78dvh,1000px);object-fit:contain;display:block;margin-inline:auto}
#fsap-art-dialog [data-part="queueActions"][hidden]{display:none!important}
#fsap-art-dialog [data-part="tags"]{display:grid;justify-items:start;gap:4px;padding:0;list-style:none;margin:6px 0}
#fsap-art-dialog [data-part="tags"] li{padding:3px 9px;border-radius:8px;background:#312839;color:#f6eafa}
#fsap-art-dialog [data-part="batch"]{margin-block:12px;padding:10px;border:1px solid #6b5675;border-radius:12px}
#fsap-art-dialog [data-part="batchRows"]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:7px;list-style:none;padding:0}
#fsap-art-dialog .fsap-queue-row{display:grid;gap:3px;min-width:0;overflow-wrap:anywhere;align-content:start}
#fsap-art-dialog .fsap-queue-row button{display:flex;align-items:center;text-align:left;gap:7px;min-height:44px;width:100%;overflow-wrap:anywhere;white-space:normal}
#fsap-art-dialog .fsap-queue-row button.fsap-queue-remove{width:auto;justify-self:start;margin:0;font-size:.81rem}
#fsap-art-dialog .fsap-queue-row button[aria-pressed=true]{outline:2px solid #d780b2;outline-offset:-2px}
#fsap-art-dialog .fsap-queue-row img{width:37px;height:44px;object-fit:contain;flex:0 0 auto;background:#19151e}
#fsap-art-dialog [data-part="batchRows"]{max-height:min(37vh,320px);overflow:auto}
`);if(publicBase)document.head.append(queueStyle);
function formatArtwork(w,h){
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1)return '';
 let a=w,b=h;while(b)[a,b]=[b,a%b];
 const ratio=Math.max(w/a,h/a)<=24?w/a+':'+h/a:'';
 return w+' × '+h+' px · '+(ratio|| (w>h?'горизонтальный':w<h?'вертикальный':'квадратный'));
}
function showArtworkFormat(img,w,h){
 const line=img.parentElement?.querySelector('[data-part="imageFormat"]');
 if(!line)return;
 const label=formatArtwork(w,h);line.textContent=label;line.hidden=!label;
}
const part=name=>dialog.querySelector(`[data-part="${name}"]`);
const action=name=>dialog.querySelector(`[data-action="${name}"]`);
const heroNames=window.FoxRoster?.names||Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'});
let attributionEnabled=false,paidArtEnabled=false,clubArtEnabled=false;
const tierNames=Object.freeze({1:'Basic',2:'Premium',3:'VIP'});
const form=part('form'),file=dialog.querySelector('[name=image]');
let batchRows=[],localFile=null,localRow=null,localReady=false,attachedCheck=null,uploadController=null;
const batchMaxFiles=20,batchMaxBytes=40*1024*1024;
function artMime(f){
 const ext=f.name.split('.').at(-1)?.toLowerCase();
 return f.type==='image/jpg'?'image/jpeg':f.type||({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'})[ext]||'';
}
function uploadError(f){
 if(f.size>8*1024*1024)return 'TOO_LARGE';
 if(!f.size||!/^image\/(?:png|jpeg|webp)$/.test(artMime(f)))return 'INVALID_IMAGE';
 return '';
}
function explainLocalFile(f,code){
 if(!f.size)return 'Файл пустой (0 байт).';
 if(code==='TOO_LARGE')return 'Файл '+sizeLabel(f.size)+' МиБ. На один арт можно до 8 МиБ.';
 if(code==='INVALID_IMAGE')return 'Формат не подходит. Выберите статичный PNG, JPEG или WebP.';
 return '';
}
function sizeLabel(bytes){return (bytes/(1024*1024)).toLocaleString('ru-RU',{maximumFractionDigits:2});}
async function inspectUploadFormat(f){
 const b=new Uint8Array(await f.arrayBuffer());
 const magic=(n,s)=>n+s.length<=b.length&&[...s].every((c,i)=>b[n+i]===c.charCodeAt(0));
 const png=magic(0,'\x89PNG\r\n\x1a\n'), webp=magic(0,'RIFF')&&magic(8,'WEBP');
 const jpeg=b[0]===255&&b[1]===216&&b[2]===255;
 const actual=png?'image/png':webp?'image/webp':jpeg?'image/jpeg':'';
 if(!actual||actual!==artMime(f))return 'Содержимое файла не соответствует формату. Пересохраните изображение как PNG, JPEG или WebP.';
 const view=new DataView(b.buffer);
 const rotation=(start,end)=>{
  if(magic(start,'Exif\0\0'))start+=6;
  if(end-start<8)return '';
  const little=magic(start,'II');
  if(!little&&!magic(start,'MM'))return '';
  if(view.getUint16(start+2,little)!==42)return '';
  const dir=start+view.getUint32(start+4,little);
  if(dir+2>end)return '';
  const count=view.getUint16(dir,little);
  if(dir+2+count*12>end)return '';
  for(let i=dir+2;i<dir+2+count*12;i+=12){
   if(view.getUint16(i,little)===274&&view.getUint16(i+2,little)===3&&view.getUint32(i+4,little)===1&&view.getUint16(i+8,little)!==1)
    return 'Файл хранит поворот в EXIF. Откройте картинку и экспортируйте её заново с правильной ориентацией.';
  }
  return '';
 };
 if(jpeg){
  for(let i=2;i<b.length;){
   if(b[i++]!==255)break;
   while(i<b.length&&b[i]===255)i++;
   const mark=b[i++];if(mark===218||mark===217||i+2>b.length)break;
   const length=view.getUint16(i);if(length<2||i+length>b.length)break;
   if(mark===225&&magic(i+2,'Exif\0\0')){const issue=rotation(i+2,i+length);if(issue)return issue;}
   i+=length;
  }
  return '';
 }
 if(webp&&(b.length<12||view.getUint32(4,true)!==b.length-8))return 'Структура WebP повреждена или файл скачан не полностью.';
 for(let i=png?8:12;i+(png?12:8)<=b.length;){
  const type=png?i+4:i;
  const length=view.getUint32(png?i:i+4,!png),data=i+8;
  const end=data+length+(png?4:(length%2));
  if(end>b.length)return 'Файл повреждён или скачан не полностью.';
  if(png&&(magic(type,'acTL')||magic(type,'fcTL')||magic(type,'fdAT')))
   return 'Это анимированный PNG. Сохраните один кадр как статичный PNG.';
  if(webp&&(magic(type,'ANIM')||magic(type,'ANMF')||(magic(type,'VP8X')&&length>=1&&(b[data]&2))))
   return 'Это анимированный WebP. Сохраните один кадр как статичный WebP.';
  if((png&&magic(type,'eXIf'))||(webp&&magic(type,'EXIF'))){const issue=rotation(data,data+length);if(issue)return issue;}
  if(png&&magic(type,'IEND'))break;
  i=end;
 }
 return '';
}
// Keep the editor genuinely empty. The standalone artwork API still requires a nonempty title.
const untitledArt='\u3164';
const displayArtTitle=value=>String(value??'').trim().replace(/^[\s\u3164]*$/u,'');
const storedArtTitle=value=>displayArtTitle(value)||untitledArt;
const draftTitlePayload=p=>({...p,title:storedArtTitle(p.title)});
function batchText(text){part('batchStatus').textContent=text;}
const workingRows=()=>batchRows.filter(r=>r.state==='ready'||r.state==='retry');
const readyRow=r=>[...r.config.title].length<=120&&[...r.config.body].length<=2000;
function batchControls(lock){
 const ready=workingRows().filter(r=>r.state==='ready'&&readyRow(r)), retry=workingRows().filter(r=>r.state==='retry'&&readyRow(r));
 part('queueActions').hidden=!batchRows.length;
 const queue=action('batchUpload'), retryButton=action('batchRetry');
 const blocked=lock||batchRows.some(r=>r.state==='checking');
 queue.disabled=blocked||!ready.length;queue.hidden=!ready.length&&!!retry.length;
 queue.textContent=ready.length>1?'Опубликовать арты ('+ready.length+')':'Опубликовать арт';
 retryButton.hidden=!retry.length;retryButton.disabled=blocked||!retry.length;
 retryButton.textContent='Повторить только ошибки ('+retry.length+')';
 const editing=localRow?.state==='ready'&&!localRow.started;
 action('batchApply').hidden=batchRows.length<2;
 action('batchApply').disabled=lock||!editing;
 for(const node of part('batchRows').querySelectorAll('button'))node.disabled=lock;
}
function renderBatch(){
 part('batch').hidden=!batchRows.length;
 part('batchRows').replaceChildren(...batchRows.map((row,i)=>{
  const label={checking:'проверяю файл',ready:'готов к настройке',retry:'можно повторить',published:'опубликован',invalid:'пропущен',conflict:'нужно открыть серверный черновик'}[row.state];
  const item=el('li');item.className='fsap-queue-row';
  if(row.state==='ready'||row.state==='retry'){
   const pick=button(row.config.title||row.name,()=>{
    if(working||pending)return;
    if(!localRow&&(localFile||dirty())&&!mayDiscard())return;
    selectQueueRow(row,true);
   });
   pick.setAttribute('aria-pressed',String(row===localRow));
   pick.setAttribute('aria-label','Арт '+(i+1)+': '+(row.config.title||row.name));
   if(row.url&&batchRows.length>1){const thumb=el('img');thumb.alt='';thumb.loading='lazy';thumb.decoding='async';thumb.src=row.url;pick.prepend(thumb);}
   item.append(pick);
  }else if(row.state==='conflict'||row.state==='published'){
   item.append(button('Открыть · '+(row.config.title||'Без названия'),()=>openDraft(row.id)));
  }else item.append(el('strong',row.config.title||row.name));
  item.append(el('small',label+(row.error?' — '+row.error:'')));
  if(row.format&&row.state!=='invalid')item.append(el('small',row.format,'fsap-format'));
  if(!row.started&&['checking','ready','invalid'].includes(row.state)){
   const remove=button('Убрать из очереди',()=>removeQueueRow(row),'fsap-queue-remove');
   remove.setAttribute('aria-label','Убрать из очереди: '+row.name);item.append(remove);
  }
  return item;
 }));
 batchControls(working||!!pending);
}
function removeQueueRow(row){
 if(working||pending||row.started||!batchRows.includes(row))return;
 const index=batchRows.indexOf(row),active=localRow===row;
 if(active){resetLocal();install(null);}
 batchRows.splice(index,1);
 if(row.url)URL.revokeObjectURL(row.url);
 row.url=null;row.file=null;
 const replacement=batchRows.slice(index).concat(batchRows.slice(0,index)).find(r=>r.state==='ready'||r.state==='retry');
 if(active&&replacement)selectQueueRow(replacement);
 else renderBatch();
 batchText('В очереди: '+batchRows.length+'.');
 if(!batchRows.length)status('Арт убран из очереди. Можно выбрать другой файл.');
 const focus=part('batchRows').querySelector('[aria-pressed=true]')||part('batchRows').querySelector('button')||file;
 focus.focus({preventScroll:true});
}
function removeQueue(){
 for(const row of batchRows)if(row.url)URL.revokeObjectURL(row.url);
 batchRows=[];batchText('');renderBatch();
}
const gameFlag=part('addGame');
let gameVersion=0,gameBusy=0;
const gameLabel=gameFlag.nextElementSibling;
const paintGame=()=>{gameLabel.textContent=gameBusy?'Обновляю…':gameFlag.checked?'✓ В игре · убрать из круток':'Добавить в крутки игры'};
new MutationObserver(paintGame).observe(gameFlag,{attributes:true,attributeFilter:['disabled']});
async function readGameFlag(art){
 const v=++gameVersion;
 gameBusy=v;gameFlag.disabled=true;
 try{
  const state=await window.foxieRewards.catalog();
  if(v===gameVersion&&model?.artId===art){gameFlag.checked=state.pool.some(a=>a.id===art);gameBusy=0;gameFlag.disabled=false}
 }catch{if(v===gameVersion){gameBusy=0;gameFlag.disabled=false;gameLabel.textContent='Не удалось загрузить отметку. Открой арт ещё раз';gameFlag.disabled=true}}
}
gameFlag.addEventListener('change',async()=>{
 paintGame();if(localRow)localRow.inGame=gameFlag.checked;
 if(model?.state!=='published'||!idOK(model.artId))return;
 const art=model.artId,enabled=gameFlag.checked,v=++gameVersion;
 gameBusy=v;gameFlag.disabled=true;
 try{
  await window.foxieRewards.enable(art,enabled);
  if(v===gameVersion)status(enabled?'Арт добавлен в крутки игры.':'Арт снят с розыгрыша.');
 }catch{if(v===gameVersion){gameFlag.checked=!enabled;status('Не удалось обновить призы. Проверь подключение.')}}finally{if(v===gameVersion){gameBusy=0;gameFlag.disabled=false}}
});
async function sendGame(id,enabled){
 if(!enabled)return;
 try{await window.foxieRewards.enable(id)}
 catch{window.alert('Арт опубликован, но добавить его в игру не удалось. Проверь доступ и подключение.')}
}
function selectQueueRow(row,focus=false){
 resetLocal();install(null);
 gameFlag.checked=!!row.inGame;paintGame();
 const p=row.config;
 form.elements.title.value=p.title;form.elements.body.value=p.body;
 form.elements.author.value=p.author||'studio';
 for(const field of heroInputs())field.checked=p.heroIds?.includes(field.value)||false;
 restoreByline();
 showCollections(p.collectionId);
 accessSelect.value=p.access||'free';clubTierSelect.value=String(p.clubTier||1);
 localFile=row.file;localRow=row;localReady=true;
 const preview=part('preview'),img=preview.querySelector('img');
 img.src=row.url;img.alt=p.title||row.name;preview.hidden=false;showArtworkFormat(img,row.width,row.height);
 status(row.started?'Настройки зафиксированы для безопасного повтора.':'Предпросмотр на устройстве. Сервер получит файл после «Опубликовать».');
 renderBatch();controls();if(focus)form.elements.title.focus({preventScroll:true});
}
const setup=part('attribution');
function option(select,id,label){const node=el('option',label);node.value=id;select.append(node);}
let selectionOrder=[];
function showByline(){
 const id=form.elements.author.value;
 part('byline').textContent='Автор · '+(heroNames[id]||'FOXIE Studio');
}
function restoreByline(){
 const id=form.elements.author.value;
 selectionOrder=selected().sort((a,b)=>Number(b===id)-Number(a===id));
 showByline();
}
function updateByline(event){
 if(event.target.name!=='heroIds')return;
 const ids=selected().filter(id=>window.FoxRoster?.shown(id)!==false);
 selectionOrder=[...new Set([...selectionOrder.filter(id=>ids.includes(id)),...ids])];
 form.elements.author.value=selectionOrder[0]||'studio';
 showByline();
}
part('heroes').addEventListener('input',updateByline);
part('heroes').addEventListener('change',updateByline);
function syncHeroFields(){
 showByline();
 for(const [id,name] of Object.entries(heroNames)){
  const absent=window.FoxRoster?.shown(id)===false;
  let input=heroInputs().find(x=>x.value===id);
  if(!input){
   const label=el('label');input=el('input');input.type='checkbox';input.name='heroIds';input.value=id;
   label.style.cssText='align-items:center;gap:.45rem;min-height:44px';
   input.style.cssText='width:auto;min-width:1rem';label.append(input,document.createTextNode(name));part('heroes').append(label);
  }
  input.parentElement.style.display=absent?'none':'flex';
  input.nextSibling.textContent=name;
 }
}
const heroInputs=()=>[...part('heroes').querySelectorAll('input')];
syncHeroFields();
addEventListener('foxie:roster-updated',syncHeroFields);
const collectionSelect=form.elements.collectionId, accessSelect=form.elements.access,clubTierSelect=form.elements.clubTier;
let collections=new Map(),collectionsReady=false;
function showCollections(id){
 collectionSelect.replaceChildren();option(collectionSelect,'','Без подборки');
 for(const row of collections.values())option(collectionSelect,row.id,row.name);
 if(idOK(id)&&!collections.has(id))option(collectionSelect,id,'Текущая подборка');
 collectionSelect.value=id||'';
}
const selected=()=>heroInputs().filter(x=>x.checked).map(x=>x.value);
const normalizedHeroes=ids=>Object.keys(heroNames).filter(id=>Array.isArray(ids)&&ids.includes(id));
const selectedHeroesForTags=()=>selected().map(id=>heroNames[id]);
function accessCaption(){
 if(localFile&&(!approved||approved!==stamp())){part('preview').querySelector('figcaption').textContent='Предпросмотр на устройстве. Файл пока не опубликован.';return;}
 const privateArt=accessSelect.value==='paid'||accessSelect.value==='club';
 part('preview').querySelector('figcaption').textContent=privateArt?'Превью для редактора. Гости увидят карточку с замком, без изображения.':'Предпросмотр публикации для читателя.';
}
function status(text){
 const note=part('status');
 note.removeAttribute('style');
 note.textContent=text;
}
function publicationNotice(count=1){
 window.dispatchEvent(new CustomEvent('foxie:studio-published',{detail:{scope:dialog,kind:'art',count}}));
 const note=part('status');
 const mark=el('span','✓');mark.setAttribute('aria-hidden','true');
 note.replaceChildren(mark,document.createTextNode(' '),el('strong','Опубликовано'),document.createTextNode(' · Арт уже в Галерее и Ленте.'));
 note.style.cssText='padding:12px 14px;border:1px solid #6ec69b;border-radius:10px;background:#19342b;color:#e5fff0;overflow-wrap:anywhere;scroll-margin-block:14px';
 note.focus();
}
function stamp(){return model?`${model.id}/${model.draftRevision}/${model.checkId}`:'';}
function fields(){return {title:displayArtTitle(form.elements.title.value),body:form.elements.body.value,...(attributionEnabled?{author:form.elements.author.value,heroIds:selected(),collectionId:collectionSelect.value||null}: {}),...(paidArtEnabled?{access:accessSelect.value,...(accessSelect.value==='club'?{clubTier:Number(clubTierSelect.value)}:{})}: {})};}
function sameAccess(row,want){
 return !paidArtEnabled||(row?.access||'free')===want.access&&(want.access!=='club'||row.clubTier===want.clubTier);
}
function expectedAccess(want){return paidArtEnabled?{expectedAccess:want.access,...(want.access==='club'?{expectedClubTier:want.clubTier}:{})}: {};}
function dirty(){const f=fields();return model?(f.title!==displayArtTitle(model.title)||f.body!==model.body||(attributionEnabled&&(f.author!==(model.author||'studio')||f.heroIds.join()!==normalizedHeroes(model.heroIds).join()||f.collectionId!==(model.collectionId||null)))||(!sameAccess(model,f))):!!(f.title||f.body||f.author&&f.author!=='studio'||f.heroIds?.length||f.collectionId||f.access&&f.access!=='free');}
function clearPreview(){if(previewURL)URL.revokeObjectURL(previewURL);previewURL='';approved='';part('preview').hidden=true;action('showPreview').hidden=true;part('preview').querySelector('img').removeAttribute('src');showArtworkFormat(part('preview').querySelector('img'),0,0);}
let conflict=false;
function controls(){
 const archived=model?.state==='archived', lock=working||!!pending, selected=!!localFile, settingsLock=lock||archived||!!localRow?.started;
 const prepared=!!model?.checkId&&approved===stamp()&&(!selected||attachedCheck===model.checkId&&!dirty());
 const finished=!selected&&model?.state==='published'&&!dirty()&&model.publishedDraftRevision===model.draftRevision;
 const canRelease=prepared&&!archived&&!conflict&&(!finished||pending?.operation==='publish');
 part('stage').textContent=archived?'В архиве':pending?.operation==='publish'?'Подтвердите результат':conflict?'Обновите версию':finished?'В Галерее и Ленте':prepared?'2 / 2 · Название и публикация':'1 / 2 · Файл и предпросмотр';
 part('fileSummary').textContent=selected?(attachedCheck?'Файл на сервере: ':'На устройстве: ')+localFile.name:checkedName?'Проверен: '+checkedName:model?.checkId?'Проверенный файл сохранён.':'';
 form.hidden=!selected&&!prepared&&!conflict&&!finished&&!model?.checkId;
 part('links').hidden=model?.state!=='published'||!idOK(model?.artId);
 if(!part('links').hidden)part('openArt').href=artLink(model.artId);
 if(galleryEdit){action('publish').textContent='Сохранить изменения';action('archive').textContent='В архив витрин';}
 form.elements.title.disabled=settingsLock;form.elements.body.disabled=settingsLock;
 part('accessMode').hidden=!paidArtEnabled;
 const isClub=clubArtEnabled&&accessSelect.value==='club';
 const quickAccess=galleryEdit&&model?.artId===galleryEdit.id&&galleryEdit.access!=='paid'&&clubArtEnabled;
 accessSelect.disabled=settingsLock||idOK(model?.artId)&&!quickAccess;
 clubTierSelect.disabled=settingsLock||idOK(model?.artId)&&!quickAccess;
 const optionPaid=accessSelect.querySelector('[value=paid]');if(optionPaid)optionPaid.disabled=Boolean(quickAccess);
 part('clubTierField').hidden=!isClub;
 gameFlag.disabled=!!gameBusy||accessSelect.value==='paid';
 if(accessSelect.value==='paid'){gameFlag.checked=false;if(localRow)localRow.inGame=false}
 part('accessHelp').textContent=isClub?'Откроется у подписчиков: '+Object.values(tierNames).slice(Number(clubTierSelect.value)-1).join(', ')+'.':quickAccess?'Доступ изменится после сохранения публикации.':idOK(model?.artId)?'Доступ фиксируется при первой публикации.':accessSelect.value==='paid'?'Гости увидят название и описание, но не изображение. Покупка пока недоступна.':'Читатели увидят превью бесплатно.';
 accessCaption();
 setup.hidden=!attributionEnabled;form.elements.author.disabled=settingsLock;
 part('tags').replaceChildren(...['Арт',...selectedHeroesForTags()].map(name=>el('li',name)));
 for(const field of heroInputs())field.disabled=settingsLock;
 collectionSelect.disabled=settingsLock||!collectionsReady;
 action('collectionsRetry').hidden=collectionsReady;action('collectionsRetry').disabled=lock;
 action('collectionCreate').disabled=settingsLock||!collectionsReady;form.elements.collectionName.disabled=settingsLock;
 action('new').disabled=lock;action('reload').hidden=!conflict||!model;action('reload').disabled=lock;
 for(const cell of part('drafts').querySelectorAll('button'))cell.disabled=lock;
 const retryCreate=selected&&pending?.operation==='create';
 action('showPreview').hidden=!hasPreviewImage()||!part('preview').hidden;
 action('review').hidden=!!localRow||prepared||archived||conflict||!(selected?localReady:!!model?.checkId);
 action('review').disabled=working||!!pending&&!retryCreate;
 action('review').textContent=selected&&!attachedCheck?'Загрузить для предпросмотра':'Загрузить предпросмотр';
 file.multiple=!model||!!localRow;file.disabled=lock||archived;batchControls(lock);
 part('release').hidden=!!localRow||!canRelease;
 action('publish').disabled=!canRelease||working||!!pending&&pending.operation!=='publish';
 action('generateTeaser').hidden=selected||model?.state!=='published'||!['paid','club'].includes(model?.access);action('generateTeaser').disabled=lock;
 action('generateHd').hidden=!viewerHdGenerate||selected||model?.state!=='published'||model?.access==='paid';action('generateHd').disabled=lock;
 action('archive').hidden=selected||model?.state!=='published'||galleryEdit?.hidden===true;action('archive').disabled=lock;
 action('archiveYes').disabled=working||!!pending&&pending.operation!=='archive';action('archiveNo').disabled=lock;
 if(archived)part('archiveConfirm').hidden=true;
}
function install(next,{keepText=false,keepFile=false}={}){
 const chosen=fields();
 if(!model||!next||model.id!==next.id||model.checkId!==next.checkId)checkedName='';
 ++gameVersion;gameBusy=0;
 if(!next)gameFlag.checked=false;
 if(next?.state==='published'&&idOK(next.artId)&&next.access!=='paid')void readGameFlag(next.artId);
 model=next;pending=null;conflict=false;clearPreview();part('archiveConfirm').hidden=true;
 form.elements.title.value=keepText?chosen.title:displayArtTitle(next?.title);
 form.elements.body.value=keepText?chosen.body:next?.body||'';
 form.elements.author.value=keepText?chosen.author||'studio':Object.hasOwn(heroNames,next?.author)?next.author:'studio';
 const ids=keepText?chosen.heroIds||[]:normalizedHeroes(next?.heroIds);
 for(const field of heroInputs())field.checked=ids.includes(field.value);
 restoreByline();
 showCollections(keepText?chosen.collectionId:next?.collectionId);
 const preference=keepText&&!idOK(next?.artId)?chosen:next;
 accessSelect.value=preference?.access==='club'&&clubArtEnabled?'club':preference?.access==='paid'?'paid':'free';
 clubTierSelect.value=Object.hasOwn(tierNames,preference?.clubTier)?String(preference.clubTier):'1';
 form.elements.collectionName.value='';
 part('newCollection').open=false;
 if(!keepFile)file.value='';
 controls();
}
function mayDiscard(){return !working&&!pending&&(!(localFile||dirty()||batchRows.some(r=>r.state==='ready'||r.state==='retry'||r.state==='checking'))||window.confirm('Закрыть окно без оставшихся файлов и настроек? Уже опубликованное не изменится.'));}
async function result(response){if(response.ok)return response;let e={};try{e=await response.json();}catch{}throw Object.assign(new Error(e.code||'WRITE_RETRYABLE'),{code:e.code||'WRITE_RETRYABLE',status:response.status,requestId:e.requestId});}
async function privateResponse(path,options){return result(await window.foxieAccount.studioRequest(api+path,options));}
async function privateJSON(path,options){return (await privateResponse(path,options)).json();}
// Share only concurrent, anonymous reads. Never retry a write or cache a
// response across page visits. Bound retries to transient transport failures.
const reads=new Map();
async function readPublic(path,timeout=10000){
 for(let attempt=0;;attempt++){
  try{
   const response=await fetch(publicBase+path,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(timeout)});
   if(attempt===0&&[408,502,503,504].includes(response.status)){
    await new Promise(resolve=>setTimeout(resolve,500));continue;
   }
   return await (await result(response)).json();
  }catch(error){
   if(attempt||error.status||!navigator.onLine||!['TypeError','TimeoutError','AbortError'].includes(error.name))throw error;
   await new Promise(resolve=>setTimeout(resolve,500));
  }
 }
}
async function publicJSON(path){
 if(!publicBase)throw new Error('Studio transport disabled');
 if(!reads.has(path))reads.set(path,readPublic(path).finally(()=>reads.delete(path)));
 return reads.get(path);
}
function publicPreviewURL(id){return publicBase&&idOK(id)?(publicBase+'artworks/'+id+'/preview'):'';}
// Studio deliberately stores a Hangul filler for untitled artwork. Generate a
// reader-facing label on a copy only, never on a draft or an editor submission.
const publicationDay=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'});
function publicArtLabel(row){
 if(!document.documentElement.hasAttribute('data-foxie-2026')||!row?.artId||
    (row.type&&row.type!=='art')||typeof row.title!=='string'||
    !/^[\s.\u115f\u1160\u200b-\u200d\u3164\ufeff]*$/u.test(row.title))return row;
 const names=Array.isArray(row.heroIds)?row.heroIds.filter(key=>typeof key==='string'&&Object.hasOwn(heroNames,key)):[];
 const label=[...new Set(names)].slice(0,3).map(key=>heroNames[key]).join(', ')||'Иллюстрация FOXIE';
 const published=Date.parse(row.publishedAt);
 return {...row,title:Number.isFinite(published)?label+' · '+publicationDay.format(published):label};
}
let feedCacheUsed=false;
function feedCache(){
 return new Promise(resolve=>{
  try{
   const open=indexedDB.open('foxie-public-meta',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('json');
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>resolve(null);
  }catch{resolve(null);}
 });
}
async function readFeedCache(){
 const db=await feedCache();if(!db)return null;
 return new Promise(resolve=>{
  const tx=db.transaction('json','readonly').objectStore('json').get('living-feed');
  tx.onsuccess=()=>{const row=tx.result;resolve(row&&Date.now()-row.at<15*60*1000?row.packet:null);};
  tx.onerror=()=>resolve(null);
 });
}
async function writeFeedCache(packet){
 const db=await feedCache();if(!db||!packet)return;
 try{db.transaction('json','readwrite').objectStore('json').put({at:Date.now(),packet},'living-feed');}catch{}
}
async function livingFeed(cursor=null){
 if(!newsEnabled)return publicList('feed',cursor);
 if(cursor!==null&&(typeof cursor!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(cursor)))throw Error('Invalid Studio cursor');
 const key='living-feed'+(cursor?'?'+new URLSearchParams({cursor}):'');
 if(cursor===null&&!feedCacheUsed){
  const cached=await readFeedCache();
  if(cached){
   feedCacheUsed=true;
   publicJSON(key).then(packet=>{
    if(!packet)return;
    const same=JSON.stringify(packet?.items||null)===JSON.stringify(cached?.items||null);
    writeFeedCache(packet);
    if(!same)window.dispatchEvent(new Event('foxie:studio-public-change'));
   }).catch(()=>{});
   return Array.isArray(cached?.items)?{...cached,items:cached.items.map(publicArtLabel)}:cached;
  }
 }
 const packet=await publicJSON(key);
 if(cursor===null)writeFeedCache(packet);
 return Array.isArray(packet?.items)?{...packet,items:packet.items.map(publicArtLabel)}:packet;
}
async function publicDetail(id){
 if(!enabled||!idOK(id))throw new Error('Invalid Studio artwork');
 return publicArtLabel(await publicJSON('artworks/'+id));
}
async function publicList(mode,cursor=null){
 if(!enabled||!['gallery','feed'].includes(mode)||(cursor!==null&&(typeof cursor!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(cursor))))throw new Error('Invalid Studio catalogue request');
 const data=await publicJSON(mode+(cursor?'?'+new URLSearchParams({cursor}):''));
 if(!Array.isArray(data?.items)||!(data.nextCursor===null||typeof data.nextCursor==='string'))throw new Error('Invalid Studio catalogue response');
 return {items:data.items.map(publicArtLabel),nextCursor:data.nextCursor};
}
function publicChange(){window.dispatchEvent(new Event('foxie:studio-public-change'));}
function registerAdapter(name){if(['gallery','feed'].includes(name)){adapters.add(name);if(enabled)sync();}}
function jsonOptions(method,payload,key){return {method,headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(payload)};}
const live=t=>dialog.open&&t===lifetime&&window.foxieAccount?.isAdmin();
async function command(operation,path,payload){
 // Retain original body and key across uncertain HTTP status, including a lost response after commit.
 if(!pending)pending={operation,path,payload,key:newKey()};
 if(pending.operation!==operation)throw new Error('Resolve previous command');
 const p=pending;
 return privateJSON(p.path,jsonOptions('POST',p.payload,p.key));
}
async function run(work){
 if(working||!dialog.open||!window.foxieAccount?.isAdmin())return;
 const t=lifetime;working=true;controls();
 try{await work(t);}catch(e){if(live(t)){
  if(e.status&&e.status<500)pending=null;
  if(e.status===409){conflict=true;if(!localFile)clearPreview();}
  status((describe[e.code]||describe.WRITE_RETRYABLE)+(e.requestId?' Код запроса: '+e.requestId:''));
 }}finally{if(t===lifetime){working=false;controls();}}
}
async function list(t){
 const data=await privateJSON(drafts);if(!live(t))return;
 part('drafts').replaceChildren(...data.items.map(row=>{
  const item=el('li');item.append(button(`${displayArtTitle(row.title)||'Без названия'} · ${row.state==='archived'?'Архив':row.state==='published'?'Опубликовано':'Черновик'}`,()=>openDraft(row.id)));
  return item;
 }));
}
async function syncList(t){try{await list(t);}catch{}}
const collectionPath='studio/art-collections';
async function syncCollections(t){
 if(!attributionEnabled)return;
 try{
  const result=await privateJSON(collectionPath);
  if(!live(t))return;
  if(!Array.isArray(result?.items))throw Error('Bad collection list');
  collections=new Map(result.items.filter(c=>idOK(c?.id)&&typeof c.name==='string').map(c=>[c.id,c]));
  collectionsReady=true;showCollections(collectionSelect.value);controls();
 }catch{if(live(t)){collectionsReady=false;controls();}}
}
action('collectionsRetry').addEventListener('click',()=>void syncCollections(lifetime));
action('collectionCreate').addEventListener('click',()=>run(async t=>{
 const name=form.elements.collectionName.value.trim();
 if(!name){status('Введите название подборки.');return;}
 const row=await privateJSON(collectionPath,jsonOptions('POST',{name}));
 if(!live(t))return;
 if(!idOK(row?.id)||typeof row.name!=='string')throw Object.assign(new Error(),{code:'WRITE_RETRYABLE'});
 collections.set(row.id,row);showCollections(row.id);retainQueueSettings();form.elements.collectionName.value='';
 part('newCollection').open=false;status('Подборка выбрана. Арт пока не опубликован.');
}));
form.elements.collectionName.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();action('collectionCreate').click();}});
async function review(t){
 if(!model?.checkId)return;
 const version=stamp(), query=new URLSearchParams({revision:model.draftRevision,check:model.checkId});
 const response=await privateResponse(drafts+'/'+model.id+'/preview?'+query);const bytes=await response.blob();
 if(!live(t)||version!==stamp())return;
 if(bytes.type!=='image/webp'||!bytes.size||bytes.size>524288)throw Object.assign(new Error(),{code:'INVALID_IMAGE'});
 const objectURL=URL.createObjectURL(bytes), probe=el('img');
 try{probe.src=objectURL;await probe.decode();}catch(e){URL.revokeObjectURL(objectURL);throw e;}
 if(!live(t)||version!==stamp()){URL.revokeObjectURL(objectURL);return;}
 clearPreview();previewURL=objectURL;
 const preview=part('preview'),img=preview.querySelector('img');
 img.src=previewURL;img.alt=fields().title||displayArtTitle(model.title)||'Иллюстрация';preview.hidden=false;approved=version;
 showArtworkFormat(img,0,0); // A saved derivative can be smaller than the original.
 accessCaption();
}
function openDraft(id){if(!idOK(id)||!mayDiscard())return;gameFlag.checked=false;run(async t=>{
 const next=await privateJSON(drafts+'/'+id);if(!live(t))return;resetLocal();install(next);
 if(next.state!=='archived'&&next.checkId)await review(t);
 if(live(t))status(next.state==='archived'?'Арт в архиве.':'Работа открыта.');
});}
function open(t){
 if(dialog.open)return;
 opener=t;install(null);dialog.querySelector('.fsap-drafts').open=false;
 status('Выберите файл. Предпросмотр появится автоматически.');part('drafts').replaceChildren();dialog.showModal();file.focus();
 void syncList(lifetime);void syncCollections(lifetime);
}
function hasPreviewImage(){return !!part('preview').querySelector('img').getAttribute('src');}
function backFromPreview(){
 const panel=part('preview');if(panel.hidden)return false;
 panel.hidden=true;action('showPreview').hidden=!hasPreviewImage();
 const title=form.elements.title;if(!form.hidden&&!title.disabled)title.focus();else if(!action('showPreview').hidden)action('showPreview').focus();
 return true;
}
action('previewBack').addEventListener('click',backFromPreview);
action('showPreview').addEventListener('click',()=>{if(!hasPreviewImage())return;part('preview').hidden=false;action('showPreview').hidden=true;action('previewBack').focus();});
function close(){if(backFromPreview())return;if(mayDiscard())dialog.close();else if(pending)status('Результат команды не подтверждён. Повторите то же действие, чтобы его узнать.');}
action('close').addEventListener('click',close);
dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
dialog.addEventListener('close',()=>{galleryEdit=null;dialog.classList.remove('fox-gallery-edit');action('publish').textContent='Опубликовать арт';action('archive').textContent='В архив';lifetime++;uploadController?.abort();working=false;removeQueue();resetLocal();install(null);part('drafts').replaceChildren();if(opener?.isConnected)opener.focus();});
action('new').addEventListener('click',()=>{if(!mayDiscard())return;removeQueue();resetLocal();install(null);status('Выберите файлы. Предпросмотр появится автоматически.');file.focus();});
action('reload').addEventListener('click',()=>run(async t=>{
 if(!model)return;
 const next=await privateJSON(drafts+'/'+model.id);if(!live(t))return;
 const f=localFile,row=localRow;
 install(next,{keepText:true});
 if(f&&next.state!=='archived')chooseLocal(f,row,null);
 else if(next.state!=='archived'&&next.checkId)await review(t);
 if(live(t))status('Актуальная версия загружена; ваш текст сохранён в форме. Проверьте изображение перед выпуском.');
}));
function retainQueueSettings(){if(localRow?.state==='ready'&&!localRow.started)localRow.config=fields();controls();}
form.addEventListener('input',retainQueueSettings);form.addEventListener('change',retainQueueSettings);
function resetLocal(){localFile=null;localRow=null;localReady=false;attachedCheck=null;}
function rememberDraft(next){model=next;if(localRow){localRow.draft=next;localRow.attached=attachedCheck;}}
function chooseLocal(f,row=null,attached=null){
 const code=uploadError(f);
 if(code){const reason=explainLocalFile(f,code);if(row){row.state='invalid';row.error=reason;renderBatch();}status(reason);return;}
 localFile=f;localRow=row;attachedCheck=attached;localReady=false;clearPreview();conflict=false;
 const url=URL.createObjectURL(f);previewURL=url;
 const preview=part('preview'),img=preview.querySelector('img');
 img.src=url;img.alt=form.elements.title.value||'Иллюстрация';preview.hidden=false;
 status('Файл на устройстве. Заполните данные и загрузите его для предпросмотра.');controls();
 inspectUploadFormat(f).then(reason=>{if(reason)throw Object.assign(new Error(),{reason});return img.decode();}).then(()=>{
  if(localFile!==f||previewURL!==url)return;
  const w=img.naturalWidth,h=img.naturalHeight;
  if(w<8||h<8||w>8192||h>8192||w*h>6*1024*1024){
   const msg='Размер '+w+'×'+h+' px не подходит. Требуется от 8 px по каждой стороне, до 8192 px по длинной стороне и до 6,3 млн пикселей всего.';
   if(row){row.state='invalid';row.error=msg;renderBatch();}
   clearPreview();status(msg);controls();return;
  }
  showArtworkFormat(img,w,h);localReady=true;controls();
 }).catch(error=>{
  if(previewURL!==url)return;
  const reason=error.reason||'Браузер не смог открыть файл. Попробуйте пересохранить его в PNG, JPEG или WebP.';
  if(row){row.state='invalid';row.error=reason;renderBatch();}
  clearPreview();status(reason);controls();
 });
}
const unconfirmedUploads=new WeakMap();
async function confirmArtworkUpload(draft, sourceFile){
 const current=await privateJSON(drafts+'/'+draft.id);
 if(current?.id!==draft.id||!Number.isSafeInteger(current.draftRevision))
  throw Object.assign(new Error(),{code:'WRITE_RETRYABLE'});
 if(current.state==='archived')throw Object.assign(new Error(),{code:'ART_ARCHIVED',status:409});
 if(current.artRevisionLock!==draft.artRevisionLock)
  throw Object.assign(new Error(),{code:'ART_CHANGED',status:409});
 if(current.draftRevision===draft.draftRevision)return null;
 if(current.draftRevision===draft.draftRevision+1&&idOK(current.checkId)&&current.checkId!==draft.checkId){
  // An older server can still handle an idempotent retry with the full file.
  if(!Object.hasOwn(current,'originalSha256'))return null;
  if(/^[a-f0-9]{64}$/.test(current.originalSha256||'')){
   const digest=await crypto.subtle.digest('SHA-256',await sourceFile.arrayBuffer());
   const hex=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
   if(hex===current.originalSha256)return current;
  }
 }
 throw Object.assign(new Error(),{code:'DRAFT_CHANGED',status:409});
}
async function uploadArtwork(t, draft, sourceFile, report){
 const attempt=draft.id+'/'+draft.draftRevision;
 if(unconfirmedUploads.get(sourceFile)===attempt){
  report('Проверяю результат предыдущей отправки…');
  const confirmed=await confirmArtworkUpload(draft,sourceFile);
  if(!live(t))return null;
  if(confirmed){unconfirmedUploads.delete(sourceFile);return confirmed;}
 }
 const controller=new AbortController();
 uploadController=controller;
 const box=part('uploadProgress'),progress=box.querySelector('progress');
 progress.max=sourceFile.size;progress.value=0;box.hidden=false;
 action('cancelUpload').disabled=false;
 try{
  const next=await privateJSON(drafts+'/'+draft.id+'/upload',{
   method:'POST',headers:{'Content-Type':artMime(sourceFile),'X-FOXIE-Draft-Revision':String(draft.draftRevision)},
   body:sourceFile,signal:controller.signal,onUploadProgress:(loaded,total)=>{
    if(!live(t))return;
    progress.value=loaded;
    if(loaded===total)report('Файл отправлен. Сервер проверяет изображение…');
   }
  });
  if(next?.id!==draft.id||!idOK(next.checkId))throw Object.assign(new Error(),{code:'PREVIEW_NOT_READY'});
  unconfirmedUploads.delete(sourceFile);
  return next;
 }catch(error){
  if(!error.status||error.status>=500)unconfirmedUploads.set(sourceFile,attempt);
  throw error;
 }finally{
  if(uploadController===controller){uploadController=null;box.hidden=true;}
 }
}
action('cancelUpload').addEventListener('click',()=>uploadController?.abort());
function matchesConfig(row,p){
 return row&&displayArtTitle(row.title)===displayArtTitle(p.title)&&row.body===p.body&&sameAccess(row,p)&&(!attributionEnabled||
 (row.author||'studio')===p.author&&normalizedHeroes(row.heroIds).join()===p.heroIds.join()&&(row.collectionId||null)===p.collectionId);
}
async function publishQueueItem(t,row){
 const p=row.config;
 const ensure=(ok,code='WRITE_RETRYABLE')=>{if(!ok)throw Object.assign(new Error(),{code,...(code==='DRAFT_CHANGED'?{status:409}:{})});};
 const read=()=>privateJSON(drafts+'/'+row.id);
 if(!row.id){
  const created=await privateJSON(drafts,jsonOptions('POST',{title:storedArtTitle(p.title),body:p.body,...(paidArtEnabled?{access:p.access,...(p.access==='club'?{clubTier:p.clubTier}:{})}:{})},row.createKey));
  if(!live(t))return;ensure(idOK(created?.id));row.id=created.id;
 }
 let draft=row.draft;
 if(!draft){draft=await read();if(!live(t))return;ensure(draft?.id===row.id&&!draft.checkId&&draft.state!=='published'&&matchesConfig(draft,{...p,author:'studio',heroIds:[],collectionId:null}),'DRAFT_CHANGED');row.draft=draft;}
 if(!row.checked){
  const checked=await uploadArtwork(t,draft,row.file,message=>batchText(row.name+': '+message));
  if(!live(t))return;ensure(checked?.id===row.id&&idOK(checked.checkId));
  row.draft=draft=checked;row.checked=checked.checkId;
 }
 if(!matchesConfig(draft,p)&&!row.release){
  const previous=draft;
  try{
   draft=await privateJSON(drafts+'/'+row.id,jsonOptions('PATCH',{...draftTitlePayload(p),expectedDraftRevision:previous.draftRevision}));
  }catch(e){
   if(e.status&&e.status!==409&&e.status<500)throw e;
   const fresh=await read();
   if(!live(t))return;
   if(fresh?.draftRevision===previous.draftRevision&&fresh.checkId===previous.checkId)throw e;
   ensure(fresh?.draftRevision===previous.draftRevision+1&&fresh.artRevisionLock===previous.artRevisionLock&&
     fresh.checkId===previous.checkId&&fresh.state===previous.state&&matchesConfig(fresh,p),'DRAFT_CHANGED');
   draft=fresh;
  }
  if(!live(t))return;ensure(draft?.id===row.id&&draft.checkId===row.checked&&matchesConfig(draft,p),'DRAFT_CHANGED');
  row.draft=draft;
 }
 ensure(matchesConfig(draft,p)&&draft.checkId===row.checked,'DRAFT_CHANGED');
 const path=drafts+'/'+row.id;
 if(!row.release)row.release={expectedDraftRevision:draft.draftRevision,previewCheckId:row.checked,expectedArtRevisionLock:draft.artRevisionLock,...expectedAccess(p)};
 if(!live(t))return;
 await privateJSON(path+'/publish',jsonOptions('POST',row.release,row.publishKey));
 if(!live(t))return;
 const result=await read();
 if(!live(t))return;
 ensure(result?.state==='published'&&idOK(result.artId)&&result.publishedDraftRevision===row.release.expectedDraftRevision&&matchesConfig(result,p),'DRAFT_CHANGED');
 await sendGame(result.artId,row.inGame);
 row.state='published';row.error='';row.file=null;row.draft=null;
 if(row.url){URL.revokeObjectURL(row.url);row.url=null;}
 publicChange();
}
function publishQueue(state){
 const rows=workingRows().filter(r=>r.state===state&&readyRow(r));
 if(!rows.length||batchRows.some(r=>r.state==='checking')||!window.foxieAccount?.isAdmin())return;
 if(rows.length>1&&!window.confirm('Опубликовать '+rows.length+' арт(а) в Галерее и Ленте с выбранными настройками?'))return;
 void run(async t=>{
  for(const [index,row] of rows.entries()){
   row.started=true;row.error='';
   batchText('Публикую '+(index+1)+' из '+rows.length+': '+(row.config.title||row.name));
   try{await publishQueueItem(t,row);}
   catch(error){
    if(!live(t))return;
    row.error=(describe[error.code]||describe.WRITE_RETRYABLE)+(error.requestId?' Код запроса: '+error.requestId:'');
    row.state=error.status===409&&row.id?'conflict':'retry';
    if(['UPLOAD_CANCELED','SESSION_REQUIRED','STUDIO_REQUIRED'].includes(error.code))break;
   }finally{if(live(t))renderBatch();}
  }
  if(!live(t))return;
  if(localRow?.state==='published'||localRow?.state==='conflict'){resetLocal();install(null);}
  const published=batchRows.filter(r=>r.state==='published').length;
  const left=batchRows.length-published;
  batchText('Опубликовано: '+published+' из '+batchRows.length+'.'+(left?' Проверьте остальные файлы в очереди.':' Все арты появились в Галерее и Ленте.'));
  if(published&&!left)publicationNotice(published);
  void syncList(t);
 });
}
action('batchUpload').addEventListener('click',()=>publishQueue('ready'));
action('batchRetry').addEventListener('click',()=>publishQueue('retry'));
action('batchApply').addEventListener('click',()=>{
 if(!localRow||localRow.started||working||pending)return;
 const targets=batchRows.filter(r=>r!==localRow&&r.state==='ready'&&!r.started);
 if(!targets.length||!window.confirm('Скопировать описание, автора, героинь, подборку и доступ на остальные готовые арты ('+targets.length+')? Названия останутся прежними.'))return;
 for(const row of targets)row.inGame=gameFlag.checked;
 for(const row of targets)row.config={...localRow.config,title:row.config.title};
 batchText('Настройки скопированы. Файлы ещё не отправлены.');
 renderBatch();
});
async function prepareLocal(t){
 const f=localFile;
 if(!f||!localReady)return;
 const payload=fields();
 if(!model){
  status('Подготавливаю загрузку…');
  const out=await command('create',drafts,{title:storedArtTitle(payload.title),body:payload.body,...(paidArtEnabled?{access:payload.access,...(payload.access==='club'?{clubTier:payload.clubTier}:{})}:{})});
  if(!live(t))return;
  const next=await privateJSON(drafts+'/'+out.id);
  if(!live(t))return;
  if(next?.id!==out.id||!idOK(next.id))throw Object.assign(new Error(),{code:'WRITE_RETRYABLE'});
  rememberDraft(next);pending=null;
 }
 const path=drafts+'/'+model.id;
 if(!attachedCheck||attachedCheck!==model.checkId){
  status('Загружаю и проверяю изображение…');
  const next=await uploadArtwork(t,model,f,status);
  if(!live(t))return;
  attachedCheck=next.checkId;rememberDraft(next);
 }
 if(dirty()){
  status('Сохраняю настройки…');
  const next=await privateJSON(path,jsonOptions('PATCH',{...draftTitlePayload(payload),expectedDraftRevision:model.draftRevision}));
  if(!live(t))return;
  if(next?.id!==model.id||next.checkId!==attachedCheck||!sameAccess(next,payload))throw Object.assign(new Error(),{code:'PREVIEW_CHANGED'});
  rememberDraft(next);
 }
 if(!sameAccess(model,payload))throw Object.assign(new Error(),{code:'PREVIEW_CHANGED'});
 await review(t);
 if(!live(t))return;
 if(approved!==stamp())throw Object.assign(new Error(),{code:'PREVIEW_NOT_READY'});
 status('Серверный предпросмотр готов. Проверьте арт перед публикацией.');
}
async function sendLocal(t){
 if(!model?.checkId||attachedCheck!==model.checkId||approved!==stamp()||dirty())return;
 const row=localRow,payload=fields();
 status('Публикую арт…');
 const path=drafts+'/'+model.id;
 const includeInGame=gameFlag.checked;await command('publish',path+'/publish',{expectedDraftRevision:model.draftRevision,previewCheckId:attachedCheck,expectedArtRevisionLock:model.artRevisionLock,...expectedAccess(payload)});
 publicChange();if(!live(t))return;
 const next=await privateJSON(path);if(!live(t))return;
 if(next.state==='published'&&idOK(next.artId)){
  await sendGame(next.artId,includeInGame);if(includeInGame)void readGameFlag(next.artId);
  if(row){row.state='published';row.id=next.id;row.file=null;row.draft=null;row.attached=null;renderBatch();}
  resetLocal();install(next);void syncList(t);publicationNotice();
 }else{
  resetLocal();install(next);void syncList(t);
  status('Не удалось подтвердить, что арт виден в Галерее и Ленте.');
 }
}
file.addEventListener('change',()=>{
 const files=[...file.files];file.value='';
 if(!files.length||working||pending)return;
 if(files.length>batchMaxFiles||files.reduce((sum,f)=>sum+f.size,0)>batchMaxBytes){
  const bytes=files.reduce((sum,f)=>sum+f.size,0);
  status('Выбрано: '+files.length+' файлов, '+sizeLabel(bytes)+' МиБ. За раз можно до '+batchMaxFiles+' файлов и до 40 МиБ.');return;
 }
 if((localFile||dirty()||batchRows.some(r=>r.state==='ready'||r.state==='retry'))&&
   !window.confirm('Заменить текущий выбор? Опубликованные арты не изменятся.'))return;
 // Replacing an image on an existing art remains an explicit, one-file edit.
 if(model&&!localRow&&!batchRows.length){
  if(files.length!==1){status('Для замены изображения выберите один файл. Для новой партии нажмите «Новый арт».');return;}
  chooseLocal(files[0]);return;
 }
 removeQueue();resetLocal();install(null);
 batchRows=files.map(f=>{
  const code=uploadError(f);
  return {file:code?null:f,name:f.name,url:code?null:URL.createObjectURL(f),createKey:newKey(),publishKey:newKey(),
   config:{title:'',body:'',...(attributionEnabled?{author:'studio',heroIds:[],collectionId:null}:{}),...(paidArtEnabled?{access:'free'}:{})},
   state:code?'invalid':'checking',error:code?explainLocalFile(f,code):''};
 });
 const batch=batchRows;
 renderBatch();batchText('Проверяю файлы на устройстве. Ничего не отправлено.');
 void (async()=>{
  for(const row of [...batch]){
   if(row.state!=='checking'||!batch.includes(row))continue;
   try{
    const formatError=await inspectUploadFormat(row.file);
    if(batch!==batchRows||!dialog.open)return;
    if(!batch.includes(row))continue;
    if(formatError){row.state='invalid';row.error=formatError;URL.revokeObjectURL(row.url);row.url=null;row.file=null;continue;}
    const img=el('img');img.src=row.url;
    await img.decode();if(batch!==batchRows||!dialog.open)return;
    if(!batch.includes(row))continue;
    const w=img.naturalWidth,h=img.naturalHeight;
    if(w<8||h<8||w>8192||h>8192||w*h>6*1024*1024){
     row.state='invalid';row.error=w+'×'+h+' px: от 8 px по каждой стороне, до 8192 px по длинной и до 6,3 млн пикселей всего.';
    }else{row.width=w;row.height=h;row.format=formatArtwork(w,h);row.state='ready';}
   }catch{
    if(batch!==batchRows||!dialog.open)return;
    if(!batch.includes(row))continue;
    row.state='invalid';row.error='Браузер не смог открыть изображение. Пересохраните файл.';
   }
   if(row.state==='invalid'){URL.revokeObjectURL(row.url);row.url=null;row.file=null;}
   if(row.state==='ready'&&!localRow&&!localFile)selectQueueRow(row);
  }
  if(batch!==batchRows||!dialog.open)return;
  if(!batch.length)return;
  renderBatch();
  batchText('Готово к настройке: '+batch.filter(r=>r.state==='ready').length+' из '+batch.length+'. Ничего не отправлено.');
 })();
});
action('review').addEventListener('click',()=>run(async t=>{
 if(localFile){await prepareLocal(t);return;}
 await review(t);if(live(t))status('Предпросмотр готов.');
}));
form.addEventListener('submit',e=>{e.preventDefault();void run(async t=>{
 if(conflict||localRow)return;
 if(localFile){await sendLocal(t);return;}
 if(!model||approved!==stamp())return;
 if(galleryEdit&&!pending){
  const next=fields(),old=galleryEdit.access==='club'?galleryEdit.tier:0,target=next.access==='club'?next.clubTier:0;
  if(galleryEdit.access!=='paid'&&old!==target&&!window.confirm(target===0?'Открыть этот арт всем посетителям?':old===0?'Закрыть арт по подписке? Уже сохранённые копии не отозвать.':'Изменить клубный уровень этого арта?'))return;
 }
 if(!pending&&dirty()){
  status('Сохраняю настройки публикации…');
  const previousCheck=model.checkId,payload=fields();
  const next=await privateJSON(drafts+'/'+model.id,jsonOptions('PATCH',{...draftTitlePayload(payload),expectedDraftRevision:model.draftRevision}));
  if(!live(t))return;
  if(!sameAccess(next,payload)){status('Сервер не подтвердил режим доступа. Арт не опубликован.');return;}
  install(next);
  await review(t);if(!live(t))return;
  if(previousCheck!==model.checkId||approved!==stamp()){status('Изображение изменилось. Проверьте новый предпросмотр и нажмите «Опубликовать арт» ещё раз.');return;}
 }
 status('Публикую арт…');const includeInGame=gameFlag.checked;await command('publish',drafts+'/'+model.id+'/publish',{
  expectedDraftRevision:model.draftRevision,previewCheckId:model.checkId,expectedArtRevisionLock:model.artRevisionLock,...expectedAccess(fields())});
 publicChange();if(!live(t))return;
 const next=await privateJSON(drafts+'/'+model.id);if(!live(t))return;
 if(galleryEdit&&next.state==='published'){galleryEdit.access=next.access||'free';galleryEdit.tier=next.clubTier??0;}
 install(next);void syncList(t);
 if(next.state==='published'&&idOK(next.artId)){
  await sendGame(next.artId,includeInGame);if(includeInGame)void readGameFlag(next.artId);
  const queued=batchRows.find(row=>row.id===next.id);
  if(queued){queued.state='published';renderBatch();}
  publicationNotice();
 }else status(next.state==='archived'?'Команда подтверждена; сейчас арт уже в архиве.':'Не удалось подтвердить, что арт виден в Галерее и Ленте.');
});});
action('generateTeaser').addEventListener('click',()=>run(async t=>{
 if(model?.state!=='published'||!idOK(model.artId)||!['club','paid'].includes(model.access))return;
 status('Готовлю отдельное размытое превью. Чёткий арт останется закрытым…');
 const out=await privateJSON('studio/artworks/'+model.artId+'/teaser',{method:'POST'});
 if(live(t))status(out?.ready?'Размытое превью готово. Права на просмотр не изменились.':'Не удалось подготовить размытое превью.');
}));
action('generateHd').addEventListener('click',()=>run(async t=>{
 if(!viewerHdGenerate||model?.state!=='published'||!idOK(model.artId)||model.access==='paid')return;
 status('Готовлю отдельную копию для просмотра. Оригинал не меняется…');
 const out=await privateJSON('studio/artworks/'+model.artId+'/viewer',{method:'POST'});
 if(live(t))status(out?.ready?'Чёткая копия готова. Галерея продолжит использовать лёгкие превью.':
   'Для этого арта сохранено обычное превью: улучшенная копия не прошла проверку.');
}));
action('archive').addEventListener('click',()=>{part('archiveConfirm').hidden=false;action('archiveYes').focus();});
action('archiveNo').addEventListener('click',()=>{part('archiveConfirm').hidden=true;action('archive').focus();});
action('archiveYes').addEventListener('click',()=>run(async t=>{
 if(galleryEdit){
  await window.foxieAccount.studioLaunchArchive('hide_one',{kinds:['art'],id:model.id});
  publicChange();if(!live(t))return;galleryEdit.hidden=true;part('archiveConfirm').hidden=true;action('archive').hidden=true;status('Арт скрыт с витрин. Его можно вернуть в Studio.');return;
 }
 await command('archive',`studio/artworks/${model.artId}/archive`,{expectedArtRevisionLock:model.artRevisionLock});
 publicChange();
 if(!live(t))return;const next=await privateJSON(`${drafts}/${model.id}`);if(!live(t))return;
 install(next);await syncList(t);if(live(t))status('Арт скрыт в Галерее и Ленте; файлы и идентификаторы сохранены.');
}));
part('links').addEventListener('click',e=>{if(e.target.closest('a'))close();});

/* Public branch reads only backend DTOs. Existing bundled test content never supplies these cards. */
function publicArtNode(row,small=false){
 if(!idOK(row?.artId)||!idOK(row?.feedId))return null;
 const card=el('article',null,'fsap-public-item');card.dataset.artId=row.artId;card.dataset.feedId=row.feedId;
 const a=el('a',null,'fsap-figure');a.href=artLink(row.artId);
 const club=row.access==='club',locked=row.access==='paid'||club;
 const image=locked?el('p',club?'🔒 FOXIE CLUB · '+(tierNames[row.clubTier]||'Тариф'): '🔒 Платный арт','fsap-locked'):el('img');
 if(locked){image.style.cssText='display:grid;place-items:center;min-height:110px;padding:1.5rem;background:#251c32;border-radius:12px;color:#ffe4f2'}
 else{image.src=publicPreviewURL(row.artId);image.alt=row.title;image.loading=small?'lazy':'eager';
 if(row.width>0&&row.height>0){image.width=row.width;image.height=row.height;}}
 if(locked&&!small&&!club)card.append(el('p','Покупка пока недоступна.'));
 if(small){a.append(image,el('h3',row.title));a.addEventListener('click',()=>{source=currentRoute();sourceTrigger=row.artId;});card.append(a);}
 else{a.removeAttribute('href');a.append(image);card.append(a,el('h1',row.title));}
 if(row.body)card.append(el('p',row.body));
 if(club&&!small){
  const cta=el('a','Тарифы FOXIE CLUB','fsap-back');cta.href='#club';card.append(cta);
  if(window.foxieAccount?.clubPreview){
   const note=el('p','Проверяю доступ FOXIE CLUB…');note.setAttribute('role','status');card.append(note);
   void window.foxieAccount.clubPreview(row.artId).then(blob=>{
    if(!image.isConnected)return;
    const url=URL.createObjectURL(blob), photo=el('img');photo.src=url;photo.alt=row.title;
    const controller=new AbortController();
    let hdUrl='';
    const revoke=()=>{controller.abort();URL.revokeObjectURL(url);if(hdUrl)URL.revokeObjectURL(hdUrl);photo.replaceWith(image);cta.hidden=false;note.textContent='Для просмотра нужен активный тариф.';};
    addEventListener('hashchange',revoke,{signal:controller.signal});
    addEventListener('foxie:club-session-cleared',revoke,{signal:controller.signal});
    image.replaceWith(photo);cta.hidden=true;note.textContent='Доступ по подписке FOXIE CLUB.';
    if(viewerHdEnabled)void window.foxieAccount.clubPreview(row.artId,true).then(async bytes=>{
     if(controller.signal.aborted||!photo.isConnected)return;
     const candidate=URL.createObjectURL(bytes);
     try{const probe=el('img');probe.src=candidate;await probe.decode();
      if(!controller.signal.aborted&&photo.isConnected&&photo.src===url){hdUrl=candidate;photo.src=candidate;return;}
     }catch{}
     URL.revokeObjectURL(candidate);
    }).catch(()=>{});

   }).catch(err=>{if(note.isConnected)note.textContent=err?.code==='SESSION_REQUIRED'?'Войдите в аккаунт с подходящим тарифом.':err?.status===404||err?.status===403?'Нужен тариф '+(tierNames[row.clubTier]||'FOXIE CLUB')+' или выше.':'Не удалось проверить доступ. Откройте арт ещё раз.';});
  }
 }
 return card;
}
const hdSeen=new WeakSet(), hdLoading=new Map(), hdObjectURLs=new Map();
const hdSelector='#fsap-view .fsap-public-item .fsap-figure>img, dialog.fm3-dialog[open] .fm3-stage>img';

function syncPublicHd(){
 if(!viewerHdEnabled)return;
 for(const [img,controller] of hdLoading)if(!img.isConnected||!img.matches(hdSelector))controller.abort();
 for(const [img,url] of hdObjectURLs)if(!img.isConnected||!img.matches(hdSelector)){URL.revokeObjectURL(url);hdObjectURLs.delete(img);}
 for(const img of document.querySelectorAll(hdSelector)){
  if(hdSeen.has(img))continue;
  const src=img.getAttribute('src')||'', id=src.split('/').at(-2);
  if(!idOK(id)||src!==publicPreviewURL(id))continue;
  hdSeen.add(img);const controller=new AbortController();hdLoading.set(img,controller);
  void (async()=>{
   let local='';
   try{
    const response=await fetch(publicBase+'artworks/'+id+'/viewer',{credentials:'omit',cache:'no-store',redirect:'error',
     signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)])});
    if(!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='image/webp')return;
    const blob=await response.blob();if(!blob.size||blob.size>1310720)return;
    local=URL.createObjectURL(blob);const probe=el('img');probe.src=local;await probe.decode();
    if(controller.signal.aborted||!img.isConnected||!img.matches(hdSelector)||img.getAttribute('src')!==src)return;
    img.src=local;hdObjectURLs.set(img,local);local='';
    const label=img.closest('dialog.fm3-dialog')?.querySelector('.fm74-kind');if(label)label.textContent='Высокое качество';
   }catch{}finally{hdLoading.delete(img);if(local)URL.revokeObjectURL(local);}
  })();
 }
}
function artShell(id){return idOK(id)?`<main class="fsap-view" id="fsap-view" data-art="${id}"><p role="status">Загружаю арт…</p></main>`:'<main class="fsap-view"><h1>Материал недоступен</h1><a href="#gallery">В Галерею</a></main>';}
function openContentArt(trigger,id){
 if(!enabled||(id!==null&&!idOK(id))||!canOpen(trigger)||dialog.open)return false;
 open(trigger);if(id)openDraft(id);return true;
}
async function openGalleryArt(trigger,info){
 if(!enabled||currentRoute()!=='gallery'||!trigger?.isConnected||!root.contains(trigger)||!window.foxieAccount?.isAdmin()||!idOK(info?.id)||dialog.open)return false;
 galleryEdit=info;dialog.classList.add('fox-gallery-edit');open(trigger);
 status('Открываю опубликованный арт…');
 await run(async t=>{
  const next=await privateJSON(drafts+'/'+info.id);
  if(!live(t)||!galleryEdit||next?.artId!==info.id||!idOK(next.id))throw Object.assign(new Error(),{code:'NOT_FOUND'});
  resetLocal();install(next);
  if(next.checkId)await review(t);
  if(!live(t))return;
  status('Изменения применятся в Галерее, Ленте и на Главной.');
  if(info.focus==='access')accessSelect.focus();
  if(info.focus==='heroes')heroInputs()[0]?.focus();
 });
 return true;
}
function openLibraryDraft(trigger,id){
 if(!mediaLibraryEnabled||!idOK(id)||!canOpen(trigger)||dialog.open)return;
 open(trigger);
 openDraft(id);
}
Object.defineProperty(window,'foxieStudioPublic',{value:Object.freeze({active:()=>enabled,retry:checkServer,artShell,previewURL:publicPreviewURL,list:publicList,livingFeed,newsActive:()=>newsEnabled,mediaLibraryActive:()=>mediaLibraryEnabled,shopActive:()=>shopEnabled,shopSetsActive:()=>shopSetsEnabled,shopCatalog:()=>publicJSON('shop/catalog'),openGalleryArt,openLibraryDraft,openContentArt,detail:publicDetail,register:registerAdapter})});
async function loadView(view){
 const id=view.dataset.art;if(view.dataset.loading)return;view.dataset.loading='1';
 const origin=history.state?.foxieReturn;
 const destination=['home','feed','search','characters','club'].includes(origin)?origin:source==='feed'?'feed':'gallery';
 const back=el('a',({home:'← К новостям',feed:'← В ленту',search:'← К поиску',characters:'← К героиням',club:'← В клуб'})[destination]||'← В галерею','fsap-back');
 back.href='#'+destination;
 try{const row=await publicDetail(id);if(!view.isConnected)return;
  const article=publicArtNode(row);if(!article)throw new Error();view.replaceChildren(back,article);article.querySelector('h1').tabIndex=-1;article.querySelector('h1').focus({preventScroll:true});
 }catch(e){
  if(!view.isConnected)return;
  view.replaceChildren(back,el('h1',e.status===404?'Материал недоступен':'Не удалось открыть арт'));
  if(e.status!==404)view.append(button('Повторить',()=>{
   view.replaceChildren(el('p','Загружаю арт…'));delete view.dataset.loading;void loadView(view);
  },'btn'));
 }
}
async function loadList(box,mode,cursor=null){
 const notice=box.querySelector('[role=status]'),more=box.querySelector('button');more.hidden=true;
 try{
  const data=await publicList(mode,cursor);if(!box.isConnected)return;
  const cards=box.querySelector('.fsap-public-grid');for(const row of data.items){
   if(!idOK(row.artId)||cards.querySelector(`[data-art-id="${row.artId}"]`))continue;
   const card=publicArtNode(row,true);if(card)cards.append(card);
  }
  notice.textContent=cards.children.length?'':'Опубликованных серверных артов пока нет.';
  if(sourceTrigger){cards.querySelector(`[data-art-id="${sourceTrigger}"] a`)?.focus({preventScroll:true});sourceTrigger=null;}
  lastCursor=data.nextCursor;more.textContent='Показать ещё';more.hidden=!lastCursor;
 }catch{if(box.isConnected){notice.textContent=cursor?'Не удалось подгрузить.':'Не удалось обновить серверный каталог.';more.textContent='Повторить';more.hidden=false;}}
}
function listSection(mode){
 const box=el('section',null,'fsap-catalog');box.dataset.mode=mode;box.setAttribute('aria-label','Публикации Studio');
 const notice=el('p','Загружаю опубликованные арты…');notice.setAttribute('role','status');
 const more=button('Показать ещё',()=>loadList(box,mode,lastCursor));more.hidden=true;
 box.append(el('h2','Публикации FOXIE Studio'),notice,el('div',null,'fsap-public-grid'),more);return box;
}
function canOpen(target){
 return target?.isConnected&&root?.contains(target)&&currentRoute()==='admin'&&window.foxieAccount?.isAdmin();
}
async function openNativeArt(event){
 const target=event.target.closest(nativeArtEntry);
 if(!canOpen(target))return;
 event.preventDefault();event.stopImmediatePropagation();
 if(enabled){open(target);return;}
 const notice=document.querySelector('#foxie-account-studio-note [data-fsap-availability]');
 if(notice)notice.textContent='Подключаю серверный редактор…';
 await checkServer();
 if(!canOpen(target))return;
 if(notice)notice.textContent=enabled?'':'Серверный редактор недоступен. Проверьте подключение и нажмите «Редактор артов» ещё раз.';
 if(enabled)open(target);
}
if(publicBase||location.origin==='https://miafan.ru')root?.addEventListener('click',openNativeArt,true);
function sync(){
 if(!enabled)return;
 const path=currentRoute(),note=document.getElementById('foxie-account-studio-note');
 const studioAllowed=path==='admin'&&window.foxieAccount?.isAdmin();
 const artEntry=studioAllowed&&root.querySelector(nativeArtEntry);
 if(artEntry){
  const hint=artEntry.querySelector('small');
  if(hint&&hint.textContent!=='Опубликовать арт на сайте')hint.textContent='Опубликовать арт на сайте';
  if(!artEntry.hasAttribute('aria-haspopup'))artEntry.setAttribute('aria-haspopup','dialog');
  note?.querySelector('[data-fsap-open]')?.remove();
 }else if(studioAllowed&&note&&!note.querySelector('[data-fsap-open]')){
  const b=button('Публикация арта',e=>open(e.currentTarget),'btn');b.dataset.fsapOpen='1';note.append(b);
 }
 if(!studioAllowed&&!(galleryEdit&&path==='gallery'&&window.foxieAccount?.isAdmin())&&dialog.open)dialog.close();
 if(path==='gallery'&&!adapters.has(path)){
  const host=root.firstElementChild;
  if(mounted!==host||section?.dataset.mode!==path||!section?.isConnected){
   section?.remove();if(!host)return;mounted=host;lastCursor=null;section=listSection(path);host.prepend(section);loadList(section,path);
  }
 }else if(section){section.remove();section=null;mounted=null;}
 const view=root.querySelector('#fsap-view');if(view)loadView(view);
}
// Capture the origin before the SPA replaces the old view. Browser Back
// and Forward restore existing entries, so preserve any saved destination.
let previousRoute=currentRoute();
function rememberRoute(){
 const next=currentRoute();
 if(next.startsWith('studio-art-')&&!history.state?.foxieReturn&&
    ['home','feed','search','characters','club','gallery'].includes(previousRoute)){
  history.replaceState({...history.state,foxieReturn:previousRoute},'',location.href);
 }
 previousRoute=next==='news'?'home':next;
}
window.addEventListener('popstate',rememberRoute,true);
window.addEventListener('hashchange',rememberRoute,true);
let retryTimer,healthFailures=0;
function checkServer(){
 if(!publicBase||enabled)return Promise.resolve();
 if(healthRequest)return healthRequest;
 healthRequest=(async()=>{
  clearTimeout(retryTimer);
  const cfg=await readPublic('studio-art-health',8000);
  if(cfg?.enabled!==true||cfg.version!==1){
   if(cfg?.enabled===false){window.dispatchEvent(new Event('foxie:catalog-unavailable'));return;}
   throw Error('Unsupported catalog response');
  }
  healthFailures=0;
  mediaLibraryEnabled=cfg.mediaLibrary===true;
  viewerHdEnabled=cfg.viewerHd===true;viewerHdGenerate=cfg.viewerHdGenerate===true;
  if(viewerHdEnabled){
   let scheduled=false;
   new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;syncPublicHd();});}})
    .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','src']});
   syncPublicHd();
  }
  shopEnabled=cfg.shop===true;shopSetsEnabled=cfg.shopSets===true;
  newsEnabled=cfg.news===true;attributionEnabled=cfg.attribution===true;paidArtEnabled=cfg.paidArt===true;clubArtEnabled=paidArtEnabled&&cfg.clubArt===true;if(clubArtEnabled)option(accessSelect,'club','FOXIE CLUB');enabled=true;document.body.append(dialog);
  new MutationObserver(sync).observe(root,{childList:true,subtree:true});window.addEventListener('hashchange',sync);
  if(currentRoute().startsWith('studio-art-')&&typeof render==='function')render(false);
  sync();
  window.dispatchEvent(new Event('foxie:studio-public-ready'));
  window.dispatchEvent(new Event('foxie:studio-ready'));
 })().catch(()=>{
  if(enabled)return;
  window.dispatchEvent(new Event('foxie:catalog-unavailable'));
  if(healthFailures<2&&navigator.onLine){
   retryTimer=setTimeout(()=>{if(!document.hidden)void checkServer();},[2500,10000][healthFailures++]);
  }
 }).finally(()=>{healthRequest=null;});
 return healthRequest;
}
window.addEventListener('online',()=>{healthFailures=0;void checkServer();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!enabled)void checkServer();});
window.addEventListener('hashchange',()=>{if(!enabled&&healthFailures>=2)void checkServer();});
void checkServer();
})();
