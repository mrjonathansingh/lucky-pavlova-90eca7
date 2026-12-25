/* Only the explicitly verified beta connection is enabled. All embedded credentials are public. */
(()=>{
'use strict';
const c=window.Frame147Connection;
if(!c?.verified||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(c.url)||!c.publishableKey?.startsWith('sb_publishable_'))return;
if(!window.isSecureContext||!window.supabase?.createClient)return;
try{
 // Recovery must run before the original app reads any tracker state.
 window.Frame147Account.recover(localStorage,window.FrameSync147);
 window.Frame147Client=window.supabase.createClient(c.url,c.publishableKey,{
  auth:{storageKey:'frame147_beta_auth',persistSession:true,autoRefreshToken:true,detectSessionInUrl:!window.FrameGoogle150?.eligible(c),flowType:'pkce'}
 });
}catch{/* Fail closed; existing tracker and recovery copy remain. */}
})();
