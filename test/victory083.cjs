'use strict';
// Run from the repository root with node test/victory083.cjs.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const T={},library=read('work/v08/index.html').match(/<script>([\s\S]*?)<\/script>/)[1];
Function('module','exports',library)({exports:T},T);
const modules=['v08/engine','v08/modes','v07/people','v07/fighters','v08/victory','v08/showcase'].map(f=>read(f+'.js')).join('\n;\n');
const {createDuel,createFighter,roster,sequence,soloFormat,victoryFrame,victoryPose,victoryProgress,victoryMoves}=
 Function('THREE',modules+'\n;return {createDuel,createFighter,roster,sequence,soloFormat,victoryFrame,victoryPose,victoryProgress,victoryMoves}')(T);
const result=(g,w,s=2)=>Object.assign(g,{stage:'result',count:1.1,winner:w,score:w===0?[s,0]:[0,s]});
const g=result(createDuel([1,0]).g,1);
for(const stage of ['fight','ready','over'])assert.equal(victoryProgress({...g,stage}),null);
for(const opts of [{count:2.3},{score:[1,1]},{winner:-1}])assert.equal(victoryProgress({...g,...opts}),null);
assert.equal(victoryProgress(g,null,true),null);
assert.equal(victoryProgress(g),.5);
const tour=soloFormat('tour',3,1,0),survival=soloFormat('survival',3,1,0);
for(let i=0;i<5;i++){
 tour.wins=i;
 assert.equal(victoryProgress(result(g,0,1),tour),i===4?.5:null);
 assert.equal(victoryProgress(result(g,1,1),tour),null);
 assert.equal(victoryProgress(result(g,0,1),survival),null);
 assert.equal(victoryProgress(result(g,1,1),survival),.5)
}
for(const pair of [[7,5],[3,1,6,2]])for(const w of [0,1]){
 const match=result(createDuel(pair).g,w);
 const seats=pair.length===2?[w]:[2*w,2*w+1];
 if(pair.length===4)Object.assign(match.players[seats[0]],{action:'dead',hp:0});
 const before=JSON.stringify(match);
 for(const t of [0,.28,.51,.9,1]){
   const clip=victoryFrame(match,t),cast=clip.players.filter(p=>!p.hidden);
   assert.deepEqual(cast.map(p=>p.hero),seats.map(i=>pair[i]));
   assert.equal(new Set(cast.map(p=>p.x)).size,seats.length);
   assert.ok(cast.every(p=>p.action==='idle'&&p.salute===t));
   assert.equal(JSON.stringify(match),before);
 }
}
console.log('PASS match-only victories, both seats, solo endings and winning pairs including fallen teammates');
const joints=['Pelvis','Torso','Head','Left hand','Right hand','Left sole','Right sole'];
const sample=m=>{
 m.root.updateMatrixWorld(true);
 return joints.flatMap(j=>m.root.getObjectByName(j).matrixWorld.elements)
};
const unique=new Set();
assert.equal(victoryMoves.length,roster.length);
for(let hero=0;hero<roster.length;hero++){
 const {frames,move}=sequence(hero,6,(hero+1)%roster.length);
 assert.equal(move.name,victoryMoves[hero].name);
 assert.equal(frames.length,133);
 const profile=[];
 for(const lite of [false,true]){
   const m=createFighter(hero,lite,victoryPose);
   for(const rate of [15,30,60]){
     let previous=null,motion=0;
     for(let i=0;i<frames.length;i+=60/rate){
       const f=frames[i];assert.equal(f.celebration,i/132);
       m.pose(f.players[0],f.t,i?1/rate:0);
       const a=sample(m);assert(a.every(Number.isFinite));
       if(previous){
         const distance=Math.max(...joints.map((_,j)=>Math.hypot(...[12,13,14].map(c=>a[j*16+c]-previous[j*16+c]))));
         assert(distance<.05+10/rate,move.name+' joint jump '+distance);
         motion+=distance
       }
       if(!lite&&rate===60&&i%22===0)profile.push(...a.map(x=>x.toFixed(3)));
       previous=a
     }
     assert(motion>1,move.name+' should move');
     const seek=i=>{const f=frames[i];m.pose(f.players[0],f.t,0);return sample(m)};
     const target=seek(54);seek(113);
     assert.deepEqual(seek(54),target,move.name+' reverse seek')
   }
 }
 unique.add(profile.join(','))
}
assert.equal(unique.size,roster.length);
console.log('PASS eight victory clips, full and light rigs, 15/30/60 fps, both hands, feet, posture and timeline rewind');
