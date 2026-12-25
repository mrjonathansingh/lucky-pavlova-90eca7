/* FRAME 149: managed email codes. Never share recovery sessions with the tracker. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.FrameRecovery149=a;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const eligible=c=>c?.verified===true&&c?.emailCodesReady===true;
const normalize=s=>typeof s==='string'?s.trim().toLowerCase():'';
const validEmail=s=>normalize(s).length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalize(s));
const validCode=s=>typeof s==='string'&&/^\d{6}$/.test(s);
const failure=()=>Error('Code verification or recovery failed.');
const requestMessage='If the account is eligible, check your inbox and spam folder for a code. A request does not guarantee delivery.';
function ephemeral(sdk,c){
 if(!eligible(c)||typeof sdk?.createClient!=='function')throw failure();
 return sdk.createClient(c.url,c.publishableKey,{auth:{storageKey:'frame149_code_ephemeral',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:'implicit'}});
}
async function cleanup(client){try{await client.auth.signOut({scope:'local'});}catch{/* Only memory, never stored. */}}
async function requestRecovery({connection,create,email}){
 if(!eligible(connection)||!validEmail(email))throw failure();
 const client=create();
 try{const {error}=await client.auth.resetPasswordForEmail(normalize(email));if(error)throw failure();return requestMessage;}
 finally{await cleanup(client);}
}
async function complete({connection,create,email,token,kind,password,confirm,launch}){
 if(!eligible(connection)||!validEmail(email)||!validCode(token)||!['confirm','recovery'].includes(kind))throw failure();
 if(kind==='recovery'&&(!launch.checkPassword(password)||password!==confirm))throw failure();
 const client=create(),expected=normalize(email);
 try{
  // Verification and authentication are performed only by the managed service.
  const result=await client.auth.verifyOtp({email:expected,token,type:kind==='recovery'?'recovery':'email'});
  const user=result.data?.user;
  if(result.error||!result.data?.session||!launch.verified(user)||normalize(user.email)!==expected)throw failure();
  const checked=await client.auth.getUser();
  if(checked.error||!launch.verified(checked.data?.user)||checked.data.user.id!==user.id||normalize(checked.data.user.email)!==expected)throw failure();
  if(kind==='recovery'){
   const changed=await client.auth.updateUser({password});
   if(changed.error||changed.data?.user?.id!==user.id)throw failure();
  }
  return true;
 }finally{await cleanup(client);}
}
function mount({form,email,notice,connection,sdk,launch,isLocked,setLocked,doc=document}){
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
 const box=el('div');box.className='frame149-codes';
 const details=el('details'),heading=el('summary','Verify email / Forgot password?');
 const note=el('p',eligible(connection)?'Enter the six-digit code sent to your email. Password recovery does not sign you into FRAME.':'Email-code verification and password recovery are waiting for FRAME’s mail sender to be connected. Existing beta sign-in is unchanged.');
 const fields=el('fieldset');fields.hidden=!eligible(connection);fields.disabled=!eligible(connection);
 const mode=el('select'),verifyOption=el('option','Confirm email'),resetOption=el('option','Reset password');
 verifyOption.value='confirm';resetOption.value='recovery';mode.append(verifyOption,resetOption);
 const label=(name,input)=>{const l=el('label',name);l.append(input);return l;};
 const token=el('input');token.type='text';token.inputMode='numeric';token.autocomplete='one-time-code';token.maxLength=6;token.placeholder='6-digit code';
 const pw=el('input'),repeat=el('input');for(const n of [pw,repeat]){n.type='password';n.autocomplete='new-password';n.maxLength=72;}
 const passwordFields=el('div');passwordFields.append(label('New password (12+ characters)',pw),label('Repeat new password',repeat));passwordFields.hidden=true;
 const send=el('button','Send password reset code');send.type='button';send.hidden=true;
 const finish=el('button','Verify email code');finish.type='button';
 fields.append(label('Action',mode),send,label('Email code',token),passwordFields,finish);details.append(heading,note,fields);box.append(details);form.append(box);
 let until=0,timer=null;
 const create=()=>ephemeral(sdk,connection);
 const clear=()=>{token.value=pw.value=repeat.value='';};
 const refresh=()=>{const recovery=mode.value==='recovery';send.hidden=!recovery;passwordFields.hidden=!recovery;finish.textContent=recovery?'Reset password':'Verify email code';fields.disabled=!eligible(connection)||isLocked();send.disabled=Date.now()<until;};
 const reset=()=>{clear();details.open=false;mode.value='confirm';refresh();};
 mode.addEventListener('change',()=>{clear();refresh()});details.addEventListener('toggle',()=>{if(!details.open)clear()});
 email.addEventListener('input',clear);
 send.addEventListener('click',async()=>{
  if(isLocked()||!eligible(connection)||mode.value!=='recovery'||Date.now()<until||!email.reportValidity()||!validEmail(email.value))return;
  until=Date.now()+60000;clearTimeout(timer);timer=setTimeout(refresh,60050);const address=email.value;setLocked(true);refresh();notice.textContent='Requesting recovery code…';
  try{await requestRecovery({connection,create,email:address});notice.textContent=requestMessage;}
  catch{notice.textContent='Could not request a code. Check your connection or wait before trying again.';}
  finally{setLocked(false);refresh();}
 });
 finish.addEventListener('click',async()=>{
  if(isLocked()||!eligible(connection)||!email.reportValidity()||!validEmail(email.value))return;
  const kind=mode.value,code=token.value.trim(),password=pw.value,confirm=repeat.value,address=email.value;
  if(!validCode(code)){notice.textContent='Enter the six-digit code from your email.';return;}
  if(kind==='recovery'&&(!launch.checkPassword(password)||password!==confirm)){notice.textContent='Choose a matching password of at least 12 characters and at most 72 UTF-8 bytes.';return;}
  setLocked(true);refresh();notice.textContent='Verifying code…';
  try{await complete({connection,create,email:address,token:code,kind,password,confirm,launch});notice.textContent=kind==='recovery'?'Password reset. Sign in with your new password.':'Email confirmed. Sign in with your password.';reset();}
  catch{notice.textContent='Could not verify the code or finish the request. Request a fresh code and try again.';}
  finally{clear();setLocked(false);refresh();}
 });
 return {refresh,reset};
}
return {eligible,validCode,validEmail,ephemeral,requestRecovery,complete,mount,requestMessage};
});
