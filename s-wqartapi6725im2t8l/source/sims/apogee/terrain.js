/* ================= Apogee: mountains, hills and craters, and the sounds of flight ================= */
// One height formula is shared by the physics (where the ground really is) and the 3D view (what you see).
const TER={moon:3200,cinder:4000,veil:2500,rust:5200,rock:700,frost:2400,ember:3000,rime:1800};
function rotAng(b,t){const B=BODIES[b];return(B.rot||0)*t+(b===1?B.m0:0)}
function heightAt(b,x,y,z){const B=BODIES[b],k=B.kind;if(k==='star'||k==='gas')return 0;
  if(k==='terra'&&EARTH.ok)return eHeight(x,y,z);
  if(k==='terra'){const pd=Math.hypot(x-PADDIR[0],y-PADDIR[1],z-PADDIR[2]),e=fbm(x*1.9+7,y*1.9,z*1.9-3)+Math.exp(-pd*pd*40)*0.35+fBump(x,y,z);if(e<0.5)return 0;
    const h=Math.pow((e-0.5)/0.25,1.6)*3800+(fbm(x*24,y*24,z*24,3)-0.5)*500*Math.min(1,(e-0.5)*12);const m=Math.min(1,(e-0.5)*20),d=(fbm(x*380,y*380,z*380,4)-0.5)*2*(260+Math.max(0,h)*0.35)*m+(vnoise(x*1600,y*1600,z*1600)-0.5)*90*m+(vnoise(x*6400,y*6400,z*6400)-0.5)*22*m;return Math.max(0,h+d)*clamp((pd-0.012)/0.02,0,1)*fFlat(x,y,z)}
  const a=TER[k]||2000;let h=(fbm(x*2.6+3,y*2.6,z*2.6)-0.5)*2*a+(fbm(x*11,y*11,z*11,3)-0.5)*a*0.35;const c=vnoise(x*7,y*7,z*7);if(c>0.72){const d=(c-0.72)/0.28;h-=a*0.6*Math.sin(d*Math.PI)*(d<0.8?1:0.3)}
  // close-up detail: ridges and small craters a few km across
  h+=(fbm(x*300,y*300,z*300,4)-0.5)*a*0.22+(vnoise(x*2400,y*2400,z*2400)-0.5)*a*0.02;const c2=vnoise(x*90,y*90,z*90);if(c2>0.8){const d=(c2-0.8)/0.2;h-=a*0.12*Math.sin(d*Math.PI)}return h}
