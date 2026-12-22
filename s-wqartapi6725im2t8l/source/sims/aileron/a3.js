
// ================= aircraft: models and the flight model =================
/* Five original aircraft. Body frame: nose is -Z, up is +Y, right wing is +X. Units are metres, kg, N and W. */
const ACS={
 wren:{name:'Wren',kind:'Light single prop',desc:'A forgiving 4-seat high-wing trainer. The best first plane.',m:1050,S:16,b:11,c:1.5,CL0:0.3,CLa:5.0,CLmax:1.55,flapCL:0.55,CD0:0.036,k:0.055,gearCD:0,flapCD:0.045,P:120e3,T0:3300,eng:'prop',n:1,
   Vc:56,Vr:55,Vref:65,Vne:165,flaps:[0,10,20,30],retract:false,maxG:5.7,sink:4.2,pitch:[6,0.3,3.4],roll:[3.5,4],yaw:[3,2,0.6,1.2],col:'#c0392b',col2:'#1f3a5f',fuel:0,seat:[0,0.55,-0.9]},
 swallow:{name:'Swallow',kind:'Jet trainer',desc:'A nimble two-seat jet. Quick rolls, high speed, aerobatics.',m:5200,S:21,b:9.6,c:2.3,CL0:0.12,CLa:4.6,CLmax:1.3,flapCL:0.45,CD0:0.021,k:0.09,gearCD:0.015,flapCD:0.04,T:19000,eng:'jet',n:1,
   Vc:170,Vr:125,Vref:130,Vne:470,flaps:[0,15,40],retract:true,maxG:8,sink:4,pitch:[5,0.32,3.6],roll:[5,3.6],yaw:[2.5,1.8,0.5,1],col:'#e8a317',col2:'#2b2f36',seat:[0,1.15,-2.3]},
 heron:{name:'Heron',kind:'Twin turboprop',desc:'A rugged 19-seat commuter. Short runways, mountain strips, islands.',m:11500,S:48,b:22,c:2.2,CL0:0.35,CLa:5.2,CLmax:1.6,flapCL:0.8,CD0:0.029,k:0.045,gearCD:0.02,flapCD:0.06,P:2*1500e3,T0:2*26000,eng:'tprop',n:2,
   Vc:120,Vr:100,Vref:110,Vne:290,flaps:[0,10,20,35],retract:true,maxG:3.8,sink:3.8,pitch:[3.5,0.28,2.8],roll:[1.2,2.4],yaw:[2.2,1.6,0.45,1],col:'#2e86c1',col2:'#f2f2f2',seat:[-0.5,1.0,-6.8]},
 albatross:{name:'Albatross',kind:'Twin-jet airliner',desc:'A 180-seat airliner with an autopilot that can fly the ILS for you.',m:64000,S:124,b:34,c:4.2,CL0:0.22,CLa:5.4,CLmax:1.45,flapCL:1.0,CD0:0.021,k:0.042,gearCD:0.018,flapCD:0.07,T:2*112000,eng:'jet',n:2,
   Vc:230,Vr:150,Vref:140,Vne:350,flaps:[0,5,15,25,40],retract:true,maxG:3.2,sink:3.4,pitch:[2.4,0.24,2.1],roll:[0.45,1.5],yaw:[1.6,1.2,0.3,0.8],col:'#14a085',col2:'#ffffff',seat:[-0.55,1.2,-15.6],spoil:true},
 robin:{name:'Robin',kind:'Aerobatic two-seater',desc:'A low-wing sport plane that rolls fast and loves loops.',m:900,S:12,b:8.5,c:1.45,CL0:0.25,CLa:5.0,CLmax:1.5,flapCL:0.45,CD0:0.03,k:0.06,gearCD:0,flapCD:0.04,P:135e3,T0:3600,eng:'prop',n:1,
   Vc:62,Vr:55,Vref:65,Vne:190,flaps:[0,15,30],retract:false,maxG:6,sink:4.2,pitch:[6.5,0.32,3.4],roll:[6,3.4],yaw:[3,2,0.7,1.1],col:'#2459c4',col2:'#f2c230',fuel:0,seat:[0,0.5,-0.3]},
 mallard:{name:'Mallard',kind:'Bush plane',desc:'Big tyres and huge flaps. Lands on short dirt strips and mountain fields.',m:2400,S:25,b:15.9,c:1.6,CL0:0.35,CLa:5.2,CLmax:1.75,flapCL:0.95,CD0:0.04,k:0.05,gearCD:0,flapCD:0.07,P:500e3,T0:11000,eng:'tprop',n:1,
   Vc:80,Vr:48,Vref:58,Vne:175,flaps:[0,10,20,40],retract:false,maxG:4.4,sink:4.5,pitch:[5,0.3,3.2],roll:[2.6,3.2],yaw:[2.6,1.8,0.6,1.2],col:'#e2761b',col2:'#2d3a2e',seat:[0,0.75,-1.2]},
 kestrel:{name:'Kestrel',kind:'Business jet',desc:'A fast twin-jet for eight. Climbs high and cruises near the speed of sound.',m:9000,S:30,b:15.5,c:2.1,CL0:0.15,CLa:5.0,CLmax:1.35,flapCL:0.7,CD0:0.02,k:0.05,gearCD:0.016,flapCD:0.05,T:2*16000,eng:'jet',n:2,
   Vc:215,Vr:115,Vref:120,Vne:350,flaps:[0,15,35],retract:true,maxG:3.8,sink:3.6,pitch:[3.6,0.27,2.8],roll:[1.4,2.2],yaw:[2,1.4,0.4,0.9],col:'#7b2cbf',col2:'#e0e0e0',seat:[-0.4,0.55,-6.2],spoil:true},
 condor:{name:'Condor',kind:'Four-engine jumbo',desc:'A 400-seat giant with a hump on top. Long runways only.',m:300000,S:520,b:64,c:8.3,CL0:0.22,CLa:5.4,CLmax:1.5,flapCL:1.05,CD0:0.02,k:0.045,gearCD:0.018,flapCD:0.07,T:4*250000,eng:'jet',n:4,
   Vc:250,Vr:160,Vref:152,Vne:365,flaps:[0,10,20,30],retract:true,maxG:2.8,sink:3.2,pitch:[1.8,0.22,1.8],roll:[0.3,1.3],yaw:[1.2,1,0.25,0.7],col:'#b5121b',col2:'#ffffff',seat:[-0.6,2.6,-28.5],spoil:true},
 dragonfly:{name:'Dragonfly',kind:'Biplane',desc:'Two wings, an open cockpit and a tailwheel. Slow, draggy and great fun.',m:650,S:18,b:7.8,c:1.35,CL0:0.3,CLa:4.6,CLmax:1.45,flapCL:0.08,CD0:0.05,k:0.07,gearCD:0,flapCD:0.01,P:135e3,T0:3300,eng:'prop',n:1,
   Vc:48,Vr:42,Vref:52,Vne:120,flaps:[0,10],retract:false,maxG:6,sink:4,pitch:[6,0.32,3.4],roll:[4.5,3.8],yaw:[3.2,2.2,0.8,1.2],col:'#c9302c',col2:'#f4e3b2',seat:[0,0.45,-0.2]},
 kite:{name:'Kite',kind:'Sailplane',desc:'No engine at all. Ride rising air off ridges and under clouds.',m:420,S:11.5,b:15,c:0.8,CL0:0.35,CLa:5.6,CLmax:1.4,flapCL:0.2,CD0:0.0105,k:0.019,gearCD:0,flapCD:0.03,eng:'none',n:0,
   Vc:30,Vr:30,Vref:50,Vne:140,flaps:[0,1],retract:false,maxG:5.3,sink:3,pitch:[6,0.3,3.6],roll:[1.6,3],yaw:[2.5,1.6,0.7,1.4],col:'#f5f5f5',col2:'#d35400',seat:[0,0.35,-1.6],spoil:true,glider:true}};
