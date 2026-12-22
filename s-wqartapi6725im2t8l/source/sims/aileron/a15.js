/* ===== a15: fighter jets, a personality for every plane, other players on the minimap ===== */
const R=(base,o)=>Object.assign({},ACS[base],{base},o);
// --- fighters: real types in our own display-team colours (no national markings, no weapons) ---
ACS.f16=R('kestrel',{name:'F-16 Fighting Falcon',kind:'Single-engine fighter',desc:'A light, nimble fighter with a bubble canopy. Rolls in a blink.',fighter:1,
  m:12000,S:27.9,b:9.96,c:3.45,CL0:0.08,CLa:4.4,CLmax:1.6,flapCL:0.35,CD0:0.022,k:0.11,gearCD:0.015,flapCD:0.03,T:118000,eng:'jet',n:1,
  Vc:420,Vr:150,Vref:145,Vne:800,flaps:[0,10,20],retract:true,maxG:9,sink:5,pitch:[6.5,0.3,3.6],roll:[8,4.2],yaw:[3,2,0.7,1.1],spoil:false,col:'#d9dde2',col2:'#c8102e',seat:[0,1.05,-4.3]});
ACS.fa18=R('kestrel',{name:'F/A-18 Super Hornet',kind:'Twin-engine fighter',desc:'A big twin-tail fighter with huge wing roots. Slow and steady when landing, strong when climbing.',fighter:1,
  m:21000,S:46.5,b:13.6,c:3.9,CL0:0.1,CLa:4.6,CLmax:1.8,flapCL:0.45,CD0:0.024,k:0.1,gearCD:0.016,flapCD:0.035,T:2*82000,eng:'jet',n:2,
  Vc:400,Vr:140,Vref:135,Vne:750,flaps:[0,15,30],retract:true,maxG:7.5,sink:6,pitch:[5.5,0.3,3.3],roll:[6,3.8],yaw:[3,2,0.7,1.1],spoil:false,col:'#2b4f8f',col2:'#f2c230',seat:[0,1.25,-5.6]});
ACS.typhoon=R('kestrel',{name:'Eurofighter Typhoon',kind:'Delta-wing fighter',desc:'A delta wing with small canards at the front. Very fast and climbs like a rocket.',fighter:1,
  m:16000,S:51.2,b:10.95,c:5.2,CL0:0.06,CLa:3.9,CLmax:1.5,flapCL:0.3,CD0:0.021,k:0.12,gearCD:0.015,flapCD:0.03,T:2*78000,eng:'jet',n:2,
  Vc:440,Vr:150,Vref:150,Vne:820,flaps:[0,10,20],retract:true,maxG:9,sink:5,pitch:[6,0.3,3.5],roll:[7,4],yaw:[3,2,0.7,1.1],spoil:false,col:'#5c6670',col2:'#e86a1a',seat:[0,1.15,-4.9]});
const FJ={f16:{L:15.1,R:0.78,sx:1.05,b:9.96,cr:4.9,ct:1.1,sw:40,fins:1,fin:[3.0,3.4,1.2],hs:[2.7,2.2,0.8],eng:1,intake:'chin',canard:0},
  fa18:{L:18.3,R:0.85,sx:1.45,b:13.6,cr:5.0,ct:1.6,sw:26,fins:2,cant:20,fin:[2.9,2.9,1.2],hs:[3.4,2.6,1.1],eng:2,intake:'side',canard:0,lex:1},
  typhoon:{L:15.96,R:0.82,sx:1.25,b:10.95,cr:7.6,ct:1.0,sw:53,fins:1,fin:[3.2,3.6,1.0],hs:null,eng:2,intake:'chin',canard:1}};