// ground height under a point of the orbit plane (angle around the world, at time t)
function groundH(b,ang,t){const p=ang-rotAng(b,t);return heightAt(b,Math.cos(p),0,Math.sin(p))}
// ground height under any point around a world, in or out of the flat plane (physics x,y is the plane; z is depth)
function groundH3(b,dx,dy,dz,t){const r=Math.hypot(dx,dy,dz)||1,th=rotAng(b,t),c=Math.cos(th),s=Math.sin(th),lx=(c*dx+s*dy)/r,ly=(-s*dx+c*dy)/r;return heightAt(b,lx,dz/r,ly)}
// how steep the ground is at a point (rise over run, sampled 20 m each way)
function tangentFrame(dx,dy,dz){const r=Math.hypot(dx,dy,dz)||1,u=[dx/r,dy/r,dz/r];let e1=[-u[1],u[0],0];let l=Math.hypot(...e1);if(l<1e-6){e1=[1,0,0];l=1}e1=e1.map(v=>v/l);const e2=[u[1]*e1[2]-u[2]*e1[1],u[2]*e1[0]-u[0]*e1[2],u[0]*e1[1]-u[1]*e1[0]];return{u,e1,e2,r}}
function groundAt(b,F,a,c,t){const R0=BODIES[b].R;return groundH3(b,F.u[0]*R0+F.e1[0]*a+F.e2[0]*c,F.u[1]*R0+F.e1[1]*a+F.e2[1]*c,F.u[2]*R0+F.e1[2]*a+F.e2[2]*c,t)}
function groundSlope(b,dx,dy,dz,t,a0,c0){const F=tangentFrame(dx,dy,dz),s=20,a=a0||0,c=c0||0;return Math.max(Math.abs(groundAt(b,F,a+s,c,t)-groundAt(b,F,a-s,c,t)),Math.abs(groundAt(b,F,a,c+s,t)-groundAt(b,F,a,c-s,t)))/(2*s)}
// the flattest place to land within about 800 m (prefers close spots)
function flatSpot(b,dx,dy,dz,t){let best=null;for(let d=60;d<=840;d+=60)for(let k=0;k<16;k++){const an=k/16*6.2832,a=Math.cos(an)*d,c=Math.sin(an)*d,sl=groundSlope(b,dx,dy,dz,t,a,c),sc=sl*1200+d*0.08;if(sl<0.14&&(!best||sc<best.sc))best={a,c,sl,sc,d}}return best}
function radarAlt(r){const q=rel(r,S.t);return Math.hypot(q.dx,q.dy,q.dz)-BODIES[q.b].R-groundH3(q.b,q.dx,q.dy,q.dz,S.t)}
/* ---------- the 3D ground near you: a detailed patch of terrain that follows the camera ---------- */
// a fine, repeating grain (pebbles, grass tufts, dust) that makes the ground look detailed up close
function grainTex(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#e8e8e8';x.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const v=170+Math.random()*85|0,s=Math.random()<0.1?3:1.4;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(Math.random()*256,Math.random()*256,s,s)}for(let i=0;i<60;i++){x.fillStyle=`rgba(90,90,90,${0.08+Math.random()*0.1})`;x.beginPath();x.arc(Math.random()*256,Math.random()*256,3+Math.random()*10,0,7);x.fill()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t}
function buildPatch(b,c,s){const B=BODIES[b],N=200,UV=new Float32Array((N+1)*(N+1)*2),HH=new Float32Array((N+1)*(N+1)),P=new Float32Array((N+1)*(N+1)*3),C=new Float32Array(P.length),I=[];const up=Math.abs(c[1])<0.9?[0,1,0]:[1,0,0];
  let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]];let l=Math.hypot(...e1);e1=e1.map(v=>v/l);const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]];
  const fn=B.kind==='terra'?terraAt:B.kind==='moon'?lunaAt:WORLDTEX[B.kind],ts=Math.tan(s);let k=0;
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u0=i/N*2-1,v0=j/N*2-1,u=Math.sign(u0)*Math.abs(u0)**1.9,v=Math.sign(v0)*Math.abs(v0)**1.9;let d=[c[0]+(e1[0]*u+e2[0]*v)*ts,c[1]+(e1[1]*u+e2[1]*v)*ts,c[2]+(e1[2]*u+e2[2]*v)*ts];l=Math.hypot(...d);d=d.map(x=>x/l);
    const m=Math.max(Math.abs(u0),Math.abs(v0)),w=m<0.8?1:Math.max(0,1-(m-0.8)/0.2),wf=w*w*(3-2*w);let h=heightAt(b,d[0],d[1],d[2])*wf;if(B.kind==='terra'){const pq=Math.hypot(d[0]-PADDIR[0],d[1]-PADDIR[1],d[2]-PADDIR[2]);if(pq<0.0078)h-=pq<0.0064?3:3*(0.0078-pq)/0.0014}
    const rr0=B.R+h-(1-wf)*15;HH[k/3]=h;const gs=ts*B.R/90;if(B.kind==='terra'&&EARTH.ok){UV[k/3*2]=i/N;UV[k/3*2+1]=j/N}else{UV[k/3*2]=u*gs;UV[k/3*2+1]=v*gs}P[k]=d[0]*rr0;P[k+1]=d[1]*rr0;P[k+2]=d[2]*rr0;let col=fn(d[0],d[1],d[2]);
    C[k]=col[0]/255;C[k+1]=col[1]/255;C[k+2]=col[2]/255;k+=3}
  // what the ground is made of, from its height, steepness and whether it sits in a hollow or on a ridge
  const AO=new Float32Array((N+1)*(N+1));const DIR=new Float32Array((N+1)*(N+1)*3);for(let q=0;q<DIR.length/3;q++){const L0=Math.hypot(P[q*3],P[q*3+1],P[q*3+2])||1;DIR[q*3]=P[q*3]/L0;DIR[q*3+1]=P[q*3+1]/L0;DIR[q*3+2]=P[q*3+2]/L0}
  const mix=(a,b2,f)=>[a[0]+(b2[0]-a[0])*f,a[1]+(b2[1]-a[1])*f,a[2]+(b2[2]-a[2])*f],hx=s=>[parseInt(s.slice(1,3),16)/255,parseInt(s.slice(3,5),16)/255,parseInt(s.slice(5,7),16)/255];
  const T={grass:hx('#4a7330'),grass2:hx('#6b8a35'),dry:hx('#9a9455'),forest:hx('#24401c'),rock:hx('#5e564b'),rock2:hx('#736859'),snow:hx('#e9edf2'),sand:hx('#c9b787'),water:hx('#1c4a72'),
    rust:hx('#9a3f1f'),rust2:hx('#c2602f'),rustDust:hx('#d48a57'),rustRock:hx('#4e2416'),moon:hx('#55534f'),moonDark:hx('#3a3937'),moonBright:hx('#7e7c78')};
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const q=j*(N+1)+i,i0=Math.max(0,i-2),i1=Math.min(N,i+2),j0=Math.max(0,j-2),j1=Math.min(N,j+2),qa=j*(N+1)+i0,qb=j*(N+1)+i1,qc=j0*(N+1)+i,qd=j1*(N+1)+i;
    const sp=Math.hypot(P[qb*3]-P[qa*3],P[qb*3+1]-P[qa*3+1],P[qb*3+2]-P[qa*3+2])||1,sp2=Math.hypot(P[qd*3]-P[qc*3],P[qd*3+1]-P[qc*3+1],P[qd*3+2]-P[qc*3+2])||1,h=HH[q],
      sl=Math.max(Math.abs(HH[qb]-HH[qa])/sp,Math.abs(HH[qd]-HH[qc])/sp2),curv=(h-(HH[qa]+HH[qb]+HH[qc]+HH[qd])/4)/((sp+sp2)/4+1),x=DIR[q*3],y=DIR[q*3+1],z=DIR[q*3+2];
    let col=[C[q*3],C[q*3+1],C[q*3+2]];
    // every world has its own palette: regions, slopes, hollows, ridges and poles all get different colours
    const lat=Math.abs(y),n1=vnoise(x*700,y*700,z*700),n2=vnoise(x*260+9,y*260,z*260),reg=fbm(x*5+11,y*5,z*5,3),reg2=fbm(x*9-4,y*9+2,z*9,3),band=0.5+0.5*Math.sin(h*0.035+n2*4);
    if(B.kind==='terra'&&EARTH.ok){const n3=vnoise(x*900,y*900,z*900);col=col.map(v=>v*(0.93+0.14*n3));if(sl>0.45)col=mix(col,mix(T.rock,T.rock2,n1),clamp((sl-0.45)/0.4,0,0.5))}
    else if(B.kind==='terra'){const water=col[2]>col[1]&&col[2]>col[0]&&h<0.5;if(water)col=mix(T.water,[col[0],col[1],col[2]],0.3);else{
        const n3=fbm(x*1400,y*1400,z*1400,3);col=mix(T.grass,T.grass2,n1);col=mix(col,hx('#86a844'),clamp((n2-0.45)*2,0,0.5));
        if(reg>0.6&&lat<0.55){const d=clamp((reg-0.6)*6,0,1);col=mix(col,mix(mix(hx('#d8b878'),hx('#c98d4f'),n1),hx('#a5573a'),clamp((n2-0.55)*3,0,1)),d)}
        else if(reg>0.53&&lat<0.6)col=mix(col,hx('#a7a24f'),clamp((reg-0.53)*10,0,0.8));
        if(n2>0.62)col=mix(col,T.dry,clamp((n2-0.62)*4,0,0.7));
        if(n3>0.52&&h<1500&&sl<0.45&&reg<0.6){const autumn=reg2>0.62?clamp((reg2-0.62)*6,0,1):0,fc=mix(mix(T.forest,hx('#2f5527'),n1),mix(hx('#b06a2a'),hx('#c9963a'),n2),autumn*0.85);col=mix(col,fc,clamp((n3-0.52)*7,0,1))}
        if(h>5&&h<120&&curv<-0.035&&sl<0.12&&reg<0.6)col=mix(col,hx('#2b6290'),clamp((-curv-0.035)*25,0,1));
        if(h<30&&sl<0.1)col=mix(col,T.sand,clamp(1-h/30,0,1)*0.9);
        if(h>1100)col=mix(col,mix(T.rock,T.rock2,n1),clamp((h-1100)/900,0,1));
        if(sl>0.4)col=mix(col,mix(mix(T.rock,hx('#7a5a45'),band),hx('#9a7058'),reg>0.6?0.5:0),clamp((sl-0.4)/0.35,0,1));
        // farmland around the launch site: a patchwork of crops, meadows and ploughed fields
        if(z<0&&h<400){const u=x*640000,v=y*640000,pdm=Math.hypot(u,v);if(pdm<11000){const w=clamp((14000-pdm)/5000,0,1)*clamp((pdm-60)/120,0,1)*clamp(1-(sl-0.25)*4,0,1);if(w>0){const ca=0.948,sa=0.317,fu=u*ca-v*sa,fv=u*sa+v*ca,cu=Math.floor(fu/520),cv=Math.floor(fv/380),hs=Math.abs(Math.sin(cu*127.1+cv*311.7)*43758.5)%1,
          FC=['#4f8a34','#77a83f','#d1b95c','#a8874e','#6c5638','#3f7330','#95b648','#dcc66e','#87a93c','#b49c46','#5a9a3c','#c7a34a'];let fc=hx(FC[Math.floor(hs*FC.length)]);fc=mix(fc,mix(fc,hx('#2e3b22'),0.35),n1*0.6);col=mix(col,fc,w)}if(pdm<800)col=mix(col,mix(hx('#2b5a1f'),hx('#3b6b28'),n1),clamp((800-pdm)/350,0,1))}}
        if(lat>0.55)col=mix(col,hx('#8c8f6e'),clamp((lat-0.55)*5,0,0.8));if(lat>0.78)col=mix(col,T.snow,clamp((lat-0.78)*8,0,1));
        if(h>3200){const sn=clamp((h-3200)/300,0,1)*clamp(1-(sl-0.3)/0.25,0,1);col=mix(col,T.snow,sn)}}}
    else if(B.kind==='rust'){const n2b=fbm(x*90,y*90,z*90,3);col=mix(T.rust,T.rust2,n1*0.7+n2b*0.3);if(reg>0.6)col=mix(col,hx('#3d2a24'),clamp((reg-0.6)*5,0,0.85));if(n2>0.66&&sl<0.15)col=mix(col,hx('#d9893f'),clamp((n2-0.66)*5,0,0.8));
      if(curv<-0.02)col=mix(col,T.rustDust,clamp(-curv*8,0,0.7));if(sl>0.3)col=mix(col,mix(hx('#7a3a22'),hx('#b8633a'),band),clamp((sl-0.3)/0.4,0,0.9));if(lat>0.8)col=mix(col,hx('#e8e2da'),clamp((lat-0.8)*8,0,1))}
    else if(B.kind==='moon'){const m=fbm(x*1.3+5,y*1.3,z*1.3);col=mix(mix(hx('#8b8478'),hx('#6f6c68'),n1),mix(hx('#3d3f44'),hx('#45403b'),n2),m>0.56?0.85:0);
      if(curv>0.015)col=mix(col,T.moonBright,clamp(curv*10,0,0.8));const ray=vnoise(x*60,y*60,z*60*0.3);if(ray>0.8&&m<=0.56)col=mix(col,hx('#a9a7a2'),clamp((ray-0.8)*3,0,0.5))}
    else if(B.kind==='cinder'){col=mix(hx('#2a2522'),hx('#5a3a2a'),n1*0.8);if(n2>0.65)col=mix(col,hx('#c9b23a'),clamp((n2-0.65)*4,0,0.7));if(curv<-0.03)col=mix(col,hx('#ff5a1e'),clamp((-curv-0.03)*15,0,1));if(sl>0.35)col=mix(col,hx('#1c1816'),0.5)}
    else if(B.kind==='frost'){col=mix(hx('#e9f0f6'),hx('#9cc3e6'),n1*0.7+reg*0.3);if(curv<-0.025)col=mix(col,hx('#5fb7d9'),clamp((-curv-0.025)*14,0,0.9));if(sl>0.35)col=mix(col,hx('#7d8794'),clamp((sl-0.35)/0.4,0,0.8))}
    else if(B.kind==='veil'){col=mix(mix(hx('#c9a24a'),hx('#a88a5a'),n1),hx('#e0cf9a'),clamp((n2-0.5)*2,0,0.6));if(reg>0.6)col=mix(col,hx('#8a5a2e'),0.6);if(sl>0.3)col=mix(col,hx('#6e4a28'),clamp((sl-0.3)/0.4,0,0.7))}
    else if(B.kind==='ember'){col=mix(hx('#3a1e18'),hx('#6a2318'),n1);if(curv<-0.03)col=mix(col,hx('#e0651e'),clamp((-curv-0.03)*14,0,1));if(n2>0.7)col=mix(col,hx('#1a1210'),0.6)}
    else if(B.kind==='rime'){col=mix(mix(hx('#c7d6e2'),hx('#eef3f7'),n1),hx('#9a98b0'),clamp((reg-0.5)*2,0,0.7));if(sl>0.3)col=mix(col,hx('#59607a'),clamp((sl-0.3)/0.4,0,0.8))}
    else{const k=0.86;col=[clamp((col[0]-0.5)*1.25+0.5,0,1)*k,clamp((col[1]-0.5)*1.25+0.5,0,1)*k,clamp((col[2]-0.5)*1.25+0.5,0,1)*k];if(sl>0.3){const r=clamp((sl-0.3)/0.4,0,0.4);col=col.map(v=>v*(1-r))}}
    // hollows a bit darker, ridges a bit brighter (soft shading that works from any viewing angle)
    const ao=clamp(1+curv*(B.atm?3:5),0.72,1.18);// colours are picked by eye (sRGB); the renderer works in linear light, so convert
    AO[q]=ao;C[q*3]=Math.pow(clamp(col[0]*ao,0,1),2.2);C[q*3+1]=Math.pow(clamp(col[1]*ao,0,1),2.2);C[q*3+2]=Math.pow(clamp(col[2]*ao,0,1),2.2)}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b2=a+1,c2=a+N+1,d2=c2+1;I.push(a,c2,b2,b2,c2,d2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();g.userData.ao=AO;return g}
