/* Isolated Settings account/sync beta. Disconnected mode never reads or uploads user anime. */
(()=>{
'use strict';
const S=window.FrameSync147,settings=document.getElementById('frame135-settings');
if(!S||!settings)return;
const profile=settings.querySelector('.frame135-profile');
if(!profile)return;
const panel=document.createElement('section');
panel.id='frame147-cloud-panel';panel.className='frame135-group';
panel.innerHTML='<h2>Account &amp; cloud sync</h2><div class="frame147-box">'+
 '<div class="frame147-status"><strong>Cloud sync beta</strong><span data-cloud-state>Not connected</span></div>'+
 '<p data-cloud-info>Keep your watchlist, progress, favorites, ratings, notes and collections across devices once your account is connected. Your existing library is still stored on this device.</p>'+
 '<div data-cloud-controls></div>'+
 '<button type="button" data-cloud-demo>Test sync with sample data</button>'+
 '<p data-cloud-result role="status" aria-live="polite"></p><ul data-cloud-checks hidden></ul>'+
 '<small>Sample tests use temporary fictional anime records only. They never read, upload or change your actual list.</small>'+
 '<nav aria-label="FRAME legal and support" class="frame154-legal-links"><a href="./privacy.html">Privacy policy</a><a href="./terms.html">Terms of service</a><a href="./support.html">Support</a><a href="./account-deletion.html">Account deletion</a></nav></div>';
profile.after(panel);
const state=panel.querySelector('[data-cloud-state]'),info=panel.querySelector('[data-cloud-info]'),controls=panel.querySelector('[data-cloud-controls]');
const result=panel.querySelector('[data-cloud-result]'),checks=panel.querySelector('[data-cloud-checks]'),demo=panel.querySelector('[data-cloud-demo]');
demo.addEventListener('click',async()=>{
 demo.disabled=true;checks.hidden=true;checks.replaceChildren();result.textContent='Running two-device sample…';
 try{
  const rows=await S.rehearse();
  for(const name of rows){const li=document.createElement('li');li.textContent='✓ '+name;checks.append(li)}
  result.textContent=rows.length+' sample checks passed. Cloud connection not tested.';checks.hidden=false;
 }catch{result.textContent='Sync rehearsal failed; no real data was changed.'}
 finally{demo.disabled=false;}
});
// Only a real, explicitly configured managed client may activate the account UI.
if(window.Frame147Client&&window.Frame147Connection?.verified===true&&window.Frame147Account){
 window.Frame147Account.mount({S,client:window.Frame147Client,state,info,controls});
}else{window.FrameWelcome148?.mount();}
})();
