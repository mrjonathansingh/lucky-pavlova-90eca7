'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),D=require('../tools/build-original-worlds.cjs');
test('four exact original WebP landscapes and original tracker-only build',()=>{
 const art=D.extract(fs.readFileSync(path.join(__dirname,'../play-original-worlds/source.html'),'utf8'));
 assert.deepEqual(Object.keys(art),['blade','shadow','curse','leaf']);
 assert.equal(D.worldFor('./frame1421-konoha.webp'),'leaf');
 assert.equal(D.worldFor('./frame-nichirin-settings.webp'),'blade');
 assert.equal(D.worldFor('./frame1403-hollow-purple.webp'),'curse');
 assert.equal(D.worldFor('./frame-114-statue.webp'),'shadow');
 assert.equal(D.worldFor('https://cdn.myanimelist.net/images/anime/abc.jpg'),null);
 assert.equal(D.replaceArt('url("./frame1414-team7.webp")','x.css'),'url("./frame-original-leaf.webp")');
 assert.equal(D.replaceArt('const a="./assets/frame139-blade-upper-moons.webp"','x.js'),'const a="./assets/frame-original-blade.webp"');
 const sh=fs.readFileSync(path.join(__dirname,'../tools/build-frame-preview.sh'),'utf8');assert.ok(sh.indexOf('check-cursed-realm-art.cjs')<sh.indexOf('build-original-worlds.cjs'));
});

test('Crimson Blade five native-resolution scenes are distinct and routed per screen',()=>{
 const crypto=require('node:crypto'),names=['home','discover','schedule','library','settings'],hashes=new Set();
 for(const name of names){const b=fs.readFileSync(path.join(__dirname,'../play-original-worlds/blade-'+name+'.webp'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');hashes.add(crypto.createHash('sha256').update(b).digest('hex'));assert.equal(D.replaceArt('url("./frame-nichirin-'+name+'.webp")','x.css'),'url("./frame-original-blade-'+name+'.webp")')}
 assert.equal(hashes.size,5);
});
