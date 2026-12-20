function foxCharactersPage() {
  const carousel=(items,index,step)=>items.length?Array.from({length:Math.min(step,items.length)},(_,i)=>items[((index+i)%items.length+items.length)%items.length]):[];
  const favorites=(S.favoriteHeroes||[]);
  const recs=[[A.group,'Галерея героинь','gallery'],[V3.chapter,'Манга FOXIE','manga'],[V3.char2,'Истории Акане','hero-AKANE'],[V3.char0,'Публикации FOXIE','feed']];
  return fxShell(foxGroupHero('V5-02','FOXIE WORLD / ГЕРОИНИ','НАШИ','ГЕРОИНИ','Восемь героинь, восемь характеров. Один мир.',
    `<button class="btn" onclick="foxHeroChooseFavorite()">Выбрать любимую героиню</button><button class="btn outline" onclick="foxClubJump('fox-hero-compare')">Сравнить героинь</button>`,
    [['book','Истории'],['image','Иллюстрации'],['book','Манга'],['layers','Коллекции'],['crown','FOXIE CLUB']]),`<div class="fox-characters">
    <section id="fox-hero-catalog" tabindex="-1"><div class="fox-char-title" data-ref="V5-03">${fxHead('Героини FOXIE','Восемь героинь со своими характерами и историями')}
    <button class="filter" aria-pressed="${foxHeroFavoritesOnly}" data-hero-favorites-filter onclick="foxHeroToggleFavorites(this)">♡ Мои фавориты</button></div>
    <div class="fxheroCards" data-ref="V5-04">${foxShownHeroes.filter(h=>!foxHeroFavoritesOnly||favorites.includes(h[1])).map(foxHeroCard).join('')||'<p class="empty">Вы пока не добавили героинь в фавориты.</p>'}</div></section>
    <div class="fox-char-pair"><section class="fxpanel" tabindex="-1" id="fox-hero-compare" data-ref="V5-05">
      ${fxHead('Сравнение героинь','Характеры героинь')}<div class="fox-compare-layout"><div id="fox-hero-radar">${foxHeroRadar()}</div><div>${foxListMap((h,i)=>`<label class="fox-hero-toggle" style="--hero-accent:${heroColors[i]}"><input type="checkbox" aria-label="${h[0]}" ${foxHeroCompare.has(i)?'checked':''} onchange="foxHeroCompareSet(${i},this.checked)">${h[0]}${img(A[h[3]]).replace('<img ',`<img data-fui-image="characters.compare.${h[1].toLowerCase()}" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}</label>`).join('')}</div></div>
      <button class="btn small" onclick="foxHeroCompareTable()">Подробное сравнение →</button></section>
    <section class="fxpanel fox-hero-quiz" data-fui-bg="characters.quiz" data-ref="V5-06"><h2>Какая героиня<br>тебе ближе?</h2><p>8 вопросов · ≈3 мин. Развлекательный тест, не психологическая диагностика.</p><button class="btn" onclick="foxHeroQuizStart()">Пройти тест →</button></section></div>
    <section data-ref="V5-07"><div class="fxhead"><h2>Новое о героинях</h2><button class="fox-hero-light-action" onclick="go('feed')">Все обновления →</button></div>
      ${foxLiveHeroSlot('updates')}</section>
    <section data-ref="V5-08"><div class="fxhead"><h2>Рекомендуемые наборы</h2><p>Персональные наборы героинь</p><a class="fox-hero-light-action" href="#shop">Все наборы →</a></div>
      ${foxLiveHeroSlot('bundles')}</section>
    <div class="fox-char-pair"><section data-ref="V5-09">${fxHead('Тебе может понравиться')}<div class="fox-char-recs">
    ${carousel(recs,foxHeroRecommendationOffset,3).map(([image,label,target])=>`<button class="card" onclick="${target==='hero-AKANE'?"foxHeroNavigate(2,'Публикации')":target==='gallery'?"openHeroGallery('Все')":"go('"+target+"')"}">${img(image)}<b>${label}</b></button>`).join('')}</div>
    <div class="fox-hero-carousel" aria-label="Карусель рекомендаций"><button class="link" aria-label="Назад: рекомендации" data-hero-carousel-control="recs-back" onclick="foxHeroRotate(this,'recs',-1)">‹</button><button class="link" aria-label="Вперёд: рекомендации" data-hero-carousel-control="recs-forward" onclick="foxHeroRotate(this,'recs',1)">›</button></div></section>
    </div>
    ${foxClubPremiumCard('characters')}</div>`);
}
;
function foxHeroPage(hero) {
  const tab=foxHeroCurrentTab(hero),index=heroes.indexOf(hero);
  const choices=foxHeroPortraitChoices(hero,index,[]);
  const active=choices.find(a=>a.id===foxHeroChosenArtwork.get(hero[1]))||choices[0];
  const summary=esc(foxHeroTraits[index].slice(0,2).join(' '));
  const content=foxLiveHeroSlot(({Арты:'arts',Манга:'chapters',Публикации:'posts',Эксклюзивы:'exclusive'})[tab]||'arts',hero);
  return fxShell('',`<section class="fox-hero-profile" style="--hero-accent:${heroColors[index]}"><button class="fox-hero-light-action fox-hero-profile-back" onclick="go('characters')">← Назад</button>
    <div class="fxpanel fox-hero-profile-main">
      <div class="fox-hero-profile-art">
        <div class="fox-hero-art-stage"><img data-hero-stage ${active.id==='foxie-showcase'?`data-fui-image="characters.profile.${hero[1].toLowerCase()}"`:''} src="${active.id==='foxie-showcase'?foxieAppearanceBlank:esc(active.src)}" alt="${esc(active.title)}"></div>
        ${choices.length>1?`<div class="fox-hero-art-choices" role="group" aria-label="Выбрать иллюстрацию">${choices.map((item,i)=>`<button aria-label="${i+1}. ${esc(item.title)}" aria-pressed="${item.id===active.id}" data-portrait-id="${esc(item.id)}" onclick="foxHeroPickPortrait(this,${index})">${img(item.src,'')}</button>`).join('')}</div>`:''}
      </div>
      <div class="fox-hero-profile-copy"><span class="kicker">FOXIE WORLD / ГЕРОИНИ</span><h1>${hero[0]}</h1><p class="fox-hero-summary">${summary}</p>
        <p class="fox-hero-profile-counts" aria-label="Опубликованные материалы героини"><span>Арты: ${foxLiveHeroCount('arts',hero)}</span><span>Главы: ${foxLiveHeroCount('chapters',hero)}</span><span>Истории: ${foxLiveHeroCount('posts',hero)}</span></p>
        <div class="fox-hero-profile-actions">
          <button class="btn ${followed(hero[0])?'outline':''}" data-hero-profile-follow aria-pressed="${followed(hero[0])}" onclick="foxHeroFollowProfile(this,${index})">${followed(hero[0])?'✓ Вы подписаны':'+ Следить'}</button>
          <button class="filter" aria-pressed="${foxUserRepository.has('heroFavorite',hero[1])}" data-hero-favorite="${index}" onclick="foxHeroFavorite(${index})">♡ Фаворит</button><button class="btn outline" onclick="openHeroGallery('${hero[0]}')">Галерея героини</button>
        </div>
        <div class="fox-hero-facts"><h2>Характер</h2><div class="fox-character-traits">${foxHeroTraits[index][2].map(label=>`<span>${esc(label)}</span>`).join('')}</div>
        </div>
      </div>
    </div>
    <div class="fxbar" role="group" aria-label="Материалы героини">${foxHeroTabs.map(value=>`<button class="filter ${tab===value?'active':''}" aria-pressed="${tab===value}" data-hero-tab onclick="foxHeroSelectTab('${hero[1]}','${value}')">${value}</button>`).join('')}</div>
    <div>${content}</div></section>`);
}
;

/* Native mobile presentation; catalogue, traits and mutations remain those of .57. */
(() => {
'use strict';
const active=()=>matchMedia('(max-width:940px)').matches;
const sections=[['overview','Обзор'],['arts','Галерея'],['chapters','Манга'],['posts','Истории'],['exclusive','Премиум']];
const all=new Set(foxListMap(h=>h[1])), prefs=new Map(), portrait=new Map(), compare=new Set(all);
let onlyFav=false, step=-1, responses=[], working=false;
const img=(src,alt='')=>safeimg(src)?`<img loading="lazy" src="${esc(src)}" alt="${esc(alt)}">`:'';
const face=i=>V3['char'+i];
const heroById=id=>heroes.find(h=>h[1]===id);
const index=h=>heroes.indexOf(h);
const label=h=>h[0];
const heroPath=h=>'hero-'+h[1];
const accent=i=>heroColors[i];
const fav=h=>foxUserRepository.has('heroFavorite',h[1]);
const subscribed=h=>foxUserRepository.has('heroFollow',h[0]);
const button=(caption,action,id='',attrs='')=>`<button class="fh-button" type="button" data-fh="${action}" data-id="${esc(id)}" ${attrs}>${esc(caption)}</button>`;
const pressed=on=>`aria-pressed="${on}"`;
const link=(caption,where,cls='')=>`<a class="fh-button ${cls}" href="#${esc(where)}">${esc(caption)}</a>`;
const shell=content=>`<div class="fh">${content}<p role="status" data-fh-status class="fh-status"></p></div>`;
const section=(title,body,id='',tail='')=>`<section class="fh-panel" ${id?`id="${id}" tabindex="-1"`:''}><header><h2>${title}</h2>${tail}</header>${body}</section>`;
function mast(title,kicker,description,asset,extra='',slot=''){
  return `<header class="fh-hero${asset?' with-photo':''}">${slot?img(asset).replace('<img ',`<img data-fui-image="${slot}" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"'):img(asset)}<div><span class="fh-kicker">${esc(kicker)}</span><h1 tabindex="-1">${title}</h1><p>${esc(description)}</p>${extra}</div></header>`;
}
const homeCover=()=>{
  const slot='characters.hero',custom=S.studioDesignSlots?.[slot];
  return foxStudioDesignValid(slot,custom)?custom:A.hero;
};
const coverCard=(h,i)=>`<a class="fh-mini" href="#${heroPath(h)}" style="--fh-hero:${accent(i)}">${img(face(i))}<strong>${esc(label(h))}</strong></a>`;
function allCards(){
  const show=foxShownHeroes.filter(h=>!onlyFav||fav(h));
  return show.length?`<div class="fh-scroll" role="region" aria-label="Быстрый выбор героини" tabindex="0">${show.map(h=>coverCard(h,index(h))).join('')}</div>
  <div class="fh-grid">${show.map(h=>{
    const i=index(h),id=h[1];
    return `<article class="fh-character fh-media" style="--fh-hero:${accent(i)}" data-fh-hero="${id}"><a class="fh-picture" aria-label="Профиль: ${label(h)}" href="#${heroPath(h)}">${img(face(i))}<strong>${esc(label(h))}</strong></a>
    ${button('♡','favorite',id,`${pressed(fav(h))} aria-label="В избранное: ${esc(label(h))}"`)}
    <div><p>${esc(foxHeroTraits[i][0])}</p>${button('Премиум-контент','subnav',id,`data-tab="exclusive"`)}${button('Истории','subnav',id,`data-tab="posts"`)}</div></article>`;
  }).join('')}</div>`:'<p>Вы ещё не добавили героинь в избранное.</p>';
}
const safeArt=a=>{
  const r=foxEntitlement(a);
  return r.unlocked?safeimg(a.poster)||safeimg(a.image)||safeimg(a.preview):foxArtPublicPoster(a);
};
const chapterPoster=c=>window.fmMobilePosters.chapter(c)||V3.chapter;
const postPoster=p=>window.fmMobilePosters.post(p);
function itemCard(a){
  const k=recordKind(a), r=foxEntitlement(a);
  const cover=k==='arts'?safeArt(a):k==='chapters'?chapterPoster(a):k==='posts'?postPoster(a):foxShopPoster(a,r);
  const route=k==='chapters'?'chapter-':k==='posts'?'post-':'product-';
  const picture=k==='arts'?`<button type="button" class="fh-picture" data-fh="viewer" data-id="${esc(a.id)}">${img(cover)}<strong>${esc(a.title)}</strong></button>`:
    `<a class="fh-picture" href="#${route}${esc(a.id)}">${img(cover)}<strong>${esc(a.title)}</strong></a>`;
  return `<article class="fh-media fh-entry" data-fh-entry="${esc(a.id)}">${picture}<div><small>${esc(k==='posts'?'Публикация':r.label)}</small>${k==='arts'?button('♡','art-fav',a.id,`${pressed(S.favorites.includes(a.id))} aria-label="Сохранить арт: ${esc(a.title)}"`):''}</div></article>`;
}
const grid=rows=>rows.length?`<div class="fh-grid">${rows.map(itemCard).join('')}</div>`:'<p>Здесь пока нет опубликованных материалов.</p>';
const horizontal=rows=>rows.length?`<div class="fh-scroll" role="region" aria-label="Обновления героинь" tabindex="0">${rows.map(itemCard).join('')}</div>`:'<p>Свежих публикаций пока нет.</p>';
const packs=h=>foxShopEntries().filter(x=>recordKind(x)==='products'&&foxShopType(x)==='Коллекции'&&(h?foxHeroLinked(x,h):heroes.some(i=>foxHeroLinked(x,i))));
function roster(){
  const picks=[[A.group,'Галерея героинь','gallery'],[V3.chapter,'Манга FOXIE','manga'],[face(2),'Истории Акане','hero-AKANE'],[A.feed3,'Публикации FOXIE','feed']];
  return shell(mast('Наши <em>героини</em>','FOXIE WORLD / ГЕРОИНИ','Восемь характеров. Один мир.',homeCover(),
      `<div class="fh-actions">${button('Выбрать героиню','scroll','fh-catalog')}${link('Сравнить','hero-compare')}</div>`)
    +section('Героини FOXIE',allCards(),'fh-catalog',button('Мои фавориты','only','',pressed(onlyFav)))
    +section('Новое о героинях',foxLiveHeroSlot('updates'),'',link('Все обновления','feed'))
    +section('Рекомендуемые наборы',foxLiveHeroSlot('bundles'),'',link('Все наборы','shop'))
    +section('Тебе может понравиться',`<div class="fh-grid fh-picks">${picks.map(([src,title,where])=>`<a class="fh-mini" href="#${where}">${img(src).replace('<img ',`<img data-fui-image="characters.pick.${where==='hero-AKANE'?'akane':where}" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<strong>${title}</strong></a>`).join('')}</div>`)
    +foxClubPremiumCard('characters'));
}
function profile(h){
  const i=index(h),id=h[1], name=label(h);
  const chosen=prefs.get(id)||'overview';
  const options=foxHeroPortraitChoices(h,i,[]);
  const selected=options.find(p=>p.id===portrait.get(id))||options[0];
  const description=foxHeroTraits[i].slice(0,2).join(' ');
  const contents=chosen==='overview'?section('Иллюстрации',foxLiveHeroSlot('arts',h),'',button('Все работы','tab','arts'))+
    section('Манга',foxLiveHeroSlot('chapters',h),'',button('Все главы','tab','chapters'))+
    section('Истории',foxLiveHeroSlot('posts',h),'',button('Все истории','tab','posts')):
    section(sections.find(([id])=>id===chosen)?.[1]||'',foxLiveHeroSlot(chosen,h));
  return shell(`<article class="fh-profile" style="--fh-hero:${accent(i)}">${mast(esc(name),'ГЕРОИНИ FOXIE / '+name,description,selected.src,`
    <div class="fh-actions">${button(subscribed(h)?'✓ Вы подписаны':'Подписаться','follow',id,pressed(subscribed(h)))}${button(fav(h)?'♥ В избранном':'♡ В избранное','favorite',id,pressed(fav(h)))}</div>`,selected.id==='foxie-showcase'?'characters.profile.'+h[1].toLowerCase():'')}
    <div class="fh-actions fh-profile-links">${link('← Все героини','characters')}${button('Галерея героини','gallery',id)}${button('Обновления в ленте','feed',id)}</div>
    <details class="fh-facts"><summary>Характер</summary><p>${esc(foxHeroTraits[i][2].join(' · '))}</p></details>
    <nav class="fh-scroll fh-tabs" aria-label="Материалы героини">${sections.map(([key,name])=>button(name,'tab',key,`${pressed(key===chosen)}`)).join('')}</nav>
    <div data-fh-results>${contents}</div></article>`);
}
function radar(current){
  const r=(i,radius)=>{const a=i*Math.PI/3-Math.PI/2;return [+(130+Math.cos(a)*radius).toFixed(2),+(80+Math.sin(a)*radius).toFixed(2)];};
  const poly=values=>values.map((v,i)=>r(i,v*13).join(',')).join(' ');
  return `<svg viewBox="0 0 260 160" aria-label="Диаграмма по шести чертам" role="img">
    <g fill="none" stroke="#766179" stroke-width=".7">${[1,2,3,4,5].map(level=>`<polygon points="${poly(Array(6).fill(level))}"/>`).join('')}
    ${foxCharacterAxes.map((x,i)=>`<line x1="130" y1="80" x2="${r(i,65)[0]}" y2="${r(i,65)[1]}"/>`).join('')}</g>
    ${current.map(h=>{const i=index(h);return `<polygon data-fh-axis="${h[1]}" points="${poly(foxHeroTraits[i][3])}" fill="${accent(i)}33" stroke="${accent(i)}" stroke-width="1.5"/>`;}).join('')}</svg>`;
}
function chart(){return foxLiveHeroTraits(foxShownHeroes.filter(h=>compare.has(h[1])));}
function quiz(){
  if(step<0)return `<p>Восемь вопросов о том, что тебе ближе. Развлекательный тест, не психологическая диагностика.</p>${button('Пройти тест','quiz-start')}`;
  if(step>=foxHeroQuiz.length){
    const valid=responses.filter(Number.isInteger),{winners,score}=foxHeroQuizResult(valid);
    return `<h3 tabindex="-1" data-fh-quiz-title>${!valid.length?'Нет ответов для результата':winners.length>1?'Совпадение с несколькими героинями':'Тебе ближе '+esc(label(heroes[winners[0]]))}</h3>
      ${valid.length?`<ul>${score.map((n,i)=>`<li>${esc(label(heroes[i]))}: ${n} из ${valid.length}</li>`).join('')}</ul>
        <div class="fh-actions">${winners.map(i=>link('Профиль: '+label(heroes[i]),heroPath(heroes[i]))+button('В избранное: '+label(heroes[i]),'favorite',heroes[i][1],pressed(fav(heroes[i])))).join('')}</div>`:''}
      <div class="fh-actions">${button('Пройти заново','quiz-start')}${button('Закрыть тест','quiz-cancel')}</div>`;
  }
  const [q,options]=foxHeroQuiz[step],picked=responses[step];
  return `<h3 tabindex="-1" data-fh-quiz-title>Вопрос ${step+1} из ${foxHeroQuiz.length}</h3><progress aria-label="Прогресс теста" max="${foxHeroQuiz.length}" value="${step+1}"></progress>
    <fieldset><legend>${esc(q)}</legend>${options.map((v,i)=>`<label><input type="radio" name="fh-answer" value="${i}" ${picked===i?'checked':''}> ${esc(v)}</label>`).join('')}</fieldset>
    <div class="fh-actions">${step?button('Назад','quiz-back'):''}${button('Пропустить','quiz-skip')}${button(step===foxHeroQuiz.length-1?'Показать результат':'Далее','quiz-next','',Number.isInteger(picked)?'':'disabled')}${button('Отменить тест','quiz-cancel')}</div>`;
}
function comparison(){
  return shell(mast('Сравнение','FOXIE / ГЕРОИНИ','Выберите героинь для сравнения.','',link('← Все героини','characters'))
    +`<div class="fh-scroll fh-compare-picks" role="group" aria-label="Героини для сравнения">${foxListMap((h,i)=>`<label class="fh-mini" style="--fh-hero:${accent(i)}">${img(face(i))}<span><input type="checkbox" data-fh-compare="${h[1]}" ${compare.has(h[1])?'checked':''} aria-label="${esc(label(h))}"> ${esc(label(h))}</span></label>`).join('')}</div>`
    +section('Характеры',`<div data-fh-chart>${chart()}</div>`)
    +section('Какая героиня тебе ближе?',`<div data-fh-quiz>${quiz()}</div>`,'fh-quiz'));
}
function redraw(button){
  const key=button?.dataset.fh,id=button?.dataset.id,y=scrollY,x=button?.closest('.fh-scroll')?.scrollLeft;
  render(false);scrollTo(0,y);
  const target=[...document.querySelectorAll('.fh [data-fh]')].find(el=>el.dataset.fh===key&&el.dataset.id===id);
  if(x!=null&&target?.closest('.fh-scroll'))target.closest('.fh-scroll').scrollLeft=x;
  (target||document.querySelector('.fh h1'))?.focus({preventScroll:true});
}
function notice(msg){const p=document.querySelector('[data-fh-status]');if(p)p.textContent=msg;}
function gotoTab(id,tab){
  if(!heroById(id)||!sections.some(([key])=>key===tab))return;
  prefs.set(id,tab);go('hero-'+id);
}
function redrawQuiz(){
  const container=document.querySelector('[data-fh-quiz]');if(!container)return;
  container.innerHTML=quiz();
  (container.querySelector('[data-fh-quiz-title]')||container.querySelector('button'))?.focus({preventScroll:true});
}
document.addEventListener('change',async e=>{
  if(!active()||!e.target.closest('.fh'))return;
  const el=e.target,h=el.dataset.fhCompare;
  if(h&&heroById(h)){if(el.checked)compare.add(h);else compare.delete(h);document.querySelector('[data-fh-chart]').innerHTML=chart();}
  if(el.name==='fh-answer'&&step>=0&&step<foxHeroQuiz.length){
    responses[step]=Number(el.value);
    const next=document.querySelector('[data-fh="quiz-next"]');if(next)next.disabled=false;
  }
  if(el.dataset.fhNote!=null){
    const i=Number(el.dataset.fhNote),on=el.checked;el.disabled=true;
    try{if(await foxUserRepository.setHeroNotice(i,on)){foxBadge();notice('Настройки уведомлений сохранены.');}
    else{const replacement=document.querySelector(`[data-fh-note="${i}"]`);if(replacement){replacement.checked=(S.heroNoticeCategories||[true,true,true,true])[i];replacement.disabled=false;replacement.focus();}notice('Не удалось сохранить настройку.');}}
    finally{if(el.isConnected)el.disabled=false;}
  }
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('.fh [data-fh]');if(!active()||!b)return;
  const {fh:k,id}=b.dataset,h=heroById(id),from=route(),current=heroById(from.slice(5));
  if(k==='scroll')foxClubJump(id);
  else if(k==='only'){onlyFav=!onlyFav;redraw(b);}
  else if(k==='subnav')gotoTab(id,b.dataset.tab);
  else if(k==='tab'&&current){
    if(!sections.some(([key])=>key===id))return;
    prefs.set(current[1],id);
    const target=document.querySelector('.fh-tabs [data-id="'+id+'"]');
    redraw(target||b);
  }
  else if(k==='portrait'&&current){portrait.set(current[1],id);redraw(b);}
  else if(k==='gallery'&&h)openHeroGallery(label(h));
  else if(k==='feed'&&h)window.foxieLivingFeed.hero(label(h));
  else if(k==='bundles')window.fm5Commerce.openCategory('Коллекции');
  else if(k==='viewer'){
    const a=byId(id);if(!a||!foxPublic(a)||recordKind(a)!=='arts')return;
    const queue=current?foxHeroArt(current):[a];
    fm2Gallery.view(id,queue.map(a=>a.id));
  }
  else if(['follow','favorite','art-fav'].includes(k)){
    if(working||k!=='art-fav'&&!h)return;
    const action=k==='follow'?'heroFollow':k==='favorite'?'heroFavorite':'artFavorite';
    working=true;b.disabled=true;
    try{
      const ok=await foxUserRepository.toggle(action,k==='follow'?h[0]:id);
      if(route()!==from)return;
      if(ok){
       foxBadge();
       if(step>=foxHeroQuiz.length&&from==='hero-compare')redrawQuiz();
       else if(onlyFav&&from==='characters'&&k==='favorite')redraw(b);
       else {
        const on=foxUserRepository.has(action,k==='follow'?h[0]:id);
        for(const item of document.querySelectorAll('.fh [data-fh]')){
         if(item.dataset.fh!==k||item.dataset.id!==id)continue;
         item.setAttribute('aria-pressed',String(on));
         if(k==='follow')item.textContent=on?'✓ Вы подписаны':'Подписаться';
         else if(item.textContent.length===1)item.textContent=on?'♥':'♡';
         else if(k==='favorite')item.textContent=on?'♥ В избранном':'♡ В избранное';
        }
       }
      }
      notice(ok?'Сохранено.':'Не удалось сохранить. Попробуйте ещё раз.');
    }finally{working=false;if(b.isConnected)b.disabled=false;}
  }
  else if(k==='quiz-start'){responses=[];step=0;redrawQuiz();}
  else if(k==='quiz-cancel'){responses=[];step=-1;redrawQuiz();}
  else if(k==='quiz-back'&&step>0){step--;redrawQuiz();}
  else if(k==='quiz-skip'&&step>=0&&step<foxHeroQuiz.length){responses[step]=null;step++;redrawQuiz();}
  else if(k==='quiz-next'&&Number.isInteger(responses[step])){step++;redrawQuiz();}
});
addEventListener('hashchange',()=>{if(route()!=='hero-compare'){step=-1;responses=[];}});
matchMedia('(max-width:940px)').addEventListener('change',()=>{if(route()==='characters'||route().startsWith('hero-'))render(false);});
window.fm5Heroines={active,roster,profile,comparison};
})();


;
(()=>{'use strict';
 const accents=['#ed91bb','#e25d76','#8acaf1','#c58cf4','#e3b2d8','#e4a4b7','#ebc284','#99c6eb'];
 const showcase=[...["/assets/showcase/0ad713c243bbd6eb239deadc403edf768d2fc49a2777b11aa3d3dfa68320dc2f.webp","/assets/showcase/059bad15d3c97a22b371c9bf015a32cf51056fce953ff3dd92300be67896f26c.webp","/assets/showcase/b718a147c2d2200487d154e931c04afa80b3e1817931f8291766fcc1fa2acf54.webp","/assets/showcase/091d507256ad4e8cc6bf23361ce3ead0a8f470906ec191d3ca008e878d9a28ec.webp","/assets/showcase/91f5c56207ae03f5189f4ac8f5c5dc9e0efb06ba1f1797c2b7d4422bfde6e82c.webp"],...Object.values(foxNewHeroArt)];
 window.foxieCharacterStageBackdrop=key=>{
  const i=heroes.findIndex(h=>h[1].toLowerCase()===key);
  return i>=0?{accent:accents[i],url:showcase[i]}:null;
 };
 const portraitsOriginal=foxHeroPortraitChoices;
 foxHeroPortraitChoices=function(hero,index,...args){const choices=portraitsOriginal(hero,index,...args);if(!showcase[index])return choices;return [{id:'foxie-showcase',title:'Фирменный образ · полный рост',src:showcase[index]},...choices];};
 const baseArt=showcase.slice(),baseAccents=accents.slice();
 function syncStage(){
  FoxRoster.rows.forEach((row,i)=>{
   showcase[i]=row.portrait||row.avatar?FoxRoster.image(row.portrait||row.avatar):baseArt[i];
   accents[i]=row.color||baseAccents[i]||'#ed91bb';
  });
 }
 syncStage();
 addEventListener('foxie:roster-updated',()=>{
  syncStage();
  if(!heroes[selected]||!foxShown(heroes[selected]))selected=heroes.findIndex(foxShown);
  if(/^(characters|hero-)/.test(route())&&!document.querySelector('dialog[open],#modal:not([hidden])'))render(false);
 });
 let selected=heroes.findIndex(foxShown), busy=false;
 const safePortrait=i=>{const h=heroes[i],choices=foxHeroPortraitChoices(h,i);return choices[0]?.src||V3['char'+i]};
 const current=(h)=>heroes.indexOf(h);
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.mgMotion==='economy';
 const roster=(i,links=false)=>`<nav class="cu-roster" aria-label="Выбор героини">${foxListMap((h,n)=>links?`<a href="#hero-${h[1]}" aria-current="${i===n}" style="--cu-tint:${accents[n]}"><img data-fui-image="characters.roster.${h[1].toLowerCase()}" src="${foxieAppearanceBlank}" alt=""><span>${h[0]}</span></a>`:`<button type="button" data-cu-select="${n}" aria-pressed="${i===n}" style="--cu-tint:${accents[n]}"><img data-fui-image="characters.roster.${h[1].toLowerCase()}" src="${foxieAppearanceBlank}" alt=""><span>${h[0]}</span></button>`).join('')}</nav>`;
 function stage(i, animate=false){const h=heroes[i],t=foxHeroTraits[i],fav=foxUserRepository.has('heroFavorite',h[1]),follow=foxUserRepository.has('heroFollow',h[0]);return `<section class="cu-stage" data-cu-stage data-fui-bg="characters.scene.${h[1].toLowerCase()}" style="--cu-accent:${accents[i]}" aria-label="Героини FOXIE">
 ${roster(i)}<div class="cu-art ${animate?'cu-enter':''}"><img data-fui-image="characters.stage.${h[1].toLowerCase()}" src="${foxieAppearanceBlank}" alt="${esc(h[0])} — фирменный образ в полный рост" width="1024" height="1536" decoding="async"><span class="cu-index">FOXIE ORIGINALS · ${String(foxShownHeroes.indexOf(h)+1).padStart(2,'0')} / ${String(foxShownHeroes.length).padStart(2,'0')}</span><span class="cu-symbol" aria-hidden="true">✧</span><span class="cu-art-hint">‹ &nbsp; Сменить героиню &nbsp; ›</span></div>
 <div class="cu-detail ${animate?'cu-enter':''}"><span class="cu-kicker">FOXIE / CHARACTER UNIVERSE</span><h1>${h[0]}</h1><p class="cu-sub">${esc(h[4])}</p><p>${esc(t[0]+' '+t[1])}</p><div class="cu-traits">${t[2].map(x=>`<span>${esc(x)}</span>`).join('')}</div><div class="cu-counts"><div><b>${foxLiveHeroCount('arts',h)}</b><small>Арты</small></div><div><b>${foxLiveHeroCount('chapters',h)}</b><small>Главы</small></div><div><b>${foxLiveHeroCount('posts',h)}</b><small>Истории</small></div></div><div class="cu-actions"><button type="button" data-cu-action="gallery">Галерея</button><button type="button" data-cu-action="follow" title="${window.foxieAccount?.isSignedIn()?'Сохраняется в аккаунте FOXIE':'Сохраняется на этом устройстве'}" aria-pressed="${follow}">${follow?'✓ Вы подписаны':'+ Следить'}</button><button type="button" data-cu-action="favorite" title="${window.foxieAccount?.isSignedIn()?'Сохраняется в аккаунте FOXIE':'Сохраняется на этом устройстве'}" aria-pressed="${fav}">${fav?'♥ В фаворитах':'♡ Фаворит'}</button></div><div class="cu-extra">${foxDesktop()?'<button type="button" data-cu-action="compare">Сравнить героинь →</button>':'<a href="#hero-compare">Сравнить героинь →</a>'}</div><p class="cu-status" aria-live="polite"></p></div></section>`;}
 function transform(html,mode,h){const t=document.createElement('template');t.innerHTML=html;const root=t.content.firstElementChild;if(!root)return html;root.classList.add('cu-shell');if(mode==='roster'){const old=root.querySelector('.fh-hero,.fxhero,.fox-group-hero,.fox-group');const n=document.createElement('div');n.innerHTML=stage(selected,true);const s=n.firstElementChild;if(old)old.replaceWith(s);else root.prepend(s);if(root.classList.contains('fh'))root.querySelector('#fh-catalog .fh-scroll')?.remove();}else{root.classList.add('cu-profile');const nav=document.createElement('div');nav.className='cu-profile-nav';nav.innerHTML='<small>FOXIE · ВСЕ ГЕРОИНИ</small>'+roster(current(h),true);const body=root.querySelector('.fox-hero-profile,.fh-profile')||root;body.prepend(nav);}return root.outerHTML;}
 function selectFromRoute(){
  const wanted=foxStageHeroId(),i=wanted===null?-1:heroes.findIndex(h=>h[1]===wanted);
  if(i>=0&&foxShown(heroes[i]))selected=i;
 }
 const desktopRoster=window.charactersPageV2,desktopProfile=window.heroPageV2;
 window.charactersPageV2=function(...args){selectFromRoute();return transform(desktopRoster.apply(this,args),'roster');};
 window.heroPageV2=function(h,...args){selected=current(h);return transform(desktopProfile.call(this,h,...args),'profile',h);};
 const mobile=window.fm5Heroines;if(mobile){const r=mobile.roster,p=mobile.profile;mobile.roster=function(...args){selectFromRoute();return transform(r.apply(this,args),'roster');};mobile.profile=function(h,...args){selected=current(h);return transform(p.call(this,h,...args),'profile',h);};}
 function select(n,focus=false){if(!Number.isInteger(n)||n<0||n>=heroes.length)return;
 const step=n===(selected+1)%heroes.length?1:-1;
 for(let j=0;j<heroes.length&&!foxShown(heroes[n]);j++)n=(n+heroes.length+step)%heroes.length;const old=document.querySelector('[data-cu-stage]');if(!old)return;selected=n;if(foxStageHeroId()&&foxStageHeroId()!==heroes[n][1])history.replaceState(history.state,'','#characters-'+heroes[n][1]);const temp=document.createElement('template');temp.innerHTML=stage(n,true);const fresh=temp.content.firstElementChild;old.replaceWith(fresh);if(focus)document.querySelector(`[data-cu-select="${n}"]`)?.focus({preventScroll:true});const top=Math.max(0,window.scrollY+fresh.getBoundingClientRect().top-(foxDesktop()?52:62));window.scrollTo({top,behavior:'instant'});}
 document.addEventListener('click',async e=>{const pick=e.target.closest('[data-cu-select]');if(pick){select(Number(pick.dataset.cuSelect),e.detail===0);return;}const b=e.target.closest('[data-cu-action]');if(!b)return;const h=heroes[selected],act=b.dataset.cuAction;if(act==='gallery'){openHeroGallery(h[0]);return;}if(act==='compare'){foxClubJump('fox-hero-compare');return;}if(busy)return;busy=true;b.setAttribute('aria-busy','true');try{const ok=await foxUserRepository.toggle(act==='favorite'?'heroFavorite':'heroFollow',act==='favorite'?h[1]:h[0]);if(ok&&route()==='characters'){if(b.isConnected&&heroes[selected]===h){
 const favorite=act==='favorite',on=foxUserRepository.has(favorite?'heroFavorite':'heroFollow',favorite?h[1]:h[0]);
 b.setAttribute('aria-pressed',String(on));
 b.textContent=favorite?(on?'♥ В фаворитах':'♡ Фаворит'):(on?'✓ Вы подписаны':'+ Следить');
 b.closest('[data-cu-stage]').querySelector('.cu-status').textContent='';
}}else if(!ok&&b.isConnected){const status=b.closest('[data-cu-stage]').querySelector('.cu-status');status.textContent='Не удалось сохранить изменение.';}}catch{if(b.isConnected)b.closest('[data-cu-stage]').querySelector('.cu-status').textContent='Не удалось сохранить изменение.';}finally{busy=false;b.removeAttribute('aria-busy');}});
 document.addEventListener('keydown',e=>{const b=e.target.closest('[data-cu-select]');if(!b||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;e.preventDefault();const n=Number(b.dataset.cuSelect);select(e.key==='Home'?0:e.key==='End'?heroes.length-1:(n+(['ArrowRight','ArrowDown'].includes(e.key)?1:heroes.length-1))%heroes.length,true);});
 let swipe=null;document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.target.closest('.cu-art'))swipe={id:e.pointerId,x:e.clientX,y:e.clientY};},{passive:true});document.addEventListener('pointercancel',()=>swipe=null,{passive:true});document.addEventListener('pointerup',e=>{const st=swipe;swipe=null;if(!st||st.id!==e.pointerId||!e.target.closest('.cu-art'))return;const dx=e.clientX-st.x,dy=e.clientY-st.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)select((selected+(dx<0?1:heroes.length-1))%heroes.length);},{passive:true});
 
})();

;
