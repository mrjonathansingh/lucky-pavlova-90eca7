/* FRAME 129 — static anime-specific detail atmosphere. */
function frame129SetDetailArt(value){
 const root=document.getElementById('details');
 if(!root)return;
 const url=typeof value==='string'&&/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s"'\\]*)?$/i.test(value)?value:'';
 if(url){
  const css='url('+JSON.stringify(url)+')';
  if(root.style.getPropertyValue('--frame129-art')!==css)root.style.setProperty('--frame129-art',css);
  root.classList.add('frame129-has-art');
 }else{
  root.style.removeProperty('--frame129-art');
  root.classList.remove('frame129-has-art');
 }
}

(()=>{'use strict';
const KEY='frame_fresh_library_v1';const $=id=>document.getElementById(id);const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let library=[],view='discover',query='',timer=null,controller=null,token=0,catalog=[];
try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(a))library=a}catch{}
function save(){let saved=false;try{localStorage.setItem(KEY,JSON.stringify(library));saved=true}catch{showToast('Storage unavailable')} $('count').textContent=library.length;if(saved)window.dispatchEvent(new CustomEvent('frame:library-updated',{detail:{count:library.length}}));return saved}
function finiteWatch(value){
 const n=Number(value);
 return Number.isFinite(n)&&n>=0?Math.min(999999,Math.floor(n)):0;
}
function validEpisodes(value){
 const n=Number(value);
 return value!=null&&Number.isFinite(n)&&n>0&&n<100000?Math.floor(n):null;
}
function showToast(s){const el=$('toast');el.textContent=s;el.classList.remove('hidden');clearTimeout(showToast.t);showToast.t=setTimeout(()=>el.classList.add('hidden'),2000)}
function img(a,full=false){
 const webp=a.images?.webp,jpg=a.images?.jpg;
 const best=webp?.large_image_url||jpg?.large_image_url||a.coverImage?.extraLarge||a.coverImage?.large||a.poster||webp?.image_url||jpg?.image_url||'';
 return full?best:(webp?.image_url||jpg?.image_url||webp?.small_image_url||jpg?.small_image_url||a.poster||best);
}
const frameRoot=t=>String(t||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
 .replace(/\s*\([^)]*\d{4}[^)]*\)/g,'')
 .replace(/\s*[:\-–]?\s*(?:(?:the\s+)?(?:second|third|fourth|fifth|sixth|\d+(?:st|nd|rd|th))\s+season|season\s*\d+|part\s*\d+|s\d+)\b.*$/i,'')
 .replace(/\s+(?:ii|iii|iv|v|vi|vii|\d)\s*$/i,'').replace(/[^a-z0-9]+/g,' ').trim();
function inLibrary(a){
 const id=String(a.mal_id??a.id);
 if(library.some(x=>String(x.id)===id))return true;
 const name=frameRoot(a.title_english||a.title);
 return name.length>4&&library.some(x=>frameRoot(x.seriesName||x.title)===name);
}
function smallerPoster(url){
 const x=String(url||'');
 return /^https:\/\/s\d+\.anilist\.co\//i.test(x)?x.replace('/cover/large/','/cover/medium/').replace('/cover/extraLarge/','/cover/medium/'):x;
}
/* FRAME 104 — use source-quality posters in Discover; no forced 225px previews. */
function card(a,saved=false,priority=false){
const id=String(a.mal_id??a.id),present=inLibrary(a);
const title=a.title_english||a.title||'Untitled';
const poster=img(a,true),backup=img(a,false);
const fallbackAttribute=backup&&backup!==poster?' data-poster-fallback="'+esc(backup)+'"':'';
const imagePriority=priority?' loading="eager" fetchpriority="high"':' loading="lazy"'; 
const episodes=validEpisodes(a.episodes??a.total);
return '<article class="anime" data-id="'+esc(id)+'"><div class="cover" data-action="details">'+(poster?'<img'+imagePriority+' decoding="async" referrerpolicy="no-referrer" src="'+esc(poster)+'"'+fallbackAttribute+' alt="'+esc(title)+'" onerror="if(this.dataset.posterFallback){const fallback=this.dataset.posterFallback;delete this.dataset.posterFallback;this.src=fallback}else{this.style.display=\'none\'}">':'')+'<button class="add '+(present?'saved':'')+'" data-action="'+(saved?'remove':'add')+'" aria-label="'+(saved?'Remove':'Add')+' '+esc(title)+'">'+(saved?'×':present?'✓':'+')+'</button></div><h3 data-action="details">'+esc(title)+'</h3>'+(present&&!saved?'<span class="frame101-saved-tag">✓ Saved to My List</span>':'')+'<p>'+esc(a.type||'Anime')+' · '+(episodes==null?'Episode count pending':esc(episodes)+' episodes')+'</p>'+(saved?'<select class="status" data-action="status" aria-label="Watch status"><option'+(a.status==='Plan to Watch'?' selected':'')+'>Plan to Watch</option><option'+(a.status==='Watching'?' selected':'')+'>Watching</option><option'+(a.status==='Completed'?' selected':'')+'>Completed</option><option'+(a.status==='On Hold'?' selected':'')+'>On Hold</option></select><div class="progress"><button data-action="minus" aria-label="Previous episode">−</button><span>'+Number(a.watched||0)+' / '+esc(episodes??'—')+'</span><button data-action="plus" aria-label="Next episode">+</button></div><input class="episode-input" type="number" min="0" max="99999" inputmode="numeric" value="'+Number(a.watched||0)+'" data-action="jump" aria-label="Set watched episode number">':'')+'</article>'}
function renderLibrary(){const f=$('filter').value,items=library.filter(a=>f==='All'||a.status===f);$('saved').innerHTML=items.map(a=>card(a,true)).join('');$('empty').classList.toggle('hidden',!!items.length);save()}
/* FRAME 115.2 — retain already drawn poster DOM while navigating. */
const frame115CatalogViews=new Map();
let frame115ActiveCatalogKey=null;
let frame115LastLibrarySignature='';
function frame115LibrarySignature(){
 try{return [localStorage.getItem('frame_fresh_library_v1')||'',
  localStorage.getItem('frame_library_metadata_v1')||'',
  localStorage.getItem('frame_library_display_v1')||'',
  $('filter').value].join('::')}
 catch{return String(Date.now())}
}
function frame115ShowCatalogView(key){
 const grid=$('results'),more=$('more'),noticeNode=$('notice');
 if(frame115ActiveCatalogKey===key&&grid.children.length>0){
  $('notice').classList.add('hidden');
  return true;
 }
 if(frame115ActiveCatalogKey&&grid.children.length){
  const existing=document.createDocumentFragment();
  while(grid.firstChild)existing.appendChild(grid.firstChild);
  frame115CatalogViews.set(frame115ActiveCatalogKey,{
   nodes:existing,items:catalog.slice(),page,modeForMore,
   moreHidden:more.classList.contains('hidden'),
   title:$('title').textContent,subtitle:$('subtitle').textContent
  });
  if(frame115CatalogViews.size>8)frame115CatalogViews.delete(frame115CatalogViews.keys().next().value);
 }
 frame115ActiveCatalogKey=key;
 const hit=frame115CatalogViews.get(key);
 if(!hit||!hit.nodes?.childNodes.length)return false;
 grid.replaceChildren(hit.nodes);
 catalog=hit.items.slice();
 page=hit.page;
 modeForMore=hit.modeForMore;
 $('title').textContent=hit.title;
 $('subtitle').textContent=hit.subtitle;
 more.classList.toggle('hidden',hit.moreHidden);
 noticeNode.classList.add('hidden');
 frame115CatalogViews.delete(key);
 return true;
}
function setView(v){view=v==='library'?'library':v==='popular'?'popular':v==='crunchyroll'?'crunchyroll':'discover';$('discover').classList.toggle('hidden',view==='library');$('library').classList.toggle('hidden',view!=='library');document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',b.dataset.view===view));document.querySelectorAll('[data-nav]').forEach(b=>b.classList.toggle('on',b.dataset.nav===(view==='library'?'library':'discover')));if(view==='library'){clearTimeout(timer);token++;if(controller)controller.abort();if(!$('saved').children.length||frame115LastLibrarySignature!==frame115LibrarySignature())renderLibrary();return}if(!query)load(view);else search(query)}
function notice(msg,retry=false){$('notice').classList.remove('hidden');$('notice').innerHTML=esc(msg)+(retry?'<div><button id="retry" type="button">Try again</button></div>':'');$('retry')?.addEventListener('click',()=>query?search(query):load(view))}
const episodeCountCache=new Map();
async function fillMissingCounts(items){
const missing=[]; // Defer count enrichment: avoid competing with episode requests.
let next=0;
async function worker(){
while(next<missing.length){
const a=missing[next++],id=String(a.mal_id??a.id);
try{
let count=episodeCountCache.get(id);
if(count===undefined){
if(id.startsWith('ani-')){
const result=await aniQuery('query($id:Int){Media(id:$id,type:ANIME){episodes idMal}}',{id:Number(id.slice(4))});
count=result?.Media?.episodes??null;
}else{
const r=await fetch('https://api.jikan.moe/v4/anime/'+encodeURIComponent(id)+'/full',{cache:'no-store'});
if(!r.ok)continue;
const data=await r.json();count=data?.data?.episodes??null;
}
episodeCountCache.set(id,count);
}
if(count!=null&&Number(count)>0){
a.episodes=Number(count);
const cardNode=[...document.querySelectorAll('#results .anime[data-id]')].find(node=>node.dataset.id===id);
if(cardNode){const p=cardNode.querySelector('p');if(p)p.textContent=(a.type||'Anime')+' · '+count+' episodes'}
}
}catch{}
}
}
await Promise.all([worker(),worker()]);
}
function show(items){catalog=items;$('results').innerHTML=items.map((a,i)=>card(a,false,i<2)).join('');$('notice').classList.toggle('hidden',!!items.length);if(!items.length)notice('No anime found. Try a different title.');else fillMissingCounts(items)}
async function request(url){if(controller)controller.abort();controller=new AbortController();const c=controller,t=setTimeout(()=>c.abort(),5000);try{const r=await fetch(url,{signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('Catalog busy');const data=await r.json();return Array.isArray(data.data)?data.data:[]}finally{clearTimeout(t)}}
async function fallback(mode,q){const vars=q?{search:q,perPage:24}:{sort:mode==='popular'?'POPULARITY_DESC':'TRENDING_DESC',perPage:24};const fields='id title{romaji english} coverImage{extraLarge large} episodes format';const queryText=q?'query($search:String,$perPage:Int){Page(page:1,perPage:$perPage){media(type:ANIME,search:$search){'+fields+'}}}':'query($sort:[MediaSort],$perPage:Int){Page(page:1,perPage:$perPage){media(type:ANIME,sort:$sort){'+fields+'}}}';const abort=new AbortController(),t=setTimeout(()=>abort.abort(),6500);try{const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:queryText,variables:vars}),signal:abort.signal});if(!r.ok)throw Error('Anime services unavailable');const j=await r.json();return(j.data?.Page?.media||[]).map(a=>({mal_id:'ani-'+a.id,title:a.title.english||a.title.romaji,images:{webp:{large_image_url:a.coverImage.extraLarge||a.coverImage.large}},episodes:a.episodes,type:a.format}))}finally{clearTimeout(t)}}
async function getAnime(url,mode,q){try{return await request(url)}catch(e){return await fallback(mode,q)}}
const frame111CatalogCache=new Map();
async function load(mode){const id=++token;$('title').textContent=mode==='popular'?'Popular anime':mode==='crunchyroll'?'Crunchyroll picks':'Trending anime';$('subtitle').textContent=mode==='popular'?'All-time favorites':mode==='crunchyroll'?'Popular titles · check local availability':'Currently airing';const cached=frame111CatalogCache.get(mode);if(cached&&Date.now()-cached.time<300000){if(controller)controller.abort();show(cached.items);return}notice('Loading anime posters…');try{const url=mode==='popular'?'https://api.jikan.moe/v4/top/anime?limit=24&sfw=true':'https://api.jikan.moe/v4/top/anime?filter=airing&limit=24&sfw=true';const data=await getAnime(url,mode,null);if(id!==token)return;frame111CatalogCache.set(mode,{time:Date.now(),items:data});show(data)}catch(e){if(id!==token||e.name==='AbortError')return;notice(e.message||'Unable to load anime.',true)}}
async function search(q){const id=++token;view='discover';$('discover').classList.remove('hidden');$('library').classList.add('hidden');$('title').textContent='Search results';$('subtitle').textContent='Anime catalog';$('results').innerHTML='';notice('Searching…');try{const data=await getAnime('https://api.jikan.moe/v4/anime?'+new URLSearchParams({q,limit:24,sfw:true}),'discover',q);if(id!==token)return;show(data)}catch(e){if(id!==token||e.name==='AbortError')return;notice(e.message||'Search unavailable.',true)}}
$('query').addEventListener('input',e=>{query=e.target.value.trim();$('clear').classList.toggle('hidden',!query);clearTimeout(timer);if(controller)controller.abort();token++;if(!query){if(document.body.classList.contains('frame-search-mode')){load('discover');return}setView('discover');return}if(query.length<2){notice('Type at least two letters to search.');$('results').innerHTML='';return}timer=setTimeout(()=>search(query),400)});
$('clear').addEventListener('click',()=>{$('query').value='';$('query').dispatchEvent(new Event('input'));$('query').focus()});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b){query='';$('query').value='';$('clear').classList.add('hidden');setView(b.dataset.view)}});
document.querySelector('.bottom').addEventListener('click',e=>{const b=e.target.closest('[data-nav]');if(!b)return;if(b.dataset.nav==='search'){setView('discover');$('query').focus();window.scrollTo({top:0,behavior:'auto'})}else{query='';$('query').value='';$('clear').classList.add('hidden');setView(b.dataset.nav);window.scrollTo({top:0,behavior:'auto'})}});
$('results').addEventListener('click',e=>{const b=e.target.closest('[data-action="add"]');if(!b)return;const a=catalog.find(x=>String(x.mal_id)===b.closest('[data-id]').dataset.id);if(!a)return;if(library.some(x=>String(x.id)===String(a.mal_id))){showToast('Already in your list');return}library.unshift({id:String(a.mal_id),title:a.title_english||a.title,poster:img(a),total:a.episodes??null,watched:0,status:'Plan to Watch',type:a.type||'Anime'});save();b.classList.add('saved');b.textContent='✓';showToast('Added to your list')});
$('saved').addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const id=b.closest('[data-id]')?.dataset.id,a=library.find(x=>x.id===id);if(!a)return;const act=b.dataset.action;if(act==='remove'){library=library.filter(x=>x.id!==id);showToast('Removed from list')}if(act==='plus'){if(a.total==null||a.watched<a.total)a.watched++;if(a.total!=null&&a.watched>=a.total)a.status='Completed';else if(a.status==='Plan to Watch')a.status='Watching'}if(act==='minus'){a.watched=Math.max(0,a.watched-1);if(a.status==='Completed')a.status='Watching'}renderLibrary()});
$('saved').addEventListener('change',e=>{if(e.target.dataset.action!=='status')return;const a=library.find(x=>x.id===e.target.closest('[data-id]').dataset.id);if(a){a.status=e.target.value;renderLibrary()}});

