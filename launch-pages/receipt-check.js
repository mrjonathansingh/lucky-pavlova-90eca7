(function(){
'use strict';
const form=document.getElementById('receipt-form'),receipt=document.getElementById('receipt'),result=document.getElementById('receipt-result'),button=form.querySelector('button');
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const C=window.Frame147Connection,L=window.FrameLaunch148;
 if(!L?.receiptCode(receipt.value)){result.textContent='Enter your saved receipt code.';return;}
 if(!C?.verified||!window.supabase?.createClient){result.textContent='Receipt checking is not connected.';return;}
 button.disabled=true;result.textContent='Checking…';
 try{
  // Independent anonymous client: does not read or share a signed-in account session.
  const client=window.supabase.createClient(C.url,C.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'frame152_receipt_ephemeral'}});
  result.textContent=await L.receiptComplete(client,receipt.value)?'Deletion completed. FRAME removed the account and its cloud records.':'Completion not confirmed. The request may be pending, cancelled, expired or the code invalid.';
 }catch{result.textContent='Receipt checking is unavailable. Try again when connected.';}
 finally{button.disabled=false}
});
})();
