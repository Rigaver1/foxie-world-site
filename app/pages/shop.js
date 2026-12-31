function foxShopPage() {
  const f = foxShopFilters, originals = foxShopEntries();
  const addSection = (ref,title,subtitle,items) => `<section class="fxsection" data-ref="${ref}">${fxHead(title,subtitle)}${items.length?`<div class="fox-shop-cards">${items.map(foxShopCard).join('')}</div>`:'<p class="empty">Пока нет материалов в этой подборке.</p>'}</section>`;
  const available = originals.filter(item=>foxShopType(item)!=='Клубные');
  const fresh = [...available].filter(item=>fx43Date(item)>0).sort((a,b)=>fx43Date(b)-fx43Date(a)).slice(0,5);
  const counts=foxCommerceRepository.soldCounts();
  const sold = available.map(item=>[item,counts.get(item.id)||0]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([item])=>item);
  const buyable = foxShopQuote(available.map(item=>item.id)).items;
  const recommended = buyable.slice(0,3);
  const gifts = available.filter(item=>item.type==='Подарочный набор'||item.gift===true).slice(0,3);
  const bundle = buyable.slice(0,3), quote=foxShopQuote(bundle.map(item=>item.id));
  return fxShell(fxHero(5,'МАГАЗИН','Цифровой бутик FOXIE. Иллюстрации, манга, артбуки, обои и коллекции.',`<div class="fox-shop-hero-perks">${[['image','Авторские работы'],['book','Цифровые издания'],['crown','FOXIE CLUB'],['bag','Тестовая оплата']].map(([icon,label])=>`<span>${I(icon)}${label}</span>`).join('')}</div>`,'FOXIE STUDIO × MIDNIGHT').replace('class="fxhero"','class="fxhero" data-ref="V6-02"'),`<div class="fox-shop">
    <div class="fxshopcats" data-ref="V6-03">${foxShopCategories.map(([name,icon,art])=>`<button class="${f.category===name?'active':''}" aria-pressed="${f.category===name}" data-fox-shop-filter="категория:${name}" onclick="foxShopSet('category','${name}')">${art?img(V3[art]):''}${I(icon)}<span>${name}</span></button>`).join('')}</div>
    <div class="fxbar fox-shop-filters" data-ref="V6-04"><input aria-label="Поиск по магазину" placeholder="Поиск по магазину" data-fox-shop-filter="query" value="${esc(f.query)}" oninput="foxShopSet('query',this.value)">
    ${foxShopSelect('hero','Героиня',['Все',...foxListMap(h=>h[0])])}${foxShopSelect('price','Цена',['Любая','До 500 ₽','Дороже 500 ₽'])}${foxShopSelect('access','Доступ',['Все','Клубные','Купленные','Избранное'])}
    ${foxShopSelect('sort','Порядок',['Рекомендуемые','Новинки','Сначала дешевле','Сначала дороже'])}<button class="filter" data-fox-shop-filter="layout" onclick="foxShopSet('layout','${f.layout==='grid'?'list':'grid'}')">${f.layout==='grid'?'Список':'Сетка'}</button><button class="link" data-fox-shop-filter="reset" ${foxShopHasFilter()?'':'hidden'} onclick="foxShopReset()">Сбросить фильтры</button></div>
    <div class="fox-shop-top"><div><section data-ref="V6-05">${fxHead('Рекомендуемое','Тестовые цены и цифровые материалы')}<div id="fox-shop-list">${foxShopResults()}</div></section>
    <section class="fox-shop-banner fxpanel" data-ref="V6-07">${img(typeof foxStudioDesignAsset==='function'?foxStudioDesignAsset('shop.collection',V3.collection):V3.collection)}<div><h2>Цифровая коллекция FOXIE</h2><p>Подборка материалов из текущего каталога.</p>${bundle.length?`<button class="btn" onclick="foxShopBundle()">Посмотреть состав →</button>`:''}</div></section></div><div data-ref="V6-06">${foxShopMini()}</div></div>
    <div class="fxfeatureline" data-ref="V6-08">${[['bag','Тестовая покупка'],['book','Цифровые издания'],['image','Иллюстрации FOXIE'],['heart','Личная библиотека']].map(([icon,label])=>`<div class="fxpanel">${I(icon)} <strong>${label}</strong></div>`).join('')}</div>
    ${addSection('V6-09','Новые поступления','Опубликованные товары с датой релиза',fresh)}
    <div class="fox-shop-double">${addSection('V6-10','Бестселлеры','По завершённым тестовым заказам',sold)}${addSection('V6-11','Рекомендовано для вас','Материалы, которых ещё нет в покупках',recommended)}</div>
    <div class="fox-shop-double"><section class="fxpanel" data-ref="V6-12"><h2>Ваша коллекция FOXIE</h2><p>${available.filter(item=>isOwned(item.id)).length} из ${available.length} материалов текущего каталога</p><progress value="${available.filter(item=>isOwned(item.id)).length}" max="${available.length||1}"></progress><button class="btn outline" onclick="foxShopOpenLibrary()">Моя библиотека</button></section>
    ${addSection('V6-13','Подарочные наборы','Подборки, отмеченные студией как подарочные',gifts)}</div>
    <section class="fox-shop-banner fxpanel" data-ref="V6-14">${img(typeof foxStudioDesignAsset==='function'?foxStudioDesignAsset('shop.upsell',A.group):A.group)}
    <div><h2>Дополните коллекцию</h2><p>${bundle.length?'Работы, которых пока нет в вашей библиотеке.':'Все доступные работы уже в вашей библиотеке.'}</p>
    <div class="fox-shop-upsell">${bundle.map(item=>`<button class="fxpanel" onclick="${openRecord(item)}">${img(foxShopPoster(item),item.title)}<span>${esc(item.title)}</span><b>${foxMoney(foxKopecks(item.price))}</b></button>`).join('')}</div></div>
    <div>${bundle.length?`<p>Итого <strong>${foxMoney(quote.total)}</strong></p><button class="btn" onclick="foxShopBundle()">Открыть подборку →</button>`:''}</div></section></div>`);
}
;

