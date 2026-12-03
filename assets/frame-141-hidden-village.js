/* Hidden Village preview: reversible DOM order and Home copy, never touches storage. */
(()=>{
 'use strict';
 const body=document.body,home=document.getElementById('frame-home');
 if(!home)return;
 const trend=document.querySelector('.app>.frame-trending');
 const saved=new Map();
 let moved=false;
 const active=()=>body.dataset.frameUniverse==='leaf';
 function restore(){
  if(moved&&trend&&trend.parentNode===home.parentNode){home.before(trend);moved=false}
  for(const [node,original] of saved){if(node.isConnected)node.innerHTML=original}
  saved.clear();
 }
 function label(selector,value){
  const node=home.querySelector(selector);if(!node)return;
  if(!saved.has(node))saved.set(node,node.innerHTML);
  if(node.textContent!==value)node.textContent=value;
 }
 function apply(){
  if(!active())return;
  if(trend&&trend.parentNode===home.parentNode&&(trend.compareDocumentPosition(home)&Node.DOCUMENT_POSITION_FOLLOWING)){home.after(trend);moved=true}
  for(const node of saved.keys())if(!node.isConnected)saved.delete(node);
  label('.frame-landing-eyebrow','THE HIDDEN VILLAGE');
  label('.frame-landing-heading h1','Hidden Village');
  label('.frame-landing-heading p','Walk your own ninja path.');
  label('#frame-world-label','Hidden Village');
 }
 // Restore before existing world listeners run, so switching directly to another world
 // allows its own unchanged order and labels to take effect.
 window.addEventListener('frame:world-changed',()=>{if(!active())restore()},true);
 window.addEventListener('frame:world-changed',apply);
 new MutationObserver(apply).observe(home,{childList:true,subtree:false});
 apply();
})();
