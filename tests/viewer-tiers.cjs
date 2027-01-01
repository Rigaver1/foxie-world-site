// Local only. Tier hierarchy 0..3 and sharp entitled thumbnails.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
const shots=process.env.FOXIE_SHOTS||'';
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const previewFile=path.join(root,'assets/showcase',fs.readdirSync(path.join(root,'assets/showcase')).find(x=>x.endsWith('.webp')));
const clearFile=path.join(root,'assets/heroines/ayame.webp');
const arts=[
 {artId:id(101),feedId:id(1),width:500,height:640,title:'Свободный арт',publishedAt:'2026-04-24T12:00:00Z',heroIds:['MIA']},
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Basic арт',publishedAt:'2026-04-23T12:00:00Z',access:'club',clubTier:1,heroIds:['MIA']},
 {artId:id(103),feedId:id(3),width:500,height:640,title:'Premium арт',publishedAt:'2026-04-22T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']},
 {artId:id(104),feedId:id(4),width:500,height:640,title:'VIP арт',publishedAt:'2026-04-21T12:00:00Z',access:'club',clubTier:3,heroIds:['EMI']}
];
const pack={
 id:id(40),title:'Смешанная коллекция',description:'',count:4,videoCount:0,allows:true,hasClub:true,hasFree:true,
 publishedAt:'2026-04-25T00:00:00Z',heroes:['MIA'],tier:0,likes:1,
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
  if(s.endsWith('/club/membership'))return json({tier:state.tier,expiresAt:state.expiresAt});
  if(s.includes('/club-preview')){
   const art=arts.find(x=>s.includes(x.artId));
   const need=art?.clubTier||0;
   if(!signed||tier<need)return r.fulfill({headers,status:403,json:{code:'access'}});
   return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-studio-art/living-feed')||s.endsWith('/foxie-studio-art/gallery')||s.includes('/foxie-studio-art/gallery?'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&s.endsWith('/preview')){
   const art=arts.find(x=>s.includes(x.artId));
   if(art?.access==='club')return r.fulfill({headers,status:404,json:{error:'missing'}});
   return r.fulfill({headers,path:previewFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-studio-art/artworks/')&&s.endsWith('/teaser'))return r.fulfill({headers,path:previewFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s))return json(arts.find(x=>s.endsWith(x.artId))||arts[0]);
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[pack]});
  if(s.includes('/foxie-gallery-packs/detail/'))return json({...pack,comments:[],liked:false,entries:[
   {allowed:true,id:id(201),tier:0,title:'Свободный',shot:'asset/'+pack.id+'/'+id(201)+'/image'},
   {allowed:tier>=1,id:id(202),tier:1,title:'Basic кадр',shot:tier>=1?'asset/'+pack.id+'/'+id(202)+'/image':'asset/'+pack.id+'/'+id(202)+'/teaser'},
   {allowed:tier>=2,id:id(203),tier:2,title:'Premium кадр',shot:tier>=2?'asset/'+pack.id+'/'+id(203)+'/image':'asset/'+pack.id+'/'+id(203)+'/teaser'},
   {allowed:tier>=3,id:id(204),tier:3,title:'VIP кадр',shot:tier>=3?'asset/'+pack.id+'/'+id(204)+'/image':'asset/'+pack.id+'/'+id(204)+'/teaser'}
  ]});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image')){
   const frame=s.includes(id(202))?1:s.includes(id(203))?2:s.includes(id(204))?3:0;
   if(frame>tier)return r.fulfill({headers,status:403,json:{error:'access'}});
   return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.includes('/foxie-gallery-packs/asset/'))return r.fulfill({headers,path:previewFile,contentType:'image/webp'});
  if(s.endsWith('/foxie-video-public/list'))return json({items:[]});
  if(s.includes('/foxie-feed-engagement/summary'))return json({items:arts.map(a=>({postId:a.feedId,likes:0,studioStart:0,comments:0,liked:false}))});
  return r.fulfill({headers,status:404,body:''});
 });
}
async function signIn(page,tier,state){
 state.tier=tier;
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>sessionStorage.setItem('foxie.auth.tab.v1','fixture-refresh'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn?.());
 await page.waitForFunction(async()=>{
  const t=await window.foxieAccount.clubTier();
  return t===Number(sessionStorage.getItem('foxie.test.tier')||t);
 }).catch(()=>{});
 await page.waitForTimeout(400);
}
async function openArt(page,artId){
 const link=page.locator('#lf2 [data-studio-art-id="'+artId+'"] a.lf-image, #lf2 [data-studio-art-id="'+artId+'"] a.lf-locked-link').first();
 await link.waitFor({state:'attached',timeout:20000});
 await page.evaluate(id=>{
  const a=document.querySelector('#lf2 [data-studio-art-id="'+id+'"] a.lf-image, #lf2 [data-studio-art-id="'+id+'"] a.lf-locked-link');
  a?.scrollIntoView({block:'center'});
  a?.click();
 },artId);
 await page.waitForSelector('.viewer.on',{timeout:20000});
 await page.waitForFunction(()=>document.querySelector('.viewer.on .art.show')||document.querySelector('#v-load.err'),null,{timeout:20000});
 await page.waitForTimeout(300);
}
async function stage(page){
 return page.evaluate(()=>{
  const v=document.querySelector('.viewer.on');
  const art=v?.querySelector('.art.show');
  const bg=art?getComputedStyle(art).backgroundImage:'';
  const filter=art?getComputedStyle(art).filter:'';
  const thumbs=[...(v?.querySelectorAll('#v-ps .p')||[])].map(p=>({
   locked:p.classList.contains('lk'),
   blur:/blur\(/.test(getComputedStyle(p.querySelector('.pg')||p).filter),
   bg:getComputedStyle(p).backgroundImage+(p.querySelector('.pg')?getComputedStyle(p.querySelector('.pg')).backgroundImage:'')
  }));
  return {locked:!!v?.classList.contains('frame-locked'),blur:/blur\(/.test(filter),bg,title:v?.querySelector('#v-ttl h2')?.textContent||'',thumbs,transition:art?getComputedStyle(art).transitionDuration:''};
 });
}
async function checkRank(page,rank){
 for(const art of arts){
  const need=art.clubTier||0;
  if(await page.locator('.viewer.on').count()){
   await page.locator('.viewer #v-x').click({force:true});
   await page.waitForSelector('.viewer.on',{state:'hidden',timeout:4000});
  }
  await openArt(page,art.artId);
  const view=await stage(page);
  const shouldOpen=rank>=need;
  assert.equal(view.locked,!shouldOpen,`rank ${rank} art tier ${need} locked=${view.locked}`);
  if(shouldOpen){
   assert.equal(view.blur,false,`rank ${rank} entitled art tier ${need} must be sharp`);
   if(need>0)assert.match(view.bg,/blob:/,`rank ${rank} entitled club art uses club-preview`);
  }else{
   assert.equal(view.blur,true);
   assert.match(view.bg,/teaser/);
  }
 }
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
 await checkRank(page,0);

 for(const rank of [1,2,3]){
  await signIn(page,rank,state);
  await page.waitForSelector('#lf2 a.lf-image, #lf2 a.lf-locked-link',{timeout:20000,state:'attached'});
  await checkRank(page,rank);
  if(await page.locator('.viewer.on').count()){await page.locator('.viewer #v-x').click({force:true}); await page.waitForSelector('.viewer.on',{state:'hidden',timeout:4000});}
  if(rank===3){
   await openArt(page,arts[1].artId);
   await page.waitForTimeout(500);
   const view=await stage(page);
   const basicThumb=view.thumbs.find(t=>/blob:/.test(t.bg));
   assert.ok(view.thumbs.some(t=>!t.locked&&!t.blur&&/blob:/.test(t.bg)),'VIP bottom strip has a sharp club thumbnail');
   if(shots&&width<700)await page.screenshot({path:path.join(shots,'vip_clear_thumbs_390.png')});
   if(shots&&width>1000)await page.screenshot({path:path.join(shots,'vip_clear_1440.png')});
   await page.locator('.viewer #v-nx').click();
   await page.waitForTimeout(280);
   if(shots&&width>1000)await page.screenshot({path:path.join(shots,'transition_mid_1440.png')});
   await page.keyboard.press('Escape');
  }
  if(rank===2){
   await openArt(page,arts[3].artId);
   const view=await stage(page);
   assert.equal(view.locked,true);
   if(shots&&width<700)await page.screenshot({path:path.join(shots,'premium_vip_locked_390.png')});
   await page.keyboard.press('Escape');
  }
  if(rank===1&&shots&&width<700){
   await openArt(page,arts[1].artId);
   await page.screenshot({path:path.join(shots,'basic_view_390.png')});
   await page.locator('.viewer #v-x').click({force:true});
   await page.waitForSelector('.viewer.on',{state:'hidden',timeout:4000});
  }
  await page.waitForSelector('[data-popen="'+pack.id+'"]',{state:'attached'});
  await page.locator('[data-popen="'+pack.id+'"]').first().click();
  await page.waitForSelector('.viewer.on #v-strip',{timeout:20000});
  await page.waitForFunction(()=>document.querySelector('#v-strip')?.children.length===4,null,{timeout:20000});
  const coll=await page.evaluate(()=>({
   sub:document.querySelector('#v-ttl p')?.textContent||'',
   locked:[...document.querySelectorAll('#v-strip > div')].map(d=>d.classList.contains('tzt')),
   open:(document.querySelector('#v-ttl p')?.textContent||'')
  }));
  const openCount=coll.locked.filter(x=>!x).length;
  assert.equal(openCount,rank+1,'rank '+rank+' opens frames 0..'+rank);
  if(openCount<4)assert.match(coll.sub,new RegExp('открыто '+openCount+' из 4'));
  else assert.doesNotMatch(coll.sub,/открыто/);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>sessionStorage.removeItem('foxie.auth.tab.v1'));
 }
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
