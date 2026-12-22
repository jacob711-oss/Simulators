/* ===== a13: light aircraft at airliner quality: lofted fuselages with a painted livery, windows, cowling, exhausts, antennas ===== */
const GA={cabin:{wren:1,mallard:1,heron:1,kestrel:1},cache:{}};
function gaR(prof,z){let k=0;while(k<prof.length-2&&prof[k+1][0]>z)k++;const [za,ra]=prof[k],[zb,rb]=prof[k+1],t=clamp((z-za)/(zb-za),0,1),tt=t*t*(3-2*t);return Math.max(lerp(ra,rb,(ra<rb)?Math.sin(t*Math.PI/2):tt),0.001)}
function gaLivery(id,A,info){const key=id;if(GA.cache[key])return GA.cache[key];const W=2048,H=512,c=cnv(W,H,(g)=>{
    const col=A.col!=null?'#'+new THREE.Color(A.col).getHexString():'#c0392b',col2=A.col2!=null?'#'+new THREE.Color(A.col2).getHexString():'#1d4fa8',F=f=>f*W;
    g.fillStyle='#f3f4f2';g.fillRect(0,0,W,H);
    // belly and cheatlines (y: 0 bottom, H/4 left side, H/2 top, 3H/4 right side)
    g.fillStyle='#e4e6e8';g.fillRect(0,0,W,H*0.08);g.fillRect(0,H*0.92,W,H*0.08);
    for(const sy of [0.25,0.75]){const dir=sy<0.5?1:-1,y=H*sy;
      g.fillStyle=col;g.beginPath();g.moveTo(F(0.1),y-dir*H*0.055);g.lineTo(F(0.78),y-dir*H*0.05);g.quadraticCurveTo(F(0.9),y-dir*H*0.03,F(1),y+dir*H*0.1);g.lineTo(F(1),y+dir*H*0.06);g.quadraticCurveTo(F(0.9),y-dir*H*0.005,F(0.78),y-dir*H*0.025);g.lineTo(F(0.1),y-dir*H*0.03);g.fill();
      g.fillStyle=col2;g.fillRect(F(0.1),y-dir*H*0.022-H*0.006,F(0.68),H*0.012)}
    // cowling (nose): coloured, with panel lines, cooling inlets and louvres
    g.fillStyle=col;g.fillRect(0,0,F(info.cowl),H);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(F(info.cowl)-2,0,3,H);
    for(const sy of [0.25,0.75])for(let k=0;k<5;k++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(F(info.cowl*0.55)+k*9,H*sy-H*0.03,4,H*0.06)}
    // panel seams and rivet rows
    g.fillStyle='rgba(60,66,74,.28)';for(const f of info.seams)g.fillRect(F(f),0,1.5,H);for(let x=F(info.cowl);x<W;x+=7){for(const y of [H*0.08,H*0.92]){g.fillRect(x,y,1.5,1.5)}}
    // windscreen: dark glass with a frame and reflection
    const [w0,w1]=info.ws;if(info.noWs){}else{g.fillStyle='#101a26';g.beginPath();g.moveTo(F(w0),H*0.36);g.lineTo(F(w1),H*0.3);g.lineTo(F(w1),H*0.7);g.lineTo(F(w0),H*0.64);g.fill();
    g.fillStyle='#2a3646';g.fillRect(F((w0+w1)/2)-1.5,H*0.33,3,H*0.34);g.fillStyle='rgba(170,210,255,.18)';g.beginPath();g.moveTo(F(w0)+6,H*0.4);g.lineTo(F(w1)-10,H*0.36);g.lineTo(F(w1)-18,H*0.42);g.lineTo(F(w0)+4,H*0.46);g.fill()}
    // side windows
    for(const sy of [0.25,0.75]){const y=H*sy;for(const [f0,f1,n,round] of info.win){const sp=(f1-f0)/n;for(let k=0;k<n;k++){const x0=F(f0+k*sp+sp*0.12),x1=F(f0+(k+1)*sp-sp*0.12),h=round?H*0.045:H*0.085,yy=y-(sy<0.5?-1:1)*H*0.045;
      g.fillStyle='#c9ced4';rrect(g,x0-2,yy-h/2-2,x1-x0+4,h+4,round?h/2+2:6);g.fill();g.fillStyle='#111b27';rrect(g,x0,yy-h/2,x1-x0,h,round?h/2:5);g.fill();g.fillStyle='rgba(170,210,255,.2)';g.fillRect(x0+3,yy-h/2+3,(x1-x0)*0.4,h*0.25)}}
      // door outline
      if(info.door){g.strokeStyle='rgba(50,56,64,.55)';g.lineWidth=2;rrect(g,F(info.door[0]),y-H*0.1,F(info.door[1]-info.door[0]),H*0.2,8);g.stroke()}}
    // registration on both sides near the tail, written so it reads the right way round
    const reg='AL-'+id.slice(0,3).toUpperCase();g.font=`700 ${Math.round(H*0.06)}px Arial,sans-serif`;g.fillStyle='#1d2430';g.textAlign='center';g.textBaseline='middle';
    for(const sy of [0.25,0.75]){g.save();g.translate(F(0.76),H*sy+(sy<0.5?1:-1)*H*0.05);if(sy>0.5)g.scale(-1,1);g.rotate(sy<0.5?Math.PI/2*0:0);g.scale(1,sy<0.5?-1:1);g.fillText(reg,0,0);g.restore()}
    // light grime
    for(let i=0;i<5000;i++){const v=Math.random()<0.5?0:255;g.fillStyle=`rgba(${v},${v},${v},0.03)`;g.fillRect(Math.random()*W,Math.random()*H,2,2)}});
  function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
  const t=ctex(c);t.anisotropy=8;return GA.cache[key]=t}
