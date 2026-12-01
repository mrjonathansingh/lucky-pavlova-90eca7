/* FRAME 124 — Hunter Command Center data model.
   Pure, independently testable storage logic. The original FRAME watchlist
   (frame_fresh_library_v1) is NEVER rewritten by this module. */
(function(root,factory){
 'use strict';
 var api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.Frame124Data=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const KEY='frame124_hunter_v1';
 const SNAPSHOT_KEY='frame124_watch_snapshot_v1';
 const reserved=['__proto__','prototype','constructor'];
 const dict=()=>Object.create(null);
 const keyOf=value=>String(value==null?'':value).trim().slice(0,180);
 const validKey=value=>{const s=keyOf(value);return s&&!reserved.includes(s)?s:''};
 const clamp=(n,min,max)=>Number.isFinite(Number(n))?Math.min(max,Math.max(min,Math.floor(Number(n)))):min;
 const text=(s,max)=>String(s==null?'':s).slice(0,max);
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const entries=x=>Object.entries(obj(x)).filter(([k])=>!!validKey(k));
 const map=x=>{const out=dict();for(const [k,v] of entries(x))out[k]=v;return out};
 const newState=()=>({
  version:1,seriesRatings:dict(),seasonRatings:dict(),
  seriesNotes:dict(),seasonNotes:dict(),shelves:[],rewatches:dict(),activity:dict()
 });
 function sanitize(raw){
  const data=obj(raw),out=newState();
  for(const kind of ['seriesRatings','seasonRatings']){
   for(const [id,v] of entries(data[kind])){
    if(Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=10)out[kind][id]=Number(v);
   }
  }
  for(const kind of ['seriesNotes','seasonNotes']){
   for(const [id,n] of entries(data[kind])){
    const value=obj(n),body=text(value.text,4000);
    if(body.trim())out[kind][id]={text:body,spoiler:!!value.spoiler,
      updated:clamp(value.updated,0,9007199254740991)};
   }
  }
  const shelfNames=new Set();
  for(const shelf of Array.isArray(data.shelves)?data.shelves:[]){
   if(out.shelves.length>=32)break;
   const name=text(shelf?.name,36).trim(),id=validKey(shelf?.id);
   if(!id||name.length<2||shelfNames.has(name.toLowerCase()))continue;
   shelfNames.add(name.toLowerCase());
   out.shelves.push({id,name,seriesIds:[...new Set(
    (Array.isArray(shelf.seriesIds)?shelf.seriesIds:[]).map(validKey).filter(Boolean)
   )].slice(0,1000)});
  }
  for(const [id,r] of entries(data.rewatches)){
   const v=obj(r);
   const completed=clamp(v.completed,0,999);
   const current=clamp(v.current,0,100000);
   const active=!!v.active;
   if(completed||current||active)out.rewatches[id]={completed,current,active};
  }
  for(const [day,v] of entries(data.activity)){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day))continue;
   const o=obj(v),first=clamp(o.first,0,999999),rewatch=clamp(o.rewatch,0,999999);
   if(first||rewatch)out.activity[day]={first,rewatch};
  }
  const days=Object.keys(out.activity).sort();
  for(const day of days.slice(0,Math.max(0,days.length-120)))delete out.activity[day];
  return out;
 }
 function load(storage){
  try{return sanitize(JSON.parse(storage.getItem(KEY)||'null'))}catch{return newState()}
 }
 function persist(storage,state){
  try{storage.setItem(KEY,JSON.stringify(sanitize(state)));return true}catch{return false}
 }
 function rate(state,kind,id,value){
  const k=validKey(id),bucket=kind==='season'?'seasonRatings':'seriesRatings';
  const v=Number(value);
  if(!k||!Number.isInteger(v)||v<0||v>10)return false;
  if(v===0)delete state[bucket][k];
  else state[bucket][k]=v;
  return true;
 }
 function note(state,kind,id,body,spoiler,now){
  const k=validKey(id),bucket=kind==='season'?'seasonNotes':'seriesNotes';
  if(!k)return false;
  const v=text(body,4000).trim();
  if(!v)delete state[bucket][k];
  else state[bucket][k]={text:v,spoiler:!!spoiler,updated:Number.isFinite(now)?now:Date.now()};
  return true;
 }
 function createShelf(state,name,id){
  const clean=text(name,36).trim(),sid=validKey(id||('shelf-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)));
  if(clean.length<2||!sid||state.shelves.length>=32||state.shelves.some(s=>s.id===sid||s.name.toLowerCase()===clean.toLowerCase()))return null;
  const created={id:sid,name:clean,seriesIds:[]};state.shelves.push(created);return created;
 }
 function renameShelf(state,id,name){
  const clean=text(name,36).trim(),shelf=state.shelves.find(x=>x.id===id);
  if(!shelf||clean.length<2||state.shelves.some(x=>x!==shelf&&x.name.toLowerCase()===clean.toLowerCase()))return false;
  shelf.name=clean;return true;
 }
 function removeShelf(state,id){
  const before=state.shelves.length;
  state.shelves=state.shelves.filter(s=>s.id!==id);
  return state.shelves.length!==before;
 }
 function toggleShelf(state,id,seriesKey){
  const shelf=state.shelves.find(x=>x.id===id),key=validKey(seriesKey);
  if(!shelf||!key)return false;
  const index=shelf.seriesIds.indexOf(key);
  if(index===-1)shelf.seriesIds.push(key);else shelf.seriesIds.splice(index,1);
  return true;
 }
 function beginRewatch(state,id){
  const key=validKey(id);if(!key)return false;
  const old=state.rewatches[key]||{completed:0,current:0,active:false};
  if(old.active)return false;
  state.rewatches[key]={completed:old.completed,current:0,active:true};
  return true;
 }
 function advanceRewatch(state,id,delta,total){
  const key=validKey(id),r=state.rewatches[key];if(!r?.active)return 0;
  const previous=r.current,ceiling=Number.isFinite(Number(total))&&Number(total)>0?Math.floor(Number(total)):100000;
  r.current=clamp(previous+Number(delta||0),0,ceiling);
  return r.current-previous;
 }
 function finishRewatch(state,id){
  const key=validKey(id),r=state.rewatches[key];
  if(!r||!r.active)return false;
  r.completed=clamp(r.completed+1,0,999);r.current=0;r.active=false;
  return true;
 }
 function cancelRewatch(state,id){
  const key=validKey(id),r=state.rewatches[key];
  if(!r||!r.active)return false;
  r.active=false;r.current=0;return true;
 }
 function dayKey(date){
  const d=date instanceof Date?date:new Date(date||Date.now());
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 }
 function recordActivity(state,kind,quantity,date){
  const value=clamp(quantity,0,999999);
  if(!value)return;
  const day=dayKey(date),o=state.activity[day]||{first:0,rewatch:0};
  const bucket=kind==='rewatch'?'rewatch':'first';
  o[bucket]=clamp(o[bucket]+value,0,999999);
  state.activity[day]=o;
 }
 function captureProgress(storage,state,library,date){
  const next=dict();
  for(const anime of Array.isArray(library)?library:[]){
   const id=validKey(anime?.id);if(id)next[id]=clamp(anime.watched,0,999999);
  }
  let old=null;
  try{old=JSON.parse(storage.getItem(SNAPSHOT_KEY)||'null')}catch{}
  if(old&&typeof old==='object'&&!Array.isArray(old)){
   let delta=0;
   for(const [id,n] of Object.entries(next))
    if(Object.prototype.hasOwnProperty.call(old,id)&&Number.isFinite(Number(old[id])))
     delta+=Math.max(0,n-clamp(old[id],0,999999));
   if(delta)recordActivity(state,'first',delta,date);
  }
  try{storage.setItem(SNAPSHOT_KEY,JSON.stringify(next))}catch{}
  return old?Object.keys(next).reduce((n,id)=>n+Math.max(0,next[id]-clamp(old[id]??next[id],0,999999)),0):0;
 }
 function seriesKey(a){
  const raw=a?.seriesKey||a?.seriesName||a?.title||a?.id||'anime';
  return keyOf(raw).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9-]+/g,' ').trim()||keyOf(a?.id)||'anime';
 }
 function groups(library,provided){
  if(Array.isArray(provided)&&provided.length)
   return provided.filter(x=>Array.isArray(x?.items)&&x.items.length).map(x=>({
    key:validKey(x.key)||seriesKey(x.items[0]),
    name:text(x.name||x.items[0]?.seriesName||x.items[0]?.title||'Anime',160),
    items:x.items
   }));
  const out=new Map();
  for(const anime of Array.isArray(library)?library:[]){
   if(!anime||anime.id==null)continue;
   const key=seriesKey(anime);
   if(!out.has(key))out.set(key,{key,name:anime.seriesName||anime.title||'Anime',items:[]});
   out.get(key).items.push(anime);
  }
  return Array.from(out.values());
 }
 function planCandidates(list,provided){
  const all=groups(list,provided),candidates=[];
  for(const g of all){
   const entries=g.items.filter(a=>a.status==='Plan to Watch');
   if(entries.length)candidates.push({key:g.key,name:g.name,entry:entries[0],size:entries.length});
  }
  return candidates;
 }
 function randomPick(candidates,random){
  if(!Array.isArray(candidates)||!candidates.length)return null;
  const rng=typeof random==='function'?random:Math.random;
  const r=Number(rng());
  return candidates[Math.min(candidates.length-1,Math.max(0,Math.floor((Number.isFinite(r)?r:0)*candidates.length)))];
 }
 const genreName=x=>typeof x==='string'?x:typeof x?.name==='string'?x.name:'';
 function statistics(list,state,provided,catalog){
  const items=Array.isArray(list)?list:[],gs=groups(items,provided);
  const watched=items.reduce((n,a)=>n+clamp(a.watched,0,999999),0);
  const completedSeasons=items.filter(a=>a.status==='Completed').length;
  const completedSeries=gs.filter(g=>g.items.length&&g.items.every(a=>a.status==='Completed')).length;
  const rewatched=Object.values(state.rewatches||{}).reduce((n,r)=>n+clamp(r?.completed,0,999),0);
  const rewatchEpisodes=Object.values(state.rewatches||{}).reduce((n,r)=>n+clamp(r?.current,0,100000),0);
  const ratings=Object.values(state.seriesRatings||{}).concat(Object.values(state.seasonRatings||{}))
   .filter(v=>Number.isInteger(v)&&v>0);
  const genreById=new Map();
  for(const anime of Array.isArray(catalog)?catalog:[]){
   const id=validKey(anime?.mal_id??anime?.id);
   if(id)genreById.set(id,anime.genres);
  }
  const genres=new Map();
  let genreTagged=0;
  for(const anime of items){
   const names=anime.genres||genreById.get(keyOf(anime.id))||[];
   const unique=new Set((Array.isArray(names)?names:[]).map(genreName).filter(Boolean));
   if(unique.size)genreTagged++;
   for(const name of unique)genres.set(name,(genres.get(name)||0)+1);
  }
  return {
   seasons:items.length,series:gs.length,completedSeasons,completedSeries,watchedEpisodes:watched,
   estimatedHours:Math.round((watched+rewatchEpisodes)*24/60*10)/10,
   rewatchPasses:rewatched,rewatchInProgress:rewatchEpisodes,
   averageRating:ratings.length?Math.round(ratings.reduce((a,b)=>a+b,0)/ratings.length*10)/10:null,
   rated:ratings.length,genreTagged,
   topGenres:Array.from(genres.entries()).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([name,count])=>({name,count}))
  };
 }
 function merge(current,incoming){
  const a=sanitize(current),b=sanitize(incoming);
  for(const bucket of ['seriesRatings','seasonRatings','seriesNotes','seasonNotes'])
   for(const [id,v] of Object.entries(b[bucket])){
    if(!(id in a[bucket]))a[bucket][id]=v;
    else if(bucket.endsWith('Notes')&&v.updated>a[bucket][id].updated)a[bucket][id]=v;
   }
  for(const r of b.shelves){
   const match=a.shelves.find(x=>x.id===r.id||x.name.toLowerCase()===r.name.toLowerCase());
   if(match)match.seriesIds=[...new Set(match.seriesIds.concat(r.seriesIds))].slice(0,1000);
   else if(a.shelves.length<32)a.shelves.push(r);
  }
  for(const [id,r] of Object.entries(b.rewatches)){
   const cur=a.rewatches[id];
   if(!cur)a.rewatches[id]=r;
   else a.rewatches[id]={completed:Math.max(cur.completed,r.completed),
    current:Math.max(cur.current,r.current),active:cur.active||r.active};
  }
  for(const [day,x] of Object.entries(b.activity)){
   const cur=a.activity[day]||{first:0,rewatch:0};
   a.activity[day]={first:Math.max(cur.first,x.first),rewatch:Math.max(cur.rewatch,x.rewatch)};
  }
  return sanitize(a);
 }
 return {KEY,SNAPSHOT_KEY,newState,sanitize,load,persist,rate,note,createShelf,renameShelf,removeShelf,
  toggleShelf,beginRewatch,advanceRewatch,finishRewatch,cancelRewatch,dayKey,recordActivity,
  captureProgress,seriesKey,groups,planCandidates,randomPick,statistics,merge};
});
