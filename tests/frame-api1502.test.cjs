'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const W=require('../play-integration/world-preload-1502.js'),P=require('../play-integration/posters-1482.js'),B=require('../tools/build-frame-147.cjs'),C=require('../tools/build-frame-146.cjs');
test('all four worlds have exact local scene URLs; search shares Discover; no unknown theme or section',()=>{
 const urls=W.WORLDS.flatMap(w=>W.SECTIONS.map(s=>W.scene(w,s)));
 assert.equal(new Set(urls).size,20);
 assert.equal(W.scene('blade','search'),W.scene('blade','discover'));
 assert.equal(W.scene('classic','home'),null);
 assert.equal(W.scene('../other','home'),null);
 assert.equal(W.scene('leaf','invalid'),null);
 assert.equal(W.selected({getItem:()=>null}),'shadow');
 assert.equal(W.selected({getItem:()=> 'leaf'}),'leaf');
 assert.equal(W.canWarm({saveData:true}),false);
 assert.equal(W.canWarm({effectiveType:'2g'}),false);
 assert.equal(W.canWarm({effectiveType:'4g'}),true);
});
function worldFixture(connection={}){
 const created=[],events={},docEvents={},body={dataset:{frameUniverse:'leaf',frameSection:'home'}};
 class Image{constructor(){created.push(this)}}
 const doc={body,readyState:'loading',hidden:false,addEventListener(k,fn){docEvents[k]=fn}};
 let mutate;
 const win={document:doc,localStorage:{getItem:()=> 'leaf'},navigator:{connection,onLine:true},Image,MutationObserver:class{constructor(fn){mutate=fn}observe(){}},addEventListener(k,fn){events[k]=fn},requestIdleCallback(fn){fn()}};
 W.mount(win);
 return {doc,created,body,events,docEvents,mutate:()=>mutate()};
}
test('selected world starts in the head; after idle, prefetch one scene at a time and prioritize actual switches',()=>{
 const f=worldFixture();
 assert.equal(f.created.length,1);assert.equal(f.created[0].src,W.scene('leaf','home'));assert.equal(f.created[0].fetchPriority,'high');
 f.docEvents.DOMContentLoaded();assert.equal(f.created.length,1);
 f.created[0].onload();assert.equal(f.created.length,2);assert.equal(f.created[1].src,W.scene('leaf','discover'));assert.equal(f.created[1].fetchPriority,'low');
 f.body.dataset.frameSection='settings';f.mutate();assert.equal(f.created[2].src,W.scene('leaf','settings'));assert.equal(f.created[2].fetchPriority,'high');
 f.created[2].onload();assert.equal(f.created.length,3); // low-priority request still pending
 f.created[1].onload();assert.equal(f.created[3].src,W.scene('leaf','schedule'));
});
test('data saver warms only the scene currently needed, not the rest of the world',()=>{
 const f=worldFixture({saveData:true});f.docEvents.DOMContentLoaded();f.created[0].onload();
 assert.equal(f.created.length,1);
 f.body.dataset.frameSection='library';f.mutate();assert.equal(f.created.length,2);f.created[1].onload();assert.equal(f.created.length,2);
});
test('poster states distinguish missing, loading, repaired and actual failure; fallback used just once',()=>{
 const full='https://cdn.myanimelist.net/images/anime/10/100.jpg',thumb='https://cdn.myanimelist.net/images/anime/10/100t.jpg';
 let url=full;
 const img={getAttribute:()=>url,complete:false,naturalWidth:0,dataset:{posterFallback:thumb}};
 assert.equal(P.imageState(img),'loading');img.complete=true;assert.equal(P.imageState(img),'failed');
 const tried=new Set();assert.equal(P.nextSource(img,tried),thumb);url=thumb;assert.equal(P.nextSource(img,tried),null);
 img.naturalWidth=225;assert.equal(P.imageState(img),'ready');url='';assert.equal(P.imageState(img),'missing');
});
test('generated poster hook no longer has competing inline handlers, portrait not reused as a snapshot banner',()=>{
 const core=fs.readFileSync('assets/frame-core.js','utf8');
 new vm.Script(core);
 const generated=C.patchCore(core);
 assert.doesNotMatch(generated,/onerror="if\(this\.dataset\.posterFallback\)/);
 assert.match(generated,/data-poster-fallback/);
 const h=C.patchHome(fs.readFileSync('assets/frame-features.js','utf8'));new vm.Script(h);
 assert.match(h,/banner=window\.FrameCatalog146\.enabled\(\)\?\(a\.bannerImage\|\|''\)/);
 assert.match(h,/frame-trending-poster[^\n]*loading="eager" fetchpriority="high"/);
 const html=B.patchHTML('<html><head></head><body>146 · API beta</body></html>',true);
 assert.match(html,/<head><script src="\.\/assets\/frame-world-preload-1502\.js\?v=150d"/);
});
test('worker caches only successful same-origin WebP world scenes, never sign-in, HTML or provider covers',async()=>{
 const events={},stored=new Map(),requests=[];
 const cache={match:async r=>stored.get(r.url),put:async(r,response)=>stored.set(r.url,response)};
 const origin='https://frame.example';
 let type='image/webp';
 const source=B.patchWorker(fs.readFileSync('sw.js','utf8'));
 vm.runInNewContext(source,{URL,self:{location:{origin},addEventListener(k,fn){events[k]=fn}},caches:{open:async()=>cache,match:async()=>undefined},fetch:async r=>{requests.push(r.url);return {ok:true,headers:{get:()=>type},clone(){return this}}}});
 async function fetchURL(url,mode='cors'){let response;events.fetch({request:{method:'GET',url,mode},respondWith(p){response=p}});return response&&await response}
 const scene=origin+'/assets/frame-original-leaf-home.webp';
 await fetchURL(scene);await fetchURL(scene);assert.equal(requests.length,1);assert.ok(stored.has(scene));
 const html=origin+'/assets/frame-original-blade-home.webp';type='text/html';await fetchURL(html);assert.equal(stored.has(html),false);
 await fetchURL(origin+'/?code=fixture','navigate');await fetchURL(origin+'/api/private');await fetchURL('https://cdn.myanimelist.net/images/anime/1/1.jpg');
 assert.equal(stored.size,1);assert.equal(requests.length,4);
});

test('browser cache headers cover exactly the 24 known static world images, not account paths',()=>{
 const {headers}=JSON.parse(fs.readFileSync('vercel.json','utf8'));
 const actual=headers.map(x=>x.source).sort();
 const expected=W.WORLDS.flatMap(w=>['/assets/frame-original-'+w+'.webp',...W.SECTIONS.map(s=>W.scene(w,s).slice(1))]).sort();
 assert.deepEqual(actual,expected);
 assert.ok(headers.every(x=>x.headers.length===1&&x.headers[0].key==='Cache-Control'&&x.headers[0].value==='private, max-age=3600'));
});
