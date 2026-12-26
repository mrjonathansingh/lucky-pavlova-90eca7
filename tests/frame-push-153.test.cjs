'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../play-integration/webpush-153.js');
const origin='https://frame-beta-git-develop-frame-151-la-5a014b-mrjonathansingh-1009.vercel.app';
const key='B'+'A'.repeat(86),endpoint='https://web.push.apple.com/Q-test';
const keys={p256dh:key,auth:'A'.repeat(22)};
const attempt='31111111-1530-4000-8000-000000000002';
function fixture(){
 let owner='fixture-a',existing=null;const calls=[],storage=new Map();
 const sub={options:{applicationServerKey:C.decodeKey(key,atob)},toJSON:()=>({endpoint,keys,extra:'ignored'}),unsubscribe:async()=>{existing=null;return true}};
 const reg={active:true,pushManager:{getSubscription:async()=>existing,subscribe:opts=>{calls.push(['subscribe',opts]);existing=sub;return Promise.resolve(sub)}}};
 const env={location:{origin},isSecureContext:true,PushManager:{},Notification:{permission:'default'},navigator:{serviceWorker:{getRegistration:async()=>reg}},atob,crypto:{randomUUID:()=>attempt},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
 const client={auth:{getSession:async()=>({data:{session:{user:{id:owner},access_token:'synthetic-token-'+owner}}})},functions:{invoke:async(name,opts)=>{assert.equal(name,'frame153-push');assert.equal(opts.headers.Authorization,'Bearer synthetic-token-'+owner);calls.push([opts.body.action,opts.body]);return {data:opts.body.action==='key'?{publicKey:key}:{status:opts.body.action==='test'?'queued':opts.body.action==='cancel'?'cancelled':'accepted'}}}}};
 return {env,client,calls,storage,sub,setOwner:v=>owner=v,setExisting:v=>existing=v};
}
test('preparing is explicit and does not upload or subscribe; send calls subscription directly before awaiting',async()=>{
 const f=fixture(),t=C.create(f.env,f.client);assert.equal(f.calls.length,0);await t.prepare();assert.deepEqual(f.calls.map(x=>x[0]),['key']);
 const result=t.send();assert.equal(f.calls[1][0],'subscribe');assert.equal((await result).status,'queued');assert.deepEqual(f.calls[2][1],{action:'test',attempt,subscription:{endpoint,keys}});
 assert(!JSON.stringify([...f.storage]).includes(endpoint));assert(!JSON.stringify([...f.storage]).includes(key));
 assert.equal((await t.status()).status,'accepted');assert.equal((await t.status('cancel')).status,'cancelled');await t.unsubscribe();assert.equal(f.storage.size,0);
});
test('account switch or unrelated subscription never uploads an endpoint',async()=>{
 const f=fixture(),t=C.create(f.env,f.client);await t.prepare();f.setOwner('fixture-b');await assert.rejects(t.send(),/Account changed/);assert(!f.calls.some(x=>x[0]==='test'));
 f.setExisting({options:{applicationServerKey:new Uint8Array(65)}});await assert.rejects(t.prepare(),/unrelated/i);
});
test('only protected web origin can prepare; native and unsupported browsers fail closed',async()=>{
 const f=fixture();assert(C.eligible(f.env));assert(!C.eligible({...f.env,FRAMEAndroidAlerts:{}}));assert(!C.eligible({...f.env,location:{origin:'https://example.invalid'}}));
 f.env.location.origin='https://example.invalid';await assert.rejects(C.create(f.env,f.client).prepare(),/protected/);assert.equal(f.calls.length,0);
});
test('sender validation rejects arbitrary outbound hosts, credentials, and invalid key material',async()=>{
 const P=await import('../cloud/functions/frame153-push/protocol.mjs');assert.equal(P.ALLOWED_ORIGIN,origin);
 assert.deepEqual(P.subscription({endpoint,keys}),{endpoint,keys});
 for(const e of ['http://web.push.apple.com/a','https://localhost/a','https://web.push.apple.com.evil.invalid/a','https://u:p@web.push.apple.com/a','https://web.push.apple.com:444/a','https://fcm.googleapis.com/#fragment','https://127.0.0.1/a'])assert.equal(P.subscription({endpoint:e,keys}),null);
 assert.equal(P.subscription({endpoint,keys:{...keys,auth:'bad'}}),null);
});
test('delayed sender must claim exactly once; provider rejection and cancelled/invalid sessions are not accepted',async()=>{
 const P=await import('../cloud/functions/frame153-push/protocol.mjs');let calls=[];
 const run=async(state,fail=false)=>P.deliver({attempt,control:async(a,id)=>{assert.equal(id,attempt);calls.push(a);return a==='claim'?state:a},sleep:async ms=>{assert.equal(ms,20000);calls.push('wait')},send:async()=>{calls.push('send');if(fail)throw Error('fixture')}});
 assert.equal(await run('not-claimed'),'not-sent');assert.deepEqual(calls,['wait','claim']);calls=[];
 assert.equal(await run('sending'),'accepted');assert.deepEqual(calls,['wait','claim','send','accepted']);calls=[];
 assert.equal(await run('sending',true),'failed');assert.deepEqual(calls,['wait','claim','send','failed']);
});
