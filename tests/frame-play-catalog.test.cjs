'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),D=require('../play-edition/catalog/provider.js');
const rows=[{title:'Naruto',synonyms:['NARUTO ナルト'],type:'TV',episodes:220,status:'FINISHED',sources:['https://myanimelist.net/anime/20/Naruto','https://anilist.co/anime/20'],picture:'https://unlicensed.example/image.jpg'},{title:'Naruto: Shippuden',synonyms:['Naruto Shippuuden'],episodes:500,sources:['https://myanimelist.net/anime/1735']},{title:'Example',sources:['https://anilist.co/anime/99']},{title:'Other example',sources:['https://anilist.co/anime/99']}].map(D.compact);
test('independent catalog searches aliases and retains separate seasons without copying image URLs',()=>{const i=D.createIndex(rows);assert.equal(i.search('naruto')[0].title,'Naruto');assert.equal(i.search('shippuuden')[0].title,'Naruto: Shippuden');assert.equal(rows[0].episodes,220);assert.equal(rows[0].picture,undefined);assert.equal(i.search('missing').length,0)});
test('legacy IDs are read-only cross-references and ambiguous records do not silently merge',()=>{const i=D.createIndex(rows);assert.equal(i.lookupLegacy('20').row.title,'Naruto');assert.equal(i.lookupLegacy('ani-20').row.title,'Naruto');assert.equal(i.lookupLegacy('ani-99').status,'ambiguous');assert.equal(i.lookupLegacy('unknown').status,'missing');assert.equal(D.sourceId('https://anilist.co.evil.example/anime/20'),null)});
test('TVmaze uses explicit show IDs and no AniList or artwork endpoints',async()=>{const urls=[];const tv=D.makeTVmaze(async url=>{urls.push(url);return {ok:true,json:async()=>url.includes('/search/')?[{show:{id:42,name:'Example',premiered:'2020-01-01',type:'Animation'}}]:[{id:11,season:1,number:1,name:'Episode',airdate:'2020-01-01'},{id:12,season:1,number:null,name:'Special'}]}});const found=await tv.find('a & b');assert.equal(found[0].id,42);const ep=await tv.episodes(found[0].id);assert.equal(ep.length,1);assert.equal(ep[0].number,1);assert.equal(ep[0].source,'https://www.tvmaze.com/episodes/11');await tv.episodes(42);assert.equal(urls.length,2);assert.ok(urls.every(u=>u.startsWith('https://api.tvmaze.com/')));assert.ok(urls[0].includes('a%20%26%20b'));await assert.rejects(tv.episodes('42'))});
test('TVmaze failures are explicit rather than fabricated episode data',async()=>{const tv=D.makeTVmaze(async()=>({ok:false,status:429}));await assert.rejects(tv.find('Naruto'),/rate limit/)});

test('catalog input stays editable and queued query renders after asynchronous load',async()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const html=fs.readFileSync(path.join(__dirname,'../play-edition/catalog/index.html'),'utf8');
 assert.doesNotMatch(html.match(/<input[^>]+id="search"[^>]*>/)[0],/\bdisabled\b/);
 const make=()=>({value:'',textContent:'',children:[],hidden:false,replaceChildren(){this.children=[];this.textContent=''},append(...a){this.children.push(...a)},addEventListener(k,f){this[k]=f}});
 const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)};
 let deliver;const response=new Promise(r=>deliver=r),context={window:{FramePlayCatalog:D},document:{getElementById:get,createElement:make},fetch:()=>response,AbortController,setTimeout,clearTimeout};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../play-edition/catalog/ui.js'),'utf8'),context);
 get('search').value='Naruto';get('search').input();assert.match(get('results').textContent,/appear automatically/);
 deliver({ok:true,json:async()=>({snapshot:'test',rows})});await new Promise(r=>setImmediate(r));
 assert.equal(get('search').value,'Naruto');assert.ok(get('results').children.length>0);assert.match(get('status').textContent,/entries loaded/);
});

