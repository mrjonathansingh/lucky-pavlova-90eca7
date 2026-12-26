/* Managed account UI and device sync. Only mounted by the verified isolated project build. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Frame147Account=api;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const OWNER='frame147_device_owner',BASE='frame147_device_base',ENABLED='frame147_device_sync',JOURNAL='frame147_device_recovery';
const PROGRESS='frame124_watch_snapshot_v1';
function parse(storage,k){const v=storage.getItem(k);if(v===null)return null;return JSON.parse(v)}
function readBase(storage,owner){
 const b=parse(storage,BASE);
 if(b&&b.owner!==owner)throw Error('This device is linked to another account.');
 return b;
}
/* Preflight and journal writes before changing actual tracker keys. Activity and
   API configuration remain local. Startup recovery executes before original scripts. */
function writeTracker(storage,S,snapshot){
 const v=S.validate(snapshot),prev={},next={},keys=[...Object.values(S.KEYS),PROGRESS];
 if(storage.getItem(JOURNAL)!==null)throw Error('A recovery copy needs attention.');
 for(const k of keys)prev[k]=storage.getItem(k);
 const hunter=prev[S.KEYS.hunter]===null?{version:1,activity:{}}:JSON.parse(prev[S.KEYS.hunter]);
 next[S.KEYS.library]=JSON.stringify(v.library);next[S.KEYS.metadata]=JSON.stringify(v.metadata);
 next[S.KEYS.hunter]=JSON.stringify({...hunter,...v.hunter});
 next[PROGRESS]=JSON.stringify(Object.fromEntries(v.library.map(a=>[String(a.id),Math.max(0,Math.min(999999,Math.floor(Number(a.watched)||0)))])));
 storage.setItem(JOURNAL,JSON.stringify(prev));
 try{
  for(const k of keys)storage.setItem(k,next[k]);
  storage.removeItem(JOURNAL);
 }catch(err){
  try{recover(storage,S)}catch{/* recovery copy remains; never clear it */}
  throw err;
 }
}
function recover(storage,S){
 const pending=parse(storage,JOURNAL);if(pending===null)return false;
 const keys=[...Object.values(S.KEYS),PROGRESS];
 if(!pending||typeof pending!=='object'||Array.isArray(pending)||Object.keys(pending).length!==keys.length||keys.some(k=>!(k in pending)||(pending[k]!==null&&typeof pending[k]!=='string')))throw Error('Recovery copy is invalid.');
 for(const k of keys){if(pending[k]===null)storage.removeItem(k);else storage.setItem(k,pending[k])}
 storage.removeItem(JOURNAL);return true;
}
function mount({S,client,state,info,controls}){
 const L=window.FrameLaunch148;
 if(!L)return;
 const storage=window.localStorage,remote=S.supabaseAdapter(client);
 let welcome=null,recovery=null,resendUntil=0,resendTimer=null;
 const G=window.FrameGoogle150,c=window.Frame147Connection,nativeGoogle=navigator.userAgent.includes('FRAMEGoogle150');
 let googleStorage=null;try{googleStorage=nativeGoogle?storage:window.sessionStorage;}catch{/* Guest and prior email access remain available. */}
 const googleTarget=googleStorage&&G?.redirectFor(c,window.location,nativeGoogle);
 let googleBusy=false,canChangePassword=false;
 let owner=null,busy=false,proposal=null,blocked=false,updatedAt=0,previousLocal=null,authGeneration=0,deletionStatus='unknown',deletionReceipt=null,authChanging=false;
 const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const msg=(title,body)=>{state.textContent=title;info.textContent=body};
 const notice=el('p');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 const form=el('form'),email=el('input'),password=el('input');
 email.type='email';email.autocomplete='email';email.required=true;email.placeholder='Email address';
 password.type='password';password.autocomplete='current-password';password.required=true;password.minLength=1;password.placeholder='Password';
 const label=(name,input)=>{const l=el('label',name);l.append(input);return l};
 const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b};
 const google=btn('Continue with Google',googleSignIn);google.className='frame150-google';
 const googleHint=el('small',googleTarget?'':G?.eligible(c)?'Open the authorized FRAME beta web address or Android beta to sign in with Google.':'Google sign-in is waiting for FRAME’s Google app registration.');
 const legacy=el('details');legacy.className='frame150-legacy';legacy.append(el('summary','Existing email account'));
 const signin=el('button','Sign in');signin.type='submit';
 const signup=btn('Create beta account',()=>authenticate(true));
 const resend=btn('Resend confirmation email',resendConfirmation);
 const signed=el('div');signed.hidden=true;
 const pending=el('div');pending.hidden=true;pending.setAttribute('role','group');pending.setAttribute('aria-label','Resolve sync differences');
 const details=el('ul'),useLocal=btn('Keep device values',()=>run('local')),useCloud=btn('Keep cloud values',()=>run('cloud'));
 pending.append(el('p','Both devices changed the same values. Choose which conflicting values to keep; non-conflicting edits are merged.'),details,useLocal,useCloud);
 const history=el('div');history.hidden=true;
 const enable=btn('Enable cloud sync on this device',async()=>{
  if(!owner||busy||blocked)return;
  if(!window.confirm('Cloud sync sends your anime list, episode progress, favorites, ratings, notes, collections and rewatches to your account. Activity statistics, API credentials, worlds and notification settings stay on your device. Continue?'))return;
  try{const associated=storage.getItem(OWNER);if(associated&&associated!==owner)throw Error('This device is linked to another account.');
   storage.setItem(OWNER,owner);storage.setItem(ENABLED,'true');await run();
  }catch{msg('Sync paused','Could not enable sync safely. Your library has not been cleared.')}
 });
 const pause=btn('Pause sync',()=>{storage.removeItem(ENABLED);proposal=null;refresh()});
 const now=btn('Sync now',()=>run()),archives=btn('Cloud backup versions',loadHistory);
 const signout=btn('Sign out',async()=>{
  if(authChanging)return;
  authChanging=true;++authGeneration;storage.removeItem(ENABLED);owner=null;deletionStatus='unknown';deletionReceipt=null;proposal=null;password.value='';history.hidden=true;history.replaceChildren();refresh();
  try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;welcome?.signedOut();}
  catch{notice.textContent='Sign-out could not be verified. Sync remains paused. Retry before leaving a shared device.';await getUser();}
  finally{authChanging=false;refresh();}
 });
 const privacy=el('details');privacy.append(el('summary','Privacy & data controls'),
  el('p','Cloud sync is optional. FRAME uses your email for account authentication. Your watchlist, progress, favorites, ratings, notes, collections and rewatches sync only after consent. Cloud data is stored in the isolated Supabase project in the US East region. Original local data remains on your device after signing out.'),
  el('p','Local backup and cloud revision exports are available. Account deletion is a request during this beta; it stops cloud changes but does not delete anything until processed. Public privacy and support information must be finalized before store release.'));
 const receiptLookup=el('details');receiptLookup.append(el('summary','Check account deletion receipt'));
 const enteredReceipt=el('input');enteredReceipt.type='text';enteredReceipt.autocomplete='off';enteredReceipt.spellcheck=false;enteredReceipt.placeholder='Deletion receipt code';enteredReceipt.maxLength=36;
 const receiptResult=el('p');receiptResult.setAttribute('role','status');
 const receiptCheck=btn('Check completion',async()=>{
  if(!L.receiptCode(enteredReceipt.value)){receiptResult.textContent='Enter your saved deletion receipt code.';return}
  receiptCheck.disabled=true;receiptResult.textContent='Checking…';
  try{receiptResult.textContent=await L.receiptComplete(client,enteredReceipt.value)?'Deletion completed. FRAME removed the account and its cloud records.':'Completion not confirmed. The request may still be pending, cancelled, expired or the code invalid.';}
  catch{receiptResult.textContent='Unable to check the receipt. Try again when connected.';}
  finally{receiptCheck.disabled=false}
 });
 receiptLookup.append(el('p','Check the saved receipt without signing in. A completion receipt is available for 30 days after processing.'),label('Deletion receipt code',enteredReceipt),receiptCheck,receiptResult);
 privacy.append(receiptLookup);
 const policyLinks=el('p');for(const [href,title] of [['privacy.html','Privacy policy (draft)'],['terms.html','Terms (draft)'],['support.html','Support'],['account-deletion.html','Account deletion page']]){const a=el('a',title);a.href='./'+href;policyLinks.append(a,document.createTextNode(' · '));}privacy.append(policyLinks);
 const accountSettings=el('details');accountSettings.append(el('summary','Manage account'));
 const receiptBox=el('div');receiptBox.hidden=true;
 const receiptValue=el('input');receiptValue.type='text';receiptValue.readOnly=true;receiptValue.autocomplete='off';receiptValue.spellcheck=false;
 const receiptCopy=btn('Copy receipt',async()=>{try{await navigator.clipboard.writeText(receiptValue.value);notice.textContent='Receipt copied. Save it somewhere private.'}catch{receiptValue.focus();receiptValue.select();notice.textContent='Select and copy this code manually.'}});
 receiptBox.append(el('p','Save this private receipt before your account is deleted. You can check completion later from Privacy & data controls, without signing in.'),label('Your deletion receipt',receiptValue),receiptCopy);

 const accountStatus=el('p');accountStatus.setAttribute('role','status');
 const verify=btn('Check account connection',getUser);
 const changeForm=el('form');
 const secret=(name,auto)=>{const i=el('input');i.type='password';i.required=true;i.autocomplete=auto;i.placeholder=name;return i;};
 const oldPassword=secret('Current password','current-password'),newPassword=secret('New password','new-password'),confirmPassword=secret('Confirm new password','new-password');
 const change=el('button','Change password');change.type='submit';
 changeForm.append(label('Current password',oldPassword),label('New password (12+ characters)',newPassword),label('Repeat new password',confirmPassword),change);
 changeForm.addEventListener('submit',async e=>{
  e.preventDefault();const id=owner;if(!id||busy||authChanging)return;
  if(!L.checkPassword(newPassword.value)||newPassword.value!==confirmPassword.value){notice.textContent='Choose a matching password of at least 12 characters and at most 72 UTF-8 bytes.';return;}
  authChanging=true;refresh();notice.textContent='Verifying account…';
  try{
   await L.changePassword(client,id,oldPassword.value,newPassword.value,()=>{
    const c=window.Frame147Connection;return window.supabase.createClient(c.url,c.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'frame148_password_ephemeral'}});
   });
   notice.textContent='Password changed. Sign in with your new password next time.';
  }catch{notice.textContent='Password could not be changed. Check your current password and connection.';}
  finally{oldPassword.value=newPassword.value=confirmPassword.value='';authChanging=false;await getUser();refresh();}
 });
 const deletionButton=btn('Request account deletion',async()=>{
  const id=owner;if(!id||busy||authChanging)return;
  const pending=deletionStatus!=='pending';
  if(pending&&!window.confirm('Request permanent deletion of your FRAME account and its cloud data? This records a pending request; no data is deleted yet. Cloud updates will pause. Your device library and exported files remain.'))return;
  if(!pending&&!window.confirm('Cancel your pending account deletion request? Cloud sync will remain off until you enable it again.'))return;
  authChanging=true;refresh();
  try{
   const status=await L.deletion(client,id,pending);
   if(owner!==id)return;
   deletionStatus=status.status;deletionReceipt=status.receipt;storage.removeItem(ENABLED);proposal=null;history.hidden=true;history.replaceChildren();
   notice.textContent=pending?'Deletion request recorded. Cloud updates are paused; your data remains until the request is processed.':'Deletion request cancelled. Cloud sync stays paused.';
  }catch{notice.textContent='Could not confirm the request. No signed-in data was removed. Check again when online.';}
  finally{authChanging=false;refresh();}
 });
 accountSettings.append(accountStatus,verify,changeForm,deletionButton,receiptBox);
 
 signed.append(enable,now,pause,archives,signout,pending,history,accountSettings);
 legacy.append(label('Email',email),label('Password',password),signin,signup,resend);form.append(google,googleHint,legacy);
 controls.append(form,signed,privacy,notice);
 signup.hidden=window.Frame147Connection.allowSignup!==true;resend.hidden=signup.hidden;
 const codeReady=window.FrameRecovery149?.eligible(window.Frame147Connection)===true;
 const confirmationText=codeReady?'If the account is eligible, check your inbox and spam folder for your six-digit confirmation code. Open Verify email / Forgot password? to enter it.':L.CONFIRMATION;
 const signupHint=el('small',codeReady?'Confirm your email using your code before signing in.':'Beta emails only reach permitted project-team addresses. Public email delivery and password reset are not configured. Already confirmed? Sign in instead.');signupHint.hidden=signup.hidden;legacy.append(signupHint);
 if(codeReady)recovery=window.FrameRecovery149?.mount({form,email,notice,connection:window.Frame147Connection,sdk:window.supabase,launch:L,isLocked:()=>!!owner||busy||authChanging,setLocked:value=>{authChanging=value;refresh();}});
 welcome=window.FrameWelcome148?.mount({storage,form,notice,googleFirst:true,onGuest:()=>{storage.removeItem(ENABLED);G?.cancel(googleStorage);recovery?.reset();proposal=null;refresh();}});
 function active(id){return owner===id&&!blocked&&['none','cancelled'].includes(deletionStatus)&&!authChanging&&storage.getItem(OWNER)===id&&storage.getItem(ENABLED)==='true'}
 function refresh(){
  receiptBox.hidden=!(owner&&deletionStatus==='pending'&&deletionReceipt);receiptValue.value=receiptBox.hidden?'':deletionReceipt;
  form.hidden=!!owner;signed.hidden=!owner;pending.hidden=!proposal;google.disabled=!googleTarget||googleBusy||authChanging||busy;signin.disabled=googleBusy||authChanging||busy;signup.disabled=googleBusy||authChanging||busy;resend.disabled=authChanging||busy||Date.now()<resendUntil;recovery?.refresh();
  if(!owner){msg('Not signed in','Sign in to your FRAME beta account. Your anime stays on this device until you enable sync.');return;}
  const locked=busy||authChanging;
  signout.disabled=authChanging;verify.disabled=locked;changeForm.hidden=!canChangePassword;change.disabled=locked||!canChangePassword||deletionStatus==='pending'||deletionStatus==='unknown';
  deletionButton.disabled=locked||deletionStatus==='unknown';
  deletionButton.textContent=deletionStatus==='pending'?'Cancel deletion request':'Request account deletion';
  accountStatus.textContent=deletionStatus==='pending'?'Verified account · deletion requested (pending processing)':deletionStatus==='unknown'?'Checking account status…':'Verified account · no pending deletion request';
  if(blocked){msg('Sync blocked','This device is linked to a different account or has a pending recovery. Use a separate browser profile or export your existing library.');enable.disabled=true;now.disabled=true;pause.disabled=true;archives.hidden=false;archives.disabled=locked||deletionStatus==='unknown';return;}
  const enabled=active(owner);enable.hidden=enabled;now.hidden=!enabled;pause.hidden=!enabled;archives.hidden=false;
  enable.disabled=locked||!['none','cancelled'].includes(deletionStatus);now.disabled=locked;pause.disabled=false;archives.disabled=locked||deletionStatus==='unknown';
  if(deletionStatus==='pending')msg('Deletion pending','No data has been deleted yet. Cloud updates are paused; you can export backups or cancel the request.');
  else if(deletionStatus==='unknown')msg('Checking account…','Cloud changes wait until the account status is verified.');
  else if(!enabled&&!authChanging)msg('Sync paused','You are signed in. Cloud sync is off on this device. Your local list is unchanged.');
 }
 async function authenticate(create){
  if(busy||authChanging||googleBusy||!form.reportValidity()||(create&&signup.hidden))return;
  if(create&&!L.checkPassword(password.value)){notice.textContent='Choose a password of at least 12 characters and at most 72 UTF-8 bytes.';return;}
  G?.cancel(googleStorage);busy=true;signin.disabled=signup.disabled=true;notice.textContent='';
  try{
   const payload={email:email.value,password:password.value};
   const {data,error}=create?await client.auth.signUp({...payload,options:{emailRedirectTo:window.location.origin+window.location.pathname} }):await client.auth.signInWithPassword(payload);
   if(error){notice.textContent=L.authFeedback(error,create?'signup':'signin');return;}
   if(create&&!data?.session){notice.textContent=confirmationText;startResendCooldown();}
   else {await getUser();if(!owner)notice.textContent='Account not verified. Check your email or try signing in again.';}
  }catch{notice.textContent='Account service unavailable. Try again later.'}
  finally{password.value='';busy=false;signin.disabled=signup.disabled=false;refresh()}
 }

 async function googleSignIn(){
  if(owner||busy||authChanging||googleBusy||!googleTarget)return;
  googleBusy=true;refresh();notice.textContent='Opening Google sign-in…';
  try{
   storage.removeItem(ENABLED);password.value='';G.cancel(googleStorage);
   await G.start({client,connection:c,location:window.location,native:nativeGoogle,storage:googleStorage,open:url=>window.location.assign(url)});
   notice.textContent='Complete sign-in in your browser, then return to FRAME.';
  }catch{notice.textContent='Google sign-in could not start. Try again when online.';}
  finally{googleBusy=false;refresh();}
 }
 let completingGoogle=false;
 async function googleCallback(code){
  if(!googleTarget||completingGoogle||owner||busy||authChanging){G?.cancel(googleStorage);return;}
  completingGoogle=true;googleBusy=true;refresh();notice.textContent='Checking your Google sign-in…';
  try{
   storage.removeItem(ENABLED);
   await G.complete({client,connection:c,location:window.location,native:nativeGoogle,storage:googleStorage,code});
   await getUser();if(!owner)throw Error('Not verified');notice.textContent='Signed in with Google. Cloud sync is available when you enable it.';
  }catch{notice.textContent='Google sign-in did not complete. Choose Continue with Google to try again.';}
  finally{googleBusy=false;completingGoogle=false;refresh();}
 }
 if(googleTarget){
  if(nativeGoogle)window.FrameGoogle150Receive=code=>{void googleCallback(code)};
  else {const cb=G.webCallback(window.location,window.history);if(cb)void googleCallback(cb.code);}
 }
 function startResendCooldown(){
  resendUntil=Date.now()+60000;clearTimeout(resendTimer);resendTimer=setTimeout(refresh,60050);
 }
 async function resendConfirmation(){
  if(owner||busy||authChanging||googleBusy||resend.hidden||Date.now()<resendUntil||!email.reportValidity())return;
  busy=true;startResendCooldown();refresh();notice.textContent='Requesting confirmation email…';
  try{
   const {error}=await client.auth.resend({type:'signup',email:email.value,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
   notice.textContent=error?L.authFeedback(error,'resend'):confirmationText;
  }catch{notice.textContent='Email service unavailable. Try again later.';}
  finally{busy=false;refresh();}
 }
 form.addEventListener('submit',e=>{e.preventDefault();if(document.activeElement?.closest('.frame149-codes'))return;authenticate(false)});
 async function getUser(){
  const generation=++authGeneration;
  try{
   const {data,error}=await client.auth.getUser();if(generation!==authGeneration)return;
   const nextOwner=!error&&L.verified(data?.user)?data.user.id:null;
   if(nextOwner!==owner){history.hidden=true;history.replaceChildren();proposal=null;deletionStatus='unknown';deletionReceipt=null;}
   owner=nextOwner;canChangePassword=!!(owner&&(data.user?.app_metadata?.providers?.includes('email')||data.user?.app_metadata?.provider==='email'));
   if(owner)welcome?.verified();if(owner)recovery?.reset();
   const bound=storage.getItem(OWNER);
   blocked=!!(owner&&bound&&bound!==owner)||storage.getItem(JOURNAL)!==null;
   if(blocked)storage.removeItem(ENABLED);
   refresh();
   if(owner){
    const verifiedOwner=owner;const status=await L.deletion(client,verifiedOwner);
    if(generation!==authGeneration||owner!==verifiedOwner)return;
    deletionStatus=status.status;deletionReceipt=status.receipt;
    if(deletionStatus==='pending'){storage.removeItem(ENABLED);proposal=null;}
    refresh();
    if(active(owner)&&!busy)run();
   }
  }catch{if(generation===authGeneration){deletionStatus='unknown';refresh();msg('Offline','Account status could not be verified. Continue using your local list.');}}
 }
 async function run(choice){
  const id=owner;if(busy||!id||!active(id))return;
  if(!navigator.onLine){msg('Offline','Changes remain on this device. FRAME will retry after reconnecting.');return;}
  // A first sync is planned and confirmed before it can upload or replace the local list.
  busy=true;refresh();msg('Syncing…','Checking saved changes.');
  let reload=false;
  try{
   const task=async()=>{
    if(!active(id))return;
    const accountState=await L.deletion(client,id);
    if(owner!==id)return;
    deletionStatus=accountState.status;deletionReceipt=accountState.receipt;
    if(deletionStatus==='pending'){storage.removeItem(ENABLED);proposal=null;refresh();return;}
    if(!active(id))return;
    let p=proposal&&choice?proposal:await S.plan({remote,owner:id,local:S.readTracker(storage),base:readBase(storage,id)});
    if(!active(id))return;
    if(p.requiresDecision&&!choice){
     proposal=p;details.replaceChildren();
     for(const path of p.conflicts.slice(0,30)){
      const title=path[0]==='library'?(p.local.library.find(a=>String(a.id)===path[1])?.title||p.cloud.library.find(a=>String(a.id)===path[1])?.title||'Anime'):(path[0]==='hunter'?'Rating, note or collection':'List metadata');
      details.append(el('li',title+' — '+(path.length>2?path[2]:'record changed')));
     }
     if(p.conflicts.length>30)details.append(el('li','And '+(p.conflicts.length-30)+' more conflicts'));
     msg('Decision needed','No conflicting values have been uploaded or replaced.');return;
    }
    if(p.revision===0&&!S.equal(p.local,S.empty())&&!readBase(storage,id)&&!window.confirm('Upload this device’s existing anime list to the signed-in account?')){storage.removeItem(ENABLED);return;}
    const r=await S.commit({remote,proposal:p,choice,readLocal:()=>S.readTracker(storage),applyLocal:v=>{writeTracker(storage,S,v);reload=true},saveBase:b=>storage.setItem(BASE,JSON.stringify(b)),active});
    if(r.status==='synced'){proposal=null;previousLocal=S.readTracker(storage);updatedAt=Date.now();msg('Synced','Cloud revision '+r.revision+' · Your list is up to date.');return;}
    proposal=null;msg('Sync pending','A change happened while syncing. Your local edits remain; FRAME will check again.');
   };
   // Serialize sync operations across tabs when the platform supports it.
   if(navigator.locks?.request)await navigator.locks.request('frame147-sync',task);
   else {storage.removeItem(ENABLED);msg('Sync paused','This browser cannot safely coordinate multiple tabs. Update your browser before enabling cloud sync.');}
  }catch{msg('Sync pending','Could not safely complete sync. Your local list was retained or a recovery copy was saved. Try again when online.')}
  finally{busy=false;refresh();if(reload)window.location.reload()}
 }
 async function loadHistory(){
  if(!owner||busy||authChanging||deletionStatus==='unknown')return;
  const id=owner;busy=true;refresh();history.hidden=false;history.replaceChildren(el('p','Loading backup versions…'));
  try{
   const rows=await remote.history(id);if(owner!==id)return;history.replaceChildren(el('p','Export a previous cloud revision. FRAME’s existing import merges into your list without deleting saved titles.'));
   if(!rows.length)history.append(el('p','No cloud saves yet.'));
   for(const r of rows){
    history.append(btn('Export revision '+r.revision,()=>{
     if(owner!==id)return;
     const data={app:'FRAME',version:3,exportedAt:new Date().toISOString(),library:r.snapshot.library,metadata:r.snapshot.metadata,hunter:{version:1,...r.snapshot.hunter},legacy:[]};
     const json=JSON.stringify(data,null,2);
     if(navigator.userAgent.includes('FRAMEAndroid115')&&window.FRAMEAndroidBackup?.saveBackup){window.FRAMEAndroidBackup.saveBackup(json);return;}
     const href=URL.createObjectURL(new Blob([json],{type:'application/json'})),a=el('a');a.href=href;a.download='FRAME-cloud-revision-'+r.revision+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);
    }));
   }
  }catch{history.replaceChildren(el('p','Could not load backups. Try again later.'))}
  finally{busy=false;refresh()}
 }
 // Auth callback defers async work to avoid holding the SDK auth lock.
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){++authGeneration;owner=null;deletionStatus='unknown';deletionReceipt=null;proposal=null;history.hidden=true;history.replaceChildren();storage.removeItem(ENABLED);refresh();}else setTimeout(getUser,0)});
 // Check every two minutes while open; changes and reconnects schedule a sooner check.
 let timer=null;function schedule(){clearTimeout(timer);if(owner&&active(owner)&&!proposal)timer=setTimeout(()=>run(),15000);}
 window.addEventListener('frame:library-updated',schedule);
 window.addEventListener('online',()=>{getUser();schedule()});
 window.addEventListener('storage',e=>{
  if(e.key===ENABLED||e.key===OWNER||e.key===BASE) {
   if(e.key===BASE&&!busy&&owner&&active(owner)){window.location.reload();return}
   refresh();
  }else if(Object.values(S.KEYS).includes(e.key))schedule();
 });
 setInterval(()=>{
  if(owner&&deletionStatus==='unknown'&&!busy&&!authChanging&&!document.hidden){getUser();return;}
  if(!owner||!active(owner)||busy||proposal||document.hidden)return;
  try{const changed=!previousLocal||!S.equal(previousLocal,S.readTracker(storage));if(changed||Date.now()-updatedAt>=120000)run()}catch{msg('Sync paused','Could not read your existing library safely. Export a backup.')}
 },30000);
 getUser();
}
return {mount,writeTracker,recover,readBase,OWNER,BASE,ENABLED,JOURNAL,PROGRESS};
});
