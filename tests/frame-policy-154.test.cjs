'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../tools/frame-policy-154.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('privacy and terms describe the confirmed beta scope and keep unresolved legal identity and effective date visible',()=>{
 for(const [name,title] of [['privacy','Privacy policy'],['terms','Terms of service']]){
  const s=read('launch-pages/'+name+'.html');
  assert.match(s,new RegExp('<h1>'+title+'</h1>'));assert.match(s,/noindex,nofollow/);
  assert.match(s,/mrjonathansingh@gmail\.com/);assert.match(s,/13 and over/);assert.match(s,/worldwide/i);
  assert.match(s,/publisher name/i);assert.match(s,/effective date/i);assert.match(s,/review draft/i);
  assert.doesNotMatch(s,/<script|<iframe|<form|<input/i);
 }
 const privacy=read('launch-pages/privacy.html');for(const claim of [/four previous revisions/,/30 days/,/US East/,/does not persist those subscription details/,/does not erase your local library/,/provider logs/i,/Google Sign-In/,/not directed at children under 13/])assert.match(privacy,claim);
 assert.match(read('launch-pages/terms.html'),/does not stream, host or grant viewing rights/);
 assert.match(read('launch-pages/terms.html'),/does not constitute acceptance of final terms/);
});
test('all user-facing legal and assistance routes work as same-origin relative links, including before sign-in',()=>{
 const welcome=read('play-integration/welcome-148.js'),panel=read('play-integration/cloud-panel-147.js');
 for(const file of ['privacy.html','terms.html'])assert(welcome.includes(file));
 for(const file of ['privacy.html','terms.html','support.html','account-deletion.html'])assert(panel.includes('./'+file));
 assert.match(read('launch-pages/account-deletion.html'),/mailto:mrjonathansingh@gmail\.com\?subject=FRAME/);
 assert.match(read('launch-pages/support.html'),/mailto:mrjonathansingh@gmail\.com/);
});
test('candidate version bumps only generated assets and service worker; original art verification remains',()=>{
 const result=P.patch('<h1>153 · Background notification candidate</h1><script src="./assets/example.js?v=153a"></script>',"const CACHE='frame-pwa-v153a'");
 assert.match(result.html,/154 · Privacy & terms candidate/);assert.match(result.html,/example\.js\?v=154a/);assert.match(result.worker,/frame-pwa-v154a/);
 assert.match(read('tools/frame-policy-154.cjs'),/original\.verifyOutput\(out\)/);
});
