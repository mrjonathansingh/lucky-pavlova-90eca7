/* FRAME 147 — offline-first, revisioned sync protocol. No network or storage at module load. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameSync147=api;
})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const MAX_BYTES=1_000_000, MAX_RECORDS=5000, BAD=new Set(['__proto__','prototype','constructor']);
const KEYS={library:'frame_fresh_library_v1',metadata:'frame_library_metadata_v1',hunter:'frame124_hunter_v1'};
const HUNTER=['seriesRatings','seasonRatings','seriesNotes','seasonNotes','shelves','rewatches'];
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
function fail(message){throw Error(message)}
function clean(x,depth=0){
 if(depth>20)fail('Data is too deeply nested.');
 if(x===null||typeof x==='boolean'||typeof x==='string'||(typeof x==='number'&&Number.isFinite(x)))return x;
 if(Array.isArray(x)){if(x.length>MAX_RECORDS)fail('Too many records. Export a local backup.');return x.map(v=>clean(v,depth+1));}
 if(!object(x))fail('Invalid saved data.');
 const out=Object.create(null);const names=Object.keys(x);
 if(names.length>MAX_RECORDS)fail('Too many fields.');
 for(const k of names.sort()){if(BAD.has(k))fail('Unsafe field name.');out[k]=clean(x[k],depth+1);}
 return out;
}
const canonical=x=>x===undefined?undefined:JSON.stringify(clean(x));
const equal=(a,b)=>canonical(a)===canonical(b);
const clone=x=>x===undefined?undefined:JSON.parse(canonical(x));
function empty(){return {schema:1,library:[],metadata:{},hunter:{seriesRatings:{},seasonRatings:{},seriesNotes:{},seasonNotes:{},shelves:[],rewatches:{}}}}
function validate(raw){
 if(!object(raw)||raw.schema!==1||!Array.isArray(raw.library)||!object(raw.metadata)||!object(raw.hunter))fail('Unrecognized FRAME snapshot.');
 if(Object.keys(raw).some(k=>!['schema','library','metadata','hunter'].includes(k))||Object.keys(raw.hunter).some(k=>!HUNTER.includes(k)))fail('Unsupported data in snapshot.');
 const result=clone(raw),ids=new Set();
 for(const a of result.library){
  if(!object(a)||!['number','string'].includes(typeof a.id)||!String(a.id).trim()||String(a.id).length>180||BAD.has(String(a.id))||ids.has(String(a.id))||typeof a.title!=='string'||!a.title.trim())fail('Invalid or duplicate anime identity. Export a backup instead.');
  if(a.watched!=null&&(!Number.isSafeInteger(Number(a.watched))||Number(a.watched)<0||Number(a.watched)>999999))fail('Invalid watched progress.');
  ids.add(String(a.id));
 }
 for(const k of HUNTER){if(k==='shelves'){if(!Array.isArray(result.hunter[k]))fail('Invalid shelves.')}else if(!object(result.hunter[k]))fail('Invalid Hunter data.');}
 if(Object.keys(result.metadata).some(k=>!object(result.metadata[k])))fail('Invalid list metadata.');
 if(new TextEncoder().encode(JSON.stringify(result)).length>MAX_BYTES)fail('Snapshot exceeds the beta limit; nothing was uploaded.');
 return result;
}
function readJSON(storage,key,fallback){
 const raw=storage.getItem(key);if(raw===null)return fallback;
 try{return JSON.parse(raw)}catch{fail('Unreadable local data. Export a backup before proceeding.')}
}
function readTracker(storage){
 const raw=readJSON(storage,KEYS.hunter,{});
 if(!object(raw))fail('Unreadable Hunter data.');
 const snap=empty();snap.library=readJSON(storage,KEYS.library,[]);snap.metadata=readJSON(storage,KEYS.metadata,{});
 for(const k of HUNTER)if(own(raw,k))snap.hunter[k]=raw[k];
 return validate(snap);
}
function keyed(items){return Object.fromEntries(items.map(a=>[String(a.id),a]))}
function merge(base,local,remote,choice){
 const b=validate(base||empty()),l=validate(local),r=validate(remote),conflicts=[];
 if(choice!==undefined&&!['local','cloud'].includes(choice))fail('Invalid conflict decision.');
 function field(a,x,y,path){
  if(equal(x,y))return clone(x);
  if(equal(a,x))return clone(y);
  if(equal(a,y))return clone(x);
  // Merge separate field edits, never reinterpret deletion as an empty object.
  if(object(x)&&object(y)&&(a===undefined||object(a))){
   const before=a||{},out=Object.create(null);
   for(const k of new Set([...Object.keys(before),...Object.keys(x),...Object.keys(y)])){
    const v=field(own(before,k)?before[k]:undefined,own(x,k)?x[k]:undefined,own(y,k)?y[k]:undefined,[...path,k]);
    if(v!==undefined)out[k]=v;
   }
   return out;
  }
  conflicts.push(path);
  return clone(choice==='cloud'?y:x);
 }
 const rows=field(keyed(b.library),keyed(l.library),keyed(r.library),['library']);
 // Preserve the cloud order, then append local-only titles. Avoid order-only revision oscillation.
 const order=[...new Set([...r.library,...l.library].map(a=>String(a.id)))];
 const snapshot=validate({schema:1,library:order.filter(id=>own(rows,id)).map(id=>rows[id]),metadata:field(b.metadata,l.metadata,r.metadata,['metadata']),hunter:field(b.hunter,l.hunter,r.hunter,['hunter'])});
 return {snapshot,conflicts,requiresDecision:conflicts.length>0&&!choice};
}
function revision(v){return Number.isSafeInteger(v)&&v>=0}
function record(raw){
 if(raw==null)return {revision:0,snapshot:empty()};
 if(!object(raw)||!revision(raw.revision)||raw.revision<1)fail('Invalid cloud revision.');
 return {revision:raw.revision,snapshot:validate(raw.snapshot)};
}
/* Cloud adapter returns a versioned record, conditionally commits a revision, or throws.
   Client never overwrites conflicting data without explicit observed-plan approval. */
