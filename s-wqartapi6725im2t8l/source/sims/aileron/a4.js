
// ================= the game: loop, cameras, instruments, controls, autopilot, sound =================
const GAME={P:null,mesh:null,cfg:null,mode:'menu',paused:false,speed:1,cam:'chase',hour:10,t:0,fr:0,orbit:{yaw:0,pitch:0.15,dist:1,drag:false},look:{yaw:0,pitch:0},nav:null,mission:null};
const SPEEDS=[1,2,4,8,16,32,64,128,256,512];
let toastT=0;function toast(t,s){const e=$('toast');e.textContent=t;e.style.opacity=1;toastT=s||3}
function say(t){if(!SAVE.set.callouts||!window.speechSynthesis)return;try{const u=new SpeechSynthesisUtterance(t);u.rate=1.15;u.pitch=0.9;u.volume=SAVE.set.vol;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
const fmtAlt=m=>SAVE.set.metric?Math.round(m)+' m':Math.round(m*FT)+' ft',fmtSpd=ms=>SAVE.set.metric?Math.round(ms*3.6)+' km/h':Math.round(ms*KT)+' kt';

/* ---------- start a flight ---------- */
function windEnd(a,wdir){return a.ends.reduce((b,e)=>Math.abs(wrap180(e.hdg-wdir))<Math.abs(wrap180(b.hdg-wdir))?e:b)}
async function startFlight(cfg){GAME.cfg=cfg;const A=ACS[cfg.ac];
  WX.kind=cfg.wx;WX.windK=cfg.wind;WX.windDir=cfg.wdir;WX.turb=cfg.turb||0;GAME.hour=cfg.hour;applyWx();lightingTick(GAME.hour);
  if(GAME.mesh){GFX.sc.remove(GAME.mesh)}const P=newPlane(cfg.ac);GAME.P=P;GAME.mesh=buildAC(cfg.ac);GFX.sc.add(GAME.mesh);
  const a=APT(cfg.apt)||APTS[0],E=cfg.end!=null?a.ends[cfg.end]:windEnd(a,cfg.wdir);GAME.nav={a:APT(cfg.dest)||a,end:null};
  if(cfg.start==='rwy'){placePlane(P,E.tx+E.dx*(A.b>20?60:30),E.tz+E.dz*(A.b>20?60:30),E.hdg,0,0,true);P.flapI=A.flaps.length>3?1:0}
  else if(cfg.start==='appr'){const d=cfg.dist||7000,x=E.tx-E.dx*d,z=E.tz-E.dz*d;placePlane(P,x,z,E.hdg,a.elev+d*Math.tan(3*DEG)+15,A.Vref/KT*1.1,false);P.gearDown=1;P.gearA=1;P.flapI=A.flaps.length-2;P.flapA=A.flaps[P.flapI]/A.flaps[A.flaps.length-1];P.thr=P.thrN=A.eng==='none'?0:0.42;GAME.nav.end=E}
  else if(cfg.start==='pos'){placePlane(P,cfg.x,cfg.z,cfg.hdg,cfg.alt,cfg.spd||A.Vc*0.9,false);if(cfg.gear){P.gearDown=1;P.gearA=1}}
  else{const alt=a.elev+(A.glider?750:A.Vc>150?3000:1200);placePlane(P,a.x-E.dx*9000,a.z-E.dz*9000,E.hdg,alt,A.glider?28:A.Vc*0.85,false)}
  if(cfg.engOut)P.engOut=true;if(A.glider)P.thr=P.thrN=0;
  P.elev=P.ail=P.rud=0;P.trim=0;AP.on=false;AP.hdg=attitude(P).hdg;AP.alt=P.pos.y;AP.spd=Math.max(P.ias,A.Vref/KT);
  GAME.mode='load';$('menu').classList.add('hide');$('crash').classList.add('hide');$('result').classList.add('hide');$('loading').classList.remove('hide');$('loadTxt').textContent='Loading scenery';
  NP.cx=1e9;nearPatchStart(P.pos.x,P.pos.z);await new Promise(r=>{const w=()=>NP.busy?setTimeout(w,40):r();w()});
  $('loading').classList.add('hide');GAME.mode='fly';GAME.paused=false;GAME.cam=SAVE.set.cam0||'chase';GAME.orbit.yaw=0;GAME.orbit.pitch=0.12;camReset=true;CALL.last=1e9;
  if(GAME.mission&&GAME.mission.start)GAME.mission.start(P);if(!GAME.mission)toast(A.name+' at '+a.name+'. '+(cfg.start==='rwy'?'Full throttle (hold E), then pull back gently at '+A.Vr+' kt.':'You have control.'),6);
  audioInit();hudShow(true)}

/* ---------- controls ---------- */
function thrManual(){if(AP.on&&!AP.man){AP.man=true;toast('Autothrottle off: the throttle is yours. Press SPD + or - to give it back.',3)}}
const KEYS={};const IN={pitch:0,roll:0,yaw:0,thrUp:0,thrDn:0,brake:0,mouse:null,touch:{x:0,y:0,on:false}};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(KEYS[k])return;KEYS[k]=1;if(GAME.mode!=='fly')return;onKey(k,e)});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;KEYS[k]=0});
addEventListener('blur',()=>{for(const k in KEYS)KEYS[k]=0});
function onKey(k,e){const P=GAME.P,A=P.A;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','PageUp','PageDown','Home','End'].includes(k))e.preventDefault();
  if(k==='Escape'){togglePause();return}if(k==='m'){toggleMap();return}
  if(P.dead)return;
  if(k==='g'){if(!A.retract){toast('This plane has fixed wheels');return}if(P.onGround&&P.gearDown){toast('Not on the ground!');return}P.gearDown^=1;toast(P.gearDown?'Gear down':'Gear up',1.5);ev('gear')}
  if(k==='i'){P.thr=0;thrManual();toast('Throttle idle',1.2)}
  if(k===']'||k==='x'){P.flapI=Math.min(A.flaps.length-1,P.flapI+1);toast('Flaps '+A.flaps[P.flapI]+(A.glider?'':' deg'),1.5);ev('flaps')}
  if(k==='['){P.flapI=Math.max(0,P.flapI-1);toast('Flaps '+A.flaps[P.flapI]+(A.glider?'':' deg'),1.5);ev('flaps')}
  if(k==='p'){P.park^=1;toast(P.park?'Parking brake on':'Parking brake off',1.5)}
  if(k==='/'||k==='o'){if(!A.spoil){toast('No spoilers on this plane');return}P.spoil=P.spoil?0:1;toast(P.spoil?'Spoilers out':'Spoilers in',1.5)}
  if(k==='z'){apToggle()}if(k==='v'){nextCam()}if(k==='c'){setCam(GAME.cam==='cockpit'?'chase':'cockpit')}
  if(k==='t'){const i=(SPEEDS.indexOf(GAME.speed)+1)%SPEEDS.length;GAME.speed=SPEEDS[i];toast('Sim speed x'+GAME.speed,1.5);ev('speed')}
  if(k==='h'){AP.hdg=Math.round(attitude(P).hdg);AP.alt=P.pos.y;toast('Autopilot targets set to your heading and height',2)}
  if(k==='n'){nextNav()}if(k==='k'&&!A.glider){P.engOut=!P.engOut;toast(P.engOut?'Engine off':'Engine on',1.5)}
  if(k==='1')setCam('chase');if(k==='2')setCam('cockpit');if(k==='3')setCam('tower');if(k==='4')setCam('flyby');if(k==='5')setCam('orbit');if(k==='6')setCam('wing')}
