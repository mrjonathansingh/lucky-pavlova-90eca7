'use strict';
// Run against the isolated generated candidate with fresh browser profiles.
// No external requests, existing sessions, real accounts, or uploads.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'frame-preview-output');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const filename=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream','Cache-Control':'no-store'});
 fs.createReadStream(filename).pipe(res);
});
const worlds=['shadow','leaf','blade','curse'],sections=['home','discover','schedule','library','settings'];
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  for(const width of [390,1440])for(const world of worlds){
   const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   await ctx.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
   await ctx.addInitScript(world=>{
    localStorage.setItem('frame_selected_universe_v1',world);
   },world);
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   const guest=page.getByRole('button',{name:'Continue as guest',exact:true});
   await guest.click({timeout:15000});
   const body=page.locator('body');
   assert.equal(await body.getAttribute('data-frame-universe'),world);
   const nav=page.locator('nav.bottom');
   for(const section of sections){
    await nav.locator('[data-nav="'+section+'"]').click({timeout:10000});
    await page.waitForFunction(section=>document.body.dataset.frameSection===section,section);
    // Each world/section has an existing local scene; no visual override.
    const scene=await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--original-scene'));
    assert.ok(scene.includes('frame-original-'+world+'-'+section+'.webp'),world+'/'+section+' scene missing');
   }
   await nav.locator('[data-nav="discover"]').click();
   const input=page.locator('#query');
   await input.waitFor({state:'visible'});
   // Use a catalog term already in the pinned project data, not a network search.
   await input.fill('Naruto');
   await page.waitForFunction(()=>document.querySelector('#title')?.textContent==='Search results');
   await page.waitForFunction(()=>document.querySelector('#results .anime[data-id]')!==null,{},{timeout:30000});
   assert.equal(await input.inputValue(),'Naruto','typed query was lost');
   // Search while rapidly navigating away must not force the app off Settings.
   await input.fill('Monster');
   await nav.locator('[data-nav="settings"]').click();
   await page.waitForTimeout(700);
   assert.equal(await body.getAttribute('data-frame-section'),'settings');
   assert.equal(await page.evaluate(()=>localStorage.getItem('frame148_welcome_guest')),'yes');
   assert.deepEqual(errors,[],'uncaught browser JS errors');
   console.log(width+'px / '+world+': guest entry, five tabs, scene mapping and search passed');
   await ctx.close();
  }
 }finally{await browser?.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
