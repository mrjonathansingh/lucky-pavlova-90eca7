import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import webpush from 'npm:web-push@3.6.7';
import { ALLOWED_ORIGIN, DELAY_MS, deliver, subscription, uuid } from './protocol.mjs';

const url=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const cors={'Access-Control-Allow-Origin':ALLOWED_ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-supabase-api-version','Vary':'Origin','Cache-Control':'no-store'};
const out=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
async function keys(){
 const pair=webpush.generateVAPIDKeys();
 const {data,error}=await db.rpc('frame153_vapid',{p_public:pair.publicKey,p_private:pair.privateKey});
 if(error||!data?.publicKey||!data?.privateKey)throw Error('VAPID unavailable');
 return data as {publicKey:string,privateKey:string};
}
function claimSession(token:string){
 try{const value=token.split('.')[1];return JSON.parse(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')));}catch{return null;}
}
Deno.serve(async req=>{
 if(req.headers.get('origin')!==ALLOWED_ORIGIN)return out(403,{error:'Beta origin required'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return out(405,{error:'POST required'});
 const auth=req.headers.get('authorization')||'';
 if(!auth.startsWith('Bearer ')||auth.length>8192)return out(401,{error:'Sign in required'});
 const token=auth.slice(7);
 try{
  const {data,error}=await db.auth.getUser(token),u=data?.user;
  if(error||!u?.email_confirmed_at||u.is_anonymous)return out(401,{error:'Verified account required'});
  const claims=claimSession(token);if(claims?.sub!==u.id||!uuid(claims.session_id))return out(401,{error:'Session unavailable'});
  const control=async(action:string,id:string|null=null)=>{
   const {data,error}=await db.rpc('frame153_test_control',{p_action:action,p_owner:u.id,p_session:claims.session_id,p_attempt:id});
   if(error||typeof data!=='string')throw Error('Operation unavailable');return data;
  };
  if(await control('check')!=='ready')return out(403,{error:'Account not eligible'});
  if(Number(req.headers.get('content-length')||0)>4096)return out(413,{error:'Request too large'});
  const reader=req.body?.getReader();if(!reader)return out(400,{error:'Body required'});
  const decoder=new TextDecoder();let text='',size=0;
  while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>4096){await reader.cancel();return out(413,{error:'Request too large'});}text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();
  const body=JSON.parse(text);
  if(body?.action==='key'){const v=await keys();return out(200,{publicKey:v.publicKey,delaySeconds:DELAY_MS/1000});}
  if(!uuid(body?.attempt))return out(400,{error:'Invalid test identifier'});
  if(body.action==='status'||body.action==='cancel')return out(200,{status:await control(body.action,body.attempt)});
  if(body.action!=='test')return out(400,{error:'Unknown request'});
  const sub=subscription(body.subscription);if(!sub)return out(400,{error:'Unsupported push subscription'});
  const runtime=(globalThis as any).EdgeRuntime;if(typeof runtime?.waitUntil!=='function')return out(503,{error:'Background runtime unavailable'});
  const v=await keys();
  const result=await control('queue',body.attempt);
  if(result!=='queued')return out(429,{status:result});
  // The subscription and key exist only in this transient worker. Neither is logged.
  runtime.waitUntil(deliver({
   control,attempt:body.attempt,sleep:(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms)),
   send:()=>webpush.sendNotification(sub,JSON.stringify({version:1,type:'test'}),{
    TTL:60,urgency:'normal',timeout:10000,
    vapidDetails:{subject:ALLOWED_ORIGIN,publicKey:v.publicKey,privateKey:v.privateKey}
   })
  }).catch(()=>{}));
  return out(202,{status:'queued',delaySeconds:DELAY_MS/1000});
 }catch{return out(503,{error:'Background test unavailable'});}
});