function readGamepad(){const gp=navigator.getGamepads?[...navigator.getGamepads()].find(g=>g&&g.connected):null;if(!gp)return null;const dz=v=>Math.abs(v)<0.08?0:v;
  return{roll:dz(gp.axes[0]||0),pitch:dz(gp.axes[1]||0),yaw:dz(gp.axes[2]||0),thr:gp.buttons[7]?gp.buttons[7].value:0,rev:gp.buttons[6]?gp.buttons[6].value:0,brake:gp.buttons[0]&&gp.buttons[0].pressed}}
function ramp(v,t,dt,up,down){const r=Math.abs(t)>Math.abs(v)||Math.sign(t)!==Math.sign(v)?up:down;return v+clamp(t-v,-r*dt,r*dt)}
function controls(P,dt){const A=P.A,pad=readGamepad(),tc=IN.touch;
  let tp=(KEYS.ArrowDown||KEYS.w?1:0)-(KEYS.ArrowUp||KEYS.s?1:0),tr=(KEYS.ArrowRight||KEYS.d?1:0)-(KEYS.ArrowLeft||KEYS.a?1:0),ty=(KEYS['.']?1:0)-(KEYS[',']?1:0);
  if(SAVE.set.invert)tp=-tp;
  IN.pitch=ramp(IN.pitch,tp,dt,2.2,4);IN.roll=ramp(IN.roll,tr,dt,3,5);IN.yaw=ramp(IN.yaw,ty,dt,2.5,4);
  let pitch=IN.pitch,roll=IN.roll,yaw=IN.yaw;
  if(pad){pitch+=-pad.pitch*(SAVE.set.invert?-1:1);roll+=pad.roll;yaw+=pad.yaw}
  if(tc.on){pitch+=tc.y;roll+=tc.x}
  if(SAVE.set.yoke&&IN.mouse){pitch+=IN.mouse.y;roll+=IN.mouse.x}
  // throttle
  const thr0=P.thr;if(IN.thrUp)P.thr=Math.min(1,P.thr+dt*0.6);if(IN.thrDn)P.thr=Math.max(0,P.thr-dt*0.6);
  if(KEYS.Shift||KEYS.e||KEYS.r||KEYS['+']||KEYS['=']||KEYS.PageUp)P.thr=Math.min(1,P.thr+dt*0.6);if(KEYS.Control||KEYS.q||KEYS['-']||KEYS.PageDown)P.thr=Math.max(0,P.thr-dt*0.6);
  if(pad&&(pad.thr>0.02||pad.rev>0.02))P.thr=clamp(P.thr+(pad.thr-pad.rev)*dt,0,1);
  if(P.thr!==thr0)thrManual();
  if(KEYS[','])P.trim=clamp(P.trim-dt*0.15,-0.5,0.5);if(KEYS['.'])P.trim=clamp(P.trim+dt*0.15,-0.5,0.5);if(KEYS.Home)P.trim=clamp(P.trim+dt*0.15,-0.5,0.5);if(KEYS.End)P.trim=clamp(P.trim-dt*0.15,-0.5,0.5);
  P.brake=KEYS.b||KEYS[' ']||(pad&&pad.brake)||IN.brake||P.park?1:0;if(P.brake&&!P.park&&P.onGround&&P.ias>5)ev('brake');if(P.park&&P.thr>0.5&&P.onGround){P.park=0;toast('Parking brake off',1.5)}
  const manual=Math.abs(pitch)+Math.abs(roll)>0.25;if(AP.on&&manual&&!P.onGround){AP.on=false;toast('Autopilot off: you have control',2);say('Autopilot disconnect')}
  if(AP.on)apFly(P,dt,pitch,roll);else{
    const at=attitude(P);
    // easy mode: wings level themselves, rudder is coordinated, and the stall is hard to reach
    if(SAVE.set.easy&&!P.onGround){const BH=IN.bh||(IN.bh={t:null});if(Math.abs(roll)<0.05){if(BH.t==null)BH.t=Math.abs(at.bank)<5?0:clamp(at.bank,-45,45);roll=clamp((BH.t-at.bank)*0.03+P.w.z*0.4,-0.5,0.5)}else BH.t=null;yaw+=clamp(P.beta*RAD*0.12,-0.6,0.6);
      const asMax=(A.CLmax+A.flapCL*P.flapA-A.CL0-A.flapCL*P.flapA*0.75)/A.CLa;if(pitch>0&&P.alpha>asMax-0.06)pitch*=clamp((asMax-P.alpha)/0.06,0,1);
      if(Math.abs(at.bank)>60&&roll*at.bank>0)roll*=0.2}
    if((P.onGround||P.ias<=15)&&IN.nh)IN.nh.t=null;if(P.onGround&&IN.bh)IN.bh.t=null;
    // assists, on by default like most modern sims: auto-rudder keeps turns coordinated, turn assist holds the nose up in a bank
    if(!P.onGround&&P.ias>15){if(!SAVE.set.easy&&SAVE.set.autoRud!==false&&Math.abs(yaw)<0.1)yaw+=clamp(P.beta*RAD*0.1+P.ail*0.12,-0.5,0.5);
      // nose hold: let go of pitch and the nose stays where you left it (roll and yaw stay free)
      const NH=IN.nh||(IN.nh={t:null,i:0});
      if(SAVE.set.turnAs!==false&&Math.abs(pitch)<0.04&&Math.abs(at.bank)<75&&P.stall<0.2&&!SAVE.set.yoke){if(NH.t==null){NH.t=clamp(at.pitch,-20,25);NH.i=P.elev}
        const e=NH.t-at.pitch;NH.i=clamp(NH.i+e*dt*0.06,-0.8,0.8);pitch=clamp(NH.i+e*0.1-P.w.x*1.6,-0.8,0.8)}else NH.t=null}
    P.elev=clamp(pitch,-1,1);P.ail=clamp(roll,-1,1);P.rud=clamp(yaw,-1,1)}
  P.steer=clamp(P.rud+(P.onGround&&!AP.on?IN.roll*0.4:0),-1,1);
  P.gearA=clamp(P.gearA+(P.gearDown?1:-1)*dt/(A.retract?5:0.1),0,1);const fT=A.flaps[P.flapI]/A.flaps[A.flaps.length-1];P.flapA+=clamp(fT-P.flapA,-dt*0.25,dt*0.25);P.spoilA+=clamp((P.spoil||(P.onGround&&P.spoil!==0&&A.spoil&&P.thr<0.05&&P.touch&&P.ias>20?1:0))-P.spoilA,-dt*2,dt*2)}

/* ---------- autopilot: heading, height, speed and approach ---------- */
const AP={on:false,hdg:0,alt:0,spd:0,apr:false,int:0,loc:false,gs:false};
function apToggle(){const P=GAME.P;if(P.onGround){toast('Take off first, then switch on the autopilot');return}AP.on=!AP.on;AP.man=false;if(AP.on){const a=attitude(P);AP.hdg=Math.round(a.hdg);AP.alt=Math.round(P.pos.y/30)*30;AP.spd=P.ias;AP.int=P.elev;AP.ti=P.thr;AP.apr=false;AP.loc=AP.gs=AP.flare=false;toast('Autopilot on: holding heading, height and speed. Use the panel to change them.',3);ev('ap')}else toast('Autopilot off',1.5);apPanel()}
function ilsInfo(P){const a=GAME.nav&&GAME.nav.a;if(!a||!a.ils)return null;let E=GAME.nav.end;if(!E)E=windEnd(a,WX.windDir);
  const dx=P.pos.x-E.tx,dz=P.pos.z-E.tz,along=-(dx*E.dx+dz*E.dz),cross=dx*E.rx+dz*E.rz;if(along<-a.len-300||along>30000)return null;const gsAlt=a.elev+15+Math.max(0,along)*Math.tan(3*DEG);
  return{E,a,along,cross,locDev:Math.atan2(cross,along+a.len)*RAD,gsDev:Math.atan2(P.pos.y-gsAlt,Math.max(along,50))*RAD,gsAlt}}
