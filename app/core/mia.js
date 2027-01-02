/* FOXIE adapter, then the Mia viewer adapted for single arts and collections. */
(()=>{
'use strict';
const EDGE='https://msrbkztfdemgntujpygh.supabase.co/functions/v1';
const ART=EDGE+'/foxie-studio-art/artworks/';
const PACK=EDGE+'/foxie-gallery-packs/';
const VIDEO=EDGE+'/foxie-video-public/';
const TIER=['','Basic','Premium','VIP'];
const HERO=window.FoxRoster?.names||{MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'};
const S={posts:[],media:[],rank:0,liked:new Set(),pv:{},viewer:{},free:[],pick:{credit:false,unlocked:new Set()}};
const blobs=new Map();
const blobJobs=new Map();
let blobEpoch=0;
async function rememberBlob(key,load){
  if(blobs.has(key))return blobs.get(key);
  if(blobJobs.has(key))return blobJobs.get(key);
  const epoch=blobEpoch;
  const job=(async()=>{
    const blob=await load();
    if(epoch!==blobEpoch)return '';
    if(blobs.has(key))return blobs.get(key);
    const url=URL.createObjectURL(blob);
    blobs.set(key,url);
    return url;
  })().finally(()=>{if(blobJobs.get(key)===job)blobJobs.delete(key);});
  blobJobs.set(key,job);
  return job;
}
const packCache=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plural=(n,a,b,c)=>{const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c;};
const T=k=>({btn_subscribe:'Подписаться',locked_label:'Доступно в'}[k]||k);
const money=()=>'';
let browseItems=[];
let session=null;
let pushed=false;
let scrollY=0;
let opener=null;
function tierNum(value){
  if(value==null||value==='')return null;
  if(typeof value==='string'){
    const key=value.trim().toLowerCase();
    if(key==='basic'||key==='1')return 1;
    if(key==='premium'||key==='2')return 2;
    if(key==='vip'||key==='3')return 3;
    if(key==='0'||key==='free')return 0;
    value=Number(key);
  }
  return [0,1,2,3].includes(value)?value:null;
}
function rankNow(){
  const account=window.foxieAccount;
  if(account?.isSignedIn?.()!==true)return 0;
  const current=tierNum(account.clubCurrent?.());
  if(current!=null)return current;
  const hint=tierNum(account.clubHint?.());
  return hint!=null&&hint>0?hint:0;
}
function refreshRank(){
  S.rank=rankNow();
}
async function ensureRank(){
  refreshRank();
  const account=window.foxieAccount;
  if(account?.isSignedIn?.()===true&&typeof account.clubTier==='function'){
    try{
      const tier=tierNum(account.clubCurrent?.() ?? await account.clubTier());
      if(tier!=null)S.rank=tier;
    }catch{}
  }
  return S.rank;
}
function canOpen(need){
  const tier=tierNum(need)||0;
  return S.rank>=tier;
}
function record(id){
  return window.foxContentRepository?.reader?.('arts',id)||window.foxieGalleryStudio?.record?.(id)||null;
}
function artTier(a){
  if(!a)return 0;
  const club=tierNum(a.clubTier);
  if(a.access==='club'&&club)return club;
  if(a.access==='paid')return 3;
  if(a.serverLocked&&club)return club;
  if(a.serverLocked)return 3;
  return 0;
}
function canReadArt(a){return canOpen(artTier(a))||!!window.foxieRewards?.owns(a?.studioArtId)}
function artLocked(a){return artTier(a)>0;}
function teaserArt(id){return ART+id+'/teaser';}
function previewArt(id){return ART+id+'/preview';}
function packAsset(path){
  if(!path)return '';
  if(/^(https?:|blob:)/.test(path))return path;
  return window.foxiePublicPacks?.asset(path)||PACK+String(path).replace(/^\//,'');
}
function feedRow(a){
  const posts=window.foxieLivingFeedServer?.posts?.()||[];
  const artId=a?.studioArtId||String(a?.id||'').replace(/^studio-/,'');
  return posts.find(p=>p.artId===artId)||null;
}
function heroineOf(src){
  const ids=src?.heroIds||src?.heroineIds||src?.heroes||[];
  return ids.map(id=>HERO[id]|| (typeof id==='string'&&id.length<16?id:'')).filter(Boolean).join(', ');
}
function dateOf(src){
  const raw=src?.publishedAt||src?.date;
  if(!raw)return '';
  const d=new Date(raw);
  return Number.isNaN(d.getTime())?'':d.toLocaleDateString('ru-RU');
}
function postFromArt(a){
  const tier=artTier(a);
  const locked=!canReadArt(a);
  const cover=a.studioArtId?(locked?teaserArt(a.studioArtId):(a.preview||previewArt(a.studioArtId))):(a.preview||a.image||'');
  const feed=feedRow(a);
  return {id:a.id,title:a.title||'Арт',cover_path:cover,image_count:1,tier_rank:tier,tier_name:TIER[tier]||'',price_rub:0,like_count:0,comment_count:0,fox:{kind:'art',art:a,feedId:feed?.id||a.feedId||'',heroine:heroineOf(a)||heroineOf(feed),date:dateOf(feed)||dateOf(a),frames:null}};
}
function postFromPack(p){
  const mixed=!!p.hasFree&&!!p.hasClub;
  const need=tierNum(p.tier)|| (p.hasClub&&!p.hasFree?1:0);
  const locked=!mixed&&(p.allows===false||(!!p.hasClub&&!p.hasFree&&!canOpen(need||1)));
  const tier=locked?Math.max(1,need||1):0;
  const coverPath=p.lockedCover?.path||p.covers?.feed?.path||p.covers?.default?.path||p.covers?.gallery?.path||p.poster?.path||'';
  const cover=packAsset(coverPath);
  const count=(p.count||0)+(p.videoCount||0);
  return {id:'pack:'+(p.packId||p.id),title:p.title||'Коллекция',cover_path:cover,image_count:count,tier_rank:tier,tier_name:TIER[p.tier]||TIER[tier]||'',price_rub:0,like_count:p.likes||0,comment_count:0,fox:{kind:'collection',pack:{...p,id:p.packId||p.id},frames:null}};
}
function setMediaForArt(post){
  S.media=S.media.filter(m=>m.post_id!==post.id);
  S.media.push({post_id:post.id,position:0,preview_path:post.cover_path});
}
function teaserShot(shot){
  const path=String(shot||'');
  if(/\/teaser$/.test(path))return path;
  return path.replace(/\/(image|cover)$/,'/teaser');
}

// Keep public teasers until the account endpoint authorizes this exact frame.
const thumbSelector='[data-mia-preview]';
const previewQueue=new Set(), previewJobs=new Map(),painted=new Map();
let previewVersion=0,previewBusy=0;
function resetPreviews(){
  previewVersion++;
  previewQueue.clear();
  previewJobs.clear();
  for(const [node,restore] of painted)restore();
  painted.clear();
  previewObserver?.disconnect();
}
async function smallPreview(path,version){
  const [,packId,id]=path.split('/');
  const account=window.foxieAccount;
  if(!account?.isSignedIn?.()||!(rankNow()>0||S.rank>0))return;
  const response=await account.galleryPackRequest('asset/'+packId+'/'+id+'/image');
  if(!response.ok||version!==previewVersion)return;
  const blob=await response.blob();
  if(!blob.type.startsWith('image/')||!blob.size||version!==previewVersion)return;
  const image=new Image(),src=URL.createObjectURL(blob);
  try{
    image.src=src;await image.decode();
    if(version!==previewVersion)return;
    const canvas=document.createElement('canvas');
    const scale=Math.min(1,768/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.88));
  }finally{URL.revokeObjectURL(src);}
}
async function paintPreview(node){
  const path=node.dataset.miaPreview,version=previewVersion;
  if(!node.isConnected||painted.has(node)||!/^asset\/[a-f0-9-]{36}\/[a-f0-9-]{36}\//i.test(path))return;
  const key=path.split('/').slice(0,3).join('/');
  let job=previewJobs.get(key);
  if(!job){
    job=smallPreview(path,version);
    previewJobs.set(key,job);
    if(previewJobs.size>40)previewJobs.delete(previewJobs.keys().next().value);
  }
  let blob;
  try{blob=await job;}finally{if(!blob&&previewJobs.get(key)===job)previewJobs.delete(key);}
  if(!blob||version!==previewVersion||!node.isConnected||node.dataset.miaPreview!==path||painted.has(node)||!window.foxieAccount?.isSignedIn?.())return;
  const url=URL.createObjectURL(blob);
  const target=node.querySelector('.pg')||node;
  const img=node.tagName==='IMG',prior=img?node.src:target.style.backgroundImage;
  const parent=node.parentElement,blur=parent?.classList.contains('pack-cover-blurred'),soft=node.hasAttribute('data-soft');
  if(img){
    node.src=url;
    if(blur)parent.classList.remove('pack-cover-blurred');
    if(soft)node.removeAttribute('data-soft');
  }else{
    target.style.backgroundImage='url("'+url+'")';
    node.dataset.ready='1';
  }
  painted.set(node,()=>{
    if(img){
      if(node.src===url)node.src=prior;
      if(blur)parent.classList.add('pack-cover-blurred');
      if(soft)node.setAttribute('data-soft','');
    }else if(target.style.backgroundImage.includes(url))target.style.backgroundImage=prior;
    URL.revokeObjectURL(url);
  });
}
function drainPreviews(){
  while(previewBusy<3&&previewQueue.size){
    const node=previewQueue.values().next().value;
    previewQueue.delete(node);previewBusy++;
    paintPreview(node).catch(()=>{}).finally(()=>{previewBusy--;drainPreviews();});
  }
}
const previewObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting)previewQueue.add(entry.target);
    else previewQueue.delete(entry.target);
  }
  drainPreviews();
},{rootMargin:'90px'}):null;
function watchPreviews(root){
  if(root.nodeType!==1&&root!==document)return;
  const watch=node=>previewObserver?previewObserver.observe(node):previewQueue.add(node);
  if(root.matches?.(thumbSelector))watch(root);
  root.querySelectorAll(thumbSelector).forEach(watch);
  drainPreviews();
}
new MutationObserver(records=>{
  for(const record of records){
    for(const root of record.removedNodes)if(root.nodeType===1&&!root.isConnected){
      const drop=node=>{previewObserver?.unobserve(node);previewQueue.delete(node);painted.get(node)?.();painted.delete(node);};
      if(root.matches(thumbSelector))drop(root);
      root.querySelectorAll(thumbSelector).forEach(drop);
    }
    for(const root of record.addedNodes)if(root.isConnected)watchPreviews(root);
  }
}).observe(document.documentElement,{childList:true,subtree:true});
watchPreviews(document);

