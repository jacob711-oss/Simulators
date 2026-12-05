/* ================= Apogee in 3D: planets, rockets, flames and a camera you can swing around ================= */
// Physics stays in the orbit plane (x,y). In 3D that plane is the equator: X = x, Z = y, and Y points out of the plane.
// Everything is drawn relative to a "focus" point (usually the rocket), so huge distances never lose precision.
const GL={ok:false,yaw:0.35,pitch:0.22,dist:60,focus:[C0,C0],mode:'chase',meshes:new WeakMap(),smoke:[],ver:-1,drag:null,ptrs:new Map()};
function hash3(x,y,z){let h=(x*374761393+y*668265263+z*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function vnoise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hash3(X,Y,Z),hash3(X+1,Y,Z),u),L(hash3(X,Y+1,Z),hash3(X+1,Y+1,Z),u),v),L(L(hash3(X,Y,Z+1),hash3(X+1,Y,Z+1),u),L(hash3(X,Y+1,Z+1),hash3(X+1,Y+1,Z+1),u),v),w)}
function fbm(x,y,z,o){let s=0,a=0.5,f=1;for(let i=0;i<(o||5);i++){s+=a*vnoise(x*f,y*f,z*f);f*=2.03;a*=0.5}return s}
const PADDIR=[Math.cos(-Math.PI/2),0,Math.sin(-Math.PI/2)];
function terraAt(x,y,z){// x,y,z: unit vector in the planet's own (spinning) frame
  const pad=Math.exp(-((x-PADDIR[0])**2+(y-PADDIR[1])**2+(z-PADDIR[2])**2)*40)*0.35,e=fbm(x*1.9+7,y*1.9,z*1.9-3)+pad,lat=Math.abs(y),dry=fbm(x*3+11,y*3,z*3);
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
function stripeTex(fn){const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');fn(x,256);if(!fn.clean)grime(x,256);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=THREE.RepeatWrapping;return t}
/* ---------- setting up the scene ---------- */
function gl3Init(){if(GL.ok||typeof THREE==='undefined')return;try{
  const cv=document.createElement('canvas');cv.id='gl';cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;z-index:0';const w2=$('world');w2.parentNode.insertBefore(cv,w2);w2.style.zIndex='1';w2.style.background='transparent';
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,logarithmicDepthBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(DPR);try{const pm=new THREE.PMREMGenerator(r),es=new THREE.Scene(),sm=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 vP;void main(){float h=normalize(vP).y;vec3 sky=mix(vec3(0.85,0.9,1.0),vec3(0.3,0.5,0.9),clamp(h,0.0,1.0));vec3 gr=mix(vec3(0.42,0.45,0.36),vec3(0.2,0.22,0.18),clamp(-h,0.0,1.0));gl_FragColor=vec4(h>0.0?sky:gr,1.0);}'});es.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),sm));GL.env=pm.fromScene(es,0.03).texture}catch(e){}r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setSize(W,H,false);r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=0.82;GL.r=r;
  const sc0=new THREE.Scene();GL.scene=sc0;GL.cam=new THREE.PerspectiveCamera(55,W/H,0.2,4e13);
  GL.sunDir=new THREE.Vector3(0.35,0.42,-1).normalize();const sun=new THREE.DirectionalLight(0xfff3e0,2.6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const sc=sun.shadow.camera;sc.left=-90;sc.right=90;sc.top=90;sc.bottom=-90;sc.near=1;sc.far=900}sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;void 0;sun.position.copy(GL.sunDir);sc0.add(sun);GL.sun=sun;sc0.add(new THREE.HemisphereLight(0x8aa4d8,0x101018,0.32));
  // stars and the Sun
  const sp=[];for(let i=0;i<4000;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u);sp.push(Math.cos(a)*s*5e12,u*5e12,Math.sin(a)*s*5e12)}const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
  GL.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:1.3,sizeAttenuation:false,transparent:true,opacity:0.85,depthWrite:false,fog:false}));sc0.add(GL.stars);
  GL.sunSpr=new THREE.Sprite(new THREE.SpriteMaterial({map:gradTex([[0,'rgba(255,255,240,1)'],[0.12,'rgba(255,240,200,.95)'],[0.35,'rgba(255,200,120,.25)'],[1,'rgba(255,180,90,0)']],256,1),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));sc0.add(GL.sunSpr);
  // Terra: land, sea, clouds and a glowing rim of air
  const T=BODIES[0];GL.terra=new THREE.Group();sc0.add(GL.terra);
  const tm=new THREE.Mesh(new THREE.SphereGeometry(T.R,160,120),new THREE.MeshStandardMaterial({map:sphereTexP(terraAt,1024,512),roughness:0.85,metalness:0}));GL.terra.add(tm);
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
  const ground=new THREE.Mesh(gGeo,new THREE.MeshStandardMaterial({map:ft,roughness:1,transparent:true}));ground.rotation.x=-Math.PI/2;ground.position.y=0;ground.receiveShadow=true;ground.renderOrder=-1;site.add(ground);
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
    for(let x=600;x<=3600;x+=45){for(const z of [-24.5,24.5])if(n<140)put(W0,n++,x,z)}W0.count=n;for(let i=0;i<12;i++){put(Gn,i,598,-22+i*4);put(Rd,i,3602,-22+i*4)}let a2=0;for(let x=300;x<600&&a2<40;x+=30){for(const z of [-3,0,3])if(a2<40)put(Ap,a2++,x,z,1.2)}Ap.count=a2;for(const im of [W0,Gn,Rd,Ap])site.add(im)}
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
    for(const [y,len] of [[22,10],[38,10.5],[52,11]]){const arm=new THREE.Group();arm.add(at(box(len,1.6,1.8,grey),-len/2,0,0));arm.add(at(box(len,0.25,2.6,steel),-len/2,-0.9,0));arm.position.set(-W/2,y,0);tw.add(arm)}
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
    const mk=(geo,n)=>{const m=new THREE.InstancedMesh(geo,std(0xffffff,0.95),n);m.castShadow=true;return m};
    const pine=mk(new THREE.ConeGeometry(3.6,13,8).translate(0,8.5,0),900),leaf=mk(new THREE.IcosahedronGeometry(4.6,1).translate(0,7.2,0),900),trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35,0.5,4,6).translate(0,2,0),std(0x5a4030,1),1800),bush=mk(new THREE.IcosahedronGeometry(1.8,0).translate(0,1,0),700);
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
  dec:{map:stripeTex((x,s)=>{x.fillStyle='#2f3138';x.fillRect(0,0,s,s);x.fillStyle='#e8c447';for(let i=-s;i<s*2;i+=40){x.beginPath();x.moveTo(i,0);x.lineTo(i+20,0);x.lineTo(i+20-s,s);x.lineTo(i-s,s);x.fill()}}),roughness:0.6},srb:{map:stripeTex((x,s)=>{x.fillStyle='#f2f2f2';x.fillRect(0,0,s,s);x.fillStyle='#d9534f';x.fillRect(0,s*0.1,s,s*0.07);x.fillRect(0,s*0.8,s,s*0.07)}),roughness:0.5}}[k];
  if(S0.map)S0.map.encoding=THREE.sRGBEncoding;MATS[k]=new THREE.MeshStandardMaterial(Object.assign(GL.env?{envMap:GL.env,envMapIntensity:0.55}:{},S0));return MATS[k]}
