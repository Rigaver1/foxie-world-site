// Local only. Viewer entitlement, locked slides and pack strip.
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
 {artId:id(102),feedId:id(2),width:500,height:640,title:'Premium арт',publishedAt:'2026-04-21T12:00:00Z',access:'club',clubTier:2,heroIds:['MIA']},
 {artId:id(103),feedId:id(3),width:500,height:640,title:'VIP арт',publishedAt:'2026-04-20T12:00:00Z',access:'club',clubTier:3,heroIds:['EMI']},
 {artId:id(104),feedId:id(4),width:500,height:640,title:'Платный арт',publishedAt:'2026-04-19T12:00:00Z',access:'paid',heroIds:['MIA']}
];
const pack={
 id:id(40),title:'Смешанная коллекция',description:'',count:2,videoCount:0,allows:true,hasClub:true,hasFree:true,
 publishedAt:'2026-04-23T00:00:00Z',heroes:['MIA'],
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
  if(s.includes('/club-preview')||s.includes('/club/artworks/')){
   const art=arts.find(x=>s.includes(x.artId));
   const need=art?.access==='paid'?3:art?.clubTier||0;
   if(!signed||tier<need)return r.fulfill({headers,status:403,json:{code:'access'}});
   return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
  }
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true,clubArt:true,artTeaser:true});
  if(s.endsWith('/foxie-studio-art/living-feed')||s.endsWith('/foxie-studio-art/gallery')||s.includes('/foxie-studio-art/gallery?'))return json({items:arts,nextCursor:null});
  if(s.includes('/foxie-studio-art/artworks/')&&(s.endsWith('/preview')||s.endsWith('/teaser')))return r.fulfill({headers,path:artFile,contentType:'image/webp'});
  if(s.includes('/foxie-studio-art/')&&/\/artworks\/[a-f0-9-]{36}$/.test(s))return json(arts.find(x=>s.endsWith(x.artId))||arts[0]);
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:[pack]});
  if(s.includes('/foxie-gallery-packs/detail/'))return json({...pack,comments:[],likes:0,liked:false,entries:[
   {allowed:true,id:id(201),tier:0,title:'Открытый кадр',shot:'asset/'+pack.id+'/'+id(201)+'/image'},
   {allowed:tier>=2,id:id(202),tier:2,title:'Premium кадр',shot:tier>=2?'asset/'+pack.id+'/'+id(202)+'/image':'asset/'+pack.id+'/'+id(202)+'/teaser'}
  ]});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image')&&s.includes(id(202))&&tier<2)return r.fulfill({headers,status:403,json:{error:'access'}});
  if(s.includes('/foxie-gallery-packs/asset/')&&s.endsWith('/image'))return r.fulfill({headers,path:clearFile,contentType:'image/webp'});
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
 await page.waitForTimeout(700);
}
async function stageInfo(page){
 return page.evaluate(()=>{
  const img=document.querySelector('dialog.fm3-view-dialog[open] .fm3-stage>img');
  const lock=document.querySelector('dialog.fm3-view-dialog[open] .fm3-stage .fm3-lock');
  const filter=img?getComputedStyle(img).filter:'';
  return {src:img?.getAttribute('src')||'',blur:/blur\(/.test(filter)&&filter!=='none',locked:!!lock,label:lock?.textContent||'',counter:document.querySelector('foxie-cinema')?.shadowRoot?.querySelector('#v-cnt')?.textContent||''};
 });
}
async function openFeedArt(page,artId){
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000});
 await page.waitForSelector('#lf2 [data-studio-art-id="'+artId+'"] a.lf-image, #lf2 [data-studio-art-id="'+artId+'"] a.lf-locked-link');
 await page.locator('#lf2 [data-studio-art-id="'+artId+'"] a.lf-image, #lf2 [data-studio-art-id="'+artId+'"] a.lf-locked-link').first().click();
 await cinemaReady(page);
}
async function signIn(page){
 await page.evaluate(()=>sessionStorage.setItem('foxie.auth.tab.v1','fixture-refresh'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn());
}
async function run(browser,width){
 const state={tier:0,expiresAt:new Date(Date.now()+20*86400000).toISOString()};
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 page.setDefaultTimeout(25000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await mock(page,state);
 await openFeedArt(page,arts[0].artId);
 const before=await stageInfo(page);
 assert.equal(before.locked,false);
 await page.keyboard.press('ArrowRight');
 await page.waitForTimeout(500);
 const guestLocked=await stageInfo(page);
 assert.equal(guestLocked.locked,true,'guest swipe must land on the locked art');
 assert.equal(guestLocked.blur,true,'locked stage keeps a light client blur');
 assert.match(guestLocked.src,/\/teaser$/);
 assert.match(guestLocked.label,/Premium/);
 assert.match(guestLocked.counter,/\/\s*5|\/ 5/);
 if(shots&&width===390)await page.screenshot({path:path.join(shots,'guest_locked_slide_390.png')});
 if(shots&&width===1366)await page.screenshot({path:path.join(shots,'guest_locked_slide_1366.png')});
 await page.locator('dialog.fm3-view-dialog[open] [data-locked-open]').last().click();
 await page.waitForSelector('.fm3-access-sheet [data-access-login]');
 await page.waitForTimeout(200);
 if(shots&&width===390)await page.screenshot({path:path.join(shots,'guest_locked_sheet_390.png')});
 await page.evaluate(()=>document.querySelector('[data-access-close]')?.click());
 await page.waitForSelector('.fm3-access-sheet',{state:'detached'});
 await page.evaluate(()=>document.querySelector('foxie-cinema')?.shadowRoot?.querySelector('#v-x')?.click());
 await page.waitForSelector('dialog.fm3-view-dialog[open]',{state:'hidden'});

 await signIn(page);
 state.tier=0;
 await openFeedArt(page,arts[1].artId);
 await page.waitForTimeout(400);
 const member=await stageInfo(page);
 assert.equal(member.locked,true);
 await page.locator('dialog.fm3-view-dialog[open] [data-locked-open]').last().click();
 await page.waitForSelector('[data-access-donut="2"]');
 const donut=await page.locator('[data-access-donut="2"]').textContent();
 assert.match(donut,/Premium/);
 await page.waitForTimeout(200);
 if(shots&&width===390)await page.screenshot({path:path.join(shots,'member_locked_sheet_390.png')});
 await page.evaluate(()=>document.querySelector('[data-access-close]')?.click());
 await page.waitForSelector('.fm3-access-sheet',{state:'detached'});
 await page.evaluate(()=>document.querySelector('foxie-cinema')?.shadowRoot?.querySelector('#v-x')?.click());
 await page.waitForSelector('dialog.fm3-view-dialog[open]',{state:'hidden'});

 state.tier=2;
 await page.evaluate(()=>window.dispatchEvent(new Event('foxie:club-access-changed')));
 await openFeedArt(page,arts[1].artId);
 await page.waitForFunction(()=>document.querySelector('dialog.fm3-view-dialog[open] .fm3-stage>img')?.getAttribute('src')?.startsWith('blob:'));
 const premium=await stageInfo(page);
 if(shots)await page.screenshot({path:path.join(shots,'premium_clear_'+width+'.png')});
 assert.equal(premium.locked,false);
 assert.equal(premium.blur,false,'entitled premium art has no CSS blur');
 assert.match(premium.src,/^blob:/);
 await page.keyboard.press('ArrowRight');
 await page.waitForTimeout(600);
 const vip=await stageInfo(page);
 assert.equal(vip.locked,true);
 assert.equal(vip.blur,true);
 assert.match(vip.label,/VIP/);
 if(shots)await page.screenshot({path:path.join(shots,'premium_vip_locked_'+width+'.png')});
 await page.evaluate(()=>document.querySelector('dialog.fm3-view-dialog[open] foxie-cinema')?.querySelector('[data-browse-pack]')?.click());
 await page.waitForSelector('.fm3-pack-open');
 const opened=await page.locator('.fm3-pack-open').textContent();
 assert.match(opened,/Открыто 2 из 2/);
 if(shots)await page.screenshot({path:path.join(shots,'pack_open_count_'+width+'.png')});
 await page.keyboard.press('Escape');

 state.tier=0;
 await openFeedArt(page,arts[1].artId);
 await page.evaluate(()=>sessionStorage.setItem('foxie.viewer.return.v1',JSON.stringify({hash:'#feed',id:'studio-'+'00000000-0000-4000-8000-000000000102',packId:'',frame:0,locked:true,at:Date.now()})));
 state.tier=2;
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.foxieAccount?.isSignedIn());
 await page.waitForSelector('#fm3-access-toast',{timeout:15000});
 const toast=await page.locator('#fm3-access-toast').textContent();
 assert.match(toast,/Доступ открыт до \d{2}\.\d{2}/);
 if(shots&&width===390)await page.screenshot({path:path.join(shots,'unlock_toast_390.png')});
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
})().catch(e=>{console.error(e);process.exit(1);});
