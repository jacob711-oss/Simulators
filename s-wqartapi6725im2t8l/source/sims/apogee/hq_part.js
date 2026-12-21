// ===== high-detail craft parts: panelled skins, bolts, plumbing, turbopumps, tube-wall nozzles =====
const HQM={},HQT={};let HQSD=1;
function hqR(){HQSD=(HQSD*16807)%2147483647;return HQSD/2147483647}
function hqM(k,o){if(HQM[k])return HQM[k];const m=new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.6}:{},o));if(m.map)m.map.encoding=THREE.sRGBEncoding;if(m.emissiveMap)m.emissiveMap.encoding=THREE.sRGBEncoding;return HQM[k]=m}
function hqCan(w,h,fn){const c=document.createElement('canvas');c.width=Math.max(16,Math.round(w));c.height=Math.max(16,Math.round(h));const x=c.getContext('2d');fn(x,c.width,c.height);const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.wrapS=THREE.RepeatWrapping;return t}
function hqGrime(x,w,h,n,a){for(let i=0;i<n;i++){const v=hqR()<0.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${a*(0.5+hqR())})`;x.fillRect(hqR()*w,hqR()*h,1+hqR()*3,1+hqR()*3)}}
function hqMottle(x,w,h,n,a){for(let i=0;i<n;i++){const v=hqR()<0.5?0:255,s=(0.05+hqR()*0.2)*Math.min(w,h);const g=x.createRadialGradient(0,0,0,0,0,s);g.addColorStop(0,`rgba(${v},${v},${v},${a})`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.save();x.translate(hqR()*w,hqR()*h);x.fillStyle=g;x.fillRect(-s,-s,2*s,2*s);x.restore()}}
function hqSoot(x,w,h,frac,a){const g=x.createLinearGradient(0,h*(1-frac),0,h);g.addColorStop(0,'rgba(40,32,26,0)');g.addColorStop(1,`rgba(40,32,26,${a})`);x.fillStyle=g;x.fillRect(0,h*(1-frac),w,h*frac)}
function hqVText(x,s,cx,cy,size,col){x.save();x.translate(cx,cy);x.rotate(-Math.PI/2);x.fillStyle=col;x.font=`800 ${Math.round(size)}px Arial,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(s,0,0);x.restore()}
function hqRes(pts,n){const d=[0];for(let i=1;i<pts.length;i++)d.push(d[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));const L=d[d.length-1],o=[];let j=0;
  for(let k=0;k<=n;k++){const s=L*k/n;while(j<pts.length-2&&d[j+1]<s)j++;const f=Math.min(1,(s-d[j])/((d[j+1]-d[j])||1));o.push([pts[j][0]+(pts[j+1][0]-pts[j][0])*f,pts[j][1]+(pts[j+1][1]-pts[j][1])*f])}o.L=L;return o}
