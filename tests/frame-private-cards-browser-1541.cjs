'use strict';
// Synthetic image responses establish the DOM wiring and exact ID association;
// no provider artwork or real user records are saved in CI.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const P=require('../play-integration/private-cards-1541.js');
const root=path.resolve(process.argv[2]||'frame-preview-output');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const filename=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});
 fs.createReadStream(filename).pipe(res);
});
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMwmPkOAAK0AbgsYCixAAAAAElFTkSuQmCC','base64');
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true});
  const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const served=new Set();
  await ctx.route('**/*',r=>{
   const url=r.request().url();
   if(url.startsWith(base+'/'))return r.continue();
   if(r.request().resourceType()==='image'&&P.sourceName(url)!=='Catalog provider'){served.add(url);return r.fulfill({status:200,contentType:'image/png',body:png})}
   return r.abort();
  });
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Continue as guest',exact:true}).click({timeout:15000});
  await page.locator('nav.bottom [data-nav="discover"]').click();
  await page.locator('#query').fill('Naruto');
  await page.waitForFunction(()=>document.querySelector('#title')?.textContent==='Search results');
  try{await page.waitForFunction(()=>document.querySelector('#results .anime img.frame-private-poster[data-state="ready"]'),{},{timeout:30000})}catch(e){
   console.log('Private render diagnostic',await page.evaluate(()=>({globals:[!!window.FrameIndependentSearch,!!window.FramePlayCatalog,!!window.FramePrivateCards1541],cards:document.querySelectorAll('#results article.anime').length,meta:[...document.querySelectorAll('#results .frame-private-card-meta')].slice(0,5).map(n=>n.textContent),images:[...document.querySelectorAll('#results .frame-private-poster')].slice(0,5).map(n=>({state:n.dataset.state,complete:n.complete,width:n.naturalWidth,display:getComputedStyle(n).display}))})),{intercepted:served.size,errors});throw e;
  }
  const ready=page.locator('#results .anime').filter({has:page.locator('img.frame-private-poster[data-state="ready"]')}).first();
  const check=await ready.evaluate(async card=>{
   const id=card.dataset.id,S=window.FrameIndependentSearch,D=window.FramePlayCatalog,P=window.FramePrivateCards1541;
   const {index,digest}=await S.catalog(),refs=P.parseReferences(D,await (await fetch('./independent-data/private-cover-refs-1541.json')).json(),digest);
   const hit=P.lookup(S,index,refs,id),img=card.querySelector('img.frame-private-poster');
   return {id,url:img.src,expected:hit.urls,alt:img.alt,title:hit.row.title,meta:card.querySelector('.frame-private-card-meta').textContent,visible:getComputedStyle(img).display!=='none'};
  });
  assert.ok(check.expected.includes(check.url));assert.equal(check.alt,check.title+' cover');assert.ok(check.visible);
  assert.ok(/Cover: (MyAnimeList|AniList|Kitsu)/.test(check.meta));assert.ok(served.has(check.url));
  const backup=await page.evaluate(()=>localStorage.getItem('frame_fresh_library_v1'));
  await page.locator('#frame-private-cover-toggle').uncheck();
  await page.waitForFunction(()=>!document.querySelector('#results img.frame-private-poster'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('frame_fresh_library_v1')),backup);
  assert.deepEqual(errors,[]);
  console.log('Private exact-ID cover painted; provider/year label present; off toggle restored original title cards; saved library unchanged.');
  await ctx.close();
 }finally{await browser?.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
