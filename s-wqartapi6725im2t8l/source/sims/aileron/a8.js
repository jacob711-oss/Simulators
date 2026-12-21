/* ---------- time lapse ---------- */
GAME.tl=0;const TLS=[0,60,300,1200,3600];
function tlCycle(){GAME.tl=TLS[(TLS.indexOf(GAME.tl)+1)%TLS.length];toast(GAME.tl===0?'Time lapse off: the time stays where you set it (1 dawn, 2 midday, 3 dusk)':'Time lapse: '+(GAME.tl>=3600?'1 hour per second':GAME.tl>=60?(GAME.tl/60)+' minutes per second':GAME.tl+'x'),2.5);ev('timelapse')}
let tlLast=performance.now(),tlAcc=0;
setInterval(()=>{const now=performance.now(),dt=(now-tlLast)/1000;tlLast=now;if(GAME.mode!=='fly'||GAME.paused)return;GAME.hour=(GAME.hour+dt*GAME.tl/3600+24)%24;tlAcc+=dt;if(GAME.tl>1||tlAcc>10){tlAcc=0;try{lightingTick(GAME.hour)}catch(e){}}},250);
/* ---------- route: waypoints you place on the map ---------- */
const ROUTE={wps:[],i:0,edit:false,mk:[]};
function wpName(w,i){return w.name||('WP'+(i+1))}
function routeMarkers(){for(const m of ROUTE.mk)GFX.sc.remove(m);ROUTE.mk=[];const mat=new THREE.MeshBasicMaterial({color:0xff4fd8,transparent:true,opacity:0.55,depthWrite:false,side:THREE.DoubleSide});
  ROUTE.wps.forEach((w,i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(60,4,8,40),mat.clone());m.position.set(w.x,w.alt,w.z);m.userData.i=i;GFX.sc.add(m);ROUTE.mk.push(m)})}
function routeAdd(x,z){let name=null;for(const a of APTS)if(Math.hypot(a.x-x,a.z-z)<2500){x=a.x;z=a.z;name=a.code}const P=GAME.P,alt=Math.max(surfaceH(x,z)+350,P?P.pos.y:0,(name?APT(name).elev:0)+300);
  ROUTE.wps.push({x,z,alt,name});routeMarkers();ev('waypoint');toast('Waypoint '+ROUTE.wps.length+(name?' ('+name+')':'')+' added',1.5)}
function routeWp(){return ROUTE.wps[ROUTE.i]||null}
function routeTick(){const P=GAME.P;if(!P||GAME.mode!=='fly')return;const w=routeWp();ROUTE.mk.forEach((m,i)=>{m.material.opacity=i===ROUTE.i?0.75:i<ROUTE.i?0.12:0.35;m.lookAt(GFX.cam.position)});if(!w)return;
  const dx=w.x-P.pos.x,dz=w.z-P.pos.z,d=Math.hypot(dx,dz);if(AP.on&&AP.nav){AP.hdg=wrap360(Math.atan2(dx,-dz)*RAD);if(w.alt&&AP.navAlt)AP.alt=w.alt}
  if(d<(P.onGround?250:1300)){ROUTE.i++;const n=routeWp();toast(n?`${wpName(w,ROUTE.i-1)} reached. Next: ${wpName(n,ROUTE.i)}`:'Route complete!',3);ev(n?'wpReached':'routeDone');say(n?'Waypoint':'Route complete')}}
setInterval(routeTick,250);
(()=>{const o=drawBig;drawBig=function(sel){o.apply(this,arguments);const c=$('bigC'),g=c.getContext('2d'),W=c.width,k=W/(2*HW);if(ROUTE.wps.length){g.strokeStyle='#ff4fd8';g.lineWidth=3;g.beginPath();const P=GAME.P;if(P&&GAME.mode!=='menu'&&ROUTE.i<ROUTE.wps.length)g.moveTo((P.pos.x+HW)*k,(P.pos.z+HW)*k);ROUTE.wps.forEach((w,i)=>{if(i<ROUTE.i)return;g.lineTo((w.x+HW)*k,(w.z+HW)*k)});g.stroke();
    g.font='bold 12px "IBM Plex Mono",monospace';ROUTE.wps.forEach((w,i)=>{const x=(w.x+HW)*k,y=(w.z+HW)*k;g.fillStyle=i===ROUTE.i?'#ff4fd8':i<ROUTE.i?'#7a5370':'#ffb3ef';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.fillStyle='#fff';g.fillText(String(i+1),x,y+18)})}
  for(const t of TR.list){g.fillStyle='#bfe3ff';g.beginPath();g.arc((t.x+HW)*k,(t.z+HW)*k,3,0,7);g.fill()}}})();
