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
  image.addEventListener('error',()=>{delete el.dataset.foxieTeaserReady;image.remove();},{once:true});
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
 async function mayOpenArt(artId,tier){
  if(typeof artId!=='string'||!uid.test(artId))return null;
  const required=ranks[key(tier)];
  if(!required)return null;
  const account=window.foxieAccount;
  if(!account?.isSignedIn)return null;
  if(typeof account.clubTier!=='function')return account.isSignedIn()?null:false;
  try {
   const tier=await account.clubTier();
   return Number.isInteger(tier)&&tier>=0&&tier<=3?tier>=required:null;
  }catch{return null;}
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
/* Native Gallery keeps the swipe queue and loads only the authorized club preview. */
((w,d)=>{
 'use strict';
 if(w.location.origin!=='https://miafan.ru')return;
 const query='dialog.fm3-view-dialog[open] .fm3-stage';
 let current=null,queued=false,timer=0;
 function release(s=current){
  if(!s)return;
  if(s===current){current=null;w.clearTimeout(timer);}
  if(s.url)w.URL.revokeObjectURL(s.url);
  s.photo?.remove();
  if(s.teaser)s.teaser.hidden=s.teaserWasHidden;
  if(s.lock)s.lock.hidden=false;
  s.stage?.removeAttribute('data-club-art-ready');
  if(s.label&&s.oldLabel!==undefined)s.label.textContent=s.oldLabel;
  s.note?.remove();
 }
 function active(s){
  const button=s.stage.querySelector('[data-g-action="studio-locked"]');
  return s===current&&s.stage.isConnected&&s.stage.matches(query)&&button===s.button
    &&w.foxieAccount===s.account&&s.account.isSignedIn();
 }
 function retry(s){if(s!==current)return;release(s);schedule();}
 function load(s){
  if(!active(s))return;
  void (async()=>{
   try{
    const blob=await s.account.clubPreview(s.id);
    if(!active(s))return;
    if(blob?.type!=='image/webp'||!blob.size)return;
    const url=w.URL.createObjectURL(blob), photo=d.createElement('img');
    photo.alt=s.dialog.querySelector('#fm3-dialog-title')?.textContent?.trim()||'Клубный арт';
    photo.src=url;
    try{await photo.decode();}catch(e){w.URL.revokeObjectURL(url);throw e;}
    if(!active(s)){w.URL.revokeObjectURL(url);return;}
    s.url=url;s.photo=photo;
    s.teaser=s.stage.querySelector(':scope > img, :scope > .fm3-no-art');
    if(s.teaser){s.teaserWasHidden=s.teaser.hidden;s.teaser.hidden=true;}
    s.stage.prepend(photo);
    s.lock.hidden=true;s.stage.setAttribute('data-club-art-ready','');
    s.label=s.dialog.querySelector('.fm74-kind');
    if(s.label){s.oldLabel=s.label.textContent;s.label.textContent='Доступ по подписке';}
    s.note?.remove();s.note=null;
    timer=w.setTimeout(()=>retry(s),60000);
   }catch(err){
    if(!active(s))return;
    // An insufficient tier keeps the original locked UI. Other failures offer a deliberate retry.
    if(err?.status===403||err?.status===404){
     try{if(await s.account.clubTier()<s.tier||!active(s))return;}catch{}
    }
    if(!active(s))return;
    const note=d.createElement('button');note.type='button';note.className='fm3-club-glass';
    note.textContent='Не удалось открыть арт. Повторить';
    note.addEventListener('click',e=>{e.stopPropagation();retry(s);},{once:true});
    s.lock.append(note);s.note=note;
   }
  })();
 }
 function scan(){
  queued=false;
  if(d.hidden){release();return;}
  const stage=d.querySelector(query);
  const lock=stage?.querySelector('.fm3-studio-lock-glass');
  const button=lock?.querySelector('[data-g-action="studio-locked"]');
  const id=typeof button?.dataset.id==='string'&&/^studio-([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/.exec(button.dataset.id)?.[1];
  const art=id&&w.foxieGalleryStudio?.records().find(a=>a.studioArtId===id&&a.access==='club');
  const account=w.foxieAccount;
  if(!id||![1,2,3].includes(art?.clubTier)||!account?.isSignedIn?.()){release();return;}
  if(current?.button===button)return;
  release();
  current={stage,lock,button,account,tier:art.clubTier,id,dialog:stage.closest('dialog')};
  load(current);
 }
 function schedule(){if(!queued){queued=true;w.queueMicrotask(scan);}}
 const style=d.createElement('style');style.textContent=
  '.fm3-stage[data-club-art-ready] > [hidden]{display:none!important}.fm3-stage[data-club-art-ready]>img:not([hidden]){object-fit:contain!important}';
 d.head.append(style);
 new w.MutationObserver(schedule).observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 w.addEventListener('foxie:club-session-cleared',()=>release());
 w.addEventListener('foxie:feed-account-change',schedule);
 w.addEventListener('online',()=>{if(current&&!current.url)retry(current);});
 w.addEventListener('pagehide',()=>release());
 w.addEventListener('pageshow',schedule);
 w.addEventListener('foxie:studio-public-ready',schedule);
 d.addEventListener('visibilitychange',()=>{if(d.hidden)release();else schedule();});
 schedule();
})(window,document);
