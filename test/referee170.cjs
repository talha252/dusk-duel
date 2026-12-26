'use strict';
// node test/referee170.cjs
// The server's side of a ranked duel, with a clock of its own: two players on slow lines who act on what they see.
const assert=require('node:assert/strict'),gameSource=require('../tools/source.cjs');
const {createReferee,roster}=Function('const gameVersion="v0.0.0",madeFighters=[];'+
 ['engine.js','latency.js','tuning.js','referee.js'].map(f=>gameSource(f)).join('\n;\n')+';return {createReferee,roster}')();
const id='0123456789abcdef0123',ms=1000/60;

// play(seat,g,n) returns the controls of one player for the picture on their screen. delay is one way, in ms.
function duel(delay,seconds,play,{heroes=[0,1],around=()=>{},tour=false}={}){
 let now=0;const lines=[];
 const later=(wait,run)=>lines.push({due:now+wait,run}),screens=[null,null],shown=[];
 const referee=createReferee(data=>{const text=JSON.stringify(data);shown.push(JSON.parse(text));for(const seat of [0,1])later(delay[seat],()=>{screens[seat]=JSON.parse(text).g})});
 referee.begin({id,heroes,seat:1,tour},now);
 for(let n=0;n<seconds*60;n++){
   now+=ms;
   for(const line of lines.filter(l=>l.due<=now)){lines.splice(lines.indexOf(line),1);line.run()}
   for(const seat of [0,1]){
     const a=screens[seat]&&play(seat,screens[seat],n);
     if(!a)continue;
     const sent={id,seat,a:{seen:screens[seat].t,...a}};
     later(delay[seat],()=>referee.controls(sent,now))
   }
   around(referee,now,n);referee.step(now)
 }
 return shown
}
const outcomes=shown=>{const seen=new Map();for(const {g} of shown)for(const f of g.fx)if(f.type==='trace')seen.set(f.id,f.outcome);return [...seen.values()]};

// Whoever guards 200 ms after the swing appeared on their own screen is in time, near or far, in both seats.
for(const slow of [0,1])for(const [near,far] of [[0,0],[0,60],[60,60],[20,60]]){
 const delay=slow?[near,far]:[far,near];
 for(const [wait,expected] of [[200,['parry','block']],[420,['hit']]]){
   let cue=null,struck=false;
   const shown=duel(delay,6,(seat,g,n)=>{
     if(g.stage!=='fight')return;
     const [me,rival]=[g.players[seat],g.players[1-seat]],near=Math.hypot(me.x-rival.x,me.z-rival.z)<2.1;
     if(seat!==slow){const atk=near&&!struck;struck||=atk;return {z:near?0:1,atk}}
     if(rival.action==='swing')cue??=n;
     return cue!==null&&(n-cue)*ms>=wait?{guard:true,guardTap:true}:{}
   },{heroes:slow?[0,1]:[1,0]}); // Kaien strikes Yura.
   assert(expected.includes(outcomes(shown)[0]),`${wait} ms, lines of ${delay} ms: ${outcomes(shown)[0]}`)
 }
}
console.log('PASS both players are judged by their own screen, whatever their line');

// Made-up clocks and controls change nothing but the player's own controls.
for(const seen of [1e9,-1e9,NaN,'5',null,undefined]){
 const shown=duel([10,10],4,()=>({seen,x:1e9,z:'1',aim:Infinity,skill:99,atk:'yes',hp:999,damage:999}));
 for(const {g} of shown)for(const p of g.players){
   assert(p.hp===roster[p.hero].life&&p.action==='idle'&&[p.x,p.z,p.sp].every(Number.isFinite));
   assert(Math.hypot(p.moveX,p.moveZ)<=roster[p.hero].speed*1.01)
 }
}
console.log('PASS invented values reach neither health nor speed');

