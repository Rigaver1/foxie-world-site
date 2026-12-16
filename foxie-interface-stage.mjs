const profiles=['mia','emi','akane','rin','yuna','ayame','alice','si'];
export const isStageSlot=slot=>typeof slot==='string'&&slot.startsWith('characters.stage.')&&profiles.includes(slot.slice('characters.stage.'.length));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const finite=(v,f)=>Number.isFinite(v)?v:f;
export function stageBox(source,frame,view={}){
 const x=clamp(finite(view.x,.5),0,1),y=clamp(finite(view.y,.5),0,1);
 const zoom=clamp(finite(view.zoom,4.6),1,5);
 const scale=.5+(zoom-1)/8;
 const f=Math.min(frame.width/source.width,frame.height/source.height)*scale;
 const w=source.width*f,h=source.height*f;
 return {x:(frame.width-w)*x,y:(frame.height-h)*y,width:w,height:h};
}
export function makeStageSession(size){
 const views={};
 const raw=d=>views[d]??{x:.5,y:.5,zoom:4.6};
 const position=(d,x,y,zoom=raw(d).zoom)=>views[d]={x:clamp(finite(x,.5),0,1),y:clamp(finite(y,.5),0,1),zoom:clamp(finite(zoom,4.6),1,5)};
 return {size,view:d=>({...raw(d)}),position,reset:d=>delete views[d],
 zoom:(d,zoom)=>position(d,raw(d).x,raw(d).y,zoom),
 drag:(d,dx,dy,w,h)=>position(d,raw(d).x+dx/w,raw(d).y+dy/h),
 save:()=>Object.fromEntries(['desktop','mobile'].map(d=>[d,{...raw(d)}]))};
}
export function checkStageSource(doc,image){
 const c=doc.createElement('canvas');c.width=c.height=64;
 const ctx=c.getContext('2d',{alpha:true,willReadFrequently:true});
 if(!ctx)throw Error('Не удалось проверить прозрачность файла.');
 ctx.drawImage(image,0,0,64,64);
 const pixels=ctx.getImageData(0,0,64,64).data;
 let clear=0,painted=0;
 for(let i=3;i<pixels.length;i+=4){if(pixels[i]<16)clear++;else if(pixels[i]>80)painted++;}
 if(clear<4||painted<4)throw Error('Нужен PNG или WebP с вырезанной фигурой и прозрачным фоном.');
}
export function drawStage(canvas,image,view){
 const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Кадр недоступен');
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';
 const rect=stageBox(image,canvas,view);
 ctx.drawImage(image,rect.x,rect.y,rect.width,rect.height);
}
