(()=>{'use strict';
if(window!==window.top)return;
if(location.origin!=='https://miafan.ru')return;
const base='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-visitors';
const el=()=>document.querySelector('#foxie-visitor-summary');
const key='foxie.visitor.v1';
let id, stamp='', busy=false;
const nowDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Vladivostok',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function visitor(){
 if(id)return id;
 try{
  id=localStorage.getItem(key);
  if(!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(id||''))localStorage.setItem(key,id=crypto.randomUUID());
 }catch{id ||= crypto.randomUUID();}
 return id;
}
async function track(){
 if(busy||document.visibilityState!=='visible')return;
 const day=nowDay(), seen=key+'.counted';
 if(stamp===day)return;
 try{if(localStorage.getItem(seen)===day)return;}catch{}
 busy=true;
 try{
  const result=await fetch(base+'/visit',{method:'POST',credentials:'omit',keepalive:true,cache:'no-store',redirect:'error',headers:{'Content-Type':'text/plain'},body:visitor(),signal:AbortSignal.timeout(9000)});
  if(result.ok){stamp=day;try{localStorage.setItem(seen,day);}catch{}}
 }catch{}finally{busy=false;}
}
let version=0, pending=false, poll=null, last=0, counts=null;
const home=()=>!location.hash||['#world','#home'].includes(location.hash);
const allowed=()=>home()&&window.foxieAccount?.isAdmin()===true;
let ownerDenied=false;
function paint(){
 const root=document.body,old=el();
 if(!root||!allowed()||!counts){old?.remove();return;}
 const fmt=new Intl.NumberFormat('ru-RU');
 const label='Посетители сегодня: '+fmt.format(counts.today)+' · За 7 дней: '+fmt.format(counts.week);
 if(old){if(old.textContent!==label)old.textContent=label;return;}
 const n=document.createElement('aside');n.id='foxie-visitor-summary';n.setAttribute('aria-label','Статистика посещений, только для владельца');n.textContent=label;
 n.style.cssText='position:fixed;z-index:38;top:calc(var(--fox-zero-top,64px) + 10px);left:50%;transform:translateX(-50%);width:max-content;max-width:94vw;box-sizing:border-box;text-align:center;padding:7px 13px;border:1px solid #ffffff30;border-radius:20px;background:#120d20dc;color:#fff4fb;font:600 clamp(11px,3vw,13px)/1.4 system-ui;pointer-events:none';
 root.append(n);
}
async function stats(){
 if(!allowed()||ownerDenied||document.hidden||pending||Date.now()-last<45000)return;
 const ticket=version;pending=true;last=Date.now();
 try{
  const d=await window.foxieAccount.visitorSummary();
  if(ticket!==version||!allowed())return;
  if(Number.isSafeInteger(d.today)&&Number.isSafeInteger(d.week)&&d.today>=0&&d.week>=d.today)counts=d;
 }catch(e){if(ticket===version){if(e?.status===403){ownerDenied=true;counts=null;}}}
 finally{pending=false;if(ticket===version)paint();else void stats();}
}
function sync(){paint();if(allowed()){void stats();poll??=setInterval(stats,60000);}else if(poll){clearInterval(poll);poll=null;}}
function reset(){++version;last=0;counts=null;ownerDenied=false;sync();}
for(const type of ['foxie:studio-session-change','foxie:feed-account-change','foxie:club-session-cleared','hashchange'])addEventListener(type,reset);
for(const type of ['pageshow','online'])addEventListener(type,()=>{void track();sync();});
document.addEventListener('visibilitychange',()=>{void track();sync();});
const root=document.getElementById('app');if(root)new MutationObserver(sync).observe(root,{childList:true});
const boot=()=>{void track();sync();}; if(document.readyState!=='loading')setTimeout(boot,0);else addEventListener('DOMContentLoaded',()=>setTimeout(boot,0),{once:true});
})();
