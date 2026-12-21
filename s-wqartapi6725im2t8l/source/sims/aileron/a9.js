/* ===== a9: sharp close-up ground, 3D buildings and trees, faster start, pilots with usernames, chat ===== */
/* --- sharper ground near the camera: small tiles with close-up satellite pictures --- */
const DT={map:new Map(),Z:16,ring:2,busy:0,q:[],uD:{value:0},uC:{value:1000},on:false};
function nearMatPatch(m){m.onBeforeCompile=sh=>{sh.uniforms.uD=DT.uD;sh.uniforms.uC=DT.uC;sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vec4 wq=modelMatrix*vec4(transformed,1.0);float dd=length(wq.xz-cameraPosition.xz);transformed.y-=25.0*uD*(1.0-smoothstep(uC-60.0,uC+60.0,dd));\n#include <project_vertex>').replace('void main() {','uniform float uD;uniform float uC;\nvoid main() {')}}
function detMatPatch(m){m.onBeforeCompile=sh=>{sh.uniforms.uC=DT.uC;sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>','vec4 wq=modelMatrix*vec4(transformed,1.0);float dd=length(wq.xz-cameraPosition.xz);transformed.y-=25.0*smoothstep(uC+60.0,uC+160.0,dd);\n#include <project_vertex>').replace('void main() {','uniform float uC;\nvoid main() {')}}
async function detMake(z,x,y){const key=tileKey(z,x,y),t={z,x,y,dead:false,ready:false,objs:[]};DT.map.set(key,t);
  const N=24,M=N+1,pos=new Float32Array(M*M*3),uv=new Float32Array(M*M*2),idx=[];
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const [px,pz]=ll2xz(tLat(y+j/N,z),tLon(x+i/N,z)),k=j*M+i;pos[k*3]=px;pos[k*3+1]=Math.max(earthH(px,pz),-60)-0.03;pos[k*3+2]=pz;uv[k*2]=i/N;uv[k*2+1]=1-j/N}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*M+i,b=a+1,c=a+M,d=c+1;idx.push(a,c,b,b,c,d)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const S=512,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');let got=0;
  await Promise.all([0,1].flatMap(b=>[0,1].map(async a=>{const im=await loadSat(z+1,x*2+a,y*2+b);if(im&&!t.dead){g.drawImage(im,a*S/2,b*S/2,S/2,S/2);got++}})));
  if(t.dead)return;if(got<4){t.ready=true;t.fail=true;return}
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=8;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const mat=new THREE.MeshStandardMaterial({map:tex,roughness:0.97,metalness:0,envMapIntensity:0.35});detMatPatch(mat);
  const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;GFX.sc.add(mesh);t.mesh=mesh;t.ready=true;
  try{detTrees(t,g,S)}catch(e){console.warn(e)}}
function detDrop(key){const t=DT.map.get(key);if(!t)return;t.dead=true;for(const o of [t.mesh,...t.objs]){if(!o)continue;GFX.sc.remove(o);o.geometry&&o.geometry.dispose();if(o.material){o.material.map&&o.material.map.dispose();o.material.dispose()}}DT.map.delete(key)}
/* trees: dark green, rough patches of the picture become 3D trees */
let TREEGEO=null;
function treeGeo(){if(TREEGEO)return TREEGEO;const a=new THREE.ConeGeometry(2.6,7,6),b=new THREE.ConeGeometry(2.0,5,6),c=new THREE.CylinderGeometry(0.35,0.45,2.4,5);a.translate(0,5.3,0);b.translate(0,8.2,0);c.translate(0,1.2,0);
  const parts=[[a,[0.16,0.3,0.12]],[b,[0.2,0.36,0.15]],[c,[0.32,0.22,0.14]]],P=[],N=[],C=[];for(const [gg,col] of parts){const q=gg.toNonIndexed();P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);for(let i=0;i<q.attributes.position.count;i++)C.push(...col)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return TREEGEO=G}
function detTrees(t,g,S){let d;try{d=g.getImageData(0,0,S,S).data}catch(e){return}const pts=[],st=6;
  for(let j=st/2;j<S;j+=st)for(let i=st/2;i<S;i+=st){const k=((j|0)*S+(i|0))*4,r=d[k],gg=d[k+1],b=d[k+2],l=(r+gg+b)/3;if(!(gg>r+3&&gg>=b-2&&l<105&&l>18))continue;
    const k2=k+8,v=Math.abs(d[k2+1]-gg);if(v<4&&Math.random()<0.6)continue;if(Math.random()<0.35)continue;
    const fx=(i+(Math.random()-0.5)*st)/S,fy=(j+(Math.random()-0.5)*st)/S,[px,pz]=ll2xz(tLat(t.y+fy,t.z),tLon(t.x+fx,t.z));if(flatAt(px,pz))continue;const h=earthH(px,pz);if(h<=0.5)continue;pts.push([px,h,pz]);if(pts.length>=900)break}
  if(!pts.length)return;const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9,metalness:0}),im=new THREE.InstancedMesh(treeGeo(),mat,pts.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
  pts.forEach((o,n)=>{const k=0.7+Math.random()*0.8;e.set(0,Math.random()*6.28,0);q.setFromEuler(e);s.set(k,k*(0.85+Math.random()*0.4),k);p.set(o[0],o[1]-0.3,o[2]);m.compose(p,q,s);im.setMatrixAt(n,m)});
  im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;GFX.sc.add(im);t.objs.push(im)}
function detUpdate(){const c=GFX.cam.position,agl=c.y-Math.max(0,earthH(c.x,c.z));DT.on=agl<3000&&SAVE.set.detail!==false;
  const [lat,lon]=xz2ll(c.x,c.z),cx=Math.floor(tX(lon,DT.Z)),cy=Math.floor(tY(lat,DT.Z)),keep=new Set(),want=[],r=DT.on?DT.ring:-1;
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const k=tileKey(DT.Z,cx+i,cy+j);keep.add(k);if(!DT.map.has(k))want.push([Math.hypot(i,j),cx+i,cy+j])}
  for(const [k,t] of [...DT.map]){if(!keep.has(k)&&(!DT.on||Math.abs(t.x-cx)>r+1||Math.abs(t.y-cy)>r+1))detDrop(k)}
  want.sort((a,b)=>a[0]-b[0]);DT.q=want;
  // the near ground only steps aside where every close-up tile around the camera has arrived
  let ok=DT.on;if(ok)for(let j=-1;j<=1&&ok;j++)for(let i=-1;i<=1;i++){const t=DT.map.get(tileKey(DT.Z,cx+i,cy+j));if(!t||!t.ready||t.fail){ok=false;break}}
  DT.target=ok?1:0;DT.uC.value=ok?(DT.map.get(tileKey(DT.Z,cx-2,cy))&&DT.map.get(tileKey(DT.Z,cx-2,cy)).ready?1000:520):520}
function detPump(){while(DT.busy<6&&DT.q.length){const [,x,y]=DT.q.shift();if(DT.map.has(tileKey(DT.Z,x,y)))continue;DT.busy++;detMake(DT.Z,x,y).catch(e=>console.warn(e)).finally(()=>DT.busy--)}
  DT.uD.value+=((DT.target||0)-DT.uD.value)*0.15}
/* --- 3D buildings from OpenStreetMap --- */
const BLD={map:new Map(),Z:14,busy:0,eps:['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'],ep:0,fails:0};
const WALLS=[[0.86,0.84,0.8],[0.78,0.74,0.68],[0.9,0.88,0.84],[0.7,0.66,0.6],[0.82,0.78,0.72],[0.66,0.68,0.7],[0.74,0.6,0.5]],ROOFS=[[0.42,0.42,0.44],[0.55,0.32,0.24],[0.5,0.5,0.5],[0.36,0.36,0.38],[0.62,0.6,0.56]];
async function bldFetch(s,w,n,e){const q=`[out:json][timeout:25];(way["building"](${s},${w},${n},${e}););out geom qt 3500;`;
  for(let k=0;k<BLD.eps.length;k++){const ep=BLD.eps[(BLD.ep+k)%BLD.eps.length];try{const r=await fetch(ep,{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}});if(!r.ok)continue;const j=await r.json();BLD.ep=(BLD.ep+k)%BLD.eps.length;return j}catch(err){}}return null}
