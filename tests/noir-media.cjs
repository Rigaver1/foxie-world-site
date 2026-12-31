// Local only. No account credentials or live writes. Run from repository root.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const origin='https://miafan.ru',root=process.cwd();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const assets=fs.readdirSync('assets/showcase').filter(x=>x.endsWith('.webp')).sort();
const art=n=>({artId:id(n+100),feedId:id(n),width:500,height:640,title:'Иллюстрация '+n,
 publishedAt:'2026-04-'+(22-n)+'T12:00:00Z',access:n===1?'club':'free',clubTier:n===1?2:null,heroIds:['MIA']});
function pack(n){
 const cover={path:'asset/'+id(n)+'/'+id(n)+'/cover',x:50,y:50,clear:true};
 return {id:id(n),title:['Ночная коллекция','Закат','Северное сияние','Вечерний свет','На прогулке','Зимняя сказка'][n-31],
  description:'',count:3,videoCount:0,allows:true,hasFree:true,hasClub:n===32,publishedAt:'2026-05-0'+(37-n)+'T00:00:00Z',
  covers:{gallery:cover,default:cover,feed:cover},heroes:['MIA'],entries:[]};
}
const packs=Array.from({length:6},(_,i)=>pack(i+31));
async function run(browser,width){
 const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',isMobile:width<761,hasTouch:width<761});
 const errors=[],requested=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
  if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
  requested.push(s);
  const headers={'access-control-allow-origin':origin},json=data=>r.fulfill({headers,json:data});
  if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true});
  if(s.endsWith('/foxie-studio-art/living-feed'))return json({items:[art(1),art(2)],nextCursor:null});
  if(s.endsWith('/foxie-gallery-packs/list'))return json({items:packs});
  if(s.endsWith('/gallery')||s.endsWith('/foxie-video-public/list'))return json({items:[],nextCursor:null});
  if(s.includes('/foxie-gallery-packs/detail/')){
   const pack=packs.find(x=>s.endsWith(x.id));
   return json({...pack,entries:packs.slice(0,3).map(x=>({allowed:true,id:x.id,tier:0,title:x.title,shot:x.covers.gallery.path}))});
  }
  if(s.includes('/foxie-gallery-packs/asset/')||s.endsWith('/preview')){
   const index=packs.findIndex(x=>s.includes(x.id));
   return r.fulfill({headers,path:'assets/showcase/'+assets[Math.max(0,index)%assets.length]});
  }
  return r.abort();
 });
 const $=s=>page.locator(s);
 const shot=async label=>{if(process.env.NOIR_SHOTS)await page.screenshot({path:path.join(process.env.NOIR_SHOTS,label+'-'+width+'.png')})};
 await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded'});
 await $('.lf-stream .lf-type-collection').first().waitFor();
 await $('#foxie-startup').waitFor({state:'hidden'});
 await page.waitForTimeout(500);
 assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');
 assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e,'::before').display),'none');
 assert.equal(await page.locator('#lf2').evaluate(e=>getComputedStyle(e,'::before').display),'none');
 await shot('Feed');
 await $('.noir-toggle').click();
 await $('#noir-tools .mn-strip').waitFor();
 await $('.noir-toggle').click();
 await $('.noir-tabs [data-v="Эксклюзив"]').click();
 await $('.lf-stream [data-studio-art-id="'+id(101)+'"]').waitFor();
 assert.equal(await $('.lf-stream [data-lf-post]').count(),2);
 assert(!requested.some(x=>x.includes(id(101))&&x.endsWith('/preview')));
 assert(await $('.lf-stream [data-studio-art-id="'+id(101)+'"] .lf-media img').evaluateAll(nodes=>nodes.every(img=>img.classList.contains('lf-locked-preview')&&new URL(img.src).pathname.endsWith('/teaser'))));
 await $('.noir-tabs [data-v="Подписки"]').click();
 await $('.noir-tabs [data-v="Подписки"][aria-pressed=true]').waitFor();
 await $('.noir-tabs [data-v="Новое"]').click();
 await $('#noir-shell '+(width<=760?'#dock':'.left')+' [data-a=gallery]').click();
 await $('.ob-stream .fm3-tile').first().waitFor();
 await $('button[data-g-action=mode][data-id=two]').click();
 await $('.ob-two').waitFor();
 assert.equal(await $('.ob-stream').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),2);
 await $('button[data-g-action=mode][data-id=three]').click();
 await $('.ob-three').waitFor();
 assert.equal(await $('.ob-stream').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),3);
 await $('.ob-tabs [data-id=exclusive]').click();
 assert.equal(await $('[data-noir-total]').textContent(),'1');
 await $('.ob-tabs [data-id=new]').click();
 await $('.ob-heroes [data-g-action=hero]').first().click();
 await $('.ob-heroes [data-g-action=hero]').nth(1).click({modifiers:['Shift']});
 await $('.ob-heroes [data-g-action=all-heroes]').click();
 await $('.ob-heroes [data-g-action=all-heroes][aria-pressed=true]').waitFor();
 await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await $('.ob-stream img').first().waitFor();
 await page.waitForTimeout(500);await shot('Gallery');
 const tile=$('.ob-stream [data-popen]').first();
 await tile.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 const y=await page.evaluate(()=>scrollY);
 await tile.click();await page.waitForTimeout(500);
 await $('.fm3-collection-view.noir-viewer[open] .fm3-stage img').waitFor();
 await page.waitForTimeout(500);await shot('Viewer');
 await page.keyboard.press('ArrowRight');
 await $('.fm3-film [data-pframe="1"][aria-current=true]').waitFor();
 await page.keyboard.press('Escape');
 await $('.fm3-collection-view[open]').waitFor({state:'hidden'});
 await page.waitForFunction(y=>Math.abs(window.scrollY-y)<3,y);
 assert.deepEqual(errors,[]);
 console.log('PASS',width,'feed modes, locked art, columns, gallery filters, viewer, scroll return');
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{for(const width of [390,1366])await run(browser,width)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
