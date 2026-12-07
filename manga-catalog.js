/* Published server chapters only. Existing original catalog and reader are left intact. */
(()=>{
 'use strict';
 const app=document.getElementById('app'), model=window.foxieMangaPublication;
 if(!app||!model)return;
 const api=()=>window.foxieMangaPublic;
 const here=()=>location.hash==='#manga';
 const ready=()=>api()?.active?.()===true&&typeof api()?.list==='function'&&typeof api()?.open==='function';
 const marker='data-foxie-manga-server';
 const element=(tag,label,cls)=>{const e=document.createElement(tag);if(label)e.textContent=label;if(cls)e.className=cls;return e;};
 let rows=[],cursor=null,error=false,busy=false,loaded=false,changed=0,painted=-1,raf=0,epoch=0;
 const visited=new Set();
 function findSlot(){return app.querySelector('#fox-manga-catalog, #fxMangaCatalog')?.parentElement||app.querySelector('.fox-manga, .fxmanga')||app;}
 function label(c){return c.series+' · том '+c.volume+' · глава '+c.number;}
 function clickButton(caption,fn){const b=element('button',caption,'btn outline');b.type='button';b.addEventListener('click',fn);return b;}
 function chapterRow(c){
  const row=element('article',null,'fxpanel');row.dataset.mangaChapter=c.chapterId;row.tabIndex=-1;
  row.append(element('h3',c.title),element('p',label(c)),
   element('p',c.tier?'FOXIE CLUB · '+c.tier:'Бесплатно'),
   clickButton(c.action,()=>{
    const button=row.querySelector('button');const status=row.querySelector('[role=status]');
    status.textContent='';button.disabled=true;
    Promise.resolve().then(()=>api().open(c.chapterId,{release:c.release,trigger:button}))
     .then(opened=>{if(opened===false)status.textContent='Глава сейчас недоступна.';})
     .catch(()=>{status.textContent='Не удалось открыть главу. Попробуйте ещё раз.';})
     .finally(()=>{button.disabled=false;});
   }));
  const status=element('p');status.setAttribute('role','status');row.append(status);
  return row;
 }
 function paint(){
  if(!here()||!ready())return;
  const slot=findSlot();let panel=app.querySelector('['+marker+']');
  if(!panel){panel=element('section',null,'fxsection');panel.setAttribute(marker,'');panel.setAttribute('aria-label','Новые главы FOXIE');slot.prepend(panel);painted=-1;}
  if(painted!==changed){
   const active=document.activeElement,restoreMore=active===panel.querySelector('[data-manga-more]');
   panel.replaceChildren(element('h2','Новые главы FOXIE'));
   const list=element('div',null,'cards');list.append(...rows.map(chapterRow));panel.append(list);
   const status=element('p',error?'Не удалось загрузить главы.':busy?'Загружаем главы…':rows.length?'':'Новых глав пока нет.');status.setAttribute('role','status');panel.append(status);
   if(error||cursor||busy){const b=clickButton(error?'Повторить':'Показать ещё',()=>void load(!loaded));b.disabled=busy;b.dataset.mangaMore='';panel.append(b);if(restoreMore&&!busy)b.focus({preventScroll:true});}
   painted=changed;
  }

 }
 function queue(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint();});}
 async function load(reset=false){
  if(!here()||!ready()||busy||(!reset&&!cursor))return;
  const ticket=epoch,key=reset?null:cursor;busy=true;error=false;changed++;queue();
  try{
   const result=await api().list(key);
   if(ticket!==epoch||!here())return;
   if(!Array.isArray(result?.items))throw Error('Manga catalog');
   const known=reset?[]:rows.map(c=>({type:'chapter',chapterId:c.chapterId,feedId:c.feedId,title:c.title,series:c.series,
    release:c.release,volume:c.volume,number:c.number,minimumTier:c.minimumTier,freePages:c.freePages,pageCount:c.pageCount,publishedAt:new Date(c.date).toISOString()}));
   rows=model.chapters([...known,...result.items]);loaded=true;
   if(reset)visited.clear();
   if(key)visited.add(key);
   cursor=typeof result.nextCursor==='string'&&/^[A-Za-z0-9_-]{1,160}$/.test(result.nextCursor)&&!visited.has(result.nextCursor)?result.nextCursor:null;
  }catch{if(ticket===epoch)error=true;}
  finally{if(ticket===epoch){busy=false;changed++;queue();}}
 }
 function enter(){if(!here()){epoch++;busy=false;loaded=false;error=false;rows=[];cursor=null;changed++;return;}
  if(ready()&&!loaded&&!error)void load(true);queue();}
 function jump(id,trigger){
  if(!ready()||typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return false;
  return api().open(id,{trigger});
 }
 window.foxieMangaCatalog=Object.freeze({active:ready,open:jump});
 addEventListener('hashchange',enter);
 addEventListener('foxie:manga-public-ready',enter);
 addEventListener('foxie:studio-public-change',()=>{if(here())void load(true);});
 new MutationObserver(queue).observe(app,{childList:true});
 enter();
})();
