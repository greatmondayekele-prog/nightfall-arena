'use strict';
/* NIGHTFALL — original night-ops arena FPS. Self-contained raycaster, no external assets.
   Genre mechanics/HUD flow inspired by mobile arena shooters; all art, names and text original. */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
let W=0,H=0;
function resize(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);}
addEventListener('resize',resize);resize();
const $=id=>document.getElementById(id);

/* ---------- data ---------- */
const MODES=[
 {id:'squad',name:'⚔️ Squad Fight 4v4',desc:'Team respawn arena. First team to 20 eliminations.',win:20},
 {id:'hotzone',name:'🔥 Hot Zone',desc:'Hold the glowing zone to score. First to 100 points.',win:100},
 {id:'weaponmaster',name:'🎯 Weapon Master',desc:'Every elimination swaps your weapon. First to 12.',win:12},
 {id:'range',name:'🏟️ Training Range',desc:'Bots don\'t shoot back. Practice movement & aim.',win:15},
 {id:'br',name:'🪂 Battle Royale',desc:'Coming in a future update.',soon:true}];
const OPERATORS=[
 {id:'assault',name:'⚡ VOLT',cls:'ASSAULT',skill:'Overdrive Dash',desc:'Skill: lightning dash. Passive: +12% move speed.',icon:'⚡'},
 {id:'recon',name:'👁️ SHADE',cls:'RECON',skill:'Radar Ping',desc:'Skill: reveal all enemies 5s. Passive: faster ADS.',icon:'👁️'},
 {id:'defense',name:'🛡️ BASTION',cls:'DEFENSE',skill:'Aegis Shield',desc:'Skill: +60 shield. Passive: -20% damage taken.',icon:'🛡️'},
 {id:'support',name:'✚ MERCY',cls:'SUPPORT',skill:'Nano Heal',desc:'Skill: heal 50 HP. Passive: slow HP regen.',icon:'✚'}];
const GUNS=[
 {id:'ar',name:'AR · KESTREL',dmg:26,rate:.115,mag:30,reserve:90,spread:.016,recoil:.006,auto:true,desc:'Balanced auto rifle. 30/90.'},
 {id:'smg',name:'SMG · WASP',dmg:17,rate:.065,mag:32,reserve:128,spread:.028,recoil:.004,auto:true,desc:'Fast fire, close range. 32/128.'},
 {id:'shotgun',name:'SHOTGUN · MAUL',dmg:11,rate:.85,mag:6,reserve:24,spread:.07,recoil:.03,auto:false,pellets:7,desc:'7 pellets, devastating close. 6/24.'},
 {id:'sniper',name:'SNIPER · LANCE',dmg:95,rate:1.25,mag:5,reserve:20,spread:.001,recoil:.05,auto:false,scope:true,desc:'One-shot power, ADS scope. 5/20.'},
 {id:'pistol',name:'PISTOL · P-9',dmg:20,rate:.22,mag:12,reserve:48,spread:.014,recoil:.008,auto:false,desc:'Secondary sidearm. 12/48.'}];
let selMode=MODES[0],selOp=OPERATORS[0],selGun=GUNS[0];
function cardRow(el,items,get,set){el.innerHTML='';items.forEach(it=>{const d=document.createElement('div');
 d.className='card'+(get()===it?' sel':'')+(it.soon?' soon':'');
 d.innerHTML=`<b>${it.name}</b><span>${it.cls?it.cls+' · ':''}${it.desc}</span>`;
 d.onclick=()=>{if(it.soon)return;set(it);cardRow(el,items,get,set);beep(600,.05,'square',.03);};el.appendChild(d);});}
cardRow($('modeCards'),MODES,()=>selMode,v=>selMode=v);
cardRow($('opCards'),OPERATORS,()=>selOp,v=>selOp=v);
cardRow($('gunCards'),GUNS.slice(0,4),()=>selGun,v=>selGun=v);
$('btnSize').oninput=e=>document.documentElement.style.setProperty('--btnScale',e.target.value/100);
$('btnOpacity').oninput=e=>document.documentElement.style.setProperty('--btnOpacity',e.target.value/100);