// Many packets give no more moves than one, and silence stops a fighter.
const steps=(count,stop=1e9)=>{
 const shown=duel([0,0],6,(seat,g,n)=>seat||n>stop?null:{x:1},{around:(r,now)=>{for(let i=1;i<count;i++)if(now<stop*ms)r.controls({id,seat:0,a:{x:1,seen:0}},now)}});
 return shown.map(({g})=>[g.t,g.players[0].x])
};
assert.deepEqual(steps(20).map(r=>r[1]),steps(1).map(r=>r[1]));
const quiet=steps(1,200),at=t=>quiet.find(r=>r[0]>=t)[1];
assert(Math.abs(at(5.8)-at(200/60+1.3))<1e-9&&at(200/60+.5)!==at(200/60));
console.log('PASS flooding brings nothing and a silent player stands still');

// A pause stops the clock and the controls, and still shows a picture now and then.
{
 const shown=duel([0,0],8,()=>({x:1}),{around:(r,now,n)=>{if(n===240)r.hold({id,on:true},now);if(n===420)r.hold({id,on:false},now)}});
 const times=shown.map(s=>s.g.t),end=times.at(-1);
 assert(Math.abs(end-5)<.1,'The pause of three seconds counted: '+end);
 const same=times.filter(t=>t===times.find((x,i)=>x===times[i+1])).length;
 assert(same>=3&&same<=6,'Pictures during the pause: '+same)
}
// The last picture carries the replay, and nothing follows it.
{
 const shown=duel([0,0],90,(seat,g,n)=>seat?{}:{z:1,atk:n%8===0}),last=shown.at(-1);
 assert.equal(last.g.stage,'over');assert.deepEqual(last.g.score,[2,0]);assert.equal(last.g.match,id);
 assert.equal(last.replay.seat,1);assert(last.replay.rows.length>5);
 assert.equal(shown.filter(s=>s.g.stage==='over').length,1);
 // Replaying the stored controls gives the same end, so a disputed duel can be checked later.
 const again=Function('const gameVersion="v0.0.0",madeFighters=[];'+['engine.js','tuning.js'].map(f=>gameSource(f)).join('\n;\n')+';return openReplay')()(last.replay);
 while(again.g.stage!=='over')again.tick();
 assert(again.exact(),'The replay ended differently')
}
console.log('PASS pauses, the last picture and its replay');

// The same engine handles five stops. The opening draw retries stop one.
// After a catch-up win the teams replay the current arena, never skip one.
{
 const shown=duel([0,0],260,(seat,g,n)=>{
   if(g.round===1)return {};
   const lead=g.round===3?1:0;
   return seat===lead?{z:1,atk:n%8===0}:{}
 },{tour:true}),last=shown.at(-1);
 assert.equal(last.g.stage,'over');assert.deepEqual(last.g.score,[5,1]);
 const stops=new Map(shown.map(({g})=>[g.round,g.stop]));
 assert.deepEqual([...stops.values()],[0,0,1,1,2,3,4]);
 assert(last.replay.tour);
 const replay=Function('const gameVersion="v0.0.0",madeFighters=[];'+['engine.js','tuning.js'].map(f=>gameSource(f)).join('\n;\n')+';return openReplay')()(last.replay);
 while(replay.g.stage!=='over')replay.tick();
 assert(replay.exact())
}
{
 const views=new Map(),ref=createReferee(data=>{
   if(data.id==='broken'&&!data.failed)throw Error('isolated simulation fault');
   views.set(data.id,structuredClone(data))
 });
 for(const id of ['broken','healthy','coop','team']){
   const teams=['coop','team'].includes(id);
   ref.begin({id,seat:0,heroes:teams?[0,1,2,3]:[0,1],humans:id==='team'?4:2},0)
 }
 for(let now=0;now<6000;now+=16){
   ref.controls({id:'team',seat:3,a:{x:1}},now);
   ref.controls({id:'coop',seat:6,a:{x:1}},now);
   ref.step(now)
 }
 assert(views.get('broken').failed);
 assert(views.get('healthy').g.t>5);
 assert.equal(views.get('team').g.players.length,4);
 assert.notEqual(views.get('team').g.players[3].x,3);
 assert.notEqual(views.get('coop').g.players[2].z,-7)
}
console.log('PASS five-win Tour, draw and catch-up retries, replay, teams, bots and isolation');
