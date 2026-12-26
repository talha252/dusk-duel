// Measure the channel that carries snapshots and controls for the live stats.
// The guest echoes a probe number. Only the host reads a clock.
let latencyMeter=null, probeSerial=0;
function midpoint(values){
 if(!values.length)return null;
 values.sort((a,b)=>a-b);
 const i=values.length>>1;
 return values.length%2?values[i]:Math.round((values[i-1]+values[i])/2)
}
function makeLatencyMeter(seats){
 const samples=new Map(seats.map(i=>[i,[]]));
 let token=0,sent=-Infinity;
 function read(i,now){
   return midpoint((samples.get(i)||[]).filter(s=>now-s.at<5000).map(s=>s.rtt))
 }
 return {
   probe(now){
     if(now-sent<1000)return;
     sent=now;token=++probeSerial;
     return token
   },
   accept(i,echo,now){
     const history=samples.get(i),ms=Math.round(now-sent);
     if(!history||!token||token!==echo||history.at(-1)?.token===token||
        !Number.isFinite(ms)||ms<0||ms>=1000)return;
     history.push({token,rtt:ms,at:now});
     if(history.length>5)history.shift()
   },
   median(now){return midpoint(seats.map(i=>read(i,now)).filter(ms=>ms!==null))}
 }
}
function resetLatency(){
 const seats=teamMatch?.host&&!teamMatch.judged&&teamMatch.send?teamMatch.humans.filter(i=>i!==me):link&&decides(link)?[1-me]:[];
 latencyMeter=seats.length?makeLatencyMeter(seats):null
}
function duelLatency(){return link?.points||link?.judged||teamMatch?.judged?ping||null:latencyMeter?.median(performance.now())??null}
function measuredWorld(packet){
 const probe=latencyMeter?.probe(performance.now());
 if(probe!==undefined)packet.probe=probe;
 return packet
}
function measureRoute(from,m){
 if(m.k==='ctrl'&&latencyMeter&&m.echo!==undefined){
   latencyMeter.accept(from,m.echo,performance.now())
 }else if(m.k==='world'&&!latencyMeter&&Number.isSafeInteger(m.probe)&&m.probe>0){
   const reply={k:'ctrl',echo:m.probe};
   if(teamMatch&&!teamMatch.host)sendTeam(teamMatch,reply);
   else if(link&&!decides(link))link.send(reply)
 }
}
// Send a new attack immediately. Waiting for a scheduled world packet could cost
// the defender up to three more frames before seeing a swing, a skill or an arrow.
function newAttack(g){
 return g.stage==='fight'&&g.players.some(p=>['swing','skill','shoot'].includes(p.action)&&!p.elapsed)
}
// The host reads a guest's controls. Presses stay until the next tick, with the moment they were
// made even when several packets arrive together.
function readInput(input,a){
 if(!(input.guardTap||input.dash||input.jump||input.skill>=0))input.seen=Number.isFinite(a.seen)?a.seen:undefined;
 if([0,1,2].includes(a.skill))input.skill=a.skill;
 for(const k of ['x','z','aim'])input[k]=Number.isFinite(a[k])?clamp(a[k],-1,1):0;
 for(const k of ['guardTap','atk','jump','dash','breaker','swap'])if(a[k]===true)input[k]=true;
 if(Number.isInteger(a.aimAt)&&a.aimAt>=0&&a.aimAt<4)input.aimAt=a.aimAt;
 if(a.breaker===true)input.hitToken=Number.isSafeInteger(a.hitToken)&&a.hitToken>0?a.hitToken:0;
 for(const k of ['bow','guard'])input[k]=a[k]===true
}
// What stays after a tick has used the controls: everything held, no press.
const keepHeld=a=>({...STILL(),x:a.x,z:a.z,guard:a.guard,bow:a.bow,aim:a.aim,seen:a.seen});
