'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const L=require('../play-integration/season-links.js'),D=require('../play-integration/provider.js');
const row={title:'Example',aliases:[],type:'TV',year:2026,episodes:3,ids:['ani:10','mal:20'],tags:[]};
const now=Date.parse('2026-12-23T10:00:00Z'),index=D.createIndex([row]);
const saved={id:'20',title:'Example',status:'Watching',watched:1};
const links=[{key:D.mappingKey(row),title:'Example',showTitle:'Example',showId:100,season:2,from:13,to:15,localFrom:1,confirmedAt:now}];
const active=lib=>L.activeLinks(index,lib,links);
const state={enabled:true,since:now};
test('Android payload contains only confirmed ranges, active statuses and current saved progress',()=>{
 const p=L.nativePayload(active([saved]),state,false);
 assert.deepEqual(p,{enabled:true,since:now,links:[{key:D.mappingKey(row),title:'Example',showId:100,season:2,from:13,to:15,localFrom:1,confirmedAt:now,watched:1}]});
 assert.equal(L.nativePayload(active([{...saved,status:'Completed'}]),state,false).links.length,0);
 assert.equal(L.nativePayload(active([]),state,false).links.length,0);
 assert.equal(L.nativePayload(active([{...saved,watched:3}]),state,false).links[0].watched,3);
 assert.equal(L.nativePayload(active([{...saved,watched:'invalid'}]),state,false).links.length,0);
 assert.equal(L.nativePayload(active([saved]),{enabled:false,since:now},false).enabled,false);
 assert.equal(L.nativePayload(active([saved]),state,true).enabled,false);
 assert.equal(L.nativePayload(active([saved]),{enabled:true,since:0},false).enabled,false);
});
test('preview build uses a distinct package and read-only CI, original release workflow untouched',()=>{
 const gradle=fs.readFileSync('android/app/build.gradle','utf8'),workflow=fs.readFileSync('.github/workflows/android-api4-preview.yml','utf8');
 assert.match(gradle,/applicationId 'app.frame.anime'/);
 assert.match(gradle,/frameApi4Preview[\s\S]*applicationId 'app.frame.anime.api4beta'/);
 assert.match(workflow,/contents: read/);assert.match(workflow,/assembleDebug/);assert.doesNotMatch(workflow,/secrets\.|gh release|assembleRelease/);
 assert.match(workflow,/build-frame-preview.sh/);assert.match(workflow,/frame_site/);
});
test('native bridge validates origin and prevents two enabled native providers',()=>{
 const dir='android/app/src/main/java/app/frame/anime/',main=fs.readFileSync(dir+'MainActivity.java','utf8'),job=fs.readFileSync(dir+'FrameTvmazeAlertJob.java','utf8');
 assert.match(main,/configureTVmaze[\s\S]*SITE_HOST[\s\S]*FrameTvmazeAlertJob.configure/);
 assert.match(main,/FrameTvmazeAlertJob.disable[\s\S]*FrameEpisodeAlertJob.configure/);
 assert.match(job,/legacyEnabled\(c\)[\s\S]*disable\(c\)/);
 assert.match(job,/setPersisted\(true\)/);assert.match(job,/setRequiredNetworkType/);assert.match(job,/setInstanceFollowRedirects\(false\)/);
 assert.match(job,/https:\/\/api.tvmaze.com\/shows\//);assert.match(job,/p.getStringSet\("seen"/);
});