function hqLathe(pts,m,seg){return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(Math.max(r,0.0005),y)),seg||64),m)}
function hqCyl(rt,rb,h,y,m,seg,open){const c=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||64,1,!!open),m);c.position.y=y;return c}
function hqTorus(R,t,y,m){const o=new THREE.Mesh(new THREE.TorusGeometry(R,t,8,64),m);o.rotation.x=Math.PI/2;o.position.y=y;return o}
function hqStrut(a,b,rad,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),c=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,d.length(),8),m);c.position.copy(A).add(B).multiplyScalar(0.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return c}
function hqTube(pts,rad,m){return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),24,rad,8),m)}
function hqBolts(g,rad,y,n,s,m){n=Math.min(n,400);const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(s,s,s*0.8,6),m,n),o=new THREE.Object3D();for(let i=0;i<n;i++){const a=i/n*Math.PI*2;o.position.set(Math.cos(a)*rad,y,Math.sin(a)*rad);o.rotation.set(0,-a,Math.PI/2);o.updateMatrix();im.setMatrixAt(i,o.matrix)}g.add(im);return im}
// place a mesh on a surface point with its local Y along the outward normal n
function hqOn(o,p,n){o.position.set(...p);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...n).normalize());return o}
function hqMats(){return{st:hqM('steel',{color:0xa4aab2,roughness:0.3,metalness:0.92}),ds:hqM('dsteel',{color:0x464b53,roughness:0.5,metalness:0.8}),al:hqM('alum',{color:0xc6ccd4,roughness:0.38,metalness:0.75}),bk:hqM('black',{color:0x1d1f23,roughness:0.65,metalness:0.3}),bolt:hqM('bolt',{color:0x5d636b,roughness:0.4,metalness:0.9}),fl:hqM('flange',{color:0xb9bec6,roughness:0.32,metalness:0.85}),cu:hqM('copper',{color:0xb8773e,roughness:0.32,metalness:0.92}),gold:hqGold(),glass:hqM('hglass',{color:0x0b1622,roughness:0.04,metalness:0.9,envMapIntensity:1.4})}}
function hqGold(){if(HQM.gold)return HQM.gold;HQSD=99;const t=hqCan(512,512,(x,w,h)=>{x.fillStyle='#c8963e';x.fillRect(0,0,w,h);for(let i=0;i<300;i++){const cx=hqR()*w,cy=hqR()*h,s=12+hqR()*60;x.fillStyle=hqR()<0.5?`rgba(255,228,150,${0.15+hqR()*0.3})`:`rgba(105,66,18,${0.15+hqR()*0.3})`;x.beginPath();x.moveTo(cx,cy);for(let k=0;k<4;k++)x.lineTo(cx+(hqR()-0.5)*s,cy+(hqR()-0.5)*s);x.fill()}x.strokeStyle='rgba(80,50,10,.5)';for(let i=0;i<14;i++){x.beginPath();x.moveTo(hqR()*w,0);x.lineTo(hqR()*w,h);x.stroke()}});t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);return hqM('gold',{map:t,bumpMap:t,bumpScale:0.03,roughness:0.26,metalness:1})}
// painted skin with panel seams, rivets, welds, lettering and soot (sized to the part so lettering keeps its shape)
function hqSkin(key,C,H0,o){if(HQT[key])return HQT[key];HQSD=7+key.length*31;const K=Math.min(150,2048/C,2048/H0),W=C*K,H=H0*K,seamX=[],seamY=[];
  for(let i=0;i<(o.panels||8);i++)seamX.push(W*i/(o.panels||8));for(let y=(o.ring||1.6)*K;y<H-4;y+=(o.ring||1.6)*K)seamY.push(y);
  const draw=(x,w,h,bump)=>{
    if(bump){x.fillStyle='#808080';x.fillRect(0,0,w,h)}
    else if(o.foam){x.fillStyle='#c4672c';x.fillRect(0,0,w,h);for(let i=0;i<w*h/50;i++){const s=2+hqR()*6;x.fillStyle=hqR()<0.5?`rgba(115,48,14,${0.06+hqR()*0.12})`:`rgba(240,150,80,${0.05+hqR()*0.1})`;x.beginPath();x.ellipse(hqR()*w,hqR()*h,s,s*(0.4+hqR()*0.6),hqR()*3,0,7);x.fill()}}
    else{x.fillStyle=o.base||'#eceef1';x.fillRect(0,0,w,h);hqMottle(x,w,h,40,0.035)}
    if(o.roll&&!bump){x.fillStyle='#1b1d22';for(const u of [0,0.5])x.fillRect(w*u,0,w*0.25,h*o.roll)}
    if(o.band&&!bump){x.fillStyle=o.band;x.fillRect(0,h*0.04,w,Math.max(3,h*0.025))}
    const sc=bump?'#3a3a3a':o.foam?'rgba(70,30,8,.45)':'rgba(70,76,86,.45)';x.fillStyle=sc;
    if(!o.foam)for(const X of seamX)x.fillRect(X,0,1.6,h);for(const Y of seamY)x.fillRect(0,Y,w,o.foam?3:1.8);
    if(!o.foam){x.fillStyle=bump?'#c8c8c8':'rgba(95,100,110,.5)';const st=0.13*K;for(const X of seamX)for(let y=st/2;y<h;y+=st){x.beginPath();x.arc(X+5,y,1.3,0,7);x.arc(X-3,y,1.3,0,7);x.fill()}for(const Y of seamY)for(let X=st/2;X<w;X+=st){x.beginPath();x.arc(X,Y+5,1.3,0,7);x.fill()}}
    if(bump)return;
    if(o.text){const sz=Math.min(h*0.11,w*0.14,0.9*K);hqVText(x,o.text,w*0.375,h*(o.roll?0.6:0.5),sz,o.tcol||'#1d2430')}
    if(o.code){x.fillStyle='rgba(30,36,48,.8)';x.font=`700 ${Math.round(Math.max(9,0.09*K))}px monospace`;x.textAlign='center';x.fillText(o.code,w*0.125,h*0.12);x.fillText(o.code,w*0.625,h*0.88)}
    if(o.patch){const cx=w*0.875,cy=h*0.3,R0=Math.min(w*0.04,h*0.08,0.35*K);x.fillStyle='#1f3a6b';x.beginPath();x.arc(cx,cy,R0,0,7);x.fill();x.strokeStyle='#e07a32';x.lineWidth=R0*0.18;x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(cx,cy-R0*0.62);x.lineTo(cx+R0*0.36,cy+R0*0.5);x.lineTo(cx-R0*0.36,cy+R0*0.5);x.fill()}
    hqGrime(x,w,h,Math.min(6000,w*h/300),0.03);if(o.soot)hqSoot(x,w,h,o.soot,0.32)};
  return HQT[key]={map:hqCan(W,H,(x,w,h)=>draw(x,w,h,0)),bump:hqCan(W,H,(x,w,h)=>draw(x,w,h,1))}}
function hqSkinMat(key,T,o){return hqM(key,Object.assign({map:T.map,bumpMap:T.bump,bumpScale:0.018,roughness:0.42,metalness:0.15},o||{}))}