const AC_ORDER=['wren','robin','dragonfly','mallard','swallow','kestrel','heron','albatross','condor','kite'];

/* ---------- mesh helpers ---------- */
const MAT={};function mats(){if(MAT.white)return MAT;
  MAT.white=new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,color:0xf2f2f0,roughness:0.32,metalness:0.05,clearcoat:0.6,clearcoatRoughness:0.25});
  MAT.metal=new THREE.MeshStandardMaterial({color:0xb8bec6,roughness:0.3,metalness:0.85});MAT.dark=new THREE.MeshStandardMaterial({color:0x1d2025,roughness:0.6,metalness:0.2});
  MAT.tyre=new THREE.MeshStandardMaterial({color:0x151515,roughness:0.9});MAT.glass=new THREE.MeshPhysicalMaterial({color:0x10202c,roughness:0.05,metalness:0.2,clearcoat:1,transparent:true,opacity:0.82,envMapIntensity:1.6});
  MAT.blur=new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:0.18,depthWrite:false,side:THREE.DoubleSide});MAT.nav={r:new THREE.MeshBasicMaterial({color:0xff2020}),g:new THREE.MeshBasicMaterial({color:0x20ff40}),w:new THREE.MeshBasicMaterial({color:0xffffff})};return MAT}
function paint(c){return new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,color:c,roughness:0.35,metalness:0.1,clearcoat:0.6,clearcoatRoughness:0.25})}
// fuselage: a lathe along -Z; prof is [[z,r],...] from tail (z>0) to nose (z<0); squash makes it oval
function fuse(prof,mat,sx,sy,yoff){const z0=prof[0][0],z1=prof[prof.length-1][0],NS=Math.max(8,Math.round(Math.abs(z0-z1)*2.2)),pts=[];for(let i=0;i<=NS;i++){const z=lerp(z0,z1,i/NS);let k=0;while(k<prof.length-2&&prof[k+1][0]>z)k++;const [za,ra]=prof[k],[zb,rb]=prof[k+1],t=clamp((z-za)/(zb-za),0,1),tt=t*t*(3-2*t);pts.push(new THREE.Vector2(Math.max(lerp(ra,rb,(ra<rb)?Math.sin(t*Math.PI/2):tt),0.001),-z))}const g=new THREE.LatheGeometry(pts,28);g.rotateX(-Math.PI/2);
  // after the turn, lathe Y becomes -Z (forward)
  const p=g.attributes.position;for(let i=0;i<p.count;i++){p.setX(i,p.getX(i)*(sx||1));p.setY(i,p.getY(i)*(sy||1)+(yoff||0))}g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;return m}
// a tapered wing panel with an airfoil section; root at x=0, tip at x=span (mirror with -1)
function wingGeo(span,cr,ct,th,sweep,dih,side){const AF=[[1,0],[0.75,0.035],[0.5,0.06],[0.3,0.07],[0.12,0.06],[0.03,0.035],[0,0],[0.03,-0.022],[0.12,-0.03],[0.3,-0.03],[0.5,-0.022],[0.75,-0.012],[1,0]];
  const pos=[],idx=[],n=AF.length;for(const [s,c] of [[0,cr],[1,ct]]){const x=s*span*side,zLE=-c*0.25+Math.tan(sweep*DEG)*s*span,y=Math.tan(dih*DEG)*s*span;for(const [u,v] of AF)pos.push(x,y+v*c*th/0.12,zLE+u*c)}
  for(let i=0;i<n-1;i++){const a=i,b=i+1,c2=n+i,d=n+i+1;if(side>0)idx.push(a,c2,b,b,c2,d);else idx.push(a,b,c2,b,d,c2)}
  // end caps
  for(let i=1;i<n/2-0.5;i++){const t=n-1-i;if(side>0){idx.push(n+i,n+t,n+i+1);idx.push(i,i+1,t)}else{idx.push(n+i,n+i+1,n+t);idx.push(i,t,i+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function wing(span,cr,ct,th,sweep,dih,mat,ctl){const G=new THREE.Group();for(const s of [1,-1]){const m=new THREE.Mesh(wingGeo(span,cr,ct,th,sweep,dih,s),mat);m.castShadow=true;G.add(m);
  if(ctl){// control surface along the trailing edge: from f0 to f1 of the span, chord fraction cf
    const [f0,f1,cf,key]=ctl,cm=(f0+f1)/2,c=lerp(cr,ct,cm),zTE=-c*0.25+Math.tan(sweep*DEG)*cm*span+c,piv=new THREE.Group();piv.position.set(s*cm*span,Math.tan(dih*DEG)*cm*span,zTE-c*cf);
    const box=new THREE.Mesh(new THREE.BoxGeometry((f1-f0)*span,c*th*0.45,c*cf),mat);box.position.z=c*cf/2;box.castShadow=true;piv.add(box);piv.userData={key,side:s};G.add(piv);(G.userData.ctl=G.userData.ctl||[]).push(piv)}}return G}
function finGeo(h,cr,ct,sweep,th){const g=wingGeo(h,cr,ct,th||0.1,sweep,0,1);g.rotateZ(Math.PI/2);return g}
function wheel(r,w){const g=new THREE.Group(),t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,16),MAT.tyre);t.rotation.z=Math.PI/2;g.add(t);const hub=new THREE.Mesh(new THREE.CylinderGeometry(r*0.5,r*0.5,w*1.05,10),MAT.metal);hub.rotation.z=Math.PI/2;g.add(hub);t.castShadow=true;return g}
function gearLeg(x,y0,z,len,r,twin){const G=new THREE.Group();G.position.set(x,y0,z);const st=new THREE.Mesh(new THREE.CylinderGeometry(r*0.18,r*0.18,len,8),MAT.metal);st.position.y=-len/2;G.add(st);
  for(const dx of twin?[-r*0.6,r*0.6]:[0]){const w=wheel(r,r*0.55);w.position.set(dx,-len,0);G.add(w)}G.traverse(o=>o.castShadow=true);return G}
function prop(r,blades,mat){const G=new THREE.Group(),hub=new THREE.Mesh(new THREE.ConeGeometry(r*0.16,r*0.4,14),mat);hub.rotation.x=-Math.PI/2;hub.position.z=-0.12;G.add(hub);const bl=new THREE.Group();
  for(let i=0;i<blades;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(r*0.12,r,0.04),MAT.dark);b.position.y=r/2;b.rotation.y=0.35;const h=new THREE.Group();h.add(b);h.rotation.z=i*2*Math.PI/blades;bl.add(h)}
  G.add(bl);const disc=new THREE.Mesh(new THREE.CircleGeometry(r,32),MAT.blur);G.add(disc);G.userData={bl,disc};return G}
function navLights(G,b,tailZ,tailY){mats();const mk=(m,x,y,z)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(0.09,6,4),m);s.position.set(x,y,z);G.add(s);return s};
  // put the red and green lights exactly on the real wingtips (the outermost points of the model)
  let tipR=null,tipL=null;try{G.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(G.matrixWorld).invert(),v=new THREE.Vector3();G.traverse(o=>{if(!o.isMesh||!o.geometry||!o.geometry.attributes.position)return;const pa=o.geometry.attributes.position,m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(m);if(!tipR||v.x>tipR.x)tipR=v.clone();if(!tipL||v.x<tipL.x)tipL=v.clone()}})}catch(e){}
  const okT=t=>t&&Math.abs(Math.abs(t.x)-b/2)<b*0.2;
  const L=[okT(tipR)?mk(MAT.nav.g,tipR.x+0.05,tipR.y,tipR.z):mk(MAT.nav.g,b/2,0,0),okT(tipL)?mk(MAT.nav.r,tipL.x-0.05,tipL.y,tipL.z):mk(MAT.nav.r,-b/2,0,0),mk(MAT.nav.w,0,tailY,tailZ)];const strobe=mk(MAT.nav.w,0,-0.2,0);strobe.scale.setScalar(1.5);G.userData.strobe=strobe;G.userData.nav=L}

