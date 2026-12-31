// Run from the repository root. All requests stay local.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const origin='https://miafan.ru',root=path.resolve(__dirname,'..');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,u.pathname.slice(1)||'index.html');
  if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
  return r.fulfill({path:file});
 });
 await page.goto(origin+'/#club',{waitUntil:'domcontentloaded'});
 await page.locator('#noir-shell #dock').waitFor();
 const shot=async label=>{if(process.env.NOIR_SHOTS)await page.screenshot({path:path.join(process.env.NOIR_SHOTS,label+'.png')})};
 const link=(name,mobile)=>page.locator('#noir-shell '+(mobile?'#dock':'.left nav')+' [data-a="'+name+'"]');
 await page.locator('#app h1').first().waitFor();
 for(const width of [320,390,760,761,915,916,1060,1061,1190,1275,1440]){
  await page.setViewportSize({width,height:width<761?844:900});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const result=await page.evaluate(()=>{
   const box=sel=>document.getElementById('noir-shell').shadowRoot.querySelector(sel).getBoundingClientRect();
   const main=document.getElementById('app').getBoundingClientRect(),target=box('#column');
   return [main.x,main.width,target.x,target.width,box('#dock').width,box('header').width,document.documentElement.scrollWidth];
  });
  console.log(width,result);
  assert(Math.abs(result[0]-result[2])<2&&Math.abs(result[1]-result[3])<2);
  assert.equal(result[4]>0,width<=760);
  assert.equal(result[5]>0,width>760);
  assert.equal(await link('club',width<=760).getAttribute('aria-current'),'page');
  if([390,1440].includes(width))await shot('Club-'+width);
  if(width===390){
   await page.evaluate(()=>scrollTo({top:200,behavior:'instant'}));
   await page.locator('#noir-shell .fold').waitFor();
   await link('club',true).click();
   await page.locator('#noir-shell .fold').waitFor({state:'detached'});
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   await page.locator('#noir-shell #mobileHead [data-a=menu]').click();
   await page.locator('#noir-shell #noir-menu[open]').waitFor();
   await page.keyboard.press('Escape');
   await page.locator('#noir-shell #noir-menu[open]').waitFor({state:'detached'});
  }
 }
 await link('menu',false).click();
 await page.locator('#noir-shell #noir-menu[open]').waitFor();
 await page.keyboard.press('Escape');
 await page.locator('#noir-shell #noir-menu[open]').waitFor({state:'detached'});
 await link('home',false).click();
 await page.waitForURL('**/#feed');
 await page.locator('#lf2').waitFor();
 await page.waitForSelector('#lf2 .f26-rail',{state:'attached'});
 assert.equal(await page.locator('#lf2 .f26-rail').isVisible(),false);
 assert(await page.locator('#noir-shell #rail').isVisible());
 await link('gallery',false).click();
 await page.waitForURL('**/#gallery');
 await link('club',false).click();
 await page.waitForURL('**/#club');
 await page.goBack();
 await page.waitForURL('**/#gallery');
 await page.locator('#noir-shell .left [data-a=gallery][aria-current]').waitFor();
 // Exercise every drawer action via visible controls (never set hash to fake the click).
 for(const width of [390,1366]){
  await page.setViewportSize({width,height:844});
  const open=()=>page.locator('#noir-shell '+(width<=760?'#mobileHead':'.left')+' [data-a=menu]').click();
  const drawer=page.locator('#noir-shell #noir-menu');
  await open();await drawer.waitFor();await shot('Drawer-'+width);
  assert.equal(await drawer.locator('[data-a=studio]').isVisible(),false);
  await page.keyboard.press('Escape');
  for(const name of ['profile','characters','profile-library','profile-favorites','profile-reading','info-notifications','profile-settings','info-about','info-support','info-rules','info-privacy']){
   await open();await drawer.locator('[data-a="'+name+'"]').click();
   await page.waitForURL('**/#'+name);await drawer.waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.querySelector('#app')?.innerText.trim().length>0);
   assert.equal(await page.locator('html').getAttribute('data-noir')!==null,true);
   console.log('PASS menu',width,name);
  }
  await open();await drawer.locator('[data-a=close-menu]').click();await drawer.waitFor({state:'hidden'});
 }
 await page.route('**/app/styles/noir.css*',r=>r.abort());
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('body>header').waitFor();
 assert.equal(await page.locator('#noir-shell').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS Noir shell');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
