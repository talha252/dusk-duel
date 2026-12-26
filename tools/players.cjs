'use strict';
// Computer players for tools/lab.cjs. They press the same controls as people and notice things as late as people.
// Nobody tells them how to fight: for every situation they remember how much health each action has been worth so far.
const actions=['wait','approach','strafe','retreat','strike','guard','dodge in','dodge aside','dodge back','jump','quick shot','full draw','aimed draw',
 'skill 1','skill 2','skill 3','breaker'];
const A=Object.fromEntries(actions.map((name,n)=>[name,n]));
const [FREE,OPEN,GUARD,DRAW,STRIKE,FINISHER,ARROW,GROUND,AFLOAT,CAMP,SKILL]=Array(11).keys();
// react and think are in ticks of 1/60 s: how late a player notices something new, and how often it thinks again.
// A player with much sway often picks an action that is worth less. likes are extra points for a kind of action.
const styles={
 beginner:{react:24,think:28,sway:7},
 strong:{react:11,think:14,sway:1},
 rusher:{react:14,think:16,sway:2,likes:{approach:4,strike:4,'dodge in':3,retreat:-6,'quick shot':-5,'full draw':-5,'aimed draw':-5}},
 careful:{react:14,think:16,sway:2,likes:{guard:4,retreat:3,strafe:2,'dodge back':2,'dodge in':-4,approach:-2,strike:-2}},
 archer:{react:14,think:16,sway:2,likes:{'full draw':5,'aimed draw':5,'quick shot':3,retreat:3,'dodge back':2,approach:-5,strike:-2}}
};

// The angle that shoots ahead of a rival who keeps going at this speed. Right is positive.
function leadAngle(p,o,vx=o.moveX,vz=o.moveZ,speed=21+18*p.charge){
 const dx=o.x-p.x,dz=o.z-p.z;let t=0;
 for(let n=0;n<5;n++)t=Math.hypot(dx+vx*t,dz+vz*t)/speed;
 const turn=Math.atan2(dx,dz)-Math.atan2(dx+vx*t,dz+vz*t);
 return Math.atan2(Math.sin(turn),Math.cos(turn))
}