// a fuselage with a rounded-box section (flatter sides and belly than a tube), texture runs nose to tail
function gaFuseGeo(prof,sx,sy,yoff){const zs=prof.map(p=>p[0]),zt=Math.max(...zs),zn=Math.min(...zs),NS=90,NR=44,n=2.6,pos=[],uv=[],idx=[];
  for(let i=0;i<=NS;i++){const f=i/NS,z=zn+(zt-zn)*f,r=gaR(prof,z),a=r*(sx||1),b=r*(sy||1),tail=clamp((f-0.6)/0.4,0,1),yc=(yoff||0)+tail*tail*r*0.35;
    for(let j=0;j<=NR;j++){const th=Math.PI+j/NR*Math.PI*2,s=Math.sin(th),c=Math.cos(th),x=a*Math.sign(s)*Math.pow(Math.abs(s),2/n),y=yc+b*Math.sign(c)*Math.pow(Math.abs(c),2/n)*(c<0?1-0.12*(1-tail):1);pos.push(x,y,z);uv.push(f,1-j/NR)}}
  for(let i=0;i<NS;i++)for(let j=0;j<NR;j++){const a=i*(NR+1)+j,b=a+NR+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
(()=>{const bAC=buildAC;buildAC=function(id,fp){const A=ACS[id];if(JET[id]||!['wren','robin','mallard','heron','kestrel','swallow','dragonfly','kite'].includes(id))return bAC(id,fp);
  const calls=[],of=fuse;fuse=function(prof,mat,sx,sy,yoff){const m=of.apply(this,arguments);calls.push({m,prof,sx,sy,yoff});return m};let G;try{G=bAC(id,fp)}finally{fuse=of}
  try{if(!calls.length)return G;const vol=c=>{const z=c.prof.map(p=>p[0]);return Math.pow(Math.max(...c.prof.map(p=>p[1])),2)*(c.sx||1)*(c.sy||1)*(Math.max(...z)-Math.min(...z))},main=calls.reduce((a,b)=>vol(b)>vol(a)?b:a);
    const M=mats(),zs=main.prof.map(p=>p[0]),zt=Math.max(...zs),zn=Math.min(...zs),L=zt-zn,rmax=Math.max(...main.prof.map(p=>p[1]));
    // drop the old body, the paint stripe overlays and (for cabin planes) the bubble canopy
    for(const c of calls){if(c===main||(c.m.parent===G&&Math.abs(c.m.position.x)<0.01&&Math.max(...c.prof.map(p=>p[1]))<=rmax*1.08&&Math.min(...c.prof.map(p=>p[0]))>=zn-0.2))G.remove(c.m)}
    if(GA.cabin[id])for(const o of G.children.slice())if(o.isMesh&&o.material===M.glass&&Math.abs(o.position.x)<0.01)G.remove(o);
    // where the cabin is: the stretch where the body is nearly full width
    let fa=1,fb=0;for(let i=0;i<=100;i++){const f=i/100,r=gaR(main.prof,zn+L*f);if(r>rmax*0.9){fa=Math.min(fa,f);fb=Math.max(fb,f)}}
    const jet=id==='kestrel'||id==='swallow'||id==='kite',info={cowl:jet||id==='heron'?0.03:Math.max(0.06,fa*0.55),ws:[Math.max(0.03,fa-0.07),fa+0.02],seams:[fa-0.08,fa+0.02,(fa+fb)/2,fb+0.05,0.8],
      win:GA.cabin[id]?(id==='heron'?[[fa+0.06,fb+0.12,Math.round(L*(fb+0.06-fa)/1.1),1]]:id==='kestrel'?[[fa+0.05,fb+0.05,5,1]]:[[fa+0.04,fb+0.04,Math.max(2,Math.round(L*(fb-fa)/0.95)),0]]):[],door:GA.cabin[id]?[fa+0.04,fa+0.04+1.0/L]:null,noWs:id==='dragonfly'||id==='kite'||id==='robin'||id==='swallow'};
    const skin=new THREE.MeshPhysicalMaterial({map:gaLivery(id,A,info),roughness:0.32,metalness:0.06,clearcoat:0.8,clearcoatRoughness:0.2,side:THREE.DoubleSide});
    const body=new THREE.Mesh(gaFuseGeo(main.prof,main.sx,main.sy,main.yoff),skin);body.castShadow=true;body.receiveShadow=true;G.add(body);
    // exhaust stubs, antennas, beacon and pitot
    const dk=new THREE.MeshStandardMaterial({color:0x2b2d31,roughness:0.5,metalness:0.7}),zN=zn+L*info.cowl*0.8,rN=gaR(main.prof,zN);
    if(!jet&&id!=='heron')for(const s of [1,-1]){const ex=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.05,0.22,10),dk);ex.rotation.x=Math.PI/2+0.4;ex.position.set(s*rN*(main.sx||1)*0.75,(main.yoff||0)-rN*(main.sy||1)*0.75,zN+0.15);G.add(ex)}
    const zA=zn+L*0.45,rA=gaR(main.prof,zA)*(main.sy||1);for(const [y,z,h] of [[rA,zA,0.28],[-rA*0.86,zA+0.6,0.2],[rA*0.98,zA+L*0.22,0.18]]){const an=new THREE.Mesh(new THREE.BoxGeometry(0.02,h,0.12),dk);an.position.set(0,(main.yoff||0)+y+Math.sign(y)*h/2,z);an.rotation.x=Math.sign(y)*0.35;G.add(an)}
    const bc=new THREE.Mesh(new THREE.SphereGeometry(0.05,8,6),new THREE.MeshStandardMaterial({color:0xff2a1a,emissive:0x550000,roughness:0.3}));bc.position.set(0,(main.yoff||0)+rA+0.03,zn+L*0.62);G.add(bc);
    G.traverse(o=>{if(o.isMesh)o.castShadow=!fp})}catch(e){console.warn(e)}return G}})();
