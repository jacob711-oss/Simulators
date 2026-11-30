/* ================= Apogee: plan your whole flight, check the fuel, then let the autopilot fly it ================= */
// A flight plan is a list of steps. Each step knows roughly how much Δv (speed change) it needs, so you can see
// before launch whether your rocket can do the whole trip. "Fly the plan" then runs the steps one after another.
const FP={steps:[],i:-1,ph:'',on:false,t0:0,prev:null,startB:0,corr:false,wait:0};
const FPK={orbit:'Fly to orbit',tilt:'Tilt the orbit',go:'Go to a world',round:'Make the orbit round',land:'Land',home:'Come home to Terra'};
const vcirc=(b,h)=>Math.sqrt(BODIES[b].mu/(BODIES[b].R+h));
const lowOrb=b=>Math.max((BODIES[b].atm||0)+15000,30000);
// rough Δv for leaving (or arriving at) a world's low orbit with leftover speed vinf
const vEsc=(b,vinf)=>{const r=BODIES[b].R+lowOrb(b);return Math.sqrt(vinf*vinf+2*BODIES[b].mu/r)-Math.sqrt(BODIES[b].mu/r)};
function hohmann(mu,r1,r2){const a=(r1+r2)/2;return[Math.abs(Math.sqrt(mu/r1)*(Math.sqrt(r2/a)-1)),Math.abs(Math.sqrt(mu/r2)*(1-Math.sqrt(r1/a)))]}
// how much Δv to get from world a (low orbit) to world b (low orbit)
function fpTransfer(a,b,capture){if(a===b)return 0;const A=BODIES[a],B=BODIES[b];
  if(B.parent===a){const [d1,d2]=hohmann(A.mu,A.R+lowOrb(a),B.orbit);return d1+(capture?vEsc(b,d2):0)}
  if(A.parent===b){const [d1,d2]=hohmann(B.mu,A.orbit,B.R+lowOrb(b));return vEsc(a,d1)+(capture?d2:0)}
  if(A.parent===B.parent){const [d1,d2]=hohmann(BODIES[A.parent].mu,A.orbit,B.orbit);return vEsc(a,d1)+(capture?vEsc(b,d2):0)}
  // further apart: go up to the parent's level, across, then down
  if(A.parent!==SUN&&A.parent>=0)return fpTransfer(a,A.parent,false)+fpTransfer(A.parent,b,capture)*0.9;
  if(B.parent!==SUN&&B.parent>=0)return fpTransfer(a,B.parent,false)+fpTransfer(B.parent,b,capture);return 0}
// walk the plan, keeping track of where the rocket will be, and estimate each step's Δv
function fpEstimate(){let at=0,state='ground';if(R&&!R.dead&&MODE==='flight'&&!(FP.on&&FP.i>0)){at=rel(R,S.t).b;state=R.landed>=0?'ground':'orbit'}const out=[];for(const s of FP.steps){let dv=0,note='';const B=BODIES[at];
    if(s.k==='orbit'){dv=state==='ground'?vcirc(at,lowOrb(at))*(B.atm?1.35:1.1)+(B.atm?600:0):0;state='orbit';note=`around ${B.nm}`}
    else if(s.k==='tilt'){dv=2*vcirc(at,lowOrb(at))*Math.sin(Math.abs(s.deg)*Math.PI/360);note=`${s.deg>0?'+':''}${s.deg}°`}
    else if(s.k==='go'){dv=(state==='ground'?vcirc(at,lowOrb(at))*1.3:0)+fpTransfer(at,s.b,true);at=s.b;state='orbit';note=`to ${BODIES[s.b].nm}`}
    else if(s.k==='round'){dv=40;note=''}
    else if(s.k==='land'){dv=state==='ground'?0:(B.atm&&B.rho0>=1?150:B.atm?vcirc(at,lowOrb(at))*0.45:vcirc(at,lowOrb(at))*1.05);state='ground';note=`on ${B.nm}`}
    else if(s.k==='home'){if(state==='ground'&&at!==0)dv+=vcirc(at,lowOrb(at))*(B.atm?1.35:1.1);if(at!==0)dv+=fpTransfer(at,0,false);dv+=at===0&&state==='orbit'?120:60;at=0;state='ground';note='land on Terra'}
    out.push({dv,note})}return out}
