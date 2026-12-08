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
 return null;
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
