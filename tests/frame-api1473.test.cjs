'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('../play-integration/sync-147.js');
const owner='fixture-owner',snapshot=(watched=3)=>({...S.empty(),library:[{id:'1',title:'Sample',watched,synopsis:'Catalog data retained'}]});
function meter(){
 const server=S.fixtureServer(),calls={read:0,revision:0,commit:0};
 return {calls,remote:{async revision(id){calls.revision++;return (await server.read(id))?.revision||0;},async read(id){calls.read++;return server.read(id)},async commit(...a){calls.commit++;return server.commit(...a)}}}
}
test('unchanged cloud uses only tiny revision checks, not full watchlist fetches',async()=>{
 const {remote,calls}=meter(),d=S.fixtureDevice(snapshot());
 assert.equal((await d.finish(remote,await d.prepare(remote,owner))).status,'synced');
 const before={...calls};assert.equal((await d.finish(remote,await d.prepare(remote,owner))).status,'synced');
 assert.equal(calls.read-before.read,0);assert.equal(calls.commit-before.commit,0);assert.equal(calls.revision-before.revision,2);
});
test('changed cloud fetches the full snapshot once, and retains it exactly',async()=>{
 const {remote,calls}=meter(),a=S.fixtureDevice(snapshot()),b=S.fixtureDevice();
 await a.finish(remote,await a.prepare(remote,owner));await b.finish(remote,await b.prepare(remote,owner));
 const edit=a.read();edit.library[0].watched=4;edit.hunter.seriesNotes.sample={text:'Note retained',spoiler:false};a.write(edit);
 await a.finish(remote,await a.prepare(remote,owner));const before={...calls};
 assert.equal((await b.finish(remote,await b.prepare(remote,owner))).status,'synced');
 assert.equal(calls.read-before.read,1);assert.equal(calls.commit-before.commit,0);assert.deepEqual(b.read(),edit);
});
test('changed cloud revision invalidates proposal, even on revision-only path',async()=>{
 const {remote}=meter(),a=S.fixtureDevice(snapshot()),b=S.fixtureDevice();
 await a.finish(remote,await a.prepare(remote,owner));await b.finish(remote,await b.prepare(remote,owner));
 const saved=b.read();saved.library[0].watched=1;b.write(saved);
 const planned=await b.prepare(remote,owner);a.write(snapshot(7));await a.finish(remote,await a.prepare(remote,owner));
 assert.equal((await b.finish(remote,planned)).status,'stale');assert.equal(b.read().library[0].watched,1);
});
test('version endpoint cannot regress or claim a different account',async()=>{
 const invalid={revision:async()=>-1,read:async()=>assert.fail('should not fetch')};
 await assert.rejects(S.plan({remote:invalid,owner,local:snapshot(),base:{owner,revision:1,snapshot:snapshot()}}),/revision/);
 await assert.rejects(S.plan({remote:invalid,owner,local:snapshot(),base:{owner:'another',revision:0,snapshot:snapshot()}}),/Account/);
});
test('SDK revision request authenticates exact owner and validates returned integer',async()=>{
 const calls=[];let value=4;
 const adapter=S.supabaseAdapter({auth:{getUser:async()=>({data:{user:{id:owner}}})},rpc:async(fn,args)=>{calls.push([fn,args]);return {data:value}}});
 assert.equal(await adapter.revision(owner),4);assert.deepEqual(calls,[['frame147_revision',{p_owner:owner}]]);
 value='4';await assert.rejects(adapter.revision(owner),/revision/);await assert.rejects(adapter.revision('other'),/Sign in/);
});
test('SQL retains original authorization and backup contract, migration does not drop original tables',()=>{
 const sql=fs.readFileSync('cloud/frame1473-storage.sql','utf8');
 assert.match(sql,/enable row level security/);assert.match(sql,/revoke all on frame147_private.reverse_history/);
 assert.match(sql,/caller is distinct from p_owner/);assert.match(sql,/for update/);
 assert.match(sql,/apply_reverse\(p_new,patch\) is distinct from p_old/);
 assert.match(sql,/target_revision>=greatest\(1,head_revision-4\)/);
 assert.match(sql,/from public.frame147_backups b/);
 assert.doesNotMatch(sql,/\bdrop\s+(?:table|schema)\b/i);
 const g=fs.readFileSync('android/app/build.gradle','utf8');assert.match(g,/frameApi1473Preview[\s\S]*app\.frame\.anime\.api1473beta/);
});
