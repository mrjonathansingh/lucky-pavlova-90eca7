'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('148 late catalog page cannot contaminate another search; duplicate anime IDs filtered',async()=>{
 const source=read('assets/frame-core.js'),block=source.slice(source.indexOf("const oldMore=$('more');"),source.indexOf('\nasync function aniQuery',source.indexOf("const oldMore=$('more');")));
 let handler,resolve,shown=0,toasts=0;const more={cloneNode(){return this},replaceWith(){},addEventListener(_,f){handler=f},classList:{add(){}},disabled:false};
 const env={$:()=>more,token:1,frame115ActiveCatalogKey:'search:naruto',modeForMore:'search',query:'naruto',page:1,catalog:[{mal_id:'1'}],loadingMore:false,getAnime:()=>new Promise(r=>resolve=r),show:()=>shown++,showToast:()=>toasts++};
 vm.runInNewContext(block,env);let request=handler();env.token++;env.query='gojo';env.frame115ActiveCatalogKey='search:gojo';resolve([{mal_id:'old'}]);await request;assert.equal(shown,0);assert.equal(env.page,1);assert.equal(env.catalog.length,1);assert.equal(more.disabled,false);
 request=handler();resolve([{mal_id:'1'},{mal_id:'2'},{mal_id:'2'}]);await request;assert.equal(shown,1);assert.equal(env.page,2);assert.equal(env.catalog.length,2);assert.equal(toasts,0);
});
test('148 clearing dedicated Search preserves its route',()=>{const source=read('assets/frame-core.js');assert.match(source,/if\(!query\)\{if\(document\.body\.classList\.contains\('frame-search-mode'\)\)\{load\('discover'\);return\}/)});
test('148 schedule warmup cannot overwrite a foreground calendar; week transitions clear old data',()=>{
 const source=read('assets/frame-105-worlds.js');const expression=source.match(/const ownsView=(.*);/)[1];const env={requestId:3,warmGeneration:3,active:false};const owns=vm.runInNewContext(expression,env);assert.equal(owns(),true);env.active=true;assert.equal(owns(),false);env.active=false;env.requestId++;assert.equal(owns(),false);
 assert.match(source,/if\(!ownsView\(\)\)return false/);assert.match(source,/if\(output\.dataset\.frame121Prepared!==key\)\{entries=\[\];delete output\.dataset\.frame121Prepared;output\.textContent='Loading airing schedule…'\}/);
 assert.match(source,/if\(!json\.data\.Page\.pageInfo\.hasNextPage\)\{complete=true;break\}/);assert.match(source,/if\(offset===0\)saveSchedule\(key,all,complete\)/);assert.match(source,/while\(weekCache\.size>12\)/);assert.match(source,/Array\.isArray\(v\)\?v\.filter/);
});
