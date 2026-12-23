'use strict';
// node test/balance05.cjs [--quick | --duels=240] [--baseline | --candidate | --guests] [--cases] [--seed=123]
// --guests plays the candidate with all eight fighters.
// Each scenario uses a fresh simulation. Only the engine's Math.random is replaced.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const args=process.argv.slice(2),has=s=>args.includes(s);
assert(!(has('--baseline')&&has('--guests')), 'v0.4 has only the original three fighters. Use --guests without --baseline.');
const heroes=['Kaien','Yura','Ren',...has('--guests')?['Merve','Talha','Enes','Guest 1','Ahmet Hakan']:[]];
const pairs=heroes.flatMap((_,a)=>heroes.map((_,b)=>[a,b])).filter(([a,b])=>a<b),lap=2*pairs.length;
const count=has('--cases')?0:has('--quick')?4*lap:Number(args.find(s=>s.startsWith('--duels='))?.split('=')[1]||240);
assert(Number.isInteger(count)&&count>=0&&count%lap===0,`Choose a multiple of ${lap} duels`);
const baseSeed=Number(args.find(s=>s.startsWith('--seed='))?.split('=')[1]||0x19d93c6f)>>>0;
const round=x=>Math.round(x*100)/100;
function engine(ver){
 const math=Object.create(Math);let n=0;
 math.random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
 const script=fs.readFileSync(path.join(__dirname,'..',ver==='v0.4'?'v04/engine.js':'v07/engine.js'),'utf8');
 const {createDuel,roster,STEP,canEscape}=new Function('Math',script+'\nreturn {createDuel,roster,STEP,canEscape:typeof canBreak==="function"?canBreak:()=>false}')(math);
 assert.equal(STEP,1/60);
 assert.deepEqual(roster.slice(0,heroes.length).map(f=>f.name),heroes,'Unexpected fighter order');
 return {ver,roster,canEscape,seed:(pair,seed)=>{n=seed>>>0;return createDuel(pair)}};
}
function tournament(e){
 const wins=heroes.map(()=>heroes.map(()=>0)),seats=heroes.map(()=>[0,0]);
 const byHero=heroes.map(()=>({guard:0,block:0,parry:0,dash:0,perfect:0,counter:0,breaker:0,feint:0,whiff:0,break:0,reflect:0}));
 const lengths=[],traces=[],observed=[],locked=[],recoverTimes=[];
 let hardMax=0,ko=0,timeout=0,draw=0,firstSeat=0,clockTicks=0,rounds=0,totalStun=0;
 // Reuse the same random stream for a seat reversal, and the same independent
 // base seed per matchup on both releases. Outcomes may diverge after one decision.
 for(let k=0;k<count/lap;k++)for(const [n,[a,b]] of pairs.entries()){
  const seed=(baseSeed+Math.imul(k*pairs.length+n,0x9e3779b9))>>>0;
  for(const pair of [[a,b],[b,a]]){
   const {tick,g}=e.seed(pair,seed);
   let steps=0,lastId=0,roundTicks=0;
   const run=[0,0],hard=[0,0],blocked=[0,0],recover=[0,0],before=['',''];
   while(g.stage!=='over'){
    if(++steps>54000)throw Error('Stalled match '+seed+' '+pair);
    const live=g.stage==='fight';
    tick([null,null]);
    if(!live)continue;
    clockTicks++;roundTicks++;
    const done=g.stage==='result';
    for(let i=0;i<2;i++){
     const p=g.players[i],stats=byHero[p.hero];
     if(!(p.hp>=0&&p.hp<=e.roster[p.hero].life&&p.sp>=0&&p.sp<=100&&Number.isFinite(p.x+p.y+p.z+p.yaw)))throw Error('Invalid state '+seed);
     if(p.action==='guard'&&before[i]!=='guard')stats.guard++;
     before[i]=p.action;
     // A same-frame re-hit can leave 'stun' displayed continuously even
     // when a guard/dodge input was legal on the recovery frame.
     if(p.action==='stun'){totalStun++;run[i]++}
     const staggered=p.action==='stun'&&p.elapsed+1/60+1e-9<p.duration;
     // A usable breaker is an interaction even though movement is unavailable.
     if(staggered&&!e.canEscape(p)&&!done)hardMax=Math.max(hardMax,++hard[i]);
     else hard[i]=0;
     if(staggered)blocked[i]++;
     else if(blocked[i]){locked.push(blocked[i]);blocked[i]=0}
     if(p.action==='recover')recover[i]++;
     if(p.action!=='recover'||done){if(recover[i])recoverTimes.push(recover[i]);recover[i]=0}
     if(p.action!=='stun'||done){if(run[i])observed.push(run[i]);run[i]=0}
     if(done){if(blocked[i])locked.push(blocked[i]);blocked[i]=0;before[i]=''}
    }
    for(let j=g.fx.length-1;j>=0&&g.fx[j].id>lastId;j--){
     const event=g.fx[j],stats=byHero[pair[event.i]];
     if(Object.hasOwn(stats,event.type)&&event.type!=='guard')stats[event.type]++
    }
    if(g.fx.length)lastId=g.fx[g.fx.length-1].id;
    if(done){
     rounds++;lengths.push(roundTicks/60);roundTicks=0;
     if(g.players.some(p=>p.hp===0))ko++;
     else {assert.equal(g.clock,0);timeout++}
     if(g.winner===-1)draw++;
    }
   }
   assert.equal(Math.max(...g.score),2);
   const w=pair[g.winner];wins[w][pair[1-g.winner]]++;seats[w][g.winner]++;
   if(!g.winner)firstSeat++;
   traces.push(w);
  }
 }
 const quant=(arr,q)=>arr.length?[...arr].sort((a,b)=>a-b)[Math.ceil(q*arr.length)-1]:0;
 const result={engine:e.ver,baseSeed,matches:count,rounds,ko,timeout,draw,firstSeat,meanRoundSec:round(clockTicks/rounds/60),medianRoundSec:round(quant(lengths,.5)),
  playerTimeStunnedPct:round(100*totalStun/(2*clockTicks)),stunFrames:{displayedMax:quant(observed,1),ordinaryInputLockedP95:quant(locked,.95),ordinaryInputLockedMax:quant(locked,1),noBreakerMax:hardMax,recoveryMax:quant(recoverTimes,1)}};
 console.log(result);
 console.table(heroes.map((hero,i)=>({hero,...Object.fromEntries(heroes.map((h,j)=>['vs'+h,wins[i][j]])),seat0:seats[i][0],seat1:seats[i][1],winPct:round((seats[i][0]+seats[i][1])*100/(2*count/heroes.length))})));
 console.table(heroes.map((hero,i)=>({hero,...byHero[i]})));
 return traces;
}

