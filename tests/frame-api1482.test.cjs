'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('../play-integration/provider.js'),S=require('../play-integration/search.js'),C=require('../play-integration/catalog-146.js'),P=require('../play-integration/posters-1482.js'),A=require('../play-integration/launch-148.js');
const row=(id,title)=>({title,ids:['mal:'+id],tags:[],aliases:[],type:'TV',episodes:12,status:'ONGOING',year:2026,score:8});
const a=row(1,'First'),b=row(2,'Second'),c=row(3,'No image'),index=D.createIndex([a,b,c]),digest='fixture';
const thumb='https://cdn.myanimelist.net/images/anime/10/100t.jpg',full='https://cdn.myanimelist.net/images/anime/10/100.jpg',other='https://s4.anilist.co/file/anilistcdn/media/anime/cover/medium/bx2.jpg';
const refs=[D.coverReference({picture:full,thumbnail:thumb},a),D.coverReference({thumbnail:other},b)];
test('fresh installs show posters; only explicit opt-out disables provider images',()=>{
 assert.equal(S.postersEnabled({getItem:()=>null}),true);assert.equal(S.postersEnabled({getItem:()=> 'on'}),true);assert.equal(S.postersEnabled({getItem:()=> 'off'}),false);assert.equal(S.postersEnabled({getItem(){throw Error('restricted')}}),true);
});
test('both cover sizes come from the exact same snapshot record, never fabricated',()=>{
 const m=S.mapCovers({covers:refs,sourceSHA256:digest},digest);
 assert.deepEqual(S.toItem(a,index,m).images.webp,{image_url:thumb,large_image_url:full});
 assert.deepEqual(C.browsePage(index,'discover',1,m).map(x=>x.images?.webp?.image_url||null),[thumb,null,other]);
 assert.deepEqual(S.searchPage(index,'First',1,m)[0].images.webp,{image_url:thumb,large_image_url:full});
 assert.deepEqual(S.toItem(c,index,m).images,{});
});
test('cover map rejects ambiguous records, bad hosts, mismatched digest and invalid fallback',()=>{
 assert.throws(()=>S.mapCovers({covers:refs,sourceSHA256:'other'},digest));
 const keys=D.coverKey(a);
 const m=S.mapCovers({sourceSHA256:digest,covers:[refs[0],{key:keys,poster:other},{key:D.coverKey(b),poster:'https://example.invalid/fake.jpg'}]},digest);
 assert.deepEqual(S.toItem(a,index,m).images,{});assert.deepEqual(S.toItem(b,index,m).images,{});
 const ok=S.mapCovers({sourceSHA256:digest,covers:[{key:keys,poster:thumb,full:'https://evil.test/x.jpg'}]},digest);assert.equal(S.toItem(a,index,ok).images.webp.large_image_url,thumb);
});
test('saved blank is recovered by unique ID for display only, progress and stored poster unchanged',()=>{
 const m=S.mapCovers({covers:refs,sourceSHA256:digest},digest),record={id:'1',poster:'',watched:7,title:'Original saved title'};
 assert.deepEqual(P.savedCover([record],index,m,S),{title:'First',image_url:thumb,large_image_url:full});
 assert.deepEqual(record,{id:'1',poster:'',watched:7,title:'Original saved title'});
 assert.equal(P.savedCover([{id:'999',title:'First'}],index,m,S),null);
 const ambiguous=D.createIndex([a,{...a,title:'Other'}]);assert.equal(P.savedCover([record],ambiguous,m,S),null);
});
test('auth feedback never leaks raw server text or promises email delivery',()=>{
 assert.match(A.authFeedback({code:'email_address_not_authorized'},'resend'),/restricted/);
 assert.match(A.authFeedback({code:'over_email_send_rate_limit'},'signup'),/rate-limited/);
 assert.match(A.authFeedback({code:'email_not_confirmed'},'signin'),/Confirm your email/);
 assert.doesNotMatch(A.authFeedback({message:'private email or secret'},'resend'),/secret|private email/);
 assert.match(A.CONFIRMATION,/If this address is eligible/);
 assert.match(A.CONFIRMATION,/Already verified/);
 const s=fs.readFileSync('play-integration/account-147.js','utf8');
 assert.match(s,/client.auth.resend\(\{type:'signup',email:email.value/);assert.match(s,/Date.now\(\)\+60000/);
 assert.doesNotMatch(s,/email_confirmed_at\s*=|auth\.admin/);
});
test('generated beta keeps legacy artwork/controller files and bumps poster scripts; exact fallback hook parses',()=>{
 const B=require('../tools/build-frame-146.cjs'),H=require('../tools/build-frame-147.cjs');
 const src=fs.readFileSync('assets/frame-features.js','utf8'),result=B.patchHome(src);
 new vm.Script(result);assert.match(result,/data-frame1482-fallback/);
 const html=H.patchHTML('<html><head></head><body>146 · API beta<script src="./assets/frame-independent-search.js?v=146"></script></body></html>',true);
 assert.match(html,/frame-independent-search\.js\?v=149a/);assert.match(html,/frame-posters-1482.js/);
 const build=fs.readFileSync('tools/build-frame-independent-search.cjs','utf8');assert.match(build,/id="frame-independent-cover-toggle" checked/);
});
