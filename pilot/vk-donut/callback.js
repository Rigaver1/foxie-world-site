(()=>{'use strict';
const q=new URLSearchParams(location.search);
history.replaceState(null,'',location.pathname);
let result={cancelled:true};
if(!q.has('error')&&['code','state','device_id'].every(k=>q.getAll(k).length===1)&&location.origin==='https://miafan.ru'){
 const [code,state,deviceId]=['code','state','device_id'].map(k=>q.get(k));
 if(code&&code.length<=2048&&deviceId&&deviceId.length<=512&&/^\d{10}\.[\w-]{32}\.[\w-]{43}$/.test(state))
  result={code,state,deviceId,at:Date.now()};
}
try{sessionStorage.setItem('foxie.vk-pilot.return.v1',JSON.stringify(result));}catch{}
location.replace('/?vk-pilot=1#club');
})();
