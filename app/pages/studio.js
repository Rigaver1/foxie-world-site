function foxStudioWorkspaceProfile(){
  if(!foxDesktop()||route()!=='admin'||!foxStudioMayLeaveEditor())return;
  foxStudioProfileOpen=!foxStudioProfileOpen;render(false);
  document.getElementById(foxStudioProfileOpen?'fox-studio-profile-heading':'fox-studio-profile-toggle')?.focus({preventScroll:true});
}
;
function foxStudioWorkspaceEdit(id=''){
  if(!foxStudioCanEdit())return;
  if(id&&!S.posts.some(post=>post.id===id&&!post.archived&&(foxStudioDraft(post)||foxStudioScheduled(post))))return;
  const form=document.getElementById('fox-studio-compose');
  if(form?.dataset.dirty==='true'&&!confirm('Оставить несохранённые изменения формы?'))return;
  foxStudioEditing=id;render(false);document.getElementById('fox-studio-post-title')?.focus({preventScroll:true});
}
;
function foxStudioCalendarRows(){
  const local=foxStudioReleaseRows().map(({record,section,at})=>({
    record,section,at,state:at>Date.now()?'upcoming':'waiting',edit:true
  }));
  const existing=Object.keys(foxStudioCalendarKinds).flatMap(section=>(S[section]||[])
    .filter(record=>!record.archived&&!foxStudioDraft(record)&&!['review','archived'].includes(record.status)&&record.releaseAt&&Number.isFinite(Date.parse(record.releaseAt)))
    .map(record=>{
      const at=Date.parse(record.releaseAt), future=at>Date.now();
      return {record,section,at,state:future?'upcoming':'published',edit:section==='posts'&&foxStudioScheduled(record)};
    }));
  const unique=new Map([...existing,...local].map(row=>[row.section+':'+row.record.id,row]));
  return [...unique.values()].sort((a,b)=>a.at-b.at||a.record.id.localeCompare(b.record.id));
}
;
function foxStudioCalendarPanel(){
  if(!foxStudioCanEdit())return '';
  const rows=foxStudioCalendarRows().filter(row=>foxStudioCalendarFilter==='all'||
     (foxStudioCalendarFilter==='published'?row.state==='published':row.state!=='published'));
  const empty=foxStudioCalendarFilter==='published'?'Вышедших по расписанию материалов пока нет.':'Запланированных релизов пока нет.';
  return `<section class="panel fox-studio-calendar" aria-labelledby="fox-studio-calendar-heading">
    <h2 id="fox-studio-calendar-heading" tabindex="-1">Календарь релизов Studio</h2>
    <p>Посты, главы и арты в одном списке. Время указано для этого устройства; выпуск локальный.</p>
    <div class="actions" aria-label="Фильтр календаря">${Object.entries(foxStudioCalendarFilters).map(([key,title])=>
      `<button type="button" class="filter" data-studio-calendar-filter="${key}" aria-pressed="${foxStudioCalendarFilter===key}" onclick="foxStudioCalendarSet(this)">${title}</button>`).join('')}</div>
    ${rows.length?`<ul class="fox-studio-calendar-rows">${rows.map(({record,section,at,state,edit})=>{
      const label=state==='published'?'Вышел локально':state==='waiting'?'Ожидает локального выпуска':'Запланировано';
      const date=foxStudioLocalDate(at).replace('T',' ');
      return `<li class="rowline" data-studio-release-id="${esc(record.id)}" data-studio-release-kind="${section}">
        <div><strong>${esc(record.title)}</strong><small> ${foxStudioCalendarKinds[section]} · <time datetime="${new Date(at).toISOString()}">${esc(date)}</time> · ${label}</small></div>
        ${edit?`<button type="button" class="link" aria-label="Редактировать: ${esc(record.title)}" onclick="foxStudioCalendarEdit(this)">Редактировать</button>`:'<small>Только просмотр</small>'}</li>`;
    }).join('')}</ul>`:`<p role="status">${empty}</p>`}</section>`;
}
;
function foxStudioCalendarSet(button){
  const key=button?.dataset.studioCalendarFilter;
  if(!foxStudioCanEdit()||foxStudioTab!=='Календарь'||!Object.hasOwn(foxStudioCalendarFilters,key))return;
  foxStudioCalendarFilter=key;
  foxStudioCalendarRefresh();
}
;
function foxStudioCalendarEdit(button){
  if(!foxStudioCanEdit()||foxStudioTab!=='Календарь'||!document.querySelector('.fox-studio-calendar')?.contains(button))return;
  const data=button.closest('[data-studio-release-id]')?.dataset;
  const row=foxStudioCalendarRows().find(row=>row.section===data?.studioReleaseKind&&row.record.id===data?.studioReleaseId);
  if(!row?.edit||foxStudioWorking||foxStudioChapterBusy||foxStudioArtBusy||!foxStudioMayLeaveEditor())return;
  const {record,section}=row;
  foxStudioProfileOpen=false;
  foxStudioTab='Публикации и файлы';
  foxStudioMediaPane=section==='posts'?'':section;
  if(section==='chapters')foxStudioChapterReset(record.id);
  if(section==='arts')foxStudioArtEditing=record.id;
  if(section==='posts')foxStudioEditing=record.id;
  render(false);
  const fields={posts:'#fox-studio-post-title',chapters:'#fox-studio-chapter-form [name=title]',arts:'#fox-studio-art-title'};
  document.querySelector(fields[section])?.focus({preventScroll:true});
}
;
function foxStudioWorkspaceForm(){
  const post=foxStudioActivePost(), types=[...new Set([...foxStudioPostTypes,post?.type].filter(Boolean))];
  const authorOptions=['studio',...foxListMap(hero=>hero[1])];
  const savedHero=heroes.find(hero=>hero[1]===post?.authorHero||
    (!post?.authorRole&&!post?.teamPost&&hero[0]===post?.author));
  const choice=post?.authorRole==='team'?'studio':savedHero?.[1]||'studio';
  const links=[...S.arts,...S.chapters,...S.products].filter(item=>!item.archived);
  const drafts=S.posts.filter(item=>!item.archived&&foxStudioDraft(item));
  const scheduled=S.posts.filter(item=>!item.archived&&foxStudioScheduled(item)).sort((a,b)=>Date.parse(a.releaseAt)-Date.parse(b.releaseAt));
  const help='Обложка: PNG, JPEG, WebP или GIF, до 10 МБ. Если файл не выбран, используется обложка Studio.';
  return `<section class="fox-studio-workspace panel" aria-labelledby="fox-studio-editor"><header><div><h2 id="fox-studio-editor" tabindex="-1">${foxStudioScheduled(post)?'Редактировать расписание':post?'Редактировать черновик':'Новая публикация'}</h2><p>Проверьте карточку, затем сохраните черновик или опубликуйте в этой копии FOXIE.</p></div><button class="btn outline" type="button" onclick="foxStudioWorkspaceEdit()">Новый черновик</button></header>
  <div class="fox-studio-columns"><form id="fox-studio-compose" onsubmit="foxStudioWorkspaceSubmit(event)" oninput="this.dataset.dirty='true'" enctype="multipart/form-data">
  <label class="field">Заголовок<input id="fox-studio-post-title" name="title" maxlength="120" required value="${esc(post?.title||'')}"></label>
  <label class="field">Текст публикации<textarea name="desc" maxlength="4000" rows="7" required>${esc(post?.desc||'')}</textarea></label>
  <div class="fox-studio-columns fox-studio-fields"><label class="field">Тип<select name="type">${v2Options(types,post?.type||types[0])}</select></label>
  <label class="field">Героиня<select name="hero">${v2Options(['Без героини',...foxListMap(h=>h[0])],post?.hero||'Без героини')}</select></label></div>
  <label class="field">От чьего имени публикация<select name="voice">${authorOptions.map(value=>`<option value="${esc(value)}" ${value===choice?'selected':''}>${value==='studio'?'FOXIE Studio · новость':esc(heroes.find(hero=>hero[1]===value)[0])+' · личный блог'}</option>`).join('')}</select><small>Автор поста и героиня, о которой он рассказывает, могут различаться.</small></label>
  <label class="field">Связанный материал<select name="target"><option value="">Не связывать</option>${links.map(item=>`<option value="${esc(item.id)}" ${post?.target===item.id?'selected':''}>${esc(item.title)}${foxPublic(item)?'':' · ещё не опубликован'}</option>`).join('')}</select></label>
  <label class="field">Обложка<input name="cover" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-describedby="fox-studio-cover-help"><small id="fox-studio-cover-help">${help}</small></label>
  <label class="field">Дата публикации (местное время)<input name="release" type="datetime-local" value="${esc(foxStudioLocalDate(post?.releaseAt))}"><small>Нужна только для запланированной публикации.</small></label>
  <div class="actions"><button type="submit" class="btn outline" name="action" value="preview">Предпросмотр публикации</button><button type="submit" class="btn outline" name="action" value="draft">${foxStudioScheduled(post)?'Снять с расписания в черновик':'Сохранить черновик'}</button><button type="submit" class="btn outline" name="action" value="schedule">Запланировать публикацию</button><button type="submit" class="btn" name="action" value="publish">Опубликовать локально</button></div>
  <p id="fox-studio-form-status" role="status"></p></form>
  <aside class="fox-studio-drafts" aria-label="Черновики публикаций"><h3>Черновики · ${drafts.length}</h3>
  ${drafts.length?drafts.map(item=>`<button type="button" class="link" data-post-id="${esc(item.id)}" ${item.id===foxStudioEditing?'aria-current="true"':''} onclick="foxStudioWorkspaceEdit(this.dataset.postId)">${esc(item.title)}</button>`).join(''):'<p>Черновиков пока нет.</p>'}
  <h3>Запланировано · ${scheduled.length}</h3>
  ${scheduled.length?scheduled.map(item=>`<button type="button" class="link" data-post-id="${esc(item.id)}" onclick="foxStudioWorkspaceEdit(this.dataset.postId)">${esc(item.title)} · ${esc(foxClubDate(item.releaseAt))}</button>`).join(''):'<p>Запланированных публикаций пока нет.</p>'}
  <h3>Последние публикации</h3>${S.posts.filter(item=>!item.archived&&!foxStudioDraft(item)&&!foxStudioScheduled(item)).slice(0,6).map(item=>`<p><b>${esc(item.title)}</b><br><small>${foxStudioStatus(item)}</small></p>`).join('')}</aside></div></section>`;
}
;
function foxStudioWorkspaceProfilePanel(){
  const profile=foxStudioLocalProfile(), editor=foxStudioCanEdit();
  return `<section class="fox-studio-workspace panel" aria-labelledby="fox-studio-profile-heading"><h2 id="fox-studio-profile-heading" tabindex="-1">Профиль администратора Studio</h2><p>Имя показывается только в этой панели и в новых записях её журнала. Здесь нет регистрации, паролей или удалённого входа.</p>
  <p>Тестовая роль: <strong>${esc(foxStudioRoleLabels[foxStudioRole])}</strong></p><form onsubmit="foxStudioWorkspaceSaveProfile(event)"><label class="field">Имя в Studio<input name="name" maxlength="60" required value="${esc(profile.name)}" ${editor?'':'readonly'}></label>
  <label class="field">Заметка о профиле<textarea name="bio" maxlength="240" rows="3" ${editor?'':'readonly'}>${esc(profile.bio)}</textarea></label>
  ${editor?'<button class="btn" type="submit">Сохранить профиль Studio</button>':''}<p id="fox-studio-profile-status" role="status"></p></form></section>`;
}
;
async function foxStudioWorkspaceCover(file){
  if(!file?.name)return null;
  if(!file.size||file.size>10*1024*1024||!/^image\/(?:png|jpeg|webp|gif)$/.test(file.type))throw Error('Выберите PNG, JPEG, WebP или GIF до 10 МБ.');
  const data=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('Не удалось прочитать обложку.'));reader.readAsDataURL(file);});
  if(!fx43Media.test(data))throw Error('Не удалось обработать формат обложки.');
  const picture=new Image();picture.src=data;
  try {await picture.decode();}catch{throw Error('Файл не является читаемым изображением.');}
  if(!picture.naturalWidth||!picture.naturalHeight||picture.naturalWidth>8192||picture.naturalHeight>8192)throw Error('Обложка должна быть не больше 8192 × 8192 пикселей.');
  return data;
}
;
async function foxStudioWorkspaceSubmit(event){
  event.preventDefault();
  if(!foxStudioCanEdit()||foxStudioWorking)return;
  const form=event.currentTarget, status=form.querySelector('[role=status]'), action=event.submitter?.value||'draft';
  const fields=new FormData(form), prior=foxStudioActivePost();
  const title=String(fields.get('title')||'').trim(),desc=String(fields.get('desc')||'').trim(),type=String(fields.get('type')||'');
  const hero=String(fields.get('hero')||''),target=String(fields.get('target')||'');
  const voice=String(fields.get('voice')||'studio'),speaker=heroes.find(row=>row[1]===voice);
  if(voice!=='studio'&&!speaker){status.textContent='Выберите автора публикации.';return;}
  const author=speaker?.[0]||'FOXIE Studio', subject=heroes.find(row=>row[0]===hero)?.[0]||'';
  const mentioned=[...new Set([subject,speaker?.[0]].filter(Boolean))];
  const release=Date.parse(String(fields.get('release')||''));
  if(action==='schedule'&&(!Number.isFinite(release)||release<=Date.now())){status.textContent='Выберите будущие дату и время публикации.';return;}
  if(!title||title.length>120||!desc||desc.length>4000||![...foxStudioPostTypes,prior?.type].includes(type)){status.textContent='Укажите заголовок, текст и допустимый тип публикации.';return;}
  if(target&&![...S.arts,...S.chapters,...S.products].some(item=>item.id===target&&!item.archived&&(!['publish','schedule'].includes(action)||foxPublic(item)))){status.textContent='Связанный материал недоступен. Опубликуйте его либо уберите ссылку.';return;}
  foxStudioWorking=true;form.setAttribute('aria-busy','true');status.textContent='Проверяю публикацию…';
  const controls=[...form.querySelectorAll('button[type=submit]')];
  for(const button of controls)button.disabled=true;
  try{
    const image=await foxStudioWorkspaceCover(fields.get('cover'))||prior?.image||A.feed3;
    if(!foxStudioCanEdit()||!form.isConnected)return;
    const planned=action==='schedule',draft=!planned&&action!=='publish',now=Date.now(),post={...prior,id:prior?.id||uid(),title,desc,type,hero:subject,heroes:mentioned,author,authorRole:speaker?'hero':'team',authorHero:speaker?.[1]||'',teamPost:!speaker,target,image,draft,status:draft?'draft':planned?'scheduled':'published',access:'free',price:0,createdAt:prior?.createdAt||now,date:new Date(now).toLocaleDateString('ru-RU'),updatedAt:now};
    if(action==='preview'){
      controls.forEach(button=>button.disabled=false);event.submitter?.focus({preventScroll:true});
      status.textContent='Предпросмотр не меняет базу.';
      modal(`<div class="fox-studio-preview"><h2>Предпросмотр публикации</h2><p>Ничего не сохранено и не опубликовано.</p><img src="${esc(image)}" alt=""><h3>${esc(title)}</h3><small>${esc(author)} · ${esc(type)}${post.hero?' · '+esc(post.hero):''}</small><p class="fox-studio-preview-copy">${esc(desc)}</p></div>`,true);
      return;
    }
    if(planned){post.releaseAt=new Date(release).toISOString();delete post.publishedAt;}
    else{delete post.releaseAt;if(!draft)post.publishedAt=now;}
    if(!await commitV4(()=>{
      const i=S.posts.findIndex(item=>item.id===post.id);
      if(i>=0)S.posts[i]=post;else S.posts.unshift(post);
      foxStudioAuditAdd(draft?'Сохранён черновик':planned?'Запланирована публикация':'Публикация открыта',post.id,title+' · '+foxStudioLocalProfile().name);
    })){status.textContent='Не удалось записать публикацию. Черновик формы не сброшен.';return;}
    foxStudioEditing=draft||planned?post.id:'';
    if(route()!=='admin')return;
    render(false);
    const feedback=document.getElementById('fox-studio-form-status');
    if(feedback)feedback.textContent=draft?'Черновик сохранён.':planned?'Публикация запланирована в этой копии FOXIE.':'Публикация доступна в этой копии FOXIE.';
    document.getElementById('fox-studio-editor')?.focus({preventScroll:true});
  }catch(error){status.textContent=error.message||'Не удалось обработать публикацию.';}
  finally{foxStudioWorking=false;form.removeAttribute('aria-busy');controls.forEach(button=>button.disabled=false);}
}
;
async function foxStudioWorkspaceSaveProfile(event){
  event.preventDefault();
  if(!foxStudioCanEdit())return;
  const form=event.currentTarget,data=new FormData(form),status=form.querySelector('[role=status]');
  const name=String(data.get('name')||'').trim(),bio=String(data.get('bio')||'').trim();
  if(!name||name.length>60||bio.length>240){status.textContent='Проверьте длину имени и заметки.';return;}
  status.textContent='Сохраняю…';
  const ok=await commitV4(()=>{S.studioProfile={name,bio};foxStudioAuditAdd('Обновлён профиль Studio','studio-profile',name);});
  status.textContent=ok?'Профиль Studio сохранён.':'Не удалось сохранить профиль Studio.';
}
;
function foxStudioBundleMember(record){
  return foxPublic(record)&&['arts','chapters'].includes(recordKind(record))&&
    foxEntitlement(record).basis==='paid'&&foxKopecks(record.price)>0;
}
;
function foxStudioBundleVersion(product){
  return JSON.stringify([product.title,foxKopecks(product.price),product.entitlementIds||[],product.bundleTerms||'',product.bundleRevision||'']);
}
;
function foxStudioBundlesCanEdit(){
  return foxStudioCanEdit()&&foxStudioTab==='Публикации и файлы'&&foxStudioMediaPane==='bundles';
}
;
function foxStudioBundleMatches(value, query){
  const text=foxStudioBundleNormalize(value);
  return foxStudioBundleNormalize(query).trim().split(/\s+/).every(word=>text.includes(word));
}
;
function foxStudioBundleFilterProducts(){
  const root=document.querySelector('[data-bundle-products]');
  if(!root)return;
  const query=root.querySelector('[data-bundle-product-query]').value, stage=root.querySelector('[data-bundle-product-stage]').value;
  let count=0;
  for(const entry of root.querySelectorAll('option[data-bundle-stage]')){
    const show=(stage==='all'||entry.dataset.bundleStage===stage)&&foxStudioBundleMatches(entry.dataset.bundleTitle,query);
    if(show)count++;
    entry.hidden=!show&&!entry.selected;
  }
  root.querySelector('[data-bundle-product-count]').textContent='Найдено товаров: '+count;
}
;
function foxStudioBundleFilterMembers(form){
  const query=form.querySelector('[data-bundle-member-query]').value;
  const kind=form.querySelector('[data-bundle-member-kind]').value;
  let count=0,selected=0;
  for(const row of form.querySelectorAll('[data-bundle-part]')){
    const checked=row.querySelector('input').checked;
    if(checked)selected++;
    const show=(kind==='all'||row.dataset.bundlePart===kind||kind==='selected'&&checked)&&foxStudioBundleMatches(row.dataset.bundleSearch,query);
    row.hidden=!show;
    if(show)count++;
  }
  form.querySelector('[data-bundle-member-count]').textContent=`Показано: ${count}. Выбрано: ${selected} из 50.`;
}
;
function foxStudioBundleInput(event,form){
  if(['price','terms','part'].includes(event.target.name))form.dataset.dirty='true';
  if(event.target.name==='part'||event.target.matches('[data-bundle-member-query],[data-bundle-member-kind]')){
    const wasFocused=document.activeElement===event.target;
    foxStudioBundleFilterMembers(form);
    if(wasFocused&&event.target.closest('[hidden]'))form.querySelector('[data-bundle-member-kind]')?.focus({preventScroll:true});
  }
}
;
function foxStudioBundleSelect(select){
  if(!foxStudioBundlesCanEdit()||foxStudioBundleBusy)return;
  if(!foxStudioMayLeaveEditor()){select.value=foxStudioBundleId;return;}
  foxStudioBundleId=foxStudioBundleProduct(select.value)?.id||'';
  render(false);
  document.getElementById('fox-studio-bundle-target')?.focus({preventScroll:true});
}
;
function foxStudioBundleWorkbench(){
  const product=foxStudioBundleProduct(foxStudioBundleId);
  const products=S.products.filter(foxStudioBundleTarget).sort((a,b)=>a.title.localeCompare(b.title,'ru'));
  const chooser=`<section class="panel fox-studio-bundle-chooser" data-bundle-products>
    <h3>Товары и комплекты</h3><div class="fox-studio-bundle-controls">
      <label class="field">Поиск товара <input type="search" data-bundle-product-query maxlength="100" oninput="foxStudioBundleFilterProducts()"></label>
      <label class="field">Статус комплекта <select data-bundle-product-stage onchange="foxStudioBundleFilterProducts()"><option value="all">Все статусы</option>${Object.entries(foxStudioBundleStages).map(([key,title])=>`<option value="${key}">${title}</option>`).join('')}</select></label>
      <label class="field">Товар для комплекта <select id="fox-studio-bundle-target" onchange="foxStudioBundleSelect(this)"><option value="">Выберите товар</option>
      ${products.map(item=>`<option value="${esc(item.id)}" data-bundle-title="${esc(item.title+' '+item.id)}" data-bundle-stage="${foxStudioBundleStage(item)}" ${item===product?'selected':''}>${esc(item.title)} · ${foxStudioBundleStages[foxStudioBundleStage(item)]}</option>`).join('')}</select></label>
    </div><p aria-live="polite" data-bundle-product-count>Найдено товаров: ${products.length}</p></section>`;
  if(!product)return '<p>Выберите ранее созданный платный товар. Обложка и загруженные файлы останутся на месте.</p>'+chooser;
  const saved=S.studioBundleEdits?.[product.id];
  const price=saved?.priceKopecks??foxKopecks(product.price), terms=saved?.terms??product.bundleTerms??'';
  const picked=saved?.ids??product.entitlementIds??[], members=[...S.arts,...S.chapters].filter(foxStudioBundleMember);
  const eligibleIds=new Set(members.map(item=>item.id));
  const listRow=(item)=>`<label class="rowline fox-studio-bundle-part" data-bundle-part="${recordKind(item)}"
        data-bundle-search="${esc([item.title,item.id,item.hero,item.series,item.chapterNumber,...(item.heroes||[]),...(item.tags||[])].filter(Boolean).join(' '))}">
      <input type="checkbox" name="part" value="${esc(item.id)}" ${picked.includes(item.id)?'checked':''}>
      <span>${esc(item.title)}</span><small>${recordKind(item)==='arts'?'Арт':'Глава'}${item.hero?' · '+esc(item.hero):''} · ${foxMoney(foxKopecks(item.price))}</small></label>`;
  return chooser+`<form class="panel" id="fox-studio-bundle-form" data-product="${esc(product.id)}"
    data-product-version="${esc(saved?.base??foxStudioBundleVersion(product))}" oninput="foxStudioBundleInput(event,this)" onsubmit="foxStudioBundleAction(event)">
    <p>Изменения видны только в этой копии сайта после публикации. Прежние покупки не меняются.</p>
    <p class="fox-studio-bundle-edition" data-bundle-edition>${foxStudioBundleEditionMarkup(product)}</p>
    <label class="field">Цена комплекта, ₽ <input name="price" type="number" step="0.01" min="0.01" max="999999" required value="${price/100}"></label>
    <label class="field">Условия использования <textarea name="terms" rows="3" maxlength="1200">${esc(terms)}</textarea></label>
    <fieldset><legend>Работы в комплекте</legend><p>Выберите до 50 уже опубликованных платных артов из галереи и глав из каталога. Файлы не копируются и повторно не загружаются.</p>
      <div class="fox-studio-bundle-controls">
        <label class="field">Поиск арта или главы <input type="search" data-bundle-member-query maxlength="100" placeholder="Название, героиня, серия или тег"></label>
        <label class="field">Тип материала <select data-bundle-member-kind><option value="all">Все материалы</option><option value="arts">Арты из галереи</option><option value="chapters">Главы манги</option><option value="selected">Выбранные</option></select></label>
      </div>
      <p data-bundle-member-count aria-live="polite">Показано: ${members.length+picked.filter(id=>!eligibleIds.has(id)).length}. Выбрано: ${picked.length} из 50.</p>
      <div class="fox-studio-bundle-member-list">${members.map(listRow).join('')}
      ${picked.filter(id=>!eligibleIds.has(id)).map(id=>`<label class="rowline fox-studio-bundle-part" data-bundle-part="unavailable" data-bundle-search="${esc(id)}"><input type="checkbox" name="part" value="${esc(id)}" checked>
        <span>Материал недоступен: ${esc(id)}. Снимите отметку или верните его в каталог.</span></label>`).join('')}
      ${!members.length?'<p>Нет доступных материалов.</p>':''}</div>
    </fieldset>
    <p role="status" data-bundle-status>${saved?'Загружен черновик состава.':''}</p>
    ${saved&&saved.base!==foxStudioBundleVersion(product)?'<p>Карточка товара изменилась. Удалите старый черновик, чтобы начать с текущей версии.</p><button class="btn outline" type="button" onclick="foxStudioBundleDiscard(this)">Удалить устаревший черновик</button>':''}
    <div class="actions"><button type="submit" value="preview" class="btn outline">Предпросмотр комплекта</button>
    <button type="submit" value="draft" class="btn outline">Сохранить черновик</button>
    <button type="submit" value="publish" class="btn">Сохранить состав локально</button></div></form>`;
}
;
function foxStudioBundleEditionMarkup(product){
  const saved=S.studioBundleEdits?.[product.id],stage=foxStudioBundleStage(product);
  return `<strong>${foxStudioBundleStages[stage]}</strong> · ${product.entitlementIds?.length||0} в опубликованном составе · ${foxMoney(foxKopecks(product.price))}
    ${product.bundleRevision?` · Редакция <code>${esc(product.bundleRevision)}</code>`:product.entitlementIds?.length?' · Исходная редакция':''}
    ${saved?` · В черновике: ${saved.ids.length} · ${foxMoney(saved.priceKopecks)}`:''}`;
}
;
function foxStudioBundleRefreshEdition(form,product){
  form.querySelector('[data-bundle-edition]').innerHTML=foxStudioBundleEditionMarkup(product);
  const option=document.getElementById('fox-studio-bundle-target')?.selectedOptions[0];
  if(option&&option.value===product.id){
    option.dataset.bundleStage=foxStudioBundleStage(product);
    option.textContent=product.title+' · '+foxStudioBundleStages[option.dataset.bundleStage];
  }
  foxStudioBundleFilterProducts();
}
;
function foxStudioBundleRead(form){
  const data=new FormData(form), value=String(data.get('price')||'');
  const priceKopecks=foxKopecks(value), terms=String(data.get('terms')||'').trim(), ids=data.getAll('part');
  if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(value)||!Number.isSafeInteger(priceKopecks)||priceKopecks<1||priceKopecks>99999900)
    throw Error('Введите цену от 0,01 до 999 999 ₽, не более двух знаков после запятой.');
  if(terms.length>1200||ids.length&&!foxBundleIds(ids))throw Error('Укажите до 50 разных работ и условия не длиннее 1200 знаков.');
  return {priceKopecks,terms,ids,base:form.dataset.productVersion,at:Date.now()};
}
;
function foxStudioBundleValidate(product,draft){
  if(!product||draft.base!==foxStudioBundleVersion(product))throw Error('Товар изменился. Откройте свежую версию перед публикацией.');
  if(!draft.ids.length)throw Error('Выберите хотя бы один арт или главу.');
  const parts=draft.ids.map(byId);
  if(parts.some(item=>!item||!foxStudioBundleMember(item)))throw Error('Один из материалов сейчас недоступен; обновите состав.');
  return parts;
}
;
function foxStudioBundlePreview(product,draft,parts){
  const price=parts.reduce((sum,item)=>sum+foxKopecks(item.price),0);
  return `<h3>${esc(product.title)}</h3><p>Цена: <strong>${foxMoney(draft.priceKopecks)}</strong> · По отдельности: ${foxMoney(price)}</p>
    <ul>${parts.map(item=>`<li>${esc(item.title)}</li>`).join('')}</ul>${foxBundleTermsMarkup(draft.terms)}
    <h3>Уже прикреплённые файлы</h3>${product.assets?.length?'<ul>'+product.assets.map(file=>'<li>'+esc(file.name)+'</li>').join('')+'</ul>':'<p>Отдельных файлов нет.</p>'}`;
}
;
async function foxStudioBundleAction(event){
  event.preventDefault();
  if(!foxStudioBundlesCanEdit()||foxStudioBundleBusy)return;
  const form=event.currentTarget, product=foxStudioBundleProduct(form.dataset.product), status=form.querySelector('[data-bundle-status]');
  const action=event.submitter?.value||'draft';
  try{
    if(!product)throw Error('Товар недоступен.');
    const draft=foxStudioBundleRead(form);
    if(action==='draft'){
      if(draft.base!==foxStudioBundleVersion(product))throw Error('Товар изменился. Черновик не перезаписан.');
      foxStudioBundleBusy=true;
      const ok=await commitV4(()=>{
        (S.studioBundleEdits??={})[product.id]=draft;
        foxStudioAuditAdd('Черновик комплекта',product.id,product.title);
      });
      if(form.isConnected){
        status.textContent=ok?'Черновик состава сохранён.':'Черновик не сохранён.';
        if(ok){form.dataset.dirty='false';foxStudioBundleRefreshEdition(form,product);}
      }
      return;
    }
    const parts=foxStudioBundleValidate(product,draft), body=foxStudioBundlePreview(product,draft,parts);
    if(action==='preview'){foxClubDialog('<h2>Предпросмотр комплекта</h2>'+body+'<button class="btn outline" onclick="closeModal()">К редактору</button>');return;}
    if(action==='publish'){
      foxClubDialog('<h2>Подтвердить состав комплекта</h2>'+body+
        '<p>Цена и состав изменятся в локальном каталоге. Оплаченные тестовые заказы сохранят свои условия и файлы.</p>'+
        '<p role="status" data-bundle-confirm-status></p><div class="actions"><button class="btn" data-bundle-publish>Сохранить опубликованный состав</button>'+
        '<button class="btn outline" onclick="closeModal()">Отмена</button></div>');
      document.querySelector('[data-bundle-publish]')?.addEventListener('click',e=>foxStudioBundlePublish(form,draft,e.currentTarget));
    }
  }catch(error){status.textContent=error.message;}
  finally{foxStudioBundleBusy=false;}
}
;
async function foxStudioBundlePublish(form,draft,button){
  if(!foxStudioBundlesCanEdit()||foxStudioBundleBusy||!form.isConnected||!foxLayerControlLive(button))return;
  const status=document.querySelector('[data-bundle-confirm-status]'), id=form.dataset.product;
  foxStudioBundleBusy=true;button.disabled=true;
  try{
    foxStudioBundleValidate(foxStudioBundleProduct(id),draft);
    const ok=await commitV4(()=>{
      const product=foxStudioBundleProduct(id);
      foxStudioBundleValidate(product,draft);
      Object.assign(product,{price:draft.priceKopecks/100,entitlementIds:[...draft.ids],bundleTerms:draft.terms,bundleRevision:uid()});
      if(S.studioBundleEdits)delete S.studioBundleEdits[id];
      foxStudioAuditAdd('Состав комплекта опубликован',id,product.title);
    });
    if(!ok){if(status?.isConnected)status.textContent='Состав не сохранён. Опубликованный товар не изменён.';return;}
    if(foxLayerControlLive(button))closeModal();
    if(form.isConnected){
      form.dataset.dirty='false';
      form.dataset.productVersion=foxStudioBundleVersion(foxStudioBundleProduct(id));
      foxStudioBundleRefreshEdition(form,foxStudioBundleProduct(id));
      form.querySelector('[data-bundle-status]').textContent='Состав опубликован в этой копии FOXIE.';
    }
  }catch(error){if(status?.isConnected)status.textContent=error.message;}
  finally{foxStudioBundleBusy=false;if(button.isConnected)button.disabled=false;}
}
;
async function foxStudioBundleDiscard(button){
  if(!foxStudioBundlesCanEdit()||foxStudioBundleBusy||!button.closest('#fox-studio-bundle-form'))return;
  const id=foxStudioBundleId, product=foxStudioBundleProduct(id), draft=S.studioBundleEdits?.[id];
  if(!product||!draft||draft.base===foxStudioBundleVersion(product)||!confirm('Удалить только устаревший черновик комплекта?'))return;
  foxStudioBundleBusy=true;
  try{
    if(await commitV4(()=>{delete S.studioBundleEdits[id];foxStudioAuditAdd('Удалён черновик комплекта',id,product.title);})&&foxStudioBundlesCanEdit()){
      render(false);document.getElementById('fox-studio-bundle-target')?.focus({preventScroll:true});
    }
  }finally{foxStudioBundleBusy=false;}
}
;
function foxStudioChapterChoice(name,label,options,selected,disabled=false){
  return `<label class="field">${label}<select name="${name}" ${name==='access'?'onchange="foxStudioChapterOptions(this.form)"':''} ${disabled?'disabled':''}>${options.map(([value,text])=>`<option value="${esc(value)}" ${selected===value?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
}
;
function foxStudioChapterNumber(name,label,value,min,max,step=1,disabled=false){
  return `<label class="field">${label}<input type="number" name="${name}" value="${Number(value)}" min="${min}" max="${max}" step="${step}" required ${disabled?'disabled':''}></label>`;
}
;
function foxStudioChapterPageRows(){
  return foxStudioChapter.pages.map((p,i)=>`<li class="rowline" data-studio-page="${esc(p.id)}"
    ondragover="foxStudioChapterDragOver(event)" ondragleave="foxStudioChapterDragLeave(event)" ondrop="foxStudioChapterDrop(event)">
    <span class="fox-studio-page-caption"><span class="fox-studio-page-grip" draggable="true" aria-hidden="true" title="Перетащите страницу" ondragstart="foxStudioChapterDragStart(event)" ondragend="foxStudioChapterDragClear()">⠿</span><span><strong>${i+1}. ${esc(p.name)}</strong><small> · ${p.width} × ${p.height}</small></span>
    <button class="btn outline small" type="button" aria-expanded="false" aria-label="Миниатюра страницы ${i+1}" onclick="foxStudioChapterThumbnail(this)">Миниатюра</button></span><div class="actions">
    <button class="btn outline small" type="button" data-page-action="replace" aria-label="Заменить файл страницы ${i+1}" onclick="foxStudioChapterReplacePicker(this)">Заменить файл</button>
    <input type="file" data-studio-page-replace hidden aria-label="Новый файл страницы ${i+1}" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onchange="foxStudioChapterReplace(event)">
    <button class="btn outline small" type="button" data-page-action="up" aria-label="Страница ${i+1}: выше" ${i?'':'disabled'} onclick="foxStudioChapterPage(this)">↑</button>
    <button class="btn outline small" type="button" data-page-action="down" aria-label="Страница ${i+1}: ниже" ${i+1===foxStudioChapter.pages.length?'disabled':''} onclick="foxStudioChapterPage(this)">↓</button>
    <button class="btn outline small" type="button" data-page-action="remove" aria-label="Удалить страницу ${i+1}" onclick="foxStudioChapterPage(this)">Удалить</button></div><div class="fox-studio-page-thumbnail" hidden></div></li>`).join('');
}
;
function foxStudioChapterThumbnail(button){
  if(!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  const form=button.form,row=button.closest('[data-studio-page]'),page=foxStudioChapter.pages.find(p=>p.id===row?.dataset.studioPage);
  if(!page)return;
  const opening=button.getAttribute('aria-expanded')!=='true';
  form.querySelectorAll('button[aria-expanded="true"]').forEach(open=>{
    const preview=open.closest('[data-studio-page]')?.querySelector('.fox-studio-page-thumbnail');
    if(!preview)return;
    preview.hidden=true;
    preview.replaceChildren();
    open.setAttribute('aria-expanded','false');
  });
  if(!opening)return;
  const preview=row.querySelector('.fox-studio-page-thumbnail'),image=new Image();
  image.alt=page.name;
  image.decoding='async';
  image.onerror=()=>{if(image.isConnected)image.replaceWith(document.createTextNode('Не удалось показать миниатюру.'));};
  preview.append(image);
  button.setAttribute('aria-expanded','true');
  preview.hidden=false;
  image.src=safeimg(page.src);
}
;
function foxStudioChapterCoverFields(){
  const cover=foxStudioChapter.cover;
  return `<label class="field">Публичная обложка главы
    <input name="chapterCover" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onchange="foxStudioChapterCoverUpload(event)">
    <small>Отдельный файл, не страница. Виден читателям после выхода, даже без бесплатных страниц.</small></label>
    <div class="actions"><span data-chapter-cover-label>${cover?esc(cover.name):'Обложка не загружена'}</span>
    <button type="button" class="btn outline small" data-chapter-cover-remove ${cover?'':'hidden'} onclick="foxStudioChapterClearCover(this)">Убрать обложку</button></div>`;
}
;
function foxStudioChapterCoverChanged(form){
  form.dataset.dirty='true';foxStudioChapterPreview=null;
  form.querySelector('[data-chapter-cover-label]').textContent=foxStudioChapter.cover?.name||'Обложка не загружена';
  form.querySelector('[data-chapter-cover-remove]').hidden=!foxStudioChapter.cover;
}
;
function foxStudioChapterClearCover(button){
  if(!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  foxStudioChapter.cover=null;
  foxStudioChapterCoverChanged(button.form);
  button.form.elements.chapterCover.focus({preventScroll:true});
  foxStudioChapterStatus(button.form,'Отдельная обложка убрана из формы.');
}
;
async function foxStudioChapterCoverUpload(event){
  const input=event.currentTarget,form=input.form,[file]=input.files;
  input.value='';
  if(!file||!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  const session=foxStudioChapter;
  foxStudioChapterBusy=true;form.setAttribute('aria-busy','true');
  try{
    const cover=await foxStudioChapterRead(file);
    if(!foxStudioChapterPrivate()||!form.isConnected||foxStudioChapter!==session)return;
    session.cover=cover;foxStudioChapterCoverChanged(form);
    foxStudioChapterStatus(form,'Публичная обложка загружена в форму.');
  }catch(error){foxStudioChapterStatus(form,'Обложка не заменена. '+error.message);}
  finally{foxStudioChapterBusy=false;form.removeAttribute('aria-busy');}
}
;
function foxStudioChapterCatalogueRows(){
  const q=foxStudioChapterNormalize(foxStudioChapterCatalogueState.query),
    state=foxStudioChapterCatalogueState.state;
  const rows=[
    ...(S.studioChapterDrafts||[]).map(c=>[c,c.status==='scheduled'?'scheduled':'draft']),
    ...S.chapters.filter(foxPublic).map(c=>[c,'published']),
    ...(S.archive||[]).filter(c=>c.kind==='chapters').map(c=>[c,'archived'])
  ].filter(([c,s])=>(state==='all'||state===s)&&(!q||foxStudioChapterNormalize([c.title,c.series||'Мир лисичек',c.hero].join(' ')).includes(q)))
    .sort(([a],[b])=>(a.series||'Мир лисичек').localeCompare(b.series||'Мир лисичек','ru')||
      (Number(a.volume)||1)-(Number(b.volume)||1)||(Number(a.chapterNumber)||1)-(Number(b.chapterNumber)||1));
  return {count:rows.length,html:rows.slice(0,foxStudioChapterCatalogueState.limit).map(([c,s])=>{
    const privateEdition=s==='draft'||s==='scheduled',action=privateEdition?'Редактировать черновик':'Паспорт главы';
    const accessLabel=c.club||c.access==='club'?'FOXIE CLUB · '+tierFor(c):
      c.access==='paid'||Number(c.price)>0?'Тестовая покупка · '+money(c.price):'Бесплатная';
    return `<article class="fox-studio-chapter-record"><div><strong>${esc(c.title)}</strong><small>${esc(c.series||'Мир лисичек')} · том ${Number(c.volume)||1}, глава ${Number(c.chapterNumber)||1}</small>
      <small>${esc(foxStudioChapterStatusText[s])} · ${esc(accessLabel)} · ${c.pages?.length||0} стр.</small></div>
      <button type="button" class="btn outline small" data-chapter-id="${esc(c.id)}" ${privateEdition?'data-chapter-draft="'+esc(c.id)+'"':''}
        aria-label="${esc(privateEdition?c.title:action+': '+c.title)}" onclick="${privateEdition?'foxStudioChapterEdit(this.dataset.chapterId)':'foxStudioChapterInspect(this.dataset.chapterId)'}">${privateEdition?esc(c.title):action}</button></article>`;
  }).join('')||'<p>По этим фильтрам глав нет.</p>'};
}
;
function foxStudioChapterCatalogue(){
  const next=foxStudioChapterCatalogueRows();
  return `<aside class="fox-studio-chapter-catalogue"><h3>Каталог глав</h3><button type="button" class="btn outline" onclick="foxStudioChapterEdit()">Новая глава</button>
    <div class="fox-studio-chapter-filters"><label class="field">Поиск главы или серии<input type="search" maxlength="120" value="${esc(foxStudioChapterCatalogueState.query)}" oninput="foxStudioChapterCatalogueUpdate(this,'query')"></label>
    <label class="field">Статус главы<select onchange="foxStudioChapterCatalogueUpdate(this,'state')">${Object.entries({all:'Все статусы',...foxStudioChapterStatusText}).map(([key,label])=>`<option value="${key}" ${key===foxStudioChapterCatalogueState.state?'selected':''}>${esc(label)}</option>`).join('')}</select></label></div>
    <p role="status" data-chapter-catalogue-count>Глав: ${next.count}</p><div data-chapter-catalogue-rows>${next.html}</div>
    <button class="btn outline small" type="button" data-chapter-more onclick="foxStudioChapterCatalogueUpdate(this,'more')" ${next.count<=foxStudioChapterCatalogueState.limit?'hidden':''}>Показать ещё главы</button></aside>`;
}
;
function foxStudioChapterCatalogueUpdate(source,key){
  if(!foxStudioChapterAllowed())return;
  const panel=source.closest('.fox-studio-chapter-catalogue');
  if(!panel)return;
  if(key==='more')foxStudioChapterCatalogueState.limit+=18;
  else if(key==='query'||key==='state'){foxStudioChapterCatalogueState[key]=source.value;foxStudioChapterCatalogueState.limit=18;}
  else return;
  const next=foxStudioChapterCatalogueRows();
  panel.querySelector('[data-chapter-catalogue-count]').textContent='Глав: '+next.count;
  panel.querySelector('[data-chapter-catalogue-rows]').innerHTML=next.html;
  const more=panel.querySelector('[data-chapter-more]');
  more.hidden=next.count<=foxStudioChapterCatalogueState.limit;
  if(more===source&&more.hidden)panel.querySelector('[data-chapter-catalogue-rows] button:last-of-type')?.focus();
}
;
function foxStudioChapterPublicRecord(id){
  const c=byId(id);
  return c?.kind==='chapters'||(c&&recordKind(c)==='chapters')?c:null;
}
;
function foxStudioChapterInspect(id){
  if(!foxStudioChapterAllowed())return;
  const c=foxStudioChapterPublicRecord(id);
  if(!c||(!c.archived&&!foxPublic(c)))return;
  const poster=c.coverPublic?c.image:(c.preview||V3.chapter), series=c.series||'Мир лисичек';
  modal(`<div class="fox-studio-chapter-inspection"><h2>Паспорт главы</h2><h3>${esc(c.title)}</h3>
    <p>${esc(series)} · том ${Number(c.volume)||1}, глава ${Number(c.chapterNumber)||1} · ${c.pages?.length||0} стр.</p>
    <p>${c.archived?'В архиве':'Опубликована локально'} · ${esc(foxEntitlement(c).label)}</p>
    <img src="${safeimg(poster)}" alt="Обложка главы">
    <p>${esc(c.desc||'Описание не задано.')}</p><p>Обложка, страницы, права и прогресс издания не меняются.</p>
    <div class="actions">${c.archived?'':`<button class="btn outline" type="button" data-catalogue-id="${esc(id)}" onclick="foxStudioChapterOpenCatalogue(this.dataset.catalogueId)">Открыть страницу главы</button>
    <button class="btn" type="button" data-catalogue-id="${esc(id)}" onclick="foxStudioChapterTemplate(this.dataset.catalogueId)">Использовать данные для новой главы</button>`}</div></div>`,true);
}
;
function foxStudioChapterOpenCatalogue(id){
  const c=foxStudioChapterPublicRecord(id);
  if(!foxStudioChapterAllowed()||!foxPublic(c)||!foxStudioMayLeaveEditor())return;
  closeModal();go('chapter-'+id);
}
;
function foxStudioChapterTemplate(id){
  const c=foxStudioChapterPublicRecord(id);
  if(!foxStudioChapterAllowed()||!foxPublic(c)||foxStudioChapterBusy||!foxStudioMayLeaveEditor())return;
  const series=c.series||'Мир лисичек', volume=Number(c.volume)||1;
  let chapterNumber=(Number(c.chapterNumber)||1)+1;
  while(chapterNumber<=9999&&foxChapterReleaseConflict({series,volume,chapterNumber},true))chapterNumber++;
  if(chapterNumber>9999){toast('Укажите свободный номер главы в новой форме.');return;}
  const cover=c.coverPublic&&c.studioCoverName?{src:c.image,name:c.studioCoverName}:null;
  foxStudioChapter={id:'',cover,pages:[],seed:{
    series,volume,chapterNumber,hero:c.hero||'',direction:c.direction==='rtl'?'rtl':'ltr',
    access:c.club||c.access==='club'?'club':c.access==='paid'||Number(c.price)>0?'paid':'free',
    price:Number(c.price)||0,tier:tierFor(c),previewPages:0,relatedIds:c.relatedIds||[]
  }};
  foxStudioChapterPreview=null;closeModal();render(false);
  const form=document.getElementById('fox-studio-chapter-form');
  if(form){form.dataset.dirty='true';foxStudioChapterStatus(form,'Серия и доступ перенесены. Добавьте название, описание и новые страницы.');form.elements.title.focus();}
}
;
function foxStudioChapterWorkbench(){
  if(!foxStudioChapterAllowed())return '';
  const c=foxStudioChapterDraft(foxStudioChapter.id)||foxStudioChapter.seed;
  return `<section class="fox-studio-workspace panel" aria-labelledby="fox-studio-chapter-heading">
    <h2 id="fox-studio-chapter-heading" tabindex="-1">${foxStudioChapter.id?'Редактировать черновик главы':'Новая глава'}</h2><p>Загрузите страницы, установите порядок и проверьте, что увидит читатель. Опубликованные и купленные издания здесь не редактируются.</p>
    <div class="fox-studio-columns"><form id="fox-studio-chapter-form" onsubmit="foxStudioChapterSubmit(event)" oninput="if(event.target.type!=='file')this.dataset.dirty='true'">
    <label class="field">Название главы<input name="title" maxlength="120" required value="${esc(c?.title||'')}"></label>
    <label class="field">Серия<input name="series" maxlength="120" required value="${esc(c?.series||'')}"></label>
    <label class="field">Описание главы<textarea name="desc" maxlength="4000" required>${esc(c?.desc||'')}</textarea></label>
    <div class="actions">${foxStudioChapterNumber('volume','Том',c?.volume??1,1,999)}${foxStudioChapterNumber('chapterNumber','Номер главы',c?.chapterNumber??1,1,9999)}</div>
    ${foxStudioChapterChoice('hero','Героиня',[['','Не указана'],...foxListMap(h=>[h[0],h[0]])],c?.hero||'')}
    ${foxStudioChapterChoice('direction','Направление чтения',[['ltr','Слева направо'],['rtl','Справа налево']],c?.direction||'ltr')}
    ${foxStudioChapterChoice('access','Доступ к главе',[['free','Бесплатная'],['paid','Тестовая покупка'],['club','FOXIE CLUB']],c?.access||'free')}
    <div class="actions">${foxStudioChapterNumber('price','Цена тестовой покупки, ₽',c?.price??0,0,999999,.01,c?.access!=='paid')}${foxStudioChapterChoice('tier','Минимальный тариф',[['BASIC','BASIC'],['PREMIUM','PREMIUM'],['VIP','VIP']],c?.tier||'BASIC',c?.access!=='club')}${foxStudioChapterNumber('previewPages','Публичных страниц в платной или клубной главе',c?.previewPages??0,0,foxStudioChapterLimits.count,1,!c||c.access==='free')}</div>
    ${foxStudioChapterCoverFields()}
    <label class="field"><input type="checkbox" name="chapterSpoiler" ${c?.spoiler?'checked':''}> Описание содержит спойлеры</label>
    ${foxReaderRelationField(c||{})}
    <label class="field">Дата выхода главы (местное время)<input name="release" type="datetime-local" value="${c?.releaseAt?esc(foxStudioLocalDate(c.releaseAt)):''}"><small>Нужна только для расписания. До выбранного времени страницы не видны читателям.</small></label>
    <label class="field">Файлы страниц<input name="pages" type="file" multiple accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" onchange="foxStudioChapterUpload(event)"><small>До 100 страниц, 10 МБ на файл, 40 МБ на всю главу. Повторно загруженный файл не занимает дополнительное место. Перетащите страницу за ручку или используйте кнопки ↑ и ↓.</small></label>
    <ol aria-label="Порядок страниц" data-studio-chapter-pages>${foxStudioChapterPageRows()}</ol>
    <div class="actions"><button type="submit" class="btn outline" name="action" value="preview">Предпросмотр главы</button>
    <button type="submit" class="btn outline" name="action" value="draft">${c?.status==='scheduled'?'Снять главу с расписания':'Сохранить черновик главы'}</button>
    <button type="submit" class="btn outline" name="action" value="schedule">Запланировать главу</button>
    <button type="submit" class="btn" name="action" value="publish">Опубликовать главу локально</button></div>
    <p role="status" data-studio-chapter-status></p></form>
    ${foxStudioChapterCatalogue()}</div></section>`;
}
;
function foxStudioChapterOptions(form){
  const access=form.elements.access.value;
  form.elements.price.disabled=access!=='paid';
  form.elements.tier.disabled=access!=='club';
  form.elements.previewPages.disabled=access==='free';
}
;
function foxStudioChapterEdit(id=''){
  if(!foxStudioChapterAllowed()||foxStudioChapterBusy)return;
  const form=document.getElementById('fox-studio-chapter-form'), c=id?foxStudioChapterDraft(id):null;
  if(id&&!c)return;
  if(form?.dataset.dirty==='true'&&!confirm('Отменить несохранённые изменения формы главы?'))return;
  foxStudioChapterReset(id);
  render(false);
  document.querySelector('#fox-studio-chapter-form [name=title]')?.focus({preventScroll:true});
}
;
function foxStudioChapterPage(button){
  if(!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  const form=button.closest('form'), id=button.closest('[data-studio-page]')?.dataset.studioPage;
  const index=foxStudioChapter.pages.findIndex(p=>p.id===id);
  if(index<0)return;
  const action=button.dataset.pageAction, direction=action==='up'?-1:action==='down'?1:0;
  if(action==='remove'){
    foxStudioChapter.pages.splice(index,1);
    foxStudioChapterStatus(form,'Страница удалена из формы. Сохранённая глава пока не изменена.');
  }else if(direction&&foxStudioChapter.pages[index+direction]){
    const pages=foxStudioChapter.pages;
    [pages[index],pages[index+direction]]=[pages[index+direction],pages[index]];
    foxStudioChapterStatus(form,'Порядок страниц изменён.');
  }else return;
  foxStudioChapterRefreshPages(form,id,action);
}
;
function foxStudioChapterRefreshPages(form,id,action){
  form.dataset.dirty='true';foxStudioChapterPreview=null;
  form.querySelector('[data-studio-chapter-pages]').innerHTML=foxStudioChapterPageRows();
  const row=form.querySelector('[data-studio-page="'+CSS.escape(id)+'"]');
  const focus=row?.querySelector('[data-page-action="'+action+'"]:not(:disabled)')||
    row?.querySelector('[data-page-action="'+(action==='up'?'down':'up')+'"]:not(:disabled)');
  (focus||form.querySelector('[name=pages]'))?.focus({preventScroll:true});
}
;
function foxStudioChapterDragClear(){
  const old=foxStudioChapterDragState;foxStudioChapterDragState=null;
  old?.form?.querySelectorAll('[data-drag-source],[data-drop-edge]').forEach(row=>{
    delete row.dataset.dragSource;delete row.dataset.dropEdge;
  });
}
;
function foxStudioChapterDragStart(event){
  const row=event.currentTarget.closest('[data-studio-page]'),form=row?.closest('form');
  if(!foxStudioChapterPrivate()||foxStudioChapterBusy||!row||!form||!event.dataTransfer){event.preventDefault();return;}
  foxStudioChapterDragClear();
  foxStudioChapterDragState={id:row.dataset.studioPage,form};
  row.dataset.dragSource='true';
  event.dataTransfer.effectAllowed='move';
  // This payload is ignored on drop; only the internally active row can move.
  event.dataTransfer.setData('text/plain',row.dataset.studioPage);
}
;
function foxStudioChapterDragOver(event){
  const row=event.currentTarget, hold=foxStudioChapterDragState;
  if(!hold||hold.form!==row.closest('form')||row.dataset.studioPage===hold.id||!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  event.preventDefault();
  if(event.dataTransfer)event.dataTransfer.dropEffect='move';
  const bounds=row.getBoundingClientRect();
  const edge=event.clientY<bounds.top+bounds.height/2?'before':'after';
  if(hold.target!==row&&hold.target)delete hold.target.dataset.dropEdge;
  hold.target=row;
  row.dataset.dropEdge=edge;
}
;
function foxStudioChapterDragLeave(event){
  const row=event.currentTarget;
  if(event.relatedTarget instanceof Node&&row.contains(event.relatedTarget))return;
  delete row.dataset.dropEdge;
}
;
function foxStudioChapterDrop(event){
  const row=event.currentTarget, hold=foxStudioChapterDragState;
  if(!hold||hold.form!==row.closest('form'))return;
  event.preventDefault();
  const target=row.dataset.studioPage, bounds=row.getBoundingClientRect();
  const after=(row.dataset.dropEdge||(event.clientY<bounds.top+bounds.height/2?'before':'after'))==='after';
  foxStudioChapterDragClear();
  if(hold.id===target||!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  const pages=foxStudioChapter.pages, from=pages.findIndex(p=>p.id===hold.id), to=pages.findIndex(p=>p.id===target);
  if(from<0||to<0)return;
  const index=to-(from<to?1:0)+(after?1:0);
  if(from===index)return;
  pages.splice(index,0,pages.splice(from,1)[0]);
  foxStudioChapterRefreshPages(hold.form,hold.id,index<from?'up':'down');
  foxStudioChapterStatus(hold.form,'Страница перемещена на позицию '+(index+1)+'.');
}
;
function foxStudioChapterReplacePicker(button){
  if(foxStudioChapterPrivate()&&!foxStudioChapterBusy)
    button.closest('[data-studio-page]')?.querySelector('[data-studio-page-replace]')?.click();
}
;
async function foxStudioChapterReplace(event){
  const input=event.currentTarget,form=input.form,id=input.closest('[data-studio-page]')?.dataset.studioPage;
  const files=[...input.files];input.value='';
  if(!files.length||!foxStudioChapterPrivate()||foxStudioChapterBusy)return;
  const session=foxStudioChapter,prior=session.pages.find(page=>page.id===id);
  if(!prior)return;
  const [file]=files;
  if(files.length!==1||session.pages.reduce((bytes,page)=>bytes+page.bytes,0)-prior.bytes+file.size>foxStudioChapterLimits.bytes){
    foxStudioChapterStatus(form,'Файл не заменён: максимум один файл и 40 МБ на главу.');
    return;
  }
  foxStudioChapterBusy=true;form.setAttribute('aria-busy','true');
  foxStudioChapterStatus(form,'Проверяю новый файл…');
  try{
    const replacement=await foxStudioChapterRead(file,id);
    if(!foxStudioChapterPrivate()||!form.isConnected||foxStudioChapter!==session)return;
    const index=session.pages.indexOf(prior);
    if(index<0)return;
    session.pages[index]=replacement;
    foxStudioChapterRefreshPages(form,id,'replace');
    foxStudioChapterStatus(form,'Файл страницы '+(index+1)+' заменён в форме. Чтобы записать изменения, сохраните черновик.');
  }catch(error){foxStudioChapterStatus(form,'Файл не заменён. '+error.message);}
  finally{foxStudioChapterBusy=false;form.removeAttribute('aria-busy');}
}
;
async function foxStudioChapterRead(file,id){
  const type=file.type||({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[file.name.split('.').at(-1).toLowerCase()]);
  const name=String(file.name||'Страница').slice(0,200);
  if(!file.size||file.size>foxStudioChapterLimits.file||!Object.hasOwn(foxStudioChapterFormats,type))throw Error(name+': допустимы только PNG, JPEG и WebP от 1 байта до 10 МБ.');
  const raw=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(Error('Не удалось прочитать '+name+'.'));r.readAsDataURL(file);});
  const payload=String(raw).split(',')[1]||'';
  const src='data:'+type+';base64,'+payload;
  if(!fx43Media.test(src)||foxIdentifyMedia(src)!==type)throw Error(name+': содержимое не соответствует заявленному формату.');
  const image=new Image();image.src=src;
  try{await image.decode();}catch {throw Error(name+': файл не удалось декодировать.');}
  const {naturalWidth:width,naturalHeight:height}=image;
  if(!width||!height||width>8192||height>8192||width*height>foxStudioChapterLimits.pixels)throw Error(name+': слишком большое изображение.');
  return {id:id||'pg-'+uid(),name,src,width,height,bytes:file.size};
}
;
async function foxStudioChapterUpload(event){
  const input=event.currentTarget, form=input.form, files=[...input.files];
  input.value='';
  if(!files.length||!foxStudioChapterAllowed()||foxStudioChapterBusy)return;
  if(files.length+foxStudioChapter.pages.length>foxStudioChapterLimits.count||
    files.reduce((total,file)=>total+file.size,foxStudioChapter.pages.reduce((total,page)=>total+page.bytes,0))>foxStudioChapterLimits.bytes){
    foxStudioChapterStatus(form,'Пакет не добавлен: максимум 100 страниц и 40 МБ на главу.');
    return;
  }
  foxStudioChapterBusy=true;form.setAttribute('aria-busy','true');
  foxStudioChapterStatus(form,'Проверяю файлы…');
  try{
    const batch=[];
    for(const file of files)batch.push(await foxStudioChapterRead(file));
    if(!foxStudioChapterAllowed()||!form.isConnected)return;
    foxStudioChapter.pages.push(...batch);
    form.dataset.dirty='true';
    form.querySelector('[data-studio-chapter-pages]').innerHTML=foxStudioChapterPageRows();
    foxStudioChapterStatus(form,'Добавлено страниц: '+batch.length+'. Всего: '+foxStudioChapter.pages.length+'.');
  }catch(error){foxStudioChapterStatus(form,'Пакет не добавлен. '+error.message);}
  finally{foxStudioChapterBusy=false;form.removeAttribute('aria-busy');}
}
;
function foxStudioChapterShowPreview(mode,index){
  if(!foxStudioChapterAllowed()||!foxStudioChapterPreview)return;
  const c=foxStudioChapterPreview, n=mode==='guest'&&c.access!=='free'?c.previewPages:c.pages.length;
  const i=Math.max(0,Math.min(n-1,index)), src=c.pages[i];
  modal(`<div class="fox-studio-preview"><h2>Предпросмотр главы</h2><p>Ничего не сохранено и не опубликовано.</p>
    <h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p><div class="actions">
    <button type="button" class="btn outline" aria-pressed="${mode==='guest'}" onclick="foxStudioChapterShowPreview('guest',0)">Вид гостя</button>
    <button type="button" class="btn outline" aria-pressed="${mode==='editor'}" onclick="foxStudioChapterShowPreview('editor',0)">Все страницы для редактора</button>
    ${typeof foxStudioOpenReaderPreview==='function'?`<button type="button" class="btn" onclick="foxStudioOpenReaderPreview('${mode}')">Открыть в читалке</button>`:''}</div>
    ${c.studioCoverName?`<figure><img src="${safeimg(c.image)}" alt="Публичная обложка"><figcaption>Обложка не входит в число страниц фрагмента.</figcaption></figure>`:''}
    ${n?`<p>Страница ${i+1} из ${n}${n<c.pages.length?' доступных · всего '+c.pages.length:''}</p><img src="${safeimg(src)}" alt="Страница ${i+1}"><div class="actions">
    <button type="button" class="btn outline" ${i?'':'disabled'} onclick="foxStudioChapterShowPreview('${mode}',${i-1})">Предыдущая</button>
    <button type="button" class="btn outline" ${i+1<n?'':'disabled'} onclick="foxStudioChapterShowPreview('${mode}',${i+1})">Следующая</button></div>`:'<p>У гостя нет доступных страниц.</p>'}</div>`,true);
}
;
async function foxStudioChapterSubmit(event){
  event.preventDefault();
  if(!foxStudioChapterAllowed()||foxStudioChapterBusy)return;
  const form=event.currentTarget, data=new FormData(form), action=event.submitter?.value||'draft';
  if(!['draft','publish','schedule','preview'].includes(action))return;
  const title=foxStudioChapterText(data,'title'), desc=foxStudioChapterText(data,'desc'),series=foxStudioChapterText(data,'series');
  const volume=Number(data.get('volume')),chapterNumber=Number(data.get('chapterNumber')),availability=data.get('access'),tier=data.get('tier')||'BASIC';
  const cost=Number(data.get('price')), count=Number(data.get('previewPages')),hero=data.get('hero'),direction=data.get('direction');
  const pages=foxStudioChapter.pages;
  if(!title||title.length>120||!series||series.length>120||!desc||desc.length>4000||
    !Number.isInteger(volume)||volume<1||volume>999||!Number.isInteger(chapterNumber)||chapterNumber<1||chapterNumber>9999||
    !['free','paid','club'].includes(availability)||!['ltr','rtl'].includes(direction)||!['BASIC','PREMIUM','VIP'].includes(tier)||
    (hero&&!heroes.some(h=>h[0]===hero))){
    foxStudioChapterStatus(form,'Проверьте название, описание, серию и номера главы и тома.');return;
  }
  if(availability==='paid'&&(!Number.isFinite(cost)||cost<.01||cost>999999||Math.abs(cost*100-Math.round(cost*100))>1e-6)){
    foxStudioChapterStatus(form,'Укажите цену тестовой покупки от 0,01 до 999 999 ₽.');return;
  }
  if(availability!=='free'&&(!Number.isInteger(count)||count<0||count>pages.length)){
    foxStudioChapterStatus(form,'Число публичных страниц не должно превышать число загруженных.');return;
  }
  if(!pages.length&&action!=='draft'){foxStudioChapterStatus(form,'Добавьте хотя бы одну страницу.');return;}
  const draftId=foxStudioChapter.id, scheduled=action==='schedule', publish=action==='publish';
  const dateText=foxStudioChapterText(data,'release'), release=new Date(dateText);
  if(scheduled&&(!Number.isFinite(release.getTime())||foxStudioLocalDate(release)!==dateText||release.getTime()<=Date.now())){
    foxStudioChapterStatus(form,'Укажите будущие дату и время выхода главы.');return;
  }
  if((publish||scheduled)&&foxChapterReleaseConflict({id:draftId,series,volume,chapterNumber},true)){
    foxStudioChapterStatus(form,'В этой серии уже есть выпуск или запланированная глава с таким томом и номером.');return;
  }
  const prior=foxStudioChapterDraft(foxStudioChapter.id), id=prior?.id||'chapter-'+uid(),now=Date.now();
  if((foxStudioChapter.id&&!prior)||byId(id)||isOwned(id)){foxStudioChapterStatus(form,'Сохранённое издание нельзя изменить в этой форме.');return;}
  const free=availability==='free',previewPages=free?pages.length:count,cover=foxStudioChapter.cover;
  if(cover&&foxStudioCoverUsesClosedPage(cover.src,pages.map(row=>row.src),previewPages)){
    foxStudioChapterStatus(form,'Для публичной обложки нельзя использовать закрытую страницу главы.');return;
  }
  const coverPublic=!!cover||free||previewPages>0;
  const relatedIds=[...new Set(data.getAll('foxRelatedArt'))].filter(id=>{
    const item=byId(id);return item&&recordKind(item)==='arts';
  });
  if(relatedIds.length>12){foxStudioChapterStatus(form,'Выберите не более 12 связанных артов.');return;}
  const chapter={id,kind:'chapters',title,desc,series,volume,chapterNumber,direction,hero,heroes:hero?[hero]:[],access:availability,tier,
    club:availability==='club',price:availability==='paid'?cost:0,previewPages,coverPublic,
    image:cover?.src||(previewPages?pages[0]?.src:'')||A.comic,
    ...(cover?{studioCoverName:cover.name}:{}),spoiler:data.has('chapterSpoiler'),relatedIds,
    pages:pages.map(p=>p.src),pageIds:pages.map(p=>p.id),pageSizes:pages.map(({width,height})=>({width,height})),
    studioPageNames:pages.map(p=>p.name),studioPageBytes:pages.map(p=>p.bytes),createdAt:prior?.createdAt||now,updatedAt:now};
  if(action==='preview'){foxStudioChapterPreview=chapter;foxStudioChapterStatus(form,'Предпросмотр не меняет базу.');foxStudioChapterShowPreview('guest',0);return;}
  foxStudioChapterBusy=true;form.setAttribute('aria-busy','true');
  try{
    const ok=await commitV4(()=>{
      if((publish||scheduled)&&foxChapterReleaseConflict(chapter,true))throw Error('Номер главы уже занят.');
      if(byId(id)||isOwned(id)||(draftId&&!foxStudioChapterDraft(id)))throw Error('Версия главы уже изменилась.');
      S.studioChapterDrafts=(S.studioChapterDrafts||[]).filter(c=>c.id!==id);
      if(publish){
        S.chapters.unshift({...chapter,status:'published',draft:false,publishedAt:now,date:new Date(now).toLocaleDateString('ru-RU')});
      }else S.studioChapterDrafts.unshift({...chapter,status:scheduled?'scheduled':'draft',draft:true,...(scheduled?{releaseAt:release.toISOString()}:{})});
      foxStudioAuditAdd(publish?'Глава опубликована локально':scheduled?'Запланирована глава':'Сохранён черновик главы',id,title);
    });
    if(!ok){foxStudioChapterStatus(form,'Не удалось сохранить главу. Форма не сброшена.');return;}
    foxStudioChapter=publish?{id:'',pages:[],cover:null}:{id,pages,cover};
    foxStudioChapterPreview=null;
    if(!foxStudioChapterAllowed())return;
    render(false);
    const next=document.getElementById('fox-studio-chapter-form');
    foxStudioChapterStatus(next,publish?'Глава опубликована только в этой копии FOXIE.':scheduled?'Глава запланирована. Страницы закрыты до выхода.':'Черновик главы сохранён.');
    document.getElementById('fox-studio-chapter-heading')?.focus({preventScroll:true});
  }finally{foxStudioChapterBusy=false;form.removeAttribute('aria-busy');}
}
;
function foxStudioArtIsDraft(item){
  return item?.studioArtSource===foxStudioArtMarker&&item.draft===true&&['draft','scheduled'].includes(item.status)&&!item.archived&&!isOwned(item.id);
}
;
function foxStudioArtDraft(id){
  const draft=foxContentRepository.studioDraft('arts',id);
  return foxStudioArtIsDraft(draft)?draft:undefined;
}
;
function foxStudioArtWorkbench(){
  if(!foxStudioArtAllowed())return '';
  const item=foxStudioArtDraft(foxStudioArtEditing);
  const drafts=(S.studioArtDrafts||[]).filter(foxStudioArtIsDraft);
  const options=(pairs,v)=>pairs.map(([value,label])=>`<option value="${esc(value)}"${value===v?' selected':''}>${esc(label)}</option>`).join('');
  return `<section class="fox-studio-workspace fox-studio-art-workbench panel" aria-labelledby="fox-studio-art-heading">
    <header><div><h2 id="fox-studio-art-heading">${item?'Редактировать черновик арта':'Новый арт'}</h2><p>Оригинал и публичное превью хранятся отдельно. Повторно загруженный файл с тем же содержимым не занимает дополнительное место. Публикация действует только в этой копии FOXIE.</p></div><button class="btn outline" type="button" onclick="foxStudioArtEdit()">Новый черновик арта</button></header>
    <div class="fox-studio-art-columns"><form id="fox-studio-art-form" enctype="multipart/form-data" oninput="this.dataset.dirty='true'" onsubmit="foxStudioArtSubmit(event)">
      <label class="field">Название арта<input id="fox-studio-art-title" name="title" maxlength="120" required value="${esc(item?.title||'')}"></label>
      <label class="field">Описание арта<textarea name="desc" maxlength="2400" rows="4">${esc(item?.desc||'')}</textarea></label>
      <div class="fox-studio-art-fields">
        <label class="field">Героиня арта<select name="hero">${options([['','Без героини'],...foxListMap(h=>[h[1],h[0]])],item?.characterIds?.[0]||'')}</select></label>
        <label class="field">Коллекция арта<input name="collection" maxlength="80" placeholder="Например, Ночной город" value="${esc(item?.collectionId||'')}"></label>
      </div>
      <label class="field">Теги арта<input name="tags" maxlength="360" placeholder="Через запятую" value="${esc((item?.tags||[]).join(', '))}"></label>
      <div class="fox-studio-art-fields">
        <label class="field">Доступ к арту<select name="access" onchange="foxStudioArtRights(this.form)">${options(foxStudioArtModes,item?.access||'free')}</select></label>
        <label class="field" data-art-right="paid" ${item?.access==='paid'?'':'hidden'}>Тестовая цена, ₽<input name="price" type="number" min="1" max="999999" step="1" value="${esc(item?.price||'')}" ${item?.access==='paid'?'':'disabled'}></label>
        <label class="field" data-art-right="club" ${item?.access==='club'?'':'hidden'}>Минимальный тариф<select name="tier" ${item?.access==='club'?'':'disabled'}>${options(foxStudioArtTiers.map(t=>[t,t]),item?.tier||'BASIC')}</select></label>
      </div>
      <label class="field">Дата выхода арта (местное время)<input name="release" type="datetime-local" value="${item?.releaseAt?esc(foxStudioLocalDate(item.releaseAt)):''}"><small>Нужна только для расписания. До выбранного времени файлы недоступны читателям.</small></label>
      <label class="field">Файл оригинала<input name="original" type="file" accept="image/png,image/jpeg,image/webp,image/gif"><small>${item?.original?'Оригинал сохранён; оставьте поле пустым, чтобы не менять.':'PNG, JPEG, WebP или GIF, до 10 МБ.'}</small></label>
      <label class="field">Файл публичного превью<input name="preview" type="file" accept="image/png,image/jpeg,image/webp"><small>${item?.preview?'Превью сохранено; оставьте поле пустым, чтобы не менять.':'Статичное изображение, до 4 МБ и 1200 пикселей по длинной стороне.'}</small></label>
      <div class="actions"><button class="btn outline" type="submit" name="action" value="preview">Предпросмотр арта</button><button class="btn outline" type="submit" name="action" value="draft">${item?.status==='scheduled'?'Снять арт с расписания':'Сохранить черновик арта'}</button><button class="btn outline" type="submit" name="action" value="schedule">Запланировать арт</button><button class="btn" type="submit" name="action" value="publish">Опубликовать арт локально</button></div>
      <p data-art-status role="status"></p></form>
    <aside class="fox-studio-drafts" aria-label="Черновики артов"><h3>Черновики и расписание · ${drafts.length}</h3>
      ${drafts.map(a=>`<button class="link" type="button" data-art-id="${esc(a.id)}"${a.id===item?.id?' aria-current="true"':''} onclick="foxStudioArtEdit(this.dataset.artId)">${esc(a.title)}</button>${a.status==='scheduled'?`<small>Запланировано · ${esc(foxStudioLocalDate(a.releaseAt).replace('T',' '))}</small>`:''}`).join('')||'<p>Черновиков пока нет.</p>'}
    </aside></div>${foxStudioArtShelf()}</section>`;
}
;
function foxStudioArtRights(form){
  for(const field of form.querySelectorAll('[data-art-right]')){
    const yes=field.dataset.artRight===form.elements.access.value;
    field.hidden=!yes;
    field.querySelector('input,select').disabled=!yes;
  }
}
;
async function foxStudioArtFile(file,preview=false){
  if(!file?.name)return null;
  const allowed=preview?/^image\/(png|jpeg|webp)$/:/^image\/(png|jpeg|webp|gif)$/;
  const limit=preview?4:10;
  if(!allowed.test(file.type)||!file.size||file.size>limit*1024*1024)throw Error(preview?'Превью: PNG, JPEG или WebP до 4 МБ.':'Оригинал: PNG, JPEG, WebP или GIF до 10 МБ.');
  const data=await new Promise((ok,no)=>{
    const reader=new FileReader();
    reader.onload=()=>ok(reader.result);reader.onerror=()=>no(Error('Не удалось прочитать файл.'));
    reader.readAsDataURL(file);
  });
  if(!foxIdentifyMedia(data))throw Error('Содержимое файла не соответствует формату.');
  const dimensions=foxRasterDimensions(data), edge=preview?1200:8192;
  const sizeError=preview?'Уменьшите публичное превью до 1200 пикселей по длинной стороне.':'Оригинал должен быть не больше 8192 × 8192 пикселей.';
  if(dimensions&&Math.max(...dimensions)>edge)throw Error(sizeError);
  const image=new Image();image.src=data;
  try {await image.decode();}catch {throw Error('Файл не является читаемым изображением.');}
  const width=image.naturalWidth,height=image.naturalHeight;
  if(!width||!height||Math.max(width,height)>edge)throw Error(sizeError);
  if(preview&&file.type!=='image/jpeg'){
    const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer), view=new DataView(buffer);
    const png=file.type==='image/png';
    for(let i=png?8:12;i+8<=bytes.length;){
      const size=view.getUint32(i+(png?0:4),!png), offset=i+(png?4:0);
      const kind=String.fromCharCode(...bytes.slice(offset,offset+4));
      if(kind==='acTL'||kind==='ANIM'||kind==='ANMF')throw Error('Для публичного превью выберите статичное изображение.');
      i+=png?12+size:8+size+(size%2);
    }
  }
  return {data,width,height};
}
;
async function foxStudioArtSubmit(event){
  event.preventDefault();
  if(!foxStudioArtAllowed()||foxStudioArtBusy)return;
  const form=event.currentTarget,status=form.querySelector('[data-art-status]'),action=event.submitter?.value||'draft';
  if(!['draft','preview','publish','schedule'].includes(action))return;
  const fields=new FormData(form), prior=foxStudioArtDraft(foxStudioArtEditing);
  const field=key=>String(fields.get(key)||'').trim();
  const title=field('title'),desc=field('desc'),collection=field('collection'),hero=heroes.find(h=>h[1]===field('hero'));
  const tags=[...new Set(field('tags').split(',').map(t=>t.trim()).filter(Boolean))];
  const access=field('access'), price=access==='paid'?Number(field('price')):0, tier=field('tier');
  if(!title||title.length>120||desc.length>2400||collection.length>80||tags.length>16||tags.some(t=>t.length>48)||!foxStudioArtModes.some(([key])=>key===access)||field('hero')&&!hero){
    status.textContent='Проверьте название, длину описания, коллекцию и теги (до 16 тегов, до 48 знаков каждый).';return;
  }
  if(access==='paid'&&(!Number.isInteger(price)||price<1||price>999999)||access==='club'&&!foxStudioArtTiers.includes(tier)){
    status.textContent='Укажите целую тестовую цену от 1 до 999 999 ₽ или допустимый минимальный тариф.';return;
  }
  const scheduled=action==='schedule', publishing=action==='publish'||scheduled;
  const dateText=field('release'),release=new Date(dateText);
  if(scheduled&&(!Number.isFinite(release.getTime())||foxStudioLocalDate(release)!==dateText||release.getTime()<=Date.now())){
    status.textContent='Укажите будущие дату и время выхода арта.';return;
  }
  foxStudioArtBusy=true;
  const buttons=[...form.querySelectorAll('button[type=submit]')];
  for(const b of buttons)b.disabled=true;
  form.setAttribute('aria-busy','true');status.textContent='Проверяю файлы…';
  try{
    const originalFile=await foxStudioArtFile(fields.get('original'));
    const previewFile=await foxStudioArtFile(fields.get('preview'),true);
    if(!foxStudioArtAllowed()||!form.isConnected)return;
    const original=originalFile?.data||prior?.original||'', preview=previewFile?.data||prior?.preview||'';
    const separatePreview=preview&&preview!==original;
    if(publishing&&!original)throw Error('Перед публикацией загрузите оригинал.');
    if(publishing&&access!=='free'&&!separatePreview)throw Error('Для ограниченного доступа загрузите отдельное публичное превью, отличное от оригинала.');
    const publicPoster=separatePreview?preview:access==='free'?original:'';
    if(action==='preview'){
      buttons.forEach(b=>b.disabled=false);event.submitter?.focus({preventScroll:true});
      status.textContent='Предпросмотр не меняет базу.';
      modal(`<div class="fox-studio-art-preview"><h2>Публичный предпросмотр арта</h2><p>Ничего не сохранено и не опубликовано.</p>${publicPoster?img(publicPoster,title):'<p>Без публичного превью карточка покажет заглушку.</p>'}<h3>${esc(title)}</h3><p>${esc(foxStudioArtModes.find(([k])=>k===access)[1])}${access==='paid'?' · '+esc(money(price)):access==='club'?' · '+esc(tier):''}${hero?' · '+esc(hero[0]):''}</p>${collection?'<p>'+esc(collection)+'</p>':''}<p>${esc(desc)}</p></div>`,true);
      return;
    }
    const now=Date.now(),draft=action!=='publish';
    const entry={
      studioArtSource:foxStudioArtMarker, id:prior?.id||uid(), title,desc,hero:hero?.[0]||'',
      characterIds:hero?[hero[1]]:[], tags, collectionId:collection, access,price,
      ...(access==='club'?{club:true,tier}:{}), original,preview,
      image:publicPoster,width:originalFile?.width||prior?.width||0,height:originalFile?.height||prior?.height||0,
      draft,status:scheduled?'scheduled':draft?'draft':'published',createdAt:prior?.createdAt||now,updatedAt:now,
      ...(scheduled?{releaseAt:release.toISOString()}:draft?{}:{publishedAt:now}),
    };
    if(prior&&foxStudioArtDraft(prior.id)!==prior)throw Error('Черновик изменился. Откройте актуальную версию.');
    const ok=await commitV4(()=>{
      S.studioArtDrafts??=[];
      const index=prior?S.studioArtDrafts.findIndex(a=>a===prior&&foxStudioArtIsDraft(a)):-1;
      if(prior&&index<0)throw Error('Черновик больше недоступен для редактирования.');
      if(byId(entry.id)||isOwned(entry.id))throw Error('Этот идентификатор уже занят опубликованным материалом.');
      if(draft){
        if(index<0)S.studioArtDrafts.unshift(entry);
        else S.studioArtDrafts[index]=entry;
      }else{
        if(index>=0)S.studioArtDrafts.splice(index,1);
        S.arts.unshift(entry);
      }
      foxStudioAuditAdd(scheduled?'Запланирован арт':draft?'Сохранён черновик арта':'Арт опубликован локально',entry.id,entry.title);
    });
    if(!ok){
      const feedback=document.querySelector('#fox-studio-art-form [data-art-status]');
      if(feedback)feedback.textContent=form.isConnected?'Не удалось сохранить арт. Проверьте хранилище и повторите.':'Не удалось сохранить арт. Несохранённые поля сброшены; ранее сохранённый черновик не изменён.';
      return;
    }
    foxStudioArtEditing=draft?entry.id:'';
    if(!foxStudioArtAllowed()||!form.isConnected)return;
    render(false);
    const feedback=document.querySelector('#fox-studio-art-form [data-art-status]');
    if(feedback)feedback.textContent=scheduled?'Арт запланирован. Файлы закрыты до выхода.':draft?'Черновик арта сохранён.':'Арт опубликован в этой копии FOXIE.';
    document.getElementById('fox-studio-art-title')?.focus({preventScroll:true});
  }catch(error){status.textContent=error.message||'Не удалось обработать арт.';}
  finally{foxStudioArtBusy=false;form.removeAttribute('aria-busy');buttons.forEach(b=>b.disabled=false);}
}
;
function foxStudioArtShelfRows(){
  const local=(S.studioArtDrafts||[]).filter(foxStudioArtIsDraft);
  const known=new Set(S.arts.map(a=>a.id));
  const rows=[...S.arts,...local,...(S.archive||[]).filter(a=>a.kind==='arts'&&!known.has(a.id))];
  const {q,status,access}=foxStudioArtShelfFilter;
  const tokens=q.toLocaleLowerCase('ru').replace(/ё/g,'е').trim().split(/\s+/).filter(Boolean);
  return rows.filter(a=>{
    const rights=a.club?'club':a.access||'free';
    if(status!=='all'&&foxStudioArtStatus(a)!==status||access!=='all'&&access!==rights)return false;
    const names=foxShownHeroes.filter(h=>foxHeroLinked(a,h)).flatMap(h=>h.slice(0,2));
    const search=[a.id,a.title,a.desc,a.hero,a.collectionId,...names,...foxStudioArtShelfValues(a.tags),...foxStudioArtShelfValues(a.heroes),...foxStudioArtShelfValues(a.collection),...foxStudioArtShelfValues(a.collectionIds)].join(' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
    return tokens.every(token=>search.includes(token));
  });
}
;
function foxStudioArtShelfOptions(pairs,value){
  return pairs.map(([key,label])=>`<option value="${esc(key)}"${key===value?' selected':''}>${esc(label)}</option>`).join('');
}
;
function foxStudioArtShelf(){
  const f=foxStudioArtShelfFilter;
  return `<section class="fox-studio-art-shelf" aria-labelledby="fox-studio-art-shelf-heading">
    <h3 id="fox-studio-art-shelf-heading">Управление галереей</h3>
    <p>Меняйте карточки текущей галереи без замены файлов, цен и уже выданных покупок.</p>
    <div class="fox-studio-art-tools">
      <label class="field">Поиск по галерее Studio<input type="search" value="${esc(f.q)}" maxlength="160" oninput="foxStudioArtShelfUpdate('q',this.value)" placeholder="Название, героиня, коллекция, тег"></label>
      <label class="field">Статус арта<select onchange="foxStudioArtShelfUpdate('status',this.value)">${foxStudioArtShelfOptions(foxStudioArtShelfStates,f.status)}</select></label>
      <label class="field">Доступ в каталоге<select onchange="foxStudioArtShelfUpdate('access',this.value)">${foxStudioArtShelfOptions([['all','Любой'],...foxStudioArtModes],f.access)}</select></label>
    </div>
    <div id="fox-studio-art-results">${foxStudioArtShelfResults()}</div>
  </section>`;
}
;
function foxStudioArtShelfResults(){
  const rows=foxStudioArtShelfRows(), f=foxStudioArtShelfFilter, size=16;
  f.offset=Math.min(f.offset,Math.max(0,Math.floor((rows.length-1)/size)*size));
  const owner=foxStudioRole==='owner';
  const markup=rows.slice(f.offset,f.offset+size).map(a=>{
    const state=foxStudioArtStatus(a), stateLabel=foxStudioArtShelfStates.find(([k])=>k===state)[1];
    const draft=foxStudioArtIsDraft(a), live=state==='published';
    const rights=a.club?'club':a.access||'free';
    const restore=state==='archive'&&(S.archive||[]).some(record=>record===a);
    const poster=live?foxArtPublicPoster(a):'';
    const id=esc(a.id);
    return `<article class="fox-studio-art-shelf-row">
      ${poster?img(poster,''):'<span class="fox-studio-art-placeholder" aria-hidden="true">◇</span>'}
      <div><strong>${esc(a.title||a.id)}</strong><small>${esc([stateLabel,foxStudioArtModes.find(([k])=>k===rights)?.[1],a.hero,a.collectionId].filter(Boolean).join(' · '))}</small></div>
      <div class="actions">
        ${draft?`<button class="btn outline small" type="button" data-art-id="${id}" onclick="foxStudioArtEdit(this.dataset.artId)" aria-label="Открыть черновик: ${esc(a.title)}">Открыть черновик</button>`:
          live?`<button class="btn outline small" type="button" data-art-id="${id}" onclick="foxStudioArtMetaOpen(this.dataset.artId)" aria-label="Изменить карточку: ${esc(a.title)}">Изменить карточку</button>`:''}
        ${owner&&(live||restore)?`<button class="btn outline small" type="button" data-art-id="${id}" data-art-archive="${restore?'restore':'archive'}" onclick="foxStudioArtArchiveFromShelf(this)" aria-label="${restore?'Восстановить':'В архив'}: ${esc(a.title)}">${restore?'Восстановить':'В архив'}</button>`:''}
      </div></article>`;
  }).join('');
  return `<p role="status">Найдено: ${rows.length}</p>${markup||'<p>Нет артов по этим условиям.</p>'}
    ${rows.length>size?`<div class="actions"><button class="btn outline small" type="button" ${f.offset===0?'disabled':''} onclick="foxStudioArtShelfUpdate('page',-1)">Предыдущие арты</button><span>${f.offset+1}–${Math.min(rows.length,f.offset+size)} из ${rows.length}</span><button class="btn outline small" type="button" ${f.offset+size>=rows.length?'disabled':''} onclick="foxStudioArtShelfUpdate('page',1)">Следующие арты</button></div>`:''}`;
}
;
function foxStudioArtShelfRefresh(){
  const results=document.getElementById('fox-studio-art-results');
  if(results)results.innerHTML=foxStudioArtShelfResults();
}
;
function foxStudioArtShelfUpdate(key,value){
  if(!foxStudioArtAllowed())return;
  const f=foxStudioArtShelfFilter;
  if(key==='page'){
    f.offset=Math.max(0,f.offset+(value>0?16:-16));foxStudioArtShelfRefresh();
    const results=document.getElementById('fox-studio-art-results');
    const control=[...(results?.querySelectorAll('button:not(:disabled)')||[])].find(el=>el.getAttribute('onclick')?.includes("'page',"));
    control?.focus({preventScroll:true});return;
  }
  if(key==='q')f.q=String(value).slice(0,160);
  else if(key==='status'&&foxStudioArtShelfStates.some(([k])=>k===value))f.status=value;
  else if(key==='access'&&(value==='all'||foxStudioArtModes.some(([k])=>k===value)))f.access=value;
  else return;
  f.offset=0;foxStudioArtShelfRefresh();
}
;
async function foxStudioArtArchiveFromShelf(button){
  if(!foxStudioArtAllowed()||foxStudioRole!=='owner'||foxStudioArtBusy||!foxStudioMayLeaveEditor())return;
  const id=button.dataset.artId, mode=button.dataset.artArchive;
  if(mode==='restore'&&(S.archive||[]).some(a=>a.id===id&&a.kind==='arts'))await restoreV4(id);
  else if(mode==='archive'&&S.arts.some(a=>a.id===id&&foxPublic(a)))await deleteItem(id);
  if(!foxStudioArtAllowed()||button.isConnected)return;
  const next=[...document.querySelectorAll('#fox-studio-art-results [data-art-id]')].find(e=>e.dataset.artId===id);
  (next||document.querySelector('.fox-studio-art-tools input'))?.focus({preventScroll:true});
}
;
function foxStudioArtMetaOpen(id){
  if(!foxStudioArtAllowed()||foxStudioArtBusy)return;
  const a=S.arts.find(a=>a.id===id&&foxPublic(a));
  if(!a)return;
  const poster=foxArtPublicPoster(a);
  modal(`<h2>Карточка арта в галерее</h2><p>Это изменения текста и категорий. Файлы, цена и существующие покупки не меняются.</p>
    ${poster?`<div class="fox-studio-art-meta-poster">${img(poster,a.title)}</div>`:''}
    <form class="fox-studio-art-meta" data-art-id="${esc(id)}" onsubmit="foxStudioArtMetaSave(event)">
      <label class="field">Название карточки<input name="title" maxlength="120" required value="${esc(a.title)}"></label>
      <label class="field">Описание карточки<textarea name="desc" maxlength="2400" rows="4">${esc(a.desc||'')}</textarea></label>
      <label class="field">Основная коллекция<input name="collection" maxlength="80" value="${esc(a.collectionId||'')}"></label>
      <label class="field">Теги карточки<input name="tags" maxlength="360" value="${esc(foxStudioArtShelfValues(a.tags).join(', '))}"></label>
      <fieldset><legend>Героини карточки</legend>${foxListMap(h=>`<label><input type="checkbox" name="hero" value="${esc(h[1])}" ${foxHeroLinked(a,h)?'checked':''}> ${esc(h[0])}</label>`).join('')}</fieldset>
      <div class="actions"><button class="btn" type="submit">Сохранить карточку</button><button class="btn outline" type="button" onclick="closeModal()">Отмена</button></div>
      <p role="status"></p>
    </form>`,true);
}
;
async function foxStudioArtMetaSave(event){
  event.preventDefault();
  if(!foxStudioArtAllowed()||foxStudioArtBusy)return;
  const form=event.currentTarget,fields=new FormData(form),status=form.querySelector('[role=status]'),id=form.dataset.artId;
  const a=S.arts.find(a=>a.id===id&&foxPublic(a));
  if(!a)return;
  const val=k=>String(fields.get(k)||'').trim();
  const title=val('title'),desc=val('desc'),collection=val('collection');
  const tags=[...new Set(val('tags').split(',').map(t=>t.trim()).filter(Boolean))];
  if(!title||title.length>120||desc.length>2400||collection.length>80||tags.length>16||tags.some(t=>t.length>48)){status.textContent='Проверьте длину полей. Допустимо до 16 тегов, каждый до 48 знаков.';return;}
  const desired=fields.getAll('hero'), selected=foxShownHeroes.filter(h=>desired.includes(h[1]));
  const known=heroes.flatMap(h=>h.slice(0,3)).map(v=>v.toLowerCase());
  const unknown=values=>foxStudioArtShelfValues(values).filter(v=>!known.includes(v.toLowerCase()));
  const heroChanged=heroes.some(h=>foxHeroLinked(a,h)!==desired.includes(h[1]));
  const main=selected.find(h=>h[0]===a.hero)||selected[0];
  const submit=form.querySelector('button[type=submit]');
  submit.disabled=true;foxStudioArtBusy=true;status.textContent='Сохраняю…';
  try{
    if(!await commitV4(()=>{
      if(!S.arts.includes(a)||!foxPublic(a))throw Error('Карточка больше недоступна для изменений.');
      Object.assign(a,{title,desc,collectionId:collection,tags});
      if(heroChanged)Object.assign(a,{hero:main?.[0]||unknown(a.hero)[0]||'',characterIds:[...unknown(a.characterIds),...selected.map(h=>h[1])],heroes:[...unknown(a.heroes),...selected.map(h=>h[0])]});
      foxStudioAuditAdd('Обновлена карточка арта',id,title);
    })){status.textContent='Не удалось сохранить карточку.';return;}
    if(!form.isConnected||!foxStudioArtAllowed())return;
    closeModal();foxStudioArtShelfRefresh();
    const control=[...document.querySelectorAll('#fox-studio-art-results [data-art-id]')].find(e=>e.dataset.artId===id);
    (control||document.querySelector('.fox-studio-art-tools input'))?.focus({preventScroll:true});
    toast('Карточка арта обновлена.');
  }finally{submit.disabled=false;foxStudioArtBusy=false;}
}
;
function foxStudioMediaLibraryAllowed(){
  return foxStudioCanEdit()&&foxStudioTab==='Медиатека';
}
;
function foxStudioMediaIndex(){
  if(!foxStudioMediaLibraryAllowed())return [];
  const files=new Map();
  const attach=(source,record,state,field,value,label,allowed)=>{
    if(typeof value!=='string'||!fx43Media.test(value))return;
    const canonical=foxCanonicalMediaKey(value);
    let file=files.get(canonical);
    if(!file){
      const offset=canonical.indexOf(',');
      file={source:canonical,mime:canonical.slice(5,canonical.indexOf(';')),
        bytes:Math.floor((canonical.length-offset-1)*3/4)-(canonical.endsWith('==')?2:canonical.endsWith('=')?1:0),refs:[],allowed:true};
      files.set(canonical,file);
    }
    const raw=typeof record.id==='string'?record.id:'';
    file.refs.push({source,id:raw,title:record.title||'(Без названия)',state,field,label});
    file.allowed&&=allowed;
  };
  const walk=(record,source,isPrivate=false)=>{
    if(!record||!['arts','chapters','posts'].includes(source))return;
    const state=record.archived||record.status==='archived'?'archive':
      record.status==='scheduled'&&!foxPublic(record)?'planned':isPrivate||!foxPublic(record)?'draft':'public';
    const restricted=record.club||record.access==='club'||record.access==='paid'||Number(record.price)>0;
    const publicPoster=state==='public';
    const put=(field,label,allowed)=>attach(source,record,state,field,record[field],label,allowed);
    if(source==='arts'){
      const preview=record.preview;
      put('image','Обложка',publicPoster&&(!restricted||!!preview&&record.image===preview&&preview!==record.original));
      put('preview','Превью',publicPoster&&(!restricted||preview!==record.original));
      put('original','Оригинал',publicPoster&&!restricted);
      put('poster','Постер',publicPoster&&(!restricted||record.poster===preview&&preview!==record.original));
      put('media','Медиа',publicPoster&&!restricted);
    }else if(source==='chapters'){
      put('image','Обложка',publicPoster&&(!restricted||record.coverPublic===true));
      (Array.isArray(record.pages)?record.pages:[]).forEach((value,i)=>attach(source,record,state,'page-'+i,value,
        record.studioPageNames?.[i]||'Страница '+(i+1),publicPoster&&(!restricted||i<Number(record.previewPages||0))));
    }else put('image','Обложка поста',publicPoster&&!restricted);
  };
  for(const kind of ['arts','chapters','posts'])for(const item of S[kind]||[])walk(item,kind);
  for(const entry of S.archive||[])walk(entry,entry.kind);
  for(const entry of S.studioArtDrafts||[])walk(entry,'arts',true);
  for(const entry of S.studioChapterDrafts||[])walk(entry,'chapters',true);
  return [...files.values()].sort((a,b)=>a.refs[0].title.localeCompare(b.refs[0].title,'ru')||a.bytes-b.bytes);
}
;
function foxStudioMediaPretty(bytes){
  return bytes<1024?bytes+' Б':bytes<1048576?(bytes/1024).toFixed(1)+' КБ':(bytes/1048576).toFixed(1)+' МБ';
}
;
function foxStudioMediaEscapeText(s){return esc(String(s));}
;
function foxStudioMediaResults(){
  const files=foxStudioMediaIndex();
  const words=foxStudioMediaFilters.query.trim().toLocaleLowerCase('ru').split(/\s+/).filter(Boolean);
  const hits=files.map(file=>({file,match:file.refs.find(ref=>{
    if(foxStudioMediaFilters.state!=='all'&&ref.state!==foxStudioMediaFilters.state)return false;
    if(foxStudioMediaFilters.kind!=='all'&&ref.source!==foxStudioMediaFilters.kind)return false;
    const hay=[ref.title,ref.label,ref.id,file.mime].join(' ').toLocaleLowerCase('ru');
    return words.every(word=>hay.includes(word));
  })})).filter(row=>row.match);
  const page=hits.slice(0,foxStudioMediaLimit);
  foxStudioMediaVisible=page.map(row=>row.file);
  return `<p role="status">Найдено: ${hits.length} из ${files.length} уникальных файлов.</p>
    ${hits.length?`<ul class="fox-studio-media-files">${page.map(({file,match},i)=>{
      const src=foxStudioMediaEscapeText(match.title);
      return `<li class="rowline"><div><strong>${src}</strong><small>${foxStudioMediaEscapeText(file.mime)} · ${foxStudioMediaPretty(file.bytes)} · Ссылок: ${file.refs.length}</small></div>
        <button type="button" class="link" data-studio-media-index="${i}" aria-label="Связи файла: ${src}" onclick="foxStudioMediaConnections(this)">Связи файла</button></li>`;
    }).join('')}</ul>`:'<p>По этим условиям файлов нет.</p>'}
    ${hits.length>foxStudioMediaVisible.length?'<button type="button" class="btn outline" onclick="foxStudioMediaMore(this)">Показать ещё файлы</button>':''}`;
}
;
function foxStudioMediaLibraryPanel(){
  if(!foxStudioMediaLibraryAllowed())return '';
  const options=(set,key)=>Object.entries(set).map(([v,title])=>`<option value="${v}" ${key===v?'selected':''}>${title}</option>`).join('');
  return `<section class="panel fox-studio-media-library"><h2>Медиатека Studio</h2><p>Файлы из артов, глав и постов этой копии FOXIE. Здесь можно проверить связи, не меняя записи и права доступа.</p>
    <div class="actions"><label>Поиск файлов<input name="studio-media-search" maxlength="160" placeholder="Название материала или имя страницы" value="${esc(foxStudioMediaFilters.query)}" oninput="foxStudioMediaFilter('query',this.value)"></label>
    <label>Источник файла<select onchange="foxStudioMediaFilter('kind',this.value)">${options(foxStudioMediaKinds,foxStudioMediaFilters.kind)}</select></label>
    <label>Статус файла<select onchange="foxStudioMediaFilter('state',this.value)">${options(foxStudioMediaStates,foxStudioMediaFilters.state)}</select></label></div>
    <div id="fox-studio-media-results">${foxStudioMediaResults()}</div></section>`;
}
;
function foxStudioMediaFilter(key,value){
  if(!foxStudioMediaLibraryAllowed()||!['query','state','kind'].includes(key))return;
  foxStudioMediaFilters[key]=key==='query'?value.slice(0,160):value;
  foxStudioMediaLimit=40;
  const results=document.getElementById('fox-studio-media-results');
  if(results)results.innerHTML=foxStudioMediaResults();
}
;
function foxStudioMediaMore(button){
  if(!foxStudioMediaLibraryAllowed())return;
  const from=foxStudioMediaVisible.length,focus=document.activeElement===button;
  const results=document.getElementById('fox-studio-media-results');
  if(!results)return;
  foxStudioMediaLimit+=40;
  results.innerHTML=foxStudioMediaResults();
  if(focus)results.querySelectorAll('[data-studio-media-index]')[from]?.focus({preventScroll:true});
}
;
function foxStudioMediaConnections(button){
  if(!foxStudioMediaLibraryAllowed()||!document.querySelector('.fox-studio-media-library')?.contains(button))return;
  const current=foxStudioMediaVisible[Number(button.dataset.studioMediaIndex)];
  if(!current)return;
  // Resolve the identity again; a stale selection cannot show a different file.
  const file=foxStudioMediaIndex().find(candidate=>candidate.source===current.source);
  if(!file){toast('Файл больше не связан с материалом.');return;}
  const canShow=file.allowed&&/^image\/(?:png|jpeg|webp)$/.test(file.mime);
  modal(`<h2>Связи файла</h2><p>${esc(file.mime)} · ${foxStudioMediaPretty(file.bytes)}</p>
    ${canShow?img(file.source,'Публичное превью файла'):'<p>Защищённые, архивные или неподдерживаемые файлы в этом списке не открываются.</p>'}
    <ul>${file.refs.map(ref=>`<li>${esc(ref.title)} · ${esc(ref.label)} · ${foxStudioMediaLabels[ref.state]}</li>`).join('')}</ul>`,true);
}
;