let page=1,modeForMore='discover',loadingMore=false;
const cached=new Map();
const oldShow=show;
show=function(items){oldShow(items);$('more').classList.toggle('hidden',!items.length)};
const oldFallback=fallback;
fallback=async function(mode,q,p=1){
const vars=q?{search:q,perPage:30,page:p}:{sort:mode==='popular'?'POPULARITY_DESC':mode==='crunchyroll'?'POPULARITY_DESC':'TRENDING_DESC',perPage:30,page:p};
const fields='id idMal title{romaji english} description(asHtml:false) coverImage{extraLarge large medium} episodes format genres averageScore seasonYear status relations{edges{relationType node{id type}}} streamingEpisodes{site url}';
const queryText=q?'query($search:String,$perPage:Int,$page:Int){Page(page:$page,perPage:$perPage){media(type:ANIME,search:$search,isAdult:false){'+fields+'}}}':'query($sort:[MediaSort],$perPage:Int,$page:Int){Page(page:$page,perPage:$perPage){media(type:ANIME,sort:$sort,isAdult:false){'+fields+'}}}';
const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);
try{const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({query:queryText,variables:vars}),signal:c.signal});if(!r.ok)throw Error('AniList unavailable');const j=await r.json();if(j.errors)throw Error('AniList error');return(j.data?.Page?.media||[]).map(a=>({mal_id:'ani-'+a.id,title:a.title.english||a.title.romaji,images:{webp:{image_url:a.coverImage.medium||a.coverImage.large,large_image_url:a.coverImage.extraLarge||a.coverImage.large}},episodes:a.episodes,type:a.format,synopsis:a.description,genres:a.genres,score:a.averageScore,seasonYear:a.seasonYear,releaseStatus:a.status,relations:a.relations?.edges||[],streamingEpisodes:a.streamingEpisodes}))}finally{clearTimeout(t)}
};
/* FRAME 119: keep a small first-page catalog cache between APK launches.
   Device storage remains local. Cache NEVER touches saved anime/progress. */
const FRAME119_CATALOG_TTL=2*60*60*1000;
const FRAME119_CATALOG_PREFIX='frame119_catalog_';
const frame119Cacheable=(mode,q,p)=>!q&&p===1&&['discover','popular','crunchyroll'].includes(mode);
function frame119ReadCatalog(mode){
 try{
  const stored=JSON.parse(localStorage.getItem(FRAME119_CATALOG_PREFIX+mode)||'null');
  if(stored&&Array.isArray(stored.items)&&stored.items.length&&
     typeof stored.time==='number'&&Date.now()-stored.time<FRAME119_CATALOG_TTL)return stored.items;
 }catch{}
 return null;
}
function frame119WriteCatalog(mode,items){
 try{
  // Keep only the required poster/card metadata and limit storage pressure.
  const compact=items.slice(0,28).map(a=>({
    mal_id:a.mal_id,title:a.title,title_english:a.title_english,
    images:a.images,episodes:a.episodes,type:a.type,synopsis:a.synopsis,
    genres:a.genres,score:a.score,seasonYear:a.seasonYear,
    releaseStatus:a.releaseStatus,relations:a.relations,
    streamingEpisodes:a.streamingEpisodes
  }));
  localStorage.setItem(FRAME119_CATALOG_PREFIX+mode,
    JSON.stringify({time:Date.now(),items:compact}));
 }catch{/* No quota errors should disrupt library saving. */}
}
const frame119Requests=new Map();
getAnime=async function(url,mode,q,p=1){
 const key=mode+'|'+(q||'')+'|'+p;
 if(cached.has(key))return cached.get(key);
 if(frame119Cacheable(mode,q,p)){
  const stored=frame119ReadCatalog(mode);
  if(stored){cached.set(key,stored);return stored;}
 }
 if(frame119Requests.has(key))return frame119Requests.get(key);
 const promise=(async()=>{
  let items;
  try{items=await fallback(mode,q,p)}
  catch(e){if(p===1){items=await request(url)}else throw e}
  cached.set(key,items);
  if(frame119Cacheable(mode,q,p)&&items.length)frame119WriteCatalog(mode,items);
  return items;
 })();
 frame119Requests.set(key,promise);
 try{return await promise}finally{frame119Requests.delete(key);}
};

/* FRAME 121: warm actual hidden page DOM, not just catalog data.
   Preserve library tracking and status; only image resources and public catalog
   caches are read/written. In the native app this runs under the launch overlay. */
let frame121WarmPromise=null;
const frame121Handles=[];
window.frame121Ready={home:false,discover:false,library:false,schedule:false};
function frame121Limit(task,ms){
 return Promise.race([Promise.resolve(task).catch(()=>false),
   new Promise(resolve=>setTimeout(()=>resolve(false),ms))]);
}
function frame121ImageLoaded(el){
 return new Promise(resolve=>{
  if(el.complete){resolve(el.naturalWidth>0);return;}
  const done=()=>resolve(el.naturalWidth>0);
  el.addEventListener('load',done,{once:true});
  el.addEventListener('error',done,{once:true});
 });
}
function frame121MakeEager(nodes,count){
 const imgs=Array.from(nodes).slice(0,count);
 for(const [index,img] of imgs.entries()){
  img.loading='eager';
  img.decoding='async';
  if(index<5)img.fetchPriority='high';
 }
 return imgs;
}
function frame121PrimeLibraryPosters(){
 const links=[...new Set(library.map(a=>a.poster).filter(
   url=>typeof url==='string'&&/^https:\/\//.test(url)))].slice(0,32);
 return Promise.allSettled(links.map(src=>new Promise(resolve=>{
  const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);
  img.src=src;frame121Handles.push(img);
  if(img.complete)resolve(img.naturalWidth>0);
 })));
}
async function frame121WaitForGrid(){
 const grid=$('results');
 if(grid.querySelector('.anime,.series-card'))return true;
 // The application's initial Discover request is also running. Wait for that
 // render instead of fetching duplicate data or disrupting active navigation.
 return new Promise(resolve=>{
  let settled=false;
  const done=found=>{if(settled)return;settled=true;observer.disconnect();resolve(found)};
  const observer=new MutationObserver(()=>{
   if(grid.querySelector('.anime,.series-card'))done(true);
  });
  observer.observe(grid,{childList:true,subtree:true});
  setTimeout(()=>done(!!grid.querySelector('.anime,.series-card')),9500);
 });
}
window.frameWarmStartup=function(){
 if(frame121WarmPromise)return frame121WarmPromise;
 frame121WarmPromise=(async()=>{
  const state=window.frame121Ready;
  // Home is already assembled synchronously. Start visible and saved posters now.
  const homeImgs=frame121MakeEager(
    document.querySelectorAll('#frame-home .frame-feature img,#frame-home .frame-home-row img'),14);
  const savedImgs=frame121MakeEager(
    document.querySelectorAll('#saved .series-card img'),26);
  const libraryPrime=frame121PrimeLibraryPosters();
  const homeReady=frame121Limit(Promise.allSettled(homeImgs.slice(0,10).map(frame121ImageLoaded)),8000)
   .then(()=>{state.home=true});
  const libraryReady=frame121Limit(Promise.allSettled(savedImgs.slice(0,16).map(frame121ImageLoaded)),9000)
   .then(()=>{state.library=true});
  // The schedule controller builds its hidden rows and retains a snapshot.
  const scheduleReady=(async()=>{
    if(typeof window.frameWarmSchedule!=='function'){state.schedule=true;return;}
    const firstPage=new Promise(resolve=>{
      if(window.frameScheduleFirstPageReady?.()){resolve(true);return;}
      const listener=()=>{window.removeEventListener('frame:schedule-first-page',listener);resolve(true)};
      window.addEventListener('frame:schedule-first-page',listener,{once:true});
      setTimeout(()=>{window.removeEventListener('frame:schedule-first-page',listener);resolve(false)},9900);
    });
    const warm=window.frameWarmSchedule();
    await frame121Limit(Promise.race([firstPage,warm]),10500);
    state.schedule=true;
  })();
  // The actual Discover grid must be rendered and its first posters decoded.
  const discoverReady=(async()=>{
   await frame121Limit(window.frameInitialDiscoverPromise||Promise.resolve(),8500);
   await frame121WaitForGrid();
   const images=frame121MakeEager(
     document.querySelectorAll('#results .anime img,#results .series-card img'),14);
   await frame121Limit(Promise.allSettled(images.slice(0,12).map(frame121ImageLoaded)),8800);
   state.discover=images.length>0||!!$('results').querySelector('.anime,.series-card');
  })();
  await Promise.allSettled([homeReady,libraryReady,scheduleReady,discoverReady,
    frame121Limit(libraryPrime,8500)]);
  // Other catalog tabs are independent caches, warmed without replacing Discover.
  const base='https://api.jikan.moe/v4/top/anime?limit=25&sfw=true';
  for(const mode of ['popular','crunchyroll']){
   try{await getAnime(base,mode,null,1)}catch{}
  }
 })().catch(()=>{window.frame121Ready.error=true});
 return frame121WarmPromise;
};
window.frameStartupReady=function(){
 const home=document.querySelector('#frame-home .frame-landing-heading');
 if(!home)return false;
 const ready=window.frame121Ready;
 return !!(ready.home&&ready.library&&ready.discover&&ready.schedule);
};

const oldLoad=load;
load=async function(mode){const id=++token;clearTimeout(timer);if(frame115ShowCatalogView('browse:'+mode))return;page=1;modeForMore=mode;$('title').textContent=mode==='popular'?'Popular anime':mode==='crunchyroll'?'Crunchyroll picks':'Trending anime';$('subtitle').textContent=mode==='crunchyroll'?'Discover favorites · streaming varies by region':mode==='popular'?'All-time favorites':'Currently trending';$('results').innerHTML='';$('more').classList.add('hidden');notice('Loading anime posters…');try{const url='https://api.jikan.moe/v4/top/anime?limit=25&sfw=true';const data=await getAnime(url,mode,null,1);if(id!==token)return;show(data)}catch(e){if(id!==token)return;notice('Anime catalog unavailable. Try again.',true)}};
const oldSearch=search;
search=async function(q){const id=++token;if(frame115ShowCatalogView('search:'+q.toLowerCase()))return;page=1;modeForMore='search';view='discover';$('discover').classList.remove('hidden');$('library').classList.add('hidden');$('title').textContent='Search results';$('subtitle').textContent='Anime catalog';$('results').innerHTML='';$('more').classList.add('hidden');notice('Searching…');try{const data=await getAnime('https://api.jikan.moe/v4/anime?'+new URLSearchParams({q,limit:25,sfw:true}),'search',q,1);if(id!==token)return;show(data)}catch(e){if(id!==token)return;notice('Search unavailable. Try again.',true)}};
$('more').addEventListener('click',async()=>{if(loadingMore)return;loadingMore=true;$('more').disabled=true;$('more').textContent='Loading…';const next=page+1;try{const q=modeForMore==='search'?query:null;const items=await getAnime('https://api.jikan.moe/v4/top/anime?limit=25&sfw=true&page='+next,modeForMore,q,next);page=next;delete $('more').dataset.pageError;catalog.push(...items);$('results').insertAdjacentHTML('beforeend',items.map(a=>card(a)).join(''));$('more').classList.toggle('hidden',items.length===0)}catch{showToast('Could not load more anime');$('more').dataset.pageError='1'}finally{loadingMore=false;$('more').disabled=false;$('more').textContent='Load more anime'}});
$('close-details').addEventListener('click',()=>{$('details').classList.add('hidden');frame129SetDetailArt('');$('details').classList.remove('frame131-landscape');frame131ArtGeneration++;document.body.style.overflow=''});
async function openDetails(id){
const a=catalog.find(x=>String(x.mal_id)===id)||library.find(x=>String(x.id)===id);if(!a)return;
$('details').classList.remove('hidden');/* Modal scrolls independently; never lock the entire page. */
const title=a.title_english||a.title,poster=img(a,true);
frame131ShowBanner(a,poster);
$('detail-body').innerHTML='<div class="detail-head">'+(poster?'<img src="'+esc(poster)+'" alt="">':'')+'<div><h2>'+esc(title)+'</h2><p>'+esc(a.type||'Anime')+' · '+esc(a.episodes??a.total??'?')+' episodes</p><button class="detail-add" id="detail-save">Save to my list</button></div></div><h3>About this anime</h3><p id="synopsis">'+esc(a.synopsis||'Loading description…')+'</p><h3>Episode guide</h3><div id="episode-guide">Loading episode information…</div>';
$('detail-save').onclick=async()=>{
const btn=$('detail-save');btn.disabled=true;btn.textContent='Saving all seasons…';
try{
const aniId=id.startsWith('ani-')?Number(id.slice(4)):await malToAni(id);
const seasons=aniId?await collectSeasons(aniId):[];
const seriesName=seasons[0]?.title.english||seasons[0]?.title.romaji||title;
const seriesKey=base(seriesName).toLowerCase();
if(!seasons.length)throw Error('No seasons');
let added=0;
for(const m of seasons){
const sid=m.idMal?String(m.idMal):'ani-'+m.id;
if(library.some(x=>String(x.id)===sid||String(x.id)==='ani-'+m.id))continue;
library.push({id:sid,seriesKey,seriesName,title:m.title.english||m.title.romaji||title,poster:m.coverImage?.large||poster,genres:m.genres||[],total:m.episodes??null,watched:0,status:'Plan to Watch',type:m.format||'TV',synopsis:cleanTitle(m.description||'')});added++;
}
save();renderLibrary();showToast(added?added+' seasons added to My List':'All seasons already saved');btn.textContent='All seasons saved';
}catch{
if(!library.some(x=>String(x.id)===id)){library.push({id,title,poster,genres:a.genres||[],total:a.episodes??a.total??null,watched:0,status:'Plan to Watch',type:a.type||'Anime',synopsis:a.synopsis||''});save();renderLibrary();showToast('Saved this season. Other seasons unavailable right now')}
else showToast('Already saved');
btn.textContent='Saved to My List';
}finally{btn.disabled=false}
};
if(a.synopsis){$('synopsis').textContent=a.synopsis.replace(/<[^>]*>/g,'');}
const ani=id.startsWith('ani-');
try{if(ani){const numeric=Number(id.slice(4));const q='query($id:Int){Media(id:$id,type:ANIME){description(asHtml:false)episodes streamingEpisodes{title url site}}}';const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q,variables:{id:numeric}})});const j=await r.json();if($('details').classList.contains('hidden'))return;const m=j.data?.Media;if(m?.description)$('synopsis').textContent=m.description.replace(/<[^>]*>/g,'');$('episode-guide').innerHTML=m?.streamingEpisodes?.length?'<ul class="detail-episodes">'+m.streamingEpisodes.slice(0,25).map(ep=>'<li>'+esc(ep.title||'Episode')+' · <a target="_blank" rel="noopener noreferrer" href="'+esc(ep.url)+'">Watch source</a></li>').join('')+'</ul>':'Episode titles are not available for this anime.'}
else{const r=await fetch('https://api.jikan.moe/v4/anime/'+encodeURIComponent(id)+'/episodes');const j=await r.json();if($('details').classList.contains('hidden'))return;$('episode-guide').innerHTML=(j.data||[]).length?'<ul class="detail-episodes">'+j.data.slice(0,25).map(ep=>'<li>Episode '+esc(ep.mal_id)+' · '+esc(ep.title||'Untitled')+(ep.filler?' <small>Filler</small>':'')+'</li>').join('')+'</ul>':'Episode titles unavailable.';if(!a.synopsis){const d=await fetch('https://api.jikan.moe/v4/anime/'+encodeURIComponent(id));const j2=await d.json();$('synopsis').textContent=j2.data?.synopsis||'Description unavailable.'}}}catch{$('episode-guide').textContent='Episode guide unavailable right now.'}
}
$('results').addEventListener('click',e=>{if(e.target.closest('[data-action="add"]'))return;const el=e.target.closest('[data-action="details"]');if(el)openDetails(el.closest('[data-id]').dataset.id)});
$('saved').addEventListener('click',e=>{if(e.target.closest('button,select,input'))return;const el=e.target.closest('[data-action="details"]');if(el)openDetails(el.closest('[data-id]').dataset.id)});
$('saved').addEventListener('change',e=>{if(e.target.dataset.action!=='jump')return;const a=library.find(x=>String(x.id)===e.target.closest('[data-id]').dataset.id);if(!a)return;let n=Math.max(0,Math.min(99999,Math.floor(Number(e.target.value)||0)));if(a.total!=null)n=Math.min(n,a.total);a.watched=n;if(n>0&&a.status==='Plan to Watch')a.status='Watching';if(a.total!=null&&n>=a.total)a.status='Completed';renderLibrary()});


