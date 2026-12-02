/* FRAME 136 — world presentation, optional catalog art and original Shadow restoration. */
(()=>{
 'use strict';
 const choices=window.frame136WorldChoices||[],panel=document.getElementById('frame-universe-picker'),opener=document.getElementById('frame-universe-open');
 if(!panel||!opener||!choices.length)return;
 const body=document.body;
 const localShadow='./assets/frame-114-statue.webp?v=132';
 const classicArt='./assets/frame-139-eclipse.svg';
 const cinematicArt=Object.freeze({
  "shadow": "https://images.wallpapersden.com/image/download/solo-leveling-arise-anime-gaming_bmdubmyUmZqaraWkpJRobWllrWdpZWU.jpg",
  "leaf": "./assets/frame139-leaf-home.webp",
  "voyage": "https://images6.alphacoders.com/123/1234683.jpg",
  "blade": "./assets/frame139-blade-home.webp?v=1397",
  "curse": "https://images.alphacoders.com/128/1286721.jpg",
  "walls": "https://images7.alphacoders.com/607/607711.jpg",
  "classic": "./assets/frame-139-eclipse.svg"
});
 const descriptions={
  shadow:'Rule your anime journey alongside the Shadow Monarch.',
  leaf:'A world of ninjas, bonds and endless determination.',
  voyage:'Set sail for adventure, freedom and the ultimate treasure.',
  blade:'A world of blades, demons and unbreakable resolve.',
  curse:'A world of curses, sorcerers and overwhelming power.',
  walls:'A world of survival, freedom and the truth beyond the walls.',
  classic:'A clean, timeless world for anime lovers.'
 };
 const symbols={shadow:'♛',leaf:'◎',voyage:'⚓',blade:'✳',curse:'∞',walls:'✦',classic:'♛'};
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Anime Worlds');
 panel.classList.add('frame139-worlds');
 panel.querySelector('.frame-universe-head strong').textContent='Anime Worlds';
 panel.querySelector('p').textContent='A new look, a new atmosphere, the same FRAME.';
 for(const button of panel.querySelectorAll('[data-universe]')){
  const id=button.dataset.universe,label=button.querySelector('.frame136-world-label');
  const symbol=document.createElement('span');symbol.className='frame139-symbol';symbol.textContent=symbols[id]||'✦';symbol.setAttribute('aria-hidden','true');
  const desc=document.createElement('span');desc.className='frame139-description';desc.textContent=descriptions[id]||'';
  const current=document.createElement('span');current.className='frame139-current';current.textContent='✓ Current world';current.setAttribute('aria-hidden','true');
  label.prepend(symbol);label.append(desc,current);
  const arrow=document.createElement('span');arrow.className='frame139-arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');button.append(arrow);
 }
 const labels={
  shadow:['THE MONARCH’S VAULT','My Shadow Archive','Your collection. Your journey.','THE ANIME CHRONICLE'],
  leaf:['THE HIDDEN VILLAGE','My Ninja Archive','Every story is a new mission.','MISSION CHRONICLE'],
  voyage:['THE GRAND VOYAGE','My Logbook','Chart your next adventure.','VOYAGE CHRONICLE'],
  blade:['THE CRIMSON BLADE','My List','Every journey begins at dawn.','SLAYER CHRONICLE'],
  curse:['THE CURSED REALM','My Domain','Your stories. Your domain.','DOMAIN CHRONICLE'],
  walls:['BEYOND THE WALLS','My Expedition','Discover what lies beyond.','EXPEDITION CHRONICLE'],
  classic:['YOUR PERSONAL COLLECTION','My anime archive','Every story, right where you left it.','ANIME CHRONICLE']
 };
 const nameFor=id=>choices.find(x=>x.id===id)?.name||choices[0].name;
 const artFor=id=>id==='shadow'?localShadow:cinematicArt[id]||'';
 const pickerArt=id=>id==='leaf'?'./assets/frame139-leaf-settings.webp':id==='blade'?'./assets/frame139-blade-upper-moons.webp':cinematicArt[id]||artFor(id);
 const sectionArt=id=>cinematicArt[id]||artFor(id);
 const resolveBladeArt=url=>typeof url==='string'&&url.startsWith('./assets/frame139-blade-')?new URL(url,document.baseURI).href:url;
 function setArt(node,url){
  if(!node)return;
  url=resolveBladeArt(url);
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
  // Secondary artwork is available only for non-Shadow world section backgrounds.
  const alt=id!=='shadow'&&id!=='classic'?sectionArt(id):id==='classic'?classicArt:'';
  if(alt)body.style.setProperty('--frame139-section-art','url('+JSON.stringify(resolveBladeArt(alt))+')');else body.style.removeProperty('--frame139-section-art');
  // Artwork is a presentation-only layer. No extra anime API calls or changes to data.
  body.dataset.frame139Theme=id;
  if(id!=='shadow'){
   const image=sectionArt(id);
   body.style.setProperty('--frame139-cinematic','url('+JSON.stringify(resolveBladeArt(image))+')');
   body.style.setProperty('--frame139-world-name',JSON.stringify(nameFor(id)));
  }else{
   body.style.removeProperty('--frame139-cinematic');
   body.style.removeProperty('--frame139-world-name');
  }
  for(const b of panel.querySelectorAll('[data-universe]'))setArt(b,pickerArt(b.dataset.universe));
 }
 let returnFocus=null;
 opener.addEventListener('click',()=>{if(!panel.hidden)returnFocus=document.activeElement});
 const watchPanel=new MutationObserver(()=>{
  if(!panel.hidden){apply();panel.querySelector('[data-universe-close]')?.focus()}
  else if(returnFocus){returnFocus.focus();returnFocus=null}
 });
 watchPanel.observe(panel,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();panel.hidden=true}});
 window.addEventListener('frame:world-changed',apply);
 // Home's old random color switch now opens the same explicit picker.
 window.frameCycleWorld=()=>opener.click();
 apply();

 // Crimson Blade copy only: native DOM remains real and all original labels restore on exit.
 const bladeCopy=new Map();
 let bladeMovedTrending=false;
 function bladeHomeOrder(active){
  const home=document.getElementById('frame-home'),trend=document.querySelector('.app>.frame-trending');
  if(!home||!trend||home.parentNode!==trend.parentNode)return;
  if(active){
   if(trend.compareDocumentPosition(home)&Node.DOCUMENT_POSITION_FOLLOWING){home.after(trend);bladeMovedTrending=true}
  }else if(bladeMovedTrending){home.before(trend);bladeMovedTrending=false}
 }
 function bladeLabel(node,value){
  if(!node)return;
  if(!bladeCopy.has(node))bladeCopy.set(node,node.innerHTML);
  if(node.textContent!==value)node.textContent=value;
 }
 function bladeTitles(){
  const active=body.dataset.frameUniverse==='blade';
  bladeHomeOrder(active);
  if(!active){
   for(const [node,original] of bladeCopy){if(node.isConnected)node.innerHTML=original}
   bladeCopy.clear();return;
  }
  for(const node of bladeCopy.keys())if(!node.isConnected)bladeCopy.delete(node);
  bladeLabel(document.querySelector('#frame-home .frame-landing-eyebrow'),'CRIMSON BLADE');
  bladeLabel(document.querySelector('#frame-home .frame-landing-heading h1'),'Demon Slayer World');
  bladeLabel(document.querySelector('#frame-home .frame-landing-heading p'),'Every journey begins at dawn.');
  bladeLabel(document.querySelector('.hero h1'),'Discover');
  bladeLabel(document.querySelector('.hero p'),'Explore anime, seasons and more.');
  bladeLabel(document.querySelector('#frame108-calendar>header h1'),'Schedule');
 }
 const bladeHome=document.getElementById('frame-home');
 if(bladeHome)new MutationObserver(bladeTitles).observe(bladeHome,{childList:true,subtree:false});
 window.addEventListener('frame:world-changed',bladeTitles);
 bladeTitles();
 // No world-art network request during a Shadow/Original cold start.
 // Curated artwork is loaded by CSS only when visible. No startup requests to AniList for themes.
})();
