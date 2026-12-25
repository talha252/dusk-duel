'use strict';
// Proves that a change leaves every fight as it was. Replays the same fights with the files of another commit
// and with the files as they are now, and compares the whole match after every step. Also compares what the
// menus show. The game itself never loads this file.
const {parseArgs}=require('node:util');
const gameSource=require('./source.cjs');
const help=`Check that fights and menus are the same as in another commit.

  node tools/same.cjs                 the files as they are now against main
  node tools/same.cjs --base HEAD     against the last commit

It replays every pairing in both seats and eight team fights with computer players, and every move preview.
All use fixed random numbers. A difference is named with the first step where it shows.
Fights with a fighter the other commit does not have are left out and counted.`;
const files=['v08/engine.js','v08/modes.js','v08/victory.js','v08/showcase.js','v08/handbook.js','v07/drills.js','v08/tuning.js'];
// What the menus show for each fighter and skill.
const tables=`({colors:tones,counters:counterNames,finishers:finals,schools:school,victories:victoryMoves,handbook:handbook.fighters,lessons:drillList,
 sliders:[...tunables.values()].map(({name,label,base,step,min,max})=>({name,label,base,step,min,max}))})`;
function load(read,seed){
 const math=Object.create(Math);
 math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 return Function('Math','gameVersion',files.map(file=>read(file)).join('\n;\n')+';return {createDuel,roster,sequence,tables:()=>('+tables+')}')(math,'v0')
}
function scenarios(roster){
 const n=roster.length,name=i=>roster[i].name,list=[],full={power:8,guard:8,speed:8,skills:[5,5,5],paths:[0,1,0]};
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j)list.push({name:name(i)+' against '+name(j),seed:1000+i*n+j,heroes:[i,j]});
 for(let k=0;k<8;k++){
   const heroes=[k%n,(k+1)%n,(k+3)%n,(k+6)%n];
   list.push({name:'Team fight '+heroes.map(name).join(', ')+(k%2?' with upgrades':''),seed:5000+k,heroes,builds:k%2?[full,null,full,null]:[]})
 }
 // Three skills, finisher, counter and feint.
 for(let hero=0;hero<n;hero++)for(let slot=0;slot<6;slot++)
   list.push({name:'Preview of '+name(hero)+', move '+(slot+1),seed:7000+hero*6+slot,preview:[hero,slot,(hero+1)%n]});
 return list
}
// The match after every step, as text.
function* steps(read,{seed,heroes,builds,preview}){
 const game=load(read,seed);
 if(preview){for(const frame of game.sequence(...preview).frames)yield JSON.stringify(frame);return}
 const {g,tick}=game.createDuel(heroes,builds);
 for(let n=0;n<20000&&g.stage!=='over';n++){tick();yield JSON.stringify(g)}
}
function difference(a,b,where=''){
 if(a===b)return '';
 if(a&&b&&typeof a==='object'&&typeof b==='object'){
   for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
     const found=difference(a[key],b[key],where?where+'.'+key:key);
     if(found)return found
   }
   return ''
 }
 return where+' was '+JSON.stringify(a)+' and is '+JSON.stringify(b)
}
// before and now read a file as text. only picks scenarios.
function same(before,now,{only=()=>true}={}){
 const game=load(now,1),old=load(before,1),differences=[];
 // The other commit can only play the fighters it has. A new fighter shows in the menu tables.
 const known=s=>(s.preview?[s.preview[0],s.preview[2]]:s.heroes).every(hero=>hero<old.roster.length);
 const all=scenarios(game.roster).filter(only),list=all.filter(known);
 let total=0;
 for(const scenario of list){
   const a=steps(before,scenario),b=steps(now,scenario);
   for(let step=1;;step++){
     const x=a.next(),y=b.next();
     if(x.done&&y.done)break;
     if(x.done||y.done){differences.push(scenario.name+': one fight ends at step '+step+' and the other goes on');break}
     total++;
     if(x.value!==y.value){differences.push(scenario.name+', step '+step+': '+difference(JSON.parse(x.value),JSON.parse(y.value)));break}
   }
 }
 const was=JSON.parse(JSON.stringify(old.tables())),is=JSON.parse(JSON.stringify(game.tables()));
 for(const table of Object.keys(is)){
   const found=difference(was[table],is[table],table);
   if(found)differences.push('Menu: '+found)
 }
 return {scenarios:list.length,skipped:all.length-list.length,steps:total,tables:Object.keys(is).length,differences}
}
module.exports={same};
if(require.main===module){
 const {values}=parseArgs({options:{base:{type:'string',default:'main'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log(help);process.exit()}
 const result=same(file=>gameSource(file,values.base),gameSource);
 const count=result.scenarios+' fights and previews, '+(result.skipped?result.skipped+' more with fighters that '+values.base+' does not have, ':'')+result.steps.toLocaleString('en-US')+' steps and '+result.tables+' menu tables';
 if(result.differences.length){
   console.log('Different from '+values.base+' in '+result.differences.length+' places ('+count+'):\n'+result.differences.join('\n'));
   process.exit(1)
 }
 console.log('Same as '+values.base+': '+count)
}