/* ---------- map ---------- */
const MAP=["1111111111111111","1000000000000001","1011000110001101","1000000000000001",
"1000111111110001","1000100000010001","1000100110010001","1000000110000001",
"1000000110000001","1000100110010001","1000100000010001","1000111111110001",
"1000000000000001","1011000110001101","1000000000000001","1111111111111111"];
const solid=(x,y)=>(x<0||y<0||x>=16||y>=16||MAP[y|0][x|0]==='1');
function los(x0,y0,x1,y1){const d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d*8);
 for(let i=1;i<n;i++){const t=i/n;if(solid(x0+(x1-x0)*t,y0+(y1-y0)*t))return false;}return true;}
function wallTex(base,trim){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,128,128);g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=3;
 g.strokeRect(4,4,120,120);g.beginPath();g.moveTo(64,4);g.lineTo(64,124);g.stroke();
 g.fillStyle=trim;g.fillRect(0,0,128,8);g.fillRect(0,120,128,8);
 g.fillStyle='rgba(140,180,255,.10)';g.fillRect(8,12,48,50);
 for(let i=0;i<220;i++){g.fillStyle=`rgba(200,220,255,${Math.random()*.06})`;g.fillRect(Math.random()*128,Math.random()*128,2,2);}
 return c;}
const TEX=[wallTex('#2b3247','#c9a227'),wallTex('#20263a','#5ec8ff')];
function botSprite(color,trim){const c=document.createElement('canvas');c.width=96;c.height=128;const g=c.getContext('2d');
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(48,122,30,6,0,0,7);g.fill();
 g.fillStyle='#12141c';g.fillRect(34,78,12,44);g.fillRect(52,78,12,44);
 g.fillStyle=color;g.fillRect(28,38,40,46);
 g.fillStyle='#0b0c12';g.fillRect(28,58,40,8);g.fillStyle=trim;g.fillRect(44,44,8,8);
 g.fillStyle=color;g.fillRect(16,40,12,34);g.fillRect(68,40,12,34);
 g.fillStyle='#c8956c';g.beginPath();g.arc(48,26,14,0,7);g.fill();
 g.fillStyle='#0e1018';g.fillRect(33,10,30,12);g.fillRect(33,24,30,6);
 g.fillStyle=trim;g.fillRect(36,26,24,3);
 g.fillStyle='#1a1c26';g.fillRect(58,52,34,7);g.fillRect(84,48,5,6);return c;}
const ENEMY_TEX=botSprite('#7a2430','#ff5a5a'),ALLY_TEX=botSprite('#24507a','#5ec8ff');
const SPAWNS=[[1.5,1.5],[14.5,1.5],[1.5,14.5],[14.5,14.5],[8,1.5],[8,14.5],[1.5,8],[14.5,8]];

/* ---------- state ---------- */
const P={x:8,y:13.5,a:-Math.PI/2,hp:100,shield:0,kills:0,deaths:0,cash:0,dead:0,jumpT:0,slideT:0,crouch:false,
 skillCd:0,healCd:0,dashT:0,radarT:0,reloadT:0,fireCd:0,bob:0,streak:0,ads:false,gunIdx:0,loadout:[]};
let bots=[],playing=false,countdown=0,last=0,muzzle=0,shake=0,matchT=0,teamScore=0,enemyScore=0,zoneScore=0,zoneEnemy=0,fps=60;
function newLoadout(){return[{...selGun,ammo:selGun.mag,res:selGun.reserve},
 {...GUNS[4],ammo:GUNS[4].mag,res:GUNS[4].reserve}];}
const gun=()=>P.loadout[P.gunIdx];
function spawnBot(name,ally){const s=SPAWNS[(Math.random()*SPAWNS.length)|0];
 return{x:s[0]+(Math.random()-.5),y:s[1]+(Math.random()-.5),a:Math.random()*7,hp:100,name,ally,
 tex:ally?ALLY_TEX:ENEMY_TEX,kills:0,dead:0,shootCd:1+Math.random(),strafe:1,strafeT:0,flash:0};}
function resetMatch(){Object.assign(P,{x:8,y:13.5,a:-Math.PI/2,hp:100,shield:0,kills:0,deaths:0,cash:500,dead:0,
 skillCd:0,healCd:0,reloadT:0,streak:0,gunIdx:0,loadout:newLoadout()});
 bots=[spawnBot('JUNO',1),spawnBot('PIKE',1),spawnBot('ECHO',1),
 spawnBot('VIPER',0),spawnBot('GHOST',0),spawnBot('RAZOR',0),spawnBot('HAVOC',0)];
 teamScore=enemyScore=zoneScore=zoneEnemy=0;matchT=0;countdown=3;
 $('skillBtn').firstChild.textContent=selOp.icon;updateHUD();}
