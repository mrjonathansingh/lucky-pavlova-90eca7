/* Strict receiving side for a future opted-in server Web Push sender.
   Does not subscribe, send, schedule, store or upload anything itself. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else api.mount(root);})(typeof self!=='undefined'?self:globalThis,function(){
'use strict';
function normalize(p){
 if(!p||p.version!==1)return null;
 if(p.type==='test')return {title:'FRAME background test',body:'Your device received a FRAME push test.',tag:'frame152-push-test'};
 if(p.type!=='episode'||typeof p.title!=='string'||!p.title.trim()||p.title.length>120||!Number.isInteger(p.episode)||p.episode<1||p.episode>99999||typeof p.key!=='string'||!/^[-a-zA-Z0-9_:.]{1,100}$/.test(p.key))return null;
 return {title:p.title.trim(),body:'Episode '+p.episode+' scheduled airing time passed.',tag:'frame152-push:'+p.key};
}
function mount(worker){
 worker.addEventListener('push',event=>{
  let message;try{message=normalize(event.data?.json())}catch{return}
  if(!message)return;
  // No URL, HTML, action, remote image, or other payload-controlled options.
  event.waitUntil(worker.registration.showNotification(message.title,{body:message.body,tag:message.tag,icon:'./icon-192.png'}));
 });
}
return {normalize,mount};
});