function fpRocketDv(){const r=R&&!R.dead?R:null;return(r?stats(r.parts,r.fuel):stats(DESIGN,null,DSIDE)).reduce((s,x)=>s+x.dv,0)}
/* ---------- the panel ---------- */
function fpRender(){const box=$('fpBox');if(!box)return;const est=fpEstimate(),tot=est.reduce((s,e)=>s+e.dv,0),have=fpRocketDv(),ok=have>=tot*1.1;
  const tgtOpts=BODIES.map((B,i)=>B.kind==='star'||i===0?'':`<option value="${i}">${B.nm}</option>`).join('');
  box.innerHTML=`<div class="row"><select id="fpK" class="btn">${Object.keys(FPK).map(k=>`<option value="${k}">${FPK[k]}</option>`).join('')}</select><select id="fpB" class="btn">${tgtOpts}</select><input id="fpDeg" class="btn" type="number" value="10" min="-90" max="90" step="1" style="width:4.5em" title="degrees of tilt"></div>
  <div class="evs"><button class="btn" id="fpAdd">＋ Add step</button><button class="btn" id="fpEx">Example: Luna and back</button><button class="btn" id="fpClr">Clear</button></div>
  <ol class="fplist">${FP.steps.map((s,i)=>`<li class="${FP.on&&i===FP.i?'now':FP.on&&i<FP.i?'done':''}">${FPK[s.k]} <span class="k">${est[i].note}</span> <span class="v">${fmtN(est[i].dv)} m/s</span> <button class="btn" data-fpdel="${i}" aria-label="Remove step">✕</button></li>`).join('')}</ol>
  ${FP.steps.some(x=>x.k==='home'||(x.k==='land'&&BODIES[x.b??0]&&BODIES[x.b??0].atm))&&!(R&&!R.dead?has(R,'shield'):DESIGN.some(p=>PT[p].k==='shield'))?'<p class="note" style="color:#ffb36b">Coming back through the air: add a Heat shield under the capsule, or it may overheat.</p>':''}<p class="note">Plan needs about <b>${fmtN(tot)} m/s</b>. Your rocket has <b style="color:${ok?'#8fe39a':'#ff8a7a'}">${fmtN(have)} m/s</b>${FP.steps.length?ok?': enough, with some spare.':': not enough. Add fuel or stages, or plan a shorter trip.':'.'}</p>
  <div class="evs"><button class="btn primary" id="fpGo">${FP.on?'⏹ Stop the plan':'▶ Fly the plan'}</button></div><p class="note" id="fpState">${FP.on?fpStatus():''}</p>`;
  const kSel=$('fpK');const vis=()=>{$('fpB').hidden=kSel.value!=='go';$('fpDeg').hidden=kSel.value!=='tilt'};kSel.value=FP.lastK||'orbit';vis();kSel.onchange=()=>{FP.lastK=kSel.value;vis()};
  $('fpAdd').onclick=()=>{const k=kSel.value,s={k};if(k==='go')s.b=+$('fpB').value;if(k==='tilt')s.deg=clamp(+$('fpDeg').value||0,-90,90);FP.steps.push(s);ev('fpadd');fpRender()};
  $('fpEx').onclick=()=>{FP.steps=[{k:'orbit'},{k:'go',b:1},{k:'land'},{k:'home'}];ev('fpadd');fpRender()};
  $('fpClr').onclick=()=>{FP.steps=[];fpStop('');fpRender()};
  box.querySelectorAll('[data-fpdel]').forEach(b=>b.onclick=()=>{FP.steps.splice(+b.dataset.fpdel,1);fpRender()});
  $('fpGo').onclick=()=>{if(FP.on)return fpStop('Flight plan stopped: you have the controls');fpStart()}}
