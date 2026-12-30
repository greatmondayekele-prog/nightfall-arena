import * as THREE from './three.module.min.js';
'use strict';
/* NIGHTFALL — original night-ops arena FPS. Three.js (vendored, offline).
   Genre mechanics/HUD flow inspired by mobile arena shooters; all art, names, text original. */
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);

/* ---------------- settings ---------------- */
const SET={btnSize:100,btnOpacity:55,sens:1,sound:true,quality:'auto',fpsCap:60,volMaster:.9,volMusic:.7,volSfx:.9,adsSens:.7,fov:74,gyro:false,dmgNums:true,haptics:true,hapticInt:1,notif:false,voice:false,camera:'fpp',shoulder:1};
SET._v=2;SET.hudLayout={};
SET.profile={name:'PLAYER',xp:0,coins:600,gems:0,matches:0,wins:0,kills:0,deaths:0,
 shots:0,hits:0,favKills:{},skins:['stock'],skin:'stock'};
function setChecksum(o){let h=5381;const s=JSON.stringify(o);
  for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36);}
try{const raw=localStorage.getItem('nightfall-settings');
  if(raw){const saved=JSON.parse(raw);
    /* integrity: if checksum mismatches, keep defaults for corrupt fields only */
    const body={...saved};delete body._sum;
    if(!saved._sum||saved._sum===setChecksum(body))Object.assign(SET,body);
    else Object.assign(SET,Object.fromEntries(Object.entries(body)
      .filter(([k,v])=>typeof v===typeof SET[k])));
    SET._v=2;}}catch(e){}
function effectiveQuality(){
  if(SET.quality!=='auto')return SET.quality;
  const mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;
  if(mem<=3||cores<=4)return 'low';
  if(mem<=4)return 'medium';
  return 'high';}
let dynScale=1;
function applyQuality(){
  const q=effectiveQuality();
  const base=q==='high'?Math.min(devicePixelRatio||1,1.75):
             q==='medium'?Math.min(devicePixelRatio||1,1.25):1;
  renderer.setPixelRatio(base*dynScale);
  renderer.shadowMap.enabled=q!=='low';
  moonLight.castShadow=q!=='low';
  if(moonLight.shadow.mapSize.x!==1024){
    moonLight.shadow.mapSize.set(1024,1024);
    if(moonLight.shadow.map){moonLight.shadow.map.dispose();
      moonLight.shadow.map=null;}}}
function saveSet(){try{const body={...SET};delete body._sum;
  localStorage.setItem('nightfall-settings',
    JSON.stringify({...body,_sum:setChecksum(body)}));}catch(e){}}
const HUD_EDITABLE=['fireBtn','adsBtn','jumpBtn','crouchBtn','reloadBtn','swapBtn','skillBtn','healBtn','buyBtn','joy'];
function applyHudLayout(){for(const id of HUD_EDITABLE){const el=$(id),pos=SET.hudLayout[id];
  if(!el)continue;
  if(pos){el.style.left=pos.x+'%';el.style.top=pos.y+'%';
    el.style.right='auto';el.style.bottom='auto';}
  else{el.style.left=el.style.top=el.style.right=el.style.bottom='';}}}
function applySet(){applyHudLayout();
  document.documentElement.style.setProperty('--btnScale',SET.btnSize/100);
  document.documentElement.style.setProperty('--btnOpacity',SET.btnOpacity/100);
  $('btnSize').value=SET.btnSize;$('btnOpacity').value=SET.btnOpacity;
  $('sensitivity').value=SET.sens*100;
  $('volMaster').value=SET.volMaster*100;$('volMusic').value=SET.volMusic*100;
  $('volSfx').value=SET.volSfx*100;applyVolumes();
  $('adsSens').value=SET.adsSens*100;$('fovSet').value=SET.fov;
  document.querySelectorAll('#gyroSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.gyro));
  document.querySelectorAll('#camSeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===SET.camera));
  document.querySelectorAll('#shoulderSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===SET.shoulder));
  document.querySelectorAll('#hapticSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.haptics));
  $('hapticInt').value=SET.hapticInt*100;
  document.querySelectorAll('#notifSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.notif));
  document.querySelectorAll('#voiceSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.voice));
  document.querySelectorAll('#dmgSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.dmgNums));
  document.querySelectorAll('#soundSeg button').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===SET.sound));
  document.querySelectorAll('#qualitySeg button').forEach(b=>b.classList.toggle('on',b.dataset.v===SET.quality));
  document.querySelectorAll('#fpsSeg button').forEach(b=>b.classList.toggle('on',+b.dataset.v===SET.fpsCap));
  if(renderer)applyQuality();
}
$('btnSize').oninput=e=>{SET.btnSize=+e.target.value;applySet();saveSet();};
$('btnOpacity').oninput=e=>{SET.btnOpacity=+e.target.value;applySet();saveSet();};
$('sensitivity').oninput=e=>{SET.sens=+e.target.value/100;saveSet();};
$('volMaster').oninput=e=>{SET.volMaster=+e.target.value/100;applyVolumes();saveSet();};
$('volMusic').oninput=e=>{SET.volMusic=+e.target.value/100;applyVolumes();saveSet();};
$('volSfx').oninput=e=>{SET.volSfx=+e.target.value/100;applyVolumes();saveSet();};
$('adsSens').oninput=e=>{SET.adsSens=+e.target.value/100;saveSet();};
$('fovSet').oninput=e=>{SET.fov=+e.target.value;saveSet();};
$('gyroSeg').onclick=e=>{if(e.target.dataset.v){SET.gyro=e.target.dataset.v==='1';
  if(SET.gyro&&window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)
    DeviceOrientationEvent.requestPermission().catch(()=>{});
  applySet();saveSet();}};
$('dmgSeg').onclick=e=>{if(e.target.dataset.v){SET.dmgNums=e.target.dataset.v==='1';applySet();saveSet();}};
$('camSeg').onclick=e=>{if(e.target.dataset.v){SET.camera=e.target.dataset.v;applySet();saveSet();}};
$('shoulderSeg').onclick=e=>{if(e.target.dataset.v){SET.shoulder=+e.target.dataset.v;applySet();saveSet();}};
$('hapticSeg').onclick=e=>{if(e.target.dataset.v){SET.haptics=e.target.dataset.v==='1';applySet();saveSet();haptic(25);}};
$('hapticInt').oninput=e=>{SET.hapticInt=+e.target.value/100;saveSet();};
$('notifSeg').onclick=e=>{if(!e.target.dataset.v)return;SET.notif=e.target.dataset.v==='1';
  if(SET.notif)requestPerm('notifications');applySet();saveSet();};
$('voiceSeg').onclick=e=>{if(!e.target.dataset.v)return;SET.voice=e.target.dataset.v==='1';
  if(SET.voice){requestPerm('microphone');banner('VOICE CHAT COMING SOON');}
  applySet();saveSet();};
$('hudEditBtn').onclick=()=>{document.body.classList.add('playing','hud-editing');
  $('settingsModal').classList.add('hidden');$('hudEditor').classList.remove('hidden');
  duckMusic(true);};
$('hudDoneBtn').onclick=()=>{document.body.classList.remove('hud-editing');
  if(!playing)document.body.classList.remove('playing');
  $('hudEditor').classList.add('hidden');$('settingsModal').classList.remove('hidden');
  saveSet();sfx.uiClick();};
$('hudResetBtn').onclick=()=>{SET.hudLayout={};applyHudLayout();saveSet();sfx.uiBack();};
for(const id of HUD_EDITABLE){const el=$(id);if(!el)continue;
  el.addEventListener('pointerdown',e=>{
    if(!document.body.classList.contains('hud-editing'))return;
    e.preventDefault();e.stopPropagation();
    const r=el.getBoundingClientRect(),ox=e.clientX-r.left,oy=e.clientY-r.top;
    const move=ev=>{const x=clamp((ev.clientX-ox)/innerWidth*100,0,94),
        y=clamp((ev.clientY-oy)/innerHeight*100,0,88);
      SET.hudLayout[id]={x:+x.toFixed(2),y:+y.toFixed(2)};applyHudLayout();};
    const up=()=>{removeEventListener('pointermove',move);
      removeEventListener('pointerup',up);saveSet();};
    addEventListener('pointermove',move);addEventListener('pointerup',up);},true);}
$('permBtn').onclick=()=>{renderPerms();$('permModal').classList.remove('hidden');sfx.uiClick();};
$('permClose').onclick=()=>{$('permModal').classList.add('hidden');sfx.uiBack();};
$('permSystemBtn').onclick=()=>{if(window.AndroidDevice)AndroidDevice.openAppSettings();};
$('soundSeg').onclick=e=>{if(e.target.dataset.v){SET.sound=e.target.dataset.v==='1';applySet();saveSet();}};
$('qualitySeg').onclick=e=>{if(e.target.dataset.v){SET.quality=e.target.dataset.v;dynScale=1;applySet();saveSet();}};
$('fpsSeg').onclick=e=>{if(e.target.dataset.v){SET.fpsCap=+e.target.dataset.v;applySet();saveSet();}};
$('settingsBtn').onclick=()=>{$('settingsModal').classList.remove('hidden');duckMusic(true);sfx.uiClick();};
$('settingsClose').onclick=()=>{$('settingsModal').classList.add('hidden');duckMusic(false);sfx.uiBack();};

/* ---------------- haptics + permissions ---------------- */
function haptic(ms){if(!SET.haptics)return;
  const d=Math.round(ms*SET.hapticInt);
  try{if(window.AndroidDevice)AndroidDevice.vibrate(d);
  else if(navigator.vibrate)navigator.vibrate(d);}catch(e){}}
function hapticPattern(p){if(!SET.haptics)return;
  try{if(navigator.vibrate)navigator.vibrate(p.map(x=>Math.round(x*SET.hapticInt)));
  else if(window.AndroidDevice)AndroidDevice.vibrate(Math.round(p[0]*SET.hapticInt));}catch(e){}}
const PERMS=[
 ['Internet','Update check and online features','internet'],
 ['Network state','Connection and ping display','network'],
 ['Wi-Fi state','Connection quality display','wifi'],
 ['Vibrate','Haptic feedback on fire, hits and damage','vibrate'],
 ['Wake lock','Keeps the screen on during a match','wake'],
 ['Install updates','Installs new versions over the current app','install'],
 ['Notifications','Update-available and event alerts (optional)','notifications'],
 ['Microphone','Voice chat only, asked only if you enable it','microphone'],
 ['Audio settings','Voice and game audio routing','audio']];
function permGranted(key){
  if(window.AndroidDevice)return AndroidDevice.hasPermission(key);
  if(key==='notifications'&&window.Notification)return Notification.permission==='granted';
  return true;}
function requestPerm(key){
  if(window.AndroidDevice)AndroidDevice.requestPermission(key);
  else if(key==='notifications'&&window.Notification)Notification.requestPermission();
  else if(key==='microphone'&&navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia({audio:true})
      .then(s=>s.getTracks().forEach(t=>t.stop())).catch(()=>{});
  setTimeout(renderPerms,900);}
function renderPerms(){
  const el=$('permList');if(!el)return;el.innerHTML='';
  PERMS.forEach(([name,why,key])=>{
    const granted=permGranted(key);
    const row=document.createElement('div');row.className='setRow';
    row.innerHTML='<div>'+name+'<small>'+why+'</small></div>';
    const right=document.createElement('div');
    if(granted){right.innerHTML='<span style="color:#37d67a;font-weight:900;font-size:12px">GRANTED</span>';}
    else{const b=document.createElement('button');b.className='btnGold';
      b.style.cssText='padding:8px 14px;border-radius:9px;border:none;font-weight:900';
      b.textContent='ALLOW';b.onclick=()=>requestPerm(key);right.appendChild(b);}
    row.appendChild(right);el.appendChild(row);});}

/* ---------------- audio: fully synthesized, no samples ----------------
   Menu synth loop, night ambience, per-weapon gunshots, movement, combat
   feedback, match stings, UI. Master/music/SFX buses, reverb send for
   sniper echo. Starts on first user gesture; resumes after backgrounding. */
let AC=null,masterGain=null,musicGain=null,sfxGain=null,reverb=null,noiseBuf=null;
let musicOn=false,ambOn=false,musicTimer=null,nextBar=0,barIdx=0,ducked=false;
function initAudio(){
  if(AC){if(AC.state==='suspended')AC.resume();return;}
  try{
    AC=new(window.AudioContext||window.webkitAudioContext)();
    masterGain=AC.createGain();masterGain.connect(AC.destination);
    musicGain=AC.createGain();musicGain.connect(masterGain);
    sfxGain=AC.createGain();sfxGain.connect(masterGain);
    /* generated impulse reverb */
    const len=AC.sampleRate*1.6,imp=AC.createBuffer(2,len,AC.sampleRate);
    for(let c=0;c<2;c++){const d=imp.getChannelData(c);
      for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);}
    reverb=AC.createConvolver();reverb.buffer=imp;
    const wet=AC.createGain();wet.gain.value=.5;
    reverb.connect(wet).connect(sfxGain);
    const n=AC.sampleRate*2;noiseBuf=AC.createBuffer(1,n,AC.sampleRate);
    const ch=noiseBuf.getChannelData(0);
    for(let i=0;i<n;i++)ch[i]=Math.random()*2-1;
    applyVolumes();startMusic();startAmbience();
  }catch(e){}}
function applyVolumes(){
  if(!AC)return;const m=SET.sound?SET.volMaster:0;
  masterGain.gain.setTargetAtTime(m,AC.currentTime,.03);
  musicGain.gain.setTargetAtTime(SET.volMusic*(ducked?.32:1)*(playing?.0:1),AC.currentTime,.15);
  sfxGain.gain.setTargetAtTime(SET.volSfx,AC.currentTime,.03);}
function duckMusic(d){ducked=d;applyVolumes();}
addEventListener('pointerdown',initAudio);
addEventListener('keydown',initAudio);
document.addEventListener('visibilitychange',()=>{
  if(!AC)return;
  if(document.hidden)AC.suspend();
  else AC.resume();});
function tone(f,d,type,v,slideTo,delay,bus){
  if(!AC||!SET.sound)return;
  const t0=AC.currentTime+(delay||0);
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t0);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t0+d);
  g.gain.setValueAtTime(v||.05,t0);
  g.gain.exponentialRampToValueAtTime(.0008,t0+d);
  o.connect(g).connect(bus||sfxGain);o.start(t0);o.stop(t0+d+.02);}
function noiseHit(d,v,fc,type,delay,verb){
  if(!AC||!SET.sound)return;
  const t0=AC.currentTime+(delay||0);
  const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;
  src.playbackRate.value=rand(.85,1.15);
  const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=fc||1800;
  const g=AC.createGain();g.gain.setValueAtTime(v,t0);
  g.gain.exponentialRampToValueAtTime(.0008,t0+d);
  src.connect(f).connect(g).connect(sfxGain);
  if(verb){const send=AC.createGain();send.gain.value=verb;
    g.connect(send).connect(reverb);}
  src.start(t0);src.stop(t0+d+.02);}
/* legacy helpers routed through the SFX bus */
function beep(f,d,type,v,slideTo){tone(f,d,type,v,slideTo);}
function noiseBurst(d,v,fc){noiseHit(d,v,fc);}

const sfx={
  uiClick(){tone(720,.06,'triangle',.05,980);},
  uiHover(){tone(980,.04,'triangle',.025);},
  uiBack(){tone(520,.08,'triangle',.045,340);},
  updateChime(){[880,1174,1568].forEach((f,i)=>tone(f,.22,'sine',.05,null,i*.09));},
  gun(id){
    if(id==='ar'){noiseHit(.13,.5,3200);tone(150,.09,'sawtooth',.16,55);}
    else if(id==='smg'){noiseHit(.07,.34,4200);tone(210,.05,'square',.1,90);}
    else if(id==='shotgun'){noiseHit(.34,.75,1100);tone(82,.3,'sine',.5,38);
      noiseHit(.12,.25,500,'lowpass',.02,.25);}
    else if(id==='sniper'){noiseHit(.4,.7,2600,'lowpass',0,.7);
      tone(64,.42,'sine',.55,30);noiseHit(.7,.16,900,'lowpass',.05,.9);}
    else{noiseHit(.09,.36,3600);tone(190,.06,'square',.12,80);}},
  dryFire(){tone(1400,.03,'square',.05,900);noiseHit(.03,.08,5000,'highpass');},
  reload(){noiseHit(.05,.16,2600,'bandpass');tone(300,.05,'square',.05,180,.05);
    noiseHit(.06,.2,1900,'bandpass',.32);tone(420,.05,'square',.06,240,.38);
    noiseHit(.05,.22,3200,'bandpass',.72);tone(760,.06,'square',.07,520,.78);},
  swap(){noiseHit(.06,.14,2400,'bandpass');tone(380,.07,'triangle',.05,560,.06);},
  ads(){noiseHit(.16,.07,1400,'bandpass');},
  step(sprint){noiseHit(.055,sprint?.1:.06,sprint?900:650);
    tone(sprint?95:80,.05,'sine',.035,55);},
  jump(){noiseHit(.12,.05,900,'bandpass');},
  land(){noiseHit(.14,.22,480);tone(70,.14,'sine',.2,42);},
  slide(){noiseHit(.5,.16,1100,'bandpass');},
  hit(){tone(1150,.045,'square',.055);},
  headshot(){tone(1760,.14,'sine',.09);tone(2637,.1,'sine',.05,null,.02);},
  kill(){[784,1046,1568].forEach((f,i)=>tone(f,.16,'triangle',.07,null,i*.06));},
  streak(){[523,659,784,1046].forEach((f,i)=>tone(f,.24,'sawtooth',.05,null,i*.08));
    noiseHit(.4,.08,3000,'highpass',.1);},
  hurt(){tone(88,.16,'sine',.32,48);noiseHit(.12,.18,600);},
  heartbeat(){tone(58,.13,'sine',.4,44);tone(52,.11,'sine',.3,40,.18);},
  shieldBreak(){noiseHit(.3,.3,5200,'highpass');tone(1900,.28,'sine',.07,620);},
  heal(){[660,880,1320].forEach((f,i)=>tone(f,.3,'sine',.05,null,i*.08));},
  skill(id){
    if(id==='assault'){tone(320,.3,'sawtooth',.09,1900);noiseHit(.26,.12,3600,'bandpass');}
    else if(id==='recon'){tone(1568,.5,'sine',.09);tone(1568,.5,'sine',.05,null,.22);
      tone(2093,.6,'sine',.04,null,.44);}
    else if(id==='defense'){tone(196,.7,'triangle',.12,392);tone(98,.7,'sine',.14,196);
      noiseHit(.5,.05,700,'bandpass');}
    else{[523,784,1046].forEach((f,i)=>tone(f,.4,'sine',.06,null,i*.1));}},
  buy(){tone(1568,.09,'square',.06);tone(2093,.16,'square',.06,null,.08);},
  respawn(){noiseHit(.55,.14,1200,'bandpass');tone(392,.5,'triangle',.06,784);},
  count(final){if(final){tone(196,.55,'sawtooth',.16);tone(392,.55,'sawtooth',.12);
      tone(587,.55,'triangle',.1);noiseHit(.4,.1,2400,'bandpass');}
    else tone(880,.14,'square',.09);},
  zoneTick(){tone(1046,.05,'sine',.035);},
  victory(){[392,523,659,784,1046].forEach((f,i)=>tone(f,.5,'triangle',.11,null,i*.13));
    tone(1318,.9,'sine',.07,null,.68);},
  defeat(){[330,311,262,196].forEach((f,i)=>tone(f,.55,'triangle',.1,null,i*.2));},
};
/* menu music: D-minor cinematic loop, scheduled bar by bar */
const CHORDS=[[146.83,220,293.66,349.23],[116.54,174.61,233.08,293.66],
  [98,196,246.94,293.66],[110,220,261.63,329.63]]; /* Dm Bb Gm A */
const PLUCK=[587.33,698.46,880,1046.5,880,698.46,587.33,523.25];
function scheduleBar(bar,t0){
  const chord=CHORDS[bar%4],beat=.62;
  chord.forEach(f=>{ /* dark pad */
    const o=AC.createOscillator(),g=AC.createGain(),fl=AC.createBiquadFilter();
    o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=620;
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.016,t0+.5);
    g.gain.setValueAtTime(.016,t0+beat*4-.4);
    g.gain.linearRampToValueAtTime(0,t0+beat*4);
    o.connect(fl).connect(g).connect(musicGain);
    o.start(t0);o.stop(t0+beat*4+.05);});
  for(let i=0;i<8;i++){const t=t0+i*beat/2; /* pulsing bass */
    const o=AC.createOscillator(),g=AC.createGain();
    o.type='triangle';o.frequency.value=chord[0]/2*(i%4===3?1.5:1);
    g.gain.setValueAtTime(i%2?.05:.09,t);
    g.gain.exponentialRampToValueAtTime(.001,t+beat/2);
    o.connect(g).connect(musicGain);o.start(t);o.stop(t+beat/2+.02);}
  for(let i=0;i<4;i++){const t=t0+i*beat; /* kick + hat */
    const o=AC.createOscillator(),g=AC.createGain();
    o.type='sine';o.frequency.setValueAtTime(120,t);
    o.frequency.exponentialRampToValueAtTime(42,t+.16);
    g.gain.setValueAtTime(i%2?.05:.11,t);
    g.gain.exponentialRampToValueAtTime(.001,t+.2);
    o.connect(g).connect(musicGain);o.start(t);o.stop(t+.22);
    const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;
    const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=7500;
    const hg=AC.createGain();hg.gain.setValueAtTime(.018,t+beat/2);
    hg.gain.exponentialRampToValueAtTime(.001,t+beat/2+.05);
    src.connect(hp).connect(hg).connect(musicGain);
    src.start(t+beat/2);src.stop(t+beat/2+.07);}
  if(bar%2===0){const notes=[0,2,4,5]; /* sparse pluck melody */
    notes.forEach((n,i)=>{const t=t0+n*beat/2;
      const o=AC.createOscillator(),g=AC.createGain();
      o.type='triangle';o.frequency.value=PLUCK[(bar*2+i)%PLUCK.length];
      g.gain.setValueAtTime(.055,t);
      g.gain.exponentialRampToValueAtTime(.0008,t+.85);
      o.connect(g).connect(musicGain);o.start(t);o.stop(t+.9);});}}
function startMusic(){
  if(musicOn||!AC)return;musicOn=true;nextBar=AC.currentTime+.1;barIdx=0;
  musicTimer=setInterval(()=>{if(!AC||AC.state!=='running')return;
    while(nextBar<AC.currentTime+1.4){
      scheduleBar(barIdx++,nextBar);nextBar+=.62*4;}},300);}
/* night ambience: wind bed + crickets, louder in match */
function startAmbience(){
  if(ambOn||!AC)return;ambOn=true;
  const src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;
  const fl=AC.createBiquadFilter();fl.type='lowpass';fl.frequency.value=380;
  const g=AC.createGain();g.gain.value=.028;
  const lfo=AC.createOscillator(),lg=AC.createGain();
  lfo.frequency.value=.07;lg.gain.value=.014;
  lfo.connect(lg).connect(g.gain);
  src.connect(fl).connect(g).connect(sfxGain);src.start();lfo.start();
  (function cricket(){setTimeout(()=>{if(AC&&AC.state==='running'&&SET.sound){
      const f=rand(4100,4700);
      for(let i=0;i<3;i++)tone(f,.05,'sine',.012,null,i*.09);}
    cricket();},rand(1600,5200));})();}

/* ---------------- data ---------------- */
const ICONS={
 squad:'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M3 17L14 6M17 17L6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M13 3l4 4M7 3L3 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 hotzone:'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2c1 4-4 5.5-4 9a4.5 4.5 0 0 0 9 0c0-2-1-3.4-2-5-.3 1.4-1 2.2-2 2.8C11.6 6.4 11 4 10 2z" fill="currentColor"/></svg>',
 weaponmaster:'<svg width="20" height="20" viewBox="0 0 20 20"><g stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="2"/></g></svg>',
 range:'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M4 17V4l11 3.5L4 11" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/></svg>',
 br:'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 2a7 7 0 0 1 7 7H3a7 7 0 0 1 7-7zM5 9l3 6M15 9l-3 6M8 15h4v3H8z" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linejoin="round"/></svg>',
 bolt:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" fill="currentColor"/></svg>',
 eye:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>',
 shield:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11C7.4 20.4 4 16 4 11V5l8-3z" fill="currentColor"/></svg>',
 cross:'<svg width="26" height="26" viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" fill="currentColor"/></svg>'};
const MODES=[
 {id:'squad',name:'Squad Fight 4v4',desc:'Team respawn arena. First team to 20 eliminations.',win:20,icon:'squad',art:'art/mode-squad.webp'},
 {id:'hotzone',name:'Hot Zone',desc:'Hold the glowing zone to score. First to 100 points.',win:100,icon:'hotzone',art:'art/mode-hotzone.webp'},
 {id:'weaponmaster',name:'Weapon Master',desc:'Every elimination swaps your weapon. First to 12.',win:12,icon:'weaponmaster',art:'art/mode-weapon.webp'},
 {id:'range',name:'Training Range',desc:'Bots do not shoot back. Practice movement and aim.',win:15,icon:'range',art:'art/mode-range.webp'},
 {id:'br',name:'Battle Royale',desc:'Coming in a future update.',soon:true,icon:'br',art:'art/mode-br.webp'}];
const OPERATORS=[
 {id:'assault',name:'VOLT',art:'art/op-volt.webp',cls:'ASSAULT',skill:'Lightning Dash (8s)',desc:'Dash burst + trail. Passive: +12% speed, kills refresh dash.',icon:'bolt',color:0xffc93c,accent:'#ffc93c'},
 {id:'recon',name:'SHADE',art:'art/op-shade.webp',cls:'RECON',skill:'Radar Pulse (18s)',desc:'Reveal enemies through walls 5s. Passive: faster ADS, quiet steps.',icon:'eye',color:0x9b6bff,accent:'#9b6bff'},
 {id:'defense',name:'BASTION',art:'art/op-bastion.webp',cls:'DEFENSE',skill:'Shield Wall (20s)',desc:'Deploy energy barrier blocking fire. Passive: -20% damage.',icon:'shield',color:0x4da3ff,accent:'#4da3ff'},
 {id:'support',name:'MERCY',art:'art/op-mercy.webp',cls:'SUPPORT',skill:'Heal Burst (15s)',desc:'Heal self + nearby allies 50. Passive: HP regen after 5s safe.',icon:'cross',color:0x37d67a,accent:'#37d67a'}];
const GUNS=[
 {id:'ar',name:'AR - KESTREL',short:'KESTREL',dmg:26,rate:.115,mag:30,reserve:90,spread:.014,recoil:.006,auto:true,desc:'Balanced auto rifle. 30/90.'},
 {id:'smg',name:'SMG - WASP',short:'WASP',dmg:17,rate:.065,mag:32,reserve:128,spread:.026,recoil:.004,auto:true,desc:'Fast fire, close range. 32/128.'},
 {id:'shotgun',name:'SHOTGUN - MAUL',short:'MAUL',dmg:11,rate:.85,mag:6,reserve:24,spread:.065,recoil:.03,auto:false,pellets:7,desc:'7 pellets, devastating close. 6/24.'},
 {id:'sniper',name:'SNIPER - LANCE',short:'LANCE',dmg:95,rate:1.25,mag:5,reserve:20,spread:.001,recoil:.05,auto:false,scope:true,desc:'One-shot power, ADS scope. 5/20.'},
 {id:'dual',name:'DUAL P-9',short:'DUAL P-9',dmg:16,rate:.13,mag:24,reserve:96,spread:.02,recoil:.005,auto:false,desc:'Dual-wield pistols. 24/96.'},
 {id:'pistol',name:'PISTOL - P-9',short:'P-9',dmg:20,rate:.22,mag:12,reserve:48,spread:.013,recoil:.008,auto:false,desc:'Secondary sidearm. 12/48.'}];
let selMode=MODES[0],selOp=OPERATORS[0],selGun=GUNS[0];
const SKINS=[
 {id:'stock',name:'Factory Black',cost:0,color:0xc9a227,css:'linear-gradient(90deg,#171a24,#c9a227)'},
 {id:'crimson',name:'Crimson Ops',cost:400,color:0xe03e3e,css:'linear-gradient(90deg,#2a0d12,#e03e3e)'},
 {id:'arctic',name:'Arctic Ghost',cost:650,color:0xbfe9ff,css:'linear-gradient(90deg,#dfe9f5,#5ec8ff)'},
 {id:'toxic',name:'Toxic Viper',cost:900,color:0x37d67a,css:'linear-gradient(90deg,#0d2417,#37d67a)'},
 {id:'royal',name:'Royal Gold',cost:1500,color:0xffd75e,css:'linear-gradient(90deg,#6e5200,#ffe9a3)'}];
const RANKS=['BRONZE','SILVER','GOLD','PLATINUM','DIAMOND','MASTER','LEGEND'];
function rankOf(xp){return RANKS[clamp(Math.floor(xp/900),0,RANKS.length-1)];}
function levelOf(xp){return 1+Math.floor(xp/300);}

/* ---------------- map ---------------- */
const CELL=4,GRID=16,ARENA=GRID*CELL;
let MAP=["1111111111111111","1000000000000001","1011000110001101","1000000000000001",
"1000111111110001","1000100000010001","1000100110010001","1000000110000001",
"1000000110000001","1000100110010001","1000100000010001","1000111111110001",
"1000000000000001","1011000110001101","1000000000000001","1111111111111111"];
const MAP_NEON=["1111111111111111","1000001001000001","1000001001000001","1011100000011101",
"1000001111100001","1001000000001001","1001000110001001","1000000110000001",
"1000000110000001","1001000110001001","1001000000001001","1000001111100001",
"1011100000011101","1000001001000001","1000001001000001","1111111111111111"];
const MAP_YARD=MAP;
const MAP_DESERT=["1111111111111111","1000000000000001","1001100000110001","1000000110000001",
"1000111111110001","1000000000000001","1011000110001101","1000000110000001",
"1000000110000001","1011000110001101","1000000000000001","1000111111110001",
"1000000110000001","1001100000110001","1000000000000001","1111111111111111"];
const MAP_SNOW=["1111111111111111","1001000000001001","1001001111001001","1000001001000001",
"1011101001011101","1000000000000001","1000111111110001","1000100000010001",
"1000100000010001","1000111111110001","1000000000000001","1011101001011101",
"1000001001000001","1001001111001001","1001000000001001","1111111111111111"];
const MAP_CITY=["1111111111111111","1000011001100001","1000011001100001","1000000000000001",
"1011110011001111","1000000011000001","1001100000001101","1001100110001101",
"1001100110001101","1001100000001101","1000000011000001","1011110011001111",
"1000000000000001","1000011001100001","1000011001100001","1111111111111111"];
const MAP_JUNGLE=["1111111111111111","1000001001000001","1011000000001101","1000001111000001",
"1001000000001001","1001001100110001","1000001100110001","1010000000000101",
"1010000000000101","1000001100110001","1001001100110001","1001000000001001",
"1000001111000001","1011000000001101","1000001001000001","1111111111111111"];
const MAPS=[
 {id:'yard9',name:'YARD 9',desc:'Golden-hour container yard',art:'art/map-yard9.webp',layout:MAP_YARD,
  theme:{sky:0x86b4dc,fog:0xd9c9a8,hemi:0xd8e8ff,ground:0x8a7a5e,sun:0xffdf9e,sunI:3.2,hemiI:1.7,floor:0xffffff,wall:0xffffff,props:'containers'}},
 {id:'desert',name:'DESERT OUTPOST',desc:'Sunlit canyon base',art:'art/map-desert.webp',layout:MAP_DESERT,
  theme:{sky:0xaed6f2,fog:0xe6d3ae,hemi:0xfff0d8,ground:0xb08a58,sun:0xfff0c0,sunI:3.6,hemiI:1.85,floor:0xd8b98a,wall:0xe0c4a0,props:'tents'}},
 {id:'snow',name:'SNOW FACILITY',desc:'Bright arctic station',art:'art/map-snow.webp',layout:MAP_SNOW,
  theme:{sky:0xcfe4f8,fog:0xe2eef8,hemi:0xffffff,ground:0xb8c8dc,sun:0xffffff,sunI:3.0,hemiI:1.95,floor:0xe8f0f8,wall:0xdce8f4,props:'radar'}},
 {id:'city',name:'CITY ROOFTOPS',desc:'Daytime urban rooftops',art:'art/map-city.webp',layout:MAP_CITY,
  theme:{sky:0x9fc8ee,fog:0xc8d8ea,hemi:0xdcecfc,ground:0x7a7f8a,sun:0xfff4dc,sunI:3.3,hemiI:1.75,floor:0xb8bcc4,wall:0xc4c9d4,props:'towers'}},
 {id:'jungle',name:'JUNGLE BASE',desc:'Lush jungle compound',art:'art/map-jungle.webp',layout:MAP_JUNGLE,
  theme:{sky:0xa8d8c8,fog:0xbcd8bc,hemi:0xd8f4dc,ground:0x4a6a3e,sun:0xfff0b8,sunI:3.1,hemiI:1.7,floor:0x8aa878,wall:0xa8b898,props:'trees'}},
 {id:'range',name:'TRAINING RANGE',desc:'Sunny range, dummies',art:'art/map-range.webp',layout:MAP_YARD,
  theme:{sky:0xa8cdf0,fog:0xd6e6f5,hemi:0xeaf4ff,ground:0x9a8a6e,sun:0xfff2d8,sunI:3.4,hemiI:1.9,floor:0xffffff,wall:0xffffff,props:'containers'}}];
let selMap=MAPS[0];
const solidCell=(cx,cy)=>(cx<0||cy<0||cx>=GRID||cy>=GRID||MAP[cy][cx]==='1');
const w2c=v=>Math.floor((v+ARENA/2)/CELL);
const c2w=c=>(c+.5)*CELL-ARENA/2;
function solidAt(x,z,r){r=r||0;
  return solidCell(w2c(x-r),w2c(z-r))||solidCell(w2c(x+r),w2c(z-r))||
         solidCell(w2c(x-r),w2c(z+r))||solidCell(w2c(x+r),w2c(z+r));}
function los(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d*2);
  for(let i=1;i<n;i++){const t=i/n;if(solidCell(w2c(x0+(x1-x0)*t),w2c(z0+(z1-z0)*t)))return false;}
  return true;}
function findPath(sx,sz,tx,tz){
  const s=[w2c(sx),w2c(sz)],t=[w2c(tx),w2c(tz)];
  if(solidCell(t[0],t[1]))return null;
  const key=(x,y)=>y*GRID+x,prev=new Map(),q=[s],seen=new Set([key(s[0],s[1])]);
  while(q.length){const[x,y]=q.shift();
    if(x===t[0]&&y===t[1]){const path=[];let k=key(x,y),cx=x,cy=y;
      while(k!==undefined){path.unshift([c2w(cx),c2w(cy)]);const p=prev.get(k);
        if(!p)break;cx=p[0];cy=p[1];k=key(cx,cy);}
      return path.slice(1);}
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy;
      if(!solidCell(nx,ny)&&!seen.has(key(nx,ny))){seen.add(key(nx,ny));prev.set(key(nx,ny),[x,y]);q.push([nx,ny]);}}}
  return null;}
