'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Recovery restores original Home and world picker instead of loading FRAME 137',()=>{
 const html=read('index.html'),home=read('assets/frame-features.js');
 assert.doesNotMatch(html,/frame-137-home/);
 assert.match(home,/class="frame-feature"/);
 assert.match(home,/className='frame-trending'/);
 assert.doesNotMatch(home,/frame137RenderHome/);
 assert.match(read('assets/frame-135-settings.css'),/body\.frame135-settings-mode \.app>\*:not\(#frame135-settings\)/);
});
test('Settings clears preceding modes before opening',()=>{
 const js=read('assets/frame-135-settings.js');
 const fn=js.slice(js.indexOf(' function open(){'),js.indexOf(' function close(){'));
 const classes=new Set(['frame-home-mode','frame-library-mode','frame-discover-mode','frame-search-mode']);
 const body={dataset:{frameSection:'home'},classList:{add:x=>classes.add(x),remove:(...a)=>a.forEach(x=>classes.delete(x))}};
 const tab={classList:{toggle(){}},setAttribute(){}},other={classList:{toggle(){}},removeAttribute(){}};
 const page={hidden:true},form={hidden:false},nav={querySelectorAll:()=>[other,tab]};
 const open=new Function('document','page','form','nav','tab','refreshProfile','refreshAlerts','window',fn+';return open')({body},page,form,nav,tab,()=>{},()=>{},{scrollTo(){}});
 open();assert.deepEqual([...classes],['frame135-settings-mode']);assert.equal(body.dataset.frameSection,'settings');assert.equal(page.hidden,false);
});
