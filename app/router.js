// Classic scripts share the existing account, media viewer and navigation globals.
// Load one copy per session. A pending navigation can never repaint a newer route.
(() => {
  'use strict';
  const pages = {
  "shop": [
    "./app/pages/shop.js?v=noir21club7",
    "./app/styles/shop.css?v=routes1"
  ],
  "manga": [
    "./app/pages/manga.js?v=routes1",
    "./app/styles/manga.css?v=routes1"
  ],
  "characters": [
    "./app/pages/characters.js?v=noir21c",
    "./app/pages/noir-heroines.js?v=authors1",
    "./app/styles/characters.css?v=routes1"
  ],
  "search": [
    "./app/pages/search.js?v=noir21e"
  ],
  "info": [
    "./app/pages/info.js?v=noir21e"
  ],
  "profile": [
    "./app/pages/profile.js?v=noir21e",
    "./app/styles/profile.css?v=routes1"
  ],
  "studio": [
    "./app/pages/studio.js?v=noir21single",
    "./foxie-club-members.js?v=owners1",
    "./foxie-studio-news.js?v=sion1",
    "./foxie-mobile-preview.js?v=1",
    "./foxie-studio-media.js?v=1",
    "./foxie-studio-shop.js?v=preview-back1",
    "./foxie-studio-content.js?v=studio43",
    "./foxie-mobile-preview.css?v=1",
    "./foxie-interface-editor.css?v=stage1",
    "./foxie-club-members.css?v=owners1",
    "./foxie-studio-news.css?v=1",
    "./foxie-studio-shell.css?v=3",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "gallery": [
    "./app/pages/gallery.js?v=perf7",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "club": [
    "./app/pages/club.js?v=noir21club7",
    "./app/styles/club.css?v=routes1",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "feed": [
    "./app/pages/feed.js?v=perf3",
    "./app/pages/feed-midnight.js?v=perf3",
    "./foxie-living-feed-experience5.js?v=perf5",
    "./app/styles/feed.css?v=perf5",
    "./app/styles/timeline.css?v=stableFeed3",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "manage": [
    "./foxie-gallery-manage.js?v=sion1"
  ]
};
  const packFiles=pages.gallery.filter(url=>url.startsWith('./foxie-gallery-packs.'));
  pages.galleryIndex=pages.gallery.filter(url=>!packFiles.includes(url));
  let packJob;
  function showPacks(){
    if(packJob)return;
    const run=()=>Promise.all(packFiles.map(load));
    packJob=run().catch(error=>{
      if(route()!=='gallery'){packJob=null;return;}
      console.warn(error);
      const note=document.createElement('div'),button=document.createElement('button');
      note.className='wrap';note.role='status';
      note.textContent='Подборки не загрузились. ';
      button.className='btn';button.textContent='Загрузить подборки';
      button.onclick=()=>{
        button.disabled=true;
        run().then(()=>{note.remove();if(route()==='gallery')view(false);},()=>{button.disabled=false;});
      };
      note.append(button);app.before(note);
      addEventListener('hashchange',()=>{note.remove();packJob=null;},{once:true});
    });
  }
  const pending = new Map(), ready = new Set();
  const app = document.getElementById('app');
  const original = render;
  let revision = 0;

  function assets(key) {
    if(key==='gallery'&&!new URLSearchParams(location.search).has('collection'))
      return window.foxieAccount?.isAdmin()?['galleryIndex','manage']:['galleryIndex'];
    if (key === 'admin') return ['studio'];
    if (key === 'feed' || key.startsWith('post-')) {
      try { if (sessionStorage.getItem('foxie.viewer.return.v1') || sessionStorage.getItem('foxie.mia.return.v1')) return ['gallery','feed']; } catch {}
      return ['feed'];
    }
    if (/^(gallery|art-|studio-art-|collection-|video-)/.test(key)) return ['gallery'];
    if (/^(characters|hero-)/.test(key)) return ['gallery','feed','characters'];
    if (/^(shop|cart|product-|fox-order)/.test(key)) return ['shop'];
    if (/^(chapter-|series-|manga|kiri)/.test(key)) return ['manga'];
    if (/^club(?:-|$)/.test(key)) return ['gallery','club'];
    if (/^profile(?:-|$)/.test(key)) return ['profile'];
    if (key.startsWith('info-')) return ['info'];
    if (key === 'search') return ['search'];
    return [];
  }
  function load(url) {
    if (pending.has(url)) return pending.get(url);
    const task = new Promise((resolve,reject) => {
      const css = url.includes('.css');
      const slot=css&&document.querySelector('meta[data-page-css="'+url+'"]');
      function attempt(src,retry){
        const el=document.createElement(css?'link':'script');
        if(css){el.rel='stylesheet';el.href=src;}
        else{el.async=false;el.src=src;}
        el.onload=()=>{
          // A script can load successfully but throw before exporting its API.
          if((url.startsWith('./app/pages/gallery.js?') && typeof window.fm2Gallery?.render!=='function') ||
             (url.startsWith('./foxie-gallery-packs.js?') && !window.foxieGalleryPacks)){
            el.onerror();
            return;
          }
          resolve();
        };
        el.onerror=()=>{
          el.remove();
          if(retry){attempt(url+(url.includes('?')?'&':'?')+'retry='+Date.now(),false);return;}
          pending.delete(url);
          reject(Error('Failed to load '+url));
        };
        if(slot)slot.after(el);else document.head.append(el);
      }
      attempt(url,true);
    });
    pending.set(url,task);
    return task;
  }
  let workspaceTask;
  function ensureWorkspace(){
    if(!workspaceTask){
      workspaceTask=Promise.all([
        load('./foxie-studio-workspace.css?v=desk22'),
        import('./foxie-studio-workspace.mjs?v=single23')
          .catch(()=>import('./foxie-studio-workspace.mjs?retry='+Date.now()))
      ]).then(([,workspace])=>workspace.mountStudioWorkspace())
        .catch(error=>{workspaceTask=null;throw error;});
    }
    return workspaceTask;
  }
  async function ensure(name) {
    const files=pages[name].map(load);
    if(name==='studio'&&location.origin==='https://miafan.ru')files.push(ensureWorkspace());
    await Promise.all(files);
    ready.add(name);
  }
  let routeError;
  function failure(error,retry) {
    routeError?.remove();
    console.error(error);
    const alert=document.createElement('div'), button=document.createElement('button');
    alert.className='wrap subpage'; alert.role='alert';
    alert.textContent='Не удалось загрузить раздел. ';
    button.className='btn'; button.textContent='Повторить';
    button.onclick=()=>{alert.remove();retry();};
    routeError=alert;alert.append(button); app.prepend(alert);
  }
  function view(...args) {
    routeError?.remove();routeError=null;
    const id=++revision, key=route(), needed=assets(key);
    if (needed.every(name=>ready.has(name))) {
      app.removeAttribute('aria-busy');
      const result=original.apply(this,args);
      if(needed.includes('galleryIndex'))showPacks();
      return result;
    }
    app.setAttribute('aria-busy','true');
    const current=()=>id===revision && key===route();
    Promise.all(needed.map(ensure)).then(()=>{
      if(current()) view(...args);
    },error=>{
      if(!current())return;
      app.removeAttribute('aria-busy');
      failure(error,()=>view(...args));
    });
  }
  // Cross-page buttons can open a viewer without navigating first.
  function bridge(name,api,methods) {
    const shell={active:()=>matchMedia('(max-width:940px)').matches};
    for(const method of methods) shell[method]=(...args)=>{
      const hash=location.hash;
      ensure(name).then(()=>{
        if(hash===location.hash && window[api]!==shell)window[api][method](...args);
      },error=>failure(error,()=>shell[method](...args)));
      return true;
    };
    window[api]=shell;
  }
  bridge('shop','fm5Commerce',['checkout','openCategory']);
  bridge('manga','fm4Reader',['start']);
  bridge('profile','fm6Profile',['focusEdit']);
  window.fm6Profile.isRoute=key=>/^profile(?:-|$)/.test(key);
  bridge('gallery','fm2Gallery',['view','browse','openHero','openClubWorks']);
  bridge('feed','foxieLivingFeed',['subscriptions','hero']);
  window.foxieLivingFeed.serverRefresh=()=>{};

  render=view;
  function warm(){
    for(const name of assets(route()))ensure(name).catch(()=>{});
  }
  function lazySection(){
    const key=route();
    if(/^(shop|cart|product-|fox-order)/.test(key)&&!document.querySelector('script[data-fox-shop-load]')){
      const s=document.createElement('script');s.defer=true;s.dataset.foxShopLoad='1';s.src='./foxie-shop-load.js?v=noir21d';document.head.append(s);
    }
    if(/^(gallery|admin|art-|studio-art-)/.test(key)&&!document.querySelector('script[data-fox-interface]')){
      const s=document.createElement('script');s.type='module';s.dataset.foxInterface='1';s.src='./foxie-interface-bootstrap.mjs?v=single23';document.head.append(s);
    }
  }
  addEventListener('hashchange',()=>{lazySection();warm();},true);
  lazySection();
  addEventListener('foxie:studio-session-change',()=>{if(['admin','gallery'].includes(route()))view(false);});
  warm();
})();