/* Franchise browser: show series first, then seasons, then episodes. */
const franchiseCache=new Map();
const cleanTitle=t=>String(t||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
const baseTitle=t=>cleanTitle(t).replace(/\s*[:\-]?\s*(?:season|series|part)\s*\d+.*$/i,'').replace(/\s+(?:II|III|IV|V|VI)$/i,'').replace(/\s*\(\d{4}\)\s*$/,'').trim().toLowerCase();
const originalShow=show;
/* FRAME 101 — connected sequels share one search tile, seasons live inside. */
show=function(items){
 const list=Array.isArray(items)?items:[];
 const parent=new Map();
 const anilistIds=new Set();
 const find=id=>{
  if(!parent.has(id))parent.set(id,id);
  const value=parent.get(id);
  if(value===id)return id;
  const root=find(value);parent.set(id,root);return root;
 };
 const join=(a,b)=>{const x=find(a),y=find(b);if(x!==y)parent.set(y,x)};
 for(const item of list){
  const id=String(item.mal_id);
  if(id.startsWith('ani-'))anilistIds.add(id);
  parent.set(id,id);
 }
 const titleRoots=new Map();
 for(const item of list){
  const id=String(item.mal_id);
  const root=frameSeriesRoot(item.title_english||item.title);
  if(root.length>=4){
   if(titleRoots.has(root))join(id,titleRoots.get(root));
   else titleRoots.set(root,id);
  }
 }
 for(const item of list){
  const id=String(item.mal_id);
  for(const edge of item.relations||[]){
   if(!['PREQUEL','SEQUEL'].includes(edge.relationType)||edge.node?.type!=='ANIME')continue;
   const linked='ani-'+edge.node.id;
   if(anilistIds.has(id)&&anilistIds.has(linked))join(id,linked);
  }
 }
 const groups=new Map(),q=frameSeriesRoot(query);
 for(const item of list){
  const key=find(String(item.mal_id));
  let group=groups.get(key);
  if(!group){group={items:[],a:item,exact:false};groups.set(key,group)}
  group.items.push(item);
  const root=frameSeriesRoot(item.title_english||item.title);
  const exact=!!q&&(root===q||normSeriesTitle(item.title_english||item.title)===normSeriesTitle(query));
  if(exact&&!group.exact){group.a=item;group.exact=true}
 }
 const arr=[...groups.values()].sort((a,b)=>Number(b.exact)-Number(a.exact));
 catalog=list;
 $('results').innerHTML=arr.map((g,i)=>{
  const cardHtml=card(g.a,false,i<2);
  const description=String(g.a.synopsis||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  return cardHtml.replace('</article>',
   (description?'<p class="frame101-result-synopsis">'+esc(description.slice(0,180))+'</p>':'')+
   '<span class="frame101-series-hint">View series &amp; all seasons ↗</span></article>');
 }).join('');
 $('notice').classList.toggle('hidden',!!arr.length);
 if(!arr.length)notice('No anime found. Try a different title.');
 $('more').classList.toggle('hidden',!arr.length);
};
function normSeriesTitle(x){return String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}
// FRAME 148: late page responses must never mutate a different catalog view.
const oldMore=$('more');const freshMore=oldMore.cloneNode(true);oldMore.replaceWith(freshMore);
freshMore.addEventListener('click',async()=>{
 if(loadingMore)return;
 const id=token,key=frame115ActiveCatalogKey,mode=modeForMore,q=mode==='search'?query:null,next=page+1;
 const expected=mode==='search'?'search:'+String(q||'').toLowerCase():'browse:'+mode;
 if(key!==expected)return;
 const current=()=>id===token&&key===frame115ActiveCatalogKey&&mode===modeForMore&&(mode!=='search'||q===query);
 loadingMore=true;freshMore.disabled=true;freshMore.textContent='Loading…';
 try{
  const items=await getAnime('https://api.jikan.moe/v4/top/anime?limit=25&sfw=true&page='+next,mode,q,next);
  if(!current())return;
  page=next;
  const ids=new Set(catalog.map(a=>String(a.mal_id??a.id)));
  const unique=items.filter(a=>{const k=String(a.mal_id??a.id);if(ids.has(k))return false;ids.add(k);return true});
  if(unique.length){catalog.push(...unique);show(catalog)}
  if(!items.length)freshMore.classList.add('hidden');
 }catch{if(current())showToast('Unable to load more right now')}
 finally{loadingMore=false;freshMore.disabled=false;freshMore.textContent='Load more anime'}
});
async function aniQuery(query,variables){const c=new AbortController(),timer=setTimeout(()=>c.abort(),8000);try{const r=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables}),signal:c.signal});if(!r.ok)throw Error('Catalog unavailable');const j=await r.json();if(j.errors?.length)throw Error('Catalog error');return j.data}finally{clearTimeout(timer)}}
/* FRAME 131 — use actual catalog landscape artwork when available. */
const frame131BannerCache=new Map(),frame131BannerRequests=new Map();
let frame131ArtGeneration=0;
function frame131ShowBanner(entry,poster){
 const root=$('details');
 const generation=++frame131ArtGeneration;
 const id=String(entry?.mal_id??entry?.id??'');
 root.classList.remove('frame131-landscape');
 frame129SetDetailArt(poster);
 const apply=url=>{
  if(generation!==frame131ArtGeneration||root.classList.contains('hidden')||!url)return;
  frame129SetDetailArt(url);
  if(root.classList.contains('frame129-has-art'))root.classList.add('frame131-landscape');
 };
 if(entry?.bannerImage){apply(entry.bannerImage);return}
 if(frame131BannerCache.has(id)){apply(frame131BannerCache.get(id));return}
 const number=Number(id.replace(/^ani-/,''));
 if(!Number.isSafeInteger(number)||number<=0)return;
 if(!frame131BannerRequests.has(id)){
  const field=id.startsWith('ani-')?'id':'idMal';
  const request=aniQuery('query($id:Int){Media('+field+':$id,type:ANIME){bannerImage}}',{id:number})
   .then(data=>{const url=data?.Media?.bannerImage||'';frame131BannerCache.set(id,url);return url})
   .catch(()=>'').finally(()=>frame131BannerRequests.delete(id));
  frame131BannerRequests.set(id,request);
 }
 frame131BannerRequests.get(id).then(apply);
}

