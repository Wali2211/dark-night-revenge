// Dark Night Revenge v1 — original game. Three.js night-city arena.
// All art/audio generated in code. No external assets.
import * as THREE from '../vendor/three.module.min.js';

const $ = id => document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const WORLD=260; // half-extent

// ---------- Settings / save ----------
const settings={quality:'med',sens:1,hand:'right',btnSize:1,btnOpacity:.85,sound:true,rain:true};
try{Object.assign(settings,JSON.parse(localStorage.getItem('dnr_settings')||'{}'));}catch(e){}
let save={money:0,xp:0,level:1,mission:0,bestWave:0};
try{Object.assign(save,JSON.parse(localStorage.getItem('dnr_save')||'{}'));}catch(e){}
function persist(){localStorage.setItem('dnr_settings',JSON.stringify(settings));localStorage.setItem('dnr_save',JSON.stringify(save));}

// ---------- Audio (all synthesized) ----------
const AudioSys={ctx:null,master:null,engineOsc:null,engineGain:null,musicTimer:null,
 init(){ if(this.ctx||!settings.sound) return; const C=window.AudioContext||window.webkitAudioContext; if(!C)return;
  this.ctx=new C(); this.master=this.ctx.createGain(); this.master.gain.value=.5; this.master.connect(this.ctx.destination);
  // engine
  this.engineOsc=this.ctx.createOscillator(); this.engineOsc.type='sawtooth'; this.engineOsc.frequency.value=55;
  const f=this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420;
  this.engineGain=this.ctx.createGain(); this.engineGain.gain.value=0;
  this.engineOsc.connect(f); f.connect(this.engineGain); this.engineGain.connect(this.master); this.engineOsc.start();
  this.startMusic(); this.ambient();
 },
 noise(dur,freq,gain,type='lowpass'){ if(!this.ctx)return; const c=this.ctx,n=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate*dur,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);
  n.buffer=buf; const f=c.createBiquadFilter(); f.type=type; f.frequency.value=freq;
  const g=c.createGain(); g.gain.setValueAtTime(gain,c.currentTime); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);
  n.connect(f);f.connect(g);g.connect(this.master);n.start(); },
 tone(freq,dur,gain=.15,type='sine',slide=0){ if(!this.ctx)return; const c=this.ctx,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,c.currentTime); if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),c.currentTime+dur);
  g.gain.setValueAtTime(gain,c.currentTime); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+dur);
  o.connect(g);g.connect(this.master);o.start();o.stop(c.currentTime+dur); },
 shoot(){this.noise(.14,2600,.5);this.tone(150,.1,.25,'square',-90);},
 enemyShoot(){this.noise(.1,1700,.16);},
 hit(){this.tone(220,.08,.18,'square',-120);},
 hurt(){this.tone(110,.18,.3,'sawtooth',-50);this.noise(.15,700,.25);},
 pickup(){this.tone(660,.12,.16);setTimeout(()=>this.tone(990,.16,.16),80);},
 cash(){this.tone(1320,.09,.14,'triangle');setTimeout(()=>this.tone(1760,.14,.14,'triangle'),70);},
 boom(){this.noise(.6,300,.8);this.tone(60,.5,.5,'sine',-30);},
 reloadS(){this.noise(.06,3000,.15,'highpass');setTimeout(()=>this.noise(.06,2200,.18,'highpass'),180);},
 ambient(){ if(!this.ctx)return; const c=this.ctx,n=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);
  let last=0; for(let i=0;i<d.length;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3;}
  n.buffer=buf;n.loop=true; const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
  const g=c.createGain();g.gain.value=.035; n.connect(f);f.connect(g);g.connect(this.master);n.start(); },
 startMusic(){ // generated dark synth loop: Am - F - C - G bass + sparse lead
  const bass=[55,43.65,65.41,49], lead=[220,261.63,329.63,392,440,392,329.63,261.63]; let step=0;
  const tick=()=>{ if(!this.ctx)return; const bar=Math.floor(step/8)%4;
    if(step%2===0)this.tone(bass[bar],.42,.16,'triangle');
    if(step%4===2)this.tone(bass[bar]*2,.3,.07,'sawtooth');
    if(Math.random()<.55)this.tone(lead[step%8]*(bar===1?.89:1),.34,.045,'sine');
    if(step%2===1)this.noise(.03,7000,.025,'highpass');
    step++; };
  tick(); this.musicTimer=setInterval(tick,300); },
 setEngine(on,speed){ if(!this.ctx)return; const t=this.ctx.currentTime;
  this.engineGain.gain.linearRampToValueAtTime(on?.07+Math.abs(speed)*.004:0,t+.1);
  this.engineOsc.frequency.linearRampToValueAtTime(55+Math.abs(speed)*4.2,t+.1); }
};

// ---------- Renderer / scene ----------
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x070b1d);
scene.fog=new THREE.FogExp2(0x0a0f26,.0062);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900);
function applyQuality(){
 const pr={low:1,med:Math.min(devicePixelRatio,1.6),high:Math.min(devicePixelRatio,2.2)}[settings.quality];
 renderer.setPixelRatio(pr); renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=settings.quality==='high';
 if(rain)rain.visible=settings.rain&&settings.quality!=='low';
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();applyQuality();});

scene.add(new THREE.HemisphereLight(0x8899ff,0x141024,.75));
const moonLight=new THREE.DirectionalLight(0xbdd0ff,1.15); moonLight.position.set(-80,140,-60); scene.add(moonLight);
const playerLight=new THREE.PointLight(0xffc37a,18,26,1.8); scene.add(playerLight);

