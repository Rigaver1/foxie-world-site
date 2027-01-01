// Local only. No live writes. Run from repository root.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://miafan.ru';
const root=path.resolve(__dirname,'..');
const shots=process.env.FOXIE_SHOTS||'';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const artFile=path.join(root,'assets/showcase',fs.readdirSync(path.join(root,'assets/showcase')).find(x=>x.endsWith('.webp')));
const lockedPack={
 id:id(1),title:'Закрытая коллекция VIP',description:'',count:3,videoCount:0,allows:false,hasClub:true,hasFree:false,
 publishedAt:'2026-12-20T00:00:00Z',tier:3,mode:'club',heroes:['MIA'],
 covers:{gallery:{path:'asset/'+id(1)+'/'+id(11)+'/cover',x:50,y:50,clear:true,blurred:false},
  default:{path:'asset/'+id(1)+'/'+id(11)+'/cover',x:50,y:50,clear:true,blurred:false},
  feed:{path:'asset/'+id(1)+'/'+id(11)+'/cover',x:50,y:50,clear:true,blurred:false}}
};
const openPack={
 id:id(2),title:'Открытая коллекция',description:'',count:3,videoCount:0,allows:true,hasClub:false,hasFree:true,
 publishedAt:'2026-12-21T00:00:00Z',tier:0,mode:'open',heroes:['MIA'],
 covers:{gallery:{path:'asset/'+id(2)+'/'+id(21)+'/image',x:50,y:50,clear:false,blurred:false},
  default:{path:'asset/'+id(2)+'/'+id(21)+'/image',x:50,y:50},
  feed:{path:'asset/'+id(2)+'/'+id(21)+'/image',x:50,y:50}}
};
function detail(pack){
 if(pack.id===lockedPack.id)return {...pack,entries:[],lockedCover:{path:'asset/'+pack.id+'/'+id(11)+'/teaser',x:50,y:50},comments:[],likes:0,liked:false};
 return {...pack,lockedCover:null,comments:[],likes:0,liked:false,entries:[21,22,23].map(n=>({
  allowed:true,id:id(n),tier:0,title:'Кадр '+n,shot:'asset/'+pack.id+'/'+id(n)+'/image'
 }))};
}
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 page.setDefaultTimeout(20000);
 const errors=[],requested=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
  if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  requested.push(s+'?'+u.search);
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*'},json=data=>r.fulfill({headers,json:data});
  if(r.request().method()==='OPTIONS')return r.fulfill({headers,status:204,body:''});
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[lockedPack,openPack]});
  if(s.includes('/foxie-gallery-packs/detail/')){
   const pack=[lockedPack,openPack].find(x=>s.endsWith(x.id));
   return json(detail(pack||openPack));
  }
  if(s.includes('/foxie-gallery-packs/asset/'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.endsWith('/gallery')||s.endsWith('/living-feed')||s.endsWith('/foxie-video-public/list'))return json({items:[],nextCursor:null});
  return r.abort();
 });
 await page.addInitScript(()=>{window.foxieArtProtectNick='ЛисаТест';});
 await page.goto(origin+'/#gallery',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000});
 await page.waitForSelector('[data-popen="'+lockedPack.id+'"]');
 const lockedCover=await page.locator('[data-popen="'+lockedPack.id+'"] img[data-pack-img]').first().getAttribute('src');
 assert.match(lockedCover,/\/cover-soft$/);
 assert(!requested.some(x=>x.includes('/asset/'+lockedPack.id+'/')&&x.includes('/cover')&&!x.includes('cover-soft')));
 if(shots)await page.screenshot({path:path.join(shots,'locked_pack_gallery_'+width+'.png')});
 await page.locator('.fm3-open[data-popen="'+lockedPack.id+'"]').click();
 await page.waitForSelector('.fm3-collection-view[open] .fm3-lock, .fm3-collection-view[open] .pack-native-lock');
 await page.waitForSelector('.fm3-collection-view[open] .pack-native-teaser, .fm3-collection-view[open] .fm3-stage img');
 await page.waitForSelector('dialog.fm3-collection-view[open] foxie-cinema');
 await page.waitForFunction(()=>{
  const view=document.querySelector('dialog.fm3-collection-view[open] foxie-cinema')?.shadowRoot?.querySelector('.viewer');
  return view?.classList.contains('ui')&&!view.classList.contains('cwait');
 });
 await page.waitForTimeout(1600);
 const teaser=await page.locator('.fm3-collection-view[open] .fm3-stage img').first().getAttribute('src');
 assert.match(teaser||'',/\/(teaser|cover-soft)$/);
 assert(await page.locator('[data-pclub],.fx5-lock-cta').count());
 if(shots)await page.screenshot({path:path.join(shots,'locked_pack_viewer_'+width+'.png')});
 await page.keyboard.press('Escape');
 await page.waitForSelector('.fm3-collection-view[open]',{state:'hidden'});
 await page.locator('.fm3-open[data-popen="'+openPack.id+'"]').click();
 await page.waitForSelector('.fm3-collection-view[open][data-cinema] .fm3-stage img');
 await page.waitForFunction(()=>{
  const d=document.querySelector('dialog.fm3-collection-view[open]');
  const view=d?.querySelector('foxie-cinema')?.shadowRoot?.querySelector('.viewer');
  return d?.hasAttribute('data-cinema')&&view?.classList.contains('ui')&&!view.classList.contains('cwait');
 });
 await page.waitForTimeout(1600);
 const cinema=await page.evaluate(()=>{
  const d=document.querySelector('dialog.fm3-collection-view[open]');
  const host=d?.querySelector('foxie-cinema');
  return {cinema:d?.hasAttribute('data-cinema')===true,loader:!!host?.shadowRoot?.querySelector('.cvld'),img:!!d?.querySelector('.fm3-stage img')};
 });
 assert.equal(cinema.cinema,true);
 assert.equal(cinema.img,true);
 if(shots)await page.screenshot({path:path.join(shots,'open_pack_cinema_'+width+'.png')});
 await page.waitForSelector('.foxie-art-watermark');
 await page.evaluate(()=>window.foxieArtProtect?.refresh?.());
 await page.waitForTimeout(200);
 const mark=await page.locator('.foxie-art-watermark').first().evaluate(el=>({nick:el.dataset.nick,bg:el.style.backgroundImage}));
 assert.equal(mark.nick,'ЛисаТест');
 assert.match(mark.bg,/url\("data:image\/png/);
 if(shots)await page.screenshot({path:path.join(shots,'watermark_'+width+'.png')});
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
  document.dispatchEvent(new Event('visibilitychange'));
 });
 await page.waitForFunction(()=>document.documentElement.classList.contains('foxie-art-hidden'));
 if(shots)await page.screenshot({path:path.join(shots,'focus_loss_'+width+'.png')});
 const filter=await page.locator('.fm3-collection-view[open] .fm3-stage>img').evaluate(el=>getComputedStyle(el).filter);
 assert.match(filter,/blur/);
 const menu=await page.locator('.fm3-collection-view[open] .fm3-stage img').evaluate(img=>{
  const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});
  img.dispatchEvent(e);return e.defaultPrevented;
 });
 assert.equal(menu,true);
 assert.deepEqual(errors,[]);
 console.log('PASS',width);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
 try{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const width of [390,1366])await run(browser,width);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
