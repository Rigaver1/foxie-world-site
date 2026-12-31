(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports){module.exports=factory;return;}
 if(root.location?.origin==='https://miafan.ru'&&root.foxieStudioPublic?.shopSetsActive?.()===true&&root.foxieShopBundleData){root.foxieShopNative=factory(root);root.dispatchEvent(new root.Event('foxie:shop-native-paint'));}
})(typeof window==='undefined'?globalThis:window,w=>{
 'use strict';
 const data=()=>w.foxieShopBundleData;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'});
 const type=i=>i.kind==='art'?'Набор иллюстраций':'Набор манги';
 const designation=i=>i.edition==='premium'?'Премиум-издание':'';
 const cost=i=>esc(money.format(i.priceMinor/100));
 const name=i=>[i.seriesTitle,i.volumeNumber!==null?'Том '+i.volumeNumber:null,i.chapterNumber!==null?'Глава '+i.chapterNumber:null,i.title].filter(Boolean).join(' · ');
 const norm=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е');
 const photo=(i,identity='')=>i.coverUrl?'<img loading="lazy" src="'+esc(i.coverUrl)+'" alt="'+esc(identity)+'">':'';
 const action=(l,k,id='',other='')=>'<button type="button" class="fm5-btn" data-fox-native="'+k+'" data-id="'+esc(id)+'" '+other+'>'+esc(l)+'</button>';
 // When the server owns the cart, do not show the old local item count.
 const cartButton=w.document?.getElementById?.('cartCount')?.closest('button');
 const badge=cartButton&&w.document.createElement('span');
 let badgeVersion=0,refreshMessage=null;
 if(badge){
  badge.className='fox-store-count';badge.hidden=true;badge.setAttribute('aria-hidden','true');
  cartButton.append(badge);
 }
 function showCount(count){
  if(!badge)return;
  badge.hidden=!count;
  badge.textContent=count?String(count):'';
  if(count)cartButton.setAttribute('aria-description','Наборов в корзине: '+count);
  else cartButton.removeAttribute('aria-description');
 }
 async function refreshCount(){
  const ticket=++badgeVersion;
  showCount(0);
  if(!badge||!w.foxieAccount?.isSignedIn())return;
  try{
   const first=await w.foxieAccount.shopAccountRequest('list',{});
   if(ticket!==badgeVersion||!w.foxieAccount.isSignedIn()||!Array.isArray(first.items))return;
   const count=first.items.filter(row=>row.cartRevision!=null).length;
   if(!first.nextCursor||count)showCount(first.nextCursor?count+'+':count);
  }catch{ /* Missing count does not imply an empty basket. */ }
 }
 const home='<a class="fm5-btn" href="#shop">В магазин</a>';
 const status=msg=>'<p class="fm5-empty" role="status">'+esc(msg)+'</p>';
 function card(i,draft=false){
  const href='#product-'+esc(i.id), tag=draft?'div':'a';
  const link=draft?'':' href="'+href+'"';
  if(!draft)return '<article class="fm5-card maison-card nc-product-card" data-fox-shop-account data-cart-revision="'+esc(i.revision||'')+'"><div class="nc-art-frame"><a class="fm5-cover" href="'+href+'" aria-label="Открыть '+esc(i.title)+'">'+(photo(i,i.title)||'<span class="fx5-set-cover-fallback" aria-hidden="true">'+esc(type(i))+'</span>')+'</a>'+action('♡','wish',i.id,'aria-label="Сохранить набор" aria-pressed="false"')+'<span class="nc-pill">'+i.items.length+'</span></div><a class="fm5-card-body" href="'+href+'"><h3>'+esc(i.title)+'</h3><small>'+esc(type(i))+' · '+i.items.length+'</small></a><div class="nc-spread nc-price"><b>'+cost(i)+'</b>'+action('В корзину','cart',i.id,'aria-pressed="false"')+'</div><span class="nc-account-note" role="status"></span></article>';
  return '<article class="fm5-card maison-card"><'+tag+' class="fm5-cover"'+link+(draft?'':' aria-label="Открыть '+esc(i.title)+'"')+'>'+(photo(i,i.title)||'<span class="fx5-set-cover-fallback" aria-hidden="true">'+esc(type(i))+'</span>')+'</'+tag+'><'+tag+' class="fm5-card-body"'+link+'><span class="maison-edition">КОЛЛЕКЦИОННОЕ ИЗДАНИЕ</span><h3>'+esc(i.title)+'</h3><small>'+esc(type(i))+'</small><small class="fx5-item-count">Материалов: '+i.items.length+'</small><strong>'+cost(i)+'</strong></'+tag+'></article>';
 }
 let saved={items:[],status:'initial',cursor:null,seen:new Set()};
 const repaint=()=>w.dispatchEvent(new w.Event('foxie:shop-native-paint'));
 async function fetchSaved(more=false){
  const account=w.foxieAccount,p=saved;
  if(!account?.isSignedIn()||p.busy||more&&!p.cursor)return;
  p.busy=true;p.moreError=false;
  if(!more){p.status='loading';p.error=false;}
  const cursor=more?p.cursor:null;
  try{
   const r=await account.shopAccountRequest('favorites',{after:cursor});
   if(p!==saved||!account.isSignedIn())return;
   if(!Array.isArray(r?.items)||r.items.length>50)throw Error('Invalid saved sets');
   const rows=r.items.map(row=>data()?.normalize(row));
   if(rows.some(row=>!row))throw Error('Invalid saved set');
   const valid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
   if(r.nextCursor!==null&&(!valid.test(r.nextCursor)||r.nextCursor===cursor||p.seen.has(r.nextCursor)))throw Error('Invalid cursor');
   if(!more)p.seen.clear();
   const all=new Map((more?p.items:[]).map(row=>[row.id,row]));
   for(const row of rows)all.set(row.id,row);
   p.items=[...all.values()];p.cursor=r.nextCursor;
   if(p.cursor)p.seen.add(p.cursor);
   p.status='ready';
  }catch{if(p===saved){p.moreError=more;p.error=!more;if(!more)p.status='error';}}
  finally{p.busy=false;if(p===saved)repaint();}
 }
 function resetSaved(){
  saved={items:[],status:'initial',cursor:null,seen:new Set()};
  if(w.location?.hash==='#shop'&&w.document?.querySelector('[data-m5=quick][data-id=wish][aria-pressed=true]'))repaint();
 }
 function results({filters:f={},quick='all',heroes=[],showAll=false}={}){
  const wish=quick==='wish'||f.access==='Избранное';
  if(wish&&!w.foxieAccount?.isSignedIn?.())return status('Войди, чтобы увидеть избранное.')+action('Войти','account-login');
  if(wish&&saved.status==='initial')void fetchSaved();
  const c=wish?saved:data()?.list();if(!c||['initial','loading'].includes(c.status))return status('Загружаем наборы…');
  if(c.error)return status(wish?'Не удалось загрузить избранное.':'Не удалось загрузить каталог.')+action('Повторить',wish?'retry-wish':'retry');
  const q=norm((f.query||'').trim());
  let items=c.items.filter(i=>{
   if(f.category&&f.category!=='Все'&&f.category!=='Коллекции'&&!(f.category==='Манга'&&i.kind==='manga')&&!(['Арты','Иллюстрации'].includes(f.category)&&i.kind==='art'))return false;
   if(f.price==='До 500 ₽'&&i.priceMinor>50000||f.price==='Дороже 500 ₽'&&i.priceMinor<=50000)return false;
   if((heroes.length||f.hero&&f.hero!=='Все')&&!([...(i.heroines||[])].some(h=>heroes.length?heroes.includes(h):h===f.hero)))return false;
   if(q&&!norm([i.title,i.description,...(i.heroines||[]),...i.items.map(name)].join(' ')).includes(q))return false;
   return true;
  });
  if(!wish&&['Купленные','Клубные'].includes(f.access))return status('Аккаунт и права покупок для новых наборов ещё не подключены.');
  if(f.sort==='Сначала дешевле')items.sort((a,b)=>a.priceMinor-b.priceMinor);
  if(f.sort==='Сначала дороже')items.sort((a,b)=>b.priceMinor-a.priceMinor);
  if(!showAll&&quick==='all'&&!heroes.length&&!q&&(!f.category||f.category==='Все')&&(!f.hero||f.hero==='Все')&&(!f.price||f.price==='Любая')&&(!f.sort||f.sort==='Рекомендуемые'))items=items.slice(0,2);
  const rows=items.length?'<div class="fm5-grid '+(f.layout==='list'?'fm5-list':'')+'">'+items.map(item=>card(item)).join('')+'</div>':
   status(c.items.length?'Товары по этим фильтрам не найдены.':wish?'В избранном пока нет наборов.':'Опубликованных наборов пока нет.');
  return rows+(c.cursor?action(c.moreError?'Повторить загрузку':c.busy?'Загружаем…':'Загрузить ещё',wish?'more-wish':'next','',c.busy?'disabled':''):'');
 }
 function product(id){
  const r=data()?.detail(id);
  if(!r||r.status==='loading')return '<div class="fm5-box">'+status('Загружаем набор…')+home+'</div>';
  if(r.status==='error')return '<div class="fm5-box">'+status('Не удалось загрузить набор.')+action('Повторить','detail',id)+home+'</div>';
  if(!r.item)return '<div class="fm5-box">'+status('Набор больше не опубликован.')+home+'</div>';
  return productBody(r.item,id,false);
 }
 function productBody(i,id,draft){
  const price=cost(i);
  const previewControl=(text,label='')=>'<button type="button" class="fm5-btn" disabled'+(label?' aria-label="'+esc(label)+'"':'')+'>'+esc(text)+'</button>';
  const labels=draft?previewControl('Приобрести')+previewControl('В корзину')+(i.coverUrl?previewControl('Превью'):'')+previewControl('♡','Избранное магазина')+previewControl('В магазин'):
   action('В корзину','cart',id)+(i.coverUrl?action('Посмотреть обложку','preview',id):'')+
   action('♡','wish',id,'aria-label="Избранное магазина"')+
   '<a class="fm5-btn" href="#cart" data-fox-cart-link hidden>К корзине →</a>'+home;
  return '<header class="fm5-hero">'+photo(i)+'<div><p class="fm5-tag">'+(draft?'FOXIE STUDIO':'FOXIE STORE')+'</p><h1 tabindex="-1">'+esc(i.title)+'</h1><p>'+esc(designation(i)||type(i))+'</p></div></header>'+
   '<div class="fm5-box boutique-product"><small>ЦИФРОВОЕ ИЗДАНИЕ</small><h2>Об этом издании</h2><p>'+esc(i.description)+'</p><div class="m7-product-facts"><span>Цифровой материал</span><span>'+esc(draft&&i.hasVolume?'Позиций в черновике: '+i.items.length:'Материалов: '+i.items.length)+'</span><span>'+esc(type(i))+'</span>'+(designation(i)?'<span>'+esc(designation(i))+'</span>':'')+'</div><strong>'+price+'</strong><p class="m7-demo-note">'+(draft?'Предпросмотр черновика. Ничего не публикуется.':'Оплата пока недоступна. Ты можешь сохранить набор в корзину. Подписка FOXIE CLUB не включает этот набор.')+'</p>'+
   '<div class="fm5-actions"'+(draft?'':' data-fox-shop-account data-cart-revision="'+esc(i.revision||'')+'"')+'>'+labels+(draft?'':'<span role="status"></span>')+'</div></div>'+
   '<div class="fm5-box"><h2>Что входит в коллекцию</h2><ul>'+i.items.map(x=>'<li>'+esc(name(x))+'</li>').join('')+'</ul>'+
   (draft&&i.hasVolume?'<p>При публикации целый том будет раскрыт в список опубликованных глав.</p>':'')+'</div>';
 }
 function draftCover(value){
  if(typeof value!=='string'||value.length>512)return '';
  if(/^blob:https:\/\/miafan\.ru\/[a-f0-9-]{36}$/i.test(value))return value;
  const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
  return new RegExp('^https://msrbkztfdemgntujpygh[.]supabase[.]co/functions/v1/foxie-studio-art/(?:artworks/'+uuid+'/(?:preview|teaser)|manga/chapters/'+uuid+'/cover/'+uuid+')$').test(value)?value:'';
 }
 function draftPreview(i){
  if(!i||!['art','manga'].includes(i.kind)||!['standard','premium'].includes(i.edition)||typeof i.title!=='string'||
   typeof i.description!=='string'||!Number.isSafeInteger(i.priceMinor)||i.priceMinor<=0||!Array.isArray(i.items)||i.items.length<1||i.items.length>50||
   i.items.some(x=>typeof x!=='string'))return '';
  const row={...i,coverUrl:draftCover(i.coverUrl),items:i.items.map(title=>({title,seriesTitle:null,volumeNumber:null,chapterNumber:null}))};
  return '<div class="fm5-shop fox-set-native-preview"><h4>Карточка на витрине</h4><div class="fm5-grid fm5-list">'+card(row,true)+'</div><h4>Страница набора</h4>'+productBody(row,'',true)+'</div>';
 }

 function paintState(group,item){
  const wish=group.querySelector('[data-fox-native="wish"]'), cart=group.querySelector('[data-fox-native="cart"]');
  if(!wish||!cart)return;
  const link=group.querySelector('[data-fox-cart-link]');
  if(link)link.hidden=item.cartRevision==null;
  cart.disabled=item.status==='unavailable'&&item.cartRevision==null;
  wish.textContent=item.favorite?'♥':'♡';
  wish.setAttribute('aria-pressed',String(item.favorite));
  cart.setAttribute('aria-pressed',String(item.cartRevision!=null));
  cart.textContent=item.cartRevision==null?'В корзину':item.status==='changed'?'Обновить в корзине':'Убрать из корзины';
  if(item.status==='unavailable')cart.textContent=item.cartRevision==null?'Набор недоступен':'Убрать из корзины';
 }
 const serial=new WeakMap(), state=new WeakMap(), reads=new WeakMap();
 async function accountAction(b){
  const account=w.foxieAccount, group=b.closest('[data-fox-shop-account]'), id=b.dataset.id;
  if(!group||!account)return;
  if(!account.isSignedIn()){account.openLogin(b);return;}
  if(serial.has(group))return;
  const field=b.dataset.foxNative==='wish'?'favorite':'cart';
  const notice=group.querySelector('[role="status"]');
  const before=state.get(group);
  if(!before){syncOne(group,true);return;}
  const key={}; reads.delete(group);serial.set(group,key);group.setAttribute('aria-busy','true');
  if(notice)notice.textContent='Сохраняем…';
  try{
   const selected=field==='favorite'?!before.favorite:before.cartRevision==null||before.status==='changed';
   // Submit only the price revision the reader actually saw on this card.
   const revision=Number(group.dataset.cartRevision);
   const response=await account.shopAccountRequest('update',{id,field,selected,expectedRevision:revision});
   if(!group.isConnected||serial.get(group)!==key)return;
   state.set(group,response.item);paintState(group,response.item);
   if(notice)notice.textContent=field==='favorite'?(selected?'Добавлено в избранное.':'Убрано из избранного.'):(selected?'Добавлено в корзину.':'Убрано из корзины.');
   if(field==='cart')void refreshCount();
   w.dispatchEvent(new w.Event('foxie:shop-account-changed'));
  }catch(e){
   if(!group.isConnected||serial.get(group)!==key)return;
   if(notice)notice.textContent=e.code==='SET_CHANGED'?'Набор обновился. Проверьте состав и цену, затем повторите.':e.code==='SET_ARCHIVED'?'Набор снят с витрины.':e.code==='SESSION_REQUIRED'?'Войдите снова и повторите.':'Не удалось сохранить. Повторите.';
   if(e.code==='SET_CHANGED'||e.code==='SET_ARCHIVED'){
    if(e.code==='SET_CHANGED')refreshMessage={id,text:'Состав или цена изменились. Проверь набор и добавь его заново.'};
    data()?.detail(id,true);
   }
   else if(e.code!=='SESSION_REQUIRED')syncOne(group,true,true);
  }finally{if(serial.get(group)===key){serial.delete(group);group.removeAttribute('aria-busy');}}
 }
 const panels=new WeakMap();
 async function cartPanel(host,more=false){
  const a=w.foxieAccount;
  let p=panels.get(host);
  if(!p||!more){p={rows:new Map(),cursor:null,seen:new Set(),busy:false};panels.set(host,p);}
  const paint=(body)=>{if(host.isConnected&&panels.get(host)===p)host.innerHTML=body;};
  if(!a?.isSignedIn()){paint(status('Войди, чтобы увидеть свою корзину.')+action('Войти','account-login'));return;}
  if(p.busy)return;
  p.busy=true;
  const rows=()=>[...p.rows.values()].filter(r=>r.cartRevision!==null);
  const content=()=>rows().length?'<ul class="fm5-lines">'+rows().map(r=>
   '<li><div><strong>'+esc(r.title||'Недоступный набор')+'</strong><small>'+
   (r.status==='changed'?'Состав или цена изменились. Открой набор и подтверди обновление.':
    r.status==='unavailable'?'Снят с витрины.':cost(r))+'</small></div>'+
   (r.status==='unavailable'?'':'<a class="fm5-btn" href="#product-'+esc(r.id)+'">Открыть</a>')+
   action('Убрать','remove-cart',r.id)+'</li>').join('')+'</ul>':status(p.cursor?'На этой странице нет позиций.':'Корзина пуста.');
  if(!more)paint(status('Загружаем корзину…'));
  try{
   const r=await a.shopAccountRequest('list',{after:more?p.cursor:null});
   if(!host.isConnected||panels.get(host)!==p||!a.isSignedIn())return;
   if(!Array.isArray(r.items)||r.items.length>50||r.nextCursor&&p.seen.has(r.nextCursor))throw Error('Invalid account list');
   if(r.nextCursor)p.seen.add(r.nextCursor);
   for(const row of r.items)p.rows.set(row.id,row);
   p.cursor=r.nextCursor;
   const all=rows();
   ++badgeVersion;
   showCount(p.cursor?(all.length?all.length+'+':0):all.length);
   const total=!p.cursor&&all.length&&all.every(x=>!['changed','unavailable'].includes(x.status)&&Number.isSafeInteger(x.priceMinor)&&x.priceMinor>0)
     ?all.reduce((sum,x)=>sum+x.priceMinor,0):null;
   paint('<div class="nc-cart-lines">'+content()+(p.cursor?action('Загрузить ещё','more-cart'):'')+'</div>'+(Number.isSafeInteger(total)?'<aside class="nc-receipt"><h2>Итого</h2><p class="fx5-cart-total"><strong>'+cost({priceMinor:total})+'</strong></p><p>Оплата пока недоступна.</p>'+home+'</aside>':''));
  }catch{paint((more?content():'')+status('Не удалось загрузить корзину.')+action('Повторить',more?'more-cart':'load-cart'));}
  finally{p.busy=false;}
 }
 async function removeCart(b){
  const host=b.closest('[data-fox-shop-cart]');
  const a=w.foxieAccount;
  if(!host||b.disabled)return;
  if(!a?.isSignedIn()){a?.openLogin(b);return;}
  b.disabled=true;
  try{
   await a.shopAccountRequest('update',{id:b.dataset.id,field:'cart',selected:false});
   if(host.isConnected)void cartPanel(host);else void refreshCount();
  }catch{
   if(b.isConnected){b.disabled=false;const notice=b.closest('li')?.querySelector('small');if(notice)notice.textContent='Не удалось убрать набор. Повторите.';}
  }
 }
 function preview(id){
  const i=data()?.detail(id).item;
  return i?.coverUrl?'<h2>'+esc(i.title)+'</h2>'+photo(i,i.title)+'<p>'+esc(i.description)+'</p>':'';
 }
 w.document?.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-fox-native]');if(!b||b.disabled)return;
  switch(b.dataset.foxNative){
   case 'retry-wish':void fetchSaved();break;
   case 'more-wish':void fetchSaved(true);break;
   case 'account-login':w.foxieAccount?.openLogin(b);break;
   case 'load-cart':case 'more-cart':{const host=b.closest('[data-fox-shop-cart]');if(host)void cartPanel(host,b.dataset.foxNative==='more-cart');break;}
   case 'remove-cart':void removeCart(b);break;
   case 'cart':case 'wish':void accountAction(b);break;
   case 'retry':data()?.retry();break;case 'next':data()?.next();break;
   case 'detail':data()?.detail(b.dataset.id,true);break;
   case 'preview':{
    const markup=preview(b.dataset.id);
    if(markup)w.dispatchEvent(new w.CustomEvent('foxie:shop-native-preview',{detail:b.dataset.id}));break;
   }
  }
 });
 const seen=new WeakSet();
 function syncOne(group,force=false,keepNotice=false){
  const id=group?.querySelector('[data-fox-native="cart"]')?.dataset.id;
  if(!id||seen.has(group)&&!force||serial.has(group)&&!force)return;
  seen.add(group);
  const a=w.foxieAccount;
  state.delete(group);reads.delete(group);
  if(!keepNotice)paintState(group,{favorite:false,cartRevision:null});
  const notice=group.querySelector('[role="status"]');if(notice&&!keepNotice)notice.textContent='';
  serial.delete(group);group.removeAttribute('aria-busy');
  if(!a?.isSignedIn())return;
  if(notice&&refreshMessage?.id===id){
   notice.textContent=refreshMessage.text;refreshMessage=null;
  }
  const key={};reads.set(group,key);
  a.shopAccountRequest('read',{id}).then(r=>{
   if(group.isConnected&&reads.get(group)===key&&!serial.has(group)&&a.isSignedIn()){
    state.set(group,r.item);paintState(group,r.item);
   }
  }).catch(()=>{
   if(group.isConnected&&reads.get(group)===key&&notice)notice.textContent='Не удалось загрузить состояние. Нажмите ещё раз.';
  });
 }
 function sync(force=false,keepNotice=false){
  for(const group of w.document?.querySelectorAll('[data-fox-shop-account]')||[])syncOne(group,force,keepNotice);
 }
 if(w.document?.querySelector&&w.MutationObserver){
  const seenCarts=new WeakSet();
  function syncCart(force=false){
   const host=w.document.querySelector('[data-fox-shop-cart]');
   if(host&&(force||!seenCarts.has(host))){seenCarts.add(host);void cartPanel(host);}
  }
  let pending=false;
  new w.MutationObserver(()=>{
   if(!pending){pending=true;w.queueMicrotask(()=>{pending=false;sync();syncCart();});}
  }).observe(w.document.getElementById('app')||w.document.body,{childList:true,subtree:true});
  function updateHeader(){
   if(w.document.querySelector('[data-fox-shop-cart]')){
    ++badgeVersion;showCount(0);syncCart(true);
   }else void refreshCount();
  }
  w.addEventListener('foxie:feed-account-change',()=>{refreshMessage=null;sync(true);updateHeader();resetSaved();});
  w.addEventListener('hashchange',()=>{refreshMessage=null;});
  w.addEventListener('foxie:shop-account-changed',resetSaved);
  w.addEventListener('foxie:shop-sets-changed',resetSaved);
  sync();updateHeader();
 }
 return Object.freeze({results,product,preview,draftPreview});
});
