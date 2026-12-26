// Tools for the test address and tools/lab.cjs. Players on the live address never reach them.
// Values to try out. Names are fighter.value or skill.value, for example talha.health or drift.damage.
const tunables=new Map();
roster.forEach((fighter,hero)=>{
 const add=(name,label,read,write,step=1,highest=1.5)=>{
   const base=read(),tidy=n=>Number((base+Math.round((n-base)/step)*step).toFixed(2));
   tunables.set(name,{name,hero,label,read,write,base,step,tidy,min:tidy(base/2),max:tidy(base*highest)})
 };
 const value=(of,key)=>[()=>of[key],n=>{of[key]=n}],who=fighter.name.toLowerCase().replaceAll(' ','');
 const {chain,counter}=moveTable[hero];
 add(who+'.health','Health',...value(fighter,'life'));
 add(who+'.speed','Speed in m/s',...value(fighter,'speed'),.1);
 add(who+'.strike','First strike',()=>chain[1].damage,n=>{chain[1].damage=counter.damage=n});
 add(who+'.arrow','Full draw',...value(fighter,'arrow'));
 add(who+'.draw','Seconds to draw',...value(fighter,'draw'),.05);
 for(const skill of fighter.skills){
   const own=fighter.made?who+skill.id:skill.id;
   if(skill.damage)add(own+'.damage','Damage',...value(skill,'damage'));
   else if(skill.id==='camp')add(own+'.healing','Healing',...value(skill,'amount'),10);
   else if(skill.id==='rollback')add(own+'.healing','Healing',...value(skill,'amount'));
   // The other player's browser refuses effects that last longer than usual.
   else if(['snare','promotion','afloat'].includes(skill.id))add(own+'.seconds','Seconds',...value(skill,'amount'),.1,1);
   else if(skill.amount)add(own+'.damage','Damage',...value(skill,'amount'));
   add(own+'.cooldown','Cooldown',...value(skill,'cd'),.5);
   add(own+'.stamina','Stamina',...value(skill,'cost'))
 }
});
// Sets the given values and puts every other one back to normal. Ignores unknown names and anything but numbers.
function tune(values){
 for(const t of tunables.values()){
   const n=values&&Object.hasOwn(values,t.name)?values[t.name]:t.base;
   t.write(Number.isFinite(n)?clamp(t.tidy(n),t.min,t.max):t.base)
 }
}
const changedValues=()=>Object.fromEntries([...tunables.values()].filter(t=>t.read()!==t.base).map(t=>[t.name,t.read()]));

