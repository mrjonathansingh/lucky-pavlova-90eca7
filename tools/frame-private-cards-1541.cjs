'use strict';
/* Private beta overlay only; the original launch candidate is built and checked first. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const original=require('./frame-original-artwork-1503.cjs'),D=require('../play-integration/provider.js'),P=require('../play-integration/private-cards-1541.js');
const SOURCE='https://github.com/cedya77/anime-offline-database/releases/download/2026-49/anime-offline-database-minified.json';
const DIGEST='c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd';
const PRIVATE_CSP="<meta http-equiv=\"Content-Security-Policy\" content=\"img-src 'self' data: https://cdn.myanimelist.net/images/anime/ https://s4.anilist.co/file/anilistcdn/media/anime/ https://media.kitsu.io/anime/poster_images/;\">";
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one private cover hook: '+a);return s.replace(a,b)}
function patchHTML(html){
 let s=once(html,original.CSP,PRIVATE_CSP);
 s=once(s,'Original title cards · third-party artwork disabled','<label><input id="frame-private-cover-toggle" type="checkbox" checked> Show reference covers (private beta)</label>');
 s=once(s,'154 · Privacy & terms candidate','154.1 · Private reference covers');
 s=once(s,'</head>','<link rel="stylesheet" href="./assets/frame-private-cards-1541.css?v=1541"></head>');
 return once(s,'</body>','<script src="./assets/frame-private-cards-1541.js?v=1541"></script></body>');
}
function verifyArtwork(out){
 const expected=original.expectedFiles(),found=new Set();
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const f=path.join(dir,e.name),rel=path.relative(out,f).replaceAll('\\','/');
   if(e.isSymbolicLink())throw Error('Unexpected symlink '+rel);
   if(e.isDirectory())walk(f);
   else if(/\.(?:webp|png|jpe?g|svg|gif|avif|ico|bmp|tiff?|heic)$/i.test(rel)){
    if(!expected.has(rel)||original.sha(fs.readFileSync(f))!==expected.get(rel))throw Error('Private overlay changed or bundled artwork: '+rel);
    found.add(rel);
   }
  }
 }
 walk(out);
 if(found.size!==expected.size)throw Error('Pinned artwork missing');
}
function run(out){
 original.verifyOutput(out);
 const dataDir=path.join(out,'independent-data'),catalog=JSON.parse(fs.readFileSync(path.join(dataDir,'catalog.json'),'utf8'));
 if(catalog.sourceSHA256!==DIGEST||catalog.snapshot!=='2026-49'||!Array.isArray(catalog.rows))throw Error('Unexpected catalog');
 const temp=path.join(dataDir,'.private-reference-source.tmp');
 let references;
 try{
  execFileSync('curl',['--fail','--location','--retry','1','--max-time','60','--max-filesize','125829120','--silent','--show-error',SOURCE,'--output',temp],{stdio:'inherit'});
  const raw=fs.readFileSync(temp);
  if(crypto.createHash('sha256').update(raw).digest('hex')!==DIGEST)throw Error('Cover reference source checksum mismatch');
  references=P.makeReferences(D,catalog.rows,JSON.parse(raw).data);
 }finally{fs.rmSync(temp,{force:true})}
 const payload={sourceSHA256:DIGEST,references};const map=P.parseReferences(D,payload,DIGEST);
 if(map.size<1000||map.size!==references.length)throw Error('Unexpected exact-reference coverage');
 fs.writeFileSync(path.join(dataDir,'private-cover-refs-1541.json'),JSON.stringify(payload));
 for(const ext of ['js','css'])fs.copyFileSync(path.join(__dirname,'../play-integration/private-cards-1541.'+ext),path.join(out,'assets/frame-private-cards-1541.'+ext));
 const h=path.join(out,'index.html'),sw=path.join(out,'sw.js');
 fs.writeFileSync(h,patchHTML(fs.readFileSync(h,'utf8')));
 fs.writeFileSync(sw,once(fs.readFileSync(sw,'utf8'),'frame-pwa-v154a','frame-pwa-v1541'));
 verifyArtwork(out);
 if(fs.existsSync(path.join(dataDir,'preview-covers.json'))||fs.readFileSync(h,'utf8').includes('frame-posters-1482.js'))throw Error('Legacy cover pipeline unexpectedly enabled');
 console.log('Private reference cover records: '+map.size+' / '+catalog.rows.length+' catalog rows; '+original.expectedFiles().size+' artwork pins unchanged. No image bytes bundled.');
 const wanted=['Yao Shen Ji Di-Shi Ji','Martial Universe 7th Season','Tian Guan Cifu Short Films','Guangyin Zhi Wai 2'];
 for(const t of wanted){const rows=catalog.rows.filter(r=>r.title===t);console.log(t+': '+(rows.length===1&&map.has(P.key(rows[0]))?'exact image reference present':'no unique exact image reference'))}
}
module.exports={patchHTML,verifyArtwork,PRIVATE_CSP,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2]);}
