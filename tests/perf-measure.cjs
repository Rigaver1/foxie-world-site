// Cold and repeat measurement. Repeat waits for the service worker and caches, then reloads.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const origin=process.env.FOXIE_ORIGIN||'https://miafan.ru';
const branch=process.env.FOXIE_BRANCH==='1';
const out=process.env.FOXIE_PERF_OUT||'/tmp/foxie-perf.json';
const label=process.env.FOXIE_PERF_LABEL||'run';

function summarize(rows){
  const seen=new Map();
  let bytes=0, dup=0, edge=0, network=0;
  for(const r of rows){
    bytes+=r.bytes||0;
    if(!r.fromSW) network++;
    const key=r.url.split('#')[0];
    seen.set(key,(seen.get(key)||0)+1);
    if(r.url.includes('/functions/v1/')) edge++;
  }
  for(const n of seen.values()) if(n>1) dup+=n-1;
  return {requests:rows.length, network, bytes, edge, dup};
}

async function metrics(page){
  return page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const paints=Object.fromEntries(performance.getEntriesByType('paint').map(p=>[p.name,p.startTime]));
    const bag=window.__foxiePerf||{};
    return {
      ttfb:nav?Math.round(nav.responseStart):null,
      fcp:Math.round(paints['first-contentful-paint']||0),
      lcp:Math.round(bag.lcp||0),
      cls:Math.round((bag.cls||0)*1000)/1000,
      tbt:Math.round(bag.tbt||0)
    };
  });
}

function watch(page){
  const rows=[];
  page.on('response',res=>{
    const req=res.request();
    let bytes=0;
    try{bytes=Number(res.headers()['content-length']||0);}catch{}
    rows.push({url:req.url(), status:res.status(), bytes, fromSW:res.fromServiceWorker()});
  });
  return rows;
}

async function prep(page){
  await page.addInitScript(()=>{
    window.__foxiePerf={lcp:0,cls:0,tbt:0};
    try{new PerformanceObserver(list=>{const e=list.getEntries().at(-1); if(e) window.__foxiePerf.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries()) if(!e.hadRecentInput) window.__foxiePerf.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries()) window.__foxiePerf.tbt+=Math.max(0,e.duration-50);}).observe({type:'longtask',buffered:true});}catch{}
  });
}

async function throttle(context,page,mobile){
  if(!mobile) return;
  const client=await context.newCDPSession(page);
  await client.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:1.6*1024*1024/8,uploadThroughput:0.75*1024*1024/8,latency:150});
  await client.send('Emulation.setCPUThrottlingRate',{rate:4});
}

async function openContext(browser,profile){
  const mobile=profile==='mobile';
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    deviceScaleFactor:mobile?2:1,
    isMobile:mobile, hasTouch:mobile,
    ignoreHTTPSErrors:branch,
    serviceWorkers:'allow'
  });
  const page=await context.newPage();
  await prep(page);
  await throttle(context,page,mobile);
  return {context,page,mobile};
}

async function waitReady(page,mobile){
  await page.waitForTimeout(mobile?12000:4000);
}

async function scenario(browser,profile,hash,warm){
  const {context,page,mobile}=await openContext(browser,profile);
  const rows=watch(page);
  await page.goto(origin+'/'+hash,{waitUntil:'domcontentloaded',timeout:90000});
  await waitReady(page,mobile);
  if(!warm){
    const row={label,profile,hash,warm:false,...await metrics(page),...summarize(rows)};
    await context.close();
    return row;
  }
  await page.waitForFunction(()=>navigator.serviceWorker?.controller,{timeout:20000}).catch(()=>{});
  await page.waitForFunction(async()=>{
    if(!window.caches) return true;
    const names=await caches.keys();
    return names.some(n=>n.startsWith('foxie-public-img')||n.startsWith('foxie-assets'));
  },{timeout:15000}).catch(()=>{});
  await page.waitForTimeout(1500);
  rows.length=0;
  await page.reload({waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForTimeout(mobile?8000:3000);
  const row={label,profile,hash,warm:true,...await metrics(page),...summarize(rows)};
  await context.close();
  return row;
}

async function viewer(browser,profile){
  const {context,page,mobile}=await openContext(browser,profile);
  const rows=watch(page);
  await page.goto(origin+'/#feed',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForSelector('#lf2 a.lf-image',{timeout:40000});
  await page.waitForTimeout(mobile?2000:500);
  const before=rows.length;
  await page.locator('#lf2 a.lf-image').first().click();
  await page.waitForSelector('.viewer.on',{timeout:20000}).catch(()=>{});
  await page.waitForTimeout(mobile?2500:1200);
  const extra=rows.slice(before);
  const row={label,profile,hash:'viewer',warm:false,...summarize(extra), opened:await page.locator('.viewer.on').count()};
  await context.close();
  return row;
}

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome',
    args:branch?['--host-resolver-rules=MAP miafan.ru 127.0.0.1:8443','--ignore-certificate-errors']:[]
  });
  const rows=[];
  try{
    for(const profile of ['mobile','desktop']){
      rows.push(await scenario(browser,profile,'#feed',false));
      rows.push(await scenario(browser,profile,'#feed',true));
      rows.push(await scenario(browser,profile,'#gallery',false));
      rows.push(await viewer(browser,profile));
      console.log(label, profile, 'done');
    }
  }finally{await browser.close();}
  fs.writeFileSync(out,JSON.stringify(rows,null,2));
  console.log(JSON.stringify(rows,null,2));
})().catch(e=>{console.error(e);process.exit(1);});