// ---- fuel tanks (and the tapered adapter) ----
function hqTank(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats(),rt=P.w2?P.w2/2:r,foam=id==='tankXL',taper=rt!==r;
  const T=hqSkin('tank|'+id,2*Math.PI*r,h,{foam,roll:h>5&&!foam?0.18:0,text:foam||h<1.5?'':'APOGEE',code:'AP-'+id.toUpperCase(),patch:!foam&&h>=1.5,soot:0.18});
  const body=new THREE.Mesh(new THREE.CylinderGeometry(rt,r,h-0.02,72),hqSkinMat('tank|'+id,T,foam?{roughness:0.85,metalness:0}:null));body.position.y=(top+bot)/2;G.add(body);
  for(const [yy,rr] of [[top-0.05,rt],[bot+0.05,r]]){G.add(hqCyl(rr*1.012,rr*1.012,0.1,yy,M.fl));hqBolts(G,rr*1.02,yy,Math.round(2*Math.PI*rr/0.16),0.025,M.bolt)}
  if(!taper&&h>1.2){const a1=0.35,a2=a1+0.5,a3=Math.PI+0.6,L=h-0.4,ym=(top+bot)/2;
    const rw=new THREE.Mesh(new THREE.BoxGeometry(0.09,L,0.17),foam?hqM('foamrw',{color:0xb45a24,roughness:0.9}):M.al);rw.position.set(Math.cos(a1)*(r+0.045),ym,Math.sin(a1)*(r+0.045));rw.rotation.y=-a1;G.add(rw);
    const fr=0.075*Math.min(1.4,r/1.2);const fd=hqCyl(fr,fr,h-0.24,ym,M.st,12);fd.position.x=Math.cos(a2)*(r+fr+0.05);fd.position.z=Math.sin(a2)*(r+fr+0.05);G.add(fd);
    for(let yy=bot+0.5;yy<top-0.35;yy+=0.9){const b=new THREE.Mesh(new THREE.BoxGeometry(fr*2+0.1,0.05,0.12),M.ds);b.position.set(Math.cos(a2)*(r+fr*0.6+0.03),yy,Math.sin(a2)*(r+fr*0.6+0.03));b.rotation.y=-a2;G.add(b)}
    const pl=hqCyl(0.025,0.025,h-0.3,ym,M.st,6);pl.position.x=Math.cos(a3)*(r+0.04);pl.position.z=Math.sin(a3)*(r+0.04);G.add(pl);
    const vv=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.22,0.16),M.ds);vv.position.set(Math.cos(a3+0.15)*(r+0.06),top-0.4,Math.sin(a3+0.15)*(r+0.06));vv.rotation.y=-(a3+0.15);G.add(vv)}
  if(taper){for(let k=0;k<16;k++){const a=k/16*Math.PI*2;G.add(hqStrut([Math.cos(a)*(rt+0.015),top-0.1,Math.sin(a)*(rt+0.015)],[Math.cos(a)*(r+0.015),bot+0.1,Math.sin(a)*(r+0.015)],0.03,M.al))}}
  return G}

// ---- liquid engines: thrust structure truss, gimbal, turbopump, feed lines, tube-wall bell ----
function hqBellTex(vac){const k='bell'+vac;if(HQT[k])return HQT[k];HQSD=5;return HQT[k]=hqCan(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);
  if(vac){g.addColorStop(0,'#9a7048');g.addColorStop(0.2,'#5d6068');g.addColorStop(0.55,'#3c3f46');g.addColorStop(1,'#2a2b30')}else{g.addColorStop(0,'#b97c46');g.addColorStop(0.3,'#a07a5e');g.addColorStop(0.7,'#70737a');g.addColorStop(1,'#4c4e54')}
  x.fillStyle=g;x.fillRect(0,0,w,h);const n=200,tl=vac?h*0.22:h;for(let i=0;i<n;i++){const X=i/n*w;x.fillStyle='rgba(0,0,0,.3)';x.fillRect(X,0,1.3,tl);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(X+2,0,1,tl)}
  if(vac){const t=x.createLinearGradient(0,h*0.18,0,h*0.5);t.addColorStop(0,'rgba(110,70,160,0)');t.addColorStop(0.5,'rgba(85,70,170,.4)');t.addColorStop(1,'rgba(60,90,140,0)');x.fillStyle=t;x.fillRect(0,h*0.18,w,h*0.32)}
  for(const f of [0.22,0.55,0.86]){x.fillStyle='rgba(0,0,0,.3)';x.fillRect(0,h*f,w,2)}hqGrime(x,w,h,4000,0.05);const s=x.createLinearGradient(0,h*0.75,0,h);s.addColorStop(0,'rgba(20,16,12,0)');s.addColorStop(1,'rgba(20,16,12,.45)');x.fillStyle=s;x.fillRect(0,h*0.75,w,h*0.25)})}
