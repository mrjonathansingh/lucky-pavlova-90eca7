/* FRAME module 1 id="frame-transfer" */

(()=>{
const KEY='frame_fresh_library_v1',legacy='frame_anime_v2';
const foot=document.querySelector('.footer');if(!foot)return;
const panel=document.createElement('section');panel.innerHTML='<div class="backup-tools"><button id="export-frame" type="button">↓ Backup my list</button><label for="import-frame">↑ Restore my list<input id="import-frame" type="file" accept=".json,application/json"></label></div><p class="backup-hint">Save a backup before changing website addresses. Restoring adds saved anime without deleting your existing list.</p>';foot.before(panel);
document.getElementById('export-frame').addEventListener('click',()=>{
let current=[],old=[];try{current=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}try{old=JSON.parse(localStorage.getItem(legacy)||'[]')}catch{}
let metadata={};try{metadata=JSON.parse(localStorage.getItem('frame_library_metadata_v1')||'{}')}catch{}const payload={app:'FRAME',version:2,exportedAt:new Date().toISOString(),library:Array.isArray(current)?current:[],legacy:Array.isArray(old)?old:[],metadata:metadata&&typeof metadata==='object'&&!Array.isArray(metadata)?metadata:{}};
const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='FRAME-anime-backup.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
document.getElementById('import-frame').addEventListener('change',async e=>{
const file=e.target.files?.[0];if(!file)return;if(file.size>5e6){alert('Backup file is too large.');return}
try{const data=JSON.parse(await file.text());if(data.app!=='FRAME'||!Array.isArray(data.library))throw Error('Not a FRAME backup');
let existing=[];try{existing=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}
if(!Array.isArray(existing))existing=[];const ids=new Set(existing.map(x=>String(x.id)));
for(const item of data.library){if(!item||typeof item!=='object'||item.id==null||typeof item.title!=='string')continue;if(!ids.has(String(item.id))){existing.push(item);ids.add(String(item.id))}}
localStorage.setItem(KEY,JSON.stringify(existing));if(data.metadata&&typeof data.metadata==='object'&&!Array.isArray(data.metadata)){let currentMeta={};try{currentMeta=JSON.parse(localStorage.getItem('frame_library_metadata_v1')||'{}')}catch{}localStorage.setItem('frame_library_metadata_v1',JSON.stringify({...data.metadata,...currentMeta}))}if(Array.isArray(data.legacy)&&data.legacy.length&&!localStorage.getItem(legacy))localStorage.setItem(legacy,JSON.stringify(data.legacy));
alert('Backup restored. '+existing.length+' anime saved.');location.reload();
}catch(err){alert('Could not restore this backup: '+err.message)}finally{e.target.value=''}
});
})();

;
/* FRAME module 2  */
if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=36',{updateViaCache:'none'}).catch(()=>{}))}
;
/* FRAME module 3 id="frame-home-controller" */

(()=>{
'use strict';
const KEY='frame_fresh_library_v1',home=document.getElementById('frame-home');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const base=t=>String(t||'').replace(/\s*[:\-–]?\s*(?:season|series|part)\s*\d+.*$/i,'').replace(/\s+(?:II|III|IV|V|VI)$/i,'').trim();
const groups=()=>{const map=new Map();for(const a of read()){const k=a.seriesKey||base(a.title).toLowerCase()||String(a.id);if(!map.has(k))map.set(k,[]);map.get(k).push(a)}return [...map].map(([key,items])=>({key,items,watched:items.reduce((n,a)=>n+(Number(a.watched)||0),0),total:items.reduce((n,a)=>n+(Number(a.total)||0),0)}))};
const name=g=>g.items[0].seriesName||base(g.items[0].title)||g.items[0].title;
const poster=g=>g.items.find(a=>a.poster)?.poster||'';
const img=g=>poster(g)?'<img loading="lazy" src="'+esc(poster(g))+'" alt="">':'';
function navigate(section){
document.body.classList.toggle('frame-home-mode',section==='home');
document.querySelectorAll('.bottom [data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===section));
if(section==='home'){render();window.scrollTo(0,0)}
}
function openGroup(key,seasonId,episode){
navigate('library');
document.querySelector('.tabs [data-view="library"]')?.click();
const cards=[...document.querySelectorAll('#saved [data-group]')];
const card=cards.find(x=>x.dataset.group===key);
if(!card)return;
card.querySelector('[data-action="open-series"]')?.click();
if(!seasonId)return;
const tile=[...document.querySelectorAll('#detail-body [data-select-season]')].find(b=>b.dataset.selectSeason===String(seasonId));
if(tile&&!tile.classList.contains('active'))tile.click();
if(!episode)return;
let attempts=0;
const jump=()=>{
const input=document.querySelector('#frame-episode-results [data-episode-page-input]');
if(input){input.value=episode;document.querySelector('#frame-episode-results [data-episode-page-go]')?.click();return}
if(++attempts<18)setTimeout(jump,350);
};
setTimeout(jump,100);
}
function render(){
const all=groups(),watching=all.filter(g=>g.items.some(a=>a.status==='Watching')),planned=all.filter(g=>g.items.some(a=>a.status==='Plan to Watch')),completed=all.filter(g=>g.items.every(a=>a.status==='Completed'));
const current=watching.find(g=>g.items.some(a=>Number(a.watched)>0))||watching[0];
const nextSeason=g=>g?.items.find(a=>a.status==='Watching'&&(a.total==null||Number(a.watched||0)<Number(a.total)))||g?.items.find(a=>a.status==='Watching')||g?.items[0];
const nextNumber=g=>Number(nextSeason(g)?.watched||0)+1;
const tiles=(list)=>'<div class="frame-home-row">'+list.slice(0,12).map(g=>'<button class="frame-home-tile" data-home-open="'+esc(g.key)+'">'+img(g)+'<strong>'+esc(name(g))+'</strong><small>'+g.watched+(g.total?' / '+g.total:'')+' watched</small></button>').join('')+'</div>';
home.innerHTML='<header class="frame-landing-heading"><div><span class="frame-landing-eyebrow">YOUR ANIME UNIVERSE</span><h1>Welcome back<span>.</span></h1><p>Every story, right where you left it.</p></div><button type="button" class="frame-world-toggle" data-world-cycle>✦ <span id="frame-world-label">Change world</span> ↻</button></header>'+
(current?'<section class="frame-feature" style="'+(poster(current)?'--feature-image:url(&quot;'+esc(poster(current))+'&quot;)':'')+'"><div class="frame-feature-art">'+img(current)+'</div><div class="frame-feature-shade"></div><div class="frame-feature-content"><span class="frame-feature-tag"><span class="frame-live-dot"></span> PICK UP WHERE YOU LEFT OFF</span><h2>'+esc(name(current))+'</h2><p>Episode '+nextNumber(current)+' is next'+(current.total?' · '+Math.max(0,current.total-current.watched)+' remaining':'')+'</p><div class="frame-feature-progress"><span style="width:'+(current.total?Math.min(100,Math.round(current.watched/current.total*100)):0)+'%"></span></div><button class="frame-feature-button" data-home-open="'+esc(current.key)+'" data-home-season="'+esc(String(nextSeason(current)?.id||''))+'" data-home-episode="'+nextNumber(current)+'">▶ &nbsp; Continue episode '+nextNumber(current)+'</button></div></section>':
'<section class="frame-feature frame-feature-empty"><div class="frame-feature-content"><span class="frame-feature-tag">YOUR NEXT OBSESSION AWAITS</span><h2>Every great story starts somewhere.</h2><p>'+(all.length?'Set an anime to Watching to pick up right here.':'Build your list, track your progress, and make FRAME yours.')+'</p><button class="frame-feature-button" data-home-discover>Explore anime &nbsp; ↗</button></div></section>')+
'<div class="frame-home-metrics"><div><strong>'+all.length+'</strong><span>IN YOUR LIBRARY</span></div><div><strong>'+all.reduce((n,g)=>n+g.watched,0)+'</strong><span>EPISODES WATCHED</span></div><div><strong>'+completed.length+'</strong><span>STORIES FINISHED</span></div></div>'+
(watching.length?'<div class="frame-home-head frame-section-head"><div><span class="frame-section-kicker">YOUR ROTATION</span><h2>Continue watching</h2></div><button data-home-library>See all ↗</button></div>'+tiles(watching):'')+
(planned.length?'<div class="frame-home-head frame-section-head"><div><span class="frame-section-kicker">ON YOUR RADAR</span><h2>Watch next</h2></div><button data-home-library>See all ↗</button></div>'+tiles(planned):'')+
(completed.length?'<div class="frame-home-head frame-section-head"><div><span class="frame-section-kicker">THE ARCHIVE</span><h2>Finished stories</h2></div></div>'+tiles(completed):'');
}
document.querySelector('.bottom').addEventListener('click',e=>{
const b=e.target.closest('[data-nav]');if(!b)return;
const section=b.dataset.nav;
if(section==='search')return; // Dedicated search controller handles its own view.
e.preventDefault();e.stopImmediatePropagation();
if(section==='home'){window.frameLeaveSearch?.();navigate('home');return}
window.frameLeaveSearch?.();navigate(section);
const tab=document.querySelector('.tabs [data-view="'+(section==='library'?'library':'discover')+'"]');
if(tab)tab.click();
if(section==='search'){const input=document.getElementById('query');input?.focus();input?.scrollIntoView({block:'start',behavior:'smooth'})}
else window.scrollTo({top:0,behavior:'auto'});
},true);
home.addEventListener('click',e=>{if(e.target.closest('[data-world-cycle]')){window.frameCycleWorld?.();return}const b=e.target.closest('[data-home-open],[data-home-discover],[data-home-library]');if(!b)return;
if(b.hasAttribute('data-home-open'))openGroup(b.dataset.homeOpen,b.dataset.homeSeason,Number(b.dataset.homeEpisode)||0);
else if(b.hasAttribute('data-home-library')){navigate('library');document.querySelector('.tabs [data-view="library"]')?.click()}
else{navigate('discover');document.querySelector('.tabs [data-view="discover"]')?.click()}
});
document.getElementById('saved')?.addEventListener('click',()=>setTimeout(render,30));
window.addEventListener('storage',render);
window.addEventListener('frame:library-updated',render);
navigate('home');
})();

;
/* FRAME navigation: single primary handler in Home controller; search module owns Search */

/* FRAME module 5 id="frame-search-screen-js" */

(function(){
const app=document.querySelector('.app'),discover=document.getElementById('discover'),nav=document.querySelector('.bottom');
if(!app||!discover||!nav)return;
const section=document.createElement('section');section.id='frame-search-screen';
section.innerHTML='<h1 class="frame-search-title">Search anime</h1><p class="frame-search-hint">Find a series, season, or your next favorite.</p><div id="frame-search-controls"></div><div id="frame-search-content"></div>';
discover.before(section);
const search=document.querySelector('.app>.search'),results=document.getElementById('results'),notice=document.getElementById('notice'),more=document.getElementById('more');
const originalSearchParent=search?.parentNode,originalSearchNext=search?.nextSibling;
const originalResultsParent=results?.parentNode,originalNoticeParent=notice?.parentNode,originalMoreParent=more?.parentNode;
function moveSearch(on){
if(!search||!results||!notice||!more)return;
if(on){
section.querySelector('#frame-search-controls').append(search);
const content=section.querySelector('#frame-search-content');
content.append(results,more,notice);
}else{
if(originalSearchNext?.parentNode===originalSearchParent)originalSearchParent.insertBefore(search,originalSearchNext);
else originalSearchParent.insertBefore(search,originalSearchParent.querySelector('.tabs'));
originalResultsParent.append(results,more,notice);
}
}
function switchToSearch(){
document.body.classList.remove('frame-home-mode','frame-discover-mode','frame-library-mode');
document.body.classList.add('frame-search-mode');
document.getElementById('library').classList.add('hidden');
discover.classList.add('hidden');
document.getElementById('frame-home').style.display='none';
moveSearch(true);
nav.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav==='search'));
window.scrollTo(0,0);
setTimeout(()=>document.getElementById('query')?.focus(),80);
}
function leaveSearch(){
if(!document.body.classList.contains('frame-search-mode'))return;
moveSearch(false);document.body.classList.remove('frame-search-mode');document.getElementById('frame-home').style.removeProperty('display');
}
window.frameLeaveSearch=leaveSearch;
nav.addEventListener('click',function(e){
const b=e.target.closest('[data-nav]');if(!b)return;
if(b.dataset.nav==='search'){e.preventDefault();e.stopImmediatePropagation();switchToSearch()}
else leaveSearch();
},true);
document.querySelectorAll('.tabs [data-view]').forEach(b=>b.addEventListener('click',leaveSearch,true));
})();

;
/* FRAME module 6 id="frame-trending-themes" */

(function(){
'use strict';
const home=document.getElementById('frame-home');if(!home)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themes={violet:['#b9a2ff','#252035'],ocean:['#6dd9e8','#102c3a'],ember:['#ffb47d','#38221e'],rose:['#ff9cbd','#3b2032']};
let theme='violet';try{theme=localStorage.getItem('frame_theme_v1')||'violet'}catch{}
function applyTheme(t){if(!themes[t])return;theme=t;document.documentElement.style.setProperty('--frame-accent',themes[t][0]);document.documentElement.style.setProperty('--frame-theme-glow',themes[t][1]);document.documentElement.dataset.frameTheme=t;try{localStorage.setItem('frame_theme_v1',t)}catch{}document.querySelectorAll('[data-frame-theme]').forEach(b=>{b.classList.toggle('selected',b.dataset.frameTheme===t);b.setAttribute('aria-pressed',String(b.dataset.frameTheme===t))})}
applyTheme(theme);
const colors=Object.keys(themes);
const palette=document.createElement('div');palette.className='frame-theme-picker';palette.innerHTML='<span>MAKE IT YOURS</span><div role="group" aria-label="Color theme">'+colors.map(t=>'<button type="button" data-frame-theme="'+t+'" aria-label="'+t+' theme" title="'+t+' theme" style="--swatch:'+themes[t][0]+'"></button>').join('')+'</div>';
document.querySelector('.top')?.appendChild(palette);
palette.addEventListener('click',e=>{const b=e.target.closest('[data-frame-theme]');if(b)applyTheme(b.dataset.frameTheme)});applyTheme(theme);
const section=document.createElement('section');section.className='frame-trending';section.innerHTML='<div class="frame-trending-heading"><div><span class="frame-section-kicker">WHAT THE WORLD IS WATCHING</span><h2>Trending right now<span class="frame-trending-spark"> ✳</span></h2></div><span class="frame-trending-source">LIVE ANIME PICKS</span></div><div class="frame-trending-stage"><div class="frame-trending-placeholder">Finding the latest anime…</div></div><div class="frame-trending-controls"><div class="frame-trending-dots"></div><div class="frame-trending-arrows"><button data-trend-prev aria-label="Previous trending anime">←</button><button data-trend-next aria-label="Next trending anime">→</button></div></div>';
home.before(section);
let list=[],index=0,interval=null;
function display(){
if(!list.length)return;
const a=list[index],image=a.coverImage?.extraLarge||a.coverImage?.large||'',banner=a.bannerImage||image;
section.querySelector('.frame-trending-stage').innerHTML='<div class="frame-trending-background" style="background-image:linear-gradient(90deg,#0b0b13 0%,#0b0b13e9 32%,#0b0b1350 100%),url(&quot;'+esc(banner)+'&quot;)"></div><div class="frame-trending-body"><span class="frame-trending-rank">#'+String(index+1).padStart(2,'0')+' <span> / TRENDING NOW</span></span><h3>'+esc(a.title?.english||a.title?.romaji||'Anime')+'</h3><p>'+esc([a.format,a.seasonYear,a.episodes?a.episodes+' episodes':null].filter(Boolean).join(' · '))+'</p><button data-trend-search>Explore this anime ↗</button></div><img class="frame-trending-poster" src="'+esc(image)+'" alt="" loading="lazy" referrerpolicy="no-referrer">';
section.querySelector('.frame-trending-dots').innerHTML=list.map((_,i)=>'<button aria-label="Show trending anime '+(i+1)+'" data-trend-index="'+i+'" class="'+(i===index?'active':'')+'"></button>').join('');
}
function renderShelf(){
let shelf=section.querySelector('.frame-trending-shelf');
if(!shelf){shelf=document.createElement('div');shelf.className='frame-trending-shelf';section.appendChild(shelf)}
shelf.innerHTML=list.map((a,i)=>'<button class="frame-trending-mini '+(i===index?'active':'')+'" data-trend-index="'+i+'"><span class="frame-trending-mini-cover"><img src="'+esc(a.coverImage?.large||'')+'" alt="" loading="lazy" referrerpolicy="no-referrer"></span><span class="frame-trending-mini-copy"><small>0'+(i+1)+' / TRENDING</small><strong>'+esc(a.title?.english||a.title?.romaji||'Anime')+'</strong></span></button>').join('');
}
function change(n){if(!list.length)return;index=(n+list.length)%list.length;display();renderShelf()}
function start(){clearInterval(interval);if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;interval=setInterval(()=>{if(!document.hidden&&document.body.classList.contains('frame-home-mode'))change(index+1)},6500)}
section.addEventListener('click',e=>{
if(e.target.closest('[data-trend-next]')){change(index+1);start()}
else if(e.target.closest('[data-trend-prev]')){change(index-1);start()}
else if(e.target.closest('[data-trend-index]')){change(Number(e.target.closest('[data-trend-index]').dataset.trendIndex));start()}
else if(e.target.closest('[data-trend-search]')){const a=list[index];document.querySelector('.bottom [data-nav="search"]')?.click();const input=document.getElementById('query');if(input){input.value=a.title?.english||a.title?.romaji||'';input.dispatchEvent(new Event('input',{bubbles:true}))}}
});
const observer=new MutationObserver(()=>{section.style.display=document.body.classList.contains('frame-home-mode')?'block':'none'});observer.observe(document.body,{attributes:true,attributeFilter:['class']});section.style.display=document.body.classList.contains('frame-home-mode')?'block':'none';
async function fetchTrending(){
const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);
try{
const query='query { Page(page:1,perPage:7) { media(type:ANIME,sort:TRENDING_DESC,isAdult:false) { id title { english romaji } coverImage { extraLarge large } bannerImage episodes format seasonYear } } }';
const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),signal:controller.signal});
if(!r.ok)throw Error('Anime feed unavailable');const json=await r.json();list=(json.data?.Page?.media||[]).filter(a=>a.coverImage?.large);if(!list.length)throw Error('No trending data');
display();renderShelf();start();
}catch(e){section.querySelector('.frame-trending-stage').innerHTML='<div class="frame-trending-placeholder">Trending anime is temporarily unavailable. <button data-trend-retry>Try again</button></div>'}
finally{clearTimeout(timeout)}
}
section.addEventListener('click',e=>{if(e.target.closest('[data-trend-retry]'))fetchTrending()});
fetchTrending();
})();

