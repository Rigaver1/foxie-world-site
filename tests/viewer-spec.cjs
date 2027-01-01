// Local only. Viewer spec: single art, collection frames, locked blur, loop, keyboard.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
const shots=process.env.FOXIE_SHOTS||'';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const artFile=path.join(root,'assets/showcase',fs.readdirSync(path.join(root,'assets/showcase')).find(x=>x.endsWith('.webp')));
const clearFile=path.join(root,'assets/heroines/ayame.webp');
const arts=[
 {artId:id(101),feedId:id(1),width:500,height:640,title:'Свободный арт',publishedAt:'2026-04-22T12:00:00Z',heroIds:['MIA']},
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Закрытый арт',publishedAt:'2026-04-21T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']},
 {artId:id(103),feedId:id(3),width:500,height:640,title:'Ещё арт',publishedAt:'2026-04-20T12:00:00Z',heroIds:['EMI']}
];
const pack={
 id:id(40),title:'Пляжная коллекция',description:'',count:2,videoCount:1,allows:true,hasClub:true,hasFree:true,
 publishedAt:'2026-04-23T00:00:00Z',heroes:['MIA'],tier:2,likes:4,
 covers:{gallery:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50},default:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50},feed:{path:'asset/'+id(40)+'/'+id(201)+'/cover',x:50,y:50}}
};
function mock(page,state){
 return page.route('**/*',r=>{
  const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
  if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*'};
  const json=data=>r.fulfill({headers,json:data});
  if(r.request().method()==='OPTIONS')return r.fulfill({headers,status:204,body:''});
  const auth=r.request().headers().authorization||'';
  const signed=auth.includes('test-only');
  const tier=signed?state.tier:0;
  if(s.endsWith('/auth/v1/token'))return json({access_token:'test-only',refresh_token:'test-refresh',expires_in:3600});
  if(s.endsWith('/foxie_studio_admins'))return json([]);
  if(s.endsWith('/club/membership'))return json({tier,expiresAt:state.expiresAt});
  if(s.includes('/club-preview')){
   const art=arts.find(x=>s.includes(x.artId));
   const need=art?.clubTier||0;
   if(!signed||tier<need)return r.fulfill({headers,status:403,json:{code:'access'}});
   return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-feed-engagement/summary'))return json({items:arts.map(a=>({postId:a.feedId,likes:a.feedId===id(1)?1:0,studioStart:a.feedId===id(1)?239:0,comments:2,liked:false}))});
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-studio-art/living-feed')||s.endsWith('/foxie-studio-art/gallery')||s.includes('/foxie-studio-art/gallery?'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&(s.endsWith('/preview')||s.endsWith('/teaser')))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s))return json(arts.find(x=>s.endsWith(x.artId))||arts[0]);
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[pack]});
  if(s.includes('/foxie-gallery-packs/detail/'))return json({...pack,comments:[],liked:false,timeline:[{type:'art',id:id(201)},{type:'art',id:id(202)},{type:'video',id:id(301)}],videoSlots:[{id:id(301),access:'vip'}],entries:[
   {allowed:true,id:id(201),tier:0,title:'Открытый кадр',shot:'asset/'+pack.id+'/'+id(201)+'/image'},
   {allowed:tier>=2,id:id(202),tier:2,title:'Закрытый кадр',shot:tier>=2?'asset/'+pack.id+'/'+id(202)+'/image':'asset/'+pack.id+'/'+id(202)+'/teaser'}
  ]});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image')&&s.includes(id(202))&&tier<2)return r.fulfill({headers,status:403,json:{error:'access'}});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image'))return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
  if(s.includes('/foxie-gallery-packs/asset/'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-video-public/collection'))return json({items:[{id:id(301),packId:pack.id,access:'vip',status:'published',poster:'https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+id(301)+'/poster.webp',teaser:'https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+id(301)+'/poster.webp'}]});
  if(s.endsWith('/foxie-video-public/list'))return json({items:[]});
  if(s.includes('studio-video/preview/'))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  return r.fulfill({headers,status:404,body:''});
 });
}
async function ready(page){
 await page.waitForSelector('.viewer.on.ui',{timeout:20000});
 await page.waitForFunction(()=>document.querySelector('.viewer.on .art.show'));
}
async function chrome(page){
 await page.evaluate(()=>{const v=document.querySelector('.viewer.on'); if(!v)return; v.classList.remove('idle'); v.classList.add('ui','bar');});
 await page.waitForTimeout(500);
}
async function info(page){
 return page.evaluate(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  const bg=art?getComputedStyle(art).backgroundImage:'';
  const filter=art?getComputedStyle(art).filter:'';
  return {
   title:v?.querySelector('#v-ttl h2')?.textContent||'',
   sub:v?.querySelector('#v-ttl p')?.textContent||'',
   cnt:v?.querySelector('#v-cnt')?.textContent||'',
   strip:v?.querySelector('#v-strip')?.children.length||0,
   stripHidden:v?.querySelector('#v-strip')?.classList.contains('hide')||getComputedStyle(v?.querySelector('#v-strip')).display==='none',
   packs:v?.querySelector('#v-ps')?.children.length||0,
   locked:!!v?.classList.contains('frame-locked'),
   blur:/blur\(/.test(filter),
   buy:!!v?.querySelector('#v-buy')&&!v.querySelector('#v-lock')?.hidden,
   card:!!v?.querySelector('.lfull'),
   likes:v?.querySelector('#v-lk')?.textContent||'',
   bg,filter,
   size:art?getComputedStyle(art).backgroundSize:'',
   intro:v?.querySelector('#v-hello')?.textContent||'',
   music:!!v?.classList.contains('music')
  };
 });
}
async function run(browser,width,height){
 const state={tier:0,expiresAt:new Date(Date.now()+20*86400000).toISOString()};
 const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 page.setDefaultTimeout(25000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await mock(page,state);
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000}).catch(()=>{});
 await page.waitForSelector('#lf2 [data-studio-art-id="'+arts[0].artId+'"] a.lf-image');
 assert.equal(await page.locator('.fsap-public-grid').count(),0,'feed must not show the duplicate studio grid');
 await page.locator('#lf2 [data-studio-art-id="'+arts[0].artId+'"] a.lf-image').click();
 await ready(page);
 let view=await info(page);
 assert.equal(view.intro,'');
 assert.equal(view.music,false);
 assert.doesNotMatch(view.sub,/пак|Пак|1 арт/i);
 assert.match(view.sub,/Мия/);
 assert.equal(view.stripHidden,true);
 assert.equal(view.card,false);
 assert.match(view.cnt,/\/\s*4|\/ 4/);
 assert.match(view.likes,/240/);
 if(width<=600)assert.equal(view.size,'cover');
 else assert.equal(view.size,'contain');
 await chrome(page);
 if(shots)await page.screenshot({path:path.join(shots,width<700?'single_art_phone_390.png':'single_art_desktop_1440.png')});
 await page.keyboard.press('ArrowRight');
 await page.waitForTimeout(400);
 view=await info(page);
 assert.equal(view.locked,true,'keyboard must land on the locked art');
 assert.equal(view.blur,true);
 assert.equal(view.buy,true);
 assert.equal(view.card,false);
 assert.match(view.sub+view.title,/Закрытый|Premium|Мия/);
 await chrome(page);
 if(shots&&width<700)await page.screenshot({path:path.join(shots,'locked_art_fullscreen_blur_390.png')});
 await page.locator('.viewer #v-buy').click();
 await page.waitForSelector('#foxie-account-dlg[open]',{timeout:5000});
 await page.keyboard.press('Escape');
 await page.waitForSelector('#foxie-account-dlg[open]',{state:'hidden'}).catch(()=>{});
 await page.evaluate(()=>document.getElementById('foxie-account-dlg')?.close());
 const start=await info(page);
 let wrapped=false;
 for(let n=0;n<12;n++){
  await page.locator('.viewer #v-nx').click();
  await page.waitForTimeout(350);
  view=await info(page);
  if(view.title===start.title&&view.cnt===start.cnt&&view.sub===start.sub){wrapped=true;break;}
 }
 assert.equal(wrapped,true,'last item must loop back to the same place');
 await chrome(page);
 if(shots&&width<700)await page.screenshot({path:path.join(shots,'loop_last_to_first_390.png')});
 if(shots&&width>1000)await page.screenshot({path:path.join(shots,'nav_keyboard_arrow_1440.png')});
 await page.keyboard.press('Escape');
 await page.waitForSelector('.viewer.on',{state:'hidden',timeout:3000});

 await page.locator('[data-popen="'+pack.id+'"]').first().click();
 await ready(page);
 await page.waitForFunction(()=>document.querySelector('#v-strip')?.children.length>=2);
 view=await info(page);
 assert.match(view.sub,/Коллекция/);
 assert.doesNotMatch(view.sub,/пак/i);
 assert.ok(view.strip>=3,'collection strip includes locked frame and video');
 assert.match(view.cnt,/\/\s*3|\/ 3/);
 await chrome(page);
 if(shots&&width<700)await page.screenshot({path:path.join(shots,'collection_frame_strip_390.png')});
 await page.locator('.viewer #v-nx').click();
 await page.waitForTimeout(400);
 view=await info(page);
 assert.equal(view.locked,true,'locked collection frame stays in the sequence');
 assert.equal(view.blur,true);
 await page.keyboard.press('Escape');
 await page.waitForSelector('.viewer.on',{state:'hidden',timeout:3000});

 await page.goto(origin+'/#gallery',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000}).catch(()=>{});
 await page.waitForSelector('.ob-gallery .fm3-tile, [data-studio-art-id]');
 const hero=page.locator('.ob-heroes [data-g-action=hero]').filter({hasText:'Мия'});
 if(await hero.count())await hero.first().click();
 await page.waitForTimeout(400);
 const tile=page.locator('.ob-gallery .fm3-tile .fm3-open, .ob-gallery [data-g-action=view]').first();
 if(await tile.count()){
  await tile.click();
  await ready(page);
  view=await info(page);
  assert.ok(view.packs>=1);
  await chrome(page);
  if(shots&&width<700)await page.screenshot({path:path.join(shots,'bottom_strip_gallery_filter_390.png')});
  await page.keyboard.press('Escape');
 }

 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>sessionStorage.setItem('foxie.auth.tab.v1','fixture-refresh'));
 state.tier=0;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn?.());
 await page.locator('#lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-locked-link, #lf2 [data-studio-art-id="'+arts[1].artId+'"] a.lf-image').first().click();
 await ready(page);
 view=await info(page);
 assert.equal(view.locked,true);
 await page.evaluate(()=>document.getElementById('foxie-account-dlg')?.close());

 state.tier=2;
 await page.evaluate(()=>window.dispatchEvent(new Event('foxie:club-access-changed')));
 await page.waitForTimeout(800);
 view=await info(page);
 assert.equal(view.locked,false,'premium subscriber sees the same art without blur');
 assert.equal(view.blur,false);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,height);
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
 try{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  await run(browser,390,844);
  await run(browser,1440,900);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
