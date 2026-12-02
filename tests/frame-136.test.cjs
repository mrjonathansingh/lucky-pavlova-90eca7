'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('seven worlds retain existing IDs and add three new choices',()=>{
 const source=read('assets/frame-features.js');
 const list=source.slice(source.indexOf('const choices=[',source.indexOf('/* FRAME 75')),source.indexOf('window.frame136WorldChoices=choices;'));
 for(const id of ['shadow','leaf','voyage','blade','curse','walls','classic'])assert.match(list,new RegExp("id:'"+id+"'"));
 assert.match(source,/frame_selected_universe_v1/);
 assert.match(source,/aria-pressed/);
});
test('world styling preserves Shadow and only fetches artwork on selection or delayed alternate startup',()=>{
 const js=read('assets/frame-136-worlds.js'),css=read('assets/frame-136-worlds.css');
 assert.match(css,/body\[data-frame-universe\]:not\(\[data-frame-universe="shadow"\]\)/);
 assert.match(js,/id==='shadow'\|\|id==='classic'\?'':artFor\(id\)/);
 assert.match(js,/frame-114-statue\.webp/);
 assert.match(js,/idMal_in:\$ids/);
 assert.match(js,/window\.frameCycleWorld=\(\)=>opener\.click\(\)/);
 assert.doesNotMatch(js,/frame_fresh_library_v1|localStorage\.clear/);
});
