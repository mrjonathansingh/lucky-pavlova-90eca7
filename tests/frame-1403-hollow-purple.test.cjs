'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Hollow Purple artwork is exact and restricted to the open Cursed Realm details dialog',()=>{
 const image=fs.readFileSync(path.join(__dirname,'..','assets/frame1403-hollow-purple.webp'));
 assert.equal(crypto.createHash('sha256').update(image).digest('hex'),'4b6c243216236fd6e383d0e090230054ceedcd9d09f303942da6d9dd7cca80c9');
 const css=read('assets/frame-1403-hollow-purple.css');
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="curse"]')&&line.includes('#details:not(.hidden)'));
 assert.match(css,/\.detail-head>img\{[^}]*opacity:1!important/);
 assert.match(css,/\.frame-progress-bar>div/);
 assert.doesNotMatch(css,/\.app::before|data-frame-section|\.frame-feature|nav\.bottom/);
 assert.ok(read('index.html').includes('frame-1403-hollow-purple.css'));
});
