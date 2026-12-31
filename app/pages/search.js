function foxSearchPage() {
  return page('Поиск FOXIE','Героини, манга, работы, публикации и материалы из магазина.',
    `<form class="fxbar" onsubmit="foxSearchSubmit(event)"><input id="fox-search" name="query" type="search" maxlength="100" value="${esc(foxSearchQuery)}" aria-label="Поиск FOXIE" placeholder="Название, героиня или тег" oninput="foxSearchResults(this.value)" autofocus>
    <select aria-label="Раздел поиска" onchange="foxSearchKind=this.value;foxSearchResults(document.getElementById('fox-search').value)">${v2Options(foxSearchKinds,foxSearchKind)}</select><button class="btn">Найти</button></form>
    <div id="fox-search-results" aria-live="polite"></div>`);
}
;

/* FOXIE search: index only the public catalog; open items through their native access checks. */
(()=>{
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const app=document.getElementById('app'), isSearch=()=>location.hash==='#search';
 if(!app)return;
 const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, CURSOR=/^[\w-]{1,160}$/;
 const labels={hero:'Героини',art:'Иллюстрации',set:'Наборы',news:'Публикации'};
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const clean=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
 const normalize=v=>clean(v,1400).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/\s+/g,' ');
 const dateOK=v=>Number.isFinite(Date.parse(v))&&Date.parse(v)<=Date.now();
 const make=(key,kind,name,text,target)=>({key,kind,name,text,target});
 const heroineNames=Object.fromEntries(heroes.map(h=>[h[1],h[0]]));
 const local=()=>foxShownHeroes.map(h=>make('hero:'+h[1],'hero',h[0],FoxRoster.rows.find(r=>r.id===h[1])?.bio||'', 'hero-'+h[1]));
 const server=()=>window.foxieStudioPublic;
 const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
 const manga=()=>window.foxieMangaPublic;
 const cfg=()=>window.foxieStudioConfig?.enabled===true;
 function art(row){
  const key=row?.artId,name=clean(row?.title,120);
  if(!UUID.test(key||'')||!dateOK(row.publishedAt)||!name)return null;
  const heroines=(Array.isArray(row.heroIds)?row.heroIds:[]).slice(0,8).map(k=>heroineNames[k]||'');
  return make('art:'+key.toLowerCase(),'art',name,[...heroines,clean(row.body,900)].filter(Boolean).join(' · '),'studio-art-'+key.toLowerCase());
 }
 function news(row){
  if(row?.type!=='news'||!UUID.test(row.feedId||'')||!dateOK(row.publishedAt)||!clean(row.title,120))return null;
  return make('news:'+row.feedId,'news',clean(row.title,120),clean(row.body,900),'feed');
 }
 function chapter(row){
  const c=window.foxieMangaPublication?.chapter(row);
  return c?make('chapter:'+c.chapterId,'chapter',c.title,[c.series,'Том '+c.volume,'Глава '+c.number].join(' · '),c.chapterId):null;
 }
 function set(row){
  if(!UUID.test(row?.id||'')||!['art','manga'].includes(row.kind)||!clean(row.title,120))return null;
  return make('set:'+row.id,'set',clean(row.title,120),clean(row.description,350),'product-'+row.id.toLowerCase());
 }
 function model(load,map){return {load,map,rows:new Map(),cursor:null,seen:new Set(),phase:'idle',last:0,version:0};}
 function collection(row){
  if(!UUID.test(row?.id||'')||!clean(row.title,120))return null;
  const names=(Array.isArray(row.heroes)?row.heroes:[]).map(key=>heroineNames[key]).filter(Boolean);
  return {...make('pack:'+row.id,'set',clean(row.title,120),[...names,clean(row.description,350)].join(' '),'gallery'),packId:row.id};
 }
 const sources={
  packs:model(()=>window.foxieAccount?.galleryPackRequest('list').then(async response=>{
   if(!response.ok)throw Error('collections');return response.json();
  }),collection),
  art:model(c=>server()?.active()?server().list('gallery',c):null,art),
  feedArt:model(c=>server()?.active()?server().livingFeed(c):null,row=>row.type==='news'?news(row):art(row)),

  // Only live server sets; no demo products or collections enter the results.
  set:model(c=>server()?.shopSetsActive?.()?fetch(base+'shop/sets'+(c?'?'+new URLSearchParams({after:c}):''),{
   credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)
  }).then(r=>{if(!r.ok)throw Error('catalog');return r.json();}):null,set)
 };
 const remoteKeys=Object.keys(sources);
 let value='', filter='all', resultLimit=30, topStamp='', mount=null, pendingEntry=false, reader=null, poll=0;
 const activeKeys=()=>filter==='all'?remoteKeys:['art','news'].includes(filter)?(filter==='art'?['art','feedArt']:['feedArt']):filter==='set'?['set','packs']:remoteKeys.includes(filter)?[filter]:[];
 const clearCache=s=>{++s.version;s.rows.clear();s.cursor=null;s.seen.clear();s.phase='idle';s.last=0;};
 function loaderKeys(force=false){
  if(!isSearch()||!normalize(value)||!cfg())return;
  for(const key of activeKeys()){
   const s=sources[key];
   if(force&&s.phase!=='busy')clearCache(s);
   if(s.phase==='idle'||s.phase==='waiting')void load(key);
  }
  // Health/catalog may start after the page UI. Treat delays as delays, not empty results.
  clearTimeout(poll);
  if(activeKeys().some(k=>sources[k].phase==='waiting'))poll=setTimeout(()=>{
   for(const k of activeKeys())if(sources[k].phase==='waiting'){sources[k].phase='unavailable';}
   draw();
  },11000);
 }
 async function load(key,more=false){
  const s=sources[key];if(s.phase==='busy')return;
  const ticket=++s.version;let cursor=more?s.cursor:null;
  if(!more){s.cursor=null;s.seen.clear();}
  try{
   let pending=s.load(cursor);
   if(!pending){
    // Store can legitimately be disabled after Studio availability is known.
    s.phase=key==='set'&&server()?.active()?'ready':'waiting';draw();return;
   }
   s.phase='busy';draw();
   for(let page=0;page<4;page++){
    const packet=await pending;
    if(ticket!==s.version)return;
    if(!Array.isArray(packet?.items)||packet.items.length>150)throw Error('catalog');
    for(const row of packet.items){const entry=s.map(row);if(entry)s.rows.set(entry.key,entry);}
    const next=packet.nextCursor??null;
    if(next!==null&&(!CURSOR.test(next)||s.seen.has(next)))throw Error('cursor');
    if(next===null){s.cursor=null;break;}
    s.seen.add(next);s.cursor=next;cursor=next;
    if(!isSearch()||!normalize(value)||!activeKeys().includes(key)||page===3)break;
    pending=s.load(cursor);if(!pending)throw Error('catalog unavailable');
   }
   s.phase='ready';s.last=Date.now();
  }catch{if(ticket===s.version)s.phase='error';}
  finally{if(ticket===s.version)draw();}
 }
 function resultList(){
  const q=normalize(value), tokens=q.split(' ').filter(Boolean);
  const known=new Map(local().map(x=>[x.key,x]));
  for(const key of remoteKeys)for(const x of sources[key].rows.values())if(!known.has(x.key))known.set(x.key,x);
  return [...known.values()]
   .filter(x=>filter==='all'||x.kind===filter)
   .map(item=>{
    const n=normalize(item.name),t=normalize(item.text),text=n+' '+t;
    const score=n===q?4:n.includes(q)?3:t.includes(q)?2:tokens.every(x=>text.includes(x))?1:0;
    return {item,score};
   }).filter(x=>x.score).sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name,'ru')).map(x=>x.item);
 }
 function draw(){
  if(!mount?.result.isConnected||!isSearch())return;
  const {result}=mount, query=normalize(value);
  const rows=query?resultList():[];
  const state=activeKeys().map(key=>sources[key]), busy=!!query&&state.some(s=>['busy','waiting'].includes(s.phase));
  const error=!!query&&state.some(s=>['error','unavailable'].includes(s.phase));
  const pages=!!query&&activeKeys().filter(k=>sources[k].phase==='ready'&&sources[k].cursor);
  const recent=!query?foxSearchHistory():[];
  const stamp=JSON.stringify([query,filter,rows.map(r=>[r.key,r.name,r.text]),busy,error,pages, resultLimit,recent]);
  if(topStamp===stamp)return;
  topStamp=stamp;
  const focusKey=result.contains(document.activeElement)?document.activeElement?.dataset?.foxSearchFocus:null;
  result.replaceChildren();
  if(!query){
   result.setAttribute('aria-busy','false');
   if(filter==='all'||filter==='hero'){
    const block=node('section',null,'nc-search-heroes');block.append(node('h2','Героини FOXIE'));
    for(const x of local()){const a=node('a',x.name,'nc-search-hero');a.href='#'+x.target;block.append(a);}
    result.append(block);
   }else result.append(node('p','Введи название или имя героини.','empty'));
   if(recent.length){
    const box=node('section',null,'fxs-recent');box.append(node('h2','Недавние запросы'));
    recent.forEach(q=>box.append(button(q,()=>{mount.input.value=q;apply(q);mount.input.focus();})));
    box.append(button('Очистить историю',()=>{foxSearchClearHistory();topStamp='';draw();mount.input.focus();}));
    result.append(box);
   }
   return;
  }
  result.setAttribute('aria-busy',String(busy));
  const status=node('p',busy?'Проверяем опубликованные материалы…':rows.length?'Совпадений: '+rows.length:
   error?'Не удалось проверить часть каталога.':pages.length?'Пока нет совпадений. Можно проверить ещё материалы.':'Ничего не найдено. Попробуй изменить запрос.','fxs-status');
  status.setAttribute('role','status');result.append(status);
  if(rows.length){
   const list=node('ul',null,'fxs-results');
   for(const x of rows.slice(0,resultLimit)){
    const li=node('li'), hit=node(['chapter','news'].includes(x.kind)?'button':'a',null,'fxs-hit');
    if(x.packId){hit.href='/?collection='+x.packId+'#gallery';hit.dataset.popen=x.packId;}
    else if(hit instanceof HTMLAnchorElement)hit.href='#'+x.target;else hit.type='button';
    hit.dataset.foxSearchFocus=x.key;
    hit.append(node('strong',x.name),node('small',x.packId?'Коллекция галереи':x.kind==='set'?'Набор магазина':labels[x.kind]+(x.kind==='chapter'?' · '+x.text:'')));
    hit.addEventListener('click',()=>{foxSearchRemember(value);if(x.kind==='chapter')openReader(x.target,hit);if(x.kind==='news')window.foxNoirView?.openPublishedPost(x.key.slice(5));});
    li.append(hit);list.append(li);
   }
   result.append(list);
  }
  if(rows.length>resultLimit)result.append(button('Показать ещё',()=>{resultLimit+=30;draw();},'results-more'));
  if(pages?.length)result.append(button('Проверить ещё материалы',()=>{for(const k of pages)void load(k,true);},'catalog-more'));
  if(error){
   if(rows.length)result.append(node('p','Часть каталога не загрузилась.'));
   result.append(button('Повторить',()=>{for(const k of activeKeys())if(['error','unavailable'].includes(sources[k].phase)){clearCache(sources[k]);}loaderKeys();},'retry'));
  }
  if(focusKey)[...result.querySelectorAll('[data-fox-search-focus]')].find(x=>x.dataset.foxSearchFocus===focusKey)?.focus({preventScroll:true});
 }
 function button(label,fn,key){
  const b=node('button',label,'fxs-button');b.type='button';b.addEventListener('click',fn);
  if(key)b.dataset.foxSearchFocus=key;
  return b;
 }
 function apply(query){
  if(value!==query)resultLimit=30;
  value=String(query??'').slice(0,100);loaderKeys();draw();
 }
 function closeSearch(){
  if(!isSearch()||reader)return;
  if(history.state?.foxSearchEntry){history.back();return;}
  go('home');
 }
 function openReader(id,trigger){
  if(reader||!manga()?.active()||!manga().open(id,{trigger}))return;
  const dialog=[...document.querySelectorAll('dialog[open]')].at(-1);
  if(!dialog)return;
  const ticket={dialog,trigger};reader=ticket;
  history.pushState({...history.state,foxSearchReader:true},'',location.href);
  dialog.addEventListener('close',()=>{
   if(reader!==ticket)return;
   reader=null;
   if(isSearch()&&history.state?.foxSearchReader)history.back();
   if(trigger.isConnected)trigger.focus({preventScroll:true});
  },{once:true});
 }
 function setup(){
  if(!isSearch()){mount=null;return;}
  const host=app.querySelector('[data-fox-public-search]');if(!host||host===mount?.host)return;
  const form=node('form',null,'fxs-form'), input=node('input');input.id='fox-search';input.maxLength=100;input.type='search';input.autocomplete='off';input.placeholder='Героиня, история или иллюстрация';input.value=value;
  input.setAttribute('aria-label','Поиск FOXIE');
  const tabs=node('div',null,'nc-tabs nc-search-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Раздел поиска');
  for(const [key,label] of [['all','Все'],...Object.entries(labels)]){
   const b=button(label,()=>{filter=key;resultLimit=30;for(const el of tabs.children)el.setAttribute('aria-pressed',String(el===b));apply(input.value);});b.setAttribute('aria-pressed',String(key===filter));tabs.append(b);
  }
  const submit=node('button','Найти','fxs-button');submit.type='submit';form.append(input,submit);
  const result=node('div',null,'fxs-content');
  const head=node('header',null,'nc-title nc-personal-title');head.append(button('←',closeSearch,'back'),node('h1','Поиск'));
  host.append(head,form,tabs,result);
  mount={host,form,input,result};topStamp='';
  input.addEventListener('input',()=>apply(input.value));
  form.addEventListener('submit',e=>{e.preventDefault();foxSearchRemember(input.value);apply(input.value);});
  input.focus({preventScroll:true});apply(value);
 }
 addEventListener('foxie:roster-updated',()=>{topStamp='';draw();});
 const oldPage=foxSearchPage;foxSearchPage=function(){
  return location.origin==='https://miafan.ru'?'<section class="fxs-search nc-search-page" data-fox-public-search></section>':oldPage();
 };
 document.addEventListener('click',e=>{
  if(!isSearch()&&e.target.closest('body > header [data-icon=search]'))pendingEntry=true;
 },true);
 addEventListener('hashchange',e=>{
  if(isSearch()&&pendingEntry)history.replaceState({...history.state,foxSearchEntry:true},'',location.href);
  pendingEntry=false;
  if(!isSearch()){clearTimeout(poll);reader=null;if(e.oldURL?.endsWith('#search'))document.querySelector('body > header [data-icon=search]')?.focus({preventScroll:true});}
  setup();
  if(isSearch())for(const k of activeKeys())if(sources[k].last&&Date.now()-sources[k].last>60000){clearCache(sources[k]);loaderKeys();}
 });
 addEventListener('popstate',()=>{
  if(reader&&isSearch()&&!history.state?.foxSearchReader){const r=reader;reader=null;if(r.dialog.open)r.dialog.close();if(r.trigger.isConnected)r.trigger.focus({preventScroll:true});}
 });
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||!isSearch()||reader||document.querySelector('dialog[open]')||!document.getElementById('modal')?.hidden)return;
  e.preventDefault();closeSearch();
 },true);
 for(const type of ['foxie:studio-public-ready','foxie:manga-public-ready','foxie:manga-features','online']){
  addEventListener(type,()=>{for(const key of remoteKeys)if(['error','unavailable'].includes(sources[key].phase))sources[key].phase='idle';loaderKeys();});
 }
 for(const type of ['foxie:studio-public-change','foxie:shop-sets-changed']){
  addEventListener(type,()=>{for(const key of ['art','feedArt','set','packs'])clearCache(sources[key]);loaderKeys();draw();});
 }
 new MutationObserver(setup).observe(app,{childList:true});
 const css=node('style');css.textContent=`
 #app .fxs-search{max-width:920px;margin:12px auto;min-width:0}
 #app .fxs-search .fxs-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,auto) auto;gap:8px;margin:12px 0}
 #app .fxs-search :is(input,select,.fxs-button){min-height:44px;min-width:0;padding:0 10px;border:1px solid #3c465e;border-radius:10px;background:#1a2131;color:#f4f3f7;font:inherit;box-sizing:border-box}
 #app .fxs-search .fxs-button{cursor:pointer;background:#233352;color:#e3ecff}
 #app .fxs-search :is(button,input,select,a):focus-visible{outline:2px solid #a7c0f1;outline-offset:2px}
 #app .fxs-search .fxs-results{padding:0;display:grid;gap:8px;grid-template-columns:repeat(2,minmax(0,1fr));list-style:none}
 #app .fxs-search .fxs-hit{display:grid;gap:3px;box-sizing:border-box;width:100%;height:100%;min-height:58px;text-align:left;padding:9px 12px;border:1px solid #353d51;border-radius:10px;background:#181b27;color:#f4f3f7;text-decoration:none;overflow-wrap:anywhere;cursor:pointer}
 #app .fxs-search .fxs-hit small{color:#b4c0d8}
 #app .fxs-recent .fxs-button{margin:0 6px 6px 0}
 body>footer .fx44-socials:has(button[data-fox-social-placeholder]):not(:has(a[href],button:not(:disabled))){display:none!important}
 @media(max-width:580px){#app .fxs-search .fxs-form{grid-template-columns:minmax(0,1fr) auto}#app .fxs-search .fxs-form input{grid-column:1/-1}#app .fxs-search .fxs-results{grid-template-columns:minmax(0,1fr)}}
 `;document.head.append(css);
 if(isSearch()&&!app.querySelector('[data-fox-public-search]'))render(false);
 setup();
})();
