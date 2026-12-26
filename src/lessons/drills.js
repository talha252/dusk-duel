// Lessons own an isolated duel. All player actions, contacts and cooldowns run
// through the same engine as a live match, even during slow playback.
const drillList=(()=>{
 const list=[];
 function basic(id,hero,rival,range,keys,touch,title,tip,go=0,timed=false){
   list.push({id,hero,rival,range,keys,touch,title,tip,go,timed,group:'basics'})
 }
 basic('move',0,2,6,'W','Stick ↑','Close the gap',
   'Walk forward until you are within 3 m. You always face your rival.');
 basic('strike',0,2,2.3,'J','Strike','First strike',
   'Tap Strike once at close range. Your blade follows the direction you face at the start.');
 basic('bow',1,0,7,'K','Bow','Full draw',
   'Hold Bow until fully drawn, then release. Quick shots do much less damage. Drag sideways while you hold to shoot ahead of a runner.');
 basic('combo',0,2,2.3,'J ×2','Strike ×2','Two-hit combo',
   'Tap Strike, release, then tap again as the first hit lands. Holding it gives only one swing.');
 basic('guard',0,2,2.3,'F','Guard','Hold your guard',
   'Hold Guard before Ren swings. Block the cut, then let go to recover stamina.',45);
 basic('dodge',0,3,4,'Shift','Dodge','Escape Deadline',
   typeof DODGE==='undefined'?'When Merve marks the floor, dodge out of the circle. With no direction held, you dodge backward.':
   'Dodge out of the circle. Stand still to roll back. Each dodge costs one of three charges. One returns every 3 seconds.',111);
 basic('jump',0,4,3.2,'Space','Jump','Jump the shockwave',
   'Watch Talha rise. Jump just after he does so you are in the air when Bass Drop lands.',96);
 basic('parry',0,4,4,'F','Guard','Parry Drift',
   'Wait through the turn. Press and hold Guard just before the cut. An early guard loses to Drift.',111,true);
 basic('feint',0,2,2.3,'J → F','Strike → Guard','Feint',
   'Tap Strike, then press Guard within 0.2 s to cancel the first swing. Start with Guard released.',0,true);
 basic('counter',0,2,1.7,'W + Shift → J','Stick ↑ + Dodge → Strike','Perfect dodge',
   'Hold forward. Dodge just before contact to regain 12 stamina, then strike while Counter is lit.',100,true);
 basic('buffer',0,2,2.3,'Shift','Dodge','Queue a dodge',
   'Take the first hit. Tap Dodge during the last 0.15 s of stun to escape Ren’s second cut.',109,true);
 basic('breaker',0,2,2.3,'F + Shift','Guard + Dodge','Combo breaker',
   'Take a hit, then press both together while stunned. This costs 50 stamina and recharges in 12 s.',109,true);

 // Skill ids serve as stable keys for saved progress. The optional second
 // value is the first tick of the action cue. The third starts slow practice.
 const coaching={
   mirror:['Activate as Yura draws. Reflect her arrow back into her.',45],
   flash:['Start outside sword range. Dash straight in and land the cut.'],
   cleave:['Use the overhead blow to break a held guard.'],
   fan:['Fire three arrows in a spread. Land at least one.'],
   recoil:['Use one skill to leap back and hit the rival from the air.'],
   snare:['Set the trap just ahead of you. It arms in 0.38 s and holds the rival for 1.6 s.'],
   fangs:['Stay close enough for both sickles to hit. One press delivers both cuts.'],
   veil:['Slip sideways in the smoke as Kaien starts his swing.',80,true],
   dance:['Spin at close range. Keep your rival inside the sweep for all three hits.'],
   quarters:['Fire once to launch four shots. All fly where you aimed at the start. Land all four.'],
   promotion:['Take the crown, then strike within four seconds for 20% more damage.'],
   deadline:['Mark the ground under your rival. Catch them in the blast after 1.2 s.'],
   drift:['Circle around a held guard. A late parry would stop you.'],
   rollback:['Take the hit. After stun, rewind two seconds to recover up to 20 HP.',120],
   bass:['Land the shockwave while your rival is on the ground. They could jump over it.'],
   calm:['Enter the stance before the hit. Strike as soon as you deflect the blade.',60,true],
   ahead:['Vanish and strike from behind. Start within 7.5 m to cross behind your rival.'],
   ideas:['Cut from three angles in one move. Land all three hits.'],
   ember:['Shoot the burning arrow at your rival. Let the flames bite twice.'],
   camp:['Light the fire while your rival is far away. Stay beside it until it has healed you three times.'],
   zip:['Hook your rival from a distance and land the kick. They could still block it or step aside.'],
   wave:['Send the wave straight at your rival. They could jump over it or step aside.'],
   afloat:['Cast it before Kaien’s swing lands. You stay on your feet, so strike straight back.',60,true],
   riptide:['Drag your rival in, then strike as they reach your trident.'],
   called:['Start it before the hit. Strike as soon as you turn the blade aside.',60,true],
   nap:['Lie down while your rival is far away. Sleep through all four breaths.'],
   sauce:['Sweep through the held guard. Your rival sticks to the spot.'],
   crescendo:['Stay close. One press plays all three cuts, each harder than the last.'],
   note:['Fake first, then cut past the held guard. A late parry would stop you.'],
   encore:['Play Crescendo, then Encore while it recharges. Land all three cuts of the repeat.'],
   deal:['Stand firm just before the swing. You take half, and Kaien pays the full price.',60,true],
   horon:['Dance into your rival and land all three stamps. They could jump over them.'],
   proper:['Break the held guard with the first cut. If you miss, a second one follows by itself.']
 };
 roster.forEach((fighter,hero)=>{
   const rival=hero?0:1;
   fighter.skills.forEach(({id,name,range},slot)=>{
     const [tip,go=0,timed=false]=coaching[id];
     const follow=['promotion','calm','called','afloat','riptide'].includes(id);
     const startRange={promotion:2.4,rollback:2.6}[id]??range;
     // A fighter from the admin panel shares skills with others, but each has a lesson of their own.
     list.push({id:fighter.made?id+'-'+hero:id,move:id,group:'fighter',hero,rival,slot,range:startRange,go,timed,
       title:name,tip,keys:id==='encore'?'Q → R':'QER'[slot]+(follow?' → J':''),touch:id==='encore'?'Crescendo → Encore':name+(follow?' → Strike':'')})
   });
   const ending=[
     'Bring the blade down from above.',
     'Leap back and hit with the arrow.',
     'Land both crossing cuts.'
   ][fighter.style];
   list.push({id:'finisher-'+hero,group:'fighter',hero,rival,slot:3,range:2.3,keys:'J ×3',touch:'Strike ×3',
     title:fighter.finisher,tip:'Tap Strike three times, once per cue. '+ending})
 });
 return list
})();

