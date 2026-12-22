/* ===== a10: detailed airliners. One generator draws every jet airliner: shaped nose and tail, painted windows,
   doors and cockpit glass, engines with fans, spinners and exhausts, winglets, flap-track fairings and multi-wheel gear ===== */
const JET={
  // L length, R fuselage radius, sy height scale, b span, cr/ct root/tip chord, sw sweep, dh dihedral, eng [[x,R]...], fin [h,cr,ct], hs [span,cr,ct],
  // tip 'sharklet'|'winglet'|'raked'|'fence', deck 1|2, hump length fraction, gear 'n'|'w'|'w6'|'j', doors u positions, title
  albatross:{L:36.5,R:2.05,sy:1.04,b:34,cr:7.2,ct:1.6,sw:26,dh:5,eng:[[5.7,1.02]],fin:[7,6.5,2.4],hs:[6.2,4,1.6],tip:'winglet',gear:'n',doors:[0.1,0.4,0.92],title:'AILERON AIR'},
  a320:{L:37.6,R:1.98,sy:1.06,b:35.8,cr:6.4,ct:1.55,sw:25,dh:5,eng:[[5.75,1.1]],fin:[6.2,6.0,2.3],hs:[6.25,3.9,1.5],tip:'sharklet',gear:'n',doors:[0.11,0.42,0.47,0.92],title:'AILERON'},
  b738:{L:39.5,R:1.88,sy:1.08,b:35.8,cr:6.6,ct:1.4,sw:25,dh:6,eng:[[4.95,1.02,0.86]],fin:[6.6,6.3,2.1],hs:[6.6,3.9,1.3],tip:'winglet',gear:'n',doors:[0.1,0.41,0.46,0.93],title:'AILERON'},
  a350:{L:66.8,R:2.98,sy:1.05,b:64.75,cr:11.5,ct:2.6,sw:31,dh:6,eng:[[10.5,1.75]],fin:[9.4,10.5,3.6],hs:[9.6,6.2,2.2],tip:'curved',gear:'w',doors:[0.09,0.28,0.55,0.9],title:'AILERON'},
  b77w:{clr:3.5,L:73.9,R:3.1,sy:1.04,b:64.8,cr:12,ct:2.6,sw:31.6,dh:6,eng:[[9.6,1.98]],fin:[9.3,10.8,3.8],hs:[10.8,6.6,2.4],tip:'raked',gear:'w6',doors:[0.08,0.24,0.5,0.67,0.92],title:'AILERON'},
  condor:{L:66,R:3.25,sy:1.05,b:64,cr:13,ct:3.2,sw:37.5,dh:7,eng:[[12,1.32],[21.2,1.32]],fin:[10,10.5,3.8],hs:[10.8,6.8,2.4],tip:'winglet',gear:'j',hump:0.33,doors:[0.1,0.27,0.48,0.66,0.88],title:'AILERON AIR'},
  b744:{L:70.6,R:3.25,sy:1.05,b:64.4,cr:13.2,ct:3.2,sw:37.5,dh:7,eng:[[12.1,1.35],[21.4,1.35]],fin:[10.6,11,3.8],hs:[11,7,2.4],tip:'winglet',gear:'j',hump:0.33,doors:[0.09,0.25,0.46,0.64,0.88],title:'AILERON'},
  a380:{L:72.7,R:3.55,sy:1.2,b:79.8,cr:17.5,ct:4.0,sw:33.5,dh:5.5,eng:[[15.0,1.55],[25.5,1.5]],fin:[13.6,14,4.6],hs:[15.3,9.5,3.0],tip:'fence',gear:'j',deck:2,doors:[0.1,0.27,0.5,0.7,0.88],title:'AILERON'}};