(()=>{const o=drawMini;drawMini=function(){o.apply(this,arguments);const c=$('mini'),g=c.getContext('2d'),P=GAME.P,W=c.width,S=W/2,rng=SAVE.set.miniR||12000,at=attitude(P);
  g.save();g.beginPath();g.arc(S,S,S-1,0,7);g.clip();g.translate(S,S);g.rotate(-at.hdg*DEG);const f=S/rng;
  if(ROUTE.i<ROUTE.wps.length){g.strokeStyle='#ff4fd8';g.lineWidth=2;g.beginPath();g.moveTo(0,0);for(let i=ROUTE.i;i<ROUTE.wps.length;i++){const w=ROUTE.wps[i];g.lineTo((w.x-P.pos.x)*f,(w.z-P.pos.z)*f)}g.stroke()}
  for(const t of TR.list){const x=(t.x-P.pos.x)*f,y=(t.z-P.pos.z)*f;if(Math.hypot(x,y)>S-4)continue;g.save();g.translate(x,y);g.rotate(t.hdg*DEG);g.fillStyle=Math.abs(t.y-P.pos.y)<300?'#ffd24a':'#bfe3ff';g.beginPath();g.moveTo(0,-5);g.lineTo(-3.5,4);g.lineTo(3.5,4);g.fill();g.restore()}
  g.restore();const w=routeWp();if(w){const d=Math.hypot(w.x-P.pos.x,w.z-P.pos.z),b=wrap360(Math.atan2(w.x-P.pos.x,-(w.z-P.pos.z))*RAD);g.fillStyle='#ff4fd8';g.font='bold 10px "IBM Plex Mono",monospace';g.textAlign='center';g.fillText(`${wpName(w,ROUTE.i)} ${(d/1852).toFixed(1)}nm ${String(Math.round(b)).padStart(3,'0')}`,S,22)}}})();
function routeUI(){const x=$('mapX');if(!x||$('rtAdd'))return;const row=x.parentElement;const mk=(id,t,f)=>{const b=document.createElement('button');b.className='btn';b.id=id;b.textContent=t;b.onclick=f;row.insertBefore(b,x);return b};
  mk('rtAdd','Add waypoints',()=>{ROUTE.edit=!ROUTE.edit;$('rtAdd').classList.toggle('on',ROUTE.edit);$('rtAdd').textContent=ROUTE.edit?'Done adding':'Add waypoints';row.querySelector('.k').textContent=ROUTE.edit?'Click the map to add waypoints (near an airport snaps to it)':'Click an airport'});
  mk('rtClr','Clear route',()=>{ROUTE.wps=[];ROUTE.i=0;routeMarkers();drawBig()});
  mk('rtNav','Fly it (autopilot)',()=>{if(!ROUTE.wps.length)return toast('Add some waypoints first',2);if(GAME.mode!=='fly')return;if(!AP.on)apToggle();AP.nav=true;AP.navAlt=true;toast('Autopilot NAV: following your route',2.5);toggleMap(false)});
  $('bigC').addEventListener('click',e=>{if(!ROUTE.edit)return;e.stopImmediatePropagation();const c=$('bigC'),r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2*HW-HW,z=(e.clientY-r.top)/r.height*2*HW-HW;routeAdd(x,z);drawBig()},true);
  const ap=$('apP');if(ap&&!$('apNav')){const b=document.createElement('button');b.className='btn';b.id='apNav';b.textContent='NAV';b.title='Autopilot follows your route (waypoints from the map)';b.onclick=e=>{e.stopPropagation();if(!ROUTE.wps.length||ROUTE.i>=ROUTE.wps.length){toast('Make a route first: open the Map (M) and press Add waypoints',3);return}if(!AP.on)apToggle();AP.nav=!AP.nav;AP.navAlt=AP.nav;b.classList.toggle('on',AP.nav);toast(AP.nav?'NAV on: following the route':'NAV off',1.5)};const sp=[...ap.children].find(c=>c.tagName==='SPAN'&&!c.className);if(sp)ap.replaceChild(b,sp);else ap.appendChild(b)}}
