/* FRAME 106 — section-specific Monarch worlds; no saved-data changes. */
(()=>{
  'use strict';
  const body=document.body;
  const nav=document.querySelector('nav.bottom');
  if(!nav)return;
  const discover=document.getElementById('discover');
  const library=document.getElementById('library');
  if(!discover||!library)return;
  const heading=document.querySelector('.hero h1');
  if(heading)heading.innerHTML='Find your next<br><em>obsession.</em>';
  const archive=document.createElement('header');
  archive.className='frame106-library-title';
  archive.innerHTML='<small>SHADOW LEGION · EMERALD</small><h1>My Shadow Archive</h1><p>Your anime. Your progress. Your legion of stories.</p>';
  library.prepend(archive);
  const input=document.getElementById('query');
  const searchLabel=input?.closest('.search');
  searchLabel?.addEventListener('click',()=>{
    if(body.dataset.frameSection==='discover'){
      nav.querySelector('[data-nav="search"]')?.click();
      input.focus();
    }
  });
  input?.addEventListener('focus',()=>{
    if(body.dataset.frameSection==='discover'&&!body.classList.contains('frame-search-mode')){
      nav.querySelector('[data-nav="search"]')?.click();
      input.focus();
    }
  });
  // The already functioning nav owns routing; this decorates the active page only.
  function sync(){
    let next='home';
    if(body.classList.contains('frame-search-mode')||nav.querySelector('[data-nav="search"].on'))next='search';
    else if(!library.classList.contains('hidden')||nav.querySelector('[data-nav="library"].on'))next='library';
    else if(body.classList.contains('frame-home-mode')||nav.querySelector('[data-nav="home"].on'))next='home';
    else if(!discover.classList.contains('hidden'))next='discover';
    body.dataset.frameSection=next;
    const brand=document.querySelector('.frame100-desktop-brand');
    if(brand)brand.dataset.monarchWorld=next;
  }
  let queued=false;
  function schedule(){
    if(queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;sync()});
  }
  const observer=new MutationObserver(schedule);
  observer.observe(body,{attributes:true,attributeFilter:['class']});
  observer.observe(discover,{attributes:true,attributeFilter:['class']});
  observer.observe(library,{attributes:true,attributeFilter:['class']});
  for(const b of nav.querySelectorAll('button[data-nav]')){
    observer.observe(b,{attributes:true,attributeFilter:['class']});
  }
  nav.addEventListener('click',schedule);
  document.querySelector('.tabs')?.addEventListener('click',schedule);
  window.addEventListener('popstate',schedule);
  sync();
})();