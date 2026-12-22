/* ===== a16: autoland at the last waypoint; keep flying while the laptop is awake (also in another tab), pause when it sleeps; away report; clearer radio; online button ===== */
// ---------- autopilot lands at the last waypoint ----------
const AL={a:null,on:false,ph:'',landed:false};
function alAirport(){const w=ROUTE.wps[ROUTE.wps.length-1];if(!w)return null;let b=null,bd=6000;for(const a of APTS){const d=Math.hypot(a.x-w.x,a.z-w.z);if(d<bd){bd=d;b=a}}return b}
function alTick(){const P=GAME.P;if(!P||GAME.mode!=='fly'||P.dead)return;if(AP.on&&AP.nav&&!AL.on&&AP.spd<P.A.Vref*1.25/KT)AP.spd=Math.max(P.A.Vref*1.4,P.A.Vc*0.8)/KT;
  if(!AL.on){if(!(AP.on&&AP.nav&&ROUTE.wps.length))return;const a=alAirport();if(!a)return;const last=ROUTE.i>=ROUTE.wps.length-1,d=Math.hypot(a.x-P.pos.x,a.z-P.pos.z);if(!last||d>32000)return;
    a.ils=a.ils||1;AL.a=a;AL.on=true;AL.ph='int';AL.landed=false;GAME.nav={a,end:windEnd(a,WX.windDir)};AP.nav=false;AP.apr=true;AP.loc=AP.gs=AP.flare=false;AP.alt=a.elev+650;AP.spd=Math.max(P.A.Vref*1.3,Math.min(P.A.Vc*0.7,P.A.Vref*1.6))/KT;
    rlog((a.name||a.code)+' Approach',`${myName()}, cleared for the approach, runway ${GAME.nav.end.num||''}. The autopilot will land you.`,true);ev('autoland');return}
  const a=AL.a,E=GAME.nav&&GAME.nav.end;if(!a||!E){AL.on=false;return}
  if(!AP.on&&!P.onGround){AL.on=false;toast('Autoland off (you took control)',2);return}
  const dx=P.pos.x-E.tx,dz=P.pos.z-E.tz,along=-(dx*E.dx+dz*E.dz),cross=dx*E.rx+dz*E.rz;
  // fly to a point 12 km out on the runway line, then turn onto it so the localiser captures
  if(!AP.loc&&!P.onGround){const tx=E.tx-E.dx*12000,tz=E.tz-E.dz*12000,dd=Math.hypot(tx-P.pos.x,tz-P.pos.z);AP.hdg=dd>2500&&along<11000?wrap360(Math.atan2(tx-P.pos.x,-(tz-P.pos.z))*RAD):Math.round(E.hdg-clamp(cross*0.02,-35,35))}
  if(!P.onGround&&along<16000&&P.flapI<1&&P.A.flaps.length>1){P.flapI=1}
  if(AP.gs&&!AL.gs){AL.gs=1;P.gearDown=1;P.flapI=P.A.flaps.length-1;toast('Glideslope captured: gear down, full flaps',2.5)}
  if(along<9000&&P.pos.y-a.elev<700){P.gearDown=1}
  if(P.onGround&&AP.flare&&!AL.landed){AL.landed=true;AP.spd=0;P.thr=0;if(P.A.spoil)P.spoil=1;toast('Touchdown at '+(a.name||a.code)+'!',3)}
  if(AL.landed){P.thr=0;P.brake=1;if(P.vel.length()<3){AP.on&&apToggle();AP.apr=false;AL.on=false;rlog((a.name||a.code)+' Tower',`${myName()}, welcome to ${a.name||a.code}. Nice landing.`,true);ev('autolanded')}}}
