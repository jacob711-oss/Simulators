
// ================= lessons, challenges, landing grades, menus and start-up =================
const EVS=new Set();function ev(n){EVS.add(n);if(GAME.mission)GAME.mission.ev.add(n)}
/* ---------- landing grade ---------- */
function gradeLanding(T,P){const fpm=Math.max(0,-T.vs*196.85),rw=T.rw;let txt=Math.round(fpm)+' fpm',stars=1,zone=null,cl=null;
  if(!rw){return{stars:0,fpm,txt:txt+', off the runway',word:'Off the runway',on:false}}
  const a=rw.a,trav=attitude(P).hdg,E=Math.abs(wrap180(a.ends[0].hdg-trav))<90?a.ends[0]:a.ends[1];zone=(T.pos.x-E.tx)*E.dx+(T.pos.z-E.tz)*E.dz;cl=(T.pos.x-E.tx)*E.rx+(T.pos.z-E.tz)*E.rz;
  txt+=', '+Math.abs(cl).toFixed(1)+' m '+(cl>0?'right':'left')+' of centre, '+Math.round(zone)+' m past the threshold';
  const inZone=zone>60&&zone<Math.max(450,a.len*0.33),centred=Math.abs(cl)<a.wid*0.25;
  if(fpm<240&&inZone&&centred)stars=3;else if(fpm<480&&(inZone||centred))stars=2;
  const word=fpm<120?'Butter smooth':fpm<240?'Smooth':fpm<480?'Firm':fpm<700?'Hard':'Very hard';return{stars,fpm,txt,word,on:true,a,zone,cl}}
function onTouch(P){const G=gradeLanding(P.touch,P);P.grade=G;if(P.flight.dist<200&&!P.air)return;ev('touch');ev(G.on?'landed_rwy':'landed_off');
  toast('Touchdown: '+G.word+'. '+G.txt+'. '+'*'.repeat(G.stars),6);if(AP.on){AP.on=false;apPanel()}}