function apFly(P,dt,pi,ro){const A=P.A,at=attitude(P),ias=P.ias,gsp=Math.hypot(P.vel.x,P.vel.z);let hT=AP.hdg,vsT=clamp((AP.alt-P.pos.y)*0.12,-12,12);
  if(AP.apr){const I=ilsInfo(P);if(I){AP.E=I.E;if(Math.abs(I.locDev)<6)AP.loc=true;if(AP.loc){hT=I.E.hdg-clamp(I.cross*0.05,-30,30);AP.hdg=Math.round(I.E.hdg)}
      if(AP.loc&&I.gsDev<0.4&&I.along<20000)AP.gs=true;if(AP.gs){vsT=-gsp*Math.tan(3*DEG)-clamp((P.pos.y-I.gsAlt)*0.12,-3,3);AP.spd=A.Vref/KT;
        // flare and touch down
        if(P.agl<9)AP.flare=true;if(AP.flare){vsT=-Math.max(0.45,P.agl*0.28);AP.spd=0;hT=I.E.hdg-clamp(I.cross*0.03,-5,5)}}}}
  // on the approach, steer by the track over the ground so a crosswind cannot push the plane sideways
  const trk=gsp>15?wrap360(Math.atan2(P.vel.x,-P.vel.z)*RAD):at.hdg,cur=AP.apr&&AP.loc?trk:at.hdg;
  const bT=clamp(wrap180(hT-cur)*1.4,-25,25)*(AP.flare?0.3:1);P.ail=clamp((bT-at.bank)*0.045+P.w.z*0.9,-0.7,0.7);P.rud=clamp(P.beta*RAD*0.12,-0.6,0.6);
  if(AP.flare&&AP.E)P.rud=clamp(wrap180(AP.E.hdg-at.hdg)*0.08,-1,1);
  // outer loop: the climb or descent wanted gives a pitch to hold; inner loop: elevator holds that pitch
  const V0=Math.max(20,P.vel.length()),gT=Math.asin(clamp(vsT/V0,-0.3,0.3))*RAD,thT=clamp(gT+P.alpha*RAD,-10,15),eT=thT-at.pitch;
  AP.int=clamp(AP.int+eT*dt*0.025,-0.9,0.9);P.elev=clamp(AP.int+eT*0.05-P.w.x*1.6,-1,1);
  if(AP.man){}else if(AP.spd>0){const se=AP.spd-ias;AP.ti=clamp((AP.ti??P.thr)+se*dt*0.008,0,1);P.thr=clamp(AP.ti+se*0.04,0,1)}else{P.thr=Math.max(0,P.thr-dt*0.5);AP.ti=P.thr}}

/* ---------- cameras ---------- */
const CAMS=['chase','cockpit','tower','flyby','orbit','wing'],CAMN={chase:'Chase',cockpit:'Cockpit',tower:'Tower',flyby:'Fly-by',orbit:'Orbit',wing:'Wing'};let camReset=true;const CAM={q:new THREE.Quaternion(),p:V(0,0,0),fly:null};
function setCam(c){GAME.cam=c;camReset=true;toast(CAMN[c]+' view',1.2);ev('cam_'+c);$('panel').classList.toggle('hide',c!=='cockpit');const b=$('bCam');if(b)b.textContent=CAMN[c]}
function nextCam(){setCam(CAMS[(CAMS.indexOf(GAME.cam)+1)%CAMS.length])}
function camTick(dt){const P=GAME.P,cam=GFX.cam,M=GAME.mesh,size=Math.max(P.A.b,P.box.max.z-P.box.min.z),O=GAME.orbit;let c=GAME.cam;if(P.dead&&c==='cockpit')c='orbit';
  M.visible=c!=='cockpit';let fov=60;
  if(c==='chase'){if(camReset)CAM.q.copy(P.q);CAM.q.slerp(P.q,clamp(dt*(P.onGround?6:3.5),0,1));const d=size*1.25*O.dist+4,off=V(0,size*0.22+1,d).applyAxisAngle(V(1,0,0),-O.pitch).applyAxisAngle(V(0,1,0),O.yaw);
    const q=CAM.q.clone();// keep the chase camera mostly upright
    const e=new THREE.Euler().setFromQuaternion(q,'YXZ');e.z*=0.35;q.setFromEuler(e);cam.position.copy(P.pos).add(off.applyQuaternion(q));cam.quaternion.copy(q);cam.up.set(0,1,0).applyQuaternion(q);cam.lookAt(V(0,size*0.08,0).applyQuaternion(P.q).add(P.pos));fov=58}
  else if(c==='cockpit'){const s=V(...P.A.seat).applyQuaternion(P.q);cam.position.copy(P.pos).add(s);cam.quaternion.copy(P.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(GAME.look.pitch-0.09,GAME.look.yaw,0,'YXZ')));fov=68}
  else if(c==='orbit'||P.dead){if(camReset)O.yaw=O.yaw||0.6;if(!O.drag&&P.dead)O.yaw+=dt*0.15;const d=size*1.8*O.dist+6;cam.position.set(P.pos.x+Math.sin(O.yaw)*Math.cos(O.pitch)*d,P.pos.y+Math.sin(O.pitch)*d+2,P.pos.z+Math.cos(O.yaw)*Math.cos(O.pitch)*d);cam.up.set(0,1,0);cam.lookAt(P.pos)}
  else if(c==='wing'){const s=V(P.A.b*0.55,P.A.b*0.06+0.4,P.A.b*0.12).applyQuaternion(P.q);cam.position.copy(P.pos).add(s);cam.quaternion.copy(P.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08,0.55,0,'YXZ')));fov=62}
  else if(c==='tower'){let best=null,bd=1e9;for(const a of APTS){const d=Math.hypot(a.x-P.pos.x,a.z-P.pos.z);if(d<bd){bd=d;best=a}}
    if(bd>9000){c='flyby'}else{const tp=best.towerL.clone().applyAxisAngle(V(0,1,0),-best.hdg*DEG).add(V(best.x,best.elev,best.z));cam.position.copy(tp);cam.up.set(0,1,0);cam.lookAt(P.pos);const dist=tp.distanceTo(P.pos);fov=clamp(2*Math.atan(size*2.4/dist)*RAD,4,60)}}
  if(c==='flyby'){const sp=P.vel.length();if(camReset||!CAM.fly||CAM.fly.distanceTo(P.pos)>Math.max(400,sp*7)||(GAME.cam==='flyby'&&V(0,0,0).subVectors(CAM.fly,P.pos).dot(P.vel)<-sp*sp*2.5)){const ahead=P.vel.lengthSq()>4?P.vel.clone().normalize():V(0,0,-1).applyQuaternion(P.q);
      CAM.fly=P.pos.clone().addScaledVector(ahead,Math.max(120,sp*4)).add(V(ahead.z,0,-ahead.x).multiplyScalar(size*1.5+12)).add(V(0,size*0.3+3,0))}
    const gp=surfaceH(CAM.fly.x,CAM.fly.z)+2;if(CAM.fly.y<gp)CAM.fly.y=gp;cam.position.copy(CAM.fly);cam.up.set(0,1,0);cam.lookAt(P.pos);const dist=CAM.fly.distanceTo(P.pos);fov=clamp(2*Math.atan(size*1.6/dist)*RAD,10,60)}
  // never under the ground
  const gh=surfaceH(cam.position.x,cam.position.z)+1.2;if(cam.position.y<gh&&c!=='cockpit')cam.position.y=gh;
  // stall buffet and runway rumble
  const sh=(P.stall*0.5+(P.onGround?clamp(P.ias/60,0,1)*0.15:0))*(c==='cockpit'||c==='chase'?1:0);if(sh>0.01){cam.rotation.x+=(Math.random()-0.5)*0.004*sh;cam.rotation.y+=(Math.random()-0.5)*0.004*sh}
  if(Math.abs(cam.fov-fov)>0.1){cam.fov=lerp(cam.fov,fov,camReset?1:clamp(dt*3,0,1));cam.updateProjectionMatrix()}camReset=false}
