// The directory is fetched only while the player is looking at it. Invitation
// keys, seat tickets, profiles and fighter names are never sent to it.
let directoryVisit=null;
function closeDirectory(){
 const v=directoryVisit;
 directoryVisit=null;
 if(!v)return;
 clearInterval(v.timer);v.controller?.abort();
 document.removeEventListener('visibilitychange',v.visible)
}
function privacyChoice(prefix){
 return '<div id="'+prefix+'Privacy" class="roomPrivacy"><label><input id="'+prefix+'Private" type="checkbox"> Private match</label>'+
   '<span id="'+prefix+'Visibility"></span>'+
   (statsChoice==='off'?'':'<span class="statsHint">It is still recorded, so that the developers can find errors.</span>')+'</div>'
}
function bindPrivacy(prefix,button,privateLabel){
 const box=$(prefix+'Private');
 box.onchange=()=>{
   label($(prefix+'Visibility'),box.checked?'Invite by link only. Excluded from public stats.':
     'Anyone can join. Live score and latency are public.');
   label($(button),box.checked?privateLabel:'Host public match')
 };
 box.onchange()
}

function browseDuels(live=false,notice=''){
 modal('Duel lobby','<div id="duelDirectory">'+
   '<div class="lobbyBar"><div class="switch"><button id="openTab" aria-controls="openDuels">Open matches <b>–</b></button>'+
   '<button id="liveTab" aria-controls="lobbyStats">Live stats <b>–</b></button></div>'+
   '<button id="browseRefresh" aria-label="Refresh matches" title="Refresh">'+
   '<svg viewBox="0 0 32 32"><path d="M27 14A11 11 0 1 0 25 22M27 5v9h-9"/></svg></button></div>'+
   '<div id="lobbyNotice" role="alert" hidden></div><div id="openDuels"></div>'+
   '<div id="lobbyStats" hidden><div id="liveDuels"></div><div id="matchHistory"></div>'+
   '<div class="lobbyFootnote">Public matches only. Scores and median round-trip delay come from the host. Daily totals contain no player details.</div><div id="fighterTotals"></div></div>'+
   '<div id="lobbyStatus" role="status">Looking for matches…</div>'+
   '<div class="lobbyActions">'+action('postDuel','Host 1v1')+action('postTeam','Host 2v2',true)+action('openRanked','Ranked',true)+
   '<button id="joinbtn">'+icon('join')+'Private link</button></div></div>',menu);
 const visit=directoryVisit={};
 if(notice){$('lobbyNotice').hidden=false;label($('lobbyNotice'),notice)}
 function tab(stats){
   for(const [id,b] of [['openTab',!stats],['liveTab',stats]])$(id).setAttribute('aria-pressed',String(b));
   $('openDuels').hidden=stats;$('lobbyStats').hidden=!stats;
   if(stats)fighterStats(visit)
 }
 tab(live);
 on('openTab',()=>tab(false));on('liveTab',()=>tab(true));
 on('postDuel',hostMenu);
 on('postTeam',()=>{teamMenu();$('teamPvP')?.click()});
 on('openRanked',()=>rankedMenu());
 on('joinbtn',()=>joinMenu());
 function enter(room){
   if(visit!==directoryVisit)return;
   if(room.mode==='team')teamLobby.joinPublic(room.id);
   else if(room.ranked===true)rankedGate(()=>{ranked=true;pair(false,room.id,true)});
   else pair(false,room.id,true)
 }
 // Rebuild the list only when a room has changed. A refresh must not move the
 // selected Join button to a different room mid-click.
 function display(data){
   const valid=r=>['classic','tour','team'].includes(r?.mode)&&validVenue(r.venue)&&
     [2,4].includes(r.count)&&typeof r.upgraded==='boolean';
   const open=data.waiting.filter(r=>valid(r)&&Number.isInteger(r.filled)&&r.filled>0&&r.filled<r.count&&
     typeof r.id==='string'&&/^[A-Za-z0-9_-]{22}$/.test(r.id));
   const live=data.live.filter(r=>valid(r)&&Array.isArray(r.score)&&r.score.length===2&&
     r.score.every(v=>Number.isInteger(v)&&v>=0&&v<=2)&&Number.isInteger(r.round)&&r.round>0);
   label($('openTab').querySelector('b'),open.length);label($('liveTab').querySelector('b'),live.length);
   for(const [rows,id,playing] of [[open,'openDuels',false],[live,'liveDuels',true]]){
     const mark=JSON.stringify(rows);
     if(visit[id]===mark)continue;
     visit[id]=mark;
     const list=$(id),focus=document.activeElement?.dataset.room;
     list.replaceChildren();
     if(!rows.length){
       list.innerHTML=playing?'<div class="quietLobby">No public duels in progress</div>':
         '<div class="quietLobby">'+icon('swords')+'<strong>No open matches</strong><span>Host a duel below. Other players can join you here.</span></div>'
     }
     for(const r of rows){
       const row=document.createElement('div'),arena=venues[r.venue];
       const kind=r.mode==='team'?(r.count===2?'Co-op vs AI':'Team Duel'):(r.mode==='tour'?'World Tour':'Classic Duel');
       row.className=playing?'liveRoom':'openRoom';
       row.innerHTML='<div class="venueStamp"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+arena.glyph+'"/></svg></div>'+
         '<div class="roomInfo"><strong>'+kind+' <small>'+(r.mode==='team'?'2v2':'1v1')+'</small>'+(r.ranked===true?'<small class="pointsMark">Ranked</small>':'')+'</strong>'+
         '<span>'+arena.country+' · '+arena.name+'</span><small>'+(r.upgraded?'Full upgrades':'Balanced')+'</small></div>';
       if(playing){
         const ping=Number.isInteger(r.latency)&&r.latency>=0?r.latency+' ms':'Measuring';
         const score=r.mode==='team'?'<span class="blueScore">'+r.score[0]+'</span> – <span class="redScore">'+r.score[1]+'</span>':r.score.join(' – ');
         row.innerHTML+='<div class="liveScore"><small>'+(r.paused?'Paused':'Round '+r.round)+'</small><b>'+score+'</b></div>'+
           '<span class="roomDelay">'+ping+'</span>'
         if(r.mode==='team')row.querySelector('.liveScore b').setAttribute('aria-label','Blue '+r.score[0]+', Red '+r.score[1])
       }else{
         row.innerHTML+='<span class="roomSeats">'+r.filled+' / '+r.count+'<small>players</small></span><button class="joinRoom">Join</button>';
         const button=row.querySelector('button');button.dataset.room=r.id;
         button.setAttribute('aria-label','Join '+kind+' in '+arena.country);
         button.onclick=()=>enter(r)
       }
       list.append(row);
       if(!playing&&r.id===focus)row.querySelector('button').focus({preventScroll:true})
     }
   }
   const key=JSON.stringify(data.days);
   if(key!==visit.dates){
     visit.dates=key;
     const days=data.days.slice(0,7).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&
       [d.started,d.completed].every(n=>Number.isSafeInteger(n)&&n>=0));
     const high=Math.max(1,...days.flatMap(d=>[d.started,d.completed]));
     $('matchHistory').innerHTML='<div class="dailyHeading"><strong>Last 7 days <small>UTC</small></strong>'+
       '<span>Started</span><span>Finished</span></div>'+days.map((d,i)=>{
       const date=new Date(d.date+'T00:00:00Z');
       const title=i===0?'Today':date.toLocaleDateString('en',{month:'short',day:'numeric',timeZone:'UTC'});
       return '<div class="dailyRow"><time datetime="'+d.date+'">'+title+'</time>'+[d.started,d.completed].map(n=>
         '<span><i style="--fill:'+100*n/high+'%"></i>'+n+'</span>').join('')+'</div>'
     }).join('')
   }
 }
 async function refresh(){
   if(visit!==directoryVisit||visit.controller||document.hidden)return;
   if(!['https:','http:'].includes(location.protocol)){
     label($('lobbyStatus'),'Open the hosted game to join online matches. Solo modes work offline.');return
   }
   const ctl=visit.controller=new AbortController(),timeout=setTimeout(()=>ctl.abort(),7000);
   $('browseRefresh').disabled=true;
   try{
     const response=await fetch('/duel?matches=1',{method:'POST',credentials:'omit',cache:'no-store',
       headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'browse',version:networkVersion}),signal:ctl.signal});
     if(!response.ok)throw Error(response.status===409?'version':'unavailable');
     const data=await response.json();
     if(directoryVisit!==visit)return;
     display(data);
     label($('lobbyStatus'),'Updates every 5 seconds')
   }catch(error){
     if(directoryVisit!==visit)return;
     for(const id of ['openDuels','liveDuels','matchHistory'])$(id).replaceChildren();
     visit.openDuels=visit.liveDuels=visit.dates=null;
     for(const id of ['openTab','liveTab'])label($(id).querySelector('b'),'–');
     label($('lobbyStatus'),error.message==='version'?'New version available. Reload the game to join.':'Lobby unavailable. Refresh to try again.')
   }finally{
     clearTimeout(timeout);visit.controller=null;
     if(visit===directoryVisit)$('browseRefresh').disabled=false
   }
 }
 on('browseRefresh',()=>{refresh();if(!$('lobbyStats').hidden)fighterStats(visit,true)});visit.visible=refresh;
 document.addEventListener('visibilitychange',refresh);
 visit.timer=setInterval(refresh,5000);refresh()
}

