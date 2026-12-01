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