// mouse: drag to look around, wheel to zoom
(()=>{let lx=0,ly=0;const cv=()=>$('view');addEventListener('pointerdown',e=>{if(e.target!==cv())return;GAME.orbit.drag=true;lx=e.clientX;ly=e.clientY});addEventListener('pointerup',()=>{GAME.orbit.drag=false});
  addEventListener('pointermove',e=>{if(SAVE.set.yoke&&GAME.mode==='fly'){IN.mouse={x:clamp((e.clientX/innerWidth-0.5)*2.4,-1,1),y:clamp((e.clientY/innerHeight-0.5)*2.4,-1,1)}}
    if(!GAME.orbit.drag)return;const dx=(e.clientX-lx)/innerWidth,dy=(e.clientY-ly)/innerHeight;lx=e.clientX;ly=e.clientY;if(GAME.cam==='cockpit'){GAME.look.yaw-=dx*3;GAME.look.pitch=clamp(GAME.look.pitch-dy*2,-1.2,1.2)}else{GAME.orbit.yaw-=dx*5;GAME.orbit.pitch=clamp(GAME.orbit.pitch+dy*3,-0.4,1.4)}});
  addEventListener('wheel',e=>{if(e.target!==cv())return;GAME.orbit.dist=clamp(GAME.orbit.dist*(e.deltaY>0?1.1:0.9),0.35,6)},{passive:true});
  addEventListener('dblclick',e=>{if(e.target===cv()){GAME.orbit.yaw=0;GAME.orbit.pitch=0.12;GAME.orbit.dist=1;GAME.look.yaw=GAME.look.pitch=0}})})();

/* ---------- touch: stick on the left, throttle on the right ---------- */
function touchInit(){const st=$('tStick'),kn=$('tKnob'),th=$('tThr'),tk=$('tThrK');let sid=null,tid=null;const R=()=>st.getBoundingClientRect();
  st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e)});st.addEventListener('pointerup',()=>{sid=null;IN.touch.on=false;kn.style.transform=''});
  function mv(e){const r=R(),x=clamp((e.clientX-r.left)/r.width*2-1,-1,1),y=clamp((e.clientY-r.top)/r.height*2-1,-1,1);IN.touch={x,y:SAVE.set.invert?-y:y,on:true};kn.style.transform=`translate(${x*r.width*0.35}px,${y*r.height*0.35}px)`}
  const tm=e=>{const r=th.getBoundingClientRect(),v=clamp(1-(e.clientY-r.top)/r.height,0,1);if(GAME.P){GAME.P.thr=v;thrManual()}};th.addEventListener('pointerdown',e=>{tid=e.pointerId;th.setPointerCapture(tid);tm(e)});th.addEventListener('pointermove',e=>{if(e.pointerId===tid)tm(e)});th.addEventListener('pointerup',()=>tid=null);
  const bb=$('tBrake');bb.addEventListener('pointerdown',()=>IN.brake=1);bb.addEventListener('pointerup',()=>IN.brake=0);bb.addEventListener('pointerleave',()=>IN.brake=0)}

