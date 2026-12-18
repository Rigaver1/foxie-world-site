/* Fixture-only: Playwright, CHROMIUM_PATH optional. No external traffic or account needed. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
async function run(b,width){
 const p=await b.newPage({viewport:{width,height:820},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 const id='10000000-0000-4000-8000-000000000001';
 const prefix='https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+id+'/';
 const row={id,title:'Клип',packId:null,status:'published',access:'vip',width:768,height:1152,poster:prefix+'poster.webp',teaser:prefix+'loop.mp4'};
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),file=u.pathname.slice(1);
  if(!file)return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><meta name="viewport" content="width=device-width"><meta name="foxie-video-release" content="enabled"><link rel="stylesheet" href="/foxie-gallery-packs.css"><main id="app"><div class="foxie-studio-shell"><h1>Studio</h1></div></main>'});
  if(['foxie-video.js','foxie-video-preview.mjs','foxie-gallery-packs.css'].includes(file))return r.fulfill({path:path.join(root,file)});
  if(file.endsWith('public/list'))return r.fulfill({json:{items:[row]},headers:{'access-control-allow-origin':'*'}});
  if(file.endsWith('.webp'))return r.fulfill({path:path.join(root,'design/stage.webp')});
  return r.abort();
 });
 await p.goto('https://miafan.ru/#admin');
 await p.evaluate(row=>{
  window.rank=3;window.calls=[];
  window.foxieAccount={isAdmin:()=>true,isSignedIn:()=>true,clubCurrent:()=>window.rank,galleryPackRequest:async()=>Response.json({packs:[]}),
   studioVideoRequest:async(route,opt)=>{
    window.calls.push(route);
    if(route==='list')return Response.json({items:[row]});
    if(route==='cover'){
     const file=opt.body.get('sharp'),bitmap=await createImageBitmap(file);
     window.saved=[opt.body.get('id'),file.type,bitmap.width,bitmap.height,file.size<=262144,[...opt.body.keys()]];
     return Response.json({saved:true,id:row.id});
    }
    if(route.startsWith('poster?'))return Response.json({url:'https://storage.yandexcloud.net/miafan-studio-private/studio-video/original/'+row.id+'/poster-hd.webp?X-Amz-Expires=60&X-Amz-Signature=fixture'});
    throw Error('Unexpected request');
   }};
 },row);
 await p.addScriptTag({url:'/foxie-video.js'});
 await p.click('[data-fox-video-editor]');await p.getByText('Изменить обложку',{exact:true}).click();
 await p.locator('dialog:last-of-type input').setInputFiles(path.join(root,'design/stage.webp'));
 await p.waitForSelector('.fox-cover-preview:visible');
 assert(await p.evaluate(()=>{const d=document.querySelector('dialog:last-of-type');return d.scrollWidth<=d.clientWidth+1}));
 await p.click('.fox-cover-save');await p.waitForSelector('.fox-cover-save',{state:'detached'});
 assert.deepEqual(await p.evaluate(()=>window.saved),[id,'image/webp',768,1152,true,['id','sharp']]);
 await p.evaluate(()=>{document.querySelector('dialog').close();location.hash='feed'});
 await p.waitForFunction(()=>foxieVideo.records().length);
 for(const route of ['feed','gallery']){
  await p.evaluate(route=>{location.hash=route;document.getElementById('app').innerHTML=foxieVideo.standaloneTile(foxieVideo.records()[0],route)},route);
  await p.waitForSelector('[data-sharp-poster] img:visible');
  assert(await p.evaluate(()=>document.querySelector('[data-sharp-poster] img').naturalWidth>0&&!window.calls.some(k=>k.startsWith('play?'))));
 }
 await p.evaluate(()=>{window.rank=0;dispatchEvent(new Event('foxie:club-session-cleared'))});
 await p.waitForSelector('[data-locked="true"] img[src$="/poster.webp"]');
 assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,'cover-only upload, crop, feed, gallery, logout');
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});try{for(const w of [390,1366])await run(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
