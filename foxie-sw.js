'use strict';
// Existing notification behavior; static shell cache is defined below.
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

const SHELL={"/":"70d746e209949b2781fa0272fe8a4ef52c2b5c20835d6e713594252faaef7355","/foxie-account-experience5.js?v=12":"30595e18aa85f4ea25557eeeb54844787925a9719fee20371292e79a6ad0c352","/foxie-account.css?v=session3":"d35fe74a2500ea2c3ef7d66cad0c1b832a42b768fc6f1c90f7047e13e8540c78","/foxie-club-members.css?v=1":"d5fb4876c33f23c61e746c40f2873ab813cf17eb873adac35dae0e5e6c3e8bf3","/foxie-club-members.js?v=1":"7287b1e89c49b15d3a11821b1d677ed6f14a714cbbe231f1c7fdcd23a7d94b75","/foxie-gallery-studio.js?v=lock6":"c7b3e8becac782662b7ed7a07c371765e4a7d0d0ba87437da154e8911576a80c","/foxie-hero-content.js?v=experience5.5":"26eb7fd3486234320710524052616650d6b46d26d9419e7c36ca3cffd3dddbee","/foxie-interface-bootstrap.mjs?v=fox-loader3-hero3":"7fffccdc2484a1108312d81e56aa32dbb6293ca0491d87cc946159ee31ee12a3","/foxie-interface-crop.mjs":"77ced21229dd4f83e97d60e96b7a9c7e46ab9c046a4c83d23719009d67c1eb5a","/foxie-interface-editor.css?v=stage1":"23848aa9b6cdfe7e678b533b8e259ce90b453161a9bae8a2515a56b7f732fba6","/foxie-interface-editor.mjs?v=hero3":"cffa8a0b0679b594656b4370b48fe5bfcbdfbd03162bb6a50e5120e396c4d305","/foxie-interface-gallery.mjs?v=fox-loader1":"8df24dd48b6d08f7d1be16148647847817eaa79396a979f7c44b06144069692c","/foxie-interface-loading.css?v=fox1":"46d9dfd80de5bbb46bc592a8e2c6dc93aa999af8020b1e4800c5662f492e7db9","/foxie-interface-stage.mjs?v=1":"4bb949f6e5766103a01ff2d0e51a8ec02167ef2f473d198a3d3fb15220df7a25","/foxie-interface-transport.mjs":"17e7f9c39c99a899826b00664bdb0552335c4b0be98bbfccff608fe4cf0adc02","/foxie-interface-zone.mjs?v=frame2":"d3147bc8c2558510567a863108e568267ab5dfd653b017c0ef2b68d100f51266","/foxie-living-feed-experience5.js?v=3":"8c92a326272823265804437e718fee4bfd65910b50c5b68cd7c15f081c0a764d","/foxie-mobile-preview.css?v=1":"080e86859d804f83e3e5fe2a2893d916d380ff14f8ae27026d0acff88a8c428c","/foxie-mobile-preview.js?v=1":"d7b939e018047b01aa67a8b55926cefe5e38121479492b3013d5e24efd5b0f49","/foxie-public-search.js?v=2":"6546b24865e9328885325b95c471737b23e23db38403342b160bca1a2ce3ff43","/foxie-shop-load.js?v=experience5.5":"fd9757f95f4eaf97f4a55c012179ebd78d1a4cd360c922a34144576d576c96b3","/foxie-studio-art-news.js?v=content1":"eec46a1d47b290be6abc3854787578f307df7a817648f760c57b2604ad425a80","/foxie-studio-art.css?v=5":"b22cd34c98e504adc98bddb036f6742588f5267b2ba04139b09c103a1172fc24","/foxie-studio-content.js?v=content3":"ca13612b11b3334c04c88cded03d61a5837a24a05311ff696f8473ed77412e20","/foxie-studio-media.js?v=1":"add8f19ad303bdf376f908bdd1ba1b5a181e594d5a50b9077264a4bec22d5c98","/foxie-studio-news.css?v=1":"1a79ff2f2e8d3638d29bd4e43fbb251f8393a1e54a0796d44134c945b6917f3e","/foxie-studio-news.js?v=3":"de11f3e83682b11612b66acda3841863f4d5c003b9d014e531f715670f3a412b","/foxie-studio-shell.css?v=3":"548ddc6d78822bc86f7093854982dff7619ff83a14b698cff0feab2050451c29","/foxie-studio-shop.js?v=content1":"8a387304bb180043001402e1c30af06e69eeb949d680d6c3ea6c56348f5d01b5","/foxie-studio-workflows.mjs?v=2":"df28853da638ac1aefacf3f358339447890bd56f195df4412b6211a009713dc4","/foxie-studio-workspace.css?v=4":"e92ee6752c7661872b29d2ad63c9979c090b0ebb8625458a5b5d99f16cc496c2","/foxie-studio-workspace.mjs?v=2":"8b0c38bb4912eb73e679b16fc6a093bdc1126ace8a9939b2119530099ba2d1b6","/manga-bootstrap.js?v=experience5.5":"416df5d21f7c8dc86cd0681341ff8737091dca9690dd3699120ef6673345df61","/manga-catalog.css?v=manga22":"f5c80d01057921c4a7c0ecaf9c60dbe1f47283c7cde763ab8db731c5b144799d","/manga-catalog.js?v=experience5.4":"99a1eeab7501f0b612e989798cd3f949782bff8a8864460a3f1fa51ad4973a30","/manga-health.js?v=manga27":"2b2c57389655c53a5516b4bef80ea4a2545295aa42884f59321071b5fed2ef33","/manga-public.js?v=manga22":"8b25282975ae4bdc7fdac98214e481181bb37139b4185ae856e56810ca53bba0","/manga-reader.css?v=experience5.4":"3ad5c6dd027c05a429adf7b68932358bfb83aef990d3cadc86d83135153c5604","/manga-reader.js?v=experience5.5":"c9b60b689d5fc99a992d51ad4418feb34b64384e281c62e903a44d09dadda492","/manifest.webmanifest":"561443ceb3f32d0938224baf45536cca9829a9a6aff0d8c02b2db898eac327a1","/pwa/controls.js?v=3":"0827b11a6ce4d6c4772075f74e5dab74e10ff82d54dbcf1742569ff0aeabbb78","/pwa/fox-white-192.png":"800b805cb27805c98731833a9452d2ddef1cc326faf5d44122900353733a99ba","/pwa/white-fox.svg":"8714932fef3ef56e47933ea6081d5058e255628172a0410bf59c8fc7da870445","/vk-donut-pilot/panel-commercial.js?v=11":"0278ff5fde5adf03844d116979a458809100a86629b280fd119e876ddd20b8a9"};
const IMAGES=new Set(["/assets/showcase/0ad713c243bbd6eb239deadc403edf768d2fc49a2777b11aa3d3dfa68320dc2f.webp","/assets/showcase/059bad15d3c97a22b371c9bf015a32cf51056fce953ff3dd92300be67896f26c.webp","/assets/showcase/b718a147c2d2200487d154e931c04afa80b3e1817931f8291766fcc1fa2acf54.webp","/assets/showcase/091d507256ad4e8cc6bf23361ce3ead0a8f470906ec191d3ca008e878d9a28ec.webp","/assets/showcase/91f5c56207ae03f5189f4ac8f5c5dc9e0efb06ba1f1797c2b7d4422bfde6e82c.webp"]);
const CACHE="foxie-static-99d60477d3e0a9be";
const GROUP='foxie-static-';
const root=new URL('/',self.location.origin).href;
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
async function checked(url,key) {
  // Never send cookies or save personalized/redirected/error responses.
  let response=await fetch(url,{credentials:'omit',redirect:'error',cache:'default'});
  for(let turn=0;turn<2;turn++){
    if(response.ok&&response.url===url&&
       hex(await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer()))===key)return response;
    if(turn===0)response=await fetch(url,{credentials:'omit',redirect:'error',cache:'reload'});
  }
  throw Error('Static asset did not match build: '+new URL(url).pathname);
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  try{
    const pending=Object.entries(SHELL);
    // Keep an incomplete build from replacing the last working offline build.
    const groups=Array.from({length:5},async()=>{while(pending.length){
      const [asset,digest]=pending.shift(),url=new URL(asset,root).href;
      await cache.put(url,await checked(url,digest));
    }});
    const result=await Promise.allSettled(groups);
    if(result.some(x=>x.status==='rejected'))throw result.find(x=>x.status==='rejected').reason;
  }catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(GROUP)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);
  if(u.origin!==self.location.origin||request.method!=='GET'||request.headers.has('authorization')||request.headers.has('range'))return;
  const key=u.pathname+u.search;
  const nav=request.mode==='navigate';
  if(nav&&key!=='/')return; // Preserve payment callbacks, auth returns and diagnostic query URLs.
  if(!nav&&key==='/' || !Object.hasOwn(SHELL,key)&&!(request.destination==='image'&&IMAGES.has(key)))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(u.href);
    if(cached)return cached;
    if(!IMAGES.has(key))return fetch(request);
    const result=await checked(u.href,key.split('/').pop().split('.')[0]);
    try{await cache.put(u.href,result.clone());}catch{}
    return result;
  })());
});
const OFFLINE_ROOT='/functions/v1/foxie-studio-art/';
const OFFLINE_SCHEMA='public-v1';
const OFFLINE_HEADER='X-Foxie-Offline';
const OFFLINE_ID='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const OFFLINE_MEDIA=new RegExp('^(?:artworks/'+OFFLINE_ID+'/preview|manga/chapters/'+OFFLINE_ID+'/cover/'+OFFLINE_ID+'|shop/sets/'+OFFLINE_ID+'/cover/'+OFFLINE_ID+')$');
function offlineResource(url){
 const edgeRoot='/foxie-studio-art/';
 const path=url.pathname.startsWith(OFFLINE_ROOT)?url.pathname.slice(OFFLINE_ROOT.length):
  url.pathname.startsWith(edgeRoot)?url.pathname.slice(edgeRoot.length):'';
 if(!url.search&&OFFLINE_MEDIA.test(path))return {type:'image',path};
 const paging={gallery:'cursor',feed:'cursor','living-feed':'cursor','manga/catalog':'cursor','shop/sets':'after'};
 if(path==='studio-art-health'&&!url.search)return {type:'json',path};
 if(!Object.hasOwn(paging,path))return null;
 const args=[...url.searchParams];
 if(args.length>1||args.length&&(args[0][0]!==paging[path]||!/^[A-Za-z0-9_-]{1,160}$/.test(args[0][1])))return null;
 return {type:'json',path};
}
const OFFLINE_ORIGIN='https://msrbkztfdemgntujpygh.supabase.co';
const OFFLINE_CACHE='foxie-public-content-v1';
const OFFLINE_MAX_AGE=24*60*60*1000;
const OFFLINE_BYTES=600*1024;
const OFFLINE_LIMIT=40;
const pendingPublic=new Map();
let publicWrites=Promise.resolve(), publicRefreshAfter=0, galleryEpoch=0;
const artId=new RegExp('^'+OFFLINE_ID+'$');
// The public Edge omits access on free rows.
const isFreeArt=x=>typeof x?.artId==='string'&&artId.test(x.artId)&&(x.access===undefined||x.access==='free');
function offlineKey(value){
 const key=new URL('/.foxie-offline/content',self.location.origin);
 key.searchParams.set('url',value);return key.href;
}
async function removeOldGalleryPreviews(cache,was,now){
 const next=new Set(now.items.filter(isFreeArt).map(x=>x.artId));
 const stale=was.items.filter(x=>isFreeArt(x)&&!next.has(x.artId));
 if(!stale.length)return;
 galleryEpoch++;
 const work=publicWrites.catch(()=>{}).then(async()=>{
  for(const item of stale)await cache.delete(offlineKey(OFFLINE_ORIGIN+OFFLINE_ROOT+'artworks/'+item.artId+'/preview'));
 });
 publicWrites=work;await work;
}
self.addEventListener('message',event=>{
 if(event.source&&new URL(event.source.url).origin===self.location.origin&&event.data?.type==='foxie-public-reconnected')
  publicRefreshAfter=Date.now();
});
async function saveOffline(cache,key,response,imageEpoch){
 const done=publicWrites.catch(()=>{}).then(async()=>{
  if(imageEpoch!==undefined&&imageEpoch!==galleryEpoch)return;
  const keys=await cache.keys();
  if(!await cache.match(key)&&keys.length>=OFFLINE_LIMIT)
   for(const old of keys.slice(0,keys.length-OFFLINE_LIMIT+1))await cache.delete(old);
  await cache.put(key,response);
 });
 publicWrites=done;return done;
}
async function boundedPublic(res,limit) {
 if(!res.body)return null;
 const reader=res.body.getReader(), chunks=[];
 let n=0;
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;
   n+=value.byteLength;if(n>limit){void reader.cancel().catch(()=>{});return null;}chunks.push(value);
  }
  return new Blob(chunks);
 }finally{reader.releaseLock();}
}
async function refreshPublic(cache,key,url,scope,previous) {
 if(pendingPublic.has(key))return pendingPublic.get(key);
 const imageEpoch=scope.type==='image'?galleryEpoch:undefined;
 const task=(async()=>{
  let response;
  try {
   response=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000)});
  }catch{return {failure:true};}
  if(response.status>=500||response.status===429)return {failure:true,response};
  if(response.status!==200||response.url!==url||response.headers.get(OFFLINE_HEADER)!==OFFLINE_SCHEMA){
   await cache.delete(key);return {response};
  }
  const mime=response.headers.get('Content-Type')?.split(';')[0];
  if(scope.type==='json'?mime!=='application/json':!['image/webp','image/jpeg','image/png'].includes(mime)){
   await cache.delete(key);return {response};
  }
  const body=await boundedPublic(response.clone(),scope.type==='json'?220*1024:OFFLINE_BYTES).catch(()=>null);
  if(!body){await cache.delete(key);return {response};}
  let snapshot;
  if(scope.type==='json'){
   try{
    const j=snapshot=JSON.parse(await body.text());
    if(scope.path==='studio-art-health'?typeof j?.enabled!=='boolean'||j?.version!==1:!Array.isArray(j?.items))throw Error();
   }catch{await cache.delete(key);return {response};}
  }
  const stored=new Response(body,{headers:{'Content-Type':mime,'X-Foxie-Saved-At':String(Date.now()),'Cache-Control':'no-store'}});
  let changed=false;
  if(previous&&scope.type==='json'&&scope.path!=='studio-art-health'){
   const old=await previous.clone().text();
   changed=old!==(await body.text());
   if(changed&&scope.path==='gallery'){
    try{await removeOldGalleryPreviews(cache,JSON.parse(old),snapshot);}catch{}
   }
  }
  await saveOffline(cache,key,stored,imageEpoch).catch(()=>{});
  return {response,changed};
 })().finally(()=>pendingPublic.delete(key));
 pendingPublic.set(key,task);return task;
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(u.origin!==OFFLINE_ORIGIN||!u.pathname.startsWith(OFFLINE_ROOT)||req.method!=='GET'||req.mode==='navigate'||
    ['authorization','apikey','range'].some(x=>req.headers.has(x)))return;
 const scope=offlineResource(u);if(!scope)return;
 if(scope.type==='json'&&(req.credentials!=='omit'||req.destination!==''))return;
 if(scope.type==='image'&&req.destination!=='image')return;
 const key=offlineKey(u.href);
 let finish;const lifetime=new Promise(ok=>{finish=ok;});event.waitUntil(lifetime);
 event.respondWith((async()=>{
  const cache=await caches.open(OFFLINE_CACHE);
  const previous=await cache.match(key);
  const age=previous?Date.now()-Number(previous.headers.get('X-Foxie-Saved-At')):Infinity;
  const usable=age>=0&&age<OFFLINE_MAX_AGE?previous:null;
  if(previous&&!usable)await cache.delete(key);
  const fresh=scope.type==='json'?25_000:15*60_000;
  if(usable&&age<fresh&&(scope.type==='image'||Number(usable.headers.get('X-Foxie-Saved-At'))>=publicRefreshAfter)){finish();return usable;}
  const fetched=refreshPublic(cache,key,u.href,scope,usable?.clone());
  if(usable&&scope.type==='json'){
   // An already-saved list may paint immediately; only a changed list triggers another render.
   void fetched.then(async info=>{
    if(info.changed){
     const client=await self.clients.get(event.clientId);
     client?.postMessage({type:'foxie-public-cache-updated'});
    }
   }).catch(()=>{}).finally(finish);
   return usable;
  }
  const info=await fetched;
  finish();
  if(info.failure){if(usable)return usable;if(!info.response)return Response.error();}
  return info.response.clone();
 })().catch(()=>{finish();return fetch(req);}));
});

