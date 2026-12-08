(() => {
  'use strict';
  if (location.origin !== 'https://miafan.ru') return;
  const root = document.getElementById('app');
  const account = () => window.foxieAccount;
  const studio = () => window.foxieStudioPublic;
  const allowed = () => location.hash === '#admin' && account()?.isAdmin() && studio()?.shopActive();
  const money = new Intl.NumberFormat('ru-RU', {style:'currency',currency:'RUB'});
  const productId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  function valid(p) {
    return p && productId.test(p.id) && typeof p.title === 'string' &&
      typeof p.description === 'string' && ['standard','premium'].includes(p.classification) &&
      Number.isSafeInteger(p.priceMinor) && p.priceMinor > 0 && p.currency === 'RUB' && Number.isSafeInteger(p.revision);
  }
  function card(p) {
    const article = document.createElement('article');
    const title = document.createElement('h3');
    const type = document.createElement('strong');
    const description = document.createElement('p');
    const price = document.createElement('p');
    article.className = 'foxie-studio-panel';
    title.textContent = p.title;
    price.textContent = money.format(p.priceMinor/100);
    description.textContent = p.description;
    if (p.classification === 'premium') {
      type.className = 'foxie-shop-product-premium';
      type.textContent = 'Премиальный товар';
      article.append(type);
    }
    article.append(title, description, price);
    return article;
  }

  const modal = document.createElement('dialog');
  modal.id = 'foxie-studio-shop';
  modal.className = 'foxie-publisher';
  modal.setAttribute('aria-labelledby','foxie-shop-title');
  modal.innerHTML = `
    <div class="foxie-publisher-heading"><h2 id="foxie-shop-title">Товары магазина</h2>
      <button class="btn outline" type="button" data-close>Закрыть</button></div>
    <div class="foxie-publisher-body"><p role="status" aria-live="polite"></p>
      <label>Товар<select data-products></select></label>
      <form id="foxie-shop-form">
        <label>Название<input name="title" maxlength="120" required></label>
        <label>Описание<textarea name="description" rows="4" maxlength="2000"></textarea></label>
        <label>Категория<select name="classification"><option value="standard">Обычный</option><option value="premium">Премиальный</option></select></label>
        <label>Цена в рублях<input name="price" inputmode="decimal" maxlength="10" required></label>
      </form>
      <div data-preview hidden></div>
    </div>
    <div class="foxie-publisher-actions">
      <button class="btn outline" type="submit" form="foxie-shop-form">Сохранить товар</button>
      <button class="btn outline" type="button" data-review>Предпросмотр</button>
      <button class="btn" type="button" data-publish>Опубликовать товар</button>
      <button class="btn outline" type="button" data-archive hidden>Архивировать</button>
    </div>`;
  document.body.append(modal);
  const el = key => modal.querySelector('[data-'+key+']');
  const form = modal.querySelector('form');
  const fields = form.elements;
  const status = modal.querySelector('[role=status]');
  const choices = el('products');
  const products = new Map(), retries = new Map();
  let selected = null, busy = false, opener, generation = 0;
  let catalogSection;
  function input() {
    const amount = /^(\d{1,7})(?:[,.](\d{1,2}))?$/.exec(fields.price.value.trim());
    return {title:fields.title.value.trim(),description:fields.description.value,
      classification:fields.classification.value,currency:'RUB',
      priceMinor:amount?Number(amount[1])*100+Number((amount[2]||'').padEnd(2,'0')):0};
  }
  function dirty() {
    const entered = input();
    return selected ? Object.keys(entered).some(key=>entered[key]!==selected[key]) :
      !!(entered.title||entered.description||entered.priceMinor||entered.classification!=='standard');
  }
  function controls() {
    modal.querySelectorAll('button,input,textarea,select').forEach(node=>{node.disabled=busy;});
    for (const field of fields) field.disabled=busy||!!selected?.archived;
    modal.querySelector('[type=submit]').disabled=busy||!!selected?.archived;
    el('publish').disabled=busy||!selected||dirty()||selected.archived||selected.publishedRevision===selected.revision;
    el('archive').disabled=busy||!selected||!!selected.archived;
    el('archive').hidden=!selected||!!selected.archived;
  }
  function adopt(item) {
    selected=item;
    form.reset();
    el('preview').hidden=true;
    fields.title.value=item?.title||'';
    fields.description.value=item?.description||'';
    fields.price.value=item?(item.priceMinor/100).toFixed(2):'';
    fields.classification.value=item?.classification||'standard';
    choices.replaceChildren(new Option('Новый товар',''));
    for (const row of products.values()){
      choices.add(new Option(row.title+(row.archived?' · архив':row.publishedRevision?' · опубликован':''),row.id));
    }
    choices.value=item?.id||'';
    controls();
  }
  async function send(options) {
    const response=await account().studioRequest('/api/v1/studio/shop/products',options);
    const data=await response.json();
    if(!response.ok)throw Object.assign(Error('Shop request rejected'),{code:data?.code});
    return data;
  }
  async function task(work) {
    if(busy||!allowed()||!modal.open)return;
    const token=generation;
    const active=()=>generation===token&&modal.open&&allowed();
    busy=true;controls();
    try { await work(active); }
    catch (error) {
      if(active())status.textContent=error.code==='PRODUCT_CHANGED'?'Товар изменили в другом окне. Скопируйте свои правки и откройте товар заново.':
        error.code==='INVALID_PRODUCT'?'Проверьте название, категорию и цену.':'Сервер не подтвердил действие. Повторите запрос.';
    } finally { if(active()){busy=false;controls();} }
  }
  function write(action) {
    const draft=input();
    if(action==='save'&&(!draft.title||draft.priceMinor<1||draft.priceMinor>100000000)){
      status.textContent='Укажите название и цену от 0,01 до 1 000 000 ₽.';return;
    }
    const body=JSON.stringify({action,...(selected?{id:selected.id,revision:selected.revision}:{}),...(action==='save'?draft:{})});
    if(!retries.has(body))retries.set(body,crypto.randomUUID());
    void task(async active=>{
      const {item}=await send({method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':retries.get(body)},body});
      if(!active())return;
      if(!valid(item))throw Error('Invalid product');
      retries.delete(body);
      products.set(item.id,item);adopt(item);
      status.textContent=action==='publish'?'Товар опубликован на витрине.':
        action==='archive'?'Товар перемещён в архив.':'Товар сохранён. Публичная карточка обновится после публикации.';
      if(action!=='save')window.dispatchEvent(new Event('foxie:studio-public-change'));
    });
  }
  choices.addEventListener('change',()=>{
    if(dirty()&&!window.confirm('Открыть товар без сохранения правок?')){choices.value=selected?.id||'';return;}
    adopt(products.get(choices.value)||null);
  });
  form.addEventListener('input',()=>{el('preview').hidden=true;controls();});
  form.addEventListener('submit',event=>{event.preventDefault();write('save');});
  el('review').addEventListener('click',()=>{
    const draft=input();
    if(!draft.title||!draft.priceMinor){status.textContent='Укажите название и цену для предпросмотра.';return;}
    const preview=el('preview');preview.replaceChildren(card(draft));preview.hidden=false;
    const heading=preview.querySelector('h3');heading.tabIndex=-1;heading.focus();
  });
  el('publish').addEventListener('click',()=>{if(!dirty())write('publish');});
  el('archive').addEventListener('click',()=>{if(window.confirm('Архивировать «'+selected.title+'»?'))write('archive');});
  function close() { if(!busy&&(!dirty()||window.confirm('Закрыть редактор без сохранения правок?')))modal.close(); }
  el('close').addEventListener('click',close);
  modal.addEventListener('cancel',event=>{event.preventDefault();close();});
  modal.addEventListener('close',()=>{generation++;busy=false;opener?.isConnected&&opener.focus();});

  async function loadCatalog(section) {
    const note=section.querySelector('[role=status]');
    try {
      const {items}=await studio().shopCatalog();
      if(!section.isConnected||section!==catalogSection)return;
      section.querySelector('[data-items]').replaceChildren(...items.filter(valid).map(card));
      note.textContent=items.length?'':'Опубликованных товаров пока нет.';
    } catch { if(section.isConnected)note.textContent='Витрина временно недоступна.'; }
  }
  function sync() {
    const host=root?.querySelector('#foxie-account-studio-note');
    const entry=host?.querySelector('[data-studio-shop-entry]');
    const locked=root?.querySelector('[data-shop-coming]');
    const enabled=allowed();
    if(locked)locked.hidden=!!enabled;
    if(!enabled){entry?.remove();if(modal.open)modal.close();}
    else if(host&&!entry){
      const button=document.createElement('button');button.type='button';button.className='btn outline';
      button.dataset.studioShopEntry='1';button.textContent='Товары магазина';
      button.addEventListener('click',()=>{
        if(!allowed()||modal.open)return;
        opener=button;products.clear();adopt(null);modal.showModal();
        void task(async active=>{
          const {items}=await send();
          if(!active())return;
          for(const row of items.filter(valid))products.set(row.id,row);
          adopt(null);status.textContent='Выберите товар или создайте новый.';
        });
      });
      host.append(button);
    }
    if(location.hash!=='#shop'||!studio()?.shopActive()){
      catalogSection?.remove();catalogSection=null;return;
    }
    if(!catalogSection?.isConnected){
      const section=document.createElement('section');section.className='foxie-shop-catalog foxie-studio-shell';
      section.innerHTML='<h2>Товары FOXIE Studio</h2><p role="status">Загружаю витрину…</p><div data-items class="foxie-studio-entries"></div>';
      catalogSection=section;root.prepend(section);void loadCatalog(section);
    }
  }
  if(root)new MutationObserver(sync).observe(root,{childList:true,subtree:true});
  window.addEventListener('hashchange',sync);
  window.addEventListener('foxie:studio-ready',sync);
  window.addEventListener('foxie:studio-public-change',()=>{if(catalogSection?.isConnected)void loadCatalog(catalogSection);});
  sync();
})();

/* Load the Shop editor only for the existing verified Studio account, while
   the public storefront and payment route remain unchanged. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const root=document.getElementById('app');if(!root)return;
 const eligible=()=>location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
 let pending=false,mounted=false,checked=0;
 async function check(){
  if(!eligible()||pending||mounted||Date.now()-checked<5000)return;
  pending=true;checked=Date.now();
  try{
   const r=await fetch('https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/studio-art-health',
    {cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!r.ok||!eligible())return;
   const data=await r.json();if(!eligible()||data?.shopStudio!==true)return;
   if(document.getElementById('foxie-shop-sets'))return;
   if(!window.foxieShopStudioFeatures)Object.defineProperty(window,'foxieShopStudioFeatures',
    {value:Object.freeze({studio:true,publish:data.shopSets===true,covers:data.shopCovers===true})});
   if(!document.getElementById('foxie-shop-sets-style')){
    const css=document.createElement('link');css.id='foxie-shop-sets-style';css.rel='stylesheet';css.href='/foxie-studio-shop-sets.css?v=pilot-preview2';document.head.append(css);
   }
   if(!document.getElementById('foxie-shop-draft-preview-script')){
    const preview=document.createElement('script');preview.id='foxie-shop-draft-preview-script';
    preview.src='/foxie-studio-shop-draft-preview.js?v=1';
    preview.addEventListener('error',()=>preview.remove(),{once:true});
    document.head.append(preview);
   }
   const script=document.createElement('script');script.src='/foxie-studio-shop-sets.js?v=pilot-preview2';
   script.addEventListener('load',()=>{mounted=true;},{once:true});
   script.addEventListener('error',()=>{script.remove();mounted=false;checked=0;},{once:true});
   document.head.append(script);mounted=true;
  }catch{}finally{pending=false;}
 }
 new MutationObserver(check).observe(root,{childList:true});
 for(const name of ['hashchange','foxie:studio-session-change','foxie:studio-public-ready','online','focus'])window.addEventListener(name,check);
 void check();
})();
