'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../play-integration/provider.js'),P=require('../play-integration/private-cards-1541.js');
const cover='https://cdn.myanimelist.net/images/anime/1/2.jpg';
const alternate='https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/123.jpg';
const make=(title,id,year=2026)=>({title,sources:['https://myanimelist.net/anime/'+id],type:'TV',episodes:12,animeSeason:{year,season:'WINTER'},tags:[],thumbnail:cover,picture:alternate});
test('private references key the exact record, including title, format, year, episodes, and source IDs',()=>{
 const season1=make('Example',1,2025),season2=make('Example 2nd Season',2,2026);
 const rows=[D.compact(season1),D.compact(season2)];
 assert.notEqual(P.key(rows[0]),P.key(rows[1]));
 const references=P.makeReferences(D,rows,[season1,season2]);
 assert.equal(references.length,2);
 const map=P.parseReferences(D,{sourceSHA256:'pin',references},'pin');
 const index=D.createIndex(rows),S={toItem:()=>({})};
 assert.equal(P.lookup(S,index,map,'2').row.title,'Example 2nd Season');
 assert.deepEqual(P.lookup(S,index,map,'2').urls,[cover,alternate]);
 assert.equal(P.lookup(S,index,map,'3'),null);
 assert.equal(P.lookup({toItem:()=>null},index,map,'2'),null);
});
test('duplicates, ambiguous records, wrong source host and digest never supply a guessed poster',()=>{
 const raw=make('Example',1),row=D.compact(raw);
 assert.deepEqual(P.makeReferences(D,[row],[raw,raw]),[]);
 assert.deepEqual(P.makeReferences(D,[row,row],[raw]),[]);
 const bad={...raw,thumbnail:'https://evil.example/cover.jpg',picture:'https://cdn.myanimelist.net/private.jpg'};
 assert.deepEqual(P.makeReferences(D,[row],[bad]),[]);
 const ref={key:P.key(row),poster:cover,full:alternate};
 assert.equal(P.parseReferences(D,{sourceSHA256:'pin',references:[ref,ref]},'pin').size,0);
 assert.throws(()=>P.parseReferences(D,{sourceSHA256:'other',references:[ref]},'pin'));
 assert.equal(P.lookup({toItem:()=>({})},D.createIndex([row,row]),new Map(),'1'),null);
});
test('season, year and provider attribution remain distinct',()=>{
 assert.equal(P.dateLabel({year:2026,season:'WINTER'}),'Winter 2026');
 assert.equal(P.dateLabel({year:2025,season:'UNDEFINED'}),'2025');
 assert.equal(P.dateLabel({year:null}),'Release year unavailable');
 assert.equal(P.sourceName(cover),'MyAnimeList');
 assert.equal(P.sourceName(alternate),'AniList');
});
