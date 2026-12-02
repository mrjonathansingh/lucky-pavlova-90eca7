'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Settings integrates into existing nav without changing library storage',()=>{
 const html=read('index.html'),worlds=read('assets/frame-105-worlds.js'),js=read('assets/frame-135-settings.js'),css=read('assets/frame-135-settings.css');
 assert.match(html,/data-nav="settings"/);
 assert.match(worlds,/b\.dataset\.nav==='settings'/);
 assert.match(worlds,/window\.frame135CloseSettings/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(js,/invoke\('export-frame'\)/);
 assert.match(js,/invoke\('import-frame'\)/);
 assert.match(js,/invoke\('frame-universe-open'\)/);
 assert.doesNotMatch(js,/localStorage\.setItem\(LIB/);
});
test('notifications have a settings entry and unread counter, no floating bell',()=>{
 const alerts=read('assets/frame-134-alerts.js'),js=read('assets/frame-135-settings.js');
 assert.match(alerts,/window\.frame134OpenAlerts=openAlerts/);
 assert.match(alerts,/frame:alerts-changed/);
 assert.doesNotMatch(alerts,/host\.append\(bell\)/);
 assert.match(js,/window\.frame134OpenAlerts\(\)/);
 assert.match(js,/navDot\.hidden=!n/);
 assert.match(js,/No online account or cloud sync is connected yet/);
});
