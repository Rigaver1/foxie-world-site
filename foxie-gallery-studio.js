/* Ephemeral, public-preview-only Gallery records. Never mutates the local repository. */
(() => {
  'use strict';
  // Keep the existing glass overlay. Only fit the image and color its letterbox.
  const nativeFit=document.createElement('style');
  nativeFit.id='foxie-native-overlay-fit';
  nativeFit.textContent=`
@media (max-width:940px) {
  html[data-fox-mobile2] dialog.fm3-view-dialog .fm3-viewer > .fm3-stage:has(> img) {
    background:#000!important;
  }
  html[data-fox-mobile2] dialog.fm3-view-dialog .fm3-viewer > .fm3-stage > img {
    object-fit:contain!important;
    object-position:center;
  }
}
  `;
  document.head.append(nativeFit);
  const uuid=/^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
  const prefix='studio-';
  const heroNames=Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна'});
  let entries=new Map(), job=null, rerun=false, generation=0, refreshAt=0;
  const source=()=>window.foxieStudioPublic;
  function normalize(row,api){
    if(!row||typeof row.artId!=='string'||!uuid.test(row.artId))return null;
    const artId=row.artId.toLowerCase(), title=typeof row.title==='string'?row.title.trim():'';
    const date=Date.parse(row.publishedAt);
    if(!title||title.length>120||!Number.isFinite(date)||date>Date.now()+60000)return null;
    const club=row.access==='club',locked=row.access==='paid'||club;
    let url;
    if(!locked)try{
      url=new URL(api.previewURL(artId),location.href);
      const publicPath='/artworks/'+artId+'/preview';
      const loopback=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname);
      const local=loopback&&url.origin===location.origin&&url.pathname.endsWith(publicPath);
      const edge=location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true&&
        url.origin==='https://msrbkztfdemgntujpygh.supabase.co'&&
        url.pathname==='/functions/v1/foxie-studio-art'+publicPath;
      if(!local&&!edge||url.username||url.password||url.hash||url.search)return null;
    } catch {return null;}
    const size=n=>Number.isInteger(n)&&n>0&&n<=8192?n:0;
    return Object.freeze({
      id:prefix+artId, studioPublicArt:true, studioArtId:artId, kind:'arts',
      title, desc:typeof row.body==='string'?row.body.slice(0,2400):'',
      hero:'', heroes:Array.isArray(row.heroIds)?Object.keys(heroNames).filter(id=>row.heroIds.includes(id)).map(id=>heroNames[id]):[], tags:[], collection:typeof row.collectionName==='string'?row.collectionName:'', serverLocked:locked, clubTier:club&&[1,2,3].includes(row.clubTier)?row.clubTier:null, access:club?'club':locked?'paid':'free', price:0, publishedAt:date,
      preview:locked?'':url.href, width:size(row.width), height:size(row.height)
    });
  }
  function notify(){
    if(typeof window.fm2Gallery?.refreshStudio==='function')window.fm2Gallery.refreshStudio();
  }
  function refresh(force=false){
    const api=source();
    if(!api?.active()||!api.list||!api.previewURL)return Promise.resolve(false);
    if(job){if(force)rerun=true;return job;}
    if(!force&&Date.now()-refreshAt<15000)return Promise.resolve(true);
    const run=++generation;
    job=(async()=>{
      try{
        const next=new Map(), cursors=new Set();
        let cursor;
        // API supplies 20 rows per page. Publish only a coherent snapshot.
        for(let page=0;page<50;page++){
          const result=await api.list('gallery',cursor);
          if(run!==generation||!api.active()||!Array.isArray(result?.items))return false;
          for(const row of result.items){const a=normalize(row,api);if(a)next.set(a.id,a);}
          const token=result.nextCursor;
          if(!token)break;
          if(typeof token!=='string'||cursors.has(token))return false;
          cursors.add(token);cursor=token;
        }
        const same=next.size===entries.size&&[...next].every(([id,a])=>JSON.stringify(a)===JSON.stringify(entries.get(id)));
        entries=next;refreshAt=Date.now();if(!same)notify();
        return true;
      }catch{return false;}
    })().finally(()=>{job=null;if(rerun){rerun=false;refresh(true);}});
    return job;
  }
  // Preserve the visible Feed order; do not bring locked artworks or off-screen pages into the swipe queue.
  function mobileFeedQueue(current,api){
    if(location.hash!=='#feed'||!document.documentElement.hasAttribute('data-fox-mobile2'))return [current.id];
    const posts=window.foxieLivingFeedServer?.posts?.();
    if(!Array.isArray(posts))return [current.id];
    const free=new Map(posts.filter(p=>p?.locked===false&&typeof p.artId==='string'&&uuid.test(p.artId))
      .map(p=>[p.artId.toLowerCase(),p]));
    const ids=[...new Set([...document.querySelectorAll('#lf2 [data-studio-art-id]')]
      .map(card=>card.dataset.studioArtId?.toLowerCase()).filter(id=>id&&free.has(id)))];
    const at=ids.indexOf(current.studioArtId);
    if(at<0)return [current.id];
    const from=Math.max(0,at-9);
    return ids.slice(from,Math.max(from+20,at+1)).flatMap(id=>{
      if(id===current.studioArtId)return [current.id];
      const p=free.get(id), existing=entries.get(prefix+id);
      if(existing?.serverLocked)return [];
      const record=normalize({artId:id,title:p.title,body:p.desc,publishedAt:new Date(p.publishedAt).toJSON(),width:p.width,height:p.height},api);
      if(!record)return [];
      if(!existing)entries.set(record.id,record);
      return [record.id];
    });
  }
  const enabled=()=>!!source()?.active();
  const controller=Object.freeze({
    refresh, record:id=>enabled()?entries.get(id):undefined,
    records:()=>enabled()?[...entries.values()]:[],
    async open(id,trigger){
      const api=source();
      if(!enabled()||!uuid.test(id))return false;
      let a;
      try{a=normalize(await api.detail(id),api);}catch{return false;}
      if(!a||a.studioArtId!==id.toLowerCase())return false;
      if(trigger&&!trigger.isConnected||a.serverLocked)return false;
      entries.set(a.id,a);
      const queue=mobileFeedQueue(a,api);
      return !!window.fm2Gallery?.view(a.id,queue,trigger);
    }
  });
  Object.defineProperty(window,'foxieGalleryStudio',{value:controller});
  const visible=()=>location.hash==='#gallery'||location.hash.startsWith('#studio-art-');
  addEventListener('hashchange',()=>{if(visible())refresh();});
  addEventListener('foxie:studio-public-change',()=>refresh(true));
  addEventListener('foxie:studio-public-ready',()=>{source()?.register?.('gallery');if(visible())refresh();});
  source()?.register?.('gallery');
  let attempts=0;
  const s=setInterval(()=>{
    if(enabled()){clearInterval(s);if(visible())refresh();}
    else if(++attempts>=40)clearInterval(s);
  },250);
})();

