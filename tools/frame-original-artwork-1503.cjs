'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const manifest=require('./frame-original-artwork-1503.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const artwork=manifest.files;
const root=path.resolve(__dirname,'..');
const CSP='<meta http-equiv="Content-Security-Policy" content="img-src \'self\' data:;">';
function verifySource(dir){
 for(const name of ['crimson-blade-lock.json','cursed-realm-lock.json']){
  const lock=JSON.parse(fs.readFileSync(path.join(dir,'tools',name),'utf8'));
  for(const [file,expected] of Object.entries(lock.protectedBlobs)){
   if(blob(fs.readFileSync(path.join(dir,file)))!==expected)throw Error('Frozen source changed: '+file);
  }
 }
 for(const item of artwork){
  const bytes=fs.readFileSync(path.join(dir,item.source));
  if(sha(bytes)!==item.sha256||blob(bytes)!==item.gitBlob)throw Error('Original artwork changed: '+item.source);
 }
}
function stage(dir,out){
 verifySource(dir);
 fs.mkdirSync(path.join(out,'assets'),{recursive:true});
 const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 const textAssets=[...new Set([...html.matchAll(/(?:src|href)="\.\/assets\/([^"?]+\.(?:css|js))/g)].map(x=>x[1]))];
 if(textAssets.length<25)throw Error('Unexpected incomplete base assets');
 for(const rel of ['index.html','manifest.webmanifest','sw.js',...textAssets.map(n=>{
  if(!/^[\w.-]+\.(?:css|js)$/.test(n))throw Error('Unexpected asset name '+n);return 'assets/'+n;
 }),...artwork.filter(x=>x.source===x.output).map(x=>x.source)]){
  fs.copyFileSync(path.join(dir,rel),path.join(out,rel));
 }
}
function expectedFiles(){
 const map=new Map(artwork.map(x=>[x.output,x.sha256]));
 for(const item of artwork)if(/-home\.webp$/.test(item.output))map.set(item.output.replace('-home.webp','.webp'),item.sha256);
 return map;
}
const branding=[
 ['THE SHADOW MONARCH’S DOMAIN','THE MOONLIT CITADEL'],['SHADOW MONARCH • FEATURED STORY','FRAME • DISCOVER'],
 ['SHADOW MONARCH · YOUR COLLECTION','MOONLIT CITADEL · YOUR COLLECTION'],['THE MONARCH’S VAULT','THE MOONLIT ARCHIVE'],
 ['My Shadow Archive','My Moonlit Archive'],['THE HIDDEN VILLAGE','THE VERDANT VALE'],['My Ninja Archive','My Woodland Archive'],
 ['SLAYER CHRONICLE','BLADE CHRONICLE'],['THE CURSED REALM','THE STORMBOUND REALM'],
 ['Shadow Monarch','Moonlit Citadel'],['Hidden Village','Verdant Vale'],['Cursed Realm','Stormbound Realm'],
 ['Solo Leveling inspired','Moonlit castles and ruins'],['Naruto inspired','Forests and waterfalls'],['Demon Slayer inspired','Crimson lantern temples'],
 ['Jujutsu Kaisen inspired','Stormy skies and crystal cities'],['One Piece inspired','Ocean adventures'],['Attack on Titan inspired','Mountain horizons'],
 ['Walk your own ninja path.','Explore your own woodland path.'],['MONARCH FILE','DISCOVER'],['Explore Jinwoo ↗','Explore anime ↗']
];
function patchBrand(text,name){
 if(['frame-features.js','frame-136-worlds.js','frame-140-cursed.js','frame-141-hidden-village.js','frame-105-worlds.js','frame-124-ui.js','frame-93.js'].includes(name))for(const [from,to] of branding)text=text.replaceAll(from,to);
 if(name==='frame-features.js')text=text.replace('<strong>ARISE.</strong>','<strong>FRAME.</strong>');
 if(name==='frame-124-ui.js')text=text.replaceAll('Hunter Command Center','Collection Center');
 if(name==='frame-93.js'){
  text=text.replaceAll('Solo Leveling spotlight','Discover the anime catalog').replaceAll('<strong>Solo Leveling</strong>','<strong>Discover anime</strong>')
   .replaceAll('Once known as the weakest hunter, Jinwoo discovers a path to power no one else can follow.','Find your next series and build your own collection.')
   .replaceAll('Explore Solo Leveling anime','Explore anime').replaceAll("searchAnime('Solo Leveling')","document.querySelector('.bottom [data-nav=\"discover\"]')?.click()");
 }
 if(name==='frame-100-sidebar.js'){
  text=text.replace("entry('jinwoo','Solo Leveling',icons.star)","entry('jinwoo','Explore catalog',icons.star)")
   .replace(/function showJinwoo\(\)\{[\s\S]*?\n  \}\n  const actions=/,"function showJinwoo(){navigate('discover');}\n  const actions=");
 }
 if(name==='frame-1403-hollow-purple.css')text=text.replaceAll('frame1404-curse-dual.webp','frame-original-curse-discover.webp');
 return text;
}
const CARD_CSS=`
/* FRAME original title cards. No licensed character art is implied. */
.frame-original-catalog-options{display:none;flex-wrap:wrap;align-items:center;gap:8px 20px;padding:8px 4px 12px;font:500 12px/1.4 system-ui,sans-serif;color:inherit}
body[data-frame-section="discover"] .frame-original-catalog-options,body[data-frame-section="search"] .frame-original-catalog-options{display:flex}
.frame-original-catalog-options #frame146-catalog-mode{display:inline-flex!important;align-items:center;gap:6px;margin:0!important;flex-basis:auto!important}
label.search #query{flex:1 1 0!important;min-width:0!important;width:auto!important}
#results .cover,#saved .cover,#frame124-series .frame127-cover,.frame-trending-mini-cover{position:relative;overflow:hidden;background:linear-gradient(145deg,var(--frame-card-a,#172b3a),var(--frame-card-b,#101320))!important}
#results .cover img,#saved .cover img,#frame124-series .frame127-cover img,.frame-trending-poster,.frame-trending-mini-cover img,.detail-head img,.frame-guide-episode-image img,img[data-frame1482-detail]{display:none!important}
.frame-original-title-card{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:15px 12px 42px;text-align:center;color:#f4f6fa;pointer-events:none;isolation:isolate;overflow:hidden}
.frame-original-title-card:before{content:"";width:76%;aspect-ratio:1;position:absolute;z-index:-1;border:1px solid #ffffff27;transform:rotate(34deg);border-radius:21%;box-shadow:0 0 0 13px #ffffff08,0 0 0 26px #ffffff05}
.frame-original-title-card small{font:600 9px/1.2 system-ui,sans-serif;letter-spacing:.18em;color:#d5e3ee;opacity:.75;margin-bottom:8px}
.frame-original-title-card strong{font:700 clamp(13px,3.1vw,21px)/1.2 system-ui,sans-serif;overflow-wrap:anywhere;max-width:100%;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.frame-original-title-card~button,.cover [data-action="add"]{z-index:2}
.frame-original-title-card.is-mini{padding:8px}.frame-original-title-card.is-mini small{display:none}.frame-original-title-card.is-mini strong{font-size:10px;-webkit-line-clamp:3}
`;
const CARD_JS=`(function(){
'use strict';
const boxes='#results .cover,#saved .cover,#frame124-series .frame127-cover,.frame-trending-mini-cover';
const palettes=[['#345875','#111a2b'],['#5a4631','#211a18'],['#285643','#10231c'],['#6b3542','#26151e'],['#474d79','#161b32'],['#2b6570','#10252c']];
function decorate(){
 for(const box of document.querySelectorAll(boxes)){
  const card=box.closest('article,.frame96-library-card,.frame124-series,.frame-trending-mini')||box.parentElement;
  const title=(card?.querySelector('.anime-title,.frame127-title-block strong,.frame-trending-mini-copy strong,h3,h2,.title')?.textContent||box.querySelector('img')?.alt||box.getAttribute('aria-label')?.replace(/^Open /,'').replace(/ and all its seasons$/,'')||'Anime').trim();
  let n=0;for(const c of title)n=(n*31+c.charCodeAt(0))>>>0;
  const colors=palettes[n%palettes.length];
  box.style.setProperty('--frame-card-a',colors[0]);box.style.setProperty('--frame-card-b',colors[1]);
  for(const old of box.querySelectorAll('.frame102-poster-fallback,.frame124-poster-placeholder,.frame1482-poster-label'))old.remove();
  let label=box.querySelector('.frame-original-title-card');
  if(!label){label=document.createElement('span');label.className='frame-original-title-card'+(box.matches('.frame-trending-mini-cover')?' is-mini':'');label.setAttribute('aria-hidden','true');const mark=document.createElement('small');mark.textContent='FRAME';const titleEl=document.createElement('strong');label.append(mark,titleEl);box.prepend(label);}
  if(label.lastChild.textContent!==title)label.lastChild.textContent=title;
 }
}
let queued=false;
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate()})}
function start(){const observer=new MutationObserver(changes=>{if(changes.some(c=>[...c.addedNodes,...c.removedNodes].some(n=>n.nodeType===1&&!n.classList.contains('frame-original-title-card'))))schedule()});observer.observe(document.body,{subtree:true,childList:true});schedule()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();`;
function patchHTML(html){
 if(!html.includes('<head>')||!html.includes('150.2 · Visual stability beta'))throw Error('Original launch HTML hook missing');
 const mode=html.match(/<label id="frame146-catalog-mode"[^>]*>[\s\S]*?<\/label>/)?.[0]||'';
 const oldPoster=/<label id="frame-independent-cover-option"[\s\S]*?<\/label>/;
 if(!oldPoster.test(html))throw Error('Original launch catalog option missing');
 html=html.replace(oldPoster,'');
 if(mode)html=html.replace(mode,'');
 const search=/<label class="search"[^>]*>[\s\S]*?<\/label>/;
 if(!search.test(html))throw Error('Original launch search hook missing');
 html=html.replace(search,match=>match+'<div class="frame-original-catalog-options"><span id="frame-independent-cover-option">Original title cards · third-party artwork disabled</span>'+mode+'</div>');
 return html.replace('<head>','<head>'+CSP).replace('150.2 · Visual stability beta','150.3 · Original worlds beta')
  .replace(/<link[^>]*frame-posters-1482\.css[^>]*>/g,'').replace(/<script[^>]*frame-posters-1482\.js[^>]*><\/script>/g,'')
  .replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=150g')
  .replace('</head>','<link rel="stylesheet" href="./assets/frame-original-title-cards.css?v=150g"></head>')
  .replace('</body>','<script src="./assets/frame-original-title-cards.js?v=150g"></script></body>');
}
function verifyOutput(out){
 const expected=expectedFiles(),found=new Set();
 function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
   const file=path.join(dir,entry.name),rel=path.relative(out,file).replaceAll('\\','/');
   if(entry.isSymbolicLink())throw Error('Unexpected symlink '+rel);
   if(entry.isDirectory()){walk(file);continue;}
   if(/\.(?:webp|png|jpe?g|svg|gif|avif|ico|bmp|tiff?|heic)$/i.test(rel)){
    if(!expected.has(rel)||sha(fs.readFileSync(file))!==expected.get(rel))throw Error('Unapproved artwork '+rel);
    found.add(rel);
   }
   if(/\.(?:js|css|html)$/i.test(rel)&&!rel.includes('supabase-147.js')){
    const content=fs.readFileSync(file,'utf8');
    if(/wallpapersafari\.com|wallpaperbat\.com|wallpapersden\.com|images[0-9]*\.alphacoders\.com/i.test(content))throw Error('Legacy wallpaper URL: '+rel);
    for(const hit of content.matchAll(/(?:frame[\w.-]*|shadow[\w.-]*)\.(?:webp|png|jpg|jpeg|svg|gif)(?=[\s"'\x60);?]|$)/gi)){
     if(!expected.has('assets/'+hit[0]))throw Error('Unexpected static artwork reference '+hit[0]+' in '+rel);
    }
   }
  }
 }
 walk(out);
 if(found.size!==expected.size)throw Error('Missing artwork: '+[...expected.keys()].filter(x=>!found.has(x)).join(', '));
 const html=fs.readFileSync(path.join(out,'index.html'),'utf8');
 if(!html.includes('<head>'+CSP)||html.includes('frame-posters-1482.js')||fs.existsSync(path.join(out,'independent-data','preview-covers.json')))throw Error('Original-only poster policy missing');
 console.log('FRAME 150.3: '+found.size+' checksum-pinned artwork files, 20 distinct original scenes, no legacy wallpaper or bundled poster assets.');
}
function finalize(out){
 const assets=path.join(out,'assets');
 for(const n of fs.readdirSync(assets).filter(n=>/\.(js|css)$/.test(n)&&!n.includes('supabase-147.js'))){
  const f=path.join(assets,n),old=fs.readFileSync(f,'utf8');
  let next=patchBrand(old,n);
  if(n==='frame-independent-search.js'){
   if(!/function enabled\(\)\{[^\n]+\}/.test(next))throw Error('Poster policy hook missing');
   next=next.replace(/function enabled\(\)\{[^\n]+\}/,'function enabled(){return false}');
  }
  if(old!==next)fs.writeFileSync(f,next);
 }
 for(const n of ['frame-posters-1482.js','frame-posters-1482.css'])fs.rmSync(path.join(assets,n),{force:true});
 fs.rmSync(path.join(out,'independent-data','preview-covers.json'),{force:true});
 const html=path.join(out,'index.html');fs.writeFileSync(html,patchHTML(fs.readFileSync(html,'utf8')));
 const sw=path.join(out,'sw.js');fs.writeFileSync(sw,fs.readFileSync(sw,'utf8').replace('frame-pwa-v150c','frame-pwa-v150g'));
 fs.writeFileSync(path.join(assets,'frame-original-title-cards.css'),CARD_CSS);
 fs.writeFileSync(path.join(assets,'frame-original-title-cards.js'),CARD_JS);
 verifyOutput(out);
}
module.exports={sha,blob,verifySource,stage,expectedFiles,patchBrand,patchHTML,verifyOutput,finalize,CSP};
if(require.main===module){
 const [command,out]=process.argv.slice(2);
 if(!out)throw Error('Output directory required');
 if(command==='stage')stage(root,out);else if(command==='finalize')finalize(out);else throw Error('Unknown command');
}