setTimeout(routeUI,0);
(()=>{const o=apToggle;apToggle=function(){const r=o.apply(this,arguments);if(!AP.on){AP.nav=false;const b=$('apNav');if(b)b.classList.remove('on')}return r}})();
(()=>{const o=startFlight;startFlight=function(cfg){const keep=cfg&&cfg.keepRoute;if(!keep){ROUTE.i=0}AP.nav=false;const r=o.apply(this,arguments);setTimeout(()=>{routeMarkers();aiReset()},50);return r}})();
/* ---------- other traffic: aircraft flying between the airports around you ---------- */
const TR={list:[],last:performance.now(),n:7};
function aiPickAc(a){const big=a&&a.len>2300;const L=big?['albatross','condor','kestrel','heron','albatross']:['wren','robin','mallard','heron','kestrel','dragonfly'];return L[Math.floor(Math.random()*L.length)]}
function aiNear(P,maxD,minD){const L=APTS.filter(a=>{const d=Math.hypot(a.x-P.pos.x,a.z-P.pos.z);return d<maxD&&d>(minD||0)});return L.length?L[Math.floor(Math.random()*L.length)]:APTS[Math.floor(Math.random()*APTS.length)]}
function aiMake(ac,st,a,E,x,z,y,hdg,spd){const A=ACS[ac],mesh=buildAC(ac,true);GFX.sc.add(mesh);const t={ac,A,mesh,st,a,E,x,z,y,hdg,spd,vs:0,bank:0,gear:st==='final'||st==='roll'||st==='takeoff'?1:0,t:0,cs:A.name+' '+(100+Math.floor(Math.random()*900))};TR.list.push(t);aiPose(t);return t}
function aiFree(t){GFX.sc.remove(t.mesh);t.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose()});TR.list.splice(TR.list.indexOf(t),1)}
function aiReset(){while(TR.list.length)aiFree(TR.list[0]);const P=GAME.P;if(!P||!APTS.length||SAVE.set.traffic===false)return;
  for(let i=0;i<TR.n;i++){const a=aiNear(P,45000);const E=a.ends[Math.random()<0.5?0:1],ac=aiPickAc(a),A=ACS[ac],r=i<3?'cruise':i<5?'final':'takeoff';
    if(r==='cruise'){const an=Math.random()*6.28,d=7000+Math.random()*16000,x=P.pos.x+Math.cos(an)*d,z=P.pos.z+Math.sin(an)*d;aiMake(ac,'cruise',a,E,x,z,Math.max(surfaceH(x,z)+500,a.elev+700+Math.random()*900),Math.random()*360,aiCruise(A))}
    else if(r==='final'){if(aiBusy(a))continue;const d=3000+Math.random()*7000;aiMake(ac,'final',a,E,E.tx-E.dx*d,E.tz-E.dz*d,a.elev+d*Math.tan(3*DEG),E.hdg,A.Vref/KT)}
    else{if(aiBusy(a))continue;aiMake(ac,'takeoff',a,E,E.tx+E.dx*40,E.tz+E.dz*40,a.elev,E.hdg,0).t=-Math.random()*30}}}
const aiCruise=A=>Math.min(A.Vc*0.95,A.eng==='jet'?150:A.Vc);
// is the player on (or lined up for) this airport's runway?
function aiBusy(a){const P=GAME.P;if(!P)return false;const d=Math.hypot(P.pos.x-a.x,P.pos.z-a.z);return d<a.len/2+1500&&P.agl<200}
function aiTurn(t,want,dt,rate){const e=wrap180(want-t.hdg),r=clamp(e,-rate*dt,rate*dt);t.hdg=wrap360(t.hdg+r);t.bank=lerp(t.bank,clamp(e*1.5,-25,25),Math.min(1,dt*1.5))}
function aiPose(t){const m=t.mesh;m.position.set(t.x,t.y,t.z);m.rotation.order='YXZ';m.rotation.set(Math.atan2(t.vs,Math.max(5,t.spd))+(t.st==='roll'||t.st==='takeoff'&&t.spd<t.A.Vr/KT?0:t.st==='final'?2*DEG:0),-t.hdg*DEG,-t.bank*DEG);
  const U=m.userData;if(U.gear&&t.A.retract)for(const g of U.gear)g.visible=t.gear>0.5;if(U.props)for(const p of U.props)p.rotation.z+=0.9;if(U.flaps)for(const f of U.flaps)f.rotation.x=(t.st==='final'||t.st==='roll'?0.45:0)}
