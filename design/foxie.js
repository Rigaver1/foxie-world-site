/* Adapt the existing renderers. No account, payment or content state lives here. */
(() => {
  'use strict';
  const root = document.documentElement;
  const app = document.getElementById('app');
  const nav = document.getElementById('navlinks');
  const brand = document.querySelector('body > header .foxie-brand-link');
  // Preserve the template's #news bookmarks while keeping the server's #home contract.
  function normalizeNews() {
    if (location.hash === '#news' && [...new URLSearchParams(location.search).keys()].every(key=>/^(utm_.+|ref|from|gclid|fbclid|yclid|msclkid|collection|video)$/i.test(key))) {
      history.replaceState(history.state, '', location.pathname+location.search+'#home');
    }
  }
  normalizeNews();
  window.addEventListener('hashchange', normalizeNews, true);
  let active = false;
  let onWorld = false;

  function stage(surface, video, togglePlay) {
    const panel = document.createElement('div');
    panel.className = 'worldCopy';
    panel.innerHTML = `<h1>Мир <span>FOXIE</span></h1>
      <p>Восемь лисичек, их истории и иллюстрации.</p>
      <div class="worldLinks">
        <a href="#home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h15a1 1 0 0 1 1 1v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9h3m0-5v13m4-9h8m-8 4h8m-8 4h4"/></svg>Новости</a>
        <a href="#club"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 16L2 6l5.6 4L12 3l4.4 7 7-4-1.5 10zM5 20h14"/></svg>Foxy Club</a>
      </div>
      <a href="#characters">Все героини　→</a>`;
    const controls = document.createElement('div');
    controls.className = 'movieTools';
    const sound = document.createElement('button');
    const play = document.createElement('button');
    const icon = (button, label, path) => {
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    };
    function update() {
      icon(sound, video.muted ? 'Включить звук' : 'Выключить звук',
        'M3 9h4l5-4v14l-5-4H3z' + (video.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 9q3 3 0 6M19 6q6 6 0 12'));
      icon(play, video.paused ? 'Воспроизвести' : 'Пауза',
        video.paused ? 'M6 4l13 8-13 8z' : 'M8 5v14M16 5v14');
    }
    sound.onclick = () => { video.muted = !video.muted; };
    play.onclick = togglePlay;
    for (const event of ['play', 'pause', 'volumechange']) video.addEventListener(event, update);
    video.addEventListener('error', () => { controls.hidden = true; });
    update();
    controls.append(sound, play);
    surface.append(panel, controls);
  }

  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  function action(label, run, cls) {
    const el = make('button', cls, label);
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  }
  function linkTo(hash, title, cls) {
    const a = make('a', cls, title);
    a.href = '#' + hash;
    return a;
  }

  // The hero opens the same controls as the news grid, including chapter gates.
  // Never copy an image from a restricted card into the feature.
  const categories = {all:'Все', art:'Иллюстрации', chapter:'Манга', news:'События'};
  const newsPrefs = {category:'all', reverse:false, visible:12, featured:''};
  let boundGrid;
  const refreshNews = new MutationObserver(() => {
    if (active && boundGrid?.isConnected && location.hash === '#home') buildNews(boundGrid);
  });
  function buildNews(grid) {
    const section = grid.closest('section');
    section.querySelector('.f26-feature')?.remove();
    section.querySelector('.f26-filters')?.remove();
    section.querySelector('.f26-load')?.remove();
    const rows = [...grid.querySelectorAll(':scope > .card,:scope > .bd-feed-card')].map(card => {
      const open = card.querySelector('.cover') || card;
      const title = card.querySelector('h3')?.textContent.trim() ||
        card.getAttribute('aria-label')?.replace(/^Открыть публикацию: /,'') || '';
      const tag = card.querySelector('.tag')?.textContent || '';
      const category = card.dataset.newsKind ||
        (/манга|глав[аы]/i.test(tag+' '+title) ? 'chapter' : /арт|иллюстрац|галере/i.test(tag+' '+title) ? 'art' : 'news');
      if (card.matches('.bd-feed-card') && !card.querySelector('.f26-caption,.foxie-home-feed-placeholder')) {
        card.append(make('span','f26-caption',title));
      }
      return {card, open, title, category};
    });
    if (location.origin === 'https://miafan.ru' && rows.some(({card})=>!card.dataset.foxieHomeFeedId)) {
      // The public adapter will replace the bundled samples with real rows or a status.
      rows.forEach(({card})=>{card.hidden=true;});
      return;
    }
    if (!rows.length) return; // Server loading, empty and retry panels stay intact.
    const feature = make('div','f26-feature');
    feature.setAttribute('role','region');
    feature.setAttribute('aria-label','В центре внимания');
    const copy = make('div','f26-copy');
    const badge = make('span','f26-badge');
    const headline = make('h1');
    headline.setAttribute('aria-live','polite');
    let slide = 0;
    const slides = rows.filter(row => row.title && row.card.dataset.newsLocked !== 'true').slice(0,3);
    const dots = make('div','f26-dots');
    const steps = make('div','f26-steps');
    function show(i) {
      slide = (i + slides.length) % slides.length;
      const row = slides[slide];
      newsPrefs.featured=row.card.dataset.foxieHomeFeedId;
      headline.textContent = row.title;
      badge.textContent = categories[row.category];
      feature.querySelector('img')?.remove();
      const image = row.open.querySelector('img:not(.foxie-home-vip-teaser)');
      if (image?.src && !image.src.includes('foxie-media-placeholder')) {
        const cover = make('img');
        cover.alt = '';
        cover.addEventListener('error', () => cover.remove(), {once:true});
        cover.src = image.src;
        feature.prepend(cover);
      }
      [...dots.children].forEach((el,j) => el.setAttribute('aria-pressed',String(j===slide)));
    }
    if (slides.length) {
      copy.append(badge,headline,action('Открыть  →',()=>slides[slide].open.click(),'f26-primary'));
      feature.append(copy);
      if (slides.length>1) {
        slides.forEach((row,i)=>{
          const dot = action('',()=>show(i));
          dot.setAttribute('aria-label','Слайд '+(i+1));
          dots.append(dot);
        });
        for (const n of [-1,1]) {
          const btn = action(n===1?'›':'‹',()=>show(slide+n));
          btn.setAttribute('aria-label',n===1?'Следующий слайд':'Предыдущий слайд');
          steps.append(btn);
        }
        feature.append(dots, steps);
      }
      show(Math.max(0,slides.findIndex(row=>row.card.dataset.foxieHomeFeedId===newsPrefs.featured)));
      section.prepend(feature);
    }
    const filters = make('div','f26-filters');
    const tabs = make('div','f26-tabs');
    tabs.setAttribute('role','group');
    tabs.setAttribute('aria-label','Виды публикаций');
    const batch = 12;
    let visible = newsPrefs.visible;
    const more = action('',()=>{
      const next = filtered().slice(visible)[0];
      visible += batch;
      apply();
      next?.open.focus({preventScroll:true});
      next?.card.scrollIntoView({block:'nearest'});
    },'f26-load');
    function filtered() {
      const result = rows.filter(row=>newsPrefs.category==='all'||newsPrefs.category===row.category);
      return newsPrefs.reverse ? result.reverse() : result;
    }
    const sort = action('',()=>{newsPrefs.reverse=!newsPrefs.reverse;visible=batch;apply();},'f26-sort');
    function apply() {
      newsPrefs.visible=visible;
      const {category,reverse} = newsPrefs;
      for (const tab of tabs.children) tab.setAttribute('aria-pressed',String(tab.dataset.kind===category));
      const matches = filtered();
      const shown = new Set(matches.slice(0,visible).map(row=>row.card));
      const remaining = matches.length-shown.size;
      more.hidden = !remaining;
      more.textContent = 'Показать ещё · '+Math.min(batch,remaining);
      rows.forEach(({card},i)=>{
        card.hidden = !shown.has(card);
        card.style.order = reverse ? rows.length-i : i;
      });
      sort.textContent = reverse ? 'Сначала старые ↑' : 'Сначала новые ↓';
    }
    for (const [kind,label] of Object.entries(categories)) {
      if (kind!=='all' && !rows.some(row=>row.category===kind)) continue;
      const tab = action(label,()=>{newsPrefs.category=kind;visible=batch;apply();});
      tab.dataset.kind = kind;
      tabs.append(tab);
    }
    if (newsPrefs.category!=='all' && !rows.some(row=>row.category===newsPrefs.category)) {newsPrefs.category='all';visible=batch;}
    filters.append(tabs,sort);
    if (tabs.childElementCount<=2) tabs.hidden=true;
    grid.before(filters);
    grid.after(more);
    apply();
  }
  function bindNews(section) {
    const grid = section.querySelector('.feed-grid,.bd-feed');
    if (!grid || boundGrid===grid) return;
    refreshNews.disconnect();
    boundGrid = grid;
    buildNews(grid);
    refreshNews.observe(grid,{childList:true});
  }

  function addFeedRail() {
    const feed = app.querySelector('#lf2');
    if (!feed || feed.querySelector('.f26-rail')) return;
    const rail = make('aside','f26-rail');
    const list = make('section','f26-panel');
    list.append(make('h2','','Мои разделы'));
    for (const [key,label] of [['profile-favorites','Сохранённые публикации'],['profile-heroes','Мои героини'],['gallery','Галерея'],['home','Новости']]) {
      list.append(linkTo(key,label));
    }
    const club = linkTo('club','Foxy Club','f26-club');
    club.append(make('small','','Уровни подписки →'));
    rail.append(list,club);
    feed.append(rail);
  }

  // The existing mobile sheet owns back navigation and role-dependent Studio links.
  function mobileSheet() {
    const sheet = document.getElementById('fm2-menu');
    const items = sheet?.querySelector('.fm2-menu-items');
    if (!items || items.querySelector('.f26-shortcut')) return;
    for (const [key,label] of [['profile-reading','Читаю'],['world','Мир Мии']]) {
      const a = linkTo(key,'','f26-shortcut');
      a.dataset.fm2Dest = key;
      const icon = items.querySelector('[data-fm2-dest="profile-library"] svg')?.cloneNode(true);
      if (key==='profile-reading' && icon) a.append(icon);
      a.append(make('strong','',label));
      items.append(a);
    }
  }
  document.addEventListener('click',event=>{
    if (active && event.target.closest('.fm2-dock button')) mobileSheet();
  });

  function desktopMenu() {
    if (nav.querySelector('.f26-more')) return;
    const menu = make('dialog','f26-drawer');
    menu.id = 'f26-menu';
    menu.setAttribute('aria-label','Ещё');
    const button = action('Ещё',()=>{
      menu.showModal();
      button.setAttribute('aria-expanded','true');
    },'f26-more');
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls',menu.id);
    const close = action('×',()=>menu.close(),'f26-close');
    close.setAttribute('aria-label','Закрыть меню');
    const shortcuts = make('div','f26-shortcuts');
    for (const [key,label] of [['library','Библиотека'],['favorites','Избранное'],['reading','Читаю']]) {
      const shortcut = linkTo('profile-'+key,label);
      if (key==='reading') shortcut.addEventListener('click', event=>{
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        // On desktop the reading list is the first section of Overview.
        if (location.hash==='#profile') window.foxProfileSelect?.('overview');
        else window.foxProfileSetPane?.('overview');
      });
      shortcuts.append(shortcut);
    }
    menu.append(close, linkTo('profile','Личный кабинет','f26-user'),shortcuts,
      linkTo('club','Foxy Club','f26-club'),linkTo('characters','Героини'),
      linkTo('shop','Магазин'), linkTo('world','Мир Мии'), linkTo('profile-settings','Настройки аккаунта'));
    menu.addEventListener('click', e=>{
      if (e.target.closest('a')) menu.close();
      else if (e.target===menu && e.clientX<menu.getBoundingClientRect().left) menu.close();
    });
    menu.addEventListener('close',()=>button.setAttribute('aria-expanded','false'));
    document.getElementById(menu.id)?.remove();
    document.body.append(menu);
    nav.append(button);
  }

  // A failed remote avatar should leave the built-in profile icon available.
  function avatarFallback(event) {
    if (event.target.matches?.('.fp-head-avatar')) {
      event.target.classList.toggle('f26-unavailable',event.type==='error');
    }
  }
  brand.parentElement.addEventListener('error',avatarFallback,true);
  brand.parentElement.addEventListener('load',avatarFallback,true);

  function sections() {
    if (matchMedia('(min-width:941px)').matches) desktopMenu();
    else document.getElementById('f26-menu')?.close();
    if (location.hash==='#feed') addFeedRail();
    const gallery = app.querySelector('.ob-intro h1');
    if (gallery && gallery.textContent!=='Галерея') gallery.textContent='Галерея';
    const store = app.querySelector('.maison-top');
    if (store && !store.querySelector('.f26-cart')) {
      store.querySelector('h1').textContent='Магазин';
      store.lastElementChild.append(linkTo('cart','Корзина','f26-cart'));
    }
    const club = app.querySelector('.roy-intro h1');
    if (club && club.textContent!=='Foxy Club') club.textContent='Foxy Club';
  }

  function decorate() {
    if (!active) return;
    sections();
    const home = nav.querySelector('[href="#home"]');
    const club = nav.querySelector('[href="#club"]');
    if (home && home.textContent !== 'Новости') home.textContent = 'Новости';
    if (club && club.textContent !== 'Foxy Club') club.textContent = 'Foxy Club';
    if (onWorld) {
      brand.setAttribute('aria-current', 'page');
      home?.removeAttribute('aria-current');
    } else {
      brand.removeAttribute('aria-current');
      if (location.hash === '#home') home?.setAttribute('aria-current', 'page');
      else home?.removeAttribute('aria-current');
    }
    // The commercial profile renderer is restricted to the live origin.
    const profile = app.querySelector('.fx5-profile');
    if (profile && location.origin !== 'https://miafan.ru' && !profile.querySelector('.foxie-profile-gate')) {
      const guest = document.createElement('section');
      guest.className = 'foxie-profile-gate';
      guest.innerHTML = '<h1>Личный кабинет</h1><p>В предварительном просмотре вход доступен на основном сайте.</p><a href="https://miafan.ru/#profile" class="btn">Открыть профиль на miafan.ru</a>';
      profile.prepend(guest);
    }
    if (location.hash !== '#home') {
      refreshNews.disconnect();
      boundGrid = null;
      return;
    }
    // Keep the original feed slot and its event handlers for server refreshes.
    const news = app.querySelector('.fx44-home .feed-grid,.bd-home [data-bd-section="feed"] .bd-feed')?.closest('section');
    if (!news) return;
    news.classList.add('worldNews');
    const heading = news.querySelector('h2');
    if (heading && heading.textContent !== 'Новости') heading.textContent = 'Новости';
    const link = news.querySelector('.section-heading button');
    if (link && link.textContent !== 'Вся лента →') link.textContent = 'Вся лента →';
    if (news.previousElementSibling) news.parentElement.prepend(news);
    bindNews(news);
  }
  function sync(enabled, world) {
    active = enabled;
    onWorld = world;
    root.toggleAttribute('data-foxie-2026', active);
    if(active && (world || location.hash==='#home'))document.title=world?'Мир FOXIE':'FOXIE WORLD · Новости';
    if (!enabled) {
      brand.removeAttribute('aria-current');
      return;
    }
    decorate();
  }
  // Both desktop and mobile replace navigation and content on route changes.
  const observer = new MutationObserver(decorate);
  observer.observe(nav, {childList:true});
  observer.observe(app, {childList:true});
  window.FoxieDesign = Object.freeze({stage, sync});
})();

// A failed capability request must not leave the store, reader or gallery
// showing an endless loader. Only retry initialization, never a user action.
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const app=document.getElementById('app');
 let timer,frame=0,stalled=false;
 const notice=document.createElement('div');
 notice.className='fox-catalog-notice';notice.setAttribute('role','status');
 const message=document.createElement('span'),retry=document.createElement('button');
 retry.type='button';retry.className='btn';notice.append(message,retry);
 function required(){
  const key=location.hash.slice(1).split('-')[0];
  if(key==='manga')return window.foxieMangaCatalog?.active()?'':'manga';
  if(['shop','cart','product'].includes(key))return window.foxieShopNative?'':'shop';
  if(['feed','gallery','hero','characters','club'].includes(key)||location.hash.startsWith('#studio-art-'))
   return window.foxieStudioPublic?.active()?'':'catalog';
  return '';
 }
 function draw(){
  frame=0;
  const module=required();
  if(!module||!stalled){notice.remove();return;}
  if(notice.isConnected)return;
  message.textContent=module==='manga'?'Не удалось подключить каталог манги.':module==='shop'?'Магазин временно недоступен.':'Часть материалов не загрузилась.';
  retry.textContent='Повторить';retry.disabled=false;
  app.prepend(notice);
 }
 function queue(){if(!frame)frame=requestAnimationFrame(draw);}
 function reset(){
  clearTimeout(timer);stalled=false;notice.remove();queue();
  if(required())timer=setTimeout(()=>{stalled=true;queue();},14000);
 }
 retry.onclick=()=>{
  const module=required();
  if((module==='shop'&&window.foxieStudioPublic?.active()&&!window.foxieStudioPublic.shopSetsActive())||
     (module!=='manga'&&!window.foxieStudioPublic)){location.reload();return;}
  reset();
  if(module!=='manga')void window.foxieStudioPublic?.retry();
  if(module==='shop'||module==='manga')window.dispatchEvent(new Event('foxie:retry-catalog'));
 };
 for(const name of ['catalog','shop','manga'])addEventListener('foxie:'+name+'-unavailable',()=>{
  if(required()===name||name==='catalog'&&required()==='shop'){stalled=true;queue();}
 });
 for(const type of ['foxie:studio-public-ready','foxie:shop-native-paint','foxie:manga-public-ready'])addEventListener(type,queue);
 addEventListener('hashchange',reset);
 new MutationObserver(queue).observe(app,{childList:true});
 reset();
})();

// Allow a transient outage to recover before the normal image error UI runs.
// Restrict retries to visible-page public media, never originals or viewer URLs.
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const root='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/';
 const publicImage=/^(?:foxie-studio-art\/artworks\/[a-f0-9-]{36}\/(?:preview|teaser)|foxie-gallery-packs\/asset\/[a-f0-9-]{36}\/[a-f0-9-]{36}\/(?:cover|image)|foxie-interface\/foxie-interface\/published\/[a-f0-9]{64}\.webp)$/;
 const tried=new WeakSet();
 window.addEventListener('error',event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement)||!image.isConnected||!navigator.onLine||tried.has(image)||image.srcset)return;
  const src=image.src;
  if(!src.startsWith(root)||!publicImage.test(src.slice(root.length))||!image.closest('#app'))return;
  tried.add(image);
  event.stopImmediatePropagation();
  setTimeout(()=>{
   if(image.isConnected&&image.src===src&&!image.srcset&&!image.naturalWidth)image.src=src;
  },1000+Math.random()*800);
 },true);
})();
