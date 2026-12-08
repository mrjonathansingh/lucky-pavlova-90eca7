/* FRAME 144: original procedural scene overlays and opt-in synthesized ambience. */
(()=>{
'use strict';
const body=document.body,app=document.querySelector('.app'),settings=document.querySelector('#frame135-settings');
if(!app||!settings)return;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const active=()=>body.dataset.frameUniverse==='leaf',section=()=>body.dataset.frameSection||'home';
let was=active(),overlay=null,entry=null,entryTimer=null,button=null,audio=null,enabled=false,chirpTimer=null,audioGeneration=0,profile='';
const svg=(name,content)=>'<svg class="frame144-'+name+'" viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true">'+content+'</svg>';
const scenes=svg('clouds','<defs><linearGradient id="f144-cloud" x2="0" y2="1"><stop stop-color="#f4edcf" stop-opacity=".65"/><stop offset="1" stop-color="#edf5df" stop-opacity="0"/></linearGradient></defs><path class="cloud" fill="url(#f144-cloud)" d="M160 47 Q210 12 267 35 Q295 17 342 37 Q377 23 408 48 Q452 46 486 64 L144 64Z"/><path class="cloud" fill="url(#f144-cloud)" d="M525 68 Q578 36 623 51 Q660 22 711 51 Q744 46 776 66 L814 79 499 79Z"/>')+
svg('water','<defs><linearGradient id="f144-water" x2="0" y2="1"><stop stop-color="#c0f5f2" stop-opacity=".08"/><stop offset=".4" stop-color="#b6f7ed"/><stop offset="1" stop-color="#dffbff" stop-opacity=".06"/></linearGradient><radialGradient id="f144-mist"><stop stop-color="#d3faf5" stop-opacity=".45"/><stop offset="1" stop-color="#d3faf5" stop-opacity="0"/></radialGradient></defs><g fill="none" stroke="url(#f144-water)" stroke-width="2" stroke-linecap="round"><path class="water" d="M485 95 Q480 161 486 234"/><path class="water" d="M493 98 Q489 178 495 247"/><path class="water" d="M502 99 Q506 170 500 240"/><path class="water" d="M511 96 Q513 170 510 246"/><path class="water" d="M520 101 Q516 182 522 245"/></g><ellipse class="mist" cx="505" cy="235" rx="100" ry="26" fill="url(#f144-mist)"/>')+
svg('energy','<defs><radialGradient id="f144-gold"><stop stop-color="#ffb327" stop-opacity=".36"/><stop offset="1" stop-color="#ff8e20" stop-opacity="0"/></radialGradient><radialGradient id="f144-violet"><stop stop-color="#ab5cff" stop-opacity=".37"/><stop offset="1" stop-color="#a44aff" stop-opacity="0"/></radialGradient></defs><ellipse class="halo" cx="170" cy="124" rx="250" ry="180" fill="url(#f144-gold)"/><ellipse class="halo" cx="855" cy="116" rx="240" ry="180" fill="url(#f144-violet)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="gold" stroke="#ffe19a" stroke-width="2.2" d="M-20 248 Q40 180 115 213 T230 137 Q270 100 315 99"/><path class="gold" stroke="#ffd05f" stroke-width="1.8" d="M32 10 Q96 75 75 128 T208 180 Q260 195 289 234"/><path class="gold" stroke="#fff1b7" stroke-width="2.1" d="M4 115 Q62 80 109 119 T240 86"/><path class="violet" stroke="#d7b2ff" stroke-width="2.3" d="M1010 48 L925 70 945 95 886 117 899 143 815 177 850 207 756 254"/><path class="violet" stroke="#c48aff" stroke-width="2" d="M946 8 L919 63 861 73 882 100 822 122 804 174 760 186"/><path class="violet" stroke="#f0d7ff" stroke-width="1.7" d="M1010 195 L935 212 967 239 888 252 854 293"/></g>')+
svg('moon','<defs><radialGradient id="f144-red"><stop stop-color="#ff374a" stop-opacity=".25"/><stop offset="1" stop-color="#ff374a" stop-opacity="0"/></radialGradient></defs><ellipse class="halo" cx="500" cy="100" rx="350" ry="180" fill="url(#f144-red)"/>')+
svg('lantern','<defs><radialGradient id="f144-lamp"><stop stop-color="#ffcb67" stop-opacity=".4"/><stop offset="1" stop-color="#ff9b30" stop-opacity="0"/></radialGradient></defs><ellipse class="glow" cx="260" cy="60" rx="200" ry="115" fill="url(#f144-lamp)"/><ellipse class="glow" cx="770" cy="90" rx="200" ry="130" fill="url(#f144-lamp)"/><g stroke="#fff0d3" fill="none" stroke-width="3" stroke-linecap="round"><path class="steam" d="M490 267 Q470 252 496 228 T490 189"/><path class="steam" d="M520 278 Q546 252 520 231 T525 197"/></g>');
function mount(){
 const air=app.querySelector('.frame143-air');if(!air)return;
 if(overlay?.parentNode!==air){overlay=document.createElement('div');overlay.className='frame144-scene';overlay.setAttribute('aria-hidden','true');overlay.innerHTML=scenes;air.prepend(overlay)}
}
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
  clearEntry();overlay?.remove();overlay=null;button?.remove();button=null;enabled=false;stopAudio();delete body.dataset.frame144Paused;was=false;return;
 }
 mount();audioButton();if(!was&&animate)entrance();was=true;updateAudio();
}
window.addEventListener('frame:world-changed',()=>sync(true));
new MutationObserver(()=>sync(true)).observe(body,{attributes:true,attributeFilter:['data-frame-universe','data-frame-section']});
document.addEventListener('visibilitychange',()=>{if(document.hidden){body.dataset.frame144Paused='on';clearEntry();clearChirp();profile='';if(audio)audio.ctx.suspend().catch(()=>{})}else{delete body.dataset.frame144Paused;if(enabled)startAudio()}});
const preference=()=>{if(motion.matches)clearEntry()};if(motion.addEventListener)motion.addEventListener('change',preference);else motion.addListener(preference);
window.addEventListener('pagehide',()=>{enabled=false;stopAudio()});
sync(false);
})();
