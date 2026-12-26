'use strict';
// FRAME 151 candidate: generated application UI only. Leave all catalog data,
// provider logic, stored records, source controllers and world artwork unchanged.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {replaceOnce}=require('./build-frame-independent-schedule.cjs');
const original=require('./frame-original-artwork-1503.cjs');
const navHook="document.querySelector('.bottom').addEventListener('click',e=>";
const navGuard=`// Cancel pending typed searches before the existing navigation handlers run.
// Do not change the text, route, artwork, library, or event propagation.
document.addEventListener('click',e=>{
 const button=e.target.closest?.('nav.bottom [data-nav]');
 if(!button||['discover','search'].includes(button.dataset.nav)||!query)return;
 clearTimeout(timer);token++;if(controller)controller.abort();
},true);
`;
const moreStart="const oldMore=$('more');const freshMore=oldMore.cloneNode(true);oldMore.replaceWith(freshMore);";
const oldPaging="freshMore.addEventListener('click',async()=>{if(loadingMore)return;loadingMore=true;freshMore.disabled=true;freshMore.textContent='Loading…';try{const next=page+1,q=modeForMore==='search'?query:null,items=await getAnime('https://api.jikan.moe/v4/top/anime?limit=25&sfw=true&page='+next,modeForMore,q,next);page=next;catalog.push(...items);show(catalog);if(!items.length)freshMore.classList.add('hidden')}catch{showToast('Unable to load more right now')}finally{loadingMore=false;freshMore.disabled=false;freshMore.textContent='Load more anime'}});";
const newPaging=`freshMore.addEventListener('click',async()=>{
 // Do not paginate an old grid during the debounce for a new query.
 const q=modeForMore==='search'?query:null;
 if(loadingMore||(query&&(modeForMore!=='search'||frame115ActiveCatalogKey!=='search:'+q.toLowerCase())))return;
 const requestToken=token,requestMode=modeForMore,requestKey=frame115ActiveCatalogKey;
 const current=()=>requestToken===token&&requestMode===modeForMore&&requestKey===frame115ActiveCatalogKey;
 loadingMore=true;freshMore.disabled=true;freshMore.textContent='Loading…';
 try{
  const next=page+1,items=await getAnime('https://api.jikan.moe/v4/top/anime?limit=25&sfw=true&page='+next,requestMode,q,next);
  if(!current())return;
  page=next;catalog.push(...items);show(catalog);if(!items.length)freshMore.classList.add('hidden');
 }catch{if(current())showToast('Unable to load more right now')}
 finally{loadingMore=false;freshMore.disabled=false;freshMore.textContent='Load more anime'}
});`;
function patchCore(code){
 // The original direct listener and later replacement remain otherwise intact.
 code=replaceOnce(code,navHook,navGuard+navHook);
 return replaceOnce(code,moreStart+oldPaging,moreStart+newPaging);
}
function patchHtml(html){
 html=replaceOnce(html,'150.4 · Catalog coverage beta','151 · Stability candidate');
 return replaceOnce(html,'frame-core.js?v=150h','frame-core.js?v=151a');
}
function run(out){
 const core=path.join(out,'assets/frame-core.js'),html=path.join(out,'index.html'),sw=path.join(out,'sw.js');
 const code=patchCore(fs.readFileSync(core,'utf8'));new vm.Script(code);
 const index=patchHtml(fs.readFileSync(html,'utf8'));
 const worker=replaceOnce(fs.readFileSync(sw,'utf8'),'frame-pwa-v150h','frame-pwa-v151a');new vm.Script(worker);
 fs.writeFileSync(core,code);fs.writeFileSync(html,index);fs.writeFileSync(sw,worker);
 original.verifyOutput(out);
}
module.exports={patchCore,patchHtml,run,navGuard,newPaging};
if(require.main===module){if(!process.argv[2])throw Error('Output directory required');run(process.argv[2]);}
