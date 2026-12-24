/* FRAME 146: verified snapshot browsing, exact-title details and local recommendations. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./provider.js'):root.FramePlayCatalog,typeof module==='object'&&module.exports?require('./search.js'):root.FrameIndependentSearch);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameCatalog146=api;
})(typeof window!=='undefined'?window:globalThis,function(D,S){
'use strict';
const MODE='frame146_catalog_mode_v1',PAGE=25,SNAPSHOT='Dec 6, 2026';
const eligible=(r,index)=>!!S.toItem(r,index,null);
const score=r=>typeof r.score==='number'&&Number.isFinite(r.score)&&r.score>=1&&r.score<=10?r.score:null;
const year=r=>Number.isSafeInteger(r.year)?r.year:0;
const sorting=(a,b)=>(score(b)??0)-(score(a)??0)||year(b)-year(a)||a.title.localeCompare(b.title);
function enable(storage){try{return storage.getItem(MODE)!=='legacy'}catch{return true}}
function enabled(){try{return typeof window==='undefined'||enable(window.localStorage)}catch{return true}}
function rowsFor(index,mode){
 const rows=index.rows().filter(r=>eligible(r,index)&&['TV','ONA','MOVIE','OVA','SPECIAL'].includes(r.type));
 if(mode==='popular')return rows.filter(r=>score(r)!==null).sort(sorting);
 if(mode==='crunchyroll')return rows.filter(r=>r.status==='UPCOMING'&&year(r)>=2026).sort((a,b)=>year(a)-year(b)||a.title.localeCompare(b.title));
 // This is a pinned release-status snapshot, not a claim of live trend data.
 return rows.filter(r=>r.status==='ONGOING'&&['TV','ONA'].includes(r.type)&&year(r)>=2025).sort(sorting);
}
function browsePage(index,mode,p,covers){
 if(!Number.isSafeInteger(p)||p<1||p>100)return [];
 return rowsFor(index,mode).slice((p-1)*PAGE,p*PAGE).map(r=>S.toItem(r,index,covers)).filter(Boolean);
}
function relations(index,row){
 const seen=new Set([D.mappingKey(row)]),out=[];
 for(const id of Array.isArray(row.relatedIds)?row.relatedIds:[]){
  const r=index.lookupSource(id),key=r&&D.mappingKey(r);
  if(!key||seen.has(key)||!eligible(r,index))continue;
  seen.add(key);out.push(r);
 }
 return out.sort((a,b)=>year(a)-year(b)||a.title.localeCompare(b.title)).slice(0,30);
}
const tags=r=>new Set((Array.isArray(r.tags)?r.tags:[]).map(D.normalize).filter(t=>t.length>2&&!['anime','japanese','animation','television','tv'].includes(t)));
function recommendations(index,row,limit=8){
 const source=tags(row),excluded=new Set([D.mappingKey(row),...relations(index,row).map(D.mappingKey)]);
 if(source.size<2)return [];
 return index.rows().flatMap(r=>{
  if(excluded.has(D.mappingKey(r))||!eligible(r,index))return [];
  const t=tags(r),intersection=[...source].filter(x=>t.has(x));
  return intersection.length>=2?[{row:r,shared:intersection,similarity:intersection.length/(source.size+t.size-intersection.length)}]:[];
 }).sort((a,b)=>b.similarity-a.similarity||sorting(a.row,b.row)).slice(0,limit);
}
function exactSaved(index,row,library){
 const key=D.mappingKey(row);
 return library.some(a=>{const hit=index.lookupLegacy(a.id);return hit.status==='matched'&&D.mappingKey(hit.row)===key});
}
function newEntry(index,row,library,poster=''){
 if(!eligible(row,index)||exactSaved(index,row,library))return null;
 const item=S.toItem(row,index,null);
 return {id:String(item.mal_id),title:row.title,poster,total:row.episodes??null,watched:0,status:'Plan to Watch',type:row.type,
  releaseStatus:item.releaseStatus,startYear:row.year||0,releaseDate:row.year?{year:row.year,month:null,day:null}:null};
}
const browseCache=new Map();
async function context(){
 const data=await S.catalog();
 const use=S.enabled();
 return {index:data.index,covers:use?await S.previewCovers(data.digest):null};
}
async function browse(mode,p=1){
 const {index,covers}=await context(),key=mode+'|'+p+'|'+!!covers;
 if(!browseCache.has(key)){if(browseCache.size>30)browseCache.clear();browseCache.set(key,browsePage(index,mode,p,covers))}
 return browseCache.get(key);
}
async function home(){
 const {index,covers}=await context();
 return rowsFor(index,'discover').slice(0,7).map(r=>{
  const i=S.toItem(r,index,covers),image=i.images?.webp?.image_url||'',full=i.images?.webp?.large_image_url||image;
  return {title:{english:r.title},format:r.type,seasonYear:r.year,episodes:r.episodes,coverImage:{large:image,extraLarge:full},description:[r.studios?.length?'Studio: '+r.studios.join(', '):'',score(r)!==null?'Snapshot rating: '+score(r).toFixed(2)+'/10':''].filter(Boolean).join(' · ')};
 });
}
function installToggle(){
 const target=document.getElementById('frame-independent-cover-option');if(!target)return;
 const label=document.createElement('label'),input=document.createElement('input');label.id='frame146-catalog-mode';input.type='checkbox';input.checked=enabled();
 label.append(input,document.createTextNode(' Independent catalog for browse and details'));target.after(label);
 input.addEventListener('change',()=>{try{localStorage.setItem(MODE,input.checked?'independent':'legacy');location.reload()}catch{input.checked=enabled()}});
 if(enabled()){
  for(const [view,title] of [['popular','Top rated'],['crunchyroll','Upcoming']]){const b=document.querySelector('#tabs [data-view="'+view+'"]');if(b)b.textContent=title}
  for(const b of document.querySelectorAll('button'))if(b.textContent.trim()==='Trending now'){
   const nodes=[...b.querySelectorAll('span')];const label=nodes.find(n=>n.textContent.trim()==='Trending now');if(label)label.textContent='Airing picks';
  }
 }
}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const button=(txt,fn)=>{const b=el('button',txt);b.type='button';b.addEventListener('click',fn);return b};
async function render(id,{body,alive,library,onSave,onOpen,onLegacy,poster}){
 body.replaceChildren(el('p','Loading independent catalog…','section-note'));
 let data;
 try{data=await context()}catch{if(alive())body.replaceChildren(el('p','Independent catalog unavailable.'),button('Open original details',()=>onLegacy()));return}
 if(!alive())return;
 const {index,covers}=data,hit=index.lookupLegacy(id),row=hit.row;
 if(!row||!eligible(row,index)){body.replaceChildren(el('p','No unambiguous independent catalog record. No title or season guessed.'),button('Open original details',()=>onLegacy()));return}
 const item=S.toItem(row,index,covers),pic=poster||item.images?.webp?.large_image_url||'';
 const head=el('div',null,'detail-head'),copy=el('div');
 if(pic){const img=el('img');img.alt=row.title;img.referrerPolicy='no-referrer';const fallback=item.images?.webp?.image_url;img.addEventListener('error',()=>{if(fallback&&img.src!==fallback)img.src=fallback;else img.hidden=true});img.src=pic;head.append(img)}
 const save=button(exactSaved(index,row,library())?'✓ Saved to My List':'Save this anime',async()=>{
  save.disabled=true;try{await onSave(row,index,pic);save.textContent=exactSaved(index,row,library())?'✓ Saved to My List':'Save this anime'}finally{save.disabled=exactSaved(index,row,library())}
 });save.className='detail-add';save.disabled=exactSaved(index,row,library());
 copy.append(el('h2',row.title),el('p',[row.type,row.season&&row.season!=='UNDEFINED'?row.season.toLowerCase():null,row.year,row.episodes?row.episodes+' episodes':null].filter(Boolean).join(' · ')),save);
 head.append(copy);body.replaceChildren(head);
 const meta=el('div',null,'frame146-meta');
 meta.append(el('h3','About this anime'),el('p','Independent catalog · '+SNAPSHOT));
 const facts=[['Release status',row.status],['Rating',score(row)!==null?score(row).toFixed(2)+' / 10 (snapshot aggregate)':null],['Studio',row.studios?.join(', ')],['Runtime',row.duration?Math.round(row.duration/60)+' min per episode':null],['Tags',row.tags?.slice(0,10).join(' · ')]].filter(x=>x[1]);
 for(const [k,v] of facts){const p=el('p');p.append(el('strong',k+': '),document.createTextNode(v));meta.append(p)}
 meta.append(el('p','Full synopsis is not supplied by this catalog.'));
 body.append(meta);
 const linked=el('div',null,'season-list frame146-relations');
 for(const rel of relations(index,row)){const r=S.toItem(rel,index,covers);if(r)linked.append(button(rel.title+' · '+(rel.year||'Year unknown'),()=>onOpen(r.mal_id)))}
 body.append(el('h3','Related anime'),el('p','Source-listed relationships; not automatically treated as seasons or saved together.','section-note'),linked);
 if(!linked.children.length)linked.append(el('p','No verified related anime listed.'));
 const guide=el('div',null,'section-note');body.append(el('h3','Episode guide'),guide);
 guide.textContent=row.episodes?row.episodes+' episodes listed. Detailed episode information requires a confirmed TVmaze link.':'Episode count unavailable. Link a saved season in Schedule.';
 const rec=el('div',null,'season-list frame146-relations');body.append(el('h3','Similar anime'),el('p','Suggestions based on matching catalog tags.','section-note'),rec);
 for(const {row:r,shared} of recommendations(index,row)){const ri=S.toItem(r,index,covers);if(ri)rec.append(button(r.title+' · '+shared.slice(0,3).join(', '),()=>onOpen(ri.mal_id)))}
 if(!rec.children.length)rec.append(el('p','Not enough matching tags for recommendations.'));
 body.append(button('Open original details and full episode guide',()=>onLegacy(item)));
 try{
  const service=window.FrameIndependentLinks.browser();await service.ready();
  const active=service.current().filter(m=>m.key===D.mappingKey(row));if(!alive()||!active.length)return;
  guide.textContent='Loading confirmed TVmaze episodes…';
  const tv=D.makeTVmaze(service.fetchTV),episodes=[];
  for(const show of [...new Set(active.map(m=>m.showId))]){if(!alive())return;for(const e of await tv.episodes(show,{fresh:true})){const match=window.FrameIndependentLinks.matchEpisode({...e,showId:show},active);if(match)episodes.push({number:match.episode,name:e.name,date:e.airdate})}}
  if(!alive())return;
  guide.replaceChildren(el('p','Confirmed TVmaze range · '+episodes.length+' listed episodes'));
  episodes.sort((a,b)=>a.number-b.number);
  let page=0;const list=el('div'),controls=el('div');
  function draw(){list.replaceChildren(...episodes.slice(page*50,page*50+50).map(e=>el('p','Episode '+e.number+(e.name?' · '+e.name:'')+(e.date?' · '+e.date:''))));controls.replaceChildren(button('Previous',()=>{if(page>0){page--;draw()}}),el('span',' '+(page+1)+' / '+Math.max(1,Math.ceil(episodes.length/50))+' '),button('Next',()=>{if((page+1)*50<episodes.length){page++;draw()}}))}
  guide.append(list);if(episodes.length>50)guide.append(controls);draw();
 }catch{if(alive())guide.textContent='Confirmed episode information unavailable right now. Try again later.'}
}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',installToggle,{once:true});
return {enabled,enable,browsePage,rowsFor,relations,recommendations,exactSaved,newEntry,browse,home,render};
});
