'use strict';
// Run from the repository root with node test/victory083.cjs.
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
const T={},library=read('work/v08/index.html').match(/<script>([\s\S]*?)<\/script>/)[1];
Function('module','exports',library)({exports:T},T);
const modules=['v08/engine','v08/modes','v08/arms','v08/moves','v08/goods','v07/people','v07/fighters','v08/victory','v08/showcase'].map(f=>read(f+'.js')).join('\n;\n');
const {createDuel,createFighter,moves,roster,sequence,soloFormat,victoryDuration,victoryFrame,victoryTime,victoryMoves}=
 Function('THREE',modules+'\n;return {createDuel,createFighter,moves,roster,sequence,soloFormat,victoryDuration,victoryFrame,victoryTime,victoryMoves}')(T);
const result=(g,w,s=2)=>Object.assign(g,{stage:'result',count:1.1,winner:w,score:w===0?[s,0]:[0,s]});
const g=result(createDuel([1,0]).g,1);
for(const stage of ['fight','ready','over'])assert.equal(victoryTime({...g,stage}),null);
for(const opts of [{count:2.3},{score:[1,1]},{winner:-1}])assert.equal(victoryTime({...g,...opts}),null);
assert.equal(victoryTime(g,null,true),null);
const half=victoryDuration-1.1; // the scene runs on the clock of the result
assert.equal(victoryTime(g),half);
const tour=soloFormat('tour',3,1,0),survival=soloFormat('survival',3,1,0);
for(let i=0;i<5;i++){
 tour.wins=i;
 assert.equal(victoryTime(result(g,0,1),tour),i===4?half:null);
 assert.equal(victoryTime(result(g,1,1),tour),null);
 assert.equal(victoryTime(result(g,0,1),survival),null);
 assert.equal(victoryTime(result(g,1,1),survival),half)
}
for(const pair of [[7,5],[3,1,6,2]])for(const w of [0,1]){
 const match=result(createDuel(pair).g,w);
 const seats=pair.length===2?[w]:[2*w,2*w+1];
 if(pair.length===4)Object.assign(match.players[seats[0]],{action:'dead',hp:0});
 const before=JSON.stringify(match);
 for(const t of [0,.6,1.1,2.2,40]){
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
 const {frames,move}=sequence(hero,6,(hero+1)%roster.length),[start,end]=moves[hero].win.loop.map(t=>t/10);
 assert.equal(move.name,victoryMoves[hero].name);
 assert.equal(frames.length,Math.floor(end*60)+1);
 assert.ok(start>=victoryDuration&&moves[hero].win.cues.every(([at],i,all)=>at>0&&at/10<=end&&(!i||at>=all[i-1][0])));
 const profile=[];
 for(const lite of [false,true]){
   const m=createFighter(hero,lite);
   for(const rate of [15,30,60]){
     let previous=null,motion=0;
     // Watch the clip once and a second of its repetition.
     for(let i=0;i<=(end+1)*60;i+=60/rate){
       const f=victoryFrame({...frames[0],players:frames[0].players},i/60),actor=f.players[0];
       if(i<frames.length)assert.deepEqual(actor,frames[i].players[0]);
       m.pose(actor,f.t,i?1/rate:0);
       const a=sample(m);assert(a.every(Number.isFinite));
       if(previous){
         // The fastest hand belongs to Ren: two somersaults in three quarters of a second.
         const distance=Math.max(...joints.map((_,j)=>Math.hypot(...[12,13,14].map(c=>a[j*16+c]-previous[j*16+c]))));
         assert(distance<.05+21/rate,move.name+' joint jump '+distance+' at '+i/60);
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
console.log('PASS eleven victory clips that repeat without a jump, full and light rigs, 15/30/60 fps, both hands, feet, posture and timeline rewind');
