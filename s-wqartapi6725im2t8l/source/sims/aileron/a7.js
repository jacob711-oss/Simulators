/* ---------- Real Earth: satellite imagery on real elevation, with every airport in the world ----------
   Imagery: Sentinel-2 cloudless by EOX (s2maps.eu), contains modified Copernicus Sentinel data.
   Elevation: Terrain Tiles (AWS open data, Mapzen terrarium). Airports: OurAirports (public domain). */
const WQ=new URLSearchParams(location.search);
const WORLD=WQ.get('world')?{id:WQ.get('world').toUpperCase(),end:WQ.get('end'),ac:WQ.get('ac')||'wren',start:WQ.get('start')||'rwy'}:null;
const RE=6378137,WO={lat:0,lon:0,k:1};let WLIST=null;
async function wLoad(){if(WLIST)return WLIST;const r=await fetch('wapts.json');if(!r.ok)throw new Error('airport list '+r.status);WLIST=await r.json();return WLIST}
function ll2xz(lat,lon){return[(lon-WO.lon)*DEG*RE*WO.k,-(lat-WO.lat)*DEG*RE]}
function xz2ll(x,z){return[WO.lat-z/(RE*DEG),WO.lon+x/(RE*DEG*WO.k)]}
const tX=(lon,z)=>(lon+180)/360*Math.pow(2,z),tY=(lat,z)=>{const r=lat*DEG;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*Math.pow(2,z)};
const tLon=(x,z)=>x/Math.pow(2,z)*360-180,tLat=(y,z)=>{const n=Math.PI-2*Math.PI*y/Math.pow(2,z);return RAD*Math.atan(Math.sinh(n))};
const IMGS=[(z,x,y)=>`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`];
let IMGSRC=0;const IMG=(z,x,y)=>IMGS[IMGSRC](z,x,y);
async function loadSat(z,x,y){for(let k=0;k<IMGS.length;k++){const s=(IMGSRC+k)%IMGS.length,im=await loadImg(IMGS[s](z,x,y));if(im){if(s!==IMGSRC)IMGSRC=s;return im}}return null}
const DEM=(z,x,y)=>`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
function loadImg(url){return new Promise(res=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=url})}
/* airports near the start become the game's airports */
function wApt(e){const [id,name,lat,lon,ef,type,iata,city,cc,R]=e;const rs=R.slice().sort((a,b)=>(/ASP|CON|PEM|BIT/.test(b[4])-/ASP|CON|PEM|BIT/.test(a[4]))||b[2]-a[2]);
  if(WORLD&&id===WORLD.id&&WORLD.end){const k=rs.findIndex(r=>r[0]===WORLD.end||r[1]===WORLD.end);if(k>0)rs.unshift(rs.splice(k,1)[0])}
  const mk=r=>{let x,z,h,len=r[2]*0.3048;if(r[5]){const p=ll2xz(r[5][0],r[5][1]),q=ll2xz(r[5][2],r[5][3]);x=(p[0]+q[0])/2;z=(p[1]+q[1])/2;h=wrap360(Math.atan2(q[0]-p[0],-(q[1]-p[1]))*RAD);const L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L>300)len=Math.max(len,L)}
    else{[x,z]=ll2xz(lat,lon);h=r[6]!=null?r[6]:(parseInt(r[0])||9)*10}
    return{x,z,hdg:h,len,wid:r[3]>0?Math.max(15,Math.min(60,r[3]*0.3048)):(len>2500?45:len>1700?30:20),le:r[0],he:r[1],soft:!/ASP|CON|PEM|BIT/.test(r[4])}};
  const m=mk(rs[0]),elev=Math.max(1,ef*0.3048),d=[Math.sin(m.hdg*DEG),-Math.cos(m.hdg*DEG)];
  const a={name:name.replace(/ (International )?Airport$/,'').slice(0,34)||id,code:id,x:m.x,z:m.z,len:m.len,wid:m.wid,hdg:m.hdg,elev,city:type===3,kind:type===3?'intl':'',d,r:[Math.cos(m.hdg*DEG),Math.sin(m.hdg*DEG)],R:m.len/2+1100,ils:m.len>=1500&&!m.soft,side:type>=2?260:120,surfSoft:m.soft,world:{lat,lon,iata,city,cc,type,le:m.le,he:m.he},xr:rs.slice(1).map(mk)};
  a.ends=rwyEnds(a);if(m.le)a.ends[0].num=m.le.slice(0,3);if(m.he)a.ends[1].num=m.he.slice(0,3);return a}
/* ground height: elevation tiles (near detail first), flattened on airfields */
const TL={near:new Map(),far:new Map(),NZ:13,FZ:10,ring:3,busy:0,q:[]};
function demAt(map,z,lat,lon){const fx=tX(lon,z),fy=tY(lat,z),x=Math.floor(fx),y=Math.floor(fy),t=map.get(z+'/'+x+'/'+y);if(!t||!t.h)return null;
  const px=Math.min(254.999,Math.max(0,(fx-x)*256-0.5)),py=Math.min(254.999,Math.max(0,(fy-y)*256-0.5)),i=px|0,j=py|0,u=px-i,v=py-j,k=j*256+i,H=t.h;
  return(H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+256]*(1-u)+H[k+257]*u)*v}
function rawEarth(x,z){const [lat,lon]=xz2ll(x,z);let h=demAt(TL.near,TL.NZ,lat,lon);if(h==null)h=demAt(TL.far,TL.FZ,lat,lon);return h==null?0:h}
function flatAt(x,z){let best=null;for(const a of APTS){const dx=x-a.x,dz=z-a.z;if(dx>a.R+2000||dx<-a.R-2000||dz>a.R+2000||dz<-a.R-2000)continue;
    const rs=[{x:a.x,z:a.z,hdg:a.hdg,len:a.len,wid:a.wid,lat:a.side+180},...(a.xr||[]).map(r=>({x:r.x,z:r.z,hdg:r.hdg,len:r.len,wid:r.wid,lat:60}))];
    for(const r of rs){const ex=x-r.x,ez=z-r.z,s=Math.sin(r.hdg*DEG),c=-Math.cos(r.hdg*DEG),u=ex*s+ez*c,v=ex*-c+ez*s,ou=Math.max(0,Math.abs(u)-r.len/2-150),ov=Math.max(0,Math.abs(v)-r.wid/2-r.lat),o=Math.hypot(ou,ov);if(o<400){const w=o<=0?1:1-o/400;if(!best||w>best.w)best={w,e:a.elev}}}}
  return best}
function earthH(x,z){const h=rawEarth(x,z),f=flatAt(x,z);if(!f)return h;const w=f.w*f.w*(3-2*f.w);return h+(f.e-h)*w}
/* tiles: a mesh per map tile, coloured from the satellite picture */
function farMatPatch(m){m.onBeforeCompile=sh=>{sh.uniforms.uR=TL.uR;sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vec4 wq=modelMatrix*vec4(transformed,1.0);float dd=length(wq.xz-cameraPosition.xz);transformed.y-=45.0*(1.0-smoothstep(uR.value*0.85,uR.value,dd));\n#include <project_vertex>').replace('void main() {','uniform float uR;\nvoid main() {')}}
function tileKey(z,x,y){return z+'/'+x+'/'+y}
async function tileMake(L,map,z,x,y,N,sharp){const key=tileKey(z,x,y);const t={z,x,y,h:null,mesh:null,dead:false};map.set(key,t);
  const dem=await loadImg(DEM(z,x,y));if(t.dead)return;if(dem){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(dem,0,0);try{const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let i=0;i<65536;i++)H[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;t.h=H}catch(e){t.h=new Float32Array(65536)}}else t.h=new Float32Array(65536);
  // picture: start with a colour from the heights, then paint the satellite tiles over it
  const IZ=sharp?2:1,S=256<<IZ,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),im=g.createImageData(S,S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const h=t.h[((j>>IZ)*256)+(i>>IZ)],k=(j*S+i)*4;if(h<=0){im.data[k]=24;im.data[k+1]=58;im.data[k+2]=84}else{const s=Math.min(1,h/2500);im.data[k]=70+s*90;im.data[k+1]=96+s*50;im.data[k+2]=52+s*80}im.data[k+3]=255}g.putImageData(im,0,0);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const M=N+3,pos=new Float32Array(M*M*3),uv=new Float32Array(M*M*2),idx=[];
  for(let j=-1;j<=N+1;j++)for(let i=-1;i<=N+1;i++){const ii=Math.min(N,Math.max(0,i)),jj=Math.min(N,Math.max(0,j)),lon=tLon(x+ii/N,z),lat=tLat(y+jj/N,z),[px,pz]=ll2xz(lat,lon);
    const fx=ii/N*256,fy=jj/N*256,hi=Math.min(255,fx|0),hj=Math.min(255,fy|0);let h=L==='near'?earthH(px,pz):t.h[hj*256+hi];if(L==='near'){}else{const f=flatAt(px,pz);if(f)h+=(f.e-h)*f.w}
    if(i!==ii||j!==jj)h-=30;const k=(j+1)*M+(i+1);pos[k*3]=px;pos[k*3+1]=Math.max(h,-60);pos[k*3+2]=pz;uv[k*2]=ii/N;uv[k*2+1]=1-jj/N}
  for(let j=0;j<M-1;j++)for(let i=0;i<M-1;i++){const a=j*M+i,b=a+1,c2=a+M,d=c2+1;idx.push(a,c2,b,b,c2,d)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.97,metalness:0,envMapIntensity:0.35});if(L==='far')farMatPatch(mat);
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=L==='near';mesh.renderOrder=L==='far'?-1:0;GFX.sc.add(mesh);t.mesh=mesh;t.ready=true;
  // satellite picture (one zoom level sharper, 2 by 2)
  let got=0;const n=1<<IZ,R=[...Array(n).keys()];await Promise.all(R.flatMap(b=>R.map(async a=>{const im2=await loadSat(z+IZ,x*n+a,y*n+b);if(im2&&!t.dead){g.drawImage(im2,a*S/n,b*S/n,S/n,S/n);got++;if(got%4===0)tex.needsUpdate=true}})));if(got&&!t.dead)tex.needsUpdate=true;if(!got)TL.noImg=(TL.noImg||0)+1}
function tileDrop(map,key){const t=map.get(key);if(!t)return;t.dead=true;if(t.mesh){GFX.sc.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.map&&t.mesh.material.map.dispose();t.mesh.material.dispose()}map.delete(key)}
function tilesUpdate(x,z){const [lat,lon]=xz2ll(x,z);const want=[];
  for(const [L,map,Z,N,r] of [['near',TL.near,TL.NZ,40,TL.ring],['far',TL.far,TL.FZ,28,3]]){const cx=Math.floor(tX(lon,Z)),cy=Math.floor(tY(lat,Z)),keep=new Set();
    for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const k=tileKey(Z,cx+i,cy+j);keep.add(k);if(!map.has(k))want.push([Math.hypot(i,j)+(L==='far'?1.5:0),L,map,Z,cx+i,cy+j,N,L==='near'&&Math.abs(i)<=1&&Math.abs(j)<=1])}
    for(const k of [...map.keys()]){const t=map.get(k);if(!keep.has(k)&&(Math.abs(t.x-cx)>r+1||Math.abs(t.y-cy)>r+1))tileDrop(map,k)}}
  want.sort((a,b)=>a[0]-b[0]);TL.q=want}
function tilesPump(){while(TL.busy<8&&TL.q.length){const [,L,map,Z,x,y,N,sh]=TL.q.shift();if(map.has(tileKey(Z,x,y)))continue;TL.busy++;tileMake(L,map,Z,x,y,N,sh).catch(e=>console.warn(e)).finally(()=>TL.busy--)}}
function nearReady(x,z){const [lat,lon]=xz2ll(x,z),cx=Math.floor(tX(lon,TL.NZ)),cy=Math.floor(tY(lat,TL.NZ));for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const t=TL.near.get(tileKey(TL.NZ,cx+i,cy+j));if(!t||!t.ready)return false}return true}
/* every airport on Earth: the ones within reach are added as you fly, far ones are removed */
const WA={on:new Map()};
function wAptDrop(a){if(a.G){GFX.sc.remove(a.G);a.G.traverse(o=>{if(o.geometry)o.geometry.dispose()})}if(a.parked)GFX.sc.remove(a.parked);a.parked=null;const i=APTS.indexOf(a);if(i>=0)APTS.splice(i,1);WA.on.delete(a.code)}
function wAptsUpdate(build){if(!WLIST)return;const P=GAME.P,px=P?P.pos.x:0,pz=P?P.pos.z:0,[lat,lon]=xz2ll(px,pz),dl=1.0,dn=1.0/Math.max(0.15,Math.cos(lat*DEG));
  const cand=[];for(const e of WLIST){if(Math.abs(e[2]-lat)>dl||Math.abs(e[3]-lon)>dn)continue;const [x,z]=ll2xz(e[2],e[3]),d=Math.hypot(x-px,z-pz);if(d<95000)cand.push({e,d,sc:d-(e[5]-1)*25000})}
  cand.sort((a,b)=>a.sc-b.sc);const want=new Set(cand.slice(0,70).map(o=>o.e[0]));if(WORLD)want.add(WORLD.id);if(GAME.nav&&GAME.nav.a)want.add(GAME.nav.a.code);
  for(const a of APTS.slice()){if(!want.has(a.code)){const d=Math.hypot(a.x-px,a.z-pz);if(d>125000)wAptDrop(a)}}
  const added=[];for(const o of cand.slice(0,70)){if(WA.on.has(o.e[0]))continue;const a=wApt(o.e);APTS.push(a);WA.on.set(a.code,a);added.push(a);if(build)try{buildAirport(a)}catch(err){console.warn(err)}}
  // ground under new airfields must be re-made flat
  if(build&&added.length)for(const [k,t] of [...TL.near]){const [la,lo]=[tLat(t.y+0.5,t.z),tLon(t.x+0.5,t.z)],[tx,tz]=ll2xz(la,lo);if(added.some(a=>Math.hypot(a.x-tx,a.z-tz)<a.R+6000))tileDrop(TL.near,k)}
  return added}
function wRecentre(){const P=GAME.P;if(!P)return;const dx=P.pos.x,dz=P.pos.z,[lat,lon]=xz2ll(dx,dz);WO.lat=lat;WO.lon=lon;WO.k=Math.cos(lat*DEG);
  P.pos.x-=dx;P.pos.z-=dz;GFX.cam.position.x-=dx;GFX.cam.position.z-=dz;for(const t of TR.list){t.x-=dx;t.z-=dz}for(const w of ROUTE.wps){w.x-=dx;w.z-=dz}try{routeMarkers()}catch(e){}
  for(const a of APTS.slice())wAptDrop(a);for(const k of [...TL.near.keys()])tileDrop(TL.near,k);for(const k of [...TL.far.keys()])tileDrop(TL.far,k);
  TL.uR.value=(TL.ring+0.5)*40075016*WO.k/Math.pow(2,TL.NZ);WIMG=null;wAptsUpdate(true);if(GAME.nav&&GAME.nav.a&&!APTS.includes(GAME.nav.a))GAME.nav.a=APTS[0];toast('Map re-centred',1.2)}
let WIMG=null;
/* switch the game to Real Earth before anything is built */
async function worldSetup(){const L=$('loadTxt');L.textContent='Loading the world’s airports';const list=await wLoad();const me=list.find(e=>e[0]===WORLD.id);if(!me)throw new Error('Airport '+WORLD.id+' not found');
  WO.lat=me[2];WO.lon=me[3];WO.k=Math.cos(WO.lat*DEG);
  APTS.length=0;wAptsUpdate(false);if(APTS[0].code!==WORLD.id){const i=APTS.findIndex(a=>a.code===WORLD.id);if(i>0)APTS.unshift(APTS.splice(i,1)[0])}
  TL.uR={value:(TL.ring+0.5)*40075016*WO.k/Math.pow(2,TL.NZ)};
  groundH=(x,z)=>earthH(x,z);
  buildTerrainFar=()=>{GFX.far={m:{geometry:{attributes:{position:{array:[]}}}},N:0,st:1}};buildTrees=()=>{GFX.treeChunks=[]};buildTowns=()=>{GFX.townMats=GFX.townMats||[]};
  farLower=()=>{};terrainTick=(x,z)=>{};
  nearPatchStart=(x,z)=>{NP.busy=true;NP.cx=x;NP.cz=z;tilesUpdate(x,z);const t0=performance.now();const w=()=>{tilesPump();const l=$('loadTxt');if(l)l.textContent='Loading satellite imagery and terrain';if(nearReady(x,z)||performance.now()-t0>20000)NP.busy=false;else setTimeout(w,150)};w()};
  // map pictures: satellite view of the area around the start
  worldImage=()=>{if(WIMG)return WIMG;const n=1024,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.fillStyle='#16324a';g.fillRect(0,0,n,n);WIMG=c;
    const z=10,[la0,lo0]=xz2ll(-HW,-HW),[la1,lo1]=xz2ll(HW,HW),x0=Math.floor(tX(lo0,z)),x1=Math.floor(tX(lo1,z)),y0=Math.floor(tY(la0,z)),y1=Math.floor(tY(la1,z));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)loadSat(z,x,y).then(im=>{if(!im)return;const [pa,pb]=ll2xz(tLat(y,z),tLon(x,z)),[qa,qb]=ll2xz(tLat(y+1,z),tLon(x+1,z)),k=n/(2*HW);g.drawImage(im,(pa+HW)*k,(pb+HW)*k,(qa-pa)*k,(qb-pb)*k)});return c};
  setInterval(()=>{if(GAME.P&&(GAME.mode==='fly'||GAME.mode==='load')){if(GAME.mode==='fly'&&Math.hypot(GAME.P.pos.x,GAME.P.pos.z)>140000)wRecentre();tilesUpdate(GFX.cam.position.x,GFX.cam.position.z);if(GFX.clouds){GFX.clouds.position.x=Math.round(GFX.cam.position.x/20000)*20000;GFX.clouds.position.z=Math.round(GFX.cam.position.z/20000)*20000}}},700);setInterval(()=>{if(GAME.mode==='fly')wAptsUpdate(true)},3000);setInterval(tilesPump,120)}
(()=>{const ob=boot;boot=async function(){if(WORLD){try{await worldSetup()}catch(e){$('loadTxt').textContent='Could not start Real Earth: '+e.message;return}}
  await ob.apply(this,arguments);
  if(WORLD){document.body.classList.add('world');const a=APT(WORLD.id),ei=a&&WORLD.end?(a.world.le===WORLD.end?0:a.world.he===WORLD.end?1:-1):-1;
    const at=$('wAttr');if(at)at.classList.remove('hide');
    SAVE.free.ac=WORLD.ac;startFlight(Object.assign({},SAVE.free,{ac:WORLD.ac,start:WORLD.start==='air'?'appr':'rwy',apt:WORLD.id,dest:WORLD.id},ei>=0?{end:ei}:{}))}}})();
/* menu: search any airport in the world */
function wSearchInit(){const box=$('pWorld');if(!box)return;const inp=$('wQ'),out=$('wRes');let timer=0;
  const run=async()=>{out.innerHTML='<div class="k">Loading airports…</div>';let L;try{L=await wLoad()}catch(e){out.innerHTML='Could not load the airport list.';return}
    const q=inp.value.trim().toLowerCase();if(q.length<2){const F=['KSFO','KJFK','EGLL','LFPG','BIRK','LOWI','LSZH','EDDF','RJTT','VHHH','WSSS','YSSY','NZQN','OMDB','SBRJ','PHNL','CYVR','LPMA','LXGB','TNCM'];const fs=F.map(c=>L.find(e=>e[0]===c)).filter(Boolean);out.innerHTML='<div class="k" style="margin:4px 0 6px">Popular places to fly</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px">'+fs.map(e=>`<button class="btn wHit" data-id="${e[0]}" style="text-align:left"><b>${e[0]}</b> ${(e[7]||e[1]).replace(/[<>&]/g,'')}</button>`).join('')+'</div>';out.querySelectorAll('.wHit').forEach(b=>b.onclick=()=>wPick(L.find(e=>e[0]===b.dataset.id)));return}
    const hits=L.filter(e=>e[0].toLowerCase()===q||(e[6]||'').toLowerCase()===q||e[1].toLowerCase().includes(q)||(e[7]||'').toLowerCase().includes(q)).sort((a,b)=>(b[0].toLowerCase()===q||(b[6]||'').toLowerCase()===q)-(a[0].toLowerCase()===q||(a[6]||'').toLowerCase()===q)||b[5]-a[5]).slice(0,40);
    out.innerHTML=hits.length?hits.map(e=>`<button class="btn wHit" data-id="${e[0]}" style="display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;margin:2px 0"><span><b>${e[0]}</b>${e[6]?' / '+e[6]:''} ${e[1].replace(/[<>&]/g,'')}</span><span class="k">${(e[7]||'').replace(/[<>&]/g,'')} ${e[8]}</span></button>`).join(''):'<div class="k">No airport found</div>';
    out.querySelectorAll('.wHit').forEach(b=>b.onclick=()=>wPick(L.find(e=>e[0]===b.dataset.id)))};
  inp.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(run,250)});inp.addEventListener('focus',()=>{if(!WLIST)run()})}
function wPick(e){const out=$('wRes');const ends=[];for(const r of e[9]){if(r[0])ends.push(r[0]);if(r[1])ends.push(r[1])}
  const acs=Object.keys(ACS).map(k=>`<option value="${k}"${k===(SAVE.free.ac||'wren')?' selected':''}>${ACS[k].name}</option>`).join('');
  out.innerHTML=`<div style="padding:8px 0"><b style="font-size:16px">${e[1].replace(/[<>&]/g,'')}</b> <span class="k">${e[0]} ${e[7]||''} ${e[8]}</span>
   <div class="row" style="gap:10px;margin-top:10px;flex-wrap:wrap"><label class="k">Runway <select id="wEnd">${ends.map(n=>`<option>${n}</option>`).join('')}</select></label><label class="k">Start <select id="wStart"><option value="rwy">On the runway</option><option value="air">On final approach</option></select></label><label class="k">Plane <select id="wAc">${acs}</select></label></div>
   <div class="row" style="margin-top:12px;gap:8px;justify-content:flex-end"><button class="btn" id="wBack">Back</button><button class="btn go" id="wGo">Fly here</button></div></div>`;
  $('wBack').onclick=()=>$('wQ').dispatchEvent(new Event('input'));$('wGo').onclick=()=>{location.search='?world='+encodeURIComponent(e[0])+'&end='+encodeURIComponent($('wEnd').value)+'&start='+$('wStart').value+'&ac='+$('wAc').value}}
setTimeout(()=>{wSearchInit();if(!WORLD)setTimeout(()=>$('wQ')&&$('wQ').dispatchEvent(new Event('input')),400);const b=$('fAnyApt');if(b)b.onclick=()=>{const t=document.querySelector('.tab[data-tab="pWorld"]');if(t)t.click();setTimeout(()=>$('wQ').focus(),50)}},0);
