const sections = [
 ['art','Арты','Галерея и лента','Иллюстрации для галереи и ленты','M4 4h16v16H4z M4 16l5-6 5 6 3-3 3 3 M16 8h.1'],
 ['news','Новости','Посты в ленте','Тексты и обложки публикаций в ленте','M4 4h13v15a2 2 0 0 0 2 2H5a2 2 0 0 1-2-2V4z M17 9h4v10a2 2 0 0 1-2 2 M7 9h6 M7 13h6 M7 17h3'],
 ['shop','Магазин','Товары и наборы','Состав наборов, обложки и цены','M4 8h16l1 13H3z M9 10V6a3 3 0 0 1 6 0v4'],
 ['media','Файлы','Медиатека','Найдите загруженный файл и откройте связанный арт.','M3 6a2 2 0 0 1 2-2h5l3 3h7a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 11h18'],
 ['interface','Оформление','Баннеры и обложки','Меняйте изображения сайта отдельно для ПК и телефона.','M3 4h18v16H3z M3 10h18 M10 10v10'],
 ['heroes','Героини','Связи материалов','Настройте, что увидят посетители в профилях героинь.','M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2'],
 ['club','FOXIE Club','Уровни и доступ','Проверяйте уровни участников и управляйте доступом.','M3 6l5 4 4-6 4 6 5-4-2 11H5z M6 21h12'],
 ['status','Справочник','Функции Studio','Поиск по инструментам и их возможностям','M4 3h16v18H4z M8 8h8 M8 12h8 M8 16h4'],
 ['archive','Витрины','Массовые операции','Управление видимостью публикаций на сайте','M3 4h18v5H3z M5 9v11h14V9 M10 13h4']
];
function icon(path){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:21,height:21,fill:'none',stroke:'currentColor','stroke-width':1.7,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
 const line=doc.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',path);svg.append(line);return svg;
}
const doc=document;
const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
const auth=()=>location.hash==='#admin'&&window.foxieAccount?.isAdmin()===true;
let current='art', shell, queued=false, receipt, timer;
function showPublished(event){
 const {scope,kind,count}=event.detail||{};
 const messages={art:count>1?'Арты появились в Галерее и Ленте.':'Арт появился в Галерее и Ленте.',manga:'Глава доступна читателям.',shop:'Набор появился на витрине.',news:'Новость появилась в Ленте.',interface:'Новое оформление применено.'};
 if(!auth()||!scope?.isConnected||!messages[kind]||(scope.tagName==='DIALOG'&&!scope.open))return;
 receipt?.remove();clearTimeout(timer);
 const n=el('div');n.className='fox-workspace-receipt';n.setAttribute('role','status');n.setAttribute('aria-atomic','true');
 const mark=el('span','✓');mark.setAttribute('aria-hidden','true');
 n.append(mark,el('strong','Опубликовано'),el('small',messages[kind]));
 scope.append(n);receipt=n;
 timer=setTimeout(()=>{n.remove();if(receipt===n)receipt=null;},3400);
 if(scope.tagName==='DIALOG')scope.addEventListener('close',()=>n.remove(),{once:true});
}
function setArea(key,nav){
 if(!auth()||!nav.isConnected)return;
 current=key;
 nav.removeAttribute('data-expanded');
 sync();
 nav.querySelector('[data-fox-workspace-go="'+key+'"]')?.focus({preventScroll:true});
 shell.querySelector('.fox-workspace-section')?.scrollIntoView({block:'nearest'});
}
function initNav(){
 const nav=el('nav');nav.className='fox-workspace-nav';nav.setAttribute('aria-label','Разделы FOXIE Studio');
 const extra=el('div');extra.className='fw-extra';extra.id='fw-management';
 const menu=el('button');menu.type='button';menu.className='fw-menu';menu.setAttribute('aria-controls',extra.id);
 menu.append(icon('M4 5h6v6H4z M14 5h6v6h-6z M4 15h6v6H4z M14 15h6v6h-6z'),el('strong','Ещё'));
 menu.onclick=()=>{nav.toggleAttribute('data-expanded');sync();};
 nav.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.hasAttribute('data-expanded')){menu.click();menu.focus();return;}
  const list=[...nav.querySelectorAll('button')].filter(n=>n.getClientRects().length),i=list.indexOf(e.target);if(i<0)return;
  const j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:list.length-1}[e.key];
  if(j===undefined)return;e.preventDefault();list[(j+list.length)%list.length].focus();
 });
 sections.forEach(([key,title,sub,desc,path],index)=>{
  const b=el('button');b.type='button';b.dataset.foxWorkspaceGo=key;
  b.append(icon(path),el('strong',title),el('small',sub));
  b.onclick=()=>setArea(key,nav);
  (index<4?nav:extra).append(b);
 });
 nav.append(menu,extra);
 const h=shell.querySelector(':scope > h1');
 h.classList.add('fox-workspace-brand');
 const account=el('button','Профиль');account.type='button';account.className='fw-profile';
 account.prepend(icon(sections[5][4]));account.onclick=()=>{if(auth())window.foxieAccount.openLogin(account);};
 const logo=el('img');logo.src='/pwa/fox-white-192.png';logo.alt='';
 h.replaceChildren(logo,el('span','FOXIE'),el('em','Studio'),account);
 const title=el('div');title.className='fox-workspace-section';title.append(el('h2'),el('p'));
 const archive=el('section');archive.className='fw-archive foxie-studio-panel';
 archive.append(el('h3','Скрыть или вернуть несколько публикаций'),el('p','Выберите разделы и проверьте количество материалов перед подтверждением. Покупки, файлы и черновики сохранятся. Для одной публикации используйте кнопку архива рядом с её названием.'));
 const up=el('button');up.className='fw-up';up.type='button';up.hidden=true;
 up.title='К разделам Studio';up.setAttribute('aria-label',up.title);up.append(icon('M5 11l7-7 7 7 M12 4v16'));
 up.onclick=()=>{
  const selected=nav.querySelector('button[aria-pressed=true]:not(.fw-menu)');
  (selected?.getClientRects().length?selected:menu).focus({preventScroll:true});
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 h.after(nav,title,archive,up);
 return nav;
}
function sync(){
 queued=false;
 if(!auth()){receipt?.remove();shell=null;return;}
 const next=doc.querySelector('#app .foxie-studio-shell[aria-labelledby="foxie-studio-title"]');if(!next)return;
 if(shell!==next){shell=next;current='art';}
 const nav=shell.querySelector(':scope > .fox-workspace-nav')||initNav();
 shell.dataset.foxWorkspace=current;
 for(const b of nav.querySelectorAll('[data-fox-workspace-go]'))b.setAttribute('aria-pressed',String(b.dataset.foxWorkspaceGo===current));
 const menu=nav.querySelector('.fw-menu');
 menu.setAttribute('aria-expanded',String(nav.hasAttribute('data-expanded')));
 menu.setAttribute('aria-pressed',String(sections.findIndex(s=>s[0]===current)>=4));
 const info=sections.find(([key])=>key===current), title=shell.querySelector('.fox-workspace-section');
 if(title.firstElementChild.textContent!==info[1]){title.firstElementChild.textContent=info[1];title.lastElementChild.textContent=info[3];}
 const panel=shell.querySelector('#fox-studio-sections')?.parentElement;
 if(panel)panel.dataset.foxWorkspaceActions='';
 for(const area of shell.querySelectorAll(':scope > section.foxie-studio-panel')){
  if(area.querySelector(':scope > h2')?.textContent==='Материалы героинь')area.dataset.foxWorkspaceHeroes='';
 }
 const section=shell.querySelector('[data-foxie-studio-content]');
 const switcher=section?.querySelector('[data-fox-content-tab="'+current+'"]');
 if(switcher&&switcher.getAttribute('aria-pressed')!=='true')switcher.click();
 const quick=section?.querySelector('.fw-quick');
 if(quick)for(const item of shell.querySelectorAll(':scope > [data-pack-studio],:scope > [data-fox-video-editor]')){
  const pack=item.querySelector('[data-pstudio]');
  if(pack)pack.textContent='Коллекции';
  (pack||item).prepend(icon(pack?'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5':'M3 5h12v14H3z M15 10l6-3v10l-6-3z'));
  quick.append(item);
 }
 const clean=section?.querySelector('[data-studio-launch-archive]');
 if(clean)shell.querySelector('.fw-archive').append(clean);
 const interfacePanel=shell.querySelector('[data-fui-studio-entry]');
 if(current==='interface'&&interfacePanel&&!interfacePanel.open)interfacePanel.open=true;
}
function queue(){if(!queued){queued=true;requestAnimationFrame(sync);}}
let mounted=false;
export function mountStudioWorkspace(){
 if(mounted)return;
 const app=doc.getElementById('app');if(!app)throw Error('Studio root unavailable');mounted=true;
 new MutationObserver(()=>{if(!app.querySelector(".foxie-studio-shell:not([data-fox-workspace])"))queue();else sync();}).observe(app,{childList:true,subtree:true});
 for(const type of ['hashchange','foxie:account','foxie:studio-ready','foxie:studio-session-change'])window.addEventListener(type,queue);
 window.addEventListener('foxie:studio-published',showPublished);
 window.addEventListener('scroll',()=>{
  const up=shell?.querySelector('.fw-up');
  if(up)up.hidden=window.scrollY<Math.max(520,innerHeight*.9);
 },{passive:true});
 window.addEventListener('foxie:studio-home',()=>{
  const nav=shell?.querySelector('.fox-workspace-nav');
  if(auth()&&nav){setArea('art',nav);scrollTo(0,0);}
 });
 queue();
}
