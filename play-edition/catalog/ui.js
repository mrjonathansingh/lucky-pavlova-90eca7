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
async function loadCatalog(){const g=++loadGeneration;loading=true;$('retry').hidden=true;$('status').textContent='Loading the catalog… You can type now.';render();const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);try{const r=await fetch('./catalog.json',{signal:controller.signal});if(!r.ok)throw Error('Snapshot not available');const d=await r.json();if(g===loadGeneration)install(d,(d.snapshot||'unknown')+' snapshot'+(d.archivedFallback?' · archived fallback; recent titles may be missing':''))}catch{if(g===loadGeneration){loading=false;$('retry').hidden=false;$('status').textContent='Catalog unavailable. Retry or import the JSON file.';render()}}finally{clearTimeout(timeout)}}
$('retry').onclick=loadCatalog;loadCatalog();
function clearEpisodes(){selectedShow=null;selectedAnime=null;$('mapping-panel').hidden=true;$('season').replaceChildren();$('season').disabled=true;$('episodes').replaceChildren();episodes=[]}
$('tvquery').addEventListener('input',()=>{pendingAnime=null;++generation;clearEpisodes();$('shows').replaceChildren();$('tvstatus').textContent='Search for the exact series.'});
$('find').onclick=async()=>{const g=++generation;$('shows').replaceChildren();clearEpisodes();$('tvstatus').textContent='Searching TVmaze…';try{const shows=await tv.find($('tvquery').value);if(g!==generation)return;$('tvstatus').textContent=shows.length?'Choose the exact TV series.':'No matching TVmaze series.';for(const s of shows){const a=el('article');a.className='poster-card';const copy=el('div');copy.className='poster-copy';copy.append(el('strong',s.name),el('small',[s.year,s.language,s.type].filter(Boolean).join(' · ')));const b=el('button','Confirm this series');b.type='button';b.onclick=()=>{if(pendingAnime){confirmedPosters.set(pendingAnime,s);render()}loadEpisodes(s)};copy.append(el('br'),b,credit(s));a.append(poster(s.name,s),copy);$('shows').append(a)}}catch(e){if(g===generation)$('tvstatus').textContent=e.message}};
async function loadEpisodes(show){const g=++generation,target=pendingAnime;clearEpisodes();$('tvstatus').textContent='Loading '+show.name+'…';try{const data=await tv.episodes(show.id);if(g!==generation)return;episodes=data;selectedShow=show;selectedAnime=target;const seasons=[...new Set(episodes.map(x=>x.season))].sort((a,b)=>a-b);for(const s of seasons){const opt=el('option','Season '+s);opt.value=s;$('season').append(opt)}$('season').disabled=!seasons.length;$('tvstatus').textContent=show.name+' · '+episodes.length+' episodes reported by TVmaze';prepareMapping(true);renderEpisodes()}catch(e){if(g===generation)$('tvstatus').textContent=e.message}}
function renderEpisodes(){const root=$('episodes');root.replaceChildren();for(const e of episodes.filter(x=>x.season===Number($('season').value))){const li=el('li');const a=el('a','Episode '+e.number+' — '+(e.name||'Untitled'));a.href=e.source;a.target='_blank';a.rel='noopener';li.append(a,el('small',' · '+(e.airdate||'Date unknown')));root.append(li)}}
const MAP_STORAGE='frame-play-lab-season-links-v1';let mappings=[];
try{const saved=JSON.parse(window.localStorage.getItem(MAP_STORAGE)||'[]');if(Array.isArray(saved))mappings=saved.filter(D.validMapping)}catch{}
function persistMappings(next){try{window.localStorage.setItem(MAP_STORAGE,JSON.stringify(next));mappings=next;alertRevision++;return true}catch{$('map-status').textContent='Browser storage is unavailable; link not saved.';return false}}
function renderMappings(){
 const root=$('mapping-list');root.replaceChildren();
 if(!mappings.length){root.textContent='No confirmed season links yet.';return}
 for(const m of mappings){const card=el('article');card.append(el('strong',m.title),el('small','TVmaze #'+m.showId+' S'+m.season+' E'+m.from+'–'+m.to+' → catalog E'+m.localFrom+'–'+(m.localFrom+m.to-m.from)));
 const b=el('button','Remove link');b.type='button';b.onclick=()=>{if(persistMappings(mappings.filter(x=>x!==m))){renderMappings();renderAlertWatches();syncNative(false);if(lastWeek)renderWeek(lastWeek)}};card.append(el('br'),b);root.append(card)}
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

// Prototype-only inbox: no Android bridge, push permission, or existing library writes.
const ALERT_STORAGE='frame-play-lab-alerts-v1';
let alertState={watches:[],seen:[],inbox:[]},alertRevision=0,alertRunning=false,alertTimer=null;
try{const saved=JSON.parse(window.localStorage.getItem(ALERT_STORAGE)||'null');
 if(saved&&Array.isArray(saved.watches)&&Array.isArray(saved.seen)&&Array.isArray(saved.inbox)){
  alertState={watches:saved.watches.filter(D.validWatch).slice(0,20),seen:saved.seen.filter(x=>typeof x==='string').slice(-4000),
   inbox:saved.inbox.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&Number.isSafeInteger(x.episode)&&Number.isFinite(x.time)).slice(-100)};
 }}catch{}
