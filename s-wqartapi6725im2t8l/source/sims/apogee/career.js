/* ================= Apogee: space agency mode: money, missions, science, research and crew ================= */
Object.assign(PT,{sci:{nm:'Science pod (sensors and sample jar)',k:'sci',m:0.2,h:0.8,w:2.4}});
const COST={probe:1800,cone2:500,shield2:1600,adapter:900,tankXL:4200,vector:9000,mammoth:42000,ion:16000,srbL:7200,pod1:6000,pod3:15000,chute:1200,cone:500,shield:1500,dec:600,tankS:800,tankM:1500,tankL:3200,spark:4000,lifter:9000,thunder:22000,srb:3000,fins:400,legs:2500,sci:2800};
const TECH_X=1;const TECH=[{id:'t0',nm:'Rocketry basics',cost:0,parts:['pod1','chute','dec','tankS','tankM','spark','fins','sci']},{id:'t1',nm:'Bigger rockets',cost:12,parts:['lifter','tankL','cone','srb']},{id:'t2',nm:'Coming home safely',cost:20,parts:['shield']},{id:'t3',nm:'Landing gear and big crews',cost:45,parts:['legs','gridfin','pod3']},{id:'t4',nm:'Heavy lifting',cost:90,parts:['thunder','tankXL','adapter','cone2','shield2','srbL']},{id:'t5',nm:'Probes and deep space engines',cost:60,parts:['probe','vector']},{id:'t6',nm:'Monster rockets and ion drive',cost:180,parts:['mammoth','ion']}];
const MISSIONS=[
 {id:'m1',nm:'First launch',g:'Fly higher than 1 km.',pay:8000,sci:2,ok:()=>R&&R.maxAlt>1000},
 {id:'m2',nm:'Touch space',g:'Climb above 60 km, where the air ends.',pay:20000,sci:5,ok:()=>R&&R.maxAlt>60000},
 {id:'m3',nm:'Bring them home',g:'Go to space, then land safely on Terra with your crew.',pay:25000,sci:5,ok:()=>mv('returned')>0},
 {id:'m4',nm:'Orbit Terra',g:'Get into orbit: lowest point (periapsis) above 60 km.',pay:40000,sci:8,ok:()=>mv('orbit0')>0},
 {id:'m5',nm:'Science in orbit',g:'Collect any science while in space near Terra.',pay:15000,sci:4,ok:()=>Object.keys(CAR.sciDone).some(k=>k.includes('terra:space'))},
 {id:'m6',nm:'Fly past Luna',g:'Reach Luna and enter its pull.',pay:60000,sci:10,ok:()=>mv('soi1')>0},
 {id:'m7',nm:'Orbit Luna',g:'Get into orbit around Luna.',pay:80000,sci:12,ok:()=>mv('orbit1')>0},
 {id:'m8',nm:'Land on Luna',g:'Land safely on Luna.',pay:120000,sci:20,ok:()=>mv('land1')>0},
 {id:'m9',nm:'Moon rocks',g:'Take a surface sample on Luna and bring it back to Terra.',pay:150000,sci:25,ok:()=>CAR.rocks>0},
 {id:'m15',nm:'Space station',g:'Dock with Station Halo, 150 km above Terra (Flight tab: Dock with station).',pay:90000,sci:14,ok:()=>mv('dock')>0},
 {id:'m11',nm:'Another planet',g:'Fly into the pull of another planet (Cinder, Veil, Rust, Goliath or Rime).',pay:250000,sci:40,ok:()=>[3,4,5,7,10].some(b=>mv('soi'+b)>0)},
 {id:'m12',nm:'Red dust',g:'Land on Rust.',pay:400000,sci:60,ok:()=>mv('land5')>0},
 {id:'m13',nm:'The giant',g:'Get into orbit around Goliath.',pay:500000,sci:70,ok:()=>mv('orbit7')>0},
 {id:'m14',nm:'Ice moon',g:'Land on Frost, a moon of Goliath.',pay:700000,sci:90,ok:()=>mv('land8')>0},
 {id:'m10',nm:'Escape',g:'Leave Terra’s pull for good (escape speed).',pay:100000,sci:15,ok:()=>mv('escape')>0},
];
function crewRank(xp){return xp>=40?'Commander':xp>=18?'Veteran':xp>=6?'Pilot':'Rookie'}
function crewBonus(){return 1+0.1*(R&&R.crew?R.crew.filter(n=>{const c=CAR.crew.find(c=>c.nm===n);return c&&c.xp>=18}).length:0)}
const CREWPOOL=['Ada Vega','Yuri Kepler','Mae Orion','Neil Okafor','Sally Ride-Novak','Kalpana Ito','Chris Hadfield-Reyes','Valentina Peake','Rakesh Banerjee','Ellen Lovell','Kofi Mensah','Rin Tanaka'];
const CAR={mode:'career',funds:60000,sci:0,tech:{t0:1},done:{},sciDone:{},crew:[],rocks:0,flights:0};
function carNew(mode){Object.assign(CAR,{mode,funds:mode==='sandbox'?1e9:60000,sci:mode==='sandbox'?999:0,tech:mode==='sandbox'?Object.fromEntries(TECH.map(t=>[t.id,1])):{t0:1},done:{},sciDone:{},rocks:0,flights:0,crew:CREWPOOL.slice(0,4).map(n=>({nm:n,xp:0,st:'ready'}))});carSave()}
function carSave(){try{localStorage.setItem('apogee_career',JSON.stringify(CAR))}catch(e){}}
function carLoad(){try{const v=JSON.parse(localStorage.getItem('apogee_career')||'null');if(v&&v.mode){Object.assign(CAR,v);return true}}catch(e){}return false}
const partOK=p=>TECH.some(t=>CAR.tech[t.id]&&t.parts.includes(p));
const designCost=parts=>parts.reduce((s,p)=>s+(COST[p]||0),0);
function research(id){const t=TECH.find(x=>x.id===id);if(!t||CAR.tech[id])return;if(CAR.sci<t.cost)return toast(`You need ${t.cost} science (you have ${Math.floor(CAR.sci)})`);CAR.sci-=t.cost;CAR.tech[id]=1;carSave();toast(`Researched: ${t.nm}. New parts: ${t.parts.map(p=>PT[p].nm).join(', ')}`,6000);ev('research');chEv('research',{id});syncPanel()}
function hire(){if(CAR.crew.length>=12)return toast('Your astronaut corps is full');const cost=20000;if(CAR.funds<cost)return toast('Hiring costs 20,000');const nm=CREWPOOL.find(n=>!CAR.crew.some(c=>c.nm===n))||('Recruit '+(CAR.crew.length+1));CAR.funds-=cost;CAR.crew.push({nm,xp:0,st:'ready'});carSave();toast(`${nm} joins the astronaut corps`);syncPanel()}
/* ---------- science: run experiments in different places ---------- */
const EXP={crew:{nm:'Crew report',base:5,need:'crew'},sense:{nm:'Sensor reading',base:8,need:'sci'},sample:{nm:'Surface sample',base:14,need:'crew',landed:1}};
function situation(r){const q=rel(r,S.t),B0=BODIES[q.b],alt=Math.hypot(q.dx,q.dy,q.dz||0)-B0.R;if(r.landed>=0)return{b:q.b,s:'landed',m:q.b===0&&Math.abs(Math.atan2(q.dy,q.dx)-PAD_A)<0.01?0.3:1};
  if(B0.atm&&alt<B0.atm)return{b:q.b,s:alt<18000?'lowair':'highair',m:alt<18000?1:1.4};const near=Math.max(B0.atm||0,B0.R*0.4);return{b:q.b,s:alt<near?'space':'farspace',m:alt<near?2:2.6}}
