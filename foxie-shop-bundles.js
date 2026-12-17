(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return;}
 if(root.location?.origin==='https://miafan.ru'&&root.foxieStudioPublic?.shopSetsActive?.()===true)api.start(root);
})(typeof window==='undefined'?globalThis:window,()=>{
 'use strict';
 const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/';
 const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
 const cursorPattern=uuid;
 const approvedCover=new RegExp('^(artworks/'+uuid.source.slice(1,-1)+'/(?:preview|teaser)|manga/chapters/'+uuid.source.slice(1,-1)+'/cover/'+uuid.source.slice(1,-1)+')$');
 const heroines=Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'});
 const kind={art:'Набор артов',manga:'Набор манги'};
 const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2});
 const ru=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е');
 const safeText=(s,n)=>typeof s==='string'&&s.length<=n?s:null;
 const publicCover=(value,id)=>{
  if(typeof value!=='string')return null;
  try{
   const url=new URL(value,base), expected=new URL('shop/sets/'+id+'/cover',base);
   const prefix=new URL(base).pathname;
   if(url.origin!==expected.origin||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(prefix))return null;
   const custom=url.pathname.startsWith(expected.pathname+'/')&&uuid.test(url.pathname.slice(expected.pathname.length+1));
   return custom||url.pathname===expected.pathname||approvedCover.test(url.pathname.slice(prefix.length))?url.href:null;
  }catch{return null;}
 };
 function normalize(row){
  if(!row||typeof row.id!=='string'||!uuid.test(row.id)||!Object.hasOwn(kind,row.kind)||!safeText(row.title,120)?.trim()
   ||safeText(row.description,2000)===null||row.currency!=='RUB'||!Number.isSafeInteger(row.priceMinor)||row.priceMinor<=0
   ||!Array.isArray(row.items)||!row.items.length||row.items.length>500)return null;
  const expected=row.heroineIds??[];
  if(!Array.isArray(expected)||expected.length>5||new Set(expected).size!==expected.length||expected.some(x=>!Object.hasOwn(heroines,x)))return null;
  const items=row.items.map(i=>{
   if(!i||i.kind!==(row.kind==='art'?'art':'chapter')||!safeText(i.title,200)?.trim())return null;
   return {title:i.title,seriesTitle:safeText(i.seriesTitle,200),
    volumeNumber:Number.isSafeInteger(i.volumeNumber)&&i.volumeNumber>0?i.volumeNumber:null,
    chapterNumber:typeof i.chapterNumber==='number'&&Number.isFinite(i.chapterNumber)&&i.chapterNumber>=0?i.chapterNumber:null};
  });
  return items.includes(null)?null:{id:row.id,kind:row.kind,title:row.title,description:row.description,priceMinor:row.priceMinor,
   edition:row.edition==='premium'?'premium':'standard',revision:Number.isSafeInteger(row.revision)&&row.revision>0?row.revision:null,coverUrl:publicCover(row.coverUrl,row.id),heroines:expected.map(k=>heroines[k]),items};
 }
 const label=i=>[i.seriesTitle,i.volumeNumber!==null?'Том '+i.volumeNumber:null,i.chapterNumber!==null?'Глава '+i.chapterNumber:null,i.title].filter(Boolean).join(' · ');
 function filter(items,selected,query){
  const q=ru(query.trim());return items.filter(item=>(selected==='all'||item.kind===selected)&&(!q||ru(item.title+' '+item.description+' '+item.items.map(label).join(' ')).includes(q)));
 }
 function start(w){
  const d=w.document,app=d.getElementById('app');if(!app)return;
  const state={items:[],cursor:null,seen:new Set(),status:'initial',busy:false,error:false,moreError:false};
  const hosts=new WeakMap();let frame=false;let picked='all',query='',epoch=0;let nativeVersion=[];
  let detail={id:'',status:'idle',item:null,request:0};
  const el=(tag,text,cls)=>{const a=d.createElement(tag);if(text)a.textContent=text;if(cls)a.className=cls;return a;};
  const button=(text,action,cls='fm5-btn')=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',action);return b;};
  const link=(text,hash,cls)=>{const a=el('a',text,cls);a.href=hash;return a;};
  function request(path){
   return w.fetch(base+path,{credentials:'omit',cache:'no-store',redirect:'error',signal:w.AbortSignal.timeout(10000)});
  }
  async function load(more=false){
   if(state.busy||(more&&!state.cursor))return;
   const ticket=epoch;state.busy=true;state.moreError=false;if(!more){state.status='loading';state.error=false;}
   mark();
   const cursor=more?state.cursor:null;
   try{
    const response=await request('shop/sets'+(cursor?'?'+new URLSearchParams({after:cursor}):''));
    if(!response.ok)throw Error('catalog');
    const data=await response.json();
    if(!Array.isArray(data?.items)||data.items.length>100)throw Error('catalog schema');
    const rows=data.items.map(normalize);if(rows.includes(null))throw Error('catalog row');
    if(ticket!==epoch)return;
    const merged=new Map((more?state.items:[]).map(row=>[row.id,row]));
    for(const row of rows)merged.set(row.id,row);
    const next=data.nextCursor;
    if(next!=null&&(typeof next!=='string'||!cursorPattern.test(next)||next===cursor||state.seen.has(next)))throw Error('catalog cursor');
    if(cursor)state.seen.add(cursor);
    state.items=[...merged.values()];state.cursor=next??null;state.status='ready';
   }catch{if(ticket===epoch){if(more)state.moreError=true;else{state.status='error';state.error=true;}}}
   finally{if(ticket===epoch){state.busy=false;mark();}}
  }
  async function loadDetail(id){
   const ticket=detail.request+1;detail={id,status:'loading',item:null,request:ticket};mark();
   try{
    const response=await request('shop/sets/'+id);
    if(ticket!==detail.request)return;
    if(response.status===404){detail.status='missing';return;}
    if(!response.ok)throw Error('detail');
    const data=await response.json(),row=normalize(data?.item);
    if(!row||row.id!==id)throw Error('detail schema');
    if(ticket!==detail.request)return;
    detail.item=row;detail.status='ready';
   }catch{if(ticket===detail.request)detail.status='error';}
   finally{mark();}
  }
  function mark(){if(!frame){frame=true;w.requestAnimationFrame(()=>{frame=false;paint();});}}
  function status(text){
   const p=el('p',text,'fm5-empty');p.setAttribute('role','status');return p;
  }
  function cover(item){
   const visual=el('span',null,'fox-set-cover');
   if(item.coverUrl){
    const img=el('img');img.src=item.coverUrl;img.alt='';img.loading='lazy';img.decoding='async';
    img.addEventListener('error',()=>{visual.replaceChildren(el('span',kind[item.kind]));},{once:true});
    visual.append(img);
   }else visual.append(el('span',kind[item.kind]));
   return visual;
  }
  function card(item){
   const a=link(null,'#product-'+item.id,'fox-set-card');
   a.append(cover(item),el('small',kind[item.kind]),el('h3',item.title),el('span',money.format(item.priceMinor/100)));
   return a;
  }
  function fill(host,isHome){
   const rows=isHome?state.items.slice(0,4):filter(state.items,picked,query);
   if(state.status==='loading'||state.status==='initial'){host.replaceChildren(status('Загружаем наборы…'));return;}
   if(state.error){host.replaceChildren(status('Не удалось загрузить каталог.'),button('Повторить',()=>void load()));return;}
   const blocks=[];
   if(rows.length){
    const grid=el('div',null,'fox-set-grid');
    grid.append(...rows.map(card));blocks.push(grid);
   }else blocks.push(status(isHome||(!state.cursor&&picked==='all'&&!query.trim())?'Опубликованных наборов пока нет.':state.cursor?'В загруженных наборах совпадений пока нет.':'Ничего не найдено.'));
   if(!isHome&&state.cursor){
    const next=button(state.moreError?'Повторить загрузку':state.busy?'Загружаем…':'Загрузить ещё',()=>void load(true));
    next.disabled=state.busy;blocks.push(next);
    if(state.moreError)blocks.push(status('Следующие наборы не загрузились. Уже загруженные остались.'));
   }
   host.replaceChildren(...blocks);
  }
  function store(host){
   let view=hosts.get(host);
   if(!view){
    const nav=el('div',null,'fox-set-filters');nav.setAttribute('role','group');nav.setAttribute('aria-label','Виды наборов');
    const body=el('div');
    const choices=['all','art','manga'].map(k=>{
     const node=button(({all:'Все наборы',art:'Наборы артов',manga:'Наборы манги'})[k],()=>{picked=k;view.signature=null;store(host);});
     node.dataset.filter=k;return node;
    });nav.append(...choices);
    const search=el('input');search.type='search';search.placeholder='Название или часть набора';search.value=query;
    search.setAttribute('aria-label','Поиск наборов');
    search.addEventListener('input',()=>{query=search.value;view.signature=null;store(host);});
    host.replaceChildren(el('h2','Наборы FOXIE Studio'),el('p','Витрина в бете. Покупки пока недоступны.','notice'),nav,search,body);
    view={body,choices};hosts.set(host,view);
   }
   view.choices.forEach(choice=>choice.setAttribute('aria-pressed',String(choice.dataset.filter===picked)));
   const signature=[state.items,state.status,state.busy,state.moreError,picked,query];
   if(!view.signature||signature.some((value,i)=>value!==view.signature[i])){
    view.signature=signature;fill(view.body,false);
   }
  }
  function product(host,id){
   if(detail.id!==id){void loadDetail(id);return;}
   const signature=detail.status;
   const key=detail.item||signature;
   if(hosts.get(host)===key)return;hosts.set(host,key);
   const back=link('← В Магазин','#shop','fm5-btn');
   if(!detail.item){
    const texts={loading:'Загружаем набор…',missing:'Набор больше не опубликован.',error:'Не удалось загрузить набор.'};
    host.replaceChildren(el('h1','Набор FOXIE Studio'),status(texts[signature]),back);
    if(signature==='error')host.append(button('Повторить',()=>void loadDetail(id)));return;
   }
   const item=detail.item,list=el('ol',null,'fox-set-content');
   list.append(...item.items.map(i=>el('li',label(i))));
   host.replaceChildren(back,cover(item),el('small',kind[item.kind]),el('h1',item.title),el('p',item.description),
    el('strong',money.format(item.priceMinor/100)),el('p','Покупки пока недоступны.','notice'),el('h2','Состав набора'),list);
  }
  function paint(){
   const path=w.location.hash||'#home';
   const shop=path==='#shop'?app.querySelector('[data-foxie-shop-store]'):null;
   const home=path==='#home'?[...app.querySelectorAll('[data-foxie-shop-home]')]:[];
   const current=app.querySelector('[data-foxie-shop-product]');
   if((shop||home.length)&&state.status==='initial')void load();
   if(shop)store(shop);
   for(const node of home){
    const signature=[state.items,state.status];
    const last=hosts.get(node);
    if(!last||signature.some((value,i)=>value!==last[i])){
     hosts.set(node,signature);
     node.setAttribute('role','region');node.setAttribute('aria-label','Наборы FOXIE Studio');fill(node,true);
    }
   }
   if(current&&path==='#product-'+current.dataset.foxieShopProduct&&uuid.test(current.dataset.foxieShopProduct))product(current,current.dataset.foxieShopProduct);
   else if(detail.id&&!/^#product-[a-f0-9-]+$/.test(path))detail={id:'',status:'idle',item:null,request:detail.request+1};
   const stamp=[state.status,state.items,state.busy,state.moreError,detail.id,detail.status,detail.item];
   if(stamp.some((v,i)=>v!==nativeVersion[i])){
    nativeVersion=stamp;
    w.dispatchEvent(new w.Event('foxie:shop-native-paint'));
   }
  }
  new w.MutationObserver(mark).observe(app,{childList:true,subtree:true});
  w.addEventListener('hashchange',mark);
  w.addEventListener('foxie:shop-set-filter',e=>{if(['art','manga','all'].includes(e.detail)){picked=e.detail;query='';mark();}});
  w.addEventListener('foxie:shop-sets-changed',()=>{epoch++;state.busy=false;state.status='initial';state.error=false;state.seen.clear();state.cursor=null;detail={id:'',status:'idle',item:null,request:detail.request+1};mark();});
  w.foxieShopBundleData=Object.freeze({
   normalize,
   list(){if(state.status==='initial')void load();return {...state,items:[...state.items],seen:undefined};},
   next(){void load(true);},retry(){state.seen.clear();void load();},
   detail(id,retry=false){if(!uuid.test(id))return {status:'missing'};if(detail.id!==id||retry)void loadDetail(id);return {...detail};}
  });
  mark();
 }
 return Object.freeze({normalize,filter,label,publicCover,start});
});
