/* ================= Apogee in 3D: planets, rockets, flames and a camera you can swing around ================= */
// Physics stays in the orbit plane (x,y). In 3D that plane is the equator: X = x, Z = y, and Y points out of the plane.
// Everything is drawn relative to a "focus" point (usually the rocket), so huge distances never lose precision.
const GL={ok:false,yaw:0.35,pitch:0.22,dist:60,focus:[C0,C0],mode:'chase',meshes:new WeakMap(),smoke:[],ver:-1,drag:null,ptrs:new Map()};
function hash3(x,y,z){let h=(x*374761393+y*668265263+z*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function vnoise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hash3(X,Y,Z),hash3(X+1,Y,Z),u),L(hash3(X,Y+1,Z),hash3(X+1,Y+1,Z),u),v),L(L(hash3(X,Y,Z+1),hash3(X+1,Y,Z+1),u),L(hash3(X,Y+1,Z+1),hash3(X+1,Y+1,Z+1),u),v),w)}
function fbm(x,y,z,o){let s=0,a=0.5,f=1;for(let i=0;i<(o||5);i++){s+=a*vnoise(x*f,y*f,z*f);f*=2.03;a*=0.5}return s}
const PADDIR=[Math.cos(-Math.PI/2),0,Math.sin(-Math.PI/2)];const F2DIR=[Math.cos(-Math.PI/2+150000/640000),0,Math.sin(-Math.PI/2+150000/640000)];// Eastfield airfield
const FIELDS=[{nm:'Eastfield',d:150000,len:3000,bk:400,ba:0.3,f0:0.0065,f1:0.012,gc:0x5d8a4a},{nm:'Westport',d:-225000,len:2700,bk:0,ba:0,f0:0.0065,f1:0.012,gc:0x5d8a4a},{nm:'Coral Isle',d:-120000,len:1800,bk:15000,ba:0.36,f0:0.0042,f1:0.03,gc:0xcdb98a}].map(f=>({...f,dir:[Math.cos(-Math.PI/2+f.d/640000),0,Math.sin(-Math.PI/2+f.d/640000)]}));
function fBump(x,y,z){let s=0;for(const f of FIELDS){if(!f.ba)continue;const q=(x-f.dir[0])**2+y*y+(z-f.dir[2])**2;s+=Math.exp(-q*f.bk)*f.ba}return s}
function fFlat(x,y,z){let m=1;for(const f of FIELDS){const d=Math.sqrt((x-f.dir[0])**2+y*y+(z-f.dir[2])**2);m*=clamp((d-f.f0)/f.f1,0,1)}return m}
/* ===== Real Earth: the home world is the real Earth at one tenth of its size. Heights from a world elevation map,
   colours from NASA's Blue Marble picture, and real satellite photos laid on the ground near you. The launch site sits
   where Europe's spaceport is, at Kourou in French Guiana, five degrees north of the equator. ===== */
var EARTH={ok:false,dem:null,W:2048,H:1024,img:null,iw:0,ih:0,CA:Math.cos(5.236*Math.PI/180),SA:Math.sin(5.236*Math.PI/180),OFF:37.225*Math.PI/180,VS:0.5,KR:6371000/640000,tiles:new Map(),busy:0};
// planet direction (spinning frame) -> latitude, longitude in degrees. North is -y because the world spins toward +angle.
function eLL(x,y,z){const n=-y,ny=n*EARTH.CA-z*EARTH.SA,zz=n*EARTH.SA+z*EARTH.CA;let lon=(Math.atan2(zz,x)+EARTH.OFF)*180/Math.PI;if(lon>180)lon-=360;if(lon<-180)lon+=360;return[Math.asin(Math.max(-1,Math.min(1,ny)))*180/Math.PI,lon]}
function eDir(lat,lon){const la=lat*Math.PI/180,lo=lon*Math.PI/180-EARTH.OFF,ny=Math.sin(la),c=Math.cos(la),x=c*Math.cos(lo),zz=c*Math.sin(lo),n=ny*EARTH.CA+zz*EARTH.SA,z=-ny*EARTH.SA+zz*EARTH.CA;return[x,-n,z]}
function eElev(lat,lon){const D=EARTH.dem,W=EARTH.W,H=EARTH.H;let u=(lon+180)/360*W-0.5,v=(90-lat)/180*H-0.5;v=Math.max(0,Math.min(H-1.001,v));const i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j,i0=(i%W+W)%W,i1=(i0+1)%W;
  return(D[j*W+i0]*(1-fu)+D[j*W+i1]*fu)*(1-fv)+(D[(j+1)*W+i0]*(1-fu)+D[(j+1)*W+i1]*fu)*fv}
function eLandAt(x,y,z){const pd=Math.hypot(x-PADDIR[0],y-PADDIR[1],z-PADDIR[2]);if(pd<0.0042)return true;if(fBump(x,y,z)>0.08)return true;const [la,lo]=eLL(x,y,z);return eElev(la,lo)>0.5}
function eHeight(x,y,z){const pd=Math.hypot(x-PADDIR[0],y-PADDIR[1],z-PADDIR[2]);if(!eLandAt(x,y,z))return 0;const [la,lo]=eLL(x,y,z);let e=Math.max(0,eElev(la,lo));
  const h=Math.max(6,e*EARTH.VS),m=Math.min(1,h/60),d=(fbm(x*380,y*380,z*380,4)-0.5)*2*(40+h*0.22)*m+(vnoise(x*1600,y*1600,z*1600)-0.5)*40*m+(vnoise(x*6400,y*6400,z*6400)-0.5)*10*m;
  return Math.max(2,h+d)*clamp((pd-0.012)/0.02,0,1)*fFlat(x,y,z)}
function eColor(x,y,z){const [la,lo]=eLL(x,y,z);if(EARTH.img){const W=EARTH.iw,H=EARTH.ih,u=(lo+180)/360*W-0.5,v=(90-la)/180*H-0.5,i=Math.floor(u),j=Math.max(0,Math.min(H-2,Math.floor(v))),fu=u-i,fv=Math.max(0,Math.min(1,v-j)),i0=(i%W+W)%W,i1=(i0+1)%W,D=EARTH.img;
    const s=k=>(D[(j*W+i0)*4+k]*(1-fu)+D[(j*W+i1)*4+k]*fu)*(1-fv)+(D[((j+1)*W+i0)*4+k]*(1-fu)+D[((j+1)*W+i1)*4+k]*fu)*fv;return[s(0),s(1),s(2),eLandAt(x,y,z)?1:0]}
  const e=eElev(la,lo);if(e<=0.5)return[20,52,96,0];const s=Math.min(1,e/3000);return[70+s*110,100+s*60,50+s*90,1]}
function eLoad(){const base=(document.currentScript&&document.currentScript.src)||location.href;
  const dem=new Image(),bm=new Image();let n=0;const done=()=>{if(++n<2)return;EARTH.ok=true;try{eReady()}catch(e){console.warn(e)}};
  dem.onload=()=>{const c=document.createElement('canvas');c.width=dem.width;c.height=dem.height;const g=c.getContext('2d');g.drawImage(dem,0,0);const d=g.getImageData(0,0,c.width,c.height).data,A=new Float32Array(c.width*c.height);for(let i=0;i<A.length;i++)A[i]=d[i*4]*256+d[i*4+1]-1;EARTH.dem=A;EARTH.W=c.width;EARTH.H=c.height;done()};
  bm.onload=()=>{const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const g=c.getContext('2d');g.drawImage(bm,0,0);EARTH.img=g.getImageData(0,0,c.width,c.height).data;EARTH.iw=c.width;EARTH.ih=c.height;done()};
  dem.onerror=()=>console.warn('earth elevation failed');bm.onerror=()=>{EARTH.img=null;done()};
  const root=(location.pathname.match(/^(.*\/s-[a-z0-9]+\/)/)||[])[1]||'../';dem.src=root+'apogee/earth_dem.png';bm.src=root+'apogee/earth_bm.jpg'}
eLoad();
/* satellite photos on the ground around you: the patch's own grid is dense in the middle, so the picture is too;
   each pixel takes the sharpest photo tile that has arrived, falling back to coarser ones and then to Blue Marble */