// Anonymous, published interface art; each device needs only its own crops.
const LOOK_ROOT='/functions/v1/foxie-interface/foxie-interface/';
const LOOK_URL=OFFLINE_ORIGIN+LOOK_ROOT+'manifest';
const LOOK_DIRECT='https://storage.yandexcloud.net/miafan-public-interface/foxie-interface/manifest.json';
const LOOK_PHOTOS='https://storage.yandexcloud.net/miafan-public-interface/foxie-interface/published/';
const LOOK_CACHE='foxie-public-appearance-v1';
const LOOK_MIME='image/webp';
const lookJobs=new Map(), lookInitial=new Map(), lookMediaJobs=new Map(), lookChecked=new Map(), lookCandidates=new Set();
let lookQueue=Promise.resolve();
const openedLookClients=new Map();
function firstLookForPage(clientId,device){
 if(!clientId)return false;
 const key=clientId+":"+device;if(openedLookClients.has(key))return false;
 if(openedLookClients.size>=128)openedLookClients.delete(openedLookClients.keys().next().value);
 openedLookClients.set(key,true);return true;
}
const lookManifestKey=d=>offlineKey(LOOK_URL+'?device='+d);
function lookVersioned(value){
 if(typeof value!=='string')return false;
 try{const u=new URL(value);return u.href===value&&!u.username&&!u.password&&!u.search&&!u.hash&&
  ((u.origin===OFFLINE_ORIGIN&&u.pathname.startsWith(LOOK_ROOT+'published/')&&/^[a-f0-9]{64}\.webp$/.test(u.pathname.slice((LOOK_ROOT+'published/').length)))||(value.startsWith(LOOK_PHOTOS)&&/^[a-f0-9]{64}\.webp$/.test(value.slice(LOOK_PHOTOS.length))));}catch{return false;}
}
function lookVariants(data,d){
 if(data?.schema!==1||!Array.isArray(data.slots)||data.slots.length>100)throw Error('Invalid public appearance list');
 const names=new Set();
 return [...new Set(data.slots.map(row=>{
  if(!/^[a-z][a-z0-9.]{0,80}$/.test(row?.slot??'')||names.has(row.slot)||row.status!=='published'||
   !Number.isSafeInteger(row.revision)||row.revision<1||!lookVersioned(row.variants?.mobile?.url)||!lookVersioned(row.variants?.desktop?.url))
   throw Error('Invalid public appearance slot');
  names.add(row.slot);return row.variants[d].url;
 }))];
}
async function lookMedia(cache,url){
 const old=await cache.match(offlineKey(url));if(old)return old;
 if(lookMediaJobs.has(url))return (await lookMediaJobs.get(url)).clone();
 const job=(async()=>{
  const r=await fetch(url,{credentials:'omit',mode:'cors',redirect:'error',cache:'default',signal:AbortSignal.timeout(24000)});
  if(r.status!==200||r.url!==url||r.headers.get('Content-Type')?.split(';')[0]!==LOOK_MIME)throw Error('No public appearance image');
  const bytes=await boundedPublic(r,2*1024*1024);
  if(!bytes||!bytes.size)throw Error('Invalid image size');
  const h=new Uint8Array(await bytes.slice(0,12).arrayBuffer());
  if(h.length!==12||String.fromCharCode(...h.slice(0,4))!=='RIFF'||String.fromCharCode(...h.slice(8))!=='WEBP')throw Error('Invalid WebP');
  if(typeof createImageBitmap==='function'){const decoded=await createImageBitmap(new Blob([bytes],{type:LOOK_MIME}));decoded.close();}
  if(url.startsWith(LOOK_PHOTOS)){
   const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await bytes.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
   if(url!==LOOK_PHOTOS+digest+'.webp')throw Error('Public asset integrity');
  }
  const result=new Response(bytes,{headers:{'Content-Type':LOOK_MIME}});
  await cache.put(offlineKey(url),result.clone());
  return result;
 })().finally(()=>lookMediaJobs.delete(url));
 lookMediaJobs.set(url,job);return (await job).clone();
}
function refreshLooks(cache,d,previous,firstOpen=false){
 if(lookJobs.has(d))return lookJobs.get(d);
 if(!firstOpen&&previous&&Date.now()-(lookChecked.get(d)||0)<60000)return Promise.resolve(previous);
 let first;lookInitial.set(d,new Promise(resolve=>{first=resolve;}));
 const job=lookQueue.catch(()=>{}).then(async()=>{
  async function from(url,timeout,direct){
   const r=await fetch(url,{credentials:'omit',mode:'cors',redirect:'error',cache:direct?'no-cache':'no-store',signal:AbortSignal.timeout(timeout)});
   if(r.status!==200||r.url!==url||r.headers.get('Content-Type')?.split(';')[0]!=='application/json')throw Error('Public appearance unavailable');
   const list=await boundedPublic(r,165*1024);if(!list)throw Error('Public appearance list too large');
   const data=JSON.parse(await list.text()),urls=lookVariants(data,d);
   if(direct&&data.slots.some(row=>Object.values(row.variants).some(v=>!v.url.startsWith(LOOK_PHOTOS))))throw Error('Mixed direct manifest');
   return {data,urls,payload:JSON.stringify(data)};
  }
  const {data,urls,payload}=await from(LOOK_DIRECT,2300,true).catch(()=>from(LOOK_URL,23500,false));
  const old=previous?await previous.clone().json():null;
  if(old)lookVariants(old,d);
  first(new Response(payload,{headers:{'Content-Type':'application/json'}}));
  if(old&&payload===JSON.stringify(old)){lookChecked.set(d,Date.now());return previous;}
  const wanted=new Set(data.slots.map(row=>row.slot));
  const saved=new Map((old?.slots||[]).filter(row=>wanted.has(row.slot)).map(row=>[row.slot,row]));
  const pending=data.slots.filter(row=>JSON.stringify(row)!==JSON.stringify(saved.get(row.slot)));
  const hero=pending.findIndex(row=>row.slot==='home.hero');
  if(hero>0)pending.unshift(...pending.splice(hero,1));
  let prior=old&&JSON.stringify(old),stored=previous,failed=false,writing=Promise.resolve();
  async function commit(){
   const next=JSON.stringify({schema:1,slots:data.slots.flatMap(row=>saved.has(row.slot)?[saved.get(row.slot)]:[])});
   if(prior===next)return;
   const body=new Response(next,{headers:{'Content-Type':'application/json'}});
   await cache.put(lookManifestKey(d),body.clone());
   prior=next;stored=body;
   for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'foxie-appearance-updated',device:d});
  }
  try{
   for(const u of urls)lookCandidates.add(u);
   if(old?.slots.some(row=>!wanted.has(row.slot))||!pending.length)await commit();
   // Save each banner as soon as its own file is available. One slow slot must
   // neither roll back the other slots nor keep their updates off the site.
   const movers=Array.from({length:Math.min(3,pending.length)},async()=>{while(pending.length){
    const row=pending.shift();
    try{
     await lookMedia(cache,row.variants[d].url);
     writing=writing.catch(()=>{}).then(()=>{saved.set(row.slot,row);return commit();});
     await writing;
    }catch{failed=true;}
   }});
   await Promise.all(movers);
   if(!failed)lookChecked.set(d,Date.now());
   const keep=new Set(urls);
   if(old)for(const u of lookVariants(old,d))keep.add(u);
   const other=await cache.match(lookManifestKey(d==='mobile'?'desktop':'mobile'));
   if(other)for(const u of lookVariants(await other.json(),d==='mobile'?'desktop':'mobile'))keep.add(u);
   for(const key of await cache.keys()){
    const source=new URL(key.url).searchParams.get('url');
    if(lookVersioned(source)&&!keep.has(source))await cache.delete(key).catch(()=>{});
   }
   return stored;
  }finally{for(const u of urls)lookCandidates.delete(u);}
 }).finally(()=>{first(null);lookJobs.delete(d);lookInitial.delete(d);});
 lookQueue=job; lookJobs.set(d,job);return job;
}
self.addEventListener('message',event=>{
 if(event.data?.type!=='foxie-refresh-appearance'||!event.source?.url)return;
 const url=new URL(event.source.url);
 if(url.origin===self.location.origin&&url.pathname==='/'&&url.hash==='#admin')lookChecked.clear();
});
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if((u.origin!==OFFLINE_ORIGIN&&!lookVersioned(u.href))||req.method!=='GET'||req.mode==='navigate'||
  ['authorization','apikey','range'].some(x=>req.headers.has(x)))return;
 if(lookVersioned(u.href)&&req.destination==='image'){
  event.respondWith(caches.open(LOOK_CACHE).then(async c=>await c.match(offlineKey(u.href))||(lookCandidates.has(u.href)?lookMedia(c,u.href):fetch(req))).catch(()=>fetch(req)));return;
 }
 if(u.pathname!==LOOK_ROOT+'manifest'||req.credentials!=='omit'||req.destination!==''||
  !/^\?foxie_device=(mobile|desktop)$/.test(u.search))return;
 const d=u.searchParams.get('foxie_device');
 const state=caches.open(LOOK_CACHE).then(async cache=>{
  const previous=await cache.match(lookManifestKey(d));
  const refresh=refreshLooks(cache,d,previous?.clone(),firstLookForPage(event.clientId,d)).catch(()=>null);
  return {previous,refresh,initial:lookInitial.get(d)};
 });
 event.waitUntil(state.then(async s=>{await s.refresh;}).catch(()=>{}));
 event.respondWith(state.then(async s=>s.previous||(await s.initial)?.clone()||(await s.refresh)?.clone()||Response.error()).catch(()=>Response.error()));
});