async function bldMake(z,x,y){const key=tileKey(z,x,y),t={z,x,y,dead:false};BLD.map.set(key,t);
  const n=tLat(y,z),s=tLat(y+1,z),w=tLon(x,z),e=tLon(x+1,z),j=await bldFetch(s.toFixed(5),w.toFixed(5),n.toFixed(5),e.toFixed(5));if(t.dead)return;if(!j){BLD.fails++;return}
  const P=[],C=[];let cnt=0;
  for(const el of j.elements||[]){if(el.type!=='way'||!el.geometry||el.geometry.length<4)continue;const tg=el.tags||{};
    let pts=el.geometry.map(p=>ll2xz(p.lat,p.lon));const f=pts[0],l=pts[pts.length-1];if(Math.hypot(f[0]-l[0],f[1]-l[1])<0.01)pts.pop();if(pts.length<3)continue;
    let area=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1]}area/=2;if(Math.abs(area)<12)continue;if(area<0)pts.reverse();
    let cx=0,cz=0;for(const p of pts){cx+=p[0];cz+=p[1]}cx/=pts.length;cz/=pts.length;
    let ht=parseFloat(tg.height);const lv=parseFloat(tg['building:levels']);if(!(ht>0))ht=lv>0?lv*3.1+1:Math.abs(area)>4000?10+Math.random()*6:Math.abs(area)>600?6+Math.random()*8:4.5+Math.random()*3;ht=Math.min(ht,500);
    let base=Infinity;for(const p of pts)base=Math.min(base,earthH(p[0],p[1]));if(!isFinite(base))continue;base-=0.4;const top=base+0.4+ht;
    const hsh=(el.id*2654435761)>>>0,wc=WALLS[hsh%WALLS.length],rc=ROOFS[(hsh>>>8)%ROOFS.length],sh=0.92+((hsh>>>16)%16)/100;
    for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,lit=0.78+0.22*Math.abs(nx*0.6+nz*0.8);
      P.push(a[0],base,a[1],b[0],base,b[1],b[0],top,b[1],a[0],base,a[1],b[0],top,b[1],a[0],top,a[1]);for(let q=0;q<6;q++)C.push(wc[0]*lit*sh,wc[1]*lit*sh,wc[2]*lit*sh)}
    const tri=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]);for(const tr of tri)for(const q of [tr[0],tr[2],tr[1]]){P.push(pts[q][0],top,pts[q][1]);C.push(...rc)}
    if(++cnt>=3500)break}
  if(!P.length||t.dead)return;const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.computeVertexNormals();G.computeBoundingSphere();
  const mesh=new THREE.Mesh(G,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.82,metalness:0.02,envMapIntensity:0.4}));mesh.castShadow=true;mesh.receiveShadow=true;GFX.sc.add(mesh);t.mesh=mesh;t.n=cnt}