/* Studio locked artwork: this painter uses the public derivative only.
   It deliberately does not touch the authenticated clear-image flow. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const root=document.getElementById('app');
 if(!root)return;
 const uid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/';
 const numeric=Object.freeze({1:'Basic',2:'Premium',3:'VIP'});
 const palettes=Object.freeze({Basic:'basic',Premium:'premium',VIP:'vip'});
 const gallery='.ob-gallery [data-g-card] > a.fm3-open.fsap-locked-card';
 const direct='#fsap-view .fsap-figure > p.fsap-locked';
 const ns='http://www.w3.org/2000/svg';
 function icon(){
  const svg=document.createElementNS(ns,'svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
  const p=document.createElementNS(ns,'path');p.setAttribute('d','M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10m-4.5 4v2.5');svg.append(p);
  const rect=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x:'5',y:'10',width:'14',height:'11',rx:'2.8'}))rect.setAttribute(k,v);svg.append(rect);
  return svg;
 }
 function span(cls,text){
  const n=document.createElement('span');n.className=cls;if(text)n.textContent=text;return n;
 }
 function details(element,full){
  const card=full?element.closest('#fsap-view'):element.closest('[data-g-card]');
  const id=full?card?.dataset.art:(element.getAttribute('href')||'').replace(/^#studio-art-/,'');
  if(!id||!uid.test(id))return null;
  const source=element.textContent||'';
  const record=window.foxieGalleryStudio?.record('studio-'+id.toLowerCase());
  if(record&&!record.serverLocked)return null;
  // A direct artwork may render before the Gallery catalog is available.
  // Read only the internally rendered exact access marker (not its title).
  const signal=element.dataset.foxieOriginalLock||(full?source:(element.querySelector('strong')?.textContent||''));
  const found=/^\s*(?:🔒\s*)?FOXIE CLUB\s*·\s*(Basic|Premium|VIP)\s*$/i.exec(signal);
  const known=found&&Object.keys(palettes).find(x=>x.toLowerCase()===found[1].toLowerCase());
  const isClub=record?.access==='club'||/^\s*(?:🔒\s*)?FOXIE CLUB\b/.test(signal);
  const isPaid=record?.access==='paid'||/^\s*(?:🔒\s*)?Платный арт\s*$/i.test(signal);
  if(!isClub&&!isPaid)return null;
  const tier=isClub?(numeric[record?.clubTier]||known||''):'';
  return {id:id.toLowerCase(),isClub,tier,title:full?'':(element.querySelector('small')?.textContent||'')};
 }
 function render(el,full){
  if(el.dataset.foxieLockedShowcase==='1')return;
  const info=details(el,full);if(!info)return;
  el.dataset.foxieOriginalLock=info.isClub?'FOXIE CLUB · '+(info.tier||'Тариф'):'Платный арт';
  el.dataset.foxieLockedShowcase='1';
  el.dataset.foxieLockTone=info.tier?palettes[info.tier]:info.isClub?'club':'paid';
  const image=document.createElement('img');image.className='fls-teaser';image.alt='';image.setAttribute('aria-hidden','true');
  image.loading=full?'eager':'lazy';image.decoding='async';image.referrerPolicy='no-referrer';
  image.addEventListener('load',()=>{if(image.naturalWidth>0)el.dataset.foxieTeaserReady='1';},{once:true});
  // A missing derivative stays an elegant locked placeholder. Never fall back to source media.
  image.addEventListener('error',()=>{delete el.dataset.foxieTeaserReady;if(!image.hasAttribute('data-foxie-paw-managed'))image.remove();},{once:true});
  const body=span('fls-caption');
  const badge=span('fls-pill');
  const label=info.isClub?(info.tier?'FOXIE CLUB · '+info.tier:'FOXIE CLUB'):'Платный арт';
  badge.append(icon(),span('fls-label',label));
  body.append(badge);
  if(full)body.append(span('fls-hint',info.isClub&&info.tier?'Полная версия с уровня '+info.tier+' и выше':'Закрытая иллюстрация FOXIE'));
  else if(info.title)body.append(span('fls-title',info.title));
  if(!full)el.setAttribute('aria-label',(info.title?'Открыть '+info.title+' · ':'Открыть арт · ')+label);
  el.replaceChildren(image,body);
  if(full&&info.isClub&&info.tier){
   const openPlan=document.createElement('a');openPlan.href='#club';openPlan.dataset.foxieTeaserPlan='1';
   openPlan.setAttribute('aria-label','Открыть тариф FOXIE CLUB '+info.tier);el.append(openPlan);
  }
  image.src=base+info.id+'/teaser';
 }
 const ranks=Object.freeze({BASIC:1,PREMIUM:2,VIP:3});
 function key(tier){
  const value=typeof tier==='number'?numeric[tier]?.toUpperCase():typeof tier==='string'?tier.toUpperCase():'';
  return Object.hasOwn(ranks,value)?value:'';
 }
 let tierOpenRequest=0;
 function openTier(tier){
  const plan=key(tier),tag=++tierOpenRequest;
  if(location.hash!=='#club')location.hash='#club';
  if(!plan)return false;
  const frame=(attempt=0)=>{
   if(tag!==tierOpenRequest||location.hash!=='#club')return;
   const exact=root.querySelector('.roy-plans [data-roy="pick"][data-key="'+plan+'"]');
   if(exact&&!exact.disabled){exact.click();return;}
   if(attempt<24){requestAnimationFrame(()=>frame(attempt+1));return;}
   // A locally simulated same-tier profile may hide its details button.
   // Select/highlight that exact card without changing a subscription.
   const rank=ranks[plan]-1, card=root.querySelector('.roy-plans .roy-tier-'+rank+', .fc2-plan[data-mg-tier="'+plan+'"]');
   if(card){card.tabIndex=-1;card.scrollIntoView({block:'center'});card.focus({preventScroll:true});}
  };
  requestAnimationFrame(()=>frame());
  return true;
 }
 function mayOpenArt(artId,tier){
  if(typeof artId!=='string'||!uid.test(artId))return Promise.resolve(null);
  const required=ranks[key(tier)];
  if(!required)return Promise.resolve(null);
  if(!window.foxieAccount?.isSignedIn?.())return Promise.resolve(false);
  const rank=window.foxieGalleryClub?.rank();
  return Promise.resolve(Number.isInteger(rank)?rank>=required:null);
 }
 if(!window.foxieClubTierLink)Object.defineProperty(window,'foxieClubTierLink',{value:Object.freeze({open:openTier,mayOpenArt})});
 const tapPending=new WeakSet();
 root.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const target=event.target.closest?.(gallery);
  if(target){
   const info=details(target,false);
   if(!info?.isClub||!info.tier)return;
   event.preventDefault();
   if(tapPending.has(target))return;
   const originalRoute=location.hash;tapPending.add(target);target.setAttribute('aria-busy','true');
   void mayOpenArt(info.id,info.tier).then(open=>{
    if(!target.isConnected||location.hash!==originalRoute)return;
    if(open===false)openTier(info.tier);
    // The existing protected viewer independently verifies account rights.
    else location.hash='#studio-art-'+info.id;
   }).finally(()=>{tapPending.delete(target);target.removeAttribute('aria-busy');});
   return;
  }
  const link=event.target.closest?.('#fsap-view .fsap-public-item a[href="#club"]');
  if(!link||link.hidden)return;
  const locked=link.closest('.fsap-public-item')?.querySelector('p.fsap-locked');
  const tier=locked&&details(locked,true)?.tier;
  if(tier){event.preventDefault();openTier(tier);}
 });
 const style=document.createElement('style');style.id='foxie-locked-gallery-style';
 style.textContent=`
#app [data-foxie-locked-showcase]{--fls-accent:#f5c282;--fls-dark:#231920;position:relative;overflow:hidden;isolation:isolate;
 color:#fff5ee;background:radial-gradient(ellipse at 18% 21%,#67434c,transparent 58%),linear-gradient(148deg,#3b2738,var(--fls-dark))}
#app [data-foxie-lock-tone="basic"]{--fls-accent:#b9d1ff;--fls-dark:#161d31}
#app [data-foxie-lock-tone="premium"]{--fls-accent:#ecc6ff;--fls-dark:#221931}
#app [data-foxie-lock-tone="vip"]{--fls-accent:#ffdb91;--fls-dark:#2a2216}
#app [data-foxie-locked-showcase]>.fls-teaser{position:absolute!important;inset:0;width:100%!important;height:100%!important;
 max-height:none!important;margin:0!important;object-fit:cover;pointer-events:none;opacity:0;transition:opacity .2s ease;z-index:-2}
#app [data-foxie-teaser-ready]>.fls-teaser{opacity:.95}
#app [data-foxie-locked-showcase]::after{content:'';position:absolute;inset:0;z-index:-1;
 background:linear-gradient(180deg,#0b071515 12%,#100a1c23 46%,#0b0715e8 100%);pointer-events:none}
#app .ob-gallery a[data-foxie-locked-showcase]{position:absolute;inset:0;width:100%;height:100%;min-height:0;display:grid;place-items:end center;place-content:end stretch;
 text-decoration:none;padding:clamp(5px,1.3vw,12px);aspect-ratio:auto}
#app a[data-foxie-locked-showcase]:focus-visible{outline:2px solid var(--fls-accent);outline-offset:-3px}
#app .ob-gallery [data-g-card]>.fls-peek{display:none!important}
#app [data-foxie-locked-showcase] .fls-caption{display:grid;gap:6px;justify-items:center;min-width:0;width:100%;text-align:center}
#app [data-foxie-locked-showcase] .fls-pill{display:inline-flex;align-items:center;justify-content:center;gap:5px;max-width:100%;
 padding:5px 8px;box-sizing:border-box;border:1px solid var(--fls-accent);border-radius:999px;background:#17121feb;
 color:var(--fls-accent);font-weight:760;font-size:clamp(.65rem,1.45vw,.83rem);line-height:1.2;overflow-wrap:anywhere}
#app [data-foxie-locked-showcase] .fls-pill svg{height:1.1em;width:1.1em;flex:none}
#app [data-foxie-locked-showcase] .fls-title{font-size:.77rem;line-height:1.22;
 text-shadow:0 1px 5px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#fsap-view .fsap-figure>.fsap-locked[data-foxie-locked-showcase]{display:grid!important;place-items:end center!important;min-height:clamp(230px,55vh,530px)!important;
 min-height:clamp(230px,55dvh,530px)!important;width:100%;max-width:860px;margin:0 auto;border-radius:20px!important;
 padding:clamp(12px,4vw,25px)!important;box-sizing:border-box;background:radial-gradient(ellipse at 40% 24%,#684052,transparent 65%),#151019!important}
#fsap-view .fsap-figure>.fsap-locked[data-foxie-locked-showcase]>.fls-teaser{object-fit:contain}
#fsap-view [data-foxie-teaser-plan]{position:absolute;inset:0;z-index:3;cursor:pointer}
#fsap-view [data-foxie-teaser-plan]:focus-visible{outline:2px solid #f5c282;outline-offset:-3px}
#fsap-view [data-foxie-locked-showcase] .fls-pill{font-size:.86rem;padding:8px 12px}
#fsap-view [data-foxie-locked-showcase] .fls-hint{font-size:.82rem;color:#faecec;text-shadow:0 1px 5px #000}
@media (max-width:420px){#app .ob-three [data-foxie-locked-showcase] .fls-pill{padding-inline:4px;font-size:.57rem;gap:3px}
 #app .ob-three [data-foxie-locked-showcase] .fls-title{font-size:.64rem}}
@media (prefers-reduced-motion:reduce){#app [data-foxie-locked-showcase]>.fls-teaser{transition:none}}
`;
 document.head.append(style);
 let pending=false;
 function scan(){
  pending=false;
  for(const el of root.querySelectorAll(gallery))render(el,false);
  for(const el of root.querySelectorAll(direct))render(el,true);
 }
 function soon(){if(!pending){pending=true;requestAnimationFrame(scan);}}
 new MutationObserver(soon).observe(root,{childList:true,subtree:true});
 window.addEventListener('foxie:studio-public-ready',soon);
 soon();
})();
/* Club access is an account-level snapshot. The existing private media
   endpoint remains the final authority; only authorized derivatives are used. */
