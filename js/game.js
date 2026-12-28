// Dark Night Revenge v2 — original game by Muhammed Wali.
// All art/audio generated in code. No external assets. Android 9+ optimized.
import * as THREE from '../vendor/three.module.min.js';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const WORLD=260;
const loadStart=window.__dnrLoadStart||performance.now();
function loadProgress(pct,text){const b=$('loadBar'),t=$('loadText');if(b)b.style.width=pct+'%';if(t&&text)t.textContent=text;}
loadProgress(22,'Building neon city…');

// ---------- Profiles / settings / save ----------
let profile=localStorage.getItem('dnr_profile')||'1';
const DEF_SET={quality:'med',sens:1,hand:'right',btnSize:1,btnOpacity:.85,sound:true,vibrate:true,
 theme:'neon',weather:'rain',mood:'midnight',crosshair:'plus',skin:'default',outfit:0x141824,pants:0x232a44,hair:0x111111,
 carPaint:0xb3122e,underglow:0xff2d78,wheels:'sport',spoiler:'gt',headlights:'warm',
 difficulty:'normal',renderDist:1,hudScale:1,hudOpacity:1,volMaster:.8,volMusic:.7,volSfx:.9,
 fps:false,dmgNums:true,aimAssist:true,autoFire:true,sprintMode:'hold',deadZone:.14,aimCurve:'soft',
 name:'WOLF',tag:'DNR',lang:'en'};
const DEF_SAVE={money:0,xp:0,level:1,mission:0,bestWave:0,owned:['pistol'],achievements:[],kills:0,daily:{date:'',kills:0,claimed:false}};
let settings={...DEF_SET},save=JSON.parse(JSON.stringify(DEF_SAVE));
function loadProfile(){
 settings={...DEF_SET};save=JSON.parse(JSON.stringify(DEF_SAVE));
 try{Object.assign(settings,JSON.parse(localStorage.getItem('dnr_settings_'+profile)||'{}'));}catch(e){}
 try{Object.assign(save,JSON.parse(localStorage.getItem('dnr_save_'+profile)||'{}'));}catch(e){}
 // migrate v1 slot-1 data once
 if(profile==='1'&&!localStorage.getItem('dnr_save_1')){
   try{const old=JSON.parse(localStorage.getItem('dnr_save')||'null');if(old)Object.assign(save,old);}catch(e){}
   try{const old=JSON.parse(localStorage.getItem('dnr_settings')||'null');if(old)Object.assign(settings,old);}catch(e){}
 }
 if(!Array.isArray(save.owned)||!save.owned.includes('pistol'))save.owned=['pistol',...(save.owned||[])];
}
function persist(){try{localStorage.setItem('dnr_profile',profile);
 localStorage.setItem('dnr_settings_'+profile,JSON.stringify(settings));
 localStorage.setItem('dnr_save_'+profile,JSON.stringify(save));}catch(e){}}
loadProfile();

// ---------- Themes ----------
const THEMES={
 neon:{label:'Neon Cyan',accent:'#22d3ee',accent2:'#ff2d55',fog:0x0a0f26,bg:0x070b1d,neon:[0xff2d78,0x22d3ee,0xffc850,0x8b5cf6,0x34d399],light:0xffc37a},
 crimson:{label:'Crimson Revenge',accent:'#ff7847',accent2:'#ff1744',fog:0x1a0810,bg:0x12040a,neon:[0xff1744,0xff7847,0xffc850,0xff2d78,0xffe28a],light:0xff9a6a},
 gold:{label:'Gold Empire',accent:'#ffc850',accent2:'#ff8a3c',fog:0x171106,bg:0x100b03,neon:[0xffc850,0xffe28a,0xff8a3c,0xfff2c0,0xd4af37],light:0xffd98a},
 toxic:{label:'Toxic Green',accent:'#39ff88',accent2:'#b6ff2d',fog:0x06150c,bg:0x03100a,neon:[0x39ff88,0xb6ff2d,0x22d3ee,0x34d399,0xffe28a],light:0xa8ffc9},
 purple:{label:'Midnight Purple',accent:'#b388ff',accent2:'#ff2d78',fog:0x120826,bg:0x0a0418,neon:[0x8b5cf6,0xff2d78,0xb388ff,0x22d3ee,0xffc850],light:0xcdb4ff},
 noir:{label:'Mono Noir',accent:'#e8ecff',accent2:'#9aa6cc',fog:0x0b0b10,bg:0x050507,neon:[0xe8ecff,0xb9c6ff,0x8fa3d9,0xffffff,0x66739e],light:0xe8ecff},
};
const MOODS={dusk:{hemi:.95,moon:.8,moonCol:0xffb37a,bgMul:1.25},midnight:{hemi:.75,moon:1.15,moonCol:0xbdd0ff,bgMul:1},dawn:{hemi:1.05,moon:.9,moonCol:0xffd9b0,bgMul:1.45}};
const DIFF={easy:{hp:.75,dmg:.6,reward:1,label:'Easy'},normal:{hp:1,dmg:1,reward:1.15,label:'Normal'},
 hard:{hp:1.35,dmg:1.4,reward:1.45,label:'Hard'},revenge:{hp:1.8,dmg:1.9,reward:2,label:'REVENGE'}};

// ---------- Audio engine (all synthesized, adaptive layers) ----------
const AudioSys={ctx:null,master:null,musicBus:null,sfxBus:null,engineOsc:null,engineOsc2:null,engineGain:null,
 musicTimer:null,step:0,mode:'menu',rainGain:null,noiseBuf:null,
 init(){if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume();return;}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  const c=this.ctx=new C();
  this.master=c.createGain();this.master.connect(c.destination);
  this.musicBus=c.createGain();this.musicBus.connect(this.master);
  this.sfxBus=c.createGain();this.sfxBus.connect(this.master);
  // preloaded shared noise buffer (no per-shot allocation)
  const len=c.sampleRate*1.2;this.noiseBuf=c.createBuffer(1,len,c.sampleRate);
  const d=this.noiseBuf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  // engine: two detuned saws + sub sine through lowpass
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=460;f.Q.value=2;
  this.engineGain=c.createGain();this.engineGain.gain.value=0;
  this.engineOsc=c.createOscillator();this.engineOsc.type='sawtooth';this.engineOsc.frequency.value=52;
  this.engineOsc2=c.createOscillator();this.engineOsc2.type='square';this.engineOsc2.frequency.value=26;
  this.engineOsc.connect(f);this.engineOsc2.connect(f);f.connect(this.engineGain);this.engineGain.connect(this.sfxBus);
  this.engineOsc.start();this.engineOsc2.start();
  this.ambient();this.startMusic();this.applyVolumes();
 },
 applyVolumes(){if(!this.ctx)return;
  this.master.gain.value=settings.sound?settings.volMaster*.85:0;
  this.musicBus.gain.value=settings.volMusic;this.sfxBus.gain.value=settings.volSfx;},
 setMode(m){this.mode=m;},
 noise(dur,freq,gain,type='lowpass',pan=0){if(!this.ctx)return;const c=this.ctx;
  const n=c.createBufferSource();n.buffer=this.noiseBuf;n.loop=true;
  n.playbackRate.value=rand(.9,1.1);
  const f=c.createBiquadFilter();f.type=type;f.frequency.value=freq;
  const g=c.createGain();const t=c.currentTime;
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  let out=g;
  if(c.createStereoPanner&&pan){const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);out=p;}
  n.connect(f);f.connect(g);out.connect(this.sfxBus);n.start(t,rand(0,.6));n.stop(t+dur+.02);},
 tone(freq,dur,gain=.15,type='sine',slide=0,bus=null,when=0){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+when;
  const o=c.createOscillator(),g=c.createGain();o.type=type;
  o.frequency.setValueAtTime(freq,t);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,freq+slide),t+dur);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(bus||this.sfxBus);o.start(t);o.stop(t+dur+.02);},
 ui(){this.tone(880,.07,.08,'triangle');},
 shoot(kind='pistol'){const m={pistol:[.14,2600,.42,150],smg:[.08,3200,.3,190],shotgun:[.3,1500,.65,95],rifle:[.18,2200,.5,120]}[kind]||[.14,2600,.42,150];
  this.noise(m[0],m[1],m[2]);this.tone(m[3],.1,.22,'square',-m[3]*.6);
  if(kind==='shotgun')this.noise(.22,700,.4);},
 enemyShoot(dist=20,pan=0){const g=clamp(.22-dist*.003,.03,.22);this.noise(.1,1700,g,'lowpass',pan);},
 hit(crit=false){this.tone(crit?420:240,.07,.16,'square',-130);},
 hurt(){this.tone(110,.18,.28,'sawtooth',-50);this.noise(.15,700,.22);this.vibrate(60);},
 step(run=false){this.noise(.05,run?900:650,.05,'lowpass');},
 pickup(){this.tone(660,.12,.14);this.tone(990,.16,.14,'sine',0,null,.08);},
 cash(){this.tone(1320,.09,.12,'triangle');this.tone(1760,.15,.12,'triangle',0,null,.07);},
 boom(){this.noise(.6,300,.75);this.tone(60,.5,.45,'sine',-30);this.vibrate(90);},
 reloadS(){this.noise(.05,3200,.13,'highpass');this.noise(.05,2300,.16,'highpass');},
 thunder(){this.noise(1.6,180,.5);this.tone(48,1.4,.35,'sine',-16);},
 stinger(kind){const seq=kind==='victory'?[440,554,659,880]:kind==='boss'?[98,98,117,87]:[330,262,196];
  seq.forEach((f,i)=>this.tone(f,.5,.16,'sawtooth',0,this.musicBus,i*.16));},
 vibrate(ms){if(settings.vibrate&&navigator.vibrate)try{navigator.vibrate(ms);}catch(e){}},
 ambient(){const c=this.ctx,n=c.createBufferSource(),buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=buf.getChannelData(0);
  let last=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3;}
  n.buffer=buf;n.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=520;
  this.rainGain=c.createGain();this.rainGain.gain.value=.03;
  n.connect(f);f.connect(this.rainGain);this.rainGain.connect(this.sfxBus);n.start();},
 setWeatherAudio(){if(!this.rainGain)return;
  const v={clear:.012,rain:.04,storm:.07,fog:.02}[settings.weather]||.03;
  this.rainGain.gain.linearRampToValueAtTime(v,this.ctx.currentTime+.6);},
 startMusic(){ // adaptive: menu=pad+bass, combat=+drums/arp, boss=faster+darker, victory=bright
  const bass=[55,43.65,65.41,49],arp=[220,261.63,329.63,392,440,392,329.63,261.63];
  const tick=()=>{if(!this.ctx)return;const s=this.step++,bar=Math.floor(s/8)%4,mode=this.mode;
   const bpm=mode==='boss'?190:mode==='combat'?165:mode==='victory'?150:118;
   if(s%8===0)this.tone(bass[bar]*2,1.6,.05,'sine',0,this.musicBus);           // pad root
   if(s%2===0)this.tone(bass[bar],.4,.15,'triangle',0,this.musicBus);           // bass
   if(mode!=='menu'){
     if(s%4===0)this.tone(120,.16,.28,'sine',-70,this.musicBus);                // kick
     if(s%4===2)this.noise(.07,5200,.07,'highpass');                            // hat-ish
     if(Math.random()<.75)this.tone(arp[s%8]*(bar===1?.89:1),.26,.05,'square',0,this.musicBus);
   }else if(Math.random()<.4)this.tone(arp[s%8],.5,.035,'sine',0,this.musicBus);
   if(mode==='boss'&&s%16===12)this.tone(58.27,.7,.14,'sawtooth',-10,this.musicBus);
   this.musicTimer=setTimeout(tick,60000/bpm/2);};
  tick();},
 setEngine(on,speed,boost=false){if(!this.ctx)return;const t=this.ctx.currentTime,rpm=Math.abs(speed);
  this.engineGain.gain.linearRampToValueAtTime(on?.055+rpm*.0028:0,t+.09);
  const f=52+rpm*4.6+(boost?26:0);
  this.engineOsc.frequency.linearRampToValueAtTime(f,t+.09);
  this.engineOsc2.frequency.linearRampToValueAtTime(f/2,t+.09);}
};