/* ---------- the five builders ---------- */
function buildAC(id,forPark){const M=mats(),A=ACS[id],G=new THREE.Group(),P=paint(A.col),P2=paint(A.col2);const U={ctl:[],props:[],gear:[],flaps:[],spoil:[]};G.userData=U;
  const addW=(w,y,z)=>{w.position.set(0,y,z);G.add(w);if(w.userData.ctl)U.ctl.push(...w.userData.ctl)};
  if(id==='wren'){G.add(fuse([[4.3,0.06],[3.6,0.22],[2,0.5],[0.6,0.68],[-0.8,0.7],[-2,0.62],[-3.1,0.5],[-3.7,0.32]],M.white,0.95,1.05,0.05));
    const stripe=fuse([[2.4,0.43],[0.2,0.69],[-2.4,0.6],[-3.3,0.45]],P,0.97,0.3,0.05);G.add(stripe);
    const can=new THREE.Mesh(new THREE.SphereGeometry(0.62,18,10,0,Math.PI*2,0,Math.PI/2),M.glass);can.scale.set(1.05,0.7,1.6);can.position.set(0,0.42,-0.9);G.add(can);
    addW(wing(5.4,1.6,1.25,0.13,0,1.5,M.white,[0.55,0.95,0.24,'ail']),0.92,-0.4);const fl=wing(2.2,1.6,1.55,0.1,0,1.5,M.white);fl.visible=false;
    for(const s of [1,-1]){const st=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,2.6,6),M.metal);st.position.set(s*1.4,0.1,-0.2);st.rotation.z=s*1.07;G.add(st);
      const fp=new THREE.Group();fp.position.set(s*1.7,0.88,0.5);const fb=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.07,0.36),M.white);fb.position.z=0.18;fp.add(fb);G.add(fp);U.flaps.push(fp)}
    addW(wing(1.7,0.9,0.7,0.1,5,0,P,[0,1,0.4,'elev']),0.25,3.7);const fin=new THREE.Mesh(finGeo(1.5,1.3,0.7,28),P);fin.position.set(0,0.3,3.35);G.add(fin);
    const rp=new THREE.Group();rp.position.set(0,0.95,4.05);const rb=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.1,0.45),P);rb.position.set(0,0,0.22);rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp);
    const pr=prop(0.95,2,M.metal);pr.position.set(0,0.05,-3.85);G.add(pr);U.props.push(pr);
    U.gear.push(gearLeg(0,-0.45,-2.6,0.62,0.2),gearLeg(1.2,-0.45,0.35,0.6,0.24),gearLeg(-1.2,-0.45,0.35,0.6,0.24));navLights(G,11,4.3,0.3)}
  if(id==='swallow'){G.add(fuse([[5.6,0.35],[4,0.62],[1.5,0.72],[-1,0.72],[-3,0.6],[-4.6,0.36],[-5.6,0.05]],M.white,0.9,1.0));
    G.add(fuse([[5.62,0.3],[5.4,0.36]],M.dark));const nose=fuse([[-4.62,0.36],[-5.6,0.05]],P2);G.add(nose);
    const can=new THREE.Mesh(new THREE.SphereGeometry(0.55,18,10,0,Math.PI*2,0,Math.PI/2),M.glass);can.scale.set(0.95,1.0,3.4);can.position.set(0,0.55,-2.0);G.add(can);
    for(const s of [1,-1]){const ink=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.38,2.2,14,1,true),M.dark);ink.rotation.x=Math.PI/2;ink.position.set(s*0.75,0.05,-0.4);G.add(ink)}
    addW(wing(4.4,2.9,1.2,0.1,22,-1,M.white,[0.5,0.95,0.25,'ail']),-0.25,0.4);for(const s of [1,-1]){const fp=new THREE.Group();fp.position.set(s*1.6,-0.28,1.55);const fb=new THREE.Mesh(new THREE.BoxGeometry(1.8,0.07,0.55),M.white);fb.position.z=0.27;fp.add(fb);G.add(fp);U.flaps.push(fp)}
    addW(wing(2.2,1.5,0.7,0.08,30,-6,P,[0,1,0.4,'elev']),0.1,4.4);const fin=new THREE.Mesh(finGeo(2.1,2.3,0.8,40),P);fin.position.set(0,0.45,3.4);G.add(fin);
    const rp=new THREE.Group();rp.position.set(0,1.4,5.3);const rb=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.2,0.45),P);rb.position.z=0.22;rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(0.28,1.8,12,1,true),new THREE.MeshBasicMaterial({color:0xffa040,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));flame.rotation.x=-Math.PI/2;flame.position.z=6.5;G.add(flame);U.flame=flame;
    U.gear.push(gearLeg(0,-0.55,-3.3,1.0,0.24),gearLeg(1.25,-0.5,0.9,1.05,0.3),gearLeg(-1.25,-0.5,0.9,1.05,0.3));navLights(G,9.6,5.6,0.4)}
  if(id==='heron'){G.add(fuse([[9.6,0.1],[8.4,0.5],[5,1.15],[2,1.3],[-5,1.3],[-7.2,1.05],[-8.4,0.55],[-8.8,0.1]],M.white,1.0,1.08));
    G.add(fuse([[6,1.03],[-6.6,1.18]],P2,1.02,0.18,-0.55));const st=fuse([[7.5,0.82],[-6.8,1.25]],P,1.01,0.25,0.42);G.add(st);
    const can=new THREE.Mesh(new THREE.SphereGeometry(1.0,18,8,0,Math.PI*2,0,Math.PI/2.4),M.glass);can.scale.set(1.15,0.55,1.3);can.position.set(0,0.75,-6.9);G.add(can);
    addW(wing(11,2.6,1.3,0.15,2,1.5,M.white,[0.6,0.96,0.25,'ail']),1.35,-1.4);for(const s of [1,-1]){const fp=new THREE.Group();fp.position.set(s*2.8,1.35,0.4);const fb=new THREE.Mesh(new THREE.BoxGeometry(4.4,0.1,0.7),M.white);fb.position.z=0.35;fp.add(fb);G.add(fp);U.flaps.push(fp);
      const nc=fuse([[1.8,0.15],[0.5,0.55],[-2.2,0.55],[-2.9,0.4]],M.white);nc.position.set(s*4,1.05,-1.3);G.add(nc);const pr=prop(1.6,4,M.metal);pr.position.set(s*4,1.05,-4.25);G.add(pr);U.props.push(pr)}
    const fin=new THREE.Mesh(finGeo(3.2,3.2,1.9,36,0.12),P);fin.position.set(0,1.0,6.6);G.add(fin);addW(wing(3.4,1.7,1.0,0.1,15,0,P,[0,1,0.38,'elev']),4.2,8.9);
    const rp=new THREE.Group();rp.position.set(0,2.6,9.4);const rb=new THREE.Mesh(new THREE.BoxGeometry(0.08,2.6,0.7),P);rb.position.z=0.35;rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp);
    U.gear.push(gearLeg(0,-0.9,-6.2,1.2,0.34),gearLeg(4,0.6,-0.4,2.7,0.45,true),gearLeg(-4,0.6,-0.4,2.7,0.45,true));navLights(G,22,9.6,1.1)}
  if(id==='albatross'){const fz=[[19,0.2],[17.5,0.9],[14,1.85],[10,2.05],[-12,2.05],[-14.5,1.85],[-16.4,1.2],[-17.5,0.35]];
    const tex=ctex(cnv(1024,256,(g,w,h)=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,w,h);g.fillStyle='#c9cdd2';g.fillRect(0.36*w,0,0.28*w,h);g.fillStyle=A.col;g.fillRect(0.285*w,0,0.03*w,h);g.fillRect(0.685*w,0,0.03*w,h);
      g.fillStyle='#22313f';for(const u of [0.205,0.795])for(let v=0.18;v<0.82;v+=0.011)g.fillRect(u*w-3,v*h,6,1.6);
      g.fillStyle=A.col;g.font='bold 22px Arial';g.save();g.translate(0.22*w,0.5*h);g.rotate(Math.PI/2);g.fillText('AILERON AIR',-70,0);g.restore()}));tex.encoding=THREE.sRGBEncoding;
    G.add(fuse(fz,new THREE.MeshPhysicalMaterial({map:tex,roughness:0.32,clearcoat:0.6,clearcoatRoughness:0.25}),1,1.04));
    const ck=new THREE.Mesh(new THREE.SphereGeometry(1.4,16,8,Math.PI*0.6,Math.PI*0.8,Math.PI*0.25,Math.PI*0.2),M.dark);ck.position.set(0,0.4,-15.6);ck.rotation.y=Math.PI;G.add(ck);
    addW(wing(16.5,7.2,1.6,0.12,26,5,M.white,[0.62,0.86,0.2,'ail']),-1.0,0.0);
    for(const s of [1,-1]){const fp=new THREE.Group();fp.position.set(s*5,-0.7,4.6);const fb=new THREE.Mesh(new THREE.BoxGeometry(6.5,0.12,1.3),M.white);fb.position.z=0.65;fp.add(fb);G.add(fp);U.flaps.push(fp);
      const sp=new THREE.Group();sp.position.set(s*6.5,-0.42,3.8);const sb=new THREE.Mesh(new THREE.BoxGeometry(4.5,0.06,0.9),M.white);sb.position.z=0.45;sp.add(sb);G.add(sp);U.spoil.push(sp);
      const en=fuse([[1.6,0.55],[0.5,0.95],[-2,1.05],[-2.6,0.98]],M.white);en.position.set(s*5.7,-1.8,-3.2);G.add(en);const fan=new THREE.Mesh(new THREE.CircleGeometry(0.92,20),M.dark);fan.position.set(s*5.7,-1.8,-5.78);fan.rotation.y=Math.PI;G.add(fan);
      const ac=new THREE.Mesh(new THREE.TorusGeometry(0.98,0.1,6,24),P);ac.position.set(s*5.7,-1.8,-5.8);G.add(ac);const py=new THREE.Mesh(new THREE.BoxGeometry(0.34,1.35,7.2),M.white);py.position.set(s*5.7,-0.95,-1.3);G.add(py)}
    const fin=new THREE.Mesh(finGeo(7,6.5,2.4,38,0.11),P);fin.position.set(0,1.6,13.2);G.add(fin);addW(wing(6.2,4,1.6,0.1,30,6,M.white,[0.05,0.95,0.3,'elev']),0.6,16.2);
    const rp=new THREE.Group();rp.position.set(0,4.5,18.4);const rb=new THREE.Mesh(new THREE.BoxGeometry(0.15,5,1.2),P);rb.position.z=0.6;rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp);
    U.gear.push(gearLeg(0,-1.3,-13.2,2.0,0.45,true),gearLeg(3.2,-1.4,1.6,2.2,0.62,true),gearLeg(-3.2,-1.4,1.6,2.2,0.62,true));navLights(G,34.5,19.2,0.8)}
  if(id==='kite'){G.add(fuse([[4.2,0.05],[3,0.13],[1,0.3],[-0.4,0.42],[-1.6,0.4],[-2.6,0.2]],M.white,0.85,1.05));
    const can=new THREE.Mesh(new THREE.SphereGeometry(0.38,18,10,0,Math.PI*2,0,Math.PI/2),M.glass);can.scale.set(0.95,0.95,3.0);can.position.set(0,0.22,-1.3);G.add(can);
    addW(wing(7.5,1.0,0.42,0.14,0,3,M.white,[0.55,0.95,0.22,'ail']),0.4,-0.2);for(const s of [1,-1]){const sp=new THREE.Group();sp.position.set(s*2.3,0.56,-0.1);const sb=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.04,0.15),M.white);sb.position.z=0.07;sp.add(sb);G.add(sp);U.spoil.push(sp);
      const tip=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.3,0.4),P2);tip.position.set(s*7.5,0.8,0.05);G.add(tip)}
    const fin=new THREE.Mesh(finGeo(1.3,1.0,0.6,20),M.white);fin.position.set(0,0.15,3.4);G.add(fin);addW(wing(1.4,0.55,0.35,0.1,4,0,P2,[0,1,0.4,'elev']),1.45,3.75);
    const rp=new THREE.Group();rp.position.set(0,0.8,4.25);const rb=new THREE.Mesh(new THREE.BoxGeometry(0.04,1.2,0.35),P2);rb.position.z=0.17;rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp);
    U.gear.push(gearLeg(0,-0.3,0.15,0.18,0.2));navLights(G,15,4.2,0.6)}

  const strut=(x1,y1,z1,x2,y2,z2,r)=>{const a=V(x1,y1,z1),b=V(x2,y2,z2),L=a.distanceTo(b),m=new THREE.Mesh(new THREE.CylinderGeometry(r||0.035,r||0.035,L,6),M.metal);m.position.copy(a).add(b).multiplyScalar(0.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());G.add(m);return m};
  const flapG=(x,y,z,w,d)=>{for(const s of [1,-1]){const fp=new THREE.Group();fp.position.set(s*x,y,z);const fb=new THREE.Mesh(new THREE.BoxGeometry(w,0.08,d),M.white);fb.position.z=d/2;fp.add(fb);G.add(fp);U.flaps.push(fp)}};
  const spoilG=(x,y,z,w,d)=>{for(const s of [1,-1]){const sp=new THREE.Group();sp.position.set(s*x,y,z);const sb=new THREE.Mesh(new THREE.BoxGeometry(w,0.06,d),M.white);sb.position.z=d/2;sp.add(sb);G.add(sp);U.spoil.push(sp)}};
  const rudG=(y,z,h,d,m,t)=>{const rp=new THREE.Group();rp.position.set(0,y,z);const rb=new THREE.Mesh(new THREE.BoxGeometry(t||0.05,h,d),m);rb.position.z=d/2;rp.add(rb);rp.userData={key:'rud'};G.add(rp);U.ctl.push(rp)};
  const glass=(x,y,z,sx,sy,sz,r)=>{const c=new THREE.Mesh(new THREE.SphereGeometry(r||0.6,18,10,0,Math.PI*2,0,Math.PI/2),M.glass);c.scale.set(sx,sy,sz);c.position.set(x,y,z);G.add(c)};
  const jetPod=(x,y,z,r,L,m)=>{const en=fuse([[L*0.45,r*0.85],[L*0.2,r],[-L*0.45,r*0.95],[-L*0.55,r*0.7]],m||M.white);en.position.set(x,y,z);G.add(en);const fan=new THREE.Mesh(new THREE.CircleGeometry(r*0.9,20),M.dark);fan.position.set(x,y,z-L*0.45-0.02);fan.rotation.y=Math.PI;G.add(fan);const lip=new THREE.Mesh(new THREE.TorusGeometry(r*0.92,r*0.08,6,24),M.metal);lip.position.set(x,y,z-L*0.45);G.add(lip)};
  if(id==='robin'){G.add(fuse([[3.4,0.06],[2.9,0.26],[1.5,0.5],[0,0.58],[-1.4,0.52],[-3.3,0.24],[-3.9,0.1]],M.white,0.95,1.05,0));G.add(fuse([[2.2,0.42],[0,0.59],[-2.6,0.42],[-3.4,0.25]],P,0.97,0.28,-0.05));
    glass(0,0.42,-0.2,0.95,0.62,1.7);addW(wing(4.25,1.6,1.1,0.13,0,5,M.white,[0.55,0.95,0.24,'ail']),-0.35,-0.3);flapG(1.6,-0.28,0.55,2.2,0.32);
    addW(wing(1.6,0.85,0.6,0.1,4,0,P,[0,1,0.4,'elev']),0.05,3.4);const fin=new THREE.Mesh(finGeo(1.2,1.1,0.55,30),P);fin.position.set(0,0.2,3.15);G.add(fin);rudG(0.75,3.75,0.9,0.4,P);
    const pr=prop(0.9,2,M.metal);pr.position.set(0,0,-3.5);G.add(pr);U.props.push(pr);
    U.gear.push(gearLeg(0,-0.45,-2.4,0.6,0.18),gearLeg(1.15,-0.45,-0.15,0.6,0.22),gearLeg(-1.15,-0.45,-0.15,0.6,0.22));navLights(G,8.5,3.9,0.2)}
  if(id==='mallard'){G.add(fuse([[4.6,0.1],[4.2,0.45],[3,0.62],[1,0.78],[-1.5,0.72],[-3,0.48],[-5.2,0.2],[-5.6,0.08]],M.white,0.95,1.1,0));G.add(fuse([[3.6,0.52],[1,0.79],[-2.5,0.6],[-4.6,0.3]],P,0.97,0.3,-0.15));
    glass(0,0.5,-1.3,1.0,0.75,1.6,0.7);addW(wing(7.95,1.75,1.45,0.14,0,1,M.white,[0.6,0.95,0.25,'ail']),1.05,-0.7);
    for(const s of [1,-1]){strut(s*0.7,-0.3,-0.6,s*3.4,1.0,-0.4,0.045);strut(s*0.7,-0.3,0.2,s*3.4,1.0,0.3,0.04)}flapG(2.3,1.0,0.55,3.4,0.42);
    addW(wing(2.6,1.1,0.8,0.1,3,0,P,[0,1,0.4,'elev']),0.35,5.0);const fin=new THREE.Mesh(finGeo(1.9,1.6,0.8,30),P);fin.position.set(0,0.4,4.6);G.add(fin);rudG(1.2,5.45,1.5,0.5,P);
    const pr=prop(1.25,3,M.metal);pr.position.set(0,0.05,-4.75);G.add(pr);U.props.push(pr);
    U.gear.push(gearLeg(0,-0.6,-3.6,0.75,0.32),gearLeg(1.35,-0.6,0.45,0.85,0.45),gearLeg(-1.35,-0.6,0.45,0.85,0.45));navLights(G,15.9,5.4,0.4)}
  if(id==='kestrel'){G.add(fuse([[8,0.08],[7.2,0.5],[5.5,0.95],[3,1.05],[-3.5,1.05],[-5.5,0.85],[-7.5,0.42],[-8.2,0.12]],M.white,1,1.04));G.add(fuse([[6.8,0.6],[3,1.06],[-4.5,1.0],[-7,0.5]],P,1.01,0.18,-0.6));
    const ck=new THREE.Mesh(new THREE.SphereGeometry(0.8,16,8,Math.PI*0.6,Math.PI*0.8,Math.PI*0.25,Math.PI*0.2),M.dark);ck.position.set(0,0.2,-6.2);ck.rotation.y=Math.PI;G.add(ck);
    addW(wing(7.75,3.0,1.1,0.12,25,4,M.white,[0.6,0.9,0.22,'ail']),-0.6,0.2);flapG(2.6,-0.5,2.2,3.0,0.6);spoilG(3.3,-0.35,1.6,2.2,0.5);
    for(const s of [1,-1]){jetPod(s*1.75,0.5,4.6,0.55,3.2);const py=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.18,1.3),M.white);py.position.set(s*1.15,0.45,4.8);G.add(py)}
    const fin=new THREE.Mesh(finGeo(2.4,2.4,1.5,40,0.12),M.white);fin.position.set(0,0.9,6.0);G.add(fin);addW(wing(2.8,1.3,0.7,0.1,25,0,P,[0,1,0.35,'elev']),3.25,7.7);rudG(2.0,8.1,2.0,0.6,M.white,0.06);
    U.gear.push(gearLeg(0,-0.8,-5.8,0.95,0.22),gearLeg(1.6,-0.8,1.4,0.95,0.3),gearLeg(-1.6,-0.8,1.4,0.95,0.3));navLights(G,15.5,8.6,3.3)}
  if(id==='condor'){G.add(fuse([[34,0.3],[32,1.8],[28,3.0],[22,3.25],[-20,3.25],[-26,2.8],[-30,1.6],[-32,0.5]],M.white,1,1.05));G.add(fuse([[30,0.4],[27,2.2],[20,2.55],[10,2.4],[7,0.6]],M.white,0.82,0.9,1.65));
    G.add(fuse([[31,1.0],[22,3.27],[-20,3.27],[-28,2.4]],P,1.01,0.14,-1.3));const ck=new THREE.Mesh(new THREE.SphereGeometry(1.6,16,8,Math.PI*0.6,Math.PI*0.8,Math.PI*0.25,Math.PI*0.2),M.dark);ck.position.set(0,1.95,-29.4);ck.rotation.y=Math.PI;G.add(ck);
    addW(wing(32,14,3.2,0.12,37,6,M.white,[0.65,0.85,0.18,'ail']),-1.8,-2);flapG(8.5,-1.3,8.0,10,2.2);spoilG(12,-1.0,6.5,7,1.3);
    for(const [x,r,L] of [[11.5,1.45,6.4],[19,1.3,5.8]])for(const s of [1,-1]){const c=lerp(14,3.2,x/32),zLE=-2-c*0.25+Math.tan(37*DEG)*x,yW=-1.8+Math.tan(6*DEG)*x;jetPod(s*x,yW-2.1,zLE-1.6,r,L);
      const py=new THREE.Mesh(new THREE.BoxGeometry(0.5,1.7,6.5),M.white);py.position.set(s*x,yW-0.95,zLE+0.4);G.add(py)}
    const fin=new THREE.Mesh(finGeo(11,10,3.6,40,0.12),P);fin.position.set(0,2.5,24);G.add(fin);addW(wing(11,6,2,0.1,35,4,M.white,[0,1,0.3,'elev']),1.2,26);rudG(7.5,30.5,8,2,P,0.12);
    U.gear.push(gearLeg(0,-3.0,-25,2.6,0.55),gearLeg(3.2,-2.8,1.5,2.8,0.62,true),gearLeg(-3.2,-2.8,1.5,2.8,0.62,true),gearLeg(5.6,-2.6,-0.5,3.0,0.62,true),gearLeg(-5.6,-2.6,-0.5,3.0,0.62,true));navLights(G,64,31,8)}
  if(id==='dragonfly'){G.add(fuse([[2.9,0.26],[2.6,0.46],[1.5,0.56],[0,0.55],[-2,0.34],[-3.6,0.12]],P,0.9,1.05));const cowl=new THREE.Mesh(new THREE.TorusGeometry(0.46,0.07,8,20),M.dark);cowl.position.set(0,0,-2.85);G.add(cowl);
    const pit=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.34,0.2,14),M.dark);pit.position.set(0,0.48,-0.1);G.add(pit);
    addW(wing(3.75,1.35,1.35,0.13,0,2,M.white,[0.5,0.95,0.25,'ail']),-0.35,-0.6);addW(wing(3.9,1.35,1.35,0.13,3,1,M.white,[0.5,0.95,0.25,'ail']),1.05,-0.95);
    for(const s of [1,-1]){strut(s*2.9,-0.25,-0.3,s*2.9,1.08,-0.6,0.03);strut(s*2.9,-0.25,0.4,s*2.9,1.08,0.1,0.03);strut(s*0.35,0.45,-0.8,s*0.3,1.05,-0.6,0.025);strut(s*0.8,-0.85,-1.2,s*0.25,-0.3,-1.6,0.03)}
    addW(wing(1.5,0.8,0.6,0.1,5,0,M.white,[0,1,0.4,'elev']),0.1,3.2);const fin=new THREE.Mesh(finGeo(1.0,1.0,0.5,25),P);fin.position.set(0,0.2,3.05);G.add(fin);rudG(0.7,3.6,0.9,0.4,P);
    const pr=prop(1.0,2,M.metal);pr.position.set(0,0,-3.0);G.add(pr);U.props.push(pr);
    U.gear.push(gearLeg(0.8,-0.45,-1.4,0.72,0.28),gearLeg(-0.8,-0.45,-1.4,0.72,0.28),gearLeg(0,-0.2,3.35,0.95,0.1));navLights(G,7.8,3.6,0.6)}
  U.gear.forEach(g=>{G.add(g);g.userData.y0=g.position.y});G.traverse(o=>{if(o.isMesh)o.castShadow=!forPark});
  if(id==='wren'||id==='kite')U.ctl.forEach(c=>{});return G}
