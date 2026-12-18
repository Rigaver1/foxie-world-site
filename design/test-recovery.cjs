'use strict';
// Local fixtures only. No account data, paid files or network calls.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://miafan.ru';
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const items=Array.from({length:17},(_,i)=>({type:'art',artId:id(i),feedId:id(i+20),
 title:'Рисунок '+i,heroIds:[i===12?'MIA':'YUNA'],width:720,height:960,
 publishedAt:new Date(Date.UTC(2025,5,21-i)).toISOString()}));
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:820},isMobile:width<941,hasTouch:width<941,
  serviceWorkers:'block',reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(11000);
 let offline=true,first=true,loginRequests=0,previewAttempts=0,coverAttempts=0;
 const go=key=>page.evaluate(k=>{location.hash=k;},key);
 const wait=s=>page.waitForSelector(s);
 const click=s=>page.locator(s).first().click();
 await page.route('**/*',route=>{
  const u=new URL(route.request().url()),p=u.pathname;
  const file=path.resolve(root,'.'+(p==='/'?'/index.html':p));
  if(u.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())
   return route.fulfill({path:file});
  const headers={'access-control-allow-origin':origin};
  const json=(data,status=200)=>route.fulfill({headers,json:data,status});
  if(p.endsWith('/studio-art-health'))return offline?json({},503):json({enabled:true,version:1,news:true,mangaReader:true,shopSets:true});
  if(p.endsWith('/living-feed')&&first){first=false;return json({},502);}
  if(/\/(living-feed|gallery)$/.test(p))return json({items,nextCursor:null});
  const art=items.find(a=>p.endsWith('/artworks/'+a.artId));
  if(art)return json(art);
  if(p.endsWith('/foxie-gallery-packs/list'))return json({items:[{id:id(82),title:'Город',description:'',heroes:['MIA'],count:2,covers:{},publishedAt:items[0].publishedAt}]});
  if(/\/(sets|list|catalog|top-arts)$/.test(p))return json({items:[],nextCursor:null});
  if(p.endsWith('/'+id(90)+'/preview')&&++previewAttempts===1)return json({},503);
  if(p.endsWith('/'+id(91)+'/cover')){coverAttempts++;return json({},503);}
  if(p.endsWith('/preview'))return route.fulfill({path:path.join(root,'design/stage.webp'),headers});
  if(p.includes('/auth/v1/token')||p.includes('nick-auth'))loginRequests++;
  return route.abort();
 });
 try{
  await page.goto(origin+'/#cart',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:18000});
  await wait('.fox-catalog-notice button');offline=false;
  await click('.fox-catalog-notice button');
  await wait('[data-fox-shop-cart] [data-fox-native=account-login]');
  await page.waitForSelector('.fox-catalog-notice',{state:'detached'});
  await click('[data-fox-shop-cart] [data-fox-native=account-login]');
  await page.fill('#foxie-account-login [name=email]','foo@');
  await page.fill('#foxie-account-login [name=password]','offline');
  await click('#foxie-account-login [type=submit]');
  assert.match(await page.locator('#foxie-account-status').innerText(),/адрес/);
  assert.equal(loginRequests,0);await page.keyboard.press('Escape');
  // One image recovers, the other must reach its ordinary fallback exactly once.
  await page.evaluate(([art,cover])=>{
   const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/';
   for(const [key,path] of [['preview','foxie-studio-art/artworks/'+art+'/preview'],['cover','foxie-gallery-packs/asset/'+art+'/'+cover+'/cover']]){
    const img=new Image();img.id='test-'+key;img.onerror=()=>img.dataset.failed='1';
    document.querySelector('#app').append(img);img.src=base+path;
   }
  },[id(90),id(91)]);
  await page.waitForFunction(()=>document.querySelector('#test-preview')?.naturalWidth>0&&document.querySelector('#test-cover')?.dataset.failed==='1');
  assert.equal(previewAttempts,2);assert.equal(coverAttempts,2);
  await go('news');await wait('.f26-load');
  assert.equal(new URL(page.url()).hash,'#home');
  await click('.f26-load');
  const cards=page.locator('.worldNews [data-foxie-home-feed-id]:visible');
  assert.equal(await cards.count(),17);
  await click(width<941?'[data-foxie-home-feed-id="'+id(34)+'"]':'[data-foxie-home-feed-id="'+id(34)+'"] .cover');
  await wait('#fsap-view article');
  assert.equal(await page.locator('#fsap-view .fsap-back').first().getAttribute('href'),'#home');
  await page.goBack();await wait('.worldNews [data-foxie-home-feed-id]');
  assert.equal(await cards.count(),17);
  if(width>940){
   await click('[data-foxie-home-reactions="'+id(34)+'"]');
   await wait('[data-studio-feed-id="'+id(34)+'"]');
  }
  await go('feed');await wait('#lf2 .lf-studio-art');
  await click('[data-lf=search]');await page.fill('#lf2dialog input','Мия');
  await click('#lf2dialog .lf-primary');await wait('.lf-applied');
  await wait('[data-studio-feed-id="'+id(32)+'"]');
  assert.equal(await page.locator('.lf-studio-art').count(),1);
  await click('.lf-applied button');await wait('#lf2 .lf-post:nth-child(5)');
  await go('search');await page.fill('#fox-search','Город');await wait('.fxs-hit[data-popen]');
  await go('characters');await wait('.hero-live-grid');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await go('hero-compare');await wait(width<941?'.fh-compare-picks':'#fox-hero-compare');
  await go('profile-reading');await wait('.foxie-profile-gate');
  await go('info-about');await page.locator('#app').getByText(/восьми героинь/).waitFor();
  await go('manga');await page.getByText('Опубликованных глав пока нет.',{exact:true}).first().waitFor();
  assert.deepEqual(errors,[]);console.log('PASS',width,'recovery, login validation, aliases, news, feed, search, characters, profile, manga');
 }catch(e){console.error(width,new URL(page.url()).hash,errors,await page.locator('#app').innerText().then(x=>x.slice(0,320)));throw e;}
 finally{await page.close();}
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [390,1366])await run(browser,width);}finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
