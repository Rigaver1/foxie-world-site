'use strict';
// Keep the installed app and its notification handler, without offline caching.
self.addEventListener('push',event=>{
  let msg;
  try { msg=event.data?.json(); } catch { return; }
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
    const client=windows.find(c=>new URL(c.url).origin===self.location.origin && new URL(c.url).pathname==='/');
    if(client){
      try{const updated=await client.navigate(dest);if(updated)return updated.focus();}catch{}
    }
    await self.clients.openWindow(dest);
  })());
});


// Activate without waiting for older FOXIE tabs. Clean up only the retired
// FOXIE Cache Storage keys; never touch account/session or other site data.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  try{
    const old=(await caches.keys()).filter(name=>
      /^foxie-static-[0-9a-f]{16}$/.test(name)||
      name==='foxie-public-content-v1'||name==='foxie-public-appearance-v1');
    await Promise.allSettled(old.map(name=>caches.delete(name)));
  }finally{await self.clients.claim();}
})()));

// Use a fresh cache key per document, shared by its preloads and lazy modules.
// Keep the browser's visible route, session and game storage untouched.
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.cache==='only-if-cached'||req.headers.has('range'))return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith('/games/'))return;
  const navigation=req.mode==='navigate' && (url.pathname==='/'||url.pathname==='/index.html');
  const code=(req.destination==='script'||req.destination==='style') && /\.(?:m?js|css)$/i.test(url.pathname);
  if(!navigation&&!code)return;
  // Do not change signed URLs, API calls or files requested by the game.
  if(code && req.referrer.startsWith(self.location.origin+'/games/'))return;
  const key=(navigation?event.resultingClientId:event.clientId)||crypto.randomUUID();
  url.searchParams.set('__foxie_page',key);
  const headers=new Headers(req.headers);
  headers.delete('If-None-Match');
  headers.delete('If-Modified-Since');
  event.respondWith(fetch(url.href,{
    method:'GET',mode:'same-origin',credentials:req.credentials,
    headers,integrity:req.integrity,cache:'no-store',
    referrerPolicy:req.referrerPolicy,redirect:'error'
  }));
});