const seasonFields='genres id idMal title{english romaji} coverImage{large medium} description(asHtml:false) episodes format seasonYear status startDate{year month day} nextAiringEpisode{airingAt episode} relations{edges{relationType node{id type format}}} streamingEpisodes{title url site}';
async function aniSeason(id){if(franchiseCache.has(id))return franchiseCache.get(id);const data=await aniQuery('query($id:Int){Media(id:$id,type:ANIME){'+seasonFields+'}}',{id});const m=data?.Media;if(m)franchiseCache.set(id,m);return m}
async function malToAni(malId){const data=await aniQuery('query($idMal:Int){Media(idMal:$idMal,type:ANIME){id}}',{idMal:Number(malId)});return data?.Media?.id}
function seasonOrder(a,b){const ay=a.startDate?.year||a.seasonYear||9999,by=b.startDate?.year||b.seasonYear||9999;return ay-by||(a.startDate?.month||0)-(b.startDate?.month||0)||(a.id-b.id)}
async function collectSeasons(startId){
const visited=new Set(),seasons=[],queue=[startId];
while(queue.length&&visited.size<30){
const batch=queue.splice(0,5).filter(id=>!visited.has(id));batch.forEach(id=>visited.add(id));
const results=await Promise.allSettled(batch.map(id=>aniSeason(id)));
for(const result of results){if(result.status!=='fulfilled'||!result.value)continue;
const m=result.value;if(!['MOVIE','SPECIAL','MUSIC','OVA'].includes(m.format))seasons.push(m);
for(const edge of m.relations?.edges||[]){if(['PREQUEL','SEQUEL'].includes(edge.relationType)&&edge.node?.type==='ANIME'&&!visited.has(edge.node.id)&&!queue.includes(edge.node.id))queue.push(edge.node.id)}
}
}
if(!seasons.length)throw Error('Unable to load seasons');
return seasons.sort(seasonOrder);
}
let detailGeneration=0;
openDetails=async function(id){
const generation=++detailGeneration,a=catalog.find(x=>String(x.mal_id)===id)||library.find(x=>String(x.id)===id);if(!a)return;
$('details').classList.remove('hidden');/* Modal scrolls independently; never lock the entire page. */
const title=a.title_english||a.title,poster=img(a,true);
frame131ShowBanner(a,poster);
$('detail-body').innerHTML='<div class="detail-head">'+(poster?'<img src="'+esc(poster)+'" alt="">':'')+'<div><h2>'+esc(title)+'</h2><p>Series overview</p><button class="detail-add" id="detail-save">Save to my list</button></div></div><h3>About</h3><p id="synopsis">'+esc(cleanTitle(a.synopsis)||'Loading description…')+'</p><h3>Seasons</h3><div id="season-list" class="season-loading">Finding seasons…</div><h3 id="episode-heading">Episodes</h3><div id="episode-guide" class="section-note">Choose a season to see its episodes.</div>';
$('detail-save').onclick=async()=>{const button=$('detail-save');if(!button)return;button.disabled=true;button.textContent='Saving anime & seasons…';await saveEntireAnime(a);if(button.isConnected){button.disabled=false;button.textContent=inLibrary(a)?'✓ Saved to My List':'Save to My List'}};
try{
const fallbackSeason={id:id.startsWith('ani-')?Number(id.slice(4)):0,idMal:id.startsWith('ani-')?null:Number(id),title:{english:title,romaji:title},coverImage:{large:poster},description:a.synopsis||'',episodes:validEpisodes(a.episodes||a.total),format:a.type||'TV',status:a.releaseStatus||'',seasonYear:null,startDate:{year:null},streamingEpisodes:[]};
let aniId=null,seasons=[];
try{aniId=id.startsWith('ani-')?Number(id.slice(4)):await malToAni(id)}catch(e){console.warn('AniList season lookup unavailable',e)}
if(aniId){try{seasons=await collectSeasons(aniId)}catch(e){console.warn('AniList franchise lookup unavailable',e)}}
if(generation!==detailGeneration||$('details').classList.contains('hidden'))return;
if(!seasons.length)seasons=[fallbackSeason];
const usingFallback=seasons.length===1&&seasons[0]===fallbackSeason;
const root=seasons[0];$('detail-body').querySelector('.detail-head h2').textContent=root.title.english||root.title.romaji||title;
if(root.description)$('synopsis').textContent=cleanTitle(root.description);
$('season-list').className='season-list';$('season-list').innerHTML=seasons.map((m,i)=>'<button class="season-choice" data-season="'+m.id+'">'+(m.coverImage?.large?'<img loading="lazy" src="'+esc(m.coverImage.large)+'" alt="">':'')+'<span><strong>'+(seasons.length>1?'Season '+(i+1)+' · ':'')+esc(m.title.english||m.title.romaji)+'</strong><small>'+(m.status==='NOT_YET_RELEASED'?'COMING SOON · '+(m.startDate?.year?'Expected '+m.startDate.year:'Release date TBA'):(esc(m.seasonYear||m.startDate?.year||'Year unknown')+' · '+(validEpisodes(m.episodes)?esc(validEpisodes(m.episodes))+' episodes':'Episode count unavailable')))+'</small></span></button>').join('');
let seasonGuideRequest=0;
const selectSeason=async(m)=>{
if(m.status==='NOT_YET_RELEASED'){
 const heading=$('episode-heading'),guide=$('episode-guide');
 document.querySelectorAll('#season-list .season-choice').forEach(b=>b.classList.toggle('selected',Number(b.dataset.season)===m.id));
 if(heading)heading.textContent=(m.title.english||m.title.romaji||'Upcoming season')+' · Coming soon';
 if(guide)guide.innerHTML='<p class="frame101-upcoming-note"><strong>Coming soon</strong> · This season has not aired yet. '+(m.startDate?.year?'Expected '+m.startDate.year+'.':'Release date TBA.')+' Episode information is unavailable until confirmed.</p>';
 return;
}
if(usingFallback){$('season-list').insertAdjacentHTML('beforeend','<p class="section-note">AniList season lookup is temporarily unavailable. Showing this anime directly; TMDB can still provide episode details.</p>')}
const request=++seasonGuideRequest;
if(generation!==detailGeneration)return;
const alive=()=>generation===detailGeneration&&request===seasonGuideRequest&&!$('details').classList.contains('hidden');
document.querySelectorAll('#season-list .season-choice').forEach(b=>b.classList.toggle('selected',Number(b.dataset.season)===m.id));
$('episode-heading').textContent=(m.title.english||m.title.romaji)+' · Episodes';
if(m.description)$('synopsis').textContent=cleanTitle(m.description);
const count=validEpisodes(m.episodes)||0,pageSize=50,limit=Math.min(count,pageSize);
let episodePage=1,episodeTotal=count,episodePages=new Map();
const poster=m.coverImage?.large||m.coverImage?.extraLarge||'';
const cacheKey=m.idMal?String(m.idMal):'ani-'+m.id;
let episodes=[];
try{
const cached=JSON.parse(localStorage.getItem('frame_episode_titles_v1')||'{}')[cacheKey];
if(cached?.episodes?.length)episodes=cached.episodes.filter(ep=>ep.n<=50).map(ep=>({number:ep.n,title:ep.title||'',description:ep.description||'',filler:ep.filler,still:ep.still||''}));
}catch{}
if(!episodes.length&&m.streamingEpisodes?.length)episodes=m.streamingEpisodes.slice(0,50).map((ep,i)=>({number:i+1,title:ep.title||'',url:ep.url,description:''}));
if(!episodes.length)episodes=Array.from({length:limit},(_,i)=>({number:i+1,title:'',description:''}));
const guide=$('episode-guide');
function draw(note){
if(!alive())return;
guide.innerHTML='<p class="section-note">'+esc(note)+'</p><p id="frame-tmdb-status" class="section-note">'+esc(tmdbStatus)+'</p>'+tmdbOptions()+'<div class="frame-guide-episode-list">'+episodes.map(ep=>{
const n=Number(ep.number),image=ep.still||'',description=cleanTitle(ep.description||'');
return '<article class="frame-guide-episode"><div class="frame-guide-episode-image">'+(image?'<img src="'+esc(image)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'<span>'+n+'</span>')+'</div><div class="frame-guide-episode-content"><small>EPISODE '+n+(ep.filler?' · FILLER':'')+'</small><h4>'+esc(ep.title&&ep.title!=='Episode '+n?ep.title:'Episode '+n)+'</h4>'+(description?'<p class="frame-episode-summary">'+esc(description)+'</p>'+(description.length>190?'<button type="button" class="frame-summary-toggle" data-summary-toggle>Read more ↓</button>':''):'')+(ep.url?'<a href="'+esc(ep.url)+'" target="_blank" rel="noopener noreferrer">Episode source ↗</a>':'')+(m.idMal?'<button type="button" data-guide-detail="'+n+'">Show episode details ↗</button>':'<span class="frame-guide-no-details">Detailed summaries not supplied by this catalog</span>')+'<div class="frame-guide-detail" data-guide-slot="'+n+'"></div></div></article>';
}).join('')+'</div>'+((episodeTotal>pageSize||episodePage>1)?'<nav class="frame-episode-pages"><button type="button" data-episode-page="'+(episodePage-1)+'" '+(episodePage===1?'disabled':'')+'>← Previous 50</button><span>Episodes '+((episodePage-1)*pageSize+1)+'–'+Math.min(episodePage*pageSize,episodeTotal||episodePage*pageSize)+(episodeTotal?' of '+episodeTotal:'')+'</span><button type="button" data-episode-page="'+(episodePage+1)+'" '+(episodeTotal&&episodePage*pageSize>=episodeTotal?'disabled':'')+'>Next 50 →</button></nav>':'');
}
// Render after TMDB state and helper functions have been initialized.
// TMDB is optional: the credential is entered on this device, never committed to GitHub.
const FRAME_TMDB_WORKER='https://black-leaf-7ccb.mrjonathansingh.workers.dev';
const tmdbKey=()=>localStorage.getItem('frame_tmdb_key')||'';
const tmdbUrl=(route,params={})=>'https://api.themoviedb.org/3/'+route+'?'+new URLSearchParams({...params,api_key:tmdbKey(),language:'en-US'});
const tmdbGet=async(route,params={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),6500);try{const proxy=FRAME_TMDB_WORKER;const url=proxy?proxy.replace(/\/$/,'')+'/'+route+'?'+new URLSearchParams(params):tmdbUrl(route,params);const r=await fetch(url,{signal:c.signal});if(!r.ok)throw Error('TMDB '+r.status);return await r.json()}finally{clearTimeout(t)}};
const tmdbNorm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
let tmdbSeasons=[],tmdbSeriesId=0,tmdbStatus='TMDB not checked yet';
const tmdbMessage=message=>{tmdbStatus=message;if(alive()){let node=guide.querySelector('#frame-tmdb-status');if(node)node.textContent=message}};
const tmdbOptions=()=>tmdbSeasons.length?'<div class="frame-tmdb-choice"><label for="frame-tmdb-season">TMDB season</label><select id="frame-tmdb-season"><option value="">Choose a matching season…</option>'+tmdbSeasons.map(x=>'<option value="'+x.season_number+'">'+esc(x.name||'Season '+x.season_number)+' · '+x.episode_count+' episodes</option>').join('')+'</select></div>':'';
async function loadTmdbSeason(number){
if(!tmdbSeriesId||!alive())return;
tmdbMessage('TMDB: Loading season '+number+'…');
try{
const season=await tmdbGet('tv/'+tmdbSeriesId+'/season/'+number);
if(!alive())return;
const matched=(season.episodes||[]).filter(ep=>ep.episode_number>0&&ep.episode_number<=50);
if(!matched.length){tmdbMessage('TMDB: This season has no episode details.');return}
const byNumber=new Map(episodes.map(ep=>[Number(ep.number),ep]));
let filled=0;
for(const ep of matched){
const old=byNumber.get(ep.episode_number);if(!old)continue;
if(ep.overview){old.description=ep.overview;filled++}
if(ep.still_path)old.still='https://image.tmdb.org/t/p/w300'+ep.still_path;
if(ep.name&&(!old.title||old.title==='Episode '+ep.episode_number))old.title=ep.name;
if(ep.air_date)old.airDate=ep.air_date;
}
draw('TMDB episode information loaded where available.');
tmdbMessage('TMDB: '+filled+' episode summaries found in '+(season.name||'season '+number)+'.');
}catch(e){tmdbMessage('TMDB request failed: '+String(e.message||e))}
}
async function enrichTmdb(){
if(!(tmdbKey()||FRAME_TMDB_WORKER)||!alive())return;
tmdbMessage('TMDB: Searching for this anime…');
const title=m.title.english||m.title.romaji||'',original=m.title.romaji||title;
try{
let found=await tmdbGet('search/tv',{query:title,include_adult:'false'});
if(!alive())return;
const wanted=[title,original].map(tmdbNorm);
let candidates=(found.results||[]).filter(x=>[x.name,x.original_name].map(tmdbNorm).some(n=>wanted.includes(n)));
if(!candidates.length&&tmdbNorm(original)!==tmdbNorm(title)){
found=await tmdbGet('search/tv',{query:original,include_adult:'false'});
candidates=(found.results||[]).filter(x=>[x.name,x.original_name].map(tmdbNorm).some(n=>wanted.includes(n)));
}
if(!alive())return;
if(candidates.length!==1){tmdbMessage(candidates.length?'TMDB: Multiple possible series found; no automatic match.':'TMDB: No exact title match. Existing anime data is still available.');return}
tmdbSeriesId=candidates[0].id;
const tv=await tmdbGet('tv/'+tmdbSeriesId);
if(!alive())return;
tmdbSeasons=(tv.seasons||[]).filter(x=>x.season_number>0&&x.episode_count>0);
if(!tmdbSeasons.length){tmdbMessage('TMDB: No TV seasons available for this title.');return}
const exact=count?tmdbSeasons.filter(x=>x.episode_count===count):[];
draw('TMDB connected. Choose a season below if it does not match automatically.');
if(exact.length===1){await loadTmdbSeason(exact[0].season_number)}
else{tmdbMessage('TMDB: '+tmdbSeasons.length+' seasons found, but none matched uniquely. Select the correct TMDB season to avoid mixing up episodes.')}
}catch(e){tmdbMessage('TMDB request failed: '+String(e.message||e))}
}
draw(count?'Showing available episode information. Select an episode to request its full details.':'Official episode count unavailable. FRAME does not invent episode entries.');
if(tmdbKey()||FRAME_TMDB_WORKER)enrichTmdb();
if(m.idMal){
const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
try{
let response=await fetch('https://api.tenrai.org/v1/anime/'+m.idMal+'/episodes?page=1',{signal:controller.signal});
if(!response.ok)throw Error('Episode index unavailable');
let json=await response.json();
if(!alive())return;
if(Array.isArray(json.data)&&json.data.length){
const previous=new Map(episodes.map(ep=>[ep.number,ep]));
episodes=json.data.slice(0,50).map(x=>({number:Number(x.mal_id),title:x.title||previous.get(Number(x.mal_id))?.title||'',description:x.synopsis||'',still:x.images?.jpg?.image_url||x.images?.webp?.image_url||'',filler:x.filler,url:previous.get(Number(x.mal_id))?.url||''}));
episodePages.set(1,episodes);draw('Official episode titles loaded. Tap “Show episode details” for a full summary when available.');
}
}catch{}finally{clearTimeout(timeout)}
}
async function showEpisodePage(page){
if(page<1||(episodeTotal&&((page-1)*pageSize>=episodeTotal))||!alive())return;
episodePage=page;
if(episodePages.has(page)){episodes=episodePages.get(page);draw('Showing episodes '+((page-1)*pageSize+1)+' onward.');return}
const start=(page-1)*pageSize+1;
episodes=Array.from({length:Math.min(pageSize,Math.max(0,episodeTotal?episodeTotal-start+1:pageSize))},(_,i)=>({number:start+i,title:'',description:''}));
draw('Loading episode titles for this page…');
if(!m.idMal)return;
const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7500);
try{
const response=await fetch('https://api.jikan.moe/v4/anime/'+m.idMal+'/episodes?page='+page,{signal:controller.signal});
if(!response.ok)throw Error('Episode page unavailable');
const json=await response.json();
if(!alive()||episodePage!==page)return;
if(json.pagination?.items?.total)episodeTotal=Math.max(episodeTotal,Number(json.pagination.items.total));
if(Array.isArray(json.data)&&json.data.length){
const previous=new Map(episodes.map(ep=>[ep.number,ep]));
episodes=json.data.map((x,i)=>({number:Number(x.mal_id)||start+i,title:x.title||previous.get(Number(x.mal_id))?.title||'',description:x.synopsis||'',filler:x.filler,still:previous.get(Number(x.mal_id))?.still||''}));
episodePages.set(page,episodes);
draw('Episode '+start+' onward. Tap an episode for details.');
}else draw('No episode titles returned for this page.');
}catch{if(alive()&&episodePage===page)draw('Episode numbers available; titles could not be loaded right now.');}
finally{clearTimeout(timeout)}
}
guide.addEventListener('change',e=>{if(e.target.id==='frame-tmdb-season'&&e.target.value)loadTmdbSeason(Number(e.target.value))});
guide.onclick=async e=>{
const pageButton=e.target.closest('[data-episode-page]');
if(pageButton){showEpisodePage(Number(pageButton.dataset.episodePage));return}
const summaryButton=e.target.closest('[data-summary-toggle]');
if(summaryButton){const expanded=summaryButton.classList.toggle('expanded');summaryButton.previousElementSibling?.classList.toggle('expanded',expanded);summaryButton.textContent=expanded?'Read less ↑':'Read more ↓';return}
const config=e.target.closest('[data-tmdb-config]');
if(config){const value=window.prompt('TMDB API key (saved on this device; not uploaded to GitHub):','');if(value&&/^[a-f0-9]{32}$/i.test(value.trim())){localStorage.setItem('frame_tmdb_key',value.trim());enrichTmdb()}else if(value)window.alert('That does not look like a TMDB v3 API key.');return}

const btn=e.target.closest('[data-guide-detail]');if(!btn||!alive())return;
const n=Number(btn.dataset.guideDetail),slot=guide.querySelector('[data-guide-slot="'+n+'"]');
if(!slot||btn.disabled)return;
btn.disabled=true;btn.textContent='Loading details…';
const c=new AbortController(),t=setTimeout(()=>c.abort(),6500);
try{
let data=null;
for(const base of ['https://api.tenrai.org/v1','https://api.jikan.moe/v4']){
try{
const r=await fetch(base+'/anime/'+m.idMal+'/episodes/'+n,{signal:c.signal});
if(r.ok){const j=await r.json();if(j.data){data=j.data;break}}
}catch(e){if(c.signal.aborted)break}
}
if(!alive())return;
const synopsis=cleanTitle(data?.synopsis||'');
slot.innerHTML=synopsis?'<p>'+esc(synopsis)+'</p>':'<p>There is no verified episode summary available from the connected catalogs.</p>';
if(data?.title){const title=btn.closest('.frame-guide-episode')?.querySelector('h4');if(title)title.textContent=data.title}
}catch{if(alive())slot.textContent='Episode details could not be loaded right now.'}
finally{clearTimeout(t);if(alive()){btn.textContent='Refresh details ↻';btn.disabled=false}}
};
};
$('season-list').addEventListener('click',e=>{const b=e.target.closest('[data-season]');if(b){const m=seasons.find(x=>x.id===Number(b.dataset.season));if(m)selectSeason(m)}});
await selectSeason(seasons.find(m=>m.id===aniId)||root);
}catch(e){console.error('FRAME episode guide error:',e);if(generation!==detailGeneration)return;$('season-list').textContent='Season information is unavailable right now. Try again later.';$('episode-guide').textContent='No episode information loaded.'}
};

