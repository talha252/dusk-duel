// One host advances the four bodies. Only the relay can assign an input seat.
let teamMatch=null;
function beginTeam(match){
 teamMatch=match;solo=null;format='team';route=[match.venue];picks=match.picks;
 match.matchNo=(match.matchNo??-1)+1;
 match.rematchAvailable=true;
 match.votes=new Set();match.wantsReplay=false;
 match.nextBuilds=picks.map(()=>cleanBuild(null));
 match.pauses=new Set();
 match.inputs=picks.map(()=>STILL());match.updated=[0,0,0,0];
 start(match.seat)
}
function teamDropped(){
 if(!teamMatch)return;
 if(mode==='over'){
   teamMatch.rematchAvailable=false;
   $('teamRematch').disabled=true;
   label($('rematchCount'),'A player left the room. Start a new Team Duel to play again.');
   return
 }
 trouble('A player disconnected. Create a new Team Duel to play again. No progress was awarded.')
}
function sendTeam(t,packet){
 return t.send({...packet,matchNo:t.matchNo})
}
function syncPause(){
 const t=teamMatch;
 if(!t.send)return;
 if(t.host){
   if(localPause)t.pauses.add(me);else t.pauses.delete(me);
   peerPause=[...t.pauses].some(i=>i!==me);
   if(!sendTeam(t,{k:'pause',seats:[...t.pauses]}))teamDropped()
 }else if(!sendTeam(t,{k:'pause',v:localPause}))teamDropped()
}
function receiveTeam(from,m){
 const t=teamMatch;
 if(!t||!m||!t.humans.includes(from)||from===me)return;
 // An original v0.8 client can finish the initial match. It cannot vote.
 if(m.matchNo===undefined&&t.matchNo===0)t.rematchAvailable=false;
 else if(m.matchNo!==t.matchNo)return;
 if(mode==='over'){
   if(t.rematchAvailable)receiveReplay(t,from,m);
   return
 }
 if(mode!=='match')return;
 const now=performance.now();lastIn=now;
 measureRoute(from,m);
 if(m.k==='pause'){
   const wasPaused=peerPause;
   if(t.host){
     if(typeof m.v!=='boolean')return;
     if(m.v)t.pauses.add(from);else t.pauses.delete(from);
     syncPause()
   }else{
     if(!Array.isArray(m.seats))return;
     peerPause=m.seats.some(s=>t.humans.includes(s)&&s!==me)
   }
   if(peerPause===wasPaused)return;
   for(const seat of t.humans)t.inputs[seat]=STILL();
   clearControls();if(teamMatch)pauseMenu();return
 }
 if(!t.host&&m.k==='world'){
   takeSnapshot(m.g);
   if(state.stage==='over'){
     t.rematchAvailable=t.rematchAvailable&&m.rematchAvailable===true;
     finish()
   }
   return
 }
 if(t.host&&m.k==='ctrl'&&m.a&&playing()){
   const a=m.a,input=t.inputs[from];t.updated[from]=now;
   if([0,1,2].includes(a.skill))input.skill=a.skill;
   for(const k of ['x','z'])input[k]=Number.isFinite(a[k])?clamp(a[k],-1,1):0;
   for(const k of ['guardTap','atk','jump','dash','breaker','swap'])if(a[k]===true)input[k]=true;
   if(Number.isInteger(a.aimAt)&&a.aimAt>=0&&a.aimAt<4)input.aimAt=a.aimAt;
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
     if(sendTeam(t,{k:'ctrl',a:localInput()}))lastOut=now;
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
 if(t.send&&(now-lastOut>=40||newSwing(state)&&now-lastOut>12||state.stage==='over')){
   if(sendTeam(t,measuredWorld({k:'world',rematchAvailable:t.rematchAvailable,g:{...state,fx:state.fx.filter(f=>state.t-f.at<1)}})))lastOut=now;
   else if(now-lastOut>20000){teamDropped();return false}
   else if(state.stage==='over')return false
 }
 return true
}
// The relay keeps the same seats for the entire series. Only humans vote.
// The final world packet, vote updates and restart use the same ordered socket.
function showVotes(t){
 label($('rematchCount'),t.votes.size+' / '+t.humans.length+' ready · Same teams and arena')
}
function requestReplay(t){
 if(mode!=='over'||t.wantsReplay||!t.rematchAvailable)return;
 const build=cleanBuild(t.upgraded?careerBuild(picks[me]):null);
 if(!t.send){t.builds[me]=build;beginTeam(t);return}
 t.wantsReplay=true;
 working($('teamRematch'),'Rematch requested');
 if(t.host)recordVote(t,me,build);
 else if(!sendTeam(t,{k:'ctrl',rematch:true,build})){teamDisconnect();teamDropped()}
}
function recordVote(t,seat,build){
 if(t.votes.has(seat))return;
 t.votes.add(seat);
 t.nextBuilds[seat]=cleanBuild(t.upgraded?build:null);
 const ready=[...t.votes],all=ready.length===t.humans.length;
 const update={k:'world',rematch:true,ready};
 if(all)update.builds=t.nextBuilds;
 if(!sendTeam(t,update)){teamDisconnect();teamDropped();return}
 if(all){t.restart={...update,matchNo:t.matchNo};t.builds=t.nextBuilds;beginTeam(t)}
 else showVotes(t)
}
function receiveReplay(t,from,m){
 if(m.rematch!==true)return;
 if(t.host){
   if(m.k==='ctrl')recordVote(t,from,m.build);
   return
 }
 if(from!==0||m.k!=='world'||!Array.isArray(m.ready)||m.ready.length>t.humans.length||
    m.ready.some(i=>!t.humans.includes(i))||new Set(m.ready).size!==m.ready.length)return;
 t.votes=new Set(m.ready);
 if(t.votes.size<t.humans.length){showVotes(t);return}
 if(!t.wantsReplay||!Array.isArray(m.builds)||m.builds.length!==4)return;
 t.builds=picks.map((_,i)=>cleanBuild(t.upgraded&&t.humans.includes(i)?m.builds[i]:null));
 beginTeam(t)
}
function teamResult(){
 const t=teamMatch,mine=me>>1,score=state.score;
 const voting=t.send?'<p id="rematchCount" class="sub" role="status"></p>':'';
 modal(state.winner===mine?'Team victory':'Team defeat','<p class="title">Blue '+score[0]+' – '+score[1]+' Red</p>'+
    voting+action('teamRematch','Rematch')+rewards+
    (t.send?action('newTeam','New Team Duel',true):'')+action('teamExit','Main menu',true),menu);
 on('teamExit',menu);
 on('teamRematch',()=>requestReplay(t));
 if(t.send){
   on('newTeam',()=>{menu();teamMenu()});
   if(t.rematchAvailable)showVotes(t);
   else{
     $('teamRematch').disabled=true;
     label($('rematchCount'),'Everyone needs v0.8.4 for rematches. Refresh before starting a new room.')
   }
 }
}
function chooseTarget(seat){
 if(!playing()||!teamMatch||state.stage!=='fight'||state.players[me].hp<=0)return;
 const enemy=state.players[seat];
 if(!enemy||!enemy.hp||(seat>>1)===(me>>1))return;
 // Absolute choice makes repeated taps on a health bar harmless, even with lag.
 pulses.aimAt=seat;
 pulses.swap=seat!==state.players[me].target
}
function switchTarget(){
 if(!teamMatch||!playing())return;
 chooseTarget(state.players[me].target^1)
}
function showTeamBoard(){
 const t=teamMatch;game.classList.toggle('squads',!!t);
 $('teamBoard').hidden=$('swapTarget').hidden=!t;
 $('teamLabels').innerHTML='';$('teamBoard').innerHTML='';
 if(!t)return;
 const row=i=>{
   const enemy=(i>>1)!==(me>>1),tag=enemy?'button':'div';
   const attrs=enemy?' type="button" aria-label="Target '+faceName(i)+'"':'';
   return '<'+tag+attrs+' class="unitBar" id="unit'+i+'"><b>'+(i===me?'YOU · ':'')+faceName(i)+'</b><strong></strong><span><i></i></span><em></em></'+tag+'>'
 };
 const side=i=>'<section class="'+(i?'redSide':'blueSide')+'">'+row(i)+row(i+1)+'</section>';
 $('teamBoard').innerHTML=side(0)+'<div class="squadTime"><b id="teamScore"></b><span id="teamClock"></span></div>'+side(2);
 for(const i of picks.keys())if((i>>1)!==(me>>1))on('unit'+i,()=>chooseTarget(i));
 $('teamLabels').innerHTML=picks.map((_,i)=>'<div id="tag'+i+'" class="unitName '+(i<2?'blueSide':'redSide')+'">'+(i===(me^1)?'Ally · ':'')+faceName(i)+'</div>').join('')
}
function teamHUD(g,self){
 const player=self.hp?self:g.players[me^1],fighting=g.stage==='fight';
 label($('teamScore'),g.score.join(' – '));label($('teamClock'),Math.ceil(g.clock));
 $('swapTarget').disabled=!fighting||self.hp<=0||g.players.filter(q=>(q.i>>1)!==(me>>1)&&q.hp>0).length<2;
 game.classList.toggle('spectating',self.hp<=0);
 for(const q of g.players){
   const i=q.i,bar=$('unit'+i),tag=$('tag'+i),selected=player.target===i;
   if((i>>1)!==(me>>1)){
     bar.disabled=!fighting||!q.hp||!self.hp;
     bar.setAttribute('aria-pressed',String(selected))
   }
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
