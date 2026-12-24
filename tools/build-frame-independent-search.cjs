'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),D=require('../play-integration/provider.js');
const out=process.argv[2];if(!out)throw Error('Output directory required');
const source='https://github.com/cedya77/anime-offline-database/releases/download/2026-49/anime-offline-database-minified.json',digest='c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd';
const dataDir=path.join(out,'independent-data'),assets=path.join(out,'assets');fs.mkdirSync(dataDir,{recursive:true});
const temp=path.join(dataDir,'.source.tmp');
try{
 execFileSync('curl',['--fail','--location','--retry','1','--max-time','60','--max-filesize','125829120','--silent','--show-error',source,'--output',temp],{stdio:'inherit'});
 const raw=fs.readFileSync(temp);if(crypto.createHash('sha256').update(raw).digest('hex')!==digest)throw Error('Independent catalog checksum mismatch');
 const records=JSON.parse(raw).data,rows=[],covers=new Map(),ambiguous=new Set();
 for(const entry of records){const row=D.compact(entry);if(!row)continue;rows.push(row);const cover=D.coverReference(entry,row);if(!cover)continue;if(covers.has(cover.key)&&(covers.get(cover.key).poster!==cover.poster||covers.get(cover.key).full!==cover.full))ambiguous.add(cover.key);else covers.set(cover.key,cover)}
 for(const key of ambiguous)covers.delete(key);
 if(rows.length<30000||rows.length<records.length*.95)throw Error('Incomplete independent catalog');
 fs.writeFileSync(path.join(dataDir,'catalog.json'),JSON.stringify({source,sourceSHA256:digest,snapshot:'2026-49',license:'ODbL-1.0 + DbCL-1.0',attribution:['cedya77/anime-offline-database','manami-project/anime-offline-database'],modifications:'Selected text fields, aliases and source references; no artwork',rows}));
 fs.writeFileSync(path.join(dataDir,'preview-covers.json'),JSON.stringify({sourceSHA256:digest,covers:[...covers.values()]}));
 console.log('FRAME 145 independent typed search:',rows.length,'records;',covers.size,'optional cover references');
}finally{fs.rmSync(temp,{force:true})}
for(const [src,dst] of [['provider.js','frame-independent-provider.js'],['search.js','frame-independent-search.js']])fs.copyFileSync(path.join(__dirname,'../play-integration',src),path.join(assets,dst));
const corePath=path.join(assets,'frame-core.js'),indexPath=path.join(out,'index.html');
let core=fs.readFileSync(corePath,'utf8');
const needle='getAnime=async function(url,mode,q,p=1){';
if(!core.includes(needle))throw Error('Tracker search adapter hook missing');
core=core.replace(needle,needle+'\n if(typeof q==="string"&&q.trim().length>=2){return window.FrameIndependentSearch.search(q,p)}\n');
const oldLabel="$('subtitle').textContent='Anime catalog';";if(!core.includes(oldLabel))throw Error('Search source label missing');
core=core.replaceAll(oldLabel,"$('subtitle').textContent='Independent catalog · Dec 6 snapshot';");
fs.writeFileSync(corePath,core);
let html=fs.readFileSync(indexPath,'utf8');
const tag=html.match(/<script src="\.\/assets\/frame-core\.js\?v=[^"]+"><\/script>/)?.[0];if(!tag)throw Error('Tracker script hook missing');
html=html.replace(tag,'<script src="./assets/frame-independent-provider.js?v=1"></script><script src="./assets/frame-independent-search.js?v=1"></script>'+tag.replace(/v=[^"]+/,'v=145-api1'));
const label='<div class="footer">FRAME. · Anime information powered by Jikan / MyAnimeList · Your list stays on this device.</div>';
if(!html.includes(label))throw Error('Attribution footer missing');
html=html.replace(label,'<div class="footer">FRAME · Hybrid API development preview. Typed search: <a href="https://github.com/cedya77/anime-offline-database/releases/tag/2026-49" target="_blank" rel="noopener">anime-offline-database (2026-49)</a> · <a href="./independent-data/catalog.json">modified catalog download</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a> / <a href="https://opendatacommons.org/licenses/dbcl/1-0/" target="_blank" rel="noopener">DbCL</a>. Other tracker features still use existing APIs. Your list stays on this device.</div>');
// Place the option alongside the real search field, not in a separate mockup.
const query=html.match(/<input[^>]*id="query"[^>]*>/)?.[0];if(!query)throw Error('Search input missing');
html=html.replace(query,query+'<label id="frame-independent-cover-option" style="display:block;font-size:11px;line-height:1.4;flex-basis:100%;color:inherit"><input type="checkbox" id="frame-independent-cover-toggle" checked> Show anime posters (loads images from catalog providers)</label>');
fs.writeFileSync(indexPath,html);
console.log('FRAME 145 independent search integrated; existing world and library code retained.');
