// MiaViewer / cine.js. FOXIE keeps ownership of the media elements and URLs.
(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const style=new CSSStyleSheet();
style.replaceSync(`
*{box-sizing:border-box;margin:0}
button{cursor:pointer;color:inherit;font:inherit}
.hide,[hidden]{display:none!important}
.viewer{position:fixed;inset:0;z-index:70;color:#f3efe9;overflow:hidden;visibility:hidden}.viewer.on{visibility:visible}
.curtain{position:absolute;inset:0;background:#050507;opacity:0;transition:opacity 2.2s cubic-bezier(.4,0,.2,1)}.viewer.on .curtain{opacity:1}.viewer.short .curtain{transition-duration:.6s}.viewer.none .curtain{transition:none}
.viewer.closing .curtain{opacity:0;transition:opacity 1s}
.intro{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;pointer-events:none;transition:opacity 1s}.intro.out{opacity:0}.viewer.short .intro{display:none}
.mia{width:150px;height:150px;border-radius:50%;background:center 20%/cover;border:1px solid rgba(217,181,106,.6);box-shadow:0 0 40px rgba(217,181,106,.18);opacity:0;transform:scale(.96);transition:opacity 2s,transform 3s}.mia.noart{display:none}.mia.on{opacity:1;transform:none}
.hello{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-weight:300;font-style:italic;font-size:25px;letter-spacing:.6px;color:#f3e7cf;text-align:center;padding:0 30px;text-shadow:0 0 18px rgba(217,181,106,.35);line-height:1.35}
.hello b{font-weight:300;opacity:0;display:inline-block;transform:translateY(4px);filter:blur(3px);transition:opacity .7s,transform .7s,filter .7s;white-space:pre}.hello b.on{opacity:1;transform:none;filter:none}
.vtop{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:12px;opacity:0;transition:opacity .8s;z-index:3}
.ib{width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.07);color:#fff;font-size:17px;backdrop-filter:blur(6px)}
.ib.act,.vpill.liked{background:#c9a35a;border-color:#c9a35a;box-shadow:0 0 16px rgba(217,181,106,.6)}
.vcnt{font-size:13px;letter-spacing:2px;color:#cfc8bf}
.vskip{position:absolute;right:14px;bottom:24px;background:none;border:1px solid rgba(255,255,255,.25);color:#ddd;border-radius:20px;padding:8px 14px;font-size:13px;z-index:4;transition:opacity .5s}
.vload{position:absolute;left:0;right:0;top:45%;text-align:center;color:#aaa;opacity:0;transition:opacity .4s;pointer-events:none}.vload.on{opacity:1}
.vstage{position:absolute;left:0;right:0;top:64px;bottom:225px;touch-action:pan-y}
.art{position:absolute;inset:0 10px;background:center/contain no-repeat;opacity:0;transform:scale(1.06);transition:opacity 1s ease,transform 6s ease-out;filter:drop-shadow(0 20px 40px rgba(0,0,0,.8))}
.art.show{opacity:1;transform:none}.art.slow{transition:opacity 2.4s ease,transform 7s ease-out}
.art.dev{transition:opacity 1.6s,filter 3.4s ease,transform 7s ease-out;filter:brightness(0) sepia(1) contrast(1.6)}.art.dev.show{filter:brightness(1) sepia(0) contrast(1)}
.viewer.short .art.dev{transition:opacity .6s,filter 1s,transform 3s}.viewer.dev-only .art.dev{transition:opacity 1.2s,filter 2.4s,transform 5s}
.viewer.none .art{transition:none;transform:none}
.vnav{position:absolute;top:50%;margin-top:-20px;width:40px;height:40px;border-radius:50%;border:0;background:rgba(0,0,0,.35);color:#fff;font-size:24px;opacity:0;transition:opacity .6s}.vnav.l{left:6px}.vnav.rr{right:6px}
.vttl{position:absolute;left:0;right:0;bottom:150px;text-align:center;opacity:0;transform:translateY(12px);transition:opacity 1.2s,transform 1.2s;padding:0 16px}.vttl.on{opacity:1;transform:none}
.vttl h2{font-family:Georgia,serif;font-weight:400;font-size:22px}.vttl p{font-size:12px;color:#a59d93;letter-spacing:2px;text-transform:uppercase;margin-top:4px}
.vttl h2::after{content:"";display:block;width:48px;height:1px;background:#d9b56a;margin:8px auto 0}
.vstrip{position:absolute;left:0;right:0;bottom:70px;display:flex;gap:8px;overflow-x:auto;padding:6px 14px;scrollbar-width:none;justify-content:safe center}
.vstrip div{flex:0 0 52px;height:66px;border-radius:10px;background:center/cover;opacity:0;transform:translateY(16px);transition:opacity .6s,transform .6s,box-shadow .3s,filter .3s;filter:brightness(.55);cursor:pointer}
.vstrip.on div{opacity:1;transform:none}.vstrip div.cur{filter:none;box-shadow:0 0 0 1px #d9b56a,0 6px 18px rgba(217,181,106,.35);transform:translateY(-4px)}
.vbot{position:absolute;left:0;right:0;bottom:18px;display:flex;gap:10px;padding:0 14px;align-items:center;opacity:0;transition:opacity .8s}
.vpill{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#fff;border-radius:20px;padding:8px 14px;font-size:14px}
.eq{display:none;gap:3px;align-items:flex-end;height:18px;margin-left:auto}.eq i{width:3px;background:#d9b56a;animation:eq 1s ease-in-out infinite}
.eq i:nth-child(2){animation-delay:.2s}.eq i:nth-child(3){animation-delay:.4s}.eq i:nth-child(4){animation-delay:.1s}@keyframes eq{0%,100%{height:4px}50%{height:18px}}
.viewer.music .eq{display:flex}
.viewer.ui .vtop,.viewer.ui .vbot{opacity:1}.viewer.ui .vnav{opacity:.8}.viewer.ui .vskip{opacity:0;pointer-events:none}
.viewer.closing .art.show{opacity:0;transition:all .7s ease}.viewer.closing .vstrip div,.viewer.closing .vttl{opacity:0}
@media (prefers-reduced-motion:reduce){.viewer *{animation:none!important;transition-duration:.01s!important}}
.vttl h2{font-size:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.viewer{--ps:76px}@media(min-width:700px){.viewer{--ps:88px}}
.viewer .vstage{top:8px;left:8px;right:8px;bottom:calc(var(--ps) + 8px)}.viewer .art{inset:0}
.vchrome{position:absolute;left:0;right:0;z-index:3;transition:opacity .3s}
.vchrome.top{top:0;background:linear-gradient(rgba(0,0,0,.8),transparent);padding-bottom:30px}.vchrome.top .vtop{position:static}
.vchrome.bot{bottom:var(--ps);background:linear-gradient(transparent,rgba(0,0,0,.85) 40%);padding:50px 0 8px}
.vchrome.bot .vttl,.vchrome.bot .vstrip,.vchrome.bot .vbot{position:static}.vchrome.bot .vbot{margin-top:6px;justify-content:center}
.vttl .row{display:flex;align-items:center;justify-content:center;gap:10px}.vttl .row h2{min-width:0}
.parr{width:34px;height:34px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font-size:20px}
.viewer.idle .vchrome.top{opacity:0!important;pointer-events:none}
.pstrip{position:absolute;left:0;right:0;bottom:0;height:var(--ps);background:#050507;z-index:4;display:flex;gap:10px;overflow-x:auto;padding:8px 14px calc(8px + env(safe-area-inset-bottom));scrollbar-width:none;cursor:grab;justify-content:safe center;align-items:center;opacity:0;transition:opacity .6s}
.viewer.ui .pstrip{opacity:1}.pstrip::-webkit-scrollbar{display:none}
.pstrip .p{position:relative;flex:0 0 auto;height:100%;aspect-ratio:1;border-radius:12px;background:#222 center/cover;border:1px solid rgba(255,255,255,.1);cursor:pointer}
.pstrip .p.cur{box-shadow:0 0 0 2px #ff8fb8,0 0 14px rgba(255,143,184,.55)}
.pstrip .p.lk:after{content:"🔒";position:absolute;inset:0;border-radius:12px;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font-size:20px}
.viewer.closing .pstrip{opacity:0}
.viewer .vchrome.bot,.viewer .pstrip{transition:opacity .45s ease}
.viewer:not(.bar) .vchrome.bot,.viewer:not(.bar) .pstrip{opacity:0!important;pointer-events:none}
.vbz{position:absolute;left:0;right:0;bottom:0;height:calc(var(--ps) + 170px);z-index:6;display:none}
.viewer.ui:not(.bar):not(.closing) .vbz{display:block}
.viewer .vnav{top:12%;bottom:170px;height:auto;margin:0;width:22%;max-width:110px;border-radius:0;background:none;display:flex;align-items:center;padding:0;opacity:0;font-size:0;-webkit-tap-highlight-color:transparent;cursor:pointer;z-index:2}
.viewer .vnav.l{left:0;justify-content:flex-start;padding-left:6px}.viewer .vnav.rr{right:0;justify-content:flex-end;padding-right:6px}
.viewer .vnav span{width:34px;height:34px;border-radius:999px;background:rgba(20,20,24,.4);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:22px;line-height:30px;text-align:center;transition:transform .15s,background .15s}
.viewer .vnav:active span{transform:scale(.9);background:rgba(255,255,255,.18)}
.viewer.ui .vnav{opacity:.75}.viewer.closing .vnav{opacity:0}
.viewer .vnav span{display:block}
.vchrome.bot .vbot.vvc{justify-content:stretch;margin-top:8px}
.vbar{flex:1;min-width:80px;height:24px;position:relative;cursor:pointer;align-self:center}
.vbar::before,.vbar i{content:"";position:absolute;left:0;top:10px;height:4px;border-radius:2px}
.vbar::before{right:0;background:rgba(255,255,255,.14)}.vbar i{width:0;background:#fff}
.vd{position:relative}.vplay{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:56px;height:56px;padding-left:3px;pointer-events:none;z-index:2;box-sizing:border-box}
.vstrip div.vd::after{content:"▶";position:absolute;left:5px;bottom:4px;font-size:10px;color:#fff;text-shadow:0 1px 2px #000}
.viewer.cwait .vstage,.viewer.cwait .vchrome.bot,.viewer.cwait .pstrip{opacity:0!important;transform:translateY(80px)!important;transition:none!important;animation:none!important;pointer-events:none}
.viewer.cwait .vload{display:none!important}
.viewer .cvld{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;display:flex;flex-direction:column;align-items:center;gap:10px;color:#f3a6c1;opacity:0;pointer-events:none;transition:opacity .5s ease}
.viewer.cwait.ui .cvld{opacity:1}
.cvld svg{width:96px;height:48px}.cvld .e1{transform-origin:34px 40px;animation:cvEar 2.4s ease-in-out infinite}.cvld .e2{transform-origin:86px 40px;animation:cvEar 2.4s 1.2s ease-in-out infinite}
.cvld .cvd{display:flex;gap:7px}.cvld .cvd i{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.3;animation:cvDot 1.4s ease-in-out infinite}.cvld .cvd i:nth-child(2){animation-delay:.2s}.cvld .cvd i:nth-child(3){animation-delay:.4s}
.cvld{color:#d9b56a}.cvld p{margin:0;font-family:Georgia,serif;font-weight:400;font-size:15px;letter-spacing:.04em;color:rgba(243,231,207,.82)}
@keyframes cvEar{0%,70%,100%{transform:none}80%{transform:rotate(-9deg)}90%{transform:rotate(5deg)}}
@keyframes cvDot{0%,100%{opacity:.25;transform:none}50%{opacity:1;transform:translateY(-4px)}}
.viewer.cgo .vstage{animation:cvUp 1.4s cubic-bezier(.33,1,.68,1) backwards!important}
.viewer.cgo .vchrome.bot{animation:cvUp 1.4s .16s cubic-bezier(.33,1,.68,1) backwards!important}
.viewer.cgo .pstrip{animation:cvUp 1.4s .3s cubic-bezier(.33,1,.68,1) backwards!important}
.viewer.cgo .vstrip>div{animation:cvUp 1.3s calc(.3s + var(--ck,0) * 70ms) cubic-bezier(.33,1,.68,1) backwards!important}
@keyframes cvUp{from{opacity:0;transform:translateY(90px)}to{opacity:1;transform:none}}

.viewer{position:absolute;pointer-events:none;font:14px system-ui;--ps:env(safe-area-inset-bottom,0px)}
.viewer .vstage{inset:0}
.viewer .vnav{top:50%;bottom:auto;transform:translateY(-50%);height:76px;width:60px}
.viewer .vnav span{display:block}
.viewer button,.vbar,.vstrip,.vbot,.vtop,.curtain{pointer-events:auto}
.viewer.ui .curtain,.viewer.ui .vskip,.viewer:not(.bar) .bot *,.viewer.idle .top *{pointer-events:none}
.viewer.ui .curtain{opacity:0;transition-duration:.8s}
.viewer.ui .intro{display:none}
.viewer:not(.ui) .vstage,.viewer:not(.ui) .bot{visibility:hidden}
.viewer .vchrome.top{padding-top:env(safe-area-inset-top)}
.viewer .vchrome.bot{max-height:48dvh;overflow:auto;pointer-events:auto}
.viewer .vbot{overflow-x:auto;justify-content:safe center!important}
.vpill{flex:none;white-space:nowrap}
.vstrip div{display:grid;place-items:center;background-color:#24242a;cursor:pointer}
.viewer .vstrip:empty,.viewer .vbot:empty,.viewer .pstrip{display:none}
.viewer .vtop{opacity:1}
.viewer .vskip{z-index:35}
.viewer .vchrome.top{z-index:33}
.viewer .vttl h2{overflow:hidden;text-overflow:ellipsis}
.viewer .vttl{opacity:1;transform:none}
.viewer .vnav{z-index:9}
@media(max-height:450px){.viewer .vstrip div{height:42px}.viewer .vchrome.bot{padding-top:4px}}
`);
function mount(d,stage,feed,first){
 const q=s=>d.querySelector(s),film=[...d.querySelectorAll('.fm3-film>button')];
 const host=document.createElement('foxie-cinema'),root=host.attachShadow({mode:'open'});
 root.adoptedStyleSheets=[style];
 const V=document.createElement('div'),el=id=>V.querySelector('#v-'+id);
 V.className='viewer on';
 root.append(V);
 (q('.fm3-view-screen')||d).append(host);
   V.innerHTML = `<div class="curtain"></div><div class="intro" id="v-intro"><div class="mia" id="v-mia"></div><div class="hello" id="v-hello"></div></div>
  <div class="vchrome top"><div class="vtop"><button id="v-x" class="ib" title="Закрыть">✕</button><div class="vcnt" id="v-cnt"></div><div class="r"><button id="v-mu" class="ib" title="Музыка">🎵</button><button id="v-fs" class="ib" title="Во весь экран">⛶</button></div></div></div>
  <button id="v-skip" class="vskip">Пропустить ›</button><div class="vload" id="v-load">Загрузка…</div>
  <div class="vstage" id="v-stage"><div class="art" id="v-a1"></div><div class="art" id="v-a2"></div><div class="vlc" id="v-lc"></div><button class="vnav l" id="v-pv" title="Предыдущий арт"><span>‹</span></button><button class="vnav rr" id="v-nx" title="Следующий арт"><span>›</span></button></div>
  <div class="vchrome bot"><div class="vttl" id="v-ttl"><div class="row"><button class="parr" id="v-pp" title="Предыдущий пак">‹</button><h2></h2><button class="parr" id="v-pn" title="Следующий пак">›</button></div><p></p></div><div class="vstrip" id="v-strip"></div>
  <div class="vbot vvc hide" id="v-vc"><button class="ib" id="v-vp" title="Пауза">❚❚</button><div class="vbar" id="v-vb"><i></i></div><span class="vpill" id="v-vt">0:00 / 0:00</span><button class="ib" id="v-vm" title="Звук видео">🔇</button></div>
  <div class="vbot"><button class="vpill" id="v-lk"></button><button class="vpill" id="v-cm"></button><div class="eq"><i></i><i></i><i></i><i></i></div></div></div>
  <div class="pstrip" id="v-ps"></div><div class="vbz" id="v-bz"></div><div class="vtz" id="v-tz"></div><div class="vfc" id="v-fc"></div>`;
const LD='<div class="cvld" aria-hidden="true"><svg viewBox="0 0 120 60"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path class="e1" d="M22 52 L34 10 L56 40"/><path class="e2" d="M64 40 L86 10 L98 52"/><path d="M22 52 Q60 30 98 52" opacity=".55"/></g></svg><div class="cvd"><i></i><i></i><i></i></div><p>Готовлю арты…</p></div>';
V.insertAdjacentHTML("beforeend",LD);
 const video=stage.matches('video')?stage:stage.querySelector('video');
 const hadControls=!!video?.controls;
 if(hadControls)video.controls=false;
 const media=video||(feed?stage:stage.querySelector('img'));
 const curVid=()=>video;
 let vMuted=video?.muted??true;
   const side = d => e => { e.stopPropagation(); if (!V.classList.contains("lkd")) { step(d); hideBar(); wake(); } else togBar(); };
  el("nx").onclick = side(1); el("pv").onclick = side(-1);
  el("vp").onclick = e => { e.stopPropagation(); const v = curVid(); if (!v) return; v.paused ? v.play().catch(() => {}) : v.pause(); bar(1500); };
  el("vm").onclick = e => { e.stopPropagation(); vMuted = !vMuted; const v = curVid(); if (v) v.muted = vMuted; el("vm").textContent = vMuted ? "🔇" : "🔊";  bar(1500); };
  el("vb").onclick = e => { e.stopPropagation(); const v = curVid(), r = el("vb").getBoundingClientRect(); if (v && v.duration) v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration; bar(1500); };
  // верхняя панель (✕) прячется через 2 с без касаний
  V.querySelector(".vchrome.top").addEventListener("pointerenter", () => { over = 1; clearTimeout(hideT); });
  V.querySelector(".vchrome.top").addEventListener("pointerleave", () => { over = 0; wake(); });
  V.addEventListener("mousemove", wake);
let hideT = null, over = 0, barT = null, barStay = 0;
// bar(0): плашка остаётся, пока не выберут другой арт в полосе
function bar(ms) { if (!V) return; V.classList.add("bar"); clearTimeout(barT); barStay = ms === 0 ? 1 : 0; if (barStay) return; barT = setTimeout(() => { if (!document.querySelector(".cs")) V.classList.remove("bar"); else bar(ms); }, RM ? ms : ms); }
// плашка: тап по арту открывает, следующий тап закрывает; ‹ › и выбор арта в полосе — закрывают
function hideBar() { if (!V) return; barStay = 0; clearTimeout(barT); V.classList.remove("bar"); }
function togBar() { V.classList.contains("bar") ? hideBar() : bar(0); }
function wake() { if (!V) return; V.classList.remove("idle"); clearTimeout(hideT); if (!V.classList.contains("ui")) return; hideT = setTimeout(() => { if (!over && !document.querySelector(".cs")) V.classList.add("idle"); }, 2000); }
const fmtT = t => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
function vidUi(v) {
  el("vc").classList.toggle("hide", !v); if (!v) return;
  const upd = () => { if (curVid() !== v) return; const d = v.duration || 0; el("vb").firstChild.style.width = d ? (v.currentTime / d * 100) + "%" : "0"; el("vt").textContent = `${fmtT(v.currentTime)} / ${fmtT(d)}`; el("vp").textContent = v.paused ? "▶" : "❚❚"; };
  ["timeupdate", "play", "pause", "durationchange"].forEach(t => v.addEventListener(t, upd)); el("vm").textContent = vMuted ? "🔇" : "🔊"; upd();
}

 const ac=new AbortController(),opts={signal:ac.signal};
 const title=q('#fm3-dialog-title,.lf-d-head h2')?.textContent||'';
 const pos=feed?q('p')?.textContent.split(' · ').pop():q('.fm3-view-head span')?.textContent;
 const [i,n]=(pos||'').split('/').map(Number);
 const index=Math.max(0,film.findIndex(x=>x.hasAttribute('aria-current')));
 const total=film.length||n||1;
 function step(delta){
  const packFrames=[...d.querySelectorAll('[data-pack-frame]')];
  if(packFrames.length){packFrames[((packFrames.findIndex(x=>x.hasAttribute('aria-current'))+delta)%packFrames.length+packFrames.length)%packFrames.length].click();return;}
  const arts=film.filter(x=>!x.dataset.browsePack);
  if(arts.length){const at=Math.max(0,arts.findIndex(x=>x.hasAttribute('aria-current')));arts[(at+delta+arts.length)%arts.length].click();}
  else if(film.length)film[(index+delta+total)%total].click();
  else if(feed)q('[data-lf=story-step][data-v="'+delta+'"]')?.click();
  else q(delta>0?'.fm3-next':'.fm3-prev')?.click();
 }
 el('mu').hidden=true;
 const packNav=d.classList.contains('fm3-collection-view')&&(window.foxieGalleryPacks?.cinemaPacks?.()||[]).length>1;
 el('pp').hidden=el('pn').hidden=!packNav;
 el('pp').onclick=e=>{e.stopPropagation();window.foxieGalleryPacks?.openAdjacentPack?.(-1);};
 el('pn').onclick=e=>{e.stopPropagation();window.foxieGalleryPacks?.openAdjacentPack?.(1);};
 el('x').onclick=()=>q('.fm3-close,[data-lf=close]')?.click();
 el('fs').onclick=()=>feed?(document.fullscreenElement?document.exitFullscreen().catch(()=>{}):window.foxieCinemaScreen(d,document.documentElement)):q('.fm3-fullscreen')?.click();
 el('cnt').textContent=total>1?(pos||''):'';
 el('pv').hidden=el('nx').hidden=total<2;
 if(feed){el('pv').disabled=i===1;el('nx').disabled=i===n}
 el('ttl').querySelector('h2').textContent=title;
 el('ttl').querySelector('p').textContent=[q('[data-pinfo]')?'Коллекция':'',video?'Видео':'',pos].filter(Boolean).join(' · ');
 const actions=el('lk').parentElement;actions.replaceChildren();
 for(const a of d.querySelectorAll('.fm3-v-actions button:not([data-fox-play],[data-fox-sound],[hidden]),[data-lf=story-open],.fm3-vip-jump button')){
  const b=document.createElement('button');b.className='vpill';
  b.textContent=a.textContent.trim()||a.getAttribute('aria-label')||a.title||'♡';
  b.onclick=()=>a.click();actions.append(b);
 }
 const strip=q('.fm3-film'),parent=strip?.parentNode;
 const packStrip=q('.fm3-pack-strip'),packParent=packStrip?.parentNode;
 if(packStrip){
  const packSlot=document.createElement('slot');
  packSlot.name='pack';
  el('strip').before(packSlot);
  packStrip.slot='pack';
  host.append(packStrip);
 }
 if(strip&&strip.children.length){
  new MutationObserver(()=>{strip.inert=!V.classList.contains('bar');if(packStrip)packStrip.inert=strip.inert;}).observe(V,{attributes:true,attributeFilter:['class']});
  const slot=document.createElement('slot');
  el('strip').append(slot);host.append(strip);

 }else if(feed&&total>1)for(let k=0;k<total;k++){
  const t=document.createElement('div'),src=d.foxieFrames?.[k];
  t.tabIndex=0;t.role='button';t.setAttribute('aria-label',film[k]?.getAttribute('aria-label')||'Кадр '+(k+1));
  t.style.setProperty('--ck',Math.min(k,12));
  if(src?.kind==='image'&&src.src){const im=new Image();im.loading='lazy';im.alt='';im.src=src.src;im.style.cssText='width:100%;height:66px;object-fit:cover;border-radius:10px';t.append(im)}
  else t.textContent=film[k]?.textContent.trim()||String(k+1);
  t.classList.toggle('cur',k===(feed?i-1:index));
  t.onclick=()=>{if(feed){const delta=k+1-i;if(delta)q('[data-lf=story-step]').dispatchEvent(new CustomEvent('mia-seek',{detail:k,bubbles:true}))}else film[k].click()};
  t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t.click()}};
  el('strip').append(t);
 }
 vidUi(video);
 d.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')wake()},opts);
 d.addEventListener('keydown',e=>{
  wake();
  if(feed&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 },opts);
 if(feed||hadControls)stage.addEventListener('click',e=>{if(e.target===media){togBar();wake()}},opts);
 let done=false;
 function finish(){
  if(done||!host.isConnected)return;
  done=true;V.querySelector('.cvld').style.opacity='0';V.classList.remove('cwait');el('intro').classList.add('out');
  V.classList.add('ui');el('strip').classList.add('on');el('ttl').classList.add('on');
  if(first&&!RM){
   V.classList.add('cgo');
   media?.animate([{opacity:0,translate:'0 90px'},{opacity:1,translate:'0 0'}],{duration:1400,easing:'cubic-bezier(.33,1,.68,1)'});
  }
  if(first&&!RM)film.forEach((item,k)=>item.animate([{opacity:0,translate:'0 90px'},{opacity:1,translate:'0 0'}],{delay:300+Math.min(k,12)*70,duration:1300,fill:'backwards'}));
  (film[index]||el('strip').querySelector('.cur'))?.scrollIntoView({block:'nearest',inline:'center'});
  wake();if(first||video||packStrip)bar(0);
 }
 el('skip').onclick=finish;
 if(!first){
  V.querySelector('.curtain').style.display='none';
  if(!RM)media?.animate([{opacity:0},{opacity:1}],{duration:440,easing:'ease-out'});
 }
 if(first&&!RM){
  V.classList.add('short','cwait');
  V.querySelector('.cvld').style.opacity='1';
  const filmImages=film.map(b=>b.querySelector('img')).filter(Boolean);
  const decodeOne=im=>im?.decode?im.decode().catch(()=>{}):Promise.resolve();
  const ready=Promise.all([
   media&&media.decode?decodeOne(media):Promise.resolve(),
   ...filmImages.map(decodeOne),
   d.classList.contains('fm3-collection-view')?window.foxieGalleryPacks?.preloadOpenPack?.():Promise.resolve()
  ]);
  Promise.race([ready,new Promise(r=>setTimeout(r,8000))]).then(()=>setTimeout(finish,video?250:650));
 }else finish();
 return {toggle(){if(!done)finish();else{togBar();wake()}},destroy(){if(hadControls)video.controls=true;done=true;ac.abort();clearTimeout(hideT);clearTimeout(barT);if(packParent?.isConnected&&packStrip?.parentNode===host)packParent.append(packStrip);if(packStrip)packStrip.inert=false;if(parent?.isConnected&&strip.parentNode===host)parent.append(strip);if(strip)strip.inert=false;host.remove()}};
}
// Request within the opening gesture, before loading the current frame.
window.foxieCinemaScreen=(dialog,screen)=>{
 if(document.fullscreenElement||!screen?.requestFullscreen||navigator.userActivation?.isActive===false)return;
 try{
  const leave=()=>{if(document.fullscreenElement===screen)document.exitFullscreen()?.catch(()=>{})};
  const stop=()=>{dialog.removeEventListener('close',leave);document.removeEventListener('fullscreenchange',check)};
  const check=()=>{if(document.fullscreenElement!==screen)stop()};
  screen.requestFullscreen({navigationUI:'hide'}).then(()=>{
   if(!dialog.open){leave();return}
   dialog.addEventListener('close',leave,{once:true});
   document.addEventListener('fullscreenchange',check);
  }).catch(()=>{});
 }catch{}
};
const known=new WeakSet(),views=new WeakMap();
function observe(d){
 if(!d.matches('dialog')||known.has(d))return;
 known.add(d);
 let frame=null,first=true;
 function sync(){
  const feed=d.matches('#lf2dialog.lf-full:has(.lf3-story-progress):not(:has([data-lf=lf3-story-fav]))');
  const stage=!d.open?null:feed?d.querySelector(':scope>img,:scope>video'):
   d.matches('.fm3-view-dialog')&&!d.querySelector('.fox-video-gate:not([hidden]),[data-fox-retry]:not([hidden])')?
   d.querySelector('.fm3-stage:has(img,video,.fm3-lock,.pack-native-teaser)'):null;
  if(!d.open){first=true;delete d.foxieFrames}
  if(frame===stage)return;
  frame=stage;
  views.get(d)?.destroy();views.delete(d);d.removeAttribute('data-cinema');
  if(!stage)return;
  try{
   const view=mount(d,stage,feed,first);
   views.set(d,view);d.setAttribute('data-cinema','');first=false;
  }catch(e){d.querySelector('foxie-cinema')?.remove();console.error('MiaViewer',e)}
 }
 new MutationObserver(sync).observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});
 sync();
}
window.foxieCinemaToggle=d=>{const view=views.get(d);if(!view)return false;view.toggle();return true};
document.querySelectorAll('dialog').forEach(observe);
new MutationObserver(rs=>{for(const r of rs)for(const n of r.addedNodes)if(n.nodeType===1)observe(n)}).observe(document.body,{childList:true});
})();
