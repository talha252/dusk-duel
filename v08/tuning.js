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
     score:[...g.score],end:g.players.map(p=>p.hp)})
 }
}
// Runs a saved fight under its own values. tick() ignores controls, so it fits wherever a duel does.
function openReplay(file){
 const pair=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite);
 const fighters=a=>pair(a)&&a[0]!==a[1]&&a.every(n=>Object.hasOwn(roster,n));
 if(file?.game!=='Dusk Duel'||!/^v[\d.]{1,12}$/.test(file.version)||!fighters(file.heroes)||![file.health,file.score,file.end].every(pair)||
   !Number.isInteger(file.ticks)||!Array.isArray(file.rows)||!file.rows.every(r=>Array.isArray(r)&&(r.length===9||r.length===8)&&r.every(Number.isFinite)&&(r[1]===0||r[1]===1)))
   throw Error('This is not a Dusk Duel replay.');
 tune(file.values);
 const {g,tick}=createDuel(file.heroes,file.builds),now=[STILL(),STILL()];
 let n=0,at=0;
 g.players.forEach((p,i)=>{p.hp=clamp(file.health[i],1,roster[p.hero].life)});
 return {g,file,speed:1,
   exact:()=>String([g.score,g.players.map(p=>p.hp)])===String([file.score,file.end]),
   tick(){
     if(n>=file.ticks&&(g.stage==='fight'||g.stage==='result'&&g.count<=STEP)){g.stage='over';return}
     if(g.stage==='fight'){
       n++;
       for(;file.rows[at]?.[0]===n;at++){
         const [,i,keys,x,z,skill,lag,hitToken,aim=0]=file.rows[at];
         now[i]={x,z,skill,lag,hitToken,aim};replayKeys.forEach((k,bit)=>{now[i][k]=!!(keys>>bit&1)})
       }
     }
     tick(now.map(a=>({...a,seen:g.t-(a.lag||0)*STEP})))
   }
 }
}
