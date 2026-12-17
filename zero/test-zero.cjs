'use strict';
const assert=require('node:assert/strict');
const {isWorld,allowShell,entryQuery}=require('./zero.js');
const mobile={mobile:true,desktopPreview:false,hash:'',search:''};
assert.equal(isWorld(mobile),true,'Mobile root is Zero');
assert.equal(isWorld({...mobile,hash:'#world'}),true,'Logo/shareable world route');
for (const hash of ['#home','#feed','#gallery','#manga','#club','#characters','#shop','#profile','#profile-library','#profile-favorites','#search','#cart','#art-1','#studio-art-9','#series-x','#chapter-x','#product-1','#post-2','#hero-MIA','#admin','#access_token=a']) {
 assert.equal(isWorld({...mobile,hash}),false,'Respect deep link: '+hash);
}
assert.equal(isWorld({...mobile,mobile:false}),true,'Desktop root is Zero');
assert.equal(isWorld({...mobile,desktopPreview:true}),true,'PC preview shares Zero');
assert.equal(isWorld({...mobile,search:'?legacy=1'}),false,'Legacy fallback');
assert.equal(allowShell('?legacy=1'),false);
for(const search of ['?code=x','?error=denied','?token_hash=z&type=magiclink','?order=123','?payment=done','?unknown=1'])assert.equal(isWorld({...mobile,search}),false,'Callback not intercepted: '+search);
assert.equal(entryQuery('?utm_source=vk&ref=home'),true);
assert.equal(isWorld({...mobile,search:'?utm_source=vk'}),true);
assert.equal(isWorld({...mobile,hash:'#gallery',search:'?utm_source=vk'}),false);
console.log('PASS: entry, deep links, desktop, PC preview, callbacks, legacy rollback, marketing links.');

for (const kind of ['video','collection']) {
 const query='?'+kind+'=00000000-0000-4000-8000-000000000001';
 assert(entryQuery(query));
 assert(!isWorld({...mobile,hash:'#gallery',search:query}));
 assert(!isWorld({...mobile,search:query}));
 assert(!entryQuery(query+'&code=test'));
 assert(!entryQuery('?'+kind+'=invalid'));
}
