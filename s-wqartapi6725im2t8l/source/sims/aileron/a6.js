/* ---------- radio and air traffic control ---------- */
const RADIO={act:0,sby:0,open:false,log:[],clr:{},said:{},atisN:0};
function fq(code,k){let h=0;for(const c of code)h=(h*31+c.charCodeAt(0))%9973;const ch=n=>Math.round(n/0.025)*0.025;
  return k==='atis'?ch(126.0+(h%120)*0.025):k==='gnd'?ch(121.6+(h%14)*0.025):ch(118.1+(h%76)*0.025)}
const CENTER=132.45;
const fmtF=f=>f.toFixed(3);
function stations(P){const out=[],x=P.pos.x,z=P.pos.z;
  for(const a of APTS){const d=Math.hypot(a.x-x,a.z-z);if(d>60000)continue;out.push({a,d,k:'atis',f:fq(a.code,'atis'),nm:a.name+' ATIS'},{a,d,k:'gnd',f:fq(a.code,'gnd'),nm:a.name+' Ground'},{a,d,k:'twr',f:fq(a.code,'twr'),nm:a.name+' Tower'})}
  out.sort((p,q)=>p.d-q.d);out.push({a:null,d:0,k:'ctr',f:CENTER,nm:'Islands Center'});return out}
function rwyFor(a){const wd=WX.windDir||0,e1=a.hdg,e2=(a.hdg+180)%360,hw=h=>Math.cos((wd-h)*DEG);const h=hw(e1)>=hw(e2)?e1:e2;return{hdg:h,nm:String(Math.round(h/10)||36).padStart(2,'0')}}
function tuned(P){const f=RADIO.act;return stations(P).find(s=>Math.abs(s.f-f)<0.001&&(s.k==='ctr'||s.d<(s.k==='gnd'?15000:s.k==='twr'?40000:60000)))||null}
function cs(){const A=GAME.P.A;return A.name+' '+(GAME.P.callN||(GAME.P.callN=String(100+Math.floor(Math.random()*900))))}
function rlog(who,t,speak){RADIO.log.push({who,t});RADIO.log=RADIO.log.slice(-6);if(speak)say(t);if(!RADIO.open)toast(who+': '+t,5);atcDraw()}
function windTxt(){return WX.windK<2?'wind calm':`wind ${String(Math.round(WX.windDir/10)*10).padStart(3,'0')} at ${Math.round(WX.windK)}`}
function atcMsgs(P){const s=tuned(P);if(!s)return[];const a=s.a,on=P.onGround,slow=P.ias<25,near=a?Math.hypot(a.x-P.pos.x,a.z-P.pos.z):0,M=[];
  if(s.k==='atis')M.push(['Listen to ATIS',()=>{const r=rwyFor(a),L='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[RADIO.atisN++%26],vis=WX.vis>=9000?'visibility 10 kilometres or more':'visibility '+(WX.vis/1000).toFixed(1)+' kilometres',sky={clear:'sky clear',few:'few clouds',cloudy:'broken clouds',overcast:'overcast',rain:'rain, overcast',storm:'thunderstorms',fog:'fog'}[WX.kind]||WX.kind;
    rlog(s.nm,`${a.name} information ${L}. ${windTxt()}, ${vis}, ${sky}. Landing and departing runway ${r.nm}. Advise on initial contact you have information ${L}.`,true);RADIO.clr.atis=a.code}]);
  if(s.k==='gnd'&&on)M.push(['Request taxi',()=>{const r=rwyFor(a);rlog('You',`${a.name} Ground, ${cs()}, ready to taxi${RADIO.clr.atis===a.code?' with the ATIS':''}.`);setTimeout(()=>{rlog(s.nm,`${cs()}, taxi to runway ${r.nm}, hold short. Contact Tower on ${fmtF(fq(a.code,'twr'))} when ready.`,true);RADIO.clr.taxi=a.code;RADIO.sby=fq(a.code,'twr');atcDraw()},1200)}]);
  if(s.k==='twr'&&on&&slow)M.push(['Ready for departure',()=>{const r=rwyFor(a);rlog('You',`${a.name} Tower, ${cs()}, holding short runway ${r.nm}, ready for departure.`);setTimeout(()=>{rlog(s.nm,`${cs()}, ${windTxt()}, runway ${r.nm}, cleared for takeoff.`,true);RADIO.clr.to=a.code;RADIO.sby=CENTER;atcDraw();try{ev('atcTO')}catch(e){}},1200)}]);
  if(s.k==='twr'&&!on&&near<40000){M.push(['Request full-stop landing',()=>{const r=rwyFor(a);rlog('You',`${a.name} Tower, ${cs()}, ${(near/1852).toFixed(0)} miles out, inbound for landing.`);setTimeout(()=>{rlog(s.nm,`${cs()}, ${windTxt()}, runway ${r.nm}, cleared to land.${typeof trafficNote==='function'?trafficNote(a):''}`,true);RADIO.clr.land=a.code;atcDraw();try{ev('atcLand')}catch(e){}},1200)}],
    ['Request touch and go',()=>{const r=rwyFor(a);rlog('You',`${a.name} Tower, ${cs()}, request touch and go.`);setTimeout(()=>{rlog(s.nm,`${cs()}, runway ${r.nm}, cleared touch and go.`,true);RADIO.clr.land=a.code;RADIO.clr.to=a.code;atcDraw()},1200)}],
    ['Leaving the area',()=>{rlog('You',`${a.name} Tower, ${cs()}, leaving your airspace.`);setTimeout(()=>{rlog(s.nm,`${cs()}, frequency change approved. Good day.`,true);RADIO.sby=CENTER;atcDraw()},1000)}])}
  if(s.k==='ctr'&&!on){const d=GAME.nav&&GAME.nav.a;M.push(['Request flight following',()=>{rlog('You',`Islands Center, ${cs()}, ${Math.round(P.pos.y*FT/100)*100} feet, request flight following${d?' to '+d.name:''}.`);setTimeout(()=>{rlog('Islands Center',`${cs()}, radar contact, ${Math.round(P.pos.y*FT/100)*100} feet. Maintain VFR.${d?' '+d.name+' tower is on '+fmtF(fq(d.code,'twr'))+'.':''}`,true);RADIO.clr.ff=1;if(d)RADIO.sby=fq(d.code,'twr');atcDraw()},1300)}]);
    if(RADIO.clr.ff)M.push(['Cancel flight following',()=>{rlog('You',`Islands Center, ${cs()}, cancel flight following.`);setTimeout(()=>{rlog('Islands Center',`${cs()}, radar service terminated, squawk VFR. Good day.`,true);RADIO.clr.ff=0;atcDraw()},1000)}])}
  if(s.k==='twr'&&on&&!slow)M.push(['Clear of the runway',()=>{}]);
  return M.filter(m=>m[0]!=='Clear of the runway')}
