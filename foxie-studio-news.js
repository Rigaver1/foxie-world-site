(()=>{
'use strict';
if(location.origin!=='https://miafan.ru')return;
const root=document.getElementById('app'), UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/, CURSOR=/^[A-Za-z0-9_-]{1,160}$/;
if(!root)return;
const api=()=>window.foxieAccount;
const pub=()=>window.foxieStudioPublic;
const eligible=()=>location.hash==='#admin'&&api()?.isAdmin()&&pub()?.newsActive?.();
const dialog=document.createElement('dialog');
dialog.id='foxie-studio-news';dialog.className='foxie-publisher';dialog.setAttribute('aria-labelledby','foxie-studio-news-title');
dialog.innerHTML='<div class="foxie-publisher-heading"><h2 id="foxie-studio-news-title">Публикации и новости</h2><button class="btn outline" type="button" data-close aria-label="Закрыть новости">×</button></div><div class="foxie-publisher-body">'+
 '<p role="status" aria-live="polite"></p><div class="foxie-news-layout"><section aria-label="Серверные черновики"><button class="btn outline" type="button" data-new>Новая новость</button><ul data-drafts></ul><button class="btn outline" data-more type="button" hidden>Ещё черновики</button></section>'+
 '<form id="foxie-news-form"><p data-info></p><label>Заголовок<input name="title" maxlength="120" required></label><label>Текст<textarea name="body" maxlength="2000" rows="6"></textarea></label>'+
 '<label>От кого<select name="byline"><option value="studio">FOXIE Studio</option>'+(window.FoxRoster?FoxRoster.rows.map(row=>'<option value="'+row.id+'"'+(row.visible?'':' hidden')+'>'+row.name+'</option>').join(''):'<option value="MIA">Мия</option><option value="EMI">Эми</option><option value="RIN">Рин</option><option value="AKANE">Акане</option><option value="YUNA">Юна</option><option value="AYAME">Аяме</option><option value="ALICE">Элис</option><option value="SI">Сион</option>')+'</select></label>'+
 '<label>Обложка из бесплатных артов<select name="cover"><option value="">Без обложки</option></select></label>'+
 '</form></div><section data-card hidden aria-label="Предпросмотр"><h3></h3><div data-byline></div><p></p><img alt="" hidden><button type="button" class="btn outline" data-preview-back>← Назад к редактированию</button></section>'+
 '<div data-confirm hidden><p></p><button class="btn" type="button" data-confirm-yes>Подтвердить</button> <button class="btn outline" type="button" data-confirm-no>Отмена</button></div></div>'+
 '<div class="foxie-publisher-actions foxie-news-actions"><button class="btn outline" type="submit" form="foxie-news-form" data-save>Сохранить черновик</button><button class="btn outline" type="button" data-preview>Предпросмотр</button><button class="btn" type="button" data-publish>Опубликовать в Ленте</button><button class="btn outline" type="button" data-archive hidden>Убрать из Ленты</button></div>';
document.body.append(dialog);
const $=q=>dialog.querySelector(q),form=dialog.querySelector('form'),fields=form.elements,status=$('[role=status]'),list=$('[data-drafts]');
const card=$('[data-card]'), confirmBox=$('[data-confirm]');
const labels={draft:'Черновик',published:'В Ленте',archived:'В архиве'};
const messages={DRAFT_CHANGED:'Этот черновик уже изменили. Скопируй свой текст и открой свежую версию.',NEWS_CHANGED:'Публикация изменилась. Открой её заново.',NEWS_ARCHIVED:'Новость уже в архиве.',NEWS_UNCHANGED:'Читатели уже видят эту редакцию.',INVALID_NEWS_COVER:'Этот арт больше нельзя использовать как обложку. Выбери бесплатный арт.',KEY_REUSED:'Запрос уже использован для другого изменения. Перепроверь запись.'};
let selection=null,busy=false,gen=0,opener=null,pending=null,cursor=null,coverRows=[],loaded=new Set();
const alive=t=>t===gen&&dialog.open&&eligible();
const text=(el,v)=>{el.textContent=String(v??'');};
const hasText=()=>!!fields.title.value.trim()&&!!fields.body.value.trim();
const dirty=()=>!!(fields.title.value!==(selection?.title??'')||fields.body.value!==(selection?.body??'')||
 fields.byline.value!==(selection?.byline??'studio')||fields.cover.value!==(selection?.coverArtId??''));
const savedText=()=>!!selection&&fields.title.value===selection.title&&fields.body.value===selection.body;
function report(err,fallback){text(status,messages[err?.code]||fallback);}
function controls(){
 const readOnly=selection?.state==='archived', blocked=busy||!!pending;
 form.querySelectorAll('input,textarea,select').forEach(el=>{el.disabled=blocked||readOnly;});
 for(const key of ['new','more','preview','close','confirm-no','confirm-yes'])$('[data-'+key+']').disabled=busy||(['new','more','preview','close'].includes(key)&&!!pending);
 list.querySelectorAll('button').forEach(b=>b.disabled=blocked);
 $('[data-save]').disabled=blocked||readOnly;
 $('[data-publish]').disabled=blocked||readOnly||!savedText()||!hasText();
 $('[data-archive]').disabled=blocked||selection?.state!=='published';
 $('[data-archive]').hidden=selection?.state!=='published';
 $('[data-more]').hidden=!cursor;
}
async function request(path,method='GET',body,key){
 const response=await api().studioRequest('/api/v1/studio/news-drafts'+path,
  {method,headers:body?{'Content-Type':'application/json','Idempotency-Key':key}:undefined,body:body?JSON.stringify(body):undefined});
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error('Studio rejected request'),{code:data?.code,status:response.status});
 return data;
}
function replaceCovers(value){
 fields.cover.replaceChildren(new Option('Без обложки',''));
 for(const item of coverRows)fields.cover.add(new Option(item.title,item.artId));
 if(value&&!coverRows.some(v=>v.artId===value))fields.cover.add(new Option('Текущая обложка',value));
 fields.cover.value=value||'';
}
function adopt(item){
 if(item&&(!UUID.test(item.draftId)||!Number.isSafeInteger(item.draftRevision)||item.draftRevision<1||
   !Number.isSafeInteger(item.revision)||item.revision<0||!Object.hasOwn(labels,item.state)))throw Error('Invalid Studio draft');
 selection=item;pending=null;confirmBox.hidden=true;card.hidden=true;form.reset();
 if(item){
  fields.title.value=item.title;fields.body.value=item.body;
  if([...fields.byline.options].some(o=>o.value===item.byline))fields.byline.value=item.byline;
 }
 replaceCovers(item?.coverArtId);
 text($('[data-info]'),item?(labels[item.state]+' · Изменения текста сначала сохрани в черновик.'):'Новая новость. Черновики не видны читателям.');
 controls();
}
async function browse(t, reset){
 const data=await request(reset?'':'?cursor='+cursor);
 if(!alive(t))return;
 if(!Array.isArray(data?.items))throw Error('Invalid list');
 if(reset){list.replaceChildren();loaded=new Set();}
 for(const item of data.items){
  if(!UUID.test(item?.draftId)||loaded.has(item.draftId)||!Object.hasOwn(labels,item.state))continue;
  loaded.add(item.draftId);
  const li=document.createElement('li'),b=document.createElement('button');
  b.type='button';b.className='btn outline';text(b,item.title+' · '+labels[item.state]);
  b.addEventListener('click',()=>{if(!busy&&!pending&&(!dirty()||window.confirm('Открыть другой черновик без сохранения изменений?')))void task(t2=>select(t2,item.draftId));});
  li.append(b);list.append(li);
 }
 cursor=typeof data.nextCursor==='string'&&CURSOR.test(data.nextCursor)&&(reset||data.nextCursor!==cursor)?data.nextCursor:null;
 controls();
}
async function select(t,id){
 const item=await request('/'+id);
 if(!alive(t))return;
 if(item.draftId!==id)throw Error('Invalid draft');
 adopt(item);text(status,'Черновик загружен.');fields.title.focus();
}
async function task(run, fallback='Не удалось связаться с сервером. Введённые данные сохранены в форме.'){
 if(busy||!dialog.open||!eligible())return;
 const t=gen;busy=true;controls();
 try{await run(t);}catch(err){if(alive(t))report(err,fallback);}
 finally{if(alive(t)){busy=false;controls();}}
}
function prepare(label, work){
 pending={key:crypto.randomUUID(),work};
 text(confirmBox.querySelector('p'),label);confirmBox.hidden=false;controls();
 $('[data-confirm-yes]').focus();
}
function perform(){
 if(!pending)return;
 void task(async t=>{
  const action=pending;
  try{await action.work(t,action.key);}
  catch(err){
   if(alive(t)&&[400,401,403,404,409,422].includes(err?.status)){pending=null;confirmBox.hidden=true;}
   throw err;
  }
 },'Ответ не получен. Нажми «Подтвердить» снова: повтор не создаст дубль.');
}
function preview(){
 if(!hasText()){text(status,'Чтобы посмотреть карточку, введи заголовок и текст.');return;}
 text(card.querySelector('h3'),fields.title.value);text(card.querySelector('p'),fields.body.value);
 text(card.querySelector('[data-byline]'),fields.byline.selectedOptions[0]?.textContent+' · Новость');
 const image=card.querySelector('img'),src=fields.cover.value?pub().previewURL(fields.cover.value):'';
 if(src){image.src=src;image.hidden=false;}else{image.removeAttribute('src');image.hidden=true;}
 card.hidden=false;card.querySelector('h3').setAttribute('tabindex','-1');card.querySelector('h3').focus();
}
form.addEventListener('input',controls);
form.addEventListener('submit',e=>{
 e.preventDefault();if(busy||pending||!form.reportValidity())return;
 const selected=selection, body={title:fields.title.value,body:fields.body.value};
 if(selected)body.expectedDraftRevision=selected.draftRevision;
 // Lock this snapshot until the server confirms, preserving its request key on unknown outcomes.
 prepare('Сохранить черновик? Он не появится у читателей.',async(t,key)=>{
  const keepByline=fields.byline.value,keepCover=fields.cover.value;
  const data=await request(selected?'/'+selected.draftId:'',selected?'PATCH':'POST',body,key);
  if(!alive(t))return;
  if(!UUID.test(data?.draftId)||(selected&&data.draftId!==selected.draftId))throw Error('Invalid save response');
  await select(t,data.draftId);if(!alive(t))return;
  fields.byline.value=keepByline;replaceCovers(keepCover);text(status,'Черновик сохранён. Новость не опубликована.');
  try{await browse(t,true);}catch{if(alive(t))text(status,'Черновик сохранён. Не удалось обновить список.');}
 });
});
function write(kind){
 if(!selection||busy||pending||kind==='publish'&&(!savedText()||!hasText()))return;
 const picked=selection, pubAction=kind==='publish';
 if(!pubAction&&dirty()&&!window.confirm('Убрать опубликованную новость из Ленты? Несохранённые изменения формы не будут записаны.'))return;
 const body={expectedPostRevision:picked.revision};
 if(pubAction)Object.assign(body,{expectedDraftRevision:picked.draftRevision,byline:fields.byline.value,coverArtId:fields.cover.value||null});
 prepare(pubAction?'Опубликовать в Ленте: '+picked.title+'?':'Убрать из Ленты: '+picked.title+'?',async(t,key)=>{
  const result=await request('/'+picked.draftId+'/'+kind,'POST',body,key);
  if(!alive(t))return;
  if(result?.state!==(pubAction?'published':'archived')||!UUID.test(result.feedId))throw Error('Invalid publication response');
  window.dispatchEvent(new Event('foxie:studio-public-change'));
  await select(t,picked.draftId);if(!alive(t))return;
  const fresh=selection?.revision===result.revision&&selection?.state===result.state;
  const message=fresh?(pubAction?'✓ Опубликовано в Ленте.':'Снято с публикации.'):'Запрос выполнен. Показана более новая редакция.';
  text(status,message);
  if(fresh&&pubAction)window.dispatchEvent(new CustomEvent('foxie:studio-published',{detail:{scope:dialog,kind:'news'}}));
  try{await browse(t,true);}catch{if(alive(t))text(status,message+' Не удалось обновить список.');}
 });
}
function backFromPreview(){if(card.hidden)return false;card.hidden=true;(busy||pending?fields.title:$('[data-preview]')).focus();return true;}
$('[data-preview-back]').addEventListener('click',backFromPreview);
$('[data-close]').addEventListener('click',()=>{if(backFromPreview())return;if(!busy&&!pending&&(!dirty()||window.confirm('Закрыть редактор без сохранения изменений?')))dialog.close();});
dialog.addEventListener('cancel',e=>{if(backFromPreview()||busy||pending||dirty()&&!window.confirm('Закрыть редактор без сохранения изменений?'))e.preventDefault();});
$('[data-new]').addEventListener('click',()=>{if(!busy&&!pending&&(!dirty()||window.confirm('Очистить форму без сохранения изменений?'))){adopt(null);fields.title.focus();}});
$('[data-more]').addEventListener('click',()=>{if(cursor)void task(t=>browse(t,false));});
$('[data-preview]').addEventListener('click',preview);
$('[data-publish]').addEventListener('click',()=>write('publish'));
$('[data-archive]').addEventListener('click',()=>write('archive'));
$('[data-confirm-yes]').addEventListener('click',perform);
$('[data-confirm-no]').addEventListener('click',()=>{if(busy)return;pending=null;confirmBox.hidden=true;text(status,'Проверь текущую редакцию, если предыдущая отправка осталась без ответа.');controls();});
dialog.addEventListener('close',()=>{gen++;busy=false;cursor=null;coverRows=[];loaded.clear();list.replaceChildren();adopt(null);if(opener?.isConnected)opener.focus();});
function open(button,id=null){
 if(dialog.open||!eligible()||(id!==null&&!UUID.test(id)))return false;
 opener=button;adopt(null);text(status,'Загружаю черновики…');dialog.showModal();
 void task(async t=>{
  await browse(t,true);
  if(!alive(t))return;
  if(id)await select(t,id);else text(status,'Выбери черновик или создай новость.');
  try{const response=await pub().list('gallery',null);
   if(alive(t)){coverRows=response.items.filter(x=>UUID.test(x.artId)&&typeof x.title==='string'&&(!x.access||x.access==='free'));replaceCovers(fields.cover.value);}
  }catch{if(alive(t))text(status,'Обложки не загрузились. Текстовую новость можно подготовить без обложки.');}
 });
 return true;
}
Object.defineProperty(window,'foxieStudioNewsContent',{value:open,writable:false});
function mount(){
 const host=document.getElementById('foxie-account-studio-note');
 const button=host?.querySelector('[data-studio-news-entry]');
 const allowed=eligible(), notes=host?.querySelector('[data-studio-text-notes]'), tile=root.querySelector('[data-news-coming]');
 if(notes)notes.hidden=!!allowed;
 if(tile)tile.hidden=!!allowed;
 if(!allowed){button?.remove();if(dialog.open)dialog.close();return;}
 if(!host||button)return;
 const b=document.createElement('button');
 b.type='button';b.className='btn outline';b.dataset.studioNewsEntry='1';text(b,'Публикации и новости');
 b.addEventListener('click',()=>open(b));host.append(b);
}
new MutationObserver(mount).observe(root,{childList:true,subtree:true});
window.addEventListener('hashchange',mount);
window.addEventListener('foxie:studio-ready',mount);
mount();
})();
