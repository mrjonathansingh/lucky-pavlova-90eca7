'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
const root=path.join(__dirname,'..'),lock=require('../tools/cursed-realm-lock.json');
test('Cursed Realm 140.4 frozen source files and build recipe are byte-identical',()=>{
 assert.equal(lock.commit,'eade0a3d471d294f4747e36cbb394dcd1be0b2e8');
 assert.equal(Object.keys(lock.protectedBlobs).length,7);
 for(const [file,expected] of Object.entries(lock.protectedBlobs)){
  const bytes=fs.readFileSync(path.join(root,file));
  const actual=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(actual,expected,'Cursed Realm locked: '+file);
 }
});
test('Cursed Realm locked artwork and runtime styles remain wired into preview',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 let previous=-1;
 for(const link of ['frame-136-worlds.css','frame-140-cursed.css','frame-1403-hollow-purple.css']){
  const i=html.indexOf('href="./assets/'+link);assert.ok(i>previous,link+' removed or reordered');previous=i;
 }
 assert.ok(html.includes('src="./assets/frame-140-cursed.js'));
 const build=fs.readFileSync(path.join(root,'tools/build-frame-preview.sh'),'utf8');
 assert.ok(build.indexOf('node tools/check-cursed-realm-art.cjs')>build.indexOf('bash tools/build-cursed-preview.sh'));
 assert.equal(Object.keys(lock.builtArtworkSHA256).length,7);
 for(const hash of Object.values(lock.builtArtworkSHA256))assert.match(hash,/^[a-f0-9]{64}$/);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'frame-cursed-lock-'));
 try{
  for(const file of Object.keys(lock.builtArtworkSHA256))fs.writeFileSync(path.join(tmp,file),'changed');
  assert.throws(()=>require('../tools/check-cursed-realm-art.cjs').verify(tmp),/locked artwork mismatch/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
