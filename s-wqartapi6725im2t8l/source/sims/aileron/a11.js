/* ===== a11: live chat with real players (public relay, no app or account), username before takeoff, pilots who answer you ===== */
const LIVE={ws:null,ok:false,id:Math.random().toString(36).slice(2,10),peers:new Map(),bi:0,tries:0,topic:'aileron-sims-2026/chat/v1',
  brokers:['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt'],sent:[],warned:false,rx:new Map(),timer:0,want:false};
const LBAD=['fuck','shit','bitch','cunt','dick','pussy','nigg','fag','retard','whore','slut','cock','bastard','asshole','kys','kill yourself'];
function lClean(t,max){t=String(t||'').replace(/[\u0000-\u001f<>]/g,'').slice(0,max||140);t=t.replace(/(https?:\/\/|www\.)\S+/gi,'[link removed]').replace(/\S+@\S+\.\S+/g,'[email removed]').replace(/(\+?\d[\d\s().-]{6,}\d)/g,'[number removed]');
  for(const w of LBAD){const re=new RegExp(w.replace(/ /g,'\\s*'),'gi');t=t.replace(re,m=>'*'.repeat(m.length))}return t.trim()}
function lName(n){return lClean(n,20).replace(/[^\w .-]/g,'').trim()}
function mqStr(s){const b=new TextEncoder().encode(s);return[b.length>>8,b.length&255,...b]}
function mqPkt(type,body){const L=[];let n=body.length;do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;L.push(d)}while(n>0);return new Uint8Array([type,...L,...body])}
function liveSend(o){if(!LIVE.ok)return false;try{LIVE.ws.send(mqPkt(0x30,[...mqStr(LIVE.topic),...new TextEncoder().encode(JSON.stringify(o))]));return true}catch(e){return false}}
function liveConnect(){if(LIVE.ws||!LIVE.want)return;const url=LIVE.brokers[LIVE.bi%LIVE.brokers.length];let ws;try{ws=new WebSocket(url,['mqtt'])}catch(e){return liveRetry()}LIVE.ws=ws;ws.binaryType='arraybuffer';
  ws.onopen=()=>ws.send(mqPkt(0x10,[...mqStr('MQTT'),4,0x02,0,60,...mqStr('ail-'+LIVE.id)]));
  let buf=new Uint8Array(0);ws.onmessage=e=>{const nb=new Uint8Array(e.data),cat=new Uint8Array(buf.length+nb.length);cat.set(buf);cat.set(nb,buf.length);const b=cat;let i=0;while(i<b.length){const ty=b[i]>>4,qos=(b[i]>>1)&3;let m=1,len=0,j=i+1,d,okL=false;while(j<b.length){d=b[j++];len+=(d&127)*m;m*=128;if(!(d&128)){okL=true;break}}if(!okL||j+len>b.length)break;const body=b.subarray(j,j+len);i=j+len;
    if(ty===2){if(body[1]===0){ws.send(mqPkt(0x82,[0,1,...mqStr(LIVE.topic),0]));LIVE.ok=true;LIVE.tries=0;liveHi();liveStat();if(!LIVE.warned){LIVE.warned=true;chatAdd('Live chat','connected. Real players can read this, so never share your real name, address or school.',false,'sys')}}else ws.close()}
    else if(ty===3){const tl=(body[0]<<8)|body[1];let p=2+tl;if(qos)p+=2;try{liveGot(JSON.parse(new TextDecoder().decode(body.subarray(p))))}catch(err){}}}buf=b.slice(i)};
  ws.onclose=()=>{LIVE.ws=null;const was=LIVE.ok;LIVE.ok=false;liveStat();if(!was)LIVE.bi++;liveRetry()};ws.onerror=()=>{try{ws.close()}catch(e){}}}
function liveRetry(){if(!LIVE.want)return;LIVE.tries++;clearTimeout(LIVE.rt);LIVE.rt=setTimeout(liveConnect,Math.min(30000,1500*LIVE.tries))}
function liveHi(){liveSend({k:'hi',id:LIVE.id,n:myName(),ac:(GAME.P&&GAME.P.ac&&GAME.P.ac.id)||'',ap:(APTS[0]&&APTS[0].code)||''})}
function liveOnline(){const now=Date.now();let n=0;for(const [k,v] of LIVE.peers)if(now-v.t<70000)n++;else LIVE.peers.delete(k);return n}
function liveGot(o){if(!o||typeof o!=='object'||o.id===LIVE.id||typeof o.id!=='string')return;const id=o.id.slice(0,12),n=lName(o.n)||'Pilot',now=Date.now(),known=LIVE.peers.has(id);LIVE.peers.set(id,{n,t:now});
  if(o.k==='hi'){if(!known&&GAME.mode==='fly'){chatAdd('Live chat',n+' joined',false,'sys');liveHi()}
    if(n.toLowerCase()===myName().toLowerCase()&&id<LIVE.id){UN.me=myName().slice(0,17)+Math.floor(10+Math.random()*89);try{$('wUser').value=UN.me}catch(e){}chatAdd('Live chat','someone already has that name, you are now '+UN.me,false,'sys');liveHi()}liveStat();return}
  if(o.k==='m'){const r=LIVE.rx.get(id)||[];const rr=r.filter(x=>now-x<10000);if(rr.length>=5)return;rr.push(now);LIVE.rx.set(id,rr);const t=lClean(o.t);if(t)chatAdd(n,t,false,'live');liveStat()}}