;
/* FRAME module 7 id="frame-infinite-discover" */

(function(){
'use strict';
const more=document.getElementById('more'),results=document.getElementById('results');
if(!more||!results)return;
more.textContent='Scroll for more anime';
more.setAttribute('aria-label','Load the next anime page');
let failed=false,seenCount=0;
const observer=new IntersectionObserver(entries=>{
if(!entries.some(x=>x.isIntersecting)||failed||more.disabled||more.classList.contains('hidden'))return;
if(document.body.classList.contains('frame-home-mode')||document.body.classList.contains('frame-library-mode'))return;
if(!results.children.length)return;
more.click();
},{root:null,rootMargin:'850px 0px',threshold:0});
observer.observe(more);
const mutations=new MutationObserver(()=>{
const n=results.children.length;
if(n!==seenCount){seenCount=n;failed=false}
if(!more.disabled&&!more.classList.contains('hidden'))more.textContent=failed?'Retry loading anime':'Scroll for more anime';
});
mutations.observe(results,{childList:true});
const state=new MutationObserver(()=>{
if(more.disabled)return;
if(more.textContent==='Load more anime')more.textContent=failed?'Retry loading anime':'Scroll for more anime';
});
state.observe(more,{childList:true,attributes:true,attributeFilter:['disabled','class']});
more.addEventListener('click',e=>{if(e.isTrusted)failed=false},true);
window.addEventListener('unhandledrejection',()=>{},false);
})();

