/* ===== a14: the map shows everybody: you, AI pilots and real players, with names; click one to see height and speed; live refresh ===== */
const MAPX={sel:null,pos:new Map(),hits:[]};
// real players share where they are every 2 seconds
setInterval(()=>{try{if(!LIVE.ok||GAME.mode!=='fly'||!GAME.P)return;const P=GAME.P,at=attitude(P),o={k:'p',id:LIVE.id,n:myName(),ac:P.A.name,alt:Math.round(P.pos.y*FT),spd:Math.round(P.ias||0),hdg:Math.round(at.hdg)};
  if(WORLD){const [la,lo]=xz2ll(P.pos.x,P.pos.z);o.lat=+la.toFixed(5);o.lon=+lo.toFixed(5)}else{o.x=Math.round(P.pos.x);o.z=Math.round(P.pos.z)}liveSend(o)}catch(e){}},2000);
(()=>{const g0=liveGot;liveGot=function(o){if(o&&o.k==='p'&&typeof o.id==='string'&&o.id!==LIVE.id){const n=lName(o.n)||'Pilot',num=v=>typeof v==='number'&&isFinite(v)?v:null;
  MAPX.pos.set(o.id.slice(0,12),{n,ac:String(o.ac||'').slice(0,30),alt:num(o.alt),spd:num(o.spd),hdg:num(o.hdg)||0,lat:num(o.lat),lon:num(o.lon),x:num(o.x),z:num(o.z),t:Date.now()});const pr=LIVE.peers.get(o.id.slice(0,12));if(pr)pr.t=Date.now();else LIVE.peers.set(o.id.slice(0,12),{n,t:Date.now()});return}return g0.apply(this,arguments)}})();
function mapPeople(){const out=[],P=GAME.P;
  if(P&&GAME.mode==='fly'){const at=attitude(P);out.push({kind:'me',id:'me',n:myName()+' (you)',x:P.pos.x,z:P.pos.z,hdg:at.hdg,alt:Math.round(P.pos.y*FT),spd:Math.round(P.ias||0),ac:P.A.name})}
  for(const t of TR.list){if(t.st==='gone')continue;try{aiCall(t)}catch(e){}out.push({kind:'ai',id:'ai'+TR.list.indexOf(t),n:t.un||t.cs,x:t.x,z:t.z,hdg:t.hdg||0,alt:Math.round((t.y||0)*FT),spd:Math.round((t.spd||0)*1.944),ac:t.A?t.A.name:''})}
  const now=Date.now();for(const [id,p] of MAPX.pos){if(now-p.t>15000){MAPX.pos.delete(id);continue}let x=null,z=null;if(WORLD&&p.lat!=null){[x,z]=ll2xz(p.lat,p.lon)}else if(!WORLD&&p.x!=null){x=p.x;z=p.z}if(x==null)continue;out.push({kind:'live',id,n:p.n,x,z,hdg:p.hdg,alt:p.alt,spd:p.spd,ac:p.ac})}
  return out}
