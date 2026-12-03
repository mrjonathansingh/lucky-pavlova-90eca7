'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Cursed Realm candidate uses five distinct local-at-build scenes and scoped styles',()=>{
 const css=read('assets/frame-140-cursed.css'),build=read('tools/build-cursed-preview.sh');
 for(const section of ['home','discover','schedule','library','settings']){
  assert.ok(css.includes('[data-frame-section="'+section+'"]'));
  assert.ok(css.includes('frame140-curse-'+section+'.webp'));
  assert.ok(fs.existsSync(path.join(__dirname,'..','assets/frame140-curse-'+section+'.webp'))||build.includes('/'+section+'"'));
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

test('140.2 local custom artwork is byte-identical and empty card is explicitly compact',()=>{
 const crypto=require('node:crypto'),css=read('assets/frame-140-cursed.css'),js=read('assets/frame-140-cursed.js');
 for(const [id,expected] of Object.entries({home:'e13f335adbab8979d514cf3a3f815af15a1a5f555e49478623b63aff1b67b2bb',schedule:'9c6d708428f42f5973326a68c10c17eb7ad5ea47ab919a1f0622dd58e8e0135f'})){
  const b=fs.readFileSync(path.join(__dirname,'..','assets/frame140-curse-'+id+'.webp'));
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),expected);
 }
 assert.match(css,/\.frame-feature\.frame-feature-empty\{[^}]*min-height:0!important;height:auto!important/);
 assert.match(js,/label\('#frame-world-label','Cursed Realm'\)/);
});
