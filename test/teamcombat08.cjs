'use strict';
// node test/teamcombat08.cjs runs without a renderer, network or wall clock.
const assert=require('node:assert/strict');
const oldRules=require('./oldrules.cjs');
function engine(version='now',seed=8062026,rules=source=>source){
 const source=rules(require('../tools/source.cjs')(version==='now'?'engine.js':'test/engines/'+version+'.js'));
 const math=Object.create(Math);
 math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const extra=version==='now'?',cleanBuild,skillCost,skillCooldown':'';
 return Function('Math',source+';return {createDuel,roster,STILL,STEP'+extra+'}')(math)
}
const {createDuel,roster,STILL,STEP,cleanBuild,skillCost,skillCooldown}=engine();
const base={power:0,guard:0,speed:0,skills:[1,1,1],paths:[0,0,0]};
const full={power:8,guard:8,speed:8,skills:[5,5,5],paths:[0,1,0]};
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b);
const life=p=>roster[p.hero].life;
function match(heroes=[0,1,2,3],builds=[]){
 const {g,tick}=createDuel(heroes,builds);
 g.stage='fight';
 const p=g.players,step=(inputs={})=>tick(p.map((_,i)=>inputs[i]??STILL()));
 const run=(frames,f=()=>({}))=>{for(let t=0;t<frames;t++)step(f(t))};
 const position=(...coords)=>{
   coords.forEach(([x,z],i)=>Object.assign(p[i],{x,z}));
   step()
 };
 return {g,p,step,run,position,events:type=>g.fx.filter(e=>e.type===type)}
}
assert.deepEqual(cleanBuild(),base);
assert.deepEqual(cleanBuild({skills:[5,NaN,-10],paths:[2,1,'0'],power:9,guard:-3,speed:2.5,life:500}),
 {...base,power:8,skills:[5,1,1],paths:[1,1,0]});
// Ranked duels allow the same fighter twice. Teams still need four different ones.
assert.deepEqual(Array.from(createDuel([2,2]).g.players,p=>p.hero),[2,2]);
for(const invalid of [null,[],[1],[0,1,2],[0,2,0,3],[11,1,2,3],[0,1,,2]]){ // eslint-disable-line no-sparse-arrays -- a hole in the list must be refused too
 assert.deepEqual(createDuel(invalid).g.players.map(p=>p.hero),[0,1])
}
for(let rank=1;rank<=5;rank++)for(const route of [0,1]){
 const build={skills:[rank],paths:[route]};
 const {p:[a],step,run}=match([0,1],[build]);
 build.skills[0]=9; // Editing a saved profile cannot change the current duel.
 const cost=16-(rank-1)-(rank>=3&&route===1?3:0);
 const cooldown=6*(1-(rank>=3&&route===0?.12:0)-(rank===5?.1:0));
 assert.equal(skillCost(a,0),cost);close(skillCooldown(a,0),cooldown);
 a.sp=cost-1;step([{skill:0}]);assert.equal(a.uses[0],0);
 a.sp=cost;step([{skill:0}]);assert.equal(a.sp,0);close(a.cool[0],cooldown);
 run(Math.ceil(cooldown/STEP)-1,()=>[{skill:0}]);assert.equal(a.uses[0],1);
 step([{skill:0}]);assert.equal(a.uses[0],2)
}
for(const [power,guard,amount] of [[0,0,23],[8,0,25],[0,8,21],[8,8,23]]){
 const {p:[a,b],position,step,run}=match([0,1],[{power,speed:8},{guard}]);
 step([{z:1}]);close(a.z,7-roster[0].speed*1.08*STEP);
 position([0,1],[0,-1]);step([{atk:true}]);run(17);
 assert.equal(b.hp,life(b)-amount)
}
console.log('PASS bounded equipment and skill ranks, both branches, exact costs, cooldowns and cast counts');

// Every skill uses the correct seat's build, even on the far team.
for(const seat of [0,3])for(const hero of roster.keys())for(let slot=0;slot<3;slot++){
 const heroes=roster.map((_,i)=>i).filter(i=>i!==hero).slice(0,3);
 heroes.splice(seat,0,hero);
 const {p,step,run}=match(heroes,heroes.map((_,i)=>i===seat?full:base));
 const caster=p[seat],ally=p[seat^1],skill=roster[hero].skills[slot];
 const sign=seat===0?1:-1;
 caster.z=sign*skill.range;p[caster.target].z=0;
 ally.x=caster.x+sign*1.6;ally.z=0;
 step({[seat]:{skill:slot}});
 assert.equal(caster.action,'skill');assert.equal(caster.uses[slot],1);
 close(caster.cool[slot],skill.cd*(slot===1?.9:.78));
 assert.equal(caster.sp,100-skill.cost+(slot===1?7:4));
 run(120,()=>{assert.equal(ally.hp,life(ally),skill.id);assert.equal(ally.rooted,0);return {}});
 assert.equal(caster.uses[slot],1);
 assert.deepEqual(ally.uses,[0,0,0])
}
console.log('PASS all 33 skills from both sides, with no damage or roots on allies');

