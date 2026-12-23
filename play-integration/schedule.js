/* FRAME — independent airing calendar preview. Read-only; no library or alert writes. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./provider.js'):root.FramePlayCatalog);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameIndependentSchedule=api;
})(typeof window!=='undefined'?window:globalThis,function(D){
 'use strict';
 const WEEK=7,INTERVAL=1150,TTL=15*60000;
 const positive=n=>Number.isSafeInteger(n)&&n>0;
 const knownTime=value=>typeof value==='string'&&/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
 function weekRows(rows,start){
  const end=D.shiftDate(start,WEEK),byId=new Map();
  for(const r of rows){
   if(!positive(r?.id)||!positive(r.showId)||!positive(r.season)||!positive(r.number)||typeof r.title!=='string'||!r.title.trim())continue;
   let day;try{day=D.shiftDate(r.airdate,0)}catch{continue}
   const time=knownTime(r.airstamp);
   if(time!==null)day=D.dateKey(new Date(time));
   // No guessed MAL/AniList identity, artwork, or streaming availability.
   const item={id:r.id,showId:r.showId,title:r.title,season:r.season,number:r.number,day,time};
   const prev=byId.get(r.id);
   if(!prev||(prev.time===null&&time!==null))byId.set(r.id,item);
  }
  return [...byId.values()].filter(e=>e.day>=start&&e.day<end).sort((a,b)=>a.day.localeCompare(b.day)||(a.time??Infinity)-(b.time??Infinity)||a.title.localeCompare(b.title)||a.number-b.number);
 }
 function countdown(time,now=Date.now()){
  if(time===null)return 'Time not confirmed';
  if(time<=now)return 'Scheduled time passed';
  const m=Math.ceil((time-now)/60000);
  return Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h '+m%60+'m remaining';
 }
 // Nine provider dates cover the local seven-day interval even across UTC offsets.
 // Serialize requests, pace all loads (including rapid week navigation), and never
 // treat incomplete provider responses as a complete empty calendar.
 function createLoader(tv,{pause=ms=>new Promise(r=>setTimeout(r,ms)),now=()=>Date.now()}={}){
  let tail=Promise.resolve(),lastCall=-Infinity;
  const cache=new Map();
  function load(start,{cancelled=()=>false,onDay=()=>{}}={}){
   D.shiftDate(start,0);
   const run=async()=>{
    if(cancelled())return null;
    const cached=cache.get(start);
    if(cached&&now()-cached.time<TTL)return cached.result;
    const all=[];let failed=0;
    for(let i=-1;i<=WEEK;i++){
     if(cancelled())return null;
     const wait=INTERVAL-(now()-lastCall);
     if(wait>0)await pause(wait);
     if(cancelled())return null;
     const day=D.shiftDate(start,i);lastCall=now();
     try{
      const result=await tv.scheduleDay(day);
      if(!result||!Array.isArray(result.rows)||!Number.isSafeInteger(result.failed)||result.failed<0||result.failed>2)throw Error('Invalid day');
      all.push(...result.rows);failed+=result.failed;
     }catch{failed+=2}
     if(cancelled())return null;
     onDay(i+2,WEEK+2);
    }
    const result={start,end:D.shiftDate(start,WEEK-1),rows:weekRows(all,start),failed,total:(WEEK+2)*2};
    if(!failed){if(cache.size>=8)cache.delete(cache.keys().next().value);cache.set(start,{time:now(),result})}
    return result;
   };
   const job=tail.then(run);tail=job.catch(()=>{});return job;
  }
  return {load};
 }
 // Filter explicit genres when supplied by the upstream show record; not an age-rating guarantee.
 function filterScheduleData(data){
  if(!Array.isArray(data))return data;
  return data.filter(e=>{
   const genres=(e?.show||e?._embedded?.show)?.genres;
   return !Array.isArray(genres)||!genres.some(g=>/^(?:adult|hentai|pornography|explicit sexual content)$/i.test(String(g).trim()));
  });
 }
 function createProvider(fetcher){
  let blockedUntil=0;
  return D.makeTVmaze(async(url,opts)=>{
   if(Date.now()<blockedUntil)throw Error('TVmaze temporarily rate limited');
   const response=await fetcher(url,opts);
   if(response.status===429)blockedUntil=Date.now()+10000;
   return {ok:response.ok,status:response.status,json:async()=>filterScheduleData(await response.json())};
  });
 }
 function mount(calendar,{nav,input,onChange}){
  const doc=calendar.ownerDocument,output=calendar.querySelector('[data-airings]'),filter=calendar.querySelector('.frame108-filter'),legacySource=calendar.lastElementChild;
  const range=calendar.querySelector('[data-range]');
  if(!output||!filter||!legacySource||!range)throw Error('FRAME schedule controls missing');
  const make=(tag,text,cls)=>{const el=doc.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el};
  const label=make('label',null,'frame108-filter'),checkbox=make('input');
  checkbox.type='checkbox';checkbox.id='frame-independent-schedule-toggle';label.append(checkbox,doc.createTextNode(' Try independent TVmaze calendar (beta)'));
  filter.before(label);
  const panel=make('div');panel.id='frame-independent-schedule';panel.setAttribute('aria-label','TVmaze airing calendar');
  const note=make('p','TVmaze coverage may be incomplete. Connect saved seasons to see their FRAME episode numbers and personalize the calendar.');
  const links=window.FrameIndependentLinks.browser(),personal=make('label',null,'frame108-filter'),personalFilter=make('input');
  personalFilter.type='checkbox';personalFilter.id='frame-tvmaze-my-anime';personal.append(personalFilter,doc.createTextNode(' My anime only · confirmed links'));
  const status=make('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const rows=make('div'),source=make('small');
  const credit=make('a','TVmaze');credit.href='https://www.tvmaze.com/';credit.target='_blank';credit.rel='noopener noreferrer';
  const license=make('a','CC BY-SA');license.href='https://creativecommons.org/licenses/by-sa/4.0/';license.target='_blank';license.rel='noopener noreferrer';
  source.append(doc.createTextNode('Source: '),credit,doc.createTextNode(' · '),license,doc.createTextNode(' · Local times where known; streaming availability not guaranteed.'));
  panel.append(note,personal);links.mountManager(panel);panel.append(status,rows,source);legacySource.after(panel);
  function hide(el,hidden){el.hidden=hidden;if(hidden)el.style.setProperty('display','none','important');else el.style.removeProperty('display')}
  let generation=0,loader=null,lastResult=null,lastOffset=0;
  function change(){hide(panel,!checkbox.checked);for(const el of [filter,output,legacySource])hide(el,checkbox.checked);if(!checkbox.checked)cancel();else links.ready().catch(()=>{});onChange()}
  hide(panel,true);checkbox.addEventListener('change',change);
  const dayFormat=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'short',day:'numeric'});
  const timeFormat=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
  const dayLabel=day=>dayFormat.format(new Date(day+'T12:00:00'));
  function cancel(){generation++}
  function tick(){
   rows.querySelectorAll('[data-frame-independent-time]').forEach(el=>{el.textContent=countdown(Number(el.dataset.frameIndependentTime))});
  }
  function render(result,offset){
   lastResult=result;lastOffset=offset;rows.replaceChildren();let last='';
   const active=links.current(),shown=result.rows.map(e=>({e,matched:window.FrameIndependentLinks.matchEpisode(e,active)})).filter(x=>!personalFilter.checked||x.matched);
   for(const {e,matched} of shown){
    if(e.day!==last){rows.append(make('h2',dayLabel(e.day)));last=e.day}
    const row=make('article',null,'frame108-airing'),copy=make('div');
    const title=make('strong',e.title),info=make('small','Season '+e.season+' · Episode '+e.number+(e.time!==null?' · '+timeFormat.format(new Date(e.time)):'')+(matched?' · In My List · FRAME E'+matched.episode:''));
    const time=make('small',countdown(e.time));if(e.time!==null)time.dataset.frameIndependentTime=String(e.time);
    copy.append(title,info,time);row.append(copy);
    const search=make('button','Search');search.type='button';search.onclick=()=>{nav.querySelector('[data-nav="discover"]').click();input.value=e.title;input.dispatchEvent(new Event('input',{bubbles:true}))};
    row.append(search);rows.append(row);
   }
   status.textContent=result.failed===result.total?'TVmaze is unavailable.':result.failed?'Partial TVmaze data · some dates or sources could not load.':personalFilter.checked?(shown.length?shown.length+' linked episode'+(shown.length===1?'':'s')+' this week.':active.length?'No confirmed linked episodes listed this week.':'No confirmed season links yet. Open Manage TVmaze season links.'):(result.rows.length?result.rows.length+' listed episodes · TVmaze coverage only.':'No anime listings reported by TVmaze for this week.');
   if(result.failed){const retry=make('button','Retry');retry.type='button';retry.onclick=()=>load(offset);status.append(doc.createTextNode(' '),retry)}
   tick();
  }
  async function load(offset){
   const token=++generation;lastResult=null;rows.replaceChildren();status.textContent='Loading TVmaze listings…';
   const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()+offset);
   const key=D.dateKey(start),end=D.shiftDate(key,WEEK-1);
   range.textContent=dayLabel(key)+' – '+dayLabel(end);
   if(!loader)loader=createLoader(createProvider(links.fetchTV));
   try{
    const result=await loader.load(key,{cancelled:()=>generation!==token||!checkbox.checked,onDay:(n,total)=>{if(generation===token)status.textContent='Checking TVmaze listings '+n+' / '+total+'…'}});
    if(result&&generation===token&&checkbox.checked)render(result,offset);
   }catch{if(generation===token&&checkbox.checked){status.textContent='TVmaze could not load. ';const retry=make('button','Retry');retry.type='button';retry.onclick=()=>load(offset);status.append(retry)}}
  }
  const refresh=()=>{if(checkbox.checked&&lastResult)render(lastResult,lastOffset)};
  personalFilter.addEventListener('change',refresh);links.subscribe(refresh);
  return {enabled:()=>checkbox.checked,load,cancel,tick};
 }
 return {weekRows,countdown,createLoader,filterScheduleData,createProvider,mount};
});