function banner(t){const b=$('banner');b.textContent=t;b.style.opacity=1;setTimeout(()=>b.style.opacity=0,1500);}
function feed(t){const f=$('killfeed'),d=document.createElement('div');d.textContent=t;f.prepend(d);
 while(f.children.length>4)f.lastChild.remove();setTimeout(()=>d.remove(),4200);}
function fmtT(s){return (s/60|0)+':'+String(s%60|0).padStart(2,'0');}
function updateHUD(){
 $('hptext').textContent=Math.max(0,Math.ceil(P.hp))+(P.shield>0?'  +'+Math.ceil(P.shield)+' 🛡️':'')+'  ·  Lv.1';
 $('hpfill').style.width=Math.max(0,P.hp)+'%';
 $('shieldfill').style.width=Math.min(100,P.shield)+'%';
 const g=gun();if(g){$('ammo').innerHTML=(P.reloadT>0?'···':g.ammo)+' <small>/ '+g.res+'</small>';
  $('weaponName').textContent=g.name;}
 const score=selMode.id==='hotzone'?`🔥 ZONE ${zoneScore|0} — ${zoneEnemy|0}`:
  `🔵 ${teamScore} — ${enemyScore} 🔴`;
 $('teamInfo').innerHTML=`${score}<br><span class="cash">$${P.cash}</span> · ⏱ ${fmtT(matchT)}<br>${selMode.name.split(' ').slice(1).join(' ')}`;
 $('skillCd').textContent=P.skillCd>0?Math.ceil(P.skillCd)+'s':'';
 $('healCd').textContent=P.healCd>0?Math.ceil(P.healCd)+'s':'';
}
let AC=null;function beep(f,d,type,v){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
 const o=AC.createOscillator(),g=AC.createGain();o.type=type||'square';o.frequency.value=f;
 g.gain.setValueAtTime(v||.05,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
 o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}

/* ---------- input ---------- */
const keys={},joy={x:0,y:0,id:null};let firing=false,lookId=null,lookX=0,lookY=0,pitch=0;
addEventListener('keydown',e=>{keys[e.code]=true;
 if(e.code==='Space')jump();if(e.code==='KeyC')slide();if(e.code==='KeyQ')skill();
 if(e.code==='KeyF')heal();if(e.code==='KeyR')reload();
 if(e.code==='Digit1')swap(0);if(e.code==='Digit2')swap(1);});
addEventListener('keyup',e=>keys[e.code]=false);
cv.addEventListener('click',()=>{if(playing&&matchMedia('(pointer:fine)').matches)cv.requestPointerLock&&cv.requestPointerLock();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===cv){
 P.a+=e.movementX*.0022;pitch=Math.max(-.35,Math.min(.35,pitch-e.movementY*.0016));}});
cv.addEventListener('mousedown',e=>{if(e.button===0)firing=true;if(e.button===2)P.ads=true;});
addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)P.ads=false;});
cv.addEventListener('contextmenu',e=>e.preventDefault());
const joyEl=$('joy'),knob=$('joyKnob');
joyEl.addEventListener('touchstart',e=>joy.id=e.changedTouches[0].identifier,{passive:true});
addEventListener('touchmove',e=>{for(const t of e.changedTouches){
 if(t.identifier===joy.id){const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(t.clientX-cx)/(r.width/2),dy=(t.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);
  if(m>1){dx/=m;dy/=m;}joy.x=dx;joy.y=dy;knob.style.transform=`translate(${dx*38}px,${dy*38}px)`;}
 else if(t.identifier===lookId){P.a+=(t.clientX-lookX)*.005;
  pitch=Math.max(-.35,Math.min(.35,pitch-(t.clientY-lookY)*.003));lookX=t.clientX;lookY=t.clientY;}}},{passive:true});
addEventListener('touchend',e=>{for(const t of e.changedTouches){
 if(t.identifier===joy.id){joy.id=null;joy.x=joy.y=0;knob.style.transform='';}
 if(t.identifier===lookId)lookId=null;}});
cv.addEventListener('touchstart',e=>{for(const t of e.changedTouches)
 if(t.clientX>W*.35&&lookId===null){lookId=t.identifier;lookX=t.clientX;lookY=t.clientY;}},{passive:true});
function hold(id,on,off){const el=$(id);
 el.addEventListener('touchstart',e=>{e.preventDefault();on();},{passive:false});
 el.addEventListener('touchend',e=>{e.preventDefault();off&&off();},{passive:false});
 el.addEventListener('mousedown',on);el.addEventListener('mouseup',()=>off&&off());}
