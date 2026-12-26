'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {replaceOnce}=require('./build-frame-independent-schedule.cjs');
const original=require('./frame-original-artwork-1503.cjs');
function run(out){
 const html=path.join(out,'index.html'),sw=path.join(out,'sw.js');
 let h=replaceOnce(fs.readFileSync(html,'utf8'),'152 · Account & notification candidate','153 · Background notification candidate')
 .replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=153a');
 h=replaceOnce(h,'<script src="./assets/frame-notification-146.js?v=153a"></script>','<script src="./assets/frame-webpush-153.js?v=153a"></script><script src="./assets/frame-notification-146.js?v=153a"></script>');
 const worker=replaceOnce(fs.readFileSync(sw,'utf8'),'frame-pwa-v152a','frame-pwa-v153a');
 const client=fs.readFileSync(path.join(__dirname,'../play-integration/webpush-153.js'),'utf8');new vm.Script(client);new vm.Script(worker);
 fs.writeFileSync(html,h);fs.writeFileSync(sw,worker);fs.writeFileSync(path.join(out,'assets/frame-webpush-153.js'),client);
 original.verifyOutput(out);
}
module.exports={run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2]);}