async function plan({remote,owner,local,base}){
 if(typeof owner!=='string'||!owner)fail('Sign in before syncing.');
 const mine=validate(local);
 if(base&&(!revision(base.revision)||base.owner!==owner))fail('Account or revision changed. Sync paused.');
 const original=base?validate(base.snapshot):empty();
 // 147.3: the verified local base already contains the exact last acknowledged
 // cloud snapshot. Ask for only its revision first, and fetch content on change.
 let current;
 if(base&&typeof remote.revision==='function'){
  const rev=await remote.revision(owner);
  if(!revision(rev)||rev<base.revision)fail('Account or revision changed. Sync paused.');
  current=rev===base.revision?{revision:rev,snapshot:original}:record(await remote.read(owner));
 }else current=record(await remote.read(owner));
 if(base&&base.revision>current.revision)fail('Account or revision changed. Sync paused.');
 if(base&&base.revision===current.revision&&!equal(original,current.snapshot))fail('Cloud record changed without a new revision.');
 const merged=merge(original,mine,current.snapshot);
 return {owner,revision:current.revision,local:mine,cloud:current.snapshot,base:original,...merged};
}
async function commit({remote,proposal,readLocal,applyLocal,saveBase,choice,active}){
 const p=proposal;
 if(!p||!active(p.owner))fail('Sync paused.');
 if(!equal(validate(readLocal()),p.local))return {status:'local-changed'};
 const merged=merge(p.base,p.local,p.cloud,choice);
 if(merged.requiresDecision)return {status:'conflict',conflicts:merged.conflicts};
 let latest;
 if(typeof remote.revision==='function'){
  const rev=await remote.revision(p.owner);
  if(!revision(rev))fail('Invalid cloud revision.');
  if(rev!==p.revision)return {status:'stale'};
  latest={revision:rev,snapshot:validate(p.cloud)};
 }else latest=record(await remote.read(p.owner));
 if(!active(p.owner))return {status:'paused'};
 if(latest.revision!==p.revision||!equal(latest.snapshot,p.cloud))return {status:'stale'};
 if(!equal(validate(readLocal()),p.local))return {status:'local-changed'};
 let current=latest;
 if(!equal(merged.snapshot,latest.snapshot)){
  const response=await remote.commit(p.owner,p.revision,merged.snapshot);
  if(response===null)return {status:'stale'};
  current=record(response);
  if(current.revision!==p.revision+1||!equal(current.snapshot,merged.snapshot))fail('Unexpected sync response. Local list unchanged.');
 }
 if(!active(p.owner)||!equal(validate(readLocal()),p.local))return {status:'local-changed'};
 // Apply synchronously before saving base; never discard local changes made during an await.
 // A failed apply leaves the old base so retry does not treat cloud-edits as local deletions.
 if(!equal(p.local,current.snapshot))applyLocal(current.snapshot);
 saveBase({owner:p.owner,revision:current.revision,snapshot:clone(current.snapshot)});
 return {status:'synced',revision:current.revision};
}
/* Managed SDK boundary. No SDK credentials, endpoint, or account provider are shipped.
   Auth must be verified before every read/commit/history request. */
