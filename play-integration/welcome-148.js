/* First-run welcome only. Reuses the exact Settings account form and SDK session. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FrameWelcome148=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const GUEST='frame148_welcome_guest';
function choice(storage){try{return storage.getItem(GUEST)==='yes';}catch{return false;}}
function remember(storage,guest){try{if(guest)storage.setItem(GUEST,'yes');else storage.removeItem(GUEST);}catch{/* Guest entry still works in this tab. */}}
function mount({doc=document,storage=window.localStorage,form=null,notice=null,googleFirst=false,onGuest=()=>{}}={}){
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const modal=el('dialog');modal.id='frame148-welcome';modal.setAttribute('aria-labelledby','frame148-welcome-title');modal.setAttribute('aria-describedby','frame148-welcome-description');
 const shell=el('div','','frame148-welcome-shell'),intro=el('div','','frame148-welcome-intro'),card=el('div','','frame148-welcome-card');
 const wordmark=el('div','FRAME.','frame148-welcome-brand'),title=el('h1','Your anime universe.');title.id='frame148-welcome-title';
 const desc=el('p','Track every episode, build your watchlist and take your progress across devices.');desc.id='frame148-welcome-description';
 intro.append(wordmark,title,desc);
 const formTitle=el('h2','Welcome to FRAME');
 const caption=el('p',form?(googleFirst?'Sign in with your Google account.':'Sign in or create a beta account.'):'Account sign-in is unavailable on this device right now.');
 const dock=el('div','','frame148-welcome-form'),guest=el('button','Continue as guest','frame148-welcome-guest');guest.type='button';
 const note=el('p','No account required. Your local list stays on this device. You can sign in later in Settings.','frame148-welcome-note');
 const legal=el('p','','frame154-welcome-legal');for(const [href,title] of [['privacy.html','Privacy policy'],['terms.html','Terms of service']]){const a=el('a',title);a.href='./'+href;legal.append(a);if(href==='privacy.html'){const separator=el('span',' · ');separator.setAttribute('aria-hidden','true');legal.append(separator);}}
 card.append(formTitle,caption,dock,guest,note,legal);shell.append(intro,card);modal.append(shell);doc.body.append(modal);
 const formAnchor=form&&doc.createComment('FRAME account form home'),noticeAnchor=notice&&doc.createComment('FRAME account notice home');
 if(formAnchor)form.before(formAnchor);if(noticeAnchor)notice.before(noticeAnchor);
 let open=false;
 function moveHome(){if(formAnchor)formAnchor.after(form);if(noticeAnchor)noticeAnchor.after(notice);}
 function close(){if(!open)return;open=false;moveHome();if(typeof modal.close==='function'&&modal.open)modal.close();else modal.removeAttribute('open');}
 function show(){
  if(open)return;
  open=true;if(form)dock.append(form);if(notice)dock.append(notice);
  if(typeof modal.showModal==='function'){try{modal.showModal();}catch{modal.setAttribute('open','');}}else modal.setAttribute('open','');
  // Do not focus an input automatically: avoid opening the iPhone keyboard.
  guest.focus({preventScroll:true});
 }
 function enterGuest(){if(!open)return;remember(storage,true);onGuest();if(form){const p=form.querySelector('input[type=password]');if(p)p.value='';}close();}
 function verified(){remember(storage,false);close();}
 function signedOut(){remember(storage,false);show();}
 guest.addEventListener('click',enterGuest);
 modal.addEventListener('cancel',e=>{e.preventDefault();enterGuest();});
 modal.addEventListener('close',()=>{if(open)enterGuest();});
 if(!choice(storage))show();
 return {show,verified,signedOut,enterGuest,isOpen:()=>open,modal};
}
return {mount,choice,remember,GUEST};
});
