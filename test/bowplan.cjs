'use strict';
// node test/bowplan.cjs [survival runs] [rounds per pairing] [--quick-only]
// Compares the bow and sword rules of v0.8 with today's: arrows in Survival, sword against bow and fighter balance.
// A report for people, not a pass/fail test. To try other values, change them in src/combat/engine.js or src/combat/roster.js and run it again.
const oldRules=require('./oldrules.cjs');
const {leadAngle}=require('../tools/players.cjs');
const read=require('../tools/source.cjs');
const [runs,rounds]=[+process.argv[2]||100,+process.argv[3]||40],CAP=30;
let seed;
const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const math=Object.create(Math,{random:{value:random}});
const load=rules=>Function('Math',rules(read('engine.js'))+'\n;'+read('modes.js')+
  '\n;return {createDuel,STILL,roster,soloFormat}')(math);
const gap=(p,o)=>Math.hypot(p.x-o.x,p.z-o.z);
// Three simple habits: back off and shoot, or run in, weave, sometimes dodge an arrow, and swing.
// With aimed set, the archer shoots ahead of the rival and is up to 6 degrees off.
function shoot(a,p,o,m,charge,aimed){
  a.bow=p.action!=='draw'||p.charge<charge;
  if(aimed&&!a.bow)a.aim=leadAngle(p,o)+(2*random()-1)*.105;
  if(gap(p,o)<9)a.z=-1;
  if(random()<.01)m.side=-m.side;
  a.x=m.side;return a;
}
function rush(a,g,p,o,m){
  if(random()<.03)m.side=-m.side;
  if(gap(p,o)<2.7){a.z=.3;a.atk=m.t++%7<3}
  else{a.z=1;a.x=.45*m.side;if(random()<.12&&g.arrows.some(b=>b.i===o.i&&gap(b,p)<4.5))a.dash=true}
  return a;
}
function survival({STILL,roster,soloFormat},charge,aimed){
  seed=20261224;
  const wins=[];
  for(let n=0;n<runs;n++){
    const run=soloFormat('survival',0,n%roster.length,(n>>3)%roster.length);
    for(let result='next',draws=0;run.wins<CAP&&(result==='next'||result==='draw'&&++draws<6);){
      const duel=run.begin(),{g}=duel,m={side:1};
      while(g.stage!=='over')duel.tick([g.stage==='fight'?shoot(STILL(),...g.players,m,charge,aimed):STILL()]);
      result=run.resolve(g);
    }
    wins.push(run.wins);
  }
  wins.sort((a,b)=>a-b);
  return [wins[runs>>1],Math.round(100*wins.filter(w=>w===CAP).length/runs)];
}
// Every ordered pairing. inputs(g) returns null for the computer's own controls.
function pairings({createDuel,roster},times,inputs){
  seed=20261224;
  const n=roster.length,won=roster.map(()=>Array(n).fill(0));
  let ticks=0,first=0,count=0;
  for(let r=0;r<times;r++)for(let a=0;a<n;a++)for(let b=0;b<n;b++){
    if(a===b)continue;
    const duel=createDuel([a,b]),{g}=duel,m=[{side:1,t:0},{side:1}];
    g.stage='fight';
    while(g.stage==='fight'){duel.tick(inputs(g,m));ticks++}
    count++;if(g.winner===0){won[a][b]++;first++}else if(g.winner===1)won[b][a]++;
  }
  const share=roster.map((_,a)=>100*won[a].reduce((x,y)=>x+y)/roster.reduce((x,_,b)=>x+won[a][b]+won[b][a],0));
  const worst=Math.max(...roster.flatMap((_,a)=>roster.map((_,b)=>a===b?0:100*won[a][b]/(won[a][b]+won[b][a]))));
  return {share,worst,seconds:ticks/count/60,first:100*first/count};
}
// A short check of the two release thresholds under current rules only.
if(process.argv.includes('--quick-only')){
  const today=load(engine=>engine);
  for(const aimed of [false,true]){
    const [median,capped]=survival(today,.3,aimed);
    const duel=pairings(today,rounds,(g,m)=>{const [p,o]=g.players;return [rush(today.STILL(),g,p,o,m[0]),shoot(today.STILL(),o,p,m[1],.3,aimed)]});
    console.log(JSON.stringify({seed:20261224,aimed,runs,median,cappedPercent:capped,
      rounds:today.roster.length*(today.roster.length-1)*rounds,swordPercent:duel.first}))
  }
}else{
console.log('| Rules | Quick shots, median wins | Runs to '+CAP+' | Full draws, median wins | Sword beats quick shots | Fighters win | Most uneven pairing | Round |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for(const [label,rules] of [['v0.8 rules',oldRules],['v0.8 + charges',oldRules.oldWeapons],['v0.9 weapons only',oldRules.staminaDodge],['v0.9 + charges',engine=>engine]]){
  const game=load(rules),{STILL}=game;
  const quick=survival(game,.3),full=survival(game,1),bots=pairings(game,rounds,()=>[null,null]);
  const duel=pairings(game,20,(g,m)=>{const [p,o]=g.players;return [rush(STILL(),g,p,o,m[0]),shoot(STILL(),o,p,m[1],.3)]});
  console.log('| '+[label,quick[0],quick[1]+'%',full[0],Math.round(duel.first)+'%',
    Math.round(Math.min(...bots.share))+'–'+Math.round(Math.max(...bots.share))+'%',Math.round(bots.worst)+'%',
    bots.seconds.toFixed(1)+' s'].join(' | ')+' |');
}
console.log('\n| Today, by the kind of shot | Median wins | Runs to '+CAP+' | Sword beats it |');
console.log('| --- | --- | --- | --- |');
const today=load(engine=>engine);
for(const [label,charge] of [['Quick shots',.3],['Full draws',1]])for(const aimed of [false,true]){
  const [median,capped]=survival(today,charge,aimed);
  const duel=pairings(today,20,(g,m)=>{const [p,o]=g.players;return [rush(today.STILL(),g,p,o,m[0]),shoot(today.STILL(),o,p,m[1],charge,aimed)]});
  console.log('| '+[label+(aimed?', aimed by hand':', aimed by the game'),median,capped+'%',Math.round(duel.first)+'%'].join(' | ')+' |')
}
}