test('TVmaze poster URL permits only direct HTTPS CDN paths and retains source credit',async()=>{
 const tv=D.makeTVmaze(async()=>({ok:true,json:async()=>[{show:{id:42,name:'Example',image:{medium:'https://static.tvmaze.com/uploads/images/medium_portrait/1/2.jpg'},network:{name:'Example network'}}},{show:{id:43,name:'Other',image:{medium:'https://evil.example/image.jpg'}}}]}));
 const s=await tv.find('Example');assert.equal(s[0].poster,'https://static.tvmaze.com/uploads/images/medium_portrait/1/2.jpg');assert.equal(s[0].network,'Example network');assert.equal(s[1].poster,null);assert.equal(D.posterURL('http://static.tvmaze.com/uploads/images/a.jpg'),null);
});

test('automatic posters require exact alias, Japanese animation and matching release year',()=>{
 const row={title:'Kimetsu no Yaiba',aliases:['Demon Slayer'],type:'TV',year:2019};
 const show={id:1,name:'Demon Slayer',year:'2019',type:'Animation',language:'Japanese',poster:'https://static.tvmaze.com/uploads/images/medium_portrait/1/2.jpg'};
 assert.equal(D.matchPoster(row,[show]),show);
 assert.equal(D.matchPoster({...row,year:2023},[show]),null);
 assert.equal(D.matchPoster({...row,type:'MOVIE'},[show]),null);
 assert.equal(D.matchPoster(row,[{...show,language:'English'}]),null);
 assert.equal(D.matchPoster(row,[show,{...show,id:2}]),null);
 assert.equal(D.matchPoster(row,[show,show]),show);
});

test('preview references match the exact catalog row, exclude untrusted URL hosts and do not alter catalog records',()=>{
 const raw={title:'Example',type:'MOVIE',animeSeason:{year:2022},sources:['https://myanimelist.net/anime/100'],thumbnail:'https://cdn.myanimelist.net/images/anime/10/20t.jpg'};
 const row=D.compact(raw),ref=D.coverReference(raw,row);assert.equal(ref.key,D.coverKey(row));assert.equal(ref.host,'cdn.myanimelist.net');assert.equal(ref.poster,raw.thumbnail);assert.equal(row.thumbnail,undefined);
 assert.notEqual(ref.key,D.coverKey({...row,year:2023}));assert.equal(D.previewCoverURL('https://cdn.myanimelist.net.evil.com/images/anime/10/20.jpg'),null);assert.equal(D.previewCoverURL('https://cdn.myanimelist.net/images/user/10.jpg'),null);
 assert.equal(D.previewCoverURL('https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/example.jpg'),'https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/example.jpg');
});

test('schedule dates handle month rollover and preserve provider listing day',()=>{
 assert.equal(D.shiftDate('2026-12-29',7),'2027-01-05');assert.throws(()=>D.shiftDate('2026-02-30',0));
 const s={id:1,name:'Anime',type:'Animation',language:'Japanese'},e={id:3,season:2,number:1,airstamp:'2026-12-09T01:00:00+09:00',_embedded:{show:s}};
 const rows=D.scheduleRows([e,{...e,id:4,_embedded:{show:{...s,language:'English'}}},{...e,id:5,number:null}], '2026-12-08');
 assert.equal(rows.length,1);assert.equal(rows[0].airdate,'2026-12-08');assert.equal(rows[0].season,2);assert.equal(rows[0].airstamp,e.airstamp);
 assert.equal(D.mergeSchedule([...rows,...rows]).length,1);assert.equal(D.scheduleRows([{...e,airstamp:null}],'2026-12-08')[0].airstamp,null);
});
test('Japan TV and worldwide web schedule deduplicate and disclose partial failures',async()=>{
 const urls=[],show={id:1,name:'Anime',type:'Animation',language:'Japanese'},episode={id:3,season:1,number:2,show};
 const tv=D.makeTVmaze(async url=>{urls.push(url);return {ok:true,json:async()=>url.includes('/web?')?[{...episode,show:undefined,_embedded:{show}}]:[episode]}});
 const result=await tv.scheduleDay('2026-12-08');assert.equal(result.rows.length,1);assert.equal(result.failed,0);assert.ok(urls.some(u=>u.includes('/schedule?country=JP&date=')));assert.ok(urls.some(u=>u.includes('/schedule/web?date=')));
 const partial=D.makeTVmaze(async url=>url.includes('/web?')?{ok:false,status:503}:{ok:true,json:async()=>[episode]});
 const p=await partial.scheduleDay('2026-12-08');assert.equal(p.rows.length,1);assert.equal(p.failed,1);
 const cancelled=await tv.scheduleWeek('2026-12-08',{cancelled:()=>true});assert.equal(cancelled,null);
});

