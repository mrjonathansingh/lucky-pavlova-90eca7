'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('142.1 uses locally verified full-width Konoha panorama and only Home selectors',()=>{
 const css=read('assets/frame-1421-konoha-panorama.css'),build=read('tools/build-hidden-village-preview.sh');
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="leaf"]')&&line.includes('[data-frame-section="home"]'));
 const b=fs.readFileSync(path.join(__dirname,'..','assets/frame1421-konoha.webp'));
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),'d0ea78c11eba665fc75fb9a1434f0fffe61d4417480a6e9160ace9c48592466d');
 assert.ok(build.includes('d0ea78c11eba665fc75fb9a1434f0fffe61d4417480a6e9160ace9c48592466d'));assert.match(css,/width:100%!important/);assert.match(css,/background-size:100% 100%,100% 100%,cover!important/);assert.match(css,/background:transparent!important;border:0!important/);
 assert.doesNotMatch(css,/frame139-leaf-home\.webp|backdrop-filter|blur\(/);
 assert.match(read('index.html'),/frame-1421-konoha-panorama\.css\?v=1421/);
});
