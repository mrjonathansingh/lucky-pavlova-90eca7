'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),D=require('../play-integration/provider.js'),S=require('../play-integration/search.js');
const row=(title,ids,tags=[])=>({title,ids,tags,aliases:[],type:'TV',episodes:12,status:'FINISHED',year:2026});
test('native search uses stable exact IDs; ambiguous or missing IDs and explicit tags excluded',()=>{
 const a=row('Example One',['mal:1','ani:42']),b=row('Example Two',['ani:52']),c=row('Example Duplicate',['mal:99']),d=row('Example Duplicate Two',['mal:99']),e=row('Example Explicit',['mal:100'],['Hentai']),f=row('Example No ID',[]);
 const index=D.createIndex([a,b,c,d,e,f]),results=S.searchPage(index,'Example',1);
 assert.deepEqual(results.map(x=>x.mal_id).sort(),['1','ani-52']);assert.equal(results[0].frameIndependent,true);assert.deepEqual(results[0].images,{});
});
test('preview cover must match exact source record and allowed host',()=>{
 const a=row('Example',['mal:1']),idx=D.createIndex([a]);
 assert.deepEqual(S.toItem(a,idx,new Map([[D.coverKey(a),'https://evil.test/example.png']])).images,{});
 assert.equal(S.toItem(a,idx,new Map([[D.coverKey(a),'https://cdn.myanimelist.net/images/anime/1/1.jpg']])).images.webp.image_url,'https://cdn.myanimelist.net/images/anime/1/1.jpg');
});
test('search page results are distinct and bounded',()=>{
 const rows=Array.from({length:60},(_,i)=>row('Example '+String(i).padStart(3,'0'),['mal:'+(i+1)])),idx=D.createIndex(rows),a=S.searchPage(idx,'Example',1),b=S.searchPage(idx,'Example',2);
 assert.equal(a.length,25);assert.equal(b.length,25);assert.equal(new Set([...a,...b].map(x=>x.mal_id)).size,50);assert.deepEqual(S.searchPage(idx,'Example',5),[]);
});
