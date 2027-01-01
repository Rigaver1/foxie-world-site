
/* Mobile catalogue and Immersive layer; records and writes use FOXIE core. */
(() => {
  'use strict';
  const active=()=>Boolean(document.documentElement.dataset.foxMobile2)||route()==='gallery'||route().startsWith('art-')||Boolean(overlay?.open);
  const app=document.getElementById('app');
  const state={view:'three',tab:'new',hero:[],heroMulti:false,access:'',type:'',collection:'',tag:'',order:'new',q:'',auto:true,settings:false};
  try{const saved=localStorage.getItem('foxie-gallery-columns');if(['two','three'].includes(saved))state.view=saved;}catch{}
  const bat=14;
  let shown=bat,rows=[],watcher,mediaWatcher,raf,overlay,opener,snapshot,session,afterClose,closing=false,gesture,rightsTimer;
  const norm=value=>String(value??'').toLocaleLowerCase('ru').trim().replace(/ё/g,'е');
  const sources=x=>Array.isArray(x)?x:typeof x==='string'?[x]:[];
  const record=id=>foxContentRepository.reader('arts',id)||window.foxieGalleryStudio?.record(id)||null;
  function edition(a){
    if(!a||!foxEntitlement(a).unlocked||!isOwned(a.id))return a;
    const pinned=foxCommerceRepository.pinnedEdition(a.id,'arts');
    if(!pinned?.edition)return a;
    const merged={...a,kind:'arts',title:pinned.title,price:pinned.price};
    for(const k of foxLicensedFields.arts)merged[k]=pinned.edition[k];
    return merged;
  }
  const singleArtList=()=>foxPublicServerOnly?(window.foxieGalleryStudio?.records()||[]):[...new Map([...(window.foxieGalleryStudio?.records()||[]),...foxContentRepository.published(['arts'])].map(a=>[a.id,a])).values()];
  const isPack=a=>a?.galleryPack===true;
  const artList=()=>[...singleArtList(),...(window.foxieGalleryPacks?.galleryRecords?.()??[]),...(window.foxieVideo?.records?.()??[])];
  const collection=a=>[...sources(a.collection),...sources(a.collections),...sources(a.collectionId),...sources(a.collectionIds),...sources(a.series)];
  const facets=(list,selector)=>[...new Set(list.flatMap(selector).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru'));
  const text=a=>[a.title,a.desc,a.hero,...sources(a.heroes),...collection(a),...sources(a.tags)].map(norm).join(' ');
  const release=a=>fx43Date({...a,createdAt:a.releaseAt||a.createdAt})||0;
  const tabs=[['new','Новинки'],['personal','Для вас'],['exclusive','Эксклюзив'],['fav','Избранное']];
  const icon=(name,size=22)=>window.foxNoirView?.ic(name,size)||I(name);
  const heroButtons=()=>`<button class="person" type="button" data-g-action="all-heroes" aria-pressed="${!state.hero.length}"><span class="avatar ob-portrait">${icon('people',24)}</span>Все</button>`+
    galleryHeroes.map(h=>`<button class="person" type="button" data-g-action="hero" data-id="${esc(h[0])}" aria-pressed="${state.hero.includes(h[0])}" aria-keyshortcuts="Shift+Enter Shift+Space" title="${esc(h[0])}: удерживай для множественного выбора"><span class="avatar ob-portrait"><span aria-hidden="true">${esc(h[0][0])}</span><img data-fui-image="gallery.filter.${h[1].toLowerCase()}" alt="" src="${foxieAppearanceBlank}"></span>${esc(h[0])}</button>`).join('');
  const currentHeroes=()=>[heroes[0],heroes[1],heroes[3],heroes[2],...heroes.slice(4)].filter(foxShown);
  let galleryHeroes=currentHeroes();
  addEventListener('foxie:roster-updated',()=>{
    galleryHeroes=currentHeroes();
    const bar=app.querySelector('.ob-heroes');
    if(!bar||route()!=='gallery')return;
    const left=bar.scrollLeft;
    bar.innerHTML=heroButtons();
    bar.scrollLeft=left;
  });
  const bundle=a=>recordKind(a)==='products';
  const bundleParts=a=>bundle(a)?(foxBundleComposition(a)?.parts||[]):[];
  const linked=(a,h)=>!!h&&(isPack(a)?a.heroes.includes(h[0]):foxHeroLinked(a,h)||bundleParts(a).some(x=>foxHeroLinked(x,h)));
  const exclusive=a=>isPack(a)?a.hasClub:['paid','club'].includes(foxEntitlement(a).basis);
  const currentTab=()=>state.tab;
  const emptyLabel=()=>currentTab()==='fav'&&!state.q&&!state.hero.length&&!state.access&&!state.type&&!state.collection&&!state.tag
    ?'Сохраняй любимые иллюстрации, чтобы возвращаться к ним.'
    :'По этим фильтрам ничего не найдено.';
  function galleryEmpty(){
    const load=window.foxieGalleryStudio?.status?.();
    if(foxPublicServerOnly&&load!=='ready')return load==='error'
      ?'<div class="fm3-empty" role="status"><p>Не удалось загрузить работы.</p><button class="fm3-btn" type="button" onclick="window.foxieGalleryStudio?.refresh(true)">Повторить загрузку</button></div>'
      :'<div class="fm3-empty" role="status"><p>Загружаем работы…</p></div>';
    const heroine=state.hero.length===1&&heroes.find(h=>h[0]===state.hero[0]);
    const intro=heroine&&foxNewHeroArt[heroine[2]];
    if(intro&&state.tab==='new'&&!state.q&&!state.access&&!state.type&&!state.collection&&!state.tag)
      return `<div class="fm3-empty"><a href="#hero-${heroine[1]}"><img src="${intro.replace('.webp','-icon.webp')}" alt="" width="88" height="88" style="border-radius:50%;object-fit:cover"><strong>Познакомиться: ${esc(heroine[0])}</strong></a><p>Публикаций с этой героиней пока нет.</p>${btn('Сбросить фильтры','reset')}</div>`;
    return '<div class="fm3-empty"><p>'+emptyLabel()+'</p>'+btn('Сбросить фильтры','reset')+'</div>';
  }
  const bundleList=()=>foxPublicServerOnly?[]:foxContentRepository.published(['products']).filter(a=>foxHasBundle(a)&&exclusive(a)&&!foxBundleComposition(a)?.invalid&&bundleParts(a).some(x=>recordKind(x)==='arts'));
  const personalWeights=()=>{const likes=artList().filter(x=>foxUserRepository.has('artFavorite',x.id)),seen=artList().filter(x=>(S.fgHistory||[]).includes(x.id));return galleryHeroes.map(h=>[h,6*Number(followed(h[0]))+3*likes.filter(x=>linked(x,h)).length+seen.filter(x=>linked(x,h)).length]);};
  const personalScore=(a,weights)=>8*Number(foxUserRepository.has('artFavorite',a.id))+weights.reduce((n,[h,w])=>n+(linked(a,h)?w:0),0);
  function result(){return filteredGallery(state);}
  function filteredGallery(state) {
    const query=norm(state.q).split(/\s+/).filter(Boolean);
    const itemRight=(a,t)=>{
      if(isPack(a))return t==='free'?a.hasFree:t==='club'?a.hasClub:false;
      const r=foxEntitlement(a);
      return ({
        'free':r.basis==='free','paid':r.basis==='paid','club':r.basis==='club',
        'owned':r.state==='owned','fav':foxUserRepository.has('artFavorite',a.id),
        'later':foxUserRepository.has('artLater',a.id),'recent':(S.fgHistory||[]).includes(a.id)
      })[t]===true;
    };
    const list=state.tab==='exclusive'?[...artList().filter(exclusive),...bundleList()]:artList();
    const selected=galleryHeroes.filter(h=>state.hero.includes(h[0]));
    const filtered=list.filter(a=>
      (window.foxieGalleryManage?.match(a)??true)&&
      (state.tab!=='fav'||foxUserRepository.has('artFavorite',a.id))&&
      (!selected.length||selected.some(h=>linked(a,h)))&&
      (!state.access||itemRight(a,state.access))&&(!state.type||(isPack(a)?state.type===(a.foxVideo?'Видео':'Иллюстрация'):bundle(a)?bundleParts(a).some(x=>recordKind(x)==='arts'&&ivType(x)===state.type):ivType(a)===state.type))&&
      (!state.collection||[...collection(a),...bundleParts(a).flatMap(collection)].some(x=>norm(x)===norm(state.collection)))&&
      (!state.tag||[...sources(a.tags),...bundleParts(a).flatMap(x=>sources(x.tags))].some(x=>norm(x)===norm(state.tag)))&&
      query.every(token=>[text(a),...bundleParts(a).map(text)].join(' ').includes(token))
    );
    const weights=state.tab==='personal'&&state.order==='new'?personalWeights():null;const scores=weights?new Map(filtered.map(a=>[a.id,personalScore(a,weights)])):null;
    return filtered.sort((a,b)=>state.order==='title'?String(a.title).localeCompare(String(b.title),'ru')||a.id.localeCompare(b.id):
      state.order==='old'?release(a)-release(b)||fx43Tie(a,b):
      (scores?(scores.get(b.id)-scores.get(a.id)||Number(foxEntitlement(b).basis==='free')-Number(foxEntitlement(a).basis==='free')):0)||release(b)-release(a)||fx43Tie(a,b));
  }
  const photo=(src,alt='')=>safeimg(src)?`<img src="${esc(safeimg(src))}" alt="${esc(alt)}" decoding="async">`:'';
  const btn=(txt,k,id='',cls='')=>`<button type="button" class="${cls}" data-g-action="${k}" data-id="${esc(id)}">${esc(txt)}</button>`;
  const studioLock=a=>Boolean(a?.studioPublicArt&&a.serverLocked);
  const studioLockId=a=>studioLock(a)&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(a.studioArtId||'')?a.studioArtId:'';
  // The one published paid art is VIP until shop payments return.
  const FOXIE_PAID_ART_TIER=3;
  const studioLockTier=a=>{
    if(!studioLockId(a))return 0;
    if(a.access==='club'&&[1,2,3].includes(a.clubTier))return a.clubTier;
    if(a.access==='paid'||a.serverLocked)return FOXIE_PAID_ART_TIER;
    return 0;
  };
  const studioTierName=a=>['','Basic','Premium','VIP'][studioLockTier(a)]||'FOXIE CLUB';
  const tierLabel=n=>({1:'Basic',2:'Premium',3:'VIP'}[n]||'FOXIE CLUB');
  const clearArt=new Map();
  function dropClearArt(){
    for(const url of clearArt.values())try{URL.revokeObjectURL(url);}catch{}
    clearArt.clear();
  }
  let accessRank=null,accessPending=null,unlockToast='',sheet=null;
  function viewerRank(){
    const account=window.foxieAccount;
    if(account?.isSignedIn?.()!==true)return 0;
    const current=account.clubCurrent?.();
    if([0,1,2,3].includes(current))return current;
    return accessRank;
  }
  function artOpen(a){
    const need=studioLockTier(a);
    if(!need)return true;
    const rank=viewerRank();
    return Number.isInteger(rank)&&rank>=need;
  }
  function teaserSrc(a){
    const id=studioLockId(a);
    return id?'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/'+id+'/teaser':'';
  }
  function viewerSrc(a){
    if(!a)return '';
    if(studioLock(a)&&artOpen(a))return clearArt.get(a.studioArtId)||teaserSrc(a);
    if(studioLock(a))return teaserSrc(a);
    return poster(a,true);
  }
  function refreshAccess(){
    const account=window.foxieAccount;
    if(account?.isSignedIn?.()!==true){accessRank=0;dropClearArt();return Promise.resolve(0);}
    if(accessPending)return accessPending;
    accessPending=Promise.resolve().then(()=>account.clubTier({fresh:true})).then(tier=>{
      accessRank=[0,1,2,3].includes(tier)?tier:0;
      return accessRank;
    }).catch(()=>accessRank).finally(()=>{accessPending=null;});
    return accessPending;
  }
  async function ensureClear(a){
    const id=studioLockId(a);
    if(!id||!artOpen(a)||clearArt.has(id)||!window.foxieAccount?.clubPreview)return;
    try{
      const blob=await window.foxieAccount.clubPreview(id,false);
      if(!blob?.size||window.foxieAccount?.isSignedIn?.()!==true||!artOpen(a))return;
      if(clearArt.has(id))return;
      clearArt.set(id,URL.createObjectURL(blob));
      if(session&&overlay?.open)draw();
    }catch{}
  }
  function rememberReturn(){
    try{
      sessionStorage.setItem('foxie.viewer.return.v1',JSON.stringify({
        hash:location.hash,id:session?.id||'',packId:session?.packView?.packId||'',frame:session?.packView?.index||0,locked:session?.access===false,at:Date.now()
      }));
    }catch{}
  }
  function donutUrl(tier){
    const level={1:4151,2:4152,3:4127}[tier];
    const url=new URL('https://vk.ru/miaemi');
    url.searchParams.set('w','donut_payment-240755451');
    if(level)url.searchParams.set('levelId',String(level));
    return url.href;
  }
  function expiryText(){
    const raw=window.foxieAccount?.clubExpiry?.();
    const at=raw?Date.parse(raw):NaN;
    if(!Number.isFinite(at))return '';
    const d=new Date(at);
    return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0');
  }
  function showToast(text){
    unlockToast=text;
    let node=document.getElementById('fm3-access-toast');
    if(!node){node=document.createElement('div');node.id='fm3-access-toast';node.setAttribute('role','status');}
    (overlay?.querySelector('.fm3-view-screen')||overlay||document.body).append(node);
    node.textContent=text;
    node.hidden=false;
    pinOverlays.toast=node;
    pinOverlays();
    clearTimeout(showToast.timer);
    showToast.timer=setTimeout(()=>{node.hidden=true;},4200);
  }
  function expiryNote(){
    const raw=window.foxieAccount?.clubExpiry?.();
    const at=raw?Date.parse(raw):NaN;
    if(!Number.isFinite(at))return '';
    const left=at-Date.now();
    if(left<=0||left>3*86400000)return '';
    return `<p class="fm3-expiry-note">Подписка действует до ${esc(expiryText())}</p>`;
  }
  function closeSheet(){sheet?.remove();sheet=null;overlay?.classList.remove('fm3-sheet-open');}
  function pinOverlays(){
    const host=overlay?.querySelector('.fm3-view-screen')||overlay;
    if(!host)return;
    if(sheet&&sheet.parentNode!==host)host.append(sheet);
    const toast=document.getElementById('fm3-access-toast')||pinOverlays.toast;
    if(toast)pinOverlays.toast=toast;
    if(toast&&!toast.hidden&&toast.parentNode!==host)host.append(toast);
  }
  function openSheet(info){
    closeSheet();
    const guest=window.foxieAccount?.isSignedIn?.()!==true;
    const tier=info.tier||FOXIE_PAID_ART_TIER;
    const name=tierLabel(tier);
    sheet=document.createElement('div');
    sheet.className='fm3-access-sheet';
    sheet.innerHTML=`<div class="fm3-access-card" role="dialog" aria-label="Закрытый арт">
      ${info.src?`<img class="fm3-lock-soft" src="${esc(info.src)}" alt="">`:''}
      <strong>${esc(info.title||'Закрытый арт')}</strong>
      <span>${esc(info.hero||'')}</span>
      <p>Доступно в ${esc(name)}. ${tier===1?'Basic открывает клубные арты этого уровня.':tier===2?'Premium открывает Basic и Premium.':'VIP открывает все уровни клуба.'}</p>
      <div class="fm3-access-actions">${guest?`<button type="button" data-access-login>Войти</button><button type="button" data-access-register>Создать аккаунт</button>`:`<button type="button" data-access-donut="${tier}">Открыть ${esc(name)} в VK Donut</button>`}</div>
      <button type="button" class="fm3-access-close" data-access-close>Закрыть</button>
    </div>`;
    (overlay?.querySelector('.fm3-view-screen')||overlay||document.body).append(sheet);
    overlay?.classList.add('fm3-sheet-open');
  }
  const studioLockBadge=a=>`<span class="fm3-club-glass" aria-hidden="true">${I('lock')}${esc(studioTierName(a))}</span>`;
  function poster(a,view=false){
    if(studioLock(a)){
      if(view&&artOpen(a)&&clearArt.get(a.studioArtId))return clearArt.get(a.studioArtId);
      return teaserSrc(a);
    }
    if(a?.studioPublicArt)return a.preview;
    a=edition(a);
    return a&&(foxEntitlement(a).unlocked&&view?safeimg(a.original||a.image)||foxArtPublicPoster(a):foxArtPublicPoster(a));
  }
  function bareTile(live,i){
    if(isPack(live))return window.foxieGalleryPacks.galleryTile(live);
    if(studioLock(live)){
      const lock=foxEntitlement(live),src=poster(live);
      return `<article class="fm3-tile" data-g-card="${esc(live.id)}" data-g-access="${lock.state}"><button type="button" class="fm3-open fm3-studio-locked-tile" aria-label="${esc('Открыть '+live.title+' · '+lock.label)}" data-g-action="view" data-id="${esc(live.id)}">${src?`<img class="fm3-studio-teaser" src="${esc(src)}" alt="" loading="lazy" decoding="async">`:''}${studioLockBadge(live)}</button></article>`;
    }
    const isBundle=bundle(live),a=isBundle?live:edition(live),r=foxEntitlement(a),src=isBundle?safeimg(foxShopPoster(a)):poster(live);
    return `<article class="fm3-tile" data-g-card="${esc(a.id)}" data-g-access="${r.state}">
      <button type="button" class="fm3-open" aria-label="${esc('Открыть '+a.title+(isBundle?' · комплект':' · '+r.label))}" data-g-action="${isBundle?'bundle':'view'}" data-id="${esc(a.id)}">
      ${src?`<img data-g-poster="${esc(a.id)}" ${isBundle?'data-g-bundle="1"':''} alt="${esc(a.title)}" loading="lazy" decoding="async">`:`<span class="ob-no-preview" role="img" aria-label="Превью недоступно">${I('lock')}</span>`}</button></article>`;
  }
  function tile(live,i){let html=bareTile(live,i);
    if(live.studioPublicArt&&live.studioArtId&&window.foxieSavedAccount){
      const id=esc(live.studioArtId),saved=!!window.foxieSavedAccount.has('art',live.studioArtId);
      html=html.replace('</article>',`<button type="button" class="noir-favorite" aria-label="В избранное" data-g-action="save-art" data-id="${id}" data-fox-save-kind="art" data-fox-save-id="${id}" data-fox-save-small="1" aria-pressed="${saved}">${saved?'♥':'♡'}</button></article>`);
    }
    const tools=window.foxieGalleryManage?.tileTools(live)||'';return tools?html.replace(/<\/article>$/u,tools+'</article>'):html;}
  const modes=[['two','Две колонки'],['three','Три колонки']];
  const layoutIcon=n=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">${Array.from({length:n},(_,i)=>`<rect x="${3+i*18/n}" y="4" width="${18/n-2}" height="16" rx="1.5" fill="currentColor"/>`).join('')}</svg>`;
  function settingsMarkup(list){
    const choices=facets([...list,...bundleList()],collection);
    return `<div id="ob-gallery-settings" class="ob-settings" ${state.settings?'data-open="true"':'inert aria-hidden="true"'}><div class="ob-settings-inner"><form class="ob-settings-glass" data-g-filters><h2>Настройки галереи</h2>
      ${select('order','Сортировка',[['new','Сначала новые'],['old','Сначала старые'],['title','По названию']])}
      ${select('type','Формат',[['','Все форматы'],['Иллюстрация','Арты'],['GIF','GIF'],['Видео','Видео']])}
      ${select('access','Доступ',[['','Все работы'],['free','Бесплатные'],['paid','Платные'],['club','Клубные'],['owned','Купленные']])}
      ${select('collection','Подборка',[['','Все'],...choices.map(x=>[x,x])])}
      ${select('tag','Тег',[['','Все'],...facets(list,a=>sources(a.tags)).map(x=>[x,x])])}
      <div class="ob-settings-actions"><button type="button" data-g-action="reset-settings">Сбросить фильтры</button><button type="submit">Показать работы</button></div></form></div></div>`;
  }
  function gallery(){
    rows=result();const list=artList();const src=S.studioDesignSlots?.['gallery.hero'];const banner=foxStudioDesignValid('gallery.hero',src)?src:A.hero;
    return `<div class="fm3-gallery ob-gallery"><div class="ob-banner"><img data-fui-image="gallery.hero" src="${foxieAppearanceBlank}" alt="FOXIE WORLD" decoding="async"></div>
      ${window.foxieGalleryPacks?.galleryBanner?.()||''}<div class="noir-ui"><div class="page">
       <div class="ob-intro catalogTop"><h1>Галерея</h1><div data-gallery-manage-mount></div><div class="grow"></div>
        <div class="utils">${[['search','Поиск'],['bell','Уведомления'],['bag','Корзина']].map(([key,title])=>`<button class="icon" data-g-action="global-${key}" aria-label="${title}">${icon(key)}</button>`).join('')}</div>
       </div>
       <div class="ob-tabs tabs" role="group" aria-label="Раздел галереи">${tabs.map(([id,label])=>`<button class="tab" type="button" data-g-action="tab" data-id="${id}" aria-pressed="${state.tab===id}"><span>${label}</span></button>`).join('')}</div>
       <div class="filterZone">
        <div class="ob-heroes people flex" role="group" aria-label="Героини. Удерживай портрет для множественного выбора" data-multi="${state.heroMulti}">${heroButtons()}</div>
        <form class="flex search" data-g-search><button type="submit" aria-label="Найти">${icon('search',21)}</button><input type="search" name="query" aria-label="Поиск иллюстраций" placeholder="Поиск иллюстраций" value="${esc(state.q)}" maxlength="120"></form>
        <button type="button" class="icon" data-g-action="filters" aria-label="Настройки галереи" aria-controls="ob-gallery-settings" aria-expanded="${state.settings}">${icon('settings')}</button>
       </div>
      </div></div>
      ${settingsMarkup(list)}
      <p class="ob-personal-note"${state.tab==='personal'?'':' hidden'}>${personalWeights().some(([,w])=>w>0)?'Подборка по твоим интересам.':'Подборка FOXIE: сначала открытые работы.'}</p>
      <div class="noir-ui"><div class="spread countsHead"><h2>Иллюстрации <small data-noir-total>${rows.length}</small></h2><div class="flex tight" role="group" aria-label="Вид галереи">${modes.map(([id,label])=>`<button type="button" class="icon ${state.view===id?'glass':''}" data-g-action="mode" data-id="${id}" aria-label="${label}" aria-pressed="${state.view===id}">${icon(id)}</button>`).join('')}</div></div></div>
      <div data-g-stream class="fm3-stream ob-stream ob-${state.view}" aria-label="Работы галереи">${rows.slice(0,shown).map(tile).join('')||galleryEmpty()}</div>
      <div class="fm3-load ob-load"><button type="button" data-g-action="more" ${shown>=rows.length?'hidden':''}>Показать ещё</button><span data-g-end hidden></span></div>${foxClubPremiumCard('gallery')}</div>`;
  }
  function detailTile(live,i){
    if(studioLock(live))return tile(live,i);
    const a=edition(live),r=foxEntitlement(a),src=poster(live);
    const d=src?foxRasterDimensions(src):null;
    const ar=d?.every(x=>Number.isFinite(x)&&x>0)?` style="--native-ar:${d.join('/')}"`:'';
    return `<article class="fm3-tile" data-g-card="${esc(a.id)}" data-g-access="${r.state}"${ar}>
     <button type="button" class="fm3-open" aria-label="${esc('Открыть '+a.title)}" data-g-action="view" data-id="${esc(a.id)}">
      ${src?`<img data-g-poster="${esc(a.id)}" alt="${esc(a.title)}" loading="lazy" decoding="async">`:'<span class="fm3-no-art">Превью недоступно</span>'}
      <span class="fm3-title">${esc(a.title)}<small>${esc(r.label)}${!r.unlocked&&r.basis==='paid'&&a.price?' · '+esc(money(a.price)):''}</small></span>
     </button>
     ${!a.studioPublicArt?`<button type="button" class="fm3-fav" aria-label="${esc('Избранное: '+a.title)}" data-g-action="fav" data-id="${esc(a.id)}" data-g-fav="${esc(a.id)}" aria-pressed="${foxUserRepository.has('artFavorite',a.id)}">${I('heart')}</button>`:''}</article>`;
  }
  function detail(id){
    const a=record(id), r=a&&foxEntitlement(a);
    return `<div class="fm3-gallery fm3-detail"><h1>${esc(a?.title||'Арт не найден')}</h1>${a&&r?.canOpen?`<p>${esc(r.label)}</p><div class="fm3-stream fm3-original">${detailTile(a,0)}</div>`:''}<a href="#gallery">Вернуться в галерею</a></div>`;
  }
  // Hero switching is a keyed, interruptible transition of the result stream only.
  let heroMotion=null;
  function cancelHeroMotion(){
    const motion=heroMotion;if(!motion)return;heroMotion=null;
    clearTimeout(motion.timer);for(const anim of motion.animations)anim.cancel();
    motion.feed.inert=false;motion.feed.removeAttribute('aria-busy');
  }
  function setSingleHero(id){state.hero=galleryHeroes.some(h=>h[0]===id)?[id]:[];state.heroMulti=false;}
  function switchHero(id,additive=false){
    if(!galleryHeroes.some(h=>h[0]===id))return;
    const page=app.querySelector('.ob-gallery'),feed=page?.querySelector('[data-g-stream]');
    const was=state.hero.includes(id),multi=state.heroMulti;
    if(additive&&!multi){state.heroMulti=true;if(!was)state.hero=[...state.hero,id];}
    else if(multi||additive){state.hero=was?state.hero.filter(h=>h!==id):[...state.hero,id];state.heroMulti=state.hero.length>0;}
    else setSingleHero(was?'':id);
    if(!feed){update();return;}
    cancelHeroMotion();
    const roster=page.querySelector('.ob-heroes');if(roster)roster.dataset.multi=String(state.heroMulti);
    page.querySelectorAll('.ob-heroes [data-g-action=hero]').forEach(b=>b.setAttribute('aria-pressed',String(state.hero.includes(b.dataset.id))));
    watcher?.disconnect();
    const next=result(),capacity=Math.max(bat,shown),limit=Math.min(capacity,next.length),first=next.slice(0,limit),ids=new Set(first.map(a=>String(a.id)));
    const oldCards=new Map([...feed.querySelectorAll('[data-g-card]')].map(el=>[el.dataset.gCard,el]));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.mgMotion==='economy'||typeof feed.animate!=='function';
    const motion={feed,animations:[],timer:0};heroMotion=motion;
    feed.inert=true;feed.setAttribute('aria-busy','true');
    const finish=()=>{
      if(heroMotion!==motion)return;
      if(!feed.isConnected||route()!=='gallery'||!active()){cancelHeroMotion();return;}
      // Preserve common cards and their decoded images; fade only removed and newly inserted cards.
      const positions=new Map([...oldCards].filter(([key,el])=>ids.has(key)).map(([key,el])=>[key,el.getBoundingClientRect()]));
      for(const anim of motion.animations)anim.cancel();motion.animations=[];
      rows=next;shown=capacity;syncSummary();
      const fragment=document.createDocumentFragment(),incoming=[];
      for(const a of first){
        const key=String(a.id);let el=oldCards.get(key);
        if(!el){const t=document.createElement('template');t.innerHTML=tile(a,0);el=t.content.firstElementChild;incoming.push(el);}
        fragment.append(el);
      }
      if(first.length)feed.replaceChildren(fragment);
      else feed.innerHTML='<div class="fm3-empty"><p>'+emptyLabel()+'</p>'+btn('Сбросить фильтры','reset')+'</div>';
      const more=page.querySelector('[data-g-action=more]');if(more)more.hidden=shown>=rows.length;
      feed.inert=false;feed.removeAttribute('aria-busy');
      adoptFast();
      if(!reduced){
        for(const [key,before] of positions){const el=oldCards.get(key),after=el.getBoundingClientRect(),dx=before.left-after.left,dy=before.top-after.top;
          if(Math.abs(dx)+Math.abs(dy)>1)motion.animations.push(el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'}));}
        for(const el of incoming)motion.animations.push(el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'}));
        if(!first.length)motion.animations.push(feed.firstElementChild.animate([{opacity:0},{opacity:1}],{duration:220}));
      }
      // Keep the handle during the enter phase so a subsequent tap cancels it cleanly.
      motion.timer=setTimeout(()=>{if(heroMotion===motion)cancelHeroMotion();},reduced?0:300);
    };
    if(reduced){finish();return;}
    for(const [key,el] of oldCards){if(!ids.has(key))motion.animations.push(el.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-out',fill:'forwards'}));}
    const empty=feed.querySelector('.fm3-empty');if(empty)motion.animations.push(empty.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'}));
    if(motion.animations.length)motion.timer=setTimeout(finish,165);else finish();
  }
  function update(button,keep=false){
    cancelHeroMotion();
    // Keep the art in view on a background refresh without starting a smooth scroll.
    // The browser may already have clamped the offset when the old grid was removed.
    const cards='[data-g-stream] [data-g-card]';
    const offset=window.scrollY;
    const old=keep&&offset>0?[...app.querySelectorAll(cards)].find(el=>{
      const r=el.getBoundingClientRect();return r.bottom>62&&r.top<window.innerHeight;
    }):null;
    const id=old?.dataset.gCard,y=old?.getBoundingClientRect().top;
    if(!keep)shown=bat;
    const k=button?.dataset.gAction,value=button?.dataset.id;
    render(false);
    if(keep){
      const el=id&&app.querySelector(cards+'[data-g-card="'+CSS.escape(id)+'"]');
      const delta=el?el.getBoundingClientRect().top-y:Infinity;
      const target=Number.isFinite(delta)&&Math.abs(delta)<window.innerHeight/2?window.scrollY+delta:offset;
      if(Math.abs(window.scrollY-target)>1)window.scrollTo({top:Math.max(0,target),left:window.scrollX,behavior:'instant'});
    }
    if(k)[...document.querySelectorAll('[data-g-action]')].find(x=>x.dataset.gAction===k&&x.dataset.id===value)?.focus({preventScroll:true});
  }
  function syncSummary(){
    const total=app.querySelector('[data-noir-total]');
    if(total)total.textContent=String(rows.length);
    app.querySelector('[data-g-action=all-heroes]')?.setAttribute('aria-pressed',String(!state.hero.length));
  }
  function switchTab(id,button){
    state.tab=id;state.access='';state.order='new';
    const page=button.closest('.ob-gallery'),feed=page?.querySelector('[data-g-stream]');
    const more=page?.querySelector('[data-g-action=more]'),note=page?.querySelector('.ob-personal-note');
    if(!feed||!more||!note){update(button);return;}
    cancelHeroMotion();
    shown=bat;rows=result();syncSummary();
    // Only the results depend on the tab. Keep the decoded banner and portraits mounted.
    feed.innerHTML=rows.slice(0,shown).map(tile).join('')||galleryEmpty();
    more.hidden=shown>=rows.length;
    const endMarker=page.querySelector('[data-g-end]');if(endMarker)endMarker.hidden=true;
    for(const tab of page.querySelectorAll('.ob-tabs [data-g-action=tab]'))
      tab.setAttribute('aria-pressed',String(tab.dataset.id===id));
    note.hidden=id!=='personal';
    if(!note.hidden)note.textContent=personalWeights().some(([,w])=>w>0)
      ?'Подборка по твоим интересам.':'Подборка FOXIE: сначала открытые работы.';
    const filters=page.querySelector('#ob-gallery-settings form');
    if(filters){filters.elements.access.value=state.access;filters.elements.order.value=state.order;}
    adoptFast();
    button.focus({preventScroll:true});
  }
  function reset(){Object.assign(state,{hero:[],heroMulti:false,access:'',type:'',collection:'',tag:'',order:'new',q:'',settings:false});update();}
  function toggleSettings(force){state.settings=typeof force==='boolean'?force:!state.settings;const panel=app.querySelector('#ob-gallery-settings');const control=app.querySelector('[data-g-action=filters]');if(!panel)return;panel.toggleAttribute('data-open',state.settings);panel.inert=!state.settings;panel.setAttribute('aria-hidden',String(!state.settings));control?.setAttribute('aria-expanded',String(state.settings));}
  function adoptFast(){
    watcher?.disconnect();
    mediaWatcher?.disconnect();
    const page=app.querySelector('.fm3-gallery');
    if(!page)return;
    function load(img){
      const a=img.dataset.gBundle?foxContentRepository.catalog('products',img.dataset.gPoster):record(img.dataset.gPoster),src=a&&(img.dataset.gBundle?safeimg(foxShopPoster(a)):poster(a));
      if(src&&img.isConnected)img.src=src;
    }
    const unset=page.querySelectorAll('img[data-g-poster]:not([src])');
    if(!('IntersectionObserver'in window)){unset.forEach(load);return;}
    mediaWatcher=new IntersectionObserver(entries=>{
      for(const row of entries)if(row.isIntersecting){mediaWatcher.unobserve(row.target);load(row.target);}
    },{rootMargin:'270px'});
    unset.forEach(img=>mediaWatcher.observe(img));
    const more=page.querySelector('[data-g-action=more]:not([hidden])');
    if(!more||!state.auto||page.querySelector('[data-g-stream]')?.inert)return;
    watcher=new IntersectionObserver(entries=>{
      if(more.isConnected&&entries.some(e=>e.isIntersecting))append();
    },{rootMargin:'150px'});
    watcher.observe(more);
  }
  function append(){
    watcher?.disconnect();
    const feed=app.querySelector('[data-g-stream]'),control=app.querySelector('[data-g-action=more]');
    if(!feed||!control||control.hidden||feed.inert)return;
    const chunk=rows.slice(shown,shown+bat);
    const before=shown;shown+=chunk.length;
    feed.insertAdjacentHTML('beforeend',chunk.map((a,i)=>tile(a,before+i)).join(''));
    control.hidden=shown>=rows.length;
    const endMarker=app.querySelector('[data-g-end]');if(endMarker)endMarker.hidden=true;
    requestAnimationFrame(adoptFast);
  }
  function shell(){
    if(overlay)return overlay;
    overlay=document.createElement('dialog');overlay.className='fm3-dialog';overlay.setAttribute('aria-labelledby','fm3-dialog-title');
    overlay.addEventListener('cancel',e=>{e.preventDefault();if(sheet){closeSheet();return;}if(!session?.collection?.cancel?.())close();});
    overlay.addEventListener('keydown',e=>{
      if(!session||e.target.matches('input,select,textarea,video'))return;

      if((e.key===' '||e.key==='Enter')&&e.target.matches('.fm3-stage')){e.preventDefault();toggleClean();return;}
      const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
      if(dir){e.preventDefault();step(dir);}
    });
    overlay.addEventListener('pointerdown',e=>{
      const stage=e.target.closest('.fm3-stage');
      if(!stage||!session||!e.isPrimary||e.button!==0||e.target.closest('button,video:not([data-fox-pack-video])'))return;
      // Artwork taps are handled by pointerup only; do not generate a native focus/compatibility mouse action.
      if(e.pointerType==='touch'||e.pointerType==='pen')e.preventDefault();
      gesture={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture?.(e.pointerId);
    });
    overlay.addEventListener('pointercancel',()=>{gesture=null;});
    overlay.addEventListener('pointerup',e=>{
      const g=gesture;gesture=null;if(!g||g.id!==e.pointerId||!session)return;
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.abs(dx)>48&&Math.abs(dx)>1.25*Math.abs(dy)){step(dx>0?-1:1);return;}
      if(Math.abs(dx)<10&&Math.abs(dy)<10){
        const art=record(session.id);
        const packLocked=!!session.packView?.frame?.locked;
        if(packLocked||art&&studioLock(art)&&!artOpen(art)){e.preventDefault();openSheet({title:session.packView?.frame?.title||art?.title,hero:art?.hero,src:session.packView?.frame?.src||teaserSrc(art),tier:(session.packView?.frame?.tiers||[])[0]||studioLockTier(art)});return;}
        e.preventDefault();toggleClean(e.pointerType==='touch'||e.pointerType==='pen');
      }
    });
    // Cancel the synthetic tap on the picture, not taps on buttons or video controls.
    overlay.addEventListener('touchend',e=>{
      if(session&&e.target.closest('.fm3-stage')&&!e.target.closest('button,video:not([data-fox-pack-video])')&&e.cancelable)e.preventDefault();
    },{passive:false});
    overlay.addEventListener('click',e=>{
      if(session&&e.target.closest('.fm3-stage')&&!e.target.closest('button,video:not([data-fox-pack-video])')){e.preventDefault();e.stopPropagation();}
    },true);
    document.body.append(overlay);
    return overlay;
  }
  function show(kind,button){
    const el=shell();
    if(el.open)return false;
    opener=button instanceof HTMLElement?button:document.activeElement;
    snapshot={origin:route(),y:scrollY,id:opener?.dataset.id??opener?.closest('[data-g-card]')?.dataset.gCard,pack:opener?.dataset.popen};
    history.pushState({...history.state,fm3Layer:kind},'',location.href);
    el.className='fm3-dialog fm3-'+kind+'-dialog';
    document.documentElement.classList.add('fm3-modal-open');
    if(kind==='view'){
      const screen=document.createElement('div');screen.className='fm3-view-screen';el.replaceChildren(screen);
    }
    el.showModal();
    if(kind==='view')window.foxieCinemaScreen?.(el,el.firstElementChild);
    return true;
  }
  function end(){
    const y=snapshot,collection=session?.collection;
    const videoParent=session?.videoParent?.collection;
    const next=afterClose;afterClose=null;closing=false;
    if(overlay?.contains(document.fullscreenElement))document.exitFullscreen?.().catch(()=>{});
    if(overlay?.open){overlay.querySelector('video')?.pause();overlay.close();overlay.setAttribute('aria-labelledby','fm3-dialog-title');overlay.replaceChildren();}
    clearInterval(rightsTimer);rightsTimer=undefined;session=null;gesture=null;snapshot=null;
    document.documentElement.classList.remove('fm3-modal-open');
    collection?.closed?.();
    if(videoParent&&videoParent!==collection)videoParent.closed?.();
    if(y&&y.origin===route()&&!next){
      if(route()==='gallery'&&(state.tab==='fav'||state.tab==='personal'||state.access==='fav'))update(null,true);
      requestAnimationFrame(()=>{
        window.scrollTo(0,y.y);
        const fallback=y.id?document.querySelector('[data-g-card="'+CSS.escape(y.id)+'"] .fm3-open'):null;
        (opener?.isConnected?opener:fallback||(y.pack?document.querySelector('[data-popen="'+CSS.escape(y.pack)+'"]'):null))?.focus({preventScroll:true});
      });
    }
    if(next)next();
  }
  function close(next){
    if(!overlay?.open||closing)return;
    closing=true;afterClose=next;
    if(history.state?.fm3Layer)history.back();else end();
  }
  addEventListener('popstate',e=>{
    if(overlay?.open&&session?.videoParent&&e.state?.fm3Layer&&!e.state.fm3Video){
      const old=session,next=afterClose;afterClose=null;closing=false;
      old.collection?.closed?.();session=old.videoParent;overlay.classList.remove('fm3-video-view');
      if(next){close(next);return;}
      old.resume?.();
      if(old.from?.isConnected)old.from.focus({preventScroll:true});
      return;
    }
    if(overlay?.open&&!e.state?.fm3Layer)end();
    else if(!overlay?.open&&e.state?.fm3Layer)history.replaceState({...e.state,fm3Layer:null},'',location.href);
  });
  addEventListener('hashchange',()=>{if(overlay?.open&&!history.state?.fm3Layer)end();});
  const option=(value,label,current)=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`;
  function select(name,label,items){return `<label>${esc(label)}<select name="${name}" aria-label="${esc(label)}">${items.map(([id,txt])=>option(id,txt,name==='hero'?(state.hero[0]||''):state[name])).join('')}</select></label>`;}
  function filters(button){
    const el=shell(),list=artList();
    el.innerHTML=`<section class="fm3-sheet"><header><h2 id="fm3-dialog-title">Фильтры</h2>${btn('Закрыть','dismiss')}</header><form data-g-filters>
     ${select('hero','Героиня',[['','Все'],...foxListMap(h=>[h[0],h[0]])])}
     ${select('access','Доступ',[['','Все'],['free','Бесплатно'],['paid','Премиум'],['club','Клуб'],['owned','Купленные'],['fav','Избранное'],['later','На потом'],['recent','Недавние']])}
     ${select('type','Тип',[['','Все'],['Иллюстрация','Иллюстрации'],['GIF','GIF'],['Видео','Видео']])}
     ${select('order','Сортировка',[['new','Сначала новые'],['old','Сначала старые'],['title','По названию']])}
     ${select('collection','Коллекция',[['','Все'],...facets(list,collection).map(x=>[x,x])])}
     ${select('tag','Тег',[['','Все'],...facets(list,a=>sources(a.tags)).map(x=>[x,x])])}
     <div class="fm3-v-actions"><button type="submit">Применить</button>${btn('Сбросить','reset-sheet')}</div></form></section>`;
    if(show('filter',button))el.querySelector('[data-g-action=dismiss]')?.focus();
  }
  window.foxieGalleryBrowse=()=>galleryBrowse();
  function galleryBrowse(){
    return result().filter(a=>!bundle(a)).map(a=>isPack(a)?{kind:'pack',id:a.id,packId:a.packId,title:a.title,locked:!!a.hasClub&&!a.hasFree}:{kind:'art',id:a.id,title:a.title,locked:studioLock(a)||!foxEntitlement(a).unlocked});
  }
  function browse(start,items,button){
    if(window.foxieMiaOpen){
      const list=(items||[]).map(x=>x&&x.kind!=='pack'&&record(x.id)?{...x,art:record(x.id)}:x).filter(Boolean);
      return window.foxieMiaOpen(start,list);
    }
    const list=(items||[]).filter(x=>x&&(x.kind==='pack'?x.packId:record(x.id)));
    if(!list.length)return false;
    const art=list.find(x=>x.kind!=='pack'&&x.id===start)||list.find(x=>x.kind!=='pack');
    if(!art&&!list.some(x=>x.kind==='pack'&&(x.packId===start||x.id===start)))return false;
    const id=art?.id||start;
    if(!view(id,list.filter(x=>x.kind!=='pack').map(x=>x.id),button))return false;
    void refreshAccess().then(()=>{if(session?.browse===list)draw();});
    session.browse=list;
    session.browseFrom=route()==='feed'||route().startsWith('post-')?'feed':'gallery';
    session.packView=null;
    const pack=list.find(x=>x.kind==='pack'&&(x.packId===start||x.id===start));
    draw();
    if(pack)void openPackStrip(pack.packId);
    return true;
  }
  async function openPackStrip(packId){
    if(!session||!overlay?.open||!window.foxieGalleryPacks?.viewerPack)return;
    const ticket=(session.packTicket=(session.packTicket||0)+1);
    session.packView={packId,loading:true,slides:[],index:0,frame:null};
    draw();
    try{
      const pack=await window.foxieGalleryPacks.viewerPack(packId);
      if(!session||ticket!==session.packTicket)return;
      session.packView={packId,loading:false,slides:pack.slides,index:0,frame:null,title:pack.detail?.title||'Коллекция'};
      await showPackFrame(0);
      void warmPackThumbs(ticket);
    }catch{
      if(session&&ticket===session.packTicket){session.packView=null;draw();}
    }
  }
  async function showPackFrame(i){
    const viewState=session?.packView;if(!viewState||viewState.loading)return;
    const slides=viewState.slides;if(!slides.length)return;
    const index=(i+slides.length)%slides.length;
    viewState.index=index;
    const ticket=(session.packTicket=(session.packTicket||0)+1);
    try{
      const frame=await window.foxieGalleryPacks.viewerFrame(viewState.packId,slides[index]);
      if(!session||ticket!==session.packTicket)return;
      if(viewState.frame?.src?.startsWith('blob:')&&!viewState.slides.some(slide=>slide.clearSrc===viewState.frame.src))URL.revokeObjectURL(viewState.frame.src);
      viewState.frame=frame;
      if(!frame.locked&&frame.src?.startsWith('blob:'))slides[index].clearSrc=frame.src;
      draw();
    }catch{
      if(session&&ticket===session.packTicket){viewState.frame={locked:true,src:'',title:'Кадр недоступен',tiers:[]};draw();}
    }
  }
  async function warmPackThumbs(ticket){
    const viewState=session?.packView;if(!viewState)return;
    for(const slide of viewState.slides){
      if(slide.gate||slide.allowed===false||!(slide.tier>0)||slide.clearSrc)continue;
      try{
        const frame=await window.foxieGalleryPacks.viewerFrame(viewState.packId,slide);
        if(!session||session.packView!==viewState)return;
        if(!frame.locked&&frame.src)slide.clearSrc=frame.src;
      }catch{}
    }
    if(session?.packView===viewState)draw();
  }
  function closePackStrip(){
    if(!session?.packView)return;
    if(session.packView.frame?.src?.startsWith('blob:'))URL.revokeObjectURL(session.packView.frame.src);
    session.packView=null;
    draw();
  }
  function view(id,ids,button){
    if(window.foxieMiaOpen&&record(id)){
      const queue=[...new Set((ids?.length?ids:[id]).filter(x=>record(x)))];
      if(!queue.includes(id))queue.unshift(id);
      return window.foxieMiaOpen(id,queue.map(x=>({kind:'art',id:x,art:record(x)})));
    }
    if((!active()&&route()!=='feed'&&!route().startsWith('post-')&&!((route()==='characters'||/^hero-(?:MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI|H[0-9A-F]{12})$/.test(route()))&&window.foxieGalleryStudio?.record(id)?.studioPublicArt))||!record(id)||overlay?.open)return false;
    const queue=[...new Set((ids?.length?ids:artList().map(a=>a.id)).filter(x=>record(x)))];
    if(!queue.includes(id))queue.unshift(id);
    const source=(button?.closest?.('[data-g-card]')||button)?.getBoundingClientRect?.();
    session={id,queue,galleryQueue:route()==='gallery'&&Boolean(ids?.length)&&rows.some(a=>a.id===id),clean:false,zoom:1};
    shell();if(!show('view',button)){session=null;return false;}
    draw();
    const motion=window.foxieMidnightMotion,stage=overlay.querySelector('.fm3-stage'),pic=stage?.querySelector('img');
    // The full-size media reveal is handled by the 1.5s CSS animation; no competing zoom transform.
    if(motion)[...overlay.querySelectorAll('.fm3-film>button')].slice(0,5).forEach((el,i)=>motion.play(el,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],1500,i*55));
    rightsTimer=setInterval(recheck,550);
    overlay.querySelector('[data-g-action=dismiss]')?.focus();
    return true;
  }
  function openCollection(button,controller){
    if(overlay?.open)return null;
    session={collection:controller,clean:false,zoom:1};
    if(!show('view',button)){session=null;return null;}
    overlay.classList.add('fm3-collection-view');
    return overlay;
  }
  function openVideo(button,controller,resume){
    if(overlay?.open){
      if(!session?.collection||session.video||typeof resume!=='function')return null;
      history.pushState({...history.state,fm3Video:true},'',location.href);
      session={collection:controller,clean:false,zoom:1,video:true,videoParent:session,from:button,resume};
    }else{
      if(!openCollection(button,controller))return null;
      session.video=true;
    }
    session.clean=true;
    overlay.classList.add('fm3-video-view');
    return overlay;
  }
  function paintCollection({title,label,meta,position='',stage='',actions='',film='',nav=[],panel='',video=false}){
    if(!session?.collection||!overlay?.open||Boolean(session.video)!==video)return;
    const [prev,next]=nav;
    if(panel)session.clean=false;
    overlay.firstElementChild.innerHTML=`<div class="fm3-viewer"><header class="fm3-view-head">${btn('‹ Назад','dismiss')}<span>${esc(position)}</span>${btn('⛶','fullscreen','','fm3-fullscreen')}${btn('×','dismiss','','fm3-close')}</header>
      ${panel||`<div class="fm3-stage" data-g-stage data-zoom="1" tabindex="0">${stage}${prev?btn('‹','prev','','fm3-prev'):''}${next?btn('›','next','','fm3-next'):''}</div>`}
      <footer class="fm3-view-info" ${panel?'hidden':''}><div class="fm74-title"><div><small>${esc(label||'Коллекция')}</small><h2 id="fm3-dialog-title">${esc(title)}</h2></div><span class="fm74-kind">${esc(meta||'')}</span></div>
      <div class="fm3-v-actions">${actions}</div>${film?`<div class="fm3-film" aria-label="Кадры коллекции">${film}</div>`:''}</footer></div>`;
    if(panel)overlay.setAttribute('aria-labelledby','fox-pack-info-title');else overlay.setAttribute('aria-labelledby','fm3-dialog-title');
    for(const [selector,name] of [['.fm3-fullscreen','Полноэкранный режим'],['.fm3-close','Закрыть просмотр'],['.fm3-prev','Предыдущая работа'],['.fm3-next','Следующая работа']])overlay.querySelector(selector)?.setAttribute('aria-label',name);
    applyClean();
    const strip=overlay.querySelector('.fm3-film'),current=strip?.querySelector('[aria-current=true]');
    if(current)strip.scrollLeft=Math.max(0,current.offsetLeft-strip.offsetLeft-(strip.clientWidth-current.clientWidth)/2);
  }
  function applyClean(animate=false,fromTouch=false){
    if(!session||!overlay?.open)return;
    const stage=overlay.querySelector('.fm3-stage');
    const modal=!!(stage?.querySelector('img,[data-pack-photo]')&&!stage.querySelector('video,.fm3-lock')&&document.documentElement.dataset.noir);
    overlay.classList.toggle('noir-viewer',modal);
    const header=overlay.querySelector('.fm3-view-head');
    if(modal&&header&&!header.querySelector('.noir-title')){
      const title=document.createElement('strong');
      title.className='noir-title';
      title.textContent=overlay.querySelector('#fm3-dialog-title')?.textContent||'';
      header.prepend(title);
    }
    if(session.clean&&overlay.contains(document.activeElement)&&document.activeElement!==stage){
      if(fromTouch)document.activeElement?.blur();else stage?.focus({preventScroll:true});
    }
    overlay.classList.toggle('fm3-clean',session.clean);
    for(const el of overlay.querySelectorAll('.fm3-view-head,.fm3-view-info,.fm3-prev,.fm3-next,.fm3-studio-lock-glass')){
      el.inert=session.clean;el.setAttribute('aria-hidden',String(session.clean));
      // Only the CSS opacity transition is used, avoiding competing 1.5-second animations.
      if(animate)el.getAnimations?.().filter(a=>!('transitionProperty' in a)).forEach(a=>a.cancel());
    }
    stage?.setAttribute('aria-label',session.clean?'Показать панели просмотра':'Скрыть панели просмотра');
  }
  function toggleClean(fromTouch=false){if(!session||window.foxieCinemaToggle?.(overlay))return;session.clean=!session.clean;applyClean(true,fromTouch);}
  function draw(){
    if(!session||!overlay?.open)return;
    if(session.collection)return;
    if(session.browse)return drawBrowse();
    const a=edition(record(session.id));
    if(!a){close();return;}
    const r=foxEntitlement(a),x=session.queue.indexOf(a.id),src=studioLock(a)?viewerSrc(a):poster(a,true);
    const lockedStudio=studioLock(a)&&!artOpen(a);
    const open=!lockedStudio&&(studioLock(a)?artOpen(a):r.unlocked);
    const video=open&&ivSafeVideo(a.media);if(!open||video)session.zoom=1;const media=video?`<video src="${esc(a.media)}" controls playsinline preload="metadata"></video>`:a.studioPublicArt&&src?`<img src="${esc(src)}" alt="${esc(a.title)}" decoding="async"${lockedStudio?' class="fm3-studio-teaser fm3-lock-soft"':''}>`:photo(src,a.title);
    const tier=studioLockTier(a);
    session.access=open;
    overlay.classList.toggle('fm3-studio-teaser-view',lockedStudio);
    if(studioLock(a)&&artOpen(a)&&!clearArt.has(a.studioArtId))void ensureClear(a);
    const thumbnails=session.queue;
    const vip=thumbnails.find(id=>studioLockTier(record(id))===3);
    overlay.querySelector('video')?.pause();
    overlay.firstElementChild.innerHTML=`<div class="fm3-viewer">
    <header class="fm3-view-head">${btn('‹ Назад','dismiss')}<span>${x+1} / ${session.queue.length}</span>${btn('⛶','fullscreen','', 'fm3-fullscreen')}${btn('×','dismiss','','fm3-close')}</header>
    <div class="fm3-stage" data-g-stage data-zoom="1" tabindex="0" aria-label="Скрыть панели просмотра">${media||'<p class="fm3-no-art">Превью недоступно</p>'}
     ${lockedStudio?`<div class="fm3-lock fm3-studio-lock-glass fx5-lock-view" data-locked-open><div class="fx5-lock-stack"><span class="fm3-lock-icon" aria-hidden="true">${I('lock')}</span><strong>${esc(a.title)}</strong><span>${esc(a.hero||(a.heroes||[]).join(' · ')||'FOXIE Studio')}</span><span>Доступно в ${esc(studioTierName(a))}</span><button type="button" class="fx5-lock-cta" data-locked-open>Открыть доступ</button></div></div>`:!open?`<div class="fm3-lock"><b>${esc(r.label)}</b>${r.basis==='paid'?'<span>'+esc(money(a.price))+'</span>':''}${btn(r.basis==='club'?'Посмотреть тарифы':'Тестовая покупка','locked',r.basis)}</div>`:''}
     ${session.queue.length>1?btn('‹','prev','','fm3-prev'):''}${session.queue.length>1?btn('›','next','','fm3-next'):''}
    </div>
    <footer class="fm3-view-info"><div class="fm74-title"><div><small>${esc(a.hero||'FOXIE Studio')}</small><h2 id="fm3-dialog-title">${esc(a.title)}</h2></div><span class="fm74-kind">${lockedStudio?esc(studioTierName(a)):a.studioPublicArt?'Публичное превью':open?'FOXIE ORIGINAL':esc(r.label)}</span></div>
    <div class="fm3-v-actions">${!a.studioPublicArt&&foxPublic(a)?`<button type="button" data-g-action="fav" data-id="${esc(a.id)}" data-g-fav="${esc(a.id)}" aria-pressed="${foxUserRepository.has('artFavorite',a.id)}">${I('heart')} Избранное</button>`:''}
      ${foxPublic(a)?`<button type="button" data-g-action="share" data-id="${esc(a.id)}">${I('share')} Поделиться</button>`:''}</div>

    ${vip&&vip!==a.id?`<div class="fm3-vip-jump">${btn('К VIP-артам','jump',vip)}</div>`:''}
    <div class="fm3-film" aria-label="Все работы подборки">${thumbnails.map(id=>{
      const item=record(id),shut=item&&studioLock(item)&&!artOpen(item);return item?`<button type="button" data-g-action="jump" data-id="${esc(id)}" ${a.id===id?'aria-current="true"':''} aria-label="${esc(item.title+(shut?' · '+studioTierName(item):''))}">${(shut?teaserSrc(item):poster(item))?`<img src="${esc(shut?teaserSrc(item):poster(item))}" alt="" loading="lazy" decoding="async"${shut?' class="fm3-lock-soft"':''}>`:'<span>⌑</span>'}${shut?`<span class="m7-thumb-lock" aria-hidden="true">${I('lock')}</span>`:''}</button>`:'';
    }).join('')}</div></footer></div>`;
    applyClean();
    pinOverlays();
    overlay.querySelector('.fm3-fullscreen')?.setAttribute('aria-label','Полноэкранный режим');
    overlay.querySelector('.fm3-close')?.setAttribute('aria-label','Закрыть просмотр');
    overlay.querySelector('.fm3-prev')?.setAttribute('aria-label','Предыдущая работа');
    overlay.querySelector('.fm3-next')?.setAttribute('aria-label','Следующая работа');

     const film=overlay.querySelector('.fm3-film'),current=film?.querySelector('[aria-current=true]');if(current)film.scrollLeft=Math.max(0,current.offsetLeft-film.offsetLeft-(film.clientWidth-current.clientWidth)/2);
  }
  function drawBrowse(){
    const packView=session.packView;
    const items=session.browse||[];
    const art=record(session.id);
    const packFrame=packView?.frame;
    const lockedStudio=art&&studioLock(art)&&!artOpen(art)&&!packView;
    if(art&&studioLock(art)&&artOpen(art)&&!clearArt.has(art.studioArtId))void ensureClear(art);
    const src=packView?(packFrame?.src||''):(art?viewerSrc(art):'');
    const title=packView?(packFrame?.title||packView.title||'Коллекция'):(art?.title||'Арт');
    const locked=!!packFrame?.locked||lockedStudio;
    const need=packFrame?.locked?(packFrame.tiers||[])[0]:studioLockTier(art);
    overlay.classList.toggle('fm3-studio-teaser-view',!!locked);
    overlay.querySelector('video')?.pause();
    const media=src?`<img src="${esc(src)}" alt="${esc(title)}" decoding="async"${locked?' class="fm3-studio-teaser fm3-lock-soft pack-native-teaser"':session?.reveal?' class="fm3-unlock-reveal"':''}>`:'<p class="fm3-no-art">Превью недоступно</p>';
    if(session)session.reveal=false;
    const heroNames={MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'};
    const hero=packView?'':(art?.hero||(art?.heroes||[]).map(h=>heroNames[h]||h).join(' · ')||'FOXIE Studio');
    const lock=locked?`<div class="fm3-lock fm3-studio-lock-glass pack-native-lock" data-locked-open><div class="fx5-lock-stack"><span class="fm3-lock-icon" aria-hidden="true">${I('lock')}</span><strong>${esc(title)}</strong><span>${esc(hero)}</span><span>Доступно в ${esc(tierLabel(need))}</span><button type="button" class="fx5-lock-cta" data-locked-open>Открыть доступ</button></div></div>`:'';
    const opened=packView&&!packView.loading?packView.slides.filter(slide=>!(slide.gate||slide.allowed===false)).length:0;
    const packStrip=packView?`<div class="fm3-pack-strip" aria-label="Арты коллекции"><button type="button" class="fm3-pack-close" data-browse-close aria-label="Закрыть коллекцию">×</button>${packView.loading?'<span class="fm3-pack-wait">Загружаю…</span>':`<span class="fm3-pack-open">Открыто ${opened} из ${packView.slides.length}</span>`+packView.slides.map((slide,i)=>{const raw=slide.gate?slide.cover?.path:slide.shot;const shut=!!slide.gate||slide.allowed===false;const shot=slide.clearSrc||(shut?String(raw||'').replace(/\/(image|cover)$/,'/teaser'):raw);return `<button type="button" data-pack-frame="${i}" ${i===packView.index?'aria-current="true"':''} aria-label="${esc(shut?'Закрытый арт':'Кадр '+(i+1))}">${shot?`<img src="${esc(String(shot).startsWith('blob:')||String(shot).startsWith('http')?shot:'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-gallery-packs/'+shot)}" alt=""${shut?' class="fm3-lock-soft pack-native-teaser"':''}>`:'<span>▣</span>'}${shut?'<span class="m7-thumb-lock" aria-hidden="true">🔒</span>':''}</button>`;}).join('')}</div>`:'';
    const film=items.map(item=>{
      if(item.kind==='pack'){
        const poster=window.foxieGalleryPacks?.packPoster?.(item.packId)||'';
        return `<button type="button" data-browse-pack="${esc(item.packId)}" ${session.packView?.packId===item.packId?'aria-current="true"':''} aria-label="${esc('Коллекция '+item.title)}">${poster?`<img src="${esc(poster)}" alt="" loading="lazy" decoding="async">`:'<span>▣</span>'}<span class="m7-thumb-lock" aria-hidden="true">▣</span></button>`;
      }
      const row=record(item.id),shut=row&&studioLock(row)&&!artOpen(row);
      const thumb=shut?teaserSrc(row):(row&&artOpen(row)&&clearArt.get(row.studioArtId))|| (row?poster(row):'');
      return `<button type="button" data-g-action="jump" data-id="${esc(item.id)}" ${!packView&&session.id===item.id?'aria-current="true"':''} aria-label="${esc(item.title||row?.title||'Арт')}">${thumb?`<img src="${esc(thumb)}" alt="" loading="lazy" decoding="async"${shut?' class="fm3-lock-soft"':''}>`:'<span>⌑</span>'}${shut?`<span class="m7-thumb-lock" aria-hidden="true">${I('lock')}</span>`:''}</button>`;
    }).join('');
    const arts=items.filter(x=>x.kind!=='pack');
    const pos=packView?`${packView.index+1} / ${Math.max(1,packView.slides.length)}`:`${Math.max(1,items.findIndex(x=>x.kind!=='pack'&&x.id===session.id)+1)} / ${items.length}`;
    overlay.firstElementChild.innerHTML=`<div class="fm3-viewer"><header class="fm3-view-head">${btn('‹ Назад','dismiss')}<span>${esc(pos)}</span>${btn('⛶','fullscreen','','fm3-fullscreen')}${btn('×','dismiss','','fm3-close')}</header>
      <div class="fm3-stage" data-g-stage data-zoom="1" tabindex="0">${media}${lock}${arts.length>1||packView?btn('‹','prev','','fm3-prev'):''}${arts.length>1||packView?btn('›','next','','fm3-next'):''}</div>
      <footer class="fm3-view-info"><div class="fm74-title"><div><small>${packView?'Коллекция':esc(hero||'FOXIE Studio')}</small><h2 id="fm3-dialog-title">${esc(title)}</h2></div></div>
      ${expiryNote()}${packStrip}<div class="fm3-film" aria-label="Лента просмотра">${film}</div></footer></div>`;
    applyClean();
    pinOverlays();
  }
  function recheck(){
    if(!session||!overlay?.open)return;
    if(session.collection)return;
    const a=record(session.id);
    if(!a){close();return;}
    const allowed=studioLock(a)?artOpen(a):foxEntitlement(a).unlocked;
    if(allowed!==session.access){
      if(allowed&&document.querySelector('.fm5-checkout[open]'))return;
      if(!allowed){session.clean=false;session.zoom=1;}
      draw();
      overlay.querySelector('[data-g-action=dismiss]')?.focus({preventScroll:true});
    }
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)recheck();});
  function step(d){
    if(session?.collection)return session.collection.step(d);
    const i=session?.queue.indexOf(session.id);
    if(session?.browse){
      if(session.packView&&!session.packView.loading){void showPackFrame(session.packView.index+d);return;}
      const arts=session.browse.filter(x=>x.kind!=='pack');
      const at=Math.max(0,arts.findIndex(x=>x.id===session.id));
      const next=arts[(at+d+arts.length)%arts.length];
      if(next&&record(next.id)){session.id=next.id;session.zoom=1;draw();}
      return;
    }
    const id=session?.queue.length?session.queue[(i+d+session.queue.length)%session.queue.length]:null;
    if(id&&record(id)){session.id=id;session.zoom=1;draw();const img=overlay.querySelector('.fm3-stage>img');if(img)window.foxieMidnightMotion?.play(img,[{transform:`translateX(${d*16}px)`},{transform:'none'}],240);(session.clean?overlay.querySelector('.fm3-stage'):overlay.querySelector(d<0?'.fm3-prev':'.fm3-next')||overlay.querySelector('.fm3-stage'))?.focus({preventScroll:true});}
  }
  async function favorite(id,b){
    if(!foxContentRepository.catalog('arts',id)||b.disabled)return;
    b.disabled=true;
    const ok=await foxUserRepository.toggle('artFavorite',id);
    if(b.isConnected)b.disabled=false;
    if(!ok)return;
    const v=String(foxUserRepository.has('artFavorite',id));
    for(const item of document.querySelectorAll('[data-g-fav]'))if(item.dataset.gFav===id)item.setAttribute('aria-pressed',v);
    if(!overlay?.open&&(state.tab==='fav'||state.access==='fav'||state.tab==='personal')&&route()==='gallery')update(b,true);
  }
  // Long press enters additive selection; a following compatibility click must not undo it.
  let heroPress=null,heroSuppress=null;
  const heroButton=e=>e.target instanceof Element?e.target.closest('.ob-heroes button[data-g-action=hero]'):null;
  const clearHeroPress=()=>{if(heroPress)clearTimeout(heroPress.timer);heroPress=null;};
  document.addEventListener('pointerdown',e=>{
    const b=heroButton(e);if(!b||!active()||!e.isPrimary||e.button!==0)return;
    clearHeroPress();heroSuppress=null;
    if(e.shiftKey||e.ctrlKey||e.metaKey)return;
    const p={id:e.pointerId,x:e.clientX,y:e.clientY,b,timer:0};heroPress=p;
    p.timer=setTimeout(()=>{
      if(heroPress!==p||!b.isConnected||!active()||route()!=='gallery')return;
      heroSuppress=b;switchHero(b.dataset.id,true);
    },450);
  },true);
  document.addEventListener('pointermove',e=>{const p=heroPress;if(p&&p.id===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>10)clearHeroPress();},{capture:true,passive:true});
  for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{if(heroPress?.id===e.pointerId)clearHeroPress();},true);
  document.addEventListener('scroll',clearHeroPress,{capture:true,passive:true});
  addEventListener('blur',clearHeroPress);
  for(const name of ['contextmenu','dragstart'])document.addEventListener(name,e=>{if(active()&&heroButton(e))e.preventDefault();},true);
  document.addEventListener('click',e=>{
    const b=heroButton(e);if(b&&b===heroSuppress){heroSuppress=null;if(e.detail!==0||e.pointerType){e.preventDefault();e.stopImmediatePropagation();}}
  },true);
  document.addEventListener('keydown',e=>{
    const b=heroButton(e);if(!active()||!b||!e.shiftKey||!['Enter',' '].includes(e.key))return;
    e.preventDefault();if(!e.repeat)switchHero(b.dataset.id,true);
  },true);
  document.addEventListener('click',async e=>{
    const b=e.target.closest('.fm3-gallery [data-g-action], .fm3-dialog [data-g-action]');
    if(!b||(!active()&&!(overlay?.open&&overlay.contains(b)&&['dismiss','fullscreen'].includes(b.dataset.gAction))))return;
    const {gAction:k,id}=b.dataset;
    if(k==='global-search')return go('search');
    if(k==='global-bell')return go('info-notifications');
    if(k==='global-bag')return go('cart');
    if(k==='save-art')return window.foxieSavedAccount?.toggle('art',id,b);
    if(k==='mode'&&modes.some(m=>m[0]===id)){state.view=id;try{localStorage.setItem('foxie-gallery-columns',id)}catch{}update(b,true);}
    else if(k==='tab'&&tabs.some(t=>t[0]===id))switchTab(id,b);
    else if(k==='bundle'){go('product-'+id);}
    else if(k==='reset-settings'){const f=b.closest('form');for(const name of ['type','access','collection','tag'])f.elements[name].value='';f.elements.order.value='new';}
    else if(k==='all-heroes'){if(state.hero.length){setSingleHero('');update(b,true);}}
    else if(k==='hero'){switchHero(id,e.shiftKey||e.ctrlKey||e.metaKey);}
    else if(k==='collection'){state[k]=state[k]===id?'':id;update(b);}
    else if(k==='filters')toggleSettings();
    else if(k==='reset')reset();else if(k==='reset-sheet')close(reset);
    else if(k==='more')append();else if(k==='view')route()==='gallery'?browse(id,galleryBrowse(),b):view(id,[id],b);
    else if(k==='fav')await favorite(id,b);
    else if(k==='dismiss')close();else if(k==='next'||k==='prev')step(k==='next'?1:-1);
    else if(k==='jump'&&session?.browse&&record(id)){closePackStrip();session.id=id;session.zoom=1;draw();overlay.querySelector('[aria-current=true]')?.focus({preventScroll:true});const jumped=record(id);if(studioLock(jumped)&&!artOpen(jumped))openSheet({title:jumped.title,hero:jumped.hero,src:teaserSrc(jumped),tier:studioLockTier(jumped)});}
    else if(k==='jump'&&session?.queue.includes(id)&&record(id)){session.id=id;session.zoom=1;draw();overlay.querySelector('[aria-current=true]')?.focus({preventScroll:true});}

     else if(k==='fullscreen'){
      const screen=overlay?.querySelector('.fm3-view-screen');
      try{if(screen&&document.fullscreenElement===screen)await document.exitFullscreen();else if(screen?.requestFullscreen)await screen.requestFullscreen({navigationUI:'hide'});else toast('Полноэкранный режим недоступен.');}catch{toast('Полноэкранный режим недоступен.');}
    }
    else if(k==='studio-locked'&&session?.id===id){
      const art=record(id),studioId=studioLockId(art),tier=studioLockTier(art);
      if(!studioId||b.disabled)return;
      b.disabled=true;
      const link=window.foxieClubTierLink;
      const allowed=tier?await link?.mayOpenArt?.(studioId,tier):null;
      if(!b.isConnected||!overlay?.open||session?.id!==id)return;
      if(tier&&allowed===false)close(()=>{if(link?.open)link.open(tier);else go('club');});
      else close(()=>go('studio-art-'+studioId));
    }
    else if(k==='locked'){
      if(id==='paid'&&window.fm5Commerce?.active())window.fm5Commerce.checkout([session.id],b,recheck);
      else if(id==='paid'&&typeof foxShopOpenCheckout==='function'&&foxDesktop()){const artId=session.id;close(()=>foxShopOpenCheckout([artId]));}
      else close(()=>go(id==='club'?'club':'shop'));
    }
    else if(k==='share'&&record(id)){
      const url=new URL(location.href);url.hash=record(id).studioPublicArt?'studio-art-'+record(id).studioArtId:'art-'+id;
      try{await navigator.clipboard.writeText(url.href);b.textContent='Ссылка скопирована';}
      catch{const input=document.createElement('input');input.value=url.href;input.readOnly=true;b.after(input);input.select();}
    }
  });
  document.addEventListener('submit',e=>{
    if(!active())return;
    const f=e.target;
    if(f.matches('[data-g-search]')){e.preventDefault();state.q=f.elements.query.value.trim();update();}
    else if(f.matches('[data-g-filters]')){
      e.preventDefault();const fields=new FormData(f);
      for(const k of ['access','type','order','collection','tag'])state[k]=String(fields.get(k)||'');
      if(f.closest('.ob-settings')){state.settings=false;update();app.querySelector('[data-g-action=filters]')?.focus({preventScroll:true});}else close(()=>update());
    }
  });
  document.addEventListener('change',e=>{if(active()&&e.target.matches('[data-g-auto]')){state.auto=e.target.checked;adoptFast();}});
  new MutationObserver(()=>{if(heroMotion&&!heroMotion.feed.isConnected)cancelHeroMotion();if(!active())return;cancelAnimationFrame(raf);raf=requestAnimationFrame(adoptFast);}).observe(app,{childList:true});
  document.addEventListener('error',e=>{
    const el=e.target;
    if(el?.matches?.('img.fm3-studio-teaser,.fm3-studio-teaser-view .fm3-stage>img,.fm3-film img')){
      if(el.classList.contains('fm3-studio-teaser')||el.getAttribute('src')?.startsWith('https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/')&&el.getAttribute('src').endsWith('/teaser'))el.hidden=true;
    }
  },true);
  const oldShow=showArt,oldGo=openHeroGallery;
  showArt=function(id){if((active()||route()==='feed'||route().startsWith('post-'))&&record(id)){view(id);return;}if(!active())return oldShow(id);};
  openHeroGallery=function(hero){
    
    setSingleHero(String(hero));shown=bat;
    if(route()==='gallery')update();else go('gallery');
  };
  matchMedia('(max-width:940px)').addEventListener('change',()=>{
    if(!active()&&overlay?.open)close();
    if(route()==='gallery'||route().startsWith('art-'))render(false);
  });
  function paintClubSamples(){
    const box=document.querySelector('.fc26 [data-exclusive-list]');
    if(!box)return;
    const latest=filteredGallery({tab:'exclusive',order:'new',q:'',hero:[]}).slice(0,box.matches('.nc-samples')?8:3);
    const markup=latest.map(a=>{
      let src='';
      if(isPack(a)){
        const template=document.createElement('template');
        template.innerHTML=window.foxieGalleryPacks?.galleryTile(a)||'';
        src=template.content.querySelector('img')?.getAttribute('src')||'';
      }else src=bundle(a)?safeimg(foxShopPoster(a)):poster(a);
      return '<button type="button" data-exclusive-link>'+(src?'<img loading="lazy" src="'+esc(src)+'" alt="">':'')+'<span>Эксклюзив</span><b>'+esc(a.title||'Без названия')+'</b></button>';
    }).join('');
    const status=window.foxieGalleryStudio?.status?.();
    const empty=status==='ready'?'Публикаций пока нет':status==='error'?'Не удалось загрузить работы':'Загружаем работы…';
    const html=markup||'<p role="status">'+empty+'</p>';
    if(box._preview!==html){box._preview=html;box.innerHTML=html;}
  }
  function loadClubSamples(){
    if(!document.querySelector('.fc26 [data-exclusive-list]'))return;
    paintClubSamples();
    window.foxieGalleryStudio?.refresh?.()?.then(paintClubSamples);
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('.fc26 [data-exclusive-link]'))return;
    Object.assign(state,{tab:'exclusive',access:'',hero:[],heroMulti:false,q:'',type:'',collection:'',tag:'',order:'new',settings:false});
    shown=bat;go('gallery');
  });
  for(const name of ['foxie:studio-public-ready','pageshow'])window.addEventListener(name,loadClubSamples);
  new MutationObserver(loadClubSamples).observe(document.getElementById('app'),{childList:true});
  document.addEventListener('click',e=>{
    const path=e.composedPath?.()||[];
    const b=path.find(n=>n instanceof Element&&n.matches?.('[data-browse-pack],[data-pack-frame],[data-browse-close],[data-browse-club]'));
    if(!b||!overlay?.open)return;
    if(b.dataset.browsePack){e.preventDefault();void openPackStrip(b.dataset.browsePack);return;}
    if(b.dataset.packFrame!==undefined){e.preventDefault();const i=Number(b.dataset.packFrame);void showPackFrame(i).then(()=>{const slide=session?.packView?.slides?.[i];if(slide&&(slide.gate||slide.allowed===false))openSheet({title:session.packView.frame?.title,src:session.packView.frame?.src,tier:slide.tier||(slide.tiers||[])[0]});});return;}
    if('browseClose' in b.dataset){e.preventDefault();closePackStrip();return;}
    if('browseClub' in b.dataset){e.preventDefault();close(()=>{location.hash='#club';});}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-locked-open],[data-access-close],[data-access-login],[data-access-register],[data-access-donut]');
    if(!b)return;
    if(b.hasAttribute('data-locked-open')&&overlay?.open){
      e.preventDefault();
      const art=record(session?.id);
      openSheet({title:session?.packView?.frame?.title||art?.title,hero:art?.hero,src:session?.packView?.frame?.src||teaserSrc(art),tier:(session?.packView?.frame?.tiers||[])[0]||studioLockTier(art)});
      return;
    }
    if(b.hasAttribute('data-access-close')){closeSheet();return;}
    if(b.hasAttribute('data-access-login')){rememberReturn();closeSheet();window.foxieAccount?.openLogin?.(b);return;}
    if(b.hasAttribute('data-access-register')){rememberReturn();closeSheet();window.foxieAccount?.openRegistration?.(b);return;}
    if(b.dataset.accessDonut){rememberReturn();location.assign(donutUrl(Number(b.dataset.accessDonut)));}
  });
  async function syncViewerAccess(announce){
    const before=session?.access;
    await refreshAccess();
    if(window.MiaViewer?.isOpen?.()){
      window.MiaViewer.refresh?.();
      if(announce){
        const until=expiryText();
        showToast(until?'Доступ открыт до '+until:'Доступ открыт');
      }
      return;
    }
    if(!session||!overlay?.open)return;
    if(session.packView)await openPackStrip(session.packView.packId);
    else draw();
    const art=record(session.id);
    const openNow=session.packView? !session.packView.frame?.locked : artOpen(art);
    if(announce&&openNow){
      session.reveal=true;session.access=true;draw();
      const until=expiryText();
      showToast(until?'Доступ открыт до '+until:'Доступ открыт');
    }
  }
  for(const name of ['foxie:studio-session-change','foxie:club-access-changed','foxie:club-status-confirmed','foxie:feed-account-change','foxie:club-session-cleared'])window.addEventListener(name,()=>{
    if(window.foxieAccount?.isSignedIn?.()!==true)dropClearArt();
    void syncViewerAccess(true);
  });
  function restoreViewerReturn(){
    let memo=null;try{memo=JSON.parse(sessionStorage.getItem('foxie.viewer.return.v1')||'null');}catch{}
    if(!memo||!memo.id||Date.now()-memo.at>45*60000||overlay?.open)return;
    const art=record(memo.id);
    if(!art){
      void window.foxieGalleryStudio?.refresh?.(true);
      if(!restoreViewerReturn.tries)restoreViewerReturn.tries=0;
      if(restoreViewerReturn.tries++<20)setTimeout(restoreViewerReturn,400);
      return;
    }
    try{sessionStorage.removeItem('foxie.viewer.return.v1');}catch{}
    const items=memo.hash==='#feed'||String(memo.hash||'').startsWith('#post-')?window.foxieGalleryStudio?.feedBrowse?.():galleryBrowse();
    if(!browse(memo.id,items||[{kind:'art',id:memo.id}],null))return;
    if(memo.packId)void openPackStrip(memo.packId).then(()=>showPackFrame(memo.frame||0));
    void syncViewerAccess(memo.locked===true);
  }
  window.addEventListener('pageshow',()=>setTimeout(restoreViewerReturn,400));
  setTimeout(restoreViewerReturn,800);
  window.fm2Gallery={active,browse,clubPreviews(level){
    return filteredGallery({tab:'exclusive',order:'new',q:'',hero:[]})
      .filter(a=>a.access==='club'&&[1,2,3].includes(a.clubTier)&&a.clubTier<=level&&!isPack(a)&&!bundle(a))
      .sort((a,b)=>b.clubTier-a.clubTier).slice(0,9)
      .map(a=>({title:String(a.title||'').replace(/[\u3164\u200B\u2800]/g,'').trim(),hero:(a.heroes||[]).join(' · '),src:poster(a),tier:a.clubTier})).filter(a=>a.src);
  },render:gallery,detail,view,openCollection,openVideo,paintCollection,closeCollection(next){if(!session?.collection)return false;close(next);return true;},openClubWorks(){
    Object.assign(state,{tab:'exclusive',access:'club',hero:[],heroMulti:false,q:'',type:'',collection:'',tag:'',order:'new',settings:false});
    shown=bat;if(route()==='gallery'){render(false);scrollTo({top:0,behavior:'instant'});}else go('gallery');
  },refreshStudio(){
    paintClubSamples();
    if(route()!=='gallery')return;
    if(session?.galleryQueue&&overlay?.open){
      const ids=result().filter(a=>!bundle(a)&&!isPack(a)).map(a=>a.id);
      if(!ids.includes(session.id))ids.unshift(session.id);
      if(ids.length!==session.queue.length||ids.some((id,i)=>id!==session.queue[i])){session.queue=ids;draw();}
      rows=result();syncSummary();
      return;
    }
    update(null,true);
  },openHero(name){setSingleHero(name);Object.assign(state,{access:'',type:'',collection:'',tag:'',q:''});shown=bat;if(route()==='gallery')render(false);else go('gallery');return true;}};
})();


;
