// The one-time beta diagnostic will send only a generic test notification.
export const DELAY_MS=20000;
export const ALLOWED_ORIGIN='https://frame-beta-git-develop-frame-151-la-5a014b-mrjonathansingh-1009.vercel.app';
export function uuid(value){return typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);}
export function subscription(raw){
 if(!raw||typeof raw.endpoint!=='string'||raw.endpoint.length>2048)return null;
 try{
  const u=new URL(raw.endpoint),h=u.hostname;
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||u.pathname==='/'||h.endsWith('.'))return null;
  // Explicit Web Push provider hosts only. No redirects or arbitrary outbound URLs.
  if(!(h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h.endsWith('.notify.windows.com')))return null;
  const p=raw.keys?.p256dh,a=raw.keys?.auth;
  if(typeof p!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(p)||typeof a!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(a))return null;
  return {endpoint:u.href,keys:{p256dh:p,auth:a}};
 }catch{return null}
}
export async function deliver({control,send,sleep,attempt}){
 await sleep(DELAY_MS);
 // Recheck the account/session and cancellation before contacting a push provider.
 if(await control('claim',attempt)!=='sending')return 'not-sent';
 try{await send();await control('accepted',attempt);return 'accepted';}
 catch{await control('failed',attempt).catch(()=>{});return 'failed';}
}
