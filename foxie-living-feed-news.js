/* Authenticated Studio writes are separate; Living Feed consumes only public reading DTOs. */
(()=>{
'use strict';
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const heroNames=Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна'});
const CURSOR=/^[A-Za-z0-9_-]{1,160}$/;
let entries=new Map(),cursor=null,visited=new Set(),pending=null,revision=0,error='',inFeed=false, originArt='',originScroll=0;
const here=()=>location.hash==='#feed';
const api=()=>window.foxieStudioPublic;
const refresh=()=>window.foxieLivingFeed?.serverRefresh();
const text=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function dto(row){
 if(row?.type==='news'){
  const publishedAt=Date.parse(row.publishedAt);
  if(!UUID.test(row.newsId||'')||!UUID.test(row.feedId||'')||typeof row.title!=='string'||!row.title.trim()||
     row.title.length>120||!Number.isFinite(publishedAt)||publishedAt>Date.now())return null;
  const author=Object.hasOwn(heroNames,row.author);
  return Object.freeze({id:row.feedId,newsId:row.newsId,publishedAt,title:row.title,
    desc:typeof row.body==='string'?row.body.slice(0,2000):'',type:'Новость',
    author:author?heroNames[row.author]:'FOXIE Studio',authorRole:author?'heroine':'team',
    coverArtId:UUID.test(row.coverArtId||'')?row.coverArtId:null,serverFeed:true,serverKind:'news'});
 }
 if(!row||!UUID.test(row.artId||'')||!UUID.test(row.feedId||'')||typeof row.title!=='string'||!row.title.trim()||row.title.length>120)return null;
 const publishedAt=Date.parse(row.publishedAt);
 if(!Number.isFinite(publishedAt)||publishedAt>Date.now())return null;
 const width=Number(row.width),height=Number(row.height);
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1600||height>1600)return null;
 return Object.freeze({id:row.feedId,artId:row.artId,width,height,publishedAt,title:row.title,
  desc:typeof row.body==='string'?row.body.slice(0,2000):'',type:'Иллюстрация',author:Object.hasOwn(heroNames,row.author)?heroNames[row.author]:'FOXIE Studio',authorRole:Object.hasOwn(heroNames,row.author)?'heroine':'team',locked:row.access==='paid'||row.access==='club',clubTier:row.access==='club'&&[1,2,3].includes(row.clubTier)?row.clubTier:null,serverFeed:true});
}
async function load(reset=false){
 const publicApi=api();
 if(!here()||!publicApi?.active()||!reset&&(!cursor||pending))return;
 const ver=reset?++revision:revision,key=reset?null:cursor,job={};
 pending=job;
 try{
  const result=await (publicApi.livingFeed?publicApi.livingFeed(key):publicApi.list('feed',key));
  if(ver!==revision||!here())return;
  if(!Array.isArray(result?.items))throw Error('Feed DTO');
  const next=reset?new Map():new Map(entries), seenArt=new Set([...next.values()].map(item=>item.artId).filter(Boolean));
  for(const raw of result.items){
   const item=dto(raw);if(!item||next.has(item.id)||item.artId&&seenArt.has(item.artId))continue;
   if(item.artId)seenArt.add(item.artId);next.set(item.id,item);
  }
  if(reset)visited=new Set();
  if(key)visited.add(key);
  cursor=typeof result.nextCursor==='string'&&CURSOR.test(result.nextCursor)&&!visited.has(result.nextCursor)?result.nextCursor:null;
  entries=next;error='';
 }catch{
  if(ver!==revision||!here())return;
  if(reset){entries=new Map();cursor=null;}
  error=reset?'reset':'more';
 }finally{
  if(pending===job){pending=null;if(ver===revision&&here()){
   refresh();
   if(originArt){
    const link=document.querySelector('#lf2 [data-studio-art-id="'+originArt+'"] a');
    if(link){scrollTo(0,originScroll);link.focus({preventScroll:true});originArt='';}
    else if(!error&&cursor)void load(false);
    else if(!error)originArt='';
   }
  }}
 }
}
function enter(){
 if(!here()){if(location.hash!=='#studio-art-'+originArt)originArt='';inFeed=false;revision++;pending=null;error='';entries=new Map();cursor=null;visited=new Set();return;}
 if(!inFeed&&api()?.active()){inFeed=true;void load(true);}
}
function renderCard(post){
 const p=entries.get(post.id);
 if(!p||p!==post)return '';
 if(p.serverKind==='news'){
  const day=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric'}).format(p.publishedAt);
  const image=p.coverArtId?api().previewURL(p.coverArtId):'';
  return `<article class="lf-post lf-type-news" data-lf-post="${p.id}" data-studio-feed-id="${p.id}">
   <header class="lf-author"><div><b>${text(p.author)}</b><small>${text(day)} · Новость</small></div></header>
   ${image?`<div class="lf-media"><a class="lf-image" href="#studio-art-${p.coverArtId}" aria-label="Открыть арт обложки"><img src="${text(image)}" alt="" loading="lazy" decoding="async"></a></div>`:''}
   <div class="lf-copy"><h3>${text(p.title)}</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${text(p.desc)}</p></div>
  </article>`;
 }
 const src=p.locked?'':api().previewURL(p.artId);
 if(!p.locked&&(typeof src!=='string'||!src))return '';
 const art='#studio-art-'+p.artId;
 const day=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric'}).format(p.publishedAt);
 return `<article class="lf-post lf-type-art lf-studio-art" data-lf-post="${p.id}" data-studio-feed-id="${p.id}" data-studio-art-id="${p.artId}">
   <header class="lf-author"><div><b>${text(p.author)}</b><small>${text(day)} · Иллюстрация</small></div></header>
   <div class="lf-media"><a class="lf-image" href="${art}" aria-label="Открыть арт: ${text(p.title)}">
     ${p.locked?'<span class="fsap-locked-card">'+(p.clubTier?'🔒 FOXIE CLUB · '+['','Basic','Premium','VIP'][p.clubTier]:'🔒 Платный арт')+'</span>':`<img src="${text(src)}" alt="${text(p.title)}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async">`}
   </a></div>
   <div class="lf-copy"><h3>${text(p.title)}</h3>${p.desc?`<p>${text(p.desc)}</p>`:''}</div>
 </article>`;
}
window.foxieLivingFeedServer=Object.freeze({
 posts:()=>[...entries.values()],card:renderCard,originArtId:()=>originArt,hasMore:()=>!!cursor&&!error,
 failed:()=>!!error,more:()=>load(false),retry:()=>load(error!=='more')
});
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const link=event.target.closest('#lf2 [data-studio-art-id] a');
 if(!link)return;
 const id=link.closest('[data-studio-art-id]').dataset.studioArtId;
 if(!UUID.test(id))return;
 const mark=()=>{originArt=id;originScroll=scrollY;};
 const viewer=window.foxieGalleryStudio;
 if(!viewer?.open){mark();return;}
 event.preventDefault();
 Promise.resolve(viewer.open(id,link)).catch(()=>false).then(opened=>{
  if(!opened&&here()&&link.isConnected){mark();location.hash='#studio-art-'+id;}
 });
});
api()?.register?.('feed');
window.addEventListener('hashchange',enter);
for(const event of ['foxie:studio-ready','foxie:studio-public-ready'])window.addEventListener(event,enter);
window.addEventListener('foxie:studio-public-change',()=>{if(inFeed)void load(true);});
enter();
})();