setInterval(alTick,250);
try{TOUR.push(['#bigmap','Waypoints and autoland','Open the map, press Add waypoints and click to make a route. End it at an airport and press Fly it (autopilot): the autopilot flies the route, lines up with the runway, lowers the gear and flaps, and lands for you.'])}catch(e){}
try{CHALLENGES.push({id:'C_AL',name:'Hands-off trip',ac:'heron',apt:'HBF',start:'air',hour:10,wx:'few',wind:6,wdir:110,brief:'Open the map, add waypoints ending at Coral Key (CRK), press Fly it (autopilot) and let the autopilot land you there.',
  check(P,M){if(M.ev.has('autolanded')&&P.onGround&&P.vel.length()<3){const a=APT('CRK'),d=a?Math.hypot(a.x-P.pos.x,a.z-P.pos.z):1e9;if(d<3000)return{ok:1,stars:M.t<600?3:M.t<900?2:1,txt:'The autopilot landed you at Coral Key in '+Math.round(M.t/60)+' min.'}}}})}catch(e){}

// ---------- keep flying in the background; pause while the computer sleeps ----------
const BG={w:null,last:0,away:null};
function bgStep(){const P=GAME.P,now=Date.now(),gap=(now-BG.last)/1000;BG.last=now;if(!document.hidden||!P||GAME.mode!=='fly'||GAME.paused||P.dead)return;
  if(gap>5){if(BG.away)BG.away.slept+=gap;return}   // a long gap means the computer was asleep: do not fly through it
  const dt=gap*GAME.speed,dtp=gap*Math.min(GAME.speed,16),n=Math.min(4000,Math.ceil(dtp/(1/120)));
  for(let i=0;i<n;i++){if(AP.on)apFly(P,dtp/n,0,0);else{P.elev*=0.9;P.ail*=0.9;P.rud*=0.9}stepPlane(P,dtp/n);if(P.dead)break}
  if(dt>dtp&&!P.dead)try{warpRails(P,dt-dtp)}catch(e){}if(!P.dead)try{missionTick&&missionTick(P,dt)}catch(e){}try{routeTick();alTick()}catch(e){}}
try{const src='let t=null;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(1),100)}';BG.w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));BG.w.onmessage=bgStep}catch(e){}
document.addEventListener('visibilitychange',()=>{const P=GAME.P;
  if(document.hidden){BG.last=Date.now();if(P&&GAME.mode==='fly')BG.away={t:Date.now(),d:P.flight.dist||0,slept:0,alt:P.pos.y};if(BG.w)BG.w.postMessage(1);else BG.iv=setInterval(bgStep,100)}
  else{if(BG.w)BG.w.postMessage(0);clearInterval(BG.iv);const A=BG.away;BG.away=null;if(!A||!P||GAME.mode!=='fly')return;const km=((P.flight.dist||0)-A.d)/1000,mins=(Date.now()-A.t)/60000;if(mins<0.1)return;
    let t=`While you were away (${mins<1?Math.round(mins*60)+' s':Math.round(mins)+' min'}) you flew ${km.toFixed(km<10?1:0)} km`+(P.dead?' and crashed':P.onGround?' and are on the ground':` and are at ${Math.round(P.pos.y*FT).toLocaleString()} ft`)+'.';
    if(A.slept>5)t+=` Paused for ${Math.round(A.slept/60)||1} min while your computer was asleep.`;awayCard(t)}});
function awayCard(t){let c=$('awayCard');if(!c){c=document.createElement('div');c.id='awayCard';c.style.cssText='position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:70;background:rgba(9,13,20,.94);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:16px 20px;max-width:min(460px,90vw);font:15px/1.45 "IBM Plex Sans",system-ui,sans-serif;color:#e6edf6;text-align:center;pointer-events:auto';document.body.appendChild(c)}
  c.innerHTML=`<b style="display:block;font-size:13px;letter-spacing:.08em;color:#9fb3cc;margin-bottom:6px">WELCOME BACK</b>${t}<div style="margin-top:12px"><button class="btn" id="awayOk">OK</button></div>`;c.style.display='block';$('awayOk').onclick=()=>c.style.display='none';setTimeout(()=>{c.style.display='none'},15000)}

