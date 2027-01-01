(()=>{'use strict';
const root=()=>document.getElementById('lf2'),app=document.getElementById('app'), colors=['#ed91bb','#e25d76','#8acaf1','#c58cf4','#e3b2d8'];
const state={mode:'Новое',hero:'',cat:'Все',q:'',sort:'new',tag:'',collection:'',layout:'list',auto:true,count:5};const seen=new Set(),slides=new Map();let rows=[],obs,views,vidObs,prior='',scrollPos=0,dialog,modalOrigin,story=null;const pagesize=5;
const post=id=>foxContentRepository.catalog('posts',id)||rows.find(p=>p.id===id)||null, target=p=>foxContentRepository.find(p.target), rights=x=>foxEntitlement(x), type=x=>recordKind(x), date=p=>{const raw=p?.publishedAt??p?.releaseAt??p?.createdAt??p?.date??'';if(typeof raw==='number'&&Number.isFinite(raw))return raw;const parsed=Date.parse(raw);return Number.isFinite(parsed)?parsed:0;};
const sourcePosts=()=>{if(foxPublicServerOnly)return window.foxieLivingFeedServer?.posts()||[];const explicit=foxContentRepository.published(['posts']).filter(p=>!p.designDemo);const linked=new Set(explicit.map(p=>p.target).filter(Boolean));const chapters=foxContentRepository.published(['chapters']).filter(c=>!c.archived&&!c.draft&&c.status==='published'&&!linked.has(c.id)&&Array.isArray(c.pages)&&c.pages.length);const generated=chapters.map(c=>({id:'feed-'+c.id,title:c.title,type:'Новая глава',image:foxMangaChapterCover(c),desc:c.desc||'',target:c.id,hero:c.hero||'',heroes:Array.isArray(c.heroes)?c.heroes:(c.hero?[c.hero]:[]),author:'FOXIE Studio',authorRole:'team',teamPost:true,publishedAt:c.publishedAt||c.createdAt,createdAt:c.publishedAt||c.createdAt,date:c.date,feedGenerated:true}));const remote=window.foxieLivingFeedServer?.posts()||[], ids=new Set(remote.map(p=>p.id));return [...explicit.filter(p=>!ids.has(p.id)),...generated.filter(p=>!ids.has(p.id)),...remote].filter(p=>date(p)<=Date.now()&&(!p.target||!target(p)||foxPublic(target(p))));};
const getPosts=()=>[...sourcePosts(),...(window.foxieGalleryPacks?.feedRecords?.()??[]),...(window.foxieVideo?.records?.()??[])];
const people=p=>foxShownHeroes.filter(h=>foxHeroLinked(p,h,p.hero||postHero(p))||[p.author,p.authorHero].includes(h[0])||p.authorHero===h[1]||(target(p)&&foxHeroLinked(target(p),h)));
const author=p=>p.authorRole==='team'||p.teamPost||p.author==='FOXIE Studio'?null:heroes.find(h=>[p.author,p.authorHero].includes(h[0])||p.authorHero===h[1])||(!p.author&&kind(p)==='Иллюстрации'?people(p)[0]:null);
const kind=p=>{if(p.serverFeed===true)return p.serverKind==='chapter'?'Манга':p.serverKind==='news'?'Новости':'Иллюстрации';const t=target(p),k=t&&type(t),s=(String(p.type||'')+' '+String(p.category||'')+' '+String(p.title||'')).toLocaleLowerCase('ru');return /закулисье|процесс|behind/i.test(s)?'Закулисье':k==='chapters'||p.target==='manga'||/манга|глава/i.test(s)?'Манга':k==='arts'||/арт|иллюстрац|gif|видео/i.test(s)?'Иллюстрации':k==='products'||p.target==='shop'||/коллекц|подборк|каталог|набор/i.test(s)?'Коллекции':'Новости'};
const tags=p=>[...new Set([...(Array.isArray(p.tags)?p.tags.filter(t=>typeof t==='string'):[]),...people(p).map(h=>h[0]),kind(p)])].filter(Boolean).slice(0,12);
const viewed=id=>seen.has(id)||(S.seenPosts||[]).includes(id);try{const saved=JSON.parse(localStorage.getItem('foxie.livingfeed.seen.v1')||'[]');if(Array.isArray(saved))saved.slice(-2000).filter(x=>typeof x==='string').forEach(x=>seen.add(x));}catch{}let seenTimer;function markSeen(id){if(viewed(id))return;seen.add(id);const p=post(id);if(p)bumpInterest(p);clearTimeout(seenTimer);seenTimer=setTimeout(()=>{try{localStorage.setItem('foxie.livingfeed.seen.v1',JSON.stringify([...seen].slice(-2000)))}catch{}},1200);}const norm=x=>String(x||'').trim().replace(/^#/,'').toLocaleLowerCase('ru');
const isSaved=id=>{const remote=window.foxieSavedAccount?.has('feed',id);return typeof remote==='boolean'?remote:(S.bookmarks||[]).includes(id);};const storageKey='foxie.livingfeed.collections.v1';let collections={};try{const x=JSON.parse(localStorage.getItem(storageKey)||'{}');if(x&&typeof x==='object'&&!Array.isArray(x))collections=Object.fromEntries(Object.entries(x).filter(([k,v])=>k.length<=60&&!['__proto__','constructor','prototype'].includes(k)&&Array.isArray(v)).map(([k,v])=>[k,v.filter(y=>typeof y==='string')]));}catch{}
async function saveCollections(next){return commitV4(()=>{S.lf3Collections=next})}
const image=(s,alt='',eager=false)=>{s=safeimg(s);if(!s)return '';const d=foxRasterDimensions(s);return `<img src="${s}" alt="${esc(alt)}" ${d?`width="${d[0]}" height="${d[1]}"`:''} loading="${eager?'eager':'lazy'}" decoding="async">`};
function thumb(source,_key,alt=''){return image(source,alt)}
const btn=(a,t,v='',pressed=null,cls='')=>`<button type="button" class="lf-btn ${cls}" data-lf="${a}" data-v="${esc(v)}"${a==='notice'?` aria-label="Уведомления: ${esc(v)}"`:a==='follow'?` aria-label="Подписка: ${esc(v)}"`:a==='menu'?' aria-label="Меню публикации"':''}${pressed===null?'':` aria-pressed="${pressed}"`}>${t}</button>`;
// LF3 local extension. All persistent content metadata belongs to the existing state transaction.
const lf3Key='foxie.lf3.preferences.v1';let prefs={};try{prefs=JSON.parse(localStorage.getItem(lf3Key)||'{}')||{}}catch{};if(typeof prefs!=='object'||Array.isArray(prefs))prefs={};
const visitAt=Number(prefs.lastVisit)||0, nowVisit=Date.now(); let entered=false,scrollTimer,restored=false;
const setPrefs=()=>{try{localStorage.setItem(lf3Key,JSON.stringify(prefs))}catch{}};
const validName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=60&&!['__proto__','constructor','prototype'].includes(n);
const idOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,160}$/.test(x);
const fmt=id=>S.lf3Formats?.[id]||{};
const collectionData=()=>S.lf3Collections||collections;
const storySaved=id=>(S.lf3StoryFavorites||[]).includes(id);
const momentSeen=p=>Number(prefs.momentSeen?.[p.id])===fmt(p.id).momentAt;function markMoment(p){prefs.momentSeen??={};prefs.momentSeen[p.id]=fmt(p.id).momentAt;setPrefs();const h=people(p)[0],ring=h&&[...root()?.querySelectorAll('.lf-moment')||[]].find(e=>e.querySelector('[data-lf=hero]')?.dataset.v===h[0]);if(ring&&!storyPosts(h[0]).some(x=>!momentSeen(x)))ring.classList.remove('is-new')}
function storyPosts(name='',archive=false,favorite=false){return getPosts().filter(p=>{const f=fmt(p.id);return f.momentAt&&(!name||people(p).some(h=>h[0]===name))&&(favorite?storySaved(p.id):archive?true:Date.now()-f.momentAt<86400000)}).sort((a,b)=>fmt(b.id).momentAt-fmt(a.id).momentAt)}
function isMissed(p){return !viewed(p.id)&&people(p).some(h=>followed(h[0]));}
function isNew(p){return visitAt>0&&date(p)>visitAt;}
function interest(p){const ids=people(p).map(h=>h[0]);return ids.reduce((n,h)=>n+Math.min(8,Number(prefs.interests?.[h])||0),0)+Math.min(8,Number(prefs.interests?.[kind(p)])||0);}
function bumpInterest(p){prefs.interests??={};for(const k of [...people(p).map(h=>h[0]),kind(p)])prefs.interests[k]=Math.min(100,(Number(prefs.interests[k])||0)+1);setPrefs()}
function rememberScroll(){if(!root()||route()!=='feed')return;const a=[...root().querySelectorAll('[data-lf-post]')].find(x=>x.getBoundingClientRect().bottom>90);prefs.position={y:scrollY,id:a?.dataset.lfPost||'',offset:a?.getBoundingClientRect().top||0,count:state.count,mode:state.mode,hero:state.hero,cat:state.cat,tag:state.tag,q:state.q,sort:state.sort,layout:state.layout};setPrefs()}
function restorePrefs(){if(restored)return;restored=true;const x=prefs.position;if(!x||typeof x!=='object')return;for(const k of ['mode','hero','cat','tag','q','sort','layout'])if(typeof x[k]==='string')state[k]=x[k];if(!modes.includes(state.mode))state.mode='Новое';if(foxPublicServerOnly&&state.sort==='popular')state.sort='new';if(state.mode==='Для вас'&&!prefs.modeExplicit)state.mode='Новое';if(!categories.includes(state.cat))state.cat='Все';state.count=Math.max(5,Math.min(200,Number(x.count)||5));scrollPos=Math.max(0,Number(x.y)||0)}
function storyShelf(favorite=false){const list=storyPosts('',true,favorite);openDialog(favorite?'Избранные Moments':'Архив Moments',`<div class="lf-d-list">${list.map(p=>`<div class="lf-d-row"><b>${esc(p.title)}</b>${btn('lf3-story-one','Смотреть',p.id)}${btn('lf3-story-fav',storySaved(p.id)?'♥':'♡',p.id,storySaved(p.id))}</div>`).join('')||'<p>Здесь появятся отдельно опубликованные истории.</p>'}</div><div class="lf-d-row">${btn('lf3-archive','Все истории')}${btn('lf3-favorites','Избранное')}</div>`)}
function related(p){const t=target(p);const ids=fmt(p.id).productId?[fmt(p.id).productId]:[];if(t&&type(t)==='products')ids.push(t.id);else if(t)for(const x of S.products||[])if(Array.isArray(x.bundleIds)&&x.bundleIds.includes(t.id))ids.push(x.id);return [...new Set(ids)].map(id=>foxContentRepository.catalog('products',id)).filter(x=>x&&foxPublic(x)).slice(0,2)}
function extras(p){const f=fmt(p.id),prod=related(p),vote=S.lf3Votes?.[p.id],poll=Array.isArray(f.poll)&&f.poll.length>=2;return `${poll&&!locked(p)?`<section class="lf3-poll"><b>${esc(f.question||'Опрос FOXIE Studio')}</b>${f.poll.map((x,i)=>btn('lf3-vote',esc(x)+(vote===i?' ✓':''),String(i),vote===i)).join('')}<small>${Number.isInteger(vote)?'Ваш голос сохранён локально.':'Выберите один вариант. Результаты сообщества появятся с сервером.'}</small></section>`:''}${prod.map(x=>`<section class="lf3-related"><div><small>Связанный материал</small><b>${esc(x.title)}</b><small>${isOwned(x.id)?'В вашей библиотеке':esc(money(x.price||0))}</small></div>${btn('product',isOwned(x.id)?'Открыть':'Подробнее',x.id)}</section>`).join('')}`}
function formatEditor(){const list=getPosts();openDialog('Форматы FOXIE Studio · локальный режим',`<p class="lf-d-note">Настройка форматов существующих публикаций. Изменения хранятся в этой копии сайта, без серверной модерации.</p><form data-lf-form="lf3-format"><label>Публикация<select name="post" required>${list.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></label><div data-lf3-fields></div><button>Сохранить формат</button></form>`);const form=dialog.querySelector('form');const fields=()=>{const p=post(form.elements.post.value);if(!p)return;const f=fmt(p.id);form.querySelector('[data-lf3-fields]').innerHTML=`<label><input type="checkbox" name="moment" ${f.momentAt?'checked':''}> Отдельная история Moments</label><label><input type="checkbox" name="compare" ${f.compare?'checked':''}> Сравнение первых двух изображений</label><label>Вопрос опроса<input name="question" maxlength="120" value="${esc(f.question||'')}"></label><label>Варианты (2–5 строк)<textarea name="poll" maxlength="400">${esc((f.poll||[]).join('\n'))}</textarea></label><label>Связанный товар<select name="product"><option value="">Нет</option>${foxContentRepository.published(['products']).map(x=>`<option value="${esc(x.id)}" ${f.productId===x.id?'selected':''}>${esc(x.title)}</option>`).join('')}</select></label>`};form.elements.post.addEventListener('change',fields);fields()}
const tinyCache=new Map(),tinyPending=new Set();let tinyBusy=false;
function makeThumbs(){if(tinyBusy||!root())return;const el=[...root().querySelectorAll('img[data-lf3-mini]')].find(e=>!e.dataset.lf3Done&&e.getBoundingClientRect().bottom>0&&e.getBoundingClientRect().top<innerHeight+250);if(!el)return;el.dataset.lf3Done='1';const src=el.src;if(!/^data:image\/(png|jpeg|webp);/.test(src)||src.length<25000){setTimeout(makeThumbs,30);return}if(tinyCache.has(src)){el.src=tinyCache.get(src);setTimeout(makeThumbs,30);return}tinyBusy=true;const im=new Image();im.onload=()=>{try{const scale=Math.min(1,240/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const d=c.toDataURL('image/webp',.78);if(tinyCache.size>=48)tinyCache.delete(tinyCache.keys().next().value);tinyCache.set(src,d);if(el.isConnected&&el.src===src)el.src=d}catch{}finally{tinyBusy=false;setTimeout(makeThumbs,40)}};im.onerror=()=>{tinyBusy=false;setTimeout(makeThumbs,40)};im.src=src}
function mini(src,alt=''){return image(src,alt).replace('<img ','<img data-lf3-mini ')}
function compareMarkup(p,m){if(locked(p)||!fmt(p.id).compare||m.length<2||m[0].kind!=='image'||m[1].kind!=='image')return '';return `<div class="lf3-compare"><div class="lf3-compare-stage">${image(m[0].src,'До')}${image(m[1].src,'После').replace('<img ','<img class="lf3-after" ')}</div><label>До <input data-lf3-compare type="range" min="0" max="100" value="50" aria-label="Сравнение до и после"> После</label></div>`}
function mediaExtras(p,m,i){if(locked(p)||m.length<2)return '';const compare=compareMarkup(p,m);return `<div class="lf3-film" aria-label="Миниатюры публикации">${m.map((x,j)=>`<button data-lf="lf3-jump" data-v="${j}" aria-label="Медиа ${j+1}" aria-pressed="${i===j}">${x.kind==='image'?mini(x.src):'▶'}</button>`).join('')}</div>${compare?`<details class="lf3-compare-details"><summary>До / после</summary>${compare}</details>`:''}<details class="lf3-collage"><summary>Все изображения · ${m.length}</summary><div>${m.slice(0,12).map((x,j)=>`<button data-lf="lf3-collage" data-v="${j}" aria-label="Открыть медиа ${j+1}">${x.kind==='image'?mini(x.src):'▶'}</button>`).join('')}</div></details>`}

const options=(a,v)=>a.map(([k,t])=>`<option value="${esc(k)}" ${v===k?'selected':''}>${esc(t)}</option>`).join('');
function media(p){const t=target(p),r=t&&rights(t),k=t&&type(t);if((p.club||p.access==='club'||p.access==='paid'||p.price)&&!rights(p).unlocked)return [];
 if(t&&!r.unlocked){let s=k==='arts'?foxArtPublicPoster(t):k==='chapters'&&t.coverPublic?t.image:k==='products'?t.preview:'';if(k==='chapters'&&t.pages?.includes(s))s='';return safeimg(s)?[{src:s,kind:'image'}]:[];}
 const raw=p.attachments||p.images||p.media;let list=Array.isArray(raw)?raw:[];if(!list.length&&k==='products'&&Array.isArray(t.assets))list=t.assets.map(f=>f?.data||f?.src||f?.image||f?.url||'').filter(Boolean);if(!list.length){if(k==='arts')list=[ivSafeVideo(t.media)||t.original||t.image||foxArtPublicPoster(t)];else list=[k==='chapters'?foxMangaChapterCover(t):p.image];}return list.flatMap(x=>{const src=typeof x==='string'?x:x?.src||x?.image||x?.url||'';if(safeimg(src))return [{src,kind:'image'}];if(typeof src==='string'&&/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/]+={0,2}$/.test(src))return [{src,kind:'video'}];return [];});}
function locked(p){const t=target(p);return !!((t&&!rights(t).unlocked)||(p.club||p.access==='club'||p.access==='paid'||p.price)&&!rights(p).unlocked)}
// A presentation filter only. The media services still decide which file can be opened.
function exclusivePost(p){
 return p.locked===true||p.hasClub===true||['paid','club'].includes(p.access);
}
function items(){let a=getPosts().filter(p=>(state.mode!=='Эксклюзив'||exclusivePost(p))&&(!state.hero||people(p).some(h=>h[0]===state.hero))&&(state.cat==='Все'||(state.cat==='От команды'?!author(p):state.cat==='Новости'? !['Иллюстрации','Манга'].includes(kind(p)):kind(p)===state.cat))&&(!state.tag||tags(p).some(t=>norm(t)===norm(state.tag)))&&(!state.q||norm([p.title,p.desc,...tags(p)].join(' ')).includes(norm(state.q)))&&(state.mode!=='Подписки'||people(p).some(h=>followed(h[0])))&&(state.mode!=='Закладки'||isSaved(p.id)&&(!state.collection||collectionData()[state.collection]?.includes(p.id)))&&(state.mode!=='Избранное'||S.favorites.includes(p.id))&&(state.mode!=='История'||viewed(p.id))&&(state.mode!=='Пропущенное'||isMissed(p))&&(state.mode!=='С последнего визита'||isNew(p)));const score=p=>people(p).reduce((n,h)=>n+Number(followed(h[0]))*2+Number((S.favoriteHeroes||[]).includes(h[1])),0)+interest(p);return a.sort((a,b)=>Number(b.pinned===true)-Number(a.pinned===true)||(state.mode==='Популярное'||state.sort==='popular'?((S.comments[b.id]||[]).length+Number(S.likes.includes(b.id)))-((S.comments[a.id]||[]).length+Number(S.likes.includes(a.id))):state.mode==='Для вас'?score(b)-score(a):0)||(state.sort==='old'?date(a)-date(b):date(b)-date(a))||a.id.localeCompare(b.id));}
function mediaMarkup(p){const m=media(p),i=Math.min(slides.get(p.id)||0,Math.max(0,m.length-1)),s=m[i],gate=locked(p);return `${s?(s.kind==='video'&&!gate?`<video controls playsinline preload="none" src="${s.src}"></video>`:`<button type="button" class="lf-image" data-lf="open" aria-label="Открыть материал">${image(s.src,p.title)}</button>`):gate?`<div class="lf-locked">${I('lock')}<b>Эксклюзивный материал</b><span>Откройте полный доступ</span></div>`:''}${gate&&s?'<span class="lf-lock-ribbon">'+I('lock')+' Закрытый материал</span>':''}${m.length>1&&!gate?`<span class="lf-count">${i+1} / ${m.length}</span><button type="button" class="lf-arrow lf-prev" data-lf="slide" data-v="-1" aria-label="Предыдущее изображение">‹</button><button type="button" class="lf-arrow lf-next" data-lf="slide" data-v="1" aria-label="Следующее изображение">›</button>`:''}`;}
function cta(p){const t=target(p);if(!t)return p.target==='shop'?'Смотреть коллекции':p.target==='manga'?'Читать мангу':p.target==='gallery'?'Открыть галерею':'Подробнее';const r=rights(t);return r.state==='owned'?'Открыть приобретённое':type(t)==='chapters'?(r.unlocked?'Читать главу':r.pageLimit?'Читать фрагмент':'Открыть главу'):r.unlocked?'Открыть материал':r.basis==='club'?'Условия доступа':'Открыть за '+money(t.price||0)}
function card(p){
 if(p.galleryPack)return window.foxieGalleryPacks.feedTile(p);
 if(p.serverFeed===true){const entry=window.foxieLivingFeedServer?.card(p);if(entry)return entry;}
 const h=author(p),i=heroes.indexOf(h),commentRows=S.comments[p.id]||[],liked=S.likes.includes(p.id),saved=isSaved(p.id),t=target(p),r=t&&rights(t),record=t?type(t):'',category=kind(p);
 const isArt=category==='Иллюстрации',isManga=category==='Манга',isCollection=category==='Коллекции',isNews=!isArt&&!isManga&&!isCollection;
 const mediaItems=media(p),slide=Math.min(slides.get(p.id)||0,Math.max(0,mediaItems.length-1)),isLocked=locked(p);
 const collectionTiles=isCollection&&mediaItems.length>1&&!isLocked?mediaItems.slice(0,3):[];
 const mediaBlock=collectionTiles.length?`<div class="lf-collection-grid" data-count="${collectionTiles.length}" aria-label="Материалы коллекции">${collectionTiles.map((item,j)=>`<button type="button" class="lf-collection-tile" data-lf="lf3-collage" data-v="${j}" aria-label="Открыть материал ${j+1}">${item.kind==='image'?image(item.src,p.title):'<span class="lf-collection-video">▶ Видео</span>'}${j===2&&mediaItems.length>3?`<span class="lf-collection-more">+${mediaItems.length-3}</span>`:''}</button>`).join('')}</div>`:`${mediaItems.length||isLocked?`<div class="lf-media">${mediaMarkup(p)}</div><div class="lf3-mediaextras">${mediaExtras(p,mediaItems,slide)}</div>`:''}`;
 const label=isArt?'ART GALLERY · ИЛЛЮСТРАЦИЯ':isManga?'FOXIE MANGA / НОВАЯ ГЛАВА':isCollection?'FOXIE ORIGINAL / COLLECTION':category==='Закулисье'?'FOXIE JOURNAL / ЗАКУЛИСЬЕ':'FOXIE JOURNAL / НОВОСТИ';
 const chapterLabel=isManga&&t?.chapterNumber?`Глава ${String(t.chapterNumber).padStart(2,'0')}`:'',volumeLabel=isManga&&Number(t?.volume)>1?`Том ${t.volume}`:'',pageCount=isManga&&Array.isArray(t?.pages)?t.pages.length:0,pageNoun=pageCount%10===1&&pageCount%100!==11?'страница':pageCount%10>=2&&pageCount%10<=4&&!(pageCount%100>=12&&pageCount%100<=14)?'страницы':'страниц',pageText=pageCount?`${pageCount} ${pageNoun}`:'';const chapterFacts=[chapterLabel,volumeLabel].filter(Boolean);
 const collectionCount=Math.max(mediaItems.length,Array.isArray(t?.assets)?t.assets.filter(f=>safeimg(f?.data||f?.src||f?.image||f?.url||'')).length:0);
 const facts=isManga?chapterFacts:[];
 const actionText=isManga?(t&&r?.pageLimit?(r.unlocked?'Читать новую главу':'Читать фрагмент'):r?.unlocked?'Читать новую главу':cta(p)):isCollection?(p.ctaLabel||'Исследовать коллекцию'):isNews?(p.ctaLabel||'Читать подробнее'):cta(p);
 const showAction=isManga||isCollection||isNews||isLocked||!t||record!=='arts'||mediaItems.length>1;
 const stamp=date(p),dateText=stamp?(()=>{const d=new Date(stamp),now=new Date(),time=d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});return d.toDateString()===now.toDateString()?`Сегодня, ${time}`:d.toLocaleDateString('ru-RU');})():String(p.date||'');
 const source=String(p.sourceName||p.source||p.credit||p.origin||'').trim();
 const authorHead=`<header class="lf-author">${thumb(h?A[h[3]]:A.feed3,'A:'+(h?h[3]:'feed3')).replace('<img ',`<img data-fui-image="${h?'feed.author.'+h[1].toLowerCase():'feed.studio'}" `).replace(/\ssrc="[^"]*"/i,' src="'+foxieAppearanceBlank+'"')}<div><b>${h?(matchMedia("(min-width:941px)").matches?esc(h[0]):`<a href="#hero-${esc(h[1])}">${esc(h[0])}</a>`):'FOXIE Studio'}</b><small>${esc(dateText)}${dateText?' · ':''}${esc(category)}</small>${p.pinned?'<span class="lf-pin">Закреплено</span>':''}</div>${btn('menu','•••',p.id,null,'lf-more-menu')}</header>`;
 const editorialHead=`<header class="lf-editorial-head"><div><span class="lf-editorial-symbol">${isManga?I('book'):isCollection?I('layers'):I('sparkles')}</span><span class="lf-editorial-kicker">${label}</span></div>${btn('menu','•••',p.id,null,'lf-more-menu')}</header>`;
 const tagsBlock=`<div class="lf-tags">${tags(p).map(tag=>`<button type="button" data-lf="tag" data-v="${esc(tag)}">#${esc(tag)}</button>`).join('')}</div>`;
 const accessNote=r&&(!r.unlocked||r.state==='owned')?`<small class="lf-access-note">${esc(r.label)}${!r.unlocked&&t?.price?' · '+esc(money(t.price)):''}</small>`:'';
 const lockedCopy=isLocked?`<div class="lf3-locked-copy">${I('lock')} ${esc(r?.label||rights(p).label)} · ${r?.basis==='club'||rights(p).basis==='club'?'Эксклюзивы FOXIE CLUB':'Оригинал после получения доступа'}</div>`:'';
 const actionButton=showAction?btn('open',esc(actionText)+' →',p.id,null,'lf-primary'):'';
 const actionIcons=`<div class="lf-actions"><button type="button" data-lf="like" aria-label="Нравится" aria-pressed="${liked}">${I('heart')} <span>${Number(liked)}</span></button><button type="button" data-lf="comments" aria-label="Комментарии">${I('message-circle')} <span>${commentRows.length}</span></button>${isArt?`<span class="lf-view" title="Локальный просмотр">${I('eye')} <span data-lf-view>${Number(viewed(p.id))}</span></span>`:''}${isNews?`<span class="lf-action-author">FOXIE Studio</span>`:''}${!isManga&&!isCollection?`<button type="button" data-lf="share" aria-label="Поделиться">${I('share')}</button>`:''}${!isNews?`<button type="button" data-lf="save" aria-label="Закладки" aria-pressed="${saved}">${I('bookmark')}</button>`:''}${isManga&&dateText?`<span class="lf-action-date">${esc(dateText)}</span>`:''}</div>`;
 const commentPreview=`<div class="lf-comment-preview" ${commentRows.length?'':'hidden'}>${commentRows.slice(-2).map(c=>`<p><b>${esc(c.name||'Гость')}</b> ${esc(c.text)}</p>`).join('')}</div>`;
 const commentEntry=`<div class="lf-comment-entry"><button type="button" data-lf="comment-open">Написать комментарий</button><form data-lf-form="inline-comment" data-id="${esc(p.id)}" hidden><textarea name="text" maxlength="500" required placeholder="Написать комментарий" aria-label="Написать комментарий"></textarea><div><button type="submit" class="lf-primary">Отправить</button><button type="button" data-lf="comment-cancel">Отмена</button></div><small role="status"></small></form></div>`;
 const commonCopy=`${p.desc?`<p>${esc(p.desc)}</p>`:''}${facts.length?`<div class="lf-type-meta">${facts.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}${accessNote}${tagsBlock}${actionButton}${lockedCopy}${extras(p)}${actionIcons}${commentPreview}${commentEntry}`;const collectionLast=collectionCount%10,collectionLastTwo=collectionCount%100,collectionNoun=collectionLast===1&&collectionLastTwo!==11?'иллюстрация':collectionLast>=2&&collectionLast<=4&&!(collectionLastTwo>=12&&collectionLastTwo<=14)?'иллюстрации':'иллюстраций';const collectionMeta=collectionCount?`<div class="lf-collection-meta">${esc(p.collectionLabel||'Авторская коллекция')} · ${collectionCount} ${collectionNoun}</div>`:'';const collectionCopy=`${collectionMeta}${p.desc?`<p>${esc(p.desc)}</p>`:''}${accessNote}${tagsBlock}${actionButton}${lockedCopy}${extras(p)}${actionIcons}${commentPreview}${commentEntry}`;
 if(isManga){
   const genre=String(p.genre||t?.genre||(Array.isArray(p.tags)?p.tags.filter(x=>!heroes.some(h=>h[0]===x)&&x!=='Манга').slice(0,2).join(' · '):'')).trim();
   return `<article class="lf-post lf-type-manga" data-lf-post="${esc(p.id)}"><header class="lf-editorial-head"><div><span class="lf-editorial-symbol">${I('book')}</span><span class="lf-editorial-kicker">FOXIE MANGA / НОВАЯ ГЛАВА</span></div>${btn('menu','•••',p.id,null,'lf-more-menu')}</header><div class="lf-manga-layout"><div class="lf-manga-cover">${mediaBlock}</div><div class="lf-manga-info"><h3>${esc(p.title)}</h3>${chapterLabel?`<div class="lf-manga-chapter">${esc(chapterLabel)}</div>`:''}${volumeLabel?`<small class="lf-manga-volume">${esc(volumeLabel)}</small>`:''}${genre?`<small class="lf-manga-genre">${esc(genre)}</small>`:''}${p.desc?`<p>${esc(p.desc)}</p>`:''}${pageText?`<small class="lf-manga-pages">${esc(pageText)}</small>`:''}${accessNote}${lockedCopy}</div></div><div class="lf-manga-footer">${showAction?btn('open',esc(actionText)+' →',p.id,null,'lf-primary'):''}${extras(p)}${actionIcons}${commentPreview}${commentEntry}</div></article>`;
 }
 if(isNews){
   return `<article class="lf-post lf-type-news" data-lf-post="${esc(p.id)}">${mediaBlock}${editorialHead}<div class="lf-copy"><h3>${esc(p.title)}</h3>${commonCopy}</div></article>`;
 }
 if(isCollection){
   return `<article class="lf-post lf-type-collection" data-lf-post="${esc(p.id)}">${editorialHead}${mediaBlock}<div class="lf-copy"><h3>${esc(p.title)}</h3>${commonCopy}</div></article>`;
 }
 return `<article class="lf-post lf-type-art" data-lf-post="${esc(p.id)}">${authorHead}${mediaBlock}${source?`<div class="lf-source"><span>${esc(source)}</span></div>`:''}<div class="lf-copy"><h3>${esc(p.title)}</h3>${commonCopy}</div></article>`;
}
const modes=foxPublicServerOnly?['Новое','Подписки','Эксклюзив','Закладки']:['Для вас','Подписки','Новое','Популярное','Закладки','Избранное','История','Пропущенное','С последнего визита'];
const categories=foxPublicServerOnly?['Все','Иллюстрации','Манга','Новости']:['Все','Иллюстрации','Манга','Новости','Закулисье','От команды','Коллекции'];
const feedSort=()=>foxPublicServerOnly?[['new','Сначала новые'],['old','Сначала старые']]:[['new','Сначала новые'],['old','Сначала старые'],['popular','Популярные']];
const feedLabels={Эксклюзив:'Эксклюзив',Новое:'Все публикации',Подписки:'Мои подписки',Закладки:'Сохранённые'};

function pickHero(v,toggle=true){restorePrefs();if(dialog?.open)close();Object.assign(state,{hero:v==='Все'||(toggle&&state.hero===v)?'':v,...(toggle&&route()==='feed'?{}:{mode:'Новое',cat:'Все',q:'',sort:'new',tag:'',collection:''}),count:pagesize});if(route()==='feed'&&root()){refresh();scrollTo({top:0,behavior:'instant'});rememberScroll()}else go('feed')}
function activeStoryButton(){const list=storyPosts(state.hero);return list.length?btn('lf3-live',I('image')+' Истории · '+list.length):''}
function compactTools(){return `<div class="lf3-compact-tools"><select data-lf-select="mode" aria-label="Режим ленты">${options(modes.map(m=>[m,feedLabels[m]||m]),state.mode)}</select><select data-lf-select="cat" aria-label="Категория публикаций">${options(categories.map(c=>[c,c==='Все'?'Все материалы':c]),state.cat)}</select><button class="lf-btn lf3-tools-icon" type="button" data-lf="lf3-tools" aria-label="Поиск и настройки ленты" title="Поиск и настройки ленты"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h7m4 0h5M4 12h3m4 0h9M4 18h10m4 0h2"/><circle cx="13" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></svg></button></div>`}
function searchDialog(){openDialog('Найти публикацию',`<form class="lf-search" data-lf-form="search"><input name="q" type="search" value="${esc(state.q)}" placeholder="Название или тема" aria-label="Найти публикацию"><button class="lf-primary">Найти</button></form>`);dialog?.querySelector('input[name=q]')?.focus({preventScroll:true})}
function compactSettings(){openDialog('Настройки ленты',`<div class="lf-feed-settings"><label>Показать<select data-lf-select="mode">${options(modes.map(m=>[m,feedLabels[m]||m]),state.mode)}</select></label><label>Тип публикации<select data-lf-select="cat">${options(categories.map(c=>[c,c==='Все'?'Все материалы':c]),state.cat)}</select></label><label>Сортировка<select data-lf-select="sort">${options(feedSort(),state.sort)}</select></label><div class="lf-d-list">${btn('subs','Подписки и уведомления')}${foxPublicServerOnly?'':`${btn('calendar','Календарь релизов')}${btn('collections','Личные коллекции')}${activeStoryButton()}${btn('lf3-archive','Архив Moments')}${btn('lf3-favorites','Избранные Moments')}${btn('lf3-prefs','Настройки видео')}${btn('lf3-editor','Форматы Studio')}`}<a class="lf-btn" href="#club" data-lf="close">FOXIE CLUB →</a>${btn('lf3-reset','Сбросить фильтры')}</div></div>`)}
function subscriptions(){return foxListMap(h=>`<div class="lf-person">${thumb(A[h[3]],'A:'+h[3])}<b>${esc(h[0])}</b>${btn('follow',followed(h[0])?'✓':'+',h[0],followed(h[0]))}${btn('notice',I('bell'),h[0],(S.followNotices||[]).includes(h[0]))}</div>`).join('')}
function releaseRecords(){const m=new Map();for(const x of [...foxClubReleases(),...S.arts,...S.chapters,...S.products,...S.posts]){if(!x||!x.releaseAt||!Number.isFinite(Date.parse(x.releaseAt))||x.archived||x.draft||['draft','review','archived'].includes(x.status))continue;m.set(x.id,x)}return [...m.values()].sort((a,b)=>Date.parse(a.releaseAt)-Date.parse(b.releaseAt))}function releases(){return releaseRecords().filter(x=>Date.parse(x.releaseAt)>Date.now())}function due(){return releaseRecords().filter(x=>S.clubReminders?.includes(x.id)&&foxPublic(x)&&Date.parse(x.releaseAt)<=Date.now())}function releaseDetail(id){const x=releaseRecords().find(y=>y.id===id);if(!x)return;const future=Date.parse(x.releaseAt)>Date.now();openDialog('Релиз FOXIE',`<h3>${esc(x.title)}</h3><p>${esc(new Date(x.releaseAt).toLocaleString('ru-RU'))} · ${esc(rights(x).label)}</p><p>${esc(x.desc||'')}</p><div class="lf-d-row">${future?btn('remind',S.clubReminders?.includes(id)?'Выключить напоминание':'Напомнить в FOXIE',id,!!S.clubReminders?.includes(id)):btn('release-open','Открыть материал',id)}${!future&&S.clubReminders?.includes(id)?btn('remind','Убрать напоминание',id,true):''}</div><p class="lf-d-note">Напоминания локальные: появляются при открытии сайта, без push-уведомлений.</p>`)}
function right(){const c=foxContentRepository.published(['chapters']).filter(c=>c.pages?.length).sort((a,b)=>date(b)-date(a))[0],p=foxContentRepository.published(['products']).find(x=>!isOwned(x.id));return `<aside class="lf-right"><section class="lf-panel"><h2>Актуально сегодня</h2>${c?thumb(foxMangaChapterCover(c),'chapter:'+c.id,c.title)+`<b>${esc(c.title)}</b>${btn('chapter',rights(c).unlocked?'Читать':rights(c).pageLimit?'Читать фрагмент':'Открыть главу',c.id,null,'lf-primary')}`:'<p>Новые главы появятся здесь.</p>'}</section><section class="lf-panel"><h2>Темы FOXIE</h2><div class="lf-tags">${[...new Set(getPosts().flatMap(tags))].slice(0,12).map(t=>`<button type="button" data-lf="tag" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div></section><section class="lf-panel"><h2>Ближайшие релизы</h2>${releases().slice(0,5).map(x=>`<div class="lf-release"><b>${esc(x.title)}</b><small>${new Date(x.releaseAt).toLocaleDateString('ru-RU')}</small>${btn('release','Подробнее / напоминание',x.id)}</div>`).join('')||'<p>Пока нет анонсированных дат.</p>'}${btn('calendar','Весь календарь')}</section>${p?`<section class="lf-panel"><h2>Коллекция FOXIE</h2>${thumb(foxShopPoster(p),'product:'+p.id,p.title)}<b>${esc(p.title)}</b><p>${esc(money(p.price))}</p>${btn('product','Подробнее',p.id)}</section>`:''}<section class="lf-panel"><h2>FOXIE CLUB</h2><p>Эксклюзивы, ранний доступ и особые истории.</p><a class="lf-btn" href="#club">${clubActive()?'Мой клуб':'Узнать больше'} →</a></section></aside>`}
function activeFilters(){
 const labels=[state.mode==='Закладки'&&feedLabels[state.mode],state.cat!=='Все'&&state.cat,state.hero,state.tag&&'#'+state.tag,state.q&&'Поиск «'+state.q+'»'].filter(Boolean);
 return labels.length?'<div class="lf-applied"><span>'+esc(labels.join(' · '))+'</span>'+btn('lf3-reset','Сбросить фильтры')+'</div>':'';
}
// The feed combines three independently fetched lists. Keep the banner and
// filters usable immediately, but don't show a different first post per response.
const rendered=new Map();
const loading='<span role="status">Загружаем публикации…</span>';
let batch=null, restorePosition=null, footerMarkup='';
function renderFooter(waiting=false){
 footerMarkup=waiting?loading:end();
 return footerMarkup;
}
function waitingForSources(){
 if(!foxPublicServerOnly)return false;
 if(!batch){
  const first=batch={waiting:true,mediaReady:false};
  // Normally the last response releases the batch immediately. If one
  // service stalls, publish whatever is available and protect that first read.
  first.timer=setTimeout(()=>{
   if(batch!==first)return;
   first.waiting=false;
   syncStream();
  },3200);
  Promise.allSettled([window.foxieGalleryPacks?.prepareFeed?.()||Promise.resolve(),window.foxieVideo?.prepareFeed?.()||Promise.resolve()]).then(()=>{
   if(batch!==first||!first.waiting)return;
   first.mediaReady=true;
   syncStream();
  });
 }
 if(batch.waiting&&batch.mediaReady&&!window.foxieLivingFeedServer?.pending()){
  clearTimeout(batch.timer);
  batch.waiting=false;
 }
 return batch.waiting;
}
function renderCard(item){
 const html=card(item);
 rendered.set(item.id,html);
 return html;
}
function emptyStream(){
 return (foxPublicServerOnly&&(window.foxieLivingFeedServer?.pending?.()||window.foxieLivingFeedServer?.failed())?'':`<div class="lf-panel lf-empty">${I('image')}<b>${state.cat!=='Все'||state.q||state.mode!=='Новое'?'Ничего не найдено':'Здесь пока тихо'}</b><p>${state.mode==='Подписки'?'Следи за героинями, чтобы видеть их новые публикации.':state.mode==='Закладки'?'Сохраняй понравившиеся публикации, чтобы вернуться к ним.':state.cat!=='Все'||state.q?'Попробуй изменить запрос или сбросить фильтры.':'Здесь скоро появятся новые истории и иллюстрации.'}</p>${btn('lf3-reset','Все публикации')}</div>`);
}
function page(){restorePrefs();state.count=Math.max(pagesize,state.count);
 const waiting=waitingForSources();
 rows=waiting?[]:items();
 rendered.clear();
 const tabs=[['Новое','Новинки'],['Подписки','Подписки'],['Эксклюзив','Эксклюзив']];
 const sections=tabs.map(([value,label])=>btn('mode','<span>'+label+'</span>',value,state.mode===value,'tab lf-feed-tab'+(state.mode===value?' sel':''))).join('');
 const skeleton=waiting?'<div class="lf-skel" aria-hidden="true"><i></i><i></i><i></i></div>':'';
 return `<div id="lf2"><main class="lf-main"><section class="lf-feed-toolbar" aria-label="Навигация по ленте">
 <div class="noir-ui"><div class="home"><div class="sticky"><div class="tabs noir-tabs" role="group" aria-label="Раздел ленты">${sections}</div>
 <button type="button" class="icon noir-toggle" aria-label="Фильтры ленты" aria-controls="noir-tools" aria-expanded="false" data-lf="noir-tools">${window.foxNoirView?.ic('settings',22)||I('settings')}</button></div></div></div>
 <div id="noir-tools" hidden><div class="lf-feed-toolbar-top"><div><h1>Лента FOXIE</h1><p class="fx5-feed-lead">Будь в курсе жизни любимых героинь.</p></div><div class="lf-feed-toolbar-actions"><button type="button" data-lf="search" aria-label="Найти публикацию" title="Найти публикацию"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></button><button type="button" data-lf="filters" aria-label="Фильтры и настройки" title="Фильтры"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/></svg></button></div></div></div><div class="lf-feed-sort"><span aria-live="polite"></span><label hidden><select data-lf-select="sort" aria-label="Сортировка публикаций">${options(feedSort(),state.sort)}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></label></div>${activeFilters()}</section><div class="lf-stream">${waiting?skeleton:rows.slice(0,state.count).map(renderCard).join('')||emptyStream()}</div><div class="lf-end" aria-live="polite">${renderFooter(waiting)}</div></main></div>`}
function end(){const remote=window.foxieLivingFeedServer;if(remote?.pending?.()&&state.count>=rows.length)return loading;return remote?.failed()?'<button type="button" class="lf-btn" data-lf="server-retry">Обновить ленту</button>':state.count<rows.length||remote?.hasMore()?btn('more','Показать ещё')+`<label><input type="checkbox" data-lf-auto ${state.auto?'checked':''}> Авто</label>`:`<small>${rows.length?'Ты посмотрел все новые публикации.':'Нет публикаций'}</small>`}
function connect(){if(!root())return;obs?.disconnect();views?.disconnect();vidObs?.disconnect();if('IntersectionObserver'in window){obs=new IntersectionObserver(es=>{if(state.auto&&es.some(e=>e.isIntersecting&&e.target.isConnected))append()},{rootMargin:'200px'});const b=root().querySelector('[data-lf=more]');if(b)obs.observe(b);views=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting){const id=e.target.dataset.lfPost;markSeen(id);const v=e.target.querySelector('[data-lf-view]');if(v)v.textContent='1';views.unobserve(e.target)}}},{threshold:.6});root().querySelectorAll('[data-lf-post]').forEach(e=>{if(!viewed(e.dataset.lfPost))views.observe(e)});vidObs=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(!e.isIntersecting||e.intersectionRatio<.65)v.pause();else if(prefs.autoplay===true&&!document.hidden&&!dialog?.open){root()?.querySelectorAll('video').forEach(x=>{if(x!==v)x.pause()});v.muted=true;v.play().catch(()=>{})}}),{threshold:[0,.65]});root().querySelectorAll('video:not([data-fox-media] video)').forEach(e=>vidObs.observe(e));}setTimeout(makeThumbs,80)}
function append(){
 const feed=root(),remote=window.foxieLivingFeedServer;
 if(!feed||batch?.waiting)return;
 if(state.count>=rows.length){
  if(remote?.hasMore()&&!remote.pending()){
   // Reserve space for the next page even when the previous page ended
   // between local batches, or when auto-loading was turned off.
   state.count=rows.length+pagesize;
   remote.more();
  }
  return;
 }
 obs?.disconnect();
 const start=state.count;
 state.count+=pagesize;
 feed.querySelector('.lf-stream').insertAdjacentHTML('beforeend',rows.slice(start,state.count).map(renderCard).join(''));
 feed.querySelector('.lf-end').innerHTML=renderFooter();
 connect();
}
// The first page may be partial after a timeout or a failed request that is
// retried later. Don't push it down while the reader is still at the top.
function availableRows(stream,reveal){
 const next=items();
 if(!foxPublicServerOnly)return next;
 const label=root().querySelector('.lf-feed-sort > span');
 if(!label)return next;
 const first=stream.firstElementChild?.dataset.lfPost;
 const offset=first&&!reveal?next.findIndex(p=>p.id===first):0;
 const button=label.querySelector('button');
 if(offset>0&&(button||stream.firstElementChild.getBoundingClientRect().bottom>80)){
  if(!button){
   const show=document.createElement('button');
   show.type='button';
   show.className='lf-show-new';
   show.textContent=state.sort==='old'?'Показать ранние ↑':'Показать новые ↑';
   show.onclick=()=>syncStream(true);
   label.replaceChildren(show);
  }
  return next.slice(offset);
 }
 if(button)label.textContent='';
 return next;
}
// Collection and video hearts can change between pagination requests. Compare
// the generated templates, keeping decoded media and live button state intact.
function updateReaction(article,before,next){
 const selector='button[data-fx-pack-like],button[data-clip-heart]';
 const current=article.querySelector(selector),updated=next?.querySelector(selector);
 if(!current||!updated)return false;
 const t=document.createElement('template');
 t.innerHTML=before;
 t.content.querySelector(selector)?.replaceWith(updated.cloneNode(true));
 if(!t.content.firstElementChild?.isEqualNode(next))return false;
 current.setAttribute('aria-pressed',updated.getAttribute('aria-pressed'));
 const count=current.querySelector('span'),value=updated.querySelector('span')?.textContent;
 if(count&&value!=null&&count.textContent!==value)count.textContent=value;
 return true;
}
function syncStream(reveal=false){
 const stream=root()?.querySelector('.lf-stream');
 if(!stream||route()!=='feed'||waitingForSources())return;
 stream.querySelector('.lf-skel')?.remove();
 const prev=new Map([...stream.querySelectorAll(':scope > [data-lf-post]')].map(node=>[node.dataset.lfPost,node]));
 // A late collection or another page of artwork can sort ahead of a video
 // already on screen. Keep the post nearest the viewport centre mounted.
 let anchor=null,top=0;
 if(scrollY>0&&!reveal){
  for(const node of prev.values()){
   const rect=node.getBoundingClientRect();
   if(rect.bottom<=80)continue;
   if(rect.top>=innerHeight)break;
   anchor=node;
   top=rect.top;
   if(rect.bottom>=innerHeight/2)break;
  }
 }
 rows=availableRows(stream,reveal);
 if(anchor)state.count=Math.max(state.count,rows.findIndex(p=>p.id===anchor.dataset.lfPost)+1);
 const visible=rows.slice(0,state.count);
 const keep=new Set(visible.map(item=>item.id));
 let changed=false;
 if(visible.length)stream.querySelector('.lf-empty')?.remove();
 for(const [id,node] of prev){
  if(keep.has(id))continue;
  rendered.delete(id);
  node.remove();
  changed=true;
 }
 // Inline Noir decorations are not feed records. Keep them out of the
 // reconciliation cursor, so existing posts stay mounted during refresh.
 const skipDecoration=node=>node?.matches('[data-noir-feed-offer]')?node.nextElementSibling:node;
 let at=skipDecoration(stream.firstElementChild);
 for(const item of visible){
  const old=prev.get(item.id),before=rendered.get(item.id),html=renderCard(item);
  let node=old;
  if(!old||before!==html){
   const t=document.createElement('template');
   t.innerHTML=html;
   const next=t.content.firstElementChild;
   if(!old||!item.galleryPack||!updateReaction(old,before,next)){
    node=next;
    if(old===at)at=skipDecoration(at.nextElementSibling);
    old?.remove();
    changed=true;
   }
  }
  if(!node)continue;
  if(node!==at){stream.insertBefore(node,at);changed=true;}
  at=skipDecoration(node.nextElementSibling);
 }
 if(!visible.length){
  stream.querySelector(':scope > [data-noir-feed-offer]')?.remove();
  const empty=emptyStream();
  if(!!empty!==!!stream.firstElementChild)stream.innerHTML=empty;
 }
 // Place the decorative card before measuring the scroll anchor, not in
 // a later MutationObserver tick that could move the reading position.
 window.dispatchEvent(new Event('foxie:feed-layout'));
 const footer=root().querySelector('.lf-end'),next=end();
 if(footerMarkup!==next){footerMarkup=next;footer.innerHTML=next;changed=true;}
 if(changed)connect();
 if(anchor?.isConnected){
  const dy=anchor.getBoundingClientRect().top-top;
  if(Math.abs(dy)>1)scrollBy({top:dy,behavior:'instant'});
 }
 restoreScroll();
}
function restoreScroll(){
 if(!restorePosition||batch?.waiting||!root())return;
 const pos=restorePosition;
 restorePosition=null;
 const anchor=pos.id&&[...root().querySelectorAll('[data-lf-post]')].find(x=>x.dataset.lfPost===pos.id);
 const top=anchor?anchor.getBoundingClientRect().top+scrollY-(Number(pos.offset)||0):pos.y;
 if(top>0)scrollTo({top,behavior:'instant'});
}
function refresh(reset=true){
 restorePosition=null;
 if(reset)state.count=pagesize;
 const y=scrollY;
 root().outerHTML=page();
 scrollTo({top:y,behavior:'instant'});
 rememberScroll();
}
function openDialog(title,html,full=false){root()?.querySelectorAll('video').forEach(v=>v.pause());if(!dialog){dialog=document.createElement('dialog');dialog.id='lf2dialog';document.body.append(dialog);dialog.addEventListener('close',()=>{dialog.querySelectorAll('video').forEach(v=>v.pause());modalOrigin?.focus({preventScroll:true});story=null;});}if(!dialog.open)modalOrigin=document.activeElement;dialog.querySelectorAll('video').forEach(v=>v.pause());dialog.className=full?'lf-full':'';dialog.setAttribute('aria-label',title);dialog.innerHTML=`<div class="lf-d-head"><h2>${esc(title)}</h2><button type="button" data-lf="close" aria-label="Закрыть">×</button></div>${html}`;if(full&&story?.kind==='media')dialog.foxieFrames=media(story.posts[story.pos]);else delete dialog.foxieFrames;if(!dialog.open){dialog.showModal();if(dialog.foxieFrames?.length)window.foxieCinemaScreen?.(dialog,document.documentElement)}}
function close(){dialog?.close()}
function queue(){return [...new Set(rows.map(p=>target(p)).filter(t=>t&&type(t)==='arts'&&foxPublic(t)).map(t=>t.id))]}
function openPost(p,fromMedia=false){if(!p)return;markSeen(p.id);const t=target(p),r=t&&rights(t);if((p.club||p.access==='club'||p.access==='paid'||p.price)&&!rights(p).unlocked){openDialog('Доступ ограничен',`<p>Полный материал доступен после получения соответствующего доступа.</p><div class="lf-d-row"><a href="#${rights(p).basis==='club'?'club':'shop'}" data-lf="close">${rights(p).basis==='club'?'FOXIE CLUB':'Магазин'} →</a></div>`);return}if(fromMedia&&!locked(p)&&media(p).length>1){story={kind:'media',posts:[p],pos:0,slide:slides.get(p.id)||0};showStory();return}if(t&&type(t)==='chapters'){openChapter(t.id);return}if(t&&r.canOpen){if(type(t)==='arts'){window.fm2Gallery.view(t.id,queue(),document.activeElement);return}if(type(t)==='products'){showProduct(t.id);return}}if(['manga','gallery','shop','club','characters'].includes(p.target)){go(p.target);return}const m=media(p);if(fromMedia&&m.length&&!locked(p)){story={kind:'media',posts:[p],pos:0,slide:slides.get(p.id)||0};showStory();return}showPost(p.id)}
function showStory(){const p=story.posts[story.pos],m=media(p),s=m[story.slide]||m[0];markSeen(p.id);if(story.kind==='moment')markMoment(p);openDialog(story.kind==='moment'?'FOXIE Moments · '+story.name:p.title,`<div class="lf3-story-progress">${story.posts.map((_,j)=>`<i class="${j<=story.pos?'on':''}"></i>`).join('')}</div><p>${story.pos+1} / ${story.posts.length}${m.length>1?' · '+(story.slide+1)+' / '+m.length:''}</p>${s&&!locked(p)?s.kind==='video'?`<video controls playsinline preload="none" src="${s.src}"></video>`:image(s.src,p.title,true):'<p>Закрытый материал или нет изображения.</p>'}<p>${esc(p.title)}</p><div class="lf-d-row">${btn('story-step','‹',-1)}${btn('story-open','Открыть публикацию',p.id)}${story.kind==='moment'?btn('lf3-story-fav',storySaved(p.id)?'♥':'♡',p.id,storySaved(p.id)):''}${btn('story-step','›',1)}</div>`,true)}
document.addEventListener('mia-seek',e=>{if(dialog?.open&&dialog.contains(e.target)&&story?.kind==='media'&&Number.isInteger(e.detail))step(e.detail-story.slide)});
function step(n){if(!story)return;let p=story.posts[story.pos],len=Math.max(1,media(p).length),next=story.slide+n;if(next>=0&&next<len)story.slide=next;else{let pos=story.pos+n;if(pos<0||pos>=story.posts.length)return;story.pos=pos;story.slide=n<0?Math.max(0,media(story.posts[pos]).length-1):0}showStory()}
function comments(p){openDialog('Комментарии',`<div class="lf-d-list">${(S.comments[p.id]||[]).map(c=>`<div class="lf-d-comment"><b>${esc(c.name||'Гость')}</b><p>${esc(c.text)}</p></div>`).join('')||'<p>Пока нет комментариев.</p>'}</div><form data-lf-form="comment" data-id="${esc(p.id)}"><textarea name="text" maxlength="500" required placeholder="Написать комментарий"></textarea><button type="submit">Отправить</button></form><p class="lf-d-note">Комментарии сохраняются в этом браузере.</p>`)}
function collectionDialog(id=''){openDialog('Личные коллекции',`<div class="lf-d-list">${Object.keys(collectionData()).map(k=>`<div class="lf-d-row"><b>${esc(k)} · ${collectionData()[k].filter(isSaved).length}</b>${id?btn('add-collection',collectionData()[k].includes(id)?'Убрать':'Добавить',k):btn('collection-filter','Открыть',k)}</div>`).join('')||'<p>Создайте первую коллекцию закладок.</p>'}</div><form data-lf-form="collection" data-id="${esc(id)}"><input name="name" maxlength="60" required placeholder="Название коллекции"><button>Создать</button></form><p class="lf-d-note">Локальные подборки этого браузера.</p>`);dialog.dataset.post=id}
function calendar(){openDialog('Календарь релизов',`<div class="lf-d-list">${releases().map(x=>`<p>${esc(new Date(x.releaseAt).toLocaleString('ru-RU'))} · ${esc(x.title)}</p>${btn('release','Подробнее / напоминание',x.id)}`).join('')||'<p>Запланированных релизов пока нет.</p>'}</div><a href="#club" data-lf="close">Календарь клуба →</a>`)}
async function toggle(p,b,field){b.disabled=true;const ok=field==='likes'?await commitV4(()=>{S.likes=S.likes.includes(p.id)?S.likes.filter(x=>x!==p.id):[...S.likes,p.id]}):await foxUserRepository.toggle('postBookmark',p.id);b.disabled=false;if(ok){const on=field==='likes'?S.likes.includes(p.id):isSaved(p.id);b.setAttribute('aria-pressed',String(on));if(field==='likes')b.querySelector('span').textContent=String(Number(on));b.classList.remove('lf-pop');void b.offsetWidth;b.classList.add('lf-pop');if(field==='bookmarks'&&!on&&state.mode==='Закладки')refresh(false);}}
function slide(p,n){if(!p||locked(p))return;const m=media(p);if(m.length<2)return;slides.set(p.id,((slides.get(p.id)||0)+n+m.length)%m.length);const el=[...root().querySelectorAll('[data-lf-post]')].find(x=>x.dataset.lfPost===p.id)?.querySelector('.lf-media');if(el){el.querySelector('video')?.pause();el.innerHTML=mediaMarkup(p);const ex=el.parentElement.querySelector('.lf3-mediaextras');if(ex){const film=ex.querySelector('.lf3-film');film?.querySelectorAll('button').forEach((b,j)=>{const active=j===slides.get(p.id);b.setAttribute('aria-pressed',String(active));if(active){const r=b.getBoundingClientRect(),f=film.getBoundingClientRect();if(r.left<f.left||r.right>f.right)film.scrollLeft+=r.left-f.left-(film.clientWidth-b.clientWidth)/2}})}connect()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){root()?.querySelectorAll('video').forEach(v=>v.pause());dialog?.querySelectorAll('video').forEach(v=>v.pause())}});let drag=null,suppress=0;document.addEventListener('pointerdown',e=>{const el=e.target.closest('#lf2 .lf-media,#lf2dialog.lf-full');if(el&&!e.target.closest('video, .lf-arrow, .lf-d-row, .lf-d-head'))drag={el,x:e.clientX,y:e.clientY,id:e.pointerId}},{passive:true});document.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){suppress=Date.now()+400;if(d.el===dialog)step(dx<0?1:-1);else slide(post(d.el.closest('[data-lf-post]').dataset.lfPost),dx<0?1:-1)}},{passive:true});document.addEventListener('pointercancel',()=>drag=null);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-lf]');if(!b||!b.closest('#lf2,#lf2dialog'))return;const a=b.dataset.lf,v=b.dataset.v||'',p=post(b.closest('[data-lf-post]')?.dataset.lfPost||v);if(Date.now()<suppress&&a==='open')return;
 if(a==='noir-tools'){
  const tools=root().querySelector('#noir-tools');
  tools.hidden=!tools.hidden;
  b.setAttribute('aria-expanded',String(!tools.hidden));
  if(!tools.hidden)for(const img of tools.querySelectorAll('img[data-mn-src]')){img.src=img.dataset.mnSrc;img.removeAttribute('data-mn-src');}
  return;
 }
 if(a==='server-retry')window.foxieLivingFeedServer?.retry();else if(a==='search')searchDialog();else if(a==='filters')compactSettings();else if(a==='comment-open'&&p){const card=b.closest('[data-lf-post]'),form=card?.querySelector('[data-lf-form=inline-comment]'),trigger=card?.querySelector('[data-lf=comment-open]');if(form){form.hidden=false;if(trigger)trigger.hidden=true;form.querySelector('textarea')?.focus({preventScroll:true})}}else if(a==='comment-cancel'&&p){const card=b.closest('[data-lf-post]'),form=card?.querySelector('[data-lf-form=inline-comment]'),trigger=card?.querySelector('[data-lf=comment-open]');if(form){form.reset();form.hidden=true;if(trigger)trigger.hidden=false}}else if(a==='mode'){
  if(!modes.includes(v)||state.mode===v)return;
  state.mode=v;state.collection='';prefs.modeExplicit=true;
  refresh();root().querySelector('.noir-tabs [aria-pressed=true]')?.focus({preventScroll:true});
 }else if(a==='cat'){state.cat=v;refresh()}else if(a==='hero'){pickHero(v)}else if(a==='tag'){state.tag=v;refresh()}else if(a==='reset'){state.hero=state.tag=state.collection='';refresh()}else if(a==='layout'){if(dialog?.open)close();state.layout=state.layout==='list'?'grid':'list';refresh(false)}else if(a==='more')append();else if(a==='close')close();else if(a==='slide')slide(p,Number(v));else if(a==='open')openPost(p,b.classList.contains('lf-image'));else if(a==='like'&&p)toggle(p,b,'likes');else if(a==='save'&&p)toggle(p,b,'bookmarks');else if(a==='comments'&&p)comments(p);else if(a==='share'&&p)fx44SharePost(p.id);else if(a==='menu'&&p){openDialog('Публикация',`<div class="lf-d-list">${btn('story-open','Открыть публикацию',p.id)}${btn('share','Поделиться',p.id)}${btn('collect-post','В личную коллекцию',p.id)}${btn('favorite',S.favorites.includes(p.id)?'Убрать из избранного':'В избранное',p.id)}${btn('report','Пожаловаться',p.id)}</div>`)}else if(a==='report'&&p){close();fx44ReportOpen(p.id)}else if(a==='favorite'&&p){if(await foxUserRepository.toggle('postFavorite',p.id)){close();toast('Избранное обновлено');if(state.mode==='Избранное')refresh(false)}}else if(a==='subs')openDialog('Мои героини',`<div class="lf-d-list">${subscriptions()}</div>`);else if(a==='follow'||a==='notice'){b.disabled=true;const ok=a==='follow'?await foxUserRepository.toggle('heroFollow',v):await commitV4(()=>{const list=S.followNotices||[];S.followNotices=list.includes(v)?list.filter(x=>x!==v):[...list,v]});b.disabled=false;if(ok){if(dialog?.open)openDialog('Мои героини',`<div class="lf-d-list">${subscriptions()}</div>`);refresh(false)}}else if(a==='moment'){const list=storyPosts(v).slice(0,30);if(!list.length){pickHero(v,false);return}story={kind:'moment',name:v,posts:list,pos:0,slide:0};showStory()}else if(a==='story-step')step(Number(v));else if(a==='story-open'&&p){close();openPost(p,false)}else if(a==='collect-post'&&p)collectionDialog(p.id);else if(a==='collections')collectionDialog();else if(a==='collection-filter'){state.mode='Закладки';state.collection=v;close();refresh()}else if(a==='add-collection'){const id=dialog.dataset.post;if(!post(id))return;const list=collectionData()[v]||[],next={...collectionData(),[v]:list.includes(id)?list.filter(x=>x!==id):[...list,id]};if(!isSaved(id)&&!list.includes(id)&&!await foxUserRepository.toggle('postBookmark',id))return;if(await saveCollections(next))collectionDialog(id)}else if(a==='calendar')calendar();else if(a==='release')releaseDetail(v);else if(a==='remind'){b.disabled=true;const ok=await commitV4(()=>{const list=S.clubReminders||[];S.clubReminders=list.includes(v)?list.filter(x=>x!==v):[...list,v]});b.disabled=false;if(ok){foxBadge();releaseDetail(v)}}else if(a==='release-open'){const x=releaseRecords().find(y=>y.id===v);if(x&&foxPublic(x)){close();const k=type(x);if(k==='arts')showArt(v);else if(k==='chapters')openChapter(v);else if(k==='products')showProduct(v);else if(k==='posts')openPost(x)}}else if(a==='chapter'){openChapter(v)}else if(a==='product')showProduct(v);
});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('[data-lf-form]'))return;e.preventDefault();const a=f.dataset.lfForm;if(a==='search'){state.q=f.elements.q.value.trim();if(dialog?.open)close();refresh();return}if(a==='inline-comment'){const id=f.dataset.id,p=post(id),text=f.elements.text.value.trim().slice(0,500),submit=f.querySelector('button[type=submit]');if(!p||!text||!submit||submit.disabled)return;submit.disabled=true;const ok=await commitV4(()=>{if(!post(id))throw Error('Публикация недоступна');(S.comments[id]??=[]).push({name:foxUserRepository.name(),text})});submit.disabled=false;const card=[...root()?.querySelectorAll('[data-lf-post]')||[]].find(x=>x.dataset.lfPost===id);if(ok&&card){const rows=S.comments[id]||[],count=card.querySelector('[data-lf=comments] span'),preview=card.querySelector('.lf-comment-preview'),trigger=card.querySelector('[data-lf=comment-open]');if(count)count.textContent=String(rows.length);if(preview){preview.hidden=false;preview.textContent=rows.slice(-2).map(x=>(x.name||'Гость')+': '+x.text).join(' · ')}f.reset();f.hidden=true;if(trigger){trigger.hidden=false;trigger.textContent='Написать комментарий'} }else if(!ok){const status=f.querySelector('[role=status]');if(status)status.textContent='Комментарий не сохранён. Повторите отправку.'}return}const id=f.dataset.id,b=f.querySelector('button');if(b.disabled)return;b.disabled=true;if(a==='comment'){const p=post(id),t=f.elements.text.value.trim().slice(0,500);if(p&&t&&await commitV4(()=>{(S.comments[id]??=[]).push({name:foxUserRepository.name(),text:t})})){comments(p);const c=[...root().querySelectorAll('[data-lf-post]')].find(x=>x.dataset.lfPost===id);if(c){c.querySelector('[data-lf=comments] span').textContent=String(S.comments[id].length);const prev=c.querySelector('.lf-comment-preview');prev.hidden=false;prev.textContent=S.comments[id].slice(-2).map(x=>x.name+': '+x.text).join(' · ')}}}else if(a==='collection'){const name=f.elements.name.value.trim().slice(0,60);if(name&&validName(name)&&!Object.hasOwn(collectionData(),name)){if(id&&!isSaved(id)&&!await foxUserRepository.toggle('postBookmark',id)){b.disabled=false;return}if(await saveCollections({...collectionData(),[name]:id?[id]:[]}))collectionDialog(id)}else toast('Введите уникальное название')}b.disabled=false;});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-lf^=lf3-]');if(!b||!b.closest('#lf2,#lf2dialog'))return;const a=b.dataset.lf,v=b.dataset.v||'',p=post(b.closest('[data-lf-post]')?.dataset.lfPost||v);if(a==='lf3-tools'){compactSettings()}else if(a==='lf3-live'){const list=storyPosts(state.hero).slice(0,30);if(list.length){story={kind:'moment',name:state.hero||'FOXIE',posts:list,pos:0,slide:0};showStory()}else if(dialog?.open)close()}else if(a==='lf3-reset'){if(dialog?.open)close();Object.assign(state,{mode:foxPublicServerOnly?'Новое':'Для вас',hero:'',cat:'Все',q:'',tag:'',collection:'',sort:'new'});refresh();scrollTo(0,0);rememberScroll()}else if(a==='lf3-jump'&&p){slide(p,Number(v)-(slides.get(p.id)||0))}else if(a==='lf3-collage'&&p&&!locked(p)){slides.set(p.id,Number(v));story={kind:'media',posts:[p],pos:0,slide:Number(v)};showStory()}else if(a==='lf3-archive')storyShelf();else if(a==='lf3-favorites')storyShelf(true);else if(a==='lf3-story-one'&&p&&fmt(p.id).momentAt){story={kind:'moment',name:people(p)[0]?.[0]||'FOXIE Studio',posts:[p],pos:0,slide:0};showStory()}else if(a==='lf3-story-fav'&&p&&fmt(p.id).momentAt){b.disabled=true;if(await commitV4(()=>{const ids=S.lf3StoryFavorites||[];S.lf3StoryFavorites=ids.includes(p.id)?ids.filter(x=>x!==p.id):[...ids,p.id]})){b.textContent=storySaved(p.id)?'♥':'♡';b.setAttribute('aria-pressed',String(storySaved(p.id)))}b.disabled=false}else if(a==='lf3-vote'&&p&&!locked(p)&&fmt(p.id).poll?.[Number(v)]!=null){b.disabled=true;if(await commitV4(()=>{S.lf3Votes={...S.lf3Votes,[p.id]:Number(v)}})){const panel=b.closest('.lf3-poll');panel.querySelectorAll('button').forEach((el,i)=>{el.setAttribute('aria-pressed',String(i===Number(v)));el.textContent=fmt(p.id).poll[i]+(i===Number(v)?' ✓':'')});panel.querySelector('small').textContent='Ваш голос сохранён локально.'}b.disabled=false}else if(a==='lf3-editor')formatEditor();else if(a==='lf3-prefs')openDialog('Видео и уведомления',`<label><input type="checkbox" data-lf3-autoplay ${prefs.autoplay?'checked':''}> Автовоспроизведение видимого видео без звука</label><p class="lf-d-note">Уведомления и настройки подписок остаются локальными.</p>${btn('subs','Уведомления героинь')}`)});
document.addEventListener('input',e=>{if(e.target.matches('#lf2 [data-lf3-compare]'))e.target.closest('.lf3-compare').style.setProperty('--lf3-split',e.target.value+'%')});
document.addEventListener('change',e=>{if(e.target.matches('#lf2dialog [data-lf3-autoplay]')){prefs.autoplay=e.target.checked;setPrefs();if(!prefs.autoplay)root()?.querySelectorAll('video').forEach(v=>v.pause());connect()}});
document.addEventListener('submit',async e=>{const f=e.target;if(!f.matches('[data-lf-form=lf3-format]'))return;e.preventDefault();e.stopImmediatePropagation();const p=post(f.elements.post.value);if(!p)return;const old=fmt(p.id),poll=f.elements.poll.value.split('\n').map(x=>x.trim()).filter(Boolean),question=f.elements.question.value.trim();if(poll.length&&(poll.length<2||poll.length>5||poll.some(x=>x.length>80)||new Set(poll).size!==poll.length||!question)){toast('Нужны вопрос и 2–5 разных вариантов до 80 символов');return}if(f.elements.compare.checked&&media(p).filter(x=>x.kind==='image').length<2){toast('Для сравнения нужны два доступных изображения');return}const next={momentAt:f.elements.moment.checked?(old.momentAt||Date.now()):0,compare:f.elements.compare.checked,question,poll,productId:f.elements.product.value};const b=f.querySelector('button');b.disabled=true;const ok=await commitV4(()=>{S.lf3Formats={...S.lf3Formats,[p.id]:next};if(JSON.stringify(old.poll)!==JSON.stringify(poll)||old.question!==question){if(S.lf3Votes)delete S.lf3Votes[p.id]}});b.disabled=false;if(ok){close();refresh(false);toast('Формат сохранён')}},true);
document.addEventListener('change',e=>{if(e.target.matches('#lf2 [data-lf-select],#lf2dialog [data-lf-select]')){const k=e.target.dataset.lfSelect;state[k]=e.target.value;if(k==='mode'){state.collection='';prefs.modeExplicit=true;setPrefs()}if(dialog?.open)close();refresh()}if(e.target.matches('#lf2 [data-lf-auto]')){state.auto=e.target.checked;connect()}});
addEventListener('scroll',()=>{
 if(route()!=='feed'||!root())return;
 restorePosition=null;
 scrollPos=scrollY;
 clearTimeout(scrollTimer);
 scrollTimer=setTimeout(()=>{rememberScroll();makeThumbs()},220);
},{passive:true});
let mounted=null;
new MutationObserver(()=>{
 const feed=route()==='feed'?root():null;
 if(feed===mounted)return;
 mounted=feed;
 if(feed){
  connect();
  if(prior!=='feed'){
   restorePosition={y:scrollPos,id:!entered&&prefs.position?.id,offset:prefs.position?.offset};
   requestAnimationFrame(restoreScroll);
   if(!entered){entered=true;prefs.lastVisit=nowVisit;setPrefs();}
  }
 }else{
  clearTimeout(scrollTimer);
  clearTimeout(batch?.timer);batch=null;restorePosition=null;rendered.clear();
  obs?.disconnect();views?.disconnect();vidObs?.disconnect();
  if(dialog?.open)close();
 }
 prior=route();
}).observe(app,{childList:true});

const lf3BaseValidate=foxBackupValidate,lf3BaseMerge=foxBackupMerge,lf3BaseExport=exportData;
for(const k of ['lf3Collections','lf3Formats','lf3Votes','lf3StoryFavorites'])foxBackupKeys.add(k);
foxBackupValidate=function(raw){const result=lf3BaseValidate(raw);const map=(v,fn)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length<=2000&&Object.entries(v).every(([k,x])=>fn(k,x));if(raw.lf3Collections!=null&&!map(raw.lf3Collections,(k,v)=>validName(k)&&Array.isArray(v)&&v.length<=2000&&v.every(idOK)))throw Error('Некорректные коллекции FOXIE');if(raw.lf3Formats!=null&&!map(raw.lf3Formats,(k,v)=>idOK(k)&&v&&typeof v==='object'&&Number.isFinite(v.momentAt)&&v.momentAt>=0&&typeof v.compare==='boolean'&&typeof v.question==='string'&&v.question.length<=120&&Array.isArray(v.poll)&&v.poll.length<=5&&v.poll.every(x=>typeof x==='string'&&x.length<=80)&&typeof v.productId==='string'&&(!v.productId||idOK(v.productId))))throw Error('Некорректные форматы FOXIE');if(raw.lf3Votes!=null&&!map(raw.lf3Votes,(k,v)=>idOK(k)&&Number.isInteger(v)&&v>=0&&v<5))throw Error('Некорректные голоса FOXIE');if(raw.lf3StoryFavorites!=null&&(!Array.isArray(raw.lf3StoryFavorites)||!raw.lf3StoryFavorites.every(idOK)))throw Error('Некорректное избранное Moments');return result};
foxBackupMerge=function(local,imported){const r=lf3BaseMerge(local,imported),m=r.merged;const base=local.lf3Collections||collections;if(Object.keys(base).length||imported.lf3Collections){m.lf3Collections={...base};for(const [k,v] of Object.entries(imported.lf3Collections||{}))m.lf3Collections[k]=[...new Set([...(m.lf3Collections[k]||[]),...v])]}for(const key of ['lf3Formats','lf3Votes'])if(local[key]||imported[key]){m[key]={...imported[key],...local[key]};for(const [id,value] of Object.entries(imported[key]||{})){if(!Object.hasOwn(local[key]||{},id))r.stats.activity++;else if(!foxBackupEq(local[key][id],value))r.conflict?.push({id,title:key})}}if(local.lf3StoryFavorites||imported.lf3StoryFavorites)m.lf3StoryFavorites=[...new Set([...(local.lf3StoryFavorites||[]),...(imported.lf3StoryFavorites||[])])];return r};
exportData=function(){if(S.lf3Collections||!Object.keys(collections).length)return lf3BaseExport();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,lf3Collections:collections,backupVersion:44,exportedAt:new Date().toISOString()})],{type:'application/json'}));a.download='foxie-data-v44.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};

window.foxieLivingFeed={version:'4.9.8',page:(...args)=>page(...args)+foxClubPremiumCard('feed'),hero(name){pickHero(name,false)},
subscriptions(){
 restorePrefs();Object.assign(state,{mode:'Подписки',hero:'',cat:'Все',q:'',sort:'new',tag:'',collection:'',count:pagesize});
 closeModal();if(route()==='feed'&&root()){refresh();scrollTo(0,0);}else go('feed');
},
reveal(id){
 if(!root()||route()!=='feed'||!window.foxieLivingFeedServer?.post(id))return false;
 Object.assign(state,{mode:'Новое',hero:'',cat:'Все',q:'',sort:'new',tag:'',collection:''});
 const at=items().findIndex(p=>p.id===id);if(at<0)return false;
 state.count=Math.max(pagesize,at+1);refresh(false);return true;
},serverRefresh:syncStream};
const baseQueue=ivQueue;ivQueue=function(a,context){if(route()==='feed'&&root()&&context==='feed')return queue().map(ivRecord).filter(Boolean);return baseQueue(a,context)};
})();

;
