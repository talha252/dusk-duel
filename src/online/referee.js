// Runs ranked duels on the server. deploy/judge.py starts this part of the page in Node.js, so the server and the
// players always have the same engine. Players only send their controls. The page itself never calls this file.
/* exported createReferee */
const refereeSilence=1100,refereeHeartbeat=1000;
function createReferee(send){
 const duels=new Map();
 function show(id,d,now){
   const g=d.sim.g,over=g.stage==='over';
   d.sent=now;d.drawn=g.fx.at(-1)?.id||d.drawn;
   send({id,g:{...g,fx:g.fx.filter(f=>g.t-f.at<1)},...over&&{replay:d.film.save(g)}});
   if(over)duels.delete(id)
 }
 function step(id,d,now){
   d.acc+=Math.min(.19,(now-d.last)/1000);d.last=now;
   // A paused duel still shows itself now and then, so that judge.py notices when nobody is left.
   if(d.held){d.acc=0;if(now-d.sent>refereeHeartbeat)show(id,d,now);return}
   const {g,tick}=d.sim;
   for(;d.acc>=STEP&&g.stage!=='over';d.acc-=STEP){
     tick(d.inputs.map((a,i)=>now-d.heard[i]>refereeSilence?STILL():a));
     d.inputs=d.inputs.map(keepHeld)
   }
   const touch=g.fx.some(f=>f.type==='touch'&&f.id>d.drawn);
   if(now-d.sent>32||touch||newAttack(g)&&now-d.sent>12||g.stage==='over')show(id,d,now)
 }
 return {
   // The match record of the host gets the replay, so seat is theirs.
   begin({id,heroes,seat},now){
     const film=recordFight(heroes,[],seat),sim=createDuel(heroes,[],film);
     film.begin(sim.g);sim.g.match=id;
     duels.set(id,{sim,film,inputs:[STILL(),STILL()],heard:[now,now],seen:[0,0],held:false,drawn:0,last:now,sent:-Infinity,acc:0})
   },
   controls({id,seat,a},now){
     const d=duels.get(id);
     if(!d||d.held||!a||typeof a!=='object')return;
     // Nobody can have seen a picture that does not exist yet, or go back to an older one.
     const seen=Number.isFinite(a.seen)?clamp(a.seen,d.seen[seat],d.sim.g.t):undefined;
     d.seen[seat]=seen??d.seen[seat];d.heard[seat]=now;
     readInput(d.inputs[seat],{...a,seen})
   },
   hold({id,on},now){
     const d=duels.get(id);
     if(!d)return;
     d.held=on;d.last=now;d.heard=[now,now];d.inputs=[STILL(),STILL()];
     show(id,d,now)
   },
   end({id}){duels.delete(id)},
   step(now){for(const [id,d] of duels)step(id,d,now)}
 }
}