// Replays. The same start and the same controls give the same fight, so a file holds nothing else and no names.
const replayKeys=['bow','guard','guardTap','atk','jump','dash','breaker','swap'];
// Pass this to createDuel() as watch. save() returns what openReplay() needs.
function recordFight(heroes,builds,seat=0){
 const rows=[],last=[];let ticks=0,health=heroes.map(h=>roster[h].life);
 return {
   // Survival starts with the health that is left.
   begin(g){health=g.players.map(p=>p.hp)},
   moves(inputs,t){
     ticks++;
     inputs.forEach((a,i)=>{
       const keys=replayKeys.reduce((n,k,bit)=>a[k]===true?n|1<<bit:n,0),lag=clamp(Math.round((t-a.seen)/STEP)-1||0,0,DEFENSE.patience);
       const row=[i,keys,a.x||0,a.z||0,a.skill??-1,lag,a.hitToken||0,a.aim||0],text=row.join();
       if(text!==last[i]){last[i]=text;rows.push([ticks,...row])}
     })
   },
   save:g=>({game:'Dusk Duel',version:gameVersion,heroes:[...heroes],builds,values:changedValues(),seat,health,ticks,rows,
     ...g.tour&&{tour:true},score:[...g.score],end:g.players.map(p=>p.hp)})
 }
}
// Runs a saved fight. tick() ignores controls, so it fits wherever a duel does.
// With other values than its own, a round may end earlier or later than it did. plan is then `rounds` of the real fight,
// so that every round starts with its own controls. If they run out before a knockout, more health wins, as when time is up.
function openReplay(file,{values=file?.values,plan=null,watch=null}={}){
 const pair=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);
 const fighters=a=>pair(a)&&a.every(n=>Object.hasOwn(roster,n));
 if(file?.game!=='Dusk Duel'||!/^v[\d.]{1,12}$/.test(file.version)||!fighters(file.heroes)||![file.health,file.score,file.end].every(pair)||
   !(Number.isInteger(file.ticks)&&file.ticks<=longestReplay)||!Array.isArray(file.rows)||!file.rows.every(r=>Array.isArray(r)&&(r.length===9||r.length===8)&&r.every(Number.isFinite)&&(r[1]===0||r[1]===1)))
   throw Error('This is not a Dusk Duel replay.');
 tune(values);
 const {g,tick}=createDuel(file.heroes,file.builds,watch),now=[STILL(),STILL()],rounds=[];
 if(file.tour===true){g.tour=true;g.stop=0}
 let n=0,at=0;
 g.players.forEach((p,i)=>{p.hp=clamp(file.health[i],1,roster[p.hero].life)});
 // What both fighters hold down in tick n of all fighting.
 const read=()=>{
   for(;file.rows[at]?.[0]<=n;at++){
     const [,i,keys,x,z,skill,lag,hitToken,aim=0]=file.rows[at];
     now[i]={x,z,skill,lag,hitToken,aim};replayKeys.forEach((k,bit)=>{now[i][k]=!!(keys>>bit&1)})
   }
 };
 // at counts every tick, also those between the rounds. rounds has the first and last tick of fighting in each round.
 return {g,file,now,rounds,at:0,speed:1,
   exact(){
     const left=g.players.map(p=>p.hp),fresh=g.players.map(p=>roster[p.hero].life);
     // A match that was left right after a round had already filled up the health for the next one.
     return String(g.score)===String(file.score)&&[left,fresh].some(hp=>String(hp)===String(file.end))
   },
   tick(){
     if(g.stage==='over')return;
     if(g.stage==='result'&&g.count<=STEP&&(plan?!plan[g.round]:n>=file.ticks)){g.stage='over';return}
     if(g.stage==='fight'){
       const recorded=plan?.[g.round-1];
       if(rounds.length<g.round){
         if(recorded){n=recorded.from;at=0;now.fill(STILL());read()}
         rounds.push({from:n,to:n,done:false,cut:false})
       }
       const round=rounds.at(-1);
       if(n>=(recorded?recorded.to:file.ticks)){
         if(!recorded?.done){g.stage='over';return}
         round.cut=true;g.clock=0;now.fill(STILL())
       }else{n++;read()}
       round.to=n
     }
     this.at++;
     tick(now.map(a=>({...a,seen:g.t-(a.lag||0)*STEP})));
     if(g.stage==='result')rounds.at(-1).done=true
   }
 }
}
const longestReplay=1e5; // Ticks of fighting, about 22 full rounds. The file may come from anywhere.

// Runs a whole replay at once, in about ten milliseconds, and notes what the player of replays shows. Every `at` is
// the tick after which something is true, so running a replay to that tick shows it.
function studyReplay(file,options={}){
 const samples=[],log=[],rounds=[];
 let last=0,before=[],fighting=0;
 const run=openReplay(file,{...options,watch:{damage(target,move,amount,t,burn){
   note('hit',1-target,{text:names[1-target].get(move)||move||'Hit',amount,burn,left:g.players[target].hp})
 }}}),{g}=run,names=file.heroes.map(moveNames);
 function note(kind,i,more){log.push({at:run.at,round:g.round,seconds:(run.at-fighting)*STEP,kind,i,...more})}
 while(g.stage!=='over'){
   const was=g.stage;
   run.tick();
   if(was!=='fight'&&g.stage==='fight'){fighting=run.at;rounds.push({at:run.at,seconds:0,winner:-1,hp:null})}
   for(const f of g.fx)if(f.id>last){last=f.id;if(replayWords[f.type])note('defense',f.i,{text:replayWords[f.type]})}
   if(was==='fight')g.players.forEach((p,i)=>{
     const move=p.action==='shoot'?'bow':moveSpec(p)?.id,step=(move||p.action)+p.combo;
     if(step!==before[i]&&(move||p.action==='dash'||p.action==='guard'))note('move',i,{text:move?names[i].get(move)||move:p.action==='dash'?'Dodge':'Guard'});
     before[i]=step
   });
   if(was==='fight'&&g.stage!=='fight')Object.assign(rounds.at(-1),{seconds:(run.at-fighting)*STEP,winner:g.stage==='result'?g.winner:-1,hp:g.players.map(p=>p.hp)});
   samples[run.at]=g.players.flatMap(p=>[p.hp,p.sp])
 }
 samples[0]=samples[1]||[0,0,0,0];
 rounds.forEach((r,k)=>Object.assign(r,run.rounds[k]));
 return {run,file,samples,log,rounds,total:run.at,score:[...g.score],exact:run.exact()}
}
// Events of the engine that the log of a replay names.
const replayWords={block:'Blocked',parry:'Parried',break:'Guard broken',perfect:'Perfect dodge',breaker:'Combo break',feint:'Feint',whiff:'Missed',
 counter:'Counter',reflect:'Reflected an arrow',snare:'Snared',stuck:'Stuck',jump:'Jump'};
