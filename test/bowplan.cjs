'use strict';
// node test/bowplan.cjs [runs] — a report for the bow balance plan in docs/roadmap.md, not a pass/fail test.
// How far does one simple habit get in Survival? No sword, skills, Guard or Dodge.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'../v08',file),'utf8');
const runs=+process.argv[2]||160,CAP=30;
let seed;
const math=Object.create(Math,{random:{value:()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32}});
// Trial versions of each idea. They exist only here.
const ideas={
  range:['damage(o,p,b.damage,false,4','damage(o,p,Math.round(b.damage*clamp(1-.5*(b.age*len(b.vx,b.vz)-4)/7,.5,1)),false,4'],
  stun:['[0,9,6,4,3]','[0,5,3,2,2]'],
  skill:["else if(!afloat&&p.action!=='stun'){","else if(!afloat&&p.action!=='stun'&&(sword||p.action!=='skill')){"],
  quick:['(.4+.6*charge)','(.15+.85*charge)']
};
function report(label,...picked){
  let engine=read('engine.js');
  for(const idea of picked){
    const [from,to]=ideas[idea];
    if(engine.split(from).length!==2)throw Error('Update the '+idea+' trial to match engine.js');
    engine=engine.replace(from,to);
  }
  const {STILL,roster,soloFormat}=Function('Math',engine+'\n;'+read('modes.js')+
    '\n;return {STILL,roster,soloFormat}')(math);
  const row=[label.padEnd(34)];
  for(const charge of [1,.3]){
    seed=20261224;
    const wins=[];
    for(let n=0;n<runs;n++){
      const run=soloFormat('survival',0,n%roster.length,(n>>3)%roster.length);
      for(let result='next',draws=0;run.wins<CAP&&(result==='next'||result==='draw'&&++draws<6);){
        const duel=run.begin(),{g}=duel;
        let side=1;
        while(g.stage!=='over'){
          const [p,o]=g.players,a=STILL();
          if(g.stage==='fight'){
            a.bow=p.action!=='draw'||p.charge<charge;
            if(Math.hypot(p.x-o.x,p.z-o.z)<9)a.z=-1;
            if(math.random()<.01)side=-side;
            a.x=side;
          }
          duel.tick([a]);
        }
        result=run.resolve(g);
      }
      wins.push(run.wins);
    }
    wins.sort((a,b)=>a-b);
    row.push(String(wins[runs>>1]).padStart(3)+' wins, '+
      String(Math.round(100*wins.filter(w=>w===CAP).length/runs)).padStart(3)+'% reach '+CAP);
  }
  console.log(row.join(' | '));
}
console.log('Median wins while backing away'.padEnd(34)+' | full draws             | quick shots');
report('v0.8.4');
report('Less damage from afar','range');
report('Shorter arrow stun','stun');
report('Arrows do not interrupt skills','skill');
report('Weaker quick shots','quick');
report('The three requested changes','range','stun','skill');
report('All four','range','stun','skill','quick');
