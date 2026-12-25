/* FRAME 150: Google via managed Supabase OAuth. No provider credentials in the app. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.FrameGoogle150=a;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const NATIVE='app.frame.anime.api150beta://auth/callback',KEY='frame150_google_pending',TTL=10*60*1000;
const eligible=c=>c?.verified===true&&c?.googleAuthReady===true;
const failure=()=>Error('Google sign-in could not be completed.');
function redirectFor(c,location,native){
 if(!eligible(c))return null;
 if(native)return c.googleNativeRedirect===NATIVE?NATIVE:null;
 try{const u=new URL(location.href),target=u.origin+u.pathname;return u.protocol==='https:'&&Array.isArray(c.googleWebRedirects)&&c.googleWebRedirects.includes(target)?target:null;}catch{return null;}
}
function authorizationURL(raw,c,redirect){
 try{const u=new URL(raw),api=new URL(c.url),p=u.searchParams;
  if(u.protocol!=='https:'||u.origin!==api.origin||u.username||u.password||u.hash||u.pathname!=='/auth/v1/authorize')return null;
  if(p.getAll('provider').length!==1||p.get('provider')!=='google'||p.getAll('redirect_to').length!==1||p.get('redirect_to')!==redirect||p.get('code_challenge_method')?.toLowerCase()!=='s256'||! /^[A-Za-z0-9_-]{43,128}$/.test(p.get('code_challenge')||''))return null;
  return u.href;
 }catch{return null;}
}
const codeOK=code=>typeof code==='string'&&/^[A-Za-z0-9_-]{8,512}$/.test(code);
function pending(storage,target,now=Date.now()){
 try{const p=JSON.parse(storage.getItem(KEY));return p?.target===target&&Number.isFinite(p.at)&&p.at<=now&&now-p.at<=TTL;}catch{return false;}
}
function cancel(storage){try{storage.removeItem(KEY)}catch{/* fail closed on unusable storage */}}
async function start({client,connection,location,native,storage,open,now=Date.now()}){
 const target=redirectFor(connection,location,native);if(!target)throw failure();
 // The Supabase SDK generates and stores the PKCE verifier. This marker only
 // binds the UI to a user-started flow on the exact redirect route.
 try{
  if(pending(storage,target,now))throw failure();
  storage.setItem(KEY,JSON.stringify({target,at:now}));
  const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:target,skipBrowserRedirect:true,queryParams:{prompt:'select_account'}}});
  const url=!error&&authorizationURL(data?.url,connection,target);
  if(!url||!pending(storage,target,now))throw failure();
  await open(url);return true;
 }catch{cancel(storage);throw failure();}
}
async function complete({client,connection,location,native,storage,code,now=Date.now()}){
 const target=redirectFor(connection,location,native);
 if(!target||!pending(storage,target,now)||!codeOK(code)){cancel(storage);throw failure();}
 // Clear before exchange to prevent duplicate deep-link/navigation attempts.
 cancel(storage);
 const {data,error}=await client.auth.exchangeCodeForSession(code);
 if(error||!data?.session)throw failure();
 const user=data?.user;
 if(!user?.email_confirmed_at||user.is_anonymous||!user.id||!(user.app_metadata?.provider==='google'||user.app_metadata?.providers?.includes('google'))){
  try{await client.auth.signOut({scope:'local'})}catch{/* Fail closed; account verification will not proceed. */}
  throw failure();
 }
 return true;
}
function webCallback(location,history){
 const u=new URL(location.href),p=u.searchParams;
 const present=p.has('code')||p.has('error')||p.has('error_code')||p.has('error_description');
 if(!present)return null;
 const code=p.getAll('code').length===1&&!p.has('error')&&!p.has('error_code')?p.get('code'):null;
 // Remove transient auth data before tracker rendering; don't expose raw errors.
 for(const key of ['code','error','error_code','error_description','error_uri'])p.delete(key);
 history.replaceState(history.state,'',u.pathname+u.search+u.hash);
 return {code};
}
return {NATIVE,KEY,TTL,eligible,redirectFor,authorizationURL,pending,cancel,codeOK,start,complete,webCallback};
});
