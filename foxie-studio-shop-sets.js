/* Private studio: creating art and manga sets, not checking out. */
(function(factory){
  'use strict';
  const model=factory();
  if(typeof module==='object'&&module.exports){module.exports=model;return;}
  if(location.origin!=='https://miafan.ru')return;
  const root=document.getElementById('app');
  if(!root||document.getElementById('foxie-shop-sets'))return;
  const account=()=>window.foxieAccount;
  const pilot=()=>window.foxieShopStudioFeatures;
  const canPublish=()=>pilot()?pilot().publish:window.foxieStudioPublic?.shopSetsActive?.()===true;
  const active=()=> location.hash==='#admin' && (pilot()?.studio===true||canPublish()) && account()?.isAdmin()===true;
  const coversActive=()=>pilot()?.covers===true||window.foxieStudioPublic?.shopCoversActive?.()===true;
  const recovering=()=>location.hash==='#admin'&&account()?.isStudioRecovering?.()===true;
  const create=(tag,text,props={})=>{
    const el=document.createElement(tag);if(text!=null)el.textContent=text;Object.assign(el,props);return el;
  };
  const button=(label,action)=>{const b=create('button',label,{type:'button',className:'btn outline'});b.addEventListener('click',action);return b;};
  const modal=create('dialog',null,{id:'foxie-shop-sets',className:'foxie-publisher'});
  modal.setAttribute('aria-labelledby','foxie-set-title');
  modal.innerHTML=`
    <div class="foxie-publisher-heading"><h2 id="foxie-set-title">Редактор наборов</h2><button class="btn outline" type="button" data-close>Закрыть</button></div>
    <p data-pause role="status" hidden tabindex="-1">Перепроверяю права Studio. Правки сохранены в этой вкладке.</p>
    <div data-work>
      <div class="foxie-publisher-body"><p data-pilot hidden>Режим Studio: наборы сохраняются на сервере. Публичная витрина не изменится, пока выпуск выключен.</p><p data-status role="status" aria-live="polite"></p>
        <div class="fox-set-selection">
          <label>Сохранённые наборы<select data-sets></select></label>
          <button type="button" class="btn outline" data-more-sets hidden>Ещё наборы</button>
        </div>
        <form id="foxie-set-form">
          <label>Название<input name="title" maxlength="120" required></label>
          <label>Описание<textarea name="description" rows="3" maxlength="2000"></textarea></label>
          <label>Цена, ₽<input name="price" inputmode="decimal" maxlength="10" required></label>
          <label>Метка товара<select name="edition"><option value="standard">Обычный набор</option><option value="premium">Premium</option></select></label>
          <p class="fox-set-help">Метка Premium на витрине не меняет права доступа и тариф FOXIE CLUB.</p>
        </form>
        <section aria-labelledby="foxie-set-contents">
          <h3 id="foxie-set-contents">Состав набора</h3>
          <p data-source-status role="status"></p>
          <div data-source-list></div>
          <button class="btn outline" type="button" data-more-sources hidden>Ещё материалы</button>
          <h4>Выбрано для набора</h4>
          <ul data-selected></ul>
          <label>Обложка<select data-cover></select></label>
          <p class="fox-set-help">Можно взять открытое превью одного из материалов набора.</p>
          <div data-custom-cover hidden><label>Или загрузите свою обложку<input data-cover-file type="file" accept="image/png,image/jpeg,image/webp"></label>
          <p data-cover-help class="fox-set-help">Сначала сохраните набор, затем выберите PNG, JPEG или WebP.</p><img data-cover-image hidden alt="Обложка к набору" style="max-block-size:16rem;max-inline-size:100%;object-fit:contain"></div>
        </section>
        <section data-preview hidden aria-labelledby="foxie-set-preview-title"></section>
      </div>
      <div class="foxie-publisher-actions">
        <button class="btn outline" type="submit" form="foxie-set-form" data-save>Сохранить</button>
        <button class="btn outline" type="button" data-review>Предпросмотр</button>
        <button class="btn" type="button" data-publish>Опубликовать набор</button>
        <button class="btn outline" type="button" data-archive hidden>В архив</button>
        <button class="btn outline" type="button" data-retry hidden>Повторить запрос</button>
      </div>
    </div>`;
  document.body.append(modal);
  const el=k=>modal.querySelector('[data-'+k+']'), form=modal.querySelector('form'), fields=form.elements;
  const entries=new Map(), sets=new Map(), sources=new Map(), seen={sets:new Set(),sources:new Set()};
  let kind='', selected=null, cover=null, busy=false, life=0, opener, pending=null, baseline='', complete={sets:false,sources:false}, cursor={sets:null,sources:null};
  let filterSeries='',filterVolume='',resumePending=false,localCover=null;
  function clearCover(){
    if(localCover)URL.revokeObjectURL(localCover.url);
    localCover=null;
    const image=el('cover-image');image.hidden=true;image.removeAttribute('src');el('cover-file').value='';
  }
  const setStatus=(s)=>{el('status').textContent=s;};
  const unlocked=()=>modal.open&&active()&&!busy&&!resumePending;
  const canEdit=()=>unlocked()&&!selected?.archived;
  const payload=()=>model.draft({title:fields.title.value,description:fields.description.value,price:fields.price.value,edition:fields.edition.value,entries:[...entries.values()],cover},kind);
  const stamp=()=>JSON.stringify([fields.title.value,fields.description.value,fields.price.value,fields.edition.value,[...entries.keys()],cover&&model.key(cover)]);
  const dirty=()=>stamp()!==baseline;
  const label=e=>e.kind==='custom'?'Загруженная обложка':sources.get(model.key(e))?.title || (e.kind==='volume'?'Целый том':e.kind==='chapter'?'Глава':'Арт')+' · '+e.id.slice(0,8);
  const humanLabel=e=>{
    const meta=sources.get(model.key(e));
    const number=Number.isSafeInteger(meta?.number)?meta.number:null;
    return (e.kind==='volume'?'Том целиком: ':e.kind==='chapter'&&number!==null?'Глава '+number+' · ':'')+label(e);
  };
  const focusKey=(key,scope=modal)=>{
    const target=[...scope.querySelectorAll('[data-entry-key]')].find(x=>x.dataset.entryKey===key&&!x.disabled);
    if(target)target.focus({preventScroll:true});
    return !!target;
  };
  function controls(){
    const allowed=active(), lock=!allowed||busy||resumePending;
    modal.setAttribute('aria-busy',String(busy));
    for(const node of el('work').querySelectorAll('input,button,select,textarea'))node.disabled=lock;
    el('close').disabled=busy&&allowed;
    el('save').disabled=lock||!!selected?.archived||!dirty();
    for(const node of [...fields,...el('source-list').querySelectorAll('input'),...el('selected').querySelectorAll('button')])node.disabled=lock||!!selected?.archived;
    el('pilot').hidden=canPublish();el('publish').hidden=!canPublish();
    el('publish').disabled=!canPublish()||lock||!selected||!!selected.archived||dirty()||selected.revision===selected.publishedRevision;
    el('archive').hidden=!canPublish()||!selected||selected.archived;
    el('archive').disabled=lock||dirty();
    el('review').disabled=lock;
    el('retry').hidden=!resumePending;
    el('retry').disabled=busy||!allowed||!resumePending;
    el('cover').disabled=lock||!!selected?.archived||!entries.size;
    el('custom-cover').hidden=!coversActive();
    el('cover-file').disabled=lock||!coversActive()||!selected||!!selected.archived;
    el('cover-help').textContent=selected?'После загрузки сохраните набор и опубликуйте правки.':'Сначала сохраните набор, затем выберите PNG, JPEG или WebP.';
    el('more-sources').hidden=complete.sources;
    el('more-sets').hidden=complete.sets;
    for(const node of el('source-list').querySelectorAll('[data-covered]'))node.disabled=true;
  }
  function showSets(){
    const s=el('sets');s.replaceChildren(new Option('Новый набор',''));
    for(const row of sets.values()){
      const status=row.archived?' · архив':row.revision===row.publishedRevision?' · опубликован':row.publishedRevision?' · есть правки':' · черновик';
      s.add(new Option(row.title+status,row.id));
    }
    s.value=selected?.id||'';
  }
  function showSelection(){
    const selection=el('selected'), chooser=el('cover');
    selection.replaceChildren();chooser.replaceChildren();
    if(!entries.size){selection.append(create('li','Материалы не выбраны.'));chooser.add(new Option('Сначала выберите материалы',''));}
    for(const entry of entries.values()){
      const k=model.key(entry), item=create('li'), remove=button('Убрать',()=>{
        if(!canEdit())return; toggle(entry,false);if(!focusKey(k,el('source-list')))el('selected').querySelector('button')?.focus();
      });
      remove.setAttribute('aria-label','Убрать '+humanLabel(entry));remove.dataset.entryKey=k;
      item.append(create('span',humanLabel(entry)),remove);selection.append(item);
      chooser.add(new Option(humanLabel(entry),k));
    }
    if(cover?.kind==='custom')chooser.add(new Option('Загруженная обложка',model.key(cover)));chooser.value=cover?model.key(cover):'';
  }
  function row(source,selectedByVolume){
    const wrapper=create('label',null,{className:'fox-set-checkbox'});
    const k=model.key(source), input=create('input',null,{type:'checkbox',checked:entries.has(k)||selectedByVolume});
    input.dataset.entryKey=k;if(selectedByVolume)input.dataset.covered='1';
    input.addEventListener('change',()=>{if(canEdit())toggle(source,input.checked);focusKey(k,el('source-list'));});
    wrapper.append(input,create('span',source.kind==='volume'?'Весь том':humanLabel(source)+(selectedByVolume?' (входит в том)':'')));
    return wrapper;
  }
  function showSources(){
    const list=el('source-list');list.replaceChildren();
    if(kind==='art'){
      const arts=[...sources.values()].filter(e=>e.kind==='art');
      list.append(...arts.map(e=>row(e,false)));return;
    }
    const graph=model.group(sources);
    const series=create('select'), volume=create('select');
    series.add(new Option('Все серии',''));volume.add(new Option('Все тома',''));
    for(const title of graph)series.add(new Option(title.title,title.id));
    series.value=filterSeries;
    for(const s of graph)if(!filterSeries||s.id===filterSeries)for(const v of s.volumes)volume.add(new Option(v.title,v.id));
    volume.value=filterVolume;
    series.addEventListener('change',()=>{filterSeries=series.value;filterVolume='';showSources();controls();el('source-list').querySelector('select')?.focus();});
    volume.addEventListener('change',()=>{filterVolume=volume.value;showSources();controls();el('source-list').querySelectorAll('select')[1]?.focus();});
    const filters=create('div',null,{className:'fox-set-filters'}), sLabel=create('label','Серия'), vLabel=create('label','Том');
    sLabel.append(series);vLabel.append(volume);filters.append(sLabel,vLabel);list.append(filters);
    for(const s of graph){
      if(filterSeries&&filterSeries!==s.id)continue;
      const section=create('section',null,{className:'fox-set-series'});section.append(create('h4',s.title));
      for(const volume of s.volumes){
        if(filterVolume&&filterVolume!==volume.id)continue;
        const field=create('fieldset',null,{className:'fox-set-volume'});
        field.append(create('legend',volume.title));
        if(!volume.placeholder)field.append(row(volume,false));
        const full=entries.has(model.key(volume));
        field.append(...volume.chapters.map(chapter=>row(chapter,full)));section.append(field);
      }
      if(section.children.length>1)list.append(section);
    }
  }
  function toggle(entry,checked){
    try{
      const changed=model.select(entries,entry,checked,sources,cover,kind);
      entries.clear();for(const e of changed.entries)entries.set(model.key(e),e);cover=changed.cover;
      showSources();showSelection();el('preview').hidden=true;controls();
    }catch(error){setStatus(error.message);showSources();controls();}
  }
  function reopenCover(item){
    if(!item||item.archived||item.cover?.kind!=='custom'||localCover?.id===item.cover.id||!coversActive())return;
    const run=life, coverId=item.cover.id, api=account();
    const alive=()=>run===life&&active()&&modal.open&&selected?.id===item.id&&cover?.id===coverId;
    void api.studioRequest(route()+'sets/'+item.id+'/covers/'+coverId+'/preview').then(async response=>{
      if(!alive())return;
      if(!response.ok||response.headers.get('Content-Type')?.split(';')[0]!=='image/webp')throw Error('Missing cover preview');
      const blob=await response.blob();
      if(!alive()||!blob.size||blob.size>524288)return;
      clearCover();localCover={id:coverId,url:URL.createObjectURL(blob)};
      const image=el('cover-image');image.src=localCover.url;image.hidden=false;
    }).catch(()=>{if(alive())el('cover-help').textContent='Предпросмотр недоступен. Сохранённая обложка не изменена.';});
  }
  function adopt(item){
    if(localCover?.id!==item?.cover?.id&&localCover)clearCover();
    selected=item;entries.clear();for(const e of item?.entries||[])entries.set(model.key(e),e);
    cover=item?.cover||item?.entries[0]||null;
    fields.title.value=item?.title||'';fields.description.value=item?.description||'';
    fields.edition.value=item?.edition||'standard';
    fields.price.value=item?(item.priceMinor/100).toFixed(2):'';
    baseline=stamp();el('preview').hidden=true;showSets();showSources();showSelection();controls();reopenCover(item);
  }
  const route=()=>'/api/v1/studio/shop/'+kind+'/';
  async function send(path,options){
    const response=await account().studioRequest(path,options);
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw Object.assign(Error('Shop set rejected'),{code:data?.code,status:response.status});
    if(!data)throw Error('Missing receipt');
    return data;
  }
  async function work(fn){
    if(!active()||!modal.open||busy)return;
    const run=life, current=()=>run===life&&active()&&modal.open;
    busy=true;controls();
    try{await fn(current);}
    catch(e){if(current())setStatus(model.message(e.code));}
    finally{if(run===life){busy=false;controls();}}
  }
  async function page(k,alive){
    if(complete[k])return;
    const path=route()+k+(cursor[k]?'?after='+cursor[k]:'');
    const data=await send(path);if(!alive())return;
    const known=k==='sources'?sources:sets;
    if(!Array.isArray(data.items)||data.items.length>100)throw Error('Unexpected page');
    const items=data.items.map(k==='sources'?model.source:(item=>model.record(item,kind)));
    if(items.some(x=>!x))throw Error('Unexpected rows');
    const next=data.nextCursor??null;
    if(next!==null&&(!model.uuid.test(next)||seen[k].has(next)))throw Error('Unexpected cursor');
    if(known.size+items.length>4000)throw Error('List too long');
    for(const item of items)known.set(k==='sources'?model.key(item):item.id,item);
    if(next)seen[k].add(next);
    cursor[k]=next;complete[k]=next===null;
    if(k==='sources'){
      showSources();showSelection();el('source-status').textContent=sources.size?'':'Нет опубликованных материалов, доступных для набора.';
    }else showSets();
  }
  async function refresh(){
    await work(async alive=>{
      setStatus('Загружаю наборы и материалы…');
      const results=await Promise.allSettled([page('sets',alive),page('sources',alive)]);
      if(!alive())return;
      if(results[1].status==='rejected'){el('source-status').textContent='Материалы не загрузились. Нажмите «Ещё материалы», чтобы повторить.';}
      setStatus(results.some(r=>r.status==='rejected')?'Не всё загрузилось. Используйте кнопку повторной загрузки.':'Выберите набор или соберите новый.');
    });
  }
  function write(action){
    if(!canEdit()||action==='publish'&&(!canPublish()||!selected||dirty()||selected.publishedRevision===selected.revision))return;
    let input;
    try{input=payload();}catch(e){setStatus(e.message);return;}
    const endpoint=route()+'sets'+(selected?'/'+selected.id:'')+(action==='publish'?'/publish':'');
    const method=selected&&action==='save'?'PATCH':'POST';
    const body=JSON.stringify(action==='publish'?{expectedRevision:selected.revision}:{...input,...(selected?{expectedRevision:selected.revision}:{})});
    pending={endpoint,method,body,key:crypto.randomUUID(),action};
    void submit();
  }
  async function submit(){
    const job=pending;if(!job)return;
    await work(async alive=>{
      setStatus(job.action==='publish'?'Публикую набор…':job.action==='archive'?'Переношу набор в архив…':'Сохраняю набор…');
      let saved;
      try{
        const data=await send(job.endpoint,{method:job.method,headers:{'Content-Type':'application/json','Idempotency-Key':job.key},body:job.body});
        if(!alive())return;
        saved=model.record(data?.item||data,kind);
        if(!saved||selected&&saved.id!==selected.id||(job.action==='publish'&&saved.publishedRevision!==saved.revision||job.action==='archive'&&!saved.archived))throw Error('Expected receipt');
      }catch(e){
        if(!alive())return;
        if(e.status&&e.status>=400&&e.status<500){
          pending=null;resumePending=false;
        }else resumePending=true;
        throw e;
      }
      pending=null;resumePending=false;sets.set(saved.id,saved);adopt(saved);
      setStatus(job.action==='archive'?'Набор снят с витрины и сохранён в архиве.':job.action==='publish'?'Набор опубликован на витрине.':canPublish()?'Набор сохранён. Чтобы вывести изменения на витрину, опубликуйте набор.':'Черновик сохранён на сервере. На витрине его нет.');
      if(job.action==='publish')window.dispatchEvent(new CustomEvent('foxie:studio-published',{detail:{scope:modal,kind:'shop'}}));
      if(job.action==='publish'||job.action==='archive'){window.dispatchEvent(new Event('foxie:shop-sets-changed'));window.dispatchEvent(new Event('foxie:studio-public-change'));}
    });
  }
  function open(type,trigger,target=null,preview=false){
    if(!active()||modal.open)return;
    kind=type;opener=trigger;life++;pending=null;resumePending=false;busy=false;
    for(const m of [sets,sources])m.clear();for(const s of Object.values(seen))s.clear();
    complete={sets:false,sources:false};cursor={sets:null,sources:null};filterSeries='';filterVolume='';
    modal.querySelector('h2').textContent=type==='art'?'Наборы артов':'Наборы манги';
    el('source-status').textContent='';el('pause').hidden=true;el('work').hidden=false;el('work').inert=false;
    adopt(null);modal.showModal();fields.title.focus();
    if(target)void refresh().then(async()=>{
      if(!active()||!modal.open||kind!==type||opener!==trigger)return;
      await openSaved(target);
      if(preview&&selected?.id===target)el('review').click();
    });else void refresh();
    return true;
  }
  function backFromPreview(){const p=el('preview');if(p.hidden||el('work').hidden)return false;p.hidden=true;el('review').focus();return true;}
  function close(){
    if(backFromPreview())return;
    if(busy&&active())return;
    if((dirty()||pending)&&!window.confirm(pending?'Закрыть редактор? Последний запрос мог завершиться на сервере.':'Закрыть редактор без сохранения правок?'))return;
    modal.close();
  }
  el('close').addEventListener('click',close);
  el('retry').addEventListener('click',()=>void submit());
  modal.addEventListener('cancel',e=>{e.preventDefault();close();});
  modal.addEventListener('close',()=>{clearCover();life++;pending=null;busy=false;resumePending=false;selected=null;entries.clear();sets.clear();sources.clear();adopt(null);opener?.isConnected&&opener.focus();});
  el('sets').addEventListener('change',()=>{
    if(!unlocked())return;
    const id=el('sets').value;
    if(dirty()&&!window.confirm('Открыть набор без сохранения правок?')){showSets();return;}
    if(!id){adopt(null);setStatus('Новый набор.');return;}
    if(!model.uuid.test(id)){showSets();return;}
    void openSaved(id);
  });
  async function openSaved(id){
    await work(async alive=>{
      setStatus('Загружаю набор…');
      try{
        const data=await send(route()+'sets/'+id);if(!alive())return;
        const item=model.record(data.item||data,kind);if(!item||item.id!==id)throw Error('Invalid set');
        sets.set(id,item);adopt(item);setStatus(item.archived?'Набор в архиве. Доступен для просмотра.':'Набор открыт.');
      }catch(e){if(alive())showSets();throw e;}
    });
  }
  window.foxieStudioShopContent=(trigger,type,id,preview)=>{
    if(!root.contains(trigger)||!['art','manga'].includes(type)||(id!==null&&!model.uuid.test(id)))return false;
    return open(type,trigger,id,preview)===true;
  };
  for(const k of ['sets','sources'])el('more-'+k).addEventListener('click',()=>void work(async alive=>{
    await page(k,alive);if(alive())setStatus(k==='sets'?'Список наборов обновлён.':'Список материалов обновлён.');
  }));
  form.addEventListener('input',()=>{el('preview').hidden=true;controls();});
  el('cover').addEventListener('change',()=>{if(!canEdit()||el('cover').value===model.key(cover||{}))return;cover=entries.get(el('cover').value)||null;clearCover();el('preview').hidden=true;controls();});
  el('cover-file').addEventListener('change',()=>{
    const file=el('cover-file').files?.[0], set=selected;
    el('cover-file').value='';
    if(!file||!set||!canEdit()||!coversActive())return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8388608){setStatus('Выберите PNG, JPEG или WebP до 8 МБ.');return;}
    void work(async alive=>{
      setStatus('Готовлю обложку…');
      const bitmap=await createImageBitmap(file);
      let blob;
      try{
        const size=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
        const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*size));canvas.height=Math.max(1,Math.round(bitmap.height*size));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        for(const quality of [.84,.72,.60,.48]){
          blob=await new Promise(r=>canvas.toBlob(r,'image/webp',quality));
          if(blob?.type==='image/webp'&&blob.size>0&&blob.size<=524288)break;
        }
      }finally{bitmap.close();}
      if(!alive())return;
      if(blob?.type!=='image/webp'||!blob.size||blob.size>524288){setStatus('Не удалось подготовить WebP до 512 КБ. Выберите другое изображение.');return;}
      const id=crypto.randomUUID();
      setStatus('Загружаю обложку…');
      const receipt=await send(route()+'sets/'+set.id+'/covers/'+id+'/upload',{
        method:'POST',headers:{'Content-Type':'image/webp','X-Foxie-Draft-Revision':String(set.revision)},body:blob,
        onUploadProgress:(loaded,total)=>{if(alive()&&total)setStatus('Загружаю обложку… '+Math.min(100,Math.round(loaded*100/total))+'%');}
      });
      if(!alive())return;
      if(receipt.id!==id)throw Error('Missing cover receipt');
      clearCover();localCover={id,url:URL.createObjectURL(blob)};cover={kind:'custom',id};
      const image=el('cover-image');image.src=localCover.url;image.hidden=false;
      el('preview').hidden=true;showSelection();
      setStatus('Обложка загружена. Сохраните набор, затем опубликуйте изменения.');
    });
  });
  form.addEventListener('submit',e=>{e.preventDefault();write('save');});
  el('publish').addEventListener('click',()=>write('publish'));
  el('archive').addEventListener('click',()=>{
    if(!canPublish()||!canEdit()||!selected||dirty())return;
    if(!window.confirm('Снять этот набор с витрины и перенести в архив? Материалы и история покупок сохранятся.'))return;
    pending={endpoint:route()+'sets/'+selected.id+'/archive',method:'POST',
      body:JSON.stringify({expectedRevision:selected.revision}),key:crypto.randomUUID(),action:'archive'};
    void submit();
  });
  el('review').addEventListener('click',()=>{
    if(!unlocked())return;
    let item;try{item=payload();}catch(e){setStatus(e.message);return;}
    const p=el('preview'), heading=create('h3','Предпросмотр карточки',{id:'foxie-set-preview-title',tabIndex:-1});
    const list=create('ul');for(const entry of item.entries)list.append(create('li',humanLabel(entry)));
    const chosen=item.cover||item.entries[0], found=sources.get(model.key(chosen));
    const preview=chosen.kind==='custom'?(localCover?.id===chosen.id?localCover.url:''):model.previewURL(found?.previewUrl);
    const coverNote=create('p','Обложка: '+humanLabel(chosen),{className:'fox-set-help'});
    const nativeMarkup=window.foxieShopStudioDraftPreview?.({...item,kind,coverUrl:preview,
      items:item.entries.map(humanLabel),hasVolume:item.entries.some(entry=>entry.kind==='volume')});
    const back=button('← Назад к редактированию',backFromPreview);
    if(nativeMarkup){
      const host=create('div');
      host.innerHTML=nativeMarkup;
      p.replaceChildren(heading,coverNote,host,back);p.hidden=false;heading.focus();return;
    }
    const contents=[heading,coverNote,create('h4',item.title)];
    if(item.edition==='premium')contents.push(create('span','Премиум'));
    if(preview){const image=create('img',null,{src:preview,alt:'Предпросмотр выбранной обложки',loading:'lazy',referrerPolicy:'no-referrer'});image.addEventListener('error',()=>image.remove());contents.push(image);}
    contents.push(create('p',item.description),create('strong',new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(item.priceMinor/100)),list);
    p.replaceChildren(...contents,back);p.hidden=false;heading.focus();
  });
  function mount(){
    if(modal.open){
      if(!active()&&!recovering()){modal.close();}
      else if(!active()&&!el('work').hidden){life++;busy=false;resumePending=!!pending;el('work').hidden=true;el('work').inert=true;el('pause').hidden=false;el('pause').focus();}
      else if(active()&&el('work').hidden){el('work').hidden=false;el('work').inert=false;el('pause').hidden=true;controls();if(resumePending){setStatus('Запрос мог завершиться на сервере. Нажмите «Повторить запрос», чтобы узнать результат.');el('retry').focus();}else fields.title.focus();}
    }
    const host=root.querySelector('[data-foxie-studio-tools]');
    const existing=root.querySelector('[data-shop-set-actions]');
    if(!active()||!host){existing?.remove();return;}
    const shell=host.closest('.foxie-studio-shell');
    const publishing=host.closest('.foxie-studio-panel');
    if(existing&&(existing.parentElement===host||existing.parentElement===shell))return;
    const wrap=create('section',null,{className:'foxie-studio-panel fox-set-actions'});wrap.dataset.shopSetActions='1';
    wrap.setAttribute('aria-label','Магазин · Наборы магазина');
    wrap.append(create('h2','Магазин'),create('p','Соберите товар из опубликованных артов или глав манги.',{className:'fox-set-help'}));
    for(const [type,label] of [['art','Добавить набор артов'],['manga','Добавить набор манги']]){
      const b=button(label,()=>open(type,b));b.setAttribute('aria-haspopup','dialog');wrap.append(b);
    }
    if(!canPublish())wrap.append(create('p','Наборы сохраняются как черновики. Публичная витрина пока не меняется.',{className:'fox-set-help fox-set-pilot'}));
    if(publishing&&shell&&publishing.parentElement===shell)publishing.before(wrap);
    else host.append(wrap);
  }
  ['hashchange','foxie:studio-ready','foxie:studio-session-change','foxie:studio-shop-sets-ready'].forEach(event=>window.addEventListener(event,mount));
  new MutationObserver(mount).observe(root,{childList:true,subtree:true});mount();
})(function(){
  'use strict';
  const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const isId=value=>typeof value==='string'&&uuid.test(value);
  const memberKinds={art:['art'],manga:['chapter','volume']};
  const key=e=>e.kind+':'+e.id;
  const money=value=>{const parts=/^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(String(value||'').trim());return parts?Number(parts[1])*100+Number((parts[2]||'').padEnd(2,'0')):0;};
  function source(row){
    if(!row||!isId(row.id)||!['art','series','volume','chapter'].includes(row.kind)||typeof row.title!=='string')return null;
    return {id:row.id,kind:row.kind,title:row.title,
      ...(isId(row.seriesId)?{seriesId:row.seriesId}:{}),...(isId(row.volumeId)?{volumeId:row.volumeId}:{}),
      ...(Number.isSafeInteger(row.number)&&row.number>=0?{number:row.number}:{}),
      ...(typeof (row.previewUrl??row.coverUrl)==='string'?{previewUrl:row.previewUrl??row.coverUrl}:{})};
  }
  function checkEntry(entry,kind){return entry&&isId(entry.id)&&memberKinds[kind]?.includes(entry.kind);}
  function tidy(entries,kind){
    if(!Array.isArray(entries)||entries.length>50||entries.some(e=>!checkEntry(e,kind)))throw Error('Проверьте состав набора (не больше 50 позиций).');
    const result=entries.map(({id,kind})=>({id,kind}));
    if(new Set(result.map(key)).size!==result.length)throw Error('В составе есть повторяющиеся позиции.');
    return result;
  }
  const customCover=x=>x?.kind==='custom'&&isId(x.id)?{kind:'custom',id:x.id}:null;
  function draft({title,description,price,entries,cover,edition='standard'},kind){
    title=String(title||'').trim();description=String(description||'').trim();const priceMinor=money(price), members=tidy(entries,kind);
    if(!title||title.length>120||description.length>2000)throw Error('Проверьте название и описание.');
    if(priceMinor<1||priceMinor>99999900)throw Error('Введите цену от 0,01 до 999 999 ₽.');
    if(!members.length)throw Error('Выберите хотя бы один материал.');
    const chosen=customCover(cover)||cover&&members.find(item=>key(item)===key(cover));
    if(cover&&!chosen)throw Error('Выберите обложку из состава набора.');
    if(!['standard','premium'].includes(edition))throw Error('Выберите метку товара.');
    return {title,description,priceMinor,edition,entries:members,...(chosen?{cover:chosen}:{})};
  }
  function record(data,kind){
    if(!data||typeof data.title!=='string'||typeof data.description!=='string'||!isId(data.id)||kind!==data.kind||
        !Number.isSafeInteger(data.priceMinor)||data.priceMinor<1||data.priceMinor>99999900||!Number.isSafeInteger(data.revision)||data.revision<1)return null;
    if(data.publishedRevision!=null&&(!Number.isSafeInteger(data.publishedRevision)||data.publishedRevision<0||data.publishedRevision>data.revision))return null;
    let entries;try{entries=tidy(data.entries,kind);}catch{return null;}
    const explicit=data.cover??null;
    const cover=customCover(explicit)||explicit&&entries.find(e=>key(e)===key(explicit));
    if(explicit&&!cover)return null;
    const edition=data.edition??'standard';
    if(!['standard','premium'].includes(edition))return null;
    return {...data,edition,entries,cover:cover||null};
  }
  function select(current,entry,checked,sourceMap,cover,kind){
    if(!checkEntry(entry,kind))throw Error('Материал не подходит к набору.');
    const next=new Map(current), k=key(entry), known=sourceMap.get(k);
    if(checked){
      if(entry.kind==='chapter'&&known?.volumeId&&next.has('volume:'+known.volumeId))throw Error('Глава уже входит в выбранный том.');
      if(entry.kind==='volume')for(const [id,e] of next)if(e.kind==='chapter'&&sourceMap.get(id)?.volumeId===entry.id)next.delete(id);
      next.set(k,{id:entry.id,kind:entry.kind});
    }else next.delete(k);
    const entries=tidy([...next.values()],kind);
    return {entries,cover:customCover(cover)||(cover&&next.has(key(cover))?next.get(key(cover)):entries[0]||null)};
  }
  function group(sources){
    const map=new Map(), volumes=new Map();
    const unknown='unknown';map.set(unknown,{id:unknown,title:'Без серии',volumes:[]});
    for(const e of sources.values())if(e.kind==='series')map.set(e.id,{...e,volumes:[]});
    const orphan=(id,label)=>{const s={id,title:label,volumes:[]};map.set(id,s);return s;};
    for(const e of sources.values())if(e.kind==='volume'){
      const series=e.seriesId?(map.get(e.seriesId)||orphan(e.seriesId,'Серия · '+e.seriesId.slice(0,8))):map.get(unknown);
      const volume={...e,chapters:[]};volumes.set(e.id,volume);series.volumes.push(volume);
    }
    for(const e of sources.values())if(e.kind==='chapter'){
      const id=e.volumeId||unknown;
      let volume=volumes.get(id);
      if(!volume){const series=map.get(e.seriesId)||map.get(unknown);volume={id,kind:'volume',title:id===unknown?'Главы':'Том · '+id.slice(0,8),placeholder:true,chapters:[]};volumes.set(id,volume);series.volumes.push(volume);}
      volume.chapters.push(e);
    }
    const cmp=(a,b)=>(a.number??Infinity)-(b.number??Infinity)||a.title.localeCompare(b.title,'ru');
    for(const s of map.values()){s.volumes.sort(cmp);for(const v of s.volumes)v.chapters.sort(cmp);}
    return [...map.values()].filter(s=>s.volumes.length).sort((a,b)=>a.title.localeCompare(b.title,'ru'));
  }
  function previewURL(src){
    try{
      const origin='https://msrbkztfdemgntujpygh.supabase.co';
      const base=origin+'/functions/v1/foxie-studio-art/';
      if(typeof src!=='string'||!src||src.includes(String.fromCharCode(92)))return '';
      const u=new URL(src,src.startsWith('/functions/')?origin:base);
      if(u.origin!==origin||u.username||u.password||u.search||u.hash||!u.href.startsWith(base))return '';
      const endpoint=u.pathname.replace(/^\/functions\/v1\/foxie-studio-art\//,'');
      const a=/^artworks\/([a-f0-9-]+)\/(?:teaser|preview)$/.exec(endpoint), m=/^manga\/chapters\/([a-f0-9-]+)\/cover\/([a-f0-9-]+)$/.exec(endpoint);
      return a&&isId(a[1])||m&&isId(m[1])&&isId(m[2])?u.href:'';
    }catch{return '';}
  }
  const message=(code)=>({
    SET_CHANGED:'Набор изменён в другом окне. Скопируйте свои правки и заново откройте набор.',
    PRODUCT_CHANGED:'Набор изменён в другом окне. Скопируйте свои правки и заново откройте набор.',
    INVALID_IMAGE:'Изображение не прошло проверку. Выберите другую обложку.',
    TOO_LARGE:'Подготовленная обложка превышает 512 КБ.',
    SOURCE_UNAVAILABLE:'Один из материалов больше недоступен. Проверьте состав набора.',
    SET_SOURCE_UNAVAILABLE:'Один из материалов больше недоступен. Проверьте состав набора.',
    INVALID_SET:'Проверьте название, описание, цену и состав.',
    SESSION_REQUIRED:'Сеанс закончился. Войдите в Studio снова.',
    STUDIO_REQUIRED:'У аккаунта больше нет доступа к Studio.'
  })[code]||'Не удалось подтвердить действие. Проверьте соединение и повторите запрос.';
  return {uuid,key,money,draft,record,source,select,group,previewURL,message};
});
