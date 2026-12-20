(()=>{
'use strict';
if(location.origin!=='https://miafan.ru'||document.querySelector('meta[name="foxie-video-release"]')?.content!=='enabled')return;
const root=document.querySelector('#app');if(!root)return;
const api='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-video-public/';
const idPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const esc=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const el=(tag,text)=>{const a=document.createElement(tag);if(text)a.textContent=text;return a;};
const oid=x=>typeof x==='string'&&idPattern.test(x);
const tier=()=>Number(window.foxieAccount?.clubCurrent?.())||0;
const isAdmin=()=>window.foxieAccount?.isAdmin?.()===true&&location.hash==='#admin';
const messages={cover:'Не удалось сохранить обложку. Проверь формат изображения.',format:'Нужен MP4 (H.264, AAC) до 32 МБ и до минуты. Тизер должен быть коротким и без звука.',size:'Файл слишком большой.',login:'Войди в FOXIE.',access:'Нужен уровень VIP.',missing:'Ролик недоступен.',pack:'Сначала опубликуй коллекцию.',state:'Этот ролик уже обработан. Обнови список.'};
let rows=[],byPack=new Map(),job=null,loaded=0,frame=0,lastTier=-1,view,editor;
function mediaURL(row,part){
 if(!oid(row.id))return '';
 const u='https://storage.yandexcloud.net/miafan-public-interface/studio-video/preview/'+row.id+'/'+(part==='poster'?'poster.webp':'loop.mp4');
 if(row[part]!==u)return '';
 // The owner refreshed the first frame of this already-public standalone clip.
 if(part==='poster'&&row.id==='401073fc-3230-4eb7-a9b1-f59a116602e6'&&row.access==='free'&&row.packId===null)return '/assets/video-posters/401073fc-first-frame-v1.webp';
 return u;
}
function signedURL(value,id,part='full.mp4'){
 try{const u=new URL(value);return u.origin==='https://storage.yandexcloud.net'&&u.pathname==='/miafan-studio-private/studio-video/original/'+id+'/'+part&&u.searchParams.get('X-Amz-Expires')==='60'&&u.searchParams.has('X-Amz-Signature')?u.href:'';}catch{return '';}
}
let posterEpoch=0;
const posterCards=new Map();
async function sharpPoster(row,still,apply){
 if(row.access!=='vip'||tier()<3)return;
 const epoch=posterEpoch,valid=()=>epoch===posterEpoch&&tier()>=3&&still();
 try{
  const result=await req('poster?id='+row.id);
  if(!valid())return;
  const url=signedURL(result.url,row.id,'poster-hd.webp');if(!url)return;
  const img=new Image();img.referrerPolicy='no-referrer';img.src=url;
  await img.decode();
  if(valid())apply(url);
 }catch{/* Old releases and failed requests retain the public blurred cover. */}
}
function clearPosterCard(node){
 if(!posterCards.delete(node))return;
 const row=select(node.dataset.foxMedia),img=node.querySelector('img');
 if(row&&img){img.src=mediaURL(row,'poster');delete node.dataset.sharpPoster;lockCard(node,row);}
}
function sharpPosterCard(node,row){
 if(row.access!=='vip'||tier()<3||!node.isConnected||posterCards.has(node))return;
 const marker={},img=node.querySelector('img');if(!img)return;
 posterCards.set(node,marker);
 void sharpPoster(row,()=>node.isConnected&&posterCards.get(node)===marker,url=>{
  img.src=url;
  void img.decode().then(()=>{
   if(node.isConnected&&posterCards.get(node)===marker&&tier()>=3){
    node.dataset.sharpPoster='true';lockCard(node,row);
   }
  }).catch(()=>{});
 });
}
const canView=r=>r.access==='free'||tier()>=3;
function valid(x){return oid(x?.id)&&(x.packId===null||oid(x.packId))&&['vip','free'].includes(x.access)&&typeof x.title==='string'&&x.title.length<=120&&Number.isInteger(x.width)&&Number.isInteger(x.height)&&x.width>=1&&x.width<=4096&&x.height>=1&&x.height<=4096;}
const visible=x=>valid(x)&&x.status==='published'&&mediaURL(x,'poster')&&(!x.packId||mediaURL(x,'teaser'));
async function ask(r){
 let d;try{d=await r.json();}catch{}if(!r.ok||!d)throw Object.assign(Error(messages[d?.error]||'Не удалось выполнить запрос. Попробуй ещё раз.'),{status:r.status});return d;
}
const req=(p,opts)=>window.foxieAccount.studioVideoRequest(p,opts).then(ask);
const get=p=>fetch(api+p,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(9000)}).then(ask);
function select(r){return rows.find(x=>x.id===r);}
const previewStyle=document.createElement('style');
previewStyle.textContent=`
 @keyframes fox-video-turn{to{transform:rotate(360deg)}}
 .fox-vwait,.fox-vstill{position:absolute;inset:0;pointer-events:none}
 .fox-vstill{z-index:1;background:radial-gradient(ellipse at top left,#813e68,#312049) center/cover no-repeat}
 .fox-vstill[hidden],.fox-vwait[hidden]{display:none!important}
 .fox-vwait{z-index:3;display:grid;place-content:center}
 .fox-vwait::before{content:"";display:block;width:40px;height:40px;border-radius:50%;box-sizing:border-box;border:3px solid #ffffff59;border-top-color:white;border-right-color:white;box-shadow:0 0 0 7px #160e24aa,inset 0 0 0 24px #160e24aa;animation:fox-video-turn .85s linear infinite}
 @media(prefers-reduced-motion:reduce){.fox-vwait::before{animation:none}}
 .fox-release-video[data-tap-play]::before{display:none!important}
 .fox-release-video[data-tap-play]::after{content:"▶";position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:32px;text-shadow:0 2px 6px #000}
 .fox-release-video:has(.fox-vwait:not([hidden]))::before{display:none!important}
 .fox-release-video[data-locked="pending"]>:is(img,video,.pack-video-lock),
 .fox-release-video[data-locked="false"]:not([data-sharp-poster])>img,
 .fox-release-video[data-locked="false"]:not([data-sharp-video])>video,
 .fox-release-video[data-locked="false"]>.pack-video-lock{visibility:hidden!important}
 .foxpack .fox-release-video:is([data-locked="pending"],[data-locked="false"]):not([data-sharp-poster],[data-sharp-video]){
  background:radial-gradient(ellipse at 12% 0%,#a14b79,transparent 58%),linear-gradient(145deg,#502b65,#30204d 65%,#644982)!important;
 }
 .fox-release-video:is([data-locked="pending"],[data-locked="false"]):not([data-sharp-poster],[data-sharp-video])::before{
  content:"▶";position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:clamp(23px,4vw,44px);
 }
 .fox-video-dialog .fox-cover-preview{display:block;max-height:38dvh;max-width:100%;margin:12px auto;border-radius:12px}
 .fox-video-dialog .fox-cover-preview[hidden]{display:none}
 .fox-video-dialog input[type=file]{width:100%;max-width:100%;box-sizing:border-box}
 .fox-video-dialog .fox-cover-save:not(:disabled){background:#873367;color:white}
 .fox-video-dialog [data-vip-cover][hidden]{display:none!important}
 .fox-video-dialog button{white-space:normal;overflow-wrap:anywhere}

 [data-foxie-club-pending]>:is(.fm3-club-glass,.m7-thumb-lock,.fm3-studio-lock-glass,.fls-caption),
 [data-wait-art]>:is(.fm3-club-glass,.m7-thumb-lock,.fm3-studio-lock-glass,.fls-caption,.fm3-studio-teaser,.lf-locked-teaser){visibility:hidden!important}
`;
document.head.append(previewStyle);
function checkingClub(){
 const a=window.foxieAccount;
 return !a||a.isStudioRecovering?.()||a.isSignedIn?.()&&a.clubCurrent?.()==null;
}
// Suppress the public lock during the first paint, before the gallery renderer runs.
function prepareArt(){
 const account=window.foxieAccount;
 const rank=account?.clubCurrent?.();
 const pending=checkingClub();
 for(const el of document.querySelectorAll('.ob-gallery .fm3-studio-locked-tile,#lf2 .lf-studio-art .lf-locked-link,.fm3-view-dialog[open] .fm3-stage,.fm3-view-dialog[open] .fm3-film>button')){
  const card=el.closest('[data-studio-feed-id]');
  const id=el.dataset.id||el.querySelector('[data-g-action="studio-locked"]')?.dataset.id;
  const item=card?window.foxieLivingFeedServer?.post?.(card.dataset.studioFeedId):id?window.foxieGalleryStudio?.record?.(id):null;
  const required=item?.clubTier;
  el.toggleAttribute('data-wait-art',!!(pending||required&&rank>=required));
 }
}
new MutationObserver(records=>{
 if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1)))prepareArt();
}).observe(document.body,{childList:true,subtree:true});
for(const event of ['foxie:club-status-confirmed','foxie:feed-account-change','foxie:club-session-cleared'])window.addEventListener(event,prepareArt);
prepareArt();
function teaser(r,fullCard=false){
 if(r.access==='vip'&&['#gallery','#feed'].includes(location.hash))fullCard=true;
 const poster=mediaURL(r,'poster');
 if(!poster)return '';
 return `<span class="pack-video-cover fox-release-video" data-fox-media="${r.id}"${fullCard?' data-fox-full-card':''}${r.access==='vip'?' data-locked="pending"':''} style="--cover-ratio:${r.width/r.height}"><img src="${poster}" loading="lazy" decoding="async" alt=""><video muted playsinline loop hidden preload="none" aria-hidden="true"></video>${r.access==='vip'?'<small class="pack-video-lock">🔒 FOXIE CLUB · VIP</small>':''}</span>`;
}
const visibleCards=new Map();
const homeRoute=()=>['','#home'].includes(location.hash);
const fullCardRoute=()=>homeRoute()&&tier()>=3||location.hash==='#feed'||location.hash==='#gallery';
function lockCard(node,row){
 if(row?.access!=='vip')return;
 const denied=playingCard?.node===node&&playingCard.denied;
 const locked=denied?'true':tier()>=3?'false':checkingClub()?'pending':'true';
 if(node.dataset.locked!==locked)node.dataset.locked=locked;
}
let playingCard=null, cardGeneration=0, cardFrame=0;
// The first frame replaces the cover. Rebuffering keeps the last frame visible.
function videoWait(host,v,still=null){
 const ring=el('span');ring.className='fox-vwait';ring.hidden=true;
 ring.setAttribute('role','status');ring.setAttribute('aria-label','Загрузка видео');
 host.append(ring);
 const events=new AbortController();
 let timer;
 function hide(){clearTimeout(timer);ring.hidden=true;}
 function show(){
  clearTimeout(timer);ring.hidden=false;
  timer=setTimeout(()=>{
   hide();
   if(still)v.dispatchEvent(new Event('fox-timeout'));
   else host.dataset.tapPlay='';
  },35000);
 }
 function ready(){hide();delete host.dataset.tapPlay;if(still)still.hidden=true;}
 const on=(key,fn)=>v.addEventListener(key,fn,{signal:events.signal});
 on('waiting',()=>{if(!v.paused&&!v.ended)show();});
 on('playing',ready);
 on('pause',hide);on('ended',hide);
 return {show,hide,ready,close(){hide();events.abort();ring.remove();}};
}
function resetCardMedia(node){
 const v=node?.querySelector('video');if(!v)return;
 delete node.dataset.tapPlay;v.onerror=null;v.pause();v.hidden=true;
 delete node.dataset.sharpVideo;lockCard(node,select(node.dataset.foxMedia));
 if(v.hasAttribute('src')){v.removeAttribute('src');v.load();}
}
function stopCard(){
 if(!playingCard)return;
 const {node,wait}=playingCard;wait.close();playingCard=null;cardGeneration++;
 resetCardMedia(node);
}
function pickCard(){
 cardFrame=0;
 if(document.hidden||view||!fullCardRoute()||matchMedia('(prefers-reduced-motion: reduce)').matches){stopCard();return;}
 const feed=location.hash==='#feed',height=innerHeight;
 let best=null,score=-Infinity;
 for(const [node,observedRatio] of visibleCards){
  if(!node.isConnected){visibleCards.delete(node);continue;}
  if(!feed&&observedRatio<.35)continue;
  const r=node.getBoundingClientRect();
  // A full-width portrait can be taller than the viewport in the feed.
  const ratio=feed?(Math.min(r.bottom,height)-Math.max(r.top,0))/Math.max(1,Math.min(r.height,height)):observedRatio;
  if(ratio<.35)continue;
  const next=ratio-Math.abs(r.y+r.height/2-height/2)/Math.max(height,1)*.25;
  if(next>score){best=node;score=next;}
 }
 const row=best&&select(best.dataset.foxMedia);
 if(row?.access==='vip'&&checkingClub()){stopCard();return;}
 const full=row&&canView(row);
 if(!row){stopCard();return;}
 if(playingCard?.node===best&&playingCard.row.id===row.id&&playingCard.row.access===row.access&&playingCard.full===full)return;
 stopCard();
 const slot={node:best,row,full};playingCard=slot;
 const generation=++cardGeneration,v=best.querySelector('video');
 const wait=slot.wait=videoWait(best,v);
 let retried=false;
 const active=()=>generation===cardGeneration&&playingCard===slot&&best.isConnected&&!document.hidden&&!view&&fullCardRoute()&&select(row.id)?.access===row.access&&(!slot.full||canView(row));
 function put(src,authorized=false){
  if(!active()||!src)return;
  delete best.dataset.tapPlay;wait.show();v.muted=true;v.src=src;
  const current=()=>active()&&v.getAttribute('src')===src;
  void v.play().then(()=>{
   if(!current())return;
   wait.ready();v.hidden=false;
   if(authorized){best.dataset.sharpVideo='true';lockCard(best,row);}
  }).catch(()=>{
   if(current()){wait.hide();best.dataset.tapPlay='';}
  });
 }
 function locked(){
  if(!active())return;
  best.dataset.locked='true';
  resetCardMedia(best);
  v.onerror=()=>{if(active()){wait.hide();resetCardMedia(best);best.dataset.tapPlay='';}};
  put(mediaURL(row,'teaser'));
 }
 async function startFull(){
  wait.show();
  try{
   const q=await (row.access==='free'?get('play?id='+row.id):req('play?id='+row.id));
   if(!active())return;
   const src=signedURL(q.url,row.id);if(!src)throw Error('Видео недоступно.');

   v.onerror=()=>{if(active()){if(!retried){retried=true;v.hidden=true;delete best.dataset.sharpVideo;lockCard(best,row);void startFull();}else{wait.hide();resetCardMedia(best);best.dataset.tapPlay='';}}};
   trackLength(v,row,src);put(src,row.access==='vip');
  }catch(e){
   if(!active())return;
   wait.hide();resetCardMedia(best);best.dataset.tapPlay='';
   if(row.access==='vip'&&[401,403].includes(e.status)){slot.denied=true;clearPosterCard(best);locked();}
  }
 }
 if(full)void startFull();else locked();
}
function scheduleCard(){if(!cardFrame)cardFrame=requestAnimationFrame(pickCard);}
const io='IntersectionObserver'in window?new IntersectionObserver(es=>{
 for(const e of es){
  const node=e.target,v=node.querySelector('video'),r=select(node.dataset.foxMedia);
  if(!v||!r||!node.isConnected){io.unobserve(node);visibleCards.delete(node);continue;}
  if('foxFullCard' in node.dataset||homeRoute()&&r.access==='vip'&&tier()>=3){if(e.isIntersecting){visibleCards.set(node,e.intersectionRatio);sharpPosterCard(node,r);}else{visibleCards.delete(node);clearPosterCard(node);}continue;}
  visibleCards.delete(node);clearPosterCard(node);
  if(e.isIntersecting&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(!v.getAttribute('src'))v.src=mediaURL(r,'teaser');
   const publicSrc=mediaURL(r,'teaser');
   void v.play().then(()=>{if(node.isConnected&&v.getAttribute('src')===publicSrc&&!(homeRoute()&&r.access==='vip'&&tier()>=3))v.hidden=false;}).catch(()=>{});
  }else if(!v.paused)v.pause();
 }
 scheduleCard();
},{threshold:[0,.2,.35,.55,.75,1]}):null;
function clipLinks(r){const u=new URL(location.href);u.searchParams.delete('collection');u.searchParams.set('video',r.id);u.hash='gallery';return u.pathname+u.search+u.hash;}
const records=()=>rows.filter(r=>!r.packId).map(r=>({id:'video-'+r.id,videoId:r.id,galleryPack:true,foxVideo:true,format:'Видео',kind:'arts',serverKind:'art',serverFeed:true,type:'Видео',title:r.title,desc:'',heroes:[],createdAt:r.publishedAt,publishedAt:Date.parse(r.publishedAt)||0,access:r.access==='vip'?'club':'free',hasClub:r.access==='vip',hasFree:r.access==='free'}));
// Standalone clips have no server reaction endpoint. Keep a device-local favorite.
const clipKey=id=>'foxie.video.favorite.'+id;
function clipHeart(id){
 let liked=false;
 try{liked=localStorage.getItem(clipKey(id))==='1';}catch{}
 return `<div class="lf-actions"><button type="button" aria-label="Нравится · на этом устройстве" aria-pressed="${liked}" data-clip-heart="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21 3.5 12.4C-2 6.5 6 0 12 6.1 18 0 26 6.5 20.5 12.4Z"/></svg></button></div>`;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-clip-heart]');if(!b)return;
 const on=b.getAttribute('aria-pressed')!=='true';
 b.setAttribute('aria-pressed',String(on));
 try{const key=clipKey(b.dataset.clipHeart);if(on)localStorage.setItem(key,'1');else localStorage.removeItem(key);}catch{}
});
const clipTimes=new Map();
function clipClock(seconds){
 const t=Math.max(1,Math.round(seconds));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
}
function trackLength(v,r,src){
 const read=()=>{
  if(v.getAttribute('src')!==src||!Number.isFinite(v.duration)||v.duration<=0)return;
  clipTimes.set(r.id,v.duration);
  for(const badge of root.querySelectorAll('[data-clip-time="'+r.id+'"]'))badge.textContent=clipClock(v.duration);
 };
 v.addEventListener('loadedmetadata',read,{once:true});
}
function clipBadge(r){
 const length=clipTimes.get(r.id)||Number(r.durationSeconds||r.duration_seconds||r.duration||r.durationMs/1000);
 return `<span class="fx-media-badge"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20z"/></svg><span data-clip-time="${r.id}">${length>0&&Number.isFinite(length)?clipClock(length):'Видео'}</span></span>`;
}
function standaloneTile(record,surface){
 const r=select(record.videoId);if(!r)return '';
 if(surface==='feed'||surface==='gallery'){
  const feed=surface==='feed';
  const date=new Date(r.publishedAt);
  const day=Number.isFinite(+date)?date.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'';
  const link=`<a class="${feed?'pack-feed-cover':'fm3-open'}" data-fox-video-open="${r.id}" href="${esc(clipLinks(r))}" aria-label="${esc('Открыть видео: '+r.title)}">${teaser(r,true)}${clipBadge(r)}${feed?'':'<span class="pack-gallery-label">'+esc(r.title)+'</span>'}</a>`;
  return feed?`<article class="lf-post foxpack lf-type-video" data-lf-post="${esc(record.id)}"><header class="lf-editorial-head"><b>Видео</b><time>${day}</time></header>${link}<div class="lf-copy">${clipHeart(r.id)}<h3>${esc(r.title)}</h3></div></article>`:`<article class="fm3-tile foxpack foxpack-inline" data-g-card="${esc(record.id)}">${link}</article>`;
 }
 const caption=`<span class="pack-caption"><small class="pack-tag">Видео</small><strong>${esc(r.title)}</strong></span>`;
 const link=`<a class="${surface==='gallery'?'fm3-open':'pack-card'}" data-fox-video-open="${r.id}" aria-label="${esc('Открыть видео: '+r.title)}" href="${esc(clipLinks(r))}">${teaser(r,surface==='feed'||surface==='gallery')}${caption}</a>`;
 return surface==='home'?link:`<article class="${surface==='gallery'?'fm3-tile foxpack foxpack-inline':'lf-post foxpack'}" data-${surface==='gallery'?'g-card':'lf-post'}="${esc(record.id)}">${link}</article>`;
}
function refresh(force=false){
 if(job||!force&&Date.now()-loaded<30000)return job;
 loaded=Date.now();job=get('list').then(({items})=>{
  const next=Array.isArray(items)?items.filter(visible):[],changed=JSON.stringify(next)!==JSON.stringify(rows);
  rows=next;byPack=new Map(rows.filter(r=>r.packId).map(r=>[r.packId,r]));
  if(changed){
   window.fm2Gallery?.refreshStudio?.();
   window.foxieLivingFeed?.serverRefresh?.();
   // Feed tiles read byPack directly. Invalidating here discards an in-flight
   // collections response and needlessly downloads the entire list again.
   if(location.hash!=='#feed')window.foxieGalleryPacks?.invalidate?.();
   root.querySelector('[data-fox-video-home]')?.remove();
  }
 }).catch(()=>{}).finally(()=>{job=null;schedule();});return job;
}
function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync();});}
function sync(){
 const r=location.hash.slice(1)||'home';
 if(['home','feed','gallery','club','club-compare'].includes(r)&&Date.now()-loaded>=30000)refresh();
 if(isAdmin()){
  const shell=root.querySelector('.foxie-studio-shell');
  if(shell&&!shell.querySelector('[data-fox-video-editor]')){
   const b=el('button','Видео');b.type='button';b.dataset.foxVideoEditor='';b.onclick=studio;(shell.querySelector('h1')||shell.firstElementChild)?.after(b);
  }
 }else if(editor?.open)editor.close();
 const home=root.querySelector('[data-fox-video-home]');
 if(r==='home'&&!home&&records().length){
  const block=el('section');block.className='foxpack foxpack-vitrine';block.dataset.foxVideoHome='';
  block.innerHTML='<h2>Новые видео</h2><div class="pack-grid">'+records().slice(0,4).map(v=>standaloneTile(v,'home')).join('')+'</div>';
  const neighbor=root.querySelector('[data-pack-route=home]')||root.querySelector('.fx44-home-wrap > #home-gallery,[data-bd-section=feed],.fx44-home-feed');
  if(neighbor)neighbor.after(block);else root.append(block);
 }else if(r!=='home')home?.remove();
 if(tier()!==lastTier){
  const wasVIP=lastTier>=3;lastTier=tier();
  if(wasVIP&&lastTier<3){if(playingCard?.row.access==='vip')stopCard();posterEpoch++;for(const node of posterCards.keys())clearPosterCard(node);if(view?.vip)view.close();}
  else if(lastTier>=3){for(const node of visibleCards.keys()){const row=select(node.dataset.foxMedia);if(row)sharpPosterCard(node,row);}if(view?.vip)view.upgrade?.();}
  if(homeRoute()&&wasVIP!==(lastTier>=3))for(const node of root.querySelectorAll('[data-fox-media][data-observed]')){
   const row=select(node.dataset.foxMedia);
   if(row?.access!=='vip')continue;
   visibleCards.delete(node);resetCardMedia(node);io?.unobserve(node);io?.observe(node);
  }
 }
 for(const node of root.querySelectorAll('[data-fox-media]')){
  const row=select(node.dataset.foxMedia);if(!row)continue;
  lockCard(node,row);
  if(!node.hasAttribute('data-observed')){node.setAttribute('data-observed','');io?.observe(node);}
 }
 scheduleCard();
}
function modal(title){
 const d=el('dialog'),head=el('h2',title),close=el('button','Закрыть');d.className='fox-video-dialog';close.type='button';
 head.id='fox-video-title-'+crypto.randomUUID();d.setAttribute('aria-labelledby',head.id);
 close.addEventListener('click',()=>d.close());d.append(head,close);document.body.append(d);
 d.addEventListener('close',()=>d.remove(),{once:true});return d;
}
function open(r,trigger,resume){
 if(!r||view||(typeof window.fm2Gallery?.openVideo!=='function'))return;
 const gallery=window.fm2Gallery;
 const title=r.title||'Видео коллекции';
 let active=true,refreshed=false,requesting=false,full=false,sharpURL='',posterTry=0;
 let wantsSound=Boolean(trigger&&(navigator.userActivation?.isActive??true));
 let playAttempt=0;
 const close=next=>gallery.closeCollection(next);
 const overlay=gallery.openVideo(trigger,{step(){},closed(){
  active=false;wait.close();still.remove();v.pause();v.removeAttribute('src');v.load();
  if(view?.overlay===overlay)view=null;
  scheduleCard();
 }},resume);
 if(!overlay)return;
 stopCard();
 view={overlay,vip:r.access==='vip',close,upgrade:()=>{if(active&&!full&&!lockedBox.hidden){requestPoster();void playback();}}};
 gallery.paintCollection({video:true,title,label:'FOXIE Studio · Видео',meta:r.access==='vip'?'Видео':'Бесплатно',
  stage:'<video data-fox-video-stage muted playsinline preload="auto" aria-label="Видео"></video><div data-fox-video-gate class="fox-video-gate" hidden></div><button type="button" class="fox-video-tap-sound" hidden>Включить звук</button>',
  actions:'<button type="button" data-fox-play hidden>Пауза</button><button type="button" data-fox-sound hidden>Включить звук</button><label class="fox-video-seek" hidden>Перемотка <input type="range" min="0" max="0" step="0.05" value="0" aria-label="Перемотка видео"></label><output data-fox-time hidden></output><p data-fox-status role="status"></p><button type="button" data-fox-retry hidden>Повторить</button>'});
 const v=overlay.querySelector('[data-fox-video-stage]'),status=overlay.querySelector('[data-fox-status]'),lockedBox=overlay.querySelector('[data-fox-video-gate]');
 const still=el('span');still.className='fox-vstill';still.setAttribute('aria-hidden','true');
 v.after(still);
 const wait=videoWait(v.parentElement,v,still);
 function cover(url){v.poster=url;still.style.backgroundImage='url("'+url+'")';still.style.backgroundSize='contain';}
 const card=trigger?.closest?.('[data-fox-video-open]')?.querySelector('[data-sharp-poster] img');
 if(r.access==='vip'&&tier()>=3&&card)sharpURL=signedURL(card.src,r.id,'poster-hd.webp')||'';
 cover(sharpURL||mediaURL(r,'poster'));
 wait.show();
 function requestPoster(){
  const n=++posterTry;
  void sharpPoster(r,()=>active&&n===posterTry,url=>{sharpURL=url;cover(url);v.classList.remove('fox-video-blur');});
 }
 const retry=overlay.querySelector('[data-fox-retry]'),play=overlay.querySelector('[data-fox-play]'),sound=overlay.querySelector('[data-fox-sound]');
 const tapSound=overlay.querySelector('.fox-video-tap-sound');
 const stage=overlay.querySelector('.fm3-stage');
 const seek=overlay.querySelector('.fox-video-seek input'),time=overlay.querySelector('[data-fox-time]');
 const fmt=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
 let scrubbing=false;
 function controls(){
  play.textContent=v.paused?'Воспроизвести':'Пауза';
  sound.textContent=v.muted?'Включить звук':'Выключить звук';
  if(Number.isFinite(v.duration)){
   seek.max=String(v.duration);if(!scrubbing)seek.value=String(v.currentTime);
   time.textContent=fmt(v.currentTime)+' / '+fmt(v.duration);
  }
 }
 for(const event of ['playing','pause','ended','loadedmetadata','timeupdate','volumechange'])v.addEventListener(event,controls);
 play.onclick=()=>{if(v.paused)tryPlay(wantsSound);else {playAttempt++;v.pause();}};
 sound.onclick=()=>{wantsSound=v.muted;tryPlay(wantsSound);};
 tapSound.onclick=()=>{wantsSound=true;tryPlay(true);};
 seek.addEventListener('pointerdown',()=>{scrubbing=true;});
 seek.addEventListener('pointercancel',()=>{scrubbing=false;});
 seek.addEventListener('change',()=>{if(Number.isFinite(v.duration))v.currentTime=Number(seek.value);scrubbing=false;});
 seek.addEventListener('input',()=>{time.textContent=fmt(Number(seek.value))+' / '+fmt(v.duration);});
 function togglePanels(){stage?.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));}
 function revealPanels(){if(overlay.classList.contains('fm3-clean'))togglePanels();}
 function tryPlay(withSound=false){
  if(v.readyState<3)wait.show();
  const attempt=++playAttempt;
  v.muted=!withSound;tapSound.hidden=true;
  const current=()=>active&&attempt===playAttempt;
  const failed=e=>{
   if(!current())return;
   wait.hide();
   if(full&&e?.name!=='NotAllowedError'&&e?.name!=='AbortError'){status.textContent='Не удалось запустить видео.';retry.hidden=false;revealPanels();}
   if(e?.name==='NotAllowedError'&&full){status.textContent='Нажми «Воспроизвести», чтобы запустить видео.';revealPanels();controls();}
  };
  void v.play().catch(e=>{
   if(!current())return;
   if(withSound&&e?.name==='NotAllowedError'){
    v.muted=true;tapSound.hidden=false;
    void v.play().catch(failed);
   }else failed(e);
  });
 }
 v.muted=true;
 const setControls=show=>{for(const t of [play,sound,seek.parentElement,time])t.hidden=!show;};
 function locked(){
  posterTry++;sharpURL='';full=false;tapSound.hidden=true;setControls(false);retry.hidden=true;v.muted=true;v.loop=true;v.classList.add('fox-video-blur');
  v.pause();wait.hide();still.hidden=false;cover(mediaURL(r,'poster'));
  const src=mediaURL(r,'teaser');
  if(src&&!matchMedia('(prefers-reduced-motion: reduce)').matches){wait.show();v.src=src;tryPlay();}
  else if(v.hasAttribute('src')){v.removeAttribute('src');v.load();}
  status.textContent='';lockedBox.hidden=false;
  const note=el('strong','Полный ролик доступен с VIP.');
  const club=el('button','Открыть FOXIE CLUB');
  club.onclick=()=>close(()=>{location.hash='club';});lockedBox.replaceChildren(note,club);
 }
 async function playback(reload=false){
  if(requesting||!active)return;requesting=true;retry.hidden=true;wait.show();
  const pos=reload?v.currentTime:0;
  try{
   status.textContent='Подключаю видео…';
   const q=r.access==='free'?await get('play?id='+r.id):await req('play?id='+r.id);
   const src=signedURL(q.url,r.id);if(!src)throw Error('Видео недоступно.');
   if(!active)return;
   if(pos)v.addEventListener('loadedmetadata',()=>{if(active&&Number.isFinite(v.duration))v.currentTime=Math.min(pos,v.duration);},{once:true});
   full=true;lockedBox.hidden=true;v.loop=true;v.classList.remove('fox-video-blur');cover(sharpURL||mediaURL(r,'poster'));
   setControls(true);trackLength(v,r,src);v.src=src;status.textContent='';tryPlay(wantsSound);controls();
  }catch(e){if(active){if([401,403].includes(e.status))locked();else{wait.hide();status.textContent=e.message;retry.hidden=false;revealPanels();}}}
  finally{requesting=false;}
 }
 v.addEventListener('fox-timeout',()=>{
  if(active){status.textContent='Загрузка занимает больше времени, чем обычно.';retry.hidden=false;revealPanels();}
 });
 v.addEventListener('playing',()=>{status.textContent='';retry.hidden=true;});
 v.addEventListener('error',()=>{
  if(!active)return;
  wait.hide();
  if(full&&!refreshed){refreshed=true;void playback(true);}
  else {status.textContent='Не удалось загрузить видео.';retry.hidden=false;revealPanels();}
 });
 retry.onclick=()=>{refreshed=false;if(waitAttempts>40){waitAttempts=0;retry.hidden=true;begin();return;} if(full||r.access==='free'||window.foxieAccount?.isSignedIn?.())void playback(true);else locked();};
 v.addEventListener('click',togglePanels);
 stage?.focus({preventScroll:true});
 let waitAttempts=0;
 function begin(){
  if(!active)return;
  if(r.access==='vip'&&checkingClub()&&!window.foxieAccount?.isSignedIn?.()){
   if(++waitAttempts>40){wait.hide();status.textContent='Не удалось проверить доступ';retry.hidden=false;return;}
   status.textContent='Подключаю видео…';setTimeout(begin,300);return;
  }
  if(r.access==='free'||window.foxieAccount?.isSignedIn?.()){requestPoster();void playback();}else locked();
 }
 begin();
}
async function stage(file,slide=false,blur=slide,coverFile=null){
 if(!file?.size||file.size>32*1024*1024||!/^video\/mp4$/.test(file.type))throw Error(messages.format);
 const {makeCoverPreview}=await import('./foxie-video-preview.mjs?v=vipcovers1');
 const media=await makeCoverPreview(file,{mp4Only:true,blur,privatePoster:blur&&!slide,coverFile});
 const f=new FormData();f.append('full',file,'full.mp4');f.append('preview',media.preview,'loop.mp4');f.append('poster',media.poster,'poster.webp');
 if(media.sharp)f.append('sharp',media.sharp,'poster-hd.webp');
 if(slide)f.append('usage','collection');
 return (await req('stage',{method:'POST',body:f})).item;
}
function editCover(item,parent,status){
 if(!isAdmin()||!parent.open)return;
 const dialog=modal('Обложка VIP · '+item.title);
 const label=el('label','Выбрать изображение'),input=el('input');
 input.type='file';input.accept='image/jpeg,image/png,image/webp';label.append(input);
 const preview=el('img'),note=el('p'),save=el('button','Сохранить обложку');
 preview.className='fox-cover-preview';preview.alt='Как будет выглядеть обложка';preview.hidden=true;
 save.type='button';save.className='fox-cover-save';save.disabled=true;
 note.setAttribute('role','status');
 dialog.append(el('p','Только для VIP в ленте и галерее. Видео и размытое превью для гостей останутся прежними.'),
  label,el('small','JPG, PNG или WebP до 12 МБ. Кадрирование по центру под размер видео.'),preview,note,save);
 let image=null,local='',seq=0,saving=false;
 function reset(){if(local)URL.revokeObjectURL(local);local='';image=null;preview.removeAttribute('src');preview.hidden=true;save.disabled=true;}
 dialog.onclose=()=>{seq++;reset();};
 parent.addEventListener('close',()=>dialog.close(),{once:true});
 dialog.oncancel=e=>{if(saving)e.preventDefault();};
 input.onchange=async()=>{
  const ticket=++seq,file=input.files[0];reset();note.textContent='';
  if(!file)return;
  try{
   const {makeUploadedPoster}=await import('./foxie-video-preview.mjs?v=vipcovers1');
   const blob=await makeUploadedPoster(file,item.width,item.height);
   if(seq!==ticket||!dialog.open)return;
   image=blob;local=URL.createObjectURL(blob);preview.src=local;preview.hidden=false;save.disabled=false;
  }catch(e){if(seq===ticket)note.textContent=e.message;}
 };
 save.onclick=async()=>{
  if(!image||saving||!isAdmin()||!parent.open)return;
  const close=dialog.querySelector('button');
  saving=close.disabled=input.disabled=save.disabled=true;
  note.textContent='Сохраняю обложку…';
  try{
   const body=new FormData();body.set('id',item.id);body.set('sharp',image,'poster-hd.webp');
   const result=await req('cover',{method:'POST',body});
   if(result.id!==item.id||!result.saved)throw Error('Не удалось подтвердить сохранение.');
   for(const node of [...posterCards.keys()])if(node.dataset.foxMedia===item.id)clearPosterCard(node);
   status.textContent='Обложка «'+item.title+'» сохранена для VIP.';dialog.close();
   if(parent.open)status.scrollIntoView({block:'nearest'});
  }catch(e){note.textContent=e.message;}
  finally{saving=close.disabled=input.disabled=save.disabled=false;}
 };
 dialog.showModal();
}
function studio(){
 if(!isAdmin()||editor?.open)return;
 const d=modal('Видео FOXIE Studio');editor=d;
 d.classList.add('fox-video-studio');const status=el('p'),list=el('div');status.setAttribute('role','status');
 const f=el('form');f.innerHTML='<label>Название <input name="title" maxlength="120" required></label><label>Файл MP4 <input name="video" type="file" accept=".mp4,video/mp4"></label><label>Назначение <select name="pack"><option value="">Отдельное видео</option></select></label><label>Доступ <select name="access"><option value="vip">VIP</option><option value="free">Бесплатно</option></select></label><label data-vip-cover>Обложка для VIP в ленте и галерее <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="fox-vip-cover-help"><small id="fox-vip-cover-help">JPG, PNG или WebP до 12 МБ. Картинка обрезается по центру. Для гостей останется размытое превью из видео. Если не выбрать файл, Studio возьмёт первый кадр.</small></label><button type="submit">Опубликовать видео</button>';
 d.append(status,f,list);d.showModal();
 let selected=null,selectedFile=null,selectedAccess=null,selectedCover=null,busy=false;
 const updateCover=()=>{
  const eligible=!f.elements.pack.value&&f.elements.access.value==='vip';
  const field=f.elements.cover;field.disabled=!eligible;
  f.querySelector('[data-vip-cover]').hidden=!eligible;
  if(!eligible)field.value='';
 };
 f.elements.pack.onchange=()=>{f.elements.access.disabled=!!f.elements.pack.value;if(f.elements.pack.value)f.elements.access.value='vip';updateCover();};
 f.elements.access.onchange=updateCover;updateCover();
 window.foxieAccount.galleryPackRequest('studio').then(ask).then(r=>{for(const pack of (r.packs||[]))if(oid(pack.id)&&pack.status==='published'){const o=el('option',pack.data?.title||'Коллекция');o.value=pack.id;f.elements.pack.append(o);}}).catch(()=>{});
 function renderList(items){
  if(!d.open)return;
  list.replaceChildren();
  const validItems=items.filter(valid);
  for(const [state,title] of [['published','Опубликованные видео'],['draft','Черновики'],['archived','В архиве']]){
   const group=validItems.filter(item=>item.status===state);
   if(!group.length&&state!=='published')continue;
   const section=el('section'),heading=el('h3',title),entries=el('ul');
   heading.id='fox-video-list-'+state;section.setAttribute('aria-labelledby',heading.id);
   section.append(heading);list.append(section);
   if(!group.length){section.append(el('p','Опубликованных видео пока нет.'));continue;}
   section.append(entries);
   for(const item of group){
    const box=el('li'),text=item.title||'Черновик видео';box.append(el('strong',text));
    if(item.status==='draft'){
     const use=el('button','Использовать');use.type='button';use.onclick=()=>{if(busy)return;selected=item;selectedFile=null;f.elements.video.value='';f.elements.cover.value='';selectedCover=null;status.textContent='Черновик выбран.';};box.append(' ',use);
    }
    if(item.status!=='archived'){
     const p=el('button','Посмотреть');p.type='button';p.onclick=async()=>{try{const q=await req('preview?id='+item.id),src=signedURL(q.url,item.id);if(!d.open)return;if(!src)throw Error('Видео недоступно.');const v=modal('Предпросмотр видео'),m=el('video');m.src=src;m.controls=true;m.playsInline=true;v.append(m);v.showModal();v.addEventListener('close',()=>{m.pause();m.removeAttribute('src');m.load();},{once:true});}catch(e){status.textContent=e.message;}};
     const a=el('button',state==='published'?'Удалить видео':'В архив');a.type='button';
     a.setAttribute('aria-label',(state==='published'?'Удалить видео: ':'В архив: ')+text);
     a.onclick=async()=>{
      if(busy||!isAdmin()||!confirm('Убрать «'+text+'» '+(state==='published'?'с сайта':'из черновиков')+'? Файл останется в архиве.'))return;
      const submit=f.querySelector('button[type=submit]');busy=true;a.disabled=true;submit.disabled=true;
      try{
       await req('archive',{method:'POST',body:{id:item.id}});
       if(selected?.id===item.id){selected=null;selectedFile=null;}
       renderList(validItems.map(v=>v.id===item.id?{...v,status:'archived'}:v));
       status.textContent=state==='published'?'Видео убрано с сайта. Файл в архиве.':'Черновик в архиве.';
       await refresh(true);
      }catch(e){if(d.open)status.textContent=e.message;}finally{busy=false;a.disabled=false;submit.disabled=false;}
     };
     box.append(' ',p);
     if(state==='published'&&!item.packId&&item.access==='vip'){
      const change=el('button','Изменить обложку');change.type='button';
      change.onclick=()=>{if(!busy)editCover(item,d,status);};
      box.append(' ',change);
     }
     box.append(' ',a);
    }
    entries.append(box);
   }
  }
 }
 async function update(){
  const {items}=await req('list');renderList(Array.isArray(items)?items:[]);
 }
 f.onsubmit=async e=>{
  e.preventDefault();if(busy||!isAdmin())return;
  const file=f.elements.video.files[0],title=f.elements.title.value.trim(),packId=f.elements.pack.value||null,access=packId?'vip':f.elements.access.value;
  const coverFile=(!packId&&access==='vip'&&f.elements.cover.files[0])||null;
  if(coverFile&&!file){status.textContent='Для нового видео выбери MP4. Для опубликованного нажми «Изменить обложку» в списке ниже.';return;}
  if(!title||!file&&!selected){status.textContent='Укажи название и выбери файл или черновик.';return;}
  const button=f.querySelector('button');busy=true;button.disabled=true;
  try{
   if(file&&(file!==selectedFile||access!==selectedAccess||coverFile!==selectedCover)){status.textContent='Готовлю превью и загружаю MP4…';selected=await stage(file,false,access==='vip',coverFile);selectedFile=file;selectedAccess=access;selectedCover=coverFile;}
   if(!d.open||!isAdmin())return;
   status.textContent='Публикую…';await req('publish',{method:'POST',body:{id:selected.id,title,packId,access}});
   status.textContent='Видео опубликовано.';selected=null;selectedFile=null;selectedCover=null;f.reset();f.elements.access.disabled=false;updateCover();
   await refresh(true);await update();
  }catch(e){if(d.open)status.textContent=e.message;}finally{busy=false;button.disabled=false;}
 };
 d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});d.querySelector('button').addEventListener('click',e=>{if(busy)e.stopImmediatePropagation();},{capture:true});
 void update().catch(e=>status.textContent=e.message);
}
async function collectionSlides(id){
 if(!oid(id))return [];
 const data=await get('collection?id='+id);
 return (Array.isArray(data.items)?data.items:[]).filter(r=>visible(r)&&r.packId===id).slice(0,8);
}
function slideMarkup(r){
 return '<video data-fox-pack-video muted playsinline loop preload="metadata" aria-label="Видео"></video><div data-fox-slide-repair class="fox-slide-repair" hidden><button type="button">Запустить видео</button></div><div class="fox-video-gate" data-fox-slide-gate hidden><strong>Полный ролик доступен с VIP.</strong><button type="button" data-pclub>Открыть FOXIE CLUB</button></div>';
}
function mountSlide(r,stage){
 const v=stage?.querySelector('[data-fox-pack-video]');if(!v||!visible(r))return ()=>{};
 if(r.access==='free')v.poster=mediaURL(r,'poster');
 v.classList.toggle('fox-video-blur',r.access==='vip');
 const gate=stage.querySelector('[data-fox-slide-gate]'),repair=stage.querySelector('[data-fox-slide-repair]'),btn=repair.querySelector('button');
 const preferredSound=navigator.userActivation?.hasBeenActive===true;
 let alive=true,seq=0,locked=true;
 const current=n=>alive&&v.isConnected&&n===seq;
 function notice(label,action){btn.textContent=label;btn.onclick=action;repair.hidden=false;}
 async function startMedia(sound,n){
  repair.hidden=true;v.muted=!sound;
  try{await v.play();}
  catch(e){
   if(!current(n))return;
   if(sound&&e?.name==='NotAllowedError'){
    v.muted=true;
    try{await v.play();if(current(n))notice('Включить звук',()=>void startMedia(true,n));}
    catch{if(current(n))notice('Запустить видео',()=>void startMedia(true,n));}
   }else notice('Запустить видео',()=>void startMedia(!locked,n));
  }
 }
 function paint(src,teaser,n){
  if(!current(n))return;
  locked=teaser;gate.hidden=!teaser;
  v.classList.toggle('fox-video-blur',teaser);
  if(teaser||r.access==='free')v.poster=mediaURL(r,'poster');else v.removeAttribute('poster');v.src=src;
  void startMedia(!teaser&&preferredSound,n);
 }
 async function load(){
  const n=++seq;repair.hidden=true;
  if(r.access==='vip'&&checkingClub()){
   if(window.foxieAccount?.isSignedIn?.())try{await window.foxieAccount.clubTier();}catch{}
   if(!current(n))return;
   if(checkingClub()){notice('Повторить загрузку',()=>void load());return;}
  }
  if(r.access==='vip'&&tier()<3){paint(mediaURL(r,'teaser'),true,n);return;}
  try{
   const q=await (r.access==='free'?get('play?id='+r.id):req('play?id='+r.id));
   const src=signedURL(q.url,r.id);if(!src)throw Error('missing');
   paint(src,false,n);
  }catch(e){
   if(!current(n))return;
   if(r.access==='vip'&&[401,403,404].includes(e.status))paint(mediaURL(r,'teaser'),true,n);
   else notice('Повторить загрузку',()=>void load());
  }
 }
 v.addEventListener('error',()=>{if(alive&&v.isConnected)notice('Повторить загрузку',()=>void load());});
 const resume=()=>{if(alive&&locked)void load();};
 window.addEventListener('foxie:club-status-confirmed',resume);
 window.addEventListener('foxie:feed-account-change',resume);
 void load();
 return ()=>{window.removeEventListener('foxie:club-status-confirmed',resume);window.removeEventListener('foxie:feed-account-change',resume);alive=false;seq++;btn.onclick=null;v.pause();v.removeAttribute('src');v.load();};
}
async function previewCollectionDraft(id){
 if(!oid(id))throw Error('Ролик недоступен.');
 const res=await req('preview?id='+id),src=signedURL(res.url,id);
 if(!src)throw Error('Ролик недоступен.');
 return src;
}
window.foxieVideo=Object.freeze({prepareFeed:()=>refresh(),coverForPack:id=>teaser(byPack.get(id)??{}),records,standaloneTile,openCover:(id,trigger,resume)=>open(byPack.get(id),trigger,resume),hasPack:id=>byPack.has(id),collectionSlides,slideMarkup,mountSlide,stageForCollection:file=>stage(file,true),previewCollectionDraft});
document.addEventListener('click',e=>{const b=e.target.closest('[data-fox-video-open]');if(!b||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();e.stopPropagation();open(select(b.dataset.foxVideoOpen),b);},true);
new MutationObserver(changes=>{
 for(const change of changes)for(const node of change.removedNodes)if(node.nodeType===1&&!node.isConnected){
   if(node.matches('[data-fox-media]')){io?.unobserve(node);visibleCards.delete(node);posterCards.delete(node);}
   for(const v of node.querySelectorAll('[data-fox-media]')){io?.unobserve(v);visibleCards.delete(v);posterCards.delete(v);}
   if(playingCard&&!playingCard.node.isConnected)stopCard();
   for(const v of node.querySelectorAll('video'))if(!v.paused)v.pause();
 }
 schedule();
}).observe(root,{childList:true,subtree:true});
window.addEventListener('hashchange',schedule);
window.addEventListener('scroll',()=>{if(visibleCards.size)scheduleCard();},{capture:true,passive:true});
window.addEventListener('resize',scheduleCard,{passive:true});
window.addEventListener('foxie:club-status-confirmed',schedule);
window.addEventListener('foxie:club-session-cleared',()=>{posterEpoch++;for(const node of posterCards.keys())clearPosterCard(node);if(playingCard?.row.access==='vip')stopCard();if(view?.vip)view.close();schedule();});
window.addEventListener('foxie:feed-account-change',schedule);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCard();scheduleCard();if(document.hidden)for(const v of root.querySelectorAll('[data-fox-media] video'))v.pause();else for(const node of root.querySelectorAll('[data-fox-media]')){io?.unobserve(node);io?.observe(node);}});
const deep=new URL(location.href).searchParams.get('video');
if(oid(deep))void refresh(true)?.then(()=>open(select(deep)));
schedule();
})();