// close to a rocky world, hide the smooth far-away globe (it sits at the average height and would cover craters and valleys)
function baseShow(cb,show){if(GL.baseHid!=null&&(GL.baseHid!==cb||show)){const o=GL.B[GL.baseHid];if(o&&o.mesh&&o.mesh.material)o.mesh.material.visible=true;GL.baseHid=null}if(!show&&cb>0){const o=GL.B[cb];if(o&&o.mesh&&o.mesh.material){o.mesh.material.visible=false;GL.baseHid=cb}}}
function updatePatch(cb,cam,fx,fy,t){if(!GL.ok)return;const B=BODIES[cb],o=GL.B&&GL.B[cb];if(!o||B.kind==='star'||B.kind==='gas'){if(GL.patch)GL.patch.mesh.visible=false;if(GL.rocks)GL.rocks.visible=false;baseShow(cb,true);return}
  const bp=bodyPos(cb,t),wx=fx+cam.position.x-bp[0],wy=cam.position.y+(GL.fz||0),wz=fy+cam.position.z-bp[1],r=Math.hypot(wx,wy,wz),alt=r-B.R;if(alt>150000){if(GL.patch)GL.patch.mesh.visible=false;if(GL.rocks)GL.rocks.visible=false;baseShow(cb,true);return}
  GL.camAlt=alt;GL.camB=cb;const th=rotAng(cb,t),ct=Math.cos(th),st=Math.sin(th),c=[(ct*wx+st*wz)/r,wy/r,(-st*wx+ct*wz)/r],s=clamp(Math.max(alt,1500)*16,40000,450000)/B.R;
  baseShow(cb,!(alt<20000&&BODIES[cb].kind!=='terra'));const P0=GL.patch;if(P0&&P0.b===cb){const ang=Math.acos(clamp(P0.c[0]*c[0]+P0.c[1]*c[1]+P0.c[2]*c[2],-1,1));if(ang<P0.s*(alt<6000?0.012:0.06)&&s/P0.s>0.6&&s/P0.s<1.6){P0.mesh.visible=true;return}}
  const g=buildPatch(cb,c,s);if(P0){P0.mesh.parent&&P0.mesh.parent.remove(P0.mesh);P0.mesh.geometry.dispose()}
  if(P0&&P0.own){P0.mesh.material.map&&P0.mesh.material.map.dispose();P0.mesh.material.dispose()}const own=B.kind==='terra'&&EARTH.ok;const mesh=new THREE.Mesh(g,own?new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,side:THREE.DoubleSide}):(GL.patchMat||(GL.patchMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,side:THREE.DoubleSide,map:grainTex()}))));mesh.receiveShadow=false;o.grp.add(mesh);GL.patch={b:cb,c,s,mesh,own};if(own)ePatchSat(cb,c,s,mesh).catch(e=>console.warn(e));placeRocks(cb,c,o)}
