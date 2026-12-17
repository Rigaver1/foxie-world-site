'use strict';
// In-memory public fixtures, no real users, no external traffic.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function exercise(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},isMobile:width<941,hasTouch:width<941,serviceWorkers:'block'});
 const errors=[],counts={};let rev=1,docs=0,fail=false;
 page.on('pageerror',err=>errors.push(err.message));
 page.setDefaultTimeout(7000);
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),key=u.pathname.split('/').pop();
  if(r.request().resourceType()==='document')docs++;
  if(u.origin===origin){
   const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  }
  counts[key]=(counts[key]||0)+1;
  const headers={'access-control-allow-origin':origin};
  const items=Array.from({length:10},(_,i)=>({type:'art',feedId:id(i),artId:id(i+20),title:'Мия '+rev+' / '+i,heroIds:['MIA'],width:720,height:960,access:'free',publishedAt:new Date(Date.UTC(2025,5,12-i)).toISOString()}));
  if(key==='studio-art-health'){
   if(counts[key]===1)return r.abort();
   return r.fulfill({headers,json:{version:1,enabled:true,news:true,mangaReader:true,shopSets:true}});
  }
  if(u.pathname.endsWith('/foxie-video-public/list')){
   const video=id(81);
   return r.fulfill({headers,json:{items:[{id:video,packId:null,status:'published',title:'Клип',publishedAt:'2024-01-01T10:00:00Z',width:320,height:480,access:'vip',poster:'https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+video+'/poster.webp'}]}});
  }
  if(['living-feed','gallery','catalog','sets','list'].includes(key)){
   await wait(240);
   if(key==='living-feed'&&fail)return r.abort();
   return r.fulfill({headers,json:{items:['living-feed','gallery'].includes(key)?items:[],nextCursor:null}});
  }
  if(key==='preview')return r.fulfill({headers,path:path.join(root,'design/stage.webp')});
  return r.abort();
 });
 const click=sel=>page.locator(sel).first().click();
 const nav=k=>click('[data-part=top] nav [href="#'+k+'"]');
 const here=k=>page.waitForFunction(k=>location.hash==='#'+k&&document.documentElement.dataset.ref26===k,k);
 const ready=s=>page.waitForSelector(s);
 const top=k=>click('[data-part=top] [data-do="'+k+'"]');
 try{
  await page.goto(origin+'/?utm_source=vk#news',{waitUntil:'domcontentloaded'});
  await here('home');
  await ready('.worldNews [data-foxie-home-feed-id]');
  await page.waitForFunction(()=>window.foxieGalleryStudio?.status()==='ready');
  await nav('feed');await ready('.lf-studio-art');
  // The standalone video is older than the entire first screen of art.
  await click('[data-part=feed] [data-do="cat:2"]');await ready('.lf-post [data-fox-video-open]');
  assert.equal(await page.locator('.lf-studio-art').count(),0);
  await click('[data-part=feed] [data-do="cat:0"]');await ready('.lf-studio-art');
  if(width>940){
   await click('[data-part=rail] [data-do="girl:0"]');await ready('.lf-studio-art');
   await click('[data-part=rail] [data-do="girl:4"]');await ready('.lf-empty');
   await click('[data-part=rail] [data-do="girl:4"]');await ready('.lf-studio-art');
  }
  await nav('gallery');await ready('.fm3-open img[src]');
  await nav('feed');await ready('.lf-studio-art');
  assert.equal(counts['living-feed'],1,'News and Feed share first page');
  assert.equal(counts.gallery,1,'Gallery first page is reused');
  await page.goBack();await here('gallery');await page.goForward();await here('feed');
  await page.evaluate(()=>{for(const r of ['gallery','home','club','gallery','feed'])location.hash=r;});
  await ready('.lf-studio-art');
  rev=2;
  await page.evaluate(()=>dispatchEvent(new Event('foxie:studio-public-change')));
  await page.locator('.lf-studio-art h3').filter({hasText:'Мия 2'}).first().waitFor();
  assert.equal(counts['living-feed'],2,'Publish invalidates shared first page');
  fail=true;
  await page.evaluate(()=>dispatchEvent(new Event('foxie:studio-public-change')));
  await ready('[data-lf=server-retry]');
  assert(await page.locator('.lf-studio-art:visible').count()>0,'Keep public feed during temporary outages');
  rev=3;fail=false;await click('[data-lf=server-retry]');
  await page.locator('.lf-studio-art h3').filter({hasText:'Мия 3'}).first().waitFor();
  await top('search');await ready('#fox-search');await page.fill('#fox-search','Мия');
  await ready('.fxs-content a');await page.keyboard.press('Escape');await here('feed');
  await nav('manga');await ready('[data-foxie-manga-server]');
  await page.getByText('Опубликованных глав пока нет.',{exact:true}).first().waitFor();
  const manga=counts.catalog;
  await nav('home');await ready('.worldNews');
  await click('[data-part=news] [data-do=promo]');
  rev=4;
  await page.evaluate(()=>dispatchEvent(new Event('foxie:studio-public-change')));
  await page.locator('.worldNews h3:visible').filter({hasText:'Мия 4'}).first().waitFor({state:'attached'});
  await click('[data-part=news] dialog[open] [data-do=close]');
  await nav('manga');
  await page.getByText('Опубликованных глав пока нет.',{exact:true}).first().waitFor();
  assert(counts.catalog>manga,'Publication invalidates catalog');
  const current=counts.catalog;
  await nav('home');await ready('.worldNews');await nav('manga');
  await page.getByText('Опубликованных глав пока нет.',{exact:true}).first().waitFor();
  assert.equal(counts.catalog,current);
  await top('cart');await here('cart');
  await top('profile');await ready('#foxie-account-login');await page.keyboard.press('Escape');
  await page.waitForSelector('#foxie-account-login',{state:'hidden'});
  for(const unread of ['3','']){
   await page.evaluate(n=>{
    const b=document.querySelector('body>header [data-icon=bell]');
    b.dataset.unread=n;b.setAttribute('aria-label',n?'Уведомления, непрочитанных: '+n:'Уведомления');
   },unread);
   assert.equal(await page.locator('[data-part=top] .unread').count(),!!unread?1:0);
   await top('bell');await ready('#modal:not([hidden])');await page.keyboard.press('Escape');
   await page.waitForSelector('#modal',{state:'hidden'});
  }
  await top('menu');await click('[data-part=drawer] [data-do=world]');
  await here('world');
  assert.equal(docs,1,'Same document navigation');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'API recovery, shared pages, updates, retry, history, rapid navigation, search, cart, profile, world');
 }catch(e){console.error(width,page.url(),counts,errors);throw e;}
 finally{await page.close();}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [390,1366])await exercise(browser,width);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
