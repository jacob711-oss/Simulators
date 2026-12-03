/* ================= Interchange: auto-built networks for the home screen and demo, challenges, tutorial ================= */
function autoNet(nSt){while(ST.length<nSt)if(!addStation())break;G.bridges=99;G.trains+=6;
  // greedy lines: each line threads through nearby stations, making sure every kind of place is on the network
  const left=new Set(ST.map(s=>s.id));let k=0;while(left.size>1&&k<G.lines){const L=LINES[k];let cur=ST[[...left][0]];const seq=[cur.id];left.delete(cur.id);
    while(seq.length<7){let best=null,bd=1e9;for(const id of left){const s=ST[id],d=Math.hypot(s.x-cur.x,s.y-cur.y);if(d<bd){bd=d;best=s}}if(!best)break;seq.push(best.id);left.delete(best.id);cur=best}
    if(k>0){const prev=LINES[k-1].st;seq.unshift(prev[Math.floor(prev.length/2)])}L.mode=['train','metro','tram'][k%3];L.st=seq;geom(L);addTrain(L);addTrain(L);k++}routes();G.bridges=Math.max(G.bridges,bridgesUsed()+2)}
{const l0=SIM.load;SIM.load=function(id){if(!$('home').hidden||document.body.classList.contains('mDemo'))MODE='classic';l0.call(this,id);if(!$('home').hidden||document.body.classList.contains('mDemo')){for(let q=0;q<9;q++)addStation();autoNet(12);G.relaxed=true}}}
const wk=()=>G.week,del=()=>G.delivered,activeLines=()=>LINES.filter(lineActive).length;
const deliverCh=(t,d,n,sc,hint)=>CC(d,{t,g:`Deliver ${fmtN(n)} passengers in ${SCENLIST.find(s=>s.id===sc).name}.`,hint:hint||'Connect every kind of place. Add trains to busy lines and carriages when trains fill up.',scen:sc,setup:()=>{G.relaxed=false},check:()=>[del()>=n,del()/n,`${fmtN(del())} of ${fmtN(n)} delivered`],fail:()=>G.over?'A station overflowed':'',stars:byTime(n*0.6+40,n*1.4+100)});
CC(1,{t:'First line',g:'Draw a line that links all three stations.',hint:'Pick ✏️ Draw line, then drag from one station to another, and on to the third.',scen:'plain',check:()=>{const ok=LINES.some(L=>L.st.length>=3);return[ok,Math.max(...LINES.map(L=>L.st.length))/3,'']},stars:byTime(15,40)});
CC(1.1,{t:'All aboard',g:'Deliver 10 passengers.',hint:'Draw a line through your stations: the train starts running at once.',scen:'plain',setup:()=>{G.relaxed=false},check:()=>[del()>=10,del()/10,`${del()} of 10`],stars:byTime(30,70)});
CC(1.2,{t:'Over the river',g:'Use a bridge to link both sides of the river.',hint:'Draw a line from a station on one bank to a station on the other. Each crossing uses a bridge.',scen:'harbour',setup:()=>{while(ST.length<6)addStation()},check:()=>{const ok=bridgesUsed()>0;return[ok,ok?1:0,'']},stars:byTime(20,50)});
CC(1.3,{t:'Full circle',g:'Make a loop line.',hint:'Draw a line through 3 or more stations, then drag from its last station back to its first.',scen:'plain',setup:()=>{while(ST.length<5)addStation()},check:()=>{const ok=LINES.some(L=>L.loop);return[ok,ok?1:0,'']},stars:byTime(25,60)});
CC(1.35,{t:'Detour',g:'Add a station to the middle of a line by dragging the line onto it.',hint:'With ✏️ Draw line, press on the middle of a line and drag it onto a station.',scen:'plain',setup:()=>{while(ST.length<6)addStation();CUR=0;linkStations(ST[0],ST[1]);linkStations(ST[1],ST[2])},check:()=>{const ok=evN('insert')>0;return[ok,ok?1:0,'']},stars:byTime(20,50)});

