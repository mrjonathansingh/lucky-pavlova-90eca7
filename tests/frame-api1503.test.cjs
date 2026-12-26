'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const B=require('../tools/frame-original-artwork-1503.cjs'),M=require('../tools/frame-original-artwork-1503.json');
test('150.3 manifest pins twenty distinct original scenes, four aliases and three brand assets',()=>{
 const scenes=M.files.filter(x=>x.source.startsWith('play-original-worlds/'));
 assert.equal(scenes.length,20);assert.equal(new Set(scenes.map(x=>x.sha256)).size,20);
 for(const x of M.files){assert.match(x.sha256,/^[a-f0-9]{64}$/);assert.match(x.gitBlob,/^[a-f0-9]{40}$/);}
 assert.equal(B.expectedFiles().size,27);
 for(const [name,hash] of B.expectedFiles())if(/(shadow|blade|leaf|curse)\.webp$/.test(name))assert.equal(hash,B.expectedFiles().get(name.replace('.webp','-home.webp')));
});
test('strict generated HTML disables remote posters before scripts and preserves account/catalog scripts',()=>{
 const html='<head><script src="./assets/frame-google-150.js?v=150c"></script><link rel="stylesheet" href="./assets/frame-posters-1482.css?v=150c"></head><body>150.2 · Visual stability beta<label class="search"><input id="query"><label id="frame-independent-cover-option"><input checked></label><label id="frame146-catalog-mode">Catalog</label><button>Clear</button></label><script src="./assets/frame-posters-1482.js?v=150c"></script></body>';
 const out=B.patchHTML(html);
 assert.ok(out.startsWith('<head>'+B.CSP));assert.match(out,/frame-google-150\.js\?v=150g/);assert.match(out,/150\.3 · Original worlds beta/);
 assert.match(out,/frame-original-title-cards.js/);assert.match(out,/<span id="frame-independent-cover-option">/);assert.match(out,/<button>Clear<\/button><\/label><div class="frame-original-catalog-options">/);assert.doesNotMatch(out,/frame-posters-1482|type="checkbox"/);
});
test('generated presentation branding becomes original; catalog titles survive',()=>{
 assert.match(B.patchBrand("name:'Shadow Monarch',tag:'Solo Leveling inspired'",'frame-features.js'),/Moonlit Citadel.*Moonlit castles/);
 assert.equal(B.patchBrand('Solo Leveling','frame-core.js'),'Solo Leveling');
 assert.equal(B.patchBrand('./frame1404-curse-dual.webp','frame-1403-hollow-purple.css'),'./frame-original-curse-discover.webp');
});
test('fail closed on unapproved images and missing expected scene files',()=>{
 const temp=fs.mkdtempSync(path.join(__dirname,'.frame1503-'));
 try{fs.writeFileSync(path.join(temp,'legacy.jpg'),'legacy');assert.throws(()=>B.verifyOutput(temp),/Unapproved artwork/);fs.rmSync(path.join(temp,'legacy.jpg'));assert.throws(()=>B.verifyOutput(temp),/Missing artwork/)}finally{fs.rmSync(temp,{recursive:true,force:true})}
});
test('new build never executes old external wallpaper recipes and old source locks remain checked',()=>{
 const sh=fs.readFileSync(path.join(__dirname,'../tools/build-frame-original-launch.sh'),'utf8');
 assert.doesNotMatch(sh,/curl|bash tools\/build-(?:frame-preview|cursed-preview|hidden-village-preview)\.sh/);
 assert.match(sh,/stage frame-preview-output/);assert.match(sh,/finalize frame-preview-output/);
 const vercel=require('../vercel.json');assert.equal(vercel.buildCommand,'bash tools/build-frame-policy-154.sh');
 const wrappers=[['policy-154','push-153'],['push-153','launch-152'],['launch-152','stability-151'],['stability-151','identity-1504']];
 for(const [next,prev] of wrappers)assert.ok(fs.readFileSync(path.join(__dirname,'../tools/build-frame-'+next+'.sh'),'utf8').includes('bash tools/build-frame-'+prev+'.sh'));
 const wrapper=fs.readFileSync(path.join(__dirname,'../tools/build-frame-identity-1504.sh'),'utf8');assert.match(wrapper,/bash tools\/build-frame-original-launch\.sh/);assert.match(wrapper,/node tools\/frame-identity-1504\.cjs frame-preview-output/);
});