// move controls, spin props, retract gear
function animAC(G,S,dt){const U=G.userData;for(const c of U.ctl){const k=c.userData.key;if(k==='ail')c.rotation.x=-S.ail*0.35*c.userData.side;else if(k==='elev')c.rotation.x=-S.elev*0.4;else if(k==='rud')c.rotation.y=S.rud*0.4}
  for(const f of U.flaps)f.rotation.x=S.flapA*0.7;for(const s of U.spoil)s.rotation.x=-S.spoilA*1.0;
  for(const p of U.props){p.userData.ang=(p.userData.ang||0)+S.rpm*dt*0.9;p.userData.bl.rotation.z=p.userData.ang;const fast=S.rpm>14;p.userData.bl.visible=!fast||S.cam==='cockpit'?true:false;p.userData.disc.visible=S.rpm>6;p.userData.disc.material.opacity=clamp(S.rpm/60,0,0.22)}
  if(U.flame){U.flame.material.opacity=S.thrN>0.85?(S.thrN-0.85)*3*(0.8+Math.random()*0.2):0}
  for(const g of U.gear){const t=S.gearA;g.visible=t>0.02;g.scale.y=Math.max(0.05,t);g.position.y=g.userData.y0+(1-t)*0.3}
  if(U.strobe)U.strobe.visible=(performance.now()%1200)<80}