for(const id of ['albatross','condor'])if(ACS[id])ACS[id].col2=ACS[id].col;
/* rudders of the light aircraft: refitted into the back of their fins so nothing juts out */
(()=>{const bAC=buildAC;buildAC=function(id,fp){if(JET[id])return bAC(id,fp);const fins=[],of=finGeo;finGeo=function(h,cr,ct,sw,th){const g=of.apply(this,arguments);fins.push({g,h,cr,ct,sw});return g};let G;try{G=bAC(id,fp)}finally{finGeo=of}
  try{const U=G.userData,M=[];G.traverse(o=>{if(o.isMesh){const f=fins.find(f=>f.g===o.geometry);if(f&&!(o.parent&&o.parent.userData&&o.parent.userData.key))M.push({o,f})}});
    for(const rp of U.ctl.filter(c=>c.userData&&c.userData.key==='rud')){if(!M.length)break;const best=M.reduce((a,b)=>a.o.position.distanceTo(rp.position)<b.o.position.distanceTo(rp.position)?a:b),{o,f}=best;
      const old=rp.children.find(c=>c.isMesh);if(!old)continue;const n=rudderFit(f.h,f.cr,f.ct,f.sw,0.08,0.92,0.3,old.material);
      rp.remove(old);for(const c of n.children.slice())rp.add(c);rp.position.set(o.position.x,o.position.y+n.position.y,o.position.z+n.position.z);rp.rotation.set(0,0,0)}}catch(e){console.warn(e)}return G}})();
