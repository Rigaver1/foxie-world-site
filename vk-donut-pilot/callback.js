(()=>{'use strict';
const q=new URLSearchParams(location.search);
history.replaceState(null,'',location.pathname);
if(/^fr1_[\w-]{43}$/.test(q.get('state')||'')){
 try{
  const key='foxie.recover.vk',pending=JSON.parse(sessionStorage.getItem(key));
  if(!pending||pending.state!==q.get('state')||q.has('error')||!['code','state','device_id'].every(k=>q.getAll(k).length===1))throw Error();
  sessionStorage.setItem(key,JSON.stringify({...pending,code:q.get('code'),deviceId:q.get('device_id')}));
  location.replace('/recover/#return');
 }catch{location.replace('/recover/#cancelled');}
 return;
}
let result={cancelled:true};
if(!q.has('error')&&['code','state','device_id'].every(k=>q.getAll(k).length===1)&&location.origin==='https://miafan.ru'){
 const [code,state,deviceId]=['code','state','device_id'].map(k=>q.get(k));
 if(code&&code.length<=2048&&deviceId&&deviceId.length<=512&&/^\d{10}\.[\w-]{32}\.[\w-]{43}$/.test(state))
  result={code,state,deviceId,at:Date.now()};
}
try{sessionStorage.setItem('foxie.vk-pilot.return.v1',JSON.stringify(result));}catch{}
location.replace('/?vk-pilot=1#club');
})();