/* ---------- flight model ---------- */
const WX={kind:'few',windK:6,windDir:240,vis:60000,base:1500,turb:0,therm:1};
function windAt(p,t,out){const k=WX.windK/KT,dir=WX.windDir*DEG,agl=p.y-Math.max(0,gridAt(HG,p.x,p.z)),f=clamp(0.55+agl/600,0.55,1.35);
  // wind blows FROM windDir, so it moves the other way
  out.set(-Math.sin(dir)*k*f,0,Math.cos(dir)*k*f);const tb=(WX.turb+(WX.kind==='storm'?1.4:WX.kind==='rain'?0.5:0)+k*0.04)*clamp(agl/60,0.2,1);
  if(tb>0){out.x+=(vn(t*0.9,p.x*0.01)-0.5)*tb*3;out.y+=(vn(p.z*0.012,t*1.3+50)-0.5)*tb*2.4;out.z+=(vn(t*0.8+9,p.z*0.01)-0.5)*tb*3}
  // rising air: thermals under puffy clouds by day, and ridge lift where wind meets a slope
  if(WX.therm&&agl<WX.base+200){const cx=Math.round(p.x/3000)*3000,cz=Math.round(p.z/3000)*3000,on=hsh(cx/3000+5,cz/3000)>0.55,ox=cx+(hsh(cx,cz)-0.5)*1500,oz=cz+(hsh(cz,cx)-0.5)*1500,d=Math.hypot(p.x-ox,p.z-oz);
    if(on&&d<380&&GFX.day>0.5)out.y+=3.2*Math.exp(-d*d/40000)*clamp(1-(p.y-WX.base)/200,0,1)*(gridAt(HG,ox,oz)>5?1:0.2)}
  if(agl<700&&k>2){const e=12,gx=(gridAt(HG,p.x+e,p.z)-gridAt(HG,p.x-e,p.z))/(2*e),gz=(gridAt(HG,p.x,p.z+e)-gridAt(HG,p.x,p.z-e))/(2*e);const up=-(out.x*gx+out.z*gz);if(up>0)out.y+=Math.min(up,4)*clamp(1-agl/700,0,1)}return out}
