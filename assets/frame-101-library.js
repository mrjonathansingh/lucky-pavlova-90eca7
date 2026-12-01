/* FRAME 101 — rebuilt My List experience and readable save feedback.
   This is a UI upgrade only. It never clears or migrates the saved collection. */
(()=>{
'use strict';
const lib=document.getElementById('library');
const saved=document.getElementById('saved');
const heading=lib?.querySelector('.library-head');
if(!lib||!saved||!heading)return;
const KEY='frame_fresh_library_v1',META='frame_library_metadata_v1';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\x27':'&#39;'}[c]));
const read=(key,defaultVal)=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');return v??defaultVal}catch{return defaultVal}};
const library=()=>{const a=read(KEY,[]);return Array.isArray(a)?a:[]};
const norm=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const statusValues=['All','Watching','Up to Date','Plan to Watch','Completed','On Hold','Dropped'];
const friendly={All:'All anime',Watching:'Watching','Up to Date':'Up to date','Plan to Watch':'Watch later',Completed:'Completed','On Hold':'On hold',Dropped:'Dropped'};
const savedFilter=document.getElementById('filter');
const shell=document.createElement('section');
shell.className='frame101-library-shell';
shell.setAttribute('aria-label','Organize your anime collection');
shell.innerHTML=
 '<div class="frame101-overview"><div class="frame101-overview-copy"><small>YOUR PERSONAL COLLECTION</small><strong>One series. Every season.</strong><p>Find a title, open its seasons, and continue tracking where you stopped.</p></div><div class="frame101-overview-numbers"><span><strong data-frame101-series>0</strong>Series</span><span><strong data-frame101-seasons>0</strong>Seasons</span></div></div>'+
 '<div class="frame101-library-controls">'+
  '<div class="frame101-library-search"><span aria-hidden="true">⌕</span><input id="frame101-find-saved" type="search" autocomplete="off" placeholder="Find an anime in My List…" aria-label="Find an anime in My List"><button type="button" data-frame101-clear hidden aria-label="Clear library search">×</button></div>'+
  '<div class="frame101-status-filters" role="group" aria-label="Filter by watch status"></div>'+
  '<div class="frame101-secondary"><div class="frame101-secondary-left"></div><div class="frame101-secondary-right"><label>Sort <span class="frame101-sort-slot"></span></label><button type="button" class="frame101-tools-button" data-frame101-tools>Tools <span aria-hidden="true">⌄</span></button></div></div>'+
  '<div class="frame101-curation-slot"></div>'+
 '</div>';
heading.after(shell);
const filters=shell.querySelector('.frame101-status-filters');
filters.innerHTML=statusValues.map(st=>
 '<button type="button" data-frame101-status="'+esc(st)+'">'+esc(friendly[st])+' <span data-frame101-stat="'+esc(st)+'">0</span></button>'
).join('');
const chooser=lib.querySelector('.frame97-library-view');
if(chooser)shell.querySelector('.frame101-secondary-left').append(chooser);
const curation=lib.querySelector('.frame-curation-bar');
if(curation)shell.querySelector('.frame101-curation-slot').append(curation);
const command=document.getElementById('frame-library-command');
const sorter=command?.querySelector('#frame-command-sort');
if(sorter)shell.querySelector('.frame101-sort-slot').append(sorter);
heading.classList.add('frame101-heading');
const insights=document.createElement('details');
insights.className='frame101-fold frame101-insights';
insights.innerHTML='<summary><span><strong>Insights & coming-soon anime</strong><small>Continue watching · statistics · confirmed sequel information</small></span><span aria-hidden="true">⌄</span></summary><div class="frame101-fold-inner"></div>';
if(command)insights.querySelector('.frame101-fold-inner').append(command);
const tools=document.createElement('details');
tools.className='frame101-fold frame101-tools';
tools.innerHTML='<summary><span><strong>Backup, restore & update details</strong><small>Manage your collection safely, without losing progress</small></span><span aria-hidden="true">⌄</span></summary><div class="frame101-fold-inner">'+
 '<div class="frame101-metadata-box"><div><strong>Missing anime information?</strong><p>Look up official descriptions, posters, release status and episode totals for saved seasons with missing details. Watched progress is never changed.</p></div><button type="button" id="frame101-refresh-metadata">Refresh missing info</button><p id="frame101-metadata-status" role="status" aria-live="polite">Ready when you are.</p></div>'+
 '</div>';
const restoreEntry=lib.querySelector('.frame98-entry');
if(restoreEntry)tools.querySelector('.frame101-fold-inner').append(restoreEntry);
const backup=command?.querySelector('.frame-backup-card');
if(backup)tools.querySelector('.frame101-fold-inner').append(backup);
lib.querySelector('#empty')?.after(insights,tools);
shell.querySelector('[data-frame101-tools]').addEventListener('click',()=>{
 tools.open=!tools.open;
 if(tools.open)tools.scrollIntoView({block:'start',behavior:'smooth'});
});
const search=shell.querySelector('#frame101-find-saved');
const clear=shell.querySelector('[data-frame101-clear]');
let pending=false;
function groupKey(a){
 const key=String(a.id||'');
 const match=window.frameGetSeriesGroups?.().find(g=>g.items.some(x=>String(x.id)===key));
 return String(match?.key||a.seriesKey||a.seriesName||a.title||a.id||'').toLowerCase();
}
function groupsCount(list){
 const seen=new Set();
 for(const x of list)seen.add(groupKey(x));
 return seen.size;
}
/* FRAME 102 — category counts follow the whole anime, not each individual season. */
function countLabels(){
 const list=library(),series=groupsCount(list);
 shell.querySelector('[data-frame101-series]').textContent=String(series);
 shell.querySelector('[data-frame101-seasons]').textContent=String(list.length);
 const grouped=new Map();
 for(const entry of list){
   const key=groupKey(entry);
   if(!grouped.has(key))grouped.set(key,[]);
   grouped.get(key).push(entry);
 }
 const counts=Object.fromEntries(statusValues.map(status=>[status,0]));
 counts.All=grouped.size;
 for(const entries of grouped.values()){
   const released=entries.filter(a=>a.releaseStatus!=='NOT_YET_RELEASED');
   const eligible=released.length?released:entries;
   const statuses=eligible.map(a=>a.status||'Plan to Watch');
   let status='Plan to Watch';
   if(released.length&&released.every(a=>a.status==='Completed'))status='Completed';
   else if(statuses.includes('Watching'))status='Watching';
   else if(statuses.includes('On Hold'))status='On Hold';
   else if(statuses.includes('Dropped')&&!statuses.includes('Plan to Watch'))status='Dropped';
   else if(statuses.includes('Completed')&&statuses.includes('Plan to Watch'))status='Watching';
   else if(statuses.includes('Up to Date')&&!statuses.includes('Plan to Watch'))status='Up to Date';
   else if(statuses.includes('Plan to Watch'))status='Plan to Watch';
   else if(statuses.includes('Completed'))status='Completed';
   else if(statuses.includes('Dropped'))status='Dropped';
   counts[status]++;
 }
 for(const value of statusValues){
   const out=shell.querySelector('[data-frame101-stat="'+value+'"]');
   if(out)out.textContent=String(counts[value]||0);
 }
 const selected=savedFilter?.value||'All';
 for(const btn of filters.querySelectorAll('[data-frame101-status]')){
  const active=btn.dataset.frame101Status===selected;
  btn.classList.toggle('active',active);
  btn.setAttribute('aria-pressed',String(active));
 }
}
const noResults=document.createElement('div');
noResults.className='frame101-no-results';
noResults.hidden=true;
noResults.innerHTML='<strong>No matches in this section</strong><p>Try another title or choose All anime to search your entire collection.</p><button type="button">Show all anime</button>';
saved.after(noResults);
noResults.querySelector('button').addEventListener('click',()=>{
 search.value='';
 clear.hidden=true;
 filters.querySelector('[data-frame101-status="All"]')?.click();
});
const getCardNames=card=>{
 const key=card.dataset.group;
 const matches=window.frameGetSeriesGroups?.().find(g=>String(g.key)===String(key))?.items||library().filter(a=>groupKey(a)===String(key).toLowerCase());
 return [card.querySelector('h3')?.textContent,...matches.map(a=>a.title),...matches.map(a=>a.seriesName)]
   .filter(Boolean).map(norm).join(' ');
};
function applySearch(){
 pending=false;
 if(lib.classList.contains('hidden'))return;
 const q=norm(search.value);
 let visible=0;
 for(const card of saved.querySelectorAll('.series-card[data-group]')){
  const names=getCardNames(card);
  const match=!q||names.includes(q);
  card.classList.toggle('frame101-query-hidden',!match);
  if(match&&!card.hidden)visible++;
 }
 for(const header of saved.querySelectorAll('.frame96-group-heading')){
  let count=0,next=header.nextElementSibling;
  while(next&&!next.matches('.frame96-group-heading')){
   if(next.matches('.series-card')&&!next.hidden&&!next.classList.contains('frame101-query-hidden'))count++;
   next=next.nextElementSibling;
  }
  header.classList.toggle('frame101-query-hidden',count===0);
  const label=header.querySelector('.frame96-group-count');
  if(label&&q)label.textContent=count+(document.querySelector('.frame97-view-chooser [data-frame97-view="seasons"].active')?' seasons':' anime');
 }
 noResults.hidden=visible!==0||!saved.querySelector('.series-card');
}
function schedule(){
 if(pending)return;
 pending=true;
 setTimeout(()=>{countLabels();applySearch()},90);
}
filters.addEventListener('click',e=>{
 const button=e.target.closest('[data-frame101-status]');
 if(!button||!savedFilter)return;
 const value=button.dataset.frame101Status;
 if(!statusValues.includes(value))return;
 savedFilter.value=value;
 savedFilter.dispatchEvent(new Event('change',{bubbles:true}));
 shell.querySelector('.frame-curation-bar [data-curation="all"]')?.click();
 schedule();
});
search.addEventListener('input',()=>{
 clear.hidden=!search.value;
 schedule();
});
clear.addEventListener('click',()=>{search.value='';clear.hidden=true;schedule();search.focus()});
savedFilter?.addEventListener('change',schedule);
shell.querySelector('.frame97-view-chooser')?.addEventListener('click',schedule);
shell.querySelector('.frame-curation-bar')?.addEventListener('click',schedule);
new MutationObserver(changes=>{
 if(changes.some(c=>c.addedNodes.length||c.removedNodes.length))schedule();
}).observe(saved,{childList:true});
window.addEventListener('frame:library-updated',schedule);
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===META)schedule()});
lib.addEventListener('click',e=>{if(e.target.closest('[data-action="open-series"]'))setTimeout(schedule,80)});

