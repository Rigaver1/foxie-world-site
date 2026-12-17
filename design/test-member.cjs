'use strict';
// Isolated browser. Requests never leave the test process. All accounts,
// membership states and cart items below are disposable test fixtures.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'..');
const origin = 'https://miafan.ru';
const id = '00000000-0000-4000-8000-000000000033';
const sample = {id,kind:'art',title:'Тестовый набор',description:'Две иллюстрации',revision:4,
  currency:'RUB',priceMinor:32500,items:[{kind:'art',title:'Весна'},{kind:'art',title:'Зима'}]};
const empty={items:[],nextCursor:null};
function fixture() {
  const product={...sample};
  const account={name:'Тестовый читатель',avatar:null,version:1};
  const item={...product,cartRevision:null,status:'current',favorite:false};
  const test={tier:0,logouts:0,unexpected:[],item,account,conflict:false};
  test.route=async route=>{
    const req=route.request(), url=new URL(req.url()), p=url.pathname;
    if(url.origin===origin && req.method()==='GET'){
      const file=path.resolve(root,'.'+(p==='/'?'/index.html':p));
      if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
    }
    const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'authorization,content-type,apikey',
      'access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};
    const reply=(json,status=200)=>route.fulfill({status,headers,json});
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(p==='/auth/v1/token')return reply({access_token:'offline-test-only',refresh_token:'offline-refresh-only',expires_in:3600});
    if(p==='/auth/v1/logout'){test.logouts++;return reply({});}
    if(p==='/rest/v1/foxie_studio_admins')return reply([]);
    if(p.endsWith('/foxie_profile_card'))return reply(account);
    if(p.endsWith('/foxie_profile_card_save')){
      const update=req.postDataJSON();
      if(update.p_version!==account.version)return reply({},409);
      account.name=update.p_name;account.version++;return reply(account);
    }
    if(p.endsWith('/foxie_reader_hero_preferences'))return reply({follow:[],favorite:[]});
    if(p.endsWith('/studio-art-health'))return reply({enabled:true,version:1,shopSets:true,news:true});
    if(p.endsWith('/club/membership'))return test.tier===null?reply({},503):reply({tier:test.tier});
    if(p.endsWith('/foxie-vk-donut-pilot')&&req.postDataJSON().action==='status')return reply({available:true,bound:true,eligible:true});
    if(p.endsWith('/shop/sets'))return reply({items:[product],nextCursor:null});
    if(p.endsWith('/shop/sets/'+id))return reply({item:product});
    if(p.endsWith('/shop/account/'+id)){
      if(req.method()==='PATCH'){
        const data=req.postDataJSON();
        if(data.field==='cart'){
          if(data.selected&&test.conflict){
            product.revision=5;product.priceMinor=34900;
            item.revision=product.revision;item.priceMinor=product.priceMinor;
          }
          if(data.selected&&data.expectedRevision!==product.revision)return reply({code:'SET_CHANGED'},409);
          item.cartRevision=data.selected?product.revision:null;
        }else item.favorite=data.selected;
      }
      return reply({item});
    }
    if(p.endsWith('/shop/account'))return reply({items:item.cartRevision?[item]:[],nextCursor:null});
    if(p.endsWith('/shop/account/favorites'))return reply({items:item.favorite?[item]:[],nextCursor:null});
    if(/\/(gallery|living-feed|list|top-arts)$/.test(p))return reply(empty);
    if(req.isNavigationRequest()||p.endsWith('/foxie-vk-donut-pilot'))test.unexpected.push(p);
    return route.abort();
  };
  return test;
}
async function login(page){
  const form=page.locator('#foxie-account-login');
  await form.locator('[name=email]').fill('reader@example.invalid');
  await form.locator('[name=password]').fill('offline-test-input');
  await form.locator('button[type=submit]').click();
  await page.waitForFunction(()=>window.foxieAccount.isSignedIn()&&!document.querySelector('#foxie-account-dlg').open);
}
async function run(browser,width){
  const test=fixture();
  const page=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',test.route);
  const go=k=>page.evaluate(key=>{location.hash=key;},k);
  const button=s=>page.locator(s+':visible').first();
  const wait=s=>page.waitForSelector(s);
  const pathIs=k=>assert.equal(new URL(page.url()).hash,'#'+k);
  try{
    await page.goto(origin+'/#profile',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#foxie-startup',{state:'hidden',timeout:16000});
    await button('.foxie-profile-gate button').click();
    await login(page);
    await wait('.pw-profile[data-commercial-session=member]');
    pathIs('profile');
    await page.getByText(test.account.name,{exact:true}).first().waitFor();
    assert.equal(await page.locator('#app [data-foxie-account-entry=studio]:visible').count(),0);
    await button(width>940?'.pw-settings-button':'.fx5-profile-head a').click();
    const settings=page.locator('[data-profile-inline-settings]');
    await settings.locator('[autocomplete=nickname]').fill('Лисёнок');
    await settings.locator('[type=submit]').click();
    await settings.getByText('Профиль сохранён.').waitFor();
    assert.equal(test.account.name,'Лисёнок');
    await go('profile-library');
    await wait('.fox-profile-library-live h3');
    await go('product-'+id);
    const cart=button('[data-fox-native=cart]');
    await cart.waitFor();
    await page.waitForFunction(()=>document.querySelector('[data-fox-shop-account] [aria-pressed=false]'));
    await button('[data-fox-native=wish]').click();
    await wait('[data-fox-native=wish][aria-pressed=true]');
    assert(test.item.favorite);
    test.conflict=true;
    await cart.click();
    await page.getByText('Состав или цена изменились. Проверь набор и добавь его заново.').waitFor();
    assert.equal(test.item.cartRevision,null);
    assert.match(await page.locator('.boutique-product').innerText(),/349/);
    test.conflict=false;
    await wait('[data-fox-native=cart][aria-pressed=false]');
    await cart.click();
    await wait('[data-fox-native=cart][aria-pressed=true]');
    assert.equal(test.item.cartRevision,5);
    await wait('[data-part=top] [data-do=cart] sup');
    assert.equal(await page.locator('.fox-store-count').textContent(),'1');
    await button('[data-fox-cart-link]').click();
    await wait('.fx5-cart-total');
    assert.match(await page.locator('.fx5-cart-total').innerText(),/349/);
    test.item.status='changed';
    await go('profile-favorites');
    await wait('.pw-profile[data-pw-pane=favorites]');
    await go('cart');
    await page.getByText(/Состав или цена изменились. Открой набор/).waitFor();
    assert.equal(await page.locator('.fx5-cart-total').count(),0);
    await button('[data-fox-native=remove-cart]').click();
    await page.getByText('Корзина пуста.',{exact:true}).waitFor();
    assert.equal(test.item.cartRevision,null);
    assert(await page.locator('[data-part=top] [data-do=cart] sup').isHidden());
    test.tier=null;
    await go('club');
    await button('[data-roy=pick][data-key=BASIC]').click();
    await wait('[data-vk-detail=retry]');
    assert.equal(await page.locator('[data-vk-detail=purchase]:visible').count(),0);
    test.tier=0;
    await button('[data-vk-detail=retry]').click();
    await wait('[data-vk-detail=verify]');
    await wait('[data-vk-detail=purchase]');
    await page.keyboard.press('Escape');
    await go('profile-settings');
    await button('[data-foxie-account-entry=logout]').click();
    await page.waitForFunction(()=>!window.foxieAccount.isSignedIn());
    await go('cart');
    await button('[data-fox-native=account-login]').click();
    await login(page);
    await page.getByText('Корзина пуста.',{exact:true}).waitFor();
    pathIs('cart');
    assert.equal(test.logouts,1);
    await go('profile-settings');
    await button('[data-foxie-account-entry=logout]').click();
    await page.waitForFunction(()=>!window.foxieAccount.isSignedIn());
    test.tier=2;
    await go('club');
    await button('[data-roy=pick][data-key=PREMIUM]').click();
    await button('[data-vk-detail=login]').click();
    await login(page);
    pathIs('club');
    await wait('[data-vk-access-state=owned]');
    assert.match(await button('[data-vk-access-state=owned]').innerText(),/PREMIUM/);
    assert.equal(await page.locator('[data-vk-detail=purchase]:visible').count(),0);
    assert.equal(test.logouts,2);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(test.unexpected,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'profile, library, store, club, logout and return to cart');
  }catch(e){
    console.error(width,new URL(page.url()).hash,errors,await page.locator('body').innerText({timeout:1500}).then(s=>s.slice(0,600)).catch(()=>''));throw e;
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{for(const width of [390,1366])await run(browser,width);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
