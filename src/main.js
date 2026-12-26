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
function pair(host,key,listed=false){
 solo=null;
 initSound();
 if(quick)modal('Play','<p id="quickNote" class="quickNote" role="status">Looking for a rival…</p>',menu);
 else modal(host?'Host duel':'Join duel','<p role="status">Connecting to the arena…</p>',menu);
 let peer;
 try{peer=link=new DuelLink(host,preference===1?1:0,key,listed,ranked)}
 catch{trouble('Connection unavailable. Open the game in a full browser and try again.');return}
 const waiting='Waiting for a friend · Expires in 15 minutes';
 peer.invited=url=>{
   if(peer!==link)return;
   if(quick){quickWait();return}
   if(listed){
     if(ranked)lookAgain(peer);
     modal('Waiting for a rival','<div class="postedGame"><span>Listed in Duel lobby</span><strong>'+(ranked?'Ranked duel':modeNames[format])+'</strong>'+
       '<div>'+venueName(homeArena)+' · '+(upgraded?'Full upgrades':'Balanced')+'</div></div>'+
       '<p id="waiting" role="status">'+(ranked?'Whoever presses Ranked next meets you.':'Anyone can join from Open matches.')+' Keep this tab open for up to 15 minutes.</p>'+action('stopHosting','Cancel match',true),menu);
     on('stopHosting',menu);return
   }
   if($('code')?.value===url){label($('waiting'),waiting);return}
   const share=typeof navigator.share==='function';
   modal('Invite your rival','<p>Send this link to your friend. Keep this tab open while they join.</p><label for="code">Private match link</label><textarea id="code" spellcheck="false" readonly></textarea>'+
     action('copyCode',icon('copy')+'Copy link')+(share?action('shareLink','Share link',true):'')+
     '<p class="sub" id="waiting" role="status">'+waiting+'</p>',menu);
   const box=$('code');box.value=url;box.onfocus=()=>box.select();
   on('copyCode',async()=>{
     try{await navigator.clipboard.writeText(url);toast('Match link copied')}
     catch{box.focus();box.select();let copied=false;try{copied=document.execCommand('copy')}catch{}toast(copied?'Match link copied':'Link selected. Choose Copy.')}
   });
   if(share)on('shareLink',async()=>{try{await navigator.share({title:'Dusk Duel',text:'Join my duel',url})}catch(e){if(e.name!=='AbortError')toast('Use Copy link to share this match.')}})
 };
 peer.searching=()=>{
   if(peer!==link)return;
   mode='home';clearTimeout(timer);
   if(quick)return;
   if($('waiting'))label($('waiting'),'Reconnecting…');
   else if(host)modal(listed?'Waiting for a rival':'Invite your rival','<p id="waiting" role="status">'+(listed?'Your rival left or lost the connection. Listing your match again…':'Your friend left or lost the connection. Reopening your link…')+'</p>',menu);
   else if(!$('searching'))modal('Waiting for your friend','<p id="searching" role="status">Nobody is waiting behind this link right now. Your friend may still be in the app they sent it from.</p><p class="sub">Keep this open. You join as soon as they return. If nothing happens, ask for a new link.</p>',menu)
 };
 peer.opened=()=>{
   if(peer!==link)return;
   me=host?peer.seat:1-peer.seat;
   if(ranked){
     clearTimeout(seeking?.timer);rivals=validRivals(peer.rivals);
     if(roster[preference].made)selectFighter(0)
   }
   if(!ensureWorld())return;
   mode='lobby';lastIn=performance.now();paired=localReady=peerReady=false;
   modal('Choosing fighters','<p role="status">Waiting for the other player…</p>',menu);
   timer=setTimeout(()=>{if(!paired&&peer===link)peer.lost('The games could not agree on a version. Both players should refresh and create a new invitation.')},15000);
   if(host){picks[me]=preference;sendPick()}
 };
 peer.failed=msg=>{
   if(peer!==link)return;
   if(quick&&!['match','over'].includes(mode))quickBot();
   else if(listed&&!peer.started){const points=ranked;menu();if(points)rankedMenu(msg);else browseDuels(false,msg)}else trouble(msg)
 };
 // The room behind a link turned out to be ranked. Ask before anybody plays for points.
 peer.asked=()=>{if(peer===link){disconnect();rankedGate(()=>{ranked=true;pair(false,key,listed)},!listed)}};
 peer.scored=msg=>{if(peer===link)rankedResult(msg)};
 peer.message=msg=>{if(peer===link)receive(msg)}
}
function openInvitation(){
 if(mode==='home'&&!link){
   const hash=location.hash;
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

;
function confirmPick(n){
 const venue=link.host?homeArena:guestArena,secret=ranked&&n<0,mine=secret?0:picks[me];
 // In a ranked duel nobody learns the other's fighter before both are ready.
 return link.send({k:'ready',n,hero:mine,version:networkVersion,cast:castMark,format,venue,upgraded,build:duelBuilds[me],level:careerLevel(mine),look:secret?{}:myLook(mine),...(testing&&link.host&&{values:changedValues()})})
}
function sendPick(n=-1){
 duelBuilds[me]=cleanBuild(upgraded?careerBuild(picks[me]):null);
 if(!confirmPick(n)){
   trouble('Could not confirm your fighter. Reopen the game and try again.');return false
 }
 return true
}
function agree(m){
 if(m.version!==networkVersion||(m.cast||0)!==castMark){trouble('Both players need the newest Dusk Duel '+gameVersion+'. Refresh both tabs and create a new invitation.');return}
 if(!Number.isInteger(m.hero)||!roster[m.hero]||!validVenue(m.venue)||!['classic','tour'].includes(m.format))return;
 if(!link.host&&!paired&&m.n===-1)upgraded=m.upgraded===true;
 if(m.upgraded!==upgraded)return;
 rivalLevel=Number.isInteger(m.level)?clamp(m.level,0,30):0;rivalLook=cleanLook(m.look);
 // The host decides every hit, so the host's values count. The live address and the server know only the normal ones.
 if(!link.host||ranked)tune(testing&&!ranked?m.values:null);
 if(m.n===-1&&mode==='lobby'&&!peerReady){
   if(link.host){
     if(!ranked&&m.hero===picks[me]||m.format!==format||(format==='tour'&&m.venue===homeArena))return;
     guestArena=m.venue
   }else{
     if(paired)return;
     format=m.format;homeArena=m.venue;guestArena=(homeArena+1)%venues.length;
     if(!ranked){
       if(preference===m.hero)preference=m.hero===0?1:0;
       if(preference===sparring)sparring=m.hero
     }
     picks[me]=preference
   }
   duelBuilds[1-me]=cleanBuild(upgraded?m.build:null);
   picks[1-me]=m.hero;
   if(paired){checkReady();return}
   paired=true;clearTimeout(timer);readyScreen(false);return
 }
 if(paired&&m.n===nextGame&&(ranked||m.hero===picks[1-me])&&m.format===format&&m.venue===(link.host?guestArena:homeArena)){
   picks[1-me]=m.hero;
   duelBuilds[1-me]=cleanBuild(upgraded?m.build:null);peerReady=true;checkReady()
 }
}
function readyScreen(rematch){
 const title=rematch?(state.winner===me?'Victory':'Defeat'):quick?'Rival found':ranked?'Ranked duel':(link.host?'Duel ready':'Choose your fighter');
 const result=rematch?'<p class="title">'+state.score[me]+' – '+state.score[1-me]+'</p>':'';
 const selecting=!rematch&&(ranked||!link.host),chooseHome=selecting&&format==='tour';
 const ready=action('ready',rematch?'Rematch':'Ready to fight');
 const status='<p id="rival" class="sub" role="status"></p>';
 const controls=result+(rematch?rankedStrip()+status+ready+rewards:facePair())+
  '<div class="ruleFlag">'+(upgraded?'Full upgrades · Equipped gear and skills':'Balanced · Base stats')+'</div>'+rulesNote()+
  (selecting?chooseMarkup(ranked?-1:picks[1-me])+moveDetails():'')+
  '<div id="plan"></div><p id="pairNames"></p>'+(rematch?'':status+ready)+action('leave','Leave duel',true);
 modal(title,chooseHome?'<div class="atlas">'+arenaMarkup('Choose your home arena',homeArena)+'<div class="settings">'+controls+'</div></div>':controls,null);
 if(chooseHome)showVenues(guestArena,i=>{if(!localReady){guestArena=i;if(sendPick())checkReady()}});
 on('leave',menu);on('ready',()=>{
    if(!sendPick(nextGame))return;
    localReady=true;panel.querySelectorAll('.roster button,#countries button').forEach(b=>b.disabled=true);checkReady()
 });
 // Whoever pressed Play wants to fight, not to confirm. A fighter can still be changed in that moment.
 if(quick&&!rematch){const q=quick;clearInterval(q.clock);clearTimeout(q.peek);q.timer=setTimeout(()=>{if(quick===q&&mode==='lobby'&&!localReady)$('ready')?.click()},quickPause)}
 if(selecting)chooser(()=>{picks[me]=preference;quickProfile();if(ranked&&link.host||sendPick())checkReady()});
 else checkReady()
}
function checkReady(){
 const plan=versusRoute(format,homeArena,guestArena,nextGame);
 if(localReady&&peerReady&&link.host){
   route=plan;
   if(link.send({k:'start',n:nextGame,pair:picks,route}))start(me);
   else trouble('Could not start the duel. Please create a new invitation.');
   return
 }
 if($('rival')){
   $('plan').innerHTML=format==='tour'?'<div class="eyebrow">World Tour · First to two</div>'+routeBar(plan.slice(0,3)):'<div class="eyebrow">Classic Duel</div>'+venueName(homeArena);
   if(ranked&&mode!=='over')$('pairNames').innerHTML='You play <b style="color:'+tones[picks[me]]+'">'+faceName(me)+'</b>. Your rival’s choice stays hidden until the duel starts.';
   else $('pairNames').innerHTML='You play <b style="color:'+tones[picks[me]]+'">'+faceName(me)+'</b> against <b style="color:'+tones[picks[1-me]]+'">'+faceName(1-me)+'</b>.';
   const rematch=mode==='over';
   $('rival').textContent=rematch?((Number(localReady)+Number(peerReady))+' / 2 ready · '+(peerReady?'Your rival wants a rematch.':'Same fighters and room.')):
     peerReady?'Your rival is ready.':'Waiting for your rival.';
   if(localReady)working($('ready'),rematch?'Rematch requested':'Ready')
 }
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
 runPauseClock();
 if(localPause)on('resume',resume);
 on('showHelp',()=>openTutorial('keys',true));
 on('toggle',()=>{toggleSound();$('toggle').textContent=muted?'Enable sound':'Mute sound'});
 on('rotateNow',landscape);
 if(trainingRun)trainingPause(trainingRun);
 else if(!link&&!teamMatch)on('repeat',solo?(format==='survival'?()=>startSolo(format):continueRun):practice);
 on('quit',menu)
}
function pause(){
 if(!playing())return;
 if(replayRun){playReplay(false);return}
 if(ranked&&pauseLeft<=0&&!document.hidden){toast('You have used your 30 seconds of pause.');return}
 clearControls();localPause=true;if(teamMatch)syncPause();link?.send({k:'pause',v:true});pauseMenu()}
function resume(){lastIn=performance.now();localPause=false;if(teamMatch)syncPause();link?.send({k:'pause',v:false});pauseMenu()}
on('pauseGame',pause);