function fpStatus(){const s=FP.steps[FP.i];if(!s)return'';return`Step ${FP.i+1} of ${FP.steps.length}: ${FPK[s.k]}${s.k==='go'?' '+BODIES[s.b].nm:''}${FP.ph?' · '+({search:'working out the burn',burn:'burning',coast:'coasting there',corr:'fine-tuning the path',cap:'slowing into orbit',run:'in progress',climb:'climbing to orbit',fall:'coming down'}[FP.ph]||FP.ph):''}`}
/* ---------- flying the plan ---------- */
function fpStart(){if(!FP.steps.length)return toast('Add some steps first');if(!R||R.dead){if(MODE==='build'){launch();if(!R)return}else return toast('Launch a rocket first')}FP.on=true;FP.i=0;FP.ph='';ev('fpstart');chEv('fpstart',{n:FP.steps.length});toast('Flying your plan. Press Stop the plan to take over at any time.',5000);fpRender()}
function fpStop(msg){FP.on=false;FP.ph='';if(AP.mode)apOff('');if(msg)toast(msg,5000);fpRender()}
function fpNext(){FP.i++;FP.ph='';FP.corr=false;if(FP.i>=FP.steps.length){FP.on=false;ev('fpdone');chEv('fpdone',{n:FP.steps.length});toast('Flight plan complete!',6000)}fpRender()}
const fpOrbiting=()=>{const o=orbitOf(R,S.t),B=BODIES[o.b];return R.landed<0&&o.e<1&&o.pe>(B.atm||0)+2000};
function fpSearch(tg){window.XFERNONE=false;G.target=tg;const ts=$('tgtSel');if(ts)ts.value=tg;FP.prev=PLAN;FP.t0=performance.now();findTransfer();FP.ph='search'}
// on the way to a moon: a small correction burn now so the pass is a safe height above it
function fpMoonFix(tg){const b=rel(R,S.t).b,T=BODIES[tg],want=(T.atm||0)+30000;
  // follow the path until it enters the moon's pull, then read off exactly how low the pass will be
  const ev=(dv,dvn)=>{const st={x:R.x,y:R.y,z:R.z||0,vx:R.vx,vy:R.vy,vz:R.vz||0,t:S.t};applyDv(st,b,dv,dvn);for(let i=0;i<5000&&st.t-S.t<5*86400;i++){railStep(st,railDt(st,0.02));if(domBody(st.x,st.y,st.t,st.z)===tg){const bp=bodyPos(tg,st.t),bv=bodyVel(tg,st.t),o=orbitFrom(tg,st.x-bp[0],st.y-bp[1],st.vx-bv[0],st.vy-bv[1],st.z,st.vz);return Math.abs(o.pe-want)}}return 1e9};
  let best={dv:0,dvn:0,s:ev(0,0)};for(let dv=-150;dv<=150;dv+=10){const v=ev(dv,0);if(v<best.s)best={dv,dvn:0,s:v}}
  for(const step of [40,15,5,2,0.7])for(const [a,c] of [[step,0],[-step,0],[0,step],[0,-step],[0,step*3],[0,-step*3]]){const v=ev(best.dv+a,best.dvn+c);if(v<best.s)best={dv:best.dv+a,dvn:best.dvn+c,s:v}}
  const s0=ev(0,0);if(s0<20000){window.__fix={skip:1,s0};return}
  if((best.dv||best.dvn)&&best.s<1e9){PLAN={at:'now',dv:best.dv,dvn:best.dvn};syncPlanUI();planCompute();apStart('burn');FP.ph='corrb';sayT('Plan: small course correction on the way to '+T.nm,3000);window.__fix={dv:best.dv,dvn:best.dvn,s:best.s,s0:ev(0,0)}}else window.__fix={none:1,s:best.s}}