test('confirmed ranges translate split seasons and reject overlap without mutating old links',()=>{
 const row={title:'Anime Part 2',ids:['mal:123'],type:'TV',episodes:12},show={id:42,name:'Anime',type:'Animation',language:'Japanese'};
 const original=[];let links=D.addMapping(original,row,show,{season:2,from:13,to:18,localFrom:1});
 links=D.addMapping(links,row,show,{season:2,from:19,to:24,localFrom:7});
 assert.equal(original.length,0);assert.equal(D.mapEpisode({showId:42,season:2,number:19},links).episode,7);
 assert.equal(D.mapEpisode({showId:42,season:2,number:12},links),null);
 assert.equal(D.mapEpisode({showId:42,season:1,number:19},links),null);
 assert.throws(()=>D.addMapping(links,row,show,{season:2,from:24,to:24,localFrom:12}),/already linked/);
 assert.throws(()=>D.addMapping(links,row,show,{season:3,from:1,to:2,localFrom:12}),/exceeds/);
 assert.throws(()=>D.addMapping(links,row,show,{season:3,from:1,to:2,localFrom:1}),/overlaps/);
 assert.equal(D.mapEpisode({showId:42,season:2,number:13},[links[0],links[0]]),null);
});
test('season suggestions are conservative and require unique complete matching season',()=>{
 const row={title:'Example',aliases:['Alternate'],ids:['mal:4'],type:'TV',year:2024,episodes:2},show={id:1,name:'Alternate',type:'Animation',language:'Japanese'};
 const e=[{season:2,number:1,airdate:'2024-04-01'},{season:2,number:2,airdate:'2024-04-08'}];
 assert.deepEqual(D.suggestRange(row,show,e),{season:2,from:1,to:2,localFrom:1});
 assert.equal(D.suggestRange(row,show,[e[0]]),null);assert.equal(D.suggestRange(row,show,[...e,...e.map(x=>({...x,season:3}))]),null);
 assert.equal(D.suggestRange({...row,year:2023},show,e),null);assert.equal(D.suggestRange({...row,ids:[]},show,e),null);
});

test('episode alerts require confirmed mapping, opt-in timestamp, known aired time and unwatched episode',()=>{
 const now=Date.parse('2026-12-08T20:00:00Z'),row={title:'Part Two',ids:['mal:8'],type:'TV',episodes:12},show={id:42,type:'Animation',language:'Japanese'};
 const links=D.addMapping([],row,show,{season:2,from:13,to:24,localFrom:1}),key=D.mappingKey(row),w=[{key,watched:1,since:now-3600000}];
 const e={id:101,showId:42,season:2,number:14,airstamp:new Date(now-60000).toISOString()};
 const found=D.alertCandidates([e,e,{...e,id:102,number:13},{...e,id:103,number:15,airstamp:null},{...e,id:104,number:16,airstamp:new Date(now+1).toISOString()},{...e,id:105,number:17,airstamp:new Date(now-7200000).toISOString()},{...e,id:106,season:1}],links,w,[],now);
 assert.equal(found.length,1);assert.equal(found[0].episode,2);assert.equal(D.alertCandidates([e],links,w,[found[0].id],now).length,0);
 assert.equal(D.alertCandidates([e],links,[],[],now).length,0);assert.equal(D.alertCandidates([e],[...links,...links],w,[],now).length,0);
 assert.equal(D.alertCandidates([e],links,[{...w[0],watched:2}],[],now).length,0);
});
test('alert polling requests each subscribed show once and retains partial success',async()=>{
 const row={title:'Part',ids:['mal:8'],type:'TV',episodes:12},show={id:42,type:'Animation',language:'Japanese'},other={...show,id:43};
 let links=D.addMapping([],row,show,{season:2,from:13,to:18,localFrom:1});links=D.addMapping(links,row,show,{season:2,from:19,to:24,localFrom:7});
 const second={...row,ids:['mal:9']};links=D.addMapping(links,second,other,{season:1,from:1,to:12,localFrom:1});
 const calls=[],tv={episodes:async(id,options)=>{calls.push([id,options.fresh]);if(id===43)throw Error('offline');return [{id:1,season:2,number:13}]}};
 const watches=[row,second].map(r=>({key:D.mappingKey(r),watched:0,since:1}));
 const result=await D.checkAlerts(tv,links,watches,{pause:async()=>{}});assert.deepEqual(calls,[[42,true],[43,true]]);assert.equal(result.failed,1);assert.equal(result.rows[0].showId,42);
 assert.equal(await D.checkAlerts(tv,links,watches,{cancelled:()=>true}),null);
});

