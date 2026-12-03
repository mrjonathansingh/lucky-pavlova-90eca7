'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..');
const lock=require('../tools/crimson-blade-lock.json');
test('Crimson Blade 139.12 frozen assets and shared theme controllers remain byte-identical',()=>{
 assert.equal(lock.commit,'28ec0a99a6fa2c73ff1247df2fb8de12c593402f');
 assert.equal(Object.keys(lock.protectedBlobs).length,15);
 for(const [file,expected] of Object.entries(lock.protectedBlobs)){
  const bytes=fs.readFileSync(path.join(root,file));
  const actual=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(actual,expected,'Crimson Blade locked: '+file+'; do not modify without explicit approval');
 }
});
test('Frozen Crimson Blade theme styles and controller remain loaded',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const links=['frame-136-worlds.css','frame-1398-repairs.css','frame-1399-nichirin.css'];
 let previous=-1;
 for(const link of links){const i=html.indexOf('href="./assets/'+link);assert.ok(i>previous,link+' removed or reordered');previous=i}
 assert.ok(html.includes('src="./assets/frame-136-worlds.js'));
});