// ---------- Renderer / scene ----------
const canvas=$('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:settings.quality!=='low',powerPreference:'high-performance'});
const scene=new THREE.Scene();
scene.background=new THREE.Color(THEMES[settings.theme].bg);
scene.fog=new THREE.FogExp2(THEMES[settings.theme].fog,.0062);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900);
let autoQualityDrop=0; // FPS-adaptive: 0 none, 1 pixel-ratio, 2 effects
function applyQuality(){
 const base={low:1,med:Math.min(devicePixelRatio||1,1.6),high:Math.min(devicePixelRatio||1,2.1)}[settings.quality];
 renderer.setPixelRatio(autoQualityDrop>=1?Math.min(base,1):base);
 renderer.setSize(innerWidth,innerHeight);
 camera.far=520*settings.renderDist+180;camera.updateProjectionMatrix();
 scene.fog.density=(settings.weather==='fog'?.0135:.0062)/settings.renderDist;
 if(rain)rain.visible=(settings.weather==='rain'||settings.weather==='storm')&&settings.quality!=='low'&&autoQualityDrop<2;
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;applyQuality();});
const hemi=new THREE.HemisphereLight(0x8899ff,0x141024,.75);scene.add(hemi);
const moonLight=new THREE.DirectionalLight(0xbdd0ff,1.15);moonLight.position.set(-80,140,-60);scene.add(moonLight);
const playerLight=new THREE.PointLight(0xffc37a,18,26,1.8);scene.add(playerLight);
let moonMesh,moonGlow;
{const n=900,pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),e=rand(.12,1.4),r=760;pos.set([Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r],i*3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcdd8ff,size:1.7,sizeAttenuation:false,fog:false})));
 moonMesh=new THREE.Mesh(new THREE.CircleGeometry(34,40),new THREE.MeshBasicMaterial({color:0xf4f7ff,fog:false}));
 moonMesh.position.set(-420,430,-560);moonMesh.lookAt(0,0,0);scene.add(moonMesh);
 moonGlow=new THREE.Mesh(new THREE.CircleGeometry(58,40),new THREE.MeshBasicMaterial({color:0x8fb2ff,transparent:true,opacity:.22,fog:false}));
 moonGlow.position.copy(moonMesh.position).multiplyScalar(.99);moonGlow.lookAt(0,0,0);scene.add(moonGlow);}
loadProgress(38,'Raising towers…');

// ---------- City (shared materials/geometries, instanced lights) ----------
const colliders=[];const grid=new Map();const CELL=68;
function addCollider(c){colliders.push(c);
 const k=Math.floor(c.x/CELL)+','+Math.floor(c.z/CELL);
 if(!grid.has(k))grid.set(k,[]);grid.get(k).push(c);}
function nearbyColliders(x,z){const out=[],cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=grid.get((cx+i)+','+(cz+j));if(a)out.push(...a);}return out;}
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
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD*2+160,WORLD*2+160),
 new THREE.MeshStandardMaterial({map:groundTex,roughness:.95}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const BLOCK=52,ROAD=16;
{const roadGeo=new THREE.PlaneGeometry(ROAD,WORLD*2+120);
 const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.85});
 for(let i=-4;i<=4;i++)for(const rot of [0,Math.PI/2]){
  const road=new THREE.Mesh(roadGeo,roadMat);
  road.rotation.x=-Math.PI/2;road.rotation.z=rot;
  road.position.set(rot?0:i*(BLOCK+ROAD),.02,rot?i*(BLOCK+ROAD):0);scene.add(road);}}
const winTexes=[0,1,2].map(v=>canvasTexture(128,256,(x,w,h)=>{
 x.fillStyle=['#171b2c','#1d1626','#121e26'][v];x.fillRect(0,0,w,h);
 for(let r=0;r<16;r++)for(let c=0;c<6;c++){const lit=Math.random()<.52;
  x.fillStyle=lit?['#ffd98a','#aee3ff','#ffb3c8'][Math.floor(Math.random()*3)]:'rgba(255,255,255,.07)';
  x.globalAlpha=lit?rand(.55,1):1;x.fillRect(8+c*20,10+r*15,12,9);}x.globalAlpha=1;}));
const roofMat=new THREE.MeshStandardMaterial({color:0x0c0f1a,roughness:1});
const buildingMats=winTexes.map(tex=>{tex.repeat.set(1,2);
 return new THREE.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.55,roughness:.9});});
const unitBox=new THREE.BoxGeometry(1,1,1);
const neonMeshes=[]; // {mesh,slot} recolored by theme
const neonGeo=new THREE.BoxGeometry(1,.7,.3);
const neonMats={};
function neonMat(color){if(!neonMats[color])neonMats[color]=new THREE.MeshBasicMaterial({color});return neonMats[color];}
for(let bx=-4;bx<=4;bx++)for(let bz=-4;bz<=4;bz++){
 if(bx===0&&bz===0)continue;
 const cx=bx*(BLOCK+ROAD),cz=bz*(BLOCK+ROAD);
 for(const [ox,oz] of [[-13,-13],[13,-13],[-13,13],[13,13]]){
  if(Math.random()<.14)continue;
  const w=rand(15,21),d=rand(15,21),h=rand(16,58)*(1-Math.max(Math.abs(bx),Math.abs(bz))*.1);
  const side=buildingMats[Math.floor(Math.random()*3)];
  const b=new THREE.Mesh(unitBox,[side,side,roofMat,roofMat,side,side]);
  b.scale.set(w,h,d);b.position.set(cx+ox,h/2,cz+oz);scene.add(b);
  addCollider({x:cx+ox,z:cz+oz,hw:w/2,hd:d/2});
  if(Math.random()<.4){const slot=Math.floor(Math.random()*5);
   const neon=new THREE.Mesh(neonGeo,neonMat(THEMES[settings.theme].neon[slot]));
   neon.scale.x=w*.7;neon.position.set(cx+ox,rand(4,9),cz+oz+d/2+.2);
   scene.add(neon);neonMeshes.push({mesh:neon,slot});}
 }}
{const poleGeo=new THREE.CylinderGeometry(.09,.12,6,6);
 const poleMat=new THREE.MeshStandardMaterial({color:0x2a3048});
 const spots=[];
 for(let i=-4;i<=4;i++)for(let s=-WORLD;s<=WORLD;s+=34){spots.push([i*(BLOCK+ROAD)+ROAD/2-1,s]);spots.push([s,i*(BLOCK+ROAD)-ROAD/2+1]);}
 const inst=new THREE.InstancedMesh(poleGeo,poleMat,spots.length),m=new THREE.Matrix4();
 const glowPos=new Float32Array(spots.length*3);
 spots.forEach(([x,z],idx)=>{m.setPosition(x,3,z);inst.setMatrixAt(idx,m);glowPos.set([x,6.1,z],idx*3);});
 scene.add(inst);
 const glowTex=canvasTexture(64,64,x=>{const g=x.createRadialGradient(32,32,2,32,32,32);
  g.addColorStop(0,'rgba(255,210,140,1)');g.addColorStop(1,'rgba(255,180,80,0)');x.fillStyle=g;x.fillRect(0,0,64,64);});
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(glowPos,3));
 scene.add(new THREE.Points(gg,new THREE.PointsMaterial({map:glowTex,size:7,transparent:true,opacity:.7,depthWrite:false})));}
let rain=null;
{const n=1400,pos=new Float32Array(n*3);
 for(let i=0;i<n;i++)pos.set([rand(-70,70),rand(0,55),rand(-70,70)],i*3);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 rain=new THREE.Points(g,new THREE.PointsMaterial({color:0x9fc4ff,size:.16,transparent:true,opacity:.55}));
 scene.add(rain);}
const boundaryWall=new THREE.Mesh(new THREE.CylinderGeometry(WORLD+34,WORLD+34,26,48,1,true),
 new THREE.MeshBasicMaterial({color:0x3550ff,transparent:true,opacity:.05,side:THREE.BackSide}));
boundaryWall.position.y=13;scene.add(boundaryWall);
loadProgress(55,'Waking the gang…');

// ---------- Characters / car (shared geo, cached materials) ----------
const matCache={};
function mat(c,rough=.8){const k=c+'_'+rough;
 if(!matCache[k])matCache[k]=new THREE.MeshStandardMaterial({color:c,roughness:rough});return matCache[k];}
const GEO={torso:new THREE.BoxGeometry(.62,.78,.34),head:new THREE.BoxGeometry(.36,.4,.36),
 hair:new THREE.BoxGeometry(.4,.14,.4),limb:new THREE.BoxGeometry(.2,1,.22),gun:new THREE.BoxGeometry(.09,.14,.52)};
function makePerson(shirt,pants,skin=0xc98d64,hairCol=0x111111){
 const g=new THREE.Group();
 const torso=new THREE.Mesh(GEO.torso,mat(shirt));torso.position.y=1.12;g.add(torso);
 const head=new THREE.Mesh(GEO.head,mat(skin));head.position.y=1.74;g.add(head);
 const hair=new THREE.Mesh(GEO.hair,mat(hairCol));hair.position.y=1.97;g.add(hair);
 const mkLimb=(x,y,len,c)=>{const p=new THREE.Group();p.position.set(x,y,0);
  const limb=new THREE.Mesh(GEO.limb,mat(c));limb.scale.y=len;limb.position.y=-len/2;p.add(limb);g.add(p);return p;};
 const armL=mkLimb(-.42,1.44,.68,shirt),armR=mkLimb(.42,1.44,.68,shirt);
 const legL=mkLimb(-.17,.74,.74,pants),legR=mkLimb(.17,.74,.74,pants);
 const gunMat=new THREE.MeshStandardMaterial({color:0x1a1a22,roughness:.45,metalness:.5});
 const gun=new THREE.Mesh(GEO.gun,gunMat);gun.position.set(0,-.68,.24);armR.add(gun);
 g.userData={armL,armR,legL,legR,torso,head,hair,gun,gunMat};
 return g;}
