'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../play-integration/launch-148.js'),N=require('../play-integration/notification-146.js'),P=require('../play-integration/push-receiver-152.js');
const receipt='99abdbf0-1d90-4fed-9f1c-05f0912e3a44';
test('pending receipt is optional for older deployments and never returned for cancelled requests',()=>{
 assert.equal(L.validateRequest({status:'pending',receipt}).receipt,receipt);
 assert.equal(L.validateRequest({status:'pending'}).receipt,null);
 assert.equal(L.validateRequest({status:'cancelled',receipt}).receipt,null);
 assert.equal(L.receiptCode('not a receipt'),null);
});
test('guest receipt lookup only transmits an explicit valid code; malformed server results fail closed',async()=>{
 const calls=[];const client={rpc:async(...args)=>{calls.push(args);return {data:true}}};
 await assert.rejects(L.receiptComplete(client,'invalid'));assert.equal(calls.length,0);
 assert.equal(await L.receiptComplete(client,receipt),true);
 assert.deepEqual(calls,[['frame152_receipt_complete',{p_receipt:receipt}]]);
 await assert.rejects(L.receiptComplete({rpc:async()=>({data:{completed:true}})},receipt));
});
test('notification diagnostic is read-only and distinguishes permission and worker states',async()=>{
 let calls=0;const env={isSecureContext:true,Notification:{permission:'default',requestPermission:()=>{throw Error('must never prompt')}},navigator:{serviceWorker:{getRegistration:async()=>{calls++;return {active:{}}}},standalone:true},PushManager:function(){}};
 assert.equal((await N.setupStatus(env)).state,'permission-required');assert.equal(calls,0);
 env.Notification.permission='denied';assert.equal((await N.setupStatus(env)).state,'denied');assert.equal(calls,0);
 env.Notification.permission='granted';assert.equal((await N.setupStatus(env)).state,'foreground-ready');assert.equal(calls,1);assert.equal(N.capabilities(env).remotePush,false);
 env.navigator.serviceWorker.getRegistration=async()=>({});assert.equal((await N.setupStatus(env)).state,'worker-starting');
 assert.equal((await N.setupStatus({})).state,'unavailable');
});
test('background receiver accepts narrow test and episode payloads but never uses untrusted URLs or assets',async()=>{
 const handlers={},messages=[];P.mount({addEventListener:(name,fn)=>handlers[name]=fn,registration:{showNotification:async(...args)=>messages.push(args)}});
 let waiting;const push=x=>handlers.push({data:{json:()=>x},waitUntil:p=>{waiting=p}});
 push({version:1,type:'test',url:'https://example.invalid'});await waiting;
 assert.deepEqual(messages[0],['FRAME background test',{body:'Your device received a FRAME push test.',tag:'frame152-push-test',icon:'./icon-192.png'}]);
 assert.equal(P.normalize({version:1,type:'episode',title:'Sample',key:'invalid url',episode:2}),null);
 push({version:1,type:'episode',title:'Sample',key:'test-2',episode:2,url:'https://example.invalid'});await waiting;
 assert.equal(messages[1][1].tag,'frame152-push:test-2');assert.equal('url' in messages[1][1],false);
 push({version:1,type:'unknown'});assert.equal(messages.length,2);
});
