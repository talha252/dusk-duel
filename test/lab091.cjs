'use strict';
// Values to try out, replays, the training dummy and the balance lab.
const assert=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {players,styles}=require('../tools/players.cjs');
const source=['engine','modes','tuning'].map(name=>require('../tools/source.cjs')(name+'.js')).join('\n;');
const names='roster,skillById,moveSpec,moveNames,unavailable,skillCost,mobility,canBreak,canFeint,createDuel,STILL,tunables,tune,changedValues,recordFight,openReplay,studyReplay,trainingDuel,dummyHabits';
const game=Function('gameVersion',source+';return {'+names+'}')('v0.9.1');
const {roster,skillById,createDuel,STILL,tunables,tune,changedValues,recordFight,openReplay,studyReplay,trainingDuel,dummyHabits}=game;
let n=1;Math.random=()=>(n=Math.imul(n,16807)%2147483647,(n>>>0)/4294967296);

// Values stay in range, forget nothing and go back to normal.
const normal=JSON.stringify(roster);
for(const t of tunables.values()){
 assert(Number.isFinite(t.base)&&t.min<t.base&&t.base<=t.max,t.name);
 for(const [value,expected] of [[t.min,t.min],[t.max,t.max],[-1e9,t.min],[1e9,t.max],[NaN,t.base],['3',t.base],[t.base,t.base]]){tune({[t.name]:value});assert.equal(t.read(),expected,t.name+' '+value)}
}
for(const name of ['snare.seconds','promotion.seconds','afloat.seconds'])assert.equal(tunables.get(name).max,tunables.get(name).base,'the other browser refuses longer effects');
tune({'drift.damage':16,'talha.health':80,'nobody.health':1,__proto__:{'yura.health':60}});
assert.deepEqual(changedValues(),{'talha.health':80,'drift.damage':16});
assert.deepEqual([skillById.drift.damage,createDuel([4,0]).g.players[0].hp],[16,80]);
for(const nothing of [undefined,null,'drift.damage',7,[]]){tune({'drift.damage':16});tune(nothing);assert.equal(JSON.stringify(roster),normal)}
console.log('PASS '+tunables.size+' values within their limits and back to normal');

// A replay is the same fight, also with changed values. It holds no names.
for(let k=0;k<16;k++){
 const pair=[k%8,(k*3+1)%8===k%8?(k+1)%8:(k*3+1)%8],values=k%2?{'talha.strike':20,'quarters.damage':4,'kaien.health':70}:null;
 tune(values);
 const film=recordFight(pair,[],k%2),{g,tick}=createDuel(pair,[],film);film.begin(g);
 while(g.stage!=='over')tick();
 const file=JSON.parse(JSON.stringify(film.save(g)));tune();
 const replay=openReplay(file);while(replay.g.stage!=='over')replay.tick();
 assert(replay.exact(),'fight '+k);assert.deepEqual(changedValues(),file.values);
 assert.deepEqual(Object.keys(file).sort(),['builds','end','game','health','heroes','rows','score','seat','ticks','values','version'].sort());
 if(!k)for(const bad of [null,{},{...file,version:'<b>'},{...file,heroes:[0]},{...file,heroes:[99,0],values:{'drift.damage':25}},{...file,heroes:[1,99]},{...file,rows:[[1,0]]},{...file,ticks:'9'},{...file,ticks:1e9}]){
   tune();assert.throws(()=>openReplay(bad),/not a Dusk Duel replay/);assert.deepEqual(changedValues(),{},'a refused file changes no rules')
 }
}
tune();
console.log('PASS sixteen fights replay exactly, and other files are refused');

