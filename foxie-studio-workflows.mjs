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
function newsTools(dialog){
 const form=dialog.querySelector('#foxie-news-form');
 if(!form||form.dataset.fwReady)return;
 form.dataset.fwReady='1';
 const drafts=dialog.querySelector('.foxie-news-layout>section');
 if(drafts){
  const fold=make('details');fold.className='fw-drafts';fold.open=matchMedia('(min-width:701px)').matches;
  drafts.before(fold);fold.append(make('summary','Другие публикации'),drafts);
  drafts.addEventListener('click',e=>{
   if(e.target.closest('[data-new],li button')&&matchMedia('(max-width:700px)').matches)fold.open=false;
  });
 }
 for(const field of [form.elements.title,form.elements.body]){
  const hint=make('small');hint.className='fw-count';hint.setAttribute('aria-hidden','true');field.after(hint);
  const update=()=>{const text=field.value.length+' / '+field.maxLength;if(hint.textContent!==text)hint.textContent=text;};
  field.addEventListener('input',update);form.addEventListener('reset',()=>queueMicrotask(update));update();
 }
 form.addEventListener('input',()=>{const card=dialog.querySelector('[data-card]');if(card)card.hidden=true;});
 dialog.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){
   e.preventDefault();if(!e.repeat&&!dialog.querySelector('[data-save]').disabled)dialog.querySelector('[data-save]').click();
  }
 });
}
function activeStep(d,index){
 if(index===3){
  if(!d.querySelector('[data-card]')?.hidden||!d.querySelector('[data-publish]')?.disabled)return 3;
  return d.querySelector('input[name=title]')?.value.trim()&&d.querySelector('textarea[name=body]')?.value.trim()?2:1;
 }
 if(index===1)return [1,2,3].find(i=>!d.querySelector('[data-wizard-panel="'+i+'"]')?.hidden)??0;
 if(index===0)return !d.querySelector('[data-part=release]')?.hidden?3:(!d.querySelector('[data-part=form]')?.hidden?2:1);
 return 0;
}
function decorate(d,index,labels){
 d.dataset.foxWorkflow=String(index);
 if(index===3)newsTools(d);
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

  steps.forEach(([selector,labels],i)=>{
   const d=doc.querySelector(selector);if(!d)return;
   if(!watched.has(d)){watched.add(d);new MutationObserver(queue).observe(d,{attributes:true,attributeFilter:['open','hidden','disabled'],childList:true,subtree:true});}
   if(d.open)decorate(d,i,labels);
  });
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(run);}}
 new MutationObserver(queue).observe(doc.body,{childList:true,subtree:true});
 doc.addEventListener('click',queue);
 window.addEventListener('foxie:studio-ready',queue);queue();
}
