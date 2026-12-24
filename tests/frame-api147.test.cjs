'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../play-integration/sync-147.js'),A=require('../play-integration/account-147.js'),B=require('../tools/build-frame-147.cjs');
const data=(n=2)=>({...S.empty(),library:[{id:'1',title:'Fixture anime',watched:n,status:'Watching'}]});
const owner='test-owner';
test('two independent devices, offline edit merge, conflicts and recoverable versions',async()=>assert.equal((await S.rehearse()).length,7));
test('merge protects progress decreases, independent metadata and deletions',()=>{
 const b=data(2),l=data(1),r=data(4);r.metadata['1']={favorite:true};l.hunter.seriesRatings['1']=9;
 const m=S.merge(b,l,r);assert.equal(m.requiresDecision,true);assert.deepEqual(m.conflicts,[['library','1','watched']]);
 const x=S.merge(b,l,r,'local').snapshot;assert.equal(x.library[0].watched,1);assert.equal(x.metadata['1'].favorite,true);assert.equal(x.hunter.seriesRatings['1'],9);
 const removed=S.empty();assert.equal(S.merge(b,removed,b).snapshot.library.length,0);
 assert.equal(S.merge(b,removed,r).requiresDecision,true);
 assert.equal(S.merge(b,removed,r,'cloud').snapshot.library[0].watched,4);
});
test('first sync merges distinct titles and preserves stable cloud ordering',()=>{
 const a=data(),b={...S.empty(),library:[{id:'2',title:'Other',watched:8}]};
 const v=S.merge(null,a,b).snapshot;assert.deepEqual(v.library.map(x=>x.id),['2','1']);
 assert.deepEqual(S.merge(v,{...v,library:v.library.slice().reverse()},v).snapshot.library.map(x=>x.id),['2','1']);
});
test('invalid JSON, excessive size, reserved keys and duplicate IDs fail closed',()=>{
 assert.throws(()=>S.validate({...data(),library:[...data().library,...data().library]}),/duplicate/);
 assert.throws(()=>S.validate({...data(),token:'secret'}),/Unsupported/);
 assert.throws(()=>S.validate({...data(),metadata:JSON.parse('{"__proto__":{"favorite":true}}')}),/Unsafe/);
 assert.throws(()=>S.validate({...data(),library:[{id:'1',title:'x'.repeat(1_000_001)}]}),/limit/);
 assert.throws(()=>S.validate({...data(),library:[{id:'1',title:'x',watched:-1}]}),/progress/);
});
test('stale cloud proposal cannot overwrite another device',async()=>{
 const server=S.fixtureServer(),a=S.fixtureDevice(data(3)),b=S.fixtureDevice(data(7));
 const p=await a.prepare(server,owner),q=await b.prepare(server,owner);
 assert.equal((await a.finish(server,p)).status,'synced');
 assert.equal((await b.finish(server,q)).status,'stale');assert.equal(b.read().library[0].watched,7);
});
test('local edit or paused session during network wait never overwrites current library',async()=>{
 const server=S.fixtureServer(),a=S.fixtureDevice(data(3)),p=await a.prepare(server,owner);
 a.write(data(4));assert.equal((await a.finish(server,p)).status,'local-changed');assert.equal(await server.read(owner),null);
 let current=data(3);const q=await S.plan({remote:server,owner,local:current,base:null});
 const wrapped={read:(id)=>server.read(id),commit:async(...args)=>{const result=await server.commit(...args);current=data(9);return result}};
 const r=await S.commit({remote:wrapped,proposal:q,readLocal:()=>current,applyLocal:()=>assert.fail('overwrote current'),saveBase:()=>assert.fail('advanced baseline'),active:()=>true});
 assert.equal(r.status,'local-changed');assert.equal(current.library[0].watched,9);
});
test('account mismatch and cloud rollback fail before commit',async()=>{
 const remote=S.fixtureServer();
 await assert.rejects(S.plan({remote,owner,local:data(),base:{owner:'other',revision:0,snapshot:S.empty()}}),/Account/);
 await assert.rejects(S.plan({remote,owner,local:data(),base:{owner,revision:3,snapshot:S.empty()}}),/revision/);
});
test('SDK adapter verifies ownership and supplies exact expected owner and revision to RPC',async()=>{
 const calls=[];const client={auth:{getUser:async()=>({data:{user:{id:owner}},error:null})},rpc:async(fn,args)=>{calls.push([fn,args]);return {data:null,error:null}}};
 const a=S.supabaseAdapter(client);await a.read(owner);await a.commit(owner,3,data());
 assert.equal(calls[0][0],'frame147_read');assert.deepEqual(calls[0][1],{p_owner:owner});
 assert.equal(calls[1][1].p_expected,3);assert.equal(calls[1][1].p_owner,owner);
 await assert.rejects(a.read('wrong-owner'),/Sign in/);assert.equal(calls.length,2);
});
const store=(initial={})=>{const m=new Map(Object.entries(initial));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
test('tracker snapshot includes only allowlisted user data, excludes keys and activity',()=>{
 const s=store({[S.KEYS.library]:JSON.stringify(data().library),[S.KEYS.hunter]:JSON.stringify({...S.empty().hunter,version:1,activity:{a:2}}),frame_tmdb_key:'SECRET',frame_theme_v1:'violet'});
 const snap=S.readTracker(s);assert.equal(snap.library[0].watched,2);assert.equal(JSON.stringify(snap).includes('SECRET'),false);assert.equal('activity' in snap.hunter,false);
});
test('apply preserves settings and activity; interrupted journal is recoverable',()=>{
 const s=store({[S.KEYS.library]:JSON.stringify(data().library),[S.KEYS.hunter]:JSON.stringify({...S.empty().hunter,activity:{day:9}}),frame_tmdb_key:'SECRET'});
 A.writeTracker(s,S,data(7));assert.equal(S.readTracker(s).library[0].watched,7);assert.equal(s.getItem('frame_tmdb_key'),'SECRET');assert.equal(JSON.parse(s.getItem(S.KEYS.hunter)).activity.day,9);
 assert.equal(JSON.parse(s.getItem(A.PROGRESS))['1'],7);assert.equal(s.getItem(A.JOURNAL),null);
 const before=Object.fromEntries([...Object.values(S.KEYS),A.PROGRESS].map(k=>[k,s.getItem(k)]));
 s.setItem(A.JOURNAL,JSON.stringify(before));s.setItem(S.KEYS.library,JSON.stringify(data(9).library));
 assert.equal(A.recover(s,S),true);assert.equal(S.readTracker(s).library[0].watched,7);
});
test('quota failure rolls tracker keys back instead of clearing progress',()=>{
 const s=store({[S.KEYS.library]:JSON.stringify(data().library)});let failOnce=true,original=s.setItem;
 s.setItem=(k,v)=>{if(k===S.KEYS.metadata&&failOnce){failOnce=false;throw Error('quota')}original(k,v)};
 assert.throws(()=>A.writeTracker(s,S,data(7)),/quota/);
 assert.equal(S.readTracker(s).library[0].watched,2);assert.equal(s.getItem(A.JOURNAL),null);
});
test('isolated beta scripts parse and generated preview does not alter original art or tracker scripts',()=>{
 for(const name of ['sync-147.js','account-147.js','cloud-panel-147.js','cloud-init-147.js'])new vm.Script(fs.readFileSync('play-integration/'+name,'utf8'));
 const html='<html><head></head><body>146 · API beta<script src="./assets/frame-core.js?v=146"></script></body></html>';
 const patched=B.patchHTML(html,true);assert.match(patched,/148\.2 · Poster & account beta/);assert.ok(patched.indexOf('frame-cloud-init-147')<patched.indexOf('frame-core.js'));assert.match(patched,/frame-core\.js\?v=148c/);
 assert.doesNotMatch(B.patchHTML(html,false),/frame-supabase-147/);
 const gradle=fs.readFileSync('android/app/build.gradle','utf8');assert.match(gradle,/frameApi147Preview[\s\S]*app\.frame\.anime\.api147beta/);
 const sql=fs.readFileSync('cloud/frame147-sync.sql','utf8');assert.match(sql,/enable row level security/);assert.match(sql,/caller is distinct from p_owner/);assert.match(sql,/revision=p_expected/);assert.match(sql,/security definer set search_path = ''/);assert.match(sql,/frame147_private\.commit_snapshot/);
 const c=JSON.parse(fs.readFileSync('cloud/client/connection.json','utf8'));assert.match(c.publishableKey,/^sb_publishable_/);assert.equal(c.verified,true);
});
