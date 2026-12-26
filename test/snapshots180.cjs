'use strict';
// node test/snapshots180.cjs — a guest takes every picture that a real host sends and refuses broken ones.
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
let seed=180;
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const {createDuel,roster,take,link,claims,viewers}=Function('Math',read('engine.js')+read('snapshots.js')+`
const link={judged:false},playerAccount={name:'Test'},claims=[];
function queueReceipt(entry){claims.push(entry)}
let teamMatch,picks,duelBuilds=[],buffer,previous,stableDelta,blend,state,lastFX=0;
function take(g,heroes,team,count){picks=heroes;teamMatch=team;buffer=state=null;takeSnapshot(g,count);return state===g&&g!==null}
return {createDuel,roster,take,link,claims,viewers:()=>liveViewers}`)(math);
const teams={builds:[]},copy=g=>JSON.parse(JSON.stringify(g));
const good=[],seen=new Set();
// Fights between computer players leave every kind of trap, arrow and effect behind.
function film(heroes){
  const {g,tick}=createDuel(heroes),team=heroes.length>2?teams:null;
  for(let t=0;t<60*30&&g.stage!=='over';t++){
    tick(heroes.map(()=>null));
    const kinds=[...g.fx.map(f=>f.type),...g.traps.map(k=>'trap '+Object.keys(k)),...g.arrows.map(()=>'arrow'),...g.players.map(p=>p.action)];
    if(t%30&&kinds.every(k=>seen.has(k)))continue;
    kinds.forEach(k=>seen.add(k));
    const sent=copy({...g,fx:g.fx.filter(f=>g.t-f.at<1)});
    assert(take(sent,heroes,team),'a real picture was refused: '+heroes+' at '+g.t);
    good.push([copy(sent),heroes,team])
  }
}
roster.forEach((_,i)=>film([i,(i+1)%roster.length]));
film([0,1,2,3]);film([4,6,9,10]);
console.log('PASS '+good.length+' real pictures of duels and team fights, with '+seen.size+' kinds of effects, traps and actions');

const nan=[NaN,Infinity,null,'1',undefined];
const broken={
  'stage':['','paused',null],'t':nan,'clock':nan,'count':nan,'round':[...nan,0,1000,1.5],'winner':[...nan,2,-2,.5],
  'score':[null,[0],[0,3],[-1,0],[0,.5],[0,0,0]],'players':[null,{},[]],'arrows':[null,{},Array(41).fill({})],
  'traps':[null,{},Array(17).fill({})],'fx':[null,{},Array(25).fill({})],
  'players.0':[null,0],'players.0.i':[1,-1,'0'],'players.0.hero':[99,null,'0'],'players.0.combo':[4,-1,'1',null],
  'players.0.cool':[null,[0,0],[0,0,NaN],[0,0,0,0]],'players.0.uses':[null,[0,0],[0,0,-1],[0,0,1e4],[0,0,.5]],
  'players.0.boost':[...nan,-1,5],'players.0.afloat':[NaN,'x',undefined,-1,4],'players.0.action':['','fly',null,'constructor'],
  'players.0.hitStun':[0,1,null,undefined],'players.0.dodgeQueued':[0,1,null,undefined],'players.0.attackYaw':[NaN,'1',undefined],
  'players.0.dodgeCharges':[-1,99,.5,null],'players.0.dodgeRecharge':[-1,1e6,.5,null],'players.0.dodgeLockout':[-1,1e6,.5,null],'players.0.cd':[99,-1,null],
  'players.0.reactSide':[0,2,null],'players.0.react':['dance',null,undefined],'players.0.stunId':[-1,.5,'1',null],
  'players.0.target':[0,-1,99,.5,null]
};
for(const key of ['chainTime','rooted','breakCd','counter','reactTime','yaw','x','y','z','vy','hp','sp','hit','moveX','moveZ','phase','charge'])
  broken['players.0.'+key]=nan;
