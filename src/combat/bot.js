// The computer player. Each one has a reaction interval rather than reading the rival's inputs.
// createDuel() hands over what a player at the screen could know, and gets the controls for one fighter back.
function createBot(duel){
 const random=duel.random||Math.random;
 const {g,team,teamOf,stats,ability,dist,rival,canCast}=duel;
 return i=>{
   const p=g.players[i],ai=duel.brain(i),past=duel.past(i),opponents=duel.opponents(i),lock=rival(p);
   if(g.t>=ai.next){
     // A little distance hysteresis keeps bots from rapidly flicking between targets.
     const o=team&&opponents.find(q=>q.hp&&dist(p,q)+1.25<dist(p,lock))||lock;
     const d=dist(p,o),style=styleOf(p),otherStyle=styleOf(o),has=(j,id)=>stats(p).skills[j].id===id;
     const a=STILL(),r=random(),ready=j=>canCast(p,j);
     a.swap=o!==lock;
     ai.next=g.t+(style===2?.11+random()*.09:.15+random()*.14);
     if(random()<.17)ai.side=-ai.side;
     const incoming=g.arrows.some(b=>teamOf(b.i)!==teamOf(i)&&dist(b,p)<11&&
       (p.x-b.x)*b.vx+(p.z-b.z)*b.vz>0&&Math.abs((p.x-b.x)*b.vz-(p.z-b.z)*b.vx)<30);
     const tell=ability(o);
     const windup=o.action==='draw'&&o.charge>.55||tell==='fan'&&o.phase<.45||tell==='quarters'&&o.phase<.6;
     // Rollback only repositions and heals. It cannot trigger a contact.
     const danger=o.action==='swing'&&o.phase<.4&&d<4.25||o.action==='skill'&&tell!=='rollback'&&d<4;
     if(p.action==='stun'&&p.hitStun){
       if(canBreak(p)&&d<4&&p.flurry>=2&&r<.56)a.breaker=true;
       else if(p.duration-p.elapsed<=DEFENSE.buffer&&dodgeReady(p)&&r<.55){a.dash=true;a.x=ai.side}
     }
     else if(p.counter>0&&d<stats(p).reach+.55)a.atk=true;
     else if(canFeint(p)&&p.elapsed>.05&&o.action==='guard'&&o.elapsed<.17&&r<.55)a.guard=true;
     else if(p.action==='swing'&&p.combo<3&&!p.queued&&p.phase>=.25&&d<(style===1?6:4.2)&&r<.72)a.atk=true;
     // Yura watches for Mirror Edge and waits to release until the guard falls.
     else if(style===1&&p.action==='draw'&&ability(o)==='mirror'&&o.phase<.89){a.bow=true;a.x=.65*ai.side}
     else if(p.action==='draw')a.bow=p.charge<.9&&d>3;
     else if(p.action==='idle'||p.action==='guard'){
       // Use only the visible windup at the bot's normal reaction interval.
       // Parry late against Drift and clear the incoming shockwave with a jump.
       if((tell==='drift'||tell==='ahead'||tell==='zip'||tell==='note')&&o.phase>.42&&o.phase<.62&&d<(tell==='zip'?6:4)&&p.sp>=7&&r<.5){a.guard=true;ai.until=g.t+.2}
       else if(tell==='bass'&&o.phase>.24&&o.phase<.51&&d<5.1&&p.sp>=12&&!p.rooted&&r<.38)a.jump=true;
       else if(tell==='horon'&&[.3,.54,.78].some(f=>f-o.phase>.08&&f-o.phase<.25)&&d<4&&p.sp>=12&&!p.rooted&&r<.3)a.jump=true;
       else if((tell==='calm'||tell==='called'||tell==='deal')&&o.phase<.68&&d<4&&r<.8){a.x=ai.side;a.z=-.4}
       else if(tell==='riptide'&&o.phase>.12&&o.phase<.45&&d<8&&p.sp>=16&&r<.5){a.guard=true;ai.until=g.t+.2}
       else if(o.afloat>.3&&d<4.2&&r<.55){a.z=-.8;a.x=.6*ai.side}
       else if(g.t<ai.until)a.guard=true;
       else if(otherStyle===0&&o.combo===3&&o.phase>.2&&o.phase<.6&&d<4.5&&dodgeReady(p)&&r<.56)a.dash=true;
       // Merve lacks a movement skill, so she rolls away from close attacks more often.
       else if(style===1&&danger&&dodgeReady(p)&&r<(has(1,"promotion")?.5:.4))a.dash=true;
       else if(p.chainTime>0&&d<3.5&&r<.62)a.atk=true;
       else if(g.traps.some(t=>(t.late||t.fire)&&teamOf(t.i)!==teamOf(i)&&dist(t,p)<1.9)&&!p.rooted&&r<.7){a.dash=dodgeReady(p);a.x=ai.side;a.z=.4}
       else if(g.traps.some(t=>!t.late&&!t.tide&&!t.fire&&!t.camp&&teamOf(t.i)!==teamOf(i)&&dist(t,p)<(t.wave?3.4:2.4))&&!p.rooted&&r<.58){a.jump=true;a.z=1}
       else if(style===0&&(has(0,'calm')?(danger||incoming)&&r<.2:has(0,'called')?danger&&r<.2||incoming&&r<.74:has(0,'deal')?danger&&r<.4||incoming&&r<.74:(incoming||windup)&&r<.74)&&ready(0))a.skill=0;
       // Haluk naps when nobody can reach him.
       else if(has(1,'nap')&&ready(1)&&d>6.5&&!incoming&&!windup&&p.hp<stats(p).life-14&&r<.6)a.skill=1;
       else if(has(1,'rollback')&&ready(1)&&past[0]?.[2]-p.hp>=12&&r<.75)a.skill=1;
       else if(has(1,'afloat')&&ready(1)&&danger&&r<(p.hp<60?.7:.25))a.skill=1;
       else if(has(0,'drift')&&(incoming||o.action==='guard')&&d<8&&ready(0)&&r<.5){a.skill=0;a.x=ai.side}
       else if(style===2&&((ability(o)==='flash'&&d<7&&o.phase<.56)||(incoming&&r<.8)||(ability(o)==='cleave'&&o.phase<.62&&d<4))&&ready(1)&&has(1,'veil')){a.skill=1;a.x=ai.side}
       else if(style===2&&o.action==='swing'&&o.phase<.42&&d<4&&r<.72&&p.sp>8){a.guard=true;ai.until=g.t+.22}
       else if(style===2&&windup&&d>4){a.x=ai.side;a.z=.57}
       else if((style===2||has(1,'nap')&&otherStyle===1)&&d>3.5&&d<6.7&&spareDodge(p)&&p.sp>=strikeCost[1]&&r<.68){a.dash=true;a.z=1}
       else if((incoming||danger)&&r<.34&&p.sp>8){a.guard=true;ai.until=g.t+.31}
       else if(p.sp<18){a.z=-.6;a.x=.55*ai.side}
       else if(style===0&&d<(has(2,'sauce')?4.7:3.45)&&ready(2)&&(o.action==='guard'||r<.41))a.skill=2;
       else if(style===0&&!has(1,'nap')&&d>(has(1,'horon')?2.6:3.45)&&d<(has(1,'horon')?5.4:7)&&ready(1)&&r<.61)a.skill=1;
       else if(style===1&&ability(o)==='mirror'&&o.phase<.68&&d>2.9){a.bow=!p.wait;a.x=.45*ai.side}
       else if(style===1&&(has(1,'camp')?d>4.6&&p.hp<stats(p).life-9:has(1,'promotion')?d>2.5:d<4.4)&&ready(1)&&r<.49)a.skill=1;
       else if(style===1&&(has(2,'zip')?d>3&&d<8&&o.action!=='guard':d<5.8)&&ready(2)&&r<.52)a.skill=2;
       else if(style===1&&d>2.9&&ready(0)&&r<.31)a.skill=0;
       // Stay by his own fire and shoot from there.
       else if(d>3.4&&p.hp<stats(p).life&&g.traps.some(t=>t.camp&&t.i===i&&dist(t,p)<1.9))a.bow=!p.wait;
       else if(has(1,'note')&&ready(1)&&d<4.6&&(o.action==='guard'&&r<.7||danger&&r<.3||r<.14))a.skill=1;
       else if(has(2,'encore')?p.cool[p.encore??0]>1&&d<(p.encore?4.6:3.1)&&ready(2)&&r<.3:style===2&&(has(2,'riptide')?d>3.3&&d<7.8&&o.action!=='guard':d<3.45)&&ready(2)&&r<.65)a.skill=2;
       else if(style===2&&(has(0,'wave')?d>2.2&&d<9&&r<.6:has(0,'crescendo')?d<3.1&&r<.5:d<3.1)&&ready(0)&&r<.85)a.skill=0;
       else if(d<stats(p).reach+.36){
         if(r<.67)a.atk=true;
         else if(r<.79&&spareDodge(p)){a.dash=true;a.x=ai.side}
         else {a.z=-.62;a.x=.7*ai.side}
       }else if(d>5&&!p.wait&&random()<(style===1?.34:has(1,'nap')?.34:style===0?.15:.08))a.bow=true;
       else {a.z=.86;a.x=ai.side*(r<.55?.5:0);if(d>7&&r>.91&&spareDodge(p))a.dash=true}
     }
     ai.move=a
   }
   const out={...ai.move};
   ai.move.atk=ai.move.dash=ai.move.jump=ai.move.breaker=ai.move.swap=false;ai.move.skill=-1;
   return out
 }
}
