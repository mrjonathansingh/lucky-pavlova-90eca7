'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('../play-integration/recovery-149.js'),A=require('../play-integration/launch-148.js');
const config={verified:true,emailCodesReady:true,url:'https://fixture.supabase.co',publishableKey:'sb_publishable_fixture'};
const user={id:'fixture-verified',email:'fixture@example.test',email_confirmed_at:'2026-12-25'};
const base={connection:config,email:user.email,token:'123456',kind:'recovery',password:'fixture-password-2026',confirm:'fixture-password-2026',launch:A};
function fake(overrides={}){
 const calls=[];
 const auth={resetPasswordForEmail:async email=>{calls.push(['request',email]);return {error:null}},verifyOtp:async payload=>{calls.push(['verify',payload]);return {data:{user,session:{fixture:true}},error:null}},getUser:async()=>{calls.push(['get']);return {data:{user}}},updateUser:async payload=>{calls.push(['update',payload]);return {data:{user}}},signOut:async payload=>{calls.push(['signout',payload]);return {error:null}},...overrides};
 return {calls,create:()=>({auth})};
}
test('real email gate is off until sender and templates are verified',async()=>{
 const c=JSON.parse(fs.readFileSync('cloud/client/connection.json','utf8'));
 assert.equal(c.emailCodesReady,false);assert.equal(R.eligible(c),false);assert.equal(R.eligible({verified:true,emailCodesReady:'true'}),false);
 const f=fake();await assert.rejects(R.complete({...base,connection:c,create:f.create}));await assert.rejects(R.requestRecovery({connection:c,email:base.email,create:f.create}));assert.equal(f.calls.length,0);
});
test('recovery client isolates authentication from main app storage and URL redirects',()=>{
 let seen;
 R.ephemeral({createClient:(...args)=>{seen=args;return {auth:{}}}},config);
 assert.equal(seen[2].auth.persistSession,false);assert.equal(seen[2].auth.autoRefreshToken,false);assert.equal(seen[2].auth.detectSessionInUrl,false);assert.notEqual(seen[2].auth.storageKey,'frame147_beta_auth');
});
test('request returns neutral feedback rather than delivery assurance',async()=>{
 const f=fake();assert.match(await R.requestRecovery({connection:config,create:f.create,email:' Fixture@Example.Test '}),/does not guarantee delivery/);
 assert.deepEqual(f.calls,[['request',user.email],['signout',{scope:'local'}]]);
});
test('valid recovery verifies matching user before password update and clears only ephemeral session',async()=>{
 const f=fake();assert.equal(await R.complete({...base,create:f.create}),true);
 assert.deepEqual(f.calls,[['verify',{email:user.email,token:'123456',type:'recovery'}],['get'],['update',{password:base.password}],['signout',{scope:'local'}]]);
});
test('confirmation uses email OTP and never updates password or persists a session',async()=>{
 const f=fake();assert.equal(await R.complete({...base,kind:'confirm',create:f.create,password:undefined,confirm:undefined}),true);
 assert.deepEqual(f.calls,[['verify',{email:user.email,token:'123456',type:'email'}],['get'],['signout',{scope:'local'}]]);
});
test('bad codes, invalid passwords, ineligible config fail before authentication',async()=>{
 const f=fake();for(const p of [{token:'abc123'},{token:'1234567'},{password:'short'},{confirm:'wrong'},{email:'not-an-email'},{kind:'unknown'}])await assert.rejects(R.complete({...base,...p,create:f.create}));assert.deepEqual(f.calls,[]);
});
test('wrong user, unverified account, missing session and wrong getUser identity cannot update password',async()=>{
 for(const data of [{user:{...user,email:'other@example.test'},session:{}},{user:{...user,email_confirmed_at:null},session:{}},{user,session:null}]){
  const f=fake({verifyOtp:async()=>({data})});await assert.rejects(R.complete({...base,create:f.create}));assert.deepEqual(f.calls,[['signout',{scope:'local'}]]);
 }
 const f=fake({getUser:async()=>({data:{user:{...user,id:'other'}}})});await assert.rejects(R.complete({...base,create:f.create}));assert.equal(f.calls.some(([k])=>k==='update'),false);assert.equal(f.calls.at(-1)[0],'signout');
});
test('server errors are not exposed, and ephemeral signout runs even on failure',async()=>{
 const f=fake({verifyOtp:async()=>({error:{message:'private error detail'}})});await assert.rejects(R.complete({...base,create:f.create}),e=>!e.message.includes('private'));assert.deepEqual(f.calls,[['signout',{scope:'local'}]]);
 const g=fake({updateUser:async()=>({error:{message:'private error'}})});await assert.rejects(R.complete({...base,create:g.create}),e=>!e.message.includes('private'));assert.equal(g.calls.at(-1)[0],'signout');
});
test('preview loads recovery before account mount and preserves poster adapter',()=>{
 const B=require('../tools/build-frame-147.cjs'),html=B.patchHTML('<html><head></head><body>146 · API beta</body></html>',true);
 assert.match(html,/150\.2 · Visual stability beta/);assert.match(html,/frame-recovery-149\.css\?v=150c/);assert.ok(html.indexOf('frame-recovery-149.js')<html.indexOf('frame-account-147.js'));assert.match(html,/frame-posters-1482.js/);
 for(const f of ['recovery-149.js','account-147.js'])new vm.Script(fs.readFileSync('play-integration/'+f,'utf8'));
});