function saveAlerts(next){try{window.localStorage.setItem(ALERT_STORAGE,JSON.stringify(next));alertState=next;alertRevision++;return true}catch{$('alert-status').textContent='Browser storage unavailable; alert changes were not saved.';return false}}
function renderAlertWatches(){
 const root=$('alert-watches');root.replaceChildren();const keys=new Map(mappings.map(m=>[m.key,m.title]));
 if(!keys.size)root.textContent='Confirm an episode range first.';
 for(const [key,title] of keys){const current=alertState.watches.find(w=>w.key===key),card=el('article');
  card.append(el('strong',title));const lab=el('label','Episodes already watched');const input=el('input');input.type='number';input.min='0';input.max='10000';input.step='1';input.value=String(current?.watched??D.libraryWatched(migration,key)??0);lab.append(input);card.append(lab);
  const b=el('button',current?'Update watched count':'Enable alerts');b.type='button';b.onclick=()=>{
   const watched=Number(input.value);if(input.value===''||!Number.isSafeInteger(watched)||watched<0||watched>10000){$('alert-status').textContent='Enter a valid watched episode count.';return}
   if(!current&&alertState.watches.length>=20){$('alert-status').textContent='Prototype limit: 20 alert subscriptions.';return}
   const next={...alertState,watches:[...alertState.watches.filter(w=>w.key!==key),{key,watched,since:current?.since||Date.now()}]};
   if(saveAlerts(next)){$('alert-status').textContent=current?'Watched count updated.':'Alerts enabled for future airings.';renderAlertWatches();syncNative(false);scheduleAlertCheck()}
  };card.append(b);
  if(current){const off=el('button','Disable alerts');off.type='button';off.onclick=()=>{if(saveAlerts({...alertState,watches:alertState.watches.filter(w=>w.key!==key)})){renderAlertWatches();scheduleAlertCheck();$('alert-status').textContent='Alerts disabled for '+title}};card.append(off)}
  root.append(card)
 }
 // Allow opt-out even if the underlying mapping was removed.
 for(const w of alertState.watches.filter(w=>!keys.has(w.key))){const card=el('article','Link removed — inactive subscription');const b=el('button','Remove subscription');b.onclick=()=>{if(saveAlerts({...alertState,watches:alertState.watches.filter(x=>x.key!==w.key)})){renderAlertWatches();scheduleAlertCheck()}};card.append(b);root.append(card)}
}
function renderInbox(){const root=$('alert-inbox');root.replaceChildren();if(!alertState.inbox.length){root.textContent='No new episode alerts.';return}for(const a of [...alertState.inbox].reverse()){const card=el('article');card.append(el('strong',a.title+' · Episode '+a.episode),el('small','Aired according to TVmaze · '+new Date(a.time).toLocaleString()));if(Number.isSafeInteger(a.providerId)&&a.providerId>0){const link=el('a','Source episode');link.href='https://www.tvmaze.com/episodes/'+a.providerId;link.target='_blank';link.rel='noopener';card.append(el('br'),link)}root.append(card)}}
function scheduleAlertCheck(){clearTimeout(alertTimer);alertTimer=null;if(document.hidden||!alertState.watches.some(w=>mappings.some(m=>m.key===w.key)))return;alertTimer=setTimeout(()=>pollAlerts(),15*60000)}
async function pollAlerts(){
 if(alertRunning)return;
 const revision=alertRevision,active=alertState.watches.filter(w=>mappings.some(m=>m.key===w.key));
 if(!active.length){$('alert-status').textContent='Enable alerts for a confirmed season link first.';return}
 alertRunning=true;$('alert-check').disabled=true;$('alert-status').textContent='Checking TVmaze…';
 try{
  const result=await D.checkAlerts(tv,mappings,active,{cancelled:()=>revision!==alertRevision||document.hidden,onProgress:(i,n)=>{$('alert-status').textContent='Checking '+i+' / '+n+' linked series…'}});
  if(!result||revision!==alertRevision)return;
  const found=D.alertCandidates(result.rows,mappings,alertState.watches,alertState.seen,Date.now());
  if(found.length&&!saveAlerts({...alertState,seen:[...alertState.seen,...found.map(a=>a.id)].slice(-4000),inbox:[...alertState.inbox,...found].slice(-100)}))return;
  renderInbox();$('alert-status').textContent=found.length+' new episode alerts · '+(result.failed?result.failed+' of '+result.total+' series checks failed; results incomplete':result.total+' series checked')+'.';
 }catch{$('alert-status').textContent='Alert check failed; retry when connected.'}
 finally{alertRunning=false;$('alert-check').disabled=false;scheduleAlertCheck()}
}
$('alert-check').onclick=pollAlerts;
$('alert-clear').onclick=()=>{if(saveAlerts({...alertState,inbox:[]})){renderInbox();$('alert-status').textContent='Inbox cleared; previously delivered alerts remain deduplicated.'}};
if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden){alertRevision++;clearTimeout(alertTimer)}else scheduleAlertCheck()});

