/* Warm the existing world artwork, never substitute or change a scene. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else api.mount(root);
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const WORLDS=['shadow','leaf','blade','curse'],SECTIONS=['home','discover','schedule','library','settings'];
const KEY='frame_selected_universe_v1';
function scene(world,section='home'){
 if(section==='search')section='discover';
 return WORLDS.includes(world)&&SECTIONS.includes(section)?'./assets/frame-original-'+world+'-'+section+'.webp':null;
}
function selected(storage){try{const value=storage.getItem(KEY);return value===null?'shadow':value}catch{return 'shadow'}}
function canWarm(connection){return !connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType)}
function mount(win){
 const doc=win.document,done=new Set(),pending=new Map(),queue=[];
 let body=null,idle=false;
 function storageWorld(){try{return selected(win.localStorage)}catch{return 'shadow'}}
 function world(){return body?.dataset.frameUniverse||storageWorld()}
 function section(){return body?.dataset.frameSection||'home'}
 function start(url,priority){
  if(!url||done.has(url)||pending.has(url)||win.navigator.onLine===false)return;
  const im=new win.Image();pending.set(url,im);im.fetchPriority=priority;im.decoding='async';
  const finish=ok=>{if(pending.get(url)!==im)return;pending.delete(url);if(ok)done.add(url);pump()};
  im.onload=()=>finish(true);im.onerror=()=>finish(false);im.src=url;
 }
 function pump(){
  if(!idle||doc.hidden||!canWarm(win.navigator.connection)||win.navigator.onLine===false)return;
  // Never crowd poster/catalog traffic with the full set of backgrounds.
  if(pending.size||!queue.length)return;
  const url=queue.shift();if(done.has(url)){pump();return}start(url,'low');
 }
 function addFan(world,includePicker=false){
  queue.length=0;
  const urls=SECTIONS.map(s=>scene(world,s));
  if(includePicker)urls.unshift(...WORLDS.map(w=>scene(w,section())),...WORLDS.map(w=>'./assets/frame-original-'+w+'.webp'));
  for(const url of new Set(urls.filter(Boolean)))if(!done.has(url)&&!pending.has(url))queue.push(url);
  pump();
 }
 function current(){start(scene(world(),section()),'high');addFan(world())}
 // Start the user's selected home art before the old controllers mount.
 start(scene(storageWorld(),'home'),'high');
 function ready(){
  body=doc.body;if(!body)return;
  current();
  const observer=new win.MutationObserver(current);
  observer.observe(body,{attributes:true,attributeFilter:['data-frame-universe','data-frame-section']});
  win.addEventListener('frame:world-changed',current);
  const intent=e=>{
   const el=e.target?.closest?.('[data-universe],[data-nav],#frame-universe-open');
   if(!el||!canWarm(win.navigator.connection))return;
   if(el.id==='frame-universe-open'){addFan(world(),true);return}
   const url=el.dataset.universe?scene(el.dataset.universe,section()):scene(world(),el.dataset.nav);
   if(url&&!done.has(url)&&!pending.has(url)){const i=queue.indexOf(url);if(i!==-1)queue.splice(i,1);queue.unshift(url);pump()}
  };
  for(const event of ['pointerover','pointerdown','focusin'])doc.addEventListener(event,intent,{passive:true});
  doc.addEventListener('visibilitychange',pump);
  win.addEventListener('online',current);
  const begin=()=>{const fn=()=>{idle=true;addFan(world())};if(win.requestIdleCallback)win.requestIdleCallback(fn,{timeout:2500});else win.setTimeout(fn,700)};
  const picker=doc.getElementById?.('frame-universe-picker');
  if(picker){const pickerObserver=new win.MutationObserver(()=>{if(!picker.hidden)addFan(world(),true)});pickerObserver.observe(picker,{attributes:true,attributeFilter:['hidden']})}
  // Do not wait for window.load: slow remote posters would hold up local artwork.
  begin();
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
}
return {scene,selected,canWarm,mount,WORLDS,SECTIONS};
});
