/* Authenticated Studio writes are separate; Living Feed consumes only public reading DTOs. */
(()=>{
'use strict';
const UUID=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const heroNames=window.FoxRoster?.names||Object.freeze({MIA:'Мия',EMI:'Эми',RIN:'Рин',AKANE:'Акане',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'});
const CURSOR=/^[A-Za-z0-9_-]{1,160}$/;
let entries=new Map(),cursor=null,visited=new Set(),pending=null,revision=0,error='',inFeed=false, originArt='',originScroll=0;
const here=()=>location.hash==='#feed'||/^#hero-(?:MIA|EMI|AKANE|RIN|YUNA|AYAME|ALICE|SI|H[0-9A-F]{12})$/.test(location.hash);
const api=()=>window.foxieStudioPublic;
const refresh=()=>{window.foxieLivingFeed?.serverRefresh();window.foxNoirHeroes?.refresh();};
const text=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const engagement=new Map(), engageBusy=new Set(), engageVersion=new Map(), summaryAsked=new Set(), commentRetries=new Map();
let engageDialog=null,engagePost='',engageTrigger=null,engagePage=null,engageSeen=new Set(),engageReadBusy=false,engagePostBusy=false,engageRead=0,engageAccount=0,engageOpening=0;
const account=()=>window.foxieAccount;
const engageRequest=(op,args)=>account().feedEngagementRequest(op,args);
const currentVersion=id=>engageVersion.get(id)||0;
const makeElement=(tag,className,value)=>{const n=document.createElement(tag);if(className)n.className=className;if(value!=null)n.textContent=value;return n;};
const makeButton=(label,action)=>{const n=makeElement('button','',label);n.type='button';n.dataset.feedEngage=action;return n;};
const iconHeart='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M12 20.25 4.7 13a4.85 4.85 0 0 1 6.85-6.85l.45.45.45-.45A4.85 4.85 0 0 1 19.3 13Z"/></svg>';
const iconComment='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M20.5 11.6a8.6 8.6 0 0 1-8.8 8.35 9.2 9.2 0 0 1-3-.49l-4.9 1.27 1.36-4.4a7.85 7.85 0 0 1-1.66-4.73 8.6 8.6 0 0 1 8.8-8.35 8.1 8.1 0 0 1 8.2 8.35Z"/><path d="M8.5 11.75h7"/></svg>';
function actionMarkup(id,locked=false){
 if(!account()?.feedEngagementRequest)return '';
 return `<div class="lf-actions lf-engage-actions" data-feed-engage-post="${text(id)}">
  ${locked?'':`<button type="button" class="lf-engage-like" data-feed-engage="like" aria-label="Нравится" aria-pressed="false">${iconHeart}<span class="lf-engage-count" aria-hidden="true">—</span></button>`}
  <button type="button" class="lf-engage-comments" data-feed-engage="comments" aria-label="Комментарии" aria-haspopup="dialog">${iconComment}<span class="lf-engage-label">Комментарии</span><span class="lf-engage-count" aria-hidden="true">—</span></button>
  <small class="lf-engage-post-status" role="status" hidden></small></div>`;
}
function validSummary(s,id){
 return s?.postId===id&&Number.isSafeInteger(s.likes)&&s.likes>=0&&Number.isSafeInteger(s.comments)&&s.comments>=0&&typeof s.liked==='boolean';
}
function rememberSummary(s,id){
 if(!validSummary(s,id))return false;
 engagement.set(id,{studioStart:Number.isInteger(s.studioStart)&&s.studioStart>0&&s.studioStart<=300?s.studioStart:0,likes:s.likes,comments:s.comments,liked:s.liked});
 return true;
}
function setText(node,value){if(node&&node.textContent!==String(value))node.textContent=value;}
function paintOneActions(root){
 const id=root.dataset.feedEngagePost,s=engagement.get(id),like=root.querySelector('.lf-engage-like'),view=root.querySelector('.lf-engage-comments');
 if(!view)return;
 if(!like){setText(view.querySelector('.lf-engage-count'),s?s.comments:'—');view.setAttribute('aria-label',s?'Комментарии · '+s.comments:'Комментарии');return;}
 const liked=s?.liked||false,start=s?.studioStart||0,total=(s?.likes||0)+start;
 let credit=root.querySelector('.lf-start-credit');
 if(start&&!credit){credit=document.createElement('small');credit.className='lf-start-credit';credit.style.cssText='font-size:11px;opacity:.78;white-space:nowrap';like.after(credit);}
 if(credit){credit.hidden=!start;setText(credit,start+' от Studio');}
 like.title=start?'Реакции читателей — '+s.likes+' · От Studio — '+start:'';
 like.disabled=engageBusy.has(id);
 like.setAttribute('aria-pressed',String(liked));
 like.setAttribute('aria-label',(liked?'Убрать отметку «Нравится»':'Нравится')+(s?' · '+total+' '+like.title:''));
 like.setAttribute('aria-busy',String(engageBusy.has(id)));
 view.setAttribute('aria-label','Комментарии'+(s?' · '+s.comments:''));
 if(liked&&!like.dataset.wasLiked&&engageBusy.has(id)){
  const icon=like.querySelector('svg');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)icon?.animate([{transform:'scale(.86)'},{transform:'scale(1.24)',offset:.52},{transform:'scale(1)'}],{duration:270,easing:'ease-out'});
 }
 if(liked)like.dataset.wasLiked='true';else delete like.dataset.wasLiked;
 setText(like.querySelector('.lf-engage-count'),s?total:'—');
 setText(view.querySelector('.lf-engage-count'),s?s.comments:'—');
}
function actionsInFeed(){return document.querySelectorAll('#lf2 [data-feed-engage-post]');}
function paintEngagement(id){for(const root of actionsInFeed())if(!id||root.dataset.feedEngagePost===id)paintOneActions(root);}
function postStatus(id,msg){
 for(const root of actionsInFeed()){
  if(root.dataset.feedEngagePost!==id)continue;
  const n=root.querySelector('.lf-engage-post-status');setText(n,msg);n.hidden=!msg;
 }
}
let paintScheduled=false;
function scheduleEngagement(){
 if(paintScheduled)return;
 paintScheduled=true;
 requestAnimationFrame(()=>{paintScheduled=false;if(!here()||!account()?.feedEngagementRequest)return;void syncEngagement();});
}
setInterval(()=>{
 if(document.hidden||!here())return;
 for(const id of summaryAsked){
  const post=entries.get(id);
  if(post&&!post.locked&&Date.now()-post.publishedAt<73*3600000&&!engageBusy.has(id))summaryAsked.delete(id);
 }
 scheduleEngagement();
},300000);
async function syncEngagement(){
 paintEngagement();
 const seen=new Set([...actionsInFeed()].map(n=>n.dataset.feedEngagePost).filter(id=>UUID.test(id)&&entries.has(id)));
 const pending=[...seen].filter(id=>!summaryAsked.has(id));
 for(const id of pending)summaryAsked.add(id);
 const ticket=engageAccount;
 for(let i=0;i<pending.length;i+=30){
  const ids=pending.slice(i,i+30), versions=new Map(ids.map(id=>[id,currentVersion(id)]));
  try{
   const data=await engageRequest('summary',{ids});
   if(ticket!==engageAccount||!here())return;
   if(!Array.isArray(data?.items))throw Error('Missing Feed summary');
   for(const s of data.items)if(versions.has(s?.postId)&&versions.get(s.postId)===currentVersion(s.postId))rememberSummary(s,s.postId);
   paintEngagement();
  }catch{if(ticket!==engageAccount||!here())return;/* Manual action retries, not a MutationObserver loop. */}
 }
}
window.addEventListener('online',()=>{
 if(!here())return;
 for(const id of summaryAsked)if(!engagement.has(id))summaryAsked.delete(id);
 scheduleEngagement();
 if(error)void load(error!=='more');
});
function loginFor(button){
 account()?.openLogin?.(button);
}
function getDialog(){
 if(engageDialog)return engageDialog;
 const dlg=makeElement('dialog','lf-engage-dialog');
 dlg.setAttribute('aria-labelledby','lf-engage-dialog-title');
 dlg.innerHTML=`<header class="lf-engage-header"><span class="lf-engage-grip" aria-hidden="true"></span><div class="lf-engage-heading"><h2 id="lf-engage-dialog-title">Комментарии</h2><p data-fe="title"></p></div><button type="button" class="lf-engage-close" data-feed-engage="close" aria-label="Закрыть комментарии"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
  <div class="lf-engage-scroll">
   <ul data-fe="list" aria-label="Комментарии"></ul>
   <div data-fe="empty" class="lf-engage-empty" hidden><span class="lf-engage-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.6 8.6 0 0 1-9 8.5 9.7 9.7 0 0 1-3.1-.5L4 21l1.5-4A8 8 0 0 1 3 11.5 8.6 8.6 0 0 1 12 3a8.6 8.6 0 0 1 9 8.5Z"/><path d="M8.5 11.5h7"/></svg></span><strong>Комментариев пока нет</strong></div>
   <button type="button" class="lf-engage-more" data-feed-engage="more" hidden>Показать ещё</button>
  </div>
  <footer class="lf-engage-footer"><p data-fe="status" role="status"></p><p class="lf-engage-guest" data-fe="guest" hidden>Войди, чтобы оставить комментарий.</p><button type="button" class="lf-engage-primary lf-engage-write" data-feed-engage="write">Написать</button>
   <form data-fe="form" hidden><label>Комментарий<textarea name="comment" rows="3" maxlength="1000" placeholder="Что думаешь о публикации?" required></textarea></label>
    <div class="lf-engage-form-actions"><output data-fe="count" aria-hidden="true">0 / 1000</output><button type="button" data-feed-engage="cancel">Отмена</button><button type="submit" class="lf-engage-primary" disabled>Отправить</button></div></form></footer>`;
 dlg.addEventListener('close',()=>{
  ++engageRead;engageReadBusy=false;engagePostBusy=false;engagePost='';
  if(engageTrigger?.isConnected)engageTrigger.focus({preventScroll:true});
  engageTrigger=null;
 });
 const form=dlg.querySelector('form');
 form.addEventListener('submit',sendComment);
 form.elements.comment.addEventListener('input',paintComposer);
 document.body.append(dlg);engageDialog=dlg;return dlg;
}
const part=name=>engageDialog?.querySelector('[data-fe="'+name+'"]');
const dialogAction=name=>engageDialog?.querySelector('[data-feed-engage="'+name+'"]');
function paintComposer(){
 const form=part('form'),field=form.elements.comment;
 setText(part('count'),field.value.length+' / '+field.maxLength);
 const submit=form.querySelector('[type=submit]');
 submit.disabled=engagePostBusy||!field.value.trim();
 submit.textContent=engagePostBusy?'Отправляю…':'Отправить';
 field.readOnly=engagePostBusy;
 dialogAction('cancel').disabled=engagePostBusy;
}
function dialogStatus(value){setText(part('status'),value);}
function commentItem(row){
 if(!UUID.test(row?.id||'')||typeof row?.body!=='string'||typeof row?.author!=='string'||typeof row?.createdAt!=='string')return null;
 const date=new Date(row.createdAt);
 if(!Number.isFinite(date.getTime()))return null;
 const li=makeElement('li','lf-engage-comment');
 const header=makeElement('div','lf-engage-comment-meta');
 const author=makeElement('strong','',row.author.slice(0,120));
 const time=makeElement('time','',new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium',timeStyle:'short'}).format(date));
 time.dateTime=date.toISOString();header.append(author,time);
 const initials=(row.author.trim().match(/[\p{L}\p{N}]+/gu)||[]).slice(0,2).map(word=>[...word][0].toLocaleUpperCase('ru')).join('')||'•';
 const avatar=makeElement('span','lf-engage-avatar',initials);avatar.setAttribute('aria-hidden','true');
 const content=makeElement('div','lf-engage-comment-content');
 content.append(header,makeElement('p','',row.body.slice(0,3000)));li.append(avatar,content);return li;
}
async function loadComments(first=false){
 if(!engageDialog?.open||engageReadBusy||!engagePost||(!first&&!engagePage))return;
 const postId=engagePost,ticket=engageRead,after=first?null:engagePage;
 engageReadBusy=true;dialogAction('more').disabled=true;dialogStatus('Загружаю комментарии…');
 try{
  const data=await engageRequest('comments',{postId,after});
  if(ticket!==engageRead||!engageDialog.open)return;
  if(!Array.isArray(data?.items))throw Error('Missing comments');
  if(first){part('list').replaceChildren();engageSeen=new Set();}
  for(const row of data.items.slice(0,60)){
   if(engageSeen.has(row?.id))continue;
   const node=commentItem(row);if(!node)continue;
   engageSeen.add(row.id);part('list').append(node);
  }
  engagePage=UUID.test(data.nextCursor||'')&&data.nextCursor!==after?data.nextCursor:null;
  part('empty').hidden=!!engageSeen.size;dialogStatus('');
  dialogAction('more').hidden=!engagePage;dialogAction('more').textContent='Показать ещё';
 }catch{
  if(ticket!==engageRead||!engageDialog.open)return;
  dialogStatus('Не удалось загрузить комментарии.');
  dialogAction('more').hidden=false;dialogAction('more').textContent='Повторить';
 }finally{if(ticket===engageRead&&engageDialog.open){engageReadBusy=false;dialogAction('more').disabled=false;}}
}
function openComments(id,button){
 const post=entries.get(id);if(!post)return;
 const d=getDialog();
 if(d.open)return;
 engageOpening++;engageRead++;engageReadBusy=false;engagePostBusy=false;engagePost=id;engageTrigger=button;engagePage=null;engageSeen=new Set();
 part('title').textContent=post.title;part('list').replaceChildren();part('form').reset();part('form').hidden=true;part('empty').hidden=true;
 const signedIn=!!account()?.isSignedIn?.();
 part('guest').hidden=signedIn;
 dialogAction('write').textContent=signedIn?'Написать комментарий':'Войти';
 paintComposer();
 dialogAction('more').hidden=true;dialogAction('write').hidden=false;
 d.showModal();dialogAction('close').focus({preventScroll:true});void loadComments(true);
}
function startWriting(){
 if(!account()?.isSignedIn?.()){
  const original=engageTrigger;engageTrigger=null;engageDialog.close();loginFor(original);return;
 }
 dialogAction('write').hidden=true;part('form').hidden=false;paintComposer();part('form').elements.comment.focus({preventScroll:true});
}
function finishWriting(restoreFocus=true){
 part('form').hidden=true;dialogAction('write').hidden=false;
 if(restoreFocus)dialogAction('write').focus({preventScroll:true});
}
async function sendComment(event){
 event.preventDefault();
 if(engagePostBusy||!engagePost||!engageDialog?.open)return;
 if(!account()?.isSignedIn?.()){dialogStatus('Вход закончился. Войди снова.');return;}
 const form=event.currentTarget,body=form.elements.comment.value.trim(),id=engagePost;
 if(!body||[...body].length>1000){dialogStatus('Введите комментарий до 1000 символов.');return;}
 const old=commentRetries.get(id),requestId=old?.body===body?old.requestId:crypto.randomUUID();
 commentRetries.set(id,{requestId,body});
 const ticket=engageRead,opening=engageOpening,session=engageAccount,version=currentVersion(id)+1;
 engageVersion.set(id,version);engagePostBusy=true;paintComposer();
 dialogStatus('');
 try{
  const result=await engageRequest('addComment',{postId:id,body,requestId});
  if(session!==engageAccount)return;
  const node=commentItem(result?.item);
  if(!node||!validSummary(result?.summary,id))throw Error('Unconfirmed comment');
  if(commentRetries.get(id)?.requestId===requestId)commentRetries.delete(id);
  if(currentVersion(id)===version)rememberSummary(result.summary,id);paintEngagement();
  if(ticket!==engageRead||!engageDialog.open)return;
  // Cancel an older read before inserting the confirmed comment.
  ++engageRead;engageReadBusy=false;dialogAction('more').disabled=false;
  if(!engageSeen.has(result.item.id)){engageSeen.add(result.item.id);part('list').prepend(node);}
  part('empty').hidden=true;
  form.reset();dialogStatus('Комментарий опубликован.');finishWriting();
 }catch(e){
  if(ticket===engageRead&&engageDialog.open)dialogStatus(e?.code==='SESSION_REQUIRED'?'Вход закончился. Войди снова.':'Не удалось подтвердить отправку. Текст сохранён. Можно повторить.');
 }finally{if(session===engageAccount&&engagePost===id&&engageDialog.open&&opening===engageOpening){engagePostBusy=false;paintComposer();}}
}
async function doLike(id,button){
 if(engageBusy.has(id))return;
 if(!account()?.isSignedIn?.()){loginFor(button);return;}
 const epoch=engageAccount,version=currentVersion(id)+1;
 engageBusy.add(id);engageVersion.set(id,version);paintEngagement(id);postStatus(id,'');
 try{
  let before=engagement.get(id);
  if(!before){
   const initial=(await engageRequest('summary',{ids:[id]}))?.items?.find(s=>s?.postId===id);
   if(epoch!==engageAccount)return;
   if(!rememberSummary(initial,id))throw Error('Missing Feed summary');
   before=engagement.get(id);
  }
  const next=await engageRequest('like',{postId:id,liked:!before.liked});
  if(epoch!==engageAccount)return;
  if(!validSummary(next,id))throw Error('Unconfirmed Feed like');
  if(currentVersion(id)===version){rememberSummary(next,id);paintEngagement(id);}
  else{engagement.delete(id);summaryAsked.delete(id);scheduleEngagement();}
 }catch(e){
  if(epoch===engageAccount){
   postStatus(id,e?.code==='SESSION_REQUIRED'?'Войди снова, чтобы поставить сердечко.':'Не удалось подтвердить сердечко. Попробуй ещё раз.');
   // Reconcile an unknown write result before allowing the next toggle.
   engagement.delete(id);summaryAsked.delete(id);scheduleEngagement();
  }
 }finally{if(epoch===engageAccount){engageBusy.delete(id);paintEngagement(id);}}
}
document.addEventListener('click',e=>{
 const button=e.target.closest?.('[data-feed-engage]');
 if(!button||button.disabled)return;
 const act=button.dataset.feedEngage;
 const id=button.closest('#lf2 [data-feed-engage-post]')?.dataset.feedEngagePost;
 if(id&&here()&&entries.has(id)){
  if(act==='like')void doLike(id,button);
  else if(act==='comments')openComments(id,button);
 }else if(engageDialog?.open&&engageDialog.contains(button)){
  if(act==='close')engageDialog.close();
  else if(act==='write')startWriting();
  else if(act==='more')void loadComments(!engagePage);
  else if(act==='cancel'&&!engagePostBusy){part('form').reset();finishWriting();}
 }
});
function resetEngagement(){
 engageAccount++;engagement.clear();engageBusy.clear();engageVersion.clear();summaryAsked.clear();commentRetries.clear();
 if(engageDialog?.open)engageDialog.close();
 scheduleEngagement();
}
window.addEventListener('foxie:feed-account-change',resetEngagement);
window.addEventListener('online',()=>{summaryAsked.clear();scheduleEngagement();});
const engagementApp=document.getElementById('app');
if(engagementApp)new MutationObserver(scheduleEngagement).observe(engagementApp,{childList:true,subtree:true});

const engagementStyle=document.createElement('style');engagementStyle.id='foxie-feed-engagement-style';
engagementStyle.textContent=`/* Server-backed Feed engagement: inactive local fixture actions are deliberately absent. */
#lf2 .lf-post:not([data-studio-feed-id]) :is([data-lf="like"],[data-lf="comments"],[data-lf="comment"],[data-lf="comment-open"],.lf-comment-entry,.lf-comment-preview){display:none!important}
#lf2 .lf-actions.lf-engage-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:9px}
#lf2 .lf-engage-actions button{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:52px;padding:0 12px;border:1px solid #ffffff1e;border-radius:14px;background:#18141b;color:#f2e7ef;font:inherit;font-size:.81rem;font-weight:650;line-height:1;cursor:pointer;transition:background .16s ease,color .16s ease,border-color .16s ease,transform .13s ease}
#lf2 .lf-actions.lf-engage-actions button[data-feed-engage]{min-block-size:44px!important;min-inline-size:52px!important;padding-inline:12px!important}
#lf2 .lf-engage-actions button:active:not(:disabled){transform:scale(.94)}
#lf2 .lf-engage-actions button svg,.lf-engage-close svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
#lf2 .lf-engage-actions .lf-engage-count{font-variant-numeric:tabular-nums;color:#cbbcc8}
#lf2 .lf-engage-actions [aria-pressed=true]{color:#ff8eb9;border-color:#ff8eb94d;background:#39202e}
#lf2 .lf-engage-actions [aria-pressed=true] svg{fill:currentColor}
#lf2 .lf-engage-actions [aria-pressed=true] .lf-engage-count{color:#ffd2e4}
#lf2 .lf-engage-actions [aria-busy=true]{cursor:progress}
@media (hover:hover){#lf2 .lf-engage-actions button:hover:not(:disabled){border-color:#f5aed664;background:#2c202d}}
#lf2 .lf-engage-post-status{flex:1 0 100%;color:#e8cadd}
/* FOXIE comments: desktop drawer, mobile bottom sheet. */
.lf-engage-dialog{--lfp-bg:#19151e;--lfp-line:#ffffff19;--lfp-text:#fff6fb;--lfp-muted:#c6b8ca;--lfp-accent:#f5aed6;
 position:fixed;inset:0 0 0 auto;margin:0;width:min(480px,100%);height:100vh;height:100dvh;max-width:100%;max-height:none;box-sizing:border-box;overflow:hidden;padding:0;
 border:0;border-left:1px solid var(--lfp-line);border-radius:24px 0 0 24px;color:var(--lfp-text);
 background:radial-gradient(ellipse at 92% -15%,#4c2b47 0%,transparent 35%),var(--lfp-bg);box-shadow:-20px 0 65px #03020785;color-scheme:dark}
.lf-engage-dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;animation:lf-engage-slide-in .26s cubic-bezier(.2,.8,.2,1) both}
@keyframes lf-engage-slide-in{from{transform:translateX(100%);opacity:.84}to{transform:translateX(0);opacity:1}}
@keyframes lf-engage-rise-in{from{transform:translateY(100%);opacity:.84}to{transform:translateY(0);opacity:1}}
.lf-engage-dialog::backdrop{background:#08060b99;backdrop-filter:blur(3px)}
body:has(.lf-engage-dialog[open]){overflow:hidden}
.lf-engage-dialog [hidden],#lf2 .lf-engage-post-status[hidden]{display:none!important}
.lf-engage-header{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:12px;padding:24px 22px 14px;border-bottom:1px solid var(--lfp-line)}
.lf-engage-grip{display:none}
.lf-engage-dialog h2{margin:0;font-size:clamp(1.35rem,4vw,1.65rem);line-height:1.15}
.lf-engage-heading p{margin:6px 0 0;color:var(--lfp-muted);font-size:.87rem;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lf-engage-scroll{min-height:0;overflow:auto;overscroll-behavior:contain;padding:7px 20px 16px}
.lf-engage-scroll:has(.lf-engage-empty:not([hidden])){display:grid;align-content:center}
.lf-engage-dialog ul{list-style:none;padding:0;margin:0}
.lf-engage-comment{display:grid;grid-template-columns:37px minmax(0,1fr);align-items:start;gap:10px;padding:14px 0;border-bottom:1px solid var(--lfp-line)}
.lf-engage-avatar{display:grid;place-items:center;width:37px;height:37px;border:1px solid #ffffff26;border-radius:50%;background:#46314a;color:#ffe4f4;font-size:.78rem;font-weight:750}
.lf-engage-comment-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}.lf-engage-comment-meta strong{overflow-wrap:anywhere;font-size:.91rem}
.lf-engage-comment time{font-size:.73rem;color:var(--lfp-muted)}
.lf-engage-comment p{margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.44}
.lf-engage-empty{text-align:center;padding:20px 0;color:var(--lfp-text)}.lf-engage-empty strong{display:block;line-height:1.4}.lf-engage-empty p{margin:6px 0 0;font-size:.87rem;color:var(--lfp-muted)}
.lf-engage-empty-icon{display:grid;place-items:center;margin:0 auto 13px;width:50px;height:50px;border-radius:15px;border:1px solid #f5aed64a;background:#f5aed61a;color:var(--lfp-accent)}
.lf-engage-empty-icon svg{width:24px;height:24px}
.lf-engage-footer{padding:10px 20px max(16px,env(safe-area-inset-bottom));border-top:1px solid var(--lfp-line);background:#201824}
.lf-engage-dialog button{min-height:44px;border:1px solid var(--lfp-line);border-radius:12px;padding:6px 13px;background:#302637;color:var(--lfp-text);font:inherit;cursor:pointer}
.lf-engage-dialog button:disabled{opacity:.55}
.lf-engage-dialog button:focus-visible,#lf2 .lf-engage-actions button:focus-visible{outline:2px solid #ffb1d5;outline-offset:2px}
.lf-engage-dialog .lf-engage-close{display:grid;place-items:center;width:44px;padding:0;border-radius:14px}
.lf-engage-dialog .lf-engage-primary{color:#ffe1ed;background:#602541;border-color:#f5aed649;font-weight:750}
.lf-engage-guest{margin:0 0 9px;color:var(--lfp-muted);text-align:center;font-size:.87rem}
.lf-engage-write,.lf-engage-more{width:100%}.lf-engage-more{margin-top:10px}
.lf-engage-dialog [data-fe=status]{margin:0 0 8px;color:#edc6e0;font-size:.84rem;overflow-wrap:anywhere}
.lf-engage-dialog [data-fe=status]:empty{display:none}
.lf-engage-dialog .lf-engage-footer form{display:block;width:100%;max-width:none;margin:0}
.lf-engage-dialog form label{display:block;color:var(--lfp-muted);font-size:.78rem}
.lf-engage-dialog form>div{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.lf-engage-dialog output{margin-inline-end:auto;font-size:.74rem;white-space:nowrap;color:var(--lfp-muted);font-variant-numeric:tabular-nums}
.lf-engage-dialog .lf-engage-footer textarea{display:block;width:100%;max-width:none;box-sizing:border-box;margin:5px 0 8px;padding:11px 12px;border:1px solid #ffffff34;border-radius:14px;background:#17131b;color:var(--lfp-text);font:inherit;font-size:1rem;resize:vertical;max-height:24vh;max-height:24dvh}
.lf-engage-dialog textarea:focus-visible{outline:2px solid var(--lfp-accent);outline-offset:1px}
@media (max-width:760px){
 .lf-engage-dialog{inset:auto 0 0;width:100%;height:min(82vh,720px);height:min(82dvh,720px);border:0;border-top:1px solid var(--lfp-line);border-radius:23px 23px 0 0}
 .lf-engage-dialog[open]{animation-name:lf-engage-rise-in}
 .lf-engage-header{padding:22px max(16px,env(safe-area-inset-right)) 12px max(16px,env(safe-area-inset-left))}
 .lf-engage-grip{display:block;position:absolute;top:8px;left:50%;transform:translateX(-50%);width:32px;height:3px;border-radius:3px;background:#e4cee65c}
 .lf-engage-scroll{padding-inline:max(16px,env(safe-area-inset-left)) max(16px,env(safe-area-inset-right))}
 .lf-engage-footer{padding-inline:max(16px,env(safe-area-inset-left)) max(16px,env(safe-area-inset-right))}
}
@media (max-height:500px){
 .lf-engage-header{padding-block:15px 8px}.lf-engage-empty{padding-block:6px}.lf-engage-empty-icon{width:35px;height:35px;margin-bottom:6px}
 .lf-engage-dialog textarea{min-height:35px}
}
@media (prefers-reduced-motion:reduce){.lf-engage-dialog[open]{animation:none}#lf2 .lf-engage-actions button{transition:none;transform:none!important}}
`;
document.head.append(engagementStyle);
const lockedFeedStyle=document.createElement('style');
lockedFeedStyle.id='foxie-locked-feed-style';
lockedFeedStyle.textContent=`
/* Locked-art teaser: the received pixels are already permanently blurred on the server. */
#lf2 .lf-post.lf-studio-art .lf-media .lf-locked-link{display:block;position:relative;text-decoration:none;width:100%;height:auto!important;aspect-ratio:auto!important}
#lf2 .lf-studio-art .lf-locked-teaser{
 --lf-teaser-accent:#f5bee0;--lf-teaser-border:#ffd1eb73;--lf-teaser-wash:#f5bee026;
 display:grid;place-items:center;position:relative;isolation:isolate;width:100%;aspect-ratio:var(--lf-teaser-ratio,3/2);
 min-height:164px;max-height:min(67vh,510px);overflow:hidden;
 background:radial-gradient(ellipse at 70% 22%,#543a55 0%,transparent 62%),linear-gradient(145deg,#282130,#181520 70%);
 color:#fff9fd
}
#lf2 .lf-locked-teaser[data-tier="basic"]{--lf-teaser-accent:#bbd7ff;--lf-teaser-border:#afceff86;--lf-teaser-wash:#a8caff24}
#lf2 .lf-locked-teaser[data-tier="premium"]{--lf-teaser-accent:#e8caff;--lf-teaser-border:#e7c7ff88;--lf-teaser-wash:#ddbbff29}
#lf2 .lf-locked-teaser[data-tier="vip"]{--lf-teaser-accent:#ffe0a2;--lf-teaser-border:#ffd99f8c;--lf-teaser-wash:#ffdca52c}
#lf2 .lf-post.lf-studio-art .lf-media .lf-locked-preview{
 position:absolute;inset:0;width:100%!important;height:100%!important;min-height:0!important;max-height:none!important;aspect-ratio:auto!important;
 object-fit:cover!important;object-position:center;background:transparent!important;visibility:hidden;pointer-events:none
}
#lf2 .lf-post.lf-studio-art .lf-media .lf-locked-preview[data-ready="true"]{visibility:visible}
#lf2 .lf-locked-shade{position:absolute;inset:0;background:linear-gradient(145deg,#100c1994,#15122155 42%,#100d1cb8);pointer-events:none}
#lf2 .lf-locked-info{
 z-index:1;display:grid;justify-items:center;gap:8px;max-width:calc(100% - 24px);box-sizing:border-box;
 padding:14px 18px 12px;border:1px solid var(--lf-teaser-border);border-radius:18px;text-align:center;
 background:#191428e0;box-shadow:0 12px 30px #120e21a1;backdrop-filter:blur(8px)
}
#lf2 .lf-locked-emblem{
 width:40px;height:40px;display:grid;place-items:center;border:1px solid var(--lf-teaser-border);border-radius:15px;
 background:var(--lf-teaser-wash);color:var(--lf-teaser-accent)
}
#lf2 .lf-locked-emblem svg{width:22px;height:22px}
#lf2 .lf-locked-info strong{display:block;font-size:.81rem;line-height:1.2;letter-spacing:.025em;overflow-wrap:anywhere;color:var(--lf-teaser-accent)}
#lf2 .lf-locked-action{font-size:.79rem;line-height:1.25;color:#fff4fb}
#lf2 .lf-locked-link:focus-visible{outline:2px solid #ffb1d5;outline-offset:3px}
#lf2 .lf-locked-link:hover .lf-locked-action{text-decoration:underline}
@media(max-width:420px){
 #lf2 .lf-locked-info{gap:6px;padding:10px 13px;border-radius:15px}
 #lf2 .lf-locked-emblem{width:34px;height:34px;border-radius:12px}
 #lf2 .lf-locked-emblem svg{width:19px;height:19px}
}
`;
document.head.append(lockedFeedStyle);
// A missing teaser leaves the original gradient and lock; no broken image or alternate URL.
document.addEventListener('load',event=>{
 const image=event.target;
 if(image?.matches?.('#lf2 .lf-studio-art .lf-locked-preview')&&image.naturalWidth>0)image.dataset.ready='true';
},true);
// The first public page can arrive before an updated roster. Resolve
// attribution from the original IDs again without fetching the page twice.
const sourceRows=new WeakMap();
addEventListener('foxie:roster-updated',()=>{
 if(!here()||!entries.size)return;
 for(const [id,post] of entries){
  const raw=sourceRows.get(post);
  const updated=raw&&dto(raw);
  if(updated){entries.set(id,updated);sourceRows.set(updated,raw);}
 }
 refresh();
});
function heroKeys(row){
 return [...new Set([row.heroIds,row.heroineIds].flatMap(list=>Array.isArray(list)?list:[])
  .filter(key=>typeof key==='string'&&Object.hasOwn(heroNames,key)))];
}
function postIdentity(row){
 const rows=window.FoxRoster?.rows||[];
 const hero=[row.author,...heroKeys(row)].map(id=>rows.find(h=>h.id===id&&h.visible!==false)).find(Boolean);
 return hero?{author:hero.name,authorKey:hero.id,authorRole:'heroine'}:{author:'',authorKey:null,authorRole:'team'};
}
function dto(row){
 if(row?.type==='chapter'){
  if(!window.foxieMangaCatalog?.active())return null;
  const item=window.foxieMangaPublication?.chapter(row);
  return item?Object.freeze({...item,heroes:heroKeys(row),id:item.feedId,publishedAt:item.date,desc:item.series,type:'Новая глава',
   author:'FOXIE Studio',authorRole:'team',serverFeed:true,serverKind:'chapter'}):null;
 }
 if(row?.type==='news'){
  const publishedAt=Date.parse(row.publishedAt);
  if(!UUID.test(row.newsId||'')||!UUID.test(row.feedId||'')||typeof row.title!=='string'||!row.title.trim()||
     row.title.length>120||!Number.isFinite(publishedAt)||publishedAt>Date.now())return null;

  return Object.freeze({id:row.feedId,heroes:heroKeys(row),newsId:row.newsId,publishedAt,title:row.title,
    desc:typeof row.body==='string'?row.body.slice(0,2000):'',type:'Новость',
    ...postIdentity(row),
    coverArtId:UUID.test(row.coverArtId||'')?row.coverArtId:null,serverFeed:true,serverKind:'news'});
 }
 if(!row||!UUID.test(row.artId||'')||!UUID.test(row.feedId||'')||typeof row.title!=='string'||!row.title.trim()||row.title.length>120)return null;
 const publishedAt=Date.parse(row.publishedAt);
 if(!Number.isFinite(publishedAt)||publishedAt>Date.now())return null;
 const width=Number(row.width),height=Number(row.height);
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1600||height>1600)return null;
 return Object.freeze({id:row.feedId,heroes:heroKeys(row),artId:row.artId,width,height,publishedAt,title:row.title,
  desc:typeof row.body==='string'?row.body.slice(0,2000):'',type:'Иллюстрация',...postIdentity(row),locked:row.access==='paid'||row.access==='club',clubTier:row.access==='club'&&[1,2,3].includes(row.clubTier)?row.clubTier:null,serverFeed:true});
}
async function load(reset=false){
 const publicApi=api();
 if(!here()||!publicApi?.active()||!reset&&(!cursor||pending))return;
 const ver=reset?++revision:revision,key=reset?null:cursor,job={};
 pending=job;
 try{
  const result=await (publicApi.livingFeed?publicApi.livingFeed(key):publicApi.list('feed',key));
  if(ver!==revision||!here())return;
  if(!Array.isArray(result?.items))throw Error('Feed DTO');
  const next=reset?new Map():new Map(entries), seenArt=new Set([...next.values()].map(item=>item.artId).filter(Boolean));
  const chapters=new Map([...next.values()].filter(item=>item.chapterId).map(item=>[item.chapterId,item]));
  for(const raw of result.items){
   const item=dto(raw);
   if(item)sourceRows.set(item,raw);
   if(item?.chapterId){
    const previous=chapters.get(item.chapterId);
    if(previous&&previous.release>=item.release || next.has(item.id)&&next.get(item.id)!==previous)continue;
    if(previous)next.delete(previous.id);
    chapters.set(item.chapterId,item);next.set(item.id,item);continue;
   }
   if(!item||next.has(item.id)||item.artId&&seenArt.has(item.artId))continue;
   if(item.artId)seenArt.add(item.artId);next.set(item.id,item);
  }
  if(reset)visited=new Set();
  if(key)visited.add(key);
  cursor=typeof result.nextCursor==='string'&&CURSOR.test(result.nextCursor)&&!visited.has(result.nextCursor)?result.nextCursor:null;
  entries=next;error='';
 }catch{
  if(ver!==revision||!here())return;
  if(reset&&!entries.size)cursor=null;
  error=reset?'reset':'more';
 }finally{
  if(pending===job){pending=null;if(ver===revision&&here()){
   refresh();
   if(originArt){
    const link=document.querySelector('#lf2 [data-studio-art-id="'+originArt+'"] a');
    if(link){scrollTo(0,originScroll);link.focus({preventScroll:true});originArt='';}
    else if(!error&&cursor)void load(false);
    else if(!error)originArt='';
   }
  }}
 }
}
function enter(){
 if(!here()){if(inFeed)resetEngagement();if(location.hash!=='#studio-art-'+originArt)originArt='';inFeed=false;revision++;pending=null;error='';entries=new Map();cursor=null;visited=new Set();return;}
 if(!inFeed&&api()?.active()){inFeed=true;void load(true);refresh();}
}
const teaserEndpoint='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/';
const lockTeaserTiers=Object.freeze({
 1:{level:'basic',label:'Basic'},2:{level:'premium',label:'Premium'},3:{level:'vip',label:'VIP'}
});
function lockedFeedMedia(post){
 // Never point a locked tile at an original, a normal preview or a member-only image.
 if(!post.locked||!UUID.test(post.artId||''))return '';
 const allowed=location.origin==='https://miafan.ru';
 const tier=lockTeaserTiers[post.clubTier],name=tier?'FOXIE CLUB · '+tier.label:'Платный арт';
 return `<span class="lf-locked-teaser ${window.foxieClubLockDesign?'fx5-lock-feed':''}" data-tier="${tier?.level||'paid'}" style="--lf-teaser-ratio:${post.width} / ${post.height}">
   ${allowed?`<img class="lf-locked-preview" src="${teaserEndpoint}${post.artId}/teaser" alt="" aria-hidden="true" loading="lazy" decoding="async" referrerpolicy="no-referrer">`: ''}
   <span class="lf-locked-shade" aria-hidden="true"></span>
   ${window.foxieClubLockDesign?`<span class="fx5-lock-stack">${window.foxieClubLockDesign.copy(tier?.label||'',Boolean(tier))}<span class="fx5-lock-cta">${window.foxieClubLockDesign.action(tier?.label||'',Boolean(tier))}</span></span>`:`<span class="lf-locked-info">
     <span class="lf-locked-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 1 1 8 0v2.5m-4 4.5v2.2"/></svg></span>
     <strong>${name}</strong><span class="lf-locked-action">Открыть превью <span aria-hidden="true">›</span></span>
   </span>`}
 </span>`;
}
function noirByline(p,day,kind){
 const roster=window.FoxRoster;
 const hero=roster?.rows?.find(h=>h.visible!==false&&h.id===p.authorKey);
 const date='<small>'+text(day)+' · '+kind+'</small>';
 if(!hero)return '<header class="lf-author lf-unassigned" style="display:flex"><div>'+date+'</div></header>';
 const file=hero.avatar||hero.portrait,src=file&&roster.image(file);
 const href='#hero-'+encodeURIComponent(hero.id),name=text(hero.name);
 const avatar=src?'<img class="noir-author-image" style="display:block" alt="" width="39" height="39" loading="lazy" decoding="async" src="'+text(src)+'">':'<span style="display:grid;place-items:center;border-radius:50%;background:#202124;width:var(--avatar,40px);height:var(--avatar,40px)">'+text(hero.name.slice(0,1))+'</span>';
 return '<header class="lf-author"><a class="noir-author-link" aria-label="Профиль · '+name+'" href="'+href+'">'+avatar+'</a><div><b><a class="noir-author-link" href="'+href+'">'+name+'</a></b>'+date+'</div></header>';
}
let feedImagePriority=true;
function renderCard(post){
 const p=entries.get(post.id);
 if(!p||p!==post)return '';
 if(p.serverKind==='chapter'){
  if(!window.foxieMangaCatalog?.active())return '';
  const cover=window.foxieMangaPublication?.coverUrl?.(p)||'';
  const action=p.tier?text(p.action):'Читать главу';
  const summary=p.title===p.series?'Том '+p.volume+' · Глава '+p.number:p.title;
  return `<article class="lf-post lf-type-manga lf-server-chapter fx5-chapter-release" data-lf-post="${p.id}" data-studio-feed-id="${p.id}" data-manga-chapter="${p.chapterId}">
    ${cover?`<div class="lf-chapter-cover"><button type="button" data-foxie-open-feed-chapter aria-label="Открыть главу: ${text(p.title)}"><img src="${text(cover)}" alt="" loading="lazy" decoding="async" width="160" height="240"></button></div>`:''}
    <div class="lf-copy"><span class="fx5-chapter-kicker">Новая глава</span><h3>${text(p.series)}</h3><p class="fx5-chapter-summary">${text(summary)}</p>
    <button class="lf-primary" type="button" data-foxie-open-feed-chapter>${action}</button></div>
  </article>`;
 }
 if(p.serverKind==='news'){
  const day=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric'}).format(p.publishedAt);
  const image=p.coverArtId?api().previewURL(p.coverArtId):'';
  return `<article class="lf-post lf-type-news" data-lf-post="${p.id}" data-studio-feed-id="${p.id}">
   ${noirByline(p,day,"Новость")}
   ${image?`<div class="lf-media"><a class="lf-image" href="#studio-art-${p.coverArtId}" aria-label="Открыть арт обложки"><img src="${text(image)}" alt="" loading="lazy" decoding="async"></a></div>`:''}
   <div class="lf-copy"><h3>${text(p.title)}</h3><p style="white-space:pre-wrap;overflow-wrap:anywhere">${text(p.desc)}</p>${actionMarkup(p.id)}</div>
  </article>`;
 }
 const src=p.locked?'':api().previewURL(p.artId);
 if(!p.locked&&(typeof src!=='string'||!src))return '';
 const art='#studio-art-'+p.artId;
 const day=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric'}).format(p.publishedAt);
 const hi=!p.locked&&feedImagePriority; if(hi)feedImagePriority=false;
 return `<article class="lf-post lf-type-art lf-studio-art" data-lf-post="${p.id}" data-studio-feed-id="${p.id}" data-studio-art-id="${p.artId}">
   ${noirByline(p,day,"Иллюстрация")}
   <div class="lf-media" style="aspect-ratio:${Number(p.width)>0&&Number(p.height)>0?`${p.width} / ${p.height}`:'4 / 5'}"><a class="lf-image${p.locked?' lf-locked-link':''}" href="${art}" aria-label="${p.locked&&p.clubTier?'Открыть '+lockTeaserTiers[p.clubTier].label+': ':p.locked?'Подробнее: ':'Открыть арт: '}${text(p.title)}${p.locked?(p.clubTier?' · FOXIE CLUB '+lockTeaserTiers[p.clubTier].label:' · Платный арт'):''}">
     ${p.locked?lockedFeedMedia(p):`<img src="${text(src)}" alt="${text(p.title)}" width="${p.width}" height="${p.height}" loading="${hi?'eager':'lazy'}" decoding="async"${hi?' fetchpriority="high"':''}>`}

   </a></div>
   <div class="lf-copy"><h3>${text(p.title)}</h3>${p.desc?`<p>${text(p.desc)}</p>`: ''}${actionMarkup(p.id,p.locked)}</div>
 </article>`;
}
window.foxieLivingFeedServer=Object.freeze({
 posts:()=>[...entries.values()],post:id=>entries.get(id),card:renderCard,originArtId:()=>originArt,hasMore:()=>!!cursor&&!error,
 pending:()=>!!pending||(here()&&!inFeed)||(!api()?.active()&&location.origin==='https://miafan.ru'),failed:()=>!!error,more:()=>load(false),retry:()=>load(error!=='more')
});
let feedClubIntent=0;
function launchFeedClubArt(post,link,mark){
 const route=()=>{if(here()&&link.isConnected){mark();location.hash='#studio-art-'+post.artId;}};
 const tierLink=window.foxieClubTierLink;
 const intent=++feedClubIntent;
 if(typeof tierLink?.open!=='function'||typeof tierLink?.mayOpenArt!=='function'){route();return;}
 Promise.resolve().then(()=>tierLink.mayOpenArt(post.artId,post.clubTier)).then(mayOpen=>{
  if(intent!==feedClubIntent||!here()||!link.isConnected)return;
  // Only an authoritative denial routes to a tier. Unknown status keeps the gated art viewer.
  if(mayOpen!==false){
   const viewer=window.foxieGalleryStudio;
   if(typeof viewer?.open==='function')return Promise.resolve(viewer.open(post.artId,link)).then(opened=>{
    if(!opened&&intent===feedClubIntent)route();
   });
   route();return;
  }
  const viewer=window.foxieGalleryStudio;
  if(typeof viewer?.open==='function')return Promise.resolve(viewer.open(post.artId,link)).then(opened=>{
   if(!opened&&intent===feedClubIntent)route();
  });
  route();
 }).catch(()=>{if(intent===feedClubIntent)route();});
}
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const chapter=event.target.closest('#lf2 [data-foxie-open-feed-chapter]');
 if(chapter){
  const card=chapter.closest('[data-manga-chapter]'),entry=entries.get(card?.dataset.studioFeedId);
  if(entry?.chapterId===card?.dataset.mangaChapter)window.foxieMangaCatalog?.open(entry.chapterId,chapter);
  return;
 }
 const link=event.target.closest('#lf2 [data-studio-art-id] a:not(.noir-author-link)');
 if(!link)return;
 const id=link.closest('[data-studio-art-id]').dataset.studioArtId;
 if(!UUID.test(id))return;
 const mark=()=>{originArt=id;originScroll=scrollY;};
 const post=entries.get(link.closest('[data-studio-art-id]').dataset.studioFeedId);
 if(post?.artId===id&&post.clubTier){
  event.preventDefault();launchFeedClubArt(post,link,mark);return;
 }
 ++feedClubIntent;
 const viewer=window.foxieGalleryStudio;
 if(!viewer?.open){mark();return;}
 event.preventDefault();
 Promise.resolve(viewer.open(id,link)).catch(()=>false).then(opened=>{
  if(!opened&&here()&&link.isConnected){mark();location.hash='#studio-art-'+id;}
 });
});
api()?.register?.('feed');
window.addEventListener('hashchange',enter);
for(const event of ['foxie:studio-ready','foxie:studio-public-ready'])window.addEventListener(event,enter);
for(const event of ['foxie:manga-public-ready','foxie:manga-features'])window.addEventListener(event,()=>{if(inFeed)void load(true);});
window.addEventListener('foxie:studio-public-change',()=>{if(inFeed)void load(true);});
enter();
})();