// the tower answers on its own when you take off or land without asking
function atcTick(P){if(!P||GAME.mode!=='fly')return;const a=APTS.reduce((b,q)=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z)<Math.hypot(b.x-P.pos.x,b.z-P.pos.z)?q:b,APTS[0]),d=Math.hypot(a.x-P.pos.x,a.z-P.pos.z);
  const wasG=RADIO.g;RADIO.g=P.onGround;if(wasG===undefined)return;
  if(wasG&&!P.onGround&&d<3000){if(RADIO.clr.to!==a.code&&!RADIO.said['to'+a.code]){RADIO.said['to'+a.code]=1;toast(a.name+' Tower: you took off without a clearance. Next time call Tower first (Radio button).',6)}RADIO.clr.to=null}
  if(!wasG&&P.onGround&&d<3000){const t=tuned(P);if(RADIO.clr.land===a.code){if(t&&t.k==='twr')setTimeout(()=>rlog(t.nm,`${cs()}, exit the runway when able, contact Ground on ${fmtF(fq(a.code,'gnd'))}.`,true),2500);RADIO.sby=fq(a.code,'gnd');try{ev('atcLanded')}catch(e){}}
    else if(!RADIO.said['ld'+a.code]&&P.ias>20){RADIO.said['ld'+a.code]=1;toast(a.name+' Tower: you landed without a clearance. Call Tower when you are inbound.',6)}RADIO.clr.land=null}}
