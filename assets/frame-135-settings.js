/* FRAME 135 — local settings hub. No login service or extra network requests. */
(()=>{
 'use strict';
 const app=document.querySelector('.app'),nav=document.querySelector('nav.bottom');
 const tab=nav?.querySelector('[data-nav="settings"]');
 if(!app||!tab)return;
 const KEY='frame135_profile_v1',LIB='frame_fresh_library_v1';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
 const icons={
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  world:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18"/>',
  backup:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
  restore:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>'
 };
 const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
 const row=(action,i,title,sub)=>'<button type="button" class="frame135-row" data-setting="'+action+'"><span class="frame135-row-icon">'+icon(i)+'</span><span class="frame135-row-copy"><strong>'+title+'</strong><small>'+sub+'</small></span><span class="frame135-row-end" aria-hidden="true">›</span></button>';
 const page=document.createElement('section');page.id='frame135-settings';page.hidden=true;
 page.innerHTML='<header class="frame135-heading"><small>YOUR ANIME UNIVERSE</small><h1>Settings</h1><p>Make FRAME yours.</p></header>'+
 '<div class="frame135-profile"><span class="frame135-avatar">'+icon('user')+'</span><div><strong data-profile-name>Anime fan</strong><small>Local profile · this device</small></div><button type="button" data-setting="profile">Edit</button></div>'+
 '<form class="frame135-profile-editor" hidden><label>Display name<input name="displayName" maxlength="32" required autocomplete="nickname"></label><div><button type="submit">Save</button><button type="button" data-setting="cancel-profile">Cancel</button></div><small>No online account or cloud sync is connected yet.</small></form>'+
 '<section class="frame135-group"><h2>Preferences</h2><div>'+row('notifications','bell','Notifications','Episode alerts &amp; inbox')+row('worlds','world','Anime worlds','Choose your theme')+'</div></section>'+
 '<section class="frame135-group"><h2>Your data</h2><div>'+row('backup','backup','Export backup','Save your anime and watch progress')+row('restore','restore','Import backup','Restore from a FRAME JSON file')+'</div><p>Import merges into your existing library. It does not delete saved anime.</p></section>'+
 '<section class="frame135-group"><h2>About</h2><div>'+row('about','info','FRAME','Version &amp; storage information')+'</div><p class="frame135-about" hidden>FRAME 137 · Your personal anime tracker. Anime information from AniList and Jikan / MyAnimeList. Your data is stored on this device; export a backup before changing devices or reinstalling.</p></section>';
 app.append(page);
 const form=page.querySelector('form'),name=page.querySelector('[data-profile-name]');
 const input=form.elements.displayName;
 const notice=page.querySelector('[data-setting="notifications"] .frame135-row-copy small');
 const navDot=document.createElement('i');navDot.className='frame135-nav-dot';navDot.hidden=true;navDot.setAttribute('aria-hidden','true');tab.append(navDot);
 function refreshAlerts(value){
  const summary=value||window.frame134AlertSummary?.()||{enabled:false,unread:0};
  const n=Number(summary.unread)||0;
  notice.textContent=(summary.enabled?'Episode alerts on':'Episode alerts off')+(n?' · '+n+' unread':'');
  navDot.hidden=!n;
  tab.setAttribute('aria-label','Settings'+(n?', '+n+' unread notifications':''));
 }
 function refreshProfile(){
  const profile=read(KEY,{});
  name.textContent=typeof profile?.name==='string'&&profile.name.trim()?profile.name.trim().slice(0,32):'Anime fan';
  input.value=name.textContent;
 }
 function open(){
  if(!page.hidden&&document.body.dataset.frameSection==='settings')return;
  // Only one screen mode is allowed while Settings is visible.
  document.body.classList.remove('frame-home-mode','frame-library-mode','frame-discover-mode','frame-search-mode');
  document.body.classList.add('frame135-settings-mode');
  document.body.dataset.frameSection='settings';
  page.hidden=false;form.hidden=true;
  nav.querySelectorAll('button[data-nav]').forEach(b=>{b.classList.toggle('on',b===tab);if(b===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  refreshProfile();refreshAlerts();window.scrollTo(0,0);
 }
 function close(){
  if(page.hidden)return;
  page.hidden=true;form.hidden=true;
  document.body.classList.remove('frame135-settings-mode');
  tab.classList.remove('on');tab.removeAttribute('aria-current');
 }
 window.frame135OpenSettings=open;
 window.frame135CloseSettings=close;
 function invoke(id){
  const target=document.getElementById(id);
  if(target)target.click();
  else window.alert('This tool is currently unavailable.');
 }
 page.addEventListener('click',e=>{
  const b=e.target.closest('[data-setting]');if(!b)return;
  switch(b.dataset.setting){
   case 'profile':form.hidden=false;input.focus();break;
   case 'cancel-profile':form.hidden=true;break;
   case 'notifications':if(window.frame134OpenAlerts)window.frame134OpenAlerts();else window.alert('Notifications are unavailable.');break;
   case 'worlds':invoke('frame-universe-open');break;
   case 'backup':invoke('export-frame');break;
   case 'restore':invoke('import-frame');break;
   case 'about':{const a=page.querySelector('.frame135-about');a.hidden=!a.hidden;b.setAttribute('aria-expanded',String(!a.hidden));break}
  }
 });
 form.addEventListener('submit',e=>{
  e.preventDefault();const value=input.value.trim().slice(0,32);if(!value)return;
  try{localStorage.setItem(KEY,JSON.stringify({name:value}));refreshProfile();form.hidden=true;}
  catch{window.alert('Could not save your profile.');}
 });
 window.addEventListener('frame:alerts-changed',e=>refreshAlerts(e.detail));
 // Other nav controllers retain their own routes; the Settings page never rewrites library state.
 refreshProfile();refreshAlerts();
})();