function liveStat(){const s=$('chatLive');if(!s)return;s.textContent=LIVE.ok?'LIVE · '+(liveOnline()+1)+' online':LIVE.want?'connecting...':'offline';s.style.color=LIVE.ok?'#7fe0a0':'#9fb3cc'}
function liveStart(){LIVE.want=true;liveConnect();clearInterval(LIVE.timer);LIVE.timer=setInterval(()=>{if(LIVE.ok){try{LIVE.ws.send(new Uint8Array([0xC0,0]))}catch(e){}liveHi()}liveStat()},25000)}
function liveStop(){LIVE.want=false;clearInterval(LIVE.timer);if(LIVE.ws){try{LIVE.ws.send(new Uint8Array([0xE0,0]));LIVE.ws.close()}catch(e){}}LIVE.ws=null;LIVE.ok=false;LIVE.peers.clear();liveStat()}

// chat lines: blue = you, green = real players, yellow = AI pilots, grey = notices
chatAdd=function(who,t,me,kind){CHAT.log.push({who,t,me,kind});CHAT.log=CHAT.log.slice(-60);chatDraw()};
chatDraw=function(){const b=$('chatLog');if(!b)return;const col=l=>l.me?'#7fc8ff':l.kind==='live'?'#7fe0a0':l.kind==='sys'?'#9fb3cc':'#ffd37f';
  b.innerHTML=CHAT.log.slice(-30).map(l=>`<div${l.kind==='sys'?' style="opacity:.75;font-style:italic"':''}><b style="color:${col(l)}">${String(l.who).replace(/</g,'')}</b> ${String(l.t).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</div>`).join('');b.scrollTop=b.scrollHeight};

// AI pilots answer you: whoever you name answers, and whoever answered you keeps talking with you
const TALK={who:null,t:0};window.AIL_LIVE=LIVE;
function aiAnswer(msg,who){const m=msg.toLowerCase(),me=myName(),a=(APTS[0]||{}).code||'the field',b=(APTS[1]||APTS[0]||{}).code||'the coast',P=GAME.P,pick=x=>x[Math.floor(Math.random()*x.length)];
  if(/\b(hi|hey|hello|yo|sup|hii+|heyy+)\b/.test(m))return pick(['hey '+me,'yo '+me+'!','hi!','sup','hello hello','oh hey '+me]);
  if(/how are (you|u)|hows it going|how r u|wyd/.test(m))return pick(['good, just cruising','pretty good, on approach rn','chillin at '+Math.round(5+Math.random()*30)+'k ft','good! you?']);
  if(/your name|who are (you|u)|ur name/.test(m))return pick(['im '+who+' lol','its '+who,who+', been flying here for ages']);
  if(/what.*(plane|aircraft|flying)|which plane/.test(m))return pick(['flying the '+pick(['A320','737','A350','777','747','Wren','Condor']),'a '+pick(['A380 its huge','A320, comfy','Wren, tiny but fun','747 queen of the skies']),'same as always, the 737']);
  if(/where|which airport|location/.test(m))return pick(['near '+b+', heading out soon','just left '+a,'over the ocean somewhere lol','about '+Math.round(20+Math.random()*200)+' km from '+b]);
  if(/flap/.test(m))return 'each F press is the next flap setting: 10, 20, 30, then up again';
  if(/gear/.test(m))return pick(['G for gear, dont forget it lol','press G, happened to me too']);
  if(/brake/.test(m))return 'space is the brake';
  if(/(speed|faster|time ?warp|512)/.test(m))return 'use the speed buttons up top, goes all the way to 512x';
  if(/autopilot|\bap\b/.test(m))return 'click AP on the right, then set ALT and HDG';
  if(/land|landing/.test(m))return pick(['nice!','good luck with the landing','keep it slow, flaps down, gear down','watch your sink rate','butter it!']);
  if(/take ?off|takeoff/.test(m))return pick(['full power with E, pull back with S at around 150 knots','send it!','have a good flight']);
  if(/crash|died|dead/.test(m))return pick(['rip lol','happens to everyone','F','that was you?? lol']);
  if(/race|follow|formation|join/.test(m))return pick(['im down, meet over '+a,'ok race to '+b+', go!','sure, im at '+Math.round(3+Math.random()*10)+'k ft']);
  if(/\b(lol|lmao|haha+)\b/.test(m))return pick(['lol','haha','lmao','xD']);
  if(/thank|thx|ty\b/.test(m))return pick(['np!','anytime','no problem '+me]);
  if(/\b(bye|cya|gtg|later)\b/.test(m))return pick(['cya!','bye '+me,'later!','safe landing']);
  if(/\b(yes|yeah|yep|ok|okay|sure)\b/.test(m))return pick(['nice','cool','ok!','sounds good']);
  if(/\b(no|nah|nope)\b/.test(m))return pick(['oh ok','fair','lol ok']);
  if(/\?/.test(m))return pick(['hmm not sure','idk tbh','good question, try the Tour button','i think so?','no idea lol']);
  return pick(['lol','nice','true','ok','haha','facts','same','for real','cool','oh nice'])}