function bldDrop(key){const t=BLD.map.get(key);if(!t)return;t.dead=true;if(t.mesh){GFX.sc.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose()}BLD.map.delete(key)}
function bldUpdate(){if(BLD.busy||SAVE.set.bld===false||BLD.fails>12)return;const c=GFX.cam.position,agl=c.y-Math.max(0,earthH(c.x,c.z)),[lat,lon]=xz2ll(c.x,c.z),cx=Math.floor(tX(lon,BLD.Z)),cy=Math.floor(tY(lat,BLD.Z)),r=agl<4000?1:0;
  for(const [k,t] of [...BLD.map])if(Math.abs(t.x-cx)>r+1||Math.abs(t.y-cy)>r+1)bldDrop(k);
  const want=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(!BLD.map.has(tileKey(BLD.Z,cx+i,cy+j)))want.push([Math.hypot(i,j),cx+i,cy+j]);want.sort((a,b)=>a[0]-b[0]);
  if(want.length){BLD.busy=1;bldMake(BLD.Z,want[0][1],want[0][2]).catch(e=>console.warn(e)).finally(()=>BLD.busy=0)}}
const FTAP={t:0,n:0};
/* --- other pilots: usernames, radio chatter and a chat box --- */
const UN={me:null,used:new Set()};
const UNA=['sky','jet','prop','wing','cloud','mach','vapor','tail','flap','glide','turbo','aero','nimbus','cirrus','delta','echo','kilo','tango','zulu','vector'],UNB=['rider','pilot','fox','hawk','dog','king','queen','rat','nerd','guy','girl','ace','jockey','dude','boi','flyer','runner','captain','chief','monkey'];
function uname(){for(let k=0;k<30;k++){const a=UNA[Math.floor(Math.random()*UNA.length)],b=UNB[Math.floor(Math.random()*UNB.length)],style=Math.random();
  const n=style<0.33?a+'_'+b+(Math.random()<0.6?Math.floor(Math.random()*99):''):style<0.66?a[0].toUpperCase()+a.slice(1)+b[0].toUpperCase()+b.slice(1)+(Math.floor(Math.random()*900)+10):a+b+(['x','z','01','_yt','77','420'.slice(0,2)][Math.floor(Math.random()*6)]);if(!UN.used.has(n)){UN.used.add(n);return n}}return 'pilot'+Math.floor(Math.random()*1e4)}
