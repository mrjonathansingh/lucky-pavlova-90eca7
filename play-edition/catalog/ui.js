(()=>{'use strict';
const D=window.FramePlayCatalog,$=id=>document.getElementById(id),tv=D.makeTVmaze(fetch.bind(window));let index=null,episodes=[],generation=0,loadGeneration=0,loading=true;let pendingAnime=null,selectedShow=null,selectedAnime=null,lastWeek=null;const confirmedPosters=new Map(),autoPosters=new Map(),seedShows=[];let posterGeneration=0,posterTimer=null;const previewCovers=new Map();let loadedDigest=null,coverDigest=null;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
function paintPoster(tile,title,show){const fallback=()=>{tile.replaceChildren(el('span',String(title||'Anime').slice(0,55)))};fallback();if(show?.poster){const image=el('img');image.alt=title+' cover';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';image.onerror=fallback;image.src=show.poster;tile.replaceChildren(image)}}
function poster(title,show){const tile=el('div');tile.className='poster-tile';paintPoster(tile,title,show);return tile}
function credit(show){const a=el('a',show.preview?'Preview cover · '+show.host:'Poster / data: TVmaze'+(show.network?' · '+show.network:''));a.className='poster-credit';a.href=show.preview?show.poster:show.source;a.target='_blank';a.rel='noopener';return a}
function exactCover(row){if(!$('preview-covers').checked||!loadedDigest||loadedDigest!==coverDigest)return null;const item=previewCovers.get(D.coverKey(row));return item?{...item,preview:true}:null}
function install(data,origin){const rows=Array.isArray(data?.rows)?data.rows:Array.isArray(data?.data)?data.data.map(D.compact).filter(Boolean):null;if(!rows||!rows.length)throw Error('Invalid or empty catalog');index=D.createIndex(rows);loadedDigest=data.sourceSHA256||null;$('status').textContent=index.count.toLocaleString()+' entries loaded · '+origin;loading=false;$('retry').hidden=true;if(typeof data.source==='string'&&/^https:\/\/github\.com\/(?:cedya77|manami-project)\/anime-offline-database\/releases\/download\//.test(data.source))$('source-snapshot').href=data.source;render()}
function render(){const current=++posterGeneration;clearTimeout(posterTimer);const root=$('results');root.replaceChildren();const q=$('search').value.trim();if(q.length<2)return;if(!index){root.textContent=loading?'Loading the catalog. Your search will appear automatically.':'Catalog unavailable. Retry download or import JSON; your search text is retained.';return;}const rows=index.search(q);if(!rows.length){root.textContent='No matching anime in this snapshot.';return}for(const a of rows){const card=el('article');card.className='poster-card';const match=confirmedPosters.get(a)||exactCover(a)||autoPosters.get(a)||D.matchPoster(a,seedShows);const copy=el('div');copy.className='poster-copy';copy.append(el('strong',a.title),el('small',[a.type,a.year,a.episodes?a.episodes+' episodes':'Episode count unknown',a.status].filter(Boolean).join(' · ')));const b=el('button','Find poster & episodes');b.type='button';b.onclick=()=>{pendingAnime=a;$('tvquery').value=a.title;$('find').click();$('tvquery').scrollIntoView({block:'center'})};copy.append(el('br'),b);if(match?.poster)copy.append(credit(match));const tile=poster(a.title,match);card.append(tile,copy);root.append(card);if(!match&&rows.indexOf(a)<8)queuePoster(a,tile,copy,current)}}
let jobs=[],running=false;
function queuePoster(row,tile,copy,current){
 if(!['TV','ONA'].includes(row.type)||!row.year||autoPosters.has(row))return;
 jobs.push({row,tile,copy,current});clearTimeout(posterTimer);posterTimer=setTimeout(runPosters,500);
}
async function runPosters(){
 if(running)return;running=true;
 try{while(jobs.length){const job=jobs.shift();if(job.current!==posterGeneration)continue;
  try{let found=D.matchPoster(job.row,seedShows);if(!found){let shows=await tv.find(job.row.title);found=D.matchPoster(job.row,shows);if(!found){const alias=job.row.aliases.find(x=>/^[\x20-\x7e]+$/.test(x)&&D.normalize(x)!==D.normalize(job.row.title));if(alias)found=D.matchPoster(job.row,await tv.find(alias))}}
   autoPosters.set(job.row,found||null);
   if(found&&job.current===posterGeneration&&!confirmedPosters.has(job.row)){paintPoster(job.tile,job.row.title,found);job.copy.append(credit(found))}
  }catch{/* Manual lookup remains available after API failure. */}
  if(jobs.some(j=>j.current===posterGeneration))await new Promise(resolve=>setTimeout(resolve,400));
 }}finally{running=false}
}
fetch('./poster-seed.json').then(r=>r.ok?r.json():[]).then(data=>{if(Array.isArray(data)){seedShows.push(...data);if(index)render()}}).catch(()=>{});
fetch('./preview-covers.json').then(r=>r.ok?r.json():null).then(data=>{if(!data||!Array.isArray(data.covers))return;coverDigest=data.sourceSHA256;for(const item of data.covers){if(typeof item.key==='string'&&D.previewCoverURL(item.poster))previewCovers.set(item.key,item)}if(index)render()}).catch(()=>{});
$('preview-covers').addEventListener('change',render);
$('search').addEventListener('input',render);
$('file').addEventListener('change',async()=>{const file=$('file').files[0];if(!file)return;const g=++loadGeneration;try{if(file.size>120*1024*1024)throw Error('File too large');const data=JSON.parse(await file.text());if(g===loadGeneration)install(data,'imported JSON')}catch(e){if(g===loadGeneration){loading=false;$('retry').hidden=false;$('status').textContent=e.message;render()}}});
async function loadCatalog(){const g=++loadGeneration;loading=true;$('retry').hidden=true;$('status').textContent='Loading the catalog… You can type now.';render();const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);try{const r=await fetch('./catalog.json',{signal:controller.signal});if(!r.ok)throw Error('Snapshot not available');const d=await r.json();if(g===loadGeneration)install(d,(d.snapshot||'unknown')+' snapshot')}catch{if(g===loadGeneration){loading=false;$('retry').hidden=false;$('status').textContent='Catalog unavailable. Retry or import the JSON file.';render()}}finally{clearTimeout(timeout)}}
$('retry').onclick=loadCatalog;loadCatalog();
function clearEpisodes(){selectedShow=null;selectedAnime=null;$('mapping-panel').hidden=true;$('season').replaceChildren();$('season').disabled=true;$('episodes').replaceChildren();episodes=[]}
$('tvquery').addEventListener('input',()=>{pendingAnime=null;++generation;clearEpisodes();$('shows').replaceChildren();$('tvstatus').textContent='Search for the exact series.'});
$('find').onclick=async()=>{const g=++generation;$('shows').replaceChildren();clearEpisodes();$('tvstatus').textContent='Searching TVmaze…';try{const shows=await tv.find($('tvquery').value);if(g!==generation)return;$('tvstatus').textContent=shows.length?'Choose the exact TV series.':'No matching TVmaze series.';for(const s of shows){const a=el('article');a.className='poster-card';const copy=el('div');copy.className='poster-copy';copy.append(el('strong',s.name),el('small',[s.year,s.language,s.type].filter(Boolean).join(' · ')));const b=el('button','Confirm this series');b.type='button';b.onclick=()=>{if(pendingAnime){confirmedPosters.set(pendingAnime,s);render()}loadEpisodes(s)};copy.append(el('br'),b,credit(s));a.append(poster(s.name,s),copy);$('shows').append(a)}}catch(e){if(g===generation)$('tvstatus').textContent=e.message}};
async function loadEpisodes(show){const g=++generation,target=pendingAnime;clearEpisodes();$('tvstatus').textContent='Loading '+show.name+'…';try{const data=await tv.episodes(show.id);if(g!==generation)return;episodes=data;selectedShow=show;selectedAnime=target;const seasons=[...new Set(episodes.map(x=>x.season))].sort((a,b)=>a-b);for(const s of seasons){const opt=el('option','Season '+s);opt.value=s;$('season').append(opt)}$('season').disabled=!seasons.length;$('tvstatus').textContent=show.name+' · '+episodes.length+' episodes reported by TVmaze';prepareMapping(true);renderEpisodes()}catch(e){if(g===generation)$('tvstatus').textContent=e.message}}
function renderEpisodes(){const root=$('episodes');root.replaceChildren();for(const e of episodes.filter(x=>x.season===Number($('season').value))){const li=el('li');const a=el('a','Episode '+e.number+' — '+(e.name||'Untitled'));a.href=e.source;a.target='_blank';a.rel='noopener';li.append(a,el('small',' · '+(e.airdate||'Date unknown')));root.append(li)}}
const MAP_STORAGE='frame-play-lab-season-links-v1';let mappings=[];
try{const saved=JSON.parse(window.localStorage.getItem(MAP_STORAGE)||'[]');if(Array.isArray(saved))mappings=saved.filter(D.validMapping)}catch{}
function persistMappings(next){try{window.localStorage.setItem(MAP_STORAGE,JSON.stringify(next));mappings=next;return true}catch{$('map-status').textContent='Browser storage is unavailable; link not saved.';return false}}
function renderMappings(){
 const root=$('mapping-list');root.replaceChildren();
 if(!mappings.length){root.textContent='No confirmed season links yet.';return}
 for(const m of mappings){const card=el('article');card.append(el('strong',m.title),el('small','TVmaze #'+m.showId+' S'+m.season+' E'+m.from+'–'+m.to+' → catalog E'+m.localFrom+'–'+(m.localFrom+m.to-m.from)));
 const b=el('button','Remove link');b.type='button';b.onclick=()=>{if(persistMappings(mappings.filter(x=>x!==m))){renderMappings();if(lastWeek)renderWeek(lastWeek)}};card.append(el('br'),b);root.append(card)}
}
function prepareMapping(allowSuggestion){
 const ready=selectedAnime&&selectedShow&&D.mappingKey(selectedAnime)&&['TV','ONA'].includes(selectedAnime.type)&&selectedShow.type==='Animation'&&selectedShow.language==='Japanese'&&!$('season').disabled;
 $('mapping-panel').hidden=!ready;if(!ready)return;
 $('mapping-target').textContent=selectedAnime.title+' → '+selectedShow.name+' (TVmaze #'+selectedShow.id+')';
 const suggested=allowSuggestion?D.suggestRange(selectedAnime,selectedShow,episodes):null;
 if(suggested){$('season').value=String(suggested.season);$('map-from').value=suggested.from;$('map-to').value=suggested.to;$('map-local').value=suggested.localFrom;$('map-status').textContent='Suggested exact season match. Check the range before confirming.';return}
 const numbers=episodes.filter(e=>e.season===Number($('season').value)).map(e=>e.number).filter(n=>Number.isSafeInteger(n)&&n>0);
 $('map-from').value=numbers.length?Math.min(...numbers):1;
 $('map-to').value=numbers.length?Math.max(...numbers):1;$('map-local').value=1;
 $('map-status').textContent='Manual confirmation required. Check episode numbering and split seasons.';
}
$('map-save').onclick=()=>{
 try{if(!selectedAnime||!selectedShow||$('season').disabled)throw Error('Select an anime and a TVmaze season first.');
 const season=Number($('season').value),from=Number($('map-from').value),to=Number($('map-to').value),localFrom=Number($('map-local').value);
 const listed=episodes.filter(e=>e.season===season);
 if(!listed.some(e=>e.number===from)||!listed.some(e=>e.number===to))throw Error('Range endpoints must exist in the reported episode list.');
 const next=D.addMapping(mappings,selectedAnime,selectedShow,{season,from,to,localFrom});
 if(persistMappings(next)){$('map-status').textContent='Episode range confirmed. Watch progress was not changed.';renderMappings();if(lastWeek)renderWeek(lastWeek)}
 }catch(e){$('map-status').textContent=e.message}
};
$('season').onchange=()=>{prepareMapping(false);renderEpisodes()};
renderMappings();
// No saved library writes: provider season/episode numbers are shown as reported.
let weekStart=D.dateKey(new Date()),weekGeneration=0;
const weekRange=()=>{$('week-range').textContent=weekStart+' — '+D.shiftDate(weekStart,6)};
weekRange();
function renderWeek(result){lastWeek=result;
 const root=$('week-results');root.replaceChildren();
 if(!result.rows.length){root.textContent=result.failed?'No listings returned by available sources. Some requests failed.':'No Japanese animation episodes reported for this range.';return}
 let current='';
 for(const e of result.rows){if(e.airdate!==current){current=e.airdate;const h=el('h3',current);h.className='calendar-day';root.append(h)}
  const card=el('article');card.className='poster-card';const copy=el('div');copy.className='poster-copy';
  const linked=D.mapEpisode(e,mappings);copy.append(el('strong',linked?linked.title:e.title),el('small',linked?'Catalog episode '+linked.episode+' · confirmed link (TVmaze S'+e.season+' E'+e.number+')':'TVmaze season '+e.season+' · Episode '+e.number+' · Unmapped'+(e.name?' · '+e.name:'')));
  const time=e.airstamp?new Date(e.airstamp).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Time not announced';
  const timeNode=el('small',time+(e.airstamp?' (local time)':''));timeNode.className='calendar-time';copy.append(timeNode,credit(e));card.append(poster(e.title,e),copy);root.append(card)
 }
}
async function loadWeek(fresh=false){const g=++weekGeneration,start=weekStart;lastWeek=null;weekRange();$('week-results').replaceChildren();$('week-status').textContent='Loading 0 / 7 days…';
 try{const result=await tv.scheduleWeek(start,{fresh,cancelled:()=>g!==weekGeneration,onDay:(done,total)=>{if(g===weekGeneration)$('week-status').textContent='Loading '+done+' / '+total+' days…'}});if(g!==weekGeneration||!result)return;
 $('week-status').textContent=result.rows.length+' episode listings · '+(result.failed?result.failed+' of 14 source requests failed — incomplete results':'14 source requests completed')+'. Coverage depends on TVmaze.';
 renderWeek(result)
 }catch(e){if(g===weekGeneration)$('week-status').textContent='Schedule unavailable. Use Load / refresh to retry.'}}
$('week-prev').onclick=()=>{weekStart=D.shiftDate(weekStart,-7);loadWeek()};
$('week-next').onclick=()=>{weekStart=D.shiftDate(weekStart,7);loadWeek()};
$('week-now').onclick=()=>{weekStart=D.dateKey(new Date());loadWeek()};
$('week-refresh').onclick=()=>loadWeek(true);

})();