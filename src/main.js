// The title screen, dialogs, joining a match, practice and pause.
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable here. Open the file in a browser tab.')}}
on('screen',fullscreen);
document.onfullscreenchange=()=>{
 const active=!!document.fullscreenElement;
 $('screen').innerHTML=icon(active?'contract':'expand');$('screen').setAttribute('aria-label',active?'Exit fullscreen':'Fullscreen');$('screen').title=$('screen').ariaLabel
};
const action=(id,label,second=false)=>'<button id="'+id+'" class="'+(second?'second':'action')+'">'+label+'</button>';
function modal(title,body,close=hideModal){
 closeDirectory();stopTutorialView();stopPan();endDemo();endFilm();
 if(shade.hidden)focusBack=document.activeElement;
 home.inert=game.inert=$('tools').inert=true;
 cancelModal=close;shade.hidden=false;
 panel.innerHTML=(close?'<button aria-label="Close" class="close" id="closePanel">'+icon('close')+'</button>':'')+'<h2 id="paneltitle" tabindex="-1">'+title+'</h2>'+body;
 if(close)on('closePanel',close);panel.scrollTop=0;$('paneltitle').focus({preventScroll:true});
}
function hideModal(){
 closeDirectory();stopTutorialView();stopPan();endDemo();endFilm();
 shade.hidden=true;home.inert=game.inert=$('tools').inert=false;cancelModal=null;panel.innerHTML='';
 if(mode==='match')$('arena').focus({preventScroll:true});else if(focusBack?.isConnected)focusBack.focus({preventScroll:true})
}
shade.addEventListener('click',e=>{if(e.target===shade)cancelModal?.()});
on('career',()=>openCareer());on('profile',()=>openAccount());
on('landscape',landscape);on('team',teamMenu);
on('swapTarget',switchTarget);
const profileReady=bootCareer();
on('how',()=>openTutorial());
on('select',fighters);on('cards',openCards);on('market',()=>openMarket());
function disconnect(){
 clearTimeout(timer);link?.close();link=null;paired=false;localPause=peerPause=localReady=peerReady=false;ping=pingAt=0;nextGame=0;
}
function menu(){
 closeRecord('left');sendRecords();
 if(testing&&recorder&&mode==='match')lastFight=recorder.save(state);
 closeReplay();trainingRun=recorder=null;tune(myValues);
 teamDisconnect();teamMatch=null;picks=[preference,sparring];upgraded=false;duelBuilds=[null,null];
 showTeamBoard();refreshCareer();dressUp();world?.double?.(); // The second model of a mirror duel leaves with it.
 clearCoach();
 stopScore();hideVictory();solo=null;format='classic';route=[homeArena];
 endQuick();endRanked();openGroup();
 cancelAnimationFrame(frameId);disconnect();mode='home';clearControls();game.hidden=true;home.hidden=$('tools').hidden=false;$('notice').hidden=true;hideModal()
}
function trouble(msg){
 noteError(msg);
 // Nothing has ended for a player who never got into a match.
 const title=['match','over'].includes(mode)?'Duel ended':'Could not start';
 const news=rankedNews;
 menu();modal(title,'<p id="ending"></p>'+news+action('back','Main menu'));$('ending').textContent=msg;on('back',hideModal)
}
function hostMenu(){setup('classic',true)}
on('tour',()=>offerFirst(()=>setup('tour')));
on('survival',()=>offerFirst(()=>setup('survival')));
function ticket(v){
  const s=v.trim();
  const found=s.match(/^(?:https:\/\/[^/]+\/)?#?join=([a-zA-Z0-9_-]{32})$/);
  return found?found[1]:(/^[a-zA-Z0-9_-]{32}$/.test(s)?s:'')
}
function joinMenu(key=''){
 modal('Join duel',key?'<p>Your friend invited you to a private match. Once you join, both players can ready up.</p>':
   '<p>Open the match link your friend sent you, or paste it below.</p><label for="inviteIn">Match link</label><textarea id="inviteIn" maxlength="300" placeholder="Paste the full link" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><div id="error" class="error" role="alert"></div>',
   menu);
 panel.insertAdjacentHTML('beforeend',action('acceptInvite','Join match')+'<p class="sub">The game tries a direct connection and uses the relay if needed.</p>');
 on('acceptInvite',()=>{
   const squad=!key&&$('inviteIn').value.trim().match(/#team=([A-Za-z0-9_-]{32})$/);
   if(squad){teamJoin(squad[1]);return}
   const token=key||ticket($('inviteIn').value);
   if(!token){$('error').textContent='That link is incomplete. Copy the full link from Host duel.';return}
   pair(false,token)
 })
}
on('ranked',()=>rankedMenu());
on('host',hostMenu);on('browse',()=>browseDuels());
on('play',()=>offerFirst(quickMatch));
// With friends and Solo each open a short list in place. Only one is open at a time.
function openGroup(name){
 for(const id of ['friends','alone']){
   const show=id===name&&$(id).getAttribute('aria-expanded')!=='true';
   $(id).setAttribute('aria-expanded',String(show));$(id+'Menu').hidden=!show
 }
}
on('friends',()=>openGroup('friends'));on('alone',()=>openGroup('alone'));
function working(btn,text){btn.disabled=true;btn.textContent=text}
function openInvitation(){
 if(mode==='home'&&!link){
   const hash=location.hash;
   if(/^#cup=[A-Za-z0-9_-]{12}$/.test(hash)){
     history.replaceState(null,'',location.pathname+location.search);
     rankedGate(()=>openCup(hash.slice(5)),true);return
   }
   if(hash.startsWith('#replay=')){
     history.replaceState(null,'',location.pathname+location.search);
     openReplayLink(hash.slice(8));return
   }
   if(hash==='#ranked'){
     history.replaceState(null,'',location.pathname+location.search);
     rankedMenu();return
   }
   if(hash==='#lobby'||hash==='#live'){
     history.replaceState(null,'',location.pathname+location.search);
     browseDuels(hash==='#live');return
   }
   if(hash.startsWith('#team=')||['#team','#career','#account','#signup','#market'].includes(hash)){
     history.replaceState(null,'',location.pathname+location.search);
     if(hash.startsWith('#team='))teamJoin(hash.slice(6));
     else if(hash==='#team')teamMenu();
     else if(hash==='#account')openAccount();
     else if(hash==='#signup')openAccount(hideModal,true);
     else if(hash==='#market')openMarket();
     else openCareer();
     return
   }
 }
 const lessonLink=location.hash.match(/^#tutorial(?:\/([a-z0-9-]+))?$/);
 if(lessonLink&&mode==='home'&&!link){
   const index=drillList.findIndex(d=>d.id===lessonLink[1]);
   history.replaceState(null,'',location.pathname+location.search);
   openTutorial('learn',false,index<0?undefined:index);return
 }
 if(!location.hash.startsWith('#join='))return;
 const k=ticket(location.hash);history.replaceState(null,'',location.pathname);
 if(mode==='home'&&!link)joinMenu(k)
}
window.addEventListener('hashchange',openInvitation);
// Nobody should mistake a test version for the live game.
if(testing){
 const mark=document.createElement('button');
 mark.id='testMark';mark.textContent='TEST';home.append(mark);on('testMark',()=>openTestTools());
 document.title='TEST · '+document.title
}
// Load the account first, so XP goes to the right player. A slow answer must not hide the invitation.
if(canSync()&&location.hash)Promise.race([profileReady,new Promise(done=>setTimeout(done,2500))]).then(openInvitation);
else queueMicrotask(openInvitation);

function readyScreen(rematch){
 const title=rematch?(state.winner===me?'Victory':'Defeat'):quick?'Rival found':ranked?'Ranked duel':(link.host?'Duel ready':'Choose your fighter');
 const result=rematch?'<p class="title">'+state.score[me]+' – '+state.score[1-me]+'</p>':'';
 const selecting=!rematch&&(ranked||!link.host),chooseHome=selecting&&format==='tour';
 const ready=action('ready',rematch?'Rematch':'Ready to fight');
 const status='<p id="rival" class="sub" role="status"></p>';
 const controls=result+(rematch?rankedStrip()+status+ready+rewards:facePair())+
  '<div class="ruleFlag">'+(upgraded?'Full upgrades · Account gear and skills · Guests use base stats':'Balanced · Base stats')+'</div>'+rulesNote()+
  (selecting?chooseMarkup(ranked?-1:picks[1-me])+moveDetails():'')+
  '<div id="plan"></div><p id="pairNames"></p>'+(rematch?'':status+ready)+action('leave','Leave duel',true);
 modal(title,chooseHome?'<div class="atlas">'+arenaMarkup('Choose your home arena',homeArena)+'<div class="settings">'+controls+'</div></div>':controls,null);
 if(chooseHome)showVenues(guestArena,i=>{if(!localReady){guestArena=i;if(sendPick())checkReady()}});
 on('leave',menu);on('ready',()=>{
    if(!sendPick(nextGame))return;
    localReady=true;panel.querySelectorAll('.roster button,#countries button').forEach(b=>b.disabled=true);checkReady()
 });
 if(rematch&&link.fixture!=null){$('ready').hidden=$('ready').disabled=true;cupFinished(link.fixture);return}
 // Whoever pressed Play wants to fight, not to confirm. A fighter can still be changed in that moment.
 if(quick&&!rematch){const q=quick;clearTimeout(q.timer);clearTimeout(q.peek);q.timer=setTimeout(()=>{if(quick===q&&mode==='lobby'&&!localReady)$('ready')?.click()},quickPause)}
 if(selecting)chooser(()=>{picks[me]=preference;quickProfile();if(ranked&&link.host||sendPick())checkReady()});
 else checkReady()
}
function practice(){
 if(ensureWorld())startSolo('classic')
}
on('practice',()=>offerFirst(()=>setup('classic')));

let trainingRun=null;
function startTraining(instant,habit){
 const speed=trainingRun?.speed||1;
 trainingRun=trainingDuel([preference,sparring],careerBuild(preference),instant,habit);trainingRun.speed=speed;
 startSolo('classic')
}
function ensureWorld(){
 initSound();if(world)return true;
 try{buildWorld();return true}
 catch(e){console.error(e);trouble('The graphics could not start. Open the game directly in an up-to-date desktop browser.');return false}
}
// Build the fighters while the player reads the menu, not after the first tap. A failure here is reported by that tap.
setTimeout(()=>{if(!world)try{buildWorld()}catch{world=null}},350);
function pauseMenu(){
 reportDuel(true);
 if(!peerPause&&!localPause){runPauseClock();hideModal();lastFrame=performance.now();lastIn=lastFrame;return}
 stopScore();
 if(coach){coachPause();return}
 modal(localPause?'Paused':teamMatch?'Player paused':'Rival paused','<p>'+modeNames[format]+' · '+venueName(currentVenue())+'</p>'+
 (localPause?action('resume','Resume'):'<p class="sub">Waiting for everyone to resume.</p>')+action('showHelp','How to play',true)+action('toggle',muted?'Enable sound':'Mute sound',true)+action('rotateNow','Landscape mode',true)+(link||teamMatch?'':action('repeat',solo?(format==='survival'?'Restart run':'Retry this stop'):'Restart practice',true))+action('quit','Leave duel',true),localPause?resume:null);
 panel.querySelector('p').insertAdjacentHTML('afterend',sceneryControl());
 bindScenery();runPauseClock();
 if(localPause)on('resume',resume);
 on('showHelp',()=>openTutorial('keys',true));
 on('toggle',()=>{toggleSound();$('toggle').textContent=muted?'Enable sound':'Mute sound'});
 on('rotateNow',landscape);
 if(trainingRun)trainingPause(trainingRun);
 else if(!link&&!teamMatch)on('repeat',quick?.practice?startQuickPractice:solo?(format==='survival'?()=>startSolo(format):continueRun):practice);
 if(quick?.practice){$('quit').textContent='Cancel search and leave practice';label($('paneltitle'),'Practice · Searching for a rival')}
 on('quit',menu)
}
function pause(){
 if(!playing())return;
 if(replayRun){playReplay(false);return}
 if(ranked&&pauseLeft<=0&&!document.hidden){toast('You have used your 30 seconds of pause.');return}
 clearControls();localPause=true;if(teamMatch)syncPause();link?.send({k:'pause',v:true});pauseMenu()}
function resume(){lastIn=performance.now();localPause=false;if(teamMatch)syncPause();link?.send({k:'pause',v:false});pauseMenu()}
on('pauseGame',pause);
