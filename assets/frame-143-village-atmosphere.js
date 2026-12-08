/* FRAME 143 — Hidden Village atmosphere. Presentation only, existing saved progress is read-only. */
(function(){
 'use strict';
 const KEY='frame_fresh_library_v1';
 function phase(hour){return hour<5?'night':hour<8?'dawn':hour<17?'day':hour<20?'dusk':'night'}
 function watchedMap(items){const map=new Map();if(!Array.isArray(items))return map;for(const item of items){if(item&&item.id!=null){const n=Number(item.watched);if(Number.isFinite(n)&&n>=0)map.set(String(item.id),Math.floor(n))}}return map}
 function increased(before,after){for(const [id,n] of after)if(before.has(id)&&n>before.get(id))return true;return false}
 if(typeof module==='object'&&module.exports){module.exports={phase,watchedMap,increased};return}
 const body=document.body,app=document.querySelector('.app');if(!app)return;
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const active=()=>body.dataset.frameUniverse==='leaf';
 let entered=false,layer=null,clock=null,entryTimer=null,pulseTimer=null,intent=null;
 function read(){try{return watchedMap(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{return new Map()}}
 function light(){if(active()&&!document.hidden)body.dataset.frame143Light=phase(new Date().getHours())}
 function clearPulse(){clearTimeout(pulseTimer);pulseTimer=null;delete body.dataset.frame143Pulse}
 function clearEntry(){clearTimeout(entryTimer);entryTimer=null;delete body.dataset.frame143Entry}
 function stop(){clearInterval(clock);clock=null;clearEntry();clearPulse();intent=null;delete body.dataset.frame143Light;if(layer){layer.remove();layer=null}}
 function mount(){if(layer)return;layer=document.createElement('div');layer.className='frame143-air';layer.setAttribute('aria-hidden','true');for(let i=0;i<6;i++){const leaf=document.createElement('i');layer.append(leaf)}app.prepend(layer)}
 function sync(animate=false){
  if(!active()){if(entered||layer)stop();entered=false;return}
  const was=entered;entered=true;mount();light();
  if(!clock&&!document.hidden)clock=setInterval(light,60000);
  if(!was&&animate&&!motion.matches&&!document.hidden){body.dataset.frame143Entry='on';entryTimer=setTimeout(clearEntry,800)}
 }
 function arm(e){
  if(!active()||document.hidden||motion.matches||!e.isTrusted)return;
  const el=e.target instanceof Element?e.target.closest('[data-episode-number],[data-action="plus"],[data-action="jump"],[data-series-edit="watched"]'):null;
  if(!el||el.disabled)return;
  if(e.type==='click'&&el.matches('input,select'))return;
  if(e.type==='change'&&!el.matches('[data-action="jump"],[data-series-edit="watched"]'))return;
  const token={before:read()};intent=token;
  // The existing tracker saves synchronously during its own click/change handler.
  queueMicrotask(()=>{if(intent===token)intent=null});
 }
 function feedback(){
  if(!intent||!active()||document.hidden||motion.matches)return;
  const before=intent.before;intent=null;
  if(!increased(before,read()))return;
  clearPulse();body.dataset.frame143Pulse='on';pulseTimer=setTimeout(clearPulse,850);
 }
 document.addEventListener('click',arm,true);document.addEventListener('change',arm,true);
 window.addEventListener('frame:library-updated',feedback);
 window.addEventListener('frame:world-changed',()=>sync(true));
 const observer=new MutationObserver(()=>sync(true));observer.observe(body,{attributes:true,attributeFilter:['data-frame-universe']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInterval(clock);clock=null;clearEntry();clearPulse();intent=null}else sync()});
 const preference=()=>{if(motion.matches){clearEntry();clearPulse();intent=null}};
 if(motion.addEventListener)motion.addEventListener('change',preference);else motion.addListener(preference);
 sync(false);
})();
