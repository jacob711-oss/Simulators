/* ---------- radio and air traffic control: pick a request, the controller answers ---------- */
const RADIO={act:0,sby:0,open:false,hide:false,log:[],clr:{},said:{},atisN:0,sub:null,next:null,qnh:1013};
function fq(code,k){let h=0;for(const c of code)h=(h*31+c.charCodeAt(0))%9973;const ch=n=>Math.round(n/0.025)*0.025;
  return k==='atis'?ch(126.0+(h%120)*0.025):k==='gnd'?ch(121.6+(h%14)*0.025):ch(118.1+(h%76)*0.025)}
const CENTER=124.85;const fmtF=f=>f.toFixed(3);
function nearApts(P,n){return APTS.map(a=>({a,d:Math.hypot(a.x-P.pos.x,a.z-P.pos.z)})).sort((p,q)=>p.d-q.d).slice(0,n||3)}
function stations(P){const out=[];for(const {a,d} of nearApts(P,4)){out.push({a,d,k:'twr',f:fq(a.code,'twr'),nm:a.name+' Tower'},{a,d,k:'gnd',f:fq(a.code,'gnd'),nm:a.name+' Ground'},{a,d,k:'atis',f:fq(a.code,'atis'),nm:a.name+' ATIS'})}
  out.push({a:null,d:0,k:'ctr',f:CENTER,nm:'Area Control'});return out}
function rwyFor(a){const wd=WX.windDir||0,hw=h=>Math.cos((wd-h)*DEG);const e=a.ends&&a.ends.length?a.ends.reduce((b,x)=>hw(x.hdg)>hw(b.hdg)?x:b):{hdg:a.hdg,num:String(Math.round(a.hdg/10)||36).padStart(2,'0')};return{hdg:e.hdg,nm:e.num||String(Math.round(e.hdg/10)||36).padStart(2,'0')}}
function tuned(P){const f=RADIO.act;return stations(P).find(s=>Math.abs(s.f-f)<0.001&&(s.k==='ctr'||s.d<(s.k==='gnd'?15000:s.k==='twr'?45000:60000)))||null}
function autoTune(P){const t=tuned(P);if(t)return t;const n=nearApts(P,1)[0];let s;if(n&&P.onGround&&n.d<6000)s={k:'gnd',a:n.a};else if(n&&n.d<18000)s={k:'twr',a:n.a};else s={k:'ctr'};RADIO.act=s.k==='ctr'?CENTER:fq(s.a.code,s.k);return tuned(P)}
function cs(){const P=GAME.P;return P.A.name+' '+(P.callN||(P.callN=String(100+Math.floor(Math.random()*900))))}
function rlog(who,t,speak){RADIO.log.push({who,t});RADIO.log=RADIO.log.slice(-5);if(who!=='You')RADIO.last={who,t};if(speak)say(t);if(!RADIO.open||RADIO.hide)toast(who+': '+t,5);atcDraw()}
function ask(you,who,reply,then){rlog('You',you);setTimeout(()=>{rlog(who,reply,true);if(then)then();atcDraw()},1100)}
function windTxt(){return WX.windK<2?'wind calm':`wind ${String(Math.round(WX.windDir/10)*10).padStart(3,'0')} at ${Math.round(WX.windK)}`}
function brgTo(P,a){return wrap360(Math.atan2(a.x-P.pos.x,-(a.z-P.pos.z))*RAD)}
const hdgTxt=h=>String(Math.round(h/5)*5%360||360).padStart(3,'0'),nm=d=>Math.max(1,Math.round(d/1852));
const altTxt=m=>{const ft=Math.round(m*FT/500)*500;return ft>=18000?'flight level '+Math.round(ft/100):ft.toLocaleString()+' feet'};
function wxTxt(){const q=RADIO.qnh,vis=WX.vis>=9000?'visibility 10 kilometres or more':'visibility '+(WX.vis/1000).toFixed(1)+' kilometres',sky={clear:'sky clear',few:'few clouds',scattered:'scattered clouds',cloudy:'broken clouds',overcast:'overcast',rain:'rain, overcast',storm:'thunderstorms',fog:'fog'}[WX.kind]||WX.kind;
  return `${windTxt()}, ${vis}, ${sky}, altimeter ${(q*0.02953).toFixed(2)}, QNH ${q}`}
