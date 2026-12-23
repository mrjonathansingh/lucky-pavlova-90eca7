'use strict';
// Preview output only: retain the original renderer and data path as the default.
const fs=require('node:fs'),path=require('node:path');
function replaceOnce(s,needle,next){
 const at=s.indexOf(needle);
 if(at<0||s.indexOf(needle,at+needle.length)>=0)throw Error('Schedule preview hook changed: '+needle.slice(0,100));
 return s.slice(0,at)+next+s.slice(at+needle.length);
}
function patchController(s){
 const controls="  const output=calendar.querySelector('[data-airings]'), filter=calendar.querySelector('input');";
 s=replaceOnce(s,controls,controls+`
  const independent=window.FrameIndependentSchedule.mount(calendar,{nav,input,onChange:()=>{
    if(!independent.enabled()){entries=[];output.replaceChildren();delete output.dataset.frame121Prepared;}
    loadCalendar();
  }});`);
 const warm='  window.frameWarmSchedule=function(){';
 s=replaceOnce(s,warm,warm+'\n    if(independent.enabled())return Promise.resolve(true);');
 const signal='    const signal=airingController.signal;';
 s=replaceOnce(s,signal,signal+'\n    if(independent.enabled()){await independent.load(offset);return;}\n    independent.cancel();');
 const timer='  setInterval(()=>{if(active)updateCountdowns()},30000);';
 s=replaceOnce(s,timer,'  setInterval(()=>{if(active){updateCountdowns();independent.tick();}},30000);');
 const close='active=false;calendar.hidden=true;requestId++;airingController?.abort();';
 const instances=s.split(close).length-1;
 if(instances!==2)throw Error('Schedule navigation hook changed');
 s=s.replaceAll(close,close+'independent.cancel();');
 return s;
}
function patchHTML(html){
 const tag=html.match(/<script src="\.\/assets\/frame-105-worlds\.js\?v=[^"]+"><\/script>/)?.[0];
 if(!tag||!html.includes('frame-independent-provider.js'))throw Error('Schedule script or provider missing');
 html=replaceOnce(html,tag,'<script src="./assets/frame-independent-schedule.js?v=145-api2"></script>'+tag.replace(/v=[^"]+/,'v=145-api2'));
 html=replaceOnce(html,'145 · Living worlds','145.1 · API beta');
 html=replaceOnce(html,'Other tracker features still use existing APIs.','Schedule offers an optional TVmaze preview; other tracker features still use existing APIs.');
 return html;
}
function run(out){
 const assets=path.join(out,'assets'),index=path.join(out,'index.html'),controller=path.join(assets,'frame-105-worlds.js');
 const html=patchHTML(fs.readFileSync(index,'utf8')),code=patchController(fs.readFileSync(controller,'utf8'));
 fs.copyFileSync(path.join(__dirname,'../play-integration/schedule.js'),path.join(assets,'frame-independent-schedule.js'));
 fs.writeFileSync(controller,code);fs.writeFileSync(index,html);
 console.log('FRAME 145.1 optional independent TVmaze schedule integrated; legacy schedule retained.');
}
module.exports={replaceOnce,patchController,patchHTML,run};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2]);}
