// Run from the repository root with Node and Playwright. No live requests.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
function pack(n,title){
 const id='00000000-0000-4000-8000-'+String(n).padStart(12,'0');
 const cover={path:'asset/'+id+'/'+id+'/cover',x:50,y:50,clear:true};
 return {id,title,description:'',count:19,videoCount:2,publishedAt:'2025-01-0'+n+'T00:00:00Z',
  covers:{gallery:cover,default:cover},hasFree:true,allows:true,heroes:[],entries:[]};
}
async function check(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<941,hasTouch:width<941});
 page.setDefaultTimeout(9000);
 const errors=[],old=pack(1,'Старая'),latest=pack(2,'Ночная коллекция Акане');
 old.pin=true;
 let items=[old,latest],opened;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  const file=path.resolve(root,'.'+(p==='/'?'/index.html':p));
  if(u.origin===origin&&file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())
   return r.fulfill({path:file});
  const headers={'access-control-allow-origin':origin},json=x=>r.fulfill({headers,json:x});
  if(p.endsWith('foxie-gallery-packs/list'))return json({items});
  if(p.endsWith('/studio-art-health'))return json({version:1,enabled:true,news:true});
  if(p.endsWith('/gallery'))return json({items:[],nextCursor:null});
  if(p.includes('/foxie-gallery-packs/asset/'))return r.fulfill({headers,path:path.join(root,'design/stage.webp')});
  if(p.includes('/foxie-gallery-packs/detail/')){
   opened=p.split('/').pop();
   return json({...latest,videoCount:0,entries:[{allowed:true,id:latest.id,tier:0,title:'Акане',shot:latest.covers.gallery.path}]});
  }
  return r.abort();
 });
 await page.goto(origin+'/#gallery',{waitUntil:'domcontentloaded'});
 const hero=page.locator('.pack-midnight');
 await hero.waitFor();
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000});
 assert.equal(await hero.count(),1);
 assert.equal(await hero.getAttribute('data-popen'),latest.id);
 assert.match(await hero.innerText(),/19 артов · 2 видео/);
 assert(await hero.evaluate(e=>e.parentElement.classList.contains('ob-gallery')&&e.getBoundingClientRect().right<=innerWidth&&e.getBoundingClientRect().top<document.querySelector('.ob-intro').getBoundingClientRect().top));
 await hero.click();
 await page.waitForSelector('.fm3-collection-view[open] .fm3-stage img');
 assert.equal(opened,latest.id);
 await page.keyboard.press('Escape');
 await page.waitForSelector('.fm3-collection-view[open]',{state:'hidden'});
 const update=()=>page.evaluate(()=>dispatchEvent(new Event('foxie:studio-public-change')));
 const next=pack(3,'Алые тории');
 next.description='<b>Новая серия</b>';
 next.covers.gallery={path:next.covers.default.path+'-soft',blurred:true};
 items=[old,latest,next];await update();
 await page.locator('.pack-midnight[data-popen="'+next.id+'"] img[data-soft]').waitFor();
 assert.equal(await hero.locator('.pack-midnight-text').textContent(),next.description);
 items=[];await update();await hero.waitFor({state:'detached'});
 assert(await page.locator('.ob-intro h1').isVisible());
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('PASS gallery banner',width);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [320,390,768,820,1366])await check(browser,width);}
 finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
