/* FRAME 100 — real desktop sidebar links, built on existing FRAME routes. */
(()=>{
  'use strict';
  const nav=document.querySelector('nav.bottom');
  if(!nav||nav.querySelector('.frame100-desktop-brand'))return;

  const icon=(paths)=>'<svg class="frame100-menu-icon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
  const icons={
    activity:icon('<path d="M3 12h4l3-7 4 14 3-7h4"/>'),
    trending:icon('<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
    award:icon('<path d="m12 2 2.7 6.5 7 .5-5.4 4.5 1.7 6.8L12 17l-6 3.3 1.7-6.8L2.3 9l7-.5z"/>'),
    flame:icon('<path d="M12 22c4.4 0 7-3.5 7-7 0-4-2.5-6.6-3.2-7.2-.2 2.1-1 3.4-2.2 4.4C13.4 7.8 11 4 8.8 2 8.6 6 5 9 5 15c0 4 2.8 7 7 7Z"/>'),
    check:icon('<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>'),
    clock:icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    heart:icon('<path d="M20.8 4.6a5.2 5.2 0 0 0-7.3 0L12 6l-1.5-1.4a5.2 5.2 0 0 0-7.3 7.4L12 21l8.8-9a5.2 5.2 0 0 0 0-7.4Z"/>'),
    download:icon('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 17v4h16v-4"/>'),
    star:icon('<path d="m12 2 3.3 6.7L22 9.8l-5 5 .9 7.2-5.9-3.3L6.1 22 7 14.8l-5-5 6.7-1.1z"/>')
  };
  const entry=(id,label,symbol,badge=false)=>
    '<button class="frame100-extra-link" type="button" data-frame100-go="'+id+'" aria-label="'+label+'">'+
      symbol+'<span class="frame100-extra-label">'+label+'</span>'+
      (badge?'<span class="frame100-count" data-frame100-count="'+id+'">0</span>':'')+
    '</button>';
  const brand=document.createElement('div');
  brand.className='frame100-desktop-brand';
  brand.setAttribute('aria-hidden','true');
  brand.innerHTML='<span class="frame100-brand-emblem">♛</span><span class="frame100-brand-name">FRAME<span>.</span><small>ANIME COMMAND CENTER</small></span>';
  const mainLabel=document.createElement('p');
  mainLabel.className='frame100-main-label';
  mainLabel.textContent='MAIN MENU';
  nav.prepend(mainLabel);
  nav.prepend(brand);

  const extra=document.createElement('div');
  extra.className='frame100-desktop-extras';
  extra.innerHTML=
    '<section class="frame100-menu-group" aria-label="Anime discovery shortcuts">'+
      '<div class="frame100-menu-heading">EXPLORE</div>'+
      entry('trending','Trending now',icons.trending)+
      entry('popular','Top anime',icons.flame)+
      entry('jinwoo','Solo Leveling',icons.star)+
    '</section>'+
    '<section class="frame100-menu-group" aria-label="My list shortcuts">'+
      '<div class="frame100-menu-heading">MY COLLECTION</div>'+
      entry('watching','Watching',icons.activity,true)+
      entry('completed','Completed',icons.check,true)+
      entry('planned','Watch later',icons.clock,true)+
      entry('favorites','Favorites',icons.heart,true)+
    '</section>'+
    '<section class="frame100-menu-group frame100-tools" aria-label="Library tools">'+
      '<div class="frame100-menu-heading">TOOLS</div>'+
      entry('restore','Restore collection',icons.download)+
    '</section>'+
    '<div class="frame100-sidebar-summary" aria-label="Your library overview">'+
      '<div class="frame100-summary-title">YOUR LIBRARY <span data-frame100-total>0 seasons</span></div>'+
      '<div class="frame100-summary-bar" aria-hidden="true"><span data-frame100-complete></span></div>'+
      '<div class="frame100-summary-footer"><span data-frame100-completed>0 completed</span><span>Keep leveling up</span></div>'+
    '</div>';
  nav.append(extra);

  const KEY='frame_fresh_library_v1', META='frame_library_metadata_v1';
  const read=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key)||'null');return value??fallback}catch{return fallback}};
  const items=()=>{const value=read(KEY,[]);return Array.isArray(value)?value:[]};
  function refreshCounts(){
    const list=items(),meta=read(META,{});
    const stat={
      watching:list.filter(a=>a.status==='Watching').length,
      completed:list.filter(a=>a.status==='Completed').length,
      planned:list.filter(a=>(a.status||'Plan to Watch')==='Plan to Watch').length,
      favorites:list.filter(a=>meta?.[String(a.id)]?.favorite===true).length
    };
    for(const [id,num] of Object.entries(stat)){
      const dest=extra.querySelector('[data-frame100-count="'+id+'"]');
      if(dest)dest.textContent=String(num);
    }
    extra.querySelector('[data-frame100-total]').textContent=list.length+' '+(list.length===1?'season':'seasons');
    extra.querySelector('[data-frame100-completed]').textContent=stat.completed+' completed';
    extra.querySelector('[data-frame100-complete]').style.width=(list.length?(stat.completed/list.length*100):0).toFixed(1)+'%';
  }
  function navigate(section){
    const button=nav.querySelector('[data-nav="'+section+'"]');
    if(button)button.click();
    return !!button;
  }
  function clearQuickFilter(){
    document.querySelector('.frame-curation-bar [data-curation="all"]')?.click();
  }
  function goLibrary(status,curation){
    if(!navigate('library'))return;
    const select=document.getElementById('filter');
    if(select){
      const newValue=status||'All';
      if(select.value!==newValue){
        select.value=newValue;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      }
    }
    const seasonsMode=document.querySelector('.frame97-view-chooser [data-frame97-view="seasons"]');
    if(seasonsMode&&!seasonsMode.classList.contains('active'))seasonsMode.click();
    clearQuickFilter();
    if(curation)document.querySelector('.frame-curation-bar [data-curation="'+curation+'"]')?.click();
  }
  function showTop(){
    navigate('discover');
    document.querySelector('.tabs [data-view="popular"]')?.click();
  }
  function showTrending(){
    if(navigate('home')){
      const section=document.querySelector('.frame-trending');
      if(section)requestAnimationFrame(()=>section.scrollIntoView({behavior:'smooth',block:'start'}));
    }
  }
  function showJinwoo(){
    if(!navigate('search'))return;
    const query=document.getElementById('query');
    if(query){
      query.value='Solo Leveling';
      query.dispatchEvent(new Event('input',{bubbles:true}));
    }
  }
  const actions={
    trending:showTrending,
    popular:showTop,
    jinwoo:showJinwoo,
    watching:()=>goLibrary('Watching'),
    completed:()=>goLibrary('Completed'),
    planned:()=>goLibrary('Plan to Watch'),
    favorites:()=>goLibrary('All','favorites'),
    restore:()=>{
      goLibrary('All');
      const opener=document.querySelector('#library .frame98-entry .frame98-open');
      if(opener)opener.click();
    }
  };
  extra.addEventListener('click',event=>{
    const button=event.target.closest('[data-frame100-go]');
    if(!button)return;
    const action=actions[button.dataset.frame100Go];
    if(!action)return;
    action();
    extra.querySelectorAll('[data-frame100-go]').forEach(x=>{
      const selected=x===button;
      x.classList.toggle('active',selected);
      if(selected)x.setAttribute('aria-current','page');
      else x.removeAttribute('aria-current');
    });
  });
  nav.addEventListener('click',event=>{
    if(event.target.closest('[data-nav]')){
      extra.querySelectorAll('.frame100-extra-link').forEach(b=>{b.classList.remove('active');b.removeAttribute('aria-current')});
    }
  });
  document.addEventListener('click',event=>{
    if(event.target.closest('#saved [data-curation-favorite]'))setTimeout(refreshCounts,60);
  },true);
  window.addEventListener('frame:library-updated',refreshCounts);
  window.addEventListener('storage',event=>{
    if(event.key===KEY||event.key===META)refreshCounts();
  });
  document.getElementById('filter')?.addEventListener('change',refreshCounts);
  refreshCounts();
})();
