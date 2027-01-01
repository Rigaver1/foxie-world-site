// Local only. Old Mia viewer port: locked feed art stays stable, join button opens access.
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
 {artId:id(101),feedId:id(1),width:500,height:640,title:'Свободный арт',publishedAt:'2026-04-22T12:00:00Z',heroIds:['MIA']},
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Закрытый арт',publishedAt:'2026-04-21T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']}
];
function mock(page){
 return page.route('**/*',r=>{
  const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
  if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*'};
  const json=data=>r.fulfill({headers,json:data});
  if(r.request().method()==='OPTIONS')return r.fulfill({headers,status:204,body:''});
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-studio-art/living-feed')||s.endsWith('/foxie-studio-art/gallery')||s.includes('/foxie-studio-art/gallery?'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&(s.endsWith('/preview')||s.endsWith('/teaser')))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s))return json(arts.find(x=>s.endsWith(x.artId))||arts[0]);
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[]});
  if(s.endsWith('/foxie-video-public/list'))return json({items:[]});
  return r.fulfill({headers,status:404,body:''});
 });
}
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 page.setDefaultTimeout(25000);
 const errors=[],hits=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',req=>{if(/\/teaser|\/preview|club-preview/.test(req.url()))hits.push(req.url());});
 await mock(page);
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000}).catch(()=>{});
 await page.waitForSelector('#lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-locked-link, #lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-image');
 await page.locator('#lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-locked-link, #lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-image').first().click();
 await page.waitForSelector('.viewer.on.lkd',{timeout:20000});
 await page.waitForSelector('.viewer.ui #v-buy',{timeout:20000});
 const before=hits.length;
 await page.waitForTimeout(2500);
 const after=hits.length;
 assert.equal(after,before,'locked preview must not keep re-requesting');
 const cover=await page.locator('.viewer .lfull img').getAttribute('src');
 assert.match(cover,/\/teaser$/);
 await page.locator('.viewer #v-skip').click({timeout:2000}).catch(()=>{});
 await page.waitForSelector('.viewer.ui');
 if(shots)await page.screenshot({path:path.join(shots,'port_locked_'+width+'.png')});
 await page.locator('.viewer #v-llk').click();
 const teaser=page.locator('.viewer .vtz.on');
 if(await teaser.count()){
  await teaser.click();
  await page.waitForTimeout(200);
 }
 await page.locator('.viewer #v-buy').click();
 await page.waitForTimeout(200);
 assert.equal(await page.locator('.viewer .vtz.on').count(),0);
 await page.waitForTimeout(300);
 if(shots&&width===390)await page.screenshot({path:path.join(shots,'port_join_'+width+'.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS',width,'teaserHits',before);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
 try{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const width of [390,1366])await run(browser,width);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