;
/* FRAME module 8 id="frame-tmdb-global-js" */

(function(){
const button=document.getElementById('frame-tmdb-global');if(!button)return;
const refresh=()=>{button.textContent='🎬 TMDB AUTO ✓'};
button.addEventListener('click',()=>{
const current=localStorage.getItem('frame_tmdb_proxy')||'';
const proxy=window.prompt('Cloudflare Worker URL (leave empty to use a personal TMDB key instead):',current);
if(proxy===null)return;
const cleaned=proxy.trim().replace(/\/$/,'');
if(cleaned){
try{const url=new URL(cleaned);if(url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev'))throw Error('URL must be an HTTPS workers.dev address')}
catch{window.alert('Please enter the HTTPS URL of your Cloudflare Worker (ending in .workers.dev).');return}
localStorage.setItem('frame_tmdb_proxy',cleaned);localStorage.removeItem('frame_tmdb_key');refresh();window.alert('FRAME will use your Cloudflare Worker automatically. Open an anime in Discover to test it.');return
}
localStorage.removeItem('frame_tmdb_proxy');
const key=window.prompt('TMDB v3 API key (saved on this device until your Worker is ready):',localStorage.getItem('frame_tmdb_key')||'');
if(key===null){refresh();return}
if(!/^[a-f0-9]{32}$/i.test(key.trim())){window.alert('Enter a valid 32-character TMDB key.');return}
localStorage.setItem('frame_tmdb_key',key.trim());refresh();
});
refresh();
})();

;
/* FRAME module 9 id="frame-library-command-js" */

(function(){
'use strict';
const KEY='frame_fresh_library_v1',CACHE='frame_upcoming_sequels_v1';
const lib=document.getElementById('library'),saved=document.getElementById('saved');
if(!lib||!saved)return;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\x27':'&#39;'}[c]));
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(x)?x:[]}catch{return []}};
const root=document.createElement('div');root.id='frame-library-command';
root.innerHTML='<div class="frame-command-stats" id="frame-command-stats"></div><div class="frame-command-controls"><select id="frame-command-sort" aria-label="Sort saved anime"><option value="recent">Recently saved</option><option value="title">Title A–Z</option><option value="progress">Most progress</option><option value="remaining">Most episodes left</option></select><select id="frame-command-group" aria-label="Organize saved anime"><option value="flat">All saved titles</option><option value="franchise">Group by franchise</option></select></div><section class="frame-command-panel"><h3>▶ Continue watching</h3><div id="frame-command-continue"></div></section><section class="frame-command-panel frame-upcoming"><h3>✦ Upcoming seasons for you</h3><p>Check sequel announcements for anime in your library. Only confirmed catalog data will be shown; release dates may be unknown.</p><button id="frame-check-sequels" type="button">Check my saved anime</button><div class="frame-command-upcoming" id="frame-command-upcoming"></div></section>';
lib.insertBefore(root,saved);
const stats=root.querySelector('#frame-command-stats'),cont=root.querySelector('#frame-command-continue'),up=root.querySelector('#frame-command-upcoming');
const sort=root.querySelector('#frame-command-sort'),group=root.querySelector('#frame-command-group');
const base=x=>String(x||'').replace(/\s*[:\-–]?\s*(?:season|series|part)\s*\d+.*$/i,'').replace(/\s+(?:II|III|IV|V|VI)$/i,'').replace(/\s*\(\d{4}\)\s*$/,'').trim().toLowerCase();
const name=a=>a.title||a.title_english||'Untitled';
const remaining=a=>Math.max(0,(Number(a.total)||0)-(Number(a.watched)||0));
const poster=a=>a.poster||a.images?.webp?.large_image_url||a.images?.jpg?.image_url||'';
const stat=(n,t)=>'<div class="frame-command-stat"><strong>'+n+'</strong><span>'+t+'</span></div>';
function update(){
if(lib.classList.contains('hidden'))return;
const items=read(),watching=items.filter(a=>a.status==='Watching'),completed=items.filter(a=>a.status==='Completed');
stats.innerHTML=stat(items.length,'Saved')+stat(watching.length,'Watching')+stat(completed.length,'Completed');
const active=watching.filter(a=>remaining(a)>0||!Number(a.total)).sort((a,b)=>(Number(b.watched)||0)-(Number(a.watched)||0)).slice(0,4);
cont.innerHTML=active.length?active.map(a=>'<div class="frame-command-item">'+(poster(a)?'<img src="'+esc(poster(a))+'" alt="">':'')+'<div><strong>'+esc(name(a))+'</strong><small>Watched '+(Number(a.watched)||0)+(Number(a.total)?' / '+Number(a.total):'')+' · Next episode '+((Number(a.watched)||0)+1)+'</small></div><button data-resume="'+esc(a.id)+'">Open</button></div>').join(''):'<p>Set an anime to Watching to see it here.</p>';
const cards=[...saved.children].filter(x=>x.nodeType===1);
const lookup=new Map(items.map((a,i)=>[String(a.id),{a,i}]));
const getCard=x=>{const b=x.querySelector('[data-id]');if(b&&lookup.has(b.dataset.id))return lookup.get(b.dataset.id);const title=x.querySelector('h3')?.textContent?.trim();return items.map((a,i)=>({a,i})).find(v=>name(v.a)===title)||null};
const annotated=cards.map((el,i)=>({el,record:getCard(el),i}));
const method=sort.value;
annotated.sort((x,y)=>{const a=x.record?.a,b=y.record?.a;if(!a||!b)return x.i-y.i;if(method==='title')return name(a).localeCompare(name(b));if(method==='progress')return (Number(b.watched)||0)-(Number(a.watched)||0);if(method==='remaining')return remaining(b)-remaining(a);return (y.record?.i||0)-(x.record?.i||0)});
if(group.value==='franchise')annotated.sort((x,y)=>base(x.record?.a?.seriesName||name(x.record?.a)).localeCompare(base(y.record?.a?.seriesName||name(y.record?.a)))||x.i-y.i);
if(annotated.some((x,i)=>saved.children[i]!==x.el)){for(const x of annotated)saved.appendChild(x.el)}
}
sort.addEventListener('change',update);group.addEventListener('change',update);
cont.addEventListener('click',e=>{const b=e.target.closest('[data-resume]');if(!b)return;const id=b.dataset.resume;const card=[...saved.children].find(x=>x.querySelector('[data-id="'+CSS.escape(id)+'"]'));if(card){card.scrollIntoView({behavior:'smooth',block:'center'});const click=card.querySelector('.cover,img,h3');if(click)click.click()}else{const original=read().find(a=>String(a.id)===id);if(original){const card=[...saved.children].find(x=>x.textContent.includes(name(original)));card?.scrollIntoView({behavior:'smooth',block:'center'})}}});
function renderUpcoming(){
let data={};try{data=JSON.parse(localStorage.getItem(CACHE)||'{}')}catch{}
const values=Object.values(data).flatMap(x=>Array.isArray(x)?x:[]),unique=[...new Map(values.map(x=>[x.id,x])).values()];
up.innerHTML=unique.length?unique.map(x=>'<article><strong>'+esc(x.title)+'</strong><small>'+esc(x.status||'Announcement status unknown')+(x.date?' · '+esc(x.date):' · Release date unconfirmed')+'</small></article>').join(''):'<p>No confirmed sequel announcements saved yet. Try the check button.</p>';
}
renderUpcoming();
root.querySelector('#frame-check-sequels').addEventListener('click',async e=>{
const btn=e.currentTarget;btn.disabled=true;btn.textContent='Checking announcements…';
const entries=read().filter(a=>/^\d+$/.test(String(a.id))).slice(0,12),cache={};let checked=0;
for(const a of entries){
try{
const r=await fetch('https://api.jikan.moe/v4/anime/'+a.id+'/relations');
if(!r.ok)throw Error('Catalog unavailable');
const json=await r.json();
const sequels=(json.data||[]).filter(x=>/sequel/i.test(x.relation)).flatMap(x=>x.entry||[]).filter(x=>x.type==='anime').map(x=>({id:x.mal_id,title:x.name,status:'Sequel listed · release status not verified'}));
cache[a.id]=sequels;checked++;
}catch{}
await new Promise(resolve=>setTimeout(resolve,430));
}
try{localStorage.setItem(CACHE,JSON.stringify(cache))}catch{}
renderUpcoming();btn.disabled=false;btn.textContent='Check again';if(!checked)up.innerHTML='<p>Anime catalog unavailable right now. Try again later.</p>';
});
const observer=new MutationObserver(()=>{if(!lib.classList.contains('hidden')){clearTimeout(observer.timer);observer.timer=setTimeout(update,90)}});
observer.observe(saved,{childList:true});
const view=new MutationObserver(()=>{if(!lib.classList.contains('hidden'))update()});view.observe(lib,{attributes:true,attributeFilter:['class']});
update();
})();