$('filter').addEventListener('change',()=>renderLibrary());save();window.frameInitialDiscoverPromise=load('discover');

const el=id=>document.getElementById(id);
const safe=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const base=t=>String(t||'').replace(/\s*[:\-–]?\s*(?:season|series|part)\s*\d+.*$/i,'').replace(/\s+(?:II|III|IV|V|VI)$/i,'').replace(/\s*\(\d{4}\)\s*$/,'').trim();
/* FRAME 103 — group one anime franchise, regardless of old per-season save keys.
   Keep every saved season record intact: title grouping changes display only. */
function frameSeriesRoot(value){
 let name=String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
 .toLowerCase().replace(/&/g,' and ').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim();
 if(!name)return '';
 // Known alternative names and recognizable franchise sequels from FRAME lists.
 const aliases=[
  [/^(?:solo leveling|ore dake level up na ken)\b/,'solo leveling'],
  [/^(?:demon slayer|kimetsu no yaiba)\b/,'demon slayer'],
  [/^(?:attack on titan|shingeki no kyojin)\b/,'attack on titan'],
  [/^(?:naruto|naruto shippuden)\b/,'naruto'],
  [/^(?:dragon ball)\b/,'dragon ball'],
  [/^(?:my hero academia|boku no hero academia)\b/,'my hero academia'],
  [/^(?:overlord)\b/,'overlord'],
  [/^(?:jujutsu kaisen)\b/,'jujutsu kaisen'],
  [/^(?:black clover)\b/,'black clover'],
  [/^(?:one punch man)\b/,'one punch man'],
  [/^(?:mushoku tensei|jobless reincarnation)\b/,'mushoku tensei'],
  [/^(?:the rising of the shield hero|tate no yuusha no nariagari)\b/,'the rising of the shield hero'],
  [/^(?:fairy tail)\b/,'fairy tail'],
  [/^(?:tokyo ghoul)\b/,'tokyo ghoul'],
  [/^(?:food wars|shokugeki no soma)\b/,'food wars'],
  [/^(?:sword art online)\b/,'sword art online'],
  [/^(?:the eminence in shadow|kage no jitsuryokusha)\b/,'the eminence in shadow'],
  [/^(?:re zero|re zero starting life in another world)\b/,'re zero'],
  [/^(?:danmachi|is it wrong to try to pick up girls in a dungeon)\b/,'danmachi'],
  [/^(?:that time i got reincarnated as a slime|tensei shitara slime datta ken)\b/,'that time i got reincarnated as a slime']
 ];
 for(const [rx,label] of aliases)if(rx.test(name))return label;
 name=name
  .replace(/\b(?:the\s+)?(?:second|third|fourth|fifth|sixth|final)\s+season\b.*$/,'')
  .replace(/\b(?:season|series|part|cour)\s*(?:\d+|one|two|three|four|five)\b.*$/,'')
  .replace(/\bs(?:0?[2-9]|1\d)\b.*$/,'')
  .replace(/\b(?:2nd|3rd|4th|5th|6th)\s+season\b.*$/,'')
  .replace(/\s+(?:ii|iii|iv|v|vi|vii|viii|ix)\s*$/,'')
  .replace(/\s+\d{4}\s*$/,'')
  .trim();
 return name.replace(/\s+/g,' ');
}
const groups=()=>{
 const records=library.filter(x=>x&&x.id!=null);
 const parents=records.map((_,i)=>i);
 const find=i=>parents[i]===i?i:(parents[i]=find(parents[i]));
 const join=(i,j)=>{const a=find(i),b=find(j);if(a!==b)parents[b]=a};
 const keys=new Map(),roots=new Map();
 records.forEach((entry,i)=>{
  const key=String(entry.seriesKey||'').trim().toLowerCase();
  const candidates=[entry.seriesName,entry.title].map(frameSeriesRoot).filter(x=>x.length>=4);
  if(key){
   if(keys.has(key))join(i,keys.get(key));else keys.set(key,i);
  }
  for(const root of candidates){
   if(roots.has(root))join(i,roots.get(root));else roots.set(root,i);
  }
 });
 const grouped=new Map();
 records.forEach((entry,i)=>{
  const root=find(i);
  if(!grouped.has(root))grouped.set(root,[]);
  grouped.get(root).push(entry);
 });
 return [...grouped.values()].map(items=>{
  const original=items.find(x=>x.seriesKey)?.seriesKey;
  const root=frameSeriesRoot(items.find(x=>x.seriesName)?.seriesName||items[0].title);
  const key=String(original||root||items[0].id);
  const candidates=items.map(x=>x.seriesName||x.title).filter(Boolean);
  const nice=candidates.sort((a,b)=>String(a).length-String(b).length)[0]||'Anime';
  const label=(items.find(x=>x.seriesName)?.seriesName)||base(nice)||nice;
  return {key,items,name:label};
 });
};
window.frameGetSeriesGroups=()=>groups().map(g=>({key:g.key,name:g.name,items:g.items}));
const oldRender=renderLibrary;
/* FRAME 97: Library counts saved seasons, while series mode groups them.
   Make every saved season discoverable without changing any stored records. */
let libraryDisplayMode='series';
try{
  const stored=localStorage.getItem('frame_library_display_v1');
  if(stored==='seasons'||stored==='series')libraryDisplayMode=stored;
}catch{}
const viewChooser=document.createElement('section');
viewChooser.className='frame97-library-view';
viewChooser.setAttribute('aria-label','Library display preferences and counts');
viewChooser.innerHTML=
  '<div class="frame97-library-counts"><strong id="frame97-saved-total"></strong><small id="frame97-series-total"></small></div>'+
  '<div class="frame97-view-chooser" role="group" aria-label="Group library by">'+
    '<button type="button" data-frame97-view="seasons">All seasons</button>'+
    '<button type="button" data-frame97-view="series">By series</button>'+
  '</div>';
el('saved').before(viewChooser);
viewChooser.addEventListener('click',e=>{
  const button=e.target.closest('[data-frame97-view]');
  if(!button)return;
  const mode=button.dataset.frame97View;
  if(mode!=='seasons'&&mode!=='series')return;
  if(mode!==libraryDisplayMode){
    libraryDisplayMode=mode;
    try{localStorage.setItem('frame_library_display_v1',mode)}catch{}
    renderLibrary();
  }
});
renderLibrary=function(){
const selected=el('filter').value,all=groups();
const categories=['Watching','Up to Date','Plan to Watch','Completed','On Hold','Dropped'];
const savedTotal=library.length;
viewChooser.querySelector('#frame97-saved-total').textContent=savedTotal+' saved '+(savedTotal===1?'season':'seasons');
viewChooser.querySelector('#frame97-series-total').textContent='Across '+all.length+' '+(all.length===1?'anime series':'anime series');
viewChooser.querySelectorAll('[data-frame97-view]').forEach(b=>{
  const on=b.dataset.frame97View===libraryDisplayMode;
  b.classList.toggle('active',on);
  b.setAttribute('aria-pressed',String(on));
});
/* FRAME 102 — each franchise appears once in the most relevant section.
   Future, unreleased seasons don't stop a fully watched released series
   from appearing under Completed. */
const sectionFor=g=>{
  const released=g.items.filter(a=>a.releaseStatus!=='NOT_YET_RELEASED');
  const eligible=released.length?released:g.items;
  const values=eligible.map(a=>a.status||'Plan to Watch');
  if(released.length&&released.every(a=>a.status==='Completed'))return 'Completed';
  if(values.includes('Watching'))return 'Watching';
  if(values.includes('On Hold'))return 'On Hold';
  if(values.includes('Dropped')&&!values.includes('Plan to Watch'))return 'Dropped';
  if(values.includes('Completed')&&values.includes('Plan to Watch'))return 'Watching';
  if(values.includes('Up to Date')&&!values.includes('Plan to Watch'))return 'Up to Date';
  if(values.includes('Plan to Watch'))return 'Plan to Watch';
  if(values.includes('Completed'))return 'Completed';
  if(values.includes('Dropped'))return 'Dropped';
  return 'Plan to Watch';
};
const inSeasons=libraryDisplayMode==='seasons';
/* One anime card in series mode; every individual season stays accessible
   in the series detail view or optional All seasons display. */
const entries=inSeasons?
 all.flatMap(g=>g.items.map(a=>({key:g.key,items:[a],single:a,category:a.status||'Plan to Watch'}))):
 all.map(g=>({...g,category:sectionFor(g)}));
const shown=entries.filter(g=>selected==='All'||g.category===selected);
const buckets=new Map(categories.map(key=>[key,[]]));
for(const group of shown){
  const key=group.category;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(group);
}
const titleOf=g=>g.single?(g.single.title||g.single.seriesName||'Anime'):(g.name||g.items[0].seriesName||base(g.items[0].title)||g.items[0].title);
const renderCard=(g,status)=>{
  const a=g.items[0],title=titleOf(g),poster=g.items.find(x=>x.poster)?.poster||'',n=g.items.length;
  const releasedItems=g.items.filter(x=>x.releaseStatus!=='NOT_YET_RELEASED');
  const tracked=releasedItems.length?releasedItems:g.items;
  const watched=tracked.reduce((sum,x)=>sum+finiteWatch(x.watched),0);
  const total=tracked.reduce((sum,x)=>sum+finiteWatch(x.total),0);
  const verifiedWatched=tracked.reduce((sum,x)=>sum+Math.min(finiteWatch(x.watched),finiteWatch(x.total)),0);
  const complete=status==='Completed';
  const percentage=total?Math.min(100,(verifiedWatched/total)*100):0;
  const statusClass=status.toLowerCase().replace(/\s+/g,'-');
  const upcoming=g.items.every(x=>x.releaseStatus==='NOT_YET_RELEASED');
  const progressCopy=upcoming?'Coming soon · Release date '+(g.items[0].releaseDate?.year?g.items[0].releaseDate.year:'TBA'):
    complete?'Season marked completed':(watched+' episodes watched'+(total?' · '+Math.max(0,total-watched)+' remaining':' · Progress saved'));
  const meta=inSeasons?
    [a.type||'Anime',a.startYear||'',upcoming?'Coming soon':(total?total+' episodes':'Episode count unavailable')].filter(Boolean).join(' · '):
    n+' saved '+(n===1?'season':'seasons');
  return '<article class="anime series-card frame96-library-card" data-group="'+safe(g.key)+'"'+(g.single?' data-frame-season="'+safe(String(a.id))+'"':'')+' data-frame96-status="'+safe(statusClass)+'">'+
  '<div class="cover" data-action="open-series" role="button" tabindex="0" aria-label="Open '+safe(title)+' and all its seasons">'+(poster?'<img loading="lazy" decoding="async" src="'+safe(poster)+'" alt="'+safe(title)+'">':'<div class="frame102-poster-fallback">NO POSTER</div>')+'</div>'+
  '<div class="frame96-card-info">'+
  '<h3 data-action="open-series">'+safe(title)+'</h3>'+
  '<p class="series-count">'+safe(meta)+'</p>'+(g.items.some(x=>x.synopsis)?'<p class="frame101-library-synopsis">'+safe(String(g.items.find(x=>x.synopsis)?.synopsis||'').replace(/<[^>]*>/g,' ').slice(0,180))+'</p>':'')+
  '<span class="frame96-status-chip '+safe(statusClass)+'">'+safe(status)+'</span>'+(upcoming?'<span class="frame101-coming-soon">COMING SOON</span>':'')+
  '<div class="frame-collection-meter"><div class="frame-collection-meter-fill '+(complete?'is-green':'is-purple')+'" style="width:'+percentage.toFixed(1)+'%"></div></div>'+
  '<div class="frame-collection-meter-label">'+progressCopy+'</div>'+
  '<button class="frame102-options-trigger" type="button" data-frame102-menu aria-label="More options for '+safe(title)+'" aria-expanded="false">⋯</button>'+
   '<div class="frame-collection-actions"><button class="series-open" data-action="open-series">'+(inSeasons?'Open season ↗':'Seasons & episodes ↗')+'</button>'+
  (inSeasons?'':'<button class="frame-remove-collection" type="button" data-remove-group aria-label="Remove this anime from my list">Remove</button>')+
  '</div>'+
  '</div></article>';
};
const descriptions={'Watching':'Currently in progress','Up to Date':'Caught up with every released episode','Plan to Watch':'Saved for later','Completed':'Finished stories','On Hold':'Paused for now','Dropped':'Stopped watching'};
const order=selected==='All'?categories:[selected];
el('saved').innerHTML=order.map(status=>{
  const items=(buckets.get(status)||[]).sort((a,b)=>titleOf(a).localeCompare(titleOf(b),undefined,{sensitivity:'base'}));
  if(!items.length)return '';
  return '<div class="frame96-group-heading" data-frame96-group-heading="'+safe(status)+'">'+
    '<div><small>'+safe(descriptions[status]||'Your collection')+'</small><strong>'+safe(status==='Completed'?'Finished':status)+'</strong></div>'+
    '<span class="frame96-group-count">'+items.length+' '+(inSeasons?'seasons':'anime')+'</span></div>'+
    items.map(g=>renderCard(g,status)).join('');
}).join('');
const visibleCount=shown.length;
const countDetail=selected==='All'?'':(' · '+visibleCount+' '+(inSeasons?'seasons':'series')+' in '+selected);
viewChooser.querySelector('#frame97-series-total').textContent='Across '+all.length+' anime series'+countDetail;
const empty=el('empty');
if(!shown.length){
  empty.innerHTML=savedTotal?'<strong>No anime in this section.</strong>Choose All statuses to see the rest of your saved anime.':
  '<strong>Your list starts here.</strong>Find an anime in Discover, then tap + to save it.';
}
empty.classList.toggle('hidden',!!shown.length);
save();
frame115LastLibrarySignature=frame115LibrarySignature();
};


