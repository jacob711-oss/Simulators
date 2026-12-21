
// ================= rendering: sky, sun, terrain, sea, clouds, trees, towns and airfields =================
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const GFX={};
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<600;
function cnv(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c}
function ctex(c,rep){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
const hexC=h=>new THREE.Color(h);
function initGfx(){const cv=$('view');const r=new THREE.WebGLRenderer({canvas:cv,antialias:!mobile,logarithmicDepthBuffer:true,powerPreference:'high-performance'});
  r.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.5:2));r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=0.95;r.shadowMap.enabled=SAVE.set.quality!=='low';r.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,0.3,160000);sc.fog=new THREE.Fog(0xbfd4e6,4000,60000);
  Object.assign(GFX,{r,sc,cam});
  // sun, sky light and a shadow that follows the plane
  const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sh=sun.shadow.camera;sh.left=-90;sh.right=90;sh.top=90;sh.bottom=-90;sh.near=10;sh.far=1600;sun.shadow.bias=-0.0004;sc.add(sun);sc.add(sun.target);
  const hemi=new THREE.HemisphereLight(0xcfe2ff,0x5a5040,0.55);sc.add(hemi);GFX.sun=sun;GFX.hemi=hemi;
  buildSky();buildSea();buildTerrainFar();buildClouds();buildTowns();buildTrees();APTS.forEach(buildAirport);buildRain();
  addEventListener('resize',resize);resize()}
function resize(){const r=GFX.r,c=r.domElement;r.setSize(innerWidth,innerHeight,false);GFX.cam.aspect=innerWidth/innerHeight;GFX.cam.updateProjectionMatrix()}

