'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {replaceOnce}=require('./build-frame-independent-schedule.cjs');
const original=require('./frame-original-artwork-1503.cjs');
function patch(html,worker){
 return {html:replaceOnce(html,'153 · Background notification candidate','154 · Privacy & terms candidate').replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=154a'),worker:replaceOnce(worker,'frame-pwa-v153a','frame-pwa-v154a')};
}
function run(out){
 const html=path.join(out,'index.html'),sw=path.join(out,'sw.js'),p=patch(fs.readFileSync(html,'utf8'),fs.readFileSync(sw,'utf8'));new vm.Script(p.worker);
 fs.writeFileSync(html,p.html);fs.writeFileSync(sw,p.worker);
 original.verifyOutput(out);
}
module.exports={patch,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2]);}