/* FRAME 101 — save an anime/franchise with clear, verified device feedback. */
/* FRAME 101 — add missing metadata only; never overwrite tracking or watch statuses.
   Used by the on-demand catalog refresher in the library. */
window.frameMergeVerifiedAnimeMetadata=function(records){
 if(!Array.isArray(records)||!records.length)return 0;
 let updated=0;
 for(const patch of records){
  const entry=library.find(a=>String(a.id)===String(patch.id));
  if(!entry)continue;
  let changed=false;
  if(!entry.synopsis&&typeof patch.synopsis==='string'&&patch.synopsis.length>15){
   entry.synopsis=patch.synopsis.slice(0,2500);changed=true;
  }
  if(!validEpisodes(entry.total)&&validEpisodes(patch.total)){
   entry.total=validEpisodes(patch.total);changed=true;
  }
  if(!entry.poster&&typeof patch.poster==='string'&&/^https:\/\//.test(patch.poster)){
   entry.poster=patch.poster;changed=true;
  }
  if(!entry.releaseStatus&&typeof patch.releaseStatus==='string'){
   entry.releaseStatus=patch.releaseStatus;changed=true;
  }
  if(!entry.releaseDate&&patch.releaseDate?.year){
   entry.releaseDate=patch.releaseDate;changed=true;
  }
  if((!Array.isArray(entry.genres)||!entry.genres.length)&&Array.isArray(patch.genres)&&patch.genres.length){
   entry.genres=patch.genres.slice(0,25);changed=true;
  }
  if(!entry.startYear&&patch.releaseDate?.year){
   entry.startYear=patch.releaseDate.year;changed=true;
  }
  if(changed)updated++;
 }
 if(updated){save();renderLibrary()}
 return updated;
};
const savingSeries=new Set();
function frameAnnounceSave(title,added,already,success=true){
 if(!success){showToast('Could not save to this device. Check browser storage.');window.dispatchEvent(new CustomEvent('frame:series-save-failed',{detail:{title}}));return}
 const message=added>0?'Saved to My List ✓':already?'Already in My List ✓':'Saved to My List ✓';
 showToast(message);
 window.dispatchEvent(new CustomEvent('frame:series-saved',{detail:{title,added,already}}));
 for(const button of document.querySelectorAll('#results .add')){
  const id=button.closest('[data-id]')?.dataset.id;
  const anime=catalog.find(x=>String(x.mal_id)===id);
  if(anime&&inLibrary(anime)){
   button.classList.add('saved');
   button.textContent='✓';
   button.disabled=false;
   button.setAttribute('aria-label','Saved to My List');
   button.setAttribute('aria-pressed','true');
   const card=button.closest('.anime');
   if(card&&!card.querySelector('.frame101-saved-tag')){
    card.querySelector('h3')?.insertAdjacentHTML('afterend','<span class="frame101-saved-tag">✓ Saved to My List</span>');
   }
  }
 }
}
async function saveEntireAnime(a){
 const id=String(a.mal_id??a.id),title=a.title_english||a.title||'Anime';
 if(savingSeries.has(id))return;
 savingSeries.add(id);
 window.dispatchEvent(new CustomEvent('frame:series-saving',{detail:{title}}));
 const button=document.querySelector('#results [data-id="'+CSS.escape(id)+'"] .add');
 if(button){button.disabled=true;button.textContent='…';button.setAttribute('aria-label','Saving '+title)}
 showToast('Checking available seasons…');
 let added=0,already=0,lookupSucceeded=false;
 try{
  const aniId=id.startsWith('ani-')?Number(id.slice(4)):await malToAni(id);
  const seasons=aniId?await collectSeasons(aniId):[];
  if(seasons.length){
   lookupSucceeded=true;
   const existing=seasons.map(m=>library.find(x=>String(x.id)===String(m.idMal)||String(x.id)==='ani-'+m.id)).filter(Boolean);
   const seriesKey=existing.find(x=>x.seriesKey)?.seriesKey||('series-'+seasons[0].id);
   const seriesName=existing.find(x=>x.seriesName)?.seriesName||seasons[0].title.english||seasons[0].title.romaji||base(title);
   for(const m of seasons){
    const sid=m.idMal?String(m.idMal):'ani-'+m.id;
    const entry=library.find(x=>String(x.id)===sid||String(x.id)==='ani-'+m.id);
    const releaseStatus=m.status||'';
    const releaseDate=m.startDate?.year?{year:m.startDate.year,month:m.startDate.month||null,day:m.startDate.day||null}:null;
    if(entry){
      already++;
      entry.seriesKey=entry.seriesKey||seriesKey;
      entry.seriesName=entry.seriesName||seriesName;
      entry.startYear=entry.startYear||m.startDate?.year||m.seasonYear||0;
      if(entry.total==null&&validEpisodes(m.episodes))entry.total=validEpisodes(m.episodes);
      if(!entry.synopsis&&m.description)entry.synopsis=cleanTitle(m.description);
      if(!entry.releaseStatus&&releaseStatus)entry.releaseStatus=releaseStatus;
      if(!entry.releaseDate&&releaseDate)entry.releaseDate=releaseDate;
      continue;
    }
    library.push({
      id:sid,seriesKey,seriesName,startYear:m.startDate?.year||m.seasonYear||0,
      title:m.title.english||m.title.romaji||title,poster:m.coverImage?.large||img(a,true),genres:m.genres||a.genres||[],
      total:validEpisodes(m.episodes),watched:0,status:'Plan to Watch',
      type:m.format||'TV',synopsis:cleanTitle(m.description||''),releaseStatus,releaseDate
    });
    added++;
   }
  }
 }catch(error){console.warn('FRAME franchise search unavailable; saving the identified anime',error)}
 if(!lookupSucceeded){
  const existing=library.find(x=>String(x.id)===id);
  if(existing)already++;
  else{
   library.push({id,title,poster:img(a,true),genres:a.genres||[],total:validEpisodes(a.episodes??a.total),
     watched:0,status:'Plan to Watch',type:a.type||'Anime',synopsis:cleanTitle(a.synopsis||'')});
   added++;
  }
 }
 const ok=save();
 renderLibrary();
 frameAnnounceSave(title,added,already,ok);
 if(ok&&!lookupSucceeded)showToast('✓ Anime saved — check for additional seasons inside its page');
 if(!ok&&added){ // Do not leave an unsaved entry visually marked as persisted.
   library=JSON.parse(localStorage.getItem(KEY)||'[]');renderLibrary();
 }
 savingSeries.delete(id);
 if(button&&button.isConnected){button.disabled=false;if(!inLibrary(a)){button.classList.remove('saved');button.textContent='+'}}
}
el('results').addEventListener('click',e=>{
const button=e.target.closest('[data-action="add"]');if(!button)return;
e.stopImmediatePropagation();e.preventDefault();
const a=catalog.find(x=>String(x.mal_id)===button.closest('[data-id]').dataset.id);
if(a)saveEntireAnime(a);
},true);

