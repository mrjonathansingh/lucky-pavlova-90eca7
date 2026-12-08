/* FRAME 144: clean artwork and opt-in synthesized ambience. */
(()=>{
'use strict';
const body=document.body,app=document.querySelector('.app'),settings=document.querySelector('#frame135-settings');
if(!app||!settings)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const active=()=>body.dataset.frameUniverse==='leaf',section=()=>body.dataset.frameSection||'home';
let was=active(),entry=null,entryTimer=null,button=null,audio=null,enabled=false,chirpTimer=null,audioGeneration=0,profile='';
function clearEntry(){clearTimeout(entryTimer);entryTimer=null;entry?.remove();entry=null}
function entrance(){if(motion.matches||document.hidden)return;clearEntry();entry=document.createElement('div');entry.id='frame144-entry';entry.setAttribute('aria-hidden','true');entry.innerHTML='<div><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 66 31 43C40 22 76 21 81 44S64 77 47 65 42 43 55 43s17 15 6 19"/><path d="M24 59 12 76 33 76 46 68M79 34 87 18"/></svg><strong>Hidden Village</strong><small>Enter the Land of Fire</small></div>';body.append(entry);entryTimer=setTimeout(clearEntry,1400)}
// Original synthesized ambience, not a soundtrack or real field recording.
// No AudioContext or autoplay until the user explicitly enables the Settings switch.
const profiles={
 home:{freq:580,q:.55,level:.075,hum:0,chirp:true},
 discover:{freq:1300,q:.72,level:.12,hum:0},
 search:{freq:1300,q:.72,level:.12,hum:0},
 schedule:{freq:285,q:.95,level:.075,hum:52},
 library:{freq:320,q:.5,level:.055,hum:0},
 settings:{freq:850,q:.6,level:.055,hum:0,chirp:false}
};
function paintButton(message){if(!button)return;button.setAttribute('aria-pressed',String(enabled));button.querySelector('.frame135-row-end').textContent=enabled?'On':'Off';button.querySelector('small').textContent=message||(enabled?'Playing · tap to mute':'Off · optional environmental sound')}
function clearChirp(){clearInterval(chirpTimer);chirpTimer=null}
function stopAudio(){audioGeneration++;clearChirp();profile='';if(audio){const a=audio;audio=null;try{a.source.stop();a.hum.stop();a.lfo.stop()}catch{}a.ctx.close().catch(()=>{})}delete body.dataset.frame144Audio}
function bird(){if(!audio||audio.ctx.state!=='running'||section()!=='home'||document.hidden)return;const {ctx,master}=audio,t=ctx.currentTime+.01,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(1680,t);o.frequency.exponentialRampToValueAtTime(2590,t+.09);o.frequency.exponentialRampToValueAtTime(1850,t+.21);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.024,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g).connect(master);o.start(t);o.stop(t+.25);o.onended=()=>{o.disconnect();g.disconnect()}}
function updateAudio(){if(!audio||!enabled||!active()||document.hidden)return;const key=section();if(profile===key)return;profile=key;const p=profiles[key]||profiles.home,{ctx,filter,volume,hum,humGain}=audio,t=ctx.currentTime;filter.frequency.setTargetAtTime(p.freq,t,.4);filter.Q.setTargetAtTime(p.q,t,.4);volume.gain.setTargetAtTime(p.level,t,.4);hum.frequency.setTargetAtTime(p.hum||52,t,.4);humGain.gain.setTargetAtTime(p.hum ? .018 : 0,t,.4);clearChirp();if(p.chirp){bird();chirpTimer=setInterval(bird,9000)}}
async function startAudio(){
 if(!enabled||!active()||document.hidden)return;
 if(audio){try{await audio.ctx.resume();updateAudio();body.dataset.frame144Audio='on'}catch{}return}
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio){enabled=false;paintButton('Sound unavailable on this browser');return}
 const generation=++audioGeneration;let ctx;
 try{
 ctx=new Audio();const master=ctx.createGain(),volume=ctx.createGain(),filter=ctx.createBiquadFilter(),hum=ctx.createOscillator(),humGain=ctx.createGain(),lfo=ctx.createOscillator(),mod=ctx.createGain();
 master.gain.value=.32;master.connect(ctx.destination);filter.type='lowpass';filter.frequency.value=580;volume.gain.value=0;volume.connect(master);filter.connect(volume);
 const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buf.getChannelData(0);let last=0;
 for(let i=0;i<data.length;i++){last=.72*last+.28*(Math.random()*2-1);data[i]=last}
 const source=ctx.createBufferSource();source.buffer=buf;source.loop=true;source.connect(filter);
 hum.type='sine';hum.frequency.value=52;humGain.gain.value=0;hum.connect(humGain).connect(master);
 lfo.type='sine';lfo.frequency.value=.17;mod.gain.value=85;lfo.connect(mod).connect(filter.frequency);source.start();hum.start();lfo.start();
 audio={ctx,source,filter,volume,master,hum,humGain,lfo};await ctx.resume();if(generation!==audioGeneration||!enabled||!active()){if(ctx.state!=='closed')await ctx.close();return}
 if(ctx.state!=='running')throw Error('Audio unavailable');updateAudio();body.dataset.frame144Audio='on';paintButton();
 }catch{if(generation!==audioGeneration)return;stopAudio();enabled=false;paintButton('Sound unavailable on this browser')}
}
function audioButton(){
 if(button)return;
 const row=settings.querySelector('[data-setting="worlds"]');if(!row)return;
 button=document.createElement('button');button.type='button';button.id='frame144-audio-toggle';button.className='frame135-row';button.setAttribute('aria-pressed','false');
 button.innerHTML='<span class="frame135-row-icon"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 9v6h4l5 4V5L8 9H4ZM16 9q4 3 0 6m2-9q7 6 0 12"/></svg></span><span class="frame135-row-copy"><strong>Village ambience</strong><small>Off · optional environmental sound</small></span><span class="frame135-row-end" aria-hidden="true">Off</span>';
 row.after(button);button.addEventListener('click',()=>{if(!active())return;enabled=!enabled;if(enabled){paintButton('Starting sound…');startAudio()}else{stopAudio();paintButton()}});
}
function sync(animate=false){
 if(!active()){
  clearEntry();button?.remove();button=null;enabled=false;stopAudio();delete body.dataset.frame144Paused;was=false;return;
 }
 audioButton();if(!was&&animate)entrance();was=true;updateAudio();
}
window.addEventListener('frame:world-changed',()=>sync(true));
new MutationObserver(()=>sync(true)).observe(body,{attributes:true,attributeFilter:['data-frame-universe','data-frame-section']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){body.dataset.frame144Paused='on';clearEntry();clearChirp();profile='';if(audio)audio.ctx.suspend().catch(()=>{})}else{delete body.dataset.frame144Paused;if(enabled)startAudio()}});
const preference=()=>{if(motion.matches)clearEntry()};if(motion.addEventListener)motion.addEventListener('change',preference);else motion.addListener(preference);
window.addEventListener('pagehide',()=>{enabled=false;stopAudio()});
sync(false);
})();


