'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const W=require('../play-integration/welcome-148.js'),B=require('../tools/build-frame-147.cjs');
const storage=(data={})=>{const m=new Map(Object.entries(data));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}};
function fakeDocument(){
 class N {
  constructor(tag){this.tag=tag;this.children=[];this.parent=null;this.handlers={};this.attrs={};this.value='';}
  remove(){if(this.parent){const a=this.parent.children;a.splice(a.indexOf(this),1);this.parent=null;}}
  append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n);}}
  before(n){n.remove();const a=this.parent.children;n.parent=this.parent;a.splice(a.indexOf(this),0,n);}
  after(n){n.remove();const a=this.parent.children;n.parent=this.parent;a.splice(a.indexOf(this)+1,0,n);}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  addEventListener(k,f){this.handlers[k]=f;}
  showModal(){this.open=true;}close(){this.open=false;this.handlers.close?.();}
  focus(){}
  querySelector(s){return this.children.find(x=>x.tag==='input'&&x.type==='password');}
 }
 return {body:new N('body'),createElement:x=>new N(x),createComment:x=>new N('#comment')};
}
function fixture(s=storage()){
 const doc=fakeDocument(),controls=doc.createElement('div'),form=doc.createElement('form'),notice=doc.createElement('p'),secret=doc.createElement('input');
 secret.type='password';form.append(secret);controls.append(form,notice);doc.body.append(controls);let guests=0;
 const w=W.mount({doc,storage:s,form,notice,onGuest:()=>guests++});
 return {doc,controls,form,notice,secret,w,s,guests:()=>guests};
}
test('first launch shows welcome, moves existing sign-in form and notice, guest keeps all other storage',()=>{
 const f=fixture(storage({watchlist:'original'}));assert.equal(f.w.isOpen(),true);assert.notEqual(f.form.parent,f.controls);assert.equal(f.form.parent,f.notice.parent);
 f.secret.value='not-stored';f.w.enterGuest();assert.equal(f.w.isOpen(),false);assert.equal(f.form.parent,f.controls);assert.equal(f.notice.parent,f.controls);assert.equal(f.secret.value,'');assert.equal(f.s.getItem('watchlist'),'original');assert.equal(f.guests(),1);assert.equal(f.s.getItem(W.GUEST),'yes');
});
test('guest preference survives returning to app; verified account and sign-out transitions',()=>{
 const s=storage({[W.GUEST]:'yes'}),f=fixture(s);assert.equal(f.w.isOpen(),false);assert.equal(f.form.parent,f.controls);f.w.verified();assert.equal(s.getItem(W.GUEST),null);f.w.signedOut();assert.equal(f.w.isOpen(),true);assert.notEqual(f.form.parent,f.controls);
 f.w.verified();assert.equal(f.w.isOpen(),false);assert.equal(f.form.parent,f.controls);
});
test('unavailable connection still allows guest entry and no sign-in form',()=>{
 const doc=fakeDocument(),s=storage(),w=W.mount({doc,storage:s});assert.equal(w.isOpen(),true);w.enterGuest();assert.equal(w.isOpen(),false);assert.equal(W.choice(s),true);
});
test('storage restrictions do not prevent local guest entry',()=>{
 const s={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};
 const f=fixture(s);assert.equal(f.w.isOpen(),true);f.w.enterGuest();assert.equal(f.w.isOpen(),false);
});
test('generated preview loads welcome only in isolated adapter, settings retains original credential handling',()=>{
 const html=B.patchHTML('<html><head></head><body>146 · API beta</body></html>',true);
 assert.match(html,/148\.1 · Welcome & sign-in beta/);assert.ok(html.indexOf('frame-welcome-148.js')<html.indexOf('frame-account-147.js'));
 const a=fs.readFileSync('play-integration/account-147.js','utf8');assert.match(a,/onGuest:\(\)=>\{storage.removeItem\(ENABLED\)/);assert.match(a,/if\(owner\)welcome\?\.verified\(\)/);assert.match(a,/welcome\?\.signedOut\(\)/);
 assert.match(a,/await client.auth.signInWithPassword\(payload\)/);assert.match(a,/storage.setItem\(ENABLED,'true'\)/);
 const css=fs.readFileSync('play-integration/welcome-148.css','utf8');assert.match(css,/#frame148-welcome/);assert.match(css,/font-size:16px/);assert.match(css,/safe-area-inset/);
});