function hqBell(vac,r,yT,bot,M,big){const G=new THREE.Group(),L=yT-bot,rc=r*0.27,rt=rc*0.55,yC=yT-L*0.2,yTh=yT-L*0.3,re=r*(vac?0.96:0.92),rad=f=>rt+(re-rt)*(1-Math.pow(1-f,2.3));
  G.add(hqLathe(hqRes([[rt,yTh],[rc*0.92,yTh+L*0.05],[rc,yC],[rc,yT-0.05],[rc*0.75,yT]],30),vac?M.st:M.cu,40));
  const pts=[];for(let i=0;i<=28;i++){const t=i/28;pts.push([rad(1-t),bot+(yTh-bot)*t])}
  G.add(hqLathe(pts,hqM('bell'+vac,{map:hqBellTex(vac),roughness:0.36,metalness:0.85,side:THREE.DoubleSide}),72));
  const at=f=>yTh-(yTh-bot)*f;G.add(hqTorus(re,0.012+r*0.018,bot+0.01,M.ds));
  for(const f of vac?[0.22]:[0.38,0.7])G.add(hqTorus(rad(f)*1.004,0.008+r*0.01,at(f),M.ds));
  if(!vac)G.add(hqTorus(rad(0.18)*1.02,0.02+r*0.035,at(0.18),M.st));
  // turbopump, gas generator, feed lines, exhaust
  const pr=r*0.12,px=rc*1.9+pr,py=yT-L*0.17;const pump=hqCyl(pr,pr*0.9,L*0.22,py,M.gold,20);pump.position.x=px;G.add(pump);
  const pc=hqCyl(pr*1.15,pr*1.15,L*0.04,py+L*0.09,M.st,20);pc.position.x=px;G.add(pc);
  const gg=hqCyl(pr*0.55,pr*0.55,L*0.14,py+L*0.02,M.st,14);gg.position.set(px*0.55,0,-(rc+pr*0.9));gg.position.y=py+L*0.02;G.add(gg);
  G.add(hqTube([[r*0.55,yT+0.02,r*0.25],[px,yT-L*0.01,r*0.15],[px,py+L*0.11,0]],0.02+r*0.03,M.st));
  G.add(hqTube([[-r*0.5,yT+0.02,-r*0.3],[-rc*1.3,yT-L*0.04,-rc*1.4],[0,yC+L*0.04,-rc*1.02]],0.02+r*0.028,M.st));
  G.add(hqTube([[px,py-L*0.11,0],[px+pr*0.6,py-L*0.2,0],[rad(0.32)+pr*0.8,at(0.32),0],[rad(0.5)+pr*0.6,at(vac?0.42:0.62),0]],pr*0.42,M.bk));
  // gimbal block and the two steering actuators
  const gb=new THREE.Mesh(new THREE.BoxGeometry(r*0.22,0.1+r*0.05,r*0.22),M.ds);gb.position.y=yT-0.03;G.add(gb);
  for(const a of [Math.PI*0.75,Math.PI*1.25]){const p1=[Math.cos(a)*r*0.62,yT,Math.sin(a)*r*0.62],p2=[Math.cos(a)*rc*1.08,yC,Math.sin(a)*rc*1.08],mid=p1.map((v,i)=>v+(p2[i]-v)*0.55);G.add(hqStrut(p1,mid,0.02+r*0.035,M.al));G.add(hqStrut(mid,p2,0.01+r*0.016,M.st))}
  return G}
function hqEng(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats();if(id==='ion')return hqIon(G,M,top,bot,r,h);
  const vac=id==='vector'||id==='spark',N=id==='mammoth'?4:1,yT=top-h*0.16;
  G.add(hqCyl(r*0.97,r*0.97,0.08,top-0.04,M.ds));hqBolts(G,r*0.99,top-0.04,Math.round(2*Math.PI*r/0.18),0.024,M.bolt);
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2+0.2,a2=a+Math.PI/8;G.add(hqStrut([Math.cos(a)*r*0.88,top-0.08,Math.sin(a)*r*0.88],[Math.cos(a2)*r*(N>1?0.8:0.32),yT,Math.sin(a2)*r*(N>1?0.8:0.32)],0.02+r*0.018,M.st))}
  if(N>1){G.add(hqCyl(r*0.98,r*0.98,0.07,yT-0.03,hqM('hshield',{color:0x3a3530,roughness:0.85,metalness:0.2})));for(const [ox,oz] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const E=hqBell(false,r*0.5,yT-0.06,bot,M);E.position.set(ox*r*0.46,0,oz*r*0.46);G.add(E)}}
  else{G.add(hqCyl(r*0.36,r*0.36,0.06,yT,M.ds));G.add(hqBell(vac,r,yT,bot,M))}
  return G}
