'use strict';
// Local fixture only, no session cookies, no traffic to the live site.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {chromium} = require('playwright');
const root = path.resolve(__dirname,'..');
const id = n => '00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const items = Array.from({length:7},(_,i)=>({
  feedId:id(i),type:i%2?'news':'art',title:i===4?'\u3164':i===6?'.':'Публикация '+i,
  heroIds:i===4?['YUNA']:[],width:720,height:960,
  publishedAt:new Date(Date.UTC(2025,5,15-i)).toISOString(),
  ...(i%2 ? {newsId:id(i+10),body:'Текст публикации'} :
    {artId:id(i+20),access:i===0?'club':'free',clubTier:i===0?2:null})
}));
const origin = 'https://miafan.ru';
async function fixture(route) {
  const url = new URL(route.request().url());
  const file = path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if (url.origin===origin && file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return route.fulfill({path:file});
  }
  const headers={'access-control-allow-origin':origin};
  if(url.pathname.endsWith('/studio-art-health'))return route.fulfill({headers,json:{version:1,enabled:true,news:true}});
  if(url.pathname.endsWith('/gallery'))return route.fulfill({headers,json:{items:items.filter(i=>i.type==='art'),nextCursor:null}});
  if(url.pathname.endsWith('/living-feed'))return route.fulfill({headers,json:{items,nextCursor:null}});
  if(url.pathname.endsWith('/preview'))return route.fulfill({headers,path:path.join(root,'design/stage.webp')});
  return route.abort();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for(const width of [320,390,768,941,1366]){
      const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
      const errors=[];
      page.setDefaultTimeout(7500);
      page.on('pageerror',err=>errors.push(err.message));
      await page.route('**/*',fixture);
      await page.goto(origin+'/#home',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('.worldNews [data-news-kind]');
      await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:15000});
      const news=page.locator('.worldNews');
      assert.equal(await news.locator('[data-news-kind]').count(),7);
      assert.equal(await news.locator('.feature h1').textContent(),'Неоновая ночь');
      await news.locator('.steps button').last().click();
      assert.equal(await news.locator('.feature h1').textContent(),'Письмо из Токио');
      await news.locator('[data-do=promo]').click();
      await news.locator('dialog[open] [data-do=close]').click();
      await news.locator('button[data-do="kind:3"]').click();
      assert.equal(await news.locator('[data-news-kind]:visible').count(),3);
      await news.locator('[data-do=sort]').click();
      assert.equal(await news.locator('[data-news-kind]').first().evaluate(x=>x.style.order),'7');
      await news.locator('button[data-do="kind:0"]').click();
      assert.equal(await news.locator('[data-news-locked=true] img').count(),0);
      assert.match((await news.locator('fox-view[data-part=story] h3').allTextContents()).join(' '),/Юна · /);
      assert.match((await news.locator('fox-view[data-part=story] h3').allTextContents()).join(' '),/Иллюстрация FOXIE · /);
      await news.locator('fox-view[data-part=story] [data-do=open]').nth(2).click();
      await page.waitForURL(u=>u.hash==='#studio-art-'+id(22));
      if(width<941){
        await page.locator('#more').click();
        await page.locator('#fm2-menu [data-do=profile]').click();
      }else{
        await page.locator('#more').click();
        await page.locator('.f26-drawer [data-do=profile]').click();
      }
      await page.locator('.foxie-profile-gate button').first().click();
      await page.waitForSelector('#foxie-account-login');
      assert.equal(await page.locator('#foxie-account-login').evaluate(f=>f.checkValidity()),false);
      await page.keyboard.press('Escape');
      for(const key of ['gallery','feed','shop','cart','club','characters','manga','search','profile-library']){
        await page.evaluate(k=>location.hash=k,key);
        await page.waitForTimeout(420);
        assert(await page.evaluate(()=>document.querySelector('#app').offsetHeight>0),key);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow at '+width);
        if(key==='gallery'){
          await page.locator('[data-part=gallery] [data-do=filter]').click();
          await page.locator('.ob-search input').waitFor();
          await page.locator('[data-part=gallery] [data-do=filter]').click();
          await page.locator('.ob-search input').waitFor({state:'hidden'});
          for(const chosen of ['three','two']){
            const count=(width>=941?4:width>720?3:2)+(chosen==='three'?1:0);
            await page.locator('[data-do=density]').click();
            await page.waitForSelector('.ob-layout [data-id="'+chosen+'"][aria-pressed=true]',{state:'attached'});
            await page.waitForFunction(expected=>{
              const grid=document.querySelector('.ob-stream');
              return grid?.offsetWidth>0 && getComputedStyle(grid).gridTemplateColumns.split(' ').length===expected;
            },count);
          }
        }
        if(key==='feed'){
          await page.locator('.lf-feed-toolbar [data-do=search]').click();
          await page.waitForSelector('#lf2dialog[open]');
          await page.locator('#lf2dialog [data-lf=close]').click();
          await page.waitForSelector('#lf2dialog',{state:'hidden'});
          if(width>=941){
            await page.locator('.f26-rail [data-do=club]').click();
            await page.waitForSelector('.roy-plans');
          }
        }
        if(key==='club'){
          await page.locator('.roy-compare summary').click();
          assert(await page.locator('.roy-compare table').isVisible());
        }
        if(key==='shop'){
          await page.locator('[data-part=shop] [data-do=cart]').click();
          await page.waitForURL(u=>u.hash==='#cart');
        }
      }
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'news, locked media, navigation, guest login, content routes');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
