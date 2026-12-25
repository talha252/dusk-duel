'use strict';
// node test/modes06.cjs — no browser, network, or npm packages required.
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
const {createDuel,roster,STILL,STEP,venues,validVenue,versusRoute,isRoute,soloFormat}=
  Function(read('v08/engine.js')+'\n;'+read('v08/modes.js')+
    '\n;return {createDuel,roster,STILL,STEP,venues,validVenue,versusRoute,isRoute,soloFormat}')();
const ids=venues.map((_,i)=>i);
assert.deepEqual(roster.map(r=>r.name),['Kaien','Yura','Ren','Merve','Talha','Enes','Ferit','Ahmet Hakan','Haluk','Arda','Sanjar']);
assert.deepEqual(venues.map(v=>v.country),['Türkiye','Russia','USA','China','Japan','Cappadocia','Egypt','Norway','Korea','Trabzon','Yomra']);
for(const bad of [-1,11,1.5,null,undefined,NaN,'0',false]){
  assert(!validVenue(bad));
  assert(!isRoute([bad],'classic',bad,1,0));
  assert(!isRoute([0],'classic',0,bad,0));
}
for(const host of ids)for(const guest of ids){
  const fixed=versusRoute('classic',host,guest,0);
  assert.deepEqual(fixed,[host]);
  assert(isRoute(fixed,'classic',host,guest,0));
  assert(!isRoute(fixed,'survival',host,guest,0));
  assert(!isRoute([host,guest],'classic',host,guest,0));
  if(host===guest){
    assert(!isRoute(versusRoute('tour',host,guest,0),'tour',host,guest,0));
    continue;
  }
  const neutral=[],others=ids.length-2;
  for(let match=0;match<2*others;match++){
    const route=versusRoute('tour',host,guest,match);
    assert.deepEqual(route.slice(0,2),[host,guest]);
    assert.deepEqual([...route].sort((a,b)=>a-b),ids);
    assert(isRoute(route,'tour',host,guest,match));
    assert(!isRoute(route,'tour',guest,host,match));
    assert(!isRoute(route,'tour',host,guest,match+1));
    for(const bad of [null,route.join(),route.slice(0,3),[...route,0],[host,guest,guest,...route.slice(3)]]){
      assert(!isRoute(bad,'tour',host,guest,match));
    }
    neutral.push(route[2]);
  }
  assert.equal(new Set(neutral.slice(0,others)).size,others);
  assert.deepEqual(neutral.slice(0,others),neutral.slice(others));
}
console.log('PASS all arena pairs, route validation and neutral rematch rotation');

// Always advance the real countdown and end animation. A bounded loop catches
// a mode that never exits or accidentally starts another best-of-three round.
function advance(duel,stage,limit=200){
  let ticks=0;
  while(duel.g.stage===stage&&ticks<limit){
    duel.tick([STILL(),STILL()]);ticks++;
  }
  assert.notEqual(duel.g.stage,stage,'stuck in '+stage);
  return ticks;
}
function fight(duel){
  assert.equal(duel.g.stage,'ready');
  advance(duel,'ready');
  assert.equal(duel.g.stage,'fight');
  assert.equal(duel.g.clock,75);
}
function finish(duel,winner,stage='over'){
  const g=duel.g;
  assert.equal(g.stage,'result');
  assert.equal(g.winner,winner);
  assert(advance(duel,'result')>=3/STEP);
  assert.equal(g.stage,stage);
  if(stage==='over')assert.equal(g.winner,winner);
}
// Classic and a first tour stop must produce identical contact, stamina, HP
// and animations on the same input. Only the handoff after the KO differs.
for(const hero of roster.keys()){
  const rival=(hero+1)%roster.length,run=soloFormat('tour',0,hero,rival);
  const classic=createDuel([hero,rival]),solo=run.begin();
  for(const duel of [classic,solo]){
    fight(duel);
    const [p,q]=duel.g.players;
    p.z=1;q.z=-1;q.hp=roster[hero].power;
  }
  for(let i=0;i<30&&classic.g.stage==='fight';i++){
    for(const duel of [classic,solo])duel.tick([{atk:i===0},STILL()]);
    assert.deepEqual(solo.g,classic.g);
  }
  assert.equal(solo.g.players[1].hp,0);
  assert.equal(run.hits,1);
  assert.equal(run.damage,roster[hero].power);
  finish(solo,0);
  assert.equal(solo.g.players[1].phase,1);
  assert.equal(run.resolve(solo.g),'next');
  finish(classic,0,'ready');
  assert.deepEqual(classic.g.score,[1,0]);
  fight(classic);
  classic.g.clock=STEP;classic.tick([STILL(),STILL()]);
  finish(classic,-1,'ready');
  assert.deepEqual(classic.g.score,[1,0]);
  fight(classic);
  classic.g.players[1].hp=1;classic.g.clock=STEP;classic.tick([STILL(),STILL()]);
  finish(classic,0);
  assert.deepEqual(classic.g.score,[2,0]);
}
console.log('PASS strike parity across all fighters, KO animation, Classic draws and first to two');

