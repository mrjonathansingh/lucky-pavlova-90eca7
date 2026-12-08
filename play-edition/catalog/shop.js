/* Local simulation only. This module is NOT a billing or entitlement security boundary. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.FramePlayShop=api;api.mount(root.document,root.localStorage)}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const PRODUCTS=Object.freeze([
 {id:'frame_remove_ads',title:'Remove ads',cents:99,world:null},
 {id:'frame_world_crimson',title:'Crimson Blade',cents:399,world:'crimson'},
 {id:'frame_world_shadow',title:'Shadow',cents:399,world:'shadow'},
 {id:'frame_world_cursed',title:'Cursed Realm',cents:399,world:'cursed'},
 {id:'frame_world_village',title:'Hidden Village',cents:399,world:'village'}
].map(Object.freeze));
const known=id=>PRODUCTS.some(p=>p.id===id);
const clean=rows=>Array.isArray(rows)?rows.filter(r=>r&&known(r.id)&&['pending','purchased','canceled','refunded'].includes(r.state)).map(r=>({id:r.id,state:r.state})):[]; 
function transition(rows,id,next){if(!known(id))throw Error('Unknown simulated product');if(!['pending','purchased','canceled','refunded'].includes(next))throw Error('Invalid simulated purchase state');const records=clean(rows),current=records.find(r=>r.id===id)?.state;
 if(current==='purchased'&&next!=='refunded'&&next!=='purchased')throw Error('Already purchased');
 if(next==='refunded'&&current!=='purchased')throw Error('Only a completed purchase can be refunded');
 if(next==='canceled'&&current!=='pending')throw Error('No pending purchase');
 if(next==='purchased'&&current!=='pending'&&current!=='purchased')throw Error('Start simulated purchase first');
 return [...records.filter(r=>r.id!==id),{id,state:next}];
}
function entitlements(rows){const owned=new Set(clean(rows).filter(r=>r.state==='purchased').map(r=>r.id));return {adFree:owned.has('frame_remove_ads'),worlds:['default',...PRODUCTS.filter(p=>p.world&&owned.has(p.id)).map(p=>p.world)]}}
function shouldShowAd(screen,rows,{simulation=false,consent=false,ready=false}={}){return simulation&&consent&&ready&&screen==='discover'&&!entitlements(rows).adFree}
function mount(doc,storage){
 const $=id=>doc.getElementById(id),root=$('shop-products');if(!root)return;
 const KEY='frame-play-shop-simulation-v1';let records=[];
 try{records=clean(JSON.parse(storage.getItem(KEY)||'[]'))}catch{}
 const save=next=>{try{storage.setItem(KEY,JSON.stringify(next));records=next;return true}catch{$('shop-status').textContent='Simulation storage unavailable.';return false}};
 const node=(tag,text)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;return n};
 function render(){root.replaceChildren();for(const p of PRODUCTS){const state=records.find(r=>r.id===p.id)?.state,card=node('article');card.append(node('strong',p.title+' · $'+(p.cents/100).toFixed(2)),node('small',state==='purchased'?'Simulated ownership':state==='pending'?'Pending test payment':'One-time purchase · simulation'));
 const action=(label,next)=>{const b=node('button',label);b.type='button';b.onclick=()=>{try{if(save(transition(records,p.id,next))){render();$('shop-status').textContent='Simulated '+p.title+': '+next+'. No charge.'}}catch(e){$('shop-status').textContent=e.message}};card.append(b)};
 card.append(node('br'));if(state==='purchased')action('Simulate refund','refunded');else if(state==='pending'){action('Complete test purchase','purchased');action('Cancel','canceled')}else action('Simulate purchase','pending');root.append(card)}
 $('shop-test-ad').hidden=!shouldShowAd('discover',records,{simulation:true,consent:true,ready:true});
 }
 $('shop-restore').onclick=()=>{try{records=clean(JSON.parse(storage.getItem(KEY)||'[]'));render();$('shop-status').textContent='Restored local simulated receipts only. Real Google Play restore is not connected.'}catch{$('shop-status').textContent='Local restore failed.'}};
 $('shop-reset').onclick=()=>{if(save([])){render();$('shop-status').textContent='Simulated purchases reset.'}};
 render();
}
return {PRODUCTS,transition,entitlements,shouldShowAd,mount};
});
