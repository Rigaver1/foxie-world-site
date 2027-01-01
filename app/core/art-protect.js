// Viewer deterrents: save gestures and blur on focus/visibility loss.
// Screenshots and screen recording cannot be blocked by a browser page.
(()=>{
'use strict';
const viewers='dialog.fm3-view-dialog[open],dialog#lf2dialog.lf-full[open],#fsap-view,.viewer.on';
const artMedia='dialog.fm3-view-dialog[open] .fm3-stage img,dialog.fm3-view-dialog[open] .fm3-stage video,dialog#lf2dialog.lf-full[open]>img,dialog#lf2dialog.lf-full[open]>video,#fsap-view .fsap-figure>img,.viewer.on .art,.viewer.on .art video,.viewer.on .lfull img';
let hidden=false;
function scan(){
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
 if(path.some(n=>n instanceof Element&&n.matches?.('img,video,canvas'))){
  return path.some(n=>n instanceof Element&&n.closest?.(viewers));
 }
 const t=e.target instanceof Element?e.target:null;
 return !!(t&&t.closest(viewers)&&t.closest('img,video,.fm3-stage,.fsap-figure,.viewer.on .art'));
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
const mo=new MutationObserver(()=>{scan();syncFocus();});
mo.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open','src','hidden']});
scan();
syncFocus();
window.foxieArtProtect=Object.freeze({
 hidden:()=>hidden,
 stamp:scan
});
})();
