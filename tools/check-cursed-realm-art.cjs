'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const lock=require('./cursed-realm-lock.json');
function verify(dir){
 for(const [name,expected] of Object.entries(lock.builtArtworkSHA256)){
  const bytes=fs.readFileSync(path.join(dir,name));
  const actual=crypto.createHash('sha256').update(bytes).digest('hex');
  if(actual!==expected)throw Error('Cursed Realm locked artwork mismatch: '+name);
 }
 return Object.keys(lock.builtArtworkSHA256).length;
}
module.exports={verify};
if(require.main===module)console.log('Cursed Realm artwork lock verified:',verify(process.argv[2]||'frame-preview-output/assets'),'images');
