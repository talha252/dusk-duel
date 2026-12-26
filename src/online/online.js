const inviteLife=15*60000;
// Whether this browser runs the fight. In a judged duel the server does, and both players only send their controls.
const decides=link=>link.host&&!link.points&&!link.judged;
// Control messages stay on one reliable channel. High-rate updates can switch to WebRTC.
class DuelLink {
 constructor(host,seat,key,listed=false,points=false,fixture=null){
   this.fixture=fixture;
   this.listed=listed;this.points=points;this.host=host;this.seat=seat;this.key=key;this.closed=false;this.started=false;
   this.seq=0;this.received=0;this.inbound=Promise.resolve();this.pending=[];this.lastrtc=-Infinity;
   this.dial()
 }
 dial(){
   clearTimeout(this.wait);
   const {host,seat,key,listed,ticket}=this;
   const via=this.via=new MatchSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel');
   const unreachable='Could not reach the arena. Check your connection and try again.';
   this.wait=setTimeout(()=>this.lost(unreachable),13000);
   via.onopen=()=>{
     const choice=host?{op:'host',seat,ticket,...(listed?{public:true,mode:format,venue:homeArena,upgraded}:{})}:
       {op:'join',...(listed?{id:key}:{key})};
     this.relay({...choice,account:playerAccount?.name,...this.points&&{ranked:true},...this.fixture!=null&&{fixture:this.fixture},version:networkVersion})
   };
   via.onmessage=e=>{if(this.closed)return;try{this.handle(JSON.parse(e.data))}catch{}};
   via.onclose=()=>this.lost(this.started?'Your opponent left or the connection ended. Host another duel to play again.':
     this.until?'The invitation is no longer active. Create a fresh link and try again.':unreachable)
 }
 // Phones drop the line while the host sends the link from another app, and the friend may
 // open it before the host is back. Until the match begins, both sides keep looking.
 lost(reason){
   if(this.closed)return;
   if(['match','over'].includes(mode)||!(Date.now()<this.until)){this.fail(reason);return}
   this.started=false;this.dropRTC();this.via.onclose=null;this.via.close(false);
   this.searching?.();
   clearTimeout(this.wait);this.wait=setTimeout(()=>this.dial(),this.host?1500:5000)
 }
 fail(s){if(!this.closed)this.failed?.(s)}
 relay(data){
   if(this.closed||this.via.readyState!==1||this.via.bufferedAmount>160000)return false;
   try{this.via.send(JSON.stringify(data));return true}catch{return false}
 }
 handle(m){
    if(!m||typeof m!=='object')return;
    if(m.op==='error'){
      if(this.listed&&m.reason==='expired'){this.fail('This duel has filled up or closed. Choose another open match.');return}
      if(m.reason==='ranked'){this.asked?.();return}
      if(m.reason==='account'){this.fail('Your signed-in account changed. Refresh before joining.');return}
      if(m.reason==='fixture'){this.fail('This cup pairing is closed or belongs to other players.');return}
      if(m.reason==='unavailable'){this.fail('Online duels are unavailable right now. Try again later.');return}
      if(m.reason==='signin'){this.fail('Ranked duels need an account. Sign in and try again.');return}
      if(m.reason==='self'){this.fail('Both players are signed in to the same account. Each needs their own.');return}
      if(m.reason==='expired'&&!this.host){this.until??=Date.now()+inviteLife;this.lost('This link has expired or someone already joined. Ask your friend to create a new link.');return}
      this.fail(m.reason==='version'?'Both players need Dusk Duel '+gameVersion+'. Refresh both tabs and try again.':m.reason==='expired'?'This link has expired or someone already joined. Ask your friend to create a new link.':m.reason==='limit'?'This session has reached its limit. Start another duel.':'This invitation is invalid. Try a new link.');return
    }
    if(m.op==='created'&&this.host&&!this.started&&/^[A-Za-z0-9_-]{32}$/.test(m.key)){
      clearTimeout(this.wait);
      if(typeof m.ticket==='string'){this.ticket=m.ticket;this.until??=Date.now()+inviteLife}
      this.publicId=m.publicId;this.invited?.(location.origin+'/#join='+m.key);return
    }
    if(m.op==='paired'&&!this.started&&[0,1].includes(m.seat)){
      // The public list shows a returning host again. Its guests pick from there.
      clearTimeout(this.wait);this.started=true;this.seat=m.seat;this.rivals=m.ranked;this.judged=!!(m.judged||this.points);if(!this.host&&!this.listed)this.until??=Date.now()+inviteLife;this.opened?.();
      if(!this.listed&&!this.judged&&!this.closed)this.tryDirect().catch(()=>this.dropRTC());return
    }
    if(!this.started)return;
    if(m.op==='ranked'){this.scored?.(m);return}
    if(m.k==='sdp'||m.k==='ice'){
      if(this.listed||this.points||this.judged)return;
      this.inbound=this.inbound.then(()=>this.signal(m)).catch(()=>this.dropRTC());return
    }
    if(['world','ctrl'].includes(m.k)){this.playData(m);return}
    this.message?.(m)
 }
 async tryDirect(){
   if(typeof RTCPeerConnection!=='function')return;
   const pc=this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
   pc.onicecandidate=e=>{if(e.candidate)this.relay({k:'ice',value:e.candidate})};
   pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')this.dropRTC()};
   if(this.host){
     this.attach(pc.createDataChannel('duel',{ordered:true}));
     await pc.setLocalDescription(await pc.createOffer());
     this.relay({k:'sdp',value:pc.localDescription})
   }else pc.ondatachannel=e=>{if(!this.channel&&e.channel.label==='duel')this.attach(e.channel)}
 }
 async signal(m){
   const pc=this.pc;if(!pc||this.closed)return;
   if(m.k==='ice'){
      if(!m.value||typeof m.value.candidate!=='string')return;
      if(pc.remoteDescription)await pc.addIceCandidate(m.value).catch(()=>{});
      else if(this.pending.length<48)this.pending.push(m.value);
      return
   }
   const d=m.value;
   if(pc.remoteDescription||!d||d.type!==(this.host?'answer':'offer')||typeof d.sdp!=='string'||!d.sdp.includes('m=application')||/m=(video|audio)/.test(d.sdp))return;
   await pc.setRemoteDescription(d);
   for(const item of this.pending)await pc.addIceCandidate(item).catch(()=>{});
   this.pending=[];
   if(!this.host){await pc.setLocalDescription(await pc.createAnswer());this.relay({k:'sdp',value:pc.localDescription})}
 }
 attach(c){
   this.channel=c;
   const probe=()=>{if(c.readyState==='open'&&c.bufferedAmount<12000)c.send('?')};
   c.onopen=()=>{probe();this.probes=setInterval(probe,500)};
   c.onclose=()=>this.dropRTC();
   c.onmessage=e=>{
     if(this.closed||typeof e.data!=='string'||e.data.length>32768)return;
     if(e.data==='?'){if(c.readyState==='open')c.send('!');return}
     if(e.data==='!'){this.lastrtc=performance.now();return}
     try{this.playData(JSON.parse(e.data))}catch{}
   }
 }
 get direct(){return this.channel?.readyState==='open'&&performance.now()-this.lastrtc<1300}
 playData(m){
   if(recovering||!m||m.k!==(decides(this)?'ctrl':'world')||m.roundId!==nextGame||mode!=='match'||!Number.isSafeInteger(m.seq)||m.seq<=this.received)return;
   this.received=m.seq;this.message?.(m)
 }
 send(m){
   if(!['world','ctrl'].includes(m.k))return this.relay(m);
   m.seq=++this.seq;m.roundId??=nextGame;
   // Ship decisive states through the ordered match channel, including the last point.
   const terminal=m.k==='world'&&m.g.stage==='over';
   if(this.direct&&!terminal&&this.channel.bufferedAmount<30000){
      try{this.channel.send(JSON.stringify(m));return true}catch{this.dropRTC()}
   }
   return this.relay(m)
 }
 dropRTC(){
   clearInterval(this.probes);this.lastrtc=-Infinity;
   if(this.channel)this.channel.onmessage=this.channel.onopen=this.channel.onclose=null;
   this.pc?.close();this.pc=null;this.channel=null
 }
 close(){
   if(this.closed)return;
   this.closed=true;clearTimeout(this.wait);this.dropRTC();
   this.via.onclose=null;this.via.close()
 }
}

;
