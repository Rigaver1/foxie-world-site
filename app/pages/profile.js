function foxProfileDesktopPage(){
  profileTab=foxProfileTabs.find(row=>row[0]===foxProfilePane)?.[3]??0;
  const library=foxProfileLibraryData();
  const libraryCount=library.owned.length+library.saved.length+library.club.length;
  const starred=[...new Set(S.favorites)].reverse().map(byId).filter(Boolean);
  const favorites=starred.filter(a=>recordKind(a)==='arts'&&foxCanOpenDesktop(a));
  const posts=[...new Set([...(S.bookmarks||[]),...(S.favorites||[])])].map(byId).filter(a=>a&&recordKind(a)==='posts'&&foxPublic(a));
  const following=foxShownHeroes.filter(h=>followed(h[0])||foxUserRepository.has('heroFavorite',h[1]));
  const rows=foxProfileHistory(),member=clubActive();
  const name=esc(foxUserRepository.name());
  let body='';
  switch(foxProfilePane){
    case 'library': body=foxProfileLibrary(library,true);break;
    case 'favorites':
      body=`<section class="bodybox panel"><h2>Избранное</h2>${favorites.length?`<div class="tiles">${favorites.map(foxProfileTile).join('')}</div>`:
        `<div class="empty"><p>Сохраняй любимые арты из галереи.</p>${foxProfileButton('В галерею',"go('gallery')")}</div>`}</section>
        <section class="bodybox panel"><h2>Закладки ленты</h2>${posts.length?posts.map(p=>`<div class="rowline"><strong>${esc(p.title)}</strong>${foxProfileButton('Открыть','showPost(this.dataset.post)','',`data-post="${esc(p.id)}"`)}</div>`).join(''):'<p>Пока нет сохранённых публикаций.</p>'}
        ${foxProfileButton('Список желаний','foxProfileWishlist()')}</section>`;break;
    case 'heroes':
      body=`<section class="bodybox panel"><h2>Мои героини</h2><p>${following.length?'Твои подписки и фавориты':'Выбери любимых героинь и добавь их в этот список.'}</p>
        <div class="actions">${following.map(h=>btn(h[0]+' · '+[followed(h[0])?'Подписка':'',foxUserRepository.has('heroFavorite',h[1])?'Фаворит':''].filter(Boolean).join(' и '),'hero-'+h[1])).join('')}${foxProfileButton('Выбрать героинь',"go('characters')")}</div></section>`;break;
    case 'orders': {
      const orders=foxCommerceRepository.history();
      body=`<section class="bodybox panel"><h2>История заказов</h2><p>Это тестовые заказы. Деньги не списываются.</p>
        ${orders.length?orders.map(order=>`<div class="rowline"><span>${esc(order.date||'')} · ${esc(foxOrderStateLabel[order.status]||'Оплачен (тест)')} · ${foxMoney(order.totalKopecks??foxKopecks(order.total||0))}</span>
        ${foxProfileButton('Заказ '+esc(order.id),'foxOrderHistoryDetail(this.dataset.order)','',`data-order="${esc(order.id)}"`)}</div>`).join(''):'<p>Пока заказов нет.</p>'}</section>`;break;
    }
    case 'settings':
      body=`<section class="bodybox panel"><h2>Настройки</h2><p>Имя: ${name}. Язык: русский. Данные хранятся в этом браузере.</p>
        <div class="actions">${foxProfileButton('Имя и аватар','foxProfileEdit()','','data-profile-edit')}${foxProfileButton('Данные и настройки',"go('info-privacy')")}${foxProfileButton('Тестовая админ-панель',"go('admin')")}</div></section><section class="bodybox panel"><h2>Резервная копия</h2><p>Данные хранятся в этом браузере. Импорт проверяет файл перед восстановлением.</p>${fxStorageMode==='persistent'?'':'<p role="alert">Временная сессия: постоянное хранилище недоступно.</p>'}<div class="actions">${foxProfileButton('Экспорт копии','exportData()')}</div><label class="field">Выбрать резервную копию JSON<input type="file" accept=".json,application/json" onchange="importData(this)"></label></section>`;
      break;
    default:
      body=`${foxProfileResume(rows)}${foxProfileLibrary(library)}
        ${rows.length?`<section class="bodybox panel"><h2>История чтения</h2>${rows.map(r=>`<div class="rowline"><span>${esc(r.chapter.title)} · ${r.finished?'Прочитано':'Стр. '+(r.position+1)}${r.locked&&(r.chapter.club||r.chapter.access==='club')?' · '+esc(foxMangaAccessLabel(r.chapter)):''}</span>${foxProfileButton(r.locked&&(r.chapter.club||r.chapter.access==='club')?'Доступ по тарифу '+esc(tierFor(r.chapter)):'Читать','foxProfileOpenReading(this.dataset.chapter)','',`data-chapter="${esc(r.chapter.id)}"`)}${r.locked&&(r.chapter.club||r.chapter.access==='club')&&mrLimit(r.chapter)>0?foxProfileButton('Читать фрагмент','foxProfileOpenReading(this.dataset.chapter,true)','',`data-chapter="${esc(r.chapter.id)}"`):''}</div>`).join('')}</section>`:''}`;
  }
  const overview=foxProfilePane==='overview';
  const stats=[[libraryCount,'В библиотеке'],[favorites.length+posts.length,'Сохранено'],[rows.filter(r=>r.finished).length,'Глав прочитано']];
  return `<section class="fox-profile pw-profile pw-desktop" data-pw-tier="${foxPrivateTier()}" data-pw-pane="${esc(foxProfilePane)}">
    <div class="pw-desktop-heading"><div><span class="pw-kicker">FOXIE WORLD / PERSONAL SPACE</span><h2>Личный кабинет</h2></div>${foxProfileButton(`${I('settings')} Настройки`,"foxProfileSelect('settings')",'pw-settings-button')}</div>
    <div class="cover panel">${foxPrivateIdentity('')}</div>
    <div class="stats pw-desktop-stats" aria-label="Статистика профиля">${stats.map(([n,label])=>`<div class="stat"><strong>${n}</strong><span>${label}</span></div>`).join('')}</div>
    <nav class="menu pw-desktop-tabs" aria-label="Разделы личного кабинета">${foxProfileTabs.map(([key,label,icon])=>foxProfileButton(`<span class="glyph" aria-hidden="true">${I(icon)||''}</span>${label}`,`foxProfileSelect('${key}')`,'fox-profile-nav',`${key===foxProfilePane?'aria-current="page"':''} ${key==='library'?'aria-label="Мои покупки: Моя библиотека"':''}`)).join('')}</nav>
    <div class="grid pw-desktop-layout"><div class="works" id="fox-profile-content" tabindex="-1">${body}</div><aside class="sidebar pw-desktop-aside">${overview?foxPrivateShortcuts(false):''}${foxPrivateClub()}
      <div class="local panel"><span class="pw-kicker">На этом устройстве</span><p>Русский · Локальные данные</p>${foxProfileButton('Резервная копия',"foxProfileSelect('settings')")}${foxProfileButton('FOXIE Studio',"go('admin')")}${foxProfileButton('История тестовых заказов','foxOrderHistory()')}</div></aside></div></section>`;
}
;

