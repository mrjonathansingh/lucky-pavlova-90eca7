'use strict';
const fs=require('node:fs'),path=require('node:path'),D=require('../play-edition/catalog/provider.js');
const fetcher=async url=>fetch(url,{signal:AbortSignal.timeout(12000),headers:{accept:'application/json'}});
(async()=>{
 let failed=0;
 const dir=process.argv[2];
 if(dir){const catalog=JSON.parse(fs.readFileSync(path.join(dir,'catalog.json'),'utf8'));const rows=catalog.rows,idx=D.createIndex(rows);
 console.log('CATALOG',catalog.snapshot,'records',idx.count,'archivedFallback',!!catalog.archivedFallback,'source',catalog.source);
 console.log('CATALOG 2026 entries',rows.filter(r=>r.year===2026).length,'known episode counts',rows.filter(r=>r.episodes).length);
 if(catalog.archivedFallback){console.warn('Current snapshot unavailable; archived fallback only');failed++}
 for(const query of ['Naruto','Demon Slayer','Jujutsu Kaisen','Solo Leveling'])console.log('CATALOG SEARCH',query,idx.search(query,3).map(r=>r.title+' ('+r.year+')').join(' | '));
 }
 const tv=D.makeTVmaze(fetcher);
 for(const q of ['Naruto','Demon Slayer','Jujutsu Kaisen','Solo Leveling']){
  try{const shows=(await tv.find(q)).filter(s=>s.type==='Animation'&&s.language==='Japanese');
   if(!shows.length){console.warn('COVERAGE GAP',q,'no Japanese Animation match');continue}
   const show=shows[0];const episodes=await tv.episodes(show.id,{fresh:true});
   console.log('TVMAZE SAMPLE',q,'candidate',show.name,'show',show.id,'episodes',episodes.length,'dated',episodes.filter(e=>e.airstamp&&Number.isFinite(Date.parse(e.airstamp))).length,'poster',!!show.poster);
   if(!episodes.length)console.warn('COVERAGE GAP',q,'empty episode list');
  }catch(e){failed++;console.error('TVMAZE FAILED',q,e.message)}
  await new Promise(r=>setTimeout(r,600));
 }
 const start=D.dateKey(new Date());let total=0;
 for(let i=0;i<7;i++){const day=D.shiftDate(start,i);const result=await tv.scheduleDay(day,{fresh:true});failed+=result.failed;total+=result.rows.length;console.log('SCHEDULE',day,'Japanese animation listings',result.rows.length,'failed sources',result.failed);await new Promise(r=>setTimeout(r,600))}
 console.log('SEVEN DAY LISTINGS',total,'not a completeness measure');if(failed)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
