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
  const section=world==='blade'?url.match(/(?:frame139-blade-|frame-nichirin-)(home|discover|schedule|library|settings)\.(?:webp|svg)/i)?.[1]:null;
  return (file.endsWith('.js')?'./assets/':'./')+'frame-original-'+world+(section?'-'+section:'')+'.webp';
 });
}
function run(out){
 const assets=path.join(out,'assets'),art=extract(source);
 for(const [id,bytes] of Object.entries(art))fs.writeFileSync(path.join(assets,'frame-original-'+id+'.webp'),bytes);
 const bladeSections=['home','discover','schedule','library','settings'];
 for(const id of Object.keys(art))for(const section of bladeSections){
  const image=fs.readFileSync(path.join(__dirname,'../play-original-worlds/'+id+'-'+section+'.webp'));
  if(image.length<100000||image.toString('ascii',0,4)!=='RIFF'||image.toString('ascii',8,12)!=='WEBP')throw Error('Invalid scene '+id+'/'+section);
  fs.writeFileSync(path.join(assets,'frame-original-'+id+'-'+section+'.webp'),image);
  if(section==='home')fs.writeFileSync(path.join(assets,'frame-original-'+id+'.webp'),image);
 }
 const indexPath=path.join(out,'index.html');let html=fs.readFileSync(indexPath,'utf8');
 const names=[...new Set([...html.matchAll(/(?:src|href)="\.\/assets\/([^"?]+\.(?:css|js))/g)].map(m=>m[1]))];
 for(const name of names){
  const p=path.join(assets,name),old=fs.readFileSync(p,'utf8');let next=replaceArt(old,name);
  if(name.endsWith('.css'))next=next.replace(/url\(["']?\.\/frame-original-(shadow|curse|leaf)\.webp["']?\)/g,(whole)=>'var(--original-scene,'+whole+')');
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
 const sceneCSS=bladeSections.map(section=>'body[data-frame-universe="blade"][data-frame139-theme="blade"][data-frame136-world="blade"][data-frame-section="'+section+'"]{--original-scene:url("./frame-original-blade-'+section+'.webp")!important;--blade-scene:var(--original-scene)!important;--nichirin-art:var(--original-scene)!important;--blade-art-native:1672px!important;--blade-art-ratio:1672/941!important;--blade-position:center top!important}').join('\n')+
 '\nbody[data-frame-universe="blade"][data-frame-section="search"]{--original-scene:url("./frame-original-blade-discover.webp")!important;--blade-scene:var(--original-scene)!important;--nichirin-art:var(--original-scene)!important}';
 const distinctCSS=['shadow','curse','leaf'].flatMap(id=>[...bladeSections,'search'].map(section=>{
  const key=section==='search'?'discover':section;
  const selector='body[data-frame-universe="'+id+'"][data-frame139-theme="'+id+'"][data-frame136-world="'+id+'"][data-frame-section="'+section+'"]';
  return selector+'{--original-scene:url("./frame-original-'+id+'-'+key+'.webp")!important;--village-scene:var(--original-scene)!important;--curse-scene:var(--original-scene)!important;--frame136-art:var(--original-scene)!important;--frame139-section-art:var(--original-scene)!important;--frame139-cinematic:var(--original-scene)!important}';
 })).join('\n');
 const pickerCSS=Object.keys(art).map(id=>'#frame-universe-picker [data-universe="'+id+'"]{--original-scene:url("./frame-original-'+id+'.webp")!important;--frame136-art:var(--original-scene)!important}').join('\n');
 const shadowCSS='body[data-frame-universe="shadow"][data-frame-section="library"] .app>.frame132-vault-art{background-size:100% 100%,100% 100%,cover!important;background-position:center,center,center!important}';
 fs.writeFileSync(path.join(assets,'frame-original-worlds.css'),css+'\n'+sceneCSS+'\n'+distinctCSS+'\n'+pickerCSS+'\n'+shadowCSS+'\n'+fs.readFileSync(path.join(__dirname,'../play-original-worlds/atmosphere.css'),'utf8'));
 fs.copyFileSync(path.join(__dirname,'../play-original-worlds/atmosphere.js'),path.join(assets,'frame-original-atmosphere.js'));
 html=html.replace('</head>','<link rel="stylesheet" href="./assets/frame-original-worlds.css?v=145-original3"></head>').replace('BETA · 145 Preview','145 · Living worlds');
 html=html.replace(/((?:src|href)="\.\/assets\/[^"?]+)\?v=[^"]+/g,'$1?v=145-original3');
 html=html.replace('</body>','<script src="./assets/frame-original-atmosphere.js?v=145-original3"></script></body>');
 fs.writeFileSync(indexPath,html);
 console.log('FRAME 145 original worlds: '+Object.keys(art).join(', ')+'; '+names.length+' original app assets checked.');
}
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
module.exports={extract,worldFor,replaceArt};