function fpTick(){if(!FP.on)return;if(!R||R.dead)return fpStop(R&&R.dead?'Flight plan stopped: the rocket was lost':'');const s=FP.steps[FP.i];if(!s)return;const o=orbitOf(R,S.t),here=o.b;
  // never hit the air (or the ground) at high time warp
  if(s.k==='orbit'){if(FP.ph===''){if(fpOrbiting())return fpNext();apStart('orbit');FP.ph='climb'}else if(!AP.mode){if(fpOrbiting())fpNext();else fpStop('Could not reach orbit: the rocket may need more fuel')}return}
  if(s.k==='tilt'){if(FP.ph===''){if(!fpOrbiting())return fpStop('Get into orbit before tilting');PLAN={at:'now',dv:0,dvn:Math.round(2*o.spd*Math.sin(s.deg*Math.PI/360))};syncPlanUI();planCompute();apStart('burn');FP.ph='burn'}else if(!AP.mode)fpNext();return}
  if(s.k==='round'){if(FP.ph===''){circAt(o.vr>0?'ap':'pe');apStart('burn');FP.ph='burn'}else if(!AP.mode)fpNext();return}
  if(s.k==='land'){if(FP.ph===''){if(R.landed>=0)return fpNext();apStart('land');FP.ph='fall'}else if(R.landed>=0){fpNext()}else if(!AP.mode)fpStop('The landing autopilot stopped: take over!');return}
  if(s.k==='home'&&here===0&&FP.ph!=='launch'){if(R.landed===0)return fpNext();if(FP.ph!=='home'){apStart('home');FP.ph='home'}else if(R.landed===0){fpNext()}return}
  // going to another world (or home from one): climb to orbit if needed, find the transfer, burn, coast, fine-tune, capture
  const tg=s.k==='home'?0:s.b;if(here===tg&&FP.ph!=='cap'&&FP.ph!=='coast'&&FP.ph!=='launch'&&s.k==='go'&&fpOrbiting())return fpNext();
  if(FP.ph===''){if(R.landed>=0||!fpOrbiting()){apStart('orbit');FP.ph='launch';return}FP.startB=here;fpSearch(tg);return}
  if(FP.ph==='launch'){if(!AP.mode){if(!fpOrbiting())return fpStop('Could not get back into orbit');FP.startB=here;fpSearch(tg)}return}
  if(FP.ph==='search'&&window.XFERNONE){FP.ph=FP.corr?'coast':'';if(!FP.corr)fpStop('No transfer found');return}
  if(FP.ph==='search'){if(PLAN!==FP.prev&&(PLAN.dv||PLAN.dvn)){apStart('burn');FP.ph='burn';return}if(performance.now()-FP.t0>45000)fpStop(`No transfer to ${BODIES[tg].nm} found from here. Try from a lower, round orbit.`);return}
  if(FP.ph==='burn'){if(!AP.mode){FP.ph='coast';FP.wait=S.t}return}
  if(FP.ph==='coast'){if(here===tg){if(s.k==='home'){apStart('home');FP.ph='home';return}
      // heading straight into the world? a small sideways burn first lifts the closest pass to a safe height
      const want=(BODIES[tg].atm||0)+Math.max(20000,BODIES[tg].R*0.05);if(o.pe<want-5000&&!FP.fixed){FP.fixed=true;const bp=bodyPos(tg,S.t),bv=bodyVel(tg,S.t);let best=null;for(let pro=-400;pro<=400;pro+=25)for(const sg of [1,-1])for(let d=0;d<=900;d+=15){const st={x:R.x,y:R.y,z:R.z||0,vx:R.vx,vy:R.vy,vz:R.vz||0,t:S.t};applyDv(st,tg,pro,sg*d);const pe=orbitFrom(tg,st.x-bp[0],st.y-bp[1],st.vx-bv[0],st.vy-bv[1],st.z,st.vz).pe;if(pe>=want){const c=Math.hypot(pro,d);if(!best||c<best.c)best={d,sg,pro,c};break}}
        if(best){PLAN={at:'now',dv:best.pro,dvn:best.sg*best.d};syncPlanUI();planCompute();apStart('burn');FP.ph='fixpe';return}}
      FP.fixed=false;if(o.pe<(BODIES[tg].atm||0)+2000){apStart('land');FP.ph='emland';sayT('Plan: the pass is too low to fix, landing on '+BODIES[tg].nm+' instead',4000);return}circAt('pe');apStart('burn');FP.ph='cap';return}
    // once well clear of the world we left, fine-tune the path one time
    if(!FP.corr&&here!==FP.startB&&S.t-FP.wait>(BODIES[here].kind==='star'?86400*2:3600)){FP.corr=true;fpSearch(tg);return}
    if(!FP.corr&&here===FP.startB&&BODIES[tg].parent===here&&S.t-FP.wait>1200){FP.corr=true;predict();const T2=BODIES[tg],cl=PINFO.closest;if(!(PINFO.encTarget&&cl>(T2.atm||0)+20000&&cl<T2.soi*0.4)){fpMoonFix(tg);return}}
    const want=SIM.speeds.length-1;if(S.speedI<want-1&&here!==tg)setSpeed(here===FP.startB?Math.min(want,4):want);return}
  if(FP.ph==='fixpe'){if(!AP.mode)FP.ph='coast';return}
  if(FP.ph==='emland'){if(R.landed>=0){const nx=FP.steps[FP.i+1];if(nx&&nx.k==='land')FP.i++;fpNext()}else if(!AP.mode)fpStop('The landing autopilot stopped: take over!');return}
  if(FP.ph==='corrb'){if(!AP.mode){FP.ph='coast';FP.wait=S.t}return}
  if(FP.ph==='cap'){if(!AP.mode){if(s.k==='go')fpNext();else FP.ph=''}return}
  if(FP.ph==='home'&&R.landed===0){fpNext()}}
(()=>{const oA=apTick;apTick=dt=>{try{fpTick(dt)}catch(e){console.error(e);fpStop('Flight plan stopped (something went wrong)')}return oA(dt)}})();
// redraw the plan list now and then while flying (to tick off steps and update the fuel check)
setInterval(()=>{if($('fpBox')&&!$('home').hidden===false){const k=JSON.stringify([FP.steps,FP.i,FP.ph,FP.on,Math.round(fpRocketDv()/50)]);if(k!==FP.lastKey){FP.lastKey=k;if(!document.activeElement||!$('fpBox').contains(document.activeElement))fpRender()}}},700);
