/* FRAME independent search bridge — no calls to AniList/Jikan for typed search. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./provider.js'):root.FramePlayCatalog);if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameIndependentSearch=api})(typeof window!=='undefined'?window:globalThis,function(D){
'use strict';
const PAGE=25,MAX=100,POSTERS='frame1482_catalog_posters_v1';
function postersEnabled(storage){try{return !storage||storage.getItem(POSTERS)!=='off'}catch{return true}}
function enabled(){try{return postersEnabled(typeof window!=='undefined'?window.localStorage:null)}catch{return true}}
function installPosterPreference(){
 const toggle=document.getElementById('frame-independent-cover-toggle');if(!toggle)return;
 toggle.checked=enabled();
 toggle.addEventListener('change',()=>{try{window.localStorage.setItem(POSTERS,toggle.checked?'on':'off');window.location.reload()}catch{toggle.checked=enabled()}});
}
function exactCover(row,covers){
 const value=covers?.get(D.coverKey(row)),thumb=D.previewCoverURL(typeof value==='string'?value:value?.poster),full=D.previewCoverURL(typeof value==='object'?value?.full:null);
 if(!thumb&&!full)return null;
 return {image_url:thumb||full,large_image_url:full||thumb};
}
function mapCovers(d,digest){
 if(d.sourceSHA256!==digest||!Array.isArray(d.covers))throw Error('Cover list does not match catalog');
 const map=new Map(),ambiguous=new Set();
 for(const x of d.covers){
  if(typeof x?.key!=='string')continue;
  const poster=D.previewCoverURL(x.poster),full=D.previewCoverURL(x.full)||poster;
  if(!poster)continue;
  const previous=map.get(x.key);
  if(previous&&(previous.poster!==poster||previous.full!==full))ambiguous.add(x.key);
  else map.set(x.key,{poster,full});
 }
 for(const key of ambiguous)map.delete(key);
 return map;
}
const explicit=r=>!Array.isArray(r?.tags)||r.tags.some(t=>/(?:\bhentai\b|\bexplicit sexual content\b|\bpornography\b|\bsexual violence\b|\badult animation\b)/i.test(String(t)))||r.type==='HENTAI';
function toItem(row,index,covers){
 if(!row||explicit(row))return null;
 const ids=row.ids||[];
 const candidates=[...ids.filter(x=>/^mal:\d+$/.test(x)).map(x=>x.slice(4)),...ids.filter(x=>/^ani:\d+$/.test(x)).map(x=>'ani-'+x.slice(4))];
 // Reject ambiguous ID mappings; never infer a season from its title.
 const id=candidates.find(x=>{const hit=index.lookupLegacy(x);return hit.status==='matched'&&hit.row===row});
 if(!id)return null;
 const cover=exactCover(row,covers);
 return {mal_id:id,title:row.title,episodes:row.episodes,type:row.type,seasonYear:row.year,releaseStatus:({FINISHED:'FINISHED',ONGOING:'RELEASING',UPCOMING:'NOT_YET_RELEASED'})[row.status]||'',images:cover?{webp:cover}:{},frameIndependent:true};
}
function prepare(data){
 if(!data||data.snapshot!=='2026-49'||!Array.isArray(data.rows)||data.rows.length<30000)throw Error('Independent catalog unavailable');
 const index=D.createIndex(data.rows);if(index.count<30000)throw Error('Invalid independent catalog');
 return {index,digest:data.sourceSHA256};
}
function searchPage(index,q,p,covers){
 if(!Number.isSafeInteger(p)||p<1||p>4)return [];
 const seen=new Set(),out=[];
 for(const row of index.search(q,MAX)){
  const item=toItem(row,index,covers);if(!item||seen.has(item.mal_id))continue;seen.add(item.mal_id);out.push(item);
 }
 return out.slice((p-1)*PAGE,p*PAGE);
}
let catalogPromise,coverPromise;
async function json(url){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),35000);
 try{const r=await fetch(url,{signal:c.signal,credentials:'same-origin'});if(!r.ok)throw Error('Independent data unavailable');return await r.json()}finally{clearTimeout(t)}
}
async function catalog(){if(!catalogPromise)catalogPromise=json('./independent-data/catalog.json').then(prepare).catch(e=>{catalogPromise=null;throw e});return catalogPromise}
async function previewCovers(digest){
 if(!coverPromise)coverPromise=json('./independent-data/preview-covers.json').then(d=>{
  return mapCovers(d,digest)
 }).catch(()=>{coverPromise=null;return null});
 return coverPromise;
}
async function search(q,p=1){const data=await catalog();const covers=enabled()?await previewCovers(data.digest):null;return searchPage(data.index,q,p,covers)}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',installPosterPreference,{once:true});
return {search,searchPage,toItem,prepare,catalog,previewCovers,enabled,postersEnabled,mapCovers,exactCover,POSTERS};
});
