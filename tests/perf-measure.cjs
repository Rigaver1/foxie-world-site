// Local or live performance sample. Same profiles as the 2027-01-01 audit.
'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const origin=process.env.FOXIE_ORIGIN||'https://miafan.ru';
const localRoot=process.env.FOXIE_LOCAL_ROOT||'';
const out=process.env.FOXIE_PERF_OUT||'/tmp/foxie-perf.json';
const label=process.env.FOXIE_PERF_LABEL||'run';

function summarize(requests){
  const seen=new Map();
  let bytes=0, dup=0, edge=0;
  for(const r of requests){
    bytes+=r.bytes||0;
    const key=r.url.split('#')[0];
    seen.set(key,(seen.get(key)||0)+1);
    if(r.url.includes('/functions/v1/'))edge++;
  }
  for(const n of seen.values())if(n>1)dup+=n-1;
  return {requests:requests.length,bytes,edge,dup};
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

async function attach(page){
  const requests=[];
  page.on('response',async res=>{
    const req=res.request();
    let bytes=0;
    try{const h=res.headers(); bytes=Number(h['content-length']||0);}catch{}
    requests.push({url:req.url(),status:res.status(),bytes,type:req.resourceType()});
  });
  return requests;
}

async function routeLocal(page){
  if(!localRoot)return;
  await page.route('https://miafan.ru/**',async r=>{
    const u=new URL(r.request().url());
    let rel=decodeURIComponent(u.pathname);
    if(rel==='/'||rel==='')rel='/index.html';
    const file=path.resolve(localRoot,'.'+rel);
    if(!file.startsWith(path.resolve(localRoot)+path.sep)&&file!==path.resolve(localRoot))return r.continue();
    if(fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({path:file});
    return r.continue();
  });
}

async function open(browser,profile,hash){
  const mobile=profile==='mobile';
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    deviceScaleFactor:mobile?2:1,
    isMobile:mobile,hasTouch:mobile,serviceWorkers:'allow'
  });
  const page=await context.newPage();
  await page.addInitScript(()=>{
    window.__foxiePerf={lcp:0,cls:0,tbt:0};
    try{new PerformanceObserver(list=>{const e=list.getEntries().at(-1);if(e)window.__foxiePerf.lcp=e.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__foxiePerf.cls+=e.value;}).observe({type:'layout-shift',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const e of list.getEntries())window.__foxiePerf.tbt+=Math.max(0,e.duration-50);}).observe({type:'longtask',buffered:true});}catch{}
  });
  await routeLocal(page);
  if(mobile){
    const client=await context.newCDPSession(page);
    await client.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:1.6*1024*1024/8,uploadThroughput:0.75*1024*1024/8,latency:150});
    await client.send('Emulation.setCPUThrottlingRate',{rate:4});
  }
  const requests=await attach(page);
  const started=Date.now();
  await page.goto(origin+'/'+hash,{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForTimeout(mobile?12000:4000);
  const m=await metrics(page);
  return {context,page,requests,metrics:m,elapsed:Date.now()-started};
}

async function scenario(browser,profile,hash,warm){
  const first=await open(browser,profile,hash);
  if(!warm){
    const row={label,profile,hash,warm:false,...first.metrics,...summarize(first.requests)};
    await first.context.close();
    return row;
  }
  await first.page.reload({waitUntil:'domcontentloaded',timeout:60000});
  first.requests.length=0;
  await first.page.waitForTimeout(profile==='mobile'?8000:3000);
  const m=await metrics(first.page);
  const row={label,profile,hash,warm:true,...m,...summarize(first.requests)};
  await first.context.close();
  return row;
}

async function viewer(browser,profile){
  const first=await open(browser,profile,'#feed');
  await first.page.waitForSelector('#lf2 a.lf-image',{timeout:30000});
  const before=first.requests.length;
  const edgeBefore=first.requests.filter(r=>r.url.includes('/functions/v1/')).length;
  await first.page.locator('#lf2 a.lf-image').first().click();
  await first.page.waitForSelector('.viewer.on',{timeout:20000}).catch(()=>{});
  await first.page.waitForTimeout(profile==='mobile'?4000:1500);
  const extra=first.requests.slice(before);
  const row={label,profile,hash:'viewer',warm:false,requests:extra.length,edge:extra.filter(r=>r.url.includes('/functions/v1/')).length,bytes:extra.reduce((s,r)=>s+r.bytes,0),dup:summarize(extra).dup,edgeBefore};
  await first.context.close();
  return row;
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/google-chrome'});
  const rows=[];
  try{
    for(const profile of ['mobile','desktop']){
      rows.push(await scenario(browser,profile,'#feed',false));
      rows.push(await scenario(browser,profile,'#feed',true));
      rows.push(await scenario(browser,profile,'#gallery',false));
      rows.push(await viewer(browser,profile));
      console.log(profile,'done');
    }
  }finally{await browser.close();}
  fs.writeFileSync(out,JSON.stringify(rows,null,2));
  console.log(JSON.stringify(rows,null,2));
})().catch(e=>{console.error(e);process.exit(1);});
