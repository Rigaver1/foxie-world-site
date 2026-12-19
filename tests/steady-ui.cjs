const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const origin='https://miafan.ru';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [390,1366]){
  const p=await browser.newPage({viewport:{width,height:840},isMobile:width<941,hasTouch:width<941});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f='.'+(u.pathname==='/'?'/index.html':u.pathname);
   if(u.origin===origin&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
   return r.abort();
  });
  for(const plan of ['BASIC','PREMIUM']){
   await p.goto(origin+'/#club');await p.reload();
   await p.waitForSelector('#foxie-startup',{state:'hidden',timeout:16000});
   const btn=p.locator('[data-roy=pick][data-key="'+plan+'"]');
   assert.equal(await btn.innerText().then(x=>x.toLowerCase()),'подробнее');
   await btn.evaluate(el=>{window.original=el;window.fades=[];document.addEventListener('animationstart',e=>{
    if(['dialog','foxieRoyalSheet','app'].includes(e.target.id))window.fades.push(e.animationName);
   });el.click()});
   await p.waitForSelector('[data-fox-club-detail="'+plan+'"]');
   await p.waitForTimeout(380);
   assert(await p.evaluate(()=>original.isConnected&&!fades.includes('m7-modal-appear')&&fades.filter(x=>x==='mg-sheet').length<=1));
  }
  if(width>=941){assert.deepEqual(errors,[]);await p.close();console.log('PASS desktop Club');continue;}
  await p.evaluate(()=>location.hash='characters');
  const heart=p.locator('[data-cu-action=favorite],[data-hero-favorite]').first();await heart.waitFor();
  await p.waitForTimeout(500);
  await heart.evaluate(el=>{window.original=el;window.oldValue=el.getAttribute('aria-pressed');el.click()});
  await p.waitForFunction(()=>original.getAttribute('aria-pressed')!==oldValue);
  assert(await p.evaluate(()=>original.isConnected));
  assert.deepEqual(errors,[]);
  console.log('PASS Club, favorite',width);await p.close();
 }
 const p=await browser.newPage();
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<div id="app"><div id="lf2"></div></div>'}));
 await p.goto(origin+'/#feed');
 await p.evaluate(()=>{
  window.route=()=> 'feed';window.reloads=0;window.foxieLivingFeed={serverRefresh:()=>reloads++};
  window.foxieAccount={isSignedIn:()=>true,isAdmin:()=>false,galleryPackRequest:async path=>{
   if(path==='list')return Response.json({items:[]});
   return Response.json(path.endsWith('/like')?{liked:true,likes:7}:{liked:false});
  }};
 });
 await p.addScriptTag({path:'foxie-gallery-packs.js'});
 await p.waitForTimeout(250);
 await p.evaluate(()=>{
  window.reloads=0;
  document.querySelector('#lf2').innerHTML='<button data-fx-pack-like="00000000-0000-4000-8000-000000000001"><span>6</span></button>';
  window.original=document.querySelector('[data-fx-pack-like]');original.click();
 });
 await p.waitForFunction(()=>original.getAttribute('aria-pressed')==='true');
 assert(await p.evaluate(()=>original.isConnected&&original.textContent==='7'&&!reloads));
 console.log('PASS collection reaction');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
