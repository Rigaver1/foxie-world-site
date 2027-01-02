(() => {
'use strict';
// On a failed stylesheet request or unsupported browser, retain the native shell.
if(getComputedStyle(document.documentElement).getPropertyValue('--noir-shell-ready').trim()!=='21' ||
   !window.ResizeObserver || !Element.prototype.attachShadow || typeof route!=='function')return;
const paths={search:'M20.5 20.5 16 16 M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 1 1 0 15',bell:'M18.5 10c0-4-2.6-7-6.5-7S5.5 6 5.5 10C5.5 16 3 16 3 17.5h18C21 16 18.5 16 18.5 10 M10 20.5q2 2 4 0',cart:'M5 7h14l1.5 13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1Z M9 9V6a3 3 0 0 1 6 0v3',crown:'M4.6 17 2 6.5l5.8 4.1L12 4l4.2 6.6L22 6.5 19.4 17Z M6 20h12',gallery:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3 M3 17l5.5-5.5 4 4 3.5-3.5 5 5 M15.5 7.4a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 1 0 0-2.8',next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',heart:'M12 21C9 18.5 2 14 2 8.5a5.4 5.4 0 0 1 10-2.8 5.4 5.4 0 0 1 10 2.8C22 14 15 18.5 12 21Z',save:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-4.5Z',lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2 M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',home:'M3 10 12 2l9 8v10q0 1-1 1h-5v-7H9v7H4q-1 0-1-1Z',feed:'M3 4h18v6H3z M3 14h18v6H3Z',book:'M12 6q-5-3-10-2v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',more:'M4 12h.2M12 12h.2M20 12h.2',user:'M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M4 21q0-6 8-6t8 6',people:'M9 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8 M2 21q0-6 7-6t7 6 M16 4q6 3 0 7 M18 15q4 1 4 6',settings:'M3 6h7m4 0h7M3 18h10m4 0h4M3 12h2m4 0h12 M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M5 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',x:'M5 5l14 14M19 5 5 19',check:'m4 12 5 5 11-11',chat:'M21 11.6a9 9 0 0 1-13 8L3 21l1.5-4.7A9 9 0 1 1 21 11.6Z',library:'M4 3v18M9 3v18M14 4l6 16',studio:'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',two:'M3 4h7v16H3zM14 4h7v16h-7z',three:'M2 4h4v16H2zM10 4h4v16h-4zM18 4h4v16h-4z',plus:'M4 12h16M12 4v16',info:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M12 11v5M12 7v.3',trash:'M3 6h18M10 3h4M6 6l1 15h10l1-15 M10 10v7m4-7v7'};
const ic=(k,n=21)=>k?`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='more'?3.5:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`:'';
Object.assign(paths,{
games:'M8 6h8q4 0 5 6l1 5q0 5-5 1l-2-2H9l-2 2q-5 4-5-1l1-5q1-6 5-6Z M6 11h4M8 9v4M15 12h.2M18 10h.2',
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
const b=(label,action,cl='btn',icon='')=>`<button class="${cl}" data-a="${action}">${ic(icon,19)}${label}</button>`,ib=(icon,label,action,cl='',add='')=>`<button class="icon ${cl}" aria-label="${label}" title="${label}" data-a="${action}">${ic(icon,22)}${add}</button>`;
function makePassArt(){
 const petals=(count,rx,ry,angle=0)=>Array.from({length:count},(_,n)=>`<ellipse cx="70" cy="104" rx="${rx}" ry="${ry}" transform="rotate(${angle+n*180/count} 70 104)"/>`).join('');
 return `<svg class="passArt" viewBox="0 0 140 210" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <rect x="1" y="1" width="138" height="208" rx="8" fill="#100f10" stroke="#dac18e" stroke-width="2"/>
 <rect x="4" y="4" width="132" height="202" rx="5" fill="#121213" stroke="#766343" stroke-width=".65"/>
 <g stroke="#ecdfc8" fill="none" stroke-width="1.15"><path d="M9 29V9H29 M111 9H131V29 M9 181V201H29 M111 201H131V181"/></g>
 <path d="M70 8L134 104 70 200 6 104Z" fill="none" stroke="#b0905e" stroke-width="1.1"/>
 <g fill="none" stroke="#d7bb83" stroke-width=".52" opacity=".8">${petals(18,43,69)}${petals(18,38,61,5)}</g>
 <g fill="none" stroke="#b59968" stroke-width=".7"><path d="M70 13C84 43 118 36 118 69S100 143 70 194C40 143 22 107 22 69S56 43 70 13Z"/><path d="M70 195C84 165 118 172 118 139S100 65 70 14C40 65 22 101 22 139S56 165 70 195Z"/>
 <circle cx="70" cy="104" r="44"/><circle cx="70" cy="104" r="41"/><circle cx="70" cy="104" r="38" fill="#0f0f10"/></g>
 <path fill="#d94b2c" stroke="#f59164" stroke-width=".7" d="M70 15l4.8 9L70 32l-4.8-8zM70 176l4.8 8L70 193l-4.8-9z"/>
 <circle cx="70" cy="104" r="31.5" fill="#98261d"/><circle cx="70" cy="104" r="30" fill="#a62a21" stroke="#d64c32" stroke-width=".65"/>
 <g fill="#fff1d2">
 <path d="M37 75L65 89 56 94 68 115 50 99 45 89 46 106 54 115 43 108Q37 93 37 75Z"/>
 <path d="M103 75L75 89 84 94 72 115 90 99 95 89 94 106 86 115 97 108Q103 93 103 75Z"/>
 <path d="M61 94L70 88 79 94 74 94 70 109 66 94Z M46 112L63 119 70 130 77 119 94 112 70 135Z"/>
 </g></svg>`
}
const passArt=makePassArt();
function cardArt(level=1){
 return `<span class="cardFoil" data-level="${level}">${passArt}</span>`
}
// Unmodified Noir 2.1 cascade apart from host, frame and font names.
const styles = String.raw`*{box-sizing:border-box;min-width:0;-webkit-tap-highlight-color:transparent}:host{--fg:#e7e9ea;--muted:#71767b;--stroke:#2f3336;--line:1px solid var(--stroke);--blue:#1d9bf0;--hover:#181818;--r:16px;--pad:16px;color-scheme:dark;scroll-padding-top:62px;background:#000;color:var(--fg);font:15px/20px Arial,"Helvetica Neue",sans-serif}.frame,h1,h2,h3,p{margin:0}.frame{display:grid;grid-template-columns:275px 600px 380px;max-width:1265px;margin:0 auto;padding:0 5px;align-items:start;min-height:100vh}main{min-height:100vh;padding-bottom:80px;border-inline:var(--line)}button,a,input,textarea,select{font:inherit;color:inherit;background:none;border:0;text-align:inherit;padding:0}button,a{cursor:pointer;touch-action:manipulation;transition:background .16s,color .16s,opacity .18s;text-decoration:none}button:disabled{opacity:.5;cursor:default}button:active{opacity:.74}button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:1px}textarea,input,select{padding:12px;border:1px solid #536471;border-radius:6px;max-width:100%;width:100%;outline:0}textarea:focus,input:focus,select:focus{border-color:var(--blue)}textarea{resize:vertical;min-height:100px}option{background:#000}input[type=checkbox]{width:21px;height:21px;accent-color:var(--blue)}svg{display:block;flex:none}img{display:block;width:100%;height:100%;object-fit:cover;filter:grayscale(1)}.frame.color img{filter:none}h1,h2{font-size:20px;line-height:24px;font-weight:800;letter-spacing:-.3px}h3{font-size:17px;line-height:22px}p,.prose,h1,h2,h3,b,.btn{overflow-wrap:anywhere}small,.small{font-size:13px;line-height:17px;color:var(--muted)}.muted{color:var(--muted)}.link,.show{color:var(--blue)}.bold{font-weight:bold}.grow{flex:1}.full{width:100%}.flex,.spread,.center,.headline,.btn,.navItem,.navIcon,.icon,.row,.search,.tab,.tabs,.avatar,.name,.identity,.account,.who,.trend,.actions,.react,.react span,.byline,.tools,.answer,.proftools,.link,.check,.pill,.item{display:flex;align-items:center}.flex,.row,.spread,.check,.item{gap:12px}.row{flex-wrap:wrap}.spread,.actions{justify-content:space-between}.center,.btn,.navIcon,.icon,.avatar,.identity,.tab,.react span{justify-content:center}.stack{display:grid;gap:16px;align-content:start}.tight{gap:6px}.link{gap:4px}.avatar{width:40px;height:40px;border-radius:50%;overflow:hidden;flex:none;background:#202327}.avatar img{object-position:center 25%}.avatar.brand{background:#16181c}.brand .fox{width:68%}.btn{border-radius:9999px;border:1px solid #536471;font-weight:700;min-height:36px;padding:0 16px;gap:7px;line-height:19px;white-space:nowrap;flex-shrink:0}.btn.sm{font-size:14px;min-height:32px}.btn.white{background:#eff3f4;color:#0f1419;border:0}.btn.blue{background:var(--blue);color:#fff;border:0}.icon{width:36px;height:36px;border-radius:999px;flex-shrink:0;gap:2px}.icon.outline{border:1px solid #536471}.icon svg{width:20px;height:20px}.icon.on svg{fill:currentColor}.icon.on{color:#f91880}.identity{width:50px;height:50px;border-radius:50%}.identity .fox{width:34px}
header{height:100dvh;position:sticky;top:0;z-index:5;overflow:auto;scrollbar-width:none}.left{padding:2px 12px 10px 8px;display:flex;flex-direction:column;min-height:100%;align-items:start}.left nav{margin:3px 0 0;width:100%}.navItem{padding:12px;gap:20px;border-radius:999px;font-size:20px;line-height:24px;min-height:50px;margin:clamp(0px,calc((100vh - 825px) / 35),5px) 0}.navIcon{width:26px;height:26px;position:relative}.navIcon i{display:block;position:absolute;top:-5px;right:-5px;border:1px solid #000;background:var(--blue);color:#fff;border-radius:20px;min-width:17px;font-style:normal;text-align:center;font-size:11px;line-height:15px;padding:0 3px}.navItem.active{font-weight:700}.navItem.active svg{stroke-width:2.5}.navItem[data-a="home"].active svg,.navItem[data-a="favorites"].active svg,.navItem[data-a="profile"].active svg{fill:currentColor}.new{width:92%;height:52px;font-size:17px;margin:12px 0 22px}.new svg{display:none}.account{gap:12px;width:100%;padding:12px;border-radius:999px;margin-top:auto}.account b,.account .muted{display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}.account b{font-size:15px}.mobilebar,#dock{display:none}
footer{padding-left:30px;position:sticky;top:0;max-height:100dvh;overflow-y:auto;scrollbar-width:none}.right{display:grid;gap:16px;padding-bottom:42px}.searchwrap{background:black;position:sticky;top:0;padding:5px 0 3px;z-index:4}.search{height:44px;background:#000;border:var(--line);border-radius:999px;gap:8px;color:var(--muted);padding:0 15px}.search:focus-within{border-color:var(--blue);color:var(--blue);box-shadow:0 0 0 1px var(--blue)}.search input{padding:0;border:0;color:var(--fg);height:100%}input::placeholder,textarea::placeholder{color:var(--muted);opacity:1}.box{border:var(--line);border-radius:16px;overflow:hidden}.box h2{padding:12px 16px}.box.upgrade{padding:12px 16px;display:grid;justify-items:start;gap:10px}.upgrade h2{padding:0}.upgrade p{font-size:15px}.who,.trend{padding:12px 16px;gap:8px;width:100%}.name{font-weight:700;gap:3px}.handle{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.who .handle{display:block}.who .name{width:fit-content}.show{width:100%;padding:16px}.trend{gap:15px}.trend img{width:62px;height:62px;border-radius:9px;object-position:50% 20%}.trend b,.trend small{display:block}.trend b{margin:3px 0}.fine{display:flex;flex-wrap:wrap;column-gap:13px;row-gap:3px;padding:0 16px;font-size:13px;line-height:16px;color:var(--muted)}
.sticky,.headline{position:sticky;top:0;z-index:4;background:rgba(0,0,0,.8);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}.headline{min-height:53px;padding:6px 12px 6px 8px;gap:20px}.headline small{display:block}.headline .link{margin-left:auto}.tabs{border-bottom:var(--line);overflow:auto;scrollbar-width:none}.tab{height:53px;padding:0 16px;font-weight:700;flex:1;color:var(--muted);white-space:nowrap;min-width:max-content;position:relative}.tab span{display:grid;align-items:center;position:relative;height:100%}.tab.sel{color:var(--fg)}.tab.sel span:after,.tab.sel:not(:has(span)):after{content:'';position:absolute;height:4px;bottom:0;background:var(--blue);border-radius:99px;left:0;right:0}.sticky{display:flex;align-items:center;border-bottom:var(--line)}.sticky .tabs{flex:1;border:0}.topOptions{margin:0 8px}.composer,.tweet{padding:12px 16px 0;display:flex;align-items:flex-start;gap:8px;border-bottom:var(--line)}.composer{padding-bottom:8px}.composer .textpost,.answer textarea{padding:7px 0;display:block;font:20px/25px Arial,sans-serif;resize:none;min-height:47px;max-height:240px;border:none}.tools{margin-left:-8px;color:var(--blue);padding-top:4px;gap:0}.tools .icon{width:35px;height:35px}.tools .submit{margin-left:auto}.composer:focus-within .tools{border-top:var(--line);padding-top:10px}.attachment{position:relative}.attachment img{max-height:280px;object-position:50% 25%;border-radius:16px}.attachment button{position:absolute;top:6px;left:6px;background:#000b}
.tweet{cursor:pointer;transition:background .18s}.author{border-radius:50%;flex:none}.byline{gap:4px;height:20px;white-space:nowrap}.byline .name{flex-shrink:0}.byline .icon{margin-left:auto;margin-right:-8px;color:var(--muted)}.byline .icon svg{width:17px}.byline .when{flex-shrink:0}.copy{white-space:pre-line;overflow-wrap:anywhere;line-height:20px}.copy .link{display:inline}.media,.duo{width:100%;margin-top:12px;border:var(--line);border-radius:16px;overflow:hidden;display:block;position:relative}.media:not(.wide){max-height:575px}.media img{object-position:center 20%;height:auto;max-height:575px}.media.wide img{max-height:none}.duo{display:grid;grid-template-columns:1fr 1fr;gap:2px;aspect-ratio:1.55}.duo button{overflow:hidden}.duo img{object-position:center 17%}.storylink{display:flex;width:100%;justify-content:space-between;align-items:center;margin-top:8px;color:var(--blue)}.actions{height:44px;margin:0 -8px;color:var(--muted);font-size:13px;line-height:16px}.react{white-space:nowrap}.react span{width:34px;height:34px;border-radius:50%;transition:background .18s;flex:none}.actions .flex{gap:0}.react.heart.done{color:#f91880}.react.repeat.done{color:#00ba7c}.react.save.done{color:var(--blue)}.react.done:not(.repeat) svg{fill:currentColor;animation:beat .25s both}@keyframes beat{50%{transform:scale(1.3)}}.answer{padding:16px;gap:10px;border-bottom:var(--line)}.answer textarea{flex:1}.detailpost{cursor:default}.detailpost .copy{margin:10px 0;font-size:19px;line-height:25px}.prose{white-space:pre-wrap}.reposted{padding:10px 16px 0 64px;font-weight:700;color:var(--muted);font-size:13px}
.coverProfile{aspect-ratio:3;background:#333}.coverProfile img{object-position:center 22%}.prof{padding:12px 16px 16px}.proftools{justify-content:flex-end;gap:10px;align-items:flex-start}.proftools .big{width:24%;height:auto;aspect-ratio:1;margin:-14% auto 12px 0;border:4px solid #000}.prof p{margin:12px 0}.prof .muted{gap:5px}.counts{margin-top:10px;color:var(--muted)}.counts b{color:var(--fg)}.bio{padding:0 16px 14px 68px;color:var(--fg);border-bottom:var(--line)}.page .search{margin:12px 16px;background:#202327;border:1px solid transparent}.page .search:focus-within{background:#000}.people,.girls{display:flex;gap:12px;overflow:auto;scrollbar-width:none;padding:8px 16px}.person{display:grid;justify-items:center;gap:4px;min-width:58px;font-size:13px;color:var(--muted)}.person .avatar{width:52px;height:52px;border:2px solid #000}.person.sel .avatar{box-shadow:0 0 0 2px var(--blue)}.person.sel{color:var(--blue)}.grid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:2px}.tile{display:block;overflow:hidden;position:relative;background:#16181c}.tile img{object-position:50% 20%;transition:opacity .2s}.art{aspect-ratio:.86}.art>button:first-child{display:block}.topright,.topleft,.vip{position:absolute}.topright{top:5px;right:5px;width:28px;height:28px;background:#0009}.topright svg{width:16px}.topleft{bottom:6px;left:6px}.pill,.vip{display:flex;align-items:center;gap:5px;background:#000a;border-radius:999px;font-size:12px;padding:2px 7px}.vip{left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap;font-size:15px;padding:10px 18px}.locked img,.frame.color .locked img{filter:blur(22px);transform:scale(1.2)}.locked .center{position:absolute;inset:0}.girl{width:70px;flex-shrink:0;text-align:center;background:none;font-size:13px}.girl img{height:70px;border-radius:50%}.page #results>.spread,.section>.spread,.page>.stack>#results>h2,.page>h2,.page>.spread,.page>.stack>h2,.page>.stack>p,.page>.stack>div:has(>.btn):not(.headline),.page>.stack>.tile:not(.art){padding:12px 16px}.section{border-top:var(--line);margin-top:12px}.panel,.clubintro,.detail,.pages,.note,.rule,.mt,details{padding:16px}.rule,details{border-bottom:var(--line)}.page>.stack{gap:0}.item{width:100%;padding:14px 16px;border-bottom:var(--line)}.item small,.item b{display:block}.item img{width:51px;height:51px;border-radius:9px;object-position:50% 20%}.empty{display:grid;justify-items:start;gap:14px;padding:40px 10%;font-size:18px;line-height:24px}.note{font-size:13px;color:var(--muted)}.cover,.preview{width:100%;aspect-ratio:.86;border-radius:13px}.cover img,.preview img{object-position:50% 18%}.shop .grid,.grid.single,.studio .grid:not(:has(.art)){grid-template-columns:1fr 1fr;gap:16px;padding:16px}.shop .grid>.stack,.grid.single>.stack{gap:9px}.grid.single>.stack{display:flex;flex-direction:column}.grid.single>.stack>div:last-child{margin-top:auto}.detail{display:grid;gap:18px;grid-template-columns:40% 1fr;align-items:center}.detail>.tile{aspect-ratio:.78;border-radius:15px}.detail h1,.clubintro h2{font-size:28px;line-height:32px}.clubintro{display:grid;gap:14px;justify-items:start;padding-block:28px}.clubintro>svg{color:var(--blue)}.prices{display:grid;grid-template-columns:1fr;gap:12px;padding:0 16px}.price{border:var(--line);border-radius:16px;display:grid;gap:10px;grid-template-columns:1fr auto;align-items:center}.price>svg{display:none}.price .check{grid-column:1/-1;color:#b8bdc1}.price .btn{justify-self:start}.price:nth-child(2){border-color:var(--blue)}details summary{font-weight:bold;cursor:pointer}details p{margin-top:12px}.pages img{height:auto;object-fit:contain;max-height:72vh}.menuGrid{display:grid}.menuGrid .item{border:0;text-align:left;gap:18px;font-size:17px;font-weight:bold}.menuGrid .item svg{width:22px;height:22px}.page>.flex{padding-right:16px}.page>.reader>p,.page>.reader>div:not([class]){padding:12px 16px}.page .reader>.tile{padding:0!important}.page .reader>div:has(details){padding-block:0}.reader>form{padding:16px}.page .reader>.tile img{object-position:center}
dialog{background:#000;color:var(--fg);border:none;max-height:88dvh;width:min(94%,560px);padding:18px 22px 24px;border-radius:16px;overscroll-behavior:contain;scrollbar-width:thin}dialog::backdrop{background:rgba(91,112,131,.42)}dialog[open]{animation:appear .18s ease-out}dialog>.spread:first-child{margin-bottom:20px}dialog.viewer{width:min(96%,950px);max-height:97dvh}dialog.viewer .stack>img{max-height:74dvh;object-fit:contain;height:auto}.viewer::backdrop{background:#000e}dialog.drawer{width:330px;margin-left:max(15px,calc((100vw - 1265px)/2));padding:16px;box-shadow:0 0 15px #ffffff28}dialog.drawer .item{padding:12px}.drawer .stack{gap:6px}.drawer>.spread{margin-bottom:8px}.frame:has(dialog[open]){overflow:hidden}dialog .composer{margin-bottom:12px;padding:0 0 12px}.answer input{margin:0}#toast{position:fixed;bottom:42px;left:50%;transform:translateX(-50%);max-width:90%;width:max-content;background:var(--blue);border-radius:6px;padding:10px 16px;color:white;opacity:0;pointer-events:none;transition:opacity .2s;z-index:8}#toast.open{opacity:1}.enter{animation:appear .17s ease-out}@keyframes appear{from{opacity:.45}to{opacity:1}}
@media(hover:hover){.navItem:hover,.account:hover,.identity:hover,.icon:hover,.tab:hover{background:#e7e9ea1a}.btn:hover{background:#eff3f41a}.btn.white:not(:disabled):hover{background:#d7dbdc}.btn.blue:hover{background:#1a8cd8}.who:hover,.trend:hover,.show:hover,.item:hover,.tweet:hover{background:#ffffff08}.react:hover,.byline .icon:hover{color:var(--blue)}.tools .icon:hover,.react:hover span,.byline .icon:hover{background:#1d9bf01c}.react.heart:hover{color:#f91880}.react.heart:hover span{background:#f918801c}.react.repeat:hover{color:#00ba7c}.react.repeat:hover span{background:#00ba7c1c}.author:hover,.tile:hover>button>img{opacity:.85}.name:hover,.link:hover,.when:hover,.fine button:hover{text-decoration:underline}}
@media(max-height:820px){.navItem{min-height:46px;padding-block:10px}.new{margin:8px 0}.account{padding-block:8px}}@media(max-height:725px){.navItem{min-height:41px;padding-block:7px}.new{height:44px}.left{padding-bottom:2px}}
@media(max-width:1275px){.frame{grid-template-columns:88px 600px 380px;max-width:1080px}.left{align-items:center;padding-left:0}.navItem .label,.new span,.account .grow,.account>svg{display:none}.left nav{display:grid;justify-items:center}.new,.account{width:50px;height:50px;padding:0;justify-content:center}.new svg{display:block}}
@media(max-width:1090px){.frame{grid-template-columns:80px 600px minmax(0,1fr)}footer{padding:0 10px 0 20px}.who{gap:5px}.who .flex{gap:8px}}
@media(max-width:1000px){.frame{grid-template-columns:82px minmax(0,600px);max-width:692px}footer{display:none}}
@media(max-width:700px){.frame{grid-template-columns:62px minmax(0,1fr);padding:0}.left{padding:0 4px 8px}.new,.account{width:46px;height:46px}.navItem{padding-inline:10px}}
@media(max-width:600px){header,.topOptions,#compose{display:none}.frame{display:block}main{border:0;padding-bottom:calc(95px + env(safe-area-inset-bottom))}.sticky{display:block}.mobilebar{display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 16px;height:52px}.mobilebar .avatar{width:32px;height:32px}.mobilebar .fox{width:29px}.sticky .tab{height:49px}.mobilebar .identity{width:38px;height:38px}#dock{display:flex;position:fixed;bottom:0;left:0;right:0;z-index:6;border-top:var(--line);background:#000;justify-content:space-around;align-items:center;padding-bottom:env(safe-area-inset-bottom)}#dock .navItem{margin:0;height:54px;width:20%;justify-content:center}#dock .float{position:absolute;right:18px;bottom:calc(72px + env(safe-area-inset-bottom));width:56px;height:56px;box-shadow:0 2px 9px #0006;background:var(--blue);color:white}#dock .float svg{width:26px;height:26px}.navIcon svg{width:24px;height:24px}#toast{bottom:85px}.headline{gap:10px}.tweet{padding:12px 16px 0;gap:8px}.tweet .copy{line-height:20px}.actions{height:42px;font-size:12px;margin:0 -6px}.actions .react span{width:28px}.react svg{width:17px}.byline{font-size:14px}.media:not(.wide),.media img{max-height:460px}dialog.drawer{margin:0;width:min(85%,330px);height:100dvh;max-height:100dvh;border-radius:0;animation:drawer .22s ease-out}@keyframes drawer{from{transform:translateX(-95%)}to{transform:translateX(0)}}.grid.four{grid-template-columns:repeat(3,minmax(0,1fr))}.shop .grid{grid-template-columns:1fr 1fr}.grid.single{grid-template-columns:1fr}.preview{aspect-ratio:1.45}.detail{grid-template-columns:1fr}.detail>.tile{aspect-ratio:1.5}.proftools .big{width:26%}.btn{font-size:14px;padding:0 14px}.tab{padding:0 11px;font-size:14px}.tools .icon{width:32px}.tools .submit{padding:0 12px}.headline h1{font-size:19px}.headline .link{font-size:14px}.answer textarea{font-size:17px}.clubintro{padding-block:20px}.pill{font-size:11px}.actions .react.chart{max-width:80px}.drawer .menuGrid .item{padding:14px}.page .stack>.headline{margin:0}dialog{padding:14px}.textpost{font-size:17px!important}}
@media(max-width:395px){.tweet{padding-inline:11px}.actions .react span{width:25px}.actions .react svg{width:16px}.actions{font-size:11px}.byline{gap:3px}.tools{flex-wrap:wrap}.composer .avatar{width:32px;height:32px}.tools .icon{width:28px}.price{grid-template-columns:1fr}.btn{padding-inline:11px}.headline h1{font-size:18px}.drawer .menuGrid .item{padding:13px}.pill svg{display:none}.detail .row{gap:7px}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}.frame.still *{animation:none!important;transition:none!important}
#dock .float{transition:transform .23s,opacity .18s}#dock .float.moving{transform:translateY(12px);opacity:0;pointer-events:none}
.page .pages>.spread{padding:10px 0}.page .pages{gap:12px}.page .stack .search{margin:12px 16px}.page .stack>.headline{padding:6px 12px 6px 8px}.page .stack>.tabs{margin-bottom:10px}.profile .empty{padding:38px}.page .stack .people{padding:10px 16px}.page .stack>.headline+div>.link{align-self:start}.map .item{border-bottom:var(--line)}.page .item img{flex:none}.page .price .check{align-items:flex-start}.page .price .check svg{color:var(--blue)}.club .mt{padding-block:8px 18px}.stack .page .grid{min-width:0}.page>.stack>h2{font-size:20px}.page .grid .stack .flex{gap:6px}.page>.reader>p{padding:16px}.studio .grid:not(:has(.art)) .panel{border:var(--line);border-radius:16px}.studio .grid:not(:has(.art)) .panel:first-child{grid-column:span 2}.studio .grid.prices{grid-template-columns:1fr!important}.studio .grid.prices .price:first-child{grid-column:auto}.tweet .media,.tweet .duo{background:#16181c}.tweet .media.wide{aspect-ratio:16/9}.tweet[data-p="13"] .media.wide{aspect-ratio:3}.tweet .media.wide img{height:100%}.tweet .media.locked{aspect-ratio:.86}.media.locked img{height:100%}
.shop [data-a="product-1"] img,.product .detail img[data-media="35"],.art img[data-media="35"],.art img[data-media="24"]{object-position:77% center}.art img[data-media="24"]{object-position:65% center}.price strong{font-size:21px;line-height:24px}.price h3{font-size:20px;line-height:24px}.price{gap:14px}.price .btn{width:100%;grid-column:1/-1}.price:nth-child(2){background:#1d9bf009}.price .check{gap:8px}.price .check svg{margin-top:1px}.price>div:nth-child(3){display:flex;align-items:baseline;gap:4px;flex-wrap:wrap}.page .stack .search{margin:12px 16px}.page>.stack>.item{padding:14px 16px}.item .muted{overflow-wrap:anywhere}.tweet:has(.byline .name:hover){cursor:pointer}.page .detail img[data-media="35"]{object-position:80% center}.proftools .btn{align-self:flex-start}.page.reader .pages>.spread{padding:12px 0}.page>.stack>.panel{margin:12px}.studio .grid:not(:has(.art)) .panel{margin:0}.navItem .label{white-space:nowrap}.page .drawer .item{border:0}.articleSummary{padding:14px 16px}.page>.stack>.headline+div>.link{align-self:center}
@media(max-width:395px){.price{grid-template-columns:1fr auto}.price>div:nth-child(3){justify-content:end}.price strong{font-size:18px}.price h3{font-size:18px}.price>div:nth-child(3) small{font-size:12px}.price{padding:14px;gap:10px}.header .label{font-size:18px}}

/* FOXIE. Общая сетка и навигация */
:host{font:15px/1.45 NoirInter,Arial,sans-serif;--fg:#f2f3f5;--muted:#969ba4;--blue:#41a8ff;--stroke:#26282d;--line:1px solid var(--stroke);--surface:#101113;--space:22px;background:#050506;scrollbar-color:#313235 transparent}
.frame,.frame.wideMode{display:grid;width:100%;max-width:1290px;grid-template-columns:244px minmax(0,1fr) 346px;padding-inline:16px;align-items:start;background:#050506}
.frame.wideMode{grid-template-columns:244px minmax(0,1fr)}
.frame.wideMode #rail,#mobileHead,#dock,.minor,.mobileOffer{display:none}
main.page{border-inline:var(--line);min-height:100dvh;padding-bottom:72px}
.wideMode main.page{border-right:none;padding-left:28px}
h1,h2,h3,.btn,.navItem{letter-spacing:-.025em}h2{font-size:20px;line-height:1.26}h3{font-size:18px}small,.small{line-height:1.45}
.btn{min-height:40px;padding-inline:18px;border-color:#404249}.btn.blue{background:#167fdc}.btn.white{background:#f6f7fa}.btn.sm{font-size:14px;min-height:34px;padding-inline:15px}
.link{font-size:14px;font-weight:600}.headline{padding:10px 18px 10px 13px;gap:14px;min-height:63px}.headline,.sticky,.catalogTop,.utils,#mobileHead{background:#050506ed;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px)}
header{height:100dvh;display:block}
.left{padding:0 22px 12px 0;align-items:stretch}
.brandWord{display:flex;align-items:center;gap:9px;color:white;height:72px;padding-left:11px;flex-shrink:0}
.brandWord .fox{width:33px;height:34px}
.brandWord span{font-size:29px;font-weight:900;letter-spacing:-1.6px;transform:skewX(-11deg) scaleX(1.09);margin-left:5px}
.left nav{display:grid;justify-items:stretch;gap:3px;margin-top:16px}
.navItem{gap:15px;padding:12px 14px;min-height:48px;margin:0;font-size:17px;font-weight:400;color:#d5d7db;border-radius:13px;width:100%}
.navItem .label{display:block}.navItem .navIcon{width:24px;height:24px}.navItem.active{background:#1b1c20;color:#fff}.navItem.active svg{stroke-width:2}.left .navItem[data-a="club"]{font-weight:bold;color:white}.navItem[data-a="club"] svg{color:#74bfff}
.left hr{border:0;border-bottom:var(--line);margin:14px 12px}
.account{padding:10px;width:100%;gap:11px;justify-content:start;height:auto;border-radius:16px}.account .grow,.account>svg{display:block}.account small{display:block;margin-top:2px}.account>svg{color:var(--muted)}
#rail{position:sticky;top:0;max-height:100dvh;overflow-y:auto;scrollbar-width:none;padding-left:23px}
.right{gap:18px;padding-bottom:24px}
.utils{display:flex;align-items:center;gap:9px;height:70px;position:sticky;top:0;z-index:5}
.utils .search{margin:0;flex:1;background:#141519;border-color:#282a30;height:40px;gap:9px;padding-inline:14px;font-size:14px}
.utils .icon{width:34px;height:38px}.utils .icon svg,#mobileHead .icon svg{width:22px;height:22px}
.alerts,.cartBtn{position:relative}.alerts em,.cartBtn i{position:absolute;background:var(--blue);border:2px solid #050506;top:4px;right:5px;width:10px;height:10px;border-radius:50%}.cartBtn i{top:-1px;right:-2px;color:#fff;width:18px;height:18px;font:700 11px/14px NoirInter}
.sticky{height:70px;gap:14px;padding:0 14px 0 0}.sticky .tab{height:70px;font-size:16px}.sticky .tabs{max-width:490px}.topOptions,.sticky .icon{margin-left:auto}.activeFilter{color:var(--blue)}
.tab.sel span:after{height:3px}.tab{height:54px}.tabs{gap:0}
.box{background:var(--surface);border-color:#25262b;border-radius:20px}.shelf{padding:16px 0 8px}.shelf h2,.shelf>.spread{padding:0 17px 8px}.shelf>.spread h2{padding:0}.shelf h2{font-size:18px}.shelf .link{font-size:13px}
.shelf .item{border:0;padding:10px 16px;gap:11px;font-size:14px}.shelf .item img{width:53px;height:61px;border-radius:10px}.shelf .item small{font-size:12px;margin-top:4px}.shelf .item>b{color:white;white-space:nowrap;font-size:14px}
img[data-media="24"]{object-position:67% 30%}.resume .item img{width:56px;height:55px}.fine{padding:0 6px;gap:6px 12px;font-size:12px;line-height:17px}
.clubAd,.clubHero{position:relative;isolation:isolate;overflow:hidden;border-radius:20px;background:#111018;box-shadow:inset 0 0 0 1px #ffffff18}
.clubAd>img,.clubHero>img{position:absolute;inset:0;z-index:-2;object-position:72% 45%}
.clubAd{margin-top:-2px}.clubAd:before,.clubHero:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(8,8,15,.95),rgba(8,8,15,.6) 40%,transparent 84%),linear-gradient(0deg,#07070cbd,transparent 71%);border:1px solid #ffffff24;border-radius:inherit}
.clubAd>img{object-position:78% 45%;left:18%;width:82%;mask-image:linear-gradient(90deg,transparent,#000 38%)}
.adInner{display:flex;flex-direction:column;align-items:start;gap:10px;padding:21px 18px}
.adInner h2,.clubHero h2{display:flex;gap:8px;align-items:center;font-size:23px;color:#fff;letter-spacing:-.04em}.adInner p{font-size:14px;color:#e3e3ed;line-height:1.4;text-shadow:0 1px 5px #000}.adInner strong{font-size:17px;margin-top:8px}.adInner small{color:#e1e3e8;font-size:13px;font-weight:400}.adInner .btn{font-size:14px;min-height:37px}
.tweet{display:block;position:relative;padding:20px var(--space) 1px;cursor:default}
.tweet:hover{background:transparent}
.authorLine{display:flex;align-items:center;gap:11px}.authorLine .icon{margin-left:auto;color:var(--muted);margin-right:-8px}.authorLine .icon svg{width:18px}.authorLine .avatar{width:43px;height:43px}.authorLine .name{font-size:16px;line-height:22px;gap:5px}.authorLine small{font-size:13px}
.tweet .copy,.detailpost .copy{margin:12px 0 14px;line-height:1.45;font-size:15px;cursor:pointer}
.mediaGroup{border:var(--line);border-radius:17px;overflow:hidden}
.tweet .media,.tweet .duo{border:none;margin-top:0;border-radius:0}.tweet .media:not(.wide),.tweet .media img{max-height:645px}.tweet .media.wide{aspect-ratio:16/9}
.tweet .duo{aspect-ratio:1.72;gap:3px}.duo img{object-position:center 21%}
.bundleLine{display:flex;align-items:center;width:100%;gap:12px;background:#131416;padding:13px 15px;border-top:var(--line);transition:background .22s}
.bundleLine .grow>*{display:block}.bundleLine .grow small{margin-top:2px}.bundleLine strong{font-size:16px;white-space:nowrap}.bundleLine>svg{color:var(--muted)}.layerIcon{display:grid;place-items:center;width:37px;height:37px;background:#ffffff0b;border:1px solid #ffffff1a;border-radius:11px;color:#ddd}
.actions{height:53px;margin-inline:-7px;color:#9da2aa;font-size:14px}.actions .flex{gap:17px}.react span{width:34px}.react.save{padding-right:7px;letter-spacing:-.015em}.storylink{margin:0;padding:16px;background:#121316}.timeline .empty{margin:16px}
.tweet .media.locked{aspect-ratio:1.75}.vip{display:grid;justify-items:center;gap:8px;background:transparent;text-shadow:0 1px 8px #0008;font-size:15px}.vip b{font-size:22px}.vip strong{background:#fff;text-shadow:none;color:#000;font-size:14px;padding:9px 16px;border-radius:22px}.locked:after{content:'';position:absolute;inset:0;background:#04040762;pointer-events:none}.locked .vip,.locked .pill,.locked .center,.locked .topright{z-index:1}
.catalogTop{display:flex;align-items:center;gap:18px;position:sticky;top:0;z-index:5;height:70px}.catalogTop h1{font-size:26px;letter-spacing:-.04em}.catalogTop .utils{width:330px}.wideMode .page>.tabs{justify-content:start}.wideMode .page>.tabs .tab{flex:0 1 auto;padding:0 24px}
.filterZone,.storeFilters{display:flex;gap:12px;align-items:center;padding-top:16px}.filterZone .people{padding:6px 2px;gap:10px;flex:1}.filterZone .person{min-width:55px;font-size:13px}.filterZone .person .avatar{width:48px;height:48px}.page .filterZone .search,.page .storeFilters .search{margin:0;background:#111215;height:40px;width:240px;font-size:14px}.countsHead{padding:18px 0 12px!important}.countsHead h2 small{font-weight:400}.countsHead .glass{background:#24262c;color:white}
.wideMode .page .grid:has(.art){gap:10px;grid-template-columns:repeat(var(--cols),minmax(0,1fr))}.wideMode .art{border-radius:14px;aspect-ratio:.86}.art .topright{width:34px;height:34px;right:10px;top:10px;backdrop-filter:blur(10px)}
.grid .art .pill{left:10px;bottom:10px;background:#050506c9;backdrop-filter:blur(8px);padding:4px 10px}
.charList{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:22px 0}.charList .who{border:var(--line);border-radius:15px;background:#101113}.charList .who .avatar{height:60px;width:60px}.charList .who .name{font-size:17px;margin-bottom:3px}.charList .bio{display:none}
.wideMode .grid.single{padding:22px 0;gap:20px}.grid.single .preview{aspect-ratio:1.44}.grid.single h3{margin-top:4px}.grid.single .stack{gap:12px}.libraryWrap{display:grid;gap:10px}.libraryWrap .section{margin-top:10px}.libraryWrap .empty{padding:26px}
.clubPage,.shopPage{padding-top:16px}.clubHero{height:262px;display:flex;align-items:center}.clubHero>div{padding:32px 38px;display:grid;gap:15px;justify-items:start}.clubHero h2{font-size:37px;gap:12px}.clubHero p{max-width:345px;color:#eaebef;font-size:16px}.clubHero:before{background:linear-gradient(90deg,#090912ed,#08081088 37%,transparent 62%)}.clubHero img{object-position:70% 48%}.blocktitle{padding:27px 0 15px}.clubPage .blocktitle h2,.shopPage h2{font-size:23px}
.pricing{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.plan{display:flex;flex-direction:column;gap:17px;align-items:stretch;border:var(--line);background:#101113;padding:21px;border-radius:18px}
.plan .spread{color:#e7e9ef}.plan .spread svg{color:#a7aab2}.plan strong{font-size:27px;line-height:1.15;letter-spacing:-.04em}.plan .benefits{display:grid;gap:9px;font-size:14px;color:#cbced4}.benefits .check{gap:8px;align-items:flex-start}.benefits .check svg{margin-top:2px;color:#a6cfff}.plan .btn{margin-top:auto}
.plan:nth-child(2){background:linear-gradient(150deg,#132233,#10141b);border-color:#2e669a}.plan:nth-child(2) .spread svg,.plan.chosen svg{color:#58aeff}.access{padding:15px 3px 4px}.clubPage details p{color:#c3c6ce}.clubPage details{padding-inline:0}
.shopPage>p,.description p,.receipt p{color:#b4b8c2;line-height:1.55}.shopPage>p{margin-top:9px}
.storeFilters{justify-content:space-between;margin-bottom:22px;border-bottom:var(--line)}.storeFilters .tabs{border:none}.storeFilters .search{margin-bottom:6px!important}
.market{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px 15px;margin-bottom:20px}.artFrame{position:relative;border-radius:16px;overflow:hidden;aspect-ratio:.84}.artFrame .full,.artFrame img{height:100%;display:block}.artFrame img{object-position:50% 20%;transition:transform .35s}.artFrame img[data-media="24"]{object-position:68% 50%}.artFrame .icon{width:35px;height:35px;right:10px;top:10px}.artFrame .pill{bottom:10px;left:10px;padding:5px 10px}.productCard h3{margin:14px 0 4px}.productCard .muted{font-size:14px}.productCard .spread{margin-top:12px}.productCard .spread b{font-size:17px}.productPage,.cartPage{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:clamp(20px,3vw,48px);margin-top:18px}.coverLink{display:block;width:100%;overflow:hidden;border-radius:17px;background:#101113}.coverLink img{width:100%;max-height:480px;object-fit:contain}
.description{display:flex;flex-direction:column;gap:15px}.description h2{font-size:34px;letter-spacing:-.04em}.description .avatar{width:32px;height:32px}.purchase{display:grid;gap:13px;padding-block:20px;border-top:var(--line)}.purchase strong{font-size:27px}.purchase .btn{min-height:46px}.thumbnails{display:flex;gap:9px;margin-top:12px}.thumbnails button{width:22%;overflow:hidden;border-radius:11px;aspect-ratio:.9;position:relative}.thumbnails img{object-position:center 20%}.thumbnails .locked svg{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:1}
.receipt{border:var(--line);padding:22px;border-radius:16px;background:#101113;align-self:start}.lineItem{border-bottom:var(--line);padding:6px 0}.lineItem .item{border:none;padding-inline:0}.lineItem .item img{width:60px;height:72px}
dialog{background:#101114;border:1px solid #ffffff17;padding:22px;box-shadow:0 14px 80px #0009;border-radius:21px}dialog::backdrop{background:#000a;backdrop-filter:blur(8px)}dialog .item{padding:14px 0}dialog.drawer{background:#0b0c0e;margin-left:max(15px,calc((100vw - 1260px)/2))}dialog.drawer .fine{margin-top:12px}.viewer .stack>img{height:auto;max-height:65dvh;object-fit:contain}.viewer .bundleLine{border-radius:14px}.applied{margin:12px 18px}
@media(hover:hover){.navItem:hover,.bundleLine:hover{background:#1c1e23}.artFrame .full:hover img{transform:scale(1.045)}.productCard h3 button:hover{text-decoration:underline}}
@media(max-height:720px){.left .navItem{min-height:42px;padding-block:8px}.left hr{margin-block:8px}.left nav{margin-top:2px}.brandWord{height:62px}}
@media(max-width:1190px){.frame{grid-template-columns:207px minmax(0,1fr) 313px;padding-inline:12px}.frame.wideMode{grid-template-columns:207px minmax(0,1fr)}.left{padding-right:12px}.navItem{font-size:16px;gap:12px}#rail{padding-left:15px}.adInner{padding:17px 14px}.shelf .item{padding-inline:12px;gap:9px}.shelf .item img{width:49px}.shelf .item small{font-size:11.5px}.shelf .item>b{font-size:13px}.wideMode main.page{padding-left:20px}.filterZone .people{gap:6px}.plan{padding:16px}}
@media(max-width:1060px){.frame,.frame.wideMode{grid-template-columns:80px minmax(0,1fr) 312px;max-width:1030px}.frame.wideMode{grid-template-columns:80px minmax(0,1fr)}.left .brandWord span,.left .navItem .label,.account .grow,.account>svg{display:none}.left,.left nav{align-items:center;justify-items:center}.left .navItem,.account{width:49px;justify-content:center;height:49px;padding:0}.left .brandWord{padding:0}.left hr{width:34px;margin:6px 0}.wideMode .filterZone{flex-wrap:wrap}}
@media(max-width:915px){.frame{grid-template-columns:80px minmax(0,1fr);max-width:760px}#rail{display:none}.minor{display:flex;margin-top:10px;flex-direction:column;gap:3px}.wideMode .minor{display:none}.minor .icon{height:42px;width:42px}.mobileOffer{display:block;padding:18px;border-bottom:var(--line)}.mobileOffer .clubAd{margin:0}.mobileOffer .clubAd img{left:5%;width:95%}.mobileOffer .adInner{padding:16px 20px;gap:9px}.mobileOffer .adInner p{display:none}.mobileOffer .adInner strong{margin:0}.charList{grid-template-columns:1fr}.plan .btn{font-size:14px;padding-inline:9px}.plan strong{font-size:22px}.plan{padding:14px}.plan small{display:block}.market{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){:host{--space:16px;scroll-padding-top:112px}.frame,.frame.wideMode{display:block;padding:0}header,.minor,.wideMode .minor,.catalogTop>.utils{display:none}main.page,.wideMode main.page{padding:0 0 calc(94px + env(safe-area-inset-bottom));border:0}
#mobileHead{display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:8;height:57px;padding:0 16px;border-bottom:var(--line)}
#mobileHead .brandWord{height:55px;padding:0;gap:5px}#mobileHead .brandWord span{font-size:22px}#mobileHead .brandWord svg{width:27px}#mobileHead .flex{gap:5px}#mobileHead .avatar{width:31px;height:31px;margin-left:5px}#mobileHead .icon{width:35px}
#dock{display:flex;position:fixed;bottom:0;left:0;right:0;z-index:8;background:#080809f5;backdrop-filter:blur(20px);border-top:var(--line);padding:5px 4px calc(5px + env(safe-area-inset-bottom))}
#dock .navItem{height:52px;color:#9398a1;display:flex;justify-content:center;flex-direction:column;gap:4px;width:20%;font-size:11px;letter-spacing:0;padding:0;border-radius:0;line-height:14px}
#dock .navItem.active{background:none;color:#fff}#dock .navItem .label{display:block}
#dock .navItem[data-a="club"]{color:#67b8ff}#dock .navItem[data-a="club"].active{color:#fff}#dock .navIcon svg{width:23px;height:23px}
.sticky,.headline,.catalogTop{top:57px}.sticky{height:49px;padding:0 9px 0 0;gap:1px}.sticky .tab,.tab{height:49px;padding:0 11px;font-size:14px}.catalogTop{height:53px;padding:0 16px}.catalogTop h1{font-size:21px}.headline{min-height:53px;padding-block:6px}.wideMode .page>.tabs .tab{flex:1;padding:0 11px}
.tweet{padding:16px var(--space) 0}.tweet .copy,.detailpost .copy{margin:10px 0 12px;font-size:15px;line-height:21px}.authorLine .avatar{width:39px;height:39px}.authorLine .name{font-size:15px;line-height:20px}.authorLine small{font-size:12px}.actions{height:49px;font-size:13px}.actions .react span{width:33px;height:40px}.actions .react svg{width:19px;height:19px}.actions .flex{gap:12px}.bundleLine{padding:11px 12px;gap:9px}.layerIcon{width:31px;height:31px}.bundleLine b{font-size:14px}.bundleLine small{font-size:12px}.bundleLine strong{font-size:15px}.mediaGroup{border-radius:14px}.tweet .duo{aspect-ratio:1.45}
.mobileOffer{padding:15px var(--space)}.mobileOffer .adInner{gap:6px;padding:15px 16px}.mobileOffer .adInner h2{font-size:20px}.mobileOffer .adInner strong{font-size:15px}.mobileOffer .adInner .btn{font-size:13px;min-height:33px;margin-top:4px;padding-inline:14px}.mobileOffer .clubAd{border-radius:15px}.mobileOffer .clubAd img{left:13%;width:87%}
.filterZone{padding:12px 14px 0;gap:6px}.filterZone .people{order:3;flex:0 0 100%;gap:9px}.page .filterZone .search{flex:1}.countsHead{padding:8px 14px!important}.countsHead h2{font-size:18px}.wideMode .page .grid:has(.art){gap:3px}.wideMode .art{border-radius:4px;aspect-ratio:.77}.art .topright{width:28px;height:28px;right:5px;top:5px}.grid .art .pill{bottom:5px;left:5px;font-size:11px;padding:2px 6px}
.shopPage,.clubPage,.charList,.productPage,.cartPage,.libraryWrap{padding:8px 16px 0}.clubHero{height:193px;border-radius:15px}.clubHero>div{gap:10px;padding:16px}.clubHero h2{font-size:25px;gap:7px}.clubHero p{max-width:65%;font-size:13px}.clubHero img{object-position:70%}.clubHero .btn{min-height:34px;font-size:13px}.blocktitle{padding-top:20px}.pricing{grid-template-columns:1fr;gap:11px}.plan{display:grid;grid-template-columns:1fr auto;gap:12px;padding:16px}.plan .spread svg{display:none}.plan .benefits,.plan .btn{grid-column:span 2}.plan small{display:inline}.plan h3{font-size:19px}.plan strong{font-size:19px}.plan .benefits{gap:5px}.plan .btn{font-size:14px}.storeFilters{flex-direction:column-reverse;gap:2px;align-items:stretch;margin-bottom:15px}.page .storeFilters .search{width:100%;margin-bottom:0!important}.market{gap:22px 12px}.market .btn{font-size:13px;min-height:33px;padding-inline:11px}.productCard .spread{gap:4px}.productCard .spread b{font-size:15px}.productCard h3{font-size:16px;line-height:20px;margin-top:10px}.productCard .muted{font-size:12px}.artFrame{border-radius:13px}.artFrame .icon{width:30px;height:30px;right:5px;top:5px}.shopPage h2{font-size:20px}.shopPage>p{font-size:14px}
.productPage,.cartPage{grid-template-columns:1fr;gap:16px;margin-top:0}.description h2{font-size:26px}.description{gap:9px}.purchase{padding-block:12px;gap:9px}.coverLink img{max-height:36vh}.thumbnails button{width:16%}.wideMode .grid.single{padding:15px}.drawer{margin:0!important;max-width:88%;border-radius:0;padding:18px}.drawer .item{padding:11px 8px!important}.drawer .stack{gap:3px}#toast{bottom:88px}.charList .who .avatar{width:48px;height:48px}.charList .who{padding:13px}.charList .who .name{font-size:15px}.charList .who small{font-size:12px}.charList .btn{font-size:13px;padding-inline:12px}.vip{gap:5px;font-size:13px}.vip b{font-size:18px}.vip strong{font-size:13px}.viewer .stack>img{max-height:65dvh}
}
@media(max-width:380px){:host{--space:12px}.market .btn{padding-inline:8px;font-size:12px}.market .spread{flex-wrap:wrap}.sticky .tab{font-size:13px;padding:0 7px}.actions .flex{gap:6px}.actions{font-size:12px}.tweet .copy{font-size:14px}.adInner h2{font-size:18px}#mobileHead{padding-inline:12px}#mobileHead .flex{gap:2px}.layerIcon{display:none}.charList .who .avatar{width:38px;height:38px}.charList .btn{font-size:12px;padding-inline:9px}.charList .who{padding:10px}.clubHero p{max-width:75%}.clubHero>div{padding:12px}.clubHero h2{font-size:22px}}

.clubHero:before{background:linear-gradient(90deg,#090912fa,#090912ae 40%,transparent 77%)}
@media(max-width:680px){
.clubHero:before{background:linear-gradient(90deg,#090912ef,#090912a8 42%,transparent 81%)}
.clubHero p{max-width:57%;line-height:1.32;color:white;text-shadow:0 1px 5px #000}
.clubHero>div{gap:9px}
.clubHero img{width:85%;left:15%;object-position:68% 47%}
.studio .grid:not(:has(.art)){grid-template-columns:repeat(2,minmax(0,1fr))}
.studio .grid .panel{min-width:0;overflow-wrap:anywhere}
}
.home>.sticky{display:flex;align-items:center}
.home .sticky .tabs{max-width:none;min-width:0}
.home .sticky .icon{flex:none}
.studio>.stack,.studio .panel.stack{grid-template-columns:minmax(0,1fr)}
.studio>.stack>*{min-width:0}
.studio .panel{padding:12px 9px}
.studio .grid:not(:has(.art)) .panel small{white-space:normal}
.tweet .media.locked{min-height:180px}
@media(max-width:600px){
.home .sticky .tab{padding:0 6px}
.home .sticky .icon{width:37px}
.home .sticky{padding-right:7px}
.studio .headline{gap:4px}
.studio .headline h1{font-size:17px}
.studio .headline .btn{font-size:13px;padding:0 10px}
}
@media(max-width:358px){
.home .sticky .tab{font-size:12px;padding:0 4px}
.home .sticky{padding-right:3px}
.wideMode .page>.tabs .tab{padding-inline:7px;font-size:12px}
.plan{padding:12px}
.plan small{font-size:11px}
.plan h3,.plan strong{font-size:17px}
}
.utils{justify-content:flex-end}
.gallery .catalogTop .utils,.shop .catalogTop .utils{width:auto}
.studio .girls{max-width:100%}
.studio .grid.single{grid-template-columns:repeat(2,minmax(0,1fr))}
@media(max-width:600px){
.studio .grid.single{grid-template-columns:minmax(0,1fr)!important}
.studio .grid.single .stack{max-width:100%;min-width:0}
.studio .grid.single .stack>.btn{max-width:100%}
}
/* FOXIE Social — чёрная тема */
:host{--fg:#e7e9ea;--stroke:#2f3336;--line:1px solid var(--stroke);--surface:#000;--blue:#1d9bf0;--muted:#878d93;--hover:#181818;background:#000;color:var(--fg)}
.frame,.frame.wideMode,main.page,header,.left,.right,.box,.charList .who,.receipt,.plan,.bundleLine,.storylink,.coverLink{background:#000}
.box,.charList .who,.receipt,.plan,.clubHero,.clubAd{border-radius:16px;border-color:var(--stroke)}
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
@media(min-width:1061px){.left .navItem{font-size:20px;gap:20px;width:fit-content;padding:12px;min-height:50px}.left .brandWord{height:64px}}
@media(max-width:1060px){.left nav{justify-items:center}}
@media(max-height:740px) and (min-width:1061px){.left .navItem{min-height:43px;padding-block:8px}}
.utils .search,.page .filterZone .search,.page .storeFilters .search,.page .search{background:#000;border:var(--line)}
.search:focus-within{border-color:var(--blue)!important}
.actions,.authorLine small{color:#858b91}
.layerIcon{background:none;border:none;color:#b5bbc0}
.bundleLine strong{color:var(--fg)}
.plan:nth-child(2){background:#030b11;border-color:#1d9bf08c}
.btn.white{background:#eff3f4;color:#0f1419}
.btn.blue{background:#1279bf}
dialog,dialog.drawer{background:#000;border:var(--line);box-shadow:0 0 22px #ffffff12}
dialog::backdrop{background:#101820a6;backdrop-filter:blur(9px)}
.clubHero>img,.clubAd>img{filter:grayscale(1)}
.frame.color .clubHero>img,.frame.color .clubAd>img{filter:brightness(.76) saturate(.8)}
@media(hover:hover){.left .navItem:hover,.account:hover{background:#181818}.bundleLine:hover,.shelf .item:hover,.charList .who:hover{background:#0b0b0b}.btn.white:hover{background:#d7dbdc}}
#createMobile{display:none}
@media(max-width:760px){
.frame{--dw:min(91vw,440px);--dh:clamp(58px,17.4vw,72px);--fab:clamp(48px,13.4vw,58px);--edge:calc((100vw - var(--dw))/2);--base:calc(10px + env(safe-area-inset-bottom));--motion:360ms cubic-bezier(.22,.82,.22,1)}
.frame #dock,.frame.wideMode #dock{display:block;position:fixed;inset:auto auto var(--base) var(--edge);width:var(--dw);height:var(--dh);padding:0;border:0;border-radius:100px;background:linear-gradient(115deg,#16191ec9,#292e3866 52%,#111217ad);backdrop-filter:blur(24px) saturate(145%);-webkit-backdrop-filter:blur(24px) saturate(145%);box-shadow:inset 0 0 0 1px #ffffff25,inset 0 1px #ffffff12,0 5px 22px #0006;overflow:hidden;transition:width var(--motion),height var(--motion);z-index:10}
#dock .navItem .label{display:none}
.frame #dock .navItem{position:absolute;top:5px;left:calc(5px + var(--n)*(var(--dw) - 10px)/4);height:calc(100% - 10px);width:calc((var(--dw) - 10px)/4);min-height:0;border-radius:100px;color:#fafafa;transition:opacity .19s ease .1s,left var(--motion),width var(--motion),background .25s;outline-offset:-3px}
#dock .navItem:nth-child(1){--n:0}#dock .navItem:nth-child(2){--n:1}#dock .navItem:nth-child(3){--n:2}#dock .navItem:nth-child(4){--n:3}#dock .navItem:nth-child(5){--n:4}
.frame #dock .navItem[data-a="club"]{color:white}
.frame #dock .navItem.active{background:#ffffff17;box-shadow:inset 0 1px 2px #ffffff12,0 2px 10px #0003;z-index:1}
#dock .navItem.active .navIcon:after{content:'';position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:50%;background:#1d9bf0}
#dock .navIcon,#dock .navIcon svg{width:24px;height:24px}
#createMobile{display:grid;place-items:center;position:fixed;right:var(--edge);bottom:calc(var(--base) + var(--dh) + 13px);width:var(--fab);height:var(--fab);background:#1d9bf0;color:#fff;border-radius:50%;box-shadow:0 4px 14px #0006,inset 0 1px #ffffff45;transition:bottom var(--motion),transform .16s;z-index:11}
#createMobile:active{transform:scale(.91)}
.frame.fold #dock{width:var(--fab);height:var(--fab)}
.frame.fold #dock .navItem{opacity:0;pointer-events:none;transition-delay:0s}
.frame.fold #dock .navItem.active{opacity:1;pointer-events:auto;left:0;top:0;width:var(--fab);height:var(--fab);background:#ffffff0b}
.frame.fold #createMobile{bottom:var(--base)}
.frame:has(.pages) #createMobile,.frame:has(input:focus,textarea:focus) :is(#dock,#createMobile){display:none}
.frame main.page,.frame.wideMode main.page{padding-bottom:calc(var(--base) + var(--dh) + var(--fab) + 32px)}
.frame #toast{bottom:calc(var(--base) + var(--dh) + 16px)}
}
@media(prefers-reduced-motion:reduce){#dock,#dock .navItem,#createMobile{transition:none!important}}
/* Точечные дополнения к Noir v5 */
.extraFeed{padding:18px var(--space) 22px;border-bottom:var(--line)}
.extraFeed .spread{margin-bottom:14px}.extraFeed h2{font-size:18px}
.extras{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.extras .tile{border-radius:12px;aspect-ratio:.77}
.extras img[data-media="35"]{object-position:77% center}
.pickSide{display:grid;gap:12px;margin:12px 0}.pickSide .btn{flex:1;padding:5px 9px}.pickSide .avatar{width:26px;height:26px}
.resume .item img[data-media="35"]{object-position:76% center}
.viewer .enlarge{display:block;width:100%;cursor:zoom-in}.enlarge img{height:auto;max-height:62dvh;object-fit:contain;object-position:center}
dialog.viewer.expanded{width:100%;height:100dvh;max-width:none;max-height:none;padding:0;border:0;border-radius:0;background:#000}
.expanded>.spread h2,.expanded>.stack>:not(.enlarge){display:none}.expanded>.spread:first-child{position:absolute;top:15px;right:15px;z-index:5}
.expanded>.spread .icon{background:#0009}.expanded .enlarge{height:100dvh;cursor:zoom-out}.expanded .enlarge img{height:100%;max-height:none}
.viewer small.stepCounter{white-space:nowrap;margin-right:3px}
.report{padding:20px var(--space)}.report p{color:#b4b8c2;line-height:1.55}.report h3{margin-top:10px}
.figures{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.figures>div{border:var(--line);border-radius:14px;padding:12px;display:flex;flex-direction:column;justify-content:space-between;font-size:14px;color:var(--muted)}
.figures b{font-size:25px;color:var(--fg)}.metric{display:grid;grid-template-columns:1fr 40px 72px;gap:10px;border-bottom:var(--line);padding-bottom:10px}.metric span:last-child{text-align:right;color:var(--blue)}
.mobileResume{display:none}.clubNumbers{color:#b9c5d0;display:block;font-size:14px}
@media(max-width:915px){.mobileResume:not(:empty){display:block;padding:14px var(--space);border-bottom:var(--line)}}
@media(max-width:440px){.report .figures{grid-template-columns:1fr 1fr}.figures div:last-child{grid-column:span 2}.metric{grid-template-columns:1fr 27px 60px}.viewer small.stepCounter{display:none}.viewer>.stack>.spread{gap:4px}.viewer .avatar{width:30px;height:30px}.viewer .icon{width:34px}}
/* Noir v5 • клубная карта */
:host{--foil:#f4d396;--metal:#bb965e;--wine:#4b211c}
.clubAccents .left .navItem[data-a="club"] .navIcon svg,.clubAccents #dock .navItem[data-a="club"] svg,.clubAccents .clubHero h2 svg,.clubAccents .art .pill svg{color:var(--foil)}
.clubAccents .left .navItem[data-a="club"]:hover{background:#f4d39614}
.invitation,.passIntro{position:relative;isolation:isolate;border:1px solid #6c5236;background:radial-gradient(ellipse at 87% 12%,#5426208f,transparent 52%),linear-gradient(125deg,#201c18,#0d0e10 56%);border-radius:17px;padding:15px;overflow:hidden}
.invitation{display:grid;gap:12px}
.passFace{display:block;width:100%;text-align:left;border-radius:10px}
.passHeader{position:relative;display:flex;align-items:center;justify-content:space-between;padding:1px 5px 1px 1px;gap:8px;min-height:110px}
.passHeader h2,.passDialog h2,.interestOffer,.passIntro,.targetArt{display:flex;align-items:center;gap:9px}
.passHeader h2{color:#fff7e8;letter-spacing:-.04em;font-size:23px;white-space:nowrap;line-height:1.2}
.passHeader h2 svg,.passDialog h2 svg,.interestOffer>svg{color:var(--foil)}
.passHeader .cardTier{font-size:13px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--foil);margin:7px 0 15px;line-height:1.22;overflow-wrap:anywhere}
.passHeader strong{color:#fff;font-size:22px;letter-spacing:-.03em;line-height:1.1;white-space:nowrap}
.passHeader strong small{color:#cac4bd;font-size:14px;letter-spacing:0;font-weight:400}
.cardFoil{position:relative;display:block;flex:none;width:75px;border-radius:6%;overflow:hidden;transform:rotate(7deg);box-shadow:0 6px 12px #000b,0 0 26px #ad491928;transition:transform .35s ease}
.passArt{width:100%;height:auto}.cardFoil:after{content:'';position:absolute;inset:0;background:linear-gradient(112deg,transparent 35%,#fff5cd38 49%,transparent 64%);transform:translateX(-104%);transition:.65s ease;pointer-events:none}
@media(hover:hover){.passFace:hover .cardFoil{transform:rotate(2deg) scale(1.055)}.passFace:hover .cardFoil:after,.passIntro:hover .cardFoil:after{transform:translateX(104%)}}
.samples,.passList,.tierSwitch{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.sample{position:relative;display:block;overflow:hidden;background:#27221f;aspect-ratio:1.14;border-radius:9px;isolation:isolate}
.sample img{object-fit:cover;object-position:var(--crop);width:100%;height:100%;transform:scale(1.28);transform-origin:var(--crop);transition:transform .3s ease}
.samples button:hover img{transform:scale(1.39)}
.sample>span{position:absolute;inset:auto 0 0;padding:19px 2px 6px;color:white;line-height:1.2;font-size:13px;font-weight:700;text-shadow:0 1px 3px #000;text-align:center;background:linear-gradient(transparent,rgba(8,5,4,.91))}
.btn.champagne,.clubAccents .vip strong{background:linear-gradient(105deg,#f3cc89,#ffe4b2 58%,#f3d09a);color:#211708;border:0;text-shadow:none;font-weight:700}
.invitation>.btn,.passEnd .champagne{width:100%;min-height:44px;font-size:15px}
.btn.champagne:hover{background:#ffe5b8}.btn.champagne:focus-visible,.passFace:focus-visible,.samples button:focus-visible{outline:2px solid #ffdc9a;outline-offset:3px}
.clubAccents .bundleLine strong{font-size:15px}.clubAccents .bundleLine small{font-size:13px}.clubAccents .bundleLine .grow b{line-height:1.35}
.clubAccents .plan:nth-child(2){border-color:var(--stroke);background:#000}.clubAccents .plan.chosen,.clubAccents .plan:has(.champagne){background:#15120e;border-color:#967746}
.clubAccents .plan .spread svg{color:var(--foil)}.clubAccents .plan .benefits{font-size:15px;line-height:1.45}
.clubAccents .plan .benefits b{color:#fff}.clubAccents .plan .benefits span{color:#babec2}
.clubAccents .plan .btn{min-height:43px}.clubAccents .enlarge:focus-visible{outline-color:var(--foil)}
.interestOffer{width:100%;min-height:69px;gap:12px;padding:10px 15px;background:linear-gradient(110deg,#261a16,#12110f);border:1px solid #634a30;border-radius:14px}
.mediaGroup .interestOffer{border:0;border-top:1px solid #66472b;border-radius:0}
.interestOffer .sample{width:52px;aspect-ratio:1;flex:none}.interestOffer .sample span{display:none}.interestOffer small,.interestOffer b{display:block}.interestOffer small{color:var(--foil);margin-top:4px;font-size:14px}
.interestOffer:hover{border-color:var(--foil)}.passDialog{background:#0d0e0f;border-color:#514332;padding:18px 20px;width:min(94%,490px);max-height:94dvh;border-radius:20px;overscroll-behavior:contain}
.passDialog>.spread:first-child{margin-bottom:10px}
.passDialog h2{font-size:21px}.passBody{display:grid;gap:13px}.passIntro{padding:10px 16px;gap:20px;background:radial-gradient(ellipse at 13% 48%,#59282380,transparent 62%),#161513}
.passIntro .cardFoil{width:60px;transform:rotate(-5deg)}
.passIntro h3{letter-spacing:-.04em;font-size:24px;color:var(--foil);margin-bottom:5px}.passIntro span:not(.cardFoil){font-size:15px;color:#e6ded6}
.tierSwitch button{display:grid;justify-items:center;align-content:center;gap:3px;border-radius:12px;padding:10px 1px;line-height:1.28;background:#171819;border:1px solid #313336;font-size:14px}
.tierSwitch button[aria-pressed=true]{border-color:#e3bc76;background:#282116;color:var(--foil)}
.tierSwitch button small{color:#c3c5c7;font-size:12px}
.tierSwitch button:hover{border-color:#c5a266}
.passList{gap:9px}.passList .sample{aspect-ratio:1.25}.passList small{font-size:13px;line-height:1.25;text-align:center;display:block;margin-top:5px;color:#e6e5e3}
.passTerms{color:#b4b6bb;font-size:14px;line-height:1.45}.passEnd{display:grid;gap:8px;text-align:center}.passEnd small{font-size:13px;color:#b4b6bb}.defer{font-weight:600;font-size:14px;color:#dedede;text-align:center;min-height:32px}
.targetArt{color:#f7d99f;font-size:14px}.targetArt.warn{color:#e0e0e0}
.sources{display:grid;gap:8px}.sources>div{display:grid;grid-template-columns:1fr repeat(3,60px);text-align:right;font-size:13px;gap:4px}.sources>div span:first-child{text-align:left}.sources small{font-size:13px}
@media(min-width:916px) and (max-width:1190px){
.invitation{padding:13px}.passHeader h2{font-size:21px}.passHeader strong{font-size:21px}.cardFoil{width:68px}
}
@media(max-width:915px){
.mobileOffer .invitation{max-width:515px;margin:auto}.mobileOffer .sample{aspect-ratio:1.33}.mobileOffer .passHeader{min-height:100px;padding-right:10px}.mobileOffer .cardFoil{width:66px}
}
@media(max-width:430px){
.invitation{padding:13px;gap:12px}.passHeader h2{font-size:21px}.passHeader strong{font-size:20px}.passHeader .cardTier{margin:6px 0 12px}
.passDialog{padding:13px;max-height:95dvh}.passBody{gap:11px}.passIntro{padding:9px 14px;gap:14px}.passIntro .cardFoil{width:49px}.passIntro h3{font-size:21px}
.passIntro span:not(.cardFoil){font-size:14px}.passList{gap:6px}.passList .sample{aspect-ratio:1}.passList small{font-size:12px}
.clubAccents .bundleLine small{font-size:12px}.clubAccents .bundleLine{gap:7px;padding-inline:10px}.clubAccents .bundleLine .layerIcon{display:none}
.interestOffer{padding:9px 10px;gap:8px}.interestOffer small{font-size:13px}.interestOffer b{font-size:14px}
.sources>div{grid-template-columns:1fr repeat(3,52px);font-size:12px}
}
@media(max-width:360px){.passHeader h2{font-size:20px}.mobileOffer .cardFoil{width:59px}.passHeader strong small{font-size:13px}.tierSwitch button small{display:none}.invitation>.btn,.passEnd .champagne{font-size:14px}.sample>span{font-size:12px}.passIntro h3{font-size:19px}}
.btn.champagne{transition:filter .18s,opacity .18s}.btn.champagne:hover{background:linear-gradient(105deg,#f3cc89,#ffe4b2 58%,#f3d09a);filter:brightness(1.075)}
.memberProfile{padding:10px var(--space) 15px}.memberProfile .memberPass{max-width:380px;margin:auto}.memberPass .passHeader strong{font-size:18px}
.enlargeCard{flex:none;cursor:zoom-in}.passIntro .enlargeCard:focus-visible{outline:2px solid var(--foil)}
.zoomPass{width:min(94%,400px)}.cardStage{display:grid;justify-items:center;gap:21px;padding:12px 0 4px;background:radial-gradient(ellipse at 50% 40%,#5f2d1f6b,transparent 65%)}
.cardStage .cardFoil{width:min(56vw,220px,38dvh);transform:rotate(0);border-radius:5%;box-shadow:0 12px 32px #000b}
.cardStage .cardFoil:after{animation:lightpass .95s ease-out both}
@keyframes lightpass{from{transform:translateX(-104%)}to{transform:translateX(104%)}}
.cardStage h3{text-align:center}.cardStage .btn{min-height:44px;width:100%}
.passDialog .passIntro{flex-shrink:0}
@media(max-width:360px){.passIntro span:not(.cardFoil){font-size:13px}.passIntro{gap:12px;padding:9px 10px}}
:host,.frame,.frame.wideMode{pointer-events:none;background:transparent}
:host{display:block;position:fixed;inset:0;z-index:90;text-align:left}
header,#mobileHead,#rail,#dock,#createMobile{pointer-events:auto}
[hidden]{display:none!important}
.frame.editing :is(#dock,#createMobile){display:none}
/* The original Noir account drawer must not proxy a hidden legacy menu. */
#noir-menu{pointer-events:auto;color:var(--fg);background:#000;border:1px solid #2f3336;position:fixed;inset:0 auto 0 max(15px,calc((100vw - 1265px)/2));margin:auto 0;width:min(330px,calc(100vw - 30px));max-height:88dvh;overflow:auto;overscroll-behavior:contain;padding:16px;border-radius:16px;box-shadow:0 0 15px #ffffff28;font:15px/20px Arial,sans-serif}
#noir-menu .drawer-account{display:flex;align-items:center;gap:12px;font-size:18px;font-weight:700}
#noir-menu .drawer-account .avatar{width:44px;height:44px}
#noir-menu .menuGrid{grid-template-columns:1fr}
#noir-menu .item[hidden]{display:none!important}
.frame .avatar img,#noir-menu .avatar img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;filter:none}
#noir-menu::backdrop{background:#5b708366}
#noir-menu .spread{margin-bottom:8px}#noir-menu h2{font-size:20px;margin:0}#noir-menu .stack{display:grid;gap:6px}
#noir-menu .menuGrid{display:grid;gap:0}#noir-menu .item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px;background:none;border:0;border-bottom:1px solid #2f3336;color:inherit;min-height:45px}#noir-menu .menuGrid .item{border:0;gap:18px;font-size:17px;font-weight:700}#noir-menu .item:hover{background:#ffffff08}
#noir-menu .item svg{flex:none}#noir-menu .item .avatar{width:44px;height:44px;flex:none}#noir-menu .item small{display:block;color:#858b91}#noir-menu .fine{padding:10px 0 0}
@media(max-width:760px){#noir-menu{inset:0 auto 0 0;width:min(330px,88vw);height:100dvh;max-height:100dvh;margin:0;border-radius:0;padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}}

.frame:not(.catalog) .minor{display:flex}
@media(max-width:760px){.frame .minor{display:none!important}}
`;
// Static icon and heading templates shared by the public page renderers.
let feedOpenTicket=0;
function openPublishedPost(id){
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))return;
 const ticket=++feedOpenTicket,until=Date.now()+15000;let pages=0;
 go('feed');
 const find=()=>{
  if(ticket!==feedOpenTicket||route()!=='feed')return;
  const remote=window.foxieLivingFeedServer;
  if(remote?.post(id)&&window.foxieLivingFeed?.reveal(id)){
   const hit=document.querySelector('#lf2 [data-studio-feed-id="'+id+'"]');
   if(hit){hit.tabIndex=-1;hit.focus({preventScroll:true});hit.scrollIntoView({block:'start'});return;}
  }
  if(Date.now()>until||remote?.failed()||remote&&!remote.pending()&&(!remote.hasMore()||pages>=10)){toast('Не удалось найти публикацию. Открыта общая лента.');return;}
  if(remote?.hasMore()&&!remote.pending()){pages++;void remote.more();}
  setTimeout(find,160);
 };
 setTimeout(find,120);
}
const appearanceKey='foxie.noir.appearance.v1';
let appearance={color:true,still:false};
try{const stored=JSON.parse(localStorage.getItem(appearanceKey)||'{}');for(const key of Object.keys(appearance))if(typeof stored[key]==='boolean')appearance[key]=stored[key];}catch{}
function applyAppearance(){
 document.documentElement.toggleAttribute('data-noir-mono',!appearance.color);
 document.documentElement.toggleAttribute('data-noir-still',appearance.still);
 frame.classList.toggle('still',appearance.still);
}
function setAppearance(key,value){
 if(!Object.hasOwn(appearance,key)||typeof value!=='boolean')return;
 appearance={...appearance,[key]:value};applyAppearance();
 try{localStorage.setItem(appearanceKey,JSON.stringify(appearance));}catch{}
}
function catalogTools(compact=false){
 return `<div class="nc-utilities">${compact?`<button aria-label="Поиск" data-nc-go="search">${ic('search',22)}</button>`:`<form data-nc-search>${window.foxNoirView?.ic('search',18)||''}<input type="search" placeholder="Поиск по FOXIE" aria-label="Поиск по FOXIE"></form>`}<button aria-label="Уведомления" data-nc-go="notifications">${window.foxNoirView?.ic('bell',22)||I('bell')}</button><button aria-label="Корзина" data-nc-go="cart">${window.foxNoirView?.ic('bag',22)||I('cart')}</button></div>`;
}
window.foxNoirView=Object.freeze({catalogTools,ic,mark,ib,cardArt,openPublishedPost,appearance:()=>({...appearance}),setAppearance});
const root=document.documentElement;
const host=document.createElement('div');
host.id='noir-shell';
const shadow=host.attachShadow({mode:'open'});
const $=selector=>shadow.querySelector(selector);
const menu=[
 ['home','Лента','home'],['gallery','Галерея','gallery'],['characters','Героини','people'],
 ['club','Foxy Club','crown'],['games','Игры','games'],['shop','Магазин','cart'],['profile-library','Библиотека','library'],
 ['profile-favorites','Избранное','save'],['studio','FOXIE Studio','studio'],['menu','Ещё','dots']
];
const utilities=`<button class="icon" data-a="search" aria-label="Поиск">${ic('search')}</button>
 <button class="icon" data-a="notifications" aria-label="Уведомления">${ic('bell')}</button>
 <button class="icon cartBtn" data-a="cart" aria-label="Корзина">${ic('bag')}<i hidden></i></button>`;
const avatar=`<span class="avatar">${ic('user')}</span>`;
const fine=()=>`<div class="fine">${[['info-about','О проекте'],['info-support','Поддержка'],['info-rules','Правила'],['info-privacy','Конфиденциальность']].map(([r,n])=>b(n,r,'')).join('')}<span>© FOXIE Studio</span></div>`;
shadow.innerHTML=`<style>${styles}</style><div class="frame clubAccents color">
 <header><div class="left">${brandWord}<nav aria-label="Разделы">${menu.map((item,j)=>(['club','profile-library'].includes(item[0])?'<hr>':'')+navigation(item)).join('')}</nav>
 <div class="minor"><span data-meow style="display:block;text-align:center;color:#ffd892;font-weight:650;font-size:clamp(10px,2.7vw,13px);line-height:1.2;min-width:0;overflow-wrap:anywhere">🐾 0 Мяукойнов</span>${utilities}</div>
 <button class="account" data-a="profile" aria-label="Профиль">${avatar}<span class="grow"><b>Мой профиль</b><small></small></span>${ic('next',16)}</button></div></header>
 <div id="mobileHead">${brandWord}<span data-meow style="display:block;text-align:center;color:#ffd892;font-weight:650;font-size:clamp(10px,2.7vw,13px);line-height:1.2;min-width:0;overflow-wrap:anywhere">🐾 0 Мяукойнов</span><div class="flex">${utilities}<button data-a="menu" aria-label="Меню профиля">${avatar}</button></div></div>
 <div id="column"></div>
 <aside id="rail"><div class="right">
 <div class="utils"><form id="sideSearch" class="search">${ic('search',18)}<input type="search" aria-label="Поиск по FOXIE" placeholder="Поиск по FOXIE" autocomplete="off"></form>${utilities.slice(utilities.indexOf('</button>')+9)}</div>
 <section class="invitation" id="membership" hidden>
 <button class="passFace" data-a="club"><div class="passHeader"><div><h2>${ic('crown',21)} Foxy Club</h2><div class="cardTier"></div><strong></strong></div>${cardArt(1)}</div></button>
 <div class="samples"></div>${b('Что входит в подписку','club','btn champagne')}
 </section>
 <section class="box shelf" hidden><div class="spread"><h2>В магазине</h2>${b('Все наборы','shop','link')}</div><div id="shopItems"></div></section>
 ${fine()}</div></aside>
 <button id="createMobile" hidden disabled aria-label="Создать публикацию" data-a="draft"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H7a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h9a4 4 0 0 0 4-4v-3M9 15l1-4 8-8a2.1 2.1 0 0 1 3 3l-8 8z"/></svg></button>
 <nav id="dock" aria-label="Быстрый доступ">${['home','gallery','club','games'].map(key=>navigation(menu.find(item=>item[0]===key),null,true)).join('')}</nav></div>
 <dialog id="noir-menu" class="drawer" aria-labelledby="noir-menu-title"><div class="spread"><button class="drawer-account" data-a="profile" aria-label="Открыть профиль">${avatar}<span id="noir-menu-title">Мой профиль</span></button>${ib('x','Закрыть','close-menu','glass')}</div><div class="menuGrid">${[['profile-settings','Настройки','settings'],['profile-library','Библиотека','library'],['profile-favorites','Избранное','heart'],['studio','FOXIE Studio','studio']].map(([r,n,k])=>b(n,r,'item',k)).join('')}</div></dialog>`;
const drawer=$('#noir-menu');let drawerOpener;
function openDrawer(button){
 syncEntries();account();drawerOpener=button;button?.setAttribute('aria-expanded','true');if(!drawer.open)drawer.showModal();drawer.scrollTop=0;
}
drawer.addEventListener('close',()=>{drawerOpener?.setAttribute('aria-expanded','false');drawerOpener?.focus({preventScroll:true});drawerOpener=null;});
drawer.addEventListener('click',e=>{if(e.target!==drawer)return;const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)drawer.close();});
for(const el of shadow.querySelectorAll('[data-a=menu]')){el.setAttribute('aria-haspopup','dialog');el.setAttribute('aria-expanded','false');el.setAttribute('aria-controls','noir-menu');}
document.addEventListener('submit',e=>{
 if(!e.target.matches('#app .nc-utilities [data-nc-search]'))return;
 e.preventDefault();$('#sideSearch input').value=e.target.querySelector('input').value;$('#sideSearch').requestSubmit();
});
document.addEventListener('click',e=>{
 const action=e.target.closest('#app .nc-utilities [data-nc-go]')?.dataset.ncGo;
 if(action==='notifications'||action==='cart'||action==='search')$('.minor [data-a="'+action+'"]').click();
});
$('#sideSearch').onsubmit=e=>{
 e.preventDefault();
 const q=$('#sideSearch input').value.trim();
 go('search');
 const fill=()=>{
  const input=document.querySelector('#app input[type=search],#app .fxs-form input');
  if(!input||location.hash!=='#search')return false;
  input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();return true;
 };
 if(!fill()){
  const watcher=new MutationObserver(()=>{if(fill())watcher.disconnect()});
  watcher.observe(document.getElementById('app'),{subtree:true,childList:true});
  setTimeout(()=>watcher.disconnect(),5000);
 }
};
const frame=$('.frame'),dock=$('#dock'),phone=matchMedia('(max-width:760px)');
applyAppearance();
const column=$('#column');
function measure(){
 if(!root.hasAttribute('data-noir'))return;
 const {x,width}=column.getBoundingClientRect();
 root.style.setProperty('--noir-width',width+'px');
 root.style.setProperty('--noir-x',x+'px');
}
// These controls are owned by the account module, including the second Studio role check.
const entries={studio:'#navlinks [data-foxie-account-entry="studio"]:not([hidden])'};
function studioTrigger(){
 if(window.foxieAccount?.isAdmin?.()!==true)return null;
 const entry=document.querySelector(entries.studio);
 return entry&&!entry.disabled?entry:null;
}
function syncDraft(){
 const draft=$('#createMobile');
 draft.hidden=draft.disabled=!studioTrigger();
}
for(const event of ['foxie:studio-session-change','foxie:feed-account-change','pageshow','focus','hashchange'])addEventListener(event,syncEntries);
document.addEventListener('visibilitychange',syncDraft);
function syncEntries(){
 syncDraft();
 for(const [key,selector] of Object.entries(entries)){
  const source=key==='studio'?studioTrigger():document.querySelector(selector);
  for(const item of shadow.querySelectorAll('[data-a="'+key+'"]'))item.hidden=!source||source.disabled;
 }
}
function paintMenuAvatar(src){
 for(const slot of shadow.querySelectorAll('.avatar')){
  if(!src){slot.innerHTML=ic('user');continue}
  if(slot.querySelector('img')?.getAttribute('src')===src)continue;
  const img=new Image();img.alt='';
  img.onerror=()=>{if(img.parentNode===slot)slot.innerHTML=ic('user')};
  img.src=src;slot.replaceChildren(img);
 }
}
addEventListener('foxie:profile-avatar',e=>paintMenuAvatar(window.foxieAccount?.isSignedIn?.()===true&&typeof e.detail==='string'&&e.detail.startsWith('data:image/')?e.detail:''));
addEventListener('foxie:feed-account-change',()=>paintMenuAvatar(''));
const legacy=document.querySelector('body>header');
if(legacy){
 new MutationObserver(syncEntries).observe(legacy,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','src','class']});
 legacy.addEventListener('load',syncEntries,true);
}
syncEntries();
let shelfKey='',sampleKey='';
function updateRail(){
 const compact=matchMedia('(max-width:915px)').matches;
  if(compact&&route()!=='feed')return;
 const roster=window.FoxRoster;
 const rows=(roster?.rows||[]).filter(row=>row.visible!==false&&(row.portrait||row.avatar)).slice(0,3);
 const key=JSON.stringify(rows.map(r=>[r.id,r.name,r.portrait,r.avatar]));
 if(key!==sampleKey){
  sampleKey=key;
  const samples=$('.samples');
  samples.replaceChildren();
  for(const hero of rows){
   const button=document.createElement('button'),img=new Image(),label=document.createElement('span');
   button.dataset.a='hero-'+hero.id;img.src=roster.image(hero.portrait||hero.avatar);img.alt='';label.textContent=hero.name;
   const sample=document.createElement('span');
   sample.className='sample';sample.style.setProperty('--crop','50% 20%');
   sample.append(img,label);button.append(sample);samples.append(button);
  }
  samples.hidden=!rows.length;
 }
 if(compact)return;
 const list=window.foxieShopBundleData?.list()?.items?.filter(x=>x.kind==='art').slice(0,3)||[];
 const next=JSON.stringify(list);
 if(shelfKey===next)return;
 shelfKey=next;
 const target=$('#shopItems');target.closest('.shelf').hidden=!list.length;target.replaceChildren();
 for(const product of list){
  const row=document.createElement('button'),info=document.createElement('span'),title=document.createElement('b'),price=document.createElement('b');
  row.className='item';row.dataset.a='product-'+product.id;
  if(product.coverUrl){const img=new Image();img.src=product.coverUrl;img.alt='';row.append(img)}
  info.className='grow';title.textContent=product.title;info.append(title);price.textContent=product.priceMinor/100+' ₽';row.append(info,price);target.append(row);
 }
}
for(const event of ['foxie:roster-updated','foxie:shop-native-paint','foxie:studio-public-ready','resize'])addEventListener(event,updateRail);
function account(){
 const api=window.foxieAccount;
 const tier=api?.clubCurrent?.();
 const signed=api?.isSignedIn?.();
 for(const slot of shadow.querySelectorAll('.account small,.drawer-account small'))slot.textContent=signed?(['','Basic','Premium','VIP'][tier]||'Личный кабинет'):'Войти';
 const club=$('#membership');
 const plan=typeof foxClubPlans==='undefined'?null:foxClubPlans[0];
 club.hidden=!plan||!!signed&&(tier==null||Number(tier)===3);
 if(!club.hidden){
  const level=tier||1;
  club.querySelector('.cardTier').textContent=['','Basic','Premium','VIP'][level];
  club.querySelector('.cardFoil').dataset.level=level;
  club.querySelector('strong').innerHTML=tier?'Доступ открыт':Number(plan.price)+' ₽ <small>/ 30 дней</small>';
  club.querySelector('.btn').textContent=tier?'Моя подписка':'Что входит в подписку';
 }
 updateRail();
 const count=Number(document.getElementById('cartCount')?.textContent)||0;
 for(const badge of shadow.querySelectorAll('.cartBtn i')){
  badge.hidden=!count;badge.textContent=count>99?'99+':String(count);
 }
}
function refresh(){
 if(drawer.open)drawer.close();
 const key=route();
 if(!/^(admin$|feed$|post-|gallery$|art-|studio-art-|video-|collection-|characters(?:-|$)|hero-|club(?:-|$)|shop$|cart$|product-|fox-order|profile(?:-|$)|search$|info-)/.test(key)){
  root.removeAttribute('data-noir');return;
 }
 const active=/^(post-|feed)/.test(key)?'home':/^(gallery|art-|studio-art-|video-|collection-)/.test(key)?'gallery':
  /^(shop|cart|product-|fox-order)/.test(key)?'shop':/^(characters|hero-)/.test(key)?'characters':
  key.startsWith('club')?'club':key;
 const wide=!key.startsWith('hero-')&&['admin','gallery','characters','club','shop','profile-library'].includes(active);
 frame.classList.toggle('wideMode',wide);frame.classList.toggle('catalog',['admin','gallery','club','characters','shop'].includes(key)||!wide);
 for(const el of shadow.querySelectorAll('.navItem,.account')){
  const selected=el.dataset.a===(key==='admin'?'studio':active);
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
 if(key==='games'){window.dispatchEvent(new CustomEvent('foxie-play-mia',{detail:button}));return;}
 if(key==='close-menu'){drawer.close();return;}
 if(key==='menu'){openDrawer(button);return;}
 if(drawer.open)drawer.close();
 if(key==='studio')return studioTrigger()?.click();

 if(key==='draft'){
  const studio=studioTrigger();
  if(!studio){syncDraft();return;}
  return studio.click();
 }
 if(key==='notifications')return go('info-notifications');
 go(key==='home'?'feed':key);
});
let prev=0,dist=0;
function fold(on){
 on=on&&!!dock.querySelector('.navItem.active');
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
window.dispatchEvent(new Event('foxie:avatar-request'));
new ResizeObserver(measure).observe(column);
addEventListener('resize',measure);
addEventListener('hashchange',refresh);
addEventListener('pageshow',refresh);
addEventListener('foxie:studio-session-change',()=>{if(location.hash==='#admin')refresh()});
refresh();
// Keep server media, locks and engagement controls mounted while grouping text.
function syncTimeline(){
 const stream=document.querySelector('#lf2 .lf-stream');
 if(!stream||route()!=='feed'||!root.hasAttribute('data-noir')){offer.remove();return}
 for(const post of stream.querySelectorAll(':scope > article.lf-post:not(.lf-type-manga):not(.noir-tweet)')){
  const copy=post.querySelector(':scope > .lf-copy');
  const media=post.querySelector(':scope > .lf-media,:scope > .pack-feed-cover,:scope > .lf-collection-grid');
  if(!copy)continue;
  const lines=copy.querySelectorAll(':scope > h3,:scope > p');
  if(!lines.length)continue;
  const caption=document.createElement('div');
  caption.className='noir-caption';
  caption.append(...lines);
  caption.hidden=!caption.textContent.replace(/[\s\u200B\u3164\u2800]/g,'');
  post.insertBefore(caption,media||copy);
  post.classList.add('noir-tweet');
 }
 const api=window.foxieAccount,club=$('#membership');
 const exclusive=document.querySelector('#lf2 .noir-tabs .sel[data-v="Эксклюзив"]');
 const free=stream.querySelectorAll(':scope > .lf-studio-art:not(:has(.lf-locked-link)),:scope > .lf-type-news[data-studio-feed-id]');
 const anchor=free[1]||free[0];
 if(!smallRail.matches||exclusive){offer.remove();return}
 // A club member must not insert and remove the offer in one turn: that mutation retriggers this observer forever.
 if(api?.isSignedIn?.()===true&&(api.clubCurrent?.()||0)>0){offer.remove();return}
 if(!anchor)return;
 // Reserve the club slot in the same turn as the posts, before the account snapshot arrives.
 if(offer.previousElementSibling!==anchor)anchor.after(offer);
 if(!api||!club||club.hidden||api.isSignedIn?.()!==false)return;
 if(offerDirty){
  const copy=club.cloneNode(true);
  copy.removeAttribute('id');
  offerBox.replaceChildren(copy);
  offerDirty=false;
 }
}
const smallRail=matchMedia('(max-width:915px)');
const offer=document.createElement('aside');
offer.setAttribute('aria-label','Foxy Club');
offer.setAttribute('data-noir-feed-offer','');
offer.style.minHeight='308px';
const offerRoot=offer.attachShadow({mode:'open'});
offerRoot.innerHTML='<style>'+styles+':host{display:block;position:relative;inset:auto;z-index:auto;pointer-events:auto;width:100%;height:auto}</style><div class="clubAccents color"><div class="mobileOffer"></div></div>';
const offerBox=offerRoot.querySelector('.mobileOffer');
offerRoot.addEventListener('click',e=>{
 const action=e.target.closest('[data-a]')?.dataset.a;
 if(action)Array.from($('#membership').querySelectorAll('[data-a]')).find(el=>el.dataset.a===action)?.click();
});
let offerDirty=true;
const appNode=document.getElementById('app');
if(appNode)new MutationObserver(syncTimeline).observe(appNode,{childList:true,subtree:true});
new MutationObserver(()=>{offerDirty=true;syncTimeline()}).observe($('#membership'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','src']});
smallRail.addEventListener('change',syncTimeline);
for(const event of ['foxie:feed-layout','hashchange','pageshow'])addEventListener(event,syncTimeline);
syncTimeline();

})();