hold('fireBtn',()=>firing=true,()=>firing=false);
hold('adsBtn',()=>P.ads=!P.ads);
hold('jumpBtn',()=>jump());hold('crouchBtn',()=>slide());
hold('reloadBtn',()=>reload());hold('swapBtn',()=>swap(1-P.gunIdx));
hold('skillBtn',()=>skill());hold('healBtn',()=>heal());hold('buyBtn',()=>buy());

function jump(){if(playing&&countdown<=0&&P.jumpT<=0&&!P.dead){P.jumpT=.55;beep(300,.08,'sine',.03);}}
function slide(){if(!playing||P.dead)return;
 if(P.slideT<=0){P.slideT=.65;beep(500,.12,'sawtooth',.03);}P.crouch=!P.crouch;}
function swap(i){if(P.gunIdx!==i){P.gunIdx=i;P.reloadT=0;beep(450,.06,'square',.03);updateHUD();}}
function reload(){const g=gun();if(playing&&P.reloadT<=0&&g.ammo<g.mag&&g.res>0){P.reloadT=1.1;beep(200,.1,'square',.03);updateHUD();}}
function buy(){if(P.cash>=300){P.cash-=300;P.loadout.forEach(g=>g.res+=g.reserve);P.shield=Math.min(60,P.shield+40);
 banner('🛒 AMMO + ARMOR');beep(1000,.12,'square',.05);updateHUD();}else banner('NEED $300');}
function skill(){if(!playing||P.dead||P.skillCd>0)return;
 if(selOp.id==='assault'){P.dashT=.24;P.skillCd=6;banner('⚡ OVERDRIVE DASH');}
 if(selOp.id==='recon'){P.radarT=5;P.skillCd=12;banner('👁️ RADAR PING');}
 if(selOp.id==='defense'){P.shield=60;P.skillCd=14;banner('🛡️ AEGIS SHIELD');}
 if(selOp.id==='support'){P.hp=Math.min(100,P.hp+50);P.skillCd=12;banner('✚ NANO HEAL');}
 beep(750,.15,'sawtooth',.05);updateHUD();}
function heal(){if(!playing||P.dead||P.healCd>0||P.hp>=100)return;
 P.hp=Math.min(100,P.hp+35);P.healCd=10;banner('✚ +35 HP');beep(880,.12,'sine',.05);updateHUD();}
function move(ent,dx,dy){const r=.22;
 if(!solid(ent.x+dx+Math.sign(dx)*r,ent.y))ent.x+=dx;
 if(!solid(ent.x,ent.y+dy+Math.sign(dy)*r))ent.y+=dy;}

function shoot(){const g=gun();if(P.fireCd>0||P.reloadT>0||P.dead||countdown>0)return;
 if(g.ammo<=0){reload();return;}
 g.ammo--;P.fireCd=g.rate;muzzle=.05;shake=Math.min(shake+1.4,3);
 pitch=Math.min(.35,pitch+g.recoil*(P.ads?.4:1));beep(g.scope?90:150,.07,'sawtooth',.06);
 const pellets=g.pellets||1;
 for(let p=0;p<pellets;p++){
  const spread=(Math.random()-.5)*2*g.spread*(P.ads?.25:1),ang=P.a+spread;
  let best=null,bestD=1e9;
  for(const b of bots){if(b.dead||b.ally)continue;const dx=b.x-P.x,dy=b.y-P.y,d=Math.hypot(dx,dy);
   let da=Math.atan2(dy,dx)-ang;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
   if(Math.abs(da)<Math.atan(.34/d)&&d<bestD&&los(P.x,P.y,b.x,b.y)){best=b;bestD=d;}}
  if(best){const fall=bestD<5?1:bestD<10?.75:.5;
   best.hp-=g.dmg*fall;best.flash=.12;
   const hm=$('hitmarker');hm.style.opacity=1;setTimeout(()=>hm.style.opacity=0,90);beep(900,.04,'square',.035);
   if(best.hp<=0&&!best.dead)killBot(best,'YOU');}}
 if(!g.auto)firing=false;
 updateHUD();}