/* ---------- the instruments ---------- */
const HUD={};function hudShow(on){$('hud').classList.toggle('hide',!on);$('ctl').classList.toggle('hide',!on)}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function drawPFD(g,X,Y,W,H){const P=GAME.P,at=attitude(P),A=P.A,cx=X+W/2,cy=Y+H*0.46,R=Math.min(W*0.3,H*0.38),ppd=R/22;
  g.save();rr(g,X,Y,W,H,10);g.fillStyle='rgba(8,12,18,0.78)';g.fill();g.clip();
  // attitude ball
  g.save();g.beginPath();g.rect(cx-R*1.15,cy-R,R*2.3,R*2);g.clip();g.translate(cx,cy);g.rotate(-at.bank*DEG);g.translate(0,at.pitch*ppd);
  g.fillStyle='#2f78c4';g.fillRect(-R*3,-R*6,R*6,R*6);g.fillStyle='#7a5028';g.fillRect(-R*3,0,R*6,R*6);g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(-R*3,0);g.lineTo(R*3,0);g.stroke();
  g.lineWidth=1.3;g.fillStyle='#fff';g.font='10px "IBM Plex Mono",monospace';g.textAlign='center';for(let p=-40;p<=40;p+=5){if(!p)continue;const y=-p*ppd,w=p%10?R*0.18:R*0.38;g.beginPath();g.moveTo(-w,y);g.lineTo(w,y);g.stroke();if(!(p%10)){g.fillText(Math.abs(p),-w-12,y+3);g.fillText(Math.abs(p),w+12,y+3)}}
  g.restore();
  // bank arc and pointer
  g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,R*0.95,-Math.PI*5/6,-Math.PI/6);g.stroke();for(const b of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){const a=(-90+b)*DEG,l=b%30?6:11;g.beginPath();g.moveTo(cx+Math.cos(a)*R*0.95,cy+Math.sin(a)*R*0.95);g.lineTo(cx+Math.cos(a)*(R*0.95-l),cy+Math.sin(a)*(R*0.95-l));g.stroke()}
  g.save();g.translate(cx,cy);g.rotate(-at.bank*DEG);g.fillStyle='#ffd24a';g.beginPath();g.moveTo(0,-R*0.93);g.lineTo(-6,-R*0.93+10);g.lineTo(6,-R*0.93+10);g.fill();g.restore();
  // the little plane symbol
  g.strokeStyle='#ffd24a';g.lineWidth=4;g.beginPath();g.moveTo(cx-R*0.55,cy);g.lineTo(cx-R*0.18,cy);g.lineTo(cx-R*0.1,cy+8);g.moveTo(cx+R*0.55,cy);g.lineTo(cx+R*0.18,cy);g.lineTo(cx+R*0.1,cy+8);g.stroke();g.fillStyle='#ffd24a';g.fillRect(cx-3,cy-3,6,6);
  // flight path marker: where the plane is really going
  if(P.vel.length()>15){const vb=P.vel.clone().applyQuaternion(P.q.clone().invert()),fa=Math.atan2(vb.y,-vb.z)*RAD,fb=Math.atan2(vb.x,-vb.z)*RAD;const mx=cx+fb*ppd,my=cy-fa*ppd;if(Math.abs(fa)<20&&Math.abs(fb)<20){g.strokeStyle='#5cff9d';g.lineWidth=2;g.beginPath();g.arc(mx,my,6,0,7);g.moveTo(mx-14,my);g.lineTo(mx-6,my);g.moveTo(mx+6,my);g.lineTo(mx+14,my);g.moveTo(mx,my-6);g.lineTo(mx,my-12);g.stroke()}}
  // ILS bars
  const I=ilsInfo(P);if(I&&I.along<25000){g.fillStyle='#ff5cf0';const lx=cx+clamp(-I.locDev/2.5,-1,1)*R*0.8,gy=cy+clamp(I.gsDev/0.7,-1,1)*R*0.8;g.beginPath();g.moveTo(lx,cy+R-4);g.lineTo(lx-6,cy+R+4);g.lineTo(lx+6,cy+R+4);g.fill();g.beginPath();g.moveTo(cx+R*1.12,gy);g.lineTo(cx+R*1.12+8,gy-6);g.lineTo(cx+R*1.12+8,gy+6);g.fill()}
  // speed tape
  const ias=P.ias*KT,tw=54,tx=X+8,ty=cy-R;g.fillStyle='rgba(0,0,0,0.45)';g.fillRect(tx,ty,tw,R*2);g.save();g.beginPath();g.rect(tx,ty,tw,R*2);g.clip();g.fillStyle='#fff';g.font='11px "IBM Plex Mono",monospace';g.textAlign='right';
  const kpp=R*2/80;for(let s=Math.floor((ias-45)/10)*10;s<ias+45;s+=10){if(s<0)continue;const y=cy-(s-ias)*kpp;g.fillRect(tx+tw-8,y,8,1);g.fillText(s,tx+tw-11,y+4)}
  const vs0=(A.CLmax+A.flapCL*P.flapA);const vstall=Math.sqrt(2*A.m*G0/(1.225*A.S*vs0))*KT;g.fillStyle='#e33';g.fillRect(tx+tw-4,cy-(vstall-ias)*kpp,4,R*3);g.fillStyle='#e33';g.fillRect(tx+tw-4,cy-(A.Vne-ias)*kpp-R*3,4,R*3);g.restore();
  g.fillStyle='#000';g.strokeStyle='#fff';g.lineWidth=1.5;g.fillRect(tx-2,cy-12,tw+4,24);g.strokeRect(tx-2,cy-12,tw+4,24);g.fillStyle=P.stall>0?'#ff4b4b':'#fff';g.font='bold 15px "IBM Plex Mono",monospace';g.textAlign='right';g.fillText(Math.round(ias),tx+tw-4,cy+5);
  g.fillStyle='#9fb4c8';g.font='10px "IBM Plex Mono",monospace';g.textAlign='center';g.fillText('KT',tx+tw/2,ty-4);if(AP.on&&AP.spd>0){g.fillStyle='#ff5cf0';g.fillText(Math.round(AP.spd*KT),tx+tw/2,ty+R*2+12)}
  // altitude tape
  const alt=P.pos.y*FT,ax=X+W-8-62;g.fillStyle='rgba(0,0,0,0.45)';g.fillRect(ax,ty,62,R*2);g.save();g.beginPath();g.rect(ax,ty,62,R*2);g.clip();const fpp=R*2/800;g.fillStyle='#fff';g.font='11px "IBM Plex Mono",monospace';g.textAlign='left';
  for(let s=Math.floor((alt-450)/100)*100;s<alt+450;s+=100){const y=cy-(s-alt)*fpp;g.fillRect(ax,y,s%500?5:9,1);if(!(s%200))g.fillText(s,ax+12,y+4)}
  const gy0=cy-((P.pos.y-P.agl)*FT-alt)*fpp;g.fillStyle='rgba(160,100,40,0.7)';g.fillRect(ax,gy0,62,R*3);g.restore();
  g.fillStyle='#000';g.strokeStyle='#fff';g.fillRect(ax-2,cy-12,66,24);g.strokeRect(ax-2,cy-12,66,24);g.fillStyle='#fff';g.font='bold 14px "IBM Plex Mono",monospace';g.textAlign='right';g.fillText(Math.round(SAVE.set.metric?P.pos.y:alt),ax+60,cy+5);
  g.fillStyle='#9fb4c8';g.font='10px "IBM Plex Mono",monospace';g.textAlign='center';g.fillText(SAVE.set.metric?'M':'FT',ax+31,ty-4);if(AP.on){g.fillStyle='#ff5cf0';g.fillText(Math.round(SAVE.set.metric?AP.alt:AP.alt*FT),ax+31,ty+R*2+12)}
  // vertical speed
  const vsf=P.vel.y*196.85,vx=X+W-4;g.strokeStyle='#fff';g.lineWidth=2;const vy=cy-clamp(vsf/2000,-1,1)*R*0.9;g.beginPath();g.moveTo(vx,cy);g.lineTo(vx-6,vy);g.stroke();g.fillStyle=vsf<-1000&&P.agl<300?'#ff4b4b':'#fff';g.font='10px "IBM Plex Mono",monospace';g.textAlign='right';g.fillText((vsf>0?'+':'')+Math.round(vsf/10)*10,vx-2,vsf>0?cy+R+12:cy-R-4);
  // heading tape
  const hy=Y+H-26;g.fillStyle='rgba(0,0,0,0.45)';g.fillRect(cx-R,hy,R*2,22);g.save();g.beginPath();g.rect(cx-R,hy,R*2,22);g.clip();g.fillStyle='#fff';g.textAlign='center';g.font='11px "IBM Plex Mono",monospace';const dpp=R*2/70;
  for(let h=Math.floor((at.hdg-40)/5)*5;h<at.hdg+40;h+=5){const x=cx+(h-at.hdg)*dpp,hh=wrap360(h);g.fillRect(x,hy,1,h%10?4:7);if(!(h%10)){const t={0:'N',90:'E',180:'S',270:'W'}[hh];g.fillText(t||String(hh/10|0).padStart(2,'0'),x,hy+18)}}
  if(AP.on){g.fillStyle='#ff5cf0';const x=cx+wrap180(AP.hdg-at.hdg)*dpp;g.fillRect(x-4,hy,8,4)}const nv=navInfo(P);if(nv){g.fillStyle='#5cff9d';const x=cx+clamp(wrap180(nv.brg-at.hdg),-34,34)*dpp;g.beginPath();g.moveTo(x,hy+22);g.lineTo(x-5,hy+14);g.lineTo(x+5,hy+14);g.fill()}g.restore();
  g.fillStyle='#ffd24a';g.beginPath();g.moveTo(cx,hy+2);g.lineTo(cx-5,hy-5);g.lineTo(cx+5,hy-5);g.fill();
  // status
  g.font='10px "IBM Plex Mono",monospace';g.textAlign='left';g.fillStyle='#9fb4c8';const gs=Math.hypot(P.vel.x,P.vel.z)*KT;g.fillText('GS '+Math.round(gs),X+8,Y+14);g.textAlign='right';g.fillText(P.g.toFixed(1)+' G',X+W-8,Y+14);
  g.restore()}
function navInfo(P){const N=GAME.nav;if(!N||!N.a)return null;const a=N.a,dx=a.x-P.pos.x,dz=a.z-P.pos.z;return{a,brg:wrap360(Math.atan2(dx,-dz)*RAD),dist:Math.hypot(dx,dz)}}
function nextNav(){const P=GAME.P;const list=[...APTS].sort((a,b)=>Math.hypot(a.x-P.pos.x,a.z-P.pos.z)-Math.hypot(b.x-P.pos.x,b.z-P.pos.z));const i=GAME.nav&&GAME.nav.a?list.indexOf(GAME.nav.a):-1;GAME.nav={a:list[(i+1)%list.length],end:null};toast('Navigating to '+GAME.nav.a.name+' ('+GAME.nav.a.code+')',2);ev('nav')}
function drawStatus(){const P=GAME.P,A=P.A,e=$('stat');const flap=A.flaps[P.flapI],nv=navInfo(P);
  const items=[['THR',A.eng==='none'?'--':Math.round(P.thr*100)+'%'],['FLAPS',flap+(A.glider?'':'°')],['GEAR',!A.retract?'FIXED':P.gearA>0.99?'DOWN':P.gearA<0.01?'UP':'MOVING'],['TRIM',(P.trim>0?'+':'')+Math.round(P.trim*100)],['ALT AGL',fmtAlt(Math.max(0,P.agl))]];
  if(P.park||P.brake)items.push(['BRAKE',P.park?'PARK':'ON']);if(P.spoilA>0.1)items.push(['SPOILER','OUT']);if(AP.on)items.push(['AP',(AP.apr?(AP.gs?'GS ':AP.loc?'LOC ':'APR '):'')+'ON']);if(GAME.speed>1)items.push(['SIM','x'+GAME.speed]);
  if(nv)items.push([nv.a.code,(SAVE.set.metric?(nv.dist/1000).toFixed(1)+' km':(nv.dist/1852).toFixed(1)+' nm')+' '+String(Math.round(nv.brg)).padStart(3,'0')+'°']);
  e.innerHTML=items.map(([k,v])=>`<span><b>${k}</b> ${v}</span>`).join('');
  $('stallW').classList.toggle('hide',!(P.stall>0.05||(!P.onGround&&P.alpha>(A.CLmax+A.flapCL*P.flapA-A.CL0-A.flapCL*P.flapA*0.75)/A.CLa-0.035&&P.ias>8)));
  const warn=!P.onGround&&P.vel.y<-8&&P.agl<300?'PULL UP':(!P.onGround&&A.retract&&P.gearA<0.5&&P.agl<150&&P.vel.y<-1&&P.thr<0.4?'GEAR!':'');$('warnW').textContent=warn;$('warnW').classList.toggle('hide',!warn)}