// ---------- clearer radio: its own box, one line per call, no garbled calls, slower voice ----------
(()=>{const st=document.createElement('style');st.textContent='#toast{top:calc(var(--top) + 96px)!important}#radioBox{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--top) + 96px);width:min(620px,86vw);z-index:6;pointer-events:none;display:flex;flex-direction:column;gap:4px;font:15px/1.4 "IBM Plex Sans",system-ui,sans-serif}#radioBox div{background:rgba(6,10,16,.88);border:1px solid rgba(255,255,255,.14);border-left:4px solid #5cc8ff;border-radius:8px;padding:7px 12px;color:#fff;transition:opacity .6s}#radioBox div.me{border-left-color:#ffd23f}#radioBox b{color:#5cc8ff;margin-right:6px}#radioBox div.me b{color:#ffd23f}#radioBox i{font-style:normal;font-size:11px;letter-spacing:.08em;color:#9fb3cc;margin-right:6px}';document.head.appendChild(st);
  const box=document.createElement('div');box.id='radioBox';const host=$('toast')?$('toast').parentNode:document.body;host.appendChild(box);
  const o=rlog;rlog=function(who,t,speak){t=String(t).replace(/\s*\.\.\.uh, say again\?/,'');RADIO.log.push({who,t});RADIO.log=RADIO.log.slice(-5);if(who!=='You')RADIO.last={who,t};
    const d=document.createElement('div');if(who==='You')d.className='me';const fq=(()=>{try{const s=tuned(GAME.P);return s&&s.f?s.f.toFixed(3):''}catch(e){return''}})();d.innerHTML=`${fq?`<i>${fq}</i>`:''}<b></b><span></span>`;d.querySelector('b').textContent=who+':';d.querySelector('span').textContent=t;box.appendChild(d);
    while(box.children.length>3)box.firstChild.remove();setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),700)},9000);
    if(speak&&SAVE.set.callouts&&window.speechSynthesis){try{const u=new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g,''));u.rate=0.95;u.pitch=1;u.volume=SAVE.set.vol;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
    try{atcDraw()}catch(e){}};
  setInterval(()=>{box.style.display=GAME.mode==='fly'?'flex':'none'},500)})();

// ---------- how many online button ----------
(()=>{const bar=document.querySelector('[data-k="Escape"]');if(!bar)return;const b=document.createElement('button');b.className='btn';b.id='onlineBtn';b.style.cssText='border-color:#5cf08a;color:#5cf08a';b.textContent='Online: 1';bar.parentNode.insertBefore(b,bar.nextSibling);
  const panel=document.createElement('div');panel.id='onlineList';panel.style.cssText='position:fixed;left:16px;top:110px;z-index:60;width:280px;max-height:60vh;overflow:auto;background:rgba(9,13,20,.95);border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:12px 14px;font:13px/1.5 "IBM Plex Sans",system-ui,sans-serif;color:#e6edf6;display:none;pointer-events:auto';document.body.appendChild(panel);
  const live=()=>{const now=Date.now(),L=[];try{for(const [id,p] of LIVE.peers)if(now-p.t<60000)L.push(p.n)}catch(e){}return L};
  const fill=()=>{const L=live(),ai=TR.list.filter(t=>t.st!=='gone').map(t=>(t.un||aiCall(t))+' · '+(t.A?t.A.name:''));const connected=!!(window.LIVE&&LIVE.ok)||(typeof LIVE!=='undefined'&&LIVE.ok);
    panel.innerHTML=`<div style="display:flex;align-items:center;margin-bottom:8px"><b style="letter-spacing:.06em">WHO IS ONLINE</b><span style="flex:1"></span><button class="btn" id="onlX" style="padding:2px 10px">Close</button></div>`+
      `<div style="color:#9fb3cc;font-size:11px;margin-bottom:4px">${connected?'Connected to live chat':'Live chat is connecting or offline'}</div>`+
      `<div style="color:#ffd23f">${myName()} (you)</div>`+L.map(n=>`<div style="color:#5cf08a"></div>`).join('')+
      `<div style="color:#9fb3cc;font-size:11px;margin:8px 0 2px">AI PILOTS FLYING NEAR YOU (${ai.length})</div>`+ai.map(()=>'<div style="color:#fff"></div>').join('');
    const greens=panel.querySelectorAll('div[style="color:#5cf08a"]');L.forEach((n,i)=>greens[i].textContent=n);const whites=panel.querySelectorAll('div[style="color:#fff"]');ai.forEach((n,i)=>whites[i].textContent=n);
    $('onlX').onclick=()=>panel.style.display='none'};
  b.onclick=()=>{panel.style.display=panel.style.display==='none'?'block':'none';if(panel.style.display==='block')fill()};
  setInterval(()=>{const n=live().length+1;b.textContent='Online: '+n+(n===1?' (just you)':'');if(panel.style.display==='block')fill()},2000)})();

