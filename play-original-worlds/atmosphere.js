/* Presentation only; no data changes, no timers or network requests. */
(()=>{'use strict';const body=document.body;if(!body||document.getElementById('frame-original-atmosphere'))return;
const layer=document.createElement('div');layer.id='frame-original-atmosphere';layer.setAttribute('aria-hidden','true');
for(let i=0;i<15;i++){const dot=document.createElement('i');dot.style.cssText='--x:'+((i*37+9)%100)+'%;--s:'+(2+i%4)+'px;--t:'+(11+i%7)+'s;--d:-'+(i*2.17)+'s';layer.append(dot)}
body.append(layer);const reduced=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{body.dataset.frameOriginalMotion=!document.hidden&&!reduced.matches?'on':'off'};document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);sync();
})();