/* ---------- sky dome: blue by day, orange at dusk, stars at night ---------- */
function buildSky(){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{sunDir:{value:V(0,1,0)},day:{value:1},haze:{value:0},cloud:{value:0}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=p.xyww;}',
  fragmentShader:`uniform vec3 sunDir;uniform float day,haze,cloud;varying vec3 vD;
  float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
  void main(){vec3 d=normalize(vD);float el=max(d.y,-0.2);float se=sunDir.y;float tw=clamp(1.0-abs(se)*4.0,0.0,1.0);
    vec3 zen=mix(vec3(0.01,0.015,0.04),vec3(0.13,0.36,0.78),day);vec3 hor=mix(vec3(0.03,0.04,0.08),vec3(0.66,0.80,0.93),day);
    float sd=max(dot(d,normalize(sunDir)),0.0);hor=mix(hor,vec3(1.0,0.55,0.28),tw*pow(sd*0.5+0.5,3.0)*0.9);
    vec3 col=mix(hor,zen,pow(clamp(el,0.0,1.0),0.45));col=mix(col,vec3(0.7,0.72,0.75)*max(day,0.05),haze);
    col=mix(col,mix(vec3(0.05,0.05,0.06),vec3(0.62,0.65,0.70),day),cloud*smoothstep(-0.05,0.25,d.y));
    col+=vec3(1.0,0.9,0.7)*pow(sd,900.0)*8.0*(1.0-cloud)+vec3(1.0,0.75,0.5)*pow(sd,12.0)*0.25*(1.0-cloud*0.7);
    if(day<0.4&&d.y>0.0){vec3 q=floor(d*300.0);float s=h(q);if(s>0.997)col+=vec3(0.9)*(1.0-day/0.4)*(1.0-cloud)*(s-0.997)*300.0;}
    if(d.y<0.0)col=mix(col,hor*0.8,clamp(-d.y*6.0,0.0,1.0));gl_FragColor=vec4(col,1.0);}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),m);s.frustumCulled=false;s.renderOrder=-10;GFX.sc.add(s);GFX.sky=s;
  // a copy for the reflection map
  GFX.envScene=new THREE.Scene();const s2=new THREE.Mesh(new THREE.SphereGeometry(100,32,16),m);GFX.envScene.add(s2);GFX.pm=new THREE.PMREMGenerator(GFX.r)}
function updateEnv(){if(GFX.envRT)GFX.envRT.dispose();GFX.envRT=GFX.pm.fromScene(GFX.envScene,0.02);GFX.sc.environment=GFX.envRT.texture;GFX.water&&(GFX.water.material.envMap=GFX.envRT.texture,GFX.water.material.needsUpdate=true)}

/* ---------- the sea ---------- */
function rippleTex(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n),W=[];let sd=7;const RN=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let k=0;k<26;k++){const kx=Math.round((RN()*2-1)*(3+k*0.8)),ky=Math.round((RN()*2-1)*(3+k*0.8));if(!kx&&!ky)continue;W.push([kx,ky,1/Math.pow(Math.hypot(kx,ky),1.25),RN()*6.283])}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=0,dy=0;for(const [kx,ky,a,ph] of W){const s=Math.cos(6.2832*(kx*x+ky*y)/n+ph)*a;dx+=s*kx;dy+=s*ky}const l=Math.hypot(dx*0.1,dy*0.1,1),i=(y*n+x)*4;im.data[i]=(-dx*0.1/l*0.5+0.5)*255;im.data[i+1]=(-dy*0.1/l*0.5+0.5)*255;im.data[i+2]=(1/l*0.5+0.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
function buildSea(){const nm=rippleTex();nm.repeat.set(4000,4000);const m=new THREE.MeshStandardMaterial({color:0x0e3d5c,roughness:0.12,metalness:0.1,normalMap:nm,normalScale:new THREE.Vector2(0.5,0.5),envMapIntensity:0.8});
  const w=new THREE.Mesh(new THREE.PlaneGeometry(400000,400000),m);w.rotation.x=-Math.PI/2;w.receiveShadow=true;GFX.sc.add(w);GFX.water=w}

/* ---------- terrain colours ---------- */
const TC={sand:hexC('#c9b98a'),wetsand:hexC('#a8996e'),grass:hexC('#5b8a3a'),grass2:hexC('#7c9a46'),dry:hexC('#a29b5e'),forest:hexC('#2c4a22'),rock:hexC('#6e665a'),rock2:hexC('#857a6a'),snow:hexC('#eef2f6'),field:hexC('#8fa654'),field2:hexC('#b8a55a'),apt:hexC('#6d9a48'),sea:hexC('#2c5e6e')};
function colorAt(x,z,h,sl,fl,out){const c=out||new THREE.Color();
  if(h<-1){c.copy(TC.sea).lerp(TC.wetsand,clamp(1+h/30,0,1));return c}
  if(h<5&&fl<0.5){c.copy(TC.sand);return c}
  const n1=fbm(x/3000+1,z/3000,3),n2=vn(x/700,z/700),fo=forestAt(x,z);
  c.copy(TC.grass).lerp(TC.grass2,n1);if(n2>0.62&&h<700&&sl<0.12)c.lerp((Math.floor(x/400)+Math.floor(z/400))%2?TC.field:TC.field2,0.8);
  if(n1<0.35)c.lerp(TC.dry,0.5);
  if(fo>0.56&&h<1500&&sl<0.7)c.lerp(TC.forest,clamp((fo-0.56)*8,0,0.9));
  const rk=clamp((sl-0.45)*3,0,1)+clamp((h-1500)/400,0,1);if(rk>0)c.lerp(vn(x/90,z/90)>0.5?TC.rock:TC.rock2,clamp(rk,0,1));
  if(h>1850){const sn=clamp((h-1850)/250,0,1)*clamp(1-(sl-0.5)*2,0,1);c.lerp(TC.snow,sn)}
  if(fl>0)c.lerp(TC.apt,fl*0.9);return c}
function grainTex(){return ctex(cnv(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const v=100+Math.random()*60|0;g.fillStyle=`rgba(${v},${v},${v},0.5)`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2)}}),[1,1])}
function terrainMat(){if(GFX.tmat)return GFX.tmat;const t=grainTex();t.encoding=THREE.LinearEncoding;const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,map:t});
  // the grain repeats every 40 m in world space
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_UV\nvec4 wpT=modelMatrix*vec4(position,1.0);vUv=wpT.xz/40.0;\n#endif');sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\nvec4 tc=texture2D(map,vUv);vec4 tc2=texture2D(map,vUv*0.13);diffuseColor.rgb*=(0.55+0.9*tc.r)*(0.7+0.6*tc2.r);\n#endif')};
  return GFX.tmat=m}
/* the whole world at 250 m, plus a sharp 30 m patch that follows you */
function buildTerrainFar(){const st=2,N=Math.floor((GN-1)/st)+1,pos=new Float32Array(N*N*3),col=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),c=new THREE.Color();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const gi=i*st,gj=j*st,k=gj*GN+gi,x=-HW+gi*GS,z=-HW+gj*GS,h=HG[k],q=j*N+i;pos[q*3]=x;pos[q*3+1]=h<0?h*1.2-4:h;pos[q*3+2]=z;
    const hx=HG[Math.min(gj*GN+gi+1,HG.length-1)]-HG[Math.max(gj*GN+gi-1,0)],hz=HG[Math.min((gj+1)*GN+gi,HG.length-1)]-HG[Math.max((gj-1)*GN+gi,0)],sl=Math.hypot(hx,hz)/(2*GS);colorAt(x,z,h,sl,FG[k],c);col.set([c.r,c.g,c.b],q*3)}
  const idx=[];for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i;idx.push(a,a+N,a+1,a+1,a+N,a+N+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,terrainMat());m.receiveShadow=true;GFX.sc.add(m);GFX.far={m,N,st,base:pos.slice(),low:null};
  // a skirt of deep sea all round the world's edge
  const ring=new THREE.Mesh(new THREE.RingGeometry(HW*1.0,HW*5,64,1),new THREE.MeshStandardMaterial({color:0x1b4a63}));ring.rotation.x=-Math.PI/2;ring.position.y=-30;GFX.sc.add(ring)}
const NP={size:3600,n:mobile?150:220,busy:false,cx:1e9,cz:1e9};
function nearPatchStart(x,z){if(NP.busy)return;NP.busy=true;const n=NP.n,S=NP.size,st=2*S/n,cx=Math.round(x/st)*st,cz=Math.round(z/st)*st,M=n+1,cnt=M*M+4*M,pos=new Float32Array(cnt*3),col=new Float32Array(cnt*3),c=new THREE.Color();let j=0;
  const step=()=>{const t0=performance.now();while(j<M&&performance.now()-t0<7){for(let i=0;i<M;i++){const x=cx-S+i*st,z=cz-S+j*st,h=groundH(x,z),fl=gridAt(FG,x,z),q=j*M+i;pos[q*3]=x;pos[q*3+1]=h<0?h*1.2-4:h;pos[q*3+2]=z;colorAt(x,z,h,slopeAt(x,z),fl,c);col.set([c.r,c.g,c.b],q*3)}j++}
    if(j<M){requestAnimationFrame(step);return}
    // skirt round the edge so no gaps show
    let q=M*M;const idx=[];for(let jj=0;jj<n;jj++)for(let i=0;i<n;i++){const a=jj*M+i;idx.push(a,a+M,a+1,a+1,a+M,a+M+1)}
    const edges=[[...Array(M).keys()].map(i=>i),[...Array(M).keys()].map(i=>n*M+i),[...Array(M).keys()].map(i=>i*M),[...Array(M).keys()].map(i=>i*M+n)];
    for(const e of edges){const s0=q;for(const v of e){pos.set([pos[v*3],pos[v*3+1]-40,pos[v*3+2]],q*3);col.set([col[v*3],col[v*3+1],col[v*3+2]],q*3);q++}for(let k=0;k<e.length-1;k++){const a=e[k],b=e[k+1],a2=s0+k,b2=s0+k+1;idx.push(a,a2,b,b,a2,b2,a,b,a2,b,b2,a2)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(cnt*2),2));g.setIndex(idx);g.computeVertexNormals();
    if(!NP.mesh){NP.mesh=new THREE.Mesh(g,terrainMat());NP.mesh.receiveShadow=true;GFX.sc.add(NP.mesh)}else{NP.mesh.geometry.dispose();NP.mesh.geometry=g}
    NP.cx=cx;NP.cz=cz;farLower(cx,cz,S*0.97);NP.busy=false};step()}
// push the coarse terrain down under the sharp patch
function farLower(cx,cz,S){const F=GFX.far,p=F.m.geometry.attributes.position.array,N=F.N,st=F.st*GS;if(F.low)for(const q of F.low)p[q*3+1]=F.base[q*3+1];F.low=[];
  const i0=Math.max(0,Math.ceil((cx-S+HW)/st)),i1=Math.min(N-1,Math.floor((cx+S+HW)/st)),j0=Math.max(0,Math.ceil((cz-S+HW)/st)),j1=Math.min(N-1,Math.floor((cz+S+HW)/st));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*N+i;p[q*3+1]=F.base[q*3+1]-60;F.low.push(q)}F.m.geometry.attributes.position.needsUpdate=true}
function terrainTick(x,z){if(Math.max(Math.abs(x-NP.cx),Math.abs(z-NP.cz))>NP.size*0.3)nearPatchStart(x,z)}

/* ---------- clouds: puffy cumulus, and a flat deck when overcast ---------- */
function puffTex(){return new THREE.CanvasTexture(cnv(128,128,(g,w,h)=>{for(let i=0;i<26;i++){const x=24+Math.random()*80,y=40+Math.random()*50,r=12+Math.random()*26,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,0.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}}))}
function buildClouds(){const tex=puffTex();let sd=99;const RN=()=>(sd=(sd*16807)%2147483647)/2147483647;const C=[],O=[],R=[],I=[];let q=0;
  for(let i=0;i<340;i++){const cx=(RN()*2-1)*60000,cz=(RN()*2-1)*60000,n=4+(RN()*6|0),sz=500+RN()*900,r=RN();for(let k=0;k<n;k++){const p=[cx+(RN()-0.5)*sz*1.6,RN()*sz*0.35,cz+(RN()-0.5)*sz*1.6],w=sz*(0.6+RN()*0.6),sh=0.85+RN()*0.15;
    for(const [ox,oy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){C.push(...p);O.push(ox*w*0.75,oy*w*0.5,sh);R.push(r)}I.push(q,q+1,q+2,q,q+2,q+3);q+=4}}
  const g0=new THREE.BufferGeometry();g0.setAttribute('position',new THREE.Float32BufferAttribute(C,3));g0.setAttribute('off',new THREE.Float32BufferAttribute(O,3));g0.setAttribute('rr',new THREE.Float32BufferAttribute(R,1));g0.setIndex(I);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:tex},cover:{value:0.3},col:{value:new THREE.Color(1,1,1)},shade:{value:new THREE.Color(0.7,0.74,0.8)},fogC:{value:new THREE.Color()},fogN:{value:4000},fogF:{value:60000}},
    vertexShader:`#include <common>
    #include <logdepthbuf_pars_vertex>
    attribute vec3 off;attribute float rr;uniform float cover;varying vec2 vU;varying float vF,vS;uniform float fogN,fogF;
    void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);mv.xy+=off.xy;if(rr>cover)mv.z=1e9;vU=off.xy*0.5/vec2(abs(off.x),abs(off.y))+0.5;vS=off.z;gl_Position=projectionMatrix*mv;vF=smoothstep(fogN,fogF,-mv.z);
    #include <logdepthbuf_vertex>
    }`,
    fragmentShader:`#include <logdepthbuf_pars_fragment>
    uniform sampler2D map;uniform vec3 col,shade,fogC;varying vec2 vU;varying float vF,vS;
    void main(){
    #include <logdepthbuf_fragment>
    vec4 t=texture2D(map,vU);if(t.a<0.01)discard;vec3 c=mix(shade,col,clamp(vU.y*1.3,0.0,1.0))*vS;gl_FragColor=vec4(mix(c,fogC,vF),t.a*(1.0-vF*0.6));}`});
  const g=new THREE.Mesh(g0,m);g.frustumCulled=false;GFX.cloudMat=m;
  GFX.sc.add(g);GFX.clouds=g;
  const dt=new THREE.CanvasTexture(cnv(512,512,(x,w,h)=>{const im=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=fbm(i/60,j/60,5),a=clamp((v-0.32)*3.2,0,1),k=(j*w+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=235+v*20;im.data[k+3]=a*255}x.putImageData(im,0,0)}));dt.wrapS=dt.wrapT=THREE.RepeatWrapping;dt.repeat.set(30,30);
  const deck=new THREE.Mesh(new THREE.PlaneGeometry(160000,160000),new THREE.MeshLambertMaterial({map:dt,transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:0.95}));deck.rotation.x=-Math.PI/2;GFX.sc.add(deck);GFX.deck=deck}
const WXK={clear:{c:0,deck:0,base:1800,vis:70000},few:{c:0.25,deck:0,base:1500,vis:60000},scattered:{c:0.6,deck:0,base:1300,vis:45000},broken:{c:0.85,deck:0.55,base:1100,vis:30000},overcast:{c:0.4,deck:1,base:900,vis:16000},rain:{c:0.5,deck:1,base:600,vis:7000,rain:1},storm:{c:0.7,deck:1,base:500,vis:4500,rain:2},fog:{c:0,deck:0.0,base:300,vis:1200}};
function applyWx(){const W=WXK[WX.kind]||WXK.few;GFX.cloudMat.uniforms.cover.value=W.c;GFX.clouds.position.y=W.base;GFX.deck.visible=W.deck>0;GFX.deck.material.opacity=0.55+W.deck*0.42;GFX.deck.position.y=W.base+250;GFX.rainOn=W.rain||0;WX.vis=W.vis;WX.base=W.base;WX.deckK=W.deck}

/* ---------- trees, in chunks so far-off ones can be skipped ---------- */
function treeGeo(kind){const parts=[];const add=(g,shade)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const v=shade(p.getX(i),p.getY(i),p.getZ(i));c.push(v,v,v)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.deleteAttribute('uv');parts.push(g)};
  if(kind==='pine'){[[3.4,6,3.4],[2.6,5,6.2],[1.7,4.2,9]].forEach(([r,h,y],i)=>{const g=new THREE.ConeGeometry(r,h,8,1);g.translate(0,y+h/2-1,0);add(g,(x,yy,z)=>0.6+0.4*Math.min(1,Math.hypot(x,z)/r)+i*0.05)});const t=new THREE.CylinderGeometry(0.3,0.4,3,5);t.translate(0,1.5,0);add(t,()=>0.35)}
  else{for(const [x,y,z,r] of [[0,7,0,3.4],[1.8,6,0.7,2.4],[-1.6,6.3,-0.6,2.5],[0.3,8.8,0.3,2.3]]){const g=new THREE.IcosahedronGeometry(r,1);g.translate(x,y,z);add(g,(px,py)=>clamp(0.5+(py-4.5)/8,0.45,1.05))}const t=new THREE.CylinderGeometry(0.3,0.45,4.5,5);t.translate(0,2.2,0);add(t,()=>0.35)}
  let n=0;for(const g of parts)n+=g.attributes.position.count;const P=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;for(const g of parts){g.computeVertexNormals();P.set(g.attributes.position.array,o*3);C.set(g.attributes.color.array,o*3);o+=g.attributes.position.count}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));G.setAttribute('color',new THREE.BufferAttribute(C,3));G.computeVertexNormals();return G}
function buildTrees(){const geos={pine:treeGeo('pine'),leaf:treeGeo('leaf')},mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95}),CH=8,cs=2*HW/CH,M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Sv=V(1,1,1),P=V(0,0,0),col=new THREE.Color(),Y=V(0,1,0);GFX.treeChunks=[];
  const per=mobile?380:800;let sd=5;const RN=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let cj=0;cj<CH;cj++)for(let ci=0;ci<CH;ci++){const list={pine:[],leaf:[]};for(let t=0;t<per*6&&list.pine.length+list.leaf.length<per;t++){const x=-HW+(ci+RN())*cs,z=-HW+(cj+RN())*cs,f=forestAt(x,z);if(f<0.52&&RN()>0.04)continue;const h=gridAt(HG,x,z),fl=gridAt(FG,x,z);if(h<6||h>1650||fl>0.05)continue;if(onRunway(x,z))continue;if(TOWNPTS.some(p=>Math.hypot(x-p[0],z-p[1])<p[2]))continue;
      const pine=h>500||RN()<0.35;list[pine?'pine':'leaf'].push([x,groundH(x,z)-0.3,z,0.7+RN()*0.8,RN()*6.28,RN()])}
    const grp=[];for(const k of ['pine','leaf']){const L=list[k];if(!L.length)continue;const g=geos[k].clone();const im=new THREE.InstancedMesh(g,mat,L.length);L.forEach((t,i)=>{Q.setFromAxisAngle(Y,t[4]);Sv.set(t[3],t[3]*(0.85+t[5]*0.4),t[3]);P.set(t[0],t[1],t[2]);M.compose(P,Q,Sv);im.setMatrixAt(i,M);im.setColorAt(i,k==='pine'?col.setHSL(0.28+t[5]*0.05,0.4,0.17+t[5]*0.06):col.setHSL(0.2+t[5]*0.1,0.45,0.2+t[5]*0.1))});
      g.boundingSphere=new THREE.Sphere(V(-HW+(ci+0.5)*cs,400,-HW+(cj+0.5)*cs),cs*0.75);im.castShadow=!mobile;im.receiveShadow=false;GFX.sc.add(im);grp.push(im)}
    GFX.treeChunks.push({x:-HW+(ci+0.5)*cs,z:-HW+(cj+0.5)*cs,m:grp})}}

/* ---------- towns next to the bigger airfields ---------- */
const TOWNPTS=[];
function winTex(lit){return ctex(cnv(64,128,(g,w,h)=>{g.fillStyle=lit?'#000':'#b9b4aa';g.fillRect(0,0,w,h);for(let y=6;y<h;y+=12)for(let x=4;x<w;x+=10){const on=Math.random()<0.45;g.fillStyle=lit?(on?`rgba(255,${200+Math.random()*40|0},140,1)`:'#000'):(Math.random()<0.5?'#3d4e5e':'#56697b');g.fillRect(x,y,6,7)}}),[1,1])}
function buildTowns(){let sd=21;const RN=()=>(sd=(sd*16807)%2147483647)/2147483647;const kinds=[[12,3],[28,7],[70,16]],maps=kinds.map(()=>winTex(false)),lit=kinds.map(()=>winTex(true));GFX.townMats=[];
  const lists=kinds.map(()=>[]);for(const a of APTS){if(!a.city&&a.kind!=='home')continue;
    // the town sits beside the airfield, off to the side of the runway
    for(const sgn of [1,-1]){const tx=a.x+a.r[0]*sgn*2600,tz=a.z+a.r[1]*sgn*2600;if(gridAt(HG,tx,tz)<8)continue;const R0=a.kind==='intl'?1500:a.city?1100:600;TOWNPTS.push([tx,tz,R0+200]);
      for(let i=0;i<(a.kind==='intl'?520:a.city?320:120);i++){const ang=RN()*6.283,d=Math.pow(RN(),0.7)*R0,x=Math.round((tx+Math.cos(ang)*d)/40)*40,z=Math.round((tz+Math.sin(ang)*d)/40)*40,h=gridAt(HG,x,z);if(h<4||gridAt(FG,x,z)>0.02||slopeAt(x,z)>0.25)continue;
        const core=1-d/R0,k=core>0.7&&RN()<0.5?2:core>0.35&&RN()<0.6?1:0;lists[k].push([x,groundH(x,z),z,14+RN()*16,RN(),k]);}break}}
  const M=new THREE.Matrix4(),col=new THREE.Color();kinds.forEach(([hh,rep],k)=>{const L=lists[k];if(!L.length)return;const g=new THREE.BoxGeometry(1,1,1);g.translate(0,0.5,0);const t=maps[k];t.repeat.set(2,rep);const tl=lit[k];tl.repeat.set(2,rep);
    const m=new THREE.MeshStandardMaterial({map:t,emissiveMap:tl,emissive:0xffffff,emissiveIntensity:0,roughness:0.75,metalness:0.1});GFX.townMats.push(m);const roofM=new THREE.MeshStandardMaterial({color:0x5a5650,roughness:0.9});
    const im=new THREE.InstancedMesh(g,[m,m,roofM,roofM,m,m],L.length);L.forEach((b,i)=>{const w=b[3],h=hh*(0.7+b[4]*0.8);M.makeScale(w,h,w*(0.8+b[4]*0.5));M.setPosition(b[0],b[1]-1,b[2]);im.setMatrixAt(i,M);im.setColorAt(i,col.setHSL(0.08+b[4]*0.06,0.12,0.75+b[4]*0.2))});im.castShadow=true;im.receiveShadow=true;GFX.sc.add(im)})}

/* ---------- airfields: runway with markings, taxiway, apron, terminal, tower, hangars, lights, PAPI, windsock ---------- */
function runwayTex(a){const E=a.ends,L=a.len,Wd=a.wid,px=Math.max(128,Math.round(Wd*4)),py=Math.min(8192,Math.round(L*2.2)),sc=py/L,c=cnv(px,py,(g,w,h)=>{g.fillStyle='#3b3d41';g.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){const v=45+Math.random()*30|0;g.fillStyle=`rgba(${v},${v},${v+3},0.5)`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
    // tyre marks in the touchdown zones
    g.fillStyle='rgba(15,15,15,0.35)';for(const y0 of [h-300*sc,0])for(let i=0;i<60;i++)g.fillRect(w*0.35+Math.random()*w*0.3,y0+Math.random()*300*sc,2+Math.random()*3,20+Math.random()*80);
    g.fillStyle='#e8e8e8';const ew=Math.max(2,0.9*w/Wd);g.fillRect(ew,0,ew,h);g.fillRect(w-2*ew,0,ew,h);
    for(let y=60*sc;y<h-60*sc;y+=50*sc)g.fillRect(w/2-ew/2,y,ew,30*sc);
    const num=(t,y,flip)=>{g.save();g.translate(w/2,y);if(flip)g.rotate(Math.PI);g.font=`bold ${Math.round(Math.min(w*0.42,18*sc))}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,0);g.restore()};
    for(const [end,flip] of [[0,false],[1,true]]){const y0=flip?0:h,dir=flip?1:-1;const bars=Math.min(12,Math.max(4,Math.round(Wd/4)));for(let b=0;b<bars;b++){const bw=w*0.8/bars;g.fillRect(w*0.1+b*bw+bw*0.15,y0+dir*(6*sc)-(flip?0:30*sc),bw*0.7,30*sc)}
      num(E[end].num,y0+dir*60*sc,flip);if(L>900){for(const d of [150,300,450])if(d<L/2-60){for(const s of [-1,1])g.fillRect(w/2+s*w*0.22-w*0.05,y0+dir*d*sc-(flip?0:22*sc),w*0.1,22*sc)}for(const s of [-1,1])g.fillRect(w/2+s*w*0.25-w*0.08,y0+dir*300*sc-(flip?0:45*sc),w*0.16,45*sc)}}});
  return ctex(c)}
