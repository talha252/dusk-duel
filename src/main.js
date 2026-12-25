const $=id=>document.getElementById(id), on=(id,fn)=>$(id).onclick=fn, icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const home=$('home'), game=$('game'), panel=$('panel'), shade=$('shade');
const reducedMotion=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let preference=0, me=0, link=null, world=null, mode='home', sim, state, muted=false,ac, noiseBuf, toastId, cancelModal, focusBack;
let localPause=false, peerPause=false, localReady=false, peerReady=false, nextGame=0, lastFrame=0, acc=0, lastOut=0, lastIn=0, lastFX=0, lastRound=0, frameId, timer, ping=0, pingAt=0;
let upgraded=false,duelBuilds=[null,null],rivalLook={},teamLooks=[],rewards='';
let picks=[0,1], sparring=1, paired=false;
const faceName=i=>roster[picks[i]].name;
for(let j=0;j<15;j++){
 const el=document.createElement('b');
 el.style.cssText='--x:'+(23+Math.random()*94)+'%;--s:'+(5+Math.random()*13)+'px;--c:'+(j%2?'#da3d0bc9':'#a82a189e')+';--t:'+(13+Math.random()*14)+'s;--d:-'+Math.random()*25+'s';
 $('leaves').append(el)
}
// Embers rise behind the leaves. CSS moves them and stops them under reduced motion.
for(let j=0;j<22;j++){
 const el=document.createElement('b');
 el.style.cssText='--x:'+(Math.random()*100)+'%;--s:'+(2+Math.random()*4)+'px;--t:'+(9+Math.random()*12)+'s;--d:-'+Math.random()*21+'s;--w:'+(Math.random()*12-6)+'vw';
 $('embers').append(el)
}
function toast(text){clearTimeout(toastId);$('notice').textContent=text;$('notice').hidden=false;toastId=setTimeout(()=>$('notice').hidden=true,2700)}
function initSound(){
 try{
   if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let b=noiseBuf.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
   if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
// One row per tone: pitch, pitch at its end, seconds, loudness, delay and wave. First the hit of each weapon, then the celebrations.
const tunes={
 steelHit:[[165,42,.3,.3],[4200,420,.3,.44,0,'noise'],[2350,2310,.34,.035]],
 iceHit:[[150,45,.26,.2],[6200,1900,.22,.3,0,'noise'],[2093,2070,.34,.05],[2794,2760,.32,.045,.03],[3520,3480,.4,.035,.07]],
 hookHit:[[180,60,.2,.2],[3600,900,.1,.4,0,'noise'],[4400,1200,.12,.36,.07,'noise'],[1250,620,.16,.05,.02,'triangle']],
 bellHit:[[170,60,.18,.16],[5200,2600,.12,.3,0,'noise'],[1568,1562,.7,.075],[3136,3120,.5,.035],[4700,4680,.3,.02]],
 bassHit:[[96,30,.5,.5],[190,60,.2,.22,0,'triangle'],[1800,240,.16,.3,0,'noise']],
 windHit:[[800,3800,.2,.3,0,'noise'],[3800,500,.26,.26,.08,'noise'],[240,90,.2,.18]],
 woodHit:[[260,84,.16,.3,0,'triangle'],[120,50,.22,.28],[1500,260,.2,.4,0,'noise'],[2600,1200,.06,.2,.09,'noise']],
 waterHit:[[330,92,.22,.22],[2800,260,.42,.4,0,'noise'],[900,1500,.09,.05,.1],[1100,1900,.08,.04,.17]],
 bonkHit:[[620,170,.2,.34],[930,300,.12,.16,0,'triangle'],[1500,1480,.26,.03,.02],[900,300,.08,.24,0,'noise']],
 chordHit:[[110,104,.55,.1,0,'sawtooth'],[165,160,.5,.07,0,'sawtooth'],[220,214,.5,.06,0,'sawtooth'],[330,322,.42,.04,.01,'sawtooth'],[3000,500,.16,.28,0,'noise']],
 fireHit:[[140,44,.3,.24],[500,2600,.28,.42,0,'noise'],[2400,300,.42,.32,.06,'noise'],[90,40,.4,.2,0,'sawtooth']],
 stormHit:[[120,40,.26,.26],[7000,900,.14,.5,0,'noise'],[90,58,.42,.12,0,'sawtooth'],[3400,300,.3,.24,.07,'noise'],[1800,120,.1,.1,.03,'square']],
 soulHit:[[130,48,.34,.24],[420,196,.6,.09,0,'triangle'],[448,205,.62,.07,.02,'triangle'],[900,2400,.5,.2,0,'noise']],
 ironHit:[[92,34,.42,.46],[310,96,.18,.26,0,'triangle'],[1240,1228,.55,.05],[1870,1850,.4,.035],[2200,300,.2,.42,0,'noise']],
 fanfare:[[392,392,.22,.1,0,'triangle'],[523,523,.22,.1,.13,'triangle'],[659,659,.22,.1,.26,'triangle'],[784,784,.75,.12,.39,'triangle'],[1047,1047,.75,.05,.39],[196,196,.8,.12,.39],[6000,3000,.7,.07,.39,'noise']],
 click:[[3200,1500,.05,.4,0,'noise'],[240,120,.09,.3,0,'triangle'],[1760,1740,.9,.03,.02]],
 beat:[[130,44,.2,.45],[2600,900,.05,.16,0,'noise']],
 tick:[[880,880,.1,.09,0,'triangle'],[1319,1319,.2,.09,.08,'triangle']],
 knock:[[420,150,.1,.4,0,'triangle'],[900,300,.06,.2,0,'noise']],
 yawn:[[210,330,.5,.07,0,'triangle'],[330,150,.7,.07,.5,'triangle']],
 gong:[[98,96,2.6,.24],[147,145,2.1,.12],[233,230,1.7,.07],[311,306,1.2,.04],[466,460,.8,.025],[1400,300,.12,.16,0,'noise']],
 roar:[[150,62,1.2,.16,0,'sawtooth'],[158,58,1.25,.13,.01,'sawtooth'],[226,84,.95,.08,0,'square'],[900,260,1.2,.36,0,'noise'],[70,36,1.1,.3]],
 blast:[[74,26,1.1,.6],[1900,110,1,.75,0,'noise'],[420,60,.6,.4,.05,'noise'],[140,40,.5,.3,0,'triangle']],
 flare:[[420,2600,.55,.5,0,'noise'],[2600,400,.8,.32,.35,'noise'],[88,40,.8,.36]],
 thunder:[[8000,900,.12,.7,0,'noise'],[1700,90,1.4,.6,.03,'noise'],[64,28,1.5,.5,.04],[240,60,.9,.3,.2,'noise']],
 clap:[[1700,900,.1,.6,0,'noise'],[1500,800,.09,.3,.012,'noise']],
 riff:[0,3,5,7,10,12,10,7,12,15,17,19].map((n,i)=>[330*2**(n/12),330*2**(n/12),i===11?.7:.15,.055,i*.1,'sawtooth'])
};
function sound(type){
 if(muted||!ac)return;
 const play=(f,to,d,amp,when=0,wave='sine')=>{
   const start=ac.currentTime+when, g=ac.createGain();let s;
   if(wave==='noise'){
     s=ac.createBufferSource();s.buffer=noiseBuf;
     const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(f,start);filter.frequency.exponentialRampToValueAtTime(to,start+d);s.connect(filter).connect(g)
   }else{
     s=ac.createOscillator();s.type=wave;s.frequency.setValueAtTime(f,start);s.frequency.exponentialRampToValueAtTime(to,start+d);s.connect(g)
   }
   g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(amp,start+.009);g.gain.exponentialRampToValueAtTime(.0001,start+d);g.connect(ac.destination);s.start(start);s.stop(start+d+.03)
 };
 for(const tone of tunes[type]||[])play(...tone);
 if(type==='breaker'){
   play(195,45,.45,.23);play(170,3400,.44,.31,0,'noise');
   for(const f of [392,588,784])play(f,f*1.027,.6,.057,.05)
 }
 if(type==='perfect'){play(812,1220,.21,.075);play(1624,1624,.39,.058,.04)}
 if(type==='whiff')play(970,220,.31,.13,0,'noise');
 if(type==='crown')[523,659,784,1047].forEach((f,i)=>play(f,f,.5,.09,i*.07,'triangle'));
 if(type==='mark')for(const k of [0,.4,.8,1.05])play(1250,1180,.05,.12,k,'triangle');
 if(type==='deadline'){play(230,48,.5,.34);play(2400,300,.32,.3,0,'noise')}
 if(type==='bass'){play(74,27,1.1,.6);play(148,40,.4,.24,0,'triangle');play(620,90,.4,.34,0,'noise')}
 if(type==='undo'){play(260,1500,.26,.12,0,'triangle');play(300,2600,.3,.16,0,'noise')}
 if(type==='calm')for(const f of [262,393,524])play(f,f*.998,1.1,.05)
 if(type==='wave'){play(95,48,1,.3);play(420,1700,1,.36,0,'noise')}
 if(type==='splash'){play(2900,320,.6,.42,0,'noise');play(120,44,.4,.3)}
 if(type==='riptide'){play(1900,240,.55,.36,0,'noise');play(390,110,.5,.13,0,'triangle')}
 if(type==='flint')for(const k of [.16,.27,.38])play(4200,2600,.05,.24,k,'noise');
 if(type==='kindle'){play(300,1500,.7,.32,0,'noise');for(const k of [.1,.19,.33,.41])play(3100,1900,.05,.2,k,'noise')}
 if(type==='burn')play(2700,800,.24,.16,0,'noise');
 if(type==='warm')play(523,528,.34,.05);
 // Haluk snores, rings a bell when he was right and spills the sauce. Arda strums.
 if(type==='nap')for(const k of [0,.95])play(120,72,.62,.1,k,'triangle');
 if(type==='called'){play(1320,1320,.5,.07,0,'triangle');play(1980,1980,.35,.03,0)}
 if(type==='stuck'){play(420,90,.3,.26,0,'noise');play(140,60,.25,.2)}
 if(type==='encore')[330,415,494,659].forEach((f,k)=>play(f,f,.5,.06,k*.035,'triangle'));
 // Sanjar strikes a bargain, fiddles a quick horon in seven and starts over when the work is not good enough.
 if(type==='deal')for(const f of [196,294,392])play(f,f*.998,.7,.06,0,'triangle');
 if(type==='paid')for(const [k,f] of [1568,2093].entries())play(f,f,.22,.07,k*.06,'triangle');
 if(type==='horon')[587,659,587,494,587,494,440].forEach((f,k)=>play(f,f*1.01,.13,.035,k*.125,'sawtooth'));
 if(type==='stamp'){play(105,38,.28,.38);play(760,130,.14,.2,0,'noise')}
 if(type==='redo')for(const k of [0,.09])play(740,700,.06,.1,k,'triangle');
 if(type==='douse')play(5400,600,.55,.22,0,'noise');
 if(type==='hook'){play(900,2500,.2,.09,.05,'triangle');play(3300,1500,.22,.13,.05,'noise')}
 if(type==='whistle'){play(620,2600,.62,.07);play(1500,4200,.5,.16,0,'noise')}
 if(type==='firework'){play(130,34,.8,.4);play(1800,160,.6,.4,0,'noise');for(const k of [.16,.23,.29,.38,.46,.57])play(3800,2300,.06,.17,k,'noise')}
 // A foghorn.
 if(type==='afloat')for(const f of [98,123,147])play(f,f*.985,1.15,.13,.02,'triangle');
 if(type==='storm'){play(5200,800,.14,.3,0,'noise');play(620,60,1.2,.42,.04,'noise');play(110,30,1.2,.36,.04)}
 if(type==='counter')play(300,930,.28,.19,0,'noise');
 if(type==='solar')play(1110,220,.38,.19,0,'noise');
 if(type==='feint')play(1550,470,.13,.11,0,'noise');
 if(type==='frost'||type==='ice')for(const h of [1046,1567,2093,2637])play(h,h*1.018,.56,.045,.03);
 if(type==='phantom')play(3400,220,.24,.17,0,'noise');
 if(type==='smoke'||type==='rush')play(1800,150,.45,.34,0,'noise');
 if(type==='snare'||type==='reflect'){
   const f=type==='snare'?880:1175;
   play(f,f*.89,.43,.08);play(f*1.5,f*1.5,.61,.055,.04)
 }
 if(type==='tap'){play(465,335,.17,.08);play(932,918,.23,.042)}
 if(type==='swing'||type==='dash'||type==='jump')play(440,2400,.38,type==='jump'?.08:.26,0,'noise');
 if(type==='loose'){play(480,100,.19,.16,0,'triangle');play(4500,1400,.28,.25,0,'noise')}
 if(type==='draw')play(180,490,.74,.07,0,'triangle');
 if(type==='break'){play(520,55,.46,.17,0,'sawtooth');for(const k of [0,.06,.13])play(2600,700,.09,.3,k,'noise')}
 if(type==='countered')for(const [k,f] of [660,990].entries())play(f,f*1.01,.3,.085,k*.07,'triangle');
 if(type==='cut'||type==='hit'){play(165,42,.31,.32);play(4200,420,.3,.46,0,'noise')}
 if(type==='touch')play(3600,1400,.07,.2,0,'noise');
 if(type==='block'){play(280,126,.17,.16,0,'triangle');play(1030,335,.15,.14,0,'noise')}
 if(type==='parry')for(const h of [980,1460,2430,3740])play(h,h*.985,.51,.072);
 if(type==='heavy')play(119,32,.32,.23,0,'triangle');
 if(type==='round'||type==='fight'){
   play(104,45,1.1,.42);play(830,120,.56,.28,0,'noise');
   for(let f of [196,294,391,491])play(f,f*.994,1.65,.065,.03)
 }
}
// Two finishers bring their own voice. The struck fighter reports the arrow's burst. cast lists the fighter in each seat.
// A cut sounds like the weapon that made it, which is told by the trace of the same moment in fx.
function eventSound(f,cast,fx){
 const by=roster[cast[f.type==='ice'?(f.source??1-f.i):f.i]].finisher,
   blow=f.type==='cut'&&fx.find(q=>q.type==='trace'&&q.at===f.at&&q.i!==f.i&&['hit','heavy'].includes(q.outcome)),voice=blow&&world.model?.(cast[blow.i]).voice;
 sound({'Perfect Storm':{phantom:'storm'},'Signal Flare':{frost:'whistle',ice:'firework'}}[by]?.[f.type]||(voice?voice+'Hit':f.type));
 if(f.heavy)sound('heavy')
}
document.addEventListener('pointerdown',e=>{initSound();if(e.target.closest('button')&&!e.target.closest('#touch'))sound('tap')},true);
// A quiet theme while no fight is on. Browsers allow sound after the first tap, so the tap starts it.
document.addEventListener('pointerdown',()=>setInterval(()=>{if(['home','lobby'].includes(mode)&&!film&&!document.hidden)scoreMusic(menuTheme)},60),{once:true});
function toggleSound(){
 if(!muted)stopScore();
 muted=!muted;const title=muted?'Enable sound':'Mute sound';
 $('sound').innerHTML=icon(muted?'mute':'volume');$('sound').setAttribute('aria-label',title);$('sound').title=title;if(!muted){initSound();sound('tap')}
}
on('sound',toggleSound);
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
 trainingRun=replayRun=recorder=null;tune(myValues);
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
 // The host decides every hit, so the host's values count. The live address knows only the normal ones.
 if(!link.host)tune(testing?m.values:null);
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
// aim turns the shot while Bow is held. aimStart is where that finger or mouse went down.
let aim=0,aimStart=null;
let held={}, pulses={}, stickX=0,stickZ=0,remote=STILL(),buffer=null,previous=null,blend=0,stableDelta=.05;
const mapKeys={KeyQ:'s0',KeyE:'s1',KeyR:'s2',Digit1:'s0',Digit2:'s1',Digit3:'s2',KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyJ:'atk',KeyK:'bow',KeyL:'guard',KeyF:'guard',ShiftLeft:'dash',ShiftRight:'dash',Space:'jump'};
function playing(){return !recovering&&mode==='match'&&!localPause&&!peerPause&&shade.hidden}
function clearControls(){
 held={};pulses={};stickX=stickZ=0;setAim(0);aimStart=null;remote=STILL();$('stick').firstChild.style.transform='';document.querySelectorAll('#touch button').forEach(el=>el.classList.remove('active'));
}
function setAim(n){aim=n;$('touch').style.setProperty('--aim',n+'rad')}
// span is the drag for the widest shot. Its first fifth does nothing, so a shaky thumb keeps the simple shot.
function startAim(e,span){setAim(0);aimStart={id:e.pointerId,x:e.clientX,span}}
document.addEventListener('pointermove',e=>{
 if(e.pointerId!==aimStart?.id||!held.bow)return;
 const drag=(e.clientX-aimStart.x)/aimStart.span;
 setAim(Math.sign(drag)*maxAim*clamp((Math.abs(drag)-.2)/.8,0,1))
});
function button(id,on){
 if(on&&playing()){
   if(!held[id]){
     pulses[id]=true;countPress(id);
     // Capture the overlap, even if both inputs are released before the next network tick.
     if((id==='guard'&&held.dash)||(id==='dash'&&held.guard)){
       pulses.breaker=true;countPress('breaker');
       const p=state.players[me];
       if((link&&!link.host||teamMatch&&!teamMatch.host)&&canBreak(p)&&p.stunId)pulses.hitToken=p.stunId
     }
   }
   held[id]=true
 }
 else held[id]=false
}
// The host's time in the last picture this guest was shown. Nobody else needs it.
let shown;
function localInput(){
 const heldOr=(k)=>!!(held[k]||pulses[k]);
 const escape=!!pulses.breaker&&(state.players[me].action==='stun'||!!pulses.hitToken);
 const a={x:clamp(+heldOr('right')-heldOr('left')+stickX,-1,1),z:clamp(+heldOr('up')-heldOr('down')+stickZ,-1,1),
 swap:!!pulses.swap,aimAt:pulses.aimAt,skill:pulses.s0?0:pulses.s1?1:pulses.s2?2:-1,atk:!!pulses.atk,jump:!!pulses.jump,dash:!!pulses.dash&&!escape,breaker:!!pulses.breaker,hitToken:pulses.hitToken||0,bow:heldOr('bow'),guard:heldOr('guard'),guardTap:!!pulses.guard,aim,seen:shown};pulses={};return a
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
document.addEventListener('keydown',e=>{
 if(recovering)return;
 if(!shade.hidden&&e.key==='Tab'){
   const q=Array.from(panel.querySelectorAll('button:not(:disabled), textarea,select,input:not(:disabled)'));if(!q.length)return;
   let ix=q.indexOf(document.activeElement);if(e.shiftKey&&ix<=0){q.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&ix===q.length-1){q[0].focus();e.preventDefault()}return
 }
 if(e.key==='Escape'&&!e.repeat){if(!shade.hidden)cancelModal?.();else if(playing())pause();return}
 if(!playing()||e.altKey||e.ctrlKey||e.metaKey)return;
 if(trainingRun&&e.code==='KeyH'&&!e.repeat){openDamageLog();return}
 if(trainingRun&&e.code==='KeyT'&&!e.repeat){startTraining(trainingRun.instant,trainingRun.habit);return}
 if(teamMatch&&['KeyT','Tab'].includes(e.code)){e.preventDefault();if(!e.repeat)switchTarget();return}
 if(e.code==='KeyM'&&!e.repeat)toggleSound();
 if(mapKeys[e.code]){e.preventDefault();if(!e.repeat)button(mapKeys[e.code],true)}
});
document.addEventListener('keyup',e=>{if(mapKeys[e.code])button(mapKeys[e.code],false)});
window.addEventListener('blur',clearControls);
// Back, refresh or a swipe from the screen edge would end the match for everyone.
window.addEventListener('beforeunload',event=>{if(mode==='match'&&!coach){event.preventDefault();event.returnValue=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearControls();if(playing())pause()}});
game.oncontextmenu=e=>e.preventDefault();
const mouse=['atk','guard','bow'];
$('arena').addEventListener('pointerdown',e=>{if(playing()&&e.pointerType==='mouse'&&mouse[e.button]){e.preventDefault();if(mouse[e.button]==='bow')startAim(e,180);button(mouse[e.button],true)}});
window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&mouse[e.button])button(mouse[e.button],false)});
const dodgeMeter='<div class="dodgeMeter" role="meter" aria-label="Dodge charges" aria-valuemin="0" aria-valuemax="'+DODGE.max+'">'+'<u></u>'.repeat(DODGE.max)+'</div>';
function paintDodge(meter,p){
 const n=p.dodgeCharges;
 meter.hidden=n===undefined;
 if(meter.hidden)return;
 if(meter.getAttribute('aria-valuenow')!==String(n)){
   meter.setAttribute('aria-valuenow',n);
   for(let i=0;i<DODGE.max;i++){
     meter.children[i].className=i<n?'stocked':i===n?'filling':''
   }
 }
 if(meter.dataset.ticks!==String(p.dodgeRecharge)){
   meter.dataset.ticks=p.dodgeRecharge;
   meter.parentElement.style.setProperty('--refill',(1-p.dodgeRecharge/DODGE.recharge)*100+'%')
 }
}
for(const [id,sym,txt] of [['atk','sword','Strike'],['bow','bow','Bow'],['guard','guard','Guard'],['dash','dash','Dodge'],['jump','jump','Jump']]){
 const b=document.createElement('button');b.innerHTML=icon(sym)+txt;
 if(id==='dash'){
   b.id='dodgeButton';
   b.insertAdjacentHTML('beforeend',dodgeMeter)
 }
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(id==='bow')startAim(e,90);button(id,true);b.classList.add('active')};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{button(id,false);b.classList.remove('active')};
 document.querySelector('.touchkeys').append(b)
}
const stick=$('stick');let stickID=null;
// These controls act on pointerdown. Cancel only their synthetic touch taps
// so rapid strikes neither zoom the page nor click through to the results.
game.addEventListener('touchstart',e=>{
 if(playing()&&e.target.closest('#touch,#specials,#arena'))e.preventDefault()
},{passive:false});
game.addEventListener('dblclick',e=>e.preventDefault());
game.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
function stickMove(e){
 if(e.pointerId!==stickID)return;const r=stick.getBoundingClientRect();
 let a=(e.clientX-r.x-r.width/2)/(r.width*.36),b=(r.y+r.height/2-e.clientY)/(r.height*.36),l=Math.max(1,len(a,b));
 // Two digits keep a match record short and still name every direction to within a degree.
 stickX=Math.round(100*a/l)/100;stickZ=Math.round(100*b/l)/100;stick.firstChild.style.transform='translate('+stickX*80+'%,'+(-stickZ*80)+'%)'
}
stick.onpointerdown=e=>{stickID=e.pointerId;stick.setPointerCapture(stickID);stickMove(e)};
stick.onpointermove=stickMove;
stick.onlostpointercapture=()=>{stickX=stickZ=0;stickID=null;stick.firstChild.style.transform=''};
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
 if(replayRun||trainingRun)specialPause(replayRun||trainingRun);
 else if(!link&&!teamMatch)on('repeat',solo?(format==='survival'?()=>startSolo(format):continueRun):practice);
 on('quit',menu)
}
function pause(){
 if(!playing())return;
 if(ranked&&pauseLeft<=0&&!document.hidden){toast('You have used your 30 seconds of pause.');return}
 clearControls();localPause=true;if(teamMatch)syncPause();link?.send({k:'pause',v:true});pauseMenu()}
