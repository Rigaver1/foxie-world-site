// Run from the repository root with Node and Playwright installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const origin = 'https://miafan.ru';
const avatar = '12345678-1234-1234-1234-123456789abc.webp';

async function openPage(browser, width, legacy) {
  const page = await browser.newPage({ viewport: { width, height: 855 }, serviceWorkers: 'block' });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const file = path.resolve(root, url.pathname.slice(1) || 'index.html');
    if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.abort();
    return route.fulfill({ path: file, contentType: /\.m?js$/.test(file) ? 'application/javascript' : undefined });
  });
  await page.addInitScript(({ avatar, legacy }) => {
    const names = { MIA: 'Мия', EMI: 'Эми', AKANE: 'Акане', RIN: 'Рин', YUNA: 'Юна', AYAME: 'Аяме', ALICE: 'Элис', SI: 'Сион' };
    localStorage.setItem('foxie.characters.1', JSON.stringify(Object.entries(names).map(([id, name]) =>
      ({ id, name, revision: 1, visible: true, ...(id === 'MIA' ? { avatar } : {}) }))));
    if (legacy && !localStorage.getItem('foxie-master')) {
      const image = 'https://msrbkztfdemgntujpygh.supabase.co/storage/v1/object/public/foxie-character-images/' + avatar;
      localStorage.setItem('foxie-master', JSON.stringify({
        arts: [{ id: 'legacy-art', title: 'Архивный арт', image, access: 'free' }],
        posts: [], products: [], chapters: [], archive: [], cart: [], owned: [], likes: [],
        favorites: ['legacy-art']
      }));
    }
  }, { avatar, legacy });
  await page.goto(origin + '/#gallery');
  return page;
}

async function verify(browser, width, legacy) {
  const page = await openPage(browser, width, legacy);
  try {
    await page.waitForFunction(() => typeof fxStorageMode !== 'undefined' && fxStorageMode !== 'starting');
    const artId = legacy ? 'legacy-art' : 'art0';
    assert.deepEqual(await page.evaluate(artId => {
      const art = S.arts.find(a => a.id === artId);
      return {
        mode: fxStorageMode,
        source: fxLegacySource,
        rosterAvatar: art?.image === FoxRoster.image(FoxRoster.rows[0].avatar),
        blockedImages: ['https://example.com/image.webp', art?.image + '?bad="'].every(url => !safeimg(url)),
        initialFavorite: S.favorites.includes(artId)
      };
    }, artId), {
      mode: 'persistent', source: legacy ? 'localStorage-v42' : 'none',
      rosterAvatar: true, blockedImages: true, initialFavorite: legacy
    });

    assert.equal(await page.evaluate(artId => commitV4(() => {
      if (!S.likes.includes(artId)) S.likes.push(artId);
    }), artId), true);
    await page.reload();
    await page.waitForFunction(() => typeof fxStorageMode !== 'undefined' && fxStorageMode !== 'starting');
    assert.deepEqual(await page.evaluate(artId => ({
      mode: fxStorageMode,
      source: fxLegacySource,
      warning: !document.getElementById('v4Storage').hidden,
      savedLike: S.likes.includes(artId),
      exportedArt: fx43ValidState(JSON.parse(JSON.stringify(S))).arts.find(a => a.id === artId)?.image
    }), artId), {
      mode: 'persistent', source: 'v43', warning: false, savedLike: true,
      exportedArt: 'https://msrbkztfdemgntujpygh.supabase.co/storage/v1/object/public/foxie-character-images/' + avatar
    });
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const width of [390, 1366]) {
      await verify(browser, width, false);
      await verify(browser, width, true);
      console.log('Art storage OK', width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