((w,d)=>{
 'use strict';
 if(w.location.origin!=='https://miafan.ru')return;
 const re=/^studio-([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/;
 const query='dialog.fm3-view-dialog[open] .fm3-stage';
 const targets='.ob-gallery .fm3-studio-locked-tile,.ob-gallery a.fsap-locked-card,.fm3-view-dialog[open] .fm3-film>button,'+query;
 const getAccount=()=>w.foxieAccount;
 const signed=()=>getAccount()?.isSignedIn?.()===true;
 let rank=null,epoch=0,mediaEpoch=0,membership=null,checked=0,running=0,queued=false,recovery=false;
 const cache=new Map(),painted=new Map(),observed=new Set(),near=new Set(),wanted=new Map();
 const style=d.createElement('style');style.textContent=`
 [data-foxie-club-access="yes"]>.fm3-club-glass:not(.foxie-club-loading),[data-foxie-club-access="yes"]>.m7-thumb-lock,
 [data-foxie-club-access="yes"]>.fm3-studio-lock-glass,[data-foxie-club-access="yes"]>.fls-caption{display:none!important}
 [data-foxie-club-access="yes"][data-foxie-locked-showcase]::after{display:none!important}
 [data-foxie-club-pending] > img:not(.foxie-club-image){visibility:hidden!important}
 [data-foxie-club-pending] > .fm3-no-art{visibility:hidden!important}
 .fm3-stage[data-foxie-club-pending]{background:#09080c}
 .fm3-stage[data-foxie-club-clear]>img.foxie-club-image{object-fit:contain!important}
 [data-foxie-club-clear]>.foxie-club-image{display:block;width:100%;height:100%;object-fit:cover}
 [data-foxie-club-clear]>.foxie-club-original{display:none!important}
 #app .ob-gallery a[data-foxie-club-clear]>.foxie-club-image{position:absolute;inset:0}
 .foxie-club-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .fm3-stage>.foxie-club-loading{position:absolute;bottom:15px;left:50%;transform:translateX(-50%);z-index:2;pointer-events:none}
 `;
 d.head.append(style);
 const io=typeof w.IntersectionObserver==='function'?new w.IntersectionObserver(rows=>{
  for(const row of rows)if(observed.has(row.target)){
   if(row.isIntersecting)near.add(row.target);else near.delete(row.target);
  }
  schedule();
 },{rootMargin:'240px 160px'}):null;
 function undo(el,state){
  painted.delete(el);
  delete el.dataset.foxieClubAccess;delete el.dataset.foxieClubClear;delete el.dataset.foxieClubPending;
  state.photo?.remove();state.placeholder?.classList.remove('foxie-club-original');
  state.note?.remove();
  for(const [node,hidden] of state.badges)node.hidden=hidden;
  if(state.originalAria!==null)el.setAttribute('aria-label',state.originalAria);
  if(state.label)state.label.textContent=state.labelText;
 }
 function drop(artId,entry){
  cache.delete(artId);
  for(const [el,state] of painted)if(state.url&&state.url===entry.url)undo(el,state);
  if(entry.url)w.URL.revokeObjectURL(entry.url);
 }
 function clearMedia(){
  ++mediaEpoch;
  for(const [el,state] of painted)undo(el,state);
  for(const [id,entry] of cache)drop(id,entry);
  wanted.clear();
 }
 function clearAccount(){
  ++epoch; checked=0; rank=null; membership=null; recovery=false;clearMedia();
 }
 function refresh(force=false){
  if(d.hidden||!signed())return;
  if(membership||!force&&checked&&Date.now()-checked<(recovery?8000:60000))return;
  const account=getAccount(),ticket=epoch;
  if(typeof account.clubTier!=='function')return;
  const pending=Promise.resolve().then(()=>account.clubTier()).then(next=>{
   if(ticket!==epoch||account!==getAccount()||!signed())return;
   if(![0,1,2,3].includes(next))throw Error('Invalid membership');
   if(rank!==next)clearMedia();
   rank=next;checked=Date.now();recovery=false;
  }).catch(()=>{
   if(ticket===epoch){checked=Date.now();if(!recovery)clearMedia();rank=null;recovery=true;}
  }).finally(()=>{
   if(membership===pending)membership=null;
   schedule();
  });
  membership=pending;
 }
 function describe(el){
  const stage=el.matches(query);
  const raw=stage?el.querySelector('[data-g-action="studio-locked"]')?.dataset.id:
   el.dataset.id||el.getAttribute('href')?.replace(/^#studio-art-/,'studio-');
  const id=re.exec(raw||'')?.[1];
  if(!id)return null;
  const art=w.foxieGalleryStudio?.record?.('studio-'+id);
  if(art?.access!=='club'||![1,2,3].includes(art.clubTier))return null;
  return {id,art,stage};
 }
 function apply(el,info,entry,status){
  let state=painted.get(el);
  if(state&&(state.id!==info.id||state.url!==entry?.url||state.status!==status)){undo(el,state);state=null;}
  if(state)return;
  state={id:info.id,url:entry?.url,status,originalAria:info.stage?null:el.getAttribute('aria-label')};
  state.badges=Array.from(el.querySelectorAll(':scope > .fm3-club-glass, :scope > .m7-thumb-lock, :scope > .fm3-studio-lock-glass, :scope > .fls-caption'),node=>[node,node.hidden]);
  for(const [node] of state.badges)node.hidden=true;
  painted.set(el,state);el.dataset.foxieClubAccess='yes';
  if(!entry?.url)el.dataset.foxieClubPending=status;
  if(!info.stage)el.setAttribute('aria-label','Открыть '+info.art.title);
  else{
   state.label=el.closest('dialog')?.querySelector('.fm74-kind');
   if(state.label){state.labelText=state.label.textContent;state.label.textContent=status==='ready'?'Доступ по подписке':'';}
  }
  if(entry?.url){
   const img=d.createElement('img');img.className='foxie-club-image';img.alt=info.stage?info.art.title:'';
   state.placeholder=el.querySelector(':scope > img, :scope > .fm3-no-art');
   state.placeholder?.classList.add('foxie-club-original');
   img.src=entry.url;state.photo=img;el.prepend(img);el.dataset.foxieClubClear='';
  }else if(info.stage){
   const failed=status==='retry'||status==='membership-error';
   const note=d.createElement(failed?'button':'span');
   note.className='fm3-club-glass foxie-club-loading';
   note.textContent=failed?'Не удалось загрузить арт. Повторить':status==='checking'?'Подтверждаем доступ…':'Загружаем арт…';
   if(failed){note.type='button';note.style.pointerEvents='auto';note.onclick=e=>{e.stopPropagation();if(entry)drop(info.id,entry);if(status==='membership-error')refresh(true);schedule();};}
   else note.setAttribute('role','status');
   el.append(note);state.note=note;
  }
 }
 function pump(){
  while(running<4){
   const item=[...wanted.keys()].find(id=>!cache.has(id));
   if(!item||!signed()||d.hidden||cache.size>=36)return;
   const account=getAccount();if(typeof account.clubPreview!=='function')return;
   const ticket=epoch, media=mediaEpoch, entry={};cache.set(item,entry);running++;
   void (async()=>{
    let url;
    try{
     const blob=await account.clubPreview(item);
     if(ticket!==epoch||media!==mediaEpoch||!signed()||d.hidden)return;
     if(blob?.type!=='image/webp'||!blob.size)throw Error('Invalid preview');
     url=w.URL.createObjectURL(blob);
     const img=d.createElement('img');img.src=url;await img.decode();
     if(ticket!==epoch||media!==mediaEpoch||!signed()||d.hidden)return;
     entry.url=url;url=null;
    }catch(e){
     if(ticket===epoch&&media===mediaEpoch){
      if(e?.status===403||e?.status===404){entry.denied=true;refresh(true);}
      else {entry.error=true;entry.retryAt=Date.now()+10000;}
     }
    }finally{
     if(url)w.URL.revokeObjectURL(url);
     running--;schedule();
    }
   })();
  }
 }
 function scan(){
  queued=false;
  if(d.hidden)return;
  const loggedIn=signed();
  const restoring=!loggedIn&&getAccount()?.isStudioRecovering?.()===true;
  if(!loggedIn&&(rank!==null||membership||cache.size))clearAccount();
  if(loggedIn)refresh();
  wanted.clear();
  const elements=Array.from(d.querySelectorAll(targets));
  const live=new Set(elements);
  for(const [el,state] of painted)if(!live.has(el))undo(el,state);
  for(const el of observed)if(!live.has(el)){observed.delete(el);near.delete(el);io?.unobserve(el);}
  // Prioritize the viewer, then the current viewport. Warm the first twelve
  // eligible originals even before IntersectionObserver delivers a callback.
  elements.sort((a,b)=>Number(b.matches(query))-Number(a.matches(query)));
  const active=new Set(),warm=new Set(),later=new Set();
  for(const el of elements){
   const info=describe(el);
   if(!info||!loggedIn&&!restoring||rank!==null&&rank<info.art.clubTier){
    const state=painted.get(el);if(state)undo(el,state);continue;
   }
   if(rank===null){apply(el,info,null,recovery?'membership-error':'checking');continue;}
   if(!info.stage&&!observed.has(el)){observed.add(el);io?.observe(el);}
   let entry=cache.get(info.id);
   if(entry?.retryAt&&entry.retryAt<=Date.now()){drop(info.id,entry);entry=null;}
   if(entry?.denied){const state=painted.get(el);if(state)undo(el,state);continue;}
   if(info.stage||!io||near.has(el)){active.add(info.id);if(wanted.size<36)wanted.set(info.id,info.art.clubTier);}
   else later.add(info.id);
   apply(el,info,entry,entry?.url?'ready':entry?.error?'retry':'loading');
  }
  for(const id of later)if(warm.size<12&&wanted.size<36&&!wanted.has(id)){warm.add(id);wanted.set(id,1);}
  for(const id of warm)active.add(id);
  if(cache.size>=36)for(const [id,entry] of cache){
   if(cache.size<36)break;
   if(!active.has(id)&&(entry.url||entry.error||entry.denied))drop(id,entry);
  }
  pump();
 }
 function schedule(){if(!queued){queued=true;w.queueMicrotask(scan);}}
 Object.defineProperty(w,'foxieGalleryClub',{value:Object.freeze({rank:()=>signed()&&!d.hidden?rank:null})});
 new w.MutationObserver(schedule).observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 w.addEventListener('foxie:club-session-cleared',()=>{clearAccount();schedule();});
 for(const name of ['foxie:feed-account-change','foxie:studio-session-change','foxie:studio-public-ready','hashchange'])w.addEventListener(name,schedule);
 for(const name of ['focus','online','pageshow'])w.addEventListener(name,()=>{refresh(true);schedule();});
 w.addEventListener('pagehide',clearAccount);
 d.addEventListener('visibilitychange',()=>{if(d.hidden)clearAccount();else schedule();});
 w.setInterval(schedule,5000);
 schedule();
})(window,document);
/* Smooth only deliberately public teaser pixels. Protected previews, native
   letterboxing, and foreground controls are outside the filter. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const publicTeaser='img[src^="https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/"][src$="/teaser"]';
 const style=document.createElement('style');style.id='foxie-smooth-teaser';
 style.textContent=`
 #app .ob-gallery .fm3-studio-locked-tile > ${publicTeaser},
 #app .ob-gallery [data-foxie-locked-showcase] > ${publicTeaser}{
  image-rendering:auto;filter:blur(clamp(5px,1.3vw,10px));transform:scale(1.08)
 }
 dialog.fm3-view-dialog.fm3-studio-teaser-view .fm3-stage > ${publicTeaser},
 #fsap-view .fsap-figure > [data-foxie-locked-showcase] > ${publicTeaser}{
  image-rendering:auto;filter:blur(clamp(12px,4.2vw,28px))
 }
 dialog.fm3-view-dialog .fm3-film > button > ${publicTeaser}{
  image-rendering:auto;filter:blur(3px)
 }
 `;
 document.head.append(style);
})();
/* Retire only hardcoded art/post seeds from the public Gallery and Feed.
   Keep the persisted library, bookmarks, orders and direct records untouched. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru'||typeof recordKind!=='function')return;
 const nativeKind=recordKind;
 const postTitles=Object.freeze({
  p1:'Манга: новая история уже на сайте!',p2:'Новая иллюстрация: Акане — «Ночной эфир»',
  p3:'Обновление галереи',p4:'Специальная коллекция: «Вечер с Эми»'
 });
 const retired=(item,kind)=>{
  if(!item||item.studioPublicArt||item.serverFeed||typeof item.id!=='string')return false;
  if(kind==='arts')return /^art[0-4]$/.test(item.id)&&item.date==='Демо'||
   /^design3-(?:[0-9]|1[0-3])$/.test(item.id)&&item.designDemo===true;
  if(kind==='posts')return Object.hasOwn(postTitles,item.id)&&(item.title===postTitles[item.id]||item.date==='Демо')||
   item.id==='design3-post'&&item.designDemo===true;
  return false;
 };
 recordKind=function(item){
  const k=nativeKind.call(this,item);
  return /^(?:#gallery|#feed)$/.test(location.hash)&&retired(item,k)?'retired-site-demo':k;
 };
 window.fm2Gallery?.refreshStudio?.();
 window.foxieLivingFeed?.serverRefresh?.();
})();
/* FOXIE Gallery and Manga: cosmetic, viewport-scoped paw reveal. Never changes the image source or access. */
(() => {
 'use strict';
 const app=document.getElementById('app');
 if(!app||typeof IntersectionObserver!=='function'||typeof matchMedia!=='function')return;
 const galleryQuery='.ob-gallery [data-g-stream] [data-g-card]';
 const mangaQuery='.fm4-manga .fmc-cover';
 const route=()=>location.hash==='#gallery'?'gallery':location.hash==='#manga'?'manga':'';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const style=document.createElement('style');style.id='foxie-gallery-paw';
 style.textContent=`
 #app .ob-gallery [data-g-stream]{overflow-anchor:none}
 #app :is(.ob-gallery [data-g-stream],.fm4-manga .fmc-cover) .foxie-paw-curtain{
  position:absolute;inset:0;z-index:8;display:grid;place-items:center;
  border-radius:inherit;background:#0a090c;pointer-events:none;
 }
 #app .ob-gallery .foxie-paw-curtain[data-scroll-placeholder]{background:linear-gradient(145deg,#322a3a,#232833)}
 #app .ob-gallery .foxie-paw-curtain[data-scroll-placeholder] svg{opacity:.42;filter:none}
 #app :is(.ob-gallery,.fm4-manga) .foxie-paw-curtain svg{
  width:clamp(38px,12%,62px);height:auto;color:#ff9bd1;opacity:0;
  filter:drop-shadow(0 0 10px #f36fb881);
 }
 #app :is(.ob-gallery,.fm4-manga) .foxie-paw-curtain.is-tapping{animation:foxie-paw-reveal 1s linear both}
 #app :is(.ob-gallery,.fm4-manga) .foxie-paw-curtain.is-tapping svg{
  animation:foxie-paw-tap 1s cubic-bezier(.27,.65,.36,1) both;
 }
 #app .ob-gallery .foxie-paw-retry{position:absolute;inset:auto 10% 12%;z-index:9;margin:auto;max-width:85%;padding:.55rem .75rem;border-radius:20px;background:#28212f;color:#fff;border:1px solid #67546d;font:inherit;font-size:.75rem;line-height:1.15;cursor:pointer}
 #app .fm4-manga .foxie-paw-curtain[data-waiting]:not(.is-tapping) svg{
  animation:foxie-paw-wait 1.15s ease-in-out infinite;
 }
 @keyframes foxie-paw-wait{0%,100%{opacity:.42;transform:scale(.88)}50%{opacity:.95;transform:scale(1.05)}}
 @keyframes foxie-paw-tap{
  0%{opacity:0;transform:scale(.70)}
  22%{opacity:1;transform:scale(1.05)}
  41%{opacity:.83;transform:scale(.94)}
  58%{opacity:1;transform:scale(1.15)}
  72%{opacity:1;transform:scale(.79)}
  85%{opacity:.8;transform:scale(1.05)}
  100%{opacity:0;transform:scale(1.14)}
 }
 @keyframes foxie-paw-reveal{0%,74%{opacity:1}100%{opacity:0}}
`;
 document.head.append(style);
 const paw='<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true" focusable="false"><ellipse cx="9.5" cy="21" rx="4.65" ry="6.6" transform="rotate(-28 9.5 21)"/><ellipse cx="19" cy="12.6" rx="4.55" ry="7.1" transform="rotate(-12 19 12.6)"/><ellipse cx="29.5" cy="12.5" rx="4.55" ry="7.1" transform="rotate(12 29.5 12.5)"/><ellipse cx="39" cy="20.7" rx="4.65" ry="6.6" transform="rotate(28 39 20.7)"/><path d="M24 22c5.4 0 7.4 5.2 11.6 8.6 3.5 2.8 3.2 8.2-.5 10.1-3.8 2-7.5-1.6-11.1-1.6-3.5 0-7.5 3.6-11.1 1.6-3.7-2-4-7.3-.5-10.1C16.6 27.2 18.6 22 24 22Z"/></svg>';
 const tracked=new Map(), seen=new Map();
 let nextAt=0,timer=0,scanQueued=false,lastRoute='';
 const active=()=>!!route()&&!document.hidden;
 const instant=()=>reduced.matches||document.documentElement.dataset.mgMotion==='economy';
 const source=s=>s.img.currentSrc||s.img.getAttribute('src')||'';
 const byOrder=(a,b)=>a.card.compareDocumentPosition(b.card)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1;
 const valid=s=>tracked.get(s.card)===s&&s.card.isConnected&&s.curtain.isConnected&&s.card.contains(s.img);
 function interrupt(s){
  if(!s.started)return;
  s.started=false;clearTimeout(s.cleanup);s.curtain.classList.remove('is-tapping');
 }
 function finish(s,remember=false){
  if(tracked.get(s.card)!==s)return;
  if(remember)seen.set(s.key,s.decoded);
  interrupt(s);clearTimeout(s.retryTimer);observer.unobserve(s.card);
  s.retry?.remove();s.curtain.remove();s.img.removeAttribute('data-foxie-paw-managed');tracked.delete(s.card);
 }
 function giveUp(s){
  if(s.retry||!valid(s))return;
  s.failed=true;
  if(s.manga){const img=s.img;finish(s);img.remove();return;}
  const b=document.createElement('button');b.type='button';b.className='foxie-paw-retry';
  b.textContent='Повторить загрузку';b.setAttribute('aria-label','Не удалось загрузить миниатюру. Повторить загрузку');
  b.addEventListener('click',event=>{
   event.stopPropagation();s.attempts=0;s.failed=false; s.retry=null;b.remove();
   tryAgain(s,source(s));
  });
  s.retry=b;s.card.append(b);
 }
 function tryAgain(s,old){
  if(!old||!active()||!valid(s)||s.img.getAttribute('src')!==old)return;
  s.retryTimer=0;s.failed=false;s.decoding='';s.decoded='';s.ticket++;
  // Re-request exactly the canonical thumbnail; never alter signed URLs or use originals.
  s.img.removeAttribute('src');s.img.setAttribute('src',old);
 }
 function fail(s){
  if(!valid(s)||s.failed)return;
  interrupt(s);s.ticket++;s.decoding='';s.decoded='';s.failed=true;
  const original=s.img.getAttribute('src');
  if(s.attempts>=2||!original){giveUp(s);schedule();return;}
  if(s.visible&&active())s.retryTimer=setTimeout(()=>{s.retryTimer=0;if(!s.visible||!active()||!valid(s))return;s.attempts++;tryAgain(s,original);},s.attempts?1500:650);
  schedule();
 }
 function complete(s){
  if(!s.started||!s.visible||!active()||!valid(s)||source(s)!==s.decoded){interrupt(s);schedule();return;}
  finish(s,true);schedule();
 }
 function schedule(eager=false){
  if(eager&&timer){clearTimeout(timer);timer=0;}
  if(!timer)timer=setTimeout(flush,0);
 }
 function flush(){
  clearTimeout(timer);timer=0;
  if(!active())return;
  const visible=[...tracked.values()].filter(s=>s.visible&&valid(s)).sort(byOrder);
  let hold=0;
  for(const s of visible){
   if(s.started||s.failed)continue;
   if(!s.decoded||s.decoded!==source(s)||!s.img.complete||!s.img.naturalWidth){
    // Give the earlier card a short head start, but never block the row on a slow image.
    hold=Math.max(hold,s.entered+(s.manga?340:850)-performance.now());continue;
   }
   if(instant()||seen.get(s.key)===s.decoded){finish(s,true);continue;}
   const wait=Math.max(hold,nextAt-performance.now());
   if(wait>0){timer=setTimeout(flush,Math.ceil(wait));return;}
   s.started=true;s.curtain.removeAttribute('data-waiting');s.curtain.classList.add('is-tapping');
   s.cleanup=setTimeout(()=>complete(s),1100);
   nextAt=performance.now()+500;
   timer=setTimeout(flush,500);
   return;
  }
 }
 function update(s){
  if(!valid(s)||(!s.visible&&!s.fast)||!active()||!s.img.complete)return;
  const src=source(s);
  if(!src)return;
  if(!s.img.naturalWidth){if(!s.failed)fail(s);return;}
  if(s.started||s.decoding===src)return;
  if(s.decoded===src){if(s.fast||seen.get(s.key)===src)finish(s,true);else schedule();return;}
  s.failed=false;clearTimeout(s.retryTimer);s.retryTimer=0;s.retry?.remove();s.retry=null;
  const ticket=++s.ticket;s.decoding=src;
  const decode=typeof s.img.decode==='function'?s.img.decode():Promise.resolve();
  decode.then(()=>{
   if(!valid(s)||s.ticket!==ticket)return;
   s.decoding='';
   if(source(s)!==src){update(s);return;}
   s.decoded=src;s.curtain.removeAttribute('data-waiting');
   if(s.fast||seen.get(s.key)===src)finish(s,true);else schedule(true);
  },()=>{
   if(!valid(s)||s.ticket!==ticket)return;
   s.decoding='';
   if(source(s)!==src)update(s);else fail(s);
  });
 }
 function setWaiting(s){s.curtain.toggleAttribute('data-waiting',!!(s.manga&&s.visible&&active()&&!instant()&&!s.started&&!s.decoded));}
 function activate(s){
  setWaiting(s);
  if(s.failed&&!s.retryTimer&&!s.retry){s.failed=false;fail(s);}
  else update(s);
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const s=tracked.get(entry.target);if(!s)continue;
   const now=entry.isIntersecting&&entry.intersectionRatio>=.10;
   if(now&&!s.visible)s.entered=performance.now();
   s.visible=now;
   if(now)activate(s);
   else{interrupt(s);setWaiting(s);clearTimeout(s.retryTimer);s.retryTimer=0;}
  }
  schedule();
 },{threshold:.10});
 function scan(){
  scanQueued=false;
  const now=route();
  if(lastRoute!==now){
   for(const s of tracked.values())finish(s);
   clearTimeout(timer);timer=0;nextAt=0;seen.clear();lastRoute=now;
  }
  if(!now)return;
  for(const s of tracked.values())if(!valid(s))finish(s);
  const cards=[...app.querySelectorAll(now==='manga'?mangaQuery:galleryQuery)];
  for(const [index,card] of cards.entries()){

   if(tracked.has(card))continue;
   const manga=now==='manga';
   const firstRow=card.closest('[data-g-stream]')?.classList.contains('ob-three')?3:2;
   // Below the opening row, scrolling must never wait for the stagger timer.
   const fast=!manga&&(index>=firstRow||seen.has(card.dataset.gCard));

   const control=manga?card:card.querySelector('.fm3-open');
   const img=control?.querySelector(manga?'img':'img[data-g-poster],img.fm3-studio-teaser,img.fls-teaser,img.foxie-club-image');
   const owner=manga?card.closest('[data-manga-chapter],[data-manga-series],[data-manga-series-detail],.fmc-latest'):null;
   const key=manga?(owner?.dataset.mangaChapter||owner?.dataset.mangaSeries||owner?.dataset.mangaSeriesDetail||'latest')+'|'+(img?.getAttribute('src')||''):card.dataset.gCard;
   if(!img||img.hidden||img.dataset.gBundle)continue;
   const curtain=document.createElement('span');
   curtain.className='foxie-paw-curtain';curtain.setAttribute('aria-hidden','true');curtain.innerHTML=paw;
   if(fast)curtain.setAttribute('data-scroll-placeholder','');
   img.setAttribute('data-foxie-paw-managed','');control.append(curtain);
   const s={card,img,curtain,manga,fast,key,visible:false,started:false,entered:0,ticket:0,attempts:0};
   curtain.addEventListener('animationend',e=>{if(e.target===curtain)complete(s);});
   tracked.set(card,s);observer.observe(card);
   if(fast)update(s);
  }
 }
 function queue(){if(!scanQueued){scanQueued=true;queueMicrotask(scan);}}
 function syncMotion(){
  for(const s of tracked.values()){if(instant())interrupt(s);setWaiting(s);}
  schedule();
 }
 for(const type of ['load','error'])app.addEventListener(type,event=>{
  const img=event.target;
  if(img.tagName!=='IMG')return;
  const s=tracked.get(img.closest('[data-g-card],.fmc-cover'));
  if(!s||s.img!==img)return;
  if(type==='error'){if(s.manga)event.stopPropagation();fail(s);}else update(s);
 },true);
 new MutationObserver(changes=>{
  if(!route()&&!tracked.size)return;
  if(changes.some(change=>[...change.addedNodes,...change.removedNodes].some(n=>
    n.nodeType===1&&!n.matches('.foxie-paw-curtain,.foxie-paw-retry')&&
    (n.matches('.ob-gallery,[data-g-stream],[data-g-card],.fm3-open,.fmc-cover,img')||n.querySelector('[data-g-stream],[data-g-card],.fmc-cover')))))queue();
 }).observe(app,{childList:true,subtree:true});
 new MutationObserver(syncMotion).observe(document.documentElement,{attributes:true,attributeFilter:['data-mg-motion']});
 reduced.addEventListener?.('change',syncMotion);
 addEventListener('hashchange',queue);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){for(const s of tracked.values()){interrupt(s);setWaiting(s);clearTimeout(s.retryTimer);s.retryTimer=0;}return;}
  for(const s of tracked.values())if(s.visible)activate(s);
  schedule();
 });
 scan();
})();
