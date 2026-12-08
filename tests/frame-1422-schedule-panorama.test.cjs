'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('142.2 full-width local Schedule artwork and native calendar controls are leaf and schedule scoped',()=>{
 const css=read('assets/frame-1422-schedule-panorama.css'),build=read('tools/build-hidden-village-preview.sh');
 for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('[data-frame-universe="leaf"]')&&line.includes('[data-frame139-theme="leaf"]')&&line.includes('[data-frame136-world="leaf"]')&&line.includes('[data-frame-section="schedule"]'));
 assert.match(css,/inset:0 0 auto 0!important;left:0!important;right:0!important;width:100%!important/);
 assert.match(css,/frame108-calendar>header/);assert.match(css,/frame108-tools/);assert.match(css,/frame1422-kurama-susanoo\.webp/);
 assert.match(read('index.html'),/frame-1422-schedule-panorama\.css\?v=1422/);
 const hash='c881a611deba72ba08ef670293c9d1833436e9cd64360f938634624a0ebf0305';
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..','assets/frame1422-kurama-susanoo.webp'))).digest('hex'),hash);assert.ok(build.includes(hash));
 assert.doesNotMatch(build,/curl|https?:\/\//);
});