function newPlane(id){const A=ACS[id];const P={id,A,pos:V(0,0,0),vel:V(0,0,0),q:new THREE.Quaternion(),w:V(0,0,0),thr:0,thrN:0,elev:0,ail:0,rud:0,trim:0,flapI:0,flapA:0,gearDown:1,gearA:1,spoil:0,spoilA:0,brake:0,park:1,
  steer:0,rpm:0,onGround:false,dead:null,t:0,g:1,ias:0,alpha:0,beta:0,vs:0,agl:0,stall:0,engOut:false,maxG:1,touch:null,wasGround:true,air:0,flight:{start:0,dist:0},keys:{}};
  // where the wheels and the hard points are (body frame)
  const B=new THREE.Box3();const M=buildAC(id,true);M.updateMatrixWorld(true);const off=[...M.userData.gear,...M.userData.props];off.forEach(o=>M.remove(o));B.setFromObject(M);off.forEach(o=>M.add(o));M.updateMatrixWorld(true);P.box=B;const gp=[];
  for(const g of M.userData.gear){const wp=new THREE.Box3().setFromObject(g);gp.push({p:V((wp.min.x+wp.max.x)/2,wp.min.y,(wp.min.z+wp.max.z)/2),gear:true,nose:g.position.z<-1.2&&Math.abs(g.position.x)<0.1})}
  const span=A.b/2;P.hard=[V(span,0,0),V(-span,0,0),V(0,B.min.y*0.5,B.min.z*0.92),V(0,B.max.y*0.8,B.max.z*0.9),V(0,B.min.y*0.6,B.max.z*0.7),V(0,B.min.y*0.9,0)];
  if(id==='kite'){gp.push({p:V(0,-0.4,-2.3),gear:true,skid:true},{p:V(0,-0.1,4.1),gear:true,skid:true});P.hard[0]=V(span,0.35,0);P.hard[1]=V(-span,0.35,0);P.tipSkid=true}
  if(id==='wren'){}P.gearPts=gp;P.mainY=Math.min(...gp.map(g=>g.p.y));P.inertia=V(A.m*Math.pow(Math.abs(B.max.z-B.min.z)*0.28,2),A.m*Math.pow(Math.max(A.b,B.max.z-B.min.z)*0.3,2),A.m*Math.pow(A.b*0.22,2));
  const qc=0.5*1.225*A.Vc*A.Vc;P.alpha0=(A.m*G0/(qc*A.S)-A.CL0)/A.CLa;P.qref=0.5*1.225*Math.pow(A.Vref/KT,2);return P}
