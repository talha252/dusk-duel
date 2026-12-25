'use strict';
// Run with node test/drills07.cjs. The examples use the production duel and
// ordinary inputs. No RNG, renderer, network, clock or DOM is needed.
const assert=require('node:assert/strict');
const read=file=>require('../tools/source.cjs')((file==='engine'?'v08/':'v07/')+file+'.js');
const {roster,STILL,drillList,firstSteps,createDrill,drillExample}=Function(
 read('engine')+'\n;'+read('drills')+'\n;return {roster,STILL,drillList,firstSteps,createDrill,drillExample}'
)();

const ids=drillList.map(d=>d.id);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual(ids.slice(0,12),['move','strike','bow','combo','guard','dodge','jump','parry','feint','counter','buffer','breaker']);
assert.deepEqual(ids.slice(12),roster.flatMap((f,h)=>[...f.skills.map(s=>s.id),'finisher-'+h]));
function hasText(s){assert(typeof s==='string'&&s.trim()&&!s.includes('undefined'))}
function play(id,pass,input){
 const index=ids.indexOf(id);assert(index>=0,id);
 const d=createDrill(index),def=drillList[index];
 assert.deepEqual(d.g.players.map(p=>p.hero),[def.hero,def.rival]);
 assert.equal(d.g.stage,'fight');
 let t=0;
 while(!d.done&&!d.miss&&t<750){
   hasText(d.cue);
   d.tick(input?{...STILL(),...input(t)}:drillExample(index,t));
   t++
 }
 hasText(d.cue);
 assert.equal(d.done,pass,id+' at tick '+t);
 assert.equal(d.miss,!pass,id+' at tick '+t);
 const frozen=JSON.stringify(d);
 d.tick({...STILL(),atk:true});
 assert.equal(JSON.stringify(d),frozen,id+' should freeze on completion');
 return d.g
}

// A preview, two attempts and any other match can coexist independently.
const untouched=createDrill(1),initial=JSON.stringify(untouched);
const results={};
for(const [index,def] of drillList.entries()){
 const {id,hero,group,slot,keys,touch,title,tip}=def;
 hasText(title);hasText(tip);assert(keys&&touch);
 assert.equal(group,index<12?'basics':'fighter');
 if(group==='fighter'){
   assert.equal(hero,Math.floor((index-12)/4));
   assert.equal(slot,index%4);
   assert.equal(title,slot===3?roster[hero].finisher:roster[hero].skills[slot].name)
 }
 results[id]=play(id,true);
 assert.deepEqual(play(id,true),results[id],id+' must replay deterministically');
 play(id,false,()=>({}));
 if(slot<3)play(id,false,t=>({skill:t===20?(slot+1)%3:-1}))
}
assert.equal(JSON.stringify(untouched),initial);
console.log('PASS '+drillList.length+' drills, deterministic demonstrations, idle timeouts, wrong skills and frozen results');

// Check combat evidence independently of the drill's own success flag.
const fx=(id,type,i=0)=>results[id].fx.filter(f=>f.type===type&&f.i===i);
const traces=id=>fx(id,'trace').filter(f=>f.outcome==='hit'||f.outcome==='heavy');
assert.equal(fx('bow','hit',1)[0].amount,roster[1].arrow);
assert.deepEqual(traces('combo').map(f=>f.move),['swing','follow']);
assert.equal(fx('dodge','deadline',1).length,1);
assert.equal(results.dodge.players[0].hp,roster[0].life);
assert(results.jump.players[0].y>.45);
assert.equal(fx('parry','parry').length,1);
assert.equal(fx('counter','perfect').length,1);
assert(traces('counter')[0].counter);
assert(results.buffer.players[0].dashLead>0);
assert.equal(results.breaker.players[0].sp,50);
assert.equal(results.breaker.players[0].breakCd,12);
assert.equal(fx('mirror','reflect').length,1);
assert.equal(fx('mirror','hit',1).length,1);
assert.equal(fx('cleave','break',1).length,1);
assert(results.snare.players[1].rooted>0);
assert.equal(fx('veil','trace',1)[0].outcome,'miss');
assert.equal(fx('quarters','hit',1).length,4);
assert.equal(fx('promotion','cut',1)[0].amount,Math.round(roster[3].power*1.2));
assert(results.deadline.players[1].rooted>0);
assert.equal(fx('rollback','undo').at(-1).amount,20);
assert.equal(fx('calm','parry').length,1);
assert.equal(fx('ember','burn',1).length,2);
assert.equal(results.camp.players[0].hp,roster[6].life-20+6);
assert.equal(fx('wave','splash').length,1);
assert.equal(results.afloat.players[0].hp,roster[7].life-12);
assert.deepEqual(traces('afloat').map(f=>f.move),['swing']);
assert.equal(fx('riptide','hit',1)[0].amount,12);
assert.deepEqual(traces('riptide').map(f=>f.move),['swing']);
assert(traces('calm')[0].counter);
for(const [id,n] of Object.entries({flash:1,cleave:1,fangs:2,dance:3,drift:1,bass:1,ahead:1,ideas:3,zip:1}))
 assert.equal(traces(id).filter(f=>f.move===id).length,n,id);
for(const [h,f] of roster.entries()){
 const id='finisher-'+h;
 assert.deepEqual(traces(id).map(f=>f.move),['swing','follow',...[
   ['solar'],[],['phantom','phantom']
 ][f.style]]);
 if(f.style===1)assert.equal(fx(id,'ice',1).length,1);
 play(id,false,t=>({atk:t===20||t===39}))
}
console.log('PASS grounded hits, projectile damage, defense, escape costs, buffs, roots, recovery and every finisher chain');

