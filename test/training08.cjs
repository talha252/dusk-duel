'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['engine','modes'].map(name=>fs.readFileSync(path.join(__dirname,'../v08',name+'.js'),'utf8')).join('\n;');
const {trainingDuel,roster,STILL}=Function(source+';return {trainingDuel,roster,STILL}')();
function advance(run,n,input={}){
 for(let i=0;i<n;i++)run.tick([{...STILL(),...(i===0?input:{})}])
}
for(let i=0;i<roster.length;i++){
 const run=trainingDuel([i,(i+1)%roster.length],null,true);
 const [hero,dummy]=run.g.players;
 advance(run,150,{atk:true});
 assert.ok(run.last>0,roster[i].name);
 assert.equal(run.total,run.combo);
 const previous=run.total;
 advance(run,90,{atk:true});
 assert.equal(run.combo,run.total-previous);
 assert.ok(run.combo>0);
 for(let k=0;k<45;k++){
   hero.x=0;hero.z=2;
   advance(run,110,k%4===3?{atk:true}:{skill:k%4})
 }
 assert.equal(run.g.stage,'fight');
 assert.equal(run.samples.length,1200);
 assert.equal(run.samples.at(-1),run.dps);
 assert.equal([...run.sources.values()].reduce((sum,s)=>sum+s.total,0),run.total);
 assert.ok(run.log.every(h=>h.source.name&&h.amount>0));
 assert.equal(hero.hp,roster[i].life);
 assert.equal(dummy.hp,roster[dummy.hero].life);
 assert.deepEqual([dummy.x,dummy.z],[0,0]);
 assert.deepEqual(hero.cool,[0,0,0]);
 assert.equal(hero.sp,100);
 assert.ok(run.total>dummy.hp);
}
const normal=trainingDuel([3,1],null,false);
advance(normal,60,{skill:0});
assert.ok(normal.g.players[0].cool[0]>0);
assert.ok(normal.hits>1);
assert.equal(normal.total,normal.combo);
assert.equal(normal.dps,normal.total);
const burst=trainingDuel([0,1],null,true);
assert.equal(burst.dps,0);
advance(burst,1,{atk:true});
for(let i=0;i<60&&!burst.total;i++)advance(burst,1);
assert.ok(burst.dps>0);
const damage=burst.dps;
advance(burst,59);
assert.equal(burst.dps,damage);
advance(burst,1);
assert.equal(burst.dps,0);
assert.equal(burst.total,damage);
console.log('PASS training with every fighter, unlimited time, combo reset and recharge settings');

const mixed=trainingDuel([3,1],null,true);
advance(mixed,75,{skill:2});
advance(mixed,90,{skill:0});
assert.equal(mixed.sources.get('deadline').total,16);
assert.equal(mixed.sources.get('quarters').hits,4);
assert.equal(mixed.sources.get('quarters').name,'Quarterly Targets');
assert.equal(mixed.total,44);
assert.equal(Math.max(...mixed.samples),44);
assert.ok(mixed.log.every((hit,i)=>!i||hit.at>=mixed.log[i-1].at));
const fire=trainingDuel([6,1],null,true);
advance(fire,65,{skill:0});
advance(fire,180,{atk:true});
assert.ok(fire.log.some(h=>h.burn));
assert.ok(fire.log.filter(h=>h.burn).every(h=>h.source.name==='Firestarter'));
assert.equal(fire.sources.get('swing').name,'Strike');
assert.equal(fire.total,fire.log.reduce((sum,h)=>sum+h.amount,0));
for(let n=0;n<55;n++)advance(mixed,90,{skill:0});
assert.equal(mixed.log.length,200);
assert.equal(mixed.sources.get('quarters').hits,224);
console.log('PASS damage shares, delayed and multi-hit skills, burns, DPS history and hit log limits');
