'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('../assets/frame-137-home.js');
test('home progress is episode based and unknown totals are not fabricated',()=>{
 assert.deepEqual(D.progress({watched:10,total:13}),{watched:10,total:13,next:11,pct:77});
 assert.deepEqual(D.progress({watched:4}),{watched:4,total:0,next:5,pct:null});
});
test('upcoming episodes use actual future airings for saved seasons only',()=>{
 const now=Date.UTC(2026,11,1),g={key:'blue',name:'Blue Box',items:[{id:'ani-1',status:'Watching',watched:3}]};
 const r=(id,episode,time)=>({episode,airingAt:time/1000,media:{id,idMal:id}});
 const list=[r(1,4,now+1000),r(1,4,now+1000),r(1,3,now+1000),r(2,1,now+1000),r(1,5,now-1000),r(1,6,now+8*86400000)];
 assert.deepEqual(D.upcoming(list,[g],now).map(x=>[x.key,x.episode]),[['blue',4]]);
});
