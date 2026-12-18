/* FOXIE Zero v1 — shared navigation shell, no duplicated route or account state. */
(function (global) {
  'use strict';
  const WORLD = '#world';
  const PASSTHROUGH_QUERY = /^(utm_.+|ref|from|gclid|fbclid|yclid|msclkid)$/i;
  function allowShell(search) {
    const params = new URLSearchParams(search || '');
    return params.get('legacy') !== '1';
  }
  function entryQuery(search) {
    // Do not swallow authentication/payment callbacks or unknown query flows.
    const params=new URLSearchParams(search || '');
    return [...params.keys()].every(key => PASSTHROUGH_QUERY.test(key) ||
      (['collection','video'].includes(key) && params.getAll(key).length===1 && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(params.get(key))));
  }
  function isWorld({hash, search}) {
    return allowShell(search) && entryQuery(search)
      && (!hash || hash === '#' || hash === WORLD);
  }
  // Export only pure policy functions in Node so routing can be verified without a browser.
  if (typeof module === 'object' && module.exports) {
    module.exports = {isWorld, allowShell, entryQuery};
    return;
  }
  const doc = global.document;
  const root = doc.documentElement;
  const header = doc.querySelector('body > header');
  const app = doc.getElementById('app');
  const brand = header?.querySelector('a.foxie-brand-link');
  if (!header || !brand || !app) return; // Old site remains usable if markup changes.
  // Temporarily hide public News without removing posts or studio tools.
  const newsStyle = doc.createElement('style');
  newsStyle.textContent = `
    html[data-fox-zero-shell] body a:is([href="#home"],[href="#news"]):not(.foxie-brand-link),
    html[data-fox-zero-shell] footer button[onclick="go('home')"] {display:none!important}
    html[data-fox-zero-shell][data-fox-mobile2] body .fm2-dock:has(>a[href="#home"]),
    html[data-fox-zero-shell][data-fox-mobile2] #fm2-menu .fm2-menu-nav:has(>a[href="#home"]) {
      grid-template-columns:repeat(4,minmax(0,1fr))!important;
    }
  `;
  // Temporarily unavailable sections. Keep content and saved progress intact.
  newsStyle.textContent += `
    html body :is(#app [data-fox-paused],#lf2 [data-fox-paused],a[href="#manga"],a[href^="#manga-"],a[href="#kiri"],a[href^="#kiri-"],
      [data-fm2-dest="manga"],[data-fm2-dest="kiri"],[data-studio-module="manga"],
      [data-fox-content-tab="manga"],[data-fox-workspace-go="manga"],[data-fox-workspace-go="kiri"],
      [data-bd-section="manga"],[data-roy="category"][data-key="chapters"],
      [data-fh-tab="chapters"],[data-tab="chapters"],[data-v="Манга"],[data-v="Kiri"],
      [data-fui-section] option[value="manga"],.lf-post.lf-type-manga,[data-fox-paused]){display:none!important}
    html[data-fox-zero-shell][data-fox-mobile2] body .fm2-dock:has(>a[href="#manga"]),
    html[data-fox-zero-shell][data-fox-mobile2] #fm2-menu .fm2-menu-nav:has(>a[href="#manga"]){
      grid-template-columns:repeat(3,minmax(0,1fr))!important;--dock-count:3;
    }
    html[data-fox-zero-shell][data-fox-mobile2] body .fm2-dock:has(>button:is(.fm2-current,[aria-expanded=true])){--tab-x:200%}
  `;
  doc.head.append(newsStyle);
  const controls='a,button,option,[role="tab"]';
  function checkControl(el){
    const paused=/^(?:манга|манга · главы|kiri|кири)$/i.test((el.textContent||'').trim());
    if(paused&&el.textContent.trim()==='Манга · главы'&&el.tagName==='OPTION'&&el.selected&&el.parentElement?.options){
      const other=Array.from(el.parentElement.options).find(o=>o!==el&&!o.disabled&&!o.hidden&&!o.hasAttribute('data-fox-paused'));
      if(other){other.selected=true;el.parentElement.dispatchEvent(new Event('change',{bubbles:true}));}
    }
    if(paused!==el.hasAttribute('data-fox-paused'))el.toggleAttribute('data-fox-paused',paused);
  }
  function checkSection(node){
    if(node.nodeType!==1)return;
    if(node.matches(controls))checkControl(node);
    node.querySelectorAll(controls).forEach(checkControl);
  }
  checkSection(doc.body);
  new MutationObserver(records=>{
    for(const record of records){
      const parent=record.target.closest?.(controls);
      if(parent)checkControl(parent);
      record.addedNodes.forEach(checkSection);
    }
  }).observe(doc.body,{childList:true,subtree:true});
  function skipPaused(){
    if(/^#(?:manga|kiri)(?:$|[-/?])/i.test(location.hash)&&entryQuery(location.search)){
      location.replace(location.pathname+location.search+WORLD);
    }
  }
  global.addEventListener('hashchange',skipPaused,true);
  global.addEventListener('pageshow',skipPaused);
  skipPaused();
  function skipNews() {
    if (allowShell(location.search) && entryQuery(location.search) &&
        ['#news','#home'].includes(location.hash)) {
      location.replace(location.pathname + location.search + WORLD);
    }
  }
  global.addEventListener('hashchange', skipNews, true);
  global.addEventListener('pageshow', skipNews);
  skipNews();
  const originalMovie = new URL('./assets/mia-world.mp4', doc.currentScript.src).href;
  const originalPoster = new URL('./assets/mia-world.webp', doc.currentScript.src).href;
  const mediaBase='https://msrbkztfdemgntujpygh.supabase.co/storage/v1/object/public/foxie-zero-public/';
  let source=originalMovie,poster=originalPoster,mediaTicket=0,posterTicket=0;
  function setMovie(file){
    if(file!==null&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.mp4$/.test(file))return;
    ++mediaTicket;
    const url=file?mediaBase+file:originalMovie;
    if(url===source)return;
    source=url;
    if(video){video.pause();video.removeAttribute('src');video.load();if(!surface.hidden)play();}
    global.dispatchEvent(new Event('foxie:zero-media'));
  }
  async function loadMovie(){
    if(!isWorld(location)&&location.hash!=='#admin')return;
    const id=++mediaTicket;
    try{
      const r=await fetch(mediaBase+'current.json?v='+Math.floor(Date.now()/30000),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!r.ok)return;
      const data=await r.json();if(id===mediaTicket)setMovie(data.file);
    }catch{/* The bundled video stays available offline. */}
  }
  global.FoxieZeroMedia=Object.freeze({current:()=>source,apply:setMovie});
  global.addEventListener('foxie:zero-cover',event=>{
    const url=event.detail||originalPoster,ticket=++posterTicket;
    if(url===poster)return;
    const img=new Image();
    img.onload=()=>{if(ticket===posterTicket){poster=url;if(video)video.poster=poster;}};
    img.src=url;
  });
  const originalBrandHref = brand.getAttribute('href');
  const originalBrandLabel = brand.getAttribute('aria-label');
  const reduce = global.matchMedia('(prefers-reduced-motion: reduce)');
  let pausedByChoice = false;
  let surface, video, scheduled = 0, playingByChoice = false, posterReady = false;
  const dockIcons = new WeakMap();
  const labels = new WeakMap();

  // Existing real FM2 menu/dock remain the only instances of each.
  const mobilePaths = [
    'M5 4h15a1 1 0 0 1 1 1v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9h3m0-5v13m4-9h8m-8 4h8m-8 4h4',
    'M3 5q0-2 2-2h14q2 0 2 2v5q0 2-2 2H5q-2 0-2-2zM3 16h18M3 20h13',
    'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
    'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
    'M3 6h18M3 12h18M3 18h18',
  ];
  function mobileArt(enabled) {
    const dock = doc.querySelector('.fm2-dock');
    if (!dock) return;
    dock.querySelectorAll('a,button').forEach((item, index) => {
      const icon = item.querySelector('svg');
      if (!icon || !mobilePaths[index]) return;
      if (enabled && !dockIcons.has(icon)) {
        dockIcons.set(icon,icon.innerHTML);
        icon.innerHTML = '<path d="' + mobilePaths[index] + '"/>';
      } else if (!enabled && dockIcons.has(icon)) {
        icon.innerHTML = dockIcons.get(icon);
        dockIcons.delete(icon);
      }
    });
  }
  const newsPath = '<path d="' + mobilePaths[0] + '"/>';
  function changeHomeLinks(enabled) {
    const links = doc.querySelectorAll('.fm2-dock a[href="#home"],#fm2-menu .fm2-menu-nav a[href="#home"]');
    for (const link of links) {
      const label = link.querySelector('span');
      const svg = link.querySelector('svg');
      if (enabled) {
        if (label && !labels.has(label)) labels.set(label, label.textContent);
        if (label && label.textContent !== 'Новости') label.textContent = 'Новости';
        if (svg && !dockIcons.has(svg)) {dockIcons.set(svg, svg.innerHTML);svg.innerHTML = newsPath}
      } else {
        if (label && labels.has(label)) {label.textContent = labels.get(label);labels.delete(label)}
        if (svg && dockIcons.has(svg)) {svg.innerHTML = dockIcons.get(svg);dockIcons.delete(svg)}
      }
    }
  }
  function installBrand() {
    if (brand.querySelector('.fox-zero-brand')) return;
    const mark = doc.createElement('span');
    mark.className = 'fox-zero-brand';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = 'FOXIE';
    brand.append(mark);
  }
  function mountVideo() {
    if (surface) return;
    surface = doc.createElement('section');
    surface.id = 'foxie-zero-world';
    surface.setAttribute('aria-label','Мир FOXIE');
    surface.hidden = true;
    video = doc.createElement('video');
    video.className = 'fox-zero-video';
    video.addEventListener('error',()=>{if(source!==originalMovie&&video.src===source)setMovie(null);});
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    // Do not load MP4 or poster while reading a direct content link.
    video.preload = 'none';
    video.setAttribute('playsinline','');
    video.setAttribute('webkit-playsinline','');
    video.setAttribute('aria-hidden','true');
    surface.append(video);
    if (global.FoxieDesign) {
      global.FoxieDesign.stage(surface, video, () => {
        pausedByChoice = !video.paused;
        playingByChoice = !pausedByChoice;
        if (pausedByChoice) video.pause();
        else play();
      });
    } else surface.addEventListener('pointerdown', () => {
      if (!surface.hidden) {
        playingByChoice = true;
        play();
      }
    });
    // Independent sibling: normal render() may replace #app freely.
    header.insertAdjacentElement('afterend',surface);
  }
  function play() {
    if (pausedByChoice || !video || surface.hidden || doc.hidden || (reduce.matches && !playingByChoice)) return;
    if (!video.getAttribute('src')) video.src = source;
    video.play().catch(() => { /* Keep poster visible; one user tap retries playback. */ });
  }
  function announcePoster() {
    if(posterReady)return;
    posterReady=true;
    global.dispatchEvent(new Event('foxie:zero-ready'));
  }
  function measure() {
    if (surface && !surface.hidden) root.style.setProperty('--fox-zero-top',Math.round(header.getBoundingClientRect().height)+'px');
  }
  function sync() {
    scheduled = 0;
    const enabled = allowShell(location.search) && entryQuery(location.search);
    const world = isWorld({hash:location.hash,search:location.search});
    root.toggleAttribute('data-fox-zero-shell', enabled);
    if (enabled) {
      installBrand();
      if (brand.getAttribute('href') !== WORLD) brand.setAttribute('href',WORLD);
      brand.setAttribute('aria-label','FOXIE — Мир Мии');
    } else {
      if (originalBrandHref !== null) brand.setAttribute('href',originalBrandHref);else brand.removeAttribute('href');
      if (originalBrandLabel !== null) brand.setAttribute('aria-label',originalBrandLabel);else brand.removeAttribute('aria-label');
    }
    mobileArt(enabled);
    changeHomeLinks(enabled);
    const page = location.hash.slice(1).split('-')[0];
    if (enabled && root.hasAttribute('data-fox-mobile2') && ['home','feed','gallery','club','characters','manga'].includes(page)) {
      root.setAttribute('data-fox-wall',page);
    } else root.removeAttribute('data-fox-wall');
    global.FoxieDesign?.sync(enabled, world);
    if (world) {
      // Do not suppress the existing page until the new independent surface exists.
      try {
        mountVideo();
        if (!video || !surface.isConnected) throw new Error('Zero surface unavailable');
        surface.hidden = false;
        root.setAttribute('data-fox-zero-world','');
        if (!video.getAttribute('poster')) {
          video.poster = poster;
          const image = new Image();
          image.onload = image.onerror = announcePoster;
          image.src = poster;
          if(image.complete)announcePoster();
        }
        measure();
        play();
      } catch(error) {
        root.removeAttribute('data-fox-zero-world');
        if(surface)surface.hidden=true;
        video?.pause();
        console.warn('FOXIE Zero: using original home',error);
      }
    } else {
      root.removeAttribute('data-fox-zero-world');
      if (surface) {
        surface.hidden = true;
        video.pause();
        playingByChoice = false;
        pausedByChoice = false;
        video.muted = true;
      }
    }
  }
  function schedule() {
    if (!scheduled) scheduled = global.requestAnimationFrame(sync);
  }
  // The actual FM2 shell mounts/unmounts on viewport changes and owns route state.
  new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-fox-mobile2','data-fox-pc-preview']});
  new MutationObserver(schedule).observe(doc.body,{childList:true});
  if (typeof ResizeObserver === 'function') new ResizeObserver(measure).observe(header);
  for (const event of ['hashchange','pageshow','popstate','resize','orientationchange']) global.addEventListener(event,schedule);
  doc.addEventListener('visibilitychange',() => {if (doc.hidden) video?.pause();else play()});
  reduce.addEventListener?.('change',() => {if (reduce.matches&&!playingByChoice) video?.pause();else play()});
  // When the real menu is opened, update its quick links after its synchronous render.
  doc.addEventListener('click',e=>{if(e.target.closest('.fm2-dock button'))schedule()});
  global.addEventListener('hashchange',loadMovie);
  global.addEventListener('focus',loadMovie);
  loadMovie();
  sync();
  global.FoxieZeroWorld = Object.freeze({refresh:schedule,isCurrent:()=>isWorld(location),show:()=>{location.hash=WORLD},isVisible:()=>!!surface&&!surface.hidden});
})(typeof window !== 'undefined' ? window : globalThis);
