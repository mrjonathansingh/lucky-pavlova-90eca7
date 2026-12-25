'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const G=require('../play-integration/google-150.js');
const web='https://frame.example.test/',location={href:web},native=G.NATIVE;
const config={verified:true,googleAuthReady:true,url:'https://fixture.supabase.co',googleWebRedirects:[web],googleNativeRedirect:native};
const now=1000000,code='valid-fixture-code',user={id:'verified-fixture',email_confirmed_at:'2026-12-25',app_metadata:{providers:['google']}};
function memory(){const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}
function authURL(target){const u=new URL(config.url+'/auth/v1/authorize');u.searchParams.set('provider','google');u.searchParams.set('redirect_to',target);u.searchParams.set('code_challenge','a'.repeat(43));u.searchParams.set('code_challenge_method','s256');return u.href;}
function fixture(target=web){const calls=[],storage=memory();const client={auth:{signInWithOAuth:async p=>{calls.push(['start',p]);return{data:{url:authURL(target)}}},exchangeCodeForSession:async c=>{calls.push(['exchange',c]);return{data:{session:{fixture:true},user}}},signOut:async p=>{calls.push(['signout',p]);return{}}}};return{client,calls,storage,open:async url=>{calls.push(['open',url])}};}
test('Google enables only the owner-configured tester callback; legacy email signup not promoted',()=>{
 const c=JSON.parse(fs.readFileSync('cloud/client/connection.json','utf8'));assert.equal(c.googleAuthReady,true);assert.equal(c.allowSignup,false);assert.deepEqual(c.googleWebRedirects,['https://frame-beta-git-develop-frame-150-go-16602b-mrjonathansingh-1009.vercel.app/']);assert.equal(G.redirectFor(c,location,false),null);assert.equal(G.redirectFor(c,{href:'https://frame-beta-git-develop-frame-150-go-16602b-mrjonathansingh-1009.vercel.app/'},false),'https://frame-beta-git-develop-frame-150-go-16602b-mrjonathansingh-1009.vercel.app/');assert.equal(G.redirectFor(c,location,true),native);assert.equal(G.redirectFor({...c,googleAuthReady:false},location,true),null);
});
test('exact allowlisted web route and beta-native redirect only',()=>{
 assert.equal(G.redirectFor(config,location,false),web);assert.equal(G.redirectFor(config,{href:web+'?v=150'},false),web);assert.equal(G.redirectFor(config,{href:'https://evil.example.test/'},false),null);
 assert.equal(G.redirectFor(config,location,true),native);assert.equal(G.redirectFor({...config,googleNativeRedirect:'myapp://auth/callback'},location,true),null);
});
test('authorization URL fails closed on unrelated origin, provider, callback or missing PKCE',()=>{
 const ok=authURL(web);assert.ok(G.authorizationURL(ok,config,web));
 for(const raw of [ok.replace('fixture.supabase.co','evil.example.test'),ok.replace('provider=google','provider=facebook'),ok.replace('s256','plain'),ok+'&provider=google',authURL(native),config.url+'/auth/v1/authorize?provider=google'])assert.equal(G.authorizationURL(raw,config,web),null);
});
test('web OAuth starts through Supabase with exact callback and no provider API scopes',async()=>{
 const f=fixture();await G.start({client:f.client,connection:config,location,native:false,storage:f.storage,open:f.open,now});
 assert.deepEqual(f.calls[0],['start',{provider:'google',options:{redirectTo:web,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}}]);assert.equal(f.calls[1][0],'open');assert.ok(G.pending(f.storage,web,now));
 assert.equal(await G.complete({client:f.client,connection:config,location,native:false,storage:f.storage,code,now:now+100}),true);assert.deepEqual(f.calls.at(-1),['exchange',code]);assert.equal(G.pending(f.storage,web,now+100),false);
});
test('native starts only exact scheme with PKCE then returns via the same client',async()=>{
 const f=fixture(native);await G.start({client:f.client,connection:config,location,native:true,storage:f.storage,open:f.open,now});assert.equal(f.calls[0][1].options.redirectTo,native);await G.complete({client:f.client,connection:config,location,native:true,storage:f.storage,code,now:now+1});assert.equal(f.calls.at(-1)[0],'exchange');
});
test('callback rejects missing, expired, mismatched or replayed pending flow; no exchange',async()=>{
 for(const type of ['missing','expired','mismatch','bad-code','cancelled']){
  const f=fixture();if(type!=='missing')f.storage.setItem(G.KEY,JSON.stringify({at:type==='expired'?now-G.TTL-1:now,target:type==='mismatch'?native:web}));if(type==='cancelled')G.cancel(f.storage);
  await assert.rejects(G.complete({client:f.client,connection:config,location,native:false,storage:f.storage,code:type==='bad-code'?'#bad':code,now}));assert.equal(f.calls.length,0);
 }
 const f=fixture();f.storage.setItem(G.KEY,JSON.stringify({at:now,target:web}));await G.complete({client:f.client,connection:config,location,native:false,storage:f.storage,code,now});await assert.rejects(G.complete({client:f.client,connection:config,location,native:false,storage:f.storage,code,now}));assert.equal(f.calls.length,1);
});
test('wrong provider sessions fail closed and clear only local session',async()=>{
 const f=fixture();f.storage.setItem(G.KEY,JSON.stringify({target:web,at:now}));f.client.auth.exchangeCodeForSession=async()=>({data:{session:{fixture:true},user:{...user,app_metadata:{provider:'email'}}}});await assert.rejects(G.complete({client:f.client,connection:config,location,native:false,storage:f.storage,code,now}));assert.deepEqual(f.calls,[['signout',{scope:'local'}]]);
});
test('callback strips code and error details; rejects duplicate code',()=>{
 const changes=[],history={state:null,replaceState:(...p)=>changes.push(p)};
 assert.deepEqual(G.webCallback({href:web+'?code='+code+'&v=150'},history),{code});assert.equal(changes[0][2],'/?v=150');
 assert.deepEqual(G.webCallback({href:web+'?code=one&code=two&error_description=private'},history),{code:null});assert.equal(changes[1][2],'/');
 assert.equal(G.webCallback(location,history),null);
});
test('user cancellation preserves local list; native callback isolated to beta and never opens Google in WebView',()=>{
 const a=fs.readFileSync('play-integration/account-147.js','utf8'),i=fs.readFileSync('play-integration/cloud-init-147.js','utf8'),java=fs.readFileSync('android/app/src/main/java/app/frame/anime/MainActivity.java','utf8'),manifest=fs.readFileSync('android/app/src/googlePreview/AndroidManifest.xml','utf8'),gradle=fs.readFileSync('android/app/build.gradle','utf8');
 for(const s of [a,i,fs.readFileSync('play-integration/google-150.js','utf8')])new vm.Script(s);
 assert.match(a,/onGuest:\(\)=>\{storage.removeItem\(ENABLED\);G\?\.cancel/);
 assert.match(a,/await G\.start/);assert.match(a,/Continue with Google/);assert.match(a,/Existing email account/);
 assert.match(i,/detectSessionInUrl:!window.FrameGoogle150\?\.eligible\(c\)/);assert.match(i,/flowType:'pkce'/);
 assert.match(manifest,/android:scheme="app.frame.anime.api150beta"/);assert.match(gradle,/sourceSets.debug.manifest.srcFile 'src\/googlePreview\/AndroidManifest.xml'/);
 assert.match(java,/startActivity\(new Intent\(Intent.ACTION_VIEW, request.getUrl\(\)\)\)/);assert.match(java,/JSONObject.quote\(code\)/);assert.match(java,/GOOGLE_BETA_PACKAGE.equals\(getPackageName\(\)\)/);
});
