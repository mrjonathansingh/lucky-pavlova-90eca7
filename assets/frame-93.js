/* FRAME 93 — focused home refinements, no decorative companions. */
(()=>{
  'use strict';
  document.querySelector('.frame-theme-picker')?.remove();
  document.getElementById('frame-companion')?.remove();
  document.documentElement.style.setProperty('--frame-accent','#b58bf5');
  document.documentElement.style.setProperty('--frame-theme-glow','#20152f');
  document.documentElement.dataset.frameTheme='violet';
  try{localStorage.setItem('frame_theme_v1','violet')}catch{}
  const home=document.getElementById('frame-home');
  if(!home)return;
  const extras=document.createElement('section');
  extras.className='frame93-extras';
  extras.setAttribute('aria-label','Featured anime and quick navigation');
  extras.innerHTML=
    '<div class="frame93-links">'+
    '<button type="button" data-frame93="discover"><span aria-hidden="true">⌕</span> Discover</button>'+
    '<button type="button" data-frame93="popular"><span aria-hidden="true">◈</span> Top anime</button>'+
    '<button type="button" data-frame93="library"><span aria-hidden="true">▣</span> My list</button>'+
    '</div>'+
    '<div class="frame93-feature"><div class="frame93-feature-content">'+
    '<div><small>FEATURED • SHADOW MONARCH</small><strong>Solo Leveling</strong></div>'+
    '<button type="button" data-frame93="solo">Explore series ↗</button>'+
    '</div></div>';
  home.before(extras);
  extras.addEventListener('click',event=>{
    const button=event.target.closest('[data-frame93]');
    if(!button)return;
    const action=button.dataset.frame93;
    if(action==='solo'){
      document.querySelector('.bottom [data-nav="search"]')?.click();
      const input=document.getElementById('query');
      if(input){
        input.value='Solo Leveling';
        input.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }else if(action==='library'){
      document.querySelector('.bottom [data-nav="library"]')?.click();
    }else if(action==='discover'||action==='popular'){
      document.querySelector('.bottom [data-nav="discover"]')?.click();
      if(action==='popular')document.querySelector('.tabs [data-view="popular"]')?.click();
    }
  });
  const sync=()=>{extras.hidden=!document.body.classList.contains('frame-home-mode')};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  sync();
})();