CC(1.5,{t:'Three lines',g:'Run 3 lines at the same time.',hint:'Click a line colour in the Network tab, then draw with it.',scen:'harbour',setup:()=>{while(ST.length<9)addStation()},check:()=>{const n=activeLines();return[n>=3,n/3,`${n} of 3 lines`]},stars:byTime(40,90)});
deliverCh('Harbourton commuter',2,200,'harbour');deliverCh('Prairie express',1.8,250,'plain');deliverCh('Twin Rivers',2.6,300,'twin','Bridges are few: put both rivers’ crossings on the same busy line.');deliverCh('Isla Nova',3,400,'island');deliverCh('Deltaport',3.4,500,'delta','Four parts of the city: one line that crosses every channel helps a lot.');
deliverCh('Harbourton legend',4.2,1200,'harbour');deliverCh('Delta master',4.6,1500,'delta');
CC(2.0,{t:'Sound the alarm',g:'Hear a station alarm, then calm it down so no station is overcrowded.',hint:'Let a station fill up, then add trains or a line there.',scen:'plain',setup:()=>{G.relaxed=false;while(ST.length<7)addStation()},check:()=>{const a=evN('alarm')>0,calm=ST.every(s=>s.over<0.05);return[a&&calm,a?(calm?1:0.5):0,a?(calm?'All calm':'Now fix the crowded station'):'Waiting for an alarm']},fail:()=>G.over?'A station overflowed':'',stars:byTime(90,200)});
CC(2.4,{t:'Survive 5 weeks',g:'Keep the network running until week 6 in Harbourton.',hint:'Each week you get a new train and an upgrade. Watch for red rings: a station is getting too crowded.',scen:'harbour',setup:()=>{G.relaxed=false},check:()=>[wk()>=6,(wk()-1)/5,`Week ${wk()}`],fail:()=>G.over?'A station overflowed':'',stars:byTime(330,480)});
CC(3.6,{t:'Survive 10 weeks',g:'Keep Twin Rivers running until week 11.',hint:'Interchanges hold three times as many people. Put them where lines meet.',scen:'twin',setup:()=>{G.relaxed=false},check:()=>[wk()>=11,(wk()-1)/10,`Week ${wk()}`],fail:()=>G.over?'A station overflowed':'',stars:byTime(640,900)});

