'use strict';
// Notification-only worker. Never intercept or cache requests, auth, or content.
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

// For a cold launch, use the normal origin first. Only the launch document gets
// a local retry screen if the browser cannot reach the server. No data are cached.
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.mode!=='navigate'||url.origin!==self.location.origin||url.pathname!=='/'||
     url.search||event.request.method!=='GET')return;
  event.respondWith((async()=>{
    try {
      const response=await fetch(event.request);
      if(response.status < 500)return response;
    } catch {}
    return new Response(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FOXIE WORLD</title><style>body{background:#08080b;color:#fff4fb;font:16px system-ui;margin:0;padding:24px;min-height:80vh;display:grid;place-items:center}main{max-width:28rem}a{display:inline-block;background:#64354f;color:white;padding:13px 15px;border-radius:12px}</style><main><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><path fill="#fff" d="M9 10l15 10a24 24 0 0 1 16 0L55 10l-2 23c-3 15-13 18-21 23C24 51 14 48 11 33z"/></svg><h1>Не удалось открыть FOXIE</h1><p>Проверь подключение к интернету и попробуй снова.</p><a href="/">Повторить</a></main></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  })());
});

self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
