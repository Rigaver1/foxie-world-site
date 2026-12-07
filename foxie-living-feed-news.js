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

/* Latest published Feed material in the four existing Home slots only. */
(() => {
 'use strict';
 const maxCards=4;
 const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 const labels={free:'',paid:'Платный арт',club:'FOXIE CLUB'};
 const tiers={1:'Basic',2:'Premium',3:'VIP'};
 const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const app=document.getElementById('app');
 if(!app)return;
 const api=()=>window.foxieStudioPublic;
 const configured=()=>api()?.active()||location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true;
 const home=()=>location.hash===''||location.hash==='#'||location.hash==='#home';
 const mounted=new WeakMap();
 let model={state:'loading',rows:[]}, checkedAt=0, pending, rerun=false, raf=0, target='';
 const node=(tag,cls,label)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;
  if(label!=null)e.textContent=label;
  return e;
 };
 function publicImage(id,client){
  if(typeof id!=='string'||!uuid.test(id))return '';
  try{
   const url=new URL(client.previewURL(id),location.href);
   const endpoint='/artworks/'+id+'/preview';
   const production=location.origin==='https://miafan.ru'&&url.origin==='https://msrbkztfdemgntujpygh.supabase.co'
    &&url.pathname==='/functions/v1/foxie-studio-art'+endpoint;
   const loopback=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
    &&url.origin===location.origin&&url.pathname.endsWith(endpoint);
   return (production||loopback)&&!url.username&&!url.password&&!url.search&&!url.hash?url.href:'';
  }catch{return '';}
 }
 function latestRows(items,client,now=Date.now()){
  const ordered=[];
  if(!Array.isArray(items))return ordered;
  for(const raw of items){
   if(!raw||typeof raw.feedId!=='string'||!uuid.test(raw.feedId)||typeof raw.title!=='string'||!raw.title.trim()||raw.title.length>120)continue;
   const date=Date.parse(raw.publishedAt);
   if(!Number.isFinite(date)||date>now)continue;
   const news=raw.type==='news';
   const artId=!news&&typeof raw.artId==='string'&&uuid.test(raw.artId)?raw.artId:'';
   if(!news&&!artId)continue;
   const access=raw.access||'free';
   const lock=!!artId&&access!=='free';
   const tier=access==='club'?tiers[raw.clubTier]:'';
   const label=news?'Новость':lock?(labels[access]||'Закрытый арт')+(tier?' · '+tier:''):'Иллюстрация';
   const image=lock?'':publicImage(news?raw.coverArtId:artId,client);
   ordered.push({feedId:raw.feedId.toLowerCase(),artId,title:raw.title.trim(),date,news,label,image,lock});
  }
  ordered.sort((a,b)=>b.date-a.date||b.feedId.localeCompare(a.feedId));
  const feeds=new Set(),arts=new Set();
  return ordered.filter(r=>{
   const media=r.artId.toLowerCase();
   if(feeds.has(r.feedId)||media&&arts.has(media))return false;
   feeds.add(r.feedId);if(media)arts.add(media);return true;
  }).slice(0,maxCards);
 }
 function gotoFeed(row){
  target=row.feedId;
  location.hash='#feed';
  queueRender();
 }
 function open(row){
  if(!row.artId){gotoFeed(row);return;}
  location.hash='#studio-art-'+row.artId;
 }
 function artMedia(row,target){
  if(row.image){
   const image=node('img');
   image.src=row.image;image.alt='';image.loading='lazy';image.decoding='async';
   target.append(image);
  }else{
   const visual=node('span','foxie-home-feed-placeholder');
   visual.append(node('small','',row.lock?'🔒 '+row.label:row.label));
   if(!row.lock)visual.append(node('strong','',row.title));
   target.append(visual);
  }
 }
 function control(cls,caption,click,accessible){
  const button=node('button',cls,caption);button.type='button';
  if(accessible)button.setAttribute('aria-label',accessible);
  button.addEventListener('click',click);return button;
 }
 function card(row,layout){
  const title='Открыть публикацию: '+row.title;
  if(layout==='mobile'){
   const tile=control('bd-feed-card',null,()=>open(row),title);
   tile.dataset.foxieHomeFeedId=row.feedId;
   artMedia(row,tile); return tile;
  }
  const compact=layout==='compact';
  const tile=node('article',compact?'fm2-home-post fm2-card':'card fx44-home-post fox-home-post-art');
  tile.dataset.foxieHomeFeedId=row.feedId;
  const cover=control(compact?'home711-post-cover':'cover',null,()=>open(row),title);
  artMedia(row,cover);if(row.image&&!compact)cover.append(node('span','tag',row.label));
  const body=node('div',compact?'':'card-body fox-home-post-strip');
  const heading=node('h3');
  heading.append(control(compact?'fm2-text-btn':'',row.title,()=>open(row)));
  const meta=node('div',compact?'fm2-home-post-meta':'meta');
  const time=node('time','fox-home-post-time',dates.format(row.date));time.dateTime=new Date(row.date).toISOString();
  const reactions=control(compact?'fm2-icon-btn':'','♡',()=>gotoFeed(row),'Лайки и комментарии в Ленте');
  reactions.dataset.foxieHomeReactions=row.feedId;
  meta.append(time,reactions);body.append(heading,meta);tile.append(cover,body);return tile;
 }
 function slot(){
  const mobile=app.querySelector('.bd-home [data-bd-section="feed"] .bd-feed');
  if(mobile)return [mobile,'mobile'];
  const desktop=app.querySelector('.fx44-home .feed-grid');
  if(desktop)return [desktop,'desktop'];
  const compact=[...app.querySelectorAll('.fm2-home .fm2-section')].find(e=>e.querySelector('h2')?.textContent.trim()==='Лента FOXIE')
    ?.querySelector('.fm2-grid');
  return compact?[compact,'compact']:null;
 }
 function paint(){
  if(!home()||!configured())return;
  const result=slot();
  if(!result)return;
  const [container,layout]=result;
  if(mounted.get(container)===model)return;
  mounted.set(container,model);
  if(model.state==='ready'&&model.rows.length){
   container.replaceChildren(...model.rows.map(row=>card(row,layout)));return;
  }
  const panel=node('p','empty foxie-home-feed-status',model.state==='error'?'Не удалось загрузить Ленту.':model.state==='ready'?'Новых публикаций пока нет.':'Загружаем свежие публикации…');
  panel.setAttribute('role','status');
  if(model.state==='error')panel.append(' ',control('','Повторить',()=>{if(api()?.active())void load(true);else location.reload();}));
  container.replaceChildren(panel);
 }
 function focusFeedPost(){
  if(!target||location.hash!=='#feed')return;
  const entry=[...app.querySelectorAll('#lf2 [data-studio-feed-id]')].find(e=>e.dataset.studioFeedId===target);
  if(!entry)return;
  target='';entry.setAttribute('tabindex','-1');entry.focus({preventScroll:true});entry.scrollIntoView({block:'start'});
 }
 function queueRender(){
  if(raf)return;
  raf=requestAnimationFrame(()=>{raf=0;paint();focusFeedPost();});
 }
 async function load(force=false){
  const client=api();
  if(!home()||!client?.active()||!client.livingFeed)return;
  if(pending){if(force)rerun=true;return;}
  if(!force&&checkedAt&&Date.now()-checkedAt<60000){queueRender();return;}
  if(model.state!=='ready'){model={state:'loading',rows:[]};queueRender();}
  const invocation={};pending=invocation;
  try{
   let cursor=null;const items=[],seen=new Set();
   for(let page=0;page<3;page++){
    const packet=await client.livingFeed(cursor);
    if(!Array.isArray(packet?.items))throw Error('Feed DTO');
    items.push(...packet.items);
    const rows=latestRows(items,client);
    if(rows.length===maxCards||!packet.nextCursor||seen.has(packet.nextCursor)){
     model={state:'ready',rows};break;
    }
    cursor=packet.nextCursor;seen.add(cursor);
    if(page===2)model={state:'ready',rows};
   }
   checkedAt=Date.now();
  }catch{
   if(model.state!=='ready')model={state:'error',rows:[]};
   checkedAt=Date.now();
  }finally{
   if(pending===invocation)pending=null;
   queueRender();
   if(rerun){rerun=false;checkedAt=0;void load(true);}
  }
 }
 const style=node('style');
 style.textContent=`
 .foxie-home-feed-placeholder{display:grid;align-content:center;justify-items:center;gap:7px;min-height:100%;height:100%;padding:12px;box-sizing:border-box;text-align:center;overflow-wrap:anywhere;color:#f8eadd;background:radial-gradient(ellipse at 68% 28%,#373042,#211923 66%,#17141b)}
 .foxie-home-feed-placeholder small{font-size:.72rem;color:#ddd0bd}.foxie-home-feed-placeholder strong{font-size:.95rem;line-height:1.26}
 .foxie-home-feed-status{grid-column:1/-1}.foxie-home-feed-status button{color:inherit;text-decoration:underline}
 #lf2 [data-studio-feed-id]{scroll-margin-top:85px}
 `;
 document.head.append(style);
 const go=()=>{if(location.hash!=='#feed')target='';queueRender();void load();};
 new MutationObserver(queueRender).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',go);
 addEventListener('foxie:studio-public-ready',go);
 addEventListener('foxie:studio-public-change',()=>{checkedAt=0;void load(true);});
 setTimeout(()=>{if(configured()&&!api()?.active()&&model.state==='loading'){model={state:'error',rows:[]};queueRender();}},8000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
 go();
})();
