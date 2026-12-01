'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const D=require('../assets/frame-124-data.js');
const UI=fs.readFileSync(path.join(__dirname,'../assets/frame-124-ui.js'),'utf8');
const CSS=fs.readFileSync(path.join(__dirname,'../assets/frame-124.css'),'utf8');
test('FRAME 125 exposes five tap targets for a simple rating, not ten tiny stars',()=>{
 assert.match(UI,/Array\.from\(\{length:5\}/);
 assert.match(UI,/const score=\(i\+1\)\*2/);
 assert.match(UI,/data-hunter="star"/);
 assert.match(UI,/data-score=/);
 assert.match(UI,/aria-label=/);
 assert.match(UI,/aria-pressed=/);
 assert.match(UI,/case 'star':\{/);
});
test('quick stars save 2/4/6/8/10 and do not modify previously saved odd ratings',()=>{
 const s=D.newState();
 const key='my-anime';
 D.rate(s,'series',key,7);
 assert.equal(s.seriesRatings[key],7);
 const options=Array.from({length:5},(_,i)=>(i+1)*2);
 assert.deepEqual(options,[2,4,6,8,10]);
 assert.equal(options.includes(s.seriesRatings[key]),false);
 // The UI only calls D.rate when a button is clicked, never when it renders.
 assert.match(UI,/const previous=groupRating\(g\)/);
 assert.match(UI,/const next=previous===score\?0:score/);
 assert.match(UI,/D\.rate\(state,'series',g\.key,next\)/);
 assert.equal(s.seriesRatings[key],7);
});
test('four simple stats; confusing missing-genres and zero-activity tiles are gone',()=>{
 const match=UI.match(/statsEl\.innerHTML=([\s\S]*?);\n}/);
 assert.ok(match,'renderStats must assign HTML');
 assert.equal((match[1].match(/stat\(/g)||[]).length,4);
 for(const label of ["'Anime'","'Completed'","'Episodes watched'","'Watch time'"])
  assert.ok(match[1].includes(label),label);
 assert.ok(!match[1].includes('Favorite genres'));
 assert.ok(!match[1].includes('Recent episodes'));
});
test('styles keep stars large enough for fingers, preserve responsive design',()=>{
 assert.match(CSS,/.frame125-stars .frame125-star\{/);
 assert.match(CSS,/min-height:39px/);
 assert.match(CSS,/\.frame125-star\.half/);
 assert.match(CSS,/@media\(max-width:430px\)/);
});
test('feature updates keep the separate Hunter data key and original watchlist key',()=>{
 assert.equal(D.KEY,'frame124_hunter_v1');
 assert.equal(D.SNAPSHOT_KEY,'frame124_watch_snapshot_v1');
 assert.ok(UI.includes("const STORAGE=window.localStorage,LIBRARY_KEY='frame_fresh_library_v1'"));
 assert.ok(!UI.includes("STORAGE.setItem(LIBRARY_KEY"));
 const s=D.newState();
 D.rate(s,'series','demo',9);
 assert.equal(s.seriesRatings.demo,9);
});


test('optional statistics do not add extra main dashboard tiles',()=>{
 assert.match(UI,/data-hunter="stats"/);
 assert.match(UI,/function showStats\(/);
 assert.match(UI,/Top genres in your saved library/);
 assert.match(UI,/Last 7 days/);
});
test('weekly activity uses seven local calendar days and separate first and rewatch counts',()=>{
 const source=UI.slice(UI.indexOf('function recentActivity('),UI.indexOf('function showStats('));
 const recent=new Function('D',source+';return recentActivity;')(D);
 const days=recent({'2026-11-25':{first:2,rewatch:3},'2026-12-01':{first:4,rewatch:1},'2026-11-24':{first:99}},new Date(2026,11,1,12));
 assert.equal(days.length,7);
 assert.equal(days[0].key,'2026-11-25');
 assert.equal(days[6].key,'2026-12-01');
 assert.equal(days.reduce((n,d)=>n+d.first+d.rewatch,0),10);
});
test('rating tap updates the existing star nodes, including half stars and clearing',()=>{
 const source=UI.slice(UI.indexOf('function syncRatingCard('),UI.indexOf('function renderShelves('));
 const sync=new Function(source+';return syncRatingCard;')();
 const stars=[2,4,6,8,10].map(score=>{const flags={},attrs={};return {dataset:{score},flags,attrs,classList:{toggle:(k,v)=>flags[k]=v},setAttribute:(k,v)=>attrs[k]=v}});
 const label={textContent:''};
 const card={querySelectorAll:()=>stars,querySelector:()=>label};
 const target={closest:()=>card};
 sync(target,{name:'Demo'},7);
 assert.equal(stars[2].flags.on,true);
 assert.equal(stars[3].flags.half,true);
 assert.equal(label.textContent,'7/10');
 sync(target,{name:'Demo'},0);
 assert.ok(stars.every(s=>!s.flags.on&&!s.flags.half));
 assert.equal(label.textContent,'Tap to rate');
 assert.match(UI,/syncRatingCard\(target,g,next\)/);
});


test('FRAME 128 cards retain open, collections and rating actions without exposing notes or rewatches',()=>{
 assert.match(UI,/class="frame127-cover" data-hunter="open"/);
 assert.match(UI,/class="frame128-bookmark/);
 assert.match(UI,/case 'shelves':showShelfEditor\(key\)/);
 assert.match(UI,/case 'edit':editGroup\(key\)/);
 assert.doesNotMatch(UI,/data-hunter-form="notes"|data-hunter="rewatch-|data-hunter="card-notes"/);
 assert.match(CSS,/\.frame128-track/);
 assert.match(CSS,/\.frame128-bookmark/);
});
test('card progress aggregates actual saved seasons and never invents a missing total',()=>{
 const source=UI.slice(UI.indexOf('function cardProgress('),UI.indexOf('function renderCards('));
 const progress=new Function(source+';return cardProgress;')();
 assert.deepEqual(progress([{watched:12,total:12},{watched:3,total:24}]),{watched:15,total:36,pct:42});
 assert.deepEqual(progress([{watched:3,total:null}]),{watched:3,total:null,pct:null});
 assert.deepEqual(progress([{watched:12,total:12}]),{watched:12,total:12,pct:100});
});


test('FRAME 129 detail artwork follows the selected anime and clears on close',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/frame-core.js'),'utf8');
 const fn=source.slice(source.indexOf('function frame129SetDetailArt('),source.indexOf("\n(()=>{'use strict'"));
 const values=new Map(),classes=new Set();
 const root={style:{getPropertyValue:k=>values.get(k)||'',setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 const set=new Function('document',fn+';return frame129SetDetailArt;')({getElementById:()=>root});
 set('https://example.com/anime-a.jpg');
 assert.ok(classes.has('frame129-has-art'));
 assert.equal(values.get('--frame129-art'),'url("https://example.com/anime-a.jpg")');
 set('https://example.com/anime-b.jpg');
 assert.match(values.get('--frame129-art'),/anime-b/);
 set('javascript:alert(1)');
 assert.equal(classes.has('frame129-has-art'),false);
 set('https://example.com/anime-c.jpg');set('');
 assert.equal(values.has('--frame129-art'),false);
 assert.match(source,/frame131ShowBanner\(selected,selected.poster\)/);
 assert.match(source,/frame131ShowBanner\(a,poster\)/);
 assert.match(CSS,/#details\.frame129-has-art:not\(\.hidden\)::before/);
});


test('FRAME 130 uses a scrolling cinematic header, full-width details and non-overlapping back control',()=>{
 const latest=CSS.slice(CSS.indexOf('/* FRAME 130'));
 assert.match(latest,/inset:0!important;width:100%!important/);
 assert.match(latest,/position:absolute;inset:0 0 auto;height:/);
 assert.match(latest,/#details #close-details\{\s*position:relative!important;top:auto!important/);
 assert.match(latest,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(latest,/grid-template-columns:1fr/);
 assert.match(latest,/\.frame-episode\.watched \.frame-episode-check\{\s*color:#f8f1ff!important;background:#59319a/);
 assert.match(latest,/\.frame-episode \.frame-episode-thumb img\{opacity:1!important;filter:none!important\}/);
});


test('FRAME 131 episode-first layout preserves season management and uses actual landscape banners',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../assets/frame-core.js'),'utf8');
 const view=source.slice(source.indexOf('function renderSeries(){'),source.indexOf('const episodeCache=new Map()'));
 assert.ok(view.indexOf('frame131-title-hero')<view.indexOf('id="frame-episode-results"'));
 assert.ok(view.indexOf('id="frame-episode-results"')<view.indexOf('class="frame131-season-controls"'));
 assert.match(view,/data-series-tab="details"/);
 assert.match(view,/data-series-edit="watched"/);
 assert.match(view,/data-frame131-rate/);
 assert.match(source,/Media\('\+field\+':\$id,type:ANIME\)\{bannerImage\}/);
 assert.match(source,/generation!==frame131ArtGeneration/);
 assert.match(CSS,/frame131-landscape/);
 assert.match(CSS,/frame131-title-hero\{display:block!important/);
});


test('FRAME 132 restores the original statue on a dedicated library-only artwork layer',()=>{
 const worlds=fs.readFileSync(path.join(__dirname,'../assets/frame-105-worlds.js'),'utf8');
 const styles=fs.readFileSync(path.join(__dirname,'../assets/frame-105-worlds.css'),'utf8');
 const latest=styles.slice(styles.indexOf('/* FRAME 132'));
 assert.match(worlds,/vaultArt\.className='frame132-vault-art'/);
 assert.match(worlds,/app\.prepend\(vaultArt\)/);
 assert.match(latest,/\.frame132-vault-art\{display:none!important\}/);
 assert.match(latest,/body\[data-frame-section="library"\] \.app>\.frame132-vault-art/);
 assert.match(latest,/frame-114-statue\.webp\?v=132/);
 assert.match(latest,/z-index:0!important;pointer-events:none!important/);
 assert.ok(fs.statSync(path.join(__dirname,'../assets/frame-114-statue.webp')).size>1000);
});
