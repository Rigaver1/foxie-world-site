const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const origin='https://miafan.ru',root=process.cwd();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const roster=Object.entries({MIA:'Мия',EMI:'Эми',AKANE:'Акане',RIN:'Рин',YUNA:'Юна',AYAME:'Аяме',ALICE:'Элис',SI:'Сион'}).map(([id,name],i)=>({id,name,visible:true,revision:2,subtitle:'Героиня FOXIE',bio:'Биография '+name,avatar:i===0?'00000000-0000-4000-8000-000000000001.webp':undefined}));
const items=[
 {type:'art',artId:id(101),feedId:id(1),title:'Мия — личная публикация',body:'Привет!',author:'MIA',heroIds:[],width:500,height:640,publishedAt:'2026-04-20T12:00:00Z',access:'free'},
 {type:'art',artId:id(102),feedId:id(2),title:'Совместная публикация',author:'EMI',heroIds:['MIA','EMI'],width:500,height:640,publishedAt:'2026-04-19T12:00:00Z',access:'free'},
 {type:'art',artId:id(103),feedId:id(3),title:'Только Акане',author:'AKANE',heroIds:['AKANE'],width:500,height:640,publishedAt:'2026-04-18T12:00:00Z',access:'free'},
 {type:'art',artId:id(104),feedId:id(4),title:'Закрытый арт Мии',author:'MIA',heroIds:['MIA'],width:500,height:640,publishedAt:'2026-04-17T12:00:00Z',access:'club',clubTier:2}
];
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try{for(const width of [390,1366]){
 const p=await browser.newPage({viewport:{width,height:844},serviceWorkers:'block'}),errors=[],requests=[];
 p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const u=new URL(r.request().url()),s=u.pathname,f=path.resolve(root,s.slice(1)||'index.html');
 if(u.origin===origin&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});
 requests.push(s);
 const json=data=>r.fulfill({json:data,headers:{'access-control-allow-origin':origin}});
 if(s.endsWith('/foxie-characters'))return json(roster);
 if(s.endsWith('/studio-art-health'))return json({enabled:true,version:1,news:true});
 if(s.endsWith('/living-feed'))return json({items,nextCursor:null});
 if(s.endsWith('/gallery')||s.endsWith('/foxie-gallery-packs/list')||s.endsWith('/foxie-video-public/list'))return json({items:[],nextCursor:null});
 if(s.endsWith('/preview')||s.endsWith('/teaser')||s.includes('foxie-character-images'))return r.fulfill({path:'assets/heroines/ayame.webp',headers:{'access-control-allow-origin':origin}});
 return r.abort();});
 const $=s=>p.locator(s);
 await p.goto(origin+'/#characters',{waitUntil:'domcontentloaded'});
 await $('.nh-roster .who').first().waitFor();
 await p.waitForFunction(()=>document.querySelectorAll('.nh-roster .who').length===8);
 assert.equal(await $('.charList').evaluate(e=>getComputedStyle(e).display),'grid');
 await $('#foxie-startup').waitFor({state:'hidden'});
 if(process.env.NOIR_SHOTS)await p.screenshot({path:process.env.NOIR_SHOTS+'/Heroines-'+width+'.png'});
 await $('.nh-roster [data-nh-follow="MIA"]').click();
 await $('.nh-roster [data-nh-follow="MIA"][aria-pressed=true]').waitFor();
 await $('.nh-roster [data-nh-tab="1"]').click();
 await p.waitForFunction(()=>document.querySelectorAll('.nh-roster .who').length===1);
 await $('.nh-roster [data-nh-tab="0"]').click();
 await $('.nh-roster a[href="#hero-MIA"]').click();
 await $('.nh-profile .lf-post[data-lf-post="'+id(1)+'"]').waitFor();
 await p.waitForFunction(()=>document.querySelectorAll('.nh-profile .lf-post').length===3);
 assert.equal(await $('.nh-profile .lf-post[data-lf-post="'+id(3)+'"]').count(),0);
 assert.equal(await $('.nh-profile .nh-bio').textContent(),'Биография Мия');
 assert(await $('.nh-profile .coverProfile').evaluate(e=>Math.abs(e.clientWidth/e.clientHeight-3)<.03));
 assert(!requests.some(s=>s.includes(id(104))&&s.endsWith('/preview')));
 if(process.env.NOIR_SHOTS)await p.screenshot({path:process.env.NOIR_SHOTS+'/Hero-'+width+'.png'});
 await $('.nh-profile [data-nh-tab="1"]').click();
 await $('.nh-profile [data-hero-live=arts]').waitFor();
 await $('.nh-profile [data-nh-tab="0"]').click();
 await $('.nh-profile .lf-post[data-lf-post="'+id(2)+'"]').waitFor();
 await $('.nh-profile a.noir-author-link[href="#hero-EMI"]').first().click();
 await $('.nh-profile[data-nh-hero="EMI"] .lf-post[data-lf-post="'+id(2)+'"]').waitFor();
 assert.equal(await $('.nh-profile .lf-post').count(),1);
 await p.evaluate(()=>location.hash='feed');
 await $('.lf-stream [data-lf-post="'+id(1)+'"]').waitFor();
 await $('.lf-stream [data-lf-post="'+id(3)+'"]').waitFor();
 assert.equal(await $('.lf-stream [data-lf-post="'+id(2)+'"]').count(),1);
 assert.equal(await $('#noir-shell [data-a=games]').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS heroines',width);await p.close();
}}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
