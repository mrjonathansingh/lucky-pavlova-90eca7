'use strict';
/* FRAME 150.4: the existing pinned catalog only. No provider API or network
   access. No inferred title identity; collision candidates are rejected. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const original=require('./frame-original-artwork-1503.cjs');
const {replaceOnce}=require('./build-frame-independent-schedule.cjs');
const ID=/^frame-v1-(?:anidb|kitsu|anisearch|livechart|ann|simkl|ap)-[a-z0-9][a-z0-9-]{0,100}$/;
const priority=['anidb','kitsu','anisearch','livechart','ann','simkl','ap'];
function sourceIdentity(raw){
 try{
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null;
  let provider,value;
  const numeric={'anidb.net':'anidb','kitsu.app':'kitsu','anisearch.com':'anisearch','livechart.me':'livechart','simkl.com':'simkl'};
  if(numeric[u.hostname]&&!u.search){provider=numeric[u.hostname];value=u.pathname.match(/^\/anime\/([1-9]\d{0,14})\/?$/)?.[1]}
  if(u.hostname==='animenewsnetwork.com'&&u.pathname==='/encyclopedia/anime.php'&&[...u.searchParams.keys()].join(',')==='id'){provider='ann';value=u.searchParams.get('id');if(!/^[1-9]\d{0,14}$/.test(value))return null}
  if(u.hostname==='anime-planet.com'&&!u.search){provider='ap';value=u.pathname.match(/^\/anime\/([a-z0-9][a-z0-9-]{0,100})\/?$/)?.[1]}
  const id='frame-v1-'+provider+'-'+value;return value&&ID.test(id)?id:null;
 }catch{return null}
}
function annotate(rows){
 if(!Array.isArray(rows))throw Error('Invalid catalog rows');
 const aliases=rows.map(row=>[...new Set((row.sources||[]).map(sourceIdentity).filter(Boolean))].sort((a,b)=>priority.indexOf(a.split('-')[2])-priority.indexOf(b.split('-')[2])||a.localeCompare(b)));
 const counts=new Map();for(const a of aliases)for(const id of a)counts.set(id,(counts.get(id)||0)+1);
 return rows.map((row,i)=>{
  const valid=aliases[i].filter(id=>counts.get(id)===1);
  const {frameId,frameAliases,...old}=row; // Never trust upstream supplied IDs.
  return valid.length?{...old,frameId:valid[0],frameAliases:valid}:old;
 });
}
function provider(s){
 s=replaceOnce(s,"function oldId(id){const s=String(id??'');return ",`const FRAME_ID=${ID};const isFrameId=id=>FRAME_ID.test(String(id??''));\nfunction oldId(id){const s=String(id??'');if(isFrameId(s))return s;return `);
 s=replaceOnce(s,'for(const id of row.ids){const group=byId.get(id)||[];group.push(row);byId.set(id,group)}','for(const id of new Set([...row.ids,...(Array.isArray(row.frameAliases)?row.frameAliases.filter(isFrameId):[])])){const group=byId.get(id)||[];group.push(row);byId.set(id,group)}');
 const start=s.indexOf('search(query,limit=30){'),end=s.indexOf('\n }};',start);
 if(start<0||end<0)throw Error('Ranking hook missing');
 s=s.slice(0,start)+`search(query,limit=30,eligible=()=>true){
 const q=normalize(query),literal=String(query).normalize('NFKC').trim().toLowerCase();if(q.length<2)return [];
 const words=q.split(' '),found=[],typeRank={TV:4,ONA:4,MOVIE:3,OVA:2,SPECIAL:1},statusRank={ONGOING:2,FINISHED:2,UPCOMING:1};
 for(const e of entries){
  const keys=e.keys,primary=normalize(e.row.title);let tier=0,extra=Infinity;
  if(primary===q)tier=7;else if(keys.includes(q))tier=6;else if(primary.startsWith(q+' '))tier=5;else if(keys.some(k=>k.startsWith(q+' ')))tier=4;else if(keys.some(k=>k.includes(q)))tier=3;else if(keys.some(k=>words.every(w=>k.includes(w))))tier=2;
  if(!tier||!eligible(e.row))continue;for(const k of keys)if(k.includes(q))extra=Math.min(extra,k.length-q.length);
  found.push({row:e.row,tier,extra,length:primary.length,literal:e.row.title.normalize('NFKC').trim().toLowerCase()===literal?1:0});
 }
 return found.sort((a,b)=>b.tier-a.tier||b.literal-a.literal||(typeRank[b.row.type]||0)-(typeRank[a.row.type]||0)||(statusRank[b.row.status]||0)-(statusRank[a.row.status]||0)||(a.extra===b.extra?0:a.extra<b.extra?-1:1)||((a.tier===5||a.tier===4)?a.length-b.length:0)||a.row.title.localeCompare(b.row.title)||(a.row.year||0)-(b.row.year||0)).slice(0,Math.max(1,Math.min(100,limit))).map(x=>x.row)
`+s.slice(end);
 s=replaceOnce(s,"const mappingKey=row=>Array.isArray(row?.ids)&&row.ids.length?JSON.stringify([...new Set(row.ids)].sort()):null;","const mappingKey=row=>Array.isArray(row?.ids)&&row.ids.length?JSON.stringify([...new Set(row.ids)].sort()):isFrameId(row?.frameId)?JSON.stringify([row.frameId]):null;");
 s=replaceOnce(s,"if(!/^(?:ani-)?[1-9]\\d{0,9}$/.test(id))return;","if(!/^(?:ani-)?[1-9]\\d{0,9}$/.test(id)&&!isFrameId(id))return;");
 return replaceOnce(s,'return {normalize,sourceId,oldId,','return {normalize,sourceId,oldId,isFrameId,');
}
function search(s){
 s=replaceOnce(s,'const id=candidates.find(x=>','const id=[...candidates,...(D.isFrameId(row.frameId)?[row.frameId]:[])].find(x=>');
 // Filter before top 100; hidden records must not crowd out permitted results.
 return replaceOnce(s,'index.search(q,MAX)','index.search(q,MAX,row=>!!toItem(row,index,null))');
}
function links(s){return replaceOnce(s,"if(!/^(?:ani-)?[1-9]\\d{0,9}$/.test(id))continue;","if(!/^(?:ani-)?[1-9]\\d{0,9}$/.test(id)&&!D.isFrameId(id))continue;")}
function libraryMetadata(s){return replaceOnce(s,"const missingList=()=>library().filter(a=>a&&hasMissing(a));","const missingList=()=>library().filter(a=>a&&hasMissing(a)&&!window.FramePlayCatalog.isFrameId(a.id));")}
function catalog(s){
 // Retain prior mode setting for historical versions; the new IDs always use
 // independent details and cannot be sent to an API or legacy fallback.
 s=replaceOnce(s,"try{data=await context()}catch{if(alive())body.replaceChildren(el('p','Independent catalog unavailable.'),button('Open original details',()=>onLegacy()));return}","try{data=await context()}catch{if(alive())body.replaceChildren(el('p','Independent catalog unavailable.'));return}");
 s=replaceOnce(s,"if(!row||!eligible(row,index)){body.replaceChildren(el('p','No unambiguous independent catalog record. No title or season guessed.'),button('Open original details',()=>onLegacy()));return}","if(!row||!eligible(row,index)){body.replaceChildren(el('p','No unambiguous independent catalog record. No title or season guessed.'));return}");
 return replaceOnce(s,"body.append(button('Open original details and full episode guide',()=>onLegacy(item)));","if(!D.isFrameId(id))body.append(button('Open original details and full episode guide',()=>onLegacy(item)));");
}
function core(s){
 // Existing exact IDs retain their paths. Route the new namespace through
 // local catalog details, exact-record saving and numeric episode tracking.
 s=replaceOnce(s,'if(!legacy&&window.FrameCatalog146.enabled()){\n $(\'details\')','if((!legacy&&window.FrameCatalog146.enabled())||window.FramePlayCatalog.isFrameId(id)){\n $(\'details\')');
 s=replaceOnce(s,'if(!legacy&&window.FrameCatalog146.enabled()){\n  try{const {index}',"if((!legacy&&window.FrameCatalog146.enabled())||window.FramePlayCatalog.isFrameId(a.mal_id??a.id)){\n  try{const {index}");
 s=replaceOnce(s,"const container=el('frame-season-discovery');if(!container)return;","const container=el('frame-season-discovery');if(!container)return;\nif(group.items.some(entry=>window.FramePlayCatalog.isFrameId(entry.id))){container.textContent='Use Discover to search related titles in the independent catalog.';return}");
 s=replaceOnce(s,"if(!a||!target)return;\nif(a.releaseStatus===","if(!a||!target)return;\nconst independentOnly=window.FramePlayCatalog.isFrameId(a.id);\nif(a.releaseStatus===");
 s=replaceOnce(s,"async function fetchPage(page){\nif(!malId)return false;","async function fetchPage(page){\nif(independentOnly||!malId)return false;");
 s=replaceOnce(s,"render();target.insertAdjacentHTML('beforeend','<p class=\"frame-episode-loading\">Fetching episode titles ","if(independentOnly){loadingPage=false;render();return}\nrender();target.insertAdjacentHTML('beforeend','<p class=\"frame-episode-loading\">Fetching episode titles ");
 s=replaceOnce(s,"render();\nif(!map.size)target.insertAdjacentHTML","render();\nif(independentOnly)return;\nif(!map.size)target.insertAdjacentHTML");
 return s;
}
function run(out){
 const dataPath=path.join(out,'independent-data/catalog.json'),data=JSON.parse(fs.readFileSync(dataPath,'utf8'));
 if(data.snapshot!=='2026-49'||data.sourceSHA256!=='c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd')throw Error('Unreviewed catalog snapshot');
 const rows=annotate(data.rows);data.rows=rows;data.modifications+='; FRAME source-reference identity aliases (no new upstream data)';
 fs.writeFileSync(dataPath,JSON.stringify(data));
 for(const [name,patch] of Object.entries({'frame-independent-provider.js':provider,'frame-independent-search.js':search,'frame-independent-links.js':links,'frame-catalog-146.js':catalog,'frame-core.js':core,'frame-101-library.js':libraryMetadata})){
  const p=path.join(out,'assets',name),next=patch(fs.readFileSync(p,'utf8'));new vm.Script(next);fs.writeFileSync(p,next);
 }
 const html=path.join(out,'index.html');let h=fs.readFileSync(html,'utf8');h=replaceOnce(h,'150.3 · Original worlds beta','150.4 · Catalog coverage beta').replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=150h');fs.writeFileSync(html,h);
 const sw=path.join(out,'sw.js');fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').replace(/frame-pwa-v[\w.-]+/,'frame-pwa-v150h'));
 original.verifyOutput(out);
 console.log('FRAME 150.4 source-backed identity aliases:',rows.filter(r=>r.frameId).length);
}
module.exports={sourceIdentity,annotate,provider,search,links,catalog,core,libraryMetadata,run,ID};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
