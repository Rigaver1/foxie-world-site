/* Fixture-only: Playwright, CHROMIUM_PATH optional. No external traffic or account needed. */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
async function run(b,width){
 const p=await b.newPage({viewport:{width,height:820},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
 const id='10000000-0000-4000-8000-000000000001';
 const prefix='https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+id+'/';
 const row={id,title:'Клип',packId:null,status:'published',access:'vip',width:768,height:1152,poster:prefix+'poster.webp',teaser:prefix+'loop.mp4'};
 const clip=Buffer.from(await p.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=144;
  const stream=canvas.captureStream(12),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'}),chunks=[];
  rec.ondataavailable=e=>chunks.push(e.data);
  const done=new Promise(resolve=>rec.onstop=resolve);rec.start();
  for(let i=0;i<6;i++){const ctx=canvas.getContext('2d');ctx.fillStyle=i%2?'purple':'pink';ctx.fillRect(0,0,96,144);await new Promise(r=>setTimeout(r,90));}
  rec.stop();await done;stream.getTracks().forEach(t=>t.stop());
  return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
 }));
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),file=u.pathname.slice(1);
  if(!file)return r.fulfill({contentType:'text/html',body:'<meta charset=utf-8><meta name="viewport" content="width=device-width"><meta name="foxie-video-release" content="enabled"><link rel="stylesheet" href="/foxie-gallery-packs.css"><main id="app"><div class="foxie-studio-shell"><h1>Studio</h1></div></main>'});
  if(['foxie-video.js','foxie-video-preview.mjs','foxie-gallery-packs.css'].includes(file))return r.fulfill({path:path.join(root,file)});
  if(file.endsWith('public/list'))return r.fulfill({json:{items:[row]},headers:{'access-control-allow-origin':'*'}});
  if(file.endsWith('full.mp4'))return r.fulfill({contentType:'video/webm',body:clip});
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
    if(route.startsWith('play?')){
     await new Promise(resolve=>window.release=resolve);
     return Response.json({url:'https://storage.yandexcloud.net/miafan-studio-private/studio-video/original/'+row.id+'/full.mp4?X-Amz-Expires=60&X-Amz-Signature=fixture'});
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
  await p.waitForSelector('.fox-vwait:visible');
  await p.evaluate(()=>{window.release();window.release=null;});
  await p.waitForFunction(()=>{const v=document.querySelector('[data-sharp-video] video');return v&&!v.paused&&!v.hidden&&v.currentTime>0&&document.querySelector('.fox-vwait').hidden});
  assert.equal(await p.locator('[data-sharp-video] video:visible').count(),1);
 }
 await p.evaluate(()=>{
  let dialog,controller;
  window.fm2Gallery={
   openVideo(_,c){controller=c;dialog=document.createElement('dialog');dialog.className='fm3-view-dialog fm3-video-view';document.body.append(dialog);dialog.showModal();return dialog;},
   paintCollection({stage,actions}){dialog.innerHTML='<div style="position:relative;width:220px;height:340px" class="fm3-stage">'+stage+'</div>'+actions;},
   closeCollection(){controller.closed();dialog.remove();}
  };
 });
 for(const block of [false,true]){
  await p.evaluate(block=>{
   const proto=HTMLMediaElement.prototype;window.realPlay??=proto.play;
   proto.play=block?()=>Promise.reject(new DOMException('blocked','NotAllowedError')):window.realPlay;
  },block);
  await p.click('[data-fox-video-open]');
  await p.waitForSelector('dialog .fox-vwait:visible');
  await p.waitForFunction(()=>document.querySelector('.fox-vstill').style.backgroundImage.includes('poster-hd.webp'));
  await p.evaluate(()=>{window.release();window.release=null;});
  if(block){
   await p.waitForFunction(()=>document.querySelector('[data-fox-status]').textContent.includes('Нажми'));
   assert(await p.locator('.fox-vstill').isVisible());
   assert(await p.locator('dialog .fox-vwait').isHidden());
   await p.evaluate(()=>HTMLMediaElement.prototype.play=window.realPlay);
   await p.click('[data-fox-play]');
  }
  await p.waitForFunction(()=>document.querySelector('[data-fox-video-stage]').currentTime>0&&document.querySelector('.fox-vstill').hidden&&document.querySelector('dialog .fox-vwait').hidden);
  await p.evaluate(()=>fm2Gallery.closeCollection());
 }
 await p.evaluate(()=>{window.rank=0;dispatchEvent(new Event('foxie:club-session-cleared'))});
 await p.waitForSelector('[data-locked="true"] img[src$="/poster.webp"]');
 assert.deepEqual(errors,[]);await p.close();console.log('PASS',width,'cover-only upload, crop, loading, feed, gallery, player, blocked autoplay, logout');
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});try{for(const w of [390,1366])await run(b,w)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