// The study of a replay adds up to the fight, and other values change it round by round.
const sample=(pair,end)=>{const film=recordFight(pair,[]),{g,tick}=createDuel(pair,[],film);film.begin(g);while(!end(g))tick();return JSON.parse(JSON.stringify(film.save(g)))};
let turned=0,cut=0;
for(let k=0;k<12;k++){
 const pair=[k%11,k===5?5:(k+4)%11],file=sample(pair,g=>g.stage==='over'),real=studyReplay(file);
 assert(real.exact);assert.deepEqual(real.score,file.score);assert.equal(real.rounds.at(-1).to,file.ticks);
 real.rounds.forEach((r,n)=>{
   const lost=[0,1].map(i=>roster[pair[i]].life-r.hp[i]),hits=real.log.filter(e=>e.kind==='hit'&&e.round===n+1);
   for(const i of [0,1]){const sum=hits.filter(e=>e.i===1-i).reduce((a,e)=>a+e.amount,0);assert(sum>=lost[i],'round '+n)}
   const run=openReplay(file);while(run.at<r.at)run.tick();assert.equal(run.g.stage,'fight','at names the first tick of the round')
 });
 // Splitting the controls by round changes nothing while the values are the same.
 const again=studyReplay(file,{plan:real.rounds});
 assert.deepEqual([again.score,again.samples,again.log],[real.score,real.samples,real.log]);
 const name=roster[pair[0]].name.toLowerCase().replaceAll(' ',''),t=tunables.get(name+'.health');
 const weak=studyReplay(file,{values:{[t.name]:t.min},plan:real.rounds});
 assert.equal(weak.samples[1][0],t.min);assert(weak.rounds.length<=real.rounds.length);
 assert(weak.rounds.every((r,n)=>r.from===real.rounds[n].from&&r.to<=real.rounds[n].to&&r.done));
 const strong=studyReplay(file,{values:{[t.name]:t.max},plan:real.rounds});
 for(const r of strong.rounds)if(r.cut){cut++;assert.equal(r.winner,Math.sign(r.hp[1]/roster[pair[1]].life-r.hp[0]/roster[pair[0]].life)>0?1:0)}
 if(String(weak.score)!==String(real.score))turned++;
 tune()
}
assert(turned>2&&cut>2,turned+' results changed, '+cut+' rounds ran out of controls');
// A match that somebody left ends where it was left, also right after a round.
for(const end of [g=>g.stage==='fight'&&g.t>12,g=>g.round===2&&g.stage==='ready'])assert(studyReplay(sample([0,1],end)).exact);
console.log('PASS a study adds up to its fight, and changed values keep every round at its own controls');

// The dummy does what the menu says. The player never dies, and learns who can act first.
const seen={};
for(const habit of Object.keys(dummyHabits)){
 const run=trainingDuel([4,0],null,true,habit),[hero,dummy]=run.g.players,did=new Set();
 for(let t=0;t<1500;t++){
   if(habit!=='shoot'&&t%90===0){hero.x=0;hero.z=2}
   run.tick([{...STILL(),atk:habit!=='shoot'&&t%30===0}]);did.add(dummy.action);
   run.g.fx.forEach(f=>f.at===run.g.t&&f.i===dummy.i&&did.add(f.type))
 }
 assert.equal(run.g.stage,'fight');assert.equal(hero.hp,roster[4].life);seen[habit]=[did,run]
}
assert(!seen.still[0].has('guard'));
assert(seen.guard[0].has('block')&&!seen.guard[1].total);
assert(seen.shoot[0].has('shoot')&&seen.dodge[0].has('dash')&&seen.fight[0].has('swing'));
// A strike recovers about 21 ticks after its hit. The first one stuns for 15, so the dummy acts first.
const one=trainingDuel([4,0],null,true);
for(let t=0;t<60;t++)one.tick([{...STILL(),atk:!t}]);
assert.equal(one.hits,1);assert(Math.abs(one.lead*60+6)<=1,'lead of '+one.lead*60+' ticks');
// A blocked strike does no damage, so it must not touch the lead of the move that hit before.
const block=trainingDuel([4,0],null,true,'guard'),press=(input,at)=>{for(let t=0;t<120;t++)block.tick([{...STILL(),...(t===at&&input)}])};
press({skill:0},5);const drift=block.sources.get('drift'),lead=drift.lead;
block.g.players[0].x=0;block.g.players[0].z=2;press({atk:true},5);
assert(Number.isFinite(lead)&&block.lead!==lead);assert.equal(drift.lead,lead);
console.log('PASS the training dummy stands, guards, shoots, dodges and fights back');