// round parts (capsules, cones, nozzles) are drawn from both sides, so they never look see-through from any angle
function lathe(pts,m,seg){if(m&&m.side!==THREE.DoubleSide){m.__ds=m.__ds||Object.assign(m.clone(),{side:THREE.DoubleSide});m=m.__ds}return new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg||40),m)}
function buildRocket3D(parts,side){const g=new THREE.Group(),L=rocketLen(parts);let y=L/2;const tops=[];
  parts.forEach((p,i)=>{const P=PT[p];const h=P.h,w=P.w||2.4,r=w/2,top=y,bot=y-h;tops.push([top,bot,r]);if(!h){return}let m;
    if(P.k==='pod'){m=lathe([[0.001,top],[r*0.34,top],[r*0.42,top-h*0.12],[r*0.98,bot+h*0.06],[r,bot]],mat('white'));const win=new THREE.Mesh(new THREE.CylinderGeometry(r*0.18,r*0.18,0.1,20),mat('glass'));win.rotation.z=Math.PI/2;win.position.set(r*0.72,bot+h*0.55,0);win.rotation.y=0;g.add(win);const w2=win.clone();w2.position.set(r*0.62,bot+h*0.55,r*0.38);w2.rotation.set(0,-0.55,Math.PI/2);g.add(w2);const tl=new THREE.Mesh(new THREE.CylinderGeometry(r*0.995,r*1.0,h*0.16,40,1,true),mat('tiles'));tl.position.y=bot+h*0.08;g.add(tl);const hatch=new THREE.Mesh(new THREE.BoxGeometry(0.05,h*0.34,r*0.5),mat('dark'));hatch.position.set(-r*0.74,bot+h*0.45,0);hatch.rotation.z=-0.35;g.add(hatch);for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4,rc=new THREE.Group(),bx=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.34,0.24),mat('white'));rc.add(bx);for(const [dx,dy,dz] of [[0,0.2,0],[0,-0.2,0],[0,0,0.15],[0,0,-0.15]]){const n=new THREE.Mesh(new THREE.ConeGeometry(0.05,0.1,8),mat('dark'));n.position.set(dx,dy,dz);if(dy)n.rotation.z=dy>0?0:Math.PI;else n.rotation.x=dz>0?Math.PI/2:-Math.PI/2;rc.add(n)}const rr=r*0.62+0.15;rc.position.set(Math.cos(a)*rr,bot+h*0.62,Math.sin(a)*rr);rc.rotation.y=-a;rc.rotation.z=0.35;g.add(rc)}const dk=new THREE.Mesh(new THREE.TorusGeometry(r*0.3,0.06,8,24),mat('dark'));dk.rotation.x=Math.PI/2;dk.position.y=top-0.02;g.add(dk)}
    else if(P.k==='chute')m=lathe([[0.001,top],[r*0.6,top-h*0.25],[r,bot]],mat('orange'));
    else if(P.k==='cone')m=lathe([[0.001,top],[r*0.45,top-h*0.35],[r*0.85,top-h*0.75],[r,bot]],mat('white'));
    else if(P.k==='shield')m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.96,h,40),mat('ablative'));
    else if(P.k==='dec')m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,40),mat('rib'));
    else if(P.k==='tank'){m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),mat('tank'));}
    else if(P.k==='sci'){m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat('gold'))}
    else if(P.k==='eng'){m=new THREE.Group();const mount=new THREE.Mesh(new THREE.CylinderGeometry(r*0.75,r*0.5,h*0.35,32),mat('dark'));mount.position.y=top-h*0.175;m.add(mount);const bell=lathe([[r*0.22,top-h*0.35],[r*0.32,top-h*0.5],[r*0.62,top-h*0.8],[r*0.95,bot]],mat('bell'));m.add(bell);const tp=new THREE.Mesh(new THREE.CylinderGeometry(r*0.16,r*0.16,h*0.22,16),mat('gold'));tp.position.set(r*0.42,top-h*0.3,0);m.add(tp);const tp2=new THREE.Mesh(new THREE.CylinderGeometry(r*0.11,r*0.11,h*0.18,12),mat('dark'));tp2.position.set(-r*0.38,top-h*0.3,r*0.18);m.add(tp2);for(const [px,pz] of [[0.3,0.25],[-0.3,-0.2]]){const pp=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,h*0.3,8),mat('bell'));pp.position.set(r*px,top-h*0.45,r*pz);pp.rotation.z=px*0.6;m.add(pp)}const gb=new THREE.Mesh(new THREE.CylinderGeometry(r*0.28,r*0.3,h*0.08,20),mat('dark'));gb.position.y=top-h*0.37;m.add(gb)}
    else if(P.k==='jet'){m=new THREE.Group();const body=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.9,h*0.7,32),mat('white'));body.position.y=top-h*0.35;m.add(body);const noz=lathe([[r*0.55,bot+h*0.3],[r*0.7,bot]],mat('bell'));m.add(noz);const ring=new THREE.Mesh(new THREE.TorusGeometry(r*0.92,0.08,8,24),mat('dark'));ring.rotation.x=Math.PI/2;ring.position.y=top-0.05;m.add(ring)}
    else if(P.k==='srb'){m=new THREE.Group();const b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h*0.92,40),mat('srb'));b.position.y=top-h*0.46;m.add(b);for(let k=1;k<4;k++){const jr=new THREE.Mesh(new THREE.CylinderGeometry(r*1.02,r*1.02,0.12,40),mat('dark'));jr.position.y=top-h*0.92*k/4;m.add(jr)}const n=lathe([[r*0.4,bot+h*0.08],[r*0.75,bot]],mat('bell'));m.add(n)}
    if(m){if(m.isMesh&&!['pod','chute','cone','eng'].includes(P.k))m.position.y=(top+bot)/2;g.add(m)}y=bot});
  parts.forEach((p,i)=>{const P=PT[p];if(P.k!=='fins'&&P.k!=='legs')return;const j=i-1;if(j<0)return;const [top,bot,r]=tops[j];
    for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;if(P.k==='fins'){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(1.6,-1.2);s.lineTo(1.6,-2.4);s.lineTo(0,-2.2);const f=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:0.12,bevelEnabled:false}),mat('red'));f.position.set(Math.cos(a)*r,bot+2.1,Math.sin(a)*r);f.rotation.y=-a;g.add(f)}
      else{const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.12,3.4,8),mat('dark'));leg.position.set(Math.cos(a)*(r+0.7),bot-0.6,Math.sin(a)*(r+0.7));leg.rotation.set(Math.sin(a)*0.45,0,-Math.cos(a)*0.45);g.add(leg);const foot=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.5,0.15,16),mat('dark'));foot.position.set(Math.cos(a)*(r+1.45),bot-2.15,Math.sin(a)*(r+1.45));g.add(foot)}}});
  // side parts: wings, tails, gear, boosters, wing jets (local X points to the craft's belly, Z along the wings)
  if(side&&side.length){const lay=layout(parts,side);side.forEach((s,i)=>{const P=PT[s.id],ax=lay.sd[i].ax,off=lay.sd[i].off,mirror=(s.sym===2&&P.k!=='gear')||P.k==='wing'||P.k==='tail'?[1,-1]:[1];
    for(const zs of mirror){if(P.k==='wing'||P.k==='tail'){const w=new THREE.Mesh(wingGeo(P),wingMat(P.k==='tail'?'red':'white'));w.position.set(0,ax,zs*off);w.scale.z=zs;g.add(w)}
      else if(P.k==='srb'){const b=new THREE.Mesh(new THREE.CylinderGeometry((P.w||2)/2,(P.w||2)/2,P.h*0.88,32),mat('srb'));b.position.set(0,ax-P.h*0.44,zs*(off+(P.w||2)/2+0.1));g.add(b);const n=new THREE.Mesh(new THREE.ConeGeometry((P.w||2)/2,1.4,24),mat('white'));n.position.set(0,ax+0.7,zs*(off+(P.w||2)/2+0.1));g.add(n)}
      else if(P.k==='jet'){g.add(nacelle(P,s.id,ax,zs,off))}
      else if((!P.side||P.k==='tank')&&P.h>0){const sub=buildRocket3D([s.id]);sub.traverse(o=>{if(o.name==='flame')o.name='sflame';else if(o.name)o.visible=false,o.name='x'});sub.position.set(0,ax-P.h/2,zs*(off+(P.w||2)/2+0.05));g.add(sub)}}
    if(P.k==='gear'){const strut=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,1.4,8),mat('dark'));strut.rotation.z=Math.PI/2;strut.position.set(off+0.7,ax,0);g.add(strut);for(const zz of [-0.35,0.35]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(0.42,0.42,0.3,18),new THREE.MeshStandardMaterial({color:0x1b1b1f,roughness:0.9}));wh.rotation.x=Math.PI/2;wh.position.set(off+1.4-0.42,ax,zz);g.add(wh)}}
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
  let fx,fy;if(GL.mode==='map'){const bp=bodyPos(GL.mapB||0,t);fx=bp[0];fy=bp[1]}else if(EVA.on){evaTick();fx=EVA.wx;fy=EVA.wy;GL.fz=EVA.wz}else if(R){fx=R.x;fy=R.y;GL.fz=R.z||0}else if(DPLANE){const tc=bodyPos(0,t),ra=padAngle(t)+0.0014,gd=gearDepth({parts:DESIGN,side:DSIDE});fx=tc[0]+Math.cos(ra)*(BODIES[0].R+gd);fy=tc[1]+Math.sin(ra)*(BODIES[0].R+gd)}else{const [x,y]=padPos(DESIGN);fx=x;fy=y}GL.focus=[fx,fy];const fz=GL.mode==='map'?0:EVA.on?EVA.wz:R?(R.z||0):0;GL.fz=fz;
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
  if(R&&!R.dead&&GL.mode!=='map'&&!S.paused){const ra=typeof radarAlt==='function'?radarAlt(R):1e9,lift=R.lit&&(R.thrAcc||0)>0.5?clamp(1-ra/400,0,1)*clamp(R.thrAcc/15,0.3,1):0,buff=clamp((R.q||0)/30000,0,1)*0.6+(R.heat||0)*0.5,amp=(lift*0.9+buff)*Math.min(dist,300)*0.006;if(amp>1e-4){const tt=performance.now()/1000;cam.position.add(V3(Math.sin(tt*53)*amp,Math.sin(tt*61+1)*amp,Math.sin(tt*47+2)*amp))}}cam.aspect=W/H;cam.near=Math.max(0.1,dist*0.002);cam.far=Math.max(4e9,dist*80);cam.updateProjectionMatrix();
  // the star lights everything from where it really is
  const sunP=bodyPos(SUN,t);// always day: light comes from behind the camera and from above, so whatever you look at is lit
  GL.sunDir.copy(cam.position).normalize().multiplyScalar(0.18).addScaledVector(U,0.55).addScaledVector(E,0.8).normalize();GL.sun.position.copy(GL.sunDir).multiplyScalar(420);
  // sky colour from the air around the camera
  const cwx=fx+cam.position.x,cwz=fy+cam.position.z,cb=domBody(cwx,cwz,t),cbp=bodyPos(cb,t),cdx=cwx-cbp[0],cdz=cwz-cbp[1],cr=Math.hypot(cdx,cdz,cam.position.y),CB=BODIES[cb],alt=cr-CB.R,air=CB.atm&&SKYCOL[CB.kind]?clamp(1-alt/(CB.atm*0.75),0,1)*Math.min(1,CB.rho0):0,sunUp=1,sk=SKYCOL[CB.kind]||[0,0,0];
  const skyC=new THREE.Color().setRGB(lerp(0.004,sk[0],air*sunUp),lerp(0.006,sk[1],air*sunUp),lerp(0.02,sk[2],air*sunUp));GL.scene.background=skyC;GL.stars.material.opacity=0.85*(1-air*sunUp);GL.stars.position.copy(cam.position);
  if(air>0.02){if(!GL.scene.fog)GL.scene.fog=new THREE.FogExp2(skyC,1e-5);GL.scene.fog.color.copy(skyC).lerp(new THREE.Color(1,1,1),0.15);GL.scene.fog.density=1.6e-5*air*air*(CB.kind==='veil'?3:1)}else GL.scene.fog=null;
  const sd=Math.hypot(sunP[0]-fx,sunP[1]-fy);GL.sunSpr.position.set(sunP[0]-fx,0,sunP[1]-fy);GL.sunSpr.scale.setScalar(Math.max(BODIES[SUN].R*9,sd*0.06));
  // worlds
  BODIES.forEach((B0,i)=>{const o=GL.B[i];if(!o)return;const p=bodyPos(i,t),pos=P(p[0],p[1]);o.grp.position.copy(pos);o.grp.rotation.y=-(B0.rot||0)*t-(i===1?B0.m0:0);if(o.atm){o.atm.position.copy(pos);o.atm.material.uniforms.sun.value=GL.sunDir}
    const dcam=pos.distanceTo(cam.position),px=B0.R/Math.max(1,dcam)*H;if(!o.tex&&px>3&&WORLDTEX[B0.kind]){o.tex=true;o.mesh.material.map=sphereTexP(WORLDTEX[B0.kind],B0.R>1e6?1024:768,B0.R>1e6?512:384);o.mesh.material.color.set(0xffffff);o.mesh.material.needsUpdate=true}
    const ol=GL.orbs[i];if(ol){const pp=bodyPos(B0.parent,t);ol.position.copy(P(pp[0],pp[1]));ol.visible=(GL.mode==='map'||GL.dist>B0.orbit*0.05)&&B0.orbit*1.0>GL.dist*0.004;ol.material.color.set(i===G.target?0xffd23a:0x8890a0);ol.material.opacity=i===G.target?0.7:0.28}});
  GL.clouds.rotation.y=OMEGA*t*0.88;GL.atm.position.copy(GL.terra.position);GL.atm.visible=true;GL.atm.material.uniforms.sun.value=GL.sunDir;GL.site.visible=Math.hypot(fx-bodyPos(0,t)[0],fy-bodyPos(0,t)[1])<BODIES[0].R+4e5;
  updatePatch(cb,cam,fx,fy,t);if(typeof nearClouds==='function')nearClouds();if(typeof seaTick==='function')seaTick();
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
  if(!R&&MODE==='build'){if(DPLANE){const tc=bodyPos(0,t),ra=padAngle(t)+0.0014,gd=gearDepth({parts:DESIGN,side:DSIDE});place(GL,DESIGN,tc[0]+Math.cos(ra)*(BODIES[0].R+gd),tc[1]+Math.sin(ra)*(BODIES[0].R+gd),ra+Math.PI/2,DSIDE)}else{const [x,y]=padPos(DESIGN);place(GL,DESIGN,x,y,padAngle(t),DSIDE)}}
  for(const d of DEB)place(d,d.parts,d.x,d.y,d.a,undefined,d.z,d.el);
  if(typeof stnState==='function'&&MODE!=='build'){const s=stnState(t);GL.stn=GL.stn||{};place(GL.stn,STN.parts,s.x,s.y,Math.atan2(s.vy,s.vx),undefined,0,0)}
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
  toast(`${EVA.who} climbs out onto ${B.nm}. W A S D (or arrows) to walk, Shift to run, Space to jump${evaCanJet(b)?', J for the jetpack':''}. F plants a flag, Q takes a sample, E climbs back in.`,9000)}
