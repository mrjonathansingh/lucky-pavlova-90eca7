'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../play-integration/launch-148.js');
const user={id:'fixture-owner',email:'sample@example.invalid',email_confirmed_at:'2026-12-24T00:00:00Z',is_anonymous:false};
const current='Example-old-password',next='Example-new-password';
test('new account and changed passwords require 12 characters, limit to 72 bytes, allow passphrases',()=>{
 assert.equal(L.checkPassword('too short'),false);assert.equal(L.checkPassword('Long passphrase with spaces'),true);
 assert.equal(L.checkPassword('x'.repeat(73)),false);assert.equal(L.checkPassword('🌟'.repeat(19)),false);assert.equal(L.checkPassword('🌟'.repeat(12)),true);
 assert.equal(L.verified({...user,email_confirmed_at:null}),false);assert.equal(L.verified({...user,is_anonymous:true}),false);assert.equal(L.verified(user),true);
});
test('deletion status and requests use only exact authenticated owner, no email/password in RPCs',async()=>{
 const calls=[];const client={auth:{getUser:async()=>({data:{user},error:null})},rpc:async(fn,args)=>{calls.push([fn,args]);return {data:{status:fn==='frame148_deletion_status'?'none':args.p_pending?'pending':'cancelled'}}}};
 assert.equal((await L.deletion(client,user.id)).status,'none');assert.equal((await L.deletion(client,user.id,true)).status,'pending');assert.equal((await L.deletion(client,user.id,false)).status,'cancelled');
 assert.deepEqual(calls,[['frame148_deletion_status',{p_owner:user.id}],['frame148_set_deletion',{p_owner:user.id,p_pending:true}],['frame148_set_deletion',{p_owner:user.id,p_pending:false}]]);
 await assert.rejects(L.deletion(client,'other',true),/unavailable/);assert.equal(calls.length,3);
});
test('status lookup rejects anonymous/unverified sessions and malformed response',async()=>{
 const client={auth:{getUser:async()=>({data:{user:{...user,email_confirmed_at:null}}})},rpc:async()=>assert.fail('unauthorized RPC')};
 await assert.rejects(L.deletion(client,user.id,true),/unavailable/);
 assert.throws(()=>L.validateRequest({status:'deleted'}),/unavailable/);assert.throws(()=>L.validateRequest(null),/unavailable/);
});
test('password change reauthenticates on separate transient client, verifies owner, clears session',async()=>{
 const calls=[];const main={auth:{getUser:async()=>({data:{user}}),signInWithPassword:async()=>assert.fail('must not change main auth session'),updateUser:async()=>assert.fail('must not mutate main auth client')}};
 const isolated={auth:{getUser:async()=>({data:{user}}),signInWithPassword:async x=>{calls.push(['signIn',x.email===user.email&&x.password===current]);return {data:{user}}},updateUser:async x=>{calls.push(['change',x.password===next&&x.current_password===current]);return {data:{user}}},signOut:async x=>{calls.push(['signOut',x.scope]);return {error:null}}}};
 assert.equal(await L.changePassword(main,user.id,current,next,()=>isolated),true);assert.deepEqual(calls,[['signIn',true],['change',true],['signOut','local']]);
});
test('invalid password or reauthenticated wrong owner never updates credentials',async()=>{
 let signouts=0;
 const main={auth:{getUser:async()=>({data:{user}})}};
 const isolated={auth:{signInWithPassword:async()=>({data:{user:{...user,id:'wrong'}}}),updateUser:async()=>assert.fail('incorrect account password update'),signOut:async()=>{signouts++}}};
 await assert.rejects(L.changePassword(main,user.id,current,'short',()=>assert.fail('should not instantiate')),/unavailable/);
 await assert.rejects(L.changePassword(main,user.id,current,next,()=>isolated),/unavailable/);assert.equal(signouts,1);
});
test('launch controls parse, are private, and never implement automatic deletion',()=>{
 for(const p of ['play-integration/account-147.js','play-integration/launch-148.js'])new vm.Script(fs.readFileSync(p,'utf8'));
 const sql=fs.readFileSync('cloud/frame148-account-controls.sql','utf8');
 assert.match(sql,/enable row level security/);assert.match(sql,/caller is distinct from p_owner/);assert.match(sql,/email_confirmed_at is not null/);assert.match(sql,/pg_advisory_xact_lock/);assert.match(sql,/before insert or update on public.frame147_state/);
 assert.doesNotMatch(sql,/\bdelete\s+from\s+auth\.users\b/i);
 const a=fs.readFileSync('play-integration/account-147.js','utf8');assert.match(a,/Request account deletion/);assert.match(a,/No data has been deleted yet/);assert.match(a,/persistSession:false/);
 const b=require('../tools/build-frame-147.cjs').patchHTML('<html><head></head><body>146 · API beta</body></html>',true);assert.match(b,/148\.1 · Welcome & sign-in beta/);assert.ok(b.indexOf('frame-launch-148.js')<b.indexOf('frame-account-147.js'));
});
