'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const P=require('../tools/frame-stability-151.cjs');
function fixture(){
 let cb,nav,resolve,reject;const output=[],notes=[],cleared=[],aborted=[];
 const button={disabled:false,textContent:'Load more anime',classList:{add:()=>output.push('hidden')},addEventListener:(_,fn)=>{cb=fn}};
 const c=vm.createContext({freshMore:button,loadingMore:false,query:'old',modeForMore:'search',frame115ActiveCatalogKey:'search:old',page:1,token:5,catalog:['first'],timer:4,controller:{abort:()=>aborted.push(true)},getAnime:()=>new Promise((res,rej)=>{resolve=res;reject=rej}),show:a=>output.push([...a]),showToast:n=>notes.push(n),clearTimeout:id=>cleared.push(id),document:{addEventListener:(_,fn,capture)=>{assert.equal(capture,true);nav=fn}}});
 vm.runInContext(P.newPaging+'\n'+P.navGuard,c);
 return {c,cb,click:section=>nav({target:{closest:()=>({dataset:{nav:section}})}}),resolve:a=>resolve(a),reject:()=>reject(Error('fixture')),button,output,notes,cleared,aborted};
}
test('generated patch has exact hooks; original core and provider are not modified',()=>{
 const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
 const source=read('assets/frame-core.js'),prepared=require('../tools/frame-identity-1504.cjs').core(require('../tools/build-frame-146.cjs').patchCore(source));
 const changed=P.patchCore(prepared);new vm.Script(changed);
 assert.ok(changed.includes(P.navGuard));assert.ok(changed.includes(P.newPaging));assert.ok(!source.includes(P.navGuard));
 assert.throws(()=>P.patchCore(changed));assert.throws(()=>P.patchCore('unsupported'));
});
test('in-flight pagination never contaminates a changed search, even if the old request finishes later',async()=>{
 const f=fixture(),work=f.cb();assert.equal(f.button.disabled,true);
 f.c.token++;f.c.query='new';f.c.frame115ActiveCatalogKey='search:new';f.c.catalog=['new first'];
 f.resolve(['old second']);await work;
 assert.deepEqual([...f.c.catalog],['new first']);assert.equal(f.c.page,1);assert.deepEqual(f.output,[]);assert.equal(f.button.disabled,false);
});
test('unchanged page appends once and resets its button',async()=>{
 const f=fixture(),work=f.cb();await f.cb();f.resolve(['second']);await work;
 assert.equal(f.c.page,2);assert.deepEqual([...f.c.catalog],['first','second']);assert.equal(f.button.disabled,false);
});
test('typing a different query before debounce rejects old pagination; stale errors are silent',async()=>{
 const f=fixture();f.c.query='new';await f.cb();assert.equal(f.button.disabled,false);
 f.c.query='old';const work=f.cb();f.c.token++;f.reject();await work;assert.deepEqual(f.notes,[]);
});
test('leaving Discover cancels queued query without modifying text, app route or records',()=>{
 for(const section of ['home','schedule','library','settings']){
  const f=fixture();f.click(section);assert.equal(f.c.token,6);assert.deepEqual(f.cleared,[4]);assert.deepEqual(f.aborted,[true]);assert.equal(f.c.query,'old');assert.deepEqual([...f.c.catalog],['first']);
 }
 const f=fixture();f.click('discover');f.click('search');assert.equal(f.c.token,5);assert.equal(f.cleared.length,0);
});