;
/* FRAME module 10 id="frame-refinement-51-js" */

(()=>{
'use strict';
const KEY='frame_fresh_library_v1',lib=document.getElementById('library'),command=document.getElementById('frame-library-command');
if(!lib||!command)return;
const read=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(x)?x:[]}catch{return []}};
const recap=document.createElement('section');recap.className='frame-recap';recap.setAttribute('aria-label','Your anime watching recap');
recap.innerHTML='<div class="frame-overline">YOUR ANIME RECAP</div><h3>Every episode counts.</h3><p>Your progress, all in one place.</p><div class="frame-recap-grid"><div><strong id="frame-recap-episodes">0</strong><small>Episodes watched</small></div><div><strong id="frame-recap-hours">0h</strong><small>Estimated watch time</small></div><div><strong id="frame-recap-completed">0</strong><small>Completed titles</small></div><div><strong id="frame-recap-series">0</strong><small>Anime in your library</small></div></div><div class="frame-recap-foot" id="frame-recap-note">Watch time uses an estimated 24 minutes per episode. No viewing history is invented.</div>';
command.insertBefore(recap,command.firstChild);
const backup=document.createElement('section');backup.className='frame-backup-card';
backup.innerHTML='<div><strong>Keep your anime safe</strong><small>Download your saved anime and progress as a JSON backup. Restore merges missing titles without deleting existing ones.</small></div><div class="frame-backup-actions"><button type="button" id="frame-backup-quick">↓ Backup</button><label for="frame-restore-quick">↑ Restore<input id="frame-restore-quick" type="file" accept=".json,application/json"></label></div>';
recap.after(backup);
const watched=x=>Math.max(0,Math.floor(Number(x.watched)||0));
function refresh(){
if(lib.classList.contains('hidden'))return;
const data=read(),count=data.reduce((n,x)=>n+watched(x),0),completed=data.filter(x=>x.status==='Completed').length;
document.getElementById('frame-recap-episodes').textContent=count.toLocaleString();
document.getElementById('frame-recap-hours').textContent=(count*24/60).toLocaleString(undefined,{maximumFractionDigits:1})+'h';
document.getElementById('frame-recap-completed').textContent=completed.toLocaleString();
document.getElementById('frame-recap-series').textContent=data.length.toLocaleString();
}
document.getElementById('frame-backup-quick').addEventListener('click',()=>document.getElementById('export-frame')?.click());
document.getElementById('frame-restore-quick').addEventListener('change',async e=>{
const file=e.target.files?.[0];if(!file)return;
const original=document.getElementById('import-frame');if(!original){alert('Restore is unavailable.');return}
try{const transfer=new DataTransfer();transfer.items.add(file);original.files=transfer.files;original.dispatchEvent(new Event('change',{bubbles:true}))}catch{alert('Please use Restore my list at the bottom of FRAME.')}
e.target.value='';
});
const watch=new MutationObserver(()=>{if(!lib.classList.contains('hidden'))refresh()});
watch.observe(lib,{attributes:true,attributeFilter:['class']});
window.addEventListener('storage',e=>{if(e.key===KEY)refresh()});
document.getElementById('saved')?.addEventListener('click',()=>setTimeout(refresh,120));
document.getElementById('detail-body')?.addEventListener('change',()=>setTimeout(refresh,150));
document.getElementById('detail-body')?.addEventListener('click',()=>setTimeout(refresh,150));
refresh();
})();

