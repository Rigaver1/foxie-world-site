(()=>{
'use strict';
const app=document.querySelector('#app');
if(!app||location.origin!=='https://miafan.ru')return;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const heroes=window.FoxRoster?FoxRoster.rows.filter(r=>r.visible).map(r=>r.name):['Мия','Эми','Акане','Рин','Юна','Аяме','Элис','Сион'];
const levels=['Бесплатно','Basic','Premium','VIP'];
const allow=()=>location.hash==='#gallery'&&window.foxieAccount?.isAdmin()===true;
const escape=x=>String(x??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
let enabled=false,filter='',raf=0,memberSerial=0,membership=new Map(),loaded=false;
const types=[['','Все работы'],['no-hero','Без героини'],['no-pack','Без коллекции'],['packs','Только коллекции'],...heroes.map(h=>['hero:'+h,h])];
const refresh=()=>window.fm2Gallery?.refreshStudio?.();
const mount=()=>app.querySelector('[data-gallery-manage-mount]');
function match(a){
 if(!enabled||!allow())return true;
 if(filter==='packs')return a.galleryPack===true;
 if(filter==='no-hero')return (a.studioPublicArt||a.galleryPack)&&!(a.heroes??[]).length;
 if(filter==='no-pack')return a.studioPublicArt&&!a.collection&&!(membership.get(a.studioArtId)?.length);
 if(filter.startsWith('hero:'))return a.heroes?.includes(filter.slice(5))===true;
 return true;
}
function tool(a){
 if(!enabled||!allow()||!(a.studioPublicArt||a.galleryPack))return '';
 const pack=a.galleryPack===true,id=pack?a.packId:a.studioArtId;
 if(!uuid.test(id))return '';
 const names=a.heroes?.join(' · ')||'Без героини';
 const groups=pack?[]:[...new Set([a.collection,...(membership.get(id)??[])].filter(Boolean))];
 const tier=pack?(a.hasClub?(a.hasFree?'Смешанный':'Клуб'):'Бесплатно'):a.access==='paid'?'Разовая покупка':levels[a.clubTier??0];
 return `<div class="fox-gallery-admin-tile"><button type="button" class="fox-gallery-hero-chip" data-fgm-action="heroes" data-fgm-id="${id}" data-fgm-type="${pack?'pack':'art'}" aria-label="${escape('Героини: '+names+' — '+(a.title||'без названия'))}">${escape(names)}</button>
 <button type="button" class="fox-gallery-item-menu" data-fgm-action="menu" data-fgm-id="${id}" data-fgm-type="${pack?'pack':'art'}" aria-label="${escape('Управление: '+(a.title||'Без названия'))}">⋯</button>
 <span class="fox-gallery-admin-meta">${escape([tier,...groups].join(' · '))}</span></div>`;
}
Object.defineProperty(window,'foxieGalleryManage',{value:Object.freeze({match,tileTools:tool})});
function draw(){
 const node=mount();if(!allow()){if(node?.firstChild){node.replaceChildren();delete node.dataset.mark;}if(enabled){enabled=false;filter='';membership.clear();memberSerial++;refresh();}return;}
 if(!node)return;
 const key=[enabled,filter,loaded].join('/');
 if(node.dataset.mark===key)return;node.dataset.mark=key;
 node.innerHTML=`<div class="fox-gallery-admin-toolbar"><button type="button" data-fgm-action="toggle" aria-pressed="${enabled}">Управление</button>${enabled?`<label>Разметка <select data-fgm-filter>${types.map(([v,t])=>`<option value="${v}" ${v===filter?'selected':''} ${v==='no-pack'&&!loaded?'disabled':''}>${t}</option>`).join('')}</select></label>`:''}</div>`;
}
function ping(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});}
async function membershipInfo(){
 if(!enabled||!allow())return;
 const round=++memberSerial;
 try{
  const res=await window.foxieAccount.galleryPackRequest('studio');if(!res.ok)throw Error();
  const data=await res.json();if(round!==memberSerial||!enabled||!allow()||!Array.isArray(data.packs))return;
  const next=new Map();
  for(const p of data.packs)if(p?.status==='published'&&typeof p.data?.title==='string'&&Array.isArray(p.data.items))for(const item of p.data.items){
   if(uuid.test(item?.id||''))next.set(item.id,[...(next.get(item.id)??[]),p.data.title]);
  }
  membership=next;loaded=true;refresh();ping();
 }catch{if(round===memberSerial&&allow()&&enabled){loaded=false;if(filter==='no-pack')filter='';ping();}}
}
const menu=document.createElement('dialog');menu.className='fox-gallery-edit fox-gallery-actions';menu.setAttribute('aria-label','Управление публикацией');document.body.append(menu);
let original=null;
const button=(caption,action)=>{const b=document.createElement('button');b.type='button';b.textContent=caption;b.dataset.option=action;return b;}
function launch(b,focus){
 if(!allow()||!enabled)return;
 const id=b.dataset.fgmId, pack=b.dataset.fgmType==='pack';
 if(!uuid.test(id||''))return;
 const rec=pack?window.foxieGalleryPacks?.galleryRecords?.().find(a=>a.packId===id):window.foxieGalleryStudio?.record?.('studio-'+id);
 if(!rec)return;
 if(pack){window.foxieGalleryPacks?.openGalleryPack?.(b,id,focus);return;}
 void window.foxieStudioPublic?.openGalleryArt?.(b,{id,access:rec.access,tier:rec.clubTier,focus});
}
function showMenu(trigger){
 if(menu.open)return;
 original=trigger;
 const head=document.createElement('h2');head.textContent=trigger.dataset.fgmType==='pack'?'Коллекция':'Арт';
 menu.replaceChildren(head,button('Редактировать','edit'),button('Героини','heroes'),button('Уровень доступа','access'),button('Закрыть','close'));menu.showModal();
}
menu.addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.option;if(!action)return;
 const trigger=original;menu.close();if(action!=='close'&&trigger?.isConnected)launch(trigger,action);
});
app.addEventListener('click',e=>{
 const b=e.target.closest('[data-fgm-action]');if(!b||!allow())return;
 const action=b.dataset.fgmAction;
 if(action==='toggle'){
  enabled=!enabled;filter='';loaded=false;membership.clear();memberSerial++;refresh();draw();
  mount()?.querySelector('[data-fgm-action=toggle]')?.focus({preventScroll:true});if(enabled)void membershipInfo();
 }else if(enabled){
  if(action==='menu')showMenu(b);else launch(b,action);
 }
});
app.addEventListener('change',e=>{
 if(!e.target.matches('[data-fgm-filter]')||!enabled||!allow())return;
 const value=e.target.value;if(!types.some(([id])=>id===value)||value==='no-pack'&&!loaded)return;
 filter=value;refresh();draw();mount()?.querySelector('[data-fgm-filter]')?.focus({preventScroll:true});
});
const css=document.createElement('style');css.textContent=`
.fox-gallery-admin-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:6px 0 14px}
.fox-gallery-admin-toolbar :is(button,select),.fox-gallery-actions button,.fox-gallery-admin-tile button{background:#24212e;color:#f6effb;border:1px solid #ba8fba55;border-radius:10px;min-height:44px;padding:5px 10px;font:inherit;cursor:pointer}
.fox-gallery-admin-toolbar button[aria-pressed=true]{border-color:#e4a6ce;color:#ffd2ee}
.fm3-tile:has(.fox-gallery-admin-tile){position:relative}
.fox-gallery-admin-tile{position:absolute;inset:auto 0 0;z-index:3;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px;padding:4px;background:#100d17dd;font:12px/1.2 system-ui}
.fox-gallery-admin-tile .fox-gallery-hero-chip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;padding:4px;min-width:0}
.fox-gallery-admin-tile .fox-gallery-item-menu{font-size:20px;line-height:1;min-width:38px;padding:3px}
.fox-gallery-admin-meta{grid-column:1/-1;color:#e0c3e3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
dialog.fox-gallery-edit{box-sizing:border-box;color-scheme:dark;max-width:min(100%,760px);max-height:100dvh;background:#101016;color:#f7ecf9}
dialog.fox-gallery-actions{width:min(calc(100% - 24px),380px);border:1px solid #794f75;border-radius:16px;padding:16px}
dialog.fox-gallery-actions button{display:block;width:100%;margin:7px 0;text-align:left}
dialog.fox-gallery-edit::backdrop{background:#030204b5}
@media(min-width:741px){dialog.fox-gallery-edit:not(.fox-gallery-actions){height:100dvh;margin:0 0 0 auto;border-radius:18px 0 0 18px}}
@media(max-width:740px){dialog.fox-gallery-edit{width:100%;max-width:100%;margin:auto 0 0;border-radius:16px 16px 0 0;padding-bottom:max(14px,env(safe-area-inset-bottom))}}
`;document.head.append(css);
new MutationObserver(ping).observe(app,{childList:true,subtree:true});
addEventListener('hashchange',()=>{if(menu.open)menu.close();ping();});
for(const k of ['foxie:studio-ready','foxie:studio-session-change','foxie:feed-account-change','foxie:club-session-cleared'])addEventListener(k,ping);
addEventListener('foxie:gallery-packs-changed',()=>void membershipInfo());
addEventListener('foxie:studio-public-change',()=>void membershipInfo());
ping();
})();
