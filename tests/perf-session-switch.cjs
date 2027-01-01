// Local only. One browser context, service worker on: guest -> VIP -> logout,
// then Cache Storage / IndexedDB must not hold private media.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://miafan.ru';
const root=path.resolve(__dirname,'..');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const previewFile=path.join(root,'assets/showcase',fs.readdirSync(path.join(root,'assets/showcase')).find(x=>x.endsWith('.webp')));
const clearFile=path.join(root,'assets/heroines/ayame.webp');
const clearBytes=fs.readFileSync(clearFile);
const clearHash=crypto.createHash('sha256').update(clearBytes).digest('hex');
const arts=[
 {artId:id(101),feedId:id(1),width:500,height:640,title:'Свободный арт',publishedAt:'2026-04-24T12:00:00Z',heroIds:['MIA']},
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Basic арт',publishedAt:'2026-04-23T12:00:00Z',access:'club',clubTier:1,heroIds:['MIA']},
 {artId:id(103),feedId:id(3),width:500,height:640,title:'Premium арт',publishedAt:'2026-04-22T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']},
 {artId:id(104),feedId:id(4),width:500,height:640,title:'VIP арт',publishedAt:'2026-04-21T12:00:00Z',access:'club',clubTier:3,heroIds:['EMI']}
];
const lockedArt=arts[1];
const pack={
 id:id(40),title:'Закрытая коллекция',description:'',count:2,videoCount:0,allows:false,hasClub:true,hasFree:false,
 publishedAt:'2026-04-25T00:00:00Z',heroes:['MIA'],tier:3,likes:1,
 covers:{gallery:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50},default:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50},feed:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50}}
};
const privateUrl=/\/club-preview(?:\?|$)|\/club\/artworks\/|\/foxie-gallery-packs\/asset\/[^/]+\/[^/]+\/(?:image|cover)(?:\?|$)/;

function mockApi(context,state){
 return context.route(url=>{
  try{return new URL(url).hostname.endsWith('supabase.co');}catch{return false;}
 },route=>{
  const req=route.request();
  const u=new URL(req.url()), s=u.pathname;
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  const json=data=>route.fulfill({headers,json:data});
  if(req.method()==='OPTIONS')return route.fulfill({headers,status:204,body:''});
  const auth=req.headers().authorization||'';
  const signed=state.session&&auth.includes('test-only');
  const tier=signed?state.tier:0;
  if(s.includes('/auth/v1/token'))return json({access_token:'test-only',refresh_token:'test-refresh',expires_in:3600,token_type:'bearer'});
  if(s.includes('/auth/v1/logout'))return route.fulfill({headers,status:204,body:''});
  if(s.endsWith('/foxie_studio_admins'))return json([]);
  if(s.endsWith('/club/membership'))return json({tier:signed?state.tier:0,expiresAt:state.expiresAt});
  if(s.includes('/club-preview')||s.includes('/club/artworks/')){
   const art=arts.find(x=>s.includes(x.artId));
   const need=art?.clubTier||1;
   if(!signed||tier<need)return route.fulfill({headers,status:403,json:{code:'access'}});
   return route.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.includes('/foxie-studio-art/living-feed')||s.includes('/foxie-studio-art/gallery'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&(s.endsWith('/preview')||s.endsWith('/teaser'))){
   const art=arts.find(x=>s.includes(x.artId));
   if(s.endsWith('/preview')&&art?.access==='club')return route.fulfill({headers,status:404,json:{error:'missing'}});
   return route.fulfill({headers,path:previewFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s))return json(arts.find(x=>s.endsWith(x.artId))||arts[0]);
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[pack]});
  if(s.includes('/foxie-gallery-packs/detail/'))return json({...pack,comments:[],liked:false,entries:[
   {allowed:tier>=3,id:id(201),tier:3,title:'VIP кадр',shot:tier>=3?'asset/'+pack.id+'/'+id(201)+'/image':'asset/'+pack.id+'/'+id(201)+'/teaser'},
   {allowed:tier>=3,id:id(202),tier:3,title:'VIP кадр 2',shot:tier>=3?'asset/'+pack.id+'/'+id(202)+'/image':'asset/'+pack.id+'/'+id(202)+'/teaser'}
  ]});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image')){
   if(!signed||tier<3)return route.fulfill({headers,status:403,json:{error:'access'}});
   return route.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/cover')){
   if(!signed||tier<3)return route.fulfill({headers,status:403,json:{error:'access'}});
   return route.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-gallery-packs/asset/'))return route.fulfill({headers,path:previewFile,contentType:'image/webp'});
  if(s.endsWith('/foxie-video-public/list')||s.endsWith('/foxie-characters'))return json({items:[]});
  if(s.includes('/foxie-feed-engagement/summary'))return json({items:arts.map(a=>({postId:a.feedId,likes:0,studioStart:0,comments:0,liked:false}))});
  return route.fulfill({headers,status:404,body:''});
 });
}