const SPAWNS=[[1.5,1.5],[14.5,1.5],[1.5,14.5],[14.5,14.5],[8,1.5],[8,14.5],[1.5,8],[14.5,8]]
  .map(([x,y])=>[c2w(x-.5)+CELL/2,c2w(y-.5)+CELL/2]);
/* v1.1.2: most fixed SPAWNS sat INSIDE wall cells (border), and the player
   start (-2,23) was inside a wall on Yard 9/Snow -> collision blocked every
   step = character stood still. Spawns are now always verified open cells. */
function openCells(){const out=[];
  for(let y=1;y<GRID-1;y++)for(let x=1;x<GRID-1;x++)
    if(!solidCell(x,y))out.push([c2w(x),c2w(y)]);return out;}
function safeSpawn(avoidX,avoidZ){
  const cells=openCells().filter(([x,z])=>!solidAt(x,z,.5)&&
    (avoidX===undefined||Math.hypot(x-avoidX,z-avoidZ)>9));
  const c=cells[(Math.random()*cells.length)|0]||[0,0];
  return[c[0]+rand(-.8,.8),c[1]+rand(-.8,.8)];}
function playerSpawn(){
  /* south area, clear lane ahead (north) so player never spawns facing a wall */
  const cells=openCells().filter(([x,z])=>z>8&&Math.abs(x)<17&&!solidAt(x,z,.5)&&
    !solidAt(x,z-4,.5)&&!solidAt(x,z-8,.5));
  cells.sort((a,b)=>(Math.abs(a[0])*.6-a[1])-(Math.abs(b[0])*.6-b[1]));
  return cells[0]||safeSpawn();}

/* ---------------- three.js scene ---------------- */
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x86b4dc);
scene.fog=new THREE.Fog(0xc4d4e6,55,170);
const camera=new THREE.PerspectiveCamera(74,1,.08,260);
scene.add(camera);

function canvasTex(size,draw,rx,ry){const c=document.createElement('canvas');c.width=c.height=size;
  draw(c.getContext('2d'),size);const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);
  t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;return t;}
