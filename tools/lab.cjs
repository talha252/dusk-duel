'use strict';
// Rates every matchup with different kinds of players, and compares a change with today's rules.
// The game itself never loads this file.
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events'),{createHash}=require('node:crypto');
const {availableParallelism}=require('node:os'),{parseArgs}=require('node:util');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {players,styles}=require('./players.cjs');
const help=`Rate every matchup of Dusk Duel with computer players.

  node tools/lab.cjs                          today's rules
  node tools/lab.cjs --try drift.damage=16    today's rules against a change. Commas separate several values
  node tools/lab.cjs --base main              the files as they are now against another commit, from v0.9.2 on
  node tools/lab.cjs --only talha,ahmet       only these fighters. Two of them also get their damage per move
  node tools/lab.cjs --exploit talha,ahmet    search for a tactic that beats a strong player, then for an answer to it

  --players computer,strong    kinds of players: computer, ${Object.keys(styles).join(', ')}
  --matches 100                matches for each matchup and kind of player
  --learn 1000                 matches for each fighter in one turn of learning
  --replay fight.json          with two fighters: save one fight, to watch in the test tools
  --seed 1                     other luck
  --report file.json           include the reverse seat order and save damage, stun and duration by matchup
  --jobs 2                     cap parallel workers on a shared machine

At first the players have to learn the rules. That takes some minutes, and the next run finds them in tmp/lab.
Two groups learn separately. A matchup only counts as uneven if both agree.`;
const root=path.join(__dirname,'..'),groups=[0,1];
const turns=[5,3],latest=3; // turns of learning for today's rules and for a change. A strong player is one of its latest states.
const read=commit=>['engine.js','modes.js','tuning.js'].map(file=>require('./source.cjs')(file,commit));
function load({source,values}){
 const names='roster,skillById,moveSpec,moveNames,unavailable,skillCost,mobility,canBreak,canFeint,createDuel,tunables,tune,recordFight';
 const version=fs.readFileSync(path.join(root,'tools/pack.py'),'utf8').match(/version = '(v[\d.]+)'/)[1];
 const game=Function('gameVersion',source.join('\n;')+';return {'+names+'}')(version);
 game.tune(values);
 return {version,...game,...players(game)}
}