CC(3.0,{t:'Minimalist',g:'Deliver 300 passengers using only 2 lines.',hint:'Long lines that pass every kind of place.',scen:'plain',setup:()=>{G.relaxed=false},check:()=>{const ok=activeLines()<=2;return[del()>=300&&ok,ok?del()/300:0,ok?`${del()} of 300`:'Use no more than 2 lines']},fail:()=>G.over?'A station overflowed':'',stars:byTime(200,420)});
CC(3.2,{t:'Interchange',g:'Build an interchange where three lines meet.',hint:'Draw three lines through the same station, then use 🔄 Interchange on it (you may need to pick it as a weekly upgrade).',scen:'plain',setup:()=>{G.hubs=1;while(ST.length<8)addStation()},check:()=>{const ok=ST.some(s=>s.hub&&LINES.filter(L=>L.st.includes(s.id)).length>=3);return[ok,ok?1:0,'']},stars:byTime(60,150)});
CC(3.8,{t:'Packed trains',g:'Have a train with 3 carriages.',hint:'Pick carriages as weekly upgrades, then add them to the same line with 🚃 Carriage.',scen:'harbour',setup:()=>{G.relaxed=false},check:()=>{const m=Math.max(0,...LINES.flatMap(L=>L.trains.map(t=>t.cars)));return[m>=3,m/3,`Most carriages on one train: ${m}`]},fail:()=>G.over?'A station overflowed':'',stars:byTime(300,600)});
TSTEPS.push(
 ['Look around','Right-drag (or two fingers) to move around the city. Scroll to zoom.',r=>CNT.moved+CNT.zoomed*50>r.m+150,r=>{r.m=CNT.moved+CNT.zoomed*50}],
 ['Draw a line','With ✏️ Draw line, drag from one station to another.',r=>DRAWN>r.n,r=>{r.n=DRAWN}],
 ['Extend it','Drag from the end of your line to another station.',r=>EXT>r.n,r=>{r.n=EXT}],
 ['Passengers','The coloured dots are passengers. Their colour shows the kind of place they want (🏠 green, 🏢 blue, 🛍 yellow…). Deliver 5.',r=>G.delivered>=r.d+5,r=>{r.d=G.delivered}],
 ['Add a stop in the middle','Drag the middle of a line onto another station to add it as a stop.',r=>evN('insert')>r.n||EXT>r.e+2,r=>{r.n=evN('insert');r.e=EXT}],
 ['Another line','Pick another colour in the line bar at the bottom of the map and draw a new line.',()=>activeLines()>=2],
 ['More trains','Pick 🚆 Add train and click a line (or + Train in the Network tab).',r=>TRADD>r.n,r=>{r.n=TRADD}],
 ['Speed up','Press 2× next to the pause button.',()=>!S.paused&&S.speed>=2],
 ['A new week','Wait for the week to end and pick an upgrade.',r=>UPG>r.n,r=>{r.n=UPG}],
 ['Shorten a line','Pick ✂️ Shorten and click near the end of a line to remove its last stop.',r=>REMOVED>r.n,r=>{r.n=REMOVED}],
 ['Alarms','When a station gets too full an alarm sounds and it glows red. Add trains or lines there before it overflows.',r=>ALARMS>r.n||S.view==='crowd',r=>{r.n=ALARMS}],
 ['Crowding','Switch to the Crowding view to see which stations are filling up.',()=>S.view==='crowd'],
 ['Other cities','Press Cities in the top bar and pick another city.',r=>CNT.scen>r.n,r=>{r.n=CNT.scen}],
);
const byMode=m=>CH.events.filter(e=>e.k==='deliver'&&e.mode===m).length,modesRunning=()=>new Set(LINES.filter(lineActive).map(L=>L.mode)).size;
CC(1.45,{t:'Underground',g:'Build a metro line that goes under the river.',hint:'Pick 🚇 Metro in the line bar. Metro lines tunnel under water, so they need no bridges.',scen:'harbour',setup:()=>{G.unlocked.push('metro');G.bridges=0;while(ST.length<7)addStation()},check:()=>{const ok=LINES.some(L=>L.mode==='metro'&&lineActive(L)&&(L.loop?L.st.concat([L.st[0]]):L.st).some((id,i,a)=>i>0&&pathCross(ST[a[i-1]],ST[id])>0));return[ok,ok?1:0,'']},stars:byTime(30,80)});
CC(2.6,{t:'Mixed fleet',g:'Run trains, metros and trams at the same time.',hint:'Pick each one in the line bar and draw a line with it.',scen:'twin',setup:()=>{G.unlocked=[...MK];G.lines=5;while(LINES.length<5)LINES.push(newLine(LINES.length));while(ST.length<10)addStation()},check:()=>{const n=modesRunning();return[n>=3,n/3,`${n} of 3 kinds`]},stars:byTime(60,150)});
CC(3.4,{t:'Tram town',g:'Deliver 150 passengers using only trams.',hint:'Trams are roomy but slow: give each line plenty of them.',scen:'plain',setup:()=>{G.relaxed=false;G.mode='tram'},check:()=>{const only=LINES.filter(lineActive).every(L=>L.mode==='tram'),n=byMode('tram');return[only&&n>=150,only?n/150:0,only?`${n} of 150`:'Use trams only']},fail:()=>G.over?'A station overflowed':'',stars:byTime(150,320)});
TSTEPS.splice(TSTEPS.findIndex(s=>s[0]==='Another line'),0,['Vehicles','Lines can run 🚆 trains, 🚇 metros (fast, and they tunnel under rivers) or 🚊 trams. Pick 🚊 in the line bar to turn your line into a tram line.',r=>MODEADD>r.n||LINES.some(L=>lineActive(L)&&L.mode!=='train'),r=>{r.n=MODEADD}]);
DEMO.push(
 ['plain','Prairie City','Trains, metros and trams glide along neon lines, picking up passengers and carrying them to the places they want.',()=>{setSpeed(2)}],
 ['harbour','Harbourton','Bridges carry the lines over the river. Passengers change lines to reach their destination.',()=>{setSpeed(2)}],
 ['twin','Twin Rivers','Two rivers, many bridges, a busy network.',()=>{setSpeed(3);setView('crowd')}],
 ['delta','Deltaport','At night the city glows. Switch to Daytime in the Network tab for a paper-map look.',()=>{setSpeed(2);setView('day')}],
);
