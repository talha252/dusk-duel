// One host advances the four bodies. Only the relay can assign an input seat.
let teamMatch=null;
function beginTeam(match){
 teamMatch=match;solo=null;format='team';route=[match.venue];picks=match.picks;
 match.pauses=new Set();
 match.inputs=picks.map(()=>STILL());match.updated=[0,0,0,0];
 start(match.seat)
}
function teamDropped(){
 if(teamMatch&&mode!=='over')trouble('A player disconnected. Create a new Team Duel to play again. No progress was awarded.')
}
function syncPause(){
 const t=teamMatch;
 if(!t.send)return;
 if(t.host){
   if(localPause)t.pauses.add(me);else t.pauses.delete(me);
   peerPause=[...t.pauses].some(i=>i!==me);
   if(!t.send({k:'pause',seats:[...t.pauses]}))teamDropped()
 }else if(!t.send({k:'pause',v:localPause}))teamDropped()
}
function receiveTeam(from,m){
 const t=teamMatch;
 if(!t||mode!=='match'||!m||!t.humans.includes(from)||from===me)return;
 const now=performance.now();lastIn=now;
 if(m.k==='pause'){
   if(t.host){
     if(typeof m.v!=='boolean')return;
     if(m.v)t.pauses.add(from);else t.pauses.delete(from);
     syncPause()
   }else{
     if(!Array.isArray(m.seats))return;
     peerPause=m.seats.some(s=>t.humans.includes(s)&&s!==me)
   }
   for(const seat of t.humans)t.inputs[seat]=STILL();
   clearControls();if(teamMatch)pauseMenu();return
 }
 if(!t.host&&m.k==='world'){
   takeSnapshot(m.g);
   if(state.stage==='over')finish();
   return
 }
 if(t.host&&m.k==='ctrl'&&m.a&&playing()){
   const a=m.a,input=t.inputs[from];t.updated[from]=now;
   if([0,1,2].includes(a.skill))input.skill=a.skill;
   for(const k of ['x','z'])input[k]=Number.isFinite(a[k])?clamp(a[k],-1,1):0;
   for(const k of ['guardTap','atk','jump','dash','breaker','swap'])if(a[k]===true)input[k]=true;
   if(a.breaker===true)input.hitToken=Number.isSafeInteger(a.hitToken)&&a.hitToken>0?a.hitToken:0;
   for(const k of ['bow','guard'])input[k]=a[k]===true
 }
}
function teamStep(now,dt){
 const t=teamMatch;
 if(!t.host){
   if(now-lastIn>20000){teamDropped();return false}
   if(now-lastOut>=30||Object.keys(pulses).length){
     const queued=pulses;
     if(t.send({k:'ctrl',a:localInput()}))lastOut=now;
     else pulses=queued
   }
   state=interp(dt);return true
 }
 acc+=dt;
 while(acc>=STEP){
   const inputs=[null,null,null,null];
   for(const seat of t.humans){
     if(seat===me){inputs[me]=localInput();continue}
     const a=t.inputs[seat];
     inputs[seat]=now-t.updated[seat]>1000?STILL():a;
     t.inputs[seat]={...STILL(),x:a.x,z:a.z,guard:a.guard,bow:a.bow}
   }
   sim.tick(inputs);acc-=STEP
 }
 if(t.send&&(now-lastOut>=40||state.stage==='over')){
   if(t.send({k:'world',g:{...state,fx:state.fx.filter(f=>state.t-f.at<1)}}))lastOut=now;
   else if(now-lastOut>20000){teamDropped();return false}
   else if(state.stage==='over')return false
 }
 return true
}
function teamResult(){
 const mine=me>>1,score=state.score,online=!!teamMatch.send;
 modal(state.winner===mine?'Team victory':'Team defeat','<p class="title">Blue '+score[0]+' – '+score[1]+' Red</p>'+
    rewards+action('newTeam',online?'New Team Duel':'Rematch')+action('teamExit','Main menu',true),menu);
 on('teamExit',menu);
 on('newTeam',()=>{
   if(online){menu();teamMenu()}
   else{
     teamMatch.builds[me]=cleanBuild(teamMatch.upgraded?careerBuild(picks[me]):null);
     beginTeam(teamMatch)
   }
 })
}
function showTeamBoard(){
 const t=teamMatch;game.classList.toggle('squads',!!t);
 $('teamBoard').hidden=$('swapTarget').hidden=!t;
 $('teamLabels').innerHTML='';$('teamBoard').innerHTML='';
 if(!t)return;
 const row=i=>'<div class="unitBar" id="unit'+i+'"><b>'+(i===me?'YOU · ':'')+faceName(i)+'</b><strong></strong><span><i></i></span><em></em></div>';
 const side=i=>'<section class="'+(i?'redSide':'blueSide')+'">'+row(i)+row(i+1)+'</section>';
 $('teamBoard').innerHTML=side(0)+'<div class="squadTime"><b id="teamScore"></b><span id="teamClock"></span></div>'+side(2);
 $('teamLabels').innerHTML=picks.map((_,i)=>'<div id="tag'+i+'" class="unitName '+(i<2?'blueSide':'redSide')+'">'+(i===(me^1)?'Ally · ':'')+faceName(i)+'</div>').join('')
}
function teamHUD(g,self){
 const player=self.hp?self:g.players[me^1],fighting=g.stage==='fight';
 label($('teamScore'),g.score.join(' – '));label($('teamClock'),Math.ceil(g.clock));
 $('swapTarget').disabled=!fighting||self.hp<=0||g.players.filter(q=>(q.i>>1)!==(me>>1)&&q.hp>0).length<2;
 game.classList.toggle('spectating',self.hp<=0);
 for(const q of g.players){
   const i=q.i,bar=$('unit'+i),tag=$('tag'+i),selected=player.target===i;
   bar.classList.toggle('eliminated',!q.hp);
   bar.classList.toggle('targeted',selected);tag.classList.toggle('targeted',selected);
   label(bar.querySelector('strong'),q.hp||'KO');
   bar.querySelector('i').style.transform='scaleX('+q.hp/roster[q.hero].life+')';
   bar.querySelector('em').style.transform='scaleX('+q.sp/100+')';
   tag.hidden=!fighting||i===player.i||!q.hp||!world.place(tag,q.x,q.y+2.42,q.z);
   if(!tag.hidden){
     const x=parseFloat(tag.style.left),y=parseFloat(tag.style.top);
     tag.hidden=y<Math.max(90,innerHeight*.13)&&x>innerWidth*.09&&x<innerWidth*.91||
       x>innerWidth*.9&&y<145
   }
 }
}
async function landscape(){
 try{
   if(!document.fullscreenElement)await document.documentElement.requestFullscreen();
   if(!screen.orientation?.lock)throw Error();
   await screen.orientation.lock('landscape')
 }catch{
   toast(innerWidth>=innerHeight?'Landscape layout active':'Rotate your device to play in landscape.')
 }
}
