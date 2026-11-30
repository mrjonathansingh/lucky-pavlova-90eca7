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

  const screen=document.getElementById('frame-search-screen');
  const suggestions=document.createElement('div');
  suggestions.className='frame107-suggestions';
  screen?.querySelector('#frame-search-controls')?.after(suggestions);
  let recent=[];
  try{recent=JSON.parse(localStorage.getItem('frame107_recent')||'[]');if(!Array.isArray(recent))recent=[]}catch{}
  function renderSuggestions(){
    suggestions.replaceChildren();
    const group=(title,terms)=>{
      if(!terms.length)return;
      const h=document.createElement('h3');h.textContent=title;suggestions.append(h);
      terms.forEach(term=>{const b=document.createElement('button');b.type='button';b.textContent=term;b.onclick=()=>{input.value=term;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()};suggestions.append(b)});
    };
    group('Recent searches',recent);
    group('Explore titles',['Solo Leveling','Frieren','One Piece','Jujutsu Kaisen']);
    suggestions.hidden=!!input?.value.trim();
  }
  let rememberTimer;
  input?.addEventListener('input',()=>{
    renderSuggestions();clearTimeout(rememberTimer);
    const q=input.value.trim();
    if(q.length>=2)rememberTimer=setTimeout(()=>{recent=[q,...recent.filter(x=>x!==q)].slice(0,6);try{localStorage.setItem('frame107_recent',JSON.stringify(recent))}catch{}},1200);
  });
  renderSuggestions();
  const searchContent=screen?.querySelector('#frame-search-content');
  function syncSearch(){
    if(!screen)return;
    const active=body.classList.contains('frame-search-mode');
    if(active){renderSuggestions();if(searchContent)searchContent.hidden=!input.value.trim()}
  }
  input?.addEventListener('input',syncSearch);
  new MutationObserver(syncSearch).observe(body,{attributes:true,attributeFilter:['class']});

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