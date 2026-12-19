(async()=>{
'use strict';
const status=document.querySelector('[role=status]'),vk=document.querySelector('#vk'),form=document.querySelector('form');
const key='foxie.recover.vk',fragment=location.hash.slice(1);
history.replaceState(null,'','/recover/');
let invitation=fragment,ticket;
const manual=!fragment,code=document.querySelector('#code');
const fail=()=>{
 form.hidden=vk.hidden=true;form.reset();ticket=null;
 status.textContent='Не удалось подтвердить восстановление. Откройте свежую ссылку в том же браузере и выберите привязанный VK ID.';
};
if(window!==top||location.origin!=='https://miafan.ru')return fail();
const invoke=async(op,fields={})=>{
 const r=await fetch('https://msrbkztfdemgntujpygh.supabase.co/functions/v1/foxie-vk-recovery',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,invitation,...fields}),
  redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(26000)
 });
 if(r.status===422&&['consume','manual_consume'].includes(op))return {rejected:true};
 if(r.status===403&&op==='manual_consume')return {invalid:true};
 if(!r.ok)throw Error();
 return r.json();
};
addEventListener('pagehide',()=>{ticket=null;form.reset();});
try{
 if(manual){
  document.querySelector('#direct').hidden=false;
  status.textContent='Введите одноразовый код от Foxie Studio и придумайте новый пароль. Ник и VK ID не требуются.';
  document.querySelector('#code-label').hidden=false;code.required=true;form.hidden=false;
 }else if(fragment==='return'){
  const pending=JSON.parse(sessionStorage.getItem(key));sessionStorage.removeItem(key);
  if(!pending?.code||!pending.deviceId||Date.now()-pending.at>900000)throw Error();
  invitation=pending.invitation;
  const {browser,state,code,deviceId}=pending;
  const verified=await invoke('verify',{browser,state,code,deviceId});
  if(!verified.ticket)throw Error();
  ticket=verified.ticket;
  status.textContent='VK ID подтверждён. Придумайте новый пароль в течение 5 минут, пока действует ссылка.';
  form.hidden=false;
 }else{
  if(!/^[a-f0-9-]{36}$/.test(invitation))throw Error();
  status.textContent='Используйте VK ID, уже привязанный к вашему профилю FOXIE. Если вы не просили сменить пароль, закройте страницу.';
  vk.hidden=false;
 }
}catch{fail();}
vk.onclick=async()=>{
 vk.disabled=true;
 try{
  const browser=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  const {url,state}=await invoke('start',{browser});
  const dest=new URL(url);
  if(dest.origin!=='https://id.vk.ru'||dest.pathname!=='/authorize'||state!==dest.searchParams.get('state'))throw Error();
  sessionStorage.setItem(key,JSON.stringify({browser,invitation,state,at:Date.now()}));
  location.replace(dest.href);
 }catch{fail();}
};
form.onsubmit=async e=>{
 e.preventDefault();
 const button=form.querySelector('button'),password=document.querySelector('#password').value;
 if((!manual&&!ticket)||button.disabled)return;
 const typed=code.value.replace(/[\s-]/g,'').toLowerCase();
 if(manual&&!/^[a-f0-9]{40}$/.test(typed)){status.textContent='Проверьте код: 8 групп по 5 символов.';return;}
 if(Array.from(password).length<10||new TextEncoder().encode(password).length>72){status.textContent='Введите пароль от 10 символов и не длиннее 72 байт.';return;}
 if(password!==document.querySelector('#repeat').value){status.textContent='Пароли не совпадают.';return;}
 button.disabled=true;
 try{
  const result=manual?await invoke('manual_consume',{code:typed,password}):await invoke('consume',{ticket,password});
  if(result.invalid){status.textContent='Код неверный, использован или истёк. Запросите новый код у Foxie Studio.';button.disabled=false;return;}
  if(result.rejected){
   status.textContent='Выберите другой пароль. Введите новый пароль и повторите его.';
   document.querySelector('#password').value='';document.querySelector('#repeat').value='';button.disabled=false;return;
  }
  if(!result.changed)throw Error();
  status.textContent='Пароль изменён. Войдите в FOXIE с новым паролем и создайте новый резервный код в настройках.';
 }catch{status.textContent='Смена пароля не подтверждена. Проверьте вход с новым паролем. Если вход не удался, запросите новую ссылку.';}
 finally{if(button.disabled){ticket=null;form.reset();form.hidden=true;}}
};
})();
