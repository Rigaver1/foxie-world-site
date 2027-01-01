// Presentation only. Feed selection, post access and reactions stay in feed.js.
(()=>{
'use strict';
const colors=['#ed91bb','#e25d76','#8acaf1','#c58cf4','#e3b2d8'];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
function midnightRoster(){
 const roster=window.FoxRoster;
 return foxShownHeroes.map((h,i)=>{
  const row=roster?.rows.find(r=>r.id===h[1]);
  const url=file=>file?roster.image(file):'';
  const face=url(row?.avatar||row?.portrait);
  const tone=/^#[0-9a-f]{6}$/i.test(row?.color||'')?row.color:colors[i%colors.length];
  return {id:h[1],name:h[0],face,portrait:url(row?.portrait)||face,tone};
 });
}
function midnightFeed(labels){
 const list=midnightRoster(),selected=list.find(h=>labels.includes(h.name));
 const monday=Math.floor((Date.now()-Date.UTC(2024,0,1))/604800000);
 const featured=list.filter(h=>h.portrait);
 const star=featured[monday%featured.length]||list[monday%list.length];
 const photo=(h,url)=>url?'<img alt="" width="39" height="39" loading="lazy" decoding="async" data-mn-src="'+esc(url)+'">':esc(h.name[0]);
 const banner=star?'<button type="button" class="mn-week" data-lf="hero" data-v="'+esc(star.name)+'" style="--star:'+star.tone+'"><span>Героиня недели</span><strong>'+esc(star.name)+'</strong><span class="mn-link">'+(selected===star?'Вся лента':'Смотреть публикации')+'</span>'+(star.portrait?photo(star,star.portrait):'')+'</button>':'';
 const portraits=list.map(h=>'<button type="button" data-lf="hero" data-v="'+esc(h.name)+'" aria-pressed="'+(selected===h)+'"><span>'+photo(h,h.face)+'</span>'+esc(h.name)+'</button>').join('');
 return {tone:selected?.tone||'#ffa4cc',banner,strip:'<div class="mn-strip" role="group" aria-label="Героини"><button type="button" data-lf="hero" data-v="Все" aria-pressed="'+!selected+'"><span>⊞</span>Все</button>'+portraits+'</div>'};
}

function revealPortraits(root){
 if(!root||root.closest('[hidden]'))return;
 for(const img of root.querySelectorAll('img[data-mn-src]')){
  if(img.closest('[hidden]'))continue;
  img.src=img.dataset.mnSrc;
  img.removeAttribute('data-mn-src');
 }
}
function mount(){
 const feed=document.getElementById('lf2');
 const bar=feed?.querySelector('.lf-feed-toolbar');
 if(!bar)return;
 if(!bar.querySelector('.mn-strip')){
   const labels=(bar.querySelector('.lf-applied span')?.textContent||'').split(' · ');
   const mn=midnightFeed(labels);
   feed.classList.add('mn');
   feed.style.setProperty('--mn',mn.tone);
   bar.querySelector('#noir-tools').insertAdjacentHTML('beforeend',mn.banner);
   bar.querySelector('.lf-feed-toolbar-top').insertAdjacentHTML('afterend',mn.strip);
   const active=bar.querySelector('.mn-strip [aria-pressed=true]');
   if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-50;
 }
 const rail=feed.querySelector('.f26-rail');
 const week=feed.querySelector('.lf-main>.mn-week');
 if(rail&&week&&!rail.querySelector('.mn-week'))rail.prepend(week.cloneNode(true));
 revealPortraits(feed);
}
const app=document.getElementById('app');
if(app){
 addEventListener('foxie:roster-updated',()=>{
  const feed=document.getElementById('lf2');
  if(!feed)return;
  const left=feed.querySelector('.mn-strip')?.scrollLeft;
  feed.querySelectorAll('.mn-week,.mn-strip').forEach(node=>node.remove());
  mount();
  const bar=feed.querySelector('.mn-strip');
  if(bar&&left)bar.scrollLeft=left;
 });
 new MutationObserver(records=>{
  if(records.some(r=>Array.from(r.addedNodes).some(el=>el.nodeType===1&&(el.matches('#lf2,.f26-rail,.lf-feed-toolbar')||el.querySelector('#lf2,.lf-feed-toolbar')))))mount();
 }).observe(app,{childList:true,subtree:true});
 mount();
}
})();