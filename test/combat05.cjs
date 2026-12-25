'use strict';
// Run with node test/combat05.cjs. All scenarios use ordinary inputs.
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
const oldRules=require('./oldrules.cjs');
const {createDuel,roster,moveSpec,sequence}=Function(read('engine.js')+'\n;'+read('showcase.js')+';return {createDuel,roster,moveSpec,sequence}')();
const old=Function(read('test/engines/v04.js')+';return createDuel')();
function setup(seat,a=0,b=2,d=2.2,make=createDuel){
 const match=make(seat?[b,a]:[a,b]),g=match.g;
 g.stage='fight';g.players[0].z=d/2;g.players[1].z=-d/2;
 return {g,p:g.players[seat],q:g.players[1-seat],step:(x={},y={})=>match.tick(seat?[y,x]:[x,y]),
   fx:(type,idx=seat)=>g.fx.filter(e=>e.i===idx&&e.type===type)}
}
function trade(seat,make){
 const {p,q,step,fx}=setup(seat,0,2,1.5,make);
 for(let t=0;t<=41;t++)step({skill:t===0?2:-1},{x:t<26?1:0,atk:t===26});
 if(make===createDuel){
   const cut=fx('trace')[0];assert.equal(cut.outcome,'miss');
   assert(Math.abs(Math.cos(cut.attackYaw)-(seat?-1:1))<1e-8);
   assert.equal(fx('trace',1-seat)[0].outcome,'hit')
 }
 return [p.hp,q.hp]
}
assert.deepEqual(trade(0,old),[93,95]);assert.deepEqual(trade(1,old),[93,61]);
for(const seat of [0,1])assert.deepEqual(trade(seat,createDuel),[roster[0].life-17,roster[2].life]);
console.log('PASS reproduced Mountain Cleave slot defect on v0.4 and verified v0.8 in both slots');
// v0.6 used the v0.5 engine. Replay the same seeded bots in both builds,
// changing only the historical test instance's Kaien HP for a like-for-like
// comparison. Add the guests' boost and afloat fields (always zero for the original trio).
function seededEngine(version){
 const math=Object.create(Math);let seed=433667183;
 math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const source=read(version==='now'?'engine.js':'test/engines/'+version+'.js');
 const engine=Function('Math',(version==='now'?oldRules(source):source)+';return {createDuel,roster}')(math);
 if(version==='v05')engine.roster[0].life=roster[0].life;
 return engine.createDuel
}
const previous=seededEngine('v05'),current=seededEngine('now');
let ticks=0;
for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){
 const a=previous([i,j]),b=current([i,j]);
 for(let n=0;n<18500&&a.g.stage!=='over';n++){
   a.tick();b.tick();ticks++;
   for(const p of a.g.players)p.boost=p.afloat=0;
   // Compare every legacy field. The new per-seat metadata is covered separately.
   const players=b.g.players.map(({build,uses,target,...p})=>{
     assert.equal(target,1-p.i);
     assert.deepEqual(build,{power:0,guard:0,speed:0,skills:[1,1,1],paths:[0,0,0]});
     return p
   });
   const fx=b.g.fx.map(({source,charge,...f})=>f),arrows=b.g.arrows.map(({near,...f})=>f);
   assert.deepEqual({...b.g,players,fx,arrows},a.g);
 }
 assert.equal(a.g.stage,'over')
}
console.log('PASS six original pairings with matching Kaien HP unchanged across',ticks,'simulation ticks');
let cases=0;
for(const seat of [0,1])for(const hero of roster.keys()){
 const make=()=>setup(seat,hero,(hero+1)%roster.length);
 for(const n of [1,7,11,12,14,15,20]){
   const {step,p,q,fx}=make(),hp=q.hp;
   for(let t=0;t<=n;t++)step({atk:t===0,guard:t===n,guardTap:t===n});
   const legal=n<12;
   assert.equal(p.action,legal?'feint':'swing');
   if(legal){
     assert.equal(p.sp,89);
     for(let i=1;i<12;i++){
       step({atk:i%2===0,guard:i%2===1,dash:true,skill:2,jump:true,bow:true});
       assert.equal(p.action,'feint');assert.equal(p.sp,89)
     }
     step({guard:true});
     assert.equal(p.action,'guard');assert.equal(q.hp,hp);
     assert.equal(fx('feint').length,1);assert.equal(fx('trace').length,0)
   }else{
     while(p.elapsed<.36)step();
     assert.equal(fx('feint').length,0);assert.equal(q.hp,hp-roster[hero].power)
   }
   cases++
 }
 for(const guardFrame of [2,9,41,73]){
   const {step,fx}=make();
   for(let i=0;i<=115;i++)step({atk:[0,19,50].includes(i),guard:i===guardFrame,breaker:guardFrame<12&&i===guardFrame,dash:guardFrame<12&&i===guardFrame});
   assert.equal(fx('feint').length,0);
   cases++
 }
 for(const [guardStart,outcome,attacker,defender] of [[0,'block','rebound','block'],[12,'parry','deflect','parry'],[100,'hit','','hit']]){
   const {step,p,q,fx}=make(),hp=q.hp;
   for(let i=0;i<=15;i++)step({atk:i===0},{guard:i>=guardStart});
   const e=fx('trace')[0],v=fx(outcome==='hit'?'cut':outcome,q.i)[0];
   assert.equal(e.outcome,outcome);assert.equal(e.at,v.at);
   assert.equal(e.reach,roster[hero].reach);
   assert.equal(p.react,attacker);assert.equal(q.react,defender);
   assert.equal(q.hp,hp-(outcome==='hit'?roster[hero].power:0));cases++
 }
 {
   const {p,q,step,fx}=make(),hp=q.hp;
   for(let t=0;t<=27;t++){
     step({dash:t===12,x:t===12?1:0,atk:t===16,guard:t===19},{atk:t===0});
     if(t===19)assert(p.counterStrike&&moveSpec(p).duration===.38)
   }
   assert.equal(fx('trace').length,1);assert(fx('trace')[0].counter);
   assert.equal(q.hp,hp-roster[hero].power);assert.equal(fx('feint').length,0);cases++
 }
 {
   // A rival who commits to an early read can punish an unguarded feint.
   const {step,p,q,fx}=make(),hp=p.hp;
   for(let i=0;i<=16;i++)step({atk:i===0,guard:i===8},{atk:i===1});
   assert.equal(fx('feint').length,1);assert.equal(p.hp,hp-roster[q.hero].power);
   assert.equal(p.action,'stun');cases++
 }
}
console.log('PASS',cases,'slot and fighter checks for feint boundaries, punishment, reactions and counters');
for(const hero of roster.keys())for(const rival of roster.keys())if(hero!==rival)for(let slot=0;slot<6;slot++){
 const {frames,move}=sequence(hero,slot,rival);
 const events=frames.at(-1).fx.filter(e=>e.i===0);
 assert.deepEqual(frames[0].players.map(p=>p.hero),[hero,rival]);
 if(slot<3&&move.id!=='encore')assert(frames.some(g=>g.players[0].action==='skill'&&g.players[0].skill===slot));
 if(slot===3)assert(events.some(f=>f.type===move.id));
 if(move.id==='rollback')assert(events.some(f=>f.type==='undo'&&f.amount>0));
 if(move.id==='deadline')assert(events.some(f=>f.type==='mark')&&events.some(f=>f.type==='deadline'));
 if(move.id==='calm')assert(events.some(f=>f.type==='parry')&&events.some(f=>f.type==='counter'));
 const shown=type=>frames.some(g=>g.fx.some(f=>f.type===type)),cuts=id=>frames.flatMap(g=>g.fx.filter(f=>f.at===g.t&&f.move===id&&f.outcome!=='miss')).length;
 if(move.id==='called')assert(shown('called')&&shown('parry')&&shown('counter')&&frames.some(g=>g.players[0].boost>0));
 if(move.id==='nap')assert.equal(frames.at(-1).players[0].hp,roster[hero].life-24+roster[hero].skills[1].amount);
 if(move.id==='sauce')assert(shown('break')&&shown('stuck')&&frames.some(g=>g.players[1].rooted>0));
 if(move.id==='crescendo')assert.equal(cuts('crescendo'),3);
 if(move.id==='note')assert(events.some(f=>f.move==='note'&&f.outcome==='hit'),'past the held guard');
 if(move.id==='encore')assert(shown('encore')&&cuts('crescendo')>3,'the repeat lands too');
 if(move.id==='deal')assert(shown('paid')&&frames.at(-1).players[0].hp<roster[hero].life&&frames.at(-1).players[1].hp<roster[rival].life);
 if(move.id==='horon')assert.equal(cuts('horon'),3);
 if(move.id==='proper')assert(shown('break')&&cuts('proper')===1,'one good cut ends it');
 if(move.id==='drift')assert(events.some(f=>f.move==='drift'&&f.outcome==='hit'));
 if(move.id==='ember')assert(events.some(f=>f.type==='kindle')&&frames.some(g=>g.fx.some(f=>f.type==='burn'&&f.i===1)));
 if(move.id==='camp')assert(events.some(f=>f.type==='warm'&&f.amount>0));
 if(move.id==='zip')assert(events.some(f=>f.move==='zip'&&f.outcome==='hit'));
 if(move.id==='wave')assert(events.some(f=>f.type==='splash')&&frames.at(-1).players[1].hp<roster[rival].life);
 if(move.id==='afloat')assert(frames.some(g=>g.players[0].afloat>2));
 if(move.id==='riptide')assert(events.some(f=>f.move==='swing'&&f.outcome==='hit'),'the drag sets up a strike');
 if(slot===4)assert(events.some(f=>f.type==='trace'&&f.counter&&f.outcome==='hit'));
 if(slot===5)assert(events.some(f=>f.type==='feint')&&!events.some(f=>f.type==='trace'));
 for(const f of events.filter(f=>f.type==='trace')){
   const frame=frames.find(g=>g.t===f.at),p=frame.players[0],m=moveSpec(p);
   if(m)assert.equal(p.phase,m.hits[f.part]);
   assert.ok(Number.isFinite(f.attackYaw)&&f.reach>0);
 }
}
console.log('PASS all 540 fighter, opponent and move preview combinations');
