// Local only. Feed/gallery viewer strips with packs.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
const shots=process.env.FOXIE_SHOTS||'';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const artFile=path.join(root,'assets/showcase',fs.readdirSync(path.join(root,'assets/showcase')).find(x=>x.endsWith('.webp')));
const arts=[
 {artId:id(101),feedId:id(1),width:500,height:640,title:'Мия вечер',publishedAt:'2026-04-22T12:00:00Z',heroIds:['MIA']},
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Эми ночь',publishedAt:'2026-04-21T12:00:00Z',heroIds:['EMI']},
 {artId:id(103),feedId:id(3),width:500,height:640,title:'Клубный арт',publishedAt:'2026-04-20T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']}
];
const pack={
 id:id(40),title:'Пляжная коллекция',description:'',count:2,videoCount:0,allows:true,hasClub:true,hasFree:true,
 publishedAt:'2026-04-23T00:00:00Z',heroes:['MIA'],
 covers:{gallery:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50,clear:true},default:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50},feed:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50}}
};
function mock(page){
 return page.route('**/*',r=>{
  const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
  if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*'};
  const json=data=>r.fulfill({headers,json:data});
  if(r.request().method()==='OPTIONS')return r.fulfill({headers,status:204,body:''});
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-studio-art/living-feed'))return json({items:arts,nextCursor:null});
  if(s.endsWith('/foxie-studio-art/gallery')||s.includes('/foxie-studio-art/gallery?'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&s.endsWith('/preview'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/artworks/')&&s.endsWith('/teaser'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s)){
   const art=arts.find(x=>s.endsWith(x.artId));
   return json(art||arts[0]);
  }
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[pack]});
  if(s.includes('/foxie-gallery-packs/detail/'))return json({...pack,comments:[],likes:0,liked:false,entries:[
   {allowed:true,id:id(201),tier:0,title:'Открытый кадр',shot:'asset/'+pack.id+'/'+id(201)+'/image'},
   {allowed:false,id:id(202),tier:2,title:'Закрытый кадр',shot:'asset/'+pack.id+'/'+id(202)+'/teaser'}
  ]});
  if(s.includes('/foxie-gallery-packs/asset/'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.endsWith('/foxie-video-public/list'))return json({items:[]});
  return r.abort();
 });
}
async function cinemaReady(page){
 await page.waitForSelector('dialog.fm3-view-dialog[open] foxie-cinema');
 await page.waitForFunction(()=>{
  const view=document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema')?.shadowRoot?.querySelector('.viewer');
  return view?.classList.contains('ui')&&!view.classList.contains('cwait');
 });
 await page.waitForTimeout(1600);
}
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 page.setDefaultTimeout(20000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await mock(page);
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000});
 await page.waitForSelector('#lf2 [data-studio-art-id="'+arts[0].artId+'"] a.lf-image');
 await page.locator('#lf2 [data-studio-art-id="'+arts[0].artId+'"] a.lf-image').click();
 await cinemaReady(page);
 const feedStrip=await page.evaluate(()=>{
  const film=document.querySelector('dialog.fm3-view-dialog[open] .fm3-film')||document.querySelector('foxie-cinema')?.shadowRoot;
  const root=document.querySelector('dialog.fm3-view-dialog[open]');
  const host=root.querySelector('foxie-cinema');
  const buttons=[...root.querySelectorAll('.fm3-film button'),...(host?.querySelectorAll('.fm3-film button')||[])];
  return {arts:buttons.filter(b=>b.dataset.gAction==='jump').length,packs:buttons.filter(b=>b.dataset.browsePack).length,watermark:document.querySelectorAll('.foxie-art-watermark').length};
 });
 assert.equal(feedStrip.watermark,0);
 assert.ok(feedStrip.arts>=2,'feed strip should include feed arts');
 assert.ok(feedStrip.packs>=1,'feed strip should include packs');
 if(shots)await page.screenshot({path:path.join(shots,'feed_viewer_strip_'+width+'.png')});
 await page.evaluate(()=>{
  const host=document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema');
  (host||document).querySelector('[data-browse-pack]')?.click();
 });
 await page.waitForFunction(()=>{
  const host=document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema');
  return !!(host||document).querySelector('[data-pack-frame]');
 });
 await page.waitForTimeout(400);
 const locked=await page.evaluate(()=>{
  const host=document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema');
  const frames=[...(host||document).querySelectorAll('[data-pack-frame]')];
  return {count:frames.length,locked:frames.some(b=>b.querySelector('.m7-thumb-lock,img.pack-native-teaser'))};
 });
 assert.ok(locked.count>=2);
 assert.equal(locked.locked,true);
 if(shots)await page.screenshot({path:path.join(shots,'pack_strip_locked_'+width+'.png')});
 await page.keyboard.press('Escape');
 await page.waitForSelector('dialog.fm3-view-dialog[open]',{state:'hidden'});
 await page.goto(origin+'/#gallery',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('.ob-gallery .fm3-tile');
 await page.locator('.ob-heroes [data-g-action=hero]').nth(0).click();
 await page.waitForTimeout(400);
 const tile=page.locator('.ob-gallery .fm3-tile .fm3-open[data-g-action=view]').first();
 await tile.click();
 await cinemaReady(page);
 const galleryStrip=await page.evaluate(()=>{
  const host=document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema');
  const root=document.querySelector('dialog.fm3-view-dialog[open]');
  const buttons=[...root.querySelectorAll('.fm3-film button'),...(host?.querySelectorAll('.fm3-film button')||[])];
  return {arts:buttons.filter(b=>b.dataset.gAction==='jump').length,packs:buttons.filter(b=>b.dataset.browsePack).length};
 });
 assert.ok(galleryStrip.arts>=1);
 if(shots)await page.screenshot({path:path.join(shots,'gallery_viewer_filter_'+width+'.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS',width,feedStrip,galleryStrip);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
 try{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const width of [390,1366])await run(browser,width);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
