'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('../play-integration/provider.js'),C=require('../play-integration/catalog-146.js'),N=require('../play-integration/notification-146.js'),B=require('../tools/build-frame-146.cjs');
const make=(id,title,opts={})=>({title,ids:['mal:'+id],aliases:[],type:'TV',tags:['action','fantasy','adventure'],year:2026,status:'ONGOING',score:8,episodes:12,...opts});
const first=make(1,'Original',{relatedIds:['mal:2','mal:3','mal:4','mal:9']});
const other=make(2,'Related',{status:'FINISHED'}),ambiguous=make(3,'Unknown'),duplicate=make(3,'Different title'),adult=make(4,'Not eligible',{tags:['hentai']}),suggest=make(5,'Suggestion',{score:9}),upcoming=make(6,'Coming soon',{status:'UPCOMING',year:2027,score:null});
const index=P.createIndex([first,other,ambiguous,duplicate,adult,suggest,upcoming]);
test('compact keeps verified fields only; no string score or arbitrary URL',()=>{
 const raw={title:'Example',sources:['https://myanimelist.net/anime/1'],score:{arithmeticGeometricMean:8.2},studios:['Example Studio'],duration:{unit:'SECONDS',value:1440},relatedAnime:['https://anilist.co/anime/10','https://evil.test/anime/2']};
 const r=P.compact(raw);assert.equal(r.score,8.2);assert.equal(r.duration,1440);assert.deepEqual(r.studios,['Example Studio']);assert.deepEqual(r.relatedIds,['ani:10']);
 assert.equal(P.compact({...raw,score:{arithmeticGeometricMean:'9'}}).score,null);
});
test('snapshot feeds use true listed statuses and known scores, not a fake live rank',()=>{
 assert.deepEqual(C.browsePage(index,'discover',1).map(a=>a.mal_id),['5','1']);
 assert.deepEqual(C.browsePage(index,'popular',1).map(a=>a.mal_id),['5','1','2']);
 assert.deepEqual(C.browsePage(index,'crunchyroll',1).map(a=>a.mal_id),['6']);
 assert.deepEqual(C.browsePage(index,'discover',2),[]);
});
test('direct relations exclude ambiguous and unknown IDs; recommendation similarity excludes related titles',()=>{
 assert.deepEqual(C.relations(index,first).map(a=>a.title),['Related']);
 assert.ok(C.recommendations(index,first).some(x=>x.row===suggest));
 assert.ok(!C.recommendations(index,first).some(x=>x.row===other||x.row===adult));
});
test('selected anime save preserves exact existing identity and watch progress, no automatic related saves',()=>{
 const entry=C.newEntry(index,first,[]);assert.equal(entry.id,'1');assert.equal(entry.watched,0);assert.equal(entry.total,12);
 const lib=[{id:'1',watched:7,status:'Watching'}];assert.equal(C.newEntry(index,first,lib),null);assert.equal(lib[0].watched,7);
 assert.equal(C.newEntry(index,adult,[]),null);
});
test('browser notifications are explicitly limited to locally supported platforms; no remote push claim',()=>{
 assert.deepEqual(N.capabilities({}),{native:false,installed:false,local:false,permission:'unavailable',pushCapable:false,remotePush:false});
 const c=N.capabilities({isSecureContext:true,Notification:{permission:'granted'},navigator:{standalone:true,serviceWorker:{}},PushManager:function(){}});
 assert.equal(c.installed,true);assert.equal(c.local,true);assert.equal(c.pushCapable,true);assert.equal(c.remotePush,false);
 assert.equal(N.capabilities({FRAMEAndroidAlerts:{testTVmazeNotification(){}}}).native,true);
});
test('generated integration preserves original source and explicit legacy mode',()=>{
 const core=fs.readFileSync('assets/frame-core.js','utf8'),features=fs.readFileSync('assets/frame-features.js','utf8');
 const a=B.patchCore(core),b=B.patchHome(features);new vm.Script(a);new vm.Script(b);
 assert.ok(a.includes('window.FrameCatalog146.browse(mode,p)'));assert.ok(a.includes('saveIndependent'));
 assert.ok(a.includes('await collectSeasons'));assert.ok(a.includes('openDetails(id,true'));
 assert.ok(b.includes('window.FrameCatalog146.home()'));assert.ok(b.includes('TRENDING_DESC'));assert.ok(b.includes('SEASON PICK'));
});
