const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'welcome.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
new vm.Script(src);
const resources=[...html.matchAll(/(?:src|poster|href)="((?:assets\/|welcome\.)[^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(resources).size,9);
for(const res of resources)assert(fs.statSync(path.join(__dirname,res)).size>0,res);
assert(!html.includes('data:image')&&!html.includes('data:video')&&!html.includes('<main'));
const KEY='foxie.welcome.v1',HOME='https://miafan.ru/';
const line1='У меня есть маленькое увлечение — покорять сердца. Иногда для этого достаточно одной улыбки.';
const line2='Мне нравится очаровывать людей. Особенно тех, кто уверен, что на них мои чары не действуют.';
const ending='Думаю, для первой встречи я рассказала достаточно. А теперь хочу показать тебе место, где начинается самое интересное.';
function boot({storage=new Map(),reducedMotion=false,search='',denied=false}={}){
 let now=0,index=0,timers=new Map(),redirect=null,history=null;
 function setTimeout(fn,ms=0){let id=++index;timers.set(id,{fn,at:now+ms});return id;}
 function clearTimeout(id){timers.delete(id)}
 function advance(ms){let target=now+ms;while(true){let due=[...timers].filter(([,v])=>v.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;now=due[1].at;timers.delete(due[0]);due[1].fn();}now=target;}
 class El{
  constructor(hidden=false){this.hidden=hidden;this.disabled=false;this.style={};this.textContent='';this.events={};this.attrs={};this.classes=new Set();this.classList={add:(...args)=>args.forEach(x=>this.classes.add(x)),remove:(...args)=>args.forEach(x=>this.classes.delete(x)),toggle:(x,v)=>v?this.classes.add(x):this.classes.delete(x),contains:x=>this.classes.has(x)};}
  addEventListener(n,f){this.events[n]=f}
  setAttribute(k,v){this.attrs[k]=v}
  focus(){} pause(){} play(){return Promise.resolve()}
  setCustomValidity(){} reportValidity(){}
 }
 const ids={};for(const id of ['idleMia','sayYes','arrivalName','arrivalForm','arrivalNext','arrivalStoryArt','arrivalAnswerArt','arrivalSecretArt1','arrivalSecretArt2','arrivalChoices','arrivalMeasure','arrivalTyped','arrivalLive','arrivalTransition'])ids[id]=new El();
 ids.arrivalMeasure.textContent='Рада, что ты здесь. Познакомимся поближе? Меня зовут Мия, а тебя как?';ids.arrivalNext.hidden=true;ids.arrivalChoices.hidden=true;ids.sayYes.disabled=true;ids.arrivalName.disabled=true;ids.arrivalName.value='Руслан';
 const character=new El(),secret=new El();character.dataset={choice:'character'};character.textContent='Какая ты, если узнать тебя поближе?';secret.dataset={choice:'secret'};secret.textContent='Раскроешь один маленький секрет?';character.closest=()=>character;secret.closest=()=>secret;
 ids.arrivalChoices.querySelector=()=>[character,secret].find(b=>!b.disabled);
 ids.arrivalChoices.querySelectorAll=()=>[character,secret];
 const a=new El(),v=new El(),copy=new El(),line=new El();
 a.dataset={pose:'neutral'};a.querySelector=s=>({'video':v,'.arrival-copy':copy,'.line':line})[s];a.remove=()=>{a.removed=true};
 const document={getElementById:id=>ids[id],querySelector:s=>s==='#arrival'?a:null,body:{style:{overflow:''}}};
 const localStorage={getItem:k=>{if(denied)throw Error('disabled');return storage.get(k)||null},setItem:(k,v)=>{if(denied)throw Error('disabled');storage.set(k,v)},removeItem:k=>{if(denied)throw Error('disabled');storage.delete(k)}};
 const window={matchMedia:()=>({matches:reducedMotion}),location:{search,href:'https://miafan.ru/welcome/'+search,replace:url=>{redirect=url}},history:{replaceState:(s,t,url)=>{history=url}},addEventListener(){}};
 vm.runInNewContext(src,{setTimeout,clearTimeout,document,window,localStorage,URLSearchParams,URL});
 const click=button=>ids.arrivalChoices.events.click({target:button});
 const typed=()=>ids.arrivalTyped.textContent;
 function openQuestion(){
  v.onended();advance(1000);copy.events.click();assert.equal(ids.sayYes.disabled,false);
  ids.arrivalForm.events.submit({preventDefault(){}});copy.events.click();assert.match(typed(),/Руслан/);
  ids.arrivalNext.onclick();advance(3900);copy.events.click();assert.match(typed(),/Что бы тебе хотелось/);
 }
 function readCharacter(){click(character);advance(reducedMotion?0:1770);assert.equal(a.dataset.pose,'character');assert(ids.arrivalChoices.hidden);advance(reducedMotion?0:12000);assert.match(typed(),/Я люблю быть собой/);assert.match(typed(),/так интересно\?$/);assert(character.disabled);}
 function readSecret(){click(secret);advance(reducedMotion?0:1770);assert.equal(a.dataset.pose,'secret2');assert(ids.arrivalChoices.hidden);advance(reducedMotion?1000:6500);assert.equal(typed(),line1);assert.equal(a.dataset.pose,'secret2');advance(reducedMotion?7000:7500);assert.equal(a.dataset.pose,'secret1');advance(reducedMotion?1000:6500);assert.equal(typed(),line2);assert(secret.disabled);}
 function returnQuestion(first,second){advance(12500);assert.equal(a.dataset.pose,'neutral');assert.match(typed(),/Что бы тебе хотелось/);assert.equal(ids.arrivalChoices.hidden,false);assert(ids.arrivalNext.hidden);assert(first.disabled&&!second.disabled);click(first);advance(200);assert.equal(a.dataset.pose,'neutral');}
 function enter(){advance(17000);assert.equal(typed(),ending);assert.equal(a.dataset.pose,'secret2');assert.equal(ids.arrivalNext.textContent,'Пойти в мой мир');assert.equal(ids.arrivalNext.hidden,false);ids.arrivalNext.onclick();assert(a.classes.has('site-exit'));advance(800);assert.equal(redirect,HOME);}
 return {ids,character,secret,a,v,copy,storage,advance,openQuestion,readCharacter,readSecret,returnQuestion,enter,typed,get redirect(){return redirect},get history(){return history}};
}
for(const reducedMotion of [false,true])for(const characterFirst of [true,false]){
 const b=boot({reducedMotion});b.openQuestion();
 if(characterFirst){b.readCharacter();b.returnQuestion(b.character,b.secret);b.readSecret();}
 else{b.readSecret();b.returnQuestion(b.secret,b.character);b.readCharacter();}
 b.enter();assert.deepEqual(JSON.parse(b.storage.get(KEY)).read.sort(),['character','secret']);assert.equal(JSON.parse(b.storage.get(KEY)).name,'');assert.equal(boot({storage:b.storage}).redirect,HOME);
 const r=boot({storage:b.storage,search:'?replay=1'});assert.equal(r.redirect,null);assert.equal(r.history,'/welcome/');assert(!b.storage.has(KEY));
 console.log('PASS order/reduced motion',characterFirst,reducedMotion);
}
const saved=new Map();const b=boot({storage:saved,reducedMotion:true});b.openQuestion();b.readSecret();
const c=boot({storage:saved,reducedMotion:true});assert(c.secret.disabled&&!c.character.disabled);assert.match(c.typed(),/Что бы тебе хотелось/);c.readCharacter();
const d=boot({storage:saved,reducedMotion:true});d.enter();assert.equal(JSON.parse(saved.get(KEY)).phase,'completed');
const n=boot({storage:new Map([[KEY,JSON.stringify({version:1,phase:'named',name:'Руслан',read:[]})]]),reducedMotion:true});assert.match(n.typed(),/Руслан/);assert(!n.ids.arrivalNext.hidden);
const blocked=boot({denied:true,reducedMotion:true});blocked.openQuestion();blocked.readCharacter();blocked.returnQuestion(blocked.character,blocked.secret);blocked.readSecret();blocked.enter();
const bad=boot({storage:new Map([[KEY,'broken json']])});bad.openQuestion();
console.log('PASS resume, final checkpoint, name checkpoint, denied/corrupt storage, exact assets and no prototype');
