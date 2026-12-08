/* One server-backed editorial shelf; item mutations remain inside the existing editors. */
(() => {
 'use strict';
 const root=document.getElementById('app');
 if(!root||location.origin!=='https://miafan.ru')return;
 const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
 const labels={art:'Арты',manga:'Манга',shop:'Магазин'};
 const stateNames={published:'Опубликовано',draft:'Черновик',archived:'В архиве',changed:'Есть неопубликованные правки'};
 const states={draft:'draft',published:'published',archived:'archived'};
 const account=()=>window.foxieAccount;
 const admin=()=>location.hash==='#admin'&&account()?.isAdmin()===true;
 const ru=new Intl.Collator('ru',{numeric:true});
 const node=(name,text)=>{const a=document.createElement(name);if(text)a.textContent=text;return a;};
 const button=(label,fn)=>{const b=node('button',label);b.type='button';b.className='btn outline';b.addEventListener('click',fn);return b;};
 const option=(value,title)=>{const x=node('option',title);x.value=value;return x;};
 let section, view, serial=0;
 let category='art',type='art',series='',volume='',rows=new Map(),cursor=null,more=false,busy=false;
 let parents={series:[],volumes:[]};
 const validRow=r=>uuid.test(r?.id||'')&&typeof r.title==='string'&&r.title.length>0&&r.title.length<=250;
 function page(data,limit=100){if(!Array.isArray(data?.items)||data.items.length>limit)throw Error('Invalid list');return data.items;}
 const safeCursor=(value,pattern)=>{if(value==null)return null;if(typeof value!=='string'||!pattern.test(value))throw Error('Invalid cursor');return value;};
 const isCurrent=t=>t===serial&&admin()&&section?.isConnected;
 async function get(path,t){
  if(!isCurrent(t))throw Error('Outdated list');
  const r=await account().studioRequest('/api/v1/studio/'+path);
  if(!r.ok||!isCurrent(t))throw Error('Private list unavailable');
  return r.json();
 }
 async function all(path,t){
  const list=[],seen=new Set();let after=null;
  for(let i=0;i<20;i++){
   const data=await get(path+(after?'?after='+after:''),t);
   const items=page(data,50);if(items.some(r=>!validRow(r)))throw Error('Invalid catalogue');
   list.push(...items);after=safeCursor(data.nextCursor,uuid);
   if(after===null)return list;
   if(seen.has(after))throw Error('Repeated cursor');seen.add(after);
  }
  throw Error('Catalogue limit');
 }
 const ready=()=>category==='art'?window.foxieStudioPublic?.active?.()===true:category==='manga'?window.foxieMangaFeatures?.studio===true:
  window.foxieShopStudioFeatures?.studio===true||window.foxieStudioPublic?.shopSetsActive?.()===true;
 function editor(trigger,row,preview=false){
  if(!admin()||!section?.contains(trigger))return;
  let handled=false;
  if(category==='art')handled=window.foxieStudioPublic?.openContentArt?.(trigger,row?.id||null)===true;
  if(category==='manga')handled=window.foxieStudioMangaContent?.(trigger,row?{id:row.id,series,volume,preview}:null)===true;
  if(category==='shop')handled=window.foxieStudioShopContent?.(trigger,type,row?.id||null,preview)===true;
  if(!handled)view.status.textContent='Редактор пока не подключился. Обновите список и попробуйте ещё раз.';
 }
 function display(){
  if(!view||!admin())return;
  const q=view.search.value.trim().toLocaleLowerCase('ru'),state=view.filter.value;
  const entries=[...rows.values()].filter(r=>(!state||r.state===state)&&(!q||r.title.toLocaleLowerCase('ru').includes(q)));
  if(view.sort.value==='name')entries.sort((a,b)=>ru.compare(a.title,b.title));
  if(view.sort.value==='status')entries.sort((a,b)=>ru.compare(stateNames[a.state],stateNames[b.state])||ru.compare(a.title,b.title));
  view.list.replaceChildren(...entries.map(r=>{
   const item=node('li'),info=node('div'),actions=node('div');actions.className='fox-content-actions';
   info.append(node('strong',(r.number?'№ '+r.number+' · ':'')+r.title),node('small',stateNames[r.state]));
   actions.append(button(r.state==='archived'?'Открыть':'Редактировать',e=>editor(e.currentTarget,r)));
   if(r.state!=='archived')actions.append(button('Предпросмотр',e=>editor(e.currentTarget,r,true)));
   item.append(info,actions);return item;
  }));
  view.more.hidden=!more;view.more.disabled=busy;
  if(!busy&&entries.length===0&&rows.size)view.status.textContent=more?'На загруженной странице совпадений нет. Можно загрузить ещё.':'По фильтру ничего не найдено.';
 }
 function options(el,items,value,placeholder){
  el.replaceChildren(option('',placeholder),...items.map(r=>option(r.id,r.number?'Том '+r.number+' · '+r.title:r.title)));el.value=value;
 }
 function reset(){
  serial++;busy=false;cursor=null;more=false;rows=new Map();view?.list.replaceChildren();
 }
 async function load(append=false){
  if(!admin()||!view||busy&&append)return;
  if(!append)reset();
  if(!ready()){view.status.textContent='Серверный редактор ещё подключается. Обновите список.';return;}
  if(category==='manga'&&!volume){view.status.textContent='Выберите серию и том.';return;}
  const t=serial,before=cursor;
  busy=true;view.status.textContent='Загружаю записи с сервера…';view.more.disabled=true;
  try{
   if(category==='art'){
    if(!append){
     const x=await get('art-drafts',t);
     if(!isCurrent(t))return;
     for(const r of page(x,200))if(validRow(r)&&states[r.state])rows.set(r.id,{id:r.id,title:r.title,state:states[r.state]});
    }
    if(window.foxieStudioPublic?.mediaLibraryActive?.()===true){
     const x=await get('media'+(before?'?after='+before:''),t);
     if(!isCurrent(t))return;
     for(const r of page(x))if(uuid.test(r?.draftId||'')&&validRow(r)&&states[r.state]&&!rows.has(r.draftId))
      rows.set(r.draftId,{id:r.draftId,title:r.title,state:states[r.state]});
     cursor=safeCursor(x.nextCursor,uuid);
    }else cursor=null;
   }else if(category==='manga'){
    const x=await get('manga/volumes/'+volume+'/chapters'+(before?'?after='+before:''),t);
    if(!isCurrent(t))return;
    for(const r of page(x,50))if(validRow(r)&&Number.isSafeInteger(r.number)&&Number.isSafeInteger(r.release))
     rows.set(r.id,{id:r.id,title:r.title,number:r.number,state:!r.release?'draft':r.publishedRevision===r.revision?'published':'changed'});
    cursor=safeCursor(x.nextCursor,/^[1-9][0-9]{0,3}$/);
   }else{
    const x=await get('shop/'+type+'/sets'+(before?'?after='+before:''),t);
    if(!isCurrent(t))return;
    for(const r of page(x,50))if(validRow(r)&&r.kind===type&&Number.isSafeInteger(r.revision))
     rows.set(r.id,{id:r.id,title:r.title,state:r.archived?'archived':!r.publishedRevision?'draft':r.publishedRevision===r.revision?'published':'changed'});
    cursor=safeCursor(x.nextCursor,uuid);
   }
   if(cursor!==null&&cursor===before){cursor=null;throw Error('Repeated cursor');}
   more=!!cursor;view.status.textContent=rows.size?'Показано записей: '+rows.size+(more?' · есть ещё':''):'Записей пока нет.';
  }catch{if(isCurrent(t)){view.status.textContent='Не удалось загрузить весь список. Нажмите «Обновить». ';more=!!cursor;}}
  finally{if(isCurrent(t)){busy=false;display();}}
 }
 async function pickManga(mode){
  reset();const t=serial;
  view.status.textContent='Загружаю каталог манги…';
  try{
   if(mode==='series'){
    parents.series=await all('manga/series',t);if(!isCurrent(t))return;
    if(!parents.series.some(x=>x.id===series))series=parents.series.length===1?parents.series[0].id:'';
    options(view.series,parents.series,series,'Выберите серию');
   }
   parents.volumes=series?await all('manga/series/'+series+'/volumes',t):[];
   if(!isCurrent(t))return;
   if(!parents.volumes.some(x=>x.id===volume))volume=parents.volumes.length===1?parents.volumes[0].id:'';
   options(view.volume,parents.volumes,volume,'Выберите том');
   void load();
  }catch{if(isCurrent(t))view.status.textContent='Каталог манги не загрузился. Нажмите «Обновить».';}
 }
 function switchTab(key){
  category=key;reset();view.search.value='';view.filter.value='';
  for(const [x,b] of Object.entries(view.tabs))b.setAttribute('aria-pressed',String(x===key));
  view.manga.hidden=key!=='manga';view.shop.hidden=key!=='shop';
  view.add.textContent=key==='art'?'Добавить арт':key==='manga'?'Добавить главу':'Добавить набор';
  if(key==='manga')void pickManga('series');else void load();
 }
 function mount(){
  if(!admin()){
   if(section){reset();section.remove();section=view=null;parents={series:[],volumes:[]};series=volume='';}
   return;
  }
  const shell=root.querySelector('.foxie-studio-shell');if(!shell||section?.parentElement===shell)return;
  ++serial;view=null;section=node('section');section.className='foxie-studio-panel fox-content';
  section.dataset.foxieStudioContent='1';section.setAttribute('aria-label','Управление контентом');
  const title=node('h2','Управление контентом');
  const tabs=node('div');tabs.className='fox-content-actions';
  const choices={};for(const [k,l] of Object.entries(labels)){choices[k]=button(l,()=>switchTab(k));choices[k].dataset.foxContentTab=k;tabs.append(choices[k]);}
  const actions=node('div');actions.className='fox-content-actions';
  const add=button('Добавить арт',e=>editor(e.currentTarget,null));add.dataset.foxContentAdd='';
  const refresh=button('Обновить',()=>{if(category==='manga'&&!volume)void pickManga('series');else void load();});
  const search=node('input');search.type='search';search.placeholder='Поиск по загруженному списку';search.setAttribute('aria-label','Искать по названию');search.addEventListener('input',display);
  const filter=node('select');filter.setAttribute('aria-label','Статус');
  filter.append(option('','Все статусы'),...Object.entries(stateNames).map(([v,l])=>option(v,l)));filter.addEventListener('change',display);
  const sort=node('select');sort.setAttribute('aria-label','Сортировка');sort.append(option('server','Порядок каталога'),option('name','По названию'),option('status','По статусу'));sort.addEventListener('change',display);
  actions.append(add,refresh,search,filter,sort);
  const manga=node('div'),shop=node('div');manga.className=shop.className='fox-content-actions';
  const a=node('select'),b=node('select');a.setAttribute('aria-label','Серия');b.setAttribute('aria-label','Том');
  a.onchange=()=>{series=a.value;volume='';void pickManga('volumes');};b.onchange=()=>{volume=b.value;void load();};manga.append(a,b);
  const kinds=node('select');kinds.setAttribute('aria-label','Тип набора');kinds.append(option('art','Наборы артов'),option('manga','Наборы манги'));kinds.value=type;kinds.onchange=()=>{type=kinds.value;void load();};shop.append(kinds);
  const status=node('p','Выберите раздел.');status.setAttribute('role','status');
  const list=node('ul');list.className='fox-content-list';
  const moreButton=button('Показать ещё',()=>void load(true));moreButton.hidden=true;
  view={add,tabs:choices,search,filter,sort,status,list,more:moreButton,manga,shop,series:a,volume:b};
  section.append(title,tabs,manga,shop,actions,status,list,moreButton);
  const heading=shell.querySelector('h1');if(heading)heading.after(section);else shell.prepend(section);
  switchTab(category);
 }
 let queued=false;
 function queue(){if(!queued){queued=true;queueMicrotask(()=>{queued=false;mount();});}}
 new MutationObserver(queue).observe(root,{childList:true,subtree:true});
 for(const e of ['hashchange','foxie:studio-session-change','foxie:studio-ready'])window.addEventListener(e,queue);
 for(const e of ['foxie:studio-public-ready','foxie:manga-features','foxie:shop-sets-changed','foxie:manga-public-change'])
  window.addEventListener(e,()=>{if(admin()&&view&&!busy){if(category==='manga'&&!volume)void pickManga('series');else void load();}});
 document.addEventListener('close',e=>{
  if(admin()&&view&&['fsap-art-dialog','foxie-studio-manga','foxie-shop-sets'].includes(e.target?.id))void load();
 },true);
 const css=node('style');css.textContent=`
 .fox-content [hidden]{display:none!important}.fox-content-actions{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin:.55rem 0}
 .fox-content-actions :is(select,input){max-width:100%;border:1px solid #67606f;border-radius:.5rem;padding:.54rem;color:inherit;background:#211e28}
 .fox-content-actions button[aria-pressed=true]{border-color:#f0a9ce;color:#ffd2ea;background:#3a2638}
 .fox-content-list{padding:0;list-style:none;display:grid;gap:.5rem}.fox-content-list li{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.65rem .85rem;border:1px solid #5b5363;border-radius:.7rem;overflow-wrap:anywhere}
 .fox-content-list small{display:block;color:#dbcbdd;margin-top:.25rem}
 @media(max-width:600px){.fox-content input[type=search]{width:100%}.fox-content-actions button{min-height:44px}}
 `;document.head.append(css);mount();
})();