const floorTex=canvasTex(512,(g,s)=>{
  g.fillStyle='#3e434c';g.fillRect(0,0,s,s);
  for(let i=0;i<26;i++){const x=Math.random()*s,y=Math.random()*s,r=rand(24,90);
    const gr=g.createRadialGradient(x,y,2,x,y,r);
    gr.addColorStop(0,'rgba(18,20,24,.42)');gr.addColorStop(1,'rgba(10,12,18,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}
  for(let i=0;i<9;i++){const x=Math.random()*s,y=Math.random()*s,r=rand(16,52);
    const gr=g.createRadialGradient(x,y,2,x,y,r);
    gr.addColorStop(0,'rgba(150,190,255,.34)');gr.addColorStop(1,'rgba(150,190,255,0)');
    g.fillStyle=gr;g.beginPath();g.ellipse(x,y,r,r*.45,rand(0,3),0,7);g.fill();}
  g.strokeStyle='rgba(8,9,13,.75)';g.lineWidth=2;
  for(let i=0;i<12;i++){let x=Math.random()*s,y=Math.random()*s;g.beginPath();g.moveTo(x,y);
    for(let k=0;k<6;k++){x+=rand(-46,46);y+=rand(-46,46);g.lineTo(x,y);}g.stroke();}
  g.fillStyle='rgba(255,215,94,.8)';g.fillRect(0,s/2-4,s,8);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(190,205,235,${Math.random()*.07})`;
    g.fillRect(Math.random()*s,Math.random()*s,2,2);}
  g.strokeStyle='rgba(8,10,16,.85)';g.lineWidth=5;
  for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*s/4,0);g.lineTo(i*s/4,s);g.stroke();
    g.beginPath();g.moveTo(0,i*s/4);g.lineTo(s,i*s/4);g.stroke();}
  g.strokeStyle='rgba(201,162,39,.18)';g.lineWidth=2;g.strokeRect(6,6,s-12,s-12);
},16,16);
function wallTexture(base,panel,trim,label){return canvasTex(512,(g,s)=>{
  g.fillStyle=base;g.fillRect(0,0,s,s);
  /* corrugated vertical ribs */
  for(let x=0;x<s;x+=32){
    const gr=g.createLinearGradient(x,0,x+32,0);
    gr.addColorStop(0,'rgba(0,0,0,.42)');gr.addColorStop(.32,'rgba(255,255,255,.20)');
    gr.addColorStop(.55,'rgba(255,255,255,.02)');gr.addColorStop(1,'rgba(0,0,0,.46)');
    g.fillStyle=gr;g.fillRect(x,0,32,s);}
  /* horizontal panel seams */
  g.fillStyle='rgba(8,10,14,.55)';
  [118,246,374].forEach(y=>g.fillRect(0,y,s,5));
  g.fillStyle='rgba(255,255,255,.14)';
  [123,251,379].forEach(y=>g.fillRect(0,y,s,2));
  /* inset service panel with frame + vents */
  g.fillStyle=panel;g.fillRect(296,150,168,196);
  g.strokeStyle='rgba(5,7,12,.85)';g.lineWidth=7;g.strokeRect(296,150,168,196);
  g.fillStyle='rgba(10,14,20,.75)';
  for(let i=0;i<5;i++)g.fillRect(318,182+i*24,124,10);
  g.fillStyle='rgba(255,214,120,.95)';g.fillRect(318,160,124,7);
  /* lit window */
  g.fillStyle='rgba(170,215,255,.5)';g.fillRect(52,86,132,104);
  g.strokeStyle='rgba(8,12,18,.9)';g.lineWidth=8;g.strokeRect(52,86,132,104);
  g.beginPath();g.moveTo(118,86);g.lineTo(118,190);g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.fillRect(60,94,44,88);
  /* stencil label */
  g.fillStyle='rgba(255,255,255,.82)';g.font='900 44px system-ui';
  g.textAlign='left';g.fillText(label,48,292);
  g.font='700 21px system-ui';g.fillStyle='rgba(255,255,255,.55)';
  g.fillText('MAX 30480 KG',50,324);
  /* rust streaks + grime */
  for(let i=0;i<22;i++){const x=Math.random()*s;
    const gr=g.createLinearGradient(x,0,x,s);
    gr.addColorStop(0,'rgba(146,84,38,.36)');gr.addColorStop(1,'rgba(146,84,38,0)');
    g.fillStyle=gr;g.fillRect(x,rand(0,160),rand(3,12),rand(90,330));}
  const grime=g.createLinearGradient(0,s-150,0,s);
  grime.addColorStop(0,'rgba(12,12,10,0)');grime.addColorStop(1,'rgba(12,12,10,.62)');
  g.fillStyle=grime;g.fillRect(0,s-150,s,150);
  for(let i=0;i<1500;i++){g.fillStyle=`rgba(230,238,250,${Math.random()*.07})`;
    g.fillRect(Math.random()*s,Math.random()*s,2,2);}
  /* trim + hazard base + rivets */
  g.fillStyle=trim;g.fillRect(0,20,s,13);
  for(let x=-40;x<s;x+=44){g.fillStyle=(x/44)%2?'#151310':'#e8b93c';
    g.beginPath();g.moveTo(x,s);g.lineTo(x+22,s-34);g.lineTo(x+44,s-34);g.lineTo(x+22,s);g.fill();}
  g.fillStyle='rgba(240,246,255,.85)';
  for(let x=22;x<s;x+=64){[44,s-58].forEach(y=>{g.beginPath();g.arc(x,y,4.5,0,7);g.fill();});}
});}
const wallTexA=wallTexture('#7a6a52','#5d5142','#c9a227','NF-07');
const wallTexB=wallTexture('#5d7186','#46586a','#4da3ff','YARD 9');
const crateTex=canvasTex(256,(g,s)=>{
  g.fillStyle='#4a4232';g.fillRect(0,0,s,s);
  g.strokeStyle='rgba(20,16,8,.85)';g.lineWidth=14;g.strokeRect(8,8,s-16,s-16);
  g.beginPath();g.moveTo(8,8);g.lineTo(s-8,s-8);g.moveTo(s-8,8);g.lineTo(8,s-8);g.stroke();
  g.fillStyle='#c9a227';g.fillRect(s/2-34,s/2-13,68,26);
  g.fillStyle='#171002';g.font='900 17px system-ui';g.textAlign='center';g.fillText('N-07',s/2,s/2+6);
});

const hemiLight=new THREE.HemisphereLight(0xcfe4ff,0x8a7a5e,1.7);scene.add(hemiLight);
const ambLight=new THREE.AmbientLight(0xffe0b8,.45);scene.add(ambLight);
const moonLight=new THREE.DirectionalLight(0xffe3b0,3.1);
moonLight.position.set(-38,55,-24);moonLight.castShadow=true;
moonLight.shadow.mapSize.set(1024,1024);
moonLight.shadow.camera.left=-42;moonLight.shadow.camera.right=42;
moonLight.shadow.camera.top=42;moonLight.shadow.camera.bottom=-42;
moonLight.shadow.camera.far=140;moonLight.shadow.bias=-.0006;
scene.add(moonLight);
[[ -24,-24,0xffb35e],[24,-24,0x5ec8ff],[-24,24,0x5ec8ff],[24,24,0xffb35e]].forEach(([x,z,c])=>{
  const p=new THREE.PointLight(c,55,44,1.9);p.position.set(x,7.5,z);scene.add(p);});

const floor=new THREE.Mesh(new THREE.PlaneGeometry(ARENA,ARENA),
  new THREE.MeshStandardMaterial({map:floorTex,bumpMap:floorTex,bumpScale:.6,roughness:.62,metalness:.22}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const outer=new THREE.Mesh(new THREE.CircleGeometry(190,40),
  new THREE.MeshStandardMaterial({color:0x8a7a5e,roughness:1}));
outer.rotation.x=-Math.PI/2;outer.position.y=-.06;scene.add(outer);

/* night sky: stars, moon, distant skyline */
{const n=900,pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,e=Math.random()*.95+.06,r=210;
  pos[i*3]=Math.cos(a)*Math.cos(e)*r;pos[i*3+1]=Math.sin(e)*r;pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const starPts=new THREE.Points(geo,new THREE.PointsMaterial({color:0xdfe9ff,size:1.5,sizeAttenuation:false,fog:false}));starPts.visible=false;scene.add(starPts);
 const moon=new THREE.Mesh(new THREE.CircleGeometry(11,40),
   new THREE.MeshBasicMaterial({color:0xf6ecd2,fog:false}));
 moon.position.set(-120,105,-160);moon.lookAt(0,0,0);moon.visible=false;scene.add(moon);
 const glow=new THREE.Mesh(new THREE.CircleGeometry(17,40),
   new THREE.MeshBasicMaterial({color:0xf6ecd2,transparent:true,opacity:.16,fog:false}));
 glow.position.copy(moon.position).multiplyScalar(.995);glow.lookAt(0,0,0);glow.visible=false;scene.add(glow);
 const cityMat=new THREE.MeshStandardMaterial({color:0x93a7ba,roughness:1});
 const winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
 for(let i=0;i<34;i++){const a=i/34*Math.PI*2+rand(-.04,.04),r=rand(96,132),h=rand(10,38),w=rand(7,15);
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),cityMat);
  b.position.set(Math.cos(a)*r,h/2-1,Math.sin(a)*r);scene.add(b);
  for(let k=0;k<3;k++){const win=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.2),winMat);
   const fa=a+Math.PI;win.position.set(Math.cos(a)*(r-w/2-.06)+rand(-w/3,w/3),
     rand(3,h-2),Math.sin(a)*(r-w/2-.06)+rand(-w/3,w/3));
   win.rotation.y=-fa+Math.PI/2;scene.add(win);}}}

[[-24,-24],[24,-24],[-24,24],[24,24]].forEach(([x,z])=>{
  const cone=new THREE.Mesh(new THREE.ConeGeometry(7,7.4,24,1,true),
    new THREE.MeshBasicMaterial({color:0xffd98a,transparent:true,opacity:.055,
      side:THREE.DoubleSide,depthWrite:false}));
  cone.position.set(x,3.8,z);cone.visible=false;scene.add(cone);});
/* arena walls + cover */
const wallMeshes=[];const arenaGroup=new THREE.Group();scene.add(arenaGroup);
function buildCover(){
[[-18,-18],[18,-18],[-18,18],[18,18],[-10,0],[10,0],[0,-20],[0,20]].forEach(([x,z])=>{
  addCrate(x,z,1.9);addCrate(x+1.6,z+.8,1.35);addCrate(x,z,1.3,1.9);});
[[-14,-8,0],[14,8,0],[-8,14,Math.PI/2],[8,-14,Math.PI/2],[0,-10,0],[0,10,0]].forEach(
  ([x,z,r])=>addBarrier(x,z,r));
}
function buildWalls(){const geo=new THREE.BoxGeometry(CELL,5.2,CELL);
 const matA=new THREE.MeshStandardMaterial({map:wallTexA,bumpMap:wallTexA,bumpScale:.55,roughness:.74,metalness:.3,color:selMap.theme.wall});
 const matB=new THREE.MeshStandardMaterial({map:wallTexB,bumpMap:wallTexB,bumpScale:.55,roughness:.74,metalness:.3,color:selMap.theme.wall});
 const trimGeo=new THREE.BoxGeometry(CELL+.06,.16,CELL+.06);
 const trimMat=new THREE.MeshBasicMaterial({color:0xffc93c});
 for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++)if(MAP[y][x]==='1'){
  const m=new THREE.Mesh(geo,(x+y)%2?matA:matB);
  m.position.set(c2w(x),2.6,c2w(y));m.castShadow=m.receiveShadow=true;
  arenaGroup.add(m);wallMeshes.push(m);
  if(x===0||y===0||x===GRID-1||y===GRID-1){
    const t=new THREE.Mesh(trimGeo,trimMat);t.position.set(c2w(x),5.28,c2w(y));arenaGroup.add(t);}}buildCover();}

const crateMat=new THREE.MeshStandardMaterial({map:crateTex,bumpMap:crateTex,bumpScale:.5,roughness:.82,metalness:.18});
const barrierMat=new THREE.MeshStandardMaterial({map:crateTex,bumpMap:crateTex,bumpScale:.4,color:0xb8bcc2,roughness:.85,metalness:.12});
function addCrate(x,z,s,y){const m=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),crateMat);
  m.position.set(x,(y||0)+s/2,z);m.castShadow=m.receiveShadow=true;arenaGroup.add(m);wallMeshes.push(m);return m;}
function addBarrier(x,z,rot){const m=new THREE.Mesh(new THREE.BoxGeometry(3.4,1.25,.55),barrierMat);
  m.position.set(x,.63,z);m.rotation.y=rot;m.castShadow=m.receiveShadow=true;arenaGroup.add(m);wallMeshes.push(m);
  const stripe=new THREE.Mesh(new THREE.BoxGeometry(3.42,.16,.57),
    new THREE.MeshBasicMaterial({color:0xffc93c}));
  stripe.position.set(x,1.18,z);stripe.rotation.y=rot;arenaGroup.add(stripe);}
buildWalls();
/* light poles */
[[-24,-24],[24,-24],[-24,24],[24,24]].forEach(([x,z])=>{
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,7.4,8),
    new THREE.MeshStandardMaterial({color:0x232838,roughness:.6,metalness:.6}));
  pole.position.set(x,3.7,z);pole.castShadow=true;scene.add(pole);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.9,.22,.5),
    new THREE.MeshBasicMaterial({color:0xffe2a0}));
  head.position.set(x,7.45,z);scene.add(head);});
const rainGeo=new THREE.BufferGeometry();
{const n=900,rp=new Float32Array(n*3);
 for(let i=0;i<n;i++){rp[i*3]=rand(-34,34);rp[i*3+1]=rand(0,22);rp[i*3+2]=rand(-34,34);}
 rainGeo.setAttribute('position',new THREE.BufferAttribute(rp,3));}
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial(
 {color:0x9fd8ff,size:.14,transparent:true,opacity:.55}));
rain.visible=false;scene.add(rain);
function applyMap(){
  MAP=selMap.layout;
  while(arenaGroup.children.length)arenaGroup.remove(arenaGroup.children[0]);
  wallMeshes.length=0;buildWalls();buildProps(selMap.theme.props);
  const th=selMap.theme;
  rain.visible=false;
  scene.fog.color.set(th.fog);scene.background.set(th.sky);
  hemiLight.color.set(th.hemi);hemiLight.groundColor.set(th.ground);
  hemiLight.intensity=th.hemiI;ambLight.intensity=.5;
  moonLight.color.set(th.sun);moonLight.intensity=th.sunI;
  floor.material.color.set(th.floor);outer.material.color.set(th.ground);
  floor.material.roughness=.62;floor.material.metalness=.2;}
function buildProps(kind){
  const trunkM=mat(0x5a4632,.95,0),leafM=mat(0x2e6a34,.9,0),
        rockM=mat(0x8a7a68,.95,0),tentM=mat(0x9a8a5e,.9,0),
        metalM=mat(0x6a7488,.45,.6),whiteM=mat(0xe8eef4,.6,.2);
  const spots=[[-24,-8],[24,8],[-8,-24],[8,24],[-24,16],[24,-16],[16,-24],[-16,24]];
  for(const[x,z]of spots){
    if(solidAt(x,z,1))continue;
    if(kind==='trees'){
      const tr=new THREE.Mesh(new THREE.CylinderGeometry(.22,.34,3.4,7),trunkM);
      tr.position.set(x,1.7,z);tr.castShadow=true;arenaGroup.add(tr);
      for(let i=0;i<3;i++){const c=new THREE.Mesh(
        new THREE.ConeGeometry(2.1-i*.45,2.6,9),leafM);
        c.position.set(x,3.6+i*1.25,z);c.castShadow=true;arenaGroup.add(c);}}
    else if(kind==='tents'){
      const t=new THREE.Mesh(new THREE.ConeGeometry(2.3,2.2,4),tentM);
      t.position.set(x,1.1,z);t.rotation.y=.78;t.castShadow=true;arenaGroup.add(t);
      const r=new THREE.Mesh(new THREE.DodecahedronGeometry(1.1),rockM);
      r.position.set(x+2.6,.7,z+1);r.castShadow=true;arenaGroup.add(r);}
    else if(kind==='radar'){
      const p=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,4.6,8),metalM);
      p.position.set(x,2.3,z);p.castShadow=true;arenaGroup.add(p);
      const dish=new THREE.Mesh(new THREE.SphereGeometry(1.5,14,8,0,Math.PI*2,0,1.1),whiteM);
      dish.position.set(x,4.9,z);dish.rotation.x=2.4;arenaGroup.add(dish);}
    else if(kind==='towers'){
      const tank=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,2.6,12),metalM);
      tank.position.set(x,4.4,z);tank.castShadow=true;arenaGroup.add(tank);
      for(const[dx,dz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){
        const leg=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,3.4,6),metalM);
        leg.position.set(x+dx,1.7,z+dz);arenaGroup.add(leg);}}
    else{addCrate(x,z,2);addCrate(x+1.7,z+.6,1.4);}}}
/* hot-zone ring */
const zoneRing=new THREE.Mesh(new THREE.RingGeometry(7.6,8.4,48),
  new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.85,side:THREE.DoubleSide}));
zoneRing.rotation.x=-Math.PI/2;zoneRing.position.y=.05;zoneRing.visible=false;scene.add(zoneRing);
const zoneBeam=new THREE.Mesh(new THREE.CylinderGeometry(8,8,9,40,1,true),
  new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}));
zoneBeam.position.y=4.5;zoneBeam.visible=false;scene.add(zoneBeam);

/* ---------------- characters ---------------- */
function mat(color,rough,metal){return new THREE.MeshStandardMaterial(
  {color,roughness:rough??.75,metalness:metal??.15});}
const camoTex=canvasTex(256,(g,s)=>{g.fillStyle='#39413a';g.fillRect(0,0,s,s);
  const cols=['#46503f','#2c352c','#55604a','#22291f','#6a7057','#313b33'];
  for(let i=0;i<150;i++){g.fillStyle=cols[i%cols.length];
    g.beginPath();g.ellipse(Math.random()*s,Math.random()*s,rand(12,46),rand(7,24),rand(0,3),0,7);g.fill();}
  for(let i=0;i<1400;i++){g.fillStyle='rgba(230,235,220,.06)';
    g.fillRect(Math.random()*s,Math.random()*s,2,2);}
  for(let i=0;i<40;i++){g.strokeStyle='rgba(20,26,20,.25)';g.lineWidth=1;
    const x=Math.random()*s,y=Math.random()*s;g.beginPath();g.moveTo(x,y);
    g.lineTo(x+rand(-30,30),y+rand(-30,30));g.stroke();}});
const wornMetalTex=canvasTex(256,(g,s)=>{g.fillStyle='#3a4048';g.fillRect(0,0,s,s);
  for(let i=0;i<2200;i++){g.fillStyle='rgba(205,218,235,'+(Math.random()*.16)+')';
    g.fillRect(Math.random()*s,Math.random()*s,rand(1,8),1);}
  for(let i=0;i<34;i++){g.strokeStyle='rgba(195,210,232,.3)';g.lineWidth=1;
    const x=Math.random()*s,y=Math.random()*s;g.beginPath();g.moveTo(x,y);
    g.lineTo(x+rand(-56,56),y+rand(-9,9));g.stroke();}
  for(let i=0;i<14;i++){const x=Math.random()*s,y=Math.random()*s,r=rand(8,32);
    const gr=g.createRadialGradient(x,y,1,x,y,r);
    gr.addColorStop(0,'rgba(125,78,42,.32)');gr.addColorStop(1,'rgba(125,78,42,0)');
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
/* ---- model builder: detailed low-poly parts merged per material ----
   One mesh per material per body segment: soldier/rifle silhouettes with
   shaped geometry (capsules, tapered cylinders, spheres) at a draw-call
   count a 3GB phone can hold at 60fps. Front of character faces -Z. */
const _pm=new THREE.Matrix4(),_pq=new THREE.Quaternion(),
      _pe=new THREE.Euler(),_pv=new THREE.Vector3(),_ps=new THREE.Vector3();
class Parts{
  constructor(){this.list=[];}
  add(geo,material,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy,sz){
    const g=geo.index?geo.toNonIndexed():geo.clone();
    _pe.set(rx,ry,rz);_pq.setFromEuler(_pe);
    _pv.set(x,y,z);_ps.set(sx,sy===undefined?sx:sy,sz===undefined?sx:sz);
    _pm.compose(_pv,_pq,_ps);g.applyMatrix4(_pm);
    this.list.push({g,material});return this;}
  build(parent){
    const byMat=new Map();
    for(const p of this.list){
      if(!byMat.has(p.material))byMat.set(p.material,[]);
      byMat.get(p.material).push(p.g);}
    for(const[material,geos]of byMat){
      let total=0;for(const g of geos)total+=g.attributes.position.count;
      const pos=new Float32Array(total*3),nor=new Float32Array(total*3),
            uv=new Float32Array(total*2);let o=0;
      for(const g of geos){
        pos.set(g.attributes.position.array,o*3);
        nor.set(g.attributes.normal.array,o*3);
        if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);
        o+=g.attributes.position.count;g.dispose();}
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
      geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      const mesh=new THREE.Mesh(geo,material);
      mesh.castShadow=true;parent.add(mesh);}
    this.list.length=0;return parent;}
}
const SPH=(r,w=16,h=12)=>new THREE.SphereGeometry(r,w,h);
const CYL=(rt,rb,h,s=14)=>new THREE.CylinderGeometry(rt,rb,h,s);
const CAP=(r,len)=>new THREE.CapsuleGeometry(r,len,4,12);
const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
const TOR=(r,t,arc)=>new THREE.TorusGeometry(r,t,8,28,arc);

/* ---- gun model: receiver, rail, vented handguard, barrel, muzzle brake,
        curved mag, grip, stock, red-dot/scope. Origin at grip top, -Z fwd. */
function buildGunModel(type,M){
  const g=new THREE.Group(),p=new Parts();
  let muzzleZ=-.92;
  if(type==='pistol'||type==='dual'){
    p.add(BX(.052,.075,.3),M.gun,0,.01,-.13);                 /* slide */
    p.add(BX(.046,.05,.26),M.gunDark,0,-.045,-.11);          /* frame */
    p.add(CYL(.016,.016,.05,10),M.gunDark,0,.015,-.3,Math.PI/2); /* barrel */
    p.add(BX(.012,.03,.012),M.gunDark,0,.065,-.26);          /* front sight */
    p.add(BX(.04,.035,.07),M.gunDark,0,.06,-.02);            /* rear sight */
    p.add(BX(.05,.17,.075),M.grip,0,-.14,.015,.32);          /* grip */
    p.add(BX(.054,.02,.08),M.accent,0,-.225,.045,.32);       /* mag base */
    p.add(TOR(.045,.008,Math.PI),M.gunDark,0,-.075,-.1,0,Math.PI/2,Math.PI);
    p.add(BX(.056,.012,.2),M.accent,0,-.02,-.16);            /* trim line */
    muzzleZ=-.34;
  }else{
    const L=type==='sniper'?1.06:type==='smg'?.68:type==='shotgun'?.86:.9;
    const hgZ=-.34-(L-.9)*.4;                                  /* handguard centre */
    p.add(BX(.075,.115,.42),M.gun,0,0,-.04);                  /* receiver */
    p.add(CYL(.037,.037,.42,12),M.gun,0,.045,-.04,Math.PI/2,0,0,.82,1,1);
    p.add(BX(.06,.07,.2),M.gunDark,0,-.075,-.02,.12);         /* lower / magwell */
    p.add(BX(.045,.022,L*.72),M.gunDark,0,.082,-L*.3);        /* top rail */
    for(let i=0;i<9;i++)p.add(BX(.05,.014,.018),M.gun,0,.098,.02-i*L*.075);
    /* vented handguard */
    p.add(CYL(.05,.053,L*.4,14),M.gun,0,.012,hgZ,Math.PI/2,0,0,.8,1,1.02);
    for(let i=0;i<5;i++){const vz=hgZ+L*.15-i*L*.075;
      p.add(BX(.012,.02,.045),M.gunDark,.041,.012,vz);
      p.add(BX(.012,.02,.045),M.gunDark,-.041,.012,vz);
      p.add(BX(.03,.012,.04),M.gunDark,0,.058,vz);}
    p.add(CYL(.015,.015,L*.3,10),M.gunDark,0,.02,-L+.06,Math.PI/2); /* barrel */
    if(type==='smg'){                                          /* suppressor */
      p.add(CYL(.032,.032,.2,14),M.gunDark,0,.02,-L-.02,Math.PI/2);
      p.add(TOR(.033,.006),M.accent,0,.02,-L+.06);
      muzzleZ=-L-.13;
    }else{                                                     /* muzzle brake */
      p.add(CYL(.026,.026,.1,12),M.gunDark,0,.02,-L-.02,Math.PI/2);
      for(let i=0;i<3;i++)p.add(BX(.056,.018,.014),M.gun,0,.02,-L+.005-i*.03);
      muzzleZ=-L-.08;}
    p.add(BX(.05,.07,.06),M.gunDark,0,.045,hgZ-L*.2);          /* gas block */
    p.add(BX(.014,.055,.014),M.gunDark,0,.1,hgZ-L*.2);         /* front post */
    p.add(TOR(.026,.006),M.gunDark,0,.115,hgZ-L*.2);
    /* curved magazine (3 angled segments) */
    if(type==='shotgun'){
      p.add(CYL(.024,.024,L*.42,12),M.gunDark,0,-.045,hgZ,Math.PI/2); /* tube */
      p.add(CYL(.052,.055,.2,14),M.grip,0,-.02,hgZ-.06,Math.PI/2,0,0,.85,1,1);
      for(let i=0;i<4;i++)p.add(TOR(.054,.006),M.gunDark,0,-.02,hgZ-.13+i*.045);
    }else{
      p.add(BX(.052,.14,.085),M.grip,0,-.15,-.13,.18);
      p.add(BX(.05,.13,.08),M.grip,0,-.25,-.165,.38);
      p.add(BX(.052,.05,.085),M.accent,0,-.325,-.2,.5);}
    p.add(BX(.055,.16,.07),M.grip,0,-.14,.1,.42);              /* pistol grip */
    p.add(TOR(.05,.008,Math.PI),M.gunDark,0,-.085,-.01,0,Math.PI/2,Math.PI);
    p.add(BX(.012,.05,.012),M.gunDark,0,-.085,-.02,.3);        /* trigger */
    /* stock */
    p.add(CYL(.026,.026,.2,10),M.gunDark,0,.03,.26,Math.PI/2);
    p.add(BX(.06,.1,.24),M.gun,0,-.015,.36,-.05);
    p.add(BX(.065,.16,.04),M.grip,0,-.03,.49,-.05);            /* butt pad */
    p.add(BX(.064,.035,.16),M.grip,0,.045,.34);                /* cheek riser */
    /* details: charging handle, ejection port, selector, pins, foregrip */
    p.add(BX(.09,.018,.04),M.gunDark,0,.055,.19);
    p.add(BX(.006,.035,.11),M.accent,.04,.02,-.06);
    p.add(CYL(.014,.014,.02,10),M.accent,.045,-.03,.06,0,0,Math.PI/2);
    p.add(CYL(.011,.011,.018,8),M.gunDark,.042,.01,.12,0,0,Math.PI/2);
    p.add(CYL(.02,.026,.13,10),M.grip,0,-.1,hgZ-.05,.35);
    p.add(BX(.078,.014,.3),M.accent,0,-.052,-.3);              /* skin trim */
    /* optic */
    if(type==='sniper'){
      p.add(BX(.05,.05,.2),M.gunDark,0,.1,-.08);
      p.add(CYL(.034,.038,.3,16),M.gun,0,.155,-.08,Math.PI/2);
      p.add(CYL(.045,.034,.07,16),M.gun,0,.155,-.25,Math.PI/2);
      p.add(CYL(.04,.04,.008,16),M.glass,0,.155,-.29,Math.PI/2);
      p.add(CYL(.02,.02,.045,10),M.gunDark,0,.2,-.08);
      p.add(CYL(.02,.02,.045,10),M.gunDark,.045,.155,-.08,0,0,Math.PI/2);
      for(const sx of[-1,1])p.add(CYL(.008,.008,.3,8),M.gunDark,
        sx*.07,-.18,hgZ-.1,.25,0,sx*.5);                      /* bipod */
    }else{
      p.add(BX(.045,.045,.09),M.gunDark,0,.105,-.1);
      p.add(CYL(.034,.034,.085,16),M.gun,0,.15,-.1,Math.PI/2);
      p.add(TOR(.035,.007),M.gunDark,0,.15,-.145);
      p.add(CYL(.029,.029,.006,16),M.glass,0,.15,-.142,Math.PI/2);
      p.add(CYL(.013,.013,.03,10),M.accent,0,.19,-.1);}
  }
  p.build(g);
  g.userData.muzzleZ=muzzleZ;
  return g;}

/* ---- operator: tapered torso, rounded helmet+visor+mask, segmented limbs
        with elbow/knee pivots, vest pouches, backpack. ~2.0 units tall. */
function buildOperator(color,teamColor){
  const g=new THREE.Group();
  const suit=new THREE.MeshStandardMaterial({map:camoTex,bumpMap:camoTex,
        bumpScale:.3,color:0xd8ded2,roughness:.92,metalness:.05}),
    vest=mat(0x272d28,.95,.05),dark=mat(0x171a1e,.82,.18),
    armor=mat(color,.48,.3),skin=mat(0xb98a64,.68,0),
    bootM=mat(0x201d19,.9,.05),
    trim=new THREE.MeshBasicMaterial({color:teamColor}),
    visorM=new THREE.MeshStandardMaterial({color:0x0a0f16,roughness:.14,
        metalness:.7,emissive:teamColor,emissiveIntensity:.07});
  /* torso group pivots at hips so lean animation carries head/arms/rifle */
  const torso=new THREE.Group();torso.position.y=.96;g.add(torso);
  {const p=new Parts();
   p.add(CYL(.21,.175,.3,14),suit,0,.03,0,0,0,0,1,1,.7);       /* pelvis */
   p.add(CYL(.265,.19,.62,16),suit,0,.38,0,0,0,0,1,1,.68);       /* tapered chest */
   p.add(SPH(.265,16,12),suit,0,.66,0,0,0,0,1.22,.5,.7);        /* shoulders */
   p.add(CYL(.245,.215,.1,14),dark,0,.13,0,0,0,0,1,1,.72);      /* belt */
   for(let i=0;i<5;i++){const a=-.7+i*.35;                      /* belt pouches */
     p.add(BX(.09,.11,.05),vest,Math.sin(a)*.23,.13,-Math.cos(a)*.17,0,-a,0);}
   /* plate carrier: curved front + back shells */
   p.add(new THREE.CylinderGeometry(.29,.235,.52,16,1,true,Math.PI-.98,1.96),
     vest,0,.42,0,0,0,0,1,1,.7);
   p.add(new THREE.CylinderGeometry(.29,.235,.52,16,1,true,-.85,1.7),
     vest,0,.42,0,0,0,0,1,1,.7);
   p.add(BX(.3,.07,.045),dark,0,.63,-.2,.18);                   /* chest strap */
   p.add(BX(.11,.055,.012),armor,-.13,.56,-.225,.15);           /* ID patch */
   p.add(BX(.05,.05,.012),trim,.14,.56,-.225,.15);              /* team patch */
   [-.17,0,.17].forEach(x=>{                                    /* mag pouches */
     p.add(BX(.13,.2,.07),vest,x,.3,-.215,.06);
     p.add(BX(.135,.045,.075),dark,x,.395,-.218,.06);});
   p.add(BX(.34,.09,.06),vest,0,.16,-.2,.05);                   /* admin pouch */
   /* backpack + antenna + team light */
   p.add(CAP(.19,.3),vest,0,.42,.26,0,0,0,1.05,1,.62);
   p.add(BX(.3,.16,.07),dark,0,.2,.3);
   p.add(BX(.16,.035,.015),trim,0,.58,.37);
   p.add(CYL(.006,.009,.55,6),dark,.2,.85,.28,0,0,-.1);
   p.add(SPH(.018,8,6),trim,.23,1.12,.28);
   p.add(TOR(.17,.045),dark,0,.72,0,Math.PI/2,0,0,1,1,1);       /* collar */
   p.build(torso);}
  /* head: skull, helmet shell, visor, mask, ear cups, NVG */
  const head=new THREE.Group();head.position.set(0,.8,0);torso.add(head);
  {const p=new Parts();
   p.add(CYL(.075,.09,.16,12),skin,0,-.14,0);                   /* neck */
   p.add(SPH(.165,18,14),skin,0,0,0,0,0,0,.88,1.06,.94);        /* skull */
   p.add(SPH(.155,16,12),dark,0,-.075,-.028,0,0,0,.9,.78,.92);  /* face mask */
   p.add(BX(.13,.05,.05),dark,0,-.13,-.12,.3);                  /* mask vent */
   p.add(SPH(.17,18,12),visorM,0,.03,-.062,0,0,0,1.02,.58,.92);/* visor */
   p.add(new THREE.SphereGeometry(.205,20,14,0,Math.PI*2,0,1.52),
     vest,0,.075,.012,0,0,0,.98,.9,1.04);                       /* helmet shell */
   p.add(TOR(.198,.02),dark,0,.085,.01,Math.PI/2,0,0,.98,1.04,1);/* helmet rim */
   p.add(BX(.05,.035,.3),armor,0,.225,.01);                     /* helmet stripe */
   p.add(BX(.1,.05,.07),dark,0,.16,-.17,.35);                   /* NVG mount */
   p.add(CYL(.032,.036,.13,12),dark,-.045,.21,-.13,1.15);       /* NVG tubes up */
   p.add(CYL(.032,.036,.13,12),dark,.045,.21,-.13,1.15);
   p.add(CYL(.026,.026,.01,12),visorM,-.045,.265,-.165,1.15);
   p.add(CYL(.026,.026,.01,12),visorM,.045,.265,-.165,1.15);
   for(const sx of[-1,1]){
     p.add(CYL(.075,.075,.05,14),dark,sx*.165,-.02,0,0,0,Math.PI/2); /* ear cup */
     p.add(BX(.03,.05,.16),dark,sx*.19,.1,0);                   /* side rail */
     p.add(BX(.012,.09,.05),trim,sx*.215,-.02,0);}
   p.add(CYL(.008,.008,.16,6),dark,.17,-.14,-.06,.7,0,.5);      /* mic boom */
   p.add(SPH(.02,8,6),dark,.1,-.18,-.13);
   p.build(head);}
  /* arms: shoulder pivot -> upper arm -> elbow pivot -> forearm + glove */
  function arm(side){
    const pivot=new THREE.Group();pivot.position.set(side*.345,.6,0);
    torso.add(pivot);
    const p=new Parts();
    p.add(SPH(.13,16,12),vest,side*.03,.02,0,0,0,0,1,.82,1);   /* shoulder pad */
    p.add(TOR(.13,.014,Math.PI),armor,side*.05,.05,0,0,Math.PI/2,side>0?0:Math.PI);
    p.add(CAP(.088,.2),suit,side*.015,-.18,0);                  /* upper arm */
    p.add(CYL(.094,.094,.028,14),trim,side*.015,-.13,0);        /* armband */
    p.add(SPH(.085,12,10),dark,0,-.36,0);                       /* elbow pad */
    p.build(pivot);
    const elbow=new THREE.Group();elbow.position.set(0,-.37,0);
    pivot.add(elbow);
    const q=new Parts();
    q.add(CAP(.074,.19),suit,0,-.16,0);                         /* forearm */
    q.add(CYL(.088,.095,.12,12),dark,0,-.24,0);                 /* wrist guard */
    q.add(SPH(.082,14,10),dark,0,-.37,-.01,0,0,0,.92,1.12,1.05);/* glove */
    for(let i=0;i<4;i++)                                        /* fingers curled */
      q.add(CAP(.02,.045),dark,-.045+i*.03,-.43,-.055,1.15);
    q.add(CAP(.022,.05),dark,side*.07,-.39,-.04,.8,0,side*-.7); /* thumb */
    q.build(elbow);
    return{pivot,elbow};}
  const aL=arm(-1),aR=arm(1);
  /* legs: hip pivot -> thigh -> knee pivot -> shin + boot */
  function leg(side){
    const pivot=new THREE.Group();pivot.position.set(side*.165,.96,0);
    g.add(pivot);
    const p=new Parts();
    p.add(CAP(.122,.26),suit,0,-.22,0,0,0,0,.95,1,1.02);        /* thigh */
    p.add(BX(.13,.17,.05),vest,side*.1,-.24,-.08,0,side*.5,0);  /* thigh pouch */
    p.add(BX(.13,.02,.015),trim,0,-.1,-.125);                   /* thigh trim */
    p.build(pivot);
    const knee=new THREE.Group();knee.position.set(0,-.46,0);
    pivot.add(knee);
    const q=new Parts();
    q.add(SPH(.115,14,10),dark,0,0,-.055,0,0,0,1,.95,.62);      /* knee pad */
    q.add(CAP(.096,.25),suit,0,-.21,.01);                       /* shin */
    q.add(CYL(.115,.1,.16,12),vest,0,-.34,.01);                 /* shin guard */
    q.add(BX(.15,.11,.3),bootM,0,-.455,-.045);                  /* boot */
    q.add(SPH(.075,12,8),bootM,0,-.47,-.19,0,0,0,.98,.72,1);    /* toe */
    q.add(BX(.16,.035,.34),dark,0,-.5,-.05);                    /* sole */
    q.build(knee);
    return{pivot,knee};}
  const lL=leg(-1),lR=leg(1);
  /* held rifle, hands posed onto grip + handguard */
  const gunMats={gun:new THREE.MeshStandardMaterial({map:wornMetalTex,
        bumpMap:wornMetalTex,bumpScale:.2,color:0x9aa4b4,roughness:.45,metalness:.65}),
    gunDark:mat(0x22262c,.5,.55),grip:mat(0x1b1e22,.85,.1),accent:armor,
    glass:visorM};
  const rifle=buildGunModel('ar',gunMats);
  rifle.scale.setScalar(1.08);
  rifle.position.set(.07,.4,-.34);rifle.rotation.set(.1,.34,-.14);
  torso.add(rifle);
  aR.pivot.rotation.set(.62,0,-.18);aR.elbow.rotation.x=.72;
  aL.pivot.rotation.set(.88,0,.42);aL.elbow.rotation.x=.5;
  g.userData={legL:lL.pivot,legR:lR.pivot,kneeL:lL.knee,kneeR:lR.knee,
    armL:aL.pivot,armR:aR.pivot,elbowL:aL.elbow,elbowR:aR.elbow,
    head,torso,rifle};
  return g;}
function nameplate(name,color){
  const c=document.createElement('canvas');c.width=256;c.height=72;
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const spr=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:true}));
  spr.scale.set(2.5,.7,1);spr.position.y=2.42;
  spr.userData.draw=hp=>{const g=c.getContext('2d');g.clearRect(0,0,256,72);
    g.font='900 30px system-ui';g.textAlign='center';
    g.shadowColor='#000';g.shadowBlur=6;g.fillStyle='#fff';g.fillText(name,128,32);
    g.shadowBlur=0;g.fillStyle='rgba(0,0,0,.65)';g.fillRect(38,44,180,13);
    g.fillStyle=color;g.fillRect(40,46,176*clamp(hp,0,100)/100,9);
    tex.needsUpdate=true;};
  spr.userData.draw(100);return spr;}

/* lobby preview operator */
let previewOp=buildOperator(selOp.color,selOp.color);
previewOp.position.set(0,0,0);scene.add(previewOp);
const podium=new THREE.Mesh(new THREE.CylinderGeometry(1.7,2,.28,36),
  mat(0x1a2033,.55,.4));
podium.position.y=-.14;podium.receiveShadow=true;scene.add(podium);
const podiumRing=new THREE.Mesh(new THREE.TorusGeometry(1.78,.045,10,48),
  new THREE.MeshBasicMaterial({color:0xffc93c}));
podiumRing.rotation.x=Math.PI/2;podiumRing.position.y=.02;scene.add(podiumRing);
function setPreviewOp(){scene.remove(previewOp);
  previewOp=buildOperator(selOp.color,selOp.color);scene.add(previewOp);}

/* training range: dummies, paper targets, distance markers, workbench */
const rangeGroup=new THREE.Group();rangeGroup.visible=false;scene.add(rangeGroup);
const dummies=[];
{const plateMat=new THREE.MeshStandardMaterial({color:0x8a93a8,roughness:.4,metalness:.7});
 [10,20,30,40].forEach((dist,i)=>{
   const z=24-dist*.62,x=-14+i*9;
   const d=buildOperator(0xff8c2e,0xff8c2e);d.position.set(x,0,z);
   d.rotation.y=Math.PI;rangeGroup.add(d);
   const plate=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.08,24),plateMat);
   plate.rotation.x=Math.PI/2;plate.position.set(x+2.2,1.5,z);rangeGroup.add(plate);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.32,.035,8,28),
     new THREE.MeshBasicMaterial({color:0xff4444}));
   ring.position.set(x+2.2,1.5,z-.06);rangeGroup.add(ring);
   const c=document.createElement('canvas');c.width=256;c.height=96;
   const ctx2=c.getContext('2d');ctx2.fillStyle='rgba(5,8,16,.85)';
   ctx2.fillRect(0,0,256,96);ctx2.fillStyle='#ffd75e';
   ctx2.font='900 52px system-ui';ctx2.textAlign='center';
   ctx2.fillText(dist+'m',128,64);
   const tex=new THREE.CanvasTexture(c);
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.9),
     new THREE.MeshBasicMaterial({map:tex,transparent:true}));
   sign.position.set(x,3.1,z);rangeGroup.add(sign);
   dummies.push({x,z,mesh:d,hp:100,dist});});
 const bench=new THREE.Mesh(new THREE.BoxGeometry(4.4,1.05,1.2),crateMat);
 bench.position.set(0,.53,27);bench.castShadow=bench.receiveShadow=true;
 rangeGroup.add(bench);
 const benchTop=new THREE.Mesh(new THREE.BoxGeometry(4.6,.09,1.35),
   new THREE.MeshStandardMaterial({color:0x3a435f,roughness:.35,metalness:.75}));
 benchTop.position.set(0,1.1,27);rangeGroup.add(benchTop);}

/* ---------------- weapon viewmodel ---------------- */
const viewGun=new THREE.Group();camera.add(viewGun);
let muzzleTip=new THREE.Object3D();
function buildViewGun(gunId){
  while(viewGun.children.length)viewGun.remove(viewGun.children[0]);
  const skin=(SKINS.find(s=>s.id===SET.profile.skin)||SKINS[0]).color;
  const M={gun:new THREE.MeshStandardMaterial({map:wornMetalTex,
        bumpMap:wornMetalTex,bumpScale:.22,color:0xaab4c4,roughness:.42,metalness:.68}),
    gunDark:mat(0x22262c,.48,.58),grip:mat(0x1b1e22,.85,.1),
    accent:mat(skin,.35,.65),
    glass:new THREE.MeshStandardMaterial({color:0x12303e,roughness:.12,
        metalness:.4,emissive:0x2e7ea6,emissiveIntensity:.55})};
  const sleeve=new THREE.MeshStandardMaterial({map:camoTex,bumpMap:camoTex,
        bumpScale:.3,color:0xd8ded2,roughness:.92,metalness:.05});
  const g=new THREE.Group();
  let muzzleZ=-.95;
  function hands(foreZ){
    const p=new Parts();
    /* trigger hand + forearm sweeping in from bottom-right */
    p.add(SPH(.075,14,10),M.grip,.01,-.17,.1,0,0,0,.95,1.15,1.05);
    for(let i=0;i<4;i++)p.add(CAP(.018,.04),M.grip,-.04+i*.027,-.2,.055,1.2);
    p.add(CAP(.085,.3),sleeve,.13,-.34,.34,1.05,0,-.55);
    p.add(CYL(.095,.105,.13,12),M.gunDark,.075,-.26,.22,1.05,0,-.55);
    /* support hand under handguard + forearm from bottom-left */
    p.add(SPH(.072,14,10),M.grip,-.01,-.085,foreZ,0,0,0,1.05,.9,1.15);
    for(let i=0;i<4;i++)p.add(CAP(.017,.04),M.grip,-.055,-.06,foreZ-.045+i*.03,.4,0,1.25);
    p.add(CAP(.082,.32),sleeve,-.14,-.36,foreZ+.34,1.12,0,.6);
    p.add(CYL(.092,.102,.13,12),M.gunDark,-.08,-.27,foreZ+.2,1.12,0,.6);
    p.build(g);}
  if(gunId==='knife'){
    const p=new Parts();
    const bladeShape=new THREE.Shape();
    bladeShape.moveTo(0,0);bladeShape.lineTo(.045,.02);
    bladeShape.lineTo(.04,.3);bladeShape.quadraticCurveTo(.035,.4,0,.46);
    bladeShape.quadraticCurveTo(-.03,.34,-.028,.2);
    bladeShape.lineTo(-.02,0);bladeShape.closePath();
    const blade=new THREE.ExtrudeGeometry(bladeShape,{depth:.008,bevelEnabled:false});
    p.add(blade,new THREE.MeshStandardMaterial({color:0xc9d4e4,roughness:.22,
      metalness:.92}),0,-.02,-.12,-1.25,0,.12);
    p.add(CAP(.032,.13),M.grip,0,-.05,.02,Math.PI/2-.25);
    p.add(TOR(.042,.011),M.accent,0,-.1,.11);
    p.add(SPH(.07,14,10),M.grip,.01,-.09,.03,0,0,0,.95,1.1,1.05);
    p.add(CAP(.08,.28),sleeve,.12,-.3,.3,1.05,0,-.55);
    p.build(g);muzzleZ=-.5;
  }else if(gunId==='dual'){
    for(const sx of[-1,1]){
      const gun=buildGunModel('dual',M);
      gun.position.set(sx*.17,-.02,0);gun.rotation.y=sx*-.05;g.add(gun);
      const p=new Parts();
      p.add(SPH(.07,14,10),M.grip,sx*.17,-.16,.03,0,0,0,.95,1.15,1.05);
      p.add(CAP(.08,.3),sleeve,sx*.26,-.36,.34,1.05,0,sx*-.45);
      p.build(g);}
    muzzleZ=-.36;
  }else{
    const gun=buildGunModel(gunId,M);g.add(gun);
    muzzleZ=gun.userData.muzzleZ;
    hands(gunId==='pistol'?-.12:gunId==='smg'?-.36:-.44);
  }
  muzzleTip=new THREE.Object3D();
  muzzleTip.position.set(0,.02,muzzleZ);g.add(muzzleTip);
  const flash=new THREE.Mesh(new THREE.ConeGeometry(.085,.34,8),
    new THREE.MeshBasicMaterial({color:0xffcf5e,transparent:true,opacity:.95}));
  flash.rotation.x=-Math.PI/2;
  flash.position.set(0,.02,muzzleZ-.13);flash.visible=false;flash.name='flash';
  g.add(flash);
  viewGun.add(g);viewGun.userData.flash=flash;
  viewGun.position.set(.22,-.23,-.48);viewGun.scale.setScalar(1);
  viewGun.rotation.set(0,.05,0);}
const muzzleLight=new THREE.PointLight(0xffc93c,0,9,2);scene.add(muzzleLight);
const gunLight=new THREE.PointLight(0xfff0d8,2.6,3.2,1.6);
gunLight.position.set(.3,.25,-.2);camera.add(gunLight);

/* ---------------- fx pools ---------------- */
const tracers=[];
for(let i=0;i<28;i++){const geo=new THREE.BufferGeometry().setFromPoints(
  [new THREE.Vector3(),new THREE.Vector3()]);
  const line=new THREE.Line(geo,new THREE.LineBasicMaterial(
    {color:0xffe2a0,transparent:true,opacity:0}));
  line.frustumCulled=false;scene.add(line);tracers.push({line,t:0});}
let tracerIdx=0;
function tracer(from,to,color){const tr=tracers[tracerIdx++%tracers.length];
  const p=tr.line.geometry.attributes.position;
  p.setXYZ(0,from.x,from.y,from.z);p.setXYZ(1,to.x,to.y,to.z);p.needsUpdate=true;
  tr.line.material.color.set(color||0xffe2a0);tr.line.material.opacity=.95;tr.t=.13;}
const PMAX=700,pPos=new Float32Array(PMAX*3),pVel=new Float32Array(PMAX*3),
      pLife=new Float32Array(PMAX),pCol=new Float32Array(PMAX*3);
const pGeo=new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
const points=new THREE.Points(pGeo,new THREE.PointsMaterial(
  {vertexColors:true,size:.13,transparent:true,opacity:.95}));
points.frustumCulled=false;scene.add(points);
let pIdx=0;
const _c=new THREE.Color();
function burst(x,y,z,n,speed,color,up){_c.set(color||0xffc93c);
  for(let i=0;i<n;i++){const j=pIdx++%PMAX;
  pPos[j*3]=x;pPos[j*3+1]=y;pPos[j*3+2]=z;
  const a=Math.random()*Math.PI*2,e=rand(-.6,1)+(up||0);
  pVel[j*3]=Math.cos(a)*speed*rand(.3,1);pVel[j*3+1]=e*speed;pVel[j*3+2]=Math.sin(a)*speed*rand(.3,1);
  pCol[j*3]=_c.r*rand(.7,1.15);pCol[j*3+1]=_c.g*rand(.7,1.15);pCol[j*3+2]=_c.b*rand(.7,1.15);
  pLife[j]=rand(.25,.65);}
  pGeo.attributes.color.needsUpdate=true;}
/* shell casings, shockwave rings, fireballs: small pooled VFX */
const casings=[];
for(let i=0;i<26;i++){const m=new THREE.Mesh(
  new THREE.CylinderGeometry(.016,.016,.07,6),
  new THREE.MeshBasicMaterial({color:0xe8b84a}));
  m.visible=false;scene.add(m);
  casings.push({m,vx:0,vy:0,vz:0,rx:0,rz:0,t:0});}
let casingIdx=0;
function ejectCasing(){const c=casings[casingIdx++%casings.length];
  _v1.set(.28,-.12,-.35).applyQuaternion(camera.quaternion).add(camera.position);
  c.m.position.copy(_v1);c.m.visible=true;c.t=1.1;
  _v2.set(rand(1.1,1.9),rand(1.6,2.4),rand(-.3,.5)).applyQuaternion(camera.quaternion);
  c.vx=_v2.x;c.vy=_v2.y;c.vz=_v2.z;c.rx=rand(9,17);c.rz=rand(7,14);}
const rings=[],fireballs=[];
for(let i=0;i<6;i++){const r=new THREE.Mesh(
  new THREE.RingGeometry(.8,1,40),
  new THREE.MeshBasicMaterial({color:0xffd75e,transparent:true,opacity:0,
    side:THREE.DoubleSide,depthWrite:false}));
  r.rotation.x=-Math.PI/2;r.visible=false;scene.add(r);rings.push({m:r,t:0});
  const f=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),
    new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:0,
      depthWrite:false}));
  f.visible=false;scene.add(f);fireballs.push({m:f,t:0});}
let ringIdx=0;
function explosion(x,y,z,big){const s=big?1.5:1;
  burst(x,y,z,60*s,7*s,0xff8c2e,.5);burst(x,y,z,34*s,4.5*s,0xffd75e,.7);
  burst(x,y+.4,z,22*s,2.4*s,0x555c66,1.1);
  const r=rings[ringIdx%rings.length],f=fireballs[ringIdx%fireballs.length];ringIdx++;
  r.m.position.set(x,.25,z);r.m.visible=true;r.t=.55;r.big=s;
  f.m.position.set(x,y,z);f.m.visible=true;f.t=.42;f.big=s;
  muzzleLight.position.set(x,y+1,z);muzzleLight.intensity=90*s;
  const d=Math.hypot(P.x-x,P.z-z);
  if(d<26)shake=Math.min(shake+(26-d)*.28,7);
  if(window.__nfBoom)window.__nfBoom(d);}
function updateFx(dt){
  for(const tr of tracers)if(tr.t>0){tr.t-=dt;tr.line.material.opacity=Math.max(0,tr.t/.13)*.95;}
  for(let j=0;j<PMAX;j++){if(pLife[j]<=0)continue;pLife[j]-=dt;
    pVel[j*3+1]-=7*dt;
    pPos[j*3]+=pVel[j*3]*dt;pPos[j*3+1]+=pVel[j*3+1]*dt;pPos[j*3+2]+=pVel[j*3+2]*dt;
    if(pLife[j]<=0)pPos[j*3+1]=-50;}
  pGeo.attributes.position.needsUpdate=true;
  for(const c of casings){if(c.t<=0)continue;c.t-=dt;
    c.vy-=11*dt;c.m.position.x+=c.vx*dt;c.m.position.y+=c.vy*dt;
    c.m.position.z+=c.vz*dt;c.m.rotation.x+=c.rx*dt;c.m.rotation.z+=c.rz*dt;
    if(c.m.position.y<.04){c.m.position.y=.04;c.vy*=-.38;c.vx*=.6;c.vz*=.6;}
    if(c.t<=0)c.m.visible=false;}
  for(const r of rings){if(r.t<=0)continue;r.t-=dt;
    const k=1-Math.max(r.t,0)/.55,sc=(1+k*11*(r.big||1));
    r.m.scale.set(sc,sc,sc);r.m.material.opacity=(1-k)*.75;
    if(r.t<=0)r.m.visible=false;}
  for(const f of fireballs){if(f.t<=0)continue;f.t-=dt;
    const k=1-Math.max(f.t,0)/.42,sc=(.6+k*3.4)*(f.big||1);
    f.m.scale.set(sc,sc*.85,sc);f.m.material.opacity=(1-k)*.9;
    f.m.material.color.setHSL(.07-k*.045,1,.55-k*.18);
    if(f.t<=0)f.m.visible=false;}
  if(muzzleLight.intensity>0)muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*320);}

/* explosive barrels: placed on verified open cells each match */
let barrels=[];
function placeBarrels(){for(const b of barrels)scene.remove(b.mesh);barrels=[];
  const cells=openCells().filter(([x,z])=>Math.abs(x)>5&&Math.abs(z)>5);
  for(let i=0;i<6&&cells.length;i++){
    const c=cells.splice((Math.random()*cells.length)|0,1)[0];
    const mesh=new THREE.Group();
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1.15,14),
      new THREE.MeshStandardMaterial({color:0xb03024,roughness:.5,metalness:.35}));
    body.position.y=.58;body.castShadow=true;mesh.add(body);
    const band=new THREE.Mesh(new THREE.CylinderGeometry(.44,.44,.16,14),
      new THREE.MeshStandardMaterial({color:0xffd75e,roughness:.4,metalness:.4}));
    band.position.y=.82;mesh.add(band);
    mesh.position.set(c[0],0,c[1]);scene.add(mesh);
    barrels.push({mesh,x:c[0],z:c[1],hp:40,dead:false});}}
function explodeBarrel(b){if(b.dead)return;b.dead=true;b.mesh.visible=false;
  explosion(b.x,.8,b.z,true);
  for(const o of bots){if(o.dead)continue;
    const d=Math.hypot(o.x-b.x,o.z-b.z);
    if(d<7){o.hp-=(7-d)*16;o.flash=.2;o.plate.userData.draw(o.hp);
      if(o.hp<=0&&!o.dead){if(o.ally){o.dead=2.5;o.hp=100;enemyScore++;}
        else killBot(o,'YOU');}}}
  const dp=Math.hypot(P.x-b.x,P.z-b.z);
  if(dp<6&&!P.dead)hurtPlayer((6-dp)*11,b);
  for(const o of barrels)if(o!==b&&!o.dead&&Math.hypot(o.x-b.x,o.z-b.z)<5)
    setTimeout(()=>explodeBarrel(o),160);}

/* ---------------- state ---------------- */
const P={x:0,z:24,y:1.68,vy:0,yaw:0,pitch:0,hp:100,shield:0,kills:0,deaths:0,cash:500,
 dead:0,slideT:0,crouch:false,skillCd:0,healCd:0,dashT:0,radarT:0,reloadT:0,fireCd:0,
 bob:0,streak:0,ads:false,gunIdx:0,loadout:[],grounded:true,recoil:0,swapT:0,
 vx:0,vz:0,slideDx:0,slideDz:0,landDip:0,spawnProt:0,sprinting:false};
let bots=[],playing=false,paused=false,countdown=0,matchT=0,teamScore=0,enemyScore=0,
    zoneScore=0,zoneEnemy=0,fps=60,shake=0,muzzleT=0;
const gun=()=>P.loadout[P.gunIdx];
function newLoadout(){return[{...selGun,ammo:selGun.mag,res:selGun.reserve},
  {...GUNS[4],ammo:GUNS[4].mag,res:GUNS[4].reserve}];}
const ALLY_NAMES=['JUNO','PIKE','ECHO'],ENEMY_NAMES=['VIPER','GHOST','RAZOR','HAVOC'];
const ALLY_COLORS=[0x4da3ff,0x37d67a,0x9b6bff],ENEMY_COLORS=[0xff5a5a,0xff8c2e,0xe03e6e,0xb03030];
function makeBot(name,ally,i){
  const color=ally?ALLY_COLORS[i%3]:ENEMY_COLORS[i%4];
  const team=ally?0x5ec8ff:0xff4444;
  const mesh=buildOperator(color,team);
  const plate=nameplate(name,ally?'#5ec8ff':'#ff5a5a');mesh.add(plate);
  scene.add(mesh);
  const s=safeSpawn(P.x,P.z);
  return{name,ally,mesh,plate,x:s[0],z:s[1],yaw:rand(0,6.28),hp:100,kills:0,dead:0,
    shootCd:rand(.8,1.6),burst:0,strafe:1,strafeT:0,path:null,pathI:0,repath:0,
    walkPhase:rand(0,6),flash:0,skillT:rand(4,10),op:['assault','recon','defense','support'][i%4],assists:0,dmgDealt:0,deaths:0,speed:rand(4.6,5.4),tx:0,tz:0,visYaw:0,crouchT:0,slideT:0,fallT:0,actT:rand(2,6)};}
function clearBots(){for(const b of bots)scene.remove(b.mesh);bots=[];}
function resetMatch(){
  const _ps=playerSpawn();
  Object.assign(P,{x:_ps[0],z:_ps[1],y:1.68,vy:0,yaw:.06,pitch:0,hp:100,shield:0,kills:0,deaths:0,
    cash:500,dead:0,healCharges:2,slideT:0,crouch:false,skillCd:0,healCd:0,dashT:0,radarT:0,reloadT:0,
    fireCd:0,streak:0,ads:false,gunIdx:0,loadout:newLoadout(),recoil:0,vx:0,vz:0,spawnProt:1.5});
  clearBots();
  ALLY_NAMES.forEach((n,i)=>bots.push(makeBot(n,true,i)));
  ENEMY_NAMES.forEach((n,i)=>bots.push(makeBot(n,false,i)));
  teamScore=enemyScore=zoneScore=zoneEnemy=0;matchT=0;countdown=3;
  placeBarrels();
  zoneRing.visible=zoneBeam.visible=selMode.id==='hotzone';
  rangeGroup.visible=selMode.id==='range';
  document.body.classList.toggle('range',selMode.id==='range');
  if(selMode.id==='range')P.loadout[1]={...GUNS.find(x=>x.id==='dual'),ammo:24,res:999};
  $('skillIcon').innerHTML=ICONS[selOp.icon];
  buildViewGun(gun().id);updateHUD();}
function banner(t){const b=$('banner');b.textContent=t;b.style.opacity=1;b.style.transform='scale(1)';
  clearTimeout(banner._t);banner._t=setTimeout(()=>b.style.opacity=0,1500);}
function feed(t){const f=$('killfeed'),d=document.createElement('div');d.textContent=t;
  f.prepend(d);while(f.children.length>4)f.lastChild.remove();
  setTimeout(()=>d.remove(),4200);}
const fmtT=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');
function updateHUD(){
  $('hptext').textContent=Math.max(0,Math.ceil(P.hp))+(P.shield>0?'  +'+Math.ceil(P.shield)+' SHIELD':'')+'  -  Lv.1';
  $('hpfill').style.width=Math.max(0,P.hp)+'%';
  $('hpfill').style.background=P.hp<32?'linear-gradient(90deg,#e03e3e,#ff8c5e)':'linear-gradient(90deg,#2fbf71,#aef29a)';
  $('shieldfill').style.width=Math.min(100,P.shield)+'%';
  const g=gun();if(g){$('ammo').innerHTML=(P.reloadT>0?'--':g.ammo)+' <small>/ '+g.res+'</small>';
    $('weaponName').textContent=g.name;}
  const score=selMode.id==='hotzone'?('ZONE '+Math.floor(zoneScore)+' - '+Math.floor(zoneEnemy))
    :(teamScore+' - '+enemyScore);
  $('teamInfo').innerHTML=score+'<br><span class="cash">$'+P.cash+'</span> &middot; '+fmtT(matchT)+
    '<br><span class="mode">'+selMode.name.toUpperCase()+'</span>';
  $('teamList').innerHTML=bots.filter(b=>b.ally).map(b=>
    b.name+' <span class="cash">$'+(400+b.kills*100)+'</span>').join('<br>');
  $('weaponCards').innerHTML=P.loadout.map((w,i)=>
    '<span class="wCard'+(i===P.gunIdx?' on':'')+'">'+w.short+
    ' <small>'+w.ammo+'/'+w.res+'</small></span>').join('');
  $('skillCd').textContent=P.skillCd>0?Math.ceil(P.skillCd)+'s':'READY';
  $('skillBtn').style.setProperty('--cdp',
    (P.skillCd>0?100-(P.skillCd/(P.skillCdMax||8))*100:100)+'%');
  $('healCd').textContent=(P.healCharges??2)+'x'+(P.healCd>0?' '+Math.ceil(P.healCd)+'s':'');
  $('scope').style.display=(P.ads&&g&&g.scope&&playing)?'block':'none';
  $('crosshair').style.display=(P.ads&&g&&g.scope)?'none':'block';}

/* ---------------- lobby UI ---------------- */
function renderCards(){
  const mc=$('modeCards');mc.innerHTML='';
  MODES.forEach(m=>{const b=document.createElement('button');
    b.className='modeCard'+(selMode===m?' sel':'')+(m.soon?' soon':'');
    b.innerHTML='<img src="'+m.art+'" alt=""><span class="shade"></span><span class="mt"><b>'+
      m.name+'</b><span>'+m.desc+'</span></span>';
    b.onclick=()=>{if(m.soon){sfx.uiBack();return;}selMode=m;renderCards();sfx.uiClick();};
    mc.appendChild(b);});
  const oc=$('opCards');oc.innerHTML='';
  OPERATORS.forEach(o=>{const b=document.createElement('button');
    b.className='opCard'+(selOp===o?' sel':'');
    b.innerHTML='<img src="'+o.art+'" alt=""><span class="shade"></span><span class="mt"><b>'+
      o.name+'</b><span>'+o.cls+'</span></span>';
    b.onclick=()=>{selOp=o;setPreviewOp();refreshOpModel();renderCards();sfx.uiClick();};
    oc.appendChild(b);});
  const gc=$('gunCards');gc.innerHTML='';
  GUNS.slice(0,4).forEach(gunDef=>{const b=document.createElement('button');
    b.className='gunCard'+(selGun===gunDef?' sel':'');
    b.innerHTML='<b>'+gunDef.name+'</b><span>'+gunDef.desc+'</span>';
    b.onclick=()=>{selGun=gunDef;renderCards();sfx.uiClick();};
    gc.appendChild(b);});
  const mapEl=$('mapCards');mapEl.innerHTML='';
  MAPS.forEach(mp=>{const b=document.createElement('button');
    b.className='modeCard'+(selMap===mp?' sel':'');
    b.innerHTML='<img src="'+mp.art+'" alt=""><span class="shade"></span><span class="mt"><b>'+
      mp.name+'</b><span>'+mp.desc+'</span></span>';
    b.onclick=()=>{selMap=mp;
      if(mp.id==='range')selMode=MODES.find(m=>m.id==='range');
      else if(selMode.id==='range')selMode=MODES[0];
      applyMap();renderCards();sfx.uiClick();};
    mapEl.appendChild(b);});
  $('opCls').textContent=selOp.cls;$('opName').textContent=selOp.name;
  $('opName').style.color=selOp.accent;
  $('opSkill').textContent=selOp.skill+' - '+selOp.desc.replace(/^Skill: [^.]*\. /,'');
  $('skillIcon').innerHTML=ICONS[selOp.icon];
  $('modeBigImg').src=selMap.art;
  $('modeBigName').textContent=selMode.name.replace(/ 4v4$/,'').toUpperCase();
  $('modeBigMap').textContent=selMap.name.toUpperCase();
  $('modeBigSub').textContent=(selMode.id==='range'?'Solo practice':
    selMode.id==='hotzone'?'4v4 - Hold the zone':
    selMode.id==='weapon'?'4v4 - Weapon Master':'4v4 - Team respawn arena')
    +' - '+(selOp.name)+' - '+selGun.short;}
renderCards();

/* lobby operator turntable: drag rotate 360, pinch zoom, tap pose, inertia */
const opRenderer=new THREE.WebGLRenderer({canvas:$('opCanvas'),alpha:true,antialias:true});
opRenderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
const opScene=new THREE.Scene();
const opCam=new THREE.PerspectiveCamera(34,1,.1,60);
opScene.add(new THREE.HemisphereLight(0xd8e8ff,0x4a3f30,2.1));
const opKey=new THREE.DirectionalLight(0xffe2a0,3.2);
opKey.position.set(3,5,4);opScene.add(opKey);
const opRim=new THREE.DirectionalLight(0x8fd0ff,1.9);
opRim.position.set(-4,3,-3);opScene.add(opRim);
let opModel=buildOperator(selOp.color,selOp.color);opModel.scale.setScalar(1.06);opScene.add(opModel);
const opPodium=new THREE.Mesh(new THREE.CylinderGeometry(.82,.96,.16,36),
  mat(0x141a2c,.5,.5));opPodium.position.y=-.09;opScene.add(opPodium);
const opRing=new THREE.Mesh(new THREE.TorusGeometry(.88,.025,10,48),
  new THREE.MeshBasicMaterial({color:0xffc93c}));
opRing.rotation.x=Math.PI/2;opRing.position.y=.02;opScene.add(opRing);
let opRot=Math.PI-.38,opVel=0,opZoom=4.9,opPoseT=0;
function refreshOpModel(){opScene.remove(opModel);
  opModel=buildOperator(selOp.color,selOp.color);opModel.scale.setScalar(1.06);opScene.add(opModel);}
{const cv2=$('opCanvas');let dragging=false,lastX=0,moved=0,pinchD=0;
 const pts=new Map();
 cv2.addEventListener('pointerdown',e=>{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   dragging=true;lastX=e.clientX;moved=0;opVel=0;cv2.setPointerCapture(e.pointerId);});
 cv2.addEventListener('pointermove',e=>{
   if(!pts.has(e.pointerId))return;
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pts.size===2){const[a,b]=[...pts.values()];
     const d=Math.hypot(a.x-b.x,a.y-b.y);
     if(pinchD)opZoom=clamp(opZoom*pinchD/d,3.1,7);
     pinchD=d;return;}
   if(!dragging)return;
   const dx=e.clientX-lastX;lastX=e.clientX;moved+=Math.abs(dx);
   opRot+=dx*.012;opVel=dx*.012;});
 const end=e=>{pts.delete(e.pointerId);pinchD=0;
   if(pts.size===0){dragging=false;
     if(moved<6){opPoseT=1.6;sfx.uiClick();haptic(18);}}};
 cv2.addEventListener('pointerup',end);
 cv2.addEventListener('pointercancel',end);
 cv2.addEventListener('wheel',e=>{e.preventDefault();
   opZoom=clamp(opZoom+e.deltaY*.004,3.1,7);},{passive:false});}
function renderTurntable(dt,t){
  if(playing)return;
  const cv2=$('opCanvas');
  const w=cv2.clientWidth,h=cv2.clientHeight;
  if(!w||!h)return;
  if(cv2.width!==w*2){opRenderer.setSize(w,h,false);opCam.aspect=w/h;
    opCam.updateProjectionMatrix();}
  if(Math.abs(opVel)>.0004){opRot+=opVel;opVel*=.94;}
  else opRot+=dt*.25;
  opModel.rotation.y=opRot;
  const u=opModel.userData;
  if(opPoseT>0){opPoseT-=dt;
    u.armR.rotation.z=-2.5+Math.sin(t*9)*.45;
    u.armL.rotation.x=.35;opModel.position.y=Math.abs(Math.sin(t*7))*.1;}
  else{u.armR.rotation.z=-.18;u.armL.rotation.z=.42;u.armL.rotation.x=.88+Math.sin(t*1.6)*.06;
    u.armR.rotation.x=.62+Math.sin(t*1.6+1)*.05;
    opModel.position.y=Math.sin(t*1.8)*.025;
    u.head.rotation.y=Math.sin(t*.7)*.22;}
  opCam.position.set(0,1.58,opZoom);opCam.lookAt(0,1.04,0);
  opRenderer.render(opScene,opCam);}

/* ---------------- profile / vault / scoreboard ---------------- */
function renderProfile(){
  const p=SET.profile;
  $('profName').textContent=p.name;
  $('profSub').textContent='Lv.'+levelOf(p.xp)+' - '+rankOf(p.xp);
  $('xpFill').style.width=((p.xp%300)/3)+'%';
  $('coinBal').textContent=p.coins.toLocaleString();
  $('gemBal').textContent=p.gems;}
const _panels=[...document.querySelectorAll('#lobbyMain .panel')];
const modePanelEl=_panels[0],opPanelEl=_panels[1],mapPanelEl=_panels[2],gunPanelEl=_panels[3];
function renderTab(tab){
  const panel=$('tabPanel');
  document.querySelectorAll('#bottomNav button').forEach(b=>
    b.classList.toggle('on',b.dataset.tab===tab));
  if(tab==='match'){panel.classList.remove('hidden');
    panel.innerHTML='<h3>MATCH - MODE & MAP</h3>';
    panel.appendChild(modePanelEl);panel.appendChild(mapPanelEl);return;}
  panel.classList.remove('hidden');
  if(tab==='operator'){
    panel.innerHTML='<h3>OPERATOR</h3><div class="opGrid">'+OPERATORS.map(o=>
      '<button class="opCard'+(selOp===o?' sel':'')+'" data-op="'+o.id+'">'+
      '<img src="'+o.art+'" alt=""><span class="shade"></span><span class="mt"><b>'+
      o.name+'</b><span>'+o.cls+'</span></span></button>').join('')+'</div>'+
      '<p style="margin-top:10px;font-size:12px;color:#dbe6ff">'+selOp.skill+' - '+selOp.desc+'</p>';
    panel.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{
      selOp=OPERATORS.find(o=>o.id===b.dataset.op);setPreviewOp();refreshOpModel();renderCards();
      renderTab('operator');sfx.uiClick();});}
  if(tab==='vault'||tab==='weapon'){
    panel.innerHTML='<h3>'+(tab==='vault'?'VAULT - WEAPON SKINS':'WEAPON - LOADOUT & SKINS')+
      '</h3><div class="skinRow">'+SKINS.map(s=>{
      const owned=SET.profile.skins.includes(s.id);
      return '<button class="skinCard'+(SET.profile.skin===s.id?' sel':'')+
        '" data-skin="'+s.id+'"><span class="sw" style="background:'+s.css+'"></span><b>'+
        s.name+'</b><span>'+(SET.profile.skin===s.id?'EQUIPPED':owned?'OWNED - TAP TO EQUIP':
        s.cost+' coins')+'</span></button>';}).join('')+'</div>'+
      '<p style="margin-top:10px;font-size:12px;color:#9fb0d8">Coins are earned from matches. No real-money shop.</p>';
    if(tab==='weapon')panel.insertBefore(gunPanelEl,panel.children[1]);
    panel.querySelectorAll('[data-skin]').forEach(b=>b.onclick=()=>{
      const s=SKINS.find(x=>x.id===b.dataset.skin);
      if(!SET.profile.skins.includes(s.id)){
        if(SET.profile.coins<s.cost){banner('NEED '+s.cost+' COINS');sfx.uiBack();return;}
        SET.profile.coins-=s.cost;SET.profile.skins.push(s.id);sfx.buy();}
      SET.profile.skin=s.id;saveSet();renderProfile();renderTab(tab);
      if(gun())buildViewGun(gun().id);sfx.uiClick();});}}
document.querySelectorAll('#bottomNav button').forEach(b=>
  b.onclick=()=>{renderTab(b.dataset.tab);sfx.uiClick();});
$('modeBig').onclick=()=>{renderTab('match');sfx.uiClick();};
function scoreRows(list,cls){
  return '<table class="scoreTable"><tr><th>PLAYER</th><th>KILLS</th><th>ASSISTS</th>'+
  '<th>DEATH</th><th>DAMAGE</th></tr>'+list.map(r=>
  '<tr'+(r.me?' class="me"':'')+'><td class="'+cls+'">'+r.name+'</td><td>'+r.kills+
  '</td><td>'+r.assists+'</td><td>'+r.deaths+'</td><td>'+Math.round(r.dmg)+'</td></tr>'
  ).join('')+'</table>';}
function renderScore(){
  $('scoreTitle').textContent=selMode.name.toUpperCase()+' - YARD 9 - '+teamScore+' : '+enemyScore;
  const mine=[{name:SET.profile.name+' (YOU)',kills:P.kills,assists:0,deaths:P.deaths,
    dmg:P.dmgDealt||0,me:true},
    ...bots.filter(b=>b.ally).map(b=>({name:b.name,kills:b.kills,assists:b.assists,
    deaths:b.deaths,dmg:b.dmgDealt||0}))];
  const theirs=bots.filter(b=>!b.ally).map(b=>({name:b.name,kills:b.kills,
    assists:b.assists,deaths:b.deaths,dmg:b.dmgDealt||0}));
  $('scoreBody').innerHTML=scoreRows(mine,'blue')+scoreRows(theirs,'red');}
$('scoreClose').onclick=()=>$('scoreModal').classList.add('hidden');
$('pauseScoreBtn').onclick=()=>{renderScore();$('scoreModal').classList.remove('hidden');};
function renderProfilePage(){
  const p=SET.profile;
  const kd=(p.kills/Math.max(1,p.deaths)).toFixed(2);
  const acc=p.shots?Math.round(p.hits/p.shots*100):0;
  const fav=Object.entries(p.favKills).sort((a,b)=>b[1]-a[1])[0];
  const ach=[['First Blood','Win your first match',p.wins>=1],
    ['Sharpshooter','100 lifetime kills',p.kills>=100],
    ['Veteran','Play 25 matches',p.matches>=25],
    ['Legend','Reach LEGEND rank',rankOf(p.xp)==='LEGEND'],
    ['Collector','Own 3 weapon skins',p.skins.length>=3]];
  $('profileBody').innerHTML=
   '<div class="achRow">Level / Rank<span>Lv.'+levelOf(p.xp)+' - '+rankOf(p.xp)+'</span></div>'+
   '<div class="achRow">Matches / Wins<span>'+p.matches+' / '+p.wins+'</span></div>'+
   '<div class="achRow">K/D<span>'+kd+' ('+p.kills+' kills)</span></div>'+
   '<div class="achRow">Accuracy<span>'+acc+'%</span></div>'+
   '<div class="achRow">Favorite weapon<span>'+(fav?fav[0]+' - '+fav[1]+' kills':'-')+'</span></div>'+
   '<h3 style="font-size:11px;letter-spacing:.3em;color:var(--gold2);margin:14px 0 6px">ACHIEVEMENTS</h3>'+
   ach.map(([n,d,ok])=>'<div class="achRow" style="opacity:'+(ok?1:.45)+'">'+n+
     '<span>'+(ok?'UNLOCKED':d)+'</span></div>').join('')+
   '<p style="margin-top:12px;font-size:12px;color:#9fb0d8">Clan, friends and chat arrive with online play in a future update.</p>';
  $('nameInput').value=p.name;}
$('profileCard').onclick=()=>{renderProfilePage();
  $('profileModal').classList.remove('hidden');sfx.uiClick();};
$('profileClose').onclick=()=>{
  const v=$('nameInput').value.trim().toUpperCase().slice(0,14);
  if(v)SET.profile.name=v;saveSet();renderProfile();
  $('profileModal').classList.add('hidden');sfx.uiBack();};
renderProfile();

/* ---- v1.1.2: every panel gets an X, tap-outside closes, nothing traps ---- */
function closePanel(el){
  if(!el||el.classList.contains('hidden'))return;
  el.classList.add('hidden');sfx.uiBack();
  if(el.id==='settingsModal')duckMusic(false);
  if(el.id==='pauseModal'){paused=false;}
  if(el.id==='profileModal')$('profileClose').click&&0;
  if(el.id==='tabPanel')document.querySelectorAll('#bottomNav button')
    .forEach(b=>b.classList.remove('on'));}
function addCloseX(host,target){
  if(!host||host.querySelector(':scope > .closeX'))return;
  const b=document.createElement('button');
  b.className='closeX';b.innerHTML='&#10005;';b.setAttribute('aria-label','Close');
  b.onclick=e=>{e.stopPropagation();closePanel(target||host);};
  host.appendChild(b);}
document.querySelectorAll('.modal').forEach(m=>{
  addCloseX(m.querySelector('.sheet')||m,m);
  m.addEventListener('pointerdown',e=>{if(e.target===m)closePanel(m);});});
addCloseX($('emoteWheel'));
addCloseX($('endScreen'));$('endScreen').querySelector('.closeX').onclick=()=>toLobby();
{const bar=document.querySelector('.hudEditBar');
 if(bar){const b=document.createElement('button');b.className='closeX inline';
   b.innerHTML='&#10005;';b.setAttribute('aria-label','Close HUD editor');
   b.onclick=()=>$('hudDoneBtn').click();bar.appendChild(b);}}
const _renderTab=renderTab;
renderTab=function(tab){_renderTab(tab);addCloseX($('tabPanel'));};
/* tap outside tabPanel / emoteWheel closes them */
addEventListener('pointerdown',e=>{
  const tp=$('tabPanel');
  if(tp&&!tp.classList.contains('hidden')&&!tp.contains(e.target)&&
     !(e.target.closest&&e.target.closest('#bottomNav,#modeBig')))closePanel(tp);
  const ew=$('emoteWheel');
  if(ew&&!ew.classList.contains('hidden')&&!ew.contains(e.target)&&
     e.target.id!=='emoteBtn')ew.classList.add('hidden');},true);
addEventListener('keydown',e=>{
  if(e.code!=='Escape')return;
  for(const id of['settingsModal','permModal','scoreModal','profileModal'])
    if(!$(''+id).classList.contains('hidden')){closePanel($(id));return;}
  const tp=$('tabPanel');
  if(tp&&!tp.classList.contains('hidden')){closePanel(tp);return;}
  if(playing)togglePause();});

/* ---------------- input ---------------- */
const keys={},joy={x:0,y:0,id:null};
let firing=false,lookId=null,lookX=0,lookY=0;
addEventListener('keydown',e=>{keys[e.code]=true;
  if(e.code==='Space'){e.preventDefault();jump();}
  if(e.code==='KeyC')slide();if(e.code==='KeyQ')skill();if(e.code==='KeyF')heal();
  if(e.code==='KeyR')reload();if(e.code==='Digit1')swap(0);if(e.code==='Digit2')swap(1);
  if(e.code==='Tab'&&playing){e.preventDefault();renderScore();$('scoreModal').classList.remove('hidden');}});
addEventListener('keyup',e=>keys[e.code]=false);
canvas.addEventListener('click',()=>{if(playing&&!paused&&matchMedia('(pointer:fine)').matches)
  canvas.requestPointerLock&&canvas.requestPointerLock();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&!paused){
  P.yaw-=e.movementX*.0021*SET.sens*(P.ads?SET.adsSens:1);
  P.pitch=clamp(P.pitch-e.movementY*.0019*SET.sens,-1.2,1.2);}});
canvas.addEventListener('mousedown',e=>{if(e.button===0)firing=true;if(e.button===2){P.ads=true;sfx.ads();}});
addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)P.ads=false;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const joyEl=$('joy'),knob=$('joyKnob');
let joyOrigin=null;
function joySet(cx,cy,ox,oy){let dx=(cx-ox)/52,dy=(cy-oy)/52;
  const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}
  if(m<.12){dx=0;dy=0;}
  joy.x=dx;joy.y=dy;
  knob.style.transform='translate('+dx*36+'px,'+dy*36+'px)';}
function joyEnd(){joy.id=null;joy.x=joy.y=0;joyOrigin=null;
  knob.style.transform='';joyEl.style.transform='';}
addEventListener('pointerdown',e=>{
  if(!playing||paused)return;
  if(e.target.closest&&e.target.closest('button,.modal,#tabPanel,#emoteWheel'))return;
  if(e.clientX<innerWidth*.45&&joy.id===null){
    joy.id=e.pointerId;joyOrigin={x:e.clientX,y:e.clientY};
    const r=joyEl.getBoundingClientRect();
    joyEl.style.transform='translate('+(clamp(joyOrigin.x,70,innerWidth*.45)-(r.left+r.width/2))+'px,'+
      (clamp(joyOrigin.y,70,innerHeight-70)-(r.top+r.height/2))+'px)';
    joySet(e.clientX,e.clientY,joyOrigin.x,joyOrigin.y);}
  else if(lookId===null){lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;}
},{passive:true});
addEventListener('pointermove',e=>{
  if(e.pointerId===joy.id&&joyOrigin)joySet(e.clientX,e.clientY,joyOrigin.x,joyOrigin.y);
  else if(e.pointerId===lookId&&!paused&&playing){
    P.yaw-=(e.clientX-lookX)*.0048*SET.sens*(P.ads?SET.adsSens:1);
    P.pitch=clamp(P.pitch-(e.clientY-lookY)*.0042*SET.sens,-1.2,1.2);
    lookX=e.clientX;lookY=e.clientY;}
},{passive:true});
const ptrEnd=e=>{if(e.pointerId===joy.id)joyEnd();
  if(e.pointerId===lookId)lookId=null;};
addEventListener('pointerup',ptrEnd);
addEventListener('pointercancel',ptrEnd);
addEventListener('blur',()=>{joyEnd();lookId=null;firing=false;});
let gyroBase=null;
addEventListener('deviceorientation',e=>{
  if(!SET.gyro||!playing||paused||e.gamma===null)return;
  if(gyroBase===null)gyroBase={g:e.gamma,b:e.beta};
  const dg=e.gamma-gyroBase.g,db=e.beta-gyroBase.b;
  if(Math.abs(dg)>1.2)P.yaw-=dg*.00045*SET.sens;
  if(Math.abs(db)>1.2)P.pitch=clamp(P.pitch-db*.00035*SET.sens,-1.2,1.2);});
function hold(id,on,off){const el=$(id);let active=null;
  el.addEventListener('pointerdown',e=>{e.preventDefault();
    if(active!==null)return;active=e.pointerId;
    try{el.setPointerCapture(e.pointerId);}catch(_){}on();});
  const end=e=>{if(e.pointerId!==active)return;active=null;off&&off();};
  el.addEventListener('pointerup',end);
  el.addEventListener('pointercancel',end);}
hold('fireBtn',()=>firing=true,()=>firing=false);
hold('adsBtn',()=>{P.ads=!P.ads;sfx.ads();updateHUD();});
hold('jumpBtn',()=>jump());hold('crouchBtn',()=>slide());
hold('reloadBtn',()=>reload());hold('swapBtn',()=>swap(1-P.gunIdx));
hold('skillBtn',()=>skill());hold('healBtn',()=>heal());hold('buyBtn',()=>buy());
let inspectT=0,emoteT=0,emoteKind='';
const playerModel=buildOperator(0xffc93c,0xffc93c);
playerModel.visible=false;scene.add(playerModel);
function melee(){if(!playing||paused||P.dead)return;
  buildViewGun('knife');inspectT=.001;P.meleeT=.45;sfx.slide();haptic(28);
  for(const b of bots){if(b.dead||b.ally)continue;
    if(Math.hypot(b.x-P.x,b.z-P.z)<2.3){b.hp-=55;b.flash=.15;
      b.plate.userData.draw(b.hp);burst(b.x,1.2,b.z,14,3);
      if(b.hp<=0&&!b.dead)killBot(b,'YOU');}}
  setTimeout(()=>{if(playing)buildViewGun(gun().id);},520);}
hold('meleeBtn',()=>melee());
$('camBtn').onclick=()=>{SET.camera=SET.camera==='tpp'?'fpp':'tpp';
  $('camBtn').querySelector('span').textContent=SET.camera.toUpperCase();
  saveSet();sfx.uiClick();haptic(16);};
$('emoteBtn').onclick=()=>{if(playing)$('emoteWheel').classList.toggle('hidden');};
document.querySelectorAll('#emoteWheel button').forEach(b=>b.onclick=()=>{
  emoteKind=b.dataset.emote;emoteT=3.2;$('emoteWheel').classList.add('hidden');
  playerModel.visible=true;sfx.uiClick();});
$('modifyBtn').onclick=()=>{if(selMode.id!=='range')return;
  const order=GUNS.filter(x=>x.id!=='pistol');
  const next=order[(order.indexOf(gun())+1)%order.length];
  P.loadout[0]={...next,ammo:next.mag,res:999};P.gunIdx=0;
  buildViewGun(next.id);banner('WORKBENCH: '+next.name);sfx.swap();updateHUD();};
addEventListener('keydown',e=>{
  if(e.code==='KeyV')melee();
  if(e.code==='KeyI'){inspectT=1.4;sfx.swap();}
  if(e.code==='KeyB'&&playing)$('emoteWheel').classList.toggle('hidden');});
$('pauseBtn').onclick=()=>{if(playing)togglePause();};
function togglePause(){paused=!paused;
  $('pauseModal').classList.toggle('hidden',!paused);
  if(paused)document.exitPointerLock&&document.exitPointerLock();}
$('resumeBtn').onclick=togglePause;
$('pauseSettingsBtn').onclick=()=>{$('settingsModal').classList.remove('hidden');duckMusic(true);sfx.uiClick();};
$('quitBtn').onclick=()=>{paused=false;$('pauseModal').classList.add('hidden');toLobby();};
function toLobby(){playing=false;document.body.classList.remove('playing');applyVolumes();sfx.uiBack();$('endScreen').classList.add('hidden');
  $('menu').classList.remove('hidden');previewOp.visible=true;
  podium.visible=podiumRing.visible=true;viewGun.visible=false;
  document.exitPointerLock&&document.exitPointerLock();}
$('playBtn').onclick=startMatch;
$('againBtn').onclick=startMatch;
$('lobbyBtn').onclick=toLobby;
function startMatch(){$('menu').classList.add('hidden');$('endScreen').classList.add('hidden');
  previewOp.visible=false;podium.visible=podiumRing.visible=false;viewGun.visible=true;
  resetMatch();playing=true;paused=false;document.body.classList.add('playing');applyVolumes();sfx.uiClick();}

/* ---------------- actions ---------------- */
function jump(){if(playing&&!paused&&countdown<=0&&P.grounded&&!P.dead){
  P.vy=P.slideT>0?7.4:6.4;
  if(P.slideT>0){P.vx=P.slideDx*12.5;P.vz=P.slideDz*12.5;P.slideT=0;P.crouch=false;}
  P.grounded=false;sfx.jump();}}
function slide(){if(!playing||paused||P.dead)return;
  if(P.slideT<=0&&P.grounded){P.slideT=.62;sfx.slide();
    const m=Math.hypot(P.vx,P.vz);
    if(m>1.5){P.slideDx=P.vx/m;P.slideDz=P.vz/m;}
    else{P.slideDx=-Math.sin(P.yaw);P.slideDz=-Math.cos(P.yaw);}
    P.crouch=true;}
  else if(P.slideT<=0)P.crouch=!P.crouch;}
function swap(i){if(P.gunIdx!==i&&playing){P.gunIdx=i;P.reloadT=0;P.swapT=.28;
  buildViewGun(gun().id);sfx.swap();updateHUD();}}
function reload(){const g=gun();
  if(playing&&P.reloadT<=0&&g.ammo<g.mag&&g.res>0){P.reloadT=g.id==='shotgun'?1.5:1.1;
    sfx.reload();updateHUD();}}
function buy(){if(!playing)return;
  if(P.cash>=300){P.cash-=300;P.loadout.forEach(g=>g.res+=g.reserve);
    P.shield=Math.min(60,P.shield+40);banner('AMMO + ARMOR');sfx.buy();}
  else banner('NEED $300');updateHUD();}
let shieldWall=null;
function deployShieldWall(x,z,yaw,ally){
  if(shieldWall){scene.remove(shieldWall.mesh);}
  const geo=new THREE.PlaneGeometry(4.6,2.6,12,6);
  const matS=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,
    depthWrite:false,uniforms:{uT:{value:0},uC:{value:new THREE.Color(ally?0x4da3ff:0xff5a5a)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;uniform float uT;uniform vec3 uC;
      float hex(vec2 p){p=abs(p);return max(dot(p,vec2(.866,.5)),p.x);}
      void main(){vec2 uv=vUv*vec2(9.,5.);
        vec2 r=vec2(1.,1.732);vec2 h=r*.5;
        vec2 a=mod(uv,r)-h;vec2 b=mod(uv-h,r)-h;
        float d=min(hex(a),hex(b));
        float edge=smoothstep(.48,.5,d);
        float pulse=.75+.25*sin(uT*4.+vUv.x*9.);
        float a2=(.16+edge*.75)*pulse;
        a2*=smoothstep(0.,.06,vUv.x)*smoothstep(1.,.94,vUv.x)
           *smoothstep(0.,.08,vUv.y)*smoothstep(1.,.92,vUv.y);
        gl_FragColor=vec4(uC,a2);}`});
  const mesh=new THREE.Mesh(geo,matS);
  mesh.position.set(x-Math.sin(yaw)*2.4,1.3,z-Math.cos(yaw)*2.4);
  mesh.rotation.y=yaw;scene.add(mesh);
  shieldWall={mesh,hp:320,t:9,ally,x:mesh.position.x,z:mesh.position.z,yaw};
  return shieldWall;}
function skill(){if(!playing||paused||P.dead||P.skillCd>0)return;
  if(selOp.id==='assault'){P.dashT=.3;P.skillCd=8;P.skillCdMax=8;
    banner('LIGHTNING DASH');burst(P.x,1,P.z,22,3.2);}
  if(selOp.id==='recon'){P.radarT=5;P.skillCd=18;P.skillCdMax=18;
    banner('RADAR PULSE');
    bots.forEach(b=>{if(!b.ally)b.plate.material.depthTest=false;});}
  if(selOp.id==='defense'){P.skillCd=20;P.skillCdMax=20;
    deployShieldWall(P.x,P.z,P.yaw,true);banner('SHIELD WALL');}
  if(selOp.id==='support'){P.skillCd=15;P.skillCdMax=15;
    P.hp=Math.min(100,P.hp+50);
    bots.forEach(b=>{if(b.ally&&!b.dead&&Math.hypot(b.x-P.x,b.z-P.z)<11){
      b.hp=Math.min(100,b.hp+50);b.plate.userData.draw(b.hp);
      burst(b.x,1.4,b.z,14,2.2);}});
    burst(P.x,1.4,P.z,26,2.8);banner('HEAL BURST');}
  sfx.skill(selOp.id);haptic(32);updateHUD();}
function heal(){if(!playing||paused||P.dead||P.healCd>0||P.hp>=100||(P.healCharges??2)<=0)return;
  P.healCharges=(P.healCharges??2)-1;
  P.hp=Math.min(100,P.hp+35);burst(P.x,1.1,P.z,24,1.8,0x37d67a,1.2);P.healCd=P.healCharges>0?1.2:12;banner('+35 HP');sfx.heal();updateHUD();}
function moveEnt(ent,dx,dz,r){r=r||.42;
  if(solidAt(ent.x,ent.z,r)){const s=safeSpawn();ent.x=s[0];ent.z=s[1];}
  if(!solidAt(ent.x+dx,ent.z,r))ent.x+=dx;
  if(!solidAt(ent.x,ent.z+dz,r))ent.z+=dz;
  ent.x=clamp(ent.x,-ARENA/2+1,ARENA/2-1);ent.z=clamp(ent.z,-ARENA/2+1,ARENA/2-1);}

/* ---------------- combat ---------------- */
const raycaster=new THREE.Raycaster();
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3();
function shoot(){
  const g=gun();
  if(P.fireCd>0||P.reloadT>0||P.dead||countdown>0||paused)return;
  if(g.ammo<=0){sfx.dryFire();reload();firing=false;return;}
  if(selMode.id!=='range')g.ammo--;P.fireCd=g.rate;SET.profile.shots++;muzzleT=.055;P.recoil=Math.min(P.recoil+(g.scope?.14:.05),.22);
  shake=Math.min(shake+(g.scope?2.2:.8),3);
  P.pitch=clamp(P.pitch+g.recoil*(P.ads?.35:1),-1.2,1.2);
  sfx.gun(g.id);haptic(g.id==='shotgun'||g.id==='sniper'?34:12);
  muzzleTip.getWorldPosition(_v3);
  burst(_v3.x,_v3.y,_v3.z,3,1.1,0xffe2a0);ejectCasing();
  muzzleLight.position.copy(_v3);muzzleLight.intensity=26;
  const pellets=g.pellets||1;
  for(let p=0;p<pellets;p++){
    const spread=g.spread*(P.ads?.22:1)*(P.slideT>0?1.5:1);
    _v1.set(rand(-spread,spread),rand(-spread,spread),-1).normalize()
      .applyQuaternion(camera.quaternion);
    raycaster.set(camera.position,_v1);raycaster.far=140;
    const wallHit=raycaster.intersectObjects(wallMeshes,false)[0];
    const wallD=wallHit?wallHit.distance:140;
    let best=null,bestD=wallD,headshot=false;
    for(const b of bots){if(b.dead||b.ally)continue;
      _v2.set(b.x,1.05,b.z).sub(camera.position);
      const along=_v2.dot(_v1);if(along<0||along>bestD)continue;
      const closest=_v2.addScaledVector(_v1,-along).length();
      const headD=Math.hypot(b.x-camera.position.x,0,b.z-camera.position.z);
      if(closest<.52){best=b;bestD=along;
        headshot=Math.abs((camera.position.y+_v1.y*along)-1.98)<.3&&headD>2;}}
    if(!best&&selMode.id==='range')for(const d of dummies){
      _v2.set(d.x,1.15,d.z).sub(camera.position);
      const along=_v2.dot(_v1);if(along<0||along>wallD)continue;
      if(_v2.addScaledVector(_v1,-along).length()<.55){
        d.hp-=g.dmg;burst(d.x,1.2,d.z,10,2.4);sfx.hit();haptic(18);
        if(SET.dmgNums){const dn=document.createElement('div');
          dn.className='dmgNum';dn.textContent=Math.round(g.dmg)+' ('+d.dist+'m)';
          dn.style.left='50%';dn.style.top='42%';
          $('dmgNums').appendChild(dn);setTimeout(()=>dn.remove(),780);}
        if(d.hp<=0){d.hp=100;banner('TARGET DOWN - '+d.dist+'m');sfx.kill();}
        best={dummy:true};bestD=along;break;}}
    let hitBarrel=null;
    for(const br of barrels){if(br.dead)continue;
      _v2.set(br.x,.6,br.z).sub(camera.position);
      const along=_v2.dot(_v1);
      if(along>0&&along<Math.min(wallD,best?bestD:999)&&
         _v2.addScaledVector(_v1,-along).length()<.55)hitBarrel=br;}
    _v2.copy(camera.position).addScaledVector(_v1,best?bestD:Math.min(wallD,90));
    tracer(_v3,_v2);
    if(hitBarrel){hitBarrel.hp-=g.dmg;
      burst(hitBarrel.x,.8,hitBarrel.z,10,2.6,0xff8c2e);
      if(hitBarrel.hp<=0)explodeBarrel(hitBarrel);}
    if(best&&!best.dummy){const fall=bestD<16?1:bestD<34?.75:.5;
      const dmg=g.dmg*fall*(headshot?1.8:1);
      best.hp-=dmg;best.flash=.12;SET.profile.hits++;P.dmgDealt=(P.dmgDealt||0)+dmg;best.plate.userData.draw(best.hp);
      burst(_v2.x,_v2.y,_v2.z,headshot?20:12,3,headshot?0xff5a5a:0xffc93c);
      if(SET.dmgNums){const dn=document.createElement('div');
        dn.className='dmgNum'+(headshot?' head':'');
        dn.textContent=Math.round(dmg);
        dn.style.left=(50+rand(-4,4))+'%';dn.style.top=(44+rand(-3,3))+'%';
        $('dmgNums').appendChild(dn);setTimeout(()=>dn.remove(),780);}
      const hm=$('hitmarker');hm.style.opacity=1;hm.style.transform='scale(1.45)';
      setTimeout(()=>hm.style.transform='scale(1)',70);
      hm.querySelectorAll('path').forEach(s=>s.setAttribute('stroke',headshot?'#ff5a5a':'#fff'));
      setTimeout(()=>hm.style.opacity=0,90);if(headshot){sfx.headshot();haptic(30);}else{sfx.hit();haptic(18);}
      if(best.hp<=0&&!best.dead)killBot(best,'YOU');}
    else if(wallHit){burst(_v2.x,_v2.y,_v2.z,9,2.2,0xffd75e);
      burst(_v2.x,_v2.y,_v2.z,6,1.1,0x9aa4b4,.6);}
  }
  if(!g.auto)firing=false;
  updateHUD();}
function killBot(b,by){
  b.dead=2.5;b.deaths++;b.hp=100;b.plate.userData.draw(100);teamScore++;
  burst(b.x,1.2,b.z,34,4.2,0xffd75e,.4);burst(b.x,1.2,b.z,16,2.6,0xff5a5a);
  if(by==='YOU'){P.kills++;P.cash+=100;P.streak++;
    SET.profile.kills++;SET.profile.coins+=25;
    if(selOp.id==='assault')P.skillCd=Math.max(0,P.skillCd-3);
    SET.profile.favKills[gun().short]=(SET.profile.favKills[gun().short]||0)+1;
    feed('YOU > '+b.name+'  +$100');
    banner(P.streak>=3?P.streak+' KILL STREAK!':'ELIMINATED '+b.name);
    if(P.streak>=3)sfx.streak();else sfx.kill();hapticPattern([35,60,35]);
    if(selMode.id==='weaponmaster'){
      const next=GUNS[(GUNS.indexOf(gun())+1)%4];
      P.loadout[0]={...next,ammo:next.mag,res:next.reserve};P.gunIdx=0;
      buildViewGun(next.id);banner(next.name);}}
  else feed(by+' > '+b.name);
  checkWin();updateHUD();}
function shieldBlocks(from){
  if(!shieldWall||!shieldWall.ally)return false;
  const dx=P.x-from.x,dz=P.z-from.z;
  const wx=shieldWall.x-from.x,wz=shieldWall.z-from.z;
  const denom=dx*dx+dz*dz;if(!denom)return false;
  const t=(wx*dx+wz*dz)/denom;if(t<.15||t>.95)return false;
  const px=from.x+dx*t,pz=from.z+dz*t;
  return Math.hypot(px-shieldWall.x,pz-shieldWall.z)<2.4;}
function hurtPlayer(dmg,from){
  if(shieldBlocks(from)){shieldWall.hp-=dmg*3;
    burst(shieldWall.x,1.4,shieldWall.z,14,2.4,0x5ec8ff);sfx.hit();return;}
  if(P.dead||selMode.id==='range'||paused||P.spawnProt>0)return;
  hurtPlayer._hadShield=P.shield>0;P.lastHurtT=matchT;
  if(selOp.id==='defense')dmg*=.8;
  if(P.shield>0){const ab=Math.min(P.shield,dmg);P.shield-=ab;dmg-=ab;}
  P.hp-=dmg;shake=Math.min(shake+1.8,4.5);
  const f=$('dmgflash');f.style.opacity=1;setTimeout(()=>f.style.opacity=0,140);
  let da=Math.atan2(-(from.x-P.x),-(from.z-P.z))-P.yaw;
  const dd=$('dmgDir');dd.style.transform='rotate('+da+'rad)';dd.style.opacity=1;
  setTimeout(()=>dd.style.opacity=0,520);
  sfx.hurt();haptic(55);if(P.shield<=0&&hurtPlayer._hadShield)sfx.shieldBreak();
  if(P.hp<=0){P.dead=3;P.deaths++;SET.profile.deaths++;P.streak=0;enemyScore++;from.kills++;
    feed(from.name+' > YOU');banner('ELIMINATED BY '+from.name);burst(P.x,1.2,P.z,24,3.4);checkWin();}
  updateHUD();}
function checkWin(){
  let over=false,won=false;
  if(selMode.id==='hotzone'){over=zoneScore>=selMode.win||zoneEnemy>=selMode.win;
    won=zoneScore>=selMode.win;}
  else if(selMode.id==='weaponmaster'||selMode.id==='range'){
    over=P.kills>=selMode.win;won=true;}
  else{over=teamScore>=selMode.win||enemyScore>=selMode.win;won=teamScore>=selMode.win;}
  if(over&&playing){playing=false;
    SET.profile.matches++;if(won)SET.profile.wins++;
    SET.profile.xp+=won?220:90+P.kills*12;
    SET.profile.coins+=won?250:80;saveSet();renderProfile();firing=false;document.body.classList.remove('playing');
    document.exitPointerLock&&document.exitPointerLock();
    const mvp=[{name:'YOU',kills:P.kills},...bots].sort((a,b)=>b.kills-a.kills)[0];
    $('endTitle').textContent=won?'VICTORY':'DEFEAT';
    $('endStats').innerHTML=selMode.name+'<br>Kills '+P.kills+' &middot; Deaths '+P.deaths+
      ' &middot; K/D '+(P.kills/Math.max(1,P.deaths)).toFixed(2)+
      '<br><span class="mvp">MVP: '+mvp.name+' ('+mvp.kills+' kills)</span> &middot; Cash $'+P.cash;
    $('endScreen').classList.remove('hidden');
    if(won)sfx.victory();else sfx.defeat();}}

/* ---------------- bot AI ---------------- */
function botShoot(b,tx,tz,targetBot,td){
  b.burst--;
  _v1.set(b.x,1.5,b.z);
  _v2.set(tx+rand(-.7,.7),rand(.8,1.7),tz+rand(-.7,.7));
  tracer(_v1,_v2,b.ally?0x9fd8ff:0xffb35e);
  const dP=Math.hypot(P.x-b.x,P.z-b.z);
  if(dP<40)noiseHit(.1,.16*(1-dP/45),2400);
  const hitP=clamp(.62-td*.011,0.14,.6)*(P.slideT>0?.55:1);
  if(Math.random()<hitP){
    if(targetBot){targetBot.hp-=rand(11,20);targetBot.flash=.12;
      targetBot.plate.userData.draw(targetBot.hp);
      burst(targetBot.x,1.2,targetBot.z,7,2.2);
      if(targetBot.hp<=0&&!targetBot.dead){
        if(b.ally)killBot(targetBot,b.name);
        else{targetBot.dead=2.5;targetBot.hp=100;targetBot.plate.userData.draw(100);
          enemyScore++;b.kills++;feed(b.name+' > '+targetBot.name);
          checkWin();updateHUD();}}}
    else hurtPlayer(rand(6,12),b);}}
function updateBot(b,dt){
  if(window.__shotFreeze){b.mesh.position.set(b.x,0,b.z);b.mesh.rotation.y=b.yaw+Math.PI;return;}
  if(b.flash>0)b.flash-=dt;
  if(b.dead>0){b.dead-=dt;b.fallT=Math.min(1,b.fallT+dt*3.2);
    b.mesh.visible=b.dead>.55;
    b.mesh.rotation.x=-b.fallT*Math.PI/2*.92;
    b.mesh.position.y=Math.sin(b.fallT*Math.PI)*.25;
    if(b.dead<=0){const s=safeSpawn(P.x,P.z);
      b.x=s[0];b.z=s[1];b.hp=100;b.mesh.visible=true;b.path=null;
      b.fallT=0;b.mesh.rotation.x=0;burst(b.x,1,b.z,16,2.4);}
    return;}
  b.mesh.visible=true;
  /* choose target */
  let tx=null,tz=null,td=1e9,targetBot=undefined;
  const consider=(x,z,bot)=>{const d=Math.hypot(x-b.x,z-b.z);
    if(d<td&&los(b.x,b.z,x,z)){td=d;tx=x;tz=z;targetBot=bot;}};
  if(b.ally)bots.forEach(o=>{if(!o.ally&&!o.dead)consider(o.x,o.z,o);});
  else{if(!P.dead)consider(P.x,P.z,null);
    bots.forEach(o=>{if(o.ally&&!o.dead)consider(o.x,o.z,o);});}
  const inCombat=tx!==null&&td<46;
  let gx,gz;
  if(selMode.id==='hotzone'&&!inCombat){gx=rand(-4,4);gz=rand(-4,4);}
  else if(inCombat){gx=tx;gz=tz;}
  else{ /* hunt: path toward nearest opponent's area */
    let nd=1e9;gx=b.x;gz=b.z;
    const hunt=(x,z)=>{const d=Math.hypot(x-b.x,z-b.z);if(d<nd){nd=d;gx=x;gz=z;}};
    if(b.ally)bots.forEach(o=>{if(!o.ally&&!o.dead)hunt(o.x,o.z);});
    else{if(!P.dead)hunt(P.x,P.z);bots.forEach(o=>{if(o.ally&&!o.dead)hunt(o.x,o.z);});}}
  b.strafeT-=dt;if(b.strafeT<=0){b.strafeT=rand(.8,2);b.strafe*=-1;}
  let mx=0,mz=0,moving=false;
  if(inCombat){
    b.yaw=Math.atan2(-(tx-b.x),-(tz-b.z));
    if(td>11){mx=(tx-b.x)/td;mz=(tz-b.z)/td;moving=true;}
    else if(td<5){mx=-(tx-b.x)/td;mz=-(tz-b.z)/td;moving=true;}
    mx+=Math.cos(b.yaw)*b.strafe*.8;mz+=-Math.sin(b.yaw)*b.strafe*.8;moving=true;
    if(countdown<=0&&(selMode.id!=='range'||b.ally)){
      b.shootCd-=dt;
      if(b.shootCd<=0&&targetBot!==undefined){
        if(b.burst<=0){b.burst=3;b.shootCd=rand(.75,1.25);}
        else b.shootCd=.13;
        botShoot(b,tx,tz,targetBot,td);}}
  }else{
    b.repath-=dt;
    if(!b.path||b.repath<=0){b.path=findPath(b.x,b.z,gx,gz);b.pathI=0;b.repath=rand(1.6,2.6);}
    if(b.path&&b.pathI<b.path.length){
      const[wx,wz]=b.path[b.pathI],d=Math.hypot(wx-b.x,wz-b.z);
      if(d<.7)b.pathI++;
      else{mx=(wx-b.x)/d;mz=(wz-b.z)/d;moving=true;
        b.yaw=Math.atan2(-mx,-mz);}}
  }
  if(moving){const m=Math.hypot(mx,mz)||1,sp=b.speed*(inCombat?.72:1);
    moveEnt(b,mx/m*sp*dt,mz/m*sp*dt,.42);b.walkPhase+=dt*sp*1.9;}
  /* bots use operator skills */
  b.skillT-=dt;
  if(inCombat&&b.skillT<=0){b.skillT=rand(9,17);
    if(b.op==='assault'){moveEnt(b,-Math.sin(b.yaw)*4.5,-Math.cos(b.yaw)*4.5,.42);
      burst(b.x,1,b.z,16,2.8);}
    else if(b.op==='defense'&&!b.ally)deployShieldWall(b.x,b.z,b.yaw,false);
    else if(b.op==='support'){b.hp=Math.min(100,b.hp+45);
      b.plate.userData.draw(b.hp);burst(b.x,1.4,b.z,16,2.4);}
    else burst(b.x,2.2,b.z,12,2);}
  /* occasional crouch behind cover / combat slide */
  b.actT-=dt;
  if(inCombat&&b.actT<=0){b.actT=rand(2.5,6);
    if(Math.random()<.45)b.crouchT=rand(.9,1.8);else b.slideT=.55;}
  if(b.crouchT>0)b.crouchT-=dt;
  if(b.slideT>0){b.slideT-=dt;moveEnt(b,Math.cos(b.yaw)*b.strafe*7*dt,-Math.sin(b.yaw)*b.strafe*7*dt,.42);}
  /* animate */
  const u=b.mesh.userData,sw=moving?Math.sin(b.walkPhase)*.68:0;
  u.legL.rotation.x=lerp(u.legL.rotation.x,sw,.35);
  u.legR.rotation.x=lerp(u.legR.rotation.x,-sw,.35);
  u.armL.rotation.x=.88+(moving?Math.sin(b.walkPhase)*.1:Math.sin(matchT*1.7+b.walkPhase)*.04);
  u.kneeL.rotation.x=moving?-Math.max(0,-Math.cos(b.walkPhase))*.85-.06:-.06;
  u.kneeR.rotation.x=moving?-Math.max(0,Math.cos(b.walkPhase))*.85-.06:-.06;
  u.torso.rotation.x=lerp(u.torso.rotation.x,
    (b.flash>0?.3:0)-(moving&&inCombat?.16:moving?.08:0),.2);
  u.head.rotation.x=lerp(u.head.rotation.x,b.flash>0?.3:0,.25);
  u.armR.rotation.x=.62;
  let dy=b.yaw-b.visYaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
  b.visYaw+=dy*Math.min(1,dt*9);
  const crouching=b.crouchT>0,sliding=b.slideT>0;
  b.mesh.scale.y=lerp(b.mesh.scale.y,crouching?.72:sliding?.6:1,.18);
  b.mesh.rotation.z=lerp(b.mesh.rotation.z,sliding?.5*b.strafe:moving?Math.sin(b.walkPhase)*.045:0,.16);
  if(crouching){u.legL.rotation.x=.95;u.kneeL.rotation.x=-1.25;
    u.legR.rotation.x=-.55;u.kneeR.rotation.x=-.5;}
  b.mesh.position.set(b.x,moving&&!crouching?Math.abs(Math.sin(b.walkPhase))*.08:0,b.z);
  b.mesh.rotation.y=b.visYaw;
  b.mesh.traverse(o=>{if(o.isMesh&&o.material.emissive)
    o.material.emissive.setScalar(b.flash>0?.55:0);});}

/* ---------------- update ---------------- */
function update(dt){
  if(countdown>0){countdown-=dt;
    const c=Math.ceil(countdown);
    if(c!==update._lastCount){update._lastCount=c;sfx.count(c<=0);}
    banner(countdown>0?String(c):'FIGHT!');}
  matchT+=dt;
  P.fireCd-=dt;P.spawnProt-=dt;P.landDip=Math.max(0,P.landDip-dt*.55);P.skillCd-=dt;P.healCd-=dt;P.radarT-=dt;P.swapT-=dt;
  if(P.slideT>0)P.slideT-=dt;
  if(muzzleT>0)muzzleT-=dt;
  P.recoil*=Math.pow(.0001,dt);shake*=Math.pow(.0005,dt);
  if(selOp.id==='support'&&!P.dead&&(matchT-(P.lastHurtT||-99))>5)P.hp=Math.min(100,P.hp+dt*2.2);
  if(P.reloadT>0){P.reloadT-=dt;
    if(P.reloadT<=0){const g=gun(),take=Math.min(g.mag-g.ammo,g.res);
      g.ammo+=take;g.res-=take;beep(520,.07,'square',.035);updateHUD();}}
  if(selMode.id==='hotzone'&&!P.dead){
    const inZone=Math.hypot(P.x,P.z)<8;
    const enemiesIn=bots.some(b=>!b.ally&&!b.dead&&Math.hypot(b.x,b.z)<8);
    const alliesIn=bots.some(b=>b.ally&&!b.dead&&Math.hypot(b.x,b.z)<8);
    if((inZone||alliesIn)&&!enemiesIn)zoneScore+=dt*4;
    if(enemiesIn&&!inZone&&!alliesIn)zoneEnemy+=dt*4;
    zoneRing.material.opacity=.6+Math.sin(matchT*4)*.3;
    if(zoneScore>=selMode.win||zoneEnemy>=selMode.win)checkWin();
    if((matchT*2|0)!==((matchT-dt)*2|0))updateHUD();}
  if(P.dead>0){P.dead-=dt;$('respawn').style.display='block';
    $('respawn').textContent='RESPAWN IN '+Math.ceil(P.dead);
    if(P.dead<=0){$('respawn').style.display='none';
      const s=safeSpawn(P.x,P.z);
      P.x=s[0];P.z=s[1];P.hp=100;P.shield=0;P.spawnProt=1.5;P.vx=P.vz=0;sfx.respawn();burst(P.x,1,P.z,30,3,0x5ec8ff,.6);respawnFade();updateHUD();}}
  else{
    let f=0,s=0;
    if(keys.KeyW)f+=1;if(keys.KeyS)f-=1;if(keys.KeyA)s-=1;if(keys.KeyD)s+=1;
    f+=-joy.y;s+=joy.x;
    const analog=clamp(Math.hypot(f,s),0,1);
    const sprint=(keys.ShiftLeft||keys.ShiftRight||Math.hypot(joy.x,joy.y)>.92)&&f>0&&!P.ads;
    P.sprinting=sprint&&analog>.1;
    $('sprintTag').style.opacity=P.sprinting?1:0;
    let sp=(sprint?8.8:6.3)*(selOp.id==='assault'?1.12:1)*(P.ads?.52:1)
      *(P.crouch&&P.slideT<=0?.58:1);
    const sin=Math.sin(P.yaw),cos=Math.cos(P.yaw);
    let tx=0,tz=0;
    if(analog>0){const nf=f/Math.max(Math.hypot(f,s),1),ns=s/Math.max(Math.hypot(f,s),1);
      tx=(-sin*nf+cos*ns)*sp*analog;tz=(-cos*nf-sin*ns)*sp*analog;}
    if(P.slideT>0){tx=P.slideDx*12.8*(0.45+P.slideT);tz=P.slideDz*12.8*(0.45+P.slideT);}
    if(P.dashT>0){tx=-sin*19;tz=-cos*19;P.dashT-=dt;burst(P.x,.7,P.z,4,1.4,0xffc93c);}
    /* smooth accel/decel; air control weaker; collision slides along walls */
    const accel=P.grounded?(analog>0||P.slideT>0?11:13):3.2;
    const k=1-Math.exp(-accel*dt);
    P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k;
    moveEnt(P,P.vx*dt,P.vz*dt,.42);
    const speedNow=Math.hypot(P.vx,P.vz);
    if(P.slideT>0&&P.grounded&&Math.random()<.75)
      burst(P.x,.16,P.z,3,1.7,0xcbb98a,.25);
    if(speedNow>.6&&P.grounded)P.bob+=dt*speedNow*1.55;
    P.speedNow=speedNow;
    /* slight touch aim magnetism */
    if(firing&&!P.ads){let bestA=.055,bestYaw=null;
      for(const b of bots){if(b.dead||b.ally)continue;
        const d=Math.hypot(b.x-P.x,b.z-P.z);if(d>42||!los(P.x,P.z,b.x,b.z))continue;
        let want=Math.atan2(-(b.x-P.x),-(b.z-P.z));
        let da=want-P.yaw;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
        if(Math.abs(da)<bestA){bestA=Math.abs(da);bestYaw=da;}}
      if(bestYaw!==null)P.yaw+=bestYaw*Math.min(1,dt*7);}
    /* gravity / jump */
    if(!P.grounded){P.vy-=19*dt;P.y+=P.vy*dt;
      if(P.y<=1.68){P.y=1.68;P.vy=0;P.grounded=true;P.landDip=.16;sfx.land();
        burst(P.x,.14,P.z,12,2,0xcbb98a,.3);}}
    if(firing)shoot();
  }
  /* footsteps / low-HP heartbeat / zone ticks */
  update._stepT=(update._stepT||0)-dt;
  const movingNow=!P.dead&&P.grounded&&(Math.hypot(joy.x,joy.y)>.15||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD);
  if(movingNow&&update._stepT<=0){const spr=Math.hypot(joy.x,joy.y)>.92||keys.ShiftLeft;
    sfx.step(spr);update._stepT=spr?.3:.42;}
  update._heartT=(update._heartT||0)-dt;
  if(!P.dead&&P.hp<32&&update._heartT<=0){sfx.heartbeat();update._heartT=.95;}
  if(selMode.id==='hotzone'&&!P.dead&&Math.hypot(P.x,P.z)<8){
    update._zoneT=(update._zoneT||0)-dt;
    if(update._zoneT<=0){sfx.zoneTick();update._zoneT=.5;}}
  if(P.radarT<=0)bots.forEach(b=>{if(b.plate.material.depthTest===false)
    b.plate.material.depthTest=true;});
  if(shieldWall){shieldWall.t-=dt;
    shieldWall.mesh.material.uniforms.uT.value=matchT;
    if(shieldWall.t<=0||shieldWall.hp<=0){scene.remove(shieldWall.mesh);shieldWall=null;}}
  for(const b of bots)updateBot(b,dt);
  if((matchT*2|0)!==((matchT-dt)*2|0))updateHUD();
  syncCamera(dt);
}
function syncCamera(dt){
  const eyeY=P.dead?2.6:(P.y-(P.slideT>0?.62:P.crouch?.34:0)-P.landDip+(P.grounded&&P.speedNow>1?Math.sin(P.bob*2)*.018:0));
  camera.position.set(P.x,eyeY,P.z);
  camera.rotation.order='YXZ';
  camera.rotation.y=P.yaw+(Math.random()-.5)*shake*.012;
  camera.rotation.x=P.pitch+(Math.random()-.5)*shake*.012;
  camera.rotation.z=P.slideT>0?.1:0;
  const g=gun();
  const targetFov=P.ads?(g&&g.scope?26:SET.fov-20):SET.fov+(P.sprinting?6:0)+(P.dashT>0?11:0);
  if(Math.abs(camera.fov-targetFov)>.2){
    camera.fov=lerp(camera.fov,targetFov,1-Math.pow(.0001,dt));
    camera.updateProjectionMatrix();}
  /* viewmodel bob / sway / recoil / reload */
  const moving=Math.hypot(joy.x,joy.y)>.1||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD;
  const bobY=moving&&P.grounded?Math.abs(Math.sin(P.bob))*.022:0;
  const bobX=moving&&P.grounded?Math.sin(P.bob)*.014:0;
  const adsT=P.ads?1:0;
  viewGun.position.x=lerp(viewGun.position.x,lerp(.22,0,adsT)+bobX,.35);
  viewGun.position.y=lerp(viewGun.position.y,
    lerp(-.23,-.152,adsT)-bobY-(P.reloadT>0?.09:0)-(P.swapT>0?.12:0),.35);
  viewGun.position.z=lerp(viewGun.position.z,lerp(-.48,-.36,adsT)+P.recoil*.55,.5);
  viewGun.rotation.x=lerp(viewGun.rotation.x,
    P.recoil*1.5+(P.reloadT>0?Math.sin((1.1-P.reloadT)/1.1*Math.PI)*.6:0)
    +(P.swapT>0?.7:0),.4);
  viewGun.rotation.z+=P.reloadT>0?Math.sin((1.1-P.reloadT)/1.1*Math.PI*2)*.18:0;
  viewGun.visible=playing&&!P.dead&&!(P.ads&&g&&g.scope)&&emoteT<=0;
  if(inspectT>0){inspectT-=dt;viewGun.rotation.y=Math.sin((1.4-inspectT)/1.4*Math.PI*2)*.9;
    viewGun.rotation.z=Math.sin((1.4-inspectT)/1.4*Math.PI)*.5;}
  else if(P.meleeT>0){P.meleeT-=dt;viewGun.rotation.z=-Math.sin((.45-P.meleeT)/.45*Math.PI)*1.6;}
  else{viewGun.rotation.y=.05;viewGun.rotation.z=0;}
  if(emoteT>0){emoteT-=dt;
    if(firing||Math.hypot(joy.x,joy.y)>.3)emoteT=0;
    playerModel.position.set(P.x,emoteKind==='sit'?.1:0,P.z);
    playerModel.rotation.y=P.yaw+Math.PI;
    const u=playerModel.userData,t=performance.now()/1000;
    if(emoteKind==='dance'){playerModel.position.y=Math.abs(Math.sin(t*7))*.16;
      u.armL.rotation.z=Math.sin(t*7)*1.4;u.armR.rotation.z=-Math.sin(t*7)*1.4;
      u.legL.rotation.x=Math.sin(t*7)*.7;u.legR.rotation.x=-Math.sin(t*7)*.7;}
    else if(emoteKind==='sit'){playerModel.scale.y=.62;
      u.legL.rotation.x=1.5;u.legR.rotation.x=1.5;
      u.kneeL.rotation.x=-.25;u.kneeR.rotation.x=-.25;}
    else if(emoteKind==='throne'){playerModel.scale.y=.78;
      u.armL.rotation.z=1.1;u.armR.rotation.z=-1.1;}
    else{u.armR.rotation.z=-2.6+Math.sin(t*6)*.5;}
    camera.position.set(P.x+Math.sin(P.yaw)*4.6,2.1,P.z+Math.cos(P.yaw)*4.6);
    camera.lookAt(P.x,1.1,P.z);
    if(emoteT<=0){playerModel.visible=false;playerModel.scale.y=1;}}
  const tpp=SET.camera==='tpp'&&!P.ads&&emoteT<=0&&playing&&!P.dead;
  playerModel.visible=tpp||emoteT>0;
  if(tpp){
    playerModel.position.set(P.x,P.y-1.68,P.z);
    playerModel.rotation.y=P.yaw;
    playerModel.scale.y=P.crouch?.74:P.slideT>0?.6:1;
    const u=playerModel.userData,sp=P.speedNow||0;
    const sw=sp>.6?Math.sin(P.bob)*.68:0;
    u.legL.rotation.x=P.grounded?sw:-.7;
    u.legR.rotation.x=P.grounded?-sw:.45;
    u.armR.rotation.x=.62+P.pitch*.6;
    u.armL.rotation.x=.88+P.pitch*.6;
    u.kneeL.rotation.x=sp>.6?-Math.max(0,-Math.cos(P.bob))*.85-.06:-.06;
    u.kneeR.rotation.x=sp>.6?-Math.max(0,Math.cos(P.bob))*.85-.06:-.06;
    /* over-shoulder with wall collision pull-in */
    const back=4.3,side=.85*SET.shoulder;
    _v1.set(Math.sin(P.yaw)*back+Math.cos(P.yaw)*side,0,
            Math.cos(P.yaw)*back-Math.sin(P.yaw)*side);
    let dist=1;
    for(let t=.15;t<=1;t+=.12){
      if(solidAt(P.x+_v1.x*t,P.z+_v1.z*t,.25)){dist=Math.max(.18,t-.12);break;}}
    camera.position.set(P.x+_v1.x*dist,eyeY+1.05,P.z+_v1.z*dist);
    camera.lookAt(P.x-Math.sin(P.yaw)*9,eyeY+P.pitch*7,P.z-Math.cos(P.yaw)*9);
    viewGun.visible=false;}
  const flash=viewGun.userData.flash;
  if(flash){flash.visible=muzzleT>0;
    if(flash.visible){flash.rotation.z=Math.random()*Math.PI;
      const sc=rand(.8,1.35);flash.scale.set(sc,sc,sc);}}
}

/* ---------------- minimap / compass ---------------- */
const mm=$('minimap').getContext('2d');
function drawMinimap(){
  const s=104/GRID;mm.clearRect(0,0,104,104);
  mm.fillStyle='rgba(16,22,40,.9)';mm.fillRect(0,0,104,104);
  for(let y=0;y<GRID;y++)for(let x=0;x<GRID;x++)
    if(MAP[y][x]==='1'){mm.fillStyle='#46537a';mm.fillRect(x*s,y*s,s-1,s-1);}
  const px=x=>(x+ARENA/2)/CELL*s;
  if(selMode.id==='hotzone'){mm.fillStyle='rgba(255,140,46,.5)';
    mm.beginPath();mm.arc(52,52,8/CELL*s,0,7);mm.fill();}
  for(const b of bots){if(b.dead)continue;
    if(!b.ally&&P.radarT<=0){
      if(selOp.id!=='recon')continue;
      if(Math.hypot(b.x-P.x,b.z-P.z)>22)continue;}
    mm.fillStyle=b.ally?'#5ec8ff':'#ff4444';
    mm.beginPath();mm.arc(px(b.x),px(b.z),3,0,7);mm.fill();}
  mm.fillStyle='#ffd75e';mm.beginPath();mm.arc(px(P.x),px(P.z),3.6,0,7);mm.fill();
  mm.strokeStyle='#ffd75e';mm.lineWidth=2;mm.beginPath();
  mm.moveTo(px(P.x),px(P.z));
  mm.lineTo(px(P.x-Math.sin(P.yaw)*4),px(P.z-Math.cos(P.yaw)*4));mm.stroke();}
function drawCompass(){
  const el=$('compassStrip');
  if(!el.textContent){let strip='';
    for(let r=0;r<3;r++)['N','NE','E','SE','S','SW','W','NW'].forEach(d=>strip+=d+'   ');
    el.textContent=strip;}
  let deg=((-P.yaw*180/Math.PI)%360+360)%360;
  el.style.left=(-(deg/360)*600+140)+'px';}

/* ---------------- main loop ---------------- */
let last=0,lobbyT=0;
function resize(){const w=innerWidth,h=innerHeight;
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener('resize',resize);
applySet();resize();applyMap();
viewGun.visible=false;
buildViewGun('ar');
let frameAcc=0,frameN=0,lastRender=0;
function loop(t){
  requestAnimationFrame(loop);
  if(SET.fpsCap&&t-lastRender<1000/SET.fpsCap-1)return;
  lastRender=t;
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  /* dynamic resolution: hold frame rate on low-end GPUs */
  if(playing&&dt>0){frameAcc+=dt;frameN++;
    if(frameN>=45){const avg=frameAcc/frameN;frameAcc=0;frameN=0;
      if(avg>1/42&&dynScale>.6){dynScale=Math.max(.6,dynScale-.12);applyQuality();}
      else if(avg<1/58&&dynScale<1){dynScale=Math.min(1,dynScale+.08);applyQuality();}}}
  if(dt>0)fps=fps*.93+(1/Math.max(dt,.001))*.07;
  if(playing&&!paused)update(dt);
  else if(!playing){ /* lobby: slow orbit around operator podium */
    lobbyT+=dt;
    previewOp.rotation.y=Math.sin(lobbyT*.45)*.55;
    const u=previewOp.userData;
    u.armR.rotation.x=.62+Math.sin(lobbyT*1.4)*.05;
    u.armL.rotation.x=.88+Math.sin(lobbyT*1.4+1)*.04;
    u.head.rotation.y=Math.sin(lobbyT*.45)*-.3;
    previewOp.position.y=Math.sin(lobbyT*1.8)*.02;
    camera.position.set(Math.sin(lobbyT*.12)*1.1,1.75,5.6);
    camera.lookAt(0,1.15,0);
    if(Math.abs(camera.fov-46)>.2){camera.fov=lerp(camera.fov,46,.06);
      camera.updateProjectionMatrix();}}
  updateFx(dt);renderTurntable(dt,t/1000);
  if(rain.visible){const rp=rainGeo.attributes.position;
    for(let i=0;i<rp.count;i++){let y=rp.getY(i)-dt*17;
      if(y<0)y=22;rp.setY(i,y);}
    rp.needsUpdate=true;}
  if(playing){drawMinimap();drawCompass();
    $('sysInfo').innerHTML=Math.round(fps)+' FPS &middot; '+(18+((matchT*7)%16|0))+' ms<br>'+
      selOp.name+' &middot; '+selOp.cls;}
  if(playing||$('menu').classList.contains('hidden'))renderer.render(scene,camera);
}
requestAnimationFrame(loop);
{const tips=['Tip: slide while sprinting, then jump to keep your momentum.',
 'Tip: BASTION takes 20% less damage. MERCY regenerates HP.',
 'Tip: headshots deal 1.8x damage. Aim high.',
 'Tip: cash buys ammo and armor mid-match for $300.',
 'Tip: SHADE reveals enemies on the minimap.'];
 if($('loadTip'))$('loadTip').textContent=tips[(Math.random()*tips.length)|0];
 let lp=12;const li=setInterval(()=>{lp=Math.min(100,lp+rand(14,30));
   if($('loadFill'))$('loadFill').style.width=lp+'%';
   if(lp>=100){clearInterval(li);
     setTimeout(()=>{const l=$('loading');if(!l)return;l.style.opacity=0;
       setTimeout(()=>l.remove(),650);},260);}},190);}
window.__nfUpdateChime=()=>sfx.updateChime();
window.__nfBoom=d=>{try{noiseHit(.5,Math.max(.05,.5-d*.016),300);}catch(_){}};
function respawnFade(){const f=$('respawnFade');if(!f)return;
  f.style.transition='none';f.style.opacity=.85;
  requestAnimationFrame(()=>{f.style.transition='opacity .7s';f.style.opacity=0;});}
window.__NF={P,bots:()=>bots,joy,startMatch,step:s=>{for(let t=0;t<s;t+=1/60)update(1/60);},barrels:()=>barrels,explodeBarrel,sel:()=>({selMode,selOp,selGun}),
  perf:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,
    quality:effectiveQuality(),dynScale,mem:navigator.deviceMemory||null})};