// The first lesson plays three of these drills in a row. Its last step asks for a strike
// after the parry, so it brings its own words. Each step still counts as its drill.
const firstSteps=[
 {id:'strike'},
 {id:'guard'},
 {id:'parry',riposte:true,title:'Parry and counter',keys:'F → J',touch:'Guard → Strike',
  tip:'A late Guard parries. Wait through the turn, press Guard just before the cut. Then let go of Guard and strike while Talha is stunned.'}
].map(step=>({...step,index:drillList.findIndex(d=>d.id===step.id)}));

// Inputs are indexed from zero. Replays and tests use this same learner,
// without setting positions or forcing any action once the duel has begun.
function drillExample(index,t,riposte=false){
 const {id:key,move:id=key,slot}=drillList[index],a=STILL();
 switch(id){
   case 'move':a.z=+(t>=20);break;
   case 'strike':a.atk=t===20;break;
   case 'bow':a.bow=t>=20&&t<80;break;
   case 'combo':a.atk=t===20||t===39;break;
   case 'guard':a.guard=t>=60;a.guardTap=t===60;break;
   case 'dodge':a.dash=t===126;break;
   case 'jump':a.jump=t===112;break;
   case 'parry':a.guard=t>=115&&!(riposte&&t>=135);a.guardTap=t===115;a.atk=riposte&&t===140;break;
   case 'feint':a.atk=t===20;a.guard=a.guardTap=t===28;break;
   case 'counter':a.z=+(t>=20&&t<=103);a.dash=t===103;a.atk=t===116;break;
   case 'buffer':a.dash=t===114;break;
   case 'breaker':a.guard=a.guardTap=a.dash=t===116;break;
   default:
     if(slot===3)a.atk=[20,39,70].includes(t);
     else if(t===({mirror:73,veil:93,rollback:145,calm:83,called:83,afloat:75,deal:75,encore:90}[id]??20))a.skill=slot;
     if(id==='encore'&&t===20)a.skill=0;
     if(id==='promotion')a.atk=t===78;
     if(id==='calm'||id==='called')a.atk=t===116;
     if(id==='afloat')a.atk=t===112;
     if(id==='riptide')a.atk=t===66
 }
 return a
}

