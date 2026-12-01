'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const D=require('../assets/frame-124-data.js');
const storage=()=>{const store=new Map();return {
 getItem:k=>store.has(k)?store.get(k):null,
 setItem:(k,v)=>store.set(k,String(v)),dump:()=>Object.fromEntries(store)
}};
const list=[
 {id:'101',seriesKey:'one',seriesName:'Shadows',title:'Shadows S1',status:'Completed',watched:12,total:12,genres:['Action','Fantasy']},
 {id:'102',seriesKey:'one',seriesName:'Shadows',title:'Shadows S2',status:'Plan to Watch',watched:0,total:12,genres:['Action']},
 {id:'201',seriesKey:'two',seriesName:'Voyage',title:'Voyage S1',status:'Plan to Watch',watched:0,total:24,genres:['Adventure']}
];
test('ratings: valid 1–10 and 0 deletes, seasons remain separate',()=>{
 const s=D.newState();
 assert.equal(D.rate(s,'series','one',10),true);
 assert.equal(D.rate(s,'season','101',7),true);
 assert.equal(s.seriesRatings.one,10);
 assert.equal(s.seasonRatings['101'],7);
 assert.equal(D.rate(s,'series','one',11),false);
 assert.equal(D.rate(s,'series','one',0),true);
 assert.equal(s.seriesRatings.one,undefined);
 assert.equal(s.seasonRatings['101'],7);
});
test('private spoiler notes sanitize and preserve update timestamps',()=>{
 const s=D.newState();
 D.note(s,'series','one','My secret spoiler',true,1234);
 assert.equal(s.seriesNotes.one.spoiler,true);
 assert.equal(s.seriesNotes.one.text,'My secret spoiler');
 assert.equal(D.sanitize(s).seriesNotes.one.updated,1234);
 D.note(s,'season','101','a'.repeat(6000),false,500);
 assert.equal(s.seasonNotes['101'].text.length,4000);
 D.note(s,'series','one','',false,600);
 assert.equal(s.seriesNotes.one,undefined);
});
test('custom shelves: add, membership, rename and delete without altering library',()=>{
 const before=JSON.stringify(list),s=D.newState();
 const shelf=D.createShelf(s,'Masterpieces','test-1');
 assert.ok(shelf);
 assert.equal(D.createShelf(s,'masterpieces','test-2'),null);
 assert.equal(D.toggleShelf(s,'test-1','one'),true);
 assert.deepEqual(s.shelves[0].seriesIds,['one']);
 D.toggleShelf(s,'test-1','one');
 assert.deepEqual(s.shelves[0].seriesIds,[]);
 assert.equal(D.renameShelf(s,'test-1','My favorites'),true);
 assert.equal(D.removeShelf(s,'test-1'),true);
 assert.equal(JSON.stringify(list),before);
});
test('rewatches: own episode counter, original watched progress untouched',()=>{
 const s=D.newState(),before=JSON.stringify(list);
 assert.equal(D.beginRewatch(s,'101'),true);
 assert.equal(D.advanceRewatch(s,'101',6,12),6);
 assert.equal(D.advanceRewatch(s,'101',20,12),6);
 assert.equal(s.rewatches['101'].current,12);
 assert.equal(D.finishRewatch(s,'101'),true);
 assert.equal(s.rewatches['101'].completed,1);
 assert.equal(s.rewatches['101'].active,false);
 assert.equal(JSON.stringify(list),before);
 D.beginRewatch(s,'101');D.cancelRewatch(s,'101');
 assert.equal(s.rewatches['101'].completed,1);
});
test('progress activity only counts increases after initial baseline',()=>{
 const mem=storage(),s=D.newState(),date=new Date('2026-12-01T12:00:00');
 assert.equal(D.captureProgress(mem,s,list,date),0);
 const changed=list.map(x=>({...x}));changed[0].watched=15;
 assert.equal(D.captureProgress(mem,s,changed,date),3);
 assert.equal(s.activity['2026-12-01'].first,3);
 assert.equal(D.captureProgress(mem,s,changed,date),0);
 changed[0].watched=9;
 assert.equal(D.captureProgress(mem,s,changed,date),0);
 assert.equal(s.activity['2026-12-01'].first,3);
});
test('statistics: grouped series, completions, genres and approximated time',()=>{
 const s=D.newState();
 D.rate(s,'series','one',8);
 D.rate(s,'season','101',10);
 const result=D.statistics(list,s);
 assert.equal(result.series,2);
 assert.equal(result.seasons,3);
 assert.equal(result.completedSeasons,1);
 assert.equal(result.completedSeries,0);
 assert.equal(result.watchedEpisodes,12);
 assert.equal(result.estimatedHours,4.8);
 assert.equal(result.averageRating,9);
 assert.equal(result.topGenres[0].name,'Action');
});
test('random pick: only plan-to-watch series, deterministic test RNG',()=>{
 const choices=D.planCandidates(list);
 assert.equal(choices.length,2);
 assert.equal(D.randomPick(choices,()=>0).key,'one');
 assert.equal(D.randomPick(choices,()=>0.99).key,'two');
 assert.equal(D.randomPick([],()=>0),null);
});
test('backup merge: preserve current ratings, union shelves, keep newer notes and max rewatch passes',()=>{
 const existing=D.newState(),incoming=D.newState();
 D.rate(existing,'series','one',10);D.rate(incoming,'series','one',4);
 D.note(existing,'series','one','newer',true,300);
 D.note(incoming,'series','one','older',false,100);
 const a=D.createShelf(existing,'Favorites','favorites');
 a.seriesIds.push('one');
 const b=D.createShelf(incoming,'Favorites','favorites');
 b.seriesIds.push('two');
 incoming.rewatches['101']={completed:3,current:0,active:false};
 existing.rewatches['101']={completed:1,current:0,active:false};
 const merged=D.merge(existing,incoming);
 assert.equal(merged.seriesRatings.one,10);
 assert.equal(merged.seriesNotes.one.text,'newer');
 assert.deepEqual(merged.shelves[0].seriesIds,['one','two']);
 assert.equal(merged.rewatches['101'].completed,3);
});
test('serialization and invalid state do not destroy supported data',()=>{
 const mem=storage(),s=D.newState();
 D.rate(s,'season','101',9);
 D.createShelf(s,'Next to watch','queue');
 assert.equal(D.persist(mem,s),true);
 const loaded=D.load(mem);
 assert.equal(loaded.seasonRatings['101'],9);
 assert.equal(loaded.shelves[0].name,'Next to watch');
 assert.equal(D.sanitize({seriesRatings:{'one':100,'two':2}}).seriesRatings.two,2);
 const failed={setItem(){throw Error('QuotaExceededError')},getItem(){return null}};
 assert.equal(D.persist(failed,s),false);
});
test('script integration: assets ordered before UI and original watchlist untouched',()=>{
 const fs=require('node:fs');
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 assert.ok(html.indexOf('frame-124-data.js')>=0);
 assert.ok(html.indexOf('frame-124-ui.js')>html.indexOf('frame-124-data.js'));
 assert.ok(html.includes('frame-124.css'));
 const ui=fs.readFileSync(require('node:path').join(__dirname,'../assets/frame-124-ui.js'),'utf8');
 assert.ok(ui.includes("D.captureProgress("));
 assert.ok(ui.includes("D.persist("));
 assert.equal(ui.includes("localStorage.setItem('frame_fresh_library_v1'"),false);
});
