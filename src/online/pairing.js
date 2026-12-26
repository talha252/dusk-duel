// Pairing and confirmed fighter choices. Screen markup stays in main.js.
function pair(host,key,listed=false,fixture=null){
 solo=null;
 initSound();
 if(quick)modal('Play','<p id="quickNote" class="quickNote" role="status">Looking for a rival…</p>',menu);
 else modal(host?'Host duel':'Join duel','<p role="status">Connecting to the arena…</p>',menu);
 let peer;
 try{peer=link=new DuelLink(host,preference===1?1:0,key,listed,ranked,fixture)}
 catch{if(quick){quickBot();return}trouble('Connection unavailable. Open the game in a full browser and try again.');return}
 const waiting='Waiting for a friend · Expires in 15 minutes';
 peer.invited=url=>{
   if(quick?.practice===peer){quickWait(peer);return}
   if(peer!==link)return;
   if(fixture!=null){cupWaiting(fixture);return}
   if(quick){quick.practice=peer;link=null;startQuickPractice();if(quick)quickWait(peer);return}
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
   if(quick?.practice===peer)leaveQuickPractice(peer);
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
   if(quick?.practice===peer){retryQuick();return}
   if(peer!==link)return;
   if(quick&&!['match','over'].includes(mode))retryQuick();
   else if(listed&&!peer.started){const points=ranked;menu();if(points)rankedMenu(msg);else browseDuels(false,msg)}else trouble(msg)
 };
 // The room behind a link turned out to be ranked. Ask before anybody plays for points.
 peer.asked=()=>{if(peer===link){disconnect();rankedGate(()=>{ranked=true;pair(false,key,listed)},!listed)}};
 peer.scored=msg=>{if(peer===link)rankedResult(msg)};
 peer.message=msg=>{if(peer===link)receive(msg)}
}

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
 // A referee always runs the published rules.
 if(!link.host||link.judged)tune(testing&&!link.judged?m.values:null);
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

function checkReady(){
 const plan=versusRoute(format,homeArena,guestArena,nextGame);
 if(link.judged&&format==='tour')plan.length=5;
 if(localReady&&peerReady&&link.host){
   route=plan;
   if(link.judged&&link.awaiting===nextGame)return;
   if(link.send({k:'start',n:nextGame,pair:picks,route})){
     if(link.judged)link.awaiting=nextGame;
     else start(me)
   }
   else trouble('Could not start the duel. Please create a new invitation.');
   return
 }
 if($('rival')){
   $('plan').innerHTML=format==='tour'?(link.judged?'<div class="eyebrow">World Tour · First to five</div>'+routeBar(plan)+'<p class="sub">The next stop opens when either player takes a new lead in wins. Draws and catch-up wins repeat the stop.</p>':'<div class="eyebrow">World Tour · First to two</div>'+routeBar(plan.slice(0,3))):'<div class="eyebrow">Classic Duel</div>'+venueName(homeArena);
   if(ranked&&mode!=='over')$('pairNames').innerHTML='You play <b style="color:'+tones[picks[me]]+'">'+faceName(me)+'</b>. Your rival’s choice stays hidden until the duel starts.';
   else $('pairNames').innerHTML='You play <b style="color:'+tones[picks[me]]+'">'+faceName(me)+'</b> against <b style="color:'+tones[picks[1-me]]+'">'+faceName(1-me)+'</b>.';
   const rematch=mode==='over';
   $('rival').textContent=rematch?((Number(localReady)+Number(peerReady))+' / 2 ready · '+(peerReady?'Your rival wants a rematch.':'Same fighters and room.')):
     peerReady?'Your rival is ready.':'Waiting for your rival.';
   if(localReady)working($('ready'),rematch?'Rematch requested':'Ready')
 }
}
