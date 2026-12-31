function foxInfoPage(id) {
  if(id==='notifications')return '<section class="nc-info-page nc-notice-page"><header class="nc-title nc-personal-title"><a href="#profile" aria-label="Назад">←</a><h1>Уведомления</h1><a href="#profile-settings" aria-label="Настройки">⚙</a></header><div class="nc-tabs nc-search-tabs" aria-label="Тип обновлений" role="group">'+[['all','Все'],['follow','Подписки'],['club','Foxy Club']].map(([key,title])=>'<button type="button" data-nc-notice-tab="'+key+'" aria-pressed="'+(key==='all')+'">'+title+'</button>').join('')+'</div><div class="nc-notice-body" data-nc-notices aria-live="polite"></div></section>';

  if(foxPublicServerOnly&&Object.hasOwn(foxInfoPages,id)){
    const copy={
      about:'FOXIE Studio × Midnight создаёт мир восьми героинь. Это '+foxListMap(h=>h[0]).join(', ')+'. В новостях собраны свежие публикации, а в галерее — иллюстрации и коллекции.',
      support:'Форма сохраняет заметку только в этом браузере. Команда FOXIE её не получит. Не указывайте пароли и платёжные данные.',
      rules:'Открытые материалы доступны гостям. Для просмотра закрытых работ нужен аккаунт с подходящим уровнем Foxy Club. Уровень доступа указан на карточке.',
      privacy:'Профиль, избранное и корзина аккаунта сохраняются на сервере. Настройки этого устройства и история поиска хранятся в браузере. Экспорт охватывает только локальные данные.',
      license:foxInfoPages.license[1],
      terms:'Оплата наборов в магазине пока недоступна. Подписка Foxy Club оформляется отдельно через VK Donut.'
    };
    const controls=id==='support'?'<form class="panel" onsubmit="foxSupportSend(event)"><label class="field">Личная заметка<textarea name="message" maxlength="800" required></textarea></label><button class="btn">Сохранить на устройстве</button><p role="status" data-support-status></p></form>':id==='privacy'?'<button class="btn" onclick="exportData()">Экспорт локальных данных</button>':'';
    return '<section class="nc-info-page"><header class="nc-title nc-personal-title"><a href="#profile" aria-label="Назад">←</a><h1>'+esc(foxInfoPages[id][0])+'</h1></header><div class="nc-info-copy"><p>'+esc(copy[id])+'</p>'+controls+btn('Героини','characters','outline')+'</div></section>';
  }
  const [title,desc]=foxInfoPages[id]||['Страница не найдена','Используйте меню FOXIE, чтобы открыть раздел.'];
  const form=id==='support'?'<form class="panel" onsubmit="foxSupportSend(event)"><label class="field">Сообщение<textarea name="message" maxlength="800" required></textarea></label><button class="btn">Сохранить обращение</button><p role="status" data-support-status></p></form>':id==='privacy'?'<button class="btn" onclick="exportData()">Экспорт копии</button>':'';
  return page(title,desc,form+btn('На главную','home','outline'));
}
;
/* Display real publication updates; no fabricated notification receipts or unread status. */
(()=>{
 const routeHere=()=>route()==='info-notifications', app=document.getElementById('app');
 const valid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
 let host=null,gen=0,mode='all',rows=[],follow=new Set(),cursor=null,seen=new Set(),busy=false,failed=false,loaded=false;
 const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const button=(label,fn)=>{const b=node('button',label);b.type='button';b.className='btn outline';b.onclick=fn;return b;};
 const link=(label,href)=>{const a=node('a',label);a.href=href;a.className='nc-notice-link';return a;};
 const session=()=>window.foxieAccount?.isSignedIn()===true;
 function paint(){
  if(!host?.isConnected||!routeHere())return;
  host.replaceChildren();
  if(!session()){host.append(node('p','Войди, чтобы увидеть обновления по своим подпискам.'),button('Войти',e=>window.foxieAccount?.openLogin(e.currentTarget)));return;}
  if(busy&&!loaded){host.append(node('p','Загружаем обновления…'));return;}
  if(failed&&!loaded){host.append(node('p','Не удалось загрузить обновления.'),button('Повторить',()=>void load()));return;}
  const list=rows.filter(x=>mode==='all'||mode==='club'&&x.club||mode==='follow'&&x.follow);
  if(!list.length)host.append(node('p',mode==='follow'&&!follow.size?'Подпишись на героиню, чтобы видеть её публикации.':'Новых обновлений в этом разделе пока нет.'),link('Героини','#characters'));
  for(const x of list){
   const b=button(x.title,()=>window.foxNoirView?.openPublishedPost(x.id));b.className='nc-notice-row';
   b.append(node('small',(x.club?'Foxy Club':x.follow?'Подписки':'Публикация')+' · '+new Date(x.date).toLocaleDateString('ru-RU')));
   host.append(b);
  }
  if(busy)host.append(node('p','Загружаем ещё…'));
  else if(failed)host.append(button('Повторить',()=>void load(true)));
  else if(cursor)host.append(button('Показать ещё',()=>void load(true)));
  host.append(link('Настройки аккаунта','#profile-settings'));
 }
 async function load(more=false){
  if(!host?.isConnected||!routeHere()||!session()||busy)return;
  const t=gen;busy=true;failed=false;paint();
  try{
   if(!more){const pref=await window.foxieAccount.heroPreference('read');if(t!==gen)return;follow=new Set(pref.follow);rows=[];cursor=null;seen.clear();}
   const api=window.foxieStudioPublic;
   if(!api?.active())throw Error('catalog unavailable');
   const result=await api.livingFeed(more?cursor:null);
   if(t!==gen||!session()||!routeHere())return;
   if(!Array.isArray(result?.items)||result.nextCursor&&seen.has(result.nextCursor))throw Error('Invalid list');
   for(const r of result.items){
    const date=Date.parse(r.publishedAt);
    if(!valid(r.feedId)||!Number.isFinite(date)||date>Date.now()||typeof r.title!=='string'||!r.title.trim()||r.title.length>120||rows.some(x=>x.id===r.feedId))continue;
    if(r.type==='chapter')continue; // manga remains unavailable publicly
    const subscribed=[r.author,r.heroId,...(Array.isArray(r.heroIds)?r.heroIds:[])].some(id=>follow.has(id));
    const club=r.access==='club'&&[1,2,3].includes(r.clubTier);
    if(subscribed||club)rows.push({id:r.feedId,title:r.title,date,follow:subscribed,club});
   }
   cursor=result.nextCursor||null;if(cursor)seen.add(cursor);loaded=true;
  }catch{if(t===gen)failed=true;}
  finally{if(t===gen){busy=false;paint();}}
 }
 function mount(){
  const target=routeHere()?app.querySelector('[data-nc-notices]'):null;
  if(target===host)return;
  ++gen;host=target;rows=[];cursor=null;seen.clear();busy=false;failed=false;loaded=false;mode='all';
  if(host){paint();if(session())void load();}
 }
 let queued=false;
 const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});};
 new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',queue);
 addEventListener('foxie:feed-account-change',()=>{host=null;queue();});
 addEventListener('foxie:studio-public-ready',()=>{if(host&&failed&&!loaded)void load();});
 document.addEventListener('click',e=>{const b=e.target.closest('[data-nc-notice-tab]');if(!b||!routeHere())return;mode=b.dataset.ncNoticeTab;for(const tab of b.parentElement.children)tab.setAttribute('aria-pressed',String(tab===b));paint();});
 queue();
})();