function animatePerson(g,t,speed,aiming){
 const u=g.userData,s=Math.sin(t*9)*clamp(speed/6,0,1)*.75;
 u.legL.rotation.x=s;u.legR.rotation.x=-s;u.armL.rotation.x=-s*.8;
 u.armR.rotation.x=aiming?-Math.PI/2+Math.sin(t*2)*.04:s*.8;
 g.position.y=Math.abs(Math.sin(t*9))*.06*clamp(speed/6,0,1);}
const CAR_GEO={body:new THREE.BoxGeometry(1.9,.55,4.4),nose:new THREE.BoxGeometry(1.8,.34,1),
 cabin:new THREE.BoxGeometry(1.66,.52,2.1),spoiler:new THREE.BoxGeometry(1.9,.08,.5),
 duck:new THREE.BoxGeometry(1.9,.16,.34),wheel:new THREE.CylinderGeometry(.38,.38,.3,14),
 hub:new THREE.CylinderGeometry(.18,.18,.32,10),light:new THREE.BoxGeometry(.42,.16,.08)};
const cabinMat=new THREE.MeshStandardMaterial({color:0x0e1626,metalness:.8,roughness:.15});
const tireMat=mat(0x0a0a0e,.9);
function makeCar(color=0xb3122e,isPlayer=false){
 const g=new THREE.Group();
 const paint=new THREE.MeshStandardMaterial({color,metalness:.65,roughness:.32});
 const body=new THREE.Mesh(CAR_GEO.body,paint);body.position.y=.55;g.add(body);
 const nose=new THREE.Mesh(CAR_GEO.nose,paint);nose.position.set(0,.45,2.55);g.add(nose);
 const cabin=new THREE.Mesh(CAR_GEO.cabin,cabinMat);cabin.position.set(0,1.05,-.25);g.add(cabin);
 const spoiler=new THREE.Mesh(CAR_GEO.spoiler,paint);spoiler.position.set(0,1.02,-2.25);g.add(spoiler);
 const duck=new THREE.Mesh(CAR_GEO.duck,paint);duck.position.set(0,.88,-2.28);duck.visible=false;g.add(duck);
 const hubMat=new THREE.MeshStandardMaterial({color:0xc0c8e0,metalness:.9,roughness:.25});
 const wheels=[];
 for(const [x,z] of [[-.92,1.55],[.92,1.55],[-.92,-1.55],[.92,-1.55]]){
  const w=new THREE.Group();w.position.set(x,.38,z);
  const tire=new THREE.Mesh(CAR_GEO.wheel,tireMat);tire.rotation.z=Math.PI/2;w.add(tire);
  const hub=new THREE.Mesh(CAR_GEO.hub,hubMat);hub.rotation.z=Math.PI/2;w.add(hub);
  g.add(w);wheels.push(w);}
 const headMat=new THREE.MeshBasicMaterial({color:0xfff2c0});
 for(const x of [-.62,.62]){
  const hl=new THREE.Mesh(CAR_GEO.light,headMat);hl.position.set(x,.58,3.06);g.add(hl);
  const tl=new THREE.Mesh(CAR_GEO.light,new THREE.MeshBasicMaterial({color:0xff2244}));
  tl.position.set(x,.66,-2.21);g.add(tl);}
 let beam=null,under=null;
 if(isPlayer){beam=new THREE.SpotLight(0xffe6b0,55,46,.48,.55,1.4);
  beam.position.set(0,.8,2.9);g.add(beam);beam.target.position.set(0,0,26);g.add(beam.target);
  under=new THREE.PointLight(0xff2d78,7,6,1.8);under.position.y=.25;g.add(under);}
 g.userData={wheels,paint,spoiler,duck,hubMat,headMat,beam,under};
 return g;}
const parkedCars=[];
for(let i=0;i<14;i++){
 const c=makeCar([0x2456c8,0x888f9e,0x123a2a,0x5b2a86,0xc86414][i%5]);
 const lane=Math.floor(rand(-4,5))*(BLOCK+ROAD)+(Math.random()<.5?-4.4:4.4);
 if(Math.random()<.5){c.position.set(lane,0,rand(-WORLD+20,WORLD-20));c.rotation.y=Math.random()<.5?0:Math.PI;}
 else{c.position.set(rand(-WORLD+20,WORLD-20),0,lane);c.rotation.y=Math.PI/2+(Math.random()<.5?0:Math.PI);}
 scene.add(c);parkedCars.push(c);
 addCollider({x:c.position.x,z:c.position.z,hw:2.2,hd:2.2});}
loadProgress(68,'Loading weapons…');

// ---------- Weapons / shop / achievements ----------
const WEAPONS={
 pistol:{name:'NIGHT PISTOL',icon:'🔫',mag:12,dmg:[26,40],cd:.22,reload:1.1,pellets:1,spread:.012,price:0,desc:'Reliable starter. Infinite reserve.'},
 smg:{name:'VIPER SMG',icon:'⚡',mag:32,dmg:[14,22],cd:.085,reload:1.3,pellets:1,spread:.05,price:900,desc:'Full-auto street sweeper.'},
 shotgun:{name:'ASH SHOTGUN',icon:'💥',mag:6,dmg:[11,17],cd:.85,reload:1.9,pellets:7,spread:.11,price:1600,desc:'7 pellets. Deletes rushers up close.'},
 rifle:{name:'REVENGE RIFLE',icon:'🎯',mag:24,dmg:[38,55],cd:.16,reload:1.5,pellets:1,spread:.006,price:2800,desc:'Long-range, high damage, low spread.'}};
const WEAPON_ORDER=['pistol','smg','shotgun','rifle'];
const SKINS={default:{gun:0x1a1a22,tracer:0xffe28a},gold:{gun:0xd4af37,tracer:0xffd700},
 neon:{gun:0x123a4a,tracer:0x22d3ee},blood:{gun:0x5a0d1a,tracer:0xff2d55},frost:{gun:0xbfe9ff,tracer:0xaee3ff}};
const SHOP=[
 {id:'smg',kind:'weapon',name:'⚡ Viper SMG',price:900,desc:WEAPONS.smg.desc},
 {id:'shotgun',kind:'weapon',name:'💥 Ash Shotgun',price:1600,desc:WEAPONS.shotgun.desc},
 {id:'rifle',kind:'weapon',name:'🎯 Revenge Rifle',price:2800,desc:WEAPONS.rifle.desc},
 {id:'armor2',kind:'upgrade',name:'🛡 Reinforced Vest',price:700,desc:'Start every night with 100 armor.'},
 {id:'hp2',kind:'upgrade',name:'❤️ Street Medic Kit',price:700,desc:'Max HP 100 → 140.'},
 {id:'boots',kind:'upgrade',name:'👟 Phantom Boots',price:600,desc:'+18% sprint speed.'},
 {id:'engine',kind:'upgrade',name:'🏎 Nightfang Engine',price:1200,desc:'+22% car top speed & boost.'},
 {id:'magnet',kind:'upgrade',name:'🧲 Loot Magnet',price:500,desc:'Pickups collect from 2× distance.'}];
const ACHIEVEMENTS=[
 {id:'first',name:'First Blood',desc:'Get your first kill',test:s=>s.kills>=1},
 {id:'k25',name:'Street Cleaner',desc:'25 total kills',test:s=>s.kills>=25},
 {id:'k100',name:'Nightmare',desc:'100 total kills',test:s=>s.kills>=100},
 {id:'rich',name:'Dirty Money',desc:'Hold $3,000',test:s=>s.money>=3000},
 {id:'lv5',name:'Rising Wolf',desc:'Reach level 5',test:s=>s.level>=5},
 {id:'boss',name:'Vexed No More',desc:'Defeat Lieutenant Vex',test:s=>s.bossKills>=1},
 {id:'combo10',name:'Combo Artist',desc:'10× combo',test:s=>s.bestCombo>=10}];
save.bossKills=save.bossKills||0;save.bestCombo=save.bestCombo||0;

// ---------- Game state ----------
const player={mesh:makePerson(settings.outfit,settings.pants,0xc98d64,settings.hair),
 pos:new THREE.Vector3(0,0,10),angle:Math.PI,hp:100,maxHp:100,armor:50,
 weapon:'pistol',ammo:{},reloading:0,fireCd:0,speedNow:0};
WEAPON_ORDER.forEach(w=>player.ammo[w]=WEAPONS[w].mag);
scene.add(player.mesh);
const car={mesh:makeCar(settings.carPaint,true),pos:new THREE.Vector3(5,0,16),angle:Math.PI,speed:0,steer:0};
car.mesh.position.copy(car.pos);scene.add(car.mesh);
let mode='foot',state='menu',camYaw=Math.PI,camPitch=.34,wave=1,kills=0,shots=0,hits=0,elapsed=0;
let combo=0,comboTimer=0,revenge=0,slowmo=0,photoMode=false,timeScale=1,stepTimer=0,thunderTimer=rand(6,14);
const enemies=[],pickups=[];
const marker=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,14,24,1,true),
 new THREE.MeshBasicMaterial({color:0xffc850,transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));
marker.visible=false;scene.add(marker);

// Object pools: particles + tracers (zero per-frame allocation in combat)
const particlePool=[],tracerPool=[];
{const geo=new THREE.SphereGeometry(.06,6,6);
 for(let i=0;i<220;i++){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff}));
  m.visible=false;scene.add(m);particlePool.push({mesh:m,vel:new THREE.Vector3(),life:0,active:false});}
 for(let i=0;i<40;i++){const geo2=new THREE.BufferGeometry();
  geo2.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
  const line=new THREE.Line(geo2,new THREE.LineBasicMaterial({color:0xffe28a,transparent:true,opacity:0}));
  line.visible=false;line.frustumCulled=false;scene.add(line);
  tracerPool.push({line,life:0,active:false});}}
function burst(pos,color,n=14,speed=6){
 if(autoQualityDrop>=2)n=Math.ceil(n/2);
 let spawned=0;
 for(const p of particlePool){if(p.active)continue;
  p.active=true;p.life=rand(.3,.7);p.mesh.visible=true;
  p.mesh.material.color.setHex(color);p.mesh.position.copy(pos);
  p.vel.set(rand(-1,1),rand(.2,1.2),rand(-1,1)).normalize().multiplyScalar(rand(speed*.4,speed));
  if(++spawned>=n)break;}}
function tracer(from,to,color=0xffe28a){
 const tr=tracerPool.find(t=>!t.active)||tracerPool[0];
 const a=tr.line.geometry.attributes.position;
 a.setXYZ(0,from.x,from.y,from.z);a.setXYZ(1,to.x,to.y,to.z);a.needsUpdate=true;
 tr.line.material.color.setHex(color);tr.line.material.opacity=.95;
 tr.line.visible=true;tr.life=.07;tr.active=true;}

const MISSIONS=[
 {title:'ACT I — ASHES',text:'Reach the old plaza. Remember what they did.',type:'reach',x:0,z:0,reward:100},
 {title:'ACT I — FIRST BLOOD',text:'The Ash Vipers are hunting you. Survive the ambush!',type:'wave',count:5,reward:250},
 {title:'ACT II — DIRTY MONEY',text:'Collect the 5 cash drops across the district.',type:'collect',count:5,reward:400},
 {title:'ACT II — STREET WAR',text:'Break the Viper roadblock wave.',type:'wave',count:8,reward:600},
 {title:'ACT III — THE LIEUTENANT',text:'Hunt down Lieutenant Vex and end him.',type:'boss',count:6,reward:1000},
 {title:'ACT III — REVENGE',text:'Final wave. Take back the night!',type:'wave',count:12,reward:1500}];
