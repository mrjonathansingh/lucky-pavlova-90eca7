'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(process.argv[2]||'frame-preview-output');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const filename=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream'});
 fs.createReadStream(filename).pipe(res);
});
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  const receipt='99abdbf0-1d90-4fed-9f1c-05f0912e3a44';let calls=0;
  await context.route('**/*',async r=>{
   if(r.request().url().startsWith(base+'/'))return r.continue();
   if(new URL(r.request().url()).pathname==='/rest/v1/rpc/frame152_receipt_complete'){
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':r.request().headers()['access-control-request-headers']||'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Content-Type':'application/json'};
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    assert.deepEqual(r.request().postDataJSON(),{p_receipt:receipt});calls++;
    return r.fulfill({status:200,headers,body:'true'});
   }
   return r.abort();
  });
  const page=await context.newPage();
  for(const [file,title] of [['privacy.html','Privacy policy'],['terms.html','Terms of service'],['support.html','FRAME support'],['account-deletion.html','Delete your FRAME account']]){
   await page.goto(base+'/'+file);assert.equal(await page.locator('h1').innerText(),title);
   assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex,nofollow');
  }
  await page.locator('#receipt').fill('invalid');await page.getByRole('button',{name:'Check completion'}).click();assert.equal(calls,0);
  await page.locator('#receipt').fill(receipt);await page.getByRole('button',{name:'Check completion'}).click();
  await page.waitForFunction(()=>document.getElementById('receipt-result').textContent.startsWith('Deletion completed'));
  assert.equal(calls,1);console.log('Draft privacy, terms, support and isolated guest receipt UI passed');
  await page.goto(base+'/');
  const welcome=page.locator('#frame148-welcome');await welcome.getByRole('link',{name:'Privacy policy',exact:true}).click({timeout:15000});
  assert.equal(await page.locator('h1').innerText(),'Privacy policy');assert.equal(await page.locator('a[href="mailto:mrjonathansingh@gmail.com"]').count()>0,true);
  await page.getByRole('link',{name:'Terms of service',exact:true}).click();
  assert.equal(await page.locator('h1').innerText(),'Terms of service');assert.match(await page.locator('main').innerText(),/13 and over/);
  await page.getByRole('link',{name:'Back to FRAME',exact:true}).click();
  await page.getByRole('button',{name:'Continue as guest',exact:true}).click({timeout:15000});
  await page.locator('nav.bottom [data-nav="settings"]').click();
  const legal=page.getByRole('navigation',{name:'FRAME legal and support'});
  for(const [title,href] of [['Privacy policy','./privacy.html'],['Terms of service','./terms.html'],['Support','./support.html'],['Account deletion','./account-deletion.html']])assert.equal(await legal.getByRole('link',{name:title,exact:true}).getAttribute('href'),href);
  assert.equal(calls,1);console.log('Legal pages reachable before sign-in and from guest Settings; no extra cloud receipt calls');
  await page.getByRole('button',{name:'Test sync with sample data'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-cloud-result]')?.textContent.includes('sample checks passed'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('frame147_device_sync')),null);
  console.log('Guest two-device sync rehearsal passed; real account sync remained off');
  await context.close();
 }finally{await browser?.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
