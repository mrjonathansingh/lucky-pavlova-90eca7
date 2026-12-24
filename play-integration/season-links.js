/* FRAME API phase 3 — opt-in, exact catalog identity + confirmed TVmaze ranges. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./provider.js'):root.FramePlayCatalog);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameIndependentLinks=api;
})(typeof window!=='undefined'?window:globalThis,function(D){
 'use strict';
 const LIB='frame_fresh_library_v1',LINKS='frame146_tvmaze_links_v1',ALERTS='frame146_tvmaze_alerts_v1';
 const activeStatuses=new Set(['Watching','Up to Date','Plan to Watch']);
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const sameTitle=(row,show)=>new Set([row.title,...row.aliases].map(D.normalize)).has(D.normalize(show.name));
 const safeShow=s=>positive(s?.id)&&s.type==='Animation'&&s.language==='Japanese';
 const read=(storage,key,fallback)=>{try{return JSON.parse(storage.getItem(key)||'null')??fallback}catch{return fallback}};
 const write=(storage,key,value)=>{try{storage.setItem(key,JSON.stringify(value));return true}catch{return false}};
 function cleanLinks(raw){
  if(!Array.isArray(raw))return [];
  const valid=raw.filter(m=>D.validMapping(m)&&positive(m.confirmedAt)&&typeof m.showTitle==='string').slice(0,500);
  // Reject both sides of conflicting stored ranges instead of guessing.
  const overlap=(a,b,c,d)=>a<=d&&c<=b;
  return valid.filter((m,i)=>!valid.some((n,j)=>i!==j&&(
   m.showId===n.showId&&m.season===n.season&&overlap(m.from,m.to,n.from,n.to)||
   m.key===n.key&&overlap(m.localFrom,m.localFrom+m.to-m.from,n.localFrom,n.localFrom+n.to-n.from))));
 }
 function savedIdentities(index,library){
  if(!index||!Array.isArray(library))return [];
  const out=[];
  for(const saved of library){
   const id=String(saved?.id??'');if(!/^(?:ani-)?[1-9]\d{0,9}$/.test(id))continue;
   const hit=index.lookupLegacy(id),row=hit.row;
   const key=hit.status==='matched'&&row&&['TV','ONA'].includes(row.type)&&Array.isArray(row.tags)&&!row.tags.some(t=>/\b(?:hentai|pornography|adult animation|explicit sexual content)\b/i.test(t))?D.mappingKey(row):null;
   if(key)out.push({id,key,row,saved});
  }
  const counts=new Map();for(const a of out)counts.set(a.key,(counts.get(a.key)||0)+1);
  return out.filter(a=>counts.get(a.key)===1);
 }
 function activeLinks(index,library,links){
  const identities=new Map(savedIdentities(index,library).map(a=>[a.key,a]));
  return cleanLinks(links).flatMap(m=>{
   const a=identities.get(m.key);
   if(!a||positive(a.row.episodes)&&m.localFrom+m.to-m.from>a.row.episodes)return [];
   return [{...m,identity:a}];
  });
 }
 function matchEpisode(row,links){
  const found=links.filter(m=>m.showId===row.showId&&m.season===row.season&&row.number>=m.from&&row.number<=m.to);
  return found.length===1?{link:found[0],episode:found[0].localFrom+row.number-found[0].from}:null;
 }
 function suggestion(row,show,episodes){
  if(!safeShow(show)||!sameTitle(row,show))return null;
  return D.suggestRange(row,show,episodes);
 }
 function validateRange(episodes,range){
  if(![range.season,range.from,range.to,range.localFrom].every(positive)||range.to<range.from||range.to-range.from>=10000)return false;
  const numbers=episodes.filter(e=>e.season===range.season&&e.number>=range.from&&e.number<=range.to).map(e=>e.number).sort((a,b)=>a-b);
  return numbers.length===range.to-range.from+1&&numbers.every((n,i)=>n===range.from+i);
 }
 function confirmRange(existing,row,show,episodes,range,now){
  if(!safeShow(show)||!validateRange(episodes,range)||!positive(now))throw Error('Choose a season and a contiguous range of listed TVmaze episodes.');
  const clean=cleanLinks(existing);if(clean.length>=500)throw Error('Preview link limit reached. Remove a link first.');
  const next=D.addMapping(clean,row,show,range);
  return [...clean,{...next.at(-1),confirmedAt:now,showTitle:show.name.slice(0,300)}];
 }
 function alertItems(episodes,links,state,now){
  const seen=new Set(state.seen),items=[];
  for(const e of episodes){
   if(!positive(e.id)||!positive(e.season)||!positive(e.number)||!positive(e.showId)||typeof e.airstamp!=='string'||!/(?:Z|[+-]\d{2}:\d{2})$/i.test(e.airstamp))continue;
   const time=Date.parse(e.airstamp),m=matchEpisode(e,links);
   if(!m||!Number.isFinite(time)||time>now||time<now-48*3600000||time<=Math.max(state.since,m.link.confirmedAt))continue;
   const a=m.link.identity.saved;
   if(!activeStatuses.has(a.status)||!Number.isFinite(Number(a.watched))||Math.max(0,Math.floor(Number(a.watched)))>=m.episode)continue;
   const key=JSON.stringify([m.link.key,m.episode]);if(seen.has(key))continue;
   seen.add(key);items.push({key,title:m.link.title,episode:m.episode,time,read:false});
  }
  return items.sort((a,b)=>b.time-a.time);
 }
 // Send only confirmed, active, mapped ranges and current watched counts.
 function nativePayload(active,state,legacy){
  const enabled=state.enabled===true&&positive(state.since)&&!legacy;
  const links=!enabled?[]:active.filter(m=>activeStatuses.has(m.identity.saved.status)&&Number.isFinite(Number(m.identity.saved.watched))&&[m.showId,m.season,m.from,m.to,m.localFrom].every(n=>positive(n)&&n<=2147483647))
   .map(m=>({key:m.key,title:m.title,showId:m.showId,season:m.season,from:m.from,to:m.to,localFrom:m.localFrom,confirmedAt:m.confirmedAt,watched:Math.min(2147483647,Math.max(0,Math.floor(Number(m.identity.saved.watched))))}));
  return {enabled,since:state.since,links};
 }
 function cleanAlerts(raw){
  const valid=x=>x&&typeof x.key==='string'&&x.key.length<1200&&typeof x.title==='string'&&positive(x.episode)&&positive(x.time);
  return {enabled:raw?.enabled===true&&positive(raw?.since),since:positive(raw?.since)?raw.since:0,seen:Array.isArray(raw?.seen)?raw.seen.filter(x=>typeof x==='string').slice(0,1000):[],items:Array.isArray(raw?.items)?raw.items.filter(valid).slice(0,100).map(x=>({...x,read:x.read===true})):[]};
 }
 function createFetchGate(fetcher,{now=()=>Date.now(),pause=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  let tail=Promise.resolve(),last=-Infinity,blockedUntil=0;
  return (url,opts)=>{
   const task=tail.then(async()=>{
    if(new URL(url).origin!=='https://api.tvmaze.com')throw Error('Unexpected TVmaze API origin');
    if(now()<blockedUntil)throw Error('TVmaze rate limited');
    const delay=600-(now()-last);if(delay>0)await pause(delay);
    if(opts?.signal?.aborted)throw Error('Cancelled');
    last=now();const r=await fetcher(url,opts);
    if(r.status===429)blockedUntil=now()+10000;
    return r;
   });tail=task.catch(()=>{});return task;
  };
 }
 let singleton;
 function browser(){
  if(singleton)return singleton;
  let storage;try{storage=window.localStorage}catch{storage={getItem:()=>null,setItem:()=>{throw Error('Local storage unavailable')}}}
  const fetchTV=createFetchGate((url,opts)=>fetch(url,opts)),tv=D.makeTVmaze(fetchTV),listeners=new Set();
  let catalogIndex=null,readyPromise=null,links=cleanLinks(read(storage,LINKS,[])),alerts=cleanAlerts(read(storage,ALERTS,{})),legacyEnabled=true,alertUI=null,busy=false,lastCheck=0,error='',generation=0,alertCursor=0,nativeAccepted=null,nativePrompt=false;
  const library=()=>read(storage,LIB,[]);
  const current=()=>activeLinks(catalogIndex,library(),links);
  const notify=()=>{syncNative();for(const fn of listeners)try{fn()}catch{};paintAlerts();window.dispatchEvent(new CustomEvent('frame:alerts-changed',{detail:window.frame134AlertSummary?.()||summary()}))};
  function ready(){if(!readyPromise)readyPromise=window.FrameIndependentSearch.catalog().then(d=>{catalogIndex=d.index;notify();return catalogIndex}).catch(e=>{readyPromise=null;throw e});return readyPromise}
  const native=()=>typeof window.FRAMEAndroidAlerts?.configureTVmaze==='function'?window.FRAMEAndroidAlerts:null;
  function syncNative(prompt=false){
   const bridge=native();if(!bridge)return;
   if(prompt)nativePrompt=true;
   if(alerts.enabled&&!legacyEnabled&&!catalogIndex){
    // Never continue a stale native watch list while exact catalog identity is unresolved.
    try{bridge.configureTVmaze(JSON.stringify({enabled:false,since:alerts.since,links:[]}),false)}catch{}
    ready().catch(()=>{nativeAccepted=false;paintAlerts()});return;
   }
   const payload=nativePayload(current(),alerts,legacyEnabled),raw=JSON.stringify(payload);
   try{
    if(raw.length>350000){bridge.configureTVmaze(JSON.stringify({enabled:false,links:[]}),false);nativeAccepted=false;return}
    bridge.configureTVmaze(raw,payload.enabled&&nativePrompt);nativePrompt=false;
   }catch{nativeAccepted=false}
  }
  window.addEventListener('frame:tvmaze-native',e=>{nativeAccepted=e.detail?.accepted===true;paintAlerts()});
  const el=(tag,text,cls)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;if(cls)a.className=cls;return a};
  const btn=(text,fn)=>{const a=el('button',text);a.type='button';a.addEventListener('click',fn);return a};
  const options=(select,values,placeholder)=>{select.replaceChildren();const first=el('option',placeholder);first.value='';select.append(first);for(const [value,label] of values){const o=el('option',label);o.value=String(value);select.append(o)}};
  function persistLinks(next){if(!write(storage,LINKS,next))throw Error('Local link storage unavailable');links=next;generation++;notify()}
  function mountManager(parent){
   const details=el('details');details.id='frame-tvmaze-season-links';
   const heading=el('summary','Manage TVmaze season links');
   const note=el('p','Find a saved anime’s exact season. Review any suggested episode range before confirming. Only confirmed links power My anime only and TVmaze alerts. Extend a range after more episodes are listed.');
   const saved=el('select');saved.setAttribute('aria-label','Saved anime season');
   const query=el('input');query.type='search';query.maxLength=200;query.placeholder='TVmaze series title';query.setAttribute('aria-label','TVmaze search title');
   const status=el('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   const shows=el('select');shows.setAttribute('aria-label','TVmaze series');shows.disabled=true;
   const rangeBox=el('div');rangeBox.hidden=true;
   const season=el('select');season.setAttribute('aria-label','TVmaze season');
   const numbers=['First TVmaze episode','Last TVmaze episode','First FRAME episode'].map(name=>{const input=el('input');input.type='number';input.min='1';input.step='1';input.setAttribute('aria-label',name);return {name,input}});
   const ranges=el('p'),linked=el('div'),find=btn('Find matching season',search),load=btn('Load selected series',()=>loadShow(false)),confirm=btn('Confirm link',saveLink);
   for(const item of [{name:'TVmaze season',input:season},...numbers]){const label=el('label',item.name+' ');label.append(item.input);rangeBox.append(label)}
   rangeBox.append(ranges,confirm);details.append(heading,note,saved,query,find,shows,load,rangeBox,status,linked);parent.append(details);
   let sequence=0,entries=[],results=[],episodes=[],selectedShow=null;
   function reset(){sequence++;results=[];episodes=[];selectedShow=null;shows.disabled=true;load.disabled=true;options(shows,[],'Choose a TVmaze series');rangeBox.hidden=true;confirm.disabled=true}
   function identity(){return entries.find(a=>a.id===saved.value)}
   function drawSaved(){
    const old=saved.value;entries=savedIdentities(catalogIndex,library());options(saved,entries.map(a=>[a.id,a.saved.title||a.row.title]),entries.length?'Choose a saved season':'No eligible saved TV/ONA seasons');
    if(entries.some(a=>a.id===old))saved.value=old;else{reset();query.value='';if(old)status.textContent=entries.length?'Choose a saved season to match.':'No eligible saved seasons. Save a TV or ONA anime in My List first.'}
    find.disabled=!entries.length||!saved.value;
    linked.replaceChildren();
    for(const m of cleanLinks(links)){
     const row=el('article',null,'frame108-airing'),copy=el('div');
     copy.append(el('strong',m.title),el('small',m.showTitle+' · S'+m.season+' E'+m.from+'–'+m.to+' → FRAME E'+m.localFrom+'–'+(m.localFrom+m.to-m.from)));
     row.append(copy,btn('Remove',()=>{try{persistLinks(links.filter(x=>!(x.key===m.key&&x.showId===m.showId&&x.season===m.season&&x.from===m.from)));status.textContent='Season link removed.'}catch(e){status.textContent=e.message}}));linked.append(row);
    }
   }
   async function search(){
    const a=identity();if(!a)return;reset();const token=sequence;find.disabled=true;status.textContent='Looking for Japanese animation series…';
    try{
     const q=query.value.trim()||String(a.saved.title||a.row.title),found=(await tv.find(q)).filter(safeShow);
     if(token!==sequence)return;
     results=found;options(shows,results.map(s=>[s.id,s.name+' ('+(s.year||'year unknown')+')']),'Choose a TVmaze series');shows.disabled=!results.length;load.disabled=!results.length;
     const exact=results.filter(s=>sameTitle(a.row,s));
     if(exact.length===1){shows.value=String(exact[0].id);await loadShow(true)}
     else status.textContent=results.length?'Choose the correct series; no unique exact title match.':'No Japanese animation series found for this title.';
    }catch(e){if(token===sequence)status.textContent='TVmaze search unavailable. Try again.'}
    finally{if(token===sequence||identity()?.id===a.id)find.disabled=!identity()}
   }
   function fillRange(r){
    season.value=String(r.season);numbers[0].input.value=String(r.from);numbers[1].input.value=String(r.to);numbers[2].input.value=String(r.localFrom);
    ranges.textContent='Review: TVmaze season '+r.season+', episodes '+r.from+'–'+r.to+' → FRAME episode '+r.localFrom+' onward.';
   }
   function values(){return {season:Number(season.value),from:Number(numbers[0].input.value),to:Number(numbers[1].input.value),localFrom:Number(numbers[2].input.value)}}
   async function loadShow(auto){
    const a=identity(),show=results.find(s=>String(s.id)===shows.value);if(!a||!show)return;
    const token=++sequence;rangeBox.hidden=true;confirm.disabled=true;status.textContent='Loading TVmaze episode list…';
    try{
     const found=await tv.episodes(show.id);
     if(token!==sequence)return;episodes=found;selectedShow=show;
     const seasons=[...new Set(episodes.map(e=>e.season).filter(positive))].sort((a,b)=>a-b);
     options(season,seasons.map(n=>[n,'Season '+n]),'Choose a season');rangeBox.hidden=false;confirm.disabled=false;
     const r=suggestion(a.row,show,episodes);
     if(r){fillRange(r);status.textContent='Suggested exact title, start year and complete episode count. Confirm only if this is the right season.'}
     else{for(const n of numbers)n.input.value='';ranges.textContent='Choose a season and review the listed episode range.';status.textContent='No verified automatic range. Choose the season and episode numbers manually.'}
    }catch{if(token===sequence)status.textContent='Could not load TVmaze episodes. Try again.'}
   }
   season.addEventListener('change',()=>{
    const n=Number(season.value),list=episodes.filter(e=>e.season===n&&positive(e.number)).map(e=>e.number).sort((a,b)=>a-b);
    if(list.length){fillRange({season:n,from:list[0],to:list.at(-1),localFrom:1});ranges.textContent+=' Adjust the range for split seasons or cours.'}
   });
   function saveLink(){
    const a=identity();if(!a||!selectedShow||String(selectedShow.id)!==shows.value){status.textContent='Choose and load a series first.';return}
    try{persistLinks(confirmRange(links,a.row,selectedShow,episodes,values(),Date.now()));status.textContent='Season link confirmed. Watchlist progress was not changed.'}
    catch(e){status.textContent=e.message}
   }
   saved.addEventListener('change',()=>{reset();const a=identity();query.value=a?String(a.saved.title||a.row.title).slice(0,200):'';find.disabled=!a;status.textContent=''});
   shows.addEventListener('change',()=>{sequence++;episodes=[];selectedShow=null;rangeBox.hidden=true;load.disabled=!shows.value});
   details.addEventListener('toggle',()=>{if(details.open){status.textContent='Loading saved season identities…';ready().then(()=>{drawSaved();status.textContent=entries.length?'Choose a saved season to match.':'Save a TV or ONA anime in My List first. Ambiguous or unmatched IDs are excluded.'}).catch(()=>{status.textContent='Independent catalog unavailable.'})}});
   reset();drawSaved();listeners.add(()=>{if(details.open)drawSaved()});return details;
  }
  function summary(){return {enabled:alerts.enabled&&!legacyEnabled,unread:alerts.items.filter(x=>!x.read).length}}
  function combined(enabled,unread){const a=summary();return {enabled:enabled||a.enabled,unread:unread+a.unread}}
  function setLegacyEnabled(value){
   const next=!!value;if(legacyEnabled===next&&!(next&&alerts.enabled))return;legacyEnabled=next;
   if(next&&alerts.enabled){alerts.enabled=false;generation++;write(storage,ALERTS,alerts)}
   syncNative();paintAlerts();
  }
  function persistAlerts(next){if(!write(storage,ALERTS,next))throw Error('Local alert storage unavailable');alerts=next;notify()}
  function paintAlerts(){
   if(!alertUI||!alertUI.section.isConnected)return;
   const {toggle,status,rows,check}=alertUI;toggle.checked=alerts.enabled&&!legacyEnabled;toggle.disabled=legacyEnabled;
   check.disabled=!alerts.enabled||legacyEnabled||busy;
   status.textContent=legacyEnabled?'Turn off original AniList alerts before enabling TVmaze alerts.':!alerts.enabled?'Off. Link saved seasons in Schedule first.':busy?'Checking confirmed seasons…':(error?error+' ':'')+(native()?nativeAccepted===false?'Android background setup unsuccessful; in-app checks remain available.':nativeAccepted===true?(nativePayload(current(),alerts,legacyEnabled).links.length?'Android background checks requested hourly (system timing varies). Allow phone notifications.':'No eligible confirmed links for Android background checks.'):'Setting up Android background checks…':'Checks every 15 minutes while FRAME is open. No Android background or browser push.');
   rows.replaceChildren();if(!alerts.items.length)rows.append(el('p','No TVmaze episode alerts yet.'));
   for(const item of alerts.items){const row=el('article',null,'frame134-alert-row'+(item.read?'':' unread'));row.append(el('strong',item.title),el('small','Episode '+item.episode+' · scheduled time passed · '+new Date(item.time).toLocaleString()));rows.append(row)}
  }
  async function checkAlerts(force=false){
   if(!alerts.enabled||legacyEnabled||busy||document.hidden||!force&&Date.now()-lastCheck<15*60000)return;
   busy=true;error='';lastCheck=Date.now();paintAlerts();const token=generation,since=alerts.since;
   try{
    await ready();if(token!==generation||!alerts.enabled||legacyEnabled)return;
    const active=current().filter(m=>activeStatuses.has(m.identity.saved.status));
    const allIds=[...new Set(active.map(m=>m.showId))],ids=allIds.length<=40?allIds:Array.from({length:40},(_,i)=>allIds[(alertCursor+i)%allIds.length]);
    if(allIds.length)alertCursor=(alertCursor+ids.length)%allIds.length;
    if(!ids.length){error='No confirmed active seasons to check. Link an anime in Schedule.';return}
    const data=[];let failures=0;
    for(const id of ids){if(token!==generation||!alerts.enabled||legacyEnabled||document.hidden)return;
     try{data.push(...(await tv.episodes(id,{fresh:true})).map(e=>({...e,showId:id})))}catch{failures++}}
    if(token!==generation||!alerts.enabled||legacyEnabled||alerts.since!==since||document.hidden)return;
    // Re-read library and links after network calls; never alert from stale progress or removed links.
    const found=alertItems(data,current(),alerts,Date.now());
    persistAlerts({...alerts,seen:[...found.map(e=>e.key),...alerts.seen].slice(0,1000),items:[...found,...alerts.items].slice(0,100)});
    window.FrameNotification146?.announce(found);
    error=failures?'Some confirmed seasons could not be checked.':'Checked '+ids.length+' linked TVmaze series.'+(allIds.length>40?' Remaining series are checked in later batches.':'');
   }catch{error='Independent airing data unavailable. Try again later.'}
   finally{busy=false;paintAlerts()}
  }
  function mountAlerts(panel){
   const inner=panel.querySelector('.frame134-panel');if(!inner)return;
   const section=el('section');section.id='frame-tvmaze-alerts';
   const title=el('h2','TVmaze alerts (beta)'),label=el('label',null,'frame134-toggle'),copy=el('span'),toggle=el('input');toggle.type='checkbox';toggle.setAttribute('aria-label','Enable TVmaze alerts');
   copy.append(el('strong','Independent episode alerts'),el('small',native()?'Confirmed season links only · Android background beta':'Confirmed season links only · in-app while open'));label.append(copy,toggle);
   const status=el('p');status.setAttribute('role','status');const actions=el('div',null,'frame134-actions'),check=btn('Check TVmaze now',()=>checkAlerts(true)),rows=el('div');
   actions.append(check,btn('Mark TVmaze alerts read',()=>{try{persistAlerts({...alerts,items:alerts.items.map(x=>({...x,read:true}))})}catch{error='Local alert storage unavailable';paintAlerts()}}));
   section.append(title,label,status,actions,rows);window.FrameNotification146?.mount(section);inner.append(section);alertUI={section,toggle,status,rows,check};
   toggle.addEventListener('change',()=>{if(legacyEnabled){paintAlerts();return}generation++;try{persistAlerts({...alerts,enabled:toggle.checked,since:toggle.checked?Date.now():alerts.since});if(toggle.checked){syncNative(true);checkAlerts(true)}}catch{error='Local alert storage unavailable';paintAlerts()}});
   paintAlerts();if(alerts.enabled&&!legacyEnabled)checkAlerts();
  }
  window.addEventListener('frame:library-updated',()=>{generation++;notify()});
  window.addEventListener('storage',e=>{if(e.key===LIB||e.key===LINKS||e.key===ALERTS){links=cleanLinks(read(storage,LINKS,[]));alerts=cleanAlerts(read(storage,ALERTS,{}));generation++;notify()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncNative();checkAlerts()}});
  setInterval(()=>checkAlerts(),15*60000);setTimeout(()=>checkAlerts(),12000);
  singleton={ready,current,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},mountManager,mountAlerts,setLegacyEnabled,combined,fetchTV,syncNative};
  return singleton;
 }
 return {cleanLinks,savedIdentities,activeLinks,matchEpisode,suggestion,validateRange,confirmRange,alertItems,cleanAlerts,nativePayload,createFetchGate,browser};
});
