import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPilot} from './pilot.mjs';
function setup(options={}) {
  let time=Date.now(), state;
  const calls=[];
  const run=createPilot({clientId:'1234',groupId:'567',redirect:'https://miafan.ru/vk-donut-pilot/',secret:'a'.repeat(64),allowedUsers:new Set(['A','B']),now:()=>time, fetcher:async(url,{body})=>{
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
  return {run,account,calls,advance:()=>{time+=601000;},async start(){
    const url=new URL((await run({action:'start'},account)).authorizeUrl);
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
