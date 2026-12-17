/* Optional pre-release browser acceptance test. Start a local server first.
 * Example: FOXIE_TEST_URL=http://127.0.0.1:8000/ node zero/test-browser.cjs
 * Requires Playwright/Chromium. Never set the production URL; external requests are blocked.
 */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = new URL(process.env.FOXIE_TEST_URL || 'http://127.0.0.1:8000/');
assert(['127.0.0.1','localhost'].includes(base.hostname),'Use localhost for this test');
(async()=> {
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin||r.request().url().startsWith('data:')?r.continue():r.abort());
  const page=await context.newPage();
  async function open(path=''){
   await page.goto('about:blank');
   await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.FoxieZeroWorld&&document.querySelector('#foxie-startup')?.hidden,{timeout:15000});
  }
  async function checkWorld(expect){await page.waitForFunction(e=>Boolean(document.documentElement.hasAttribute('data-fox-zero-world'))===e,expect);}
  async function oneShell(){assert.equal(await page.locator('body>header').count(),1);assert.equal(await page.locator('.fm2-dock').count(),1);assert.equal(await page.locator('#fm2-menu').count(),1);}
  await open();await checkWorld(true);await oneShell();
  assert.equal(await page.locator('body>header .foxie-brand-link').getAttribute('href'),'#world');
  for(const path of ['#home','#feed','#gallery','#manga']){
   await page.locator(`.fm2-dock a[href="${path}"]`).click();await page.waitForURL(u=>u.hash===path);await checkWorld(false);await oneShell();
   assert(await page.locator('.fox-zero-video').evaluate(v=>v.paused));
   await page.locator('body>header .foxie-brand-link').click();await page.waitForURL(u=>u.hash==='#world');await checkWorld(true);
  }
  for(const key of ['club','characters','shop','profile','profile-library','profile-favorites','home']){
   await page.locator('.fm2-dock button').click();await page.locator(`#fm2-menu [data-fm2-dest="${key}"]`).click();await page.waitForURL(u=>u.hash==='#'+key);await checkWorld(false);await oneShell();
   await page.locator('body>header .foxie-brand-link').click();await checkWorld(true);
  }
  await page.locator('.fm2-dock a[href="#gallery"]').click();await checkWorld(false);await page.goBack();await checkWorld(true);
  await open('#gallery');await checkWorld(false);assert.equal(await page.locator('.fox-zero-video').count(),0);
  await open('?legacy=1');await checkWorld(false);assert.equal(await page.locator('body>header .foxie-brand-link').getAttribute('href'),'#home');
  const desktop=await browser.newPage({viewport:{width:1366,height:900}});await desktop.route('**/*',r=>new URL(r.request().url()).origin===base.origin||r.request().url().startsWith('data:')?r.continue():r.abort());
  await desktop.goto(base.href,{waitUntil:'domcontentloaded'});await desktop.waitForFunction(()=>window.FoxieZeroWorld);
  await desktop.waitForSelector('#foxie-zero-world .worldLinks');
  const stage = desktop.locator('#foxie-zero-world');
  await stage.locator('a[href="#home"]').click();
  await desktop.waitForSelector('.worldNews');
  assert.equal(await desktop.locator('.worldNews h2').first().textContent(),'Новости');
  for(const key of ['feed','gallery','manga','characters','shop','club']){
   await desktop.locator('#navlinks a[href="#'+key+'"]').click();
   await desktop.waitForURL(u=>u.hash==='#'+key);
   await desktop.waitForFunction(()=>document.querySelector('#app')?.offsetHeight>0);
   assert.equal(await stage.isVisible(),false);
  }
  await desktop.locator('body>header .foxie-brand-link').click();
  await stage.waitFor({state:'visible'});
  await stage.locator('a[href="#club"]').click();
  await desktop.waitForURL(u=>u.hash==='#club');
  await desktop.goBack();await stage.waitFor({state:'visible'});
  await open('#news');await page.waitForSelector('.worldNews');
  await open('#profile');await page.waitForSelector('.foxie-profile-gate');
  for(const width of [320,390,768,940,941,1024,1440]){
   await desktop.setViewportSize({width,height:800});
   await desktop.waitForTimeout(300);
   assert(await desktop.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
   assert(await stage.locator('a[href="#home"]').isVisible());
  }
  console.log('PASS: browser mobile navigation, single shell, history, deep links, legacy, desktop.');
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