async function entitledPackUrl(packId,slide){
  const key=packId+':'+slide.id;
  return rememberBlob(key,async()=>{
    const req=window.foxieAccount?.galleryPackRequest;
    const res=req?await req('asset/'+packId+'/'+slide.id+'/image'):await fetch(PACK+'asset/'+packId+'/'+slide.id+'/image',{credentials:'omit',cache:'no-store'});
    if(!res.ok)throw new Error('frame');
    return res.blob();
  });
}
async function videoPlayUrl(row){
  if(row.access==='free'){
    const res=await fetch(VIDEO+'play?id='+row.id,{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store'});
    if(!res.ok)return '';
    const q=await res.json();
    return typeof q?.url==='string'&&q.url.startsWith('https://storage.yandexcloud.net/')?q.url:'';
  }
  if(S.rank<3||!window.foxieAccount?.studioVideoRequest)return '';
  const res=await window.foxieAccount.studioVideoRequest('play?id='+row.id);
  if(!res.ok)return '';
  const q=await res.json();
  return typeof q?.url==='string'&&q.url.startsWith('https://storage.yandexcloud.net/')?q.url:'';
}
function videoPoster(row){
  const poster=row?.poster||row?.teaser||'';
  if(poster)return poster;
  return row?.id?'https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+row.id+'/poster.webp':'';
}
async function framesForPack(packId,detail){
  const entries=Array.isArray(detail.entries)?detail.entries:[];
  const byId=new Map(entries.map(slide=>[slide.id,slide]));
  let videos;
  const order=Array.isArray(detail.timeline)&&detail.timeline.length?detail.timeline:[
    ...entries.map(slide=>({type:'art',id:slide.id})),
    ...(detail.videoSlots||[]).map(slot=>({type:'video',id:slot.id}))
  ];
  const frames=[];
  const seen=new Set();
  for(const ref of order){
    const key=ref.type+':'+ref.id;
    if(seen.has(key))continue;
    seen.add(key);
    if(ref.type==='video'){
      const poster=videoPoster(ref);
      const frame={url:poster,poster,video:false,locked:false,tier:0};
      frame.resolve=async()=>{
        videos??=window.foxieVideo.collectionSlides(packId);
        const row=(await videos).find(v=>v.id===ref.id);
        if(!row)throw Error('video');
        const locked=row.access!=='free'&&S.rank<3;
        const url=locked?videoPoster(row):await videoPlayUrl(row);
        if(!url)throw Error('video');
        return {url,locked,tier:locked?3:0,video:!locked};
      };
      frames.push(frame);
      continue;
    }
    const slide=byId.get(ref.id);
    if(!slide)continue;
    const tier=tierNum(slide.tier)||0;
    const locked=!canOpen(tier);
    let url='';
    if(locked)url=packAsset(teaserShot(slide.shot))||packAsset(detail.covers?.gallery?.path);
    else if(tier>0||slide.allowed===false){
      url=packAsset(teaserShot(slide.shot))||packAsset(detail.covers?.gallery?.path);
      frames.push({url,poster:url,tier,previewPath:'asset/'+packId+'/'+slide.id+'/image',video:false,locked:false,resolve:async()=>({url:await entitledPackUrl(packId,slide)})});
      continue;
    }else url=packAsset(slide.shot);
    frames.push({url,locked:locked||(!url&&locked),tier,video:false,poster:url});
  }
  if(!frames.length&&detail.lockedCover?.path){
    frames.push({url:packAsset(detail.lockedCover.path),locked:true,tier:Math.max(1,detail.tier||1),video:false,poster:''});
  }
  return frames;
}
async function ensurePack(packId){
  const cacheKey=packId+'@'+S.rank+'@'+(window.foxieAccount?.isSignedIn?.()===true?'1':'0');
  let detail=window.foxiePublicPacks?.detail(packId)||packCache.get(cacheKey);
  if(!detail){
    const req=window.foxieAccount?.galleryPackRequest;
    const res=req?await req('detail/'+packId):await fetch(PACK+'detail/'+packId,{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store'});
    if(!res.ok)throw new Error('pack');
    detail=await res.json();
    packCache.set(cacheKey,detail);
  }
  const post=postFromPack(detail);
  const frames=await framesForPack(packId,detail);
  post.fox.frames=frames;
  post.image_count=frames.length||post.image_count;
  const open=frames.filter(f=>!f.locked).length;
  if(frames.length&&open===0){post.tier_rank=Math.max(1,detail.tier||post.tier_rank||1);post.tier_name=TIER[post.tier_rank]||'';}
  else {post.tier_rank=0;post.tier_name='';}
  const at=S.posts.findIndex(p=>p.id===post.id);
  if(at>=0)S.posts[at]=post;else S.posts.push(post);
  S.media=S.media.filter(m=>m.post_id!==post.id);
  frames.forEach((frame,i)=>S.media.push({post_id:post.id,position:i,preview_path:frame.poster||frame.url,allowed:!frame.locked,tier:frame.tier}));
  S.free=(S.free||[]).filter(f=>f.post_id!==post.id);
  frames.forEach((frame,i)=>{if(!frame.locked&&frame.tier===0)S.free.push({post_id:post.id,position:i});});
  return detail;
}
function pub(path){return path?String(path):'';}
function isLocked(p){
  if(!p)return false;
  if(p.fox?.kind==='collection'){
    const frames=p.fox.frames;
    if(frames?.length)return frames.every(f=>f.locked);
    return !canOpen(p.tier_rank);
  }
  return !canReadArt(p.fox?.art||record(p.id));
}
function frameLocked(post,i){
  const frame=post?.fox?.frames?.[i];
  if(frame)return !!frame.locked;
  return isLocked(post);
}
async function clearArtUrl(a){
  if(!a?.studioArtId)return a?.preview||a?.image||'';
  if(!canReadArt(a))return teaserArt(a.studioArtId);
  if(!artLocked(a))return window.foxieStudioPublic?.previewURL(a.studioArtId)||a.preview||previewArt(a.studioArtId);
  return rememberBlob(a.studioArtId,()=>window.foxieAccount.clubPreview(a.studioArtId,false));
}
async function loadImgs(id){
  const post=S.posts.find(p=>p.id==id);if(!post)throw new Error('missing');
  if(post.fox?.kind==='collection'){
    await ensurePack(post.fox.pack.id);
    const live=S.posts.find(p=>p.id==id)||post;
    return (live.fox.frames||[]).map(f=>f.url);
  }
  const a=post.fox?.art||record(post.id);
  const locked=!canReadArt(a);
  const url=await clearArtUrl(a);
  post.fox.frames=[{url,locked,tier:artTier(a),video:false,poster:url}];
  post.cover_path=locked?teaserArt(a.studioArtId):url;
  return [url];
}
function freeOf(id){return (S.free||[]).filter(f=>f.post_id==id).map(f=>f.position);}
function freeFn(){return Promise.resolve([]);}
function freePlate(){return '';}
function pickBtn(){return '';}
function donutUrl(tier){
  const level={1:4151,2:4152,3:4127}[tier];
  const url=new URL('https://vk.ru/miaemi');
  url.searchParams.set('w','donut_payment-240755451');
  if(level)url.searchParams.set('levelId',String(level));
  return url.href;
}
function saveReturn(){
  if(!session)return;
  try{sessionStorage.setItem('foxie.mia.return.v1',JSON.stringify({id:session.id,frame:window.MiaViewer?.frame?.()||0,hash:location.hash,search:location.search,at:Date.now()}));}catch{}
}
function subscribe(rank){
  const tier=[1,2,3].includes(rank)?rank:3;
  saveReturn();
  if(window.foxieAccount?.isSignedIn?.()!==true){
    window.foxieAccount?.openLogin?.();
    return;
  }
  location.assign(donutUrl(tier));
}
function openViewer(id,start,quick){
  const p=S.posts.find(x=>x.id==id);if(!p)return;
  window.MiaViewer.open(p,loadImgs(p.id),{start:start||0,quick:true});
}
function rememberPosts(posts){
  S.posts=posts;
  S.media=[];
  for(const post of posts)if(post.fox?.kind==='art')setMediaForArt(post);
}
function postsFromBrowse(items){
  const posts=[];
  for(const item of items||[]){
    if(item.kind==='pack'||item.packId){
      const packId=item.packId||String(item.id||'').replace(/^pack-/,'');
      const known=packCache.get(packId+'@'+S.rank+'@'+(window.foxieAccount?.isSignedIn?.()===true?'1':'0'));
      const listed=[...(window.foxieGalleryPacks?.feedRecords?.()||[]),...(window.foxieGalleryPacks?.galleryRecords?.()||[])].find(p=>p.packId===packId);
      posts.push(postFromPack(known||listed||{id:packId,packId,title:item.title,count:item.count||0,videoCount:item.videoCount||0,hasClub:!!item.locked,hasFree:!item.locked,allows:item.locked?false:true,tier:item.tier||0,likes:item.likes||0}));
    }else{
      const a=record(item.id)||item.art;
      if(a)posts.push(postFromArt(a));
    }
  }
  return posts;
}
function sequenceItems(){
  const hash=location.hash||'';
  if(hash.startsWith('#gallery')&&typeof window.foxieGalleryBrowse==='function')return window.foxieGalleryBrowse();
  return window.foxieGalleryStudio?.feedBrowse?.()||browseItems;
}
async function hydrateLikes(posts){
  const ids=[...new Set(posts.filter(p=>p.fox?.kind==='art'&&p.fox.feedId).map(p=>p.fox.feedId))];
  if(!ids.length||!window.foxieAccount?.feedEngagementRequest)return;
  for(let i=0;i<ids.length;i+=30){
    const chunk=ids.slice(i,i+30);
    try{
      const data=await window.foxieAccount.feedEngagementRequest('summary',{ids:chunk});
      for(const row of data?.items||[]){
        const post=posts.find(p=>p.fox?.feedId===row.postId);
        if(!post||!Number.isSafeInteger(row.likes))continue;
        const start=Number.isInteger(row.studioStart)?row.studioStart:0;
        post.like_count=row.likes+start;
        post.comment_count=Number.isSafeInteger(row.comments)?row.comments:0;
        if(row.liked)S.liked.add(post.id);else S.liked.delete(post.id);
      }
    }catch{}
  }
  if(window.MiaViewer?.isOpen())window.MiaViewer.paintBot?.();
}
function viewerHref(post,frame){
  const url=new URL(location.href);
  url.searchParams.delete('art');url.searchParams.delete('pack');url.searchParams.delete('frame');
  if(post?.fox?.kind==='collection'){url.searchParams.set('pack',post.fox.pack.id);url.searchParams.set('frame',String(frame||0));}
  else if(post)url.searchParams.set('art',post.id);
  return url.pathname+url.search+url.hash;
}
function writeHistory(post,frame,replace){
  const href=viewerHref(post,frame);
  if(!pushed&&!replace){history.pushState({foxieViewer:1},'',href);pushed=true;}
  else history.replaceState({foxieViewer:1},'',href);
}
function clearHistory(){
  if(!pushed)return;
  pushed=false;
  const url=new URL(location.href);
  url.searchParams.delete('art');url.searchParams.delete('pack');url.searchParams.delete('frame');
  history.replaceState(history.state,'',url.pathname+url.search+url.hash);
}
async function openFromBrowseReady(start,items){
  preparePublicRank();
  return openFromBrowseNow(start,items);
}
function openFromBrowse(start,items){
  void openFromBrowseReady(start,items);
  return true;
}
function openFromBrowseNow(start,items){
  refreshRank();
  browseItems=items||[];
  const posts=postsFromBrowse(browseItems);
  if(!posts.length)return false;
  rememberPosts(posts);
  const id=posts.some(p=>p.id===start)?start:(posts.find(p=>p.fox?.pack?.id===start)?.id||posts[0].id);
  session={id,items:browseItems,frame:0};
  scrollY=window.scrollY;
  opener=document.activeElement;
  openViewer(id,0,true);
  void hydrateLikes(posts);
  void hydrateThumbs(posts);
  const pack=posts.find(p=>p.id===id&&p.fox?.kind==='collection');
  if(pack)void ensurePack(pack.fox.pack.id).then(()=>{if(window.MiaViewer?.isOpen())window.MiaViewer.reload?.();});
  return true;
}
function preparePublicRank(){
 refreshRank();
 const rank=S.rank;
 void ensureRank().then(next=>{if(next!==rank&&window.MiaViewer?.isOpen())void refreshAccess()});
}
async function openPack(id,items){
  preparePublicRank();
  if(!window.foxiePublicPacks?.detail(id))await window.foxiePublicPacks?.list();
  const list=(items&&items.length)?items:sequenceItems();
  if(list?.length){
    browseItems=list;
    const posts=postsFromBrowse(list);
    rememberPosts(posts);
    session={id:'pack:'+id,items:list,frame:0};
    scrollY=window.scrollY;opener=document.activeElement;
    await ensurePack(id);
    openViewer('pack:'+id,0,true);
    void hydrateLikes(posts);
    void hydrateThumbs(posts);
    return true;
  }
  let listed=(await window.foxiePublicPacks?.list())?.items||[];
  if(!listed.length)try{
    const res=await fetch(PACK+'list',{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store'});
    if(res.ok)listed=(await res.json()).items||[];
  }catch{}
  const detail=await ensurePack(id);
  if(!listed.some(p=>p.id===id))listed.unshift(detail);
  rememberPosts(listed.map(postFromPack));
  session={id:'pack:'+id,items:[],frame:0};
  openViewer('pack:'+id,0,true);
  return true;
}
function forgetBlobPaths(){
  for(const post of S.posts||[]){
    if(String(post.cover_path||'').startsWith('blob:'))post.cover_path='';
    for(const frame of post.fox?.frames||[]){
      if(String(frame.url||'').startsWith('blob:'))frame.url='';
      if(String(frame.poster||'').startsWith('blob:'))frame.poster='';
    }
  }
  for(const media of S.media||[]){
    if(String(media.preview_path||'').startsWith('blob:'))media.preview_path='';
  }
}
function releaseBlobs(){
  blobEpoch++;
  blobJobs.clear();
  for(const url of blobs.values())try{URL.revokeObjectURL(url);}catch{}
  blobs.clear();
  forgetBlobPaths();
  for(const art of document.querySelectorAll('.viewer .art'))art.style.backgroundImage='';
  for(const thumb of document.querySelectorAll('.viewer #v-ps .p, .viewer #v-ps .pg, .viewer #v-strip i, .viewer #v-strip .fr'))thumb.style.backgroundImage='';
}
async function hydrateThumbs(posts){
  const list=posts||[];
  const current=window.MiaViewer?.isOpen?.()?list.findIndex(p=>p.id===session?.id):-1;
  const pick=new Set();
  if(current>=0){pick.add(current);pick.add((current+1)%list.length);pick.add((current-1+list.length)%list.length);}
  else list.slice(0,2).forEach((_,i)=>pick.add(i));
  for(const i of pick){
    const post=list[i];
    if(post?.fox?.kind!=='art')continue;
    const art=post.fox.art;
    if(!art?.studioArtId||!canReadArt(art)||!artLocked(art))continue;
    try{
      const url=await clearArtUrl(art);
      post.cover_path=url;
      if(post.fox.frames?.[0]&&!post.fox.frames[0].locked)post.fox.frames[0].poster=url;
    }catch{}
  }
  if(window.MiaViewer?.isOpen())window.MiaViewer.redrawPacks?.();
}
async function refreshAccess(){
  await ensureRank();
  packCache.clear();
  releaseBlobs();
  if(!window.MiaViewer?.isOpen()||!session)return;
  const frame=window.MiaViewer.frame?.()||0;
  const id=session.id;
  if(session.items?.length){
    const posts=postsFromBrowse(session.items);
    rememberPosts(posts);
    void hydrateLikes(posts);
    void hydrateThumbs(posts);
  }
  const packId=String(id).startsWith('pack:')?String(id).slice(5):null;
  if(packId)try{await ensurePack(packId);}catch{}
  openViewer(id,frame,true);
}
async function toggleLike(postId){
  const post=S.posts.find(p=>p.id==postId);if(!post)return;
  if(post.fox?.kind==='collection'){
    const packId=post.fox.pack.id;
    const btn=document.querySelector('[data-fx-pack-like="'+packId+'"]');
    if(btn){btn.click();setTimeout(()=>{const n=Number(btn.querySelector('span')?.textContent);if(Number.isFinite(n))post.like_count=n;window.MiaViewer?.paintBot?.();},400);}
    return;
  }
  if(!post.fox?.feedId)return;
  if(window.foxieAccount?.isSignedIn?.()!==true){window.foxieAccount?.openLogin?.();return;}
  const liked=!S.liked.has(post.id);
  try{
    const next=await window.foxieAccount.feedEngagementRequest('like',{postId:post.fox.feedId,liked});
    if(!next||next.postId!==post.fox.feedId)return;
    const start=Number.isInteger(next.studioStart)?next.studioStart:0;
    post.like_count=(next.likes||0)+start;
    post.comment_count=Number.isSafeInteger(next.comments)?next.comments:post.comment_count;
    if(next.liked)S.liked.add(post.id);else S.liked.delete(post.id);
  }catch{}
}
function openComments(postId){
  const post=S.posts.find(p=>p.id==postId);if(!post?.fox?.feedId)return;
  document.querySelector('[data-feed-engage-post="'+post.fox.feedId+'"] [data-feed-engage="comments"]')?.click();
}
window.Mia={S,esc,pub,T,money,plural,isLocked,frameLocked,loadImgs,subscribe,openViewer,freeOf,freeFn,freePlate,pickBtn,
  cntText:(p,n)=>n,cntHtml:(p,n)=>esc(n),
  toggleLike,openComments,closeComments:()=>{},
  sbPub:pub,releaseBlobs,tierName:n=>TIER[n]||''};
window.foxieMiaOpen=openFromBrowse;
window.foxieMiaOpenPack=(id,items)=>{void openPack(id,items);return true;};
window.foxieCinemaScreen=()=>{try{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});}catch{}};
window.foxieCinemaToggle=()=>false;
window.foxieMiaSession={
  opened(post,frame){if(session){session.id=post.id;session.frame=frame||0;}writeHistory(post,frame,false);},
  moved(post,frame){if(session){session.id=post.id;session.frame=frame||0;}if(pushed)writeHistory(post,frame,true);},
  closed(){clearHistory();releaseBlobs();const y=scrollY;requestAnimationFrame(()=>window.scrollTo(0,y));try{opener?.focus?.({preventScroll:true});}catch{}},
  back(){if(pushed){pushed=false;history.back();return true;}return false;}
};
for(const name of ['foxie:club-session-cleared','foxie:club-status-confirmed','foxie:club-access-changed','foxie:feed-account-change','foxie:studio-session-change']){
  window.addEventListener(name,()=>{
    resetPreviews();
    const version=previewVersion;
    void refreshAccess().finally(()=>{if(version===previewVersion)watchPreviews(document);});
  });
}
addEventListener('popstate',()=>{
  if(window.MiaViewer?.isOpen()&&history.state?.foxieViewer!==1){
    pushed=false;
    window.MiaViewer.close(true);
  }
});
function bootLink(){
  const q=new URLSearchParams(location.search);
  const art=q.get('art'),pack=q.get('pack'),frame=Math.max(0,Number(q.get('frame')||0)||0);
  if(!art&&!pack)return;
  let tries=0;
  const tick=()=>{
    if(window.MiaViewer?.isOpen())return;
    const items=sequenceItems();
    if(items?.length){
      if(pack)void openPack(pack,items).then(()=>{if(frame)window.MiaViewer?.showFrame?.(frame);});
      else openFromBrowse(art,items);
      return;
    }
    if(tries++<30)setTimeout(tick,400);
  };
  setTimeout(tick,700);
}
function restoreReturn(){
  let memo=null;try{memo=JSON.parse(sessionStorage.getItem('foxie.mia.return.v1')||'null');}catch{}
  if(!memo||Date.now()-memo.at>45*60000)return;
  try{sessionStorage.removeItem('foxie.mia.return.v1');}catch{}
  let tries=0;
  const tick=()=>{
    const items=sequenceItems();
    if(items?.length){
      const pack=String(memo.id||'').startsWith('pack:')?String(memo.id).slice(5):null;
      if(pack)void openPack(pack,items).then(()=>window.MiaViewer?.showFrame?.(memo.frame||0));
      else {openFromBrowse(memo.id,items);if(memo.frame)setTimeout(()=>window.MiaViewer?.showFrame?.(memo.frame),200);}
      return;
    }
    if(tries++<30)setTimeout(tick,400);
  };
  setTimeout(tick,500);
}
refreshRank();
bootLink();
addEventListener('pageshow',restoreReturn);
setTimeout(restoreReturn,900);
})();

// Кинорежим просмотра пака: затемнение, надпись, проявка арта, музыка по нажатию.
(() => {
const DEFV = { enabled: false, style: "none", duration: 6, full: "daily", text: "", text_locked: "", art: null, music_on: false, volume: 40, track: null, tracks: {}, skip: true, strip: true };
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let V, st = {}, timers = [], audio = null, ac = null, acGain = null, fadeT = null;
const T = (f, ms) => timers.push(setTimeout(f, RM ? 0 : ms));
const el = id => V.querySelector("#v-" + id);
function build() {
  V = document.createElement("div"); V.className = "viewer"; V.setAttribute("aria-hidden", "true"); V.setAttribute("role", "dialog"); V.setAttribute("aria-modal", "true"); V.setAttribute("aria-label", "Просмотр арта");
  V.innerHTML = `<div class="curtain"></div><div class="intro" id="v-intro"><div class="mia" id="v-mia"></div><div class="hello" id="v-hello"></div></div>
  <div class="vchrome top"><div class="vtop"><button id="v-x" class="ib" title="Закрыть" aria-label="Закрыть">✕</button><div class="vcnt" id="v-cnt"></div><div class="r"><button id="v-mu" class="ib" title="Музыка" aria-label="Музыка">🎵</button><button id="v-fs" class="ib" title="Во весь экран" aria-label="Во весь экран">⛶</button></div></div></div>
  <button id="v-skip" class="vskip">Пропустить ›</button><div class="vload" id="v-load">Загрузка…</div>
  <div class="vstage" id="v-stage"><div class="art" id="v-a1"></div><div class="art" id="v-a2"></div><div class="vlc" id="v-lc"></div><div class="vlock" id="v-lock" hidden><i class="vlock-ico" aria-hidden="true"></i><p id="v-lock-tier"></p><button class="ob" id="v-buy" type="button">Подписаться</button></div><button class="vnav l" id="v-pv" title="Предыдущий арт" aria-label="Предыдущий арт"><span>‹</span></button><button class="vnav rr" id="v-nx" title="Следующий арт" aria-label="Следующий арт"><span>›</span></button></div>
  <div class="vchrome bot"><div class="vttl" id="v-ttl"><div class="row"><button class="parr" id="v-pp" title="Предыдущий элемент" aria-label="Предыдущий элемент">‹</button><h2></h2><button class="parr" id="v-pn" title="Следующий элемент" aria-label="Следующий элемент">›</button></div><p></p></div><div class="vstrip" id="v-strip"></div>
  <div class="vbot vvc hide" id="v-vc"><button class="ib" id="v-vp" title="Пауза">❚❚</button><div class="vbar" id="v-vb"><i></i></div><span class="vpill" id="v-vt">0:00 / 0:00</span><button class="ib" id="v-vm" title="Звук видео">🔇</button></div>
  <div class="vbot"><button class="vpill" id="v-lk"></button><button class="vpill" id="v-cm"></button><div class="eq"><i></i><i></i><i></i><i></i></div></div></div>
  <div class="pstrip" id="v-ps"></div><div class="vbz" id="v-bz"></div><div class="vtz" id="v-tz"></div><div class="vfc" id="v-fc"></div>`;
  document.body.append(V);
  el("x").onclick = close; el("skip").onclick = finish; // боковые зоны больше не листают: тап открывает нижнюю плашку с артами (как тап внизу)
  // кнопка ‹ › — листает (без перескока через край); остальная боковая зона — открывает плашку
  // ‹ › — листают по кругу (как свайп и стрелки клавиатуры); остальная боковая зона — открывает плашку
  const side = d => e => { e.stopPropagation(); step(d); hideBar(); wake(); };
  el("nx").onclick = side(1); el("pv").onclick = side(-1);
  el("fs").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  el("mu").onclick = () => toggleMute();
  // видео: пауза/звук/перемотка; кнопки — те же .ib/.vpill, что у кинорежима
  el("vp").onclick = e => { e.stopPropagation(); const v = curVid(); if (!v) return; v.paused ? v.play().catch(() => {}) : v.pause(); bar(1500); };
  el("vm").onclick = e => { e.stopPropagation(); vMuted = !vMuted; const v = curVid(); if (v) v.muted = vMuted; el("vm").textContent = vMuted ? "🔇" : "🔊"; if (!vMuted && !st.muted && (audio || ac)) toggleMute(); bar(1500); };
  el("vb").onclick = e => { e.stopPropagation(); const v = curVid(), r = el("vb").getBoundingClientRect(); if (v && v.duration) v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration; bar(1500); };
  el("lk").onclick = async () => { await window.Mia.toggleLike(st.post.id); drawBot(); };
  el("cm").onclick = () => window.Mia.openComments(st.post.id, drawBot);
  el("pp").onclick = () => pack(-1); el("pn").onclick = () => pack(1);
  addEventListener("keydown", e => { if (!V.classList.contains("on") || document.querySelector(".cs,#modal:not([hidden]),dialog[open]")) return;
    if (e.key == "ArrowRight" || e.key == "ArrowLeft") { e.preventDefault(); const d = e.key == "ArrowRight" ? 1 : -1; e.shiftKey ? pack(d) : step(d); wake(); }
    if (e.key == "Escape") close(); });
  // арт: свайп листает; нижнюю плашку не трогает
  let sx = null; el("stage").addEventListener("pointerdown", e => { if (e.target.closest("button")) { sx = null; return; } sx = e.clientX; try { el("stage").setPointerCapture(e.pointerId); } catch {} });
  el("stage").addEventListener("pointerup", e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1);
    // тап по центру арта (не боковые зоны/кнопки, не панель закрытого пака) закрывает открытую нижнюю плашку
    else if (Math.abs(d) < 10 && !e.target.closest(".vnav,.lfull,button")) togBar();
    wake(); });
  // верхняя панель (✕) прячется через 2 с без касаний
  V.querySelector(".vchrome.top").addEventListener("pointerenter", () => { over = 1; clearTimeout(hideT); });
  V.querySelector(".vchrome.top").addEventListener("pointerleave", () => { over = 0; wake(); });
  V.addEventListener("mousemove", wake);
  // нижняя плашка: появляется только по тапу в её зоне, пока с ней работают — держится, потом быстро гаснет
  el("bz").addEventListener("pointerup", e => { e.preventDefault();
    // в закрытом паке кнопка «Подписаться» может оказаться под нижней зоной — нажимаем её
    const b = V.classList.contains("lkd") && el("buy"), r = b && b.getBoundingClientRect();
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return b.click();
    bar(0); });
  el("tz").addEventListener("click", e => { e.stopPropagation(); if (tz) tz.done(); });
  V.querySelectorAll(".vchrome.bot,.pstrip").forEach(c => { c.addEventListener("pointerdown", () => { if (V.classList.contains("bar") && !barStay) bar(1500); }); c.addEventListener("scroll", () => { if (V.classList.contains("bar") && !barStay) bar(1500); }, true); });
  // полоса паков: перетаскивание мышью, тап выбирает
  const ps = el("ps"); let x0 = null, sl = 0, moved = 0;
  ps.addEventListener("pointerdown", e => { moved = 0; if (e.pointerType != "mouse") return; x0 = e.clientX; sl = ps.scrollLeft; });
  addEventListener("pointermove", e => { if (x0 === null) return; const d = e.clientX - x0; if (Math.abs(d) > 4) moved = 1; ps.scrollLeft = sl - d; });
  addEventListener("pointerup", () => x0 = null);
  ps.addEventListener("click", e => { if (moved) return; const t = e.target.closest("[data-p]"); if (!t) return; const p = window.Mia.S.posts.find(x => x.id == t.dataset.p); if (!p) return; goPack(p); });
}
let hideT = null, over = 0, barT = null, barStay = 0;
// bar(0): плашка остаётся, пока не выберут другой арт в полосе
function bar(ms) { if (!V) return; V.classList.add("bar"); clearTimeout(barT); barStay = ms === 0 ? 1 : 0; if (barStay) return; barT = setTimeout(() => { if (!document.querySelector(".cs")) V.classList.remove("bar"); else bar(ms); }, RM ? ms : ms); }
// плашка: тап по арту открывает, следующий тап закрывает; ‹ › и выбор арта в полосе — закрывают
function hideBar() { if (!V) return; barStay = 0; clearTimeout(barT); V.classList.remove("bar"); }
function togBar() { V.classList.contains("bar") ? hideBar() : bar(0); }
function wake() { if (!V) return; V.classList.remove("idle"); clearTimeout(hideT); if (!V.classList.contains("ui")) return; hideT = setTimeout(() => { if (!over && !document.querySelector(".cs")) V.classList.add("idle"); }, 2000); }
const locked = p => window.Mia.isLocked(p);
// прокрутка полосы к элементу без сдвига самого кинорежима (scrollIntoView двигал и предков)
function center(box, c, behavior) { if (!c) return; const b = box.getBoundingClientRect(), r = c.getBoundingClientRect(); box.scrollTo({ left: box.scrollLeft + r.left - b.left - (b.width - r.width) / 2, behavior: behavior || "auto" }); }
function drawPacks() {
  const M = window.Mia, ps = el("ps");
  ps.innerHTML = M.S.posts.map(p => { const u = M.pub(p.cover_path), lk = locked(p); return `<div data-p="${p.id}" data-src="${M.esc(u)}" class="p${p.id == st.post.id ? " cur" : ""}${lk ? " lk" : ""}" title="${M.esc(p.title)}">${lk ? `<i class="pg" data-src="${M.esc(u)}"></i>` : ""}</div>`; }).join("");
  Array.from(ps.children).forEach((node,i)=>{
    const pack=M.S.posts[i]?.fox?.pack;
    const path=pack?.lockedCover?.path||pack?.covers?.feed?.path||pack?.covers?.default?.path||pack?.covers?.gallery?.path||pack?.poster?.path;
    if(path&&/\/(cover-soft|teaser)$/.test(path))node.dataset.miaPreview=path;
  });
  lazyThumbs(ps);
  center(ps, ps.querySelector(".cur"));
}
function lazyThumbs(ps) {
  const paint = d => { const src = d.dataset.src || d.querySelector("[data-src]")?.dataset.src; if (!src || d.dataset.ready === "1") return; const img = d.querySelector(".pg"); if (img) img.style.backgroundImage = `url('${src}')`; else d.style.backgroundImage = `url('${src}')`; d.dataset.ready = "1"; };
  const kids = [...ps.children];
  const cur = Math.max(0, kids.findIndex(d => d.classList.contains("cur")));
  [cur - 1, cur, cur + 1].forEach(i => { if (kids[i]) paint(kids[i]); });
  const more = () => {
    const box = ps.getBoundingClientRect();
    for (const d of kids) {
      if (d.dataset.ready === "1") continue;
      const r = d.getBoundingClientRect();
      if (r.right >= box.left - 40 && r.left <= box.right + 40) paint(d);
    }
  };
  ps.addEventListener("scroll", more, { passive: true });
}
// стрелки паков: по кругу, закрытые паки не пропускаем — показываем карточку с замком
function pack(d) { const P = window.Mia.S.posts, n = P.length; if (!n) return; const k = P.findIndex(p => p.id == st.post.id); goPack(P[(k + d + n) % n]); }
// листание артов: одна функция для ‹ ›, свайпа и клавиатуры, по кругу
function step(d) {
  const post = st.post; if (!post) return;
  if (post.fox?.kind === "collection" && st.imgs?.length) {
    const next = st.i + d;
    if (next >= 0 && next < st.imgs.length) return show(next);
    const P = window.Mia.S.posts, n = P.length; if (!n) return;
    const k = P.findIndex(p => p.id == post.id);
    return goPack(P[(k + d + n) % n], d < 0 ? "last" : 0);
  }
  pack(d);
}
// подписка на закрытый пак (окно с кодом внутри кинорежима)
function sub(p) { window.Mia.subscribe(p.tier_rank, p.id, { stay: () => { if (st.post !== p || locked(p)) return; goPack(p); } }); }
// превью закрытого пака: 1–2 размытые миниатюры с водяным знаком и замком, затем «Подписаться».
// Только миниатюры из бакета previews (размытие всегда через CSS) — настоящие арты не показываем.
let tz = null;
// превью арта пака строго по порядку в паке (position): арт №1 и №2, без случайности
const packPv = p => window.Mia.S.media.filter(m => m.post_id == p.id && m.preview_path).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
// плашка «Подписаться» поверх арта — как на карточке закрытого пака (подпись уровня + цена)
function plate(p) { const M = window.Mia; return `<div class="tzp"><span class="mu">${M.esc(M.T("locked_label"))}</span><b>${M.esc(p.tier_name || "")}${p.price_rub ? ` · ${M.money(p.price_rub)}` : ""}</b><span class="ob">🔒 ${M.esc(M.T("btn_subscribe"))}</span></div>`; }
function teaser(p) {
  if (tz) return tz.done();
  const M = window.Mia, list = packPv(p).slice(0, 2).map(m => M.pub(m.preview_path));
  if (!list.length || RM) return sub(p);
  const box = el("tz"), ts = [];
  box.innerHTML = `<div class="tzw">${list.map(u => `<div class="im" style="background-image:url('${u}')"></div>`).join("")}${plate(p)}</div>`;
  const ims = [...box.querySelectorAll(".im")];
  const lf = el("lc").querySelector(".lfull"), w = box.firstChild;
  if (lf) { const r = lf.getBoundingClientRect(); Object.assign(w.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", maxWidth: "none", maxHeight: "none" }); }
  box.classList.add("on");
  ims.forEach((d, k) => ts.push(setTimeout(() => { ims.forEach(x => x.classList.toggle("on", x === d)); }, 30 + k * 1200)));
  tz = { done: () => { ts.forEach(clearTimeout); tz = null; box.classList.remove("on"); setTimeout(() => { if (!tz) box.innerHTML = ""; }, 350); if (st.post === p && V.classList.contains("on")) sub(p); } };
  ts.push(setTimeout(() => tz && tz.done(), list.length * 1200 + 30));
}
function stopTeaser() { if (!tz) return; const t = tz; tz = null; t.done = () => {}; el("tz").classList.remove("on"); el("tz").innerHTML = ""; }
// смена пака внутри просмотра: без длинного приветствия и без перезапуска музыки
function goPack(p, start) {
  if (p.id == st.post?.id && start == null && st.imgs) return;
  stopTeaser(); V.classList.remove("lkd", "frm", "tail", "frame-locked"); el("fc").innerHTML = ""; el("lc").innerHTML = "";
  if (el("lock")) el("lock").hidden = true;
  st.post = p; st.imgs = null; st.i = 0; st.start = start === "last" ? -1 : (start || 0); title(p); drawBot(); drawPacks();
  el("cnt").textContent = ""; el("strip").innerHTML = ""; st.front.classList.remove("show"); st.back.classList.remove("show"); el("load").textContent = "Загрузка…";
  fill(p, window.Mia.loadImgs(p.id), () => { el("load").classList.remove("on"); const n = st.imgs?.length || 1; show(st.start < 0 ? n - 1 : Math.min(st.start, n - 1)); el("strip").classList.add("on"); });
  if (!st.imgs) el("load").classList.add("on");
  wake();
}
// закрытый пак: остаёмся в кинорежиме, в центре карточка с постером и кнопкой «Купить пак»
// размер квадрата закрытого пака считаем в px (без cq/vw/translate — на Android они давали сдвиг)
function lkSize() { if (!V || !V.classList.contains("lkd")) return; const vb = Math.max(0, Math.round(el("stage").getBoundingClientRect().bottom - V.querySelector(".vchrome.bot").getBoundingClientRect().top)); V.style.setProperty("--vb", vb + "px");
  const c = el("lc"), cs = getComputedStyle(c), w = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = c.clientHeight - parseFloat(cs.paddingTop) - vb;
  V.style.setProperty("--fs", Math.max(120, Math.floor(Math.min(w, h))) + "px"); }
addEventListener("resize", () => lkSize());
function lockCard(p) {
  const M = window.Mia, n = p.image_count || 0; st.post = p; st.imgs = null; st.i = 0; st.pending = null;
  loadTok++; killVid(st.front); killVid(st.back); vidUi(null); title(p); drawBot(); drawPacks(); el("cnt").textContent = ""; st.front.classList.remove("show"); st.back.classList.remove("show"); el("load").classList.remove("on", "err");
  V.classList.remove("frm", "tail"); el("fc").innerHTML = ""; V.classList.add("lkd"); lkSize(); V.style.setProperty("--lkbg", `url('${M.pub(p.cover_path)}')`);
  const pv = packPv(p);
  const fr = M.freeOf(p.id), isF = k => pv[k] && fr.includes(pv[k].position);
  el("strip").innerHTML = Array.from({ length: Math.min(n, 12) }, (_, k) => `<div class="tzt${isF(k) ? " fr" : ""}" data-k="${k}"><i${pv[k] ? ` style="background-image:url('${M.pub(pv[k].preview_path)}')"` : ""}></i></div>`).join(""); el("strip").classList.add("on");
  el("strip").querySelectorAll(".tzt").forEach(d => d.onclick = e => { e.stopPropagation(); const k = +d.dataset.k; if (isF(k)) return freeShow(p, fr.indexOf(pv[k].position)); teaser(p); });
  el("lc").innerHTML = `<div class="lfull"><img src="${M.pub(p.cover_path)}" alt=""><i class="lfz"></i><button class="llock" id="v-llk" title="${M.esc(M.T("btn_subscribe"))}"></button><h3>${M.esc(p.title)}</h3><span class="lcnt${M.S.pv?.[p.id]?.video_count ? " nv" : ""}">${M.cntHtml ? M.cntHtml(p, `${n} ${M.plural(n, "арт", "арта", "артов")}`) : M.esc(`${n} ${M.plural(n, "арт", "арта", "артов")}`)}</span>
    <div class="frost lpan"><span class="mu">${M.esc(M.T("locked_label"))}</span><b>${M.esc(p.tier_name || "")}${p.price_rub ? ` · ${M.money(p.price_rub)}` : ""}</b><button class="ob" id="v-buy">🔒 ${M.esc(M.T("btn_subscribe"))}</button>${M.pickBtn(p)}${fr.length ? `<button class="gb" id="v-free">🐾 Посмотреть ${fr.length} ${M.plural(fr.length, "арт", "арта", "артов")} бесплатно</button>` : ""}</div></div>`;
  el("buy").onclick = e => { e.stopPropagation(); sub(p); };
  if (el("free")) el("free").onclick = e => { e.stopPropagation(); freeShow(p, 0); };
  // тап по замку / обложке → превью → «Подписаться»; плашку не закрывает
  el("lc").querySelector(".lfull").onclick = e => { e.stopPropagation(); if (e.target.closest(".lpan") && !e.target.closest("#v-llk")) return; teaser(p); };
  wake();
}
// «Пробник»: показать бесплатные арты закрытого пака в полном качестве + плашка с подпиской/кодом
function freeShow(p, k = 0) {
  const M = window.Mia; stopTeaser(); st.post = p; st.imgs = null; st.tail = 0; st.pending = null; loadTok++; curVid()?.pause();
  V.classList.remove("lkd", "tail"); V.classList.add("frm"); el("lc").innerHTML = ""; title(p); drawBot(); drawPacks();
  el("cnt").textContent = ""; el("strip").innerHTML = ""; el("load").textContent = "Мур, загружаю бесплатные арты… 🐾"; el("load").classList.remove("err"); el("load").classList.add("on");
  el("fc").innerHTML = M.freePlate(p);
  Promise.race([M.freeFn(p.id), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 15000))]).then(list => { if (st.post !== p || !V.classList.contains("frm")) return;
    if (!list.length) return lockCard(p);
    st.imgs = list.map(x => x.url);
    list.forEach((x, m) => { const d = document.createElement("div"); d.className = "fr"; thumbBg(d, x.url, p, m, x.position); d.onclick = () => { show(m); hideBar(); }; el("strip").append(d); });
    const lk = document.createElement("div"); lk.className = "tzt"; lk.innerHTML = `<i style="background-image:url('${M.pub(p.cover_path)}')"></i>`; lk.onclick = e => { e.stopPropagation(); showTail(); }; el("strip").append(lk);
    el("strip").classList.add("on"); show(Math.min(k, list.length - 1));
  }).catch(() => { if (st.post !== p) return; el("load").textContent = "Мяу, бесплатные арты не загрузились 🐾 Попробуй ещё раз"; el("load").classList.add("on", "err"); });
  wake();
}
function title(post) {
  const live = window.Mia.S.posts.find(p => p.id == post.id) || post;
  el("ttl").querySelector("h2").textContent = live.title;
  const line = el("ttl").querySelector("p");
  if (live.fox?.kind === "collection") {
    const frames = live.fox.frames, n = frames?.length || live.image_count || 0, open = frames ? frames.filter(f => !f.locked).length : null;
    line.textContent = `Коллекция · ${n} ${window.Mia.plural(n, "элемент", "элемента", "элементов")}` + (open != null && open < n ? ` · открыто ${open} из ${n}` : "");
  } else line.textContent = [live.fox?.heroine, live.fox?.date].filter(Boolean).join(" · ");
}
function paintLock(post, i) {
  const live = window.Mia.S.posts.find(p => p.id == post.id) || post;
  const frame = live.fox?.frames?.[i];
  const lockedNow = frame ? !!frame.locked : window.Mia.isLocked(live);
  V.classList.toggle("lkd", lockedNow); V.classList.toggle("frame-locked", lockedNow);
  const box = el("lock"); if (!box) return;
  box.hidden = !lockedNow;
  if (!lockedNow) return;
  const tier = frame?.tier || live.tier_rank || 1;
  el("lock-tier").textContent = "Доступно в " + (window.Mia.tierName(tier) || live.tier_name || "клубе");
  el("buy").onclick = e => { e.stopPropagation(); window.Mia.subscribe(tier); };
}
function fill(post, imgsP, then) {
  const timer = setTimeout(() => { if (st.post === post && !st.imgs) { el("load").textContent = "Загрузка…"; el("load").classList.add("on"); } }, 300);
  imgsP.then(imgs => { clearTimeout(timer); if (st.post !== post && st.post?.id !== post.id) return;
    const live = window.Mia.S.posts.find(p => p.id == post.id) || post; st.post = live;
    if (!imgs.length) { el("load").textContent = "В коллекции пока нет артов"; el("load").classList.add("on", "err"); }
    st.imgs = imgs; el("strip").innerHTML = "";
    const single = live.fox?.kind !== "collection";
    el("strip").classList.toggle("hide", single);
    V.classList.toggle("single", single);
    if (!single) (live.fox.frames || imgs.map(url => ({ url, locked: false }))).forEach((fr, k) => {
      const d = document.createElement("div");
      if (fr.locked) { d.className = "tzt"; d.innerHTML = `<i style="background-image:url('${fr.poster || fr.url}')"></i>`; }
      else thumbBg(d, fr.video ? (fr.poster || fr.url) : fr.url, live, k);
      if (!fr.locked && fr.previewPath) d.dataset.miaPreview=fr.previewPath;
      if (fr.video) d.classList.add("vd");
      d.onclick = () => { show(k); hideBar(); }; el("strip").append(d);
    });
    title(live);
    imgs.slice(0, 3).filter(u => !isVid(u)).forEach(u => { const i = new Image(); i.src = u; });
    if (then) then(); else if (st.pending) { const p = st.pending; st.pending = null; p(); }
  }).catch(() => { clearTimeout(timer); if (st.post !== post && st.post?.id !== post.id) return; el("load").innerHTML = 'Не удалось загрузить арт <button type="button" id="v-retry">Повторить</button>'; el("load").classList.add("on", "err"); el("retry")?.addEventListener("click", () => goPack(post, st.i || 0)); });
}
function drawBot() { const p = st.post, S = window.Mia.S; el("lk").textContent = `${S.liked.has(p.id) ? "❤" : "♡"} ${p.like_count || 0}`; el("lk").classList.toggle("liked", S.liked.has(p.id)); el("cm").textContent = `💬 ${p.comment_count || 0}`; }
// ---- music: must start inside the tap gesture ----
function startMusic(c, post) {
  stopMusic(true); if (!c.music_on) return;
  const vol = Math.max(0, Math.min(1, (c.volume ?? 40) / 100)), track = (c.tracks || {})[post.id] || c.track;
  if (track) {
    audio = new Audio(window.Mia.pub(track, "media")); { const a0 = audio; a0.addEventListener("error", () => { if (!a0.dataset.fb) { a0.dataset.fb = 1; a0.src = window.Mia.sbPub(track, "media"); a0.play().catch(() => {}); } }); } audio.loop = true; audio.volume = 0; audio.play().catch(() => { audio = null; V.classList.remove("music"); el("mu").classList.remove("act"); });
    let v = 0; clearInterval(fadeT); fadeT = setInterval(() => { if (!audio) return clearInterval(fadeT); v = Math.min(vol, v + vol / 30); audio.volume = v; if (v >= vol) clearInterval(fadeT); }, 80);
  } else {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    acGain = ac.createGain(); acGain.gain.value = 0; acGain.gain.setTargetAtTime(vol * 0.15, ac.currentTime, 1.5);
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; f.connect(acGain); acGain.connect(ac.destination);
    [220, 277.18, 329.63, 440].forEach((hz, k) => { const o = ac.createOscillator(); o.type = k % 2 ? "triangle" : "sine"; o.frequency.value = hz; o.detune.value = (k - 1.5) * 6;
      const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .1 + k * .05; lg.gain.value = 4; l.connect(lg); lg.connect(o.detune); l.start(); o.connect(f); o.start(); });
  }
  V.classList.add("music"); el("mu").classList.add("act"); st.muted = false;
}
function stopMusic(now) {
  clearInterval(fadeT);
  if (audio) { const a = audio; audio = null; let v = a.volume; const t = setInterval(() => { v -= 0.05; if (v <= 0 || now) { clearInterval(t); a.pause(); } else a.volume = v; }, 60); }
  if (ac) { const c = ac; acGain.gain.setTargetAtTime(0, c.currentTime, .3); ac = null; setTimeout(() => c.close(), now ? 0 : 1200); }
  V && V.classList.remove("music"); V && el("mu").classList.remove("act");
}
function toggleMute() {
  st.muted = !st.muted; el("mu").classList.toggle("act", !st.muted); V.classList.toggle("music", !st.muted);
  if (audio) audio.muted = st.muted; else if (ac) acGain.gain.setTargetAtTime(st.muted ? 0 : (st.cfg.volume ?? 40) / 100 * .15, ac.currentTime, .3);
  else if (!st.muted) startMusic({ ...st.cfg, music_on: true }, st.post);
}
// ---- slides ----
// смена арта: плашка «Загрузка…» висит, пока картинка не загружена и не декодирована; анимация появления — только после
let loadTok = 0;
// ---- видео: тот же слой .art, та же посадка (object-fit как background-size арта), постер = превью
const isVid = u => /\.mp4(\?|$)/i.test(u || "") || /^https:\/\/storage\.yandexcloud\.net\/miafan-studio-private\//.test(u || "");
let vMuted = true;
const curVid = () => st.front && st.front.querySelector("video");
const fmtT = t => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
function poster(post, k, pos) { const pv = packPv(post), m = pos != null ? pv.find(x => x.position == pos) : pv[k]; return m ? window.Mia.pub(m.preview_path) : ""; }
function thumbBg(d, u, post, k, pos) { if (isVid(u)) { d.classList.add("vd"); const p = poster(post, k, pos); d.style.backgroundImage = p ? `url("${p}")` : ""; } else d.style.backgroundImage = `url("${u}")`; }
function killVid(a, keep) { a && a.querySelectorAll("video").forEach(v => { if (v === keep) return; v.pause(); v.removeAttribute("src"); v.load(); v.remove(); }); }
function vidUi(v) {
  el("vc").classList.toggle("hide", !v); if (!v) return;
  const upd = () => { if (curVid() !== v) return; const d = v.duration || 0; el("vb").firstChild.style.width = d ? (v.currentTime / d * 100) + "%" : "0"; el("vt").textContent = `${fmtT(v.currentTime)} / ${fmtT(d)}`; el("vp").textContent = v.paused ? "▶" : "❚❚"; };
  ["timeupdate", "play", "pause", "durationchange"].forEach(t => v.addEventListener(t, upd)); el("vm").textContent = vMuted ? "🔇" : "🔊"; upd();
}
function hideTail() { st.tail = 0; V.classList.remove("tail"); V.querySelector(":scope > .vtail")?.remove(); [...el("strip").children].forEach((d, m) => d.classList.toggle("cur", m == st.i)); }
function showTail() {
  const p = st.post, M = window.Mia; if (!p || !V.classList.contains("frm")) return;
  st.tail = 1; loadTok++; try { curVid()?.pause(); vidUi(null); } catch {}
  V.classList.add("tail");
  const free = new Set(M.freeOf(p.id));
  const paid = packPv(p).filter(m => m.preview_path && !free.has(m.position));
  let box = V.querySelector(":scope > .vtail");
  if (!box) { box = document.createElement("div"); box.className = "vtail"; V.append(box); }
  box.innerHTML = `<h2>${M.esc(p.title)}</h2><div class="vtg">${paid.map((m, i) => `<div class="vtc" style="--c:${i % 3}"><i style="background-image:url('${M.esc(M.pub(m.preview_path))}')"></i></div>`).join("")}</div><button class="ob" type="button">Открыть полный пак 🐾</button>`;
  box.querySelector("button").onclick = e => { e.stopPropagation(); sub(p); };
  el("cnt").textContent = ""; el("load").classList.remove("on");
  [...el("strip").children].forEach(d => d.classList.remove("cur"));
}
function show(k, slow) {
  if (st.tail) hideTail();
  if (!st.imgs?.length) return; const n = st.imgs.length; st.i = ((k % n) + n) % n;
  const i = st.i, post = window.Mia.S.posts.find(p => p.id == st.post.id) || st.post; st.post = post;
  const frame = post.fox?.frames?.[i], url = frame?.url || st.imgs[i], tok = ++loadTok, vid = !!(frame?.video) || isVid(url);
  curVid()?.pause();
  if (post.fox?.kind === "collection") el("cnt").textContent = `${i + 1} / ${n}`;
  else { const P = window.Mia.S.posts, at = Math.max(0, P.findIndex(p => p.id == post.id)); el("cnt").textContent = `${at + 1} / ${P.length}`; }
  [...el("strip").children].forEach((d, m) => d.classList.toggle("cur", m == i));
  center(el("strip"), el("strip").children[i], RM ? "auto" : "smooth");
  paintLock(post, i);
  window.foxieMiaSession?.moved(post, i);
  if(frame?.resolve){
    el("load").textContent="Загрузка…";el("load").classList.add("on");
    frame.resolve().then(result=>{
      if(tok!==loadTok||st.post!==post)return;
      Object.assign(frame,result,{resolve:null});st.imgs[i]=frame.url;show(i,slow);
    }).catch(()=>{
      if(tok!==loadTok||st.post!==post)return;
      el("load").innerHTML='<button type="button">Повторить загрузку</button>';
      el("load").firstChild.onclick=()=>show(i,slow);
    });
    return;
  }
  const im = vid ? document.createElement("video") : new Image();
  if (vid) { Object.assign(im, { muted: vMuted, playsInline: true, loop: true, preload: "auto", poster: frame?.poster || poster(post, i) }); im.setAttribute("playsinline", ""); im.src = url; }
  else im.src = url;
  let settled = 0;
  const ready = () => { if (settled || tok != loadTok || st.post?.id !== post.id) return; settled = 1; el("load").classList.remove("on", "err");
    [st.front, st.back] = [st.back, st.front]; const f = st.front, b = st.back;
    f.classList.toggle("slow", !!slow); f.classList.toggle("soft", !!(frame?.locked)); killVid(f);
    if (vid) { f.style.backgroundImage = "none"; f.append(im); im.play().catch(() => { im.muted = vMuted = true; im.play().catch(() => {}); }); } else f.style.backgroundImage = `url("${url}")`;
    vidUi(vid ? im : null);
    f.classList.remove("show"); void f.offsetWidth; f.classList.add("show"); b.classList.remove("show"); setTimeout(() => { if (!b.classList.contains("show")) killVid(b); }, 1200);
    [i - 1, i + 1].forEach(j => { const u = st.imgs[(j + n) % n]; if (u && !isVid(u)) { const p = new Image(); p.src = u; } });
  };
  const fail = () => { if (settled || tok != loadTok || st.post?.id !== post.id) return; settled = 1; st.front.classList.remove("show"); st.back.classList.remove("show");
    el("load").innerHTML = 'Не удалось загрузить арт <button type="button" id="v-retry">Повторить</button>'; el("load").classList.add("on", "err");
    el("retry")?.addEventListener("click", () => show(i)); };
  if (!vid && im.complete && im.naturalWidth) return ready();
  el("load").textContent = "Загрузка…"; el("load").classList.remove("err");
  const hint = setTimeout(() => { if (!settled && tok == loadTok) el("load").classList.add("on"); }, 300);
  const limit = setTimeout(() => { clearTimeout(hint); fail(); }, 8000);
  if (vid) { let ok = 0; im.addEventListener("canplay", () => { if (!ok) { ok = 1; clearTimeout(hint); clearTimeout(limit); ready(); } }); im.onerror = () => { clearTimeout(hint); clearTimeout(limit); fail(); }; im.load(); return; }
  im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => { clearTimeout(hint); clearTimeout(limit); ready(); });
  im.onerror = () => { clearTimeout(hint); clearTimeout(limit); fail(); };
}
function finish() {
  timers.forEach(clearTimeout); timers = []; el("intro").classList.add("out");
  const go = () => { if (!st.front.classList.contains("show")) show(st.start || 0, true); V.classList.add("ui"); el("strip").classList.add("on"); el("ttl").classList.add("on"); wake(); bar(0); };
  if (st.imgs) go(); else { el("load").classList.add("on"); st.pending = go; }
}
function isShort(c) { if (c.full == "always") return false; const d = new Date().toDateString(), r = localStorage.miaIntro == d; localStorage.miaIntro = d; return r; }
// open(post, imgsPromise, {start, quick}) — call synchronously from the tap handler
let vGen = 0; // открытие сразу после закрытия отменяет отложенную очистку закрытия
function open(post, imgsP, o = {}) {
  if (!V) build(); vGen++; const c = { ...DEFV, ...(window.Mia.S.viewer || {}), music_on: false, style: "none", enabled: false }; timers.forEach(clearTimeout); timers = [];
  st = { post, cfg: c, i: 0, start: o.start || 0, imgs: null, front: el("a1"), back: el("a2") };
  V.className = "viewer on short" + (post.fox?.kind === "collection" ? "" : " single");
  V.setAttribute("aria-hidden", "false"); document.documentElement.classList.add("v-open");
  try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch {}
  for (const a of [el("a1"), el("a2")]) { killVid(a); a.classList.add("dev"); a.classList.remove("show", "soft", "slow"); a.style.backgroundImage = ""; }
  el("intro").classList.add("out"); el("hello").innerHTML = ""; el("skip").classList.add("hide"); el("strip").classList.remove("on"); el("ttl").classList.add("on");
  if (el("lock")) el("lock").hidden = true;
  title(post); el("load").textContent = "Загрузка…"; el("load").classList.remove("on", "err"); clearTimeout(hideT);
  el("cnt").textContent = ""; el("strip").innerHTML = ""; el("strip").classList.toggle("hide", post.fox?.kind !== "collection"); drawBot(); drawPacks();
  fill(post, imgsP);
  finish();
  window.foxieMiaSession?.opened(post, o.start || 0);
  el("x")?.focus({ preventScroll: true });
}
function close(fromPop) {
  if (!V || !V.classList.contains("on") || V.classList.contains("closing")) return; stopTeaser(); hideTail(); curVid()?.pause(); timers.forEach(clearTimeout); timers = []; stopMusic(); clearTimeout(hideT); clearTimeout(barT); window.Mia.closeComments?.(true); V.classList.add("closing"); V.classList.remove("ui", "idle", "bar");
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (!fromPop) window.foxieMiaSession?.back();
  const g = ++vGen; const wait = RM ? 0 : 220;
  setTimeout(() => { if (!V.classList.contains("closing")) return; if (g != vGen && !V.classList.contains("closing")) return; killVid(el("a1")); killVid(el("a2")); vidUi(null); V.className = "viewer"; V.setAttribute("aria-hidden", "true"); document.documentElement.classList.remove("v-open"); st.post = null; window.Mia.releaseBlobs?.(); window.foxieMiaSession?.closed(); }, wait);
}
window.MiaViewer = { open, close, DEFV, free: () => {}, frame: () => st.i || 0, showFrame: k => { if (st.imgs) show(k); else st.start = k; }, paintBot: () => { if (st.post) drawBot(); }, redrawPacks: () => { if (st.post) drawPacks(); }, reload: () => { if (V?.classList.contains("on") && !V.classList.contains("closing") && st.post) goPack(st.post, st.i || st.start || 0); }, refresh: () => { if (V?.classList.contains("on") && !V.classList.contains("closing") && st.post) goPack(st.post, st.i || 0); }, isOpen: () => !!V?.classList.contains("on") && !V.classList.contains("closing") };
})();
// Intro wait is disabled: the artwork and strips appear as soon as the frame is ready.
(()=>{return;const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const urlOf=d=>{const m=/url\(["']?(.*?)["']?\)/.exec(d.style.backgroundImage||'')||/url\(["']?(.*?)["']?\)/.exec(((d.querySelector('i')||{}).style||{}).backgroundImage||'');return m&&m[1]};
const dec=u=>new Promise(r=>{const i=new Image();i.decoding='async';i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(r)};i.onerror=r;i.src=u});
const LD='<div class="cvld" aria-hidden="true"><svg viewBox="0 0 120 60"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path class="e1" d="M22 52 L34 10 L56 40"/><path class="e2" d="M64 40 L86 10 L98 52"/><path d="M22 52 Q60 30 98 52" opacity=".55"/></g></svg><div class="cvd"><i></i><i></i><i></i></div><p>Мур, готовлю арты…</p></div>';
let gen=0,V=null;
const hide=()=>{if(!V)return;gen++;V.classList.remove('cgo');V.classList.add('cwait')};
const arm=s=>{const kids=[...s.children];if(!kids.length)return hide();const my=++gen;V.classList.remove('cgo');V.classList.add('cwait');
  const us=[...new Set(kids.map(urlOf).filter(Boolean))];
  kids.forEach((d,k)=>d.style.setProperty('--ck',Math.min(k,12)));
  Promise.race([Promise.all(us.map(dec)),new Promise(r=>setTimeout(r,6000))]).then(()=>new Promise(r=>setTimeout(r,250))).then(()=>{const fire=()=>{if(my!==gen)return;if(!V.classList.contains('ui'))return setTimeout(fire,80);
    V.classList.remove('cwait');void V.offsetWidth;if(!RM)V.classList.add('cgo');setTimeout(()=>{if(my===gen)V.classList.remove('cgo')},2800)};fire()})};
const watch=v=>{if(v._cw)return;v._cw=1;V=v;v.insertAdjacentHTML('beforeend',LD);const s=v.querySelector('#v-strip');let t=0;
  new MutationObserver(()=>{if(!s.children.length){clearTimeout(t);hide();return}clearTimeout(t);t=setTimeout(()=>arm(s),40)}).observe(s,{childList:true});
  new MutationObserver(()=>{if(!v.classList.contains('on')&&(v.classList.contains('cwait')||v.classList.contains('cgo'))){gen++;v.classList.remove('cwait','cgo')}else if(v.classList.contains('on')&&!s.children.length&&!v.classList.contains('cwait'))hide()}).observe(v,{attributes:true,attributeFilter:['class']})};
new MutationObserver(()=>{const v=document.querySelector('.viewer');if(v)watch(v)}).observe(document.body,{childList:true});})();
