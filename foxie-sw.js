'use strict';
// FOXIE service worker: versioned app shell, public image cache, no private media.
const VERSION='perf3';
const SHELL='foxie-shell-'+VERSION;
const ASSETS='foxie-assets-'+VERSION;
const IMAGES='foxie-public-img-v1';
const KEEP=new Set([SHELL,ASSETS,IMAGES]);
const IMAGE_LIMIT=150;
const IMAGE_BYTES=40*1024*1024;

self.addEventListener('push',event=>{
  let msg;
  try{msg=event.data?.json();}catch{return;}
  if(msg?.type!=='foxie-self-test')return;
  event.waitUntil(self.registration.showNotification('FOXIE WORLD',{
    body:'Тестовое уведомление. Нажми, чтобы открыть мангу.',
    icon:'/pwa/fox-white-192.png',tag:'foxie-self-test',data:{path:'/#manga'}
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  if(event.notification.data?.path!=='/#manga')return;
  event.waitUntil((async()=>{
    const dest=new URL('/#manga',self.location.origin).href;
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=windows.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname==='/');
    if(client){
      try{const updated=await client.navigate(dest);if(updated)return updated.focus();}catch{}
    }
    await self.clients.openWindow(dest);
  })());
});

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(SHELL);
  try{
    const res=await fetch('/',{cache:'reload'});
    if(res&&res.ok)await cache.put('/',res.clone());
  }catch{}
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith('foxie-')&&!KEEP.has(name)).map(name=>caches.delete(name)));
  await self.clients.claim();
})()));

self.addEventListener('message',event=>{
  const type=event.data?.type;
  if(type==='FOXIE_CLEAR_ALL'||type==='FOXIE_PURGE_PRIVATE'){
    event.waitUntil((async()=>{
      if(type==='FOXIE_CLEAR_ALL'){
        const names=await caches.keys();
        await Promise.all(names.filter(name=>name.startsWith('foxie-')).map(name=>caches.delete(name)));
      }
      const clients=await self.clients.matchAll({includeUncontrolled:true});
      for(const client of clients)client.postMessage({type:'FOXIE_PRIVATE_PURGED'});
    })());
  }
  if(type==='FOXIE_SW_KILL'){
    event.waitUntil(self.registration.unregister());
  }
});

function privateUrl(url,req){
  if(req.headers.has('authorization'))return true;
  const path=url.pathname;
  if(path.includes('/club-preview')||path.includes('/club/membership')||path.includes('/club/artworks/'))return true;
  if(/\/asset\/[^/]+\/[^/]+\/(?:image|cover)$/.test(path))return true;
  return false;
}
function publicImage(url){
  const path=url.pathname+url.search;
  if(url.hostname==='storage.yandexcloud.net')return true;
  if(path.includes('/foxie-character-images/'))return true;
  if(/\/artworks\/[^/]+\/(?:preview|teaser)$/.test(path))return true;
  if(/\/asset\/[^/]+\/[^/]+\/(?:teaser|cover-soft)$/.test(path))return true;
  return false;
}
function appShell(url){
  if(url.origin!==self.location.origin)return false;
  return /\.(?:m?js|css|woff2|png|webp|svg)$/i.test(url.pathname)||url.pathname.startsWith('/pwa/')||url.pathname.startsWith('/fonts/')||url.pathname.startsWith('/dist/');
}
async function trimImages(cache){
  const keys=await cache.keys();
  let bytes=0;
  const sized=[];
  for(const req of keys){
    const res=await cache.match(req);
    const len=Number(res?.headers.get('content-length')||0);
    bytes+=len;
    sized.push({req,len});
  }
  while(sized.length>IMAGE_LIMIT||bytes>IMAGE_BYTES){
    const drop=sized.shift();
    if(!drop)break;
    bytes-=drop.len;
    await cache.delete(drop.req);
  }
}
function cacheableImage(res){
  if(!res)return false;
  // Preview/teaser currently answer without ACAO, so <img> fetches are opaque.
  // Those URLs are public derivatives; private routes never reach this cache.
  if(res.type==='opaque')return true;
  return res.ok&&(res.type==='basic'||res.type==='cors');
}
async function staleImage(req){
  const cache=await caches.open(IMAGES);
  const hit=await cache.match(req);
  const fresh=fetch(req).then(async res=>{
    if(cacheableImage(res)){
      await cache.put(req,res.clone());
      await trimImages(cache);
    }
    return res;
  }).catch(()=>null);
  if(hit){fresh.catch(()=>{});return hit;}
  const res=await fresh;
  return res||Response.error();
}
async function cacheFirst(req){
  const cache=await caches.open(ASSETS);
  const hit=await cache.match(req);
  if(hit)return hit;
  const res=await fetch(req);
  if(res&&res.ok)await cache.put(req,res.clone());
  return res;
}
async function networkFirst(req){
  const cache=await caches.open(SHELL);
  const cached=await cache.match(req)||await cache.match('/');
  const update=fetch(req).then(async res=>{
    if(res&&res.ok){await cache.put('/',res.clone());await cache.put(req,res.clone());}
    return res;
  }).catch(()=>null);
  // Repeat visits paint the cached shell immediately and refresh it in the background.
  if(cached){update.catch(()=>{});return cached;}
  const timer=new Promise(resolve=>setTimeout(()=>resolve(null),2500));
  const res=await Promise.race([update,timer]);
  if(res&&res.ok)return res;
  return (await cache.match('/'))||update;
}

self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const url=new URL(req.url);
  if(url.searchParams.get('foxie_sw')==='off')return;
  if(privateUrl(url,req))return;
  const navigation=req.mode==='navigate'&&(url.pathname==='/'||url.pathname==='/index.html');
  if(navigation){event.respondWith(networkFirst(req));return;}
  if(appShell(url)){event.respondWith(cacheFirst(req));return;}
  if(publicImage(url)){event.respondWith(staleImage(req));return;}
});
