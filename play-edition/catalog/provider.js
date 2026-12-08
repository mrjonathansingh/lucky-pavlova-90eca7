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
 return {title:raw.title.slice(0,300),aliases,type:String(raw.type||'UNKNOWN'),episodes:Number.isSafeInteger(raw.episodes)&&raw.episodes>0?raw.episodes:null,status:String(raw.status||'UNKNOWN'),year:Number.isSafeInteger(raw.animeSeason?.year)?raw.animeSeason.year:null,season:String(raw.animeSeason?.season||''),ids,sources,tags:(Array.isArray(raw.tags)?raw.tags:[]).filter(x=>typeof x==='string').slice(0,60)};
}
function createIndex(rows){
 if(!Array.isArray(rows))throw Error('Invalid catalog');
 const byId=new Map(),entries=[];
 for(const row of rows){
  if(!row||typeof row.title!=='string'||!Array.isArray(row.ids)||!Array.isArray(row.aliases))continue;
  const entry={row,keys:[row.title,...row.aliases].map(normalize).filter(Boolean)};entries.push(entry);
  for(const id of row.ids){const group=byId.get(id)||[];group.push(row);byId.set(id,group)}
 }
 return {count:entries.length,lookupLegacy(id){const k=oldId(id),matches=k?byId.get(k)||[]:[];return matches.length===1?{status:'matched',row:matches[0]}:{status:matches.length?'ambiguous':'missing',row:null}},search(query,limit=30){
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
function coverReference(raw,row){const poster=previewCoverURL(raw.thumbnail)||previewCoverURL(raw.picture);return poster&&row?{key:coverKey(row),poster,host:new URL(poster).hostname}:null}
function mapShows(data){if(!Array.isArray(data))throw Error('Invalid show response');return data.filter(x=>Number.isSafeInteger(x?.show?.id)).slice(0,15).map(x=>({id:x.show.id,name:x.show.name,year:String(x.show.premiered||'').slice(0,4),type:x.show.type,language:x.show.language,poster:posterURL(x.show.image?.medium||x.show.image?.original),network:x.show.network?.name||x.show.webChannel?.name||'',source:'https://www.tvmaze.com/shows/'+x.show.id}))}
function matchPoster(row,shows){
 if(!row||!['TV','ONA'].includes(row.type)||!row.year||!Array.isArray(shows))return null;
 const titles=new Set([row.title,...row.aliases].map(normalize));
 const candidates=shows.filter(s=>s.poster&&posterURL(s.poster)&&titles.has(normalize(s.name))&&Number(s.year)===row.year&&s.type==='Animation'&&s.language==='Japanese');
 const unique=[...new Map(candidates.map(s=>[s.id,s])).values()];
 return unique.length===1?unique[0]:null;
}
function makeTVmaze(fetcher){
 const cache=new Map();async function get(path){
  const url='https://api.tvmaze.com'+path;if(cache.has(url))return cache.get(url);
  const c=new AbortController(),timer=setTimeout(()=>c.abort(),9000);
  try{const r=await fetcher(url,{signal:c.signal,credentials:'omit'});if(r.status===429)throw Error('TVmaze rate limit — try again later.');if(!r.ok)throw Error('TVmaze unavailable ('+r.status+')');const data=await r.json();if(cache.size>=32)cache.delete(cache.keys().next().value);cache.set(url,data);return data}finally{clearTimeout(timer)}
 }
 return {async find(title){const q=String(title||'').trim().slice(0,200);if(q.length<2)return [];const data=await get('/search/shows?q='+encodeURIComponent(q));return mapShows(data)},async episodes(id){
  if(!Number.isSafeInteger(id)||id<=0)throw Error('Choose a TVmaze show first');
  const data=await get('/shows/'+id+'/episodes');if(!Array.isArray(data))throw Error('Invalid episode response');
  return data.filter(e=>Number.isSafeInteger(e?.id)&&Number.isSafeInteger(e.season)&&Number.isSafeInteger(e.number)).map(e=>({id:e.id,season:e.season,number:e.number,name:String(e.name||''),airdate:e.airdate||null,airstamp:e.airstamp||null,source:'https://www.tvmaze.com/episodes/'+e.id}))
 }};
}
return {normalize,sourceId,oldId,compact,createIndex,makeTVmaze,posterURL,mapShows,matchPoster,previewCoverURL,coverKey,coverReference};
});