// boulders scattered around (rocky worlds everywhere; on Terra only up in the mountains), on a fixed grid so they don't jump about
function placeRocks(cb,c,o){const B=BODIES[cb];if(!GL.rocks){const geo=new THREE.DodecahedronGeometry(1,0);GL.rocks=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0x8a8580,roughness:0.95,flatShading:true}),500);GL.rocks.castShadow=true;GL.rocks.receiveShadow=true;GL.rocks.frustumCulled=false}
  const R0=GL.rocks;if(R0.parent!==o.grp){R0.parent&&R0.parent.remove(R0);o.grp.add(R0)}const col={terra:0x4a4540,moon:0x3e3c3a,rust:0x5a2a1a,cinder:0x3a302c,frost:0x9aa6b2,ember:0x30261f,rime:0x86929c,veil:0x6a5c44}[B.kind]||0x55504c;R0.material.color.setHex(col);
  const up=Math.abs(c[1])<0.9?[0,1,0]:[1,0,0];let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]],l=Math.hypot(...e1);e1=e1.map(v=>v/l);const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]];
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sc=new THREE.Vector3(),Pn=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);let n=0;const span=4000/B.R,cell=span/22;
  const gi0=Math.round((c[0]*e1[0]+c[1]*e1[1]+c[2]*e1[2])/cell),gj0=Math.round((c[0]*e2[0]+c[1]*e2[1]+c[2]*e2[2])/cell);
  for(let gi=-14;gi<=14&&n<500;gi++)for(let gj=-14;gj<=14&&n<500;gj++){const hsh=Math.abs(Math.sin((gi+gi0)*127.1+(gj+gj0)*311.7+cb*17.3)*43758.5)%1;if(hsh>0.55)continue;const ox=(hsh*7.3)%1,oy=(hsh*13.7)%1,uu=(gi+ox-0.5)*cell,vv=(gj+oy-0.5)*cell;
    let d=[c[0]+e1[0]*uu+e2[0]*vv,c[1]+e1[1]*uu+e2[1]*vv,c[2]+e1[2]*uu+e2[2]*vv];const L2=Math.hypot(...d);d=d.map(x=>x/L2);if(B.kind==='terra'&&Math.hypot(d[0]-PADDIR[0],d[1]-PADDIR[1],d[2]-PADDIR[2])<0.008)continue;const h=heightAt(cb,d[0],d[1],d[2]);if(B.kind==='terra'&&h<250)continue;
    const sz=(1.2+hsh*hsh*14)*(B.kind==='terra'?1.5:1);Pn.set(d[0],d[1],d[2]).multiplyScalar(B.R+h+sz*0.25);Q.setFromUnitVectors(Y,Pn.clone().normalize());Sc.set(sz,sz*(0.5+hsh*0.5),sz*(0.7+ox*0.6));M.compose(Pn,Q,Sc);R0.setMatrixAt(n++,M)}
  R0.count=n;R0.instanceMatrix.needsUpdate=true;R0.visible=n>0}
