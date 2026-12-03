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
