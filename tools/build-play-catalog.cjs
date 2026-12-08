'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const D=require('../play-edition/catalog/provider.js');
const out=process.argv[2];if(!out)throw Error('Output directory required');
fs.mkdirSync(out,{recursive:true});
for(const file of ['index.html','provider.js','ui.js'])fs.copyFileSync(path.join(__dirname,'..','play-edition','catalog',file),path.join(out,file));
const source='https://github.com/cedya77/anime-offline-database/releases/download/2026-36/anime-offline-database-minified.json';
const temp=path.join(out,'.source-catalog.tmp');
try{
 execFileSync('curl',['--fail','--location','--retry','1','--max-time','90','--silent','--show-error',source,'--output',temp],{stdio:'inherit'});
 const raw=fs.readFileSync(temp);if(raw.length>120*1024*1024)throw Error('Source exceeds size limit');
 const data=JSON.parse(raw);if(!Array.isArray(data.data)||data.data.length<10000)throw Error('Incomplete catalog snapshot');
 const rows=data.data.map(D.compact).filter(Boolean);
 if(rows.length<10000)throw Error('Incomplete compact catalog');
 const record={source,sourceSHA256:crypto.createHash('sha256').update(raw).digest('hex'),snapshot:'2026-36',license:'ODbL-1.0 + DbCL-1.0',attribution:['cedya77/anime-offline-database','manami-project/anime-offline-database'],modifications:'Selected text metadata, provider references and aliases only; no image URLs or images.',rows};
 fs.writeFileSync(path.join(out,'catalog.json'),JSON.stringify(record));
 console.log('Play catalog:',rows.length,'entries, source SHA256',record.sourceSHA256);
}catch(e){console.warn('Play catalog unavailable; manual import remains usable:',e.message);fs.rmSync(path.join(out,'catalog.json'),{force:true})}finally{fs.rmSync(temp,{force:true})}