/* ---------- sound: engine roar, wind, bangs (made on the fly, nothing to download) ---------- */
const SND={on:true,ctx:null,eng:null,wind:null,nb:null};try{SND.on=localStorage.getItem('apogee_sound')!=='off'}catch(e){}
function sndCtx(){if(!SND.ctx){try{SND.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return null}}if(SND.ctx.state==='suspended')SND.ctx.resume().catch(()=>{});return SND.ctx}
function sndNoise(c){if(!SND.nb){const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let last=0;for(let i=0;i<d.length;i++){last=(last+0.06*(Math.random()*2-1))/1.06;d[i]=last*3+(Math.random()*2-1)*0.15}SND.nb=b}const s=c.createBufferSource();s.buffer=SND.nb;s.loop=true;return s}
function sndLoops(){const c=SND.ctx;if(!c||SND.eng)return;const mk=(type,f,q)=>{const s=sndNoise(c),fl=c.createBiquadFilter(),g=c.createGain();fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;s.connect(fl).connect(g).connect(c.destination);s.start(0,Math.random()*1.5);return{g,fl}};SND.eng=mk('lowpass',420,0.7);SND.wind=mk('bandpass',900,0.5)}
addEventListener('pointerdown',()=>{if(SND.on&&sndCtx())sndLoops()});addEventListener('keydown',()=>{if(SND.on&&sndCtx())sndLoops()});
function sndTick(){if(!SND.eng)return;const c=SND.ctx,now=c.currentTime,live=SND.on&&$('home').hidden&&!S.paused&&R&&!R.dead;let ge=0,gw=0,fe=420;
  if(live){const q=rel(R,S.t),den=rho(q.b,Math.hypot(q.dx,q.dy)-BODIES[q.b].R),air=clamp(den/1.2,0,1),push=clamp((R.thrAcc||0)/25,0,1);ge=push*(0.12+0.5*Math.sqrt(air))*(GL.dist>3e4?0.4:1);fe=260+push*500+air*200;gw=clamp(Math.sqrt(R.q||0)/220,0,0.35)}
  SND.eng.g.gain.setTargetAtTime(ge,now,0.08);SND.eng.fl.frequency.setTargetAtTime(fe,now,0.1);SND.wind.g.gain.setTargetAtTime(gw,now,0.2);
  // sonic boom as you break the sound barrier in the air
  if(live){const M=R.mach||0;if(SND.lastM!=null&&SND.lastM<1&&M>=1&&(R.q||0)>500){sndHit('sonic');setTimeout(()=>sndHit('sonic'),130)}SND.lastM=M}}