function myName(){if(!UN.me){const i=$('wUser');UN.me=(i&&i.value.trim())||('Pilot'+Math.floor(1000+Math.random()*9000))}return UN.me}
const SPK=['one','two','three','four','five','six','seven','eight','nine'];
function aiCall(t){if(!t.un){t.un=uname();t.reg=(t.A.eng==='jet'?['BAW','DAL','UAL','QFA','EZY','AFR','SWA','KLM'][Math.floor(Math.random()*8)]+(100+Math.floor(Math.random()*899)):'N'+(100+Math.floor(Math.random()*899))+'AB'.split('')[Math.floor(Math.random()*2)]+'CDEFGHJKLMPR'[Math.floor(Math.random()*12)])}return t.reg}
function aiRadio(t,ev){if(!RADIO.act||!GAME.P)return;const P=GAME.P,d=Math.hypot(t.x-P.pos.x,t.z-P.pos.z);if(d>45000)return;const now=performance.now();if(now-(TR.rlast||0)<9000)return;TR.rlast=now;
  const cs=aiCall(t),a=t.a,E=t.E,tw=(a&&a.name||'Approach')+' Tower',wind=WX&&WX.wdir!=null?`wind ${String(Math.round(WX.wdir)).padStart(3,'0')} at ${Math.round(WX.wkt||0)}`:'wind calm',rw=E&&E.num?'runway '+E.num:'the runway';
  const ok=Math.random()<0.12?' ...uh, say again?':'',lines={
    final:[[`${cs} (${t.un})`,`${tw}, ${cs}, five mile final ${rw}.`],[tw,`${cs}, ${rw}, ${wind}, cleared to land.`],[`${cs} (${t.un})`,`Cleared to land ${rw}, ${cs}.`]],
    takeoff:[[`${cs} (${t.un})`,`${tw}, ${cs}, holding short ${rw}, ready for departure.`],[tw,`${cs}, ${wind}, ${rw}, cleared for takeoff.`],[`${cs} (${t.un})`,`Cleared for takeoff, ${cs}.${ok}`]],
    landed:[[tw,`${cs}, turn off at the next taxiway, contact ground.`],[`${cs} (${t.un})`,`Next taxiway, ground, ${cs}. Thanks for the help.`]],
    cruise:[[`${cs} (${t.un})`,`Area Control, ${cs}, level ${Math.round(t.y*3.281/100)*100} feet.`],[`Area Control`,`${cs}, radar contact, proceed direct ${a?a.code:''}.`]],
    around:[[`${cs} (${t.un})`,`${cs}, going around.`],[tw,`${cs}, roger, fly runway heading, climb two thousand.`]]}[ev];
  if(!lines)return;lines.forEach((l,i)=>setTimeout(()=>{if(RADIO.act)rlog(l[0],l[1],false)},i*2600))}