function hqIon(G,M,top,bot,r,h){G.add(hqCyl(r*0.97,r*0.97,0.05,top-0.025,M.ds));G.add(hqCyl(r*0.9,r*0.95,h*0.62,top-0.05-h*0.31,M.gold,32));
  G.add(hqCyl(r*0.98,r*0.98,h*0.32,bot+h*0.16,M.al,64,true));G.add(hqTorus(r*0.98,0.03,bot+0.01,M.ds));
  if(!HQT.grid){HQSD=3;HQT.grid=hqCan(512,512,(x,w,h)=>{x.fillStyle='#14171c';x.fillRect(0,0,w,h);x.fillStyle='#6fb6ff';const s=11;for(let y=0,j=0;y<h;y+=s*0.87,j++)for(let X=(j%2)*s/2;X<w;X+=s){x.beginPath();x.arc(X,y,3.2,0,7);x.fill()}})}
  const gm=hqM('igrid',{map:HQT.grid,emissiveMap:HQT.grid,emissive:0x5aa0ff,emissiveIntensity:0.5,roughness:0.4,metalness:0.7}),gd=new THREE.Mesh(new THREE.CircleGeometry(r*0.9,64),gm);gd.rotation.x=Math.PI/2;gd.position.y=bot+h*0.05;G.add(gd);
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2;const c=hqCyl(0.04,0.04,h*0.4,bot+h*0.2,M.st,8);c.position.x=Math.cos(a)*r*0.99;c.position.z=Math.sin(a)*r*0.99;G.add(c)}return G}

// ---- solid boosters: segmented casing, clevis joints with pins, flared aft skirt, flexible nozzle ----
function hqSrb(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats(),yS=bot+h*0.11,n=Math.max(3,Math.round(h/2.6)),Lc=top-yS;
  const T=hqSkin('srb|'+id,2*Math.PI*r,Lc,{base:'#f1f1ec',panels:1,ring:Lc/n,text:'APOGEE',tcol:'#9a2a24',band:'#b3322b',code:'AP-'+id.toUpperCase(),soot:0.12});
  G.add(hqCyl(r,r,Lc,(top+yS)/2,hqSkinMat('srb|'+id,T,{roughness:0.5,metalness:0.08}),64));
  for(let k=1;k<n;k++){const yy=yS+Lc*k/n;G.add(hqCyl(r*1.022,r*1.022,0.16,yy,hqM('srbj',{color:0xd9dad6,roughness:0.5,metalness:0.2})));hqBolts(G,r*1.03,yy+0.04,Math.round(2*Math.PI*r/0.11),0.02,M.bolt);hqBolts(G,r*1.03,yy-0.04,Math.round(2*Math.PI*r/0.11),0.02,M.bolt)}
  G.add(hqCyl(r*1.02,r*1.02,0.12,top-0.06,M.fl));
  const sk=hqM('skirt',{color:0xe6e6e1,roughness:0.55,metalness:0.15,side:THREE.DoubleSide});G.add(hqLathe([[r*1.16,bot+0.04],[r*1.13,bot+h*0.035],[r*1.01,yS]],sk,64));G.add(hqCyl(r*1.17,r*1.17,0.07,bot+0.035,M.ds));
  for(let k=0;k<16;k++){const a=k/16*Math.PI*2;G.add(hqStrut([Math.cos(a)*r*1.155,bot+0.08,Math.sin(a)*r*1.155],[Math.cos(a)*r*1.025,yS-0.03,Math.sin(a)*r*1.025],0.025,M.al))}
  const cb=hqM('carbon',{color:0x2b2724,roughness:0.85,metalness:0.15,side:THREE.DoubleSide});G.add(hqLathe(hqRes([[r*0.8,bot+0.02],[r*0.55,bot+h*0.05],[r*0.32,yS]],24),cb,48));G.add(hqTorus(r*0.36,0.04+r*0.03,yS-0.02,M.ds));G.add(hqTorus(r*0.8,0.03,bot+0.025,M.ds));
  const cl=new THREE.Mesh(new THREE.CircleGeometry(r*1.0,48),M.bk);cl.rotation.x=Math.PI/2;cl.position.y=yS;G.add(cl);
  const a1=0.6,rw=new THREE.Mesh(new THREE.BoxGeometry(0.08,Lc-0.3,0.16),M.al);rw.position.set(Math.cos(a1)*(r+0.04),(top+yS)/2,Math.sin(a1)*(r+0.04));rw.rotation.y=-a1;G.add(rw);
  for(const yy of [top-0.5,yS+0.6]){const b=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.22,0.34),M.ds);b.position.set(-(r+0.1),yy,0);G.add(b)}
  return G}

