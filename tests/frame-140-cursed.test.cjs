'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Cursed Realm candidate uses five distinct local-at-build scenes and scoped styles',()=>{
 const css=read('assets/frame-140-cursed.css'),build=read('tools/build-cursed-preview.sh');
 for(const section of ['home','discover','schedule','library','settings']){
  assert.ok(css.includes('[data-frame-section="'+section+'"]'));
  assert.ok(css.includes('frame140-curse-'+section+'.webp'));
  assert.ok(build.includes('"/$'+section+'"')||build.includes('/'+section+'"'));
 }
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="curse"]'));
 assert.match(css,/pointer-events:none!important/);
 assert.doesNotMatch(css,/blur\(/);
 assert.ok(read('index.html').includes('frame-140-cursed.css'));
 assert.ok(read('tools/build-frame-preview.sh').includes('bash tools/build-cursed-preview.sh'));
});

test('140.1 Home order is reversible, and trending is compact with real controls retained',()=>{
 const css=read('assets/frame-140-cursed.css'),js=read('assets/frame-140-cursed.js');
 assert.match(js,/body\.dataset\.frameUniverse==='curse'/);
 assert.match(js,/home\.after\(trend\)/);
 assert.match(js,/home\.before\(trend\)/);
 assert.match(js,/frame:world-changed.*restore.*true/);
 assert.doesNotMatch(js,/localStorage|fetch\(/);
 assert.match(css,/\.frame-trending-synopsis p\{[^}]*-webkit-line-clamp:2/);
 assert.match(read('index.html'),/frame-140-cursed\.js/);
});