/* ---------- minimap and full map ---------- */
let WORLDIMG=null;function worldImage(){if(WORLDIMG)return WORLDIMG;const n=420,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n),col=new THREE.Color();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-HW+(i+0.5)/n*2*HW,z=-HW+(j+0.5)/n*2*HW,h=gridAt(HG,x,z),k=(j*n+i)*4;if(h<0){const d=clamp(-h/120,0,1);im.data[k]=20+20*(1-d);im.data[k+1]=60+40*(1-d);im.data[k+2]=90+40*(1-d)}else{colorAt(x,z,h,clamp((gridAt(HG,x+200,z)-gridAt(HG,x-200,z))/400,0,1),gridAt(FG,x,z),col);const sh=clamp(1+(gridAt(HG,x-150,z-150)-h)/90,0.6,1.3);im.data[k]=col.r*255*sh;im.data[k+1]=col.g*255*sh;im.data[k+2]=col.b*255*sh}im.data[k+3]=255}
  g.putImageData(im,0,0);for(const a of APTS){const sx=(a.x+HW)/(2*HW)*n,sz=(a.z+HW)/(2*HW)*n,L=a.len/(2*HW)*n;g.strokeStyle='#eee';g.lineWidth=2;g.beginPath();g.moveTo(sx-a.d[0]*L/2,sz-a.d[1]*L/2);g.lineTo(sx+a.d[0]*L/2,sz+a.d[1]*L/2);g.stroke()}return WORLDIMG=c}
function drawMini(){const c=$('mini'),g=c.getContext('2d'),P=GAME.P,W=c.width,S=W/2,rng=SAVE.set.miniR||12000,img=worldImage(),n=img.width,k=n/(2*HW),at=attitude(P);
  g.save();g.clearRect(0,0,W,W);g.beginPath();g.arc(S,S,S-1,0,7);g.clip();g.fillStyle='#123';g.fillRect(0,0,W,W);g.translate(S,S);g.rotate(-at.hdg*DEG);const sc=S/rng;g.scale(sc/k,sc/k);g.translate(-(P.pos.x+HW)*k,-(P.pos.z+HW)*k);g.imageSmoothingEnabled=true;g.drawImage(img,0,0);g.restore();
  g.save();g.translate(S,S);g.rotate(-at.hdg*DEG);g.font='bold 10px "IBM Plex Mono",monospace';g.textAlign='center';for(const a of APTS){const x=(a.x-P.pos.x)*S/rng,y=(a.z-P.pos.z)*S/rng;if(Math.hypot(x,y)>S-8)continue;g.save();g.translate(x,y);g.rotate(at.hdg*DEG);g.fillStyle=GAME.nav&&GAME.nav.a===a?'#5cff9d':'#fff';g.fillText(a.code,0,-6);g.restore()}
  const nv=navInfo(P);if(nv){g.strokeStyle='rgba(92,255,157,0.8)';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,0);const L=Math.min(nv.dist*S/rng,S);g.lineTo((nv.a.x-P.pos.x)/nv.dist*L,(nv.a.z-P.pos.z)/nv.dist*L);g.stroke();g.setLineDash([])}g.restore();
  g.fillStyle='#ffd24a';g.beginPath();g.moveTo(S,S-9);g.lineTo(S-6,S+7);g.lineTo(S,S+3);g.lineTo(S+6,S+7);g.fill();g.strokeStyle='rgba(255,255,255,0.4)';g.lineWidth=2;g.beginPath();g.arc(S,S,S-2,0,7);g.stroke();
  g.fillStyle='#fff';g.font='bold 11px "IBM Plex Mono",monospace';g.textAlign='center';g.save();g.translate(S,S);g.rotate(-at.hdg*DEG);g.fillText('N',0,-S+13);g.restore();g.font='10px "IBM Plex Mono",monospace';g.fillStyle='#9fb4c8';g.fillText((SAVE.set.metric?rng/1000+' km':(rng/1852).toFixed(0)+' nm'),S,W-6)}
function toggleMap(force){const m=$('bigmap'),on=force!=null?force:m.classList.contains('hide');m.classList.toggle('hide',!on);if(on){drawBig();ev('map')}}
function drawBig(sel){const c=$('bigC'),g=c.getContext('2d'),W=c.width,img=worldImage();g.drawImage(img,0,0,W,W);const k=W/(2*HW);g.font='bold 13px Oxanium,sans-serif';g.textAlign='center';
  for(const a of APTS){const x=(a.x+HW)*k,y=(a.z+HW)*k;g.fillStyle=(sel||GAME.nav&&GAME.nav.a)===a?'#5cff9d':'#fff';g.strokeStyle='rgba(0,0,0,0.7)';g.lineWidth=3;g.beginPath();g.arc(x,y,4,0,7);g.fill();g.strokeText(a.name,x,y-9);g.fillText(a.name,x,y-9)}
  const P=GAME.P;if(P&&GAME.mode!=='menu'){const at=attitude(P),x=(P.pos.x+HW)*k,y=(P.pos.z+HW)*k;g.save();g.translate(x,y);g.rotate(at.hdg*DEG);g.fillStyle='#ffd24a';g.beginPath();g.moveTo(0,-10);g.lineTo(-7,8);g.lineTo(0,4);g.lineTo(7,8);g.fill();g.restore()}}
function mapPick(e){const c=$('bigC'),r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2*HW-HW,z=(e.clientY-r.top)/r.height*2*HW-HW;let best=null,bd=3000;for(const a of APTS){const d=Math.hypot(a.x-x,a.z-z);if(d<bd){bd=d;best=a}}return best}