/* screenshot / QA hooks: ?shot=lobby | ?shot=game */
const shot=new URLSearchParams(location.search).get('shot');
if(shot&&shot!=='splash'){const l=$('loading');if(l)l.remove();}
if(shot==='game'||shot==='close'){
  startMatch();countdown=0;
  P.x=-21;P.z=25;P.yaw=-1.48;P.pitch=-.025;window.__shotFreeze=true;
  const spots=[[-9,23.5],[0,26],[9,23.5],[17,26]];
  let ei=0;
  for(const b of bots){if(!b.ally){const[x,z]=spots[ei++%4];
      b.x=x;b.z=z;b.yaw=Math.atan2(-(P.x-x),-(P.z-z));b.shootCd=99;}
    else{b.x=-15+(b.name==='PIKE'?4:b.name==='ECHO'?8:0);b.z=27.3;b.shootCd=99;}}
  if(shot==='close'){P.x=-14;P.z=24.5;P.yaw=-1.4;P.pitch=-.06;
    bots.filter(x=>x.ally).forEach((a,i)=>{a.x=-19+i*2;a.z=27.5;});
    const b=bots.find(x=>!x.ally);b.x=-9;b.z=23.5;
    b.yaw=Math.atan2(-(P.x-b.x),-(P.z-b.z));}
  P.cash=800;updateHUD();
  feed('YOU > VIPER  +$100');feed('JUNO > GHOST');
  banner('ELIMINATED VIPER');
}
if(shot==='tpp'||shot==='weapon'){
  startMatch();countdown=0;window.__shotFreeze=true;
  P.x=-14;P.z=24.5;P.yaw=-1.4;P.pitch=-.04;P.cash=800;
  bots.forEach((b,i)=>{b.x=-6+i*2.2;b.z=27.5;b.shootCd=99;
    b.yaw=Math.atan2(-(P.x-b.x),-(P.z-b.z));});
  if(shot==='tpp')SET.camera='tpp';
  else{P.pitch=.12;viewGun.position.set(.16,-.16,-.34);viewGun.rotation.y=.5;}
  updateHUD();}