function evaBoard(){if(!EVA.on)return;const d=evaDistToCraft();if(d>evaReach())return toast('Walk back to your craft to climb in ('+Math.round(d)+' m away)');EVA.on=false;if(EVA.mesh)EVA.mesh.visible=false;if(EVA.camSave)Object.assign(GL,EVA.camSave);evaUI();toast(EVA.who+' is back on board')}
function evaReach(){const w=R?Math.max(...R.parts.map(p=>PT[p].w||2.4),2.4):3;return w/2+4.5}
function evaDistToCraft(){if(!R)return 1e9;const t=S.t,q=rel(R,t),cp=evaFromRel(EVA.b,q.dx,q.dy,q.dz||0,t),r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),d=cp.map((x,i)=>x-EVA.p[i]),dn=d[0]*u[0]+d[1]*u[1]+d[2]*u[2];return Math.hypot(...d.map((x,i)=>x-dn*u[i]))}
function evaFlag(){if(!EVA.on)return;const r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),p=EVA.p.map((x,i)=>x+EVA.face[i]*1.2);EVA.flags.push({b:EVA.b,p,u,mesh:null});chEv('flag',{b:EVA.b});ev&&ev('flag');toast(`${EVA.who} plants a flag on ${BODIES[EVA.b].nm}`)}
function evaSample(){if(!EVA.on)return;if(typeof runExp==='function'){runExp('sample')}else toast('Sample taken')}
// the astronaut: white suit, gold visor, backpack with jetpack nozzles, arms and legs that swing as they walk
function evaBuildMesh(){const g=new THREE.Group(),suit=new THREE.MeshStandardMaterial({color:0xf1f2f4,roughness:0.75}),dark=new THREE.MeshStandardMaterial({color:0x4a4e57,roughness:0.6,metalness:0.4}),visor=new THREE.MeshStandardMaterial({color:0xd9a441,roughness:0.12,metalness:0.95,envMap:GL.env||null}),stripe=new THREE.MeshStandardMaterial({color:0xe0552a,roughness:0.6});
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.24,0.62,16),suit);torso.position.y=1.12;g.add(torso);const band=new THREE.Mesh(new THREE.CylinderGeometry(0.275,0.275,0.07,16),stripe);band.position.y=1.24;g.add(band);
  const helm=new THREE.Mesh(new THREE.SphereGeometry(0.2,20,14),suit);helm.position.y=1.6;g.add(helm);const vs=new THREE.Mesh(new THREE.SphereGeometry(0.172,20,14,-0.95,1.9,0.55,1.25),visor);vs.position.set(0,1.6,0);vs.rotation.y=Math.PI/2;g.add(vs);
  const pack=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.56,0.24),suit);pack.position.set(0,1.18,-0.25);g.add(pack);for(const x of [-0.12,0.12]){const n=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.07,0.12,10),dark);n.position.set(x,0.86,-0.27);g.add(n)}
  const jf=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.6,12,1,true),new THREE.MeshBasicMaterial({color:0x9fd4ff,transparent:true,opacity:0.8,blending:THREE.AdditiveBlending,depthWrite:false}));jf.rotation.x=Math.PI;jf.position.set(0,0.5,-0.27);jf.name='jet';jf.visible=false;g.add(jf);
  const limb=(len,r,x,y,z,nm)=>{const p=new THREE.Group();p.position.set(x,y,z);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*0.9,len,10),suit);m.position.y=-len/2;p.add(m);const b2=new THREE.Mesh(new THREE.SphereGeometry(r*1.15,10,8),dark);b2.position.y=-len;p.add(b2);p.name=nm;g.add(p);return p};
  limb(0.82,0.1,-0.12,0.82,0,'legL');limb(0.82,0.1,0.12,0.82,0,'legR');limb(0.58,0.075,-0.34,1.38,0,'armL');limb(0.58,0.075,0.34,1.38,0,'armR');
  g.traverse(o=>{if(o.isMesh&&o.name!=='jet')o.castShadow=true});return g}