/* ---------- sound, all made in code ---------- */
const SND={};function audioInit(){if(SND.ctx){SND.ctx.resume&&SND.ctx.resume();return}try{const C=new (window.AudioContext||window.webkitAudioContext)();SND.ctx=C;const out=C.createGain();out.gain.value=SAVE.set.vol;out.connect(C.destination);SND.out=out;
  const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+0.02*w)/1.02;d[i]=l*3.5+w*0.15}
  const noise=()=>{const s=C.createBufferSource();s.buffer=nb;s.loop=true;s.start();return s};
  const o1=C.createOscillator();o1.type='sawtooth';const o2=C.createOscillator();o2.type='square';const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const pg=C.createGain();pg.gain.value=0;o1.connect(lp);o2.connect(lp);lp.connect(pg);pg.connect(out);o1.start();o2.start();Object.assign(SND,{o1,o2,lp,pg});
  const jn=noise(),bp=C.createBiquadFilter();bp.type='bandpass';bp.Q.value=0.7;const jg=C.createGain();jg.gain.value=0;jn.connect(bp);bp.connect(jg);jg.connect(out);const wh=C.createOscillator();wh.type='sine';const whg=C.createGain();whg.gain.value=0;wh.connect(whg);whg.connect(out);wh.start();Object.assign(SND,{bp,jg,wh,whg});
  const wn=noise(),wl=C.createBiquadFilter();wl.type='lowpass';const wg=C.createGain();wg.gain.value=0;wn.connect(wl);wl.connect(wg);wg.connect(out);Object.assign(SND,{wl,wg});
  const rn=noise(),rl=C.createBiquadFilter();rl.type='lowpass';rl.frequency.value=180;const rg=C.createGain();rg.gain.value=0;rn.connect(rl);rl.connect(rg);rg.connect(out);Object.assign(SND,{rg});
  const st=C.createOscillator();st.type='square';st.frequency.value=440;const sg=C.createGain();sg.gain.value=0;st.connect(sg);sg.connect(out);st.start();SND.sg=sg}catch(e){}}
function audioTick(){if(!SND.ctx||!GAME.P)return;const P=GAME.P,A=P.A,t=SND.ctx.currentTime,cock=GAME.cam==='cockpit',far=GAME.cam==='tower'||GAME.cam==='flyby'?0.45:1,live=GAME.mode==='fly'&&!GAME.paused&&!P.dead?1:0,sm=(p,v)=>p.setTargetAtTime(v,t,0.08);
  SND.out.gain.value=SAVE.set.vol;const prop=A.eng==='prop'||A.eng==='tprop';
  if(prop){const f=(A.eng==='tprop'?28:20)+P.rpm*(A.eng==='tprop'?1.2:1.5);sm(SND.o1.frequency,f);sm(SND.o2.frequency,f*0.5);sm(SND.lp.frequency,300+P.thrN*1400);sm(SND.pg.gain,live*far*(P.rpm>1?0.06+P.thrN*0.1:0)*(cock?0.8:1))}else sm(SND.pg.gain,0);
  if(A.eng==='jet'||A.eng==='tprop'){sm(SND.bp.frequency,300+P.thrN*1800);sm(SND.jg.gain,live*far*(0.05+P.thrN*0.35)*(A.eng==='tprop'?0.4:1));sm(SND.wh.frequency,900+P.thrN*2600);sm(SND.whg.gain,live*far*0.012*(0.4+P.thrN))}else{sm(SND.jg.gain,0);sm(SND.whg.gain,0)}
  sm(SND.wl.frequency,150+P.ias*12);sm(SND.wg.gain,live*clamp(P.ias/90,0,1)*(cock?0.12:0.22)*(A.glider?1.6:1));sm(SND.rg.gain,live*(P.onGround?clamp(P.ias/40,0,1)*0.5:0));
  const stallW=!$('stallW').classList.contains('hide');sm(SND.sg.gain,live&&stallW&&(t*4%1<0.6)?0.05:0)}
function blip(f,d,v){if(!SND.ctx)return;const C=SND.ctx,o=C.createOscillator(),g=C.createGain();o.frequency.value=f;g.gain.value=v||0.08;g.gain.setTargetAtTime(0,C.currentTime+d*0.7,d*0.2);o.connect(g);g.connect(SND.out);o.start();o.stop(C.currentTime+d+0.3)}
function boomSnd(){if(!SND.ctx)return;const C=SND.ctx,n=C.createBufferSource(),b=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=b;const l=C.createBiquadFilter();l.type='lowpass';l.frequency.value=500;const g=C.createGain();g.gain.value=0.9;n.connect(l);l.connect(g);g.connect(SND.out);n.start()}
// height callouts on the way down
const CALL={last:1e9,list:[500,100,50,40,30,20,10]};function callouts(P){if(P.onGround||P.gearA<0.9){CALL.last=P.onGround?0:CALL.last;return}const ft=P.agl*FT;if(P.vel.y>-0.5){if(ft>CALL.last+60)CALL.last=ft+1;return}
  for(const c of CALL.list){if(CALL.last>c&&ft<=c){say(c===500?'Five hundred':c===100?'One hundred':String(c));break}}CALL.last=ft}

/* ---------- crash: smoke and fire that stay at the wreck ---------- */
const FX={parts:[]};function onCrash(P){boomSnd();const M=GAME.mesh;M.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){o.material=o.material.clone();o.material.color.multiplyScalar(0.25)}});
  M.rotation.z+=0.3;const tex=GFX.dot;for(let i=0;i<40;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:i<12?0xff8a30:0x333333,transparent:true,opacity:i<12?0.9:0.5,depthWrite:false,blending:i<12?THREE.AdditiveBlending:THREE.NormalBlending}));s.position.copy(P.pos);s.userData={v:V((Math.random()-0.5)*6,2+Math.random()*6,(Math.random()-0.5)*6),life:0,fire:i<12,max:4+Math.random()*6};GFX.sc.add(s);FX.parts.push(s)}
  setTimeout(()=>{if(GAME.P===P&&P.dead){$('crashWhy').textContent='You '+P.dead+'.';$('crash').classList.remove('hide');missionFail&&missionFail(P.dead)}},1800);ev('crash')}
function fxTick(dt){const P=GAME.P;for(const s of FX.parts){const u=s.userData;u.life+=dt;s.position.addScaledVector(u.v,dt);u.v.multiplyScalar(0.98);const k=u.life/u.max;s.scale.setScalar((u.fire?6:10)+u.life*(u.fire?4:9));s.material.opacity=(u.fire?0.9:0.5)*(1-k);
    if(u.life>u.max&&P&&P.dead){u.life=0;s.position.copy(P.pos).add(V((Math.random()-0.5)*6,0,(Math.random()-0.5)*6));u.v.set((Math.random()-0.5)*2,3+Math.random()*5,(Math.random()-0.5)*2)}}
  if(P&&!P.dead&&FX.parts.length){for(const s of FX.parts)GFX.sc.remove(s);FX.parts=[]}}

/* ---------- the main loop ---------- */
let lastT=performance.now(),camFrame=0;function frame(now){requestAnimationFrame(frame);let rdt=Math.min(0.05,(now-lastT)/1000);lastT=now;GAME.fr++;
  if(toastT>0){toastT-=rdt;if(toastT<=0)$('toast').style.opacity=0}
  const P=GAME.P;if(!P){menuScene(rdt);GFX.r.render(GFX.sc,GFX.cam);return}
  if(GAME.mode==='fly'&&!GAME.paused){const dt=rdt*GAME.speed,dtp=rdt*Math.min(GAME.speed,16);controls(P,rdt);const n=Math.ceil(dtp/(1/240));for(let i=0;i<n;i++){stepPlane(P,dtp/n);if(P.dead)break}if(dt>dtp&&!P.dead)warpRails(P,dt-dtp);if(!P.dead){missionTick&&missionTick(P,dt)}callouts(P)}
  GAME.mesh.position.copy(P.pos);GAME.mesh.quaternion.copy(P.q);P.cam=GAME.cam;animAC(GAME.mesh,P,rdt);
  camTick(rdt);const cp=GFX.cam.position;GFX.sky.position.copy(cp);const sd=sunDirAt(GAME.hour);GFX.sun.position.copy(P.pos).addScaledVector(sd,800);GFX.sun.target.position.copy(P.pos);
  terrainTick(P.pos.x,P.pos.z);if(GAME.fr%20===0)for(const c of GFX.treeChunks){const vis=Math.hypot(c.x-cp.x,c.z-cp.z)<(SAVE.set.quality==='low'?9000:15000);for(const m of c.m)m.visible=vis}
  GFX.water.position.x=Math.round(cp.x/1000)*1000;GFX.water.position.z=Math.round(cp.z/1000)*1000;GFX.water.material.normalMap.offset.set(GFX.water.position.x/100+GAME.fr*0.0002,GFX.water.position.z/100);
  if(GFX.rain){GFX.rain.visible=!!GFX.rainOn&&cp.y<WX.base+300;if(GFX.rain.visible){GFX.rain.position.set(cp.x,cp.y,cp.z);const a=GFX.rain.geometry.attributes.position;for(let i=0;i<a.count;i+=2){let y=a.getY(i)-rdt*(28+P.ias*0.2);if(y<-40)y+=80;a.setY(i,y);a.setY(i+1,y-1.6-P.ias*0.02)}a.needsUpdate=true}}
  if(GAME.fr%3===0){papiTick(cp);for(const a of APTS){if(!a.sock||Math.abs(a.x-cp.x)>6000||Math.abs(a.z-cp.z)>6000)continue;a.sock.rotation.y=-(WX.windDir-a.hdg)*DEG+Math.PI+Math.sin(GAME.fr*0.05)*0.08;a.sock.children[0].rotation.x=Math.PI/2+clamp(1-WX.windK/15,0,1)*0.9}}
  fxTick(rdt);if(GAME.mode==='fly'){drawStatus();const pc=$('pfd'),pg=pc.getContext('2d');pg.clearRect(0,0,pc.width,pc.height);drawPFD(pg,0,0,pc.width,pc.height);if(GAME.fr%3===0)drawMini();if(GAME.cam==='cockpit')drawPanel();audioTick()}
  GFX.r.render(GFX.sc,GFX.cam)}
