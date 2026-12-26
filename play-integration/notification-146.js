/* Local notification test + optional foreground OS alerts. Remote push is not configured. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameNotification146=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const KEY='frame146_foreground_notifications_v1';
function capabilities(env){
 const native=typeof env.FRAMEAndroidAlerts?.testTVmazeNotification==='function';
 const installed=env.navigator?.standalone===true||env.matchMedia?.('(display-mode: standalone)')?.matches===true;
 const local=!!(env.isSecureContext&&env.Notification&&env.navigator?.serviceWorker);
 return {native,installed,local,permission:local?env.Notification.permission:'unavailable',pushCapable:local&&!!env.PushManager,remotePush:false};
}
// Read-only device diagnostic; permission prompts require an explicit user action.
async function setupStatus(env){
 const c=capabilities(env);
 if(c.native)return {state:'native',...c};
 if(!c.local)return {state:'unavailable',...c};
 if(c.permission==='denied')return {state:'denied',...c};
 if(c.permission!=='granted')return {state:'permission-required',...c};
 try{
  const reg=await env.navigator.serviceWorker.getRegistration();
  return {state:reg?.active?'foreground-ready':'worker-starting',...c};
 }catch{return {state:'worker-unavailable',...c};}
}
function setupMessage(s){
 switch(s.state){
 case 'native':return 'Android app detected. Send the test notification and check your phone’s FRAME notification settings.';
 case 'unavailable':return 'Device notifications are unavailable in this browser. On iPhone, add FRAME to your Home Screen and open it from there.';
 case 'denied':return 'Notifications are blocked. Open your device or browser notification settings, allow FRAME, then check again.';
 case 'permission-required':return 'Permission has not been granted. Tap Send test notification to allow it.';
 case 'foreground-ready':return 'Permission and notification worker are ready. Send a test to verify display on this device. Scheduled episode web push is not enabled.';
 case 'worker-starting':return 'FRAME notification worker is starting. Try again after reopening the app.';
 default:return 'FRAME could not reach its notification worker. Reopen FRAME and try again.';
 }
}
let lastNativeListener,lastVisibilityListener;
function mount(parent){
 const info=document.createElement('p'),test=document.createElement('button'),check=document.createElement('button'),label=document.createElement('label'),toggle=document.createElement('input');
 test.type='button';test.textContent='Send test notification';check.type='button';check.textContent='Check notification setup';toggle.type='checkbox';label.append(toggle,document.createTextNode(' Device notifications while FRAME is open'));
 function stored(){try{return localStorage.getItem(KEY)==='true'}catch{return false}}
 function status(extra=''){
  const c=capabilities(window);
  info.textContent=(c.native?'Android notification test: checks the phone’s actual permission and channel.':!c.local?'Device notifications unavailable here. On iPhone, add FRAME to the Home Screen and open it there.':('Permission: '+c.permission+'. '+(c.installed?'Home Screen app detected. ':'Open as a Home Screen app on iPhone. ')+'Scheduled episode web push is not enabled.'))+(extra?' '+extra:'');
  test.disabled=!c.native&&(!c.local||c.permission==='denied');toggle.disabled=c.native||!c.local||c.permission==='denied';label.hidden=c.native;toggle.checked=stored()&&c.permission==='granted';
 }
 info.setAttribute('role','status');parent.append(info,check,test,label);status();window.FrameWebPush153?.mount(parent);
 check.addEventListener('click',async()=>{
  check.disabled=true;
  try{status(setupMessage(await setupStatus(window)))}finally{check.disabled=false}
 });
 if(lastVisibilityListener)document.removeEventListener('visibilitychange',lastVisibilityListener);
 lastVisibilityListener=()=>{if(!document.hidden&&info.isConnected)status()};
 document.addEventListener('visibilitychange',lastVisibilityListener);
 if(lastNativeListener)window.removeEventListener('frame:tvmaze-test',lastNativeListener);
 lastNativeListener=e=>{if(info.isConnected)status(e.detail?.ok?'Test notification posted. Check your phone.':e.detail?.permission?'Allow notifications, then tap test again.':'Notification unavailable. Check system permissions.')};
 window.addEventListener('frame:tvmaze-test',lastNativeListener);
 test.addEventListener('click',async()=>{
  const c=capabilities(window);
  if(c.native){try{window.FRAMEAndroidAlerts.testTVmazeNotification()}catch{status('Native test failed.')}return}
  try{
   const permission=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
   if(permission!=='granted'){status('Permission not granted.');return}
   const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active){status('Service worker is still starting. Try again.');return}
   await reg.showNotification('FRAME notification test',{body:'Your device can display FRAME notifications. This is a test, not an episode alert.',tag:'frame-test',icon:'./icon-192.png'});
   status('Test notification posted. Check Notification Center.');
  }catch{status('Could not post test notification.')}
 });
 toggle.addEventListener('change',async()=>{
  try{
   if(toggle.checked){const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;if(p!=='granted'){toggle.checked=false;status('Permission not granted.');return}}
   localStorage.setItem(KEY,String(toggle.checked));status();
  }catch{status('Notification setting unavailable.')}
 });
}
async function announce(items){
 if(typeof window==='undefined'||!items?.length)return;
 const c=capabilities(window);if(c.native||!c.local||c.permission!=='granted')return;
 try{
  if(localStorage.getItem(KEY)!=='true')return;
  const reg=await navigator.serviceWorker.getRegistration();if(!reg?.active)return;
  for(const item of items.slice(0,5))await reg.showNotification(item.title,{body:'Episode '+item.episode+' scheduled airing time passed (TVmaze).',tag:'frame-episode:'+item.key,icon:'./icon-192.png'});
 }catch{/* in-app inbox remains available */}
}
return {capabilities,mount,announce,setupStatus,setupMessage};
});