/* Default to one anime per card on upgrade; leave the seasons toggle available. */
try{
 const key='frame101_series_default_done_v1';
 if(localStorage.getItem(key)!=='yes'){
  localStorage.setItem(key,'yes');
  const button=shell.querySelector('.frame97-view-chooser [data-frame97-view="series"]');
  if(button&&!button.classList.contains('active'))button.click();
 }
}catch{}

/* FRAME 102 — start the poster gallery in By series mode once.
   The user's choice after the upgrade is retained. */
try{
 const key='frame102_gallery_default_done_v1';
 if(localStorage.getItem(key)!=='yes'){
  localStorage.setItem(key,'yes');
  const series=shell.querySelector('.frame97-view-chooser [data-frame97-view="series"]');
  if(series&&!series.classList.contains('active'))series.click();
 }
}catch{}

/* FRAME 103 — a franchise gets one poster by default, independent of previous
   season-view preferences. The user's choice afterward stays persistent. */
try{
 const key='frame103_series_view_selected_v1';
 if(localStorage.getItem(key)!=='yes'){
  localStorage.setItem(key,'yes');
  const bySeries=shell.querySelector('.frame97-view-chooser [data-frame97-view="series"]');
  if(bySeries&&!bySeries.classList.contains('active'))bySeries.click();
 }
}catch{}

