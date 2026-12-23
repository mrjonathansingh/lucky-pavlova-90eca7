'use strict';
process.env.TZ='America/Curacao';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../play-integration/schedule.js'),D=require('../play-integration/provider.js'),B=require('../tools/build-frame-independent-schedule.cjs');
const row=(id,airdate,airstamp=null,extra={})=>({id,showId:1,title:'Example',season:2,number:id,airdate,airstamp,...extra});
test('weekly rows honor local time and adjacent provider dates; dedupe by exact episode ID',()=>{
 const results=S.weekRows([
  row(1,'2026-12-22','2026-12-22T02:00:00Z'), // local previous day
  row(2,'2026-12-23','2026-12-23T02:00:00Z'), // local Dec 22
  row(2,'2026-12-22'), // duplicate, prefer timestamp
  row(3,'2026-12-26'), // no verified time
  row(4,'2026-12-29','2026-12-29T01:00:00Z'), // local last day
  row(5,'2026-12-29','2026-12-29T06:00:00Z'), // local next week
  row(5,'2026-12-28'), // undated duplicate must not resurrect excluded timed episode
  row(6,'2026-12-24','2026-12-24T09:00:00'), // no offset is not verified
  row(7,'2026-12-24',null,{season:0}),
 ],'2026-12-22');
 assert.deepEqual(results.map(x=>[x.id,x.day]),[[2,'2026-12-22'],[6,'2026-12-24'],[3,'2026-12-26'],[4,'2026-12-28']]);
 assert.equal(results[1].time,null);assert.equal(results[2].time,null);
 assert.equal(results[0].season,2);assert.equal('mal_id' in results[0],false);assert.equal('poster' in results[0],false);
});
test('countdown does not assert release or invent a time',()=>{
 assert.equal(S.countdown(null,0),'Time not confirmed');
 assert.equal(S.countdown(0,1),'Scheduled time passed');
 assert.equal(S.countdown(25*60*60000,0),'1d 1h 0m remaining');
});
test('uses nine date calls, paces them, and caches a complete result',async()=>{
 let clock=0;const dates=[],ticks=[],tv={async scheduleDay(day){dates.push(day);ticks.push(clock);return {rows:[row(dates.length,day)],failed:0}}};
 const loader=S.createLoader(tv,{now:()=>clock,pause:async n=>{clock+=n}});
 const a=await loader.load('2026-12-22');assert.equal(dates.length,9);assert.equal(dates[0],'2026-12-21');assert.equal(dates.at(-1),'2026-12-29');assert.equal(a.rows.length,7);assert.equal(a.failed,0);assert.equal(a.total,18);
 assert.ok(ticks.slice(1).every((t,i)=>t-ticks[i]>=1150));assert.equal(await loader.load('2026-12-22'),a);assert.equal(dates.length,9);
});
test('partial results are not cached and failed source counts are retained',async()=>{
 let clock=0,calls=0;const tv={async scheduleDay(day){calls++;if(calls===1)return {rows:[],failed:1};if(calls===2)throw Error('offline');return {rows:[row(calls,day)],failed:0}}};
 const loader=S.createLoader(tv,{now:()=>clock,pause:async n=>{clock+=n}});
 const first=await loader.load('2026-12-22');assert.equal(first.failed,3);assert.equal(first.total,18);
 const second=await loader.load('2026-12-22');assert.equal(second.failed,0);assert.equal(calls,18);
});
test('rapid navigation cancels stale queued work; no overlap between week loads',async()=>{
 let clock=0,stale=false,calls=0,pending=0,max=0;
 const tv={async scheduleDay(day){pending++;max=Math.max(max,pending);calls++;if(calls===1)stale=true;await Promise.resolve();pending--;return {rows:[row(calls,day)],failed:0}}};
 const loader=S.createLoader(tv,{now:()=>clock,pause:async n=>{clock+=n}});
 const a=loader.load('2026-12-22',{cancelled:()=>stale}),b=loader.load('2026-12-29');
 assert.equal(await a,null);assert.equal((await b).rows.length,7);assert.equal(calls,10);assert.equal(max,1);
});
test('provider excludes labeled explicit genres and non-Japanese animation; no guessed images or IDs',async()=>{
 const show={id:20,type:'Animation',language:'Japanese',name:'Example',genres:['Fantasy']};
 const raw=[{id:11,season:1,number:1,show},{id:12,season:1,number:2,show:{...show,genres:['Adult']}},{id:13,season:1,number:2,show:{...show,language:'English'}},{id:14,season:1,number:2,show:{...show,type:'Scripted'}}];
 const urls=[],tv=S.createProvider(async url=>{urls.push(url);return {ok:true,status:200,json:async()=>raw}});
 const d=await tv.scheduleDay('2026-12-22');
 assert.deepEqual(d.rows.map(e=>e.id),[11]);assert.equal(d.failed,0);assert.ok(urls.some(u=>u.includes('/schedule?country=JP&date=')));assert.ok(urls.some(u=>u.includes('/schedule/web?date=')));assert.ok(urls.every(u=>u.startsWith('https://api.tvmaze.com/')));
});
test('429 causes provider cooldown, not a complete empty day',async()=>{
 let calls=0;const tv=S.createProvider(async()=>{calls++;return {ok:false,status:429,json:async()=>[]}});
 const a=await tv.scheduleDay('2026-12-22'),b=await tv.scheduleDay('2026-12-23');
 assert.equal(a.failed,2);assert.equal(b.failed,2);assert.equal(calls,2);
});
test('output-only patch retains original schedule API, storage and nav while inserting opt-in branch',()=>{
 const original=fs.readFileSync(path.join(__dirname,'../assets/frame-105-worlds.js'),'utf8'),updated=B.patchController(original);
 new vm.Script(updated);
 for(const needle of ['https://graphql.anilist.co','frame121_schedule_v1','frame_fresh_library_v1','My anime only','frameWarmSchedule','frameScheduleFirstPageReady'])assert.ok(updated.includes(needle),needle);
 assert.ok(updated.includes('if(independent.enabled()){await independent.load(offset);return;}'));
 assert.equal((updated.match(/independent\.cancel\(\);/g)||[]).length,3);
 assert.throws(()=>B.patchController(updated),/hook changed/);
 const html='<span>145 · Living worlds</span><script src="./assets/frame-independent-provider.js?v=1"></script><script src="./assets/frame-105-worlds.js?v=145-original3"></script>Other tracker features still use existing APIs.';
 const out=B.patchHTML(html);
 assert.ok(out.indexOf('frame-independent-provider.js')<out.indexOf('frame-independent-schedule.js'));
 assert.ok(out.indexOf('frame-independent-schedule.js')<out.indexOf('frame-105-worlds.js'));assert.ok(out.includes('145.1 · API beta'));
});
