/* FRAME 134 — opt-in airing alerts. Never changes the watchlist. */
(function(root,factory){
 const model=factory();
 if(typeof module==='object'&&module.exports)module.exports=model;
 else root.Frame134Alerts=model;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const DAY=86400000;
 function watchlist(list){
  const out=new Map();
  for(const a of Array.isArray(list)?list:[]){
   const id=String(a?.id??'');
   if(!/^(?:ani-)?[1-9]\d{0,9}$/.test(id)||!['Watching','Up to Date','Plan to Watch'].includes(a.status)||a.releaseStatus==='FINISHED')continue;
   out.set(id,{id,watched:Math.max(0,Math.floor(Number(a.watched)||0))});
  }
  return [...out.values()].slice(0,1000);
 }
 function fresh(entries,list,since,now,seen=[]){
  const watch=new Map(list.map(a=>[a.id,a.watched])),known=new Set(seen),out=[];
  for(const row of Array.isArray(entries)?entries:[]){
   const m=row?.media,ep=Number(row?.episode),time=Number(row?.airingAt)*1000;
   if(!m||m.isAdult||!Number.isSafeInteger(ep)||ep<1||!Number.isSafeInteger(time)||time<=since||time>now||time<now-2*DAY)continue;
   const ids=['ani-'+m.id,String(m.idMal)],matches=ids.filter(id=>watch.has(id));
   if(!matches.length||matches.some(id=>watch.get(id)>=ep))continue;
   const key=m.id+':'+ep;
   if(known.has(key))continue;
   known.add(key);out.push({key,title:String(m.title?.english||m.title?.romaji||'Anime').slice(0,160),episode:ep,time,read:false});
  }
  return out.sort((a,b)=>b.time-a.time);
 }
 return {watchlist,fresh};
});
(()=>{
 'use strict';
 if(typeof document==='undefined')return;
 const D=window.Frame134Alerts,KEY='frame134_alerts_v1',LIB='frame_fresh_library_v1';
 const host=document.querySelector('.app>header.top');if(!D||!host)return;
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f}catch{return f}};
 let state=read(KEY,{enabled:false,since:0,seen:[],items:[]});
 if(!state||typeof state!=='object')state={};
 state={enabled:state.enabled===true,since:Number(state.since)||0,seen:Array.isArray(state.seen)?state.seen:[],items:Array.isArray(state.items)?state.items:[]};
 const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{return false}};
 const bell=document.createElement('button');bell.type='button';bell.id='frame134-bell';
 bell.innerHTML='<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span hidden></span>';
 // The inbox is opened from Settings; no floating header bell.
 let panel=null,busy=false,lastCheck=0,lastError=false;
 const list=()=>D.watchlist(read(LIB,[]));
 const native=()=>window.FRAMEAndroidAlerts;
 function syncNative(prompt=false){
  try{native()?.configure(JSON.stringify({enabled:state.enabled,since:state.since,watch:list()}),prompt)}catch{}
 }
 function paint(){
  const n=state.items.filter(x=>!x.read).length,dot=bell.querySelector('span');
  dot.hidden=!n;dot.textContent=n>99?'99+':String(n);
  bell.setAttribute('aria-label','Episode notifications'+(n?', '+n+' unread':''));
  window.dispatchEvent(new CustomEvent('frame:alerts-changed',{detail:{enabled:state.enabled,unread:n}}));
  if(!panel)return;
  const toggle=panel.querySelector('input');toggle.checked=state.enabled;
  const status=panel.querySelector('[data-alert-status]');
  status.textContent=!state.enabled?'Turn on alerts to follow new episodes from My List.':busy?'Checking airing schedules…':lastError?'Airing data unavailable. FRAME will retry.':native()?'Android can check in the background. Allow system notifications for phone alerts.':'Checks while FRAME is open. Background browser push is not available yet.';
  const rows=panel.querySelector('[data-alert-rows]');rows.replaceChildren();
  if(!state.items.length){const p=document.createElement('p');p.textContent='No new episode alerts yet.';rows.append(p)}
  for(const item of state.items){
   const row=document.createElement('article');row.className='frame134-alert-row'+(item.read?'':' unread');
   const title=document.createElement('strong');title.textContent=item.title;
   const meta=document.createElement('small');meta.textContent='Episode '+item.episode+' aired · '+new Date(item.time).toLocaleString();
   row.append(title,meta);rows.append(row);
  }
 }
 let returnFocus=null;
 function close(){panel?.remove();panel=null;returnFocus?.focus();returnFocus=null}
 function openAlerts(){
  returnFocus=document.activeElement;
  if(panel){close();return}
  panel=document.createElement('div');panel.className='frame134-backdrop';
  panel.innerHTML='<section class="frame134-panel" role="dialog" aria-modal="true" aria-label="Episode notifications"><header><h2>Notifications</h2><button type="button" data-close-alert aria-label="Close">×</button></header><label class="frame134-toggle"><span><strong>New episode alerts</strong><small>Anime you are watching or plan to watch</small></span><input type="checkbox"></label><p data-alert-status role="status"></p><div class="frame134-actions"><button type="button" data-check-alert>Check now</button><button type="button" data-read-alert>Mark all as read</button></div><div data-alert-rows></div><small>Based on AniList airing times, not streaming availability.</small></section>';
  document.body.append(panel);
  panel.addEventListener('click',e=>{
   if(e.target===panel||e.target.closest('[data-close-alert]'))close();
   else if(e.target.closest('[data-check-alert]')){if(state.enabled)check(true)}
   else if(e.target.closest('[data-read-alert]')){state.items=state.items.map(x=>({...x,read:true}));persist();paint()}
  });
  panel.querySelector('input').addEventListener('change',e=>{
   state.enabled=e.target.checked;
   if(state.enabled)state.since=Date.now();
   persist();syncNative(state.enabled);paint();if(state.enabled)check(true);
  });
  panel.querySelector('[data-close-alert]').focus();paint();
  if(state.enabled)check();
 }
 window.frame134OpenAlerts=openAlerts;
 window.frame134AlertSummary=()=>({enabled:state.enabled,unread:state.items.filter(x=>!x.read).length});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel)close()});
 async function check(force=false){
  if(!state.enabled||busy||(!force&&Date.now()-lastCheck<15*60000)||document.hidden)return;
  const watch=list();if(!watch.length)return;
  busy=true;lastCheck=Date.now();lastError=false;paint();
  const since=state.since,now=Date.now(),start=Math.floor(Math.max(since,now-172800000)/1000)-1,end=Math.floor(now/1000)+1;
  const query='query($page:Int,$start:Int,$end:Int){Page(page:$page,perPage:50){pageInfo{hasNextPage} airingSchedules(airingAt_greater:$start,airingAt_lesser:$end,sort:TIME_DESC){airingAt episode media{id idMal isAdult title{english romaji}}}}}';
  try{
   const all=[];
   for(let page=1;page<=12;page++){
    if(!state.enabled||state.since!==since)return;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
    try{
     const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({query,variables:{page,start,end}})});
     const data=await r.json();if(!r.ok||data.errors?.length||!data.data?.Page)throw Error('Airing schedule unavailable');
     const p=data.data.Page;all.push(...(p.airingSchedules||[]));if(!p.pageInfo?.hasNextPage)break;
    }finally{clearTimeout(timer)}
   }
   if(!state.enabled||state.since!==since)return;
   const items=D.fresh(all,list(),since,now,state.seen);
   state.seen=[...items.map(x=>x.key),...state.seen].slice(0,1000);
   state.items=[...items,...state.items].slice(0,100);
   persist();
  }catch{lastError=true}
  finally{busy=false;paint()}
 }
 window.addEventListener('frame:library-updated',()=>{if(state.enabled)syncNative()});
 window.addEventListener('storage',e=>{if(e.key===LIB&&state.enabled)syncNative()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.enabled){syncNative();check()}});
 setInterval(()=>check(),15*60000);
 setTimeout(()=>{syncNative();check()},12000);
 paint();
})();