for(const kind of ['tour','survival']){
  // Run all 75 seconds. Prevent early knockouts without bypassing the bot.
  const run=soloFormat(kind,1,0,2),duel=run.begin();
  fight(duel);
  duel.g.players[0].inv=76;
  duel.g.players[1].hp=50;
  assert(Math.abs(advance(duel,'fight',4502)-4500)<=1);
  assert.equal(duel.g.clock,0);
  finish(duel,0);
  assert.equal(run.resolve(duel.g),'next');

  for(const hero of roster.keys())for(const first of roster.keys())if(first!==hero){
    const start=(hero+first)%venues.length,life=roster[hero].life;
    const run=soloFormat(kind,start,hero,first),tour=kind==='tour';
    const order=[...roster.keys()].filter(i=>i!==hero);
    const offset=order.indexOf(first);
    let hp=life;
    // Set up just the last tick of close rounds. The engine computes the
    // winner by remaining health fraction, including ties across hero classes.
    function round(wins,expected){
      const duel=run.begin(),g=duel.g,[p,q]=g.players;
      assert.equal(run.wins,wins);
      assert.equal(run.venue(),(start+wins)%venues.length);
      assert.equal(p.hero,hero);
      assert.notEqual(q.hero,hero);
      assert.equal(q.hero,order[(offset+wins)%order.length]);
      assert.equal(p.hp,hp);
      assert.equal(q.hp,roster[q.hero].life);
      fight(duel);
      const winner=expected==='draw'?-1:expected==='lost'?1:0;
      p.hp=winner===-1?life/2:winner===1?1:wins?hp:life-50;
      q.hp=winner===-1?q.hp/2:winner===1?q.hp:1;
      g.clock=STEP;duel.tick([STILL()]);
      finish(duel,winner);
      assert.equal(run.resolve(g),expected);
      if(winner===0&&!tour)hp=Math.min(life,p.hp+20);
      assert.equal(run.health,hp);
      assert.equal(run.wins,wins+(winner===0?1:0));
    }
    for(let i=0;i<(tour?5:11);i++){
      if(i===1)round(i,'draw');
      if(tour&&i===3)round(i,'lost');
      round(i,tour&&i===4?'complete':'next');
    }
    if(!tour)round(11,'lost');
  }
}
console.log('PASS 75-second rounds, tour retries, survival +20 HP cap, draws and rival rotation for all 90 pairings');

// Use the bundled Three.js and the real stage switcher. Only texture painting
// is stubbed, since these checks exercise geometry and animated transforms.
const T={},library=read('deploy/template.html').match(/<script>([\s\S]*?)<\/script>/)[1];
Function('module','exports',library)({exports:T},T);
const gradient=()=>({addColorStop(){}});
const context={createLinearGradient:gradient,createRadialGradient:gradient};
for(const method of 'arc beginPath bezierCurveTo clip fill fillRect lineTo moveTo quadraticCurveTo restore rotate save scale stroke strokeRect translate'.split(' ')){
  context[method]=()=>{};
}
const document={createElement:()=>({getContext:()=>context})};
const modules=['arena','bosphorus','winter','frontier','dragon','sakura','cappadocia','egypt','fjord','rooftop','sumela','school'].map(n=>read('v06/'+n+'.js'));
const manager=Function('THREE','document',modules.join('\n;')+'\n;return arenaManager')(T,document);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),arena=manager(scene);
camera.position.set(1.2,2.45,10.8);
for(const index of ids){
  arena.select(index);
  assert.equal(scene.children.length,1,'previous scenery was not removed');
  for(const time of [0,37.5,75]){
    arena.render(time,STEP,camera);
    scene.updateMatrixWorld();
    let meshes=0;
    scene.traverse(o=>{
      assert(o.matrixWorld.elements.every(Number.isFinite),venues[index].name+' transform');
      if(!o.isMesh)return;
      meshes++;
      for(const [key,attr] of Object.entries(o.geometry.attributes)){
        assert(attr.array.every(Number.isFinite),venues[index].name+' '+key);
      }
    });
    assert(meshes>0);
  }
}
console.log('PASS all eleven animated arenas have finite geometry and transforms');
