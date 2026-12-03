'use strict';const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Nichirin previews use five local illustrated blade assets and Crimson Blade only',()=>{const css=read('assets/frame-1399-nichirin.css');for(const id of ['home','discover','schedule','library','settings']){assert.ok(css.includes('frame-nichirin-'+id+'.webp'));const b=fs.readFileSync(path.join(__dirname,'..','assets/frame-nichirin-'+id+'.webp'));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>10000)}for(const line of css.split('\n').filter(l=>l.includes('body[')))assert.ok(line.includes('data-frame-universe="blade"'));assert.match(css,/pointer-events:none!important/);assert.ok(read('index.html').includes('frame-1399-nichirin.css'))});

test('139.11 blades are attached to real controls and use existing progress widths',()=>{
 const css=read('assets/frame-1399-nichirin.css');
 for(const sel of ['.frame-feature-progress','#frame124-command .frame128-track','.app>.search','#frame108-calendar .frame108-tools [data-range]','#frame135-settings [data-setting="worlds"]'])assert.ok(css.includes(sel),sel);
 assert.match(css,/container-type:inline-size/);
 assert.match(css,/background-size:100cqw auto!important/);
 assert.doesNotMatch(css,/width:[ ]*\d+%.*!important;position:relative/);
 assert.doesNotMatch(css,/nav\.bottom::after|\.hero::after|\.frame135-heading::after/);
 assert.match(css,/nav\.bottom>button\[data-nav\]\.on::after\{display:none!important/);
 assert.match(read('assets/frame-features.js'),/frame-feature-progress.*?<span style="width:/);
 assert.match(read('assets/frame-124-ui.js'),/frame128-track.*?<span style="width:/);
 assert.match(read('assets/frame-105-worlds.js'),/class="frame108-tools".*?data-range/);
 assert.match(read('assets/frame-135-settings.js'),/row\('worlds','world','Anime worlds'/);
});

test('139.12 Home polish is limited to Crimson Blade Home, preserves real progress and avoids blurry filters',()=>{
 const css=read('assets/frame-1399-nichirin.css').split('/* FRAME 139.12')[1];
 assert.ok(css);
 for(const line of css.split('\n').filter(l=>l.includes('body['))){
  assert.ok(line.includes('[data-frame-universe="blade"]'));
  assert.ok(line.includes('[data-frame-section="home"]'));
 }
 assert.match(css,/\.frame-live-dot\{background:#ff526a/);
 assert.match(css,/\.frame-feature-shade/);
 assert.match(css,/\.frame-feature-progress>span\{filter:brightness\(1\.38\)/);
 assert.doesNotMatch(css,/blur\(|(?:^|[;{])\s*(?:width|height|padding|margin)\s*:/m);
});
