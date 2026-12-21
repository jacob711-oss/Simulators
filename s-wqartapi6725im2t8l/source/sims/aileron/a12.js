/* ===== a12: sharp runways on every real airport: markings drawn per pixel, real runway numbers, every runway of the airport ===== */
const RWS={ok:null,num:new Map()};
function rwsOK(){if(RWS.ok==null)RWS.ok=!!(GFX.r&&GFX.r.capabilities&&GFX.r.capabilities.isWebGL2);return RWS.ok}
function rwsHash(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function rwyMat(len,wid,kind){const U={uL:{value:len},uW:{value:wid},uK:{value:kind}},m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,metalness:0});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec2 vRUv;\nvoid main() {\nvRUv=uv;');
    sh.fragmentShader=sh.fragmentShader.replace('void main() {',`varying vec2 vRUv;uniform float uL,uW,uK;
float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}
float bx(vec2 p,vec2 lo,vec2 hi){vec2 fw=fwidth(p)*0.7+1e-4;vec2 a=smoothstep(lo-fw,lo+fw,p)*(1.0-smoothstep(hi-fw,hi+fw,p));return a.x*a.y;}
void main() {`).replace('#include <map_fragment>',`#include <map_fragment>
{vec2 m=vec2((vRUv.x-0.5)*uW,vRUv.y*uL);float ax=abs(m.x),d=min(m.y,uL-m.y),hw=uW*0.5;vec3 base;float wh=0.0;
 if(uK>1.5){float g=rn(m*0.15)*0.5+rn(m*1.3)*0.3+rh(floor(m*6.0))*0.2;base=mix(vec3(0.30,0.36,0.17),vec3(0.42,0.40,0.24),g);base=mix(base,vec3(0.40,0.34,0.24),smoothstep(0.6,0.0,ax/hw)*0.5*rn(vec2(m.x*0.8,m.y*0.05)));}
 else{float n=rn(m*0.05)*0.5+rn(m*0.6)*0.3+rh(floor(m*8.0))*0.2;
  if(uK>0.5){base=vec3(0.56,0.56,0.54)*(0.88+0.2*n);float jx=abs(fract(m.x/7.5+0.5)-0.5)*7.5,jy=abs(fract(m.y/5.0)-0.5)*5.0;base*=1.0-0.35*(1.0-smoothstep(0.0,0.05+fwidth(m.y)*0.8,min(jx,jy)));}
  else base=vec3(0.21,0.215,0.23)*(0.85+0.3*n);
  float tz=smoothstep(200.0,320.0,d)*(1.0-smoothstep(700.0,1100.0,d))*(1.0-smoothstep(hw*0.2,hw*0.55,ax));base*=1.0-0.55*tz*smoothstep(0.35,0.9,rn(vec2(m.x*3.0,m.y*0.04)));
  wh+=bx(vec2(ax,m.y),vec2(hw-1.6,0.0),vec2(hw-0.7,uL));
  wh+=bx(vec2(ax,mod(m.y,50.0)),vec2(0.0,0.0),vec2(0.45,30.0))*step(110.0,d);
  float q=mod(ax-1.8,3.6);wh+=bx(vec2(q,d),vec2(0.0,6.0),vec2(1.8,36.0))*step(1.8,ax)*step(ax,hw-3.0);
  float ap=uL>1200.0?300.0:150.0,aw=uW>=30.0?10.0:6.0,ai=max(6.0,uW*0.2);wh+=bx(vec2(ax,d),vec2(ai,ap),vec2(ai+aw,ap+(uL>1200.0?50.0:30.0)));
  if(uL>1500.0){for(int k=0;k<5;k++){float y0=k==0?150.0:k==1?450.0:k==2?600.0:k==3?750.0:900.0;float nb=k==0?3.0:k<3?2.0:1.0;if(y0==ap||y0>uL*0.5-60.0)continue;
    for(int j=0;j<3;j++){if(float(j)>=nb)break;float x0=ai+float(j)*3.6;wh+=bx(vec2(ax,d),vec2(x0,y0),vec2(x0+1.8,y0+22.5));}}}
  wh=min(wh,1.0)*(0.85+0.15*rh(floor(m*5.0)));}
 diffuseColor.rgb=mix(base,vec3(0.93),wh);}`)};
  m.customProgramCacheKey=()=>'rwyMat1';return m}
function rwyNumTex(t){if(RWS.num.has(t))return RWS.num.get(t);const c=document.createElement('canvas');c.width=256;c.height=384;const g=c.getContext('2d');g.fillStyle='#eeeeee';g.textAlign='center';g.textBaseline='middle';
  const n=t.replace(/[^0-9]/g,'').slice(0,2)||t.slice(0,2),L=t.replace(/[0-9]/g,'').slice(0,1);g.font='bold 170px "Arial Narrow",Arial,sans-serif';g.save();g.translate(128,L?110:192);g.scale(0.78,1.25);g.fillText(n,0,0);g.restore();
  if(L){g.save();g.translate(128,290);g.scale(0.9,1.2);g.fillText(L,0,0);g.restore()}
  const tx=new THREE.CanvasTexture(c);tx.anisotropy=8;tx.encoding=THREE.sRGBEncoding;RWS.num.set(t,tx);return tx}
