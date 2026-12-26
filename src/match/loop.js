// One match on screen: its start, every frame, the display and its end.
// Present the contact key pose even when a display skipped a simulation tick.
let heldPose=null;
function impactPose(g,after,now){
 let players=null,heavy=false,changed=false;
 for(const f of g.fx){
   if(f.id<=after||g.t-f.at>.12)continue;
   if(['feint','breaker','trace','hit','cut','counter','parry','block'].includes(f.type))changed=true;
   if(f.type==='cut'&&f.heavy)heavy=true;
   if(f.type!=='trace')continue;
   const p=g.players[f.i],spec=moveSpec(p);
   if(!spec||spec.id!==f.move||!Number.isFinite(spec.hits[f.part]))continue;
   players??=g.players.map(q=>({...q}));
   Object.assign(players[f.i],{phase:spec.hits[f.part],attackYaw:f.attackYaw,x:f.x,z:f.z});
 }
 if(changed||g.stage!=='fight'||heldPose?.round!==g.round)heldPose=null;
 if(heavy&&!reducedMotion()){
   heldPose={until:now+2*STEP*1000,round:g.round,players:players||g.players.map(p=>({...p}))}
 }
 if(heldPose&&now<heldPose.until)players=heldPose.players;
 return players?{...g,players}:g
}
// A blow waits for another player's screen. Show it at once, and report it at once.
function touching(){return state.fx.some(f=>f.type==='touch'&&f.id>lastFX)}
const seatTone=k=>k!==me&&picks[0]===picks[1]?'#ff8a78':tones[picks[k]];
function nameBars(){
 for(const [id,k] of [['mine',me],['theirs',1-me]]){
   $(id).className='bar';$(id).style.setProperty('--tone',seatTone(k));
   $(id).innerHTML='<div class="names"><b'+(faceName(k).length>8?' class="long"':'')+'>'+faceName(k)+'</b><small>'+(replayRun?'':me===k?'YOU':link?'RIVAL':'CPU')+'</small><span></span>'+'<i></i>'.repeat(link?.judged&&format==='tour'?5:2)+'</div><div class="life"><b></b></div><div class="stamina"><b></b></div>'+dodgeMeter
 }
}
function start(i){
 closeRecord('left');
 liveViewers=null;viewerBadge.hidden=true;
 heldPose=null;shown=undefined;
 cancelAnimationFrame(frameId);mode='match';me=i;localPause=peerPause=localReady=peerReady=false;
 hideVictory();
 clearControls();hideModal();home.hidden=$('tools').hidden=true;game.hidden=false;$('notice').hidden=true;game.classList.toggle('watching',!!replayRun);
 resetLatency();if(quick?.practice)tally=null;else openTally();
 // Everyone in this match shows up in their own look. Computer players borrow yours.
 const approved=teamMatch?.judged?teamLooks:link?.looks;
 const theirs=teamMatch?teamLooks:[];if(link)theirs[1-me]=rivalLook;
 const look=[];picks.forEach((hero,seat)=>look[hero]=approved?.[seat]||seat!==me&&theirs[seat]||myLook(hero));
 const same=!teamMatch&&picks[0]===picks[1];if(same)look[picks[me]]=approved?.[me]||myLook(picks[me]);
 dressUp(look);world.double?.(...same?[1-me,picks[me],rivalLook]:[]);
 if(ranked){rankedNews='';stopPauseClock();pauseLeft=pauseTotal}
 $('arena').focus({preventScroll:true});
 const builds=teamMatch?teamMatch.builds:link?duelBuilds:quick?.practice?[]:[careerBuild(picks[0])];
 if(solo||link||teamMatch||coach)trainingRun=replayRun=null;
 recorder=!(quick?.practice||coach||teamMatch||trainingRun||replayRun||link&&!decides(link))?recordFight(picks,builds,me):null;
 const watch=watchFightFor(recorder);openSoloProof(watch,builds);
 sim=replayRun||trainingRun||(coach?coach.run:solo?solo.begin(builds[0],watch):createDuel(picks,builds,watch));recorder?.begin(sim.g);setupSpecials(picks[me]);$('chain').hidden=true;$('chain').style.setProperty('--tone',tones[picks[me]]);$('burst').textContent='';state=sim.g;previous=buffer=null;
 if(!quick?.practice)openRecord(builds);
 acc=0;lastOut=lastFX=lastRound=0;lastIn=lastFrame=performance.now();pingAt=0;
 $('touch').classList.remove('canEscape');$('feedback').innerHTML='';$('announcer').innerHTML='';$('announcer').dataset.prev='';
 showTeamBoard();
 $('locationName').hidden=!!trainingRun;
 if(!trainingRun)faceOff();
 if(!teamMatch)nameBars();
 if(trainingRun)trainingMeter();
 frameId=requestAnimationFrame(frame);
 reportDuel(true);
 // A ready player may have switched tabs before the other player accepted.
 if((link||teamMatch?.send)&&document.hidden)pause()
}
// Seconds of the celebration whose sounds have already played
let cheered=-1;
function finish(){
 if(mode!=='match')return;
 if(quick?.practice){startQuickPractice();return}
 reportDuel(true);mode='over';
 if(link)nextGame++;clearControls();
 const party=!$('victoryStage').hidden;hideVictory();
 stopScore();
 if(party)curtainCall(currentVenue());
 recordFrame(performance.now());closeRecord('done');
 if(testing&&recorder)lastFight=recorder.save(state);
 const won=state.winner===(teamMatch?me>>1:me),decided=!coach&&!replayRun&&!trainingRun&&state.winner!==-1,changed=rulesNote();
 rewards=!decided?'':changed||matchReward(won)+countMatch(won);
 if(testing&&decided&&!teamMatch)rewards+=afterFight();
 if(teamMatch){teamResult();return}
 if(solo){runResult();return}
 if(link)readyScreen(true);
 else{
   modal(state.winner===me?'Victory':'Defeat','<p class="title">'+state.score[me]+' – '+state.score[1-me]+'</p><p>'+faceName(state.winner)+' wins the duel.</p>'+action('again','Rematch')+rewards+action('swap','Play as '+faceName(1-me),true)+action('exit','Main menu',true),menu);
   on('again',practice);on('swap',()=>{[preference,sparring]=[sparring,preference];practice()});on('exit',menu)
 }
}
// Why an exchange ended, at the fighter who defended or was caught. Each has its own color here and its own sound in sound().
const outcomes={block:['Blocked','#8fc8ff'],parry:['Parried','#ffe27a'],break:['Guard broken','#ffa14a'],perfect:['Dodged','#9effe5'],countered:['Countered','#ff9ad5']};
// A counter that lands has no event of its own. Its trace follows the cut it made, so host and guest find the same one.
// If it also broke a guard, that word says enough.
function counteredCut(f,fx){
 if(f.type!=='trace'||!f.counter||!['hit','heavy'].includes(f.outcome))return;
 const now=fx.filter(q=>q.at===f.at&&q.id<f.id),cut=now.filter(q=>q.type==='cut').pop();
 return now.some(q=>q.type==='break'&&q.i===cut?.i)?undefined:cut
}
function showOutcome(kind,f){
 const [word,color]=outcomes[kind],el=document.createElement('span');
 el.className='defenseFX';el.dataset.seat=f.i;el.style.color=color;
 el.textContent=word+(kind==='perfect'&&me===f.i?' +12':'');
 world.place(el,f.x,f.y+.91,f.z);$('feedback').append(el);
 el.style.left=clamp(parseFloat(el.style.left)||innerWidth/2,Math.min(140,innerWidth/2),Math.max(innerWidth/2,innerWidth-140))+'px';
 // These two share their point with the damage. Rise in step with the number, one line above it.
 if(kind==='break'||kind==='countered')el.style.translate='0 -1.7em';
 el.animate([{opacity:1,marginTop:'0'},{opacity:1,offset:.7},{opacity:0,marginTop:'-68px'}],{duration:870,easing:'ease-out',fill:'forwards'}).onfinish=()=>el.remove()
}
function frame(now){
 if(mode!=='match')return;
 recordFrame(now);
 if(recovering){frameId=requestAnimationFrame(frame);return}
 const dt=clamp((now-lastFrame)/1000,.001,.19)*(coach?.slow ? .35 : (replayRun||trainingRun)?.speed??1);lastFrame=now;
 if(teamMatch?.judged&&now-pingAt>1800){pingAt=now;sendTeam(teamMatch,{k:'ping',v:now})}
 if(link&&now-pingAt>1800){pingAt=now;link.send({k:'ping',v:now})}
 if((localPause||peerPause)&&(teamMatch||now-lastIn<20000)){frameId=requestAnimationFrame(frame);return}
 if(!link&&localPause){frameId=requestAnimationFrame(frame);return}
 if(link&&now-lastIn>20000){trouble('The connection stopped responding. Create a fresh match link to reconnect.');return}
 if(teamMatch){
   if(!teamStep(now,dt)){if(mode==='match')frameId=requestAnimationFrame(frame);return}
 }else if(link&&!decides(link)){
   if(now-lastOut>26||Object.keys(pulses).length){
     const a=localInput();if(!link.send({k:'ctrl',a})){if(a.guardTap)pulses.guard=true;if(a.skill!==-1)pulses['s'+a.skill]=true;for(let k of ['atk','dash','jump','breaker','hitToken'])if(a[k])pulses[k]=a[k]}
     lastOut=now
   }
   state=interp(dt);shown=state.t;if(touching())lastOut=0
 }else{
   acc+=dt;
   while(acc>=STEP){
     if(coach){
       if(coach.run.done||coach.run.miss){acc=0;break}
       coach.run.tick(localInput());acc-=STEP;continue
     }
     const ins=[null,null];ins[me]=localInput();
     if(link){ins[1-me]=remote;if(now-lastIn>1100)ins[1-me]=STILL()}
     sim.tick(ins);remote.skill=-1;remote.hitToken=0;remote.guardTap=remote.atk=remote.jump=remote.dash=remote.breaker=false;acc-=STEP
   }
   if(link&&(now-lastOut>32||touching()||newAttack(state)&&now-lastOut>12||state.stage==='over')){
     if(link.send(measuredWorld({k:'world',g:{...state,fx:state.fx.filter(f=>state.t-f.at<1)}})))lastOut=now;
     else if(state.stage==='over'){frameId=requestAnimationFrame(frame);return}
   }
 }
 const pose=impactPose(state,lastFX,now);
 for(const f of state.fx)if(f.id>lastFX){
   lastFX=f.id;world.collision(f);countEvent(f);recordEvent(f);
   eventSound(f,picks,state.fx);
   if(['solar','phantom','frost'].includes(f.type)){
      const burst=$('burst'),src=roster[picks[f.i]];
      if(f.type!=='phantom'||state.players[f.i].phase<.56){
        label(burst,(f.i===me?'':src.name+' · ')+src.finisher);
        burst.style.color=tones[picks[f.i]];
        if(!reducedMotion()){
          burst.animate([{opacity:0,transform:'translate(-50%,10px) scale(.83)'},{opacity:1,transform:'translate(-50%,0)',offset:.13},{opacity:1,offset:.62},{opacity:0,transform:'translate(-50%,-7px) scale(1.08)'}],{duration:910,easing:'ease-out'})
        }
      }
   }
   const caught=counteredCut(f,state.fx);
   if(caught){sound('countered');showOutcome('countered',caught)}
   if(outcomes[f.type])showOutcome(f.type,f);
   if(['breaker','whiff','feint'].includes(f.type)){
     const msg={feint:'Feint',breaker:'Combo break',whiff:'Miss'}[f.type];
     const el=document.createElement('span');el.className='defenseFX';el.dataset.seat=f.i;
     el.textContent=msg;
     el.style.color=f.type==='whiff'?'#ffe199':'#9effe5';
     world.place(el,f.x,f.y+.96,f.z);$('feedback').append(el);
     el.style.left=clamp(parseFloat(el.style.left)||innerWidth/2,Math.min(140,innerWidth/2),Math.max(innerWidth/2,innerWidth-140))+'px';
     el.animate([{opacity:1,marginTop:'0'},{opacity:1,marginTop:'-16px',offset:.59},{opacity:0,marginTop:'-40px'}],{duration:740,easing:'ease-out',fill:'forwards'}).onfinish=()=>el.remove()
   }
   if(['cut','hit','burn','paid','redo','reflect','snare','crown','deadline','afloat','called','nap','stuck','encore'].includes(f.type)||['undo','warm'].includes(f.type)&&f.amount){
      const el=document.createElement('span');el.dataset.seat=f.i;
      if(!f.amount)el.className='effectFX';
      el.textContent=['undo','warm'].includes(f.type)?'+'+f.amount:f.amount?'−'+f.amount:({called:'Called it',redo:'Do it over',nap:'Zzz',stuck:'Stuck',encore:'Encore',afloat:'Unsinkable',crown:'Promoted',deadline:'Time’s up',reflect:'Reflected',snare:'Snared'})[f.type];
      el.style.color=['undo','warm'].includes(f.type)?'#9effe5':f.amount?(f.i===me?'#ff9171':'#fff3db'):'#ffe5a4';
      world.place(el,f.x,f.y+.91,f.z);$('feedback').append(el);
      el.animate([{opacity:1,marginTop:'0'},{opacity:0,marginTop:'-68px'}],{duration:870,easing:'ease-out',fill:'forwards'}).onfinish=()=>el.remove()
   }
 }
 const venue=currentVenue();
 const party=victoryTime(state,solo,coach);
 if(party!==null){
   const still=reducedMotion(),scene=victoryFrame(state,still?6:party);
   showVictory(scene);if(!still)cheer(scene,cheered);cheered=party;
   world.draw(scene,me,still?0:dt,false,null,venue,liveViewers??0)
 }else{
   if(state.stage!=='over')hideVictory();
   cheered=-1;
   world.draw(pose,me,dt,state.round!==lastRound,null,venue,liveViewers??0);hud()
 }
 lastRound=state.round;
 reportDuel();
 scoreMusic(venue);
 if(coach&&updateCoach(now))return;
 if(replayRun)paintReplay();
 else if(state.stage==='over'){finish();return}
 frameId=requestAnimationFrame(frame)
}
function label(el,v){if(el.textContent!==String(v))el.textContent=v}
const viewerBadge=document.createElement('span');
viewerBadge.id='liveViewers';viewerBadge.hidden=true;viewerBadge.setAttribute('role','img');
viewerBadge.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.5"/></svg><b></b>';
$('hud').append(viewerBadge);
function hud(){
 const g=state,p=g.players[me],o=g.players[p.target??1-me];
 if(viewerBadge.hidden!==(liveViewers===null))viewerBadge.hidden=liveViewers===null;
 if(liveViewers!==null&&viewerBadge.lastChild.textContent!==String(liveViewers)){
   label(viewerBadge.lastChild,liveViewers);
   viewerBadge.setAttribute('aria-label',liveViewers+' watching')
 }
 const round=trainingRun?'Dummy':solo?(format==='tour'?'Stop '+(solo.wins+1)+'/5':'Wave '+(solo.wins+1)):g.tour?'Stop '+(g.stop+1)+'/5':'Round '+g.round;
 if(!quick?.practice)label($('locationName'),venues[currentVenue()].country+' · '+venues[currentVenue()].name);
 $('board').classList.toggle('single',!!solo||!!trainingRun);
 if(teamMatch)teamHUD(g,p);
 else for(const [q,id] of [[p,'mine'],[o,'theirs']]){
   if(trainingRun&&id==='theirs'){
     updateDamageSplit();
     for(const key of trainingStats)label($('damage'+key),trainingRun[key.toLowerCase()]);
     continue
   }
   const bar=$(id),s=roster[q.hero];bar.querySelector('.life b').style.transform='scaleX('+(q.hp/s.life)+')';bar.querySelector('.stamina b').style.transform='scaleX('+(q.sp/100)+')';
   paintDodge(bar.querySelector('.dodgeMeter'),q);
   label(bar.querySelector('span'),q.hp);bar.querySelectorAll('i').forEach((el,i)=>el.classList.toggle('won',i<g.score[q.i]))
 }
 $('faceoff').hidden=g.stage!=='ready'||g.round>1||g.count<.3;
 $('hurt').style.opacity=p.hit*.72;label($('clock'),trainingRun?'∞':Math.ceil(g.clock));label($('rnum'),round);
 let msg='';
 if(g.stage==='ready')msg='<small>'+round+' · '+venues[currentVenue()].country+'</small>'+Math.ceil(g.count);
 // The first skill can land while the opening announcement is visible.
 // Give that feedback priority and keep names off their own popups.
 const feedback=$('feedback').children;
 if(!trainingRun&&g.stage==='fight'&&g.clock>74.4&&!feedback.length)msg='Fight';
 if(teamMatch){
   let reporting=0;
   for(const el of feedback)reporting|=1<<el.dataset.seat;
   for(const q of g.players){
     const tag=$('tag'+q.i);
     if(msg)tag.hidden=true;
     tag.classList.toggle('reporting',!!(reporting&(1<<q.i)))
   }
 }
 if(g.stage==='result')msg='<small>'+round+'</small>'+(g.winner===-1?'Draw':g.winner===(teamMatch?me>>1:me)?(solo?'Cleared':'Round won'):'Round lost');
 if($('announcer').dataset.prev!==msg){$('announcer').innerHTML=msg;$('announcer').dataset.prev=msg}
 renderSpecials(p);
 const defense=renderBreaker(p);
 const dodgeButton=$('dodgeButton');
 paintDodge(dodgeButton.querySelector('.dodgeMeter'),p);
 const empty=p.dodgeCharges===0&&!canBreak(p);
 dodgeButton.classList.toggle('empty',empty);
 if(empty)dodgeButton.dataset.time=(Math.ceil(p.cd*10)/10).toFixed(1)+'s';
 const latency=link&&ping?ping+' ms':'';
 if($('clock').dataset.ping!==latency)$('clock').dataset.ping=latency;
 const chain=$('chain'),step=p.combo||(p.chainTime>0?p.chain:0);
 chain.hidden=!step||g.stage!=='fight';
 if(!chain.hidden){
   const ready=step<3&&!p.queued&&(p.phase>=.25||p.chainTime>0);
   chain.classList.toggle('timed',ready);
   chain.querySelectorAll('i').forEach((el,j)=>{el.className=j<step?'full':j===step&&ready?'next':j===step&&p.queued?'buffered':''});
   label(chain.querySelector('b'),p.counterStrike?counterNames[p.hero]:canFeint(p)?'Guard to feint':step===3?roster[p.hero].finisher:p.queued?'Queued':ready?'Strike again':'Combo')
 }

 const aim=p.action==='draw';
 $('focusRing').hidden=!!teamMatch||g.stage!=='fight'||!!msg;world.place($('focusRing'),o.x,o.y+2.35,o.z);
 $('power').hidden=!aim;$('power').firstChild.style.transform='scaleX('+p.charge+')';
 if(teamMatch&&p.hp<=0&&g.stage==='fight'){
   label($('status'),'Knocked out · Watching '+faceName(me^1));return
 }
 const distance=len(p.x-o.x,p.z-o.z),far=distance>BOW.near[styleOf(p)];
 label($('status'),
   g.stage==='ready'?(replayRun?'Replay':modeNames[format])+(solo?'':link&&link.direct?' · Direct':' · First to 2'):
   g.stage!=='fight'||!chain.hidden?'':
   defense?defense:
   p.action==='feint'?'Feint · Recovering':p.action==='recover'?'Finisher missed':
   p.counter>0?'Counter · Strike now':o.action==='recover'?'Opening · Strike':
   p.rooted?'Snared · Guard or strike':
   p.action==='skill'?roster[p.hero].skills[p.skill].name:
   aim?(p.charge<1?far?'Far · Less damage':'Drawing bow':far?'Full draw · Less damage':'Full draw · Release'):
   p.action==='guard'?'Guarding':p.sp<strikeCost[1]?'Recovering stamina':
   distance<=roster[p.hero].reach?'Melee range':Math.round(distance)+' m')
}
