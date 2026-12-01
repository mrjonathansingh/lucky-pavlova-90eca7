/* FRAME 124 — Hunter Command Center. Separate data and non-destructive UI. */
(()=>{
'use strict';
const D=window.Frame124Data,lib=document.getElementById('library');
if(!D||!lib)return;
const STORAGE=window.localStorage,LIBRARY_KEY='frame_fresh_library_v1',state=D.load(STORAGE);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const readLibrary=()=>{try{const a=JSON.parse(STORAGE.getItem(LIBRARY_KEY)||'[]');return Array.isArray(a)?a:[]}catch{return []}};
const cacheCatalog=()=>{
 const found=new Map();
 for(const mode of ['discover','popular','crunchyroll']){
  try{const data=JSON.parse(STORAGE.getItem('frame119_catalog_'+mode)||'null');
   for(const item of data?.items||[])found.set(String(item.mal_id??item.id),item);
  }catch{}
 }
 return Array.from(found.values());
};
const groups=()=>D.groups(readLibrary(),window.frameGetSeriesGroups?.());
let groupList=[],shelfSelected='all',picked=null,updating=false,visibleNotes=new Set(),modal=null;
const shell=lib.querySelector('.frame101-library-shell')||lib.querySelector('.library-head');
if(!shell)return;
const panel=document.createElement('section');
panel.id='frame124-command';panel.className='frame124-command';
panel.setAttribute('aria-label','Hunter Command Center');
panel.innerHTML=
 '<header class="frame124-head"><div><small>✦ YOUR ANIME COLLECTION · FRAME 127</small><h2>My Anime</h2><p>Tap the stars to rate anime. Save notes, make collections, and track rewatches whenever you want.</p></div>'+
 '<button type="button" data-hunter="random" class="frame124-primary">✦ Pick for me</button></header>'+
 '<div class="frame124-stat-grid" id="frame124-stats" aria-live="polite"></div>'+
 '<button type="button" class="frame126-more-stats" data-hunter="stats">More stats →</button>'+
 '<div class="frame124-tabhead"><div><h3>My collections</h3><p>Build your own shelves and organize entire anime series.</p></div><form id="frame124-shelf-form"><input name="shelf" maxlength="36" minlength="2" placeholder="New shelf name…" aria-label="New shelf name" required><button type="submit">+ Create shelf</button></form></div>'+
 '<div class="frame124-shelf-list" id="frame124-shelves" role="group" aria-label="Filter collections"></div>'+
 '<div class="frame124-subhead"><h3 id="frame124-list-title">Your anime</h3><span id="frame124-list-count"></span></div>'+
 '<div id="frame124-series" class="frame124-series-grid"></div>'+
 '<p class="frame124-privacy">🔒 Notes and ratings stay in your browser/app storage unless you export a backup. They are not encrypted. Spoiler notes are masked until opened. Rewatch counters never alter first-watch progress.</p>';
shell.after(panel);
const statsEl=panel.querySelector('#frame124-stats'),shelvesEl=panel.querySelector('#frame124-shelves');
const cardsEl=panel.querySelector('#frame124-series'),counter=panel.querySelector('#frame124-list-count');
const titleEl=panel.querySelector('#frame124-list-title');
const stat=(value,label,tip='')=>'<div class="frame124-stat"><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span>'+(tip?'<small>'+esc(tip)+'</small>':'')+'</div>';
function notify(message){
 const t=document.getElementById('toast');
 if(t){t.textContent=message;t.classList.remove('hidden');clearTimeout(notify.timer);
 notify.timer=setTimeout(()=>t.classList.add('hidden'),3100)}
}
function save(message){
 if(!D.persist(STORAGE,state)){notify('Could not save Hunter data. Check storage.');return false}
 if(message)notify(message);render();return true;
}
function findGroup(key){return groupList.find(g=>g.key===key)}
function groupRating(g){return state.seriesRatings[g.key]||0}
function averageSeason(g){
 const ratings=g.items.map(e=>state.seasonRatings[String(e.id)]).filter(Number.isFinite);
 return ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1):'—';
}
function shelfCount(shelf){return shelf.seriesIds.filter(id=>groupList.some(g=>g.key===id)).length}
function renderStats(){
 const sum=D.statistics(readLibrary(),state,groupList,cacheCatalog());
 statsEl.innerHTML=stat(sum.series,'Anime')+
 stat(sum.completedSeasons,'Completed')+
 stat(sum.watchedEpisodes,'Episodes watched')+
 stat(sum.estimatedHours+'h','Watch time','Estimate · 24 min per episode');
}
function recentActivity(activity,now){
 const result=[];
 for(let offset=6;offset>=0;offset--){
  const date=new Date(now);date.setDate(date.getDate()-offset);
  const key=D.dayKey(date),entry=activity[key]||{};
  result.push({key,label:date.toLocaleDateString(undefined,{weekday:'short'}),first:Number(entry.first)||0,rewatch:Number(entry.rewatch)||0});
 }
 return result;
}
function showStats(){
 const sum=D.statistics(readLibrary(),state,groupList,cacheCatalog());
 const days=recentActivity(state.activity,new Date());
 const recent=days.reduce((n,d)=>n+d.first+d.rewatch,0);
 const max=Math.max(1,...days.map(d=>d.first+d.rewatch));
 openModal('<h2>My anime stats</h2><div class="frame124-two">'+
 '<div class="frame124-mini-stat"><span>Anime completed</span><strong>'+sum.completedSeries+'</strong></div>'+
 '<div class="frame124-mini-stat"><span>Seasons completed</span><strong>'+sum.completedSeasons+'</strong></div>'+
 '<div class="frame124-mini-stat"><span>Rewatches completed</span><strong>'+sum.rewatchPasses+'</strong></div>'+
 '<div class="frame124-mini-stat"><span>Average personal rating</span><strong>'+esc(sum.averageRating===null?'Not rated':sum.averageRating+'/10')+'</strong></div></div>'+
 '<div class="frame124-rewatch"><h3>Top genres in your saved library</h3>'+
 (sum.topGenres.length?'<div class="frame126-genres">'+sum.topGenres.map(g=>'<span>'+esc(g.name)+' · '+g.count+'</span>').join('')+'</div><small>Based on '+sum.genreTagged+' saved seasons with genre data.</small>':'<p>Genre information is not available yet.</p>')+'</div>'+
 '<div class="frame124-rewatch"><h3>Last 7 days · '+recent+' episodes logged</h3>'+
 '<div class="frame126-activity">'+days.map(d=>'<div><span>'+esc(d.label)+'</span><div class="frame126-track"><i style="width:'+Math.round((d.first+d.rewatch)/max*100)+'%"></i></div><strong>'+(d.first+d.rewatch)+'</strong></div>').join('')+'</div>'+
 '<small>Includes first-watch progress and rewatch episodes logged since activity tracking was introduced. Progress edits may affect this count.</small></div>'+
 '<button type="button" class="frame124-primary" data-hunter="close">Done</button>');
}
function syncRatingCard(target,g,score){
 const card=target.closest('.frame124-series');
 if(!card)return;
 for(const star of card.querySelectorAll('[data-hunter="star"]')){
  const value=Number(star.dataset.score);
  star.classList.toggle('on',score>=value);
  star.classList.toggle('half',score===value-1);
  star.setAttribute('aria-pressed',String(score===value));
  star.setAttribute('aria-label',score===value?'Remove rating for '+g.name:'Rate '+g.name+' '+value+' out of 10');
 }
 const label=card.querySelector('.frame125-score');
 if(label)label.textContent=score?score+'/10':'Tap to rate';
}
function renderShelves(){
 const entries=[{id:'all',name:'All anime',count:groupList.length},...state.shelves.map(s=>({id:s.id,name:s.name,count:shelfCount(s)}))];
 if(shelfSelected!=='all'&&!state.shelves.some(s=>s.id===shelfSelected))shelfSelected='all';
 shelvesEl.innerHTML=entries.map(s=>'<button type="button" data-hunter-shelf="'+esc(s.id)+'"'+
  ' aria-pressed="'+String(s.id===shelfSelected)+'" class="'+(s.id===shelfSelected?'on':'')+'">'+esc(s.name)+
  ' <span>'+s.count+'</span></button>').join('');
 const active=state.shelves.find(s=>s.id===shelfSelected);
 titleEl.textContent=active?.name||'Your anime';
 const existingControls=panel.querySelector('.frame124-shelf-tools');
 existingControls?.remove();
 if(active){
  const actions=document.createElement('div');actions.className='frame124-shelf-tools';
  actions.innerHTML='<button type="button" data-hunter="rename-shelf">Rename shelf</button><button type="button" data-hunter="delete-shelf">Delete shelf</button>';
  panel.querySelector('.frame124-subhead').append(actions);
 }
}
function renderCards(){
 const shelf=state.shelves.find(s=>s.id===shelfSelected);
 const list=shelf?groupList.filter(g=>shelf.seriesIds.includes(g.key)):groupList;
 counter.textContent=list.length+' series';
 if(!list.length){
  cardsEl.innerHTML='<div class="frame124-empty">'+(shelf?'This shelf is empty. Open a saved anime below and add it to this shelf.':'Save an anime in Discover to start personalizing your archive.')+'</div>';
  return;
 }
 cardsEl.innerHTML=list.map(g=>{
  const a=g.items.find(x=>x.poster)||g.items[0],image=/^https:\/\//i.test(a.poster||'')?a.poster:'';
  const sr=groupRating(g);
  const notes=g.items.filter(x=>state.seasonNotes[String(x.id)]).length+(state.seriesNotes[g.key]?1:0);
  const rw=g.items.reduce((n,x)=>n+(state.rewatches[String(x.id)]?.completed||0),0);
  const entries=g.items.filter(x=>x.status==='Plan to Watch').length;
  return '<article class="frame124-series" data-hunter-key="'+esc(g.key)+'">'+
   '<button type="button" class="frame127-cover" data-hunter="open" data-key="'+esc(g.key)+'" aria-label="Open '+esc(g.name)+'">'+
   (image?'<img loading="lazy" decoding="async" src="'+esc(image)+'" alt="" referrerpolicy="no-referrer">':'<span class="frame124-poster-placeholder" aria-hidden="true">✦</span>')+
   '<span class="frame127-cover-shade" aria-hidden="true"></span></button>'+
   '<div class="frame124-series-copy"><div class="frame127-title-block"><strong title="'+esc(g.name)+'">'+esc(g.name)+'</strong><small>'+g.items.length+' '+(g.items.length===1?'season':'seasons')+
   (entries?' · '+entries+' to watch':'')+'</small></div>'+
   '<div class="frame125-rating"><div class="frame125-stars" role="group" aria-label="Rate '+esc(g.name)+'">'+
   Array.from({length:5},(_,i)=>{
    const score=(i+1)*2,active=sr>=score,half=sr===score-1;
    return '<button type="button" class="frame125-star'+(active?' on':'')+(half?' half':'')+
     '" data-hunter="star" data-key="'+esc(g.key)+'" data-score="'+score+
     '" aria-label="'+esc(sr===score?'Remove rating for '+g.name:'Rate '+g.name+' '+score+' out of 10')+
     '" aria-pressed="'+String(sr===score)+'" title="'+esc('Rate '+score+' out of 10')+'">★</button>';
   }).join('')+'</div>'+
   '<span class="frame125-score">'+(sr?sr+'/10':'Tap to rate')+'</span></div>'+
   '<div class="frame127-card-footer"><button type="button" class="frame127-open" data-hunter="open" data-key="'+esc(g.key)+'">Open <span aria-hidden="true">→</span></button>'+
   '<button type="button" class="frame127-more" data-hunter="more" data-key="'+esc(g.key)+'" aria-label="More options for '+esc(g.name)+(notes?' · '+notes+' private notes':'')+(rw?' · '+rw+' rewatches':'')+'" title="Notes, rewatches and collections"><span aria-hidden="true">⋯</span></button></div></div></article>';
 }).join('');
}
function render(){
 if(updating||lib.classList.contains('hidden'))return;
 updating=true;
 try{groupList=groups();renderStats();renderShelves();renderCards()}finally{updating=false}
}
function readStateAfterStorageChange(){
 const latest=D.load(STORAGE);
 for(const key of ['seriesRatings','seasonRatings','seriesNotes','seasonNotes','shelves','rewatches','activity'])
  state[key]=latest[key];
 render();
}
function openInLibrary(key){
 closeModal();
 shelfSelected='all';
 if(!lib.classList.contains('hidden')){const f=document.getElementById('filter');if(f&&f.value!=='All'){f.value='All';f.dispatchEvent(new Event('change',{bubbles:true}))}}
 const g=findGroup(key);
 if(!g)return;
 const card=Array.from(document.querySelectorAll('#saved [data-group]')).find(x=>x.dataset.group===g.key);
 if(card){card.scrollIntoView({block:'center',behavior:'smooth'});
  card.querySelector('[data-action="open-series"]')?.click();
 }else{notify('Find this series in My List to open its episodes.')}
}
function openModal(html){
 closeModal();
 modal=document.createElement('div');modal.className='frame124-backdrop';modal.setAttribute('role','presentation');
 modal.innerHTML='<section class="frame124-dialog" role="dialog" aria-modal="true" aria-label="Hunter collection editor">'+
 '<div class="frame124-dialog-close"><span>HUNTER RECORD</span><button type="button" data-hunter="close" aria-label="Close">×</button></div>'+html+'</section>';
 document.body.append(modal);document.body.classList.add('frame124-dialog-open');
 modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});
 modal.querySelector('button')?.focus();
}
function closeModal(){modal?.remove();modal=null;document.body.classList.remove('frame124-dialog-open')}
function options(items,selected){return items.map(x=>'<option value="'+esc(String(x.value))+'"'+(String(x.value)===String(selected)?' selected':'')+'>'+esc(x.label)+'</option>').join('')}
function ratingOptions(selected){return options([{value:0,label:'Not rated'},...Array.from({length:10},(_,i)=>({value:i+1,label:(i+1)+'/10'}))],selected)}
function editGroup(key,seasonId,visible=false){
 const g=findGroup(key);if(!g)return;
 const entry=g.items.find(x=>String(x.id)===String(seasonId))||g.items[0],id=String(entry.id);
 const note=state.seasonNotes[id]||null,seriesNote=state.seriesNotes[g.key]||null;
 const r=state.rewatches[id]||{completed:0,current:0,active:false};
 const total=Number(entry.total)||0;
 openModal('<h2>'+esc(g.name)+'</h2><p class="frame124-modal-lede">Ratings and notes are personal. Each season has its own score and independent rewatch counter.</p>'+
 '<div class="frame124-two"><label>Series rating<select data-hunter-field="series-score">'+ratingOptions(groupRating(g))+'</select></label>'+
 '<label>Season<select data-hunter-field="season">'+options(g.items.map(a=>({value:a.id,label:a.title||'Season'})),id)+'</select></label></div>'+
 '<div class="frame124-two"><label>Season rating<select data-hunter-field="season-score">'+ratingOptions(state.seasonRatings[id]||0)+'</select></label>'+
 '<div class="frame124-mini-stat"><span>First-watch progress (unchanged)</span><strong>'+esc(entry.watched||0)+' / '+esc(total||'—')+'</strong></div></div>'+
 '<form data-hunter-form="notes"><h3>🔒 Private notes</h3>'+
 '<label>Series review / thoughts<textarea data-hunter-field="series-note" maxlength="4000" rows="3" placeholder="Your spoiler-free or spoiler-tagged thoughts…">'+
 (seriesNote?.spoiler&&!visible?'':esc(seriesNote?.text||''))+'</textarea></label>'+
 (seriesNote?.spoiler&&!visible?'<button type="button" data-hunter="reveal-series">Reveal saved spoiler note</button>':'')+
 '<label class="frame124-checkbox"><input type="checkbox" data-hunter-field="series-spoiler"'+(seriesNote?.spoiler?' checked':'')+'> Contains spoilers — mask when reopening</label>'+
 '<label>Season thoughts<textarea data-hunter-field="season-note" maxlength="4000" rows="3" placeholder="Your personal season review…">'+
 (note?.spoiler&&!visible?'':esc(note?.text||''))+'</textarea></label>'+
 (note?.spoiler&&!visible?'<button type="button" data-hunter="reveal-season">Reveal saved spoiler note</button>':'')+
 '<label class="frame124-checkbox"><input type="checkbox" data-hunter-field="season-spoiler"'+(note?.spoiler?' checked':'')+'> Contains spoilers — mask when reopening</label>'+
 '<div class="frame124-dialog-actions"><button type="submit" class="frame124-primary">Save private notes</button></div></form>'+
 '<div class="frame124-rewatch"><h3>↻ Independent rewatch tracker</h3>'+
 '<p>'+r.completed+' completed rewatch '+(r.completed===1?'pass':'passes')+
 (r.active?' · Episode '+r.current+(total?'/'+total:'')+' in current pass':' · No active rewatch')+'</p>'+
 '<div class="frame124-dialog-actions">'+(!r.active?'<button type="button" data-hunter="rewatch-start">Start a rewatch</button>':
 '<button type="button" data-hunter="rewatch-minus">− Episode</button><button type="button" data-hunter="rewatch-plus">+ Episode</button>'+
 '<button type="button" data-hunter="rewatch-finish">Complete pass</button><button type="button" data-hunter="rewatch-cancel">Cancel pass</button>')+
 '</div><small>Rewatches never change your original episode or completion status.</small></div>');
 modal.dataset.group=key;modal.dataset.season=id;
}
function showCardOptions(key){
 const g=findGroup(key);if(!g)return;
 const notes=g.items.filter(x=>state.seasonNotes[String(x.id)]).length+(state.seriesNotes[g.key]?1:0);
 const rw=g.items.reduce((n,x)=>n+(state.rewatches[String(x.id)]?.completed||0),0);
 openModal('<h2>'+esc(g.name)+'</h2><div class="frame127-option-list">'+
 '<button type="button" data-hunter="card-notes"><span class="frame127-option-icon" aria-hidden="true">✎</span><span><strong>Ratings, notes &amp; rewatch</strong><small>'+ (notes||rw?notes+' private notes · '+rw+' completed rewatches':'Edit ratings, write private notes or track a rewatch')+'</small></span><span aria-hidden="true">›</span></button>'+
 '<button type="button" data-hunter="card-shelves"><span class="frame127-option-icon" aria-hidden="true">＋</span><span><strong>My collections</strong><small>Add or remove this anime from your shelves</small></span><span aria-hidden="true">›</span></button></div>');
 modal.dataset.group=key;
}
function showShelfEditor(key){
 const g=findGroup(key);if(!g)return;
 openModal('<h2>Organize '+esc(g.name)+'</h2><p class="frame124-modal-lede">Add or remove this complete anime series from custom shelves.</p>'+
 '<div class="frame124-shelf-picker">'+(state.shelves.length?
 state.shelves.map(s=>'<label><input type="checkbox" data-hunter-shelf-member="'+esc(s.id)+'"'+
 (s.seriesIds.includes(g.key)?' checked':'')+'> '+esc(s.name)+'</label>').join(''):
 '<p>No shelves yet. Create one in the Hunter Command Center.</p>')+'</div>'+
 '<button type="button" class="frame124-primary" data-hunter="close">Done</button>');
 modal.dataset.group=key;
}
function showRandom(){
 const candidates=D.planCandidates(readLibrary(),groupList);
 const pick=D.randomPick(candidates);
 if(!pick){notify('Your Plan to Watch list is empty. Save anime to pick from.');return}
 picked=pick.key;
 openModal('<div class="frame124-random-burst">✦</div><h2>Your next anime has been summoned</h2>'+
 '<p class="frame124-random-name">'+esc(pick.name)+'</p><p>Picked from '+candidates.length+' anime with at least one Plan to Watch season.</p>'+
 '<div class="frame124-dialog-actions"><button type="button" data-hunter="reroll">↻ Another pick</button>'+
 '<button type="button" data-hunter="pick-open" class="frame124-primary">Open in My List</button></div>');
}
function createShelfFromForm(form){
 const field=form.elements.namedItem('shelf'),shelf=D.createShelf(state,field?.value);
 if(!shelf){notify('Choose a unique shelf name (2–36 characters).');return}
 if(save('Collection shelf created')){shelfSelected=shelf.id;form.reset();render()}
}
panel.addEventListener('submit',e=>{
 if(e.target.id!=='frame124-shelf-form')return;
 e.preventDefault();createShelfFromForm(e.target);
});
panel.addEventListener('click',e=>{
 const shelf=e.target.closest('[data-hunter-shelf]');
 if(shelf){shelfSelected=shelf.dataset.hunterShelf;render();return}
 const target=e.target.closest('[data-hunter]');if(!target)return;
 const key=target.dataset.key;
 switch(target.dataset.hunter){
 case 'star':{
  const g=findGroup(key);
  const score=Number(target.dataset.score);
  if(!g||![2,4,6,8,10].includes(score))break;
  const previous=groupRating(g);
  const next=previous===score?0:score;
  if(!D.rate(state,'series',g.key,next))break;
  if(D.persist(STORAGE,state)){
   syncRatingCard(target,g,next);
   notify(next?'Rated '+next+'/10':'Rating removed');
  }else{
   D.rate(state,'series',g.key,previous);
   notify('Could not save rating. Please retry.');
  }
  break;
 }
 case 'more':showCardOptions(key);break;
 case 'stats':showStats();break;
 case 'random':showRandom();break;
 case 'edit':editGroup(key);break;
 case 'shelves':showShelfEditor(key);break;
 case 'open':openInLibrary(key);break;
 case 'rename-shelf':{
  const found=state.shelves.find(s=>s.id===shelfSelected);
  if(!found)return;
  const name=window.prompt('New shelf name',found.name);
  if(name===null)return;
  if(D.renameShelf(state,found.id,name))save('Shelf renamed');else notify('Name unavailable or already in use');
  break;
 }
 case 'delete-shelf':{
  const found=state.shelves.find(s=>s.id===shelfSelected);if(!found)return;
  if(!window.confirm('Delete shelf "'+found.name+'"? Your anime will remain saved.'))return;
  D.removeShelf(state,found.id);shelfSelected='all';save('Shelf deleted — no anime removed');break;
 }
 }
});
document.addEventListener('change',e=>{
 if(!modal||!modal.contains(e.target))return;
 const field=e.target.dataset.hunterField;
 const groupKey=modal.dataset.group,seasonId=modal.dataset.season;
 if(e.target.hasAttribute('data-hunter-shelf-member')){
  const s=e.target.dataset.hunterShelfMember;
  if(D.toggleShelf(state,s,groupKey))save('Collection updated');
  return;
 }
 if(field==='series-score'||field==='season-score'){
  if(D.rate(state,field==='series-score'?'series':'season',field==='series-score'?groupKey:seasonId,e.target.value)){
   if(D.persist(STORAGE,state)){notify('Rating saved');render()}else notify('Rating was not saved');
  }
 }else if(field==='season')editGroup(groupKey,e.target.value);
});
document.addEventListener('submit',e=>{
 if(!modal||!modal.contains(e.target)||e.target.dataset.hunterForm!=='notes')return;
 e.preventDefault();
 const key=modal.dataset.group,id=modal.dataset.season;
 const field=name=>modal.querySelector('[data-hunter-field="'+name+'"]');
 const series=field('series-note'),season=field('season-note');
 const originalSeries=state.seriesNotes[key],originalSeason=state.seasonNotes[id];
 const revealedSeries=!originalSeries?.spoiler||!modal.querySelector('[data-hunter="reveal-series"]');
 const revealedSeason=!originalSeason?.spoiler||!modal.querySelector('[data-hunter="reveal-season"]');
 if(revealedSeries)D.note(state,'series',key,series.value,field('series-spoiler').checked,Date.now());
 if(revealedSeason)D.note(state,'season',id,season.value,field('season-spoiler').checked,Date.now());
 if(D.persist(STORAGE,state)){notify('Private notes saved');render();closeModal()}
 else notify('Could not save notes.');
});
document.addEventListener('click',e=>{
 if(!modal||!modal.contains(e.target))return;
 const b=e.target.closest('[data-hunter]');if(!b)return;
 const action=b.dataset.hunter;
 if(action==='close'){closeModal();return}
 if(action==='card-notes'){editGroup(modal.dataset.group);return}
 if(action==='card-shelves'){showShelfEditor(modal.dataset.group);return}
 if(action==='reroll'){showRandom();return}
 if(action==='pick-open'){openInLibrary(picked);return}
 if(action==='reveal-series'||action==='reveal-season'){
  const id=action==='reveal-series'?modal.dataset.group:modal.dataset.season;
  const note=action==='reveal-series'?state.seriesNotes[id]:state.seasonNotes[id];
  const el=modal.querySelector('[data-hunter-field="'+(action==='reveal-series'?'series-note':'season-note')+'"]');
  if(note&&el){el.value=note.text;b.remove()}return;
 }
 if(!action.startsWith('rewatch-'))return;
 const key=modal.dataset.group,id=modal.dataset.season;
 const group=findGroup(key),entry=group?.items.find(x=>String(x.id)===id);
 if(!entry)return;
 if(action==='rewatch-start')D.beginRewatch(state,id);
 if(action==='rewatch-minus')D.advanceRewatch(state,id,-1,entry.total);
 if(action==='rewatch-plus'){
  const delta=D.advanceRewatch(state,id,1,entry.total);
  if(delta>0)D.recordActivity(state,'rewatch',delta,new Date());
 }
 if(action==='rewatch-finish'){
  const rec=state.rewatches[id],total=Number(entry.total);
  if(total>0&&rec?.current<total&&!window.confirm('Finish this rewatch before reaching the known episode total?'))return;
  D.finishRewatch(state,id);
 }
 if(action==='rewatch-cancel'&&window.confirm('Cancel the current rewatch? Previous completed passes remain.'))D.cancelRewatch(state,id);
 if(D.persist(STORAGE,state)){render();editGroup(key,id);notify('Rewatch tracker updated')}
 else notify('Could not save rewatch tracker');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal)closeModal()});
let scheduled=false;
function scheduleRender(){
 if(scheduled)return;
 scheduled=true;
 requestAnimationFrame(()=>{scheduled=false;render()});
}
function onLibraryUpdate(){
 const progress=D.captureProgress(STORAGE,state,readLibrary(),new Date());
 if(progress)D.persist(STORAGE,state);
 scheduleRender();
}
const original=readLibrary();
D.captureProgress(STORAGE,state,original,new Date());
window.addEventListener('frame:library-updated',onLibraryUpdate);
window.addEventListener('storage',e=>{
 if(e.key===D.KEY)readStateAfterStorageChange();
 else if(e.key===LIBRARY_KEY)onLibraryUpdate();
});
new MutationObserver(scheduleRender).observe(lib,{attributes:true,attributeFilter:['class']});
window.frame124Open=function(series){const g=groups().find(x=>x.key===series);if(g){groupList=groups();editGroup(series)}};
if(!lib.classList.contains('hidden'))scheduleRender();
})();
