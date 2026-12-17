'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const base=__dirname, rootPath=path.join(base,'..','index.html');
const js=fs.readFileSync(path.join(base,'zero.js'),'utf8'), css=fs.readFileSync(path.join(base,'zero.css'),'utf8'), html=fs.readFileSync(rootPath,'utf8');
new vm.Script(js);
let parsed=0;
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(/\bsrc\s*=|type=["'](?:module|application\/json|application\/ld\+json)["']/i.test(m[1]))continue;
  if(m[2].trim()){new vm.Script(m[2],{filename:`inline-${++parsed}.js`});}
}
assert(html.includes('if(r===\'world\')return \'home\';'));
assert(html.includes("destination==='home'&&document.documentElement.hasAttribute('data-fox-zero-world')"));
assert.equal((html.match(/<script src="\.\/zero\/zero\.js\?v=1"><\/script>/g)||[]).length,1);
assert.equal((html.match(/<link rel="stylesheet" href="\.\/zero\/zero\.css\?v=1">/g)||[]).length,1);
assert.equal((html.match(/dock\.className='fm2-dock'/g)||[]).length,1);
assert.equal((html.match(/sheet\.id='fm2-menu'/g)||[]).length,1);
assert(!/localStorage|sessionStorage|fetch\(|XMLHttpRequest/.test(js),'Zero must not own business state or make API changes');
assert(css.includes('html[data-fox-zero-shell][data-fox-mobile2]'));
for(const [file,expected] of Object.entries({'mia-world.mp4':'7ae5b0e2aa329a2faa867fd3ee18f515e10fe48c9542f4f037361640d092b125','mia-world.webp':'dd9d3ce5999850088db5af99b1be96bb50ac53b0e564daa7d1716699c24ecd5a','logo.svg':'f434487b860a93feb46890926fff49fa981e55ebf345e5a855618f081713f5bd'}))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(base,'assets',file))).digest('hex'),expected,`Approved asset ${file}`);
// Exercise the actual browser module in a simulated DOM, with no external requests or account state.
function boot({mobile=true,hash='',search='',reduced=false}={}){
 const callbacks=new Map(), listeners=new Map(), frames=[], mutations=[], rootAttrs=new Map(), style=new Map();
 const location={hash,search}, reduce={matches:reduced,addEventListener(n,f){callbacks.set('reduce',f)}};
 class Element{
   constructor(name){this.name=name;this.attrs=new Map();this.children=[];this.handlers=new Map();this.hidden=false;this.isConnected=false;this.paused=true;this.textContent='';this.innerHTML='';this.className='';}
   setAttribute(k,v){this.attrs.set(k,String(v));} getAttribute(k){return this.attrs.get(k)??null} removeAttribute(k){this.attrs.delete(k)}
   get src(){return this.getAttribute('src')} set src(v){this.setAttribute('src',v)} get poster(){return this.getAttribute('poster')} set poster(v){this.setAttribute('poster',v)}
   append(el){this.children.push(el);el.isConnected=this.isConnected;}
   insertAdjacentElement(_,el){body.append(el);el.isConnected=true;}
   addEventListener(n,f){this.handlers.set(n,f)}
   getBoundingClientRect(){return {height:60}}
   querySelector(sel){return this.children.find(e=>sel===`.${e.className}`||sel===e.name)||null;}
   play(){this.paused=false;return Promise.resolve()}
   pause(){this.paused=true;}
 }
 const header=new Element('header'), brand=new Element('brand'), app=new Element('app'), body=new Element('body');
 for(const el of [header,brand,app,body])el.isConnected=true;
 brand.setAttribute('href','#home');brand.setAttribute('aria-label','FOXIE — Главная');
 header.querySelector=()=>brand;
 const link=new Element('a'), label=new Element('span'), svg=new Element('svg');label.textContent='Главная';svg.innerHTML='<path original="true"/>';link.append(label);link.append(svg);
 const root={style:{setProperty:(k,v)=>style.set(k,v)},hasAttribute:k=>rootAttrs.has(k),setAttribute:(k,v)=>rootAttrs.set(k,v),removeAttribute:k=>rootAttrs.delete(k),toggleAttribute:(k,v)=>v?rootAttrs.set(k,''):rootAttrs.delete(k)};
 if(mobile)rootAttrs.set('data-fox-mobile2','phone');
 const document={documentElement:root,body,hidden:false,currentScript:{src:'https://test.invalid/zero/zero.js?v=1'},querySelector:s=>s==='body > header'?header:null,getElementById:s=>s==='app'?app:null,querySelectorAll:()=>[link],createElement:n=>new Element(n),addEventListener:(n,f)=>listeners.set(n,f)};
 const window={document,matchMedia:()=>reduce,requestAnimationFrame:f=>{frames.push(f);return frames.length},addEventListener:(n,f)=>callbacks.set(n,f),dispatchEvent:e=>callbacks.get(e.type)?.(e)};
 class MutationObserver{constructor(f){mutations.push(f)}observe(){}}
 class ResizeObserver{constructor(f){}observe(){}}
 class Image{constructor(){this.complete=true;}set src(v){this._src=v;}}
 const context={window,location,URL,URLSearchParams,MutationObserver,ResizeObserver,Image,Event:class{constructor(type){this.type=type}},console};
 vm.runInNewContext(js,context);
 function flush(){for(let i=0;frames.length&&i<20;i++)frames.shift()();assert.equal(frames.length,0);}
 function route(next){location.hash=next;callbacks.get('hashchange')();flush();}
 function setMobile(value){if(value)rootAttrs.set('data-fox-mobile2','phone');else rootAttrs.delete('data-fox-mobile2');mutations[0]();flush();}
 function preview(value){if(value)rootAttrs.set('data-fox-pc-preview','');else rootAttrs.delete('data-fox-pc-preview');mutations[0]();flush();}
 return {rootAttrs,brand,label,svg,location,document,window,route,setMobile,preview,body,callbacks,listeners,flush,get surface(){return body.children.find(x=>x.id==='foxie-zero-world')},get video(){return this.surface?.children[0]}};
}
const b=boot();assert(b.rootAttrs.has('data-fox-zero-world'));assert.equal(b.brand.getAttribute('href'),'#world');assert.equal(b.label.textContent,'Новости');assert.equal(b.surface.hidden,false);assert.equal(b.video.paused,false);assert(b.video.muted&&b.video.loop&&b.video.playsInline);assert(b.video.src.endsWith('/zero/assets/mia-world.mp4'));
const surface=b.surface,video=b.video;
for(const route of ['#home','#feed','#gallery','#manga','#club','#characters','#shop','#profile','#profile-library','#profile-favorites','#search','#cart','#art-1','#studio-art-9','#series-x','#chapter-x','#product-1','#post-2','#hero-MIA','#admin']){
 b.route(route);assert(!b.rootAttrs.has('data-fox-zero-world'),route);assert(b.rootAttrs.has('data-fox-zero-shell'));assert(b.surface.hidden&&b.video.paused);assert.equal(b.brand.getAttribute('href'),'#world');assert.equal(b.surface,surface);assert.equal(b.video,video);
 b.route('#world');assert(!b.surface.hidden&&!b.video.paused);
}
b.route('');assert(b.rootAttrs.has('data-fox-zero-world'));b.document.hidden=true;b.listeners.get('visibilitychange')();assert(b.video.paused);b.document.hidden=false;b.listeners.get('visibilitychange')();assert(!b.video.paused);
b.preview(true);assert(!b.rootAttrs.has('data-fox-zero-shell'));assert(!b.rootAttrs.has('data-fox-zero-world'));assert.equal(b.brand.getAttribute('href'),'#home');assert.equal(b.label.textContent,'Главная');assert(b.video.paused);b.preview(false);assert(!b.surface.hidden);
b.setMobile(false);assert(!b.rootAttrs.has('data-fox-zero-shell'));assert(b.surface.hidden);assert.equal(b.brand.getAttribute('href'),'#home');b.setMobile(true);assert(!b.surface.hidden);
const direct=boot({hash:'#gallery'});assert(!direct.surface);assert.equal(direct.brand.getAttribute('href'),'#world');direct.route('#world');assert(direct.video.src);
for(const opts of [{mobile:false},{search:'?legacy=1'},{search:'?code=x'},{search:'?payment=done'},{hash:'#access_token=x'},{hash:'#studio-art-3'}]){let c=boot(opts);assert(!c.surface,JSON.stringify(opts));}
const reduced=boot({reduced:true});assert(reduced.surface&&!reduced.video.src&&reduced.video.paused);reduced.surface.handlers.get('pointerdown')();assert(reduced.video.src&&!reduced.video.paused);
console.log(`PASS: ${parsed} inline scripts compile; exact approved assets; one real dock/menu; mobile navigation, desktop/legacy restoration, direct links, pause/resume, reduced motion.`);
