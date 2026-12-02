'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../assets/frame-134-alerts.js');
const now=Date.UTC(2026,11,1,22), since=now-3600000;
const entry=(id,mal,ep,time=now-1000)=>({episode:ep,airingAt:time/1000,media:{id,idMal:mal,title:{english:'Anime'}}});
test('watchlist uses saved active anime only, preserving data',()=>{
 const input=[{id:'10',status:'Watching',watched:3},{id:'ani-20',status:'Plan to Watch'},{id:'30',status:'Completed'},{id:'40',status:'Dropped'},{id:'50',status:'Watching',releaseStatus:'FINISHED'}];
 const copy=JSON.stringify(input);
 assert.deepEqual(D.watchlist(input),[{id:'10',watched:3},{id:'ani-20',watched:0}]);
 assert.equal(JSON.stringify(input),copy);
});
test('filters aired, saved, unwatched, recent episodes and deduplicates',()=>{
 const watched=[{id:'10',watched:3},{id:'ani-20',watched:0}];
 const rows=[entry(1,10,4),entry(1,10,4),entry(1,10,3),entry(20,99,1),entry(3,30,1),entry(1,10,5,now+1000),entry(1,10,6,since-1000)];
 const found=D.fresh(rows,watched,since,now,['20:1']);
 assert.deepEqual(found.map(x=>x.key),['1:4']);
 assert.equal(found[0].read,false);
});
test('adult entries and expired releases do not alert',()=>{
 const row=entry(1,10,4);row.media.isAdult=true;
 assert.deepEqual(D.fresh([row,entry(2,10,8,now-3*86400000)],[{id:'10',watched:0}],now-7*86400000,now),[]);
});