function aiStep(t,dt){const A=t.A,a=t.a,E=t.E;t.t+=dt;
  if(t.st==='cruise'){const fx=E.tx-E.dx*9000,fz=E.tz-E.dz*9000,dx=fx-t.x,dz=fz-t.z,d=Math.hypot(dx,dz);aiTurn(t,wrap360(Math.atan2(dx,-dz)*RAD),dt,3);
    const tgt=d<16000?a.elev+9000*Math.tan(3*DEG):Math.max(a.elev+900,t.y);t.vs=clamp((tgt-t.y)*0.05,-6,6);t.spd=lerp(t.spd,d<16000?A.Vref/KT*1.15:aiCruise(A),dt*0.1);if(d<16000&&A.retract)t.gear=1;
    if(d<700){if(aiBusy(a)){t.st='climb';t.a=aiNear(GAME.P,60000,8000);t.E=t.a.ends[Math.random()<0.5?0:1]}else{t.st='final';t.hdg=E.hdg}}}
  else if(t.st==='final'){const ax=t.x-E.tx,az=t.z-E.tz,along=-(ax*E.dx+az*E.dz),cross=ax*E.rx+az*E.rz;aiTurn(t,wrap360(E.hdg+clamp(cross*0.03,-20,20)),dt,4);t.spd=lerp(t.spd,A.Vref/KT,dt*0.3);t.gear=1;
    const gy=a.elev+Math.max(0,along)*Math.tan(3*DEG);t.vs=clamp((gy-t.y)*0.8,-8,2)-t.spd*Math.tan(3*DEG)*(along>0?1:0);if(aiBusy(a)&&along>600){t.st='climb';t.a=aiNear(GAME.P,60000,8000);t.E=t.a.ends[0];say('Traffic going around')}
    if(along<-250||t.y<=a.elev+0.3){t.st='roll';t.y=a.elev;t.vs=0;t.bank=0}}
  else if(t.st==='roll'){t.spd=Math.max(0,t.spd-2.6*dt);t.vs=0;t.y=a.elev;t.bank=0;if(t.spd<6){t.st='gone';t.t=0}}
  else if(t.st==='gone'){if(t.t>8)return'free'}
  else if(t.st==='takeoff'){if(t.t<0){t.spd=0;return}t.spd+=(A.eng==='jet'?2.2:2.8)*dt;t.y=a.elev;t.vs=0;if(t.spd>A.Vr/KT*1.05){t.st='climb';t.a=aiNear(GAME.P,60000,8000);t.E=t.a.ends[Math.random()<0.5?0:1]}}
  else if(t.st==='climb'){t.vs=lerp(t.vs,A.eng==='jet'?10:4.5,dt*0.5);t.spd=lerp(t.spd,aiCruise(A),dt*0.05);if(t.y>a.elev+150)t.gear=0;if(t.t>4)aiTurn(t,wrap360(Math.atan2(t.E.tx-t.x,-(t.E.tz-t.z))*RAD),dt,2);if(t.y>Math.max(t.a.elev,a.elev)+900){t.st='cruise';t.a=t.a;}}
  const h=t.hdg*DEG;t.x+=Math.sin(h)*t.spd*dt;t.z+=-Math.cos(h)*t.spd*dt;t.y+=t.vs*dt;if(t.st!=='roll'&&t.st!=='takeoff'&&t.st!=='gone'){const gnd=surfaceH(t.x,t.z)+60;if(t.y<gnd&&t.st!=='final'){t.y=gnd;t.vs=Math.max(t.vs,0)}}}
function aiTick(){const now=performance.now();let dt=Math.min(0.1,(now-TR.last)/1000);TR.last=now;requestAnimationFrame(aiTick);if(GAME.mode!=='fly'||GAME.paused||!GAME.P)return;dt*=GAME.speed||1;const P=GAME.P;
  for(const t of TR.list.slice()){const steps=Math.ceil(dt/0.05);let r;for(let i=0;i<steps;i++)r=aiStep(t,dt/steps);if(r==='free'||Math.hypot(t.x-P.pos.x,t.z-P.pos.z)>90000){aiFree(t);continue}aiPose(t);
    const d=Math.hypot(t.x-P.pos.x,t.y-P.pos.y,t.z-P.pos.z);if(!P.onGround&&t.st!=='gone'&&d<Math.max(14,(P.A.b+t.A.b)*0.35)&&!P.dead){try{crash(P,'collided with other traffic')}catch(e){}}else if(!P.onGround&&d<400&&now-(TR.warn||0)>8000){TR.warn=now;toast('TRAFFIC! '+t.cs+' close by',2.5);say('Traffic, traffic')}}
  if(TR.list.length<TR.n&&now-(TR.spawn||0)>12000&&SAVE.set.traffic!==false){TR.spawn=now;const a=aiNear(P,40000,3000),E=a.ends[Math.random()<0.5?0:1];if(Math.random()<0.5&&!aiBusy(a))aiMake(aiPickAc(a),'takeoff',a,E,E.tx+E.dx*40,E.tz+E.dz*40,a.elev,E.hdg,0);
    else{const an=Math.random()*6.28,d=25000,x=P.pos.x+Math.cos(an)*d,z=P.pos.z+Math.sin(an)*d,ac=aiPickAc(a);aiMake(ac,'cruise',a,E,x,z,Math.max(surfaceH(x,z)+600,a.elev+1200),Math.random()*360,aiCruise(ACS[ac]))}}}
requestAnimationFrame(aiTick);
function trafficNote(a){const f=TR.list.find(t=>t.a===a&&(t.st==='final'||t.st==='cruise'&&Math.hypot(t.x-a.x,t.z-a.z)<15000));return f?` Number 2, follow the ${f.A.name} on final.`:''}
(()=>{const o=onKey;onKey=function(k){if(k==='l'){tlCycle();return}return o.apply(this,arguments)}})();