const JTEX={};
function jetLivery(id,A,J){if(JTEX[id])return JTEX[id];const W=2048,H=512,L=J.L,R=J.R,TAU=Math.PI*2,c1=A.col2||'#1d4fa8',c2=A.col||'#ffffff';
  const X=u=>u*W,Y=th=>(1-th/TAU)*H,pxU=m=>m/L*W,pxT=m=>m/(R*TAU)*H;
  const c=cnv(W,H,(g)=>{g.fillStyle='#f5f6f4';g.fillRect(0,0,W,H);
    // belly in light grey
    g.fillStyle='#c9ced4';g.fillRect(0,Y(0.95),W,H-Y(0.95));g.fillRect(0,0,W,Y(TAU-0.95));
    // tail swoosh and cheatline in the airline colour
    g.fillStyle=c1;for(const sgn of [1,-1]){g.beginPath();const th=u=>Math.PI+sgn*(0.25+Math.pow(Math.max(0,(u-0.6)/0.4),1.3)*2.0);g.moveTo(X(0.6),Y(Math.PI+sgn*0.25));for(let u=0.6;u<=1.001;u+=0.02)g.lineTo(X(u),Y(th(u)));g.lineTo(X(1),Y(Math.PI));g.lineTo(X(0.6),Y(Math.PI));g.closePath();g.fill()}
    const hw=0.2,wr=Math.PI/2+Math.asin(hw),wl=1.5*Math.PI-Math.asin(hw),hw2=0.62,wr2=Math.PI/2+Math.asin(hw2),wl2=1.5*Math.PI-Math.asin(hw2);
    for(const [t0,d] of [[wr,-1],[wl,1]]){g.fillStyle=c1;const ty=t0+d*pxT(0.0)/H*TAU;g.fillRect(X(0.07),Y(t0+d*0.3)-pxT(0.22)/2,X(0.86)-X(0.07),pxT(0.22))}
    // windows: rounded, with gaps at the doors
    const rows=J.deck===2?[[wr,1],[wl,1],[wr2,0.9],[wl2,0.9]]:[[wr,1],[wl,1]],ww=pxU(0.26),wh=pxT(0.36),pitch=pxU(0.53);
    const rr=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
    for(const [t,k] of rows){const y=Y(t)-wh/2;for(let x=X(0.135);x<X(0.86);x+=pitch){const u=x/W;if(J.doors.some(d=>Math.abs(u-d)<pxU(1.1)/W))continue;if(J.hump&&k===1&&false)continue;rr(x,y,ww,wh,Math.min(ww,wh)*0.45);g.fillStyle='#1b2733';g.fill();g.fillStyle='rgba(255,255,255,.18)';g.fillRect(x+ww*0.2,y+wh*0.15,ww*0.25,wh*0.3)}}
    // doors
    g.strokeStyle='rgba(60,70,80,.55)';g.lineWidth=2;for(const d of J.doors)for(const t of (J.deck===2?[wr,wl,wr2,wl2]:[wr,wl])){const w=pxU(d>0.4&&d<0.5&&J.L<45?0.55:0.95),h=pxT(d>0.4&&d<0.5&&J.L<45?0.95:1.85);rr(X(d)-w/2,Y(t)-h*0.42,w,h,w*0.2);g.stroke();g.fillStyle='#1b2733';g.fillRect(X(d)-w*0.18,Y(t)-h*0.3,w*0.36,h*0.2)}
    // cockpit glass
    const uc=pxU(J.R*1.55)/W,uc2=uc+pxU(1.25)/W;g.fillStyle='#111a22';
    for(const [a,b] of [[0.14,0.52],[0.6,1.0],[-0.52,-0.14],[-1.0,-0.6]]){g.beginPath();g.moveTo(X(uc),Y(Math.PI+a));g.lineTo(X(uc2),Y(Math.PI+a*1.05));g.lineTo(X(uc2),Y(Math.PI+b*1.08));g.lineTo(X(uc+0.004),Y(Math.PI+b));g.closePath();g.fill()}
    g.fillStyle='rgba(150,190,220,.22)';g.fillRect(X(uc)+2,Y(Math.PI+0.5),X(uc2)-X(uc)-4,3);
    // radome line, titles and registration
    g.strokeStyle='rgba(90,95,100,.5)';g.beginPath();g.moveTo(X(pxU(J.R*0.9)/W),0);g.lineTo(X(pxU(J.R*0.9)/W),H);g.stroke();
    g.fillStyle=c1;const fs=pxT(0.9);g.font=`bold ${Math.round(fs)}px Arial, sans-serif`;g.textBaseline='middle';
    const title=J.title,tw=g.measureText(title).width,tx=X(0.3),tyR=Y((J.deck===2?wr2:wr)+0.42),tyL=Y((J.deck===2?wl2:wl)-0.42);
    g.save();g.translate(tx+tw,tyR);g.scale(-1,1);g.fillText(title,0,0);g.restore();g.save();g.translate(tx,tyL);g.scale(1,-1);g.fillText(title,0,0);g.restore();
    g.fillStyle='#4a5560';g.font=`bold ${Math.round(pxT(0.35))}px Arial`;const reg='AL-'+id.toUpperCase().slice(0,3);g.save();g.translate(X(0.9)+60,Y(wr+0.5));g.scale(-1,1);g.fillText(reg,0,0);g.restore();g.save();g.translate(X(0.9),Y(wl-0.5));g.scale(1,-1);g.fillText(reg,0,0);g.restore()});
  const t=ctex(c);t.anisotropy=8;return JTEX[id]=t}