// sky: stars + moon
{ const n=900,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),e=rand(.12,1.4),r=760;pos.set([Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcdd8ff,size:1.7,sizeAttenuation:false,fog:false})));
  const moon=new THREE.Mesh(new THREE.CircleGeometry(34,40),new THREE.MeshBasicMaterial({color:0xf4f7ff,fog:false}));
  moon.position.set(-420,430,-560);moon.lookAt(0,0,0);scene.add(moon);
  const glow=new THREE.Mesh(new THREE.CircleGeometry(58,40),new THREE.MeshBasicMaterial({color:0x8fb2ff,transparent:true,opacity:.22,fog:false}));
  glow.position.copy(moon.position).multiplyScalar(.99);glow.lookAt(0,0,0);scene.add(glow);
}

// ---------- City ----------
const colliders=[]; // {x,z,hw,hd}
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
const roadTex=canvasTexture(256,256,(x,w,h)=>{x.fillStyle='#151824';x.fillRect(0,0,w,h);
 x.fillStyle='#1c2030';for(let i=0;i<500;i++)x.fillRect(Math.random()*w,Math.random()*h,2,2);
 x.fillStyle='#e8c84a';x.fillRect(w/2-3,0,6,70);x.fillRect(w/2-3,120,6,70);x.fillRect(w/2-3,230,6,26);
 x.fillStyle='rgba(255,255,255,.5)';x.fillRect(6,0,4,h);x.fillRect(w-10,0,4,h);});
roadTex.repeat.set(1,60);
const groundTex=canvasTexture(256,256,(x,w,h)=>{x.fillStyle='#10131f';x.fillRect(0,0,w,h);
 x.strokeStyle='rgba(255,255,255,.06)';for(let i=0;i<=4;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,h);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke();}});
groundTex.repeat.set(40,40);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+160,WORLD*2+160),new THREE.MeshStandardMaterial({map:groundTex,roughness:.95}));
ground.rotation.x=-Math.PI/2;scene.add(ground);

const BLOCK=52,ROAD=16;
for(let i=-4;i<=4;i++){
 for(const rot of [0,Math.PI/2]){
  const road=new THREE.Mesh(new THREE.PlaneGeometry(ROAD,WORLD*2+120),new THREE.MeshStandardMaterial({map:roadTex,roughness:.85}));
  road.rotation.x=-Math.PI/2;road.rotation.z=rot;road.position.set(rot?0:i*(BLOCK+ROAD),.02,rot?i*(BLOCK+ROAD):0);scene.add(road);
 }
}
const winTexes=[0,1,2].map(v=>canvasTexture(128,256,(x,w,h)=>{
 x.fillStyle=['#171b2c','#1d1626','#121e26'][v];x.fillRect(0,0,w,h);
 for(let r=0;r<16;r++)for(let c=0;c<6;c++){const lit=Math.random()<.52;
  x.fillStyle=lit?['#ffd98a','#aee3ff','#ffb3c8'][Math.floor(Math.random()*3)]:'rgba(255,255,255,.07)';
  x.globalAlpha=lit?rand(.55,1):1;x.fillRect(8+c*20,10+r*15,12,9);}
 x.globalAlpha=1;}));