// ---- capsules and the probe core ----
function hqPod(id,P,top,bot,r,h){if(id==='probe')return hqProbe(top,bot,r,h);const G=new THREE.Group(),M=hqMats();
  const y1=bot+h*0.09,y2=top-h*0.13,r1=r*0.97,r2=r*0.44,prof=hqRes([[r*0.985,bot],[r,bot+h*0.04],[r1,y1],[r2,y2],[r*0.4,top-h*0.07],[r*0.36,top-h*0.05],[r*0.34,top]],90);
  if(!HQT['pod|'+id]){HQSD=11;const C=2*Math.PI*r,K=Math.min(200,2048/C,2048/prof.L),W=C*K,H=prof.L*K,ts=0.22*K,shade=[];for(let i=0;i<4000;i++)shade.push(Math.round((hqR()-0.5)*16));
    const draw=(x,w,hh,bump)=>{x.fillStyle=bump?'#909090':'#dfe2e6';x.fillRect(0,0,w,hh);let q=0;
      for(let yy=hh*0.06;yy<hh*0.9;yy+=ts){const sq=1/(0.45+0.55*(yy/hh));for(let xx=0;xx<w;xx+=ts/sq){const v=shade[(q++)%4000];if(!bump){x.fillStyle=`rgb(${223+v},${226+v},${230+v})`;x.fillRect(xx+1,yy+1,ts/sq-2,ts-2)}x.fillStyle=bump?'#3a3a3a':'rgba(60,64,70,.5)';x.fillRect(xx,yy,ts/sq,1.4);x.fillRect(xx,yy,1.4,ts)}}
      x.fillStyle=bump?'#606060':'#2c2c30';x.fillRect(0,hh*0.9,w,hh*0.1);x.fillStyle=bump?'#a8a8a8':'#b9bec6';x.fillRect(0,0,w,hh*0.06);if(bump)return;
      const ty=hh*0.62,sq=1/(0.45+0.55*0.62);x.save();x.translate(w*0.25,ty);x.scale(sq,1);x.fillStyle='#1d2430';x.font=`800 ${Math.round(Math.min(hh*0.08,w*0.04))}px Arial`;x.textAlign='center';x.fillText('APOGEE',0,0);x.restore();
      const cx=w*0.25,cy=hh*0.44,R0=Math.min(hh*0.06,w*0.025);x.save();x.translate(cx,cy);x.scale(1/(0.45+0.55*0.44),1);x.fillStyle='#1f3a6b';x.beginPath();x.arc(0,0,R0,0,7);x.fill();x.strokeStyle='#e07a32';x.lineWidth=R0*0.18;x.stroke();x.fillStyle='#fff';x.beginPath();x.moveTo(0,-R0*0.6);x.lineTo(R0*0.35,R0*0.5);x.lineTo(-R0*0.35,R0*0.5);x.fill();x.restore();
      hqGrime(x,w,hh,4000,0.03);hqSoot(x,w,hh,0.35,0.28)};
    HQT['pod|'+id]={map:hqCan(W,H,(x,w,hh)=>draw(x,w,hh,0)),bump:hqCan(W,H,(x,w,hh)=>draw(x,w,hh,1))}}
  const T=HQT['pod|'+id];G.add(hqLathe(prof,hqSkinMat('pod|'+id,T,{roughness:0.55,metalness:0.2}),72));
  const cap=new THREE.Mesh(new THREE.CircleGeometry(r*0.34,48),M.al);cap.rotation.x=-Math.PI/2;cap.position.y=top;G.add(cap);
  const base=new THREE.Mesh(new THREE.CircleGeometry(r*0.985,64),hqM('ablate',{color:0x5a3f2c,roughness:0.9}));base.rotation.x=Math.PI/2;base.position.y=bot;G.add(base);
  const surf=(phi,f,out)=>{const y=y1+(y2-y1)*f,rr=r1+(r2-r1)*f+(out||0),s=Math.sin(phi),c=Math.cos(phi),n=[s*(y2-y1),r1-r2,c*(y2-y1)];return[[s*rr,y,c*rr],n]};
  const nw=P.crew>1?3:2;for(let k=0;k<nw;k++){const phi=Math.PI+(k-(nw-1)/2)*0.42,[p,n]=surf(phi,0.52,0.005),wr=r*0.1;const fr=hqOn(new THREE.Mesh(new THREE.CylinderGeometry(wr*1.3,wr*1.3,0.03,24),M.ds),p,n);G.add(fr);
    const [p2]=surf(phi,0.52,0.022);const gl=hqOn(new THREE.Mesh(new THREE.CylinderGeometry(wr,wr,0.02,24),M.glass),p2,n);G.add(gl)}
  {const [p,n]=surf(Math.PI*1.5,0.42,0.01),hz=hqOn(new THREE.Mesh(new THREE.BoxGeometry(r*0.46,0.035,(y2-y1)*0.34),M.al),p,n);hz.rotateY(Math.PI/2);G.add(hz);const [p2]=surf(Math.PI*1.5,0.42,0.035),hd=hqOn(new THREE.Mesh(new THREE.BoxGeometry(r*0.2,0.03,0.05),M.bk),p2,n);G.add(hd)}
  for(let k=0;k<4;k++){const phi=Math.PI/4+k*Math.PI/2,[p,n]=surf(phi,0.72,0.07),bl=hqOn(new THREE.Mesh(new THREE.BoxGeometry(0.3,0.16,0.26),hqM('rcs',{color:0xd8dbe0,roughness:0.5,metalness:0.3})),p,n);G.add(bl);
    for(const [dx,dz] of [[0.18,0],[-0.18,0],[0,0.15]]){const nz=new THREE.Mesh(new THREE.ConeGeometry(0.045,0.1,10,1,true),M.ds);nz.position.set(dx,0,dz);nz.rotation.z=dx>0?-Math.PI/2:dx<0?Math.PI/2:0;if(dz)nz.rotation.x=Math.PI/2;bl.add(nz)}}
  G.add(hqTorus(r*0.28,0.04+r*0.01,top+0.03,M.st));for(let k=0;k<3;k++){const a=k/3*Math.PI*2,pt=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.22,r*0.14),M.al);pt.position.set(Math.cos(a)*r*0.22,top+0.13,Math.sin(a)*r*0.22);pt.rotation.y=-a;pt.rotation.z=0.3;G.add(pt)}
  {const [p,n]=surf(Math.PI*0.25,0.08,0.03),u=hqOn(new THREE.Mesh(new THREE.BoxGeometry(0.22,0.07,0.3),M.ds),p,n);G.add(u)}
  return G}