// ---------- compass and coordinates ----------
(()=>{const w=document.createElement('div');w.id='compassBox';w.style.cssText='position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:5;pointer-events:none;text-align:center;font:12px "IBM Plex Mono",monospace;color:#e6edf6';
  w.innerHTML='<canvas id="compC" width="640" height="72" style="width:320px;height:36px;display:block;background:rgba(6,10,16,.78);border:1px solid rgba(255,255,255,.15);border-radius:8px"></canvas><div id="coordT" style="margin-top:4px;background:rgba(6,10,16,.78);border:1px solid rgba(255,255,255,.12);border-radius:6px;padding:2px 8px;display:inline-block"></div>';
  ($('toast')?$('toast').parentNode:document.body).appendChild(w);
  const c=$('compC'),g=c.getContext('2d'),NM={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'};
  const fmt=(v,p,n)=>Math.abs(v).toFixed(4)+'° '+(v>=0?p:n);
  function draw(){requestAnimationFrame(draw);const P=GAME.P;w.style.display=P&&GAME.mode==='fly'?'block':'none';if(w.style.display==='none')return;const hd=attitude(P).hdg,W=c.width,H=c.height,px=6;
    g.clearRect(0,0,W,H);g.textAlign='center';for(let d=Math.floor((hd-55)/5)*5;d<=hd+55;d+=5){const x=W/2+(d-hd)*px,dd=((d%360)+360)%360,big=dd%45===0;
      g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(x,H);g.lineTo(x,H-(dd%10===0?16:9));g.stroke();
      if(big){g.fillStyle=dd===0?'#ff5a4f':'#fff';g.font='bold 26px "IBM Plex Sans",sans-serif';g.fillText(NM[dd],x,32)}else if(dd%30===0){g.fillStyle='#9fb3cc';g.font='20px "IBM Plex Mono",monospace';g.fillText(String(dd/10),x,30)}}
    g.fillStyle='#ffd23f';g.beginPath();g.moveTo(W/2-10,0);g.lineTo(W/2+10,0);g.lineTo(W/2,14);g.fill();
    g.fillStyle='rgba(6,10,16,.95)';g.fillRect(W/2-44,H-34,88,30);g.fillStyle='#ffd23f';g.font='bold 24px "IBM Plex Mono",monospace';g.fillText(String(Math.round(((hd%360)+360)%360)%360).padStart(3,'0')+'°',W/2,H-10);
    let t;try{if(WORLD){const [la,lo]=xz2ll(P.pos.x,P.pos.z);t=fmt(la,'N','S')+'  '+fmt(lo,'E','W')}else{t='Island grid  '+(P.pos.x/1000).toFixed(2)+' km E  '+(-P.pos.z/1000).toFixed(2)+' km N'}}catch(e){t=''}
    $('coordT').textContent=t}
  draw()})();
try{TOUR.push(['#compassBox','Compass and coordinates','The compass shows which way you are pointing (red N is north, the yellow number is your heading). Under it are your coordinates: latitude and longitude on the real Earth, or grid position on the island.'])}catch(e){}
window.AIL16={ROUTE,routeAdd,AL,bgStep,routeMarkers};