;
/* FRAME module 11 id="frame-save-tools-53-js" */

(()=>{
'use strict';
const KEY='frame_fresh_library_v1',META='frame_library_metadata_v1';
const get=()=>{try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const getMeta=()=>{try{const a=JSON.parse(localStorage.getItem(META)||'{}');return a&&typeof a==='object'&&!Array.isArray(a)?a:{}}catch{return {}}};
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\x27':'&#39;'}[c]));
const detail=document.getElementById('detail-body'),saved=document.getElementById('saved');if(!detail||!saved)return;
let activeDialog=null;
function open(id){
const anime=get().find(a=>String(a.id)===String(id));if(!anime)return;
activeDialog?.remove();
const meta=getMeta()[String(id)]||{};
const layer=document.createElement('div');layer.className='frame-save-overlay';layer.setAttribute('role','presentation');
layer.innerHTML='<div class="frame-save-dialog" role="dialog" aria-modal="true" aria-labelledby="frame-save-title"><h2 id="frame-save-title">Organize this anime</h2><p>'+safe(anime.title)+' · Your personal collection</p><label for="frame-save-status">Watch status</label><select id="frame-save-status">'+['Plan to Watch','Watching','Completed','On Hold','Dropped'].map(x=>'<option '+(anime.status===x?'selected':'')+'>'+x+'</option>').join('')+'</select><label for="frame-save-priority">Priority</label><select id="frame-save-priority">'+['Someday','Low','Normal','High','Watch next'].map(x=>'<option '+((meta.priority||'Normal')===x?'selected':'')+'>'+x+'</option>').join('')+'</select><label for="frame-save-rating">My rating</label><select id="frame-save-rating"><option value="">Not rated</option>'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'" '+(Number(meta.rating)===i+1?'selected':'')+'>'+(i+1)+' / 10</option>').join('')+'</select><label for="frame-save-notes">Personal notes</label><textarea id="frame-save-notes" maxlength="1000" placeholder="Why you saved it, favorite moments, or what to watch next…">'+safe(meta.notes||'')+'</textarea><div class="frame-save-row"><button type="button" data-frame-cancel>Cancel</button><button type="button" class="primary" data-frame-save>Save changes</button></div><button type="button" class="frame-save-danger" data-frame-remove>Remove from library…</button></div>';
document.body.appendChild(layer);activeDialog=layer;
const close=()=>{layer.remove();if(activeDialog===layer)activeDialog=null};
layer.addEventListener('click',e=>{if(e.target===layer||e.target.closest('[data-frame-cancel]')){close();return}
if(e.target.closest('[data-frame-save]')){
const data=get(),item=data.find(a=>String(a.id)===String(id));if(!item){close();return}
item.status=layer.querySelector('#frame-save-status').value;
const all=getMeta();all[String(id)]={...all[String(id)],priority:layer.querySelector('#frame-save-priority').value,rating:layer.querySelector('#frame-save-rating').value,notes:layer.querySelector('#frame-save-notes').value.trim()};
try{localStorage.setItem(KEY,JSON.stringify(data));localStorage.setItem(META,JSON.stringify(all));}catch{alert('Could not save changes. Device storage may be full.');return}
close();location.reload();return;
}
if(e.target.closest('[data-frame-remove]')){
if(!confirm('Remove '+anime.title+' from your library? This also removes its saved progress on this device.'))return;
const data=get().filter(a=>String(a.id)!==String(id));
try{localStorage.setItem(KEY,JSON.stringify(data));const all=getMeta();delete all[String(id)];localStorage.setItem(META,JSON.stringify(all));}catch{alert('Could not update the library.');return}
close();location.reload();
}});
layer.addEventListener('keydown',e=>{if(e.key==='Escape')close()});layer.querySelector('#frame-save-status').focus();
}
function decorate(){
const items=get();if(!items.length)return;
const series=detail.querySelector('.frame-series-header');if(series&&!detail.querySelector('.frame-collection-tools')){
const selected=detail.querySelector('[data-select-season].active')||detail.querySelector('[data-select-season]');
const id=selected?.dataset.selectSeason;
if(id&&items.some(a=>String(a.id)===String(id))){
const bar=document.createElement('div');bar.className='frame-collection-tools';bar.innerHTML='<button type="button" data-frame-manage="'+safe(id)+'">✦ Organize & rate this season</button>';
series.after(bar);
}}
for(const card of saved.querySelectorAll('[data-id]')){
const id=card.dataset.id;if(!items.some(a=>String(a.id)===String(id))||card.querySelector('[data-frame-manage]'))continue;
const button=document.createElement('button');button.className='frame-save-manage';button.type='button';button.dataset.frameManage=id;button.textContent='✦ Organize / Notes';
card.appendChild(button);
}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-frame-manage]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();open(b.dataset.frameManage)},true);
const observer=new MutationObserver(()=>{clearTimeout(observer.timer);observer.timer=setTimeout(decorate,70)});
observer.observe(detail,{childList:true,subtree:false});observer.observe(saved,{childList:true});
decorate();
})();