function hqProbe(top,bot,r,h){const G=new THREE.Group(),M=hqMats();const bus=new THREE.Mesh(new THREE.CylinderGeometry(r*0.9,r*0.96,h*0.74,8),M.gold);bus.position.y=bot+h*0.43;bus.rotation.y=Math.PI/8;G.add(bus);
  G.add(hqCyl(r*0.94,r*0.94,0.04,bot+h*0.8,M.al,8));G.add(hqCyl(r,r,0.07,bot+0.035,M.ds,48));
  if(!HQT.cell)HQT.cell=hqCan(256,256,(x,w,h)=>{x.fillStyle='#0c1a3a';x.fillRect(0,0,w,h);x.strokeStyle='rgba(160,180,220,.5)';for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*w/8,0);x.lineTo(i*w/8,h);x.moveTo(0,i*h/8);x.lineTo(w,i*h/8);x.stroke()}});
  const cm=hqM('cell',{map:HQT.cell,roughness:0.2,metalness:0.6});for(let k=0;k<4;k++){const a=k*Math.PI/2,c=new THREE.Mesh(new THREE.BoxGeometry(0.02,h*0.42,r*0.55),cm);c.position.set(Math.cos(a)*r*0.92,bot+h*0.43,Math.sin(a)*r*0.92);c.rotation.y=-a;G.add(c)}
  const dr=r*0.38,yd=bot+h*0.82,dish=hqLathe([[0.01,yd],[dr*0.5,yd+0.03],[dr,yd+0.12]],hqM('dish',{color:0xf1f2f4,roughness:0.45,metalness:0.1,side:THREE.DoubleSide}),32);dish.position.set(r*0.3,0,0);G.add(dish);
  G.add(hqStrut([r*0.3,yd+0.02,0],[r*0.3,yd+0.3,0],0.012,M.ds));const fd=hqCyl(0.035,0.035,0.06,yd+0.32,M.ds,10);fd.position.x=r*0.3;G.add(fd);
  G.add(hqStrut([-r*0.6,bot+h*0.82,r*0.3],[-r*0.6,bot+h*0.82+0.7,r*0.3],0.008,M.st));
  const tr=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.12,0.12),M.ds);tr.position.set(-r*0.3,bot+h*0.87,-r*0.4);G.add(tr);const bf=hqCyl(0.05,0.035,0.14,bot+h*0.87+0.12,M.bk,12);bf.position.set(-r*0.3,0,-r*0.4);bf.position.y=bot+h*0.87+0.12;G.add(bf);
  return G}

// ---- nose cones, heat shields, decouplers, parachute cans ----
function hqCone(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats(),raw=[];for(let i=0;i<=30;i++){const t=i/30;raw.push([r*Math.pow(Math.max(0,1-Math.pow(t,1.7)),0.6),bot+h*t])}const pts=hqRes(raw,60);
  const T=hqSkin('cone|'+id,2*Math.PI*r,pts.L,{panels:2,ring:pts.L*0.35});G.add(hqLathe(pts,hqSkinMat('cone|'+id,T),72));
  // separation rails and APOGEE lettering on a band of their own
  for(const a of [0,Math.PI]){const rail=hqTube(pts.filter((_,i)=>i<54).map(([rr,y])=>[Math.sin(a)*(rr+0.012),y,Math.cos(a)*(rr+0.012)]),0.018,M.bk);G.add(rail)}
  if(!HQT['ctxt'])HQT.ctxt=hqCan(1024,128,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#1d2430';x.font='800 84px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('APOGEE',w*0.25,h/2);x.fillText('APOGEE',w*0.75,h/2)});
  const yb=bot+h*0.16,tb=new THREE.Mesh(new THREE.CylinderGeometry(r*0.995,r*1.0,h*0.12,72,1,true),hqM('ctxt',{map:HQT.ctxt,transparent:true,roughness:0.45,metalness:0.1,polygonOffset:true,polygonOffsetFactor:-2}));tb.position.y=yb;tb.scale.setScalar(1.004);
  {const t0=(yb-bot)/h,rr=Math.pow(Math.max(0,1-Math.pow(t0,1.7)),0.6);tb.scale.set(rr*1.006,1,rr*1.006)}G.add(tb);
  G.add(hqCyl(r*1.012,r*1.012,0.09,bot+0.045,M.fl));hqBolts(G,r*1.02,bot+0.045,Math.round(2*Math.PI*r/0.16),0.022,M.bolt);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(0.05+r*0.02,12,8),M.st);tip.position.y=top-0.02;G.add(tip);
  return G}
