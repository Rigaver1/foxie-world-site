(()=>{'use strict';
const api='/api/v1/';
const loopback=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname);
const publicBase=loopback?api:location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true
 ?'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/':'';
const drafts='studio/art-drafts', root=document.getElementById('app');
const nativeArtEntry='button[data-studio-module="arts"]';
let healthRequest=null, newsEnabled=false;
let mediaLibraryEnabled=false;
let shopEnabled=false;
const uid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const newKey=()=>crypto.randomUUID();
const describe={ART_ACCESS_FIXED:'Доступ уже опубликованного арта нельзя изменить. Создайте новый арт с нужным доступом.',SESSION_REQUIRED:'Сеанс закончился. Войдите снова.',STUDIO_REQUIRED:'У аккаунта больше нет доступа к Studio.',
  INVALID_DRAFT:'Проверьте название и описание.',INVALID_IMAGE:'Не удалось проверить изображение. Выберите статичный PNG, JPEG или WebP.',
  UPLOAD_CANCELED:'Загрузка остановлена. Можно повторить отправку файла.',TOO_LARGE:'Файл больше 8 МиБ.',DRAFT_CHANGED:'Этот черновик изменился. Текст в форме оставлен. Загрузите актуальную версию перед следующим действием.',
  PREVIEW_CHANGED:'Проверенное изображение изменилось. Откройте актуальную версию.',PREVIEW_NOT_READY:'Проверенного превью пока нет.',
  ART_CHANGED:'Публикация изменена в другом окне. Откройте актуальную версию.',ART_ARCHIVED:'Этот арт в архиве.',
  KEY_REUSED:'Запрос расходится с предыдущим. Откройте актуальную версию.',NOT_FOUND:'Материал недоступен.',
  STORAGE_UNAVAILABLE:'Файл временно недоступен. Повторите действие.',WRITE_RETRYABLE:'Не удалось подтвердить результат. Повторите то же действие.'};
const idOK=v=>typeof v==='string'&&uid.test(v);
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
<section><div data-part="asset"><div class="fsap-file"><label for="fsap-art-image"><span class="fsap-file-button">Выбрать файл арта</span><input id="fsap-art-image" type="file" name="image" accept="image/png,image/jpeg,image/webp" aria-describedby="fsap-file-limits"></label><small id="fsap-file-limits">Статичный PNG, JPEG или WebP до 8 МиБ. Оригинал сохраняется без изменений в закрытом хранилище. Отдельное публичное превью создаётся автоматически.</small></div><p data-part="fileSummary" class="fsap-file-summary"></p>
<details data-part="batch"><summary>Загрузить несколько артов</summary><label>Файлы для пакетной загрузки<input type="file" name="batchFiles" multiple accept="image/png,image/jpeg,image/webp" aria-describedby="fsap-batch-help"></label><small id="fsap-batch-help">До 8 файлов за раз, по 8 МиБ каждый и до 40 МиБ всего. Готовые файлы появятся в серверных черновиках. Проверьте и опубликуйте каждый арт в редакторе.</small><button type="button" data-action="batchUpload">Загрузить очередь</button><p data-part="batchStatus" role="status" aria-live="polite"></p><ul data-part="batchRows" style="list-style:none;padding-inline-start:0;overflow-wrap:anywhere"></ul></details>
<div class="fsap-actions"><button type="button" data-action="review" hidden>Загрузить предпросмотр</button><button type="button" data-action="reload" hidden>Обновить версию, не теряя текст</button></div>
<div data-part="uploadProgress" hidden><label>Отправка оригинала <progress max="1" value="0"></progress></label> <button type="button" data-action="cancelUpload">Остановить загрузку</button></div><figure data-part="preview" hidden><img alt="Предпросмотр одного арта"><figcaption>Предпросмотр · не публикует материал</figcaption></figure>
<form data-part="form" id="fsap-art-form" hidden><label>Название<input name="title" maxlength="120" required></label><label>Описание<textarea name="body" maxlength="2000" rows="4"></textarea></label><div data-part="attribution" hidden><label>От кого<select name="author"></select></label><fieldset data-part="heroes"><legend>Кто на арте</legend></fieldset><label>В какую подборку<select name="collectionId"></select></label><div class="fsap-actions"><button type="button" data-action="collectionsRetry" hidden>Обновить список подборок</button></div><details data-part="newCollection"><summary>Создать подборку</summary><label>Название новой подборки<input name="collectionName" maxlength="80"></label><button type="button" data-action="collectionCreate">Создать</button></details></div><div data-part="accessMode" hidden><label>Доступ к арту<select name="access"><option value="free">Бесплатно</option><option value="paid">Платный арт</option></select></label><label data-part="clubTierField" hidden>Минимальный тариф<select name="clubTier"><option value="1">Basic</option><option value="2">Premium</option><option value="3">VIP</option></select></label><small data-part="accessHelp"></small></div></form>
<div class="fsap-actions"><button type="button" data-action="archive" hidden>Архивировать арт</button></div>
<div data-part="archiveConfirm" hidden><p>Арт исчезнет из Галереи и Ленты. Файлы и прежние связи останутся.</p><div class="fsap-actions"><button type="button" data-action="archiveYes">Подтвердить архив</button><button type="button" data-action="archiveNo">Отмена</button></div></div>
<div data-part="links" hidden><p>Где видно: Галерея, Лента FOXIE.</p><div class="fsap-actions"><a data-part="openArt">Открыть арт</a><a href="#gallery">В Галерею</a><a href="#feed">В Ленту</a></div></div></div></section></div></div><div class="fsap-release foxie-publisher-actions" data-part="release" hidden><span>Готово к выпуску в Галерею и Ленту</span><button type="submit" form="fsap-art-form" data-action="publish">Опубликовать арт</button></div>`;
const part=name=>dialog.querySelector(`[data-part="${name}"]`);
const action=name=>dialog.querySelector(`[data-action="${name}"]`);
const heroNames=Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна'});
let attributionEnabled=false,paidArtEnabled=false,clubArtEnabled=false;
const tierNames=Object.freeze({1:'Basic',2:'Premium',3:'VIP'});
const form=part('form'),file=dialog.querySelector('[name=image]'),batchFile=dialog.querySelector('[name=batchFiles]');
let batchRows=[],localFile=null,localRow=null,localReady=false,attachedCheck=null,uploadController=null;
const batchMaxFiles=8,batchMaxBytes=40*1024*1024;
function artMime(f){
 const ext=f.name.split('.').at(-1)?.toLowerCase();
 return f.type==='image/jpg'?'image/jpeg':f.type||({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'})[ext]||'';
}
function uploadError(f){
 if(f.size>8*1024*1024)return 'TOO_LARGE';
 if(!f.size||!/^image\/(?:png|jpeg|webp)$/.test(artMime(f)))return 'INVALID_IMAGE';
 return '';
}
function fileTitle(f){return [...f.name.replace(/\.[^.]*$/,'').replace(/[\x00-\x1f\x7f]/g,' ').trim()].slice(0,120).join('')||'Новый арт';}
function batchText(text){part('batchStatus').textContent=text;}
function batchControls(lock){
 batchFile.disabled=lock;
 action('batchUpload').disabled=lock||!!localRow||!batchRows.some(row=>row.state==='local');
 for(const button of part('batchRows').querySelectorAll('button'))button.disabled=lock;
}
function renderBatch(){
 part('batchRows').replaceChildren(...batchRows.map(row=>{
  const label={local:'на устройстве',ready:'загружен на сервер',published:'опубликован',invalid:'пропущен',conflict:'проверьте серверный черновик'}[row.state];
  const item=el('li');item.style.cssText='padding:.45rem 0;border-bottom:1px solid #735573';
  item.append(el('strong',row.name),el('span',' · '+label+(row.error?' — '+row.error:'')));
  if(row.state==='local')item.append(document.createTextNode(' '),button('Настроить',()=>{
   if(!mayDiscard())return;
   resetLocal();install(row.draft||null);chooseLocal(row.file,row,row.attached);
  }));
  if(['ready','published','conflict'].includes(row.state))item.append(document.createTextNode(' '),button('Открыть',()=>openDraft(row.id)));
  return item;
 }));
 batchControls(working||!!pending);
}
const setup=part('attribution');
function option(select,id,label){const node=el('option',label);node.value=id;select.append(node);}
option(form.elements.author,'studio','FOXIE Studio');
for(const [id,name] of Object.entries(heroNames)){
 option(form.elements.author,id,name);
 const label=el('label'); const input=el('input'); input.type='checkbox';input.name='heroIds';input.value=id;
 label.style.cssText='display:flex;align-items:center;gap:.45rem;min-height:44px';
 input.style.cssText='width:auto;min-width:1rem';label.append(input,document.createTextNode(name));part('heroes').append(label);
}
const heroInputs=()=>[...part('heroes').querySelectorAll('input')];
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
function accessCaption(){
 if(localFile&&(!approved||approved!==stamp())){part('preview').querySelector('figcaption').textContent='Локальный просмотр. Загрузите файл для серверного предпросмотра.';return;}
 const privateArt=accessSelect.value==='paid'||accessSelect.value==='club';
 part('preview').querySelector('figcaption').textContent=privateArt?'Превью для редактора. Гости увидят карточку с замком, без изображения.':'Предпросмотр публикации для читателя.';
}
function status(text){
 const note=part('status');
 note.removeAttribute('style');
 note.textContent=text;
}
function publicationNotice(){
 const note=part('status');
 const mark=el('span','✓');mark.setAttribute('aria-hidden','true');
 note.replaceChildren(mark,document.createTextNode(' '),el('strong','Опубликовано'),document.createTextNode(' · Арт уже в Галерее и Ленте.'));
 note.style.cssText='padding:12px 14px;border:1px solid #6ec69b;border-radius:10px;background:#19342b;color:#e5fff0;overflow-wrap:anywhere;scroll-margin-block:14px';
 note.focus();
}
function stamp(){return model?`${model.id}/${model.draftRevision}/${model.checkId}`:'';}
function fields(){return {title:form.elements.title.value.trim(),body:form.elements.body.value,...(attributionEnabled?{author:form.elements.author.value,heroIds:selected(),collectionId:collectionSelect.value||null}: {}),...(paidArtEnabled?{access:accessSelect.value,...(accessSelect.value==='club'?{clubTier:Number(clubTierSelect.value)}:{})}: {})};}
function sameAccess(row,want){
 return !paidArtEnabled||(row?.access||'free')===want.access&&(want.access!=='club'||row.clubTier===want.clubTier);
}
function expectedAccess(want){return paidArtEnabled?{expectedAccess:want.access,...(want.access==='club'?{expectedClubTier:want.clubTier}:{})}: {};}
function dirty(){const f=fields();return model?(f.title!==model.title||f.body!==model.body||(attributionEnabled&&(f.author!==(model.author||'studio')||f.heroIds.join()!==normalizedHeroes(model.heroIds).join()||f.collectionId!==(model.collectionId||null)))||(!sameAccess(model,f))):!!(f.title||f.body||f.author&&f.author!=='studio'||f.heroIds?.length||f.collectionId||f.access&&f.access!=='free');}
function clearPreview(){if(previewURL)URL.revokeObjectURL(previewURL);previewURL='';approved='';part('preview').hidden=true;part('preview').querySelector('img').removeAttribute('src');}
let conflict=false;
function controls(){
 const archived=model?.state==='archived', lock=working||!!pending, selected=!!localFile;
 const prepared=!!model?.checkId&&approved===stamp()&&(!selected||attachedCheck===model.checkId&&!dirty());
 const finished=!selected&&model?.state==='published'&&!dirty()&&model.publishedDraftRevision===model.draftRevision;
 const canRelease=prepared&&!archived&&!conflict&&(!finished||pending?.operation==='publish');
 part('stage').textContent=archived?'В архиве':pending?.operation==='publish'?'Подтвердите результат':conflict?'Обновите версию':finished?'В Галерее и Ленте':prepared?'2 / 2 · Название и публикация':'1 / 2 · Файл и предпросмотр';
 part('fileSummary').textContent=selected?(attachedCheck?'Файл на сервере: ':'На устройстве: ')+localFile.name:checkedName?'Проверен: '+checkedName:model?.checkId?'Проверенный файл сохранён.':'';
 form.hidden=!selected&&!prepared&&!conflict&&!finished&&!model?.checkId;
 part('links').hidden=model?.state!=='published'||!idOK(model?.artId);
 if(!part('links').hidden)part('openArt').href=artLink(model.artId);
 form.elements.title.disabled=lock||archived;form.elements.body.disabled=lock||archived;
 part('accessMode').hidden=!paidArtEnabled;
 const isClub=clubArtEnabled&&accessSelect.value==='club';
 accessSelect.disabled=lock||archived||idOK(model?.artId);
 clubTierSelect.disabled=lock||archived||idOK(model?.artId);
 part('clubTierField').hidden=!isClub;
 part('accessHelp').textContent=isClub?'Откроется у подписчиков: '+Object.values(tierNames).slice(Number(clubTierSelect.value)-1).join(', ')+'.':idOK(model?.artId)?'Доступ фиксируется при первой публикации.':accessSelect.value==='paid'?'Гости увидят название и описание, но не изображение. Покупка пока недоступна.':'Читатели увидят превью бесплатно.';
 accessCaption();
 setup.hidden=!attributionEnabled;form.elements.author.disabled=lock||archived;
 for(const field of heroInputs())field.disabled=lock||archived;
 collectionSelect.disabled=lock||archived||!collectionsReady;
 action('collectionsRetry').hidden=collectionsReady;action('collectionsRetry').disabled=lock;
 action('collectionCreate').disabled=lock||archived||!collectionsReady;form.elements.collectionName.disabled=lock||archived;
 action('new').disabled=lock;action('reload').hidden=!conflict||!model;action('reload').disabled=lock;
 for(const cell of part('drafts').querySelectorAll('button'))cell.disabled=lock;
 const retryCreate=selected&&pending?.operation==='create';
 action('review').hidden=prepared||archived||conflict||!(selected?localReady:!!model?.checkId);
 action('review').disabled=working||!!pending&&!retryCreate||selected&&!fields().title;
 action('review').textContent=selected&&!attachedCheck?'Загрузить для предпросмотра':'Загрузить предпросмотр';
 file.disabled=lock||archived;batchControls(lock);
 part('release').hidden=!canRelease;
 action('publish').disabled=!canRelease||working||!fields().title||!!pending&&pending.operation!=='publish';
 action('archive').hidden=selected||model?.state!=='published';action('archive').disabled=lock;
 action('archiveYes').disabled=working||!!pending&&pending.operation!=='archive';action('archiveNo').disabled=lock;
 if(archived)part('archiveConfirm').hidden=true;
}
function install(next,{keepText=false,keepFile=false}={}){
 const chosen=fields();
 if(!model||!next||model.id!==next.id||model.checkId!==next.checkId)checkedName='';
 model=next;pending=null;conflict=false;clearPreview();part('archiveConfirm').hidden=true;
 form.elements.title.value=keepText?chosen.title:next?.title||'';
 form.elements.body.value=keepText?chosen.body:next?.body||'';
 form.elements.author.value=keepText?chosen.author||'studio':Object.hasOwn(heroNames,next?.author)?next.author:'studio';
 const ids=keepText?chosen.heroIds||[]:normalizedHeroes(next?.heroIds);
 for(const field of heroInputs())field.checked=ids.includes(field.value);
 showCollections(keepText?chosen.collectionId:next?.collectionId);
 const preference=keepText&&!idOK(next?.artId)?chosen:next;
 accessSelect.value=preference?.access==='club'&&clubArtEnabled?'club':preference?.access==='paid'?'paid':'free';
 clubTierSelect.value=Object.hasOwn(tierNames,preference?.clubTier)?String(preference.clubTier):'1';
 form.elements.collectionName.value='';
 part('newCollection').open=false;
 if(!keepFile)file.value='';
 controls();
}
function mayDiscard(){return !working&&!pending&&(!(localFile||dirty())||window.confirm('Оставить неотправленный файл и настройки?'));}
async function result(response){if(response.ok)return response;let e={};try{e=await response.json();}catch{}throw Object.assign(new Error(e.code||'WRITE_RETRYABLE'),{code:e.code||'WRITE_RETRYABLE',status:response.status,requestId:e.requestId});}
async function privateResponse(path,options){return result(await window.foxieAccount.studioRequest(api+path,options));}
async function privateJSON(path,options){return (await privateResponse(path,options)).json();}
async function publicJSON(path){
 if(!publicBase)throw new Error('Studio transport disabled');
 return (await result(await fetch(publicBase+path,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)}))).json();
}
function publicPreviewURL(id){return publicBase&&idOK(id)?publicBase+'artworks/'+id+'/preview':'';}
async function livingFeed(cursor=null){
 if(!newsEnabled)return publicList('feed',cursor);
 if(cursor!==null&&(typeof cursor!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(cursor)))throw Error('Invalid Studio cursor');
 return publicJSON('living-feed'+(cursor?'?'+new URLSearchParams({cursor}):''));
}
async function publicDetail(id){
 if(!enabled||!idOK(id))throw new Error('Invalid Studio artwork');
 return publicJSON('artworks/'+id);
}
async function publicList(mode,cursor=null){
 if(!enabled||!['gallery','feed'].includes(mode)||(cursor!==null&&(typeof cursor!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(cursor))))throw new Error('Invalid Studio catalogue request');
 const data=await publicJSON(mode+(cursor?'?'+new URLSearchParams({cursor}):''));
 if(!Array.isArray(data?.items)||!(data.nextCursor===null||typeof data.nextCursor==='string'))throw new Error('Invalid Studio catalogue response');
 return {items:data.items,nextCursor:data.nextCursor};
}
function publicChange(){window.dispatchEvent(new Event('foxie:studio-public-change'));}
function registerAdapter(name){if(['gallery','feed'].includes(name)){adapters.add(name);if(enabled)sync();}}
function jsonOptions(method,payload,key){return {method,headers:{'Content-Type':'application/json',...(key?{'Idempotency-Key':key}:{})},body:JSON.stringify(payload)};}
const live=t=>dialog.open&&t===lifetime&&window.foxieAccount?.isAdmin();
function command(operation,path,payload){
 // Retain original body and key across uncertain HTTP status, including a lost response after commit.
 if(!pending)pending={operation,path,payload,key:newKey()};
 if(pending.operation!==operation)throw new Error('Resolve previous command');
 const p=pending;return privateJSON(p.path,jsonOptions('POST',p.payload,p.key));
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
  const item=el('li');item.append(button(`${row.title} · ${row.state==='archived'?'Архив':row.state==='published'?'Опубликовано':'Черновик'}`,()=>openDraft(row.id)));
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
 collections.set(row.id,row);showCollections(row.id);form.elements.collectionName.value='';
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
 img.src=previewURL;img.alt=fields().title||model.title;preview.hidden=false;approved=version;
 accessCaption();
}
function openDraft(id){if(!idOK(id)||!mayDiscard())return;run(async t=>{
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
function close(){if(mayDiscard())dialog.close();else if(pending)status('Результат команды не подтверждён. Повторите то же действие, чтобы его узнать.');}
action('close').addEventListener('click',close);
dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
dialog.addEventListener('close',()=>{lifetime++;uploadController?.abort();working=false;batchRows=[];renderBatch();batchText('');resetLocal();install(null);part('drafts').replaceChildren();if(opener?.isConnected)opener.focus();});
action('new').addEventListener('click',()=>{if(!mayDiscard())return;resetLocal();install(null);status('Выберите файл. Предпросмотр появится автоматически.');file.focus();});
action('reload').addEventListener('click',()=>run(async t=>{
 if(!model)return;
 const next=await privateJSON(drafts+'/'+model.id);if(!live(t))return;
 const f=localFile,row=localRow;
 install(next,{keepText:true});
 if(f&&next.state!=='archived')chooseLocal(f,row,null);
 else if(next.state!=='archived'&&next.checkId)await review(t);
 if(live(t))status('Актуальная версия загружена; ваш текст сохранён в форме. Проверьте изображение перед выпуском.');
}));
form.addEventListener('input',controls);
function resetLocal(){localFile=null;localRow=null;localReady=false;attachedCheck=null;}
function rememberDraft(next){model=next;if(localRow){localRow.draft=next;localRow.attached=attachedCheck;}}
function chooseLocal(f,row=null,attached=null){
 const code=uploadError(f);
 if(code){if(row){row.state='invalid';row.error=describe[code];renderBatch();}status(describe[code]||'Выберите непустое изображение PNG, JPEG или WebP.');return;}
 localFile=f;localRow=row;attachedCheck=attached;localReady=false;clearPreview();conflict=false;
 if(!form.elements.title.value.trim())form.elements.title.value=fileTitle(f);
 const url=URL.createObjectURL(f);previewURL=url;
 const preview=part('preview'),img=preview.querySelector('img');
 img.src=url;img.alt=form.elements.title.value;preview.hidden=false;
 status('Файл на устройстве. Заполните данные и загрузите его для предпросмотра.');controls();
 img.decode().then(()=>{
  if(localFile!==f||previewURL!==url)return;
  const w=img.naturalWidth,h=img.naturalHeight;
  if(w<8||h<8||w>8192||h>8192||w*h>6*1024*1024){
   const msg='Размер '+w+'×'+h+' px не подходит. Требуется от 8 px по каждой стороне, до 8192 px по длинной стороне и до 6,3 млн пикселей всего.';
   if(row){row.state='invalid';row.error=msg;renderBatch();}
   clearPreview();status(msg);controls();return;
  }
  localReady=true;controls();
 }).catch(()=>{
  if(previewURL!==url)return;
  if(row){row.state='invalid';row.error='Браузер не смог открыть изображение.';renderBatch();}
  clearPreview();status('Браузер не смог открыть файл. Попробуйте пересохранить его в PNG, JPEG или WebP.');controls();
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
action('batchUpload').addEventListener('click',()=>run(async t=>{
 if(localRow)return;
 const queue=batchRows.filter(row=>row.state==='local');
 for(const [index,row] of queue.entries()){
  batchText('Файл '+(index+1)+' из '+queue.length+': '+row.name);
  row.error='';
  try{
   if(!row.draft){
    const out=await privateJSON(drafts,jsonOptions('POST',{title:fileTitle(row.file),body:''},row.key));
    if(!live(t))return;
    if(!idOK(out?.id))throw Object.assign(new Error(),{code:'WRITE_RETRYABLE'});
    row.draft=await privateJSON(drafts+'/'+out.id);
    if(!live(t))return;
   }
   const next=await uploadArtwork(t,row.draft,row.file,message=>batchText(row.name+': '+message));
   if(!live(t))return;
   row.state='ready';row.id=next.id;row.file=null;row.draft=null;
  }catch(error){
   if(!live(t))return;
   row.error=(describe[error.code]||describe.WRITE_RETRYABLE)+(error.requestId?' Код запроса: '+error.requestId:'');
   if(error.status===409&&row.draft){
    row.state='conflict';row.id=row.draft.id;
   }
   if(error.code==='UPLOAD_CANCELED')break;
  }finally{if(live(t))renderBatch();}
 }
 if(!live(t))return;
 const ready=batchRows.filter(row=>row.state==='ready').length;
 const retry=batchRows.filter(row=>row.state==='local').length;
 const conflicts=batchRows.filter(row=>row.state==='conflict').length;
 batchText('Загружено: '+ready+'. Осталось в очереди: '+retry+'.'+(conflicts?' Проверьте черновики: '+conflicts+'.':''));
 void syncList(t);
}));
async function prepareLocal(t){
 const f=localFile;
 if(!f||!localReady||!fields().title)return;
 const payload=fields();
 if(!model){
  status('Подготавливаю загрузку…');
  const out=await command('create',drafts,{title:payload.title,body:payload.body,...(paidArtEnabled?{access:payload.access,...(payload.access==='club'?{clubTier:payload.clubTier}:{})}:{})});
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
  const next=await privateJSON(path,jsonOptions('PATCH',{...payload,expectedDraftRevision:model.draftRevision}));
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
 await command('publish',path+'/publish',{expectedDraftRevision:model.draftRevision,previewCheckId:attachedCheck,expectedArtRevisionLock:model.artRevisionLock,...expectedAccess(payload)});
 publicChange();if(!live(t))return;
 const next=await privateJSON(path);if(!live(t))return;
 if(next.state==='published'&&idOK(next.artId)){
  if(row){row.state='published';row.id=next.id;row.file=null;row.draft=null;row.attached=null;renderBatch();}
  resetLocal();install(next);void syncList(t);publicationNotice();
 }else{
  resetLocal();install(next);void syncList(t);
  status('Не удалось подтвердить, что арт виден в Галерее и Ленте.');
 }
}
batchFile.addEventListener('change',()=>{
 const selectedFiles=[...batchFile.files];batchFile.value='';
 if(!selectedFiles.length||working||pending)return;
 if(selectedFiles.length>batchMaxFiles||selectedFiles.reduce((sum,f)=>sum+f.size,0)>batchMaxBytes){
  batchText('Выберите до 8 файлов общим размером до 40 МиБ.');return;
 }
 if(batchRows.some(r=>r.state==='local')&&!window.confirm('Заменить локальную очередь? Уже опубликованные арты не изменятся.'))return;
 batchRows=selectedFiles.map(file=>{
  const code=uploadError(file);
  return {file:code?null:file,name:file.name,key:newKey(),draft:null,attached:null,state:code?'invalid':'local',error:code?describe[code]:''};
 });
 renderBatch();batchText('Файлов на устройстве: '+batchRows.filter(r=>r.state==='local').length+'. Ничего не отправлено.');
});
file.addEventListener('change',()=>{
 const f=file.files[0];file.value='';
 if(f&&!working&&!pending)chooseLocal(f);
});
action('review').addEventListener('click',()=>run(async t=>{
 if(localFile){await prepareLocal(t);return;}
 await review(t);if(live(t))status('Предпросмотр готов.');
}));
form.addEventListener('submit',e=>{e.preventDefault();void run(async t=>{
 if(conflict||!fields().title)return;
 if(localFile){await sendLocal(t);return;}
 if(!model||approved!==stamp())return;
 if(!pending&&dirty()){
  status('Сохраняю настройки публикации…');
  const previousCheck=model.checkId,payload=fields();
  const next=await privateJSON(drafts+'/'+model.id,jsonOptions('PATCH',{...payload,expectedDraftRevision:model.draftRevision}));
  if(!live(t))return;
  if(!sameAccess(next,payload)){status('Сервер не подтвердил режим доступа. Арт не опубликован.');return;}
  install(next);
  await review(t);if(!live(t))return;
  if(previousCheck!==model.checkId||approved!==stamp()){status('Изображение изменилось. Проверьте новый предпросмотр и нажмите «Опубликовать арт» ещё раз.');return;}
 }
 status('Публикую арт…');await command('publish',drafts+'/'+model.id+'/publish',{
  expectedDraftRevision:model.draftRevision,previewCheckId:model.checkId,expectedArtRevisionLock:model.artRevisionLock,...expectedAccess(fields())});
 publicChange();if(!live(t))return;
 const next=await privateJSON(drafts+'/'+model.id);if(!live(t))return;
 install(next);void syncList(t);
 if(next.state==='published'&&idOK(next.artId)){
  const queued=batchRows.find(row=>row.id===next.id);
  if(queued){queued.state='published';renderBatch();}
  publicationNotice();
 }else status(next.state==='archived'?'Команда подтверждена; сейчас арт уже в архиве.':'Не удалось подтвердить, что арт виден в Галерее и Ленте.');
});});
action('archive').addEventListener('click',()=>{part('archiveConfirm').hidden=false;action('archiveYes').focus();});
action('archiveNo').addEventListener('click',()=>{part('archiveConfirm').hidden=true;action('archive').focus();});
action('archiveYes').addEventListener('click',()=>run(async t=>{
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
    const revoke=()=>{controller.abort();URL.revokeObjectURL(url);photo.replaceWith(image);cta.hidden=false;note.textContent='Для просмотра нужен активный тариф.';};
    addEventListener('hashchange',revoke,{signal:controller.signal});
    addEventListener('foxie:club-session-cleared',revoke,{signal:controller.signal});
    image.replaceWith(photo);cta.hidden=true;note.textContent='Доступ по подписке FOXIE CLUB.';
   }).catch(err=>{if(note.isConnected)note.textContent=err?.code==='SESSION_REQUIRED'?'Войдите в аккаунт с подходящим тарифом.':err?.status===404||err?.status===403?'Нужен тариф '+(tierNames[row.clubTier]||'FOXIE CLUB')+' или выше.':'Не удалось проверить доступ. Откройте арт ещё раз.';});
  }
 }
 return card;
}
function artShell(id){return idOK(id)?`<main class="fsap-view" id="fsap-view" data-art="${id}"><p role="status">Загружаю арт…</p></main>`:'<main class="fsap-view"><h1>Материал недоступен</h1><a href="#gallery">В Галерею</a></main>';}
function openLibraryDraft(trigger,id){
 if(!mediaLibraryEnabled||!idOK(id)||!canOpen(trigger)||dialog.open)return;
 open(trigger);
 openDraft(id);
}
Object.defineProperty(window,'foxieStudioPublic',{value:Object.freeze({active:()=>enabled,artShell,previewURL:publicPreviewURL,list:publicList,livingFeed,newsActive:()=>newsEnabled,mediaLibraryActive:()=>mediaLibraryEnabled,shopActive:()=>shopEnabled,shopCatalog:()=>publicJSON('shop/catalog'),openLibraryDraft,detail:publicDetail,register:registerAdapter})});
async function loadView(view){
 const id=view.dataset.art;if(view.dataset.loading)return;view.dataset.loading='1';
 const back=el('a',source==='feed'?'← В Ленту':'← В Галерею','fsap-back');back.href='#'+(source==='feed'?'feed':'gallery');
 try{const row=await publicDetail(id);if(!view.isConnected)return;
  const article=publicArtNode(row);if(!article)throw new Error();view.replaceChildren(back,article);article.querySelector('h1').tabIndex=-1;article.querySelector('h1').focus({preventScroll:true});
 }catch(e){if(view.isConnected)view.replaceChildren(back,el('h1',e.status===404?'Материал недоступен':'Не удалось открыть арт'));}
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
 if(!studioAllowed&&dialog.open)dialog.close();
 if((path==='gallery'||path==='feed')&&!adapters.has(path)){
  const host=root.firstElementChild;
  if(mounted!==host||section?.dataset.mode!==path||!section?.isConnected){
   section?.remove();if(!host)return;mounted=host;lastCursor=null;section=listSection(path);host.prepend(section);loadList(section,path);
  }
 }else if(section){section.remove();section=null;mounted=null;}
 const view=root.querySelector('#fsap-view');if(view)loadView(view);
}
function checkServer(){
 if(!publicBase||enabled)return Promise.resolve();
 if(healthRequest)return healthRequest;
 healthRequest=(async()=>{
  const response=await fetch(publicBase+'studio-art-health',{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
  if(!response.ok)return;
  const cfg=await response.json();
  if(cfg?.enabled!==true||cfg.version!==1)return;
  mediaLibraryEnabled=cfg.mediaLibrary===true;
  shopEnabled=cfg.shop===true;
  newsEnabled=cfg.news===true;attributionEnabled=cfg.attribution===true;paidArtEnabled=cfg.paidArt===true;clubArtEnabled=paidArtEnabled&&cfg.clubArt===true;if(clubArtEnabled)option(accessSelect,'club','FOXIE CLUB');enabled=true;document.body.append(dialog);
  new MutationObserver(sync).observe(root,{childList:true,subtree:true});window.addEventListener('hashchange',sync);
  if(currentRoute().startsWith('studio-art-')&&typeof render==='function')render(false);
  sync();
  window.dispatchEvent(new Event('foxie:studio-public-ready'));
  window.dispatchEvent(new Event('foxie:studio-ready'));
 })().catch(()=>{}).finally(()=>{healthRequest=null;});
 return healthRequest;
}
void checkServer();
})();

