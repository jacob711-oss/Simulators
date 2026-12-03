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
  const jets=[];bottomSec(r).forEach(i=>{if(PT[r.parts[i]].k==='jet')jets.push({thr:PT[r.parts[i]].thr,isp:PT[r.parts[i]].isp[0]})});sideOnBottom(r).forEach(i=>{const P=sideP(r.side[i]);if(P.k==='jet')jets.push({thr:P.thr*(r.side[i].sym||1),isp:P.isp[0]})});
  if(jets.length&&r.thr>0&&air){const fl=liquid(r);if(fl>0){const k=jetFactor(den,r.mach||0);for(const j of jets){const f=j.thr*r.thr*k,md=j.thr*r.thr/(j.isp*G0)*dt;let need=md;for(const ii of bottomSec(r)){if(PT[r.parts[ii]].k!=='tank'||need<=0)continue;const take=Math.min(r.fuel[ii],need*r.fuel[ii]/fl+1e-9);r.fuel[ii]-=take;need-=take}F+=f}}}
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
  let facing=-(dn[0]*ux+dn[1]*uy)*(r.inv?-1:1);const gd=gearDepth(r);{const hc=rr0-B0.R-groundH(q.b,Math.atan2(q.dy,q.dx),t);if(facing<-0.4&&hc<120&&hc>-1){r.inv=!r.inv;facing=-facing;callout('Rolled upright for landing',r.x,r.y,'#8fc6ff')}}const cont=rr0-B0.R-groundH(q.b,Math.atan2(q.dy,q.dx),t)-gd*Math.max(0.2,facing);r.onWheels=false;if((cont>0.05&&!(cont<4&&S.t-(r.whT||-99)<0.6))||facing<0.5)return;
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
