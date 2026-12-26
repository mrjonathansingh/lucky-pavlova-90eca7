'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const policy=require('./frame-rights-policy.json');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function canonical(x){
 if(x===null||typeof x!=='object')return JSON.stringify(x);
 if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';
 return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
}
function host(url){
 try{
  const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  return u.hostname.toLowerCase().replace(/^www\./,'');
 }catch{return null}
}
function sourceStatus(h){
 const p=policy.sourcePolicies[h]||policy.sourcePolicies['www.'+h];
 // Even a reference to an open provider in a merged dataset is NOT proof
 // that any particular field was obtained from it.
 return p?.status||'unknown';
}
const fieldGroups={
 title:['title','aliases'],
 facts:['type','episodes','year','season','status','duration','studios'],
 curated:['score','tags','relatedIds'],
 identity:['ids','frameId','frameAliases']
};
function ledger(data){
 if(!data||data.snapshot!==policy.dataset.snapshot||data.sourceSHA256!==policy.dataset.upstreamSha256||!Array.isArray(data.rows))throw Error('Unreviewed source snapshot');
 const sourceCounts={},exclusiveCounts={},fieldCounts={},statusCounts={pending:0},lines=[];
 for(const [i,row] of data.rows.entries()){
  if(!row||typeof row.title!=='string'||!Array.isArray(row.sources))throw Error('Invalid catalog record at '+i);
  const refs=[...new Set(row.sources.filter(s=>typeof s==='string'&&host(s)))].sort();
  const hosts=[...new Set(refs.map(host))].sort();
  for(const h of hosts)sourceCounts[h]=(sourceCounts[h]||0)+1;
  if(hosts.length===1)exclusiveCounts[hosts[0]]=(exclusiveCounts[hosts[0]]||0)+1;
  const fields={};
  for(const [g,keys] of Object.entries(fieldGroups)){
   const present=keys.filter(k=>row[k]!=null&&(!Array.isArray(row[k])||row[k].length>0)&&row[k]!=='');
   if(present.length){fieldCounts[g]=(fieldCounts[g]||0)+1;fields[g]={fields:present,origin:'unresolved',status:'pending'};}
  }
  // Snapshot index plus exact ordered hash is an audit coordinate, not a public anime ID.
  const recordHash=hash(canonical(row));
  lines.push({schema:1,snapshot:data.snapshot,index:i,recordHash,legacyIds:row.ids||[],frameId:row.frameId||null,sourceRefs:refs,providerPolicies:hosts.map(h=>({host:h,status:sourceStatus(h)})),fields,datasetLicenseNotice:policy.dataset.licenseNotice,commercialStatus:'pending'});
  statusCounts.pending++;
 }
 return {lines,summary:{schema:1,snapshot:data.snapshot,snapshotSourceSHA256:data.sourceSHA256,recordCount:data.rows.length,commerciallyVerifiedRecords:0,pendingRecords:statusCounts.pending,sourceReferenceCounts:sourceCounts,singleSourceReferenceCounts:exclusiveCounts,fieldGroupCounts:fieldCounts,commercialExportReady:false,reason:policy.commercialRelease.reason}};
}
function assertCommercialReady(report){
 if(!report||!report.summary||!Array.isArray(report.lines)||report.lines.length===0||report.lines.length!==report.summary.recordCount)throw Error('Missing or incomplete provenance ledger');
 // No commercial-export implementation or permission override exists in
 // this milestone. Explicit evidence review and an allowlist of individual
 // permitted fields must be implemented and separately approved first.
 throw Error('Commercial export blocked: '+report.summary.reason);
}
function run(file,out){
 const data=JSON.parse(fs.readFileSync(file,'utf8')),report=ledger(data);fs.mkdirSync(out,{recursive:true});
 // The rows contain source links; do not commit or upload the ledger.
 fs.writeFileSync(path.join(out,'record-rights.jsonl'),report.lines.map(x=>JSON.stringify(x)).join('\n')+'\n');
 fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(report.summary,null,2)+'\n');console.log(JSON.stringify(report.summary,null,2));
 return report;
}
module.exports={ledger,assertCommercialReady,host,canonical};
if(require.main===module){
 const [file,out]=process.argv.slice(2);
 if(!file||!out)throw Error('Usage: node tools/frame-rights-ledger.cjs <pinned generated catalog.json> <private local output directory>');
 run(file,out);
}
