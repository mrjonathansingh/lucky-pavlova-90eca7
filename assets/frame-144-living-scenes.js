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
