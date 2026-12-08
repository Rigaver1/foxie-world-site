const doc=document;
const make=(tag,label)=>{const n=doc.createElement(tag);if(label)n.textContent=label;return n};
const steps=[
 ['#fsap-art-dialog',['Выбрать файлы','Настроить арт','Проверить и опубликовать']],
 ['#foxie-studio-manga',['Страницы','Данные главы','Проверка и выпуск']],
 ['#foxie-shop-sets',['Данные набора','Материалы и обложка','Предпросмотр и выпуск']],
 ['#foxie-studio-news',['Текст и обложка','Сохранить черновик','Проверить и выпустить']],
 ['#foxie-studio-media',['Найти загруженный арт','Открыть связанный материал']],
 ['dialog.foxie-hero-editorial',['Выбрать материал','Отметить героинь','Сохранить связь']],
 ['#foxie-club-members',['Найти участника','Проверить уровень','Подтвердить изменение']]
];
const workspace=()=>doc.querySelector('#app [data-fox-workspace]');
function helpers(section){
 const category=section.dataset.foxWorkspace;
 const labels={art:'Каталог артов',manga:'Каталог глав',shop:'Каталог наборов'};
 const catalog=section.querySelector('[data-foxie-studio-content]');
 const heading=catalog?.querySelector(':scope > h2');
 if(heading&&labels[category]&&heading.textContent!==labels[category])heading.textContent=labels[category];
 const input=catalog?.querySelector('input[type=search]');
 if(input&&!input.dataset.foxWorkflow){input.dataset.foxWorkflow='';input.placeholder='Поиск по загруженным записям';}
 const area=section.querySelector('[data-fui-studio-entry] [data-fui-slot]');
 if(!area)return;
 let picker=area.closest('label')?.previousElementSibling;
 const old=picker?.querySelector('[data-fox-interface-page]');
 if(!old&&area.closest('label')){
  picker=make('label','Раздел сайта');const select=make('select');select.dataset.foxInterfacePage='';
  for(const [i,g] of [...area.querySelectorAll('optgroup')].entries()){const o=make('option',g.label);o.value=String(i);select.append(o);}
  if(!select.options.length)return;
  picker.append(select);area.closest('label').before(picker);
  const groups=()=>[...area.querySelectorAll('optgroup')];
  function filter(){
   const i=groups().indexOf(area.selectedOptions[0]?.parentElement);
   if(i>=0){select.value=String(i);groups().forEach((group,j)=>{group.hidden=j!==i;});}
  }
  select.addEventListener('change',()=>{const target=groups()[Number(select.value)]?.querySelector('option');if(target){area.value=target.value;area.dispatchEvent(new Event('change',{bubbles:true}));filter();}});
  area.addEventListener('change',filter);filter();
 }
}
function activeStep(d,index){
 if(index===1)return [1,2,3].find(i=>!d.querySelector('[data-wizard-panel="'+i+'"]')?.hidden)??0;
 if(index===0)return !d.querySelector('[data-part=release]')?.hidden?3:(!d.querySelector('[data-part=form]')?.hidden?2:1);
 return 0;
}
function decorate(d,index,labels){
 d.dataset.foxWorkflow=String(index);
 let trail=d.querySelector(':scope > .fox-workflow-trail');
 if(!trail){
  trail=make('ol');trail.className='fox-workflow-trail';trail.setAttribute('aria-label','Порядок работы');
  for(const label of labels)trail.append(make('li',label));
  const top=d.querySelector(':scope > .foxie-publisher-heading,:scope > header');
  if(top)top.after(trail);else d.prepend(trail);
 }
 const stage=activeStep(d,index);
 [...trail.children].forEach((n,i)=>{const selected=stage===i+1;if(selected&&n.getAttribute('aria-current')!=='step')n.setAttribute('aria-current','step');else if(!selected&&n.hasAttribute('aria-current'))n.removeAttribute('aria-current');});
 if(index===2||index===3){
  const status=d.querySelector(index===2?'[data-status]':'[role=status]');
  const actions=d.querySelector('.foxie-publisher-actions');
  if(status&&actions&&status.parentElement!==actions){status.classList.add('fox-workflow-result');actions.prepend(status);}
 }
 if(index===2){
  const modalBody=d.querySelector('.foxie-publisher-body');
  if(!modalBody?.querySelector('.fox-workflow-shop-label')){
   const form=modalBody?.querySelector('form');
   if(form){const h=make('h3','Данные набора');h.className='fox-workflow-shop-label';form.before(h);}
  }
 }
}
export function mountStudioWorkflows(){
 let scheduled=false, watched=new WeakSet();
 function run(){
  scheduled=false;
  const section=workspace();
  if(!section||location.hash!=='#admin'||window.foxieAccount?.isAdmin()!==true)return;
  helpers(section);
  steps.forEach(([selector,labels],i)=>{
   const d=doc.querySelector(selector);if(!d)return;
   if(!watched.has(d)){watched.add(d);new MutationObserver(queue).observe(d,{attributes:true,attributeFilter:['open','hidden'],childList:true,subtree:true});}
   if(d.open)decorate(d,i,labels);
  });
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(run);}}
 new MutationObserver(queue).observe(doc.body,{childList:true,subtree:true});
 doc.addEventListener('click',queue);
 window.addEventListener('foxie:studio-ready',queue);queue();
}
