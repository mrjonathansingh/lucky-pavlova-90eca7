'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Hidden Village five separate scenes and scoped presentation preserve frozen worlds',()=>{
 const css=read('assets/frame-141-hidden-village.css'),js=read('assets/frame-141-hidden-village.js'),build=read('tools/build-hidden-village-preview.sh');
 for(const section of ['home','discover','schedule','library','settings']){
  assert.ok(css.includes('[data-frame-section="'+section+'"]'));
  assert.ok(css.includes('frame141-leaf-'+section+'.webp'));
  assert.ok(build.includes('/'+section+'"'));
 }
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="leaf"]')&&!line.includes('[data-frame-universe="curse"]'));
 assert.match(js,/body\.dataset\.frameUniverse==='leaf'/);
 assert.doesNotMatch(js,/localStorage|fetch\(/);
 assert.ok(read('index.html').includes('frame-141-hidden-village.js'));
 assert.ok(read('tools/build-frame-preview.sh').includes('bash tools/build-hidden-village-preview.sh'));
});

test('141.1 high quality native-size artwork and leaf-only framing',()=>{const build=read('tools/build-hidden-village-preview.sh'),css=read('assets/frame-141-hidden-village.css');assert.match(build,/920073\.png/);assert.match(build,/3-naruto-kakashi-sensei-eating-ichiraku-ramen/);assert.match(build,/width:2560,withoutEnlargement:true/);assert.match(build,/quality:94/);assert.match(css,/141\.1/);assert.match(css,/background-size:100% 100%,100% 100%,100% auto!important/);});
