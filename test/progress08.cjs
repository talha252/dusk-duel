'use strict';
// Exercise the actual engine, career UI and gear data without the 3D scene.
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {window}=new JSDOM('<section id="panel"></section>');
const $=id=>window.document.getElementById(id);
const on=(id,f)=>$(id).onclick=f;
const modal=(title,body)=>$('panel').innerHTML='<h2>'+title+'</h2>'+body;
const source=['engine','showcase','progress'].map(file=>
  require('../tools/source.cjs')('v08/'+file+'.js')).join('\n;');
let saves=0,back;
const api=Function('$','on','modal','saveCareer','openAccount',source+`
 const preference=0,ensureWorld=()=>true,icon=id=>id,accountStatus=()=>'Guest';
 return {careerBuild,careerSummary,readCareer,loadCareer,earnCareer,openCareer,
         roster,cleanBuild,createDuel,skillCost,skillCooldown,STILL};
`)($,on,modal,()=>saves++,callback=>back=callback);
const {careerBuild,careerSummary,readCareer,loadCareer,earnCareer,openCareer,
       roster,cleanBuild,createDuel,skillCost,skillCooldown,STILL}=api;
const empty=readCareer(),standard=cleanBuild(null);
const click=id=>{
  assert.ok($(id)&&!$(id).disabled,'Missing or disabled control '+id);
  $(id).click()
};

assert.equal(empty.v,1);
assert.equal(empty.fighters.length,10);
// A save from before v0.11 has eight fighters. The two newcomers start at zero.
loadCareer({v:1,fighters:empty.fighters.slice(0,8).map((f,i)=>i===7?{...f,xp:60,matches:1}:f)});
assert.equal(readCareer().fighters.length,10);assert.equal(readCareer().fighters[7].xp,60);assert.deepEqual(readCareer().fighters[9],empty.fighters[9]);
loadCareer(null);
for(const bad of [null,[],{v:2,fighters:[]},{v:1,fighters:[{xp:-5,wins:999,uses:['3',NaN,1.3],gear:[1,1,1],paths:[1,1,1]}]}]){
  loadCareer(bad);assert.deepEqual(readCareer(),empty)
}
assert.equal(saves,0);
assert.equal(careerSummary(),'Kaien · Lv 1 · 0 / 60 XP');
openCareer();
click('careerAccount');
assert.equal(back,openCareer);
click('cGear');
assert.equal($('cItem0-0').disabled,true);
$('cItem0-0').click();
assert.equal(saves,0);
const loss=earnCareer(0,false,[0,0,0]);
assert.match(loss,/\+60 XP/);
assert.match(loss,/Red Fang unlocked/);
assert.equal(saves,1);
assert.deepEqual(careerBuild(0),standard);
openCareer();click('cGear');click('cItem0-0');
assert.equal(careerBuild(0).power,4);
assert.equal(saves,2);
assert.equal(window.document.activeElement.id,'cItem0-0');
click('cItem0-0');assert.deepEqual(careerBuild(0),standard);
const win=earnCareer(1,true,[3,8,2]);
assert.match(win,/\+120 XP/);
assert.match(win,/Player level 2/);
assert.match(win,/Recoil Shot · Rank 3/);
assert.deepEqual(readCareer().fighters[1],{xp:120,matches:1,wins:1,uses:[3,8,2],paths:[0,0,0],gear:[0,0,0]});
assert.deepEqual(careerBuild(1).skills,[2,3,1]);
assert.equal(careerSummary(1),'Yura · Lv 2 · 60 / 80 XP');
openCareer();click('cFighter1');
assert.equal($('cPath0-1'),null);
click('cPath1-1');
assert.deepEqual(careerBuild(1).paths,[0,1,0]);
assert.deepEqual(careerBuild(0),standard);
const snapshot=readCareer();
loadCareer(null);
assert.deepEqual(readCareer(),empty);
loadCareer(JSON.parse(JSON.stringify(snapshot)));
assert.deepEqual(readCareer(),snapshot);
readCareer().fighters[1].paths[1]=0;
careerBuild(1).paths[1]=0;
assert.deepEqual(readCareer(),snapshot,'Returned values are snapshots');
console.log('PASS save normalization, profile round trip, XP, player level, mastery, unlocks and fighter isolation');

loadCareer(null);
for(const [hero,fighter] of roster.entries()){
  let previous=0;
  for(const [uses,level] of [[2,1],[3,2],[7,2],[8,3],[17,3],[18,4],[35,4],[36,5]]){
    const news=earnCareer(hero,true,Array(3).fill(uses-previous));
    assert.deepEqual(careerBuild(hero).skills,[level,level,level]);
    if(level===5)assert.match(news,/Awakened/);
    previous=uses
  }
  openCareer();click('cFighter'+hero);
  assert.equal($('cPage').querySelectorAll('.cAwake').length,3);
  for(const [slot,skill] of fighter.skills.entries()){
    assert.ok($('cPage').textContent.includes(skill.name));
    const p={hero,build:careerBuild(hero)};
    assert.equal(skillCost(p,slot),skill.cost-4);
    assert.equal(skillCooldown(p,slot),skill.cd*78/100);
    click('cPath'+slot+'-1');
    p.build=careerBuild(hero);
    assert.equal(skillCost(p,slot),skill.cost-7);
    assert.equal(skillCooldown(p,slot),skill.cd*90/100);
    // A loadout is opt-in. An ordinary duel still uses only base stats.
    const pair=[hero,hero^1],duel=createDuel(pair,[p.build]);
    assert.deepEqual(createDuel(pair).g.players[0].build,standard);
    duel.g.stage='fight';
    duel.tick([{...STILL(),skill:slot},STILL()]);
    const active=duel.g.players[0];
    assert.equal(active.uses[slot],1);
    assert.equal(active.sp,100-skillCost(p,slot));
    assert.equal(active.cool[slot],skillCooldown(p,slot));
    duel.tick([{...STILL(),skill:slot},STILL()]);
    assert.equal(active.uses[slot],1,'A rejected input does not award a use')
  }
}
console.log('PASS all 30 skills, every rank threshold, both paths, balanced vs upgraded cast costs and cooldowns');

const maxed=readCareer(),f=maxed.fighters[0];
f.xp=999999999;
for(let weapon=0;weapon<=3;weapon++)for(let armor=0;armor<=3;armor++)for(let charm=0;charm<=3;charm++){
  f.gear=[weapon,armor,charm];
  loadCareer(maxed);
  const build=careerBuild(0);
  assert.deepEqual(build,cleanBuild(build));
  assert.equal(build.power+build.guard+build.speed,f.gear.reduce((sum,item)=>sum+[0,4,5,5][item],0))
}
assert.equal(careerSummary(),'Kaien · Lv 30 · Max');
openCareer();
assert.match($('cRecord').textContent,/Player level 100/);
click('cGear');
for(let slot=0;slot<3;slot++)for(let item=0;item<3;item++){
  click('cItem'+slot+'-'+item);
  assert.equal(readCareer().fighters[0].gear[slot],item+1)
}
assert.deepEqual(careerBuild(0),{power:5,guard:5,speed:5,skills:[5,5,5],paths:[1,1,1]});
assert.equal($('cPage').querySelectorAll('[aria-pressed=true]').length,3);
console.log('PASS all 64 equipment combinations, mastery and player level caps, slot limits');
window.close();