function sndHit(kind){if(!SND.on||!SND.ctx||!$('home').hidden)return;const c=SND.ctx,t=c.currentTime,s=sndNoise(c),fl=c.createBiquadFilter(),g=c.createGain();const P={stage:[1400,0.25,0.25],boom:[500,1.2,0.9],chute:[2400,0.15,0.18],sonic:[380,0.45,0.75]}[kind]||[900,0.2,0.2];fl.type='lowpass';fl.frequency.value=P[0];g.gain.setValueAtTime(P[2],t);g.gain.exponentialRampToValueAtTime(0.0001,t+P[1]);s.connect(fl).connect(g).connect(c.destination);s.start(t);s.stop(t+P[1]+0.05)}
(()=>{const oS=stage;stage=r=>{const n=r?r.staged:0;oS(r);if(r&&r.staged!==n)sndHit('stage')}})();
(()=>{const oB=boom;boom=(r,why)=>{if(r&&!r.dead)sndHit('boom');return oB(r,why)}})();
(()=>{const oC=openChute;openChute=r=>{const was=r.chute;oC(r);if(r.chute===2&&was!==2)sndHit('chute')}})();

/* ---------- real clouds over Terra's launch site: you fly up through them ---------- */
function nearClouds(){const vis=GL.camB===0&&GL.camAlt<40000;if(!GL.nc){if(!vis)return;const g=new THREE.Group(),T=BODIES[0],tex=puffTex(),c=PADDIR,up=[0,1,0];let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]],l=Math.hypot(...e1);e1=e1.map(v=>v/l);const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]];
  let sd=11;const RN=()=>(sd=(sd*16807)%2147483647)/2147483647;const mats=[0.95,0.88,0.8].map(v=>new THREE.SpriteMaterial({map:tex,color:new THREE.Color(v,v,v*1.02),transparent:true,opacity:0.8,depthWrite:false,fog:false}));
  for(let i=0;i<150;i++){const ang=RN()*6.283,dist=(0.006+RN()*0.11),alt=2500+RN()*3500,cu=Math.cos(ang)*dist,cv=Math.sin(ang)*dist,n=3+(RN()*4|0);for(let k=0;k<n;k++){const ou=cu+(RN()-0.5)*0.003,ov=cv+(RN()-0.5)*0.003;let d=[c[0]+e1[0]*ou+e2[0]*ov,c[1]+e1[1]*ou+e2[1]*ov,c[2]+e1[2]*ou+e2[2]*ov];const L=Math.hypot(...d);d=d.map(x=>x/L);const r=T.R+alt+(RN()-0.3)*400,sp=new THREE.Sprite(mats[k%3]);sp.position.set(d[0]*r,d[1]*r,d[2]*r);const sz=500+RN()*900;sp.scale.set(sz*1.6,sz,1);g.add(sp)}}
  GL.nc=g;GL.B[0].grp.add(g)}GL.nc.visible=vis;
  if(typeof WX!=='undefined'&&GL.ncK!==WX.k){GL.ncK=WX.k;const ch=GL.nc.children,n=ch.length,dark=WX.k.storm?0.42:WX.k.c>0.9?0.72:1;ch.forEach((s,i)=>{s.visible=i<n*WX.k.c+1;s.material.color.setRGB(dark*0.95,dark*0.95,dark*0.98)})}}

