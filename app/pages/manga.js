function foxMangaSeriesPage(id) {
  const group=foxMangaSeries().find(g=>g.chapters.some(c=>c.id===id));
  if (!group) return page('Серия недоступна','Опубликованные произведения находятся в каталоге.',btn('Каталог манги','manga'));
  const current=group.chapters.find(c=>foxReaderRepository.index(c.id)!=null&&!foxReaderRepository.finished(c.id)&&mrLimit(c)>0);
  const unread=group.chapters.find(c=>!foxReaderRepository.finished(c.id));
  const next=current||unread||group.chapters.find(c=>c.pages?.length)||group.chapters[0], replay=!current&&!unread, followed=foxMangaFollowIds(group).some(id=>(S.seriesFollows||[]).includes(id));
  const caption=current?'Продолжить':!unread?'Перечитать с начала':next===group.chapters[0]?'Открыть первую главу':'Открыть следующую главу';
  return fxShell('',`<section class="fox-manga-detail"><button class="link" onclick="go('manga')">← Каталог манги</button>
    <div class="fox-manga-promo fxpanel">${img(foxMangaCover(group),group.name)}<div><h1>${esc(group.name)}</h1><p>${esc(group.chapters[0].desc)}</p>
    <button class="btn" data-chapter-id="${esc(next.id)}" onclick="openChapter(this.dataset.chapterId${replay?',0':''})">${caption}</button>
    <button class="btn outline" data-series-follow="${esc(group.chapters[0].id)}" aria-pressed="${followed}" onclick="foxMangaFollow(this.dataset.seriesFollow)">${followed?'Вы подписаны':'Подписаться'}</button></div></div>
    ${fxHead('Главы','По томам и порядку чтения')}${group.chapters.map(foxMangaRow).join('')}</section>`);
}
;
function foxMangaPage() {
  const chapters = foxMangaChapters(), free = chapters.find(c=>foxMangaFree(c)&&c.pages?.length);
  const started = foxMangaReadingRows().filter(row=>!row.finished);
  const resumeCount = Math.max(1,Math.ceil(started.length/2)), resumeIndex=(foxMangaState.resume+resumeCount)%resumeCount;
  const recent = [...chapters].sort((a,b)=>fx43Date(b)-fx43Date(a)).slice(0,5);
  const recommended = foxMangaSeries().filter(g=>g.chapters.length);
  const choice=recommended[(foxMangaState.recommended+Math.max(1,recommended.length))%Math.max(1,recommended.length)];
  return fxShell(foxGroupHero('V4-02','FOXIE ORIGINALS','Манга','FOXIE','Оригинальные манга-серии вселенной FOXIE.',
    `<button class="btn" onclick="foxMangaJump('Все тайтлы')">${I('book')} Каталог манги</button><button class="btn outline" onclick="foxMangaJump('Моя библиотека')">Моя библиотека</button>`,
    [['book',foxMangaSeries().filter(g=>g.chapters.length).length+' серий'],['layers',chapters.length+' глав'],['users',heroes.length+' героинь'],['star','Вселенная FOXIE']]),`<div class="fox-manga">
    <section class="fxsection" data-ref="V4-03"><div class="fxhead"><h2>Продолжить чтение</h2><p>Возвращайтесь к сохранённой странице</p><button class="link" onclick="foxMangaJump('Моя библиотека')">Вся библиотека →</button></div>
    <div class="fxresume">${started.length?started.slice(resumeIndex*2,resumeIndex*2+2).map(row=>{
      const c=row.chapter,step=row.position+1,gate=row.locked&&(c.club||c.access==='club');
      return `<div class="fxpanel">${img(foxMangaChapterCover(c),c.title)}<div class="fxrescopy"><h3>${esc(c.series)}</h3><p>${esc(c.title)} · стр. ${step} из ${row.limit||c.pages.length}${gate?' · '+esc(foxMangaAccessLabel(c)):''}</p><progress value="${step}" max="${row.limit||c.pages.length}"></progress><button class="btn small" data-chapter-id="${esc(c.id)}" onclick="${gate?'foxMangaOpenRequiredTier':'openChapter'}(this.dataset.chapterId)">${gate?'Доступ по тарифу '+esc(tierFor(c)):'Продолжить →'}</button>${gate&&mrLimit(c)>0?`<button class="btn small outline" data-chapter-id="${esc(c.id)}" onclick="openChapter(this.dataset.chapterId)">Читать фрагмент</button>`:''}</div></div>`;
    }).join(''):`<div class="fxpanel fox-manga-empty">${img(V3.chapter)}<div class="fxrescopy"><h3>Начните первую историю</h3><p>Здесь появятся главы, которые вы начали читать.</p>${free?`<button class="btn small" onclick="openChapter('${free.id}')">Читать бесплатно</button>`:''}</div></div>`}</div>
    ${resumeCount>1?`<button class="link" onclick="foxMangaSelect('resume',${resumeIndex-1})">‹ Назад</button><button class="link" onclick="foxMangaSelect('resume',${resumeIndex+1})">Вперёд ›</button>`:''}</section>
    <section class="fxsection" id="fox-manga-catalog" tabindex="-1"><div data-ref="V4-04">${fxHead('Каталог манги','Серии, короткие истории и клубные выпуски')}
      <div class="fxbar">${foxMangaTabs.map(tab=>`<button class="filter ${tab===foxMangaState.tab?'active':''}" aria-pressed="${tab===foxMangaState.tab}" onclick="foxMangaSelect('tab','${tab}')">${tab}</button>`).join('')}
      <select aria-label="Сортировка серий" onchange="foxMangaSelect('sort',this.value)">${v2Options(['По каталогу','По новизне','По названию'],foxMangaState.sort)}</select>
      <button class="filter" onclick="foxMangaSelect('layout','${foxMangaState.layout==='grid'?'list':'grid'}')">${foxMangaState.layout==='grid'?'Список':'Сетка'}</button></div></div>
      <div class="fxcatalog fox-manga-${foxMangaState.tab==='Моя библиотека'?'list':foxMangaState.layout}" data-ref="V4-05">${foxMangaState.tab==='Моя библиотека'?foxMangaLibrary():foxMangaFiltered().map(({group,index})=>foxMangaSeriesCard(group,index)).join('')||'<p class="empty">Серий по этому фильтру пока нет.</p>'}</div></section>
    <section class="fox-manga-reader fxpanel" data-ref="V4-06"><div><span class="kicker">FOXIE READER</span><h2>Профессиональный<br><em>читатель манги</em></h2>
      <ul><li>Страница, разворот и лента</li><li>Прогресс и закладки</li><li>Масштаб, яркость, контраст и фон</li><li>Бесплатные фрагменты и клубные главы</li></ul>
      ${free?`<button class="btn" onclick="openChapter('${free.id}')">Попробовать чтение →</button>`:''}</div>
      <div class="fox-manga-reader-demo"><div>${I('book')} FOXIE READER <small>Демонстрация интерфейса</small></div>${img(V3.chapter,'Иллюстрация к манге FOXIE')}<div>Страница　 ·　 Разворот　 ·　 Лента</div></div></section>
    <div class="fox-manga-pair"><section data-ref="V4-07">${fxHead('Новые главы','','Все обновления','feed')}${recent.map(foxMangaRow).join('')||'<p>Глав пока нет.</p>'}</section>
    <section data-ref="V4-08">${fxHead('Рекомендуемые серии')}${choice?foxMangaSeriesCard(choice,foxMangaSeries().findIndex(g=>g.name===choice.name)):'<p>Пока нет опубликованных серий.</p>'}
    ${recommended.length>1?`<button class="link" onclick="foxMangaSelect('recommended',${recommended.indexOf(choice)-1})">‹ Предыдущая</button><button class="link" onclick="foxMangaSelect('recommended',${recommended.indexOf(choice)+1})">Следующая ›</button>`:''}</section></div>
    ${foxClubPremiumCard('manga')}<div class="fxfeatureline fox-manga-features" data-ref="V4-10">${[['book','Бесплатные образцы'],['layers','Пакеты глав'],['star','Премиум-главы'],['crown','Клубный доступ'],['infinity','Полная библиотека']].map(([icon,label])=>`<div class="fxpanel">${I(icon)} <strong>${label}</strong></div>`).join('')}</div></div>`);
}
;
function foxChapterLanding(id){
  const item=foxLicensedRecord(id,foxContentRepository.reader('chapters',id)||null);
  if(!item||recordKind(item)!=='chapters'||!foxCanOpenDesktop(item))return page('Глава недоступна','Ссылка ведёт на отсутствующую или неопубликованную главу.',btn('Каталог манги','manga'));
  if(!Array.isArray(item.pages)||!item.pages.length)return page('Глава готовится','У неё пока нет опубликованных страниц.',btn('Каталог манги','manga'));
  const opened=access(item),label=opened?'Читать главу':mrLimit(item)>0?'Читать фрагмент':'Открыть страницу главы';
  const intro=item.spoiler?'Описание содержит спойлеры.':item.desc||'Манга FOXIE';
  return page(esc(item.title),esc(intro),`${item.studioCoverName&&item.coverPublic?`<figure class="fox-chapter-public-cover">${img(foxMangaChapterCover(item),'Публичная обложка')}</figure>` : ''}
    ${item.spoiler?`<details><summary>Показать описание со спойлерами</summary><p>${esc(item.desc||'')}</p></details>`:''}
    <button class="btn" data-chapter-id="${esc(item.id)}" onclick="openChapter(this.dataset.chapterId)">${label}</button>`);
}
;