const inArrow={i:[-1,99,.5,null]},inTrap={i:[-1,99,.5,null]},inEffect={i:[-1,99,.5,null],hero:[99,null]};
for(const key of ['x','y','z','vx','vy','vz'])inArrow[key]=nan;
for(const key of ['x','z','age','life'])inTrap[key]=nan;
for(const key of ['late','wave','tide','held','fire','camp'])inTrap[key]=[0,1,null,'yes'];
for(const key of ['x','y','z','at','id','amount'])inEffect[key]=nan;
const inTrace={attackYaw:nan,reach:[...nan,0,-1,5.1],cone:[...nan,-1,181],part:[3,-1,null],outcome:['','crash',null]};
let refused=0;
function refuse([g,heroes,team],path,values){
  const keys=path.split('.'),last=keys.pop();
  for(const value of values){
    const bad=copy(g),at=keys.reduce((o,k)=>o[k],bad);
    assert(Object.hasOwn(at,last)||values===inTrap[last]||path==='players.0.stunId','no '+path+' in the picture');
    at[last]=value;
    assert(!take(bad,heroes,team),path+' = '+JSON.stringify(value)+' was accepted');refused++
  }
}
const inside=(list,fields,wanted=()=>true)=>{
  const shot=good.find(([g])=>g[list].some(wanted));assert(shot,'no picture with '+list);
  const n=shot[0][list].findIndex(wanted);
  for(const [key,values] of Object.entries(fields))refuse(shot,list+'.'+n+'.'+key,values)
};
for(const shot of [good[0],good.at(-1)])for(const [path,values] of Object.entries(broken))refuse(shot,path,values);
inside('arrows',inArrow);inside('traps',inTrap);inside('traps',{dx:nan,dz:nan},t=>t.wave);
inside('fx',inEffect);inside('fx',inTrace,f=>f.type==='trace');
// Frost is rare in these fights, so an ordinary effect stands in for it.
const cold=copy(good.find(([g])=>g.fx.length));Object.assign(cold[0].fx[0],{type:'ice',source:0});assert(take(copy(cold[0]),cold[1],cold[2]));refuse(cold,'fx.0.source',[-1,99,null,undefined]);
for(const list of ['arrows','traps','fx']){
  const shot=good.find(([g])=>g[list].length),bad=copy(shot[0]);bad[list][0]=null;assert(!take(bad,shot[1],shot[2]));refused++
}
// Nothing at all, another fighter than agreed, a duel's picture in a team fight, and a partner as the target.
for(const g of [null,undefined,0,'',[],{}])assert(!take(g,[0,1],null));
assert(!take(copy(good[0][0]),[5,6],null));assert(!take(copy(good[0][0]),[0,1],teams));
refuse(good.at(-1),'players.0.target',[1]);
console.log('PASS '+refused+' broken pictures are refused');

// Hosts from before the dodge charges send a cooldown alone.
const old=copy(good[0][0]);
for(const p of old.players){for(const key of ['dodgeCharges','dodgeRecharge','dodgeLockout'])delete p[key];p.cd=.5}
assert(take(copy(old),...good[0].slice(1)));
old.players[1].dodgeCharges=1;assert(!take(old,...good[0].slice(1)));
// The page builds the winner's portrait itself and never takes one from the host.
const portrait={...copy(good[0][0]),celebration:{hero:1}};
assert(take(portrait,...good[0].slice(1)));assert(!('celebration' in portrait));
console.log('PASS older hosts, and no winner portrait from the other side');

// A judged Tour announces the receipt at the end of a stop. Its final receipt belongs to the result screen.
const stop={...copy(good[0][0]),verified:true,tour:true,stop:3,score:[4,0],stage:'result',
  match:'a'.repeat(20),receipt:'b'.repeat(20)};
const visit=changes=>take({...copy(stop),...changes},good[0][1],null);
assert(visit({}));
link.judged=true;
assert(visit({verified:false}));
assert(visit({receipt:'invalid'}));
assert(!visit({stop:5}));
assert(!visit({score:[6,0]}));
assert.equal(claims.length,0);
assert(visit({}));assert(visit({}));
assert(visit({score:[5,0],receipt:stop.match,stop:4,stage:'over'}));
assert.deepEqual(claims.map(({name,id})=>[name,id]),[['Test',stop.receipt]]);
console.log('PASS only a verified Tour stop queues a receipt, once, apart from the final result');

// Viewers are presentation metadata. Only trust a public referee, for duels and teams alike.
for(const [picture,heroes,team] of [good[0],good.at(-1)]){
  const room=team||link;
  const check=(n,expected)=>{
    const g=copy(picture);
    assert(take(g,heroes,team,n));
    assert.equal(viewers(),expected);
    assert.equal('viewers' in g,false)
  };
  room.judged=true;room.listed=false;check(12,null);
  room.listed=true;room.judged=false;check(12,null);
  room.judged=true;
  for(const n of [1,32,0])check(n,n);
  for(const n of [...nan,33,-1,.1])check(n,null)
}
console.log('PASS only a public referee can set a bounded viewer count, outside the simulation');