let missionIdx=0,missionProgress=0;
function toast(msg,ms=2400){const t=$('toast');t.textContent=msg;t.style.opacity=1;
 clearTimeout(t._h);t._h=setTimeout(()=>t.style.opacity=0,ms);}
function killFeed(msg){const f=$('killFeed');const div=document.createElement('div');
 div.textContent=msg;f.prepend(div);
 while(f.children.length>5)f.lastChild.remove();
 setTimeout(()=>{div.style.opacity=.35;},2600);setTimeout(()=>div.remove(),4200);}
const dmgPool=[];
function damageNumber(worldPos,amount,crit){
 if(!settings.dmgNums)return;
 let el=dmgPool.find(d=>!d.active);
 if(!el){if(dmgPool.length>=24)return;
  el={node:document.createElement('div'),active:false};
  el.node.className='dmgNum';$('dmgLayer').appendChild(el.node);dmgPool.push(el);}
 const v=worldPos.clone().project(camera);
 if(v.z>1)return;
 el.active=true;el.node.textContent=Math.round(amount)+(crit?'!':'');
 el.node.className='dmgNum'+(crit?' crit':'');
 el.node.style.left=((v.x*.5+.5)*innerWidth+rand(-14,14))+'px';
 el.node.style.top=((-v.y*.5+.5)*innerHeight-18)+'px';
 el.node.style.display='block';
 el.node.style.animation='none';void el.node.offsetWidth;el.node.style.animation='';
 setTimeout(()=>{el.active=false;el.node.style.display='none';},820);}
function checkAchievements(){
 for(const a of ACHIEVEMENTS){
  if(save.achievements.includes(a.id))continue;
  if(a.test(save)){save.achievements.push(a.id);persist();
   const p=$('achievePop');p.innerHTML='🏆 ACHIEVEMENT<br>'+a.name+' — '+a.desc;
   p.classList.remove('hidden');AudioSys.stinger('victory');
   setTimeout(()=>p.classList.add('hidden'),3400);}}}
function dailyObjective(){
 const today=new Date().toISOString().slice(0,10);
 if(save.daily.date!==today)save.daily={date:today,kills:0,claimed:false};
 return save.daily;}
function addMoney(n){n=Math.round(n*DIFF[settings.difficulty].reward);
 save.money+=n;save.xp+=Math.round(n/5);
 while(save.xp>=save.level*200){save.xp-=save.level*200;save.level++;
  toast('⭐ LEVEL UP! Lv '+save.level);AudioSys.pickup();
  player.hp=Math.min(player.maxHp,player.hp+40);}
 updateHUD();persist();checkAchievements();}
function ownedWeapons(){return WEAPON_ORDER.filter(w=>save.owned.includes(w));}
function updateHUD(){
 $('hpBar').style.width=clamp(player.hp/player.maxHp*100,0,100)+'%';
 $('hpNum').textContent=Math.ceil(Math.max(0,player.hp));
 $('armorBar').style.width=clamp(player.armor,0,100)+'%';
 $('armorNum').textContent=Math.ceil(Math.max(0,player.armor));
 $('revengeBar').style.width=revenge+'%';$('revengeNum').textContent=Math.floor(revenge)+'%';
 $('money').textContent=save.money;$('level').textContent=save.level;
 $('xp').textContent=save.xp;$('wave').textContent=wave;
 $('playerTag').textContent=(settings.name||'WOLF')+' · '+(settings.tag||'DNR');
 $('comboBox').textContent=combo>=2?('🔥 '+combo+'× COMBO'):'';
 const w=WEAPONS[player.weapon];
 $('weaponName').textContent=w.icon+' '+w.name;
 $('ammo').textContent=player.reloading>0?'RELOADING':player.ammo[player.weapon]+' / ∞';
 $('weaponSlots').innerHTML=ownedWeapons().map((id,i)=>
  (id===player.weapon?'<b>['+(i+1)+' '+WEAPONS[id].icon+']</b>':(i+1)+' '+WEAPONS[id].icon)).join(' ');
 $('modeLabel').textContent=mode==='car'
  ?('DRIVING · '+Math.abs(Math.round(car.speed*3.6))+' km/h · F = exit')
  :'ON FOOT · F = car · X = slow-mo';
 const m=MISSIONS[missionIdx];
 if(m){$('missionTitle').textContent=m.title;
  $('missionText').textContent=m.text+(m.count?` (${missionProgress}/${m.count})`:'');}
 const d=dailyObjective();
 $('dailyText').textContent=d.claimed?'✅ Daily objective complete':'🎯 Daily: defeat 15 Vipers ('+d.kills+'/15) → $500';
 const boss=enemies.find(e=>e.boss);
 $('bossBox').classList.toggle('hidden',!boss);
 if(boss)$('bossHp').style.width=clamp(boss.hp/boss.maxHp*100,0,100)+'%';
 $('menuStats').textContent='💵 $'+save.money+' · ⭐ Lv '+save.level+' · ☠ '+save.kills+' kills · 🏆 '+save.achievements.length+'/'+ACHIEVEMENTS.length;
 $('shopMoney').textContent='💵 $'+save.money;
}
const ENEMY_TYPES={
 grunt:{shirt:0x3a3f2a,pants:0x2a2a33,hp:70,speed:4,range:15,dmg:[5,10],cd:[1.1,2.2],label:'Viper'},
 rusher:{shirt:0x8a4a12,pants:0x1c1c22,hp:55,speed:6.4,range:2.2,dmg:[9,15],cd:[.7,1.1],label:'Rusher',melee:true},
 sniper:{shirt:0x1d3a5f,pants:0x141824,hp:60,speed:3.4,range:38,dmg:[11,18],cd:[2.2,3.4],label:'Sniper'},
 heavy:{shirt:0x4a1220,pants:0x101014,hp:240,speed:2.9,range:12,dmg:[8,14],cd:[1.3,2],label:'Heavy',scale:1.14},
 boss:{shirt:0x7a0d24,pants:0x1a0d14,hp:460,speed:4.6,range:16,dmg:[10,17],cd:[.9,1.6],label:'Lieutenant Vex',scale:1.22}};
function spawnEnemy(type='grunt'){
 const t=ENEMY_TYPES[type],diff=DIFF[settings.difficulty];
 const a=rand(0,Math.PI*2),d=rand(38,58),p=focusPos();
 const mesh=makePerson(t.shirt,t.pants,type==='boss'?0xa8704c:0xc98d64);
 if(t.scale)mesh.scale.setScalar(t.scale);
 mesh.position.set(clamp(p.x+Math.cos(a)*d,-WORLD,WORLD),0,clamp(p.z+Math.sin(a)*d,-WORLD,WORLD));
 scene.add(mesh);
 const barBg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.14),
  new THREE.MeshBasicMaterial({color:0x220011,transparent:true,opacity:.75}));
 const bar=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.09),
  new THREE.MeshBasicMaterial({color:type==='boss'?0xff2d55:0xffa02d}));
 barBg.position.y=2.35;bar.position.set(0,2.35,.01);mesh.add(barBg,bar);
 const hp=(t.hp+wave*7)*diff.hp;
 enemies.push({mesh,pos:mesh.position,hp,maxHp:hp,type,boss:type==='boss',label:t.label,
  speed:t.speed+wave*.1,range:t.range,dmg:t.dmg,cdRange:t.cd,melee:!!t.melee,
  shootCd:rand(.8,2),walkT:rand(0,9),bar,strafe:Math.random()<.5?1:-1,strafeT:rand(1,3)});}
function waveComposition(count){
 const list=[];
 for(let i=0;i<count;i++){
  let type='grunt';const r=Math.random();
  if(wave>=3&&r<.22)type='rusher';
  else if(wave>=4&&r<.36)type='sniper';
  else if(wave>=5&&r<.46)type='heavy';
  list.push(type);}
 return list;}
function spawnPickup(kind,x,z){
 const colors={health:0xff2d55,armor:0x2d9bff,ammo:0xffc850,cash:0x34d399};
 const mesh=new THREE.Mesh(kind==='cash'?new THREE.BoxGeometry(.7,.28,.45):new THREE.OctahedronGeometry(.42),
  new THREE.MeshStandardMaterial({color:colors[kind],emissive:colors[kind],emissiveIntensity:.65,roughness:.3}));
 mesh.position.set(x,1,z);scene.add(mesh);
 pickups.push({kind,mesh,pos:mesh.position,t:rand(0,9)});}
function startMission(i){
 missionIdx=i;missionProgress=0;wave=i+1;marker.visible=false;
 const m=MISSIONS[i];if(!m){victory();return;}
 if(m.type==='reach'){marker.position.set(m.x,7,m.z);marker.visible=true;AudioSys.setMode('menu');}
 if(m.type==='wave'){waveComposition(m.count).forEach(spawnEnemy);AudioSys.setMode('combat');}
 if(m.type==='boss'){spawnEnemy('boss');waveComposition(m.count-1).forEach(spawnEnemy);
  AudioSys.setMode('boss');AudioSys.stinger('boss');toast('⚠ LIEUTENANT VEX HAS ARRIVED',3200);}
 if(m.type==='collect'){for(let k=0;k<m.count;k++)
   spawnPickup('cash',rand(-WORLD+30,WORLD-30),rand(-WORLD+30,WORLD-30));AudioSys.setMode('combat');}
 toast(m.title,2800);updateHUD();persist();}
function completeMission(){
 const m=MISSIONS[missionIdx];addMoney(m.reward);AudioSys.cash();AudioSys.stinger('victory');
 toast('✅ MISSION COMPLETE +$'+Math.round(m.reward*DIFF[settings.difficulty].reward),3000);
 save.mission=missionIdx+1;persist();
 setTimeout(()=>{if(state==='playing')startMission(missionIdx+1);},1600);}
function focusPos(){return mode==='car'?car.pos:player.pos;}
function damagePlayer(n){
 if(state!=='playing'||photoMode)return;
 n*=DIFF[settings.difficulty].dmg;
 const absorbed=Math.min(player.armor,n*.65);player.armor-=absorbed;player.hp-=(n-absorbed);
 combo=0;$('damageFlash').style.opacity=1;
 setTimeout(()=>$('damageFlash').style.opacity=0,130);
 AudioSys.hurt();updateHUD();
 if(player.hp<=0)gameOver(false);}

// ---------- Combat ----------
function switchWeapon(id){
 if(!save.owned.includes(id)||id===player.weapon)return;
 player.weapon=id;player.reloading=0;AudioSys.ui();
 toast(WEAPONS[id].icon+' '+WEAPONS[id].name,1100);updateHUD();}
function cycleWeapon(dir=1){
 const list=ownedWeapons();if(list.length<2)return;
 const i=list.indexOf(player.weapon);
 switchWeapon(list[(i+dir+list.length)%list.length]);}