test('backup migration preserves original fields, exact matches, unmatched entries and forward progress',()=>{
 const i=D.createIndex(rows),payload={app:'FRAME',version:3,library:[{id:'20',title:'Naruto',watched:10,total:220,status:'Watching'},{id:'999',title:'Unmatched',watched:4}],hunter:{seriesNotes:{x:'private'},shelves:[{name:'Favorites'}]},metadata:{x:1}};
 const state=D.importBackup(payload,i);assert.equal(state.entries.length,2);assert.equal(state.entries[0].match,'matched');assert.equal(state.entries[1].match,'missing');
 assert.deepEqual(state.originals[0].hunter,payload.hunter);assert.deepEqual(D.exportMigration(state).originalBackups[0].metadata,payload.metadata);
 const changed=D.updateProgress(state,'20',12,'Watching');const older=D.importBackup(payload,i,changed);assert.equal(older.entries[0].watched,12);assert.equal(state.entries[0].watched,10);
 assert.equal(D.libraryWatched(changed,D.mappingKey(rows[0])),12);
 const dupe=D.importBackup({...payload,library:[...payload.library,{id:'ani-20',title:'Naruto',watched:20}]},i);assert.equal(dupe.entries[0].match,'duplicate-alias');assert.equal(D.libraryWatched(dupe,D.mappingKey(rows[0])),null);
 assert.throws(()=>D.importBackup({app:'other',library:[]},i));assert.throws(()=>D.updateProgress(state,'20',-1,'Watching'));
});

test('native Play lab is separate from beta alert job and release packaging remains guarded',()=>{
 const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const native=read('android/app/src/main/java/app/frame/anime/FramePlayAlertJob.java'),main=read('android/app/src/main/java/app/frame/anime/MainActivity.java');
 assert.match(native,/https:\/\/api\.tvmaze\.com\/shows\//);assert.doesNotMatch(native,/graphql\.anilist/);
 assert.match(native,/matched!=1/);assert.match(native,/aired<=watch\.getLong/);assert.match(native,/seen\.contains/);assert.match(main,/FRAMEPlayAlerts/);assert.match(main,/jobs\.cancel\(13401\)/);
 assert.match(read('android/app/build.gradle'),/Play Edition release blocked/);
 assert.match(read('.github/workflows/frame-play-native-check.yml'),/cmdline-tools\/latest\/bin\/sdkmanager/);
});

test('migration export reimports exact progress and preserved original metadata',()=>{
 const i=D.createIndex(rows),raw={app:'FRAME',version:3,library:[{id:'20',title:'Naruto',watched:3}],hunter:{seasonRatings:{'20':{value:9}}}};
 const state=D.updateProgress(D.importBackup(raw,i),'20',7,'Watching');
 const restored=D.importBackup(D.exportMigration(state),i);
 assert.equal(restored.entries[0].watched,7);assert.deepEqual(restored.originals[0].hunter,raw.hunter);
});

test('catalog build pins recent source hashes and explicitly labels archived fallback',()=>{
 const fs=require('node:fs'),path=require('node:path');const source=fs.readFileSync(path.join(__dirname,'../tools/build-play-catalog.cjs'),'utf8');
 assert.match(source,/tag:'2026-49'/);assert.match(source,/c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd/);assert.match(source,/Pinned release checksum mismatch/);assert.match(source,/archivedFallback/);assert.match(source,/rows\.length<30000/);
});
