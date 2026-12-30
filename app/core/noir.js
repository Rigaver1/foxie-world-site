(() => {
'use strict';
// On a failed stylesheet request or unsupported browser, retain the native shell.
if(getComputedStyle(document.documentElement).getPropertyValue('--noir-shell-ready').trim()!=='21' ||
   !window.ResizeObserver || !Element.prototype.attachShadow || typeof route!=='function')return;
const paths={search:'M20.5 20.5 16 16 M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 1 1 0 15',bell:'M18.5 10c0-4-2.6-7-6.5-7S5.5 6 5.5 10C5.5 16 3 16 3 17.5h18C21 16 18.5 16 18.5 10 M10 20.5q2 2 4 0',cart:'M5 7h14l1.5 13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z M9 9V6a3 3 0 0 1 6 0v3',crown:'M4.6 17 2 6.5l5.8 4.1L12 4l4.2 6.6L22 6.5 19.4 17Z M6 20h12',gallery:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3 M3 17l5.5-5.5 4 4 3.5-3.5 5 5 M15.5 7.4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8',next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',heart:'M12 21C9 18.5 2 14 2 8.5a5.4 5.4 0 0 1 10-2.8 5.4 5.4 0 0 1 10 2.8C22 14 15 18.5 12 21Z',save:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-4.5Z',lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',home:'M3 10 12 2l9 8v10q0 1-1 1h-5v-7H9v7H4q-1 0-1-1Z',feed:'M3 4h18v6H3z M3 14h18v6H3Z',book:'M12 6q-5-3-10-2v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',more:'M4 12h.2M12 12h.2M20 12h.2',user:'M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M4 21q0-6 8-6t8 6',people:'M9 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M2 21q0-6 7-6t7 6 M16 4q6 3 0 7 M18 15q4 1 4 6',settings:'M3 6h7m4 0h7M3 18h10m4 0h4M3 12h2m4 0h12 M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',x:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5 11-11',chat:'M21 11.6a9 9 0 0 1-13 8L3 21l1.5-4.7A9 9 0 1 1 21 11.6Z',library:'M4 3v18M9 3v18M14 4l6 16',studio:'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',two:'M3 4h7v16H3zM14 4h7v16h-7z',three:'M2 4h4v16H2zM10 4h4v16h-4zM18 4h4v16h-4z',plus:'M4 12h16M12 4v16',info:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M12 11v5M12 7v.3',trash:'M3 6h18M10 3h4M6 6l1 15h10l1-15 M10 10v7m4-7v7'};
const ic=(k,n=21)=>k?`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='more'?3.5:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`:'';
Object.assign(paths,{
home:'M2.5 9.5 12 2l9.5 7.5L20 21h-5.5v-6a2.5 2.5 0 0 0-5 0v6H4z',
chat:'M12 3.2c-5.9 0-9.6 3.5-9.6 8.1 0 4.7 3.9 7.9 8.3 7.9V22c5.4-2.1 10.9-5.7 10.9-10.7 0-4.6-3.7-8.1-9.6-8.1Z',
bell:'M5 10c0-4.4 2.8-7.9 7-7.9s7 3.5 7 7.9l.4 3.2 2 3.8H2.6l2-3.8ZM9 20q3 4 6 0',
repeat:'m2 8 4-4 4 4M6 4v12q0 3 3 3h4m9-3-4 4-4-4m4 4V8q0-3-3-3h-4',
share:'M12 16V3m-5 5 5-5 5 5 M4 14v5q0 2 2 2h12q2 0 2-2v-5',
chart:'M4 20v-9M9.3 20V3M14.7 20V8M20 20v-5',
back:'M21 12H3m8-8-8 8 8 8',dots:'M2.2 12a9.8 9.8 0 1 0 19.6 0 9.8 9.8 0 1 0-19.6 0 M7.5 12h.2M12 12h.2M16.5 12h.2',
studio:'M3 9h6M6 6v6M4 21l4-7Q13 3 21 3q0 6-5 10l-2 .2-1 2.5Q11 18 6 18 M5 20l9-10',
smile:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M8.5 9.5h.3m6.4 0h.3M7 14q5 7 10 0',
calendar:'M3 6q0-2 2-2h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2Z M3 9h18 M7 2v4m10-4v4M7 13h.1m4.9 0h.1m4.9 0h.1M7 17h.1m4.9 0h.1',
poll:'M3 5h.2M7 5h10M3 12h.2M7 12h14M3 19h.2M7 19h6',pin:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
hide:'M3 3l18 18M10 5Q17 4 22 12l-3 4M5 7l-3 5q6 10 14 6',
chain:'M10 7l3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3m1 6 8-8',feed:'M3 4h18v6H3zM3 14h18v6H3z'});
const mark=`<svg class="fox" viewBox="7 7 50 51" aria-hidden="true"><path fill="currentColor" d="M9 10l15 10a24 24 0 0 1 16 0L55 10l-2 23c-3 15-13 18-21 23C24 51 14 48 11 33z"/><path fill="#000" d="M15 17l3 13 6-7zm34 0-3 13-6-7zM20 33q7-1 9 5-6 2-9-5zm24 0q-7-1-9 5 6 2 9-5zM28 45q4-3 8 0l-4 4z"/></svg>`;
const brandWord=`<button class="brandWord" data-a="home" aria-label="FOXIE · Лента">${mark}<span>FOXIE</span></button>`;
Object.assign(paths,{bag:'M2 3h3l3 13h11l3-9H6M9 19a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 1 0 9 19m9 0a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 1 0 18 19',layers:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',minus:'M5 12h14'});
function navigation([r,l,k],active,mobile=false){
 return `<button data-a="${r}" title="${l}" aria-label="${l}" class="navItem ${active===r?'active':''}" ${active===r?'aria-current="page"':''}><span class="navIcon">${ic(k,26)}</span><span class="label">${mobile&&r==='club'?'Клуб':l}</span></button>`
}
const styles = `
*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}
:host{--fg:#e7e9ea;--muted:#71767b;--stroke:#2f3336;--line:1px solid var(--stroke);--blue:#1d9bf0;--hover:#181818;--r:16px;--pad:16px;color-scheme:dark;scroll-padding-top:62px;background:#000;color:var(--fg);font:15px/20px Arial,"Helvetica Neue",sans-serif}
.frame,h1,h2,h3,p{margin:0}
.frame{display:grid;grid-template-columns:275px 600px 380px;max-width:1265px;margin:0 auto;padding:0 5px;align-items:start;min-height:100vh}
button,a,input,textarea,select{font:inherit;color:inherit;background:none;border:0;text-align:inherit;padding:0}
button,a{cursor:pointer;touch-action:manipulation;transition:background .16s,color .16s,opacity .18s;text-decoration:none}
button:disabled{opacity:.5;cursor:default}
button:active{opacity:.74}
button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:1px}
svg{display:block;flex:none}
img{display:block;width:100%;height:100%;object-fit:cover;filter:grayscale(1)}
.frame.color img{filter:none}
h1,h2{font-size:20px;line-height:24px;font-weight:800;letter-spacing:-.3px}
small,.small{font-size:13px;line-height:17px;color:var(--muted)}
.grow{flex:1}
.flex,.spread,.center,.headline,.btn,.navItem,.navIcon,.icon,.row,.search,.tab,.tabs,.avatar,.name,.identity,.account,.who,.trend,.actions,.react,.react span,.byline,.tools,.answer,.proftools,.link,.check,.pill,.item{display:flex;align-items:center}
.flex,.row,.spread,.check,.item{gap:12px}
.center,.btn,.navIcon,.icon,.avatar,.identity,.tab,.react span{justify-content:center}
.avatar{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:#202327}
.avatar img{object-position:center 25%}
.avatar.brand{background:#16181c}
.icon{width:36px;height:36px;border-radius:999px;flex-shrink:0;gap:2px}
.icon.outline{border:1px solid #536471}
.icon svg{width:20px;height:20px}
.icon.on svg{fill:currentColor}
.icon.on{color:#f91880}
header{height:100dvh;position:sticky;top:0;z-index:5;overflow:auto;scrollbar-width:none}
.left{padding:2px 12px 10px 8px;display:flex;flex-direction:column;min-height:100%;align-items:start}
.left nav{margin:3px 0 0;width:100%}
.navItem{padding:12px;gap:20px;border-radius:999px;font-size:20px;line-height:24px;min-height:50px;margin:clamp(0px,calc((100vh - 825px) / 35),5px) 0}
.navIcon{width:26px;height:26px;position:relative}
.navIcon i{display:block;position:absolute;top:-5px;right:-5px;border:1px solid #000;background:var(--blue);color:#fff;border-radius:20px;min-width:17px;font-style:normal;text-align:center;font-size:11px;line-height:15px;padding:0 3px}
.navItem.active{font-weight:700}
.navItem.active svg{stroke-width:2.5}
.navItem[data-a="home"].active svg,.navItem[data-a="favorites"].active svg,.navItem[data-a="profile"].active svg{fill:currentColor}
.account{gap:12px;width:100%;padding:12px;border-radius:999px;margin-top:auto}
.account b,.account .muted{display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.account b{font-size:15px}
@media(hover:hover){
.navItem:hover,.account:hover,.identity:hover,.icon:hover,.tab:hover{background:#e7e9ea1a}
}
@media(max-height:820px){
.navItem{min-height:46px;padding-block:10px}
.account{padding-block:8px}
}
@media(max-height:725px){
.navItem{min-height:41px;padding-block:7px}
.left{padding-bottom:2px}
}
@media(max-width:1275px){
.frame{grid-template-columns:88px 600px 380px;max-width:1080px}
.left{align-items:center;padding-left:0}
.navItem .label,.new span,.account .grow,.account>svg{display:none}
.left nav{display:grid;justify-items:center}
}
@media(max-width:1090px){
.frame{grid-template-columns:80px 600px minmax(0,1fr)}
}
@media(max-width:1000px){
.frame{grid-template-columns:82px minmax(0,600px);max-width:692px}
}
@media(max-width:700px){
.frame{grid-template-columns:62px minmax(0,1fr);padding:0}
.left{padding:0 4px 8px}
.navItem{padding-inline:10px}
}
@media(max-width:600px){
header,.topOptions,#compose{display:none}
.frame{display:block}
#dock{display:flex;position:fixed;bottom:0;left:0;right:0;z-index:6;border-top:var(--line);background:#000;justify-content:space-around;align-items:center;padding-bottom:env(safe-area-inset-bottom)}
#dock .navItem{margin:0;height:54px;width:20%;justify-content:center}
#dock .float{position:absolute;right:18px;bottom:calc(72px + env(safe-area-inset-bottom));width:56px;height:56px;box-shadow:0 2px 9px #0006;background:var(--blue);color:white}
#dock .float svg{width:26px;height:26px}
.navIcon svg{width:24px;height:24px}
.headline{gap:10px}
}
.headline h1{font-size:19px}
.headline .link{font-size:14px}
@media(prefers-reduced-motion:reduce){
*{animation:none!important;transition:none!important}
}
.frame.still *{animation:none!important;transition:none!important}
:host{font:15px/1.45 NoirInter,Arial,sans-serif;--fg:#f2f3f5;--muted:#969ba4;--blue:#41a8ff;--stroke:#26282d;--line:1px solid var(--stroke);--surface:#101113;--space:22px;background:#050506;scrollbar-color:#313235 transparent}
.frame,.frame.wideMode{display:grid;width:100%;max-width:1290px;grid-template-columns:244px minmax(0,1fr) 346px;padding-inline:16px;align-items:start;background:#050506}
.frame.wideMode{grid-template-columns:244px minmax(0,1fr)}
.frame.wideMode #rail,#mobileHead,#dock,.minor,.mobileOffer{display:none}
h1,h2,h3,.btn,.navItem{letter-spacing:-.025em}
small,.small{line-height:1.45}
.headline{padding:10px 18px 10px 13px;gap:14px;min-height:63px}
.headline,.sticky,.catalogTop,.utils,#mobileHead{background:#050506ed;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
header{height:100dvh;display:block}
.left{padding:0 22px 12px 0;align-items:stretch}
.brandWord{display:flex;align-items:center;gap:9px;color:white;height:72px;padding-left:11px;flex-shrink:0}
.brandWord .fox{width:33px;height:34px}
.brandWord span{font-size:29px;font-weight:900;letter-spacing:-1.6px;transform:skewX(-11deg) scaleX(1.09);margin-left:5px}
.left nav{display:grid;justify-items:stretch;gap:3px;margin-top:16px}
.navItem{gap:15px;padding:12px 14px;min-height:48px;margin:0;font-size:17px;font-weight:400;color:#d5d7db;border-radius:13px;width:100%}
.navItem .label{display:block}
.navItem .navIcon{width:24px;height:24px}
.navItem.active{background:#1b1c20;color:#fff}
.navItem.active svg{stroke-width:2}
.left .navItem[data-a="club"]{font-weight:bold;color:white}
.navItem[data-a="club"] svg{color:#74bfff}
.left hr{border:0;border-bottom:var(--line);margin:14px 12px}
.account{padding:10px;width:100%;gap:11px;justify-content:start;height:auto;border-radius:16px}
.account .grow,.account>svg{display:block}
.account small{display:block;margin-top:2px}
.account>svg{color:var(--muted)}
#rail{position:sticky;top:0;max-height:100dvh;overflow-y:auto;scrollbar-width:none;padding-left:23px}
.right{gap:18px;padding-bottom:24px}
.utils{display:flex;align-items:center;gap:9px;height:70px;position:sticky;top:0;z-index:5}
.utils .search{margin:0;flex:1;background:#141519;border-color:#282a30;height:40px;gap:9px;padding-inline:14px;font-size:14px}
.utils .icon{width:34px;height:38px}
.utils .icon svg,#mobileHead .icon svg{width:22px;height:22px}
.alerts,.cartBtn{position:relative}
.alerts em,.cartBtn i{position:absolute;background:var(--blue);border:2px solid #050506;top:4px;right:5px;width:10px;height:10px;border-radius:50%}
@media(hover:hover){
.navItem:hover,.bundleLine:hover{background:#1c1e23}
}
@media(max-height:720px){
.left .navItem{min-height:42px;padding-block:8px}
.left hr{margin-block:8px}
.left nav{margin-top:2px}
.brandWord{height:62px}
}
@media(max-width:1190px){
.frame{grid-template-columns:207px minmax(0,1fr) 313px;padding-inline:12px}
.frame.wideMode{grid-template-columns:207px minmax(0,1fr)}
.left{padding-right:12px}
.navItem{font-size:16px;gap:12px}
#rail{padding-left:15px}
}
@media(max-width:1060px){
.frame,.frame.wideMode{grid-template-columns:80px minmax(0,1fr) 312px;max-width:1030px}
.frame.wideMode{grid-template-columns:80px minmax(0,1fr)}
.left .brandWord span,.left .navItem .label,.account .grow,.account>svg{display:none}
.left,.left nav{align-items:center;justify-items:center}
.left .navItem,.account{width:49px;justify-content:center;height:49px;padding:0}
.left .brandWord{padding:0}
.left hr{width:34px;margin:6px 0}
}
@media(max-width:915px){
.frame{grid-template-columns:80px minmax(0,1fr);max-width:760px}
#rail{display:none}
.minor{display:flex;margin-top:10px;flex-direction:column;gap:3px}
.wideMode .minor{display:none}
.minor .icon{height:42px;width:42px}
}
@media(max-width:760px){
:host{--space:16px;scroll-padding-top:112px}
.frame,.frame.wideMode{display:block;padding:0}
header,.minor,.wideMode .minor,.catalogTop>.utils{display:none}
#mobileHead{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:8;height:57px;padding:0 16px;border-bottom:var(--line)}
#mobileHead .brandWord{height:55px;padding:0;gap:5px}
#mobileHead .brandWord span{font-size:22px}
#mobileHead .brandWord svg{width:27px}
#mobileHead .flex{gap:5px}
#mobileHead .avatar{width:31px;height:31px;margin-left:5px}
#mobileHead .icon{width:35px}
#dock{display:flex;position:fixed;bottom:0;left:0;right:0;z-index:8;background:#080809f5;backdrop-filter:blur(20px);border-top:var(--line);padding:5px 4px calc(5px + env(safe-area-inset-bottom))}
#dock .navItem{height:52px;color:#9398a1;display:flex;justify-content:center;flex-direction:column;gap:4px;width:20%;font-size:11px;letter-spacing:0;padding:0;border-radius:0;line-height:14px}
#dock .navItem.active{background:none;color:#fff}
#dock .navItem .label{display:block}
#dock .navItem[data-a="club"]{color:#67b8ff}
#dock .navItem[data-a="club"].active{color:#fff}
#dock .navIcon svg{width:23px;height:23px}
.headline{min-height:53px;padding-block:6px}
}
@media(max-width:380px){
:host{--space:12px}
#mobileHead{padding-inline:12px}
#mobileHead .flex{gap:2px}
}
:host{--fg:#e7e9ea;--stroke:#2f3336;--line:1px solid var(--stroke);--surface:#000;--blue:#1d9bf0;--muted:#878d93;--hover:#181818;background:#000;color:var(--fg)}
.frame,.frame.wideMode,main.page,header,.left,.right,.box,.charList .who,.receipt,.plan,.bundleLine,.storylink,.coverLink{background:#000}
.headline,.sticky,.catalogTop,.utils,#mobileHead,#dock{background:rgba(0,0,0,.84);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px)}
#dock{background:rgba(0,0,0,.94)}
.left nav{justify-items:start;gap:2px;margin-top:3px}
.left hr{display:none}
.left .navItem,.account{border-radius:999px}
.left .navItem,.left .navItem[data-a="club"],.navItem[data-a="club"] svg{font-weight:400;color:var(--fg)}
.left .navItem.active,.left .navItem.active[data-a="club"]{font-weight:700;background:transparent;color:#fff}
.navItem .navIcon,#dock .navIcon svg{width:26px;height:26px}
.navItem.active svg{stroke-width:2.5}
#dock .navItem,#dock .navItem[data-a="club"]{color:#c3c7ca;gap:3px}
#dock .navItem.active,#dock .navItem[data-a="club"].active{color:#fff;font-weight:700}
.navItem.active[data-a="club"] svg{fill:currentColor}
.left .navItem{letter-spacing:0;font-family:Arial,"Helvetica Neue",sans-serif}
@media(min-width:1061px){
.left .navItem{font-size:20px;gap:20px;width:fit-content;padding:12px;min-height:50px}
.left .brandWord{height:64px}
}
@media(max-width:1060px){
.left nav{justify-items:center}
}
@media(max-height:740px) and (min-width:1061px){
.left .navItem{min-height:43px;padding-block:8px}
}
@media(hover:hover){
.left .navItem:hover,.account:hover{background:#181818}
}
@media(max-width:760px){
.frame{--dw:min(91vw,440px);--dh:clamp(58px,17.4vw,72px);--fab:clamp(48px,13.4vw,58px);--edge:calc((100vw - var(--dw))/2);--base:calc(10px + env(safe-area-inset-bottom));--motion:360ms cubic-bezier(.22,.82,.22,1)}
.frame #dock,.frame.wideMode #dock{display:block;position:fixed;inset:auto auto var(--base) var(--edge);width:var(--dw);height:var(--dh);padding:0;border:0;border-radius:100px;background:linear-gradient(115deg,#16191ec9,#292e3866 52%,#111217ad);backdrop-filter:blur(24px) saturate(145%);-webkit-backdrop-filter:blur(24px) saturate(145%);box-shadow:inset 0 0 0 1px #ffffff25,inset 0 1px #ffffff12,0 5px 22px #0006;overflow:hidden;transition:width var(--motion),height var(--motion);z-index:10}
#dock .navItem .label{display:none}
.frame #dock .navItem{position:absolute;top:5px;left:calc(5px + var(--n)*(var(--dw) - 10px)/5);height:calc(100% - 10px);width:calc((var(--dw) - 10px)/5);min-height:0;border-radius:100px;color:#fafafa;transition:opacity .19s ease .1s,left var(--motion),width var(--motion),background .25s;outline-offset:-3px}
#dock .navItem:nth-child(1){--n:0}
#dock .navItem:nth-child(2){--n:1}
#dock .navItem:nth-child(3){--n:2}
#dock .navItem:nth-child(4){--n:3}
#dock .navItem:nth-child(5){--n:4}
.frame #dock .navItem[data-a="club"]{color:white}
.frame #dock .navItem.active{background:#ffffff17;box-shadow:inset 0 1px 2px #ffffff12,0 2px 10px #0003;z-index:1}
#dock .navItem.active .navIcon:after{content:'';position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:50%;background:#1d9bf0}
#dock .navIcon,#dock .navIcon svg{width:24px;height:24px}
.frame.fold #dock{width:var(--fab);height:var(--fab)}
.frame.fold #dock .navItem{opacity:0;pointer-events:none;transition-delay:0s}
.frame.fold #dock .navItem.active{opacity:1;pointer-events:auto;left:0;top:0;width:var(--fab);height:var(--fab);background:#ffffff0b}
.frame.fold #createMobile{bottom:var(--base)}
}
@media(prefers-reduced-motion:reduce){
#dock,#dock .navItem,#createMobile{transition:none!important}
}
:host{--foil:#f4d396;--metal:#bb965e;--wine:#4b211c}
:host .left .navItem[data-a="club"] .navIcon svg,:host #dock .navItem[data-a="club"] svg,:host .clubHero h2 svg,:host .art .pill svg{color:var(--foil)}
:host .left .navItem[data-a="club"]:hover{background:#f4d39614}
:host,.frame,.frame.wideMode{background:transparent;pointer-events:none}
:host{display:block;position:fixed;inset:0;z-index:90;text-align:left}
header,#mobileHead,#rail,#dock{pointer-events:auto}
.minor{display:flex;gap:6px;margin-top:12px}
.right{display:grid}
.box{border-radius:16px;border:var(--line);padding:16px;display:grid;gap:14px}
.box button{text-align:left;display:flex;gap:10px;align-items:center}
.box button:hover{color:var(--foil)}
.utils button:first-child{flex:1;background:#151515;justify-content:start;padding:0 12px;border-radius:22px;gap:8px;color:#969ba4}
[hidden]{display:none!important}
@media(min-width:916px){.frame:not(.wideMode) .minor{display:none}}
@media(max-width:760px){.minor{display:none}.frame.editing #dock{display:none}}
`;
const root=document.documentElement;
const host=document.createElement('div');
host.id='noir-shell';
const shadow=host.attachShadow({mode:'open'});
const $=selector=>shadow.querySelector(selector);
const menu=[
 ['home','Лента','home'],['gallery','Галерея','gallery'],['characters','Героини','people'],
 ['club','Foxy Club','crown'],['shop','Магазин','cart'],['profile-library','Библиотека','library'],
 ['profile-favorites','Избранное','save'],['games','Игры','feed'],['studio','FOXIE Studio','studio'],['menu','Ещё','dots']
];
const utilities=`<button class="icon" data-a="search" aria-label="Поиск">${ic('search')}</button>
 <button class="icon" data-a="notifications" aria-label="Уведомления">${ic('bell')}</button>
 <button class="icon cartBtn" data-a="cart" aria-label="Корзина">${ic('bag')}<i hidden></i></button>`;
const avatar=`<span class="avatar">${ic('user')}</span>`;
shadow.innerHTML=`<style>${styles}</style><div class="frame">
 <header><div class="left">${brandWord}<nav aria-label="Разделы">${menu.map(item=>navigation(item)).join('')}</nav>
 <div class="minor">${utilities}</div>
 <button class="account" data-a="profile" aria-label="Профиль">${avatar}<span class="grow"><b>Мой профиль</b><small></small></span>${ic('next',16)}</button></div></header>
 <div id="mobileHead">${brandWord}<div class="flex">${utilities}<button data-a="menu" aria-label="Меню профиля">${avatar}</button></div></div>
 <div id="column"></div>
 <aside id="rail"><div class="right"><div class="utils">${utilities}</div>
 <section class="box" id="membership"><h2>Foxy Club</h2><button data-a="club">${ic('crown')}<span>Уровни подписки</span></button></section>
 <section class="box"><h2>Магазин</h2><button data-a="shop">${ic('bag')}Коллекции FOXIE</button><button data-a="profile-library">${ic('library')}Моя библиотека</button></section>
 <section class="box"><button data-a="world">${mark.replace('class="fox"','width="22" height="22"')}Мир Мии</button><button data-a="support">${ic('info')}Поддержка</button></section></div></aside>
 <nav id="dock" aria-label="Быстрый доступ">${[0,1,3,2,4].map(i=>navigation(menu[i],null,true)).join('')}</nav></div>`;
$('.utils button').append('Поиск по FOXIE');
const frame=$('.frame'),dock=$('#dock'),phone=matchMedia('(max-width:760px)');
const column=$('#column');
function measure(){
 if(!root.hasAttribute('data-noir'))return;
 const {x,width}=column.getBoundingClientRect();
 root.style.setProperty('--noir-width',width+'px');
 root.style.setProperty('--noir-x',x+'px');
}
// These controls are owned by the account module, including the second Studio role check.
const entries={games:'#navlinks .miaGame101:not([hidden])',studio:'#navlinks [data-foxie-account-entry="studio"]:not([hidden])'};
function syncEntries(){
 for(const [key,selector] of Object.entries(entries)){
  const source=document.querySelector(selector);
  $('.left [data-a="'+key+'"]').hidden=!source||source.disabled;
 }
 const source=document.querySelector('body>header .fp-head-avatar:not(.f26-unavailable)');
 for(const slot of shadow.querySelectorAll('.avatar')){
  const img=slot.querySelector('img');
  if(source?.complete&&source.naturalWidth){
   if(img?.src!==source.src)slot.replaceChildren(source.cloneNode());
  }else if(img)slot.innerHTML=ic('user');
 }
}
const legacy=document.querySelector('body>header');
if(legacy){
 new MutationObserver(syncEntries).observe(legacy,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','src','class']});
 legacy.addEventListener('load',syncEntries,true);
}
syncEntries();
function account(){
 const api=window.foxieAccount;
 const tier=api?.clubCurrent?.();
 const signed=api?.isSignedIn?.();
 $('.account small').textContent=signed?(['','Basic','Premium','VIP'][tier]||'Личный кабинет'):'Войти';
 $('#membership').hidden=!!signed&&(tier==null||Number(tier)===3);
 $('#membership button span').textContent=tier?'Моя подписка':'Уровни подписки';
 const count=Number(document.getElementById('cartCount')?.textContent)||0;
 for(const badge of shadow.querySelectorAll('.cartBtn i')){
  badge.hidden=!count;badge.textContent=count>99?'99+':String(count);
 }
}
function refresh(){
 const key=route();
 if(!/^(feed$|post-|gallery$|art-|video-|collection-|characters(?:-|$)|hero-|club(?:-|$)|shop$|cart$|product-|fox-order|profile(?:-|$)|search$|info-)/.test(key)){
  root.removeAttribute('data-noir');return;
 }
 const active=/^(post-|feed)/.test(key)?'home':/^(gallery|art-|video-|collection-)/.test(key)?'gallery':
  /^(shop|cart|product-|fox-order)/.test(key)?'shop':/^(characters|hero-)/.test(key)?'characters':
  key.startsWith('club')?'club':key;
 const wide=['gallery','characters','club','shop','profile-library'].includes(active);
 frame.classList.toggle('wideMode',wide);
 for(const el of shadow.querySelectorAll('.navItem,.account')){
  const selected=el.dataset.a===active;
  el.classList.toggle('active',selected);
  if(selected)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
 }
 account();expand();
 root.dataset.noir=wide?'wide':'standard';measure();
}
shadow.addEventListener('click',event=>{
 const button=event.target.closest('button[data-a]');
 if(!button)return;
 const key=button.dataset.a;
 if(Object.prototype.hasOwnProperty.call(entries,key))return document.querySelector(entries[key])?.click();
 if(key==='menu'){
  const trigger=document.querySelector(matchMedia('(max-width:940px)').matches?'.fm2-dock button':'#navlinks .f26-more');
  if(trigger){
   trigger.click();
   document.querySelector('#fm2-menu[open],#f26-menu[open]')?.addEventListener('close',()=>button.focus({preventScroll:true}),{once:true});
   return;
  }
  return go('profile');
 }
 if(key==='notifications')return notifications();
 go(key==='home'?'feed':key);
});
let prev=0,dist=0;
function fold(on){
 frame.classList.toggle('fold',on);
 dock.querySelectorAll('button').forEach(el=>el.inert=on&&!el.classList.contains('active'));
}
function expand(){prev=Math.max(scrollY,0);dist=0;fold(false)}
function scrollDock(){
 const y=Math.max(0,scrollY),dy=y-prev;prev=y;
 if(!phone.matches||!root.hasAttribute('data-noir')||document.querySelector('dialog[open]'))return;
 if(y<35){expand();return}
 if(!dy)return;
 dist=Math.sign(dist)===Math.sign(dy)?dist+dy:dy;
 if(dist>26&&y>65&&dock.querySelector('.active')){fold(true);dist=0}
 else if(dist< -12)expand()
}
dock.addEventListener('click',e=>{if(frame.classList.contains('fold')){e.stopPropagation();expand()}},true);
addEventListener('scroll',scrollDock,{passive:true});
addEventListener('hashchange',expand);
phone.addEventListener('change',expand);
document.addEventListener('keydown',e=>{if(e.key==='Tab')expand()});
function editing(){frame.classList.toggle('editing',!!document.querySelector('input:focus,textarea:focus,[contenteditable=true]:focus'))}
document.addEventListener('focusin',editing);
document.addEventListener('focusout',editing);
for(const event of ['foxie:feed-account-change','foxie:club-status-confirmed','foxie:club-session-cleared'])addEventListener(event,account);
const badge=document.getElementById('cartCount');
if(badge)new MutationObserver(account).observe(badge,{childList:true,characterData:true,subtree:true});
document.body.append(host);
new ResizeObserver(measure).observe(column);
addEventListener('resize',measure);
addEventListener('hashchange',refresh);
addEventListener('pageshow',refresh);
refresh();
})();