(()=>{const o=drawBig;drawBig=function(sel){o.apply(this,arguments);const c=$('bigC');if(!c)return;const g=c.getContext('2d'),W=c.width,k=W/(2*HW),L=mapPeople();MAPX.hits=[];
  const col={me:'#ffd23f',ai:'#ffffff',live:'#5cf08a'};
  for(const p of L){const X=(p.x+HW)*k,Y=(p.z+HW)*k;if(X<-20||Y<-20||X>W+20||Y>W+20)continue;MAPX.hits.push({p,X,Y});const s=p.kind==='me'?11:8,sel=MAPX.sel===p.id;
    g.save();g.translate(X,Y);g.rotate((p.hdg||0)*Math.PI/180);g.fillStyle=col[p.kind];g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=2;g.beginPath();g.moveTo(0,-s);g.lineTo(s*0.75,s*0.8);g.lineTo(0,s*0.35);g.lineTo(-s*0.75,s*0.8);g.closePath();g.stroke();g.fill();g.restore();
    if(sel){g.strokeStyle=col[p.kind];g.lineWidth=2;g.beginPath();g.arc(X,Y,s+7,0,7);g.stroke()}
    g.font='600 11px "IBM Plex Sans",system-ui,sans-serif';g.textAlign='left';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,.8)';g.strokeText(p.n,X+s+4,Y+4);g.fillStyle=col[p.kind];g.fillText(p.n,X+s+4,Y+4)}
  // legend and the selected plane's details
  g.font='600 12px "IBM Plex Sans",system-ui,sans-serif';const items=[['#ffd23f','You'],['#5cf08a','Real players'],['#ffffff','AI pilots'],['#ff4fd8','Your waypoints']];
  g.fillStyle='rgba(8,12,20,.72)';g.fillRect(10,W-30-items.length*18,150,items.length*18+18);items.forEach(([cl,t],i)=>{const y=W-26-(items.length-1-i)*18;g.fillStyle=cl;g.fillRect(20,y-9,10,10);g.fillStyle='#e6edf6';g.textAlign='left';g.fillText(t,38,y)});
  const s=MAPX.hits.find(h=>h.p.id===MAPX.sel);if(s){const p=s.p,lines=[p.n,(p.ac||'')+(p.kind==='live'?' · real player':p.kind==='ai'?' · AI pilot':''),'Height '+(p.alt!=null?p.alt.toLocaleString()+' ft':'?')+'   Speed '+(p.spd!=null?p.spd+' kt':'?'),'Heading '+String(Math.round(((p.hdg||0)%360+360)%360)).padStart(3,'0')];
    g.fillStyle='rgba(8,12,20,.82)';g.fillRect(10,10,260,18*lines.length+12);lines.forEach((t,i)=>{g.fillStyle=i?'#c9d6e6':'#ffffff';g.font=(i?'500 ':'700 ')+'12px "IBM Plex Sans",system-ui,sans-serif';g.fillText(t,20,28+i*18)})}}})();
// click a plane on the map to see who it is (clicks elsewhere still pick airports and waypoints)
$('bigC').addEventListener('click',e=>{if(ROUTE.edit)return;const c=$('bigC'),r=c.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*c.width,Y=(e.clientY-r.top)/r.height*c.height;let best=null,bd=18;
  for(const h of MAPX.hits){const d=Math.hypot(h.X-X,h.Y-Y);if(d<bd){bd=d;best=h}}if(best){e.stopImmediatePropagation();MAPX.sel=best.p.id;drawBig()}else if(MAPX.sel){MAPX.sel=null}},true);
setInterval(()=>{const m=$('bigmap');if(m&&!m.classList.contains('hide')&&GAME.mode==='fly')try{drawBig()}catch(e){}},1000);
/* a clear MAP button under the minimap, and clicking the minimap opens the big map */
(()=>{const mi=$('mini');if(!mi)return;mi.style.pointerEvents='auto';mi.style.cursor='pointer';mi.title='Open the map (M)';mi.addEventListener('click',()=>toggleMap(true));
  const b=document.createElement('button');b.className='btn';b.id='mapBtn2';b.textContent='MAP (M)';b.title='See where everybody is and your waypoints';
  b.style.cssText='position:absolute;pointer-events:auto;z-index:5;font-weight:700;letter-spacing:.06em;padding:6px 14px';mi.parentNode.insertBefore(b,mi.nextSibling);
  const place=()=>{const r=mi.getBoundingClientRect(),pr=mi.offsetParent?mi.offsetParent.getBoundingClientRect():{left:0,top:0};b.style.left=(r.left-pr.left+r.width/2-b.offsetWidth/2)+'px';b.style.top=(r.bottom-pr.top-b.offsetHeight/2)+'px';b.style.display=r.width?'':'none'};
  b.onclick=e=>{e.stopPropagation();toggleMap()};addEventListener('resize',place);setInterval(place,1000);setTimeout(place,300)})();