// One button to play. Join a public duel that waits, or post one for ten seconds, or fight the computer.
// It uses the public rooms. Private rooms and Team Duel stay out of it.
let quick=null,quickSeconds=10,quickPause=1400;
function endQuick(){
 if(!quick)return;
 clearTimeout(quick.timer);clearTimeout(quick.peek);clearInterval(quick.clock);quick.controller?.abort();quick=null
}
// Balanced 1v1 rooms with a free seat, either ranked or not. null if the lobby cannot be reached.
async function openDuelRooms(q,points=false){
 if(!['https:','http:'].includes(location.protocol))return null;
 const ctl=q.controller=new AbortController(),timeout=setTimeout(()=>ctl.abort(),4000);
 try{
   const response=await fetch('/duel?matches=1',{method:'POST',credentials:'omit',cache:'no-store',
     headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'browse',version:networkVersion}),signal:ctl.signal});
   if(!response.ok)return null;
   return (await response.json()).waiting.filter(r=>r?.mode==='classic'&&r.count===2&&r.filled===1&&r.upgraded===false&&(r.ranked===true)===points&&
     validVenue(r.venue)&&typeof r.id==='string'&&/^[A-Za-z0-9_-]{22}$/.test(r.id))
 }catch{return null}
 finally{clearTimeout(timeout);if(q.controller===ctl)q.controller=null}
}
// The room closes and a computer rival steps in. Such a fight is in no public list or count.
function quickBot(){
 menu();
 const q=quick={};
 modal('Play','<p id="quickNote" class="quickNote" role="status">Nobody online, playing the computer</p>',menu);
 q.timer=setTimeout(()=>{
   if(quick!==q)return;
   quick=null;hideModal();
   const others=roster.map((_,i)=>i).filter(i=>i!==preference),usual=sparring;
   sparring=others[Math.floor(Math.random()*others.length)];
   if(ensureWorld())startSolo('classic');
   sparring=usual
 },quickPause)
}
// Our room is listed. Count down, and look once more in case someone else posted at the same moment.
function quickWait(){
 const q=quick;
 if(q.clock)return;
 q.left=quickSeconds;
 const show=()=>label($('quickNote'),'Looking for a rival · '+q.left);
 modal('Play','<p id="quickNote" class="quickNote" role="status"></p><p class="sub">If nobody joins, you fight the computer.</p>',menu);show();
 q.clock=setInterval(()=>{
   if(quick!==q)return;
   if(--q.left>0){if($('quickNote'))show();return}
   clearInterval(q.clock);
   if(!link?.started)quickBot()
 },1000);
 q.peek=setTimeout(async()=>{
   const rooms=await openDuelRooms(q);
   if(quick!==q||link?.started||!rooms||rooms.length<2)return;
   // Two rooms wait for each other. Close ours and take a seat in the other.
   clearInterval(q.clock);q.clock=0;disconnect();
   const others=await openDuelRooms(q);
   if(quick!==q)return;
   if(others?.length)pair(false,others[0].id,true);else quickBot()
 },1500+2500*Math.random())
}
async function quickMatch(){
 endQuick();initSound();
 const q=quick={};
 modal('Play','<p id="quickNote" class="quickNote" role="status">Looking for a rival…</p>',menu);
 const rooms=await openDuelRooms(q);
 if(quick!==q)return;
 if(!rooms){quickBot();return}
 format='classic';upgraded=false;
 if(rooms.length){pair(false,rooms[0].id,true);return}
 guestArena=(homeArena+1)%venues.length;
 pair(true,null,true)
}

// All players see the same public data. Only the host reports it, over the
// existing relay connection. Never queue stats ahead of combat snapshots.
function reportDuel(force=false){
 const session=teamMatch||link;
 if(!session?.listed||!session.host||mode!=='match'||!state||recovering)return;
 const now=performance.now(),g=state;
 const changed=session.reportStage!==g.stage||session.reportRound!==g.round;
 if(!force&&!changed&&now-session.reportAt<2000)return;
 const data={k:'stats',matchNo:teamMatch?teamMatch.matchNo:nextGame,stage:g.stage,
   round:g.round,venue:currentVenue(),score:g.score.slice(),latency:duelLatency(),paused:!!(localPause||peerPause)};
 if(teamMatch?session.send(data):session.relay(data)){
   session.reportStage=g.stage;session.reportAt=now;session.reportRound=g.round
 }
}