// Warm the first public screens even if the visitor never opens their routes.
const WARM_PUBLIC=['gallery','living-feed','manga/catalog','shop/sets'];
let warmPublicJob, lastPublicWarm=0;
function warmPath(row,path){
 if(path==='gallery'||path==='living-feed')return isFreeArt(row)?'artworks/'+row.artId+'/preview':null;
 if(path==='manga/catalog')return artId.test(row?.chapterId??'')&&artId.test(row?.coverId??'')
  ?'manga/chapters/'+row.chapterId+'/cover/'+row.coverId:null;
 try{
  const u=new URL(row.coverUrl,OFFLINE_ORIGIN+OFFLINE_ROOT),found=offlineResource(u);
  return u.origin===OFFLINE_ORIGIN&&!u.username&&!u.password&&!u.hash&&found?.type==='image'
   &&(!found.path.startsWith('shop/')||found.path.startsWith('shop/sets/'+row.id+'/cover/'))?found.path:null;
 }catch{return null;}
}
function warmPublicScreens(){
 if(warmPublicJob)return warmPublicJob;
 if(Date.now()-lastPublicWarm<60000)return Promise.resolve();
 lastPublicWarm=Date.now();
 warmPublicJob=(async()=>{
  const cache=await caches.open(OFFLINE_CACHE);
  const candidates=new Set();
  for(const name of WARM_PUBLIC){
   const url=OFFLINE_ORIGIN+OFFLINE_ROOT+name,key=offlineKey(url);
   let saved=await cache.match(key);
   if(Date.now()-Number(saved?.headers.get('X-Foxie-Saved-At')??0)>=25_000){
    const refresh=await refreshPublic(cache,key,url,offlineResource(new URL(url)),saved?.clone());
    if(refresh.failure)continue;
    saved=await cache.match(key);
   }
   if(!saved)continue;
   const data=await saved.json().catch(()=>null);
   for(const row of data?.items??[]){
    const path=warmPath(row,name);
    if(path)candidates.add(path);
    if(candidates.size>=16)break;
   }
   if(candidates.size>=16)break;
  }
  for(const path of candidates){
   const url=OFFLINE_ORIGIN+OFFLINE_ROOT+path,key=offlineKey(url),cached=await cache.match(key);
   if(Date.now()-Number(cached?.headers.get('X-Foxie-Saved-At')??0)<15*60_000)continue;
   await refreshPublic(cache,key,url,offlineResource(new URL(url)),cached?.clone()).catch(()=>{});
  }
 })().finally(()=>{warmPublicJob=null;});
 return warmPublicJob;
}
self.addEventListener('message',event=>{
 if(event.data?.type!=='foxie-warm-public-screens'||!event.source?.url)return;
 const url=new URL(event.source.url);
 if(url.origin!==self.location.origin||url.pathname!=='/'||url.search||url.hash==='#admin')return;
 event.waitUntil(warmPublicScreens().catch(()=>{}));
});