function hqShield(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats();
  if(!HQT.hex){HQSD=17;HQT.hex=hqCan(1024,1024,(x,w,hh)=>{x.fillStyle='#3a2a1f';x.fillRect(0,0,w,hh);x.strokeStyle='#62482f';x.lineWidth=1.4;const s=9;for(let j=0,y=0;y<hh+s;y+=s*1.5,j++)for(let X=(j%2)*s*0.87;X<w+s;X+=s*1.73){x.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6;x.lineTo(X+Math.cos(a)*s,y+Math.sin(a)*s)}x.closePath();x.stroke()}
    for(let i=0;i<90;i++){const g=x.createRadialGradient(0,0,0,0,0,30+hqR()*110),cx=hqR()*w,cy=hqR()*hh;g.addColorStop(0,`rgba(8,6,5,${0.2+hqR()*0.35})`);g.addColorStop(1,'rgba(8,6,5,0)');x.save();x.translate(cx,cy);x.fillStyle=g;x.fillRect(-150,-150,300,300);x.restore()}});HQT.hex.wrapT=THREE.RepeatWrapping}
  const hm=hqM('hex',{map:HQT.hex,bumpMap:HQT.hex,bumpScale:0.03,roughness:0.95,metalness:0.05});G.add(hqCyl(r,r*0.97,h,(top+bot)/2,hm,72));
  const bd=new THREE.Mesh(new THREE.CircleGeometry(r*0.97,72),hm);bd.rotation.x=Math.PI/2;bd.position.y=bot-0.002;G.add(bd);G.add(hqTorus(r*0.985,0.03,top-0.02,M.ds));hqBolts(G,r*0.99,top-0.06,Math.round(2*Math.PI*r/0.2),0.02,M.bolt);return G}
function hqDec(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats(),ym=(top+bot)/2;G.add(hqCyl(r,r,h,ym,M.al,72));G.add(hqCyl(r*1.004,r*1.004,0.035,ym,M.bk,72));
  for(const yy of [top-0.06,bot+0.06])hqBolts(G,r*1.006,yy,Math.round(2*Math.PI*r/0.14),0.02,M.bolt);
  if(!HQT.haz)HQT.haz=hqCan(128,64,(x,w,hh)=>{x.fillStyle='#f2c230';x.fillRect(0,0,w,hh);x.fillStyle='#16181c';for(let i=-2;i<8;i++){x.beginPath();x.moveTo(i*24,0);x.lineTo(i*24+12,0);x.lineTo(i*24+12+hh,hh);x.lineTo(i*24+hh,hh);x.fill()}});
  const hz=hqM('haz',{map:HQT.haz,roughness:0.6});for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,b=new THREE.Mesh(new THREE.BoxGeometry(0.012,h*0.45,0.4),hz);b.position.set(Math.cos(a)*(r+0.006),ym+h*0.15,Math.sin(a)*(r+0.006));b.rotation.y=-a;G.add(b);
    const sm=hqCyl(0.05,0.05,0.32,ym,M.ds,10);sm.position.x=Math.cos(a+0.4)*(r+0.05);sm.position.z=Math.sin(a+0.4)*(r+0.05);sm.rotation.set(Math.sin(a+0.4)*0.4,0,-Math.cos(a+0.4)*0.4);G.add(sm)}return G}
function hqChute(id,P,top,bot,r,h){const G=new THREE.Group(),M=hqMats(),yc=bot+h*0.5;G.add(hqCyl(r*0.94,r,h*0.5,bot+h*0.25,M.al,48));
  if(!HQT.chc)HQT.chc=hqCan(512,256,(x,w,hh)=>{for(let i=0;i<12;i++){x.fillStyle=i%2?'#f4f4f2':'#e8702c';x.fillRect(i*w/12,0,w/12+1,hh)}x.fillStyle='rgba(0,0,0,.12)';x.fillRect(0,hh-10,w,10)});
  G.add(hqLathe(hqRes([[r*0.95,yc],[r*0.88,yc+h*0.25],[r*0.6,top-h*0.05],[r*0.3,top]],30),hqM('chc',{map:HQT.chc,roughness:0.75}),48));
  for(let k=0;k<4;k++){const a=k*Math.PI/2;G.add(hqTube([[Math.cos(a)*r*0.97,yc-0.05,Math.sin(a)*r*0.97],[Math.cos(a)*r*0.92,yc+h*0.25,Math.sin(a)*r*0.92],[Math.cos(a)*r*0.32,top+0.005,Math.sin(a)*r*0.32]],0.018,M.bk))}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r*0.12,0.02,8,24),M.st);ring.position.y=top+0.03;G.add(ring);G.add(hqTorus(r*0.96,0.025,yc,M.ds));return G}
const HQ={tank:hqTank,eng:hqEng,srb:hqSrb,pod:hqPod,cone:hqCone,shield:hqShield,dec:hqDec,chute:hqChute};
function hqUse(P){try{if(localStorage.getItem('apogee_hq')==='off')return false}catch(e){}return !P.boat&&!P.plane&&!!HQ[P.k]&&P.h>0}
