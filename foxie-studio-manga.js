(()=>{
'use strict';
const app=document.querySelector('#app');
if(location.origin!=='https://miafan.ru'||!app)return;
const api=()=>window.foxieAccount;
const active=()=>location.hash==='#admin'&&api()?.isAdmin()===true&&window.foxieMangaFeatures?.studio===true;
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const type=/^image\/(?:png|jpeg|webp)$/;
const integer=(n,min,max=2147483647)=>Number.isInteger(n)&&n>=min&&n<=max;
const doc=document.createElement('dialog');
doc.id='foxie-studio-manga';doc.className='foxie-publisher foxie-manga-editor';doc.setAttribute('aria-labelledby','foxie-manga-editor-title');
doc.innerHTML=`
 <div class="foxie-publisher-heading"><div><h2 id="foxie-manga-editor-title">Опубликовать главу</h2><p class="manga-step-counter" data-step-counter>Шаг 1 из 3 · Страницы</p></div><button class="btn outline" type="button" data-close aria-label="Закрыть редактор манги">×</button></div>
 <div class="foxie-publisher-body" tabindex="0" role="region" aria-label="Поля главы">
 <section class="manga-flow-step" data-wizard-panel="1" aria-labelledby="manga-step-1">
 <h3 id="manga-step-1" tabindex="-1">Добавь страницы главы</h3>
 <label class="manga-files"><b>Добавить файлы</b><input data-files type="file" accept="image/png,image/jpeg,image/webp" multiple aria-describedby="manga-file-hint"></label>
 <label class="manga-files manga-cover-field"><b>Обложка для Ленты (необязательно)</b><input data-cover-file type="file" accept="image/png,image/jpeg,image/webp" aria-describedby="manga-cover-hint"></label><p id="manga-cover-hint">Отдельное публичное изображение, не страница главы. До 3 МиБ, до 2560 пикселей по каждой стороне.</p><div data-cover-preview hidden><img alt="Предпросмотр обложки"><button type="button" class="btn outline" data-clear-cover>Убрать выбранный файл</button></div>
 <p id="manga-file-hint">PNG, JPEG или WebP до 8 МиБ. До 200 страниц. Загружаются на сервер только при сохранении или публикации.</p>
 <p class="manga-queue" data-queue>Страницы не выбраны</p>
 <p id="manga-free-hint" class="manga-free-hint" hidden>Отметь последнюю страницу бесплатного начала: предыдущие отметятся тоже. Следующие страницы откроются по тарифу, выбранному на шаге 2.</p>
 <p data-free-overview class="manga-free-overview" aria-live="polite" hidden></p>
 <ol data-pages aria-label="Порядок страниц"></ol>
 <section data-preview-panel hidden aria-label="Предпросмотр главы"><h3 data-preview-caption></h3><img alt=""><p><button class="btn outline" type="button" data-prev>Предыдущая</button> <button class="btn outline" type="button" data-next>Следующая</button> <button class="btn outline" type="button" data-end-preview>Закрыть предпросмотр</button></p></section>
 </section>
 <section class="manga-flow-step" data-wizard-panel="2" aria-labelledby="manga-step-2" hidden>
 <h3 id="manga-step-2" tabindex="-1">Куда выпустить главу</h3>
<button class="btn outline" type="button" data-refresh-catalog>Обновить список</button>
 <div class="foxie-manga-options">
  <label>Серия <select data-series></select></label><label>Том <select data-volume></select></label><label>Глава <select data-chapter></select></label>
 </div>
 <details data-catalog><summary>Добавить серию или том</summary><div class="foxie-manga-options">
 <form data-new-series><label>Название серии <input name="title" maxlength="120" required></label><label>Адрес серии (необязательно) <input name="slug" maxlength="64" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" autocapitalize="off"></label><button class="btn outline">Создать серию</button></form>
 <form data-new-volume><label>Название тома <input name="title" maxlength="120" required></label><label>Номер тома <input name="number" type="number" min="1" max="999" step="1" required></label><button class="btn outline">Создать том</button></form></div></details>
 <form data-fields>
 <div class="foxie-manga-options"><label>Номер главы <input name="number" type="number" min="1" max="9999" value="1" step="1" required></label><label>Название главы <input name="title" maxlength="120" required></label>
 <label>Доступ <select name="tier"><option value="0">Всем бесплатно</option><option value="1">FOXIE CLUB · Basic и выше</option><option value="2">FOXIE CLUB · Premium и выше</option><option value="3">FOXIE CLUB · VIP</option></select></label>
 <label data-fragment hidden>Бесплатных страниц с начала <input name="freePages" type="number" min="0" max="199" step="1" value="0" aria-describedby="manga-fragment-hint" required></label></div>
 <p data-fragment-note id="manga-fragment-hint" class="manga-free-hint" hidden>Это первые страницы по порядку. Можно изменить границу здесь или галочками на шаге «Страницы». 0 — вся глава по подписке.</p>
 </form>
 </section>
 <section class="manga-flow-step" data-wizard-panel="3" aria-labelledby="manga-step-3" hidden>
 <h3 id="manga-step-3" tabindex="-1">Проверь перед публикацией</h3>
 <dl class="manga-review"><dt>Серия и том</dt><dd data-review-series></dd><dt>Глава</dt><dd data-review-title></dd>
 <dt>Обложка</dt><dd data-review-cover></dd><dt>Страницы</dt><dd data-review-pages></dd><dt>Доступ</dt><dd data-review-access></dd></dl>
 <p class="manga-review-note">После подтверждения сервер сохранит файлы. Глава появится в «Манге», на Главной и в Ленте.</p>
 </section></div>
 <div class="manga-submit">
 <div class="manga-submit-status"><p role="status" aria-live="polite" aria-atomic="true"></p><p data-next-hint></p><progress data-progress aria-label="Прогресс отправки страниц" hidden></progress></div>
 <div class="foxie-publisher-actions" data-actions>
 <button class="btn outline" type="button" data-edit>Открыть существующую главу</button>
 <button class="btn outline" type="button" data-back hidden>Назад</button>
 <button class="btn outline" type="button" data-preview>Предпросмотр</button>
 <button class="btn manga-primary" type="button" data-advance>Далее: данные главы</button>
 <button class="btn outline" type="button" data-save hidden>Сохранить без публикации</button>
 <button class="btn manga-primary" type="button" data-publish hidden>Опубликовать главу</button>
 <button class="btn" type="button" data-retry hidden>Повторить отправку</button>
 <button class="btn outline" type="button" data-abandon hidden>Прервать повтор</button>
 </div></div>`;
document.body.append(doc);
const $=q=>doc.querySelector(q), F=$('[data-fields]'), E=F.elements, series=$('[data-series]'), volume=$('[data-volume]'), chapter=$('[data-chapter]'), status=$('[role=status]'), files=$('[data-files]'), pages=$('[data-pages]'), preview=$('[data-preview-panel]'), previewImg=preview.querySelector('img');
let life=0,busy=false,catalogRun=0,catalogLoading=false,pending,selected=null,rows=[],opener,previewUrl,previewIndex=0,lastSeries='',lastVolume='',lastChapter='',step=1;
const meter=$('[data-progress]');
let cover=null;
const coverField=$('[data-cover-file]'),coverBox=$('[data-cover-preview]'),coverImg=coverBox.querySelector('img');
function clearCover(){if(cover)URL.revokeObjectURL(cover.url);cover=null;coverField.value='';coverBox.hidden=true;coverImg.removeAttribute('src');}
function say(message,tone='idle',total=0,uploaded){
 text(status,message);doc.dataset.mangaState=tone;
 meter.hidden=tone!=='busy';
 if(tone!=='idle')$('[data-next-hint]').hidden=true;
 if(total>0&&Number.isFinite(uploaded)){meter.max=total;meter.value=Math.min(total,Math.max(0,uploaded));}
 else meter.removeAttribute('value');
}
const queue=()=>rows.map(r=>r.id);
const revision=()=>selected?.revision;
const text=(el,v)=>{el.textContent=String(v??'');};
const feedback={'INVALID_MANGA_COVER':'Обложка не прошла проверку. Выбери другое изображение до 3 МиБ и до 2560 пикселей.','COVER_CHANGED':'Обложку уже изменили в другом окне. Открой свежую версию главы.','COVER_LIMIT':'Достигнут лимит файлов обложек для этой главы.','DRAFT_CHANGED':'Главу изменили в другом окне. Открой свежую версию перед сохранением.','CHAPTER_NUMBER_TAKEN':'В томе уже есть глава с таким номером.','SERIES_SLUG_TAKEN':'Этот адрес серии уже занят.','VOLUME_NUMBER_TAKEN':'У серии уже есть том с таким номером.','RELEASE_CHANGED':'На сервере уже вышла другая версия. Открой главу заново.','RELEASE_UNCHANGED':'Текущая версия главы уже опубликована.','MANGA_UPLOAD_LIMIT':'Достигнут серверный предел файлов главы.','INVALID_MANGA_UPLOAD':'Сервер отклонил изображение. Проверь формат, размер файла и разрешение.','INVALID_FREE_FRAGMENT':'Для закрытой главы оставь хотя бы одну страницу только для участников.','KEY_REUSED':'Ключ запроса уже связан с другой операцией. Открой главу заново.'};
const json=(body,key)=>({method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)});
const req=async(path,opt,binary=false)=>{
 const response=await api().studioRequest('/api/v1/studio/manga'+path,opt);
 if(!response.ok){const error=await response.json().catch(()=>({}));throw Object.assign(new Error('Studio request failed'),{code:error?.code,status:response.status});}
 if(binary){
  if(!type.test(response.headers.get('content-type')||''))throw Error('Invalid page image');
  const img=await response.blob();if(!img.size||img.size>8388608)throw Error('Invalid page image');return img;
 }
 return response.json();
};
const alive=t=>t===life&&doc.open&&active();
const check=t=>{if(!alive(t))throw Error('Editor closed');};
const freePageLimit=count=>Math.max(0,Math.min(199,count-1));
const clampFreePages=(value,count)=>integer(value,0)?Math.min(value,freePageLimit(count)):0;
const afterRemovedPage=(free,index,count)=>clampFreePages(free-(index<free?1:0),count);
function freeSummary(count,free,tier){
 if(!tier)return 'Вся глава бесплатно';
 if(!free)return 'Вся глава · '+tier;
 return 'Первые '+free+' из '+count+' бесплатно · с № '+(free+1)+' — '+tier;
}
function updateFreeControls(hold){
 const limit=freePageLimit(rows.length),marked=clampFreePages(+E.freePages.value,rows.length);
 E.freePages.max=String(limit);
 const overview=$('[data-free-overview]');
 overview.hidden=$('#manga-free-hint').hidden=!rows.length;
 text(overview,rows.length<2?'Чтобы оставить бесплатное начало и платное продолжение, нужны хотя бы две страницы.':
  marked?'Бесплатное начало: стр. 1–'+marked+' · по подписке с № '+(marked+1):
  'Бесплатные страницы не отмечены. Без тарифа вся глава будет бесплатной.');
 $('[data-fragment-note]').hidden=!+E.tier.value;
 for(const [i,row] of [...pages.children].entries()){
  const box=row.querySelector('[data-free-page]');
  box.checked=i<marked;
  box.disabled=hold||i>=limit;
  row.classList.toggle('manga-first-club-page',i===marked&&marked>0);
 }
}
const snapshot=()=>({title:E.title.value.trim(),minimumTier:+E.tier.value,freePages:+E.tier.value?+E.freePages.value:0});
const signature=()=>JSON.stringify([snapshot(),queue()]);
const changed=()=>!!cover||(selected?selected.signature!==signature():!!(E.title.value.trim()||rows.length));
const optionLabel=el=>el.selectedOptions[0]?.textContent?.trim()||'';
function updateReview(){
 text($('[data-review-series]'),optionLabel(series)+' / '+optionLabel(volume));
 text($('[data-review-title]'),'№ '+E.number.value+' · '+E.title.value.trim());
 text($('[data-review-cover]'),cover?.file.name||(selected?.coverId?'Текущая обложка':'Без обложки'));
 text($('[data-review-pages]'),rows.length+' стр.');
 text($('[data-review-access]'),freeSummary(rows.length,+E.freePages.value,+E.tier.value?optionLabel(E.tier):''));
}
function setStep(next,focus=true){
 step=next;
 for(const panel of doc.querySelectorAll('[data-wizard-panel]'))panel.hidden=+panel.dataset.wizardPanel!==step;
 text($('[data-step-counter]'),'Шаг '+step+' из 3 · '+['Страницы','Данные главы','Проверка'][step-1]);
 if(step===3)updateReview();
 $('.foxie-publisher-body').scrollTop=0;
 controls();
 if(focus)$('#manga-step-'+step).focus();
}
function controls(){
 const hold=busy||!!pending, done=!!selected?.release&&!changed();
 for(const el of doc.querySelectorAll('input,select,button'))el.disabled=hold;
 E.number.disabled=hold||!!selected;
 E.freePages.disabled=hold||!+E.tier.value;
 $('[data-fragment]').hidden=!+E.tier.value;
 $('[data-save]').hidden=$('[data-publish]').hidden=step!==3||!!pending&&!busy;
 $('[data-save]').disabled=hold||!volume.value||!!cover;
 $('[data-publish]').disabled=hold||done||!volume.value||!rows.length||!E.title.value.trim();
 text($('[data-publish]'),busy&&pending?'Отправка…':done?'Уже опубликовано':'Опубликовать главу');
 $('[data-advance]').hidden=step===3||!!pending;
 $('[data-advance]').disabled=hold||catalogLoading||(step===1?!rows.length:!volume.value||!E.title.value.trim()||!rows.length);
 text($('[data-advance]'),step===1?'Далее: данные главы':'Далее: проверка');
 $('[data-back]').hidden=step===1||!!pending;
 $('[data-edit]').hidden=step!==1||!!pending||!!rows.length;
 $('[data-edit]').disabled=hold||catalogLoading;
 const hint=$('[data-next-hint]');
 hint.hidden=hold||doc.dataset.mangaState==='success'||doc.dataset.mangaState==='error';
 text(hint,step===1?(rows.length?'Проверь порядок страниц.':'Выбери файлы. Они пока не отправляются на сервер.'):
  step===2?(!series.value?'Выбери или создай серию.':!volume.value?'Выбери или создай том.':!E.title.value.trim()?'Введи название главы.':!rows.length?'Вернись на первый шаг и добавь страницы.':'Проверь номер главы и доступ.'):
  done?'Эта версия уже опубликована.':'Нажми «Опубликовать главу», чтобы начать отправку.');
 text($('[data-queue]'),rows.length?'Страниц в главе: '+rows.length+' · Можно изменить порядок':'Страницы не выбраны');
 $('[data-preview]').hidden=step!==1||!rows.length||!!pending;
 $('[data-new-volume] button').disabled=hold||!series.value;
 $('[data-refresh-catalog]').disabled=hold||!!selected;
 $('[data-prev]').disabled=hold||previewIndex===0;
 $('[data-next]').disabled=hold||previewIndex>=rows.length-1;
 $('[data-retry]').disabled=$('[data-abandon]').disabled=busy;
 $('[data-retry]').hidden=$('[data-abandon]').hidden=!pending;
 updateFreeControls(hold);
 for(const [i,row] of [...pages.children].entries()){
  row.querySelector('[data-up]').disabled=hold||i===0;
  row.querySelector('[data-down]').disabled=hold||i===rows.length-1;
 }
}
function stopPreview(){
 if(previewUrl)URL.revokeObjectURL(previewUrl);
 previewUrl=null;previewImg.removeAttribute('src');preview.hidden=true;
}
function clearRows(){stopPreview();for(const r of rows)if(r.url)URL.revokeObjectURL(r.url);rows=[];renderRows();}
function renderRows(){
 pages.replaceChildren();
 for(const [i,r] of rows.entries()){
  const li=document.createElement('li'),label=document.createElement('span');
  text(label,r.name?'Стр. '+(i+1)+' · '+r.name:'Страница '+(i+1));li.append(label);
  const choice=document.createElement('label'), box=document.createElement('input'), caption=document.createElement('span');
  choice.className='manga-free-page';box.type='checkbox';box.dataset.freePage='1';
  box.setAttribute('aria-label','Бесплатная страница '+(i+1));
  box.setAttribute('aria-describedby','manga-free-hint');
  text(caption,'Бесплатно');choice.append(box,caption);
  box.addEventListener('change',()=>{
   if(box.disabled)return;
   E.freePages.value=String(clampFreePages(box.checked?i+1:i,rows.length));
   if(!preview.hidden)updatePreviewCaption();
   controls();
  });
  if(r.url){const img=document.createElement('img');img.src=r.url;img.alt='';img.loading='lazy';li.prepend(img);}
  for(const [k,title,glyph] of [['up','Выше','↑'],['down','Ниже','↓'],['remove','Убрать','×']]){
   const b=document.createElement('button');b.type='button';b.className='btn outline';b.dataset[k]='1';b.textContent=glyph;b.setAttribute('aria-label',title+': страница '+(i+1));li.append(b);
   b.addEventListener('click',()=>{if(b.disabled)return;
    const free=clampFreePages(+E.freePages.value,rows.length),j=i+(k==='up'?-1:1);
    if(k!=='remove'&&(i<free)!==(j<free)&&!window.confirm('Страница перейдёт через границу доступа: одна из платных страниц станет бесплатной. Переместить?'))return;
    stopPreview();
    if(k==='remove'){
     if(r.url)URL.revokeObjectURL(r.url);rows.splice(i,1);
     E.freePages.value=String(afterRemovedPage(free,i,rows.length));
    }else [rows[i],rows[j]]=[rows[j],rows[i]];
    renderRows();const next=pages.children[Math.min(rows.length-1,k==='up'?i-1:k==='down'?i+1:i)]?.querySelector('[data-'+k+']');if(next&&!next.disabled)next.focus();else files.focus();
   });
  }
  li.append(choice);pages.append(li);
 }
 controls();
}
function preserveDraft(job){
 const draft=job?.memo.get('draft')?.value, order=job?.memo.get('order')?.value;
 if(!UUID.test(draft?.id)||!integer(draft.revision,1))return;
 selected={...draft,revision:integer(order?.revision,1)?order.revision:draft.revision,release:selected?.release??0,coverId:selected?.coverId??null,signature:''};
 for(const row of rows)if(job.memo.has('page:'+row.id))row.uploaded=true;
}
async function task(run){
 if(busy||!active()||!doc.open)return;
 busy=true;controls();const t=life;
 try{await run(t);}catch(e){if(alive(t)){if(e.status>=400&&e.status<500&&e.status!==408&&e.status!==429){preserveDraft(pending);pending=null;}
  say(feedback[e.code]||(pending?'Сервер не подтвердил операцию. Нажми «Повторить отправку»: данные не задублируются.':'Не удалось выполнить операцию на сервере.'),'error');}}
 finally{if(alive(t)){busy=false;controls();}}
}
function updateOption(s,label,rows,key){
 s.replaceChildren(new Option(label,''));
 for(const item of rows){if(UUID.test(item?.id)&&typeof item.title==='string')s.add(new Option((item.number?'№ '+item.number+' · ':'')+item.title,item.id));}
 s.value=key||'';if(s.selectedIndex<0)s.selectedIndex=0;
}
async function browse(t,kind,id){
 let after='', result=[];
 for(let i=0;i<20;i++){
  const path=kind==='series'?'/series':kind==='volumes'?'/series/'+id+'/volumes':'/volumes/'+id+'/chapters';
  const page=await req(path+(after?'?after='+encodeURIComponent(after):''));
  check(t);
  if(!Array.isArray(page?.items)||page.items.length>50)throw Error('Invalid catalog response');
  result.push(...page.items);
  if(!page.nextCursor)return result;
  if(page.nextCursor===after||!(kind==='chapters'?/^[1-9][0-9]{0,3}$/.test(page.nextCursor):UUID.test(page.nextCursor)))throw Error('Invalid catalog cursor');
  after=page.nextCursor;
 }
 throw Error('Catalog pagination limit');
}
function adopt(record){
 clearCover();clearRows();F.reset();selected=null;
 if(record){
  if(!UUID.test(record.id)||record.volumeId!==volume.value||!integer(record.number,1,9999)||!integer(record.revision,1)||!integer(record.release,0)||!integer(record.minimumTier,0,3)||!integer(record.freePages,0,199)||typeof record.title!=='string'||!Array.isArray(record.pages)||record.pages.length>200||new Set(record.pages.map(x=>x?.pageId)).size!==record.pages.length||record.pages.some(x=>!UUID.test(x?.pageId)))throw Error('Invalid chapter response');
  selected={...record,signature:''};E.title.value=record.title;E.number.value=record.number;E.tier.value=record.minimumTier;E.freePages.value=record.freePages;
  rows=record.pages.map(r=>({id:r.pageId,uploaded:true}));selected.signature=signature();renderRows();
 }
 controls();
}
async function loadSeries(t,preferred){updateOption(series,'Выбери серию',await browse(t,'series'),preferred);lastSeries=series.value;await loadVolumes(t,'');}
async function loadVolumes(t,preferred){updateOption(volume,'Выбери том',series.value?await browse(t,'volumes',series.value):[],preferred);lastVolume=volume.value;await loadChapters(t,'');if(step===2&&series.value&&volume.options.length===1)$('[data-catalog]').open=true;}
async function loadChapters(t,preferred){updateOption(chapter,'Новая глава',volume.value?await browse(t,'chapters',volume.value):[],preferred);lastChapter=chapter.value;}
function clearExistingChapter(){if(selected)adopt(null);}
function allowDiscard(){return !changed()||window.confirm('Продолжить без несохранённых изменений?');}
for(const [el,revert,go] of [[series,()=>lastSeries,async t=>{lastSeries=series.value;clearExistingChapter();await loadVolumes(t,'');}],[volume,()=>lastVolume,async t=>{lastVolume=volume.value;clearExistingChapter();await loadChapters(t,'');}],[chapter,()=>lastChapter,async t=>{const id=chapter.value;const item=id?await req('/chapters/'+id):null;check(t);if(item&&item.id!==id)throw Error('Wrong chapter');adopt(item);lastChapter=id;say(item?.release?'Опубликована версия '+item.release+'. Изменения не попадут на сайт до повторной публикации.':'Редактирование главы.');}]]){
 el.addEventListener('change',()=>{if((el===chapter||selected)&&!allowDiscard()){el.value=revert();return;}void task(go);});
}
function perform(work){
 if(!pending)pending={work,memo:new Map()};
 void task(async t=>{const job=pending;say('Связываюсь с сервером…','busy');await job.work(t,job.memo);check(t);pending=null;});
}
$('[data-retry]').onclick=()=>perform();
$('[data-abandon]').onclick=()=>{
 if(!pending||busy||!window.confirm('Прервать повтор? Сервер мог уже сохранить запрос. Перед новым выпуском проверь главу.'))return;
 preserveDraft(pending);pending=null;controls();say('Повтор остановлен. Проверь, не успела ли глава опубликоваться.','error');
};
async function write(t,memo,id,path,body){
 if(!memo.has(id))memo.set(id,{key:crypto.randomUUID(),path,body});
 const op=memo.get(id);
 if(!Object.hasOwn(op,'value'))op.value=await req(op.path,json(op.body,op.key));check(t);return op.value;
}
for(const [sel,kind] of [['[data-new-series]','series'],['[data-new-volume]','volume']]){
 const form=$(sel);
 form.onsubmit=e=>{
  e.preventDefault();if(!form.reportValidity()||(selected&&!allowDiscard()))return;
  const title=form.elements.title.value.trim();if(!title)return;
  const body=kind==='series'?{title,slug:form.elements.slug.value.trim()||('series-'+crypto.randomUUID().slice(0,8))}:{seriesId:series.value,title,number:+form.elements.number.value};
  perform(async(t,memo)=>{
   const saved=await write(t,memo,'create','/'+(kind==='series'?'series':'volumes'),body);
   if(!UUID.test(saved?.id))throw Error('Invalid catalog receipt');
   clearExistingChapter();
   if(kind==='series')await loadSeries(t,saved.id);else await loadVolumes(t,saved.id);
   form.reset();say(kind==='series'?'Серия создана. Теперь добавь том.':'Том создан. Добавь главу.');
  });
 };
}
files.onchange=()=>{
 const chosen=Array.from(files.files);files.value='';
 let rejected=0;
 for(const file of chosen){
  if(rows.length>=200||!type.test(file.type)||file.size<12||file.size>8388608){rejected++;continue;}
  rows.push({id:crypto.randomUUID(),file,name:file.name,url:URL.createObjectURL(file),uploaded:false});
 }
 stopPreview();renderRows();say(rejected?'Не добавлено: '+rejected+' (формат, размер или лимит).':'Файлы выбраны. Проверь порядок перед публикацией.',rejected?'error':'idle');
};
coverField.onchange=()=>{
 const file=coverField.files[0];coverField.value='';if(!file)return;
 if(!type.test(file.type)||file.size<12||file.size>3145728){say('Обложка: выбери PNG, JPEG или WebP до 3 МиБ.','error');return;}
 clearCover();const next={id:crypto.randomUUID(),file,url:URL.createObjectURL(file)};cover=next;
 coverImg.onload=()=>{if(cover===next&&(coverImg.naturalWidth>2560||coverImg.naturalHeight>2560)){clearCover();say('Обложка: не больше 2560 пикселей по любой стороне.','error');controls();}};
 coverImg.onerror=()=>{if(cover===next){clearCover();say('Не удалось открыть выбранное изображение обложки.','error');controls();}};
 coverImg.src=next.url;coverBox.hidden=false;say('Обложка выбрана. Она станет публичной вместе с главой.');controls();
};
$('[data-clear-cover]').onclick=()=>{clearCover();say('Новый файл обложки снят.');controls();};
function valid(publish){
 if(!volume.value||!F.reportValidity()||!snapshot().title){say('Выбери том и укажи название и номер главы.','error');return false;}
 if(publish&&(!rows.length||(+E.tier.value&&+E.freePages.value>=rows.length))){say('Добавь страницы. Для закрытой главы оставь хотя бы одну страницу только для участников.','error');return false;}
 return true;
}
async function store(t,memo,record,fields,volumeId,number,items){
 const saved=await write(t,memo,'draft',record?'/chapters/'+record.id:'/chapters',
  record?{...fields,expectedRevision:record.revision}:{...fields,volumeId,number});
 if(!UUID.test(saved?.id)||saved.volumeId!==volumeId||record&&saved.id!==record.id||!integer(saved.revision,1))throw Error('Invalid draft receipt');
 for(const [i,row] of items.entries()){
  if(row.uploaded||memo.has('page:'+row.id))continue;
  say('Загружаю страницу '+(i+1)+' из '+items.length+'…','busy',items.length,i);
  const result=await req('/chapters/'+saved.id+'/pages/'+row.id+'/upload',{
   method:'POST',headers:{'Content-Type':row.file.type,'X-FOXIE-Draft-Revision':String(saved.revision)},body:row.file,
   onUploadProgress:(loaded,total)=>{if(!alive(t)||total<=0)return;const ratio=Math.max(0,Math.min(1,loaded/total));meter.value=i+Math.min(.99,ratio);text(status,ratio===1?'Страница '+(i+1)+' из '+items.length+' отправлена. Сервер проверяет файл…':'Загружаю страницу '+(i+1)+' из '+items.length+' · '+Math.floor(100*ratio)+'%');}
  });check(t);
  if(result?.pageId!==row.id||result.known!==true)throw Error('Invalid upload receipt');
  memo.set('page:'+row.id,true);
 }
 say('Страницы приняты. Сохраняю порядок…','busy');
 const ordered=await write(t,memo,'order','/chapters/'+saved.id+'/order',{expectedRevision:saved.revision,pageIds:items.map(x=>x.id)});
 if(ordered?.id!==saved.id||!integer(ordered.revision,1)||JSON.stringify(ordered.pageIds)!==JSON.stringify(items.map(x=>x.id)))throw Error('Invalid order receipt');
 return {id:saved.id,revision:ordered.revision};
}
function submit(publish){
 if(!valid(publish))return;
 const initial=selected, nextCover=publish?cover:null, fields=snapshot(), volumeId=volume.value, number=+E.number.value, items=rows.slice();
 perform(async(t,memo)=>{
  const result=await store(t,memo,initial,fields,volumeId,number,items);
  let live;
  if(publish){
   if(nextCover&&!memo.has('cover')){
    say('Загружаю обложку…','busy');
    const saved=await req('/chapters/'+result.id+'/covers/'+nextCover.id+'/upload',{
     method:'POST',headers:{'Content-Type':nextCover.file.type,'X-FOXIE-Draft-Revision':String(result.revision)},body:nextCover.file,
     onUploadProgress:(loaded,total)=>{if(alive(t)&&total>0)text(status,loaded>=total?'Сервер проверяет обложку…':'Загружаю обложку · '+Math.floor(100*loaded/total)+'%');}
    });check(t);if(saved?.coverId!==nextCover.id)throw Error('Invalid cover receipt');memo.set('cover',true);
   }
   say('Публикую главу. Жду подтверждения сервера…','busy');
   live=await write(t,memo,'release','/chapters/'+result.id+'/release',{expectedDraftRevision:result.revision,expectedRelease:initial?.release??0,
    ...nextCover?{coverId:nextCover.id,previousCoverId:initial?.coverId??null}:{}});
   if(live?.chapterId!==result.id||!UUID.test(live.feedId)||!integer(live.release,(initial?.release??0)+(nextCover&&initial?.release?0:1))||
     nextCover&&live.coverId!==nextCover.id)throw Error('Invalid release receipt');
   if(!memo.has('notified')){
    memo.set('notified',true);
    window.dispatchEvent(new CustomEvent('foxie:manga-public-change',{detail:{chapterId:live.chapterId,feedId:live.feedId}}));
    window.dispatchEvent(new Event('foxie:studio-public-change'));
   }
  }
  const done=publish?'✓ Глава опубликована.':'Глава сохранена без публикации.';
  if(step===3)updateReview();
  say(done,'success');
  try{
   const fresh=await req('/chapters/'+result.id);check(t);
   if(fresh?.id!==result.id)throw Error('Invalid response');
   adopt(fresh);await loadChapters(t,result.id);if(step===3)updateReview();say(done,'success');
  }catch(e){if(!alive(t))return; selected={id:result.id,revision:result.revision,release:live?.release??initial?.release??0,signature:signature()};for(const row of rows)row.uploaded=true;
   say(done+' Не удалось обновить список. Переоткрой редактор, чтобы сверить версию.','success');}
 });
}
$('[data-save]').onclick=()=>submit(false);
$('[data-publish]').onclick=()=>{if(step===3)submit(true);};
$('[data-advance]').onclick=()=>{
 if(step===1&&!rows.length)return;
 if(step===2&&!valid(true))return;
 say('');if(step===1)stopPreview();setStep(step+1);
 if(step===2&&(!series.value&&series.options.length===1||series.value&&volume.options.length===1))$('[data-catalog]').open=true;
};
$('[data-back]').onclick=()=>{say('');setStep(step-1);};
$('[data-refresh-catalog]').onclick=()=>void task(async t=>{const keep=series.value, keepVol=volume.value;say('Обновляю список…','busy');updateOption(series,'Выбери серию',await browse(t,'series'),keep);lastSeries=series.value;await loadVolumes(t,keepVol);say('');});
$('[data-edit]').onclick=()=>{say('Выбери серию, том и главу из списка.');setStep(2);};
function updatePreviewCaption(){
 text($('[data-preview-caption]'),'Предпросмотр · '+(previewIndex+1)+' / '+rows.length+
  (+E.tier.value?(previewIndex<+E.freePages.value?' · Бесплатно':' · По подписке'):''));
}
async function show(t,i){
 const row=rows[i];if(!row)return;
 stopPreview();previewIndex=i;
 if(row.url)previewImg.src=row.url;
 else{
  const blob=await req('/chapters/'+selected.id+'/pages/'+row.id+'/preview?revision='+revision(),undefined,true);check(t);
  previewUrl=URL.createObjectURL(blob);previewImg.src=previewUrl;
 }
 previewImg.alt='Страница '+(i+1);
 updatePreviewCaption();
 preview.hidden=false;preview.focus();
}
$('[data-preview]').onclick=()=>void task(t=>show(t,0));
$('[data-prev]').onclick=()=>void task(t=>show(t,previewIndex-1));
$('[data-next]').onclick=()=>void task(t=>show(t,previewIndex+1));
$('[data-end-preview]').onclick=()=>{stopPreview();$('[data-preview]').focus();};
preview.tabIndex=-1;
E.title.addEventListener('input',controls);
E.freePages.addEventListener('input',controls);
E.freePages.addEventListener('change',()=>{
 if(!E.freePages.validity.badInput&&E.freePages.value!=='')E.freePages.value=String(clampFreePages(+E.freePages.value,rows.length));
 controls();
});
E.tier.onchange=()=>{stopPreview();controls();};
F.onsubmit=e=>e.preventDefault();
function mayClose(){return !busy&&!pending&&allowDiscard();}
$('[data-close]').onclick=()=>{if(mayClose())doc.close();};
doc.addEventListener('cancel',e=>{if(!mayClose())e.preventDefault();});
doc.addEventListener('close',()=>{life++;pending=null;busy=false;adopt(null);if(opener?.isConnected)opener.focus();});
function mount(){
 const old=app.querySelector('[data-studio-module="manga"]'), nav=app.querySelector('.foxie-studio-entries');
 if(!active()){old?.remove();if(doc.open){life++;doc.close();}return;}
 if(!nav||old)return;
 const b=document.createElement('button');b.type='button';b.dataset.studioModule='manga';b.setAttribute('aria-haspopup','dialog');
 b.innerHTML='<strong>Опубликовать главу</strong><small>Манга и Главная FOXIE</small>';nav.append(b);
 b.onclick=()=>{if(!active()||doc.open)return;opener=b;doc.showModal();setStep(1);say('');const t=life,run=++catalogRun;catalogLoading=true;controls();
  void loadSeries(t,'').catch(()=>{if(alive(t))say('Каталог не загрузился. Загруженные с устройства страницы не потеряны. Можно повторить.','error');})
   .finally(()=>{if(alive(t)&&run===catalogRun){catalogLoading=false;controls();}});};
}
new MutationObserver(mount).observe(app,{childList:true,subtree:true});
for(const event of ['hashchange','foxie:studio-ready','foxie:manga-features','foxie:feed-account-change'])window.addEventListener(event,mount);
mount();
})();