const roofMat=new THREE.MeshStandardMaterial({color:0x0c0f1a,roughness:1});
const neonColors=[0xff2d78,0x22d3ee,0xffc850,0x8b5cf6,0x34d399];
for(let bx=-4;bx<=4;bx++)for(let bz=-4;bz<=4;bz++){
 if(bx===0&&bz===0)continue; // central plaza
 const cx=bx*(BLOCK+ROAD),cz=bz*(BLOCK+ROAD);
 for(const [ox,oz] of [[-13,-13],[13,-13],[-13,13],[13,13]]){
  if(Math.random()<.14)continue;
  const w=rand(15,21),d=rand(15,21),h=rand(16,58)*(1-Math.max(Math.abs(bx),Math.abs(bz))*.1);
  const tex=winTexes[Math.floor(Math.random()*3)].clone();tex.needsUpdate=true;tex.repeat.set(1,Math.max(1,h/26));
  const side=new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.55,roughness:.9});
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[side,side,roofMat,roofMat,side,side]);
  b.position.set(cx+ox,h/2,cz+oz);scene.add(b);
  colliders.push({x:cx+ox,z:cz+oz,hw:w/2,hd:d/2});
  if(Math.random()<.4){const neon=new THREE.Mesh(new THREE.BoxGeometry(w*.7,.7,.3),
    new THREE.MeshBasicMaterial({color:neonColors[Math.floor(Math.random()*neonColors.length)]}));
   neon.position.set(cx+ox,rand(4,9),cz+oz+d/2+.2);scene.add(neon);}
 }
}
// streetlights (instanced poles + sprite glows)
{ const poleGeo=new THREE.CylinderGeometry(.09,.12,6,6),poleMat=new THREE.MeshStandardMaterial({color:0x2a3048});
  const spots=[];
  for(let i=-4;i<=4;i++)for(let s=-WORLD;s<=WORLD;s+=34){spots.push([i*(BLOCK+ROAD)+ROAD/2-1,s]);spots.push([s,i*(BLOCK+ROAD)-ROAD/2+1]);}
  const inst=new THREE.InstancedMesh(poleGeo,poleMat,spots.length),m=new THREE.Matrix4();
  const glowTex=canvasTexture(64,64,(x)=>{const g=x.createRadialGradient(32,32,2,32,32,32);
    g.addColorStop(0,'rgba(255,210,140,1)');g.addColorStop(1,'rgba(255,180,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
  spots.forEach(([x,z],idx)=>{m.setPosition(x,3,z);inst.setMatrixAt(idx,m);
   const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:.75,depthWrite:false}));
   sp.scale.set(7,7,1);sp.position.set(x,6.1,z);scene.add(sp);});
  scene.add(inst);
}
// rain
let rain=null;
{ const n=1400,pos=new Float32Array(n*3);
  for(let i=0;i<n;i++)pos.set([rand(-70,70),rand(0,55),rand(-70,70)],i*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  rain=new THREE.Points(g,new THREE.PointsMaterial({color:0x9fc4ff,size:.16,transparent:true,opacity:.55}));
  scene.add(rain);
}
// boundary glow wall hint
{ const wall=new THREE.Mesh(new THREE.CylinderGeometry(WORLD+34,WORLD+34,26,48,1,true),
   new THREE.MeshBasicMaterial({color:0x3550ff,transparent:true,opacity:.05,side:THREE.BackSide}));
  wall.position.y=13;scene.add(wall); }

// ---------- Characters / car ----------
function makePerson(shirt,pants,skin=0xc98d64){
 const g=new THREE.Group();
 const mat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.8});
 const torso=new THREE.Mesh(new THREE.BoxGeometry(.62,.78,.34),mat(shirt));torso.position.y=1.12;g.add(torso);
 const head=new THREE.Mesh(new THREE.BoxGeometry(.36,.4,.36),mat(skin));head.position.y=1.74;g.add(head);
 const hair=new THREE.Mesh(new THREE.BoxGeometry(.4,.14,.4),mat(0x111111));hair.position.y=1.97;g.add(hair);
 const mkLimb=(x,y,len,c)=>{const p=new THREE.Group();p.position.set(x,y,0);
   const limb=new THREE.Mesh(new THREE.BoxGeometry(.2,len,.22),mat(c));limb.position.y=-len/2;p.add(limb);g.add(p);return p;};
 const armL=mkLimb(-.42,1.44,.68,shirt),armR=mkLimb(.42,1.44,.68,shirt);
 const legL=mkLimb(-.17,.74,.74,pants),legR=mkLimb(.17,.74,.74,pants);
 const gun=new THREE.Mesh(new THREE.BoxGeometry(.09,.14,.52),mat(0x1a1a22));
 gun.position.set(0,-.68,.24);armR.add(gun);
 g.userData={armL,armR,legL,legR,torso,head};
 return g;
}
function animatePerson(g,t,speed,aiming){
 const u=g.userData,s=Math.sin(t*9)*clamp(speed/6,0,1)*.75;
 u.legL.rotation.x=s;u.legR.rotation.x=-s;
 u.armL.rotation.x=-s*.8;
 u.armR.rotation.x=aiming?-Math.PI/2+Math.sin(t*2)*.04:s*.8;
 g.position.y=Math.abs(Math.sin(t*9))*.06*clamp(speed/6,0,1);
}
function makeCar(color=0xb3122e){
 const g=new THREE.Group();
 const paint=new THREE.MeshStandardMaterial({color,metalness:.65,roughness:.32});
 const body=new THREE.Mesh(new THREE.BoxGeometry(1.9,.55,4.4),paint);body.position.y=.55;g.add(body);
 const nose=new THREE.Mesh(new THREE.BoxGeometry(1.8,.34,1),paint);nose.position.set(0,.45,2.55);g.add(nose);
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.66,.52,2.1),
   new THREE.MeshStandardMaterial({color:0x0e1626,metalness:.8,roughness:.15}));
 cabin.position.set(0,1.05,-.25);g.add(cabin);
 const spoiler=new THREE.Mesh(new THREE.BoxGeometry(1.9,.08,.5),paint);spoiler.position.set(0,1.02,-2.25);g.add(spoiler);
 const wheelGeo=new THREE.CylinderGeometry(.38,.38,.3,18),wheelMat=new THREE.MeshStandardMaterial({color:0x0a0a0e,roughness:.9});
 const hubMat=new THREE.MeshStandardMaterial({color:0xc0c8e0,metalness:.9,roughness:.25});
 const wheels=[];
 for(const [x,z] of [[-.92,1.55],[.92,1.55],[-.92,-1.55],[.92,-1.55]]){
  const w=new THREE.Group();w.position.set(x,.38,z);
  const tire=new THREE.Mesh(wheelGeo,wheelMat);tire.rotation.z=Math.PI/2;w.add(tire);
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.32,10),hubMat);hub.rotation.z=Math.PI/2;w.add(hub);
  g.add(w);wheels.push(w);
 }
 for(const x of [-.62,.62]){
  const hl=new THREE.Mesh(new THREE.BoxGeometry(.42,.16,.08),new THREE.MeshBasicMaterial({color:0xfff2c0}));
  hl.position.set(x,.58,3.06);g.add(hl);
  const tl=new THREE.Mesh(new THREE.BoxGeometry(.46,.14,.08),new THREE.MeshBasicMaterial({color:0xff2244}));
  tl.position.set(x,.66,-2.21);g.add(tl);
 }
 const beam=new THREE.SpotLight(0xffe6b0,55,46,.48,.55,1.4);
 beam.position.set(0,.8,2.9);g.add(beam);beam.target.position.set(0,0,26);g.add(beam.target);
 const under=new THREE.PointLight(0xff2d78,7,6,1.8);under.position.y=.25;g.add(under);
 g.userData={wheels};
 return g;
}
// parked traffic cars
const parkedCars=[];
for(let i=0;i<14;i++){
 const c=makeCar([0x2456c8,0x888f9e,0x123a2a,0x5b2a86,0xc86414][i%5]);
 const lane=(Math.floor(rand(-4,5)))*(BLOCK+ROAD)+(Math.random()<.5?-4.4:4.4);
 if(Math.random()<.5){c.position.set(lane,0,rand(-WORLD+20,WORLD-20));c.rotation.y=Math.random()<.5?0:Math.PI;}
 else{c.position.set(rand(-WORLD+20,WORLD-20),0,lane);c.rotation.y=Math.PI/2+(Math.random()<.5?0:Math.PI);}
 scene.add(c);parkedCars.push(c);
 colliders.push({x:c.position.x,z:c.position.z,hw:2.2,hd:2.2});
}

// ---------- Game state ----------
const player={mesh:makePerson(0x141824,0x232a44),pos:new THREE.Vector3(0,0,10),angle:Math.PI,hp:100,armor:50,
 ammo:12,mag:12,reloading:0,fireCd:0,speedNow:0};
