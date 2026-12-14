const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

/** A single order for art and video; the legacy artwork order follows it. */
export function validateOrder(items,videoSlots,order){
 if(!Array.isArray(items)||!Array.isArray(videoSlots)||!Array.isArray(order)||videoSlots.length>8||order.length!==items.length+videoSlots.length)throw Error('invalid_order');
 const arts=new Set(items.map(item=>item.id)),videos=new Set(videoSlots.map(item=>item.id));
 if(arts.size!==items.length||videos.size!==videoSlots.length||[...arts,...videos].some(id=>!uuid.test(id)))throw Error('invalid_order');
 const picked=new Set(),artOrder=[];
 for(const slot of order){
  const valid=slot?.type==='art'?arts.has(slot.id):slot?.type==='video'&&videos.has(slot.id);
  if(!valid)throw Error('invalid_order');
  const k=slot.type+':'+slot.id;
  if(picked.has(k))throw Error('invalid_order');
  picked.add(k);
  if(slot.type==='art')artOrder.push(slot.id);
 }
 return artOrder;
}

/** Never reconstruct a full source from preview metadata. Full playback remains server-authorized. */
export function projectTimeline({artSlides,videoSlides,order,collectionLocked,wholeGate}){
 if(collectionLocked){
  const clips=new Map(videoSlides.map(v=>[v.id,v])),out=[],seen=new Set();
  for(const ref of order??[]){
   const entry=ref.type==='gate'?wholeGate:ref.type==='video'?clips.get(ref.id):null;
   if(entry&&!seen.has(entry)){seen.add(entry);out.push(entry);}
  }
  if(wholeGate&&!seen.has(wholeGate))out.unshift(wholeGate);
  return out;
 }
 const keyedArt=new Map(artSlides.flatMap(item=>item.gate?(item.ids??[]).map(id=>[id,item]):[[item.id,item]]));
 const keyedVideo=new Map(videoSlides.map(item=>[item.id,item]));
 const result=[],used=new Set();
 const append=slide=>{if(slide&&!used.has(slide)){used.add(slide);result.push(slide);}};
 for(const ref of order??[])append((ref.type==='art'?keyedArt:ref.type==='video'?keyedVideo:null)?.get(ref.id));
 // Older collections and stale clients don't drop media on an incomplete order response.
 for(const item of [...artSlides,...videoSlides])append(item);
 return result;
}
