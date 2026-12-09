import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPilot} from './pilot.mjs';
function setup(options={}) {
  let time=Date.now(), state;
  const calls=[];
  const run=createPilot({clientId:'1234',groupId:'567',redirect:'https://miafan.ru/vk-donut-pilot/',secret:'a'.repeat(64),allowedUsers:new Set(['A','B']),now:()=>time, links:options.links, fetcher:async(url,{body})=>{
    calls.push(url.split('?')[0]);
    if(url.includes('oauth2/auth'))return Response.json({state,access_token:'DO_NOT_LEAK',user_id:55,...options.token});
    if(url.includes('user_info'))return Response.json({user:{user_id:options.identity??55,email:'DO_NOT_LEAK'}});
    if(url.endsWith('users.get'))return Response.json({response:[{id:options.legacy??55}]});
    assert.equal(body.get('owner_id'),'-567');
    if(url.endsWith('donut.isDon'))return Response.json(options.isDon??{response:1});
    if(options.network)throw new Error('DO_NOT_LEAK');
    return Response.json(options.details??{response:{owner_id:-567,status:'active',next_payment_date:1760000000,amount:123}});
  }});
  const account={user:'A',session:'session-A'};
  return {run,account,calls,advance:()=>{time+=601000;},async start(purpose){
    const url=new URL((await run({action:'start',purpose},account)).authorizeUrl);
    assert.equal(url.origin,'https://id.vk.ru');
    assert.equal(url.searchParams.get('code_challenge').length,43);
    state=url.searchParams.get('state');
    return {action:'finish',state,code:'code',deviceId:'device'};
  }};
}
test('confirmed donor, selected community, and no credentials or write side effects in output',async()=>{
  const t=setup(), input=await t.start(), r=await t.run(input,t.account);
  assert.equal(r.result,'active');assert.equal(r.permissionsChanged,false);
  assert.deepEqual(r.diagnostics.fieldNames,['owner_id','status','next_payment_date','amount']);
  assert.doesNotMatch(JSON.stringify(r),/DO_NOT_LEAK|1760000000/);
});
test('existing donor can be expiring without being treated as expired',async()=>{
  const t=setup({details:{response:{owner_id:-567,status:'expiring'}}});
  assert.equal((await t.run(await t.start(),t.account)).result,'active');
});
test('definite not-subscribed requires both documented negatives',async()=>{
  const t=setup({isDon:{response:0},details:{error:{error_code:104}}});
  assert.equal((await t.run(await t.start(),t.account)).result,'not_subscribed');
});
for(const [title,options] of Object.entries({
  'unsupported token':{isDon:{error:{error_code:5}},details:{error:{error_code:5}}},
  'wrong community':{details:{response:{owner_id:-88,status:'active'}}},
  'different legacy identity':{legacy:56},
  'contradictory status':{isDon:{response:0}},
})) test(title+' remains unconfirmed',async()=>{
  const t=setup(options);assert.equal((await t.run(await t.start(),t.account)).result,'unconfirmed');
});
test('foreign session/account, stale state, and altered state rejected before exchange',async()=>{
  const t=setup(), input=await t.start();
  for(const a of [{user:'A',session:'session-B'},{user:'B',session:'session-A'}]) await assert.rejects(t.run(input,a),/invalid_state/);
  const idx=input.state.lastIndexOf('.')+1;
  await assert.rejects(t.run({...input,state:input.state.slice(0,idx)+(input.state[idx]==='a'?'b':'a')+input.state.slice(idx+1)},t.account),/invalid_state/);
  t.advance();await assert.rejects(t.run(input,t.account),/invalid_state/);
  assert.equal(t.calls.length,0);
});
test('outside allowlist fails before authorization',async()=>{
  const t=setup();await assert.rejects(t.run({action:'start'},{user:'C',session:'session-C'}),/not_allowed/);
});
test('OAuth identity mismatch never queries Donut',async()=>{
  const t=setup({identity:56});
  await assert.rejects(t.run(await t.start(),t.account),/identity_unconfirmed/);assert.equal(t.calls.length,2);
});
test('network failure is not not-subscribed',async()=>{
  const t=setup({network:true});await assert.rejects(t.run(await t.start(),t.account),/getSubscription_unavailable/);
});
function mockLinks(){
 const rows=new Map();
 return {rows, get:async user=>rows.get(user)??null, add:async(user,id)=>{
  if(rows.has(user)||[...rows.values()].includes(id))return false;
  rows.set(user,id);return true;
 },remove:async(user)=>{rows.delete(user);}};
}
test('binding stores verified VK ID for current FOXIE account only; no Donut call',async()=>{
 const links=mockLinks(), t=setup({links});
 assert.deepEqual(await t.run({action:'status'},t.account),{available:true,bound:false,purchaseAvailable:true,permissionsChanged:false});
 const r=await t.run(await t.start('bind'),t.account);
 assert.deepEqual(r,{result:'linked',identityVerified:true,bound:true,purchaseAvailable:true,permissionsChanged:false});
 assert.equal(links.rows.get('A'),'55');assert.equal(t.calls.length,2);
 const status=await t.run({action:'status'},t.account);assert.equal(status.bound,true);assert.doesNotMatch(JSON.stringify(status),/55/);
 assert.equal((await t.run({action:'unlink'},t.account)).bound,false);assert.equal(links.rows.size,0);
});
test('read-only OAuth state cannot become a write on callback',async()=>{
 const links=mockLinks(), t=setup({links});
 assert.equal((await t.run({...await t.start('check'),purpose:'bind'},t.account)).result,'active');
 assert.equal(links.rows.size,0);
});
test('existing different linkage is preserved and cannot be read as this subscriber',async()=>{
 const links=mockLinks();links.rows.set('A','56');
 const t=setup({links});
 for(const purpose of ['bind','check'])await assert.rejects(t.run(await t.start(purpose),t.account),/different_vk_account/);
 assert.equal(links.rows.get('A'),'56');
});
test('VK identity cannot be linked to two FOXIE accounts',async()=>{
 const links=mockLinks();links.rows.set('B','55');
 const t=setup({links});await assert.rejects(t.run(await t.start('bind'),t.account),/vk_link_conflict/);
 assert.deepEqual([...links.rows],[['B','55']]);
});
test('never infer a tier from amount or assign permissions',async()=>{
 for(const [level_id,expect] of [[undefined,null],[4151,'BASIC'],['4152','PREMIUM'],[4127,'VIP'],[55,null]]){
  const t=setup({details:{response:{owner_id:-567,status:'active',level_id,amount:750}}});
  const result=await t.run(await t.start('check'),t.account);
  assert.equal(result.knownTier,expect);assert.equal(result.permissionsChanged,false);
 }
});
test('non-pilot signed-in reader can bind, but cannot start Donut purchase verification',async()=>{
 const links=mockLinks(), t=setup({links}), c={user:'C',session:'session-C'};
 assert.equal((await t.run({action:'status'},c)).purchaseAvailable,false);
 await assert.rejects(t.run({action:'start',purpose:'check'},c),/not_allowed/);
 assert.equal(new URL((await t.run({action:'start',purpose:'bind'},c)).authorizeUrl).origin,'https://id.vk.ru');
});
