'use strict';
// Values to try out, replays, the training dummy and the balance lab.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {players,styles}=require('../tools/players.cjs');
const source=['engine','modes','tuning'].map(name=>fs.readFileSync(path.join(__dirname,'../v08',name+'.js'),'utf8')).join('\n;');
const names='roster,skillById,moveSpec,moveNames,unavailable,skillCost,mobility,canBreak,canFeint,createDuel,STILL,tunables,tune,changedValues,recordFight,openReplay,trainingDuel,dummyHabits';
const game=Function('gameVersion',source+';return {'+names+'}')('v0.9.1');
const {roster,skillById,createDuel,STILL,tunables,tune,changedValues,recordFight,openReplay,trainingDuel,dummyHabits}=game;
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
 if(!k)for(const bad of [null,{},{...file,version:'<b>'},{...file,heroes:[0]},{...file,heroes:[99,0],values:{'drift.damage':25}},{...file,heroes:[1,1]},{...file,rows:[[1,0]]},{...file,ticks:'9'}]){
   tune();assert.throws(()=>openReplay(bad),/not a Dusk Duel replay/);assert.deepEqual(changedValues(),{},'a refused file changes no rules')
 }
}
tune();
console.log('PASS sixteen fights replay exactly, and other files are refused');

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