function evaFlagMesh(){const g=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,2.4,8),new THREE.MeshStandardMaterial({color:0xd8dce2,roughness:0.3,metalness:0.8}));pole.position.y=1.2;g.add(pole);
  const c=document.createElement('canvas');c.width=192;c.height=128;const x=c.getContext('2d');x.fillStyle='#1f4f9e';x.fillRect(0,0,192,128);x.fillStyle='#e0552a';x.fillRect(0,46,192,36);x.fillStyle='#ffd23a';x.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,rr=i%2?9:22;x.lineTo(40+Math.cos(a)*rr,64+Math.sin(a)*rr)}x.fill();
  const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const cl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.72),new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:0.8}));cl.position.set(0.56,2.0,0);g.add(cl);const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,1.12,6),pole.material);bar.rotation.z=Math.PI/2;bar.position.set(0.56,2.37,0);g.add(bar);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
// called every frame (real time, so walking feels the same at any time warp)
function evaTick(){if(!EVA.on)return;if(!R||R.dead||R.landed<0||R!==EVA.r){EVA.on=false;if(EVA.mesh)EVA.mesh.visible=false;evaUI();return}
  const now=performance.now(),dt=Math.min(0.05,(now-EVA.lastT)/1000);EVA.lastT=now;if(S.paused||dt<=0)return;const t=S.t,b=EVA.b,B=BODIES[b],r=Math.hypot(...EVA.p),u=EVA.p.map(x=>x/r),g=B.mu/(r*r),K=EVA.keys;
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
      const L=n=>EVA.mesh.getObjectByName(n);L('legL').rotation.x=sw;L('legR').rotation.x=-sw;L('armL').rotation.x=-sw*0.8;L('armR').rotation.x=sw*0.8;const j=L('jet');j.visible=EVA.jet;if(EVA.jet)j.scale.set(1,0.8+Math.random()*0.5,1)}}
  for(const f of EVA.flags){if(!f.mesh){f.mesh=evaFlagMesh();GL.scene.add(f.mesh)}const near=Math.hypot(...evaToWorld(f.b,f.p,t).map((x,i)=>x-[GL.focus[0],GL.focus[1],GL.fz||0][i]))<3000;f.mesh.visible=near&&GL.mode!=='map';if(f.mesh.visible){let e=[-f.u[1],f.u[0],0];if(Math.hypot(...e)<1e-6)e=[1,0,0];orient(f.mesh,f.b,f.p,f.u,e)}}}
