// Run from the repository root with Node and Playwright installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://miafan.ru';

async function verify(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 855 }, serviceWorkers: 'block' });
  const errors = [], requests = [];
  let interrupt = true;
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const name = url.pathname.slice(1) || 'index.html';
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (/\.(m?js|css)$/.test(name)) errors.push('Missing ' + name);
      return route.abort();
    }
    requests.push(name);
    if (name === 'app/pages/club.js') await new Promise(resolve => setTimeout(resolve, 600));
    if (name === 'app/pages/shop.js' && interrupt) {
      interrupt = false;
      return route.abort();
    }
    return route.fulfill({ path: file, contentType: name.endsWith('js') ? 'application/javascript' : undefined });
  });
  const go = key => page.evaluate(k => { location.hash = k; }, key);
  const wait = selector => page.waitForSelector(selector, {state:'attached', timeout:7000});
  await page.goto(origin + '/#gallery');
  await wait('#app:not([aria-busy]) [data-gallery-manage-mount], #app:not([aria-busy]) .ob-gallery, #app:not([aria-busy]) [data-hero], #app[data-foxie-bg="gallery"]:not([aria-busy]) > *');
  assert.deepEqual(requests.filter(p => p.startsWith('app/pages/')), ['app/pages/gallery.js']);
  assert(!requests.some(p => /living-feed|interface-editor|studio-workspace|manga-bootstrap/.test(p)));
  await Promise.all([page.waitForRequest(/app\/pages\/club\.js/), go('club')]);
  await go('feed');
  await wait('#lf2');
  await page.waitForTimeout(750);
  assert.equal(await page.locator('#lf2').count(), 1);
  await go('shop');
  await wait('#app [role=alert] button');
  await page.evaluate(() => document.querySelector('#app [role=alert] button').click());
  await page.waitForFunction(() => !document.querySelector('#app').hasAttribute('aria-busy'));
  assert.equal(requests.filter(p => p === 'app/pages/shop.js').length, 2);
  await go('gallery');
  await page.waitForFunction(() => document.title.includes('Галерея'));
  await page.goBack();
  await page.waitForURL('**/#shop');
  await page.goForward();
  await page.waitForURL('**/#gallery');
  assert.equal(requests.filter(p => p === 'app/pages/gallery.js').length, 1);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('OK', width);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { for (const width of [390, 1366]) await verify(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
