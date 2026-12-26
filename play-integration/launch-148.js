/* FRAME 148 account security helpers; no network/storage at module load. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.FrameLaunch148=a;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const failure=()=>Error('Account action unavailable. Your local library is safe.');
function checkPassword(password){
 if(typeof password!=='string')return false;
 const bytes=new TextEncoder().encode(password).length;
 return Array.from(password).length>=12&&bytes<=72;
}
function authFeedback(error,action){
 const code=typeof error?.code==='string'?error.code:'';
 if(code==='email_address_not_authorized')return 'Email delivery is restricted to permitted project-team addresses in this beta. Public email delivery is not set up yet.';
 if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'||error?.status===429)return 'Too many attempts. Wait before requesting another email; the beta email service is rate-limited.';
 if(code==='email_not_confirmed')return 'Confirm your email before signing in. Use Resend confirmation email if needed.';
 if(code==='invalid_credentials')return 'Email or password was not accepted. If you already confirmed your email, sign in with the same account.';
 if(code==='weak_password')return 'Choose a stronger password of at least 12 characters.';
 if(code==='email_address_invalid'||code==='validation_failed')return 'Check the email address and try again.';
 if(code==='signup_disabled')return 'New account registration is currently unavailable.';
 if(code==='user_already_exists'||code==='email_exists')return 'If you already have a verified account, use Sign in instead.';
 return action==='signin'?'Sign-in unavailable. Check your connection and account details.': 'Could not request a confirmation email. The beta email service may be restricted or unavailable.';
}
const CONFIRMATION='If this address is eligible and still unverified, check your inbox and spam folder. After confirming, return to FRAME and sign in. Already verified? Use Sign in instead.';
function verified(user){return !!(user&&typeof user.id==='string'&&user.id&&typeof user.email_confirmed_at==='string'&&user.email_confirmed_at&&!user.is_anonymous);}
async function account(client,expected){
 const {data,error}=await client.auth.getUser();
 if(error||!verified(data?.user)||data.user.id!==expected)throw failure();
 return data.user;
}
function receiptCode(value){return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.trim())?value.trim().toLowerCase():null;}
async function receiptComplete(client,value){
 const code=receiptCode(value);if(!code)throw failure();
 const {data,error}=await client.rpc('frame152_receipt_complete',{p_receipt:code});
 if(error||typeof data!=='boolean')throw failure();return data;
}
function validateRequest(raw){
 if(!raw||!['none','pending','cancelled'].includes(raw.status))throw failure();
 return {status:raw.status,requestedAt:typeof raw.requested_at==='string'?raw.requested_at:null,receipt:raw.status==='pending'?receiptCode(raw.receipt):null};
}
async function deletion(client,owner,pending){
 await account(client,owner);
 const {data,error}=await client.rpc(pending===undefined?'frame148_deletion_status':'frame148_set_deletion',
   pending===undefined?{p_owner:owner}:{p_owner:owner,p_pending:pending===true});
 if(error)throw failure();
 return validateRequest(data);
}
async function changePassword(client,owner,current,next,createEphemeral){
 if(typeof current!=='string'||!current||!checkPassword(next)||current===next)throw failure();
 const user=await account(client,owner);
 if(!user.email)throw failure();
 if(typeof createEphemeral!=='function')throw failure();
 const isolated=createEphemeral();
 try{
  const auth=await isolated.auth.signInWithPassword({email:user.email,password:current});
  if(auth.error||!verified(auth.data?.user)||auth.data.user.id!==owner)throw failure();
  // The second client has no shared session storage, so a main-account switch
  // during reauthentication cannot direct this change to the wrong account.
  await account(isolated,owner);
  const update=await isolated.auth.updateUser({password:next,current_password:current});
  if(update.error||update.data?.user?.id!==owner)throw failure();
 }finally{try{await isolated.auth.signOut({scope:'local'});}catch{/* No persisted ephemeral session. */}}
 return true;
}
return {checkPassword,verified,validateRequest,deletion,changePassword,authFeedback,CONFIRMATION,receiptCode,receiptComplete};
});