chatReply=function(msg){const names=chatOthers();if(!names.length)return;const m=msg.toLowerCase(),now=performance.now();
  let who=names.find(n=>m.includes(n.toLowerCase()));if(!who&&TALK.who&&names.includes(TALK.who)&&now-TALK.t<60000)who=TALK.who;if(!who)who=names[Math.floor(Math.random()*names.length)];
  TALK.who=who;TALK.t=now;const r=aiAnswer(msg,who);setTimeout(()=>{chatAdd(who,r);TALK.t=performance.now()},1200+Math.random()*2800);
  if(names.length>1&&Math.random()<0.2){const o=names.find(n=>n!==who);setTimeout(()=>chatAdd(o,aiAnswer(msg,o)),4500+Math.random()*4000)}};
chatSend=function(){const i=$('chatIn');if(!i)return;const raw=i.value.trim().slice(0,140);i.value='';i.blur();if(!raw)return;const now=Date.now();LIVE.sent=LIVE.sent.filter(x=>now-x<10000);
  if(LIVE.sent.length>=4){chatAdd('Live chat','slow down a little',false,'sys');return}LIVE.sent.push(now);const t=lClean(raw);if(!t)return;chatAdd(myName(),t,true);
  liveSend({k:'m',id:LIVE.id,n:myName(),t});chatReply(t)};

// pick a username before takeoff
function unAsk(go){let o=$('unAsk');if(!o){o=document.createElement('div');o.id='unAsk';o.style.cssText='position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(4,8,14,.55);backdrop-filter:blur(4px);font:14px/1.45 "IBM Plex Sans",system-ui,sans-serif;color:#e6edf6';
  o.innerHTML='<div style="width:min(360px,92vw);background:#0f1724;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:18px"><div style="font-weight:700;font-size:16px;margin-bottom:4px">Pick a username</div><div style="color:#9fb3cc;font-size:12.5px;margin-bottom:12px">Other players see this name in the chat. It is for this flight only. Do not use your real name.</div><input id="unIn" maxlength="20" placeholder="e.g. SkyFox42" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#0a111b;color:#fff;font:inherit"><div id="unErr" style="color:#ff9d8a;font-size:12px;min-height:16px;margin-top:4px"></div><div style="display:flex;gap:8px;margin-top:6px"><button id="unRnd" style="flex:1;padding:9px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#cfe0f5;cursor:pointer">Random name</button><button id="unGo" style="flex:1.4;padding:9px;border-radius:10px;border:0;background:#2f7de1;color:#fff;font-weight:700;cursor:pointer">Take off</button></div></div>';
  document.body.appendChild(o)}o.style.display='flex';const i=$('unIn');try{i.value=localStorage.getItem('aileron_un')||''}catch(e){}setTimeout(()=>i.focus(),30);
  const done=()=>{const n=lName(i.value);if(n.length<3){$('unErr').textContent='At least 3 letters or numbers';return}if(n.includes('*')){$('unErr').textContent='Pick a different name';return}o.style.display='none';UN.me=n;try{$('wUser').value=n;localStorage.setItem('aileron_un',n)}catch(e){}go()};
  $('unGo').onclick=done;$('unRnd').onclick=()=>{i.value=uname()};i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')done();if(e.key==='Escape'){o.style.display='none'}};i.onkeyup=e=>e.stopPropagation()}
(()=>{const sf=startFlight;startFlight=function(){const args=arguments,self=this;const w=$('wUser'),typed=w&&lName(w.value);
  if(!window.AIL_NOASK&&!typed&&!(args[0]&&args[0].keepRoute&&UN.me))return new Promise(res=>unAsk(()=>res(startFlight.apply(self,args))));
  if(typed)UN.me=typed;const r=sf.apply(self,args);try{chatUI();if(!$('chatLive')){const h=$('chatMin').parentNode,s=document.createElement('span');s.id='chatLive';s.style.cssText='font-size:10.5px;margin-left:auto;margin-right:8px';h.insertBefore(s,$('chatMin'))}liveStart();liveHi()}catch(e){}return r};
  const tm=toMenu;toMenu=function(){const r=tm.apply(this,arguments);liveStop();return r}})();
TOUR.push(['#chatBox','Live chat','Blue is you, green names are real players, yellow names are AI pilots. Type a pilot\'s name in your message and they answer you.']);
