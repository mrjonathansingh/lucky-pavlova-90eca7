'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('142 immersion prototype stays leaf-scoped, existing control surfaces, no remote artwork or new behavior',()=>{
 const css=read('assets/frame-142-village-immersion.css'),build=read('tools/build-hidden-village-preview.sh');
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="leaf"]')&&line.includes('[data-frame139-theme="leaf"]')&&line.includes('[data-frame136-world="leaf"]'));
 for(const selector of ['.frame-landing-heading','.frame-feature-button','.frame-home-metrics','.frame135-profile','.frame135-row','nav.bottom'])assert.ok(css.includes(selector));
 assert.match(css,/prefers-reduced-motion/);
 assert.doesNotMatch(build,/https?:\/\/|curl|npm install/);
 for(const [source,hash] of [['frame1421-konoha.webp','d0ea78c11eba665fc75fb9a1434f0fffe61d4417480a6e9160ace9c48592466d'],['frame139-leaf-schedule.webp','ee1452ea95b6b12fbd631a0f1d10d6a199169a6e42c6d9984e65821549f79471']]){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..','assets',source))).digest('hex'),hash);assert.ok(build.includes(hash))}
 assert.match(read('index.html'),/frame-142-village-immersion\.css\?v=142/);
});
