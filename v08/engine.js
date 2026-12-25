// Distances in metres. Only the host advances the 60 Hz simulation.
// impact is a fraction of the animation. range is the starting distance in the demo.
// amount is the main number of a skill without a blade: damage, healing or seconds.
const roster=[
 {name:"Kaien",style:0,finisher:"Solar Rift",title:"The Ronin",life:115,speed:5.4,power:23,arrow:25,draw:1.05,reach:3.1,skills:[
   {id:"mirror",name:"Mirror Edge",desc:"Reflect incoming arrows back at the shooter for 1.2 seconds.",cd:6,cost:16,duration:1.2,impact:.5,range:7},
   {id:"flash",name:"Flash Cut",desc:"Dash forward and draw your sword in one swift cut.",cd:5,cost:24,duration:.7,impact:.56,range:6},
   {id:"cleave",name:"Mountain Cleave",desc:"Break through a guard with a heavy overhead strike.",cd:8,cost:32,duration:1.1,impact:.62,range:2.7}
 ]},
 {name:"Yura",style:1,finisher:"Frostfall",title:"The Huntress",life:100,speed:6.1,power:18,arrow:33,draw:.78,reach:2.9,skills:[
   {id:"fan",name:"Fan Volley",desc:"Loose three arrows in a spread to catch a sidestep.",cd:5,cost:23,amount:20,duration:.8,impact:.46,range:7.5},
   {id:"recoil",name:"Recoil Shot",desc:"Leap backward and shoot from the top of the jump.",cd:6,cost:25,amount:23,duration:.96,impact:.45,range:4.5,
    arc:{begin:.13,end:.78,top:1.43}},
   {id:"snare",name:"Snare",desc:"Set a trap ahead. It arms in 0.38 seconds and roots a rival for 1.6 seconds.",cd:8,cost:19,amount:1.6,duration:.74,impact:.46,range:2.3}
 ]},
 {name:"Ren",style:2,finisher:"Phantom Cross",title:"The Shinobi",life:95,speed:6.7,power:17,arrow:22,draw:.92,reach:2.75,skills:[
   {id:"fangs",name:"Twin Fangs",desc:"Strike twice in quick succession with paired blades.",cd:4,cost:20,duration:.7,impact:.30,range:2.4},
   {id:"veil",name:"Veil Step",desc:"Vanish into smoke and slip sideways through incoming attacks.",cd:5,cost:18,duration:.44,impact:.5,range:3},
   {id:"dance",name:"Blade Dance",desc:"Spin through three cuts that sweep all around you.",cd:8,cost:30,duration:1.12,impact:.26,range:2.6}
 ]}
];
// style picks the weapon, moves, finisher and bot: 0 heavy, 1 ranged, 2 fast.
// Guests inherit their style's movement and weapons, with independent health and skills. The last entry overrides more.
for(const [style,name,title,finisher,life,skills,own] of [
 [1,"Merve","The Queen","Checkmate",100,[
   {id:"quarters",name:"Quarterly Targets",desc:"Fire four arrows in a row. Each one takes aim again.",cd:7,cost:28,amount:7,duration:1.05,impact:.3,range:7},
   {id:"promotion",name:"Promotion",desc:"Put on the crown. Recover stamina and hit 20% harder for four seconds.",cd:16,cost:10,amount:4,duration:.7,impact:.5,range:4.5},
   {id:"deadline",name:"Deadline",desc:"Mark the ground under the rival. It goes off in 1.2 seconds and roots anyone still inside.",cd:10,cost:24,amount:16,duration:.7,impact:.46,range:4.5}
 ]],
 [2,"Talha","The Maker","Full Send",98,[
   {id:"drift",name:"Drift",desc:"Circle past a held guard. A timed parry stops the cut.",cd:6,cost:24,duration:.8,impact:.66,range:4},
   {id:"rollback",name:"Rollback",desc:"Return to where you stood two seconds ago and win back up to 20 lost health.",cd:10,cost:24,amount:20,duration:.5,impact:.4,range:4.6},
   {id:"bass",name:"Bass Drop",desc:"Leap and slam both blades. The shockwave hits all around. Jump over it.",cd:9,cost:32,duration:1,impact:.6,range:3.6,
    arc:{begin:.08,end:.6,top:1.5}}
 ]],
 [0,"Enes","The Strategist","Eureka",107,[
   {id:"calm",name:"Still Water",desc:"Stand calm for a moment. Turn the next attack aside and open a counter.",cd:10,cost:18,duration:.9,impact:.5,range:2.6},
   {id:"ahead",name:"Two Moves Ahead",desc:"Vanish, appear behind the rival and cut.",cd:9,cost:28,duration:.75,impact:.62,range:6},
   {id:"ideas",name:"Chain of Ideas",desc:"Cut three times in a row, each from a new angle.",cd:9,cost:32,duration:1.05,impact:.24,range:3.6}
 ]],
 [1,"Ferit","The Trailblazer","Signal Flare",100,[
   {id:"ember",name:"Firestarter",desc:"Shoot a burning arrow. The ground stays on fire for three seconds where it lands.",cd:7,cost:24,amount:12,duration:.78,impact:.46,range:7},
   {id:"camp",name:"Campfire",desc:"Light a fire and win back up to 20 health beside it. A rival can stamp it out.",cd:16,cost:18,amount:20,duration:.8,impact:.6,range:6.4},
   {id:"zip",name:"Zip Line",desc:"Hook a rival up to 8 metres away and swing in feet first.",cd:8,cost:27,duration:.9,impact:.68,range:6.4,
    arc:{begin:.28,end:.76,top:1.05}}
 ],{arrow:31}],
 [2,"Ahmet Hakan","The Seafarer","Perfect Storm",104,[
   {id:"wave",name:"Rogue Wave",desc:"Send a wave rolling across the deck to throw a rival back. Jump it or dodge aside.",cd:7,cost:26,amount:20,duration:.8,impact:.45,range:6.4},
   {id:"afloat",name:"Unsinkable",desc:"Take half damage, keep your footing and stay above zero health for three seconds.",cd:16,cost:22,amount:3,duration:.5,impact:.2,range:2.6},
   {id:"riptide",name:"Riptide",desc:"Drag a rival up to 8 metres onto your blades. Guard, jump or dodge to escape.",cd:9,cost:24,amount:12,duration:.7,impact:.45,range:6.4}
 ]],
 [0,"Haluk","The Mastermind","As Planned",112,[
   {id:"called",name:"Called It",desc:"Wait for the attack you saw coming. Turn it aside and hit 20% harder for three seconds.",cd:11,cost:18,amount:3,duration:.8,impact:.5,range:2.6},
   {id:"nap",name:"Power Nap",desc:"Lie down in the middle of the fight and win back up to 16 health. A hit wakes you.",cd:18,cost:8,amount:16,duration:1.9,impact:.3,range:8},
   {id:"sauce",name:"Secret Sauce",desc:"Sweep through a guard. A rival who is hit sticks to the spot for 1.2 seconds.",cd:9,cost:30,amount:1.2,duration:1.05,impact:.6,range:2.8}
 ]],
 [2,"Arda","The Virtuoso","Final Chord",102,[
   {id:"crescendo",name:"Crescendo",desc:"Cut three times. Each cut hits harder than the last.",cd:5,cost:24,duration:.95,impact:.25,range:2.5},
   {id:"note",name:"False Note",desc:"Fake a cut, then strike from the other side. It slips past a held guard. A timed parry stops it.",cd:7,cost:22,duration:.85,impact:.68,range:3.6},
   {id:"encore",name:"Encore",desc:"Play your last skill again at once, even while it recharges.",cd:10,cost:22,duration:.95,impact:.25,range:2.5}
 ]]
])roster.push({...roster[style],name,title,finisher,life,skills,...own});
const skillById=Object.fromEntries(roster.flatMap(r=>r.skills.map(s=>[s.id,s])));
// Skills that travel. A snared fighter cannot start them.
const mobility=['flash','veil','recoil','drift','ahead','zip'];
const styleOf=p=>roster[p.hero].style;
const clamp=(x,m,M)=>Math.max(m,Math.min(M,x)), len=(x,z)=>Math.hypot(x,z);
const STILL=()=>({x:0,z:0,bow:false,guard:false,guardTap:false,atk:false,jump:false,dash:false,breaker:false,swap:false,skill:-1});
const STEP=1/60;
// Normalized blade contacts drive damage, weapon poses and the move viewer.
const moveTable=roster.map(r=>{
 const melee=(id,duration,hits,reach,cone,damage,push=8,breaker=false)=>
   ({id,duration,hits,impact:hits[0],reach,cone,damage,push,breaker});
 const opener=melee('swing',.59,[.40],r.reach,35,r.power);
 const follow=melee('follow',.48,[.38],r.reach+.18,35,[15,13,12][r.style],5);
 const finisher=[melee('solar',.88,[.60],3.9,30,27,15,true),
   {id:'frost',duration:.90,hits:[.47],impact:.47,reach:11,cone:0,arc:{begin:.12,end:.80,top:1.45}},
   melee('phantom',.70,[.34,.62],3.45,40,14,3)][r.style];
 const cuts={flash:[2.95,31,25],cleave:[3.35,29,34,12,true],fangs:[2.90,37,13,3],dance:[3.35,180,11,2.6],
   drift:[3.05,40,20,6],bass:[4.3,180,22,13],ahead:[3.1,36,14],ideas:[3.05,38,7,3],zip:[2.6,40,20,13],
   sauce:[3.3,34,24,5,true],crescendo:[3.1,40,7,3],note:[3.1,40,24,6]};
 for(const skill of r.skills){
   const {id,impact,duration}=skill,hits=[impact,...({fangs:[.65],dance:[.52,.78],ideas:[.5,.76],quarters:[.45,.6,.75],crescendo:[.47,.7]}[id]||[])];
   Object.assign(skill,cuts[id]?melee(id,duration,hits,...cuts[id]):{hits,reach:0,cone:0});
   // Each cut of a Crescendo multiplies the damage of the first.
   if(id==='crescendo')skill.rise=[1,1.5,2.5]
 }
 return {chain:[null,opener,follow,finisher],counter:{...opener,duration:.38}}
});
function moveSpec(p){
 if(p.action==='skill')return roster[p.hero].skills[p.skill]||null;
 if(p.action!=='swing')return null;
 const moves=moveTable[p.hero];
 return p.counterStrike?moves.counter:moves.chain[p.combo]
}
const FEINT={window:12*STEP,recovery:12*STEP};
const canFeint=p=>p.action==='swing'&&p.combo===1&&!p.counterStrike&&p.elapsed+1e-9<FEINT.window;
const DEFENSE={buffer:9*STEP,breakCost:50,breakSeconds:12,breakRadius:4,lateBreak:9*STEP,
  perfect:6*STEP,refund:12,counter:25*STEP,whiff:30*STEP,pressure:1,patience:12};
