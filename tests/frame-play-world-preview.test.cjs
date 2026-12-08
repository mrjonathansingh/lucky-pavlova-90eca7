'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('exact original four-world artwork preview packaged separately',()=>{
 const html=read('play-edition/catalog/worlds.html');
 assert.equal(crypto.createHash('sha256').update(html).digest('hex'),'af6ee7ccded3d4a921cd023c386a978ac6a69b992be346a433f5b2c5ce576a08');
 const images=[...html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)];assert.equal(images.length,4);
 for(const m of images){const b=Buffer.from(m[1],'base64');assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>100000)}
 for(const title of ['Crimson Blade','Shadow','Cursed Realm','Hidden Village'])assert.ok(html.includes(title));
 assert.match(html,/Waterfalls are static/);assert.match(html,/Live anime data, purchases and existing library are not connected/);
 assert.match(read('tools/build-play-catalog.cjs'),/['"]worlds\.html['"]/);
 assert.match(read('play-edition/catalog/index.html'),/href="worlds\.html"/);
});
