/* FRAME 98 — screenshot collection recovery; explicit user approval before writing local library. */
(()=>{
'use strict';
const collection=window.FRAME_SCREENSHOT_COLLECTION;
const library=document.getElementById('library');
const KEY='frame_fresh_library_v1';
if(!collection||!library)return;
const escapeHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
const statusOf=s=>['Completed','Plan to Watch','Watching','Up to Date','On Hold','Dropped'].includes(s)?s:'Watching';
const safePoster=x=>/^https:\/\//i.test(String(x||''))?String(x):'';
const getSaved=()=>{try{const data=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(data)?data:[]}catch{return []}};
const existingNames=items=>new Set(items.map(x=>normalize(x.title)).filter(Boolean));
const pageEntry=document.createElement('section');
pageEntry.className='frame98-entry';
pageEntry.innerHTML='<div class="frame98-entry-copy"><small>COLLECTION RECOVERY</small><strong>Bring back your screenshot anime</strong><p>Found '+collection.items.length+' recognizable titles across your screenshots. Compare with your library, then restore only what is missing.</p></div><button type="button" class="frame98-open">Review & restore ↗</button>';
library.querySelector('.heading')?.after(pageEntry);
let modal=null,results=[],scanRunning=false,controller=null;
const nameOf=m=>m?.title?.english||m?.title?.romaji||m?.title?.native||'Anime';
const coverOf=m=>safePoster(m?.coverImage?.extraLarge||m?.coverImage?.large);
const normalizedAliases=m=>[m?.title?.english,m?.title?.romaji,m?.title?.native,...(m?.synonyms||[])].filter(Boolean).map(normalize);
function confidence(item,m){
  const q=normalize(item.query||item.title),t=normalize(item.title);
  let best=0;
  for(const alias of normalizedAliases(m)){
    if(alias===q||alias===t){best=Math.max(best,100);continue}
    if(q.length>11&&(alias.startsWith(q+' ')||q.startsWith(alias+' ')))best=Math.max(best,84);
    const aa=new Set(q.split(' ').filter(w=>w.length>2)),bb=new Set(alias.split(' ').filter(w=>w.length>2));
    if(aa.size&&bb.size){
      const same=[...aa].filter(w=>bb.has(w)).length;
      const similarity=same/Math.max(aa.size,bb.size);
      best=Math.max(best,Math.round(similarity*82));
    }
  }
  return best;
}
const isSame=(entry,item,media)=>{
  const names=[item.title,nameOf(media),media?.title?.romaji,...(media?.synonyms||[])].map(normalize).filter(Boolean);
  if(names.includes(normalize(entry.title)))return true;
  const id=String(entry.id??'');
  return (media?.idMal!=null&&id===String(media.idMal))||(media?.id!=null&&id==='ani-'+media.id);
};
function have(item,media){
  return getSaved().some(entry=>isSame(entry,item,media));
}
function close(){
  controller?.abort();
  controller=null;
  modal?.remove();
  modal=null;
  results=[];
  scanRunning=false;
}
function popup(){
  if(modal)return;
  modal=document.createElement('div');
  modal.className='frame98-overlay';
  modal.innerHTML=
   '<div class="frame98-dialog" role="dialog" aria-modal="true" aria-labelledby="frame98-title">'+
    '<div class="frame98-head"><div><small>FRAME COLLECTION RECOVERY</small><h2 id="frame98-title">Restore screenshot anime</h2></div><button type="button" class="frame98-close" aria-label="Close restore panel">×</button></div>'+
    '<p class="frame98-intro">We read '+collection.items.length+' recognizable anime from your screenshots. Nothing is added until you approve the restore. Existing shows, statuses and watched episodes stay unchanged.</p>'+
    '<div class="frame98-summary" id="frame98-summary"></div>'+
    '<details class="frame98-original"><summary>View the '+collection.items.length+' identified titles</summary><div class="frame98-original-list" id="frame98-original-list"></div></details>'+
    '<details class="frame98-unknown" id="frame98-unknown"><summary>'+collection.uncertain.length+' posters need their names checked</summary><p>These posters were not clear enough to identify reliably. Type a title if you recognize one, and we will search for its official listing too.</p><div id="frame98-unknown-list"></div></details>'+
    '<div class="frame98-progress" id="frame98-progress" role="status" aria-live="polite">Ready to compare with the anime catalog.</div>'+
    '<div class="frame98-matches" id="frame98-matches"></div>'+
    '<div class="frame98-footer"><button type="button" class="frame98-backup">↓ Backup my current list</button><button type="button" class="frame98-scan">Find official matches</button><button type="button" class="frame98-restore" disabled>Restore selected missing titles</button></div>'+
    '<p class="frame98-footnote">The catalog is checked using AniList. Up to Date becomes Watching; Finished becomes Completed; Haven’t Started becomes Plan to Watch. Episode counts watched are never guessed.</p>'+
   '</div>';
  document.body.appendChild(modal);
  const byStatus={};
  collection.items.forEach(x=>{(byStatus[x.sourceStatus]??=[]).push(x.title)});
  modal.querySelector('#frame98-original-list').innerHTML=Object.entries(byStatus).map(([status,list])=>
    '<div><strong>'+escapeHtml(status)+' · '+list.length+'</strong><p>'+list.map(escapeHtml).join(' · ')+'</p></div>').join('');
  modal.querySelector('#frame98-unknown-list').innerHTML=collection.uncertain.map((x,i)=>
    '<label><span>'+escapeHtml(x.hint)+'</span><input type="text" data-frame98-unknown="'+i+'" placeholder="Anime title, if you know it" maxlength="130" autocomplete="off"></label>').join('');
  updateSummary();
  modal.addEventListener('click',e=>{
    if(e.target===modal||e.target.closest('.frame98-close')){close();return}
    if(e.target.closest('.frame98-backup')){const backup=document.getElementById('export-frame');if(backup)backup.click();else downloadBackup();return}
    if(e.target.closest('.frame98-scan')){scan();return}
    if(e.target.closest('.frame98-restore')){restore();return}
  });
  modal.addEventListener('change',e=>{
    if(e.target.matches('.frame98-candidate'))chooseMatch(Number(e.target.dataset.index),Number(e.target.value));
    if(e.target.matches('.frame98-select,.frame98-candidate,.frame98-status'))updateSummary();
  });
  modal.addEventListener('keydown',e=>{if(e.key==='Escape'&&!scanRunning)close()});
  modal.querySelector('.frame98-close').focus();
}
function downloadBackup(){
  const data={app:'FRAME',version:2,exportedAt:new Date().toISOString(),library:getSaved()};
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.href=url;link.download='FRAME-before-screenshot-restore.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function unknownEntries(){
  return [...modal.querySelectorAll('[data-frame98-unknown]')].map((field,i)=>({
    title:field.value.trim(),query:field.value.trim(),
    sourceStatus:collection.uncertain[i].status,status:statusOf(collection.uncertain[i].status)
  })).filter(x=>x.title.length>=3);
}
function updateSummary(){
 if(!modal)return;
 const saved=getSaved(),names=existingNames(saved);
 const known=collection.items.filter(x=>names.has(normalize(x.title))).length;
 const selected=[...modal.querySelectorAll('.frame98-select:checked')].length;
 const already=results.filter(r=>r.already).length;
 const needing=results.filter(r=>!r.already&&(!r.options.length||r.score<88)).length;
 modal.querySelector('#frame98-summary').innerHTML=
   '<span><strong>'+saved.length+'</strong> saved seasons now</span>'+
   '<span><strong>'+collection.items.length+'</strong> identified in screenshots</span>'+
   '<span><strong>'+(results.length?already:known)+'</strong> already recognized</span>'+
   (results.length?'<span><strong>'+selected+'</strong> selected to add</span>':'');
 const restoreBtn=modal.querySelector('.frame98-restore');
 restoreBtn.disabled=scanRunning||selected===0;
 restoreBtn.textContent='Restore '+selected+' selected '+(selected===1?'title':'titles');
}
function sampleResults(){
 const names=existingNames(getSaved());
 return collection.items.filter(item=>!names.has(normalize(item.title)));
}
async function fetchBatch(batch){
 const fields='id idMal title { english romaji native } synonyms coverImage { large extraLarge } episodes format seasonYear description(asHtml:false)';
 const clauses=batch.map((x,i)=>'q'+i+':Page(page:1,perPage:5){media(type:ANIME,isAdult:false,search:'+JSON.stringify(x.query||x.title)+'){'+fields+'}}').join(' ');
 const query='query ScreenshotRestore { '+clauses+' }';
 for(let attempt=0;attempt<2;attempt++){
   controller=new AbortController();
   const timeout=setTimeout(()=>controller?.abort(),15000);
   try{
     const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query}),signal:controller.signal});
     if(!response.ok)throw Error('Catalog HTTP '+response.status);
     const json=await response.json();
     if(json.errors&&(!json.data||!Object.keys(json.data).length))throw Error('Catalog rejected search');
     return batch.map((_,i)=>json.data?.['q'+i]?.media||[]);
   }catch(err){
     if(attempt===1)throw err;
     await new Promise(resolve=>setTimeout(resolve,850));
   }finally{clearTimeout(timeout);controller=null}
 }
 return batch.map(()=>[]);
}
async function scan(){
 if(!modal||scanRunning)return;
 scanRunning=true;results=[];
 const all=[...collection.items,...unknownEntries()];
 const progress=modal.querySelector('#frame98-progress');
 const scanBtn=modal.querySelector('.frame98-scan');
 const restoreBtn=modal.querySelector('.frame98-restore');
 scanBtn.disabled=true;restoreBtn.disabled=true;
 progress.textContent='Checking your saved library and finding official anime posters…';
 const saved=getSaved();
 const toSearch=[];
 for(const item of all){
   if(saved.some(x=>normalize(x.title)===normalize(item.title))){
     results.push({item,options:[],chosen:0,score:100,already:true,error:''});
   }else toSearch.push(item);
 }
 let completed=0,errors=0;
 for(let start=0;start<toSearch.length;start+=6){
   if(!modal||!modal.isConnected)break;
   const batch=toSearch.slice(start,start+6);
   try{
     const listings=await fetchBatch(batch);
     batch.forEach((item,i)=>{
       const candidates=(listings[i]||[]).filter(m=>m&&m.id&&m.title).map(m=>({...m,_score:confidence(item,m)})).sort((a,b)=>b._score-a._score).slice(0,5);
       const best=candidates[0]||null;
       results.push({item,options:candidates,chosen:0,score:best?best._score:0,already:best?have(item,best):false,error:''});
     });
   }catch(err){
     errors+=batch.length;
     batch.forEach(item=>results.push({item,options:[],chosen:0,score:0,already:false,error:'Catalog unavailable; retry Find official matches'}));
   }
   completed+=batch.length;
   progress.textContent='Checked '+completed+' / '+toSearch.length+' titles'+(errors?' · '+errors+' awaiting retry':'')+'…';
   await new Promise(resolve=>setTimeout(resolve,380));
 }
 if(!modal||!modal.isConnected)return;
 scanRunning=false;scanBtn.disabled=false;
 scanBtn.textContent='Search again ↻';
 const found=results.filter(r=>!r.already&&r.options.length&&r.score>=88).length;
 progress.textContent='Matched '+found+' missing anime confidently. '+results.filter(r=>r.already).length+' appear saved already. '+results.filter(r=>!r.already&&r.score<88).length+' need review or a retry.';
 renderRows();
}
function chooseMatch(index,choice){
 const r=results[index];if(!r||!r.options[choice])return;
 r.chosen=choice;
 r.score=r.options[choice]._score;
 r.already=have(r.item,r.options[choice]);
 const row=modal.querySelector('[data-frame98-row="'+index+'"]');
 if(!row)return;
 row.querySelector('.frame98-select').checked=!r.already;
 const image=row.querySelector('.frame98-match-cover');
 image.src=coverOf(r.options[choice]);image.hidden=!image.src;
 const flag=row.querySelector('.frame98-match-flag');
 flag.textContent=r.already?'Already saved':'Manually selected';
 flag.className='frame98-match-flag '+(r.already?'saved':'review');
 updateSummary();
}
function renderRows(){
 if(!modal)return;
 const box=modal.querySelector('#frame98-matches');
 box.innerHTML='<h3>Review official matches</h3><p>Confident matches are selected automatically. Uncertain results stay unchecked until you select a match. You can also change the status before restoring.</p>'+
 results.map((r,i)=>{
   const best=r.options[r.chosen];
   const isConfident=!r.already&&!!best&&r.score>=88;
   const flag=r.already?'Already saved':!best?'Not matched':isConfident?'Matched':'Needs review';
   return '<div class="frame98-match" data-frame98-row="'+i+'">'+
    '<input class="frame98-select" data-index="'+i+'" aria-label="Add '+escapeHtml(r.item.title)+'" type="checkbox" '+(isConfident?'checked':'')+' '+(r.already||!best?'disabled':'')+'>'+
    (best&&coverOf(best)?'<img class="frame98-match-cover" loading="lazy" src="'+escapeHtml(coverOf(best))+'" alt="">':'<div class="frame98-no-poster">?</div>')+
    '<div class="frame98-match-data"><strong>'+escapeHtml(r.item.title)+'</strong>'+
    '<small>'+escapeHtml(r.item.sourceStatus)+'</small>'+
    '<span class="frame98-match-flag '+(r.already?'saved':isConfident?'matched':'review')+'">'+flag+'</span>'+
    (best?'<label>Catalog match<select class="frame98-candidate" data-index="'+i+'">'+r.options.map((m,j)=>'<option value="'+j+'" '+(j===r.chosen?'selected':'')+'>'+escapeHtml(nameOf(m))+(m.seasonYear?' · '+m.seasonYear:'')+'</option>').join('')+'</select></label>':'<p class="frame98-error">'+escapeHtml(r.error||'Official anime listing not found. Search again or check the screenshot title.')+'</p>')+
    (best&&!r.already?'<label>Restore status<select class="frame98-status" data-index="'+i+'">'+['Watching','Up to Date','Plan to Watch','Completed','On Hold'].map(s=>'<option '+(s===r.item.status?'selected':'')+'>'+escapeHtml(s)+'</option>').join('')+'</select></label>':'')+
    '</div></div>';
 }).join('');
 updateSummary();
}
function restore(){
 if(!modal||scanRunning)return;
 const rows=[...modal.querySelectorAll('.frame98-select:checked')];
 if(!rows.length)return;
 const saved=getSaved();
 const planned=[],dupes=[];
 for(const control of rows){
   const index=Number(control.dataset.index),r=results[index],selected=r?.options[r?.chosen];
   if(!selected||!r||have(r.item,selected)){dupes.push(r?.item?.title);continue}
   const title=nameOf(selected)||r.item.title;
   const candidateId=selected.idMal!=null?String(selected.idMal):'ani-'+selected.id;
   if(saved.some(entry=>isSame(entry,r.item,selected))||planned.some(entry=>String(entry.id)===candidateId||normalize(entry.title)===normalize(title))){dupes.push(r.item.title);continue}
   const row=control.closest('.frame98-match');
   const status=row?.querySelector('.frame98-status')?.value||r.item.status;
   planned.push({id:candidateId,title,poster:coverOf(selected),total:Number(selected.episodes)>0?Number(selected.episodes):null,watched:0,status:statusOf(status),type:selected.format||'Anime',synopsis:String(selected.description||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,1200),frameRecoveredFromScreenshots:true});
 }
 if(!planned.length){modal.querySelector('#frame98-progress').textContent='These anime are already saved. Nothing was changed.';return}
 const ok=confirm('Restore '+planned.length+' missing anime to FRAME? Existing anime and episode progress will not be changed. Confirm to save on this device.');
 if(!ok)return;
 try{
   const before=getSaved();
   try{if(!localStorage.getItem('frame98_backup_before_restore'))localStorage.setItem('frame98_backup_before_restore',JSON.stringify(before))}catch{}
   // Read the latest library again immediately before committing to avoid overwriting edits.
   const current=getSaved(),latest=current.concat(planned.filter(item=>!current.some(a=>String(a.id)===String(item.id)||normalize(a.title)===normalize(item.title))));
   const added=latest.length-current.length;
   if(added===0){modal.querySelector('#frame98-progress').textContent='All selected entries were already present. Nothing changed.';return}
   localStorage.setItem(KEY,JSON.stringify(latest));
   try{sessionStorage.setItem('frame98_restored_count',String(added))}catch{}
   location.reload();
 }catch(err){modal.querySelector('#frame98-progress').textContent='Could not save the restore on this device. Your existing library was not changed. You can download a backup and retry.'}
}
pageEntry.querySelector('.frame98-open').addEventListener('click',popup);
try{
 const recently=Number(sessionStorage.getItem('frame98_restored_count')||0);
 if(recently>0){
   sessionStorage.removeItem('frame98_restored_count');
   const message=document.createElement('p');
   message.className='frame98-success';
   message.textContent='Restored '+recently+' missing anime from your screenshots. Existing watch progress was preserved.';
   pageEntry.append(message);
 }
}catch{}
})();