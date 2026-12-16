/* Server chapters only. The existing FOXIE reader for older chapters is untouched. */
(()=>{
 'use strict';
 const model=window.foxieMangaPublication,account=()=>window.foxieAccount;
 const active=()=>window.foxieMangaFeatures?.reader===true&&typeof account()?.mangaRequest==='function'&&!!model;
 const goodId=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
 const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text)a.textContent=text;if(cls)a.className=cls;return a;};
 const call=(op,input,signal)=>account().mangaRequest(op,input,signal);
 let view=null,state=null,flight=null,blobUrl='',swipe=null,announced=false,clubReturn=null;
 const canReturn=hash=>['#manga','#feed','#home'].includes(hash)||/^#hero-(MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI)$/.test(hash);
 const sameSeries=(a,b)=>a.seriesId&&a.seriesId===b.seriesId;
 const order=(a,b)=>a.volume-b.volume||a.number-b.number;
 const following=(items,ch)=>items.filter(c=>c.chapterId!==ch.chapterId&&sameSeries(c,ch)&&order(c,ch)>0).sort(order)[0]||null;
 function restoreFocus(trigger,from,id){
  const visible=e=>e?.isConnected&&!e.disabled&&e.getClientRects().length>0;
  if(visible(trigger)){trigger.focus({preventScroll:true});return;}
  if(!canReturn(from)||location.hash!==from)return;
  // Routes are re-rendered after Club; the original button can be detached.
  const key=trigger?.dataset?.fmcFocus;
  const matching=from==='#manga'&&key
   ?[...document.querySelectorAll('[data-fmc-focus]')].find(e=>e.dataset.fmcFocus===key&&visible(e))
   :null;
  let chapter=null;
  if(from==='#home'){
   const homeId=trigger?.closest?.('[data-foxie-home-feed-id]')?.dataset.foxieHomeFeedId;
   if(goodId(homeId)){
    const card=[...document.querySelectorAll('[data-foxie-home-feed-id]')].find(e=>e.dataset.foxieHomeFeedId===homeId&&visible(e));
    if(card?.matches('button'))chapter=card;
    else if(card){
     const cover=card.querySelector('button[aria-label]');
     const title=card.querySelector('h3 button');
     const preferred=trigger?.hasAttribute('aria-label')?cover:title;
     chapter=[preferred,cover,title].find(visible);
    }
   }
  }else if(goodId(id)){
   const selector=from==='#feed'?'#lf2 [data-manga-chapter] [data-foxie-open-feed-chapter]':'[data-manga-chapter] [data-fmc-focus]';
   const candidates=[...document.querySelectorAll(selector)].filter(e=>e.closest('[data-manga-chapter]')?.dataset.mangaChapter===id&&visible(e));
   chapter=from==='#feed'?(candidates.find(e=>e.hasAttribute('aria-label')===trigger?.hasAttribute?.('aria-label'))||candidates[0]):candidates[0];
  }
  const link=[...document.querySelectorAll('a[href="'+from+'"]')].find(visible);
  (matching||chapter||link)?.focus({preventScroll:true});
 }
 function button(label,fn){
  const b=el('button',label,'fox-manga-r-btn');b.type='button';b.addEventListener('click',fn);return b;
 }
 function make(){
  const root=el('dialog',null,'fox-manga-server-reader');root.setAttribute('aria-labelledby','fox-manga-r-title');
  const top=el('header'),title=el('h2','Манга FOXIE');title.id='fox-manga-r-title';
  const close=button('Закрыть',()=>drop());top.append(title,close);
  const scene=el('div',null,'fox-manga-r-stage');
  const img=el('img');img.hidden=true;img.alt='Страница манги';
  const status=el('p');status.setAttribute('role','status');status.tabIndex=-1;
  const actions=el('div',null,'fox-manga-r-actions');
  const end=el('section',null,'fox-manga-r-end');end.hidden=true;
  const endTitle=el('h3');endTitle.tabIndex=-1;
  const endText=el('p'), endActions=el('div',null,'fox-manga-r-end-actions');
  end.append(endTitle,endText,endActions);scene.append(img,status,actions,end);
  const foot=el('footer'),prev=button('← Назад',()=>move(-1)),next=button('Дальше →',()=>move(1)),counter=el('span');
  foot.append(prev,counter,next);root.append(top,scene,foot);
  root.addEventListener('cancel',e=>{e.preventDefault();drop();});
  root.addEventListener('close',()=>{if(!root.open&&state)drop();});
  root.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
  });
  scene.addEventListener('pointerdown',e=>{swipe=e.pointerType==='touch'?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
  scene.addEventListener('pointercancel',()=>{swipe=null;});
  scene.addEventListener('pointerup',e=>{
   const start=swipe;swipe=null;
   if(!start||start.id!==e.pointerId)return;const x=e.clientX-start.x,y=e.clientY-start.y;
   if(Math.abs(x)>45&&Math.abs(x)>1.5*Math.abs(y))move(x<0?1:-1);
  });
  document.body.append(root);return {root,title,close,img,status,actions,prev,next,counter,end,endTitle,endText,endActions};
 }
 function clearImage(){
  if(view){view.img.hidden=true;view.img.removeAttribute('src');}
  if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl='';}
 }
 function stop(){flight?.abort();flight=null;clearImage();}
 function drop(restore=true){
  const previous=state;state=null;swipe=null;stop();
  if(view?.root.open)view.root.close();
  if(restore&&previous)restoreFocus(previous.trigger,previous.from,previous.id);
 }
 function controls(){
  const count=state?.chapter?.pageCount||0;
  view.counter.textContent=count?'Страница '+state.position+' из '+count:'';
  view.prev.disabled=!count||(!state.ended&&state.position<=1);
  view.next.textContent=count&&state.position===count&&!state.lockedAt?'Завершить':'Дальше →';
  view.next.disabled=!count||!!state?.ended||(state.lockedAt?state.position>=state.lockedAt:state.position===count&&state.shown!==count);
 }
 function clearEnd(){
  view.end.hidden=true;view.endActions.replaceChildren();
 }
 function endPanel(title,text,kind,...children){
  message('');
  view.end.dataset.kind=kind;view.endTitle.textContent=title;view.endText.textContent=text;
  view.endActions.replaceChildren(...children);view.end.hidden=false;
  view.endTitle.focus({preventScroll:true});
 }
 function backFromEnd(){drop();}
 async function finishChapter(current){
  if(current.ended||current.shown!==current.chapter.pageCount)return;
  current.ended=true;stop();controls();
  const back=button('Вернуться к истории',backFromEnd);back.classList.add('fox-manga-r-back');
  endPanel('Эта глава прочитана!','Что ждёт наших героинь дальше?','complete',back);
  if(!current.chapter.seriesId){view.endText.textContent='Ты дочитал главу до конца.';return;}
  const token=new AbortController();flight=token;
  try{
   let next=null;
   const known=window.foxieMangaCatalog?.snapshot?.();
   if(known?.complete)next=following(known.rows,current.chapter);
   else{
    let cursor=null;const raw=[],seen=new Set();let done=false;
    for(let i=0;i<12;i++){
     const reply=await call('list',{cursor},token.signal);
     if(token.signal.aborted||state!==current||!current.ended)return;
     if(!Array.isArray(reply?.items))throw Error('Manga catalog');
     raw.push(...reply.items);
     const key=reply.nextCursor;
     if(!key){done=true;break;}
     if(typeof key!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(key)||seen.has(key))throw Error('Manga cursor');
     seen.add(key);cursor=key;
    }
    if(!done)throw Error('Manga catalog incomplete');
    next=following(model.chapters(raw),current.chapter);
   }
   if(token.signal.aborted||state!==current||!current.ended)return;
   if(!next){view.endText.textContent='Ты дочитал до последней опубликованной главы.';return;}
   const lead=el('article',null,'fox-manga-r-next');
   const cover=model.coverUrl(next);
   if(cover){const img=el('img');img.src=cover;img.alt='';img.onerror=()=>img.remove();lead.append(img);}
   const copy=el('div');const label=next.tier&&next.freePages===0?'Открыть главу':'Читать дальше';
   copy.append(el('small','СЛЕДУЮЩАЯ ГЛАВА'),el('strong',next.title),button(label,()=>{
    if(state===current&&current.ended)openReader(next.chapterId,{trigger:current.trigger},null);
   }));
   lead.append(copy);view.endActions.prepend(lead);
  }catch{if(state===current&&current.ended&&!token.signal.aborted)view.endText.textContent='Эта глава закончилась. Каталог продолжения сейчас недоступен.';}
  finally{if(flight===token)flight=null;}
 }
 function message(text,...actions){
  view.status.hidden=!text;view.status.textContent=text;
  view.actions.replaceChildren(...actions);
 }
 function progressAllowed(){return account()?.mangaProgressAvailable?.()===true&&typeof account()?.mangaProgress==='function';}
 function within(n,limit){return Number.isSafeInteger(n)&&n>=1&&n<=limit?n:0;}
 function pageError(error,current){
  const retry=button('Повторить',()=>void page());
  if(error?.code==='MANGA_PAGE_LOCKED'&&current.resumeFallback&&current.position>current.chapter.freePages){
   const fallback=current.resumeFallback;current.resumeFallback=0;current.position=fallback;void page();return;
  }
  if(error?.code==='MANGA_PAGE_LOCKED'){
   const {chapter,position}=current;
   const firstLocked=chapter.tier&&chapter.freePages<chapter.pageCount
    ?Math.min(chapter.freePages+1,position):position;
   current.lockedAt=firstLocked;current.position=firstLocked;controls();
   const label=chapter.tier?'Со страницы '+firstLocked+' нужен FOXIE CLUB · '+chapter.tier+'.':'Для этой страницы нужен доступ к главе.';
   const club=button(chapter.tier?'Открыть '+chapter.tier:'Открыть FOXIE CLUB',()=>{
    const level=current.chapter.minimumTier,from=location.hash;
    clubReturn=canReturn(from)?{from,id:current.id,release:current.chapter.release,
     position:current.position,trigger:current.trigger,until:Date.now()+10*60*1000,visitedClub:false}:null;
    drop(false);
    if(window.foxieClubTierLink?.open&&level)window.foxieClubTierLink.open(level);else location.hash='#club';
   });
   const login=button('Войти',()=>{const t=current.trigger;drop(false);account()?.openLogin?.(t);});
   if(firstLocked>1&&chapter.tier&&current.shown===firstLocked-1)
    endPanel('История только начинается','Ты прочитал бесплатный фрагмент. '+label,'fragment',...(account()?.isSignedIn?.()?[club,retry]:[club,login]));
   else message(label,...(account()?.isSignedIn?.()?[club,retry]:[login,club]));
   if(!view.root.contains(document.activeElement)||document.activeElement?.disabled)view.status.focus({preventScroll:true});
   return;
  }
  if(error?.code==='MANGA_RELEASE_CHANGED'){
   message('Глава обновилась. Можно открыть новую версию.',button('Обновить главу',()=>void loadChapter()));return;
  }
  if(error?.code==='SESSION_RESTORING'){message('Вход ещё восстанавливается. Попробуй снова через секунду.',retry);return;}
  if(error?.code==='SESSION_REQUIRED'){message('Сессия закончилась. Войди снова.',button('Войти',()=>{const t=current.trigger;drop(false);account()?.openLogin?.(t);}));return;}
  if(error?.code==='SESSION_CHANGED'){drop();return;}
  message('Страница не загрузилась.',retry);
 }
 async function page(){
  const current=state;if(!current?.chapter||!active()||document.hidden)return;
  clearEnd();stop();const token=new AbortController();flight=token;controls();message('Загружаем страницу…');
  const requested=current.position;
  try{
   const blob=await call('page',{chapterId:current.id,release:current.chapter.release,position:requested},token.signal);
   if(token.signal.aborted||state!==current||document.hidden||!active())return;
   if(!(blob instanceof Blob)||!blob.size||!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('Missing media');
   const url=URL.createObjectURL(blob);blobUrl=url;view.img.alt=current.chapter.title+' · страница '+requested;view.img.src=url;
   await view.img.decode();
   if(token.signal.aborted||state!==current||document.hidden||blobUrl!==url||!active())return;
   if(current.lockedAt&&requested>=current.lockedAt){current.lockedAt=0;controls();}
   view.img.hidden=false;current.shown=requested;controls();message('');current.resumeFallback=0;
   if(current.progressAllowed&&progressAllowed())void account().mangaProgress(current.id,current.chapter.release,requested,token.signal).catch(()=>{});
  }catch(error){if(!token.signal.aborted&&state===current&&active()){clearImage();pageError(error,current);}}
  finally{if(flight===token)flight=null;}
 }
 async function loadChapter(){
  const current=state;if(!current||!active())return;
  clearEnd();stop();current.chapter=null;current.lockedAt=0;current.progressAllowed=false;controls();view.title.textContent='Манга FOXIE';message('Открываем главу…');
  const token=new AbortController();flight=token;
  try{
   const raw=await call('detail',{chapterId:current.id},token.signal);
   if(token.signal.aborted||state!==current||!active())return;
   const ch=model.chapter(raw);
   if(!ch||ch.chapterId!==current.id||ch.pageCount>200)throw Error('Invalid chapter');
   const resume=current.resume;current.resume=null;current.resumeFallback=0;
   let position=resume?.release===ch.release?within(resume.position,ch.pageCount):0;
   if(!position&&!resume&&progressAllowed()){
    const progress=await account().mangaProgress(current.id,ch.release,null,token.signal).catch(()=>null);
    if(token.signal.aborted||state!==current||!active())return;
    current.progressAllowed=progress!==null;
    const fragment=within(progress?.fragment,ch.freePages);
    const full=within(progress?.full,ch.pageCount);
    position=Math.max(fragment,full);
    if(ch.tier&&ch.freePages>0&&position>ch.freePages)current.resumeFallback=fragment||1;
   }
   current.chapter=ch;
   current.position=position||1;
   view.title.textContent=ch.series+' · Глава '+ch.number+': '+ch.title;
   controls();await page();
  }catch(error){if(!token.signal.aborted&&state===current&&active()){
   const missing=error?.status===404;
   message(missing?'Глава больше недоступна.':'Главу не удалось загрузить.',...(missing?[]:[button('Повторить',()=>void loadChapter())]));
  }}finally{if(flight===token)flight=null;}
 }
 function move(delta){
  if(!state?.chapter||!active())return;
  if(state.ended){
   if(delta<0){state.ended=false;void page();}
   return;
  }
  if(delta>0&&state.position===state.chapter.pageCount&&!state.lockedAt&&state.shown===state.chapter.pageCount){
   void finishChapter(state);return;
  }
  const target=state.position+delta;
  if(target<1||target>Math.min(state.chapter.pageCount,state.lockedAt||state.chapter.pageCount))return;
  state.resumeFallback=0;state.position=target;void page();
 }
 function open(id,options={}){
  return openReader(id,options,null);
 }
 function openReader(id,options,resume){
  if(!active()||!goodId(id))return false;
  if(!view)view=make();
  clubReturn=null;stop();state={id,trigger:options.trigger||document.activeElement,chapter:null,position:1,lockedAt:0,shown:0,ended:false,resume,from:location.hash};
  if(!view.root.open)view.root.showModal();
  view.close.focus();void loadChapter();return true;
 }
 function sync(){
  if(!active()){clubReturn=null;if(state)drop();announced=false;return;}
  if(!announced){announced=true;dispatchEvent(new Event('foxie:manga-public-ready'));}
 }
 window.foxieMangaPublic=Object.freeze({
  active,open,
  list(cursor=null){if(!active())return Promise.reject(Error('Манга недоступна'));return call('list',{cursor});}
 });
 addEventListener('hashchange',()=>{
  if(state)drop(false);
  const target=clubReturn;
  if(!target)return;
  if(!active()||Date.now()>target.until){clubReturn=null;return;}
  if(location.hash==='#club'){target.visitedClub=true;return;}
  clubReturn=null;
  if(target.visitedClub&&location.hash===target.from){
   // Reopen against current server state; carry no image or access decision from before Club.
   openReader(target.id,{trigger:target.trigger},target);
  }
 });
 for(const type of ['foxie:club-session-cleared','foxie:feed-account-change','pagehide'])
  addEventListener(type,()=>{
   // A pending Club return contains only navigation, never a protected image or grant.
   if(type==='pagehide'||location.hash!=='#club'||!clubReturn?.visitedClub)clubReturn=null;
   if(state)drop(type!=='pagehide');
  });
 addEventListener('foxie:manga-features',sync);
 document.addEventListener('visibilitychange',()=>{
  if(!state||state.ended)return;
  if(document.hidden){stop();message('');}
  else if(state.chapter)void page();else void loadChapter();
 });
 sync();
})();
