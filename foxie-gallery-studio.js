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
