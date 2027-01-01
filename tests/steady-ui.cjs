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
   const btn=p.locator('[data-roy=pick][data-key="'+plan+'"]').first();
   assert.match(await btn.innerText().then(x=>x.toLowerCase()),/подробнее|посмотреть состав|что входит/);
   await btn.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await p.waitForTimeout(100);
   await btn.evaluate(el=>{
    window.original=el;window.beforeOpen=scrollY;window.fades=[];
    document.addEventListener('animationstart',e=>{
     if(['dialog','foxieRoyalSheet','modal','app'].includes(e.target.id))window.fades.push(e.animationName);
    });
   });
   if(width<941)await btn.tap();else await btn.click();
   const sheet=p.locator(width<941?'#foxieRoyalSheet[open]':'#modal:not([hidden]) #dialog');
   await sheet.locator('[data-fox-club-detail="'+plan+'"]').waitFor();
   await p.waitForTimeout(380);
   assert.deepEqual(await p.evaluate(()=>fades),[]);
   assert(await sheet.evaluate(el=>{
    const css=getComputedStyle(el),back=el.id==='dialog'?getComputedStyle(el.parentElement):getComputedStyle(el,'::backdrop');
    return css.opacity==='1'&&css.backdropFilter==='none'&&back.backdropFilter==='none'&&original.isConnected&&scrollY===beforeOpen;
   }));
   // Simulate the asynchronous access check resolving into both subscription controls.
   const delta=await sheet.evaluate(el=>{
    const host=el.querySelector('[data-fox-club-detail]'),feedback=host.nextElementSibling;
    const verify=host.querySelector('button:not([data-vk-detail=purchase])');
    verify.hidden=true;verify.dataset.vkDetail='loading';
    feedback.textContent='Уточняем доступ…';feedback.dataset.vkAccessState='loading';
    const y=el.querySelector('.fcOffer').getBoundingClientRect().top;
    feedback.textContent='';delete feedback.dataset.vkAccessState;
    for(const n of host.children)n.hidden=false;
    verify.dataset.vkDetail='verify';verify.textContent='Проверить доступ';
    return el.querySelector('.fcOffer').getBoundingClientRect().top-y;
   });
   assert(Math.abs(delta)<1,'Offer shifted by '+delta+'px');
   if(width<941)await sheet.locator('.roy-sheet-close').tap();else await p.keyboard.press('Escape');
   await sheet.waitFor({state:'hidden'});
   assert(await p.evaluate(()=>original.isConnected&&scrollY===beforeOpen));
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
