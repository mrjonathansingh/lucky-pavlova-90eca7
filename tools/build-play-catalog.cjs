'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const D=require('../play-edition/catalog/provider.js');
const out=process.argv[2];if(!out)throw Error('Output directory required');
fs.mkdirSync(out,{recursive:true});
for(const file of ['index.html','provider.js','ui.js','shop.js','worlds.html'])fs.copyFileSync(path.join(__dirname,'..','play-edition','catalog',file),path.join(out,file));
const candidates=[
 {repo:'cedya77/anime-offline-database',tag:'2026-49',hashes:{'anime-offline-database-minified.json':'c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd','anime-offline-database-minified.json.zst':'57b3e2e265e701b7857359b957fb1b7129410b14265449aa4a471847c9074f0e','anime-offline-database.jsonl':'6d2905ad6133b47011aa7d779b99190981b872a027cd82235931c18f867ab2f1'}},
 {repo:'manami-project/anime-offline-database',tag:'2026-27'}
];
const temp=path.join(out,'.source-catalog.tmp');
const download=(url,dest)=>execFileSync('curl',['--fail','--location','--max-time','45','--max-filesize','125829120','--silent','--show-error',url,'--output',dest],{stdio:'inherit'});
let success=false;
for(const candidate of candidates){try{
 const base='https://github.com/'+candidate.repo+'/releases/download/'+candidate.tag+'/';
 let choices=candidate.hashes?Object.keys(candidate.hashes):['anime-offline-database-minified.json','anime-offline-database.jsonl'];
 try{const api='https://api.github.com/repos/'+candidate.repo+'/releases/tags/'+candidate.tag;
  const meta=JSON.parse(execFileSync('curl',['--fail','--location','--max-time','15','--silent','--show-error',api],{encoding:'utf8'}));
  const files=(meta.assets||[]).map(a=>a.name).filter(n=>/^anime-offline-database(?:-minified)?\.(jsonl?|jsonl?\.zst)$/.test(n));
  if(files.length){const matching=files.filter(n=>!candidate.hashes||Object.hasOwn(candidate.hashes,n));if(matching.length)choices=matching.sort((a,b)=>Number(a.endsWith('.zst'))-Number(b.endsWith('.zst')))}
  console.log('Play catalog release files:',candidate.repo,choices.join(', '));
 }catch{}
 for(const name of choices){try{
  const source=base+name;download(source,temp);
  let raw=fs.readFileSync(temp);const digest=crypto.createHash('sha256').update(raw).digest('hex');
  if(candidate.hashes&&candidate.hashes[name]!==digest)throw Error('Pinned release checksum mismatch');
  if(name.endsWith('.zst'))raw=execFileSync('zstd',['-d','-c',temp],{maxBuffer:120*1024*1024});
  if(raw.length>120*1024*1024)throw Error('Source exceeds size limit');
  const records=name.includes('.jsonl')?raw.toString('utf8').split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line)):JSON.parse(raw).data;
  const rows=[],covers=new Map(),ambiguous=new Set();
  for(const entry of records){const row=D.compact(entry);if(!row)continue;rows.push(row);const cover=D.coverReference(entry,row);if(!cover)continue;
   if(covers.has(cover.key)&&covers.get(cover.key).poster!==cover.poster)ambiguous.add(cover.key);else covers.set(cover.key,cover)}
  for(const key of ambiguous)covers.delete(key);
  if(rows.length<30000||rows.length<records.length*.95)throw Error('Incomplete or incompatible catalog snapshot');
  const record={source,sourceSHA256:digest,snapshot:candidate.tag,archivedFallback:candidate.repo.startsWith('manami-project/'),license:'ODbL-1.0 + DbCL-1.0',attribution:[candidate.repo,'manami-project/anime-offline-database'],modifications:'Selected text metadata, provider references and aliases only; no image URLs or images.',rows};
  fs.writeFileSync(path.join(out,'catalog.json'),JSON.stringify(record));
  // Separate private-preview reference list: no image bytes, not a licensed release pack.
  fs.writeFileSync(path.join(out,'preview-covers.json'),JSON.stringify({source,sourceSHA256:digest,covers:[...covers.values()]}));
  console.log('Exact preview cover references:',covers.size,'/',rows.length,'catalog records');
  console.log('Play catalog:',rows.length,'entries from',candidate.repo,candidate.tag,'source SHA256',digest);
  success=true;break;
 }catch(e){console.warn('Catalog candidate unavailable:',candidate.repo,name,e.message)}} 
 if(success)break;
}catch(e){console.warn('Catalog release unavailable:',candidate.repo,e.message)}finally{fs.rmSync(temp,{force:true})}}
if(!success){console.warn('Play catalog unavailable; manual import remains usable');fs.rmSync(path.join(out,'catalog.json'),{force:true});fs.rmSync(path.join(out,'preview-covers.json'),{force:true})}

// Pre-fetch a tiny set of popular show results for instant posters on first search.
// These are TVmaze metadata records only; images remain hosted on their original CDN.
const seed=[];
for(const title of ['Naruto','Naruto Shippuden','Solo Leveling','Demon Slayer','Kimetsu no Yaiba','Jujutsu Kaisen']){
 try{const url='https://api.tvmaze.com/search/shows?q='+encodeURIComponent(title);
  const data=JSON.parse(execFileSync('curl',['--fail','--location','--max-time','10','--silent','--show-error',url],{encoding:'utf8'}));
  const shows=D.mapShows(data).filter(s=>s.poster);
  console.log('TVmaze poster seed:',title,shows.map(s=>s.name+' ('+s.year+', '+s.type+', '+s.language+')').join('; '));
  seed.push(...shows);
 }catch(e){console.warn('TVmaze seed unavailable:',title,e.message)}
}
fs.writeFileSync(path.join(out,'poster-seed.json'),JSON.stringify([...new Map(seed.map(s=>[s.id,s])).values()]));
console.log('TVmaze seed count:',new Set(seed.map(s=>s.id)).size);

// Verify the actual schedule endpoints without bundling a stale weekly schedule.
(async()=>{const day=D.dateKey(new Date());try{
 const tv=D.makeTVmaze(async url=>{try{const body=execFileSync('curl',['--fail','--location','--max-time','12','--silent','--show-error',url],{encoding:'utf8',maxBuffer:20*1024*1024});return {ok:true,json:async()=>JSON.parse(body)}}catch{return {ok:false,status:503}}});
 const result=await tv.scheduleDay(day);console.log('Play schedule smoke:',day,result.rows.length,'Japanese animation listings,',result.failed,'failed sources');
 console.log('Play schedule sample:',result.rows.slice(0,6).map(e=>e.title+' S'+e.season+' E'+e.number).join('; '));
}catch(e){console.warn('Schedule smoke unavailable:',e.message)}})();