scene.add(player.mesh);
const car={mesh:makeCar(0xb3122e),pos:new THREE.Vector3(5,0,16),angle:Math.PI,speed:0,steer:0};
car.mesh.position.copy(car.pos);scene.add(car.mesh);
let mode='foot',state='menu',camYaw=Math.PI,camPitch=.34,wave=1,kills=0,shots=0,hits=0,elapsed=0;
const enemies=[],pickups=[],particles=[],tracers=[];
const marker=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,14,24,1,true),
 new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));
marker.visible=false;scene.add(marker);

const MISSIONS=[
 {title:'ACT I — ASHES',text:'Reach the old plaza. Remember what they did.',type:'reach',x:0,z:0,reward:100},
 {title:'ACT I — FIRST BLOOD',text:'The Ash Vipers are hunting you. Survive the ambush!',type:'wave',count:5,reward:250},
 {title:'ACT II — DIRTY MONEY',text:'Collect the 5 cash drops across the district.',type:'collect',count:5,reward:400},
 {title:'ACT II — STREET WAR',text:'Break the Viper roadblock wave.',type:'wave',count:8,reward:600},
 {title:'ACT III — THE LIEUTENANT',text:'Hunt down Lieutenant Vex and end him.',type:'boss',count:6,reward:1000},
 {title:'ACT III — REVENGE',text:'Final wave. Take back the night!',type:'wave',count:12,reward:1500},
];
let missionIdx=0,missionProgress=0;
function toast(msg,ms=2400){const t=$('toast');t.textContent=msg;t.style.opacity=1;
 clearTimeout(t._h);t._h=setTimeout(()=>t.style.opacity=0,ms);}
function addMoney(n){save.money+=n;save.xp+=Math.round(n/5);
 while(save.xp>=save.level*200){save.xp-=save.level*200;save.level++;toast('⭐ LEVEL UP! Lv '+save.level);AudioSys.pickup();
  player.hp=Math.min(100,player.hp+40);}
 updateHUD();persist();}
function updateHUD(){
 $('hpBar').style.width=clamp(player.hp,0,100)+'%';$('hpNum').textContent=Math.ceil(Math.max(0,player.hp));
 $('armorBar').style.width=clamp(player.armor,0,100)+'%';$('armorNum').textContent=Math.ceil(Math.max(0,player.armor));
 $('money').textContent=save.money;$('level').textContent=save.level;$('xp').textContent=save.xp;$('wave').textContent=wave;
 $('ammo').textContent=player.reloading>0?'RELOADING':player.ammo+' / ∞';
 $('modeLabel').textContent=mode==='car'?('DRIVING · '+Math.abs(Math.round(car.speed*3.6))+' km/h · F = exit'):'ON FOOT · F = car';
 const m=MISSIONS[missionIdx];
 if(m){$('missionTitle').textContent=m.title;$('missionText').textContent=m.text+
   (m.count?` (${missionProgress}/${m.count})`:'');}
}
function spawnEnemy(boss=false){
 const a=rand(0,Math.PI*2),d=rand(38,58);
 const p=focusPos();
 const mesh=makePerson(boss?0x7a0d24:0x3a3f2a,boss?0x1a0d14:0x2a2a33,boss?0xa8704c:0xc98d64);
 if(boss)mesh.scale.setScalar(1.22);
 mesh.position.set(clamp(p.x+Math.cos(a)*d,-WORLD,WORLD),0,clamp(p.z+Math.sin(a)*d,-WORLD,WORLD));
 scene.add(mesh);
 const barBg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.14),new THREE.MeshBasicMaterial({color:0x220011,transparent:true,opacity:.75}));
 const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.09),new THREE.MeshBasicMaterial({color:boss?0xff2d55:0xffa02d}));
 barBg.position.y=2.35;bar.position.set(0,2.35,.01);mesh.add(barBg,bar);
 enemies.push({mesh,pos:mesh.position,hp:boss?420:70+wave*8,maxHp:boss?420:70+wave*8,boss,
  speed:boss?4.6:rand(3.4,4.6)+wave*.12,shootCd:rand(.8,2),walkT:rand(0,9),bar});
}
function spawnPickup(kind,x,z){
 const colors={health:0xff2d55,armor:0x2d9bff,ammo:0xffc850,cash:0x34d399};
 const mesh=new THREE.Mesh(kind==='cash'?new THREE.BoxGeometry(.7,.28,.45):new THREE.OctahedronGeometry(.42),
  new THREE.MeshStandardMaterial({color:colors[kind],emissive:colors[kind],emissiveIntensity:.65,roughness:.3}));
 mesh.position.set(x,1,z);scene.add(mesh);
 pickups.push({kind,mesh,pos:mesh.position,t:rand(0,9)});
}
function startMission(i){
 missionIdx=i;missionProgress=0;wave=i+1;marker.visible=false;
 const m=MISSIONS[i]; if(!m){victory();return;}
 if(m.type==='reach'){marker.position.set(m.x,7,m.z);marker.visible=true;}
 if(m.type==='wave')for(let k=0;k<m.count;k++)spawnEnemy(false);
 if(m.type==='boss'){spawnEnemy(true);for(let k=0;k<m.count-1;k++)spawnEnemy(false);}
 if(m.type==='collect')for(let k=0;k<m.count;k++)
   spawnPickup('cash',rand(-WORLD+30,WORLD-30),rand(-WORLD+30,WORLD-30));
 toast(m.title,2800);updateHUD();persist();
}
function completeMission(){
 const m=MISSIONS[missionIdx];addMoney(m.reward);AudioSys.cash();
 toast('✅ MISSION COMPLETE +$'+m.reward,3000);
 save.mission=missionIdx+1;persist();
 setTimeout(()=>{if(state==='playing')startMission(missionIdx+1);},1600);
}
function focusPos(){return mode==='car'?car.pos:player.pos;}
function burst(pos,color,n=14,speed=6){
 for(let i=0;i<n;i++){
  const s=new THREE.Mesh(new THREE.SphereGeometry(.06,6,6),new THREE.MeshBasicMaterial({color}));
  s.position.copy(pos);scene.add(s);
  particles.push({mesh:s,vel:new THREE.Vector3(rand(-1,1),rand(.2,1.2),rand(-1,1)).normalize().multiplyScalar(rand(speed*.4,speed)),life:rand(.3,.7)});
 }
}
function tracer(from,to,color=0xffe28a){
 const geo=new THREE.BufferGeometry().setFromPoints([from,to]);
 const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.95}));
 scene.add(line);tracers.push({line,life:.07});
}
function damagePlayer(n){
 if(state!=='playing')return;
 const absorbed=Math.min(player.armor,n*.65);player.armor-=absorbed;player.hp-=(n-absorbed);
 $('damageFlash').style.opacity=1;setTimeout(()=>$('damageFlash').style.opacity=0,130);
 AudioSys.hurt();updateHUD();
 if(player.hp<=0)gameOver(false);
}
function shoot(){
 if(state!=='playing'||mode!=='foot'||player.fireCd>0||player.reloading>0)return;
 if(player.ammo<=0){reload();return;}
 player.ammo--;player.fireCd=.22;shots++;AudioSys.shoot();
 const origin=player.pos.clone().add(new THREE.Vector3(0,1.45,0));
 const dir=new THREE.Vector3(Math.sin(player.angle),0,Math.cos(player.angle));
 burst(origin.clone().add(dir.clone().multiplyScalar(.8)),0xffc850,5,3);
 // aim assist: nearest enemy within cone
 let best=null,bestScore=1e9;
 for(const e of enemies){
  const to=e.pos.clone().sub(player.pos);to.y=0;const dist=to.length();
  if(dist>85)continue;
  const ang=Math.acos(clamp(to.normalize().dot(dir),-1,1));
  const score=ang*60+dist*.12;
  if(ang<.42&&score<bestScore){bestScore=score;best=e;}
 }
 const end=best?best.pos.clone().add(new THREE.Vector3(0,1.25,0)):origin.clone().add(dir.multiplyScalar(60));
 tracer(origin,end);
 if(best){hits++;const dmg=rand(26,40)*(best.boss?.8:1);best.hp-=dmg;AudioSys.hit();
  burst(end,0xff3355,10,5);
  best.bar.scale.x=clamp(best.hp/best.maxHp,0,1);
  if(best.hp<=0)killEnemy(best);
 }
 if(player.ammo===0)setTimeout(reload,260);
 updateHUD();
}
function killEnemy(e){
 burst(e.pos.clone().add(new THREE.Vector3(0,1.2,0)),e.boss?0xff2d55:0xffa02d,26,8);
 AudioSys.boom();scene.remove(e.mesh);
 enemies.splice(enemies.indexOf(e),1);kills++;
 addMoney(e.boss?500:60+wave*10);
 if(Math.random()<.4)spawnPickup(['health','armor','ammo'][Math.floor(Math.random()*3)],e.pos.x,e.pos.z);
 const m=MISSIONS[missionIdx];
 if(m&&(m.type==='wave'||m.type==='boss')){
  missionProgress++;
  if(missionProgress>=m.count)completeMission();else updateHUD();
 }
}
function reload(){if(player.reloading>0||player.ammo===player.mag)return;
 player.reloading=1.1;AudioSys.reloadS();updateHUD();}
