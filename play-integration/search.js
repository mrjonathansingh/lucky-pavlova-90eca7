/* FRAME independent search bridge — no calls to AniList/Jikan for typed search. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./provider.js'):root.FramePlayCatalog);if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameIndependentSearch=api})(typeof window!=='undefined'?window:globalThis,function(D){
'use strict';
const PAGE=25,MAX=100;
const explicit=r=>!Array.isArray(r?.tags)||r.tags.some(t=>/(?:\bhentai\b|\bexplicit sexual content\b|\bpornography\b|\bsexual violence\b|\badult animation\b)/i.test(String(t)))||r.type==='HENTAI';
function toItem(row,index,covers){
 if(!row||explicit(row))return null;
 const ids=row.ids||[];
 const candidates=[...ids.filter(x=>/^mal:\d+$/.test(x)).map(x=>x.slice(4)),...ids.filter(x=>/^ani:\d+$/.test(x)).map(x=>'ani-'+x.slice(4))];
 // Reject ambiguous ID mappings; never infer a season from its title.
 const id=candidates.find(x=>{const hit=index.lookupLegacy(x);return hit.status==='matched'&&hit.row===row});
 if(!id)return null;
 const cover=D.previewCoverURL(covers?.get(D.coverKey(row)));
 return {mal_id:id,title:row.title,episodes:row.episodes,type:row.type,seasonYear:row.year,releaseStatus:({FINISHED:'FINISHED',ONGOING:'RELEASING',UPCOMING:'NOT_YET_RELEASED'})[row.status]||'',images:cover?{webp:{image_url:cover,large_image_url:cover}}:{},frameIndependent:true};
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
  if(d.sourceSHA256!==digest||!Array.isArray(d.covers))throw Error('Cover list does not match catalog');
  return new Map(d.covers.map(x=>[x.key,x.poster]))
 }).catch(()=>{coverPromise=null;return null});
 return coverPromise;
}
async function search(q,p=1){const data=await catalog();const enabled=typeof document!=='undefined'&&document.getElementById('frame-independent-cover-toggle')?.checked;const covers=enabled?await previewCovers(data.digest):null;return searchPage(data.index,q,p,covers)}
return {search,searchPage,toItem,prepare,catalog,previewCovers};
});
