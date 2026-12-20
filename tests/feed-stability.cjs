// Exercise the actual mobile/desktop app with the three feed sources out of order.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const origin='https://miafan.ru',id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const art=n=>({artId:id(n+100),feedId:id(n),width:500,height:500,title:'Пост '+n,publishedAt:'2026-04-'+(22-n)+'T12:00:00Z',access:'free',heroIds:n===3?['H123456789ABC']:['MIA']});
const roster=Object.entries({MIA:'Мия',EMI:'Эми',AKANE:'Акане',RIN:'Рин',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион',H123456789ABC:'Луна'})
 .map(([id,name])=>({id,name,visible:true,revision:2}));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function run(browser,width){
 const p=await browser.newPage({viewport:{width,height:820},isMobile:width<941,hasTouch:width<941,serviceWorkers:'block'});
 const errors=[];
 let documents=0,lists=0,pages=0,likes=7,releaseRoster,releasePage,releaseList,failOnce=false;
 const catalogue=new Promise(resolve=>releaseRoster=resolve);
 const pagination=new Promise(resolve=>releasePage=resolve);
 const slowList=new Promise(resolve=>releaseList=resolve);
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(7500);
 await p.route('**/*',async r=>{
  const u=new URL(r.request().url()),f='.'+(u.pathname==='/'?'/index.html':u.pathname),s=u.pathname.split('v1/').pop();
  if(r.request().isNavigationRequest())documents++;
  if(u.origin===origin&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  const send=json=>r.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}});
  if(s==='foxie-characters'){await catalogue;return send(roster);}
  if(s.endsWith('studio-art-health'))return send({enabled:true,version:1,news:true});
  if(s.endsWith('studio-art/living-feed')){
   const more=!!u.search;
   if(more){pages++;await pagination;}else await delay(documents===2?2200:110);
   return send({items:Array.from({length:6},(_,i)=>art((more?6:0)+i)),nextCursor:more?null:'more'});
  }
  if(s==='foxie-gallery-packs/list'){
   lists++;
   if(failOnce){failOnce=false;return send({});}
   if(documents===3)await slowList;else await delay(lists===2?2650:370);
   return send({items:[{id:id(61),title:'Группа',description:'Пример',hasFree:true,likes,heroes:['MIA'],count:3,publishedAt:'2026-04-25T01:00:00Z',covers:{feed:{path:'asset/'+id(61)+'/'+id(71)+'/cover',clear:true}}}]});
  }
  if(s==='foxie-video-public/list')return send({items:[{id:id(76),title:'Ролик',packId:null,status:'published',access:'free',width:200,height:200,publishedAt:'2026-04-01T01:02:03Z',poster:'https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+id(76)+'/poster.webp'}]});
  if(/\/preview$|\/cover$|\.webp$/.test(s))return r.fulfill({path:'pwa/fox-white-192.png'});
  return r.abort();
 });
 await p.addInitScript(()=>{
  window.heads=[];
  window.feedRoots=new Set();
  new MutationObserver(()=>{
   const root=document.getElementById('lf2');
   if(root)feedRoots.add(root);
   const id=root?.querySelector('.lf-stream [data-lf-post]')?.dataset.lfPost;
   if(id&&heads.at(-1)!==id)heads.push(id);
  }).observe(document,{subtree:true,childList:true});
 });
 const cards='.lf-stream > [data-lf-post]',first='pack-'+id(61);
 for(let n=1;n<=2;n++){
  if(n===1)await p.goto(origin+'/#feed');else await p.reload();
  await p.waitForSelector('[data-lf-post="'+first+'"]');
  assert.deepEqual(await p.evaluate(()=>heads),[first]);
  assert.equal(await p.evaluate(()=>feedRoots.size),1);
  assert.equal(lists,n);
 }
 await p.waitForSelector('#foxie-startup',{state:'hidden'});
 await p.evaluate(()=>{
  window.startingCards=[...document.querySelectorAll('.lf-stream > [data-lf-post]')];
  window.toolbar=document.querySelector('.lf-feed-toolbar');
  window.oldImage=startingCards[0].querySelector('img');
  window.foxieLivingFeed.serverRefresh();
 });
 assert.equal(await p.evaluate(()=>startingCards.length),5);
 // The list updates reaction counts in place. A subsequent page of results
 // must not replace the collection or restart decoding the same image.
 likes=8;
 await p.evaluate(()=>foxieGalleryPacks.invalidate());
 await p.waitForFunction(()=>document.querySelector('[data-fx-pack-like] span')?.textContent==='8');
 const next=()=>p.locator('[data-lf=more]').evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}));
 await next();
 await p.waitForFunction(sel=>document.querySelectorAll(sel).length>=8,cards);
 await next();
 await p.waitForFunction(()=>window.foxieLivingFeedServer.pending());
 await p.setViewportSize({width,height:880});
 await p.evaluate(()=>{
  window.anchor=document.querySelector('.lf-stream').lastElementChild;
  anchor.scrollIntoView({block:'center',behavior:'instant'});
 });
 await p.waitForTimeout(200);
 const y=await p.evaluate(()=>anchor.getBoundingClientRect().top);
 releaseRoster();
 await p.waitForSelector('.mn-strip [data-v="Луна"]',{state:'attached'});
 assert(await p.evaluate(()=>foxieLivingFeedServer.posts().some(post=>post.heroes.includes('H123456789ABC'))));
 releasePage();
 await p.waitForFunction(sel=>document.querySelectorAll(sel).length>8,cards);
 await p.waitForTimeout(280);
 assert.equal(documents,2);
 assert.equal(pages,1);
 assert(await p.evaluate(()=>anchor.isConnected&&startingCards.every(n=>n.isConnected)&&toolbar.isConnected&&oldImage.isConnected));
 const finalY=await p.evaluate(()=>anchor.getBoundingClientRect().top);
 assert(Math.abs(finalY-y)<2,'Reading position shifted by '+(finalY-y)+'px');
 assert(await p.evaluate(()=>startingCards.every(n=>getComputedStyle(n).animationName==='none'&&getComputedStyle(n).contentVisibility==='visible')));
 assert.equal(await p.evaluate(()=>feedRoots.size),1);
 await p.evaluate(()=>location.hash='club');
 await p.waitForSelector('[data-roy=pick]');
 await p.evaluate(()=>{heads.length=0;location.hash='feed';});
 await p.waitForSelector('[data-lf-post="'+first+'"]');
 await p.waitForSelector('[data-studio-art-id]');
 assert.deepEqual(await p.evaluate(()=>heads),[first]);
 // A source that misses the deadline does not block the rest of the feed,
 // or move the first post while someone is reading it.
 await p.reload();
 await p.waitForSelector('.lf-stream [data-studio-art-id]');
 const before=await p.evaluate(()=>{
  window.reading=document.querySelector('.lf-stream [data-lf-post]');
  return [reading.dataset.lfPost,reading.getBoundingClientRect().top];
 });
 releaseList();
 const newer=p.locator('.lf-show-new');
 await newer.waitFor();
 await p.evaluate(()=>foxieLivingFeed.serverRefresh());
 assert.deepEqual(await p.evaluate(()=>heads),[before[0]]);
 assert.equal(await p.evaluate(()=>reading.getBoundingClientRect().top),before[1]);
 await newer.click();
 await p.waitForSelector('[data-lf-post="'+first+'"]');
 assert.deepEqual(await p.evaluate(()=>heads),[before[0],first]);
 assert.equal(await newer.count(),0);
 assert(await p.evaluate(()=>reading.isConnected&&feedRoots.size===1));
 assert.equal(documents,3);
 // A failed collection request can also recover after the batch completed.
 // Once the reader is further down the feed, insert above the viewport.
 failOnce=true;
 await p.reload();
 await p.waitForSelector('.lf-stream [data-studio-art-id]');
 await p.evaluate(()=>{
  window.reading=document.querySelectorAll('.lf-stream [data-lf-post]')[2];
  reading.scrollIntoView({block:'center',behavior:'instant'});
 });
 const readingY=await p.evaluate(()=>reading.getBoundingClientRect().top);
 await p.waitForSelector('[data-lf-post="'+first+'"]',{state:'attached'});
 await p.waitForTimeout(250);
 assert(await p.evaluate(y=>reading.isConnected&&Math.abs(reading.getBoundingClientRect().top-y)<2,readingY));
 assert.equal(documents,4);
 assert.deepEqual(errors,[]);
 console.log('PASS feed startup, reload, roster, pagination, reactions, resize, reentry and delayed sources',width);
 await p.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [390,1366])await run(browser,width);}
 finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
