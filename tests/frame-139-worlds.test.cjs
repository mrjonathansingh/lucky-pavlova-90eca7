'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('139 world picker has all seven descriptions and an accessible selection state',()=>{
 const js=read('assets/frame-136-worlds.js'),css=read('assets/frame-136-worlds.css');
 for(const id of ['shadow','leaf','voyage','blade','curse','walls','classic'])assert.ok(js.includes(id+':'));
 assert.match(js,/aria-modal','true'/);assert.match(js,/frame139-current/);
 assert.match(css,/\.frame139-worlds \.frame-universe-options\{display:grid!important;grid-template-columns:minmax\(0,1fr\)/);
 assert.match(css,/button\.active \.frame139-current/);
});
test('139 art remains scoped to alternate worlds and never changes saved data or Shadow section art',()=>{
 const js=read('assets/frame-136-worlds.js'),css=read('assets/frame-136-worlds.css');
 assert.match(js,/setArt\(body,id==='shadow'\|\|id==='classic'\?'':artFor\(id\)\)/);
 assert.match(js,/frame-114-statue\.webp/);assert.match(js,/banner:valid\(m\?\.bannerImage\)/);
 assert.match(css,/not\(\[data-frame-universe="shadow"\]\)\[data-frame-section\]:not\(\[data-frame-section="settings"\]\)/);
 assert.doesNotMatch(js,/frame_fresh_library_v1|localStorage\.clear/);
 assert.match(read('assets/frame-139-eclipse.svg'),/<svg/);
});
