/* FRAME 136 — world presentation, optional catalog art and original Shadow restoration. */
(()=>{
 'use strict';
 const choices=window.frame136WorldChoices||[],panel=document.getElementById('frame-universe-picker'),opener=document.getElementById('frame-universe-open');
 if(!panel||!opener||!choices.length)return;
 const body=document.body,KEY='frame136_world_art_v1';
 const valid=url=>typeof url==='string'&&/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s"'\\]*)?$/i.test(url);
 const localShadow='./assets/frame-114-statue.webp?v=132';
 let cache={};try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');if(value&&typeof value==='object'&&!Array.isArray(value))cache=value}catch{}
 const labels={
  shadow:['THE MONARCH’S VAULT','My Shadow Archive','Your collection. Your journey.','THE ANIME CHRONICLE'],
  leaf:['THE HIDDEN VILLAGE','My Ninja Archive','Every story is a new mission.','MISSION CHRONICLE'],
  voyage:['THE GRAND VOYAGE','My Logbook','Chart your next adventure.','VOYAGE CHRONICLE'],
  blade:['THE CRIMSON BLADE','My Slayer Archive','Every journey begins at dawn.','SLAYER CHRONICLE'],
  curse:['THE CURSED REALM','My Domain','Your stories. Your domain.','DOMAIN CHRONICLE'],
  walls:['BEYOND THE WALLS','My Expedition','Discover what lies beyond.','EXPEDITION CHRONICLE'],
  classic:['YOUR PERSONAL COLLECTION','My anime archive','Every story, right where you left it.','ANIME CHRONICLE']
 };
 const nameFor=id=>choices.find(x=>x.id===id)?.name||choices[0].name;
 const artFor=id=>id==='shadow'?localShadow:valid(cache[id]?.url)?cache[id].url:'';
 window.frame137WorldArt=artFor;
 function setArt(node,url){
  if(!node)return;
  if(url)node.style.setProperty('--frame136-art','url('+JSON.stringify(url)+')');
  else node.style.removeProperty('--frame136-art');
 }
 function apply(){
  const id=body.dataset.frameUniverse||'shadow',copy=labels[id]||labels.shadow;
  body.dataset.frame136World=id;
  const title=document.querySelector('.frame106-library-title');
  if(title){title.querySelector('small').textContent=copy[0];title.querySelector('h1').textContent=copy[1];title.querySelector('p').textContent=copy[2]}
  const heading=document.querySelector('#frame108-calendar header small');if(heading)heading.textContent=copy[3];
  const name=document.querySelector('#frame135-settings [data-setting="worlds"] small');if(name)name.textContent=nameFor(id);
  const home=document.getElementById('frame-world-label');if(home)home.textContent=nameFor(id);
  // Never override the original Shadow section artwork.
  setArt(body,id==='shadow'||id==='classic'?'':artFor(id));
  for(const b of panel.querySelectorAll('[data-universe]'))setArt(b,artFor(b.dataset.universe));
 }
 let running=null;
 async function load(ids){
  const wanted=choices.filter(w=>ids.includes(w.id)&&w.mal&&w.id!=='shadow'&&(!cache[w.id]||Date.now()-Number(cache[w.id].time)>7*86400000));
  if(!wanted.length)return;
  if(running){await running;return}
  running=(async()=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
   try{
    const query='query($ids:[Int]){Page(page:1,perPage:20){media(idMal_in:$ids,type:ANIME){idMal bannerImage coverImage{extraLarge large}}}}';
    const response=await fetch('https://graphql.anilist.co',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},signal:controller.signal,body:JSON.stringify({query,variables:{ids:wanted.map(w=>w.mal)}})});
    const json=await response.json();if(!response.ok||json.errors?.length||!Array.isArray(json.data?.Page?.media))return;
    for(const w of wanted){
     const m=json.data.Page.media.find(a=>a.idMal===w.mal);
     const url=valid(m?.bannerImage)?m.bannerImage:valid(m?.coverImage?.extraLarge)?m.coverImage.extraLarge:valid(m?.coverImage?.large)?m.coverImage.large:'';
     cache[w.id]={url,time:Date.now()};
    }
    try{localStorage.setItem(KEY,JSON.stringify(cache))}catch{}
    apply();window.dispatchEvent(new Event('frame:world-art-ready'));
   }catch{}finally{clearTimeout(timer)}
  })();
  try{await running}finally{running=null}
 }
 let returnFocus=null;
 opener.addEventListener('click',()=>{if(!panel.hidden)returnFocus=document.activeElement});
 const watchPanel=new MutationObserver(()=>{
  if(!panel.hidden){apply();load(choices.map(w=>w.id));panel.querySelector('[data-universe-close]')?.focus()}
  else if(returnFocus){returnFocus.focus();returnFocus=null}
 });
 watchPanel.observe(panel,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();panel.hidden=true}});
 window.addEventListener('frame:world-changed',e=>{apply();load([e.detail.id])});
 // Home's old random color switch now opens the same explicit picker.
 window.frameCycleWorld=()=>opener.click();
 apply();
 // No world-art network request during a Shadow/Original cold start.
 setTimeout(()=>{const id=body.dataset.frameUniverse;if(id&&id!=='shadow'&&id!=='classic')load([id])},12000);
})();
