/* Aileron: an open-world flight simulator. Everything (world, airports, aircraft) is generated in code. */
(()=>{'use strict';
if(THREE.ColorManagement)THREE.ColorManagement.legacyMode=false;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,DEG=Math.PI/180,RAD=180/Math.PI,G0=9.81,KT=1.94384,FT=3.28084;
const smooth=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
const wrap180=a=>((a%360)+540)%360-180,wrap360=a=>((a%360)+360)%360;
const V3=THREE.Vector3,Q4=THREE.Quaternion;
// ---------- saved settings and stars ----------
const STORE='aileron_v1';let SAVE={};try{SAVE=JSON.parse(localStorage.getItem(STORE)||'{}')||{}}catch(e){SAVE={}}
const persist=()=>{try{localStorage.setItem(STORE,JSON.stringify(SAVE))}catch(e){}};
SAVE.stars=SAVE.stars||{};SAVE.set=Object.assign({metric:false,easy:true,quality:'high',vol:0.6,yoke:false,callouts:true},SAVE.set||{});
SAVE.free=Object.assign({ac:'wren',apt:'HBF',start:'rwy',hour:10,wx:'few',wind:6,wdir:240},SAVE.free||{});
// ---------- noise ----------
function hsh(x,z){let h=(Math.imul(x|0,374761393)+Math.imul(z|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function vn(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf),a=hsh(xi,zi),b=hsh(xi+1,zi),c=hsh(xi,zi+1),d=hsh(xi+1,zi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z,o){let s=0,a=0.5,f=1,n=0;for(let i=0;i<o;i++){s+=a*vn(x*f+i*17.3,z*f-i*9.1);n+=a;a*=0.5;f*=2.03}return s/n}
function ridged(x,z,o){let s=0,a=0.5,f=1,n=0;for(let i=0;i<o;i++){const v=1-Math.abs(vn(x*f+i*31.7,z*f+i*5.3)*2-1);s+=a*v*v;n+=a;a*=0.5;f*=2.1}return s/n}
// ---------- the world: islands, hills, mountain ranges and sea ----------
const AP_SEEDS=[['Harbor Field','HBF',0,0,1800,90,1,'home'],['Northgate International','NGI',16,-22,3200,40,1,'intl'],['Bayview','BAY',-21,-11,2400,130,1,''],['Pinecrest','PNC',-8,15,1200,20,0,''],['Redrock Mesa','RDM',23,11,1500,70,0,'mtn'],
 ['Cliffside Strip','CLF',-31,9,650,160,0,'short'],['Glacier Pass','GLP',7,-33,1100,100,0,'mtn'],['Lakeside','LKS',-15,30,1000,0,0,''],['Southcape','SCP',7,31,2000,60,0,''],['Coral Key','CRK',34,-7,1600,110,0,'island'],['Eastport','EPT',31,25,1800,150,1,''],
 ['Westhaven International','WHI',-30,-26,2800,120,1,'intl'],['Midvale','MDV',-11,-4,1400,160,0,''],['Sandbar Key','SBK',-37,-3,1200,30,0,'island'],['Eagle Ridge','EGR',-5,-25,900,70,0,'mtn'],['Northbay','NBY',30,-31,1500,10,0,''],
 ['Fern Valley','FNV',14,19,1300,140,0,''],['Sunset Point','SSP',-25,19,1700,80,1,''],['Pebble Island','PBI',23,-13,1000,100,0,'island'],['Saltmarsh','SLM',-3,36,1100,90,0,'']];
const MTNS=[[23,11,9],[7,-33,8],[-34,-30,12],[-31,24,6],[-2,-17,5]];
const LANDB=AP_SEEDS.map(s=>[s[2]*1000,s[3]*1000,s[7]==='island'?3200:8000,s[7]==='island'?0.34:0.27]).concat([[-30000,-28000,9000,.3],[-28000,22000,8000,.25],[10000,8000,6000,.15],[0,-15000,7000,.22],[-6000,-26000,6000,.2]]);
function rawH(x,z){let m=fbm(x/13000+3.1,z/13000-1.7,4);for(const b of LANDB){const dx=x-b[0],dz=z-b[1],d2=(dx*dx+dz*dz)/(b[2]*b[2]);if(d2<9)m+=b[3]*Math.exp(-d2)}
  const r=Math.max(Math.abs(x),Math.abs(z));m-=smooth(30000,40000,r)*0.6;let e=(m-0.62)*1400;const land=smooth(-20,60,e);e+=(fbm(x/1600,z/1600,4)-0.5)*160*land;
  let mm=smooth(0.64,0.8,fbm(x/16000-5,z/16000+8,3));for(const M of MTNS){const dx=x/1000-M[0],dz=z/1000-M[1],d2=(dx*dx+dz*dz)/(M[2]*M[2]);if(d2<9)mm=Math.max(mm,Math.exp(-d2))}
  if(mm>0.01)e+=Math.pow(ridged(x/4200,z/4200,5),1.6)*2600*mm*land;e+=(vn(x/90,z/90)-0.5)*5*land;return e}
const APTS=AP_SEEDS.map(([name,code,kx,kz,len,hdg,city,kind])=>{const bx=kx*1000,bz=kz*1000,d=[Math.sin(hdg*DEG),-Math.cos(hdg*DEG)];let best=null;
  for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const x=bx+i*350,z=bz+j*350,h=rawH(x,z);let v=0;for(let k=-2;k<=2;k++)v+=Math.abs(rawH(x+d[0]*len*k/4,z+d[1]*len*k/4)-h);const sc=v+Math.hypot(i,j)*60+(h<8?(kind==='island'?150:900):0)+(kind==='mtn'?-h*0.15:0);if(!best||sc<best.sc)best={x,z,h,sc}}
  const elev=Math.max(6,Math.round(best.h)),wid=len>2500?45:len>1700?30:len<800?18:23;
  return{name,code,x:best.x,z:best.z,len,wid,hdg,elev,city:!!city,kind,d,r:[Math.cos(hdg*DEG),Math.sin(hdg*DEG)],R:len/2+1100,ils:len>=1500,side:260}});
const APT=c=>APTS.find(a=>a.code===c);
let LASTFLAT=0;function H(x,z){let h=rawH(x,z);LASTFLAT=0;for(const a of APTS){const dx=x-a.x,dz=z-a.z;if(dx>a.R||dx<-a.R||dz>a.R||dz<-a.R)continue;const u=dx*a.d[0]+dz*a.d[1],v=dx*a.r[0]+dz*a.r[1],ou=Math.max(0,Math.abs(u)-(a.len/2+250)),ov=Math.max(0,Math.abs(v)-a.side),dd=Math.hypot(ou,ov);if(dd<700){const w=1-smooth(0,700,dd);h=lerp(h,a.elev,w);if(w>LASTFLAT)LASTFLAT=w}}
  // keep the approach paths clear: the land slopes down under the glide path for 5 km out from each runway end
  for(const a of APTS){const hx=x-a.x,hz=z-a.z;if(hx>a.len/2+5600||hx<-a.len/2-5600||hz>a.len/2+5600||hz<-a.len/2-5600)continue;for(const k of [1,-1]){const tx=a.x-k*a.d[0]*a.len/2,tz=a.z-k*a.d[1]*a.len/2,dx=x-tx,dz=z-tz,al=-(dx*a.d[0]+dz*a.d[1])*k;if(al<=0||al>5000)continue;const cr=Math.abs(dx*a.r[0]+dz*a.r[1]),hw=220+al*0.12;if(cr>hw+450)continue;const cap=a.elev-3+al*Math.tan(2*DEG);if(h>cap)h=lerp(h,cap,1-smooth(hw,hw+450,cr))}}
  return h}
const forestAt=(x,z)=>fbm(x/2500+11,z/2500,3);
// runway ends: a = landing heading hdg (threshold at the start of the runway), b = the other way
function rwyEnds(a){const n=h=>{let k=Math.round(wrap360(h)/10)%36;return String(k||36).padStart(2,'0')};const half=a.len/2;
  return[{apt:a,hdg:a.hdg,num:n(a.hdg),tx:a.x-a.d[0]*half,tz:a.z-a.d[1]*half,dx:a.d[0],dz:a.d[1],rx:a.r[0],rz:a.r[1]},{apt:a,hdg:wrap360(a.hdg+180),num:n(a.hdg+180),tx:a.x+a.d[0]*half,tz:a.z+a.d[1]*half,dx:-a.d[0],dz:-a.d[1],rx:-a.r[0],rz:-a.r[1]}]}
APTS.forEach(a=>a.ends=rwyEnds(a));
// is a point on a runway? (with a little margin)
function onRunway(x,z){for(const a of APTS){const dx=x-a.x,dz=z-a.z;if(Math.abs(dx)>a.R||Math.abs(dz)>a.R)continue;const u=dx*a.d[0]+dz*a.d[1],v=dx*a.r[0]+dz*a.r[1];if(Math.abs(u)<=a.len/2+10&&Math.abs(v)<=a.wid/2+3)return{a,u,v}}return null}
// ---------- the height grid: the whole world sampled every 125 m, filled in at load (with a progress bar) ----------
const HW=42000,GS=125,GN=Math.round(2*HW/GS)+1,HG=new Float32Array(GN*GN),FG=new Float32Array(GN*GN);
async function buildGrid(prog){let t0=performance.now();for(let j=0;j<GN;j++){const z=-HW+j*GS;for(let i=0;i<GN;i++){const x=-HW+i*GS,k=j*GN+i;HG[k]=H(x,z);FG[k]=LASTFLAT}
  if(performance.now()-t0>40){prog&&prog(j/GN);await new Promise(r=>setTimeout(r,0));t0=performance.now()}}}
function gridAt(A,x,z){const fx=(x+HW)/GS,fz=(z+HW)/GS;if(fx<0||fz<0||fx>=GN-1||fz>=GN-1)return A===HG?-300:0;const i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*GN+i;return(A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+GN]*(1-u)+A[k+GN+1]*u)*v}
// fine detail on top of the grid (bumps and gullies), none on airfields
function detail(x,z,h,fl){const land=smooth(-4,25,h)*(1-fl);if(land<=0)return 0;return((fbm(x/260+7,z/260-3,3)-0.5)*16+(vn(x/45,z/45)-0.5)*2.4)*land}
function groundH(x,z){const h=gridAt(HG,x,z),fl=gridAt(FG,x,z);if(fl>0.995){for(const a of APTS){const dx=x-a.x,dz=z-a.z;if(Math.abs(dx)<a.R&&Math.abs(dz)<a.R)return a.elev}}return h+detail(x,z,h,fl)}
// the surface under a point: ground or sea (sea level is 0)
const surfaceH=(x,z)=>Math.max(0,groundH(x,z));
const isWater=(x,z)=>groundH(x,z)<0;
// slope (rise over run) of the grid at a point
function slopeAt(x,z){const d=30;return Math.hypot(groundH(x+d,z)-groundH(x-d,z),groundH(x,z+d)-groundH(x,z-d))/(2*d)}
