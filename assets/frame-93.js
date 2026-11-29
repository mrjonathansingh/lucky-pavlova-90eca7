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
    '<div class="frame93-feature" aria-label="Solo Leveling spotlight">'+
      '<div class="frame93-feature-content">'+
        '<div class="frame95-spotlight-copy"><small>SHADOW MONARCH • FEATURED STORY</small><strong>Solo Leveling</strong>'+
        '<p>Once known as the weakest hunter, Jinwoo discovers a path to power no one else can follow.</p></div>'+
        '<div class="frame95-spotlight-actions">'+
          '<button type="button" data-frame93="solo">Explore anime ↗</button>'+
          '<button type="button" class="frame95-secondary" data-frame93="picks" aria-expanded="false">More action picks +</button>'+
        '</div>'+
      '</div>'+
      '<div class="frame95-pick-list" hidden aria-label="More action anime">'+
        '<button type="button" data-frame93-query="Tower of God">Tower of God ↗</button>'+
        '<button type="button" data-frame93-query="The God of High School">The God of High School ↗</button>'+
        '<button type="button" data-frame93-query="Shangri-La Frontier">Shangri-La Frontier ↗</button>'+
      '</div>'+
    '</div>';
  const searchAnime=term=>{
    document.querySelector('.bottom [data-nav="search"]')?.click();
    const input=document.getElementById('query');
    if(input){
      input.value=term;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
  };
  extras.addEventListener('click',event=>{
    const button=event.target.closest('[data-frame93],[data-frame93-query]');
    if(!button)return;
    if(button.hasAttribute('data-frame93-query')){searchAnime(button.dataset.frame93Query);return}
    const action=button.dataset.frame93;
    if(action==='solo'){
      searchAnime('Solo Leveling');
    }else if(action==='picks'){
      const picks=extras.querySelector('.frame95-pick-list');
      if(!picks)return;
      picks.hidden=!picks.hidden;
      button.setAttribute('aria-expanded',String(!picks.hidden));
      button.textContent=picks.hidden?'More action picks +':'Hide action picks −';
    }else if(action==='library'){
      document.querySelector('.bottom [data-nav="library"]')?.click();
    }else if(action==='discover'||action==='popular'){
      document.querySelector('.bottom [data-nav="discover"]')?.click();
      if(action==='popular')document.querySelector('.tabs [data-view="popular"]')?.click();
    }
  });
  const header=document.querySelector('.app > header.top');
  if(header){
    const action=document.createElement('button');
    action.type='button';
    action.className='frame95-header-action';
    action.setAttribute('aria-label','Explore Solo Leveling anime');
    action.innerHTML='<span>MONARCH FILE</span><strong>Explore Jinwoo ↗</strong>';
    header.appendChild(action);
    action.addEventListener('click',()=>searchAnime('Solo Leveling'));
  }
  const sync=()=>{extras.hidden=!document.body.classList.contains('frame-home-mode')};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  sync();
})();