let FANTEX=null;
function fanTex(){if(FANTEX)return FANTEX;FANTEX=ctex(cnv(256,256,(g,w,h)=>{const r=g.createRadialGradient(128,128,10,128,128,128);r.addColorStop(0,'#3a4048');r.addColorStop(1,'#15181c');g.fillStyle=r;g.fillRect(0,0,w,h);g.strokeStyle='#7b838c';g.lineWidth=5;
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2;g.beginPath();g.moveTo(128+Math.cos(a)*30,128+Math.sin(a)*30);g.quadraticCurveTo(128+Math.cos(a+0.25)*80,128+Math.sin(a+0.25)*80,128+Math.cos(a+0.4)*126,128+Math.sin(a+0.4)*126);g.stroke()}}));return FANTEX}
/* fuselage: stations along the body, round with a drooped nose and an upswept tail cone; texture u along, v around */
function jetFuseGeo(J,z0){const L=J.L,R=J.R,sy=J.sy,Ln=R*2.3,Lt=R*3.6,NS=90,NR=44,pos=[],uv=[],idx=[];
  for(let i=0;i<=NS;i++){const s=i/NS,z=z0+s*L,d=s*L;let r=R,yc=0;
    if(d<Ln){const t=d/Ln;r=R*Math.pow(1-Math.pow(1-t,2.15),0.5);yc=-R*0.22*Math.pow(1-t,2)}
    else if(d>L-Lt){const t=(d-(L-Lt))/Lt;r=R*(1-t)+R*0.14*t;r=lerp(R,R*0.14,Math.pow(t,1.15));yc=(R-r)*0.88*Math.pow(t,0.9)*0.98}
    r=Math.max(r,0.02);
    for(let j=0;j<=NR;j++){const th=j/NR*Math.PI*2,x=Math.sin(th)*r,y=-Math.cos(th)*r*sy+yc;pos.push(x,y,z);uv.push(s,th/(Math.PI*2))}}
  for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+1,c=a+NR+1,d=c+1;idx.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
function jetEngine(J,A,M,Re,flat,lipMat){const G=new THREE.Group(),Le=Re*3.3,cowl=new THREE.MeshPhysicalMaterial({color:A.col2&&J.engCol?A.col2:0xf1f2f2,roughness:0.3,metalness:0.1,clearcoat:0.7,clearcoatRoughness:0.2});
  const n=fuse([[Le/2,Re*0.93],[Le/2-Re*0.25,Re*1.0],[0,Re*1.03],[-Le*0.32,Re*0.9],[-Le/2,Re*0.62]],cowl,1,flat||1);G.add(n);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(Re*0.93,Re*0.07,8,32),lipMat);lip.position.z=-Le/2+0.02;G.add(lip);
  const fan=new THREE.Mesh(new THREE.CircleGeometry(Re*0.88,32),new THREE.MeshStandardMaterial({map:fanTex(),roughness:0.4,metalness:0.6}));fan.position.z=-Le/2+Re*0.35;fan.rotation.y=Math.PI;fan.scale.y=flat||1;G.add(fan);
  const sp=new THREE.Mesh(new THREE.ConeGeometry(Re*0.24,Re*0.5,16),new THREE.MeshStandardMaterial({color:0x2a2e33,roughness:0.35,metalness:0.7}));sp.rotation.x=-Math.PI/2;sp.position.z=-Le/2+Re*0.12;G.add(sp);
  const ex=new THREE.Mesh(new THREE.ConeGeometry(Re*0.42,Re*1.1,18),new THREE.MeshStandardMaterial({color:0x8a8f96,roughness:0.35,metalness:0.9}));ex.rotation.x=Math.PI/2;ex.position.z=Le/2+Re*0.45;G.add(ex);
  const noz=new THREE.Mesh(new THREE.CylinderGeometry(Re*0.6,Re*0.64,Re*0.5,24,1,true),new THREE.MeshStandardMaterial({color:0x5c6168,roughness:0.4,metalness:0.85,side:THREE.DoubleSide}));noz.rotation.x=Math.PI/2;noz.position.z=Le/2;G.add(noz);
  G.traverse(o=>{if(o.isMesh)o.castShadow=true});G.userData.Le=Le;return G}
