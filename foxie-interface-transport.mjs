import {slots} from './foxie-interface-crop.mjs?v=heroes8a';
function validSlot(slot){if(!Object.hasOwn(slots,slot))throw new RangeError('Неизвестный блок');return '/api/v1/studio/interface/'+slot;}
const notices={STUDIO_REQUIRED:'Не удалось подтвердить доступ Studio.',REVISION_CONFLICT:'Этот блок уже изменён в другой вкладке. Откройте его заново: новый кадр не опубликован.',INVALID_IMAGE_OR_CROP:'Файл или кадр не прошёл проверку.',TOO_LARGE:'Файл слишком большой.',WRITE_RETRYABLE:'Хранилище не подтвердило запись. Кадр не опубликован; можно повторить.',UPLOAD_BUSY:'Идёт другая загрузка. Повторите через несколько секунд.'};
export function interfaceTransport(account) {
 if(typeof account?.studioRequest!=='function')throw new Error('Войдите в Studio');
 const send=async(path,args,blob=false)=>{
  let response;
  try {response=await account.studioRequest(path,args);}
  catch(e) {
    if(args.body instanceof FormData&&(e?.name==='TimeoutError'||/timed out|upload interrupted/i.test(e?.message||''))){
      throw new Error('Загрузка прервалась, подтверждения от сервера нет. Кадр остался в редакторе. Не закрывайте страницу, чтобы повторить.');
    }
    throw e;
  }
  if(!response.ok){
    let result=null;try {result=await response.json();}catch {}
    throw new Error(notices[result?.code]||'Операция не подтверждена сервером.');
  }
  return blob?response.blob():response.json();
 };
 const change=(verb,request)=>{
   const {slot,expectedRevision,source,views,variants}=request;
   const args={method:'POST',headers:{'x-foxie-draft-revision':String(expectedRevision)}};
   if(verb==='save'||verb==='publish'){
     const form=new FormData();
     form.set('source',source,'source');form.set('views',JSON.stringify(views));
     if(verb==='publish')for(const v of ['desktop','mobile'])form.set(v,variants[v],v+'.webp');
     args.body=form;
     if(typeof request.onProgress==='function')args.onUploadProgress=request.onProgress;
   }
   return send(validSlot(slot)+'/'+verb,args);
 };
 return Object.freeze({
  read:slot=>send(validSlot(slot),{method:'GET'}),
  readSource:slot=>send(validSlot(slot)+'/source',{method:'GET'},true),
  save:request=>change('save',request),publish:request=>change('publish',request),
  restore:request=>change('restore',request),rollback:request=>change('rollback',request)
 });
}