let activeKey=null,activeSeasonId=null,seriesRequest=0;
const sortedGroup=()=>{const g=groups().find(g=>g.key===activeKey);return g?[...g.items].sort((x,y)=>(x.startYear||0)-(y.startYear||0)||String(x.title).localeCompare(String(y.title),undefined,{numeric:true})):[]};
const frameMetadataRequests=new Set();
async function hydrateSavedSeason(entry,requestedId){
 if(!entry||!requestedId)return;
 const id=String(entry.id);
 if(frameMetadataRequests.has(id))return;
 const missing=!entry.synopsis||!validEpisodes(entry.total)||!entry.releaseStatus||!entry.poster;
 if(!missing)return;
 frameMetadataRequests.add(id);
 try{
  const queryFields='id idMal episodes description(asHtml:false) status startDate{year month day} coverImage{large}';
  const type=id.startsWith('ani-')?'id':'idMal';
  const number=Number(id.replace(/^ani-/,''));
  if(!Number.isSafeInteger(number)||number<=0)return;
  const body='query($id:Int){Media('+type+':$id,type:ANIME){'+queryFields+'}}';
  let patch=null;
  try{
   const reply=await aniQuery(body,{id:number});
   const m=reply?.Media;
   if(m)patch={
    id,total:validEpisodes(m.episodes),synopsis:cleanTitle(m.description||''),
    poster:m.coverImage?.large||'',releaseStatus:m.status||'',
    releaseDate:m.startDate?.year?{year:m.startDate.year,month:m.startDate.month||null,day:m.startDate.day||null}:null
   };
  }catch(error){console.warn('AniList metadata temporarily unavailable',error)}
  if(!patch&&!id.startsWith('ani-')){
   try{
    const json=await jikanJSON('https://api.jikan.moe/v4/anime/'+number+'/full');
    const a=json?.data;
    if(a){
     const raw=String(a.status||'').toLowerCase();
     const parsed=a.aired?.from?new Date(a.aired.from):null;
     patch={id,total:validEpisodes(a.episodes),synopsis:cleanTitle(a.synopsis||''),
      poster:a.images?.webp?.large_image_url||a.images?.jpg?.large_image_url||'',
      releaseStatus:raw.includes('not yet aired')?'NOT_YET_RELEASED':raw.includes('currently airing')?'RELEASING':raw.includes('finished airing')?'FINISHED':'',
      releaseDate:parsed&&Number.isFinite(parsed.getTime())?{year:parsed.getUTCFullYear(),month:parsed.getUTCMonth()+1,day:parsed.getUTCDate()}:null
     };
    }
   }catch(error){console.warn('Jikan metadata temporarily unavailable',error)}
  }
  if(!patch)return;
  const changed=window.frameMergeVerifiedAnimeMetadata?.([patch])||0;
  if(changed&&activeSeasonId===id&&!el('details').classList.contains('hidden')){
   const current=library.find(a=>String(a.id)===id);
   const description=el('frame-season-description')?.querySelector('p');
   if(description&&current?.synopsis)description.textContent=current.synopsis;
   const selected=el('detail-body')?.querySelector('.frame-season-tile.active small');
   if(selected){
    selected.textContent=current?.releaseStatus==='NOT_YET_RELEASED'?
      'Coming soon · Release date '+(current.releaseDate?.year||'TBA'):
      (validEpisodes(current?.total)?validEpisodes(current.total)+' episodes':'Episode count unavailable');
   }
   if(current?.releaseStatus==='NOT_YET_RELEASED')loadSeriesEpisodes();
  }
 }finally{frameMetadataRequests.delete(id)}
}
function openSeries(key,requestedSeasonId){
const g=groups().find(x=>x.key===key);if(!g)return;activeKey=key;
const first=[...g.items].sort((x,y)=>(x.startYear||0)-(y.startYear||0))[0];
const requested=g.items.find(x=>String(x.id)===String(requestedSeasonId));
activeSeasonId=String((requested||first).id);seriesRequest++;
el('details').classList.remove('hidden');el('details').scrollTop=0;/* Modal scrolls independently; never lock the entire page. */
try{renderSeries();loadSeriesEpisodes();expandSavedSeries(activeKey).catch(error=>console.warn('Season check unavailable',error));hydrateSavedSeason(requested||first,activeSeasonId).catch(error=>console.warn('Metadata lookup unavailable',error));}catch(error){console.error('FRAME saved anime open failed',error);el('detail-body').innerHTML='<div class="frame-open-error"><h2>Could not open this anime</h2><p>Your saved progress is safe. Close this panel and try again.</p><button type="button" data-close-error>Back to my list</button></div>';}
}
const seasonDiscoveryCandidates=new Map();
async function expandSavedSeries(key,searchText=''){
const group=groups().find(g=>g.key===key);if(!group)return;
const first=group.items[0],requestKey=key;
const container=el('frame-season-discovery');if(!container)return;
container.innerHTML='<p class="frame-episode-loading">Searching connected franchise records…</p>';
try{
const discovered=new Map(),warnings=[];
for(const entry of group.items.slice(0,4)){
try{
const aniId=String(entry.id).startsWith('ani-')?Number(String(entry.id).slice(4)):await malToAni(entry.id);
if(!aniId)continue;
for(const season of await collectSeasons(aniId))discovered.set(season.id,{...season,source:'relation'});
}catch(e){warnings.push('Some franchise links were unavailable')}
}
const search=String(searchText||first.seriesName||base(first.title)).trim().slice(0,100);
if(search.length>=3){
try{
const data=await aniQuery('query($search:String){Page(page:1,perPage:25){media(search:$search,type:ANIME,sort:SEARCH_MATCH){'+seasonFields+'}}}',{search});
const norm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const root=norm(first.seriesName||base(first.title));
for(const m of data?.Page?.media||[]){
const titles=[m.title?.english,m.title?.romaji].filter(Boolean);
const plausible=titles.some(t=>{const v=norm(t);return root.length>=4&&(v===root||v.startsWith(root+' ')||root.startsWith(v+' '))});
if(plausible&&!discovered.has(m.id))discovered.set(m.id,{...m,source:'search'});
}
}catch(e){warnings.push('Title search was unavailable')}
}
/* Official sequel/prequel links can reunite separately saved seasons.
   Episode progress, ratings, and statuses stay untouched. */
const openId=String(activeSeasonId||'');
const current=groups().find(g=>g.items.some(x=>String(x.id)===openId));
if(!current||!current.items.some(x=>group.items.some(y=>String(y.id)===String(x.id))))return;
const relatedIds=new Set();
for(const m of discovered.values()){
 if(m.source!=='relation')continue;
 relatedIds.add('ani-'+m.id);
 if(m.idMal)relatedIds.add(String(m.idMal));
}
const separated=library.filter(x=>relatedIds.has(String(x.id))&&!current.items.includes(x));
let effectiveKey=current.key;
if(separated.length){
 for(const entry of [...current.items,...separated]){
  entry.seriesKey=effectiveKey;
  if(!entry.seriesName)entry.seriesName=current.name;
 }
 save();renderLibrary();
 const unified=groups().find(g=>g.items.some(x=>String(x.id)===openId));
 if(unified){
  activeKey=effectiveKey=unified.key;
  if(!el('details').classList.contains('hidden')){renderSeries();loadSeriesEpisodes()}
 }
}
const display=el('frame-season-discovery');
if(activeKey!==effectiveKey||!display?.isConnected||el('details').classList.contains('hidden'))return;
seasonDiscoveryCandidates.clear();
const seasons=[...discovered.values()].sort(seasonOrder);
const existing=new Set(library.map(x=>String(x.id)));
const candidates=seasons.filter(m=>!existing.has(String(m.idMal))&&!existing.has('ani-'+m.id));
for(const m of candidates)seasonDiscoveryCandidates.set(String(m.id),m);
const fmt=m=>['MOVIE','OVA','SPECIAL','MUSIC'].includes(m.format)?'Extra · '+m.format:'Season · '+(m.format||'Anime');
display.innerHTML='<div class="frame-discovery-heading"><strong>Other seasons in this anime</strong><small>'+candidates.length+' not yet saved · Checked automatically</small></div>'+

(candidates.length?'<div class="frame-discovery-results">'+candidates.map(m=>'<div class="frame-discovery-result">'+(m.coverImage?.large||m.coverImage?.medium?'<img loading="lazy" decoding="async" src="'+safe(m.coverImage.large||m.coverImage.medium)+'" alt="">':'<span class="frame-no-poster">✦</span>')+'<div><strong>'+safe(m.title?.english||m.title?.romaji||'Untitled')+'</strong><small>'+safe(fmt(m))+' · '+safe(m.startDate?.year||m.seasonYear||'Year unknown')+' · '+(m.status==='NOT_YET_RELEASED'?'Coming soon · '+(m.startDate?.year||'Release date TBA'):(validEpisodes(m.episodes)?validEpisodes(m.episodes)+' episodes':'Episode count unavailable'))+' · '+(m.source==='relation'?'Linked franchise':'Title match — verify')+'</small></div><button type="button" data-add-discovered="'+safe(m.id)+'">Add</button></div>').join('')+'</div>':'<p class="frame-episode-loading">No other linked seasons were found in the connected catalog.</p>')+
(warnings.length?'<small class="frame-discovery-warning">'+safe([...new Set(warnings)].join(' · '))+'</small>':'');
}catch(e){if(container.isConnected)container.innerHTML='<p class="frame-episode-loading">Discovery is unavailable right now. Your saved seasons were not changed.</p><button type="button" data-retry-discovery>Try again</button>'}
}
function addDiscoveredSeason(id){
const m=seasonDiscoveryCandidates.get(String(id));if(!m||!activeKey)return;
const sid=m.idMal?String(m.idMal):'ani-'+m.id;
if(library.some(x=>String(x.id)===sid||String(x.id)==='ani-'+m.id)){showToast('Already saved');return}
const g=groups().find(x=>x.key===activeKey);if(!g)return;
const canonical=g.items[0]?.seriesName||base(g.items[0]?.title)||m.title?.english||m.title?.romaji||'Anime';
library.push({id:sid,seriesKey:activeKey,seriesName:canonical,startYear:m.startDate?.year||m.seasonYear||0,title:m.title?.english||m.title?.romaji||canonical,poster:m.coverImage?.large||'',genres:m.genres||[],total:validEpisodes(m.episodes),watched:0,status:'Plan to Watch',type:m.format||'TV',synopsis:cleanTitle(m.description||''),releaseStatus:m.status||'',releaseDate:m.startDate?.year?{year:m.startDate.year,month:m.startDate.month||null,day:m.startDate.day||null}:null});
save();renderLibrary();seasonDiscoveryCandidates.delete(String(id));showToast('Added to your library');
const previous=el('frame-season-discovery')?.querySelector('[data-add-discovered="'+String(id)+'"]');
previous?.closest('.frame-discovery-result')?.remove();
renderSeries();loadSeriesEpisodes();
}