function target(P){return GAME.nav&&GAME.nav.a&&Math.hypot(GAME.nav.a.x-P.pos.x,GAME.nav.a.z-P.pos.z)>2500?GAME.nav.a:(nearApts(P,2).find(o=>o.d>2500)||nearApts(P,1)[0]).a}
function wpAdd(a){try{if(typeof routeAdd==='function'){ROUTE.wps=ROUTE.wps.slice(ROUTE.i);ROUTE.i=0;routeAdd(a.x,a.z)}}catch(e){}GAME.nav={a,end:null}}
/* what you can ask, depending on who you are talking to and what you are doing */
function atcOpts(P){const s=tuned(P),on=P.onGround,slow=P.ias<25,O=[];const who=s?s.nm:'Area Control';
  if(RADIO.next){const n=RADIO.next;O.push(['Switch to '+n.nm,fmtF(n.f)+' (the controller asked you to)',()=>{RADIO.act=n.f;RADIO.next=null;rlog('You',`${n.nm}, ${cs()}, with you.`);setTimeout(()=>rlog(n.nm,`${cs()}, ${n.nm}, go ahead.`,true),900)}])}
  if(RADIO.sub==='alt'){const cur=P.pos.y,A=P.A,top=A.eng==='jet'?11800:A.eng==='tprop'?7600:A.glider?3000:4200;const L=[cur+600,cur+1200,cur+2400,cur-600,cur-1200,1500,3000,6000,9000,11000].map(m=>Math.round(m*FT/500)*500/FT).filter((m,i,arr)=>m>=Math.max(450,(P.agl>0?P.pos.y-P.agl:0)+300)&&m<=top&&arr.indexOf(m)===i&&Math.abs(m-cur)>100).slice(0,7);
    for(const m of L)O.push([(m>cur?'Climb to ':'Descend to ')+altTxt(m),'',()=>{RADIO.sub=null;ask(`${who}, ${cs()}, request ${m>cur?'climb':'descent'} to ${altTxt(m)}.`,who,`${cs()}, ${m>cur?'climb':'descend'} and maintain ${altTxt(m)}.`,()=>{AP.alt=m;if(AP.on)AP.man=AP.man})}]);O.push(['Back','',()=>{RADIO.sub=null}]);return O}
  if(RADIO.sub==='freq'){for(const st of stations(P).filter(x=>x.k==='ctr'||x.d<60000).slice(0,9))O.push([st.nm,fmtF(st.f)+(st.a?' · '+nm(st.d)+' nm':''),()=>{RADIO.sub=null;RADIO.act=st.f;RADIO.next=null;if(st.k==='atis')return atcAtis(st);rlog('You',`${st.nm}, ${cs()}, with you.`);setTimeout(()=>rlog(st.nm,`${cs()}, ${st.nm}, go ahead.`,true),900)}]);O.push(['Back','',()=>{RADIO.sub=null}]);return O}
  if(s&&s.k==='atis'){O.push(['Listen to the ATIS','Weather and the runway in use at '+s.a.name,()=>atcAtis(s)])}
  if(on){const a=nearApts(P,1)[0].a,r=rwyFor(a);
    if(!s||s.k!=='twr')O.push(['Request taxi','Ask '+a.name+' Ground for the way to the runway',()=>{const g={k:'gnd',a,f:fq(a.code,'gnd'),nm:a.name+' Ground'};if(!s||s.k!=='gnd'){RADIO.act=g.f}ask(`${a.name} Ground, ${cs()}, ready to taxi.`,g.nm,`${cs()}, taxi to runway ${r.nm} and hold short. Contact Tower on ${fmtF(fq(a.code,'twr'))} when ready.`,()=>{RADIO.clr.taxi=a.code;RADIO.next={k:'twr',a,f:fq(a.code,'twr'),nm:a.name+' Tower'}})}]);
    if(slow)O.push(['Ready for departure','Ask '+a.name+' Tower for takeoff clearance',()=>{const t={k:'twr',a,f:fq(a.code,'twr'),nm:a.name+' Tower'};RADIO.act=t.f;RADIO.next=null;ask(`${a.name} Tower, ${cs()}, holding short runway ${r.nm}, ready for departure.`,t.nm,`${cs()}, ${windTxt()}, runway ${r.nm}, cleared for takeoff.`,()=>{RADIO.clr.to=a.code;ev('atcTO')})}])}
  else{const a=target(P),d=Math.hypot(a.x-P.pos.x,a.z-P.pos.z),b=brgTo(P,a);
    O.push(['Request vectors to '+a.name,'Ask the way to '+(GAME.nav&&GAME.nav.a===a?'your destination':'the nearest airport'),()=>ask(`${who}, ${cs()}, request vectors to ${a.name}.`,who,`${cs()}, fly heading ${hdgTxt(b)}, ${a.name} is ${nm(d)} miles.${d<30000?' Descend and maintain '+altTxt(a.elev+900)+'.':''}`,()=>{GAME.nav={a,end:null};AP.hdg=Math.round(b);if(d<30000)AP.alt=a.elev+900;ev('atcVec')})]);
    O.push(['Request altitude change','Ask to climb or descend',()=>{RADIO.sub='alt'}]);
    O.push(['Request landing at '+a.name,'Ask to be brought in to land',()=>{const r=rwyFor(a),t={k:'twr',a,f:fq(a.code,'twr'),nm:a.name+' Tower'};
      if(d<40000&&s&&s.k==='twr'&&s.a===a)ask(`${a.name} Tower, ${cs()}, ${nm(d)} miles out, inbound for landing.`,t.nm,`${cs()}, ${windTxt()}, runway ${r.nm}, cleared to land.${typeof trafficNote==='function'?trafficNote(a):''}`,()=>{RADIO.clr.land=a.code;GAME.nav={a,end:null};ev('atcLand')});
      else if(d<40000)ask(`${who}, ${cs()}, request landing at ${a.name}.`,who,`${cs()}, fly heading ${hdgTxt(b)}, expect runway ${r.nm}. Contact ${a.name} Tower on ${fmtF(t.f)}.`,()=>{RADIO.next=t;GAME.nav={a,end:null}});
      else ask(`${who}, ${cs()}, request landing at ${a.name}.`,who,`${cs()}, fly heading ${hdgTxt(b)}, ${a.name} is ${nm(d)} miles. Expect runway ${r.nm}, I'll hand you to the tower closer in.`,()=>{GAME.nav={a,end:null}})}]);
    O.push(['Request altimeter and weather','Ask for conditions',()=>ask(`${who}, ${cs()}, request altimeter and weather.`,who,`${cs()}, ${wxTxt()}.`)]);
    O.push(['Put '+a.name+' on my map','Set it as your waypoint so the map guides you there',()=>ask(`${who}, ${cs()}, request direct ${a.name}.`,who,`${cs()}, cleared direct ${a.name}, heading ${hdgTxt(b)}, ${nm(d)} miles.`,()=>wpAdd(a))]);
    if(RADIO.clr.ff)O.push(['Cancel flight following','Leave the controller',()=>ask(`${who}, ${cs()}, cancel flight following.`,who,`${cs()}, radar service terminated, squawk VFR. Good day.`,()=>{RADIO.clr.ff=0})]);
    else if(!s||s.k==='ctr')O.push(['Request flight following','Have the controller watch your flight',()=>ask(`Area Control, ${cs()}, ${altTxt(P.pos.y)}, request flight following.`,'Area Control',`${cs()}, radar contact, ${altTxt(P.pos.y)}. Maintain VFR.`,()=>{RADIO.clr.ff=1})])}
  O.push(['Switch frequency','Pick which station to talk to',()=>{RADIO.sub='freq'}]);
  if(!on)O.push(['Declare an emergency','Get priority and the nearest runway, now',()=>{const n=nearApts(P,1)[0],a=n.a,b=brgTo(P,a),r=rwyFor(a);ask(`Mayday, mayday, mayday, ${who}, ${cs()}, declaring an emergency.`,who,`${cs()}, roger mayday. ${a.name} is ${nm(n.d)} miles, fly heading ${hdgTxt(b)}. All runways are yours, runway ${r.nm} cleared to land. Emergency vehicles are standing by.`,()=>{RADIO.clr.land=a.code;wpAdd(a);AP.hdg=Math.round(b);ev('mayday')})}]);
  O.push(['Never mind','Close the radio menu',()=>atcOpen(false)]);return O}
