'use strict';
// Rates every matchup with different kinds of players, and compares a change with today's rules.
// The game itself never loads this file.
const fs=require('node:fs'),path=require('node:path'),{once}=require('node:events'),{createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process'),{availableParallelism}=require('node:os'),{parseArgs}=require('node:util');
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

At first the players have to learn the rules. That takes some minutes, and the next run finds them in tmp/lab.
Two groups learn separately. A matchup only counts as uneven if both agree.`;
const root=path.join(__dirname,'..'),groups=[0,1];
const turns=[5,3],latest=3; // turns of learning for today's rules and for a change. A strong player is one of its latest states.
const read=commit=>['engine','modes','tuning'].map(name=>'v08/'+name+'.js').map(file=>
 commit?execFileSync('git',['show',commit+':'+file],{cwd:root,encoding:'utf8'}):fs.readFileSync(path.join(root,file),'utf8'));
function load({source,values}){
 const names='roster,skillById,moveSpec,moveNames,unavailable,skillCost,mobility,canBreak,canFeint,createDuel,tunables,tune,recordFight';
 const version=fs.readFileSync(path.join(root,'v08/pack.py'),'utf8').match(/version = '(v[\d.]+)'/)[1];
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
   const {fight,recordFight}=games[rules],sum={won:[0,0],damage:[{},{}]};
   for(let n=0;n<matches;n++){
     const film=save&&!sum.replay&&recordFight(pair,[]);
     const g=fight(pair,seats(),{moves:film?.moves,damage(target,move,amount){const d=sum.damage[1-target];d[move]=(d[move]||0)+amount}});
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
}else main().catch(e=>{console.error(e.message);process.exit(1)});

async function main(){
 const text={type:'string'},{values:o}=parseArgs({options:{try:text,base:text,only:text,exploit:text,replay:text,help:{type:'boolean',short:'h'},
   players:{...text,default:['computer',...Object.keys(styles)].join()},matches:{...text,default:'100'},learn:{...text,default:'1000'},seed:{...text,default:'1'}}});
 if(o.help)return console.log(help);
 const [matches,learn,seed]=[o.matches,o.learn,o.seed].map(Number),kinds=o.players.split(',');
 if(![matches,learn,seed].every(n=>Number.isInteger(n)&&n>0))throw Error('Use whole numbers for matches, learn and seed');
 for(const kind of kinds)if(kind!=='computer'&&!styles[kind])throw Error('Kinds of players: computer, '+Object.keys(styles).join(', '));
 const rules=[{source:read(o.base),values:{}}],now=read();
 const {roster,tunables,moveNames,cells,version}=load({source:now});
 const find=name=>{const n=roster.findIndex(r=>r.name.toLowerCase().replaceAll(' ','').startsWith(name.toLowerCase()));if(n<0)throw Error('Fighters: '+roster.map(r=>r.name).join(', '));return n};
 if(o.try||o.base){
   const values=Object.fromEntries((o.try||'').split(',').filter(Boolean).map(pair=>{
     const [name,value]=pair.split('='),t=tunables.get(name);
     if(!t)throw Error('Values: '+[...tunables.keys()].join(', '));
     if(!(+value>=t.min&&+value<=t.max))throw Error(name+' is '+t.base+' and goes from '+t.min+' to '+t.max);
     return [name,+value]
   }));
   rules.push({source:now,values})
 }
 const chosen=(o.exploit&&o.exploit!=='all'?o.exploit:o.only)?.split(',').map(find);
 const all=roster.flatMap((_,a)=>roster.slice(a+1).map((_,k)=>[a,a+1+k]));
 const pairs=chosen?all.filter(pair=>chosen.length>1?pair.every(i=>chosen.includes(i)):pair.includes(chosen[0])):all;
 if(!pairs.length||o.replay&&pairs.length>1)throw Error('Choose two different fighters');
 for(const [k,r] of rules.entries())r.memory=new SharedArrayBuffer(4*cells*roster.length*turns[k]*groups.length);
 const workers=Array.from({length:availableParallelism()},()=>new Worker(__filename,{workerData:rules}));
 // Hands out the jobs in order and returns the results in the same order.
 async function run(jobs,doing){
   const results=[];let next=0;
   await Promise.all(workers.map(async worker=>{
     while(next<jobs.length){
       const n=next++;
       if(process.stderr.isTTY)process.stderr.write('\r\x1b[K'+doing+' '+n+'/'+jobs.length);
       worker.postMessage({luck:n,...jobs[n],seed});
       [results[n]]=await once(worker,'message')
     }
   }));
   if(process.stderr.isTTY)process.stderr.write('\r\x1b[K');
   return results
 }
 if(o.exploit||kinds.some(kind=>kind!=='computer')){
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
 const moves=(hero,{won,damage:[d]})=>Object.entries(d).sort((x,y)=>y[1]-x[1]).slice(0,4).filter(([,n])=>n>=won[0]+won[1])
   .map(([move,n])=>(moveNames(hero).get(move)||move)+' '+short(n/(won[0]+won[1]))).join(', ');
 const table=rows=>rows.map(row=>row.map((cell,n)=>n?String(cell).padStart(11):String(cell).padEnd(24)).join('')).join('\n');
 const film=replay=>{if(!replay)return console.log('\nNo fight to save, because '+roster[pairs[0][0]].name+' never won');fs.writeFileSync(o.replay,JSON.stringify(replay));console.log('\nSaved a fight in '+o.replay)};
 if(o.exploit){
   const both=pairs.flatMap(([a,b])=>[[a,b],[b,a]]);
   const results=await run(both.flatMap(pair=>groups.map(group=>({kind:'exploit',rules:rules.length-1,group,pair,learn,matches,save:!!o.replay}))),'Searching');
   console.log('Dusk Duel '+version+' · a tactic against a strong player, and the answer to it · rounds won in percent and damage per round\n');
   both.forEach(([a,b],n)=>{
     const found=groups.map(group=>results[n*groups.length+group]),answered=Math.min(...found.map(([,answer])=>percent(answer)))>=50;
     console.log(roster[a].name+' against '+roster[b].name+(answered?'':'  ← no good answer found'));
     for(const [tactic,answer] of found)console.log('  '+short(percent(tactic))+'% with '+moves(a,tactic)+'\n     answer '+short(percent(answer))+'% with '+moves(b,answer));
     if(!n&&o.replay)film(found[0][0].replay)
   })
 }else{
   const jobs=rules.flatMap((_,k)=>kinds.flatMap(style=>pairs.flatMap(pair=>groups.map(group=>({kind:'rate',rules:k,style,pair,group,matches:Math.ceil(matches/2),save:!!o.replay})))));
   // A change fights with the same luck as today's rules, so a difference comes from the change.
   const results=await run(jobs.map((job,n)=>({...job,luck:n%(jobs.length/rules.length)})),'Fighting'),shares=(k,kind,n)=>groups.map(group=>percent(results[((k*kinds.length+kind)*pairs.length+n)*groups.length+group]));
   const change=list=>list.map(short).filter((n,i,l)=>!i||n!==l[0]).join('→');
   const overall=(k,kind,hero)=>mean(pairs.flatMap((pair,n)=>pair.includes(hero)?[Math.abs(mean(shares(k,kind,n))-(pair[0]===hero?0:100))]:[]));
   console.log('Dusk Duel '+version+' · '+pairs.length+' matchups with '+matches+' matches each · rounds won in percent, 50 is fair'+
     (rules[1]?'\n'+(o.base||'Today')+' → '+(Object.entries(rules[1].values).map(v=>v.join(' ')).join(', ')||'the files as they are now'):'')+'\n');
   console.log(table([['',...kinds],...roster.map((r,hero)=>[r.name,...kinds.map((_,kind)=>change(rules.map((_,k)=>overall(k,kind,hero))))]).filter((_,hero)=>pairs.some(pair=>pair.includes(hero)))]));
   const rows=pairs.map(([a,b],n)=>{
     const now=kinds.map((_,kind)=>shares(rules.length-1,kind,n)),before=kinds.map((_,kind)=>shares(0,kind,n)),flip=mean(now.flat())<50,side=v=>flip?100-v:v;
     const uneven=now.filter(list=>list.every(v=>side(v)>=60)&&side(mean(list))>=65).length;
     return {uneven,moved:Math.abs(mean(now.flat())-mean(before.flat())),row:[roster[flip?b:a].name+' > '+roster[flip?a:b].name,...now.map((list,kind)=>change(rules[1]?[side(mean(before[kind])),side(mean(list))]:[side(mean(list))]))]}
   });
   const show=(title,list)=>list.length&&console.log('\n'+title+'\n'+table(list.map(r=>r.row)));
   show('Uneven for most kinds of players',rows.filter(r=>r.uneven>kinds.length/2).sort((x,y)=>y.uneven-x.uneven));
   if(rules[1])show('Changed most',rows.filter(r=>r.moved>=5).sort((x,y)=>y.moved-x.moved).slice(0,10));
   if(pairs.length===1){
     console.log('\nDamage per round');
     rules.forEach((_,k)=>kinds.forEach((kind,s)=>pairs[0].forEach((hero,i)=>{
       const {won,damage}=results[(k*kinds.length+s)*groups.length];
       console.log((i?'':(k?'after, ':'')+kind).padEnd(18)+roster[hero].name.padEnd(13)+moves(hero,{won,damage:[damage[i]]}))
     })));
     if(o.replay)film(results.at(-1).replay)
   }
   const luck=98/Math.sqrt(groups.length*mean(results.map(({won:[a,b]})=>a+b)));
   console.log('\nLuck alone can move a matchup by '+short(luck)+' points'+(pairs.length>1?' and a fighter by '+short(luck/Math.sqrt(2*pairs.length/roster.filter((_,i)=>pairs.some(pair=>pair.includes(i))).length)):'')+'. More matches help.')
 }
 workers.forEach(worker=>worker.terminate())
}
