/* FRAME 154.1 private-only exact-record poster display. No image bytes bundled. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {root.FramePrivateCards1541=api;root.addEventListener('DOMContentLoaded',()=>api.mount(root),{once:true})}
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const PREF='frame1541_private_reference_covers';
const SELECT='#results article.anime[data-id],#saved article.anime[data-id],#saved article.anime[data-frame-season],#saved article.anime[data-group],#frame124-series [data-frame-season]';
function key(row){
 if(!row||typeof row.title!=='string')return null;
 const sorted=a=>Array.isArray(a)?[...new Set(a)].sort():[];
 return JSON.stringify([row.title,row.year??null,row.type??null,row.episodes??null,sorted(row.ids),sorted(row.sources)]);
}
function makeReferences(D,rows,raw){
 const counts=new Map(),seen=new Set(),ambiguous=new Set(),out=new Map();
 for(const row of rows){const k=key(row);if(k)counts.set(k,(counts.get(k)||0)+1)}
 for(const entry of raw){
  const row=D.compact(entry),k=key(row);
  if(!k||counts.get(k)!==1)continue;
  if(seen.has(k)){ambiguous.add(k);out.delete(k);continue}
  seen.add(k);
  const thumb=D.previewCoverURL(entry.thumbnail),full=D.previewCoverURL(entry.picture);
  if(thumb||full)out.set(k,{key:k,poster:thumb||full,full:full||thumb});
 }
 for(const k of ambiguous)out.delete(k);
 return [...out.values()];
}
function parseReferences(D,data,digest){
 if(!data||data.sourceSHA256!==digest||!Array.isArray(data.references))throw Error('Reference catalog identity mismatch');
 const map=new Map(),seen=new Set(),blocked=new Set();
 for(const item of data.references){
  if(typeof item?.key!=='string'||item.key.length>12000)continue;
  const k=item.key;
  if(seen.has(k)){blocked.add(k);map.delete(k);continue}
  seen.add(k);
  const poster=D.previewCoverURL(item.poster),full=D.previewCoverURL(item.full);
  if(poster||full)map.set(k,[...new Set([poster,full].filter(Boolean))]);
 }
 for(const k of blocked)map.delete(k);
 return map;
}
function lookup(S,index,refs,id){
 if(typeof id!=='string'||!id)return null;
 const hit=index.lookupLegacy(id);
 if(hit.status!=='matched'||!hit.row||!S.toItem(hit.row,index,null))return null;
 return {row:hit.row,urls:refs.get(key(hit.row))||[]};
}
function sourceName(url){
 try{return {'cdn.myanimelist.net':'MyAnimeList','s4.anilist.co':'AniList','media.kitsu.io':'Kitsu'}[new URL(url).hostname]||'Catalog provider'}catch{return 'Catalog provider'}
}
function dateLabel(row){
 if(!Number.isSafeInteger(row.year)||row.year<1900)return 'Release year unavailable';
 const season={WINTER:'Winter',SPRING:'Spring',SUMMER:'Summer',FALL:'Fall'}[String(row.season).toUpperCase()];
 return [season,row.year].filter(Boolean).join(' ');
}
function enabled(win){try{return win.localStorage.getItem(PREF)!=='off'}catch{return true}}
function mount(win){
 const doc=win.document,S=win.FrameIndependentSearch,D=win.FramePlayCatalog;
 if(!S||!D)return;
 let context=null,loading=null,queued=false;const states=new WeakMap();
 const toggle=doc.getElementById('frame-private-cover-toggle');
 if(toggle){toggle.checked=enabled(win);toggle.addEventListener('change',()=>{
  try{win.localStorage.setItem(PREF,toggle.checked?'on':'off')}catch{}
  schedule();
 })}
 function prepare(){
  if(context||loading)return;
  loading=S.catalog().then(async data=>{
   const r=await win.fetch('./independent-data/private-cover-refs-1541.json',{credentials:'same-origin'});
   if(!r.ok)throw Error('Cover references unavailable');
   context={index:data.index,refs:parseReferences(D,await r.json(),data.digest)};
  }).catch(()=>{context={unavailable:true}}).finally(()=>{loading=null;schedule()});
 }
 function meta(card,value){
  let label=card.querySelector('.frame-private-card-meta');
  if(!label){label=doc.createElement('p');label.className='frame-private-card-meta';const title=card.querySelector('h3,.frame127-title-block strong');if(title)title.after(label);else card.append(label)}
  if(label.textContent!==value)label.textContent=value;
  return label;
 }
 function setStatus(state,desc,ready=false){
  state.box.classList.toggle('frame-private-cover-ready',ready);
  state.label.textContent=state.date+' · '+desc;
  if(state.img)state.img.dataset.state=ready?'ready':'pending';
 }
 function dispose(box){
  const old=states.get(box);
  if(old){old.dead=true;old.img?.remove();box.classList.remove('frame-private-cover-ready');states.delete(box)}
 }
 function decorate(card){
  let id=card.dataset.frameSeason||card.dataset.id,representative=false;
  if(!id&&card.dataset.group){
   const groups=(win.frameGetSeriesGroups?.()||[]).filter(g=>String(g.key)===card.dataset.group);
   if(groups.length===1&&groups[0].items?.[0]?.id!=null){id=String(groups[0].items[0].id);representative=groups[0].items.length>1}
  }
  const box=card.querySelector('.cover,.frame127-cover');
  if(!box||!id)return;
  const on=enabled(win),old=states.get(box);
  if(old&&old.id===id&&old.on===on)return;
  dispose(box);
  if(!context){prepare();return}
  if(context.unavailable){meta(card,'Cover references unavailable');return}
  const hit=lookup(S,context.index,context.refs,id);
  if(!hit){meta(card,'Exact cover unavailable');return}
  const date=(representative?'Representative: '+hit.row.title+' · ':'')+dateLabel(hit.row),label=meta(card,date+' · '+(on?'Checking cover…':'Covers off'));
  const state={id,on,box,label,date,img:null,dead:false};
  states.set(box,state);
  if(!on)return;
  if(!hit.urls.length){setStatus(state,'Cover unavailable');return}
  const img=doc.createElement('img');state.img=img;
  img.className='frame-private-poster';img.dataset.state='pending';img.alt=hit.row.title+' cover';
  img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.draggable=false;
  let cursor=0;const current=()=>!state.dead&&states.get(box)===state;
  function load(){
   if(!current())return;
   if(cursor>=hit.urls.length){setStatus(state,'Cover unavailable');img.removeAttribute('src');img.remove();return}
   setStatus(state,'Loading cover…');img.src=hit.urls[cursor++];
  }
  img.addEventListener('load',()=>{if(current()&&img.naturalWidth>0)setStatus(state,'Cover: '+sourceName(img.src),true)});
  img.addEventListener('error',()=>{if(current())load()});
  box.prepend(img);load();
 }
 function scan(){
  queued=false;
  if(!context)prepare();
  for(const card of doc.querySelectorAll(SELECT))decorate(card);
 }
 function schedule(){if(!queued){queued=true;win.requestAnimationFrame(scan)}}
 const observer=new win.MutationObserver(changes=>{
  if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&!n.classList.contains('frame-private-poster')&&!n.classList.contains('frame-private-card-meta'))))schedule();
 });
 observer.observe(doc.body,{childList:true,subtree:true});
 schedule();
}
return {key,makeReferences,parseReferences,lookup,sourceName,dateLabel,mount};
});