function atcAtis(s){const a=s.a,r=rwyFor(a),L='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[RADIO.atisN++%26];rlog(s.nm,`${a.name} information ${L}. ${wxTxt()}. Landing and departing runway ${r.nm}. Advise on initial contact you have information ${L}.`,true);RADIO.clr.atis=a.code}
/* the tower speaks up on its own when you take off or land without asking */
function atcTick(P){if(!P||GAME.mode!=='fly')return;const n=nearApts(P,1)[0];if(!n)return;const a=n.a,d=n.d;const wasG=RADIO.g;RADIO.g=P.onGround;if(wasG===undefined)return;
  if(wasG&&!P.onGround&&d<3000){if(RADIO.clr.to!==a.code&&!RADIO.said['to'+a.code]){RADIO.said['to'+a.code]=1;toast(a.name+' Tower: you took off without a clearance. Next time ask first (Radio).',6)}RADIO.clr.to=null}
  if(!wasG&&P.onGround&&d<3000){const t=tuned(P);if(RADIO.clr.land===a.code){if(t&&t.k==='twr')setTimeout(()=>rlog(t.nm,`${cs()}, welcome to ${a.name}. Exit the runway when able, contact Ground on ${fmtF(fq(a.code,'gnd'))}.`,true),2500);RADIO.next={k:'gnd',a,f:fq(a.code,'gnd'),nm:a.name+' Ground'};ev('atcLanded')}
    else if(!RADIO.said['ld'+a.code]&&P.ias>20){RADIO.said['ld'+a.code]=1;toast(a.name+' Tower: you landed without a clearance. Ask for landing when you are inbound.',6)}RADIO.clr.land=null}}
/* the panel */
const atcBox=document.createElement('div');atcBox.id='atc';atcBox.className='hide';
atcBox.style.cssText='position:fixed;left:12px;top:60px;width:min(340px,calc(100vw - 24px));max-height:calc(100vh - 80px);overflow:auto;z-index:30;box-sizing:border-box;font-size:13px;pointer-events:auto;background:rgba(9,14,24,.9);border:1px solid rgba(120,160,220,.25);border-radius:10px;backdrop-filter:blur(8px)';
document.body.appendChild(atcBox);let ATCO=[];
function atcDraw(){if(!RADIO.open||!GAME.P)return;const P=GAME.P,t=tuned(P),O=RADIO.hide?[]:atcOpts(P);ATCO=O;const last=RADIO.last;
  const head=`<div style="display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.08);font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.06em"><span style="width:7px;height:7px;border-radius:50%;background:#5cff9d"></span><b style="color:#9fb4c8">ATC</b><span style="flex:1;color:#e9eefb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${(t?t.nm:'No station').toUpperCase()}</span><span style="color:#ffd166">${fmtF(RADIO.act)}</span><button class="btn" data-a="hide" style="padding:2px 8px;font-size:11px">${RADIO.hide?'SHOW':'HIDE'}</button><button class="btn" data-a="x" style="padding:2px 8px;font-size:11px;color:#ff8a8a">OFF</button></div>`;
  const body=RADIO.hide?'':`<div style="padding:10px 12px 4px;font-family:'IBM Plex Mono',monospace;color:#e9eefb;line-height:1.45">${last?last.t:(t?t.nm:'Area Control')+', '+cs()+', go ahead.'}</div>
   <div style="padding:2px 12px 8px;color:#9fb4c8">${RADIO.sub==='alt'?'Which altitude?':RADIO.sub==='freq'?'Who do you want to talk to?':'Pick what you want to ask the controller.'}</div>
   <div style="display:flex;flex-direction:column;gap:5px;padding:0 10px 10px">${O.map((o,i)=>`<button class="atcO" data-m="${i}" style="display:flex;gap:10px;align-items:flex-start;text-align:left;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);border-radius:7px;padding:8px 10px;color:#e9eefb;cursor:pointer;font:inherit"><span style="flex:none;min-width:18px;height:18px;border:1px solid rgba(255,255,255,.25);border-radius:4px;font:10px 'IBM Plex Mono',monospace;color:#9fb4c8;display:flex;align-items:center;justify-content:center">${i<9?i+1:''}</span><span><b style="font-weight:600">${o[0]}</b>${o[1]?`<br><span style="color:#8a9bb2;font-size:11.5px">${o[1]}</span>`:''}</span></button>`).join('')}</div>
   <div style="padding:8px 12px 10px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;line-height:1.45;color:#b9c6dc;max-height:120px;overflow:auto">${RADIO.log.slice(-4).map(l=>`<div><b style="color:${l.who==='You'?'#7fc8ff':'#7dffb0'}">${l.who}:</b> ${l.t}</div>`).join('')||'<span class="k">Radio log</span>'}</div>`;
  const html=head+body;if(html===atcBox._h)return;atcBox._h=html;atcBox.innerHTML=html;
  atcBox.querySelectorAll('[data-a]').forEach(b=>b.onclick=e=>{e.preventDefault();b.blur();if(b.dataset.a==='x')return atcOpen(false);RADIO.hide=!RADIO.hide;atcDraw()});
  atcBox.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{b.blur();atcPick(+b.dataset.m)})}