// Casts, stale inputs and near misses cannot bypass the requested action.
play('strike',false,t=>({z:t<40?-1:0,atk:t===45}));
play('bow',false,t=>({bow:t<10}));
play('combo',false,()=>({atk:true}));
play('guard',false,t=>({guard:t>=100})); // parry
play('dodge',false,t=>({x:t>=115?1:0})); // walked out
play('jump',false,t=>({dash:t===123}));
play('parry',false,()=>({guard:true}));
play('feint',false,t=>({atk:t===20,guard:t===34}));
play('counter',false,t=>({dash:t===104})); // perfect, no counter
play('counter',false,t=>({dash:t===96,atk:t===117})); // normal dodge
play('buffer',false,t=>({dash:t===118})); // legal dodge on recovery, no buffer
play('buffer',false,t=>({dash:t===108})); // just before buffer opens
play('breaker',false,t=>({dash:t===115})); // missing Guard
play('breaker',true,t=>({breaker:t===116})); // same chord via localInput
play('mirror',false,t=>({skill:t===0?0:-1}));
play('veil',false,t=>({skill:t===5?1:-1}));
play('promotion',false,t=>({skill:t===20?1:-1})); // no boosted hit
play('rollback',false,t=>({skill:t===30?1:-1})); // no HP recovered
play('calm',false,t=>({skill:t===83?0:-1})); // no riposte
play('calm',false,t=>({guard:t>=100&&t<=105,atk:t===116})); // ordinary parry
play('camp',false,t=>({skill:t===20?1:-1,z:t>70?-1:0})); // walked away from the fire
play('afloat',false,t=>({skill:t===75?1:-1})); // no strike back
play('afloat',false,t=>({skill:t===120?1:-1,atk:t===160})); // cast after the hit
play('riptide',false,t=>({skill:t===20?2:-1})); // no strike after the drag
console.log('PASS rejected missed hits, premature inputs, wrong defenses and incomplete follow-ups');

// Slow practice changes wall time only. Probe every legal input tick, including
// each later stun in Blade Dance. The cue shown *before* a tick must tell the
// player what will work on that tick. All ranges here are inclusive.
function windowTest(id,cue,ranges,actions){
 const index=ids.indexOf(id),idle=createDrill(index),expected=[],shown=[];
 for(const [from,to] of ranges)for(let tick=from;tick<=to;tick++)expected.push(tick);
 for(let t=0;t<750&&!idle.done&&!idle.miss;t++){
   if(idle.cue===cue)shown.push(t);
   idle.tick({...STILL(),...actions(t,-1)})
 }
 assert.deepEqual(shown,expected,id+' cue window');
 for(const at of shown)play(id,true,t=>actions(t,at))
}
windowTest('parry','Hold Guard now',[[111,122]],(t,at)=>({guard:at>=0&&t>=at}));
windowTest('buffer','Dodge now',[[109,117]],(t,at)=>({dash:t===at}));
windowTest('breaker','Guard + Dodge',[[109,123],[126,135],[144,150]],(t,at)=>({guard:t===at,dash:t===at}));
windowTest('feint','Guard now',[[21,31]],(t,at)=>({atk:t===20,guard:t===at}));
windowTest('counter','Dodge now',[[100,105]],(t,at)=>({z:1,dash:t===at,atk:t===116}));
windowTest('counter','Strike now',[[106,129]],(t,at)=>({z:1,dash:t===103,atk:t===at}));
windowTest('calm','Strike now',[[106,129]],(t,at)=>({skill:t===83?0:-1,atk:t===at}));
for(const [id,first,last,input] of [
 ['guard',45,93,(t,at)=>({guard:t>=at})],
 ['dodge',111,174,(t,at)=>({dash:t===at})],
 ['jump',96,123,(t,at)=>({jump:t===at})],
 ['mirror',45,99,(t,at)=>({skill:t===at?0:-1})],
 ['veil',80,105,(t,at)=>({skill:t===at?1:-1})],
 ['rollback',120,212,(t,at)=>({skill:t===at?1:-1})],
 ['calm',60,105,(t,at)=>({skill:t===at?0:-1,atk:t===116})],
 ['afloat',60,97,(t,at)=>({skill:t===at?1:-1,atk:t===130})]
]){
 assert.equal(drillList[ids.indexOf(id)].go,first,id);
 for(let at=first;at<=last;at++)play(id,true,t=>input(t,at))
}
console.log('PASS timing cues and every valid practice tick for escapes, defense, feints and counters');

// The first lesson borrows three drills. Its parry also asks for the strike that follows.
assert.deepEqual(firstSteps.map(s=>drillList[s.index].id),['strike','guard','parry']);
function riposte(input){
 const d=createDrill(firstSteps[2].index,true);
 for(let t=0;t<400&&!d.done&&!d.miss;t++)d.tick({...STILL(),...input(t)});
 return d
}
const answer=riposte(t=>drillExample(firstSteps[2].index,t,true));
assert(answer.done);
assert(answer.g.fx.some(f=>f.type==='trace'&&f.i===0&&f.move==='swing'&&['hit','heavy'].includes(f.outcome)));
assert(riposte(t=>drillExample(firstSteps[2].index,t)).miss,'A parry alone is not enough');
assert(riposte(t=>({guard:t>=115,atk:t===140})).miss,'Guard has to go down before the strike');
for(let at=126;at<=157;at++)assert(riposte(t=>({guard:t>=115&&t<at,atk:t===at})).done,'strike at '+at);
assert(riposte(t=>({guard:t>=115&&t<125,atk:t===165})).miss,'The stun is over');
console.log('PASS first lesson: strike, held Guard, then a parry answered while the rival is stunned')
