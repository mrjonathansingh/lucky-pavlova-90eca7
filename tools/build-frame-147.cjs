'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{replaceOnce}=require('./build-frame-independent-schedule.cjs');
function patchHTML(html,connected){
 html=replaceOnce(html,'146 · API beta','150.2 · Visual stability beta');
 html=replaceOnce(html,'<head>','<head><script src="./assets/frame-world-preload-1502.js?v=150c"></script>');
 const head='<link rel="stylesheet" href="./assets/frame-google-150.css?v=150c"><script src="./assets/frame-google-150.js?v=150c"></script>'+'<link rel="stylesheet" href="./assets/frame-recovery-149.css?v=150c"><script src="./assets/frame-recovery-149.js?v=150c"></script>'+'<link rel="stylesheet" href="./assets/frame-posters-1482.css?v=150c">'+
 '<link rel="stylesheet" href="./assets/frame-welcome-148.css?v=150c">'+
 '<script src="./assets/frame-welcome-148.js?v=150c"></script>'+
 '<link rel="stylesheet" href="./assets/frame-cloud-147.css?v=150c">'+
 '<script src="./assets/frame-sync-147.js?v=150c"></script><script src="./assets/frame-launch-148.js?v=150c"></script><script src="./assets/frame-account-147.js?v=150c"></script>'+
 (connected?'<script src="./assets/frame-supabase-147.js?v=2.121.0"></script><script src="./assets/frame-cloud-config-147.js?v=150c"></script><script src="./assets/frame-cloud-init-147.js?v=150c"></script>':'');
 for(const f of ['frame-independent-provider','frame-independent-search','frame-catalog-146','frame-core','frame-features']){
  html=html.replace(new RegExp('(\\./assets/'+f+'\\.js\\?v=)[^"]+'),(_,prefix)=>prefix+'150c');
 }
 return replaceOnce(replaceOnce(html,'</head>',head+'</head>'),'</body>','<script src="./assets/frame-cloud-panel-147.js?v=150c"></script><script src="./assets/frame-posters-1482.js?v=150c"></script></body>');
}
function patchWorker(sw){
 // Only generated, same-origin scene files are eligible for persistent caching.
 // Never cache HTML, sign-in callbacks, API responses or third-party posters.
 sw=replaceOnce(sw,"const CACHE='frame-pwa-v36'","const CACHE='frame-pwa-v150c'");
 sw=replaceOnce(sw,'keys.filter(k=>k!==CACHE)',"keys.filter(k=>k.startsWith('frame-pwa-')&&k!==CACHE)");
 const hook="if(url.origin!==self.location.origin)return;";
 return replaceOnce(sw,hook,hook+String.raw`
if(!url.search&&/^\/assets\/frame-original-(shadow|leaf|blade|curse)(-(home|discover|schedule|library|settings))?\.webp$/.test(url.pathname)){
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE).catch(()=>null);
  const prior=cache&&await cache.match(request).catch(()=>null);
  if(prior)return prior;
  const response=await fetch(request);
  if(cache&&response.ok&&response.headers.get('content-type')?.startsWith('image/webp')){
   try{await cache.put(request,response.clone())}catch{}
  }
  return response;
 })());return;
}
`);
}
function run(out){
 const a=path.join(out,'assets'),i=path.join(out,'index.html'),client=path.join(__dirname,'../cloud/client');
 const connection=JSON.parse(fs.readFileSync(path.join(client,'connection.json'),'utf8'));
 if(connection.verified!==true||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(connection.url)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(connection.publishableKey))throw Error('Invalid public beta cloud connection; refusing to ship.');
 for(const [src,dst] of [['world-preload-1502.js','frame-world-preload-1502.js'],['google-150.js','frame-google-150.js'],['google-150.css','frame-google-150.css'],['recovery-149.js','frame-recovery-149.js'],['recovery-149.css','frame-recovery-149.css'],['posters-1482.js','frame-posters-1482.js'],['posters-1482.css','frame-posters-1482.css'],['welcome-148.js','frame-welcome-148.js'],['welcome-148.css','frame-welcome-148.css'],['sync-147.js','frame-sync-147.js'],['launch-148.js','frame-launch-148.js'],['account-147.js','frame-account-147.js'],['cloud-panel-147.js','frame-cloud-panel-147.js'],['cloud-init-147.js','frame-cloud-init-147.js'],['cloud-147.css','frame-cloud-147.css']])fs.copyFileSync(path.join(__dirname,'../play-integration',src),path.join(a,dst));
 execFileSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund','--prefix',client],{stdio:'inherit'});
 fs.copyFileSync(path.join(client,'node_modules/@supabase/supabase-js/dist/umd/supabase.js'),path.join(a,'frame-supabase-147.js'));
 fs.writeFileSync(path.join(a,'frame-cloud-config-147.js'),'window.Frame147Connection='+JSON.stringify(connection)+';\n');
 fs.writeFileSync(i,patchHTML(fs.readFileSync(i,'utf8'),true));
 const sw=path.join(out,'sw.js');fs.writeFileSync(sw,patchWorker(fs.readFileSync(sw,'utf8')));
 console.log('FRAME 150 Google readiness isolated free-tier Supabase account/sync beta connected. Opt-in sync only.');
}
module.exports={patchHTML,patchWorker,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