;
/* FRAME module 12 id="frame-curation-55-js" */

(()=>{
'use strict';
const META='frame_library_metadata_v1',KEY='frame_fresh_library_v1',saved=document.getElementById('saved'),library=document.getElementById('library');
if(!saved||!library)return;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\x27':'&#39;'}[c]));
const bar=document.createElement('div');bar.className='frame-curation-bar';bar.setAttribute('aria-label','My list quick filters');
bar.innerHTML='<button type="button" class="active" data-curation="all">All titles</button><button type="button" data-curation="favorites">★ Favorites</button><button type="button" data-curation="next">↗ Watch next</button><button type="button" data-curation="rated">✦ Rated</button><small id="frame-curation-count"></small>';
saved.before(bar);
let filter='all',pending=false;
const base=x=>String(x||'').replace(/\s*[:\-–]?\s*(?:season|series|part)\s*\d+.*$/i,'').replace(/\s+(?:II|III|IV|V|VI)$/i,'').replace(/\s*\(\d{4}\)\s*$/,'').trim().toLowerCase();
function decorate(){
pending=false;
const list=read(KEY,[]),meta=read(META,{}),groups=new Map();
if(!Array.isArray(list))return;
for(const a of list){const key=a.seriesKey||base(a.title)||String(a.id);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a)}
let shown=0;
for(const card of saved.querySelectorAll('.series-card[data-group]')){
const items=groups.get(card.dataset.group)||[];
const primary=items[0];if(!primary)continue;
const flags=items.map(a=>meta[String(a.id)]||{});
const favorite=flags.some(m=>m.favorite===true),next=flags.some(m=>m.priority==='Watch next'),rated=flags.some(m=>Number(m.rating)>0);
const priority=flags.find(m=>m.priority==='Watch next'||m.priority==='High')?.priority;
const rating=flags.map(m=>Number(m.rating)||0).filter(Boolean);
const visible=filter==='all'||(filter==='favorites'&&favorite)||(filter==='next'&&next)||(filter==='rated'&&rated);
card.hidden=!visible;if(visible)shown++;
const cover=card.querySelector('.cover');
if(cover&&!cover.querySelector('[data-curation-favorite]')){
const button=document.createElement('button');button.type='button';button.className='frame-curation-favorite';button.dataset.curationFavorite=String(primary.id);button.setAttribute('aria-label','Toggle favorite');cover.appendChild(button);
}
const button=cover?.querySelector('[data-curation-favorite]');if(button){button.classList.toggle('on',favorite);button.textContent=favorite?'★':'☆';button.setAttribute('aria-pressed',String(favorite));}
let badges=card.querySelector('.frame-curation-badges');
if(!badges){badges=document.createElement('div');badges.className='frame-curation-badges';card.querySelector('.series-count')?.after(badges)}
if(badges){const html=(favorite?'<span class="frame-curation-badge favorite">★ Favorite</span>':'')+(priority?'<span class="frame-curation-badge">'+esc(priority)+'</span>':'')+(rating?'<span class="frame-curation-badge">✦ '+Math.max(...rating)+'/10</span>':'');if(badges.innerHTML!==html)badges.innerHTML=html;}
}
const count=document.getElementById('frame-curation-count');if(count)count.textContent=shown+' shown';
}
function schedule(){if(pending)return;pending=true;setTimeout(decorate,45)}
bar.addEventListener('click',e=>{const button=e.target.closest('[data-curation]');if(!button)return;filter=button.dataset.curation;bar.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===button));schedule()});
saved.addEventListener('click',e=>{
const button=e.target.closest('[data-curation-favorite]');if(!button)return;
e.preventDefault();e.stopImmediatePropagation();
const id=button.dataset.curationFavorite,meta=read(META,{});meta[id]={...(meta[id]||{}),favorite:meta[id]?.favorite!==true};
try{localStorage.setItem(META,JSON.stringify(meta))}catch{alert('Unable to save favorite on this device');return}
schedule();
},true);
new MutationObserver(mutations=>{if(mutations.some(m=>[...m.addedNodes].some(n=>n.nodeType===1&&n.matches?.('.series-card'))))schedule()}).observe(saved,{childList:true});
window.addEventListener('storage',e=>{if(e.key===META||e.key===KEY)schedule()});
schedule();
})();

;
/* FRAME module 13 id="frame-media-recovery-60" */

(()=>{
'use strict';
const fallback=(img)=>{
const holder=img.closest('.cover,.frame-guide-episode-image,.frame-episode-thumb,.frame-series-art,.frame-season-tile,.frame-home-tile,.frame-home-hero,.detail-head,.frame-feature');
img.style.display='none';
if(holder?.classList.contains('frame-episode-thumb')){
const episode=holder.closest('[data-episode-number]')?.dataset.episodeNumber;
if(episode&&!holder.querySelector('.frame-episode-thumb-empty')){
const number=document.createElement('span');number.className='frame-episode-thumb-empty';number.textContent=String(episode).padStart(2,'0');holder.appendChild(number);
}
return;
}
if(holder&&!holder.querySelector('.frame-image-fallback')){
const span=document.createElement('span');span.className='frame-image-fallback';
span.setAttribute('aria-label','Artwork unavailable');span.textContent='✦';
holder.appendChild(span);
}
};
document.addEventListener('error',e=>{const img=e.target;if(img?.tagName!=='IMG')return;fallback(img)},true);
document.querySelectorAll('img').forEach(img=>{if(img.complete&&img.naturalWidth===0)fallback(img)});
})();