/* Mobile presentation of the original quote, entitlement and local order repositories. */
(() => {
  'use strict';
  const active=()=>true;
  const f={...foxShopDefaults}; const mix=new Set(); let quick='all', maisonAll=false; let dialog, flow, restore=null, busyCart=false;
  const button=(text,act,id='',extra='')=>`<button type="button" class="fm5-btn" data-m5="${act}" data-id="${esc(id)}" ${extra}>${esc(text)}</button>`;
  const actionLink=(text,route)=>`<a class="fm5-btn" href="#${esc(route)}">${esc(text)}</a>`;
  const safeImg=src=>typeof src==='string'&&(/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,/i.test(src)||/^blob:/i.test(src));
  const photo=(src,title='')=>safeImg(src)?`<img loading="lazy" src="${esc(src)}" alt="${esc(title)}">`:'';
  const cash=n=>foxMoney(n);
  const access=i=>foxEntitlement(i);
  const label=i=>access(i).basis==='club'?tierFor(i):cash(foxKopecks(i.price));
  const rowStatus=s=>foxOrderStateLabel[s]||foxOrderStateLabel.paid;
  const heading=(title,subtitle='',img='',tag='FOXIE STUDIO')=>`<header class="fm5-hero">${photo(img)}<div><p class="fm5-tag">${esc(tag)}</p><h1 tabindex="-1">${esc(title)}</h1>${subtitle?`<p>${esc(subtitle)}</p>`:''}</div></header>`;
  const shell=html=>`<section class="fm5-commerce">${html}</section>`;
  const status=()=>'<p class="fm5-status" data-m5-status role="status"></p>';
  function notice(message,scope=document){const n=scope.querySelector('[data-m5-status]');if(n)n.textContent=message;}
  const key=i=>i.id;
  function shopPoster(i){
    const r=access(i);
    if(recordKind(i)==='chapters')return window.fmMobilePosters.chapter(i)||A.shop5;
    return foxShopPoster(i,r);
  }
  function shelfRow(item){
    return `<li><a href="#product-${esc(item.id)}">${esc(item.title)}</a><small>${esc(label(item))}</small></li>`;
  }
  const subShelf=(title,rows,empty)=>`<section class="fm5-box"><h2>${esc(title)}</h2>${rows.length?`<ul class="fm5-lines">${rows.map(shelfRow).join('')}</ul>`:`<p>${esc(empty)}</p>`}</section>`;
  function collections(){
    const catalog=foxShopEntries().filter(i=>foxShopType(i)!=='Клубные');
    const eligible=catalog.filter(i=>!foxCartItem(i.id).reason);
    const fresh=catalog.filter(i=>fx43Date(i)>0).sort((a,b)=>fx43Date(b)-fx43Date(a)).slice(0,3);
    const counts=foxCommerceRepository.soldCounts();
    const best=catalog.filter(i=>counts.get(i.id)>0).sort((a,b)=>counts.get(b.id)-counts.get(a.id)).slice(0,3);
    const gifts=catalog.filter(i=>i.gift===true||i.type==='Подарочный набор').slice(0,3);
    const owned=catalog.filter(i=>isOwned(i.id)).length;
    return `<section class="fm5-box boutique-values"><h2>Искусство в вашей библиотеке</h2><p>Авторские работы FOXIE Studio · Цифровые издания · Коллекции любимых героинь · Удобный доступ к приобретённым материалам</p></section>`
      +subShelf('Новые поступления',fresh,'Пока нет публикаций с датой релиза.')
      +(best.length?subShelf('Популярные издания',best,''):'')
      +subShelf('Рекомендовано для вас',eligible.slice(0,3),'Нет доступных новых материалов.')
      +`<section class="fm5-box"><h2>Ваша коллекция FOXIE</h2><p>${owned} из ${catalog.length} материалов текущего каталога</p><progress aria-label="Материалы в коллекции" value="${owned}" max="${catalog.length||1}"></progress> ${button('Моя библиотека','library')}</section>`
      +(gifts.length?subShelf('Подарочные наборы',gifts,''):'')
      +subShelf('Дополните коллекцию',eligible.slice(3,6),'Других доступных материалов пока нет.');
  }
  const format=i=>[i.format,i.resolution].filter(x=>typeof x==='string'||typeof x==='number').join(' · ');
  function card(i){
    const id=key(i), type=foxShopType(i), owned=isOwned(id);
    return `<article class="fm5-card maison-card"><a class="fm5-cover" href="#product-${esc(id)}" aria-label="Открыть ${esc(i.title)}">${photo(shopPoster(i),i.title)}</a><a class="fm5-card-body" href="#product-${esc(id)}"><span class="maison-edition">${type==='Коллекции'||type==='Артбуки'?'COLLECTOR EDITION':'FOXIE ORIGINAL'}</span><h3>${esc(i.title)}</h3><small>${esc(type==='Артбуки'?'Цифровой артбук':type==='Коллекции'?'Авторская коллекция':type)}</small><strong>${esc(owned?'В библиотеке':label(i))}</strong></a></article>`;
  }
  function cta(i,listing=false){
    const id=i.id,r=access(i),row=foxCartItem(id);
    if(r.unlocked&&r.state==='owned')return listing?actionLink('Открыть','product-'+id):recordKind(i)==='products'?'':button('Открыть материал','view',id);
    if(r.basis==='club')return actionLink('FOXIE CLUB','club')+(listing?'':recordKind(i)==='products'?'':button('Превью','view',id));
    if(row.reason)return `<small>${esc(foxCartMessages[row.reason]||'Не продаётся отдельно.')}</small>`;
    if(listing)return S.cart.includes(id)?actionLink('В корзине','cart'):button('В корзину','add',id);
    return `${button('Приобрести','buy',id)}${S.cart.includes(id)?actionLink('В корзине','cart'):button('В корзину','add',id)}`;
  }
  const opts=(key,label,values)=>`<label>${label}<select data-m5-filter="${key}">${values.map(v=>`<option${f[key]===v?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
  const serverMode=()=>foxPublicServerOnly||window.foxieStudioPublic?.shopSetsActive?.()===true;
  function results(){
    if(serverMode())return window.foxieShopNative?.results({filters:f,quick,heroes:[...mix],showAll:maisonAll})||'<p class="fm5-empty" role="status">Загружаем наборы…</p>';
    let hits=foxShopHits(f); if(mix.size)hits=hits.filter(i=>[...mix].some(n=>foxShopMatchesHero(i,n))); if(quick==='fresh')hits.sort((a,b)=>fx43Date(b)-fx43Date(a)); if(quick==='sets')hits=hits.filter(i=>foxShopType(i)==='Коллекции'); if(quick==='wish')hits=hits.filter(i=>(S.wishlist||[]).includes(i.id)); if(quick==='you')hits=hits.filter(i=>!isOwned(i.id));
    if(!maisonAll&&quick==='all'&&!mix.size&&Object.keys(foxShopDefaults).every(k=>k==='layout'||f[k]===foxShopDefaults[k]))hits=hits.slice(0,2); return hits.length?`<div class="fm5-grid ${f.layout==='list'?'fm5-list':''}">${hits.map(card).join('')}</div>`:'<p class="fm5-empty">Товары по этим фильтрам не найдены.</p>';
  }
  function cartSummary(){if(serverMode())return actionLink('Корзина','cart');return actionLink(`Корзина · ${S.cart.length} · ${cash(foxShopQuote().total)}`,'cart');}
  function shop(){
    return `<section class="fm5-commerce maison-store" ${serverMode()?'data-fx5-shop':''}><div class="maison-top"><h1 tabindex="-1"><span class="foxie-brand-mark" aria-hidden="true"></span> FOXIE STORE</h1><div>${button('⌕','maison-search','','aria-label="Поиск"')}${button('♡','maison-wish','','aria-label="Избранное"')}</div></div>
    <header class="maison-hero">${photo(foxStudioDesignAsset('shop.hero',V3.banner5),'FOXIE Studio').replace('<img ','<img data-fui-image="shop.hero" ').replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><span>ЦИФРОВЫЕ КОЛЛЕКЦИИ</span><h2>Искусство, которое остаётся с тобой</h2><p>Авторские иллюстрации, манга и цифровые коллекции любимых героинь.</p>${button('Смотреть коллекции →','maison-explore')}</div></header>
    <div class="maison-searchbar">${I('search')}<input data-m5-filter="query" type="search" value="${esc(f.query)}" placeholder="Поиск по магазину" aria-label="Поиск по магазину">${button('☷','maison-filters','','aria-label="Фильтры и сортировка"')}</div>
    <nav class="maison-categories" aria-label="Категории">${(serverMode()?[['Все','Все коллекции','layers'],['Иллюстрации','Иллюстрации','image'],['Манга','Манга','book']]:[['Иллюстрации','Арты','image'],['Манга','Манга','book'],['Артбуки','Артбуки','book'],['Коллекции','Наборы','layers']]).map(([k,n,ic])=>`<button class="fm5-btn" data-m5="cat" data-id="${k}" aria-pressed="${f.category===k}">${I(ic)}<span>${n}</span></button>`).join('')}</nav>
    <details class="maison-filters fm5-box"><summary>Настройки каталога</summary><nav class="boutique-quick">${(serverMode()?[['all','Все коллекции'],['wish','Избранное']]:[['all','Всё'],['fresh','Новинки'],['you','Для вас'],['sets','Коллекции'],['wish','Избранное']]).map(([k,n])=>button(n,'quick',k,`aria-pressed="${quick===k}"`)).join('')}</nav><div class="boutique-heroes">${foxListMap((h,i)=>`<button type="button" data-m5="mix" data-id="${esc(h[0])}" aria-pressed="${mix.has(h[0])}">${photo(V3['char'+i],h[0])}<span>${esc(h[0])}</span></button>`).join('')}${button('Все','mix-reset')}</div><nav class="fm5-tabs">${foxShopCategories.filter(([name])=>!serverMode()||['Все','Иллюстрации','Манга'].includes(name)).map(([name])=>button(name,'cat',name,`aria-pressed="${name===f.category}"`)).join('')}</nav><div class="fm5-filters">${opts('hero','Героиня',['Все',...foxListMap(h=>h[0])])}${opts('price','Цена',['Любая','До 500 ₽','Дороже 500 ₽'])}${opts('access','Доступ',serverMode()?['Все','Избранное']:['Все','Купленные','Избранное','Клубные'])}${opts('sort','Сортировка',['Рекомендуемые','Новинки','Сначала дешевле','Сначала дороже'])}</div><div class="fm5-actions">${button('Плитки','layout','grid',`aria-pressed="${f.layout==='grid'}"`)}${button('Список','layout','list',`aria-pressed="${f.layout==='list'}"`)}${button('Сбросить','reset')}</div></details>
    ${serverMode()?'<p class="fx5-shop-note">Коллекции покупают отдельно от FOXIE CLUB. Пока оплату не подключили, наборы можно посмотреть и сохранить в корзину.</p>':''}
    <section class="maison-catalog" tabindex="-1"><div class="maison-sectionhead"><h2 data-maison-title>${quick==='wish'?'Избранное':f.category!=='Все'?esc(f.category):maisonAll||f.query||quick!=='all'||mix.size?'Все коллекции':serverMode()?'Коллекции FOXIE':'Избранное студией'}</h2>${button('Смотреть всё →','maison-all')}</div>${status()}<div data-m5-results>${results()}</div></section>
    ${foxClubPremiumCard('shop')}<div class="maison-footer"><div data-m5-cart-summary>${cartSummary()}</div>${button('Моя библиотека','library')}${serverMode()?'':actionLink('История заказов','fox-orders')}</div></section>`;
  }
  function product(id){
    if(serverMode()&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)&&!byId(id))return shell(window.foxieShopNative?.product(id)||'<div class="fm5-box" role="status">Загружаем набор…</div>');
    const i=byId(id);
    if(serverMode()&&!isOwned(id))return shell(heading('Материал недоступен')+actionLink('В магазин','shop'));
    if(!i||!foxPublic(i)&&!isOwned(id))return shell(heading('Материал недоступен')+actionLink('В магазин','shop'));
    const pinned=isOwned(id)?foxOwnedProductSnapshot(id):null, bundle=foxBundleComposition(i);
    const included=pinned? pinned.included||[] : bundle?.parts||[];
    const terms=pinned?pinned.terms:i.bundleTerms;
    const files=Array.isArray(pinned?.assets)?pinned.assets:[];
    const blurb=recordKind(i)==='chapters'&&i.spoiler?'Описание содержит спойлеры.':i.desc||'';
    const q=foxShopQuote([id]);
    const related=!foxPublic(i)?[]:foxShopEntries().filter(x=>x.id!==id&&foxShopType(x)===foxShopType(i)).slice(0,3);
    const fileList=files.length?`<ul>${files.map((file,n)=>`<li><strong>${esc(file.name)}</strong> · ${esc(foxOrderFileMeta(file))} ${button('Скачать','file',id,`data-index="${n}"`)}</li>`).join('')}</ul>`:pinned?'<p>В момент этой тестовой покупки файлы не были добавлены.</p>':'';
    return shell(heading(pinned?.title||i.title,access(i).label,shopPoster(i))+`<div class="fm5-box boutique-product"><small>FOXIE ORIGINAL EDITION</small><h2>Об издании</h2><p>${esc(blurb)}</p><div class="m7-product-facts"><span>${I('image')} Цифровой материал</span>${format(i)?`<span>${esc(format(i))}</span>`:''}${included.length?`<span>${I('layers')} Материалов: ${included.length}</span>`:''}<span>${I(isOwned(id)?'check':'lock')} ${esc(access(i).label)}</span></div><strong>${esc(isOwned(id)?'В библиотеке':label(i))}</strong><p class="m7-demo-note">Тестовый режим: реальная оплата не производится.</p>
    <div class="fm5-actions">${cta(i)}${!access(i).unlocked&&access(i).basis==='paid'&&recordKind(i)!=='products'?button('Превью','view',id):''}${button('♡','wish',id,`aria-label="В избранное магазина" aria-pressed="${(S.wishlist||[]).includes(id)}"`)}${actionLink('В магазин','shop')}</div>${q.discount?`<p>Со скидкой: <strong>${cash(q.total)}</strong></p>`:''}${status()}</div>
    ${included.length||bundle?.invalid?`<div class="fm5-box"><h2>Состав набора</h2>${bundle?.invalid&&!pinned?'<p>Состав сейчас недоступен.</p>':`<ul>${included.map(x=>`<li>${esc(x.title)}${isOwned(x.id)?` · ${button('Открыть','view',x.id)}`:''}</li>`).join('')}</ul>`}</div>`:''}
    ${terms?`<div class="fm5-box"><h2>Условия</h2><p>${esc(terms)}</p></div>`:''}
    ${fileList?`<div class="fm5-box"><h2>Файлы из заказа</h2>${fileList}</div>`:''}${subShelf('Похожие материалы',related,'Нет похожих материалов.')}`);
  }
  function items(q,allowRemove=false){
    return `<ul class="fm5-lines">${q.items.map(i=>`<li>${allowRemove?photo(shopPoster(i)):''}<div><strong>${esc(i.title)}</strong><small>${esc(label(i))}</small>${foxBundleComposition(i)?.parts.length?`<small>${esc(foxBundleComposition(i).parts.map(p=>p.title).join(', '))}</small>`:''}</div>${allowRemove?button('Убрать','remove',i.id,`aria-label="Убрать ${esc(i.title)}"`):''}</li>`).join('')}
    ${q.skipped.map(row=>`<li><div><strong>${esc(byId(row.id)?.title||'Недоступная позиция')}</strong><small>${esc(foxCartMessages[row.reason]||'Недоступно')}</small></div>${allowRemove?button('Убрать','remove',row.id):''}</li>`).join('')}</ul>`;
  }
  function cart(){
    if(serverMode())return shell(heading('Корзина','Здесь хранятся выбранные наборы. Оплата пока недоступна.')+'<section class="fm5-box" data-fox-shop-cart><p role="status">Загружаем корзину…</p></section><div class="fm5-actions">'+actionLink('Продолжить покупки','shop')+'</div>');
    const q=foxShopQuote();
    return shell(heading('Корзина','Тестовое оформление · деньги не списываются','','FOXIE COMMERCE / ДЕМО')+`<div class="fm5-box">${S.cart.length?items(q,true):'<p class="fm5-empty">Корзина пуста.</p>'}${foxShopTotals(q)}
    <form class="fm5-promo"><label>Промокод <input name="code" autocomplete="off" value="${esc(foxShopPromo)}"></label><button class="fm5-btn">Применить</button>${foxShopPromo?button('Убрать код','clear-promo'):''}</form>${status()}
    <div class="fm5-actions">${button('К тестовому оформлению','checkout','',` ${q.items.length?'':'disabled'}`)}${actionLink('В магазин','shop')}${actionLink('История заказов','fox-orders')}</div></div>`);
  }
  const day=s=>{const d=new Date(s);return !s||isNaN(d.getTime())?'':d.toLocaleString('ru-RU');};
  function orders(id){
    if(!id){
      const rows=foxCommerceRepository.history();
      return shell(heading('Тестовые заказы','История локальных покупок')+`<div class="fm5-box">${rows.length?`<ul class="fm5-lines">${rows.map(o=>`<li><div><strong>${esc(rowStatus(o.status))}</strong><small>${esc(day(o.date))} · ${cash(o.totalKopecks??foxKopecks(o.total||0))}</small></div>${actionLink('Открыть','fox-order-'+o.id)}</li>`).join('')}</ul>`:'<p>Заказов пока нет.</p>'}${actionLink('В магазин','shop')}</div>`);
    }
    const o=foxCommerceRepository.getOrder(id);
    if(!o)return shell(heading('Заказ не найден')+actionLink('К заказам','fox-orders'));
    return shell(heading('Тестовый заказ',rowStatus(o.status))+`<div class="fm5-box"><p>${esc(day(o.date))}</p><strong>${cash(o.totalKopecks??foxKopecks(o.total||0))}</strong>
    <ul class="fm5-lines">${(o.items||[]).map(i=>`<li><div><strong>${esc(i.title)}</strong><small>${esc(money(i.price))}</small></div>${isOwned(i.id)?button('Открыть','view',i.id):''}</li>`).join('')}</ul>
    ${o.coveredByOrderId?'<p>Материалы уже получены по другому тестовому заказу.</p>':''}
    ${o.refundNote?`<p>${esc(o.refundNote)}</p>`:''}
    ${o.status==='pending'?button('Отменить ожидающий заказ','cancel-order',o.id):''}${status()}${actionLink('К заказам','fox-orders')}</div>`);
  }
  function refresh(){
    const list=document.querySelector('[data-m5-results]');if(list)list.innerHTML=results();const title=document.querySelector('[data-maison-title]');if(title)title.textContent=quick==='wish'?'Избранное':f.category!=='Все'?f.category:maisonAll||f.query||quick!=='all'||mix.size?'Все коллекции':serverMode()?'Коллекции FOXIE':'Избранное студией';
    const summary=document.querySelector('[data-m5-cart-summary]');if(summary)summary.innerHTML=cartSummary();
  }
  function dialogNode(){
    if(dialog)return dialog;
    dialog=document.createElement('dialog');dialog.className='fm5-checkout';dialog.setAttribute('aria-labelledby','fm5-order-title');
    dialog.addEventListener('cancel',e=>{e.preventDefault();if(!flow?.busy)dismiss();});
    document.body.append(dialog);return dialog;
  }
  function checkout(ids,source=document.activeElement,onPaid,origin='direct'){
    if(serverMode()||!active()||flow)return false;
    const q=foxShopQuote(ids);
    if(!q.items.length){const m=foxCartMessages[q.skipped[0]?.reason]||'Нет доступных позиций для оформления.';toast(m);return false;}
    flow={intent:{...foxCommerceRepository.createOrder(q,origin),origin},q,busy:false,source,onPaid,path:route(),paid:false};
    const el=dialogNode();el.innerHTML=checkoutMarkup(flow);el.showModal();
    history.pushState({...history.state,fm5Checkout:true},'',location.href);
    document.documentElement.classList.add('fm5-checkout-open');
    el.querySelector('h2').focus();return true;
  }
  function checkoutMarkup(x){
    return `<div class="fm5-check-head"><h2 id="fm5-order-title" tabindex="-1">Проверка заказа</h2>${button('Закрыть','dismiss')}</div>
    <p class="m7-demo-note">${I('lock')} Тестовая покупка. Деньги не списываются. Данные карты не нужны.</p>
    ${items(x.q)}${foxShopTotals(x.q)}<p class="fm5-status" role="status" data-m5-status>${x.intent.status==='pending'?'Ожидает подтверждения. Доступ пока не открыт.':x.intent.changed?'Состав или скидка изменились. Проверьте новый итог.':''}</p>
    <div class="fm5-actions">${button('Подтвердить тестовую покупку','payment','paid','data-primary')}${button('Отмена','payment','cancelled')}</div>
    <details><summary>Тестовые сценарии</summary><div class="fm5-actions">${button('Симулировать отказ','payment','failed')}${button('Симулировать ожидание','payment','pending')}</div></details>`;
  }
  function close(){
    if(!flow)return;
    const old=flow;flow=null;
    dialog?.close();dialog?.replaceChildren();document.documentElement.classList.remove('fm5-checkout-open');
    const next=restore;restore=null;
    if(next&&route()===old.path){next();return;}
    if(route()!==old.path)return;
    if(old.paid&&old.onPaid)old.onPaid();
    else if(old.paid)render(false);
    if(old.source?.isConnected)old.source.focus({preventScroll:true});
    else if(old.paid&&!old.onPaid)document.querySelector('.fm5-hero h1')?.focus({preventScroll:true});
  }
  function dismiss(next){
    if(!flow||flow.busy)return;
    restore=next||null;
    if(history.state?.fm5Checkout)history.back();else close();
  }
  addEventListener('popstate',e=>{
    if(flow&&!e.state?.fm5Checkout)close();
    else if(!flow&&e.state?.fm5Checkout)history.replaceState({...e.state,fm5Checkout:null},'',location.href);
  });
  addEventListener('hashchange',()=>{if(flow&&flow.path!==route())close();});
  matchMedia('(max-width: 940px)').addEventListener('change',()=>{if(!active()&&flow){history.replaceState({...history.state,fm5Checkout:null},'',location.href);close();}});
  async function simulate(kind){
    const x=flow;if(!x||x.busy||x.paid)return;
    if(kind==='cancelled'&&x.intent.status==='draft'){dismiss();return;}
    x.busy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);
    try{
      const out=await foxCommerceRepository.simulatePayment(x.intent,kind);
      if(out.order?.status==='paid')updateCart();
      if(flow!==x)return;
      if(out.error||out.duplicate){notice(out.error==='storage'?'Не удалось сохранить заказ. Корзина и доступ не изменились.':out.error==='quote'?'Сумма или состав изменились. Откройте оформление заново.':'Этот заказ уже закрыт.',dialog);return;}
      if(!out.order){notice('Состояние заказа не изменилось.',dialog);return;}
      x.intent.status=out.order.status;
      if(kind==='cancelled'){x.busy=false;dismiss();return;}
      if(kind!=='paid'){notice(kind==='failed'?'Тестовая оплата отклонена. Корзина сохранена.':'Заказ ожидает подтверждения. Доступ пока не открыт.',dialog);return;}
      x.paid=true;
      dialog.innerHTML=`<div class="fm5-success"><p class="fm5-tag">✓ Материал открыт</p><h2 id="fm5-order-title" tabindex="-1">Тестовая покупка завершена</h2><p role="status">В вашей коллекции. Деньги не списаны.</p><p>Итого · ${cash(out.quote.total)}</p>
      <div class="fm5-actions">${button('Вернуться','dismiss','', 'data-primary')}${!x.onPaid?button('Моя библиотека','paid-library')+button('К заказу','paid-order',out.order.id):''}</div></div>`;
      dialog.querySelector('h2').focus();
    }finally{
      x.busy=false;if(flow===x)dialog.querySelectorAll('button').forEach(b=>b.disabled=false);
    }
  }
  function view(id){
    const i=byId(id);if(!i||!foxPublic(i)&&!isOwned(id))return;
    const kind=recordKind(i);
    if(kind==='arts')window.fm2Gallery?.view(id,[id],document.activeElement);
    else if(kind==='chapters')window.fm4Reader?.start(id);
    else go('product-'+id);
  }
  function rerender(action,id,y){
    render(false);scrollTo(0,y);
    [...document.querySelectorAll('[data-m5]')].find(b=>b.dataset.m5===action&&b.dataset.id===id)?.focus({preventScroll:true});
  }
  async function changeCart(b,id,remove){
    if(busyCart)return;
    busyCart=true;b.disabled=true;const path=route(),y=scrollY;
    let why;
    try{
      const saved=await commitV4(()=>{
        if(remove){S.cart=S.cart.filter(v=>v!==id);return;}
        const row=foxCartItem(id);
        why=row.reason||(S.cart.includes(id)?'duplicate':foxBundleCartOverlap(row.item)?'bundleOverlap':'');
        if(!why)S.cart.push(id);
      });
      updateCart();if(route()!==path)return;
      if(!saved||why){notice(saved?(foxCartMessages[why]||'Недоступно.'):'Не удалось сохранить корзину.');return;}
      rerender(b.dataset.m5,id,y);
      if(remove&&!document.querySelector('[data-m5=remove][data-id="'+CSS.escape(id)+'"]'))
        (document.querySelector('[data-m5=remove]')||document.querySelector('.fm5-promo input'))?.focus({preventScroll:true});
      notice(remove?'Позиция удалена.':'Добавлено в корзину.');
    } finally {busyCart=false;if(b.isConnected)b.disabled=false;}
  }
  function promo(value){
    const code=value.trim().toUpperCase();
    if(code&&code!==foxPromo.code){notice('Промокод не найден.');return;}
    foxShopPromo=code;
    try{if(code)sessionStorage.setItem(foxShopPromoKey,code);else sessionStorage.removeItem(foxShopPromoKey);}catch(_){}
    const y=scrollY;render(false);scrollTo(0,y);
    notice(code?'Тестовый промокод применён.':'Промокод убран.');
    document.querySelector('.fm5-promo input')?.focus({preventScroll:true});
  }
  document.addEventListener('input',e=>{
    if(active()&&e.target.matches('.fm5-commerce input[data-m5-filter="query"]')){f.query=e.target.value;refresh();}
  });
  document.addEventListener('change',e=>{
    if(active()&&e.target.matches('.fm5-commerce select[data-m5-filter]')){f[e.target.dataset.m5Filter]=e.target.value;if(e.target.dataset.m5Filter==='hero'){mix.clear();document.querySelectorAll('.boutique-heroes [data-m5=mix]').forEach(x=>x.setAttribute('aria-pressed','false'));}refresh();}
  });
  document.addEventListener('submit',e=>{
    if(active()&&e.target.matches('.fm5-promo')){e.preventDefault();promo(String(new FormData(e.target).get('code')||''));}
  });
  document.addEventListener('click',async e=>{
    const b=e.target.closest('.fm5-commerce [data-m5],.fm5-checkout [data-m5]');if(!active()||!b)return;
    const id=b.dataset.id,k=b.dataset.m5;
    if(k.startsWith('maison-')){const store=b.closest('.maison-store');if(!store)return;const cat=store.querySelector('.maison-catalog');if(k==='maison-search'){store.querySelector('input[type=search]')?.focus();return;}if(k==='maison-filters'){const d=store.querySelector('.maison-filters');d.open=!d.open;return;}if(k==='maison-wish'||k==='maison-all'||k==='maison-explore'){Object.assign(f,{...foxShopDefaults,layout:f.layout});mix.clear();quick=k==='maison-wish'?'wish':'all';maisonAll=true;render(false);document.querySelector('.maison-catalog')?.scrollIntoView({block:'start'});return;}}

    if(k==='quick'||k==='mix'||k==='mix-reset'){if(k==='quick')quick=id;else if(k==='mix'){mix.has(id)?mix.delete(id):mix.add(id);f.hero='Все';}else mix.clear();document.querySelectorAll('.boutique-quick [data-m5=quick]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id===quick)));document.querySelectorAll('.boutique-heroes [data-m5=mix]').forEach(x=>x.setAttribute('aria-pressed',String(mix.has(x.dataset.id))));const sel=document.querySelector('[data-m5-filter=hero]');if(sel&&k==='mix')sel.value='Все';refresh();}
    else if(k==='dismiss')dismiss();
    else if(k==='paid-order')dismiss(()=>go('fox-order-'+id));
    else if(k==='paid-library')dismiss(()=>window.fm6Profile?.active()?go('profile-library'):foxShopOpenLibrary());
    else if(k==='payment')await simulate(id);
    else if(k==='checkout')checkout(S.cart,b,undefined,'cart');
    else if(k==='buy')checkout([id],b);
    else if(k==='file')foxOwnedDownload(id,Number(b.dataset.index));
    else if(k==='view')view(id);
    else if(k==='library')window.fm6Profile?.active()?go('profile-library'):foxShopOpenLibrary();
    else if(k==='add'||k==='remove')await changeCart(b,id,k==='remove');
    else if(k==='clear-promo')promo('');
    else if(k==='cancel-order'){
      b.disabled=true;
      try{
        const o=foxCommerceRepository.getOrder(id);
        if(o?.status!=='pending')return;
        const out=await foxCommerceRepository.simulatePayment({...o,ids:o.itemIds},'cancelled');
        if(route()!=='fox-order-'+id)return;
        if(out.order?.status==='cancelled'){render(false);document.querySelector('.fm5-hero h1')?.focus();}
        else notice('Отмена не сохранена. Попробуйте ещё раз.');
      }finally{if(b.isConnected)b.disabled=false;}
    }
    else if(k==='wish'){
      const path=route(),y=scrollY;b.disabled=true;
      try{
        const ok=await commitV4(()=>{if(!foxPublic(byId(id)))return;const saved=S.wishlist||[];S.wishlist=saved.includes(id)?saved.filter(v=>v!==id):[...saved,id];});
        if(route()!==path)return;
        if(!ok){notice('Не удалось сохранить список желаний.');return;}
        rerender(k,id,y);
      }finally{if(b.isConnected)b.disabled=false;}
    }else if(k==='cat'||k==='layout'||k==='reset'){
      if(k==='reset'){Object.assign(f,{...foxShopDefaults,layout:f.layout});mix.clear();quick='all';maisonAll=false;document.querySelectorAll('.boutique-heroes [data-m5=mix],.boutique-quick [data-m5=quick]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.id==='all')));}
      else {if(k==='cat'){quick='all';maisonAll=true;}f[k==='cat'?'category':'layout']=id;}
      const q=document.querySelector('[data-m5-filter="query"]');q.value=f.query;
      document.querySelectorAll('[data-m5-filter]').forEach(el=>{if(el!==q)el.value=f[el.dataset.m5Filter];});
      document.querySelectorAll('[data-m5=cat],[data-m5=layout]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.id===f[el.dataset.m5==='cat'?'category':'layout']));
      refresh();if(k==='reset')q.focus();
    }
  });
  function openCategory(category){
    if(!foxShopCategories.some(([value])=>value===category))return;
    Object.assign(f,foxShopDefaults,{category,layout:f.layout});quick='all';mix.clear();maisonAll=true;
    if(route()==='shop')render(false);else go('shop');
  }
  window.addEventListener('foxie:studio-public-ready',()=>{
    if(serverMode()&&(['home','shop','cart'].includes(route())||route().startsWith('product-')))render(false);
  });
  let paintedServerShop=false;
  window.addEventListener('foxie:shop-native-paint',()=>{
    if(!serverMode())return;
    if(!paintedServerShop){
      paintedServerShop=true;
      if(['home','shop','cart'].includes(route())){render(false);return;}
    }
    if(route()==='shop')refresh();
    else if(/^product-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(route())&&!byId(route().slice(8)))render(false);
  });
  window.addEventListener('foxie:shop-native-preview',e=>{
    if(!serverMode()||route()!=='product-'+e.detail)return;
    const markup=window.foxieShopNative.preview(e.detail);
    if(markup)modal(markup,true);
  });
  window.fm5Commerce={active,shop,cart,product,orders,checkout,openCategory};
})();


;