function players({roster,skillById,moveSpec,unavailable,skillCost,mobility,canBreak,canFeint,createDuel}){
 const width=actions.length,skillNo=Object.fromEntries(Object.keys(skillById).map((id,n)=>[id,n]));
 const calm=12*(SKILL+2*Object.keys(skillById).length),stunned=calm+4,swinging=stunned+12,aiming=swinging+4*(SKILL+1),cells=(aiming+2)*width;
 const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=list=>list[Math.floor(Math.random()*list.length)];
 const share=p=>100*p.hp/roster[p.hero].life;
 function threat(g,p,o,d){
   for(const b of g.arrows)if(b.i===o.i&&gap(b,p)<11&&(p.x-b.x)*b.vx+(p.z-b.z)*b.vz>0)return ARROW;
   for(const t of g.traps){
     const r=gap(t,p);
     if(t.i===p.i){if(t.camp&&r<1.9&&p.hp<roster[p.hero].life&&d>3.4)return CAMP}
     else if(!t.camp&&!t.tide&&r<(t.wave?4:1.9))return GROUND
   }
   const spec=moveSpec(o);
   if(spec)return o.phase>=spec.hits.at(-1)?OPEN:o.action==='swing'?(o.combo===3?FINISHER:STRIKE):SKILL+2*skillNo[spec.id]+(o.phase>.55*spec.impact);
   if(['stun','recover','feint','shoot'].includes(o.action))return OPEN;
   return o.action==='guard'?GUARD:o.action==='draw'?DRAW:o.afloat>.2?AFLOAT:FREE
 }
 // Gives the situation a number, or -1 while the fighter cannot act.
 function look(g,p){
   const o=g.players[p.target],d=gap(p,o),t=threat(g,p,o,d),near=d<roster[p.hero].reach+.4,range=near?0:d<5?1:d<8.5?2:3;
   if(p.action==='stun')return p.hitStun?calm+2*(p.flurry>1)+(d<4):-1;
   if(p.counter>0&&(p.action==='dash'||p.action==='idle'))return aiming+near;
   if(p.action==='swing')return p.combo<3&&!p.counterStrike?stunned+6*(p.combo-1)+3*near+(t===OPEN?0:t===GUARD?1:2):-1;
   if(p.action==='draw')return swinging+4*Math.min(t,SKILL)+range;
   return p.action==='idle'||p.action==='guard'?12*t+4*(p.sp<20?2:p.sp<50?1:0)+range:-1
 }
 function possible(p,a,near){
   const [strike,bow,guard,dodge,jump]=unavailable(p),j=a-A['skill 1'],free=p.action==='idle'||p.action==='guard',aims=p.action==='draw';
   if(a===A.wait)return !free;
   if(a===A.breaker)return canBreak(p);
   if(a===A.strike)return !strike&&!aims&&p.action!=='stun'&&(near||!free);
   if(a===A.guard)return free?!guard&&!p.y:canFeint(p);
   if(a>=A['dodge in']&&a<=A['dodge back'])return !dodge&&!p.rooted&&!p.cd&&p.action!=='swing'&&p.action!=='dash';
   if(a===A.jump)return free&&!jump&&!p.y;
   if(a>=A['quick shot']&&a<=A['aimed draw'])return aims||free&&!bow;
   if(j>=0)return (free||aims)&&!p.cool[j]&&!p.y&&p.sp>=skillCost(p,j)&&!(p.rooted&&mobility.includes(roster[p.hero].skills[j].id));
   return free||aims&&a!==A.approach
 }
 // Returns a function that gives the controls for the next tick. It adds what it did to notes, to learn from later.
 function player(memory,{react,think,sway,likes={}},notes=null){
   const extra=actions.map(name=>likes[name]||0),odds=new Float64Array(width);
   const steps=[];
   let last=-2,due=0,again=0,act=0,side=pick([-1,1]),miss=0;
   function choose(p,s,near){
     let best=-Infinity,sum=0,mean=0,a;
     for(a=0;a<width;a++){odds[a]=possible(p,a,near)?memory[s*width+a]+extra[a]:-Infinity;best=Math.max(best,odds[a])}
     for(a=0;a<width;a++){odds[a]=Math.exp((odds[a]-best)/sway);sum+=odds[a];if(odds[a])mean+=odds[a]*memory[s*width+a]}
     let r=Math.random()*sum;
     for(a=0;a<width-1&&(r-=odds[a])>0;)a++;
     return [a,mean/sum]
   }
   return (g,i)=>{
     const p=g.players[i],o=g.players[p.target],now=Math.round(g.t*60),d=gap(p,o),{reach}=roster[p.hero];
     const s=now%2?last:look(g,p); // thirty looks a second are plenty
     // Being able to act again is no surprise. Everything else is noticed late.
     if(s!==last){due=last<0||s>=calm?now+2:Math.min(due||Infinity,now+react+Math.floor(Math.random()*react/2));last=s}
     let first=false;
     if(s>=0&&(due&&now>=due||now>=again)){
       const [a,mean]=choose(p,s,d<reach+1);
       act=a;first=true;due=0;again=now+think+Math.floor(Math.random()*think/2);
       if(Math.random()<.2)side=-side;
       notes?.push({cell:s*width+a,mean,now,sp:p.sp,lead:share(p)-share(o)})
     }
     // Where the rival was going when this player last had time to notice, and a thumb that is up to 6 degrees off.
     steps.push([o.moveX,o.moveZ]);if(steps.length>react)steps.shift();
     if(first)miss=(2*Math.random()-1)*.105;
     const m={x:0,z:0,skill:-1};
     switch(actions[act]){
       case 'approach':m.z=1;m.x=.3*side;break;
       case 'strafe':m.x=side;break;
       case 'retreat':m.z=-1;m.x=.4*side;break;
       case 'strike':m.z=+(d>reach-.3);m.atk=first||p.action==='swing'&&p.phase>=.25&&!p.queued&&now%2===0;break;
       case 'guard':m.guard=true;m.guardTap=first;m.z=+(d>5);break;
       case 'dodge in':m.dash=first||p.action==='stun';m.z=1;break;
       case 'dodge aside':m.dash=first||p.action==='stun';m.x=side;break;
       case 'dodge back':m.dash=first||p.action==='stun';m.z=-1;break;
       case 'jump':m.jump=first;m.z=.6;break;
       case 'quick shot':m.bow=first&&p.action!=='draw';break;
       case 'full draw':m.bow=p.action==='draw'?p.charge<.98:first;m.x=.6*side;break;
       case 'aimed draw':m.bow=p.action==='draw'?p.charge<.98:first;m.x=.6*side;m.aim=leadAngle(p,o,...steps[0])+miss;break;
       case 'breaker':m.breaker=first;break;
       case 'wait':break;
       default:m.skill=first?act-A['skill 1']:-1;m.x=.6*side
     }
     return m
   }
 }
 // One match. A seat is a player() or null for the computer inside the game.
 function fight(pair,seats,watch=null,roundOver=null){
   const {g,tick}=createDuel(pair,[],watch);
   while(g.stage!=='over'){
     if(g.stage!=='fight'){g.count=0;tick();continue} // nobody has to wait for the next round here
     watch?.sample?.(g);
     tick(seats.map((seat,i)=>seat&&seat(g,i)));
     if(g.stage!=='fight')roundOver?.(g)
   }
   return g
 }
 // Looks back at a round. An action is worth the health it won or lost over the next seconds, and later ones count less.
 // Stamina has a small price, so nobody wastes it.
 function learn(memory,visits,notes,g,i){
   let worth=0,next=null,lead=share(g.players[i])-share(g.players[1-i])+(g.winner<0?0:g.winner===i?25:-25);
   for(const note of notes.reverse()){
     const later=next?.995**(next.now-note.now)*(.85*worth+.15*next.mean):0;
     worth=lead-note.lead-.06*Math.max(0,next?note.sp-next.sp:0)+later;
     memory[note.cell]+=(worth-memory[note.cell])/Math.min(++visits[note.cell],400);
     lead=note.lead;next=note
   }
   notes.length=0
 }
 // Learns to beat the rivals it meets, who do not change meanwhile. rival() gives a fighter and its seat for the next match.
 // At first it tries everything, later mostly what works.
 function train(memory,hero,rival,matches){
   const mine=memory.slice(),visits=new Uint32Array(cells).fill(20),notes=[],{strong}=styles;
   for(let n=0;n<matches;n++){
     const [other,seat]=rival(),me=player(mine,{...strong,sway:Math.max(strong.sway,5-8*n/matches)},notes);
     fight([hero,other],[me,seat],null,g=>learn(mine,visits,notes,g,0))
   }
   return mine
 }
 return {player,fight,train,cells}
}
module.exports={leadAngle,players,styles};
