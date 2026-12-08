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

/* FRAME 146: continuous, source-aligned nature rendering. Static artwork is always the fallback. */
(()=>{
'use strict';
const body=document.body,app=document.querySelector('.app');
if(!app)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const regions={
 valley:[
  {id:'water-main',kind:'flow',polys:[[[715,488],[746,487],[753,548],[751,620],[762,700],[762,797],[743,827],[719,816],[707,746],[713,669],[711,597]],[[778,497],[800,495],[796,575],[793,672],[805,748],[801,814],[778,823],[770,779],[774,697]],[[897,491],[972,485],[974,542],[959,611],[955,693],[958,793],[935,837],[883,824],[873,783],[879,707],[886,633]],[[625,616],[646,619],[645,680],[651,775],[641,813],[625,800],[620,750]],[[1053,648],[1064,641],[1059,715],[1057,765],[1045,782],[1041,748]]]},
  {id:'clouds',kind:'drift',polys:[[[653,297],[713,274],[764,283],[797,265],[841,268],[863,240],[895,221],[904,172],[957,155],[1011,163],[1057,195],[1068,246],[1048,288],[1006,326],[936,341],[863,337],[780,352],[708,343],[654,327]]]},
  {id:'trees',kind:'sway',polys:[[[94,2],[239,2],[266,24],[217,48],[163,44],[123,65],[100,36]],[[1420,548],[1500,518],[1600,492],[1655,470],[1655,551],[1605,574],[1510,571],[1440,588]],[[1433,712],[1520,684],[1626,663],[1655,690],[1642,742],[1554,737],[1462,746]]]},
  {id:'river',kind:'ripple',polys:[[[440,888],[595,872],[768,877],[1000,873],[1220,880],[1275,925],[443,925]]]}
 ],
 home:[
  {id:'clouds',kind:'drift',polys:[[[1033,91],[1051,53],[1106,30],[1164,31],[1192,65],[1191,105],[1217,125],[1185,142],[1131,136],[1083,130],[1043,122]],[[1368,182],[1402,157],[1430,150],[1466,167],[1478,192],[1527,188],[1536,209],[1494,219],[1444,213],[1397,209]]]},
  {id:'trees',kind:'sway',polys:[[[1298,4],[1395,4],[1457,12],[1508,4],[1609,4],[1668,12],[1651,51],[1601,67],[1553,87],[1519,123],[1479,139],[1442,99],[1398,70],[1341,53],[1300,40]],[[1363,526],[1400,494],[1447,487],[1483,517],[1520,522],[1536,551],[1504,568],[1442,568],[1394,554]]]}
 ]
};

const art={home:{url:'./assets/frame1421-konoha.webp',w:2172,h:724},valley:{url:'./assets/frame1414-valley.webp',w:1672,h:941}};
const vertex='attribute vec2 a;varying vec2 v;void main(){v=vec2((a.x+1.0)*.5,(1.0-a.y)*.5);gl_Position=vec4(a,0.,1.);}';
const fragment=
'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;uniform sampler2D pic,mask;uniform vec4 crop;uniform vec2 size;uniform float t,scene,light;'+
'float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract(p.x*p.y);}'+
'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}'+
'float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}'+
'float bird(vec2 p,float flap){float d=seg(p,vec2(-.14,.02),vec2(.14,.02));vec2 l=vec2(-.47,-.13),r=vec2(.47,-.13);d=min(d,seg(p,vec2(0),l));d=min(d,seg(p,l,vec2(-.93,flap)));d=min(d,seg(p,vec2(0),r));d=min(d,seg(p,r,vec2(.93,flap)));return 1.-smoothstep(.055,.135,d);}'+
'void main(){vec2 uv=v*crop.xy+crop.zw;if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1)))){gl_FragColor=vec4(0);return;}vec3 m=texture2D(mask,uv).rgb;vec3 base=texture2D(pic,uv).rgb,col=base;'+
// Continuous downstream optical flow: local displacement, not a translating duplicate image.
'float w=m.r;float river=step(.91,uv.y);float f=n(vec2(uv.x*180.,uv.y*25.-t*4.1));float g=n(vec2(uv.x*290.+7.,uv.y*51.-t*6.3));vec2 wd=vec2((f-.5)*.009,(g-.5)*.026);wd=mix(wd,vec2((f-.5)*.021,(g-.5)*.004),river);vec2 wu=clamp(uv+wd*w,0.,1.);float wm=texture2D(mask,wu).r;vec3 flowing=texture2D(pic,wu).rgb;float detail=(f-.5)*.19+(g-.5)*.13;col=mix(col,flowing+detail,w*wm*.93);'+
// Branch tips bend with multiple wind frequencies. Feathered mask anchors the root.
'float wind=sin(t*1.32+uv.y*11.)+.42*sin(t*2.47+uv.x*17.);vec2 tu=clamp(uv+vec2(.012*wind,.004*wind)*m.g,0.,1.);float tm=texture2D(mask,tu).g;col=mix(col,texture2D(pic,tu).rgb,m.g*tm);'+
// Clouds travel continuously in one direction and crossfade at the wrap.
'float p=fract(t/42.+.18);float cf=smoothstep(0.,.16,p)*(1.-smoothstep(.78,1.,p));vec2 cu=clamp(uv-vec2(p*.029,0.),0.,1.);col=mix(col,texture2D(pic,cu).rgb,m.b*cf*.88);'+
// Local light changes, preserving the original approved scene and the night palette.
'vec3 dusk=col*vec3(.95,.72,.62)+vec3(.065,.018,.015);vec3 night=col*vec3(.41,.48,.62)+vec3(.015,.028,.06);col=mix(col,dusk,step(.5,light)*(1.-step(1.5,light)));col=mix(col,night,step(1.5,light));'+
// Distant birds fly on individual paths, with hinged wing beats.
'float flock=0.;for(int i=0;i<4;i++){float k=float(i);float q=fract((t+8.-k*1.25)/(23.+k*.37));float x=mix(.35,.68,q);float y=mix(.235,.145,q)+k*.019+sin(q*6.283+k)*.008;float sz=11.5-k*.8;if(scene<.5){x=mix(.43,.78,q);y=.12+k*.025+sin(q*6.283+k)*.009;sz=11.-k*.8;}vec2 bp=(uv-vec2(x,y))*size/sz;float flap=sin(t*(10.4+k*.6)+k*2.)*.56;float fade=smoothstep(0.,.10,q)*(1.-smoothstep(.85,1.,q));flock=max(flock,bird(bp,flap)*fade);}col=mix(col,vec3(.055,.075,.085),flock*.88);gl_FragColor=vec4(clamp(col,0.,1.),1.);}';
let canvas=null,gl=null,program=null,loc=null,tex=null,mt=null,geometry=null,raf=0,token=0,key='',loaded=false,last=0,started=0,view=null;
function world(){
 if(reduce.matches||document.hidden||body.dataset.frameUniverse!=='leaf'||body.dataset.frame139Theme!=='leaf'||body.dataset.frame136World!=='leaf')return '';
 const s=body.dataset.frameSection;
 return s==='home'?'home':s==='discover'||s==='search'?'valley':'';
}
function stop(){
 token++;cancelAnimationFrame(raf);raf=0;delete body.dataset.frame146Live;
 if(gl){if(tex)gl.deleteTexture(tex);if(mt)gl.deleteTexture(mt);if(geometry)gl.deleteBuffer(geometry);if(program)gl.deleteProgram(program);}
 canvas?.remove();canvas=null;gl=null;program=null;loc=null;tex=null;mt=null;geometry=null;loaded=false;key='';view=null;
}
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Nature shader unavailable')}return s;}
function texture(image,unit){const p=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,p);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return p;}
function makeMask(k){
 const a=art[k],c=document.createElement('canvas');c.width=768;c.height=Math.round(768*a.h/a.w);
 const ctx=c.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);
 ctx.filter='blur(2px)';
 for(const r of regions[k]){
  ctx.fillStyle=r.kind==='flow'||r.kind==='ripple'?'#f00':r.kind==='sway'?'#0f0':'#00f';
  for(const poly of r.polys){ctx.beginPath();poly.forEach(([x,y],i)=>{const u=x/a.w*c.width,v=y/a.h*c.height;i?ctx.lineTo(u,v):ctx.moveTo(u,v)});ctx.closePath();ctx.fill();}
 }
 return c;
}
function pos(s){return s==='left'||s==='top'?0:s==='right'||s==='bottom'?1:s==='center'?.5:s&&s.endsWith('%')?parseFloat(s)/100:.5;}
function measure(){
 if(!canvas||!key)return;
 const a=art[key],p=getComputedStyle(app,'::before'),w=parseFloat(p.width)||app.clientWidth,h=parseFloat(p.height)||240;
 const sig=[w,h,p.backgroundSize,p.backgroundPosition].join('|');if(view===sig)return;
 view=sig;canvas.style.width=w+'px';canvas.style.height=h+'px';
 const scale=Math.min(1.5,window.devicePixelRatio||1,1280/w,720/h);
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));gl.viewport(0,0,canvas.width,canvas.height);
 // Match the responsive background image's exact source crop, including 100%-width desktop framing.
 const sz=p.backgroundSize.split(',').pop().trim(),xy=p.backgroundPosition.split(',').pop().trim().split(/\s+/);
 const fit=sz==='cover'?Math.max(w/a.w,h/a.h):sz==='contain'?Math.min(w/a.w,h/a.h):w/a.w;
 const iw=a.w*fit,ih=a.h*fit;
 gl.uniform4f(loc.crop,w/iw,h/ih,(iw-w)*pos(xy[0])/iw,(ih-h)*pos(xy[1])/ih);
}
function draw(now){
 if(!loaded||!gl||!canvas)return;
 raf=requestAnimationFrame(draw);
 if(document.hidden||reduce.matches||document.querySelector('dialog[open]'))return;
 if(now-last<31)return;last=now;
 try{measure();const phase=body.dataset.frame143Light;
 gl.uniform1f(loc.t,(now-started)/1000%7200);
 gl.uniform1f(loc.light,phase==='night'?2:phase==='dawn'||phase==='dusk'?1:0);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 if(!body.dataset.frame146Live)body.dataset.frame146Live='on';
 }catch{stop();}
}
function start(k){
 stop();if(!k)return;key=k;const generation=token;
 try{
  canvas=document.createElement('canvas');canvas.className='frame146-nature';canvas.setAttribute('aria-hidden','true');app.prepend(canvas);
  gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL unavailable');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop()},{once:true});
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Nature program unavailable');gl.useProgram(program);
  geometry=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,geometry);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  loc={};for(const n of ['pic','mask','crop','size','t','scene','light'])loc[n]=gl.getUniformLocation(program,n);
  gl.uniform1i(loc.pic,0);gl.uniform1i(loc.mask,1);gl.uniform2f(loc.size,art[k].w,art[k].h);gl.uniform1f(loc.scene,k==='home'?0:1);
  mt=texture(makeMask(k),1);
  const img=new Image();img.onload=()=>{if(token!==generation||!gl||world()!==k)return;try{tex=texture(img,0);measure();started=performance.now();last=0;loaded=true;raf=requestAnimationFrame(draw)}catch{stop()}};
  img.onerror=()=>{if(token===generation)stop()};img.src=art[k].url;
 }catch{stop();}
}
function syncNature(){const k=world();if(k!==key)start(k);}
 new MutationObserver(syncNature).observe(body,{attributes:true,attributeFilter:['data-frame-universe','data-frame-section','data-frame139-theme','data-frame136-world']});
 document.addEventListener('visibilitychange',syncNature);window.addEventListener('frame:world-changed',syncNature);
 if(reduce.addEventListener)reduce.addEventListener('change',syncNature);else reduce.addListener(syncNature);
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',syncNature);syncNature();
})();
