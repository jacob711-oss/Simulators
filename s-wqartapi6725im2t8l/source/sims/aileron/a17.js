/* ===== a17: real weather (live, from Open-Meteo) and real local time where you fly ===== */
const RW={wx:true,time:true,last:0,info:null,ll:null};
try{const s=JSON.parse(localStorage.getItem('aileron_real')||'{}');if(s.wx===false)RW.wx=false;if(s.time===false)RW.time=false}catch(e){}
const rwSave=()=>{try{localStorage.setItem('aileron_real',JSON.stringify({wx:RW.wx,time:RW.time}))}catch(e){}};
const ISLAND_LL=[32.65,-16.91];   // the island borrows the weather and clock of Madeira, an island in the Atlantic
function rwWhere(){const P=GAME.P;if(P&&WORLD){try{return xz2ll(P.pos.x,P.pos.z)}catch(e){}}return ISLAND_LL}
function rwKind(c){const code=c.weather_code,cc=c.cloud_cover??50,vis=c.visibility??30000;
  if(code>=95)return'storm';if((code>=51&&code<=67)||(code>=80&&code<=82)||(code>=71&&code<=77)||code===85||code===86)return'rain';if(code===45||code===48||vis<1500)return'fog';
  if(cc<10)return'clear';if(cc<35)return'few';if(cc<65)return'scattered';if(cc<90)return'broken';return'overcast'}
