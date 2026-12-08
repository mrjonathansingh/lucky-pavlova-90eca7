'use strict';
const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../play-original-worlds/source.html'),'utf8');
function extract(html){
 const result={};for(const [key,id] of [['crimson','blade'],['shadow','shadow'],['cursed','curse'],['village','leaf']]){
  const m=html.match(new RegExp(key+":'data:image/webp;base64,([A-Za-z0-9+/=]+)'"));if(!m)throw Error('Missing original world '+key);
  const bytes=Buffer.from(m[1],'base64');if(bytes.length<100000||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid original world '+key);
  result[id]=bytes;
 }return result;
}
function worldFor(url){
 const name=url.split('?')[0].split('/').pop().toLowerCase();
 if(/^(frame139-blade-|frame-nichirin-)/.test(name))return 'blade';
 if(/^(frame140-curse-|frame1403-hollow-purple)/.test(name))return 'curse';
 if(/^(frame139-leaf-|frame141-leaf-|frame141[24]-|frame142[12]-|frame144-(home|valley)-|frame145-(home|valley)-)/.test(name))return 'leaf';
 if(/^(shadow-(realm|knight|beru)|frame-shadow-|frame-114-statue|frame-115-ice|frame-approved-(hero|scene))/.test(name))return 'shadow';
 if(/wallpapersden\.com|wallpaperbat\.com|wallpapersafari\.com/.test(url)&&/\.(jpg|jpeg|png|webp)(\?|$)/i.test(url))return 'shadow';
 if(url.includes('images.alphacoders.com/128/1286721.jpg'))return 'curse';
 if(/images[67]\.alphacoders\.com\/(123\/1234683|607\/607711)\.jpg/.test(url))return 'shadow';
 return null;
}
function replaceArt(text,file){
 return text.replace(/(?:https?:\/\/[^\s"'();<>\\\x60]+|(?:\.\/assets\/|\.\/|\/assets\/)?(?:frame[\w.-]*|shadow[\w.-]*)\.(?:webp|png|jpg|jpeg|svg|gif)(?:\?[\w=&.-]+)?)/gi,url=>{
  const world=worldFor(url);if(!world)return url;
  return (file.endsWith('.js')?'./assets/':'./')+'frame-original-'+world+'.webp';
 });
}
function run(out){
 const assets=path.join(out,'assets'),art=extract(source);
 for(const [id,bytes] of Object.entries(art))fs.writeFileSync(path.join(assets,'frame-original-'+id+'.webp'),bytes);
 const indexPath=path.join(out,'index.html');let html=fs.readFileSync(indexPath,'utf8');
 const names=[...new Set([...html.matchAll(/(?:src|href)="\.\/assets\/([^"?]+\.(?:css|js))/g)].map(m=>m[1]))];
 for(const name of names){
  const p=path.join(assets,name),old=fs.readFileSync(p,'utf8');let next=replaceArt(old,name);
  if(name==='frame-136-worlds.js')next=next.replace('Demon Slayer World','Crimson Blade').replace('Rule your anime journey alongside the Shadow Monarch.','Explore a violet citadel beyond the mist.').replace('A world of ninjas, bonds and endless determination.','Find peace among blossoms and mountain waterfalls.').replace('A world of blades, demons and unbreakable resolve.','Lantern temples beneath a crimson moon.').replace('A world of curses, sorcerers and overwhelming power.','A fractured city beneath an azure sky.');
  if(name==='frame-144-living-scenes.js')next=next.replace('Enter the Land of Fire','Enter the mountain village');
  if(next!==old)fs.writeFileSync(p,next);
 }
 const css=Object.keys(art).map(id=>'body[data-frame-universe="'+id+'"]{--original-scene:url("./frame-original-'+id+'.webp");--frame136-art:var(--original-scene)!important;--frame139-section-art:var(--original-scene)!important;--frame139-cinematic:var(--original-scene)!important;--village-scene:var(--original-scene)!important;--curse-scene:var(--original-scene)!important;--village-ratio:16/9!important;--curse-ratio:16/9!important;--village-width:1920px!important;--curse-width:1920px!important}').join('\n')+'\n'+
 '#frame-universe-picker [data-universe="voyage"],#frame-universe-picker [data-universe="walls"]{display:none!important}\n'+
 '#frame-universe-picker .frame-universe-options{grid-template-columns:repeat(2,minmax(0,1fr))!important}\n'+
 'body[data-frame-universe="leaf"] .frame144-scene{display:none!important}\n'+
 'body[data-frame-universe="shadow"] .frame-world-art,body[data-frame-universe="shadow"] #frame-shadow-actors,body[data-frame-universe="shadow"] #frame-roaming-minions{display:none!important}\n'+
 'body[data-frame-universe="leaf"] .app::before,body[data-frame-universe="curse"] .app::before{background-size:cover!important;background-position:center 40%!important}\n';
 fs.writeFileSync(path.join(assets,'frame-original-worlds.css'),css);
 html=html.replace('</head>','<link rel="stylesheet" href="./assets/frame-original-worlds.css?v=145-original1"></head>').replace('BETA · 145 Preview','145 · Original worlds');
 html=html.replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=145-original1');
 fs.writeFileSync(indexPath,html);
 console.log('FRAME 145 original worlds: '+Object.keys(art).join(', ')+'; '+names.length+' original app assets checked.');
}
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
module.exports={extract,worldFor,replaceArt};