for(const id in FJ)if(!AC_ORDER.includes(id))AC_ORDER.push(id);
function buildFighter(id,A,F){mats();const G=new THREE.Group(),U={ctl:[],props:[],gear:[],flaps:[],spoil:[]};G.userData=U;const L=F.L,R0=F.R,h=L/2;
  const body=paint(A.col),acc=paint(A.col2),dark=new THREE.MeshStandardMaterial({color:0x2a2e33,roughness:0.5,metalness:0.6}),metal=new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:0.3,metalness:0.95}),
    glass=new THREE.MeshPhysicalMaterial({color:0x2a3a4a,roughness:0.05,metalness:0.4,transmission:0.2,transparent:true,opacity:0.7,clearcoat:1});
  // fuselage: pointed radome, cockpit hump, wide engine bay, nozzle(s) at the back
  const f=fuse([[h,R0*0.62],[h*0.8,R0*0.95],[h*0.3,R0],[-h*0.1,R0],[-h*0.45,R0*0.82],[-h*0.72,R0*0.5],[-h*0.92,R0*0.18],[-h,0.03]],body,F.sx,1,0);f.castShadow=true;G.add(f);
  const cz=A.seat[2],cp=new THREE.Mesh(new THREE.SphereGeometry(1,24,14,0,Math.PI*2,0,Math.PI/2),glass);cp.scale.set(R0*0.5,R0*0.62,1.9);cp.position.set(0,R0*0.6,cz+0.25);G.add(cp);
  const fr=new THREE.Mesh(new THREE.TorusGeometry(1,0.04,6,24,Math.PI),dark);fr.scale.set(R0*0.55,R0*0.75,1);fr.position.set(0,R0*0.62,cz+0.2);G.add(fr);
  const spine=fuse([[h*0.75,0.05],[h*0.4,R0*0.4],[cz+2.6,R0*0.45],[cz+1.8,0.05]],body,1.2,0.9,R0*0.55);G.add(spine);
  // intake
  if(F.intake==='chin'){const ik=new THREE.Mesh(new THREE.CylinderGeometry(R0*0.5,R0*0.55,L*0.42,20,1,true),body);ik.rotation.x=Math.PI/2;ik.scale.x=1.3;ik.position.set(0,-R0*0.72,-h*0.05);G.add(ik);
    const lip=new THREE.Mesh(new THREE.RingGeometry(R0*0.34,R0*0.5,20),dark);lip.scale.x=1.3;lip.position.set(0,-R0*0.72,-h*0.05-L*0.21);lip.rotation.y=Math.PI;G.add(lip)}
  else for(const s of [1,-1]){const ik=new THREE.Mesh(new THREE.BoxGeometry(R0*0.6,R0*0.9,L*0.4),body);ik.position.set(s*R0*1.2,-R0*0.35,-h*0.05);G.add(ik);const m=new THREE.Mesh(new THREE.PlaneGeometry(R0*0.5,R0*0.8),dark);m.position.set(s*R0*1.2,-R0*0.35,-h*0.05-L*0.2-0.01);m.rotation.y=Math.PI;G.add(m)}
  // wing-root extensions (LEX)
  if(F.lex)for(const s of [1,-1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(s*R0*1.8,0);sh.lineTo(0,-L*0.32);const g=new THREE.ExtrudeGeometry(sh,{depth:0.08,bevelEnabled:false});g.rotateX(Math.PI/2);const m=new THREE.Mesh(g,body);m.position.set(0,0.05,-h*0.02);G.add(m)}
  // wings with ailerons (elevons on the delta)
  const half=F.b/2,wz=F.canard?h*0.05:-h*0.02,W=wing(half,F.cr,F.ct,0.09,F.sw,F.canard?-2:-3,body,F.hs?[0.45,0.95,0.22,'ail']:[0.15,0.95,0.2,'ail']);W.position.set(0,-R0*0.05,wz);G.add(W);if(W.userData.ctl)U.ctl.push(...W.userData.ctl);
  if(!F.hs){const E=wing(half*0.8,F.cr*0.9,F.ct,0.08,F.sw,-2,body,[0.12,0.6,0.18,'elev']);E.position.set(0,-R0*0.06,wz+0.02);E.visible=true;E.traverse(o=>{if(o.isMesh&&!o.parent.userData.key)o.visible=false});G.add(E);if(E.userData.ctl)U.ctl.push(...E.userData.ctl)}
  for(const s of [1,-1]){const tz=wz-F.ct*0.25+Math.tan(F.sw*DEG)*half,rail=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,F.ct*1.4,8),acc);rail.rotation.x=Math.PI/2;rail.position.set(s*(half+0.05),-R0*0.05-Math.tan(3*DEG)*half,tz+F.ct*0.3);G.add(rail)}
  // flaps (inner trailing edge)
  for(const s of [1,-1]){const fx=half*0.25,fc=lerp(F.cr,F.ct,fx/half),fp=new THREE.Group();fp.position.set(s*fx,-R0*0.08,wz-F.cr*0.25+Math.tan(F.sw*DEG)*fx+fc*0.78);const fb=new THREE.Mesh(new THREE.BoxGeometry(half*0.3,0.05,fc*0.2),body);fb.position.z=fc*0.1;fp.add(fb);G.add(fp);U.flaps.push(fp)}
  // canards or tailplanes (all-moving: elevator)
  if(F.canard){const C=wing(1.9,1.6,0.6,0.06,48,3,body,[0.02,0.98,0.95,'elev']);C.position.set(0,R0*0.15,-h*0.55);G.add(C);if(C.userData.ctl)U.ctl.push(...C.userData.ctl)}
  if(F.hs){const [s,c,t]=F.hs,H=wing(s,c,t,0.06,F.sw+4,-6,body,[0.02,0.98,0.95,'elev']);H.position.set(0,-R0*0.1,h-c*0.75);G.add(H);if(H.userData.ctl)U.ctl.push(...H.userData.ctl)}
  // fin(s) with rudders
  const [fh,fcr,fct]=F.fin,fz=h-fcr*1.05;for(const s of (F.fins===2?[1,-1]:[0])){const pg=new THREE.Group();pg.position.set(s*R0*0.95,R0*0.55,fz-(F.fins===2?1.2:0));pg.rotation.z=-s*(F.cant||0)*DEG;
    const fin=new THREE.Mesh(finGeo(fh,fcr,fct,42,0.09),acc);fin.castShadow=true;pg.add(fin);const rp=rudderFit(fh,fcr,fct,42,0.1,0.85,0.28,acc);rp.position.y+=0;pg.add(rp);G.add(pg);U.ctl.push(rp)}
  // nozzles and afterburner flames
  const flames=[];for(const s of (F.eng===2?[1,-1]:[0])){const x=s*R0*0.5,nz=new THREE.Mesh(new THREE.CylinderGeometry(R0*0.5,R0*0.58,1.3,22,1,true),metal);nz.rotation.x=Math.PI/2;nz.position.set(x,-0.02,h+0.4);G.add(nz);
    const core=new THREE.Mesh(new THREE.CircleGeometry(R0*0.45,20),new THREE.MeshBasicMaterial({color:0x331a0a}));core.position.set(x,-0.02,h+0.05);G.add(core);
    const fl=new THREE.Mesh(new THREE.ConeGeometry(R0*0.42,4,18,1,true),new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,opacity:0.8,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));fl.rotation.x=-Math.PI/2;fl.position.set(x,-0.02,h+1.05+2);fl.visible=false;G.add(fl);flames.push(fl)}
  G.userData.flames=flames;
  // landing gear (tricycle)
  const bot=-R0,clr=1.1,leg=(x,z,r)=>{const y0=bot*0.5,len=(bot-clr+r)-y0;U.gear.push(gearLeg(x,y0,z,-len,r,false))};leg(0,-h*0.62,0.28);leg(R0*1.1,h*0.12,0.36);leg(-R0*1.1,h*0.12,0.36);
  // display-team number
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d');g.fillStyle=A.col2;g.font='bold 96px Oxanium,sans-serif';g.textAlign='center';g.fillText(String(['f16','fa18','typhoon'].indexOf(id)+7),128,100);
  const nm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false});for(const s of [1,-1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.6),nm);p.position.set(s*(R0*F.sx+0.01),0.05,-h*0.35);p.rotation.y=s*Math.PI/2;G.add(p)}
  U.gear.forEach(g=>{if(!g.parent)G.add(g);g.userData.y0=g.position.y});G.traverse(o=>{if(o.isMesh)o.castShadow=true});return G}
