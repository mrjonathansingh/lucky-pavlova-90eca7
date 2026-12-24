/* Display-only repair. Nothing here changes saved anime or watch progress. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.FramePosters1482=api;root.addEventListener('DOMContentLoaded',()=>api.mount(root),{once:true});}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
function savedCover(entries,index,covers,S){
 for(const entry of entries||[]){
  const hit=index.lookupLegacy(entry?.id);
  if(hit.status!=='matched')continue;
  const item=S.toItem(hit.row,index,covers);
  if(item?.images?.webp?.image_url)return {title:hit.row.title,...item.images.webp};
 }
 return null;
}
function mount(win){
 const doc=win.document,S=win.FrameIndependentSearch;
 if(!S)return;
 const roots=[doc.getElementById('results'),doc.getElementById('saved'),doc.getElementById('frame124-series')].filter(Boolean);
 if(!roots.length)return;
 let queued=false,context=null,loading=null;
 function placeholder(box,text){
  let label=box.querySelector('.frame1482-poster-label');
  if(!text){label?.remove();return;}
  if(!label){label=doc.createElement('span');label.className='frame1482-poster-label';box.append(label);}
  if(label.textContent!==text)label.textContent=text;
 }
 function validImage(img){return !!(img&&img.getAttribute('src')&&(!img.complete||img.naturalWidth>0));}
 function group(card,groups){
  const season=card.dataset.frameSeason, key=card.dataset.group??card.dataset.hunterKey;
  if(season)return groups.flatMap(g=>g.items).filter(x=>String(x.id)===season);
  return groups.find(g=>String(g.key)===key)?.items||[];
 }
 function refresh(){
  queued=false;
  for(const card of doc.querySelectorAll('#results .anime[data-id]')){
   const box=card.querySelector('.cover');if(!box)continue;
   const img=box.querySelector('img');
   placeholder(box,validImage(img)?null:S.enabled()?'Poster unavailable':'Posters off');
  }
  if(!S.enabled())return;
  const cards=[...doc.querySelectorAll('#saved .frame96-library-card,#frame124-series .frame124-series')];
  const missing=cards.filter(card=>{const box=card.querySelector('.cover,.frame127-cover');return box&&!validImage(box.querySelector('img'))&&!box.dataset.frame1482Attempted;});
  if(!missing.length)return;
  if(!context){
   if(!loading)loading=S.catalog().then(async data=>{const covers=await S.previewCovers(data.digest);if(covers){context={index:data.index,covers};schedule();}}).catch(()=>{}).finally(()=>{loading=null});
   return;
  }
  const groups=win.frameGetSeriesGroups?.()||[];
  for(const card of missing){
   const box=card.querySelector('.cover,.frame127-cover');if(!box||!box.isConnected)continue;
   const cover=savedCover(group(card,groups),context.index,context.covers,S);if(!cover)continue;
   box.dataset.frame1482Attempted='true';
   let im=box.querySelector('img');if(!im){im=doc.createElement('img');box.prepend(im);}
   im.alt=cover.title;im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.style.removeProperty('display');im.hidden=false;
   im.addEventListener('load',()=>{box.querySelector('.frame102-poster-fallback,.frame124-poster-placeholder')?.remove();},{once:true});
   im.addEventListener('error',()=>{
    if(cover.image_url&&im.src!==cover.image_url)im.src=cover.image_url;
    else {im.hidden=true;placeholder(box,'Poster unavailable');}
   });
   im.src=cover.large_image_url;
  }
 }
 function schedule(){if(!queued){queued=true;win.requestAnimationFrame(refresh);}}
 // React only to card insertion/removal; our status label changes are ignored.
 const observer=new win.MutationObserver(changes=>{
  if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&!n.classList.contains('frame1482-poster-label')&&n.tagName!=='IMG')))schedule();
 });
 for(const r of roots)observer.observe(r,{childList:true,subtree:true});
 doc.addEventListener('load',e=>{if(e.target?.matches?.('#results .cover img'))schedule() },true);
 doc.addEventListener('error',e=>{
  const im=e.target;if(!im?.matches)return;
  if(im.matches('#results .cover img,#saved .cover img,#frame124-series .frame127-cover img'))win.setTimeout(schedule,0);
  if(im.matches('.frame-trending-poster,.frame-trending-mini-cover img')){
   const fallback=im.dataset.frame1482Fallback;delete im.dataset.frame1482Fallback;
   if(fallback&&im.src!==fallback)im.src=fallback;else im.hidden=true;
  }
 },true);
 win.addEventListener('online',schedule);
 schedule();
}
return {savedCover,mount};
});