const canBreak=p=>p.action==='stun'&&p.hitStun&&p.sp>=DEFENSE.breakCost&&p.breakCd<=0;
// The host counts fight ticks. Keep cd in seconds for protocol 11 guests.
const DODGE={max:3,recharge:180,lockout:27,duration:.26,invulnerability:.215};
const dodgeReady=p=>!p.rooted&&!p.cd&&(p.dodgeCharges===undefined?p.sp>=22:p.dodgeCharges>0);
const spareDodge=p=>dodgeReady(p)&&p.dodgeCharges>1;
const dodgeCooldown=p=>Math.max(p.dodgeLockout,p.dodgeCharges?0:p.dodgeRecharge)*STEP;
function spendDodge(p){
 p.dodgeCharges--;
 if(!p.dodgeRecharge)p.dodgeRecharge=DODGE.recharge;
 p.dodgeLockout=DODGE.lockout;
 p.cd=dodgeCooldown(p)
}
function tickDodge(p){
 if(p.dodgeLockout)p.dodgeLockout--;
 if(p.dodgeRecharge>0&&--p.dodgeRecharge===0){
   p.dodgeCharges++;
   if(p.dodgeCharges<DODGE.max)p.dodgeRecharge=DODGE.recharge
 }
 p.cd=dodgeCooldown(p)
}
const strikeCost=[0,11,9,15];
// Arrows from the bow. A quick shot does 15% of a full draw. The damage holds for some metres (heavy, ranged and
// fast style) and falls to half within the next seven. Stun is in ticks for hits in quick succession.
// They never interrupt a skill. Arrows from skills have none of these limits.
const BOW={quick:.15,near:[4,8,4],fade:7,stun:[0,5,3,2,2]};
// Strike, Bow, Guard, Dodge and Jump: true if stamina, a cooldown or a snare rules the move out.
// Keep this in step with player(). A held Bow or Guard is already paid for.
const unavailable=p=>[
  p.sp<(p.counter>0?DEFENSE.refund:strikeCost[(p.combo||p.chain)%3+1]),
  p.action!=='draw'&&(p.sp<17||p.wait>0),
  p.action!=='guard'&&p.sp<7,
  !canBreak(p)&&!dodgeReady(p),
  p.sp<12||p.rooted>0];
