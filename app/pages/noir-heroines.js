/* Noir 2.1: catalogue and individual social profiles, using the existing
   roster, editorial catalogue, feed DTOs and account mutations. */
(()=>{
'use strict';
// The deferred shell may initialize after this lazy module.
const ui={ic:(...args)=>window.foxNoirView?.ic(...args)||I(args[0])};
let tab=0,chosen='',followingOnly=false,loadingMore=false;
const tabs=['Публикации','Иллюстрации','Манга','Клуб'];
const row=h=>FoxRoster.rows.find(r=>r.id===h[1])||{};
const picture=(h,kind)=>{const r=row(h),file=kind==='cover'?(r.portrait||r.avatar):(r.avatar||r.portrait);return file?FoxRoster.image(file):safeimg(A[h[3]]);};
const avatar=(h,big=false)=>`<span class="avatar ${big?'big':''}"><span>${esc(h[0][0])}</span>${picture(h,'avatar')?`<img alt="" src="${esc(picture(h,'avatar'))}">`:''}</span>`;
const tick='<svg aria-label="Подтверждённый профиль" width="18" height="18" viewBox="0 0 24 24"><path fill="#1d9bf0" d="M9 3q3-5 6 0 5-2 6 4 5 3 1 7 1 5-5 6-2 6-5 4-5 2-6-4-5-1-3-7-3-5 3-6Z"/><path d="m7.5 12 3 3 6-6" fill="none" stroke="#000" stroke-width="2.35"/></svg>';
const strip=(labels,index)=>`<div class="tabs" role="group">${labels.map((v,i)=>`<button type="button" class="tab ${i===index?'sel':''}" data-nh-tab="${i}" aria-pressed="${i===index}"><span>${esc(v)}</span></button>`).join('')}</div>`;
const follow=h=>`<button type="button" class="btn sm ${followed(h[0])?'':'white'}" data-nh-follow="${esc(h[1])}" aria-pressed="${followed(h[0])}">${followed(h[0])?'Слежу':'Следить'}</button>`;
const count=h=>`${window.foxieHeroContent?.count('arts',h)||'…'} опубликовано`;
function roster(){
 const list=foxShownHeroes.filter(h=>!followingOnly||followed(h[0]));
 return `<div class="noir-ui nh-roster"><div class="page"><div class="catalogTop"><h1>Героини</h1>${window.foxNoirView?.catalogTools?.()||''}</div>
 ${strip(['Все героини','Мои подписки'],Number(followingOnly))}
 <div class="charList">${list.map(h=>`<div class="who"><a class="flex grow" href="#hero-${esc(h[1])}">${avatar(h)}<span class="grow"><span class="name">${esc(h[0])}${tick}</span><small>${count(h)}</small></span></a>${follow(h)}</div><div class="bio">${esc(row(h).bio||'')}</div>`).join('')||'<p class="nh-empty">Подпишись на героиню, чтобы видеть её новые работы.</p>'}</div></div></div>`;
}
function profile(h){
 if(chosen!==h[1]){tab=0;chosen=h[1];}
 const r=row(h),cover=picture(h,'cover');
 return `<div class="nh-profile" data-nh-hero="${esc(h[1])}"><div class="noir-ui"><div class="headline"><a aria-label="Назад" href="#characters" class="icon">${ui.ic('back')}</a><div class="grow"><h1>${esc(h[0])}</h1><small>${count(h)}</small></div><a class="icon" aria-label="Поиск" href="#search">${ui.ic('search')}</a></div>
 <div class="coverProfile">${cover?`<img alt="" src="${esc(cover)}">`:''}</div><div class="prof"><div class="proftools">${avatar(h,true)}${follow(h)}</div>
 <h2 class="name">${esc(h[0])}${tick}</h2><span class="muted">@${esc(h[1].toLowerCase())}</span>${r.subtitle?`<p>${esc(r.subtitle)}</p>`:''}${r.bio?`<p class="nh-bio">${esc(r.bio)}</p>`:''}</div>
 ${strip(tabs,tab)}</div><div class="nh-body">${body(h)}</div></div>`;
}
function body(h){
 if(tab===0)return '<div id="lf2"><div class="lf-stream" data-nh-stream></div><div class="nh-feed-state" aria-live="polite"></div></div>';
 return window.foxieHeroContent?.slot(['','arts','chapters','exclusive'][tab],h)||'<p class="nh-empty">Загружаем публикации…</p>';
}
function refresh(){
 const root=document.querySelector('.nh-profile'),stream=root?.querySelector('[data-nh-stream]');
 if(!stream)return;
 const h=foxShownHeroes.find(x=>x[1]===root.dataset.nhHero),remote=window.foxieLivingFeedServer;
 if(!h||!remote)return;
 const linked=new Set(window.foxieHeroContent?.relatedPosts?.(h)||[]);
 const posts=[...remote.posts(),...(window.foxieGalleryPacks?.feedRecords?.()||[])].filter(p=>linked.has(p.id)||foxHeroLinked(p,h)||p.authorRole==='heroine'&&p.author===h[0]).sort((a,b)=>b.publishedAt-a.publishedAt);
 const current=new Map([...stream.children].map(e=>[e.dataset.lfPost,e]));
 let prev=null;
 for(const post of posts){
  let card=current.get(post.id);
  if(!card){
   const t=document.createElement('template');t.innerHTML=post.galleryPack?window.foxieGalleryPacks.feedTile(post):remote.card(post);
   card=t.content.firstElementChild;if(!card)continue;
  }
  current.delete(post.id);
  const next=prev?prev.nextElementSibling:stream.firstElementChild;
  if(card!==next)stream.insertBefore(card,next);
  prev=card;
 }
 current.forEach(e=>e.remove());
 const info=root.querySelector('.nh-feed-state');
 const message=remote.pending()?'Загружаем публикации…':remote.failed()?'Не удалось загрузить публикации.':!posts.length&&!remote.hasMore()?'Здесь пока нет публикаций.':'';
 const html=message?`<p>${message}</p>`:'';
 const extra=remote.failed()?'<button class="btn" data-nh-retry>Повторить</button>':remote.hasMore()&&!remote.pending()?'<button class="btn" data-nh-more>Показать ещё</button>':'';
 if(info.dataset.view!==html+extra){info.dataset.view=html+extra;info.innerHTML=html+extra;}
}
window.charactersPageV2=roster;window.heroPageV2=profile;
if(window.fm5Heroines){window.fm5Heroines.roster=roster;window.fm5Heroines.profile=profile;}
window.foxNoirHeroes=Object.freeze({refresh});
document.addEventListener('click',async e=>{
 const button=e.target.closest('.nh-roster [data-nh-tab],.nh-profile [data-nh-tab],.noir-ui [data-nh-follow],.nh-profile [data-nh-retry],.nh-profile [data-nh-more]');
 if(!button)return;
 if(button.hasAttribute('data-nh-follow')){
  const h=foxShownHeroes.find(x=>x[1]===button.dataset.nhFollow);
  if(!h||button.disabled)return;
  button.disabled=true;
  try{if(await foxUserRepository.toggle('heroFollow',h[0])){if(route()==='characters')render(false);else if(button.isConnected){button.textContent=followed(h[0])?'Слежу':'Следить';button.classList.toggle('white',!followed(h[0]));button.setAttribute('aria-pressed',String(followed(h[0])));}}}finally{button.disabled=false;}
  return;
 }
 if(button.hasAttribute('data-nh-tab')){
  if(route()==='characters'){followingOnly=Boolean(Number(button.dataset.nhTab));render(false);return;}
  const root=button.closest('.nh-profile'),h=foxShownHeroes.find(x=>x[1]===root?.dataset.nhHero);
  if(!h)return;tab=Number(button.dataset.nhTab);
  for(const t of root.querySelectorAll('[data-nh-tab]')){const on=Number(t.dataset.nhTab)===tab;t.setAttribute('aria-pressed',String(on));t.classList.toggle('sel',on);}
  root.querySelector('.nh-body').innerHTML=body(h);refresh();return;
 }
 if(loadingMore)return;loadingMore=true;
 try{await (button.hasAttribute('data-nh-retry')?window.foxieLivingFeedServer?.retry():window.foxieLivingFeedServer?.more());}
 finally{loadingMore=false;refresh();}
});
const app=document.getElementById('app');
app.addEventListener('error',e=>{if(e.target.matches?.('.nh-roster .avatar img,.nh-profile .avatar img,.nh-profile .coverProfile img'))e.target.remove();},true);

let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});};
new MutationObserver(schedule).observe(app,{childList:true,subtree:true});
addEventListener('foxie:hero-content-ready',schedule);
addEventListener('foxie:roster-updated',()=>{if(/^hero-|^characters$/.test(route()))render(false);});
schedule();
})();