;
/* FRAME module 14 — anime-art atmosphere */
(()=>{
'use strict';
const KEY='frame_fresh_library_v1';
const worlds=[
{id:'sakura',name:'Sakura dusk',dark:'#322039',light:'#a75e89',accent:'#f4b4d2'},
{id:'neon',name:'Neon city',dark:'#0d1b37',light:'#4b58a3',accent:'#a9caff'},
{id:'forest',name:'Spirit forest',dark:'#0b2828',light:'#427966',accent:'#a6eac6'},
{id:'astral',name:'Astral sky',dark:'#211a40',light:'#6153a0',accent:'#d9c3ff'}
];
let last=-1;
const sky=document.createElement('div');sky.id='frame-world-backdrop';sky.setAttribute('aria-hidden','true');
sky.innerHTML='<div class="frame-world-art"><img alt="" decoding="async"></div><div class="frame-world-orb"></div><div class="frame-world-buildings"></div><div class="frame-world-stars"></div>';
document.body.prepend(sky);
function libraryArt(){
let list=[];try{list=JSON.parse(localStorage.getItem(KEY)||'[]')}catch{}
if(!Array.isArray(list))return [];
return list.filter(a=>a&&typeof a.poster==='string'&&/^https:\/\//.test(a.poster)).sort((a,b)=>(b.status==='Watching')-(a.status==='Watching')||Number(b.watched||0)-Number(a.watched||0)).slice(0,14);
}
let artworks=libraryArt(),artIndex=-1;
function updateArtwork(){
artworks=libraryArt();
const img=sky.querySelector('.frame-world-art img');
if(!artworks.length){img.removeAttribute('src');sky.classList.remove('has-art');return}
artIndex=(artIndex+1)%artworks.length;
img.src=artworks[artIndex].poster;
img.onerror=()=>{sky.classList.remove('has-art');img.removeAttribute('src')};
img.onload=()=>sky.classList.add('has-art');
}
window.frameCycleWorld=()=>{
let i=Math.floor(Math.random()*worlds.length);if(i===last)i=(i+1)%worlds.length;
last=i;const w=worlds[i];document.body.dataset.frameWorld=w.id;
document.documentElement.style.setProperty('--world-dark',w.dark);
document.documentElement.style.setProperty('--world-light',w.light);
document.documentElement.style.setProperty('--world-accent',w.accent);
const label=document.getElementById('frame-world-label');if(label)label.textContent=w.name;
updateArtwork();
};
const home=document.getElementById('frame-home');
if(home)new MutationObserver(()=>{
const label=document.getElementById('frame-world-label');
if(label&&last>=0)label.textContent=worlds[last].name;
}).observe(home,{childList:true});
window.addEventListener('storage',e=>{if(e.key===KEY)updateArtwork()});
window.addEventListener('frame:library-updated',updateArtwork);
window.frameCycleWorld();
})();

/* FRAME 75 — user-selected anime worlds and local companion */
(()=>{
'use strict';
const KEY='frame_selected_universe_v1';
const choices=[
{id:'shadow',name:'Shadow Monarch',tag:'Solo Leveling inspired',message:'The shadows await your command.'},
{id:'leaf',name:'Hidden Village',tag:'Naruto inspired',message:'Your next mission is ready.'},
{id:'voyage',name:'Grand Voyage',tag:'One Piece inspired',message:'Set a course for your next anime.'},
{id:'classic',name:'FRAME Original',tag:'Cinematic anime library',message:'Your anime world, your rules.'}
];
let chosen='shadow';try{chosen=localStorage.getItem(KEY)||'shadow'}catch{}
if(!choices.some(x=>x.id===chosen))chosen='shadow';
const panel=document.createElement('div');panel.id='frame-universe-picker';panel.hidden=true;panel.innerHTML='<div class="frame-universe-head"><strong>Choose your anime world</strong><button type="button" data-universe-close aria-label="Close worlds">×</button></div><p>Change your atmosphere anytime. Your saved anime stays exactly as it is.</p><div class="frame-universe-options">'+choices.map(x=>'<button type="button" data-universe="'+x.id+'"><strong>'+x.name+'</strong><small>'+x.tag+'</small></button>').join('')+'</div>';
document.body.append(panel);
const opener=document.createElement('button');opener.id='frame-universe-open';opener.type='button';opener.textContent='⚔ Worlds';opener.setAttribute('aria-label','Choose anime world');document.querySelector('.top')?.append(opener);
const buddy=document.createElement('div');buddy.id='frame-companion';buddy.innerHTML='<button type="button" id="frame-companion-toggle" aria-expanded="false" aria-label="Open anime guide"><span class="frame-companion-face" aria-hidden="true"><i></i><b></b><em></em></span><span class="frame-companion-glow"></span></button><section id="frame-companion-panel" hidden><div class="frame-companion-head"><strong>BELU <small>YOUR ANIME GUIDE</small></strong><button type="button" data-belu-close aria-label="Close guide">×</button></div><p id="frame-belu-response">The shadows await your command.</p><div class="frame-belu-actions"><button data-belu="watching">Continue watching</button><button data-belu="library">My anime</button><button data-belu="discover">Discover anime</button><button data-belu="worlds">Change world</button></div><form id="frame-belu-form"><input aria-label="Ask Belu" placeholder="Ask Belu to navigate…" maxlength="120"><button type="submit">Go</button></form><small class="frame-belu-disclaimer">Local navigation assistant · No cloud AI connected</small></section>';
document.body.append(buddy);
const response=buddy.querySelector('#frame-belu-response'),bubble=buddy.querySelector('#frame-companion-panel'),toggle=buddy.querySelector('#frame-companion-toggle');
function choose(id){const w=choices.find(x=>x.id===id);if(!w)return;chosen=id;try{localStorage.setItem(KEY,id)}catch{}document.body.dataset.frameUniverse=id;document.querySelectorAll('[data-universe]').forEach(b=>b.classList.toggle('active',b.dataset.universe===id));response.textContent=w.message;panel.hidden=true;const label=document.getElementById('frame-world-label');if(label)label.textContent=w.name;}
choose(chosen);
opener.addEventListener('click',()=>{panel.hidden=!panel.hidden;bubble.hidden=true;toggle.setAttribute('aria-expanded','false')});
panel.addEventListener('click',e=>{const b=e.target.closest('[data-universe]');if(b)choose(b.dataset.universe);if(e.target.closest('[data-universe-close]'))panel.hidden=true});
toggle.addEventListener('click',()=>{bubble.hidden=!bubble.hidden;toggle.setAttribute('aria-expanded',String(!bubble.hidden));panel.hidden=true});
function navigate(id){bubble.hidden=true;toggle.setAttribute('aria-expanded','false');document.querySelector('.bottom [data-nav="'+id+'"]')?.click()}
function command(q){const t=String(q||'').toLowerCase();if(/world|theme|shadow|monarch|village|voyage/.test(t)){panel.hidden=false;bubble.hidden=true;return}if(/watch|continue|unfinished|progress/.test(t)){navigate('home');response.textContent='Your Continue Watching shelf is on Home.';return}if(/list|saved|library|my anime/.test(t)){navigate('library');response.textContent='Opening your saved anime.';return}if(/search|find|look up/.test(t)){navigate('search');response.textContent='Search is ready.';return}if(/discover|trending|recommend/.test(t)){navigate('discover');response.textContent='Explore the anime catalog.';return}response.textContent='I can open Home, My List, Search, Discover, or change your anime world. A full AI conversation mode is not connected yet.'}
buddy.addEventListener('click',e=>{if(e.target.closest('[data-belu-close]')){bubble.hidden=true;toggle.setAttribute('aria-expanded','false')}const b=e.target.closest('[data-belu]');if(b)command(b.dataset.belu)});
buddy.querySelector('#frame-belu-form').addEventListener('submit',e=>{e.preventDefault();const input=e.currentTarget.querySelector('input');command(input.value);input.value=''});
})();

/* FRAME 78 — Shadow Monarch immersive environment, all decorative layers ignore touches */
(()=>{
'use strict';
const scene=document.createElement('div');
scene.id='frame-shadow-foreground';scene.setAttribute('aria-hidden','true');
scene.innerHTML='<div class="shadow-rift shadow-rift-left"></div><div class="shadow-rift shadow-rift-right"></div><div class="shadow-guard shadow-guard-left"><i class="shadow-guard-helm"></i><i class="shadow-guard-eyes"></i><i class="shadow-guard-armor"></i><i class="shadow-guard-blade"></i></div><div class="shadow-guard shadow-guard-right"><i class="shadow-guard-helm"></i><i class="shadow-guard-eyes"></i><i class="shadow-guard-armor"></i><i class="shadow-guard-blade"></i></div><div class="shadow-sparks"></div>';
document.body.prepend(scene);
const tag=document.createElement('div');tag.className='frame-realm-title';tag.setAttribute('aria-hidden','true');tag.innerHTML='<span>✦ THE SHADOW MONARCH’S DOMAIN</span><strong>ARISE.</strong><small>YOUR ANIME UNIVERSE</small>';
const home=document.getElementById('frame-home');if(home)home.prepend(tag);
const nav=document.querySelector('.bottom');
if(nav)nav.querySelectorAll('button').forEach(b=>{const id=b.dataset.nav;const glyph={home:'♛',discover:'⚔',search:'⌕',library:'▣'}[id];if(glyph){const span=b.querySelector('span');if(span)span.textContent=glyph}});
})();

/* FRAME 79 — roaming shadow minions, decorative and touch-transparent */
(()=>{
'use strict';
const field=document.createElement('div');field.id='frame-roaming-minions';field.setAttribute('aria-hidden','true');
field.innerHTML=[0,1,2].map((i)=>'<div class="frame-roamer frame-roamer-'+i+'"><div class="frame-roamer-body"><span class="frame-roamer-horn left"></span><span class="frame-roamer-horn right"></span><span class="frame-roamer-head"><i></i><b></b></span><span class="frame-roamer-cape"></span><span class="frame-roamer-arm left"></span><span class="frame-roamer-arm right"></span><span class="frame-roamer-leg left"></span><span class="frame-roamer-leg right"></span></div><span class="frame-roamer-shadow"></span></div>').join('');
document.body.append(field);
})();

/* FRAME 81 — shadow companions respond to real interface activity */
(()=>{
'use strict';
const field=document.getElementById('frame-roaming-minions');if(!field)return;
const knights=[...field.querySelectorAll('.frame-roamer')];
field.classList.add('frame-reactive-army');
knights.forEach((el,i)=>{el.classList.add('frame-soldier-'+(i===1?'scout':'guard'));el.dataset.action='idle';});
const targets=['#frame-home','.frame-trending-stage','#saved','#results','.bottom','#frame-companion-toggle'];
let last=0,active='home',dismissed=false;
const findTarget=()=>{for(const sel of targets){const el=document.querySelector(sel);if(el&&el.getClientRects().length){const r=el.getBoundingClientRect();if(r.bottom>80&&r.top<innerHeight-90&&r.width>30)return r;}}return null;};
function react(kind){
if(dismissed||document.body.dataset.frameUniverse!=='shadow')return;
const now=Date.now();if(kind==='scroll'&&now-last<700)return;last=now;
const r=findTarget();const w=Math.max(320,innerWidth),h=Math.max(450,innerHeight);
knights.forEach((el,i)=>{
 const width=i===1?62:90;
 const nearRight=i===1;
 const x=r?Math.min(w-width-5,Math.max(4,nearRight?r.right-width*.7:r.left-width*.35)):nearRight?w-width-10:8;
 const y=r?Math.min(h-145,Math.max(90,r.bottom-(i===1?30:10))):h-185;
 el.style.setProperty('--soldier-x',Math.round(x)+'px');
 el.style.setProperty('--soldier-y',Math.round(y)+'px');
 el.dataset.action=kind;
});
}
let scrollTimeout;
addEventListener('scroll',()=>{react('scroll');clearTimeout(scrollTimeout);scrollTimeout=setTimeout(()=>react('guard'),600)},{passive:true});
document.addEventListener('click',e=>{
const t=e.target.closest('button,.frame-home-tile,.frame-trending-mini,.card,[data-nav]');if(!t)return;
const rect=t.getBoundingClientRect();const el=knights[0];
if(rect.width&&el){el.style.setProperty('--soldier-x',Math.round(Math.max(0,Math.min(innerWidth-95,rect.left-45)))+'px');el.style.setProperty('--soldier-y',Math.round(Math.max(90,Math.min(innerHeight-155,rect.bottom-5)))+'px');}
react(t.matches('[data-nav]')?'salute':'inspect');
},{passive:true});
const details=document.getElementById('details');
if(details){new MutationObserver(()=>{const open=!details.classList.contains('hidden');field.classList.toggle('frame-army-retreat',open);if(!open)react('guard')}).observe(details,{attributes:true,attributeFilter:['class']});}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)react('guard')});
const observer=new MutationObserver(()=>{if(document.body.dataset.frameUniverse==='shadow')react('guard')});
observer.observe(document.body,{attributes:true,attributeFilter:['data-frame-universe']});
setTimeout(()=>react('guard'),300);
})();

