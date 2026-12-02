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
 assert.match(js,/frame-114-statue\.webp/);assert.match(js,/const cinematicArt=Object\.freeze/);assert.doesNotMatch(js,/fetch\(/);
 assert.match(css,/not\(\[data-frame-universe="shadow"\]\)\[data-frame-section\]:not\(\[data-frame-section="settings"\]\)/);
 assert.doesNotMatch(js,/frame_fresh_library_v1|localStorage\.clear/);
 assert.match(read('assets/frame-139-eclipse.svg'),/<svg/);
});

test('cinematic alternate-world art is applied on each primary section, not on Shadow',()=>{
 const css=read('assets/frame-136-worlds.css'),js=read('assets/frame-136-worlds.js');
 const block=css.split('/* FRAME 139.2')[1];
 for(const section of ['home','discover','schedule','library','settings'])assert.ok(block.includes('not([data-frame-universe="shadow"])[data-frame-section="'+section+'"]'));
 assert.match(block,/--frame139-cinematic/);assert.match(block,/frame135-heading/);assert.match(block,/frame-landing-heading/);
 assert.match(js,/removeProperty\('--frame139-cinematic'\)/);
 assert.doesNotMatch(js,/fetch\(/);
 for(const id of ['shadow','leaf','voyage','blade','curse','walls','classic'])assert.ok(js.includes('"'+id+'":'));
});
