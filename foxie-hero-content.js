/* Character pages share the published Gallery, Feed, Manga and Shop sources. */
(()=>{
'use strict';
const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
const id=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const routeHero=/^#hero-(MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI|H[0-9A-F]{12})$/;
const related=()=>route()==='characters'||routeHero.test(location.hash)||route()==='hero-compare';
const tier=['','Basic','Premium','VIP'];
const kinds={art:'Иллюстрация',chapter:'Манга',news:'История',shop:'Набор магазина'};
let rows=[],shop=[],linksUnavailable=false,state='loading',job,dirty=false,checked=0;
const heroIds=row=>[...new Set([...(Array.isArray(row.heroIds)?row.heroIds:[]),...(Array.isArray(row.heroineIds)?row.heroineIds:[])])];
const relatedTo=(r,h)=>r.heroes.includes(h[1]);
function model(raw){
 const t=raw.type,date=Date.parse(raw.publishedAt);
 if(!Number.isFinite(date)||date>Date.now()||typeof raw.title!=='string'||!raw.title.trim()||!id.test(raw.feedId||''))return null;
 const common={id:raw.feedId,date,title:raw.title,heroes:heroIds(raw),kind:t};
 if(t==='art'&&id.test(raw.artId||'')){
  const locked=['club','paid'].includes(raw.access),club=tier[raw.clubTier]||'';
  return {...common,heroes:[...new Set([...common.heroes,...(Object.hasOwn(FoxRoster.names,raw.author)?[raw.author]:[])])],key:'studio-'+raw.artId,href:'#studio-art-'+raw.artId,locked,club,
    cover:base+'artworks/'+raw.artId+(locked?'/teaser':'/preview'),
    label:locked?(club?'🔒 FOXIE CLUB · '+club:'🔒 Платный арт'):'Иллюстрация'};
 }
 if(t==='news'&&id.test(raw.newsId||'')){
  const author=heroes.find(h=>h[1]===raw.author);
  return {...common,targetId:raw.newsId,heroes:[...new Set([...common.heroes,...(author?[author[1]]:[])])],author:author?.[0]||'FOXIE Studio',
    href:'#feed',body:typeof raw.body==='string'?raw.body:'',cover:null,label:'История'};
 }
 if(t==='chapter'&&id.test(raw.chapterId||'')&&Number.isInteger(raw.number)){
  return {...common,key:raw.chapterId,targetId:raw.chapterId,href:'#manga-chapter-'+raw.chapterId,
    cover:id.test(raw.coverId||'')?base+'manga/chapters/'+raw.chapterId+'/cover/'+raw.coverId:null,
    club:tier[raw.minimumTier]||'',label:'Том '+raw.volume+' · Глава '+raw.number,series:typeof raw.series==='string'?raw.series:''};
 }
 return null;
}
function product(raw){
 if(!id.test(raw.id||'')||!['art','manga'].includes(raw.kind)||typeof raw.title!=='string'||!Number.isSafeInteger(raw.priceMinor)||raw.priceMinor<=0||raw.currency!=='RUB')return null;
 let cover=null;
 try{
  const path='(?:shop/sets/'+raw.id+'/cover(?:/'+id.source.slice(1,-1)+')?|artworks/'+id.source.slice(1,-1)+'/(?:preview|teaser)|manga/chapters/'+id.source.slice(1,-1)+'/cover/'+id.source.slice(1,-1)+')';
  const u=new URL(String(raw.coverUrl??''),base),b=new URL(base);
  if(u.origin===b.origin&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname.startsWith(b.pathname)&&new RegExp('^'+path+'$','i').test(u.pathname.slice(b.pathname.length)))cover=u.href;
 }catch{}
 return {id:raw.id,targetId:raw.id,kind:'shop',title:raw.title,cover,href:'#product-'+raw.id,heroes:heroIds(raw),
  label:(raw.kind==='art'?'Набор артов':'Набор манги')+' · '+new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'}).format(raw.priceMinor/100)};
}
async function pages(next){
 const seen=new Set(),all=[];
 for(let cursor=null,i=0;i<80;i++){
  const result=await next(cursor);
  if(!Array.isArray(result?.items))throw Error('catalog');
  all.push(...result.items);
  if(result.nextCursor==null)return all;
  if(typeof result.nextCursor!=='string'||!/^[A-Za-z0-9_-]{1,160}$/.test(result.nextCursor)||seen.has(result.nextCursor))throw Error('pagination');
  cursor=result.nextCursor;seen.add(cursor);
 }
 throw Error('catalog limit');
}
function redraw(){
 if(!related())return;
 // Replace only the live data slots. Do not replay the hero entrance or reset selection.
 for(const el of document.querySelectorAll('[data-hero-live]')){
  const h=heroes.find(h=>h[1]===el.dataset.heroPerson), k=el.dataset.heroLive;
  if(k.startsWith('count-')){
   el.textContent=state==='ready'?String(list(k.slice(6),h).length):'…';
   continue;
  }
  const focus=el.contains(document.activeElement)?document.activeElement.dataset.heroItem:null;
  el.innerHTML=contents(k,h);
  if(focus)[...el.querySelectorAll('[data-hero-item]')].find(x=>x.dataset.heroItem===focus)?.focus({preventScroll:true});
 }
}
const named=new Map(window.FoxRoster?Object.entries(FoxRoster.names):[['MIA','Мия'],['EMI','Эми'],['AKANE','Акане'],['RIN','Рин'],['YUNA','Юна'],['AYAME','Аяме'],['ALICE','Элис'],['SI','Сион']]);
addEventListener('foxie:roster-updated',()=>{
 named.clear();
 for(const row of FoxRoster.rows)named.set(row.id,row.name);
});
const op=(verb,payload)=>window.foxieAccount.heroLinks(verb,payload);
const ref=row=>({kind:row.kind,id:row.targetId});
const linkKey=row=>row.kind+':'+(row.targetId||row.id);
const validLink=r=>id.test(r?.id||'')&&['chapter','news','shop'].includes(r.kind)
 &&Number.isSafeInteger(r.version)&&r.version>0&&Array.isArray(r.heroIds)&&r.heroIds.length<=named.size
 &&new Set(r.heroIds).size===r.heroIds.length&&r.heroIds.every(x=>named.has(x));
async function bindings(source){
 const pick=[...new Map(source.filter(x=>x.targetId).map(x=>[linkKey(x),ref(x)])).values()];
 const pages=[];
 for(let n=0;n<pick.length;n+=100)pages.push(pick.slice(n,n+100));
 const data=(await Promise.all(pages.map(chunk=>op('read',chunk)))).flat();
 const allowed=new Set(pick.map(linkKey));
 if(data.some(r=>!validLink(r)||!allowed.has(linkKey(r))))throw Error('Invalid editorial links');
 return new Map(data.map(r=>[linkKey(r),r]));
}
function applyLinks(source,links){
 return source.map(row=>{const link=links.get(linkKey(row));return link?{...row,heroes:link.heroIds}:row;});
}
async function load(force=false){
 if(!related()||!window.foxieStudioPublic?.active())return;
 if(job){if(force)dirty=true;return;}
 if(!force&&checked&&Date.now()-checked<30000)return;
 if(state!=='ready'){state='loading';redraw();}
 const client=window.foxieStudioPublic;
 job=Promise.allSettled([pages(c=>client.livingFeed(c)),client.shopSetsActive()?pages(async c=>{
  const r=await fetch(base+'shop/sets'+(c?'?'+new URLSearchParams({after:c}):''),{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('shop');return r.json();
 }):Promise.resolve([]),window.foxieGalleryStudio?.refresh(force)]);
 try{
  const [feed,sets]=await job;
  if(feed.status!=='fulfilled')throw Error('feed');
  const publicArts=new Set((window.foxieGalleryStudio?.records()||[]).map(a=>a.id));
  const mapped=feed.value.map(model).filter(Boolean).map(row=>row.kind==='art'&&row.locked&&!publicArts.has(row.key)?{...row,cover:null}:row);
  const fresh=[...new Map(mapped.sort((a,b)=>a.date-b.date).map(r=>[r.key||r.id,r])).values()].sort((a,b)=>b.date-a.date);
  const stores=sets.status==='fulfilled'?sets.value.map(product).filter(Boolean):null;
  let links;
  try{links=await bindings([...fresh,...(stores||[])]);}catch{links=null;}
  rows=links?applyLinks(fresh,links):fresh;
  shop=stores&&links?applyLinks(stores,links):stores;
  linksUnavailable=links===null;
  state='ready';checked=Date.now();
 }catch{state='error';}
 finally{job=null;redraw();dispatchEvent(new Event('foxie:hero-content-ready'));if(dirty){dirty=false;void load(true);}}
}
function list(k,h){
 const selection=rows.filter(r=>h?relatedTo(r,h):r.heroes.length>0&&heroes.some(a=>relatedTo(r,a)));
 if(k==='arts')return selection.filter(x=>x.kind==='art');
 if(k==='chapters')return selection.filter(x=>x.kind==='chapter');
 if(k==='posts')return selection.filter(x=>x.kind==='news');
 if(k==='updates')return selection;
 const bundles=(shop||[]).filter(r=>h?relatedTo(r,h):heroes.some(a=>relatedTo(r,a)));
 return k==='bundles'?bundles:[...selection.filter(x=>x.locked||x.club),...bundles];
}
function card(x){
 const title=esc(x.title);
 return `<article class="card hero-live-card"><a href="${esc(x.href)}" data-hero-item="${esc(x.id)}">${x.cover?`<span class="hero-live-visual"><img src="${esc(x.cover)}" alt="" loading="lazy" decoding="async"></span>`:''}<div class="card-body"><small>${esc(x.label||kinds[x.kind])}</small><h3>${title}</h3>${x.series?`<p>${esc(x.series)}</p>`:''}</div></a></article>`;
}
const empty={arts:'У героини пока нет опубликованных артов.',chapters:'У этой героини пока нет опубликованных глав.',posts:'У героини пока нет опубликованных историй.',exclusive:'У героини пока нет клубных материалов или наборов.',updates:'Свежих публикаций о героинях пока нет.',bundles:'Персональных наборов пока нет.'};
function contents(k,h){
 if(state==='loading')return '<p role="status">Загружаем публикации…</p>';
 const failure='<p role="status">Не удалось загрузить материалы. <button class="filter" type="button" data-hero-retry>Повторить</button></p>';
 if(state==='error')return failure;
 const items=list(k,h), trim=['updates','bundles'].includes(k)?items.slice(0,8):items;
 return (items.length?`<div class="fox-char-cards hero-live-grid">${trim.map(card).join('')}</div>`:
   (shop===null&&['bundles','exclusive'].includes(k)?'':`<p class="empty">${empty[k]}</p>`))+
   ((shop===null&&['bundles','exclusive'].includes(k)||linksUnavailable&&k!=='arts')?failure:'');
}
function make(tag,body){const el=document.createElement(tag);if(body)el.textContent=body;return el;}
function admin(){return location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;}
let managePanel=null, manageDialog=null, dialogOrigin=null;
function mountEditorial(){
 if(!admin()){
  if(manageDialog?.open)manageDialog.close();
  managePanel?.remove();managePanel=null;return;
 }
 const shell=document.querySelector('#app .foxie-studio-shell');
 if(!shell||managePanel?.parentElement===shell)return;
 if(typeof window.foxieAccount?.heroLinks!=='function')return;
 managePanel=make('section');managePanel.className='foxie-studio-panel';
 const b=make('button','Связать с героинями');b.type='button';b.className='btn outline';
 b.addEventListener('click',()=>void openEditorial(b));
 managePanel.append(make('h2','Материалы героинь'),make('p','Главы, истории и наборы: выбери материал и отметь, в чьих профилях его показывать. Арты настраиваются в редакторе артов.'),b);
 shell.append(managePanel);window.mountFoxRoster?.(managePanel);
}
async function openEditorial(trigger){
 if(!admin()||manageDialog?.open)return;
 dialogOrigin=trigger;
 if(!manageDialog){
  manageDialog=make('dialog');manageDialog.className='foxie-hero-editorial';
  manageDialog.setAttribute('aria-labelledby','foxie-hero-editorial-title');
  manageDialog.addEventListener('close',()=>{if(dialogOrigin?.isConnected)dialogOrigin.focus();});
  document.body.append(manageDialog);
 }
 const dialog=manageDialog, title=make('h2','Материалы героинь');title.id='foxie-hero-editorial-title';
 const close=make('button','Закрыть');close.type='button';close.className='btn outline';close.onclick=()=>dialog.close();
 const form=make('form'), status=make('p','Загружаю опубликованные материалы…');status.setAttribute('role','status');
 const type=make('select'),item=make('select'),fields=make('fieldset');
 type.setAttribute('aria-label','Раздел');item.setAttribute('aria-label','Опубликованный материал');
 fields.append(make('legend','В чьём профиле показать'));
 const checks=new Map();
 for(const [key,name] of named){const l=make('label'),x=make('input');x.type='checkbox';x.value=key;if(window.FoxRoster?.shown(key)===false)l.style.display='none';l.append(x,' '+name);fields.append(l);checks.set(key,x);}
 const save=make('button','Сохранить связи');save.type='submit';save.className='btn';
 const option=(value,label)=>{const a=make('option',label);a.value=value;return a;};
 type.append(option('chapter','Манга · главы'),option('news','Лента · истории'),option('shop','Магазин · наборы'));
 form.append(type,item,fields,save);dialog.replaceChildren(title,close,status,form);
 let selected=null, editing=false, permitted=false, catalog=[], currentLinks=new Map(), baseline=[];
 const token={};dialog.heroOpen=token;const live=()=>dialog.heroOpen===token&&dialog.open&&admin();
 const chosen=()=>[...checks].filter(([,x])=>x.checked).map(([k])=>k);
 const sameSelection=(a,b)=>a.length===b.length&&a.every(k=>b.includes(k));
 function paint(){
  type.disabled=editing||!permitted;item.disabled=editing||!permitted||!item.value;fields.disabled=editing||!permitted||!selected;
  save.disabled=editing||!permitted||!selected||sameSelection(chosen(),baseline);
 }
 function select(){
  selected=catalog.find(x=>x.kind===type.value&&x.targetId===item.value)||null;
  baseline=selected?(currentLinks.get(linkKey(selected))?.heroIds??selected.heroes):[];
  for(const [k,x] of checks)x.checked=baseline.includes(k);
  if(selected)status.textContent='Выбери героинь и сохрани. Публикацию переиздавать не нужно.';
  else status.textContent='В этом разделе пока нет опубликованных материалов.';
  paint();
 }
 function pickType(){
  const content=catalog.filter(x=>x.kind===type.value);
  item.replaceChildren(...content.map(x=>option(x.targetId,(x.series?x.series+' · ':'')+x.title)));
  select();
 }
 type.addEventListener('change',pickType);item.addEventListener('change',select);fields.addEventListener('change',paint);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!live()||!selected||save.disabled)return;
  editing=true;paint();status.textContent='Сохраняю…';
  const submitted=selected,key=linkKey(selected),value=chosen();
  try{
   const saved=await op('save',{...ref(submitted),heroIds:value,version:currentLinks.get(key)?.version||0});
   if(!live())return;
   if(!validLink(saved)||linkKey(saved)!==key)throw Error('Unexpected association');
   currentLinks.set(key,saved);baseline=saved.heroIds;
   subscribeChanged();
   status.textContent='Связи сохранены. Профили героинь обновятся без перепубликации.';
  }catch(error){
   if(!live())return;
   if(error?.status===409){
    try{
     const fresh=await bindings([submitted]);if(!live())return;
     if(fresh.has(key))currentLinks.set(key,fresh.get(key));else currentLinks.delete(key);
     select();status.textContent='Связи успели измениться. Показала свежую версию: проверь и выбери заново.';
    }catch{if(live()){permitted=false;status.textContent='Не удалось обновить версии. Закрой окно и открой снова.';}}
   }else status.textContent='Не удалось подтвердить сохранение. Можно повторить с тем же выбором.';
  }finally{if(live()){editing=false;paint();}}
 });
 paint();dialog.showModal();close.focus();
 try{
  const c=window.foxieStudioPublic;
  const [feed,sets]=await Promise.all([pages(cursor=>c.livingFeed(cursor)),c.shopSetsActive()?pages(readShop):Promise.resolve([])]);
  if(!live())return;
  catalog=[...new Map([...feed.map(model),...sets.map(product)].filter(x=>x?.targetId).map(x=>[linkKey(x),x])).values()];
  currentLinks=await bindings(catalog);
  if(!live())return;permitted=true;pickType();
 }catch{if(live())status.textContent='Не удалось загрузить список. Закрой окно и попробуй снова.';}
}
function subscribeChanged(){checked=0;dispatchEvent(new Event('foxie:hero-links-change'));}
async function readShop(cursor){
 const response=await fetch(base+'shop/sets'+(cursor?'?'+new URLSearchParams({after:cursor}):''),{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Shop');return response.json();
}
function slot(k,h){return `<div data-hero-live="${k}" data-hero-person="${h?.[1]||''}">${contents(k,h)}</div>`;}
function count(k,h){return `<span data-hero-live="count-${k}" data-hero-person="${h[1]}">${state==='ready'?list(k,h).length:'…'}</span>`;}
window.foxieHeroContent=Object.freeze({slot,count,relatedPosts:h=>list('updates',h).map(x=>x.id)});
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-hero-item],[data-hero-retry]');
 if(!target||!related()||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(target.hasAttribute('data-hero-retry')){e.preventDefault();void load(true);return;}
 const row=rows.find(x=>x.id===target.dataset.heroItem);
 if(row?.kind==='chapter'&&location.hash.startsWith('#hero-')&&window.foxieMangaPublic?.open(row.targetId,{trigger:target})){
  e.preventDefault();return;
 }
 if(row?.kind==='art'&&window.fm2Gallery?.view(row.key,(target.closest('[data-hero-live]')?.dataset.heroLive==='exclusive'?list('exclusive',heroes.find(h=>location.hash==='#hero-'+h[1])):list('arts',heroes.find(h=>location.hash==='#hero-'+h[1]))).filter(x=>x.kind==='art').map(x=>x.key),target)){
  e.preventDefault();return;
 }
 if(row?.kind==='news'){
  e.preventDefault();
  modal(`<article class="hero-live-story"><small>${esc(row.author==='FOXIE Studio'?'Команда FOXIE':row.author)} · ${new Date(row.date).toLocaleDateString('ru-RU')}</small><h2>${esc(row.title)}</h2><p>${esc(row.body)}</p><a class="btn outline" href="#feed" onclick="closeModal()">Открыть Ленту →</a></article>`,true);
 }
});
for(const event of ['hashchange','foxie:studio-public-ready','pageshow','online','foxie:feed-account-change'])addEventListener(event,()=>{mountEditorial();void load(event==='online');});
addEventListener('foxie:hero-links-change',()=>void load(true));
new MutationObserver(mountEditorial).observe(document.getElementById('app'),{childList:true,subtree:true});
addEventListener('foxie:studio-public-change',()=>void load(true));
const css=document.createElement('style');css.textContent=`
/* The main character stage already provides selection on both layouts. */
#app .cu-shell:has(.cu-stage) :is(#fh-catalog,#fox-hero-catalog){display:none!important}
.foxie-hero-editorial{background:#1b1721;color:#fff4fb;border:1px solid #6f5169;border-radius:20px;padding:20px;width:min(540px,calc(100vw - 28px));max-height:85dvh;overflow:auto}
.foxie-hero-editorial::backdrop{background:#080609bd}
.foxie-hero-editorial form,.foxie-hero-editorial fieldset{display:grid;gap:12px}
.foxie-hero-editorial select{width:100%;min-height:44px;background:#282031;color:inherit;padding:8px}
.foxie-hero-editorial fieldset{grid-template-columns:repeat(auto-fit,minmax(110px,1fr));border:1px solid #6f5169;border-radius:10px;padding:12px}
.foxie-hero-editorial label{min-height:34px;display:flex;align-items:center;gap:5px}
.foxie-hero-editorial label input{width:auto}
#app .hero-live-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(150px,100%),1fr));gap:12px}
#app :is([data-hero-live=updates],[data-hero-live=bundles]) .hero-live-grid{display:flex;overflow-x:auto;scroll-snap-type:x proximity;padding:3px 1px 8px}
#app :is([data-hero-live=updates],[data-hero-live=bundles]) .hero-live-card{flex:0 0 clamp(146px,24vw,220px);scroll-snap-align:start}
#app .hero-live-card{min-width:0;overflow:hidden}#app .hero-live-card a{display:block;color:inherit;text-decoration:none}
#app .hero-live-card a:focus-visible{outline:2px solid #ffc8e6;outline-offset:-2px;border-radius:inherit}
#app .hero-live-card img{width:100%;aspect-ratio:3/4;object-fit:contain;display:block;background:#121015}
#app .hero-live-card .card-body{padding:10px;overflow-wrap:anywhere}
#app .hero-live-card h3{margin:.35em 0;white-space:normal;line-height:1.28}
.hero-live-story p{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:540px){#app .hero-live-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}}
`;document.head.append(css);
mountEditorial();void load();
})();