async function waitSw(page){
 await page.waitForFunction(()=>!!navigator.serviceWorker?.controller&&/foxie-sw\.js/.test(navigator.serviceWorker.controller.scriptURL),null,{timeout:20000});
}

async function waitFeedArt(page,artId){
 await page.waitForFunction(id=>{
  const card=document.querySelector('#lf2 [data-studio-art-id="'+id+'"]');
  const link=card?.querySelector('a.lf-image, a.lf-locked-link');
  return !!(card&&link);
 },artId,{timeout:25000});
}

async function feedState(page,artId){
 return page.evaluate(id=>{
  const card=document.querySelector('#lf2 [data-studio-art-id="'+id+'"]');
  const link=card?.querySelector('a.lf-image, a.lf-locked-link');
  const teaser=card?.querySelector('img.lf-locked-preview');
  const clear=card?.querySelector('img.foxie-club-image');
  const shown=clear||teaser||card?.querySelector('img');
  const filter=shown?getComputedStyle(shown).filter:'';
  return {
   present:!!card,
   lockedLink:!!card?.querySelector('a.lf-locked-link'),
   access:link?.getAttribute('data-foxie-club-access')||'',
   clear:!!link?.hasAttribute('data-foxie-club-clear'),
   clearSrc:clear?.currentSrc||clear?.src||'',
   teaserSrc:teaser?.currentSrc||teaser?.src||'',
   blur:/blur\(/.test(filter)&&!/blur\(0/.test(filter),
   filter
  };
 },artId);
}

async function viewerState(page){
 return page.evaluate(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  const filter=art?getComputedStyle(art).filter:'';
  const bg=art?getComputedStyle(art).backgroundImage:'';
  const thumbs=[...(v?.querySelectorAll('#v-ps .p')||[])].map(p=>{
   const node=p.querySelector('.pg')||p;
   const style=getComputedStyle(node);
   return {
    id:p.getAttribute('data-p')||'',
    locked:p.classList.contains('lk'),
    ready:p.dataset.ready==='1',
    blur:/blur\(/.test(style.filter)&&!/blur\(0/.test(style.filter),
    bg:style.backgroundImage+(p.style.backgroundImage||'')+(p.querySelector('.pg')?.style.backgroundImage||'')
   };
  });
  const sharpBits=[...document.querySelectorAll('img, .art, #v-ps .p, #v-ps .pg, #v-strip i, #v-strip .fr')].flatMap(node=>{
   const cs=getComputedStyle(node);
   return [node.currentSrc||node.src||'', cs.backgroundImage, node.getAttribute?.('src')||''];
  }).join('\n');
  return {
   open:!!v,
   locked:!!v?.classList.contains('frame-locked')||!!v?.classList.contains('lkd'),
   blur:/blur\(/.test(filter)&&!/blur\(0/.test(filter),
   filter, bg,
   title:v?.querySelector('#v-ttl h2')?.textContent||'',
   thumbs,
   sharpBits
  };
 });
}

async function openArt(page,artId){
 await waitFeedArt(page,artId);
 await page.evaluate(id=>{
  const a=document.querySelector('#lf2 [data-studio-art-id="'+id+'"] a.lf-image, #lf2 [data-studio-art-id="'+id+'"] a.lf-locked-link');
  a?.scrollIntoView({block:'center'});
  a?.click();
 },artId);
 await page.waitForFunction(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  return !!(v&&art&&getComputedStyle(art).backgroundImage&&getComputedStyle(art).backgroundImage!=='none');
 },null,{timeout:20000});
}

async function closeViewer(page){
 await page.evaluate(()=>{
  const dlg=document.querySelector('#foxie-account-dlg');
  if(dlg?.open)dlg.close();
  if(document.querySelector('.viewer.on'))window.MiaViewer?.close?.();
 });
 await page.waitForFunction(()=>!document.querySelector('.viewer.on'),null,{timeout:8000});
}

async function goFeed(page){
 await closeViewer(page);
 if(!/#feed(?:$|[/?])/.test(await page.evaluate(()=>location.hash))){
  await page.evaluate(()=>{location.hash='#feed';});
 }
 await page.waitForFunction(()=>location.hash.startsWith('#feed'),null,{timeout:8000});
 await waitFeedArt(page,lockedArt.artId);
}

async function loginVip(page,state){
 state.session=true;
 state.tier=3;
 await page.evaluate(()=>{window.__foxieStay=1;});
 const opened=await page.evaluate(()=>!!document.querySelector('.viewer.on #v-buy')&&!document.querySelector('#v-lock')?.hidden);
 if(opened)await page.locator('.viewer.on #v-buy').click();
 else await page.evaluate(()=>window.foxieAccount.openLogin());
 await page.waitForFunction(()=>document.querySelector('#foxie-account-dlg')?.open&&document.querySelector('#foxie-account-login'),null,{timeout:10000});
 await page.fill('#foxie-account-login [name="email"]','vip@example.test');
 await page.fill('#foxie-account-login [name="password"]','session-switch');
 await page.locator('#foxie-account-login button[type="submit"]').click();
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn?.()===true,null,{timeout:15000});
 await page.waitForFunction(()=>window.foxieAccount?.clubCurrent?.()===3,null,{timeout:15000});
 assert.equal(await page.evaluate(()=>window.__foxieStay),1,'login must not reload the page');
}

async function logout(page,state){
 state.session=false;
 state.tier=0;
 await page.evaluate(()=>{window.__foxieStay=window.__foxieStay||1; window.foxieAccount.openLogin();});
 await page.waitForFunction(()=>document.querySelector('#foxie-account-dlg')?.open&&document.querySelector('#foxie-account-logout'),null,{timeout:10000});
 await page.locator('#foxie-account-logout').click();
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn?.()!==true,null,{timeout:10000});
 assert.equal(await page.evaluate(()=>window.__foxieStay),1,'logout must not reload the page');
}

async function assertGuestLocked(page,label){
 await goFeed(page);
 await page.waitForFunction(id=>{
  const card=document.querySelector('#lf2 [data-studio-art-id="'+id+'"]');
  const link=card?.querySelector('a.lf-locked-link');
  const img=card?.querySelector('img.lf-locked-preview');
  if(!link||!img)return false;
  if(link.getAttribute('data-foxie-club-access')==='yes'||link.hasAttribute('data-foxie-club-clear'))return false;
  if(card.querySelector('img.foxie-club-image'))return false;
  const filter=getComputedStyle(img).filter;
  return /blur\(/.test(filter)&&/\/teaser(?:\?|$)/.test(img.currentSrc||img.src||'');
 },lockedArt.artId,{timeout:20000});
 const feed=await feedState(page,lockedArt.artId);
 assert.equal(feed.lockedLink,true,label+': feed card stays a locked link');
 assert.equal(feed.clear,false,label+': feed card has no clear club image');
 assert.equal(feed.blur,true,label+': feed teaser stays blurred');
 assert.match(feed.teaserSrc,/\/teaser/,label+': feed uses the public teaser');
 assert.doesNotMatch(feed.clearSrc+feed.teaserSrc,/blob:|club-preview/,label+': feed does not keep a private blob');
 await openArt(page,lockedArt.artId);
 await page.waitForFunction(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  if(!v||!art)return false;
  const bg=getComputedStyle(art).backgroundImage;
  const filter=getComputedStyle(art).filter;
  return v.classList.contains('frame-locked')&&/blur\(/.test(filter)&&/\/teaser/.test(bg)&&!/blob:/.test(bg);
 },null,{timeout:20000});
 const view=await viewerState(page);
 assert.equal(view.locked,true,label+': viewer slide is locked');
 assert.equal(view.blur,true,label+': viewer slide is blurred');
 assert.match(view.bg,/\/teaser/,label+': viewer slide uses teaser');
 assert.doesNotMatch(view.bg,/blob:|club-preview/,label+': viewer slide is not a private original');
 assert.doesNotMatch(view.sharpBits,/blob:|club-preview|\/asset\/[^"' ]+\/image/,label+': no sharp private image remains visible');
  const lockedThumbs=view.thumbs.filter(t=>t.id===lockedArt.artId||t.id==='studio-'+lockedArt.artId||t.locked);
 if(lockedThumbs.length){
  assert.ok(lockedThumbs.every(t=>t.locked||/teaser/.test(t.bg)),label+': locked thumbnails stay teasers');
  assert.ok(lockedThumbs.every(t=>!/blob:|club-preview/.test(t.bg)),label+': locked thumbnails are not originals');
 }
}

async function assertVipSharp(page){
 await page.waitForFunction(id=>{
  const card=document.querySelector('#lf2 [data-studio-art-id="'+id+'"]');
  const link=card?.querySelector('[data-foxie-club-access="yes"]');
  const img=card?.querySelector('img.foxie-club-image');
  if(!link||!img||!/^blob:/.test(img.currentSrc||img.src||''))return false;
  const filter=getComputedStyle(img).filter;
  return !/blur\(/.test(filter)||/blur\(0/.test(filter);
 },lockedArt.artId,{timeout:20000});
 const feed=await feedState(page,lockedArt.artId);
 assert.equal(feed.access,'yes','VIP feed card is marked open');
 assert.equal(feed.clear,true,'VIP feed card shows the clear image');
 assert.match(feed.clearSrc,/^blob:/,'VIP feed card uses an in-memory blob');
 assert.equal(feed.blur,false,'VIP feed card is not blurred');
 if(await page.locator('.viewer.on').count())await closeViewer(page);
 await openArt(page,lockedArt.artId);
 await page.waitForFunction(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  if(!v||!art||v.classList.contains('frame-locked'))return false;
  const bg=getComputedStyle(art).backgroundImage;
  const filter=getComputedStyle(art).filter;
  return /blob:/.test(bg)&&(!/blur\(/.test(filter)||/blur\(0/.test(filter));
 },null,{timeout:20000});
 await page.waitForFunction(id=>{
  const thumb=document.querySelector('#v-ps .p[data-p="'+id+'"], #v-ps .p[data-p="studio-'+id+'"]');
  if(!thumb||thumb.classList.contains('lk')||thumb.dataset.ready!=='1')return false;
  const node=thumb.querySelector('.pg')||thumb;
  const bg=getComputedStyle(node).backgroundImage+(thumb.style.backgroundImage||'')+(node.style.backgroundImage||'');
  const filter=getComputedStyle(node).filter;
  return /blob:/.test(bg)&&(!/blur\(/.test(filter)||/blur\(0/.test(filter));
 },lockedArt.artId,{timeout:15000});
 const view=await viewerState(page);
 assert.equal(view.locked,false,'VIP viewer slide is open');
 assert.equal(view.blur,false,'VIP viewer slide is sharp');
 assert.match(view.bg,/blob:/,'VIP viewer slide uses the entitled blob');
 const thumb=view.thumbs.find(t=>t.id===lockedArt.artId||t.id==='studio-'+lockedArt.artId);
 assert.ok(thumb,'VIP strip contains the same art');
 assert.equal(thumb.locked,false,'VIP thumbnail is unlocked');
 assert.equal(thumb.blur,false,'VIP thumbnail is sharp');
 assert.match(thumb.bg,/blob:/,'VIP thumbnail uses the entitled blob');
}

async function browseVipPack(page){
 await closeViewer(page);
 await page.evaluate(()=>{location.hash='#gallery';});
 await page.waitForFunction(packId=>!!document.querySelector('[data-popen="'+packId+'"], [data-pack="'+packId+'"], a[href*="'+packId+'"]'),pack.id,{timeout:20000}).catch(()=>{});
 const opened=await page.evaluate(packId=>{
  const node=document.querySelector('[data-popen="'+packId+'"]');
  if(!node)return false;
  node.scrollIntoView({block:'center'});
  node.click();
  return true;
 },pack.id);
 if(!opened){
  await page.evaluate(packId=>window.Mia?.openPack?.(packId)||window.foxieMiaSession?.openPack?.(packId),pack.id);
 }
 await page.waitForFunction(()=>document.querySelector('.viewer.on')&&document.querySelector('#v-strip, #v-ps'),null,{timeout:20000});
 await page.waitForFunction(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  if(!v||!art)return false;
  return /blob:/.test(getComputedStyle(art).backgroundImage);
 },null,{timeout:20000});
 const view=await viewerState(page);
 assert.equal(view.locked,false,'VIP opens the locked pack frame');
 assert.match(view.bg,/blob:/,'VIP pack frame uses an entitled blob');
 assert.equal(view.blur,false,'VIP pack frame is sharp');
}

async function auditStorage(page,clearHash){
 return page.evaluate(async expectedHash=>{
  const privateRe=/\/club-preview(?:\?|$)|\/club\/artworks\/|\/foxie-gallery-packs\/asset\/[^/]+\/[^/]+\/(?:image|cover)(?:\?|$)/;
  const leaks=[];
  const cacheNames=await caches.keys();
  const cacheUrls=[];
  for(const name of cacheNames){
   const cache=await caches.open(name);
   for(const req of await cache.keys()){
    cacheUrls.push(req.url);
    if(privateRe.test(req.url))leaks.push('cache-url '+name+' '+req.url);
    const res=await cache.match(req);
    if(!res)continue;
    const type=(res.headers.get('content-type')||'').split(';')[0];
    const image=res.type==='opaque'||type.startsWith('image/');
    if(!image)continue;
    let bytes=new Uint8Array();
    try{bytes=new Uint8Array(await res.clone().arrayBuffer());}catch{}
    if(!bytes.byteLength)continue;
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
    // The mock original is also a public heroine file. Only a private URL may not carry those bytes.
    if(hex===expectedHash&&privateRe.test(req.url))leaks.push('cache-body '+name+' '+req.url);
   }
  }
  const dbInfos=await indexedDB.databases();
  const stores=[];
  for(const info of dbInfos){
   if(!info?.name)continue;
   const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open(info.name);
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>resolve(req.result);
   });
   const names=[...db.objectStoreNames];
   for(const storeName of names){
    stores.push(info.name+'.'+storeName);
    const rows=await new Promise((resolve,reject)=>{
     const tx=db.transaction(storeName,'readonly');
     const req=tx.objectStore(storeName).getAll();
     req.onsuccess=()=>resolve(req.result||[]);
     req.onerror=()=>reject(req.error);
    });
    const keys=await new Promise((resolve,reject)=>{
     const tx=db.transaction(storeName,'readonly');
     const req=tx.objectStore(storeName).getAllKeys();
     req.onsuccess=()=>resolve(req.result||[]);
     req.onerror=()=>reject(req.error);
    });
    const visit=async(value,trail)=>{
     if(value==null)return;
     if(typeof value==='string'){
      if(privateRe.test(value)||/club-preview/.test(value))leaks.push('idb-text '+trail+' '+value.slice(0,180));
      return;
     }
     if(value instanceof Blob){
      const buf=new Uint8Array(await value.arrayBuffer());
      const digest=await crypto.subtle.digest('SHA-256',buf);
      const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
      if(hex===expectedHash)leaks.push('idb-blob '+trail);
      return;
     }
     if(value instanceof ArrayBuffer){
      const digest=await crypto.subtle.digest('SHA-256',value);
      const hex=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
      if(hex===expectedHash)leaks.push('idb-buffer '+trail);
      return;
     }
     if(ArrayBuffer.isView(value)){
      await visit(value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength),trail);
      return;
     }
     if(Array.isArray(value)){
      for(let i=0;i<value.length;i++)await visit(value[i],trail+'['+i+']');
      return;
     }
     if(typeof value==='object'){
      for(const [k,v] of Object.entries(value)){
       if(privateRe.test(k))leaks.push('idb-key '+trail+'.'+k);
       await visit(v,trail+'.'+k);
      }
     }
    };
    for(const key of keys)await visit(key,info.name+'.'+storeName+'.key');
    for(let i=0;i<rows.length;i++)await visit(rows[i],info.name+'.'+storeName+'['+i+']');
   }
   db.close();
  }
  return {cacheNames,cacheUrls,dbNames:dbInfos.map(d=>d.name),stores,leaks,publicCached:cacheUrls.filter(u=>/\/(?:teaser|preview|cover-soft)(?:\?|$)/.test(u)).length};
 },clearHash);
}

async function blobAudit(page){
 return page.evaluate(async()=>{
  const audit=window.__foxieBlobAudit?.()||{created:[],revoked:[]};
  const live=[];
  for(const [url] of audit.created){
   let alive=false;
   try{const res=await fetch(url);alive=res.ok;}catch{alive=false;}
   if(alive)live.push(url);
  }
  const visible=[...document.querySelectorAll('img')].map(img=>img.currentSrc||img.src).filter(src=>src.startsWith('blob:'));
  const viewerOpen=!!document.querySelector('.viewer.on');
  const backgrounds=viewerOpen?[...document.querySelectorAll('.viewer.on .art, .viewer.on #v-ps .p, .viewer.on #v-ps .pg')].map(node=>getComputedStyle(node).backgroundImage).filter(bg=>/blob:/.test(bg)):[];
  return {created:audit.created.map(row=>row[0]),revoked:audit.revoked,live,visible,backgrounds};
 });
}

(async()=>{
 const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',
  args:['--host-resolver-rules=MAP miafan.ru 127.0.0.1:8443','--ignore-certificate-errors']
 });
 const state={session:false,tier:0,expiresAt:new Date(Date.now()+20*86400000).toISOString()};
 const context=await browser.newContext({
  viewport:{width:390,height:844},
  ignoreHTTPSErrors:true,
  serviceWorkers:'allow',
  isMobile:true,
  hasTouch:true
 });
 await context.addInitScript(()=>{
  const created=[];
  const revoked=[];
  const create=URL.createObjectURL.bind(URL);
  const revoke=URL.revokeObjectURL.bind(URL);
  URL.createObjectURL=blob=>{
   const url=create(blob);
   created.push([url,{size:blob&&blob.size||0,type:blob&&blob.type||''}]);
   return url;
  };
  URL.revokeObjectURL=url=>{
   revoked.push(String(url));
   return revoke(url);
  };
  window.__foxieBlobAudit=()=>({created,revoked});
 });
 await mockApi(context,state);
 const page=await context.newPage();
 page.setDefaultTimeout(25000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded',timeout:30000});
  await waitSw(page);
  await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000}).catch(()=>{});
  await assertGuestLocked(page,'guest');
  console.log('PASS guest locked feed and viewer');

  await loginVip(page,state);
  await goFeed(page);
  await assertVipSharp(page);
  console.log('PASS VIP unlocks the same art and sharp thumbnails without reload');

  await browseVipPack(page);
  const vipBlobs=await blobAudit(page);
  assert.ok(vipBlobs.created.length>0,'VIP browsing created blob URLs');
  const during=await auditStorage(page,clearHash);
  assert.ok(during.cacheNames.length>0,'service worker created caches');
  assert.ok(during.publicCached>0,'service worker cached public teasers, so the private-cache check is live');
  assert.deepEqual(during.leaks,[],'private media leaked into Cache Storage or IndexedDB: '+during.leaks.join(' | '));
  assert.ok(during.cacheUrls.every(url=>!privateUrl.test(url)),'cache URL list contains a private media URL');
  console.log('PASS storage isolation after VIP browse',JSON.stringify({caches:during.cacheNames,dbs:during.dbNames,stores:during.stores,entries:during.cacheUrls.length,publicCached:during.publicCached}));

  const entitled=vipBlobs.created.filter(url=>vipBlobs.live.includes(url));
  await logout(page,state);
  await page.waitForFunction(()=>{
   const viewer=document.querySelector('.viewer.on');
   if(!viewer)return true;
   const art=viewer.querySelector('.art.show');
   if(!art)return false;
   const bg=getComputedStyle(art).backgroundImage;
   const filter=getComputedStyle(art).filter;
   return viewer.classList.contains('frame-locked')&&/blur\(/.test(filter)&&/\/teaser/.test(bg)&&!/blob:/.test(bg);
  },null,{timeout:15000});
  await page.waitForFunction(urls=>{
   const audit=window.__foxieBlobAudit?.();
   if(!audit)return false;
   return urls.every(url=>audit.revoked.includes(url));
  },entitled,{timeout:10000});
  const afterLogout=await blobAudit(page);
  assert.deepEqual(afterLogout.live,[],'logout left live blob URLs: '+afterLogout.live.join(','));
  assert.deepEqual(afterLogout.visible,[],'logout left blob images in the document');
  assert.deepEqual(afterLogout.backgrounds,[],'logout left blob backgrounds in the viewer');
  for(const url of entitled)assert.ok(afterLogout.revoked.includes(url),'logout did not revoke '+url);
  console.log('PASS logout revoked in-memory blob URLs',entitled.length);

  await assertGuestLocked(page,'logout');
  console.log('PASS logout locks and blurs the same items again');

  await page.reload({waitUntil:'domcontentloaded'});
  await waitSw(page);
  await assertGuestLocked(page,'reload');
  console.log('PASS reload after logout stays locked');

  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'}).catch(()=>{});
  await page.waitForFunction(()=>document.readyState==='complete'||document.readyState==='interactive',null,{timeout:15000}).catch(()=>{});
  const offline=await page.evaluate(()=>{
   const blobs=[...document.querySelectorAll('img')].map(img=>img.currentSrc||img.src||'').filter(src=>/blob:|club-preview|\/asset\/[^/]+\/[^/]+\/image/.test(src));
   const bgs=[...document.querySelectorAll('.art, #v-ps .p, img.foxie-club-image')].map(node=>getComputedStyle(node).backgroundImage+' '+(node.currentSrc||node.src||'')).filter(text=>/blob:|club-preview/.test(text));
   return {blobs,bgs,clear:document.querySelectorAll('img.foxie-club-image, [data-foxie-club-clear]').length};
  });
  assert.deepEqual(offline.blobs,[],'offline reload showed a private image URL');
  assert.deepEqual(offline.bgs,[],'offline reload showed a private blob');
  assert.equal(offline.clear,0,'offline reload showed a clear club image');
  await context.setOffline(false);
  await page.reload({waitUntil:'domcontentloaded'});
  await waitSw(page);
  await assertGuestLocked(page,'online');
  console.log('PASS offline and online after logout stay locked');

  const end=await auditStorage(page,clearHash);
  assert.deepEqual(end.leaks,[],'private media leaked after logout: '+end.leaks.join(' | '));
  assert.deepEqual(errors,[]);
  console.log('PASS session switch and storage isolation');
 }finally{
  await context.close();
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exit(1);});