function onLiftoff(P){ev('liftoff');P.liftT=P.t}
/* ---------- missions ---------- */
const H_=(hh)=>hh;const LESSONS=[
 {id:'L1',name:'First takeoff',ac:'wren',apt:'HBF',start:'rwy',hour:10,wx:'few',wind:5,wdir:90,
  brief:'Hold E (or Shift) for full throttle. Keep straight with the , and . keys (rudder), or the stick. At 55 kt pull back gently with W or the Down arrow. Climb to 500 ft above the field.',
  check(P,M){if(P.air&&P.agl*FT>500)return{ok:1,stars:P.maxG<1.8&&!M.ev.has('stalled')?3:P.maxG<2.4?2:1,txt:'You are flying! Highest load: '+P.maxG.toFixed(1)+' G.'}}},
 {id:'L2',name:'Turns and climbs',ac:'wren',apt:'HBF',start:'air',hour:11,wx:'few',wind:6,wdir:240,
  brief:'Roll gently with A and D (or Left and Right), then let the wings come level. Turn to a heading of 180 (south) and climb to 3,500 ft. Hold it for 10 seconds.',
  check(P,M){const at=attitude(P),ok=Math.abs(wrap180(at.hdg-180))<10&&Math.abs(P.pos.y*FT-3500)<250;M.hold=ok?(M.hold||0)+M.dt:0;if(M.hold>10)return{ok:1,stars:M.t<90?3:M.t<180?2:1,txt:'Done in '+Math.round(M.t)+' s.'}}},
 {id:'L3',name:'Your first landing',ac:'wren',apt:'HBF',start:'appr',dist:5000,hour:9,wx:'clear',wind:4,wdir:90,
  brief:'You are lined up 5 km out. Aim for the white bars, keep about 65 kt. The PAPI lights left of the runway show 2 white and 2 red when you are on the slope. Over the runway, close the throttle and raise the nose gently. Brake (B) to stop.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M)}},
 {id:'L4',name:'Stall and recover',ac:'wren',apt:'PNC',start:'air',hour:14,wx:'few',wind:3,wdir:20,
  brief:'Close the throttle and keep pulling the nose up until the STALL warning shows. Then push forward, add full power and climb away. Lose less than 400 ft.',
  start(P){SAVE.set.easyWas=SAVE.set.easy;SAVE.set.easy=false;toast('Easy mode is off for this lesson',3)},
  check(P,M){if(P.stall>0.15&&!M.st){M.st=1;M.alt0=P.pos.y;M.minA=P.pos.y}if(M.st){M.minA=Math.min(M.minA,P.pos.y);if(P.stall===0&&P.vel.y>1&&P.ias*KT>60){const lost=(M.alt0-M.minA)*FT;return{ok:1,stars:lost<200?3:lost<400?2:1,txt:'Height lost: '+Math.round(lost)+' ft.'}}}}},
 {id:'L5',name:'Fly the circuit',ac:'wren',apt:'HBF',start:'rwy',hour:16,wx:'few',wind:6,wdir:90,
  brief:'Take off, climb to 1,000 ft above the field, fly a loop round the airport (go at least 3 km away) and land back on the same runway.',
  check(P,M){const a=APT('HBF');if(P.agl*FT>900)M.hi=1;if(Math.hypot(P.pos.x-a.x,P.pos.z-a.z)>3000)M.far=1;if(M.hi&&M.far&&P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'HBF')}},
 {id:'L6',name:'Autopilot and navigation',ac:'heron',apt:'HBF',start:'air',dest:'PNC',hour:12,wx:'scattered',wind:8,wdir:200,
  brief:'Press Z to switch on the autopilot. The green arrow on the heading tape points to Pinecrest. Use the HDG buttons (or press H after turning) to steer there. Get within 2 km of Pinecrest.',
  check(P,M){const a=APT('PNC');if(Math.hypot(P.pos.x-a.x,P.pos.z-a.z)<2000)return{ok:1,stars:M.ev.has('ap')?(M.t<240?3:2):1,txt:M.ev.has('ap')?'The autopilot did the flying.':'You got there by hand. Try the autopilot for 2 or more stars.'}}},
 {id:'L7',name:'Let it land itself',ac:'albatross',apt:'NGI',start:'appr',dist:14000,hour:15,wx:'broken',wind:8,wdir:40,
  brief:'Albatross on a long final. Press Z for the autopilot, then press APR. It follows the magenta beams down to the runway and flares. After touchdown, brake with B and pull the throttle back.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M)}},
 {id:'L9',name:'Spin and recover',ac:'wren',apt:'MDV',start:'air',hour:12,wx:'clear',wind:2,wdir:160,
  brief:'Real planes can spin. Close the throttle, pull fully back and hold full left rudder (Q) as it stalls: one wing drops and it spins. To recover: throttle closed, full right rudder (E), stick forward until the spinning stops, then pull out gently.',
  start(P){SAVE.set.easyWas=SAVE.set.easy;SAVE.set.easy=false;toast('Easy mode is off for this lesson',3)},
  check(P,M){const yr=Math.abs(P.w.y);if(P.stall>0.3&&yr>0.7){M.sp=(M.sp||0)+M.dt;if(M.sp>1.5&&!M.spun){M.spun=1;M.alt0=P.pos.y;toast('You are spinning! Now recover.',3)}}
    if(M.spun&&P.stall===0&&yr<0.2&&P.vel.y>0&&P.ias*KT>65){const lost=(M.alt0-P.pos.y)*FT;return{ok:1,stars:lost<600?3:lost<1100?2:1,txt:'Recovered. Height lost after the spin started: '+Math.max(0,Math.round(lost))+' ft.'}}}},
 {id:'L8',name:'Riding rising air',ac:'kite',apt:'RDM',start:'air',hour:13,wx:'scattered',wind:12,wdir:70,
  brief:'Gliders have no engine. Fly along the windward side of ridges and under puffy clouds, where the air rises (watch the vertical speed). Stay up for 3 minutes.',
  check(P,M){if(M.t>180&&!P.onGround)return{ok:1,stars:P.pos.y>M.alt0?3:P.pos.y>M.alt0-300?2:1,txt:'Height change: '+Math.round((P.pos.y-M.alt0)*FT)+' ft.'}}}];
const CHALLENGES=[
 {id:'C1',name:'Island hop',ac:'heron',apt:'HBF',start:'rwy',dest:'CRK',hour:10,wx:'few',wind:9,wdir:110,brief:'Fly the Heron from Harbor Field across the sea to Coral Key (CRK) and land there.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'CRK')}},
 {id:'C2',name:'Cliff strip',ac:'wren',apt:'CLF',start:'appr',dist:4000,hour:8,wx:'few',wind:10,wdir:160,brief:'Cliffside Strip is only 650 m long, with a drop at each end. Land and stop on it.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'CLF')}},
 {id:'C3',name:'Mountain pass',ac:'heron',apt:'GLP',start:'appr',dist:6000,hour:12,wx:'scattered',wind:12,wdir:100,turb:0.6,brief:'Glacier Pass sits high in the mountains, where the air is thin and bumpy. Land the Heron there.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'GLP')}},
 {id:'C4',name:'Crosswind',ac:'wren',apt:'HBF',start:'appr',dist:4500,hour:11,wx:'scattered',wind:16,wdir:0,turb:0.5,brief:'A strong wind is blowing across the runway. Point the nose into the wind to track the centre line, then straighten up with the rudder just before touchdown.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'HBF')}},
 {id:'C5',name:'Night arrival',ac:'albatross',apt:'NGI',start:'appr',dist:12000,hour:22.5,wx:'clear',wind:6,wdir:40,brief:'Northgate International at night. Follow the approach lights and the PAPI, or let the autopilot fly the beams.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'NGI')}},
 {id:'C6',name:'Fog',ac:'albatross',apt:'BAY',start:'appr',dist:12000,hour:7,wx:'fog',wind:3,wdir:130,brief:'Bayview is in thick fog. You will not see the runway until the last moment. Use the autopilot approach (Z, then APR).',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'BAY')}},
 {id:'C7',name:'Engine failure',ac:'wren',apt:'HBF',start:'air',hour:13,wx:'few',wind:6,wdir:90,engOut:true,brief:'Your engine has stopped. Glide to any runway and land. Best glide speed is about 65 kt.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M)}},
 {id:'C8',name:'Storm',ac:'heron',apt:'EPT',start:'appr',dist:9000,hour:17,wx:'storm',wind:20,wdir:120,turb:1,brief:'Heavy rain, strong gusts and low cloud at Eastport. Get the Heron down.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'EPT')}},
 {id:'C9',name:'Ring run',ac:'swallow',apt:'HBF',start:'air',hour:15,wx:'few',wind:4,wdir:90,brief:'Fly the jet through all 10 rings in order, as fast as you can. The next ring glows green.',
  start(P,M){ringsMake(P,M)},check(P,M){return ringsTick(P,M)}},
 {id:'C10',name:'Long haul',ac:'albatross',apt:'NGI',start:'rwy',dest:'SCP',hour:9,wx:'scattered',wind:10,wdir:40,brief:'Take the airliner from Northgate International all the way south to Southcape (SCP). Use the autopilot and the map (M).',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'SCP')}},
 {id:'C11',name:'Ridge runner',ac:'kite',apt:'GLP',start:'air',dest:'RDM',hour:13,wx:'scattered',wind:14,wdir:80,brief:'Glide from Glacier Pass to Redrock Mesa (RDM) without an engine. Use ridge lift and thermals, then land.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'RDM')}},
 {id:'C13',name:'Airport hopper',ac:'wren',apt:'MDV',start:'rwy',dest:'HBF',hour:10,wx:'few',wind:5,wdir:160,brief:'There are 20 airports now. In one flight, land at 3 different airports (a touch-and-go counts: land, then add power and take off again). Press N or open the map (M) to pick the next one.',
  check(P,M){M.vis=M.vis||new Set();if(P.grade&&P.grade.on&&P.onGround&&!M.vis.has(P.grade.a.code)&&P.air){M.vis.add(P.grade.a.code);toast('Airports visited: '+M.vis.size+' of 3 ('+[...M.vis].join(', ')+')',3)}if(M.vis.size>=3)return{ok:1,stars:M.t<600?3:M.t<900?2:1,txt:'Visited '+[...M.vis].join(', ')+' in '+Math.round(M.t/60)+' min.'}}},
 {id:'C14',name:'Westhaven heavy',ac:'albatross',apt:'WHI',start:'appr',dist:15000,hour:19.2,wx:'broken',wind:12,wdir:120,turb:0.4,brief:'Bring the airliner into Westhaven International, the second big airport, at dusk with a gusty wind.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'WHI')}},
 {id:'C15',name:'Island chain',ac:'heron',apt:'SBK',start:'rwy',dest:'PBI',hour:11,wx:'scattered',wind:10,wdir:30,brief:'Fly from Sandbar Key in the far west all the way across the map to Pebble Island (PBI) in the east, and land there.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'PBI')}},
 {id:'C16',name:'By the book',ac:'wren',apt:'HBF',start:'rwy',dest:'MDV',hour:10,wx:'few',wind:6,wdir:240,brief:'Use the radio (Y): get a takeoff clearance from Harbor Field Tower, fly to Midvale (MDV), call Midvale Tower for a landing clearance, and land there.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3){if(!M.ev.has('atcTO'))return{fail:'You took off without a clearance from the tower.'};if(!M.ev.has('atcLand'))return{fail:'You landed without a landing clearance.'};return land(P,M,'MDV')}}},
 {id:'C12',name:'Sunset tour',ac:'wren',apt:'LKS',start:'rwy',dest:'SCP',hour:18.6,wx:'few',wind:5,wdir:0,brief:'Fly from Lakeside to Southcape as the sun goes down, and land before dark.',
  check(P,M){if(P.grade&&P.onGround&&P.vel.length()<3)return land(P,M,'SCP')}}];
function land(P,M,code){const G=P.grade;if(!G.on)return{fail:'You stopped off the runway.'};if(code&&G.a.code!==code)return{fail:'You landed at '+G.a.name+', not '+(APT(code)||{name:code}).name+'.'};return{ok:1,stars:G.stars,txt:G.word+' landing: '+G.txt+'.'}}
function ringsMake(P,M){const a=APT('HBF');M.rings=[];let x=P.pos.x,z=P.pos.z,h=attitude(P).hdg,y=P.pos.y;for(let i=0;i<10;i++){h+=(i%2?-1:1)*(25+i*6);const d=1400;x+=Math.sin(h*DEG)*d;z-=Math.cos(h*DEG)*d;y=Math.max(surfaceH(x,z)+150,y+(i%3-1)*120);
    const r=new THREE.Mesh(new THREE.TorusGeometry(26,2.2,8,32),new THREE.MeshBasicMaterial({color:0xffb020}));r.position.set(x,y,z);r.rotation.y=-h*DEG;GFX.sc.add(r);M.rings.push(r)}M.ri=0;GAME.nav=null}
function ringsTick(P,M){const r=M.rings[M.ri];if(!r)return;M.rings.forEach((q,i)=>q.material.color.setHex(i===M.ri?0x30ff70:i<M.ri?0x444444:0xffb020));const d=P.pos.distanceTo(r.position);
  if(d<30){M.ri++;blip(880,0.15);toast('Ring '+M.ri+' of 10',1);if(M.ri>=10){M.rings.forEach(q=>GFX.sc.remove(q));return{ok:1,stars:M.t<80?3:M.t<120?2:1,txt:'Time: '+M.t.toFixed(1)+' s.'}}}
  if(d<8000){const nv=r.position.clone().sub(P.pos);GAME.ringBrg=wrap360(Math.atan2(nv.x,-nv.z)*RAD)}}
function missionStart(def){GAME.mission={def,t:0,ev:new Set(),dt:0};const cfg=Object.assign({},def,{wind:def.wind,wdir:def.wdir});startFlight(cfg).then(()=>{const M=GAME.mission;if(!M)return;M.alt0=GAME.P.pos.y;if(def.start)def.start(GAME.P,M);brief(def)})}
function brief(def){$('briefT').textContent=def.name;$('briefB').textContent=def.brief;$('brief').classList.remove('hide');GAME.paused=true}
function missionTick(P,dt){const M=GAME.mission;if(!M||M.done)return;M.t+=dt;M.dt=dt;if(P.stall>0.3)M.ev.add('stalled');const r=M.def.check(P,M);if(!r)return;M.done=true;
  if(r.fail){missionFail(r.fail);return}const id=M.def.id,old=SAVE.stars[id]||0;SAVE.stars[id]=Math.max(old,r.stars);persist();if(SAVE.set.easyWas!=null){SAVE.set.easy=SAVE.set.easyWas;delete SAVE.set.easyWas;persist()}
  $('resT').textContent=M.def.name+': complete';$('resS').textContent='\u2605'.repeat(r.stars)+'\u2606'.repeat(3-r.stars);$('resB').textContent=r.txt||'';$('result').classList.remove('hide');blip(660,0.12);setTimeout(()=>blip(990,0.2),140);menuFill()}
function missionFail(why){const M=GAME.mission;if(!M)return;M.done=true;if(SAVE.set.easyWas!=null){SAVE.set.easy=SAVE.set.easyWas;delete SAVE.set.easyWas;persist()}$('resT').textContent=M.def.name+': not this time';$('resS').textContent='\u2606\u2606\u2606';$('resB').textContent=why.charAt(0).toUpperCase()+why.slice(1);$('result').classList.remove('hide')}

/* ---------- autopilot panel ---------- */
function apPanel(){const e=$('apP');if(!e)return;e.querySelector('[data-a=ap]').classList.toggle('on',AP.on);e.querySelector('[data-a=apr]').classList.toggle('on',AP.apr);
  $('apH').textContent=String(Math.round(wrap360(AP.hdg))).padStart(3,'0');$('apA').textContent=Math.round(SAVE.set.metric?AP.alt:AP.alt*FT/100)*(SAVE.set.metric?1:100);$('apS').textContent=AP.man?'MAN':AP.spd>0?Math.round(SAVE.set.metric?AP.spd*3.6:AP.spd*KT):'--'}
function apBtn(a,d){const P=GAME.P;if(!P)return;if(a==='ap'){apToggle();return}if(a==='apr'){AP.apr=!AP.apr;AP.loc=AP.gs=AP.flare=false;if(AP.apr&&!AP.on)apToggle();if(AP.apr){const I=ilsInfo(P);toast(I?'Approach armed for '+I.a.name+' runway '+I.E.num:'Approach armed. Steer toward the runway so the beams can be caught (navigate with N).',3);ev('apr')}}
  if(a==='hdg')AP.hdg=wrap360(Math.round((AP.hdg+d*5)/5)*5);if(a==='alt')AP.alt=Math.max(150,AP.alt+d*(SAVE.set.metric?100:500/FT));if(a==='spd'){AP.spd=Math.max(20,AP.spd+d*5/KT);AP.man=false}apPanel()}

/* ---------- parked planes at the airport you are near ---------- */
function parkTick(cp){for(const a of APTS){const near=Math.hypot(a.x-cp.x,a.z-cp.z)<7000;if(near&&!a.parked){a.parked=new THREE.Group();const types=a.kind==='intl'?['albatross','albatross','heron','swallow']:a.city?['heron','wren']:['wren'];
      types.slice(0,a.parkN).forEach((t,i)=>{const m=buildAC(t,true),b=new THREE.Box3().setFromObject(m);m.position.set(a.apron.x+10,-b.min.y+0.1,a.apron.z-((a.parkN-1)/2-i)*(t==='albatross'?48:30));m.rotation.y=-Math.PI/2;m.userData.props.forEach(p=>p.userData.disc.visible=false);a.parked.add(m)});
      a.G.add(a.parked)}if(a.parked)a.parked.visible=near}}

/* ---------- menus ---------- */
const WXN={clear:'Clear',few:'A few clouds',scattered:'Scattered clouds',broken:'Mostly cloudy',overcast:'Overcast',rain:'Rain',storm:'Storm',fog:'Fog'};
let THUMBS={};function makeThumbs(){const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(320,180);r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;
  const sc=new THREE.Scene();sc.environment=GFX.envRT?GFX.envRT.texture:null;const l=new THREE.DirectionalLight(0xffffff,2.2);l.position.set(-3,5,-4);sc.add(l);sc.add(new THREE.HemisphereLight(0xdfefff,0x404040,0.8));
  for(const id of AC_ORDER){const m=buildAC(id,true);const b=new THREE.Box3().setFromObject(m),s=b.getSize(V(0,0,0)),c=b.getCenter(V(0,0,0));m.position.sub(c);sc.add(m);const cam=new THREE.PerspectiveCamera(30,16/9,0.1,500),d=Math.max(s.x,s.z)*1.55;cam.position.set(-d*0.75,d*0.33,-d*0.65);cam.lookAt(0,0,0);r.render(sc,cam);THUMBS[id]=r.domElement.toDataURL();sc.remove(m)}r.dispose()}
function menuFill(){const ac=$('acList');ac.innerHTML=AC_ORDER.map(id=>{const A=ACS[id];return`<button class="acCard${SAVE.free.ac===id?' sel':''}" data-ac="${id}"><img src="${THUMBS[id]||''}" alt=""><b>${A.name}</b><i>${A.kind}</i><span>${A.desc}</span></button>`}).join('');
  const opts=APTS.map(a=>`<option value="${a.code}">${a.name} (${a.code})</option>`).join('');$('fApt').innerHTML=opts;$('fDest').innerHTML='<option value="">Same airport</option>'+opts;$('fApt').value=SAVE.free.apt;$('fDest').value=SAVE.free.dest||'';
  $('fStart').value=SAVE.free.start;$('fHour').value=SAVE.free.hour;$('fWx').innerHTML=Object.keys(WXN).map(k=>`<option value="${k}">${WXN[k]}</option>`).join('');$('fWx').value=SAVE.free.wx;$('fWind').value=SAVE.free.wind;$('fWdir').value=SAVE.free.wdir;freeLabels();
  const card=(d)=>{const s=SAVE.stars[d.id]||0;return`<button class="mis" data-m="${d.id}"><b>${d.name}</b><i>${ACS[d.ac].name} · ${(APT(d.apt)||{name:d.apt}).name}</i><span>${d.brief.split('. ')[0]}.</span><em>${'\u2605'.repeat(s)}${'\u2606'.repeat(3-s)}</em></button>`};
  $('lesList').innerHTML=LESSONS.map(card).join('');$('chList').innerHTML=CHALLENGES.map(card).join('');
  const tot=[...LESSONS,...CHALLENGES].reduce((s,d)=>s+(SAVE.stars[d.id]||0),0);$('starTot').textContent=tot+' / '+(LESSONS.length+CHALLENGES.length)*3+' stars';
  const S=SAVE.set;$('sMetric').checked=S.metric;$('sEasy').checked=S.easy;$('sARud').checked=S.autoRud!==false;$('sTraf').checked=S.traffic!==false;$('sTAs').checked=S.turnAs!==false;$('sInv').checked=!!S.invert;$('sYoke').checked=S.yoke;$('sCall').checked=S.callouts;$('sVol').value=S.vol;$('sQual').value=S.quality;$('sCam').value=S.cam0||'chase'}
function freeLabels(){const h=+$('fHour').value;$('fHourL').textContent=String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round((h%1)*60)).padStart(2,'0');$('fWindL').textContent=$('fWind').value+' kt from '+String($('fWdir').value).padStart(3,'0')+'°'}
function readFree(){const F=SAVE.free;F.apt=$('fApt').value;F.dest=$('fDest').value;F.start=$('fStart').value;F.hour=+$('fHour').value;F.wx=$('fWx').value;F.wind=+$('fWind').value;F.wdir=+$('fWdir').value;persist();return Object.assign({},F,{dest:F.dest||F.apt})}
function menuInit(){const m=$('menu');m.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.tab){m.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===t));m.querySelectorAll('.pane').forEach(p=>p.classList.toggle('hide',p.id!==t.dataset.tab))}
    if(t.dataset.ac){SAVE.free.ac=t.dataset.ac;persist();m.querySelectorAll('.acCard').forEach(x=>x.classList.toggle('sel',x===t))}
    if(t.id==='fGo'){GAME.mission=null;audioInit();startFlight(readFree())}
    if(t.dataset.m){audioInit();missionStart([...LESSONS,...CHALLENGES].find(d=>d.id===t.dataset.m))}
    if(t.id==='fMap'){toggleMap(true);GAME.pickMap=true}});
  ['fHour','fWind','fWdir'].forEach(id=>$(id).addEventListener('input',freeLabels));
  const S=SAVE.set,bind=(id,k,f)=>$(id).addEventListener('change',e=>{S[k]=f?f(e.target):e.target.checked;persist();if(k==='quality'){GFX.r.shadowMap.enabled=S.quality!=='low'}});
  bind('sMetric','metric');bind('sEasy','easy');bind('sARud','autoRud');bind('sTraf','traffic');bind('sTAs','turnAs');bind('sInv','invert');bind('sYoke','yoke');bind('sCall','callouts');bind('sVol','vol',t=>+t.value);bind('sQual','quality',t=>t.value);bind('sCam','cam0',t=>t.value);
  $('bigC').addEventListener('click',e=>{const a=mapPick(e);if(!a)return;if(GAME.mode==='menu'||GAME.pickMap){$('fApt').value=a.code;drawBig(a);GAME.pickMap=false;setTimeout(()=>toggleMap(false),350)}else{GAME.nav={a,end:null};drawBig();toast('Navigating to '+a.name,2);ev('nav')}});
  $('mapX').onclick=()=>toggleMap(false);
  // in flight
  $('pResume').onclick=()=>togglePause(false);$('pRestart').onclick=restart;$('pMenu').onclick=toMenu;$('cRetry').onclick=restart;$('cMenu').onclick=toMenu;$('rRetry').onclick=restart;$('rMenu').onclick=toMenu;
  $('rNext').onclick=()=>{const all=[...LESSONS,...CHALLENGES],M=GAME.mission;const i=M?all.indexOf(M.def):-1;if(i>=0&&i<all.length-1)missionStart(all[i+1]);else toMenu()};
  $('briefGo').onclick=()=>{$('brief').classList.add('hide');GAME.paused=false};
  $('pHour').addEventListener('input',e=>{GAME.hour=+e.target.value;lightingTick(GAME.hour)});$('pWx').innerHTML=Object.keys(WXN).map(k=>`<option value="${k}">${WXN[k]}</option>`).join('');$('pWx').addEventListener('change',e=>{WX.kind=e.target.value;applyWx();lightingTick(GAME.hour)});
  $('apP').addEventListener('click',e=>{const t=e.target.closest('button');if(t)apBtn(t.dataset.a,+(t.dataset.d||0))});
  $('ctl').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!GAME.P)return;const k=t.dataset.k;if(k)onKey(k,{preventDefault(){}})});
  const o=$('pause');o.addEventListener('pointerdown',()=>{$('pHour').value=GAME.hour;$('pWx').value=WX.kind})}