function toggleCar(){
 if(mode==='foot'){
  if(player.pos.distanceTo(car.pos)<4.5){mode='car';player.mesh.visible=false;toast('🚗 Driving — Shift = boost');}
  else toast('Get closer to your car 🚗');
 }else{mode='foot';player.mesh.visible=true;
  player.pos.copy(car.pos).add(new THREE.Vector3(Math.cos(car.angle)*2.2,0,-Math.sin(car.angle)*2.2));
  AudioSys.setEngine(false,0);}
 updateHUD();
}
function collide(pos,radius){
 pos.x=clamp(pos.x,-WORLD-20,WORLD+20);pos.z=clamp(pos.z,-WORLD-20,WORLD+20);
 for(const c of colliders){
  const dx=pos.x-c.x,dz=pos.z-c.z;
  if(Math.abs(dx)<c.hw+radius&&Math.abs(dz)<c.hd+radius){
   if(c.hw+radius-Math.abs(dx)<c.hd+radius-Math.abs(dz))pos.x=c.x+Math.sign(dx||1)*(c.hw+radius);
   else pos.z=c.z+Math.sign(dz||1)*(c.hd+radius);
   if(mode==='car'&&Math.abs(car.speed)>9){damagePlayer(4);car.speed*=.45;burst(pos.clone().setY(1),0xffc850,12,7);AudioSys.boom();}
   else if(mode==='car')car.speed*=.7;
  }
 }
}

// ---------- Input ----------
const keys={};let joyVec={x:0,y:0},touchSprint=false;
addEventListener('keydown',e=>{keys[e.code]=true;
 if(e.code==='Space'){e.preventDefault();shoot();}
 if(e.code==='KeyR')reload();
 if(e.code==='KeyF'&&state==='playing')toggleCar();
 if(e.code==='KeyP'||e.code==='Escape')togglePause();
});
addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastPX=0,lastPY=0,downAt=0,moved=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastPX=e.clientX;lastPY=e.clientY;downAt=performance.now();moved=0;});
addEventListener('pointermove',e=>{if(!dragging||state!=='playing')return;
 const dx=e.clientX-lastPX,dy=e.clientY-lastPY;lastPX=e.clientX;lastPY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
 camYaw-=dx*.005*settings.sens;camPitch=clamp(camPitch+dy*.0035*settings.sens,.08,.95);});
