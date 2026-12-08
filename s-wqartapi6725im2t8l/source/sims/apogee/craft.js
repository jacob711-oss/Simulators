/* ================= Apogee: planes, wings, wheels and parts you place anywhere ================= */
// A craft is a stack of parts (nose to tail) plus side parts attached to a stack part.
// Side part: {id, host (stack index), f (0 = top of host, 1 = bottom), sym (1 or 2: mirrored)}.
Object.assign(PT,{
 cockpit:{nm:'Cockpit (plane, 1 seat)',k:'pod',m:1.0,h:2.8,w:1.6,crew:1,trq:10,plane:1},
 fuse:{nm:'Fuselage tank',k:'tank',m:0.35,fuel:2.4,h:3.2,w:1.6,plane:1},
 fuseL:{nm:'Long fuselage tank',k:'tank',m:0.7,fuel:5,h:6.2,w:1.6,plane:1},
 jet:{nm:'Jet engine (needs air)',k:'jet',m:1.1,thr:120,isp:[3400,3400],h:2.2,w:1.6,plane:1},
 wing:{nm:'Wing (pair)',k:'wing',m:0.3,side:1,span:4.2,chord:2.6,area:9,sym:2},
 bigwing:{nm:'Big wing (pair)',k:'wing',m:0.65,side:1,span:7.5,chord:3.4,area:21,sym:2},
 tail:{nm:'Tail with elevators',k:'tail',m:0.15,side:1,span:2.2,chord:1.6,area:3.6,sym:2},
 gear:{nm:'Landing gear',k:'gear',m:0.12,side:1,sym:1},
 sbooster:{nm:'Side booster (pair, drops off)',k:'srb',m:1.2,fuel:6.3,thr:270,isp:[205,225],h:7,w:2.2,side:1,sym:2,ref:'srb'},
 wjet:{nm:'Wing jet engine (pair)',k:'jet',m:1.0,thr:110,isp:[3400,3400],h:2,w:1.3,side:1,sym:2},
});
Object.assign(COST,{cockpit:5000,fuse:900,fuseL:1700,jet:12000,wing:1500,bigwing:3200,tail:900,gear:700,sbooster:3200,wjet:11000});
TECH.splice(1,0,{id:'tA',nm:'Aviation',cost:8,parts:['cockpit','fuse','fuseL','jet','wing','tail','gear']},{id:'tB',nm:'Bigger wings and wing jets',cost:25,parts:['bigwing','wjet','sbooster']});
Object.assign(PRESETS,{
 jet:{nm:'Jet plane (runway)',plane:1,parts:['cockpit','fuse','fuseL','jet'],side:[{id:'wing',host:2,f:0.35,sym:2},{id:'tail',host:3,f:0.6,sym:2},{id:'gear',host:1,f:0.3,sym:1},{id:'gear',host:2,f:0.65,sym:1}]},
 spaceplane:{nm:'Spaceplane (runway to space)',plane:1,parts:['cockpit','fuseL','fuseL','fuse','spark'],side:[{id:'bigwing',host:2,f:0.4,sym:2},{id:'wjet',host:2,f:0.55,sym:2},{id:'tail',host:4,f:0.3,sym:2},{id:'gear',host:1,f:0.4,sym:1},{id:'gear',host:2,f:0.85,sym:1}]},
 boosted:{nm:'Orbiter with side boosters',parts:['chute','pod1','shield','dec','tankM','spark','dec','tankL','lifter','fins'],side:[{id:'sbooster',host:7,f:0.05,sym:2}]},
});
let DSIDE=[],DPLANE=false;
const sideP=s=>PT[s.id];
/* ---------- layout: where every part sits along the craft (metres from the middle, nose positive) ---------- */
function layout(parts,side){const L=rocketLen(parts);let y=L/2;const st=parts.map(p=>{const h=PT[p].h,o={top:y,bot:y-h,mid:y-h/2,w:PT[p].w||0};y-=h;return o});
  const sd=(side||[]).map(s=>{const H=st[s.host]||st[st.length-1]||{top:0,bot:0,w:2},P=sideP(s);const ax=H.top-(H.top-H.bot)*clamp(s.f,0,1);return{ax,off:(H.w||2)/2,P,s}});return{L,st,sd}}
function craftMass(parts,fuel,side,sfuel){let m=0,mx=0;const lay=layout(parts,side);parts.forEach((p,i)=>{const mm=PT[p].m+(fuel?fuel[i]:(PT[p].fuel||0));m+=mm;mx+=mm*lay.st[i].mid});
  (side||[]).forEach((s,i)=>{const P=sideP(s),mm=(P.m+(sfuel?sfuel[i]:(P.fuel||0)))*(s.sym||1);m+=mm;mx+=mm*lay.sd[i].ax});return{m,com:m?mx/m:0,lay}}
function surfaces(r){const out=[];const lay=layout(r.parts,r.side);(r.side||[]).forEach((s,i)=>{const P=sideP(s);if(P.k==='wing'||P.k==='tail')out.push({A:P.area*(s.sym||1)/2*2,ax:lay.sd[i].ax,tail:P.k==='tail'})});return out}
const hasGear=r=>(r.side||[]).some(s=>sideP(s).k==='gear');
function gearDepth(r){return Math.max(1,...r.parts.map(p=>PT[p].w||0))/2+1.4}
/* ---------- side parts in the existing rocket sums ---------- */
function sideOnBottom(r){const b=new Set(bottomSec(r));return(r.side||[]).map((s,i)=>i).filter(i=>b.has(r.side[i].host))}
(()=>{const oM=rMass;rMass=r=>oM(r)+(r.side||[]).reduce((t,s,i)=>t+(sideP(s).m+((r.sfuel||[])[i]||0))*(s.sym||1),0)})();
(()=>{const oT=PT_thrust;PT_thrust=r=>oT(r)+bottomSec(r).reduce((t,i)=>t+(PT[r.parts[i]].k==='jet'?PT[r.parts[i]].thr:0),0)+sideOnBottom(r).reduce((t,i)=>{const P=sideP(r.side[i]);return t+((P.k==='srb'||P.k==='jet'||P.k==='eng')?P.thr*(r.side[i].sym||1):0)},0)})();
// any part can go on the side. Side fuel tanks feed the stage they hang on (fuel lines top up its tanks);
// side engines push using that stage's fuel; side solid boosters burn their own and drop off when empty.
function crossfeed(r){if(!r.side||!r.side.length)return;if(!r.sfuel)r.sfuel=r.side.map(s=>sideP(s).fuel||0);const bs=bottomSec(r).filter(i=>PT[r.parts[i]].k==='tank');if(!bs.length)return;
  for(const i of sideOnBottom(r)){if(sideP(r.side[i]).k!=='tank'||r.sfuel[i]<=0)continue;const n=r.side[i].sym||1;for(const j of bs){const room=(PT[r.parts[j]].fuel||0)-r.fuel[j];if(room<=0)continue;const mv=Math.min(room,r.sfuel[i]*n);r.fuel[j]+=mv;r.sfuel[i]-=mv/n;if(r.sfuel[i]<=1e-9){r.sfuel[i]=0;break}}}}
(()=>{const oL=liquid;liquid=r=>{let f=oL(r);if(r.side&&r.side.length&&bottomSec(r).some(i=>PT[r.parts[i]].k==='tank'))for(const i of sideOnBottom(r))if(sideP(r.side[i]).k==='tank')f+=((r.sfuel||[])[i]||0)*(r.side[i].sym||1);return f}})();

function jetFactor(den,mach){if(den<0.02)return 0;return clamp(den/1.2,0,1.2)**0.7*(mach<1.4?1+mach*0.45:Math.max(0,1.63-(mach-1.4)*0.9))}
(()=>{const oN=thrustNow;thrustNow=(r,dt,alt,b)=>{crossfeed(r);let F=oN(r,dt,alt,b);if(!r.lit||r.dead)return F;const den=rho(b,alt),air=BODIES[b].kind==='terra';
  // engines mounted on the side
  {const se=sideOnBottom(r).filter(i=>sideP(r.side[i]).k==='eng');if(se.length&&r.thr>0){const fl=liquid(r);if(fl>0){const p=clamp(den/1.2,0,1);for(const i of se){const P=sideP(r.side[i]),n=r.side[i].sym||1,isp=lerp(P.isp[1],P.isp[0],p);F+=P.thr*n*r.thr*isp/P.isp[0]*(r.spool??1);let need=P.thr*n*r.thr/(P.isp[0]*G0)*dt;for(const ii of bottomSec(r)){if(PT[r.parts[ii]].k!=='tank'||need<=0)continue;const take=Math.min(r.fuel[ii],need);r.fuel[ii]-=take;need-=take}}crossfeed(r)}}}
  // jets in the stack (back of a plane) and on the wings: need air with oxygen (only Terra's)
  const jets=[];bottomSec(r).forEach(i=>{const P=PT[r.parts[i]];if(P.k==='jet')jets.push({thr:P.thr,isp:P.isp[0],P})});sideOnBottom(r).forEach(i=>{const P=sideP(r.side[i]);if(P.k==='jet')jets.push({thr:P.thr*(r.side[i].sym||1),isp:P.isp[0],P,n:r.side[i].sym||1})});
  r.abOn=false;if(jets.length)n1Tick(r,dt,air&&liquid(r)>0);
  if(jets.length&&r.thr>0&&air){const fl=liquid(r);if(fl>0){for(const j of jets){const e=jetEff(r,j,den,alt),f=j.thr*e.f,md=f/(e.isp*G0)*dt;let need=md;for(const ii of bottomSec(r)){if(PT[r.parts[ii]].k!=='tank'||need<=0)continue;const take=Math.min(r.fuel[ii],need*r.fuel[ii]/fl+1e-9);r.fuel[ii]-=take;need-=take}F+=f}}}
  // side boosters burn their own fuel
  if(!r.sfuel)r.sfuel=(r.side||[]).map(s=>sideP(s).fuel||0);sideOnBottom(r).forEach(i=>{const s=r.side[i],P=sideP(s);if(P.k!=='srb'||r.sfuel[i]<=0)return;const p=clamp(den/1.2,0,1),isp=lerp(P.isp[1],P.isp[0],p);r.sfuel[i]=Math.max(0,r.sfuel[i]-P.thr/(P.isp[0]*G0)*dt);F+=P.thr*(s.sym||1)*isp/P.isp[0]});return F}})();
// staging: empty side boosters drop off first, then whole stages as before
(()=>{const oS=stage;stage=r=>{if(!r||r.dead)return;if(r.lit&&r.side&&r.side.length){const idx=sideOnBottom(r).filter(i=>sideP(r.side[i]).k==='srb');if(idx.length){const lay=layout(r.parts,r.side),d=[Math.cos(r.a),Math.sin(r.a)];
      for(const i of idx){const s=r.side[i];DEB.push({parts:[sideP(s).ref||s.id],fuel:[r.sfuel[i]||0],x:r.x+d[0]*lay.sd[i].ax,y:r.y+d[1]*lay.sd[i].ax,vx:r.vx-d[1]*4,vy:r.vy+d[0]*4,a:r.a,om:rr(-0.3,0.3),age:0})}
      r.side=r.side.filter((s,i)=>!idx.includes(i));r.sfuel=r.sfuel.filter((f,i)=>!idx.includes(i));r.staged++;callout('Boosters away!',r.x,r.y,'#ffd23a');ev('stage');ev('boosters');chEv('stage',{});return}}
  const before=r.parts.length;oS(r);if(r.parts.length<before&&r.side){const keep=r.parts.length;const k2=r.side.map((s,i)=>s.host<keep);r.sfuel=(r.sfuel||[]).filter((f,i)=>k2[i]);r.side=r.side.filter((s,i)=>k2[i])}}})();
// the builder's numbers include side parts
(()=>{const oSt=stats;stats=(parts,fuelArr,side)=>{const out=oSt(parts,fuelArr);side=side||(parts===DESIGN?DSIDE:[]);const sec=sections(parts);
  out.forEach(o=>{const idxs=new Set(sec[o.k]);for(const i of idxs)if(PT[parts[i]].k==='jet')o.thr+=PT[parts[i]].thr;let addM=0;for(const s of side){const P=sideP(s);const inSec=idxs.has(s.host);const aboveSec=sec.findIndex(x=>x.includes(s.host))<o.k;if(inSec||aboveSec)addM+=(P.m+(P.fuel||0))*(s.sym||1);if(inSec&&P.k==='srb'){o.thr+=P.thr*(s.sym||1)}if(inSec&&P.k==='jet')o.thr+=P.thr*(s.sym||1);if(inSec&&P.k==='eng')o.thr+=P.thr*(s.sym||1)}
    // boosters: rough extra speed from their own fuel
    const st=side.filter(s=>idxs.has(s.host)&&sideP(s).k==='tank'),tf=st.reduce((t,s)=>t+(sideP(s).fuel||0)*(s.sym||1),0);if(tf>0&&o.thr>0){const mE=o.mass+addM;o.dv+=300*G0*Math.log(mE/(mE-tf))}
    const bs=side.filter(s=>idxs.has(s.host)&&sideP(s).k==='srb');const bf=bs.reduce((t,s)=>t+sideP(s).fuel*(s.sym||1),0);const m0=o.mass+addM;o.dv+=bf>0?215*G0*Math.log(m0/(m0-bf)):0;o.mass=m0;o.twr=o.thr/(o.mass*9.81)});return out}})();
/* ---------- wings make lift; tails keep the nose pointing forward ---------- */
function liftForces(r,den,vrx,vry,vs,dt,m){const S0=surfaces(r);if(!S0.length||den<=0||vs<1)return null;const va=Math.atan2(vry,vrx),aoa=Math.atan2(Math.sin(r.a-va),Math.cos(r.a-va)),q=0.5*den*vs*vs,nx=-Math.sin(va),ny=Math.cos(va),d=[Math.cos(r.a),Math.sin(r.a)];
  const cm=craftMass(r.parts,r.fuel,r.side,r.sfuel),stall=0.3;let Lx=0,Ly=0,Dm=0,tau=0,damp=0,area=0;
  for(const s of S0){// wings are set at a small angle (like real planes), so they lift even with the nose level and the plane glides
    const ai=aoa+(s.tail?-0.07:0.025)*(r.inv?-1:1),a=Math.abs(ai)<=stall?ai:Math.sign(ai)*stall*Math.max(0.25,1-(Math.abs(ai)-stall)*1.6);const cl=5.2*a*((r.onWheels||S.t-(r.whT||-99)<2.5)?0.25:1),L=q*s.A*cl/1000,arm=s.ax-cm.com;Lx+=L*nx;Ly+=L*ny;Dm+=q*s.A*(0.012+0.05*cl*cl)/1000;
    // turning effect of this surface about the centre of mass (2D cross product of arm×force)
    tau+=arm*(d[0]*L*ny-d[1]*L*nx);damp+=q*s.A*5.2*arm*arm/Math.max(vs,1)/1000;area+=s.A}
  const I=Math.max(1,cm.m*(cm.lay.L*cm.lay.L/12+4));return{area,ax:Lx/m,ay:Ly/m,drag:Dm/m,alpha:(tau)/I,damp:damp/I,aoa,stalled:Math.abs(aoa)>stall,ctrl:q*area*0.35/1000/I*Math.max(2,cm.lay.L*0.35)}}
