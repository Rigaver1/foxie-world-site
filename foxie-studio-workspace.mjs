const sections = [
 ['art','Арты','Галерея и Лента','Создавайте арты и управляйте опубликованными работами.'],
 ['manga','Манга','Серии, тома и главы','Публикуйте главы и открывайте редактор существующих выпусков.'],
 ['shop','Магазин','Наборы и товары','Собирайте наборы из опубликованных артов и глав.'],
 ['news','Новости','Публикации в Ленте','Готовьте и публикуйте новости FOXIE.'],
 ['interface','Интерфейс','Баннеры и обложки','Меняйте изображения сайта отдельно для ПК и телефона.'],
 ['heroes','Героини','Привязки материалов','Выбирайте, какие главы, истории и наборы показывать в профилях.'],
 ['club','FOXIE CLUB','Участники и доступ','Проверяйте уровни участников и управляйте доступом.'],
 ['media','Медиатека','Серверные файлы','Просматривайте загруженные материалы.'],
 ['status','Состояние','Проверки функций','Откройте список функций и состояние каждого раздела.']
];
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
function focusTab(nav,section){nav.querySelector('[data-fox-workspace-go="'+section+'"]')?.focus({preventScroll:true});}
function sync(){
 queued=false;
 if(!auth()){receipt?.remove();shell=null;return;}
 const next=doc.querySelector('#app .foxie-studio-shell[aria-labelledby="foxie-studio-title"]');if(!next)return;
 if(shell!==next){shell=next;current='art';}
 let nav=shell.querySelector(':scope > .fox-workspace-nav');
 if(!nav){
  nav=el('nav');nav.className='fox-workspace-nav';nav.setAttribute('aria-label','Разделы FOXIE Studio');
  for(const [key,title,sub] of sections){
   const b=el('button');b.type='button';b.dataset.foxWorkspaceGo=key;
   b.append(el('strong',title),el('small',sub));
   b.addEventListener('click',()=>{current=key;sync();focusTab(nav,key);});
   nav.append(b);
  }
  nav.addEventListener('keydown',e=>{
   const list=[...nav.querySelectorAll('button')],i=list.indexOf(e.target);if(i<0)return;
   const j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:list.length-1}[e.key];
   if(j===undefined)return;e.preventDefault();list[(j+list.length)%list.length].focus();
  });
  const h=shell.querySelector(':scope > h1');
  h.classList.add('fox-workspace-brand');
  h.after(nav);
  const title=el('div');title.className='fox-workspace-section';title.append(el('h2'),el('p'));nav.after(title);
 }
 shell.dataset.foxWorkspace=current;
 for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.foxWorkspaceGo===current));
 const info=sections.find(([key])=>key===current), title=nav.nextElementSibling;
 if(title.firstElementChild.textContent!==info[1]){title.firstElementChild.textContent=info[1];title.lastElementChild.textContent=info[3];}
 const panel=shell.querySelector('#fox-studio-sections')?.parentElement;
 if(panel)panel.dataset.foxWorkspaceActions='';
 for(const area of shell.querySelectorAll(':scope > section.foxie-studio-panel')){
  if(area.querySelector(':scope > h2')?.textContent==='Материалы героинь')area.dataset.foxWorkspaceHeroes='';
 }
 const section=shell.querySelector('[data-foxie-studio-content]');
 const switcher=section?.querySelector('[data-fox-content-tab="'+current+'"]');
 if(switcher&&switcher.getAttribute('aria-pressed')!=='true')switcher.click();
 const interfacePanel=shell.querySelector('[data-fui-studio-entry]');
 if(current==='interface'&&interfacePanel&&!interfacePanel.open)interfacePanel.open=true;
}
function queue(){if(!queued){queued=true;requestAnimationFrame(sync);}}
export function mountStudioWorkspace(){
 const app=doc.getElementById('app');if(!app)return;
 new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 for(const type of ['hashchange','foxie:account','foxie:studio-ready','foxie:studio-session-change'])window.addEventListener(type,queue);
 window.addEventListener('foxie:studio-published',showPublished);
 queue();
}
