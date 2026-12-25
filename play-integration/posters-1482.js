/* Display-only repair: artwork is always from the exact existing anime record. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else {root.FramePosters1482=api;root.addEventListener('DOMContentLoaded',()=>api.mount(root),{once:true});}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const CARD_IMAGE='#results .cover img,#saved .cover img,#frame124-series .frame127-cover img';
const IMAGE=CARD_IMAGE+',.frame-trending-poster,.frame-trending-mini-cover img,img[data-frame1482-detail]';
function savedCover(entries,index,covers,S){
 for(const entry of entries||[]){
  const hit=index.lookupLegacy(entry?.id);
  if(hit.status!=='matched')continue;
  const item=S.toItem(hit.row,index,covers);
  if(item?.images?.webp?.image_url)return {title:hit.row.title,...item.images.webp};
 }
 return null;
}
function imageState(img){
 if(!img?.getAttribute('src'))return 'missing';
 if(!img.complete)return 'loading';
 return img.naturalWidth>0?'ready':'failed';
}
function nextSource(img,failed){
 const current=img.getAttribute('src');
 if(current)failed.add(current);
 for(const candidate of [img.dataset.posterFallback,img.dataset.frame1482Fallback]){
  if(candidate&&/^https:\/\//i.test(candidate)&&!failed.has(candidate)&&candidate!==current)return candidate;
 }
 return null;
}
function mount(win){
 const doc=win.document,S=win.FrameIndependentSearch;
 if(!S)return;
 const roots=[doc.getElementById('results'),doc.getElementById('saved'),doc.getElementById('frame124-series'),doc.querySelector('.frame-trending'),doc.getElementById('detail-body')].filter(Boolean);
 if(!roots.length)return;
 const attempts=new WeakMap(),recoveries=new WeakSet();
 let queued=false,context=null,loading=null,failedAt=0;
 function placeholder(box,text){
  let label=box.querySelector('.frame1482-poster-label');
  if(!text){label?.remove();return;}
  if(!label){label=doc.createElement('span');label.className='frame1482-poster-label';label.setAttribute('aria-hidden','true');box.append(label);}
  if(label.textContent!==text)label.textContent=text;
 }
 function group(card,groups){
  const season=card.dataset.frameSeason, key=card.dataset.group??card.dataset.hunterKey;
  if(season)return groups.flatMap(g=>g.items).filter(x=>String(x.id)===season);
  return groups.find(g=>String(g.key)===key)?.items||[];
 }
 function inspect(img,forceError=false){
  let state=forceError?'failed':imageState(img);
  if(state==='failed'){
   const tried=attempts.get(img)||new Set();attempts.set(img,tried);
   const next=nextSource(img,tried);
   if(next){img.hidden=false;img.style.removeProperty('display');img.dataset.framePosterState='loading';img.src=next;state='loading'}
  }
  img.dataset.framePosterState=state;
  if(state==='ready'){img.hidden=false;img.style.removeProperty('display');}
  else if(state==='failed'||state==='missing'){img.hidden=true;}
  const box=img.closest('.cover,.frame127-cover');
  if(box&&img.matches(CARD_IMAGE)){
   if(state==='ready'||state==='loading')box.querySelector('.frame102-poster-fallback,.frame124-poster-placeholder')?.remove();
   placeholder(box,state==='ready'?null:state==='loading'?'Loading poster…':S.enabled()?'Poster unavailable':'Posters off');
  }
  return state;
 }
 function refresh(){
  queued=false;
  for(const img of doc.querySelectorAll(IMAGE))inspect(img);
  for(const box of doc.querySelectorAll('#results .anime[data-id] .cover')){
   if(!box.querySelector('img'))placeholder(box,S.enabled()?'Poster unavailable':'Posters off');
  }
  if(!S.enabled())return;
  const cards=[...doc.querySelectorAll('#saved .frame96-library-card,#frame124-series .frame124-series')];
  const missing=cards.filter(card=>{const box=card.querySelector('.cover,.frame127-cover'),img=box?.querySelector('img');return box&&!recoveries.has(box)&&(!img||['missing','failed'].includes(imageState(img)));});
  if(!missing.length)return;
  if(!context){
   // Avoid tight request loops when the optional catalog file is temporarily unavailable.
   if(!loading&&win.navigator.onLine!==false&&Date.now()-failedAt>=10000)loading=S.catalog().then(async data=>{
    const covers=await S.previewCovers(data.digest);if(covers){context={index:data.index,covers};schedule()}else failedAt=Date.now();
   }).catch(()=>{failedAt=Date.now()}).finally(()=>{loading=null});
   return;
  }
  const groups=win.frameGetSeriesGroups?.()||[];
  for(const card of missing){
   const box=card.querySelector('.cover,.frame127-cover');if(!box||!box.isConnected)continue;
   recoveries.add(box);
   const cover=savedCover(group(card,groups),context.index,context.covers,S);if(!cover)continue;
   let im=box.querySelector('img');
   if(!im){im=doc.createElement('img');box.prepend(im);}
   const tried=attempts.get(im)||new Set();attempts.set(im,tried);
   const urls=[cover.large_image_url,cover.image_url].filter((v,i,a)=>v&&!tried.has(v)&&a.indexOf(v)===i);
   if(!urls.length)continue;
   im.alt=cover.title;im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.style.removeProperty('display');im.hidden=false;
   im.dataset.frame1482Fallback=urls[1]||'';im.dataset.framePosterState='loading';
   box.querySelector('.frame102-poster-fallback,.frame124-poster-placeholder')?.remove();placeholder(box,'Loading poster…');
   im.src=urls[0];
  }
 }
 function schedule(){if(!queued){queued=true;win.requestAnimationFrame(refresh);}}
 const observer=new win.MutationObserver(changes=>{
  if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&!n.classList.contains('frame1482-poster-label'))))schedule();
 });
 for(const r of roots)observer.observe(r,{childList:true,subtree:true});
 doc.addEventListener('load',e=>{if(e.target?.matches?.(IMAGE)){inspect(e.target);schedule()}},true);
 doc.addEventListener('error',e=>{if(e.target?.matches?.(IMAGE)){inspect(e.target,true);schedule()}},true);
 win.addEventListener('online',()=>{
  failedAt=0;
  // A genuine reconnection affords one fresh attempt, using the same URL.
  for(const im of doc.querySelectorAll(IMAGE)){
   if(imageState(im)!=='failed')continue;
   const src=im.getAttribute('src');if(!src||!/^https:\/\//i.test(src))continue;
   attempts.delete(im);im.hidden=false;im.style.removeProperty('display');im.dataset.framePosterState='loading';im.src=src;
  }
  schedule();
 });
 schedule();
}
return {savedCover,imageState,nextSource,mount};
});
