'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{replaceOnce}=require('./build-frame-independent-schedule.cjs');
function patchHTML(html,connected){
 html=replaceOnce(html,'146 · API beta','148.1 · Welcome & sign-in beta');
 const head='<link rel="stylesheet" href="./assets/frame-welcome-148.css?v=148b">'+
 '<script src="./assets/frame-welcome-148.js?v=148b"></script>'+
 '<link rel="stylesheet" href="./assets/frame-cloud-147.css?v=148b">'+
 '<script src="./assets/frame-sync-147.js?v=148b"></script><script src="./assets/frame-launch-148.js?v=148b"></script><script src="./assets/frame-account-147.js?v=148b"></script>'+
 (connected?'<script src="./assets/frame-supabase-147.js?v=2.121.0"></script><script src="./assets/frame-cloud-config-147.js?v=148b"></script><script src="./assets/frame-cloud-init-147.js?v=148b"></script>':'');
 return replaceOnce(replaceOnce(html,'</head>',head+'</head>'),'</body>','<script src="./assets/frame-cloud-panel-147.js?v=148b"></script></body>');
}
function run(out){
 const a=path.join(out,'assets'),i=path.join(out,'index.html'),client=path.join(__dirname,'../cloud/client');
 const connection=JSON.parse(fs.readFileSync(path.join(client,'connection.json'),'utf8'));
 if(connection.verified!==true||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(connection.url)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(connection.publishableKey))throw Error('Invalid public beta cloud connection; refusing to ship.');
 for(const [src,dst] of [['welcome-148.js','frame-welcome-148.js'],['welcome-148.css','frame-welcome-148.css'],['sync-147.js','frame-sync-147.js'],['launch-148.js','frame-launch-148.js'],['account-147.js','frame-account-147.js'],['cloud-panel-147.js','frame-cloud-panel-147.js'],['cloud-init-147.js','frame-cloud-init-147.js'],['cloud-147.css','frame-cloud-147.css']])fs.copyFileSync(path.join(__dirname,'../play-integration',src),path.join(a,dst));
 execFileSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund','--prefix',client],{stdio:'inherit'});
 fs.copyFileSync(path.join(client,'node_modules/@supabase/supabase-js/dist/umd/supabase.js'),path.join(a,'frame-supabase-147.js'));
 fs.writeFileSync(path.join(a,'frame-cloud-config-147.js'),'window.Frame147Connection='+JSON.stringify(connection)+';\n');
 fs.writeFileSync(i,patchHTML(fs.readFileSync(i,'utf8'),true));
 console.log('FRAME 148 launch-readiness isolated free-tier Supabase account/sync beta connected. Opt-in sync only.');
}
module.exports={patchHTML,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
