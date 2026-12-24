const base=self.registration.scope, shell='mia-shell-100'
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const r=await fetch(base,{cache:'no-store'})
 if(!r.ok||!(await r.clone().text()).includes('id="mia100"'))throw Error('Missing launcher')
 await (await caches.open(shell)).put(base,r)
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.mode==='navigate'&&u.origin+u.pathname===base)e.respondWith((async()=>{
 const c=await caches.open(shell)
 try{
 const r=await fetch(e.request,{cache:'no-store'})
 if(r.ok&&(await r.clone().text()).includes('id="mia100"')){await c.put(base,r.clone());return r}
 }catch{}
 return await c.match(base)||Response.error()
 })())
})