const WXW={0:'clear sky',1:'mainly clear',2:'partly cloudy',3:'overcast',45:'fog',48:'icy fog',51:'light drizzle',53:'drizzle',55:'heavy drizzle',61:'light rain',63:'rain',65:'heavy rain',66:'freezing rain',67:'freezing rain',71:'light snow',73:'snow',75:'heavy snow',77:'snow grains',80:'showers',81:'showers',82:'heavy showers',85:'snow showers',86:'snow showers',95:'thunderstorm',96:'thunderstorm with hail',99:'thunderstorm with hail'};
async function rwFetch(la,lo){const u=`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(3)}&longitude=${lo.toFixed(3)}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility,pressure_msl&wind_speed_unit=kn&timezone=auto`;
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),8000);try{const r=await fetch(u,{signal:ac.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
function rwHour(off){const d=new Date(),utc=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600;return((utc+off/3600)%24+24)%24}
async function rwApply(quiet){if(GAME.mode!=='fly'||GAME.mission)return;if(!RW.wx&&!RW.time)return;const [la,lo]=rwWhere();RW.ll=[la,lo];RW.last=Date.now();let j=null;
  try{j=await rwFetch(la,lo)}catch(e){}
  if(RW.time){const off=j?j.utc_offset_seconds:Math.round(lo/15)*3600;GAME.hour=rwHour(off);GAME.tl=1;RW.off=off;try{lightingTick(GAME.hour)}catch(e){}}
  if(!j){if(RW.wx&&!quiet)toast('Could not get the real weather right now, keeping the chosen weather',3);return}
  const c=j.current||{};RW.info=c;
  if(RW.wx){WX.kind=rwKind(c);WX.windK=Math.round(c.wind_speed_10m||0);WX.windDir=Math.round(c.wind_direction_10m||0);WX.wkt=WX.windK;WX.wdir=WX.windDir;WX.turb=Math.min(1,Math.max(0,((c.wind_gusts_10m||0)-(c.wind_speed_10m||0))/20));try{applyWx()}catch(e){}if(c.visibility)WX.vis=Math.max(800,Math.min(WX.vis,c.visibility))}
  if(!quiet){const where=WORLD?`${Math.abs(la).toFixed(2)}°${la>=0?'N':'S'} ${Math.abs(lo).toFixed(2)}°${lo>=0?'E':'W'}`:'the island (Madeira weather)';
    const hh=Math.floor(GAME.hour),mm=Math.floor((GAME.hour-hh)*60);
    toast(`Real ${RW.wx?'weather':''}${RW.wx&&RW.time?' and ':''}${RW.time?'time':''} at ${where}: `+(RW.time?`${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} local`:'')+(RW.wx?`${RW.time?', ':''}${WXW[c.weather_code]||'clouds'}, ${Math.round(c.temperature_2m)}°C, wind ${String(WX.windDir).padStart(3,'0')}° at ${WX.windK} kt`:''),6)}}
(()=>{const o=startFlight;startFlight=function(cfg){const r=o.apply(this,arguments);Promise.resolve(r).then(()=>setTimeout(()=>rwApply(false),300)).catch(()=>{});return r}})();
// refresh every 10 minutes, and when you have flown far (world mode)
setInterval(()=>{if(GAME.mode!=='fly'||GAME.mission||(!RW.wx&&!RW.time))return;const [la,lo]=rwWhere(),far=RW.ll?Math.hypot(la-RW.ll[0],(lo-RW.ll[1])*Math.cos(la*DEG))>0.5:true;if(Date.now()-RW.last>600000||(WORLD&&far))rwApply(true)},30000);
// keep the clock on real time: number keys 1/2/3 or the time-lapse button switch real time off for this flight
(()=>{const o=onKey;onKey=function(k){if(RW.time&&GAME.mode==='fly'&&['1','2','3'].includes(k)){RW.time=false;toast('Real time off for this flight',1.5)}return o.apply(this,arguments)}})();
// weather panel: what it is like outside right now
setInterval(()=>{let b=$('rwBox');if(!b){b=document.createElement('div');b.id='rwBox';b.style.cssText='position:absolute;right:var(--gutR,16px);top:calc(var(--top,12px) + 336px);z-index:5;pointer-events:none;background:rgba(6,10,16,.8);border:1px solid rgba(255,255,255,.14);border-radius:8px;padding:5px 10px;font:12px/1.4 "IBM Plex Mono",monospace;color:#e6edf6;text-align:right';($('toast')?$('toast').parentNode:document.body).appendChild(b)}
  const c=RW.info;b.style.display=GAME.mode==='fly'&&(RW.wx&&c||RW.time)?'block':'none';if(b.style.display==='none')return;
  const hh=Math.floor(GAME.hour),mm=Math.floor((GAME.hour-hh)*60);b.innerHTML=(RW.time?`<div><span style="color:#9fb3cc">LOCAL</span> ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} <span style="color:#5cf08a">REAL</span></div>`:'')+(RW.wx&&c?`<div>${Math.round(c.temperature_2m)}°C · ${WXW[c.weather_code]||''}</div><div><span style="color:#9fb3cc">WIND</span> ${String(WX.windDir).padStart(3,'0')}°/${WX.windK} kt${c.wind_gusts_10m>c.wind_speed_10m+5?' G'+Math.round(c.wind_gusts_10m):''}</div>${c.pressure_msl?`<div><span style="color:#9fb3cc">QNH</span> ${Math.round(c.pressure_msl)} hPa</div>`:''}`:'')},1000);
// menu switches, next to the weather choice and in the "fly anywhere" picker
function rwToggles(){const d=document.createElement('div');d.className='rwT';d.style.cssText='display:flex;gap:14px;flex-wrap:wrap;margin:8px 0;font:13px "IBM Plex Sans",system-ui,sans-serif;color:#e6edf6';
  d.innerHTML='<label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-rw="wx"> Real weather (live)</label><label style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" data-rw="time"> Real time (local time there)</label>';
  d.querySelectorAll('input').forEach(i=>{i.checked=RW[i.dataset.rw];i.onchange=()=>{RW[i.dataset.rw]=i.checked;rwSave();document.querySelectorAll('.rwT input[data-rw="'+i.dataset.rw+'"]').forEach(x=>x.checked=i.checked)}});return d}
function rwPlace(){const w=$('fWx');if(w&&!document.querySelector('#rwIsl')){const t=rwToggles();t.id='rwIsl';const host=w.closest('label')||w.parentNode;host.parentNode.insertBefore(t,host.nextSibling)}
  const g=$('wAcGrid');if(g&&!document.querySelector('#rwWld')){const t=rwToggles();t.id='rwWld';g.parentNode.insertBefore(t,g)}}
new MutationObserver(rwPlace).observe(document.body,{childList:true,subtree:true});setTimeout(rwPlace,500);
try{TOUR.push(['#rwBox','Real weather and time','With Real weather and Real time ticked in the menu, the sky, clouds, rain and wind match the real weather where you are flying right now, and the clock shows the real local time there. Press 1, 2 or 3 to pick your own time instead.'])}catch(e){}
window.AIL17={RW,rwApply,rwKind};
