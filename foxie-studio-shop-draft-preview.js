/* Pure Studio preview extracted from the native Shop markup. No catalog or account transport. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru'||location.hash!=='#admin'||
    window.foxieAccount?.isAdmin()!==true||window.foxieShopStudioFeatures?.studio!==true)return;
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB'});
 const type=i=>i.kind==='art'?'Набор артов':'Набор манги';
 const designation=i=>i.edition==='premium'?'Премиум':'';
 const cost=i=>esc(money.format(i.priceMinor/100));
 const name=i=>[i.seriesTitle,i.volumeNumber!==null?'Том '+i.volumeNumber:null,i.chapterNumber!==null?'Глава '+i.chapterNumber:null,i.title].filter(Boolean).join(' · ');
 const photo=(i,identity='')=>i.coverUrl?'<img loading="lazy" src="'+esc(i.coverUrl)+'" alt="'+esc(identity)+'">':'';
 const action=(l,k,id='',other='')=>'<button type="button" class="fm5-btn" data-fox-native="'+k+'" data-id="'+esc(id)+'" '+other+'>'+esc(l)+'</button>';
 const home='<a class="fm5-btn" href="#shop">В магазин</a>';
 function card(i,draft=false){
  const href='#product-'+esc(i.id), tag=draft?'div':'a';
  const link=draft?'':' href="'+href+'"';
  return '<article class="fm5-card maison-card"><'+tag+' class="fm5-cover"'+link+(draft?'':' aria-label="Открыть '+esc(i.title)+'"')+'>'+photo(i,i.title)+'</'+tag+'><'+tag+' class="fm5-card-body"'+link+'><span class="maison-edition">COLLECTOR EDITION</span><h3>'+esc(i.title)+'</h3><small>'+esc(designation(i)||type(i))+'</small><strong>'+cost(i)+'</strong></'+tag+'></article>';
 }
 function productBody(i,id,draft){
  const price=cost(i), locked='disabled title="Покупки пока недоступны"';
  const previewControl=(text,label='')=>'<button type="button" class="fm5-btn" disabled'+(label?' aria-label="'+esc(label)+'"':'')+'>'+esc(text)+'</button>';
  const labels=draft?previewControl('Приобрести')+previewControl('В корзину')+(i.coverUrl?previewControl('Превью'):'')+previewControl('♡','Избранное магазина')+previewControl('В магазин'):
   action('Приобрести','buy',id,locked)+action('В корзину','cart',id)+(i.coverUrl?action('Превью','preview',id):'')+
   action('♡','wish',id,'aria-label="Избранное магазина"')+home;
  return '<header class="fm5-hero">'+photo(i)+'<div><p class="fm5-tag">FOXIE STUDIO</p><h1 tabindex="-1">'+esc(i.title)+'</h1><p>'+esc(designation(i)||type(i))+'</p></div></header>'+
   '<div class="fm5-box boutique-product"><small>FOXIE ORIGINAL EDITION</small><h2>Об издании</h2><p>'+esc(i.description)+'</p><div class="m7-product-facts"><span>Цифровой материал</span><span>'+esc(draft&&i.hasVolume?'Позиций в черновике: '+i.items.length:'Материалов: '+i.items.length)+'</span><span>'+esc(type(i))+'</span>'+(designation(i)?'<span>'+esc(designation(i))+'</span>':'')+'</div><strong>'+price+'</strong><p class="m7-demo-note">'+(draft?'Предпросмотр черновика. Ничего не публикуется.':'Покупки пока недоступны.')+'</p>'+
   '<div class="fm5-actions"'+(draft?'':' data-fox-shop-account')+'>'+labels+(draft?'':'<span role="status"></span>')+'</div></div>'+
   '<div class="fm5-box"><h2>Состав набора</h2><ul>'+i.items.map(x=>'<li>'+esc(name(x))+'</li>').join('')+'</ul>'+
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

 window.foxieShopStudioDraftPreview=draftPreview;
})();
