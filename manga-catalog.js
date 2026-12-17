/* Server-backed editions inside the existing native Manga catalog. */
(()=>{
 'use strict';
 const app=document.getElementById('app'), model=window.foxieMangaPublication;
 if(!app||!model)return;
 const api=()=>window.foxieMangaPublic;
 const here=()=>location.hash==='#manga';
 const ready=()=>api()?.active?.()===true&&typeof api()?.list==='function'&&typeof api()?.open==='function';
 const marker='data-foxie-manga-server';
 const element=(tag,label,cls)=>{const e=document.createElement(tag);if(label)e.textContent=label;if(cls)e.className=cls;return e;};
 let raw=[],rows=[],cursor=null,error=false,busy=false,loaded=false,changed=0,painted='',raf=0,epoch=0,selected=null;
 let pendingFocus=null,refreshPending=false,freshUntil=0;
 const visited=new Set(),openVolumes=new Set();
 function findSlot(){return app.querySelector('#fm4-catalog > #at-results');}
 function button(caption,fn,key,cls='fmc-btn'){
  const b=element('button',caption,cls);b.type='button';b.dataset.fmcFocus=key;
  b.addEventListener('click',fn);return b;
 }
 function cover(chapter){
  const frame=element('div',null,'fmc-cover');const src=model.coverUrl(chapter);
  frame.append(element('span','FOXIE MANGA'));
  if(src){const img=element('img');img.alt='';img.loading='lazy';img.decoding='async';
   img.addEventListener('error',()=>img.remove(),{once:true});img.src=src;frame.append(img);}
  return frame;
 }
 function chapterRow(c){
  const row=element('li',null,'fmc-chapter');row.dataset.mangaChapter=c.chapterId;
  const meta=element('div',null,'fmc-chapter-info');
  meta.append(element('small','Глава '+c.number),element('h5',c.title),
   element('small',c.tier?'FOXIE CLUB · '+c.tier:'Бесплатно'),
   element('p',c.pageCount+' стр.'+(c.tier&&c.freePages?' · Есть бесплатный фрагмент':'')));
  const status=readerStatus();
  meta.append(readerButton(c,c.action+' →',status,'chapter:'+c.chapterId),status);row.append(cover(c),meta);return row;
 }
 function readerStatus(){
  const status=element('p',null,'fmc-status');status.setAttribute('role','status');return status;
 }
 function readerButton(c,label,status,key){
  const read=button(label,()=>{
   if(read.disabled)return;
   status.textContent='';read.disabled=true;read.setAttribute('aria-busy','true');
   Promise.resolve().then(()=>api().open(c.chapterId,{release:c.release,trigger:read}))
    .then(opened=>{if(opened===false)status.textContent='Глава сейчас недоступна.';})
    .catch(()=>{status.textContent='Не удалось открыть главу. Попробуйте ещё раз.';})
    .finally(()=>{read.disabled=false;read.removeAttribute('aria-busy');});
  },key,'fmc-btn fmc-cta');
  return read;
 }
 function editionCard(g){
  const card=element('article',null,'at-edition fmc-edition');card.dataset.mangaSeries=g.id;
  const open=button(null,()=>{selected=g.id;pendingFocus='back';queue();},'series:'+g.id,'fmc-open');
  open.append(cover(g.cover),element('span',g.title,'fmc-title'),element('span','Манга · Глав: '+g.count,'fmc-meta'),
   element('span','Открыть историю','fmc-cta fmc-card-label'));
  card.append(open);return card;
 }
 function lastRelease(){
  const c=rows.find(row=>row.seriesId&&row.volumeId);if(!c)return null;
  const section=element('section',null,'at-feature fmc-latest');
  section.append(element('small','FOXIE MANGA'),element('h2','Последний выпуск'));
  const layout=element('div',null,'at-feature-grid'),copy=element('div');
  const status=readerStatus();
  const caption=c.tier?(c.freePages?'Читать фрагмент →':'Открыть главу →'):'Читать главу →';
  copy.append(element('h3',c.series),element('p','Том '+c.volume+' · Глава '+c.number+' · '+c.title),
   readerButton(c,caption,status,'latest'),status);
  layout.append(cover(c),copy);section.append(layout);return section;
 }
 function editionDetail(g){
  const detail=element('div',null,'fmc-detail');detail.dataset.mangaSeriesDetail=g.id;
  const back=button('← В каталог',()=>{selected=null;pendingFocus='series:'+g.id;queue();},'back','fmc-btn at-text');
  const heading=element('h3',g.title);
  const intro=element('div',null,'at-feature fmc-series-intro');
  const layout=element('div',null,'at-feature-grid');
  const copy=element('div');
  copy.append(element('small','ИСТОРИИ FOXIE'),heading,element('p','Манга · Томов: '+g.volumes.length+' · Глав: '+g.count));
  layout.append(cover(g.cover),copy);intro.append(layout);detail.append(back,intro);
  for(const v of g.volumes){
   const section=element('details',null,'fmc-volume');section.dataset.mangaVolume=v.id;
   section.open=openVolumes.has(v.id);
   const header=element('summary',null,'fmc-volume-toggle');
   const label='Том '+v.number;
   const heading=v.title.toLocaleLowerCase('ru')===label.toLocaleLowerCase('ru')?label:label+' · '+v.title;
   const h=element('h4',heading);h.id='fmc-volume-'+v.id;section.setAttribute('aria-labelledby',h.id);
   header.append(h,element('span','Глав: '+v.chapters.length,'fmc-volume-count'));
   section.addEventListener('toggle',()=>{if(section.open)openVolumes.add(v.id);else openVolumes.delete(v.id);});
   const list=element('ol');list.append(...v.chapters.map(chapterRow));section.append(header,list);detail.append(section);
  }
  return detail;
 }
 function viewFilters(){
  return {query:app.querySelector('#at-query')?.value||'',kind:app.querySelector('[data-r-act="at-kind"][aria-pressed="true"]')?.dataset.id||'Все',
   access:app.querySelector('[data-r-select="at-tab"]')?.value||'Все тайтлы',sort:app.querySelector('[data-r-select="sort"]')?.value||'По каталогу'};
 }
 function paint(){
  if(!here()||!ready())return;
  const legacy=findSlot();if(!legacy)return;
  const filter=viewFilters();
  let panel=legacy.parentElement.querySelector('['+marker+']');
  if(!panel){panel=element('div',null,'fmc-catalog');panel.setAttribute(marker,'');legacy.before(panel);painted='';}
  const listMode=legacy.classList.contains('at-list');
  // The list/grid preference applies to edition cards, not the opened volume.
  // Ignore the preference in an open edition; the native renderer may create a new panel.
  const fingerprint=JSON.stringify([changed,selected,filter,selected===null&&listMode]);
  if(painted===fingerprint)return;
  const focused=panel.contains(document.activeElement)?document.activeElement?.dataset.fmcFocus:null;
  const results=model.editions(rows,filter), edition=results.find(g=>g.id===selected);
  panel.replaceChildren();
  panel.toggleAttribute('data-fmc-detail',!!edition);
  const layoutControl=legacy.parentElement.querySelector('header [data-r-act="layout"]');
  if(layoutControl)layoutControl.hidden=!!edition;
  panel.toggleAttribute('data-fmc-results',true);
  const oldLatest=legacy.parentElement.previousElementSibling;
  if(oldLatest?.classList.contains('fmc-latest'))oldLatest.remove();
  // The editorial card is not a search result; avoid advertising an item that the user filtered out.
  const unfiltered=!filter.query.trim()&&filter.kind==='Все'&&filter.access==='Все тайтлы'&&filter.sort==='По каталогу';
  const latest=unfiltered&&!edition&&lastRelease();if(latest)legacy.parentElement.before(latest);
  if(edition)panel.append(editionDetail(edition));
  else if(results.length){
   const grid=element('div',null,'at-editions fmc-grid'+(listMode?' at-list':''));
   grid.append(...results.map(editionCard));panel.append(grid);
  }
  const eligible=['Все','Манга','Серии'].includes(filter.kind)&&['Все тайтлы','Бесплатные','Платные'].includes(filter.access);
  if(eligible){
   const needsMore=!edition&&!results.length&&!!cursor;
   const note=error?'Не удалось загрузить каталог.':busy?'Загружаем издания…':
    needsMore?'В загруженной части каталога совпадений пока нет. Можно проверить следующие издания.':'';
   if(note){const status=element('p',note,'fmc-status');status.setAttribute('role','status');panel.append(status);}
   if(error||cursor||busy){
    const more=button(error?'Повторить загрузку':busy?'Загрузка…':(edition?'Загрузить ещё главы':needsMore?'Проверить следующие издания':'Показать ещё издания'),()=>{pendingFocus='more';void load(!loaded);},'more');
    more.disabled=busy;panel.append(more);
   }
  }
  if(!panel.childElementCount){
   const empty=unfiltered&&!raw.length?'Опубликованных глав пока нет.':'Произведения не найдены. Попробуйте изменить фильтры.';
   const note=element('p',loaded?empty:'Каталог загружается…','fmc-status');
   note.setAttribute('role','status');panel.append(note);
  }
  panel.hidden=false;
  const focusKey=pendingFocus||focused,pendingNavigation=!!pendingFocus&&pendingFocus!=='more';pendingFocus=null;
  if(focusKey){
   const next=[...panel.querySelectorAll('[data-fmc-focus]')].find(e=>e.dataset.fmcFocus===focusKey);
   if(next&&!next.disabled)next.focus({preventScroll:!pendingNavigation});
   else if(busy&&focusKey==='more')pendingFocus=focusKey;
   else if(focusKey==='more')panel.querySelector('[data-fmc-focus]')?.focus({preventScroll:true});
  }
  painted=fingerprint;
 }
 function queue(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint();});}
 async function load(reset=false){
  if(!here()||!ready()||busy||(!reset&&!cursor))return;
  const ticket=epoch,key=reset?null:cursor;busy=true;error=false;changed++;queue();
  try{
   const result=await api().list(key);
   if(ticket!==epoch||!here())return;
   if(!Array.isArray(result?.items))throw Error('Manga catalog');
   raw=reset?result.items:[...raw,...result.items];rows=model.chapters(raw);loaded=true;if(reset)freshUntil=Date.now()+30000;
   if(reset)visited.clear();
   if(key)visited.add(key);
   cursor=typeof result.nextCursor==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(result.nextCursor)&&!visited.has(result.nextCursor)?result.nextCursor:null;
  }catch{if(ticket===epoch)error=true;}
  finally{if(ticket===epoch){
   busy=false;changed++;queue();
   if(refreshPending){refreshPending=false;void load(true);}
  }}
 }
 function enter(){
  if(!here()){
   epoch++;busy=false;refreshPending=false;selected=null;pendingFocus=null;changed++;
   if(error||!ready()||Date.now()>=freshUntil){loaded=false;raw=[];rows=[];cursor=null;visited.clear();}
   error=false;return;
  }
  if(ready()&&(!loaded||Date.now()>=freshUntil)&&!error)void load(true);queue();
 }
 function jump(id,trigger){
  if(!ready()||typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return false;
  return api().open(id,{trigger});
 }
 window.foxieMangaCatalog=Object.freeze({active:ready,open:jump,snapshot:()=>({complete:here()&&loaded&&!error&&!cursor,rows:[...rows]})});
 addEventListener('hashchange',enter);
 addEventListener('foxie:manga-public-ready',enter);
 addEventListener('foxie:studio-public-change',()=>{
  freshUntil=0;
  if(!here()||!ready()){loaded=false;raw=[];rows=[];cursor=null;visited.clear();return;}
  // Do not lose a publication notification during loading/pagination.
  if(busy)refreshPending=true;else void load(true);
 });
 app.addEventListener('input',e=>{if(e.target.id==='at-query'){selected=null;queue();}});
 app.addEventListener('change',e=>{if(e.target.matches('[data-r-select]')){selected=null;queue();}});
 app.addEventListener('click',e=>{
  if(e.target.closest('[data-r-act="at-reset"], [data-r-act="at-kind"]')){selected=null;queue();}
  else if(e.target.closest('[data-r-act="layout"]'))queue();
 });
 new MutationObserver(queue).observe(app,{childList:true});
 enter();
})();