function lightsPts(pts,color,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const m=new THREE.PointsMaterial({color,size,sizeAttenuation:false,transparent:true,opacity:0.2,depthWrite:false,blending:THREE.AdditiveBlending,map:GFX.dot||(GFX.dot=new THREE.CanvasTexture(cnv(32,32,(x)=>{const gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.3,'rgba(255,255,255,0.8)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,32,32)})))});const p=new THREE.Points(g,m);p.frustumCulled=false;(GFX.lights=GFX.lights||[]).push(p);return p}
function buildAirport(a){const G=new THREE.Group();G.position.set(a.x,a.elev,a.z);G.rotation.y=-a.hdg*DEG;GFX.sc.add(G);a.G=G;
  // local frame: -Z is the runway heading, +X is to the right
  const std=(c,ro,me,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:ro??0.8,metalness:me||0},o||{}));
  const rw=new THREE.Mesh(new THREE.PlaneGeometry(a.wid,a.len),std(0xffffff,0.85,0,{map:runwayTex(a)}));rw.rotation.x=-Math.PI/2;rw.position.y=0.12;rw.receiveShadow=true;G.add(rw);
  const shoulder=new THREE.Mesh(new THREE.PlaneGeometry(a.wid+10,a.len+60),std(0x55564f,0.95));shoulder.rotation.x=-Math.PI/2;shoulder.position.y=0.06;G.add(shoulder);
  const tw=a.len<800?0:a.wid*0.5+90,asp=std(0x45474b,0.9);if(tw){const t=new THREE.Mesh(new THREE.PlaneGeometry(18,a.len-80),asp);t.rotation.x=-Math.PI/2;t.position.set(-tw,0.1,0);G.add(t);for(const z of [-a.len/2+40,0,a.len/2-40]){const c=new THREE.Mesh(new THREE.PlaneGeometry(tw,16),asp);c.rotation.x=-Math.PI/2;c.position.set(-tw/2,0.09,z);G.add(c)}}
  const apW=a.kind==='intl'?520:a.city?300:140,apD=a.kind==='intl'?200:110,apX=-(tw||a.wid/2+20)-apD/2-12;const ap=new THREE.Mesh(new THREE.PlaneGeometry(apD,apW),std(0x5d5f63,0.9));ap.rotation.x=-Math.PI/2;ap.position.set(apX,0.11,a.len*0.05);ap.receiveShadow=true;G.add(ap);a.apron={x:apX,z:a.len*0.05};
  // terminal, tower and hangars
  const glass=std(0x2a3a4a,0.1,0.6,{envMapIntensity:1.2}),wall=std(0xd8d8d2,0.7),roof=std(0x8a8f96,0.6,0.4);
  if(a.city||a.kind==='home'){const tl=apW*0.7,tb=new THREE.Mesh(new THREE.BoxGeometry(40,14,tl),wall);tb.position.set(apX-apD/2-24,7,a.len*0.05);tb.castShadow=tb.receiveShadow=true;G.add(tb);const gl=new THREE.Mesh(new THREE.BoxGeometry(41,7,tl*0.98),glass);gl.position.set(apX-apD/2-24,8.5,a.len*0.05);G.add(gl);
    const tower=new THREE.Group();const sh=new THREE.Mesh(new THREE.CylinderGeometry(3,4,32,12),wall);sh.position.y=16;tower.add(sh);const cab=new THREE.Mesh(new THREE.CylinderGeometry(6,5,5,12),glass);cab.position.y=34.5;tower.add(cab);const cr=new THREE.Mesh(new THREE.CylinderGeometry(6.6,6.6,1,12),roof);cr.position.y=37.5;tower.add(cr);tower.position.set(apX-apD/2-30,0,a.len*0.05+tl/2+40);tower.traverse(o=>o.castShadow=true);G.add(tower);a.towerL=V(apX-apD/2-30,40,a.len*0.05+tl/2+40)}
  else a.towerL=V(apX-40,12,a.len*0.05+60);
  const hg=new THREE.CylinderGeometry(14,14,30,16,1,false,0,Math.PI);roof.side=THREE.DoubleSide;for(let k=0;k<(a.kind==='intl'?3:1);k++){const h=new THREE.Mesh(hg,roof);h.rotation.set(0,0,Math.PI/2);h.position.set(apX-apD/2+6,0,a.len*0.05-apW/2-30-k*36);h.castShadow=true;G.add(h)}
  // windsock
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.12,7,6),std(0xdddddd,0.5));pole.position.set(a.wid/2+40,3.5,-a.len/2+260);G.add(pole);const sock=new THREE.Mesh(new THREE.ConeGeometry(0.6,3.2,10,1,true),std(0xff6a1a,0.7,0,{side:THREE.DoubleSide}));sock.rotation.x=Math.PI/2;const sg=new THREE.Group();sg.position.set(a.wid/2+40,6.8,-a.len/2+260);sock.position.z=1.6;sg.add(sock);G.add(sg);a.sock=sg;
  // lights: edges, thresholds, ends, approach bars
  const edge=[],thr=[],end=[],appr=[];for(let z=-a.len/2;z<=a.len/2;z+=60)for(const s of [-1,1])edge.push(s*(a.wid/2+1.5),0.5,z);for(let x=-a.wid/2;x<=a.wid/2;x+=3){thr.push(x,0.5,a.len/2+1);end.push(x,0.5,-a.len/2-1);thr.push(x,0.5,-a.len/2-2);end.push(x,0.5,a.len/2+2)}
  if(a.ils)for(const dirS of [1,-1])for(let d=60;d<=600;d+=60)for(let x=-6;x<=6;x+=3)appr.push(x,0.8+d*0.002,dirS*(a.len/2+d));
  G.add(lightsPts(edge,0xfff2d0,5));const tp=lightsPts(thr,0x40ff70,6);G.add(tp);const ep=lightsPts(end,0xff3030,6);G.add(ep);if(appr.length)G.add(lightsPts(appr,0xfff6e0,6));
  // PAPI: four lights left of each runway end, 300 m in; colours set every frame from your angle
  a.papi=[];for(const [k,dirS] of [[0,1],[1,-1]]){const units=[];for(let u=0;u<4;u++){const m=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.8,0.6),new THREE.MeshBasicMaterial({color:0xffffff}));m.position.set(-dirS*(a.wid/2+15+u*9),0.6,dirS*(a.len/2-300));G.add(m);units.push(m)}a.papi.push({end:k,units})}
  // a few parked planes on the apron (added once the aircraft builders exist)
  a.parkN=a.kind==='intl'?4:a.city?2:1}
function papiTick(camPos){for(const a of APTS){if(!a.papi)continue;const d0=Math.hypot(camPos.x-a.x,camPos.z-a.z);if(d0>15000)continue;for(const p of a.papi){const E=a.ends[p.end],tx=E.tx+E.dx*300,tz=E.tz+E.dz*300,dist=Math.hypot(camPos.x-tx,camPos.z-tz),ang=Math.atan2(camPos.y-a.elev,dist)*RAD;
  p.units.forEach((u,i)=>{const lim=[3.5,3.17,2.83,2.5][i];u.material.color.setHex(ang>lim?0xffffff:0xff2a1a)})}}}
function buildRain(){const n=2600,pos=new Float32Array(n*6);for(let i=0;i<n;i++){const x=(Math.random()-0.5)*120,y=Math.random()*80-20,z=(Math.random()-0.5)*120;pos.set([x,y,z,x,y-1.6,z],i*6)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaab4c0,transparent:true,opacity:0.35}));l.frustumCulled=false;l.visible=false;GFX.sc.add(l);GFX.rain=l}