function shoot(){
 if(state!=='playing'||photoMode||mode!=='foot'||player.fireCd>0||player.reloading>0)return;
 const w=WEAPONS[player.weapon];
 if(player.ammo[player.weapon]<=0){reload();return;}
 player.ammo[player.weapon]--;player.fireCd=w.cd;shots++;
 AudioSys.shoot(player.weapon);AudioSys.vibrate(18);
 const origin=player.pos.clone().add(new THREE.Vector3(0,1.45,0));
 const baseDir=new THREE.Vector3(Math.sin(player.angle),0,Math.cos(player.angle));
 burst(origin.clone().add(baseDir.clone().multiplyScalar(.8)),0xffc850,4,3);
 const skin=SKINS[settings.skin]||SKINS.default;
 for(let pellet=0;pellet<w.pellets;pellet++){
  const dir=baseDir.clone();
  dir.x+=rand(-w.spread,w.spread);dir.z+=rand(-w.spread,w.spread);dir.normalize();
  let best=null,bestScore=1e9;
  const cone=settings.aimAssist?.42:.16;
  for(const e of enemies){
   const to=e.pos.clone().sub(player.pos);to.y=0;const dist=to.length();
   if(dist>90)continue;
   const ang=Math.acos(clamp(to.normalize().dot(dir),-1,1));
   const score=ang*60+dist*.12;
   if(ang<cone&&score<bestScore){bestScore=score;best=e;}}
  const end=best?best.pos.clone().add(new THREE.Vector3(0,1.25,0))
    :origin.clone().add(dir.multiplyScalar(60));
  tracer(origin,end,skin.tracer);
  if(best){hits++;const crit=Math.random()<.14;
   const dist=best.pos.distanceTo(player.pos);
   let dmg=rand(w.dmg[0],w.dmg[1])*(crit?1.8:1)*(best.boss?.85:1);
   if(player.weapon==='shotgun')dmg*=clamp(1.25-dist*.025,.35,1.25);
   best.hp-=dmg;AudioSys.hit(crit);
   burst(end,crit?0xff2d55:0xffa02d,crit?14:8,5);
   damageNumber(end,dmg,crit);
   const hm=$('hitmarker');hm.style.opacity=1;hm.style.color=crit?'#ff5d7a':'#fff';
   clearTimeout(hm._h);hm._h=setTimeout(()=>hm.style.opacity=0,110);
   best.bar.scale.x=clamp(best.hp/best.maxHp,0,1);
   if(best.hp<=0)killEnemy(best);}}
 if(player.ammo[player.weapon]===0)setTimeout(reload,260);
 updateHUD();}
function killEnemy(e){
 burst(e.pos.clone().add(new THREE.Vector3(0,1.2,0)),e.boss?0xff2d55:0xffa02d,26,8);
 AudioSys.boom();scene.remove(e.mesh);
 enemies.splice(enemies.indexOf(e),1);kills++;save.kills++;
 if(e.boss)save.bossKills++;
 combo++;comboTimer=3.5;save.bestCombo=Math.max(save.bestCombo,combo);
 revenge=clamp(revenge+(e.boss?40:9+combo),0,100);
 const d=dailyObjective();
 if(!d.claimed){d.kills++;if(d.kills>=15){d.claimed=true;addMoney(500);toast('🎯 DAILY COMPLETE +$500',3200);}}
 killFeed('☠ '+e.label+' down'+(combo>=3?' · '+combo+'× combo':''));
 addMoney(e.boss?500:60+wave*10);
 if(Math.random()<.4)spawnPickup(['health','armor','ammo'][Math.floor(Math.random()*3)],e.pos.x,e.pos.z);
 const m=MISSIONS[missionIdx];
 if(m&&(m.type==='wave'||m.type==='boss')){
  missionProgress++;
  if(missionProgress>=m.count)completeMission();else updateHUD();}
 checkAchievements();persist();}
function reload(){const w=WEAPONS[player.weapon];
 if(player.reloading>0||player.ammo[player.weapon]===w.mag)return;
 player.reloading=w.reload;AudioSys.reloadS();updateHUD();}
function activateRevenge(){
 if(revenge<35||slowmo>0){if(state==='playing')toast('🌙 Revenge meter needs 35% ('+Math.floor(revenge)+'%)',1400);return;}
 slowmo=4.5;revenge=Math.max(0,revenge-35);
 $('slowmoFx').style.opacity=1;AudioSys.stinger('boss');AudioSys.vibrate(70);
 toast('🌙 REVENGE MODE — time bends for you',2200);updateHUD();}
function toggleCar(){
 if(state!=='playing')return;
 if(mode==='foot'){
  if(player.pos.distanceTo(car.pos)<4.5){mode='car';player.mesh.visible=false;toast('🚗 Driving — Shift = boost');}
  else toast('Get closer to your car 🚗');
 }else{mode='foot';player.mesh.visible=true;
  player.pos.copy(car.pos).add(new THREE.Vector3(Math.cos(car.angle)*2.2,0,-Math.sin(car.angle)*2.2));
  AudioSys.setEngine(false,0);}
 AudioSys.ui();updateHUD();}
function collide(pos,radius,isCar=false){
 pos.x=clamp(pos.x,-WORLD-20,WORLD+20);pos.z=clamp(pos.z,-WORLD-20,WORLD+20);
 for(const c of nearbyColliders(pos.x,pos.z)){
  const dx=pos.x-c.x,dz=pos.z-c.z;
  if(Math.abs(dx)<c.hw+radius&&Math.abs(dz)<c.hd+radius){
   if(c.hw+radius-Math.abs(dx)<c.hd+radius-Math.abs(dz))pos.x=c.x+Math.sign(dx||1)*(c.hw+radius);
   else pos.z=c.z+Math.sign(dz||1)*(c.hd+radius);
   if(isCar&&Math.abs(car.speed)>9){damagePlayer(4);car.speed*=.45;
     burst(pos.clone().setY(1),0xffc850,12,7);AudioSys.boom();}
   else if(isCar)car.speed*=.7;}}}

// ---------- Input (audited: multi-touch move+aim+fire simultaneously) ----------
const keys={};let joyVec={x:0,y:0},touchSprint=false,sprintToggled=false,fireHeld=false;
const inputState={keys:new Set(),joy:'0.00,0.00',buttons:new Set(),mouse:'—',pad:'none',last:'—'};
function noteInput(what){inputState.last=what;}
addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;
 keys[e.code]=true;inputState.keys.add(e.code);noteInput('key '+e.code);
 if(e.code==='Space'){e.preventDefault();fireHeld=true;shoot();}
 if(e.code==='KeyR')reload();
 if(e.code==='KeyF')toggleCar();
 if(e.code==='KeyX')activateRevenge();
 if(e.code==='KeyH')togglePhoto();
 if(e.code==='Tab'){e.preventDefault();cycleWeapon(e.shiftKey?-1:1);}
 if(['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){
  const id=WEAPON_ORDER[Number(e.code.slice(-1))-1];
  if(save.owned.includes(id))switchWeapon(id);else toast('🔒 Buy '+WEAPONS[id].name+' in the Shop',1600);}
 if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
  if(settings.sprintMode==='toggle'&&!e.repeat)sprintToggled=!sprintToggled;}
 if(e.code==='KeyP'||e.code==='Escape'){
  if(photoMode)togglePhoto();else togglePause();}});
addEventListener('keyup',e=>{keys[e.code]=false;inputState.keys.delete(e.code);
 if(e.code==='Space')fireHeld=false;});
addEventListener('wheel',e=>{if(state==='playing')cycleWeapon(e.deltaY>0?1:-1);},{passive:true});
addEventListener('contextmenu',e=>e.preventDefault());
let dragId=null,lastPX=0,lastPY=0,downAt=0,moved=0;
function aimCurve(v){const a=Math.abs(v);
 if(settings.aimCurve==='soft')return Math.sign(v)*a*(0.55+0.45*Math.min(1,a/14));
 if(settings.aimCurve==='fast')return v*1.35;return v;}
canvas.addEventListener('pointerdown',e=>{
 if(dragId!==null)return;dragId=e.pointerId;
 canvas.setPointerCapture(e.pointerId);
 lastPX=e.clientX;lastPY=e.clientY;downAt=performance.now();moved=0;
 inputState.mouse='down '+Math.round(e.clientX)+','+Math.round(e.clientY);noteInput('canvas pointerdown');});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerId!==dragId)return;
 const dx=e.clientX-lastPX,dy=e.clientY-lastPY;lastPX=e.clientX;lastPY=e.clientY;
 moved+=Math.abs(dx)+Math.abs(dy);
 inputState.mouse='drag Δ'+Math.round(dx)+','+Math.round(dy);
 if(state!=='playing'&&!photoMode)return;
 camYaw-=aimCurve(dx)*.005*settings.sens;
 camPitch=clamp(camPitch+aimCurve(dy)*.0035*settings.sens,.08,.95);});
function canvasUp(e){
 if(e.pointerId!==dragId)return;dragId=null;inputState.mouse='up';
 if(state==='playing'&&!photoMode&&performance.now()-downAt<240&&moved<7)shoot();}
