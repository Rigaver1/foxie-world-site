'use strict';
// Opt-in integration test. Only fetch public catalogs and one free preview.
// Browser requests are replayed from memory, never forwarded to the network.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {promisify}=require('node:util');
const execFile=promisify(require('node:child_process').execFile);
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const origin='https://miafan.ru';
const edge='https://msrbkztfdemgntujpygh.supabase.co/functions/v1/';
const studio='foxie-studio-art/';
const endpoints=['studio-art-health','living-feed','gallery','shop/sets','manga/catalog'].map(p=>studio+p)
  .concat(['foxie-gallery-packs/list','foxie-interface/foxie-interface/manifest']);
const responses=new Map();
async function read(endpoint,image=false){
  const url=edge+endpoint;
  const {stdout}=await execFile('curl',['-q','--fail','--silent','--show-error','--max-time','30',
    '--header','Origin: '+origin,'--write-out','\n%{http_code}|%{content_type}|%header{access-control-allow-origin}',url],
    {encoding:'buffer',maxBuffer:12*1024*1024});
  const marker=stdout.lastIndexOf(10);
  const [status,type,cors]=stdout.subarray(marker+1).toString().trim().split('|');
  assert.equal(status,'200',endpoint);
  assert([origin,'*'].includes(cors),'CORS: '+endpoint);
  assert(type.startsWith(image?'image/':'application/json'),endpoint);
  const body=stdout.subarray(0,marker);
  responses.set(url,{body,contentType:type,headers:{'access-control-allow-origin':cors}});
  return image?body.length:JSON.parse(body);
}
async function replay(route){
  const request=route.request(), url=new URL(request.url());
  if(request.method()!=='GET')return route.abort();
  if(responses.has(url.href))return route.fulfill(responses.get(url.href));
  if(url.origin===origin){
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
  }
  return route.abort();
}
(async()=>{
  const [flags,feed,gallery,shop,manga,packs,manifest]=await Promise.all(endpoints.map(p=>read(p)));
  assert(flags.enabled&&flags.news&&flags.shopSets&&flags.mangaReader);
  for(const list of [feed,gallery,shop,manga,packs])assert(Array.isArray(list.items));
  console.log('First page counts',feed.items.length,gallery.items.length,shop.items.length,manga.items.length,packs.items.length,manifest.slots.length);
  const free=feed.items.find(i=>i.type==='art'&&(!i.access||i.access==='free'));
  if(free){
    assert(/^[a-f0-9-]{36}$/i.test(free.artId));
    assert(await read(studio+'artworks/'+free.artId+'/preview',true)>0);
  }
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const width of [390,1366]){
      const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(12000);
      await page.route('**/*',replay);
      await page.goto(origin+'/#world',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:16000});
      await page.locator('.worldLinks [data-do=home]').click();
      const cards=page.locator('.worldNews [data-foxie-home-feed-id]');
      if(free){
        await cards.first().waitFor();
        const title=page.locator('.feature h1');
        assert.match(await title.innerText(),/[^\s.\u3164]/u);
        if(feed.items[0]===free)await page.locator('.feature img').evaluate(img=>img.decode());
        const more=page.locator('.f26-load');
        if(await more.isVisible()){
          assert.equal(await page.locator('[data-foxie-home-feed-id]:visible').count(),6);
          while(await more.isVisible())await more.click();
        }
        assert.equal(await page.locator('[data-foxie-home-feed-id]:visible').count(),await cards.count());
        assert.equal(await page.locator('[data-news-locked=true] img[src$="/preview"]').count(),0);
        assert.equal(await page.locator('.worldNews').innerText().then(s=>s.includes('\u3164')),false);
      }
      const go=key=>page.evaluate(k=>{location.hash=k;},key);
      await go('gallery');
      if(gallery.items.length)await page.waitForSelector('.ob-stream .fm3-tile:not(.foxpack)');
      await go('feed');
      if(free)await page.waitForSelector('.lf-studio-art');
      await go('shop');
      if(!shop.items.length)await page.getByText('Опубликованных наборов пока нет.',{exact:true}).first().waitFor();
      await page.locator('[data-part=shop] [data-do=cart]').click();
      await page.locator('[data-fox-shop-cart] [data-fox-native=account-login]').click();
      await page.waitForSelector('#foxie-account-login');
      await page.keyboard.press('Escape');
      await go('manga');
      if(!manga.items.length)await page.getByText('Опубликованных глав пока нет.',{exact:true}).first().waitFor();
      await go('profile');
      await page.waitForSelector('.foxie-profile-gate');
      await go('club');
      await page.waitForSelector('.roy-plans');
      assert.deepEqual(errors,[]);
      console.log('PASS public data, guest flow',width);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