/* FRAME 82 — independent character actors with visible screen interactions */
(()=>{
'use strict';
const stage=document.createElement('div');stage.id='frame-shadow-actors';stage.setAttribute('aria-hidden','true');
stage.innerHTML='<div class="frame-actor frame-actor-igris" data-state="guard"><div class="frame-actor-art"></div><div class="frame-actor-aura"></div><div class="frame-actor-caption">IGRIS · GUARDING</div></div><div class="frame-actor frame-actor-beru" data-state="perch"><div class="frame-actor-art"></div><div class="frame-actor-aura"></div><div class="frame-actor-caption">BERU · WATCHING</div></div>';
document.body.append(stage);
const igris=stage.querySelector('.frame-actor-igris'),beru=stage.querySelector('.frame-actor-beru');
let reset=null;
function move(actor,x,y,state,label){
actor.style.left=Math.round(Math.max(5,Math.min(innerWidth-75,x)))+'px';
actor.style.top=Math.round(Math.max(80,Math.min(innerHeight-180,y)))+'px';
actor.dataset.state=state;
actor.querySelector('.frame-actor-caption').textContent=label;
}
function guard(){
move(igris,8,innerHeight-260,'guard','IGRIS · GUARDING');
move(beru,innerWidth-92,Math.max(95,innerHeight*.25),'perch','BERU · WATCHING');
}
function interact(target){
if(document.body.dataset.frameUniverse!=='shadow')return;
const r=target.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;
const isNav=!!target.closest('.bottom'),isList=!!target.closest('#library,#saved');
move(igris,r.left-35,Math.min(innerHeight-245,r.bottom-125),isList?'kneel':'inspect',isList?'IGRIS · KNEELING':'IGRIS · INSPECTING');
move(beru,r.right-40,Math.max(80,r.top-120),'climb','BERU · CLIMBING');
clearTimeout(reset);reset=setTimeout(guard,3300);
}
document.addEventListener('click',e=>{const t=e.target.closest('.frame-home-tile,.frame-trending-mini,.card,#saved article,.bottom button,#frame-companion-toggle,.frame-feature,button');if(t)requestAnimationFrame(()=>interact(t))},{passive:true});
let lastScroll=0;
addEventListener('scroll',()=>{if(Date.now()-lastScroll<1400)return;lastScroll=Date.now();const card=[...document.querySelectorAll('.frame-home-tile,.frame-trending-mini,.card')].find(el=>{const r=el.getBoundingClientRect();return r.top>90&&r.bottom<innerHeight-110});if(card)interact(card)},{passive:true});
const details=document.getElementById('details');
if(details)new MutationObserver(()=>stage.classList.toggle('frame-actors-hidden',!details.classList.contains('hidden'))).observe(details,{attributes:true,attributeFilter:['class']});
addEventListener('resize',guard,{passive:true});guard();
})();

/* FRAME 90 — dock BELU in header, never on top of anime cards */
(()=>{
 const dock=()=>{const buddy=document.getElementById('frame-companion'),top=document.querySelector('.top');if(!buddy||!top)return false;if(buddy.parentElement!==top)top.appendChild(buddy);buddy.classList.add('frame-belu-docked');return true;};
 if(!dock()){let tries=0;const t=setInterval(()=>{if(dock()||++tries>20)clearInterval(t)},250)}
})();