const SITN={landed:'on the ground',lowair:'low in the air',highair:'high in the air',space:'in space nearby',farspace:'far out in space'};
function runExp(k){if(!R||R.dead)return;const E=EXP[k];if(E.need==='crew'&&!R.crew.length)return toast('This needs a crew on board');if(E.need==='sci'&&!has(R,'sci'))return toast('This needs a Science pod on the rocket');if(E.landed&&R.landed<0)return toast('Land first, then take a sample');
  const si=situation(R),key=`${k}:${BODIES[si.b].id}:${si.s}`;if(CAR.sciDone[key]||R.data.some(d=>d.key===key))return toast(`You already have a ${E.nm.toLowerCase()} from ${BODIES[si.b].nm} ${SITN[si.s]}`);
  const val=Math.round(E.base*si.m*(BODIES[si.b].sci||1));R.data.push({key,nm:`${E.nm}: ${BODIES[si.b].nm}, ${SITN[si.s]}`,val,moon:si.b===1&&k==='sample'});callout(`+${val} science stored`,R.x,R.y,'#9fe3ff');toast(`${E.nm} done ${SITN[si.s]} on ${BODIES[si.b].nm}. Worth ${val} science: send it home now for half, or bring it back for all of it.`,6000);ev('exp');chEv('exp',{k,b:si.b,s:si.s});syncPanel()}
function transmit(){if(!R||!R.data.length)return toast('No science data on board yet');let got=0;for(const d of R.data){const v=d.val*0.5;got+=v;CAR.sciDone[d.key]=1}CAR.sci+=got;R.data=[];carSave();toast(`Sent home: +${got.toFixed(1)} science`);ev('transmit');chEv('transmit',{});syncPanel()}
function recover(){if(!R)return;const onTerra=(R.landed===0||(R.onWheels&&R.wheelB===0))&&!R.dead;let got=0,pay=0;if(onTerra){for(const d of R.data){got+=Math.round(d.val*crewBonus());CAR.sciDone[d.key]=1;if(d.moon)CAR.rocks++}pay=Math.round(designCost(R.parts)*0.8);CAR.sci+=got;CAR.funds+=pay;for(const c of CAR.crew)if(c.st==='flying'){c.st='ready';c.xp+=Math.round(R.maxAlt/20000)+1}}
  carSave();checkMissions();if(onTerra)toast(`Recovered! +${got} science and ${pay.toLocaleString()} back for the parts.`,6000);R=null;DEB=[];PRED=[];toBuild()}
/* ---------- missions pay money ---------- */
function checkMissions(){if(CAR.mode==='sandbox'||S.scen!=='pad')return;for(const m of MISSIONS){if(CAR.done[m.id])continue;let ok=false;try{ok=m.ok()}catch(e){}if(ok){CAR.done[m.id]=1;CAR.funds+=m.pay;CAR.sci+=m.sci;carSave();toast(`Mission complete: ${m.nm}! +${m.pay.toLocaleString()} and +${m.sci} science`,6500);callout('Mission complete!',R?R.x:C0,R?R.y:C0,'#8fe39a');ev('mission');chEv('mission',{id:m.id})}}}