// A knockout freezes, then eases from slow motion back to full speed within 0.7 s.
function knockoutPace(g){
 if(g.stage!=='result'||!g.players.some(p=>!p.hp))return 1;
 const t=3.2-g.count;
 return t<.1?.06:Math.min(1,.28+1.2*(t-.1))
}
// Only these bonuses enter the simulation. A missing build is a level playing field.
function cleanBuild(b){
 const bounded=(v,min,max)=>Number.isInteger(v)?clamp(v,min,max):min;
 const slots=(a,min,max)=>[0,1,2].map(j=>bounded(Array.isArray(a)?a[j]:null,min,max));
 return {power:bounded(b?.power,0,8),guard:bounded(b?.guard,0,8),speed:bounded(b?.speed,0,8),
   skills:slots(b?.skills,1,5),paths:slots(b?.paths,0,1)}
}
function skillCost(p,j){
 const rank=p.build?.skills[j]??1;
 return roster[p.hero].skills[j].cost-(rank-1)-(rank>=3&&p.build.paths[j]===1?3:0)
}
function skillCooldown(p,j){
 const rank=p.build?.skills[j]??1,base=roster[p.hero].skills[j].cd;
 const discount=(rank>=3&&p.build.paths[j]===0?12:0)+(rank===5?10:0);
 return base*(100-discount)/100
}
// watch is for tools: watch.damage(target, move, amount, time, burn) after every loss of health and
// watch.moves(inputs, time) with what each fighter does in a step, including computer players.
function createDuel(pair=[0,1],builds=[],watch=null){
 const valid=n=>Number.isInteger(n)&&n>=0&&n<roster.length;
 const heroes=Array.isArray(pair)&&[2,4].includes(pair.length)&&[...pair].every(valid)&&
   new Set(pair).size===pair.length?[...pair]:[0,1];
 const size=heroes.length/2,team=size===2,teamOf=i=>Math.floor(i/size);
 const loadouts=heroes.map((_,i)=>cleanBuild(builds?.[i])),uses=heroes.map(()=>[0,0,0]);
 const strikes=[],releases=[],contacts=[];
 // Private input state stays on the authority. Only remaining time is drawn on the guest.
 // lag counts how many ticks each player's screen is behind. held keeps the blows waiting for it.
 let serial=0,evt=0,brains,pressed,guardDown,queues,past,opponents,orbit,lag,held,tapped,lifted;
 const g={stage:'ready',clock:75,round:1,t:0,count:3,score:[0,0],players:[],arrows:[],traps:[],fx:[],winner:-1};
 const stats=p=>roster[p.hero];
 const ability=p=>p.action==='skill'?stats(p).skills[p.skill].id:'';
 const dist=(a,b)=>len(a.x-b.x,a.z-b.z);
 const rival=p=>g.players[p.target];
 function reset(){
   g.stage='ready'; g.count=2.75; g.clock=75; g.winner=-1; g.arrows=[]; g.traps=[]; g.fx=[];
   pressed=[];guardDown=[];queues=heroes.map(()=>({}));past=heroes.map(()=>[]);orbit=[];
   lag=heroes.map(()=>0);held=[];tapped=[];lifted=[];
   brains=heroes.map((hero,i)=>({next:0,move:STILL(),until:0,side:i?1:-1}));
   g.players=heroes.map((hero,i)=>({i,hero,target:i^size,build:loadouts[i],uses:uses[i],
     x:team?(i%2?3:-3):0,y:0,z:teamOf(i)?-7:7,yaw:teamOf(i)?Math.PI:0,hp:roster[hero].life,sp:100,hit:0,
     attackYaw:null,hitStun:false,stunId:0,breakCd:0,counter:0,counterStrike:false,flurry:0,pressure:0,
     react:'',reactTime:0,reactSide:1,
     dodgeCharges:DODGE.max,dodgeRecharge:0,dodgeLockout:0,dodgeQueued:false,dashLead:0,perfected:false,dashX:0,dashZ:0,finishLanded:false,
     combo:0,queued:false,chainTime:0,chain:0,skill:-1,cool:[0,0,0],rooted:0,boost:0,afloat:0,moveX:0,moveZ:0,vy:0,action:'idle',phase:0,charge:0,elapsed:0,
     duration:0,cd:0,wait:0,rest:0,kx:0,kz:0,dx:0,dz:0,inv:0}));
   opponents=g.players.map(p=>g.players.filter(q=>teamOf(q.i)!==teamOf(p.i)))
 }
 reset();
 const face=(p,o)=>p.yaw=Math.atan2(p.x-o.x,p.z-o.z);
 function retarget(p,swap=false){
   if(!team||(!swap&&rival(p).hp))return;
   const next=opponents[p.i].find(q=>q.hp&&q.i!==p.target);
   if(next){p.target=next.i;if(p.hp)face(p,next)}
 }
 function fx(type,p,amount=0,x=p.x,z=p.z,y=p.y+1.2,details){
   g.fx.push({id:++evt,type,i:p.i,hero:p.hero,x,y,z,amount,at:g.t,...details});
   if(g.fx.length>24)g.fx.shift()
 }
 function react(p,kind,side){
   p.react=kind;p.reactTime=.24;p.reactSide=side
 }
 function set(p,action,duration=0){
   p.combo=0;p.queued=false;p.chainTime=0;p.chain=0;
   p.attackYaw=null;p.hitStun=p.dodgeQueued=p.counterStrike=false;
   if(action!=='idle'&&action!=='guard')p.stunId=0;
   if(action!=='idle'&&action!=='dash')p.counter=0;
   if(action==='dash'){p.perfected=false;p.dashX=p.x;p.dashZ=p.z}
   p.action=action;p.phase=0;p.elapsed=0;p.duration=duration;p.skill=-1;
   if(action!=='draw'&&action!=='shoot')p.charge=0
 }
 function fatigue(p,amt){p.sp=Math.max(0,p.sp-amt);p.rest=.52}
 // Each dash may earn at most one stamina bonus. A skill's invulnerability never counts.
 function onTime(p){
   return p.action==='dash'&&!p.perfected&&p.inv>0&&p.dashLead+p.elapsed+1e-9<DEFENSE.perfect
 }
 function perfect(p){
   if(!onTime(p))return;
   p.perfected=true;p.counter=DEFENSE.counter;p.sp=Math.min(100,p.sp+DEFENSE.refund);
   fx('perfect',p,DEFENSE.refund)
 }
 // Do not let player update order cancel a simultaneous attack or charge a break twice.
 function release(p){
   if(!p.hp||p.breakCd||p.sp<DEFENSE.breakCost)return;
   p.stunId=0;
   fatigue(p,DEFENSE.breakCost);p.breakCd=DEFENSE.breakSeconds;
   set(p,'idle');p.kx=p.kz=0;p.rooted=0;p.inv=.32;p.pressure=p.flurry=0;
   for(const o of opponents[p.i]){
     const d=dist(p,o);
     if(!o.hp||team&&d>DEFENSE.breakRadius)continue;
     if(releases.includes(o)){
       p.kx+=11*(p.x-o.x)/(d||1);p.kz+=11*(p.z-o.z)/(d||1)
     }else if(d<=DEFENSE.breakRadius&&d>0&&o.inv<=0){
       set(o,'stun',.32);o.kx=15*(o.x-p.x)/d;o.kz=15*(o.z-p.z)/d;
       p.kx-=8*(o.x-p.x)/d;p.kz-=8*(o.z-p.z)/d
     }
   }
   fx('breaker',p)
 }
 function whiff(p){
   if(p.action!=='swing'||p.combo!==3||p.finishLanded)return;
   // Replaces the tail of the missed strike. Recovery itself cannot be cancelled.
   set(p,'recover',DEFENSE.whiff);p.rest=Math.max(p.rest,DEFENSE.whiff);
   fx('whiff',p)
 }
 const equippedDamage=(o,p,n)=>Math.round(n*(100+o.build.power)*(100-p.build.guard)/10000);
 function damage(o,p,n,sword,push=sword?8:4,breaker=false,attackYaw=o.yaw,point=null,move=''){
   if(teamOf(o.i)===teamOf(p.i)||p.inv>0||p.hp<=0)return 'miss';
   if(o.boost>0)n=Math.round(n*1.2);
   n=equippedDamage(o,p,n);
   const d=dist(p,o)||1,dx=(p.x-o.x)/d,dz=(p.z-o.z)/d;
   const heavy=breaker||n>=25, offset=dx*Math.cos(attackYaw)-dz*Math.sin(attackYaw);
   const side=Math.abs(offset)<.01?(o.combo===2?-1:1):Math.sign(offset);
   const contact=(type,amount=0)=>fx(type,p,amount,point?.x??p.x-dx*.22,point?.z??p.z-dz*.22,
      point?.y??p.y+1.05,{attackYaw,heavy:heavy&&amount>0,...(point&&{source:o.i})});
   const defense=ability(p);
   if((defense==='calm'||defense==='called')&&p.phase<.88){
     // Read the attack, turn it aside and have the next word. Haluk saw it coming and hits harder for it.
     if(defense==='called'){p.boost=skillById.called.amount;fx('called',p)}
     if(sword&&o.hp>0){set(o,'stun',.42);o.kx=-dx*5;o.kz=-dz*5;react(o,'deflect',-side)}
     set(p,'idle');p.counter=DEFENSE.counter;p.sp=Math.min(100,p.sp+15);
     react(p,'parry',side);contact('parry');return 'parry'
   }
   // A fresh parry catches Drift and False Note before the blade gets behind a held guard.
   // Read the committed move even if a simultaneous hit has stunned the attacker.
   const guarding=p.action==='guard',parrying=guarding&&p.elapsed<.19;
   if((guarding&&(move!=='drift'&&move!=='note'||parrying))||defense==='mirror'){
     p.stunId=0;
     if(!breaker&&parrying){
       if(sword&&o.hp>0){set(o,'stun',.58);o.kx=-dx*7;o.kz=-dz*7;react(o,'deflect',-side)}
       react(p,'parry',side);contact('parry');return 'parry'
     }
     const cost=sword?24:16;
     if(!breaker&&p.sp>=cost){
       fatigue(p,cost);p.kx=dx*4;p.kz=dz*4;react(p,'block',side);
       if(sword)react(o,'rebound',-side);
       contact('block');return 'block'
     }
     fatigue(p,cost);contact('break');set(p,'stun',.65);p.hitStun=true
   }
   // Successive impacts inside one second use 100%, 67%, 47%, then 33% hitstun.
   // Extra hits during an existing stun never restart its timer.
   p.flurry=p.pressure>0?Math.min(4,p.flurry+1):1;p.pressure=DEFENSE.pressure;
   // Riptide holds on for the whole drag.
   const stunFrames=move==='riptide'?24:(sword?[0,15,10,7,5]:point?.near?BOW.stun:[0,9,6,4,3])[p.flurry];
   // Unsinkable halves the blow and keeps its owner standing. A broken guard still staggers.
   const afloat=p.afloat>0;
   if(afloat){n=Math.ceil(n/2);push*=.3}
   p.hit=1;p.hp=Math.max(+afloat,p.hp-n);p.kx=dx*push;p.kz=dz*push;
   if(!p.hp)set(p,'dead',.62);
   else if(!afloat&&p.action!=='stun'&&!(point?.near&&p.action==='skill')){set(p,'stun',stunFrames*STEP);p.hitStun=true}
   if(p.hitStun&&!p.stunId){
     p.stunId=evt+1;
     queues[p.i].until=g.t+p.duration-p.elapsed+DEFENSE.lateBreak
   }
   watch?.damage?.(p.i,move||point?.originMove,n,g.t,false);
   const outcome=heavy?'heavy':'hit';
   react(p,outcome,side);contact(sword?'cut':'hit',n);return outcome
 }
 function arrow(p,o,originMove,v,damage,spread=0,frost=false,fire=false,near=0){
   const dx=o.x-p.x,dz=o.z-p.z,d=dist(p,o)||.1;
   const a=(p.attackYaw==null?Math.atan2(dx,dz):p.attackYaw+Math.PI)+spread,ux=Math.sin(a),uz=Math.cos(a),fly=Math.max(.02,(d-.38)/v),y=p.y+1.44;
   g.arrows.push({...(watch&&{originMove}),id:++serial,i:p.i,x:p.x+.38*ux,z:p.z+.38*uz,y,vx:v*ux,vz:v*uz,
     vy:(o.y+1.1-y)/fly+4.9*fly,age:0,damage,frost,...(fire&&{fire}),...(near&&{near})})
 }
 // A burning arrow sets the ground alight where it ends, hit or miss.
 function kindle(b){
   const t={x:b.x,z:b.z,i:b.i,life:3,age:0,fire:true};
   arena(t);g.traps.push(t);fx('kindle',g.players[b.i],0,t.x,t.z,.12)
 }
 // Flames hurt through a guard, but never stagger.
 function burn(o,p,n){
   n=equippedDamage(o,p,n);
   const afloat=p.afloat>0;if(afloat)n=Math.ceil(n/2);
   p.hit=Math.max(p.hit,.5);p.hp=Math.max(+afloat,p.hp-n);fx('burn',p,n);
   watch?.damage?.(p.i,'ember',n,g.t,true);
   if(!p.hp)set(p,'dead',.62)
 }
 function pierce(b,p){
   const o=g.players[b.i];g.arrows=g.arrows.filter(a=>a!==b);
   if(p.inv>0){perfect(p);if(b.frost)whiff(o);if(b.fire)kindle(b);return}
   if(b.frost&&o.action==='swing'&&o.combo===3)o.finishLanded=true;
   const foreseen=ability(p)==='called'&&p.phase<.88;
   if((ability(p)==='mirror'||foreseen)&&p.hp>0){
     // Haluk saw the arrow coming too. It goes back, and he hits harder for it.
     if(foreseen){p.boost=skillById.called.amount;fx('called',p)}
     fx('reflect',p,0,b.x,b.z,b.y);
     arrow(p,o,foreseen?'called':'mirror',len(b.vx,b.vz),b.damage,0,b.frost,b.fire)
   }else{
     const hp=p.hp,far=b.near?Math.max(0,b.age*len(b.vx,b.vz)-b.near):0;
     damage(o,p,Math.round(b.damage*Math.max(.5,1-.5*far/BOW.fade)),false,4,false,Math.atan2(-b.vx,-b.vz),b);
     if(b.frost&&hp>p.hp)fx('ice',p,0,p.x,p.z,p.y+1.2,{source:b.i});
     if(b.fire)kindle(b)
   }
 }
 function missiles(h){
   const prev=g.arrows;g.arrows=[];
   for(const b of prev){
     if(held.some(c=>c.from===b)){g.arrows.push(b);continue}
     const o=g.players[b.i];b.age+=h;
     b.x+=b.vx*h;b.z+=b.vz*h;b.y+=b.vy*h-4.9*h*h;b.vy-=9.8*h;
     let p=null;
     for(const q of opponents[b.i]){
       if(team&&!q.hp||b.y<=q.y+.05||b.y>=q.y+2.03)continue;
       if(onTime(q)&&len(q.dashX-b.x,q.dashZ-b.z)<.58)perfect(q);
       if(dist(q,b)<.58){p=q;break}
     }
     if(p){if(deliver(p,()=>pierce(b,p),b))g.arrows.push(b)}
     else if((!b.frost||b.age*len(b.vx,b.vz)<11)&&b.age<1.8&&b.y>0&&len(b.x,b.z)<19)g.arrows.push(b);
     else if(b.frost)whiff(o);
     else if(b.fire)kindle(b)
   }
 }
 function snares(h){
   g.traps=g.traps.filter(t=>{
     t.life-=h;t.age+=h;
     const targets=opponents[t.i],o=g.players[t.i],beat=Math.round(t.age*60)%30===0; // twice a second
     if(t.late){
       if(t.life>0)return true;
       fx('deadline',o,0,t.x,t.z,.12);
       for(const q of targets){
         if(dist(q,t)<=1.7&&q.y<.9)deliver(q,()=>{
           if(q.y<.9&&['hit','heavy'].includes(damage(o,q,skillById.deadline.amount,false,3,false,o.yaw,null,'deadline'))&&q.hp)q.rooted=1
         },t)
       }
       return false
     }
     if(t.wave){
       // It rolls straight on and breaks over anyone still standing in its way.
       t.x+=9.5*t.dx*h;t.z+=9.5*t.dz*h;
       let splash=false;
       for(const q of targets){
         const x=q.x-t.x,z=q.z-t.z;
         if(q.hp>0&&q.y<.8&&Math.abs(x*t.dx+z*t.dz)<.6&&Math.abs(x*t.dz-z*t.dx)<1.9){
           if(q.inv>0)perfect(q);
           else{
             deliver(q,()=>{if(q.y<.8&&['hit','heavy'].includes(damage(o,q,skillById.wave.amount,false,0,false,o.yaw,null,'wave'))){q.kx=17*t.dx;q.kz=17*t.dz}},t);
             splash=true
           }
         }
       }
       if(splash){fx('splash',o,0,t.x,t.z,.12);return false}
       return t.life>0&&len(t.x,t.z)<13.5
     }
     if(t.tide){
       // It grabs once. A guard or a dodge later on still digs the heels in.
       const q=g.players[t.target]??rival(o),d=dist(q,o);
       if(team&&(!q.hp||!o.hp))return false;
       if(t.age<1.5*h&&d<=8&&q.y<.8)deliver(q,wait=>{
         t.held=q.y<.8&&['hit','heavy'].includes(damage(o,q,skillById.riptide.amount,false,0,false,o.yaw,null,'riptide'));t.life+=wait*h
       },o);
       if(t.held&&d>2.1&&q.y<.8&&q.inv<=0&&q.action!=='guard'){
         const v=Math.min(17*h,d-2.1)/d;q.x+=(o.x-q.x)*v;q.z+=(o.z-q.z)*v
       }
       return t.life>0
     }
     if(t.fire){
       if(beat)for(const q of targets){
         if(q.hp>0&&q.y<.5&&q.inv<=0&&dist(q,t)<=1.4)burn(o,q,4)
       }
       return t.life>0
     }
     if(t.camp){
       if(targets.some(q=>q.hp>0&&q.y<.4&&dist(q,t)<.95)){fx('douse',o,0,t.x,t.z,.12);return false}
       const n=Math.min(skillById.camp.amount/10,stats(o).life-o.hp); // ten times in five seconds
       if(beat&&n>0&&o.hp>0&&dist(o,t)<=2.2){o.hp+=n;fx('warm',o,n)}
       return t.life>0
     }
     if(t.life<=0)return false;
     if(t.age>=.38)for(const q of targets){
       if(q.inv<=0&&q.y<.38&&dist(q,t)<=1.3&&q.hp>0){
         q.rooted=skillById.snare.amount;fx('snare',q,0,t.x,t.z,.12);return false
       }
     }
     return true
   })
 }
 function canCast(p,j){
   if(!Number.isInteger(j)||j<0||j>2||p.cool[j]>0||p.y>0||p.vy!==0)return false;
   const k=stats(p).skills[j];
   return p.sp>=skillCost(p,j)&&(!p.rooted||!mobility.includes(k.id))
 }
 function cast(p,j,side){
   // An Encore plays the skill before it. Only its own slot pays and recharges.
   const encore=stats(p).skills[2].id==='encore',again=encore&&j===2,slot=again?p.encore??0:j,k=stats(p).skills[slot];
   set(p,'skill',k.duration);p.skill=slot;
   p.cool[j]=skillCooldown(p,j);fatigue(p,skillCost(p,j));p.uses[j]++;
   // Only a fighter with an Encore remembers what he played.
   if(again)fx('encore',p);else if(encore)p.encore=j;
   if(['flash','cleave','fangs','fan','recoil','snare','sauce','crescendo','note'].includes(k.id))p.attackYaw=p.yaw;
   if(k.id==='veil'){
     const dir=side===0?(p.x*Math.cos(p.yaw)-p.z*Math.sin(p.yaw)>0?-1:1):Math.sign(side);
     p.dx=dir*Math.cos(p.yaw);p.dz=-dir*Math.sin(p.yaw);
     p.inv=k.duration;fx('smoke',p)
   }
   else if(['fan','recoil','quarters','ember'].includes(k.id))fx('draw',p);
   else if(k.id==='camp')fx('flint',p);
   else if(k.id==='zip')fx('hook',p);
   else if(k.id==='mirror')fx('guard',p);
   else if(k.id==='calm'||k.id==='called')fx('calm',p);
   else if(k.id==='nap')fx('nap',p);
   else if(k.id==='rollback')p.inv=.3;
   else if(k.id==='drift'||k.id==='ideas'){
     // The stick picks the side. Without it, turn towards the open deck.
     // Keep the orbit around this opponent even if the aim lock changes mid-Drift.
     const o=orbit[p.i]=rival(p);
     p.dx=side===0?(p.x*Math.cos(p.yaw)-p.z*Math.sin(p.yaw)>0?-1:1):Math.sign(side);
     p.dz=Math.max(2.35,dist(p,o)-4.2);fx('rush',p)
   }
 }
 // Sample the same jump in combat and slow motion without queuing another impact.
 function leap(p,{begin,end,top},was=p.phase){
   if(was<begin&&p.phase>=begin)fx('jump',p);
   const v=clamp((p.phase-begin)/(end-begin),0,1);
   p.y=4*top*v*(1-v);p.vy=v>0&&v<1?4*top*(1-2*v)/((end-begin)*p.duration):0;
   return v
 }
 function technique(p,was,h){
   const k=stats(p).skills[p.skill],u=p.phase;
   const cross=f=>was<f&&u>=f;
   const ramp=(q,from,to)=>{const v=clamp((q-from)/(to-from),0,1);return v*v*(3-2*v)};
   const glide=(from,to,metres)=>(ramp(u,from,to)-ramp(was,from,to))*metres/h;
   let forward=0;
   if(k.id==='recoil'){leap(p,k.arc,was);forward=glide(k.arc.begin,k.arc.end,-3.6)}
   if(k.id==='flash'){
     if(cross(.14))fx('rush',p);
     forward=glide(.14,k.impact,4.35)
   }
   if(k.id==='veil'){
     const speed=glide(.04,.93,4.35);p.moveX=p.dx*speed;p.moveZ=p.dz*speed;
     if(cross(.91))fx('smoke',p)
   }
   if(k.id==='cleave')forward=glide(.32,.62,.48);
   if(k.id==='fangs')forward=glide(.08,.65,.7);
   if(k.id==='dance')forward=glide(.08,.78,.6);
   if(k.id==='sauce')forward=glide(.24,.6,1.7);
   if(k.id==='crescendo')forward=glide(.08,.7,.9);
   if(k.id==='note'){
     // The first step is the lie. The cut comes late.
     if(cross(.2)){fx('feint',p);p.inv=.3}
     forward=glide(.34,k.impact,1.9)
   }
   // Four slow breaths. Anything that staggers him ends the nap.
   if(k.id==='nap')for(const f of [.3,.5,.7,.9]){
     const n=Math.min(k.amount/4,stats(p).life-p.hp);
     if(cross(f)&&n>0){p.hp+=n;fx('warm',p,n)}
   }
   if(k.id==='bass'){leap(p,k.arc,was);forward=glide(k.arc.begin,k.arc.end,.9)}
   const o=k.id==='drift'?orbit[p.i]:rival(p),d=dist(p,o)||1;
   if(k.id==='drift'){
     // An arc around the rival that tightens to sword range. The cut commits at the end.
     const a=Math.atan2(p.x-o.x,p.z-o.z)+p.dx*2.4*Math.min(1,4/d)*(ramp(u,.06,.6)-ramp(was,.06,.6)),
       r=p.dz+(d-p.dz)*(1-ramp(u,.06,.6))/Math.max(1e-6,1-ramp(was,.06,.6));
     if(was<.6){p.moveX=(o.x+r*Math.sin(a)-p.x)/h;p.moveZ=(o.z+r*Math.cos(a)-p.z)/h}
     if(cross(.6))p.attackYaw=p.yaw
   }
   if(k.id==='ideas')for(const [from,to,turn] of [[.04,.2,.95],[.3,.46,-.95],[.56,.72,.3]]){
     const v=glide(from,to,1.25),yaw=p.yaw+turn*p.dx;p.moveX-=v*Math.sin(yaw);p.moveZ-=v*Math.cos(yaw)
   }
   if(k.id==='ahead'){
     if(cross(.36)){
       const s=(d>7.5?5:d+1.9)/d;fx('smoke',p);p.inv=.12;
       p.x+=(o.x-p.x)*s;p.z+=(o.z-p.z)*s;arena(p);fx('smoke',p)
     }
     if(cross(.5))p.attackYaw=p.yaw
   }
   if(k.id==='zip'){
     // The hook bites, the rope goes tight and carries him over traps and low waves.
     if(cross(k.arc.begin)){p.attackYaw=p.yaw;p.dz=clamp(d-1.75,0,5.7);fx('rush',p)}
     leap(p,k.arc,was);forward=glide(k.arc.begin,k.impact,p.dz)
   }
   if(k.id==='afloat'&&cross(k.impact)){p.afloat=k.amount;fx('afloat',p)}
   if(k.id==='promotion'&&cross(.5)){p.boost=k.amount;p.sp=Math.min(100,p.sp+20);fx('crown',p)}
   if(k.id==='rollback'&&cross(.4)){
     const [x,z,hp]=past[p.i][0]||[p.x,p.z,p.hp],back=clamp(hp-p.hp,0,k.amount);
     fx('undo',p);p.x=x;p.z=z;p.hp+=back;p.rooted=p.kx=p.kz=0;fx('undo',p,back)
   }
   if(forward){const yaw=p.attackYaw??p.yaw;p.moveX=-forward*Math.sin(yaw);p.moveZ=-forward*Math.cos(yaw)}
   queueImpact(p,was)
 }
 function queueImpact(p,was){
   const spec=moveSpec(p);
   for(let part=0;part<spec.hits.length;part++){
     const hit=spec.hits[part];
     if(was<hit&&p.phase>=hit)strikes.push({i:p.i,id:spec.id,spec,part,
        attackYaw:p.attackYaw,counter:p.counterStrike})
   }
 }
 // Decide every strike against the same post-movement positions. Deliver all
 // reactions afterwards, so one player's stun cannot turn another queued cut.
 const level=(p,q,id)=>Math.abs(q.y-p.y)<(id==='bass'?.45:1.32);
 function resolve({i,id,charge,spec,part,attackYaw,counter}){
   const p=g.players[i],o=rival(p),yaw=attackYaw??p.yaw;
   if(id==='solar'||id==='phantom'||id==='frost')
     fx(id,p,0,p.x,p.z,p.y+1.2,{attackYaw:yaw});
   if(spec?.damage){
     const {reach,cone,push,breaker}=spec,n=Math.round(spec.damage*(spec.rise?.[part]??1));
     const sy=Math.sin(yaw),cy=Math.cos(yaw),minDot=Math.cos(cone*Math.PI/180);
     const inside=(q,x,z)=>{
       const dx=p.x-x,dz=p.z-z,r=len(dx,dz);
       return r<=reach+1e-9&&level(p,q,id)&&
         (cone===180||dx*sy+dz*cy>=r*minDot-1e-9)
     };
     if(id!=='swing')fx(id==='bass'?'bass':'swing',p);
     // A single sweep can catch both opponents, but can only miss once.
     const trace={attackYaw:yaw,reach,cone,move:id,counter,part};
     let connected=false;
     for(const q of opponents[i]){
       if(!q.hp)continue;
       const hit=inside(q,q.x,q.z);
       if(onTime(q)&&(hit||inside(q,q.dashX,q.dashZ)))perfect(q);
       if(!hit||q.inv>0)continue;
       connected=true;
       contacts.push({p,o:q,n,push,breaker,landed:true,trace:{...trace}})
     }
     if(!connected)contacts.push({p,o,landed:false,trace});
     return
   }
   switch(id){
     case 'frost':fx('loose',p);arrow(p,o,id,36,25,0,true);break;
     case 'bow':arrow(p,o,id,21+18*charge,Math.round(stats(p).arrow*(BOW.quick+(1-BOW.quick)*charge)),0,false,false,BOW.near[styleOf(p)]);fx('loose',p,0,p.x,p.z,p.y+1.2,{charge});break;
     case 'fan':
       for(const a of [-.21,0,.21])arrow(p,o,id,33,Math.round(skillById.fan.amount*(a===0?1:.55)),a);
       fx('loose',p);break;
     case 'recoil':arrow(p,o,id,37,skillById.recoil.amount);fx('loose',p);break;
     case 'quarters':arrow(p,o,id,35,skillById.quarters.amount);fx('loose',p);break;
     case 'ember':arrow(p,o,id,31,skillById.ember.amount,0,false,true);fx('loose',p);break;
     case 'camp':{
       const t={x:p.x-.9*Math.sin(yaw),z:p.z-.9*Math.cos(yaw),i,life:5,age:0,camp:true};
       arena(t);g.traps.push(t);fx('kindle',p,0,t.x,t.z,.12);break
     }
     case 'deadline':{
       // Under the rival's feet, up to nine metres away.
       const k=Math.min(1,9/(dist(p,o)||1)),t={x:p.x+(o.x-p.x)*k,z:p.z+(o.z-p.z)*k,i,life:1.2,age:0,late:true};
       g.traps.push(t);fx('mark',p,0,t.x,t.z,.12);break
     }
     case 'snare':{
       const t={x:p.x-2.25*Math.sin(yaw),z:p.z-2.25*Math.cos(yaw),i,life:6,age:0};
       arena(t);g.traps.push(t);break
     }
     case 'wave':{
       const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
       g.traps.push({x:p.x+1.1*dx,z:p.z+1.1*dz,i,life:1.15,age:0,wave:true,dx,dz});fx('wave',p);break
     }
     case 'riptide':g.traps.push({x:p.x,z:p.z,i,life:.4,age:0,tide:true,held:false,...(team&&{target:o.i})});fx('riptide',p)
   }
 }
 const open=o=>o.action==='idle'||o.action==='draw';
 const over=()=>!g.clock||!opponents[0].some(p=>p.hp)||!opponents[size].some(p=>p.hp);
 // A jump counts from the press too. Lift them once to where their own clock says they are.
 function soar(p){
   for(let n=lifted[p.i]?0:lag[p.i];n-->0&&(p.vy||p.y);){p.vy-=20*STEP;p.y=Math.max(0,p.y+p.vy*STEP);if(!p.y)p.vy=0}
   lifted[p.i]=true
 }
 // Everyone else watches this fight a moment late. A blow they could still defend waits until
 // it has landed on their screen, so what counts is when they pressed, not when that arrived.
 function deliver(o,land,from){
   if(!lag[o.i]||o.inv>0||!open(o)||over()){land(0);return false}
   soar(o);
   const d=dist(o,from)||1;
   fx('touch',o,0,o.x+.22*(from.x-o.x)/d,o.z+.22*(from.z-o.z)/d,o.y+1.05);
   return held.push({o,from,land,wait:0})
 }
 function settle({o,from,land,wait}){
   perfect(o);land(wait);
   // An archer never stopped. The time their rival stood still counts towards the stun.
   if(o.action==='stun'&&!o.elapsed&&!g.players.includes(from))o.elapsed=wait*STEP
 }
 function applyContact({p,o,n,push,breaker,landed,trace}){
   landed&&=o.inv<=0&&level(p,o,trace.move);
   if(landed&&(trace.move==='solar'||trace.move==='phantom'))p.finishLanded=true;
   trace.outcome=landed?damage(p,o,n,true,push,breaker,trace.attackYaw,null,trace.move):'miss';
   if(trace.move==='sauce'&&['hit','heavy'].includes(trace.outcome)&&o.hp){o.rooted=skillById.sauce.amount;fx('stuck',o,0,o.x,o.z,.12)}
   fx('trace',p,0,p.x,p.z,p.y+1.05,trace);
   if(!landed&&(trace.move==='solar'||(trace.move==='phantom'&&trace.part===1)))whiff(p)
 }
 // Tap after the first quarter of a swing to queue one follow-up. A single
 // continuous press never advances the chain, even across a recovery frame.
 function strike(p,n){
   const riposte=n===1&&p.counter>0;
   const table=moveTable[p.hero];
   set(p,'swing',(riposte?table.counter:table.chain[n]).duration);
   p.attackYaw=p.yaw;p.finishLanded=false;p.counterStrike=riposte;
   if(riposte){p.inv=0;fx('counter',p)}
   p.combo=n;fatigue(p,riposte?DEFENSE.refund:strikeCost[n]);fx(n===3&&styleOf(p)===1?'draw':'swing',p)
 }
 function swing(p,was,tap){
   const n=p.combo,u=p.phase;
   queueImpact(p,was);
   if(n<3&&tap&&u>=.25&&p.sp>=strikeCost[n+1])p.queued=true;
   if(u>=1){
     const next=p.queued&&p.sp>=strikeCost[n+1];
     set(p,'idle');
     if(next)strike(p,n+1);
     else if(n<3){p.chain=n;p.chainTime=.34}
   }
 }
 function player(p,a,h){
   const s=stats(p),stepDown=t=>t<=h+1e-9?0:t-h;
   for(const k of ['rest','wait','inv','rooted','boost','afloat','breakCd','pressure','counter'])p[k]=stepDown(p[k]);
   for(let j=0;j<3;j++)p.cool[j]=stepDown(p.cool[j]);
   p.hit=Math.max(0,p.hit-4.5*h);
   p.reactTime=stepDown(p.reactTime);if(!p.reactTime)p.react='';
   let was=p.phase;
   p.elapsed+=h;p.phase=p.duration?Math.min(1,(p.elapsed+1e-10)/p.duration):0;
   p.chainTime=stepDown(p.chainTime);if(!p.chainTime)p.chain=0;
   let tap=a.atk===true&&!pressed[p.i];pressed[p.i]=a.atk===true;
   // A guest can see hitstun after the host has recovered. Match that hit only,
   // using the host clock. No damage rollback or cancellation of a later action.
   if(p.stunId&&g.t>queues[p.i].until+1e-9)p.stunId=0;
   const tagged=a.breaker===true&&a.hitToken>0;
   if(tagged&&a.hitToken===p.stunId&&(p.action==='idle'||p.action==='guard')&&
      p.hp>0&&!p.breakCd&&p.sp>=DEFENSE.breakCost){
     releases.push(p);p.moveX=p.moveZ=0;return
   }
   // Sample once. Nine ticks before recovery through its last frame, keep the most recent direction.
   const recovering=p.action==='stun'&&p.phase>=1;
   const chord=p.action==='stun'&&(a.breaker===true||(a.guard===true&&a.dash===true));
   const saved=recovering&&p.dodgeQueued&&!chord?queues[p.i]:null;
   if(p.action==='stun'){
     if(chord){
       // The chord supersedes a queued dodge, including when the breaker is unavailable.
       p.dodgeQueued=false;
       if((!tagged||a.hitToken===p.stunId)&&canBreak(p)){releases.push(p);p.moveX=p.moveZ=0;return}
     }
     if(!chord&&!recovering&&a.dash===true&&p.duration-p.elapsed<=DEFENSE.buffer+1e-9){
       p.dodgeQueued=true;Object.assign(queues[p.i],{x:a.x,z:a.z,at:g.t})
     }
   }
   if(p.action==='dash'&&p.counter>0&&tap&&p.sp>=DEFENSE.refund)set(p,'idle');
   const guardTap=a.guardTap===true||(!guardDown[p.i]&&a.guard===true);
   guardDown[p.i]=a.guard===true;
   if(canFeint(p)&&guardTap&&!a.dash&&!a.breaker){
     const yaw=p.attackYaw;
     set(p,'feint',FEINT.recovery);p.attackYaw=yaw;
     p.rest=Math.max(p.rest,FEINT.recovery);fx('feint',p)
   }
   if(p.action==='swing'){swing(p,was,tap);tap=false}
   if(p.action==='dead'){
     // The fight continues after one elimination. Let the body fall and slide
     // without becoming an obstacle or holding up a surviving teammate.
     p.moveX=p.moveZ=0;p.y=Math.max(0,p.y-6*h);p.vy=p.y?-6:0;
     p.x+=p.kx*h;p.z+=p.kz*h;p.kx*=.85;p.kz*=.85;arena(p);
     return
   }
   if(p.phase>=1)set(p,'idle');
   // Recheck charges, snare and cooldown on the first legal frame. Never auto-repeat.
   const buffered=!!saved&&a.dash!==true&&dodgeReady(p);
   const input=buffered?saved:a;
   const side=Number.isFinite(input.x)?clamp(input.x,-1,1):0,forward=Number.isFinite(input.z)?clamp(input.z,-1,1):0;
   const im=Math.max(1,len(side,forward)),
     ax=(side*Math.cos(p.yaw)-forward*Math.sin(p.yaw))/im,az=(-side*Math.sin(p.yaw)-forward*Math.cos(p.yaw))/im;
   if((p.action==='idle'||p.action==='guard'||p.action==='draw')&&!buffered&&canCast(p,a.skill)){
     cast(p,a.skill,side);was=0
   }
   const dodge=!chord&&(a.dash===true||buffered)&&dodgeReady(p);
   if(p.action==='guard'){
     if(a.guard!==true||dodge||p.sp<1)set(p,'idle');
     else fatigue(p,4*h)
   }
   if(p.action==='draw'){
     p.charge=Math.min(1,p.charge+h/s.draw);
     if(dodge)set(p,'idle');
     else if(a.bow!==true){
       strikes.push({i:p.i,id:'bow',charge:p.charge});set(p,'shoot',.29);p.wait=.57
     }
   }
   if(p.action==='idle'){
     if(!dodge&&a.jump===true&&p.y<=0&&p.sp>=12&&!p.rooted){
       p.stunId=0;p.vy=8.2;fatigue(p,12);fx('jump',p);lifted[p.i]=false;
       if(held.some(c=>c.o===p))soar(p)
     }
     if(dodge){
       set(p,'dash',DODGE.duration);p.dashLead=(buffered?g.t-saved.at:0)+lag[p.i]*h;p.inv=DODGE.invulnerability;spendDodge(p);
       const m=len(ax,az);p.dx=m>.1?ax/m:Math.sin(p.yaw);p.dz=m>.1?az/m:Math.cos(p.yaw);fx('dash',p)
     }else if(a.guard===true&&p.sp>=7&&p.y===0&&p.vy===0){
       // The press may be older than the news of it, but never older than this moment of freedom.
       const free=p.elapsed;set(p,'guard');p.elapsed=Math.min(free,lag[p.i]*h)
     }
     else if(tap&&p.sp>=(p.counter>0?DEFENSE.refund:strikeCost[p.chain+1]))strike(p,p.chain+1);
     else if(a.bow===true&&p.wait===0&&p.sp>=17){set(p,'draw');fatigue(p,17);fx('draw',p)}
   }
   if(!p.rest&&p.action==='idle')p.sp=Math.min(100,p.sp+25*h);
   const speed=s.speed*(1+p.build.speed/100)*({idle:1,swing:.4,guard:.38,draw:.43,shoot:.4}[p.action]||0);
   const yaw=p.attackYaw??p.yaw;
   const lunge=p.combo===3?(p.phase<.42?3:0):p.combo&&p.phase<.4?(p.combo===2?5:p.counterStrike?6:3.7):0;
   p.moveX=p.action==='dash'?p.dx*14:ax*speed-lunge*Math.sin(yaw);
   p.moveZ=p.action==='dash'?p.dz*14:az*speed-lunge*Math.cos(yaw);
   if(p.combo===3&&styleOf(p)===1){
     const {arc}=moveSpec(p),v=leap(p,arc,was);
     const back=v*(1-v)*6*3.3/((arc.end-arc.begin)*p.duration);
     p.moveX=Math.sin(yaw)*back;p.moveZ=Math.cos(yaw)*back
   }else if(p.action==='skill')technique(p,was,h);
   else {p.vy-=20*h;p.y=Math.max(0,p.y+p.vy*h);if(p.y===0)p.vy=0}
   if(p.rooted)p.moveX=p.moveZ=0;
   p.x+=(p.moveX+p.kx)*h;p.z+=(p.moveZ+p.kz)*h;
   p.kx*=.85;p.kz*=.85
 }
 function arena(p){const r=len(p.x,p.z);if(r>13.5){p.x*=13.5/r;p.z*=13.5/r}}
 function physics(){
   const active=team?g.players.filter(p=>p.hp):g.players;
   for(let pass=0;pass<(team?5:3);pass++){
     for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
       const a=active[i],b=active[j];
       let dx=a.x-b.x,dz=a.z-b.z,d=len(dx,dz);
       if(d<1.5){
         if(d<.001){dx=Math.sin(a.yaw);dz=Math.cos(a.yaw);d=1}
         const f=(1.5-d)*.5/d;
         a.x+=dx*f;a.z+=dz*f;b.x-=dx*f;b.z-=dz*f
       }
     }
     for(const p of active)arena(p)
   }
   for(const p of active)face(p,rival(p))
 }
 // Each practice fighter has a reaction interval rather than reading the rival's inputs.
 function bot(i){
   const p=g.players[i],ai=brains[i],lock=rival(p);
   if(g.t>=ai.next){
     // A little distance hysteresis keeps bots from rapidly flicking between targets.
     const o=team&&opponents[i].find(q=>q.hp&&dist(p,q)+1.25<dist(p,lock))||lock;
     const d=dist(p,o),style=styleOf(p),otherStyle=styleOf(o),has=(j,id)=>stats(p).skills[j].id===id;
     const a=STILL(),r=Math.random(),ready=j=>canCast(p,j);
     a.swap=o!==lock;
     ai.next=g.t+(style===2?.11+Math.random()*.09:.15+Math.random()*.14);
     if(Math.random()<.17)ai.side=-ai.side;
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
       else if((tell==='calm'||tell==='called')&&o.phase<.68&&d<4&&r<.8){a.x=ai.side;a.z=-.4}
       else if(tell==='riptide'&&o.phase>.12&&o.phase<.45&&d<8&&p.sp>=16&&r<.5){a.guard=true;ai.until=g.t+.2}
       else if(o.afloat>.3&&d<4.2&&r<.55){a.z=-.8;a.x=.6*ai.side}
       else if(g.t<ai.until)a.guard=true;
       else if(otherStyle===0&&o.combo===3&&o.phase>.2&&o.phase<.6&&d<4.5&&dodgeReady(p)&&r<.56)a.dash=true;
       // Merve lacks a movement skill, so she rolls away from close attacks more often.
       else if(style===1&&danger&&dodgeReady(p)&&r<(has(1,"promotion")?.5:.4))a.dash=true;
       else if(p.chainTime>0&&d<3.5&&r<.62)a.atk=true;
       else if(g.traps.some(t=>(t.late||t.fire)&&teamOf(t.i)!==teamOf(i)&&dist(t,p)<1.9)&&!p.rooted&&r<.7){a.dash=dodgeReady(p);a.x=ai.side;a.z=.4}
       else if(g.traps.some(t=>!t.late&&!t.tide&&!t.fire&&!t.camp&&teamOf(t.i)!==teamOf(i)&&dist(t,p)<(t.wave?3.4:2.4))&&!p.rooted&&r<.58){a.jump=true;a.z=1}
       else if(style===0&&(has(0,'calm')?(danger||incoming)&&r<.2:has(0,'called')?danger&&r<.2||incoming&&r<.74:(incoming||windup)&&r<.74)&&ready(0))a.skill=0;
       // Haluk naps when nobody can reach him.
       else if(has(1,'nap')&&ready(1)&&d>6.5&&!incoming&&!windup&&p.hp<stats(p).life-14&&r<.6)a.skill=1;
       else if(has(1,'rollback')&&ready(1)&&past[i][0]?.[2]-p.hp>=12&&r<.75)a.skill=1;
       else if(has(1,'afloat')&&ready(1)&&danger&&r<(p.hp<60?.7:.25))a.skill=1;
       else if(has(0,'drift')&&(incoming||o.action==='guard')&&d<8&&ready(0)&&r<.5){a.skill=0;a.x=ai.side}
       else if(style===2&&((ability(o)==='flash'&&d<7&&o.phase<.56)||(incoming&&r<.8)||(ability(o)==='cleave'&&o.phase<.62&&d<4))&&ready(1)&&has(1,'veil')){a.skill=1;a.x=ai.side}
       else if(style===2&&o.action==='swing'&&o.phase<.42&&d<4&&r<.72&&p.sp>8){a.guard=true;ai.until=g.t+.22}
       else if(style===2&&windup&&d>4){a.x=ai.side;a.z=.57}
       else if((style===2||has(1,'nap')&&otherStyle===1)&&d>3.5&&d<6.7&&spareDodge(p)&&p.sp>=strikeCost[1]&&r<.68){a.dash=true;a.z=1}
       else if((incoming||danger)&&r<.34&&p.sp>8){a.guard=true;ai.until=g.t+.31}
       else if(p.sp<18){a.z=-.6;a.x=.55*ai.side}
       else if(style===0&&d<(has(2,'sauce')?4.7:3.45)&&ready(2)&&(o.action==='guard'||r<.41))a.skill=2;
       else if(style===0&&!has(1,'nap')&&d>3.45&&d<7&&ready(1)&&r<.61)a.skill=1;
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
       }else if(d>5&&!p.wait&&Math.random()<(style===1?.34:has(1,'nap')?.34:style===0?.15:.08))a.bow=true;
       else {a.z=.86;a.x=ai.side*(r<.55?.5:0);if(d>7&&r>.91&&spareDodge(p))a.dash=true}
     }
     ai.move=a
   }
   const out={...ai.move};
   ai.move.atk=ai.move.dash=ai.move.jump=ai.move.breaker=ai.move.swap=false;ai.move.skill=-1;
   return out
 }
 function end(){
   const [a,b]=g.players;
   // Each seat contributes the same share regardless of the fighter's base HP.
   const difference=g.players.reduce((v,p)=>v+(teamOf(p.i)?-1:1)*p.hp/stats(p).life,0);
   const diff=team?(Math.abs(difference)<1e-9?0:difference):a.hp*stats(b).life-b.hp*stats(a).life;
   g.winner=diff>0?0:diff<0?1:-1;
   if(g.winner>=0)g.score[g.winner]++;
   g.stage='result';g.count=3.2;g.arrows=[];g.traps=[];
   fx('round',a)
 }
 function tick(inputs=[]){
   const h=STEP;
   if(g.stage==='over')return;
   g.t+=h;
   if(g.stage==='ready'){
     g.count-=h;
     if(g.count<=0){g.stage='fight';g.count=0;fx('fight',g.players[0])}
     return
   }
   if(g.stage==='result'){
     // Play out the deciding move, the knockback and the fall. Strikes are only
     // resolved during the fight, so nothing here can deal damage.
     const v=h*knockoutPace(g);
     for(const p of g.players){
       if(p.action==='dead')p.phase=Math.min(1,p.phase+v/.62);
       else if((p.action==='swing'||p.action==='skill')&&p.phase<1){
         p.elapsed+=v;p.phase=Math.min(1,p.elapsed/p.duration)
       }else set(p,'idle');
       p.x+=p.kx*v;p.z+=p.kz*v;p.kx*=1-9*v;p.kz*=1-9*v;arena(p);
       const arc=moveSpec(p)?.arc;
       if(p.y>0&&arc)leap(p,arc);
       else {p.y=Math.max(0,p.y-6*v);p.vy=p.y?-6:0}
       p.hit=Math.max(0,p.hit-h*4);
       p.reactTime=Math.max(0,p.reactTime-v);if(!p.reactTime)p.react='';
       p.moveX=p.moveZ=p.rooted=p.counter=0
     }
     g.count-=h;
     if(g.count<=0){if(Math.max(...g.score)>=2)g.stage='over';else {g.round++;reset()}}
     return
   }
   g.clock=Math.max(0,g.clock-h);
   const pl=g.players;
   // Even a delayed contact holds only movement, not the recharge clock.
   for(const p of pl)if(p.hp)tickDodge(p);
   // Plan all turns on the previous state, then move, then apply every queued hit.
   const moves=pl.map(p=>p.hp?(inputs?.[p.i]??bot(p.i)):STILL());
   watch?.moves?.(moves,g.t);
   strikes.length=releases.length=contacts.length=0;
   lag=moves.map(a=>clamp(Math.round((g.t-a.seen)/h)-1||0,0,DEFENSE.patience));
   const answers=({i})=>['guard','dash','jump','breaker'].some(k=>moves[i][k]===true)||moves[i].skill>=0;
   // Shown on their screen, and still no answer.
   held=held.filter(c=>++c.wait<=lag[c.o.i]||settle(c));
   for(const p of pl){
     const a=moves[p.i],blow=held.find(c=>c.o===p);
     if(team&&a.aimAt!==undefined){
       const target=opponents[p.i].find(q=>q.i===a.aimAt&&q.hp>0);
       if(target&&p.target!==target.i){p.target=target.i;face(p,target)}
     }else if(a.swap===true)retarget(p,true);
     // Both fighters hold still around a waiting blow. A tap meanwhile still queues the next cut.
     if(blow&&answers(p))lag[p.i]-=blow.wait;
     else if(blow||moveSpec(p)&&held.some(c=>c.from===p)){tapped[p.i]||=a.atk===true;continue}
     player(p,tapped[p.i]?{...a,atk:true}:a,h);tapped[p.i]=false
   }
   held=held.filter(c=>open(c.o)||settle(c));
   for(const p of releases)release(p);
   physics();
   for(const s of strikes)resolve(s);
   for(const c of contacts)if(c.landed)deliver(c.o,()=>applyContact(c),c.p);else applyContact(c);
   missiles(h);snares(h);
   // Where everyone stood, for the last two seconds. It never leaves the host.
   for(const p of pl){past[p.i].push([p.x,p.z,p.hp]);if(past[p.i].length>120)past[p.i].shift()}
   if(team)for(const p of pl)retarget(p);
   if(over()&&!held.length)end()
 }
 return {g,tick};
}

;