function killBot(b,by){b.dead=2.5;b.hp=100;teamScore++;
 if(by==='YOU'){P.kills++;P.cash+=100;P.streak++;
  feed('YOU ▸ '+b.name+'  +$100');
  banner(P.streak>=3?'🔥 '+P.streak+' KILL STREAK!':'ELIMINATED '+b.name);
  beep(1200,.18,'square',.06);
  if(selMode.id==='weaponmaster'){const next=GUNS[(GUNS.indexOf(gun())+1)%4];
   P.loadout[0]={...next,ammo:next.mag,res:next.reserve};P.gunIdx=0;banner('🎯 '+next.name);}}
 else feed(by+' ▸ '+b.name);
 checkWin();updateHUD();}
function hurtPlayer(dmg,from){if(P.dead||selMode.id==='range')return;
 if(selOp.id==='defense')dmg*=.8;
 if(P.shield>0){const absorbed=Math.min(P.shield,dmg);P.shield-=absorbed;dmg-=absorbed;}
 P.hp-=dmg;shake=Math.min(shake+2,5);
 const f=$('dmgflash');f.style.opacity=1;setTimeout(()=>f.style.opacity=0,120);
 const dd=$('dmgDir');let da=Math.atan2(from.y-P.y,from.x-P.x)-P.a;
 dd.style.transform=`rotate(${da}rad)`;dd.style.opacity=1;setTimeout(()=>dd.style.opacity=0,500);
 beep(90,.12,'sawtooth',.05);
 if(P.hp<=0){P.dead=3;P.deaths++;P.streak=0;enemyScore++;from.kills++;
  feed(from.name+' ▸ YOU');checkWin();}
 updateHUD();}
function checkWin(){let over=false,won=false;
 if(selMode.id==='hotzone'){over=zoneScore>=selMode.win||zoneEnemy>=selMode.win;won=zoneScore>=selMode.win;}
 else if(selMode.id==='weaponmaster'||selMode.id==='range'){over=P.kills>=selMode.win;won=true;}
 else{over=teamScore>=selMode.win||enemyScore>=selMode.win;won=teamScore>=selMode.win;}
 if(over&&playing){playing=false;document.exitPointerLock&&document.exitPointerLock();
  const mvp=[{name:'YOU',kills:P.kills},...bots].sort((a,b)=>b.kills-a.kills)[0];
  $('endTitle').textContent=won?'🏆 VICTORY':'DEFEAT';
  $('endStats').innerHTML=`${selMode.name}<br>Kills ${P.kills} · Deaths ${P.deaths} · K/D ${(P.kills/Math.max(1,P.deaths)).toFixed(2)}<br>⭐ MVP: ${mvp.name} (${mvp.kills} kills) · Cash $${P.cash}`;
  $('endScreen').classList.remove('hidden');}}

