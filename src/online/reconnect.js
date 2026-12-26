// Each tab holds one private relay ticket in memory. Never put it in a link,
// browser storage, a peer message or the shared world snapshot.
let recovering=null;
class MatchSocket {
 constructor(url){
   this.url=url;
   this.open(false)
 }
 get readyState(){return this.socket.readyState}
 get bufferedAmount(){return this.socket.bufferedAmount}
 send(raw){this.socket.send(raw)}
 open(retry){
   const ws=this.socket=new WebSocket(this.url);
   ws.onopen=()=>{
     if(retry)ws.send(JSON.stringify({op:'resume',version:networkVersion,ticket:this.ticket}));
     else this.onopen?.()
   };
   ws.onmessage=e=>{
     if(ws!==this.socket||this.closed)return;
     let msg;
     try{msg=JSON.parse(e.data)}catch{return}
     if(!msg||typeof msg!=='object')return;
     this.seen=Date.now();
     if(msg.op==='pulse')return;
     if(msg.op==='error'&&this.ticket){this.failed();return}
     if(msg.op==='hold'||msg.op==='back'){
       if(!this.ticket)return;
       clearTimeout(this.attempt);this.attempt=null;
       if(msg.op==='hold')this.pause(msg.remaining);
       else this.resume();
       return
     }
     if((msg.op==='seat'||msg.op==='start')&&/^[\w-]{43}$/.test(msg.ticket)){
       this.ticket=msg.ticket;
       this.heartbeat=setInterval(()=>this.check(),1500);
       if(msg.op==='seat')return;
       delete msg.ticket;
       this.onmessage?.({data:JSON.stringify(msg)});
       return
     }
     // A ranked duel can end while the rival is away.
     if(!this.deadline||msg.op==='ranked')this.onmessage?.(e)
   };
   ws.onclose=e=>{
     if(this.closed||ws!==this.socket)return;
     if(!this.ticket||[4001,4002,4003,1008].includes(e.code)){this.failed(e.code===4002);return}
     this.retry()
   };
   if(retry)this.attempt=setTimeout(()=>this.retry(),2400)
 }
 check(){
   if(this.closed||this.readyState!==1)return;
   if(!this.attempt&&Date.now()-this.seen>4800){this.retry();return}
   try{this.send('{"k":"ping","heartbeat":true}')}catch{this.retry()}
 }
 retry(){
   if(this.closed)return;
   this.detach();
   this.pause(15000);
   clearTimeout(this.retryTimer);
   this.retryTimer=setTimeout(()=>{
     if(this.closed)return;
     try{this.open(true)}catch{this.retry()}
   },Math.min(2200,350*2**Math.min(3,this.tries||0)));
   this.tries=(this.tries||0)+1
 }
 detach(){
   clearTimeout(this.attempt);this.attempt=null;
   const ws=this.socket;
   ws.onopen=ws.onmessage=ws.onclose=null;
   if(ws.readyState<2)ws.close()
 }
 pause(ms){
   this.deadline=Math.min(this.deadline||Infinity,Date.now()+ms);
   if(recovering===this)return;
   recovering=this;
   clearControls();stopScore();link?.dropRTC();
   if(teamMatch)teamMatch.inputs=picks.map(()=>STILL());
   shade.inert=true;game.inert=true;
   const card=document.createElement('section');
   card.id='reconnect';card.setAttribute('role','alertdialog');
   card.setAttribute('aria-labelledby','reconnectTitle');
   card.innerHTML='<div><h2 id="reconnectTitle">Match paused</h2><p role="status" id="recoveryTime"></p><button class="second" id="recoveryQuit">'+(ranked?'Leave without a result':'Leave duel')+'</button></div>';
   document.body.append(card);
   on('recoveryQuit',menu);$('recoveryQuit').focus({preventScroll:true});
   const update=()=>{
     const left=Math.ceil((this.deadline-Date.now())/1000);
     if(left<=0){this.failed(true);return}
     label($('recoveryTime'),(this.readyState===1?'Waiting for a player':'Reconnecting')+' · '+left+'s')
   };
   this.countdown=setInterval(update,200);update()
 }
 clearPause(){
   clearInterval(this.countdown);this.deadline=null;
   if(recovering!==this)return;
   recovering=null;
   $('reconnect')?.remove();shade.inert=false;game.inert=!shade.hidden
 }
 resume(){
   this.clearPause();this.tries=0;link?.dropRTC();
   clearControls();
   lastFrame=lastIn=performance.now();lastOut=pingAt=acc=0;previous=buffer=null;
   // Judged games recover their last snapshot from the server.
   // Send a fresh snapshot even if the game was manually paused before the drop.
   if(mode==='match'){
     if(document.hidden)localPause=true;
     if(teamMatch){
       teamMatch.inputs=picks.map(()=>STILL());
       if(teamMatch.host&&!teamMatch.judged){
         if(teamMatch.restart)teamMatch.send(teamMatch.restart);
         sendTeam(teamMatch,{k:'world',rematchAvailable:true,g:state})
       }
       syncPause()
     }else if(link){
       if(link.host){
         // A guest may have missed our final rematch vote. Replay the agreed build.
         confirmPick(nextGame);
         link.send({k:'start',n:nextGame,pair:picks,route});
         if(decides(link))link.send({k:'world',g:state})
       }
       link.send({k:'pause',v:localPause})
     }
     pauseMenu()
   }else if(mode==='over'){
     // A lost final snapshot or vote must not leave a player in the previous game.
     if(teamMatch){
       const t=teamMatch;
       if(t.host&&!t.judged){
         sendTeam(t,{k:'world',rematchAvailable:true,g:state});
         sendTeam(t,{k:'world',rematch:true,ready:[...t.votes]})
       }else if(t.wantsReplay)sendTeam(t,{k:'ctrl',rematch:true,build:t.upgraded?careerBuild(picks[me]):null})
     }else if(link){
       if(decides(link))link.send({k:'world',g:state,roundId:nextGame-1});
       if(localReady){link.awaiting=null;confirmPick(nextGame);checkReady()}
     }
   }
 }
 failed(expired=false){
   if(this.closed)return;
   this.close(false);
   if(expired&&mode==='match')trouble('The 15-second reconnect window ended. Create a fresh link to play again. No progress was awarded.');
   else this.onclose?.()
 }
 close(leave=true){
   if(this.closed)return;
   this.closed=true;
   this.clearPause();
   clearInterval(this.heartbeat);clearTimeout(this.retryTimer);
   if(leave&&this.readyState===1){
     try{this.send('{"k":"bye"}')}catch{}
   }
   this.detach();this.ticket=null
 }
}