function atcPick(i){const o=ATCO[i];if(!o)return;o[2]();atcDraw()}
function atcOpen(on){RADIO.open=on==null?!RADIO.open:on;RADIO.sub=null;if(RADIO.open&&GAME.P){autoTune(GAME.P);RADIO.hide=false}atcBox.classList.toggle('hide',!RADIO.open);atcBox._h='';atcDraw()}
function atcReset(P){RADIO.act=0;RADIO.log=[];RADIO.last=null;RADIO.clr={};RADIO.said={};RADIO.g=undefined;RADIO.next=null;RADIO.sub=null;RADIO.qnh=WX.kind==='storm'?998:WX.kind==='rain'?1006:1013+Math.round(Math.random()*8-3);P.callN=null;autoTune(P)}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||GAME.mode!=='fly')return;
  if(RADIO.open&&!RADIO.hide&&/^[1-9]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();atcPick(+e.key-1);return}
  if(e.key==='y'||e.key==='Y'){e.stopImmediatePropagation();atcOpen()}},true);
(()=>{const o=startFlight;startFlight=function(){const r=o.apply(this,arguments);setTimeout(()=>{try{atcReset(GAME.P)}catch(e){}},30);return r}})();
setInterval(()=>{try{if(GAME.mode==='fly'&&GAME.P){atcTick(GAME.P);if(RADIO.open&&!atcBox.matches(':hover'))atcDraw()}else if(RADIO.open)atcOpen(false)}catch(e){}},500);