/* FRAME 147 — Valley composition. The landscape is stationary. Independent RGBA
 * cloud and foliage sprites, a newly rendered fluid layer, mist and birds move.
 * No WebGL, no displacement filter, no translating a copy of the photograph. */
(()=>{
'use strict';
const body=document.body,app=document.querySelector('.app');if(!app)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const W=836,H=470,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const surface=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const path=(ctx,points)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()};
const sky=[ [290,12],[580,12],[579,81],[558,107],[548,151],[532,174],[529,186],[495,179],[465,174],[431,183],[392,190],[350,179],[322,160],[306,131] ];
// Silhouette of the free sky between the stationary statues; no cloud may cross a face.
const skyOcclusion=[[292,0],[588,0],[571,76],[569,100],[542,103],[538,154],[520,173],[507,175],[470,181],[435,170],[402,190],[366,184],[333,170],[300,151],[288,95]];
const cloudAreas=[
 [[437,65],[471,68],[497,73],[518,86],[539,110],[539,139],[521,156],[497,168],[465,173],[433,164],[407,151],[420,125]],
 [[323,118],[358,119],[393,123],[430,130],[433,158],[418,176],[386,181],[348,173],[322,158]]
];
// Each branch has its own hinge at the edge, not a moving rectangular background patch.
const branchAreas=[
 {poly:[[695,271],[722,249],[765,233],[835,217],[835,293],[790,304],[745,299],[710,300]],pivot:[836,271],phase:0},
 {poly:[[692,366],[740,341],[784,324],[835,318],[835,385],[790,389],[751,383],[711,385]],pivot:[836,376],phase:2.1}
];
const falls=[
 [[356,239],[377,240],[382,268],[380,313],[387,360],[384,406],[370,425],[357,414],[350,375],[352,330],[353,282]],
 [[390,243],[407,242],[405,280],[403,322],[409,374],[405,417],[392,421],[385,399]],
 [[449,241],[487,239],[490,267],[482,303],[479,344],[483,397],[467,426],[440,419],[434,398],[440,349],[444,302]],
 [[310,302],[327,303],[329,356],[328,399],[321,418],[309,404],[308,358]],
 [[522,322],[535,316],[532,365],[531,389],[520,402],[518,373]]
];
function polygonMask(points,w=W,h=H){const c=surface(w,h),g=c.getContext('2d');g.fillStyle='#fff';g.scale(w/W,h/H);path(g,points);g.fill();return g.getImageData(0,0,w,h).data}
function makeArtworkLayers(img){
 // Preserve the source's full 1672×941 resolution. Only the fluid simulation uses the smaller logical grid.
 const W=img.naturalWidth,H=img.naturalHeight,sx=W/836,sy=H/470;
 const base=surface(W,H),g=base.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);
 const original=g.getImageData(0,0,W,H),clean=g.createImageData(W,H);clean.data.set(original.data);const pixels=original.data;
 const cloudSprites=[],branches=[];
 // Estimate the underlying sky independently for every row from saturated
 // blue sky samples. Extract the painted cloud as an actual transparent sprite.
 const skyRows=[];for(let y=0;y<H;y++){let best=-Infinity,chosen=[24,115,180];for(let x=Math.floor(305*sx);x<Math.ceil(575*sx);x++){const i=(y*W+x)*4,r=pixels[i],gg=pixels[i+1],b=pixels[i+2];const score=b-r+(.25*(b-gg));if(b>100&&score>best){best=score;chosen=[r,gg,b]}}skyRows.push(chosen)}
 for(const points of cloudAreas){
  const m=polygonMask(points,W,H),sprite=surface(W,H),sg=sprite.getContext('2d'),out=sg.createImageData(W,H);
  for(let y=Math.floor(40*sy);y<Math.ceil(190*sy);y++)for(let x=Math.floor(300*sx);x<Math.ceil(570*sx);x++){
   const i=(y*W+x)*4;if(!m[i+3])continue;const r=pixels[i],gg=pixels[i+1],b=pixels[i+2],s=skyRows[y];
   const a=clamp(Math.max((r-s[0])/Math.max(90,245-s[0]),(gg-s[1])/Math.max(80,245-s[1])))*m[i+3]/255;
   if(a<.055||b<125||r<70)continue;
   const k=smooth(.055,.23,a);
   for(let j=0;j<3;j++){out.data[i+j]=clamp((pixels[i+j]-(1-a)*s[j])/Math.max(a,.05),0,255);clean.data[i+j]=Math.round(pixels[i+j]*(1-k)+s[j]*k)}
   out.data[i+3]=Math.round(a*255);
  }
  sg.putImageData(out,0,0);cloudSprites.push(sprite);
 }
 // Remove red foreground leaves from the background using local nearest
 // non-leaf pixels. Then move the extracted leaves/twigs as independent sprites.
 const holes=new Uint8Array(W*H);
 for(const branch of branchAreas){
  const m=polygonMask(branch.poly,W,H),sprite=surface(W,H),sg=sprite.getContext('2d'),out=sg.createImageData(W,H);
  for(let y=Math.floor(210*sy);y<Math.ceil(400*sy);y++)for(let x=Math.floor(690*sx);x<W;x++){
   const k=y*W+x,i=k*4;if(!m[i+3])continue;
   const r=pixels[i],gg=pixels[i+1],b=pixels[i+2],chroma=r-Math.max(gg,b);
   const a=smooth(9,35,chroma)*smooth(45,95,r)*m[i+3]/255;if(a<.08)continue;
   out.data[i]=r;out.data[i+1]=gg;out.data[i+2]=b;out.data[i+3]=Math.round(a*255);holes[k]=1;
  }
  sg.putImageData(out,0,0);branches.push({...branch,sprite});
 }
 // Nearest valid color propagation into the cutout; stationary rock remains fixed.
 const queue=new Int32Array(W*H),seen=new Uint8Array(W*H);let first=0,last=0;
 for(let y=Math.floor(210*sy);y<Math.ceil(400*sy);y++)for(let x=Math.floor(690*sx);x<W;x++){const k=y*W+x;if(holes[k])continue;if((x>0&&holes[k-1])||(x<W-1&&holes[k+1])||(y>0&&holes[k-W])||(y<H-1&&holes[k+W])){seen[k]=1;queue[last++]=k}}
 while(first<last){const k=queue[first++],x=k%W;for(const p of [x>0?k-1:-1,x<W-1?k+1:-1,k-W,k+W]){if(p<0||p>=holes.length||!holes[p]||seen[p])continue;seen[p]=1;const i=p*4,j=k*4;for(let n=0;n<3;n++)clean.data[i+n]=clean.data[j+n];queue[last++]=p}}
 g.putImageData(clean,0,0);
 return {base,cloudSprites,branches};
}
function makeLayers(img){
 const artwork=makeArtworkLayers(img);
 // Restrict the fluid simulation to the true waterfall silhouettes.
 const waterMask=surface(),wg=waterMask.getContext('2d');wg.fillStyle='#fff';for(const f of falls){path(wg,f);wg.fill()}
 const water=surface(),waterCtx=water.getContext('2d',{alpha:true}),mask=wg.getImageData(0,0,W,H).data;
 const waterPixels=[];for(let y=237;y<427;y++)for(let x=300;x<538;x++){const k=y*W+x;if(mask[k*4+3])waterPixels.push(k)}
 return {...artwork,water,waterCtx,waterPixels,waterMask,mask,waterFrame:waterCtx.createImageData(W,H)};
}
// Deterministic spatially coherent noise: the foam field flows continuously
// downstream in world space. No source image samples enter the water simulation.
function hash(x,y){let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function noise(x,y){const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
function renderWater(l,t){
 const data=l.waterFrame.data;
 for(const k of l.waterPixels){
  const x=k%W,y=Math.floor(k/W),i=k*4,fall=clamp((y-240)/185);
  // Wide curling sheets, smaller aerated foam pockets, distinct speeds.
  const n=noise(x*.21+(y-240)*.018,y*.063-t*5.7);
  const a=noise(x*.48+13,y*.15-t*9.6);
  const b=noise(x*.095,y*.038-t*3.1);
  const foam=smooth(.40,.77,n*.52+a*.32+b*.16);
  const bright=clamp(.32+foam*.64+(.12*(1-fall)));
  data[i]=Math.round(36+bright*181);data[i+1]=Math.round(99+bright*140);data[i+2]=Math.round(137+bright*111);
  data[i+3]=Math.round(l.mask[i+3]*(.43+.34*foam)*smooth(237,250,y)*(1-.25*smooth(400,427,y)));
 }
 l.waterCtx.putImageData(l.waterFrame,0,0);
}
// Animated foam and spray are independent particles, kept at the base.
function mist(ctx,t){
 for(let i=0;i<23;i++){
  const q=((t*.22+hash(i,4))%1),x=350+hash(i,8)*132+Math.sin(i+t*.5)*5,y=423-q*(9+hash(i,12)*18),r=5+q*13+hash(i,13)*8;
  const a=Math.sin(Math.PI*q)*.13;const p=ctx.createRadialGradient(x,y,0,x,y,r);p.addColorStop(0,'rgba(207,231,246,'+a+')');p.addColorStop(1,'rgba(207,231,246,0)');ctx.fillStyle=p;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
}
function drawBird(ctx,x,y,scale,t,idx){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle='rgba(18,34,42,.88)';
 const flap=Math.sin(t*(7.8+idx*.34)+idx*1.7)*4.7;
 ctx.beginPath();ctx.moveTo(-1,1);ctx.quadraticCurveTo(-5,-2,-12,flap-1);ctx.quadraticCurveTo(-8,flap-2,-3,-1);ctx.lineTo(0,-1.5);ctx.quadraticCurveTo(5,-3,12,flap-1);ctx.quadraticCurveTo(7,flap+1,3,1);ctx.lineTo(1,2.5);ctx.lineTo(-1,2.5);ctx.closePath();ctx.fill();ctx.restore()
}
let canvas=null,ctx=null,layers=null,raf=0,token=0,started=0,last=0,active=false;
function enabled(){return !reduce.matches&&!document.hidden&&body.dataset.frameUniverse==='leaf'&&body.dataset.frame139Theme==='leaf'&&body.dataset.frame136World==='leaf'&&['discover','search'].includes(body.dataset.frameSection)}
function stop(){token++;cancelAnimationFrame(raf);raf=0;delete body.dataset.frame147Live;canvas?.remove();canvas=null;ctx=null;layers=null;active=false}
function pos(s){return s==='left'||s==='top'?0:s==='right'||s==='bottom'?1:s==='center'?.5:s&&s.endsWith('%')?parseFloat(s)/100:.5}
function draw(now){
 if(!active||!layers||!ctx)return;raf=requestAnimationFrame(draw);
 if(!enabled()||document.querySelector('dialog[open]')||now-last<39)return;
 last=now;const t=(now-started)/1000;
 try{
  const p=getComputedStyle(app,'::before'),w=parseFloat(p.width)||app.clientWidth,h=parseFloat(p.height)||240;
  const dpi=Math.min(window.devicePixelRatio||1,3,2560/w,1440/h),cw=Math.round(w*dpi),ch=Math.round(h*dpi);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;canvas.style.width=w+'px';canvas.style.height=h+'px'}
  const size=p.backgroundSize.split(',').pop().trim(),xy=p.backgroundPosition.split(',').pop().trim().split(/\s+/),fit=size==='cover'?Math.max(cw/W,ch/H):cw/W;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);ctx.setTransform(fit,0,0,fit,(cw-W*fit)*pos(xy[0]),(ch-H*fit)*pos(xy[1]));
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(layers.base,0,0,W,H);
  // Clouds are their own transparent paintings. One-way travel, occluded by the cliffs.
  ctx.save();path(ctx,skyOcclusion);ctx.clip();
  layers.cloudSprites.forEach((s,i)=>{const q=((t/(37+i*9)+.23+i*.19)%1);ctx.globalAlpha=smooth(0,.13,q)*(1-smooth(.83,1,q));ctx.drawImage(s,-24+q*(82+i*12),0,W,H)});ctx.globalAlpha=1;
  // Small flock crosses the open sky, with individual wing strokes and flight paths.
  for(let i=0;i<4;i++){const q=((t+9-i*1.3)/(19+i*.35))%1;if(q<0)continue;ctx.globalAlpha=smooth(0,.08,q)*(1-smooth(.91,1,q));drawBird(ctx,310+q*238,103-q*23+i*10+Math.sin(q*6.28+i)*4,.63-i*.055,t,i)}
  ctx.restore();ctx.globalAlpha=1;
  renderWater(layers,t);ctx.drawImage(layers.water,0,0);mist(ctx,t);
  for(const b of layers.branches){ctx.save();ctx.translate(...b.pivot);ctx.rotate(.035*Math.sin(t*1.65+b.phase)+.018*Math.sin(t*3.2+b.phase));ctx.translate(-b.pivot[0],-b.pivot[1]);ctx.drawImage(b.sprite,0,0,W,H);ctx.restore()}
  const phase=body.dataset.frame143Light;
  if(phase==='night'||phase==='dusk'||phase==='dawn'){ctx.fillStyle=phase==='night'?'rgba(19,34,78,.43)':'rgba(122,59,26,.17)';ctx.fillRect(0,0,W,H)}
  if(!body.dataset.frame147Live)body.dataset.frame147Live='on';
 }catch{stop()}
}
function start(){
 stop();if(!enabled())return;active=true;const generation=token;
 canvas=document.createElement('canvas');canvas.className='frame147-valley';canvas.setAttribute('aria-hidden','true');app.prepend(canvas);ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx){stop();return}
 const img=new Image();img.onload=()=>{if(token!==generation||!enabled())return;try{layers=makeLayers(img);started=performance.now();last=0;raf=requestAnimationFrame(draw)}catch{stop()}};img.onerror=()=>{if(token===generation)stop()};img.src='./assets/frame1414-valley.webp';
}
function syncValley(){if(enabled()){if(!active)start()}else if(active)stop()}
new MutationObserver(syncValley).observe(body,{attributes:true,attributeFilter:['data-frame-universe','data-frame-section','data-frame139-theme','data-frame136-world']});
document.addEventListener('visibilitychange',syncValley);window.addEventListener('frame:world-changed',syncValley);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',syncValley);
if(reduce.addEventListener)reduce.addEventListener('change',syncValley);else reduce.addListener(syncValley);syncValley();
})();
