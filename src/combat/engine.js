const skillById=Object.fromEntries(roster.flatMap(r=>r.skills.map(s=>[s.id,s])));
// Skills that travel. A snared fighter cannot start them.
const mobility=roster.flatMap(r=>r.skills).filter(s=>s.mobile).map(s=>s.id);
const styleOf=p=>roster[p.hero].style;
const clamp=(x,m,M)=>Math.max(m,Math.min(M,x)), len=(x,z)=>Math.hypot(x,z);
const STILL=()=>({x:0,z:0,bow:false,guard:false,guardTap:false,atk:false,jump:false,dash:false,breaker:false,swap:false,skill:-1,aim:0});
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
 // roster.js gives each blade its reach, cone, damage and push, and each skill its contacts.
 for(const skill of r.skills){
   const {id,duration,impact,reach,cone,damage,push,breaker}=skill,hits=skill.hits||[impact];
   Object.assign(skill,damage?melee(id,duration,hits,reach,cone,damage,push,breaker):{hits,reach:0,cone:0})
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
const maxAim=Math.PI/6; // How far a player can turn a shot away from the rival, in radians.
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
   (pair.length===2||new Set(pair).size===4)?[...pair]:[0,1];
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
   if(g.tour)g.stop=Math.max(...g.score);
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
 const bot=createBot({g,team,teamOf,stats,ability,dist,rival,canCast,random:watch?.random,
   brain:i=>brains[i],past:i=>past[i],opponents:i=>opponents[i]});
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
   const price=n;n=equippedDamage(o,p,n);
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
   if(defense==='deal'&&p.phase<.88){
     // He takes half and stays on his feet. The rival pays the full price, wherever they stand.
     n=Math.ceil(n/2);p.hit=.4;p.hp=Math.max(0,p.hp-n);p.kx=dx*2;p.kz=dz*2;
     watch?.damage?.(p.i,move||point?.originMove,n,g.t,false);contact(sword?'cut':'hit',n);
     if(o.hp>0&&o.inv<=0)burn(p,o,price,'deal','paid');
     if(!p.hp)set(p,'dead',.62);
     return 'hit'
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
 function burn(o,p,n,move='ember',type='burn'){
   n=equippedDamage(o,p,n);
   const afloat=p.afloat>0;if(afloat)n=Math.ceil(n/2);
   p.hit=Math.max(p.hit,.5);p.hp=Math.max(+afloat,p.hp-n);fx(type,p,n);
   watch?.damage?.(p.i,move,n,g.t,true);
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
   if(['flash','cleave','fangs','fan','recoil','quarters','snare','sauce','crescendo','note','proper'].includes(k.id))p.attackYaw=p.yaw;
   if(k.id==='proper')p.finishLanded=false;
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
   else if(k.id==='deal'||k.id==='horon')fx(k.id,p);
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
 // What a skill does besides its contacts is one function each in techniques.js. null means it ended early.
 function technique(p,was,h){
   const k=stats(p).skills[p.skill],u=p.phase;
   const cross=f=>was<f&&u>=f;
   const ramp=(q,from,to)=>{const v=clamp((q-from)/(to-from),0,1);return v*v*(3-2*v)};
   const glide=(from,to,metres)=>(ramp(u,from,to)-ramp(was,from,to))*metres/h;
   const o=k.id==='drift'?orbit[p.i]:rival(p),d=dist(p,o)||1;
   const forward=techniques[k.id]?.(p,{k,u,was,h,cross,ramp,glide,o,d,fx,set,arena,leap,life:stats(p).life,past:past[p.i]});
   if(forward===null)return;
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
 const level=(p,q,id)=>Math.abs(q.y-p.y)<(id==='bass'||id==='horon'?.45:1.32);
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
     if(id!=='swing')fx(id==='bass'?'bass':id==='horon'?'stamp':'swing',p);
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
   if(landed&&['solar','phantom','proper'].includes(trace.move))p.finishLanded=true;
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
     cast(p,a.skill,side);was=0;
     // The dummy trial uses a separate field so a previous Bow swipe never rotates a skill.
     if(watch?.trainingAim&&p.i===0&&s.skills[p.skill].id==='quarters'&&Number.isFinite(a.skillAim))
       p.attackYaw=p.yaw-clamp(a.skillAim,-maxAim,maxAim)
   }
   const dodge=!chord&&(a.dash===true||buffered)&&dodgeReady(p);
   if(p.action==='guard'){
     if(a.guard!==true||dodge||p.sp<1)set(p,'idle');
     else fatigue(p,4*h)
   }
   if(p.action==='draw'){
     p.charge=Math.min(1,p.charge+h/s.draw);
     // Aimed by hand, the whole body turns, so the rival can read it. Right is positive, as in x. 0 leaves the aim to arrow().
     const aim=Number.isFinite(a.aim)?clamp(a.aim,-maxAim,maxAim):0;
     p.attackYaw=aim?p.yaw-aim:null;
     if(dodge)set(p,'idle');
     else if(a.bow!==true){
       const yaw=p.attackYaw;
       strikes.push({i:p.i,id:'bow',charge:p.charge});set(p,'shoot',.29);p.attackYaw=yaw;p.wait=.57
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
     if(g.count<=0){if(Math.max(...g.score)>=(g.tour?5:2))g.stage='over';else {g.round++;reset()}}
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