// a rudder that fills the back of the fin exactly: hinge line at (1-f) of the chord, from height y0 to y1 (fractions)
function rudderFit(h,cr,ct,sw,y0,y1,f,mat){const zLE=y=>-lerp(cr,ct,y/h)*0.25+Math.tan(sw*DEG)*y,zTE=y=>zLE(y)+lerp(cr,ct,y/h),zH=y=>zTE(y)-f*lerp(cr,ct,y/h);
  const a=y0*h,b=y1*h,ym=(a+b)/2,zm=zH(ym),sh=new THREE.Shape();sh.moveTo(zH(a)-zm,a-ym);sh.lineTo(zTE(a)-zm,a-ym);sh.lineTo(zTE(b)-zm,b-ym);sh.lineTo(zH(b)-zm,b-ym);sh.closePath();
  const th=Math.max(0.04,lerp(cr,ct,0.5)*0.035),g=new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(th/2,0,0);
  const rp=new THREE.Group();rp.position.set(0,ym,zm);const m=new THREE.Mesh(g,mat);m.castShadow=true;rp.add(m);rp.userData={key:'rud'};return rp}
function buildJet(id,A,J,M){const G=new THREE.Group(),U={ctl:[],props:[],gear:[],flaps:[],spoil:[]};G.userData=U;const R=J.R,sy=J.sy,L=J.L,z0=-0.52*L,half=J.b/2;
  const skin=new THREE.MeshPhysicalMaterial({map:jetLivery(id,A,J),roughness:0.3,metalness:0.06,clearcoat:0.8,clearcoatRoughness:0.18});
  const body=new THREE.Mesh(jetFuseGeo(J,z0),skin);body.castShadow=true;body.receiveShadow=true;G.add(body);
  const wingMat=new THREE.MeshPhysicalMaterial({color:0xc9ccd0,roughness:0.55,metalness:0.08,clearcoat:0.15,envMapIntensity:0.6}),livery=paint(A.col2||'#1d4fa8'),lipM=new THREE.MeshStandardMaterial({color:0xc9ced4,roughness:0.25,metalness:0.95});
  // upper deck hump (747 style)
  if(J.hump){const hl=J.hump*L,hz=z0+R*1.0;const hm=fuse([[0,0.3],[R*0.9,R*0.78],[hl*0.5,R*0.8],[hl*0.92,R*0.62],[hl,0.2]].map(([d,r])=>[-(hz+d),r]),skin.clone(),0.78,0.95,R*sy*0.52);
    hm.material.map=null;hm.material.color.set(0xf5f6f4);G.add(hm);
    const winM=new THREE.MeshBasicMaterial({color:0x1b2733});for(const s of [1,-1])for(let k=0;k<8;k++){const w=new THREE.Mesh(new THREE.PlaneGeometry(0.26,0.34),winM);w.position.set(s*R*0.56,R*sy*0.9,hz+R*1.9+k*0.6);w.rotation.y=s*Math.PI/2;G.add(w)}}
  // belly fairing
  const bf=fuse([[J.cr*0.9,0.2],[J.cr*0.55,R*0.7],[-J.cr*0.4,R*0.72],[-J.cr*1.1,0.3]],wingMat,1.35,0.5,-R*sy*0.72);bf.position.z=J.cr*0.15;G.add(bf);
  // wings
  const wy=-R*sy*0.55,th=J.L>50?0.13:0.12,W=wing(half,J.cr,J.ct,th,J.sw,J.dh,wingMat,[0.66,0.88,0.22,'ail']);W.position.set(0,wy,0);G.add(W);if(W.userData.ctl)U.ctl.push(...W.userData.ctl);
  const tipX=half,tipY=wy+Math.tan(J.dh*DEG)*half,tipZ=-J.ct*0.25+Math.tan(J.sw*DEG)*half;
  for(const s of [1,-1]){
    // winglets
    if(J.tip!=='raked'){const h=J.tip==='sharklet'?2.4:J.tip==='winglet'?(J.L>50?5.5:2.5):J.tip==='curved'?3.2:1.6;const wl=new THREE.Mesh(finGeo(h,J.ct*(J.tip==='fence'?1.1:0.85),J.ct*(J.tip==='fence'?0.6:0.3),J.tip==='fence'?20:38,0.09),J.tip==='fence'?wingMat:livery);
      wl.position.set(s*tipX,tipY,tipZ+J.ct*0.2);wl.rotation.z=-s*(J.tip==='sharklet'||J.tip==='curved'?0.22:0.12);if(J.tip==='fence'){wl.position.y-=h*0.45}G.add(wl)}
    // flap-track fairings
    for(const f of [0.22,0.42,0.6,0.76]){const x=f*half,c=lerp(J.cr,J.ct,f),zTE=-c*0.25+Math.tan(J.sw*DEG)*x+c,ff=new THREE.Mesh(new THREE.ConeGeometry(c*0.06,c*0.55,8),wingMat);ff.rotation.x=Math.PI/2;ff.scale.x=0.7;ff.position.set(s*x,wy+Math.tan(J.dh*DEG)*x-c*0.07,zTE-c*0.05);G.add(ff)}
    // flaps and spoilers (moving parts)
    const fx=half*0.33,fc=lerp(J.cr,J.ct,0.33),fz=-fc*0.25+Math.tan(J.sw*DEG)*fx+fc*0.78,fp=new THREE.Group();fp.position.set(s*fx,wy+Math.tan(J.dh*DEG)*fx-0.05,fz);const fb=new THREE.Mesh(new THREE.BoxGeometry(half*0.42,fc*0.025,fc*0.24),wingMat);fb.position.z=fc*0.12;fb.rotation.y=-s*J.sw*DEG*0.55;fp.add(fb);G.add(fp);U.flaps.push(fp);
    const sp=new THREE.Group();sp.position.set(s*half*0.42,wy+Math.tan(J.dh*DEG)*half*0.42+fc*0.05,fz-fc*0.22);const sb=new THREE.Mesh(new THREE.BoxGeometry(half*0.3,0.05,fc*0.16),wingMat);sb.position.z=fc*0.08;sb.rotation.y=-s*J.sw*DEG*0.55;sp.add(sb);G.add(sp);U.spoil.push(sp);
    // engines on pylons
    for(const [ex,Re,flat] of J.eng){const c=lerp(J.cr,J.ct,ex/half),zLE=-c*0.25+Math.tan(J.sw*DEG)*ex,yW=wy+Math.tan(J.dh*DEG)*ex,E=jetEngine(J,A,M,Re,flat,lipM),Le=E.userData.Le;
      const ey=yW-Re*(flat||1)-Re*0.35,ez=zLE-Le*0.22;E.position.set(s*ex,ey,ez);G.add(E);
      const py=new THREE.Mesh(new THREE.BoxGeometry(Re*0.28,(yW-ey)-Re*0.4,Le*0.95),wingMat);py.position.set(s*ex,(yW+ey+Re*0.6)/2,ez+Le*0.12);G.add(py)}}
  // tail: fin with rudder, stabiliser with elevators
  const [fh,fcr,fct]=J.fin,finZ=z0+L-fcr*1.05-R*0.4,finY=R*sy*0.85;const fin=new THREE.Mesh(finGeo(fh,fcr,fct,40,0.1),livery);fin.position.set(0,finY,finZ);fin.castShadow=true;G.add(fin);
  const rp=rudderFit(fh,fcr,fct,40,0.06,0.9,0.28,livery);rp.position.x=0;rp.position.y+=finY;rp.position.z+=finZ;G.add(rp);U.ctl.push(rp);
  const logo=ctex(cnv(128,128,(g)=>{g.fillStyle='#ffffff';g.beginPath();g.arc(64,64,52,0,7);g.fill();g.fillStyle=A.col2||'#1d4fa8';g.beginPath();g.moveTo(30,80);g.quadraticCurveTo(64,20,100,44);g.quadraticCurveTo(70,50,52,88);g.closePath();g.fill()}));
  for(const s of [1,-1]){const lg=new THREE.Mesh(new THREE.CircleGeometry(fh*0.17,24),new THREE.MeshStandardMaterial({map:logo,transparent:true,roughness:0.4}));lg.position.set(s*0.13,finY+fh*0.5,finZ+fcr*0.35+Math.tan(40*DEG)*fh*0.5*0.9);lg.rotation.y=s*Math.PI/2;G.add(lg)}
  const [hsS,hsC,hsT]=J.hs,hsZ=z0+L-hsC*1.25-R*0.35,HS=wing(hsS,hsC,hsT,0.1,J.sw+3,J.L>50?7:6,wingMat,[0.05,0.95,0.3,'elev']);HS.position.set(0,R*sy*0.05,hsZ);G.add(HS);if(HS.userData.ctl)U.ctl.push(...HS.userData.ctl);
  // landing gear: nose, wing (and body) legs; bogies are pairs of twin legs
  const bot=-R*sy,clr=J.clr||(J.L>50?2.75:2.05),wr=J.L>50?0.66:0.58,nz=z0+L*0.12;const leg=(x,z,r,tw)=>{const y0=bot*0.55,len=(bot-clr+r)-y0;U.gear.push(gearLeg(x,y0,z,-len,r,tw))};
  leg(0,nz,wr*0.72,true);const mz=J.cr*0.36,mx=J.L>50?R*1.75:R*1.92;
  if(J.gear==='n'){leg(mx,mz,wr,true);leg(-mx,mz,wr,true)}
  else if(J.gear==='w'){for(const s of [1,-1])for(const dz of [-0.85,0.85])leg(s*mx,mz+dz,wr,true)}
  else if(J.gear==='w6'){for(const s of [1,-1])for(const dz of [-1.45,0,1.45])leg(s*mx,mz+dz,wr,true)}
  else{for(const s of [1,-1]){for(const dz of [-0.8,0.8])leg(s*mx,mz-0.6+dz,wr,true);for(const dz of [-0.8,0.8])leg(s*R*0.5,mz+3.2+dz,wr,true)}}
  navLights(G,J.b,z0+L-0.3,R*sy*0.2);U.gear.forEach(g=>{if(!g.parent)G.add(g);g.userData.y0=g.position.y});G.traverse(o=>{if(o.isMesh){o.castShadow=true}});return G}
(function(){const bAC=buildAC;buildAC=function(id,fp){const A=ACS[id],J=JET[id];if(!J)return bAC(id,fp);mats();return buildJet(id,A,J,MAT)};
  // where the pilots sit
  for(const id in JET){const J=JET[id],A=ACS[id];if(!A)continue;A.seat=[-J.R*0.26,J.R*J.sy*0.32,-0.52*J.L+J.R*1.95];delete A.sc}})();
