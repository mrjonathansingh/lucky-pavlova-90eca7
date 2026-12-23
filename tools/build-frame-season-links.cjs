'use strict';
const fs=require('node:fs'),path=require('node:path'),{replaceOnce}=require('./build-frame-independent-schedule.cjs');
function patchAlerts(s){
 const start=' const D=window.Frame134Alerts,KEY=\'frame134_alerts_v1\',LIB=\'frame_fresh_library_v1\';';
 s=replaceOnce(s,start,start+'\n const independent=window.FrameIndependentLinks.browser();');
 const nativeHook='  try{native()?.configure(JSON.stringify({enabled:state.enabled,since:state.since,watch:list()}),prompt)}catch{}';
 s=replaceOnce(s,nativeHook,nativeHook+'\n  independent.syncNative();');
 const paint=' function paint(){';
 s=replaceOnce(s,paint,paint+'\n  independent.setLegacyEnabled(state.enabled);');
 const event="window.dispatchEvent(new CustomEvent('frame:alerts-changed',{detail:{enabled:state.enabled,unread:n}}));";
 s=replaceOnce(s,event,"window.dispatchEvent(new CustomEvent('frame:alerts-changed',{detail:independent.combined(state.enabled,n)}));");
 const panel='  document.body.append(panel);';
 s=replaceOnce(s,panel,panel+'\n  independent.mountAlerts(panel);');
 const summary=' window.frame134AlertSummary=()=>({enabled:state.enabled,unread:state.items.filter(x=>!x.read).length});';
 s=replaceOnce(s,summary,' window.frame134AlertSummary=()=>independent.combined(state.enabled,state.items.filter(x=>!x.read).length);');
 return s;
}
function patchHTML(html){
 const tag=html.match(/<script src="\.\/assets\/frame-independent-search\.js\?v=[^"]+"><\/script>/)?.[0];
 if(!tag)throw Error('Independent search script missing');
 html=replaceOnce(html,tag,tag.replace(/v=[^"]+/,'v=146-api4')+'<script src="./assets/frame-independent-links.js?v=146-api4"></script>');
 html=replaceOnce(html,'145.1 · API beta','145.3 · API beta');
 html=replaceOnce(html,'frame-independent-schedule.js?v=145-api2','frame-independent-schedule.js?v=146-api4');
 const alertTag=html.match(/<script src="\.\/assets\/frame-134-alerts\.js\?v=[^"]+"><\/script>/)?.[0];
 if(!alertTag)throw Error('Alert script missing');
 html=replaceOnce(html,alertTag,alertTag.replace(/v=[^"]+/,'v=146-api4'));
 html=replaceOnce(html,'</head>','<link rel="stylesheet" href="./assets/frame-independent-links.css?v=146-api4"></head>');
 return html;
}
function run(out){
 const assets=path.join(out,'assets'),index=path.join(out,'index.html'),alerts=path.join(assets,'frame-134-alerts.js');
 const html=patchHTML(fs.readFileSync(index,'utf8')),code=patchAlerts(fs.readFileSync(alerts,'utf8'));
 for(const [src,dst] of [['season-links.js','frame-independent-links.js'],['season-links.css','frame-independent-links.css']])fs.copyFileSync(path.join(__dirname,'../play-integration',src),path.join(assets,dst));
 fs.writeFileSync(alerts,code);fs.writeFileSync(index,html);
 console.log('FRAME 145.3: optional Android background TVmaze notifications in the isolated APK beta.');
}
module.exports={patchAlerts,patchHTML,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2])}
