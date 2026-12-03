'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('140.4 Hollow Purple source unchanged; split scene applies only to Curse Discover and Search',()=>{
 const image=fs.readFileSync(path.join(__dirname,'..','assets/frame1403-hollow-purple.webp'));
 assert.equal(crypto.createHash('sha256').update(image).digest('hex'),'4b6c243216236fd6e383d0e090230054ceedcd9d09f303942da6d9dd7cca80c9');
 const css=read('assets/frame-1403-hollow-purple.css');
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="curse"]')&&(line.includes('[data-frame-section="discover"]')||line.includes('[data-frame-section="search"]')));
 assert.doesNotMatch(css,/#details|\.frame-feature|nav\.bottom/);
 assert.match(css,/frame1404-curse-dual\.webp/);
 const build=read('tools/build-cursed-preview.sh');
 assert.match(build,/frame140-curse-discover\.webp/);
 assert.match(build,/frame1403-hollow-purple\.webp/);
 assert.match(build,/frame1404-curse-dual\.webp/);
 assert.match(read('index.html'),/frame-1403-hollow-purple\.css\?v=1404/);
});
