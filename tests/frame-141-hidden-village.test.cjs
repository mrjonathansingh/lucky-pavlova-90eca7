'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Hidden Village five separate scenes and scoped presentation preserve frozen worlds',()=>{
 const css=read('assets/frame-141-hidden-village.css'),js=read('assets/frame-141-hidden-village.js'),build=read('tools/build-hidden-village-preview.sh');
 for(const section of ['home','discover','schedule','library','settings']){
  assert.ok(css.includes('[data-frame-section="'+section+'"]'));
  assert.ok(css.includes('frame141-leaf-'+section+'.webp'));
  assert.ok(section==='library'?build.includes('frame141-leaf-library.webp'):build.includes('/'+section+'"'));
 }
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="leaf"]')&&!line.includes('[data-frame-universe="curse"]'));
 assert.match(js,/body\.dataset\.frameUniverse==='leaf'/);
 assert.doesNotMatch(js,/localStorage|fetch\(/);
 assert.ok(read('index.html').includes('frame-141-hidden-village.js'));
 assert.ok(read('tools/build-frame-preview.sh').includes('bash tools/build-hidden-village-preview.sh'));
});

test('141.1 high quality native-size artwork and leaf-only framing',()=>{const build=read('tools/build-hidden-village-preview.sh'),css=read('assets/frame-141-hidden-village.css');assert.match(build,/frame1412-akatsuki\.webp/);assert.match(build,/p3187108_e_h10_aa\.jpg/);assert.match(build,/width:2560,withoutEnlargement:true/);assert.match(build,/quality:94/);assert.match(css,/141\.1/);assert.match(css,/background-size:100% 100%,100% 100%,100% auto!important/);});

test('141.2 uses the exact approved local red-moon Akatsuki image',()=>{const crypto=require('node:crypto');const b=fs.readFileSync(path.join(__dirname,'..','assets/frame1412-akatsuki.webp'));assert.equal(crypto.createHash('sha256').update(b).digest('hex'),'7cfc5f6f335f36346814ccd292a07894e03020c2ea892d0317cc0214ed39b42f');assert.match(read('tools/build-hidden-village-preview.sh'),/fs\.writeFileSync\('frame-preview-output\/assets\/frame141-leaf-library\.webp',approved\)/);assert.doesNotMatch(read('tools/build-hidden-village-preview.sh'),/920073\.png/);});

test('141.3 replaces the two rejected art sources without touching other page scenes',()=>{const build=read('tools/build-hidden-village-preview.sh'),css=read('assets/frame-141-hidden-village.css');assert.match(build,/605\/605599\.jpg/);assert.match(build,/p3187108_e_h10_aa\.jpg/);assert.doesNotMatch(build,/692311F0E97290C1D8CB542F2404D361EF8D6CF6|3-naruto-kakashi-sensei-eating-ichiraku-ramen/);for(const line of css.slice(css.indexOf('/* 141.3:')).split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-section="discover"]')||line.includes('[data-frame-section="search"]')||line.includes('[data-frame-section="settings"]'));});