// Isolated migration data; never touch frame_fresh_library_v1 or Hunter keys.
const MIGRATION_STORAGE='frame-play-lab-migration-v1';
let migration={version:1,entries:[],originals:[]},nativeEnabled=false;
try{const s=JSON.parse(window.localStorage.getItem(MIGRATION_STORAGE)||'null');if(s?.version===1&&Array.isArray(s.entries)&&Array.isArray(s.originals))migration=s;nativeEnabled=window.localStorage.getItem('frame-play-lab-native-alerts')==='1'}catch{}
function saveMigration(next){try{window.localStorage.setItem(MIGRATION_STORAGE,JSON.stringify(next));migration=next;return true}catch{$('library-status').textContent='Storage unavailable or full. Original backup unchanged; keep your file.';return false}}
function renderMigration(){
 const root=$('migration-list');root.replaceChildren();const counts={matched:0,missing:0,ambiguous:0,'duplicate-alias':0};
 for(const row of migration.entries)counts[row.match]=(counts[row.match]||0)+1;
 $('library-status').textContent=migration.entries.length+' entries · '+counts.matched+' exact matches · '+(migration.entries.length-counts.matched)+' need review';
 for(const row of migration.entries.slice(0,200)){const card=el('article');card.append(el('strong',row.title),el('small',row.match+' · '+row.id+(row.catalogTitle?' → '+row.catalogTitle:'')+' · '+(row.total??'Unknown')+' episodes'));
  const lab=el('label','Watched episodes');const input=el('input');input.type='number';input.min='0';input.max='999999';input.value=String(row.watched);lab.append(input);card.append(lab);
  const status=el('select');for(const name of [...new Set([row.status,'Plan to Watch','Watching','Completed','On Hold','Dropped'])]){const option=el('option',name);option.value=name;status.append(option)}status.value=row.status;card.append(status);
  const b=el('button','Save progress');b.type='button';b.onclick=()=>{try{if(input.value==='')throw Error('Enter watched count');const next=D.updateProgress(migration,row.id,Number(input.value),status.value);if(saveMigration(next)){syncLibraryWatches();renderMigration();renderAlertWatches()}}catch(e){$('library-status').textContent=e.message}};card.append(b);root.append(card)
 }if(migration.entries.length>200)root.append(el('p','Showing first 200 entries; export includes all entries.'))
}
function syncLibraryWatches(){
 const watches=alertState.watches.map(w=>{const n=D.libraryWatched(migration,w.key);return n===null?w:{...w,watched:n}});
 if(watches.some((w,i)=>w.watched!==alertState.watches[i].watched)&&saveAlerts({...alertState,watches}))syncNative(false);
}
$('library-import').addEventListener('change',async()=>{const f=$('library-import').files?.[0];if(!f)return;if(!index){$('library-status').textContent='Load catalog before importing.';return}
 try{if(f.size>20e6)throw Error('Backup exceeds 20 MB');const data=JSON.parse(await f.text());const next=D.importBackup(data,index,migration);if(saveMigration(next)){syncLibraryWatches();renderMigration();renderAlertWatches()}}catch(e){$('library-status').textContent=e.message}
});
$('library-export').onclick=()=>{const data=JSON.stringify(D.exportMigration(migration),null,2);const bridge=window.FRAMEAndroidBackup;if(bridge?.saveBackup){bridge.saveBackup(data);return}
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=el('a');a.href=url;a.download='FRAME-Play-migration.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
};
function syncNative(prompt){
 const bridge=window.FRAMEPlayAlerts;if(!bridge?.configure)return;
 try{const accepted=bridge.configure(JSON.stringify({enabled:nativeEnabled,mappings,watches:alertState.watches}),!!prompt);$('native-alert-status').textContent=accepted?'Native settings submitted; Android controls delivery timing.':'Native configuration rejected.'}catch{$('native-alert-status').textContent='Native alert bridge unavailable.'}
}
$('native-alert-controls').hidden=!window.FRAMEPlayAlerts;
$('native-alert-enabled').checked=nativeEnabled;
$('native-alert-sync').onclick=()=>{nativeEnabled=$('native-alert-enabled').checked;try{window.localStorage.setItem('frame-play-lab-native-alerts',nativeEnabled?'1':'0')}catch{}syncNative(nativeEnabled)};
renderMigration();renderAlertWatches();renderInbox();syncNative(false);scheduleAlertCheck();


})();