// A player that knows nothing learns to win, and the lab notices a weaker fighter.
const {player,fight,train,cells}=players(game);
const wins=memory=>{let won=0;for(let k=0;k<30;k++)won+=fight([4,7],[player(memory,styles.strong),null]).winner===0;return won};
const blank=new Float32Array(cells),before=wins(blank),after=wins(train(blank,4,()=>[7,null],250));
assert(after>before+8,before+' and then '+after+' of 30 matches');
const lab=(...args)=>execFileSync(process.execPath,[path.join(__dirname,'../tools/lab.cjs'),...args],{encoding:'utf8'});
const [,weaker]=lab('--players','computer','--only','talha,ahmet','--matches','60','--try','talha.health=49').match(/^Talha +(\d+→\d+)$/m);
const [healthy,hurt]=weaker.split('→').map(Number);
assert(hurt<healthy-15,weaker);
console.log('PASS players learn ('+before+' and then '+after+' of 30 matches), and the lab sees a weaker fighter ('+weaker+'%)');

// Every sample has the opposite seat order. Worker count cannot change the seed.
{
 const fs=require('node:fs'),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'duel-lab-'));
 try{
   const file=path.join(dir,'matrix.json');
   const run=jobs=>{
     lab('--players','computer','--only','merve,ren','--matches','2','--seed','17','--jobs',jobs,'--report',file);
     return JSON.parse(fs.readFileSync(file,'utf8'))
   };
   const result=run('1');
   assert.deepEqual(result,run('2'));
   const table=require('../tools/matrix.cjs').summary(result,0);
   assert(table.includes('4 matches')&&table.includes('Merve')&&table.includes('Ren'));
   assert.equal(result.seed,17);assert.equal(result.tickRate,60);assert.equal(result.rows.length,4);
   const [first,second]=result.rows;
   assert.deepEqual(first.pair,second.pair.slice().reverse());
   for(const row of result.rows){
     assert(row.rounds>=row.won[0]+row.won[1]);
     assert(row.ticks>0&&row.stun.every(t=>t>=0&&t<row.ticks));
     assert(row.damage.some(d=>Object.keys(d).length))
   }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
 console.log('PASS ordered matrix, timings, damage and reproducibility across worker counts')
}


// Change just the damage on the same recorded inputs. The four impacts must
// keep their timing, and all three ways of defending must work from both ends.
for(const seat of [0,1])for(const style of ['still','step','guard','dodge']){
 tune();
 const pair=seat?[2,3]:[3,2],film=recordFight(pair,[],seat),{g,tick}=createDuel(pair,[],film);
 film.begin(g);
 while(g.stage==='ready')tick([STILL(),STILL()]);
 for(let t=0;t<100;t++){
   const ins=[STILL(),STILL()],defender=ins[1-seat];
   ins[seat].skill=t===0?0:-1;
   if(style==='step'&&t>6)defender.x=1;
   if(style==='guard')defender.guard=true;
   if(style==='dodge'&&t===21){defender.x=1;defender.dash=true}
   tick(ins)
 }
 const file=film.save(g),first=studyReplay(file),second=studyReplay(file,{values:{'quarters.damage':6},plan:first.rounds});
 assert(first.exact);
 for(const [run,damage] of [[first,7],[second,6]]){
   const hits=run.log.filter(e=>e.kind==='hit').map(e=>[e.at-run.rounds[0].at,e.amount]);
   assert.deepEqual(hits,style==='still'?[42,52,62,73].map(t=>[t,damage]):[])
 }
}
tune();
for(const hero of roster.keys()){
 const run=trainingDuel([hero,hero===0?1:0],null,true);
 for(let n=0;n<80;n++)run.tick([{...STILL(),atk:n===0}]);
 assert.equal(run.log.length,1);
 assert.equal(Math.round(run.log[0].at*60),16);
 assert.equal(Math.round(run.lead*60),-6)
}
console.log('PASS Quarterly Targets replays in both seats and first strike timing across the roster');