/* Explicit banner confirms storage succeeded and works on every viewport. */
const receipt=document.createElement('aside');
receipt.className='frame101-save-confirmation';
receipt.setAttribute('role','status');
receipt.setAttribute('aria-live','polite');
receipt.hidden=true;
receipt.innerHTML='<span class="frame101-save-check" aria-hidden="true">✓</span><div><strong>Saved to My List</strong><small>Saved on this browser</small></div><button type="button" data-frame101-open-list>View My List</button><button type="button" data-frame101-dismiss aria-label="Dismiss confirmation">×</button>';
document.body.append(receipt);
let toastTimer=null;
const hideReceipt=()=>{receipt.hidden=true;clearTimeout(toastTimer)};
receipt.querySelector('[data-frame101-dismiss]').addEventListener('click',hideReceipt);
receipt.querySelector('[data-frame101-open-list]').addEventListener('click',()=>{
 hideReceipt();
 document.querySelector('nav.bottom [data-nav="library"]')?.click();
 savedFilter.value='All';savedFilter.dispatchEvent(new Event('change',{bubbles:true}));
 window.scrollTo({top:0,behavior:'smooth'});
});
window.addEventListener('frame:series-saving',event=>{
 const title=String(event.detail?.title||'Anime');
 receipt.querySelector('strong').textContent='Checking seasons…';
 receipt.querySelector('small').textContent=title+' · saving on this browser';
 receipt.hidden=false;
 clearTimeout(toastTimer);
});
window.addEventListener('frame:series-save-failed',event=>{
 receipt.querySelector('strong').textContent='Save failed';
 receipt.querySelector('small').textContent=String(event.detail?.title||'Anime')+' · browser storage unavailable';
 receipt.hidden=false;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(hideReceipt,9000);
});
window.addEventListener('frame:series-saved',event=>{
 const title=String(event.detail?.title||'Anime').trim();
 receipt.querySelector('strong').textContent=event.detail?.added>0?'Saved to My List ✓':'Already in My List ✓';
 receipt.querySelector('small').textContent=title+' · saved in this browser';
 receipt.hidden=false;
 clearTimeout(toastTimer);
 toastTimer=setTimeout(hideReceipt,8000);
 schedule();
});

