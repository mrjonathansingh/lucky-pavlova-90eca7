/* FRAME 106 — section-specific Monarch worlds; no saved-data changes. */
(()=>{
  'use strict';
  const body=document.body;
  const nav=document.querySelector('nav.bottom');
  if(!nav)return;
  const discover=document.getElementById('discover');
  const library=document.getElementById('library');
  if(!discover||!library)return;
  const heading=document.querySelector('.hero h1');
  if(heading)heading.innerHTML='Find your next<br><em>obsession.</em>';
  const archive=document.createElement('header');
  archive.className='frame106-library-title';
  archive.innerHTML='<small>SHADOW LEGION · EMERALD</small><h1>My Shadow Archive</h1><p>Your anime. Your progress. Your legion of stories.</p>';
  library.prepend(archive);
  const input=document.getElementById('query');

  const oldSearch=nav.querySelector('[data-nav="search"]');
  const scheduleButton=document.createElement('button');
  scheduleButton.type='button';scheduleButton.dataset.nav='schedule';
  scheduleButton.innerHTML='<span aria-hidden="true">▦</span>Schedule';
  oldSearch.before(scheduleButton);oldSearch.hidden=true;oldSearch.style.setProperty('display','none','important');
  archive.innerHTML='<small>THE MONARCH’S VAULT</small><h1>My Shadow Archive</h1><p>Your collection. Your journey.</p>';
  const calendar=document.createElement('section');
  calendar.id='frame108-calendar';calendar.hidden=true;
  calendar.innerHTML='<header><small>THE ANIME CHRONICLE</small><h1>Airing schedule</h1><p>Seven days of upcoming episodes · your local time</p></header><div class="frame108-tools"><button type="button" data-offset="-7">‹ Previous</button><strong data-range></strong><button type="button" data-offset="7">Next ›</button></div><label class="frame108-filter"><input type="checkbox"> My anime only</label><div data-airings aria-live="polite"></div><small>Source: AniList · original airing times, not guaranteed streaming availability.</small>';
  library.after(calendar);
  let offset=0,entries=[],requestId=0,active=false,airingController=null;const weekCache=new Map();
  const output=calendar.querySelector('[data-airings]'), filter=calendar.querySelector('input');
  const dayFormat=new Intl.DateTimeFormat(undefined,{weekday:'long',month:'short',day:'numeric'});
  const timeFormat=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
  const readLibrary=()=>{try{return JSON.parse(localStorage.getItem('frame_fresh_library_v1')||'[]')}catch{return []}};
  function renderCalendar(){
    output.replaceChildren();
    const saved=readLibrary(),ids=new Set(saved.map(a=>String(a.id))),names=new Set(saved.map(a=>String(a.title||'').toLowerCase()));
    let last='',count=0;
    for(const e of entries){
      const m=e.media;if(!m||!m.title)continue;
      const title=m.title.english||m.title.romaji;
      const mine=ids.has('ani-'+m.id)||ids.has(String(m.idMal))||names.has(title.toLowerCase());
      if(filter.checked&&!mine)continue;
      const date=new Date(e.airingAt*1000),day=dayFormat.format(date);
      if(day!==last){const h=document.createElement('h2');h.textContent=day;output.append(h);last=day}
      const row=document.createElement('article');row.className='frame108-airing';
      const img=document.createElement('img');img.src=m.coverImage?.large||'';img.alt='';img.loading='lazy';
      const copy=document.createElement('div'),name=document.createElement('strong'),info=document.createElement('small'),countdown=document.createElement('small');
      name.textContent=title;info.textContent='Episode '+e.episode+' · '+timeFormat.format(date)+(mine?' · In My List':'');
      countdown.dataset.airing=e.airingAt;copy.append(name,info,countdown);row.append(img,copy);
      const link=document.createElement('button');link.type='button';link.textContent='View';link.onclick=()=>{nav.querySelector('[data-nav="discover"]').click();input.value=title;input.dispatchEvent(new Event('input',{bubbles:true}))};row.append(link);output.append(row);count++;
    }
    if(!count)output.textContent=filter.checked?'No saved anime found in this week.':'No airings reported for this week.';
    updateCountdowns();
  }
  function updateCountdowns(){calendar.querySelectorAll('[data-airing]').forEach(el=>{let minutes=Math.ceil((Number(el.dataset.airing)*1000-Date.now())/60000);el.textContent=minutes<=0?'Aired':Math.floor(minutes/1440)+'d '+Math.floor(minutes%1440/60)+'h '+minutes%60+'m remaining'})}
  // FRAME 118: warm the current schedule without opening its screen.
  // Uses the same cache as loadCalendar, so the first tap can be immediate.
  let startupSchedulePromise=null;
  window.frameWarmSchedule=function(){
    if(startupSchedulePromise)return startupSchedulePromise;
    startupSchedulePromise=(async()=>{
      const start=new Date();start.setHours(0,0,0,0);
      const end=new Date(start);end.setDate(end.getDate()+7);
      const key=start.toDateString();
      if(weekCache.has(key))return;
      const query='query($page:Int,$start:Int,$end:Int){Page(page:$page,perPage:50){pageInfo{hasNextPage} airingSchedules(airingAt_greater:$start,airingAt_lesser:$end,sort:TIME){airingAt episode media{id idMal isAdult title{english romaji} coverImage{large}}}}}';
      const all=[];
      try{
        for(let page=1;page<=20;page++){
          const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{page,start:Math.floor(start/1000)-1,end:Math.floor(end/1000)}})});
          if(!r.ok)throw Error('Schedule warmup unavailable');
          const json=await r.json();
          if(json.errors||!json.data?.Page)throw Error('Schedule warmup unavailable');
          all.push(...json.data.Page.airingSchedules.filter(e=>e.media&&!e.media.isAdult));
          if(!json.data.Page.pageInfo.hasNextPage)break;
        }
        weekCache.set(key,{time:Date.now(),entries:all});
        for(const entry of all.slice(0,12)){
          const url=entry.media?.coverImage?.large;
          if(typeof url==='string'&&/^https:\/\//.test(url)){
            const img=new Image();img.src=url;
          }
        }
      }catch{/* Normal schedule navigation retains its own retry UI. */}
    })();
    return startupSchedulePromise;
  };
  async function loadCalendar(){
    const id=++requestId;airingController?.abort();airingController=new AbortController();const signal=airingController.signal;filter.disabled=true;output.textContent='Loading airing schedule…';
    const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()+offset);
    const end=new Date(start);end.setDate(end.getDate()+7);
    const last=new Date(end);last.setDate(last.getDate()-1);
    calendar.querySelector('[data-range]').textContent=dayFormat.format(start)+' – '+dayFormat.format(last);
    const query='query($page:Int,$start:Int,$end:Int){Page(page:$page,perPage:50){pageInfo{hasNextPage} airingSchedules(airingAt_greater:$start,airingAt_lesser:$end,sort:TIME){airingAt episode media{id idMal isAdult title{english romaji} coverImage{large}}}}}';
    const key=start.toDateString();const cached=weekCache.get(key);if(cached&&Date.now()-cached.time<300000){entries=cached.entries;filter.disabled=false;renderCalendar();return;}
    try{
      let all=[];
      for(let page=1;page<=20;page++){
        const response=await fetch('https://graphql.anilist.co',{method:'POST',signal,headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query,variables:{page,start:Math.floor(start/1000)-1,end:Math.floor(end/1000)}})});
        if(!response.ok)throw Error('Schedule unavailable');
        const json=await response.json();if(json.errors||!json.data?.Page)throw Error('Schedule unavailable');
        if(id!==requestId)return;
        all.push(...json.data.Page.airingSchedules.filter(e=>e.media&&!e.media.isAdult));
        if(!json.data.Page.pageInfo.hasNextPage)break;
      }
      if(id!==requestId)return;entries=all;weekCache.set(key,{time:Date.now(),entries:all});filter.disabled=false;renderCalendar();
    }catch{if(id!==requestId)return;filter.disabled=false;output.textContent='Could not load airing data. ';const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=loadCalendar;output.append(retry)}
  }
  calendar.addEventListener('click',e=>{const b=e.target.closest('[data-offset]');if(b){offset+=Number(b.dataset.offset);loadCalendar()}});
  filter.addEventListener('change',renderCalendar);
  setInterval(()=>{if(active)updateCountdowns()},30000);
  document.addEventListener('click',e=>{
    const b=e.target.closest('nav.bottom [data-nav]');if(!b)return;
    if(b===scheduleButton){
      e.preventDefault();e.stopImmediatePropagation();
      window.frameLeaveSearch?.();
      active=true;calendar.hidden=false;
      body.classList.remove('frame-home-mode','frame-library-mode','frame-discover-mode','frame-search-mode');
      body.dataset.frameSection='schedule';
      nav.querySelectorAll('[data-nav]').forEach(n=>n.classList.toggle('on',n===b));
      window.scrollTo(0,0);loadCalendar();
    }else{active=false;calendar.hidden=true;requestId++;airingController?.abort();body.dataset.frameSection=b.dataset.nav==='search'?'search':b.dataset.nav;}
  },true);
  // The already functioning nav owns routing; this decorates the active page only.
  function sync(){
    if(active){body.dataset.frameSection='schedule';return;}
    let next='home';
    if(body.classList.contains('frame-search-mode')||nav.querySelector('[data-nav="search"].on'))next='search';
    else if(body.classList.contains('frame-home-mode')||nav.querySelector('[data-nav="home"].on'))next='home';
    else if(!library.classList.contains('hidden')||nav.querySelector('[data-nav="library"].on'))next='library';
    else if(!discover.classList.contains('hidden'))next='discover';
    body.dataset.frameSection=next;
    const brand=document.querySelector('.frame100-desktop-brand');
    if(brand)brand.dataset.monarchWorld=next;
  }
  let queued=false;
  function schedule(){
    if(queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;sync()});
  }
  const observer=new MutationObserver(schedule);
  observer.observe(body,{attributes:true,attributeFilter:['class']});
  observer.observe(discover,{attributes:true,attributeFilter:['class']});
  observer.observe(library,{attributes:true,attributeFilter:['class']});
  for(const b of nav.querySelectorAll('button[data-nav]')){
    observer.observe(b,{attributes:true,attributeFilter:['class']});
  }
  nav.addEventListener('click',schedule);
  document.querySelector('.tabs')?.addEventListener('click',schedule);
  window.addEventListener('popstate',schedule);
  sync();
})();