/* Latest public material for the classic home grid or the 2026 news grid. */
(() => {
 'use strict';
 const maxCards=()=>document.documentElement.hasAttribute('data-foxie-2026')?24:4;
 const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
 const labels={free:'',paid:'Платный арт',club:'FOXIE CLUB'};
 const tiers={1:'Basic',2:'Premium',3:'VIP'};
 const dates=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const app=document.getElementById('app');
 if(!app)return;
 const api=()=>window.foxieStudioPublic;
 const configured=()=>api()?.active()||location.origin==='https://miafan.ru'&&window.foxieStudioConfig?.enabled===true;
 const home=()=>location.hash===''||location.hash==='#'||location.hash==='#home';
 const mounted=new WeakMap();
 let model={state:'loading',rows:[]}, checkedAt=0, pending, rerun=false, raf=0, target='';
 const node=(tag,cls,label)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;
  if(label!=null)e.textContent=label;
  return e;
 };
 function publicImage(id,client){
  if(typeof id!=='string'||!uuid.test(id))return '';
  try{
   const url=new URL(client.previewURL(id),location.href);
   const endpoint='/artworks/'+id+'/preview';
   const production=location.origin==='https://miafan.ru'&&url.origin==='https://msrbkztfdemgntujpygh.supabase.co'
    &&url.pathname==='/functions/v1/foxie-studio-art'+endpoint;
   const loopback=location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)
    &&url.origin===location.origin&&url.pathname.endsWith(endpoint);
   return (production||loopback)&&!url.username&&!url.password&&!url.search&&!url.hash?url.href:'';
  }catch{return '';}
 }
 function latestRows(items,client,now=Date.now()){
  const ordered=[];
  if(!Array.isArray(items))return ordered;
  for(const raw of items){
   if(!raw||typeof raw.feedId!=='string'||!uuid.test(raw.feedId)||typeof raw.title!=='string'||!raw.title.trim()||raw.title.length>120)continue;
   const date=Date.parse(raw.publishedAt);
   if(!Number.isFinite(date)||date>now)continue;
   if(raw.type==='chapter'){
    if(window.foxieMangaCatalog?.active()){
     const manga=window.foxieMangaPublication?.chapter(raw,now);
     if(manga)ordered.push({...manga,artId:'',manga:true,image:window.foxieMangaPublication.coverUrl?.(manga)||'',lock:false});
    }
    continue;
   }
   const news=raw.type==='news';
   const artId=!news&&typeof raw.artId==='string'&&uuid.test(raw.artId)?raw.artId:'';
   if(!news&&!artId)continue;
   const access=raw.access||'free';
   const lock=!!artId&&access!=='free';
   const tier=access==='club'?tiers[raw.clubTier]:'';
   const label=news?'Новость':lock?(labels[access]||'Закрытый арт')+(tier?' · '+tier:''):'Иллюстрация';
   const image=lock?'':publicImage(news?raw.coverArtId:artId,client);
   // Use only the server-produced public teaser, never the protected source.
   const teaser=lock&&tier==='VIP'&&raw.type==='art'&&location.origin==='https://miafan.ru'
     ?'https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/'+artId.toLowerCase()+'/teaser':'';
   ordered.push({feedId:raw.feedId.toLowerCase(),artId,title:raw.title.trim(),date,news,label,image,lock,teaser});
  }
  ordered.sort((a,b)=>b.date-a.date||b.feedId.localeCompare(a.feedId));
  const feeds=new Set(),arts=new Set(),chapters=new Set();
  const mangaReleases=new Map();
  for(const r of ordered)if(r.manga)mangaReleases.set(r.chapterId,Math.max(mangaReleases.get(r.chapterId)||0,r.release));
  return ordered.filter(r=>{
   const media=r.artId.toLowerCase();
   if(feeds.has(r.feedId)||media&&arts.has(media)||r.manga&&(chapters.has(r.chapterId)||r.release!==mangaReleases.get(r.chapterId)))return false;
   feeds.add(r.feedId);if(media)arts.add(media);if(r.manga)chapters.add(r.chapterId);return true;
  }).slice(0,maxCards());
 }
 function gotoFeed(row){
  target=row.feedId;
  location.hash='#feed';
  queueRender();
 }
 function open(row,trigger){
  if(row.manga){
   Promise.resolve().then(()=>window.foxieMangaCatalog.open(row.chapterId,trigger)).then(ok=>{if(ok===false)location.hash='#manga';}).catch(()=>{location.hash='#manga';});
   return;
  }
  if(!row.artId){gotoFeed(row);return;}
  location.hash='#studio-art-'+row.artId;
 }
 function artMedia(row,target){
  if(row.image){
   const image=node('img');
   image.src=row.image;image.alt='';image.loading='lazy';image.decoding='async';
   image.addEventListener('error',()=>{
    image.remove();target.querySelector('.f26-caption')?.remove();
    artMedia({...row,image:''},target);
   },{once:true});
   target.append(image);
  }else{
   const visual=node('span','foxie-home-feed-placeholder');
   visual.append(node('small','',row.lock?'🔒 '+row.label:row.label));
   if(!row.lock)visual.append(node('strong','',row.title));
   if(row.manga){visual.dataset.manga='';visual.append(node('small','',row.series+(row.tier?' · '+row.tier:'')));}
   target.append(visual);
   if(row.teaser){
    target.classList.add('foxie-home-vip-cover');
    const image=node('img','foxie-home-vip-teaser');
    image.alt='';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
    image.addEventListener('load',()=>{if(image.naturalWidth)target.dataset.foxieHomeVipReady='1';},{once:true});
    image.addEventListener('error',()=>image.remove(),{once:true});
    target.prepend(image);image.src=row.teaser;
   }
  }
 }
 function control(cls,caption,click,accessible){
  const button=node('button',cls,caption);button.type='button';
  if(accessible)button.setAttribute('aria-label',accessible);
  button.addEventListener('click',click);return button;
 }
 function newsMetadata(tile,row){
  tile.dataset.newsKind=row.manga?'chapter':row.news?'news':'art';
  tile.dataset.newsLocked=String(!!row.lock);
 }
 function card(row,layout){
  const title='Открыть публикацию: '+row.title;
  if(layout==='mobile'){
   const tile=control('bd-feed-card',null,e=>open(row,e.currentTarget),title);
   tile.dataset.foxieHomeFeedId=row.feedId;newsMetadata(tile,row);
   artMedia(row,tile); return tile;
  }
  const compact=layout==='compact';
  const tile=node('article',compact?'fm2-home-post fm2-card':'card fx44-home-post fox-home-post-art');
  tile.dataset.foxieHomeFeedId=row.feedId;newsMetadata(tile,row);
  const cover=control(compact?'home711-post-cover':'cover',null,e=>open(row,e.currentTarget),title);
  artMedia(row,cover);if(row.image&&!compact)cover.append(node('span','tag',row.label));
  const body=node('div',compact?'':'card-body fox-home-post-strip');
  const heading=node('h3');
  heading.append(control(compact?'fm2-text-btn':'',row.title,e=>open(row,e.currentTarget)));
  const meta=node('div',compact?'fm2-home-post-meta':'meta');
  const time=node('time','fox-home-post-time',dates.format(row.date));time.dateTime=new Date(row.date).toISOString();
  const reactions=row.manga||row.lock?null:control(compact?'fm2-icon-btn':'','♡',()=>gotoFeed(row),'Лайки и комментарии в Ленте');
  if(reactions){reactions.dataset.foxieHomeReactions=row.feedId;meta.append(time,reactions);}
  else meta.append(time,node('small','',row.tier?'FOXIE CLUB · '+row.tier:row.label));body.append(heading,meta);tile.append(cover,body);return tile;
 }
 function slot(){
  const mobile=app.querySelector('.bd-home [data-bd-section="feed"] .bd-feed');
  if(mobile)return [mobile,'mobile'];
  const desktop=app.querySelector('.fx44-home .feed-grid');
  if(desktop)return [desktop,'desktop'];
  const compact=[...app.querySelectorAll('.fm2-home .fm2-section')].find(e=>e.querySelector('h2')?.textContent.trim()==='Лента FOXIE')
    ?.querySelector('.fm2-grid');
  return compact?[compact,'compact']:null;
 }
 function paint(){
  if(!home()||!configured())return;
  const result=slot();
  if(!result)return;
  const [container,layout]=result;
  // A URL normalized with replaceState can render without another hashchange.
  if(model.state==='loading'&&!pending&&api()?.active())void load();
  if(mounted.get(container)===model)return;
  mounted.set(container,model);
  if(model.state==='ready'&&model.rows.length){
   document.querySelectorAll('.lf-skel').forEach(node=>node.remove());
   container.replaceChildren(...model.rows.map(row=>card(row,layout)));return;
  }
  const panel=node('p','empty foxie-home-feed-status',model.state==='error'?'Не удалось загрузить Ленту.':model.state==='ready'?'Новых публикаций пока нет.':'Загружаем свежие публикации…');
  panel.setAttribute('role','status');
  if(model.state==='error')panel.append(' ',control('','Повторить',()=>{if(api()?.active())void load(true);else if(api()?.retry)void api().retry();else location.reload();}));
  container.replaceChildren(panel);
 }
 function focusFeedPost(){
  if(!target||location.hash!=='#feed')return;
  const entry=[...app.querySelectorAll('#lf2 [data-studio-feed-id]')].find(e=>e.dataset.studioFeedId===target);
  if(!entry){
   const remote=window.foxieLivingFeedServer;
   if(remote?.post(target)){
    if(!window.foxieLivingFeed?.reveal(target)||!document.querySelector('#lf2 [data-studio-feed-id="'+target+'"]'))target='';
   }else if(remote?.hasMore()&&!remote.pending())void remote.more();
   else if(!remote?.pending()&&!remote?.failed())target='';
   return;
  }
  target='';entry.setAttribute('tabindex','-1');entry.focus({preventScroll:true});entry.scrollIntoView({block:'start'});
 }
 function queueRender(){
  if(raf)return;
  raf=requestAnimationFrame(()=>{raf=0;paint();focusFeedPost();});
 }
 async function load(force=false){
  const client=api();
  if(!home()||!client?.active()||!client.livingFeed)return;
  if(pending){if(force)rerun=true;return;}
  if(!force&&checkedAt&&Date.now()-checkedAt<60000){queueRender();return;}
  if(model.state!=='ready'){model={state:'loading',rows:[]};queueRender();}
  const invocation={};pending=invocation;
  try{
   let cursor=null;const items=[],seen=new Set();
   for(let page=0;page<3;page++){
    const packet=await client.livingFeed(cursor);
    if(!Array.isArray(packet?.items))throw Error('Feed DTO');
    items.push(...packet.items);
    const rows=latestRows(items,client);
    if(rows.length===maxCards()||!packet.nextCursor||seen.has(packet.nextCursor)){
     model={state:'ready',rows};break;
    }
    cursor=packet.nextCursor;seen.add(cursor);
    if(page===2)model={state:'ready',rows};
   }
   checkedAt=Date.now();
  }catch{
   if(model.state!=='ready')model={state:'error',rows:[]};
   checkedAt=0;
  }finally{
   if(pending===invocation)pending=null;
   queueRender();
   if(rerun){rerun=false;checkedAt=0;void load(true);}
  }
 }
 const style=node('style');
 style.textContent=`
 .foxie-home-feed-placeholder{display:grid;align-content:center;justify-items:center;gap:7px;min-height:100%;height:100%;padding:12px;box-sizing:border-box;text-align:center;overflow-wrap:anywhere;color:#f8eadd;background:radial-gradient(ellipse at 68% 28%,#373042,#211923 66%,#17141b)}
 .foxie-home-feed-placeholder[data-manga]{background:radial-gradient(ellipse at 30% 15%,#4a2d4d,#281d32 62%,#15111d);}
 .foxie-home-feed-placeholder small{font-size:.72rem;color:#ddd0bd}.foxie-home-feed-placeholder strong{font-size:.95rem;line-height:1.26}
 #app .foxie-home-vip-cover{position:relative;overflow:hidden;isolation:isolate}
 #app .foxie-home-vip-cover>.foxie-home-vip-teaser{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;filter:blur(clamp(5px,1.3vw,10px));transform:scale(1.08)}
 #app .foxie-home-vip-cover[data-foxie-home-vip-ready]>.foxie-home-vip-teaser{opacity:1}
 #app .foxie-home-vip-cover[data-foxie-home-vip-ready]>.foxie-home-feed-placeholder{position:relative;z-index:1;background:linear-gradient(transparent,#0a080ed9);align-content:end;padding-bottom:12px}
 #app .foxie-home-vip-cover[data-foxie-home-vip-ready]>.foxie-home-feed-placeholder small{border-radius:999px;padding:4px 8px;background:#110e15c7;color:#ffdfaa}
 .foxie-home-feed-status{grid-column:1/-1}.foxie-home-feed-status button{color:inherit;text-decoration:underline}
 #lf2 [data-studio-feed-id]{scroll-margin-top:85px}
 #lf2 .lf-post.lf-server-chapter .lf-chapter-cover{display:block;width:100%;height:auto;max-height:none;aspect-ratio:auto}
 #lf2 .lf-post.lf-server-chapter .lf-chapter-cover>button{display:block;width:100%;height:auto;max-height:none;aspect-ratio:auto;padding:0;border:0;background:transparent}
 #lf2 .lf-post.lf-server-chapter .lf-chapter-cover img{display:block;width:100%;height:auto;max-height:none;aspect-ratio:auto;object-fit:contain}
 
 `;
 document.head.append(style);
 const go=()=>{if(location.hash!=='#feed')target='';queueRender();void load();};
 new MutationObserver(queueRender).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',go);
 addEventListener('foxie:studio-public-ready',go);
 addEventListener('foxie:manga-public-ready',()=>{checkedAt=0;void load(true);});
 addEventListener('foxie:studio-public-change',()=>{checkedAt=0;void load(true);});
 setTimeout(()=>{if(configured()&&!api()?.active()&&model.state==='loading'){model={state:'error',rows:[]};queueRender();}},8000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void load();});
 addEventListener('online',()=>void load(true));
 go();
})();
/* Retire the four exact bundled Feed records even if the cached Gallery
   adapter hasn't loaded. This does not change content storage or receipts. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const app=document.getElementById('app');if(!app)return;
 const seeds=Object.freeze({
  p1:'Манга: новая история уже на сайте!',p2:'Новая иллюстрация: Акане — «Ночной эфир»',
  p3:'Обновление галереи',p4:'Специальная коллекция: «Вечер с Эми»'
 });
 const check=()=>{
  if(location.hash!=='#feed')return;
  const list=app.querySelector('#lf2');if(!list)return;
  list.dataset.seedFilter='2';
  for(const node of list.querySelectorAll('[data-lf-post]')){
   const id=node.getAttribute('data-lf-post');
   if(Object.hasOwn(seeds,id)&&node.querySelector('h2,h3,h4')?.textContent?.trim()===seeds[id])node.remove();
  }
 };
 new MutationObserver(check).observe(app,{childList:true,subtree:true});
 window.addEventListener('hashchange',check);
 check();
})();

/* Mobile editorial cleanup. Loads from the existing live public feed asset. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const style=document.createElement('style');style.id='foxie-mobile-editorial-cleanup';
 style.textContent=`
@media (max-width: 940px) {
  /* Native mobile Home: retain Gallery, a Manga entry, live Feed and Shop. */
  #app .bd-home > [data-bd-section="journal"],
  #app .bd-home > [data-bd-section="studio"],
  #app .bd-home > [data-bd-section="manga"],
  #app .bd-home > [data-bd-section="collections"]:not(:has([data-foxie-shop-home])),
  #app .bd-home:has([data-foxie-shop-home]) > .bd-experience .bd-pair > a[href="#shop"],
  #app :is(.home711-quick, #home-gallery .gallery-cta) {
    display: none !important;
  }
  #app .bd-home:has([data-foxie-shop-home]) > .bd-experience .bd-pair {
    grid-template-columns: minmax(0, 1fr);
  }
  /* The standalone Club route and full Home promo stay intact. */
  #app [data-club-promo]:is([data-club-promo="manga"],[data-club-promo="shop"],[data-club-promo="characters"],[data-club-promo="gallery"]) {
    display: flex !important;
    align-items: center;
    justify-content: center;
    min-height: 0 !important;
    height: auto !important;
    padding: .65rem !important;
  }
  #app :is([data-club-promo="manga"],[data-club-promo="shop"],[data-club-promo="characters"],[data-club-promo="gallery"]) :is(.bd-club-art,.fox-club-premium__top,.fox-club-premium__copy,ul,h2,small,p) {
    display: none !important;
  }
  #app :is([data-club-promo="manga"],[data-club-promo="shop"],[data-club-promo="characters"],[data-club-promo="gallery"]) :is(.bd-club-copy,.fox-club-premium__layout,.fox-club-premium__offer) {
    display: contents !important;
  }
  #app :is([data-club-promo="manga"],[data-club-promo="shop"],[data-club-promo="characters"],[data-club-promo="gallery"]) a[href="#club"] {
    position: relative; z-index: 1;
    display: inline-flex; align-items: center; justify-content: center;
    min-height: 44px; margin: 0;
  }
}

 `;
 document.head.append(style);
})();

/* Shared server-ranked Gallery cover: one mobile, five native desktop slots. */
(() => {
 'use strict';
 if(location.origin!=='https://miafan.ru')return;
 const app=document.getElementById('app');if(!app)return;
 const mediaBase='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-studio-art/artworks/';
 const api='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-feed-engagement/top-arts';
 const id=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
 const svgNS='http://www.w3.org/2000/svg';
 const style=document.createElement('style');style.id='foxie-ranked-gallery-style';
 style.textContent=`
 #home-gallery [data-foxie-rank-empty]{visibility:hidden;pointer-events:none}
 #home-gallery:not([data-foxie-rank-ready]) .mosaic-svg .mosaic-art,
 #app .bd-home .bd-experience a.bd-tile[href="#gallery"]:not([data-foxie-rank-ready]) > img {visibility:hidden}
 #home-gallery [data-foxie-rank-badge]{font:bold 12px system-ui;paint-order:stroke;stroke:#140d17;stroke-width:4;stroke-linejoin:round;fill:#fff;pointer-events:none}
 #app .bd-home .bd-experience [data-foxie-rank-badge]{display:block;color:#ffdfaa}
 `;
 document.head.append(style);
 const state=new WeakMap();let rows=null,pending=false,last=0,raf=0;
 const home=()=>!location.hash||location.hash==='#home';
 const label=item=>item.access==='club'?'🔒 FOXIE CLUB · '+({1:'Basic',2:'Premium',3:'VIP'}[item.clubTier]):item.access==='paid'?'🔒 Платный арт':'';
 const source=item=>mediaBase+item.artId+(item.access==='free'?'/preview':'/teaser');
 const describe=item=>'Открыть арт: '+item.title+(label(item)?' · '+label(item):'');
 function accept(data){
  if(!Array.isArray(data?.items)||data.items.length>5)throw Error('ranking shape');
  const used=new Set();
  return data.items.map(item=>{
   if(!id.test(item?.artId)||typeof item.title!=='string'||!item.title.trim()||item.title.length>250||
      !Number.isSafeInteger(item.likes)||item.likes<0||!['free','club','paid'].includes(item.access)||
      item.access==='club'&&![1,2,3].includes(item.clubTier)||used.has(item.artId))throw Error('ranking item');
   used.add(item.artId);
   return /^[\s.\u115f\u1160\u200b-\u200d\u3164\ufeff]*$/u.test(item.title)?{...item,title:'Иллюстрация FOXIE · №'+used.size}:item;
  });
 }
 function renderDesktop(gallery,svg){
  if(state.get(svg)===rows)return;
  state.set(svg,rows);
  const items=svg.querySelectorAll('g.mosaic-art');
  for(const [i,tile] of [...items].entries()){
   const item=rows[i], image=tile.querySelector('image'), title=tile.querySelector('title');
   tile.removeAttribute('onclick');tile.removeAttribute('onkeydown');
   tile.onkeydown=null;tile.onclick=null;
   tile.querySelector('[data-foxie-rank-badge]')?.remove();
   if(!item||!image){
    tile.setAttribute('data-foxie-rank-empty','');tile.setAttribute('aria-hidden','true');tile.removeAttribute('tabindex');
    image?.removeAttribute('href');continue;
   }
   tile.removeAttribute('data-foxie-rank-empty');tile.removeAttribute('aria-hidden');tile.setAttribute('tabindex','0');
   tile.setAttribute('data-art-id',item.artId);tile.setAttribute('aria-label',describe(item));
   if(title)title.textContent=item.title;
   image.setAttribute('href',source(item));image.setAttribute('preserveAspectRatio','xMidYMid slice');
   tile.onclick=()=>{location.hash='#studio-art-'+item.artId;};
   tile.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tile.onclick();}};
   if(label(item)){
    const lock=document.createElementNS(svgNS,'text');
    lock.setAttribute('data-foxie-rank-badge','');
    lock.setAttribute('x',String(Number(image.getAttribute('x'))+17));lock.setAttribute('y',String(Number(image.getAttribute('y'))+22));
    lock.textContent=label(item);tile.append(lock);
   }
  }
  gallery.setAttribute('data-foxie-rank-ready','1');
 }
 function renderMobile(tile){
  if(state.get(tile)===rows)return;
  const item=rows[0], image=tile.querySelector(':scope > img');
  if(!image)return;
  state.set(tile,rows);tile.querySelector('[data-foxie-rank-badge]')?.remove();
  if(!item){tile.removeAttribute('data-foxie-rank-ready');return;}
  if(label(item)){
   const badge=document.createElement('small');badge.setAttribute('data-foxie-rank-badge','');badge.textContent=label(item);
   tile.querySelector('div')?.append(badge);
  }
  image.removeAttribute('srcset');image.alt=item.title;image.src=source(item);
  tile.setAttribute('data-foxie-rank-ready','1');tile.setAttribute('data-foxie-rank-art',item.artId);
 }
 function paint(){
  if(!home()||!rows)return;
  const gallery=app.querySelector('#home-gallery'),svg=gallery?.querySelector('.mosaic-svg');
  const poster=app.querySelector('.bd-home .bd-experience a.bd-tile[href="#gallery"]');
  if(svg)renderDesktop(gallery,svg);
  if(poster)renderMobile(poster);
 }
 function queue(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;paint();});}
 async function refresh(force=false){
  if(!home()||pending||!force&&Date.now()-last<45000)return;
  last=Date.now();pending=true;
  try{
   const r=await fetch(api,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error('ranking unavailable');
   rows=accept(await r.json());queue();
  }catch{/* Do not resurrect demo art or discard a good ranking on a temporary failure. */}
  finally{pending=false;}
 }
 new MutationObserver(queue).observe(app,{childList:true,subtree:true});
 addEventListener('hashchange',()=>{queue();void refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 addEventListener('foxie:studio-public-change',()=>void refresh(true));
 void refresh();
})();