const ESAT=[(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`];let ESRC=0;
function eImg(url){return new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=url})}
function eTile(z,x,y){const k=z+'/'+x+'/'+y,T=EARTH.tiles;if(T.has(k))return T.get(k);const p=(async()=>{for(let a=0;a<ESAT.length;a++){const s=(ESRC+a)%ESAT.length,im=await eImg(ESAT[s](z,x,y));if(im){ESRC=s;try{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(im,0,0,256,256);const d=g.getImageData(0,0,256,256).data;T.set(k,d);return d}catch(e){break}}}T.set(k,null);return null})();T.set(k,p);
  if(T.size>260){for(const kk of T.keys()){T.delete(kk);if(T.size<200)break}}return p}
const eTX=(lon,z)=>(lon+180)/360*(1<<z),eTY=(lat,z)=>{const l=Math.max(-85.05,Math.min(85.05,lat))*Math.PI/180;return(1-Math.log(Math.tan(l)+1/Math.cos(l))/Math.PI)/2*(1<<z)};
async function ePatchSat(b,c,s,mesh){if(b!==0||!EARTH.ok||SATOFF())return;const B=BODIES[0],S=1024,N=48,ts=Math.tan(s),up=Math.abs(c[1])<0.9?[0,1,0]:[1,0,0];
  let e1=[c[1]*up[2]-c[2]*up[1],c[2]*up[0]-c[0]*up[2],c[0]*up[1]-c[1]*up[0]];let l=Math.hypot(...e1);e1=e1.map(v=>v/l);const e2=[c[1]*e1[2]-c[2]*e1[1],c[2]*e1[0]-c[0]*e1[2],c[0]*e1[1]-c[1]*e1[0]];
  const at=(u0,v0)=>{const u=Math.sign(u0)*Math.abs(u0)**1.9,v=Math.sign(v0)*Math.abs(v0)**1.9;let x=c[0]+(e1[0]*u+e2[0]*v)*ts,y=c[1]+(e1[1]*u+e2[1]*v)*ts,z=c[2]+(e1[2]*u+e2[2]*v)*ts;const L=Math.hypot(x,y,z);return eLL(x/L,y/L,z/L)};
  const zAt=(u0,v0,lat,zmax)=>{const g=Math.max(0.6,ts*B.R*1.9*Math.pow(Math.max(Math.abs(u0),Math.abs(v0)),0.9)*(2/S)*EARTH.KR);return Math.max(3,Math.min(zmax,Math.ceil(Math.log2(156543*Math.cos(lat*Math.PI/180)/g))))};
  let zmax=15,need;for(;;){need=new Map();for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const u0=i/N*2-1,v0=j/N*2-1,[la,lo]=at(u0,v0),z=zAt(u0,v0,la,zmax);for(const zz of [z,Math.max(3,z-3)]){const k=zz+'/'+Math.floor(eTX(lo,zz))+'/'+Math.floor(eTY(la,zz));need.set(k,[zz,Math.floor(eTX(lo,zz)),Math.floor(eTY(la,zz))])}}if(need.size<=90||zmax<=6)break;zmax--}
  await Promise.all([...need.values()].map(([z,x,y])=>eTile(z,x,y)));if(GL.patch&&GL.patch.mesh!==mesh)return;
  const cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S),D=im.data,T=EARTH.tiles;let got=0;
  // corners of 8-pixel cells: work the position out there, then slide smoothly across each cell
  const C=8,NC=S/C,LL=new Float64Array((NC+1)*(NC+1)*2);for(let j=0;j<=NC;j++)for(let i=0;i<=NC;i++){const [la,lo]=at(i/NC*2-1,j/NC*2-1),q=(j*(NC+1)+i)*2;LL[q]=la;LL[q+1]=lo}
  let cj=0;await new Promise(done=>{const step=()=>{if(GL.patch&&GL.patch.mesh!==mesh)return done();const t0=performance.now();while(cj<NC&&performance.now()-t0<14){for(let ci=0;ci<NC;ci++){
      const q00=(cj*(NC+1)+ci)*2,q10=q00+2,q01=q00+(NC+1)*2,q11=q01+2,lam=(LL[q00]+LL[q11])/2;let lo00=LL[q00+1],lo10=LL[q10+1],lo01=LL[q01+1],lo11=LL[q11+1];
      if(Math.abs(lo10-lo00)>180||Math.abs(lo01-lo00)>180||Math.abs(lo11-lo00)>180){const f=v=>v-lo00>180?v-360:v-lo00<-180?v+360:v;lo10=f(lo10);lo01=f(lo01);lo11=f(lo11)}
      const zc=zAt((ci+0.5)/NC*2-1,(cj+0.5)/NC*2-1,lam,zmax);let z=zc,ok=null;
      for(;z>=3;z--){const fx=eTX(LL[q00+1],z),fy=eTY(LL[q00],z),d=T.get(z+'/'+Math.floor(fx)+'/'+Math.floor(fy));if(d&&!(d instanceof Promise)){ok=z;break}}
      if(ok==null){for(let y=0;y<C;y++)for(let x=0;x<C;x++){const o=((cj*C+y)*S+ci*C+x)*4,la=LL[q00]+(LL[q01]-LL[q00])*(y/C),lo=LL[q00+1]+(lo10-lo00)*(x/C),L=eDir(la,lo),col=eColor(L[0],L[1],L[2]);D[o]=col[0];D[o+1]=col[1];D[o+2]=col[2];D[o+3]=255}continue}
      const n=1<<ok,X=v=>(v+180)/360*n,Y=la=>eTY(la,ok),x00=X(lo00),x10=X(lo10),x01=X(lo01),x11=X(lo11),y00=Y(LL[q00]),y10=Y(LL[q10]),y01=Y(LL[q01]),y11=Y(LL[q11]);
      for(let y=0;y<C;y++){const fy=(y+0.5)/C;for(let x=0;x<C;x++){const fx=(x+0.5)/C,tx=(x00*(1-fx)+x10*fx)*(1-fy)+(x01*(1-fx)+x11*fx)*fy,ty=(y00*(1-fx)+y10*fx)*(1-fy)+(y01*(1-fx)+y11*fx)*fy,o=((cj*C+y)*S+ci*C+x)*4;
        const kx=((Math.floor(tx)%n)+n)%n,d=T.get(ok+'/'+kx+'/'+Math.floor(ty));if(d&&!(d instanceof Promise)){const q=((Math.min(255,(ty%1)*256|0))*256+Math.min(255,(tx%1)*256|0))*4;D[o]=d[q];D[o+1]=d[q+1];D[o+2]=d[q+2];got++}else{D[o]=D[o-4]||60;D[o+1]=D[o-3]||80;D[o+2]=D[o-2]||50}D[o+3]=255}}}cj++}
    if(cj<NC)setTimeout(step,0);else done()};step()});
  if(!got||(GL.patch&&GL.patch.mesh!==mesh))return;g.putImageData(im,0,0);const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.flipY=false;tex.anisotropy=8;
  const ao=mesh.geometry.userData.ao,col=mesh.geometry.attributes.color;if(ao){for(let q=0;q<ao.length;q++){const a=Math.pow(ao[q],1.6);col.setXYZ(q,a,a,a)}col.needsUpdate=true}
  if(mesh.material.map&&mesh.material.map!==GL.grainT)mesh.material.map.dispose();mesh.material.map=tex;mesh.material.needsUpdate=true;EARTH.satOK=(EARTH.satOK||0)+1}
function SATOFF(){try{return localStorage.getItem('apogee_sat')==='off'}catch(e){return false}}
function eReady(){try{HARB=null;DOCKS=null}catch(e){}if(GL&&GL.terraMesh){const old=GL.terraMesh.material.map;GL.terraMesh.material.map=sphereTexP(terraAt,2048,1024);GL.terraMesh.material.needsUpdate=true;old&&old.dispose()}if(GL&&GL.patch)GL.patch.c=[9,9,9];if(GL&&GL.farmGround)GL.farmGround.visible=false}

function terraAt(x,y,z){// x,y,z: unit vector in the planet's own (spinning) frame
  if(EARTH.ok)return eColor(x,y,z);
  const pad=Math.exp(-((x-PADDIR[0])**2+(y-PADDIR[1])**2+(z-PADDIR[2])**2)*40)*0.35+fBump(x,y,z),e=fbm(x*1.9+7,y*1.9,z*1.9-3)+pad,lat=Math.abs(y),dry=fbm(x*3+11,y*3,z*3);
  if(e<0.5){const d=clamp((0.5-e)/0.18,0,1);return[lerp(42,12,d),lerp(110,52,d),lerp(176,112,d),0]}
  const h=(e-0.5)/0.25;if(lat>0.86||h>0.9)return[236,240,245,1];if(e<0.515)return[205,190,140,1];
  if(h>0.6)return[lerp(120,150,h-0.6),lerp(108,135,h-0.6),lerp(92,120,h-0.6),1];if(lat<0.42&&dry>0.56)return[201,178,122,1];const g=fbm(x*9,y*9,z*9,3);return[lerp(48,82,g),lerp(100,140,g),lerp(46,64,g),1]}
function lunaAt(x,y,z){let v=0.55+0.25*(fbm(x*3,y*3,z*3)-0.5);const m=fbm(x*1.3+5,y*1.3,z*1.3);if(m>0.56)v-=0.16;for(let i=0;i<3;i++){const c=vnoise(x*(8<<i),y*(8<<i),z*(8<<i));if(c>0.82)v-=(c-0.82)*1.2;else if(c>0.76)v+=(c-0.76)*1.4}v=clamp(v,0.18,0.85)*255;return[v,v*0.98,v*0.95,1]}
const WORLDTEX={
 cinder:(x,y,z)=>{let v=0.35+0.3*(fbm(x*3,y*3,z*3)-0.5);const c=vnoise(x*14,y*14,z*14);if(c>0.8)v-=(c-0.8)*1.4;v=clamp(v,0.12,0.6)*255;return[v*1.05,v*0.85,v*0.7,1]},
 veil:(x,y,z)=>{const b=fbm(x*1.2+y*4,y*6,z*1.2,5),w=fbm(x*3,y*3,z*3);return[lerp(110,190,b),lerp(70,120,w),lerp(150,215,b),1]},
 rust:(x,y,z)=>{if(Math.abs(y)>0.88)return[235,228,220,1];const e=fbm(x*2.2+3,y*2.2,z*2.2),c=vnoise(x*12,y*12,z*12);let r=lerp(150,205,e),g=lerp(62,98,e),b=lerp(40,60,e);if(e<0.45){r*=0.7;g*=0.7;b*=0.75}if(c>0.82){r*=0.8;g*=0.8}return[r,g,b,1]},
 rock:(x,y,z)=>{const v=clamp(0.45+0.35*(fbm(x*4,y*4,z*4)-0.5),0.2,0.7)*255;return[v,v*0.96,v*0.9,1]},
 gas:(x,y,z)=>{const t=fbm(x*2,y*2,z*2,4)*0.35,band=Math.sin((y+t)*22)*0.5+0.5,band2=Math.sin((y+t)*7+1)*0.5+0.5;let r=lerp(170,232,band),g=lerp(130,198,band),b=lerp(95,150,band);r=lerp(r,200,band2*0.3);if(Math.hypot(x-0.6,y+0.25,z-0.75)<0.12){r=200;g=110;b=80}return[r,g,b,1]},
 frost:(x,y,z)=>{const v=fbm(x*3,y*3,z*3),c=Math.abs(vnoise(x*9,y*9,z*9)-0.5);let r=lerp(200,240,v),g=lerp(215,245,v),b=lerp(232,255,v);if(c<0.03){r*=0.7;g*=0.78;b*=0.9}return[r,g,b,1]},
 ember:(x,y,z)=>{const v=fbm(x*3,y*3,z*3),s=vnoise(x*10,y*10,z*10);let r=lerp(200,245,v),g=lerp(160,215,v),b=lerp(40,90,v);if(s>0.83){r=60;g=40;b=30}else if(s>0.78){r=240;g=110;b=40}return[r,g,b,1]},
 rime:(x,y,z)=>{const v=fbm(x*2.5,y*2.5,z*2.5),c=vnoise(x*16,y*16,z*16);let r=lerp(170,225,v),g=lerp(190,232,v),b=lerp(210,248,v);if(c>0.84){r*=0.75;g*=0.8}return[r,g,b,1]},
};
const ATMCOL={terra:[0.35,0.6,1],veil:[0.75,0.45,1],rust:[1,0.55,0.35],gas:[1,0.85,0.6]};
const SKYCOL={terra:[0.32,0.55,0.92],veil:[0.5,0.32,0.62],rust:[0.78,0.55,0.42],gas:[0.7,0.6,0.45]};
function sphereTex(fn,w,h,alpha){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),img=x.createImageData(w,h),d=img.data;
  for(let j=0;j<h;j++){const th=(j+0.5)/h*Math.PI,sy=Math.cos(th),r=Math.sin(th);for(let i=0;i<w;i++){const ph=(i+0.5)/w*Math.PI*2,sx0=-Math.cos(ph)*r,sz=Math.sin(ph)*r;const col=fn(sx0,sy,sz),o=(j*w+i)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=alpha?col[3]:255}}
  x.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
/* the same texture, but drawn without freezing the page: a quick blurry version straight away, then the full detail filled in a few rows at a time */
const TEXQ=[];let TEXBUSY=false;
function sphereTexP(fn,w,h,alpha){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  const lw=Math.max(32,w>>3),lh=Math.max(16,h>>3),lc=document.createElement('canvas');lc.width=lw;lc.height=lh;const lx=lc.getContext('2d'),li=lx.createImageData(lw,lh),ld=li.data;
  for(let j=0;j<lh;j++){const th=(j+0.5)/lh*Math.PI,sy=Math.cos(th),r=Math.sin(th);for(let i=0;i<lw;i++){const ph=(i+0.5)/lw*Math.PI*2,col=fn(-Math.cos(ph)*r,sy,Math.sin(ph)*r),o=(j*lw+i)*4;ld[o]=col[0];ld[o+1]=col[1];ld[o+2]=col[2];ld[o+3]=alpha?col[3]:255}}
  lx.putImageData(li,0,0);x.imageSmoothingEnabled=true;x.drawImage(lc,0,0,w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  const img=x.createImageData(w,h),d=img.data;let j=0;TEXQ.push(()=>{const t0=performance.now();const j0=j;while(j<h&&performance.now()-t0<12){const th=(j+0.5)/h*Math.PI,sy=Math.cos(th),r=Math.sin(th);for(let i=0;i<w;i++){const ph=(i+0.5)/w*Math.PI*2,col=fn(-Math.cos(ph)*r,sy,Math.sin(ph)*r),o=(j*w+i)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=alpha?col[3]:255}j++}
    if(j>=h||j-j0>0&&(j%64<j-j0||j>=h)){x.putImageData(img,0,0,0,0,w,j);t.needsUpdate=true}return j>=h});
  if(!TEXBUSY){TEXBUSY=true;const step=()=>{if(!TEXQ.length){TEXBUSY=false;return}if(TEXQ[0]())TEXQ.shift();setTimeout(step,4)};setTimeout(step,60)}return t}
function puffTex(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<22;i++){const a=R()*6.283,d=R()*30,cx=64+Math.cos(a)*d,cy=64+Math.sin(a)*d,r=18+R()*22,g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.62)');g.addColorStop(0.6,'rgba(245,245,248,.3)');g.addColorStop(1,'rgba(240,240,245,0)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,r,0,6.283);x.fill()}
  return new THREE.CanvasTexture(c)}
function gradTex(stops,size,radial){const c=document.createElement('canvas');c.width=c.height=size||128;const x=c.getContext('2d');const g=radial?x.createRadialGradient(c.width/2,c.height/2,0,c.width/2,c.height/2,c.width/2):x.createLinearGradient(0,0,0,c.height);for(const [o,col] of stops)g.addColorStop(o,col);x.fillStyle=g;x.fillRect(0,0,c.width,c.height);return new THREE.CanvasTexture(c)}
// real rockets are not plain white: welded panel seams, rows of rivets, a little dirt, and soot near the bottom
function grime(x,s){for(let i=0;i<900;i++){const v=Math.random()<0.5?0:255;x.fillStyle=`rgba(${v},${v},${v},${0.025+Math.random()*0.03})`;x.fillRect(Math.random()*s,Math.random()*s,1+Math.random()*2,1+Math.random()*2)}
  x.fillStyle='rgba(40,42,48,.16)';for(let y=s/4;y<s;y+=s/4)x.fillRect(0,y-1,s,2);for(let i=0;i<s;i+=s/8)x.fillRect(i,0,1,s);x.fillStyle='rgba(60,62,70,.28)';for(let y=s/4;y<s;y+=s/4)for(let i=2;i<s;i+=6)x.fillRect(i,y+3,1.4,1.4);
  const g=x.createLinearGradient(0,s*0.72,0,s);g.addColorStop(0,'rgba(60,52,44,0)');g.addColorStop(1,'rgba(60,52,44,.22)');x.fillStyle=g;x.fillRect(0,0,s,s);
  for(let i=0;i<14;i++){const xx=Math.random()*s,w=2+Math.random()*5,g2=x.createLinearGradient(0,s*0.5,0,s);g2.addColorStop(0,'rgba(90,80,70,0)');g2.addColorStop(1,'rgba(90,80,70,.12)');x.fillStyle=g2;x.fillRect(xx,s*0.5,w,s*0.5)}}
function stripeTex(fn){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.scale(2,2);fn(x,256);if(!fn.clean)grime(x,256);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t}
/* ---------- setting up the scene ---------- */
function gl3Init(){if(GL.ok||typeof THREE==='undefined')return;try{
  const cv=document.createElement('canvas');cv.id='gl';cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0';const w2=$('world');w2.parentNode.insertBefore(cv,w2);w2.style.zIndex='1';w2.style.background='transparent';
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(DPR);try{const pm=new THREE.PMREMGenerator(r),es=new THREE.Scene(),sm=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 vP;void main(){float h=normalize(vP).y;vec3 sky=mix(vec3(0.85,0.9,1.0),vec3(0.3,0.5,0.9),clamp(h,0.0,1.0));vec3 gr=mix(vec3(0.42,0.45,0.36),vec3(0.2,0.22,0.18),clamp(-h,0.0,1.0));vec3 c=h>0.0?sky:gr;float sd=max(dot(normalize(vP),normalize(vec3(0.35,0.42,-1.0))),0.0);c+=vec3(1.0,0.93,0.8)*(pow(sd,400.0)*30.0+pow(sd,12.0)*0.35);c+=vec3(0.9,0.95,1.0)*smoothstep(0.08,0.0,abs(h))*0.25;gl_FragColor=vec4(c,1.0);}'});es.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),sm));GL.env=pm.fromScene(es,0.03).texture}catch(e){}r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setSize(W,H,false);r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=0.82;GL.r=r;
  const sc0=new THREE.Scene();GL.scene=sc0;GL.cam=new THREE.PerspectiveCamera(55,W/H,0.2,4e13);
  GL.sunDir=new THREE.Vector3(0.35,0.42,-1).normalize();const sun=new THREE.DirectionalLight(0xfff3e0,2.6);sun.castShadow=true;{const big=!matchMedia('(pointer:coarse)').matches&&(GL.r.capabilities.maxTextureSize||0)>=8192;sun.shadow.mapSize.set(big?4096:2048,big?4096:2048)}{const sc=sun.shadow.camera;sc.left=-90;sc.right=90;sc.top=90;sc.bottom=-90;sc.near=1;sc.far=900}sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;void 0;sun.position.copy(GL.sunDir);sc0.add(sun);GL.sun=sun;GL.hemi=new THREE.HemisphereLight(0x8aa4d8,0x101018,0.32);sc0.add(GL.hemi);
  // stars and the Sun
  const sp=[];for(let i=0;i<4000;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u);sp.push(Math.cos(a)*s*5e12,u*5e12,Math.sin(a)*s*5e12)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  GL.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.3,sizeAttenuation:false,transparent:true,opacity:0.85,depthWrite:false,fog:false}));sc0.add(GL.stars);
  GL.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:gradTex([[0,'rgba(255,255,240,1)'],[0.12,'rgba(255,240,200,.95)'],[0.35,'rgba(255,200,120,.25)'],[1,'rgba(255,180,90,0)']],256,1),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sc0.add(GL.sunSpr);
  // Terra: land, sea, clouds and a glowing rim of air
  const T=BODIES[0];GL.terra=new THREE.Group();sc0.add(GL.terra);
  const tm=new THREE.Mesh(new THREE.SphereGeometry(T.R,160,120),new THREE.MeshStandardMaterial({map:sphereTexP(terraAt,1024,512),roughness:0.85,metalness:0}));GL.terraMesh=tm;GL.terra.add(tm);
  const ct=sphereTexP((x,y,z)=>{const v=fbm(x*3.2+20,y*3.2*1.6,z*3.2,5);const a=clamp((v-0.5)*4,0,1)*255;return[255,255,255,a]},1024,512,true);GL.clouds=new THREE.Mesh(new THREE.SphereGeometry(T.R*1.006,128,96),new THREE.MeshStandardMaterial({map:ct,transparent:true,depthWrite:false,roughness:1}));GL.terra.add(GL.clouds);
  const atm=new THREE.ShaderMaterial({uniforms:{sun:{value:GL.sunDir},col:{value:new THREE.Vector3(0.35,0.6,1)}},vertexShader:'varying vec3 vN;varying vec3 vV;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'uniform vec3 sun;uniform vec3 col;varying vec3 vN;varying vec3 vV;void main(){float r=1.0-max(dot(vN,vV),0.0);float i=pow(r,3.0)*1.3;float d=clamp(dot(vN,sun)*0.8+0.35,0.0,1.0);gl_FragColor=vec4(col*i*d,i*d);}',side:THREE.FrontSide,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
  GL.atm=new THREE.Mesh(new THREE.SphereGeometry(T.R+T.atm*1.1,96,64),atm);sc0.add(GL.atm);
  // every other world: plain colour first, its detailed surface is painted the first time you come close
  GL.B=[];BODIES.forEach((B0,i)=>{if(i<=1)return;let m;
    if(B0.kind==='star')m=new THREE.Mesh(new THREE.SphereGeometry(B0.R,64,48),new THREE.MeshBasicMaterial({color:0xffe2a0,fog:false}));
    else m=new THREE.Mesh(new THREE.SphereGeometry(B0.R,B0.R>1e6?128:96,B0.R>1e6?96:64),new THREE.MeshStandardMaterial({color:0x8a8a8a,roughness:0.95,metalness:0}));
    sc0.add(m);const o={grp:m,mesh:m,tex:B0.kind==='star'};
    if(ATMCOL[B0.kind]&&B0.atm){const a=new THREE.Mesh(new THREE.SphereGeometry(B0.R+B0.atm*1.1,96,64),atm.clone());a.material.uniforms={sun:{value:GL.sunDir},col:{value:new THREE.Vector3(...ATMCOL[B0.kind])}};sc0.add(a);o.atm=a}
    GL.B[i]=o});
  GL.B[0]={grp:GL.terra,tex:true,atm:null};
  // Luna
  GL.luna=new THREE.Mesh(new THREE.SphereGeometry(BODIES[1].R,128,96),new THREE.MeshStandardMaterial({map:sphereTexP(lunaAt,1024,512),roughness:0.95,metalness:0}));sc0.add(GL.luna);GL.B[1]={grp:GL.luna,mesh:GL.luna,tex:true};
  // the launch site, fixed to the spinning ground
  const site=new THREE.Group();const pd=PADDIR;site.position.set(pd[0]*T.R,0,pd[2]*T.R);site.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(pd[0],0,pd[2]));GL.terra.add(site);GL.site=site;
  const grassC=document.createElement('canvas');grassC.width=grassC.height=512;{const g=grassC.getContext('2d');g.fillStyle='#4a7d3c';g.fillRect(0,0,512,512);for(let i=0;i<9000;i++){g.fillStyle=`hsl(${95+Math.random()*30},${35+Math.random()*20}%,${22+Math.random()*16}%)`;g.fillRect(Math.random()*512,Math.random()*512,2+Math.random()*3,2+Math.random()*3)}}
  const gt=new THREE.CanvasTexture(grassC);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(120,120);gt.encoding=THREE.sRGBEncoding;gt.anisotropy=8;
  const gGeo=new THREE.CircleGeometry(4000,160,0,Math.PI*2);{const pa=gGeo.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);pa.setZ(i,-(x*x+y*y)/(2*T.R)-0.3)}gGeo.computeVertexNormals()}// farmland painted around the site: fields of crops, meadows and ploughed earth, hedgerows with trees, farm lanes; the edge fades into the land beyond
  const farmC=document.createElement('canvas');farmC.width=farmC.height=2048;{const g=farmC.getContext('2d'),W=2048,mpp=8000/W,rnd=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
    g.fillStyle='#4a7a33';g.fillRect(0,0,W,W);g.save();g.translate(W/2,W/2);g.rotate(0.32);const cw=520/mpp,ch=380/mpp,FC=['#4f8a34','#77a83f','#d1b95c','#a8874e','#6c5638','#3f7330','#95b648','#dcc66e','#87a93c','#b49c46','#5a9a3c','#c7a34a'];
    for(let i=-9;i<=9;i++)for(let j=-12;j<=12;j++){const x=i*cw-cw/2,y=j*ch-ch/2;if(Math.hypot(x+cw/2,y+ch/2)<420/mpp)continue;const r=rnd(i,j),split=r>0.6,parts=split?[[0,0,cw/2,ch],[cw/2,0,cw/2,ch]]:[[0,0,cw,ch]];
      parts.forEach(([px,py,pw,ph],k)=>{const c=FC[Math.floor(rnd(i+k*7,j-k*3)*FC.length)];g.fillStyle=c;g.fillRect(x+px,y+py,pw,ph);g.globalAlpha=0.16;g.strokeStyle='#ffffff';g.lineWidth=0.6;const vert=rnd(j,i+k)>0.5;
        for(let s=2;s<(vert?pw:ph);s+=2.4){g.beginPath();if(vert){g.moveTo(x+px+s,y+py);g.lineTo(x+px+s,y+py+ph)}else{g.moveTo(x+px,y+py+s);g.lineTo(x+px+pw,y+py+s)}g.stroke()}g.globalAlpha=1});
      g.strokeStyle='#2c4a22';g.lineWidth=2.2;g.strokeRect(x,y,cw,ch);g.fillStyle='#24401c';for(let s=0;s<cw;s+=5+rnd(s,j)*9){g.beginPath();g.arc(x+s,y,1.6+rnd(i,s)*1.6,0,7);g.fill()}for(let s=0;s<ch;s+=5+rnd(i,s)*9){g.beginPath();g.arc(x,y+s,1.6+rnd(s,j)*1.6,0,7);g.fill()}}
    g.strokeStyle='#a39a86';g.lineWidth=3;for(const i of [-6,-2,3,7]){g.beginPath();g.moveTo(i*cw-cw/2,-W);g.lineTo(i*cw-cw/2,W);g.stroke()}for(const j of [-8,4,9]){g.beginPath();g.moveTo(-W,j*ch-ch/2);g.lineTo(W,j*ch-ch/2);g.stroke()}
    for(let k=0;k<26;k++){const x=(rnd(k,1)-0.5)*W*0.9,y=(rnd(k,2)-0.5)*W*0.9;if(Math.hypot(x,y)<500/mpp)continue;g.fillStyle=k%3?'#e2dcd0':'#b4472f';g.fillRect(x,y,4,3);g.fillStyle='#8c8f94';g.fillRect(x+6,y-1,3,5)}g.restore();
    const n=g.getImageData(0,0,W,W),d=n.data;for(let i=0;i<d.length;i+=4){const v=(Math.random()-0.5)*14;d[i]+=v;d[i+1]+=v;d[i+2]+=v;const px=(i/4)%W-W/2,py=Math.floor(i/4/W)-W/2,r=Math.hypot(px,py)/(W/2);d[i+3]=r<0.82?255:Math.max(0,255*(1-(r-0.82)/0.18))}g.putImageData(n,0,0)}
  const ft=new THREE.CanvasTexture(farmC);ft.encoding=THREE.sRGBEncoding;ft.anisotropy=8;
  const ground=new THREE.Mesh(gGeo,new THREE.MeshStandardMaterial({map:ft,roughness:1,transparent:true}));ground.rotation.x=-Math.PI/2;ground.position.y=0;ground.receiveShadow=true;ground.renderOrder=-1;site.add(ground);GL.farmGround=ground;if(EARTH.ok)ground.visible=false;
  {const iG=new THREE.CircleGeometry(430,96);const pa=iG.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);pa.setZ(i,-(x*x+y*y)/(2*T.R)-0.2)}iG.computeVertexNormals();gt.repeat.set(16,16);const ac=document.createElement('canvas');ac.width=ac.height=256;const a2=ac.getContext('2d'),gr=a2.createRadialGradient(128,128,90,128,128,128);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#000');a2.fillStyle=gr;a2.fillRect(0,0,256,256);
    const inner=new THREE.Mesh(iG,new THREE.MeshStandardMaterial({map:gt,color:0xa8c890,roughness:1,transparent:true,alphaMap:new THREE.CanvasTexture(ac),depthWrite:false}));inner.rotation.x=-Math.PI/2;inner.receiveShadow=true;site.add(inner)}
  const rwC=document.createElement('canvas');rwC.width=256;rwC.height=64;{const g2=rwC.getContext('2d');g2.fillStyle='#3a3c42';g2.fillRect(0,0,256,64);g2.fillStyle='#f2f2f2';for(let i=0;i<256;i+=64)g2.fillRect(i,30,34,4);g2.fillRect(0,2,256,2);g2.fillRect(0,60,256,2)}const rwT=new THREE.CanvasTexture(rwC);rwT.encoding=THREE.sRGBEncoding;
  // a real runway: asphalt, edge lines, centreline dashes, threshold stripes, runway numbers, touchdown and aiming-point marks, lights, taxiway, hangar and tower
  const onCurve=(o,x,z,y)=>{o.position.set(x,-x*x/(2*T.R)+(y||0),z);o.rotation.z=-x/T.R;o.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=true}});site.add(o);return o};
  const asph=(g2,W2,H2)=>{g2.fillStyle='#34363b';g2.fillRect(0,0,W2,H2);for(let i=0;i<1400;i++){const v=40+Math.random()*30|0;g2.fillStyle=`rgba(${v},${v},${v+4},.5)`;g2.fillRect(Math.random()*W2,Math.random()*H2,2,2)}g2.fillStyle='#f2f2f2';g2.fillRect(0,4,W2,4);g2.fillRect(0,H2-8,W2,4)};
  const rwTex=kind=>{const c=document.createElement('canvas');c.width=512;c.height=160;const g2=c.getContext('2d');asph(g2,512,160);g2.fillStyle='#f2f2f2';
    if(kind==='mid'){for(let i=0;i<512;i+=128)g2.fillRect(i+20,77,70,6)}
    else if(kind==='td'){for(let i=0;i<512;i+=128)g2.fillRect(i+20,77,70,6);for(const y of [28,44,104,120])g2.fillRect(60,y,120,8);g2.fillRect(300,22,200,22);g2.fillRect(300,116,200,22)}
    else{for(let k=0;k<8;k++){const y=18+k*16.5+(k>=4?10:0);g2.fillRect(20,y,150,9)}g2.save();g2.translate(300,80);g2.rotate(kind==='end'?-Math.PI/2:Math.PI/2);g2.font='bold 64px "IBM Plex Mono",monospace';g2.textAlign='center';g2.textBaseline='middle';g2.fillText(kind==='end'?'27':'09',0,0);g2.restore();for(let i=380;i<512;i+=128)g2.fillRect(i+10,77,70,6)}
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(kind==='end'){t.center.set(0.5,0.5);t.rotation=Math.PI}return new THREE.MeshStandardMaterial({map:t,roughness:0.92})};
  const rM={start:rwTex('start'),td:rwTex('td'),mid:rwTex('mid'),end:rwTex('end')};
  for(let c0=600;c0<3600;c0+=150){const cmid=c0+75,k=c0===600?'start':c0===3450?'end':(c0===750||c0===3300)?'td':'mid';onCurve(new THREE.Mesh(new THREE.BoxGeometry(152,0.4,46),rM[k]),cmid,0,-0.15)}
  // lights: white along both edges, green at the near end, red at the far end, approach lights before the runway
  {const M4=new THREE.Matrix4(),lg=new THREE.SphereGeometry(0.45,8,6),mk=(col,n)=>new THREE.InstancedMesh(lg,new THREE.MeshBasicMaterial({color:col}),n);const W0=mk(0xfff6d8,140),Gn=mk(0x40ff70,12),Rd=mk(0xff3b30,12),Ap=mk(0xffffff,40);let n=0;const put=(im,i,x,z,y)=>{M4.makeTranslation(x,-x*x/(2*T.R)+(y||0.5),z);im.setMatrixAt(i,M4)};
    for(let x=600;x<=3600;x+=45){for(const z of [-24.5,24.5])if(n<140)put(W0,n++,x,z)}W0.count=n;for(let i=0;i<12;i++){put(Gn,i,598,-22+i*4);put(Rd,i,3602,-22+i*4)}let a2=0;for(let x=300;x<600&&a2<40;x+=30){for(const z of [-3,0,3])if(a2<40)put(Ap,a2++,x,z,1.2)}Ap.count=a2;for(const im of [W0,Gn,Rd,Ap])site.add(im);if(typeof fs3Site==='function')fs3Site(site,onCurve,rM,T,[W0,Gn,Rd,Ap])}
  // taxiway parallel to the runway, joined to it in three places
  {const tw=document.createElement('canvas');tw.width=256;tw.height=64;const g2=tw.getContext('2d');asph(g2,256,64);g2.fillStyle='#ffd23a';g2.fillRect(0,30,256,3);const tT=new THREE.CanvasTexture(tw);tT.encoding=THREE.sRGBEncoding;const tM=new THREE.MeshStandardMaterial({map:tT,roughness:0.95});
    for(let c0=600;c0<3600;c0+=150)onCurve(new THREE.Mesh(new THREE.BoxGeometry(152,0.3,18),tM),c0+75,95,-0.2);for(const x of [700,2100,3500])onCurve(new THREE.Mesh(new THREE.BoxGeometry(18,0.3,72),tM),x,59,-0.2)}
  // hangar with a curved roof, and a control tower with a glass cab
  {const wall=new THREE.MeshStandardMaterial({color:0xc9ccd2,roughness:0.7,metalness:0.3}),roof=new THREE.MeshStandardMaterial({color:0x8b919c,roughness:0.5,metalness:0.6}),dark=new THREE.MeshStandardMaterial({color:0x2a2d33,roughness:0.8}),glass=new THREE.MeshStandardMaterial({color:0x7fc8ff,roughness:0.1,metalness:0.4,emissive:0x0a2030});
    const hg=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(70,14,50),wall);body.position.y=7;hg.add(body);const rf=new THREE.Mesh(new THREE.CylinderGeometry(25,25,70,24,1,false,0,Math.PI),roof);rf.rotation.z=Math.PI/2;rf.rotation.y=Math.PI/2;rf.position.y=14;rf.scale.set(1,1,0.5);hg.add(rf);const door=new THREE.Mesh(new THREE.BoxGeometry(50,12,0.6),dark);door.position.set(0,6,-25.2);hg.add(door);onCurve(hg,1400,170,0);
    const tg=new THREE.Group();const shaft=new THREE.Mesh(new THREE.CylinderGeometry(3,4,34,16),wall);shaft.position.y=17;tg.add(shaft);const cab=new THREE.Mesh(new THREE.CylinderGeometry(7,5.5,6,12),glass);cab.position.y=37;tg.add(cab);const top=new THREE.Mesh(new THREE.CylinderGeometry(7.6,7.6,1,12),roof);top.position.y=40.5;tg.add(top);const bcn=new THREE.Mesh(new THREE.SphereGeometry(0.8,8,6),new THREE.MeshBasicMaterial({color:0xff3b30}));bcn.position.y=42;tg.add(bcn);onCurve(tg,1000,150,0)}
  // ---------- the launch complex ----------
  const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
  const speck=(g,w,h,n,a,b)=>{for(let i=0;i<n;i++){const v=a+Math.random()*(b-a)|0;g.fillStyle=`rgba(${v},${v},${v-3},.35)`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*3,1+Math.random()*3)}};
  const std=(c,r,m,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?0.8:r,metalness:m||0},o||{}));
  const add=(o,x,y,z,ry)=>{o.position.set(x,y-(x*x+z*z)/(2*T.R),z);if(ry)o.rotation.y=ry;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});site.add(o);return o};
  const at=(o,x,y,z)=>{o.position.set(x,y,z);return o};
  const box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m),cyl=(r1,r2,h,m,s)=>new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,s||20),m);
  // pad: weathered concrete slabs, scorch marks from earlier launches, a yellow safety ring
  const padTex=cnv(1024,1024,(g,w,h)=>{g.fillStyle='#9a9b9c';g.fillRect(0,0,w,h);speck(g,w,h,26000,110,175);g.strokeStyle='rgba(60,60,62,.55)';g.lineWidth=2;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}
    for(let i=0;i<60;i++){const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*50,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(70,64,55,.25)');gr.addColorStop(1,'rgba(70,64,55,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
    const sc=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w*0.33);sc.addColorStop(0,'rgba(18,16,14,.95)');sc.addColorStop(0.35,'rgba(35,30,26,.7)');sc.addColorStop(1,'rgba(40,35,30,0)');g.fillStyle=sc;g.fillRect(0,0,w,h);
    g.strokeStyle='#e8b923';g.lineWidth=10;g.beginPath();g.arc(w/2,h/2,w*0.42,0,Math.PI*2);g.stroke();g.lineWidth=4;g.setLineDash([30,22]);g.beginPath();g.arc(w/2,h/2,w*0.46,0,Math.PI*2);g.stroke()});
  const conc=std(0xffffff,0.93,0,{map:padTex});const concSide=std(0x8e8f92,0.95);
  const padM=new THREE.Mesh(new THREE.CylinderGeometry(24,27,3,64),[concSide,conc,concSide]);padM.position.y=-1.5;padM.receiveShadow=true;site.add(padM);
  const apron=new THREE.Mesh(new THREE.RingGeometry(27,62,64),std(0xffffff,0.95,0,{map:cnv(512,64,(g,w,h)=>{g.fillStyle='#8a8c8f';g.fillRect(0,0,w,h);speck(g,w,h,5000,105,160);g.fillStyle='rgba(50,50,52,.6)';for(let i=0;i<w;i+=32)g.fillRect(i,0,2,h)})}));apron.rotation.x=-Math.PI/2;apron.position.y=-0.05;apron.receiveShadow=true;site.add(apron);
  // flame trench and deflector: the exhaust is turned sideways and runs out along the trench
  {const dark=std(0x2a2522,1),wallM=std(0x7c7d80,0.95),tr=new THREE.Group();tr.add(at(box(9,0.3,70,dark),0,-0.1,40));for(const s of [-1,1])tr.add(at(box(1.2,1.4,70,wallM),s*5,0.5,40));
    const def=box(8,3,5,std(0x3a3430,0.9,0.4));def.position.set(0,0.4,24);def.rotation.x=-0.5;tr.add(def);site.add(tr);tr.traverse(m=>{if(m.isMesh)m.receiveShadow=true})}
  // service tower: an orange-red steel lattice with grey platforms, swing arms, an elevator, a lightning mast and a hammerhead crane
  {const steel=std(0xc2462a,0.6,0.45),grey=std(0x6d7178,0.65,0.5),tw=new THREE.Group(),H=64,W=7;
    for(const [x,z] of [[-W/2,-W/2],[W/2,-W/2],[-W/2,W/2],[W/2,W/2]])tw.add(at(box(0.7,H,0.7,steel),x,H/2,z));
    const bg=new THREE.BoxGeometry(0.22,1,0.22),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),E=new THREE.Euler();const seg=4,ns=Math.floor(H/seg),br=new THREE.InstancedMesh(bg,steel,ns*8);let k=0;const L=Math.hypot(W,seg);
    for(let i=0;i<ns;i++){const y=i*seg+seg/2;for(let f=0;f<4;f++)for(const sgn of [-1,1]){const a=f*Math.PI/2;P.set(Math.sin(a)*W/2,y,Math.cos(a)*W/2);E.set(0,a,0);Q.setFromEuler(E);const q2=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),sgn*Math.atan2(W,seg));Q.multiply(q2);S.set(1,L,1);M.compose(P,Q,S);br.setMatrixAt(k++,M)}}
    br.castShadow=true;tw.add(br);for(let y=8;y<H;y+=8)tw.add(at(box(W+2.4,0.35,W+2.4,grey),0,y,0));
    tw.add(at(box(2.2,H,2.2,std(0x9aa0a8,0.5,0.6)),W/2+1.4,H/2,W/2+1.4));
    for(const [y,len] of [[22,10],[38,10.5],[52,11]]){const arm=new THREE.Group();arm.add(at(box(len,1.6,1.8,grey),-len/2,0,0));arm.add(at(box(len,0.25,2.6,steel),-len/2,-0.9,0));arm.position.set(-W/2,y,0);tw.add(arm);(GL.tarms=GL.tarms||[]).push(arm)}
    tw.add(at(box(0.4,18,0.4,grey),0,H+9,0));const crane=box(18,1.2,1.2,std(0xe8c230,0.6,0.4));crane.position.set(-3,H+1.5,0);tw.add(crane);
    const bcn=new THREE.Mesh(new THREE.SphereGeometry(0.5,8,6),new THREE.MeshBasicMaterial({color:0xff3020}));bcn.position.y=H+18.3;tw.add(bcn);tw.position.set(14+W/2-2,0,0);tw.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});site.add(tw)}
  // lightning masts with wires, floodlight poles
  {const mm=std(0xb8bcc2,0.5,0.7),pts=[[-48,-40],[48,-40],[0,55]],top=78;for(const [x,z] of pts){add(cyl(0.6,1.1,top,mm,10),x,top/2,z);add(cyl(0.05,0.3,8,mm,6),x,top+4,z)}
    const wg=new THREE.BufferGeometry(),wp=[];for(let i=0;i<3;i++){const a=pts[i],b2=pts[(i+1)%3];for(let s=0;s<20;s++){for(const t of [s/20,(s+1)/20]){wp.push(a[0]+(b2[0]-a[0])*t,top-8*Math.sin(Math.PI*t),a[1]+(b2[1]-a[1])*t)}}
      for(let s=0;s<20;s++)for(const t of [s/20,(s+1)/20])wp.push(a[0]*(1-t)+(14)*t,top*(1-t)+60*t-3*Math.sin(Math.PI*t),a[1]*(1-t))}
    wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));site.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x2a2c30,transparent:true,opacity:0.7})));
    const lamp=std(0xfff3c8,0.4,0,{emissive:0xfff0b0,emissiveIntensity:0.6});for(const a of [0.6,2.2,3.8,5.3]){const x=Math.cos(a)*85,z=Math.sin(a)*85,g=new THREE.Group();g.add(at(cyl(0.3,0.45,26,mm,8),0,13,0));g.add(at(box(4,2.2,0.8,lamp),0,26.5,0));add(g,x,0,z,-a+Math.PI/2)}}
  // water deluge tower, a white liquid-oxygen sphere, silver fuel tanks with pipes to the pad
  {const white=std(0xf2f4f6,0.35,0.15),silver=std(0xc9ced4,0.28,0.85),wt=new THREE.Group();for(const [x,z] of [[-4,-4],[4,-4],[-4,4],[4,4]])wt.add(at(cyl(0.35,0.45,52,std(0x9aa0a8,0.5,0.6),8),x,26,z));
    const tank=new THREE.Mesh(new THREE.SphereGeometry(8,24,16),white);tank.position.y=58;tank.scale.y=0.9;wt.add(tank);wt.add(at(cyl(8.05,8.05,2,std(0x2f6fb8,0.5),24),0,58,0));add(wt,-110,0,-85);
    const lox=new THREE.Group();lox.add(at(new THREE.Mesh(new THREE.SphereGeometry(11,28,18),white),0,13,0));for(let i=0;i<8;i++){const a=i/8*Math.PI*2;lox.add(at(cyl(0.5,0.5,10,std(0x8d939b,0.5,0.6),8),Math.cos(a)*8.5,5,Math.sin(a)*8.5))}add(lox,-95,0,75);
    for(let i=0;i<3;i++){const ft=cyl(3.2,3.2,26,silver,24);ft.rotation.z=Math.PI/2;const g=new THREE.Group();g.add(at(ft,0,4.2,0));for(const x of [-9,9])g.add(at(box(1.2,3,5,concSide),x,1.5,0));add(g,80,0,-70+i*8.5)}
    const pipe=std(0x8f959c,0.4,0.7);for(const [x,z] of [[-95,75],[80,-61]]){const len=Math.hypot(x,z)-28,p=cyl(0.45,0.45,len,pipe,8);p.rotation.z=Math.PI/2;const g=new THREE.Group();g.add(at(p,len/2+28,0.6,0));g.rotation.y=-Math.atan2(z,x);site.add(g)}}
  // crawlerway: a wide gravel road from the assembly building to the pad, plus asphalt service roads
  {const grav=std(0xffffff,1,0,{map:cnv(256,256,(g,w,h)=>{g.fillStyle='#b9ad97';g.fillRect(0,0,w,h);speck(g,w,h,9000,130,215)})}),asp=std(0xffffff,0.92,0,{map:cnv(256,64,(g,w,h)=>{g.fillStyle='#3b3d42';g.fillRect(0,0,w,h);speck(g,w,h,1500,45,85);g.fillStyle='#e9e4d0';for(let i=0;i<w;i+=48)g.fillRect(i,31,24,2)})});
    grav.map.wrapS=grav.map.wrapT=THREE.RepeatWrapping;grav.map.repeat.set(1,30);
    const road=(x1,z1,x2,z2,wd,m)=>{const len=Math.hypot(x2-x1,z2-z1),r=new THREE.Mesh(new THREE.PlaneGeometry(wd,len),m);r.rotation.x=-Math.PI/2;const g=new THREE.Group();g.add(r);g.position.set((x1+x2)/2,-0.1-((x1+x2)*(x1+x2)+(z1+z2)*(z1+z2))/8/(2*T.R),(z1+z2)/2);g.rotation.y=Math.atan2(x2-x1,z2-z1);r.receiveShadow=true;site.add(g)};
    for(const off of [-9,9])road(-20+off*0.6,-55,-380+off,250,13,grav);road(-300,-380,-60,-40,8,asp);road(60,-40,520,-260,8,asp);road(60,40,380,420,8,asp);road(-60,40,-380,210,8,asp)}
  // assembly building with tall doors and a painted stripe, office blocks with windows and coloured roofs, a car park
  {const vabT=cnv(512,512,(g,w,h)=>{g.fillStyle='#d9dcdf';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle=y%16?'#cfd2d6':'#d6d9dd';g.fillRect(0,y,w,4)}g.fillStyle='#6f7680';g.fillRect(150,40,212,472);g.fillStyle='#5d636c';for(let y=40;y<512;y+=24)g.fillRect(150,y,212,3);
      g.fillStyle='#1f5fae';g.fillRect(0,0,w,26);g.fillStyle='#d84a2a';g.fillRect(0,26,w,8);g.fillStyle='#ffffff';g.font='bold 22px "Oxanium",sans-serif';g.textAlign='center';g.fillText('APOGEE ASSEMBLY',w/2,20)}),
      sideT=cnv(256,256,(g,w,h)=>{g.fillStyle='#d4d7db';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=6){g.fillStyle=x%12?'#cacdd2':'#d9dce0';g.fillRect(x,0,3,h)}g.fillStyle='#1f5fae';g.fillRect(0,0,w,13)});
    const vm=std(0xffffff,0.7,0.15,{map:vabT}),sm=std(0xffffff,0.75,0.1,{map:sideT}),roofM=std(0x8d9196,0.85);const vab=new THREE.Mesh(new THREE.BoxGeometry(150,120,110),[sm,sm,roofM,roofM,vm,vm]);add(vab,-430,60,300);
    const win=(base,frame)=>cnv(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let y=10;y<h;y+=32)for(let x=8;x<w;x+=24){g.fillStyle=Math.random()<0.25?'#a9c8de':'#3c5d78';g.fillRect(x,y,16,18);g.fillStyle=frame;g.fillRect(x,y+18,16,2)}});
    const offices=[[-300,-380,70,24,50,'#e6dccb','#b44a3a'],[520,-260,90,30,50,'#d9dde2','#2f6f9e'],[380,420,46,18,40,'#efe3c5','#3c8a5a'],[-220,-470,40,14,30,'#cfd6dc','#c27a2c'],[600,-160,36,12,36,'#e4e0d6','#6a4c8c']];
    for(const [x,z,w,h,d,base,roof] of offices){const t=win(base,'#9a9a9a');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,w/24),Math.max(1,h/16));const wm=std(0xffffff,0.6,0.1,{map:t}),rm=std(new THREE.Color(roof),0.7);const g=new THREE.Group();g.add(at(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[wm,wm,rm,rm,wm,wm]),0,h/2,0));
      g.add(at(box(w*0.25,3,d*0.25,std(0x9aa0a6,0.6,0.5)),w*0.2,h+1.5,0));add(g,x,0,z)}
    const lot=new THREE.Mesh(new THREE.PlaneGeometry(90,60),std(0xffffff,0.95,0,{map:cnv(256,128,(g,w,h)=>{g.fillStyle='#3d3f44';g.fillRect(0,0,w,h);speck(g,w,h,2000,45,85);g.fillStyle='#e8e8e8';for(let x=4;x<w;x+=16){g.fillRect(x,6,2,44);g.fillRect(x,78,2,44)}})}));lot.rotation.x=-Math.PI/2;const lg=new THREE.Group();lg.add(lot);
    const carC=[0xd23b30,0x2a62c9,0xf0f0f0,0x1c1c1e,0x8a9098,0xe7b52c,0x2e8b57,0xb0b6bd],cars=new THREE.InstancedMesh(new THREE.BoxGeometry(2,1.5,4.4),std(0xffffff,0.35,0.6),60),M=new THREE.Matrix4(),col=new THREE.Color();let nc=0;
    for(const zz of [-16,16])for(let x=-42;x<42;x+=5.6)if(Math.random()<0.7&&nc<60){M.makeTranslation(x,0.75,zz);cars.setMatrixAt(nc,M);cars.setColorAt(nc,col.setHex(carC[Math.random()*carC.length|0]));nc++}cars.count=nc;cars.castShadow=true;lg.add(cars);add(lg,-300,0.05,-300)}
  // a lake with a sandy shore
  {const lake=new THREE.Mesh(new THREE.CircleGeometry(140,48),std(0x2d6a8f,0.15,0.2,{envMap:GL.env||null}));lake.rotation.x=-Math.PI/2;lake.scale.set(1.4,1,1);const sh=new THREE.Mesh(new THREE.CircleGeometry(152,48),std(0xc8b88e,1));sh.rotation.x=-Math.PI/2;sh.scale.set(1.4,1,1);const g=new THREE.Group();g.add(sh);lake.position.y=0.05;g.add(lake);add(g,-700,-0.1,-520)}
  // trees: pines and leafy trees in many greens (some autumn colours), and bushes
  {const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),P=new THREE.Vector3(),c=new THREE.Color();
    const mk=(geo,n)=>{const m=new THREE.InstancedMesh(geo,std(0xffffff,0.95,0,{vertexColors:true}),n);m.castShadow=true;return m};
    const pine=mk(treeGeo('pine'),900),leaf=mk(treeGeo('leaf'),900),trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35,0.5,4,6).translate(0,2,0),std(0x5a4030,1),1800),bush=mk(treeGeo('bush'),700);
    let np=0,nl=0,nt=0,nb=0;const ok=(x,z)=>!(Math.hypot(x,z)<150||(x>250&&x<3800&&z>-60&&z<230)||(Math.abs(x+430)<110&&Math.abs(z-300)<90)||(Math.abs(x+300)<60&&Math.abs(z+300)<45)||Math.hypot((x+700)/1.4,z+520)<160||(x<-20&&x>-400&&Math.abs(z-(-55+(x+20)/(-360)*305))<30));
    for(let i=0;i<9000&&(np<900||nl<900);i++){const cl=Math.random()<0.6,a=Math.random()*Math.PI*2,d=170+Math.pow(Math.random(),0.7)*3400;let x=Math.cos(a)*d,z=Math.sin(a)*d;if(cl){x+=Math.sin(i*0.7)*40;z+=Math.cos(i*1.3)*40}if(!ok(x,z))continue;
      const s=0.6+Math.random()*0.9,y=-(x*x+z*z)/(2*T.R);Q.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.random()*6.28);S.set(s,s*(0.85+Math.random()*0.4),s);P.set(x,y,z);M4.compose(P,Q,S);
      const forest=Math.sin(x*0.004)+Math.cos(z*0.005)>0;if(forest&&np<900){pine.setMatrixAt(np,M4);pine.setColorAt(np,c.setHSL(0.27+Math.random()*0.07,0.35+Math.random()*0.2,0.16+Math.random()*0.08));np++}
      else if(nl<900){leaf.setMatrixAt(nl,M4);const au=Math.random()<0.12;leaf.setColorAt(nl,au?c.setHSL(0.05+Math.random()*0.08,0.6,0.38+Math.random()*0.1):c.setHSL(0.22+Math.random()*0.1,0.4+Math.random()*0.2,0.2+Math.random()*0.12));nl++;if(nt<1800){trunk.setMatrixAt(nt++,M4)}}
      if(nb<700&&Math.random()<0.4){P.set(x+8+Math.random()*10,y,z+Math.random()*10);S.setScalar(0.6+Math.random()*0.8);M4.compose(P,Q,S);bush.setMatrixAt(nb,M4);bush.setColorAt(nb,c.setHSL(0.2+Math.random()*0.1,0.35,0.18+Math.random()*0.1));nb++}}
    pine.count=np;leaf.count=nl;trunk.count=nt;bush.count=nb;for(const m of [pine,leaf,trunk,bush])site.add(m)}
  // lines: flight path, planned burn and Luna's orbit
  const mkLine=(col,dash)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(3*4000),3));g.setDrawRange(0,0);const m=dash?new THREE.LineDashedMaterial({color:col,dashSize:4e4,gapSize:3e4,transparent:true,opacity:0.9,depthTest:true}):new THREE.LineBasicMaterial({color:col,transparent:true,opacity:0.85});const l=new THREE.Line(g,m);l.frustumCulled=false;sc0.add(l);return l};
  GL.path=mkLine(0x5ad2ff);GL.plan=mkLine(0xffaa3c,true);GL.orbs=BODIES.map((B0,i)=>{if(B0.parent<0)return null;const l=mkLine(0x8890a0),a=l.geometry.attributes.position;for(let k=0;k<=360;k++){const t=k/360*Math.PI*2;a.setXYZ(k,Math.cos(t)*B0.orbit,0,Math.sin(t)*B0.orbit)}a.needsUpdate=true;l.geometry.setDrawRange(0,361);l.material.opacity=0.3;return l});
  // flames, smoke, plasma
  GL.flameMat=new THREE.MeshBasicMaterial({map:gradTex([[0,'rgba(255,255,235,1)'],[0.25,'rgba(255,200,90,.9)'],[0.7,'rgba(255,110,30,.45)'],[1,'rgba(255,60,10,0)']]),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  GL.smokeTex=gradTex([[0,'rgba(240,240,242,.9)'],[0.5,'rgba(220,220,225,.35)'],[1,'rgba(200,200,205,0)']],64,1);GL.glowTex=gradTex([[0,'rgba(255,220,160,1)'],[0.4,'rgba(255,120,40,.5)'],[1,'rgba(255,80,20,0)']],64,1);
  GL.puffTex=puffTex();GL.coreMat=new THREE.MeshBasicMaterial({map:gradTex([[0,'rgba(255,255,255,1)'],[0.35,'rgba(235,240,255,.95)'],[0.8,'rgba(255,230,170,.5)'],[1,'rgba(255,200,120,0)']]),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
  GL.diamTex=gradTex([[0,'rgba(255,255,240,1)'],[0.35,'rgba(255,220,150,.7)'],[1,'rgba(255,150,60,0)']],64,1);
  for(let i=0;i<420;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:GL.puffTex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;sc0.add(s);GL.smoke.push({s,age:9,b:0,x:0,y:0,z:0,vx:0,vy:0,vz:0})}
  GL.plasma=new THREE.Sprite(new THREE.SpriteMaterial({map:GL.glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));GL.plasma.visible=false;sc0.add(GL.plasma);
  GL.eLight=new THREE.PointLight(0xffa040,0,400,2);sc0.add(GL.eLight);
  GL.rocket=null;GL.rocketKey='';GL.ok=true;gl3Controls();addEventListener('resize',()=>{if(GL.ok){GL.r.setPixelRatio(DPR);GL.r.setSize(W,H,false)}})}catch(e){console.warn('3D unavailable',e);GL.ok=false}}
/* ---------- rockets made of 3D parts ---------- */
const MATS={};function mat(k){if(MATS[k])return MATS[k];const S0={white:{map:stripeTex((x,s)=>{x.fillStyle='#eceef2';x.fillRect(0,0,s,s)}),roughness:0.45,metalness:0.15},tank:{map:stripeTex((x,s)=>{x.fillStyle='#e9ebef';x.fillRect(0,0,s,s);x.fillStyle='#c9ccd3';x.fillRect(0,0,s,10);x.fillRect(0,s-10,s,10);x.fillStyle='#e07a32';x.fillRect(s*0.47,0,s*0.06,s);x.fillStyle='#30343c';x.font='bold 34px sans-serif';x.fillText('APOGEE',s*0.08,s*0.55)}),roughness:0.4,metalness:0.25},
  dark:{color:0x3a3d45,roughness:0.5,metalness:0.7},bell:{map:stripeTex(Object.assign((x,s)=>{const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,'#9a6a46');g.addColorStop(0.35,'#8d8f95');g.addColorStop(0.72,'#5d6068');g.addColorStop(0.8,'#2a2522');g.addColorStop(1,'#3b3029');x.fillStyle=g;x.fillRect(0,0,s,s);for(let i=0;i<s;i+=3){x.fillStyle=i%6?'rgba(0,0,0,.22)':'rgba(255,255,255,.12)';x.fillRect(i,0,1,s*0.74)}x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,s*0.73,s,3)},{clean:true})),roughness:0.38,metalness:0.8,side:THREE.DoubleSide},tiles:{map:stripeTex(Object.assign((x,s)=>{x.fillStyle='#1c1c20';x.fillRect(0,0,s,s);for(let y=0;y<s;y+=16)for(let i=0;i<s;i+=16){const v=24+Math.random()*16|0;x.fillStyle=`rgb(${v},${v},${v+3})`;x.fillRect(i+1,y+1,14,14)}},{clean:true})),roughness:0.85},ablative:{map:stripeTex(Object.assign((x,s)=>{x.fillStyle='#4d3526';x.fillRect(0,0,s,s);x.strokeStyle='rgba(20,12,8,.55)';x.lineWidth=1;for(let y=0,row=0;y<s+10;y+=9,row++)for(let i=(row%2)*5;i<s+10;i+=10){x.beginPath();for(let k=0;k<6;k++){const a=k/6*Math.PI*2;x.lineTo(i+Math.cos(a)*5,y+Math.sin(a)*5)}x.closePath();x.stroke()}const g=x.createLinearGradient(0,0,0,s);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(10,6,4,.45)');x.fillStyle=g;x.fillRect(0,0,s,s)},{clean:true})),roughness:0.95},rib:{map:stripeTex(Object.assign((x,s)=>{x.fillStyle='#8e939b';x.fillRect(0,0,s,s);for(let i=0;i<s;i+=8){x.fillStyle='#b5bac1';x.fillRect(i,0,3,s);x.fillStyle='#6b7078';x.fillRect(i+3,0,1,s)}x.fillStyle='#e8c447';x.fillRect(0,0,s,14);x.fillStyle='#2f3138';for(let i=-20;i<s;i+=20){x.beginPath();x.moveTo(i,0);x.lineTo(i+10,0);x.lineTo(i+24,14);x.lineTo(i+14,14);x.fill()}},{clean:true})),roughness:0.55,metalness:0.55},orange:{color:0xe07a32,roughness:0.6},brown:{color:0x5b3e2a,roughness:0.9},gold:{color:0xd4a64a,roughness:0.3,metalness:0.9},red:{color:0xc94a3f,roughness:0.5,metalness:0.2},glass:{color:0x1f3550,roughness:0.1,metalness:0.6},
  flange:{color:0xb9bec6,roughness:0.32,metalness:0.85},cglass:{color:0x0d1a2a,roughness:0.04,metalness:0.9,envMapIntensity:1.6},fuse:{map:stripeTex(Object.assign((x,s)=>{x.fillStyle='#f4f5f7';x.fillRect(0,0,s,s);x.fillStyle='rgba(0,0,0,.08)';for(let y=0;y<s;y+=32)x.fillRect(0,y,s,1);for(const u of [0.25,0.75])x.fillRect(s*u,0,1,s);x.fillStyle='#bfc5cc';x.fillRect(0,0,s*0.02,s);x.fillRect(s*0.48,0,s*0.04,s);x.fillStyle='#1f5fbf';x.fillRect(s*0.4,0,s*0.035,s);x.fillRect(s*0.565,0,s*0.035,s);x.fillStyle='#3c4552';x.fillRect(s*0.735,0,s*0.03,s)},{clean:true})),roughness:0.35,metalness:0.2},
  dec:{map:stripeTex((x,s)=>{x.fillStyle='#2f3138';x.fillRect(0,0,s,s);x.fillStyle='#e8c447';for(let i=-s;i<s*2;i+=40){x.beginPath();x.moveTo(i,0);x.lineTo(i+20,0);x.lineTo(i+20-s,s);x.lineTo(i-s,s);x.fill()}}),roughness:0.6},srb:{map:stripeTex((x,s)=>{x.fillStyle='#f2f2f2';x.fillRect(0,0,s,s);x.fillStyle='#d9534f';x.fillRect(0,s*0.1,s,s*0.07);x.fillRect(0,s*0.8,s,s*0.07)}),roughness:0.5}}[k];
  if(S0.map)S0.map.encoding=THREE.sRGBEncoding;MATS[k]=new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.55}:{},S0));return MATS[k]}
// round parts (capsules, cones, nozzles) are drawn from both sides, so they never look see-through from any angle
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
function lathe(pts,m,seg){if(m&&m.side!==THREE.DoubleSide){m.__ds=m.__ds||Object.assign(m.clone(),{side:THREE.DoubleSide});m=m.__ds}return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg||40),m)}
function buildRocket3D(parts,side){let g=new THREE.Group(),L=rocketLen(parts);let y=L/2;const tops=[];
  parts.forEach((p,i)=>{const P=PT[p];const h=P.h,w=P.w||2.4,r=w/2,top=y,bot=y-h;tops.push([top,bot,r]);if(!h){return}let m;
    if(hqUse(P))m=HQ[P.k](p,P,top,bot,r,h);
    else if(P.boat)m=boatBody(p,P,top,bot,r,h);
    else if(P.plane&&(P.k==='pod'||P.k==='tank'))m=planeBody(p,P,top,bot,r,h);
    else if(P.k==='pod'){m=lathe([[0.001,top],[r*0.34,top],[r*0.42,top-h*0.12],[r*0.98,bot+h*0.06],[r,bot]],mat('white'));const win=new THREE.Mesh(new THREE.CylinderGeometry(r*0.18,r*0.18,0.1,20),mat('glass'));win.rotation.z=Math.PI/2;win.position.set(r*0.72,bot+h*0.55,0);win.rotation.y=0;g.add(win);const w2=win.clone();w2.position.set(r*0.62,bot+h*0.55,r*0.38);w2.rotation.set(0,-0.55,Math.PI/2);g.add(w2);const tl=new THREE.Mesh(new THREE.CylinderGeometry(r*0.995,r*1.0,h*0.16,40,1,true),mat('tiles'));tl.position.y=bot+h*0.08;g.add(tl);const hatch=new THREE.Mesh(new THREE.BoxGeometry(0.05,h*0.34,r*0.5),mat('dark'));hatch.position.set(-r*0.74,bot+h*0.45,0);hatch.rotation.z=-0.35;g.add(hatch);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,rc=new THREE.Group(),bx=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.34,0.24),mat('white'));rc.add(bx);for(const [dx,dy,dz] of [[0,0.2,0],[0,-0.2,0],[0,0,0.15],[0,0,-0.15]]){const n=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.1,8),mat('dark'));n.position.set(dx,dy,dz);if(dy)n.rotation.z=dy>0?0:Math.PI;else n.rotation.x=dz>0?Math.PI/2:-Math.PI/2;rc.add(n)}const rr=r*0.62+0.15;rc.position.set(Math.cos(a)*rr,bot+h*0.62,Math.sin(a)*rr);rc.rotation.y=-a;rc.rotation.z=0.35;g.add(rc)}const dk=new THREE.Mesh(new THREE.TorusGeometry(r*0.3,0.06,8,24),mat('dark'));dk.rotation.x=Math.PI/2;dk.position.y=top-0.02;g.add(dk)}
    else if(P.k==='chute')m=lathe([[0.001,top],[r*0.6,top-h*0.25],[r,bot]],mat('orange'));
    else if(P.k==='cone')m=lathe([[0.001,top],[r*0.45,top-h*0.35],[r*0.85,top-h*0.75],[r,bot]],mat('white'));
    else if(P.k==='shield')m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.96,h,40),mat('ablative'));
    else if(P.k==='dec')m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),mat('rib'));
    else if(P.k==='tank'){m=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),mat('tank'));b.position.y=(top+bot)/2;m.add(b);for(const yy of [top-0.05,bot+0.05]){const f=new THREE.Mesh(new THREE.CylinderGeometry(r*1.015,r*1.015,0.1,48),mat('flange'));f.position.y=yy;m.add(f)}if(h>1.2){const ru=new THREE.Mesh(new THREE.BoxGeometry(0.12,h-0.3,0.16),mat('flange'));ru.position.set(0,(top+bot)/2,r+0.04);m.add(ru);for(let yy=bot+0.6;yy<top-0.4;yy+=1.4){const c=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.06,0.2),mat('dark'));c.position.set(0,yy,r+0.04);m.add(c)}}}
    else if(P.k==='sci'){m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat('gold'))}
    else if(P.k==='eng'){m=new THREE.Group();const mount=new THREE.Mesh(new THREE.CylinderGeometry(r*0.75,r*0.5,h*0.35,32),mat('dark'));mount.position.y=top-h*0.175;m.add(mount);const bell=lathe([[r*0.22,top-h*0.35],[r*0.32,top-h*0.5],[r*0.62,top-h*0.8],[r*0.95,bot]],mat('bell'));m.add(bell);const tp=new THREE.Mesh(new THREE.CylinderGeometry(r*0.16,r*0.16,h*0.22,16),mat('gold'));tp.position.set(r*0.42,top-h*0.3,0);m.add(tp);const tp2=new THREE.Mesh(new THREE.CylinderGeometry(r*0.11,r*0.11,h*0.18,12),mat('dark'));tp2.position.set(-r*0.38,top-h*0.3,r*0.18);m.add(tp2);for(const [px,pz] of [[0.3,0.25],[-0.3,-0.2]]){const pp=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,h*0.3,8),mat('bell'));pp.position.set(r*px,top-h*0.45,r*pz);pp.rotation.z=px*0.6;m.add(pp)}const gb=new THREE.Mesh(new THREE.CylinderGeometry(r*0.28,r*0.3,h*0.08,20),mat('dark'));gb.position.y=top-h*0.37;m.add(gb)}
    else if(P.k==='jet'){m=new THREE.Group();const body=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.9,h*0.7,32),mat('white'));body.position.y=top-h*0.35;m.add(body);const noz=lathe([[r*0.55,bot+h*0.3],[r*0.7,bot]],mat('bell'));m.add(noz);const ring=new THREE.Mesh(new THREE.TorusGeometry(r*0.92,0.08,8,24),mat('dark'));ring.rotation.x=Math.PI/2;ring.position.y=top-0.05;m.add(ring)}
    else if(P.k==='srb'){m=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h*0.92,40),mat('srb'));b.position.y=top-h*0.46;m.add(b);for(let k=1;k<4;k++){const jr=new THREE.Mesh(new THREE.CylinderGeometry(r*1.02,r*1.02,0.12,40),mat('dark'));jr.position.y=top-h*0.92*k/4;m.add(jr)}const n=lathe([[r*0.4,bot+h*0.08],[r*0.75,bot]],mat('bell'));m.add(n)}
    if(m){if(m.isMesh&&!['pod','chute','cone','eng'].includes(P.k))m.position.y=(top+bot)/2;g.add(m)}y=bot});
  parts.forEach((p,i)=>{const P=PT[p];if(P.k!=='fins'&&P.k!=='legs')return;const j=i-1;if(j<0)return;const [top,bot,r]=tops[j];
    for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;if(P.k==='fins'){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(1.6,-1.2);s.lineTo(1.6,-2.4);s.lineTo(0,-2.2);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:0.12,bevelEnabled:false}),mat('red'));f.position.set(Math.cos(a)*r,bot+2.1,Math.sin(a)*r);f.rotation.y=-a;g.add(f)}
      else{const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,3.4,8),mat('dark'));leg.position.set(Math.cos(a)*(r+0.7),bot-0.6,Math.sin(a)*(r+0.7));leg.rotation.set(Math.sin(a)*0.45,0,-Math.cos(a)*0.45);g.add(leg);const foot=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.5,0.15,16),mat('dark'));foot.position.set(Math.cos(a)*(r+1.45),bot-2.15,Math.sin(a)*(r+1.45));g.add(foot)}}});
  // side parts: wings, tails, gear, boosters, wing jets (local X points to the craft's belly, Z along the wings)
  if(side&&side.length){const lay=layout(parts,side);side.forEach((s,i)=>{const P=PT[s.id],ax=lay.sd[i].ax,off=lay.sd[i].off,N=(s.sym||1)>2&&!['wing','tail','gear'].includes(P.k)?s.sym:0,mirror=N?[1]:(s.sym>=2&&P.k!=='gear')||P.k==='wing'||P.k==='tail'?[1,-1]:[1],gReal=g;const hold=N?new THREE.Group():null;if(N)g=hold;
    for(const zs of mirror){if(P.k==='wing'||P.k==='tail'){const w=new THREE.Mesh(wingGeo(P),wingMat(P.k==='tail'?'red':'white'));w.position.set(0,ax,zs*off);w.scale.z=zs;g.add(w)}
      else if(P.k==='srb'&&hqUse(P)){const w2=(P.w||2)/2,sub=hqSrb(s.id,P,ax,ax-P.h,w2,P.h);sub.position.z=zs*(off+w2+0.1);g.add(sub);const n=hqLathe(hqRes([[w2,ax],[w2*0.8,ax+0.7],[w2*0.3,ax+1.3],[0.02,ax+1.5]],30),hqM('srbnose',{color:0xf1f1ec,roughness:0.5,metalness:0.1}),40);n.position.z=zs*(off+w2+0.1);g.add(n)}
      else if(P.k==='srb'){const b=new THREE.Mesh(new THREE.CylinderGeometry((P.w||2)/2,(P.w||2)/2,P.h*0.88,32),mat('srb'));b.position.set(0,ax-P.h*0.44,zs*(off+(P.w||2)/2+0.1));g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry((P.w||2)/2,1.4,24),mat('white'));n.position.set(0,ax+0.7,zs*(off+(P.w||2)/2+0.1));g.add(n)}
      else if(P.k==='jet'){g.add(nacelle(P,s.id,ax,zs,off))}
      else if((!P.side||P.k==='tank')&&P.h>0){const sub=buildRocket3D([s.id]);sub.traverse(o=>{if(o.name==='flame')o.name='sflame';else if(o.name)o.visible=false,o.name='x'});sub.position.set(0,ax-P.h/2,zs*(off+(P.w||2)/2+0.05));g.add(sub)}}
    if(N){g=gReal;for(let k=0;k<N;k++){const c=k?hold.clone():hold;c.rotation.y=k*Math.PI*2/N;g.add(c)}}
    if(P.k==='gear'){const strut=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,1.4,8),mat('dark'));strut.rotation.z=Math.PI/2;strut.position.set(off+0.7,ax,0);strut.name='gearM';g.add(strut);for(const zz of [-0.35,0.35]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.3,18),new THREE.MeshStandardMaterial({color:0x1b1b1f,roughness:0.9}));wh.rotation.x=Math.PI/2;wh.position.set(off+1.4-0.42,ax,zz);wh.name='gearM';g.add(wh)}}
    if(P.k==='tail'){const fin=new THREE.Mesh(new THREE.BoxGeometry(P.span*0.9,P.chord,0.14),mat('red'));fin.position.set(-(off+P.span*0.45),ax,0);g.add(fin)}})}
  const fl=new THREE.Mesh(new THREE.ConeGeometry(1,1,24,1,true),GL.flameMat.clone());fl.name='flame';fl.visible=false;g.add(fl);
  {const W0=Math.max(...parts.map(p=>PT[p].w||2.4),2.4),vc=new THREE.Mesh(new THREE.ConeGeometry(W0*1.5,W0*2.6,28,1,true),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));vc.name='vapor';vc.visible=false;g.add(vc);
   const hs=new THREE.Mesh(new THREE.CylinderGeometry(W0*0.56,W0*0.56,L*0.98,20,1,true),new THREE.MeshBasicMaterial({color:0xff5a1e,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));hs.name='hotshell';hs.visible=false;g.add(hs)}
  g.traverse(o=>{if(o.isMesh&&o.name!=='flame'&&o.name!=='fcore'&&o.name!=='vapor'&&o.name!=='hotshell')o.castShadow=true});
  const fc=new THREE.Mesh(new THREE.ConeGeometry(1,1,20,1,true),GL.coreMat);fc.name='fcore';fc.visible=false;g.add(fc);
  const fg=new THREE.Sprite(new THREE.SpriteMaterial({map:GL.glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fg.name='fglow';fg.visible=false;g.add(fg);
  for(let k=0;k<4;k++){const d=new THREE.Sprite(new THREE.SpriteMaterial({map:GL.diamTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));d.name='fd'+k;d.visible=false;g.add(d)}
  const canopy=new THREE.Group();canopy.name='canopy';canopy.visible=false;const dome=new THREE.Mesh(new THREE.SphereGeometry(7,24,12,0,Math.PI*2,0,Math.PI/2.4),new THREE.MeshStandardMaterial({color:0xe07a32,side:THREE.DoubleSide,roughness:0.8}));dome.position.y=L/2+9;canopy.add(dome);
  for(let k=0;k<6;k++){const a=k/6*Math.PI*2;const pts=[new THREE.Vector3(0,L/2,0),new THREE.Vector3(Math.cos(a)*5.2,L/2+5.5,Math.sin(a)*5.2)];canopy.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xdddddd})))}g.add(canopy);
  g.userData.L=L;g.userData.W=rocketW(parts);return g}
// plane bodies: a streamlined nose with cockpit glass, fuselages with a stripe and cabin windows, adapters and tail cones
// (local X points to the belly, so the cockpit glass and the top of the plane face -X; windows are on the sides, +-Z)
const PWT={};function cabinTex(rows,h){const key=rows+'|'+Math.round(h*2);if(PWT[key])return PWT[key];const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d'),W=512,H=1024;
  x.fillStyle='#f5f6f8';x.fillRect(0,0,W,H);const n=Math.max(2,Math.round(h/0.95)),sp=H/n;x.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<H;y+=sp*3)x.fillRect(0,y,W,2);
  x.fillStyle='#bfc5cc';x.fillRect(W*0.23,0,W*0.04,H);x.fillStyle='#1f5fbf';for(const u of [0.06,0.44])x.fillRect(W*u-W*0.016,0,W*0.032,H);x.fillStyle='#d9a441';for(const u of [0.095,0.405])x.fillRect(W*u-W*0.006,0,W*0.012,H);
  for(let r0=0;r0<rows;r0++)for(const u of r0?[0.89,0.61]:[0.96,0.54]){for(let i=0;i<n;i++){const cy=sp*(i+0.5),cx=W*u;x.fillStyle='#14202e';x.beginPath();x.ellipse(cx,cy,W*0.012,sp*0.28,0,0,Math.PI*2);x.fill();x.fillStyle='rgba(150,200,255,.35)';x.beginPath();x.ellipse(cx-W*0.004,cy-sp*0.08,W*0.004,sp*0.09,0,0,Math.PI*2);x.fill()}}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return PWT[key]=new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.55}:{},{map:t,roughness:0.35,metalness:0.2}))}
function planeBody(id,P,top,bot,r,h){const G=new THREE.Group(),glassBand=(prof,y0,y1,span,mt)=>{const pts=[];for(let i=0;i<=10;i++){const yy=y0+(y1-y0)*i/10;pts.push(new THREE.Vector2(prof(yy)*1.012+0.004,yy))}const gm=new THREE.Mesh(new THREE.LatheGeometry(pts,24,Math.PI*1.5-span/2,span),mt||mat('cglass'));G.add(gm);return gm};
  if(P.k==='pod'){const sharp=id==='cockpitF'||id==='cockpitT'?1:id==='drone'?0.3:0,ln=h*(sharp?0.85:0.62),prof=yy=>{const t=Math.min(1,Math.max(0,(top-yy)/ln));return r*(sharp?Math.pow(Math.sin(t*Math.PI/2),0.85):Math.pow(t,0.42))*(sharp&&t<1?1:1)};
    const pts=[];for(let i=0;i<=22;i++){const yy=top-(top-bot)*i/22;pts.push([Math.max(0.001,prof(yy)),yy])}const body=lathe(pts,mat(id==='drone'?'white':'fuse'),40);G.add(body);
    if(id==='drone'){const d=new THREE.Mesh(new THREE.SphereGeometry(r*0.35,16,10),mat('cglass'));d.position.set(-r*0.75,top-h*0.6,0);G.add(d)}
    else if(sharp||id==='cockpit'){const bub=new THREE.Mesh(new THREE.SphereGeometry(1,28,16),mat('cglass'));const bl=h*(id==='cockpitT'?0.5:id==='cockpit'?0.3:0.36);bub.scale.set(r*0.75,bl,r*0.62);bub.position.set(-r*0.62,bot+h*0.36,0);G.add(bub);}
    else{const y0=top-ln*0.7,y1=top-ln*0.3;glassBand(prof,y0,y1,1.9);const rad=new THREE.Mesh(new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x5a5f68,roughness:0.6}));rad.scale.set(r*0.25,ln*0.08,r*0.25);rad.position.y=top-ln*0.08+0.01;G.add(rad)}
    return G}
  // tank-type plane parts
  if(id==='tailcone'||id==='adaptW'){const r1=id==='tailcone'?r*0.28:0.8,pts=[];for(let i=0;i<=16;i++){const t=i/16,yy=top-(top-bot)*t,rr=r+(r1-r)*(id==='tailcone'?t*t:(1-Math.cos(t*Math.PI))/2);pts.push([rr,yy])}const L=lathe(pts,mat('fuse'),40);G.add(L);if(id==='tailcone'){const c=new THREE.Mesh(new THREE.ConeGeometry(r1,r1*1.4,20),mat('dark'));c.rotation.x=Math.PI;c.position.y=bot-r1*0.7;G.add(c)}return G}
  const rows=id==='fuseXL'?2:(id==='fuseW'||id==='fuseBiz')?1:0,b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),rows?cabinTex(rows,h):mat('fuse'));b.position.y=(top+bot)/2;G.add(b);
  if(rows){const n=Math.max(2,Math.round(h/0.95));const dr=new THREE.Mesh(new THREE.BoxGeometry(0.03,Math.min(1.9,r*1.1),0.9),new THREE.MeshStandardMaterial({color:0xd6dae0,roughness:0.5}));for(const zs of [1,-1]){const d=dr.clone();d.position.set(-r*0.2,top-0.9,zs*r*0.985);d.rotation.y=Math.PI/2;d.rotation.x=0;d.lookAt(new THREE.Vector3(-r*0.2*2,top-0.9,zs*r*2));G.add(d)}}
  if(id==='cargo'){for(const zs of [1,-1]){const d=new THREE.Mesh(new THREE.BoxGeometry(h*0.7,r*0.9,0.02),new THREE.MeshStandardMaterial({color:0xc9ced6,roughness:0.5,metalness:0.3}));d.rotation.z=Math.PI/2;d.position.set(-r*0.15,(top+bot)/2,zs*r*1.002);G.add(d)}const ramp=new THREE.Mesh(new THREE.BoxGeometry(0.06,h*0.3,r*1.2),mat('flange'));ramp.position.set(r*0.98,bot+h*0.16,0);G.add(ramp)}
  const belly=new THREE.Mesh(new THREE.BoxGeometry(0.12,h*0.98,r*0.6),mat('flange'));belly.position.set(r*0.97,(top+bot)/2,0);if(r>1.2)G.add(belly);return G}
// boats: a V-shaped hull (deck, navy sheer stripe, white topsides, red bottom), a pointed bow, cabins and motors
// (like planes, local X points down to the keel and +Y to the bow)
const BHM={};function boatHullMat(){return BHM.m||(BHM.m=new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.5}:{},{vertexColors:true,roughness:0.42,metalness:0.08})))}
function hullGeo(r,top,bot,kind){const sec=[[-1,-0.45],[-0.97,-0.3],[-0.9,0.3],[0,0.55],[0.9,0.3],[0.97,-0.3],[1,-0.45]],cols=[0x1d3557,0xf4f4f2,0xb3322b,0xb3322b,0xf4f4f2,0x1d3557],deck=new THREE.Color(0xb98a55),N=kind==='bow'?18:2,pos=[],col=[],ring=[];
  for(let i=0;i<=N;i++){const f=i/N,y=bot+(top-bot)*f;let sw=1,kr=1;if(kind==='bow'&&f>0.25){const u=(f-0.25)/0.75;sw=Math.max(0.03,Math.sqrt(1-u*u));kr=0.3+0.7*sw}ring.push(sec.map(([z,x])=>[x<-0.44?x*r:(-0.45+(x+0.45)*kr)*r,y,z*r*sw]))}
  const tri=(a,b,c,cl)=>{pos.push(...a,...b,...c);for(let k=0;k<3;k++)col.push(cl.r,cl.g,cl.b)},C=h=>new THREE.Color(h);
  for(let i=0;i<N;i++){const A=ring[i],B=ring[i+1];for(let k=0;k<6;k++){const cl=C(cols[k]);tri(A[k],B[k],B[k+1],cl);tri(A[k],B[k+1],A[k+1],cl)}tri(A[0],A[6],B[6],deck);tri(A[0],B[6],B[0],deck)}
  for(const [R0,flip] of [[ring[0],1],[ring[N],-1]]){const c=[0,R0[0][1],0];for(let k=0;k<7;k++){const a=R0[k],b=R0[(k+1)%7],cl=C(k<6?cols[k]:0xf4f4f2);if(flip>0)tri(c,b,a,cl);else tri(c,a,b,cl)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const cs=g.attributes.color;for(let k=0;k<cs.count;k++){const c=new THREE.Color(cs.getX(k),cs.getY(k),cs.getZ(k)).convertSRGBToLinear();cs.setXYZ(k,c.r,c.g,c.b)}return g}
function raftBody(top,bot,r){const G=new THREE.Group(),or=new THREE.MeshStandardMaterial({color:0xff7a1a,roughness:0.7}),y=(top+bot)/2;const ring=new THREE.Mesh(new THREE.TorusGeometry(r*0.8,r*0.22,10,24),or);ring.position.set(0,y,0);ring.rotation.z=Math.PI/2;ring.rotation.y=0;ring.rotation.set(0,0,Math.PI/2);ring.rotation.x=0;const rg=new THREE.Group();rg.add(ring);ring.rotation.set(0,Math.PI/2,0);rg.rotation.z=Math.PI/2;rg.position.y=0;G.add(rg);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(r*0.75,16,10,0,Math.PI*2,0,Math.PI/2),or);dome.rotation.z=Math.PI/2;dome.position.set(-r*0.1,y,0);G.add(dome);G.add(glowPts([-r*0.9,y,0],0xff4040,6));const bl=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),new THREE.MeshBasicMaterial({color:0xff5050}));bl.position.set(-r*0.85,y,0);bl.name='beacon';G.add(bl);return G}
function boatBody(id,P,top,bot,r,h){if(id==='raft')return raftBody(top,bot,r);const G=new THREE.Group(),kind=P.k==='pod'?'bow':'mid',hull=hullMesh(r,top,bot,kind);G.add(hull);const dk=-0.45*r,std=(c,ro,me,o)=>new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.5}:{},{color:c,roughness:ro,metalness:me||0},o||{}));
  const white=std(0xf2f3f5,0.4),glass=mat('cglass'),steel=std(0xb9bec6,0.3,0.85),dark=std(0x2b2f36,0.6,0.3);
  const box=(w,hh,l,x,y,z,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(hh,l,w),m);b.position.set(x,y,z);G.add(b);return b};
  if(P.k==='pod'){// windscreen, seats and a bow rail
    const ws=box(r*1.3,r*0.35,0.06,dk-r*0.18,bot+h*0.22,0,glass);ws.rotation.z=0.5;for(const z of [-0.35,0.35])box(r*0.4,r*0.25,r*0.4,dk-r*0.13,bot+h*0.08,z*r,dark);
    for(const zs of [-1,1]){const rl=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,h*0.62,6),steel);rl.position.set(dk-r*0.35,bot+h*0.6,zs*r*0.55);rl.rotation.x=zs*0.55;G.add(rl)}
    if(id==='bowL'){box(r*1.4,r*0.9,h*0.3,dk-r*0.45,bot+h*0.2,0,white);box(r*1.42,r*0.18,h*0.31,dk-r*0.62,bot+h*0.2,0,glass);const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.08,r*1.6,8),steel);mast.rotation.z=Math.PI/2;mast.position.set(dk-r*1.6,bot+h*0.2,0);G.add(mast)}}
  else if(id==='cabin'){box(r*1.4,r*0.8,h*0.62,dk-r*0.4,(top+bot)/2,0,white);box(r*1.42,r*0.2,h*0.6,dk-r*0.5,(top+bot)/2,0,glass);box(r*1.5,0.08,h*0.7,dk-r*0.82,(top+bot)/2,0,std(0x1d3557,0.5));
    if(r>2){const f=new THREE.Mesh(new THREE.CylinderGeometry(r*0.28,r*0.32,r*1.3,16),std(0xc94a3f,0.5));f.rotation.z=Math.PI/2;f.position.set(dk-r*1.4,(top+bot)/2-h*0.15,0);G.add(f);const fb=new THREE.Mesh(new THREE.CylinderGeometry(r*0.29,r*0.29,r*0.25,16),dark);fb.rotation.z=Math.PI/2;fb.position.set(dk-r*1.95,(top+bot)/2-h*0.15,0);G.add(fb)}}
  else if(P.k==='jet'){// stern drive: outboard motor or inboard screws with a rudder
    const out=id==='sternO';if(out){const mot=box(r*0.42,r*0.6,r*0.4,dk-r*0.2,bot-r*0.16,0,dark);const cow=box(r*0.44,r*0.1,r*0.42,dk-r*0.5,bot-r*0.16,0,white);const lg=box(r*0.14,r*0.9,r*0.12,0.2*r,bot-r*0.2,0,dark)}
    const pz=out?[0]:id==='sternS'?[0]:[-0.35,0.35];for(const z of pz){const pr=new THREE.Group();pr.name='propR';pr.position.set(out?0.6*r:0.5*r,bot-(out?0.22*r:0.18),z*r);const hub=new THREE.Mesh(new THREE.SphereGeometry(r*0.07,10,8),steel);pr.add(hub);const n=id==='sternS'?4:3,bl=r*(id==='sternS'?0.3:0.22);for(let k=0;k<n;k++){const a=new THREE.Group();a.rotation.y=k*Math.PI*2/n;const b=new THREE.Mesh(new THREE.BoxGeometry(bl*0.5,0.03,bl),steel);b.position.z=bl*0.55;b.rotation.z=0.5;a.add(b);pr.add(a)}G.add(pr)}
    if(!out){const rd=box(0.05,r*0.35,r*0.35,0.42*r,bot+r*0.1,0,dark);if(id==='sternS'){box(r*1.3,r*0.9,h*0.4,dk-r*0.45,bot+h*0.35,0,white);box(r*1.32,r*0.15,h*0.38,dk-r*0.6,bot+h*0.35,0,glass)}else box(r*1.1,r*0.12,h*0.3,dk-r*0.08,bot+h*0.3,0,std(0x8a5a33,0.7))}}
  if(id==='sailM'||id==='sailL'){const ms=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.1,r*4.6,10),steel);ms.rotation.z=Math.PI/2;ms.position.set(dk-r*2.3,(top+bot)/2+h*0.2,0);G.add(ms);const sg=new THREE.Group();sg.name='sailG';sg.position.set(0,(top+bot)/2+h*0.2,0);G.add(sg);
    const L=h*1.15,sh=new THREE.BufferGeometry();sh.setAttribute('position',new THREE.Float32BufferAttribute([dk-r*0.45,0,0, dk-r*4.5,0,0, dk-r*0.45,-L,0],3));sh.computeVertexNormals();sg.add(new THREE.Mesh(sh,new THREE.MeshStandardMaterial({color:0xfbfaf4,roughness:0.85,side:THREE.DoubleSide})));
    const bm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,L,8),steel);bm.position.set(dk-r*0.42,-L/2,0);sg.add(bm);const st=new THREE.Mesh(new THREE.BoxGeometry(r*3.6,0.04,0.02),new THREE.MeshBasicMaterial({color:0x1d3557}));st.position.set(dk-r*2.6,-L*0.2,0);st.rotation.z=0;sg.add(st);G.add(glowPts([dk-r*4.6,(top+bot)/2+h*0.2,0],0xffffff,3))}
  if(P.k==='pod'){for(const zs of [-1,1]){const c=zs<0?0xff3030:0x30ff60,lt=new THREE.Mesh(new THREE.SphereGeometry(0.07,8,6),new THREE.MeshBasicMaterial({color:c}));lt.position.set(dk-0.08,bot+h*0.35,zs*r*0.75);G.add(lt);G.add(glowPts([dk-0.08,bot+h*0.35,zs*r*0.75],c,2.5))}}
  if(P.k==='jet')G.add(glowPts([dk-r*0.3,bot+0.1,0],0xffffff,2.2));
  G.traverse(o=>{if(o.isMesh)o.castShadow=true});return G}
function rocketMesh(obj,parts,side){let m=GL.meshes.get(obj);const key=parts.join(',')+'|'+JSON.stringify(side||[]);if(m&&m.userData.key===key)return m;if(m)GL.scene.remove(m);m=buildRocket3D(parts,side);m.userData.key=key;GL.scene.add(m);GL.meshes.set(obj,m);return m}
/* ---------- camera: drag to swing around, scroll or pinch to zoom ---------- */
function gl3Controls(){const cv=$('world');const own=e=>e.target===cv;
  addEventListener('pointerdown',e=>{if(!own(e)||!GL.ok)return;if(S.tool!=='select'&&S.tool!=='fly')return;GL.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});GL.drag={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation()},true);
  addEventListener('pointermove',e=>{if(!GL.ok||!GL.ptrs.has(e.pointerId))return;const p=GL.ptrs.get(e.pointerId);if(GL.ptrs.size===2){const [a,b]=[...GL.ptrs.values()];const d0=Math.hypot(a.x-b.x,a.y-b.y);p.x=e.clientX;p.y=e.clientY;const d1=Math.hypot(a.x-b.x,a.y-b.y);if(d0>0)GL.dist=clamp(GL.dist*d0/d1,glMinD(),3e8);CNT.zoomed++}
    else if(GL.drag){const dx=e.clientX-GL.drag.x,dy=e.clientY-GL.drag.y;GL.drag.x=e.clientX;GL.drag.y=e.clientY;GL.drag.m+=Math.abs(dx)+Math.abs(dy);GL.yaw-=dx*0.006;GL.pitch=clamp(GL.pitch+dy*0.005,-1.45,1.45);CNT.moved+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY}e.stopImmediatePropagation()},true);
  const up=e=>{if(!GL.ptrs.has(e.pointerId))return;GL.ptrs.delete(e.pointerId);if(!GL.ptrs.size)GL.drag=null;e.stopImmediatePropagation()};addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  addEventListener('wheel',e=>{if(!own(e)||!GL.ok)return;e.preventDefault();e.stopImmediatePropagation();GL.dist=clamp(GL.dist*Math.exp(e.deltaY*0.0012),glMinD(),3e8);CNT.zoomed++},{capture:true,passive:false});
  $('zIn').onclick=()=>{GL.dist=Math.max(glMinD(),GL.dist/1.6);CNT.zoomed++};$('zOut').onclick=()=>{GL.dist=Math.min(3e8,GL.dist*1.6);CNT.zoomed++};$('zFit').onclick=()=>{glReset();CNT.zoomed++}}
function glMinD(){if(EVA.on&&GL.mode!=='map')return 2.5;const L=R?rocketLen(R.parts):rocketLen(DESIGN);return GL.mode==='map'?BODIES[GL.mapB||0].R*1.2:Math.max(4,L*0.8)}
function glReset(){GL.mode='chase';GL.yaw=0.35;GL.pitch=0.22;GL.dist=Math.max(25,(R?rocketLen(R.parts):rocketLen(DESIGN))*2.6)}
function glMap(b){if(!R&&b==null)return;const o=R?orbitOf(R,S.t):{b:b,e:2,r:BODIES[b].R*3};GL.mode='map';GL.mapB=b!=null?b:o.b;if(b!=null){const B0=BODIES[b];GL.yaw=0;GL.pitch=1.2;GL.dist=B0.kind==='star'?2.6e11:Math.max(B0.R*6,KIDS[b].length?Math.max(...KIDS[b].map(k=>BODIES[k].orbit))*2.6:B0.R*6);return}GL.yaw=0;GL.pitch=1.2;const span=o.e<1&&o.ap<5e7?o.ap+BODIES[o.b].R:Math.max(o.r,BODIES[o.b].R)*2.2;GL.dist=Math.max(span,BODIES[o.b].R*1.3)*2.4}
/* ---------- drawing a frame ---------- */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
// a ring of white smoke where two stages come apart
function sepPuff(r){if(!GL.ok||!GL.smoke)return;const q=rel(r,S.t),b=q.b,ra=rotAng(b,S.t),c=Math.cos(-ra),sn=Math.sin(-ra),L=rocketLen(r.parts),ex=q.dx-Math.cos(r.a)*L/2,ey=q.dy-Math.sin(r.a)*L/2,lx=ex*c-ey*sn,ly=ex*sn+ey*c,w=Math.max(...r.parts.map(p=>PT[p].w||0),2.4);
  for(let i=0;i<12;i++){const s=GL.smoke.find(s=>s.age>=1)||GL.smoke[i];const ph=i/12*6.283,tx=-Math.sin(r.a-ra),ty=Math.cos(r.a-ra);s.age=0;s.b=b;s.x=lx;s.y=ly;s.z=(r.z||0);s.vx=tx*Math.cos(ph)*9;s.vy=ty*Math.cos(ph)*9;s.vz=Math.sin(ph)*9;s.sz=w*0.7;s.grow=3;s.life=2.5;s.op=0.7;s.col=1;s.rgb=null;s.s.material.rotation=Math.random()*6}}
function gl3Render(){if(!GL.ok)return false;if(typeof HALL!=="undefined"&&HALL.on)return true;const t=S.t,r=GL.r;if(r.domElement.width!==Math.round(W*DPR)||r.domElement.height!==Math.round(H*DPR))r.setSize(W,H,false);
  // what are we looking at?
  let fx,fy;if(GL.mode==='map'){const bp=bodyPos(GL.mapB||0,t);fx=bp[0];fy=bp[1]}else if(EVA.on){evaTick();fx=EVA.wx;fy=EVA.wy;GL.fz=EVA.wz}else if(GL.fol&&!GL.fol.dead&&DEB.includes(GL.fol)){fx=GL.fol.x;fy=GL.fol.y;GL.fz=GL.fol.z||0}else if(R){fx=R.x;fy=R.y;GL.fz=R.z||0}else if(DPLANE){const tc=bodyPos(0,t),ra=padAngle(t)+0.0014,gd=gearDepth({parts:DESIGN,side:DSIDE});fx=tc[0]+Math.cos(ra)*(BODIES[0].R+gd);fy=tc[1]+Math.sin(ra)*(BODIES[0].R+gd)}else{const [x,y]=padPos(DESIGN);fx=x;fy=y}GL.focus=[fx,fy];const fz=GL.mode==='map'?0:EVA.on?EVA.wz:R?(R.z||0):0;GL.fz=fz;
  const P=(x,y,z)=>V3(x-fx,(z||0)-fz,y-fy);
  // the camera's frame: "up" is away from the nearest world's centre, "side" points out of the orbit plane
  const b=domBody(fx,fy,t,fz),bp=bodyPos(b,t);let ux=fx-bp[0],uz=fy-bp[1],uy=fz;const ul=Math.hypot(ux,uy,uz)||1;ux/=ul;uz/=ul;uy/=ul;const U=GL.mode==='map'?V3(0,1,0):V3(ux,uy,uz),N0=GL.mode==='map'?V3(0,0,-1):V3(0,1,0),E=new THREE.Vector3().crossVectors(N0,U).normalize(),N=GL.mode==='map'?N0:new THREE.Vector3().crossVectors(U,E).normalize();
  const cp=Math.cos(GL.pitch),dir=new THREE.Vector3().addScaledVector(N,cp*Math.cos(GL.yaw)).addScaledVector(E,cp*Math.sin(GL.yaw)).addScaledVector(U,Math.sin(GL.pitch));{const f=new THREE.Vector3().addScaledVector(N,-Math.cos(GL.yaw)).addScaledVector(E,-Math.sin(GL.yaw)),rt=new THREE.Vector3().crossVectors(f,U);GL.camFwd=[f.x,f.z,f.y];GL.camRight=[rt.x,rt.z,rt.y]}
  let dist=GL.dist;if(GL.mode!=='map'){const camAlt=Math.hypot(fx-bp[0]+dir.x*dist,fy-bp[1]+dir.z*dist)-BODIES[b].R;if(camAlt<3&&Math.abs(dir.y)<1)dist=dist}
  const cam=GL.cam;cam.position.copy(dir).multiplyScalar(dist);if(GL.mode!=='map'){const cw=V3(cam.position.x+fx-bp[0],cam.position.y+fz,cam.position.z+fy-bp[1]);const gnd=BODIES[b].R+(typeof groundH3==='function'?(BODIES[b].kind==='terra'?Math.max(0,groundH3(b,cw.x,cw.z,cw.y,t)):groundH3(b,cw.x,cw.z,cw.y,t)):0)+(EVA.on?0.6:4),rr0=cw.length();if(rr0<gnd){cw.multiplyScalar(gnd/rr0);cam.position.set(cw.x-fx+bp[0],cw.y-fz,cw.z-fy+bp[1])}}
  cam.up.copy(U);cam.lookAt(0,0,0);
  // rocket cam: a camera bolted to the side of the rocket, looking back down past the engines
  if(GL.mode==='rcam'&&R&&!R.dead){const m=R.__m||null,ce=Math.cos(R.el||0),nx=Math.cos(R.a)*ce,ny=Math.sin(R.a)*ce,nz=Math.sin(R.el||0),L=rocketLen(R.parts),w=Math.max(...R.parts.map(p=>PT[p].w||0),2.4),N3=V3(nx,nz,ny),S3=V3(-Math.sin(R.a),0,Math.cos(R.a));
    cam.position.copy(N3).multiplyScalar(L*0.32).addScaledVector(S3,w*0.62);cam.up.copy(N3);cam.lookAt(N3.clone().multiplyScalar(-L*3).addScaledVector(S3,w*0.3));cam.near=0.05;cam.fov=72;cam.updateProjectionMatrix()}else if(cam.fov!==50&&GL.mode!=='rcam'){cam.fov=50;cam.updateProjectionMatrix()}
  // camera shake: the ground-shaking roar at lift-off, and buffeting through max-Q
  if(R&&!R.dead&&!R.boat&&GL.mode!=='map'&&!S.paused){const ra=typeof radarAlt==='function'?radarAlt(R):1e9,lift=R.lit&&(R.thrAcc||0)>0.5?clamp(1-ra/400,0,1)*clamp(R.thrAcc/15,0.3,1):0,buff=clamp((R.q||0)/30000,0,1)*0.6+(R.heat||0)*0.5,amp=(lift*0.9+buff)*Math.min(dist,300)*0.006;if(amp>1e-4){const tt=performance.now()/1000;cam.position.add(V3(Math.sin(tt*53)*amp,Math.sin(tt*61+1)*amp,Math.sin(tt*47+2)*amp))}}cam.aspect=W/H;cam.near=Math.max(0.1,dist*0.002);cam.far=Math.max(4e9,dist*80);cam.updateProjectionMatrix();
  // the star lights everything from where it really is
  const sunP=bodyPos(SUN,t);// always day: light comes from behind the camera and from above, so whatever you look at is lit
  GL.sunDir.copy(cam.position).normalize().multiplyScalar(0.18).addScaledVector(U,0.55).addScaledVector(E,0.8).normalize();GL.sun.position.copy(GL.sunDir).multiplyScalar(420);
  // sky colour from the air around the camera
  const cwx=fx+cam.position.x,cwz=fy+cam.position.z,cb=domBody(cwx,cwz,t),cbp=bodyPos(cb,t),cdx=cwx-cbp[0],cdz=cwz-cbp[1],cr=Math.hypot(cdx,cdz,cam.position.y),CB=BODIES[cb],alt=cr-CB.R,air=CB.atm&&SKYCOL[CB.kind]?clamp(1-alt/(CB.atm*0.75),0,1)*Math.min(1,CB.rho0):0,sunUp=(typeof dayNight==='function'?dayNight(t,fx,fy,U,sunP):1),sk=SKYCOL[CB.kind]||[0,0,0];
  const skyC=new THREE.Color().setRGB(lerp(0.004,sk[0],air*sunUp),lerp(0.006,sk[1],air*sunUp),lerp(0.02,sk[2],air*sunUp));GL.scene.background=skyC;GL.stars.material.opacity=0.85*(1-air*sunUp);GL.stars.position.copy(cam.position);
  if(air>0.02){if(!GL.scene.fog)GL.scene.fog=new THREE.FogExp2(skyC,1e-5);GL.scene.fog.color.copy(skyC).lerp(new THREE.Color(1,1,1),0.15*(GL.day??1));GL.scene.fog.density=1.6e-5*air*air*(CB.kind==='veil'?3:1)}else GL.scene.fog=null;
  const sd=Math.hypot(sunP[0]-fx,sunP[1]-fy);GL.sunSpr.position.set(sunP[0]-fx,0,sunP[1]-fy);GL.sunSpr.scale.setScalar(Math.max(BODIES[SUN].R*9,sd*0.06));
  // worlds
  BODIES.forEach((B0,i)=>{const o=GL.B[i];if(!o)return;const p=bodyPos(i,t),pos=P(p[0],p[1]);o.grp.position.copy(pos);o.grp.rotation.y=-(B0.rot||0)*t-(i===1?B0.m0:0);if(o.atm){o.atm.position.copy(pos);o.atm.material.uniforms.sun.value=GL.sunDir}
    const dcam=pos.distanceTo(cam.position),px=B0.R/Math.max(1,dcam)*H;if(!o.tex&&px>3&&WORLDTEX[B0.kind]){o.tex=true;o.mesh.material.map=sphereTexP(WORLDTEX[B0.kind],B0.R>1e6?1024:768,B0.R>1e6?512:384);o.mesh.material.color.set(0xffffff);o.mesh.material.needsUpdate=true}
    const ol=GL.orbs[i];if(ol){const pp=bodyPos(B0.parent,t);ol.position.copy(P(pp[0],pp[1]));ol.visible=(GL.mode==='map'||GL.dist>B0.orbit*0.05)&&B0.orbit*1.0>GL.dist*0.004;ol.material.color.set(i===G.target?0xffd23a:0x8890a0);ol.material.opacity=i===G.target?0.7:0.28}});
  GL.clouds.rotation.y=OMEGA*t*0.88;GL.atm.position.copy(GL.terra.position);GL.atm.visible=true;GL.atm.material.uniforms.sun.value=GL.sunDir;GL.site.visible=Math.hypot(fx-bodyPos(0,t)[0],fy-bodyPos(0,t)[1])<BODIES[0].R+4e5;
  updatePatch(cb,cam,fx,fy,t);if(typeof fs3Frame==='function')fs3Frame(t,fx,fy);if(typeof nearClouds==='function')nearClouds();if(typeof seaTick==='function')seaTick();
  evaRender(P);
  // rocket and debris
  const live=new Set();const BX=new THREE.Matrix4();const place=(obj,parts,x,y,a,side,z,el)=>{const m=rocketMesh(obj,parts,side);m.visible=true;m.position.copy(P(x,y,z));const ce=Math.cos(el||0),se=Math.sin(el||0),ca=Math.cos(a),sa=Math.sin(a);BX.makeBasis(V3(-sa,0,ca),V3(ca*ce,se,sa*ce),V3(-ca*se,ce,-sa*se));m.quaternion.setFromRotationMatrix(BX);live.add(m);return m};
  if(R&&!R.dead){const m=place(R,R.parts,R.x,R.y,R.a,R.side,R.z,R.el);if(R.inv){GL._qi=GL._qi||new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);m.quaternion.multiply(GL._qi)}const fl=m.getObjectByName('flame');const burning=R.lit&&((R.thr>0&&liquid(R)>0&&engines(R).some(i=>PT[R.parts[i]].k==='eng'))||engines(R).some(i=>PT[R.parts[i]].k==='srb'&&R.fuel[i]>0)||(R.thrAcc>0.05&&(R.sfuel||[]).some(f=>f>0)));
    const L=m.userData.L,w=m.userData.W;if(burning){const q=rel(R,t),den=rho(q.b,Math.hypot(q.dx,q.dy,q.dz||0)-BODIES[q.b].R),th=Math.max(R.thr,0.6),len=(6+th*16)*(1+(1-clamp(den/0.6,0,1))*1.6)*(0.9+Math.random()*0.2),wid=w*0.42*(1+(1-clamp(den/0.6,0,1))*1.5);let len2=len,wid2=wid;if(R.landed>=0){len2=w*1.3;wid2=w*0.9}fl.visible=true;fl.scale.set(wid2,len2,wid2);fl.rotation.x=Math.PI;const gimb=clamp(-(R.om||0)*1.2-(DRAG.rot||0)*0.08,-0.12,0.12);fl.rotation.z=gimb;fl.position.set(-Math.sin(gimb)*len2/2,-L/2-Math.cos(gimb)*len2/2,0);m.traverse(o=>{if(o.name==='sflame'){o.visible=true;o.scale.set(wid2*0.8,len2*0.8,wid2*0.8);o.position.y=-0.5-len2*0.4;o.rotation.x=Math.PI}});
      { // layered flame: white-hot core, outer plume, nozzle glow, shock diamonds in thick air
        const air=clamp(den/0.6,0,1),srb=engines(R).some(i=>PT[R.parts[i]].k==='srb'&&R.fuel[i]>0)&&!(R.thr>0&&liquid(R)>0),fq=0.85+Math.random()*0.3;
        fl.material.color.setRGB(1,srb?0.78:0.92,srb?0.55:0.8);fl.material.opacity=0.55+0.45*air;
        const fc=m.getObjectByName('fcore'),fg=m.getObjectByName('fglow'),cl=len*(0.28+0.1*air)*fq,cw=w*0.3*(srb?1.1:0.9);fc.visible=true;fc.scale.set(cw,cl,cw);fc.position.y=-L/2-cl/2;fc.rotation.x=Math.PI;
        fg.visible=true;fg.position.y=-L/2-w*0.4;fg.scale.setScalar(w*(2.4+th*1.6)*fq*(srb?1.3:1)*(R.landed>=0?2.2:1));fg.material.opacity=0.6+0.4*air;
        for(let k=0;k<4;k++){const d=m.getObjectByName('fd'+k),on=air>0.15&&!srb&&k<2+Math.round(th*2);d.visible=on;if(on){d.position.y=-L/2-w*0.5-len*(0.13+0.12*k)*(0.97+Math.random()*0.06);d.scale.setScalar(w*0.75*(1-k*0.17)*fq);d.material.opacity=(0.75-k*0.15)*air}}}
      const _jl=typeof jetLook==='function'&&jetLook(R,m,fl,L,w);GL.eLight.intensity=_jl?(R.abOn?2*th:0):4*th;GL.eLight.position.copy(m.position).addScaledVector(V3(Math.cos(R.a),0,Math.sin(R.a)),-L/2-4)}else{fl.visible=false;m.traverse(o=>{if(o.name==='sflame')o.visible=false});for(const n of ['fcore','fglow','fd0','fd1','fd2','fd3']){const o=m.getObjectByName(n);if(o)o.visible=false}GL.eLight.intensity=0}
    {const vc=m.getObjectByName('vapor'),hs=m.getObjectByName('hotshell'),M=R.mach||0,q0=rel(R,t),dn=rho(q0.b,Math.hypot(q0.dx,q0.dy,q0.dz)-BODIES[q0.b].R),vap=dn>0.03?clamp(1-Math.abs(M-1.0)/0.09,0,1)*clamp(dn/0.4,0,1):0;
      if(vc){vc.visible=vap>0.02;if(vc.visible){vc.material.opacity=vap*0.55*(0.85+Math.random()*0.15);vc.position.y=L*0.05;vc.rotation.x=0;vc.scale.set(1,1+Math.random()*0.05,1)}}
      if(hs){const h=clamp(((R.heat||0)-0.08)/0.6,0,1);hs.visible=h>0;if(h>0){hs.material.opacity=h*0.55;hs.material.color.setHSL(0.06-h*0.05,1,0.45+h*0.15)}}}
    {const cn=m.getObjectByName('canopy');cn.visible=R.chute===2;const k=Math.sqrt(chuteArea(rel(R,t).b)/450);cn.scale.set(k,1,k)}if(R.heat>0.08){GL.plasma.visible=true;const q=rel(R,t),vs=Math.hypot(q.vx,q.vy,q.vz||0)||1;GL.plasma.position.copy(m.position).add(V3(q.vx/vs*L*0.5,0,q.vy/vs*L*0.5));GL.plasma.scale.setScalar(w*(2+R.heat*6));GL.plasma.material.opacity=Math.min(1,R.heat*1.6)}else GL.plasma.visible=false;
    // smoke in the air
    if(burning&&!S.paused){const q=rel(R,t),den=rho(q.b,Math.hypot(q.dx,q.dy,q.dz||0)-BODIES[q.b].R);
      // engine blast kicks up dust on any rocky world when you are close to the ground
      {const B=BODIES[q.b],rd=radarAlt(R);if(rd<90&&B.kind!=='gas'&&B.kind!=='star'&&!(q.b===0&&R.landed>=0)){const now2=performance.now(),dd=Math.min(0.1,(now2-(GL.dT||now2))/1000);GL.dT=now2;GL.dAcc=(GL.dAcc||0)+dd*34*(1-rd/90)*clamp((R.thrAcc||0)/8,0.3,1.5);let nd=Math.min(6,Math.floor(GL.dAcc));GL.dAcc-=nd;
        const ra=rotAng(q.b,t),cr=Math.cos(-ra),sr=Math.sin(-ra),rq=Math.hypot(q.dx,q.dy,q.dz),gh=groundH3(q.b,q.dx,q.dy,q.dz,t),kk=(B.R+gh+1.5)/rq,gx0=q.dx*kk,gy0=q.dy*kk,gz=(q.dz||0)*kk,lx0=gx0*cr-gy0*sr,ly0=gx0*sr+gy0*cr,an=Math.atan2(ly0,lx0),dc={moon:[0.72,0.71,0.7],rust:[0.78,0.47,0.32],frost:[0.93,0.96,1],cinder:[0.5,0.44,0.4],ember:[0.42,0.34,0.3],rime:[0.86,0.89,0.93],veil:[0.82,0.72,0.52],terra:[0.74,0.68,0.56]}[B.kind]||[0.7,0.68,0.65];
        for(let i=0;i<nd;i++){const s=GL.smoke.find(s=>s.age>=1)||GL.smoke.reduce((a,c)=>a.age>c.age?a:c),ph=Math.random()*6.283,sp=rr(15,45)*(1-rd/110);s.age=0;s.b=q.b;s.x=lx0;s.y=ly0;s.z=gz;s.vx=-Math.sin(an)*Math.cos(ph)*sp+Math.cos(an)*rr(1,4);s.vy=Math.cos(an)*Math.cos(ph)*sp+Math.sin(an)*rr(1,4);s.vz=Math.sin(ph)*sp;s.sz=w*0.9;s.grow=4;s.life=B.atm?6:3.5;s.op=0.6;s.col=1;s.rgb=dc;s.s.material.rotation=Math.random()*6.28}}}
      if(den>0.01){const b=q.b,ra=rotAng(b,t),c=Math.cos(-ra),sn=Math.sin(-ra),ex=q.dx-Math.cos(R.a)*(L/2+w),ey=q.dy-Math.sin(R.a)*(L/2+w),lx=ex*c-ey*sn,ly=ex*sn+ey*c,srb=engines(R).some(i=>PT[R.parts[i]].k==='srb'&&R.fuel[i]>0),air=clamp(den/1.2,0,1);
        const now=performance.now(),sdt=Math.min(0.1,(now-(GL.spT||now))/1000);GL.spT=now;const grab=()=>GL.smoke.find(s=>s.age>=1)||GL.smoke.reduce((a,c)=>a.age>c.age?a:c);
        const last=GL.lastEx&&GL.lastEx.b===b?GL.lastEx:{lx,ly};const dist=Math.hypot(lx-last.lx,ly-last.ly);GL.acc=(GL.acc||0)+sdt*20+(dist<w*200?dist/(w*1.6):0);let n=Math.floor(GL.acc);GL.acc-=n;n=R.landed>=0?0:Math.min(n,14);
        for(let k=0;k<n;k++){const s=grab();const f=(k+Math.random())/n;s.age=0;s.life=5+air*4;s.b=b;s.x=last.lx+(lx-last.lx)*f+rr(-0.5,0.5)*w;s.y=last.ly+(ly-last.ly)*f+rr(-0.5,0.5)*w;s.z=(R.z||0)+rr(-0.5,0.5)*w;
          const ux=-Math.cos(R.a-ra),uy=-Math.sin(R.a-ra),sp=rr(4,12);s.vx=ux*sp;s.vy=uy*sp;s.vz=rr(-1,1);s.sz=w*(1.8+Math.random()*0.9);s.op=R.landed>=0?0.4:0.85;s.grow=(5+air*9);s.col=srb?0.78:0.95;s.s.material.rotation=Math.random()*6.28;s.rgb=null}
        GL.lastEx={b,lx,ly};
        // lift-off: clouds of exhaust rolling out across the ground
        const ra2=radarAlt(R);GL.acc2=(GL.acc2||0)+sdt*22;let n2=Math.floor(GL.acc2);GL.acc2-=n2;if(R.landed>=0)n2=GL.smoke.filter(s=>s.age<1).length<40?Math.min(n2,2):0;if(ra2<140&&b===0){const ang=Math.atan2(ly,lx),gr=BODIES[b].R+groundH(b,Math.atan2(q.dy,q.dx),t)+2,gx=Math.cos(ang)*gr,gy=Math.sin(ang)*gr;for(let k=0;k<Math.min(n2,5);k++){const s=grab();const dir=Math.random()<0.5?1:-1,sp=rr(10,35)*(1-ra2/160),az=rr(-1,1);s.age=0;s.life=9;s.b=b;s.x=gx;s.y=gy;s.z=rr(-2,2);s.vx=-Math.sin(ang)*sp*dir*Math.sqrt(1-az*az*0.5);s.vy=Math.cos(ang)*sp*dir*Math.sqrt(1-az*az*0.5);s.vz=az*sp;s.sz=w*1.1;s.grow=4+Math.random()*2.5;s.life=6;s.op=0.4;s.col=srb?0.8:0.97;s.s.material.rotation=Math.random()*6.28}}}
      else GL.lastEx=null}else GL.lastEx=null}
  else{GL.eLight.intensity=0;GL.plasma.visible=false}
  if(!R&&MODE==='build'){if(DPLANE||DBOAT){const tc=bodyPos(0,t),ra=padAngle(t)+0.0014,gd=gearDepth({parts:DESIGN,side:DSIDE});place(GL,DESIGN,tc[0]+Math.cos(ra)*(BODIES[0].R+gd),tc[1]+Math.sin(ra)*(BODIES[0].R+gd),ra+Math.PI/2,DSIDE)}else{const [x,y]=padPos(DESIGN);place(GL,DESIGN,x,y,padAngle(t),DSIDE)}}
  for(const d of DEB){const pm=place(d,d.parts,d.x,d.y,d.a,d.side,d.z,d.el);if(d.inv){GL._qi=GL._qi||new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);pm.quaternion.multiply(GL._qi)}}
  if(typeof stnHalo==='function'&&MODE!=='build'){const s=stnHalo(t);GL.stn=GL.stn||{};place(GL.stn,STN.parts,s.x,s.y,Math.atan2(s.vy,s.vx),undefined,0,0)}
  GL.scene.children.forEach(o=>{if(o.userData&&o.userData.key&&!live.has(o)){o.visible=false}});
  {const now=performance.now(),fdt=Math.min(0.1,(now-(GL.lastFT||now))/1000);GL.lastFT=now;const bc={};
  for(const s of GL.smoke){if(s.age>=1){s.s.visible=false;continue}if(!S.paused){s.age+=fdt/(s.life||5);const dr=Math.exp(-fdt*0.9);s.vx*=dr;s.vy*=dr;s.vz*=dr;s.x+=s.vx*fdt;s.y+=s.vy*fdt;s.z+=s.vz*fdt;const l=Math.hypot(s.x,s.y)||1;s.x+=s.x/l*fdt*1.5;s.y+=s.y/l*fdt*1.5}
    const B=bc[s.b]||(bc[s.b]={p:bodyPos(s.b,t),r:rotAng(s.b,t)}),c=Math.cos(B.r),sn=Math.sin(B.r),wx=B.p[0]+s.x*c-s.y*sn,wy=B.p[1]+s.x*sn+s.y*c;
    s.s.visible=true;s.s.position.copy(P(wx,wy,s.z));s.s.scale.setScalar(Math.min(s.sz*(1+Math.sqrt(s.age)*s.grow),s.sz*9,R&&R.landed>=0?22:45));const fi=Math.min(1,s.age*25);const sz2=s.s.scale.x,dc=s.s.position.distanceTo(GL.cam.position);s.s.material.opacity=fi*Math.pow(1-s.age,1.2)*(s.op||0.85)*clamp((dc-sz2)/(sz2*2),0,1);const g=s.col*(0.85+0.15*(1-s.age));if(s.rgb)s.s.material.color.setRGB(s.rgb[0]*g,s.rgb[1]*g,s.rgb[2]*g);else s.s.material.color.setRGB(g,g,g*1.02)}}
  // paths
  const upd=(line,pts)=>{const a=line.geometry.attributes.position,n=Math.min(pts.length,4000);for(let i=0;i<n;i++)a.setXYZ(i,pts[i][0]-PREDREF[0],pts[i][2]||0,pts[i][1]-PREDREF[1]);a.needsUpdate=true;line.geometry.setDrawRange(0,n);line.position.copy(P(PREDREF[0],PREDREF[1]));line.computeLineDistances&&line.material.isLineDashedMaterial&&line.computeLineDistances()};
  if(GL.ver!==PREDV){GL.ver=PREDV;upd(GL.path,PRED);upd(GL.plan,PLANP)}else{GL.path.position.copy(P(PREDREF[0],PREDREF[1]));GL.plan.position.copy(P(PREDREF[0],PREDREF[1]))}
  const showLines=GL.dist>2000||GL.mode==='map';GL.path.visible=showLines&&PRED.length>1;GL.plan.visible=showLines&&PLANP.length>1;
  r.render(GL.scene,cam);return true}
function gl3Project(x,y,z){const v=V3(x-GL.focus[0],z||0,y-GL.focus[1]).project(GL.cam);if(v.z>1)return null;return[(v.x+1)/2*W,(1-v.y)/2*H]}

/* ---------- getting out: walk around on any world you land on, with a jetpack where there is no air ---------- */
// the astronaut lives in the world's own spinning frame (body-fixed metres from its centre), so they stay put while the world turns
const EVA={on:false,b:0,p:[0,0,0],v:[0,0,0],face:[1,0,0],fuel:1,grounded:true,phase:0,flags:[],keys:new Set(),mesh:null,who:'',wx:0,wy:0,wz:0,jet:false,lastT:0,msgT:0};
const evaRot=(b,t)=>{const th=rotAng(b,t);return[Math.cos(th),Math.sin(th)]};
const evaToWorld=(b,p,t)=>{const [c,s]=evaRot(b,t),bp=bodyPos(b,t);return[bp[0]+c*p[0]-s*p[1],bp[1]+s*p[0]+c*p[1],p[2]]};
const evaFromRel=(b,dx,dy,dz,t)=>{const [c,s]=evaRot(b,t);return[c*dx+s*dy,-s*dx+c*dy,dz]};
const evaVecToWorld=(b,v,t)=>{const [c,s]=evaRot(b,t);return[c*v[0]-s*v[1],s*v[0]+c*v[1],v[2]]};
function evaGround(b,p,t){const [c,s]=evaRot(b,t),dx=c*p[0]-s*p[1],dy=s*p[0]+c*p[1];let h=groundH3(b,dx,dy,p[2],t);if(BODIES[b].kind==='terra')h=Math.max(0,h);return BODIES[b].R+h}
const evaCanJet=b=>!BODIES[b].atm||(BODIES[b].rho0||0)<0.05;
function evaCanStart(){return R&&!R.dead&&R.landed>=0&&R.crew&&R.crew.length>0&&!(EVA.on&&EVA.r===R)}
function evaStart(){if(!evaCanStart())return toast(R&&R.crew&&!R.crew.length?'There is nobody on board to get out':'Land first, then get out');
  const t=S.t,q=rel(R,t),b=q.b,B=BODIES[b],cp=evaFromRel(b,q.dx,q.dy,q.dz||0,t),r=Math.hypot(...cp),u=cp.map(x=>x/r);
  let e1=[-u[1],u[0],0];if(Math.hypot(...e1)<1e-6)e1=[1,0,0];const l=Math.hypot(...e1);e1=e1.map(x=>x/l);
  const w=Math.max(...R.parts.map(p=>PT[p].w||2.4),2.4),off=w/2+2.2,p=cp.map((x,i)=>x+e1[i]*off),rr0=Math.hypot(...p),g=evaGround(b,p,t);
  Object.assign(EVA,{on:true,r:R,b,p:p.map(x=>x/rr0*(g+0.02)),v:[0,0,0],face:e1.map(x=>-x),fuel:1,grounded:true,phase:0,who:(R.crew[0]&&(typeof R.crew[0]==='string'?R.crew[0]:R.crew[0].nm))||'The astronaut',lastT:performance.now(),jet:false});
  EVA.camSave={mode:GL.mode,dist:GL.dist,pitch:GL.pitch};GL.mode='chase';GL.dist=9;GL.pitch=0.28;
  if(EVA.mesh)EVA.mesh.visible=true;evaUI();ev&&ev('eva');chEv('eva',{b});
  toast(`${EVA.who} climbs out onto ${B.nm}. W A S D (or arrows) to walk, Shift to run, Space to jump${evaCanJet(b)?', J for the jetpack':''}. F plants a flag, Q takes a sample, E climbs back in (from anywhere: they jet back to the craft).`,9000)}
function evaBoard(){if(!EVA.on||EVA.ret)return;const d=evaDistToCraft();if(d>evaReach()){if(d>4000||!GL.ok){ev&&ev('evahome');chEv('evahome',{d});return evaIn(` (a rover picked ${EVA.who} up ${Math.round(d)} m away)`)}
  EVA.ret={s:0,t0:performance.now(),dur:Math.min(3.2,0.9+d/60),from:EVA.p.slice(),d,h:Math.min(40,2+d*0.25)};toast(`${EVA.who} jets back to the craft (${Math.round(d)} m)`);return}evaIn('')}
function evaIn(x){EVA.on=false;EVA.ret=null;EVA.jet=false;if(EVA.mesh)EVA.mesh.visible=false;if(EVA.camSave)Object.assign(GL,EVA.camSave);evaUI();toast(EVA.who+' is back on board'+x)}
// the trip home: a smooth hop along the ground to the hatch, from any distance
function evaRetTick(dt){const q=rel(R,S.t),cp=evaFromRel(EVA.b,q.dx,q.dy,q.dz||0,S.t),R0=EVA.ret,f=R0.from;R0.s=Math.min(1,(performance.now()-R0.t0)/1000/R0.dur);const k=R0.s*R0.s*(3-2*R0.s);
  const p=f.map((x,i)=>x+(cp[i]-x)*k),r=Math.hypot(...p),u=p.map(x=>x/r),gr=evaGround(EVA.b,p,S.t)+Math.sin(Math.PI*R0.s)*R0.h;EVA.p=u.map(x=>x*gr);
  const dv=cp.map((x,i)=>x-f[i]),dn=dv[0]*u[0]+dv[1]*u[1]+dv[2]*u[2],fw=dv.map((x,i)=>x-dn*u[i]),fl=Math.hypot(...fw);if(fl>1e-6)EVA.face=fw.map(x=>x/fl);
  EVA.v=[0,0,0];EVA.grounded=false;EVA.jet=R0.s<0.85;EVA.speed=0;const wp=evaToWorld(EVA.b,EVA.p,S.t);EVA.wx=wp[0];EVA.wy=wp[1];EVA.wz=wp[2];evaHud();
  if(R0.s>=1){ev&&ev('evahome');chEv('evahome',{d:R0.d});evaIn(' after a '+Math.round(R0.d)+' m trip')}}
function evaReach(){const w=R?Math.max(...R.parts.map(p=>PT[p].w||2.4),2.4):3;return w/2+4.5}
function evaDistToCraft(){if(!R)return 1e9;const t=S.t,q=rel(R,t),cp=evaFromRel(EVA.b,q.dx,q.dy,q.dz||0,t),r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),d=cp.map((x,i)=>x-EVA.p[i]),dn=d[0]*u[0]+d[1]*u[1]+d[2]*u[2];return Math.hypot(...d.map((x,i)=>x-dn*u[i]))}
function evaFlag(){if(!EVA.on)return;const r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),p=EVA.p.map((x,i)=>x+EVA.face[i]*1.2);EVA.flags.push({b:EVA.b,p,u,mesh:null});chEv('flag',{b:EVA.b});ev&&ev('flag');toast(`${EVA.who} plants a flag on ${BODIES[EVA.b].nm}`)}
function evaSample(){if(!EVA.on)return;if(typeof runExp==='function'){runExp('sample')}else toast('Sample taken')}
// the astronaut: white suit, gold visor, backpack with jetpack nozzles, arms and legs that swing as they walk
function evaBuildMesh(){const g=new THREE.Group(),E=GL.env?{envMap:GL.env,envMapIntensity:0.6}:{},M=(c,r,m,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m||0},E,o||{})),
  suit=M(0xf3f3f0,0.82),seam=M(0xd8d8d2,0.85),dark=M(0x3c4049,0.5,0.6),metal=M(0xc7ccd4,0.28,0.9),stripe=M(0xe0552a,0.6),glove=M(0xe9e9e4,0.7),boot=M(0x9ea3aa,0.8,0.2),
  visor=M(0xd9a441,0.08,1,{envMapIntensity:1.4}),bubble=new THREE.MeshPhysicalMaterial(Object.assign({color:0xffffff,roughness:0.02,metalness:0,transmission:0,transparent:true,opacity:0.18,clearcoat:1},E)),
  add=(par,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);par.add(o);return o};
  // torso: rounded, a bit wider at the chest, with a waist bearing, chest controls and a neck ring
  const tor=lathe([[0.17,0.9],[0.23,0.95],[0.25,1.05],[0.28,1.22],[0.3,1.36],[0.27,1.47],[0.17,1.53],[0.11,1.55]],suit,24);tor.scale.z=0.82;g.add(tor);
  const waist=add(g,new THREE.TorusGeometry(0.225,0.03,8,24),metal,0,0.95,0);waist.rotation.x=Math.PI/2;waist.scale.y=0.82;
  const brief=add(g,new THREE.SphereGeometry(0.235,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2.4),seam,0,0.95,0);brief.scale.set(1,0.65,0.85);
  const neck=add(g,new THREE.TorusGeometry(0.13,0.028,8,24),metal,0,1.55,0);neck.rotation.x=Math.PI/2;
  const box=add(g,new THREE.BoxGeometry(0.28,0.15,0.09),seam,0,1.24,0.24);box.rotation.x=-0.12;
  [[0xff4d3a,-0.08],[0x4fb3ff,-0.02],[0x7be37b,0.04],[0xffd54a,0.1]].forEach(([c,x])=>add(g,new THREE.CylinderGeometry(0.016,0.016,0.02,10),new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0.6}),x,1.27,0.29).rotation.x=Math.PI/2);
  const flag=add(g,new THREE.BoxGeometry(0.01,0.07,0.1),stripe,-0.3,1.38,0.02);flag.rotation.z=0.15;
  // helmet: white shell, gold sun visor, clear bubble and two lamps
  const hg=new THREE.Group();hg.position.y=1.7;hg.name='head';g.add(hg);add(hg,new THREE.SphereGeometry(0.205,28,20),suit);
  const vs=add(hg,new THREE.SphereGeometry(0.19,28,20,-1.05,2.1,0.6,1.3),visor,0,-0.005,0.035);vs.rotation.y=Math.PI/2;
  add(hg,new THREE.SphereGeometry(0.215,28,20,-1.2,2.4,0.45,1.6),bubble,0,0,0.02).rotation.y=Math.PI/2;
  for(const x of [-0.17,0.17]){const l=add(hg,new THREE.CylinderGeometry(0.035,0.035,0.08,12),dark,x,0.08,0.06);l.rotation.x=Math.PI/2;add(hg,new THREE.CircleGeometry(0.03,12),new THREE.MeshBasicMaterial({color:0xfff6d8}),x,0.08,0.101)}
  const rim=add(hg,new THREE.TorusGeometry(0.2,0.015,8,32,Math.PI),seam,0,0.02,0.02);rim.rotation.set(0,0,Math.PI/2);rim.rotation.y=Math.PI/2;
  // life-support backpack with side tanks and jetpack nozzles
  const pk=add(g,new THREE.BoxGeometry(0.46,0.6,0.24),suit,0,1.2,-0.27);add(g,new THREE.BoxGeometry(0.42,0.16,0.22),seam,0,1.55,-0.27);
  for(const x of [-0.25,0.25])add(g,new THREE.CylinderGeometry(0.05,0.05,0.5,12),metal,x,1.18,-0.27);
  for(const x of [-0.13,0.13])add(g,new THREE.CylinderGeometry(0.045,0.07,0.12,12),dark,x,0.85,-0.27);
  for(let i=0;i<3;i++)add(g,new THREE.BoxGeometry(0.47,0.012,0.245),dark,0,1.0+i*0.18,-0.27);
  const jf=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.6,12,1,true),new THREE.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:0.8,blending:THREE.AdditiveBlending,depthWrite:false}));jf.rotation.x=Math.PI;jf.position.set(0,0.5,-0.27);jf.name='jet';jf.visible=false;g.add(jf);
  // arms and legs have two parts each (shoulder->elbow->glove, hip->knee->boot) so they can bend
  const seg=(par,len,r0,r1,m)=>{const o=add(par,new THREE.CylinderGeometry(r0,r1,len,14),m,0,-len/2,0);for(let k=1;k<3;k++)add(par,new THREE.TorusGeometry((r0+r1)/2*1.02,0.008,6,16),seam,0,-len*k/3,0).rotation.x=Math.PI/2;return o};
  const arm=(sx,nm)=>{const a=new THREE.Group();a.position.set(sx*0.33,1.44,0);a.name=nm;g.add(a);add(a,new THREE.SphereGeometry(0.105,16,12),suit);seg(a,0.29,0.085,0.075,suit);
    if(sx<0)add(a,new THREE.CylinderGeometry(0.083,0.083,0.05,14),stripe,0,-0.12,0);
    const el=new THREE.Group();el.position.y=-0.29;el.name=nm.replace('arm','elbow');a.add(el);add(el,new THREE.SphereGeometry(0.075,12,10),seam);seg(el,0.26,0.072,0.062,suit);
    add(el,new THREE.CylinderGeometry(0.07,0.07,0.04,14),metal,0,-0.26,0);const gl=add(el,new THREE.SphereGeometry(0.065,12,10),glove,0,-0.32,0.01);gl.scale.set(0.8,1.15,1);add(el,new THREE.BoxGeometry(0.06,0.05,0.04),glove,sx*0.02,-0.3,0.06);return a};
  const leg=(sx,nm)=>{const a=new THREE.Group();a.position.set(sx*0.12,0.92,0);a.name=nm;g.add(a);seg(a,0.44,0.115,0.095,suit);
    const kn=new THREE.Group();kn.position.y=-0.44;kn.name=nm.replace('leg','knee');a.add(kn);add(kn,new THREE.SphereGeometry(0.098,14,10),seam);seg(kn,0.36,0.092,0.085,suit);
    add(kn,new THREE.CylinderGeometry(0.095,0.095,0.04,14),stripe,0,-0.08,0);add(kn,new THREE.CylinderGeometry(0.09,0.1,0.06,14),metal,0,-0.36,0);
    const bt=add(kn,new THREE.BoxGeometry(0.17,0.1,0.3),boot,0,-0.43,0.05);const sole=add(kn,new THREE.BoxGeometry(0.18,0.03,0.31),dark,0,-0.48,0.05);const toe=add(kn,new THREE.CylinderGeometry(0.085,0.085,0.17,12,1,false,0,Math.PI),boot,0,-0.43,0.2);toe.rotation.z=Math.PI/2;toe.scale.set(1,1,0.6);return a};
  arm(-1,'armL');arm(1,'armR');leg(-1,'legL');leg(1,'legR');
  g.traverse(o=>{if(o.isMesh&&o.name!=='jet'&&o.material!==bubble)o.castShadow=true});return g}
function evaFlagMesh(){const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,2.4,8),new THREE.MeshStandardMaterial({color:0xd8dce2,roughness:0.3,metalness:0.8}));pole.position.y=1.2;g.add(pole);
  const c=document.createElement('canvas');c.width=192;c.height=128;const x=c.getContext('2d');x.fillStyle='#1f4f9e';x.fillRect(0,0,192,128);x.fillStyle='#e0552a';x.fillRect(0,46,192,36);x.fillStyle='#ffd23a';x.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,rr=i%2?9:22;x.lineTo(40+Math.cos(a)*rr,64+Math.sin(a)*rr)}x.fill();
  const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const cl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.72),new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:0.8}));cl.position.set(0.56,2.0,0);g.add(cl);const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,1.12,6),pole.material);bar.rotation.z=Math.PI/2;bar.position.set(0.56,2.37,0);g.add(bar);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
// called every frame (real time, so walking feels the same at any time warp)
function evaTick(){if(!EVA.on)return;if(!R||R.dead||R.landed<0||R!==EVA.r){EVA.on=false;if(EVA.mesh)EVA.mesh.visible=false;evaUI();return}
  const now=performance.now(),dt=Math.min(0.05,(now-EVA.lastT)/1000);EVA.lastT=now;if(S.paused||dt<=0)return;if(EVA.ret)return evaRetTick(dt);const t=S.t,b=EVA.b,B=BODIES[b],r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),g=B.mu/(r*r),K=EVA.keys;
  // walking directions from the camera: forward is where the camera looks, along the ground
  let fw=[0,0,0],rt=[0,0,0];if(GL.camFwd){const [c,s]=evaRot(b,t),f=GL.camFwd,rr=GL.camRight;fw=[c*f[0]+s*f[1],-s*f[0]+c*f[1],f[2]];rt=[c*rr[0]+s*rr[1],-s*rr[0]+c*rr[1],rr[2]]}
  const flat=v=>{const d=v[0]*u[0]+v[1]*u[1]+v[2]*u[2],w=v.map((x,i)=>x-d*u[i]),l=Math.hypot(...w)||1;return w.map(x=>x/l)};fw=flat(fw);rt=flat(rt);
  const ix=(K.has('d')||K.has('arrowright')||K.has('pad-r')?1:0)-(K.has('a')||K.has('arrowleft')||K.has('pad-l')?1:0),iy=(K.has('w')||K.has('arrowup')||K.has('pad-u')?1:0)-(K.has('s')||K.has('arrowdown')||K.has('pad-d')?1:0);
  let want=[0,0,0];if(ix||iy){const l=Math.hypot(ix,iy);want=fw.map((x,i)=>(x*iy+rt[i]*ix)/l);EVA.face=want.slice()}
  const low=g<4,run=K.has('shift'),spd=(low?(run?3.2:2):(run?4:1.5))*(EVA.grounded?1:0);const vr=EVA.v[0]*u[0]+EVA.v[1]*u[1]+EVA.v[2]*u[2];
  const jetOn=evaCanJet(b)&&(K.has('j')||K.has('pad-jet'))&&EVA.fuel>0;EVA.jet=jetOn;
  if(EVA.grounded){const vh=EVA.v.map((x,i)=>x-vr*u[i]),k=Math.min(1,dt*(low?40:8));for(let i=0;i<3;i++)EVA.v[i]=vh[i]+(want[i]*spd-vh[i])*k;
    if((K.has(' ')||K.has('pad-jump'))&&!EVA.jumpHeld){const jv=low?2.4:3.0;for(let i=0;i<3;i++)EVA.v[i]+=u[i]*jv;EVA.grounded=false;EVA.jumpHeld=true}
    else if(low&&(ix||iy)){for(let i=0;i<3;i++)EVA.v[i]+=u[i]*0.7;EVA.grounded=false} // the bouncy low-gravity hop}
  }else{const ac=jetOn?4*((K.has('shift')||K.has('Shift'))?1.8:1):0.25;for(let i=0;i<3;i++)EVA.v[i]+=want[i]*ac*dt}
  if(!(K.has(' ')||K.has('pad-jump')))EVA.jumpHeld=false;
  if(jetOn){const up=g+4*((K.has('shift')||K.has('Shift'))?1.8:1);for(let i=0;i<3;i++)EVA.v[i]+=u[i]*up*dt;EVA.fuel=Math.max(0,EVA.fuel-dt/40);EVA.grounded=false;if(EVA.fuel<=0)toast('The jetpack is empty. Climb back in to refill it.')}
  for(let i=0;i<3;i++){EVA.v[i]-=u[i]*g*dt;EVA.p[i]+=EVA.v[i]*dt}
  // air slows you a little on worlds with air
  if(B.atm){const k=Math.exp(-dt*0.15*(B.rho0||1));for(let i=0;i<3;i++)EVA.v[i]*=k}
  const r2=Math.hypot(...EVA.p),gr=evaGround(b,EVA.p,t);if(r2<=gr){const u2=EVA.p.map(x=>x/r2),vn=EVA.v[0]*u2[0]+EVA.v[1]*u2[1]+EVA.v[2]*u2[2];if(vn<-7&&now-EVA.msgT>3000){EVA.msgT=now;toast('Ouch! That was a hard landing')}if(vn<0)for(let i=0;i<3;i++)EVA.v[i]-=vn*u2[i];for(let i=0;i<3;i++)EVA.p[i]=u2[i]*gr;EVA.grounded=true}
  else if(r2>gr+0.05)EVA.grounded=false;
  // when you are near the craft, the jetpack refills
  if(EVA.grounded&&evaDistToCraft()<evaReach())EVA.fuel=Math.min(1,EVA.fuel+dt/8);
  const hs=Math.hypot(...EVA.v.map((x,i)=>x-(EVA.v[0]*u[0]+EVA.v[1]*u[1]+EVA.v[2]*u[2])*u[i]));EVA.phase+=hs*dt*3.2;EVA.speed=hs;
  const wp=evaToWorld(b,EVA.p,t);EVA.wx=wp[0];EVA.wy=wp[1];EVA.wz=wp[2];evaHud()}
// draw the astronaut and the flags
function evaRender(P){if(!GL.ok)return;if(!EVA.mesh&&EVA.on){EVA.mesh=evaBuildMesh();GL.scene.add(EVA.mesh)}
  const t=S.t,orient=(obj,b,p,u,fwd)=>{const w=evaToWorld(b,p,t),uw=evaVecToWorld(b,u,t),fw=evaVecToWorld(b,fwd,t);obj.position.copy(P(w[0],w[1],w[2]));const U=V3(uw[0],uw[2],uw[1]).normalize(),F0=V3(fw[0],fw[2],fw[1]),F=F0.sub(U.clone().multiplyScalar(F0.dot(U))).normalize(),X=new THREE.Vector3().crossVectors(U,F).normalize();
    const M=new THREE.Matrix4().makeBasis(X,U,F);obj.quaternion.setFromRotationMatrix(M)};
  if(EVA.mesh){EVA.mesh.visible=EVA.on;if(EVA.on){const r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r);orient(EVA.mesh,EVA.b,EVA.p,u,EVA.face);const sw=EVA.grounded?Math.sin(EVA.phase)*Math.min(0.7,EVA.speed*0.35):0.25;
      const L=n=>EVA.mesh.getObjectByName(n);L('legL').rotation.x=sw;L('legR').rotation.x=-sw;L('armL').rotation.x=-sw*0.8;L('armR').rotation.x=sw*0.8;const am=EVA.grounded?Math.min(0.7,EVA.speed*0.35):0,kb=ph=>EVA.grounded?0.06+Math.max(0,Math.sin(EVA.phase+ph))*am*1.5:0.55,K=L('kneeL');if(K){K.rotation.x=kb(1.3);L('kneeR').rotation.x=kb(1.3+Math.PI);L('elbowL').rotation.x=-0.3-Math.max(0,sw)*0.5;L('elbowR').rotation.x=-0.3-Math.max(0,-sw)*0.5;if(!EVA.grounded){L('legL').rotation.x=-0.35;L('legR').rotation.x=-0.2}const hd=L('head');if(hd)hd.rotation.x=EVA.grounded?Math.sin(EVA.phase*2)*am*0.04:0.1}const j=L('jet');j.visible=EVA.jet;if(EVA.jet)j.scale.set(1,0.8+Math.random()*0.5,1)}}
  for(const f of EVA.flags){if(!f.mesh){f.mesh=evaFlagMesh();GL.scene.add(f.mesh)}const near=Math.hypot(...evaToWorld(f.b,f.p,t).map((x,i)=>x-[GL.focus[0],GL.focus[1],GL.fz||0][i]))<3000;f.mesh.visible=near&&GL.mode!=='map';if(f.mesh.visible){let e=[-f.u[1],f.u[0],0];if(Math.hypot(...e)<1e-6)e=[1,0,0];orient(f.mesh,f.b,f.p,f.u,e)}}}
// on-screen buttons and a small status line
function evaUI(){let box=document.getElementById('evaBox');if(!box){box=document.createElement('div');box.id='evaBox';box.innerHTML=`<style>
#evaOut{position:fixed;left:50%;bottom:122px;transform:translateX(-50%);z-index:60;padding:12px 26px;border-radius:999px;border:2px solid #b9e3ff;background:linear-gradient(180deg,#3aa0ff,#1f6fd1);color:#fff;font:700 17px "Oxanium",system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:0 8px 24px rgba(31,111,209,.5)}
#evaPanel{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;max-width:calc(100vw - 32px)}
#evaPanel .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;pointer-events:auto}#evaPanel button{font:600 13px "IBM Plex Sans",system-ui,sans-serif;padding:9px 13px;border-radius:10px;border:1px solid #3a4560;background:rgba(16,21,33,.92);color:#e8ecf4;cursor:pointer;touch-action:none;user-select:none}
#evaPanel button.hot{background:#1f6fd1;border-color:#8fc6ff}#evaStat{font:500 12px "IBM Plex Mono",monospace;color:#e8ecf4;background:rgba(16,21,33,.85);border:1px solid #3a4560;border-radius:8px;padding:5px 10px}
#evaPad{display:none}@media (pointer:coarse),(max-width:700px){#evaPad{display:grid;grid-template-columns:repeat(3,46px);gap:4px;pointer-events:auto}#evaPanel{bottom:100px}#evaOut{bottom:110px}}#evaPad button{padding:10px 0}
</style><button id="evaOut" type="button" hidden>GET OUT</button><div id="evaPanel" hidden><div id="evaStat"></div><div id="evaPad"><span></span><button data-k="pad-u">Fwd</button><span></span><button data-k="pad-l">Left</button><button data-k="pad-d">Back</button><button data-k="pad-r">Right</button></div>
<div class="row"><button data-k="pad-jump">Jump</button><button data-k="pad-jet" id="evaJetB">Jetpack</button><button id="evaFlagB" type="button">Plant flag (F)</button><button id="evaSampB" type="button">Take sample (Q)</button><button id="evaInB" class="hot" type="button">Climb in (E) from anywhere</button></div></div>`;document.body.appendChild(box);
    $('evaOut').onclick=evaStart;$('evaInB').onclick=evaBoard;$('evaFlagB').onclick=evaFlag;$('evaSampB').onclick=evaSample;
    box.querySelectorAll('[data-k]').forEach(bt=>{const k=bt.dataset.k,on=e=>{e.preventDefault();EVA.keys.add(k)},off=()=>EVA.keys.delete(k);bt.addEventListener('pointerdown',on);bt.addEventListener('pointerup',off);bt.addEventListener('pointerleave',off);bt.addEventListener('pointercancel',off)})}
  $('evaPanel').hidden=!EVA.on;$('evaJetB').hidden=!(EVA.on&&evaCanJet(EVA.b))}
function evaHud(){const st=$('evaStat');if(!st)return;if(EVA.ret){st.textContent=`${EVA.who} heading back to the craft...`;return}const d=evaDistToCraft(),jet=evaCanJet(EVA.b)?` · jetpack ${Math.round(EVA.fuel*100)}%`:'';st.textContent=`${EVA.who} on ${BODIES[EVA.b].nm} · ${d<evaReach()?'next to the craft':Math.round(d)+' m from the craft'}${jet}`}
// keys go to the astronaut (not the rocket) while they are outside
addEventListener('keydown',e=>{const tg=e.target.tagName;if(tg==='INPUT'||tg==='SELECT'||tg==='TEXTAREA')return;const k=e.key.toLowerCase();
  if(!EVA.on){if(k==='g'&&evaCanStart()&&typeof MODE!=='undefined'&&MODE==='flight'){e.preventDefault();e.stopImmediatePropagation();evaStart()}return}
  if(k==='e'){evaBoard()}else if(k==='f'){if(!e.repeat)evaFlag()}else if(k==='q'){if(!e.repeat)evaSample()}else EVA.keys.add(k);
  if(!['escape','m','p','tab'].includes(k)){e.preventDefault();e.stopImmediatePropagation()}},true);
addEventListener('keyup',e=>{EVA.keys.delete(e.key.toLowerCase());if(e.key==='Shift')EVA.keys.delete('shift')},true);
addEventListener('blur',()=>EVA.keys.clear());
setInterval(()=>{if(!document.getElementById('evaBox')){if(typeof $==='function'&&document.body)evaUI();else return}const o=$('evaOut');const show=!!(evaCanStart()&&typeof MODE!=='undefined'&&MODE==='flight'&&(!$('home')||$('home').hidden));if(o.hidden===show)o.hidden=!show},300);

// wings: a thin tapered, swept plate (root chord at the body, leading edge swept back toward the tail)
const WGEO={};function wingGeo(P){const key=[P.span,P.chord,P.sweep||0,P.taper||0.6].join();if(WGEO[key])return WGEO[key];const c=P.chord,b=P.span,tp=P.taper??0.6,le=Math.tan(P.sweep||0)*b,sh=new THREE.Shape();
  sh.moveTo(c/2,0);sh.lineTo(c/2-le,b);sh.lineTo(c/2-le-c*tp,b);sh.lineTo(-c/2,0);sh.closePath();const t=Math.max(0.12,c*0.045),geo=new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:true,bevelThickness:t*0.4,bevelSize:Math.min(0.08,c*0.02),bevelSegments:2});
  geo.translate(0,0,-t/2);geo.applyMatrix4(new THREE.Matrix4().set(0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1));geo.computeVertexNormals();return WGEO[key]=geo}
const WMAT={};function wingMat(k){return WMAT[k]||(WMAT[k]=(()=>{const m=mat(k).clone();m.side=THREE.DoubleSide;return m})())}
// engines under the wings: turbofans (big fan, intake lip, exhaust cone), turboprops (spinner and spinning blades), small jets
function nacelle(P,id,ax,zs,off){const G=new THREE.Group(),fan=P.jt==='fan',prop=P.jt==='prop',r=fan?(P.w||2.4)*0.48:prop?0.55*(P.w||1.2)/1.2:0.62*(P.w||1.3)/1.3,len=fan?(P.h||3.6):prop?2.6:(P.h||2.1),z=zs*(off+(fan?3.8:prop?2.4:2.6)),x=fan?1.55:prop?0.2:0.7;
  const body=new THREE.Mesh(new THREE.CylinderGeometry(r,r*(fan?0.8:0.85),len,28,1,true),mat(fan||prop?'white':'dark'));body.material=wingMat(fan||prop?'white':'dark');G.add(body);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(r*0.97,r*0.09,10,28),mat('dark'));lip.rotation.x=Math.PI/2;lip.position.y=len/2;G.add(lip);
  if(!prop){const face=new THREE.Mesh(new THREE.CircleGeometry(r*0.9,28),mat('dark'));face.rotation.x=-Math.PI/2;face.position.y=len/2-0.25;G.add(face);const hub=new THREE.Mesh(new THREE.ConeGeometry(r*0.28,r*0.5,16),mat('bell'));hub.position.y=len/2-0.05;G.add(hub);const cone=new THREE.Mesh(new THREE.ConeGeometry(r*0.4,r*1.2,16),mat('bell'));cone.rotation.x=Math.PI;cone.position.y=-len/2-r*0.45;G.add(cone)}
  else{const sp=new THREE.Mesh(new THREE.ConeGeometry(r*0.55,1.1,18),mat('dark'));sp.position.y=len/2+0.55;G.add(sp);const rot=new THREE.Group();rot.name='propR';rot.position.y=len/2+0.35;for(let k=0;k<4;k++){const bl=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.06,1.9),mat('dark'));bl.position.z=1;const a=new THREE.Group();a.rotation.y=k*Math.PI/2;bl.rotation.x=0.35;a.add(bl);rot.add(a)}G.add(rot)}
  if(fan||prop){const py=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x)+0.2,len*0.55,0.22),wingMat('white'));py.position.set(-x/2,0.2,0);G.add(py)}
  G.position.set(x,ax-(fan?0.4:0.6),z);return G}
/* ===== 3D extras: night lights, air traffic, Eastfield airfield, city lights, countdown venting, retracting gear ===== */
const F2DELTA=150000/640000;
function glowTex(){return GL._gtx||(GL._gtx=gradTex([[0,'rgba(255,255,255,1)'],[0.18,'rgba(255,255,255,.75)'],[0.5,'rgba(255,255,255,.12)'],[1,'rgba(255,255,255,0)']],64,1))}
// glowing halos that show up at night around a set of light positions
function glowPts(pos,col,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const m=new THREE.PointsMaterial({color:col,size,map:glowTex(),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true});(GL.nightMats=GL.nightMats||[]).push(m);return new THREE.Points(g,m)}
function aiPlane(col){const g=new THREE.Group(),w=new THREE.MeshStandardMaterial({color:col,roughness:0.5,metalness:0.3}),gr=new THREE.MeshStandardMaterial({color:0x9aa3ad,roughness:0.5,metalness:0.4});
  const f=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,30,16),w);f.rotation.z=Math.PI/2;g.add(f);const nose=new THREE.Mesh(new THREE.SphereGeometry(1.9,16,10,0,Math.PI*2,0,Math.PI/2),w);nose.rotation.z=-Math.PI/2;nose.position.x=15;nose.scale.set(1,1.8,1);g.add(nose);const tc=new THREE.Mesh(new THREE.ConeGeometry(1.9,7,16),w);tc.rotation.z=Math.PI/2;tc.position.x=-18.5;g.add(tc);
  const wg=new THREE.Mesh(new THREE.BoxGeometry(6,0.4,34),gr);wg.position.set(1,-0.8,0);g.add(wg);const hs=new THREE.Mesh(new THREE.BoxGeometry(3,0.3,11),gr);hs.position.set(-19,0.6,0);g.add(hs);const vs=new THREE.Mesh(new THREE.BoxGeometry(4.5,6,0.4),w);vs.position.set(-19,3.4,0);g.add(vs);
  for(const z of [-7,7]){const n=new THREE.Mesh(new THREE.CylinderGeometry(0.9,0.9,4,12),gr);n.rotation.z=Math.PI/2;n.position.set(3,-1.9,z);g.add(n)}
  const bc=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff3030,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));bc.scale.setScalar(5);bc.position.set(-2,2.2,0);bc.name='beacon';g.add(bc);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function fs3Site(site,onCurve,rM,T,lights){
  // runway and building lights glow at night
  for(const im of lights){const pos=[],M=new THREE.Matrix4(),v=new THREE.Vector3();for(let i=0;i<im.count;i++){im.getMatrixAt(i,M);v.setFromMatrixPosition(M);pos.push(v.x,v.y+0.4,v.z)}site.add(glowPts(pos,im.material.color.getHex(),9))}
  // floodlights around the pad, and a lamp that lights the rocket at night
  {const fp=[],pole=new THREE.MeshStandardMaterial({color:0x777d86,roughness:0.6,metalness:0.5});for(const [x,z] of [[-60,-60],[60,-60],[-60,60],[60,60]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.6,38,8),pole);p.position.set(x,19,z);site.add(p);fp.push(x,39,z)}site.add(glowPts(fp,0xfff2d0,40));GL.padLamp=new THREE.PointLight(0xfff0d0,0,420,1.2);GL.padLamp.position.set(0,45,-30);site.add(GL.padLamp)}
  // windows of the hangar and control tower light up
  site.add(glowPts([1380,8,145,1400,8,145,1420,8,145,1365,6,145,1435,6,145],0xffd9a0,14));
  // a second, parallel runway for air traffic, south of the main one
  for(let c0=900;c0<3300;c0+=150)onCurve(new THREE.Mesh(new THREE.BoxGeometry(152,0.35,30),rM.mid),c0+75,-150,-0.15);{const p2=[];for(let x=900;x<=3300;x+=60)for(const z of [-165,-135])p2.push(x,-x*x/(2*T.R)+0.8,z);site.add(glowPts(p2,0xfff6d8,8))}
  GL.traffic=[{g:aiPlane(0xf2f3f5),kind:'dep',off:0},{g:aiPlane(0xdfe8f2),kind:'arr',off:105},{g:aiPlane(0xf5efe6),kind:'dep',off:150}];for(const a of GL.traffic){a.g.visible=false;site.add(a.g)}
  // Eastfield: a second airfield 150 km east, for cargo runs
  GL.fields=[];for(const FD of FIELDS){const L2=FD.len/2,f2=new THREE.Group(),qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-FD.d/640000);f2.quaternion.copy(qy).multiply(site.quaternion);f2.position.copy(site.position).applyQuaternion(qy);GL.terra.add(f2);GL.fields.push(f2);if(FD.nm==='Eastfield')GL.field2=f2;
    const oc=(o,x,z,y)=>{o.position.set(x,-x*x/(2*T.R)+(y||0),z);o.rotation.z=-x/T.R;o.traverse(m=>{if(m.isMesh){m.receiveShadow=true;m.castShadow=true}});f2.add(o);return o};
    const gG=new THREE.CircleGeometry(Math.max(1600,L2+1100),96);{const pa=gG.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);pa.setZ(i,-(x*x+y*y)/(2*T.R)-0.3)}gG.computeVertexNormals()}const gm=new THREE.Mesh(gG,new THREE.MeshStandardMaterial({color:FD.gc,roughness:1}));gm.rotation.x=-Math.PI/2;gm.receiveShadow=true;f2.add(gm);
    for(let c0=-L2;c0<L2-1;c0+=150){const k=c0===-L2?'start':c0===L2-150?'end':(c0===-L2+150||c0===L2-300)?'td':'mid';oc(new THREE.Mesh(new THREE.BoxGeometry(152,0.4,46),rM[k]),c0+75,0,-0.15)}
    const lp=[];for(let x=-L2;x<=L2;x+=50)for(const z of [-24.5,24.5])lp.push(x,-x*x/(2*T.R)+0.6,z);const lm=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lp,3)),new THREE.PointsMaterial({color:0xfff6d8,size:0.9}));f2.add(lm);f2.add(glowPts(lp,0xfff6d8,9));
    const wall=new THREE.MeshStandardMaterial({color:0xb8a98e,roughness:0.8}),roof=new THREE.MeshStandardMaterial({color:0x6e7682,roughness:0.5,metalness:0.5});const hg=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(60,12,40),wall);b.position.y=6;hg.add(b);const r=new THREE.Mesh(new THREE.BoxGeometry(62,1,42),roof);r.position.y=12.5;hg.add(r);oc(hg,-300,120,0);
    const tw=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(2.5,3,22,12),wall);sh.position.y=11;tw.add(sh);const cab=new THREE.Mesh(new THREE.CylinderGeometry(5,4,4,12),new THREE.MeshStandardMaterial({color:0x7fc8ff,roughness:0.1,metalness:0.4,emissive:0x0a2030}));cab.position.y=24;tw.add(cab);oc(tw,200,110,0);
    const sign=document.createElement('canvas');sign.width=512;sign.height=96;{const g2=sign.getContext('2d');g2.fillStyle='#1d3b5c';g2.fillRect(0,0,512,96);g2.fillStyle='#fff';g2.font='bold 60px system-ui';g2.textAlign='center';g2.fillText(FD.nm.toUpperCase(),256,70)}const sm=new THREE.Mesh(new THREE.PlaneGeometry(40,7.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sign)}));sm.position.set(-300,16,99.5);sm.rotation.y=Math.PI;f2.add(sm);f2.add(glowPts([-300,8,99,-320,8,99,-280,8,99],0xffd9a0,14))}
  fs3City()}
// city lights on Terra's night side (only seen from high up)
function fs3City(){const pos=[];let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const R0=BODIES[0].R*1.0008;
  for(let i=0;i<60000&&pos.length<3*9000;i++){const u=rnd()*2-1,a=rnd()*6.283,s=Math.sqrt(1-u*u),x=Math.cos(a)*s,y=u,z=Math.sin(a)*s;if(Math.abs(y)>0.72)continue;const c=terraAt(x,y,z);if(!c[3])continue;const dense=vnoise(x*9+3,y*9,z*9-5);if(dense<0.58&&rnd()>0.06)continue;const k=1+rnd()*0.0004;pos.push(x*R0*k,y*R0*k,z*R0*k)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const m=new THREE.ShaderMaterial({uniforms:{sunW:{value:new THREE.Vector3(1,0,0)},op:{value:1},px:{value:2}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'uniform vec3 sunW;uniform float px;varying float vN;void main(){vec3 n=normalize((modelMatrix*vec4(position,0.0)).xyz);vN=dot(n,sunW);gl_PointSize=px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform float op;varying float vN;void main(){vec2 c=gl_PointCoord-0.5;float d=1.0-smoothstep(0.1,0.5,length(c));float a=smoothstep(0.06,-0.12,vN)*op*d;gl_FragColor=vec4(1.0,0.78,0.45,a);}'});
  GL.city=new THREE.Points(g,m);GL.city.frustumCulled=false;GL.terra.add(GL.city)}
// day and night near Terra: real sun angle (shifted so the first launch of the day is in the morning)
function dayNight(t,fx,fy,U,sunP){if(!GL.hemi)return 1;const tp=bodyPos(0,t);if(GL.sunOff==null){const s0=bodyPos(SUN,0),t0=bodyPos(0,0);GL.sunOff=(-Math.PI/2+1.13)-Math.atan2(s0[1]-t0[1],s0[0]-t0[0])}
  const sa=Math.atan2(sunP[1]-tp[1],sunP[0]-tp[0])+GL.sunOff,sw=new THREE.Vector3(Math.cos(sa),0,Math.sin(sa));GL.sunTrue=sw;if(GL.city){GL.city.material.uniforms.sunW.value.copy(sw);const ca=GL.cam?Math.hypot(fx+GL.cam.position.x-tp[0],fy+GL.cam.position.z-tp[1],GL.cam.position.y)-BODIES[0].R:1e6;GL.city.material.uniforms.op.value=clamp((ca-25000)/60000,0,1);GL.city.material.uniforms.px.value=Math.min(2,devicePixelRatio||1)*1.6}
  const near=Math.hypot(fx-tp[0],fy-tp[1])<BODIES[0].R+90000&&GL.mode!=='map';let day=1;if(near){const el=sw.dot(U);day=clamp((el+0.1)/0.2,0,1);day=day*day*(3-2*day)}GL.day=day;const nt=1-day;
  GL.sun.intensity=2.6*(0.025+0.975*day);GL.hemi.intensity=0.32*(0.18+0.82*day);const tw=near?clamp(1-Math.abs(sw.dot(U)-0.05)/0.25,0,1):0;GL.sun.color.setRGB(1,0.95-0.35*tw,0.88-0.5*tw);
  for(const m of GL.nightMats||[])m.opacity=clamp(nt*1.3,0,1);if(GL.padLamp)GL.padLamp.intensity=nt*1.3;return 0.03+0.97*day}
// every frame: traffic, retracting gear, tower arms, venting during the countdown
function fs3Frame(t,fx,fy){
  if(R&&!R.dead&&GL.meshes){const m=GL.meshes.get(R);if(m){const up=!!R.gearUp;if(m.userData._gu!==up){m.userData._gu=up;m.traverse(o=>{if(o.name==='gearM')o.visible=!up})}}}
  if(GL.tarms){const sw=typeof armSwing==='function'?armSwing():0;GL.armA=GL.armA==null?sw:GL.armA+(sw-GL.armA)*0.08;for(const a of GL.tarms)a.rotation.y=GL.armA*1.45}
  if(typeof CD!=='undefined'&&CD.on&&R&&!S.paused&&GL.smoke&&S.t-CD.t0>1.5&&Math.random()<0.5){const q=rel(R,S.t),ra=rotAng(q.b,S.t),c=Math.cos(-ra),sn=Math.sin(-ra),L=rocketLen(R.parts),f=Math.random(),ex=q.dx+Math.cos(R.a)*(f-0.45)*L*0.8,ey=q.dy+Math.sin(R.a)*(f-0.45)*L*0.8,s=GL.smoke.find(s=>s.age>=1);if(s){const side=Math.random()<0.5?-1:1,tx=-Math.sin(R.a-ra),ty=Math.cos(R.a-ra),w=Math.max(...R.parts.map(p=>PT[p].w||0),2.4);s.age=0;s.b=q.b;s.x=ex*c-ey*sn+tx*side*w*0.5;s.y=ex*sn+ey*c+ty*side*w*0.5;s.z=(R.z||0)+(Math.random()-0.5)*w;s.vx=tx*side*3-Math.cos(R.a-ra)*2;s.vy=ty*side*3-Math.sin(R.a-ra)*2;s.vz=(Math.random()-0.5)*3;s.sz=1.6;s.grow=2.2;s.life=3;s.op=0.55;s.col=1;s.rgb=null}}
  if(GL.traffic&&GL.site.visible){const Rr=BODIES[0].R,beacon=(performance.now()%1200)<120;for(const a of GL.traffic){const ph=((t+a.off)%220+220)%220;let x,h,pitch=0,yaw=0,vis=true;
    if(a.kind==='dep'){if(ph>110)vis=false;else if(ph<34){x=1000+1.1*ph*ph;h=0;pitch=ph>30?(ph-30)/4*0.14:0}else{const s=(ph-34)*80;x=2272+s*0.993;h=s*0.12;pitch=0.14}}
    else{yaw=Math.PI;if(ph>95)vis=false;else if(ph<60){x=3200+(60-ph)*70;h=(x-3200)*0.0524;pitch=0.05}else{const tt=ph-60;x=3200-(70*tt-1.25*tt*tt);if(tt>28)x=3200-980;h=0;pitch=tt<2?0.05*(1-tt/2):0}}
    a.g.visible=vis;if(!vis)continue;a.g.position.set(x,-x*x/(2*Rr)+h+3.2,-150);a.g.rotation.set(0,yaw,pitch+(yaw?1:-1)*x/Rr);const b=a.g.getObjectByName('beacon');if(b)b.visible=beacon}}}
/* booster landing: landing zone, recovery ship, flames on returning boosters */
function blPadMesh(ship){const g=new THREE.Group();if(ship){const hull=new THREE.Mesh(new THREE.BoxGeometry(90,7,50),new THREE.MeshStandardMaterial({color:0x3b4048,roughness:0.7,metalness:0.4}));hull.position.y=-1.5;g.add(hull);for(const z of [-26,26]){const w=new THREE.Mesh(new THREE.BoxGeometry(90,4,1.5),new THREE.MeshStandardMaterial({color:0x2a2d33}));w.position.set(0,3,z);g.add(w)}}
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=ship?'#4a4f57':'#9a9da3';x.fillRect(0,0,256,256);x.strokeStyle='#ffd23a';x.lineWidth=10;x.beginPath();x.arc(128,128,100,0,7);x.stroke();x.lineWidth=18;x.beginPath();x.moveTo(70,70);x.lineTo(186,186);x.moveTo(186,70);x.lineTo(70,186);x.stroke();
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(ship?24:30,ship?24:30,0.6,48),[new THREE.MeshStandardMaterial({color:0x8a8d92}),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(c),roughness:0.8}),new THREE.MeshStandardMaterial({color:0x8a8d92})]);pad.position.y=ship?2.2:0.2;pad.receiveShadow=true;g.add(pad);
  g.add(glowPts([0,3,-30,0,3,30,-30,3,0,30,3,0],0xffd23a,10));return g}
function blShipAt(p){const qy=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-(p-PAD_A0)),g=blPadMesh(true);g.quaternion.copy(qy).multiply(GL.site.quaternion);g.position.copy(GL.site.position).applyQuaternion(qy);GL.terra.add(g);return g}
(()=>{const oF=fs3Frame;fs3Frame=(t,fx,fy)=>{oF(t,fx,fy);if(!GL.site)return;if(!GL.lz){GL.lz=blPadMesh(false);GL.lz.position.set(LZX,-LZX*LZX/(2*BODIES[0].R),0);GL.site.add(GL.lz)}
  for(const d of DEB){if(!d.bl)continue;if(d.bl.kind==='ship'&&!d.bl.shipM)d.bl.shipM=blShipAt(d.bl.tp);const m=GL.meshes&&GL.meshes.get(d);if(!m)continue;const fl=m.getObjectByName('flame');if(!fl)continue;const L=m.userData.L||rocketLen(d.parts),w=m.userData.W||3;
    if(d.burn>0&&!S.paused){const len=(4+d.burn*14)*(0.9+Math.random()*0.2),wid=w*0.4;fl.visible=true;fl.scale.set(wid,len,wid);fl.rotation.set(Math.PI,0,0);fl.position.set(0,-L/2-len/2,0);fl.material.opacity=0.9;const fg=m.getObjectByName('fglow');if(fg){fg.visible=true;fg.position.y=-L/2-w*0.4;fg.scale.setScalar(w*3)}}else{fl.visible=false;const fg=m.getObjectByName('fglow');if(fg)fg.visible=false}}}})();