/* ---------- wheels: roll along the ground, brake with B ---------- */
function wheels(r,dt){if(!hasGear(r)||r.dead)return;const t=S.t+dt,q=rel(r,t),B0=BODIES[q.b],rr0=Math.hypot(q.dx,q.dy,q.dz||0),ux=q.dx/rr0,uy=q.dy/rr0,d=[Math.cos(r.a),Math.sin(r.a)],dn=[-Math.sin(r.a),Math.cos(r.a)];
  let facing=-(dn[0]*ux+dn[1]*uy)*(r.inv?-1:1);const gd=gearDepth(r);{const hc=rr0-B0.R-groundH(q.b,Math.atan2(q.dy,q.dx),t);if(facing<-0.4&&hc<120&&hc>-1){r.inv=!r.inv;facing=-facing;callout('Rolled upright for landing',r.x,r.y,'#8fc6ff')}}const cont=rr0-B0.R-groundH(q.b,Math.atan2(q.dy,q.dx),t)-gd*Math.max(0.2,facing);r.onWheels=false;const _sv=airVel(q.b,q.dx,q.dy),_vr=(q.vx-_sv[0])*ux+(q.vy-_sv[1])*uy;if((cont>0.05&&!(cont<4&&S.t-(r.whT||-99)<0.6&&_vr<0.8))||facing<0.5)return;
  const sv=airVel(q.b,q.dx,q.dy),rvx=q.vx-sv[0],rvy=q.vy-sv[1],vr=rvx*ux+rvy*uy;if(vr<(S.t-(r.whT||-99)<4?-18:-9)&&r.maxAlt>30){boom(r,`slammed into the ground at ${Math.round(-vr)} m/s`);return}
  const fix=-cont;r.x+=ux*fix;r.y+=uy*fix;if(vr<0){r.vx-=ux*vr;r.vy-=uy*vr}
  const tx=-uy,ty=ux,vt=(r.vx-sv[0]-(q.vx-rvx))*0+(rvx*tx+rvy*ty),dec=(0.12+(DRAG.keys.has('b')||DRAG.padB?4:0))*dt;const nv=Math.sign(vt)*Math.max(0,Math.abs(vt)-dec);r.vx+=tx*(nv-vt);r.vy+=ty*(nv-vt);
  const up=d[0]*ux+d[1]*uy;if(up<-0.01){const hor=Math.atan2(ty,tx),alt2=hor+Math.PI;r.a=Math.cos(r.a-hor)>0?hor:alt2;r.om=Math.max(0,r.om*0)}r.onWheels=true;r.wheelB=q.b;r.whT=S.t;
  const spd=Math.hypot(rvx,rvy);if(spd<0.6&&r.maxAlt>200&&!r.parked){r.parked=1;callout(`Landed on ${B0.nm}!`,r.x,r.y,'#8fe39a');toast(`Wheels down and stopped on ${B0.nm}. ${q.b===0?'Press Recover to bring it home.':''}`,6000);ev('land'+q.b);ev('planeLand');if(r.maxAlt>B0.atm&&q.b===0)ev('returned');chEv('land',{b:q.b,v:spd})}if(spd>3)r.parked=0}
/* ---------- the hangar: a top-down picture of your craft. Tap to place parts, drag to move them ---------- */
let PLACING=null,SIDESEL=-1,SYM2=true,EDRAG=null;
const ECOL={pod:'#e8e9ee',chute:'#e07a32',cone:'#f0f0f3',shield:'#6b4a32',dec:'#e8c447',tank:'#d9dbe2',eng:'#7d818c',srb:'#f2f2f2',sci:'#d4a64a',jet:'#5b6070',wing:'#9fb3d6',tail:'#c94a3f',gear:'#2b2d33',fins:'#c94a3f',legs:'#9aa0ad'};
function edGeom(){const cv=$('edit');if(!cv)return null;const W0=cv.clientWidth||300,H0=cv.clientHeight||340;const lay=layout(DESIGN,DSIDE);const span=Math.max(3,...DSIDE.map(s=>{const P=sideP(s);return(P.span||P.w||2)+(lay.st[s.host]?lay.st[s.host].w/2:1)}),...DESIGN.map(p=>(PT[p].w||1)/2+((PT[p].k==='fins'||PT[p].k==='legs')?2:0)));
  const sc=Math.min(22,(H0-40)/Math.max(lay.L,4),(W0-24)/(span*2+0.5));return{cv,W0,H0,lay,sc,cx:W0/2,top:20+((H0-40)-lay.L*sc)/2}}
const edY=(g,ax)=>g.top+(g.lay.L/2-ax)*g.sc;
function edSideShape(g,s,i,side){const P=sideP(s),ax=g.lay.sd[i].ax,y=edY(g,ax),off=g.lay.sd[i].off,sc=g.sc,x0=g.cx+side*off*sc;
  if(P.k==='wing'||P.k==='tail'){const sp=P.span*sc,ch=P.chord*sc;return{kind:'poly',pts:[[x0,y-ch*0.5],[x0+side*sp,y+ch*0.15],[x0+side*sp,y+ch*0.5],[x0,y+ch*0.5]],cx:x0+side*sp*0.45,cy:y}}
  if(P.k==='gear')return{kind:'gear',cx:g.cx,cy:y,r:Math.max(4,0.6*sc)};
  const w=(P.w||1.5)*sc,h=(P.h||2)*sc,cx=P.k==='jet'&&s.id==='wjet'?x0+side*(2.6*sc):x0+side*w/2;return{kind:'rect',x:cx-w/2,y,w,h,cx,cy:y+h/2}}
function drawEditor(){const g=edGeom();if(!g)return;const {cv,W0,H0,lay,sc,cx}=g;const c=cv.getContext('2d');const dpr=DPR;if(cv.width!==Math.round(W0*dpr)){cv.width=Math.round(W0*dpr);cv.height=Math.round(H0*dpr)}c.setTransform(dpr,0,0,dpr,0,0);
  c.fillStyle='#0b1020';c.fillRect(0,0,W0,H0);c.strokeStyle='rgba(140,170,255,.08)';c.lineWidth=1;for(let x=cx%20;x<W0;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,H0);c.stroke()}for(let y=0;y<H0;y+=20){c.beginPath();c.moveTo(0,y);c.lineTo(W0,y);c.stroke()}
  c.fillStyle='#8f9bb8';c.font='600 10px "IBM Plex Mono",monospace';c.textAlign='center';c.fillText(DPLANE?'NOSE ▲  (plane, seen from above)':'TOP ▲  (rocket, seen from the side)',cx,12);
  // side parts behind the stack
  DSIDE.forEach((s,i)=>{for(const side of (s.sym===2||sideP(s).k==='wing'||sideP(s).k==='tail')&&sideP(s).k!=='gear'?[1,-1]:[1]){const sh=edSideShape(g,s,i,side);c.fillStyle=ECOL[sideP(s).k]||'#aaa';c.strokeStyle=i===SIDESEL?'#ffe14a':'rgba(0,0,0,.6)';c.lineWidth=i===SIDESEL?2.5:1;
    if(sh.kind==='poly'){c.beginPath();sh.pts.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke()}else if(sh.kind==='rect'){c.beginPath();c.roundRect(sh.x,sh.y,sh.w,sh.h,Math.min(sh.w,sh.h)*0.3);c.fill();c.stroke()}}});
  lay.st.forEach((o,i)=>{const P=PT[DESIGN[i]];if(!P.h)return;const w=(P.w||2)*sc,y=edY(g,o.top),h=P.h*sc;c.fillStyle=ECOL[P.k]||'#ccc';c.strokeStyle=i===SELI?'#ffe14a':'rgba(0,0,0,.6)';c.lineWidth=i===SELI?2.5:1;c.beginPath();
    if(P.k==='pod'||P.k==='cone'){c.moveTo(cx-w*0.18,y);c.lineTo(cx+w*0.18,y);c.lineTo(cx+w/2,y+h);c.lineTo(cx-w/2,y+h);c.closePath()}else if(P.k==='eng'||P.k==='jet'){c.moveTo(cx-w*0.3,y);c.lineTo(cx+w*0.3,y);c.lineTo(cx+w/2,y+h);c.lineTo(cx-w/2,y+h);c.closePath()}else c.rect(cx-w/2,y,w,Math.max(2,h));c.fill();c.stroke()});
  DSIDE.forEach((s,i)=>{if(sideP(s).k!=='gear')return;const sh=edSideShape(g,s,i,1);c.fillStyle='#2b2d33';c.strokeStyle=i===SIDESEL?'#ffe14a':'#ddd';c.lineWidth=2;c.beginPath();c.arc(sh.cx,sh.cy,sh.r,0,7);c.fill();c.stroke()});
  DESIGN.forEach((p,i)=>{const P=PT[p];if(P.k!=='fins'&&P.k!=='legs'||i===0)return;const o=lay.st[i-1],w=(o.w||2)*sc,y=edY(g,o.bot);c.fillStyle=ECOL[P.k];for(const sd of [1,-1]){c.beginPath();c.moveTo(cx+sd*w/2,y-1.6*sc);c.lineTo(cx+sd*(w/2+1.5*sc),y+0.4*sc);c.lineTo(cx+sd*w/2,y);c.closePath();c.fill()}});
  // centre of mass (yellow) and centre of lift (blue)
  const cm=craftMass(DESIGN,null,DSIDE,null),S0=DSIDE.map((s,i)=>({P:sideP(s),ax:lay.sd[i].ax,s})).filter(o=>o.P.k==='wing'||o.P.k==='tail');const mark=(ax,col,lab)=>{const y=edY(g,ax);c.strokeStyle=col;c.fillStyle=col;c.lineWidth=2;c.beginPath();c.arc(cx+Math.max(30,W0*0.32),y,7,0,7);c.stroke();c.beginPath();c.moveTo(cx+Math.max(30,W0*0.32),y-7);c.arc(cx+Math.max(30,W0*0.32),y,7,-Math.PI/2,0);c.lineTo(cx+Math.max(30,W0*0.32),y);c.fill();c.font='600 10px "IBM Plex Mono",monospace';c.textAlign='left';c.fillText(lab,cx+Math.max(30,W0*0.32)+11,y+3)};
  mark(cm.com,'#ffd23a','mass');if(S0.length){const A=S0.reduce((t,o)=>t+o.P.area,0),col=S0.reduce((t,o)=>t+o.P.area*o.ax,0)/A;mark(col,'#5ad2ff','lift');c.textAlign='center';c.font='600 11px "IBM Plex Mono",monospace';c.fillStyle=cm.com>col?'#8fe39a':'#ff9a7a';c.fillText(cm.com>col?'Balanced: mass is ahead of lift ✓':'Unstable: move wings back or weight forward',cx,H0-6)}
  if(PLACING){c.fillStyle='rgba(255,225,74,.9)';c.textAlign='center';c.font='600 11px "IBM Plex Mono",monospace';c.fillText('Tap where the '+PT[PLACING].nm.toLowerCase()+' goes',cx,H0-20)}}
function edPick(g,x,y){for(let i=DSIDE.length-1;i>=0;i--){for(const side of [1,-1]){const sh=edSideShape(g,DSIDE[i],i,side);if(Math.hypot(x-sh.cx,y-sh.cy)<Math.max(14,(sh.r||0)+6))return{side:i}}}
  for(let i=0;i<DESIGN.length;i++){const o=g.lay.st[i],P=PT[DESIGN[i]];if(!P.h)continue;const y0=edY(g,o.top),y1=edY(g,o.bot);if(y>=y0-2&&y<=y1+2&&Math.abs(x-g.cx)<=(P.w||2)*g.sc/2+10)return{stack:i}}return null}