if(!isMainThread){
 const games=workerData.map(load),{cells,roster}=games[0],pick=list=>list[Math.floor(Math.random()*list.length)];
 const state=(rules,group,turn,hero)=>new Float32Array(workerData[rules].memory,4*cells*(hero+roster.length*(turn+turns[rules]*group)),cells);
 const states=(rules,group,hero,to=turns[rules])=>Array.from({length:Math.min(to,turns[rules])},(_,turn)=>state(rules,group,turn,hero));
 const strong=({rules,group},hero)=>games[rules].player(pick(states(rules,group,hero).slice(-latest)),styles.strong);
 // Plays matches between two seats and adds up rounds and the damage of every move.
 function rate({rules,matches,save},pair,seats){
   const {fight,recordFight}=games[rules],sum={won:[0,0],damage:[{},{}],ticks:0,rounds:0,stun:[0,0]};
   for(let n=0;n<matches;n++){
     const film=save&&!sum.replay&&recordFight(pair,[]);
     const g=fight(pair,seats(),{moves:film?.moves,
       sample(g){sum.ticks++;for(let i=0;i<2;i++)if(g.players[i].action==='stun')sum.stun[i]++},
       damage(target,move,amount){const d=sum.damage[1-target];d[move]=(d[move]||0)+amount}});
     sum.rounds+=g.round;
     g.score.forEach((score,i)=>{sum.won[i]+=score});
     if(film&&g.score[0]===2)sum.replay=film.save(g)
   }
   return sum
 }
 const work={
   // Everyone learns against all earlier states of everyone else, now and then against the computer inside the game.
   learn({rules,group,turn,hero,matches,rests}){
     const slot=state(rules,group,turn,hero);
     if(rests)return void slot.set(state(0,group,turns[0]-1,hero));
     const {train,player}=games[rules],others=roster.map((_,i)=>i).filter(i=>i!==hero);
     const known=who=>[...rules?states(0,group,who).slice(-latest):[],...states(rules,group,who,turn)],mine=known(hero);
     const rival=()=>{
       const who=pick(others),list=known(who);
       return [who,list.length&&Math.random()>.12?player(Math.random()<.4?list.at(-1):pick(list),styles.strong):null]
     };
     slot.set(train(mine.at(-1)||new Float32Array(cells),hero,rival,mine.length?matches:2*matches))
   },
   rate(job){
     const {rules,group,style,pair}=job,seat=hero=>style==='computer'?null:games[rules].player(pick(states(rules,group,hero).slice(-latest)),styles[style]);
     return rate(job,pair,()=>pair.map(seat))
   },
   exploit(job){
     const {rules,group,pair:[a,b],learn}=job,{train,player}=games[rules],use=memory=>player(memory,styles.strong);
     const tactic=train(states(rules,group,a).at(-1),a,()=>[b,strong(job,b)],2*learn);
     const answer=train(states(rules,group,b).at(-1),b,()=>[a,use(tactic)],2*learn);
     return [rate(job,[a,b],()=>[use(tactic),strong(job,b)]),rate(job,[b,a],()=>[use(answer),use(tactic)])]
   }
 };
 parentPort.on('message',job=>{
   // The same job always has the same luck, on every computer.
   let n=job.seed*1e6+job.luck;Math.random=()=>{n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
   parentPort.postMessage(work[job.kind](job))
 })
}

// Reads the command line. Returns the rules to compare, today's first, and who fights whom.
function choices(){
 const text={type:'string'},{values:o}=parseArgs({options:{try:text,base:text,only:text,exploit:text,replay:text,report:text,jobs:text,help:{type:'boolean',short:'h'},
   players:{...text,default:['computer',...Object.keys(styles)].join()},matches:{...text,default:'100'},learn:{...text,default:'1000'},seed:{...text,default:'1'}}});
 if(o.help)return null;
 const list=text=>(text||'').split(',').filter(Boolean);
 const [matches,learn,seed]=[o.matches,o.learn,o.seed].map(Number),kinds=list(o.players);
 if(![matches,learn,seed].every(n=>Number.isInteger(n)&&n>0))throw Error('Use whole numbers for matches, learn and seed');
 if(!kinds.length||kinds.some(kind=>kind!=='computer'&&!Object.hasOwn(styles,kind)))throw Error('Kinds of players: computer, '+Object.keys(styles).join(', '));
 const now=read(),game=load({source:now}),{roster,tunables}=game;
 const fighter=name=>{
   const n=roster.findIndex(r=>r.name.toLowerCase().replaceAll(' ','').startsWith(name.toLowerCase()));
   if(n<0)throw Error('Fighters: '+roster.map(r=>r.name).join(', '));
   return n
 };
 const values=Object.fromEntries(list(o.try).map(pair=>{
   const [name,value]=pair.split('='),t=tunables.get(name);
   if(!t)throw Error('Values: '+[...tunables.keys()].join(', '));
   if(!(+value>=t.min&&+value<=t.max))throw Error(name+' is '+t.base+' and goes from '+t.min+' to '+t.max);
   return [name,+value]
 }));
 const rules=[{source:read(o.base),values:{}}];
 if(o.try||o.base)rules.push({source:now,values});
 const chosen=list(o.exploit&&o.exploit!=='all'?o.exploit:o.only).map(fighter);
 const pairs=roster.flatMap((_,a)=>roster.slice(a+1).map((_,k)=>[a,a+1+k]))
   .filter(pair=>!chosen.length||(chosen.length>1?pair.every(i=>chosen.includes(i)):pair.includes(chosen[0])));
 if(!pairs.length||o.replay&&pairs.length>1)throw Error('Choose two different fighters');
 const jobs=o.jobs===undefined?availableParallelism():Number(o.jobs);
 if(!Number.isInteger(jobs)||jobs<1)throw Error('Use a positive integer for jobs');
 return {...o,jobs,matches,learn,seed,kinds,rules,pairs,game}
}
// Starts the workers. run() hands out the jobs in order and returns the results in the same order.
function hire(rules,seed,jobs){
 const workers=Array.from({length:Math.min(availableParallelism(),jobs)},()=>new Worker(__filename,{workerData:rules}));
 const progress=text=>process.stderr.isTTY&&process.stderr.write('\r\x1b[K'+text);
 return {
   async run(jobs,doing){
     const results=[];let next=0;
     await Promise.all(workers.map(async worker=>{
       while(next<jobs.length){
         const n=next++;
         progress(doing+' '+n+'/'+jobs.length);
         worker.postMessage({luck:n,...jobs[n],seed});
         [results[n]]=await once(worker,'message')
       }
     }));
     progress('');
     return results
   },
   dismiss:()=>workers.forEach(worker=>worker.terminate())
 }
}
// Fills the memory of all players, from an earlier run if there is one.
async function learnRules({rules,pairs,learn,seed,game:{roster}},run){
 let name=fs.readFileSync(path.join(__dirname,'players.cjs'),'utf8')+[learn,seed,turns];
 for(const [k,{source,values,memory}] of rules.entries()){
   // Only the fighters in question get used to a change.
   const rests=roster.map((_,hero)=>k>0&&!pairs.some(pair=>pair.includes(hero)));
   name=createHash('sha256').update(name+source[0]+JSON.stringify(values)+rests).digest('hex').slice(0,16);
   const file=path.join(root,'tmp/lab',name+'.bin'),bytes=new Uint8Array(memory);
   if(fs.existsSync(file)&&fs.statSync(file).size===bytes.length){bytes.set(fs.readFileSync(file));continue}
   for(let turn=0;turn<turns[k];turn++)
     await run(groups.flatMap(group=>roster.map((_,hero)=>({kind:'learn',rules:k,group,turn,hero,matches:learn,rests:rests[hero]}))),'Learning the rules, turn '+(turn+1)+' of '+turns[k]);
   fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes)
 }
}