const _v=V(0,0,0),_f=V(0,0,0),_t=V(0,0,0),_w=V(0,0,0),_a=V(0,0,0),_r=V(0,0,0),_q=new THREE.Quaternion(),_qi=new THREE.Quaternion(),fwdB=V(0,0,-1),upB=V(0,1,0),rgtB=V(1,0,0);
function clCurve(P,al){const A=P.A,fl=P.flapA,cl0=A.CL0+A.flapCL*fl*0.75,clm=A.CLmax+A.flapCL*fl,as=(clm-cl0)/A.CLa;let cl;
  if(al<-0.25)cl=Math.max(-0.9,cl0+A.CLa*-0.25+(al+0.25)*2)*1;else if(al<as)cl=cl0+A.CLa*al;else{const over=al-as;cl=clm-over*A.CLa*0.55;cl=Math.max(cl,clm*0.62)}
  if(Math.abs(al)>0.6)cl=lerp(cl,1.1*Math.sin(2*al),clamp((Math.abs(al)-0.6)/0.4,0,1));P.stall=al>as?clamp((al-as)/0.08,0,1):0;return cl*(1-P.spoilA*0.3)}
function stepPlane(P,dt){if(P.dead)return;const A=P.A;P.t+=dt;// standard atmosphere: temperature falls 6.5 C per km up to 11 km, density and the speed of sound follow it
  const hA=clamp(P.pos.y,-200,20000),Tk=Math.max(216.65,288.15-0.0065*hA),rho=hA<11000?1.225*Math.pow(Tk/288.15,4.256):0.3639*Math.exp(-(hA-11000)/6341.6),dr=rho/1.225,sos=20.05*Math.sqrt(Tk);
  windAt(P.pos,P.t,_w);_v.copy(P.vel).sub(_w);_qi.copy(P.q).invert();const vb=_a.copy(_v).applyQuaternion(_qi);const u=-vb.z,V0=Math.max(0.1,_v.length());
  const al=Math.atan2(-vb.y,Math.max(0.5,u)),be=Math.atan2(vb.x,Math.max(1,u)),qbar=0.5*rho*V0*V0;P.alpha=al;P.beta=be;P.ias=Math.sqrt(qbar/0.6125);
  // where the plane's nose, top and right wing point in the world
  const fw=V(0,0,-1).applyQuaternion(P.q),up=V(0,1,0).applyQuaternion(P.q),rt=V(1,0,0).applyQuaternion(P.q);
  _f.set(0,-A.m*G0,0);_t.set(0,0,0);
  // ground effect: more lift and less drag within one wingspan of the ground
  const hb=clamp(P.agl/A.b,0,1),ge=hb<1?1+0.12*(1-hb)*(1-hb):1;
  const mach=V0/sos;P.mach=mach;const cl=clCurve(P,al)*ge,cd=(mach>0.74?7*(mach-0.74)*(mach-0.74):0)+A.CD0+A.k*cl*cl/(ge*ge)+A.gearCD*P.gearA+A.flapCD*P.flapA*P.flapA+P.spoilA*0.035+Math.abs(be)*0.4+P.stall*0.08;
  const ad=_v.clone().normalize(),liftDir=V(0,0,0).crossVectors(rt,ad).normalize();
  _f.addScaledVector(liftDir,qbar*A.S*cl).addScaledVector(ad,-qbar*A.S*cd).addScaledVector(rt,-qbar*A.S*be*0.9);
  // engine
  P.thrN+=(P.thr*(P.engOut?0:1)-P.thrN)*clamp(dt*(A.eng==='jet'?1.2:4),0,1);let T=0;
  if(A.eng==='prop'||A.eng==='tprop')T=Math.min(A.T0,A.P*0.8/Math.max(u,8))*P.thrN*Math.pow(dr,0.85);else if(A.eng==='jet')T=A.T*P.thrN*Math.pow(dr,0.75)*(1-0.12*u/340);
  P.rpm=A.eng==='none'?0:A.eng==='jet'?P.thrN*100:P.engOut?Math.max(0,u*0.3):18+P.thrN*42;_f.addScaledVector(fw,T);P.T=T;
  // turning: the stability numbers set how hard the plane pitches, rolls and yaws (body rates p roll, q pitch, r yaw)
  const sg=qbar/P.qref,ss=Math.sqrt(Math.max(sg,0)),[Ma,Me,Dq]=A.pitch,[La,Dp]=A.roll,[Nb,Dr,Nr,Lb]=A.yaw;
  let p=-P.w.z,q=P.w.x,r=-P.w.y;const elev=clamp(P.elev+P.trim,-1,1),ctrlEff=clamp(1-P.stall*0.5,0.3,1);
  let qd=sg*(1.35*Me*Ma*elev*ctrlEff-Ma*(al-P.alpha0)+0.04*P.flapA*Ma*0)-Dq*ss*q;
  let pd=sg*(1.45*La*P.ail*ctrlEff-Lb*be)-Dp*ss*p*(1-0.5*P.stall),rd=sg*(Nr*P.rud+Nb*be*2.2)-Dr*ss*r*(1-0.65*P.stall)-sg*0.1*P.ail;
  if(P.stall>0.3){pd+=Math.sin(P.t*1.7)*P.stall*sg*1.8;qd-=P.stall*sg*1.5;
    // a stalled wing that is yawing drops: the plane can autorotate into a spin
    pd+=P.stall*r*2.2*Math.max(ss,0.4);rd+=P.stall*p*0.25}
  // single propeller: engine torque rolls the plane left, P-factor and the twisting slipstream yaw it left (most at low speed and full power)
  if(A.n===1&&A.eng==='prop'){const lo=clamp(1-P.ias/A.Vc,0,1);pd-=P.thrN*0.12*(P.onGround?0.3:1);rd-=P.thrN*(0.05+0.5*lo)*(P.onGround?0.6:1)}
  // jets near the speed of sound: the nose tucks down
  if(mach>0.8)qd-=sg*(mach-0.8)*4
  // the wheels: springs, brakes, steering, friction
  P.onGround=false;let nMain=0,gearHit=null;const I=P.inertia;let tq=V(0,0,0);
  const pts=P.gearA>0.95?P.gearPts:[];
  for(const g of pts){const rp=g.p.clone().applyQuaternion(P.q),wp=rp.clone().add(P.pos),gh=surfaceH(wp.x,wp.z),pen=gh-wp.y;if(pen<=0)continue;
    if(gh<=0.01&&groundH(wp.x,wp.z)<0){crash(P,'ditched in the sea');return}
    const wv=V(0,0,0).crossVectors(V(0,0,0).copy(P.w).applyQuaternion(P.q),rp).add(P.vel);const share=A.m/(pts.length>2?3:2);
    const k=share*G0/0.12,c=2*0.7*Math.sqrt(k*share);let N=Math.max(0,k*Math.min(pen,0.6)-c*wv.y);
    if(wv.y<-A.sink*1.25&&!P.wasGround&&!g.skid){gearHit=wv.y}
    let hd=_a.copy(fw).setY(0).normalize();if(g.nose&&Math.abs(P.steer)>0.001)hd.applyAxisAngle(V(0,1,0),-P.steer*clamp(1-P.ias/45,0.15,1)*0.6);const ld=V(0,0,0).crossVectors(hd,V(0,1,0));
    const wet=WX.kind==='rain'||WX.kind==='storm'?0.6:1,vf=wv.dot(hd),vl=wv.dot(ld),mu=g.skid?0.4:0.9*wet,fr=g.skid?0.25:0.018+(g.nose?0:P.brake*(A.m>20000?0.45:0.6)*wet);
    const Ff=-Math.tanh(vf/0.4)*N*fr,Fl=-clamp(vl*share*6,-mu*N,mu*N);const F=V(0,N,0).addScaledVector(hd,Ff).addScaledVector(ld,Fl);_f.add(F);tq.add(V(0,0,0).crossVectors(rp,F));P.onGround=true;if(!g.nose)nMain++}
  // the hard points: wingtips, nose, tail and belly
  for(const h of P.hard){const rp=h.clone().applyQuaternion(P.q),wp=rp.clone().add(P.pos),gh=surfaceH(wp.x,wp.z);if(wp.y>=gh)continue;const sp=P.vel.length();
    if(gh<=0.01&&groundH(wp.x,wp.z)<0&&sp>8){crash(P,'hit the water');return}
    if(P.tipSkid&&Math.abs(h.x)>1&&sp<35){const N=A.m*G0*0.3*Math.min(1,(gh-wp.y)*4);const F=V(0,N,0).addScaledVector(P.vel,-A.m*0.15);_f.add(F);tq.add(V(0,0,0).crossVectors(rp,F));continue}
    if(sp>14||P.vel.y<-3){crash(P,h.y>0.5?'flew upside down into the ground':Math.abs(h.x)>1?'caught a wingtip on the ground':P.gearA<0.95?'landed with the wheels up':'hit the ground');return}
    const N=A.m*G0*Math.min(2,(gh-wp.y)*6);const F=V(0,N,0).addScaledVector(P.vel,-A.m*0.6);_f.add(F);tq.add(V(0,0,0).crossVectors(rp,F));P.onGround=true}
  if(gearHit!=null&&gearHit<-500){crash(P,'hit the ground at over 500 m per second and broke the landing gear');return}if(gearHit!=null){try{toast('Hard landing!',1.5)}catch(e){}}
  if(tq.lengthSq()>0){tq.applyQuaternion(_qi);qd+=tq.x/I.x;rd+=-tq.y/I.y;pd+=-tq.z/I.z}
  if(P.onGround){qd*=1;const damp=Math.exp(-dt*3);if(P.ias<20){p*=damp;r*=Math.exp(-dt*1.5)}}
  p+=pd*dt;q+=qd*dt;r+=rd*dt;P.w.set(q,-r,-p);
  // move
  _a.copy(_f).multiplyScalar(1/A.m);P.vel.addScaledVector(_a,dt);P.pos.addScaledVector(P.vel,dt);
  const ang=P.w.length();if(ang>1e-6){_q.setFromAxisAngle(_r.copy(P.w).multiplyScalar(1/ang),ang*dt);P.q.multiply(_q).normalize()}
  // load factor and limits
  const gload=_f.clone().addScaledVector(V(0,1,0),A.m*G0).dot(up)/(A.m*G0);P.g=lerp(P.g,gload,clamp(dt*8,0,1));P.maxG=Math.max(P.maxG,P.g);
  
  if(P.ias*KT>A.Vne*1.25&&!P.onGround){crash(P,'flew far too fast and the airframe broke up');return}
  P.flight.dist+=P.vel.length()*dt;P.vs=P.vel.y;const gh=surfaceH(P.pos.x,P.pos.z);P.agl=P.pos.y+P.mainY-gh;
  // touchdown and lift-off
  if(P.onGround&&!P.wasGround&&nMain>0){P.touch={vs:P.lastVs,ias:P.ias,pos:P.pos.clone(),t:P.t,rw:onRunway(P.pos.x,P.pos.z),pitch:Math.asin(clamp(fw.y,-1,1))*RAD,bank:Math.asin(clamp(rt.y,-1,1))*RAD,crab:be*RAD};onTouch(P)}
  if(!P.onGround&&P.wasGround&&P.agl>1){P.air=1;onLiftoff(P)}if(!P.onGround)P.lastVs=P.vel.y;P.wasGround=P.onGround;
  if(P.onGround&&P.park&&P.vel.length()<0.3){P.vel.multiplyScalar(0.5)}}
