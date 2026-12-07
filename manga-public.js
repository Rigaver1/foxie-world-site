/* One published chapter identity for the catalog and Home. No draft or page bytes. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.foxieMangaPublication=api;
})(typeof globalThis==='object'?globalThis:this,()=>{
 'use strict';
 const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 const id=value=>typeof value==='string'&&uuid.test(value)?value.toLowerCase():null;
 const tiers=['','Basic','Premium','VIP'];
 const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const text=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s);
 function chapter(raw,now=Date.now()){
  if(!raw||raw.type!=='chapter'||typeof raw.feedId!=='string'||!uuid.test(raw.feedId)
   ||typeof raw.chapterId!=='string'||!uuid.test(raw.chapterId)||!text(raw.title,120)||!text(raw.series,120)
   ||!int(raw.release,1,2147483647)||!int(raw.volume,1,2147483647)||!int(raw.number,1,2147483647)
   ||!int(raw.minimumTier,0,3)||!int(raw.pageCount,1,2147483647)||!int(raw.freePages,0,raw.pageCount)
   ||typeof raw.publishedAt!=='string')return null;
  const date=Date.parse(raw.publishedAt);
  if(!Number.isFinite(date)||date>now)return null;
  const chapterId=raw.chapterId.toLowerCase(),tier=tiers[raw.minimumTier];
  return Object.freeze({chapterId,coverId:typeof raw.coverId==='string'&&uuid.test(raw.coverId)?raw.coverId.toLowerCase():null,feedId:raw.feedId.toLowerCase(),release:raw.release,title:raw.title.trim(),
   series:raw.series.trim(),seriesId:id(raw.seriesId),volumeId:id(raw.volumeId),
   volumeTitle:text(raw.volumeTitle,120)?raw.volumeTitle.trim():null,volume:raw.volume,number:raw.number,date,tier,minimumTier:raw.minimumTier,
   pageCount:raw.pageCount,freePages:raw.freePages,label:'Манга · глава '+raw.number,
   action:!tier?'Читать':raw.freePages?'Читать фрагмент':'Открыть главу',href:'#manga-chapter-'+chapterId});
 }
 function chapters(rows,now=Date.now()){
  const byChapter=new Map(),usedFeed=new Set();
  for(const item of Array.isArray(rows)?rows:[]){
   const row=chapter(item,now);if(!row)continue;
   const old=byChapter.get(row.chapterId);
   if(!old||row.release>old.release)byChapter.set(row.chapterId,row);
  }
  return [...byChapter.values()].sort((a,b)=>b.date-a.date||b.feedId.localeCompare(a.feedId))
   .filter(row=>{if(usedFeed.has(row.feedId))return false;usedFeed.add(row.feedId);return true;});
 }
 function coverUrl(row){
  if(typeof row?.chapterId!=='string'||!uuid.test(row.chapterId)||typeof row.coverId!=='string'||!uuid.test(row.coverId))return '';
  return 'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/manga/chapters/'+row.chapterId.toLowerCase()+'/cover/'+row.coverId.toLowerCase();
 }
 function editions(rows,{query='',kind='Все',access='Все тайтлы',sort='По каталогу'}={}){
  if(!['Все','Манга','Серии'].includes(kind)||!['Все тайтлы','Бесплатные','Платные'].includes(access))return [];
  const needle=String(query).trim().toLocaleLowerCase('ru'), bySeries=new Map();
  for(const row of rows){
   if(!row.seriesId||!row.volumeId)continue;
   if(!bySeries.has(row.seriesId))bySeries.set(row.seriesId,[]);
   bySeries.get(row.seriesId).push(row);
  }
  const out=[];
  for(const [id,items] of bySeries){
   if(kind==='Серии'&&items.length<2)continue;
   const byVolume=new Map();
   for(const c of items){
    if(access==='Платные'&&!c.tier||access==='Бесплатные'&&c.tier)continue;
    if(needle&&![c.series,c.title,c.volumeTitle,'том '+c.volume,'глава '+c.number].some(t=>(t||'').toLocaleLowerCase('ru').includes(needle)))continue;
    if(!byVolume.has(c.volumeId))byVolume.set(c.volumeId,{id:c.volumeId,title:c.volumeTitle||'Том '+c.volume,number:c.volume,chapters:[]});
    byVolume.get(c.volumeId).chapters.push(c);
   }
   if(!byVolume.size)continue;
   const volumes=[...byVolume.values()].sort((a,b)=>a.number-b.number||a.id.localeCompare(b.id));
   for(const v of volumes)v.chapters.sort((a,b)=>a.number-b.number||a.chapterId.localeCompare(b.chapterId));
   out.push({id,title:items[0].series,cover:items.find(c=>c.coverId)||null,latest:items[0].date,volumes,count:volumes.reduce((n,v)=>n+v.chapters.length,0)});
  }
  return out.sort((a,b)=>sort==='По названию'?a.title.localeCompare(b.title,'ru')||a.id.localeCompare(b.id):b.latest-a.latest||a.id.localeCompare(b.id));
 }
 return Object.freeze({chapter,chapters,coverUrl,editions});
});
