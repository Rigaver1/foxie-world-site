// Focused regression for the actual feed reconciler. DOM methods below are
// minimal fixtures; this test is not a substitute for the real-browser suite.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('app/pages/feed.js','utf8');
const start=source.indexOf('function syncStream(reveal=false){'),end=source.indexOf('function restoreScroll(){',start);
assert(start>=0&&end>start);
const children=[],events=[];
let inserts=0,connects=0,next=[],empty=false;
function article(id){
 const el={dataset:{lfPost:id},matches:()=>false,remove(){children.splice(children.indexOf(this),1)}};
 Object.defineProperty(el,'nextElementSibling',{get:()=>children[children.indexOf(el)+1]||null});
 return el;
}
const offer={matches:s=>s==='[data-noir-feed-offer]',remove(){const i=children.indexOf(this);if(i>=0)children.splice(i,1)}};
Object.defineProperty(offer,'nextElementSibling',{get:()=>children[children.indexOf(offer)+1]||null});
const stream={
 get firstElementChild(){return children[0]||null},
 querySelectorAll(){return children.filter(n=>n.dataset?.lfPost)},
 querySelector(s){
  if(s.includes('data-noir-feed-offer'))return children.includes(offer)?offer:null;
  if(s==='.lf-empty'&&empty)return {remove(){children.length=0;empty=false}};
  return null;
 },
 insertBefore(node,at){
  inserts++;
  const i=children.indexOf(node);if(i>=0)children.splice(i,1);
  children.splice(at?children.indexOf(at):children.length,0,node);
 },
 set innerHTML(html){children.length=0;empty=!!html;if(empty)children.push({matches:()=>false})}
};
const footer={},rendered=new Map(),state={count:20};
const context={root:()=>({querySelector:s=>s==='.lf-stream'?stream:footer}),route:()=> 'feed',waitingForSources:()=>false,
 scrollY:0,availableRows:()=>next,rendered,state,rows:[],renderCard:item=>{const html=item.id;rendered.set(item.id,html);return html},
 emptyStream:()=>'<div class="lf-empty">No posts</div>',footerMarkup:'',end:()=>'',connect:()=>connects++,restoreScroll:()=>{},
 document:{createElement:()=>({set innerHTML(id){this.content={firstElementChild:article(id)}}})},
 window:{dispatchEvent(event){
  events.push(event.type);
  // An inline decoration stays after the second eligible record.
  offer.remove();const posts=stream.querySelectorAll();if(posts.length)children.splice(children.indexOf(posts[1]||posts[0])+1,0,offer);
 }},Event:class{constructor(type){this.type=type}}
};
vm.createContext(context);vm.runInContext(source.slice(start,end),context);
function refresh(ids){next=ids.map(id=>({id}));context.syncStream()}
function order(){return children.map(n=>n===offer?'offer':n.dataset?.lfPost||'empty')}
refresh(['a','b','c','d']);assert.deepEqual(order(),['a','b','offer','c','d']);
const original=stream.querySelectorAll();inserts=connects=0;
refresh(['a','b','c','d']);
assert.equal(inserts,0,'A no-op refresh must not reorder posts around a decoration');
assert.equal(connects,0);assert.deepEqual(stream.querySelectorAll(),original);
assert.deepEqual(order(),['a','b','offer','c','d']);
refresh(['a','c','d']);assert.deepEqual(order(),['a','c','offer','d']);
assert.equal(stream.querySelectorAll()[1],original[2]);
refresh([]);assert.deepEqual(order(),['empty']);assert(empty);
assert(events.every(x=>x==='foxie:feed-layout'));
console.log('PASS feed reconciler: inline decoration, no-op refresh, stable post nodes, removal and empty state');
