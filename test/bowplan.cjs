'use strict';
// node test/bowplan.cjs [survival runs] [rounds per pairing] [rows, e.g. 0,7]
// The numbers behind docs/next-releases.md. A report for people, not a pass/fail test.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../v08',file),'utf8');
const [runs,rounds]=[+process.argv[2]||100,+process.argv[3]||40],CAP=30;
let seed;
const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
const math=Object.create(Math,{random:{value:random}});
// Trial versions of each idea. They exist only here.
const mark="arrow(p,o,21+18*charge,Math.round(stats(p).arrow*(.4+.6*charge)));";
const ideas={
  quick:[['(.4+.6*charge)','(.15+.85*charge)']],
  // Yura, Merve and Ferit keep full damage up to 8 m, everyone else up to 4 m. It fades over the next 7 m.
  range:[['damage(o,p,b.damage,false,4','damage(o,p,b.full?Math.round(b.damage*clamp(1-.5*(b.age*len(b.vx,b.vz)-b.full)/7,.5,1)):b.damage,false,4']],
  stun:[['[0,9,6,4,3]',"point?.full?[0,5,3,2,2]:[0,9,6,4,3]"]],
  skill:[["else if(!afloat&&p.action!=='stun'){","else if(!afloat&&p.action!=='stun'&&!(point?.full&&p.action==='skill')){"]],
  strikes:[['strikeCost=[0,14,11,19]','strikeCost=[0,11,9,15]']],
  yura:[['power:18,arrow:31,draw:.78,reach:2.9,skills:[\n   {id:"fan"','power:18,arrow:33,draw:.78,reach:2.9,skills:[\n   {id:"fan"']],
  recovery:[['p.sp+25*h','p.sp+32*h']],
  reward:[['p.hit=1;p.hp=Math.max(+afloat,p.hp-n);','p.hit=1;p.hp=Math.max(+afloat,p.hp-n);if(sword)o.sp=Math.min(100,o.sp+5);']],
  every:[['age:0,damage,frost','age:0,full:styleOf(p)===1?8:4,damage,frost']],
  endless:[['p.sp=Math.max(0,p.sp-amt)','p.sp=100']]
};
const bow=['quick','range','stun','skill'];
const rows=[
  ['v0.8.4'],
  ['Weaker quick shots','quick'],
  ['Less damage from afar','range'],
  ['Shorter arrow stun','stun'],
  ['Skills survive plain arrows','skill'],
  ['All four',...bow],
  ['+ sword strikes cost 20% less',...bow,'strikes'],
  ['+ Yura 33 bow damage = v0.9.0',...bow,'strikes','yura'],
  ['v0.8.4, recovery 32 instead of 25','recovery'],
  ['All four, sword hit returns 5',...bow,'reward'],
  ['v0.9.0 for skill arrows too',...bow,'strikes','yura','every'],
  ['v0.8.4 without stamina','endless']
];
function load(picked){
  let engine=read('engine.js');
  for(const [from,to] of [[mark,mark+'g.arrows.at(-1).full=styleOf(p)===1?8:4;'],...picked.flatMap(idea=>ideas[idea])]){
    if(engine.split(from).length!==2)throw Error('Update this trial to match engine.js: '+from);
    engine=engine.replace(from,()=>to);
  }
  return Function('Math',engine+'\n;'+read('modes.js')+
    '\n;return {createDuel,STILL,roster,soloFormat}')(math);
}
const gap=(p,o)=>Math.hypot(p.x-o.x,p.z-o.z);
// Three simple habits: back off and shoot, or run in, weave, sometimes dodge an arrow, and swing.
function shoot(a,p,o,m,charge){
  a.bow=p.action!=='draw'||p.charge<charge;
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
function survival({STILL,roster,soloFormat},charge){
  seed=20261224;
  const wins=[];
  for(let n=0;n<runs;n++){
    const run=soloFormat('survival',0,n%roster.length,(n>>3)%roster.length);
    for(let result='next',draws=0;run.wins<CAP&&(result==='next'||result==='draw'&&++draws<6);){
      const duel=run.begin(),{g}=duel,m={side:1};
      while(g.stage!=='over')duel.tick([g.stage==='fight'?shoot(STILL(),...g.players,m,charge):STILL()]);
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
console.log('| Rules | Quick shots, median wins | Runs to '+CAP+' | Full draws, median wins | Sword beats quick shots | Fighters win | Most uneven pairing | Round |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for(const i of process.argv[4]?.split(',')??rows.keys()){
  const [label,...picked]=rows[i],game=load(picked),{STILL}=game;
  const quick=survival(game,.3),full=survival(game,1),bots=pairings(game,rounds,()=>[null,null]);
  const duel=pairings(game,20,(g,m)=>{const [p,o]=g.players;return [rush(STILL(),g,p,o,m[0]),shoot(STILL(),o,p,m[1],.3)]});
  console.log('| '+[label,quick[0],quick[1]+'%',full[0],Math.round(duel.first)+'%',
    Math.round(Math.min(...bots.share))+'–'+Math.round(Math.max(...bots.share))+'%',Math.round(bots.worst)+'%',
    bots.seconds.toFixed(1)+' s'].join(' | ')+' |');
}
