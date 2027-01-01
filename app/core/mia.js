// MiaViewer interaction layer. Keep FOXIE's native controls, queues and access gates.
(()=>{
 const feed='#lf2dialog.lf-full:has(.lf3-story-progress):has(>img,>video):not(:has([data-lf=lf3-story-fav]))';
 const gallery='.fm3-view-dialog:has(.fm3-stage):not(:has(.fm3-lock,.fox-video-gate:not([hidden])))';
 const attached=new WeakSet();
 function attach(d){
  if(!d.matches('dialog')||attached.has(d))return;
  attached.add(d);
  let timer,frame,automatic=false;
  const active=()=>d.open&&d.matches(feed+','+gallery);
  function toggle(){
   if(d.matches(feed))d.classList.toggle('mia-idle');
   else d.querySelector('.fm3-stage')?.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  }
  function wake(){
   clearTimeout(timer);
   if(!active())return;
   if(automatic&&d.matches('.fm3-clean,.mia-idle'))toggle();
   automatic=false;
   timer=setTimeout(()=>{
    if(!active()||d.matches('.fm3-clean,.mia-idle')||d.querySelector('video,button:focus-visible,button:hover,input:hover,.fm3-film:hover'))return;
    toggle();automatic=true;
   },3200);
  }
  function refresh(){
   const next=d.querySelector('.fm3-stage,.lf3-story-progress');
   if(next===frame)return;
   frame=next;d.classList.remove('mia-idle');automatic=false;
   if(active()){
    if(d.matches(feed)){
     const count=d.querySelector('p')?.textContent.split(' · ').pop();
     if(count&&count!=='1 / 1')d.querySelector('h2').textContent+=' · '+count;
    }
    wake();
   }
  }
  new MutationObserver(refresh).observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  d.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)wake()});
  d.addEventListener('pointerdown',()=>{automatic=false;clearTimeout(timer)});
  d.addEventListener('pointerup',()=>setTimeout(wake,0));
  d.addEventListener('click',e=>{
   if(d.open&&d.matches(feed)&&e.target.matches('img')){toggle();wake()}
  });
  d.addEventListener('keydown',e=>{
   if(!e.isTrusted)return;
   if(!active())return;
   wake();
   if(!d.matches(feed)||e.target.matches('video'))return;
   d.classList.remove('mia-idle');
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();d.querySelector('[data-lf=story-step][data-v="'+(e.key==='ArrowLeft'?-1:1)+'"]')?.click();
   }
  });
  d.addEventListener('close',()=>{clearTimeout(timer);frame=null;automatic=false;d.classList.remove('mia-idle')});
  refresh();
 }
 document.querySelectorAll('dialog').forEach(attach);
 new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1)attach(n)}).observe(document.body,{childList:true});
})();