/* Anime metadata recovery: fetch authoritative catalog fields, never invent numbers. */
const metadataButton=tools.querySelector('#frame101-refresh-metadata');
const metadataStatus=tools.querySelector('#frame101-metadata-status');
let metadataBusy=false,metadataOffset=0;
const hasMissing=a=>!a.synopsis||!Number.isFinite(Number(a.total))||Number(a.total)<=0||!a.poster||!a.releaseStatus||!Array.isArray(a.genres)||!a.genres.length;
const missingList=()=>library().filter(a=>a&&hasMissing(a));
function patchMedia(entry,m){
 return {id:String(entry.id),total:Number.isFinite(Number(m.episodes))&&Number(m.episodes)>0?m.episodes:null,
  synopsis:String(m.description||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
  poster:/^https:\/\//.test(m.coverImage?.large||'')?m.coverImage.large:'',
  genres:Array.isArray(m.genres)?m.genres:[],
  releaseStatus:m.status||'',
  releaseDate:m.startDate?.year?{year:m.startDate.year,month:m.startDate.month||null,day:m.startDate.day||null}:null};
}
async function fetchMetadata(entries){
 const fields='id idMal genres episodes description(asHtml:false) status startDate{year month day} coverImage{large}';
 const query='query FrameMetadata {'+entries.map((entry,i)=>{
  const id=String(entry.id||'');
  if(id.startsWith('ani-')&&/^\d+$/.test(id.slice(4)))return 'm'+i+':Media(id:'+Number(id.slice(4))+',type:ANIME){'+fields+'}';
  if(/^\d+$/.test(id))return 'm'+i+':Media(idMal:'+Number(id)+',type:ANIME){'+fields+'}';
  return '';
 }).filter(Boolean).join('\n')+'}';
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),16000);
 try{
  const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),signal:controller.signal});
  if(!response.ok)throw Error('AniList returned '+response.status);
  const json=await response.json();
  if(!json.data)throw Error('Catalog information unavailable');
  return entries.flatMap((entry,i)=>json.data?.['m'+i]?[patchMedia(entry,json.data['m'+i])]:[]);
 }finally{clearTimeout(timeout)}
}
metadataButton?.addEventListener('click',async()=>{
 if(metadataBusy)return;
 const missing=missingList();
 if(!missing.length){metadataStatus.textContent='All saved entries already have the available basic metadata.';return}
 metadataBusy=true;metadataButton.disabled=true;
 metadataButton.textContent='Checking catalog…';
 const start=metadataOffset%missing.length;
 const batch=[...missing.slice(start),...missing.slice(0,start)].slice(0,18);
 metadataOffset=start+batch.length;
 let changed=0,success=0,errors=0;
 for(let i=0;i<batch.length;i+=6){
  const chunk=batch.slice(i,i+6);
  metadataStatus.textContent='Checking '+Math.min(i+6,batch.length)+' / '+batch.length+' saved seasons…';
  try{
   const updates=await fetchMetadata(chunk);
   success+=updates.length;
   changed+=window.frameMergeVerifiedAnimeMetadata?.(updates)||0;
  }catch(e){errors+=chunk.length}
  if(i+6<batch.length)await new Promise(resolve=>setTimeout(resolve,500));
 }
 metadataStatus.textContent='Checked '+batch.length+' seasons · '+changed+' updated · '+success+' catalog matches'+(errors?' · '+errors+' unavailable':'')+'. Click again to check more. Unconfirmed episode counts remain unavailable.';
 metadataBusy=false;metadataButton.disabled=false;metadataButton.textContent='Refresh more missing info';
 schedule();
});
countLabels();
schedule();
})();