function update(dt){
 if(countdown>0){countdown-=dt;banner(countdown>0?Math.ceil(countdown):'FIGHT!');if(countdown>0)return;}
 matchT+=dt;
 P.fireCd-=dt;P.skillCd-=dt;P.healCd-=dt;P.radarT-=dt;
 if(P.jumpT>0)P.jumpT-=dt;if(P.slideT>0)P.slideT-=dt;if(muzzle>0)muzzle-=dt;
 shake*=Math.pow(.001,dt);
 if(selOp.id==='support'&&!P.dead)P.hp=Math.min(100,P.hp+dt*1.2);
 if(P.reloadT>0){P.reloadT-=dt;if(P.reloadT<=0){const g=gun(),take=Math.min(g.mag-g.ammo,g.res);
  g.ammo+=take;g.res-=take;updateHUD();}}
 if(selMode.id==='hotzone'&&!P.dead){
  const inZone=Math.hypot(P.x-8,P.y-8)<2.2;
  const enemiesIn=bots.some(b=>!b.ally&&!b.dead&&Math.hypot(b.x-8,b.y-8)<2.2);
  if(inZone&&!enemiesIn)zoneScore+=dt*4;
  if(enemiesIn&&!inZone)zoneEnemy+=dt*4;
  if(((zoneScore|0)%25===0&&zoneScore>1)||zoneEnemy>=selMode.win)checkWin();
 }
 if(P.dead>0){P.dead-=dt;$('respawn').style.display='block';
  $('respawn').textContent='RESPAWN IN '+Math.ceil(P.dead);
  if(P.dead<=0){$('respawn').style.display='none';
   const s=SPAWNS[(Math.random()*SPAWNS.length)|0];P.x=s[0];P.y=s[1];P.hp=100;updateHUD();}}
 else{
  let f=0,s=0;
  if(keys.KeyW)f+=1;if(keys.KeyS)f-=1;if(keys.KeyA)s-=1;if(keys.KeyD)s+=1;
  f+=-joy.y;s+=joy.x;
  const sprint=(keys.ShiftLeft||keys.ShiftRight||Math.hypot(joy.x,joy.y)>.92)&&f>0&&!P.ads;
  $('sprintTag').style.opacity=sprint?1:0;
  let sp=(sprint?5.6:4.0)*(selOp.id==='assault'?1.12:1)*(P.ads?.55:1)*(P.crouch&&P.slideT<=0?.6:1);
  if(P.slideT>0)sp=8.5;if(P.dashT>0){sp=13;P.dashT-=dt;}
  const m=Math.hypot(f,s);
  if(m>0){f/=Math.max(m,1);s/=Math.max(m,1);
   const ca=Math.cos(P.a),sa=Math.sin(P.a);
   move(P,(ca*f-sa*s)*sp*dt,(sa*f+ca*s)*sp*dt);P.bob+=dt*(sprint?12:9);}
  if(firing)shoot();
 }
 for(const b of bots){
  if(b.flash>0)b.flash-=dt;
  if(b.dead>0){b.dead-=dt;if(b.dead<=0){const s=SPAWNS[(Math.random()*SPAWNS.length)|0];
   b.x=s[0];b.y=s[1];b.hp=100;}continue;}
  /* pick target: enemies hunt player/allies, allies hunt enemies */
  let tx,ty,td=1e9,targetBot=null;
  const consider=(x,y,bot)=>{const d=Math.hypot(x-b.x,y-b.y);
   if(d<td&&los(b.x,b.y,x,y)){td=d;tx=x;ty=y;targetBot=bot;}};
  if(b.ally)bots.forEach(o=>{if(!o.ally&&!o.dead)consider(o.x,o.y,o);});
  else{if(!P.dead)consider(P.x,P.y,null);bots.forEach(o=>{if(o.ally&&!o.dead)consider(o.x,o.y,o);});}
  if(selMode.id==='hotzone'&&Math.random()<.004){tx=8;ty=8;td=Math.hypot(8-b.x,8-b.y);targetBot=undefined;}
  b.strafeT-=dt;if(b.strafeT<=0){b.strafeT=1+Math.random()*1.5;b.strafe*=-1;}
  if(tx!==undefined&&td<14){b.a=Math.atan2(ty-b.y,tx-b.x);
   if(td>3.4)move(b,Math.cos(b.a)*2.6*dt,Math.sin(b.a)*2.6*dt);
   move(b,Math.cos(b.a+Math.PI/2)*b.strafe*1.5*dt,Math.sin(b.a+Math.PI/2)*b.strafe*1.5*dt);
   b.shootCd-=dt;
   if(b.shootCd<=0&&targetBot!==undefined){b.shootCd=.6+Math.random()*.5;
    const hit=Math.random()<Math.max(.15,.58-td*.033);
    if(hit){if(targetBot){targetBot.hp-=16;targetBot.flash=.12;
       if(targetBot.hp<=0&&!targetBot.dead){
        if(b.ally)killBot(targetBot,b.name);
        else{targetBot.dead=2.5;targetBot.hp=100;enemyScore++;b.kills++;
         feed(b.name+' ▸ '+targetBot.name);checkWin();updateHUD();}}}
      else hurtPlayer(7+Math.random()*7,b);}
    else if(!b.ally)beep(160,.04,'sawtooth',.012);}}
  else{b.a+=(Math.random()-.5)*dt*2;
   const nx=b.x+Math.cos(b.a)*2.3*dt,ny=b.y+Math.sin(b.a)*2.3*dt;
   if(solid(nx+Math.cos(b.a)*.4,ny+Math.sin(b.a)*.4))b.a+=2.2;else move(b,nx-b.x,ny-b.y);}
 }
 if((matchT*2|0)!==((matchT-dt)*2|0))updateHUD();
}

