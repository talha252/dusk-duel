'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../v07/engine.js'),'utf8');
const {createDuel,roster}=new Function(src+';return {createDuel,roster}')();
const attacks=[0,19,50], totals=[65,56,57];
const combos=['Solar Rift','Frostfall','Phantom Cross','Checkmate','Full Send','Eureka','Signal Flare','Perfect Storm'];
function duel(id,distance=2.3){
 const d=createDuel([id,(id+1)%roster.length]),g=d.g,[p,q]=g.players;
 g.stage='fight';p.z=distance/2;q.z=-distance/2;
 const tick=(atk=false,def={},rest={})=>d.tick([{atk,...rest},def]);
 return {g,p,q,tick}
}
for(const hero of roster.keys()){
 const style=roster[hero].style;
 assert.equal(roster[hero].finisher,combos[hero]);
 for(const distance of [1.5,2.3,2.7]){
  const {p,q,g,tick}=duel(hero,distance),start=q.hp;
  for(let n=0;n<148;n++){
   tick(attacks.includes(n));
   if(n===19||n===50)assert.ok(p.queued);
   if(n===36)assert.equal(p.combo,2);
   if(n===65){assert.equal(p.combo,3);assert.equal(p.sp,56)}
   if(n===91&&style===1){assert.ok(g.arrows[0].frost);assert.ok(p.y>1.4)}
   assert.equal(p.action==='swing',!!p.combo);
  }
  assert.equal(start-q.hp,totals[style]);
  const at=type=>g.fx.filter(f=>f.type===type).map(f=>Math.round(f.at*60)-1);
  assert.deepEqual(at(['solar','frost','phantom'][style]),[[97],[91],[80,92]][style]);
  if(style===1)assert.equal(at('ice').length,1);
 }
 console.log('PASS',combos[hero],'timings, total damage, stamina, event markers and close range');
}
for(const hold of [true,false]){
 const {g,p,tick}=duel(0);
 for(let n=0;n<150;n++)tick(hold||n===0||n===5);
 assert.equal(g.fx.filter(e=>e.type==='cut').length,1);
 assert.equal(p.combo,0);assert.equal(p.chainTime,0)
}
for(const gap of [7,24]){
 const {p,tick}=duel(1);
 for(let n=0;n<36+gap;n++)tick(n===0);
 assert.equal(p.chainTime>0,gap===7);
 tick(true);assert.equal(p.combo,gap===7?2:1)
}
console.log('PASS holding, early taps, post-recovery tap and timeout');
{
 const {p,tick}=duel(2);p.sp=22;
 for(let n=0;n<42;n++)tick(attacks.includes(n));
 assert.equal(p.combo,0);assert.equal(p.queued,false)
}
{
 const {p,g,tick}=duel(0);
 for(let n=0;n<45;n++)tick(attacks.includes(n),{guard:n>=8});
 assert.equal(p.combo,0);assert.equal(p.chainTime,0);assert.ok(g.fx.some(f=>f.type==='parry'))
}
{
 const {q,g,tick}=duel(0);
 for(let n=0;n<112;n++)tick(attacks.includes(n),{guard:true});
 assert.equal(q.hp,roster[1].life-27);assert.ok(g.fx.some(f=>f.type==='break'))
}
{
 const {q,g,tick}=duel(0);
 for(let n=0;n<112;n++)tick(attacks.includes(n),{dash:n===92});
 assert.equal(q.hp,roster[1].life-38);assert.ok(g.fx.some(f=>f.type==='dash'))
}
console.log('PASS low stamina, timed parry, guard break and dodge');