function edHost(g,y){let best=0,bd=1e9;g.lay.st.forEach((o,i)=>{if(!PT[DESIGN[i]].h)return;const y0=edY(g,o.top),y1=edY(g,o.bot),d=y<y0?y0-y:y>y1?y-y1:0;if(d<bd){bd=d;best=i}});const o=g.lay.st[best],y0=edY(g,o.top),y1=edY(g,o.bot);return{host:best,f:clamp((y-y0)/Math.max(1,y1-y0),0,1)}}
function initEditor(){const cv=$('edit');if(!cv)return;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('pointerdown',e=>{const g=edGeom();if(!g)return;const [x,y]=pos(e);e.preventDefault();
    if(PLACING){const h=edHost(g,y),P=PT[PLACING];DSIDE.push({id:PLACING,host:h.host,f:h.f,sym:P.k==='gear'?1:(P.sym===2&&SYM2?2:P.sym||1)});SIDESEL=DSIDE.length-1;toast(P.nm+' attached. Drag it to move, or Remove selected part.');PLACING=null;ev('placed');chEv('place',{id:DSIDE[SIDESEL].id});syncPanel();drawEditor();return}
    const hit=edPick(g,x,y);if(hit&&hit.side!=null){SIDESEL=hit.side;SELI=-1;EDRAG={i:hit.side,id:e.pointerId};cv.setPointerCapture(e.pointerId)}else if(hit&&hit.stack!=null){EDRAG={stack:hit.stack,id:e.pointerId,y0:y,moved:false,was:SELI};SELI=hit.stack;SIDESEL=-1;cv.setPointerCapture(e.pointerId)}else{SELI=-1;SIDESEL=-1}syncPanel();drawEditor()});
  cv.addEventListener('pointermove',e=>{if(!EDRAG||EDRAG.id!==e.pointerId)return;const g=edGeom(),[x,y]=pos(e),h=edHost(g,y);
    // dragging a part of the stack up or down moves it there
    if(EDRAG.stack!=null){if(Math.abs(y-EDRAG.y0)>6)EDRAG.moved=true;if(!EDRAG.moved)return;let i=EDRAG.stack;const tgt=h.host;while(i!==tgt){const j=i+(tgt>i?1:-1);edStackChanged('swap',i,j);[DESIGN[i],DESIGN[j]]=[DESIGN[j],DESIGN[i]];i=j}if(EDRAG.stack!==i){EDRAG.stack=i;SELI=i;ev('moved');drawEditor()}return}const s=DSIDE[EDRAG.i];if(s){s.host=h.host;s.f=h.f;ev('moved');drawEditor()}});
  const up=e=>{if(EDRAG&&EDRAG.id===e.pointerId){if(EDRAG.stack!=null&&!EDRAG.moved)SELI=EDRAG.was===EDRAG.stack?-1:EDRAG.stack;else if(EDRAG.stack!=null){camPad();toast(PT[DESIGN[EDRAG.stack]].nm+' moved')}EDRAG=null;LASTSYNC='';syncPanel()}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  addEventListener('resize',()=>setTimeout(drawEditor,50));
  // drag parts from the list straight onto the picture, exactly where you want them
  let PD=null;const ghost=document.createElement('div');ghost.className='pdrag';ghost.hidden=true;document.body.appendChild(ghost);
  addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#parts [data-add]');if(!b||b.disabled)return;PD={id:b.dataset.add,x:e.clientX,y:e.clientY,on:false,pid:e.pointerId}},true);
  addEventListener('pointermove',e=>{if(!PD||e.pointerId!==PD.pid)return;if(!PD.on&&Math.hypot(e.clientX-PD.x,e.clientY-PD.y)>8){PD.on=true;ghost.textContent=PT[PD.id].nm;ghost.hidden=false}if(PD.on){e.preventDefault();ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';PD.cy=e.clientY;if(!PD.tm)PD.tm=setInterval(()=>{if(!PD||!PD.on)return;let sc=$('parts').parentElement;while(sc&&sc!==document.body&&!(sc.scrollHeight>sc.clientHeight+4&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;if(!sc||sc===document.body)return;const r=sc.getBoundingClientRect();if(PD.cy<r.top+90)sc.scrollTop-=Math.max(6,(r.top+90-PD.cy)*0.5);else if(PD.cy>r.bottom-60)sc.scrollTop+=12},30)}},{passive:false});
  addEventListener('pointerup',e=>{if(!PD||e.pointerId!==PD.pid)return;const d=PD;PD=null;if(d.tm)clearInterval(d.tm);ghost.hidden=true;if(!d.on)return;window.__noAdd=Date.now();const r=cv.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return toast('Drop the part onto the rocket picture');
    const g=edGeom();if(!g)return;const y=e.clientY-r.top,x=e.clientX-r.left,P=PT[d.id],hh=edHost(g,y),hw=((PT[DESIGN[hh.host]]||{}).w||2.4)/2*g.sc,beside=DESIGN.length&&Math.abs(x-g.cx)>hw+10&&P.k!=='dec';if(P.side||beside){const h=edHost(g,y);DSIDE.push({id:d.id,host:h.host,f:h.f,sym:P.k==='gear'?1:P.side?(P.sym===2&&SYM2?2:P.sym||1):(SYM2?2:1)});SIDESEL=DSIDE.length-1;ev('placed');ev('sidemount');chEv('place',{id:d.id})}
    else{if(DESIGN.length>=40)return toast('That is enough parts!');let idx=DESIGN.length;if(DESIGN.length){const h=edHost(g,y);idx=h.f<0.5?h.host:h.host+1}edStackChanged('insert',idx);DESIGN.splice(idx,0,d.id);SELI=idx;ev('add');chEv('add',{id:d.id})}
    toast(P.nm+' added where you dropped it');camPad();LASTSYNC='';syncPanel()});
}
function edStackChanged(kind,i,j){// keep side parts on the right host when the stack changes
  if(kind==='insert'){for(const s of DSIDE)if(s.host>=i)s.host++}else if(kind==='remove'){DSIDE=DSIDE.filter(s=>s.host!==i);for(const s of DSIDE)if(s.host>i)s.host--}else if(kind==='swap'){for(const s of DSIDE){if(s.host===i)s.host=j;else if(s.host===j)s.host=i}}SIDESEL=-1}
/* ================= Aviation: real engines, real wings, a cockpit display ================= */
Object.assign(PT,{
 cockpit2:{nm:'Airliner flight deck (2 crew)',k:'pod',m:2.6,h:4.6,w:3.4,crew:2,trq:40,plane:1},
 fuseW:{nm:'Airliner fuselage (cabin and fuel)',k:'tank',m:3.4,fuel:9,h:12,w:3.4,plane:1},
 abjet:{nm:'Afterburning jet (fighter; full throttle lights the afterburner)',k:'jet',jt:'ab',m:1.8,thr:80,ab:1.6,isp:[4000,4000],h:3.2,w:1.6,plane:1},
 wfan:{nm:'Turbofans (pair, airliner)',k:'jet',jt:'fan',m:2.4,thr:85,isp:[6500,6500],h:3.6,w:2.4,side:1,sym:2},
 prop:{nm:'Turboprops (pair, propellers)',k:'jet',jt:'prop',m:0.9,thr:30,pw:2400,isp:[9000,9000],h:2.4,w:1.2,side:1,sym:2},
 swept:{nm:'Swept wing (pair, airliner)',k:'wing',m:2.4,side:1,span:13,chord:6,area:50,sym:2,sweep:0.55,taper:0.3},
 delta:{nm:'Delta wing (pair, supersonic)',k:'wing',m:1.3,side:1,span:4.6,chord:8.5,area:32,sym:2,sweep:0.96,taper:0.1},
 sail:{nm:'Long straight wing (pair, gliders and props)',k:'wing',m:0.4,side:1,span:9,chord:1.6,area:13,sym:2,sweep:0,taper:0.5},
 tailB:{nm:'Big tail (airliner)',k:'tail',m:0.5,side:1,span:4.6,chord:2.8,area:11,sym:2,sweep:0.5,taper:0.4},
});
Object.assign(COST,{cockpit2:14000,fuseW:4200,abjet:30000,wfan:26000,prop:9000,swept:6000,delta:7000,sail:1800,tailB:1800});
TECH.splice(2,0,{id:'tJ',nm:'Jet age (airliners, fighters, props)',cost:30,parts:['cockpit2','fuseW','abjet','wfan','prop','swept','delta','sail','tailB']});
Object.assign(PRESETS,{
 freighter:{nm:'Cargo plane (twin turbofan freighter)',plane:1,parts:['cockpit2','fuseW','cargo'],side:[{id:'swept',host:1,f:0.72,sym:2},{id:'wfan',host:1,f:0.62,sym:2},{id:'tailB',host:2,f:0.9,sym:2},{id:'gear',host:0,f:0.6,sym:1},{id:'gear',host:2,f:0.08,sym:1}]},
 airliner:{nm:'Airliner (twin turbofan)',plane:1,parts:['cockpit2','fuseW','fuseW'],side:[{id:'swept',host:1,f:0.72,sym:2},{id:'wfan',host:1,f:0.62,sym:2},{id:'tailB',host:2,f:0.9,sym:2},{id:'gear',host:0,f:0.6,sym:1},{id:'gear',host:2,f:0.05,sym:1}]},
 fighter:{nm:'Fighter jet (afterburner, Mach 2)',plane:1,parts:['cockpit','fuse','fuseL','abjet'],side:[{id:'delta',host:2,f:0.55,sym:2},{id:'tail',host:3,f:0.45,sym:2},{id:'gear',host:1,f:0.3,sym:1},{id:'gear',host:2,f:0.95,sym:1}]},
 turboprop:{nm:'Turboprop (short runways)',plane:1,parts:['cockpit','fuseL','fuse'],side:[{id:'sail',host:1,f:0.45,sym:2},{id:'prop',host:1,f:0.3,sym:2},{id:'tail',host:2,f:0.85,sym:2},{id:'gear',host:0,f:0.5,sym:1},{id:'gear',host:1,f:0.75,sym:1}]},
});
for(const k of ['wing','bigwing'])PT[k].taper=0.6;PT.tail.taper=0.6;PT.tail.sweep=0.35;
const wingAR=P=>2*P.span*P.span/P.area;
// lift-curve slope (per radian) of a finite, swept wing (Helmbold / DATCOM), and the supersonic limit 4/sqrt(M^2-1)
function liftSlope(ar,sw,M){if(M<0.9){const b2=1-M*M,t=Math.tan(sw);return 2*Math.PI*ar/(2+Math.sqrt(4+ar*ar*b2*(1+t*t/b2)))}const sub=liftSlope(ar,sw,0.89);return M>1.05?Math.min(sub,4/Math.sqrt(M*M-1)):sub}
// wave drag: rises sharply past the critical Mach number (later for swept wings), peaks near Mach 1, then eases off
function waveCd(M,sw){const c=Math.cos(sw),mc=Math.min(0.93,0.7/Math.sqrt(c)),pk=0.04*c*c+0.012;if(M<=mc)return 0;if(M<1.05)return pk*((M-mc)/(1.05-mc))**2.2;return pk*0.32/Math.sqrt(M*M-1)}
surfaces=function(r){const out=[];const lay=layout(r.parts,r.side);(r.side||[]).forEach((s,i)=>{const P=sideP(s);if(P.k==='wing'||P.k==='tail')out.push({A:P.area*(s.sym||1),ax:lay.sd[i].ax,tail:P.k==='tail',P,off:lay.sd[i].off})});return out};
function gLimits(r){const has2=id=>r.parts.includes(id)||(r.side||[]).some(s=>s.id===id);return has2('cockpit2')||has2('wfan')?[2.5,4.6]:has2('abjet')?[9,13.5]:[6,10]}
liftForces=function(r,den,vrx,vry,vs,dt,m){const S0=surfaces(r);if(!S0.length||den<=0||vs<1)return null;const va=Math.atan2(vry,vrx),aoa=Math.atan2(Math.sin(r.a-va),Math.cos(r.a-va)),q=0.5*den*vs*vs,nx=-Math.sin(va),ny=Math.cos(va),d=[Math.cos(r.a),Math.sin(r.a)],M=r.mach||0;
  // sg turns the sim's sign convention into the usual one: alpha > 0 = nose above the airflow, lift > 0 = toward the canopy
  const sg=r.inv?1:-1,al=sg*aoa+planeGust(r,vs,dt),cm=craftMass(r.parts,r.fuel,r.side,r.sfuel),fl=(r.flap||0)/3,gnd=r.onWheels||S.t-(r.whT||-99)<2.5,spoil=r.spoil||(gnd&&r.thr<0.5&&r.maxAlt>30);
  if(S.t-(r._raT||-9)>0.2||dt>0.2){try{r._ra=radarAlt(r)}catch(e){r._ra=1e4}r._raT=S.t}const h=Math.max(0.5,r._ra||1e4);
  const span=Math.max(4,...S0.filter(s=>!s.tail).map(s=>2*(s.P.span+s.off)));const ge=(16*h/span)**2,phi=ge/(1+ge);
  let Lx=0,Ly=0,Dm=0,tau=0,damp=0,area=0,stalled=false,warn=false,Lt=0,clW=0;
  for(const s of S0){const P=s.P,sw=P.sweep||0,ar=wingAR(P),cla=s.tail?5.2*liftSlope(ar,sw,M)/liftSlope(ar,sw,0):liftSlope(ar,sw,M);
    const ai=al+(s.tail?-0.02:0.035),fw=s.tail?0:fl,aSt=(s.tail?0.32:0.25+0.22*Math.sin(Math.abs(sw)))-0.035*fw,dcl=s.tail?0:fw*0.95*Math.cos(sw);
    let cl,cdp=0.0075+waveCd(M,sw)+fw*0.04;if(Math.abs(ai)<=aSt){cl=cla*ai+dcl;if(!s.tail&&ai>aSt-0.04)warn=true}else{const ex=Math.abs(ai)-aSt;cl=Math.sign(ai)*cla*aSt*Math.max(0.5,1-ex*1.6)+dcl*0.4;cdp+=1.1*Math.sin(ex)**2+0.05;if(!s.tail)stalled=warn=true}
    if(!s.tail&&spoil){cl*=0.35;cdp+=0.07}
    const cdi=cl*cl/(Math.PI*0.8*ar)*(s.tail?1:phi);let clc=sg*cl;
    if(s.tail&&r.elev){const cr=d[0]*ny-d[1]*nx,sgn=Math.sign((s.ax-cm.com)*cr)||1;clc+=clamp(r.elev,-1,1)*0.75*sgn;cdp+=Math.abs(r.elev)*0.02}
    const L=q*s.A*clc/1000,arm=s.ax-cm.com;Lx+=L*nx;Ly+=L*ny;Lt+=sg*L;Dm+=q*s.A*(cdp+cdi)/1000;if(!s.tail)clW=cl;
    tau+=arm*(d[0]*L*ny-d[1]*L*nx);damp+=q*s.A*cla*arm*arm/Math.max(vs,1)/1000;area+=s.A}
  const I=Math.max(1,cm.m*(cm.lay.L*cm.lay.L/12+4));r.stallWarn=warn&&!gnd;r.cl=clW;r.nz=Lt/m/9.81;r.alpha=al;
  // structure: wings bend, then break, if you pull too many g
  if(dt<0.2&&!gnd){const [gw,gb]=gLimits(r),n=Math.abs(r.nz);r.overG=n>gw;if(n>gb){r.ogT=(r.ogT||0)+dt;if(r.ogT>0.35){boom(r,`the wings broke: you pulled ${n.toFixed(1)} g (this plane is built for ${gw} g)`);return null}}else r.ogT=0}else r.overG=false;
  return{area,ax:Lx/m,ay:Ly/m,drag:Dm/m,alpha:tau/I,damp:damp/I,aoa,stalled,ctrl:q*area*0.35/1000/I*Math.max(2,cm.lay.L*0.35)}};
// engines spool up and down over a few seconds, like real turbines (N1 = fan speed)
function n1Tick(r,dt,run){const want=run&&r.thr>0?0.2+0.8*r.thr:0;if(r.n1==null||dt>0.5){r.n1=want;return}const up=want>r.n1,rate=up?0.1+0.22*r.n1:0.35;r.n1+=clamp(want-r.n1,-rate*dt,rate*dt)}
function jetEff(r,j,den,alt){const P=j.P||{},jt=P.jt||'jet',sg=clamp(den/1.225,0,1.3),M=r.mach||0,te=clamp(((r.n1??1)-0.2)/0.8,0,1);
  if(jt==='ab'){const ab=r.thr>0.97&&te>0.9;if(ab)r.abOn=true;const L=sg**0.7*(ab?(M<2.2?1+0.55*M:Math.max(0,2.21-(M-2.2)*1.6)):(M<2?1+0.25*M:Math.max(0,1.5-(M-2)*1.2)));return{f:ab?P.ab*L:te*L,isp:ab?j.isp/2.3:j.isp}}
  if(jt==='fan'){const L=sg**0.55*(M<0.95?1-0.4*M+0.12*M*M:Math.max(0,0.66-(M-0.95)*2));return{f:te*L,isp:j.isp/(1+0.5*M)}}
  if(jt==='prop'){const V=Math.max(25,M*soundSpeed(alt)),pl=Math.min(1,P.pw*0.85/(V*P.thr)),mf=M<0.62?1:Math.max(0,1-(M-0.62)*4);return{f:te*sg**0.75*pl*mf,isp:j.isp}}
  return{f:te*jetFactor(den,M),isp:j.isp}}
// touchdown: remember how hard the wheels hit (for the smooth-landing challenge and the cockpit display)
(()=>{const oW=wheels;wheels=(r,dt)=>{const was=r.onWheels;let vs=0;try{const q=rel(r,S.t),rr0=Math.hypot(q.dx,q.dy,q.dz||0),sv=airVel(q.b,q.dx,q.dy);vs=((q.vx-sv[0])*q.dx+(q.vy-sv[1])*q.dy)/rr0}catch(e){}oW(r,dt);if(r.onWheels&&!was&&r.maxAlt>30&&S.t-(r.whT0||-99)>3){r.tdVs=vs;r.whT0=S.t;const fpm=Math.round(-vs*196.85);if(typeof sayT==='function')sayT(`Touchdown: ${fpm} ft/min${fpm<120?' (butter!)':fpm<300?' (smooth)':fpm<600?' (firm)':' (hard)'}`,3500);ev('touchdown');if(-vs<1.5)ev('butter');chEv('touchdown',{vs:-vs})}if(!r.onWheels&&was)r.whT0=S.t}})();
const isPlane=r=>!!r&&(r.side||[]).some(s=>sideP(s).k==='wing');
/* ---------- cockpit display (primary flight display) ---------- */
const PFD={t:0};
function pfdData(){const r=R,q=rel(r,S.t),B0=BODIES[q.b],rr0=Math.hypot(q.dx,q.dy,q.dz||0),u=[q.dx/rr0,q.dy/rr0,(q.dz||0)/rr0],sv=airVel(q.b,q.dx,q.dy),v=[q.vx-sv[0],q.vy-sv[1],(q.vz||0)],vs=Math.hypot(...v)||1e-6,ce=Math.cos(r.el||0),dn=[Math.cos(r.a)*ce,Math.sin(r.a)*ce,Math.sin(r.el||0)];
  const alt=rr0-B0.R,den=rho(q.b,alt),vsp=v[0]*u[0]+v[1]*u[1]+v[2]*u[2];return{alt,ra:(()=>{try{return radarAlt(r)}catch(e){return alt}})(),den,ias:Math.sqrt(Math.max(0,den/1.225))*vs,tas:vs,M:r.mach||0,vsp,pitch:Math.asin(clamp(dn[0]*u[0]+dn[1]*u[1]+dn[2]*u[2],-1,1)),fpa:Math.asin(clamp(vsp/vs,-1,1)),aoa:r.alpha||0,b:q.b}}
function pfdDraw(){const el=$('pfd');const show=typeof flying==='function'&&flying()&&isPlane(R)&&!(typeof SITE!=='undefined'&&SITE.on)&&!(typeof GL!=='undefined'&&GL.mode==='map');if(!el){return}el.hidden=!show;if(!show)return;const D=pfdData(),cv=el.querySelector('canvas'),dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;if(!W)return;if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  const sm=W<260,HA=H-(sm?30:36),kt=1.94384,ft=3.28084,cx=W/2,cy=HA*0.52,ppd=HA/50;// pixels per degree of pitch
  // attitude: sky and ground split by the horizon
  const ph=D.pitch*57.3;c.save();c.beginPath();c.rect(56,0,W-112,HA);c.clip();c.fillStyle='#2f78c4';c.fillRect(0,0,W,H);const hy=cy+ph*ppd;c.fillStyle='#7a5530';c.fillRect(0,hy,W,H);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(0,hy);c.lineTo(W,hy);c.stroke();
  c.font='10px system-ui';c.fillStyle='#fff';c.textAlign='left';for(let p=-30;p<=30;p+=10){if(!p)continue;const y=hy-p*ppd,w=p%20?18:28;c.beginPath();c.moveTo(cx-w,y);c.lineTo(cx+w,y);c.stroke();c.fillText(Math.abs(p),cx+w+3,y+3)}
  // flight path marker: where the plane is actually going
  const fy=cy+(D.pitch-D.fpa)*57.3*ppd;c.strokeStyle='#3fe07a';c.lineWidth=2;c.beginPath();c.arc(cx,fy,5,0,7);c.moveTo(cx-13,fy);c.lineTo(cx-5,fy);c.moveTo(cx+5,fy);c.lineTo(cx+13,fy);c.moveTo(cx,fy-5);c.lineTo(cx,fy-10);c.stroke();
  // aircraft symbol
  c.strokeStyle='#ffd23a';c.lineWidth=3;c.beginPath();c.moveTo(cx-40,cy);c.lineTo(cx-14,cy);c.lineTo(cx-8,cy+6);c.moveTo(cx+40,cy);c.lineTo(cx+14,cy);c.lineTo(cx+8,cy+6);c.stroke();c.fillStyle='#ffd23a';c.fillRect(cx-2,cy-2,4,4);c.restore();
  // tapes: airspeed (knots) left, altitude (feet) right
  const tape=(x,val,step,lab,fmt,right)=>{c.fillStyle='rgba(20,24,32,.92)';c.fillRect(x,0,56,HA);c.save();c.beginPath();c.rect(x,0,56,HA);c.clip();c.fillStyle='#fff';c.strokeStyle='#fff';c.lineWidth=1;c.font='10px system-ui';c.textAlign=right?'left':'right';const pp=HA/6/step,base=Math.floor(val/step)*step;for(let k=-4;k<=4;k++){const vv=base+k*step,y=cy-(vv-val)*pp;if(vv<0&&!right)continue;c.beginPath();c.moveTo(right?x:x+56,y);c.lineTo(right?x+6:x+50,y);c.stroke();c.fillText(fmt(vv),right?x+9:x+47,y+3)}c.restore();
    c.fillStyle='#000';c.strokeStyle='#fff';c.fillRect(x+2,cy-10,52,20);c.strokeRect(x+2,cy-10,52,20);c.fillStyle='#fff';c.font='700 12px system-ui';c.textAlign='center';c.fillText(fmt(Math.round(val)),x+28,cy+4);c.font='9px system-ui';c.fillStyle='#9fb3d6';c.fillText(lab,x+28,11)};
  tape(0,D.ias*kt,20,'IAS kt',v=>String(Math.round(v)));tape(W-56,D.alt*ft,D.alt*ft>20000?1000:D.alt*ft>3000?500:100,'ALT ft',v=>Math.round(v)>=10000?(v/1000).toFixed(v%1000?1:0)+'k':String(Math.round(v)),true);
  // stall-speed band on the speed tape
  // bottom data strip
  const yb=HA;c.fillStyle='#0b0f16';c.fillRect(0,yb,W,H-yb);c.font=sm?'600 9px system-ui':'600 11px system-ui';c.textAlign='left';const n1=Math.round(((R.n1??0))*100),cells=[['M',D.M.toFixed(2)],['VS',`${Math.round(D.vsp*196.85)}${sm?'':' fpm'}`],['AoA',`${(D.aoa*57.3).toFixed(1)}°`],['G',(R.nz||1).toFixed(1)],['N1',`${n1}%`+(R.abOn?' AB':'')],['FLAP',String(R.flap||0)],[R.spoil?'SPLR':'',R.spoil?'UP':''],['RA',D.ra<760?`${Math.round(D.ra*ft)} ft`:''],['TURB',(R.turb||0)>1.6?'SEVERE':(R.turb||0)>0.8?'MOD':'']].filter(c2=>c2[0]&&c2[1]&&(!sm||['M','VS','G','N1','FLAP','AoA'].includes(c2[0])));
  const cw=W/Math.ceil(cells.length/2);cells.forEach((cc,i)=>{const x=(i%Math.ceil(cells.length/2))*cw+4,y=yb+(sm?12:14)+Math.floor(i/Math.ceil(cells.length/2))*(sm?13:15);c.fillStyle='#8fa3c0';c.fillText(cc[0],x,y);c.fillStyle=cc[0]==='N1'&&R.abOn?'#ff9a3a':'#fff';c.fillText(cc[1],x+(sm?22:30),y)});
  // warnings
  const tti=D.vsp<-2?D.ra/-D.vsp:99,wn=[];if(R.stallWarn)wn.push(['STALL','#ff3b3b']);if(R.overG)wn.push(['OVER-G','#ff3b3b']);if(tti<7&&D.ra<600&&!R.onWheels&&!(D.vsp>-6&&R.flap>0))wn.push(['PULL UP','#ff3b3b']);const [gw]=gLimits(R),qmax=gw>8?90000:gw<3?22000:40000;if(R.q>qmax)wn.push(['OVERSPEED','#ffb02e']);if(D.den<0.08&&D.b===0&&R.thrAcc===0&&R.thr>0&&(R.side||[]).some(s=>sideP(s).k==='jet'))wn.push(['FLAMEOUT','#ffb02e']);
  wn.forEach((w,i)=>{c.font='800 15px system-ui';const tw=c.measureText(w[0]).width+16,x=cx-tw/2,y=8+i*24;c.fillStyle='rgba(0,0,0,.75)';c.fillRect(x,y,tw,21);c.strokeStyle=w[1];c.lineWidth=2;c.strokeRect(x,y,tw,21);c.fillStyle=w[1];c.textAlign='center';c.fillText(w[0],cx,y+16)});
  // warning tones
  const now=performance.now();if(wn.length&&wn[0][1]==='#ff3b3b'&&now-PFD.t>(R.stallWarn?260:700)&&!S.paused){PFD.t=now;try{const ac=sndCtx();if(ac&&SND.on){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=R.stallWarn?720:520;o.type='square';g.gain.value=0.035;g.gain.exponentialRampToValueAtTime(0.0001,ac.currentTime+0.18);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+0.19)}}catch(e){}}}
function pfdInit(){if($('pfd')||!document.body)return;const el=document.createElement('div');el.id='pfd';el.hidden=true;el.innerHTML='<canvas></canvas><div class="pfdB"><button data-pf="flap" title="Flaps: more lift at low speed for take-off and landing (L)">Flaps (L)</button><button data-pf="spoil" title="Airbrakes / spoilers: dump lift and slow down (K)">Airbrake (K)</button></div>';document.body.appendChild(el);
  const st=document.createElement('style');st.textContent='#pfd{position:fixed;left:134px;bottom:104px;width:300px;z-index:39;background:#0b0f16;border:1px solid #3a4a62;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.5)}#pfd[hidden]{display:none}#pfd canvas{display:block;width:100%;height:220px}#pfd .pfdB{display:flex;gap:6px;padding:6px}#pfd .pfdB button{flex:1;background:#22324a;color:#fff;border:1px solid #435a7c;border-radius:7px;padding:6px;font:600 12px system-ui;cursor:pointer}#pfd .pfdB button.on{background:#3d5f8f}@media(max-width:760px){#pfd{left:8px;bottom:auto;top:calc(var(--hth,240px) + 8px);width:200px}#pfd canvas{height:170px}#pfd .pfdB button{font-size:11px;padding:5px 3px}}';document.head.appendChild(st);
  el.onclick=e=>{const b=e.target.closest('[data-pf]');if(!b||!R)return;if(b.dataset.pf==='flap')flapCycle();else spoilToggle()};setInterval(()=>{try{pfdDraw();const b=el.querySelectorAll('.pfdB button');if(R&&b.length){b[0].classList.toggle('on',(R.flap||0)>0);b[0].textContent=`Flaps ${R.flap||0} (L)`;b[1].classList.toggle('on',!!R.spoil)}}catch(e){}},90)}
function flapCycle(){if(!R||!isPlane(R))return;R.flap=((R.flap||0)+1)%4;toast(R.flap?`Flaps ${R.flap}: more lift, more drag. Use 1-2 for take-off, 3 for landing.`:'Flaps up',2200);ev('flaps');chEv('flaps',{n:R.flap})}
function spoilToggle(){if(!R||!isPlane(R))return;R.spoil=!R.spoil;toast(R.spoil?'Airbrakes out: less lift, much more drag':'Airbrakes in',1800);ev('spoil')}
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA')return;if(typeof flying!=='function'||!flying()||!isPlane(R))return;const k=e.key.toLowerCase();if(k==='l')flapCycle();else if(k==='k')spoilToggle()});
setTimeout(function w(){if(document.body&&typeof flying==='function')pfdInit();else setTimeout(w,300)},300);
/* ---------- looks: dry jets have a faint heat haze, afterburners a blue-orange plume with shock diamonds; contrails up high ---------- */
function jetLook(r,m,fl,L,w,dtR){const rocket=engines(r).some(i=>{const P=PT[r.parts[i]];return P.k==='srb'?r.fuel[i]>0:(P.k==='eng'&&r.thr>0&&liquid(r)>0)});
  const jets=(r.parts.some(p=>PT[p].k==='jet')||(r.side||[]).some(s=>sideP(s).k==='jet'));if(!jets||rocket)return false;
  const fc=m.getObjectByName('fcore'),fg=m.getObjectByName('fglow');if(!r.abOn){fl.visible=false;if(fc)fc.visible=false;if(fg){fg.visible=true;fg.scale.setScalar(w*1.2);fg.material.opacity=0.12}for(let k=0;k<4;k++){const d=m.getObjectByName('fd'+k);if(d)d.visible=false}m.traverse(o=>{if(o.name==='sflame')o.visible=false})}
  else{const len=w*(3.2+Math.random()*0.4);fl.visible=true;fl.scale.set(w*0.32,len,w*0.32);fl.position.set(0,-L/2-len/2,0);fl.material.color.setRGB(1,0.62,0.35);fl.material.opacity=0.85;if(fc){fc.visible=true;fc.scale.set(w*0.2,len*0.45,w*0.2);fc.position.y=-L/2-len*0.22;fc.material&&fc.material.color&&fc.material.color.setRGB(0.6,0.75,1)}
    for(let k=0;k<4;k++){const d=m.getObjectByName('fd'+k);if(d){d.visible=true;d.position.y=-L/2-w*0.35-len*(0.16+0.17*k);d.scale.setScalar(w*0.42*(1-k*0.15));d.material.opacity=0.85-k*0.17;d.material.color&&d.material.color.setRGB(0.75,0.85,1)}}}
  // turboprop blades spin with N1
  m.traverse(o=>{if(o.name==='propR')o.rotation.y+=(r.n1||0)*0.9})
  // contrails: hot, wet exhaust freezes in the cold air between about 8 and 13 km
  try{const q=rel(r,S.t),alt=Math.hypot(q.dx,q.dy,q.dz||0)-BODIES[q.b].R;if(q.b===0&&alt>7800&&alt<14000&&(r.n1||0)>0.45&&GL.smoke&&!S.paused){const ra=rotAng(0,S.t),c=Math.cos(-ra),sn=Math.sin(-ra),ex=q.dx-Math.cos(r.a)*L/2,ey=q.dy-Math.sin(r.a)*L/2,lx=ex*c-ey*sn,ly=ex*sn+ey*c;const wjet=(r.side||[]).find(s=>sideP(s).k==='jet'),zo=wjet?3.5+(PT[wjet.id].span||0):0;
    for(const zs of wjet?[1,-1]:[0]){if(GL.smoke.filter(s2=>s2.age<1&&s2.ctr).length>220)break;const s=GL.smoke.find(s2=>s2.age>=1);if(!s)break;s.age=0;s.ctr=1;s.b=0;s.x=lx;s.y=ly;s.z=(r.z||0)+zs*zo;s.vx=0;s.vy=0;s.vz=0;s.sz=1.1;s.grow=4;s.life=14;s.op=0.6;s.col=1;s.rgb=null;s.s.material.rotation=Math.random()*6}}}catch(e){}
  return true}
/* ================= the Plane Hangar's big parts list ================= */
Object.assign(PT,{
 cockpitF:{nm:'Fighter canopy (1 seat, pointed nose)',k:'pod',m:1.2,h:4,w:1.6,crew:1,trq:14,plane:1},
 cockpitT:{nm:'Tandem trainer cockpit (2 seats)',k:'pod',m:1.5,h:4.4,w:1.7,crew:2,trq:12,plane:1},
 cockpitBiz:{nm:'Business jet nose (2 crew)',k:'pod',m:1.8,h:3.6,w:2.2,crew:2,trq:16,plane:1},
 cockpitJ:{nm:'Jumbo flight deck (2 crew)',k:'pod',m:4,h:6,w:4.4,crew:2,trq:70,plane:1},
 drone:{nm:'Drone brain (no crew, flown remotely)',k:'pod',m:0.3,h:1.4,w:1,crew:0,trq:6,plane:1},
 fuseS:{nm:'Short fuselage tank',k:'tank',m:0.2,fuel:1.2,h:1.6,w:1.6,plane:1},
 fuseBiz:{nm:'Business jet cabin',k:'tank',m:1.2,fuel:3,h:6,w:2.2,plane:1},
 fuseXL:{nm:'Jumbo double-deck fuselage',k:'tank',m:7,fuel:20,h:16,w:4.4,plane:1},
 cargo:{nm:'Cargo bay (big doors, a little fuel)',k:'tank',m:2.5,fuel:2,h:8,w:3.4,plane:1},
 adaptW:{nm:'Fuselage adapter (wide to narrow)',k:'tank',m:0.4,fuel:0.6,h:2,w:3.4,plane:1},
 tailcone:{nm:'Tail cone',k:'tank',m:0.2,fuel:0.2,h:2.5,w:1.6,plane:1},
 piston:{nm:'Piston engine and propeller (light plane)',k:'jet',jt:'prop',m:0.3,thr:11,pw:480,isp:[7000,7000],h:1.4,w:1.2,plane:1},
 noseprop:{nm:'Nose turboprop',k:'jet',jt:'prop',m:0.7,thr:16,pw:1000,isp:[8000,8000],h:2,w:1.6,plane:1},
 tailfan:{nm:'Tail turbofan (business jet)',k:'jet',jt:'fan',m:1.1,thr:38,isp:[6000,6000],h:2.6,w:1.6,plane:1},
 ramjet:{nm:'Ramjet (needs speed: Mach 1 to 5)',k:'jet',jt:'ram',m:1,thr:220,isp:[1600,1600],h:3.5,w:1.6,plane:1},
 scram:{nm:'Scramjet (hypersonic: Mach 4 to 8)',k:'jet',jt:'scram',m:1.4,thr:200,isp:[1200,1200],h:4,w:1.6,plane:1},
 wingS:{nm:'Small wing (pair)',k:'wing',m:0.15,side:1,span:3,chord:1.8,area:5,sym:2,taper:0.6},
 wingLight:{nm:'Light-plane wing (pair, high lift)',k:'wing',m:0.35,side:1,span:7,chord:2.9,area:20,sym:2,taper:0.85},
 bizwing:{nm:'Business jet wing (pair, swept)',k:'wing',m:0.8,side:1,span:7,chord:3,area:16,sym:2,sweep:0.45,taper:0.35},
 jumbowing:{nm:'Jumbo wing (pair)',k:'wing',m:9,side:1,span:20,chord:9,area:120,sym:2,sweep:0.65,taper:0.28},
 fsw:{nm:'Forward-swept wing (pair, very agile)',k:'wing',m:0.9,side:1,span:6,chord:3,area:16,sym:2,sweep:-0.5,taper:0.4},
 canard:{nm:'Canards (pair, small front wings)',k:'wing',m:0.1,side:1,span:2,chord:1.4,area:2.6,sym:2,sweep:0.5,taper:0.4},
 ogee:{nm:'Ogee delta wing (pair, Mach 2 airliner)',k:'wing',m:3,side:1,span:6,chord:14,area:70,sym:2,sweep:1.1,taper:0.05},
 tailS:{nm:'Small tail (light plane)',k:'tail',m:0.05,side:1,span:2,chord:1.3,area:2.8,sym:2,taper:0.7},
 tailT:{nm:'T-tail (business jet)',k:'tail',m:0.2,side:1,span:2.8,chord:1.8,area:4.5,sym:2,sweep:0.5,taper:0.5},
 tailV:{nm:'V-tail',k:'tail',m:0.15,side:1,span:2.4,chord:1.6,area:4,sym:2,sweep:0.4,taper:0.5},
 tailJ:{nm:'Jumbo tail',k:'tail',m:1.6,side:1,span:8,chord:5,area:40,sym:2,sweep:0.6,taper:0.35},
 gearB:{nm:'Heavy landing gear (big planes)',k:'gear',m:0.6,side:1,sym:1},
 wfanBig:{nm:'Big turbofans (pair, jumbo)',k:'jet',jt:'fan',m:6,thr:115,isp:[7000,7000],h:5,w:3.4,side:1,sym:2},
 wjetAB:{nm:'Afterburning wing jets (pair)',k:'jet',jt:'ab',m:1.6,thr:70,ab:1.6,isp:[4000,4000],h:3,w:1.4,side:1,sym:2},
 propBig:{nm:'Big propellers (pair, cargo)',k:'jet',jt:'prop',m:2,thr:60,pw:5500,isp:[9000,9000],h:3.2,w:1.6,side:1,sym:2},
 dropTank:{nm:'Drop tanks (pair, extra fuel)',k:'tank',m:0.2,fuel:1.5,h:4,w:1,side:1,sym:2},
});
Object.assign(COST,{cockpitF:9000,cockpitT:7000,cockpitBiz:9000,cockpitJ:25000,drone:4000,fuseS:500,fuseBiz:2600,fuseXL:12000,cargo:5000,adaptW:900,tailcone:400,piston:2500,noseprop:7000,tailfan:16000,ramjet:40000,scram:90000,wingS:900,wingLight:1600,bizwing:3800,jumbowing:16000,fsw:5000,canard:800,ogee:12000,tailS:500,tailT:1500,tailV:1400,tailJ:5000,gearB:2200,wfanBig:60000,wjetAB:42000,propBig:18000,dropTank:1200});
TECH.splice(3,0,{id:'tH',nm:'Hangar: light planes, jumbos and hypersonics',cost:40,parts:['cockpitF','cockpitT','cockpitBiz','cockpitJ','drone','fuseS','fuseBiz','fuseXL','cargo','adaptW','tailcone','piston','noseprop','tailfan','ramjet','scram','wingS','wingLight','bizwing','jumbowing','fsw','canard','ogee','tailS','tailT','tailV','tailJ','gearB','wfanBig','wjetAB','propBig','dropTank']});
Object.assign(PRESETS,{
 light:{nm:'Light plane (piston, propeller)',plane:1,parts:['piston','cockpit','fuseS','tailcone'],side:[{id:'wingLight',host:1,f:0.55,sym:2},{id:'tailS',host:3,f:0.7,sym:2},{id:'gear',host:1,f:0.2,sym:1},{id:'gear',host:2,f:0.9,sym:1}]},
 bizjet:{nm:'Business jet (T-tail, tail engines)',plane:1,parts:['cockpitBiz','fuseBiz','tailfan'],side:[{id:'bizwing',host:1,f:0.6,sym:2},{id:'tailT',host:2,f:0.6,sym:2},{id:'gear',host:0,f:0.5,sym:1},{id:'gear',host:1,f:0.85,sym:1}]},
 jumbo:{nm:'Jumbo jet (four big turbofans)',plane:1,parts:['cockpitJ','fuseXL','fuseXL'],side:[{id:'jumbowing',host:1,f:0.78,sym:2},{id:'wfanBig',host:1,f:0.66,sym:2},{id:'wfanBig',host:1,f:0.86,sym:2},{id:'tailJ',host:2,f:0.88,sym:2},{id:'gearB',host:0,f:0.6,sym:1},{id:'gearB',host:2,f:0.05,sym:1}]},
 hyper:{nm:'Hypersonic (ramjet + scramjet, Mach 4+)',plane:1,parts:['cockpitF','fuseL','fuseL','ramjet','scram'],side:[{id:'delta',host:2,f:0.55,sym:2},{id:'wjetAB',host:2,f:0.45,sym:2},{id:'tail',host:4,f:0.4,sym:2},{id:'gear',host:1,f:0.2,sym:1},{id:'gear',host:3,f:0.6,sym:1}]},
});
// ramjets and scramjets: no moving parts, so they only push when the air is already rushing in fast
(()=>{const oE=jetEff;jetEff=(r,j,den,alt)=>{const jt=(j.P||{}).jt;if(jt!=='ram'&&jt!=='scram')return oE(r,j,den,alt);const sg=clamp(den/1.225,0,1.3),M=r.mach||0,te=clamp(((r.n1??1)-0.2)/0.8,0,1);
  const k=jt==='ram'?(M<0.6?0:M<2.8?(M-0.6)/2.2:M<4?1:Math.max(0,1-(M-4)/1.5)):(M<3.5?0:M<5.5?(M-3.5)/2:M<8?1:Math.max(0,1-(M-8)/1.5));return{f:te*k*sg**0.5,isp:j.isp}}})();

// turbulence: rising air, gusts and storm cells bump the wing's angle to the airflow (rough low down and in bad weather, smooth at cruise)
function planeGust(r,vs,dt){if(r.onWheels||vs<20||dt>0.2)return 0;if(!r.gph)r.gph=[Math.random()*9,Math.random()*9,Math.random()*9,Math.random()*9];const h=r._ra||1e4,k=(typeof WX!=='undefined'&&WX.k)?WX.k:{w:1},t=S.t,ph=r.gph;
  const I=(h<1500?0.35+1.3*(1-h/1500):h>8000&&h<12000?0.35:0.18)*(k.w||1)*(k.storm?2.2:1);
  const w=I*(Math.sin(0.7*t+ph[0])+0.6*Math.sin(1.9*t+ph[1])+0.35*Math.sin(4.3*t+ph[2])+0.2*Math.sin(9.1*t+ph[3]));r.turb=I;return clamp(w/vs,-0.06,0.06)}
/* ===== flight systems 2: landing gear, ILS, engine failures, launch countdown, cargo runs ===== */
// the second airfield, 150 km east of the space center along the equator
const FIELD2={nm:'Eastfield',d:150000,len:3000};FIELD2.p=-Math.PI/2+FIELD2.d/640000;
// where you are along the ground, in metres east of the launch pad (the home runway runs from 600 to 3600)
function groundX(r){const q=rel(r,S.t);if(q.b!==0)return null;let p=Math.atan2(q.dy,q.dx)-OMEGA*S.t-PAD_A0;p=Math.atan2(Math.sin(p),Math.cos(p));return p*BODIES[0].R}
// ----- retractable landing gear -----
function gearToggle(){if(!R||!isPlane(R)||!hasGear(R))return;if(!R.gearUp&&(R.onWheels||R.landed===0||R.parked||(()=>{try{return radarAlt(R)<12}catch(e){return false}})()))return toast('The gear stays down while you are on the ground');R.gearUp=!R.gearUp;R.gearWarned=false;toast(R.gearUp?'Gear up: less drag, faster climb. Put it down (G) before you land!':'Gear down and locked',2600);ev('gear');chEv('gear',{up:R.gearUp})}
(()=>{const oW=wheels;wheels=(r,dt)=>{if(r.gearUp&&isPlane(r)){r.onWheels=false;if(r===R&&typeof AP!=='undefined'&&AP.mode==='pland'){try{if(radarAlt(r)<900){r.gearUp=false;toast('Autopilot: gear down',2000)}}catch(e){}}if(r.gearUp)return}return oW(r,dt)}})();
(()=>{const oB=boom;boom=(r,why)=>{if(r&&!r.dead&&r.gearUp&&isPlane(r)&&/hit|ground|land/i.test(String(why)))why+=' with the landing gear UP (press G to lower it before landing)';return oB(r,why)}})();
(()=>{const oL=liftForces;liftForces=(r,den,vrx,vry,vs,dt,m)=>{const res=oL(r,den,vrx,vry,vs,dt,m);if(res&&isPlane(r)&&hasGear(r)&&!r.gearUp&&!r.onWheels){res.drag+=0.5*den*vs*vs*res.area*0.005/1000/m}return res}})();
// ----- engine failures (switch on in the flight panel) -----
const FAIL={on:(()=>{try{return localStorage.getItem('apFail')==='1'}catch(e){return false}})()};
function failToggle(){FAIL.on=!FAIL.on;try{localStorage.setItem('apFail',FAIL.on?'1':'0')}catch(e){}toast(FAIL.on?'Engine failures ON: an engine may quit at any time. Press R (or Restart engine) to try a restart.':'Engine failures off',4500);ev('failtoggle')}
function engCount(r){let n=0;bottomSec(r).forEach(i=>{const k=PT[r.parts[i]].k;if(k==='eng'||k==='jet')n++});sideOnBottom(r).forEach(i=>{const k=sideP(r.side[i]).k;if(k==='eng'||k==='jet')n+=r.side[i].sym||1});return n}
function isJetCraft(r){return bottomSec(r).some(i=>PT[r.parts[i]].k==='jet')||sideOnBottom(r).some(i=>sideP(r.side[i]).k==='jet')}
function failNow(r){const n=Math.max(1,engCount(r)),jet=isJetCraft(r),k=n>1?(n-1)/n:0,which=1+Math.floor(Math.random()*n);r.eFail={k,jet,t:S.t,nm:n>1?`Engine ${which}`:'The engine'};r.failLast=S.t;
  const msg=jet?`${r.eFail.nm} FLAMEOUT! ${k?`You still have ${Math.round(k*100)}% thrust. `:'No thrust: glide! '}Press R to relight (below 9 km, above 150 knots).`:`${r.eFail.nm} SHUT DOWN! ${k?`${Math.round(k*100)}% thrust left. `:''}Press R to try a restart.`;
  toast(msg,7000);if(typeof sayT==='function')sayT(jet?'Flameout!':'Engine shutdown!',3000);ev('engfail');chEv('engfail',{})}
function failTick(r,dt,F){if(!FAIL.on||r!==R||r.dead||r.eFail||dt>5||F<=0)return;let ra=1e4;try{ra=r._ra||radarAlt(r)}catch(e){}if(ra<150||S.t-(r.failLast||-1e9)<90||S.t-(r.t0||0)<8)return;const rate=isPlane(r)?1/420:1/240;if(Math.random()<1-Math.exp(-rate*dt))failNow(r)}
function relight(){const r=R;if(!r||!r.eFail)return toast('All engines are running');if(r.eFail.rel)return toast('Restart in progress...');if(r.eFail.jet){const D=pfdData();if(D.alt>9000)return toast('Too high to relight: descend below 9 km (30,000 ft) where the air is thicker');if(D.ias<77)return toast('Too slow to relight: dive to get more than 150 knots so the air spins the engine');}if(liquid(r)<=0)return toast('No fuel left: a restart cannot help');r.eFail.rel=S.t+(r.eFail.jet?6:3);toast(r.eFail.jet?'Relight: igniters on, fuel on... (6 s)':'Restart: purge, ignite... (3 s)',3000);ev('relight')}
(()=>{const oT=thrustNow;thrustNow=(r,dt,alt,b)=>{let F=oT(r,dt,alt,b);if(r!==R||r.dead)return F;failTick(r,dt,F);const f=r.eFail;if(f){if(f.rel&&S.t>=f.rel){if(Math.random()<0.8){r.eFail=null;r.failLast=S.t;toast('Engine running again. Nicely done!',3500);ev('relit');chEv('relit',{})}else{f.rel=0;toast('Restart failed. Try again (R).',3500)}}else F*=f.k}return F}})();
// ----- launch countdown: tower arms swing away, engines chill and vent, hold-down release at T-0 -----
const CD={get on(){return !!(R&&!R.dead&&R.count>0)},get t0(){return S.t-(10.01-(R&&R.count||0))},said:-1};
function padReady(){return R&&!R.dead&&!R.plane&&!R.lit&&R.landed===0&&MODE==='flight'}
function userStage(){stage(R)}
const CDCALL={10:'Tower arms swinging away',9:'Tower arms clear',8:'Engine chill-down: venting',7:'Propellant tanks pressurised',6:'Guidance internal',5:'Flight computer has control',4:'Range is green',3:'Ignition sequence start',2:'',1:''};
function cdSay(t){let el=document.getElementById('cdBox');if(!el){el=document.createElement('div');el.id='cdBox';el.style.cssText='position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;text-align:center;font:800 44px system-ui;color:#fff;text-shadow:0 2px 10px #000;transition:opacity .4s';document.body.appendChild(el)}el.innerHTML=t;el.style.opacity=1;clearTimeout(el._t);el._t=setTimeout(()=>el.style.opacity=0,1400)}
function cdTick(){if(!R||R.dead){CD.said=-1;return}if(R.count>0){const left=Math.ceil(R.count);if(left!==CD.said){CD.said=left;if(left===10)ev('countdown');if(left===8)ev('vent')}}else if(CD.said>0){CD.said=-1;if(R.lit){cdSay('T-0<div style="font:600 16px system-ui">Hold-down release. Lift-off!</div>');ev('holddown');chEv('countdown',{})}}}
// how far the tower arms have swung away (0 = holding the rocket, 1 = clear)
function armSwing(){if(!R)return 0;if(CD.on)return clamp((S.t-CD.t0)/4,0,1);return R.lit||R.staged?1:0}
// ----- cargo runs between the space center and Eastfield (career money) -----
const CARGO={to:null};
function cargoAt(r){const x=groundX(r);if(x==null)return null;if(x>500&&x<3700)return'home';const x2=x-FIELD2.d;if(Math.abs(x2)<FIELD2.len/2+500)return'east';return null}
function cargoStart(){if(!R||!isPlane(R))return toast('Cargo runs need a plane: build one in the Plane Hangar (the Cargo plane preset is best)');const at=cargoAt(R);if(!at||!(R.onWheels||R.parked||R.landed===0))return toast('Start a cargo run while parked on a runway');const to=at==='home'?'east':'home',heavy=(R.parts||[]).includes('cargo')||(R.parts||[]).includes('fuseXL');CARGO.to=to;CARGO.pay=heavy?120000:60000;CARGO.t0=S.t;toast(`Cargo loaded. Fly to ${to==='east'?'Eastfield, 150 km east':'the space center runway, 150 km west'} and stop on the runway. Pay: ${CARGO.pay.toLocaleString()}${heavy?'':' (double with a cargo plane)'}. The ILS on your cockpit display guides you down.`,9000);ev('cargo')}
function cargoTick(){if(!CARGO.to||!R||R.dead||!isPlane(R))return;if(!(R.onWheels||R.parked)||R.maxAlt<300)return;const gx=groundX(R),lt=CARGO.lt;CARGO.lt={x:gx,t:S.t};if(!lt||gx==null||S.t-lt.t<0.05||Math.abs(gx-lt.x)/(S.t-lt.t)>2)return;if(cargoAt(R)!==CARGO.to)return;const pay=CARGO.pay,mins=Math.round((S.t-CARGO.t0)/60);CARGO.to=null;if(typeof CAR!=='undefined'&&CAR.mode==='career'){CAR.funds+=pay;carSave();toast(`Cargo delivered in ${mins} min! +${pay.toLocaleString()} funds.`,7000)}else toast(`Cargo delivered in ${mins} min! (In career mode this pays ${pay.toLocaleString()}.)`,7000);ev('cargodone');chEv('cargo',{})}
// ----- ILS: the glide slope (3 degrees) and localizer for both runways -----
function ilsData(){if(!R||!isPlane(R))return null;const x=groundX(R);if(x==null)return null;const q=rel(R,S.t),sv=airVel(0,q.dx,q.dy),rr0=Math.hypot(q.dx,q.dy,q.dz||0),ex=-q.dy/rr0,ey=q.dx/rr0,ve=(q.vx-sv[0])*ex+(q.vy-sv[1])*ey;
  const rw=[{nm:'Space center',td:ve>0?900:3300},{nm:'Eastfield',td:FIELD2.d+(ve>0?-1200:1200)}];let best=null;for(const w of rw){const d=(w.td-x)*Math.sign(ve||1);if(d>-200&&d<30000&&(!best||d<best.d))best={...w,d}}if(!best)return null;
  const h=Math.hypot(q.dx,q.dy,q.dz||0)-BODIES[0].R-2,dd=Math.max(best.d,30),gs=Math.atan2(h,dd)*57.3-3,loc=Math.atan2(R.z||0,dd)*57.3;return{nm:best.nm,dist:best.d,gs,loc,hdg:ve>0?'09':'27',h}}
function ilsDraw(c,W,HA,cx,cy,sm){const I=ilsData();if(!I||I.h>3000||R.onWheels)return;if(I.h<300&&I.h>15&&Math.abs(I.gs)<0.35&&Math.abs(I.loc)<1&&!R._ilsE){R._ilsE=1;ev('ilsgood')}const dotG=0.35,dotL=1;c.save();
  // glide slope scale on the right of the attitude display
  const gx=W-56-14,sp=HA*0.08;c.strokeStyle='#fff';c.lineWidth=1.5;for(let k=-2;k<=2;k++){if(!k)continue;c.beginPath();c.arc(gx,cy+k*sp,3,0,7);c.stroke()}c.beginPath();c.moveTo(gx-7,cy);c.lineTo(gx+7,cy);c.stroke();
  const gd=clamp(I.gs/dotG,-2.4,2.4),gy=cy+gd*sp;c.fillStyle='#ff4fd8';c.beginPath();c.moveTo(gx,gy-6);c.lineTo(gx+5,gy);c.lineTo(gx,gy+6);c.lineTo(gx-5,gy);c.closePath();c.fill();
  // localizer scale under it
  const ly=HA-14,lsp=(W-112)*0.09;c.strokeStyle='#fff';for(let k=-2;k<=2;k++){if(!k)continue;c.beginPath();c.arc(cx+k*lsp,ly,3,0,7);c.stroke()}c.beginPath();c.moveTo(cx,ly-7);c.lineTo(cx,ly+7);c.stroke();
  const ld=clamp(-I.loc/dotL,-2.4,2.4);c.fillStyle='#ff4fd8';const lx=cx+ld*lsp;c.beginPath();c.moveTo(lx-6,ly);c.lineTo(lx,ly-5);c.lineTo(lx+6,ly);c.lineTo(lx,ly+5);c.closePath();c.fill();
  c.font=sm?'600 9px system-ui':'600 10px system-ui';c.fillStyle='#ff4fd8';c.textAlign='left';c.fillText(`ILS ${I.hdg} ${I.nm}  ${(Math.max(0,I.dist)/1852).toFixed(1)} NM`,62,HA-30);c.fillStyle='#d8e2f0';c.fillText(I.gs>dotG?'above glide path':I.gs<-dotG?'below glide path':'on glide path',62,HA-18);c.restore()}
(()=>{const oD=pfdDraw;pfdDraw=()=>{oD();const el=document.getElementById('pfd');if(!el||el.hidden||!R)return;const cv=el.querySelector('canvas'),c=cv.getContext('2d'),W=cv.clientWidth,H=cv.clientHeight,sm=W<260,HA=H-(sm?30:36),cx=W/2,cy=HA*0.52;ilsDraw(c,W,HA,cx,cy,sm);
  // extra warnings: gear up near the ground, engine failure
  const wn=[];let ra=1e4;try{ra=radarAlt(R)}catch(e){}const D=pfdData();if(R.gearUp&&ra<300&&D.vsp<-1&&(R.thr<0.4||(R.flap||0)>=2))wn.push(['GEAR UP','#ff3b3b']);if(R.eFail)wn.push([R.eFail.jet?'ENG FLAMEOUT':'ENG FAIL','#ffb02e']);if(!R.gearUp&&hasGear(R)&&!R.onWheels&&ra>300&&D.ias>130)wn.push(['GEAR DOWN','#9fb3d6']);
  wn.forEach((w,i)=>{c.font='800 13px system-ui';const tw=c.measureText(w[0]).width+14,x=cx-tw/2,y=HA-64-i*22;c.fillStyle='rgba(0,0,0,.75)';c.fillRect(x,y,tw,19);c.strokeStyle=w[1];c.lineWidth=2;c.strokeRect(x,y,tw,19);c.fillStyle=w[1];c.textAlign='center';c.fillText(w[0],cx,y+14)});
  if(wn.length&&wn[0][0]==='GEAR UP'&&!R.gearWarned){R.gearWarned=true;toast('GEAR UP! Press G to lower the landing gear before you touch down.',4000);ev('gearwarn')}}})();
// G (in the air) = gear, R = restart a failed engine, Space on the pad = countdown
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA')return;if(typeof flying!=='function'||!flying())return;const k=e.key.toLowerCase();
  if(k==='g'&&isPlane(R)&&!(R.onWheels||R.parked||R.landed===0)){e.preventDefault();e.stopImmediatePropagation();gearToggle()}else if(k==='r'&&R.eFail){e.preventDefault();e.stopImmediatePropagation();relight()}},true);
// buttons: gear on the cockpit display, a restart button, failures switch, cargo run
function fs2Init(){if(!document.body||document.getElementById('relB'))return;const b=document.createElement('button');b.id='relB';b.hidden=true;b.textContent='Restart engine (R)';b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:30%;z-index:61;background:#b4561a;color:#fff;border:2px solid #ffb02e;border-radius:10px;padding:10px 18px;font:800 15px system-ui;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.5)';b.onclick=relight;document.body.appendChild(b);
  const pf=document.getElementById('pfd');if(pf){const bar=pf.querySelector('.pfdB');if(bar&&!bar.querySelector('[data-pf2]')){const g=document.createElement('button');g.dataset.pf2='gear';g.textContent='Gear (G)';g.title='Landing gear up or down (G)';g.onclick=e=>{e.stopPropagation();gearToggle()};bar.appendChild(g)}}
  const snd=document.getElementById('sndB');if(snd&&!document.getElementById('failB')){const f=document.createElement('button');f.className='btn';f.id='failB';f.onclick=failToggle;snd.after(f);const c2=document.createElement('button');c2.className='btn';c2.id='cargoB';c2.textContent='📦 Cargo run';c2.onclick=cargoStart;f.after(c2);const wb=document.createElement('button');wb.className='btn';wb.id='watchB';wb.textContent='Watch booster';wb.onclick=watchBooster;c2.after(wb)}}
setInterval(()=>{try{fs2Init();cdTick();cargoTick();const b=document.getElementById('relB');if(b){const s=!!(R&&R.eFail&&typeof flying==='function'&&flying());if(b.hidden===s)b.hidden=!s;if(s)b.textContent=R.eFail.rel?'Restarting...':'Restart engine (R)'}const f=document.getElementById('failB');if(f)f.textContent=FAIL.on?'⚠ Failures: on':'⚠ Failures: off';const cb=document.getElementById('cargoB');if(cb)cb.hidden=!(R&&isPlane(R));const wb=document.getElementById('watchB');if(wb){const on=!!(BL.cur&&!BL.cur.dead&&DEB.includes(BL.cur));if(wb.hidden===on)wb.hidden=!on;wb.textContent=(typeof GL!=='undefined'&&GL.fol)?'Back to rocket':'Watch booster'}const g=document.querySelector('#pfd [data-pf2=gear]');if(g&&R){g.textContent=R.gearUp?'Gear: UP (G)':'Gear: DOWN (G)';g.classList.toggle('on',!R.gearUp)}}catch(e){}},100);
/* ===== booster landing: a lower stage with landing legs keeps some fuel, flips, burns back and lands upright ===== */
Object.assign(PT,{gridfin:{nm:'Grid fins (steer a returning booster)',k:'fins',m:0.15,h:0,w:0}});if(typeof COST!=='undefined')COST.gridfin=1800;
const LZX=-450;// landing zone 1, 450 m west of the pad
const BL={list:[]};
function blSec(parts){return sections(parts)}
// at launch: every lower stage with legs and engines holds back 15% of its fuel for the landing
(()=>{const oL=launch;launch=(...a)=>{const res=oL(...a);try{if(R&&!R.plane){const S0=sections(R.parts);R.lres=S0.map((sec,k)=>{if(k===0)return 0;const ids=sec.map(i=>R.parts[i]);if(!ids.includes('legs')||!ids.some(p=>PT[p].k==='eng'))return 0;let tot=0;for(const i of sec)if(PT[R.parts[i]].k==='tank'){const take=R.fuel[i]*0.15;R.fuel[i]-=take;tot+=take}return tot});if(R.lres.some(x=>x>0))toast('Booster with landing legs: 15% of its fuel is kept for flying it back and landing it',5000)}}catch(e){}return res}})();
function blGround(d,t){const bp=bodyPos(0,t),bv=bodyVel(0,t),dx=d.x-bp[0],dy=d.y-bp[1],r=Math.hypot(dx,dy),u=[dx/r,dy/r],e=[-u[1],u[0]],vrx=d.vx-bv[0]+OMEGA*dy,vry=d.vy-bv[1]-OMEGA*dx;let p=Math.atan2(dy,dx)-OMEGA*t;return{bp,bv,dx,dy,r,u,e,vu:vrx*u[0]+vry*u[1],ve:vrx*e[0]+vry*e[1],p,h:r-BODIES[0].R-Math.max(0,groundH(0,Math.atan2(dy,dx),t))}}
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
// where would it hit the ground if it just fell from here? (rotating frame, flat drag model like the debris)
function blImpact(d,t){const G0g=blGround(d,t),m=blMass(d);let h=G0g.h,vu=G0g.vu,ve=G0g.ve,s=0;for(let i=0;i<3000&&h>0;i++){const dtt=0.5,den=rho(0,Math.max(0,h)),vs=Math.hypot(vu,ve)||1,Fd=0.5*den*vs*vs*9/1000/m;const rr1=BODIES[0].R+h,w=OMEGA;const au1=-9.81*(BODIES[0].R/rr1)**2+ve*ve/rr1+2*w*ve+w*w*rr1-Fd*vu/vs,ae1=-vu*ve/rr1-2*w*vu-Fd*ve/vs;vu+=au1*dtt;ve+=ae1*dtt;h+=vu*dtt;s+=ve*dtt}return G0g.p+s/BODIES[0].R}
function blMass(d){return d.parts.reduce((s,p,i)=>s+PT[p].m+(d.fuel[i]||0),0)}
function blEng(d){let F=0,isp=300;d.parts.forEach(p=>{if(PT[p].k==='eng'){F+=PT[p].thr;isp=PT[p].isp[0]}});return{F,isp}}
function blFuel(d){return d.parts.reduce((s,p,i)=>s+(PT[p].k==='tank'?d.fuel[i]||0:0),0)}
function blBurn(d,acc,dt){const {F,isp}=blEng(d),fl=blFuel(d);if(!F||fl<=1e-4)return 0;const m=blMass(d),k=clamp(acc*m/F,0.3,1);let need=F*k/(isp*G0)*dt;for(let i=0;i<d.parts.length&&need>0;i++){if(PT[d.parts[i]].k!=='tank')continue;const tk=Math.min(d.fuel[i],need*(d.fuel[i]/fl)+1e-9);d.fuel[i]-=tk;need-=tk}return F*k/m}
function blStep(d,dt,tl){const B=d.bl,t=tl??S.t,g=blGround(d,t);g.h-=(B.deck||0);const R0=BODIES[0].R,L=rocketLen(d.parts),gr=9.81*(R0/g.r)**2;
  if(B.landed){const a=B.p+OMEGA*t,rr0=R0+L/2+Math.max(0,groundH(0,a,t)),bp=g.bp,bv=g.bv;d.x=bp[0]+Math.cos(a)*rr0;d.y=bp[1]+Math.sin(a)*rr0;d.vx=bv[0]-OMEGA*Math.sin(a)*rr0;d.vy=bv[1]+OMEGA*Math.cos(a)*rr0;d.a=a;d.om=0;d.vz=0;d.age=0;d.burn=0;return true}
  const s=wrapA(B.tp-g.p)*R0,m=blMass(d),{F}=blEng(d),amax=F/Math.max(m,0.01);let ax=0,ay=0,acc=0,want=null;d.burn=0;
  B.tt=(B.tt||0)+dt;
  if(B.ph==='sep'){if(B.tt>2.5){B.ph=B.kind==='rtls'?'flip':'coast';B.tt=0;if(B.kind==='rtls')bSay('Booster: flip manoeuvre')}}
  else if(B.ph==='flip'){want=Math.atan2(-Math.sign(s||1)*0+g.e[1]*Math.sign(s),g.e[0]*Math.sign(s));if(B.tt>5){B.ph='boost';B.tt=0;bSay('Booster: boostback burn')}}
  else if(B.ph==='boost'){B.ic=(B.ic||0)-dt;if(B.ic<=0){B.ic=0.5;B.sp=wrapA(blImpact(d,t)-B.tp)*R0}const dir=-Math.sign(B.sp||1);want=Math.atan2(g.e[1]*dir+g.u[1]*0.15,g.e[0]*dir+g.u[0]*0.15);if((blFuel(d)<B.keep||B.tt>120)&&B.kind==='rtls'&&Math.abs(B.sp)>3000){B.kind='ship';B.nm='the recovery ship';B.deck=3;bSay('Booster: not enough fuel to reach the pad, diverting to the recovery ship')}
  if(Math.abs(B.sp)<250||blFuel(d)<B.keep||B.tt>120){B.ph='coast';B.tt=0;bSay('Booster: boostback complete, coasting')}else acc=amax}
  else if(B.ph==='coast'){if(B.kind==='ship'&&g.h>12000){B.rc=(B.rc||0)-dt;if(B.rc<=0){B.rc=4;const imp=blImpact(d,t);const isS=a=>{try{return seaAtUnit(Math.cos(a),0,Math.sin(a))}catch(e){return false}};let best=null;for(let k=0;k<=40&&best==null;k++)for(const sg of [1,-1]){const a2=imp+sg*k*1500/BODIES[0].R;if(isS(a2)&&isS(a2+700/BODIES[0].R)&&isS(a2-700/BODIES[0].R)){best=a2;break}}if(best!=null&&Math.abs(wrapA(best-B.tp))*BODIES[0].R>200){B.tp=best;B.deck=3;if(B.shipM){B.shipM.parent&&B.shipM.parent.remove(B.shipM);B.shipM=null}}}}want=Math.atan2(-(g.vu*g.u[1]+g.ve*g.e[1]),-(g.vu*g.u[0]+g.ve*g.e[0]));{const den=rho(0,Math.max(0,g.h));if(den>0.003&&g.vu<0){const tgo=Math.max(4,g.h/Math.max(5,-g.vu)),veT=clamp(s/tgo,-500,500),lim=(B.fins?7:3)*Math.min(1,den/0.3+0.25),al=clamp((veT-g.ve)*0.35,-lim,lim);d.vx+=g.e[0]*al*dt;d.vy+=g.e[1]*al*dt}}const hb=g.h-L/2,anet=amax*0.62-gr;if(g.vu<0&&anet>0.5&&hb<g.vu*g.vu/(2*anet)+60+Math.abs(g.vu)*1.5){B.ph='land';B.tt=0;bSay('Booster: landing burn')}}
  else if(B.ph==='land'){const hb=Math.max(0,g.h-L/2),anet=Math.max(0.5,amax*0.55-gr),vuT=-(1.2+Math.sqrt(2*anet*hb)*0.8),veT=clamp(s*0.25,-45,45)*clamp(hb/10,0.5,1),au=gr+3*(vuT-g.vu),ae=1.6*(veT-g.ve);acc=Math.max(0,Math.hypot(au,ae));want=Math.atan2(au*g.u[1]+ae*g.e[1],au*g.u[0]+ae*g.e[0]);if(au<0){acc=0}}
  if(B.ph==='flip'||B.ph==='boost'){const hb2=g.h-L/2,an2=amax*0.62-gr;if(g.vu<0&&an2>0.5&&hb2<g.vu*g.vu/(2*an2)+60+Math.abs(g.vu)*1.5){B.ph='land';B.tt=0;bSay('Booster: landing burn')}}
  if(want!=null){const da=wrapA(want-d.a);d.a+=clamp(da,-0.9*dt,0.9*dt);d.om=0}
  if(acc>0){const a2=blBurn(d,acc,dt);if(a2>0){d.burn=Math.min(1,a2/Math.max(amax,0.01));const ca=Math.cos(d.a),sa=Math.sin(d.a);d.vx+=ca*a2*dt;d.vy+=sa*a2*dt}else if(B.ph!=='coast'&&!B.dry){B.dry=1;bSay('Booster: out of fuel!')}}
  // touchdown
  const hb=g.h-L/2;if(hb<=0.3&&B.ph!=='sep'){const v=Math.hypot(g.vu,g.ve),tilt=Math.abs(wrapA(d.a-Math.atan2(g.u[1],g.u[0])));if(B.deck&&Math.abs(s)>42){d.dead=1;toast(`The booster missed the recovery ship by ${Math.round(Math.abs(s))} m and splashed into the sea`,5000);ev('boostercrash');return true}if(v<9&&tilt<0.35){B.landed=1;B.p=g.p;const miss=Math.abs(s);ev('boosterland');chEv('boosterland',{miss});const pay=CAR&&CAR.mode==='career'?Math.round(d.parts.reduce((t2,p)=>t2+(COST[p]||0),0)*0.7):0;if(pay){CAR.funds+=pay;carSave()}toast(`The booster landed on ${B.nm}${miss>200?` (${Math.round(miss)} m from the target)`:''}! ${pay?`Recovered: +${pay.toLocaleString()} funds.`:'It can fly again.'}`,7000);if(typeof callout==='function')callout('Booster landed!',d.x,d.y,'#8fe39a');return true}
    d.dead=1;for(let i=0;i<8;i++)PARTS.push({k:'fire',x:d.x,y:d.y,vx:rr(-12,12),vy:rr(-12,12),age:rr(0,.3),s:rr(4,9)});toast(`The booster hit the ground at ${Math.round(v)} m/s${tilt>0.35?', tipped over':''}`,4000);ev('boostercrash');return true}
  return false}
function bSay(t){if(typeof sayT==='function')sayT(t,2500)}
// after separation: start the return
(()=>{const oS=stage;stage=r=>{const n0=DEB.length,lres=r&&r.lres?r.lres.slice():null,ns=r&&r.parts?sections(r.parts).length:0;oS(r);try{if(r&&lres&&DEB.length>n0&&r.parts&&sections(r.parts).length<ns){const d=DEB[DEB.length-1],res=lres[ns-1]||0;r.lres=lres.slice(0,ns-1);if(res>0&&d.parts.includes('legs')){const ti=d.parts.findIndex(p=>PT[p].k==='tank');if(ti>=0)d.fuel[ti]+=res;
    const q=rel(r,S.t);if(q.b!==0)return;const R0=BODIES[0].R,lzp=PAD_A0+LZX/R0,g=blGround(d,S.t);const {F,isp}=blEng(d),m=blMass(d),dry=m-blFuel(d),dv=isp*G0*Math.log(m/dry);const imp=blImpact(d,S.t),need=Math.abs(g.ve)*2+Math.abs(wrapA(imp-lzp))*R0/400+350+Math.max(0,g.vu)*0.7;
    const rtls=dv>need&&Math.abs(wrapA(g.p-lzp))*R0<150000;let tp=rtls?lzp:imp+300/R0,sea=false;if(!rtls){const isS=a=>{try{return seaAtUnit(Math.cos(a),0,Math.sin(a))}catch(e){return false}};for(let k=0;k<=60&&!sea;k++)for(const sg of [1,-1]){const a=imp+sg*k*2000/R0;if(isS(a)&&isS(a+800/R0)&&isS(a-800/R0)){tp=a;sea=true;break}}}
    d.bl={ph:'sep',kind:rtls?'rtls':'ship',deck:sea?3:0,tp,nm:rtls?'Landing Zone 1':sea?'the recovery ship':'the downrange landing pad',keep:dry*0.06+0.3,fins:d.parts.includes('gridfin')};d.age=0;BL.list.push(d);BL.cur=d;
    toast(rtls?'Booster separated: it will flip, burn back and land at Landing Zone 1 by the pad. Press Watch booster to follow it.':`Booster separated: too far to fly back, so it will land on ${d.bl.nm} ${Math.round(Math.abs(wrapA(tp-PAD_A0))*R0/1000)} km downrange. Press Watch booster to follow it.`,7000);ev('boostersep')}}}catch(e){console.warn(e)}}})();
(()=>{const oD=stepDebris;stepDebris=dt=>{const g=DEB.filter(d=>d.bl&&!d.dead);if(g.length){const keep=new Map(g.map(d=>[d,1]));
    for(const d of g){let left=dt,tl=S.t;const h=Math.min(0.05,dt);let n=0;while(left>1e-9&&n<600){const st=Math.min(left,n>200?0.5:h);
      // gravity and drag as for any debris, then the guidance
      const gv=gravity(d.x,d.y,tl,d.z||0),G0g=blGround(d,tl),den=rho(0,Math.max(0,G0g.h));let ax=gv[0],ay=gv[1];if(!d.bl.landed){if(den>0){const vs=Math.hypot(G0g.vu,G0g.ve)||1,m=blMass(d),Fd=0.5*den*vs*vs*(d.bl.fins?1.1:0.9)*10/1000/m,vrx=G0g.vu*G0g.u[0]+G0g.ve*G0g.e[0],vry=G0g.vu*G0g.u[1]+G0g.ve*G0g.e[1];ax-=vrx/vs*Fd;ay-=vry/vs*Fd}
        d.vx+=ax*st;d.vy+=ay*st;d.x+=d.vx*st;d.y+=d.vy*st}tl+=st;
      if(blStep(d,st,tl))if(d.dead)break;left-=st;n++}d.z=0;d.vz=0}
    const others=DEB.filter(d=>!keep.has(d));const save=DEB;DEB=others;oD(dt);DEB=others.concat(g.filter(d=>!d.dead))}else oD(dt)}})();
function watchBooster(){const d=BL.cur;if(!d||d.dead||!DEB.includes(d))return toast('No booster is flying back right now');GL.fol=GL.fol===d?null:d;toast(GL.fol?'Watching the booster. Press Watch booster again to go back to your rocket.':'Back to your rocket',3000);ev('watchbooster')}
// ---- Flight systems 3: crosswind, rudder, autoland callouts, landing grade ----
const XW={lv:0,spd:[0,7,13],nm:['off','light','strong'],dir:1};
function rwys(){const L=[{nm:'Space center',x0:600,x1:3600}];if(typeof FIELDS!=='undefined')for(const f of FIELDS)L.push({nm:f.nm,x0:f.d-f.len/2,x1:f.d+f.len/2});else L.push({nm:FIELD2.nm,x0:FIELD2.d-FIELD2.len/2,x1:FIELD2.d+FIELD2.len/2});return L}
(()=>{const oWA=windAt;windAt=(b,alt,t)=>{const w=oWA(b,alt,t);if(b!==0||!XW.lv)return w;const k=Math.sqrt(clamp(rho(b,alt)/1.2,0,1)),g=1+0.25*Math.sin(t*0.8)*Math.sin(t*0.23);return[w[0],w[1],w[2]+XW.dir*XW.spd[XW.lv]*k*g]}})();
function xwToggle(){XW.lv=(XW.lv+1)%3;XW.dir=Math.random()<0.5?1:-1;toast(XW.lv?`Crosswind ${XW.nm[XW.lv]}: about ${Math.round(XW.spd[XW.lv]*1.94)} knots from the ${XW.dir>0?'south':'north'}. Use the rudder (Q and E) to stay on the centreline.`:'Crosswind off',4500);if(XW.lv)ev('xwon')}
const RUD={v:0,keys:new Set()};
function gHere(r){try{const q=rel(r,S.t),rr=Math.hypot(q.dx,q.dy,q.dz||0),ux=q.dx/rr,uy=q.dy/rr,sv=airVel(q.b,q.dx,q.dy);return{vr:(q.vx-sv[0])*ux+(q.vy-sv[1])*uy,ve:(q.vx-sv[0])*-uy+(q.vy-sv[1])*ux}}catch(e){return{vr:0,ve:0}}}
(()=>{const oSR=stepRocket;stepRocket=(r,dt)=>{oSR(r,dt);if(r!==R||r.dead||!isPlane(r)||r.landed>=0)return;try{const air=!r.onWheels,gv=gHere(r);r._vr=gv.vr;r._ve=gv.ve;let u=0;if(RUD.keys.has('q'))u-=1;if(RUD.keys.has('e'))u+=1;if(RUD.btn)u+=RUD.btn;RUD.v=u;const spd=Math.abs(gv.ve);r.crab=r.crab||0;if(air){const wz=windAt(0,Math.max(0,radarAlt(r)),S.t)[2];if(u)r.crab=clamp(r.crab+u*0.2*dt,-0.4,0.4);else if(typeof AP!=='undefined'&&(AP.mode==='pland'||AP.mode==='land'||RUD.hold)){const vzT=clamp(-(r.z||0)*0.08,-10,10);r.crab=clamp(r.crab+clamp((vzT-(r.vz||0))/Math.max(30,spd)*1.2,-0.15,0.15)*dt,-0.4,0.4)}const k=Math.min(1,dt*4*clamp(spd/50,0.2,1));r.vz=(r.vz||0)+(wz+r.crab*spd-(r.vz||0))*k}else{r.crab*=Math.exp(-dt*3);r.vz=(r.vz||0)*Math.exp(-dt*6)}if(air&&r.maxAlt>30)r._air=(r._air||0)+dt;else if(!air&&spd<2)r._air=0}catch(e){}}})();
addEventListener('keydown',e=>{const k=(e.key||'').toLowerCase();if((k==='q'||k==='e')&&R&&isPlane(R)&&typeof flying==='function'&&flying()&&!(typeof EVA!=='undefined'&&EVA.on)){RUD.keys.add(k);e.stopPropagation()}},true);
addEventListener('keyup',e=>{RUD.keys.delete((e.key||'').toLowerCase())});
const CALLS=[[500,'500'],[100,'100'],[50,'50'],[40,'40'],[30,'30'],[20,'20'],[10,'10']];
function callSay(t){toast(t,1200);try{if(typeof SND!=='undefined'&&SND.on&&window.speechSynthesis){const u=new SpeechSynthesisUtterance(t);u.rate=1.25;u.pitch=0.8;speechSynthesis.speak(u)}}catch(e){}}
function callTick(){if(!R||R.dead||!isPlane(R)||!(typeof flying==='function'&&flying()))return;let ft;try{ft=radarAlt(R)*3.28}catch(e){return}const vr=R._vr||0;if(R.onWheels||ft>1500||vr>-0.3){if(ft>700)R._co=null;return}if(R.gearUp||!rwys().some(w=>{const x=groundX(R);return x!=null&&x>w.x0-6000&&x<w.x1+500}))return;R._co=R._co||{};for(const [h,t] of CALLS){if(ft<=h&&ft>h-(h>=100?60:8)&&!R._co[h]){R._co[h]=1;callSay(t);return}}if(ft<=8&&R._co[10]&&!R._co.ret){R._co.ret=1;callSay('Retard');if(typeof AP!=='undefined'&&/land/.test(AP.mode||''))R.thr=0;ev('callouts')}}
function landGrade(r){const x=groundX(r);if(x==null)return;const W=rwys().find(w=>x>w.x0-100&&x<w.x1+100);const vs=-(r._vrT||0),z=Math.abs(r.z||0);if(!W){toast(`Touchdown off the runway at ${vs.toFixed(1)} m/s`,4000);return}const ve=r._ve||1,td=ve>0?x-W.x0:W.x1-x;
  let p=100;p-=clamp((vs-1.5)*14,0,60);p-=clamp((z-3)*1.5,0,40);p-=td<150?clamp((150-td)*0.3,0,40):td>900?clamp((td-900)*0.04,0,40):0;if(XW.lv)p+=XW.lv*4;p=Math.round(clamp(p,0,100));const gr=p>=90?'A':p>=78?'B':p>=62?'C':p>=45?'D':'F';
  const msg=`Landing grade ${gr} (${p}/100) at ${W.nm}: sink ${vs.toFixed(1)} m/s${vs<1.2?' (butter!)':vs>3?' (firm)':''}, ${z.toFixed(0)} m off the centreline, touched down ${Math.round(td)} m past the threshold${XW.lv?', '+XW.nm[XW.lv]+' crosswind':''}`;toast(msg,7000);if(typeof mlog==='function')mlog(r,msg);LGR.last={gr,p,vs,z,td,nm:W.nm,xw:XW.lv};LGR.best=Math.max(LGR.best||0,p);ev('landgrade');if(gr==='A')ev('landA');if(XW.lv&&p>=62)ev('xwland');if(XW.lv===2&&p>=62)ev('xwstrong')}
const LGR={};
(()=>{const oW=wheels;wheels=(r,dt)=>{const was=r.onWheels;if(r===R&&isPlane(r)&&!was)r._vrT=r._vr;oW(r,dt);if(r===R&&isPlane(r)&&!was&&r.onWheels&&!r.dead&&(r._air||0)>15){r._air=0;try{landGrade(r)}catch(e){}}}})();
function fs3Init(){const bar=document.querySelector('#pfd .pfdB');if(bar&&!bar.querySelector('[data-pf3]')){const mk=(t,ti,f)=>{const b=document.createElement('button');b.dataset.pf3=t;b.textContent=t;b.title=ti;b.onpointerdown=e=>{e.stopPropagation();f(1)};b.onpointerup=b.onpointerleave=e=>{f(0)};bar.appendChild(b);return b};mk('◀ Rudder','Rudder left (Q)',v=>RUD.btn=v?-1:0);mk('Rudder ▶','Rudder right (E)',v=>RUD.btn=v?1:0);const x=document.createElement('button');x.dataset.pf3='xw';x.title='Crosswind on or off';x.onclick=e=>{e.stopPropagation();xwToggle()};bar.appendChild(x)}const xb=document.querySelector('#pfd [data-pf3=xw]');if(xb)xb.textContent='Crosswind: '+XW.nm[XW.lv]}
setInterval(()=>{try{fs3Init();callTick()}catch(e){}},100);
(()=>{const oP=pfdDraw;pfdDraw=(...a)=>{oP(...a);try{const el=$('pfd');if(!el||el.hidden||!R)return;const cv=el.querySelector('canvas'),c=cv.getContext('2d'),W=cv.clientWidth;const w=windAt(0,Math.max(0,radarAlt(R)),S.t),xw=w[2],kt=Math.round(Math.abs(xw)*1.94);c.save();c.font='bold 10px system-ui';c.textAlign='center';const X0=W/2;c.fillStyle=kt>=15?'#ffb347':'#9fe8ff';if(kt>=2)c.fillText(`XWIND ${kt} kt ${xw>0.3?'from S':xw<-0.3?'from N':''}`,X0,14);const z=R.z||0;if(Math.abs(z)>1&&radarAlt(R)<2000){c.fillStyle=Math.abs(z)>15?'#ffb347':'#cfe';c.fillText(`CENTRELINE ${Math.abs(z).toFixed(0)} m ${z>0?'S':'N'}`,X0,26)}if(Math.abs(R.crab||0)>0.005){c.fillStyle='#fff';c.fillText(`CRAB ${Math.abs(R.crab*57.3).toFixed(0)}° ${R.crab<0?'N':'S'}`,X0,38)}c.restore()}catch(e){}}})();
// ---- Black box: last 60 s of flight, graph and replay ----
const BB={buf:[],acc:0,lv:null,ga:0,gn:0,open:false,i:0,play:0,spd:1};
(()=>{const oSR=stepRocket;stepRocket=(r,dt)=>{const v0=r===R&&!r.dead?[r.vx,r.vy,r.vz||0]:null;oSR(r,dt);if(!v0||r!==R||!dt)return;try{const g=gravity(r.x,r.y,S.t,r.z),ax=(r.vx-v0[0])/dt-g[0],ay=(r.vy-v0[1])/dt-g[1],az=((r.vz||0)-v0[2])/dt-(g[2]||0);let pa=Math.hypot(ax,ay,az)/9.81;if(r.onWheels||r.landed>=0)pa=Math.max(pa,1);if(pa<40){BB.ga+=pa*dt;BB.gn+=dt}BB.acc+=dt;if(BB.acc>=0.25){BB.acc=0;const q=rel(r,S.t),B0=BODIES[q.b],rr0=Math.hypot(q.dx,q.dy,q.dz||0),sv=airVel(q.b,q.dx,q.dy),sp=Math.hypot(q.vx-sv[0],q.vy-sv[1],q.vz||0);let h=rr0-B0.R;try{if(q.b===0)h=radarAlt(r)}catch(e){}BB.buf.push({t:S.t,sp,h,g:BB.gn?BB.ga/BB.gn:1,thr:r.lit?(r.thr||0):0,x:Math.atan2(q.dy,q.dx)*B0.R,b:q.b});BB.ga=BB.gn=0;while(BB.buf.length&&S.t-BB.buf[0].t>60)BB.buf.shift();if(BB.buf.length>600)BB.buf.shift()}}catch(e){}}})();
(()=>{const oB=boom;boom=(r,why)=>{const was=r&&r.dead;oB(r,why);if(r===R&&!was&&BB.buf.length>8){BB.frozen=BB.buf.slice();setTimeout(()=>toast('Black box recovered: press Black box to see the last 60 seconds',5000),1500)}}})();
(()=>{const oL=launch;launch=(...a)=>{BB.buf=[];BB.frozen=null;return oL(...a)}})();
function bbOpen(){const D=BB.frozen||BB.buf;if(D.length<4)return toast('The black box has nothing recorded yet: fly for a few seconds first');BB.data=D.slice();BB.open=true;BB.i=BB.data.length-1;BB.play=0;let el=$('bbBox');if(!el){el=document.createElement('div');el.id='bbBox';el.style.cssText='position:fixed;inset:6% 4%;z-index:60;background:#0b1220;border:1px solid #3a4a66;border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:6px;color:#e6eefc;font:13px system-ui';el.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>Black box: last 60 seconds</b><span id="bbRead"></span><span><button class="btn" id="bbPlay">Play</button> <button class="btn" id="bbSlow">Speed 1×</button> <button class="btn" id="bbX">Close</button></span></div><canvas id="bbG" style="flex:1;min-height:0;width:100%"></canvas><canvas id="bbS" style="height:28%;width:100%"></canvas><input id="bbT" type="range" min="0" max="100" value="100" style="width:100%">';document.body.appendChild(el);$('bbX').onclick=()=>{el.hidden=true;BB.open=false};$('bbPlay').onclick=()=>{if(BB.i>=BB.data.length-1)BB.i=0;BB.play=BB.play?0:1;$('bbPlay').textContent=BB.play?'Pause':'Play'};$('bbSlow').onclick=()=>{BB.spd=BB.spd===1?0.25:BB.spd===0.25?4:1;$('bbSlow').textContent='Speed '+BB.spd+'×'};$('bbT').oninput=e=>{BB.i=Math.round(e.target.value/100*(BB.data.length-1));BB.play=0;$('bbPlay').textContent='Play'}}el.hidden=false;ev('blackbox');bbDraw()}
function bbDraw(){if(!BB.open)return;const D=BB.data,n=D.length,i=clamp(Math.round(BB.i),0,n-1),s=D[i],t0=D[0].t,t1=D[n-1].t;$('bbT').value=Math.round(i/Math.max(1,n-1)*100);$('bbRead').textContent=`T${(s.t-t1).toFixed(1)} s · ${Math.round(s.sp)} m/s · ${s.h<1e4?Math.round(s.h)+' m':(s.h/1000).toFixed(1)+' km'} · ${s.g.toFixed(1)} g · throttle ${Math.round(s.thr*100)}%`;
  const G=$('bbG'),c=G.getContext('2d'),W=G.clientWidth,H=G.clientHeight,dpr=Math.min(2,devicePixelRatio||1);G.width=W*dpr;G.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);const L=[['sp','Speed m/s','#7fd1ff'],['h','Height m','#9be37a'],['g','g-force','#ffb35c']];const X=t=>36+(t-t0)/Math.max(1,t1-t0)*(W-46);
  L.forEach(([k,nm,col],j)=>{const y0=j*H/3+14,hh=H/3-22;let mx=Math.max(...D.map(d=>d[k])),mn=Math.min(0,...D.map(d=>d[k]));if(mx-mn<1e-6)mx=mn+1;c.strokeStyle='#26324a';c.strokeRect(36,y0,W-46,hh);c.fillStyle=col;c.font='11px system-ui';c.fillText(`${nm} (max ${mx<100?mx.toFixed(1):Math.round(mx)})`,40,y0-3);c.beginPath();D.forEach((d,m)=>{const x=X(d.t),y=y0+hh-(d[k]-mn)/(mx-mn)*hh;m?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle=col;c.lineWidth=1.6;c.stroke()});c.strokeStyle='#fff8';c.beginPath();c.moveTo(X(s.t),8);c.lineTo(X(s.t),H);c.stroke();
  const S2=$('bbS'),c2=S2.getContext('2d'),W2=S2.clientWidth,H2=S2.clientHeight;S2.width=W2*dpr;S2.height=H2*dpr;c2.setTransform(dpr,0,0,dpr,0,0);c2.fillStyle='#0f1a2c';c2.fillRect(0,0,W2,H2);const xs=D.map(d=>d.x),x0=Math.min(...xs),x1=Math.max(...xs),hm=Math.max(10,...D.map(d=>d.h)),sx=Math.min((W2-20)/Math.max(1,x1-x0),(H2-16)/hm*4),PX=x=>10+(x-x0)*sx*((W2-20)/Math.max(1,(x1-x0)*sx)>1?1:1),PY=h=>H2-8-h/hm*(H2-20);c2.fillStyle='#3d5a3a';c2.fillRect(0,H2-8,W2,8);c2.beginPath();D.forEach((d,m)=>{const x=PX(d.x),y=PY(d.h);m?c2.lineTo(x,y):c2.moveTo(x,y)});c2.strokeStyle='#ffffff55';c2.stroke();c2.beginPath();D.slice(0,i+1).forEach((d,m)=>{const x=PX(d.x),y=PY(d.h);m?c2.lineTo(x,y):c2.moveTo(x,y)});c2.strokeStyle='#ffd166';c2.lineWidth=2;c2.stroke();c2.fillStyle=R&&R.dead&&i===n-1?'#ff5a4a':'#fff';c2.beginPath();c2.arc(PX(s.x),PY(s.h),4.5,0,7);c2.fill();c2.fillStyle='#9fb0cc';c2.fillText('Side view of the flight path',8,12)}
setInterval(()=>{try{if(BB.open){if(BB.play){BB.i+=0.1/0.25*BB.spd;if(BB.i>=BB.data.length-1){BB.i=BB.data.length-1;BB.play=0;$('bbPlay').textContent='Play'}}bbDraw()}const cg=$('cargoB');if(cg&&!$('bbB')){const b=document.createElement('button');b.className='btn';b.id='bbB';b.textContent='Black box';b.onclick=bbOpen;(document.getElementById('watchB')||cg).after(b)}}catch(e){}},100);
// ---- Aerial refuelling ----
const TK={d:null,p:0,h:0,z:0,v:0,dir:1,fill:0,lt:0,msg:0};
function tkPlace(d,t){const T0=BODIES[0],tc=bodyPos(0,t),tv=bodyVel(0,t),a=PAD_A0+OMEGA*t+TK.p,r=T0.R+TK.h,cx=Math.cos(a),sy=Math.sin(a);d.x=tc[0]+cx*r;d.y=tc[1]+sy*r;d.z=TK.z;const sv=airVel(0,cx*r,sy*r);d.vx=tv[0]+sv[0]-sy*TK.v*TK.dir;d.vy=tv[1]+sv[1]+cx*TK.v*TK.dir;d.vz=0;d.a=a+(TK.dir>0?Math.PI/2:-Math.PI/2);d.el=0;d.om=0;d.age=0}
function tankerCall(){if(!R||!isPlane(R)||R.dead||R.onWheels||!(typeof flying==='function'&&flying()))return toast('Call the tanker while you are flying a plane');if(TK.d){tankerGone('Tanker sent home');return}const q=rel(R,S.t);if(q.b!==0)return;const T0=BODIES[0],g=gHere(R),dir=g.ve>=0?1:-1,h=Math.hypot(q.dx,q.dy,q.dz||0)-T0.R;let p=Math.atan2(q.dy,q.dx)-OMEGA*S.t-PAD_A0;p=Math.atan2(Math.sin(p),Math.cos(p));TK.dir=dir;TK.v=clamp(Math.abs(g.ve)*0.92,55,230);TK.h=Math.max(h+15,600);TK.z=R.z||0;TK.p=p+dir*900/T0.R;const pr=PRESETS.freighter||PRESETS.jet;const d={parts:pr.parts.slice(),side:(pr.side||[]).map(s=>({...s})),fuel:pr.parts.map(()=>0),x:0,y:0,z:0,vx:0,vy:0,vz:0,a:0,el:0,om:0,age:0,tk:1};tkPlace(d,S.t);TK.d=d;TK.fill=0;DEB.push(d);toast(`Tanker on station 900 m ahead at ${Math.round(TK.h)} m, flying ${Math.round(TK.v)} m/s. Fly 30 to 70 m behind it and 3 to 12 m below to take on fuel.`,7000);ev('tankercall')}
function tankerGone(m){if(TK.d){TK.d.dead=true;const i=DEB.indexOf(TK.d);if(i>=0)DEB.splice(i,1)}TK.d=null;if(m)toast(m,3000)}
(()=>{const oD=stepDebris;stepDebris=dt=>{const d=TK.d;if(!d){oD(dt);return}const i=DEB.indexOf(d);if(i>=0)DEB.splice(i,1);oD(dt);TK.p+=TK.dir*TK.v/(BODIES[0].R+TK.h)*dt;tkPlace(d,S.t+dt);if(!R||R.dead||!isPlane(R)){tankerGone();return}DEB.push(d)}})();
(()=>{const oL=launch;launch=(...a)=>{tankerGone();return oL(...a)}})();
function tkRel(){const d=TK.d;if(!d||!R)return null;const q=rel(R,S.t),rr=Math.hypot(q.dx,q.dy),ux=q.dx/rr,uy=q.dy/rr,ex=-uy*TK.dir,ey=ux*TK.dir,dx=d.x-R.x,dy=d.y-R.y,along=dx*ex+dy*ey,up=dx*ux+dy*uy,side=(d.z||0)-(R.z||0),cl=(R.vx-d.vx)*ex+(R.vy-d.vy)*ey;return{along,up,side,cl}}
function tankerTick(){if(!TK.d)return;const k=tkRel();if(!k)return;const now=S.t,dt=clamp(now-(TK.lt||now),0,2);TK.lt=now;if(Math.hypot(k.along,k.up)>40000){tankerGone('The tanker is too far away and has gone home');return}const ok=k.along>30&&k.along<70&&k.up>3&&k.up<12&&Math.abs(k.side)<12&&Math.abs(k.cl)<4;TK.ok=ok;if(ok&&dt>0){let room=0;const tk=[];R.parts.forEach((p,i)=>{const c=PT[p].fuel||0;if(PT[p].k==='tank'||c>0){room+=Math.max(0,c-R.fuel[i]);if(c>R.fuel[i])tk.push(i)}});if(room<=1e-3){if(TK.fill>0.05){toast(`Tanks full: took on ${TK.fill.toFixed(2)} t of fuel. Well flown!`,5000);ev('refuel');TK.fill=0}return}const rate=0.12*dt;let give=Math.min(rate,room);for(const i of tk){const c=PT[R.parts[i]].fuel,add=Math.min(c-R.fuel[i],give);R.fuel[i]+=add;give-=add;TK.fill+=add;if(give<=0)break}if(!TK.msg){TK.msg=1;toast('Contact! Taking on fuel: hold your position',3000)}}else if(TK.msg&&!ok){TK.msg=0;if(TK.fill>0.05){toast(`Disconnected after ${TK.fill.toFixed(2)} t of fuel`,3000);if(TK.fill>0.3)ev('refuel');TK.fill=0}}}
setInterval(()=>{try{tankerTick();const cg=$('cargoB');if(cg&&!$('tkB')){const b=document.createElement('button');b.className='btn';b.id='tkB';b.onclick=tankerCall;cg.after(b)}const b=$('tkB');if(b){b.hidden=!(R&&isPlane(R));b.textContent=TK.d?'Send tanker home':'Call tanker'}}catch(e){}},100);
setInterval(()=>{try{let h=$('tkHud');const show=TK.d&&R&&!R.dead&&typeof flying==='function'&&flying();if(!show){if(h)h.hidden=true;return}if(!h){h=document.createElement('div');h.id='tkHud';h.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:30;background:#0b1220d9;border:1px solid #3a4a66;border-radius:10px;padding:6px 12px;font:600 13px system-ui;color:#ffd36b;text-align:center;pointer-events:none;max-width:92vw';document.body.appendChild(h)}h.hidden=false;const k=tkRel();if(!k)return;const f=v=>Math.abs(v)<1000?Math.round(Math.abs(v))+' m':(Math.abs(v)/1000).toFixed(1)+' km';h.style.color=TK.ok?'#7dff9a':'#ffd36b';h.innerHTML=TK.ok?`REFUELLING: +${TK.fill.toFixed(2)} t, hold steady`:`Tanker: ${f(k.along)} ${k.along>=0?'ahead':'behind'} · ${f(k.up)} ${k.up>=0?'above':'below'} · ${Math.abs(k.side).toFixed(0)} m ${k.side*TK.dir>0?'right':'left'} · closing ${k.cl.toFixed(1)} m/s<br><small style="color:#9fb0cc">Target: 30-70 m behind, 3-12 m below, closing under 4 m/s</small>`}catch(e){}},150);