/* the radio panel: active and standby frequency, swap, tuning knob and the station list */
const atcBox=document.createElement('div');atcBox.id='atc';atcBox.className='card hide';
atcBox.style.cssText='position:fixed;right:12px;top:56px;width:min(380px,calc(100vw - 24px));max-height:calc(100vh - 80px);overflow:auto;z-index:30;padding:12px;box-sizing:border-box;font-size:13px;pointer-events:auto';
document.body.appendChild(atcBox);
function atcDraw(){if(!RADIO.open||!GAME.P)return;const P=GAME.P,t=tuned(P),st=stations(P).slice(0,13),M=atcMsgs(P);
  const html=`<div style="display:flex;justify-content:space-between;align-items:center"><b>COM 1 radio</b><button class="btn" data-a="x">Close (Y)</button></div>
  <div style="display:flex;gap:8px;align-items:center;margin:10px 0;font-family:'IBM Plex Mono',monospace">
   <div style="flex:1;background:#05080d;border:1px solid #2a3a4c;border-radius:8px;padding:6px 8px"><div class="k">Active</div><div style="font-size:20px;color:#7dffb0">${fmtF(RADIO.act)}</div><div style="color:#9fb4c8;font-size:11px;min-height:14px">${t?t.nm:'no station'}</div></div>
   <button class="btn" data-a="swap" title="Swap active and standby">&#8644;</button>
   <div style="flex:1;background:#05080d;border:1px solid #2a3a4c;border-radius:8px;padding:6px 8px"><div class="k">Standby</div><div style="font-size:20px;color:#ffd166">${fmtF(RADIO.sby)}</div><div style="display:flex;gap:4px;margin-top:2px"><button class="btn" data-a="m-">-</button><button class="btn" data-a="m+">+</button><span class="k" style="align-self:center">MHz</span><button class="btn" data-a="k-">-</button><button class="btn" data-a="k+">+</button><span class="k" style="align-self:center">kHz</span></div></div></div>
  <div class="k" style="margin:4px 0">Say</div><div style="display:flex;flex-direction:column;gap:4px">${M.length?M.map((m,i)=>`<button class="btn" style="text-align:left" data-m="${i}">${i+1}. ${m[0]}</button>`).join(''):`<div style="color:#9fb4c8">${t?'Nothing to ask this station right now.':'Nobody is on this frequency. Pick one below, then swap it to active.'}</div>`}</div>
  <div style="margin-top:8px;background:#05080d;border-radius:8px;padding:6px 8px;min-height:40px;font-size:12px;line-height:1.45">${RADIO.log.map(l=>`<div><b style="color:${l.who==='You'?'#7fc8ff':'#7dffb0'}">${l.who}:</b> ${l.t}</div>`).join('')||'<span style="color:#9fb4c8">Radio log</span>'}</div>
  <div class="k" style="margin:8px 0 4px">Nearby frequencies (click to put in standby)</div><div style="display:grid;grid-template-columns:1fr auto;gap:2px 10px">${st.map(s=>`<a href="#" data-f="${s.f}" style="color:#dfe8f3;text-decoration:none">${s.nm}${s.a?` <span style="color:#7f8fa3">${(s.d/1852).toFixed(0)} nm</span>`:''}</a><span style="font-family:'IBM Plex Mono',monospace;color:#ffd166">${fmtF(s.f)}</span>`).join('')}</div>`;
  if(html===atcBox._h)return;atcBox._h=html;atcBox.innerHTML=html;
  atcBox.querySelectorAll('[data-a]').forEach(b=>b.onclick=e=>{e.preventDefault();const a=b.dataset.a;if(a==='x')return atcOpen(false);if(a==='swap'){[RADIO.act,RADIO.sby]=[RADIO.sby,RADIO.act];try{ev('swapFreq')}catch(e){}}
    const lo=118,hi=136.975;if(a==='m-')RADIO.sby-=1;if(a==='m+')RADIO.sby+=1;if(a==='k-')RADIO.sby-=0.025;if(a==='k+')RADIO.sby+=0.025;RADIO.sby=Math.round(Math.min(hi,Math.max(lo,RADIO.sby))/0.025)*0.025;atcDraw()});
  atcBox.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const m=M[+b.dataset.m];if(m)m[1]()});
  atcBox.querySelectorAll('[data-f]').forEach(b=>b.onclick=e=>{e.preventDefault();RADIO.sby=+b.dataset.f;atcDraw()})}
function atcOpen(on){RADIO.open=on==null?!RADIO.open:on;atcBox.classList.toggle('hide',!RADIO.open);atcDraw()}
function atcReset(P){const a=APTS.reduce((b,q)=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z)<Math.hypot(b.x-P.pos.x,b.z-P.pos.z)?q:b,APTS[0]);RADIO.act=fq(a.code,P.onGround?'atis':'twr');RADIO.sby=fq(a.code,P.onGround?'gnd':'atis');RADIO.log=[];RADIO.clr={};RADIO.said={};RADIO.g=undefined;P.callN=null}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||GAME.mode!=='fly')return;if(e.key==='y'||e.key==='Y')atcOpen();else if(e.key==='u'||e.key==='U'){[RADIO.act,RADIO.sby]=[RADIO.sby,RADIO.act];toast('COM 1 '+fmtF(RADIO.act)+(tuned(GAME.P)?' '+tuned(GAME.P).nm:''),2);atcDraw()}});
(()=>{const o=startFlight;startFlight=function(){const r=o.apply(this,arguments);try{atcReset(GAME.P)}catch(e){}return r}})();
setInterval(()=>{try{if(GAME.mode==='fly'&&GAME.P){atcTick(GAME.P);if(RADIO.open&&!atcBox.matches(':hover'))atcDraw()}else if(RADIO.open)atcOpen(false)}catch(e){}},500);
