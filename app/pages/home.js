
/* Mobile Home & Feed view on top of the original FOXIE repositories. */
(() => {
  'use strict';
  const active=()=>Boolean(document.documentElement.dataset.foxMobile2);
  const post=id=>foxContentRepository.catalog('posts',id);
  const arts=()=>foxContentRepository.published(['arts']);
  const chapters=()=>foxContentRepository.published(['chapters']).filter(c=>c.pages?.length);
  const socials=['Иллюстрации','Манга','Новости','Закулисье','От команды'];
  const state={cat:'Все',hero:'',q:'',sort:'new',mode:'all',layout:'list',auto:true};
  const pageSize=5;
  const drafts=new Map(), openedThreads=new Set(), writeErrors=new Set();
  let amount=pageSize, observer, rendered=[], homeHero='', frame, didIntro=false;
  const imgs=(src,alt='',eager=false)=>safeimg(src)?`<img src="${esc(safeimg(src))}" alt="${esc(alt)}"${eager?' fetchpriority="high"':' loading="lazy" decoding="async"'}>`:'';
  function design(slot,fallback){const src=S.studioDesignSlots?.[slot];return foxStudioDesignValid(slot,src)?src:fallback;}
  function kind(p){
    const type=`${p.type||''} ${p.category||''}`;
    return /закулисье|процесс|behind/i.test(type)?'Закулисье': /арт|иллюстрац/i.test(type)||foxContentRepository.catalog('arts',p.target)?'Иллюстрации':
      /манга|глава/i.test(type)||p.target==='manga'||foxContentRepository.catalog('chapters',p.target)?'Манга':'Новости';
  }
  function editorialAuthor(p){
    const h=heroes.find(x=>[p.author,p.authorHero].includes(x[0])||p.authorHero===x[1]);
    return p.authorRole==='team'||p.teamPost||p.author==='FOXIE Studio'?null:h||
      (!p.author&&kind(p)==='Иллюстрации'?heroes.find(x=>x[0]===p.hero):null);
  }
  function dateValue(p){return new Date(p.publishedAt||p.releaseAt||p.createdAt||p.date||0).getTime()||0;}
  function dateLabel(p,includeTime=false){
    const n=dateValue(p);
    if(n>=100000000000){const d=new Date(n);return d.toLocaleDateString('ru-RU')+(includeTime?' · '+d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'');}
    return p.date&&p.date!=='Демо'?p.date:'';
  }
  const posts=()=>foxContentRepository.published(['posts']).filter(p=>!p.designDemo&&dateValue(p)<=Date.now()).sort((a,b)=>dateValue(b)-dateValue(a)||a.id.localeCompare(b.id));
  const ownedOrPublic=(id,kind)=>foxContentRepository.reader(kind,id);
  const chapterCover=c=>window.fmMobilePosters.chapter(c);
  const postCover=p=>window.fmMobilePosters.post(p);
  const cta=(label,action,id='',cls='')=>`<button type="button" class="fm2-cta ${cls}" data-fm2-action="${action}" data-id="${esc(id)}">${esc(label)}</button>`;
  const routeButton=(label,dest,cls='')=>cta(label,'route',dest,cls);
  const section=(title,body,dest='')=>`<section class="fm2-section"><div class="fm2-section-title"><h2>${esc(title)}</h2>${dest?`<a href="#${dest}">Смотреть все ›</a>`:''}</div>${body}</section>`;
  function hero(label,title,accent,desc,src,buttons=''){
    return `<section class="fm2-hero"><div class="fm2-hero-art">${imgs(src,'',true)}</div><div class="fm2-hero-copy"><span>${esc(label)}</span><h1>${esc(title)} <em>${esc(accent)}</em></h1><p>${esc(desc)}</p>${buttons?`<div class="fm2-actions">${buttons}</div>`:''}</div></section>`;
  }
  function chapterButton(c,complete=false){
    const rights=c&&foxEntitlement(c);
    return rights?.canOpen&&rights.pageLimit>0?cta(complete?'Продолжить чтение':rights.unlocked?'Читать мангу':'Читать фрагмент','chapter',c.id,'fm2-primary'):routeButton('Открыть каталог','manga','fm2-primary');
  }
  function resume(){
    const rows=foxMangaReadingRows().filter(row=>!row.finished&&row.chapter&&foxReaderCanOpen(row.chapter));
    const top=rows.find(row=>foxEntitlement(row.chapter).pageLimit>0),c=top?.chapter||foxHomeGuestChapter();
    const r=c&&foxEntitlement(c);
    const page=top?Math.min(r.pageLimit,Math.max(1,(Number(top.position??foxReaderRepository.index(c.id))||0)+1)):0;
    return `<article class="fm2-resume fm2-card">${imgs(chapterCover(c),c?.title||'')}<div><small>ВАША БИБЛИОТЕКА</small><h3>${esc(c?.title||'Первая история FOXIE')}</h3>${top?`<p>Страница ${page} из ${r.pageLimit}</p><progress value="${page}" max="${r.pageLimit}" aria-label="Прогресс чтения"></progress>`:''}${chapterButton(c,Boolean(top))}</div></article>`;
  }
  function homePost(p){
    return `<article class="fm2-home-post fm2-card"><button class="home711-post-cover" type="button" data-fm2-action="target" data-id="${esc(p.id)}" aria-label="Открыть публикацию: ${esc(p.title)}">${imgs(postCover(p),p.title)}</button><div><button type="button" class="fm2-text-btn" data-fm2-action="target" data-id="${esc(p.id)}">${esc(p.title)}</button><div class="fm2-home-post-meta"><small>${esc(dateLabel(p,true))}</small>${likeButton(p)}</div></div></article>`;
  }
  function likeButton(p){return `<button type="button" class="fm2-icon-btn" data-love="${esc(p.id)}" data-fm2-action="like" data-id="${esc(p.id)}" aria-pressed="${S.likes.includes(p.id)}" aria-label="Нравится">${I('heart')}</button>`;}
  const homeMosaicItems=()=>arts().filter(a=>!homeHero||a.hero===homeHero).filter(a=>String(a.title||'').trim()).slice(0,5);
  function mosaic(){
    const items=homeMosaicItems();
    return `<div class="fm2-chips" aria-label="Героини галереи">${[['','Все'],...foxListMap(h=>[h[0],h[0]])].map(([value,label])=>`<button type="button" data-fm2-action="home-hero" data-id="${esc(value)}" aria-pressed="${homeHero===value}">${esc(label)}</button>`).join('')}</div>
      <div class="fm2-mosaic" data-count="${items.length}">${items.map((a,i)=>`<button type="button" class="${i===0?'is-lead':''}" data-fm2-action="art" data-id="${esc(a.id)}">${imgs(foxArtPublicPoster(a),a.title)||`<small class="m7-no-preview">${I(foxEntitlement(a).unlocked?'image':'lock')}<b>${esc(foxEntitlement(a).unlocked?'Превью недоступно':foxEntitlement(a).label)}</b>${!foxEntitlement(a).unlocked&&foxEntitlement(a).basis==='paid'&&a.price?`<em>${esc(money(a.price))}</em>`:''}</small>`}<span>${esc(a.title)}${foxEntitlement(a).unlocked?'':' · ⌑'}</span></button>`).join('')||'<p>Нет работ в этой подборке.</p>'}</div>`;
  }
  function product(p){return `<article class="fm2-card fm2-product">${imgs(foxShopPoster(p),p.title)}<div><h3>${esc(p.title)}</h3><span>${esc(money(p.price))}</span>${cta('Подробнее','product',p.id)}</div></article>`;}
  function homeLegacy(){
    const available=chapters(),featured=foxHomeRecommendation(available[0]);
    const fresh=posts().filter(p=>!p.pinned).slice(0,4);
    const goods=foxContentRepository.published(['products']).slice(0,4);
    return `<div class="fm2-editorial fm2-home">${hero('АВТОРСКАЯ АНИМЕ-ВСЕЛЕННАЯ','Foxy','Club','Авторская манга, красивые иллюстрации и истории, к которым хочется возвращаться.',design('home.hero',A.hero),routeButton('Исследовать мир','characters','fm2-primary')+routeButton('Читать мангу','manga'))}
      ${section('Ваш мир FOXIE',resume())}${foxHome711Quick()}
      ${section('Лента FOXIE',`<div class="fm2-grid">${fresh.map(homePost).join('')||'<p>Публикаций пока нет.</p>'}</div>`,'feed')}
      ${featured?section('История в центре внимания',`<article class="fm2-card fm2-feature">${imgs(chapterCover(featured),featured.title)}<div><h3>${esc(featured.title)}</h3><p>${foxHomeFeaturedDescription(featured)}</p>${chapterButton(featured)}</div></article>`,'manga'):''}
      ${section('Мозаика FOXIE',mosaic(),'gallery')}
      ${section('Магазин FOXIE',`<div class="fm2-grid">${goods.map(product).join('')||'<p>Нет опубликованных товаров.</p>'}</div>`,'shop')}
      ${section('Героини FOXIE',`<div class="fm2-heroines">${foxHome711Heroes()}</div>`,'characters')}
      ${foxClubPremiumCard('home')}</div>`;
  }
  function home(){
    if(!matchMedia('(max-width:940px)').matches) return homeLegacy();
    const featured=foxHomeRecommendation(chapters()[0]), fresh=foxPublicServerOnly?[]:posts().filter(p=>!p.pinned&&postCover(p));
    const gallery=arts().filter(a=>foxArtPublicPoster(a));
    const goods=foxShopEntries().filter(p=>foxShopPoster(p));
    const galleryArt=gallery[0], goodsArt=foxPublicServerOnly?null:goods.find(p=>foxShopType(p)==='Артбуки')||goods[0];
    const selected=goods.filter(p=>['Артбуки','Коллекции','Иллюстрации'].includes(foxShopType(p))).slice(0,3);
    const groups=foxMangaSeries().filter(g=>g.chapters.length);
    const group=groups.find(g=>g.chapters.some(c=>c.id===featured?.id));
    const others=groups.filter(g=>g!==group).slice(0,2);
    const otherChapters=others.length?others.map(g=>({c:g.chapters[0],name:g.name,src:foxMangaCover(g)})):chapters().filter(c=>c.id!==featured?.id).slice(0,2).map(c=>({c,name:c.title,src:chapterCover(c)}));
    const tile=(route,number,title,sub,src,slot='')=>`<a class="bd-tile bd-editorial-tile" href="#${route}">${foxPublicServerOnly&&route==='gallery'?'<img alt="" decoding="async">':slot?imgs(src,title).replace('<img ',`<img data-fui-image="${slot}" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"'):imgs(src,title)}<div><small>${number}</small><h3>${title}</h3><span>${sub} →</span></div></a>`;
    const feedTile=p=>`<button type="button" class="bd-feed-card" data-fm2-action="target" data-id="${esc(p.id)}" aria-label="${esc(p.title)}">${imgs(postCover(p),p.title)}</button>`;
    const mini=(src,title,desc,action,id,kicker='')=>`<button type="button" class="bd-mini" data-fm2-action="${action}" data-id="${esc(id)}">${imgs(src,title)}${kicker?`<small>${esc(kicker)}</small>`:''}<strong>${esc(title)}</strong><span>${esc(desc)}</span></button>`;
    const shopCat=(cat,icon,title,desc)=>`<button type="button" class="bd-category" data-fm2-action="shop-category" data-id="${esc(cat)}">${I(icon)}<strong>${title}</strong><span>${desc}</span></button>`;
    return `<div class="fm2-editorial fm2-home bd-home bd-reference fx5-home">
      <section class="bd-hero">${imgs(design('home.hero',A.hero),'FOXIE WORLD',true).replace('<img ','<img data-fui-image="home.hero" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div class="bd-copy"><small>FOXIE WORLD</small><h1>Foxy Club</h1><p>Открой мир FOXIE: авторская манга, красивые иллюстрации и истории, к которым хочется возвращаться.</p><div class="fx5-home-cta"><a class="fx5-home-primary" href="#characters">Открыть мир FOXIE</a><a href="#manga">Читать мангу</a></div></div></section>
      ${foxMangaReadingRows().some(row=>!row.finished&&row.chapter&&foxReaderCanOpen(row.chapter)&&foxEntitlement(row.chapter).pageLimit>0)?section('Ваш мир FOXIE',resume()):''}
      <section class="bd-experience"><h2>Найди своё вдохновение</h2><a class="bd-story" href="#manga">${featured?imgs(chapterCover(featured),'Манга FOXIE'):imgs(V3.chapter,'Манга FOXIE').replace('<img ','<img data-fui-image="home.story" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><h3>Истории, которые оживают</h3><p>Приключения, эмоции и маленькие моменты из жизни наших героинь.</p><span>Читать мангу →</span></div></a><div class="bd-pair">${tile('gallery','Любимые героини. Новые образы.','Мир в иллюстрациях','Смотреть галерею',galleryArt?foxArtPublicPoster(galleryArt):V3.gallery6)}${tile('shop','03 / BOUTIQUE','Авторские коллекции','Исследовать',goodsArt?foxShopPoster(goodsArt):A.shop2,goodsArt?'':'home.collections')}</div></section>
      <section class="bd-editorial" data-bd-section="collections"><h2>Искусство, которое хочется сохранить</h2><p>Авторские цифровые коллекции FOXIE.</p>${(foxPublicServerOnly||window.foxieStudioPublic?.shopSetsActive?.()===true)?`<div data-foxie-shop-home><p role="status">Загружаем наборы…</p></div><a class="bd-soft" href="#shop">Смотреть все коллекции →</a>`:`<a class="bd-story bd-collection" href="#${selected[0]?'product-'+esc(selected[0].id):'shop'}">${imgs(selected[0]?foxShopPoster(selected[0]):design('shop.hero',V3.banner5),'Коллекции FOXIE')}<div><small>FOXIE ORIGINAL</small><h3>${esc(selected[0]?.title||'Авторские коллекции')}</h3><p>Коллекция иллюстраций, в которой каждая работа — отдельная история.</p><span>Исследовать коллекцию →</span></div></a><div class="bd-pair">${selected.slice(1).map(p=>mini(foxShopPoster(p),p.title,foxShopType(p),'shop-product',p.id,foxShopType(p)==='Артбуки'?'COLLECTOR EDITION':'FOXIE ORIGINAL')).join('')}</div><button type="button" class="bd-soft" data-fm2-action="shop-category" data-id="Коллекции">Смотреть все коллекции →</button>`}</section>
      ${foxPublicServerOnly?'':`<section class="bd-editorial" data-bd-section="manga"><small class="bd-kicker">03 / FOXIE MANGA</small><h2>Искусство рассказывать истории.</h2>${featured?`<article class="bd-story bd-featured">${imgs(group?foxMangaCover(group):chapterCover(featured),featured.title)}<div><small>ORIGINAL EDITION</small><h3>${esc(group?.name||featured.title)}</h3><p>${esc(featured.genre|| (featured.short?'Комиксы':'Авторская манга'))}</p><p>${foxHomeFeaturedDescription(featured)}</p>${foxEntitlement(featured).pageLimit>0?cta(foxEntitlement(featured).unlocked?'Читать историю →':'Читать фрагмент →','chapter',featured.id,'bd-gold'):routeButton('Открыть каталог →','manga','bd-gold')}</div></article>`:`<a class="bd-story" href="#manga">${imgs(V3.chapter,'Манга FOXIE').replace('<img ','<img data-fui-image="home.manga" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><h3>Истории FOXIE</h3><span>Открыть каталог →</span></div></a>`}<div class="bd-linehead"><h3>Другие истории</h3><a href="#manga">Весь каталог →</a></div><div class="bd-pair">${(foxPublicServerOnly?[]:otherChapters).map(({c,name,src})=>mini(src,name,c.short?'Комиксы':'Манга'+(c.genre?' · '+c.genre:''),'story-series',c.id)).join('')}</div></section>`}
      ${foxPublicServerOnly?'':`<section class="bd-editorial" data-bd-section="studio"><small class="bd-kicker">04 / FOXIE STUDIO</small><h2>Прекрасное стоит сохранить.</h2><p>Любимые героини, авторские произведения, коллекционные издания и цифровое искусство.</p><a class="bd-studio-art" href="#shop">${imgs(design('shop.hero',V3.banner5),'FOXIE STORE').replace('<img ','<img data-fui-image="home.studio" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}</a><div class="bd-pair">${shopCat('Иллюстрации','image','Арты','Авторские иллюстрации')}${shopCat('Манга','book','Манга','Истории и комиксы')}${shopCat('Артбуки','book','Артбуки','Коллекционные издания')}${shopCat('Коллекции','layers','Наборы','Особые подборки')}</div><a class="bd-gold" href="#shop">Открыть FOXIE STORE →</a></section>`}
      <section class="bd-editorial" data-bd-section="feed"><div class="bd-linehead"><h2>Новое в мире FOXIE</h2><a href="#feed">Вся лента →</a></div><p>Последние иллюстрации, главы и новости.</p><div class="bd-feed">${fresh.slice(0,4).map(feedTile).join('')||'<p>Публикаций пока нет.</p>'}</div></section>
      ${foxPublicServerOnly?'':`<section class="bd-editorial" data-bd-section="journal"><small class="bd-kicker">05 / FOXIE JOURNAL</small><h2>Каждый день — новая история.</h2><p>Загляните в мир наших героинь и откройте новые моменты FOXIE.</p><div class="bd-pair">${(fresh.length>4?fresh.slice(4,6):fresh.slice(0,2)).map(p=>mini(postCover(p),p.title,kind(p),'target',p.id)).join('')}</div><a class="bd-soft" href="#feed">Открыть ленту →</a></section>`}
      <section class="fm2-section bd-characters"><div class="fm2-section-title"><h2>Героини FOXIE</h2><a href="#characters">Познакомиться →</a></div><p>Восемь героинь. У каждой своя история.</p><div class="fm2-heroines">${foxHome711Heroes()}</div></section>
      ${foxClubPremiumCard('home-mobile')}</div>`;
  }
  function viewPosts(){
    const q=state.q.toLocaleLowerCase('ru').replace(/^#/,'').trim(), user=S.followed||[];
    const belongs=(p,h)=>foxHeroLinked(p,h,p.hero)||foxHeroLinked(p,h,editorialAuthor(p)?.[0]);
    return posts().filter(p=>!p.pinned&&
      (state.mode!=='following'||heroes.some(h=>user.includes(h[0])&&belongs(p,h)))&&
      (state.mode!=='saved'||foxUserRepository.has('postBookmark',p.id))&&
      (state.cat==='Все'||(state.cat==='От команды'?!editorialAuthor(p):kind(p)===state.cat))&&
      (!state.hero||heroes.some(h=>h[0]===state.hero&&belongs(p,h)))&&
      (!q||[p.title,p.desc,p.hero,...(p.tags||[])].filter(Boolean).join(' ').toLocaleLowerCase('ru').includes(q)))
      .sort((a,b)=>state.sort==='old'?dateValue(a)-dateValue(b):state.sort==='popular'?((S.comments[b.id]||[]).length+(S.likes.includes(b.id)?1:0))-((S.comments[a.id]||[]).length+(S.likes.includes(a.id)?1:0))||dateValue(b)-dateValue(a):dateValue(b)-dateValue(a));
  }
  function card(p){
    const person=editorialAuthor(p),author=person?.[0]||'FOXIE Studio',rows=S.comments[p.id]||[],liked=S.likes.includes(p.id),saved=foxUserRepository.has('postBookmark',p.id),id=esc(p.id),target=foxContentRepository.find(p.target);
    const isArt=target&&recordKind(target)==='arts',locked=target&&!foxEntitlement(target).unlocked;
    const cover=postCover(p)&&(isArt&&!locked&&foxPublic(target)&&!p.attachments?.length&&!p.images?.length&&!Array.isArray(p.media)?[target.original,target.image,foxArtPublicPoster(target)].find(x=>safeimg(x)&&!/^data:image\/gif;/i.test(x))||postCover(p):postCover(p));
    return `<article class="fm2-post fm2-card fg-post" data-post-id="${id}"><header class="fm2-byline">${imgs(person?A[person[3]]:A.feed3,'')}<div><strong>${person?`<a href="#hero-${esc(person[1])}">${esc(author)}</a>`:esc(author)+' <span class="fg-check">✓</span>'}</strong><small>${esc(dateLabel(p,true)||'Демо')}${person?'':' · От команды'}</small></div><button type="button" class="fg-menu" aria-label="Меню публикации" data-fg-menu="${id}">•••</button></header>
      ${cover?`<button type="button" class="fm2-post-media fg-media" data-fm2-action="target" data-id="${id}" aria-label="Открыть: ${esc(p.title)}">${imgs(cover,p.title)}</button>`:''}
      <div class="fm2-post-copy"><h3>${cta(p.title,'target',p.id,'fm2-text-btn')}</h3>${p.desc?`<p>${esc(p.desc)}</p>`:''}
      <div class="fm2-chips fg-tags">${(p.tags||[]).slice(0,5).map(t=>cta('#'+t,'tag',t)).join('')}</div>
      <div class="fg-actions"><button type="button" class="fm2-icon-btn" data-love="${id}" data-fm2-action="like" data-id="${id}" aria-pressed="${liked}" aria-label="Нравится (локальная реакция)">${I('heart')}<span data-fg-like>${liked?1:0}</span></button><button type="button" data-fm2-action="thread" data-id="${id}" aria-expanded="${openedThreads.has(p.id)}" aria-label="Комментарии">${I('message-circle')}<span data-fg-comments>${rows.length}</span></button><span class="fg-view" title="Просмотр в этом браузере, не общая статистика">${I('eye')}<span data-fg-views>${(S.seenPosts||[]).includes(p.id)?1:0}</span></span><i class="fg-separator"></i><button type="button" data-fm2-action="share" data-id="${id}" aria-label="Поделиться">${I('share')}</button><button type="button" data-fm2-action="save" data-id="${id}" aria-pressed="${saved}" aria-label="Закладки">${I('bookmark')}</button></div>
      ${rows.length?`<div class="fg-preview">${rows.slice(-2).map(c=>`<div><span class="fg-avatar">${esc(String(c.name||'Г').slice(0,1))}</span><strong>${esc(c.name||'Гость')}</strong><span>${esc(c.text)}</span></div>`).join('')}${cta('Все комментарии ('+rows.length+') →','thread',p.id)}</div>`:''}
      ${isArt&&cover&&!locked?'':cta(kind(p)==='Манга'?'Читать главу →':locked?'Условия доступа →':'Подробнее →','target',p.id,'fg-target')}
      <div data-fm2-thread ${openedThreads.has(p.id)?'':'hidden'}>${openedThreads.has(p.id)?threadHtml(p.id,drafts.has(p.id)):''}</div></div></article>`;
  }

  function feed(){
    rendered=viewPosts();
    const pinned=posts().find(p=>p.pinned), total=rendered.length;
    return `<div class="fm2-editorial fm2-feed">${hero('ЛЕНТА FOXIE STUDIO','Лента','FOXIE','Новости, иллюстрации, манга и закулисье.',design('feed.hero',V3.banner1||A.feed1)).replace('<img ','<img data-fui-image="feed.hero" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}
      <section class="fm2-feed-tools" aria-label="Фильтры публикаций">
       <div class="fm2-chips">${[['all','Вся лента'],['following','Подписки'],['saved','Закладки']].map(([k,label])=>`<button type="button" aria-pressed="${state.mode===k}" data-fm2-action="feed-mode" data-id="${k}">${label}</button>`).join('')}</div>
       <div class="fm2-chips">${['Все',...socials].map(k=>`<button type="button" aria-pressed="${state.cat===k}" data-fm2-action="feed-category" data-id="${esc(k)}">${esc(k)}</button>`).join('')}</div>
       <form data-fm2-search><input name="query" type="search" maxlength="120" value="${esc(state.q)}" placeholder="Поиск по ленте" aria-label="Поиск по ленте"><button type="submit">Найти</button></form>
       <div class="fm2-feed-select"><select aria-label="Героиня" data-fm2-select="hero"><option value="">Все героини</option>${foxListMap(h=>`<option value="${esc(h[0])}" ${state.hero===h[0]?'selected':''}>${esc(h[0])}</option>`).join('')}</select>
       <select aria-label="Сортировка" data-fm2-select="sort"><option value="new" ${state.sort==='new'?'selected':''}>Сначала новые</option><option value="old" ${state.sort==='old'?'selected':''}>Сначала старые</option><option value="popular" ${state.sort==='popular'?'selected':''}>По популярности</option></select>
       ${cta(state.layout==='list'?'Сетка':'Список','layout')}</div>
      </section>
      ${pinned?`<aside class="fm2-card fm2-pin"><small>ЗАКРЕПЛЕНО</small>${cta(pinned.title,'target',pinned.id,'fm2-text-btn')}</aside>`:''}
      <div class="fm2-stream ${state.layout==='grid'?'fm2-stream-grid':''}" aria-label="Публикации">${rendered.slice(0,amount).map(card).join('')||'<p class="fm2-empty" role="status">Ничего не найдено.</p>'}</div>
      <div class="fm2-more" ${total>amount?'':'hidden'}>${cta('Показать ещё','more')}<label><input type="checkbox" data-fm2-auto ${state.auto?'checked':''}> Автозагрузка</label></div>
      <p class="fm2-feed-count" aria-live="polite">${Math.min(amount,total)} из ${total} публикаций</p></div>`;
  }
  function watch(){
    observer?.disconnect();
    const target=document.querySelector('.fm2-more:not([hidden])');
    if(!state.auto||!target||!('IntersectionObserver' in window))return;
    observer=new IntersectionObserver(rows=>{if(document.querySelector('.fm2-more')===target&&rows.some(r=>r.isIntersecting))append();},{rootMargin:'125px'});
    observer.observe(target);
  }
  function append(){
    observer?.disconnect();
    const stream=document.querySelector('.fm2-stream'),control=document.querySelector('.fm2-more');
    if(!stream||control?.hidden)return;
    const batch=rendered.slice(amount,amount+pageSize);
    amount+=batch.length;
    stream.insertAdjacentHTML('beforeend',batch.map(card).join(''));
    control.hidden=amount>=rendered.length;
    const status=document.querySelector('.fm2-feed-count');
    status.textContent=`${amount} из ${rendered.length} публикаций`;
    requestAnimationFrame(watch);
  }
  function filter(button){
    const match=button?.dataset;
    amount=pageSize;render(false);
    if(match)Array.from(document.querySelectorAll('[data-fm2-action]')).find(el=>el.dataset.fm2Action===match.fm2Action&&el.dataset.id===match.id)?.focus({preventScroll:true});
  }
  function read(id){
    const c=ownedOrPublic(id,'chapters');
    if(!c||!foxReaderCanOpen(c)||!foxEntitlement(c).pageLimit){go('manga');return;}
    openReader(id,undefined,'mobile-home');
  }
  function openArt(id){
    const a=ownedOrPublic(id,'arts');
    if(!a)return;
    if(window.fm2Gallery?.active()){
      const ids=route()==='home'?homeMosaicItems().map(item=>item.id):
        route()==='feed'?viewPosts().map(p=>foxContentRepository.catalog('arts',p.target)?.id).filter(Boolean):[id];
      window.fm2Gallery.view(id,ids,document.activeElement);return;
    }
    // Do not instruct the legacy viewer to open a locked original.
    if(!foxEntitlement(a).unlocked){info(a.title,foxEntitlement(a).label||'Доступ ограничен.');return;}
    showArt(id);
  }
  function openTarget(p){
    if(!p)return;
    const t=p.target, item=foxContentRepository.find(t);
    if(item){
      if(!foxPublic(item))return;
      const k=recordKind(item);
      if(k==='arts'){openArt(t);return;}
      if(k==='chapters'){read(t);return;}
      if(k==='products'){showProduct(t);return;}
    }
    if(t==='manga'){const x=foxHomeGuestChapter();if(x)read(x.id);else go(t);return;}
    if(['gallery','shop','club','characters'].includes(t)){go(t);return;}
    showPost(p.id);
  }
  function threadHtml(id,write=false){
    const rows=S.comments[id]||[];
    return `<h4>Комментарии</h4>${rows.slice(-10).map(c=>`<p><strong>${esc(c.name||'Гость')}</strong> ${esc(c.text)}</p>`).join('')||'<p>Пока нет комментариев.</p>'}
      ${write?`<form data-fm2-comment="${esc(id)}"><textarea name="comment" maxlength="500" required aria-label="Ваш комментарий">${esc(drafts.get(id)||'')}</textarea><button type="submit">Отправить</button><small role="status">${writeErrors.has(id)?'Комментарий не сохранён. Повторите отправку.':''}</small></form>`:cta('Написать','write',id)}`;
  }
  function thread(panel,id,write=false){
    if(!panel||!post(id))return;
    if(!write&&!panel.hidden){openedThreads.delete(id);panel.hidden=true;return;}
    openedThreads.add(id);
    if(write&&!drafts.has(id))drafts.set(id,'');
    panel.hidden=false;
    panel.innerHTML=threadHtml(id,write||drafts.has(id));
    if(write)panel.querySelector('textarea').focus({preventScroll:true});
  }
  document.addEventListener('input',e=>{
    const f=e.target.closest('.fm2-editorial form[data-fm2-comment]');
    if(f&&e.target.name==='comment')drafts.set(f.dataset.fm2Comment,e.target.value);
  });
  document.addEventListener('click',async e=>{
    const b=e.target.closest('.fm2-editorial [data-fm2-action]');
    if(!active()||!b)return;
    const {fm2Action:k,id}=b.dataset;
    const card=b.closest('[data-post-id]'),panel=card?.querySelector('[data-fm2-thread]');
    if(k==='shop-category')window.fm5Commerce.openCategory(id);else if(k==='shop-product')go('product-'+id);else if(k==='story-series')go('series-'+id);else if(k==='route')go(id); else if(k==='chapter')read(id); else if(k==='product'&&foxContentRepository.catalog('products',id))showProduct(id);
    else if(k==='target')openTarget(post(id));else if(k==='art')openArt(id);
    else if(k==='home-hero'){homeHero=id;filter(b);}
    else if(k==='feed-mode'){state.mode=id;filter(b);}else if(k==='feed-category'){state.cat=id;filter(b);}
    else if(k==='tag'){state.q=id;filter();}else if(k==='layout'){state.layout=state.layout==='list'?'grid':'list';filter(b);}
    else if(k==='more')append();else if(k==='thread'||k==='write')thread(panel,id,k==='write');
    else if(k==='share'&&post(id)){
      const url=new URL(location.href);url.hash='post-'+id;
      try{await navigator.clipboard.writeText(url.href);toast('Ссылка скопирована');}
      catch{const input=document.createElement('input');input.type='url';input.readOnly=true;input.value=url.href;b.after(input);input.select();}
    }
    else if((k==='like'||k==='save')&&post(id)&&!b.disabled){
      b.disabled=true;
      const ok=k==='save'?await foxUserRepository.toggle('postBookmark',id):await commitV4(()=>{
        if(!post(id))throw Error('Публикация недоступна');
        S.likes=S.likes.includes(id)?S.likes.filter(x=>x!==id):[...S.likes,id];
      });
      if(!b.isConnected)return;
      b.disabled=false;
      if(ok&&k==='like'){
        for(const x of document.querySelectorAll('[data-love]'))if(x.dataset.love===id){x.setAttribute('aria-pressed',String(S.likes.includes(id)));const n=x.querySelector('[data-fg-like]');if(n)n.textContent=String(Number(S.likes.includes(id)));}
      }else if(ok){const saved=foxUserRepository.has('postBookmark',id);if(b.closest('.fg-post'))b.setAttribute('aria-pressed',String(saved));else b.textContent=saved?'В закладках':'Сохранить';if(state.mode==='saved')filter();}
      else toast('Не удалось сохранить изменение.');
    }
  });
  document.addEventListener('change',e=>{
    if(!active()||!e.target.closest('.fm2-editorial'))return;
    const select=e.target.dataset.fm2Select;
    if(select==='hero'||select==='sort'){state[select]=e.target.value;filter();}
    else if(e.target.matches('[data-fm2-auto]')){state.auto=e.target.checked;watch();}
  });
  document.addEventListener('submit',async e=>{
    if(!active()||!e.target.closest('.fm2-editorial'))return;
    const form=e.target,id=form.dataset.fm2Comment;
    if(form.matches('[data-fm2-search]')){e.preventDefault();state.q=form.elements.query.value.trim();filter();return;}
    if(!id)return;
    e.preventDefault();
    const text=form.elements.comment.value.trim().slice(0,500),btn=form.querySelector('button'),panel=form.parentElement;
    if(!text||!post(id)||btn.disabled)return;
    btn.disabled=true;
    const ok=await commitV4(()=>{if(!post(id))throw Error('Публикация недоступна');(S.comments[id]??=[]).push({name:foxUserRepository.name(),text});});
    if(ok){drafts.delete(id);writeErrors.delete(id);}
    else writeErrors.add(id);
    if(!form.isConnected){
      if(!ok){const current=[...document.querySelectorAll('form[data-fm2-comment]')].find(x=>x.dataset.fm2Comment===id);if(current){current.querySelector('[role=status]').textContent='Комментарий не сохранён. Повторите отправку.';current.elements.comment.focus({preventScroll:true});}}
      return;
    }
    if(ok){panel.hidden=true;thread(panel,id);const t=panel.closest('article').querySelector('[data-fm2-action=thread]');if(t){const n=t.querySelector('[data-fg-comments]');if(n)n.textContent=String((S.comments[id]||[]).length);else t.textContent='Комментарии · '+(S.comments[id]||[]).length;}panel.querySelector('button')?.focus();}
    else{btn.disabled=false;form.querySelector('[role=status]').textContent='Комментарий не сохранён. Повторите отправку.';}
  });
  const app=document.getElementById('app');
  function sync(){
    watch();
    const page=app.querySelector('.fm2-home');
    if(!page||didIntro)return;
    didIntro=true;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const animate=[page.querySelector('.fm2-hero-copy'),...page.querySelectorAll('.fm2-section')].filter(el=>el&&el.getBoundingClientRect().top<innerHeight).slice(0,5);
    animate.forEach((el,i)=>{if(window.foxieMidnightMotion)window.foxieMidnightMotion.play(el,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],1500,i*140);else el.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:1500,delay:i*140,easing:'cubic-bezier(.22,.78,.2,1)',fill:'both'});});
  }
  new MutationObserver(()=>{if(!active())return;cancelAnimationFrame(frame);frame=requestAnimationFrame(sync);}).observe(app,{childList:true});
  const reader=document.getElementById('foxReader');
  if(reader)new MutationObserver(()=>{
    if(!reader.hidden||!active()||route()!=='home')return;
    const previous=document.activeElement?.closest('[data-fm2-action]');
    const id=previous?.dataset.id,k=previous?.dataset.fm2Action;
    render(false);
    if(k)Array.from(app.querySelectorAll('[data-fm2-action]')).find(el=>el.dataset.id===id&&el.dataset.fm2Action===k)?.focus({preventScroll:true});
  }).observe(reader,{attributes:true,attributeFilter:['hidden']});
  matchMedia('(max-width: 940px)').addEventListener('change',()=>{if(['home','feed'].includes(route()))render(false);});
  function openHero(hero){
    if(!heroes.some(h=>h[0]===hero))return;
    state.hero=hero;state.cat='Все';state.mode='all';state.q='';amount=pageSize;
    if(route()==='feed')render(false);else go('feed');
  }
  window.fm2Editorial={active,home,feed,openHero};
})();


;
