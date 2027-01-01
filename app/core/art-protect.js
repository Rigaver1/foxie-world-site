// Viewer deterrents: nick watermark, save gestures, blur on focus/visibility loss.
// Screenshots and screen recording cannot be blocked by a browser page.
(()=>{
'use strict';
const viewers='dialog.fm3-view-dialog[open],dialog#lf2dialog.lf-full[open],#fsap-view';
const artMedia='dialog.fm3-view-dialog[open] .fm3-stage img,dialog.fm3-view-dialog[open] .fm3-stage video,dialog#lf2dialog.lf-full[open]>img,dialog#lf2dialog.lf-full[open]>video,#fsap-view .fsap-figure>img';
let nick='гость',nickJob=null,hidden=false;
const clean=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,32);
function guest(){return window.foxieAccount?.isSignedIn?.()===true?'участник FOXIE':'гость';}
function paintNick(value){
 nick=clean(value)||guest();
 for(const mark of document.querySelectorAll('.foxie-art-watermark'))stamp(mark);
}
function stamp(mark){
 const canvas=document.createElement('canvas');
 canvas.width=440;canvas.height=280;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.translate(canvas.width/2,canvas.height/2);
 ctx.rotate(-Math.PI/9);
 ctx.font='700 26px Georgia,serif';
 ctx.lineWidth=3;
 ctx.strokeStyle='rgba(0,0,0,.55)';
 ctx.fillStyle='rgba(255,244,220,.95)';
 ctx.textAlign='center';
 ctx.strokeText(nick,0,0);
 ctx.fillText(nick,0,0);
 ctx.font='600 13px system-ui,sans-serif';
 ctx.fillStyle='rgba(217,181,106,.95)';
 ctx.fillText('FOXIE WORLD',0,24);
 mark.style.backgroundImage='url("'+canvas.toDataURL('image/png')+'")';
 mark.dataset.nick=nick;
}
async function refreshNick(){
 if(nickJob)return nickJob;
 nickJob=(async()=>{
  if(typeof window.foxieArtProtectNick==='string'&&window.foxieArtProtectNick.trim()){paintNick(window.foxieArtProtectNick);return;}
  if(window.foxieAccount?.isSignedIn?.()!==true){paintNick('гость');return;}
  try{
   const row=await window.foxieAccount.profileCard?.('read');
   paintNick(row?.name||guest());
  }catch{paintNick(guest());}
 })().finally(()=>{nickJob=null;});
 return nickJob;
}
function ensureMark(host){
 if(!host)return;
 if(host.matches('.fm3-stage')&&host.querySelector('.fm3-lock,.fox-video-gate:not([hidden])')){
  host.querySelector(':scope > .foxie-art-watermark')?.remove();
  return;
 }
 if(host.querySelector(':scope > .foxie-art-watermark'))return;
 const media=host.matches('#lf2dialog')?host.querySelector(':scope>img,:scope>video'):host.querySelector('img,video');
 if(!media)return;
 const mark=document.createElement('div');
 mark.className='foxie-art-watermark';
 mark.setAttribute('aria-hidden','true');
 stamp(mark);
 host.append(mark);
}
function scan(){
 for(const host of document.querySelectorAll('dialog.fm3-view-dialog[open] .fm3-stage,dialog#lf2dialog.lf-full[open],#fsap-view .fsap-figure'))ensureMark(host);
 for(const media of document.querySelectorAll(artMedia)){
  media.setAttribute('draggable','false');
  media.setAttribute('controlslist','nodownload noplaybackrate');
 }
}
function setHidden(next){
 hidden=!!next;
 document.documentElement.classList.toggle('foxie-art-hidden',hidden&&!!document.querySelector(viewers));
}
function syncFocus(){
 const viewerOpen=!!document.querySelector(viewers);
 setHidden(viewerOpen&&(document.hidden||!document.hasFocus()));
}
function isArtEvent(e){
 const path=e.composedPath?.()||[];
 if(path.some(n=>n instanceof Element&&n.matches?.('img,video,canvas,.foxie-art-watermark'))){
  return path.some(n=>n instanceof Element&&n.closest?.(viewers));
 }
 const t=e.target instanceof Element?e.target:null;
 return !!(t&&t.closest(viewers)&&t.closest('img,video,.fm3-stage,.fsap-figure'));
}
function block(e){if(isArtEvent(e)){e.preventDefault();e.stopPropagation();}}
for(const type of ['contextmenu','dragstart','gesturestart'])document.addEventListener(type,block,{capture:true,passive:false});
document.addEventListener('selectstart',e=>{if(isArtEvent(e))e.preventDefault();},{capture:true});
let press=null;
document.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch'&&isArtEvent(e))press={id:e.pointerId,t:Date.now()};
},{capture:true,passive:true});
document.addEventListener('pointerup',()=>{press=null;},{capture:true,passive:true});
document.addEventListener('touchend',e=>{
 if(press&&Date.now()-press.t>450&&isArtEvent(e))e.preventDefault();
 press=null;
},{capture:true,passive:false});
document.addEventListener('visibilitychange',syncFocus);
window.addEventListener('blur',syncFocus);
window.addEventListener('focus',syncFocus);
window.addEventListener('pagehide',()=>setHidden(true));
window.addEventListener('pageshow',syncFocus);
for(const name of ['foxie:feed-account-change','foxie:club-session-cleared','foxie:studio-session-change']){
 addEventListener(name,()=>{void refreshNick();});
}
const mo=new MutationObserver(()=>{scan();syncFocus();});
mo.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open','src','hidden']});
void refreshNick();
scan();
syncFocus();
window.foxieArtProtect=Object.freeze({
 nick:()=>nick,
 refresh:refreshNick,
 hidden:()=>hidden,
 stamp:scan
});
})();
