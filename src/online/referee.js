// deploy/judge.py starts this part of the built page in Node.js. Only the
// referee decides a fight. A missing human input means idle, not a bot.
/* exported createReferee */
const refereeSilence=1100,refereeHeartbeat=1000;
function createReferee(send){
 const duels=new Map();
 function show(id,d,now){
   const g=d.sim.g,over=g.stage==='over';
   d.sent=now;d.drawn=g.fx.at(-1)?.id||d.drawn;
   send({id,g:{...g,fx:g.fx.filter(f=>g.t-f.at<1)},...over&&d.film&&{replay:d.film.save(g)}});
   if(over)duels.delete(id)
 }
 function step(id,d,now){
   d.acc+=Math.min(.19,(now-d.last)/1000);d.last=now;
   if(d.held){d.acc=0;if(now-d.sent>refereeHeartbeat)show(id,d,now);return}
   const {g,tick}=d.sim;
   for(;d.acc>=STEP&&g.stage!=='over';d.acc-=STEP){
     tick(d.inputs.map((a,i)=>i>=d.humans?null:now-d.heard[i]>refereeSilence?STILL():a));
     d.inputs=d.inputs.map(keepHeld)
   }
   const touch=g.fx.some(f=>f.type==='touch'&&f.id>d.drawn);
   if(now-d.sent>32||touch||newAttack(g)&&now-d.sent>12||g.stage==='over')show(id,d,now)
 }
 // A faulty simulation is discarded without affecting the rest of the map.
 function failed(id){duels.delete(id);send({id,failed:true})}
 return {
   begin({id,heroes,seat,builds=[],humans=2,tour=false},now){
     if(!Array.isArray(heroes)||![2,4].includes(heroes.length)||!heroes.every(i=>Number.isInteger(i)&&roster[i])||
        ![2,4].includes(humans)||humans>heroes.length||!Number.isInteger(seat)||seat<0||seat>=humans)return failed(id);
     const film=heroes.length===2?recordFight(heroes,builds,seat):null,sim=createDuel(heroes,builds,film);
     if(tour&&heroes.length===2){sim.g.tour=true;sim.g.stop=0}
     film?.begin(sim.g);sim.g.match=id;sim.g.verified=true;
     duels.set(id,{sim,film,humans,inputs:heroes.map(STILL),heard:heroes.map(()=>now),seen:heroes.map(()=>0),
       held:false,drawn:0,last:now,sent:-Infinity,acc:0})
   },
   controls({id,seat,a},now){
     const d=duels.get(id);
     if(!d||d.held||!Number.isInteger(seat)||seat<0||seat>=d.humans||!a||typeof a!=='object'||Array.isArray(a))return;
     // readInput selects only known numeric controls, booleans and skill ids.
     const seen=Number.isFinite(a.seen)?clamp(a.seen,d.seen[seat],d.sim.g.t):undefined;
     d.seen[seat]=seen??d.seen[seat];d.heard[seat]=now;
     readInput(d.inputs[seat],{...a,seen})
   },
   hold({id,on},now){
     const d=duels.get(id);
     if(!d||typeof on!=='boolean')return;
     d.held=on;d.last=now;d.heard.fill(now);d.inputs=d.inputs.map(STILL);
     show(id,d,now)
   },
   end({id}){duels.delete(id)},
   step(now){for(const [id,d] of duels)try{step(id,d,now)}catch{failed(id)}}
 }
}