function createDrill(index,riposte=false){
 const {id:key,move:id=key,hero,rival,slot,range,go}=drillList[index],duel=createDuel([hero,rival]),g=duel.g;
 const [p,q]=g.players,skill=roster[hero].skills[slot];
 g.stage='fight';g.count=0;p.z=range/2;q.z=-range/2;
 if(id==='promotion')p.sp=40;
 if(id==='camp'||id==='nap')p.hp-=20;
 const drill={g,tick,done:false,miss:false,cue:''};
 let t=0,hits=0,setup=false;
 const distance=()=>len(p.x-q.x,p.z-q.z);
 function opponent(){
   const b=STILL();
   switch(id){
     case 'guard':case 'counter':case 'rollback':case 'calm':case 'called':case 'veil':case 'afloat':case 'deal':b.atk=t===90;break;
     case 'dodge':case 'jump':case 'breaker':if(t===90)b.skill=2;break;
     case 'parry':case 'buffer':if(t===90)b.skill=0;break;
     case 'mirror':b.bow=t>=45&&t<90;break;
     case 'cleave':case 'drift':case 'sauce':case 'note':case 'proper':b.guard=true;break
   }
   return b
 }
 function cue(){
   if(go&&t<go){
     const beat=Math.ceil(3*(go-t)/go);
     const lead=id==='counter'?'Hold forward':
       ['breaker','buffer','rollback'].includes(id)?'Take the hit':'Get ready';
     return lead+' · '+beat
   }
   if(slot===3||id==='combo'){
     const step=p.combo||p.chain;
     if(!step)return 'First strike';
     if(step===3)return 'Finisher';
     if(p.queued||(id==='combo'&&step===2))return 'Queued';
     if(p.combo&&p.phase<.25)return 'Wait…';
     return step===1?'Strike again':'Third strike'
   }
   switch(id){
     case 'move':return 'Move forward';
     case 'strike':return 'Strike now';
     case 'bow':return p.action==='draw'?(p.charge>=1?'Release now':'Keep holding'):
       g.arrows.length?'Arrow away':'Hold Bow';
     case 'guard':return 'Hold Guard';
     case 'dodge':return setup?'Stay clear':'Dodge out';
     case 'jump':return p.y>0?'Airborne':'Jump now';
     case 'parry':return !setup?'Hold Guard now':p.action==='guard'?'Let go and strike':'Strike now';
     case 'feint':return canFeint(p)?'Guard now':'Strike first';
     case 'buffer':
       if(p.dodgeQueued)return 'Dodge queued';
       return p.hitStun&&p.duration-p.elapsed>STEP+1e-9?'Dodge now':'Watch the second cut';
     case 'breaker':return canBreak(p)?'Guard + Dodge':'Wait for a hit';
     case 'counter':case 'calm':case 'called':
       if(p.counterStrike)return 'Counterattack';
       if(p.counter>0)return 'Strike now';
       if(id==='counter')return 'Dodge now';
       break;
     case 'promotion':if(p.boost>0&&p.action!=='skill')return 'Strike now';break;
     case 'rollback':if(!p.cool[slot])return 'Rewind now';break;
     case 'afloat':case 'riptide':if(setup&&p.action==='idle')return 'Strike now';break;
     case 'camp':if(g.traps.length)return 'Stay by the fire · '+hits+' / 3';break;
     case 'nap':if(p.action==='skill')return 'Sleep on · '+hits+' / 4';break;
     case 'encore':if(!setup)return p.cool[0]>0&&p.action!=='skill'?'Encore now':p.cool[0]>0?'Wait…':'Crescendo first'
   }
   if(p.cool[slot]>0){
     if(hits&&skill.hits.length>1)return hits+' / '+skill.hits.length;
     return 'Watch the effect'
   }
   return 'Use '+skill.name
 }
 function retryHint(){
   if(id==='combo'||slot===3)return 'Release Strike between hits and tap again on the cue.';
   if(setup&&id==='parry')return 'After the parry, let go of Guard and strike at once.';
   if(setup&&(id==='afloat'||id==='riptide'))return 'Strike straight after '+skill.name+'.';
   if(['counter','calm','called'].includes(id)&&setup)return 'Stay close and strike as soon as Counter lights up.';
   return {
     move:'Hold forward until you reach sword range.',
     strike:'Get closer before you swing.',
     bow:'Wait for full draw before releasing Bow.',
     guard:'Hold Guard before Ren starts swinging.',
     dodge:'Dodge as soon as the circle appears.',
     jump:'Jump as Talha rises and stay in range.',
     parry:'Wait for the cue, then hold Guard through impact.',
     feint:'Press Guard earlier, just after tapping Strike.',
     counter:'Hold forward and dodge just before the hit.',
     buffer:'Tap Dodge once during the first stun, on the cue.',
     breaker:'Press Guard and Dodge together after a hit.',
     mirror:'Wait for Yura to draw her bow before reflecting.',
     veil:'Use Veil Step as Kaien starts to swing.',
     promotion:'Let the crown appear, then land a strike.',
     rollback:'Let the stun end, then use Rollback right away.',
     calm:'Use Still Water just before the hit.',
     camp:'Light the fire and stay within two steps of it.',
     afloat:'Use Unsinkable before the swing lands.',
     called:'Use Called It just before the hit.',
     deal:'Use Fair Trade just before the hit.',
     nap:'Start the nap and touch nothing until he gets up.',
     encore:'Use Crescendo first. Press Encore as soon as it ends, and stay close.'
   }[id]||'Stay at the starting distance and use '+skill.name+'.'
 }
 function tick(a=STILL()){
   if(drill.done||drill.miss)return;
   const guarding=q.action==='guard';
   duel.tick([a,opponent()]);t++;
   // Read only contacts produced on this tick, once. A previous attack or a
   // missed, blocked or parried cut must never count toward a later objective.
   const fx=g.fx.filter(f=>f.at===g.t);
   const event=(type,i=0)=>fx.some(f=>f.type===type&&f.i===i);
   const trace=fx.find(f=>f.type==='trace'&&f.i===0);
   const incoming=fx.find(f=>f.type==='trace'&&f.i===1);
   const landed=trace&&['hit','heavy'].includes(trace.outcome);
   const cut=move=>landed&&trace.move===move;
   let win,late=false;
   if(slot===3||id==='combo'){
     if(trace?.move==='swing')hits=landed&&!trace.counter?1:0;
     if(trace?.move==='follow')hits=landed&&hits===1?2:0;
     if(slot===3){
       const finisher=moveTable[hero].chain[3];
       if(hits>=2&&(cut(finisher.id)||event('ice',1)))hits++;
       win=hits===2+finisher.hits.length;
       late=event('whiff')
     }else win=hits===2
   }else switch(id){
     case 'move':win=p.action==='idle'&&a.z>0&&distance()<=3;break;
     case 'strike':win=cut('swing')&&!trace.counter;break;
     case 'bow':
       if(event('loose'))setup=p.action==='shoot'&&p.charge===1;
       win=setup&&fx.some(f=>f.type==='hit'&&f.i===1&&f.amount===roster[hero].arrow);
       break;
     case 'guard':win=event('block')&&p.action==='guard';late=!!incoming;break;
     case 'dodge':{
       const blast=fx.find(f=>f.type==='deadline'&&f.i===1);
       if(event('dash')&&g.traps.some(m=>m.i===1&&len(p.x-m.x,p.z-m.z)<=1.7))setup=true;
       late=!!blast;
       win=late&&setup&&len(p.x-blast.x,p.z-blast.z)>1.7;
       break;
     }
     case 'jump':
       if(event('jump')&&a.jump)setup=true;
       late=!!incoming;
       win=late&&setup&&incoming.outcome==='miss'&&p.y>.45&&!p.inv&&distance()<=incoming.reach;
       break;
     case 'parry':
       if(event('parry')&&p.action==='guard')setup=true;
       win=setup&&(!riposte||cut('swing'));
       late=!setup?!!incoming:q.action!=='stun'&&p.action!=='swing';
       break;
     case 'feint':
       win=event('feint');
       late=canFeint(p)&&p.elapsed+STEP+1e-9>=FEINT.window;
       break;
     case 'counter':case 'calm':case 'called':
       if(incoming){
         setup=id==='counter'?event('perfect'):event('parry')&&p.counter>0;
         late=!setup
       }
       win=setup&&landed&&trace.counter;
       if(setup&&((p.counter<=STEP+1e-9&&!p.counterStrike)||trace?.counter))late=true;
       break;
     case 'buffer':
       late=incoming?.part===1;
       win=late&&incoming.outcome==='miss'&&event('dash')&&p.dashLead>0;
       break;
     case 'breaker':win=event('breaker');break;
     case 'mirror':
       if(event('reflect'))setup=true;
       win=setup&&event('hit',1);
       break;
     case 'cleave':case 'proper':win=cut(id)&&event('break',1);break;
     case 'fan':case 'recoil':case 'quarters':
       if(event('draw')&&p.action==='skill'&&p.skill===slot){hits=0;setup=false}
       if(event('loose'))setup=p.action==='skill'&&p.skill===slot;
       if(setup&&event('hit',1))hits++;
       win=hits===skill.hits.length;
       late=setup&&!g.arrows.length&&p.action!=='skill';
       break;
     case 'snare':win=event('snare',1)&&q.rooted>0;break;
     case 'veil':
       if(incoming)setup=incoming.outcome==='miss'&&p.action==='skill'&&p.skill===slot;
       win=setup&&p.phase>=.91;
       late=!!incoming&&!setup;
       break;
     case 'promotion':win=p.boost>0&&cut('swing');break;
     case 'deadline':win=event('deadline')&&q.rooted>0;break;
     case 'drift':case 'note':win=guarding&&cut(id);break;
     case 'sauce':win=cut(id)&&event('break',1)&&q.rooted>0;break;
     case 'deal':win=event('paid',1);late=!!incoming&&!win;break;
     case 'nap':
       if(event('warm'))hits++;
       win=hits===4;
       late=p.cool[slot]>0&&p.action!=='skill';
       break;
     case 'encore':
       if(event('encore')){setup=true;hits=0}
       if(setup&&cut('crescendo')&&trace.part===hits)hits++;
       late=setup&&trace?.move==='crescendo'&&!landed;
       win=hits===3;
       break;
     case 'rollback':win=fx.some(f=>f.i===0&&f.type==='undo'&&f.amount>0);break;
     case 'ember':case 'camp':
       if(event(id==='ember'?'burn':'warm',id==='ember'?1:0))hits++;
       if(g.traps.length)setup=true;
       win=hits===(id==='ember'?2:3);
       late=setup&&!g.traps.length;
       break;
     case 'wave':
       if(g.traps.length)setup=true;
       win=event('splash')&&event('hit',1);
       late=setup&&!g.traps.length;
       break;
     case 'afloat':
       if(incoming){setup=p.afloat>0&&['hit','heavy'].includes(incoming.outcome);late=!setup}
       win=setup&&cut('swing');
       late=late||setup&&!p.afloat;
       break;
     case 'riptide':
       if(g.traps.some(m=>m.held))setup=true;
       win=setup&&cut('swing');
       break;
     default:
       if(cut(id)&&trace.part===hits)hits++;
       late=trace?.move===id&&!landed;
       win=hits===skill.hits.length
   }
   const limit=({breaker:160,mirror:145,veil:142,rollback:230}[id]|| (go?250:720));
   drill.done=!!win;
   drill.miss=!win&&(late||g.stage!=='fight'||t>=limit);
   drill.cue=win?'Well done':drill.miss?retryHint():cue()
 }
 drill.cue=cue();
 return drill
}
