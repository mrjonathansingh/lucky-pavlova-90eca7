'use strict';
const fs=require('node:fs'),path=require('node:path'),{replaceOnce}=require('./build-frame-independent-schedule.cjs');
function patchCore(s){
 // The central display-only poster handler owns fallback events; avoid two
 // handlers racing on an error and hiding a successfully retried image.
 s=replaceOnce(s,String.raw` onerror="if(this.dataset.posterFallback){const fallback=this.dataset.posterFallback;delete this.dataset.posterFallback;this.src=fallback}else{this.style.display=\'none\'}"`,'');
 const hook='getAnime=async function(url,mode,q,p=1){';
 s=replaceOnce(s,hook,hook+'\n if(!q&&window.FrameCatalog146.enabled())return window.FrameCatalog146.browse(mode,p);');
 const oldTitle="$('title').textContent=mode==='popular'?'Popular anime':mode==='crunchyroll'?'Crunchyroll picks':'Trending anime';$('subtitle').textContent=mode==='crunchyroll'?'Discover favorites · streaming varies by region':mode==='popular'?'All-time favorites':'Currently trending';";
 s=replaceOnce(s,oldTitle,"if(window.FrameCatalog146.enabled()){$('title').textContent=mode==='popular'?'Top-rated anime':mode==='crunchyroll'?'Upcoming anime':'Airing anime';$('subtitle').textContent='Independent catalog · Dec 6 snapshot';}else{"+oldTitle+"}");
 const oldOpen='openDetails=async function(id){\nconst generation=++detailGeneration,a=catalog.find(x=>String(x.mal_id)===id)||library.find(x=>String(x.id)===id);if(!a)return;';
 s=replaceOnce(s,oldOpen,`openDetails=async function(id,legacy=false,legacyItem=null){
const generation=++detailGeneration,a=catalog.find(x=>String(x.mal_id)===id)||library.find(x=>String(x.id)===id)||legacyItem;
if(!legacy&&window.FrameCatalog146.enabled()){
 $('details').classList.remove('hidden');frame131ArtGeneration++;frame129SetDetailArt(a?img(a,true):'');$('details').classList.remove('frame131-landscape');
 return window.FrameCatalog146.render(id,{body:$('detail-body'),alive:()=>generation===detailGeneration&&!$('details').classList.contains('hidden'),library:()=>library,
 onSave:saveIndependent,onOpen:next=>openDetails(String(next)),onLegacy:item=>openDetails(id,true,item||null),poster:a?img(a,true):''});
}
if(!a){$('detail-body').replaceChildren(document.createTextNode('Original details unavailable for this selection.'));return;}`);
 s=replaceOnce(s,"await saveEntireAnime(a);if(button.isConnected)","await saveEntireAnime(a,true);if(button.isConnected)");
 s=replaceOnce(s,'View series &amp; all seasons ↗',"' + (window.FrameCatalog146.enabled()?'View details &amp; related anime ↗':'View series &amp; all seasons ↗') + '");
 const save='async function saveEntireAnime(a){';
 s=replaceOnce(s,save,`async function saveIndependent(row,index,poster){
 const entry=window.FrameCatalog146.newEntry(index,row,library,poster);
 if(!entry){showToast('Already saved or catalog identity unavailable');return;}
 library.push(entry);
 if(!save()){library=library.filter(x=>x!==entry);showToast('Could not save to this device');return;}
 renderLibrary();frameAnnounceSave(row.title,1,0,true);
}
async function saveEntireAnime(a,legacy=false){
 if(!legacy&&window.FrameCatalog146.enabled()){
  try{const {index}=await window.FrameIndependentSearch.catalog();const hit=index.lookupLegacy(a.mal_id??a.id);
   if(!hit.row)throw Error('No unique catalog match');await saveIndependent(hit.row,index,img(a,true));
  }catch{showToast('Independent catalog unavailable. Open original details to save from legacy catalog.')}
  return;
 }`);
 return s;
}
function patchHome(s){
 // Keep existing carousel, controls, backgrounds and selectors. Only change the data/labels when opted in.
 const marker="async function fetchTrending(){\nconst controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);";
 s=replaceOnce(s,marker,`async function fetchTrending(){
if(window.FrameCatalog146.enabled()){
 section.querySelector('.frame-section-kicker').textContent='INDEPENDENT ANIME CATALOG';
 section.querySelector('.frame-trending-heading h2').textContent='Season picks';
 section.querySelector('.frame-trending-source').textContent='DEC 6 SNAPSHOT';
 section.querySelector('[data-trend-prev]').setAttribute('aria-label','Previous season pick');
 section.querySelector('[data-trend-next]').setAttribute('aria-label','Next season pick');
 try{list=await window.FrameCatalog146.home();if(!list.length)throw Error('Empty catalog');display();renderShelf();start();}
 catch{section.querySelector('.frame-trending-stage').innerHTML='<div class="frame-trending-placeholder">Independent season picks unavailable. <button data-trend-retry>Try again</button></div>'}
 return;
}
const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);`);
 // A catalog portrait is not a landscape banner. Keep a real legacy banner when available.
 s=replaceOnce(s,"banner=a.bannerImage||image","banner=window.FrameCatalog146.enabled()?(a.bannerImage||''):(a.bannerImage||image)");
 s=replaceOnce(s,`100%),url(&quot;'+esc(banner)+'&quot;)">`,`100%)'+(banner?',url(&quot;'+esc(banner)+'&quot;)':'')+'">`);
 s=replaceOnce(s,'<span> / TRENDING NOW</span>','<span> / \'+(window.FrameCatalog146.enabled()?\'SEASON PICK\':\'TRENDING NOW\')+\'</span>');
 s=replaceOnce(s,' / TRENDING</small>',' / \'+(window.FrameCatalog146.enabled()?\'SEASON PICK\':\'TRENDING\')+\'</small>');
 s=replaceOnce(s,"'Synopsis is not available for this anime yet.'","(window.FrameCatalog146.enabled()?'Full synopsis unavailable in this snapshot.':'Synopsis is not available for this anime yet.')");
 s=replaceOnce(s,'Show trending anime ', "'+(window.FrameCatalog146.enabled()?'Show season pick ':'Show trending anime ')+'");
 s=replaceOnce(s,'<span>THE STORY</span>','<span>\'+(window.FrameCatalog146.enabled()?\'CATALOG DETAILS\':\'THE STORY\')+\'</span>');
 // Avoid empty src requests if third-party covers are not enabled.
 s=replaceOnce(s,"<img class=\"frame-trending-poster\" src=\"'+esc(image)+'\" alt=\"\" loading=\"lazy\" referrerpolicy=\"no-referrer\">","'+(image?'<img class=\"frame-trending-poster\" src=\"'+esc(image)+'\" alt=\"\" loading=\"lazy\" referrerpolicy=\"no-referrer\">':'')+'");
 s=replaceOnce(s,"<img src=\"'+esc(a.coverImage?.large||'')+'\" alt=\"\" loading=\"lazy\" referrerpolicy=\"no-referrer\">","'+(a.coverImage?.large?'<img src=\"'+esc(a.coverImage.large)+'\" alt=\"\" loading=\"lazy\" referrerpolicy=\"no-referrer\">':'')+'");
 // Both references belong to the same source record. Add only the alternate
 // exact image; no provider lookup or title approximation.
 s=s.replace('<img class="frame-trending-poster" src="', '<img class="frame-trending-poster" data-frame1482-fallback="'+ "'+esc(a.coverImage?.large||'')+'" +'" src="');
 s=replaceOnce(s,`src="'+esc(image)+'" alt="" loading="lazy" referrerpolicy="no-referrer"`,`src="'+esc(image)+'" alt="" loading="eager" fetchpriority="high" decoding="async" referrerpolicy="no-referrer"`);
 s=replaceOnce(s,`<img src="'+esc(a.coverImage.large)+'" alt=`,`<img data-frame1482-fallback="'+esc(a.coverImage?.extraLarge||'')+'" src="'+esc(a.coverImage.large)+'" alt=`);
 return s;
}
function patchHTML(html){
 html=replaceOnce(html,'145.3 · API beta','146 · API beta');
 html=replaceOnce(html,'Hybrid API development preview. Typed search:', 'Hybrid API development preview. Independent catalog:');
 html=replaceOnce(html,'Schedule offers an optional TVmaze preview; other tracker features still use existing APIs.','Snapshot browse, ratings, and related titles; optional TVmaze schedule. Legacy providers remain available for fuller episode details.');
 const tag=html.match(/<script src="\.\/assets\/frame-independent-links\.js\?v=[^"]+"><\/script>/)?.[0];
 if(!tag)throw Error('API phase 4 script missing');
 html=replaceOnce(html,tag,tag+'<script src="./assets/frame-catalog-146.js?v=146b"></script><script src="./assets/frame-notification-146.js?v=146b"></script>');
 for(const file of ['frame-core','frame-features','frame-independent-provider','frame-independent-search','frame-independent-links']){
  const t=html.match(new RegExp('<script src="\\./assets/'+file+'\\.js\\?v=[^"]+"></script>'))?.[0];
  if(!t)throw Error(file+' missing');html=replaceOnce(html,t,t.replace(/v=[^"]+/,'v=146-api5b'));
 }
 return replaceOnce(html,'</head>','<style>#frame146-catalog-mode{display:block;font-size:12px;color:inherit;flex-basis:100%}#details .frame146-meta p{margin:7px 0}#details .frame146-relations button{white-space:normal;text-align:left}</style></head>');
}
function run(out){
 const a=path.join(out,'assets'),i=path.join(out,'index.html');
 for(const [src,dst] of [['catalog-146.js','frame-catalog-146.js'],['notification-146.js','frame-notification-146.js']])fs.copyFileSync(path.join(__dirname,'../play-integration',src),path.join(a,dst));
 fs.writeFileSync(path.join(a,'frame-core.js'),patchCore(fs.readFileSync(path.join(a,'frame-core.js'),'utf8')));
 fs.writeFileSync(path.join(a,'frame-features.js'),patchHome(fs.readFileSync(path.join(a,'frame-features.js'),'utf8')));
 fs.writeFileSync(i,patchHTML(fs.readFileSync(i,'utf8')));
 const sw=path.join(out,'sw.js');fs.appendFileSync(sw,`\nself.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{const here=list.find(c=>c.url.startsWith(self.registration.scope));return here?here.focus():self.clients.openWindow(self.registration.scope)}))});\n`);
 console.log('FRAME 146 independent browse/details, related titles and local notification diagnostics.');
}
module.exports={patchCore,patchHome,patchHTML,run};
if(require.main===module){if(!process.argv[2])throw Error('Output dir required');run(process.argv[2])}
