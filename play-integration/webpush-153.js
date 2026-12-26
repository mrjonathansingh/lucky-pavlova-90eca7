/* Explicit, one-time background test. No saved endpoint, automatic subscription or recurring notification. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameWebPush153=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const ORIGIN='https://frame-beta-git-develop-frame-151-la-5a014b-mrjonathansingh-1009.vercel.app';
const STORE='frame153_push_attempt';
function eligible(env){return env.location?.origin===ORIGIN&&env.isSecureContext&&!!env.PushManager&&!!env.Notification&&!!env.navigator?.serviceWorker&&!env.FRAMEAndroidAlerts;}
function decodeKey(value,atob){
 if(typeof value!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(value))throw Error('Invalid signing key');
 return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='),ch=>ch.charCodeAt(0));
}
function matches(sub,key){if(!sub)return false;const a=new Uint8Array(sub.options?.applicationServerKey||[]);return a.length===key.length&&a.every((v,i)=>v===key[i]);}
function create(env,client){
 let ready=null,last=null;
 const read=async()=>{const {data,error}=await client.auth.getSession();const session=data?.session;if(error||!session?.user?.id||!session.access_token)throw Error('Sign in with your verified FRAME account first.');return session;};
 const call=async(body,session)=>{
  const {data,error}=await client.functions.invoke('frame153-push',{body,headers:{Authorization:'Bearer '+session.access_token}});
  if(error||!data)throw Error('The beta sender could not complete this request. Check your sign-in or try again later.');return data;
 };
 const sessionFor=async(owner)=>{const session=await read();if(session.user.id!==owner)throw Error('Account changed. Prepare a new test.');return session;};
 function remember(value){last=value;try{env.localStorage.setItem(STORE,JSON.stringify(value))}catch{}}
 function stored(){if(last)return last;try{const x=JSON.parse(env.localStorage.getItem(STORE)||'null');return x&&typeof x.owner==='string'&&typeof x.id==='string'?x:null}catch{return null}}
 return {
  async prepare(){
   ready=null;
   if(!eligible(env))throw Error('Open the protected FRAME 153 web beta. On iPhone, use the Home Screen app.');
   if(env.Notification.permission==='denied')throw Error('Notifications are blocked in device settings.');
   const session=await read(),reg=await env.navigator.serviceWorker.getRegistration();
   if(!reg?.active||!reg.pushManager)throw Error('Notification worker is not ready. Reopen FRAME.');
   const data=await call({action:'key'},session),key=decodeKey(data.publicKey,env.atob.bind(env));
   const existing=await reg.pushManager.getSubscription();await sessionFor(session.user.id);
   if(existing&&!matches(existing,key))throw Error('An unrelated push subscription is already present. It has not been changed.');
   ready={owner:session.user.id,reg,key,existing};return true;
  },
  async send(){
   const current=ready;if(!current)throw Error('Prepare the background test first.');
   // Call subscribe directly from this click, before any await (required on iPhone).
   ready=null;
   const sub=current.existing||await current.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:current.key});
   if(!matches(sub,current.key))throw Error('The device subscription did not match the signing key.');
   const session=await sessionFor(current.owner),id=env.crypto.randomUUID();
   remember({owner:current.owner,id});
   const json=sub.toJSON();
   const result=await call({action:'test',attempt:id,subscription:{endpoint:json.endpoint,keys:{p256dh:json.keys?.p256dh,auth:json.keys?.auth}}},session);
   if(result.status!=='queued')throw Error('The test was not queued. Try again later.');
   return result;
  },
  async status(action='status'){
   const a=stored();if(!a)throw Error('No background test on this device.');
   return call({action,attempt:a.id},await sessionFor(a.owner));
  },
  async unsubscribe(){
   const session=await read(),reg=await env.navigator.serviceWorker.getRegistration();if(!reg?.active)throw Error('Notification worker is unavailable.');
   const data=await call({action:'key'},session),key=decodeKey(data.publicKey,env.atob.bind(env)),sub=await reg.pushManager.getSubscription();
   await sessionFor(session.user.id);
   if(sub&&!matches(sub,key))throw Error('Unrelated subscription left unchanged.');
   const a=stored();if(a?.owner===session.user.id)await call({action:'cancel',attempt:a.id},session).catch(()=>{});
   if(sub&&!await sub.unsubscribe())throw Error('Device could not remove the subscription.');
   ready=null;last=null;try{env.localStorage.removeItem(STORE)}catch{}return true;
  }
 };
}
const messages={queued:'Queued. Close FRAME now; look for a notification in about 20 seconds.',sending:'Contacting the push provider.',accepted:'Push provider accepted the test. Check Notification Center to confirm receipt.',failed:'Push provider rejected or could not receive the test.',cancelled:'Test cancelled.',expired:'Test expired before completion.',unknown:'Test is no longer available.',unauthorized:'Sign in to an eligible FRAME account.'};
function mount(parent){
 if(!eligible(window)||!window.Frame147Client)return;
 const d=document.createElement('div'),status=document.createElement('p'),actions=document.createElement('div');
 status.setAttribute('role','status');status.textContent='Background notification test: sign in, prepare, then send a single delayed test. Scheduled episode push is not enabled.';
 const test=create(window,window.Frame147Client);let prepared=false,busy=false;
 function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',async()=>{
  if(busy)return;busy=true;refresh();
  try{status.textContent=await action()}catch(e){status.textContent=e?.name==='NotAllowedError'?'Device notification permission was not granted.':e?.message||'Background test unavailable.'}finally{busy=false;refresh()}
 });actions.append(b);return b}
 const prepare=button('Prepare background test',async()=>{prepared=false;await test.prepare();prepared=true;return 'Ready. Tap Send delayed background test to authorize and queue the test.'});
 const send=button('Send delayed background test',async()=>{prepared=false;const r=await test.send();return messages[r.status]});
 const check=button('Check background test',async()=>{const r=await test.status();return messages[r.status]||'Test unavailable.'});
 const cancel=button('Cancel background test',async()=>{const r=await test.status('cancel');return messages[r.status]||'Test unavailable.'});
 const remove=button('Remove test subscription',async()=>{prepared=false;await test.unsubscribe();return 'Test subscription removed from this device.'});
 function refresh(){for(const b of [prepare,check,cancel,remove])b.disabled=busy;send.disabled=busy||!prepared;}
 d.append(status,actions);parent.append(d);refresh();
}
return {eligible,decodeKey,matches,create,mount,messages};
});