let frame103LastRenderedGroup=null;
function renderSeries(){
const previousPanel=el('frame-season-discovery');
const preserved=(frame103LastRenderedGroup===activeKey&&previousPanel)?previousPanel.innerHTML:'';
frame103LastRenderedGroup=activeKey;
const items=sortedGroup(),selected=items.find(x=>String(x.id)===activeSeasonId)||items[0];if(!selected)return;
activeSeasonId=String(selected.id);
frame131ShowBanner(selected,selected.poster);
const name=groups().find(g=>g.key===activeKey)?.name||selected.seriesName||base(selected.title)||selected.title,watched=finiteWatch(selected.watched),total=finiteWatch(selected.total),pct=total?Math.min(100,Math.round(watched/total*100)):0;
el('detail-body').innerHTML='<div class="frame-series-header frame-series-cinematic frame131-title-hero"><div class="frame-series-content"><h2>'+safe(name)+'</h2><p><span>Season '+(items.indexOf(selected)+1)+'</span> <span class="frame-series-separator">·</span> <span class="frame131-episode-count">'+(total?total+' Episodes':'Episode count unknown')+'</span></p></div></div>'+
'<div class="frame-series-tabs frame131-view-tabs"><button class="active" data-series-tab="episodes">Episodes</button><button data-series-tab="details">Season details</button></div>'+
'<div class="frame-episode-title"><h3>Episodes</h3><span>'+safe(selected.title)+'</span></div><div id="frame-episode-results" class="frame-episode-results"><p class="frame-episode-loading">Loading episode titles…</p></div>'+
'<section class="frame131-season-controls" hidden>'+
'<h3 class="frame103-saved-seasons-heading">Seasons in My List</h3><div class="frame-season-strip">'+items.map((x,i)=>'<button class="frame-season-tile '+(String(x.id)===activeSeasonId?'active':'')+'" data-select-season="'+safe(x.id)+'">'+(x.poster?'<img src="'+safe(x.poster)+'" loading="lazy" decoding="async" alt="">':'<div class="frame-no-poster"></div>')+'<strong>'+safe(x.title||'Season '+(i+1))+'</strong><small>'+(x.releaseStatus==='NOT_YET_RELEASED'?'Coming soon · Release date '+(x.releaseDate?.year||'TBA'):(validEpisodes(x.total)?safe(validEpisodes(x.total))+' episodes':'Episode count unavailable'))+'</small></button>').join('')+'</div>'+
'<div id="frame-season-discovery" class="frame-season-discovery"><p class="frame-episode-loading">Checking available seasons automatically…</p></div>'+
'<div class="frame-progress-head"><h3>Season progress</h3><span>'+pct+'%</span></div><div class="frame-progress-bar"><div style="width:'+pct+'%"></div></div>'+
'<div class="frame-progress-foot"><strong>'+watched+' watched</strong><span>'+(total?Math.max(0,total-watched)+' left':'Total unknown')+'</span></div>'+
'<div class="frame-season-actions"><label><span>Jump to episode</span><input data-series-edit="watched" inputmode="numeric" type="number" min="0" max="99999" value="'+watched+'"></label><label><span>Status</span><select data-series-edit="status">'+['Plan to Watch','Watching','Up to Date','Completed','On Hold','Dropped'].map(v=>'<option '+(selected.status===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div>'+
'<button type="button" class="frame131-rate-season" data-frame131-rate>☆ Rate this season</button>'+
'<div id="frame-season-description"><h3>About this season</h3><p>'+safe(selected.synopsis||'Description not available yet. Use Refresh missing details in My List to retry.')+'</p></div>'+
'</section>';
const nextPanel=el('frame-season-discovery');if(nextPanel&&preserved){nextPanel.innerHTML=preserved;nextPanel.hidden=false}
}
const episodeCache=new Map();
const EPISODE_STORE='frame_episode_titles_v1';
try{
const stored=JSON.parse(localStorage.getItem(EPISODE_STORE)||'{}');
for(const [id,data] of Object.entries(stored)){
if(data&&Array.isArray(data.episodes)&&data.episodes.length)episodeCache.set(id,data);
}
}catch{}
function saveEpisodeTitles(){
try{
const entries=[...episodeCache.entries()].filter(([,v])=>v?.episodes?.length).slice(-12);
localStorage.setItem(EPISODE_STORE,JSON.stringify(Object.fromEntries(entries.map(([id,v])=>[id,{malId:v.malId,total:v.total,episodes:v.episodes.slice(-1200)}]))));
}catch{}
}
const episodePageBySeason=new Map();
const episodeDiagnostics=new Map();
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function jikanJSON(url){
const path=url.replace(/^https:\/\/api\.jikan\.moe\/v4/,'');
const candidates=path!==url?['https://api.tenrai.org/v1'+path,url]:[url];
let issues=[];
for(const endpoint of candidates){
const c=new AbortController(),timeout=setTimeout(()=>c.abort(),7000);
try{
let r=await fetch(endpoint,{signal:c.signal,cache:'no-store'});
if(r.status===429||r.status>=500){
const retryAfter=Math.min(2500,Math.max(600,Number(r.headers.get('Retry-After')||0)*1000||950));
await new Promise(resolve=>setTimeout(resolve,retryAfter));
r=await fetch(endpoint,{signal:c.signal,cache:'no-store'});
}
if(r.ok){
const result=await r.json();
if(result&&Array.isArray(result.data)||result&&result.data&&typeof result.data==='object'){
episodeDiagnostics.delete(url);return result;
}
issues.push((endpoint.includes('tenrai')?'Tenrai':'Jikan')+': invalid response');
}else{
issues.push((endpoint.includes('tenrai')?'Tenrai':'Jikan')+': HTTP '+r.status);
}
}catch(e){
issues.push((endpoint.includes('tenrai')?'Tenrai':'Jikan')+': '+(e?.name==='AbortError'?'timed out':'network failed'));
}finally{clearTimeout(timeout)}
}
episodeDiagnostics.set(url,issues.join('; '));
return null;
}
async function loadSeriesEpisodes(){
const req=++seriesRequest,id=activeSeasonId,items=sortedGroup(),a=items.find(x=>String(x.id)===id),target=el('frame-episode-results');
if(!a||!target)return;
if(a.releaseStatus==='NOT_YET_RELEASED'){target.innerHTML='<p class="frame101-upcoming-note"><strong>Coming soon</strong> · This season is not released yet. Release date '+(a.releaseDate?.year||'TBA')+'. Episode information will appear when confirmed.</p>';return}
const cacheKey=String(a.id),cached=episodeCache.get(cacheKey);
let total=finiteWatch(a.total)||finiteWatch(cached?.total)||0,verifiedTotal=0,malId=String(a.id).startsWith('ani-')?(cached?.malId||null):Number(a.id);
const map=new Map((cached?.episodes||[]).filter(x=>Number(x.n)>0&&(!total||Number(x.n)<=total)).map(x=>[x.n,x]));
let start=episodePageBySeason.get(cacheKey)||1,loadingPage=false,failed=false,issue='';
const minimumTrackable=1; // Watched progress is not evidence that more episodes exist.
if(total&&start>total)start=Math.floor((total-1)/50)*50+1;
function stillHere(){return req===seriesRequest&&el('frame-episode-results')===target}
function persist(){episodeCache.set(cacheKey,{episodes:[...map.values()],total,malId});saveEpisodeTitles()}
function updateTotal(n){
const verified=validEpisodes(n);
if(!verified)return;
if(verifiedTotal>0)total=verifiedTotal;
else if(validEpisodes(a.total))total=validEpisodes(a.total);
else total=verified;
if(a.total!==total){
  a.total=total;
  if(finiteWatch(a.watched)>=total)frameRecordProgress(a,a.watched);
  else{save();renderLibrary()}
  const count=el('detail-body')?.querySelector('.frame-season-tile.active small');
  if(count)count.textContent=total+' episodes';
}
}
async function fetchPage(page){
if(!malId)return false;
const first=(page-1)*100+1;
if(map.has(first)&&verifiedTotal>0)return true;
const endpoint='https://api.jikan.moe/v4/anime/'+malId+'/episodes?page='+page;
const j=await jikanJSON(endpoint);
issue=episodeDiagnostics.get(endpoint)||'';
if(!stillHere())return false;
if(!j?.data?.length)return false;
for(const x of j.data){
const n=Number(x.mal_id);if(n>0)map.set(n,{n,title:x.title||x.title_japanese||'',filler:!!x.filler,still:x.images?.jpg?.large_image_url||x.images?.jpg?.image_url||x.images?.webp?.image_url||x.image_url||x.screenshot||''});
}
const officialCount=validEpisodes(j.pagination?.items?.total);if(officialCount){
verifiedTotal=officialCount;total=officialCount;
if(a.total!==officialCount){
  a.total=officialCount;
  if(finiteWatch(a.watched)>=officialCount)frameRecordProgress(a,a.watched);
  else{save();renderLibrary()}
}
for(const key of map.keys())if(key>total)map.delete(key)
}
persist();return true;
}
function render(){
if(!stillHere())return;
const last=Math.min(start+49,total||Math.max(0,...map.keys()),99999);
const displayLast=Math.min(start+49,verifiedTotal||total||Math.max(0,...map.keys()));
const hasAny=displayLast>=start;
let html='<div class="frame-episode-pager"><label>Go to episode <input type="number" min="1" max="'+(total||99999)+'" value="'+start+'" inputmode="numeric" data-episode-page-input></label><button type="button" data-episode-page-go>Go</button></div>';
if(!hasAny){
html+='<p class="frame-episode-loading">No verified episode count is available yet. FRAME will not invent episode cards. Episode data could not be loaded'+(issue?' ('+safe(issue)+')':'')+'. Your tracking remains available below.</p><button class="frame-load-episodes" data-retry-episodes>Retry titles</button>';
}else{
html+=Array.from({length:displayLast-start+1},(_,i)=>{
const n=start+i,ep=map.get(n),done=n<=finiteWatch(a.watched),title=ep?.title&&ep.title.toLowerCase()!=='episode '+n?ep.title:'Episode '+n;
const still=ep?.still&&/^https:\/\//i.test(ep.still)?ep.still:'';
const fallback='';
const image=still; // Never mislabel a season poster as a unique episode still.
return '<button class="frame-episode '+(done?'watched':'')+'" data-episode-number="'+n+'"><div class="frame-episode-thumb">'+(image?'<img src="'+safe(image)+'" loading="lazy" alt="" referrerpolicy="no-referrer">':'<span class="frame-episode-thumb-empty">'+String(n).padStart(2,'0')+'</span>')+'</div><div class="frame-episode-copy"><strong>'+safe(title)+'</strong><small>S'+(items.indexOf(a)+1)+' · E'+n+(ep?.filler?' · Filler':'')+(still?' · Episode still':'')+'</small></div><span class="frame-episode-check">'+(done?'✓':'○')+'</span></button>';
}).join('');
html+='<div class="frame-episode-pager">'+(start>1?'<button data-episode-prev>Previous 50</button>':'')+((verifiedTotal||total)>0&&last<(verifiedTotal||total)?'<button data-episode-next>Next 50</button>':'')+'</div>';
if(failed)html+='<p class="frame-episode-loading">Episode titles unavailable'+(issue?' · '+safe(issue):'')+'</p><button class="frame-load-episodes" data-retry-episodes>Retry episode titles</button>';
}
target.innerHTML=html;
frameSyncSeriesProgress(a);
const go=async(n)=>{
if(loadingPage||!stillHere())return;
n=Math.max(1,Math.floor(Number(n)||1));if(verifiedTotal||total)n=Math.min(n,verifiedTotal||total);else if(n>start+49)return;
start=Math.floor((n-1)/50)*50+1;episodePageBySeason.set(cacheKey,start);loadingPage=true;
render();target.insertAdjacentHTML('beforeend','<p class="frame-episode-loading">Fetching episode titles '+start+'–'+(start+49)+'…</p>');
failed=!(await fetchPage(Math.floor((start-1)/100)+1));
loadingPage=false;render();
};
target.querySelector('[data-episode-page-go]')?.addEventListener('click',()=>go(target.querySelector('[data-episode-page-input]')?.value));
target.querySelector('[data-episode-page-input]')?.addEventListener('keydown',e=>{if(e.key==='Enter')go(e.target.value)});
target.querySelector('[data-episode-next]')?.addEventListener('click',()=>go(start+50));
target.querySelector('[data-episode-prev]')?.addEventListener('click',()=>go(start-50));
target.querySelector('[data-retry-episodes]')?.addEventListener('click',()=>{episodeCache.delete(cacheKey);loadSeriesEpisodes()});
}
render();
if(!map.size)target.insertAdjacentHTML('beforeend','<p class="frame-episode-loading" data-episode-fetch-status>Fetching official episode names in the background…</p>');
if(!total||!malId){
(async()=>{
try{
const query=String(a.id).startsWith('ani-')?'query($id:Int){Media(id:$id,type:ANIME){episodes idMal}}':'query($idMal:Int){Media(idMal:$idMal,type:ANIME){episodes idMal}}';
const vars=String(a.id).startsWith('ani-')?{id:Number(String(a.id).slice(4))}:{idMal:Number(a.id)};
const d=await aniQuery(query,vars);if(!stillHere())return;
const m=d?.Media;if(Number(m?.episodes)>0){updateTotal(Number(m.episodes));persist();render()}
if(!malId&&Number(m?.idMal)>0){malId=Number(m.idMal);persist()}
}catch{}
})();
}

if(!malId){
try{const d=await aniSeason(Number(String(a.id).slice(4)));if(!stillHere())return;malId=d?.idMal||null;updateTotal(Number(d?.episodes)||0)}catch{}
}
if(!malId&&String(a.id).startsWith('ani-')){
try{
const r=await jikanJSON('https://api.jikan.moe/v4/anime?q='+encodeURIComponent(a.title)+'&limit=5&sfw=true');
if(!stillHere())return;
const norm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const match=r?.data?.find(x=>[x.title,x.title_english,x.title_japanese].some(t=>norm(t)===norm(a.title)));
if(match){malId=Number(match.mal_id)||null;updateTotal(Number(match.episodes)||0)}
}catch{}
}
if(!stillHere())return;
if(malId){
failed=!(await fetchPage(Math.floor((start-1)/100)+1));
if(failed||!total){
try{
const details=await jikanJSON('https://api.jikan.moe/v4/anime/'+malId);
if(!stillHere())return;
const official=Number(details?.data?.episodes)||0;
if(official>0){updateTotal(official);persist();failed=false}
}catch(e){console.warn('FRAME episode count fallback failed',e)}
}
}

if(!stillHere())return;
// Never present the watched count as the official episode total.
if(map.size||total)persist();
render();
}
el('saved').addEventListener('click',e=>{
const b=e.target.closest('[data-remove-group]');if(!b)return;
e.preventDefault();e.stopImmediatePropagation();
const key=b.closest('[data-group]')?.dataset.group,group=groups().find(g=>g.key===key);if(!group)return;
const count=group.items.length;
if(!confirm('Remove '+count+' saved '+(count===1?'title':'titles')+' from this collection? Watched progress for these titles will be deleted from this device. Export a backup first if needed.'))return;
const ids=new Set(group.items.map(a=>String(a.id)));
library=library.filter(a=>!ids.has(String(a.id)));
save();renderLibrary();showToast('Removed from your list');
},true);
el('saved').addEventListener('click',e=>{if(e.target.closest('[data-curation-favorite],.frame-curation-favorite,[data-frame102-menu],.frame-collection-actions'))return;const b=e.target.closest('[data-action="open-series"]');if(!b)return;e.stopImmediatePropagation();const card=b.closest('[data-group]');if(card)openSeries(card.dataset.group,card.dataset.frameSeason)},true);
el('detail-body').addEventListener('submit',e=>{const form=e.target.closest('[data-franchise-search]');if(!form)return;e.preventDefault();expandSavedSeries(activeKey,new FormData(form).get('search'))});
/* FRAME 102 — finish a season => correct section, immediately. */
function frameSyncSeriesProgress(entry){
 const root=el('detail-body');
 if(!root||String(entry.id)!==activeSeasonId)return;
 const items=sortedGroup(),watched=finiteWatch(entry.watched),total=finiteWatch(entry.total),pct=total?Math.min(100,Math.round(watched/total*100)):0;
 const set=(selector,value)=>{const node=root.querySelector(selector);if(node&&node.textContent!==value)node.textContent=value};
 set('.frame131-episode-count',total?total+' Episodes':'Episode count unknown');
 set('.frame-series-hero-footer > span','SEASON '+(items.indexOf(entry)+1)+' · '+(entry.status==='Completed'?'COMPLETED':entry.status==='Up to Date'?'UP TO DATE':'IN PROGRESS'));
 set('.frame-series-hero-footer > strong',pct+'%');
 set('.frame-progress-head > span',pct+'%');
 set('.frame-progress-foot > strong',watched+' watched');
 set('.frame-progress-foot > span',total?Math.max(0,total-watched)+' left':'Total unknown');
 for(const meter of root.querySelectorAll('.frame-series-hero-meter > span,.frame-progress-bar > div'))meter.style.width=pct+'%';
 const input=root.querySelector('[data-series-edit="watched"]');if(input)input.value=String(watched);
 const status=root.querySelector('[data-series-edit="status"]');if(status)status.value=entry.status;
 for(const button of root.querySelectorAll('[data-episode-number]')){
   const done=Number(button.dataset.episodeNumber)<=watched;
   button.classList.toggle('watched',done);
   const check=button.querySelector('.frame-episode-check'),mark=done?'✓':'○';
   if(check&&check.textContent!==mark)check.textContent=mark;
 }
}
function frameRecordProgress(entry,newValue){
 const previous=entry.status||'Plan to Watch';
 const total=validEpisodes(entry.total);
 entry.watched=total?Math.min(finiteWatch(newValue),total):finiteWatch(newValue);
 if(total&&entry.watched>=total){
   entry.status=entry.releaseStatus==='RELEASING'?'Up to Date':'Completed';
 }else if(entry.watched>0&&['Plan to Watch','Completed','Up to Date'].includes(entry.status)){
   entry.status='Watching';
 }
 save();
 renderLibrary();
 if(previous!==entry.status){
   if(entry.status==='Completed'){
     const group=groups().find(g=>g.key===activeKey);
     const released=group?.items.filter(a=>a.releaseStatus!=='NOT_YET_RELEASED')||[];
     const allDone=released.length>0&&released.every(a=>a.status==='Completed');
     showToast(allDone?'✓ Finished anime — moved to Completed':'✓ Season completed — keep watching');
   }else if(entry.status==='Up to Date')showToast('✓ Caught up — moved to Up to Date');
 }
}
el('saved').addEventListener('click',e=>{
 const trigger=e.target.closest('[data-frame102-menu]');
 if(!trigger){
  if(!e.target.closest('.frame-collection-actions')){
   for(const openCard of el('saved').querySelectorAll('.frame102-menu-open')){
    openCard.classList.remove('frame102-menu-open');
    openCard.querySelector('[data-frame102-menu]')?.setAttribute('aria-expanded','false');
   }
  }
  return;
 }
 e.preventDefault();e.stopPropagation();
 const card=trigger.closest('.frame96-library-card');
 if(!card)return;
 const opening=!card.classList.contains('frame102-menu-open');
 for(const other of el('saved').querySelectorAll('.frame102-menu-open')){
  other.classList.remove('frame102-menu-open');
  other.querySelector('[data-frame102-menu]')?.setAttribute('aria-expanded','false');
 }
 card.classList.toggle('frame102-menu-open',opening);
 trigger.setAttribute('aria-expanded',String(opening));
});
el('saved').addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  for(const card of el('saved').querySelectorAll('.frame102-menu-open')){
   card.classList.remove('frame102-menu-open');
   card.querySelector('[data-frame102-menu]')?.setAttribute('aria-expanded','false');
  }
  return;
 }
 const cover=e.target.closest('.cover[data-action="open-series"]');
 if(cover&&e.target===cover&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();
  const card=cover.closest('[data-group]');
  if(card)openSeries(card.dataset.group,card.dataset.frameSeason);
 }
});
el('detail-body').addEventListener('click',e=>{
if(e.target.closest('[data-close-error]')){el('close-details').click();return}
const add=e.target.closest('[data-add-discovered]');if(add){addDiscoveredSeason(add.dataset.addDiscovered);return}const retry=e.target.closest('[data-retry-discovery]');if(retry){expandSavedSeries(activeKey);return}
if(e.target.closest('[data-frame131-rate]')){window.frame124Open?.(activeKey,activeSeasonId);return}
const tab=e.target.closest('[data-series-tab]');if(tab){const details=tab.dataset.seriesTab==='details';el('detail-body').querySelector('.frame131-season-controls').hidden=!details;el('frame-season-description').hidden=!details;el('frame-episode-results').hidden=details;el('detail-body').querySelector('.frame-episode-title').hidden=details;el('detail-body').querySelectorAll('[data-series-tab]').forEach(b=>b.classList.toggle('active',b===tab));return}
const season=e.target.closest('[data-select-season]');if(season){activeSeasonId=season.dataset.selectSeason;renderSeries();loadSeriesEpisodes();return}
const episode=e.target.closest('[data-episode-number]');if(episode){const x=sortedGroup().find(x=>String(x.id)===activeSeasonId);if(!x)return;const n=Number(episode.dataset.episodeNumber);if(!Number.isFinite(n)||n<=0)return;frameRecordProgress(x,n<=finiteWatch(x.watched)?n-1:n);frameSyncSeriesProgress(x);return}
});
el('detail-body').addEventListener('change',e=>{
if(!e.target.matches('[data-series-edit]'))return;const x=sortedGroup().find(x=>String(x.id)===activeSeasonId);if(!x)return;
if(e.target.dataset.seriesEdit==='watched')frameRecordProgress(x,e.target.value);
else{
 const previous=x.status;
 x.status=e.target.value;
 save();renderLibrary();
 if(previous!==x.status&&x.status==='Completed')showToast('✓ Moved to Completed');
}
frameSyncSeriesProgress(x);
});
renderLibrary();

})();
