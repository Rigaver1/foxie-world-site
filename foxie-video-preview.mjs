const MAX=500*1024;
const MAX_POSTER=256*1024;
const MAX_POSTER_SIDE=1440;
const webp=(canvas,quality)=>new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));

async function makePoster(video,w,h){
 const frame=document.createElement('canvas');
 try{
  for(const maxSide of [MAX_POSTER_SIDE,1200,960,768,576,384]){
   const scale=Math.min(1,maxSide/Math.max(w,h));
   const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
   if(frame.width===width&&frame.height===height&&maxSide!==MAX_POSTER_SIDE)continue;
   frame.width=width;frame.height=height;
   const ctx=frame.getContext('2d',{alpha:false});
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(video,0,0,width,height);
   for(const quality of [.91,.84,.77]){
    const blob=await webp(frame,quality);
    if(!blob?.size||blob.type!=='image/webp')throw Error('Не удалось подготовить кадр для обложки.');
    if(blob.size<=MAX_POSTER)return blob;
   }
  }
  throw Error('Не удалось сохранить обложку в пределах 256 КБ.');
 }finally{frame.width=frame.height=0;}
}
export async function makeUploadedPoster(file,w,h){
 if(!file?.size||file.size>12*1024*1024||!/^image\/(?:png|jpeg|webp)$/.test(file.type))
   throw Error('Для обложки выбери JPG, PNG или WebP до 12 МБ.');
 let image;
 try{
  try{image=await createImageBitmap(file);}catch{throw Error('Не удалось открыть выбранную обложку.');}
  if(!image.width||!image.height||Math.max(image.width,image.height)>8192)
   throw Error('Размер обложки не должен превышать 8192 px по стороне.');
  if(!(w>0&&h>0))throw Error('Не удалось определить формат видео.');
  const crop=document.createElement('canvas'),scale=Math.min(1,1440/Math.max(w,h));
  crop.width=Math.max(1,Math.round(w*scale));crop.height=Math.max(1,Math.round(h*scale));
  const ctx=crop.getContext('2d',{alpha:false});
  const zoom=Math.max(crop.width/image.width,crop.height/image.height);
  const dw=image.width*zoom,dh=image.height*zoom;
  ctx.fillStyle='#372446';ctx.fillRect(0,0,crop.width,crop.height);
  ctx.drawImage(image,(crop.width-dw)/2,(crop.height-dh)/2,dw,dh);
  return await makePoster(crop,crop.width,crop.height);
 }finally{image?.close();}
}
function waitFor(element,name,ms){
 return new Promise((ok,fail)=>{
  const finish=err=>{clearTimeout(timer);element.removeEventListener(name,yes);element.removeEventListener('error',no);err?fail(err):ok();};
  const yes=()=>finish();const no=()=>finish(Error('Браузер не смог открыть этот файл.'));
  const timer=setTimeout(()=>finish(Error('Подготовка видео не ответила вовремя.')),ms);
  element.addEventListener(name,yes,{once:true});element.addEventListener('error',no,{once:true});
 });
}
export async function makeCoverPreview(file,{mp4Only=false,blur=false,privatePoster=false,coverFile=null}={}){
 if(coverFile&&(!blur||!privatePoster))throw Error('Эта обложка доступна только для отдельного VIP-видео.');

 if(document.hidden)throw Error('Открой вкладку Studio и оставь её активной.');
 const mime=(mp4Only?['video/mp4;codecs=avc1.42001f','video/mp4']:['video/mp4;codecs=avc1.42001f','video/webm;codecs=vp8','video/webm']).find(t=>globalThis.MediaRecorder?.isTypeSupported(t));
 if(!mime||!HTMLCanvasElement.prototype.captureStream)throw Error('Для подготовки тизера открой Studio в современном Chrome или Edge.');
 const source=URL.createObjectURL(file),v=document.createElement('video');let stream,timer,rec;
 v.muted=true;v.playsInline=true;v.preload='auto';
 try{
  const loaded=waitFor(v,'loadeddata',12000);v.src=source;await loaded;
  const {videoWidth:w,videoHeight:h,duration}=v;
  if(!w||!h||w>4096||h>4096||!Number.isFinite(duration)||duration<.25||duration>60)
   throw Error('Нужно видео от 0,25 до 60 секунд, не больше 4096 px по стороне.');
  const size=Math.min(1,384/Math.max(w,h)),canvas=document.createElement('canvas');
  canvas.width=Math.max(2,Math.round(w*size/2)*2);canvas.height=Math.max(2,Math.round(h*size/2)*2);
  const c=canvas.getContext('2d',{alpha:false});
  const low=blur?document.createElement('canvas'):null;
  if(low){const scale=Math.min(1,24/Math.max(w,h));low.width=Math.max(2,Math.round(w*scale));low.height=Math.max(2,Math.round(h*scale));}
  const tiny=low?.getContext('2d',{alpha:false});
  const draw=()=>{
   if(low){tiny.drawImage(v,0,0,low.width,low.height);c.imageSmoothingQuality='high';c.drawImage(low,0,0,canvas.width,canvas.height);}
   else c.drawImage(v,0,0,canvas.width,canvas.height);
  };
  draw();
  // The public VIP poster must only contain the already blurred pixels.
  const firstFrame=coverFile?await makeUploadedPoster(coverFile,w,h):(!low||privatePoster?await makePoster(v,w,h):null);
  const poster=low?await webp(canvas,.78):firstFrame;
  if(!poster||poster.type!=='image/webp')throw Error('Не удалось подготовить кадр для обложки.');
  stream=canvas.captureStream(18);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:570000});
  const chunks=[];
  const recording=new Promise((ok,fail)=>{
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onerror=()=>fail(Error('Не удалось записать короткий тизер.'));
   rec.onstop=()=>ok(new Blob(chunks,{type:rec.mimeType.split(';')[0]}));
  });
  const began=performance.now(),cap=Math.min(3750,1000*duration);
  rec.start();
  try{await v.play();}catch(e){if(rec.state!=='inactive')rec.stop();await recording.catch(()=>{});throw e;}
  timer=setInterval(()=>{
   draw();
   if(v.ended||performance.now()-began>=cap||document.hidden){
    clearInterval(timer);v.pause();if(rec.state!=='inactive')rec.stop();
   }
  },50);
  const preview=await recording;
  if(document.hidden)throw Error('Вкладка была свёрнута. Повтори загрузку, оставив Studio открытой.');
  if(!preview.size||preview.size>MAX)throw Error('Тизер получился больше 500 КБ. Попробуй более короткий ролик.');
  return {preview,poster,sharp:low?firstFrame:null,width:w,height:h};
 }finally{
  clearInterval(timer);if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(x=>x.stop());
  v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(source);
 }
}