const percent=({won:[a,b]})=>100*a/(a+b),mean=list=>list.reduce((x,y)=>x+y,0)/list.length,short=n=>String(Math.round(n));
const table=rows=>rows.map(row=>row.map((cell,n)=>n?String(cell).padStart(11):String(cell).padEnd(24)).join('')).join('\n');
// The four moves that did most, with their damage per round.
const topMoves=({moveNames},hero,{won},damage)=>Object.entries(damage).sort((x,y)=>y[1]-x[1]).slice(0,4).filter(([,n])=>n>=won[0]+won[1])
 .map(([move,n])=>(moveNames(hero).get(move)||move)+' '+short(n/(won[0]+won[1]))).join(', ');
function keep(file,fight,name){
 if(!fight)return console.log('\nNo fight to save, because '+name+' never won');
 fs.writeFileSync(file,JSON.stringify(fight));console.log('\nSaved a fight in '+file)
}
async function searchTactics({rules,pairs,learn,matches,replay,game},run){
 const {roster,version}=game,both=pairs.flatMap(([a,b])=>[[a,b],[b,a]]);
 const results=await run(both.flatMap(pair=>groups.map(group=>({kind:'exploit',rules:rules.length-1,group,pair,learn,matches,save:!!replay}))),'Searching');
 console.log('Dusk Duel '+version+' · a tactic against a strong player, and the answer to it · rounds won in percent and damage per round\n');
 both.forEach(([a,b],n)=>{
   const found=groups.map(group=>results[n*groups.length+group]);
   console.log(roster[a].name+' against '+roster[b].name);
   for(const [tactic,answer] of found){
     console.log('  '+short(percent(tactic))+'% with '+topMoves(game,a,tactic,tactic.damage[0]));
     console.log('     answer '+short(percent(answer))+'% with '+topMoves(game,b,answer,answer.damage[0])+(percent(tactic)>=65&&percent(answer)<50?'  ← no good answer':''))
   }
   if(!n&&replay)keep(replay,found[0][0].replay,roster[a].name)
 })
}
async function rateMatchups({rules,pairs,kinds,matches,replay,base,game,report,seed,learn},run){
 const {roster,version}=game,last=rules.length-1,heroes=roster.map((_,i)=>i).filter(i=>pairs.some(pair=>pair.includes(i)));
 const jobs=rules.flatMap((_,k)=>kinds.flatMap(style=>pairs.flatMap(pair=>groups.map(group=>({kind:'rate',rules:k,style,pair,group,matches:Math.ceil(matches/2),save:!!replay})))));
 // A change fights with the same luck as today's rules, so a difference comes from the change.
 const results=await run(jobs.map((job,n)=>({...job,luck:n%(jobs.length/rules.length)})),'Fighting');
 if(report){
   const reversed=await run(jobs.map((job,n)=>({...job,save:false,pair:job.pair.slice().reverse(),luck:n%(jobs.length/rules.length)})),'Switching seats');
   const rows=jobs.flatMap(({rules,style,pair,group,matches},n)=>[results[n],reversed[n]].map(({won,damage,ticks,rounds,stun},i)=>({
     rules,style,group,matches,pair:(i?pair.slice().reverse():pair).map(j=>roster[j].name),won,rounds,ticks,stun,damage
   })));
   fs.writeFileSync(report,JSON.stringify({version,seed,learn,tickRate:60,base,values:rules.map(r=>r.values),rows}));
   console.log('Wrote '+rows.length+' ordered matchup samples to '+report+' (table below shows the original order).')
 }
 const result=(k,kind,n,group)=>results[((k*kinds.length+kind)*pairs.length+n)*groups.length+group];
 // Rounds won by the first fighter of matchup n, once for each group.
 const shares=(k,kind,n)=>groups.map(group=>percent(result(k,kind,n,group)));
 const overall=(k,kind,hero)=>mean(pairs.flatMap((pair,n)=>pair.includes(hero)?[Math.abs(mean(shares(k,kind,n))-(pair[0]===hero?0:100))]:[]));
 const change=list=>list.map(short).filter((n,i,l)=>!i||n!==l[0]).join('→');

 console.log('Dusk Duel '+version+' · '+pairs.length+' matchup'+(pairs.length>1?'s':'')+' with '+matches+' matches each · rounds won in percent, 50 is fair');
 if(last)console.log((base||'Today')+' → '+(Object.entries(rules[last].values).map(v=>v.join(' ')).join(', ')||'the files as they are now'));
 console.log('\n'+table([['',...kinds],...heroes.map(hero=>[roster[hero].name,...kinds.map((_,kind)=>change(rules.map((_,k)=>overall(k,kind,hero))))])]));

 // One row for each matchup, seen from the fighter who wins it more often.
 const rows=pairs.map(([a,b],n)=>{
   const all=rules.map((_,k)=>kinds.map((_,kind)=>shares(k,kind,n))),averages=all.map(list=>mean(list.flat()));
   const flip=averages[last]<50,side=v=>flip?100-v:v;
   return {
     uneven:all[last].filter(list=>list.every(v=>side(v)>=60)&&side(mean(list))>=65).length,
     moved:Math.abs(averages[last]-averages[0]),
     row:[roster[flip?b:a].name+' > '+roster[flip?a:b].name,...kinds.map((_,kind)=>change(all.map(list=>side(mean(list[kind])))))]
   }
 });
 const show=(title,list)=>list.length&&console.log('\n'+title+'\n'+table(list.map(r=>r.row)));
 show('Uneven for most kinds of players',rows.filter(r=>r.uneven>kinds.length/2).sort((x,y)=>y.uneven-x.uneven));
 show('Changed most',rows.filter(r=>r.moved>=5).sort((x,y)=>y.moved-x.moved).slice(0,10));
 if(pairs.length===1){
   console.log('\nDamage per round');
   rules.forEach((_,k)=>kinds.forEach((kind,s)=>pairs[0].forEach((hero,i)=>{
     const r=result(k,s,0,0);
     console.log((i?'':(k?'after, ':'')+kind).padEnd(18)+roster[hero].name.padEnd(13)+topMoves(game,hero,r,r.damage[i]))
   })));
   if(replay)keep(replay,results.at(-1).replay,roster[pairs[0][0]].name)
 }
 const luck=98/Math.sqrt(groups.length*mean(results.map(({won:[a,b]})=>a+b)));
 console.log('\nLuck alone can move a matchup by '+short(luck)+' points'+
   (pairs.length>1?' and a fighter by '+short(luck/Math.sqrt(2*pairs.length/heroes.length)):'')+'. More matches help.')
}
async function main(){
 const o=choices();
 if(!o)return console.log(help);
 for(const [k,r] of o.rules.entries())r.memory=new SharedArrayBuffer(4*o.game.cells*o.game.roster.length*turns[k]*groups.length);
 const {run,dismiss}=hire(o.rules,o.seed,o.jobs);
 if(o.exploit||o.kinds.some(kind=>kind!=='computer'))await learnRules(o,run);
 await (o.exploit?searchTactics:rateMatchups)(o,run);
 dismiss()
}

if(isMainThread)main().catch(e=>{console.error(e.message);process.exit(1)});
