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
 const storage=window.localStorage,remote=S.supabaseAdapter(client);
 let owner=null,busy=false,proposal=null,blocked=false,updatedAt=0,previousLocal=null,authGeneration=0;
 const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e};
 const msg=(title,body)=>{state.textContent=title;info.textContent=body};
 const notice=el('p');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 const form=el('form'),email=el('input'),password=el('input');
 email.type='email';email.autocomplete='email';email.required=true;email.placeholder='Email address';
 password.type='password';password.autocomplete='current-password';password.required=true;password.minLength=8;password.placeholder='Password';
 const label=(name,input)=>{const l=el('label',name);l.append(input);return l};
 const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b};
 const signin=el('button','Sign in');signin.type='submit';
 const signup=btn('Create account',()=>authenticate(true));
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
  ++authGeneration;storage.removeItem(ENABLED);owner=null;proposal=null;password.value='';history.hidden=true;history.replaceChildren();refresh();
  const {error}=await client.auth.signOut({scope:'local'});if(error)notice.textContent='Sign-out request failed. Sync stays paused. Retry before leaving a shared device.';
 });
 signed.append(enable,now,pause,archives,signout,pending,history);
 form.append(label('Email',email),label('Password',password),signin,signup);
 controls.append(form,signed,notice);
 signup.hidden=window.Frame147Connection.allowSignup!==true;
 const signupHint=el('small','Beta email registration is limited to permitted project-team addresses until public email delivery is configured.');signupHint.hidden=signup.hidden;form.append(signupHint);
 function active(id){return owner===id&&!blocked&&storage.getItem(OWNER)===id&&storage.getItem(ENABLED)==='true'}
 function refresh(){
  form.hidden=!!owner;signed.hidden=!owner;pending.hidden=!proposal;
  if(!owner){msg('Not signed in','Sign in to your FRAME beta account. Your anime stays on this device until you enable sync.');return;}
  if(blocked){msg('Sync blocked','This device is linked to a different account or has a pending recovery. Use a separate browser profile or export your existing library.');enable.disabled=true;now.disabled=true;pause.disabled=true;archives.disabled=true;return;}
  const enabled=active(owner);enable.hidden=enabled;now.hidden=!enabled;pause.hidden=!enabled;archives.hidden=!enabled;
  enable.disabled=busy;now.disabled=busy;pause.disabled=false;archives.disabled=busy;
  if(!enabled)msg('Sync paused','You are signed in. Cloud sync is off on this device. Your local list is unchanged.');
 }
 async function authenticate(create){
  if(busy||!form.reportValidity()||(create&&signup.hidden))return;
  busy=true;signin.disabled=signup.disabled=true;notice.textContent='';
  try{
   const payload={email:email.value,password:password.value};
   const {data,error}=create?await client.auth.signUp({...payload,options:{emailRedirectTo:window.location.origin+window.location.pathname} }):await client.auth.signInWithPassword(payload);
   if(error){notice.textContent=create?'Could not create account. Verify eligibility for beta signup.':'Could not sign in. Check your email, password and verification.';return;}
   if(create&&!data?.session)notice.textContent='If your address is eligible, check your email to verify the account.';
   else await getUser();
  }catch{notice.textContent='Account service unavailable. Try again later.'}
  finally{password.value='';busy=false;signin.disabled=signup.disabled=false;refresh()}
 }
 form.addEventListener('submit',e=>{e.preventDefault();authenticate(false)});
 async function getUser(){
  const generation=++authGeneration;
  try{
   const {data,error}=await client.auth.getUser();if(generation!==authGeneration)return;
   const nextOwner=!error&&data?.user&&!data.user.is_anonymous?data.user.id:null;
   if(nextOwner!==owner){history.hidden=true;history.replaceChildren();proposal=null;}
   owner=nextOwner;
   const bound=storage.getItem(OWNER);
   blocked=!!(owner&&bound&&bound!==owner)||storage.getItem(JOURNAL)!==null;
   if(blocked)storage.removeItem(ENABLED);
   refresh();
   if(owner&&active(owner)&&!busy)run();
  }catch{if(generation===authGeneration){msg('Offline','Account service is unavailable. Continue using your local list.');}}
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
  if(!active(owner)||busy)return;
  const id=owner;busy=true;refresh();history.hidden=false;history.replaceChildren(el('p','Loading backup versions…'));
  try{
   const rows=await remote.history(id);if(!active(id))return;history.replaceChildren(el('p','Export a previous cloud revision. FRAME’s existing import merges into your list without deleting saved titles.'));
   if(!rows.length)history.append(el('p','No cloud saves yet.'));
   for(const r of rows){
    history.append(btn('Export revision '+r.revision,()=>{
     if(!active(id))return;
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
 client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){++authGeneration;owner=null;proposal=null;history.hidden=true;history.replaceChildren();storage.removeItem(ENABLED);refresh();}else setTimeout(getUser,0)});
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
  if(!owner||!active(owner)||busy||proposal||document.hidden)return;
  try{const changed=!previousLocal||!S.equal(previousLocal,S.readTracker(storage));if(changed||Date.now()-updatedAt>=120000)run()}catch{msg('Sync paused','Could not read your existing library safely. Export a backup.')}
 },30000);
 getUser();
}
return {mount,writeTracker,recover,readBase,OWNER,BASE,ENABLED,JOURNAL,PROGRESS};
});