/* ---------- Terra's sea: is a spot open water, and a moving, wavy sea surface near you ---------- */
function seaAtUnit(x,y,z){if(EARTH.ok)return !eLandAt(x,y,z);const pd=Math.hypot(x-PADDIR[0],y-PADDIR[1],z-PADDIR[2]),pd2=0;return fbm(x*1.9+7,y*1.9,z*1.9-3)+Math.exp(-pd*pd*40)*0.35+fBump(x,y,z)<0.5}
function isSea(b,dx,dy,dz,t){if(BODIES[b].kind!=='terra')return false;const r=Math.hypot(dx,dy,dz)||1,th=rotAng(b,t),c=Math.cos(th),s=Math.sin(th);return seaAtUnit((c*dx+s*dy)/r,dz/r,(-s*dx+c*dy)/r)}
function waveH(x,y,z,tt){// a few rolling swells plus small ripples (metres)
  return 0.7*Math.sin(x*9000+tt*0.8)+0.5*Math.sin(z*7600-tt*0.95+y*5000)+0.25*Math.sin((x+z)*16000+tt*1.7)}
function seaTick(){if(!GL.ok)return;const show=GL.camB===0&&GL.camAlt<25000&&GL.patch&&GL.patch.b===0;if(!show){if(GL.sea)GL.sea.mesh.visible=false;return}
  const T=BODIES[0],c=GL.patch.c,S=clamp(Math.max(GL.camAlt,600)*4,2400,30000)/T.R;let G=GL.sea;
  if(!G||Math.acos(clamp(G.c[0]*c[0]+G.c[1]*c[1]+G.c[2]*c[2],-1,1))>G.s*0.3||S/G.s>1.6||S/G.s<0.6){
    const N=120,up=Math.abs(c[1])<0.9?[0,1,0]:[1,0,0];let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]],l=Math.hypot(...e1);e1=e1.map(v=>v/l);const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]];
    const D=new Float32Array((N+1)*(N+1)*3),W=new Uint8Array((N+1)*(N+1)),I=[];let k=0;
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u=(i/N*2-1)*S,v=(j/N*2-1)*S;let d=[c[0]+e1[0]*u+e2[0]*v,c[1]+e1[1]*u+e2[1]*v,c[2]+e1[2]*u+e2[2]*v];const L=Math.hypot(...d);d=d.map(x=>x/L);D[k*3]=d[0];D[k*3+1]=d[1];D[k*3+2]=d[2];W[k]=seaAtUnit(d[0],d[1],d[2])?1:0;k++}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b2=a+1,c2=a+N+1,d2=c2+1;if(W[a]||W[b2]||W[c2]||W[d2])I.push(a,c2,b2,b2,c2,d2)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(D.length),3));g.setIndex(I);
    if(G){G.mesh.geometry.dispose();G.mesh.geometry=g}else{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x174a78,roughness:0.45,metalness:0,side:THREE.DoubleSide}));m.receiveShadow=true;GL.B[0].grp.add(m);G=GL.sea={mesh:m}}
    Object.assign(G,{c:c.slice(),s:S,D,W,N})}
  G.mesh.visible=true;const P=G.mesh.geometry.attributes.position.array,tt=performance.now()/1000,R0=T.R;
  for(let q=0;q<G.W.length;q++){const x=G.D[q*3],y=G.D[q*3+1],z=G.D[q*3+2],ii=q%(G.N+1),jj=(q/(G.N+1))|0,m=Math.max(Math.abs(ii/G.N*2-1),Math.abs(jj/G.N*2-1)),f=m<0.6?1:Math.max(0,1-(m-0.6)/0.4),r=G.W[q]?R0+0.15+waveH(x,y,z,tt)*f:R0-25;P[q*3]=x*r;P[q*3+1]=y*r;P[q*3+2]=z*r}
  G.mesh.geometry.attributes.position.needsUpdate=true;G.mesh.geometry.computeVertexNormals()}