addEventListener('pointerup',e=>{dragging=false;
 if(state==='playing'&&performance.now()-downAt<240&&moved<7&&e.target===canvas)shoot();});
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
const joyBase=$('joyBase'),joyKnob=$('joyKnob');let joyId=null;
joyBase.addEventListener('pointerdown',e=>{joyId=e.pointerId;joyBase.setPointerCapture(joyId);joyMove(e);});
joyBase.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
const joyEnd=e=>{if(e.pointerId===joyId){joyId=null;joyVec={x:0,y:0};joyKnob.style.transform='translate(-50%,-50%)';}};
joyBase.addEventListener('pointerup',joyEnd);joyBase.addEventListener('pointercancel',joyEnd);
function joyMove(e){const r=joyBase.getBoundingClientRect();
 let dx=(e.clientX-(r.left+r.width/2))/(r.width/2),dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
 const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}
 joyVec={x:dx,y:dy};
 joyKnob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`;}
document.querySelectorAll('.tBtn').forEach(b=>{
 const act=b.dataset.act;
 b.addEventListener('pointerdown',e=>{e.preventDefault();
  if(act==='fire')shoot(); if(act==='enter')toggleCar();
  if(act==='reload')reload(); if(act==='sprint')touchSprint=true;});
 b.addEventListener('pointerup',()=>{if(act==='sprint')touchSprint=false;});
});
// gamepad (basic): left stick move, RT fire, Y enter, RB reload
let padPrev=[];
function pollGamepad(){
 const gp=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);
 if(!gp||state!=='playing')return null;
 const ax=Math.abs(gp.axes[0])>.18?gp.axes[0]:0,ay=Math.abs(gp.axes[1])>.18?gp.axes[1]:0;
 camYaw-=(Math.abs(gp.axes[2])>.18?gp.axes[2]:0)*.045*settings.sens;
 const press=i=>gp.buttons[i]&&gp.buttons[i].pressed;
 if(press(7)&&!padPrev[7])shoot();
 if(press(3)&&!padPrev[3])toggleCar();
 if(press(5)&&!padPrev[5])reload();
 if(press(9)&&!padPrev[9])togglePause();
 padPrev=gp.buttons.map(b=>b.pressed);
 return {x:ax,y:ay,sprint:press(10)};
}

// ---------- Flow ----------
function resetRun(fromSave){
 for(const e of enemies)scene.remove(e.mesh);enemies.length=0;
 for(const p of pickups)scene.remove(p.mesh);pickups.length=0;
 player.hp=100;player.armor=50;player.ammo=player.mag;player.pos.set(0,0,10);player.angle=Math.PI;
 car.pos.set(5,0,16);car.angle=Math.PI;car.speed=0;mode='foot';player.mesh.visible=true;
 camYaw=Math.PI;kills=0;shots=0;hits=0;elapsed=0;
 if(!fromSave){save.mission=0;}
 startMission(clamp(save.mission||0,0,MISSIONS.length-1));
}
function startGame(fromSave){
 AudioSys.init();if(AudioSys.ctx&&AudioSys.ctx.state==='suspended')AudioSys.ctx.resume();
 $('menu').classList.add('hidden');$('gameover').classList.add('hidden');$('pause').classList.add('hidden');
 $('hud').classList.remove('hidden');state='playing';resetRun(fromSave);updateHUD();
 toast('🌙 DARK NIGHT REVENGE',2600);
}
function togglePause(){
 if(state==='playing'){state='paused';$('pause').classList.remove('hidden');AudioSys.setEngine(false,0);}
 else if(state==='paused'){state='playing';$('pause').classList.add('hidden');}
}
function gameOver(won){
 state='over';AudioSys.setEngine(false,0);
 save.bestWave=Math.max(save.bestWave,wave);persist();
 $('goTitle').textContent=won?'👑 THE NIGHT IS YOURS':'THE NIGHT WINS… THIS TIME';
 $('goStats').innerHTML=`Kills <b>${kills}</b> · Accuracy <b>${shots?Math.round(hits/shots*100):0}%</b> · Wave <b>${wave}</b><br>Money <b>$${save.money}</b> · Level <b>${save.level}</b> · Time <b>${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}</b>`;
 $('gameover').classList.remove('hidden');
}
function victory(){addMoney(2000);gameOver(true);}
$('startBtn').onclick=()=>startGame(false);
$('continueBtn').onclick=()=>startGame(true);
$('pauseBtn').onclick=togglePause;
$('resumeBtn').onclick=togglePause;
$('restartBtn').onclick=()=>startGame(false);
$('retryBtn').onclick=()=>startGame(true);
const toMenu=()=>{state='menu';$('pause').classList.add('hidden');$('gameover').classList.add('hidden');
 $('hud').classList.add('hidden');$('menu').classList.remove('hidden');};
$('quitBtn').onclick=toMenu;$('goMenuBtn').onclick=toMenu;
// settings wiring
function syncSettingsUI(){
 $('qualitySel').value=settings.quality;$('sensRange').value=settings.sens*100;
 $('handSel').value=settings.hand;$('btnSizeRange').value=settings.btnSize*100;
 $('btnOpacityRange').value=settings.btnOpacity*100;
 $('soundChk').checked=settings.sound;$('rainChk').checked=settings.rain;
 document.body.classList.toggle('leftHand',settings.hand==='left');
 document.documentElement.style.setProperty('--btnScale',settings.btnSize);
 document.documentElement.style.setProperty('--btnOpacity',settings.btnOpacity);
 applyQuality();
}
$('qualitySel').onchange=e=>{settings.quality=e.target.value;persist();syncSettingsUI();};
$('sensRange').oninput=e=>{settings.sens=e.target.value/100;persist();};
$('handSel').onchange=e=>{settings.hand=e.target.value;persist();syncSettingsUI();};
$('btnSizeRange').oninput=e=>{settings.btnSize=e.target.value/100;persist();syncSettingsUI();};
$('btnOpacityRange').oninput=e=>{settings.btnOpacity=e.target.value/100;persist();syncSettingsUI();};
$('soundChk').onchange=e=>{settings.sound=e.target.checked;persist();
 if(AudioSys.master)AudioSys.master.gain.value=settings.sound?.5:0;};
$('rainChk').onchange=e=>{settings.rain=e.target.checked;persist();syncSettingsUI();};

// ---------- Minimap ----------
const mm=$('minimap').getContext('2d');
function drawMinimap(){
 const S=150,c=S/2,scale=S/(WORLD*2.15);
 mm.clearRect(0,0,S,S);
 mm.fillStyle='rgba(10,14,32,.9)';mm.beginPath();mm.arc(c,c,c,0,7);mm.fill();
 mm.strokeStyle='rgba(120,150,255,.35)';
 for(let i=-4;i<=4;i++){const p=c+i*(BLOCK+ROAD)*scale;
  mm.beginPath();mm.moveTo(p,0);mm.lineTo(p,S);mm.stroke();
  mm.beginPath();mm.moveTo(0,p);mm.lineTo(S,p);mm.stroke();}
 const dot=(x,z,color,r)=>{mm.fillStyle=color;mm.beginPath();
  mm.arc(c+x*scale,c+z*scale,r,0,7);mm.fill();};
 for(const p of pickups)dot(p.pos.x,p.pos.z,p.kind==='cash'?'#34d399':'#ffc850',3);
 for(const e of enemies)dot(e.pos.x,e.pos.z,e.boss?'#ff2d55':'#ff7043',e.boss?5:3.5);
 if(marker.visible)dot(marker.position.x,marker.position.z,'#ffc850',5);
 dot(car.pos.x,car.pos.z,'#59c2ff',4);
 const f=focusPos(),ang=mode==='car'?car.angle:player.angle;
 mm.save();mm.translate(c+f.x*scale,c+f.z*scale);mm.rotate(Math.atan2(Math.sin(ang),-Math.cos(ang))+Math.PI);
 mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-7);mm.lineTo(5,6);mm.lineTo(-5,6);mm.closePath();mm.fill();mm.restore();
}

// ---------- Main loop ----------
const clock=new THREE.Clock();let walkT=0,hudT=0;
function tick(){
 requestAnimationFrame(tick);
 const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
 const pad=pollGamepad();
 if(state==='playing'){
  elapsed+=dt;
  // movement input (camera-relative)
  let ix=joyVec.x,iy=joyVec.y;
  if(keys.KeyA||keys.ArrowLeft)ix-=1; if(keys.KeyD)ix+=1;
  if(keys.KeyW||keys.ArrowUp)iy-=1; if(keys.KeyS||keys.ArrowDown)iy+=1;
  if(pad){ix+=pad.x;iy+=pad.y;}
  const sprint=keys.ShiftLeft||keys.ShiftRight||touchSprint||(pad&&pad.sprint);
  if(keys.KeyQ)camYaw+=1.9*dt*settings.sens;
  if(keys.KeyE)camYaw-=1.9*dt*settings.sens;
  if(mode==='foot'){
   const len=Math.hypot(ix,iy);
   if(len>.12){
    const moveAng=camYaw+Math.atan2(-ix,-iy)+Math.PI;
    // face movement direction smoothly
    let diff=((moveAng-player.angle+Math.PI*3)%(Math.PI*2))-Math.PI;
    player.angle+=diff*Math.min(1,dt*12);
    const sp=(sprint?9.2:5.6)*Math.min(1,len);
    player.pos.x+=Math.sin(player.angle)*sp*dt;
    player.pos.z+=Math.cos(player.angle)*sp*dt;
    player.speedNow=sp;walkT+=dt*(sprint?1.5:1);
   }else{player.speedNow=0;
    // face camera forward when idle so shooting aims where you look
    let diff=((camYaw+Math.PI-player.angle+Math.PI*3)%(Math.PI*2))-Math.PI;
    player.angle+=diff*Math.min(1,dt*8);
   }
   collide(player.pos,.55);
   player.mesh.position.copy(player.pos);
   player.mesh.rotation.y=player.angle;
   animatePerson(player.mesh,walkT,player.speedNow,true);
   AudioSys.setEngine(false,0);
  }else{
   const throttle=clamp(-iy,-1,1),steerIn=clamp(ix,-1,1);
   const maxF=sprint?38:27;
   if(throttle>0)car.speed+=22*throttle*dt;
   else if(throttle<0)car.speed+= (car.speed>1?-34:-13)*Math.abs(throttle)*dt;
   car.speed-=car.speed*.55*dt;
   car.speed=clamp(car.speed,-13,maxF);
   if(Math.abs(car.speed)>.4)
    car.angle-=steerIn*1.55*dt*clamp(Math.abs(car.speed)/12,0,1)*Math.sign(car.speed);
   car.steer+= (steerIn*.5-car.steer)*Math.min(1,dt*10);
   car.pos.x+=Math.sin(car.angle)*car.speed*dt;
   car.pos.z+=Math.cos(car.angle)*car.speed*dt;
   collide(car.pos,1.7);
   // ram enemies
   for(const e of[...enemies])if(Math.abs(car.speed)>7&&e.pos.distanceTo(car.pos)<2.6){
     e.hp-=Math.abs(car.speed)*4;burst(e.pos.clone().setY(1.2),0xffa02d,16,8);AudioSys.boom();
     if(e.hp<=0)killEnemy(e);else e.bar.scale.x=clamp(e.hp/e.maxHp,0,1);
     car.speed*=.82;
   }
   AudioSys.setEngine(true,car.speed);
   if(sprint&&Math.abs(car.speed)>20&&Math.random()<.6)
     burst(car.pos.clone().add(new THREE.Vector3(-Math.sin(car.angle)*2.4,.4,-Math.cos(car.angle)*2.4)),0x59c2ff,2,2);
  }
  car.mesh.position.copy(car.pos);car.mesh.rotation.y=car.angle;
  car.mesh.rotation.z=-car.steer*clamp(Math.abs(car.speed)/30,0,1)*.14;
  for(const w of car.mesh.userData.wheels)w.rotation.x+=car.speed*dt/.38;
  for(const w of [car.mesh.userData.wheels[0],car.mesh.userData.wheels[1]])w.rotation.y=car.steer;
  player.fireCd=Math.max(0,player.fireCd-dt);
  if(player.reloading>0){player.reloading-=dt;
   if(player.reloading<=0){player.ammo=player.mag;updateHUD();}}
  // enemies AI
  const focus=focusPos();
  for(const e of enemies){
   const to=focus.clone().sub(e.pos);to.y=0;const dist=to.length();to.normalize();
   e.mesh.rotation.y=Math.atan2(to.x,to.z);
   const want=e.boss?15:rand(13,17);
   let moving=0;
   if(dist>want){e.pos.add(to.multiplyScalar(e.speed*dt));moving=e.speed;}
   else if(dist<7){e.pos.add(to.multiplyScalar(-e.speed*.6*dt));moving=e.speed*.6;}
   // separation
   for(const o of enemies)if(o!==e){const d=e.pos.distanceTo(o.pos);
     if(d<1.6&&d>0)e.pos.add(e.pos.clone().sub(o.pos).normalize().multiplyScalar((1.6-d)*dt*3));}
   collide(e.pos,.55);e.walkT+=dt;
   animatePerson(e.mesh,e.walkT,moving,true);
   e.bar.lookAt(camera.position.clone().sub(e.pos).add(e.pos)); // billboard-ish
   e.shootCd-=dt;
   if(e.shootCd<=0&&dist<52){
    e.shootCd=rand(1.1,2.2)/(1+wave*.06);
    const from=e.pos.clone().add(new THREE.Vector3(0,1.45,0));
    const hitChance=clamp(.62-dist*.009-(mode==='car'?.18:0),.12,.6);
    const target=focus.clone().add(new THREE.Vector3(rand(-1.4,1.4),1.2,rand(-1.4,1.4)));
    tracer(from,target,0xff5566);AudioSys.enemyShoot();
    burst(from,0xff8866,3,2.5);
    if(Math.random()<hitChance)damagePlayer(e.boss?rand(10,17):rand(5,10));
   }
  }
  // pickups
  for(const p of[...pickups]){
   p.t+=dt;p.mesh.rotation.y+=dt*2.6;p.mesh.position.y=1+Math.sin(p.t*3)*.22;
   if(p.pos.distanceTo(focus)<2.1){
    if(p.kind==='health'){player.hp=Math.min(100,player.hp+45);toast('+45 HP ❤️');}
    if(p.kind==='armor'){player.armor=Math.min(100,player.armor+50);toast('+50 ARMOR 🛡');}
    if(p.kind==='ammo'){player.ammo=player.mag;toast('AMMO REFILLED 🔫');}
    if(p.kind==='cash'){addMoney(150);toast('💵 +$150');AudioSys.cash();
     const m=MISSIONS[missionIdx];
     if(m&&m.type==='collect'){missionProgress++;
       if(missionProgress>=m.count)completeMission();}}
    if(p.kind!=='cash')AudioSys.pickup();
    burst(p.pos,0xffe28a,12,5);
    scene.remove(p.mesh);pickups.splice(pickups.indexOf(p),1);updateHUD();
   }
  }
  // mission reach check
  const m=MISSIONS[missionIdx];
  if(m&&m.type==='reach'&&focus.distanceTo(new THREE.Vector3(m.x,0,m.z))<4)completeMission();
  marker.rotation.y+=dt*1.4;
  hudT+=dt;if(hudT>.12){hudT=0;updateHUD();drawMinimap();}
 }
 // particles/tracers always
 for(const p of[...particles]){p.life-=dt;p.vel.y-=12*dt;
  p.mesh.position.add(p.vel.clone().multiplyScalar(dt));
  if(p.life<=0){scene.remove(p.mesh);particles.splice(particles.indexOf(p),1);}}
 for(const tr of[...tracers]){tr.life-=dt;tr.line.material.opacity=Math.max(0,tr.life*12);
  if(tr.life<=0){scene.remove(tr.line);tracers.splice(tracers.indexOf(tr),1);}}
 // rain follows camera focus
 if(rain&&rain.visible){
  const f=focusPos();rain.position.set(f.x,0,f.z);
  const pos=rain.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){let y=pos.getY(i)-dt*34;if(y<0)y=55;pos.setY(i,y);}
  pos.needsUpdate=true;
 }
 // camera
 const focus=focusPos().clone().add(new THREE.Vector3(0,mode==='car'?1.6:1.7,0));
 const dist=mode==='car'?12.5:8.6;
 const camTarget=focus.clone().add(new THREE.Vector3(
   Math.sin(camYaw)*Math.cos(camPitch)*dist,
   Math.sin(camPitch)*dist+1.2,
   Math.cos(camYaw)*Math.cos(camPitch)*dist));
 if(state==='menu'){ // slow orbit backdrop
  const a=t*.07;camera.position.set(Math.sin(a)*46,20,Math.cos(a)*46);camera.lookAt(0,4,0);
 }else{
  camera.position.lerp(camTarget,1-Math.pow(.0001,dt));
  camera.lookAt(focus.clone().add(new THREE.Vector3(-Math.sin(camYaw)*4,0,-Math.cos(camYaw)*4)));
 }
 playerLight.position.copy(focus).add(new THREE.Vector3(0,3.4,0));
 renderer.render(scene,camera);
}
syncSettingsUI();updateHUD();drawMinimap();tick();
