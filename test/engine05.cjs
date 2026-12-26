'use strict';
const assert=require('node:assert/strict');
const src=require('../tools/source.cjs')('engine.js');
const math=Object.create(Math);
let seed=0x89abcdef;
math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const {createDuel,roster,moveSpec,STILL,STEP}=new Function('Math',src+';return {createDuel,roster,moveSpec,STILL,STEP}')(math);
let d,g,p,q,n=0;
const [kaienHP,yuraHP,renHP,,talhaHP,enesHP,,seaHP]=roster.map(r=>r.life);
const seen=(type,who)=>g.fx.some(f=>f.type===type&&(who===undefined||f.i===who));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
function tick(frames=1,a={},b={}){for(let i=0;i<frames;i++)d.tick([a,b])}
function start(a=0,b=1,metres=14){
 d=createDuel([a,b]);g=d.g;[p,q]=g.players;
 p.z=metres/2;q.z=-metres/2;
 tick(164,{skill:0},{bow:true});assert.equal(g.stage,'ready');assert.equal(p.action,'idle');
 while(g.stage==='ready')tick();
 assert.equal(g.stage,'fight');
}
function cast(j,opp={},extra={}){
 const s=roster[p.hero].skills[j],before=p.sp;
 tick(1,{skill:j,...extra},opp);
 assert.equal(p.action,'skill');assert.equal(p.skill,j);eq(p.cool[j],s.cd);eq(p.sp,before-s.cost);
 return s
}
function reach(phase,opp={}){
 let steps=150;
 while(p.action==='skill'&&p.phase<phase&&steps-->0)tick(1,{},opp);
 assert.equal(p.action,'skill');assert.ok(p.phase>=phase);
 assert.ok(p.phase<=phase+STEP/p.duration+.00001);
}
function check(desc,fn){
 try{fn();console.log('PASS',desc);n++}catch(e){console.error('FAIL',desc,e.stack);process.exitCode=1}
}
check('Unique skills, safe roster selection and two seat identities',()=>{
 assert.equal(new Set(roster.map(r=>r.name)).size,roster.length);
 assert.ok(roster.every(r=>[0,1,2].includes(r.style)));assert.equal(new Set(roster.flatMap(r=>r.skills.map(s=>s.id))).size,3*roster.length);
 assert.equal(STILL().skill,-1);
 for(const hero of roster){assert.equal(hero.skills.length,3);for(const s of hero.skills){
  assert.ok(s.desc&&s.name&&s.cost>0&&s.cd>s.duration&&s.range>0&&s.impact>0&&s.impact<1)
 }}
 // Ranked duels allow the same fighter twice. The relay and the lobby keep other duels to two different ones.
 for(const pair of [[2,2],[5,5]])assert.deepEqual(createDuel(pair).g.players.map(v=>v.hero),pair);
 for(const pair of [[1,'1'],[roster.length,0],[3,-1],[4,1.5],[NaN,0],null,[9],[]])assert.deepEqual(createDuel(pair).g.players.map(v=>v.hero),[0,1]);
 start(1,2);assert.deepEqual([p.i,q.i,p.hero,q.hero,p.hp,q.hp],[0,1,1,2,yuraHP,renHP]);
});
check('Mirror Edge reflects a full charged shot, preserving damage',()=>{
 start(0,1,9);tick(55,{},{bow:true});cast(0);tick(14);
 assert.equal(g.arrows[0].i,0);assert.ok(seen('reflect',0));
 tick(22);assert.equal(q.hp,yuraHP-33);assert.equal(p.hp,kaienHP);
 tick(35);assert.equal(p.action,'skill');tick(1);assert.equal(p.action,'idle')
});
check('Flash Cut rush reaches a target six metres away at .56 and cannot be spammed',()=>{
 start(0,1,6);const s=cast(1);
 reach(s.impact-.03);assert.equal(q.hp,yuraHP);reach(s.impact);
 assert.ok(seen('rush'));assert.equal(q.hp,yuraHP-25);assert.ok(p.z<0);
 tick(26);tick(1,{skill:1});assert.equal(p.action,'idle');
 tick(255);assert.equal(p.cool[1],0);cast(1)
});
check('Mountain Cleave breaks a sustained guard and a last-moment parry',()=>{
 for(const guarded of [true,false]){
  start(0,1,2.6);const s=cast(2,{guard:guarded});
  reach(s.impact-.055,{guard:guarded});assert.equal(q.hp,yuraHP);
  reach(s.impact,{guard:true});assert.equal(q.hp,yuraHP-34);assert.ok(seen('break'));assert.equal(q.action,'stun')
 }
});
check('Fan Volley releases exactly three different trajectories at .46',()=>{
 start(1,0,7.5);cast(0);reach(.43);assert.equal(g.arrows.length,0);reach(.46);
 assert.equal(g.arrows.length,3);assert.equal(new Set(g.arrows.map(b=>b.vx)).size,3);
 tick(30);assert.equal(q.hp,kaienHP-20);tick(120);assert.equal(g.arrows.length,0)
});
check('Recoil Shot follows takeoff, shot and landing phases',()=>{
 start(1,0,4.5);cast(1);reach(.1);eq(p.y,0);reach(.15);assert.ok(p.y>0);
 reach(.45);assert.ok(p.y>1.39&&p.z>3.7);assert.equal(g.arrows.length,1);
 reach(.78);eq(p.y,0);eq(p.z,5.85);assert.equal(q.hp,kaienHP-23)
});
check('Snare places, arms, roots, permits guard, denies dodge and then releases',()=>{
 start(1,2,2.3);cast(2);reach(.46);assert.equal(g.traps.length,1);eq(dist(p,g.traps[0]),2.25);
 tick(20);assert.equal(q.rooted,0);tick(2);
 assert.ok(seen('snare',1));assert.equal(g.traps.length,0);eq(q.rooted,1.6);
 const z=q.z;tick(1,{},{skill:1,x:1});assert.equal(q.skill,-1);
 tick(29,{},{z:1,dash:true,jump:true});eq(q.z,z);eq(q.y,0);
 tick(1,{},{guard:true});assert.equal(q.action,'guard');
 tick(66,{},{z:-1});assert.equal(q.rooted,0);assert.ok(q.z<z)
});
check('Snare respects radius, invulnerability, lifetime',()=>{
 start(1,2,3.6);cast(2);tick(60);assert.equal(q.rooted,0);assert.equal(g.traps.length,1);
 tick(350);assert.equal(g.traps.length,0);
 start(1,2,2.3);cast(2);reach(.46);tick(16);tick(1,{},{skill:1});tick(25);
 assert.equal(q.rooted,0);assert.equal(g.traps.length,1)
});
check('Twin Fangs lands separate cuts at .30 and .65',()=>{
 start(2,0,2.4);cast(0);reach(.27);assert.equal(q.hp,kaienHP);reach(.3);assert.equal(q.hp,kaienHP-13);
 reach(.62);assert.equal(q.hp,kaienHP-13);reach(.65);assert.equal(q.hp,kaienHP-26)
});
check('Veil Step travels laterally and ignores a sword impact',()=>{
 start(2,0,2.7);tick(11,{},{atk:true});cast(1,{}, {x:-1});
 tick(5);assert.equal(p.hp,renHP);assert.ok(p.inv>0);assert.ok(seen('smoke'));
 tick(25);eq(p.inv,0);eq(p.x,-4.35);assert.equal(p.hp,renHP)
});
check('Blade Dance has three hit windows',()=>{
 start(2,0,2.6);cast(2);
 for(const [at,hp] of [[.26,kaienHP-11],[.52,kaienHP-22],[.78,kaienHP-33]]){reach(at);assert.equal(q.hp,hp)}
});
check('Original bow and sword damage, guard, parry, air guard and dodge',()=>{
 start(0,1,4);tick(66,{bow:true},{bow:true});tick(38);assert.equal(q.hp,yuraHP-25);assert.equal(p.hp,kaienHP-33);
 start(1,0,2);tick(1,{atk:true},{atk:true});tick(25);assert.equal(q.hp,kaienHP-18);assert.equal(p.hp,yuraHP-23);
 start(0,1,2);tick(25,{atk:true},{guard:true});assert.equal(q.hp,yuraHP);assert.ok(seen('block'));
 start(0,1,2);tick(10,{atk:true});tick(10,{},{guard:true});assert.ok(seen('parry'));assert.equal(p.action,'stun');
 start();tick(1,{jump:true,guard:true},{dash:true,z:1});assert.equal(p.action,'idle');assert.ok(p.y>0&&q.inv>0)
});
check('Quick and distant arrows are weak and never interrupt a skill',()=>{
 const shot=(hero,metres,quick)=>{
   start(hero,hero===0?1:0,metres);const hp=q.hp;
   do tick(1,{bow:true});while(!quick&&p.charge<1);
   for(let k=0;k<60&&q.hp===hp;k++)tick();
   return hp-q.hp
 };
 for(const [hero,near,far] of [[0,4,11],[1,8,15],[2,4,11],[6,8,15]]){
   const full=roster[hero].arrow;
   assert.equal(shot(hero,near),full);assert.equal(shot(hero,far+1),Math.round(full/2));
   const between=shot(hero,(near+far)/2);assert.ok(between<.85*full&&between>.65*full);
   assert.ok(shot(hero,3,true)<=.2*full)
 }
 // Four hits in quick succession: 5, 3, 2 and 2 ticks of stun.
 start(1,0,5);const stuns=[];
 for(let k=0,last=q.hp;k<200&&stuns.length<4;k++){
   tick(1,{bow:p.action!=='draw'});q.pressure=1;
   if(q.hp<last){last=q.hp;stuns.push(Math.round(q.duration*60))}
 }
 assert.deepEqual(stuns,[5,3,2,2]);
 // The rival finishes the blow through a plain arrow. An arrow from a skill still stops it.
 for(const skill of [false,true]){
   start(1,0,2.6);tick(skill?1:48,skill?{skill:0}:{bow:true});if(skill)reach(.3);
   const hp=q.hp;tick(1,{},{skill:2});
   for(let k=0;k<30&&q.hp===hp;k++)tick();
   assert.ok(q.hp<hp);assert.equal(q.action,skill?'stun':'skill')
 }
});
check('No priority bias for simultaneous fatal attacks and double KO redraw',()=>{
 start(0,1,2);p.hp=q.hp=1;tick(1,{atk:true},{atk:true});tick(20);assert.equal(g.stage,'result');assert.deepEqual(g.score,[0,0]);
 assert.equal(g.winner,-1);assert.equal(p.hp,0);assert.equal(q.hp,0);tick(200);assert.equal(g.round,2)
});
check('The deciding blow plays out after a knockout without landing again',()=>{
 // Twin Fangs kills with its first cut. The second one is motion only.
 start(2,0,2);q.hp=10;p.kz=0;tick(1,{skill:0});while(g.stage==='fight')tick();
 assert.equal(g.stage,'result');assert.equal(p.action,'skill');assert.deepEqual(g.score,[1,0]);
 const at=q.z,traces=g.fx.filter(f=>f.type==='trace').length,phase=p.phase;
 tick(6);assert.ok(p.phase>phase&&p.phase<phase+.05,'the knockout starts in slow motion');
 tick(80,{atk:true,skill:2},{atk:true});
 assert.equal(p.action,'idle');assert.equal(q.action,'dead');assert.equal(q.phase,1);assert.ok(q.z<at-.1,'knockback carries on');
 assert.equal(q.hp,0);assert.equal(p.hp,renHP);assert.deepEqual(g.score,[1,0]);assert.equal(g.fx.filter(f=>f.type==='trace').length,traces);
 assert.equal(p.react,'');tick(120);assert.equal(g.round,2);assert.equal(g.stage,'ready')
});
check('Recoil Shot and Frostfall land on their authored phases during knockout slow motion',()=>{
 for(const seat of [0,1])for(const frost of [false,true]){
  start(1-seat,seat,2.3);
  const yura=g.players[seat],target=g.players[1-seat];
  target.hp=frost?50:1;
  for(let j=0;j<120&&g.stage==='fight';j++){
   const a=frost?{atk:[0,19,50].includes(j)}:{skill:j===0?1:-1};
   d.tick(seat?[STILL(),a]:[a,STILL()])
  }
  assert.equal(g.stage,'result');assert.equal(g.winner,seat);assert.ok(yura.y>1.3);
  const height=yura.y,landing=frost?.8:.78;
  tick(6);assert.ok(yura.y<height&&yura.y>height-.04,'the leap slows with the shot');
  for(let j=0;j<60&&yura.phase<landing;j++){
   assert.ok(yura.y>0&&yura.vy<0,'still descending before the landing phase');tick()
  }
  assert.ok(yura.phase>=landing);eq(yura.y,0);eq(yura.vy,0)
 }
});
check('An airborne knockout victim falls at the same pace as the knockback',()=>{
 start(1,0,2.3);q.hp=1;tick(1,{atk:true});tick(7);tick(1,{}, {jump:true});tick(7);
 assert.equal(q.action,'dead');assert.ok(q.y>.8);
 const height=q.y;
 tick(6);assert.ok(q.y<height&&q.y>height-.05);
 tick(60);eq(q.y,0);eq(q.vy,0)
});
check('Interrupted skills do not deliver future hits and still incur cooldowns',()=>{
 start(0,1,2.3);cast(2,{atk:true});tick(55);assert.equal(p.hp,kaienHP-18);assert.equal(q.hp,yuraHP);assert.ok(p.cool[2]>6);assert.equal(p.skill,-1)
});
check('Skill stamina gate, motion input sanitization and invalid skill IDs',()=>{
 start(0,1);p.sp=14;tick(1,{skill:0});assert.equal(p.action,'idle');
 for(const bad of ['0',false,NaN,-1,3,Infinity,null,{},[]]){
  tick(1,{x:'bad',z:NaN,skill:bad},{x:-Infinity,skill:bad,atk:'yes'});assert.equal(p.skill,-1);assert.equal(q.skill,-1);
  assert.ok(Number.isFinite(p.yaw)&&Number.isFinite(q.z));assert.equal(q.action,'idle')
 }
});
check('Timeout uses relative HP, resets all state and stops after a two-round win',()=>{
 start(2,0);p.hp=76;q.hp=87;g.clock=STEP;tick(1,{skill:2},{skill:2});
 assert.deepEqual(g.score,[1,0]);tick(200);
 assert.equal(g.round,2);assert.equal(g.stage,'ready');assert.equal(g.clock,75);
 assert.equal(g.fx.length,0);assert.equal(g.traps.length,0);assert.equal(g.arrows.length,0);
 for(const f of g.players){assert.deepEqual(f.cool,[0,0,0]);assert.equal(f.rooted,0);assert.equal(f.skill,-1);assert.equal(f.hp,roster[f.hero].life)}
 while(g.stage==='ready')tick();
 g.clock=STEP;g.players[1].hp=40;tick(210);assert.equal(g.stage,'over');assert.deepEqual(g.score,[2,0]);
 const t=g.t;tick(30);eq(t,g.t)
});
// The guests' own skills, from either seat.
for(const seat of [0,1]){
 const face=(a,b,metres)=>{start(...(seat?[b,a]:[a,b]),metres);if(seat)[p,q]=[q,p]};
 const step=(frames,a={},b={})=>{for(let i=0;i<frames;i++)d.tick(seat?[b,a]:[a,b])};
 const use=(j,foe={})=>{const c=roster[p.hero].skills[j],sp=p.sp;step(1,{skill:j},foe);assert.equal(p.skill,j);eq(p.sp,sp-c.cost);return c};
 const finish=(foe={})=>{let k=200;while(p.action==='skill'&&k-->0)step(1,{},foe)};
 const on=seat?' (slot 1)':' (slot 0)';
 check('Quarterly Targets aims once, so four arrows miss a rival who steps aside'+on,()=>{
  face(3,0,7);use(0);finish();step(20);assert.equal(q.hp,kaienHP-4*7);
  face(3,0,12);use(0);const seen=new Set();for(let k=0;k<75;k++){step(1,{},{x:1});for(const b of g.arrows)seen.add(b.id+':'+Math.atan2(b.vx,b.vz).toFixed(3))}
  assert.equal(seen.size,4);assert.equal(new Set([...seen].map(v=>v.split(':')[1])).size,1);assert.equal(q.hp,kaienHP);
  face(3,0,7);use(0);step(75,{},{x:1});assert.equal(q.hp,kaienHP)
 });
 check('Promotion: stamina back, 20% harder for four seconds'+on,()=>{
  face(3,0,14);p.sp=40;use(1);finish();assert.ok(p.boost>3.6&&p.boost<=4);assert.ok(p.sp>=50);
  const hit=()=>{p.x=q.x=0;p.z=1.2;q.z=-1.2;q.hp=kaienHP;step(1);step(1,{atk:true});step(40);return kaienHP-q.hp};
  assert.equal(hit(),22);step(240);assert.equal(p.boost,0);assert.equal(hit(),18)
 });
 check('Deadline waits 1.2 s, roots anyone inside and spares a runner'+on,()=>{
  face(3,0,5);use(2);let k=0;while(!g.traps.length&&k++<60)step(1);
  assert.ok(g.traps[0].late);step(70);assert.equal(q.hp,kaienHP);step(4);
  assert.equal(q.hp,kaienHP-16);assert.ok(q.rooted>.9);assert.equal(g.traps.length,0);
  face(3,0,5);use(2);k=0;while(!g.traps.length&&k++<60)step(1);step(80,{},{x:1});assert.equal(q.hp,kaienHP);assert.equal(q.rooted,0)
 });
 check('Drift circles the rival and cuts past a held guard'+on,()=>{
  face(4,0,4);const from=Math.atan2(p.x-q.x,p.z-q.z);use(0,{guard:true});finish({guard:true});
  const to=Math.atan2(p.x-q.x,p.z-q.z),turn=Math.abs(Math.atan2(Math.sin(to-from),Math.cos(to-from)));
  assert.equal(q.hp,kaienHP-moveSpec({hero:4,action:'skill',skill:0}).damage);assert.ok(turn>1.8,'turned '+turn);assert.ok(dist(p,q)<3.6)
 });
 check('A timed parry stops Drift and stuns Talha'+on,()=>{
  face(4,0,4);use(0);step(25);finish({guard:true});
  assert.equal(q.hp,kaienHP);assert.equal(p.action,'stun');assert.ok(seen('parry',q.i));
  assert.ok(g.fx.some(f=>f.type==='trace'&&f.move==='drift'&&f.outcome==='parry'))
 });
 check('Rollback restores the place and at most 20 health'+on,()=>{
  face(4,0,2.6);step(130);const x=p.x,z=p.z;step(1,{},{atk:true});step(30);assert.equal(p.hp,talhaHP-23);
  step(20,{x:1});assert.ok(Math.hypot(p.x-x,p.z-z)>1);use(1);finish();
  assert.equal(p.hp,talhaHP-23+20);assert.ok(Math.hypot(p.x-x,p.z-z)<.4);
  face(4,0,9);step(130);use(1);finish();assert.equal(p.hp,talhaHP)
 });
 check('Bass Drop hits on every side and passes under a jump'+on,()=>{
  face(4,0,3.2);const c=use(2);finish();assert.equal(q.hp,kaienHP-c.damage);
  face(4,0,3.2);use(2);step(23);step(1,{},{jump:true});finish();assert.equal(q.hp,kaienHP)
 });
 check('Still Water turns a strike and an arrow aside, then ends'+on,()=>{
  face(5,0,2.6);use(0,{atk:true});let k=0;while(p.action==='skill'&&k++<60)step(1);
  assert.equal(p.hp,enesHP);assert.equal(q.action,'stun');assert.ok(p.counter>0);
  step(1,{atk:true});assert.ok(p.counterStrike);step(25);assert.equal(q.hp,kaienHP-23);
  face(5,1,9);step(47,{},{bow:true});use(0);step(40);assert.equal(p.hp,enesHP);assert.ok(g.fx.some(f=>f.type==='parry'));
  face(5,0,2.6);use(0);finish();step(1,{},{atk:true});step(20);assert.equal(p.hp,enesHP-23)
 });
 check('Two Moves Ahead appears behind the rival, never while snared'+on,()=>{
  face(5,0,6);const side=Math.sign(p.z-q.z);use(1);finish();assert.equal(Math.sign(p.z-q.z),-side);assert.equal(q.hp,kaienHP-14);
  face(5,0,6);p.rooted=1;step(1,{skill:1});assert.equal(p.action,'idle')
 });
 check('Chain of Ideas cuts from three angles'+on,()=>{
  face(5,1,3.6);use(2);finish();assert.equal(q.hp,yuraHP-3*7);
  const yaws=g.fx.filter(f=>f.type==='trace'&&f.move==='ideas').map(f=>f.attackYaw);assert.equal(yaws.length,3);
  assert.ok(Math.max(...yaws.map(a=>Math.abs(Math.atan2(Math.sin(a-yaws[0]),Math.cos(a-yaws[0])))))>.2)
 });
 check('Firestarter burns through a guard, spares a rival who steps out and turns on its owner when reflected'+on,()=>{
  const lost=foe=>{face(6,0,7);use(0);step(260,{},foe);assert.equal(g.traps.length,0);return kaienHP-q.hp};
  assert.equal(lost({}),12+6*4);assert.equal(lost({guard:true}),6*4);assert.equal(lost({x:1}),0);
  face(6,0,7);use(0);step(12,{},{});step(1,{},{skill:0});const hp=p.hp;step(120);
  assert.ok(g.fx.some(f=>f.type==='reflect'));assert.equal(q.hp,kaienHP);assert.ok(p.hp<=hp-12-4,'his own fire burns him')
 });
 check('Flames finish a fight and never stagger'+on,()=>{
  face(6,0,7);q.hp=14;use(0);let k=0;while(q.hp>2&&k++<60)step(1);
  k=0;while(q.action==='stun'&&k++<40)step(1);step(1,{},{guard:true});assert.equal(q.action,'guard');
  while(g.stage==='fight'&&k++<200){assert.equal(q.action,'guard');step(1,{},{guard:true})}
  assert.equal(q.hp,0);assert.equal(g.stage,'result');assert.equal(g.winner,p.i)
 });
 check('Campfire gives back 20 health at most, only nearby, until a rival stamps it out'+on,()=>{
  const healed=(hp,move={},foe={})=>{face(6,0,8);p.hp=hp;use(1);finish();step(330,move,foe);return p.hp-hp};
  assert.equal(healed(50),20);assert.equal(healed(95),5);assert.ok(healed(50,{z:-1})<=4);
  assert.ok(healed(50,{},{z:1})<20);assert.ok(seen('douse'))
 });
 check('Zip Line kicks from eight metres, not nine. Guard stops it and a snare holds it'+on,()=>{
  for(const metres of [2.4,8]){face(6,0,metres);const c=use(2);let top=0;while(p.action==='skill'){step(1);top=Math.max(top,p.y)}assert.equal(q.hp,kaienHP-c.damage);assert.ok(top>1)}
  face(6,0,9);use(2);finish();assert.equal(q.hp,kaienHP);
  face(6,0,7);use(2);finish({guard:true});assert.equal(q.hp,kaienHP);assert.ok(seen('block',q.i));
  face(6,0,7);p.rooted=1;step(1,{skill:2});assert.equal(p.action,'idle')
 });
 check('Rogue Wave throws a rival back. A jump, a sidestep or a guard answers it'+on,()=>{
  const ride=foe=>{
   face(7,0,6.4);use(0);let k=0,last=null;
   while(p.action==='skill'||g.traps.length){last=g.traps[0]?.z??last;step(1,{},foe(g.traps[0]));assert.ok(++k<160)}
   step(20);return [kaienHP-q.hp,dist(p,q),Math.abs(last-q.z)]
  };
  const [lost,far]=ride(()=>({}));assert.equal(lost,20);assert.ok(far>8,'thrown to '+far);assert.ok(seen('splash'));
  const [dry,,past]=ride(t=>({jump:!!t&&dist(t,q)<2}));assert.equal(dry,0);assert.ok(past>2,'the wave rolls on underneath');
  assert.equal(ride(()=>({x:1}))[0],0);
  assert.equal(ride(()=>({guard:true}))[0],0);assert.ok(seen('block',q.i))
 });
 check('Unsinkable halves blows for three seconds and cannot be finished off'+on,()=>{
  const struck=wait=>{step(wait);p.x=q.x=0;p.z=1.1;q.z=-1.1;const hp=p.hp;step(1);step(1,{},{atk:true});step(20);const out=[hp-p.hp,p.action];step(40);return out};
  face(7,0,2.6);use(1);finish();assert.ok(p.afloat>2.5&&p.afloat<=3);
  assert.deepEqual(struck(0),[12,'idle']);p.hp=5;assert.deepEqual(struck(0),[4,'idle']);
  assert.equal(p.hp,1);assert.equal(g.stage,'fight');p.hp=seaHP;
  while(p.afloat)step(1);assert.deepEqual(struck(20),[23,'stun']);
  face(7,0,2.6);use(1);finish();step(1,{guard:true},{skill:2});step(45,{guard:true});assert.equal(p.action,'stun','a broken guard still staggers')
 });
 check('Riptide drags a rival in from eight metres. A guard or a jump holds'+on,()=>{
  const pull=(metres,foe={},from=0)=>{face(7,0,metres);use(2);for(let k=1;k<45;k++)step(1,{},k>=from?foe:{});return [kaienHP-q.hp,dist(p,q)]};
  for(const metres of [3.4,7.9]){const [lost,near]=pull(metres);assert.equal(lost,12);assert.ok(near<2.2,'left at '+near)}
  assert.deepEqual(pull(8.3)[0],0);eq(pull(8.3)[1],8.3);
  const [safe,held]=pull(7,{guard:true});assert.equal(safe,0);assert.ok(held>6.9);
  const [air,still]=pull(7,{jump:true},12);assert.equal(air,0);eq(still,7)
 })
 check('Called It turns a strike aside and sends an arrow back, both for a harder hit'+on,()=>{
  const halukHP=roster[8].life;
  face(8,0,2.6);use(0,{atk:true});let k=0;while(p.action==='skill'&&k++<60)step(1);
  assert.equal(p.hp,halukHP);assert.equal(q.action,'stun');assert.ok(p.counter>0);assert.ok(p.boost>2&&p.boost<=3);assert.ok(seen('called',p.i));
  face(8,1,9);step(47,{},{bow:true});use(0);step(60);
  assert.equal(p.hp,halukHP);assert.ok(seen('reflect',p.i));assert.ok(q.hp<roster[1].life,'the arrow came back');
  face(8,0,2.6);use(0);finish();assert.equal(p.boost,0);step(1,{},{atk:true});step(20);assert.equal(p.hp,halukHP-23)
 });
 check('Power Nap gives back 16 health in four breaths until a hit wakes him'+on,()=>{
  const halukHP=roster[8].life,nap=roster[8].skills[1].amount;assert.equal(nap,16);
  face(8,0,9);p.hp=halukHP-30;use(1);finish();assert.equal(p.hp,halukHP-30+nap);
  face(8,0,9);p.hp=halukHP-8;use(1);finish();assert.equal(p.hp,halukHP);
  face(8,0,2.4);p.hp=halukHP-30;use(1);step(40);step(1,{},{atk:true});step(30);
  assert.notEqual(p.action,'skill');assert.equal(p.hp,halukHP-30+nap/4-23)
 });
 check('Secret Sauce breaks a guard and holds the rival for 1.2 seconds'+on,()=>{
  face(8,0,2.8);const c=use(2,{guard:true});finish({guard:true});
  assert.equal(q.hp,kaienHP-c.damage);assert.ok(seen('break',q.i));assert.ok(seen('stuck',q.i));assert.ok(q.rooted>.5&&q.rooted<=1.2);
  const far=dist(p,q);step(20,{},{z:-1});assert.ok(Math.abs(dist(p,q)-far)<.05,'walked while stuck');
  face(8,0,2.8);use(2);step(30);step(40,{},{dash:true,x:1});assert.equal(q.hp,kaienHP);assert.equal(q.rooted,0)
 });
 check('Crescendo cuts three times, harder each time'+on,()=>{
  face(9,0,2.5);const c=use(0),lost=[];let hp=q.hp;
  while(p.action==='skill'){step(1);if(q.hp<hp){lost.push(hp-q.hp);hp=q.hp}}
  assert.deepEqual(lost,c.rise.map(r=>Math.round(c.damage*r)));assert.ok(lost[0]<lost[1]&&lost[1]<lost[2])
 });
 check('False Note slips past a held guard and through a blow. A timed parry stops it'+on,()=>{
  const ardaHP=roster[9].life;
  face(9,0,3.6);const c=use(1,{guard:true});finish({guard:true});assert.equal(q.hp,kaienHP-c.damage);
  face(9,0,3.6);use(1);step(30);finish({guard:true});assert.equal(q.hp,kaienHP);assert.equal(p.action,'stun');
  assert.ok(g.fx.some(f=>f.type==='trace'&&f.move==='note'&&f.outcome==='parry'));
  face(9,0,2.6);use(1);step(10);step(1,{},{atk:true});finish();assert.equal(p.hp,ardaHP,'untouchable during the fake')
 });
 check('Encore plays the last skill again while it recharges and pays only for itself'+on,()=>{
  const c=roster[9].skills[2];
  face(9,0,2.5);step(1,{skill:2});assert.equal(p.skill,0,'Crescendo before anything else');assert.ok(seen('encore',p.i));
  face(9,0,2.5);use(0);finish();assert.ok(p.cool[0]>0);
  const sp=p.sp,cool=p.cool[0];q.hp=kaienHP;step(1,{skill:2});
  assert.equal(p.skill,0);eq(p.sp,sp-c.cost);assert.ok(p.cool[2]>c.cd-.1);assert.ok(p.cool[0]<=cool);
  finish();assert.ok(q.hp<kaienHP);step(1,{skill:2});assert.equal(p.action,'idle','Encore itself recharges');
  face(9,0,3.6);use(1);finish();step(1,{skill:2});assert.equal(p.skill,1,'False Note after False Note')
 });
 check('Fair Trade halves a blow, keeps Sanjar on his feet and charges the rival in full'+on,()=>{
  const sanjarHP=roster[10].life;
  face(10,0,2.4);use(0);step(5);step(1,{},{atk:true});step(20);
  assert.equal(p.action,'skill','still standing firm');assert.equal(p.hp,sanjarHP-12);assert.equal(q.hp,kaienHP-23);assert.ok(seen('paid',q.i));
  face(10,1,9);step(47,{},{bow:true});use(0);step(60);
  assert.ok(p.hp<sanjarHP&&q.hp<yuraHP,'an arrow is paid for too');assert.ok(yuraHP-q.hp>sanjarHP-p.hp);
  face(10,0,2.4);use(0);finish();step(1,{},{atk:true});step(20);assert.equal(p.hp,sanjarHP-23);assert.equal(q.hp,kaienHP)
 });
 check('Horon stamps three times on every side. A jump clears a stamp, a guard blocks'+on,()=>{
  const lost=(foe=()=>({}))=>{face(10,0,3.2);use(1);const cuts=[];let hp=q.hp,k=0;
   while(p.action==='skill'&&k<200){step(1,{},foe(k++));if(q.hp<hp){cuts.push(hp-q.hp);hp=q.hp}}return cuts};
  assert.deepEqual(lost(),[8,8,14]);assert.deepEqual(lost(()=>({guard:true})),[]);
  assert.ok(lost(k=>({jump:k===12})).length<3)
 });
 check('Done Properly breaks a guard once. After a miss he does it again'+on,()=>{
  face(10,0,2.7);const c=use(2,{guard:true});let k=0;while(p.action==='skill'&&k++<200)step(1,{},{guard:true});
  assert.equal(q.hp,kaienHP-c.damage);assert.ok(seen('break',q.i));assert.ok(k<c.duration*.6*60,'finished early after '+k);
  face(10,0,2.7);use(2);step(12);q.x+=5;step(22);assert.equal(q.hp,kaienHP);q.x-=5;finish();
  assert.ok(seen('redo',p.i));assert.equal(q.hp,kaienHP-c.damage)
 })
}
check('All 110 ordered practice matchups beat an idle player',()=>{
 for(const a of roster.keys())for(const b of roster.keys())if(a!==b){
  start(a,b);let steps=15000;while(g.stage!=='over'&&steps-->0)tick(1,null,{});
  assert.equal(g.stage,'over');assert.equal(g.winner,0);
 }
});
check('158 seeded bot duels finish within bounds and use every skill',()=>{
 const skills=new Set(),wins=roster.map(()=>0);let maxBytes=0,frames=0;
 for(let run=0;run<9;run++)for(const a of roster.keys())for(const b of roster.keys())if(a!==b&&(run===8||Math.max(a,b)<3)){
  start(a,b);let steps=18500;
  while(g.stage!=='over'&&steps-->0){
   tick(1,null,null);frames++;
   for(const f of g.players){
    assert.ok(f.hp>=0&&f.hp<=roster[f.hero].life&&f.sp>=0&&f.sp<=100);
    assert.ok(f.y>=0&&Math.hypot(f.x,f.z)<13.501&&Number.isFinite(f.yaw));assert.ok(f.phase>=0&&f.phase<=1);
    if(f.action==='skill')skills.add(roster[f.hero].skills[f.skill].id);else assert.equal(f.skill,-1);
   }
   // An Encore shows as the skill it repeats.
   if(g.fx.some(f=>f.type==='encore'))skills.add('encore');
   if(steps%30===0)maxBytes=Math.max(maxBytes,Buffer.byteLength(JSON.stringify(g)));
   assert.ok(g.arrows.length<=20&&g.fx.length<=24&&g.traps.length<=4)
  }
  assert.equal(g.stage,'over');assert.equal(Math.max(...g.score),2);wins[g.players[g.winner].hero]++;
 }
 console.log({wins,skills:[...skills],frames,maxBytes});assert.equal(skills.size,3*roster.length);assert.ok(maxBytes<32768)
});
console.log(n+' checks passed.');
