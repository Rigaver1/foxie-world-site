/* Character pages share the published Gallery, Feed, Manga and Shop sources. */
(()=>{
'use strict';
const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
const id=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const routeHero=/^#hero-(MIA|EMI|AKANE|RIN|YUNA)$/;
const related=()=>location.hash==='#characters'||routeHero.test(location.hash);
const tier=['','Basic','Premium','VIP'];
const kinds={art:'Иллюстрация',chapter:'Манга',news:'История',shop:'Набор магазина'};
let rows=[],shop=[],state='loading',job,dirty=false,checked=0;
const heroIds=row=>[...new Set([...(Array.isArray(row.heroIds)?row.heroIds:[]),...(Array.isArray(row.heroineIds)?row.heroineIds:[])])];
const relatedTo=(r,h)=>r.heroes.includes(h[1]);
function model(raw){
 const t=raw.type,date=Date.parse(raw.publishedAt);
 if(!Number.isFinite(date)||date>Date.now()||typeof raw.title!=='string'||!raw.title.trim()||!id.test(raw.feedId||''))return null;
 const common={id:raw.feedId,date,title:raw.title,heroes:heroIds(raw),kind:t};
 if(t==='art'&&id.test(raw.artId||'')){
  const locked=['club','paid'].includes(raw.access),club=tier[raw.clubTier]||'';
  return {...common,key:'studio-'+raw.artId,href:'#studio-art-'+raw.artId,locked,club,
    cover:base+'artworks/'+raw.artId+(locked?'/teaser':'/preview'),
    label:locked?(club?'🔒 FOXIE CLUB · '+club:'🔒 Платный арт'):'Иллюстрация'};
 }
 if(t==='news'&&id.test(raw.newsId||'')){
  const author=heroes.find(h=>h[1]===raw.author);
  return {...common,heroes:[...new Set([...common.heroes,...(author?[author[1]]:[])])],author:author?.[0]||'FOXIE Studio',
    href:'#feed',body:typeof raw.body==='string'?raw.body:'',cover:null,label:'История'};
 }
 if(t==='chapter'&&id.test(raw.chapterId||'')&&Number.isInteger(raw.number)){
  return {...common,key:raw.chapterId,href:'#manga-chapter-'+raw.chapterId,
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
 return {id:raw.id,kind:'shop',title:raw.title,cover,href:'#product-'+raw.id,heroes:heroIds(raw),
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
  rows=[...new Map(mapped.sort((a,b)=>a.date-b.date).map(r=>[r.key||r.id,r])).values()].sort((a,b)=>b.date-a.date);
  shop=sets.status==='fulfilled'?sets.value.map(product).filter(Boolean):null;
  state='ready';checked=Date.now();
 }catch{state='error';}
 finally{job=null;redraw();if(dirty){dirty=false;void load(true);}}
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
const empty={arts:'У героини пока нет опубликованных артов.',chapters:'Пока нет глав, связанных с этой героиней.',posts:'У героини пока нет опубликованных историй.',exclusive:'У героини пока нет клубных материалов или наборов.',updates:'Свежих публикаций о героинях пока нет.',bundles:'Персональных наборов пока нет.'};
function contents(k,h){
 if(state==='loading')return '<p role="status">Загружаем публикации…</p>';
 const failure='<p role="status">Не удалось загрузить материалы. <button class="filter" type="button" data-hero-retry>Повторить</button></p>';
 if(state==='error')return failure;
 const items=list(k,h), trim=['updates','bundles'].includes(k)?items.slice(0,8):items;
 return (items.length?`<div class="fox-char-cards hero-live-grid">${trim.map(card).join('')}</div>`:
   (shop===null&&['bundles','exclusive'].includes(k)?'':`<p class="empty">${empty[k]}</p>`))+
   (shop===null&&['bundles','exclusive'].includes(k)?failure:'');
}
function slot(k,h){return `<div data-hero-live="${k}" data-hero-person="${h?.[1]||''}">${contents(k,h)}</div>`;}
function count(k,h){return `<span data-hero-live="count-${k}" data-hero-person="${h[1]}">${state==='ready'?list(k,h).length:'…'}</span>`;}
window.foxieHeroContent=Object.freeze({slot,count});
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-hero-item],[data-hero-retry]');
 if(!target||!related()||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 if(target.hasAttribute('data-hero-retry')){e.preventDefault();void load(true);return;}
 const row=rows.find(x=>x.id===target.dataset.heroItem);
 if(row?.kind==='art'&&window.fm2Gallery?.view(row.key,(target.closest('[data-hero-live]')?.dataset.heroLive==='exclusive'?list('exclusive',heroes.find(h=>location.hash==='#hero-'+h[1])):list('arts',heroes.find(h=>location.hash==='#hero-'+h[1]))).filter(x=>x.kind==='art').map(x=>x.key),target)){
  e.preventDefault();return;
 }
 if(row?.kind==='news'){
  e.preventDefault();
  modal(`<article class="hero-live-story"><small>${esc(row.author)} · ${new Date(row.date).toLocaleDateString('ru-RU')}</small><h2>${esc(row.title)}</h2><p>${esc(row.body)}</p><a class="btn outline" href="#feed" onclick="closeModal()">Открыть Ленту →</a></article>`,true);
 }
});
for(const event of ['hashchange','foxie:studio-public-ready','pageshow','online'])addEventListener(event,()=>void load(event==='online'));
addEventListener('foxie:studio-public-change',()=>void load(true));
const css=document.createElement('style');css.textContent=`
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
void load();
})();
