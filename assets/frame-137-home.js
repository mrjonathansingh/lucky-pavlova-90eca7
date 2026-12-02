/* FRAME 137 — cinematic Home, actual watch progress and airing data. */
(function(root,factory){
 const model=factory();
 if(typeof module==='object'&&module.exports)module.exports=model;else root.Frame137Home=model;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const int=v=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):0;
 const progress=a=>{const watched=int(a.watched),total=int(a.total);return {watched,total,next:watched+1,pct:total?Math.min(100,Math.round(watched/total*100)):null}};
 function upcoming(entries,groups,now){
  const ids=new Map();
  for(const g of groups)for(const a of g.items||[])if(['Watching','Up to Date','Plan to Watch'].includes(a.status)&&a.releaseStatus!=='FINISHED')ids.set(String(a.id),{g,a});
  const seen=new Set(),out=[];
  for(const r of Array.isArray(entries)?entries:[]){
   const m=r?.media,air=Number(r?.airingAt)*1000,ep=int(r?.episode);
   if(!m||m.isAdult||!Number.isFinite(air)||air<=now||air>now+7*86400000||!ep)continue;
   const hit=ids.get('ani-'+m.id)||ids.get(String(m.idMal)),key=m.id+':'+ep;
   if(!hit||seen.has(key)||int(hit.a.watched)>=ep)continue;
   seen.add(key);out.push({key:hit.g.key,id:String(hit.a.id),title:hit.g.name||hit.a.title,poster:hit.a.poster||m.coverImage?.large||'',episode:ep,time:air});
  }
  return out.sort((a,b)=>a.time-b.time).slice(0,8);
 }
 return {progress,upcoming};
});
(()=>{
 'use strict';
 if(typeof document==='undefined')return;
 const home=document.getElementById('frame-home');if(!home)return;
 const D=window.Frame137Home,nav=document.querySelector('nav.bottom');
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=url=>typeof url==='string'&&/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s"'\\]*)?$/i.test(url);
 const art=url=>valid(url)?url:'';
 const worlds={
 shadow:{title:'Solo Leveling',tag:'THE SHADOW MONARCH',sub:'Action · Fantasy · Adventure',desc:'Enter the world of hunters, dungeons and the power of the shadows.',local:'./assets/frame-approved-hero.webp?v=93'},
 leaf:{title:'Hidden Village',tag:'THE WILL OF FIRE',sub:'Naruto inspired',desc:'Every story is a new mission.',query:'Naruto'},
 voyage:{title:'Grand Voyage',tag:'SET SAIL',sub:'One Piece inspired',desc:'Set sail through your anime journey.',query:'One Piece'},
 blade:{title:'Crimson Blade',tag:'THE SLAYER CHRONICLE',sub:'Demon Slayer inspired',desc:'Every journey begins at dawn.',query:'Demon Slayer'},
 curse:{title:'Cursed Realm',tag:'ENTER THE DOMAIN',sub:'Jujutsu Kaisen inspired',desc:'Your stories. Your domain.',query:'Jujutsu Kaisen'},
 walls:{title:'Beyond the Walls',tag:'THE EXPEDITION',sub:'Attack on Titan inspired',desc:'Discover what lies beyond.',query:'Attack on Titan'},
 classic:{title:'Your anime universe',tag:'FRAME ORIGINAL',sub:'Your collection. Your journey.',desc:'Every story, right where you left it.'}
 };
 const image=(src,cls='')=>art(src)?'<img class="'+cls+'" src="'+esc(src)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'<span class="frame137-placeholder" aria-hidden="true">✦</span>';
 const go=target=>nav?.querySelector('[data-nav="'+target+'"]')?.click();
 const search=title=>{go('discover');const input=document.getElementById('query');if(input){input.value=title;input.dispatchEvent(new Event('input',{bubbles:true}))}};
 const heading=(title,action,label='See all')=>'<div class="frame137-section-head"><h2>'+title+'</h2><button type="button" data-frame137-go="'+action+'">'+label+' <span aria-hidden="true">›</span></button></div>';
 function render(){
  const groups=window.frameGetSeriesGroups?.()||[];
  const id=document.body.dataset.frameUniverse||'shadow',w=worlds[id]||worlds.shadow;
  const trending=Array.isArray(window.frame137Trending)?window.frame137Trending:[];
  const library=groups.flatMap(g=>g.items||[]);
  const watching=groups.map(g=>({g,a:g.items.find(a=>a.status==='Watching'&&(!Number(a.total)||Number(a.watched)<Number(a.total)))})).filter(x=>x.a);
  const poster=g=>g.items.find(a=>art(a.poster))?.poster||'';
  const hero=w.local||art(window.frame137WorldArt?.(id))||(id==='classic'?art(trending[0]?.bannerImage):'');
  const schedule=read('frame121_schedule_v1',{});
  const upcoming=D.upcoming(schedule?.entries,groups,Date.now());
  const focus=document.activeElement,activeKey=focus&&home.contains(focus)?focus.getAttribute('data-frame137-open'):null;
  const scrolls=Array.from(home.querySelectorAll('.frame137-shelf')).map(x=>x.scrollLeft);
  const watchCards=watching.slice(0,16).map(({g,a})=>{
   const p=D.progress(a),i=g.items.indexOf(a)+1;
   return '<button type="button" class="frame137-continue" data-frame137-open="'+esc(g.key)+'" data-season="'+esc(a.id)+'"><div class="frame137-card-art">'+image(a.poster||poster(g))+'<span class="frame137-play" aria-hidden="true">▶</span></div><div class="frame137-card-copy"><strong>'+esc(g.name||a.title)+'</strong><small>S'+i+' · Next episode '+p.next+'</small><div class="frame137-progress"><span><i style="width:'+(p.pct??0)+'%"></i></span><small>'+(p.pct===null?p.watched+' watched':p.pct+'%')+'</small></div></div></button>';
  }).join('');
  const shelf=groups.slice(0,16).map(g=>'<button type="button" class="frame137-poster" data-frame137-open="'+esc(g.key)+'">'+image(poster(g))+'<span>'+esc(g.name||g.items[0]?.title)+'</span></button>').join('');
  const upcomingCards=upcoming.map(x=>'<button type="button" class="frame137-airing" data-frame137-open="'+esc(x.key)+'" data-season="'+esc(x.id)+'">'+image(x.poster)+'<span><strong>'+esc(x.title)+'</strong><small>Episode '+x.episode+'</small><small>'+esc(new Date(x.time).toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'}))+'</small></span></button>').join('');
  const trendingCards=trending.slice(0,12).map(a=>'<button type="button" class="frame137-poster" data-frame137-search="'+esc(a.title?.english||a.title?.romaji||'Anime')+'">'+image(a.coverImage?.large||a.coverImage?.extraLarge)+'<span>'+esc(a.title?.english||a.title?.romaji||'Anime')+'</span></button>').join('');
  home.classList.add('frame137-home');
  home.innerHTML='<section class="frame137-hero frame-landing-heading"'+(hero?' style="--frame137-hero-art:url(&quot;'+esc(hero)+'&quot;)"':'')+'><div class="frame137-hero-copy"><span class="frame137-feature-tag">'+esc(w.tag)+'</span><h1>'+esc(w.title)+'</h1><p class="frame137-hero-sub">'+esc(w.sub)+'</p><p>'+esc(w.desc)+'</p><div class="frame137-hero-actions"><button type="button" class="frame137-primary" '+(id==='classic'?'data-frame137-go="discover"':'data-frame137-search="'+esc(w.query||w.title)+'"')+'>View anime <span aria-hidden="true">›</span></button><button type="button" data-frame137-go="library">My List</button></div></div></section>'+
  '<div class="frame137-metrics"><div><strong>'+groups.length+'</strong><small>Series</small></div><div><strong>'+library.length+'</strong><small>Seasons</small></div><div><strong>'+library.reduce((n,a)=>n+D.progress(a).watched,0).toLocaleString()+'</strong><small>Episodes</small></div><div><strong>'+watching.length+'</strong><small>Watching</small></div></div>'+
  '<section>'+heading('Continue Watching','library')+(watchCards?'<div class="frame137-shelf frame-home-row">'+watchCards+'</div>':'<p class="frame137-empty">Set an anime to Watching to continue here.</p>')+'</section>'+
  '<section>'+heading('My List','library')+(shelf?'<div class="frame137-shelf">'+shelf+'</div>':'<p class="frame137-empty">Your saved anime will appear here.</p>')+'</section>'+
  '<section>'+heading('Upcoming Episodes','schedule','View schedule')+(upcomingCards?'<div class="frame137-shelf">'+upcomingCards+'</div>':'<p class="frame137-empty">No upcoming episodes in the loaded schedule for your list. Open Schedule for more.</p>')+'</section>'+
  '<section>'+heading('Trending Now','discover')+(trendingCards?'<div class="frame137-shelf">'+trendingCards+'</div>':'<p class="frame137-empty">Explore the anime catalog in Discover.</p>')+'</section>';
  Array.from(home.querySelectorAll('.frame137-shelf')).forEach((x,i)=>{if(scrolls[i])x.scrollLeft=scrolls[i]});
  if(activeKey){const target=Array.from(home.querySelectorAll('[data-frame137-open]')).find(b=>b.dataset.frame137Open===activeKey);target?.focus({preventScroll:true})}
 }
 window.frame137RenderHome=render;
 home.addEventListener('click',e=>{
  const b=e.target.closest('[data-frame137-go],[data-frame137-open],[data-frame137-search]');if(!b)return;
  if(b.hasAttribute('data-frame137-go'))go(b.dataset.frame137Go);
  else if(b.hasAttribute('data-frame137-open'))window.frame137OpenSeries?.(b.dataset.frame137Open,b.dataset.season);
  else if(b.dataset.frame137Search)search(b.dataset.frame137Search);
 });
 let queued=false;
 function refresh(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render()})}
 for(const event of ['frame:world-changed','frame:world-art-ready','frame:trending-ready','frame:schedule-cache-updated','frame:schedule-first-page'])window.addEventListener(event,refresh);
 render();
 // Reuse existing schedule warmup; never add a separate startup fetch.
 setTimeout(()=>{if(document.body.classList.contains('frame-home-mode'))window.frameWarmSchedule?.()},12000);
})();
