'use strict';
// Gameplay acceptance cases. Frame zero is the first press. The opponent is never AI.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createDuel,STEP,DEFENSE,roster}=new Function(fs.readFileSync(path.join(__dirname,'../v08/engine.js'),'utf8')+';return {createDuel,STEP,DEFENSE,roster}')();
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' expected '+b);
let total=0;
function check(label,test){for (let seat=0;seat<2;seat++)test(seat);console.log('PASS',label);total+=2}
function duel(seat,hero=2,metres=2.3){
 const ids=[hero,hero===0?1:0],d=createDuel(seat?ids.reverse():ids),g=d.g;
 g.stage='fight';g.players[0].z=metres/2;g.players[1].z=-metres/2;
 const [a,b]=[g.players[seat],g.players[1-seat]];
 const step=(i={},j={})=>d.tick(seat?[j,i]:[i,j]);
 const seen=(type,id=b.i)=>g.fx.filter(f=>f.type===type&&f.i===id);
 return {g,a,b,step,seen}
}
const chain=i=>({atk:[0,19,50].includes(i)});
check('Three free dodges, 27-tick spacing, sequential refills and a fresh round',seat=>{
 const {g,a,b,step,seen}=duel(seat,0,10);
 b.sp=0;b.rest=1;
 for(let t=0;t<=560;t++){
   step({},{dash:[0,26,27,53,54,81,179].includes(t)});
   assert.equal(b.dodgeCharges,t<27?2:t<54?1:Math.min(3,Math.floor(t/180)));
   assert.equal(b.dodgeRecharge,t<540?180-t%180:0);
   if(t<60){near(b.sp,0);near(b.rest,1-(t+1)*STEP)}
   assert.equal(a.dodgeCharges,3)
 }
 assert.equal(seen('dash').length,3);
 step({},{dash:true});assert.equal(b.dodgeCharges,2);
 g.stage='result';g.count=STEP;step();
 assert.equal(g.stage,'ready');
 for(const p of g.players)assert.deepEqual([p.dodgeCharges,p.dodgeRecharge,p.dodgeLockout,p.cd],[3,0,0,0])
});
check('Refill before inputs, lockout across a refill, and recharge in Guard',seat=>{
 const {b,step}=duel(seat,0,10);
 for(let t=0;t<=180;t++)step({},{dash:[0,27,175,180].includes(t)});
 assert.deepEqual([b.dodgeCharges,b.dodgeLockout,b.dodgeRecharge],[1,22,180]);
 for(let t=181;t<=360;t++)step({},{guard:t>202&&t<360,dash:t===202||t===360});
 assert.equal(b.action,'dash');assert.equal(b.dodgeCharges,0);assert.equal(b.dodgeRecharge,180)
});
check('9-tick dodge buffer boundary, with buffered direction retained',seat=>{
 for(let offset of [5,6,8,14,15,16]){
  const {a,b,seen,step}=duel(seat);
  for(let t=0;t<=28;t++)step({skill:t===0?0:-1},{dash:t===13+offset,x:t===13+offset?1:0});
  const success=offset>=6&&offset<=15;
  assert.equal(seen('dash').length,Number(success));assert.equal(b.hp,roster[0].life-(success?13:26));
  if(success){assert.equal(Math.sign(b.dx),seat?1:-1);assert.equal(b.dodgeQueued,false)}
  if(offset===6)assert.equal(seen('perfect').length,0,'An early buffer does not earn a perfect dodge')
 }
});
check('Recovery rechecks charges, root and cooldown, and consumes a failed buffer',seat=>{
 for(const prop of ['dodgeCharges','rooted','dodgeLockout']){
  const {b,step,seen}=duel(seat,0);
  for(let t=0;t<55;t++){
   if(t===27){assert(b.dodgeQueued);b[prop]=prop==='dodgeCharges'?0:prop==='rooted'?.1:6}
   step({atk:t===0},{dash:t===22});
  }
  assert.equal(seen('dash').length,0);assert(!b.dodgeQueued)
 }
});
check('Unopposed multi-hit sequence has 15, 10, 7, 5 ticks of hitstun. A pause resets it',seat=>{
 const {a,b,step}=duel(seat);const durations=[];
 for(let t=0;t<165;t++){
   const hp=b.hp;step(chain(t));if(b.hp<hp)durations.push(Math.round(b.duration/STEP))
 }
 assert.deepEqual(durations,[15,10,7,5]);assert(!b.pressure);
 a.z=seat?-1:1;b.z=-a.z;
 for(let t=0;t<=15;t++)step({atk:t===0});
 assert.equal(Math.round(b.duration/STEP),15)
});
check('Breaker interrupts a nearby multi-hit, costs 50, cools down for 720 ticks',seat=>{
 const {a,b,step,seen}=duel(seat);
 b.dodgeCharges=0;b.dodgeRecharge=100;
 for(let t=0;t<=19;t++)step({skill:t===0?2:-1},{breaker:true});
 assert.equal(b.dodgeCharges,0);assert.equal(b.dodgeRecharge,80);
 assert.equal(seen('breaker').length,1);assert.equal(a.action,'stun');assert.equal(b.action,'idle');
 near(b.sp,50);near(b.breakCd,12);assert.equal(b.hp,roster[0].life-11);
 for(let i=0;i<719;i++)step({},{breaker:true});
 near(b.breakCd,STEP);step();near(b.breakCd,0);assert.equal(seen('breaker').length,1)
});
check('No breaker at low stamina or during parry punishment',seat=>{
 let d=duel(seat);d.b.sp=49;d.b.rest=2;
 for(let n=0;n<29;n++)d.step({skill:n===0?0:-1},{breaker:true});
 assert.equal(d.seen('breaker').length,0);assert.equal(d.b.hp,roster[0].life-26);
 d=duel(seat);
 for(let n=0;n<35;n++)d.step({atk:n===0,breaker:n>15},{guard:n>=9});
 assert.equal(d.seen('parry').length,1);assert.equal(d.a.action,'stun');assert.equal(d.a.breakCd,0)
});
check('Simultaneous escapes treat both players equally',seat=>{
 const {g,a,b,step}=duel(seat);
 for(let n=0;n<18;n++)step({atk:n===0,breaker:n===17},{atk:n===0,breaker:n===17});
 assert.equal(g.fx.filter(f=>f.type==='breaker').length,2);near(a.sp,b.sp);near(a.breakCd,b.breakCd);
 assert.equal(a.action,b.action);near(a.kz,-b.kz)
});
check('A late strafe dodges a committed heavy strike. Blade Dance still covers all sides',seat=>{
 for(const [hero,slot,ticks,shouldHit] of [[0,2,41,false],[2,2,18,true]]){
  const {a,b,step}=duel(seat,hero,1.8);const hp=b.hp;
  for(let t=0;t<=ticks;t++)step({skill:t===0?slot:-1},{x:t>ticks-14?1:0});
  assert(Math.hypot(a.x-b.x,a.z-b.z)<3.35);
  if(!shouldHit)assert(Math.abs(Math.sin(a.attackYaw-a.yaw))>.5);
  assert.equal(b.hp<hp,shouldHit)
 }
});
check('All missed finishers lock actions for 30 ticks, then allow a strike',seat=>{
 for(const id of roster.keys()){
  const {a,step,seen}=duel(seat,id,20);let i=0;
  while(a.action!=='recover'&&i<150)step(chain(i++));
  assert.equal(a.action,'recover');assert.equal(seen('whiff',a.i).length,1);near(a.duration,.5);
  for(let k=1;k<30;k++){
   step({guard:true,skill:1,dash:true,breaker:true,atk:k%2===0});
   assert.equal(a.action,'recover');assert.equal(a.breakCd,0)
  }
  step({atk:true});assert.equal(a.action,'swing')
 }
});
check('A successful or guarded finisher never charges a miss penalty',seat=>{
 for(const id of roster.keys())for(const guard of [true,false]){
  const {a,step,seen}=duel(seat,id);for(let i=0;i<151;i++)step(chain(i),{guard});
  assert.equal(seen('whiff',a.i).length,0)
 }
});
check('Perfect dodge has six precise ticks, one refund, and a faster punish',seat=>{
 for(let t0 of [9,10,13,15]){
  const {a,b,step,seen}=duel(seat,0,1.9);
  b.sp=0;b.rest=1;
  for(let i=0;i<=15;i++)step({atk:i===0},{dash:i===t0});
  const timed=t0>=10;
  assert.equal(seen('perfect').length,Number(timed));near(b.sp,timed?12:0);
  if(timed){
    assert(b.counter>0);step({},{atk:true});assert.equal(b.action,'swing');near(b.duration,.38);near(b.sp,0);
    assert.equal(seen('counter').length,1);assert(!b.counter);near(b.inv,0)
  }
 }
});
check('No reward for an unthreatened dodge or a skill evade',seat=>{
 const {step,seen,b}=duel(seat,0,11);
 for(let t=0;t<18;t++)step({atk:t===0},{dash:t===12});
 assert.equal(seen('perfect').length,0);assert.equal(b.sp,100);
 const d=createDuel(seat?[2,0]:[0,2]);d.g.stage='fight';d.g.players[0].z=1;d.g.players[1].z=-1;
 for(let n=0;n<20;n++){const a={atk:n===0},b={skill:n===13?1:-1};d.tick(seat?[b,a]:[a,b])}
 assert(!d.g.fx.some(f=>f.type==='perfect'))
});
check('Volley through a single dodge awards just one refund',seat=>{
 const {b,step,seen}=duel(seat,1,1.6);
 b.sp=45;b.rest=1;
 for(let t=0;t<=33;t++)step({skill:t===0?0:-1},{dash:t===23});
 assert.equal(seen('perfect').length,1);near(b.sp,57)
});
function afterRecovery(seat){
 const match=duel(seat,0),{step,b}=match;
 for(let i=0;i<=15;i++)step({atk:i===0});
 assert(b.hitStun&&b.stunId>0);
 const packet={breaker:true,hitToken:b.stunId};
 for(let i=0;i<15;i++)step();
 assert.equal(b.action,'idle');
 return {...match,packet}
}
check('A guest chord referencing the same hit has at most 9 extra network ticks',seat=>{
 for(const lag of [1,9,10,20]){
  const {step,b,packet,seen}=afterRecovery(seat);
  for(let i=1;i<lag;i++)step();
  const hp=b.hp;
  step({},packet);
  assert.equal(b.hp,hp);
  assert.equal(b.breakCd,lag<=9?12:0);assert.equal(b.sp,lag<=9?50:100);
  step({},packet);
  assert.equal(seen('breaker').length,Number(lag<=9))
 }
});
check('No grace after an attack, dodge, bow or jump, with low stamina, or on cooldown',seat=>{
 for(const move of [{atk:true},{dash:true},{bow:true},{jump:true},{sp:43},{breakCd:2}]){
   const {step,b,packet,seen}=afterRecovery(seat);
   if(move.sp)b.sp=move.sp;
   if(move.breakCd)b.breakCd=move.breakCd;
   step({},move);step({},packet);assert.equal(seen('breaker').length,0)
 }
});
check('Missing or unrelated hits cannot authorize a late break',seat=>{
 for(const hitToken of [undefined,0,-1,100000]){
   const {step,b,seen}=afterRecovery(seat);step({},{breaker:true,hitToken});
   assert.equal(seen('breaker').length,0);assert.equal(b.sp,100)
 }
 const {step,b,packet,seen}=afterRecovery(seat);
 step({},{guard:true});step({},packet);assert.equal(seen('breaker').length,1)
});
console.log(total+' seat-specific defense checks passed.');