{
 const {p,step}=match();
 for(let i=0;i<4;i++){
   const other=(i^2)^1;
   for(const aimAt of [other,other,other,i,i^1,9,-1,'0',null]){
     step({[i]:{aimAt,swap:true}});
     assert.equal(p[i].target,other,'Repeated, allied and invalid choices must not toggle the lock');
   }
 }
}
{
 const {g,p,step,position,run}=match();
 assert.deepEqual(p.map(q=>q.target),[2,3,0,1]);
 position([0,2],[-4,0],[0,0],[3,2]);
 step([{atk:true}]);const yaw=p[0].attackYaw;
 step([{swap:true}]);assert.equal(p[0].target,3);assert.equal(p[0].attackYaw,yaw);
 run(16);assert.equal(p[2].hp,life(p[2])-23);assert.equal(p[3].hp,life(p[3]));
 assert.equal(g.stage,'fight')
}
{
 const {g,p,step,run,position}=match();
 position([0,2],[-4,0],[0,0],[4,0]);
 p[2].hp=1;step([{atk:true}]);run(16);
 assert.equal(g.stage,'fight');assert.equal(p[2].action,'dead');
 assert.equal(p[0].target,3);assert.equal(p[1].target,3);
 step([{swap:true}]);assert.equal(p[0].target,3);
 step([{aimAt:2}]);assert.equal(p[0].target,3);
 run(55,()=>({2:{skill:0,atk:true,dash:true}}));
 assert.equal(p[2].phase,1);assert.equal(p[2].hp,0);assert.equal(p[2].action,'dead');
 assert.deepEqual(p[2].uses,[0,0,0]);
 // A fallen fighter can be crossed and cannot obstruct an attack or body-block an ally.
 p[2].x=p[1].x;p[2].z=p[1].z;step();close(p[1].x,-4);close(p[1].z,0)
}
{
 const {p,step,run,position,events}=match([2,0,1,3]);
 position([0,0],[1.8,0],[0,-2],[0,2]);
 step([{skill:2}]);run(20);
 assert.equal(p[2].hp,life(p[2])-11);assert.equal(p[3].hp,life(p[3])-11);
 assert.equal(p[1].hp,life(p[1]));assert.equal(events('trace').length,2)
}
{
 const {p,step,position}=match();
 position([0,0],[0,3.8],[0,-2],[0,2]);
 for(const q of [p[0],p[2]])Object.assign(q,{action:'stun',duration:.22,hitStun:true});
 const chord={guard:true,dash:true};
 step([chord,{},chord]);
 for(const q of [p[0],p[2]]){assert.equal(q.sp,50);assert.equal(q.breakCd,12);assert.equal(q.action,'idle')}
 assert.equal(p[1].action,'idle');assert.equal(p[3].action,'stun')
}
console.log('PASS target changes, committed attacks, KO retargeting and falls, area strikes and simultaneous breakers');

{
 const {p,position,run}=match([1,2,0,3]);
 position([0,5],[0,3],[0,-3],[0,0]);
 run(85,t=>[{bow:t<60}]);
 assert.equal(p[1].hp,life(p[1]));assert.equal(p[2].hp,life(p[2]));
 assert.equal(p[3].hp,life(p[3])-roster[1].arrow)
}
{
 const {p,position,run,events}=match([1,2,0,3]);
 position([0,5],[0,3],[0,-3],[0,-5]);
 run(105,t=>({0:{bow:t<60},2:{skill:t===56?0:-1}}));
 // The reflected shot now belongs to Kaien. Ren can intercept it for Yura.
 assert.equal(p[1].hp,life(p[1])-roster[1].arrow);assert.equal(events('reflect').length,1)
}
{
 const {p,position,step,run,events}=match([7,2,0,1]);
 position([0,6],[4,4],[0,0],[4,0]);
 step([{skill:2}]);run(20);assert.equal(events('riptide').length,1);
 const z=p[2].z;step([{swap:true}]);run(18);
 assert.equal(p[0].target,3);assert(p[2].z>z+2);assert.equal(p[3].z,0);assert.equal(p[3].hp,life(p[3]))
}
{
 const {g,p,position,step}=match([6,1,7,0]);
 position([0,5],[0,-.95],[.96,.3],[-.96,.3]);
 g.traps.push({i:0,x:0,z:0,fire:true,age:.49,life:1},{i:0,x:0,z:0,late:true,age:1.19,life:.01});
 step();
 for(const q of p.slice(2)){assert.equal(q.hp,life(q)-20);assert.equal(q.rooted,1)}
 assert.equal(p[1].hp,life(p[1]));assert.equal(p[1].rooted,0)
}
console.log('PASS projectile interception, Mirror Edge, Riptide, burning ground and Deadline');

