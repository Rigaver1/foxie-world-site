// Classic scripts share the existing account, media viewer and navigation globals.
// Load one copy per session. A pending navigation can never repaint a newer route.
(() => {
  'use strict';
  const pages = {
  "shop": [
    "./app/pages/shop.js?v=noir21club7",
    "./app/styles/shop.css?v=routes1"
  ],
  "manga": [
    "./app/pages/manga.js?v=routes1",
    "./app/styles/manga.css?v=routes1"
  ],
  "characters": [
    "./app/pages/characters.js?v=noir21c",
    "./app/pages/noir-heroines.js?v=authors1",
    "./app/styles/characters.css?v=routes1"
  ],
  "search": [
    "./app/pages/search.js?v=noir21e"
  ],
  "info": [
    "./app/pages/info.js?v=noir21e"
  ],
  "profile": [
    "./app/pages/profile.js?v=noir21e",
    "./app/styles/profile.css?v=routes1"
  ],
  "studio": [
    "./app/pages/studio.js?v=routes1",
    "./foxie-club-members.js?v=owners1",
    "./foxie-studio-news.js?v=sion1",
    "./foxie-mobile-preview.js?v=1",
    "./foxie-studio-media.js?v=1",
    "./foxie-studio-shop.js?v=preview-back1",
    "./foxie-studio-content.js?v=desk22",
    "./foxie-mobile-preview.css?v=1",
    "./foxie-interface-editor.css?v=stage1",
    "./foxie-club-members.css?v=owners1",
    "./foxie-studio-news.css?v=1",
    "./foxie-studio-shell.css?v=3",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "home": [
    "./app/pages/home.js?v=routes1",
    "./foxie-living-feed-experience5.js?v=perf5",
    "./app/styles/home.css?v=routes1",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "gallery": [
    "./app/pages/gallery.js?v=perf7",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "club": [
    "./app/pages/club.js?v=noir21club7",
    "./app/styles/club.css?v=routes1",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "feed": [
    "./app/pages/feed.js?v=perf3",
    "./app/pages/feed-midnight.js?v=perf3",
    "./foxie-living-feed-experience5.js?v=perf5",
    "./app/styles/feed.css?v=perf5",
    "./app/styles/timeline.css?v=stableFeed3",
    "./foxie-gallery-packs.css?v=feedMedia1",
    "./foxie-gallery-packs.js?v=thumb270102",
    "./foxie-video.js?v=stableFeedNoir21b"
  ],
  "manage": [
    "./foxie-gallery-manage.js?v=sion1"
  ]
};
  const pending = new Map(), ready = new Set();
  const app = document.getElementById('app');
  const original = render;
  let revision = 0;

  function assets(key) {
    if (key === 'gallery' && window.foxieAccount?.isAdmin()) return ['gallery','manage'];
    if (key === 'admin') return ['studio'];
    if (key === 'feed' || key.startsWith('post-')) {
      try { if (sessionStorage.getItem('foxie.viewer.return.v1') || sessionStorage.getItem('foxie.mia.return.v1')) return ['gallery','feed']; } catch {}
      return ['feed'];
    }
    if (/^(gallery|art-|studio-art-|collection-|video-)/.test(key)) return ['gallery'];
    if (/^(characters|hero-)/.test(key)) return ['gallery','feed','characters'];
    if (/^(shop|cart|product-|fox-order)/.test(key)) return ['shop'];
    if (/^(chapter-|series-|manga|kiri)/.test(key)) return ['manga'];
    if (/^club(?:-|$)/.test(key)) return ['gallery','club'];
    if (/^profile(?:-|$)/.test(key)) return ['profile'];
    if (key.startsWith('info-')) return ['info'];
    if (key === 'search') return ['search'];
    if (key === 'home' && !window.FoxieZeroWorld?.isCurrent?.()) return ['home'];
    return [];
  }
  function load(url) {
    if (pending.has(url)) return pending.get(url);
    const task = new Promise((resolve,reject) => {
      const css = url.includes('.css');
      const el = document.createElement(css ? 'link' : 'script');
      if (css) { el.rel='stylesheet'; el.href=url; }
      else { el.async=false; el.src=url; }
      el.onload=resolve;
      let retried=false;
      el.onerror=()=>{
        if (url.split('?')[0]==='./app/styles/feed.css') {
          if (!retried) {
            retried=true;
            el.href='./app/styles/feed.css';
            return;
          }
          // Last known good feed styles. Keep the original cascade position.
          const fallback=document.createElement('style');
          fallback.textContent="/* Living Feed 2.0: isolated to the feed, no animated backgrounds or backdrop filters. */\n#app[data-foxie-bg=\"feed\"]{background:radial-gradient(ellipse at 0% 3%,#482538 0,transparent 35%),radial-gradient(ellipse at 100% 12%,#263d68 0,transparent 40%),#141422!important;background-attachment:scroll!important}\n#app[data-foxie-bg=\"feed\"]:before,#app[data-foxie-bg=\"feed\"]:after{display:none!important}\n#lf2 .lf-skel{display:grid;gap:12px;min-height:70vh}#lf2 .lf-skel i{display:block;height:min(72vw,420px);border-radius:16px;background:#1a1620}#lf2 .lf-media{background:#120f16}\nhtml:root[data-noir] body main#app#app #lf2 article.lf-post>.lf-media[style*=\"--lf-ratio\"]{aspect-ratio:var(--lf-ratio)!important;height:auto!important;min-height:0!important}\nhtml:root[data-noir] body main#app#app #lf2 article.lf-post>.lf-media[style*=\"--lf-ratio\"]>.lf-image>img{width:100%!important;height:100%!important;object-fit:contain!important}#lf2 .noir-author-image{width:39px;height:39px;border-radius:50%;object-fit:cover}\n#lf2{--lf-line:#9ab7eb38;--lf-muted:#b8bed2;--lf-ink:#f4f4ff;--lf-blue:#a7d6ff;--lf-glass:linear-gradient(145deg,#35405d91,#211e32d9);max-width:1450px;margin:auto;padding:20px 24px 36px;color:var(--lf-ink);font:14px/1.5 system-ui,sans-serif;min-height:80vh}\n#lf2 *{box-sizing:border-box;min-width:0}#lf2 button,#lf2 input,#lf2 select{font:inherit}#lf2 button{cursor:pointer}#lf2 button:focus-visible,#lf2 a:focus-visible{outline:2px solid #a7d6ff;outline-offset:3px}#lf2 button:disabled{opacity:.55;cursor:default}\n#lf2 .lf-layout{display:grid;grid-template-columns:minmax(170px,220px) minmax(0,1fr) minmax(185px,270px);gap:20px;align-items:start}#lf2 .lf-main{min-width:0}#lf2 .lf-panel,#lf2 .lf-post{background:var(--lf-glass);border:1px solid var(--lf-line);border-radius:16px;box-shadow:0 6px 18px #090a152e;padding:15px;overflow:hidden}#lf2 .lf-left,#lf2 .lf-right{display:grid;gap:14px}#lf2 .lf-left{position:sticky;top:82px;max-height:calc(100vh - 100px);overflow:auto;scrollbar-width:thin}#lf2 h1,#lf2 h2,#lf2 h3,#lf2 p{margin:0}#lf2 h1{font:italic 600 clamp(28px,3vw,46px)/1.1 Georgia,serif;color:#fff4fb}#lf2 h2{font-size:15px}#lf2 h3{font-size:17px;line-height:1.3}#lf2 p,#lf2 small{color:var(--lf-muted)}#lf2 small{font-size:12px}#lf2 .lf-heading{margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px}#lf2 .lf-heading p{font-size:13px;margin-top:3px}#lf2 .lf-kicker{font-size:10px;letter-spacing:.16em;color:#a8cfff}#lf2 .lf-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:42px;padding:8px 12px;border-radius:11px;border:1px solid #83b9ee42;background:#263b5688;color:#edf6ff;text-decoration:none;box-shadow:none;backdrop-filter:none!important;transition:background .16s,transform .12s}#lf2 .lf-btn[aria-pressed=true],#lf2 .lf-primary{background:linear-gradient(125deg,#365d94,#456b9dbb);border-color:#a4d3ff91;color:#fff}#lf2 .lf-btn:active{transform:scale(.97)}#lf2 .lf-menu{display:grid;gap:5px;margin:10px 0}#lf2 .lf-menu .lf-btn{justify-content:flex-start}#lf2 .lf-rows{display:grid;gap:6px;margin-top:10px}#lf2 .lf-person{display:flex;align-items:center;gap:8px}#lf2 .lf-person img,#lf2 .lf-author img{width:37px;height:37px;object-fit:cover;border-radius:50%;border:1px solid #c8b3db75}#lf2 .lf-person .lf-btn{min-height:36px;padding:5px 9px}#lf2 .lf-person b{flex:1;font-size:13px}#lf2 .lf-tools{display:grid;gap:9px;margin-bottom:14px}#lf2 .lf-scroll{display:flex;gap:7px;overflow-x:auto;scrollbar-width:thin;padding:2px 0 5px}#lf2 .lf-scroll>*{flex:none;white-space:nowrap}#lf2 .lf-filters{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#lf2 input,#lf2 select{min-height:42px;padding:8px 10px;background:#1a2134;color:#edf6ff;border:1px solid var(--lf-line);border-radius:10px}#lf2 .lf-search{display:flex;flex:1;gap:6px}#lf2 .lf-search input{width:100%}#lf2 .lf-moments{display:flex;justify-content:space-around;gap:7px;margin:0 0 15px;padding:12px 8px}#lf2 .lf-moment{display:grid;justify-items:center;gap:4px;flex:1}#lf2 .lf-moment button{background:none;border:0;color:var(--lf-ink);padding:0;box-shadow:none}#lf2 .lf-moment img{width:clamp(41px,5vw,57px);height:clamp(41px,5vw,57px);border:2px solid #737994;border-radius:50%;object-fit:cover;padding:2px}#lf2 .lf-moment.is-new img{border-color:var(--lf-accent);box-shadow:0 0 8px color-mix(in srgb,var(--lf-accent) 45%,transparent)}#lf2 .lf-moment .lf-name[aria-pressed=true]{color:#a7d6ff;text-decoration:underline;text-underline-offset:4px}#lf2 .lf-stream{display:grid;gap:16px}#lf2 .lf-stream.lf-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#lf2 .lf-post{padding:12px;position:relative;background:radial-gradient(ellipse at 0% 0%,var(--lf-tint,#a65a7c33),transparent 36%),linear-gradient(145deg,#2c344ce8,#221e30e6);animation:lf-in 1.5s cubic-bezier(.22,.78,.2,1) both}#lf2 .lf-author{display:flex;align-items:center;gap:9px;margin-bottom:10px}#lf2 .lf-author div{flex:1}#lf2 .lf-author a{color:inherit;text-decoration:none;font-weight:650}#lf2 .lf-author small{display:block}#lf2 .lf-more-menu{margin-left:auto}#lf2 .lf-media{position:relative;overflow:hidden;border-radius:11px;background:#101321;touch-action:pan-y}#lf2 .lf-media img,#lf2 .lf-media video{display:block;width:100%;height:auto;max-height:none;object-fit:contain;cursor:pointer}#lf2 .lf-media button.lf-image{border:0;background:none;padding:0;width:100%;display:block;box-shadow:none}#lf2 .lf-arrow,#lf2 .lf-count{position:absolute;background:#11182bc9;color:#fff;border:1px solid #b6c8e64d;border-radius:100px;padding:7px;z-index:1}#lf2 .lf-arrow{top:50%;transform:translateY(-50%);width:40px;height:40px;font-size:23px}#lf2 .lf-prev{left:8px}#lf2 .lf-next{right:8px}#lf2 .lf-count{right:8px;top:8px;font-size:12px;padding:4px 9px}#lf2 .lf-locked{min-height:180px;display:grid;place-items:center;background:linear-gradient(135deg,#472d4a,#243c65);color:#e6c6d9;text-align:center;padding:22px;gap:8px}#lf2 .lf-copy{display:grid;gap:7px;margin-top:11px}#lf2 .lf-tags{display:flex;flex-wrap:wrap;gap:4px}#lf2 .lf-tags button{color:#f3a5cd;background:none;border:0;padding:3px 4px;box-shadow:none;font-size:12px}#lf2 .lf-actions{display:flex;align-items:center;gap:4px;justify-content:space-between;border-top:1px solid #9ab7eb24;padding-top:5px;margin-top:6px}#lf2 .lf-actions button{background:none!important;border:0!important;box-shadow:none!important;padding:7px 5px;color:#cbd9ee;display:flex;align-items:center;justify-content:center;gap:4px;min-height:42px;flex:1}#lf2 .lf-actions button[aria-pressed=true]{color:#ff95c0}#lf2 .lf-actions svg,#lf2 .lf-btn svg{width:19px;height:19px;flex:none}#lf2 .lf-view{color:#a9cfff;font-size:12px;display:flex;gap:4px;align-items:center}#lf2 .lf-view svg{width:17px;height:17px}#lf2 .lf-comment-preview{border-top:1px solid #9ab7eb24;padding-top:8px;font-size:12px;overflow-wrap:anywhere}#lf2 .lf-right img{width:100%;border-radius:10px;margin:10px 0 5px;max-height:200px;object-fit:cover}#lf2 .lf-right .lf-btn{width:100%;margin-top:8px}#lf2 .lf-release{display:grid;gap:5px;border-top:1px solid #9ab7eb24;padding:10px 0}#lf2 .lf-empty{padding:24px;text-align:center}#lf2 .lf-end{display:flex;justify-content:center;gap:8px;padding:18px 0}#lf2 .lf-mobile{display:none}#lf2 .lf-pin{font-size:11px;color:#a7d6ff}#lf2 .lf-pop{animation:lf-pop .25s ease}@keyframes lf-in{from{opacity:.2;transform:translateY(8px)}to{opacity:1;transform:none}}@keyframes lf-pop{50%{transform:scale(1.13)}}\n#lf2dialog{width:min(580px,calc(100% - 24px));max-height:85dvh;margin:auto;padding:20px;background:#22283b;color:#f4f4ff;border:1px solid #94b9ed65;border-radius:19px;box-shadow:0 14px 40px #090b18aa;overflow:auto;font:14px/1.5 system-ui}#lf2dialog::backdrop{background:#080a13b8}#lf2dialog h2{margin:0 0 12px;font-size:20px}#lf2dialog p{overflow-wrap:anywhere}#lf2dialog .lf-d-head{display:flex;justify-content:space-between;align-items:start;gap:12px}#lf2dialog button,#lf2dialog input,#lf2dialog textarea,#lf2dialog select{font:inherit;color:#f2f5ff;background:#344b6b;border:1px solid #94b9ed65;border-radius:9px;padding:9px 12px;min-height:44px}#lf2dialog button{cursor:pointer}#lf2dialog textarea,#lf2dialog input{width:100%;background:#151c2d}#lf2dialog form,#lf2dialog .lf-d-list{display:grid;gap:9px}#lf2dialog img,#lf2dialog video{display:block;max-width:100%;max-height:65dvh;object-fit:contain;margin:auto}#lf2dialog .lf-d-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-top:12px}#lf2dialog .lf-d-comment{padding:10px 0;border-bottom:1px solid #94b9ed33}#lf2dialog .lf-d-comment p{margin:3px 0}#lf2dialog.lf-full{width:100%;height:100%;max-height:100%;max-width:100%;padding:12px;border:0;border-radius:0;background:#0b0c16}#lf2dialog.lf-full img,#lf2dialog.lf-full video{max-height:calc(100dvh - 130px);width:100%;height:auto}#lf2dialog.lf-full .lf-d-row{justify-content:center}#lf2dialog .lf-d-note{font-size:12px;color:#b8bed2}\n@media(max-width:1100px){#lf2 .lf-layout{grid-template-columns:170px minmax(0,1fr) 205px;gap:12px}#lf2{padding:16px}}\n@media(max-width:940px){#lf2{padding:12px 10px 30px}#lf2 .lf-layout{display:block}#lf2 .lf-left,#lf2 .lf-right{display:none}#lf2 .lf-mobile{display:flex}#lf2 .lf-heading{margin-bottom:10px}#lf2 .lf-panel{padding:10px}#lf2 .lf-tools{padding:10px;gap:6px}#lf2 .lf-btn,#lf2 input,#lf2 select{min-height:44px}#lf2 .lf-moments{margin-bottom:10px}#lf2 .lf-post{padding:10px;border-radius:15px}#lf2 .lf-stream{gap:12px}#lf2 .lf-filters select{flex:1}#lf2 .lf-search{flex:1 1 100%}#lf2 .lf-stream.lf-grid{grid-template-columns:1fr}#lf2 .lf-actions{gap:1px}#lf2 .lf-actions button{padding:7px 3px}#lf2 .lf-heading .lf-kicker{font-size:9px}#lf2dialog:not(.lf-full){margin:auto 0 0;width:100%;max-width:100%;max-height:85dvh;border-radius:20px 20px 0 0;padding-bottom:calc(16px + env(safe-area-inset-bottom,0px))}}\n@media(prefers-reduced-motion:reduce){#lf2 *,#lf2dialog *{animation:none!important;transition:none!important}}html[data-mg-motion=economy] #lf2 *{animation:none!important;transition:none!important}\n#lf2 .lf-author{position:static;background:transparent!important;box-shadow:none!important;border:0!important;padding:0!important;min-height:0;backdrop-filter:none!important}#lf2 .lf-menu{display:grid!important;grid-template-columns:1fr;justify-items:stretch}#lf2 .lf-menu .lf-btn{width:100%}#lf2 .lf-advanced summary{cursor:pointer;color:#b9d5fa;padding:8px 4px;list-style-position:inside;font-size:13px}#lf2 .lf-advanced[open] .lf-filters{margin-top:7px}#lf2 .lf-advanced .lf-scroll{margin-top:7px}#lf2 .lf-lock-ribbon{position:absolute;left:8px;bottom:8px;padding:6px 10px;border:1px solid #e4bf8c66;border-radius:10px;background:#171321de;color:#f6d8a6;pointer-events:none;display:flex;align-items:center;gap:6px}#lf2 .lf-lock-ribbon svg{width:16px;height:16px}\n@media(min-width:941px){#lf2 .lf-mode-row{display:none}}\n@media(max-width:940px){#lf2 .lf-tools{gap:4px}#lf2 .lf-tools .lf-mobile{display:flex}#lf2 .lf-tools .lf-mobile .lf-btn{min-height:38px;font-size:12px}#lf2 .lf-stream.lf-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}#lf2 .lf-grid .lf-post{padding:7px}#lf2 .lf-grid .lf-author img{width:26px;height:26px}#lf2 .lf-grid .lf-author small{font-size:10px}#lf2 .lf-grid .lf-author .lf-more-menu{padding:4px;min-height:35px}#lf2 .lf-grid .lf-actions{flex-wrap:wrap}#lf2 .lf-grid .lf-actions button{flex:0 0 29%;min-width:32px}#lf2 .lf-grid h3{font-size:14px}#lf2 .lf-grid .lf-copy p{font-size:12px}#lf2 .lf-grid .lf-tags{display:none}}\n#lf2 .lf-due{margin-bottom:12px;display:grid;gap:6px}#lf2 .lf-due .lf-btn{justify-content:flex-start}#lf2dialog.lf-full{touch-action:pan-y}#lf2dialog.lf-full .lf-d-head{align-items:center}#lf2dialog.lf-full p{text-align:center}\n/* Living Feed 3.0: scope strictly to the feed and its dialogs. */\n#app[data-foxie-bg=\"feed\"]{background-color:#101323!important;background-image:linear-gradient(180deg,#11132344,#111323b0 75%,#111323),url('https://storage.yandexcloud.net/miafan-public-interface/foxie-interface/default/15d58f9dadbd0a0db91cc042d5cc1ebd0ed71fb64b76ff969e43cae9c8677e89.webp')!important;background-size:100% 100%,100% auto!important;background-repeat:no-repeat!important;background-position:top center!important;background-attachment:scroll!important}\n#lf2{--lf-line:#9ab7eb32;--lf-glass:linear-gradient(145deg,#293b5688,#1b2034e0);padding-top:16px;font-size:14px;letter-spacing:.005em}\n#lf2 .lf-post{background:linear-gradient(135deg,var(--lf-tint,#6b90da36),transparent 42%),linear-gradient(160deg,#242d42d9,#171c2ae8);border-color:#90b1e44a;box-shadow:0 6px 16px #05081032;content-visibility:auto;contain-intrinsic-size:auto 520px}\n#lf2 .lf-post h3{font-size:clamp(16px,1.35vw,19px);font-weight:680;letter-spacing:-.02em}#lf2 .lf-copy{gap:9px}#lf2 .lf-copy p{line-height:1.55;color:#d4d8e6}#lf2 .lf-panel{background:var(--lf-glass);box-shadow:0 4px 12px #080a1525;backdrop-filter:none!important}#lf2 .lf-left .lf-panel,#lf2 .lf-right .lf-panel{padding:12px}#lf2 .lf-menu .lf-btn{border-color:transparent;background:transparent;justify-content:flex-start}#lf2 .lf-menu .lf-btn[aria-pressed=true]{background:#42699766;border-color:#95caff77}#lf2 .lf-heading{margin-bottom:10px}#lf2 .lf-heading h1{font-size:clamp(29px,3vw,42px)}#lf2 .lf-tools{gap:4px;padding:10px}#lf2 .lf-moments{padding:10px 6px;margin-bottom:10px}#lf2 .lf-btn svg,#lf2 .lf-actions svg,#lf2dialog .lf-btn svg{width:18px;height:18px;flex:none}#lf2 .lf-more-menu{font-size:19px;background:transparent;border-color:transparent}#lf2 .lf3-return{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}#lf2 .lf3-return b{flex:1}#lf2 .lf-empty{padding:34px 18px;display:grid;justify-items:center;gap:12px}#lf2 .lf-empty svg{width:32px;height:32px;color:#a7d6ff}#lf2 .lf-empty p{max-width:290px}#lf2 .lf3-related,#lf2 .lf3-poll{border:1px solid #99b4e23b;border-radius:12px;background:#1a293d88;padding:10px;display:grid;gap:8px}#lf2 .lf3-related{display:flex;align-items:center;justify-content:space-between}#lf2 .lf3-related>div{display:grid;gap:3px}#lf2 .lf3-poll .lf-btn{justify-content:flex-start}#lf2 .lf3-film{display:flex;gap:6px;overflow-x:auto;padding:7px 3px;scrollbar-width:thin;touch-action:pan-x}#lf2 .lf3-film button{flex:0 0 58px;height:50px;border:1px solid #92b6e055;padding:0;border-radius:8px;overflow:hidden;background:#1a2638}#lf2 .lf3-film button[aria-pressed=true]{border:2px solid #addcff}#lf2 .lf3-film img{width:100%;height:100%;object-fit:cover}#lf2 .lf3-collage,#lf2 .lf3-compare-details{padding:5px 0;color:#b9d8fa;font-size:12px}#lf2 .lf3-collage summary,#lf2 .lf3-compare-details summary{cursor:pointer;padding:5px}#lf2 .lf3-collage>div{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}#lf2 .lf3-collage button{padding:0;overflow:hidden;border:1px solid #8a9ec455;border-radius:8px;background:#152034;aspect-ratio:1}#lf2 .lf3-collage img{width:100%;height:100%;object-fit:cover}#lf2 .lf3-compare-stage{position:relative;background:#111725}#lf2 .lf3-compare-stage img{width:100%;max-height:65vh;object-fit:contain;display:block}#lf2 .lf3-compare-stage .lf3-after{position:absolute;inset:0;height:100%;clip-path:inset(0 0 0 var(--lf3-split,50%))}#lf2 .lf3-compare label{display:flex;align-items:center;gap:8px}#lf2 .lf3-compare input{flex:1;min-width:0}#lf2 .lf3-progress{height:3px;background:#a9c5e633;border-radius:4px}#lf2 .lf3-progress span{display:block;height:100%;background:#afd9ff}#lf2dialog .lf3-story-progress{display:flex;gap:4px;margin:6px 0 14px}#lf2dialog .lf3-story-progress i{height:3px;flex:1;background:#ffffff33;border-radius:3px}#lf2dialog .lf3-story-progress i.on{background:#a9d8ff}#lf2dialog label{display:grid;gap:5px;margin:5px 0}#lf2dialog input[type=checkbox]{width:18px;min-height:18px}#lf2dialog [data-lf3-fields]{display:grid;gap:7px}#lf2dialog .lf-d-comment{background:#18233788;border-radius:10px;padding:9px;margin:3px 0}#lf2dialog .lf-d-head{position:sticky;top:0;background:#22283b;z-index:2;padding:4px 0}#lf2dialog.lf-full .lf-d-head{background:#0b0c16}#lf2 .lf3-locked-copy{padding:10px;border:1px solid #e4bf8c50;border-radius:10px;color:#f5d7a4;background:#4b3b332f}#lf2 .lf-locked{background:radial-gradient(ellipse at 18% 0%,var(--lf-tint),transparent 70%),linear-gradient(145deg,#30253f,#182e4a)}#lf2 .lf3-mobile-extra{display:none}\n@media(max-width:940px){#lf2{padding:10px 10px 28px}#lf2 .lf-heading p{display:none}#lf2 .lf-heading .lf-kicker{font-size:9px}#lf2 .lf-moments{margin-bottom:8px}#lf2 .lf-mode-row .lf-btn{min-height:44px}#lf2 .lf-tools>.lf-scroll:not(.lf-mode-row):not(.lf-mobile){margin:0}#lf2 .lf-tools .lf-mobile{display:none}#lf2 .lf3-mobile-extra{display:flex;flex-wrap:wrap;gap:6px}#lf2 .lf-post{border-radius:14px;padding:9px;contain-intrinsic-size:auto 460px}#lf2 .lf-stream{gap:12px}#lf2 .lf3-related .lf-btn{min-height:44px}#lf2 .lf3-film button{flex-basis:60px;height:52px}#lf2 .lf-moment>button:first-child{min-height:44px}#lf2 .lf-moment .lf-name{min-height:25px}#lf2 .lf-more-menu{min-width:44px}}\n@media(prefers-reduced-motion:reduce){#lf2 *,#lf2dialog *{animation:none!important;transition:none!important}}\n\n/* Living Feed 3.1 — compact navigation; no additional background effects. */\n#lf2 .lf3-compact-tools{display:none}\n#lf2 .lf-moment .lf-hero-pick{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-width:0;padding:3px 1px;border-radius:12px;line-height:1.2;white-space:nowrap;box-shadow:none!important;background:transparent!important;border:1px solid transparent!important}\n#lf2 .lf-moment .lf-hero-pick[aria-pressed=true]{background:#537eb62b!important;border-color:#a7d6ff88!important;color:#d6edff!important}\n#lf2 .lf-moment .lf-hero-pick[aria-pressed=true] img{border-color:#b9e2ff}\n#lf2 .lf-moment .lf-name{font-size:13px;min-height:0!important}\n#lf2 .lf3-clear-hero{font-size:12px;min-height:36px;padding:5px 10px;flex:none}\n#lf2dialog a.lf-btn{color:#d1e8ff;padding:8px;text-align:center}\n#lf2dialog select[data-lf-select]{width:100%}\n@media(max-width:940px){\n #lf2{padding:8px 8px 24px;font-size:13px}\n #lf2 .lf-heading{margin:0 0 5px;min-height:36px}\n #lf2 .lf-heading h1{font-size:25px;line-height:1.1}\n #lf2 .lf-heading .lf-kicker{display:none}\n #lf2 .lf-moments{gap:4px;margin:0 0 7px;padding:3px 0;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible}\n #lf2 .lf-moment{flex:1;min-width:0;gap:0}\n #lf2 .lf-moment .lf-hero-pick{min-height:54px;padding:3px 1px;gap:3px}\n #lf2 .lf-moment img{width:36px;height:36px;padding:1px;border-width:2px;box-shadow:none}\n #lf2 .lf-moment .lf-name{font-size:11px}\n #lf2 .lf3-story-tools,#lf2 .lf-tools{display:none}\n #lf2 .lf3-compact-tools{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 44px;gap:6px;align-items:center;margin-bottom:9px}\n #lf2 .lf3-compact-tools select,#lf2 .lf3-compact-tools button{width:100%;min-width:0;min-height:44px;height:44px;font-size:12px;padding:4px 7px;border-radius:10px;background:#233750a6;color:#edf6ff;border:1px solid #8bc4ff42;box-shadow:none!important;backdrop-filter:none!important}\n #lf2 .lf3-compact-tools select{text-overflow:ellipsis}\n #lf2 .lf3-compact-tools .lf3-tools-icon{padding:0;display:grid;place-items:center}\n #lf2 .lf3-compact-tools .lf3-tools-icon svg{width:20px;height:20px}\n #lf2 .lf3-return:not(.lf3-story-tools),#lf2 .lf-due{padding:6px 8px;margin-bottom:6px;font-size:11px;gap:4px;border-radius:10px}\n #lf2 .lf3-return:not(.lf3-story-tools) .lf-btn{min-height:34px;padding:4px 8px;font-size:11px}\n #lf2 .lf-post{padding:8px}\n #lf2 .lf-author{margin-bottom:7px;gap:7px}\n #lf2 .lf-author img{width:32px;height:32px}\n #lf2 .lf-author small{font-size:11px}\n #lf2 .lf-more-menu{min-height:36px;padding:4px 8px}\n #lf2dialog .lf-d-list .lf-btn{justify-content:flex-start;text-align:left}\n}\n\n\n/* FOXIE Midnight — scoped to the live feed. */\nhtml body #app:has(#lf2.mn){background:#0d0c14!important}\n#app #lf2.mn{isolation:isolate;position:relative}\n#app #lf2.mn:before{content:\"\";position:fixed;inset:0;pointer-events:none;z-index:-1;background:radial-gradient(ellipse at 82% 0%,color-mix(in srgb,var(--mn) 16%,transparent),transparent 58%),radial-gradient(circle at 0 55%,#211a3866,transparent 58%)}\nhtml body #app #lf2.mn .lf-main{min-width:0}\nhtml body #app #lf2.mn .mn-week{display:flex!important;position:relative;isolation:isolate;flex-direction:column;justify-content:center;align-items:flex-start;overflow:hidden;text-align:left;width:100%;height:clamp(136px,37vw,177px);border:1px solid #ffffff15!important;border-radius:20px!important;background:linear-gradient(110deg,#16131f 20%,color-mix(in srgb,var(--star) 45%,#151321))!important;padding:18px!important;margin:0 0 19px!important;gap:6px;color:white!important;box-shadow:none!important}\n#app #lf2.mn .mn-week img{position:absolute;inset:0 0 0 auto;width:55%;height:100%;object-fit:cover;object-position:50% 17%;mask-image:linear-gradient(90deg,transparent,#000 38%);z-index:-1}\n#app #lf2.mn .mn-week strong{font-size:clamp(24px,6vw,34px);line-height:1.12;max-width:62%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#app #lf2.mn .mn-week span{font-size:13px;font-weight:550;text-shadow:0 1px 5px #000}\n#app #lf2.mn .mn-week .mn-link{background:#fff1f7;color:#241824;border-radius:22px;padding:8px 12px;text-shadow:none;margin-top:3px}\nhtml body #app #lf2.mn .lf-feed-toolbar{background:transparent!important;box-shadow:none!important;border:0!important;padding:0!important;backdrop-filter:none!important}\nhtml body #app #lf2.mn .lf-feed-toolbar h1{font-size:clamp(29px,4vw,38px)!important;letter-spacing:-.04em!important}\n#app #lf2.mn .fx5-feed-lead{display:none!important}\n#app #lf2.mn .mn-strip{display:flex;gap:clamp(14px,2vw,24px);overflow-x:auto;padding:7px 4px;scrollbar-width:thin;scrollbar-color:#ffffff20 transparent;max-width:100%}\nhtml body #app #lf2.mn .mn-strip button{display:grid;justify-items:center;gap:7px;flex:none;min-width:54px;background:none!important;border:none!important;box-shadow:none!important;color:#dedbe7!important;font-size:14px!important;padding:0!important}\n#app #lf2.mn .mn-strip span{display:grid;place-items:center;background:#292539;font-size:23px;border-radius:50%;width:clamp(50px,6vw,62px);aspect-ratio:1;overflow:hidden}\n#app #lf2.mn .mn-strip img{width:100%;height:100%;object-fit:cover;object-position:center 15%}\n#app #lf2.mn .mn-strip [aria-pressed=true] span{outline:2px solid var(--mn);outline-offset:2px}\nhtml body #app #lf2.mn .lf-feed-tabs{background:none!important;border:0!important;padding:0!important;box-shadow:none!important}\nhtml body #app #lf2.mn .lf-feed-tabs button[aria-pressed=true]{color:var(--mn)!important;background:color-mix(in srgb,var(--mn) 12%,transparent)!important}\nhtml body #app #lf2.mn .lf-post{background:#191822!important;border:1px solid #ffffff12!important;border-radius:19px!important;box-shadow:none!important}\nhtml body #app #lf2.mn .lf-author>img{display:block!important;width:40px!important;height:40px!important;border-radius:50%;object-fit:cover}\nhtml body #app #lf2.mn article.lf-post:not(.lf-type-manga) .lf-copy:has(>.lf-engage-actions){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center}\n#app #lf2.mn .lf-copy>*{grid-column:1/-1}\n#app #lf2.mn .lf-copy>.lf-engage-actions{grid-column:1;grid-row:1}\nhtml body #app #lf2.mn .lf-copy>.lf-engage-actions~button[data-fox-save-kind]{margin:0!important;grid-column:2;grid-row:1;min-height:44px;width:auto!important;font-size:13px!important;background:transparent!important;border:0!important;padding:4px!important;color:var(--mn)!important}\n@media(min-width:941px){\nhtml body #app #lf2.mn:has(.f26-rail .mn-week) .lf-main>.mn-week{display:none!important}\nhtml body #app #lf2.mn .f26-rail .mn-week{height:clamp(230px,36vh,370px);justify-content:flex-end;margin:0!important}\n#app #lf2.mn .f26-rail .mn-week img{width:100%;object-position:center 12%;mask-image:linear-gradient(#000 30%,transparent 100%)}\n#app #lf2.mn .f26-rail{max-height:calc(100dvh - 116px);overflow:auto;scrollbar-width:thin}\n}\n@media(max-width:940px){html body #app #lf2.mn .f26-rail .mn-week{display:none!important}}\n";
          el.replaceWith(fallback);
          resolve();
          return;
        }
        el.remove();
        pending.delete(url);
        reject(Error('Failed to load '+url));
      };
      const slot = css && document.querySelector('meta[data-page-css="'+url+'"]');
      if (slot) slot.after(el); else document.head.append(el);
    });
    pending.set(url,task);
    return task;
  }
  async function ensure(name) {
    await Promise.all(pages[name].map(load));
    ready.add(name);
  }
  function failure(error,retry) {
    console.error(error);
    const alert=document.createElement('div'), button=document.createElement('button');
    alert.className='wrap subpage'; alert.role='alert';
    alert.textContent='Не удалось загрузить раздел. ';
    button.className='btn'; button.textContent='Повторить';
    button.onclick=()=>{alert.remove();retry();};
    alert.append(button); app.prepend(alert);
  }
  function view(...args) {
    const id=++revision, key=route(), needed=assets(key);
    if (needed.every(name=>ready.has(name))) {
      app.removeAttribute('aria-busy');
      return original.apply(this,args);
    }
    app.setAttribute('aria-busy','true');
    const current=()=>id===revision && key===route();
    Promise.all(needed.map(ensure)).then(()=>{
      if(current()) view(...args);
    },error=>{
      if(!current())return;
      app.removeAttribute('aria-busy');
      failure(error,()=>view(...args));
    });
  }
  // Cross-page buttons can open a viewer without navigating first.
  function bridge(name,api,methods) {
    const shell={active:()=>matchMedia('(max-width:940px)').matches};
    for(const method of methods) shell[method]=(...args)=>{
      const hash=location.hash;
      ensure(name).then(()=>{
        if(hash===location.hash && window[api]!==shell)window[api][method](...args);
      },error=>failure(error,()=>shell[method](...args)));
      return true;
    };
    window[api]=shell;
  }
  bridge('shop','fm5Commerce',['checkout','openCategory']);
  bridge('manga','fm4Reader',['start']);
  bridge('profile','fm6Profile',['focusEdit']);
  window.fm6Profile.isRoute=key=>/^profile(?:-|$)/.test(key);
  bridge('gallery','fm2Gallery',['view','browse','openHero','openClubWorks']);
  bridge('feed','foxieLivingFeed',['subscriptions','hero']);
  window.foxieLivingFeed.serverRefresh=()=>{};
  bridge('home','fm2Editorial',['openHero']);
  render=view;
  function warm(){
    for(const name of assets(route()))ensure(name).catch(()=>{});
  }
  function lazySection(){
    const key=route();
    if(/^(shop|cart|product-|fox-order)/.test(key)&&!document.querySelector('script[data-fox-shop-load]')){
      const s=document.createElement('script');s.defer=true;s.dataset.foxShopLoad='1';s.src='./foxie-shop-load.js?v=noir21d';document.head.append(s);
    }
    if(/^(gallery|admin|art-|studio-art-)/.test(key)&&!document.querySelector('script[data-fox-interface]')){
      const s=document.createElement('script');s.type='module';s.dataset.foxInterface='1';s.src='./foxie-interface-bootstrap.mjs?v=studio22';document.head.append(s);
    }
  }
  addEventListener('hashchange',()=>{lazySection();warm();},true);
  lazySection();
  addEventListener('foxie:studio-session-change',()=>{if(['admin','gallery'].includes(route()))view(false);});
  if(route()!=='home')warm();
})();