/* ---------- render ---------- */
function render(){
 const scoped=P.ads&&gun()&&gun().scope;
 const horizon=H/2+pitch*H+(P.jumpT>0?Math.sin((.55-P.jumpT)/.55*Math.PI)*H*.07:0)
  +(P.slideT>0?H*.06:P.crouch?H*.035:0)+(Math.random()-.5)*shake*2;
 let g=ctx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,'#05070f');g.addColorStop(1,'#1a2340');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,horizon);
 /* stars + moon */
 ctx.fillStyle='rgba(255,255,255,.8)';
 for(let i=0;i<40;i++){const sx=((i*173)%100)/100*W,sy=((i*97)%40)/100*H;ctx.fillRect(sx,sy,2,2);}
 ctx.fillStyle='#f4ead0';ctx.beginPath();ctx.arc(W*.82,H*.13,26,0,7);ctx.fill();
 ctx.fillStyle='#0a0f22';ctx.beginPath();ctx.arc(W*.82+13,H*.11,22,0,7);ctx.fill();
 g=ctx.createLinearGradient(0,horizon,0,H);g.addColorStop(0,'#2c2a20');g.addColorStop(1,'#0d0c08');
 ctx.fillStyle=g;ctx.fillRect(0,horizon,W,H-horizon);
 const cols=Math.ceil(W/3),colW=W/cols,zbuf=new Float32Array(cols),fov=scoped?.22:P.ads?.45:.66;
 for(let i=0;i<cols;i++){
  const camX=2*i/cols-1,rayA=P.a+Math.atan(camX*fov);
  const rdx=Math.cos(rayA),rdy=Math.sin(rayA);
  let mx=P.x|0,my=P.y|0;
  const ddx=Math.abs(1/(rdx||1e-9)),ddy=Math.abs(1/(rdy||1e-9));
  let stepX,stepY,sdx,sdy;
  if(rdx<0){stepX=-1;sdx=(P.x-mx)*ddx;}else{stepX=1;sdx=(mx+1-P.x)*ddx;}
  if(rdy<0){stepY=-1;sdy=(P.y-my)*ddy;}else{stepY=1;sdy=(my+1-P.y)*ddy;}
  let side=0,guard=0;
  while(guard++<64){if(sdx<sdy){sdx+=ddx;mx+=stepX;side=0;}else{sdy+=ddy;my+=stepY;side=1;}
   if(solid(mx,my))break;}
  const dist=Math.max(.05,(side===0?sdx-ddx:sdy-ddy)*Math.cos(rayA-P.a));
  zbuf[i]=dist;
  const lh=H/dist,y0=horizon-lh/2;
  let wallX=side===0?P.y+(sdx-ddx)*rdy:P.x+(sdy-ddy)*rdx;wallX-=Math.floor(wallX);
  ctx.drawImage(TEX[(mx+my)&1],wallX*127,0,1.4,128,i*colW,y0,colW+1,lh);
  const shade=Math.min(.8,dist/17)+(side?.13:0);
  ctx.fillStyle=`rgba(4,6,14,${shade})`;ctx.fillRect(i*colW,y0,colW+1,lh);
 }
 /* hot zone marker */
 if(selMode.id==='hotzone'){let da=Math.atan2(8-P.y,8-P.x)-P.a;
  while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  const d=Math.hypot(8-P.x,8-P.y);
  if(Math.abs(da)<1.1){const sx=W/2+(Math.tan(da)/fov)*(W/2),size=H/d;
   ctx.fillStyle='rgba(255,120,30,.28)';ctx.fillRect(sx-size*.5,horizon-size/2,size,size);
   ctx.fillStyle='#ffb35e';ctx.font='bold 14px system-ui';ctx.textAlign='center';
   ctx.fillText('🔥 HOT ZONE',sx,horizon-size/2-8);}}
 const sorted=bots.filter(b=>!b.dead).map(b=>({b,d:Math.hypot(b.x-P.x,b.y-P.y)}))
  .sort((a,b2)=>b2.d-a.d);
 for(const{b,d}of sorted){
  let da=Math.atan2(b.y-P.y,b.x-P.x)-P.a;
  while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
  if(Math.abs(da)>1.2||d<.3)continue;
  const sx=W/2+(Math.tan(da)/fov)*(W/2),size=H/d*.92,sy=horizon+size/2;
  const col=((sx/W)*cols)|0;if(col>=0&&col<cols&&zbuf[col]<d-.25)continue;
  ctx.drawImage(b.tex,sx-size*.36,sy-size,size*.72,size);
  if(b.flash>0){ctx.fillStyle='rgba(255,60,60,.45)';ctx.fillRect(sx-size*.36,sy-size,size*.72,size);}
  ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(sx-size*.3,sy-size-14,size*.6,6);
  ctx.fillStyle=b.ally?'#5ec8ff':'#ff5a5a';
  ctx.fillRect(sx-size*.3,sy-size-14,size*.6*Math.max(0,b.hp)/100,6);
  ctx.fillStyle='#fff';ctx.font='bold 11px system-ui';ctx.textAlign='center';
  ctx.fillText(b.name,sx,sy-size-18);
 }
 /* weapon viewmodel */
 if(!scoped){const bobY=Math.abs(Math.sin(P.bob))*8+(P.reloadT>0?30:0)+(P.ads?-H*.03:0);
  const gx=W/2+(P.ads?0:W*.09),gy=H+bobY;
  ctx.fillStyle='#14161f';ctx.beginPath();
  ctx.moveTo(gx-18,gy);ctx.lineTo(gx-10,gy-H*.25);ctx.lineTo(gx-4,gy-H*.31);
  ctx.lineTo(gx+6,gy-H*.31);ctx.lineTo(gx+13,gy-H*.23);ctx.lineTo(gx+24,gy);
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#c9a227';ctx.fillRect(gx-10,gy-H*.21,23,5);
  ctx.fillStyle='#232634';ctx.fillRect(gx-3,gy-H*.35,6,H*.06);
  if(muzzle>0){ctx.fillStyle='rgba(255,200,60,.95)';ctx.beginPath();
   ctx.arc(gx,gy-H*.37,16+Math.random()*12,0,7);ctx.fill();
   ctx.fillStyle='rgba(255,240,180,.9)';ctx.beginPath();ctx.arc(gx,gy-H*.37,7,0,7);ctx.fill();}}
 else{ctx.fillStyle='rgba(0,0,0,.92)';
  ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(W/2,H/2,H*.42,0,7,true);ctx.fill('evenodd');
  ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.beginPath();
  ctx.moveTo(W/2-H*.42,H/2);ctx.lineTo(W/2+H*.42,H/2);
  ctx.moveTo(W/2,H/2-H*.42);ctx.lineTo(W/2,H/2+H*.42);ctx.stroke();}
 drawMinimap();drawCompass();
 $('sysInfo').innerHTML=`⚙️ ${fps|0} FPS · ${20+(Math.random()*14|0)}ms<br>${selOp.name} · ${selOp.cls}`;
}
function drawCompass(){const dirs=['N','NE','E','SE','S','SW','W','NW'];
 let strip='';for(let r=0;r<3;r++)dirs.forEach(d=>strip+=d+' · ');
 const el=$('compassStrip');el.textContent=strip;
 const deg=((P.a*180/Math.PI)+90+360)%360;
 el.style.left=(-(deg/360)*620+120)+'px';}