function restart(){$('pause').classList.add('hide');const M=GAME.mission;if(M){missionStart(M.def)}else startFlight(GAME.cfg)}
function toMenu(){if(GAME.mission&&GAME.mission.rings)GAME.mission.rings.forEach(q=>GFX.sc.remove(q));GAME.mission=null;GAME.mode='menu';GAME.paused=false;['pause','crash','result','brief','panel'].forEach(i=>$(i).classList.add('hide'));hudShow(false);if(GAME.mesh)GFX.sc.remove(GAME.mesh);for(const s of FX.parts)GFX.sc.remove(s);FX.parts=[];GAME.P=null;if(SND.ctx)SND.ctx.suspend();
  WX.kind='few';applyWx();GAME.hour=17.2;lightingTick(GAME.hour);menuFill();$('menu').classList.remove('hide')}

/* ---------- start-up ---------- */
async function boot(){const L=$('loadTxt');L.textContent='Shaping the land';await new Promise(r=>setTimeout(r,30));await buildGrid(p=>{L.textContent='Shaping the land '+Math.round(p*100)+'%'});
  L.textContent='Planting forests and building towns';await new Promise(r=>setTimeout(r,30));initGfx();GAME.hour=17.2;WX.kind='few';applyWx();lightingTick(GAME.hour);
  L.textContent='Rolling out the planes';await new Promise(r=>setTimeout(r,30));makeThumbs();menuInit();menuFill();touchInit();
  if('ontouchstart' in window)document.body.classList.add('touch');
  setInterval(()=>{if(GAME.mode==='fly'){apPanel();parkTick(GFX.cam.position)}else parkTick(GFX.cam.position)},1000);
  $('loading').classList.add('hide');$('menu').classList.remove('hide');requestAnimationFrame(frame);
  const q=new URLSearchParams(location.search);if(q.get('fly')){SAVE.free.ac=q.get('fly');startFlight(Object.assign({},SAVE.free,{ac:q.get('fly'),start:q.get('start')||'rwy',apt:q.get('apt')||'HBF',dest:q.get('apt')||'HBF'}))}
  window.AIL={controls,apToggle,ilsInfo,gradeLanding,GAME,APTS,ACS,startFlight,missionStart,LESSONS,CHALLENGES,AP,apBtn,attitude,setCam,KEYS,GFX,NP,WX,applyWx,lightingTick,stepPlane,onKey,toMenu,surfaceH}}
boot().catch(e=>{$('loadTxt').textContent='Sorry, something went wrong: '+e.message;console.error(e)});
})();