canvas.addEventListener('pointerup',canvasUp);
canvas.addEventListener('pointercancel',canvasUp);
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
const joyBase=$('joyBase'),joyKnob=$('joyKnob');let joyId=null;
function joyMove(e){const r=joyBase.getBoundingClientRect();
 let dx=(e.clientX-(r.left+r.width/2))/(r.width/2),dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
 const len=Math.hypot(dx,dy);
 if(len<settings.deadZone){dx=0;dy=0;}
 else{const scaled=(len-settings.deadZone)/(1-settings.deadZone);
  dx=dx/len*Math.min(1,scaled);dy=dy/len*Math.min(1,scaled);}
 joyVec={x:dx,y:dy};inputState.joy=dx.toFixed(2)+','+dy.toFixed(2);noteInput('joystick');
 joyKnob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`;}
joyBase.addEventListener('pointerdown',e=>{e.preventDefault();joyId=e.pointerId;
 joyBase.setPointerCapture(joyId);joyMove(e);});
joyBase.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e);});
const joyEnd=e=>{if(e.pointerId===joyId){joyId=null;joyVec={x:0,y:0};
 inputState.joy='0.00,0.00';joyKnob.style.transform='translate(-50%,-50%)';}};
joyBase.addEventListener('pointerup',joyEnd);joyBase.addEventListener('pointercancel',joyEnd);
document.querySelectorAll('.tBtn').forEach(b=>{
 const act=b.dataset.act;
 const press=e=>{e.preventDefault();b.setPointerCapture&&e.pointerId!==undefined&&b.setPointerCapture(e.pointerId);
  b.classList.add('activeBtn');inputState.buttons.add(act);noteInput('button '+act);
  if(act==='fire'){fireHeld=true;shoot();}
  if(act==='enter')toggleCar();
  if(act==='weapon')cycleWeapon(1);
  if(act==='revenge')activateRevenge();
  if(act==='reload')reload();
  if(act==='sprint'){if(settings.sprintMode==='toggle')sprintToggled=!sprintToggled;touchSprint=true;}};
 const release=()=>{b.classList.remove('activeBtn');inputState.buttons.delete(act);
  if(act==='fire')fireHeld=false;
  if(act==='sprint')touchSprint=false;};
 b.addEventListener('pointerdown',press);
 b.addEventListener('pointerup',release);
 b.addEventListener('pointercancel',release);
 b.addEventListener('lostpointercapture',release);});
let padPrev=[];
function pollGamepad(){
 const gp=navigator.getGamepads&&[...navigator.getGamepads()].find(Boolean);
 inputState.pad=gp?gp.id.slice(0,28):'none';
 if(!gp||state!=='playing')return null;
 const dz=v=>Math.abs(v)>settings.deadZone?v:0;
 const ax=dz(gp.axes[0]||0),ay=dz(gp.axes[1]||0);
 camYaw-=aimCurve(dz(gp.axes[2]||0)*14)*.0032*settings.sens;
 camPitch=clamp(camPitch+aimCurve(dz(gp.axes[3]||0)*14)*.0022*settings.sens,.08,.95);
 const press=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
 if(press(7)){fireHeld=true;if(!padPrev[7])shoot();}else if(padPrev[7])fireHeld=false;
 if(press(3)&&!padPrev[3])toggleCar();
 if(press(5)&&!padPrev[5])reload();
 if(press(4)&&!padPrev[4])cycleWeapon(-1);
 if(press(2)&&!padPrev[2])activateRevenge();
 if(press(9)&&!padPrev[9])togglePause();
 if(press(10)&&!padPrev[10]&&settings.sprintMode==='toggle')sprintToggled=!sprintToggled;
 padPrev=gp.buttons.map(b=>b.pressed);
 const pressed=gp.buttons.map((b,i)=>b.pressed?i:null).filter(v=>v!==null);
 if(pressed.length)noteInput('gamepad '+pressed.join(','));
 return {x:ax,y:ay,sprint:press(10)};}
setInterval(()=>{const el=$('controlTest');if(!el||$('tab-settings').classList.contains('hidden'))return;
 el.textContent='keys: '+([...inputState.keys].join(' ')||'—')+
  '\njoystick: '+inputState.joy+'  dead zone '+settings.deadZone.toFixed(2)+
  '\ntouch buttons: '+([...inputState.buttons].join(' ')||'—')+
  '\nmouse/canvas: '+inputState.mouse+
  '\ngamepad: '+inputState.pad+
  '\nfire held: '+fireHeld+' · sprint toggle: '+sprintToggled+
  '\nlast input: '+inputState.last;},160);
loadProgress(80,'Tailoring outfit & ride…');

// ---------- Customization ----------
function applyTheme(){
 const th=THEMES[settings.theme]||THEMES.neon,mood=MOODS[settings.mood]||MOODS.midnight;
 const root=document.documentElement.style;
 root.setProperty('--accent',th.accent);root.setProperty('--accent2',th.accent2);
 root.setProperty('--panelBorder',th.accent+'88');
 scene.background.setHex(th.bg).multiplyScalar(mood.bgMul);
 scene.fog.color.setHex(th.fog);
 hemi.intensity=mood.hemi;moonLight.intensity=mood.moon;moonLight.color.setHex(mood.moonCol);
 moonGlow.material.color.setHex(th.neon[1]);
 playerLight.color.setHex(th.light);
 boundaryWall.material.color.setHex(th.neon[1]);
 marker.material.color.setHex(th.neon[2]);
 for(const n of neonMeshes)n.mesh.material=neonMat(th.neon[n.slot]);
 applyQuality();AudioSys.setWeatherAudio();}
function applyCustomization(){
 const u=player.mesh.userData;
 u.torso.material=mat(settings.outfit);u.armL.children[0].material=mat(settings.outfit);
 u.armR.children[0].material=mat(settings.outfit);
 u.legL.children[0].material=mat(settings.pants);u.legR.children[0].material=mat(settings.pants);
 u.hair.material=mat(settings.hair);
 u.gunMat.color.setHex((SKINS[settings.skin]||SKINS.default).gun);
 const c=car.mesh.userData;
 c.paint.color.setHex(settings.carPaint);
 if(c.under)c.under.color.setHex(settings.underglow);
 c.spoiler.visible=settings.spoiler==='gt';c.duck.visible=settings.spoiler==='duck';
 const hub={sport:0xc0c8e0,gold:0xd4af37,neon:0x22d3ee,black:0x14141c}[settings.wheels];
 c.hubMat.color.setHex(hub);
 const hl={warm:0xfff2c0,ice:0xbfe9ff,violet:0xd8b4ff}[settings.headlights];
 c.headMat.color.setHex(hl);if(c.beam)c.beam.color.setHex(hl);
 const cross=$('crosshair');
 cross.className='cross-'+settings.crosshair;
 cross.textContent={plus:'+',dot:'•',ring:'◎',x:'✕'}[settings.crosshair]||'+';}
function swatchRow(elId,items,get,set){
 const el=$(elId);el.innerHTML='';
 for(const it of items){
  const b=document.createElement('button');
  b.className='swatch'+(it.cls?' '+it.cls:'');
  b.style.background=it.css;b.title=it.label;
  if(it.cls)b.textContent=it.label;
  else b.innerHTML='<span>'+it.label+'</span>';
  if(get()===it.value)b.classList.add('sel');
  b.onclick=()=>{set(it.value);persist();AudioSys.init();AudioSys.ui();
   applyTheme();applyCustomization();buildCustomUI();updateHUD();};
  el.appendChild(b);}}
const hexCss=h=>'#'+h.toString(16).padStart(6,'0');
function buildCustomUI(){
 swatchRow('themeRow',Object.entries(THEMES).map(([k,v])=>({
   value:k,label:v.label,cls:'themeSwatch',
   css:'linear-gradient(120deg,'+v.accent2+','+v.accent+')'})),
  ()=>settings.theme,v=>settings.theme=v);
 const outfits=[[0x141824,'Midnight'],[0x7a0d24,'Blood'],[0xd4af37,'Gold'],[0x123a2a,'Viper'],[0x5b2a86,'Royal'],[0xe8ecff,'Ghost'],[0xff7847,'Ember'],[0x2456c8,'Cobalt']];
 swatchRow('outfitRow',outfits.map(([v,l])=>({value:v,label:l,css:hexCss(v)})),
  ()=>settings.outfit,v=>settings.outfit=v);
 const pants=[[0x232a44,'Navy'],[0x101014,'Black'],[0x4a3421,'Brown'],[0x39406b,'Slate'],[0x7a0d24,'Wine'],[0xe8ecff,'White']];
 swatchRow('pantsRow',pants.map(([v,l])=>({value:v,label:l,css:hexCss(v)})),
  ()=>settings.pants,v=>settings.pants=v);
 const hair=[[0x111111,'Black'],[0x4a2c14,'Brown'],[0xd4af37,'Blond'],[0xff2d78,'Pink'],[0x22d3ee,'Cyan'],[0xe8ecff,'Silver']];
 swatchRow('hairRow',hair.map(([v,l])=>({value:v,label:l,css:hexCss(v)})),
  ()=>settings.hair,v=>settings.hair=v);
 const paints=[[0xb3122e,'Revenge Red'],[0x0a0a12,'Stealth'],[0xd4af37,'Gold'],[0x2456c8,'Cobalt'],[0x123a2a,'Viper Green'],[0x5b2a86,'Royal Purple'],[0xe8ecff,'Ghost White'],[0xff7847,'Ember']];
 swatchRow('carPaintRow',paints.map(([v,l])=>({value:v,label:l,css:hexCss(v)})),
  ()=>settings.carPaint,v=>settings.carPaint=v);
 const glows=[[0xff2d78,'Pink'],[0x22d3ee,'Cyan'],[0x39ff88,'Toxic'],[0xffc850,'Gold'],[0x8b5cf6,'Violet'],[0xff1744,'Crimson']];
 swatchRow('underglowRow',glows.map(([v,l])=>({value:v,label:l,css:hexCss(v)})),
  ()=>settings.underglow,v=>settings.underglow=v);}
function renderShop(){
 const el=$('shopList');el.innerHTML='';
 for(const item of SHOP){
  const owned=save.owned.includes(item.id);
  const row=document.createElement('div');row.className='shopItem';
  row.innerHTML='<div class="grow"><b>'+item.name+'</b><small>'+item.desc+'</small></div>';
  const btn=document.createElement('button');btn.className='buyBtn';
  btn.textContent=owned?'OWNED ✓':'$'+item.price;
  btn.disabled=owned||save.money<item.price;
  btn.onclick=()=>{if(save.money<item.price||save.owned.includes(item.id))return;
   save.money-=item.price;save.owned.push(item.id);
   AudioSys.init();AudioSys.cash();persist();renderShop();updateHUD();
   toast('🛒 '+item.name+' unlocked!',2400);
   if(item.kind==='weapon')switchWeapon(item.id);};
  row.appendChild(btn);el.appendChild(row);}
 $('shopMoney').textContent='💵 $'+save.money;}

// ---------- Flow ----------
function applyUpgrades(){
 player.maxHp=save.owned.includes('hp2')?140:100;
 player.hp=player.maxHp;
 player.armor=save.owned.includes('armor2')?100:50;}
function resetRun(fromSave){
 for(const e of enemies)scene.remove(e.mesh);enemies.length=0;
 for(const p of pickups)scene.remove(p.mesh);pickups.length=0;
 applyUpgrades();
 WEAPON_ORDER.forEach(w=>player.ammo[w]=WEAPONS[w].mag);
 player.pos.set(0,0,10);player.angle=Math.PI;player.reloading=0;
 if(!save.owned.includes(player.weapon))player.weapon='pistol';
 car.pos.set(5,0,16);car.angle=Math.PI;car.speed=0;mode='foot';
 player.mesh.visible=true;camYaw=Math.PI;
 kills=0;shots=0;hits=0;elapsed=0;combo=0;revenge=0;slowmo=0;
 $('slowmoFx').style.opacity=0;$('killFeed').innerHTML='';
 if(!fromSave)save.mission=0;
 startMission(clamp(save.mission||0,0,MISSIONS.length-1));}
function startGame(fromSave){
 AudioSys.init();AudioSys.applyVolumes();AudioSys.setWeatherAudio();
 $('menu').classList.add('hidden');$('gameover').classList.add('hidden');$('pause').classList.add('hidden');
 $('hud').classList.remove('hidden');state='playing';photoMode=false;
 document.body.classList.remove('photo');$('photoHint').classList.add('hidden');
 resetRun(fromSave);updateHUD();
 toast('🌙 DARK NIGHT REVENGE',2600);}
function togglePause(){
 if(state==='playing'){state='paused';$('pause').classList.remove('hidden');AudioSys.setEngine(false,0);}
 else if(state==='paused'){state='playing';$('pause').classList.add('hidden');}}
function togglePhoto(){
 if(state!=='playing'&&!photoMode)return;
 photoMode=!photoMode;
 document.body.classList.toggle('photo',photoMode);
 $('photoHint').classList.toggle('hidden',!photoMode);
 $('pause').classList.add('hidden');
 if(photoMode){state='playing';toast('📷 Photo mode — H to exit',1800);}}
function gameOver(won){
 state='over';AudioSys.setEngine(false,0);AudioSys.setMode(won?'victory':'menu');
 if(won)AudioSys.stinger('victory');
 save.bestWave=Math.max(save.bestWave,wave);persist();
 $('goTitle').textContent=won?'👑 THE NIGHT IS YOURS':'THE NIGHT WINS… THIS TIME';
 $('goStats').innerHTML=`Kills <b>${kills}</b> · Best combo <b>${save.bestCombo}×</b> · Accuracy <b>${shots?Math.round(hits/shots*100):0}%</b><br>Money <b>$${save.money}</b> · Level <b>${save.level}</b> · Wave <b>${wave}</b> · Time <b>${Math.floor(elapsed/60)}:${String(Math.floor(elapsed%60)).padStart(2,'0')}</b>`;
 $('gameover').classList.remove('hidden');}
function victory(){addMoney(2000);gameOver(true);}
$('startBtn').onclick=()=>startGame(false);
$('continueBtn').onclick=()=>startGame(true);
$('pauseBtn').onclick=()=>togglePause();
$('photoBtn').onclick=()=>togglePhoto();
$('pausePhotoBtn').onclick=()=>{if(state==='paused')state='playing';togglePhoto();};
$('resumeBtn').onclick=()=>togglePause();
$('restartBtn').onclick=()=>startGame(false);
$('retryBtn').onclick=()=>startGame(true);
const toMenu=()=>{state='menu';photoMode=false;document.body.classList.remove('photo');
 $('photoHint').classList.add('hidden');
 $('pause').classList.add('hidden');$('gameover').classList.add('hidden');
 $('hud').classList.add('hidden');$('menu').classList.remove('hidden');
 AudioSys.setEngine(false,0);AudioSys.setMode('menu');renderShop();updateHUD();};
$('quitBtn').onclick=toMenu;$('goMenuBtn').onclick=toMenu;
document.querySelectorAll('.tabBtn').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.tabBtn').forEach(x=>x.classList.toggle('active',x===b));
 document.querySelectorAll('.tabPage').forEach(p=>p.classList.add('hidden'));
 $('tab-'+b.dataset.tab).classList.remove('hidden');
 AudioSys.init();AudioSys.ui();
 if(b.dataset.tab==='shop')renderShop();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&state==='playing'&&!photoMode)togglePause();
 if(AudioSys.ctx){if(document.hidden)AudioSys.ctx.suspend();
  else if(settings.sound)AudioSys.ctx.resume();}});

// ---------- Settings wiring ----------
function syncSettingsUI(){
 $('profileSel').value=profile;$('nameInput').value=settings.name;$('tagInput').value=settings.tag;
 $('qualitySel').value=settings.quality;$('sensRange').value=settings.sens*100;
 $('handSel').value=settings.hand;$('btnSizeRange').value=settings.btnSize*100;
 $('btnOpacityRange').value=settings.btnOpacity*100;
 $('soundChk').checked=settings.sound;$('vibrateChk').checked=settings.vibrate;
 $('weatherSel').value=settings.weather;$('moodSel').value=settings.mood;
 $('crossSel').value=settings.crosshair;$('skinSel').value=settings.skin;
 $('wheelSel').value=settings.wheels;$('spoilerSel').value=settings.spoiler;
 $('headlightSel').value=settings.headlights;$('diffSel').value=settings.difficulty;
 $('renderRange').value=settings.renderDist*100;
 $('hudScaleRange').value=settings.hudScale*100;$('hudOpacityRange').value=settings.hudOpacity*100;
 $('volMaster').value=settings.volMaster*100;$('volMusic').value=settings.volMusic*100;
 $('volSfx').value=settings.volSfx*100;$('fpsChk').checked=settings.fps;
 $('dmgNumChk').checked=settings.dmgNums;$('aimChk').checked=settings.aimAssist;
 $('autoFireChk').checked=settings.autoFire;$('sprintSel').value=settings.sprintMode;
 $('deadRange').value=settings.deadZone*100;$('curveSel').value=settings.aimCurve;
 $('langSel').value=settings.lang;
 document.body.classList.toggle('leftHand',settings.hand==='left');
 const root=document.documentElement.style;
 root.setProperty('--btnScale',settings.btnSize);
 root.setProperty('--btnOpacity',settings.btnOpacity);
 root.setProperty('--hudScale',settings.hudScale);
 root.setProperty('--hudOpacity',settings.hudOpacity);
 $('fpsBox').classList.toggle('hidden',!settings.fps);
 applyTheme();applyCustomization();buildCustomUI();renderShop();updateHUD();}
const bind=(id,ev,fn)=>$(id)[ev]=e=>{fn(e);persist();};
bind('qualitySel','onchange',e=>{settings.quality=e.target.value;autoQualityDrop=0;syncSettingsUI();});
bind('sensRange','oninput',e=>settings.sens=e.target.value/100);
bind('handSel','onchange',e=>{settings.hand=e.target.value;syncSettingsUI();});
bind('btnSizeRange','oninput',e=>{settings.btnSize=e.target.value/100;syncSettingsUI();});
bind('btnOpacityRange','oninput',e=>{settings.btnOpacity=e.target.value/100;syncSettingsUI();});
bind('soundChk','onchange',e=>{settings.sound=e.target.checked;
 if(settings.sound){AudioSys.init();}AudioSys.applyVolumes();});
bind('vibrateChk','onchange',e=>settings.vibrate=e.target.checked);
bind('weatherSel','onchange',e=>{settings.weather=e.target.value;applyTheme();});
bind('moodSel','onchange',e=>{settings.mood=e.target.value;applyTheme();});
bind('crossSel','onchange',e=>{settings.crosshair=e.target.value;applyCustomization();});
bind('skinSel','onchange',e=>{settings.skin=e.target.value;applyCustomization();});
bind('wheelSel','onchange',e=>{settings.wheels=e.target.value;applyCustomization();});
bind('spoilerSel','onchange',e=>{settings.spoiler=e.target.value;applyCustomization();});
bind('headlightSel','onchange',e=>{settings.headlights=e.target.value;applyCustomization();});
bind('diffSel','onchange',e=>settings.difficulty=e.target.value);
bind('renderRange','oninput',e=>{settings.renderDist=e.target.value/100;applyQuality();});
bind('hudScaleRange','oninput',e=>{settings.hudScale=e.target.value/100;syncSettingsUI();});
bind('hudOpacityRange','oninput',e=>{settings.hudOpacity=e.target.value/100;syncSettingsUI();});
bind('volMaster','oninput',e=>{settings.volMaster=e.target.value/100;AudioSys.init();AudioSys.applyVolumes();});
bind('volMusic','oninput',e=>{settings.volMusic=e.target.value/100;AudioSys.init();AudioSys.applyVolumes();});
bind('volSfx','oninput',e=>{settings.volSfx=e.target.value/100;AudioSys.init();AudioSys.applyVolumes();});
bind('fpsChk','onchange',e=>{settings.fps=e.target.checked;syncSettingsUI();});
bind('dmgNumChk','onchange',e=>settings.dmgNums=e.target.checked);
bind('aimChk','onchange',e=>settings.aimAssist=e.target.checked);
bind('autoFireChk','onchange',e=>settings.autoFire=e.target.checked);
bind('sprintSel','onchange',e=>{settings.sprintMode=e.target.value;sprintToggled=false;});
bind('deadRange','oninput',e=>settings.deadZone=e.target.value/100);
bind('curveSel','onchange',e=>settings.aimCurve=e.target.value);
bind('langSel','onchange',e=>settings.lang=e.target.value);
bind('nameInput','oninput',e=>{settings.name=e.target.value.toUpperCase()||'WOLF';updateHUD();});
bind('tagInput','oninput',e=>{settings.tag=e.target.value.toUpperCase()||'DNR';updateHUD();});
$('profileSel').onchange=e=>{profile=e.target.value;loadProfile();
 save.bossKills=save.bossKills||0;save.bestCombo=save.bestCombo||0;
 persist();syncSettingsUI();toast('👤 Profile slot '+profile+' loaded',1600);};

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
 for(const e of enemies)dot(e.pos.x,e.pos.z,
  e.boss?'#ff2d55':e.type==='sniper'?'#59c2ff':e.type==='heavy'?'#b388ff':'#ff7043',e.boss?5:3.5);
 if(marker.visible)dot(marker.position.x,marker.position.z,'#ffc850',5);
 dot(car.pos.x,car.pos.z,'#59c2ff',4);
 const f=focusPos(),ang=mode==='car'?car.angle:player.angle;
 mm.save();mm.translate(c+f.x*scale,c+f.z*scale);
 mm.rotate(Math.atan2(Math.sin(ang),-Math.cos(ang))+Math.PI);
 mm.fillStyle='#fff';mm.beginPath();mm.moveTo(0,-7);mm.lineTo(5,6);mm.lineTo(-5,6);
 mm.closePath();mm.fill();mm.restore();}
loadProgress(92,'Final checks…');

// ---------- Main loop (delta-capped, FPS-adaptive) ----------
const clock=new THREE.Clock();let walkT=0,hudT=0,fpsFrames=0,fpsTime=0,fpsShown=60,lowFpsStreak=0;
function tick(){
 requestAnimationFrame(tick);
 const rawDt=clock.getDelta(),t=clock.elapsedTime;
 // FPS meter + adaptive quality
 fpsFrames++;fpsTime+=rawDt;
 if(fpsTime>=.5){fpsShown=Math.round(fpsFrames/fpsTime);fpsFrames=0;fpsTime=0;
  if(settings.fps)$('fpsBox').textContent=fpsShown+' FPS'+(autoQualityDrop?' · auto-Q'+autoQualityDrop:'');
  if(state==='playing'&&fpsShown<27&&autoQualityDrop<2){
   if(++lowFpsStreak>=3){autoQualityDrop++;lowFpsStreak=0;applyQuality();
    toast('⚙ Auto-optimization: effects reduced for smoothness',2200);}}
  else if(fpsShown>45)lowFpsStreak=0;}
 // slow-mo time scale (player full speed, world slowed via enemy dt)
 if(slowmo>0){slowmo-=rawDt;if(slowmo<=0)$('slowmoFx').style.opacity=0;}
 timeScale=slowmo>0?.38:1;
 const dt=Math.min(rawDt,.05);
 const enemyDt=dt*timeScale;
 const pad=pollGamepad();
 if(state==='playing'&&!photoMode){
  elapsed+=dt;
  if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0){combo=0;updateHUD();}}
  if(fireHeld&&settings.autoFire)shoot();
  let ix=joyVec.x,iy=joyVec.y;
  if(keys.KeyA)ix-=1;if(keys.KeyD)ix+=1;
  if(keys.KeyW||keys.ArrowUp)iy-=1;if(keys.KeyS||keys.ArrowDown)iy+=1;
  if(keys.ArrowLeft)camYaw+=1.9*dt*settings.sens;
  if(keys.ArrowRight)camYaw-=1.9*dt*settings.sens;
  if(pad){ix+=pad.x;iy+=pad.y;}
  ix=clamp(ix,-1,1);iy=clamp(iy,-1,1);
  const sprintHeld=keys.ShiftLeft||keys.ShiftRight||touchSprint||(pad&&pad.sprint);
  const sprint=settings.sprintMode==='toggle'?sprintToggled:sprintHeld;
  if(keys.KeyQ)camYaw+=1.9*dt*settings.sens;
  if(keys.KeyE)camYaw-=1.9*dt*settings.sens;
  if(mode==='foot'){
   const len=Math.hypot(ix,iy);
   if(len>.12){
    const moveAng=camYaw+Math.atan2(-ix,-iy)+Math.PI;
    let diff=((moveAng-player.angle+Math.PI*3)%(Math.PI*2))-Math.PI;
    player.angle+=diff*Math.min(1,dt*12);
    const base=sprint?(save.owned.includes('boots')?10.9:9.2):5.6;
    const sp=base*Math.min(1,len);
    player.pos.x+=Math.sin(player.angle)*sp*dt;
    player.pos.z+=Math.cos(player.angle)*sp*dt;
    player.speedNow=sp;walkT+=dt*(sprint?1.5:1);
    stepTimer-=dt*(sprint?1.5:1);
    if(stepTimer<=0){stepTimer=.34;AudioSys.step(sprint);}
   }else{player.speedNow=0;
    let diff=((camYaw+Math.PI-player.angle+Math.PI*3)%(Math.PI*2))-Math.PI;
    player.angle+=diff*Math.min(1,dt*8);}
   collide(player.pos,.55);
   player.mesh.position.copy(player.pos);
   player.mesh.rotation.y=player.angle;
   animatePerson(player.mesh,walkT,player.speedNow,true);
   AudioSys.setEngine(false,0);
  }else{
   const throttle=clamp(-iy,-1,1),steerIn=clamp(ix,-1,1);
   const engineBoost=save.owned.includes('engine')?1.22:1;
   const maxF=(sprint?38:27)*engineBoost;
   if(throttle>0)car.speed+=22*engineBoost*throttle*dt;
   else if(throttle<0)car.speed+=(car.speed>1?-34:-13)*Math.abs(throttle)*dt;
   car.speed-=car.speed*.55*dt;
   car.speed=clamp(car.speed,-13,maxF);
   if(Math.abs(car.speed)>.4)
    car.angle-=steerIn*1.55*dt*clamp(Math.abs(car.speed)/12,0,1)*Math.sign(car.speed);
   car.steer+=(steerIn*.5-car.steer)*Math.min(1,dt*10);
   car.pos.x+=Math.sin(car.angle)*car.speed*dt;
   car.pos.z+=Math.cos(car.angle)*car.speed*dt;
   collide(car.pos,1.7,true);
   for(const e of[...enemies])if(Math.abs(car.speed)>7&&e.pos.distanceTo(car.pos)<2.6){
     e.hp-=Math.abs(car.speed)*4;burst(e.pos.clone().setY(1.2),0xffa02d,16,8);AudioSys.boom();
     damageNumber(e.pos.clone().setY(1.8),Math.abs(car.speed)*4,false);
     if(e.hp<=0)killEnemy(e);else e.bar.scale.x=clamp(e.hp/e.maxHp,0,1);
     car.speed*=.82;}
   AudioSys.setEngine(true,car.speed,sprint&&throttle>0);
   if(sprint&&Math.abs(car.speed)>20&&Math.random()<.6)
     burst(car.pos.clone().add(new THREE.Vector3(-Math.sin(car.angle)*2.4,.4,-Math.cos(car.angle)*2.4)),0x59c2ff,2,2);}
  car.mesh.position.copy(car.pos);car.mesh.rotation.y=car.angle;
  car.mesh.rotation.z=-car.steer*clamp(Math.abs(car.speed)/30,0,1)*.14;
  for(const w of car.mesh.userData.wheels)w.rotation.x+=car.speed*dt/.38;
  car.mesh.userData.wheels[0].rotation.y=car.steer;
  car.mesh.userData.wheels[1].rotation.y=car.steer;
  player.fireCd=Math.max(0,player.fireCd-dt);
  if(player.reloading>0){player.reloading-=dt;
   if(player.reloading<=0){player.ammo[player.weapon]=WEAPONS[player.weapon].mag;updateHUD();}}
  // enemy AI by type
  const focus=focusPos();
  for(const e of enemies){
   const to=focus.clone().sub(e.pos);to.y=0;const dist=to.length();to.normalize();
   e.mesh.rotation.y=Math.atan2(to.x,to.z);
   let moving=0;
   const want=e.range;
   if(dist>want){e.pos.add(to.clone().multiplyScalar(e.speed*enemyDt));moving=e.speed;}
   else if(dist<want*.45&&!e.melee){e.pos.add(to.clone().multiplyScalar(-e.speed*.6*enemyDt));moving=e.speed*.6;}
   else{ // strafe at range
    e.strafeT-=enemyDt;if(e.strafeT<=0){e.strafeT=rand(1,2.6);e.strafe*=-1;}
    const side=new THREE.Vector3(-to.z,0,to.x);
    e.pos.add(side.multiplyScalar(e.strafe*e.speed*.45*enemyDt));moving=e.speed*.45;}
   for(const o of enemies)if(o!==e){const d=e.pos.distanceTo(o.pos);
     if(d<1.6&&d>0)e.pos.add(e.pos.clone().sub(o.pos).normalize().multiplyScalar((1.6-d)*enemyDt*3));}
   collide(e.pos,.55);e.walkT+=enemyDt;
   animatePerson(e.mesh,e.walkT,moving,true);
   e.shootCd-=enemyDt;
   if(e.melee){
    if(dist<2.4&&e.shootCd<=0){e.shootCd=rand(e.cdRange[0],e.cdRange[1]);
     damagePlayer(rand(e.dmg[0],e.dmg[1]));burst(focus.clone().setY(1.3),0xff3355,8,4);}}
   else if(e.shootCd<=0&&dist<(e.type==='sniper'?75:52)){
    e.shootCd=rand(e.cdRange[0],e.cdRange[1])/(1+wave*.05);
    const from=e.pos.clone().add(new THREE.Vector3(0,1.45,0));
    const hitChance=clamp(.62-dist*.009-(mode==='car'?.18:0)-(slowmo>0?.25:0),.08,.6);
    const target=focus.clone().add(new THREE.Vector3(rand(-1.4,1.4),1.2,rand(-1.4,1.4)));
    tracer(from,target,e.type==='sniper'?0x59c2ff:0xff5566);
    // spatial-ish: volume by distance, pan by relative angle
    const rel=Math.atan2(to.x,to.z)-camYaw;
    AudioSys.enemyShoot(dist,Math.sin(rel));
    burst(from,0xff8866,3,2.5);
    if(Math.random()<hitChance)damagePlayer(rand(e.dmg[0],e.dmg[1]));}}
  // pickups
  const magnet=save.owned.includes('magnet')?4.2:2.1;
  for(const p of[...pickups]){
   p.t+=dt;p.mesh.rotation.y+=dt*2.6;p.mesh.position.y=1+Math.sin(p.t*3)*.22;
   if(p.pos.distanceTo(focus)<magnet){
    if(p.kind==='health'){player.hp=Math.min(player.maxHp,player.hp+45);toast('+45 HP ❤️');}
    if(p.kind==='armor'){player.armor=Math.min(100,player.armor+50);toast('+50 ARMOR 🛡');}
    if(p.kind==='ammo'){WEAPON_ORDER.forEach(w=>player.ammo[w]=WEAPONS[w].mag);toast('AMMO REFILLED 🔫');}
    if(p.kind==='cash'){addMoney(150);toast('💵 +$'+Math.round(150*DIFF[settings.difficulty].reward));AudioSys.cash();
     const m=MISSIONS[missionIdx];
     if(m&&m.type==='collect'){missionProgress++;
       if(missionProgress>=m.count)completeMission();}}
    if(p.kind!=='cash')AudioSys.pickup();
    burst(p.pos,0xffe28a,12,5);
    scene.remove(p.mesh);pickups.splice(pickups.indexOf(p),1);updateHUD();}}
  const m=MISSIONS[missionIdx];
  if(m&&m.type==='reach'&&focus.distanceTo(new THREE.Vector3(m.x,0,m.z))<4)completeMission();
  if(m&&m.type==='reach')$('missionDist').textContent=
   '📍 '+Math.round(focus.distanceTo(new THREE.Vector3(m.x,0,m.z)))+'m';
  else $('missionDist').textContent='';
  marker.rotation.y+=dt*1.4;
  if(settings.weather==='storm'){thunderTimer-=dt;
   if(thunderTimer<=0){thunderTimer=rand(7,16);AudioSys.thunder();
    moonLight.intensity=3.2;setTimeout(()=>applyTheme(),140);}}
  hudT+=dt;if(hudT>.12){hudT=0;updateHUD();drawMinimap();}
 }
 // pooled particles/tracers
 for(const p of particlePool){if(!p.active)continue;
  p.life-=dt;p.vel.y-=12*dt;
  p.mesh.position.addScaledVector(p.vel,dt);
  if(p.life<=0){p.active=false;p.mesh.visible=false;}}
 for(const tr of tracerPool){if(!tr.active)continue;
  tr.life-=dt;tr.line.material.opacity=Math.max(0,tr.life*12);
  if(tr.life<=0){tr.active=false;tr.line.visible=false;}}
 if(rain&&rain.visible){
  const f=focusPos();rain.position.set(f.x,0,f.z);
  const pos=rain.geometry.attributes.position;
  const fall=settings.weather==='storm'?46:34;
  for(let i=0;i<pos.count;i++){let y=pos.getY(i)-dt*fall;if(y<0)y=55;pos.setY(i,y);}
  pos.needsUpdate=true;}
 const focus=focusPos().clone().add(new THREE.Vector3(0,mode==='car'?1.6:1.7,0));
 const dist=mode==='car'?12.5:8.6;
 const camTarget=focus.clone().add(new THREE.Vector3(
   Math.sin(camYaw)*Math.cos(camPitch)*dist,
   Math.sin(camPitch)*dist+1.2,
   Math.cos(camYaw)*Math.cos(camPitch)*dist));
 if(state==='menu'){
  const a=t*.07;camera.position.set(Math.sin(a)*46,20,Math.cos(a)*46);camera.lookAt(0,4,0);
  car.mesh.position.copy(car.pos);car.mesh.rotation.y=car.angle+t*.15;
  player.mesh.position.copy(player.pos);player.mesh.rotation.y=player.angle;
 }else{
  camera.position.lerp(camTarget,1-Math.pow(.0001,dt));
  camera.lookAt(focus.clone().add(new THREE.Vector3(-Math.sin(camYaw)*4,0,-Math.cos(camYaw)*4)));}
 playerLight.position.copy(focus).add(new THREE.Vector3(0,3.4,0));
 renderer.render(scene,camera);
}

// ---------- Boot ----------
syncSettingsUI();updateHUD();drawMinimap();tick();
loadProgress(100,'Ready — '+(Math.round(performance.now()-loadStart))+'ms');
setTimeout(()=>$('splash').classList.add('done'),420);
setTimeout(()=>$('splash').remove(),1100);
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 navigator.serviceWorker.register('sw.js').catch(()=>{});}