/* chat box: other pilots talk like people do */
const CHAT={log:[],open:true,last:0};
const CHLINES=[()=>'anyone else flying out of '+(APTS[0]?APTS[0].code:'here')+'?',()=>'just greased that landing lol',()=>'bruh my gear was up',()=>'who wants to race to '+(APTS[1]?APTS[1].code:'the next airport'),()=>'tower pls clear me im waiting forever',()=>'the scenery here is insane',()=>'first time flying the condor, wish me luck',()=>'lag?',()=>'gg',()=>'how do i do flaps',()=>'F to raise flaps, shift F lowers them'.replace('F to raise flaps, shift F lowers them','flaps are the Flaps buttons on the right'),()=>'anyone wanna formation fly',()=>'just did 3 touch and gos',()=>'ok who is buzzing the tower',()=>'nice weather today',()=>'im at '+(Math.round(2+Math.random()*30))+'k feet',()=>'my autopilot just saved me',()=>'night flying is so pretty',()=>'landing in 5'];
function chatAdd(who,t,me){CHAT.log.push({who,t,me});CHAT.log=CHAT.log.slice(-40);chatDraw()}
function chatDraw(){const b=$('chatLog');if(!b)return;b.innerHTML=CHAT.log.slice(-8).map(l=>`<div><b style="color:${l.me?'#7fc8ff':'#ffd37f'}">${l.who.replace(/</g,'')}</b> ${l.t.replace(/</g,'&lt;')}</div>`).join('');b.scrollTop=b.scrollHeight}
function chatOthers(){const L=TR.list.filter(t=>t.st!=='gone');return L.map(t=>{aiCall(t);return t.un})}
function chatReply(msg){const names=chatOthers();if(!names.length)return;const who=names[Math.floor(Math.random()*names.length)],m=msg.toLowerCase(),me=myName();let r;
  if(/\b(hi|hey|hello|yo|sup)\b/.test(m))r=['hey '+me,'yo','hi!','sup '+me,'hello there'][Math.floor(Math.random()*5)];
  else if(/where|airport/.test(m))r='im near '+((APTS[1]||APTS[0]||{}).code||'the coast')+', heading out soon';
  else if(/flap/.test(m))r='use the Flaps - and + buttons, or the keys shown under Controls';
  else if(/gear/.test(m))r='press the Gear button, dont forget it lol';
  else if(/land|landing/.test(m))r=['nice!','good luck with the landing','slow down to about 1.3 times stall speed','watch your sink rate'][Math.floor(Math.random()*4)];
  else if(/race|follow|formation/.test(m))r='im down, meet over '+((APTS[0]||{}).code||'the field');
  else if(/\?/.test(m))r=['idk tbh','good question','try the How to fly tab','not sure lol'][Math.floor(Math.random()*4)];
  else r=['lol','nice','true','ok','haha','facts','same'][Math.floor(Math.random()*7)];
  setTimeout(()=>chatAdd(who,r),1500+Math.random()*3500)}
function chatSend(){const i=$('chatIn');if(!i)return;const t=i.value.trim().slice(0,140);i.value='';i.blur();if(!t)return;chatAdd(myName(),t,true);if(Math.random()<0.85)chatReply(t)}
function chatTick(){if(GAME.mode!=='fly'||GAME.paused)return;const now=performance.now();if(now-CHAT.last<(18000+Math.random()*30000))return;CHAT.last=now;const names=chatOthers();if(!names.length)return;
  chatAdd(names[Math.floor(Math.random()*names.length)],CHLINES[Math.floor(Math.random()*CHLINES.length)]())}
function chatUI(){if($('chatBox'))return;const d=document.createElement('div');d.id='chatBox';d.style.cssText='position:fixed;right:12px;bottom:150px;width:270px;z-index:30;font:12px/1.4 "IBM Plex Sans",system-ui,sans-serif;color:#dfe7f2;background:rgba(10,16,26,.62);border:1px solid rgba(255,255,255,.1);border-radius:10px;backdrop-filter:blur(6px);display:none';
  d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 9px;border-bottom:1px solid rgba(255,255,255,.08)"><b style="font-size:11px;letter-spacing:.08em;color:#9fb3cc">CHAT</b><button id="chatMin" style="background:none;border:0;color:#9fb3cc;cursor:pointer;font-size:11px">HIDE</button></div><div id="chatLog" style="max-height:130px;overflow:auto;padding:6px 9px"></div><input id="chatIn" maxlength="140" placeholder="Press Enter to chat" style="width:100%;box-sizing:border-box;background:rgba(255,255,255,.06);border:0;border-top:1px solid rgba(255,255,255,.08);color:#fff;padding:6px 9px;font:inherit;border-radius:0 0 10px 10px;outline:none">';
  document.body.appendChild(d);const i=$('chatIn');i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')chatSend();if(e.key==='Escape')i.blur()});i.addEventListener('keyup',e=>e.stopPropagation());
  $('chatMin').onclick=()=>{CHAT.open=!CHAT.open;$('chatLog').style.display=$('chatIn').style.display=CHAT.open?'':'none';$('chatMin').textContent=CHAT.open?'HIDE':'SHOW'};
  window.addEventListener('keydown',e=>{if(e.key==='Enter'&&GAME.mode==='fly'&&document.activeElement!==i&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))){e.preventDefault();e.stopPropagation();if(!CHAT.open)$('chatMin').onclick();i.focus()}},true)}