function drawPanel(){const c=$('panelC'),g=c.getContext('2d'),W=c.width,H=c.height,P=GAME.P;g.clearRect(0,0,W,H);
  // glare shield and panel
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#26292e');gr.addColorStop(1,'#141619');g.fillStyle=gr;g.beginPath();g.moveTo(0,H*0.12);g.quadraticCurveTo(W/2,-H*0.06,W,H*0.12);g.lineTo(W,H);g.lineTo(0,H);g.fill();
  g.fillStyle='#0c0d0f';rr(g,W*0.04,H*0.2,W*0.3,H*0.72,8);g.fill();drawPFD(g,W*0.045,H*0.21,W*0.29,H*0.7);
  // engine and systems page
  g.fillStyle='#0c0d0f';rr(g,W*0.36,H*0.2,W*0.28,H*0.72,8);g.fill();g.font='13px "IBM Plex Mono",monospace';g.fillStyle='#9fb4c8';const A=P.A,lines=[['ENGINE',A.eng==='none'?'none':P.engOut?'OFF':Math.round(P.thrN*100)+'%'],['THROTTLE',Math.round(P.thr*100)+'%'],['FLAPS',A.flaps[P.flapI]],['GEAR',A.retract?(P.gearA>0.99?'DOWN':P.gearA<0.01?'UP':'MOVING'):'FIXED'],['TRIM',Math.round(P.trim*100)],['G',P.g.toFixed(2)],['AoA',(P.alpha*RAD).toFixed(1)+'°']];
  lines.forEach(([k,v],i)=>{g.fillStyle='#9fb4c8';g.fillText(k,W*0.38,H*0.3+i*H*0.085);g.fillStyle='#fff';g.textAlign='right';g.fillText(v,W*0.62,H*0.3+i*H*0.085);g.textAlign='left'});
  const m=$('mini');g.fillStyle='#0c0d0f';rr(g,W*0.66,H*0.2,W*0.3,H*0.72,8);g.fill();const s=Math.min(W*0.28,H*0.68);g.drawImage(m,W*0.81-s/2,H*0.22,s,s);
  // window posts
  const v=$('frameC'),f=v.getContext('2d');if(v.width!==innerWidth||v.height!==innerHeight){v.width=innerWidth;v.height=innerHeight}f.clearRect(0,0,v.width,v.height);f.fillStyle='#1a1c20';const w=v.width,h=v.height;
  f.beginPath();f.moveTo(w*0.04,0);f.lineTo(w*0.1,0);f.lineTo(w*0.2,h*0.62);f.lineTo(w*0.12,h*0.62);f.fill();f.beginPath();f.moveTo(w*0.96,0);f.lineTo(w*0.9,0);f.lineTo(w*0.8,h*0.62);f.lineTo(w*0.88,h*0.62);f.fill();f.fillRect(0,0,w,h*0.035);f.fillRect(w*0.497,0,w*0.006,h*0.12)}
function menuScene(dt){// slow fly-over behind the menu
  GAME.t+=dt;const a=APTS[0],t=GAME.t*0.03;GFX.cam.position.set(a.x+Math.sin(t)*2600,a.elev+420,a.z+Math.cos(t)*2600);GFX.cam.up.set(0,1,0);GFX.cam.lookAt(a.x,a.elev+80,a.z);GFX.sky.position.copy(GFX.cam.position);
  GFX.sun.position.set(a.x,a.elev,a.z).addScaledVector(sunDirAt(GAME.hour),800);GFX.sun.target.position.set(a.x,a.elev,a.z);terrainTick(a.x,a.z)}
function togglePause(force){if(GAME.mode!=='fly')return;GAME.paused=force!=null?force:!GAME.paused;$('pause').classList.toggle('hide',!GAME.paused);if(SND.ctx)GAME.paused?SND.ctx.suspend():SND.ctx.resume()}
// on-screen throttle buttons: hold to move the throttle
(()=>{const hold=(id,k)=>{const b=document.getElementById(id);if(!b)return;const on=e=>{e.preventDefault();IN[k]=1},off=()=>{IN[k]=0};b.addEventListener('pointerdown',on);for(const t of ['pointerup','pointerleave','pointercancel'])b.addEventListener(t,off)};hold('bThrDn','thrDn');hold('bThrUp','thrUp')})();
// Controls button: shows every key (and the phone controls) over the flight, and pauses while open
(()=>{const ov=document.createElement('div');ov.id='keysOv';ov.className='hide';ov.style.cssText='position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.55);padding:16px;box-sizing:border-box';
  const box=document.createElement('div');box.className='card';box.style.cssText='max-width:980px;width:100%;max-height:calc(100vh - 32px);overflow:auto;padding:18px;box-sizing:border-box';ov.appendChild(box);document.body.appendChild(ov);
  let wasP=false;const open=()=>{const src=document.querySelector('#pHow .keys');box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:18px">Controls</b><button class="btn" id="keysX">Close (Esc)</button></div>'+(src?'<div class="keys">'+src.innerHTML+'</div>':'')+
    '<p style="color:#9fb4c8;line-height:1.5;margin:12px 0 0">Phone or tablet: the stick on the left flies the plane, the bar on the right is the throttle. Game controller: left stick to fly, right trigger for power, left trigger to reduce it. Autopilot (Z): moving the throttle yourself takes it over; press SPD + or - to hand it back.</p>';
    box.querySelector('#keysX').onclick=close;wasP=GAME.paused;if(GAME.mode==='fly'&&!GAME.paused)togglePause(true);$('pause').classList.add('hide');ov.classList.remove('hide')};
  const close=()=>{ov.classList.add('hide');if(GAME.mode==='fly'&&!wasP)togglePause(false)};
  ov.addEventListener('pointerdown',e=>{if(e.target===ov)close()});
  const b=$('bKeys');if(b)b.onclick=e=>{e.currentTarget.blur();open()};
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;const on=!ov.classList.contains('hide');if(on&&(e.key==='Escape'||e.key==='?')){e.stopImmediatePropagation();close()}else if(!on&&e.key==='?'&&GAME.mode==='fly'){e.stopImmediatePropagation();open()}},true)})();