function resume(){lastIn=performance.now();localPause=false;if(teamMatch)syncPause();link?.send({k:'pause',v:false});pauseMenu()}
on('pauseGame',pause);
// Protocol 11 hosts before the rework send only a cooldown in seconds.
function validDodges(players){
 const legacy=players[0].dodgeCharges===undefined;
 const bounded=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 return players.every(p=>{
   const {dodgeCharges:n,dodgeRecharge:r,dodgeLockout:l,cd}=p;
   if(legacy)return n===undefined&&r===undefined&&l===undefined&&Number.isFinite(cd)&&cd>=0;
   return bounded(n,DODGE.max)&&bounded(r,DODGE.recharge)&&bounded(l,DODGE.lockout)&&
     (n===DODGE.max)===(r===0)&&cd===dodgeCooldown(p)
 })
}
function takeSnapshot(g){
 const count=teamMatch?4:2,seat=i=>Number.isInteger(i)&&i>=0&&i<count;
 if(!g||!Number.isInteger(g.round)||g.round<1||g.round>999||![-1,0,1].includes(g.winner)||!Array.isArray(g.players)||g.players.length!==count||!Array.isArray(g.arrows)||!Array.isArray(g.fx)||g.arrows.length>40||g.fx.length>24||!Array.isArray(g.score)||g.score.length!==2||g.score.some(x=>!Number.isInteger(x)||x<0||x>2))return;
 if(!['ready','fight','result','over'].includes(g.stage)||!['t','clock','round','count','winner'].every(k=>Number.isFinite(g[k]))||g.players.some((p,i)=>!p||p.i!==i||p.hero!==picks[i]||![0,1,2,3].includes(p.combo)||!Number.isFinite(p.chainTime)||!Array.isArray(p.cool)||p.cool.length!==3||!p.cool.every(Number.isFinite)||!Number.isFinite(p.rooted)||!Number.isFinite(p.boost)||p.boost<0||p.boost>4||!(p.afloat>=0&&p.afloat<=3)||(p.action==='skill'&&![0,1,2].includes(p.skill))||!Number.isFinite(p.breakCd)||!Number.isFinite(p.counter)||typeof p.hitStun!=='boolean'||typeof p.dodgeQueued!=='boolean'||(p.attackYaw!==null&&!Number.isFinite(p.attackYaw))||!['feint','recover','skill','idle','swing','guard','dash','jump','draw','shoot','stun','dead'].includes(p.action)||!['yaw','x','y','z','vy','hp','sp','hit','moveX','moveZ','phase','charge'].every(k=>Number.isFinite(p[k]))))return;
 if(!validDodges(g.players))return;
 if(g.players.some(p=>!Number.isFinite(p.reactTime)||![-1,1].includes(p.reactSide)||
    !['','hit','heavy','block','parry','deflect','rebound'].includes(p.react)))return;
 if(g.players.some(p=>p.stunId!==undefined&&(!Number.isSafeInteger(p.stunId)||p.stunId<0)))return;
 if(!Array.isArray(g.traps)||g.traps.length>16||g.traps.some(t=>!t||['late','wave','tide','held','fire','camp'].some(k=>t[k]!==undefined&&typeof t[k]!=='boolean')||!seat(t.i)||!['x','z','age','life',...t.wave?['dx','dz']:[]].every(k=>Number.isFinite(t[k]))))return;
 if(g.arrows.some(b=>!b||!seat(b.i)||!['x','y','z','vx','vy','vz'].every(k=>Number.isFinite(b[k])))||g.fx.some(f=>!f||f.hero!==g.players[f.i]?.hero||!seat(f.i)||!Number.isFinite(f.at)||!Number.isFinite(f.id)||!Number.isFinite(f.amount)||!['x','y','z'].every(k=>Number.isFinite(f[k]))))return;
 if(g.fx.some(f=>f.type==='trace'&&(!Number.isFinite(f.attackYaw)||!Number.isFinite(f.reach)||
    f.reach<=0||f.reach>5||!Number.isFinite(f.cone)||f.cone<0||f.cone>180||
    ![0,1,2].includes(f.part)||!['hit','heavy','block','parry','miss'].includes(f.outcome))))return;
 if(g.players.some((p,i)=>!seat(p.target)||Math.floor(p.target/(count/2))===Math.floor(i/(count/2))||
   !Array.isArray(p.uses)||p.uses.length!==3||p.uses.some(n=>!Number.isSafeInteger(n)||n<0||n>9999)))return;
 if(g.fx.some(f=>f.type==='ice'&&!seat(f.source)))return;
 // The winner portrait is always built locally from the validated score.
 delete g.celebration;
 for(const p of g.players)p.build=(teamMatch?teamMatch.builds:duelBuilds)[p.i];
 previous=buffer&&buffer.round===g.round?buffer:null;
 stableDelta=previous?clamp(g.t-previous.t,.016,.1):.04;
 // Keep the weapon, recoil, HUD and sound on one contact frame, even when
 // interpolating two snapshots. Never defer defensive input to the next frame.
 blend=g.fx.some(f=>f.id>lastFX&&['trace','cut','hit','block','parry','reflect','perfect','breaker','undo','deadline','crown','splash','riptide','afloat','kindle','burn','douse','warm','touch','called','stuck','encore','paid','stamp'].includes(f.type))?1:0;
 buffer=g;state=g
}
function receive(m){
 if(!m||typeof m!=='object'||!link)return;
 if(m.k==='bye'){trouble('Your rival left the duel. You can create a fresh invitation to play again.');return}
 if(m.k==='ready'&&(mode==='lobby'||mode==='over')){agree(m);return}
 if(m.k==='start'&&m.n===nextGame&&!link.host&&localReady&&peerReady&&(mode==='lobby'||mode==='over')){
   if(!Array.isArray(m.pair)||m.pair.length!==2||!picks.every((v,i)=>v===m.pair[i])||
      !isRoute(m.route,format,homeArena,guestArena,nextGame)){trouble('Match settings do not agree. Create a new invitation.');return}
   route=m.route;start(me);return
 }
 if(mode!=='match')return;
 const now=performance.now();lastIn=now;
 measureRoute(1-me,m);
 if(m.k==='ping')link.send({k:'pong',v:m.v});
 if(m.k==='pong'&&m.v===pingAt)ping=Math.round(now-m.v);
 if(m.k==='pause'&&typeof m.v==='boolean'&&peerPause!==m.v){peerPause=m.v;clearControls();pauseMenu()}
 if(m.k==='ctrl'&&link.host&&m.a&&typeof m.a==='object')readInput(remote,m.a);
 if(m.k==='world'&&!link.host){takeSnapshot(m.g);if(state.stage==='over')finish()}
}
function interp(dt){
 if(!previous||!buffer)return state;
 blend=Math.min(1,blend+dt/stableDelta);
 let f=blend;
 return {...buffer,t:previous.t+(buffer.t-previous.t)*f,players:buffer.players.map((b,i)=>{
   const a=previous.players[i],q={...b};
   for(let k of ['x','y','z'])q[k]=a[k]+(b[k]-a[k])*f;
   q.yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*f;
   if(a.action===b.action&&a.skill===b.skill&&a.combo===b.combo)q.phase=a.phase+(b.phase-a.phase)*f;
   // Your own aim follows the finger, not the host's answer.
   if(i===me&&b.action==='draw'&&held.bow)q.attackYaw=aim?q.yaw-aim:null;
   return q
 })}
}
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
function start(i){
 closeRecord('left');
 heldPose=null;shown=undefined;
 cancelAnimationFrame(frameId);mode='match';me=i;localPause=peerPause=localReady=peerReady=false;
 hideVictory();
 clearControls();hideModal();home.hidden=$('tools').hidden=true;game.hidden=false;$('notice').hidden=true;game.classList.toggle('watching',!!replayRun);
 resetLatency();openTally();
 // Everyone in this match shows up in their own look. Computer players borrow yours.
 const theirs=teamMatch?teamLooks:[];if(link)theirs[1-me]=rivalLook;
 const look=[];picks.forEach((hero,seat)=>look[hero]=seat!==me&&theirs[seat]||myLook(hero));
 const same=!teamMatch&&picks[0]===picks[1];if(same)look[picks[me]]=myLook(picks[me]);
 dressUp(look);world.double?.(...same?[1-me,picks[me],rivalLook]:[]);
 if(ranked){rankedNews='';stopPauseClock();pauseLeft=pauseTotal}
 $('arena').focus({preventScroll:true});
 const builds=teamMatch?teamMatch.builds:link?duelBuilds:[careerBuild(picks[0])];
 if(solo||link||teamMatch||coach)trainingRun=replayRun=null;
 recorder=!(coach||teamMatch||trainingRun||replayRun||link&&!link.host)?recordFight(picks,builds,me):null;
 const watch=watchFightFor(recorder);
 sim=replayRun||trainingRun||(coach?coach.run:solo?solo.begin(builds[0],watch):createDuel(picks,builds,watch));recorder?.begin(sim.g);setupSpecials(picks[me]);$('chain').hidden=true;$('chain').style.setProperty('--tone',tones[picks[me]]);$('burst').textContent='';state=sim.g;previous=buffer=null;
 openRecord(builds);
 acc=0;lastOut=lastFX=lastRound=0;lastIn=lastFrame=performance.now();pingAt=0;
 $('touch').classList.remove('canEscape');$('feedback').innerHTML='';$('announcer').innerHTML='';$('announcer').dataset.prev='';
 showTeamBoard();
 $('locationName').hidden=!!trainingRun;
 if(!trainingRun)faceOff();
 if(!teamMatch)for(const [id,k] of [['mine',me],['theirs',1-me]]){
   $(id).className='bar';$(id).style.setProperty('--tone',same&&k!==me?'#ff8a78':tones[picks[k]]);
   $(id).innerHTML='<div class="names"><b'+(faceName(k).length>8?' class="long"':'')+'>'+faceName(k)+'</b><small>'+(replayRun?'':me===k?'YOU':link?'RIVAL':'CPU')+'</small><span></span><i></i><i></i></div><div class="life"><b></b></div><div class="stamina"><b></b></div>'+dodgeMeter
 }
 if(trainingRun)trainingMeter();
 frameId=requestAnimationFrame(frame)
 reportDuel(true);
 // A ready player may have switched tabs before the other player accepted.
 if((link||teamMatch?.send)&&document.hidden)pause()
}
// Seconds of the celebration whose sounds have already played
let cheered=-1;
function finish(){
 if(mode!=='match')return;reportDuel(true);mode='over';
 // The relay compares what both browsers saw before it changes a rating.
 if(ranked&&link&&!link.host)link.relay({k:'result',n:nextGame,score:state.score});
 if(link)nextGame++;clearControls();
 const party=!$('victoryStage').hidden;hideVictory();
 stopScore();
 if(party)curtainCall(currentVenue());
 if(replayRun){replayOver();return}
 recordFrame(performance.now());closeRecord('done');
 if(testing&&recorder)lastFight=recorder.save(state);
 const won=state.winner===(teamMatch?me>>1:me),decided=!coach&&state.winner!==-1,changed=rulesNote();
 rewards=!decided?'':changed||earnCareer(picks[me],won,state.players[me].uses)+countMatch(won);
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
 if(link&&now-pingAt>1800){pingAt=now;link.send({k:'ping',v:now})}
 if((localPause||peerPause)&&(teamMatch||now-lastIn<20000)){frameId=requestAnimationFrame(frame);return}
 if(!link&&localPause){frameId=requestAnimationFrame(frame);return}
 if(link&&now-lastIn>20000){trouble('The connection stopped responding. Create a fresh match link to reconnect.');return}
 if(teamMatch){
   if(!teamStep(now,dt)){if(mode==='match')frameId=requestAnimationFrame(frame);return}
 }else if(link&&!link.host){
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
   world.draw(scene,me,still?0:dt,false,null,venue)
 }else{
   if(state.stage!=='over')hideVictory();
   cheered=-1;
   world.draw(pose,me,dt,state.round!==lastRound,null,venue);hud()
 }
 lastRound=state.round;
 reportDuel();
 scoreMusic(venue);
 if(coach&&updateCoach(now))return;
 if(state.stage==='over'){finish();return}
 frameId=requestAnimationFrame(frame)
}
function label(el,v){if(el.textContent!==String(v))el.textContent=v}
function hud(){
 const g=state,p=g.players[me],o=g.players[p.target??1-me];
 const round=trainingRun?'Dummy':solo?(format==='tour'?'Stop '+(solo.wins+1)+'/5':'Wave '+(solo.wins+1)):'Round '+g.round;
 label($('locationName'),venues[currentVenue()].country+' · '+venues[currentVenue()].name);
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