(()=>{const bAC=buildAC;buildAC=function(id,fp){const A=ACS[id],F=FJ[id];if(!F)return bAC(id,fp);return buildFighter(id,A,F)}})();
// afterburner glow follows the throttle
(function abLoop(){try{const P=GAME.P,M=GAME.mesh;if(P&&M&&M.userData&&M.userData.flames){const t=P.thr||0;for(const f of M.userData.flames){f.visible=t>0.8&&GAME.mode==='fly';if(f.visible){const k=(t-0.8)/0.2;f.scale.set(0.7+0.3*k,0.6+0.6*k+Math.random()*0.08,0.7+0.3*k);f.material.opacity=0.45+0.4*k}}}}catch(e){}requestAnimationFrame(abLoop)})();

// --- personalities ---
const PERS={
  wren:['Patient teacher','Gentle and forgiving. If you let go of the stick it settles down by itself.'],
  robin:['Show-off','Loves loops and rolls and gets bored flying straight. Twitchy if you grab the stick hard.'],
  dragonfly:['Daydreamer','Floats along slowly, happiest low over fields on a calm morning.'],
  mallard:['Tough outdoorsy type','Not pretty, not fast, but lands anywhere and never complains.'],
  swallow:['Quiet thinker','Rides rising air for hours without an engine. Rewards smooth, calm hands.'],
  kestrel:['Busy executive','Always in a hurry: climbs high, cruises fast and hates being slowed down.'],
  heron:['Reliable workhorse','Carries everyone home on short runways, in any weather, without fuss.'],
  albatross:['Calm professional','Steady and predictable. Plans ahead and wants you to plan ahead too.'],
  condor:['Gentle giant','Slow to turn and slow to stop, but rock steady once settled.'],
  kite:['Speed demon','Built for one thing: going very fast. Needs a long runway to calm down.'],
  a320:['Everyday hero','Flies thousands of short trips a day. Smooth, sensible and a little bit bossy (fly-by-wire).'],
  b738:['Old pro','Has seen every airport. Honest, firm controls and a bit heavier on the stick.'],
  a350:['Modern globetrotter','Quiet, efficient and very smooth. Floats a little before touchdown.'],
  b77w:['Powerhouse','Two enormous engines. Pushes you back in your seat even when full.'],
  b744:['Queen of the skies','Grand and stately. Takes her time, but everyone turns to look.'],
  a380:['Gentle whale','The biggest of them all. Needs space, patience and a very long runway.'],
  f16:['Hot-headed fighter','Rolls instantly and pulls hard. Reacts to the smallest touch, so be gentle.'],
  fa18:['Steady brawler','Strong and forgiving at slow speed. Happy to land slowly with its nose up.'],
  typhoon:['Rocket with wings','Climbs straight up with full power. Very fast, and the canards keep it twitchy.']};
