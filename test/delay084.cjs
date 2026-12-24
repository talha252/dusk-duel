'use strict';
// node test/delay084.cjs
// A press must count by what its player saw. Compare a defender at the simulation with one whose
// screen runs several ticks late, who presses at the same moment of their own picture.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../v08/engine.js'),'utf8');
const {createDuel,roster,STILL,STEP,DEFENSE}=Function(source+';return {createDuel,roster,STILL,STEP,DEFENSE}')();
const [Kaien,Yura,Ren,Merve,Talha,Enes,,Ahmet]=roster.keys();
const guard={guard:true},dodge={dash:true,x:-1},back={dash:true,z:-1},jump={jump:true};
const first={skill:0},second={skill:1}; // Mirror Edge, Still Water and Veil Step also defend.
const steps={swing:1,follow:2,finisher:3};
const reports=new Set(['cut','hit','parry','block','break','perfect','reflect','ice','whiff']);

// Attack from one metre mark, defend once at a chosen moment, and list what came of it.
function fight([hero,move,metres,rival],{late=0,press=Infinity,answer={},seat=0,tap=0,at=n=>(n-1-late)*STEP}={}){
 const sim=createDuel(seat?[rival,hero]:[hero,rival]),{g}=sim;g.stage='fight';
 const a=g.players[seat],b=g.players[1-seat];
 a.z=metres/2;b.z=-metres/2;
 const events=[];let last=0,first=0,still=0,longest=0;
 for(let n=1;n<=130;n++){
   const attack=STILL(),defend=STILL(),seen=n-1-late;
   // Chain by watching the swing, as a player would.
   if(n===3){if(steps[move])attack.atk=true;else if(move!=='bow')attack.skill=move}
   else if(steps[move]>a.combo&&a.action==='swing'&&!a.queued&&a.phase>=.3)attack.atk=true;
   if(n===tap)attack.atk=true;
   attack.bow=move==='bow'&&n>=3&&n<60;
   if(seen===press)Object.assign(defend,answer);
   defend.guard=!!answer.guard&&seen>=press;
   if(late)defend.seen=at(n);
   const hp=b.hp,pose=JSON.stringify([a.phase,a.x,a.z]);
   sim.tick(seat?[defend,attack]:[attack,defend]);
   if(!first&&b.hp<hp)first=n;
   const waiting=g.fx.some(f=>f.type==='touch')&&a.action==='swing'&&pose===JSON.stringify([a.phase,a.x,a.z]);
   still=waiting?still+1:0;longest=Math.max(longest,still);
   for(const f of g.fx)if(f.id>last){last=f.id;if(reports.has(f.type))events.push(f.type+(f.i===a.i?' attacker ':' defender ')+f.amount)}
 }
 assert(g.players.every(p=>[p.x,p.y,p.z,p.hp,p.sp,p.elapsed].every(Number.isFinite)));
 return {events:events.sort().join(', '),first,longest,a,b,g}
}

let compared=0;
for(const [attack,answers] of [
 [[Kaien,'swing',2,Ren],[guard,dodge,back,second]],
 [[Kaien,'follow',2,Ren],[guard]],
 [[Kaien,'finisher',2,Ren],[guard]],
 [[Ren,'finisher',2,Kaien],[guard]],
 [[Yura,'finisher',2,Kaien],[guard]],
 [[Kaien,2,2.4,Ren],[guard,back]],
 [[Ren,2,2.2,Kaien],[guard]], // Hold Guard through the stun of each cut.
 [[Kaien,1,5,Enes],[first,guard]],
 [[Yura,'bow',7,Kaien],[guard,dodge,first]],
 [[Merve,2,4,Kaien],[guard,jump]],
 [[Talha,2,2.4,Kaien],[guard,jump]],
 [[Ahmet,0,6,Kaien],[guard,jump]],
 [[Ahmet,2,6,Kaien],[guard,jump]]
])for(const answer of answers){
 const {first:contact}=fight(attack);
 assert(contact>0,'The attack should reach an idle rival');
 const outcomes=new Set();
 for(const seat of [0,1])for(let press=contact-(answer.guard?17:11);press<=contact+(answer.guard?16:5);press++){
   const {events}=fight(attack,{press,answer,seat});outcomes.add(events);
   for(const late of [2,5,9,12]){
     const remote=fight(attack,{press,answer,seat,late});compared++;
     assert.equal(remote.events,events,`${roster[attack[0]].name} ${attack[1]}, ${JSON.stringify(answer)} pressed ${press-contact} ticks from contact, ${late} ticks late`)
   }
 }
 // Defending in time and too late must not look the same, or the comparison proves nothing.
 assert(outcomes.size>1)
}
console.log('PASS',compared,'delayed defenses match the same press at the simulation, in both seats');

const duel=[Kaien,'swing',2,Ren];
// Without an answer the blow lands once their screen has shown it, or when patience runs out.
for(const late of [2,5,9,12]){
 const {longest,b}=fight(duel,{late});
 assert.equal(longest,late);assert.equal(b.hp,roster[Ren].life-roster[Kaien].power)
}
for(const bad of [-1e9,NaN,Infinity,-Infinity,'soon',null,{}]){
 const {longest,b}=fight(duel,{late:9,at:()=>bad});
 assert(longest<=DEFENSE.patience);assert.equal(b.hp,roster[Ren].life-roster[Kaien].power)
}
assert.equal(fight(duel,{late:9,tap:22}).events,'cut defender 15, cut defender 23','A tap during the wait should queue the next cut');
console.log('PASS unanswered blows land within',DEFENSE.patience+1,'ticks, also with stalled or invalid clocks');

// The round waits for the verdict.
for(const seat of [0,1])for(const answer of [{},guard]){
 const sim=createDuel(seat?[Ren,Kaien]:[Kaien,Ren]),{g}=sim,a=g.players[seat],b=g.players[1-seat];
 g.stage='fight';g.clock=19.5*STEP;a.z=1;b.z=-1;b.hp=5;let waited=0;
 for(let n=1;n<40;n++){
   const attack={...STILL(),atk:n===3},seen=n-10;
   const defend={...STILL(),seen:seen*STEP,guard:!!answer.guard&&seen>=14};
   sim.tick(seat?[defend,attack]:[attack,defend]);
   if(g.fx.some(f=>f.type==='touch')&&!g.fx.some(f=>f.type==='trace')){waited++;assert.equal(g.stage,'fight')}
 }
 assert(waited>0);assert.equal(g.stage,'result');
 assert.equal(b.hp,answer.guard?5:0);assert.equal(g.winner,seat)
}
console.log('PASS the round ends only after a waiting blow is decided');