function drawMinimap(){const mm=$('minimap'),g=mm.getContext('2d'),s=104/16;
 g.clearRect(0,0,104,104);
 for(let y=0;y<16;y++)for(let x=0;x<16;x++)
  if(MAP[y][x]==='1'){g.fillStyle='#3d4767';g.fillRect(x*s,y*s,s,s);}
 if(selMode.id==='hotzone'){g.fillStyle='rgba(255,120,30,.55)';
  g.beginPath();g.arc(8*s,8*s,2.2*s,0,7);g.fill();}
 for(const b of bots){if(b.dead)continue;
  if(!b.ally&&P.radarT<=0&&selOp.id!=='recon')continue;
  if(!b.ally&&selOp.id==='recon'&&P.radarT<=0&&Math.hypot(b.x-P.x,b.y-P.y)>6)continue;
  g.fillStyle=b.ally?'#5ec8ff':'#ff4444';g.beginPath();g.arc(b.x*s,b.y*s,3,0,7);g.fill();}
 g.fillStyle='#ffd75e';g.beginPath();g.arc(P.x*s,P.y*s,3.5,0,7);g.fill();
 g.strokeStyle='#ffd75e';g.beginPath();g.moveTo(P.x*s,P.y*s);
 g.lineTo((P.x+Math.cos(P.a))*s,(P.y+Math.sin(P.a))*s);g.stroke();}

function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
 if(dt>0)fps=fps*.92+(1/Math.max(dt,.001))*.08;
 if(playing)update(dt);render();}
requestAnimationFrame(loop);
function startMatch(){$('menu').classList.add('hidden');$('endScreen').classList.add('hidden');
 resetMatch();playing=true;}
$('playBtn').onclick=startMatch;
$('againBtn').onclick=startMatch;
$('lobbyBtn').onclick=()=>{$('endScreen').classList.add('hidden');$('menu').classList.remove('hidden');};
resetMatch();playing=false;countdown=0;

$('settingsBtn').onclick=()=>{const p=$('settingsPanel');p.style.display=p.style.display==='none'?'block':'none';};
