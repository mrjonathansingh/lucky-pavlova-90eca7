/* FRAME 115 — data migration tip shown only inside the Android APK. */
(()=>{
 'use strict';
 if(!navigator.userAgent.includes('FRAMEAndroid115'))return;
 const library=document.getElementById('library');
 if(!library)return;
 const KEY='frame_fresh_library_v1';
 const alreadySaved=()=>{
   try {const data=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(data)&&data.length>0}
   catch{return false}
 };
 const panel=document.createElement('section');
 panel.id='frame-android-transfer';
 panel.setAttribute('aria-label','Transfer saved anime into FRAME Android');
 panel.style.cssText='box-sizing:border-box;margin:13px 0 17px;padding:18px;border:1px solid #7f5ca8;border-radius:15px;background:linear-gradient(120deg,#20142e,#0c1521);color:#f5e9ff;box-shadow:0 8px 20px #0006';
 panel.innerHTML='<div style="font-size:10px;font-weight:850;letter-spacing:1.5px;color:#cba5f1">BRING YOUR COLLECTION</div>'+
 '<h3 style="font-size:20px;margin:10px 0 8px;color:#f5e9ff">Your anime can come with you.</h3>'+
 '<p style="font-size:12px;line-height:1.6;color:#cfbfe0;margin:0 0 12px">In Samsung Internet or Chrome, open FRAME → My List → Tools → Backup my list. Then return to this app and choose the downloaded FRAME-anime-backup.json file.</p>'+
 '<button type="button" id="frame-android-import" style="width:100%;background:#c5a5f2;border:0;border-radius:11px;padding:13px 12px;font-weight:850;color:#1c0f2e;font-size:14px">Import saved anime &amp; episodes</button>'+
 '<p id="frame-android-import-hint" style="font-size:11px;color:#bda8cf;margin:10px 0 0">Existing saved anime will not be erased. This is a one-time transfer, not cloud synchronization.</p>';
 const point=library.querySelector('.frame101-library-shell');
 if(point)point.after(panel);else library.insertBefore(panel,library.firstChild);
 panel.querySelector('#frame-android-import').addEventListener('click',()=>{
  const file=document.getElementById('import-frame');
  if(file){file.click();return}
  panel.querySelector('#frame-android-import-hint').textContent='Restore tool unavailable. Open My List → Tools → Backup, restore & update details.';
 });
 const sync=()=>{panel.hidden=alreadySaved()};
 sync();
 window.addEventListener('frame:library-updated',sync);
 window.addEventListener('storage',event=>{if(event.key===KEY)sync()});
})();