// Compare the same defensive inputs against Ren in either seat. Probe after
// first contact, or after the first X cut for Phantom Cross. Tick 0 is first J.
const plans={
 'Twin Fangs':n=>({skill:n===0?0:-1}),
 'Blade Dance':n=>({skill:n===0?2:-1}),
 'J chain':n=>({atk:[0,19,50].includes(n)}),
 'Phantom Cross':n=>({atk:[0,19,50].includes(n)})
};
function replay(e,plan,seat,at=-1,how='',distance=2.3){
 const {g,tick}=e.seed(seat?[0,2]:[2,0],0x559d12);
 const ren=g.players[seat],def=g.players[1-seat];g.stage='fight';
 g.players[0].z=distance/2;g.players[1].z=-distance/2;
 const start=def.hp,hits=[],events=[],stuns=[];
 let maxCd=0,prevFx=0,lock=0,maxLock=0,unlocked=[];
 for(let n=0;n<145;n++){
  const atk=plans[plan](n),defense={guard:how==='guard'&&n>=at,dash:how==='dash'&&n===at,breaker:how==='breaker'&&n===at};
  const prev=def.hp,canAct=def.action!=='stun'||def.elapsed+1/60+1e-9>=def.duration;
  if(canAct)unlocked.push(n);
  else maxLock=Math.max(maxLock,++lock);
  if(canAct)lock=0;
  tick(seat?[defense,atk]:[atk,defense]);
  if(prev>def.hp)hits.push(n);
  maxCd=Math.max(maxCd,def.breakCd||0);
  for(const fx of g.fx){
    if(fx.id<=prevFx)continue;
    prevFx=fx.id;
    if(['dash','perfect','breaker','block','parry','whiff'].includes(fx.type))events.push([fx.type,n])
  }
  if(def.action==='stun')stuns.push(n);
  assert(Number.isFinite(ren.x+def.z+def.hp+def.sp));
 }
 const gaps=hits.slice(1).map((n,i)=>unlocked.filter(k=>k>hits[i]&&k<=n).length);
 return {hits,gaps,damage:start-def.hp,events,maxCd,maxLock,stuns:stuns.length}
}
function scenarios(e){
 const records=[];
 for(const name of Object.keys(plans)){
  const run=(at,how)=>{
    const a=replay(e,name,0,at,how),b=replay(e,name,1,at,how);
    assert.deepEqual(a,b,'Ren outcome differs by seat for '+name+' '+how+' '+at);
    return a;
  };
  const plain=run(-1,'none'),index=name==='Phantom Cross'?2:0,contact=plain.hits[index];
  assert.notEqual(contact,undefined,name+' missing contact to probe');
  const guard=run(contact+6,'guard'),dash=run(contact+6,'dash'),breakOut=run(contact+6,'breaker');
  const usable={dash:[],breaker:[]};
  const interval=plain.hits[index+1]-contact;
  assert(interval>0,name+' missing follow-up');
  for(const action of ['dash','breaker'])for(let offset=1;offset<=interval;offset++){
    const out=run(contact+offset,action);
    if(out.hits.length<=index+1&&out.events.some(([type])=>type===action))usable[action].push(offset)
  }
  const spans=list=>{
    const result=[];
    for(let i=0;i<list.length;i++){
      const start=list[i];while(i+1<list.length&&list[i+1]===list[i]+1)i++;
      result.push(start===list[i]?String(start):start+'-'+list[i])
    }
    return result.join(',')||'none'
  };
  records.push({attack:name,contacts:plain.hits.join(','),responseTicks:plain.gaps.join(','),damage:plain.damage,guard:guard.damage,dash:dash.damage,breaker:breakOut.damage,breakCd:breakOut.maxCd,dashWindow:spans(usable.dash),breakerWindow:spans(usable.breaker)});
 }
 console.log(e.ver,'Ren vs Kaien at 2.3 m. HP lost with no defense or input 6 ticks after contact. Windows are tap offsets avoiding all further damage. Response ticks include the impact tick.');
 console.table(records);
 const offTarget=replay(e,'J chain',0,-1,'',12);
 assert.equal(offTarget.damage,0);
 console.log('Distant J whiff frames:',offTarget.events.filter(([type])=>type==='whiff').map(([,n])=>n));
}
const runs=[];
for(const ver of has('--baseline')?['v0.4']:has('--candidate')||has('--guests')?['v0.7']:['v0.4','v0.7']){
 const game=engine(ver);
 if(count)runs.push(tournament(game));
 if(typeof scenarios==='function')scenarios(game)
}
if(runs.length===2)console.log('Same winner on matched seeds',runs[0].filter((v,i)=>v===runs[1][i]).length,'/',count);
