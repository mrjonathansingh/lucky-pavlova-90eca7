'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Shadow Discover uses original build-local artwork and is the only Shadow selector',()=>{
 const css=read('assets/frame-1398-repairs.css'),build=read('tools/build-frame-preview.sh');
 assert.ok(css.includes('body[data-frame-universe="shadow"][data-frame-section="discover"] .app::before'));
 assert.ok(css.includes('url("./frame-shadow-discover.jpg")'));
 assert.ok(build.includes('https://cdn.wallpapersafari.com/66/76/EDKMoQ.jpg'));
 for(const line of css.split('\n').filter(l=>l.includes('data-frame-universe="shadow"')))assert.ok(line.includes('[data-frame-section="discover"]'));
});
test('Crimson Blade sword and navigation repair never changes other worlds',()=>{
 const css=read('assets/frame-1398-repairs.css');
 for(const line of css.split('\n').filter(l=>l.includes('nav.bottom')))assert.ok(line.includes('[data-frame-universe="blade"]'));
 assert.ok(css.includes('repeat(5,minmax(0,1fr))'));
 assert.ok(css.includes('pointer-events:none'));
 assert.ok(css.includes('data:image/svg+xml'));
 assert.ok(read('index.html').includes('frame-1398-repairs.css'));
});
