
/* FOXIE MASTER V4.4.0 — Desktop Home / Feed / Infinite Gallery implementation.
   Mobile branches deliberately call the V4.3.1 implementations unchanged. */
(()=>{
  const fx44Desktop=()=>matchMedia('(min-width:941px)').matches&&!document.documentElement.classList.contains('fox-phone')&&!document.documentElement.classList.contains('fox-compact');
  Object.assign(paths,{home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5M9 21v-7h6v7"/>',check:'<path d="m5 12 4 4L19 6"/>',images:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="2"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',flag:'<path d="M5 21V4"/><path d="M5 4c6-4 8 4 14 0v10c-6 4-8-4-14 0"/>','message-circle':'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.7 6.8-4.4m-6.8 9 6.8 4.1"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4Z"/>',flame:'<path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-2 4-2 4 0-5-3-8-5-10 0 5-4 8-4 13 0 4 3 7 8 7Z"/>',sparkles:'<path d="m12 3 1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4Z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7Z"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 6"/>',history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l4 2"/>',pin:'<path d="m16 3 5 5-4 1-4 4 1 4-2 2-3-6-6-3 2-2 4 1 4-4Z"/>',layers:'<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',award:'<circle cx="12" cy="8" r="6"/><path d="m8 13-1 8 5-3 5 3-1-8"/>',unlock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 7.5-2"/>',gem:'<path d="M3 8 7 3h10l4 5-9 13Z"/><path d="M3 8h18M7 3l5 18 5-18"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3Z"/>',layout:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',infinity:'<path d="M6.5 16a4.5 4.5 0 1 1 3.2-7.7l4.6 7.4a4.5 4.5 0 1 0 0-6.4l-4.6 7.4A4.5 4.5 0 1 1 6.5 8"/>',expand:'<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',chart:'<path d="M4 20V10m5 10V4m5 16v-7m5 7V7"/>'});
  const fx44HomeMobile=home;
  const fx44FeedMobile=feedPageV2;
  const fx44GalleryMobile=galleryPageV2;
  const fx44GalleryListMobile=galleryList;
  const fx44GalleryCardBase=fxGalleryCard;
  const fx44ItemsBase=fgItemsBase;
  const fx44FgConnectMobile=fgConnect;
  const fx44FgStatusMobile=fgStatus;
  const fx44FgBatchBase=fgBatch;
  const fx44FgMoreBase=fgMore;
  const fx44RenderBase=render;
  const fx44Slides=Object.create(null);
  let fx44CollectionActive='all';
  let fx44FeedObserver=null;
  let fx44FeedState={key:'',items:[],count:5,root:null};

  function fx44IsFuture(item){const t=item?.releaseAt?Date.parse(item.releaseAt):NaN;return Number.isFinite(t)&&t>Date.now();}
  function fx44DateLabel(p){
    if(fx44IsFuture(p))return 'Запланировано · '+new Date(p.releaseAt).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
    if(p.date&&p.date!=='Демо'&&!/1970/.test(String(p.date)))return esc(p.date);
    const raw=p.publishedAt||p.createdAt;
    if(raw){const n=Number(raw);if(Number.isFinite(n)&&n<100000000000)return 'Демо';const d=new Date(Number.isFinite(n)?n:raw);if(!Number.isNaN(d.getTime()))return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});}
    return 'Демо';
  }
  function fx44HeroName(p){return postHero(p)||p.hero||''}
  function fx44PostCategory(p){
    const t=String(p.type||'').toLowerCase(),target=byId(p.target);
    if(target&&S.arts.includes(target)||/арт|иллюстрац/.test(t))return 'Иллюстрации';
    if(target&&S.chapters.includes(target)||/манга|глава/.test(t)||p.target==='manga')return 'Манга';
    if(/закулисье|процесс|behind/.test(t+' '+String(p.title||'').toLowerCase()))return 'Закулисье';
    if(p.authorRole==='team'||p.teamPost)return 'От команды';
    return 'Новости';
  }
  function fx44PostOpen(id){
    const p=byId(id);if(!p){if(id==='demo-pinned-roadmap'){go('gallery');return;}return;}
    if(fx44IsFuture(p)){info('Скоро в FOXIE','Материал запланирован к публикации '+new Date(p.releaseAt).toLocaleString('ru-RU')+'. До этой даты он не открывается.');return;}
    const target=p.target;
    if(target==='manga'){const c=fx44FeaturedChapter();if(c){openChapter(c.id,S.progress[c.id]??0);return}go('manga');return;}
    if(target==='gallery'){go('gallery');return;}
    if(target==='shop'){go('shop');return;}
    const a=byId(target);
    if(a&&S.arts.includes(a)){showArt(a.id);return;}
    if(a&&S.chapters.includes(a)){openChapter(a.id,S.progress[a.id]??0);return;}
    showPost(id);
  }
  function fx44PostMediaList(p){
    const raw=p.attachments||p.images||p.media;
    const list=Array.isArray(raw)?raw.map(x=>typeof x==='string'?x:(x?.src||x?.image||x?.url||'')).filter(Boolean):[];
    return list.length?list:[p.image].filter(Boolean);
  }
  function fx44PostSlide(id,delta){const p=byId(id);if(!p)return;const n=fx44PostMediaList(p).length;if(n<2)return;fx44Slides[id]=((fx44Slides[id]||0)+delta+n)%n;render(false)}
  function fx44PostMenu(id){
    const open=id==='demo-pinned-roadmap'?"go('gallery')":`showPost('${id}')`;
    modal(`<h2>Публикация</h2><div class="fx44-modal-actions"><button class="btn outline" onclick="fx44SharePost('${id}')">${I('arrow')} Скопировать ссылку / поделиться</button><button class="btn outline" onclick="fx44ReportOpen('${id}')">${I('flag')} Пожаловаться</button><button class="btn outline" onclick="${open}">Открыть публикацию</button></div>`);
  }
  async function fx44SharePost(id){
    const url=location.href.split('#')[0]+(id==='demo-pinned-roadmap'?'#gallery':'#post-'+encodeURIComponent(id));
    try{if(navigator.share){await navigator.share({title:'FOXIE',url});toast('Ссылка готова к отправке');}
    else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast('Ссылка скопирована');}
    else{prompt('Скопируйте ссылку на публикацию',url);}}
    catch(e){if(e?.name!=='AbortError')toast('Не удалось поделиться ссылкой');}
  }
  function fx44ReportOpen(id){
    modal(`<h2>Пожаловаться на публикацию</h2><form class="fx44-report" onsubmit="fx44ReportSubmit(event,'${id}')"><label>Причина<select name="reason" required><option value="">Выберите причину</option><option>Спам</option><option>Нарушение правил</option><option>Неподходящий контент</option><option>Нарушение авторских прав</option><option>Другое</option></select></label><label>Комментарий<textarea name="note" maxlength="500" placeholder="Дополнительная информация (необязательно)"></textarea></label><button class="btn" type="submit">Сохранить жалобу</button></form><p class="fx44-local-note">Локальная очередь демонстрационной версии. На сервер жалоба не отправляется.</p>`,true);
  }
  async function fx44ReportSubmit(e,id){
    e.preventDefault();const fd=new FormData(e.target),reason=String(fd.get('reason')||''),note=String(fd.get('note')||'').trim();
    if(!reason)return;
    if(await commitV4(()=>{S.reports??=[];S.reports.unshift({id:uid(),postId:id,reason,note,createdAt:Date.now(),status:'new'});})){closeModal();toast('Жалоба сохранена в локальной очереди Studio');}
  }
  async function fx44TogglePostBookmark(id){
    if(await commitV4(()=>{S.bookmarks??=[];S.bookmarks=S.bookmarks.includes(id)?S.bookmarks.filter(x=>x!==id):[...S.bookmarks,id];})){render(false);toast(S.bookmarks.includes(id)?'Добавлено в закладки':'Удалено из закладок');}
  }
  async function fx44ToggleNotice(name){
    if(await commitV4(()=>{S.followNotices??=[];S.followNotices=S.followNotices.includes(name)?S.followNotices.filter(x=>x!==name):[...S.followNotices,name];})){render(false);toast(S.followNotices.includes(name)?'Уведомления включены':'Уведомления выключены');}
  }
  function fx44PostCard(p,index=0){
    const hero=fx44HeroName(p),h=v2HeroByName(hero),author=p.author||h?.[0]||'FOXIE Studio',avatar=p.authorAvatar||(h?A[h[3]]:A.feed3),media=fx44PostMediaList(p),slide=Math.min(fx44Slides[p.id]||0,Math.max(0,media.length-1)),large=index===0;
    const cat=fx44PostCategory(p),commentsList=S.comments[p.id]||[],liked=S.likes.includes(p.id),saved=(S.bookmarks||[]).includes(p.id),tags=Array.isArray(p.tags)?p.tags.slice(0,4):[hero,cat].filter(Boolean);
    const actionLabel=fx44IsFuture(p)?'Запланировано':p.pinned?'Подробнее':p.target==='manga'?'Читать главу':p.target==='gallery'?'Открыть галерею':p.target==='shop'?'Посмотреть коллекцию':byId(p.target)&&S.chapters.includes(byId(p.target))?'Читать главу':'Открыть арт';
    return `<article class="fx44-post ${large?'featured':''}" data-post-id="${esc(p.id)}">
      <header class="fx44-post-head"><img src="${safeimg(avatar)}" alt=""><div class="fx44-author"><strong>${esc(author)}${author==='FOXIE Studio'?' <span class="fx44-verified">✓</span>':''}</strong><small>${fx44DateLabel(p)} · ${esc(p.type||cat)}</small></div><button class="fx44-more" aria-label="Меню публикации" onclick="fx44PostMenu('${p.id}')">•••</button></header>
      <div class="fx44-media-wrap"><button class="fx44-post-media" aria-label="Открыть публикацию" onclick="fx44PostOpen('${p.id}')"><img src="${safeimg(media[slide]||p.image)}" alt="${esc(p.title)}" loading="lazy"></button>${media.length>1?`<span class="fx44-slide-count">${slide+1}/${media.length}</span><button class="fx44-slide prev" aria-label="Предыдущее изображение" onclick="fx44PostSlide('${p.id}',-1)">‹</button><button class="fx44-slide next" aria-label="Следующее изображение" onclick="fx44PostSlide('${p.id}',1)">›</button>`:''}<span class="fx44-media-kind">${p.featured?'FEATURED · ':''}${esc(cat)}</span></div>
      <div class="fx44-post-content"><div class="fx44-post-copy"><h3>${esc(p.title)}</h3><p>${esc(p.desc||'')}</p></div>
      ${tags.length?`<div class="fx44-tags">${tags.map(t=>`<button data-tag="${esc(t)}" onclick="fx44Tag(this.dataset.tag)">#${esc(t)}</button>`).join('')}</div>`:''}
      <div class="fx44-post-actions"><button class="${liked?'on':''}" data-like="${p.id}" onclick="like('${p.id}')" aria-label="Нравится">${I('heart')} <span>${liked?'Ваша реакция':'Нравится'}</span></button>${p.pinnedDemo?'':`<button onclick="fxReadPost('${p.id}')">${I('message-circle')} <span>${commentsList.length} комментариев</span></button>`}<button onclick="fx44SharePost('${p.id}')">${I('share')} <span>Поделиться</span></button>${p.pinnedDemo?'':`<button class="${saved?'on':''}" onclick="fx44TogglePostBookmark('${p.id}')">${I('bookmark')} <span>${saved?'В закладках':'Сохранить'}</span></button>`}<button class="fx44-post-cta" onclick="fx44PostOpen('${p.id}')">${actionLabel} →</button></div>
      ${large&&!p.pinnedDemo?`<div class="fx44-comments"><div class="fx44-comments-head"><strong>Комментарии (${commentsList.length})</strong><button class="link" onclick="fxReadPost('${p.id}')">Показать все →</button></div>${commentsList.slice(-2).map(c=>`<div class="fx44-comment"><span class="fx44-comment-avatar">${esc(String(c.name||'Г').slice(0,1))}</span><div><strong>${esc(c.name||'Гость')}</strong><p>${esc(c.text)}</p></div></div>`).join('')||'<p class="fx44-no-comments">Пока нет комментариев. Начните обсуждение.</p>'}<form class="fx44-comment-form" onsubmit="addComment(event,'${p.id}')"><textarea name="comment" required maxlength="500" placeholder="Написать комментарий…"></textarea><button class="btn small" type="submit" aria-label="Отправить комментарий">➤</button></form></div>`:''}</div>
    </article>`;
  }
  function fx44FeedCategory(p){return fx44PostCategory(p)}
  function fx44UpcomingItems(){
    const arts=S.arts.filter(a=>!a.archived&&fx44IsFuture(a)).map(a=>({originalId:a.id,releaseKind:'art',title:a.title,image:a.image,desc:a.desc,hero:a.hero,access:a.access,price:a.price,releaseAt:a.releaseAt,type:'Новый арт',tags:[a.hero,'Иллюстрации'].filter(Boolean)}));
    const chapters=S.chapters.filter(c=>!c.archived&&fx44IsFuture(c)).map(c=>({originalId:c.id,releaseKind:'chapter',title:c.title,image:c.image,desc:c.desc,series:c.series,releaseAt:c.releaseAt,access:c.access,club:c.club,type:'Новая глава',tags:['Манга',c.series].filter(Boolean)}));
    const linked=new Set([...arts.map(x=>x.originalId),...chapters.map(x=>x.originalId)]);
    const posts=S.posts.filter(p=>!p.archived&&!p.pinned&&fx44IsFuture(p)&&!linked.has(p.target)).map(p=>({originalId:p.id,releaseKind:'post',title:p.title,image:p.image,desc:p.desc,hero:fx44HeroName(p),releaseAt:p.releaseAt,type:p.type||'Анонс',tags:p.tags||[]}));
    return [...arts,...chapters,...posts].sort((a,b)=>Date.parse(a.releaseAt)-Date.parse(b.releaseAt));
  }
  function fx44ScheduleCard(p){
    const kind=p.releaseKind==='art'?'Иллюстрация':p.releaseKind==='chapter'?'Глава манги':'Анонс';
    const gate=p.access==='club'||p.club?'Клуб':p.access==='paid'?'Premium':'';
    return `<article class="fx44-schedule-card"><button class="fx44-schedule-cover" onclick="fx44ReleaseOpen('${p.originalId}','${p.releaseKind}')">${img(p.image,p.title)}<span>${gate?I('lock')+' '+gate:'Запланировано'}</span></button><div class="fx44-schedule-copy"><span class="kicker">${esc(kind)} · ${esc(p.hero||p.series||'FOXIE')}</span><h3>${esc(p.title)}</h3><p>${esc(p.desc||'Новый материал появится в FOXIE в указанное время.')}</p><div class="fx44-schedule-date">${I('calendar')} ${new Date(p.releaseAt).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</div></div><div class="fx44-schedule-action"><span class="fx44-scheduled-badge">${I('clock')} Скоро</span><button class="btn outline small" onclick="fx44ReleaseOpen('${p.originalId}','${p.releaseKind}')">Подробнее →</button></div></article>`;
  }
  function fx44ReleaseOpen(id,kind){
    const item=byId(id);if(!item)return;
    if(fx44IsFuture(item)){info('Скоро в FOXIE','Материал запланирован к публикации '+new Date(item.releaseAt).toLocaleString('ru-RU')+'. До этой даты полный материал не открывается.');return;}
    if(kind==='art'){showArt(id);return;}if(kind==='chapter'){openChapter(id,S.progress[id]??0);return;}fx44PostOpen(id);
  }
  function fx44FeedItems(){
    let items=fxFeedMode==='Расписание'?fx44UpcomingItems().map(x=>({...x,id:`schedule-${x.releaseKind}-${x.originalId}`,scheduleItem:true})):orderedPosts().filter(p=>!p.archived&&!p.pinned&&!fx44IsFuture(p));
    if(fxFeedMode==='Расписание')items.sort((a,b)=>Date.parse(a.releaseAt)-Date.parse(b.releaseAt));
    else if(fxFeedMode==='Популярное'||fxFeedSort==='Популярные')items.sort((a,b)=>Number(S.likes.includes(b.id))-Number(S.likes.includes(a.id))||fx43Date(b)-fx43Date(a));
    else if(fxFeedMode==='Новое')items.sort((a,b)=>fx43Date(b)-fx43Date(a)||a.id.localeCompare(b.id));
    else items.sort((a,b)=>{const rank=p=>p.featured?2:(fx44HeroName(p)==='Мия'&&fx44PostCategory(p)==='Иллюстрации'?1:0);return rank(b)-rank(a)||fx43Date(b)-fx43Date(a)||a.id.localeCompare(b.id)});
    if(fxFeedMode==='Подписки')items=items.filter(p=>followed(fx44HeroName(p)));
    if(fxFeedMode==='Закладки')items=items.filter(p=>(S.bookmarks||[]).includes(p.id));
    if(fxFeedMode==='Избранное')items=items.filter(p=>S.favorites.includes(p.id));
    if(fxFeedMode==='История')items=items.filter(p=>(S.seenPosts||[]).includes(p.id));
    if(fxFeedHero!=='Все')items=items.filter(p=>fx44HeroName(p)===fxFeedHero);
    if(feedTab!=='Все')items=items.filter(p=>fx44FeedCategory(p)===feedTab);
    return items;
  }
  function fx44FeedConnect(){
    fx44FeedObserver?.disconnect();const root=document.querySelector('#fx44FeedStream');if(!root)return;fx44FeedState.root=root;
    const end=document.querySelector('#fx44FeedSentinel');if(!end||fx44FeedState.count>=fx44FeedState.items.length)return;
    if('IntersectionObserver'in window){fx44FeedObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))fx44FeedMore()},{rootMargin:'0px 0px 300px 0px'});fx44FeedObserver.observe(end);}
    else end.innerHTML='<button class="btn outline small" onclick="fx44FeedMore()">Показать ещё публикации ↓</button>';
  }
  function fx44FeedMore(){
    const root=document.querySelector('#fx44FeedStream');if(!root||root!==fx44FeedState.root||route()!=='feed')return;
    const start=fx44FeedState.count,end=Math.min(start+5,fx44FeedState.items.length);if(end<=start)return;
    root.insertAdjacentHTML('beforeend',fx44FeedState.items.slice(start,end).map((p,i)=>fxFeedMode==='Расписание'?fx44ScheduleCard(p):fx44PostCard(p,start+i)).join(''));
    fx44FeedState.count=end;const sentinel=document.querySelector('#fx44FeedSentinel');if(sentinel)sentinel.innerHTML=fx44FeedState.count<fx44FeedState.items.length?'<span>Загружаем новые публикации…</span>':'<span>Вы посмотрели все доступные публикации</span>';
    fx44FeedConnect();
  }
  function fx44PinnedCard(p){return `<article class="fx44-pinned-card"><button class="fx44-pinned-thumb" onclick="fx44PostOpen('${p.id}')">${img(p.image,p.title)}</button><div class="fx44-pinned-copy"><span class="kicker">${I('pin')} Закреплённая публикация</span><h3>${esc(p.title)}</h3><p>${esc(p.desc||'')}</p><small>${fx44DateLabel(p)} · ${esc(p.type||'Новости')}</small><div class="fx44-tags">${(p.tags||[]).slice(0,3).map(t=>`<button data-tag="${esc(t)}" onclick="fx44Tag(this.dataset.tag)">#${esc(t)}</button>`).join('')}</div></div><div class="fx44-pinned-actions"><button class="btn outline small" onclick="fx44SharePost('${p.id}')">${I('share')} Поделиться</button><button class="btn small" onclick="fx44PostOpen('${p.id}')">Подробнее →</button></div></article>`;}
  function fx44ClubMini(){return `<section class="fxpanel fxclubmini fx44-feed-club"><div class="fx44-club-mark">${I('crown')}</div><h3>FOXIE CLUB</h3><p>Новые образы, закрытые главы манги, авторские подборки и материалы FOXIE Studio — в одном клубном пространстве.</p><ul><li>Эксклюзивные публикации</li><li>Манга и комиксы</li><li>Тематические арт-серии</li><li>Клубные привилегии</li></ul><button class="btn small" onclick="go('club')">Вступить в клуб →</button></section>`;}
  function fx44FeedModeButton(key,label,icon){return `<button class="${fxFeedMode===key?'active':''}" onclick="fxFeedSet('mode','${key}')">${I(icon)}<span>${label}</span></button>`}
  function fx44FeedPage(){
    const items=fx44FeedItems(),pinned=S.posts.find(p=>p.pinned&&!p.archived&&!fx44IsFuture(p))||{id:'demo-pinned-roadmap',title:'Дорожная карта FOXIE: весна — лето',type:'Новости',image:V3.gallery8||A.feed3,desc:'Новые главы манги, арт-серии, события и материалы студии. Демонстрационная редакционная публикация.',target:'gallery',date:'Демо',author:'FOXIE Studio',authorRole:'team',tags:['Новости','План релизов','FOXIE'],pinned:true,pinnedDemo:true},pinnedVisible=fxFeedMode==='Лента'&&(feedTab==='Все'||fx44FeedCategory(pinned)===feedTab)&&(fxFeedHero==='Все'||fx44HeroName(pinned)===fxFeedHero);
    const key=JSON.stringify([fxFeedMode,fxFeedHero,fxFeedSort,fxFeedLayout,feedTab]);
    if(key!==fx44FeedState.key){fx44FeedState.key=key;fx44FeedState.count=5;}
    fx44FeedState.items=items;fx44FeedState.count=Math.min(items.length,Math.max(5,fx44FeedState.count));
    const modes=[['Лента','Лента','home'],['Популярное','Популярное','flame'],['Новое','Новое','sparkles'],['Расписание','Расписание','calendar'],['Подписки','Подписки','users'],['Закладки','Закладки','bookmark'],['Избранное','Избранное','heart'],['История','История','history']];
    const posts=items.slice(0,fx44FeedState.count);
    const chapter=fx44FeaturedChapter(),product=S.products.find(x=>!x.archived),totalComments=Object.values(S.comments||{}).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0);
    return fxShell(fxHero(1,'Лента FOXIE','Новости, иллюстрации, закулисье и истории от героинь FOXIE.','', 'FOXIE WORLD / STUDIO × MIDNIGHT'),
      `<div class="fx44-feed-page"><div class="fxfeed fx44-feed-grid">
        <aside class="fxpanel fxside fxsticky fx44-feed-left"><button class="btn fx44-create" onclick="go('admin')">${I('edit')} Создать публикацию</button><small class="fx44-studio-note">Локальная панель Studio · демонстрационный режим</small>
          <nav class="fx44-feed-menu">${modes.map(m=>fx44FeedModeButton(...m)).join('')}</nav><hr>
          <div class="fx44-sub-head"><h3>Мои подписки</h3><span>${(S.followed||[]).length}</span></div>
          <div class="fx44-subscriptions">${foxListMap(h=>`<div class="fx44-sub-row"><button class="fx44-sub-person" onclick="fxFeedSet('hero','${h[0]}')">${img(A[h[3]],h[0])}<span>${h[0]}</span></button><button class="fx44-bell ${S.followNotices?.includes(h[0])?'on':''}" title="Уведомления ${S.followNotices?.includes(h[0])?'включены':'выключены'}" aria-label="Переключить уведомления ${h[0]}" onclick="fx44ToggleNotice('${h[0]}')">${I('bell')}</button><button class="fx44-follow-mini ${followed(h[0])?'on':''}" onclick="followHero('${h[0]}')" aria-label="${followed(h[0])?'Отписаться':'Подписаться'} на ${h[0]}">${followed(h[0])?'✓':'+'}</button></div>`).join('')}</div>
          <hr>${fx44ClubMini()}</aside>
        <main class="fx44-feed-main"><div class="fxbar fx44-feed-tabs">${[['Все','Все публикации'],['Иллюстрации','Иллюстрации'],['Манга','Манга'],['Новости','Новости'],['Закулисье','Закулисье'],['От команды','От команды']].map(([v,t])=>`<button class="filter ${feedTab===v?'active':''}" aria-pressed="${feedTab===v}" onclick="fxFeedTab('${v}')">${t}</button>`).join('')}</div>
          <div class="fxbar fx44-feed-controls"><select aria-label="Героиня" onchange="fxFeedSet('hero',this.value)">${v2Options(['Все',...foxListMap(h=>h[0])],fxFeedHero)}</select><select aria-label="Сортировка" onchange="fxFeedSet('sort',this.value)">${v2Options(['Сначала новые','Популярные'],fxFeedSort)}</select><span class="fx44-view-switch"><button class="filter ${fxFeedLayout==='grid'?'active':''}" onclick="fxFeedSet('layout','grid')" aria-label="Сетка">▦</button><button class="filter ${fxFeedLayout==='list'?'active':''}" onclick="fxFeedSet('layout','list')" aria-label="Список">☰</button></span></div>
          ${pinnedVisible?`<div class="fx44-pinned">${fx44PinnedCard(pinned)}</div>`:''}
          <div id="fx44FeedStream" class="${fxFeedMode==='Расписание'?'fx44-schedule-list':'fx44-post-grid '+(fxFeedLayout==='list'?'list':'')}">${posts.map((p,i)=>fxFeedMode==='Расписание'?fx44ScheduleCard(p):fx44PostCard(p,i)).join('')||fxEmpty(fxFeedMode==='Расписание'?'Расписание пока пустое. Добавьте будущие даты для артов, глав или анонсов в FOXIE Studio.':'Публикаций по выбранным фильтрам пока нет.')}</div>
          <div id="fx44FeedSentinel" class="fx44-feed-sentinel" role="status">${fx44FeedState.count<items.length?'<span>Показать ещё публикации можно прокруткой вниз</span>':items.length?'<span>Вы посмотрели все доступные публикации</span>':''}</div>
        </main>
        <aside class="fxright fx44-feed-right">
          ${fx44Desktop()?fx49TodaySection():`<section class="fxpanel fx44-right-panel"><h3>⚡ Актуально сегодня</h3>${chapter?`<button class="fx44-right-cover" onclick="openChapter('${chapter.id}',${S.progress[chapter.id]??0})">${img(chapter.image,chapter.title)}</button><strong>${esc(chapter.title)}</strong><p>${esc(chapter.desc||'Новая история FOXIE')}</p><button class="btn small" onclick="openChapter('${chapter.id}',${S.progress[chapter.id]??0})">${I('book')} Читать сейчас →</button>`:'<p>Новые истории появятся после публикации в Studio.</p>'}</section>`}
          <section class="fxpanel fx44-right-panel"><h3># Темы FOXIE</h3><div class="fx44-topic-tags">${foxListMap(h=>`<button onclick="fxFeedSet('hero','${h[0]}')">#${h[0]}</button>`).join('')}<button onclick="fxFeedTab('Манга')">#Манга</button><button onclick="fxFeedTab('Иллюстрации')">#Иллюстрации</button><button onclick="fxFeedTab('Закулисье')">#Закулисье</button><button onclick="fxFeedTab('Новости')">#Новости</button><button onclick="fxFeedTab('Все')">#FOXIE</button></div></section>
          <section class="fxpanel fx44-right-panel"><h3>${I('chart')} Статистика ленты</h3><div class="fx44-statline"><span>Публикации</span><strong>${S.posts.filter(p=>!p.archived).length}</strong></div><div class="fx44-statline"><span>Иллюстрации</span><strong>${S.arts.filter(a=>!a.archived).length}</strong></div><div class="fx44-statline"><span>Главы манги</span><strong>${S.chapters.filter(c=>!c.archived).length}</strong></div><div class="fx44-statline"><span>Комментарии</span><strong>${totalComments}</strong></div><div class="fx44-statline"><span>Ваши подписки</span><strong>${(S.followed||[]).length}</strong></div><small class="fx44-local-note">Локальная статистика этого браузера</small></section>
          <section class="fxpanel fx44-right-panel"><h3>${I('calendar')} Ближайшие релизы</h3>${(()=>{const releases=fx44UpcomingItems().slice(0,3);return releases.length?releases.map(x=>`<button class="fx44-release" onclick="fx44ReleaseOpen('${x.originalId}','${x.releaseKind}')"><strong>${esc(x.title)}</strong><small>${new Date(x.releaseAt).toLocaleDateString('ru-RU')}</small></button>`).join(''):'<p class="fx44-empty-note">Пока нет опубликованных дат релизов. Добавьте дату в FOXIE Studio.</p><button class="link" onclick="go(\'admin\')">Настроить расписание →</button>'})()}</section>
          ${product?`<section class="fxpanel fx44-right-panel"><h3>Рекомендуемое</h3><button class="fx44-right-cover" onclick="showProduct('${product.id}')">${img(product.image,product.title)}</button><strong>${esc(product.title)}</strong><p>${esc(product.desc||'')}</p><button class="btn small" onclick="showProduct('${product.id}')">Подробнее →</button></section>`:''}
          ${fx44ClubMini()}
        </aside>
      </div>${foxSharedClub('feed')}</div>`);
  }
  function fx44FeaturedChapter(){
    const all=S.chapters.filter(c=>!c.archived&&!fx44IsFuture(c)&&Array.isArray(c.pages)&&c.pages.length);
    return all.sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0)||(Number(b.chapterNumber)||S.chapters.indexOf(b))-(Number(a.chapterNumber)||S.chapters.indexOf(a)))[0]||null;
  }
  function fx44BookmarkChapter(id){
    commitV4(()=>{S.mrBookmarks??={};if(S.mrBookmarks[id]!=null)delete S.mrBookmarks[id];else S.mrBookmarks[id]=S.progress[id]??0;}).then(ok=>{if(ok){render(false);toast(S.mrBookmarks?.[id]!=null?'Закладка сохранена':'Закладка удалена')}});
  }
  function fx44HomeResume(){
    if(foxDesktop())return foxHomeResumeCard();
    const started=S.chapters.filter(c=>S.progress[c.id]!=null&&!c.archived&&!fx44IsFuture(c)).sort((a,b)=>(Number(S.readingState?.[b.id]?.updatedAt)||0)-(Number(S.readingState?.[a.id]?.updatedAt)||0));
    const c=started[0],start=S.chapters.find(x=>!x.archived&&!fx44IsFuture(x)&&access(x))||S.chapters.find(x=>!x.archived&&!fx44IsFuture(x)&&mrLimit(x)>0)||S.chapters.find(x=>!fx44IsFuture(x));
    if(c){const page=Math.min((S.progress[c.id]||0)+1,c.pages.length),pct=Math.round(page/Math.max(1,c.pages.length)*100),bookmarked=S.mrBookmarks?.[c.id]!=null;return `<div class="fx44-personal-card"><div class="fx44-personal-cover">${img(foxDesktop()?foxMangaChapterCover(c):c.image,c.title)}</div><div class="fx44-personal-copy"><span class="kicker">ВАША БИБЛИОТЕКА</span><h3>${esc(c.title)}</h3><p>Продолжить с страницы ${page}</p><div class="fx44-progress"><span style="width:${pct}%"></span></div><small>${page} / ${c.pages.length} страниц · ${pct}%</small></div><div class="fx44-personal-actions"><button class="fx44-bookmark ${bookmarked?'on':''}" onclick="fx44BookmarkChapter('${c.id}')" aria-label="Закладка">${I('bookmark')}</button><button class="btn" onclick="openChapter('${c.id}')">${I('book')} Продолжить →</button></div></div>`;}
    return `<div class="fx44-personal-card fx44-personal-empty"><div class="fx44-personal-cover">${img(start&&foxDesktop()?foxMangaChapterCover(start):start?.image||A.manga,'Мир лисичек')}</div><div class="fx44-personal-copy"><span class="kicker">ВАША БИБЛИОТЕКА</span><h3>Начните свою первую историю</h3><p>Ваш прогресс чтения будет сохранён в этом браузере, если доступно постоянное хранилище.</p></div><div class="fx44-personal-actions"><button class="btn" onclick="${start?`openChapter('${start.id}',0)`:`go('manga')`}">${I('book')} ${start?(access(start)?'Читать бесплатно':'Читать фрагмент'):'Открыть мангу'} →</button></div></div>`;
  }
  function fx44HomePostCard(p){const cat=fx44PostCategory(p);if(foxDesktop())return foxHomeArtPost(p,cat,fx44DateLabel(p));return `<article class="card fx44-home-post"><button class="cover" onclick="fx44PostOpen('${p.id}')">${img(p.image,p.title)}<span class="tag">${esc(p.type||cat)}</span></button><div class="card-body"><h3><button data-home-post="${esc(p.id)}" onclick="showPost(this.dataset.homePost)">${esc(p.title)}</button></h3><p>${esc(p.desc||'')}</p><div class="meta"><span>${I('calendar')} ${fx44DateLabel(p)}</span><button data-like="${p.id}" onclick="like('${p.id}')" aria-label="Нравится">${I('heart')} ${S.likes.includes(p.id)?1:0}</button></div></div></article>`}
  function fx44Home(){
    const fallback=fx44FeaturedChapter(),featured=foxDesktop()?foxHomeRecommendation(fallback):fallback,fresh=foxPublicServerOnly?[]:orderedPosts().filter(p=>!p.archived&&!p.pinned&&!p.designDemo&&!fx44IsFuture(p)).slice(0,4),products=foxContentRepository.published(['products']).slice(0,4);
    return `<div class="fx44-home"><div class="hero"><img class="heroart" data-fui-image="home.hero" src="${foxieAppearanceBlank}" alt="Мия, Эми, Акане, Рин и Юна в ночной студии"><div class="hero-copy"><span class="eyebrow">АВТОРСКАЯ АНИМЕ-ВСЕЛЕННАЯ</span><h1>Foxy <em>Club</em></h1><p>Увлекательные истории, манга и премиальные иллюстрации из мира FOXIE Studio.</p><div class="actions">${btn('▶ Исследовать мир','characters')}${btn(I('book')+' Читать мангу','manga','outline')}</div></div></div>
      <div class="wrap fx44-home-wrap"><section class="fx44-personal-row"><div class="fx44-personal-title"><h2>ВАШ МИР FOXIE</h2><p>Продолжить чтение и вернуться к любимым историям.</p></div>${fx44HomeResume()}</section>${foxHome711Quick()}
      ${section(heading('Лента FOXIE','Новости, обновления, релизы и закулисье создания вселенной.','Все новости','feed')+`<div class="cards feed-grid">${fresh.map(fx44HomePostCard).join('')||'<p class="empty">Новые публикации появятся здесь.</p>'}</div>`)}
      <div class="manga-feature fx44-manga-feature">${(foxDesktop()?img(featured&&foxDesktop()?foxMangaChapterCover(featured):featured?.image||A.manga,'Панели манги').replace('<img ','<img data-fox-featured-cover="'+esc(featured?.id||'')+'" '):img(featured&&foxDesktop()?foxMangaChapterCover(featured):featured?.image||A.manga,'Панели манги'))}<div class="manga-copy"><span class="kicker">РЕКОМЕНДУЕМАЯ МАНГА</span><h2>${esc(featured?.title||'Мир лисичек')}</h2><p>${foxDesktop()?foxHomeFeaturedDescription(featured):esc(featured?.desc||'Маленькие истории и приключения любимых героинь.')}</p><button class="btn" onclick="${featured?foxDesktop()?`foxHomeReadAction('${esc(featured.id)}')`:`openChapter('${featured.id}',${S.progress[featured.id]??0})`:`go('manga')`}">${I('book')} ${!featured?'Открыть каталог':access(featured)?'Читать главу':mrLimit(featured)>0?'Читать фрагмент':'Открыть главу'} →</button></div></div>
      <section class="section home-gallery" id="home-gallery">${heading('Галерея','Подборка лучших иллюстраций из мира FOXIE. Высокое качество, авторский стиль, эксклюзивные работы.','В галерею','gallery')}${homeFilterbar()}${mosaic()}</section>
      ${section(heading('Цифровой магазин','Премиальные цифровые материалы: иллюстрации, артбуки, обои и манга.','В магазин','shop')+`<div class="cards shop-grid fx44-home-shop">${(foxPublicServerOnly||window.foxieStudioPublic?.shopSetsActive?.()===true)?'<div data-foxie-shop-home><p role="status">Загружаем наборы…</p></div>':products.map(productCard).join('')}</div>`)}
      ${section(heading('Наши героини','Восемь героинь, восемь характеров. Один мир.','Все героини','characters')+`<div class="cards characters-grid">${foxHome711Heroes()}</div>`)}
      </div>${foxClubPremiumCard('home')}</div>`;
  }

  // Gallery filters: purchased is a real access filter, separate from favorites and premium.
  fxGalleryCard=function(x,i,editorial){
    const html=fx44GalleryCardBase(x,i,editorial);
    if(!fx44Desktop()||access(x))return html;
    const label=x.access==='club'?'Клубный контент':'Премиум-контент';
    const note=x.access==='club'?'Доступен участникам FOXIE CLUB':'Откройте полный оригинал';
    return html.replace('</button><span class="tag',`<span class="fx44-lock-overlay">${I('lock')}<strong>${label}</strong><small>${note}</small></span></button><span class="tag`);
  };
  galleryItems=function(){
    const accessMode=galleryAccess;galleryAccess=(accessMode==='Купленные'||accessMode==='Эксклюзивы')?'Все':accessMode;
    let a=fx44ItemsBase().filter(x=>!x.archived&&!fx44IsFuture(x));
    galleryAccess=accessMode;
    if(accessMode==='Купленные')a=a.filter(x=>isOwned(x.id));else if(accessMode==='Эксклюзивы')a=a.filter(x=>x.access==='paid'||x.access==='club');
    return a.filter(x=>FG.type==='Все'||ivType(x)===FG.type).filter(x=>FG.personal==='Все'||(FG.personal==='Приобретённые'?isOwned(x.id):FG.personal==='Недавние'?(S.fgHistory||[]).includes(x.id):FG.personal==='Непросмотренные'?!(S.fgHistory||[]).includes(x.id):true));
  };
  function fx44GalleryAccess(v){
    if(v==='Купленные'){galleryAccess='Все';FG.personal='Приобретённые';}
    else{galleryAccess=v;FG.personal='Все';}
    render(false);
  }
  function fx44GalleryAll(){galleryAccess='Все';FG.personal='Все';FG.type='Все';render(false)}
  function fx44GalleryCollection(key){
    fx44CollectionActive=key;galleryAccess='Все';FG.personal='Все';FG.type='Все';currentFilter='Все';gallerySort='Новые';galleryQuery='';
    if(typeof foxDesktop==='function'&&foxDesktop()){}else if(key==='mia')currentFilter='Мия';else if(key==='night')galleryQuery='город';else if(key==='five')galleryQuery='пять';else if(key==='sakura')galleryQuery='сакура';
    render(false);
  }
  function fx44CollectionCount(key){
    const q={mia:a=>a.hero==='Мия',night:a=>/город|ночь|неон/i.test(a.title+' '+a.desc),five:a=>/пять|лисич/i.test(a.title+' '+a.desc),sakura:a=>/сакур/i.test(a.title+' '+a.desc)}[key];
    return S.arts.filter(a=>!a.archived&&q(a)).length;
  }
  function fx44PresetSave(){
    modal(`<h2>Сохранить подборку</h2><form class="fx44-report" onsubmit="fx44PresetSubmit(event)"><label>Название подборки<input name="name" maxlength="40" required placeholder="Например, Мои любимые арты"></label><p class="fx44-local-note">Сохранятся героиня, доступ, тип медиа, сортировка, поиск и режим просмотра.</p><button class="btn" type="submit">${I('bookmark')} Сохранить фильтры</button></form>`,false);
  }
  async function fx44PresetSubmit(e){
    e.preventDefault();const name=String(new FormData(e.target).get('name')||'').trim();if(!name)return;
    const preset={id:uid(),name,filter:{hero:currentFilter,access:galleryAccess,sort:gallerySort,query:galleryQuery,view:galleryView,type:FG.type,personal:FG.personal,...(typeof foxDesktop==='function'&&foxDesktop()?{advanced:foxGalleryPresetExtra()}: {})}};
    if(await commitV4(()=>{S.galleryPresets??=[];S.galleryPresets.unshift(preset)})){closeModal();render(false);toast('Подборка сохранена');}
  }
  function fx44PresetApply(id){
    const p=(S.galleryPresets||[]).find(x=>x.id===id);if(!p)return;const f=p.filter||{};currentFilter=f.hero||'Все';galleryAccess=f.access||'Все';gallerySort=f.sort||'Новые';galleryQuery=f.query||'';galleryView=f.view||'mosaic';FG.type=f.type||'Все';FG.personal=f.personal||'Все';if(typeof foxDesktop==='function'&&foxDesktop())foxGalleryApplyPreset(f.advanced);render(false);
  }
  async function fx44PresetDelete(id){if(!confirm('Удалить сохранённую подборку?'))return;if(await commitV4(()=>{S.galleryPresets=(S.galleryPresets||[]).filter(x=>x.id!==id)})){render(false);toast('Подборка удалена');}}
  function fx44PresetRename(id){const p=(S.galleryPresets||[]).find(x=>x.id===id);if(!p)return;modal(`<h2>Переименовать подборку</h2><form class="fx44-report" onsubmit="fx44PresetRenameSubmit(event,'${id}')"><label>Новое название<input name="name" maxlength="40" required value="${esc(p.name)}"></label><button class="btn" type="submit">Сохранить название</button></form>`,false);}
  async function fx44PresetRenameSubmit(e,id){e.preventDefault();const name=String(new FormData(e.target).get('name')||'').trim();const p=(S.galleryPresets||[]).find(x=>x.id===id);if(!p||!name)return;if(await commitV4(()=>{p.name=name})){closeModal();render(false);toast('Название обновлено');}}
  function fx44GalleryList(){
    const key=fgKey(),a=fxGalleryOrder(galleryItems());if(key!==FG.key){FG.key=key;FG.count=14;}FG.items=a;FG.count=Math.min(a.length,Math.max(14,FG.count));
    const chunks=[];for(let i=0;i<FG.count;i+=14)chunks.push(fgBatch(a.slice(i,Math.min(i+14,FG.count)),i));
    return `<div id="fgStream">${chunks.join('')||'<div class="fg-empty">По этим фильтрам ничего не найдено. Попробуйте изменить подборку.</div>'}</div><div id="fgStatus" role="status" aria-live="polite">${fgStatus()}</div>`;
  }
  function fx44GalleryPage(){
    const arts=S.arts.filter(a=>!a.archived),presets=S.galleryPresets||[],premium=arts.filter(a=>a.access==='paid').length,club=arts.filter(a=>a.access==='club').length;
    const accessChips=['Все','Бесплатно','Премиум','Клуб','Купленные','Избранное'];
    const activeAccess=FG.personal==='Приобретённые'?'Купленные':galleryAccess;
    const sideCats=[['Все работы','Все','images',arts.length],['Иллюстрации','Иллюстрация','image',arts.filter(a=>ivType(a)==='Иллюстрация').length],['GIF','GIF','film',arts.filter(a=>ivType(a)==='GIF').length],['Видео','Видео','video',arts.filter(a=>ivType(a)==='Видео').length],['Эксклюзивы','Эксклюзивы','star',premium+club],['Премиум','Премиум','gem',premium],['Клубные','Клуб','crown',club]];
    const sample=typeof foxGalleryActive==='function'&&foxDesktop()?fxGalleryOrder(galleryItems())[0]:arts[0];
    return fxShell(foxGroupHero('V3-02','FOXIE INFINITE GALLERY ∞','ГАЛЕРЕЯ','','Бесконечная галерея FOXIE. Иллюстрации и анимации из авторских коллекций.',''),
      `<div class="fx44-gallery-page">
        <div class="fxstats fx44-gallery-stats"><div>${I('image')}<span><strong>${arts.length}</strong>работ в каталоге</span></div><div>${I('layers')}<span><strong>${heroes.length}</strong>героинь</span></div><div>${I('award')}<span><strong>${premium}</strong>премиум-работ</span></div><div>${I('crown')}<span><strong>${club}</strong>клубных эксклюзивов</span></div><div class="fx44-infinite-stat"><span class="fx44-infinity">∞</span><span><strong>Без страниц</strong>постоянное пополнение</span></div></div>
        <div class="fx44-mode-row"><div class="fx44-mode-group" role="group" aria-label="Режим отображения">${[['mosaic','grid','Мозаика'],['original','image','Оригиналы'],['compact','layout','Сетка']].map(([v,ic,t])=>`<button class="fx44-mode ${galleryView===v?'active':''}" aria-pressed="${galleryView===v}" onclick="changeGalleryView('${v}')">${I(ic)} ${t}</button>`).join('')}</div><div class="fx44-infinite-label"><span>∞</span><div><strong>Infinite Gallery</strong><small>Бесконечная галерея</small></div></div></div>
        <div class="fx44-gallery-filters"><div class="fxbar fx44-search-row"><input aria-label="Поиск иллюстраций" placeholder="Поиск иллюстраций, коллекций, тегов…" value="${esc(galleryQuery)}" oninput="fxGallerySearch(this.value)"><span>Героини:</span>${['Все',...foxListMap(h=>h[0])].map((t,i)=>`<button class="filter ${(typeof foxGalleryActive==='function'?foxGalleryActive('hero',t):currentFilter===t)?'active':''}" aria-pressed="${typeof foxGalleryActive==='function'?foxGalleryActive('hero',t):currentFilter===t}" onclick="fxGalleryHero('${t}')">${i?`<img class="miniavatar" src="${safeimg(A[heroes[i-1][3]])}" alt="">`:''}${t}</button>`).join('')}</div>
        <div class="fxbar fx44-access-row"><span>Доступ:</span>${accessChips.map(t=>`<button class="filter ${(typeof foxGalleryActive==='function'?foxGalleryActive('access',t):activeAccess===t)?'active':''}" aria-pressed="${(typeof foxGalleryActive==='function'?foxGalleryActive('access',t):activeAccess===t)}" onclick="fx44GalleryAccess('${t}')">${t==='Премиум'?I('gem'):t==='Клуб'?I('crown'):t==='Купленные'?I('check'):t==='Избранное'?I('heart'):t==='Бесплатно'?I('unlock'):I('images')} ${t}</button>`).join('')}<span class="fx44-filter-separator"></span><label>Тип <select aria-label="Тип медиа" onchange="fgChange('type',this.value)">${v2Options(['Все','Иллюстрация','GIF','Видео'],FG.type)}</select></label><label>Сортировка <select aria-label="Сортировка" onchange="fxGallerySort(this.value)">${v2Options(['Новые','Популярные','Название'],gallerySort)}</select></label></div>
        </div>
        <div class="fx44-collections"><div class="fx44-collection-title">${I('layers')}<div><strong>Тематические коллекции</strong><small>Подборки и авторские серии FOXIE</small></div></div><button class="fx44-collection ${fx44CollectionActive==='all'?'active':''}" onclick="fx44GalleryCollection('all')">Все коллекции <small>${arts.length} работ</small></button><button class="fx44-collection ${fx44CollectionActive==='mia'?'active':''}" onclick="fx44GalleryCollection('mia')">${img(A.mia,'Мия')}Вечер с Мией <small>${fx44CollectionCount('mia')} работ</small></button><button class="fx44-collection ${fx44CollectionActive==='night'?'active':''}" onclick="fx44GalleryCollection('night')">${img(V3.banner2,'Ночной город')}Ночной город <small>${fx44CollectionCount('night')} работ</small></button><button class="fx44-collection ${fx44CollectionActive==='five'?'active':''}" onclick="fx44GalleryCollection('five')">${img(V3.gallery8,'Пять лисичек')}Пять лисичек <small>${fx44CollectionCount('five')} работ</small></button><button class="fx44-collection ${fx44CollectionActive==='sakura'?'active':''}" onclick="fx44GalleryCollection('sakura')">${img(V3.sakura2,'Сакура')}Сакура <small>${fx44CollectionCount('sakura')} работ</small></button></div>
        <div class="fx44-gallery-layout"><aside class="fx44-gallery-sidebar">
          <section class="fxpanel fx44-side-panel"><h3>${I('layers')} Коллекции FOXIE</h3><div class="fx44-side-custom">${sideCats.map(([t,v,ic,n])=>{const active=t==='Все работы'?galleryAccess==='Все'&&FG.type==='Все'&&FG.personal==='Все':typeof foxGalleryActive==='function'?foxGalleryActive(['Иллюстрации','GIF','Видео'].includes(t)?'media':'access',v):t==='Иллюстрации'?FG.type==='Иллюстрация':t==='GIF'?FG.type==='GIF':t==='Видео'?FG.type==='Видео':galleryAccess===v;const action=t==='Все работы'?"fx44GalleryAll()":t==='Иллюстрации'?"fgChange('type','Иллюстрация')":t==='GIF'?"fgChange('type','GIF')":t==='Видео'?"fgChange('type','Видео')":`fx44GalleryAccess('${v}')`;return `<button class="${active?'active':''}" onclick="${action}">${I(ic)} ${t}<span>${n}</span></button>`}).join('')}</div></section>
          <section class="fxpanel fx44-side-panel"><h3>${I('bookmark')} Сохранённые фильтры</h3>${presets.length?presets.slice(0,5).map(p=>`<div class="fx44-preset-row"><button onclick="fx44PresetApply('${p.id}')">${I('bookmark')}<span>${esc(p.name)}</span></button><button class="fx44-preset-rename" aria-label="Переименовать подборку" onclick="fx44PresetRename('${p.id}')">${I('edit')}</button><button class="fx44-preset-delete" aria-label="Удалить подборку" onclick="fx44PresetDelete('${p.id}')">×</button></div>`).join(''):'<p class="fx44-empty-note">Здесь будут ваши персональные подборки.</p>'}<button class="btn outline small fx44-save-preset" onclick="fx44PresetSave()">＋ Сохранить текущие фильтры</button></section>
          <section class="fxpanel fx44-side-panel"><h3>Темы FOXIE</h3><div class="fx44-topic-tags">${foxListMap(h=>`<button onclick="fxGalleryHero('${h[0]}')">#${h[0]}</button>`).join('')}<button onclick="foxDesktop()?foxGalleryToggle('tag','сакура'):fxGallerySearch('сакура')" aria-pressed="${typeof foxGalleryActive==='function'&&foxGalleryActive('tag','сакура')}">#сакура</button><button onclick="foxDesktop()?foxGalleryToggle('tag','город'):fxGallerySearch('город')" aria-pressed="${typeof foxGalleryActive==='function'&&foxGalleryActive('tag','город')}">#город</button><button onclick="foxDesktop()?foxGalleryToggle('tag','ночь'):fxGallerySearch('ночь')" aria-pressed="${typeof foxGalleryActive==='function'&&foxGalleryActive('tag','ночь')}">#ночь</button></div></section>

        </aside><main class="fx44-gallery-main"><div class="fx44-result-head"><strong>Каталог иллюстраций</strong><span>Найдено: ${galleryItems().length} работ</span><label>Подборка <select aria-label="Личная подборка" onchange="fgChange('personal',this.value)">${v2Options(typeof foxDesktop==='function'&&foxDesktop()?['Все','Приобретённые','Недавние','Непросмотренные','На потом']:['Все','Приобретённые','Недавние','Непросмотренные'],FG.personal)}</select></label><button id="fx44Autoload" class="${FG.auto?'on':''}" aria-pressed="${FG.auto}" onclick="fx44ToggleAutoload()"><span>Автозагрузка: ${FG.auto?'вкл':'выкл'}</span></button></div><div id="v2GalleryResults">${galleryList()}</div>
          ${foxClubPremiumCard('gallery')}
          <section class="fx44-viewer-promo"><div class="fx44-viewer-promo-art">${img(sample?.image||A.mia,'Пример просмотра FOXIE')}<button onclick="${sample?`showArt('${sample.id}')`:`go('gallery')`}" aria-label="Открыть полноэкранный просмотр">${I('expand')}</button></div><div class="fx44-viewer-promo-copy"><span class="kicker">FOXIE IMMERSIVE VIEWER</span><h2>Режим просмотра — полное погружение</h2><p>Открой работу в полноэкранном режиме: максимальный размер, навигация по коллекции, теги, избранное и доступные действия.</p><div class="fx44-viewer-features"><span>${I('expand')} Полный экран</span><span>${I('layers')} Серии и коллекции</span><span>${I('heart')} В избранное</span><span>${I('info')} Теги и описание</span></div><button class="btn" onclick="${sample?`showArt('${sample.id}')`:`go('gallery')`}">Попробовать просмотр →</button></div><div class="fx44-viewer-mini"><button onclick="${sample?`showArt('${sample.id}')`:`go('gallery')`}">${img(sample?.image||A.mia,'Предпросмотр просмотра')}<span>${I('expand')} Открыть</span></button><small>Пример интерактивного просмотра</small></div></section>
        </main></div>
      </div>`);
  }

  // Desktop-only page switching. The mobile implementations remain the V4.3.1 functions.
  home=function(){return fx44Desktop()?fx44Home():fx44HomeMobile();};
  feedPageV2=function(){return fx44Desktop()?fx44FeedPage():fx44FeedMobile();};
  galleryPageV2=function(){return fx44Desktop()?fx44GalleryPage():fx44GalleryMobile();};
  galleryList=function(){return fx44Desktop()?fx44GalleryList():fx44GalleryListMobile();};
  const fx44MosaicBase=mosaic;
  mosaic=function(){if(!fx44Desktop())return fx44MosaicBase();const old=S.arts;S.arts=old.filter(a=>!fx44IsFuture(a));try{return fx44MosaicBase()}finally{S.arts=old;}};
  const fx44MangaPageBase=mangaPageV2;
  mangaPageV2=function(){if(!fx44Desktop())return fx44MangaPageBase();const old=S.chapters;S.chapters=old.filter(c=>!fx44IsFuture(c));try{return fx44MangaPageBase()}finally{S.chapters=old;}};
  const fx44GalleryResultsBase=galleryResults;
  galleryResults=function(...args){const result=fx44GalleryResultsBase(...args);if(fx44Desktop()){const el=document.querySelector('.fx44-result-head > span');if(el)el.textContent=`Найдено: ${galleryItems().length} работ`;}return result;};

  // Infinite gallery autoload toggle and desktop-only observer behavior.
  FG.auto=true;try{FG.auto=localStorage.getItem('foxie-gallery-autoload')!=='0';}catch{}
  fgStatus=function(){
    if(!fx44Desktop())return fx44FgStatusMobile();
    if(FG.count<FG.items.length){return `<span>Показано ${FG.count} из ${FG.items.length}</span>${FG.auto&&'IntersectionObserver'in window?'<span>Автозагрузка включена · продолжение ниже</span>':'<button class="btn outline small" onclick="fgMore()">Загрузить ещё ↓</button>'}`;}
    return `<span>${FG.items.length?'Конец подборки · '+FG.items.length:'Ничего не найдено'}</span>${FG.items.length?'<button class="link" onclick="window.scrollTo({top:0,behavior:\'smooth\'})">Наверх ↑</button>':''}`;
  };
  fgConnect=function(){
    if(!fx44Desktop())return fx44FgConnectMobile();
    FG.observer?.disconnect();FG.root=document.querySelector('#fgStream');if(!FG.root)return;fgHydrate();
    const end=document.querySelector('#fgStatus');if(!FG.auto||!end||FG.count>=FG.items.length||!('IntersectionObserver'in window)){if(end&&FG.count<FG.items.length)end.innerHTML=fgStatus();return;}
    FG.observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))fgMore();},{rootMargin:'0px 0px 280px 0px'});FG.observer.observe(end);
  };
  fgBatch=function(a,start){const html=fx44FgBatchBase(a,start);return fx44Desktop()&&start>=14?`<div class="fx44-more-label">${I('infinity')} <span>Ещё в галерее</span><small>Новые работы продолжаются ниже</small></div>${html}`:html;};
  fgMore=function(){if(!fx44Desktop())return fx44FgMoreBase();return fx44FgMoreBase();};
  function fx44ToggleAutoload(){FG.auto=!FG.auto;try{localStorage.setItem('foxie-gallery-autoload',FG.auto?'1':'0');}catch{}const el=document.querySelector('#fgStatus');if(el)el.innerHTML=fgStatus();fgConnect();const b=document.querySelector('#fx44Autoload');if(b){b.classList.toggle('on',FG.auto);b.setAttribute('aria-pressed',String(FG.auto));b.querySelector('span').textContent=FG.auto?'Автозагрузка: вкл':'Автозагрузка: выкл';}}
  const fx44ChangeGalleryViewBase=changeGalleryView;
  function fx44ChangeGalleryView(v){
    fx44ChangeGalleryViewBase(v);
    document.querySelectorAll('.fx44-mode').forEach(b=>{const on=b.getAttribute('onclick')?.includes(`'${v}'`);b.classList.toggle('active',!!on);b.setAttribute('aria-pressed',String(!!on));});
  }
  changeGalleryView=fx44ChangeGalleryView;
  function fx44Tag(t){
    const hero=heroes.find(h=>h[0]===t);if(hero){fxFeedSet('hero',t);return;}
    const map={'Манга':'Манга','Иллюстрации':'Иллюстрации','Новости':'Новости','Закулисье':'Закулисье'};fxFeedTab(map[t]||'Все');
  }
  // Post bookmarks are distinct from artwork favorites on desktop; mobile keeps its original behavior.
  const fx44SavePostBase=savePost;
  savePost=function(id){return fx44Desktop()?fx44TogglePostBookmark(id):fx44SavePostBase(id);};
  // Keep desktop feed state mounted across incremental loads; mobile stays on the original renderer.
  render=function(...args){
    fx44FeedObserver?.disconnect();const result=fx44RenderBase(...args);
    const hero=document.querySelector('#app .fxhero');if(hero)hero.classList.toggle('fx44-gallery-hero',fx44Desktop()&&route()==='gallery');
    fx44SyncFooter();if(fx44Desktop()&&route()==='feed')fx44FeedConnect();
    return result;
  };

  // Improve the storage warning for local-file previews without claiming persistence.
  const fx44StorageWarningBase=storageWarning;
  storageWarning=function(on){
    if(!fx44Desktop())return fx44StorageWarningBase(on);
    const el=document.getElementById('v4Storage');if(!el)return;el.hidden=!on;if(!on)return;
    const temporary=fxStorageMode==='temporary';
    el.innerHTML=(temporary?'Временный режим: изменения доступны только в этой сессии.':(typeof foxDesktop==='function'&&foxDesktop()&&fxStorageError ? esc(fxStorageError)+' Экспортируйте резервную копию перед закрытием.' : 'Предпросмотр без постоянного хранилища: браузер не разрешил IndexedDB. Экспортируйте резервную копию перед закрытием.'))+
      ' <button class="link" onclick="exportData()">Экспорт JSON</button>'+
      (temporary||foxStorageConflict?'':' <button class="link" onclick="fx43AllowTemporary()">Продолжить временно</button>');
  };


  // Studio scheduling fields feed the "Upcoming releases" panel; they remain local until a backend exists.
  const fx44AdminPageBase=adminPage;
  const fx44UploadArtBase=uploadArt;
  const fx44UploadMangaBase=uploadManga;
  const fx44EditItemBase=editItem;
  const fx44ApplyEditBase=applyEdit;
  adminPage=function(){
    let html=fx44AdminPageBase();if(!fx44Desktop())return html;
    html=html.replace('<label class="field">Описание<textarea name="desc"></textarea></label><label class="field">Доступ', '<label class="field">Описание<textarea name="desc"></textarea></label><label class="field">Планируемая дата релиза<input name="releaseAt" type="datetime-local"></label><label class="field">Доступ');
    html=html.replace('<label class="field">Описание<textarea name="desc"></textarea></label><label class="field">Страницы', '<label class="field">Описание<textarea name="desc"></textarea></label><label class="field">Планируемая дата релиза<input name="releaseAt" type="datetime-local"></label><label class="field">Страницы');
    return html;
  };
  async function fx44UploadArt(e){
    e.preventDefault();let f=new FormData(e.target);try{
      let a={id:uid(),title:f.get('title').trim(),hero:f.get('hero'),image:await readFile(f.get('file')),desc:f.get('desc'),access:f.get('access'),tier:f.get('tier'),price:f.get('access')==='paid'?Math.max(1,Number(f.get('price'))):0,date:new Date().toLocaleDateString('ru-RU'),createdAt:Date.now(),releaseAt:f.get('releaseAt')||''};
      if(!a.title||!Number.isFinite(a.price))throw Error('Проверьте название и цену');
      if(await commitV4(()=>{S.arts.unshift(a);if(f.get('feed'))S.posts.unshift({id:uid(),title:a.title,type:'Новый арт',image:a.image,desc:a.desc,target:a.id,date:a.date,createdAt:a.createdAt,releaseAt:a.releaseAt})})){render(false);toast('Арт опубликован')}
    }catch(err){toast(err.message)}
  }
  async function fx44UploadManga(e){
    e.preventDefault();let f=new FormData(e.target);try{
      let pages=await Promise.all(f.getAll('files').map(readFile));let c={id:uid(),title:f.get('title').trim(),desc:f.get('desc'),image:f.get('cover')?.size?await readFile(f.get('cover')):pages[0],coverPublic:!!f.get('cover')?.size,pages,price:Number(f.get('price')),series:String(f.get('series')||'Мир лисичек').trim(),volume:Math.max(1,Math.floor(Number(f.get('volume'))||1)),chapterNumber:Math.max(1,Math.floor(Number(f.get('chapterNumber'))||1)),previewPages:Math.max(0,Math.min(pages.length-1,Math.floor(Number(f.get('previewPages'))||0))),createdAt:Date.now(),releaseAt:f.get('releaseAt')||''};
      if(f.get('chapterTier')){c.access='club';c.club=true;c.tier=f.get('chapterTier');c.price=0}else c.access=c.price>0?'paid':'free';
      if(!c.title||!pages.length||!Number.isFinite(c.price)||c.price<0)throw Error('Проверьте название, страницы и цену');
      if(await commitV4(()=>{S.chapters.unshift(c);S.posts.unshift({id:uid(),title:c.title,type:'Новая глава',image:c.image,desc:c.desc,target:c.id,createdAt:c.createdAt,date:new Date().toLocaleDateString('ru-RU'),releaseAt:c.releaseAt})})){render(false);toast('Глава опубликована')}
    }catch(err){toast(err.message)}
  }
  uploadArt=function(e){return fx44Desktop()?fx44UploadArt(e):fx44UploadArtBase(e)};
  uploadManga=function(e){return fx44Desktop()?fx44UploadManga(e):fx44UploadMangaBase(e)};
  editItem=function(id){
    if(!fx44Desktop())return fx44EditItemBase(id);
    const a=byId(id);if(!a)return;
    const dateValue=String(a.releaseAt||'').slice(0,16);
    modal(`<h2>Редактирование</h2><form onsubmit="applyEdit(event,'${id}')"><label class="field">Название<input name="title" required value="${esc(a.title)}"></label><label class="field">Описание<textarea name="desc">${esc(a.desc)}</textarea></label>${a.price!=null?`<label class="field">Цена ₽<input name="price" type="number" min="0" value="${a.price}"></label>`:''}<label class="field">Планируемая дата релиза<input name="releaseAt" type="datetime-local" value="${esc(dateValue)}"></label>${recordKind(a)==='chapters'?`<label class="field">Произведение<input name="series" value="${esc(a.series||'Мир лисичек')}" required></label><label class="field">Том<input name="volume" type="number" min="1" value="${Number(a.volume)||1}"></label><label class="field">Номер главы<input name="chapterNumber" type="number" min="1" value="${Number(a.chapterNumber)||1}"></label><label class="field">Бесплатных страниц<input name="previewPages" type="number" min="0" value="${Number(a.previewPages)||0}"></label><label class="field">Клубный доступ<select name="chapterTier"><option value="">Нет</option>${v2Options(['BASIC','PREMIUM','VIP'],a.club||a.access==='club'?tierFor(a):'')}</select></label>${typeof foxReaderRelationField==='function'?foxReaderRelationField(a):''}`:''}${a.access==='club'||a.club?`<label class="field">Минимальный тариф<select name="tier">${v2Options(['BASIC','PREMIUM','VIP'],tierFor(a))}</select></label>`:''}<button class="btn">Сохранить</button></form>`);
  };
  async function fx44ApplyEdit(e,id){
    e.preventDefault();let f=new FormData(e.target),a=byId(id);if(!a)return;let price=Number(f.get('price'));
    if(f.has('price')&&(!Number.isFinite(price)||price<0||a.access==='paid'&&price<=0)){toast('Проверьте цену');return;}
    if(await commitV4(()=>{a.title=f.get('title').trim();a.desc=f.get('desc');if(f.has('price'))a.price=price;if(f.has('releaseAt'))a.releaseAt=f.get('releaseAt')||'';if(f.has('tier'))a.tier=f.get('tier');if(recordKind(a)==='chapters'&&f.has('series')){if(typeof foxReaderSetRelated==='function')foxReaderSetRelated(a,f);a.series=String(f.get('series')).trim()||'Мир лисичек';a.volume=Math.max(1,Math.floor(Number(f.get('volume'))||1));a.chapterNumber=Math.max(1,Math.floor(Number(f.get('chapterNumber'))||1));a.previewPages=Math.max(0,Math.min(a.pages.length-1,Math.floor(Number(f.get('previewPages'))||0)));a.club=!!f.get('chapterTier');a.access=a.club?'club':price>0?'paid':'free';if(a.club){a.tier=f.get('chapterTier');a.price=0}}})){closeModal();render(false);toast('Изменения сохранены')}
  }
  applyEdit=function(e,id){return fx44Desktop()?fx44ApplyEdit(e,id):fx44ApplyEditBase(e,id)};

  function fx44SyncFooter(){
    const footer=document.querySelector('footer');if(!footer)return;
    const admin=[...footer.querySelectorAll('button')].find(b=>b.textContent.trim()==='Админ-панель');
    const demo=footer.querySelector('.demo-label');
    if(fx44Desktop()){
      if(admin)admin.hidden=true;if(demo)demo.hidden=true;
      if(!footer.querySelector('.fx44-socials')){const box=document.createElement('div');box.className='fx44-socials';box.innerHTML=`<button aria-label="YouTube" onclick="info('FOXIE в соцсетях','Официальная ссылка на YouTube будет добавлена перед запуском.')">▶</button><button aria-label="X" onclick="info('FOXIE в соцсетях','Официальная ссылка на X будет добавлена перед запуском.')">𝕏</button><button aria-label="Instagram" onclick="info('FOXIE в соцсетях','Официальная ссылка на Instagram будет добавлена перед запуском.')">◎</button><button aria-label="TikTok" onclick="info('FOXIE в соцсетях','Официальная ссылка на TikTok будет добавлена перед запуском.')">♪</button><button aria-label="Discord" onclick="info('FOXIE в соцсетях','Официальная ссылка на Discord будет добавлена перед запуском.')">◈</button>`;footer.appendChild(box);}
    }else{if(admin)admin.hidden=false;if(demo)demo.hidden=location.origin==='https://miafan.ru';footer.querySelector('.fx44-socials')?.remove();}
  }
  window.addEventListener('resize',fx44SyncFooter,{passive:true});
  // Expose intentional inline handlers.
  // Desktop feed enhancement. Loaded within the existing feed closure.
  const fx49FeedPage = fx44FeedPage;
  const fx49FeedUpcoming = fx44UpcomingItems;
  const fx49FeedDraft = p => p?.draft === true || ['draft','review','archived'].includes(p?.status) || p?.status==='scheduled'&&(!p.releaseAt||!Number.isFinite(Date.parse(p.releaseAt)));
  // Scheduled Studio posts may have been drafted long before release.
  // Sort their first public appearance by the release time, not draft time.
  const fx49FeedDate = p => {
    if(p.publishedAt!=null)return fx43Date(p)||0;
    const release=typeof p.releaseAt==='string'&&p.releaseAt?Date.parse(p.releaseAt):NaN;
    return Number.isFinite(release)?release:fx43Date(p)||0;
  };
  const fx49OrderId=(a,b)=>String(a.id).localeCompare(String(b.id));
  const fx49LegacyOrderedPosts=orderedPosts;
  orderedPosts=function(){
    return fx44Desktop()?[...S.posts].sort((a,b)=>fx49FeedDate(b)-fx49FeedDate(a)||fx49OrderId(a,b)):fx49LegacyOrderedPosts();
  };
  const fx49FeedBaseDateLabel=fx44DateLabel;
  fx44DateLabel=function(p){
    if(fx44Desktop()&&p?.releaseAt&&p.publishedAt==null&&!fx44IsFuture(p)&&Number.isFinite(Date.parse(p.releaseAt)))
      return new Date(p.releaseAt).toLocaleDateString('ru-RU');
    return fx49FeedBaseDateLabel(p);
  };
  const fx49FeedHeroes = p => new Set([fx44HeroName(p), ...(Array.isArray(p.heroes) ? p.heroes : [])]);
  const fx49FeedPublished = p => !p.archived && !fx49FeedDraft(p) && !fx44IsFuture(p) && !(fx49FeedDate(p) > Date.now());
  let fx49FeedQuery = '', fx49FeedTag = '';
  const fx49TagKey = value => String(value||'').trim().replace(/^#+/,'').toLocaleLowerCase('ru');
  const fx49TagMatch = (record,tag) => (Array.isArray(record.tags)?record.tags:[]).some(value=>fx49TagKey(value)===tag);
  const fx49FeedLegacyTag=fx44Tag, fx49FeedLegacyPost=fx44PostOpen, fx49FeedLegacyMenu=fx44PostMenu;
  const fx49FeedLegacyShare=fx44SharePost, fx49FeedLegacyCard=fx44PostCard;
  const fx49FeedCategories=['Все','Манга','Иллюстрации','Новости','Закулисье','От команды'];
  function fx49FeedCategory(category,source){
    if(!fx49FeedCategories.includes(category))return;
    fx49FeedTag='';feedTab=category;fx44FeedState.key='';
    render(false);
    if(source===true)document.querySelector('.fx44-feed-tabs [aria-pressed=true]')?.focus({preventScroll:true});
  }
  function fx49FeedShortcut(mode,category){
    fxFeedMode=mode;feedTab=category;fxFeedHero='Все';fx49FeedQuery='';fx49FeedTag='';
    fx44FeedState.key='';render(false);
    document.querySelector('#fx44FeedStream')?.setAttribute('tabindex','-1');
    document.querySelector('#fx44FeedStream')?.focus({preventScroll:true});
  }
  async function fx49FeedFavorite(id,button){
    const p=foxContentRepository.current('posts',id);
    if(!p||!fx49FeedPublished(p)||button.disabled)return;
    const saved=S.favorites.includes(id);
    button.disabled=true;
    const ok=await foxUserRepository.toggle('postFavorite',id);
    if(!button.isConnected||route()!=='feed')return;
    button.disabled=false;
    const status=button.closest('.fx49-feed-post-menu')?.querySelector('[role=status]');
    if(!ok){if(status)status.textContent='Не удалось сохранить изменение.';return;}
    button.textContent=saved?'Добавить в избранное':'Удалить из избранного';
    button.setAttribute('aria-pressed',String(!saved));
    if(status)status.textContent=saved?'Удалено из избранного.':'Добавлено в избранное.';
    render(false);
  }
  function fx49FeedStudio(section){
    if(!foxStudioSections[foxStudioRole]?.includes(section))return;
    if(!foxStudioMayLeaveEditor())return;
    foxStudioMediaPane='';foxStudioProfileOpen=false;foxStudioTab=section;
    if(section==='Публикации и файлы')foxStudioEditing='';
    window.addEventListener('hashchange',()=>{
      if(route()!=='admin')return;
      document.querySelector(section==='Календарь'?'.fxbar button[aria-pressed=true]':'#fox-studio-post-title')?.focus({preventScroll:true});
    },{once:true});
    go('admin');
  }
  function fx49FeedOpenStudio(){fx49FeedStudio('Публикации и файлы');}
  const fx49LikeBase=like,fx49BookmarkBase=fx44TogglePostBookmark,fx49CommentBase=addComment,fx49FollowBase=followHero,fx49SetBase=fxFeedSet;
  const fx49FeedScoped=()=>fx44Desktop()&&route()==='feed';
  const fx49InProgress=new Set();
  function fx49ControlFocus(owner,action){
    if(!fx49FeedScoped()||!owner||document.activeElement!==document.body&&!document.activeElement.matches('#app'))return;
    [...document.querySelectorAll('#app '+owner)].find(node=>node.getAttribute('onclick')===action)?.focus({preventScroll:true});
  }
  like=async function(id){
    if(!fx49FeedScoped())return fx49LikeBase(id);
    if(!foxContentRepository.catalog('posts',id)||fx49InProgress.has('like-'+id))return;
    fx49InProgress.add('like-'+id);
    try{
      if(!await commitV4(()=>{S.likes=S.likes.includes(id)?S.likes.filter(x=>x!==id):[...S.likes,id]}))return;
      const isOn=S.likes.includes(id);
      document.querySelectorAll('#app :is(#fx44FeedStream,.fx44-pinned) button[data-like="'+CSS.escape(id)+'"]').forEach(button=>{
        button.classList.toggle('on',isOn);
        button.setAttribute('aria-pressed',String(isOn));
        button.querySelector('span').textContent=button.closest('.fg-post')?String(Number(isOn)):(isOn?'Ваша реакция':'Нравится');
      });
    }finally{fx49InProgress.delete('like-'+id);}
  };
  fx44TogglePostBookmark=async function(id){
    if(!fx49FeedScoped())return fx49BookmarkBase(id);
    if(!foxContentRepository.catalog('posts',id)||fx49InProgress.has('save-'+id))return;
    const source=document.activeElement,action=source?.getAttribute('onclick');
    fx49InProgress.add('save-'+id);
    try{
      if(!await foxUserRepository.toggle('postBookmark',id))return;
      if(!fx49FeedScoped())return;
      const restore=document.activeElement===source;
      render(false);
      if(restore)fx49ControlFocus(':is(#fx44FeedStream,.fx44-pinned) button',action);
      toast(S.bookmarks.includes(id)?'Добавлено в закладки':'Удалено из закладок');
    }finally{fx49InProgress.delete('save-'+id);}
  };
  addComment=async function(event,id){
    const form=event.currentTarget;
    if(!fx49FeedScoped()||!form?.matches('.fx44-comment-form'))return fx49CommentBase(event,id);
    event.preventDefault();
    const text=String(new FormData(form).get('comment')||'').trim();
    if(!text){toast('Введите текст комментария.');form.elements.comment?.focus({preventScroll:true});return;}
    if(text.length>500||!foxContentRepository.catalog('posts',id)||fx49InProgress.has('comment-'+id))return;
    fx49InProgress.add('comment-'+id);
    try{
      if(!await commitV4(()=>{(S.comments[id]??=[]).push({name:S.name,text});})){
        if(form.isConnected)form.querySelector('[role=status]').textContent='Не удалось сохранить комментарий. Текст сохранён в форме.';
        return;
      }
      if(!fx49FeedScoped()||!form.isConnected)return;
      const card=form.closest('[data-post-id]'), restore=form.contains(document.activeElement);
      const thread=card.querySelector('.fx49-feed-thread');
      thread.innerHTML=fx49FeedThreadBody(id);
      const toggle=card.querySelector('[data-feed-thread-toggle]');
      if(toggle)toggle.querySelector('span').textContent=card.classList.contains('fg-post')?String((S.comments[id]||[]).length):fx49FeedCommentLabel(id);
      if(restore)thread.querySelector('[data-feed-write]')?.focus({preventScroll:true});
      toast('Комментарий добавлен');
    }finally{fx49InProgress.delete('comment-'+id);}
  };
  followHero=async function(name){
    if(!fx49FeedScoped())return fx49FollowBase(name);
    if(!heroes.some(h=>h[0]===name)||fx49InProgress.has('follow-'+name))return;
    const source=document.activeElement,action=source?.getAttribute('onclick');
    fx49InProgress.add('follow-'+name);
    try{
      if(!await foxUserRepository.toggle('heroFollow',name))return;
      if(!fx49FeedScoped())return;
      const restore=document.activeElement===source;
      render(false);
      if(restore)fx49ControlFocus('.fx44-follow-mini',action);
      toast(followed(name)?'Вы подписались на героиню':'Подписка отменена');
    }finally{fx49InProgress.delete('follow-'+name);}
  };
  fxFeedSet=function(k,v){
    if(!fx49FeedScoped())return fx49SetBase(k,v);
    const el=document.activeElement, action=el?.getAttribute(el.matches('select')?'onchange':'onclick');
    const scope=el.closest('.fx44-feed-menu')?'.fx44-feed-menu ':el.closest('.fx44-subscriptions')?'.fx44-subscriptions ':
      el.closest('.fx44-topic-tags')?'.fx44-topic-tags ':'.fx44-feed-controls ';
    if(k==='mode'&&v==='Новое')fxFeedSort='Сначала новые';
    const result=fx49SetBase(k,v);
    if(action&&document.activeElement===document.body){
      const attr=el.matches('select')?'onchange':'onclick';
      [...document.querySelectorAll(scope+'['+attr+']')].find(node=>node.getAttribute(attr)===action)?.focus({preventScroll:true});
    }
    return result;
  };
  fx44Tag=function(tag){
    if(!fx44Desktop()||route()!=='feed')return fx49FeedLegacyTag(tag);
    const key=fx49TagKey(tag);
    if(!key)return;
    const person=heroes.find(hero=>hero[0]===tag);
    const category=['Манга','Иллюстрации','Новости','Закулисье','От команды'].includes(tag);
    if(person){fx49FeedTag='';fxFeedSet('hero',tag);return;}
    if(category){fx49FeedTag='';feedTab=tag;}
    else{
      fx49FeedTag=fx49FeedTag===key?'':key;
      feedTab='Все';fxFeedHero='Все';fx49FeedQuery='';
    }
    fx44FeedState.key='';
    render(false);
  };
  fx44PostOpen=function(id){
    if(!fx44Desktop()||id!=='demo-pinned-roadmap')return fx49FeedLegacyPost(id);
    info('Дорожная карта FOXIE: весна — лето','Пример редакционной публикации: новые главы манги, арт-серии и материалы студии. Подтверждённые даты появятся в расписании.');
  };
  fx44SharePost=async function(id){
    if(!fx49FeedScoped())return fx49FeedLegacyShare(id);
    if(id!=='demo-pinned-roadmap'&&!foxContentRepository.catalog('posts',id))return;
    const fragment=id==='demo-pinned-roadmap'?'#feed':'#post-'+encodeURIComponent(id);
    const url=/^https?:$/.test(location.protocol)?location.origin+location.pathname+fragment:fragment;
    if(url!==fragment)try{
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);
        toast(id==='demo-pinned-roadmap'?'Ссылка на ленту скопирована':'Ссылка скопирована');return;}
    }catch{}
    if(!fx49FeedScoped())return;
    modal(`<h2>${id==='demo-pinned-roadmap'?'Ссылка на ленту FOXIE':'Ссылка на публикацию'}</h2><p>Если браузер не разрешил копирование, выделите и скопируйте ссылку вручную.</p><label class="field">Ссылка<input readonly value="${esc(url)}" onclick="this.select()"></label>`,true);
    const field=document.querySelector('#dialog input[readonly]');field?.focus();field?.select();
  };
  fx44PostMenu=function(id){
    if(!fx44Desktop()||route()!=='feed')return fx49FeedLegacyMenu(id);
    if(id==='demo-pinned-roadmap'){
      modal(`<h2>Публикация</h2><p>Это пример оформления, не анонс с утверждёнными датами.</p><div class="fx44-modal-actions"><button class="btn outline" onclick="fx44PostOpen('demo-pinned-roadmap')">Открыть публикацию</button><button class="btn outline" onclick="fx44SharePost('demo-pinned-roadmap')">Ссылка на ленту</button></div>`);
      return;
    }
    const p=foxContentRepository.current('posts',id);
    if(!p||!fx49FeedPublished(p))return;
    const saved=S.favorites.includes(id);
    modal(`<div class="fx49-feed-post-menu"><h2>Публикация</h2><div class="fx44-modal-actions">
      <button class="btn outline" data-post="${esc(id)}" onclick="fx44SharePost(this.dataset.post)">${I('arrow')} Скопировать ссылку / поделиться</button>
      <button class="btn outline" data-post="${esc(id)}" onclick="fx44ReportOpen(this.dataset.post)">${I('flag')} Пожаловаться</button>
      <button class="btn outline" data-post="${esc(id)}" onclick="closeModal();showPost(this.dataset.post)">Открыть публикацию</button>
      <button class="btn outline" aria-pressed="${saved}" data-post="${esc(id)}" onclick="fx49FeedFavorite(this.dataset.post,this)">${saved?'Удалить из избранного':'Добавить в избранное'}</button>
      </div><p role="status"></p></div>`);
  };
  function fx49FeedAuthor(p){
    const explicit=heroes.find(h=>h[1]===p.authorHero||h[0]===p.authorHero);
    const named=heroes.find(h=>h[0]===p.author);
    const legacyHero=heroes.find(h=>h[0]===fx44HeroName(p));
    if(p.authorRole==='team'||p.teamPost)return null;
    if(p.authorRole==='hero')return explicit||named||legacyHero||null;
    if(p.author==='FOXIE Studio')return null;
    return explicit||named||(!p.author&&fx44PostCategory(p)==='Иллюстрации'?legacyHero:null)||null;
  }
  function fx49FeedCommentLabel(id){return 'Комментарии · '+(S.comments[id]||[]).length;}
  function fx49FeedThreadBody(id){
    const list=S.comments[id]||[];
    return `<div class="fx44-comments-head"><strong>${fx49FeedCommentLabel(id)}</strong><button class="link" data-feed-write onclick="fx49FeedWrite(this)">Написать</button><button class="link" onclick="showPost(this.closest('[data-post-id]').dataset.postId)">Обсуждение →</button></div>
      ${list.slice(-4).map(c=>`<div class="fx44-comment"><span class="fx44-comment-avatar">${esc(String(c.name||'Г').slice(0,1))}</span><div><strong>${esc(c.name||'Гость')}</strong><p>${esc(c.text)}</p></div></div>`).join('')||'<p class="fx44-no-comments">Пока нет комментариев.</p>'}`;
  }
  function fx49FeedThread(button){
    const card=button.closest('[data-post-id]'),thread=card?.querySelector('.fx49-feed-thread');
    if(!thread)return;
    const open=thread.hidden;
    thread.hidden=!open;button.setAttribute('aria-expanded',String(open));
    if(open){thread.innerHTML=fx49FeedThreadBody(card.dataset.postId);thread.querySelector('[data-feed-write]')?.focus({preventScroll:true});}
    else thread.replaceChildren();
  }
  function fx49FeedWrite(button){
    const thread=button.closest('.fx49-feed-thread'),id=thread?.closest('[data-post-id]')?.dataset.postId;
    if(!id)return;
    let form=thread.querySelector('form');
    if(!form){
      thread.insertAdjacentHTML('beforeend',`<form class="fx44-comment-form" data-feed-comment="${esc(id)}" onsubmit="addComment(event,this.dataset.feedComment)">
        <textarea name="comment" aria-label="Написать комментарий…" required maxlength="500" placeholder="Написать комментарий…"></textarea>
        <button class="btn small" type="submit" aria-label="Отправить комментарий">Отправить</button>
        <button type="button" class="link" onclick="fx49FeedCancelWrite(this)">Отмена</button><small role="status"></small></form>`);
      form=thread.querySelector('form');
    }
    form.elements.comment.focus({preventScroll:true});
  }
  function fx49FeedCancelWrite(button){
    const form=button.form,thread=form?.closest('.fx49-feed-thread');form?.remove();
    thread?.querySelector('[data-feed-write]')?.focus({preventScroll:true});
  }
  Object.assign(window,{fx49FeedThread,fx49FeedWrite,fx49FeedCancelWrite});
  fx44PostCard=function(p,index){
    if(!fx49FeedScoped())return fx49FeedLegacyCard(p,index);
    const id=esc(p.id),cat=fx44PostCategory(p),person=fx49FeedAuthor(p),author=person?.[0]||'FOXIE Studio';
    const avatar=person?A[person[3]]:A.feed3, target=byId(p.target);
    const topics=[...fx49FeedHeroes(p)].filter(name=>heroes.some(h=>h[0]===name));
    const authorLabel=person?'Профиль героини':'От команды'+(topics.length?' · '+topics.join(', '):'');
    const targetKind=target?recordKind(target):'';
    const media=fx44PostMediaList(p),locked=target&&!access(target);
    let poster=locked&&targetKind==='arts'?foxArtPublicPoster(target):locked&&targetKind==='chapters'?foxMangaChapterCover(target):'';
    // Never use a post preview as a substitute for an unapproved linked original.
    if(locked&&targetKind==='chapters'&&target.pages?.slice(mrLimit(target)).includes(poster))poster='';
    const actual=targetKind==='arts'&&target&&!locked&&foxPublic(target)&&!p.attachments?.length&&!p.images?.length&&!Array.isArray(p.media)?[target.original,target.image,foxArtPublicPoster(target)].find(x=>safeimg(x)&&!/^data:image\/gif;/i.test(x)):'';
    const slides=locked?([poster].filter(Boolean)):actual?[actual]:media;
    const slide=Math.min(fx44Slides[p.id]||0,Math.max(0,slides.length-1));
    const source=slides[slide]||(!locked?p.image:'');
    const liked=S.likes.includes(p.id), saved=(S.bookmarks||[]).includes(p.id);
    const tags=Array.isArray(p.tags)?p.tags.slice(0,4):[fx44HeroName(p),cat].filter(Boolean);
    const actionLabel=p.target==='shop'?'Открыть магазин':p.target==='gallery'?'Открыть галерею':
      p.target==='manga'||targetKind==='chapters'?'Читать главу':targetKind==='arts'?'Открыть арт':'Подробнее';
    const rows=S.comments[p.id]||[];
    return `<article class="fx44-post fx49-feed-native fg-post ${index===0?'featured':''}" data-post-id="${id}">
      <header class="fx44-post-head" data-feed-voice="${person?esc(person[1]):'studio'}"><img src="${safeimg(avatar)}" alt=""><div class="fx44-author"><strong>${person?`<button class="fx49-feed-author-link" type="button" onclick="go('hero-${person[1]}')">${esc(author)}</button>`:`${esc(author)} <span class="fx44-verified">✓</span>`}</strong><small>${fx44DateLabel(p)} · ${esc(authorLabel)}${p.pinned?' · Закреплено':''}</small></div><button type="button" class="fx44-more" aria-label="Меню публикации" onclick="fx44PostMenu(this.closest('[data-post-id]').dataset.postId)">•••</button></header>
      ${source?`<div class="fx44-media-wrap fx49-feed-canvas"><button type="button" class="fx44-post-media" aria-label="${esc(actionLabel+': '+p.title)}" onclick="fx44PostOpen(this.closest('[data-post-id]').dataset.postId)"><img src="${safeimg(source)}" alt="${esc(p.title)}" loading="lazy" decoding="async"></button>${slides.length>1?`<span class="fx44-slide-count">${slide+1}/${slides.length}</span><button class="fx44-slide prev" aria-label="Предыдущее изображение" onclick="fx44PostSlide(this.closest('[data-post-id]').dataset.postId,-1)">‹</button><button class="fx44-slide next" aria-label="Следующее изображение" onclick="fx44PostSlide(this.closest('[data-post-id]').dataset.postId,1)">›</button>`:''}</div>`:''}
      <div class="fx44-post-content"><div class="fx44-post-copy"><h3><button type="button" onclick="showPost(this.closest('[data-post-id]').dataset.postId)">${esc(p.title)}</button></h3>${p.desc?`<p>${esc(p.desc)}</p>`:''}</div>
      ${tags.length?`<div class="fx44-tags">${tags.map(t=>`<button data-tag="${esc(t)}" onclick="fx44Tag(this.dataset.tag)">#${esc(t)}</button>`).join('')}</div>`:''}
      <div class="fg-actions"><button type="button" class="${liked?'on':''}" data-like="${id}" onclick="like(this.dataset.like)" aria-label="Нравится (локальная реакция)" aria-pressed="${liked}">${I('heart')} <span>${liked?1:0}</span></button><button type="button" data-feed-thread-toggle aria-expanded="false" onclick="fx49FeedThread(this)" aria-label="Комментарии">${I('message-circle')} <span>${rows.length}</span></button><span class="fg-view" title="Просмотр в этом браузере, не общая статистика">${I('eye')} <span data-fg-views>${(S.seenPosts||[]).includes(p.id)?1:0}</span></span><i class="fg-separator"></i><button type="button" onclick="fx44SharePost(this.closest('[data-post-id]').dataset.postId)" aria-label="Поделиться">${I('share')} <span class="fg-label">Поделиться</span></button><button type="button" class="${saved?'on':''}" aria-pressed="${saved}" onclick="fx44TogglePostBookmark(this.closest('[data-post-id]').dataset.postId)" aria-label="Закладки">${I('bookmark')} <span class="fg-label">${saved?'Сохранено':'Сохранить'}</span></button></div>
      ${rows.length?`<div class="fg-preview">${rows.slice(-2).map(c=>`<div><span class="fg-avatar">${esc(String(c.name||'Г').slice(0,1))}</span><strong>${esc(c.name||'Гость')}</strong><span>${esc(c.text)}</span></div>`).join('')}<button type="button" onclick="fx49FeedThread(this.closest('article').querySelector('[data-feed-thread-toggle]'))">Все комментарии (${rows.length}) →</button></div>`:''}
      ${targetKind==='arts'&&source&&!locked?'':`<button type="button" class="fg-target" onclick="fx44PostOpen(this.closest('[data-post-id]').dataset.postId)">${esc(actionLabel)} →</button>`}<section class="fx44-comments fx49-feed-thread" hidden></section></div></article>`;
  };
  const fx49LegacyPinnedCard=fx44PinnedCard;
  fx44PinnedCard=function(post){
    return fx49FeedScoped()&&!post.pinnedDemo?fx44PostCard(post,0):fx49LegacyPinnedCard(post);
  };
  function foxHomeRefreshResume(){
    const card=document.querySelector('#app .fx44-personal-card');
    if(!card||!fx44Desktop()||route()!=='home')return;
    const restoreFocus=card.contains(document.activeElement);
    const template=document.createElement('template');
    template.innerHTML=fx44HomeResume().trim();
    const next=template.content.firstElementChild;
    card.replaceWith(next);
    if(typeof foxHomeActionKeys==='function')foxHomeActionKeys();
    if(restoreFocus)next.querySelector('.fx44-personal-actions .btn')?.focus({preventScroll:true});
  }
  Object.assign(window,{fx49FeedFavorite,fx49FeedOpenStudio,foxHomeRefreshResume});
  fx44UpcomingItems = function() {
    if (!fx44Desktop() || route() !== 'feed') return fx49FeedUpcoming();
    return fx49FeedUpcoming().flatMap(item=>{
      const bucket={post:S.posts,art:S.arts,chapter:S.chapters}[item.releaseKind];
      const record=bucket?.find(entry=>entry.id===item.originalId);
      if(!record||fx49FeedDraft(record))return [];
      const restricted=record.club||['paid','club'].includes(record.access)||Number(record.price)>0;
      const image=item.releaseKind==='art'&&restricted?(typeof foxArtPublicPoster==='function'?foxArtPublicPoster(record):''):
        item.releaseKind==='chapter'&&restricted&&!record.coverPublic?'':item.image;
      return [{...item,image:image||A.feed3,heroes:record.heroes,hero:record.hero||item.hero}];
    });
  };
  fx44FeedItems = function() {
    const schedule = fxFeedMode === 'Расписание';
    const rank = p => p.featured ? 2 : (fx44HeroName(p) === 'Мия' && fx44PostCategory(p) === 'Иллюстрации') ? 1 : 0;
    const dateOrder = (a,b) => fx49FeedDate(b) - fx49FeedDate(a) ||
      (!fx49FeedDate(a) && !fx49FeedDate(b) && fxFeedMode === 'Лента' ? rank(b) - rank(a) : 0) ||
      String(a.id).localeCompare(String(b.id));
    const query = fx49FeedQuery.trim().toLocaleLowerCase('ru');
    return (schedule ? fx44UpcomingItems().map(x => ({
      ...x, id: `schedule-${x.releaseKind}-${x.originalId}`, scheduleItem: true
    })) : S.posts.filter(p => fx49FeedPublished(p) && !p.pinned))
      .filter(p => {
        const people = fx49FeedHeroes(p);
        if (fxFeedMode === 'Подписки' && ![...people].some(followed)) return false;
        if (fxFeedMode === 'Закладки' && !(S.bookmarks || []).includes(p.id)) return false;
        if (fxFeedMode === 'Избранное' && !S.favorites.includes(p.id)) return false;
        if (fxFeedMode === 'История' && !(S.seenPosts || []).includes(p.id)) return false;
        if (fxFeedHero !== 'Все' && !people.has(fxFeedHero)) return false;
        if (feedTab !== 'Все' && (feedTab==='От команды'?Boolean(fx49FeedAuthor(p)):fx44FeedCategory(p) !== feedTab)) return false;
        if (fx49FeedTag && !fx49TagMatch(p,fx49FeedTag)) return false;
        return !query || [p.title,p.desc,p.body,p.author,...(p.tags || []),...people]
          .join(' ').toLocaleLowerCase('ru').includes(query);
      }).sort(schedule
        ? (a,b) => Date.parse(a.releaseAt) - Date.parse(b.releaseAt) || String(a.id).localeCompare(String(b.id))
        : (fxFeedMode === 'Популярное' || (fxFeedMode!=='Новое'&&fxFeedSort === 'Популярные'))
          ? (a,b) => Number(S.likes.includes(b.id)) - Number(S.likes.includes(a.id)) || dateOrder(a,b)
          : dateOrder);
  };
  fx44FeedPage = function() {
    const markup = fx49FeedPage().replace('Расписание пока пустое. Добавьте будущие даты для артов, глав или анонсов в FOXIE Studio.','Запланированных публикаций по этим фильтрам пока нет.');
    const pinned = S.posts.find(p=>p.pinned&&!p.archived&&!fx44IsFuture(p));
    const tagsMatch=!fx49FeedTag||(pinned?fx49TagMatch(pinned,fx49FeedTag):
      ['Новости','План релизов','FOXIE'].map(fx49TagKey).includes(fx49FeedTag));
    return (fx49FeedQuery.trim() || !tagsMatch || (pinned && !fx49FeedPublished(pinned))) ? markup.replace(/<div class="fx44-pinned">[\s\S]*?<\/article><\/div>/,'') : markup;
  };
  let fx49TodayId='';
  function fx49TodayChapters(){
    const limit=8,current=fx44FeaturedChapter()?.id;
    return S.chapters.filter(c=>foxPublic(c)&&fx49FeedPublished(c)&&Array.isArray(c.pages)&&c.pages.length)
      .sort((a,b)=>fx49FeedDate(b)-fx49FeedDate(a)||Number(b.id===current)-Number(a.id===current)||
        Number(b.chapterNumber||0)-Number(a.chapterNumber||0)||String(a.id).localeCompare(String(b.id))).slice(0,limit);
  }
  function fx49TodaySection(){
    const chapters=fx49TodayChapters(), pos=Math.max(chapters.findIndex(c=>c.id===fx49TodayId),0), c=chapters[pos];
    const head='<h3 id="fox-today-heading"><span aria-hidden="true">ϟ</span> Актуально сегодня</h3>';
    if(!c){
      fx49TodayId='';
      return '<section class="fxpanel fx44-right-panel fx49-today" aria-labelledby="fox-today-heading">'+head+
        '<p>Опубликованных глав пока нет.</p><a class="btn outline small" href="#manga">Каталог манги</a></section>';
    }
    fx49TodayId=c.id;
    const label=access(c)?'Читать сейчас':mrLimit(c)>0?'Читать фрагмент':'Открыть главу';
    const caption=c.chapterNumber?'Глава '+c.chapterNumber+' · «'+c.title+'»':c.title;
    const cover=foxMangaChapterCover(c);
    return `<section class="fxpanel fx44-right-panel fx49-today" aria-labelledby="fox-today-heading" data-today-id="${esc(c.id)}">
      ${head}<div class="fx49-today-art"><button class="fx44-right-cover" type="button" data-today-action="read" aria-label="${esc(label+': '+c.title)}">${img(cover,'')}</button>
      ${chapters.length>1?`<button class="fx49-today-arrow" type="button" data-today-action="prev" aria-label="Предыдущая глава">‹</button>
      <button class="fx49-today-arrow" type="button" data-today-action="next" aria-label="Следующая глава">›</button>`:''}</div>
      <div aria-live="polite" aria-atomic="true"><strong class="fx49-today-title">Новая глава манги!</strong>
      <p class="fx49-today-caption" title="${esc(caption)}">${esc(caption)}</p></div>
      <button class="btn small fx49-today-read" type="button" data-today-action="cta">${I('book')} ${label} <span aria-hidden="true">›</span></button></section>`;
  }
  function fx49TodayBind(box){
    if(!box?.dataset.todayId)return;
    const choose=action=>{
      const chapters=fx49TodayChapters(),i=chapters.findIndex(c=>c.id===box.dataset.todayId);
      if(i<0){render(false);return;}
      if(action==='read'||action==='cta'){
        const chapter=chapters[i];
        if(!access(chapter)&&mrLimit(chapter)<=0)go('chapter-'+chapter.id);
        else openChapter(chapter.id);
        return;
      }
      if(chapters.length<2)return;
      const next=(i+(action==='next'?1:-1)+chapters.length)%chapters.length;
      fx49TodayId=chapters[next].id;
      const container=document.createElement('template');
      container.innerHTML=fx49TodaySection().trim();
      const replacement=container.content.firstElementChild;
      box.replaceWith(replacement);
      fx49TodayBind(replacement);
      replacement.querySelector('[data-today-action="'+action+'"]')?.focus({preventScroll:true});
    };
    box.addEventListener('click',event=>{
      const choice=event.target.closest('button[data-today-action]');
      if(choice)choose(choice.dataset.todayAction);
    });
    box.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight'].includes(event.key)||!box.querySelector('.fx49-today-arrow'))return;
      event.preventDefault();choose(event.key==='ArrowRight'?'next':'prev');
    });
  }
  const fx49FeedConnect = fx44FeedConnect;
  fx44FeedConnect = function() {
    fx49FeedConnect();
    if (typeof document.createDocumentFragment !== 'function' || !matchMedia('(min-width:941px)').matches || !fx44Desktop() || route() !== 'feed') return;
    fx49TodayBind(document.querySelector('.fx49-today'));
    const main = document.querySelector('.fx44-feed-main');
    const tabs = main?.querySelector('.fx44-feed-tabs');
    const controls = main?.querySelector('.fx44-feed-controls');
    for(const button of document.querySelectorAll('.fx44-feed-tabs button[onclick],.fx44-feed-right .fx44-topic-tags button[onclick]')){
      const category=button.getAttribute('onclick')?.match(/^fxFeedTab\('([^']+)'\)$/)?.[1];
      if(!category)continue;
      button.removeAttribute('onclick');
      button.addEventListener('click',()=>fx49FeedCategory(category,button.closest('.fx44-feed-tabs')!==null));
    }
    for(const button of document.querySelectorAll('.fx44-subscriptions .fx44-bell[onclick]')){
      const name=button.getAttribute('onclick')?.match(/^fx44ToggleNotice\('([^']+)'\)$/)?.[1];
      const hero=heroes.find(entry=>entry[0]===name);
      if(!hero||typeof foxHeroNotificationAllowed!=='function')continue;
      button.removeAttribute('onclick');
      const on=foxHeroNotificationAllowed(name);
      button.dataset.heroNotice=hero[1];
      button.classList.toggle('on',on);
      button.setAttribute('aria-pressed',String(on));
      button.title=on?'Уведомления включены':'Уведомления выключены';
      button.addEventListener('click',()=>foxToggleHeroNotification(name,button));
    }
    const studio=document.querySelector('.fx44-feed-left .fx44-create[onclick]');
    if(studio){
      studio.removeAttribute('onclick');
      if(!foxStudioSections[foxStudioRole]?.includes('Публикации и файлы')){
        studio.disabled=true;studio.title='Нужна роль владельца или редактора Studio';
      }else studio.addEventListener('click',fx49FeedOpenStudio);
    }
    const schedule=document.querySelector('.fx44-feed-right > section:nth-child(4) button[onclick="go(\'admin\')"]');
    if(schedule){
      schedule.removeAttribute('onclick');
      if(!foxStudioSections[foxStudioRole]?.includes('Календарь')){
        schedule.disabled=true;schedule.title='Нужна роль владельца или редактора Studio';
      }else schedule.addEventListener('click',()=>fx49FeedStudio('Календарь'));
    }
    for(const follow of document.querySelectorAll('.fx44-subscriptions .fx44-follow-mini')){
      const name=follow.getAttribute('onclick')?.split("'")[1];
      if(name)follow.setAttribute('aria-pressed',String(followed(name)));
    }
    if (tabs && controls && !main.querySelector('.fox-feed-filter-section')) {
      const wrap = document.createElement('section');
      wrap.className = 'fox-feed-filter-section';
      wrap.setAttribute('aria-label','Фильтры публикаций');
      tabs.before(wrap);
      wrap.append(tabs,controls);
      const form = document.createElement('form');
      form.className = 'fox-feed-search';
      form.setAttribute('role','search');
      form.innerHTML = '<input type="search" aria-label="Поиск по ленте" placeholder="Поиск по ленте"><button type="submit" class="filter">Найти</button>';
      const input = form.elements[0];
      input.value = fx49FeedQuery;
      const submit = () => {
        if (fx49FeedQuery === input.value.trim()) return;
        fx49FeedQuery = input.value.trim();
        fx44FeedState.key = '';
        render(false);
        document.querySelector('.fox-feed-search input')?.focus({preventScroll:true});
      };
      form.addEventListener('submit', event => { event.preventDefault(); submit(); });
      input.addEventListener('search', () => { if (!input.value) submit(); });
      controls.insertBefore(form, controls.querySelector('.fx44-view-switch'));
      const subscribers = document.querySelector('.fx44-feed-left .fx44-subscriptions');
      if (subscribers?.previousElementSibling?.matches('.fx44-sub-head')) {
        const section = document.createElement('section');
        section.className = 'fox-feed-sub-section';
        const heading = subscribers.previousElementSibling;
        heading.before(section);
        section.append(heading,subscribers);
      }
    }
    if (main && !fx44FeedState.items.length && (fx49FeedQuery || fx49FeedTag || fxFeedHero !== 'Все' || feedTab !== 'Все') && !main.querySelector('.fox-feed-clear')) {
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'filter fox-feed-clear';
      clear.textContent = 'Сбросить фильтры';
      clear.addEventListener('click', () => {
        fx49FeedQuery = '';
        fx49FeedTag = '';
        fxFeedHero = 'Все';
        fxFeedSort = 'Сначала новые';
        feedTab = 'Все';
        fx44FeedState.key = '';
        render(false);
        document.querySelector('.fox-feed-search input')?.focus({preventScroll:true});
      });
      main.querySelector('#fx44FeedStream')?.append(clear);
    }
    const recommendation = document.querySelector('.fx44-feed-right > section:nth-child(5):not(.fxclubmini)');
    const recommended = S.products.find(p=>!p.archived);
    if (recommendation && recommended && typeof foxShopWish === 'function' && !recommendation.querySelector('.fox-feed-wish')) {
      const wish = document.createElement('button');
      wish.type = 'button';
      wish.className = 'btn outline small fox-feed-wish';
      const wished = (S.wishlist || []).includes(recommended.id);
      wish.setAttribute('aria-pressed',String(wished));
      wish.textContent = wished ? '♥ В списке желаний' : '♡ В список желаний';
      wish.addEventListener('click',()=>foxShopWish(recommended.id));
      recommendation.append(wish);
    }
    const sentinel = document.querySelector('#fx44FeedSentinel');
    if (sentinel && fx44FeedState.count < fx44FeedState.items.length) {
      const next = document.createElement('button');
      next.className = 'filter fox-feed-more';
      next.type = 'button';
      next.textContent = 'Показать ещё ↓';
      sentinel.removeAttribute('role');
      sentinel.replaceChildren(next);
      next.addEventListener('click', () => {
        fx44FeedMore();
        const focus = sentinel.querySelector('button') || sentinel;
        if (focus === sentinel) sentinel.tabIndex = -1;
        focus.focus({preventScroll:true});
      });
    } else if (sentinel) {
      sentinel.setAttribute('role','status');
    }
    const heroCopy = document.querySelector('.fx44-feed-page') && document.querySelector('#app .fxhero .fxcopy');
    let heroActions = heroCopy?.querySelector('.actions');
    if (heroCopy && !heroActions) {
      heroActions = document.createElement('div');
      heroActions.className = 'actions fox-feed-hero-actions';
      heroCopy.append(heroActions);
    }
    if (heroActions && heroActions.children?.length === 0) {
      for (const [label,action] of [
        ['Иллюстрации',()=>fx49FeedShortcut('Лента','Иллюстрации')],
        ['Расписание манги',()=>fx49FeedShortcut('Расписание','Манга')],
        ['FOXIE CLUB',()=>go('club')]
      ]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn outline small';
        button.textContent = label;
        button.addEventListener('click',action);
        heroActions.append(button);
      }
    }
  };

  Object.assign(window,{fx44PostOpen,fx44PostSlide,fx44PostMenu,fx44SharePost,fx44ReportOpen,fx44ReportSubmit,fx44TogglePostBookmark,fx44ToggleNotice,fx44FeedMore,fx44BookmarkChapter,fx44GalleryAccess,fx44GalleryAll,fx44GalleryCollection,fx44PresetSave,fx44PresetSubmit,fx44PresetApply,fx44PresetRename,fx44PresetRenameSubmit,fx44PresetDelete,fx44ToggleAutoload,fx44Tag,fx44ReleaseOpen});
  fx44SyncFooter();
})();

