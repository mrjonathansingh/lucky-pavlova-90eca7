'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const D=require('../play-integration/provider.js'),L=require('../play-integration/season-links.js'),B=require('../tools/build-frame-season-links.cjs');
const row={title:'Example Season 2',aliases:['Example'],type:'TV',year:2026,episodes:3,ids:['ani:10','mal:20'],tags:[]};
const show={id:100,name:'Example',type:'Animation',language:'Japanese',year:'2024'};
const eps=[1,2,3].map(n=>({id:n,season:2,number:n,airdate:'2026-01-01',airstamp:'2026-01-01T10:00:00Z'}));
const index=D.createIndex([row]),lib=[{id:'20',title:row.title,watched:1,status:'Watching'}],start=Date.parse('2026-01-01T09:00Z'),now=Date.parse('2026-01-01T11:00Z');
const range={season:2,from:1,to:3,localFrom:1};
const linked=L.confirmRange([],row,show,eps,range,start);
test('automatic suggestion requires exact alias, season year and complete count; no guesses',()=>{
 assert.deepEqual(L.suggestion(row,show,eps),range);
 assert.equal(L.suggestion(row,{...show,name:'Example other'},eps),null);
 assert.equal(L.suggestion({...row,year:2025},show,eps),null);
 assert.equal(L.suggestion({...row,episodes:4},show,eps),null);
 assert.equal(L.suggestion(row,show,[...eps,...eps.map(e=>({...e,id:e.id+3,season:3}))]),null);
 assert.equal(L.suggestion(row,show,eps.slice(0,2)),null);
});
test('confirmed range must exist, be contiguous, and fit catalog episode count',()=>{
 assert.equal(linked.length,1);assert.equal(linked[0].confirmedAt,start);
 assert.throws(()=>L.confirmRange([],row,show,eps,{...range,to:4},start),/contiguous/);
 assert.throws(()=>L.confirmRange([],row,show,eps,{...range,localFrom:2},start),/episode count/);
 assert.throws(()=>L.confirmRange(linked,row,show,eps,range,start),/already linked/);
 assert.throws(()=>L.confirmRange([],row,{...show,language:'English'},eps,range,start),/contiguous/);
 const split=L.confirmRange([],row,show,eps.map(e=>({...e,number:e.number+12})),{season:2,from:13,to:15,localFrom:1},start);
 assert.equal(L.matchEpisode({showId:100,season:2,number:14},split).episode,2);
 assert.equal(L.matchEpisode({showId:100,season:2,number:16},split),null);
});
test('personalization uses saved exact IDs, excludes duplicate legacy aliases, and fails closed for overlaps',()=>{
 assert.equal(L.savedIdentities(index,lib).length,1);
 assert.equal(L.savedIdentities(index,[{id:'21',title:row.title}]).length,0);
 assert.equal(L.savedIdentities(index,[...lib,{id:'ani-10'}]).length,0);
 assert.equal(L.savedIdentities(D.createIndex([row,{...row,title:'Different'}]),lib).length,0);
 assert.equal(L.activeLinks(index,[],linked).length,0);
 assert.equal(L.cleanLinks([...linked,...linked]).length,0);
 const active=L.activeLinks(index,lib,linked);
 assert.equal(L.matchEpisode({showId:100,season:2,number:2},active).episode,2);
 assert.equal(L.matchEpisode({showId:999,season:2,number:2},active),null);
 assert.equal(L.matchEpisode({showId:100,season:1,number:2},active),null);
 assert.equal(L.activeLinks(D.createIndex([{...row,episodes:1}]),lib,linked).length,0);
});
test('alerts depend only on confirmed range, opt-in and confirmation time, current progress, and verified scheduled timestamps',()=>{
 const active=L.activeLinks(index,lib,linked),data=eps.map(e=>({...e,showId:100})),state={since:start,seen:[]};
 const alerts=L.alertItems(data,active,state,now);assert.deepEqual(alerts.map(a=>a.episode),[2,3]);
 assert.equal(L.alertItems(data,active,{since:now,seen:[]},now).length,0);
 assert.equal(L.alertItems(data,active,{since:start,seen:alerts.map(a=>a.key)},now).length,0);
 assert.equal(L.alertItems([...data,...data],active,state,now).length,2);
 assert.equal(L.alertItems(data,[],state,now).length,0);
 assert.equal(L.alertItems(data.map(e=>({...e,airstamp:'2026-01-01T10:00:00'})),active,state,now).length,0);
 assert.equal(L.alertItems(data.map(e=>({...e,airstamp:'2026-01-01T12:00Z'})),active,state,now).length,0);
 assert.equal(L.alertItems(data,active,state,now+49*3600000).length,0);
 assert.equal(L.alertItems(data,L.activeLinks(index,lib.map(a=>({...a,watched:3})),linked),state,now).length,0);
 assert.equal(L.alertItems(data,L.activeLinks(index,lib.map(a=>({...a,status:'Completed'})),linked),state,now).length,0);
 assert.equal(L.alertItems(data,L.activeLinks(index,lib.map(a=>({...a,releaseStatus:'FINISHED'})),linked),state,now).length,2); // do not miss a newly scheduled finale merely because the catalog marks the series finished
 assert.equal(L.alertItems(data,L.activeLinks(index,lib,[{...linked[0],confirmedAt:now}]),state,now).length,0);
});
test('fetch gate serializes provider traffic and stops following a 429',async()=>{
 let time=0,concurrent=0,max=0,calls=0;const ticks=[];
 const f=L.createFetchGate(async()=>{concurrent++;max=Math.max(max,concurrent);ticks.push(time);calls++;await Promise.resolve();concurrent--;return {status:calls===3?429:200}}, {now:()=>time,pause:async d=>{time+=d}});
 const u='https://api.tvmaze.com/schedule';
 const results=await Promise.allSettled([f(u),f(u),f(u),f(u)]);
 assert.equal(max,1);assert.equal(calls,3);assert.deepEqual(ticks,[0,600,1200]);assert.equal(results[3].status,'rejected');
 await assert.rejects(f('https://example.com'),/Unexpected/);
});
test('preview alerts are disabled with invalid opt-in timestamp and preserve only valid inbox entries',()=>{
 assert.equal(L.cleanAlerts({enabled:true,since:0}).enabled,false);
 assert.equal(L.cleanAlerts({enabled:true,since:start}).enabled,true);
 assert.deepEqual(L.cleanAlerts({items:[{},null]}).items,[]);
});
test('generated alert hook preserves original alert provider, native bridge, and storage; adds separate preview section',()=>{
 const original=fs.readFileSync(path.join(__dirname,'../assets/frame-134-alerts.js'),'utf8'),patched=B.patchAlerts(original);
 new vm.Script(patched);
 for(const needle of ['frame134_alerts_v1','frame_fresh_library_v1','https://graphql.anilist.co','FRAMEAndroidAlerts','syncNative(state.enabled)'])assert.ok(patched.includes(needle),needle);
 assert.ok(patched.includes('independent.mountAlerts(panel)'));assert.ok(patched.includes('independent.setLegacyEnabled(state.enabled)'));
 const html='<head></head>145.1 · API beta<script src="./assets/frame-independent-search.js?v=1"></script><script src="./assets/frame-independent-schedule.js?v=145-api2"></script><script src="./assets/frame-134-alerts.js?v=145-original3"></script>';
 const output=B.patchHTML(html);assert.ok(output.includes('145.3 · API beta'));
 assert.ok(output.indexOf('frame-independent-links.js')<output.indexOf('frame-independent-schedule.js'));assert.ok(output.indexOf('frame-independent-links.js')<output.indexOf('frame-134-alerts.js'));
});
