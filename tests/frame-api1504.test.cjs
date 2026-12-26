'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const B=require('../tools/frame-identity-1504.cjs'),Old=require('../play-integration/provider.js'),Sync=require('../play-integration/sync-147.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
function context(){
 const c=vm.createContext({URL,console});c.window=c;c.globalThis=c;
 for(const [p,patch] of [['provider.js',B.provider],['search.js',B.search],['season-links.js',B.links],['catalog-146.js',B.catalog]])vm.runInContext(patch(read('play-integration/'+p)),c);
 return c;
}
const row=(title,sources,fields={})=>({title,sources,ids:[],aliases:[],tags:['action','adventure'],type:'TV',status:'FINISHED',year:2025,episodes:12,...fields});
test('namespace uses exact allowed source references; rejects targets, credentials, query injection and ambiguous sources',()=>{
 assert.equal(B.sourceIdentity('https://kitsu.app/anime/123'),'frame-v1-kitsu-123');
 assert.equal(B.sourceIdentity('https://animenewsnetwork.com/encyclopedia/anime.php?id=123'),'frame-v1-ann-123');
 assert.equal(B.sourceIdentity('https://anime-planet.com/anime/example-show'),'frame-v1-ap-example-show');
 for(const u of ['https://evil.test/anime/123','http://kitsu.app/anime/1','https://kitsu.app.evil.test/anime/1','https://x@kitsu.app/anime/1','https://kitsu.app/anime/1?other=2','https://animenewsnetwork.com/encyclopedia/anime.php?id=123&id=456','https://kitsu.app/anime/01'])assert.equal(B.sourceIdentity(u),null);
 const [a,b,c]=B.annotate([row('One',['https://kitsu.app/anime/1']),row('Two',['https://kitsu.app/anime/1','https://anidb.net/anime/2']),row('Three',['https://evil.test/anime/3'],{frameId:'frame-v1-kitsu-99',frameAliases:['frame-v1-kitsu-99']})]);
 assert.equal(a.frameId,undefined);assert.equal(b.frameId,'frame-v1-anidb-2');assert.equal(c.frameId,undefined);
});
test('new identity matches exact record, retains old IDs and alternate source aliases; original content filter intact',()=>{
 const C=context(),D=C.FramePlayCatalog,S=C.FrameIndependentSearch;
 const rows=B.annotate([row('Existing',['https://kitsu.app/anime/1'],{ids:['mal:16','ani:9']}),row('New',['https://kitsu.app/anime/2','https://anisearch.com/anime/44']),row('Hidden',['https://kitsu.app/anime/3'],{tags:['hentai']}),row('Unknown',['https://evil.test/anime/4'])]);
 const index=D.createIndex(rows);
 assert.equal(S.toItem(rows[0],index,null).mal_id,'16');
 assert.equal(S.toItem(rows[1],index,null).mal_id,'frame-v1-kitsu-2');
 assert.equal(index.lookupLegacy('frame-v1-anisearch-44').row,rows[1]);
 assert.equal(S.toItem(rows[2],index,null),null);assert.equal(S.toItem(rows[3],index,null),null);
 assert.equal(D.mappingKey(rows[0]),Old.mappingKey(rows[0]));
});
test('new entries retain exact saved identity, watch progress, backup and cloud merge; old saved IDs unchanged',()=>{
 const C=context(),D=C.FramePlayCatalog,rows=B.annotate([row('Original',['https://kitsu.app/anime/5'],{ids:['mal:5']}),row('New',['https://kitsu.app/anime/6'])]),index=D.createIndex(rows);
 const newEntry=C.FrameCatalog146.newEntry(index,rows[1],[]);assert.equal(newEntry.id,'frame-v1-kitsu-6');assert.equal(newEntry.total,12);
 const library=[{id:'5',title:'Original',watched:7,status:'Watching'},{...JSON.parse(JSON.stringify(newEntry)),watched:4,status:'Watching'}];
 assert.equal(C.FrameCatalog146.newEntry(index,rows[1],library),null);assert.equal(library[0].watched,7);
 const imported=D.importBackup({app:'FRAME',version:3,library},index);assert.deepEqual(Array.from(imported.entries,x=>x.id),['5','frame-v1-kitsu-6']);assert.equal(imported.entries[1].watched,4);
 const restored=D.importBackup(D.exportMigration(imported),index);assert.equal(restored.entries[1].watched,4);
 const linked=C.FrameIndependentLinks.savedIdentities(index,library);assert.equal(linked.length,2);
 const snap=Sync.empty();snap.library=library;snap.metadata['frame-v1-kitsu-6']={favorite:true};
 const local=JSON.parse(JSON.stringify(snap)),remote=JSON.parse(JSON.stringify(snap));local.library[1].watched=5;remote.library[0].watched=8;
 const merged=Sync.merge(snap,local,remote);assert.equal(merged.requiresDecision,false);assert.equal(merged.snapshot.library[0].watched,8);assert.equal(merged.snapshot.library[1].watched,5);assert.equal(merged.snapshot.metadata['frame-v1-kitsu-6'].favorite,true);
});
test('search prioritizes main title and existing release, filters hidden rows before pagination, retains exact punctuation',()=>{
 const C=context(),D=C.FramePlayCatalog,S=C.FrameIndependentSearch;
 const rows=B.annotate([row('Goemul',['https://kitsu.app/anime/1'],{aliases:['Monster'],type:'SPECIAL'}),row('Monster',['https://kitsu.app/anime/2']),row('Steel Ball Run: Main',['https://kitsu.app/anime/3']),row('Steel Ball Run Next',['https://kitsu.app/anime/4'],{status:'UPCOMING'}),row('K-On!',['https://kitsu.app/anime/5']),row('K-On!!',['https://kitsu.app/anime/6'])]);
 const index=D.createIndex(rows);
 for(const [q,w] of [['Monster','Monster'],['Steel Ball Run','Steel Ball Run: Main'],['K-On!','K-On!']])assert.equal(S.searchPage(index,q,1,null)[0].title,w);
 const hidden=Array.from({length:101},(_,i)=>row('Example '+i,['https://kitsu.app/anime/'+(1000+i)],{tags:['hentai']}));
 const mixed=D.createIndex(B.annotate([...hidden,row('Example Visible',['https://kitsu.app/anime/9000'])]));
 assert.equal(S.searchPage(mixed,'Example',1,null)[0].title,'Example Visible');
});
test('app integration routes new IDs through independent details and numbered episode tracking; original core remains unchanged',()=>{
 const original=read('assets/frame-core.js'),built=require('../tools/build-frame-146.cjs').patchCore(original),patched=B.core(built);
 new vm.Script(patched);
 assert.match(patched,/isFrameId\(id\)\)\{/);
 assert.match(patched,/if\(independentOnly\|\|!malId\)return false/);
 assert.match(patched,/render\(\);\nif\(independentOnly\)return;/);
 assert.match(patched,/if\(group.items.some\(entry=>window.FramePlayCatalog.isFrameId/);
 assert.doesNotMatch(original,/FramePlayCatalog.isFrameId/);
});