function crash(P,why){if(P.dead)return;P.dead=why;P.vel.set(0,0,0);P.w.set(0,0,0);onCrash(P)}
// where the plane points, in degrees
function attitude(P){const fw=V(0,0,-1).applyQuaternion(P.q),rt=V(1,0,0).applyQuaternion(P.q),up=V(0,1,0).applyQuaternion(P.q);
  const pitch=Math.asin(clamp(fw.y,-1,1))*RAD,hdg=wrap360(Math.atan2(fw.x,-fw.z)*RAD);let bank=Math.atan2(-rt.y,up.y)*RAD;return{pitch,hdg,bank,fw,rt,up}}
// put a plane at a spot with a heading, a height and a speed
function placePlane(P,x,z,hdg,alt,spd,onGround){P.pos.set(x,0,z);P.q.setFromEuler(new THREE.Euler(0,-hdg*DEG,0,'YXZ'));
  if(onGround){const gh=surfaceH(x,z);P.pos.y=gh-P.mainY+0.02;P.vel.set(0,0,0);P.wasGround=true;P.onGround=true;P.gearDown=1;P.gearA=1;P.thr=0;P.park=1;
    // tail-sitters are not in the fleet, but sit level on the nose wheel anyway
  }else{P.pos.y=alt;const pa=P.alpha0;P.q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),pa));P.vel.set(Math.sin(hdg*DEG)*spd,0,-Math.cos(hdg*DEG)*spd);P.wasGround=false;P.park=0;P.gearDown=0;P.gearA=P.A.retract?0:1;P.thr=P.A.eng==='none'?0:0.65;P.thrN=P.thr}
  P.w.set(0,0,0);P.dead=null;P.touch=null;P.grade=null;P.maxG=1;P.air=onGround?0:1;P.agl=P.pos.y+P.mainY-surfaceH(x,z)}