/* Mobile manga catalogue and reader. Shared typed records, entitlements and progress. */
(() => {
 'use strict';
 const active=()=>true;
 const prefsKey='foxie-reader-prefs';
 const app=document.getElementById('app');
 const filters={tab:'Все тайтлы',sort:'По каталогу',layout:'grid',kind:'Все',query:''};
 let panel,R,observer,rightsTimer,flushTimer,origin,trigger,closing=false,after,swipe;
 const button=(t,act,id='',css='')=>`<button type="button" class="${css}" data-r-act="${act}" data-id="${esc(id)}">${esc(t)}</button>`;
 const art=(src,alt='')=>safeimg(src)?`<img src="${esc(safeimg(src))}" alt="${esc(alt)}" decoding="async">`:'';
 const choose=(n,label,values,selected)=>`<label>${label}<select data-r-select="${n}" aria-label="${label}">${values.map(([k,v])=>`<option value="${esc(k)}" ${k===selected?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
 const groupOf=id=>foxMangaSeries().find(g=>g.chapters.some(c=>c.id===id));
 const library=id=>foxContentRepository.reader('chapters',id);
 function chapterRecord(id){
   const c=library(id);
   if(!c||!isOwned(id))return c;
   const saved=foxCommerceRepository.pinnedEdition(id,'chapters');
   if(!saved?.edition)return c;
   const set={...c,kind:'chapters',title:saved.title,price:saved.price};
   for(const key of foxLicensedFields.chapters)set[key]=saved.edition[key];
   return set;
 }
 const can=c=>c&&foxEntitlement(c).canOpen;
 const cover=c=>window.fmMobilePosters.chapter(c);
 const label=c=>{
   const r=foxEntitlement(c);
   return r.unlocked?r.label:r.basis==='club'?('Тариф '+r.minTier):c.price?money(c.price):r.label;
 };
 function row(c){
   return `<article class="fm4-row">${art(cover(c),c.title)}<div><h3>${esc(c.title)}</h3><small>${esc(label(c))} · ${esc(String(c.pages.length))} стр.</small></div>${button(foxReaderRepository.isKnown(c.id)?'Продолжить':foxEntitlement(c).unlocked?'Читать':foxEntitlement(c).pageLimit?'Фрагмент':'Доступ','read',c.id)}</article>`;
 }
 function orderedGroups(){
   const g=foxMangaSeries(),f=filters.tab;
   const visible={
    'Основные истории':x=>x.chapters.some(c=>!c.spinOff),
    'Побочные сюжеты':x=>x.chapters.some(c=>c.spinOff||c.short),
    'Онгоинги':x=>x.chapters.some(c=>c.seriesStatus==='ongoing'),
    'Завершённые':x=>x.chapters.some(c=>c.seriesStatus==='completed'),
    'Бесплатные':x=>x.chapters.some(foxMangaFree),
    'Платные':x=>x.chapters.some(c=>!foxMangaFree(c)),
    'Моя библиотека':x=>x.chapters.some(c=>isOwned(c.id)||foxReaderRepository.isKnown(c.id)),
   };
   return g.filter(x=>!visible[f]||visible[f](x)).sort((a,b)=>
     filters.sort==='По названию'?a.name.localeCompare(b.name,'ru'):
     filters.sort==='По новизне'?Math.max(0,...b.chapters.map(fx43Date))-Math.max(0,...a.chapters.map(fx43Date)):Number(!!b.chapters.length)-Number(!!a.chapters.length));
 }
 function hero(title,src,body,acti=''){
   return `<section class="fm4-hero">${art(src)}<div><small>FOXIE STORIES</small><h1>${esc(title)}</h1><p>${esc(body)}</p><div class="fm4-actions">${acti}</div></div></section>`;
 }
 function atelierGroups(){const q=filters.query.trim().toLocaleLowerCase('ru');return orderedGroups().filter(g=>g.chapters.length&&g.chapters.some(c=>(filters.kind==='Все'||filters.kind==='Серии'&&g.chapters.length>1||filters.kind==='Комиксы'&&(c.short||/комикс/i.test(c.format||c.type||''))||filters.kind==='Манга'&&!c.short&&!/комикс/i.test(c.format||c.type||''))&&(!q||[g.name,c.title,c.hero,c.desc,c.genre].join(' ').toLocaleLowerCase('ru').includes(q))));}
 function atelierCards(groups){return groups.map(g=>{const c=g.chapters[0],src=g.art==null?cover(c):V3['manga'+g.art];return `<article class="at-edition"><button type="button" class="at-cover" data-r-act="series" data-id="${esc(c.id)}" aria-label="${esc(g.name)}">${art(src,g.name)}</button><small>VOLUME ${String(c.volume||1).padStart(2,'0')}</small><button class="at-name" data-r-act="series" data-id="${esc(c.id)}">${esc(g.name)}</button><p>${c.short?'Комиксы':'Манга'} · ${g.chapters.length} гл.</p></article>`;}).join('')||'<p class="at-empty">Произведения не найдены. Попробуйте изменить фильтры.</p>';}
 function catalog(){
 const serverOnly=location.origin==='https://miafan.ru', group=serverOnly?[]:atelierGroups(),all=serverOnly?[]:foxMangaSeries().filter(g=>g.chapters.length), featured=all[0], c=featured?.chapters[0], started=serverOnly?null:foxMangaReadingRows().find(x=>!x.finished&&foxEntitlement(x.chapter).pageLimit>0)?.chapter;
 const src=S.studioDesignSlots?.['manga.hero'], banner=foxStudioDesignValid('manga.hero',src)?src:A.hero;
 return `<div class="fm4-manga atelier"><header class="at-top"><h1><span class="foxie-brand-mark" aria-hidden="true"></span> FOXIE MANGA</h1><div><button class="at-icon" data-r-act="at-search" aria-label="Поиск">${I('search')}</button><button class="at-icon" data-r-act="library" aria-label="Моя библиотека">${I('bookmark')}</button></div></header>
 <section class="at-hero">${art(banner).replace(`<img `,`<img data-fui-image="manga.hero" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><small>FOXIE STUDIO / ORIGINAL EDITIONS</small><h2>Искусство рассказывать истории.</h2><p>Авторская манга, комиксы и коллекционные издания. Каждая история — маленький художественный мир.</p>${button('Исследовать издания →','at-jump','','at-gold')}</div></section>
 <div class="at-search"><span>${I('search')}</span><input id="at-query" aria-label="Найти произведение" placeholder="Найти произведение" value="${esc(filters.query)}"><button type="button" class="at-icon" data-r-act="at-filter" aria-label="Фильтры">${I('filter')}</button></div>
 <div class="at-tabs">${['Все','Манга','Комиксы','Серии'].map(t=>`<button data-r-act="at-kind" data-id="${t}" aria-pressed="${filters.kind===t}">${t}</button>`).join('')}</div>
 <details class="at-filters" ${filters.tab!=='Все тайтлы'?'open':''}><summary>Фильтры и сортировка</summary>${choose('at-tab','Доступ и статус',foxMangaTabs.map(t=>[t,t]),filters.tab)}${choose('sort','Сортировка',['По каталогу','По названию','По новизне'].map(t=>[t,t]),filters.sort)}${button('Сбросить','at-reset')}</details>
 ${started?`<section class="at-resume"><h2>Продолжить чтение</h2>${row(started)}</section>`:''}
 ${c?`<section class="at-feature"><small>EDITOR’S CHOICE</small><h2>Избранное студией</h2><div class="at-feature-grid">${art(featured.art==null?cover(c):V3['manga'+featured.art],featured.name)}<div><small>ORIGINAL EDITION</small><h3>${esc(featured.name)}</h3><p>${esc(c.short?'Комиксы':'Авторская манга')}</p><p>${esc(c.desc||'Откройте историю любимых героинь FOXIE Studio.')}</p><hr>${button('Открыть произведение','series',c.id,'at-text')}${button(foxEntitlement(c).unlocked?'Читать →':foxEntitlement(c).pageLimit?'Читать фрагмент →':'Условия доступа →','read',c.id,'at-gold')}</div></div></section>`:''}
 <section id="fm4-catalog" class="at-catalog"><header><h2>Каталог изданий</h2><button class="at-icon" data-r-act="layout" aria-label="Изменить вид каталога">${I('grid')}</button></header><div id="at-results" class="at-editions ${filters.layout==='list'?'at-list':''}">${serverOnly?'<p class="at-empty" role="status">Каталог загружается…</p>':atelierCards(group)}</div></section>
 <section class="at-collector">${art(foxStudioDesignValid('shop.hero',S.studioDesignSlots?.['shop.hero'])?S.studioDesignSlots['shop.hero']:V3.banner5,'Коллекционные издания FOXIE').replace('<img ','<img data-fui-image="manga.collector" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><small>COLLECTOR’S EDITION</small><h2>Истории, которые хочется сохранить</h2><p>Соберите любимые произведения в своей личной библиотеке FOXIE.</p><button class="at-text" data-r-act="at-collections">Исследовать коллекции →</button></div></section>${foxClubPremiumCard('manga')}</div>`;
 }
 document.addEventListener('input',e=>{if(e.target.id!=='at-query')return;filters.query=e.target.value;const result=document.getElementById('at-results');if(result&&location.origin!=='https://miafan.ru')result.innerHTML=atelierCards(atelierGroups());});
 function series(id){
   const group=groupOf(id),first=group?.chapters[0];if(!first)return '<div class="fm4-manga"><h1>Серия недоступна</h1><a href="#manga">Каталог манги</a></div>';
   const chosen=group.chapters.find(c=>foxReaderRepository.isKnown(c.id)&&!foxReaderRepository.finished(c.id))||group.chapters.find(c=>!foxReaderRepository.finished(c.id))||first;
   const followed=foxMangaFollowIds(group).some(k=>(S.seriesFollows||[]).includes(k));
   const tomes=[...new Set(group.chapters.map(c=>c.volume||1))];
   return `<div class="fm4-manga">${hero(group.name,group.art==null?cover(first):V3['manga'+group.art],first.desc||'Опубликованные главы.',button('Читать','read',chosen.id,'fm4-primary')+button(followed?'Вы подписаны':'Подписаться','follow',first.id)+button('Каталог','catalog'))}
    ${tomes.map(n=>`<section><h2>Том ${esc(n)}</h2>${group.chapters.filter(c=>(c.volume||1)===n).map(row).join('')}</section>`).join('')}</div>`;
 }
 function chapter(id){
   const c=chapterRecord(id);
   return can(c)?`<div class="fm4-manga">${hero(c.title,cover(c),c.desc||label(c),button('Открыть главу','read',c.id,'fm4-primary')+button('Каталог','catalog'))}</div>`:
     '<div class="fm4-manga"><h1>Глава недоступна</h1><a href="#manga">Каталог манги</a></div>';
 }
 const get=()=>R&&chapterRecord(R.id);
 const rights=c=>foxEntitlement(c);
 const source=(c,i)=>Number.isInteger(i)&&i>=0&&i<rights(c).pageLimit?safeimg(c.pages[i]):'';
 const identity=(c,i)=>foxReaderPageIdentity(c,i);
 function locate(c,key,index){
   const n=rights(c).pageLimit;
   if(key&&identity(c,index)===key&&index<n)return index;
   if(key)for(let i=0;i<n;i++)if(identity(c,i)===key)return i;
   return Math.max(0,Math.min(n-1,Number.isInteger(index)?index:0));
 }
 function readPrefs(){
   const old=foxSettingsRepository.read(prefsKey);
   return {mode:'page',theme:'midnight',fit:'height',gap:8,motion:'slide',brightness:1,contrast:1,coverAlone:true,...old};
 }
 function start(id,explicit,anchor){
   if(!active()||panel?.open)return false;
   const c=chapterRecord(id);if(!can(c)||!c.pages?.length){toast('Эта глава недоступна.');return false;}
   const r=rights(c),mode=r.unlocked?'full':'preview',prior=foxReaderRepository.resume(id,mode,true);
   const prefs=readPrefs();
   const dir=(prefs.directionExplicit??Boolean(prefs.direction))?prefs.direction:c.direction||c.readingOrder||'ltr';
   trigger=anchor instanceof HTMLElement?anchor:document.activeElement;
   origin={route:route(),y:scrollY};
   R={id,prefs,dir,idx:locate(c,typeof explicit==='string'?explicit:prior?.pageId,typeof explicit==='number'?explicit:prior?.index),
     fraction:explicit===undefined?prior?.scrollFraction||0:0,clean:false,sub:'',end:false,seenLast:false,limit:r.pageLimit,allowed:r.unlocked,mode};
   if(typeof explicit==='number')R.idx=locate(c,'',explicit);
   const dlg=make();
   history.pushState({...history.state,fm4Reader:true},'',location.href);
   document.documentElement.classList.add('fm4-reading');
   dlg.showModal();draw();
   dlg.querySelector('[data-r-act=close]')?.focus({preventScroll:true});
   rightsTimer=setInterval(recheck,500);
   return true;
 }
 function make(){
   if(panel)return panel;
   panel=document.createElement('dialog');panel.className='fm4-reader-dialog';
   panel.setAttribute('aria-label','Читалка FOXIE Stories');
   panel.addEventListener('cancel',e=>{
      e.preventDefault();
      if(R?.sub){R.sub='';draw();panel.querySelector('[data-r-act=settings]')?.focus({preventScroll:true});}else requestClose();
   });
   panel.addEventListener('keydown',e=>{
     if(e.target.matches('input,select,textarea')||!R||R.sub)return;
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step((e.key==='ArrowLeft'?-1:1)*(R.dir==='rtl'?-1:1));}else if(e.key==='Home'||e.key==='End'){if(R.limit>0){e.preventDefault();jump(e.key==='Home'?0:R.limit-1);}}
   });
   panel.addEventListener('pointerdown',e=>{
     if(!R||R.sub||!e.target.closest('.fm4-stage')||e.target.closest('button'))return;
     swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
     if(R.prefs.mode!=='scroll')e.target.closest('.fm4-stage').setPointerCapture?.(e.pointerId);
   });
   panel.addEventListener('pointercancel',()=>swipe=null);
   panel.addEventListener('pointerup',e=>{
     const start=swipe;swipe=null;if(!start||start.id!==e.pointerId||!R)return;
     const x=e.clientX-start.x,y=e.clientY-start.y;
      if(R.prefs.mode==='scroll'){if(Math.abs(x)<10&&Math.abs(y)<10){R.clean=!R.clean;panel.classList.toggle('fm4-clean',R.clean);}return;}
      if(Math.abs(x)>46&&Math.abs(x)>Math.abs(y)*1.2){step((x<0?1:-1)*(R.dir==='rtl'?-1:1));return;}
     if(Math.abs(x)>10||Math.abs(y)>10)return;
     const box=panel.querySelector('.fm4-stage').getBoundingClientRect(),rel=(e.clientX-box.left)/box.width;
     if(rel<.22||rel>.78)step((rel<.22?-1:1)*(R.dir==='rtl'?-1:1));
     else{R.clean=!R.clean;panel.classList.toggle('fm4-clean',R.clean);}
   });
   document.body.append(panel);return panel;
 }
 function requestClose(next){
   if(!panel?.open||closing)return;
   closing=true;after=next;
   if(history.state?.fm4Reader)history.back();else closeNow();
 }
 function closeNow(){
   const next=after,y=origin;after=null;closing=false;
   const focus=trigger;
   observer?.disconnect();clearInterval(rightsTimer);clearTimeout(flushTimer);
   if(document.fullscreenElement===panel)document.exitFullscreen?.().catch(()=>{});panel?.close();panel?.replaceChildren();R=null;
   document.documentElement.classList.remove('fm4-reading');
   const saved=foxReaderRepository.flush();
   if(next)next();
   else if(y?.route===route()){
     if(focus?.isConnected)focus.focus({preventScroll:true});
     saved.then(()=>{
       if(R||y.route!==route())return;
       if(route()==='home'||route()==='manga'||route().startsWith('series-')){
         const act=focus?.dataset.rAct||focus?.dataset.fm2Action,id=focus?.dataset.id;
         render(false);
         [...app.querySelectorAll('[data-r-act],[data-fm2-action]')].find(el=>el.dataset.id===id&&(el.dataset.rAct||el.dataset.fm2Action)===act)?.focus({preventScroll:true});
       }
     });
   }
 }
 addEventListener('popstate',e=>{
   if(panel?.open&&!e.state?.fm4Reader)closeNow();
   else if(!panel?.open&&e.state?.fm4Reader)history.replaceState({...e.state,fm4Reader:null},'',location.href);
 });
 addEventListener('hashchange',()=>{if(panel?.open&&origin?.route!==route()&&!history.state?.fm4Reader)closeNow();});
 function stage(i,img){
   const c=get();
   if(!R||!c||R.end||!img?.isConnected||!img.naturalWidth||!source(c,i))return;
   if(i===rights(c).pageLimit-1)R.seenLast=true;
   if(R.idx!==i)return;
   const mode=rights(c).unlocked?'full':'preview',fraction=R.prefs.mode==='scroll'?R.fraction:0;
   foxReaderRepository.stage({chapterId:c.id,index:i,pageId:identity(c,i),scrollFraction:fraction,mode,updatedAt:Date.now()},
     mode==='preview'?foxReaderHistoricalClubPosition(c):null);
   clearTimeout(flushTimer);
   flushTimer=setTimeout(()=>foxReaderRepository.flush(),250);
 }
 function buttons(c){
   return `<header class="fm4-top">${button('‹ Назад','close')}<div><strong>${esc(c.title)}</strong><small>${R.limit?`${R.idx+1} / ${R.limit}`:label(c)}</small></div>
    ${button('Оглавление','contents')}${button('Настройки','settings')}${button('⛶','fullscreen')}</header>`;
 }
 function getPages(c){
   if(R.prefs.mode!=='double'||panel.clientWidth<520)return [R.idx];
   const first=R.prefs.coverAlone||c.spread?.coverAlone;
   const start=first&&R.idx===0?0:first?1+Math.floor((R.idx-1)/2)*2:Math.floor(R.idx/2)*2;
   if(first&&R.idx===0)return [0];
   const list=[start,start+1].filter(i=>i<R.limit);return R.dir==='rtl'?list.reverse():list;
 }
 function readImage(c,i){
   return `<img src="${esc(source(c,i))}" data-r-page="${i}" alt="Страница ${i+1}" decoding="async">`;
 }
 function endScreen(c){
   const r=rights(c),g=groupOf(c.id),next=g?.chapters[g.chapters.findIndex(x=>x.id===c.id)+1];
   const related=r.unlocked?foxReaderRelatedArts(c):[];
   return `<section class="fm4-end story-end"><div class="story-end-art">${art(cover(c),c.title)}</div><small class="story-kicker">FOXIE ORIGINAL STORIES</small><h2>${r.unlocked?'До новой встречи':'История только начинается…'}</h2><p>${r.unlocked?'Продолжите путешествие или откройте другие истории FOXIE.':'Вы познакомились с бесплатным фрагментом. Откройте полную главу, чтобы узнать продолжение.'}</p>
   <div class="fm4-actions">${r.unlocked?(R.seenLast?button(foxReaderRepository.finished(c.id)?'Убрать отметку':'Отметить прочитанной','finish',c.id):''):button(r.basis==='club'?'Открыть полную историю с FOXIE CLUB':'Приобрести полную главу','access',r.basis)}
   ${next&&r.unlocked?button('Следующая глава','next-chapter',next.id):''}${button('Вернуться к странице','resume-page')}</div>${related.length?`<h3>Арты к главе</h3><div class="fm4-actions">${related.map(a=>button(a.title,'related',a.id)).join('')}</div>`:''}</section>`;
 }
 function sub(c){
   if(R.sub==='settings'){
     const p=R.prefs;
     return `<section class="fm4-sub"><h2>Настройки</h2>${button('Назад к чтению','back-sub')}${[
        ['mode','Режим',[['page','Страницы'],['double','Разворот'],['scroll','Лента']]],
        ['direction','Направление',[['ltr','Слева направо'],['rtl','Справа налево']]],
        ['theme','Фон',[['midnight','Темный'],['black','Чёрный'],['light','Светлый']]],
        ['fit','Масштаб',[['height','По высоте'],['width','По ширине'],['original','Оригинал']]],
        ['motion','Переход',[['slide','Сдвиг'],['fade','Плавный'],['none','Без движения']]],
     ].map(([k,t,v])=>choose(k,t,v,k==='direction'?R.dir:p[k])).join('')}
     ${[['brightness','Яркость',.5,1.6,.1],['contrast','Контраст',.5,1.6,.1],['gap','Отступ',0,24,1]].map(([k,t,min,max,step])=>`<label>${t}<input type="range" aria-label="${t}" data-r-select="${k}" min="${min}" max="${max}" step="${step}" value="${p[k]}"></label>`).join('')}</section>`;
   }
   const marks=foxReaderRepository.bookmarks(c.id,i=>identity(c,i));
   return `<section class="fm4-sub"><h2>Оглавление и закладки</h2>${button('Назад к чтению','back-sub')}
   <div class="fm4-page-list">${Array.from({length:R.limit},(_,i)=>button(String(i+1),'jump',String(i))).join('')}</div>
   ${marks.length?marks.map(m=>`<div>${button('Страница '+(locate(c,m.key,m.index)+1),'jump',String(locate(c,m.key,m.index)))}${button('Удалить','remove',m.id)}</div>`).join(''):'<p>Закладок нет.</p>'}</section>`;
 }
 function draw(){
   const c=get();if(!R||!panel?.open||!can(c))return;
   observer?.disconnect();
   const r=rights(c),pref=R.prefs,display=pref.mode,visible=getPages(c);
   panel.dataset.theme=pref.theme;panel.dataset.fit=pref.fit;panel.dataset.motion=pref.motion;
   panel.style.setProperty('--fm4-brightness',String(pref.brightness));panel.style.setProperty('--fm4-contrast',String(pref.contrast));panel.style.setProperty('--fm4-gap',pref.gap+'px');
   panel.classList.toggle('fm4-clean',R.clean&&!R.sub&&!R.end);
   panel.innerHTML=`<div class="fm4-reader">${buttons(c)}
     ${R.sub?sub(c):R.end?endScreen(c):r.pageLimit?`<div class="fm4-stage fm4-${display}" data-reader-id="${esc(c.id)}">${display==='scroll'?
       Array.from({length:R.limit},(_,i)=>`<figure data-r-slot="${i}">${Math.abs(i-R.idx)<=2?readImage(c,i):''}</figure>`).join(''):
       visible.map(i=>readImage(c,i)).join('')}</div>`:endScreen(c)}
     <footer class="fm4-foot">${!R.sub&&!R.end&&R.limit>0?`<div class="m7-reader-progress"><label for="m7-page-range">${R.idx+1} / ${R.limit}</label><input id="m7-page-range" data-r-select="page" type="range" aria-label="Перейти к доступной странице" min="${R.limit===1?-1:0}" max="${R.limit-1}" value="${R.idx}" ${R.limit<2?'disabled':''}><output>${Math.round((R.idx+1)/R.limit*100)}%</output></div>`:''}${button('‹ Страница','prev')}${button('Закладка','bookmark')}${button('Следующая ›','next')}</footer></div>`;
   const stageEl=panel.querySelector('.fm4-stage');
   if(!stageEl||R.sub||R.end)return;
   function watch(img){
     const i=Number(img.dataset.rPage);
     img.onload=()=>stage(i,img);
     if(img.complete)stage(i,img);
   }
   stageEl.querySelectorAll('img').forEach(watch);
   if(display==='scroll'){
     const y=stageEl.querySelector('[data-r-slot="'+R.idx+'"]');
     stageEl.scrollTop=y?y.offsetTop+R.fraction*y.clientHeight:0;
     let pending;
     stageEl.addEventListener('scroll',()=>{
       cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{
         if(!R||!stageEl.isConnected)return;
         const entries=[...stageEl.querySelectorAll('figure')], sy=stageEl.scrollTop, id=entries.findIndex(el=>el.offsetTop+el.clientHeight>sy+12);
         if(id<0)return;
         R.idx=id;R.fraction=Math.round(1000*Math.max(0,Math.min(1,(sy-entries[id].offsetTop)/Math.max(1,entries[id].clientHeight))))/1000;
         entries.forEach((el,i)=>{
           if(Math.abs(i-id)>2)el.replaceChildren();
           else if(!el.firstElementChild){el.innerHTML=readImage(get(),i);watch(el.firstElementChild);}
         });
         const title=panel.querySelector('.fm4-top small');if(title)title.textContent=(id+1)+' / '+R.limit;const range=panel.querySelector('#m7-page-range');if(range){range.value=id;panel.querySelector('.m7-reader-progress label').textContent=(id+1)+' / '+R.limit;panel.querySelector('.m7-reader-progress output').textContent=Math.round((id+1)/R.limit*100)+'%';}
         stage(id,entries[id].firstElementChild);
       });
     },{passive:true});
   }
 }
 function jump(i){
   if(!R||!Number.isInteger(i)||i<0||i>=R.limit)return;
   R.idx=i;R.fraction=0;R.sub='';R.end=false;draw();
 }
 function step(d){
   if(!R)return;
   if(R.end){if(d<0){R.end=false;draw();}return;}
   const p=getPages(get()),n=d>0?Math.max(...p)+1:Math.min(...p)-1;
   if(n>=R.limit){R.end=true;R.clean=false;draw();}
   else if(n>=0){jump(n);if(R.prefs.motion==='slide'&&R.prefs.mode!=='scroll')panel.querySelectorAll('.fm4-stage>img').forEach(img=>window.foxieMidnightMotion?.play(img,[{transform:`translateX(${d*(R.prefs.direction==='rtl'?-1:1)*12}px)`},{transform:'none'}],220));panel.querySelector('[data-r-act='+(d>0?'next':'prev')+']')?.focus({preventScroll:true});}
 }
 function recheck(afterPurchase=false){
   if(!R||!panel?.open)return;
   const c=get();if(!can(c)){requestClose();return;}
   const r=rights(c);
   if(R.allowed===r.unlocked&&R.limit===r.pageLimit)return;
   if(r.unlocked&&!R.allowed&&document.querySelector('.fm5-checkout[open]'))return;
   const firstLocked=R.limit;
   R.allowed=r.unlocked;R.limit=r.pageLimit;R.mode=r.unlocked?'full':'preview';
   const saved=foxReaderRepository.resume(c.id,R.mode,true);
   const prior=afterPurchase&&saved?.mode!=='full'?null:saved;
   R.idx=locate(c,prior?.pageId,prior?.index??Math.min(afterPurchase?firstLocked:R.idx,R.limit-1));
   R.end=false;R.clean=false;R.seenLast=false;R.fraction=0;draw();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)foxReaderRepository.flush();else recheck();});
 document.addEventListener('change',e=>{
   const select=e.target.closest('.fm4-manga [data-r-select],.fm4-reader-dialog [data-r-select]');
   if(!active()||!select)return;
   const k=select.dataset.rSelect,v=select.type==='range'?Number(select.value):select.value;
   if(k==='at-tab'){filters.tab=v;render(false);return;}
   if(k==='sort'){filters.sort=v;render(false);return;}
   if(!R)return;
    if(k==='page'){jump(v);return;}
    const saved=foxSettingsRepository.patch(prefsKey,{[k]:v,...(k==='direction'?{directionExplicit:true}:{})});
   if(!saved){toast('Настройка не сохранена.');return;}
   R.prefs[k]=v;if(k==='direction')R.dir=v;draw();
 });
 document.addEventListener('click',async e=>{
   const b=e.target.closest('.fm4-manga [data-r-act],.fm4-reader-dialog [data-r-act]');
   if(!b||!active())return;
   const {rAct:k,id}=b.dataset;
   if(k==='at-search'){document.getElementById('at-query')?.focus();return;}
   if(k==='at-filter'){const d=document.querySelector('.at-filters');if(d)d.open=!d.open;return;}
   if(k==='at-jump'){document.getElementById('fm4-catalog')?.scrollIntoView({behavior:'auto'});return;}
   if(k==='at-collections'){go('shop');return;}
   if(k==='at-kind'||k==='at-reset'){if(k==='at-kind')filters.kind=id;else Object.assign(filters,{kind:'Все',tab:'Все тайтлы',query:'',sort:'По каталогу'});render(false);return;}
   if(k==='tab'||k==='layout'||k==='library'){
     if(k==='tab')filters.tab=id;else if(k==='layout')filters.layout=filters.layout==='list'?'grid':'list';else filters.tab='Моя библиотека';
     render(false);if(k==='library')document.getElementById('fm4-catalog')?.scrollIntoView();return;
   }
   if(k==='catalog'){go('manga');return;}
   if(k==='series'){go('series-'+id);return;}
   if(k==='follow'){await foxMangaFollow(id);return;}
   if(k==='read'){start(id,undefined,b);return;}
   if(!R)return;
   const c=get();
   if(k==='fullscreen'){try{if(document.fullscreenElement)await document.exitFullscreen();else if(panel.requestFullscreen)await panel.requestFullscreen();else toast('Полноэкранный режим недоступен.');}catch{toast('Полноэкранный режим недоступен.');}}else if(k==='close')requestClose();else if(k==='settings'||k==='contents'||k==='back-sub'){R.sub=k==='back-sub'?'':k;R.clean=false;draw();}
   else if(k==='next'||k==='prev')step(k==='next'?1:-1);
   else if(k==='jump')jump(Number(id));else if(k==='resume-page'){R.end=false;draw();}
   else if(k==='access'){
     if(id==='paid'&&window.fm5Commerce?.active())window.fm5Commerce.checkout([c.id],b,()=>{recheck(true);panel.querySelector('[data-r-act=close]')?.focus({preventScroll:true});});
     else requestClose(()=>go(id==='club'?'club':'shop'));
   }
   else if(k==='next-chapter'){requestClose(()=>start(id,0));}
   else if(k==='related'&&R.end&&rights(c).unlocked){const queue=foxReaderRelatedArts(c).map(a=>a.id);if(queue.includes(id))window.fm2Gallery?.view(id,queue,b);}
   else if(k==='finish'&&R.seenLast&&rights(c).unlocked){await foxReaderRepository.toggleFinished(c.id);draw();}
   else if(k==='bookmark'&&R.limit>0&&!b.disabled){
      const session=R,current=c.id;
      b.disabled=true;await foxReaderRepository.flush();
      if(R!==session||get()?.id!==current||!R.limit){if(b.isConnected)b.disabled=false;return;}
      const i=R.idx,key=identity(c,i);
      const ok=await foxReaderRepository.saveBookmark(c.id,{id:uid(),index:i,key,note:''},i=>identity(c,i),x=>locate(c,x.key,x.index));
      if(b.isConnected){b.disabled=false;b.textContent=ok?'Сохранено':'Повторить';}
   }else if(k==='remove'){await foxReaderRepository.removeBookmark(c.id,id,i=>identity(c,i),x=>locate(c,x.key,x.index));draw();}
 });
 const oldOpen=openReader,oldChapter=openChapter;
 openReader=function(id,index,...args){return active()&&!MR?start(id,index):oldOpen(id,index,...args);};
 openChapter=function(id,index,...args){return active()&&!MR?start(id,index):oldChapter(id,index,...args);};
 matchMedia('(max-width:940px)').addEventListener('change',()=>{
   if(!active()&&panel?.open)requestClose();
   if(['manga'].includes(route())||route().startsWith('series-')||route().startsWith('chapter-'))render(false);
 });
 addEventListener('resize',()=>{if(R&&panel?.open&&R.prefs.mode==='double')draw();});
 window.fm4Reader={active,catalog,series,chapter,start};
})();


;