function supabaseAdapter(client){
 async function requireOwner(owner){
  const {data,error}=await client.auth.getUser();
  if(error||data?.user?.id!==owner)fail('Sign in again to continue.');
 }
 async function call(owner,fn,args){
  await requireOwner(owner);const {data,error}=await client.rpc(fn,{p_owner:owner,...args});
  if(error)fail('Cloud request unavailable. Local data is safe.');return data;
 }
 return {
  async read(owner){return await call(owner,'frame147_read',{});},
  async revision(owner){const rev=await call(owner,'frame147_revision',{});if(!revision(rev))fail('Invalid cloud revision.');return rev;},
  async commit(owner,expected,snapshot){return await call(owner,'frame147_commit',{p_expected:expected,p_snapshot:validate(snapshot)});},
  async history(owner){const rows=await call(owner,'frame147_history',{});if(!Array.isArray(rows))fail('Backup history unavailable.');return rows.map(record);}
 };
}
/* Memory-only server and clients for real protocol rehearsal. No localStorage or network. */
function fixtureServer(){
 const accounts=new Map();
 const state=owner=>{if(!accounts.has(owner))accounts.set(owner,{head:null,history:[]});return accounts.get(owner)};
 return {
  async read(owner){return clone(state(owner).head)},
  async commit(owner,expected,snapshot){
   const s=state(owner);if((s.head?.revision||0)!==expected)return null;
   const current={revision:expected+1,snapshot:validate(snapshot)};s.head=clone(current);
   s.history.unshift(clone(current));s.history=s.history.slice(0,5);return clone(current);
  },
  async history(owner){return clone(state(owner).history)}
 };
}
function fixtureDevice(snapshot=empty()){
 let local=validate(snapshot),base=null,enabled=true;
 return {
  read:()=>clone(local),write:s=>{local=validate(s)},base:()=>clone(base),pause:()=>{enabled=false},
  async prepare(remote,owner){return plan({remote,owner,local,base})},
  async finish(remote,proposal,choice){return commit({remote,proposal,choice,readLocal:()=>local,applyLocal:s=>{local=validate(s)},saveBase:b=>{base=clone(b)},active:()=>enabled})}
 };
}
async function rehearse(){
 const results=[],server=fixtureServer(),mine=empty();mine.library=[{id:'demo-1',title:'Sample anime',watched:2,status:'Watching'}];
 const a=fixtureDevice(mine),b=fixtureDevice(),owner='demo-account';
 function check(name,condition){if(!condition)fail(name+' failed');results.push(name);}
 let p=await a.prepare(server,owner);check('First device uploads revision 1',(await a.finish(server,p)).revision===1);
 p=await b.prepare(server,owner);check('Second device receives watch progress',(await b.finish(server,p)).status==='synced'&&b.read().library[0].watched===2);
 const x=a.read();x.library[0].watched=4;a.write(x);
 const y=b.read();y.metadata['demo-1']={favorite:true};b.write(y);
 await a.finish(server,await a.prepare(server,owner));
 check('Offline edits merge with cloud changes',(await b.finish(server,await b.prepare(server,owner))).status==='synced'&&b.read().library[0].watched===4&&b.read().metadata['demo-1'].favorite);
 await a.finish(server,await a.prepare(server,owner));
 const aa=a.read();aa.library[0].watched=5;a.write(aa);
 const bb=b.read();bb.library[0].watched=1;b.write(bb);
 await a.finish(server,await a.prepare(server,owner));
 p=await b.prepare(server,owner);
 check('Conflicting episode edits pause, without overwriting',(await b.finish(server,p)).status==='conflict'&&b.read().library[0].watched===1);
 check('Explicit conflict resolution keeps the selected progress',(await b.finish(server,p,'cloud')).status==='synced'&&b.read().library[0].watched===5);
 const history=await server.history(owner);
 check('Revision history retains recoverable copies',history.length>=2&&history.some(v=>v.snapshot.library[0].watched===2));
 check('A different account has no access to this sample list',(await server.read('other-demo-account'))===null);
 return results;
}
return {KEYS,HUNTER,empty,validate,readTracker,equal,merge,record,plan,commit,supabaseAdapter,fixtureServer,fixtureDevice,rehearse};
});