/* --- hooks into the game --- */
(function(){
  // the close-up ground and buildings belong to Real Earth only
  const ws=worldSetup;worldSetup=async function(){await ws.apply(this,arguments);
    const nps=nearPatchStart;nearPatchStart=(x,z)=>{NP.busy=true;NP.cx=x;NP.cz=z;tilesUpdate(x,z);const t0=performance.now();
      const w=()=>{tilesPump();const l=$('loadTxt');if(l)l.textContent='Loading real terrain';const [la,lo]=xz2ll(x,z),t=TL.near.get(tileKey(TL.NZ,Math.floor(tX(lo,TL.NZ)),Math.floor(tY(la,TL.NZ))));if((t&&t.ready)||performance.now()-t0>7000)NP.busy=false;else setTimeout(w,100)};w()};
    setInterval(()=>{if(GAME.mode==='fly'||GAME.mode==='load'){detUpdate();bldUpdate()}},600);setInterval(detPump,100)};
  // AI pilots talk on the radio when something happens
  const st0=aiStep;aiStep=function(t,dt){const before=t.st,tb=t.t,r=st0(t,dt);
    if(t.st!==before){const ev=t.st==='final'?'final':t.st==='gone'?'landed':before==='final'&&t.st==='climb'?'around':before==='climb'&&t.st==='cruise'&&Math.random()<0.4?'cruise':null;if(ev)aiRadio(t,ev)}
    else if(t.st==='takeoff'&&tb<-3&&t.t>=-3)aiRadio(t,'takeoff');return r};
  setInterval(chatTick,2000);
  const sf=startFlight;startFlight=function(){const r=sf.apply(this,arguments);try{chatUI();$('chatBox').style.display='';myName();if(!CHAT.hello){CHAT.hello=1;setTimeout(()=>{const n=chatOthers();if(n.length)chatAdd(n[0],'welcome '+myName()+'!')},6000)}}catch(e){}return r};
  const tm=toMenu;toMenu=function(){const r=tm.apply(this,arguments);const b=$('chatBox');if(b)b.style.display='none';return r};
  // start loading the airport list while the menu is open, so the world starts sooner
  setTimeout(()=>{try{wLoad().catch(()=>{})}catch(e){}},1200);
})();
/* --- real airliners (built from our own airliner shapes, scaled to real sizes, with real weights, thrust and speeds) --- */
(function(){const R=(base,o)=>Object.assign({},ACS[base],{base},o);
  ACS.a320=R('albatross',{name:'Airbus A320neo',kind:'Narrow-body twin jet',desc:'The best-selling short-haul airliner family. 180 seats, fly-by-wire feel.',m:64000,S:122.6,b:35.8,T:2*120000,Vr:145,Vref:134,Vc:250,flaps:[0,10,15,20,35],col:'#ffffff',col2:'#1d4fa8',sc:[1.05,1.02,1.0],seat:[-0.55,1.25,-15.9]});
  ACS.b738=R('albatross',{name:'Boeing 737-800',kind:'Narrow-body twin jet',desc:'The workhorse of the world. 189 seats and quick to turn around.',m:66000,S:124.6,b:35.8,T:2*121000,Vr:150,Vref:142,flaps:[0,5,15,30,40],col:'#f2f2f2',col2:'#0d2b6b',sc:[1.05,1.0,1.07],seat:[-0.55,1.2,-16.7]});
  ACS.b77w=R('albatross',{name:'Boeing 777-300ER',kind:'Wide-body twin jet',desc:'The biggest twin-jet: two huge engines, 396 seats, flies 13,000 km.',m:250000,S:436.8,b:64.8,T:2*513000,Vr:165,Vref:150,Vc:260,flaps:[0,5,15,20,30],col:'#ffffff',col2:'#6c7a89',sc:[1.9,1.75,2.0],seat:[-1.0,2.2,-31.2],maxG:2.6});
  ACS.a350=R('albatross',{name:'Airbus A350-900',kind:'Wide-body twin jet',desc:'A modern long-hauler made mostly of carbon fibre. Quiet and efficient.',m:220000,S:442,b:64.8,T:2*374000,Vr:155,Vref:140,Vc:255,flaps:[0,10,15,20,35],col:'#ffffff',col2:'#2c2c2c',sc:[1.88,1.7,1.85],seat:[-1.0,2.15,-28.9],maxG:2.6});
  ACS.b744=R('condor',{name:'Boeing 747-400',kind:'Four-engine jumbo',desc:'The Queen of the Skies with the famous upper deck. 416 seats.',m:285000,S:525,b:64.4,T:4*282000,Vr:165,Vref:154,flaps:[0,10,20,25,30],col:'#ffffff',col2:'#b5121b',sc:[1.0,1.0,1.07],seat:[-0.6,2.6,-30.5]});
  ACS.a380=R('condor',{name:'Airbus A380',kind:'Double-deck superjumbo',desc:'The largest airliner ever built: two full decks, 555 seats, 80 m wings.',m:400000,S:845,b:79.8,T:4*311000,Vr:150,Vref:140,Vc:250,flaps:[0,10,15,20,30],col:'#ffffff',col2:'#003a70',sc:[1.25,1.5,1.08],seat:[-0.75,3.9,-30.8],maxG:2.5});
  AC_ORDER.push('a320','b738','a350','b77w','b744','a380');
  const bAC=buildAC;buildAC=function(id,fp){const A=ACS[id];if(!A||!A.base)return bAC(id,fp);const B=ACS[A.base],c0=B.col,c1=B.col2;B.col=A.col;B.col2=A.col2;let G;try{G=bAC(A.base,fp)}finally{B.col=c0;B.col2=c1}G.scale.set(A.sc[0],A.sc[1],A.sc[2]);return G};
  const pk=aiPickAc;aiPickAc=function(a){const r=pk(a);if(a&&a.len>2300&&Math.random()<0.7){const L=['a320','b738','a320','b738','a350','b77w','b744','a380'];return L[Math.floor(Math.random()*L.length)]}if(a&&a.len>1900&&Math.random()<0.4)return Math.random()<0.5?'a320':'b738';return r};
})();
/* --- F lowers flaps one step, Shift+F raises them; Shift+T slows the sim --- */
addEventListener('keydown',e=>{if(GAME.mode!=='fly'||!GAME.P||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const P=GAME.P,A=P.A;
  if(e.code==='KeyF'){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const now=performance.now();FTAP.n=now-FTAP.t<450?Math.min(3,FTAP.n+1):1;FTAP.t=now;const top=A.flaps.length-1;P.flapI=FTAP.n===1?0:FTAP.n===2?Math.min(1,top):top;toast((FTAP.n===1?'Flaps up':FTAP.n===2?'Flaps 1':'Flaps full')+' ('+A.flaps[P.flapI]+(A.glider?'':' deg')+')',1.5);try{GAME.mission&&GAME.mission.ev&&GAME.mission.ev.add('flaps')}catch(err){}}
  if(e.code==='KeyT'&&e.shiftKey){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const i=Math.max(0,SPEEDS.indexOf(GAME.speed)-1);GAME.speed=SPEEDS[i];toast('Sim speed x'+GAME.speed,1.5)}},true);
/* --- sim speed above x16: the plane coasts along its path between physics steps --- */
function warpRails(P,dt){if(P.onGround||P.agl<120){GAME.speed=16;toast('Sim speed x16: too close to the ground for faster',2.5);return}
  const n=Math.max(1,Math.ceil(dt/2)),h=dt/n;for(let i=0;i<n;i++){P.pos.addScaledVector(P.vel,h);P.t+=h;if(P.flight)P.flight.dist=(P.flight.dist||0)+P.vel.length()*h;
    const g=surfaceH(P.pos.x,P.pos.z);if(P.pos.y-g<150){P.pos.y=Math.max(P.pos.y,g+150);P.vel.y=Math.max(0,P.vel.y);GAME.speed=8;toast('Sim speed lowered: terrain ahead',2.5);break}}}
/* --- tour of the screen --- */
const TOUR=[['#mini','Minimap','Shows you from above: airports, other traffic (dots) and your route. Press M for the big map.'],
  ['#pfd','Flight display','Speed on the left, height on the right, the horizon in the middle and your heading at the bottom.'],
  ['#apP [data-a="ap"]','Autopilot','AP turns the autopilot on and off (or press Z). It holds the heading, height and speed set below.'],
  ['#apP [data-a="apr"]','Approach','APR flies the ILS down to the runway for you: line up within about 15 km of a big airport and press it.'],
  ['#apH','Heading','The compass direction to fly. Use - and + to change it by 5 degrees (hold for faster).'],
  ['#apA','Height','The height to climb or descend to, in feet.'],
  ['#apS','Speed','The speed the autothrottle holds. Moving the throttle yourself turns this to MAN (manual).'],
  ['#apP [data-a="nav"]','NAV','Follows the waypoints you add on the big map (Map, then Add waypoints).'],
  ['#stat','Status','Throttle, flaps, gear, trim and brakes at a glance.'],
  ['#topBtns2','Buttons','Pause, camera, map, sim speed (up to x512), flaps, gear, time lapse, radio and throttle. F once: flaps up, F twice: flaps 1, F three times: full flaps.'],
  ['#chatBox','Chat','Other pilots chat here. Press Enter, type, and press Enter again to send.']];
function tourRun(){const steps=TOUR.filter(s=>{const e=document.querySelector(s[0]);return e&&e.offsetParent!==null});if(!steps.length)return;let i=0;const wasP=GAME.paused;GAME.paused=true;
  const hl=document.createElement('div'),bx=document.createElement('div');hl.style.cssText='position:fixed;z-index:90;border:2px solid #7fc8ff;border-radius:10px;box-shadow:0 0 0 9999px rgba(3,7,13,.55);pointer-events:none;transition:all .25s';
  bx.style.cssText='position:fixed;z-index:91;max-width:290px;background:#0d1626;border:1px solid rgba(127,200,255,.4);border-radius:12px;padding:12px 14px;color:#e6edf8;font:13px/1.5 "IBM Plex Sans",system-ui,sans-serif';
  document.body.append(hl,bx);const end=()=>{hl.remove();bx.remove();GAME.paused=wasP;try{localStorage.setItem('aileron_tour','1')}catch(e){}};
  const show=()=>{if(i>=steps.length)return end();const [sel,t,d]=steps[i],r=document.querySelector(sel).getBoundingClientRect(),W=innerWidth,H=innerHeight;
    hl.style.left=r.left-5+'px';hl.style.top=r.top-5+'px';hl.style.width=r.width+10+'px';hl.style.height=r.height+10+'px';
    bx.innerHTML=`<div style="font-size:11px;color:#7fc8ff;letter-spacing:.08em">${i+1} / ${steps.length}</div><b style="font-size:15px">${t}</b><div style="margin:4px 0 10px">${d}</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" id="tSkip">Skip</button><button class="btn" id="tNext">${i===steps.length-1?'Done':'Next'}</button></div>`;
    let x=r.left+r.width/2>W/2?r.left-305:r.right+15,y=Math.min(H-170,Math.max(10,r.top));if(x<10||x+290>W){x=Math.max(10,Math.min(W-300,r.left));y=r.bottom+12>H-170?Math.max(10,r.top-180):r.bottom+12}bx.style.left=x+'px';bx.style.top=y+'px';
    $('tSkip').onclick=end;$('tNext').onclick=()=>{i++;show()}};show()}
(function(){const b=$('bTour');if(b)b.onclick=()=>{b.blur();tourRun()};
  const sf=startFlight;startFlight=function(){const r=sf.apply(this,arguments);let seen=null;try{seen=localStorage.getItem('aileron_tour')}catch(e){}if(!seen&&!GAME.mission)setTimeout(()=>{if(GAME.mode==='fly')tourRun()},2500);return r}})();