// A trade can eliminate both teams. A tied round never consumes a match point.
{
 const {g,p,position,step,run}=match();
 position([-3,1],[3,1],[-3,-1],[3,-1]);p.forEach(q=>q.hp=1);
 step(p.map(()=>({atk:true})));run(16);
 assert.equal(g.stage,'result');assert.equal(g.winner,-1);assert.deepEqual(g.score,[0,0]);
 assert(p.every(q=>q.hp===0))
}
{
 const {g,step,run}=match([0,5,2,4],[full]);
 step([{skill:0}]);g.clock=.01;
 // Blue has more raw HP but less health proportionally.
 g.players.forEach((p,i)=>p.hp=[100,100,90,90][i]);
 step();assert.equal(g.winner,1);assert.deepEqual(g.score,[0,1]);
 run(200);assert.equal(g.round,2);assert.equal(g.stage,'ready');
 assert.deepEqual(g.players[0].build,full);assert.deepEqual(g.players[0].uses,[1,0,0]);
 assert(g.players.every(q=>q.hp===life(q)&&q.cool.every(t=>t===0)));
 run(170);g.clock=.01;step();assert.equal(g.winner,-1);assert.deepEqual(g.score,[0,1]);
 run(365);g.players[0].hp=g.players[1].hp=0;step();run(200);
 assert.equal(g.stage,'over');assert.equal(g.winner,1);assert.deepEqual(g.score,[0,2])
}
console.log('PASS synchronized double elimination, normalized team HP, draw, first to two and match-long use counts');

// Compare complete unmodified duel snapshots under the old bow and sword rules, excluding only v0.8 metadata.
const before=engine('v07'),after=engine('now',undefined,oldRules);
let frames=0;
for(const pair of [[0,1],[2,3],[4,5],[6,7]]){
 const a=before.createDuel(pair),b=after.createDuel(pair);
 for(let t=0;t<18500&&a.g.stage!=='over';t++){
   a.tick();b.tick();frames++;
   const players=b.g.players.map(({uses,target,build,...p})=>p);
   const fx=b.g.fx.map(({source,charge,...e})=>e),arrows=b.g.arrows.map(({near,...e})=>e);
   assert.deepEqual({...b.g,players,fx,arrows},a.g)
 }
 assert.equal(a.g.stage,'over')
}
console.log('PASS v0.7 neutral-build duel parity for all eight fighters over',frames,'ticks');
let rounds=0;
for(let i=0;i<roster.length;i++){
 const lineup=[0,1,2,3].map(j=>(i+j)%roster.length);
 const {g,tick}=engine('now',9000+i).createDuel(lineup,i%2?[full,base,full,base]:[]);
 for(let t=0;t<24000&&g.stage!=='over';t++){
   tick();
   for(const q of g.players){
     assert(Math.hypot(q.x,q.z)<=13.5+1e-7);assert(q.hp>=0&&q.hp<=life(q));
     assert(q.sp>=0&&q.sp<=100);assert(Math.floor(q.i/2)!==Math.floor(q.target/2));
     if(g.stage==='fight')assert(g.players[q.target].hp>0)
   }
 }
 assert.equal(g.stage,'over');assert.equal(g.score[g.winner],2);rounds+=g.round
}
console.log('PASS',roster.length,'seeded 2v2 bot matches over',rounds,'rounds');

// Optional longer check. Each set of four has three ways to make two teams.
// Play one neutral round in each direction, keeping teammates in lane order.
if(process.argv.includes('--lineups')){
 const seed=8082201,make=engine('now',seed).createDuel;
 const n=roster.length,wins=[0,0];
 let count=0,draws=0,timeouts=0,total=0,shortest=75,longest=0;
 function round(heroes){
   const {g,tick}=make(heroes);
   g.stage='fight';
   for(let t=0;t<4600&&g.stage==='fight';t++){
     tick();
     for(const q of g.players){
       assert(Math.hypot(q.x,q.z)<=13.5+1e-7);
       assert(q.hp>=0&&q.hp<=life(q));
       if(g.stage==='fight')assert(g.players[q.target].hp>0)
     }
   }
   assert.equal(g.stage,'result',heroes.join(','));
   if(g.winner<0)draws++;else wins[g.winner]++;
   if(!g.clock)timeouts++;
   const seconds=75-g.clock;
   count++;total+=seconds;shortest=Math.min(shortest,seconds);longest=Math.max(longest,seconds)
 }
 for(let a=0;a<n-3;a++)for(let b=a+1;b<n-2;b++)for(let c=b+1;c<n-1;c++)for(let d=c+1;d<n;d++){
   for(const [i,j,k,l] of [[a,b,c,d],[a,c,b,d],[a,d,b,c]]){
     round([i,j,k,l]);round([k,l,i,j])
   }
 }
 assert.equal(count,420);
 console.log('PASS all distinct team pairings on both sides',
   {seed,count,blue:wins[0],red:wins[1],draws,timeouts,mean:total/count,shortest,longest})
}
