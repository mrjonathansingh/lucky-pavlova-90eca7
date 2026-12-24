/* FRAME Play Edition — independent, read-only catalog adapter. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FramePlayCatalog=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const normalize=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function sourceId(url){
 try{const u=new URL(url);if(u.protocol!=='https:')return null;const m=u.pathname.match(/^\/anime\/(\d+)(?:\/|$)/);if(!m)return null;
 if(u.hostname==='myanimelist.net'||u.hostname==='www.myanimelist.net')return 'mal:'+m[1];
 if(u.hostname==='anilist.co'||u.hostname==='www.anilist.co')return 'ani:'+m[1];
 if(u.hostname==='anidb.net')return 'anidb:'+m[1];
 }catch{}return null;
}
function oldId(id){const s=String(id??'');return /^\d+$/.test(s)?'mal:'+s:/^ani-\d+$/.test(s)?'ani:'+s.slice(4):null}
function compact(raw){
 if(!raw||typeof raw.title!=='string'||!raw.title.trim())return null;
 const aliases=[...new Set((Array.isArray(raw.synonyms)?raw.synonyms:[]).filter(v=>typeof v==='string'&&v.trim()&&v.length<=300))];
 const sources=[...new Set((Array.isArray(raw.sources)?raw.sources:[]).filter(v=>typeof v==='string'&&v.startsWith('https://')))];
 const ids=[...new Set(sources.map(sourceId).filter(Boolean))].sort();
 const strings=(a,limit)=>[...new Set((Array.isArray(a)?a:[]).filter(x=>typeof x==='string'&&x.trim()&&x.length<=300))].slice(0,limit);
 const score=raw.score?.arithmeticGeometricMean;
 const duration=raw.duration?.unit==='SECONDS'&&Number.isSafeInteger(raw.duration.value)&&raw.duration.value>0?raw.duration.value:null;
 const relatedIds=[...new Set((Array.isArray(raw.relatedAnime)?raw.relatedAnime:[]).map(sourceId).filter(Boolean))].slice(0,300);
 return {score:typeof score==='number'&&Number.isFinite(score)&&score>=1&&score<=10?score:null,duration,studios:strings(raw.studios,30),relatedIds,title:raw.title.slice(0,300),aliases,type:String(raw.type||'UNKNOWN'),episodes:Number.isSafeInteger(raw.episodes)&&raw.episodes>0?raw.episodes:null,status:String(raw.status||'UNKNOWN'),year:Number.isSafeInteger(raw.animeSeason?.year)?raw.animeSeason.year:null,season:String(raw.animeSeason?.season||''),ids,sources,tags:(Array.isArray(raw.tags)?raw.tags:[]).filter(x=>typeof x==='string').slice(0,60)};
}
function createIndex(rows){
 if(!Array.isArray(rows))throw Error('Invalid catalog');
 const byId=new Map(),entries=[];
 for(const row of rows){
  if(!row||typeof row.title!=='string'||!Array.isArray(row.ids)||!Array.isArray(row.aliases))continue;
  const entry={row,keys:[row.title,...row.aliases].map(normalize).filter(Boolean)};entries.push(entry);
  for(const id of row.ids){const group=byId.get(id)||[];group.push(row);byId.set(id,group)}
 }
 return {count:entries.length,rows:()=>entries.map(e=>e.row),lookupSource(id){const matches=byId.get(id)||[];return matches.length===1?matches[0]:null},lookupLegacy(id){const k=oldId(id),matches=k?byId.get(k)||[]:[];return matches.length===1?{status:'matched',row:matches[0]}:{status:matches.length?'ambiguous':'missing',row:null}},search(query,limit=30){
  const q=normalize(query);if(q.length<2)return [];const words=q.split(' '),found=[];
  for(const e of entries){let score=0;for(const k of e.keys){if(k===q)score=Math.max(score,100);else if(k.startsWith(q))score=Math.max(score,80);else if(k.includes(q))score=Math.max(score,60);else if(words.every(w=>k.includes(w)))score=Math.max(score,40)}if(score)found.push({row:e.row,score})}
  return found.sort((a,b)=>b.score-a.score||a.row.title.localeCompare(b.row.title)||(a.row.year||0)-(b.row.year||0)).slice(0,Math.max(1,Math.min(100,limit))).map(x=>x.row)
 }};
}
// Direct TVmaze CDN only; never fetch arbitrary image URLs or rehost posters.
function posterURL(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='static.tvmaze.com'&&!u.port&&!u.username&&!u.password&&u.pathname.startsWith('/uploads/images/')?u.href:null}catch{return null}}
// Preview-only exact cover references, never a license grant or release asset.
function previewCoverURL(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.port||u.username||u.password)return null;
 const allowed={'cdn.myanimelist.net':/^\/images\/anime\//,'s4.anilist.co':/^\/file\/anilistcdn\/media\/anime\//,'media.kitsu.io':/^\/anime\/poster_images\//};
 return allowed[u.hostname]?.test(u.pathname)&&/\.(?:jpg|jpeg|png|webp)$/i.test(u.pathname)?u.href:null
}catch{return null}}
function coverKey(row){return JSON.stringify([row.title,row.year,row.type,row.ids])}
function coverReference(raw,row){
 const thumb=previewCoverURL(raw.thumbnail),full=previewCoverURL(raw.picture),poster=thumb||full;
 return poster&&row?{key:coverKey(row),poster,host:new URL(poster).hostname,...(full&&full!==poster?{full}: {})}:null;
}
function mapShows(data){if(!Array.isArray(data))throw Error('Invalid show response');return data.filter(x=>Number.isSafeInteger(x?.show?.id)).slice(0,15).map(x=>({id:x.show.id,name:x.show.name,year:String(x.show.premiered||'').slice(0,4),type:x.show.type,language:x.show.language,poster:posterURL(x.show.image?.medium||x.show.image?.original),network:x.show.network?.name||x.show.webChannel?.name||'',source:'https://www.tvmaze.com/shows/'+x.show.id}))}
function matchPoster(row,shows){
 if(!row||!['TV','ONA'].includes(row.type)||!row.year||!Array.isArray(shows))return null;
 const titles=new Set([row.title,...row.aliases].map(normalize));
 const candidates=shows.filter(s=>s.poster&&posterURL(s.poster)&&titles.has(normalize(s.name))&&Number(s.year)===row.year&&s.type==='Animation'&&s.language==='Japanese');
 const unique=[...new Map(candidates.map(s=>[s.id,s])).values()];
 return unique.length===1?unique[0]:null;
}
// Calendar days are provider listing dates, not local-midnight UTC conversions.
function dateKey(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function shiftDate(key,days){if(!/^\d{4}-\d{2}-\d{2}$/.test(key))throw Error('Invalid calendar date');const d=new Date(key+'T12:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==key)throw Error('Invalid calendar date');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
function scheduleRows(data,listingDate){
 if(!Array.isArray(data))throw Error('Invalid schedule response');
 return data.flatMap(e=>{
  const s=e?.show||e?._embedded?.show;
  if(!s||s.type!=='Animation'||s.language!=='Japanese'||!Number.isSafeInteger(s.id)||!Number.isSafeInteger(e.id)||!Number.isSafeInteger(e.season)||!Number.isSafeInteger(e.number)||typeof s.name!=='string')return [];
  return [{id:e.id,showId:s.id,title:s.name,season:e.season,number:e.number,name:String(e.name||''),airdate:listingDate,airstamp:typeof e.airstamp==='string'&&Number.isFinite(Date.parse(e.airstamp))?e.airstamp:null,poster:posterURL(s.image?.medium||s.image?.original),network:s.network?.name||s.webChannel?.name||'',source:'https://www.tvmaze.com/episodes/'+e.id}];
 });
}
function mergeSchedule(rows){const byId=new Map();for(const row of rows){const prev=byId.get(row.id);if(!prev||(!prev.airstamp&&row.airstamp))byId.set(row.id,row)}return [...byId.values()].sort((a,b)=>a.airdate.localeCompare(b.airdate)||(a.airstamp||'~').localeCompare(b.airstamp||'~')||a.title.localeCompare(b.title)||a.number-b.number)}
// Confirmed crosswalks use exact catalog identity, not fuzzy franchise titles.
const mappingKey=row=>Array.isArray(row?.ids)&&row.ids.length?JSON.stringify([...new Set(row.ids)].sort()):null;
const positive=n=>Number.isSafeInteger(n)&&n>0;
function validMapping(m){return !!m&&typeof m.key==='string'&&m.key.length<1000&&typeof m.title==='string'&&m.title.length<=300&&positive(m.showId)&&positive(m.season)&&positive(m.from)&&positive(m.to)&&positive(m.localFrom)&&m.to>=m.from&&m.to-m.from<10000&&m.localFrom+m.to-m.from<=10000}
function overlap(a,b,c,d){return a<=d&&c<=b}
function addMapping(existing,row,show,range){
 const key=mappingKey(row);
 if(!key||!['TV','ONA'].includes(row.type))throw Error('Only identified TV and ONA catalog entries can be linked.');
 if(!show||show.type!=='Animation'||show.language!=='Japanese')throw Error('Choose a Japanese animation series.');
 const m={key,title:row.title,showId:show.id,season:range.season,from:range.from,to:range.to,localFrom:range.localFrom};
 if(!validMapping(m))throw Error('Enter a valid positive episode range.');
 const last=m.localFrom+m.to-m.from;
 if(positive(row.episodes)&&last>row.episodes)throw Error('Range exceeds this catalog entry’s episode count.');
 const list=existing.filter(validMapping);
 if(list.some(x=>x.showId===m.showId&&x.season===m.season&&overlap(x.from,x.to,m.from,m.to)))throw Error('TVmaze episode range is already linked. Remove the conflicting link first.');
 if(list.some(x=>x.key===key&&overlap(x.localFrom,x.localFrom+x.to-x.from,m.localFrom,last)))throw Error('Catalog episode range overlaps an existing link.');
 return [...list,m];
}
function mapEpisode(e,mappings){const matches=mappings.filter(m=>validMapping(m)&&m.showId===e.showId&&m.season===e.season&&e.number>=m.from&&e.number<=m.to);if(matches.length!==1)return null;const m=matches[0];return {key:m.key,title:m.title,episode:m.localFrom+e.number-m.from}}
function suggestRange(row,show,episodes){
 if(!mappingKey(row)||!positive(row.episodes)||!row.year||!Array.isArray(episodes)||!['TV','ONA'].includes(row.type)||show?.type!=='Animation'||show.language!=='Japanese')return null;
 // Suggest only a complete, unique season with contiguous 1-based numbering,
 // exact title/alias and matching start year. A human must still confirm.
 if(!new Set([row.title,...row.aliases].map(normalize)).has(normalize(show.name)))return null;
 const seasons=[...new Set(episodes.map(e=>e.season))],matches=[];
 for(const season of seasons){if(!positive(season))continue;const list=episodes.filter(e=>e.season===season).sort((a,b)=>a.number-b.number);
  if(list.length===row.episodes&&list.every((e,i)=>e.number===i+1)&&Number(String(list[0].airdate||'').slice(0,4))===row.year)matches.push({season,from:1,to:list.length,localFrom:1});
 }
 return matches.length===1?matches[0]:null;
}
// Alert eligibility is separate from schedule listing; never infer release
// from an undated episode, ambiguous mapping, or a future timestamp.
const ALERT_WINDOW=48*60*60*1000;
function validWatch(w){return !!w&&typeof w.key==='string'&&w.key.length<1000&&Number.isSafeInteger(w.watched)&&w.watched>=0&&w.watched<=10000&&Number.isSafeInteger(w.since)&&w.since>0}
function alertCandidates(episodes,mappings,watches,seen,now){
 const found=new Map(),known=new Set(seen);
 for(const e of episodes){
  if(!positive(e?.id)||!positive(e.showId)||!positive(e.season)||!positive(e.number)||typeof e.airstamp!=='string')continue;
  const time=Date.parse(e.airstamp);if(!Number.isFinite(time)||time>now||time<now-ALERT_WINDOW)continue;
  const mapped=mapEpisode(e,mappings);if(!mapped)continue;
  const watch=watches.find(w=>validWatch(w)&&w.key===mapped.key);
  if(!watch||time<=watch.since||mapped.episode<=watch.watched)continue;
  const id=JSON.stringify([mapped.key,mapped.episode]);if(known.has(id)||found.has(id))continue;
  found.set(id,{id,key:mapped.key,title:mapped.title,episode:mapped.episode,time,providerId:e.id});
 }
 return [...found.values()].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));
}
async function checkAlerts(tv,mappings,watches,{cancelled=()=>false,onProgress=()=>{},pause=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const active=new Set(watches.filter(validWatch).map(w=>w.key));
 const ids=[...new Set(mappings.filter(m=>validMapping(m)&&active.has(m.key)).map(m=>m.showId))];
 const rows=[];let failed=0;
 for(let i=0;i<ids.length;i++){
  if(cancelled())return null;
  try{const episodes=await tv.episodes(ids[i],{fresh:true});if(!Array.isArray(episodes))throw Error('Invalid episode list');rows.push(...episodes.map(e=>({...e,showId:ids[i]})))}catch{failed++}
  if(cancelled())return null;onProgress(i+1,ids.length);
  if(i<ids.length-1)await pause(550);
 }
 return {rows,failed,total:ids.length};
}
// Migrate by original ID only; never guess from a title. Keep unmatched
// and duplicate aliases as separate legacy entries until user review.
function importBackup(payload,index,previous=null){
 const migrated=payload?.app==='FRAME Play Edition'&&payload.version===1&&Array.isArray(payload.entries)&&Array.isArray(payload.originalBackups);
 if(migrated){const originalBackups=payload.originalBackups.filter(x=>x?.app==='FRAME'&&Array.isArray(x.library)).slice(-3);const state=importBackup({app:'FRAME',version:3,library:payload.entries},index,previous);return {...state,originals:[...(previous?.originals||[]),...originalBackups].slice(-3)}}
 if(!payload||payload.app!=='FRAME'||!Array.isArray(payload.library))throw Error('Not a FRAME backup');
 if(payload.library.length>10000)throw Error('Backup contains too many entries');
 const entries=new Map(),progress=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(999999,Math.floor(Number(v)))):0;
 const add=(item)=>{if(!item||typeof item.title!=='string'||!item.title.trim()||item.id==null)return;
  const id=String(item.id);if(!/^(?:ani-)?[1-9]\d{0,9}$/.test(id))return;
  const watched=progress(item.watched),old=entries.get(id);
  if(old){if(watched>old.watched){old.watched=watched;old.status=String(item.status||old.status)}return}
  const result=index?.lookupLegacy(id)||{status:'missing',row:null},row=result.row;
  entries.set(id,{id,title:item.title.slice(0,300),watched,total:Number.isSafeInteger(item.total)&&item.total>0?item.total:null,status:String(item.status||'Plan to Watch').slice(0,40),match:result.status,key:row?mappingKey(row):null,catalogTitle:row?.title||null});
 };
 for(const item of previous?.entries||[])add(item);for(const item of payload.library)add(item);
 const rows=[...entries.values()],counts=new Map();
 for(const e of rows)if(e.key)counts.set(e.key,(counts.get(e.key)||0)+1);
 for(const e of rows)if(e.key&&counts.get(e.key)>1)e.match='duplicate-alias';
 // Preserve original backups verbatim, including Hunter data/unknown fields.
 // Bound history; the user can export the complete current working package.
 const originals=[...(previous?.originals||[]),payload].slice(-3);
 return {version:1,entries:rows,originals};
}
function updateProgress(state,id,watched,status){
 if(!Number.isSafeInteger(watched)||watched<0||watched>999999)throw Error('Invalid watched count');
 if(!state.entries.some(e=>e.id===id))throw Error('Entry missing');
 return {...state,entries:state.entries.map(e=>e.id===id?{...e,watched,status:String(status||e.status)}:e)};
}
function libraryWatched(state,key){const entries=(state?.entries||[]).filter(e=>e.key===key&&e.match==='matched');return entries.length===1?entries[0].watched:null}
function exportMigration(state){return {app:'FRAME Play Edition',version:1,exportedAt:new Date().toISOString(),entries:state.entries,originalBackups:state.originals}}
function makeTVmaze(fetcher){
 const cache=new Map();async function get(path,{fresh=false}={}){
  const url='https://api.tvmaze.com'+path;const hit=cache.get(url);if(!fresh&&hit&&Date.now()-hit.time<15*60000)return hit.data;
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),9000);
  try{const r=await fetcher(url,{signal:c.signal,credentials:'omit'});if(r.status===429)throw Error('TVmaze rate limit — try again later.');if(!r.ok)throw Error('TVmaze unavailable ('+r.status+')');const data=await r.json();if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(url,{time:Date.now(),data});return data}finally{clearTimeout(timer)}
 }
 return {async find(title){const q=String(title||'').trim().slice(0,200);if(q.length<2)return [];const data=await get('/search/shows?q='+encodeURIComponent(q));return mapShows(data)},async episodes(id,{fresh=false}={}){
  if(!Number.isSafeInteger(id)||id<=0)throw Error('Choose a TVmaze show first');
  const data=await get('/shows/'+id+'/episodes',{fresh});if(!Array.isArray(data))throw Error('Invalid episode response');
  return data.filter(e=>Number.isSafeInteger(e?.id)&&Number.isSafeInteger(e.season)&&Number.isSafeInteger(e.number)).map(e=>({id:e.id,season:e.season,number:e.number,name:String(e.name||''),airdate:e.airdate||null,airstamp:e.airstamp||null,source:'https://www.tvmaze.com/episodes/'+e.id}))
 },async scheduleDay(day,{fresh=false}={}){
  shiftDate(day,0);
  const paths=['/schedule?country=JP&date='+day,'/schedule/web?date='+day];
  const results=await Promise.allSettled(paths.map(p=>get(p,{fresh}).then(data=>scheduleRows(data,day))));
  return {rows:mergeSchedule(results.flatMap(r=>r.status==='fulfilled'?r.value:[])),failed:results.filter(r=>r.status==='rejected').length};
 },async scheduleWeek(start,{fresh=false,onDay=()=>{},cancelled=()=>false}={}){
  const days=[],rows=[];let failed=0;
  for(let i=0;i<7;i++){if(cancelled())return null;const day=shiftDate(start,i);
   const result=await this.scheduleDay(day,{fresh});if(cancelled())return null;
   days.push({day,failed:result.failed,count:result.rows.length});rows.push(...result.rows);failed+=result.failed;onDay(i+1,7);
   if(i<6)await new Promise(r=>setTimeout(r,550));
  }
  return {start,end:shiftDate(start,6),days,rows:mergeSchedule(rows),failed};
 }};
}
return {normalize,sourceId,oldId,compact,createIndex,makeTVmaze,posterURL,mapShows,matchPoster,previewCoverURL,coverKey,coverReference,dateKey,shiftDate,scheduleRows,mergeSchedule,mappingKey,validMapping,addMapping,mapEpisode,suggestRange,validWatch,alertCandidates,checkAlerts,importBackup,updateProgress,libraryWatched,exportMigration};
});