function rwyNums(G,len,wid,ends,y){const w=Math.min(18,wid*0.42),h=w*1.5;for(const [k,flip] of [[0,false],[1,true]]){const e=ends[k];if(!e||!e.num)continue;
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:rwyNumTex(String(e.num)),transparent:true,roughness:0.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  p.rotation.x=-Math.PI/2;if(flip)p.rotation.z=Math.PI;const z=len/2-42-h/2;p.position.set(0,y+0.02,flip?-z:z);G.add(p)}}
function rwyKind(a,soft,seed){return soft?2:(rwsHash(seed)%3===0?1:0)}
// cross runways of real airports get their own strip in the airfield group
function rwyExtra(a){if(!a.xr||!a.xr.length||!a.G)return;const sh=new THREE.MeshStandardMaterial({color:0x56574f,roughness:0.95});
  for(const r of a.xr){if(!(r.len>200))continue;const g=new THREE.Group(),v=new THREE.Vector3(r.x-a.x,0,r.z-a.z).applyAxisAngle(new THREE.Vector3(0,1,0),a.hdg*DEG);g.position.copy(v);g.rotation.y=-(r.hdg-a.hdg)*DEG;
    const s=new THREE.Mesh(new THREE.PlaneGeometry(r.wid+8,r.len+40),sh);s.rotation.x=-Math.PI/2;s.position.y=0.05;g.add(s);
    const rw=new THREE.Mesh(new THREE.PlaneGeometry(r.wid,r.len),rwyMat(r.len,r.wid,rwyKind(a,r.soft,a.code+r.le)));rw.rotation.x=-Math.PI/2;rw.position.y=0.1;rw.receiveShadow=true;g.add(rw);
    if(!r.soft){const n=h=>{let k=Math.round(wrap360(h)/10)%36;return String(k||36).padStart(2,'0')};rwyNums(g,r.len,r.wid,[{num:r.le||n(r.hdg)},{num:r.he||n(r.hdg+180)}],0.1)}
    a.G.add(g)}}
(()=>{const rt=runwayTex;runwayTex=function(a){if(rwsOK())return rt({ends:a.ends,len:120,wid:a.wid});return rt(a)};
  const ba=buildAirport;buildAirport=function(a){const r=ba.apply(this,arguments);try{if(rwsOK()&&a.G){const rw=a.G.children[0];if(rw&&rw.isMesh&&rw.geometry.parameters&&Math.abs(rw.geometry.parameters.height-a.len)<1){rw.material.dispose&&rw.material.map&&rw.material.map.dispose();rw.material=rwyMat(a.len,a.wid,rwyKind(a,a.surfSoft,a.code));rwyNums(a.G,a.len,a.wid,a.ends,0.12)}rwyExtra(a)}}catch(e){console.warn(e)}return r}})();
/* plane pictures in the Real Earth airport picker (replaces the plain list) */
(()=>{const wp=wPick;wPick=function(e){const r=wp.apply(this,arguments);try{const sel=$('wAc');if(!sel)return r;const lab=sel.closest('label');if(lab)lab.style.display='none';
  const g=document.createElement('div');g.id='wAcGrid';g.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:12px;max-height:340px;overflow:auto';
  const draw=()=>{g.innerHTML=AC_ORDER.map(id=>{const A=ACS[id],on=sel.value===id;return`<button type="button" class="acCard${on?' sel':''}" data-ac="${id}" style="text-align:left"><img src="${THUMBS[id]||''}" alt="" style="width:100%;border-radius:8px"><b>${A.name}</b><i>${A.kind}</i></button>`}).join('');
    g.querySelectorAll('[data-ac]').forEach(b=>b.onclick=()=>{sel.value=b.dataset.ac;SAVE.free.ac=b.dataset.ac;draw()})};
  draw();const row=sel.closest('.row');row.parentNode.insertBefore(g,row.nextSibling);const t=document.createElement('div');t.className='k';t.style.marginTop='10px';t.textContent='Choose a plane';row.parentNode.insertBefore(t,g)}catch(err){console.warn(err)}return r}})();

window.AILB=id=>buildAC(id,true);
/* clock: shows the time of day, and the time lapse speed while it runs */
(()=>{const c=document.createElement('div');c.id='tlClock';c.style.cssText='position:fixed;right:12px;top:calc(var(--top,12px) + 196px);z-index:25;font:600 12px/1 "IBM Plex Mono",monospace;color:#e6edf6;background:rgba(10,16,26,.62);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:6px 9px;pointer-events:none;display:none';document.body.appendChild(c);
  setInterval(()=>{if(GAME.mode!=='fly'){c.style.display='none';return}c.style.display='';const h=((GAME.hour%24)+24)%24,hh=Math.floor(h),mm=Math.floor((h-hh)*60);c.textContent=String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(GAME.tl>1?'  LAPSE '+(GAME.tl>=3600?'1 h/s':(GAME.tl/60)+' min/s'):'')},200)})();

/* time of day by key: 1 dawn, 2 midday, 3 dusk; the clock then stays there */
(()=>{const o=onKey;onKey=function(k){const T={'1':[6.2,'Dawn'],'2':[12.5,'Midday'],'3':[18.8,'Dusk']}[k];if(T){GAME.hour=T[0];GAME.tl=0;try{lightingTick(GAME.hour)}catch(e){}toast(T[1],1.2);return}return o.apply(this,arguments)}})();
