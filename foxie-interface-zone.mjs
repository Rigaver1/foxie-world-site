const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
// Current live container dimensions, not the dimensions of the stored WebP.
export function siteImageFrame(slot,device,viewport){
 if(slot==='home.hero'){
   if(device==='mobile')return {ratio:4/3,width:393,height:294.75,kind:'home-mobile'};
   const v=clamp(Number(viewport)||1348,960,1920);
   const width=.7*Math.min(v,1600);
   const height=337*clamp(v*.0010627,1,1.58)+4.40;
   return {ratio:width/height,width,height,kind:'home-desktop'};
 }
 // Only measured fixed-aspect cover frames. An image in a
 // content-height or contain frame has no single crop ratio.
 const ratios={
  'gallery.hero':[4,3.2],
  'manga.hero':[8/5,8/5],
  'manga.collector':[8/5,16/9],
  'shop.hero':[null,16/9],
  'club.experience.arts':[3/4,3/4],
  'club.experience.chapters':[3/4,3/4],
  'club.experience.collections':[3/4,3/4],
  'club.experience.products':[3/4,3/4]
 };
 const ratio=ratios[slot]?.[device==='mobile'?1:0];
 return ratio?{ratio,kind:'fixed-cover'}:null;
}

export function centeredCover(rect, source, ratio) {
 if(!Number.isFinite(ratio)||ratio<=0)return {...rect};
 const natural=rect.width*source.width/(rect.height*source.height);
 if(natural>ratio){
   const width=rect.width*ratio/natural;
   return {...rect,x:rect.x+(rect.width-width)/2,width};
 }
 const height=rect.height*natural/ratio;
 return {...rect,y:rect.y+(rect.height-height)/2,height};
}
export function projectBox(rect, box) {
 return {x:box.x+rect.x*box.width,y:box.y+rect.y*box.height,width:rect.width*box.width,height:rect.height*box.height};
}
export function imageBox(width,height,canvasWidth,canvasHeight) {
 const k=Math.min(canvasWidth/width,canvasHeight/height);
 const w=width*k,h=height*k;
 return {x:(canvasWidth-w)/2,y:(canvasHeight-h)/2,width:w,height:h};
}
export function frameCenter(rect) {
 return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
}

export function outputFrame(slot, device, preset) {
 const frame=siteImageFrame(slot,device,1348);
 return frame ? {...preset,height:Math.round(preset.width/frame.ratio),frame:2} : {...preset,frame:1};
}
export function publishedFrame(slot,device,preset,frame) {
 return frame===2?outputFrame(slot,device,preset):preset;
}
export function normalizeFrameView(source,target,value={}) {
 const {width:w,height:h}=source, ratio=target.width/target.height;
 const finite=(v,f)=>v===undefined?f:typeof v==='number'&&Number.isFinite(v)?v:NaN;
 if(!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<1||Math.max(w,h)>8192||w*h>40_000_000)throw new RangeError('Invalid source');
 const zoom=clamp(finite(value.zoom,1),1,10);
 const width=Math.min(1,h*ratio/w)/zoom,height=Math.min(1,w/ratio/h)/zoom;
 const x=clamp(finite(value.x,.5),width/2,1-width/2);
 const y=clamp(finite(value.y,target.focusY),height/2,1-height/2);
 if(![x,y,zoom,width,height].every(Number.isFinite)||width<=0||height<=0)throw new TypeError('Invalid frame');
 return {x,y,zoom,rect:{x:x-width/2,y:y-height/2,width,height}};
}
