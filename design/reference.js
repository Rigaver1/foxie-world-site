/* FOXIE 2026 v2. The reference stylesheet is scoped to the presentation
   components. Server content, account and commerce actions stay in the site. */
(() => {
'use strict';
const app=document.getElementById('app'), root=document.documentElement;
if(!app || !Element.prototype.attachShadow) return;
const styles=String.raw`
:host{color-scheme:dark;--ink:#faf9ff;--muted:#b9b6cb;--pink:#ff82b9;--gold:#ffda90;--line:1px solid #fff2;--ease:cubic-bezier(.22,.85,.25,1);--bg:#0b0a12;--gap:22px}
*{box-sizing:border-box}
html{scrollbar-color:#51485e #0c0b13;scrollbar-gutter:stable}
.skin{display:flow-root;font:1rem/1.5 FoxManrope,sans-serif;color:var(--ink);letter-spacing:normal;text-align:left;text-transform:none;white-space:normal}

button,input,a,summary{font:inherit;color:inherit;outline-offset:3px;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
button,a,summary{cursor:pointer;text-decoration:none}
button{border:none;background:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:0;transition:background .28s,color .22s,box-shadow .3s,transform .28s var(--ease),border-color .3s;font-weight:700}
button:active,a:active{transform:scale(.965)}
:focus-visible{outline:2px solid var(--pink)}
svg{flex:none;vertical-align:middle}
h1,h2,h3,p{margin:0}
h1,h2,h3{letter-spacing:-.04em;line-height:1.16;font-weight:800;text-wrap:balance}
h1{font-size:clamp(2rem,4vw,3rem)}
h2{font-size:clamp(1.7rem,2.7vw,2.3rem)}
h3{font-size:1.34rem;letter-spacing:-.025em}
p{line-height:1.6;color:var(--muted)}
small,time{color:var(--muted);font-size:.875rem;display:block;font-weight:400}
img,video{display:block;width:100%;object-fit:cover}
.wrap{width:min(1280px,90%);margin:auto}
header{background:#0d0b16c7;backdrop-filter:blur(26px) saturate(1.4);border-bottom:1px solid #ffffff14;position:sticky;top:0;z-index:5}
.bar,.row,.line,.tools,.section,footer,nav,nav a,.brand,.tabs,.viewerbar,.social,.portraits,.steps,.dots,.badge,.over{display:flex;align-items:center;gap:14px}
.line,.bar,.viewerbar{justify-content:space-between}
.bar{height:80px}
.brand{gap:9px}
nav{height:100%;gap:clamp(18px,2.9vw,46px);position:relative}
nav a{height:100%;position:relative;gap:7px;letter-spacing:-.02em;color:#d4d0e0;font-weight:700;transition:color .25s}
nav a:not(.club) svg{display:none}
nav .club,.over{color:var(--gold)}
nav a[aria-current]{color:var(--pink)}
nav i{position:absolute;height:3px;border-radius:4px;left:0;bottom:-1px;background:#ff72b4;box-shadow:0 0 15px #ff5daa99;transition:width .48s var(--ease),transform .48s var(--ease)}
nav i:after{content:'';position:absolute;inset:-28px -12px 0;background:radial-gradient(ellipse at bottom,#ff58ab25,transparent 73%)}
.tools{gap:9px}
.circle,.profile{width:43px;height:43px;position:relative;border-radius:50%;flex:none}
.tools .circle{background:#ffffff08;border:1px solid #ffffff12}
.profile{margin-left:10px;border:2px solid var(--pink);padding:2px;box-shadow:0 0 20px #ff5a9a23}
.face{height:100%;border-radius:50%;aspect-ratio:1}
.unread:after,sup{content:'';position:absolute;top:7px;right:9px;border-radius:20px;background:#ff65aa;width:7px;height:7px;box-shadow:0 0 0 2px #241928}
sup{top:-3px;right:-4px;width:18px;height:18px;line-height:18px;font-size:.75rem}
main.wrap{padding-top:30px;min-height:80vh}
.glass,.badge,.gate,.tabs,.sub,.access{background:linear-gradient(130deg,#ffffff12,#f0e2ff05),#15121e7d;border:var(--line);backdrop-filter:blur(19px) saturate(1.4);box-shadow:inset 0 1px #fff1,0 5px 16px #0a031024}
.primary,.sub,.gold{font-size:.96rem;min-height:48px;padding:0 24px;border-radius:999px;position:relative;overflow:hidden}
.primary{color:#230c1a;background:linear-gradient(106deg,#ff9ec8,#ff6dab);box-shadow:0 6px 24px #fc579941,inset 0 1px #ffdfef88}
.gold{color:#311c0c;background:linear-gradient(110deg,#ffebbf,#f6ba6c);box-shadow:0 6px 23px #ffb13c23}
.primary:after,.gold:after{position:absolute;content:'';inset:-100% auto -100% -40%;width:30%;transform:rotate(25deg);background:linear-gradient(90deg,transparent,#ffffff70,transparent);transition:left .7s}
.sub{min-height:42px;padding:0 19px;font-size:.9rem}
.feature,.banner{position:relative;overflow:hidden;border-radius:30px;isolation:isolate;background:#151021;box-shadow:0 16px 55px #07041050}
.feature:after,.banner:after{position:absolute;inset:0;pointer-events:none;content:'';border-radius:inherit;border:1px solid #ffffff29}
.feature{height:clamp(394px,31.5vw,456px)}
.slide,.heroimg,.banner>img,.slide:after,.banner:before,.petals{position:absolute;inset:0;height:100%;width:100%;pointer-events:none}
.slide,.banner{display:flex;align-items:center}
.slide{pointer-events:auto}
.heroimg,.banner>img{animation:appear .72s var(--ease) both,drift 22s ease-in-out infinite alternate;z-index:-3}
.slide:after,.banner:before{content:'';z-index:-2;background:linear-gradient(90deg,#090917e8 0%,#100d218a 35%,transparent 61%),linear-gradient(0deg,#0d091864,transparent 32%)}
.copy,.banner>div:not(.petals){position:relative;padding-left:5%;width:54%;z-index:1;pointer-events:auto}
.copy>*{animation:rise .67s var(--ease) both}
.copy h1,.banner h1,.store h2{font-size:clamp(2.8rem,5.1vw,4.6rem);letter-spacing:-.056em;line-height:1.1;margin:16px 0;animation-delay:.06s}
.copy p,.banner p{max-width:400px;width:90%;font-size:1.08rem;line-height:1.55;color:#e3def0;text-shadow:0 2px 6px #0006;animation-delay:.1s}
.copy .row,.banner p+button{margin-top:30px;animation-delay:.16s}
.copy .save{height:48px;width:48px}
.dots,.steps{position:absolute;bottom:24px;z-index:2}
.dots{left:50%;transform:translateX(-50%);gap:0;bottom:16px}
.dots button{padding:14px 4px}
.dots i{width:8px;height:8px;background:#fff8;border-radius:10px;box-shadow:0 1px 5px #0003;transition:.3s}
.dots .current i{width:30px;background:#fff}
.steps{right:26px;gap:10px}
.steps .glass{background:#100f2070;border-color:#fff4}
.badge,.gate{border-radius:99px;gap:7px;padding:7px 13px;width:max-content;font-size:.8125rem;font-weight:700;line-height:1.25;color:white}
.rose{background:#ff6ba21f;border-color:#ff8dc855;color:#ff9bc7;font-size:.875rem;padding:8px 15px}
.blue{background:#0f2542ae;color:#b1e6ff;border-color:#88d4ff55}
.lilac{background:#2c1f46ce;color:#e2c7ff;border-color:#c49bff50}
.amber{background:#352013b0;color:#ffdfa0;border-color:#ffc47855}
.petals{z-index:-1;overflow:hidden}
.petals i{position:absolute;background:linear-gradient(30deg,#ff65ac,#fff);width:12px;height:6px;border-radius:95% 0 80% 10%;filter:drop-shadow(0 0 6px #ff408a);animation:petal 10s linear infinite}
.petals i:nth-child(3n){filter:blur(2px);width:19px;height:9px}
@keyframes petal{0%{top:-6%;opacity:0;transform:translateX(84px) rotate(5deg)}24%{opacity:.55}55%{transform:translateX(-15px) rotate(190deg) scale(.8)}82%{opacity:.6}100%{top:105%;transform:translateX(-115px) rotate(390deg);opacity:0}}
@keyframes drift{to{transform:scale(1.04)}}
@keyframes appear{from{opacity:.25}to{opacity:1}}
@keyframes rise{from{opacity:0;transform:translateY(17px)}to{opacity:1;transform:none}}
.section{margin:39px 0 22px;gap:12px}
.section h2,.section h1{margin-right:auto}
.section.title{margin:12px 0 26px}
.tabs{width:max-content;max-width:100%;border-radius:99px;padding:4px;gap:2px;background:#ffffff06;box-shadow:inset 0 1px #fff1}
.scroller{overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
.tabs button{font-size:.9rem;white-space:nowrap;min-height:36px;border-radius:99px;padding:0 19px;color:#c5c1d2;flex-shrink:0}
.tabs button[aria-pressed=true]{color:#ff95c3;background:linear-gradient(120deg,#ff78b633,#ff78b618);box-shadow:inset 0 0 0 1px #ff8aca3d}
.flip svg{transform:rotate(180deg);color:var(--pink)}
.panel{position:relative;overflow:hidden;border:1px solid #ffffff17;border-radius:22px;background:linear-gradient(125deg,#ffffff0b,#fff1 120%),#11101bee;box-shadow:0 9px 23px #05020a24;transition:border-color .3s,box-shadow .3s}
.cards,.tiles,.stream,.posts,aside{display:grid;gap:var(--gap)}
.cards{grid-template-columns:repeat(3,minmax(0,1fr))}
#results article{animation:rise .55s var(--ease) var(--delay,0s) backwards}
.full{width:100%;display:block;text-align:left;position:relative}
.frame{position:relative;aspect-ratio:1.75;overflow:hidden;background:#141121}
.frame img,.tile img,.media img{height:100%;transition:transform .65s var(--ease)}
.card>.save,.tile>.save,.frame .badge,.media .badge,.tile .badge{position:absolute;top:14px;left:14px}
.card>.save,.tile>.save{right:14px;left:auto;width:37px;height:37px;background:#0e0c1a80;border-color:#fff3}
.save svg{width:18px}
.on{color:var(--pink)!important}
.on svg{fill:currentColor;animation:bump .45s var(--ease)}
@keyframes bump{30%{transform:scale(1.3) rotate(-12deg)}}
.info{padding:19px 22px 24px}
.info h3{margin:8px 0}
.info p{font-weight:400}
.more,.blank{grid-column:1/-1;justify-self:center}
.blank{padding:44px 20px;width:100%;display:grid;justify-items:center;gap:16px;text-align:center}
.portraits{gap:20px;margin-top:22px}
.portraits button{font-size:.9rem;flex-direction:column;gap:6px;color:#dcd8eb;min-width:72px}
.portraits .face{width:70px;height:70px;padding:3px;border:1px solid #fff3;transition:border .25s,transform .28s var(--ease)}
.portraits .picked{color:var(--pink)}
.picked .face{border:2px solid var(--pink);padding:2px}
.galleryPage .line{margin:24px 0 16px}
.text{color:var(--pink);font-size:.9rem}
.tiles{grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.tiles.dense{grid-template-columns:repeat(5,minmax(0,1fr))}
.tile,.tile .full{aspect-ratio:2/3}
.tile{background:radial-gradient(ellipse at center,#644366,#171021)}
.tile .full{height:100%}
.caption{position:absolute;inset:auto 0 0;padding:50px 16px 16px;background:linear-gradient(transparent,#0b0714dc);line-height:1.25}
.locked>img{filter:blur(24px) brightness(.65);transform:scale(1.2)}
.gate,.access{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;color:var(--gold);padding:10px 16px}
.feedPage.wrap{max-width:1080px}
.stream{grid-template-columns:minmax(0,2fr) minmax(295px,1fr);align-items:start;gap:32px}
.stream>div{min-width:0}
.posts{margin-top:20px;grid-template-columns:minmax(0,1fr)}
aside{position:sticky;top:106px}
aside .panel,.notice{padding:20px}
aside .portraits{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 4px}
aside .portraits button{min-width:0;font-size:.83rem}
aside .face{width:54px!important;height:54px!important}
aside .text{margin-top:15px}
.entry{display:flex;gap:14px;text-align:left;justify-content:start;padding:14px 0;width:100%;font-size:.96rem}
.entry+.entry,.menu+.menu{border-top:1px solid #ffffff12}
.entry img{width:66px;height:56px;border-radius:12px;flex-shrink:0}
.entry small{margin-top:3px;font-size:.8rem}
.user,.social{padding:15px 20px}
.user .face{width:42px;height:42px}
.user time,.social .save{margin-left:auto}
.media{overflow:hidden;background:#090810}
.media img{height:auto;max-height:78vh;object-fit:contain}
.social{gap:22px;padding-block:10px}
.social .save{border:0;background:none;box-shadow:none;width:36px;height:36px}
.post{padding-bottom:22px}
.post h3,.post p{padding:0 20px;font-size:1.08rem}
.post p{margin-top:7px;font-size:1rem}
.banner{height:320px}
.premium h1{color:#ffdf9a}
.over{gap:8px;font-size:.9rem;font-weight:700}
.banner p+button{margin-top:20px}
.plans .plan{display:flex;flex-direction:column}
.plan>img{height:170px;mask-image:linear-gradient(black 58%,transparent);object-position:50% 32%}
.plan .info{display:flex;flex-direction:column;flex:1;padding-top:0}
.plan h3{font-size:1.8rem}
.plan.p1{background:linear-gradient(155deg,#3b2734,#231a1f);border-color:#e8bc7480}
.price{font-size:1.5rem;font-weight:700;color:var(--gold);margin-block:5px}
.price small{display:inline}
.plan p{margin:8px 0 22px;flex:1}
.gap{margin-top:32px}
details{border-bottom:var(--line)}
summary{display:flex;justify-content:space-between;align-items:center;font-size:1.06rem;font-weight:700;list-style:none;padding:22px 0}
summary::-webkit-details-marker{display:none}
summary svg{transition:transform .3s}
details[open] svg{transform:rotate(45deg)}
details p{max-width:720px;margin-bottom:24px;animation:rise .35s var(--ease)}
.store img{width:70%;left:auto;mask-image:linear-gradient(90deg,transparent,black 45%)}
.store:before{background:linear-gradient(90deg,#191024 18%,#151020c4 35%,transparent 72%)}
.store h2{font-size:clamp(2.6rem,4vw,3.8rem)}
.store .over{color:#ffa3c9}
.shopPage .section:not(.title){justify-content:space-between}
.note{font-size:.9rem;margin-bottom:18px}
.buy{padding:0 22px 20px;font-size:1.3rem}
.buy button{min-height:42px;padding:0 15px;font-size:.87rem}
.shopPage .info{padding-bottom:12px}
footer.wrap{margin-top:60px;border-top:var(--line);padding:26px 0 40px;color:var(--muted);font-size:.86rem;gap:22px;flex-wrap:wrap}
footer span{margin-right:auto}

.freeze{overflow:hidden}
dialog{background:linear-gradient(135deg,#242033f5,#13101ef7);color:white;backdrop-filter:blur(30px);width:min(540px,94%);max-width:100%;max-height:88dvh;border:var(--line);border-radius:26px;padding:32px;box-shadow:0 40px 120px #000b;overscroll-behavior:contain}
dialog::backdrop{background:#05040cca;backdrop-filter:blur(12px);animation:appear .24s}
dialog h2{font-size:1.75rem;padding-right:42px;margin:2px 0 18px}
dialog:has(.back) h2{padding-left:42px}
dialog p{margin:14px 0 20px;overflow-wrap:anywhere}
dialog .close,dialog .back,.left,.right,.magnify{position:absolute;top:20px;right:18px;z-index:3}
dialog .back,.left{left:16px;right:auto}
.cover{height:225px;margin-top:18px;border-radius:18px}
.menu{width:100%;justify-content:start;padding:17px 0;gap:12px}
.compare{display:block;text-align:left}
.compare p{font-weight:400;margin:6px 0 0}
dialog .user{padding:10px 0}
label{display:flex;align-items:center;gap:12px;margin:20px 0;cursor:pointer}
input{width:100%;background:#08071277;border-radius:16px;border:var(--line);padding:13px 15px;min-width:0}
input[type=checkbox]{width:20px;height:20px;flex-shrink:0;accent-color:var(--pink)}
#comment,.previews{display:flex;gap:12px;margin:16px 0}
.previews button{flex:1}
.previews img{height:170px;border-radius:12px}
#comment button{padding:0 16px}
.viewer{background:#0b0a10;width:min(1140px,96%);padding:0;max-height:96dvh}
.viewer h2{position:absolute;clip-path:inset(100%)}
.screen{position:relative;display:grid;place-items:center;overflow:hidden;height:calc(94dvh - 86px)}
.screen img,.screen video{width:100%;height:100%;position:absolute;inset:0;object-fit:contain;animation:appear .4s}
.screen.zoom{overflow:auto;display:block}
.zoom img{width:180%;height:auto;max-height:none;position:static}
.left,.right{top:48%}
.magnify{right:74px}
.zoom .magnify{position:sticky;bottom:15px;left:45%}
.access{border-radius:20px;flex-direction:column;gap:18px;padding:24px;text-align:center;min-width:240px}
.viewerbar{padding:8px 22px;min-height:80px;background:#1a1622}
.viewerbar .social{padding:0}
#toast{position:fixed;bottom:92px;left:50%;transform:translate(-50%,25px);background:#352842f5;color:#fff;padding:14px 25px;border:var(--line);border-radius:30px;font-weight:700;font-size:.92rem;z-index:8;opacity:0;transition:.3s;pointer-events:none;width:max-content;max-width:94vw;box-shadow:0 10px 30px #0006}
#toast.show{transform:translate(-50%,0);opacity:1}
@media(hover:hover){
 nav a:hover,.menu:hover,.entry:hover,footer button:hover,.social button:hover,.tabs button:hover,summary:hover{color:var(--pink)}
 .glass:hover,.tools .circle:hover,.sub:hover{background:#50405c99;border-color:#fff5}
 .primary:hover,.gold:hover,.sub:hover,.circle:hover,.profile:hover{transform:translateY(-2px)}
 .primary:hover:after,.gold:hover:after{left:110%}
 .card:hover,.tile:hover{border-color:#ff8bb761;box-shadow:0 12px 32px #09060d80}
 .card:hover img,.tile:not(.locked):hover img,.portraits button:hover .face{transform:scale(1.055)}
}
@media(max-width:1100px){
 .wrap{width:94%}.bar{height:72px}nav{gap:18px;font-size:.92rem}.tools{gap:5px}.profile{margin-left:3px}
 .copy p{font-size:1rem}.feature{height:370px}.info{padding:16px}.frame{aspect-ratio:1.45}
 :host{--gap:16px}.buy{padding:0 16px 16px}.stream{gap:20px}
}
@media(max-width:940px){
 html{scrollbar-gutter:auto}
 header{backdrop-filter:none;background:transparent;border:0}
 .bar:before{content:'';position:fixed;inset:0 0 auto;height:65px;background:#0d0b16cf;backdrop-filter:blur(26px);border-bottom:1px solid #fff1;z-index:-1}
 .bar{height:65px}.brand{gap:6px}.brand svg:first-child{width:32px}.brand svg+svg{width:89px}
 nav{position:fixed;bottom:calc(10px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(540px,96%);height:68px;border:1px solid #ffffff29;background:linear-gradient(110deg,#231f35dd,#15111fde);border-radius:25px;box-shadow:inset 0 1px #fff1,0 12px 30px #03010abf;backdrop-filter:blur(23px) saturate(1.4);justify-content:space-evenly;gap:0;overflow:hidden}
 nav a{flex:1;flex-direction:column;gap:4px;justify-content:center;line-height:1.2;font-size:.75rem;white-space:nowrap;letter-spacing:-.03em}
 nav a:not(.club) svg{display:block}nav .club svg{width:21px;height:21px}nav i{top:0;bottom:auto;height:100%;background:radial-gradient(ellipse at center,#fb74b228,transparent 74%);box-shadow:none;pointer-events:none}
 nav i:after{background:var(--pink);border-radius:6px;top:0;height:3px;width:28px;left:calc(50% - 14px);box-shadow:0 0 12px #fb519f}
 main.wrap{padding-top:18px}footer.wrap{padding-bottom:calc(110px + env(safe-area-inset-bottom))}
 .cards{grid-template-columns:repeat(2,minmax(0,1fr))}.plans{grid-template-columns:repeat(3,minmax(0,1fr))}
 .feature{height:350px}.copy{width:60%}.copy h1{font-size:clamp(2rem,5.4vw,3rem)}
 .slide:after{background:linear-gradient(90deg,#090917f0 0%,#100d218a 45%,transparent 80%)}
 .tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.tiles.dense{grid-template-columns:repeat(4,minmax(0,1fr))}
 .tabs button{padding:0 14px}
 .stream{display:block;max-width:680px;margin:auto}.stream aside{display:none}.feedPage.wrap{max-width:680px}
 .frame{aspect-ratio:1.7}.plan>img{height:128px}
}
@media(max-width:720px){
 :host{--gap:14px}
 .section{flex-wrap:wrap;margin:27px 0 16px;gap:10px}
 .newsPage .section .tabs,.shopPage .section .tabs{order:3;flex:0 0 100%}
 .newsPage .section h2{flex:1}
 .newsPage .section{display:grid;grid-template-columns:minmax(0,1fr) auto}
 .newsPage .section .tabs{grid-column:1/-1}
 .tabs{gap:0}
 .tabs button{padding:0 10px;flex:1;font-size:.84rem}
 .section.title{margin:4px 0 18px}
 .galleryPage>.tabs,.stream .tabs{width:100%}
 .plans{grid-template-columns:1fr}
 .plan>img{position:absolute;right:0;top:0;width:45%;height:100%;mask-image:linear-gradient(90deg,transparent 0%,#0007 60%,#0009)}
 .plan .info{position:relative;padding:20px}
 .plan p{width:75%;text-shadow:1px 1px 3px #000;color:white}
 .banner,.feature{height:420px}
 .copy,.banner>div:not(.petals){align-self:flex-end;width:100%;padding:0 24px 48px}
 .copy p,.banner p{width:94%;font-size:.98rem;line-height:1.45}
 .copy h1,.banner h1,.store h2{font-size:2.5rem;margin:10px 0}
 .copy .row,.banner p+button{margin-top:18px}
 .slide:after,.banner:before,.store:before{background:linear-gradient(0deg,#100c1dfc 2%,#100c1de3 31%,#130c2250 63%,transparent 86%)}
 .heroimg,.banner>img,.store>img{width:100%;height:76%;mask-image:linear-gradient(black 68%,transparent)}
 .banner>div:not(.petals){padding-bottom:26px}
 .dots{bottom:4px}.steps{top:14px;right:14px;bottom:auto;gap:6px}
 .steps .circle{width:36px;height:36px}
 .shopPage .section:not(.title){flex-wrap:nowrap}.shopPage .section:not(.title) .tabs{flex:1 1 0;order:0}
 .shopPage .section:not(.title) .tabs button{padding:0 10px}
 .badge{font-size:.78rem;padding:6px 10px}
 .tile>.save,.card>.save,.frame .badge,.tile .badge{top:10px}
 .tile>.save,.card>.save{right:10px}
 .tile>.save{width:34px;height:34px}
 .tile .badge,.frame .badge{left:10px}
 .tiles{gap:10px;grid-template-columns:repeat(2,minmax(0,1fr))}.tiles.dense{grid-template-columns:repeat(3,minmax(0,1fr))}
 .dense .caption,.dense .save{display:none}
 .tile{border-radius:15px}.gate{font-size:.8rem;padding:7px 10px}
 .caption{font-size:.86rem;padding:30px 12px 12px}
 .portraits{gap:12px;margin-top:18px}.portraits .face{width:58px;height:58px}.portraits button{min-width:58px;font-size:.83rem}
 .galleryPage .line{margin:16px 0 12px}
 dialog{padding:22px;border-radius:22px}
 dialog h2{font-size:1.42rem;margin-top:5px}
 dialog .close,dialog .back,.magnify{top:14px}
 .viewer{width:100%;height:100dvh;max-height:100dvh;border:0;border-radius:0}
 .viewerbar{padding:12px 16px;gap:6px;min-height:calc(94px + env(safe-area-inset-bottom));padding-bottom:calc(12px + env(safe-area-inset-bottom))}
 .viewerbar b{font-size:.9rem}.viewerbar .social{gap:10px;font-size:.85rem}
 .screen{height:calc(100dvh - 94px - env(safe-area-inset-bottom))}
 .left,.right{width:36px;height:36px;top:auto;bottom:38px}
 .previews img{height:130px}
}
@media(max-width:560px){
 .wrap{width:calc(100% - 28px)}
 .tools .circle{background:none;border:0;width:38px;height:40px}
 .tools{gap:2px}.profile{width:38px;height:38px}
 main.wrap{padding-top:14px}.feature,.banner{border-radius:23px}
 .heroimg,.banner>img,.store>img{height:69%}
 .heroimg.slide0{object-position:77% center!important}
 .copy,.banner>div:not(.petals){padding-inline:19px}
 .copy h1,.store h2{font-size:clamp(1.8rem,8.6vw,2.52rem)}
 .copy p{width:100%}
 .feature{height:clamp(400px,108vw,460px)}
 .banner{height:390px}
 .primary,.gold{font-size:.9rem;padding:0 18px}
 .cards{grid-template-columns:1fr;gap:19px}
 .frame{aspect-ratio:1.78}.info{padding:17px 18px 20px}
 h3{font-size:1.23rem}
 .tabs button{font-size:clamp(.76rem,3.35vw,.9rem);padding:0 7px;min-height:37px}
 .tabs{padding:3px}.newsPage .tabs,.shopPage .tabs{width:100%}
 .tabs button[aria-pressed=true]{min-width:46px}
 .section.title h1{font-size:1.8rem}
 .section .sub{padding:0 13px}
 .shopPage .section:not(.title) .tabs button{padding:0 7px}
 .section .circle{width:39px;height:39px}
 .posts{margin-top:15px}.user,.social{padding:12px 15px}.social{padding-block:7px}
 footer.wrap{gap:12px;font-size:.81rem;margin-top:34px}
 footer span{min-width:50%}
}
@media(max-width:370px){
 nav a{font-size:.685rem}.brand svg+svg{width:74px}.brand svg:first-child{width:28px}
 .copy h1{font-size:1.8rem}.copy p{font-size:.9rem}.copy .primary{padding:0 12px}.copy .row{gap:8px}
 .tabs button{padding:0 6px}.viewerbar .social button{gap:3px}.viewerbar .social{gap:6px}
}
.still *,.still *:before,.still *:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
.still .petals{display:none}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}


#results article.waiting{animation-play-state:paused}
.narrow{display:none}
dialog .portraits{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 6px}
dialog .portraits button{min-width:0}
dialog .portraits .face{width:min(60px,14vw);height:auto}
@media(min-width:941px){
 .galleryPage{display:grid;grid-template-columns:auto 1fr;align-content:start;align-items:center}
 .galleryPage .title{grid-area:1/1/2/3;margin-bottom:12px}
 .galleryPage>.tabs{grid-area:1/2/2/3;justify-self:end;margin-right:134px}
 .galleryPage .portraits{grid-column:1/-1;margin-top:16px;justify-content:space-between;background:linear-gradient(100deg,#181329bd,#31203888),url(./design/art/37.webp) center 55%/cover;border-radius:26px;padding:17px 5%;border:var(--line)}
 .galleryPage .line,.galleryPage .tiles{grid-column:1/-1}
}
@media(max-width:940px){.narrow{display:inline-flex}}
@media(max-width:720px){
 .tabs button,.tabs button[aria-pressed=true]{flex:1 0 auto;min-width:max-content}
 .premium>img{object-position:96% center!important}
 .shopPage .section:not(.title){gap:6px}
 .shopPage .section:not(.title) .tabs button{padding:0 6px}
 .shopPage .section:not(.title) .tabs{flex:1 1 auto}
 .heroimg.slide0{object-position:76% 50%!important}
 .heroimg.slide1{object-position:70% 22%!important}
 .banner.store>img{object-position:60% 22%!important}
}
@media(max-width:360px){
 .tabs button{padding-inline:6px}
 .shopPage .section:not(.title) .tabs button{padding:0 5px}
}
@media(max-width:340px){
 .shopPage .section:not(.title) .tabs button{font-size:.75rem}
 .bar .tools .circle{width:34px}
}

.entry .soft{filter:blur(8px) brightness(.6);clip-path:inset(3px round 12px)}

/* Zero + personal space */
nav{gap:clamp(16px,2.1vw,36px)}nav i{pointer-events:none}
#more{gap:7px;position:relative;color:#d4d0e0;height:100%}#more:hover,#more[aria-expanded=true],.skin[data-page=characters] #more{color:var(--pink)}
.tools .circle{flex-shrink:0}
.skin.zero{--bar:80px;background:transparent}
.zero header{background:#0d0a15b5}
.zero footer{display:none}
.worldPage.wrap{width:100%;padding:0;min-height:0}
.worldStage{height:calc(100dvh - var(--bar) - 1px);min-height:480px;overflow:hidden;position:relative;display:flex;align-items:center;isolation:isolate;background:#120a19}
.worldStage:before,.worldStage:after{content:'';position:absolute;inset:0;z-index:-3;background:linear-gradient(90deg,#0d091586 0%,#1c102078 45%,#120c1cde 73%,#120b16ad),url(./design/stage.webp) center 40%/cover}
.worldStage:after{z-index:-1;background:linear-gradient(0deg,#0d0817f5,transparent 27%),linear-gradient(90deg,#09091665,transparent 53%);pointer-events:none}
#zeroVideo{width:52%;height:100%;position:absolute;right:5%;top:0;object-fit:contain;object-position:center bottom;mix-blend-mode:screen;z-index:-2;mask-image:linear-gradient(90deg,transparent 0%,black 14%,black 86%,transparent)}
.zeroCopy{margin-left:max(7%,(100vw - 1300px)/2);width:46%;position:relative;z-index:1;text-shadow:0 3px 28px #10071f;animation:rise .75s var(--ease)}
.zeroCopy h1{font-size:clamp(4rem,7.6vw,8.5rem);letter-spacing:-.07em;font-weight:800;line-height:1.04}
.zeroCopy h1 span{color:#ff95c0;background:linear-gradient(130deg,#ffe4f2 4%,#ff91c1 51%,#ff5eab);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;text-shadow:none}
.zeroCopy p{font-size:clamp(1rem,1.5vw,1.4rem);max-width:390px;line-height:1.48;color:#f3e8fa;margin:21px 0 32px;text-wrap:balance}
.zeroCopy .row button{min-height:54px;padding-inline:30px;font-size:1.05rem}
.zeroCopy .sub{background:#2518228c;color:#ffe1a7;border-color:#ffc66d55}
.movieTools{position:absolute;bottom:40px;right:5%;display:flex;gap:12px}
.allFaces{margin-top:42px;font-size:.95rem}
.faceStack{display:flex;margin-right:8px;padding-left:9px}
.faceStack img{width:42px;border:2px solid #251324;margin-left:-9px;transition:transform .28s}
.allFaces:hover img:nth-child(even){transform:translateY(-5px)}
.worldStage .petals{z-index:0}
.drawer{margin:auto max(3%,(100vw - 1280px)/2) auto auto;width:430px;max-height:calc(100dvh - 26px);padding:22px;border-radius:30px;background:linear-gradient(160deg,#2c1e39e8,#15121fec 60%,#15101af5);backdrop-filter:blur(32px);overflow:auto;scrollbar-width:thin}
.drawer[open]{animation:drawerIn .41s var(--ease)}
@keyframes drawerIn{from{transform:translateX(65px);opacity:0}}
.drawer #modalTitle{position:absolute;clip-path:inset(100%);height:1px}
.drawer .close{top:26px}
.person,.item,.clubStrip,.memberPass,.identity,.savedLine,.paneTitle,.readBtns,.blockTitle,.stepsVK,.choice,.shortcuts button,.sidebar button,.utilities button{display:flex;align-items:center;gap:14px}
.person,.item,.clubStrip,.sidebar button{width:100%;justify-content:start;text-align:left}
.person{width:calc(100% - 44px);border-radius:16px}
.person>span:nth-child(2),.item span,.clubStrip span,.memberPass div,.identity div{min-width:0;flex:1}
.person b{font-size:1.3rem;display:block;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;line-height:1.3}
.person small,.clubStrip small,.item small{font-size:.875rem;line-height:1.3;margin-top:3px}
.userRing{border-radius:100%;display:grid;place-items:center;flex:none;width:56px;height:56px;padding:3px;background:linear-gradient(145deg,#ffa0ce,#674576 72%);box-shadow:0 4px 20px #ec538528}
.userRing .face{border:2px solid #26172b;object-fit:cover}
.shortcuts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:18px 0 12px}
.shortcuts button,.duo button,.sidebar button.focusTab{border-radius:17px;border:var(--line);background:linear-gradient(140deg,#ffffff10,#ffffff04);font-size:.9rem;gap:9px}
.shortcuts button{flex-direction:column;min-height:82px}
.shortcuts svg,.item>svg:first-child,.sidebar button.focusTab,.settingsActive{color:#ff9ac6}
.shortcuts button:first-child svg{color:#b4bdff}
.shortcuts button:last-child svg{color:#cab5f9}
.clubStrip,.memberPass{border:1px solid #f3cb8840;position:relative;color:#ffe1ab;padding:18px;border-radius:19px;background:linear-gradient(100deg,#22151afa 4%,#301d29de 51%,#28182738),url(./design/art/37.webp) center/cover;font-size:1.16rem}
.clubStrip small{color:#f4dfd1}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 15px}
.duo button{height:92px;position:relative;isolation:isolate;overflow:hidden;align-items:end;justify-content:start}
.duo img,.duo button:after{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
.duo button:after{content:'';background:linear-gradient(28deg,#100b1eef 8%,#100c2199 37%,transparent 80%);z-index:-1}
.duo span{display:flex;gap:7px;padding:13px;font-size:1rem}
.item{padding:16px 3px;border-bottom:1px solid #fff1;font-size:.98rem}
.item>svg:last-child,.person>svg:last-child{color:#adaaBC}
.item .face{width:52px;height:52px}
.item.danger,.item.danger svg{color:#ff9da7}
.utilities .item{padding:12px 4px}
.utilities .item:last-child{border-bottom:0}
.utilities .pcSwitch{display:none}
.fast{display:flex;justify-content:space-between;border-top:var(--line);padding-top:12px;margin:5px -5px 0}
.fast>*{display:flex;flex-direction:column;gap:5px;align-items:center;flex:1;font-size:.75rem;color:#c9c4d6;font-weight:bold}
.accountGrid{display:grid;grid-template-columns:280px 1fr;gap:26px;max-width:1120px;margin:0 auto;align-items:start}
.sidebar{padding:10px;position:sticky;top:104px}
.sidebar button{color:#d8d1e5;padding:14px;border:1px solid transparent;font-size:.94rem;border-radius:15px}
.sidebar button.focusTab{font-size:.94rem}
.accountBody{min-width:0}
.identity{position:relative;min-height:173px;gap:20px;padding:4%;border:var(--line);border-radius:24px;overflow:hidden;background:linear-gradient(100deg,#180e23ef,#20112792 58%,#160d1f24),url(./design/art/37.webp) center/cover}
.identity .userRing{width:100px;height:100px}
.identity h1{font-size:2.2rem;overflow-wrap:anywhere;margin:3px 0 7px;text-shadow:0 2px 6px #0007}
.identity div span{font-size:.88rem;color:#ffdfaa;font-weight:700}
.accountInner{padding:25px;margin-top:16px}
.accountInner>.shortcuts{margin-top:0}
.accountInner .shortcuts button{font-size:1rem;min-height:92px}
.blockTitle,.paneTitle{margin:27px 0 16px;justify-content:space-between}
.paneTitle{margin-top:0;justify-content:start}
.paneTitle h2{font-size:1.55rem}
.accountList{display:grid;grid-template-columns:1fr 1fr;column-gap:28px;margin-top:18px}
.reading{display:grid;align-items:center;grid-template-columns:105px 1fr auto;gap:16px;background:#ffffff06;padding:14px;border-radius:17px;margin-top:10px}
.reading img{height:104px;border-radius:12px}
.reading h3{font-size:1.05rem;margin-bottom:4px}
.reading progress{width:100%;height:6px;border:0;border-radius:9px;overflow:hidden;accent-color:var(--pink)}
.reading progress::-webkit-progress-bar{background:#ffffff20}
.reading progress::-webkit-progress-value{background:var(--pink)}
.reading small{font-size:.8125rem}
.readBtns{gap:4px}
.readBtns .circle{background:#ffffff09}
.readBtns .sub,.memberPage a.sub,.emptyView a,.clubHelp a,.accountInner>a,.guestCard .sub,a.sub{display:inline-flex;align-items:center;justify-content:center;font-weight:700}
#libSearch{margin:20px 0 6px}
.savedLine{border-bottom:1px solid #fff1}
.savedLine .entry{flex:1}
.emptyView,.guestCard{text-align:center;padding:36px 8%}
.emptyView p,.guestCard p,.accountInner>p{margin:16px 0 24px}
.guestCard{max-width:640px;margin:auto;padding-top:0}
.guestCard>img{width:124%;margin:0 -12% 25px;height:180px;mask-image:linear-gradient(black,transparent)}
.guestCard button{margin:5px}
.cast{display:grid;grid-template-columns:repeat(4,1fr);gap:18px}
.castCard,.bioArt{position:relative;aspect-ratio:3/4;border-radius:22px;border:var(--line);overflow:hidden;background:radial-gradient(ellipse at 40% 42%,#633a59,#12101f 80%)}
.castCard:nth-child(3n),.castCard:nth-child(4n){background:radial-gradient(ellipse at 40% 42%,#373758,#12101f 80%)}
.castCard img,.bioArt img{height:100%;position:absolute;inset:0;object-position:top!important;transition:transform .6s var(--ease)}
.castCard span{position:absolute;inset:auto 0 0;background:linear-gradient(transparent,#0b0714f5 75%);padding:65px 20px 16px;text-align:left;font-size:1.4rem}
.castCard>svg{position:absolute;top:14px;right:14px;background:#311935aa;color:var(--pink);border-radius:99px;width:29px;height:29px;padding:5px}
.bioArt{height:42dvh;width:100%;margin-bottom:20px}
.bioArt img{object-fit:contain}
.clubActions{margin-top:23px}
.clubActions button{min-height:46px}
.clubHelp{display:grid;grid-template-columns:2fr 3fr;gap:9%;margin:48px 0}
.clubHelp h2{font-size:1.8rem}
.clubHelp ol{padding:10px 0 0 25px}
.clubHelp li{margin:16px 0;padding-left:6px}
.clubHelp li::marker{font-weight:bold;color:var(--gold)}
#plans,#catalog{scroll-margin-top:106px}
.checks{padding:0;list-style:none;flex:1;margin:10px 0 22px}
.checks li{display:flex;align-items:center;gap:8px;margin:8px 0;line-height:1.4;color:#e4dff0}
.checks svg,.comparison span{color:var(--gold)}
.clubSample,.offer{position:relative;isolation:isolate;overflow:hidden;border-radius:18px;border:var(--line);height:180px;display:flex;flex-direction:column;gap:10px;background:#181223}
.clubSample img,.offer img{position:absolute;inset:0;height:100%;z-index:-1}
.clubSample img{filter:blur(17px) brightness(.53);transform:scale(1.3)}
.clubSample span{color:var(--gold)}
.clubSample svg{margin-right:5px}
.offer{align-items:flex-start;padding:24px;margin:15px 0 22px}
.offer img{width:70%;margin-left:auto;mask-image:linear-gradient(90deg,transparent,#000 65%)}
.offer .price{font-size:2rem}
.offer small{display:block;color:white}
.comparison{border-collapse:collapse;width:100%;margin-top:20px;font-size:.92rem}
.comparison td,.comparison th{text-align:center;padding:14px 3px;border-bottom:var(--line)}
.comparison th:first-child{text-align:left}
.compareButtons{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.compareButtons button{padding:0 4px}
.memberPass{margin:20px 0}
.memberPass span{font-size:.9rem}
.memberPage{max-width:960px}
.memberPage .memberPass button{display:none}
.secondary{display:block;margin-top:18px}
.stepsVK span{padding:8px 12px;background:#fff1;border-radius:12px;font-weight:bold}
.stepsVK .ok,.successIcon{color:#a7f1cf}
.successIcon{margin:24px 0}
.waitRing{height:54px;width:54px;margin:28px auto;border:4px solid #ffffff22;border-top-color:var(--gold);border-radius:50%;animation:spin 1s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.demoNote{display:block;margin:18px 0}
.choice{padding:12px;border:var(--line);border-radius:15px;margin:12px 0}
.choice:has(input:checked){border-color:#ff8ccc66;background:#ff85ba12}
select{font:inherit;background:#291c38;color:white;padding:10px;border-radius:10px;max-width:70%}
.editFace{width:84px;height:84px;margin:14px auto}
.picker{display:flex;gap:6px;margin:14px 0}
.picker button{min-width:0;flex:1}
.picker .face{width:100%;height:auto}
.filePick{display:inline-flex;cursor:pointer;margin:8px 10px 8px 0}
.filePick input{position:absolute;inset:0;opacity:0;cursor:pointer}
#uploadStatus{margin:12px 0}
.skin[data-motion=cinema] .petals i{filter:drop-shadow(0 0 7px #ff61ae)}
.skin[data-motion=cinema] #zeroVideo{animation:drift 20s infinite alternate}
.skin[data-motion=economy] :is(header,nav,dialog,.glass,.sub,.badge,.bar:before),.skin[data-motion=economy] dialog::backdrop{backdrop-filter:none;background:#181421}
@media(hover:hover){
 .item:hover,.fast>*:hover,.person:hover,.sidebar button:hover{color:var(--pink);background:#ffffff06}
 .shortcuts button:hover,.duo button:hover,.clubStrip:hover{transform:translateY(-3px);border-color:#ffffff47}
 .castCard:hover img{transform:scale(1.04)}
}


@media(max-width:1150px){
 .bar{width:96%}nav{gap:14px;font-size:.92rem}.tools{gap:3px}.tools .circle{width:38px;height:38px}.brand svg+svg{width:90px}
 .zero{--bar:72px}.accountGrid{grid-template-columns:235px 1fr}.reading{grid-template-columns:90px 1fr}.readBtns{grid-column:1/-1}
 .accountList{grid-template-columns:1fr}
}
@media(min-width:941px) and (max-width:1050px){nav{gap:13px;font-size:.87rem}.bar{gap:5px}.tools{gap:0}#more svg{display:none}.brand svg+svg{width:80px}}
@media(max-width:940px){
 .skin.zero{--bar:65px}.zero header{backdrop-filter:none;background:transparent}
 nav{gap:0}nav .club,nav .shop{display:none}
 #more{display:flex;flex-direction:column;justify-content:center;flex:1;font-size:.75rem;line-height:1.2;gap:4px;letter-spacing:-.03em}
 .skin:is([data-page=member],[data-page=profile],[data-page=club],[data-page=shop]) #more{color:var(--pink)}
 .accountGrid{display:block;max-width:710px}.sidebar{display:none}
 .identity.collapsed{display:none}
 .accountInner{margin-top:12px}
 .utilities .pcSwitch,.pc .utilities .pcSwitch{display:flex}
 .drawer{margin:auto auto 0;max-height:94dvh;border-radius:28px 28px 0 0;padding:16px 18px calc(13px + env(safe-area-inset-bottom));width:min(100%,520px)}
 .grip{height:20px;position:relative;touch-action:none}
 .grip:before{content:'';position:absolute;left:calc(50% - 23px);width:46px;height:4px;top:-5px;background:#ffffff59;border-radius:30px}
 .drawer .close{top:41px}
 .drawer[open]{animation:sheetUp .38s var(--ease)}
 @keyframes sheetUp{from{transform:translateY(100%);opacity:.5}}
 .cast{grid-template-columns:repeat(3,1fr)}
 .zeroCopy{margin-left:5%}.zeroCopy .row button{padding-inline:19px}
 .movieTools{bottom:112px}
 .worldStage:after{background:linear-gradient(0deg,#0d0915ed,transparent 45%)}
 #zeroVideo{right:0;width:58%;object-position:center center}
 .clubHelp{gap:4%}.checks li{font-size:.92rem}
}
.pc .utilities .pcSwitch{display:flex}
@media(max-width:720px),(max-width:940px) and (orientation:portrait){
 .worldStage{min-height:450px;justify-content:center}
 .worldStage:before{background:linear-gradient(0deg,#1d102855,#140a20d8 70%),url(./design/stage.webp) center/cover}
 #zeroVideo{inset:0;width:100%;height:100%;object-position:49% top;object-fit:cover;mask-image:none}
 .worldStage:after{background:linear-gradient(to top,#0a0813 0%,#0d0915cf 20%,#14091988 33%,transparent 55%)}
 .zeroCopy{align-self:flex-end;margin:0 0 calc(111px + env(safe-area-inset-bottom));width:100%;padding:0 6%;text-align:left}
 .zeroCopy h1{font-size:clamp(2.6rem,12.4vw,4.7rem)}
 .zeroCopy p{font-size:1rem;margin:10px 0 20px;max-width:290px;color:white}
 .zeroCopy .row{gap:10px}
 .zeroCopy .row button{min-height:48px;flex:1;font-size:.94rem;max-width:210px;padding:0 10px}
 .zeroCopy .sub{background:#29172399}
 .allFaces{display:none}
 .movieTools{top:18px;right:16px;bottom:auto;flex-direction:column-reverse;gap:9px}
 .movieTools .circle{background:#130e2077}
}
@media(max-width:720px){
 .tools{gap:1px}
 .cast{grid-template-columns:1fr 1fr;gap:11px}
 .castCard span{font-size:1.18rem;padding:45px 12px 12px}
 .castCard small{font-size:.8rem}
 .accountInner{padding:15px}
 .identity{min-height:135px;padding:18px;gap:13px}
 .identity h1{font-size:1.7rem}
 .identity .userRing{height:70px;width:70px}
 .identity div span{font-size:.82rem}
 .accountInner .shortcuts button,.shortcuts button{font-size:.8rem;min-height:74px;border-radius:15px}
 .shortcuts{gap:7px}
 .item{font-size:.91rem;gap:10px}
 .clubStrip,.memberPass{padding:15px;gap:11px}
 .clubStrip small,.person small,.item small{font-size:.8rem}
 .accountInner .clubStrip{font-size:1rem}
 .reading{padding:11px;gap:12px;grid-template-columns:78px 1fr}
 .reading img{height:89px}
 .readBtns{justify-content:space-between}
 .readBtns .sub{font-size:.84rem;flex:1;padding:0 7px}
 .blockTitle{gap:5px;margin:22px 0 14px}
 .blockTitle h3{font-size:1.08rem}
 .blockTitle .text{font-size:.8rem}
 .accountInner .tabs{width:100%}
 .accountInner .tabs button{padding:0 8px}
 .clubActions{gap:8px;flex-wrap:wrap}
 .clubActions button,.clubActions .gold{padding:0 13px;font-size:.83rem}
 .clubHelp{grid-template-columns:1fr;gap:30px;margin:30px 0}
 .checks{margin-bottom:20px}
 .plan .checks{max-width:73%}
 .plan .checks li{font-size:.9rem;text-shadow:0 1px 5px #111}
 .clubSamples{display:flex;overflow-x:auto;gap:12px;scroll-snap-type:x mandatory;scrollbar-width:none}
 .clubSample{flex:0 0 71%;scroll-snap-align:start;height:147px}
 .memberPass span,.memberPass small{font-size:.78rem}
 .memberPass .sub{font-size:.8rem;padding:0 10px}
 .comparison{font-size:.82rem}
 .memberPage .tabs button{padding:0 12px}
}
@media(max-width:390px){
 .duo span{padding:11px;font-size:.92rem}
 .drawer{padding-inline:14px}
 .accountInner .shortcuts button{font-size:.74rem;min-width:0}
 .accountInner{padding:12px}
 .blockTitle h3{font-size:1rem}
 .clubActions button,.clubActions .gold{padding-inline:10px;font-size:.79rem}
 .premium>div:not(.petals){padding-inline:15px}
 .stepsVK span{padding:8px;font-size:.84rem}
}
@media(max-width:370px){
 #more{font-size:.685rem}.tools .circle{width:35px}
 .memberPass .sub{font-size:.75rem}
 .zeroCopy .row button{font-size:.83rem}
 .identity .userRing{width:56px;height:56px}
 .identity{padding:11px;gap:8px}
 .comparison{font-size:.76rem}
 .clubActions button,.clubActions .gold{padding-inline:7px;font-size:.75rem}
}
@media(max-height:700px) and (max-width:940px){
 .zeroCopy{margin-bottom:96px}.zeroCopy p{display:none}.zeroCopy h1{margin-bottom:15px}
 .drawer{max-height:97dvh}.drawer .shortcuts button{min-height:64px}.duo button{height:70px}.utilities .item{padding:10px 4px}
}
@media(max-height:520px) and (orientation:landscape){
 .worldStage{min-height:285px}.zeroCopy{margin:0 0 75px;width:60%;padding-left:4%;align-self:center}
 .zeroCopy h1{font-size:2.5rem}.zeroCopy p{display:none}
 #zeroVideo{width:48%;object-fit:contain;right:0;left:auto}
 .movieTools{top:15px;bottom:auto;right:10px}.worldStage{justify-content:start}
}

.filePick{position:relative;overflow:hidden}
.filePick:focus-within{outline:2px solid var(--pink)}
.person{width:calc(100% - 55px)}
.item span,.item small{overflow-wrap:anywhere}
.clubSample.openArt{align-items:flex-start;justify-content:flex-end;padding:18px;text-shadow:0 2px 6px black}
.clubSample.openArt img{filter:none;transform:none;transition:transform .55s var(--ease)}
.clubSample.openArt:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(transparent,#12091aed)}
.clubSample.openArt img{z-index:-2}
.clubSample.openArt:hover img{transform:scale(1.05)}
@media(min-width:941px){
 #zeroVideo{width:min(52%,calc((100dvh - var(--bar)) * .67123));right:max(5%,calc(31% - (100dvh - var(--bar)) * .335615))}
}
:host{display:block;min-width:0;box-sizing:border-box}
[hidden]{display:none!important}
:host([data-part=top]) header{position:relative}
:host([data-part=top]) .bar{flex-wrap:nowrap}
:host([data-part=top]) nav{white-space:nowrap}
:host([data-part=top]) .tools .profile img{min-width:0;max-width:100%}
:host([data-part=zero]) .zero{--bar:var(--v-bar)}
:host([data-part=zero]) .worldStage{height:calc(100dvh - var(--v-bar))}
:host([data-part=drawer]) .drawer{width:100%;margin:0;max-height:none;overflow:visible;background:none;backdrop-filter:none}
:host([data-part=drawer]) .close{position:absolute;right:18px}
:host([data-part=drawer]) .drawer .person{min-height:56px}
:host([data-part=drawer]) .utilities .item.pcSwitch{display:flex}
:host([data-part=drawer]) .fast{padding-bottom:4px}
:host([data-part=drawer]) .drawer .person span{overflow:hidden}
:host([data-part=gallery]) .galleryPage{display:grid;grid-template-columns:minmax(0,1fr)}
.galleryPage .line{min-height:24px}
@media(min-width:941px){:host([data-part=gallery]) .galleryPage{grid-template-columns:auto 1fr}}
@media(max-width:940px){.galleryPage>.tabs{width:100%}}
:host([data-part=feed]) .tabs{max-width:100%}
:host([data-part=feed]) .title{margin-top:0}
:host([data-part=rail]) aside{position:static}
:host([data-part=plans]) .section{margin-top:0}
:host([data-part=shop]) .section:last-child{margin-bottom:0}
:host([data-part=story]) .info{white-space:normal}
:host([data-part=story]) .info h3{overflow-wrap:anywhere}
:host([data-part=story]) .frame img{object-position:center 25%}
:host([data-part=story]) .card{min-height:100%}
:host([data-part=story]) .frame .badge{max-width:calc(100% - 70px)}
.slide{touch-action:pan-y}
.preview{width:min(94%,1060px);padding:0;overflow:hidden}
.preview img{height:min(68dvh,580px);object-fit:contain;background:#090810}
.preview .row{padding:14px;justify-content:center}
.preview .row h3{flex:1}
@media(max-width:560px){.preview img{height:50dvh}}
@media(prefers-reduced-motion:reduce){.petals{display:none}}
.frame:has(.badge:first-child){background:linear-gradient(#130f2377,#130f23cc),url(./design/art/37.webp) center/cover}

`;
let sheet;
if('adoptedStyleSheets' in Document.prototype && 'replaceSync' in CSSStyleSheet.prototype){
  sheet=new CSSStyleSheet();
  sheet.replaceSync(styles);
}
const icons={
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l5.5 5.5',
 news:'M5 4h15a1 1 0 0 1 1 1v13a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9h3m0-5v13m4-9h8m-8 4h8m-8 4h4',
 feed:'M3 5q0-2 2-2h14q2 0 2 2v5q0 2-2 2H5q-2 0-2-2zM3 16h18M3 20h13',
 gallery:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2zM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 club:'M3.5 16L2 6l5.6 4L12 3l4.4 7L22 6l-1.5 10zM5 20h14',
 shop:'M4 7h16l1 12q0 2-2 2H5q-2 0-2-2zM8 9V6a4 4 0 0 1 8 0v3',
 bell:'M9 19q3 5 6 0M12 2c-4 0-7 3-7 8v2l-2 4q0 1 2 1h14q2 0 2-1l-2-4v-2c0-5-3-8-7-8z',
 mark:'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.6L5 21z',
 like:'M12 21S2 14.5 2 8.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3C22 14.5 12 21 12 21Z',
 close:'M6 6l12 12M6 18L18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 layers:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 book:'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
 sort:'M3 5h18M3 12h12m-12 7h6', grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 chat:'M21 11.5a9.3 8.7 0 0 1-13.2 8L3 21l1.5-5A9.2 8.7 0 1 1 21 11.5z',
 send:'M2 10L22 2l-8 20-3-9-9-3zM11 13L22 2',lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M7 10V7a5 5 0 0 1 10 0v3M12 14v3',
 check:'M4 12l5 5L20 6',play:'M6 3l15 9-15 9z',plus:'M4 12h16M12 4v16',zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6m-3-3v6',
 eye:'M2 12q10-16 20 0-10 16-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 flame:'M12 2c1 6-7 7-7 13a7 7 0 0 0 14 0c0-3-1-6-3-8 0 3-1 4-2 4 1-4-1-7-2-9z',
 settings:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0'
};
const I=(k,w=20)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const nav={news:'Новости',feed:'Лента',gallery:'Галерея',club:'Foxy Club',shop:'Магазин'};
Object.assign(icons,{
 people:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 7m2 4q4 1 4 6',
 user:'M20 21a8 7 0 0 0-16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 more:'M3 6h18M3 12h18M3 18h18',pause:'M8 5v14M16 5v14',
 shelf:'M3 4v16M7 4v16M12 9v11m3-16 6 16',
 desk:'M3 4h18v13H3zM12 17v4M8 21h8',edit:'M15 5l4 4M3 21l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L4 16z',
 time:'M3 12a9 9 0 1 0 9-9Q6 3 3 8M3 3v5h5m4-1v6l4 2',
 gem:'M2 9l5-6h10l5 6-10 12zM2 9h20M12 21L8 9l4-6 4 6z',
 exit:'M10 3H4v18h6M10 12h12m-5-5 5 5-5 5',world:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
 theme:'M19 15A8 8 0 0 1 9 4a9 9 0 1 0 10 11zM17 3v6m-3-3h6',sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'
});
const petals=()=>'<div class="petals" aria-hidden="true">'+Array.from({length:11},(_,i)=>`<i style="left:${(i*41+9)%100}%;animation-delay:-${i*1.72}s;animation-duration:${9+i%5*2}s"></i>`).join('')+'</div>';
const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)];
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ids=['MIA','EMI','AKANE','RIN','YUNA','AYAME','ALICE','SI'];
const girls=['Мия','Эми','Акане','Рин','Юна','Аяме','Элис','Сион'];
const faces=[25,26,27,28,29,2,0,4], standing=[8,6,10,7,9,3,1,5];
const names=['Розовый неон','Алая роза','Лунный свет','Ночной ритм','Розовый жемчуг','Белая камелия','Тёплый янтарь','Серебряный иней'];
const media=id=>[0,1,2,3,4,5].includes(id)?'./assets/heroines/'+['alice-icon','alice','ayame-icon','ayame','si-icon','si'][id]+'.webp':'./design/art/'+id+'.webp';
const pic=(id,cls='',pos='50% 50%')=>`<img draggable="false" class="${cls}" src="${media(id)}" alt="" style="object-position:${pos}">`;
const avatar=i=>pic(faces[i],'face');
const btn=(action,body,cls='',label='')=>`<button type="button" data-do="${action}" class="${cls}" ${label?'aria-label="'+escape(label)+'" title="'+escape(label)+'"':''}>${body}</button>`;
const icon=(act,k,title,cls='glass')=>btn(act,I(k),'circle '+cls,title);
const tabs=(id,ls,v)=>`<div class="tabs scroller">${ls.map((x,i)=>`<button data-do="${id}:${i}" aria-pressed="${v===i}">${escape(x)}</button>`).join('')}</div>`;
const head=(title,extra='')=>`<div class="section title"><h1>${title}</h1>${extra}</div>`;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const quiet=()=>reduced.matches || root.dataset.mgMotion==='economy';
const signed=()=>window.foxieAccount?.isSignedIn?.();
const page=()=>root.hasAttribute('data-fox-zero-world')?'world':(location.hash.slice(1).split('-')[0]||'world');
const profile=()=>$('.tools .fp-head-avatar:not(.f26-unavailable)')?.src;
const personalFace=()=>signed()&&profile()&&$('.tools .fp-head-avatar')?.naturalWidth>1?`<img class="face" alt="" src="${escape(profile())}">`:I('user',21);
const go=k=>{if(location.hash==='#'+k)window.scrollTo({top:0,behavior:quiet()?'instant':'smooth'});else location.hash=k;};
function part(parent,name,content,onAction,prepend=true){
  const host=document.createElement('fox-view');
  host.dataset.part=name;
  const shadow=host.attachShadow({mode:'open'});
  if(sheet)shadow.adoptedStyleSheets=[sheet];
  else {const style=document.createElement('style');style.textContent=styles;shadow.append(style);}
  const skin=document.createElement('div');
  skin.dataset.motion=root.dataset.mgMotion||'balanced';
  skin.className='skin'+(quiet()?' still':'');
  skin.innerHTML=content;
  shadow.append(skin);
  skin.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');
    if(!b)return;
    const [cmd,arg]=b.dataset.do.split(':');
    onAction?.(cmd,arg,b,e);
  });
  if(prepend)parent.prepend(host);else parent.append(host);
  return skin;
}
const partAt=(p,n)=>$(`fox-view[data-part="${n}"]`,p)?.shadowRoot?.querySelector('.skin');
const panel=(title,body)=>`<section class="panel"><h3>${title}</h3>${body}</section>`;
function world(surface,video,toggle){
  const skin=part(surface,'zero',`<section class="worldStage"><div id="zeroVideo"><slot></slot></div>${petals()}
  <div class="zeroCopy"><h1>Мир <span>FOXIE</span></h1>
  <p>Восемь лисичек, их истории и иллюстрации.</p>
  <div class="row worldLinks">${btn('home',I('news',19)+' Новости','primary')}${btn('club',I('club',20)+' Foxy Club','sub')}</div>
  ${btn('characters','<span class="faceStack">'+girls.slice(0,5).map((_,i)=>avatar(i)).join('')+'</span>Все героини'+I('next',16),'allFaces')}</div>
  <div class="movieTools">${icon('sound','mute','Включить звук')}${icon('play','play','Воспроизвести')}</div></section>`,cmd=>{
    if(cmd==='play')toggle();else if(cmd==='sound')video.muted=!video.muted;else go(cmd);
  });
  skin.classList.add('zero');
  skin.getRootNode().host.append(video);
  function paint(){
    for(const [cmd,key,label] of [['sound',video.muted?'mute':'sound',video.muted?'Включить звук':'Выключить звук'],['play',video.paused?'play':'pause',video.paused?'Воспроизвести':'Пауза']]){
      const b=$('[data-do='+cmd+']',skin);
      b.title=label;b.setAttribute('aria-label',label);b.innerHTML=I(key);
    }
  }
  for(const event of ['play','pause','volumechange'])video.addEventListener(event,paint);
  paint();
}
const bar=document.querySelector('body>header');
const mobile=()=>!!root.hasAttribute('data-fox-mobile2');
let topView;
function header(){
 if(!topView){
   const links={news:'Новости',feed:'Лента',gallery:'Галерея',manga:'Манга',club:'Foxy Club',shop:'Магазин'};
   topView=part(bar,'top',`<header><div class="wrap bar"><a class="brand" href="#world" aria-label="FOXIE — Мир Мии">
<svg viewBox="7 7 50 51" width="38" height="38" aria-hidden="true"><path fill="white" fill-rule="evenodd" d="M9 10l15 10a24 24 0 0 1 16 0L55 10l-2 23c-3 15-13 18-21 23C24 51 14 48 11 33zM15 17l3 13 6-7zm34 0-3 13-6-7zM20 33q7-1 9 5-6 2-9-5zm24 0q-7-1-9 5 6 2 9-5zM28 45q4-3 8 0l-4 4z"/></svg>
<svg width="105" height="24" viewBox="0 0 120 26" fill="white" aria-hidden="true"><g transform="skewX(-19) translate(10 1)"><path d="M0 24V8Q0 1 8 1H25L22 6H9Q6 6 6 9v1h15l-3 5H6v9zM32 1H45Q52 1 52 9v7q0 8-8 8H31q-8 0-8-8V9q0-8 9-8zM33 6q-4 0-4 4v5q0 4 4 4h9q4 0 4-4v-5q0-4-4-4z" fill-rule="evenodd"/><path d="M51 24l12-12L52 1h8l7 7 7-7h8L71 12l12 12h-8l-8-8-8 8zm34 0V1h6v23zm10 0V1h23l-3 5h-14v4h15l-3 5h-12v4h17l-3 5z"/></g></svg></a><nav aria-label="Разделы">${Object.entries(links).map(([k,t])=>`<a href="#${k==='news'?'home':k}" class="${k}">${I(k==='manga'?'book':k,k==='club'?18:21)}<span>${t}</span></a>`).join('')}<button id="more" data-do="menu" aria-haspopup="dialog" aria-expanded="false">${I('more',21)}<span>Ещё</span></button><i></i></nav>
    <div class="tools">${icon('search','search','Поиск','')}${icon('bell','bell','Уведомления','')}${icon('cart','shop','Корзина','')}${btn('profile',personalFace(),'profile','Мой профиль')}</div></div></header>`,cmd=>{
     if(cmd==='menu'){
       const trigger=$(mobile()?'.fm2-dock button':'#navlinks .f26-more');
       if(trigger){trigger.click();drawer($(mobile()?'#fm2-menu':'#f26-menu'));}
     }else $('.tools [aria-label="'+({search:'Поиск',bell:'Уведомления',cart:'Корзина',profile:'Профиль'})[cmd]+'"]',bar)?.click();
   });
   new ResizeObserver(indicator).observe($('nav',topView));
   document.fonts.ready.then(indicator);
   new MutationObserver(tools).observe($('.tools',bar),{childList:true,subtree:true,attributes:true,characterData:true});
 }
 topView.classList.toggle('zero',page()==='world');
 topView.dataset.page=page();
 for(const a of all('nav a',topView)){
   if(a.hash==='#'+page())a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 tools();indicator();
}
function tools(){
 const t=topView;if(!t)return;
 const b=$('[data-do=profile]',t),pic=personalFace();
 if(b.lastPic!==pic){b.innerHTML=pic;b.lastPic=pic;}
 $('[data-do=bell]',t).classList.toggle('unread',!!$('[data-unread]',bar));
 const count=$('.fox-store-count:not([hidden]),#cartCount:not(.hidden)',bar)?.textContent.trim();
 const shopView=partAt(app,'shop');
 if(shopView)$('[data-do=cart] span',shopView).textContent=String(Number(count)||0);
 const c=$('[data-do=cart]',t);
 if(c.lastCount!==count){c.innerHTML=I('shop')+(Number(count)>0?'<sup>'+Number(count)+'</sup>':'');c.lastCount=count;}
}
function indicator(){
 const t=topView;if(!t)return;
 const a=$('nav [aria-current]',t)||((mobile()&&['shop','club','profile','cart'].includes(page())||page()==='characters')?$('#more',t):null);
 const line=$('nav i',t);
 line.hidden=!a?.offsetWidth;
 if(!line.hidden)line.style.cssText='width:'+a.offsetWidth+'px;transform:translateX('+a.offsetLeft+'px)';
}
function drawer(d){
 if(!d?.open)return;
 const small=d.id==='fm2-menu';
 const name=signed()?$('.pw-name,.fx5-profile-head h1')?.textContent||'Читатель FOXIE':'Гость';
 const item=(k,i,n)=>btn(k,I(i,21)+'<span>'+n+'</span>'+I('next',16),'item');
 const menuItem=(key,label)=>btn(key,I(key==='home'?'news':key==='manga'?'book':key,19)+label);
 const shortcuts=[['library','shelf','Библиотека'],['favorites','like','Избранное'],['reading','book','Читаю']];
 const install=$('.fox-pwa-action:not([hidden])',small?d:bar);
 const studio=window.foxieAccount?.isAdmin?.() && (small?$('[data-fm2-dest=admin]',d):$('#navlinks [data-foxie-account-entry=studio]'));
 $('fox-view',d)?.remove();
 const view=part(d,'drawer',`<div class="drawer"><div class="grip"></div>
 ${icon('close','close','Закрыть','glass close')}
 ${btn('profile','<span class="userRing">'+personalFace()+'</span><span><b>'+escape(name)+'</b><small>'+(signed()?'Мой профиль':'Войти в профиль')+'</small></span>'+I('next',19),'person')}
 <div class="shortcuts">${shortcuts.map(([key,i,n])=>btn('profile-'+key,I(i,23)+n)).join('')}</div>
 ${btn('club',I('club',27)+'<span>Foxy Club<small>Закрытые арты, манга и видео</small></span>'+I('next',17),'clubStrip')}
 <div class="duo">${btn('characters',pic(27)+'<span>'+I('people')+'Героини</span>')}${btn('shop',pic(57,'','50% 40%')+'<span>'+I('shop')+'Магазин</span>')}</div>
 <div class="utilities">${item('world','world','Мир Мии')}${studio?item('admin','edit','FOXIE Studio'):''}${item('appearance','theme','Оформление')}
 ${small?item('pc','desk','Версия для ПК'):item('profile-settings','settings','Настройки аккаунта')}
 ${install?item('install','plus',escape(install.textContent)):''}</div>
 <div class="fast">${menuItem('home','Новости')+menuItem('feed','Лента')+menuItem('gallery','Галерея')+menuItem('manga','Манга')+menuItem('close','Закрыть')}</div></div>`,key=>{
    if(key==='install'){if(small)$('.fm2-sheet-close',d)?.click();else d.close();install.click();return;}
    if(small){
      const target=$(key==='close'?'.fm2-sheet-close':'[data-fm2-dest="'+key+'"]',d);
      if(target){target.click();return;}
    }
    d.close();
    if(key==='appearance'){
      if(window.foxieMidnightMotion?.openSettings)window.foxieMidnightMotion.openSettings($('#more',topView));
      else go('profile-settings');
    }else if(key==='admin')studio?.click();
    else if(key==='profile-reading')$('.f26-shortcuts a:last-child',d)?.click();
    else if(key!=='close')go(key);
 });
 $('#more',topView).setAttribute('aria-expanded','true');
 d.addEventListener('close',()=>{$('#more',topView).setAttribute('aria-expanded','false');$('#more',topView).focus({preventScroll:true});},{once:true});
 $('.close',view).focus({preventScroll:true});
 let y;
 $('.grip',view).ontouchstart=e=>{y=e.touches[0].clientY;};
 $('.grip',view).ontouchend=e=>{if(e.changedTouches[0].clientY-y>45)$('.close',view).click();};
}
const slides=[
 ['Новая коллекция','Неоновая ночь','Мия на крышах ночного Токио. Серия иллюстраций в свете розовой луны.','cover','Смотреть коллекцию','73% 50%'],
 ['Из студии','Письмо из Токио','Загляни в новую историю Мии и узнай, куда ведёт её приглашение.',57,'Читать новость','50% 40%'],
 ['За кулисами','Свет студии','Когда гаснут лампы, за окном начинается самое интересное.',44,'Читать новость','50% 50%']
];
let slide=0;
function feature(skin){
 const el=$('.feature',skin);
 const [tag,title,sub,id,cta,pos]=slides[slide];
 el.innerHTML=`<div class="slide">${pic(id,'heroimg slide'+slide,pos)}${petals()}<div class="copy">
 <span class="badge rose">${I(slide?'news':'layers',16)}${tag}</span><h1 aria-live="polite">${title}</h1><p>${sub}</p>
 <div class="row">${btn('promo',cta,'primary')}${icon('pin','mark','Показывать первым на этом устройстве','glass save'+(pinned()===slide?' on':''))}</div></div></div>
 <div class="dots">${slides.map((_,i)=>btn('slide:'+i,'<i></i>',i===slide?'current':'','Слайд '+(i+1))).join('')}</div>
 <div class="steps">${icon('slide:'+((slide+2)%3),'prev','Предыдущий слайд')}${icon('slide:'+((slide+1)%3),'next','Следующий слайд')}</div>`;
}
function pinned(){try{return ['0','1','2'].includes(localStorage.getItem('foxie-feature-first'))?Number(localStorage.getItem('foxie-feature-first')):-1;}catch{return -1;}}
slide=Math.max(0,pinned());
function preview(skin,i){
 const dlg=$('dialog',skin);
 const story=['','Внутри — приглашение на крышу с видом на город. Смотри оба кадра в серии.','Мы выключили верхний свет и оставили включёнными вывески за окном. Именно отсюда началась работа над ночной серией.'][i];
 dlg.innerHTML=icon('close','close','Закрыть','glass close')+pic(slides[i][3])+'<div class="row"><h3>'+['Лунная крыша','Письмо из Токио','Свет ночной студии'][i]+'</h3>'+icon('preview:'+((i+2)%3),'prev','Назад')+icon('preview:'+((i+1)%3),'next','Далее')+'</div>'+(story?'<p style="padding:0 20px">'+story+'</p>':'');
 if(!dlg.open)dlg.showModal();
 dlg.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')preview(skin,(i+(e.key==='ArrowRight'?1:2))%3);};
}
function news(section,rows,prefs,apply){
 $('fox-view[data-part=news]',section)?.remove();
 const labels=['Все','Иллюстрации','Манга','События'],keys=['all','art','chapter','news'];
 const skin=part(section,'news',`<div class="newsPage"><section class="feature" aria-label="В центре внимания"></section>
 <div class="section"><h2>Новости</h2>${tabs('kind',labels,keys.indexOf(prefs.category))}${icon('sort','sort','Порядок публикаций')}</div>
 <dialog aria-label="Неоновая ночь" class="preview"></dialog></div>`,(cmd,arg,b)=>{
  if(cmd==='slide'){slide=Number(arg);feature(skin);}
  if(cmd==='promo')preview(skin,slide);
  if(cmd==='preview')preview(skin,Number(arg));
  if(cmd==='close')$('dialog',skin).close();
  if(cmd==='pin'){
    try{localStorage.setItem('foxie-feature-first',pinned()===slide?'':String(slide));b.classList.toggle('on',pinned()===slide);b.setAttribute('aria-pressed',String(pinned()===slide));}catch{b.disabled=true;}
  }
  if(cmd==='kind'||cmd==='sort'){
    if(cmd==='kind')prefs.category=keys[arg];else prefs.reverse=!prefs.reverse;
    apply();syncFilters();
  }
 });
 function syncFilters(){
   all('.tabs button',skin).forEach((b,i)=>b.setAttribute('aria-pressed',String(keys[i]===prefs.category)));
   $('[data-do=sort]',skin).classList.toggle('flip',prefs.reverse);
   const empty=!!rows.length&&!rows.some(r=>prefs.category==='all'||r.category===prefs.category);
   $('.blank',skin)?.remove();
   if(empty)skin.insertAdjacentHTML('beforeend','<div class="blank panel"><h3>Публикаций пока нет</h3>'+btn('kind:0','Показать всё','sub')+'</div>');
 }
 feature(skin);syncFilters();
 const el=$('.feature',skin);let start;
 el.ontouchstart=e=>{start=e.touches[0];};
 el.ontouchend=e=>{const t=e.changedTouches[0];if(start&&Math.abs(start.clientX-t.clientX)>55&&Math.abs(start.clientY-t.clientY)<45){slide=(slide+(t.clientX<start.clientX?1:2))%3;feature(skin);}};
 for(const {card,open,title,category} of rows){
   if(partAt(card,'story'))continue;
   const locked=card.dataset.newsLocked==='true';
   const image=$('img',open);
   const feedId=card.dataset.foxieHomeFeedId;
   const i=Math.max(0,keys.indexOf(category)-1);
   const date=card.dataset.publicationDate;
   const time=date?new Date(Number(date)).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):'';
   const save=feedId&&window.foxieSavedAccount;
   if(card.matches('button'))card.tabIndex=-1;
   const label=locked?$('.foxie-home-feed-placeholder small',open)?.textContent||'Foxy Club':labels[i+1];
   const content=part(card,'story',`<article class="card panel"><button class="full" data-do="open"><div class="frame">
   ${image&&!locked?'<img loading="lazy" decoding="async" src="'+escape(image.src)+'" alt="">':''}
   <span class="badge ${['blue','lilac','amber'][i]}">${I(locked?'lock':['gallery','book','calendar'][i],15)}${escape(label)}</span></div>
   <div class="info"><time>${escape(time)}</time><h3>${escape(title)}</h3></div></button>${save?icon('save','mark','В закладки','glass save'):''}</article>`,async(cmd,arg,b,e)=>{
     e.stopPropagation();
     if(cmd==='open'){open.click();return;}
     if(cmd==='save'){b.disabled=true;try{await save.toggle('feed',feedId,b);}finally{b.disabled=false;updateMark(b,'feed',feedId);}}
   });
   if(save)updateMark($('.save',content),'feed',feedId);
 }
}
function updateMark(b,kind,id){
 const on=!!window.foxieSavedAccount?.has(kind,id);
 b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
 b.title=on?'Убрать из избранного':'В избранное';b.setAttribute('aria-label',b.title);
}
const portraits=()=>'<div class="portraits scroller">'+girls.map((n,i)=>btn('girl:'+i,avatar(i)+n)).join('')+'</div>';
function gallery(g){
 const tabsList=all('.ob-tabs button',g),stream=$('.ob-stream',g);
 if(!stream)return;
 let skin=partAt(g,'gallery');
 const picked=(i)=>$('.ob-heroes button[data-id="'+girls[i]+'"]',g);
 if(!skin){
  skin=part(g,'gallery',`<div class="galleryPage">${head('Галерея',icon('density','grid','Изменить размер плиток')+icon('filter','settings','Фильтры'))}
  ${tabs('tab',tabsList.map(b=>b.textContent),0)}${portraits()}<div class="line"><b></b>${btn('reset','Сбросить','text')}</div></div>`,(cmd,arg,b,e)=>{
     if(cmd==='tab')tabsList[arg]?.click();
     if(cmd==='density')$('.ob-layout [aria-pressed=false]',g)?.click();
     if(cmd==='filter')$('[data-g-action=filters]',g)?.click();
     if(cmd==='reset'){$('.ob-tabs [data-id=new]',g)?.click();const reset=document.createElement('button');reset.dataset.gAction='reset';g.append(reset);reset.click();reset.remove();}
     if(cmd==='girl')picked(arg)?.dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:e.shiftKey||e.ctrlKey||e.metaKey||b.long}));
  });
  for(const b of all('.portraits button',skin)){
   let x,y,time;
   b.onpointerdown=e=>{time=performance.now();x=e.clientX;y=e.clientY;b.long=false;};
   b.onpointerup=e=>{b.long=performance.now()-time>420&&Math.hypot(e.clientX-x,e.clientY-y)<15;};
   b.onpointercancel=()=>{b.long=false;};
   b.oncontextmenu=e=>e.preventDefault();
  }
  const scroll=$('.portraits',skin);
  scroll.scrollLeft=gallery.scroll||0;
  scroll.onscroll=()=>gallery.scroll=scroll.scrollLeft;
 }
 all('.tabs button',skin).forEach((b,i)=>b.setAttribute('aria-pressed',tabsList[i]?.getAttribute('aria-pressed')||'false'));
 all('.portraits button',skin).forEach((b,i)=>{
   const sel=picked(i)?.getAttribute('aria-pressed')==='true';
   b.classList.toggle('picked',sel);b.setAttribute('aria-pressed',String(sel));
 });
 $('[data-do=filter]',skin).classList.toggle('on',!!$('.ob-settings[data-open]',g));
 $('[data-do=reset]',skin).hidden=!$('.picked',skin)&&!$('.ob-search input',g)?.value&&!$('.ob-tabs [aria-pressed=true]:not([data-id=new])',g);
 const cards=all('.fm3-tile',stream);
 $('.line b',skin).textContent='Работы · '+(stream.dataset.total||cards.length);
 for(const tile of cards){
   const open=$('.fm3-open',tile);if(!open)continue;
   if($('.v2-label',tile)){
     const mark=$('.v2-save',tile);
     if(mark){const id=tile.dataset.gCard.slice(7);const on=!!window.foxieSavedAccount?.has('art',id);if(on!==mark.classList.contains('on'))updateMark(mark,'art',id);}
     continue;
   }
   const label=document.createElement('span');label.className='v2-label';
   label.textContent=(open.getAttribute('aria-label')||'').replace(/^Открыть /,'').replace(/ · (Бесплатно|Коллекция|FOXIE CLUB|Клуб|Куплено).*$/,'');
   open.append(label);
   const id=tile.dataset.gCard?.match(/^studio-([a-f0-9-]{36})$/i)?.[1];
   if(!id||!window.foxieSavedAccount)continue;
   const b=document.createElement('button');b.className='v2-save';b.type='button';b.innerHTML=I('mark',18);
   updateMark(b,'art',id);
   b.onclick=async e=>{e.stopPropagation();b.disabled=true;try{await window.foxieSavedAccount.toggle('art',id,b);}finally{b.disabled=false;updateMark(b,'art',id);}};
   tile.append(b);
 }
}
function club(c){
 const hero=$('.roy-hero',c),plans=$('.roy-plans',c);
 if(!hero||!plans)return;
 if(!partAt(c,'club')){
  part(c,'club',`<section class="banner premium">${pic(37)}${petals()}<div><span class="over">${I('club')} Клубная подписка</span><h1>Foxy Club</h1><p>Закрытые иллюстрации, видео и новые главы манги с любимыми героинями.</p>
  <div class="row clubActions">${btn('plans','Выбрать уровень','gold')}${btn('catalog','Смотреть работы','sub')}</div></div></section>
  <div class="section"><h2>Выбери уровень</h2>${btn('compare','Сравнить','sub')}</div>`,cmd=>{
    if(cmd==='catalog'){
      const el=$('.roy-experiences',c);
      if(el)el.scrollIntoView({block:'center',behavior:quiet()?'instant':'smooth'});else go('gallery');
    }else if(cmd==='compare'){
      const el=$('.roy-compare',c);if(el){el.open=true;el.scrollIntoView({block:'center',behavior:quiet()?'instant':'smooth'});}
    }else if(window.foxieAccount?.clubCurrent?.()>0)go('club-member');
    else plans.scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'});
  });
 }
 const planNames=['Basic','Premium','VIP'];
 const included=[['Иллюстрации Basic','Манга и комиксы Basic'],['Всё из Basic','Иллюстрации и главы Premium'],['Всё из Basic и Premium','Иллюстрации, истории и видео VIP']];
 const jump=$('[data-do=plans]',partAt(c,'club'));jump.textContent=window.foxieAccount?.clubCurrent?.()>0?'Мой клуб':'Выбрать уровень';
 all('.roy-plan',plans).forEach((el,i)=>{
   if($('.v2-plan',el)||!planNames[i])return;
   const price=$('.roy-price',el),action=$('[data-roy=pick]',el);
   if(!price||!action)return;
   const wrap=document.createElement('div');wrap.className='v2-plan';
   wrap.innerHTML=pic([29,25,26][i])+'<div><h3>'+planNames[i]+'</h3><ul>'+included[i].map(t=>'<li>'+I('check',17)+t+'</li>').join('')+'</ul></div>';
   el.prepend(wrap);
   $('ul',wrap).before(price);$('div',wrap).append(action);
 });
}
function shop(s){
 if(partAt(s,'shop'))return;
 const cats=all('.maison-categories button',s);
 const wishlist=!!$('.boutique-quick [data-id=wish][aria-pressed=true]',s);
 const partView=part(s,'shop',`<div class="shopPage">${head('Магазин',btn('cart',I('shop')+' Корзина · <span></span>','sub'))}
 <section class="banner store">${pic(57,'','50% 40%')}<div><span class="over">Цифровая коллекция</span><h2>Письма Мии</h2><p>Два портрета для телефона и компьютера.</p>${btn('open','Смотреть коллекции','primary')}</div></section>
 <div class="section">${tabs('cat',['Все','Арты','Манга','Избранное'],wishlist?3:Math.max(0,cats.findIndex(t=>t.matches('.active,[aria-pressed=true]'))))}${icon('filters','sort','Фильтры и сортировка')}</div></div>`,(cmd,arg)=>{
   if(cmd==='cart')go('cart');
   if(cmd==='cat'){
     if(arg==='3')$('[data-m5=maison-wish]',s)?.click();else cats[arg]?.click();
   }
   if(cmd==='filters'){
     s.classList.toggle('show-search');
     if(s.classList.contains('show-search'))$('.maison-searchbar input',s)?.focus({preventScroll:true});
   }
   if(cmd==='open')$('.maison-catalog',s)?.scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'});
 });
 $('[data-do=cart] span',partView).textContent=Number($('.fox-store-count:not([hidden])',bar)?.textContent)||0;
}
function feed(f){
 const tb=$('.lf-feed-toolbar',f),stream=$('.lf-stream',f);
 if(!tb||!stream)return;
 let skin=partAt(tb,'feed');
 if(!skin){
   const orig=all('.lf-feed-tab',tb);
   const order=$('[data-lf-select=sort]',tb);
   const labels=['Все','Арты','Видео','Манга','Новости'];
   const tab=[orig[0],orig[1],null,orig[2],orig[3]];
   skin=part(tb,'feed',`<div class="feedPage">${head('Лента',icon('search','search','Найти публикацию')+icon('filter','settings','Фильтры и настройки')+icon('sort','sort','Изменить сортировку','glass '+(order?.value==='old'?'flip':'')))}<div class="stream"><div>${tabs('cat',labels,Math.max(0,tab.findIndex(t=>t?.dataset.v===f.dataset.activeType)))}</div></div></div>`,(cmd,arg)=>{
      if(cmd==='search'||cmd==='filter')$('[data-lf='+(cmd==='search'?'search':'filters')+']',tb)?.click();
      if(cmd==='sort'&&order){order.value=order.value==='old'?'new':'old';order.dispatchEvent(new Event('change',{bubbles:true}));}
      if(cmd==='cat'){
        feed.videos=arg==='2';(tab[arg]||tab[0])?.click();schedule();
      }
   });
 }
 const posts=all('article.lf-post',stream);
 if(feed.videos)all('.tabs button',skin).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===2)));
 for(const a of posts){
    const type=$('.lf-editorial-kicker',a)?.textContent||'';
    const video=!!$('video,[data-video-id],.lf-video',a)||/видео/i.test(type);
    a.classList.toggle('not-video',!!feed.videos&&!video);
    const author=$('.lf-author',a);
    if(author&&!$('.v2-face',author)){
      const title=$('h3',a)?.textContent||'';
      const idx=girls.findIndex(g=>title.startsWith(g+' ')||title===g);
      author.insertAdjacentHTML('afterbegin',idx<0?'<img class="v2-face" alt="" src="./zero/assets/logo.svg">':pic(faces[idx],'v2-face'));
    }
 }
 let empty=$('.v2-no-video',f);
 if(!empty){empty=document.createElement('p');empty.className='v2-no-video';empty.textContent='Среди загруженных публикаций нет видео.';stream.after(empty);}
 empty.hidden=!feed.videos||posts.some(a=>!a.classList.contains('not-video'));
 const rail=$('.f26-rail',f);
 if(rail&&!partAt(rail,'rail')){
   const picks=posts.filter(p=>$('.lf-image img',p)&&!$('.lf-locked,.fm3-studio-teaser',p)).slice(0,3);
   if(!picks.length&&posts.length===0)return;
   const links=picks.map((p,i)=>btn('post:'+i,'<img alt="" src="'+escape($('.lf-image img',p).src)+'"><span>'+escape($('h3',p)?.textContent)+'<small>'+escape($('small',p)?.textContent?.split(' · ')[0])+'</small></span>','entry')).join('');
   part(rail,'rail','<aside>'+panel('Героини',portraits().replace('data-do="girl:'+girls.indexOf(f.dataset.activeHero)+'" class=""','data-do="girl:'+girls.indexOf(f.dataset.activeHero)+'" class="picked"'))+panel('Новости студии',links||btn('home','Все новости','text'))+btn('club',I('club')+' Foxy Club','gold')+'</aside>',(cmd,arg)=>{
     if(cmd==='girl'){feed.videos=false;window.foxieLivingFeed?.hero(f.dataset.activeHero===girls[arg]?'Все':girls[arg]);}else if(cmd==='post')$('.lf-image',picks[arg])?.click();else go(cmd);
   });
 }
}
function characters(c){
 if(partAt(c,'cast'))return;
 part(c,'cast',head('Героини',btn('mine','Мои героини','sub'))+'<div class="cast">'+girls.map((n,i)=>btn('person:'+i,pic(standing[i])+'<span>'+n+'<small>'+names[i]+'</small></span>','castCard')).join('')+'</div>',(cmd,arg)=>go(cmd==='mine'?'profile-heroes':'characters-'+ids[arg]));
}
let frame=0,last;
function sync(){
 frame=0;
 const enabled=root.hasAttribute('data-foxie-2026');
 if(!enabled){root.removeAttribute('data-ref26');return;}
 header();
 const name=page(),hash=location.hash;
 root.dataset.ref26=name;
 if(hash==='#gallery'&&$('.ob-gallery',app))gallery($('.ob-gallery',app));
 if(hash==='#shop'&&$('.maison-store',app))shop($('.maison-store',app));
 if(hash==='#feed'&&$('#lf2',app))feed($('#lf2',app));else feed.videos=false;
 if(hash==='#club'&&$('.royale',app))club($('.royale',app));
 if(hash==='#characters'&&$('.cu-shell',app))characters($('.cu-shell',app));
 const account=$('.pw-profile[data-commercial-session=member]',app);
 if(account && sync.previousSession==='guest' && hash==='#profile')window.scrollTo({top:0,behavior:'instant'});
 sync.previousSession=$('.pw-profile',app)?.dataset.commercialSession||'';
 if(last!==hash){
   last=hash;
   if(!quiet()&&name!=='world')app.animate([{opacity:.3,translate:'0 9px'},{opacity:1,translate:'none'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
}
function schedule(){if(!frame)frame=requestAnimationFrame(sync);}
new MutationObserver(schedule).observe(app,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed','data-open','data-commercial-session']});
new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-fox-zero-world','data-foxie-2026','data-fox-mobile2']});
addEventListener('hashchange',schedule);
addEventListener('foxie:feed-account-change',schedule);
addEventListener('foxie:club-access-changed',schedule);
bar.addEventListener('load',tools,true);
for(const event of ['load','error']){
 app.addEventListener(event,e=>{
   if(e.target.matches?.('.pw-profile .pw-avatar-img,.pw-profile .resume>img'))e.target.classList.toggle('v2-missing',event==='error');
 },true);
}
addEventListener('resize',schedule);
function motion(){
 for(const host of all('fox-view')){const skin=host.shadowRoot?.querySelector('.skin');if(skin){skin.classList.toggle('still',quiet());skin.dataset.motion=root.dataset.mgMotion||'balanced';}}
}
new MutationObserver(motion).observe(root,{attributes:true,attributeFilter:['data-mg-motion']});
reduced.addEventListener('change',motion);
window.FoxieTemplate=Object.freeze({world,news,schedule});
})();
