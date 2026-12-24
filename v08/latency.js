// Measure the channel that carries snapshots and controls. The guest echoes
// a probe number. Only the host reads a clock or sets a budget.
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
   median(now){return midpoint(seats.map(i=>read(i,now)).filter(ms=>ms!==null))},
   ticks(i,now){
     // Ordinary low-latency play needs no delay. At most five extra 60 Hz
     // ticks can be granted, even if someone deliberately withholds echoes.
     const ms=read(i,now);
     // Round up. A packet between simulation ticks waits for the next tick.
     return ms===null?0:clamp(Math.ceil((ms-75)/(STEP*1000)),0,5)
   }
 }
}
function resetLatency(){
 const seats=teamMatch?.host&&teamMatch.send?teamMatch.humans.filter(i=>i!==me):link?.host?[1-me]:[];
 latencyMeter=seats.length?makeLatencyMeter(seats):null
}
function duelLatency(){return latencyMeter?.median(performance.now())??null}
function warningTicks(seat){return latencyMeter?.ticks(seat,performance.now())??0}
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
   else if(link&&!link.host)link.send(reply)
 }
}
// Send a swing immediately. Waiting for a scheduled world packet could cost
// the defender up to three more frames before seeing the start of a swing.
function newSwing(g){
 return g.stage==='fight'&&g.players.some(p=>p.action==='swing'&&!p.elapsed)
}