// on-screen buttons and a small status line
function evaUI(){let box=document.getElementById('evaBox');if(!box){box=document.createElement('div');box.id='evaBox';box.innerHTML=`<style>
#evaOut{position:fixed;left:50%;bottom:122px;transform:translateX(-50%);z-index:60;padding:12px 26px;border-radius:999px;border:2px solid #b9e3ff;background:linear-gradient(180deg,#3aa0ff,#1f6fd1);color:#fff;font:700 17px "Oxanium",system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:0 8px 24px rgba(31,111,209,.5)}
#evaPanel{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;max-width:calc(100vw - 32px)}
#evaPanel .row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;pointer-events:auto}#evaPanel button{font:600 13px "IBM Plex Sans",system-ui,sans-serif;padding:9px 13px;border-radius:10px;border:1px solid #3a4560;background:rgba(16,21,33,.92);color:#e8ecf4;cursor:pointer;touch-action:none;user-select:none}
#evaPanel button.hot{background:#1f6fd1;border-color:#8fc6ff}#evaStat{font:500 12px "IBM Plex Mono",monospace;color:#e8ecf4;background:rgba(16,21,33,.85);border:1px solid #3a4560;border-radius:8px;padding:5px 10px}
#evaPad{display:none}@media (pointer:coarse),(max-width:700px){#evaPad{display:grid;grid-template-columns:repeat(3,46px);gap:4px;pointer-events:auto}#evaPanel{bottom:100px}#evaOut{bottom:110px}}#evaPad button{padding:10px 0}
</style><button id="evaOut" type="button" hidden>GET OUT</button><div id="evaPanel" hidden><div id="evaStat"></div><div id="evaPad"><span></span><button data-k="pad-u">Fwd</button><span></span><button data-k="pad-l">Left</button><button data-k="pad-d">Back</button><button data-k="pad-r">Right</button></div>
<div class="row"><button data-k="pad-jump">Jump</button><button data-k="pad-jet" id="evaJetB">Jetpack</button><button id="evaFlagB" type="button">Plant flag (F)</button><button id="evaSampB" type="button">Take sample (Q)</button><button id="evaInB" class="hot" type="button">Climb in (E)</button></div></div>`;document.body.appendChild(box);
    $('evaOut').onclick=evaStart;$('evaInB').onclick=evaBoard;$('evaFlagB').onclick=evaFlag;$('evaSampB').onclick=evaSample;
    box.querySelectorAll('[data-k]').forEach(bt=>{const k=bt.dataset.k,on=e=>{e.preventDefault();EVA.keys.add(k)},off=()=>EVA.keys.delete(k);bt.addEventListener('pointerdown',on);bt.addEventListener('pointerup',off);bt.addEventListener('pointerleave',off);bt.addEventListener('pointercancel',off)})}
  $('evaPanel').hidden=!EVA.on;$('evaJetB').hidden=!(EVA.on&&evaCanJet(EVA.b))}
function evaHud(){const st=$('evaStat');if(!st)return;const d=evaDistToCraft(),jet=evaCanJet(EVA.b)?` · jetpack ${Math.round(EVA.fuel*100)}%`:'';st.textContent=`${EVA.who} on ${BODIES[EVA.b].nm} · ${d<evaReach()?'next to the craft':Math.round(d)+' m from the craft'}${jet}`}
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
