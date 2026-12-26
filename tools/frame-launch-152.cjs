'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {replaceOnce}=require('./build-frame-independent-schedule.cjs');
const original=require('./frame-original-artwork-1503.cjs');
function run(out){
 const html=path.join(out,'index.html'),sw=path.join(out,'sw.js');
 const h=replaceOnce(fs.readFileSync(html,'utf8'),'151 · Stability candidate','152 · Account & notification candidate')
 .replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=152a');
 const worker=replaceOnce(fs.readFileSync(sw,'utf8'),'frame-pwa-v151a','frame-pwa-v152a')+'\n'+fs.readFileSync(path.join(__dirname,'../play-integration/push-receiver-152.js'),'utf8');
 new vm.Script(worker);fs.writeFileSync(html,h);fs.writeFileSync(sw,worker);
 for(const name of ['launch.css','privacy.html','terms.html','support.html','account-deletion.html','receipt-check.js'])fs.copyFileSync(path.join(__dirname,'../launch-pages',name),path.join(out,name));
 original.verifyOutput(out);
}
module.exports={run};
if(require.main===module){if(!process.argv[2])throw Error('Output dir required');run(process.argv[2]);}