for(const id in PERS)if(ACS[id])ACS[id].pers=PERS[id];
function traits(A){const c=(v,a,b)=>Math.max(0.08,Math.min(1,(v-a)/(b-a)));return[['Speed',c(Math.log(A.Vne||200),Math.log(120),Math.log(820))],['Agility',c((A.roll?A.roll[0]:1),0.25,8)],['Power',c(A.P?A.P/A.m*0.04:A.T/(A.m*9.81),0.05,1)],['Forgiving',c(1/(A.Vref||60),1/155,1/45)]]}
function persHTML(id){const A=ACS[id];if(!A||!A.pers)return'';return`<div class="persBox" style="margin-top:6px;font-size:11.5px;line-height:1.35"><b style="color:#ffd23f;font-size:12px">${A.pers[0]}</b><div style="opacity:.85">${A.pers[1]}</div>`+
  traits(A).map(([n,v])=>`<div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span style="width:62px;opacity:.75">${n}</span><span style="flex:1;height:5px;background:rgba(255,255,255,.12);border-radius:3px;overflow:hidden"><span style="display:block;height:100%;width:${Math.round(v*100)}%;background:#5cf08a"></span></span></div>`).join('')+'</div>'}
(()=>{const o=menuFill;menuFill=function(){const r=o.apply(this,arguments);try{document.querySelectorAll('#acList .acCard').forEach(b=>{if(!b.querySelector('.persBox'))b.insertAdjacentHTML('beforeend',persHTML(b.dataset.ac))})}catch(e){}return r}})();
new MutationObserver(()=>{document.querySelectorAll('#wAcGrid .acCard').forEach(b=>{if(!b.querySelector('.persBox'))b.insertAdjacentHTML('beforeend',persHTML(b.dataset.ac).replace(/<div style="display:flex[\s\S]*$/,'</div>'))})}).observe(document.body,{childList:true,subtree:true});
(()=>{const o=startFlight;startFlight=function(cfg){const r=o.apply(this,arguments);try{const A=ACS[cfg&&cfg.ac||GAME.P.id];if(A&&A.pers)setTimeout(()=>{toast(A.name+': '+A.pers[0]+'. '+A.pers[1],5);try{chatAdd&&chatAdd('Tower',A.pers[0]+' '+A.name+' on the ramp, welcome aboard.',false,'ai')}catch(e){}},1500)}catch(e){}return r}})();

// --- minimap: other players and AI planes ---
(()=>{const o=drawMini;drawMini=function(){o.apply(this,arguments);try{const c=$('mini'),g=c.getContext('2d'),P=GAME.P;if(!P)return;const W=c.width,S=W/2,rng=SAVE.set.miniR||12000,at=attitude(P);
  g.save();g.beginPath();g.arc(S,S,S-2,0,7);g.clip();g.translate(S,S);g.rotate(-at.hdg*DEG);
  for(const p of mapPeople()){if(p.kind==='me')continue;let x=(p.x-P.pos.x)*S/rng,y=(p.z-P.pos.z)*S/rng;const d=Math.hypot(x,y),edge=d>S-10;if(edge){x*=(S-10)/d;y*=(S-10)/d}
    const cl=p.kind==='live'?'#5cf08a':'#ffffff';g.save();g.translate(x,y);g.rotate((p.hdg||0)*DEG);g.fillStyle=cl;g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=2;g.globalAlpha=edge?0.6:1;g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,6);g.lineTo(0,3);g.lineTo(-5.5,6);g.closePath();g.stroke();g.fill();g.restore();
    if(!edge){g.save();g.translate(x,y);g.rotate(at.hdg*DEG);g.font='bold 15px "IBM Plex Sans",system-ui,sans-serif';g.textAlign='left';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(p.n,9,4);g.fillStyle=cl;g.fillText(p.n,9,4);g.restore()}}
  g.restore()}catch(e){}}})();
// tutorial and challenges for the new things
try{TOUR.push(['#mini','Minimap','Your plane is the yellow arrow. Green arrows are real players and white arrows are AI pilots, with their names. Click the minimap or press MAP (M) for the big map.'])}catch(e){}
try{CHALLENGES.push({id:'C_F1',name:'Rocket climb',ac:'typhoon',apt:'HBF',start:'rwy',hour:12,wx:'few',wind:5,wdir:270,brief:'Take off in the Typhoon with full power (afterburner) and climb to 20,000 ft as fast as you can.',
  check(P,M){if(P.pos.y*FT>=20000)return{ok:1,stars:M.t<90?3:M.t<150?2:1,txt:'20,000 ft in '+Math.round(M.t)+' s.'}}},
 {id:'C_F2',name:'Fighter landing',ac:'fa18',apt:'HBF',start:'appr',dist:6000,hour:17,wx:'few',wind:8,wdir:270,brief:'Bring the Super Hornet in slowly with the nose up and land it at Harbor Field.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'HBF')}},
 {id:'C_F3',name:'Need for speed',ac:'f16',apt:'HBF',start:'air',hour:11,wx:'few',wind:5,wdir:270,brief:'Fly the F-16 faster than 600 knots.',
  check(P,M){if((P.ias||0)>600)return{ok:1,stars:M.t<60?3:M.t<120?2:1,txt:'600 knots in '+Math.round(M.t)+' s.'}}})}catch(e){console.warn(e)}
