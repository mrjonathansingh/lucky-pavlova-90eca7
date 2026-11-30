/* FRAME 105 — section-specific Monarch worlds; no saved-data changes. */
(()=>{
  'use strict';
  const body=document.body;
  const nav=document.querySelector('nav.bottom');
  if(!nav)return;
  const discover=document.getElementById('discover');
  const library=document.getElementById('library');
  if(!discover||!library)return;
  const htmlSafe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const blue=document.createElement('section');
  blue.className='frame105-world-banner frame105-ice-banner';
  blue.setAttribute('aria-label','Ice blue shadow army discovery');
  blue.innerHTML=
    '<div class="frame105-world-art" aria-hidden="true"></div>'+
    '<div class="frame105-world-content">'+
      '<span class="frame105-world-kicker"><span class="frame105-world-glyph">✦</span> SHADOW REALM · ICE BLUE</span>'+
      '<h2>Enter the Shadow Realm</h2>'+
      '<p>Explore new stories. Summon your next obsession.</p>'+
      '<span class="frame105-world-meta">DISCOVER · THE BLUE LEGION</span>'+
    '</div>';
  discover.insertBefore(blue,discover.firstChild);
  const green=document.createElement('section');
  green.className='frame105-world-banner frame105-emerald-banner';
  green.setAttribute('aria-label','Emerald shadow legion watchlist');
  green.innerHTML=
    '<div class="frame105-world-art" aria-hidden="true"></div>'+
    '<div class="frame105-world-content">'+
      '<span class="frame105-world-kicker"><span class="frame105-world-glyph">✦</span> SHADOW LEGION · EMERALD</span>'+
      '<h2>My Shadow Archive</h2>'+
      '<p>Your anime. Your progress. Your legion of stories.</p>'+
      '<span class="frame105-world-meta">MY LIST · EVERY SEASON, ONE DESTINY</span>'+
    '</div>';
  library.insertBefore(green,library.firstChild);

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