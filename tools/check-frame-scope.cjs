'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const infrastructure=new Set(['AGENTS.md','tools/FRAME-RELEASE-ISOLATION.md','tools/frame-139-scope.json','tools/check-frame-scope.cjs','.github/workflows/frame-regression.yml']);
const baseline='a064b0858f1345761f2bf377786681f82d18de99';
function blocked(files,approved){
 const allowed=new Set(approved);
 return files.filter(p=>!infrastructure.has(p)&&!allowed.has(p));
}
module.exports={blocked};
if(require.main===module){
 const scope=JSON.parse(fs.readFileSync(path.join(__dirname,'frame-139-scope.json'),'utf8'));
 if(scope.baseline!==baseline||!Array.isArray(scope.approvedChanges)||scope.approvedChanges.some(p=>typeof p!=='string'||!p||p.includes('*')||p.includes('..'))){
  console.error('Invalid FRAME baseline or exact-path scope.');process.exit(1);
 }
 if(scope.approvedChanges.length&&(!scope.approvalNote||scope.approvalNote==='No FRAME 139 feature scope approved yet.')){
  console.error('Record the approved feature scope before modifying existing code.');process.exit(1);
 }
 const names=execFileSync('git',['diff','--no-renames','--name-only','-z',baseline,'HEAD'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const unexpected=blocked(names,scope.approvedChanges);
 if(unexpected.length){console.error('Changes outside approved scope:\n'+unexpected.join('\n'));process.exit(1)}
 console.log('FRAME 138 baseline scope check passed.');
}