/* Profile presentation for phone/tablet; uses the original profile, licence and backup repositories. */
(() => {
'use strict';
const active=()=>true;
const tabs=[['overview','Обзор'],['library','Библиотека'],['favorites','Избранное'],['heroes','Мои героини'],['orders','Мои покупки'],['settings','Настройки аккаунта'],['reading','Читаю'],['history','История чтения'],['saved','Сохранённые публикации']];
const isRoute=r=>r==='profile'||tabs.slice(1).some(([id])=>r==='profile-'+id);
const pane=r=>r==='profile'?'overview':r.slice(8);
let ncFavoriteTab='art';
const base={query:'',kind:'all',hero:'all',right:'all'}, filters={...base};
const key='foxie-mobile-profile-filters';
const choices={kind:foxProfileFilterChoices.kind,right:foxProfileFilterChoices.right,get hero(){return foxProfileFilterChoices.hero;}};
function valid(k,v){return k==='query'?String(v??'').slice(0,120):choices[k]?.some(([id])=>id===v)?v:base[k];}
try{const values=JSON.parse(sessionStorage.getItem(key));if(values)for(const k of Object.keys(base))filters[k]=valid(k,values[k]);}catch(_){}
function saveFilters(){try{sessionStorage.setItem(key,JSON.stringify(filters));}catch(_){}}
const safe=src=>safeimg(src);
const picture=(src,alt='')=>safe(src)?`<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`:'';
const button=(caption,action,id='',attrs='')=>`<button type="button" class="fp-btn" data-fp="${action}" data-id="${esc(id)}" ${attrs}>${esc(caption)}</button>`;
const link=(caption,href,attrs='')=>`<a class="fp-btn" href="#${esc(href)}" ${attrs}>${esc(caption)}</a>`;
const panel=(title,body)=>`<section class="fp-panel"><h2>${esc(title)}</h2>${body}</section>`;
const empty=t=>`<p class="fp-empty">${t}</p>`;
const reading=()=>foxMangaReadingRows();
const personal=()=>[...new Set(S.favorites||[])].map(byId).filter(i=>foxPublic(i)&&['arts','posts'].includes(recordKind(i)));
const poster=(i,r=foxEntitlement(i))=>recordKind(i)==='chapters'?window.fmMobilePosters.chapter(i):recordKind(i)==='arts'?(r.unlocked?(safe(i.preview)||safe(i.poster)||safe(i.image)):foxArtPublicPoster(i)):recordKind(i)==='posts'?window.fmMobilePosters.post(i):foxShopPoster(i,r);
const libraryGroups=[['owned','Приобретённые материалы'],['saved','Сохранённые бесплатные'],['club','Клубные материалы']];
function badge(i){const r=foxEntitlement(i);return (recordKind(i)==='chapters'?foxMangaAccessLabel(i):r.label)+(r.archived?' · В архиве':'');}
function item(i){
 const k=recordKind(i),src=poster(i);
 const type=k==='chapters'?'Манга':k==='arts'?'Арт':k==='posts'?'Публикация':'Набор';
 return `<li class="fp-item" data-fp-item="${esc(i.id)}">${src?picture(src):'<span class="fp-placeholder" aria-hidden="true">✦</span>'}<div><small>${type}</small><strong>${esc(i.title)}</strong><span>${esc(badge(i))}</span></div>${k==='posts'?link('Открыть','post-'+i.id,`aria-label="Открыть: ${esc(i.title)}"`):button('Открыть','item',i.id,`aria-label="Открыть: ${esc(i.title)}"`)}</li>`;
}
const rows=l=>`<ul class="fp-items">${l.map(item).join('')}</ul>`;
const normal=v=>String(v).normalize('NFC').toLocaleLowerCase('ru').replace(/ё/g,'е');
function filtered(){
 const buckets=foxProfileLibraryData();
 const query=normal(filters.query).trim().split(/\s+/).filter(Boolean);
 const hero=heroes.find(h=>h[2]===filters.hero);
 let total=0;
 const html=libraryGroups.map(([k,title])=>{
  const items=buckets[k].filter(i=>{
   const access=k==='club'?(foxEntitlement(i).unlocked?'club-active':'club-locked'):k==='saved'?'free':'owned';
   const text=normal([i.title,i.series,i.hero,i.tags,i.heroes,i.characterIds].flat().filter(x=>typeof x==='string').join(' '));
   return (filters.kind==='all'||recordKind(i)===filters.kind)&&(filters.right==='all'||access===filters.right)&&(!hero||foxHeroLinked(i,hero))&&query.every(term=>text.includes(term));
  });
  total+=items.length;
  return items.length?`<h3>${title}</h3>${rows(items)}`:'';
 }).join('');
 return {total,html:html||empty(Object.keys(base).some(k=>filters[k]!==base[k])?'По этим фильтрам ничего не найдено.':'Здесь появятся купленные и доступные материалы.')};
}
function library(){
 const result=filtered();
 const select=(k,title)=>`<label><span>${title}</span><select aria-label="${title}" name="${k}">${choices[k].map(([v,t])=>`<option value="${esc(v)}" ${filters[k]===v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 return panel('Моя библиотека',`<div class="fp-filters" role="group" aria-label="Фильтры библиотеки"><label><span>Поиск в библиотеке</span><input name="query" type="search" maxlength="120" value="${esc(filters.query)}"></label>${select('kind','Тип материала')}${select('hero','Героиня')}${select('right','Доступ')}${button('Сбросить фильтры','reset')}</div><p data-fp-count role="status">Материалов: ${result.total}</p><div data-fp-library>${result.html}</div>`);
}
function resume(history, data){
 const row=history.find(i=>!i.finished);
 const c=row?.chapter||S.chapters.find(i=>foxPublic(i)&&foxMangaFree(i)&&foxEntitlement(i).pageLimit);
 const desc=row?`Страница ${row.position+1} из ${row.limit}`:[c?.series,c?'Глава '+(Number(c.chapterNumber)||1):''].filter(Boolean).join(' · ');
 const art=c&&poster(c);
 const action=c?button(row?.locked?'Открыть главу':row?'Продолжить':'Читать бесплатно','chapter',c.id) :link('В каталог манги','manga');
 return panel('Продолжить чтение',c?`<div class="fp-resume">${art?picture(art):'<span class="fp-placeholder" aria-hidden="true">✦</span>'}<div><span class="fp-kicker">ВАШ МИР FOXIE</span><strong>${esc(c.title)}</strong><small>${esc(desc)}</small>${row?`<progress aria-label="Прогресс чтения" value="${row.position+1}" max="${row.limit}"></progress>`:''}${action}</div></div>`:empty('Начните с бесплатных историй FOXIE.')+action)
 +panel('Моя библиотека',data.owned.length?rows(data.owned.slice(0,3))+link('Смотреть всё','profile-library'):empty('Здесь появятся купленные и доступные материалы.')+link('Перейти в магазин','shop'));
}
function historyBlocks(history){
 const chapters=[...new Set([...S.chapters,...(S.archive||[])].filter(c=>recordKind(c)==='chapters').map(c=>c.id))].map(id=>foxLicensedRecord(id)).filter(c=>c&&foxEntitlement(c).canOpen);
 const bookmarks=chapters.flatMap(c=>foxReaderRepository.bookmarks(c.id,i=>foxReaderPageIdentity(c,i)).map(m=>({c,m})));
 return panel('История чтения',history.length?`<ul class="fp-rows">${history.map(r=>`<li><div><strong>${esc(r.chapter.title)}</strong><small>${r.finished?'Прочитано':'Страница '+(r.position+1)}${r.locked?' · '+esc(foxMangaAccessLabel(r.chapter)):''}</small></div>${button('Открыть','chapter',r.chapter.id,`aria-label="Открыть: ${esc(r.chapter.title)}"`)}</li>`).join('')}</ul>`:empty('История чтения пока пуста.'))
 +panel('Закладки читалки',bookmarks.length?`<ul class="fp-rows">${bookmarks.map(({c,m})=>`<li><div><strong>${esc(c.title)}</strong><small>Страница ${Math.max(0,m.index)+1}${m.note?' · '+esc(m.note):''}</small></div>${button('Открыть','mark',c.id,`data-bookmark="${esc(m.id)}"`)}</li>`).join('')}</ul>`:empty('Закладки появятся после сохранения в читалке.'));
}
function favorites(stars,history){
 const saved=(S.wishlist||[]).map(byId).filter(foxPublic);
 const arts=stars.filter(a=>recordKind(a)==='arts'),posts=[...new Set([...(S.bookmarks||[]),...(S.favorites||[])])].map(byId).filter(a=>foxPublic(a)&&recordKind(a)==='posts');
 return panel('Любимые арты',arts.length?rows(arts):empty('Сохраняйте любимые арты из галереи.')+link('В галерею','gallery'))
  +panel('Закладки ленты',posts.length?rows(posts):empty('Пока нет сохранённых публикаций.')+link('В ленту','feed'))
  +panel('Список желаний',saved.length?rows(saved):empty('Список желаний пока пуст.'))+historyBlocks(history);
}
function following(){
 const list=foxShownHeroes.filter(h=>foxUserRepository.has('heroFollow',h[0])||foxUserRepository.has('heroFavorite',h[1]));
 return panel('Мои героини',list.length?`<ul class="fp-rows">${list.map(h=>`<li><div><strong>${esc(h[0])}</strong><small>${[foxUserRepository.has('heroFollow',h[0])?'Подписка':'',foxUserRepository.has('heroFavorite',h[1])?'В избранном':''].filter(Boolean).join(' и ')}</small></div>${link('Профиль','hero-'+h[1],`aria-label="Профиль: ${esc(h[0])}"`)}</li>`).join('')}</ul>`:empty('Подпишитесь на героинь, чтобы следить за обновлениями.')+link('Выбрать героинь','characters'));
}
function orders(){
 const list=foxCommerceRepository.history();
 const date=x=>{const d=new Date(x);return x&&Number.isFinite(+d)?d.toLocaleString('ru-RU'):'';};
 return panel('История заказов','<p>Тестовые заказы. Деньги не списываются.</p>'+(list.length?`<ul class="fp-rows">${list.map(o=>`<li><div><strong>${esc(foxOrderStateLabel[o.status]||foxOrderStateLabel.paid)} · ${foxMoney(o.totalKopecks??foxKopecks(o.total||0))}</strong><small>${esc(date(o.date))}</small></div>${link('Детали','fox-order-'+o.id,`aria-label="Открыть заказ ${esc(o.id)}"`)}</li>`).join('')}</ul>`:empty('Пока нет заказов.')+link('В магазин','shop')));
}
function settings(){return panel('Настройки',`<p>Язык: русский. Имя и аватар хранятся только в этом браузере.</p><div class="fp-actions">${button('Имя и аватар','edit')}${link('Конфиденциальность','info-privacy')}${link('FOXIE Studio','admin')}</div>`)
 +panel('Резервная копия',`<p>Импорт сначала проверяет файл. При слиянии текущие данные сохраняются; замена требует отдельного подтверждения.</p>${fxStorageMode==='persistent'?'':'<p role="alert">Временная сессия: данные могут исчезнуть при закрытии страницы. Сохранение и восстановление требуют постоянного хранилища.</p>'}<div class="fp-actions">${button('Экспорт копии','export')}</div><label class="fp-upload">Выбрать резервную копию JSON<input type="file" name="backup" accept=".json,application/json"></label>`);
}
function overviewExtras(club){
 return foxPrivateShortcuts(true)+foxPrivateClub()+panel('На этом устройстве','<div class="fp-shortcuts">'+link('Резервная копия','profile-settings')+link('FOXIE Studio','admin')+'</div>');
}
function icon5(key){
 const paths={chat:'<path d="M21 11a8 8 0 0 1-8 8H5l1-5a8 8 0 1 1 15-3Z"/>',user:'<circle cx="12" cy="8" r="3.3"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/>',library:'<rect x="3" y="3" width="4" height="18" rx="1"/><rect x="8" y="3" width="4" height="18" rx="1"/><path d="m13 5 4-2 6 16-4 2z"/>',book:'<path d="M12 5c-3-2-6-3-10-2v16c4-1 7 0 10 2 3-2 6-3 10-2V3c-4-1-7 0-10 2v16"/>',heart:'<path d="M12 21S2 15 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 7-10 13-10 13Z"/>',crown:'<path d="m2 6 5 4 5-7 5 7 5-4-2.5 12h-15zM5 22h14"/>',bookmark:'<path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"/>',history:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-4v5l4 2"/>',bag:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>',bell:'<path d="M10 21a2 2 0 0 0 4 0M3 18h18c-2-2-2-5-2-8A7 7 0 0 0 5 10c0 3 0 6-2 8Z"/>',settings:'<path d="m10 3-.8 2.4-2.5 1.4-2.5-.5-2 3.4 1.7 1.9v2.8l-1.7 1.9 2 3.4 2.5-.5 2.5 1.4.8 2.4h4l.8-2.4 2.5-1.4 2.5.5 2-3.4-1.7-1.9v-2.8l1.7-1.9-2-3.4-2.5.5-2.5-1.4L14 3Z" transform="translate(0 -1)"/><circle cx="12" cy="12" r="3"/>',chevron:'<path d="m9 6 6 6-6 6"/>'};
 return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]||''}</svg>`;
}
function renderPage(r){
 const current=pane(r), h=reading(), stars=personal(), data=foxProfileLibraryData(), club=clubActive();
 const savedCount=new Set([...stars.map(i=>i.id),...(S.bookmarks||[]).filter(id=>{const a=byId(id);return a&&foxPublic(a)&&recordKind(a)==='posts';})]).size;
 let body;
 switch(current){
  case 'library':body=library();break;
  case 'favorites':body=favorites(stars,h);break;
  case 'heroes':body=following();break;
  case 'orders':body=orders();break;
  case 'settings':body=settings();break;
  case 'reading':body=resume(h,data).split('<section class="fp-panel"><h2>Моя библиотека</h2>')[0];break;
  case 'history':body=historyBlocks(h);break;
  case 'saved':body='';break;
  default:body=resume(h,data)+overviewExtras(club)+(h.length?historyBlocks(h):'');
 }
 if(current==='overview'){
   const item=(title,desc,href,icon)=>`<a class="nc-profile-item" href="#${href}">${icon5(icon)}<span><b>${title}</b>${desc?`<small>${desc}</small>`:''}</span>${icon5('chevron')}</a>`;
   const tier=foxPrivateTier();
   return `<section class="fp pw-profile fx5-profile nc-profile" data-pw-pane="overview" data-pw-tier="${tier}"><div class="nc-profile-content">
     <header class="nc-title nc-spread"><a href="#feed" aria-label="Назад">←</a><h1>Мой профиль</h1><a href="#profile-settings" aria-label="Настройки аккаунта">${icon5('settings')}</a></header>
     <div class="nc-profile-cover"></div>
     <div class="fx5-profile-head nc-profile-head"><div class="fx5-avatar">${icon5('user')}<img class="pw-avatar-img" alt="" hidden></div><a class="nc-btn" href="#profile-settings">Изменить профиль</a><div class="nc-profile-name"><h1>Читатель FOXIE</h1></div></div>
     ${item('Foxy Club',tier==='free'?'Подписка от '+money(foxClubPlans[0].price)+' за 30 дней':tier.toUpperCase(),tier==='free'?'club':'club-member','crown')}
     ${item('Мои героини','Подписки','profile-heroes','heart')}
     <nav class="nc-profile-menu" aria-label="Разделы личного кабинета">
     ${item('Библиотека','','profile-library','library')}${item('Избранное','','profile-favorites','heart')}${item('Продолжить чтение','','profile-reading','book')}
     <button class="nc-profile-item" type="button" data-fp="notices">${icon5('bell')}<span>Уведомления</span>${icon5('chevron')}</button>${item('Настройки','','profile-settings','settings')}${item('Поддержка','','info-support','chat')}
     </nav>
     <div id="fp-body"></div></div></section>`;
 }
 const title=({library:'Библиотека',favorites:'Избранное',reading:'Продолжить чтение',settings:'Настройки',heroes:'Мои героини',saved:'Закладки'})[current]||tabs.find(([id])=>id===current)?.[1]||'Твой мир FOXIE';
 const favTabs=current==='favorites'?'<div class="nc-tabs nc-fav-tabs" role="group" aria-label="Избранное">'+[['art','Иллюстрации'],['feed','Публикации'],['set','Наборы']].map(([id,label])=>`<button type="button" data-nc-fav-tab="${id}" aria-pressed="${ncFavoriteTab===id}">${label}</button>`).join('')+'</div>':'';
 return `<section class="fp pw-profile fx5-profile fx5-profile-sub nc-profile-sub" data-pw-tier="${foxPrivateTier()}" data-pw-pane="${current}" data-nc-fav="${ncFavoriteTab}"><header class="nc-title nc-personal-title"><a href="#profile" aria-label="Назад в профиль">←</a><h1>${title}</h1></header>${favTabs}<div class="fp-content"><div id="fp-body">${body}</div></div></section>`;

}
function openChapter(c,anchor,mark){
 const r=foxEntitlement(c);if(!r.canOpen)return;
 if(mark){const ix=(mark.key&&c.pages?.findIndex((_,i)=>foxReaderPageIdentity(c,i)===mark.key));if(!r.unlocked&&(Number.isInteger(ix)&&ix>=0?ix:mark.index)>=r.pageLimit){go('chapter-'+c.id);return;}}
 if(!r.pageLimit){go('chapter-'+c.id);return;}
 window.fm4Reader.start(c.id,mark?(mark.key||mark.index):undefined,anchor);
}
function rerenderFilters(reset){
 if(reset)Object.assign(filters,base);
 saveFilters();
 const root=document.querySelector('.fp-filters');
 if(reset&&root){for(const input of root.querySelectorAll('[name]'))input.value=filters[input.name];root.querySelector('input')?.focus();}
 const results=filtered(), node=document.querySelector('[data-fp-library]');
 if(node){node.innerHTML=results.html;document.querySelector('[data-fp-count]').textContent='Материалов: '+results.total;}
}
document.addEventListener('input',e=>{const t=e.target;if(active()&&route()==='profile-library'&&t.matches('.fp-filters input[name=query]')){filters.query=valid('query',t.value);rerenderFilters(false);}});
document.addEventListener('change',e=>{
 const t=e.target;if(!active())return;
 if(route()==='profile-library'&&t.matches('.fp-filters select')&&Object.hasOwn(base,t.name)){filters[t.name]=valid(t.name,t.value);rerenderFilters(false);}
 if(route()==='profile-settings'&&t.matches('.fp-upload [name=backup]'))importData(t);
});
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-nc-fav-tab]');
 if(tab){const root=tab.closest('.nc-profile-sub');ncFavoriteTab=tab.dataset.ncFavTab;root.dataset.ncFav=ncFavoriteTab;for(const b of root.querySelectorAll('[data-nc-fav-tab]'))b.setAttribute('aria-pressed',String(b===tab));return;}
 const b=e.target.closest('.fp button[data-fp]');
 if(!b||!active()||!isRoute(route()))return;
 const {fp,id}=b.dataset;
 if(fp==='edit'){b.focus({preventScroll:true});foxProfileEdit();}
 if(fp==='notices')go('info-notifications');
 if(fp==='export')exportData();
 if(fp==='reset')rerenderFilters(true);
 if(['item','chapter','mark'].includes(fp)){
  const item=foxLicensedRecord(id),rights=foxEntitlement(item);
  if(!rights.canOpen)return;
  const k=recordKind(item);
  if(k==='arts')window.fm2Gallery.view(id,[id],b);
  if(k==='chapters'){
   const mark=fp==='mark'?foxReaderRepository.bookmarks(id,i=>foxReaderPageIdentity(item,i)).find(m=>m.id===b.dataset.bookmark):null;
   if(fp!=='mark'||mark)openChapter(item,b,mark);
  }
  if(k==='products')go('product-'+id);
 }
});
const focusEdit=settings=>document.querySelector(settings?'#fp-body [data-fp=edit]':'.fp-hero [data-fp=edit]')?.focus({preventScroll:true});
function syncShell(){
 const tabs=document.querySelector('.fp-tabs'),selected=tabs?.querySelector('[aria-current=page]');
 if(selected&&tabs.scrollWidth>tabs.clientWidth){
  tabs.scrollLeft=Math.max(0,selected.offsetLeft-tabs.firstElementChild.offsetLeft-24);
 }
}
new MutationObserver(syncShell).observe(document.getElementById('app'),{childList:true});
matchMedia('(max-width:940px)').addEventListener('change',syncShell);
syncShell();
window.fm6Profile={active,isRoute,render:renderPage,focusEdit};
})();


;
