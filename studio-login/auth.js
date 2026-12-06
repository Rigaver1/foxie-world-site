"use strict";
const endpoint="https://msrbkztfdemgntujpygh.supabase.co";
const publicKey="sb_publishable_0tKUV9vbjrrYF5ZYex6vrw_n8C_Uvmt";
const byId=id=>document.getElementById(id);
const signin=byId("signin"), form=byId("draft"), studio=byId("studio"), logout=byId("logout"), status=byId("status"), list=byId("drafts");
let token=null, gate=0;
function note(message){status.textContent=message;}
function guest(message){token=null; gate++; signin.hidden=false; studio.hidden=true; logout.hidden=true; form.reset(); list.replaceChildren(); note(message);}
async function request(path,options={}){
  const headers={apikey:publicKey, "Content-Type":"application/json"};
  const current=options.token??token;
  if(current)headers.Authorization="Bearer "+current;
  const r=await fetch(endpoint+path,{method:options.method??"GET",headers,cache:"no-store",redirect:"error",body:options.body===undefined?undefined:JSON.stringify(options.body),signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Object.assign(new Error("Request rejected"),{status:r.status});
  const content = await r.text();
  return content ? JSON.parse(content) : null;
}
async function loadDrafts(currentGate){
  const rows=await request("/rest/v1/foxie_studio_drafts?select=id,title,created_at&order=created_at.desc&limit=20");
  if(currentGate!==gate)return;
  list.replaceChildren(...rows.map(row=>{const el=document.createElement("li");el.textContent=row.title;return el;}));
}
signin.addEventListener("submit",async e=>{
  e.preventDefault(); const submit=signin.querySelector("button");
  if(submit.disabled)return; submit.disabled=true;
  const run=++gate; const value=new FormData(signin); signin.elements.password.value="";
  note("Выполняется вход…");
  try{
    const session=await request("/auth/v1/token?grant_type=password",{method:"POST",body:{email:String(value.get("email")).trim(),password:String(value.get("password"))}});
    if(run!==gate || !session?.access_token)return; token=session.access_token;
    const membership=await request("/rest/v1/foxie_studio_admins?select=user_id&limit=1");
    if(run!==gate)return; signin.hidden=true; logout.hidden=false; logout.focus();
    if(membership.length===1){studio.hidden=false;note("Вход администратора подтверждён.");await loadDrafts(run);}
    else note("Вы вошли как читатель. Прав Studio нет.");
  }catch(e){if(run===gate)guest(e.status===400||e.status===401?"Не удалось войти. Проверьте почту и пароль.":"Не удалось подключиться. Попробуйте ещё раз.");}
  finally{submit.disabled=false;}
});
logout.addEventListener("click",async()=>{
  const prior=token;guest("Вы вышли из аккаунта.");signin.elements.email.focus();
  if(prior) try{await request("/auth/v1/logout?scope=local",{method:"POST",token:prior});}catch{}
});
form.addEventListener("submit",async e=>{
  e.preventDefault(); const run=gate; const submit=form.querySelector("button");
  if(!token || studio.hidden || submit.disabled)return;
  const values=new FormData(form);const title=String(values.get("title")).trim();
  if(!title){note("Введите название черновика.");return;}
  submit.disabled=true;
  try{
    await request("/rest/v1/foxie_studio_drafts",{method:"POST",body:{title,body:String(values.get("body"))}});
    if(gate!==run)return; form.reset(); note("Черновик сохранён. На сайте он не опубликован.");
    try{await loadDrafts(run);}catch{if(gate===run)note("Черновик сохранён, но список пока не обновился.");}
  }catch(e){if(gate!==run)return;if(e.status===401)guest("Войдите снова.");else note("Не удалось сохранить черновик. Введённый текст оставлен.");}
  finally{submit.disabled=false;}
});

