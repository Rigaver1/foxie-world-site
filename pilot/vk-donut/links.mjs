class LinkError extends Error {
  constructor() { super('binding_unavailable'); this.http=503; }
}
export function createLinks(url,key,fetcher=fetch) {
  if (!url || !key) return undefined;
  const endpoint=url+'/rest/v1/foxie_vk_identity_links';
  const base={apikey:key,authorization:'Bearer '+key};
  async function send(method,user,body) {
    const target=new URL(endpoint);
    if(method!=='POST') target.searchParams.set('user_id','eq.'+user);
    if(method==='GET') target.searchParams.set('select','vk_user_id');
    let r;
    try {
      r=await fetcher(target,{method,headers:body?{...base,'Content-Type':'application/json',Prefer:'return=minimal'}:base,body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(6000)});
    } catch { throw new LinkError(); }
    return r;
  }
  async function get(user){
    const r=await send('GET',user);
    if(!r.ok) throw new LinkError();
    const rows=await r.json();
    if(!Array.isArray(rows) || rows.length>1 || (rows.length && !/^[1-9]\d{0,15}$/.test(rows[0]?.vk_user_id))) throw new LinkError();
    return rows[0]?.vk_user_id??null;
  }
  return {
    get,
    async add(user,id) {
      const r=await send('POST',user,{user_id:user,vk_user_id:id});
      if(r.status===409) return (await get(user))===id;
      if(!r.ok) throw new LinkError();
      return true;
    },
    async remove(user) {
      if(!(await send('DELETE',user)).ok) throw new LinkError();
    }
  };
}