/* ---------- time of day ---------- */
function sunDirAt(hour){const a=(hour-6)/12*Math.PI,el=Math.sin(a)*1.05,az=Math.cos(a);const d=V(az*0.85,el,-0.35-0.2*Math.sin(a));return d.normalize()}
let ENVK='';
function lightingTick(hour){const d=sunDirAt(hour),day=clamp((d.y+0.08)/0.3,0,1),W=WXK[WX.kind]||WXK.few,cl=W.deck*0.85+(W.rain?0.1:0);GFX.day=day;
  const u=GFX.sky.material.uniforms;u.sunDir.value.copy(d);u.day.value=day;u.cloud.value=cl;u.haze.value=WX.kind==='fog'?0.85:0;
  GFX.sun.intensity=(d.y>0?1.25*clamp(d.y*3,0,1):0)*(1-cl*0.7);const tw=clamp(1-Math.abs(d.y)*4,0,1);GFX.sun.color.setRGB(1,0.92-0.32*tw,0.85-0.5*tw);GFX.hemi.intensity=0.08+0.32*day;
  GFX.hemi.color.setRGB(0.55+0.3*day,0.62+0.3*day,0.75+0.25*day);GFX.r.toneMappingExposure=0.62+0.2*day+(1-day)*0.3;
  const fc=new THREE.Color().setRGB(0.03,0.04,0.07).lerp(new THREE.Color(0.66,0.78,0.9),day);if(cl>0)fc.lerp(new THREE.Color(0.55,0.58,0.62).multiplyScalar(0.2+0.8*day),cl*0.7);if(tw>0&&d.y>-0.1)fc.lerp(new THREE.Color(0.95,0.62,0.42),tw*0.35);if(WX.kind==='fog')fc.setRGB(0.7,0.72,0.74).multiplyScalar(0.15+0.85*day);
  GFX.sc.fog.color.copy(fc);GFX.sc.fog.near=Math.min(2500,WX.vis*0.08);GFX.sc.fog.far=WX.vis;
  {const u=GFX.cloudMat.uniforms;u.col.value.setRGB(0.25+0.75*day,0.25+0.72*day-tw*0.1,0.28+0.72*day-tw*0.2);u.shade.value.copy(u.col.value).multiplyScalar(0.72-cl*0.2);u.fogC.value.copy(fc);u.fogN.value=GFX.sc.fog.near;u.fogF.value=GFX.sc.fog.far}GFX.deck.material.color.setRGB(0.2+0.75*day,0.2+0.75*day,0.22+0.75*day);
  const night=1-day;for(const p of GFX.lights)p.material.opacity=0.12+0.88*night;for(const m of GFX.townMats)m.emissiveIntensity=night*1.4;
  const k=Math.round(hour*4)+'|'+WX.kind;if(k!==ENVK){ENVK=k;updateEnv()}}
