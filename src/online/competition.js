// A gallery has no seat. Leaving the dialog tears down its read-only socket and render loop.
function watchDuel(code){
 if(!ensureWorld())return;
 modal('Live duel','<div id="gallery"><div id="watchStage"></div><div id="watchScore" role="status">Joining the gallery…</div>'+
  '<div class="cupActions" id="viewSeats"></div><p class="sub">Choose a fighter to change the camera.</p></div>',()=>browseDuels(true));
 panel.classList.add('dojo');
 $('watchStage').append($('arena'));
 const socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel?watch='+code+'&version='+networkVersion);
 const d=demo={animation:0,leave:()=>{socket.close();world.double?.();dressUp()}};
 let latest=null,seat=0,previous=0,reset=true,round=0;
 const seats=$('viewSeats'),score=$('watchScore');
 function draw(now){
   if(d!==demo||!latest)return;
   const {g,paused,venue}=latest;
   world.draw(g,seat,paused?0:Math.min(.1,(now-previous)/1000),reset||g.round!==round,null,venue,latest.viewers??0);
   reset=false;previous=now;round=g.round;
   d.animation=requestAnimationFrame(draw)
 }
 socket.onmessage=e=>{
   if(d!==demo)return;
   const packet=JSON.parse(e.data),g=packet.g;
   if(!g||!Array.isArray(g.players))return;
   if(!latest){
     if(g.players[0].hero===g.players[1].hero)world.double?.(1,g.players[1].hero,{});
     g.players.forEach((_,i)=>{
       const b=document.createElement('button');b.className='second';
       b.setAttribute('aria-pressed',String(i===seat));
       b.onclick=()=>{seat=i;reset=true;for(const btn of seats.children)btn.setAttribute('aria-pressed',String(btn===b))};
       seats.append(b)
     });
     d.animation=requestAnimationFrame(draw)
   }
   packet.viewers=viewerCount(packet.viewers);
   latest=packet;
   const audience=packet.viewers===null||g.stage==='over'?'':' · '+packet.viewers+' watching';
   label(score,(packet.paused?'Paused · waiting for players':g.stage==='over'?'Final':g.tour?'Stop '+(g.stop+1)+'/5':'Round '+g.round)+'   ·   '+g.score.join(' – ')+audience);
   g.players.forEach((p,i)=>label(seats.children[i],roster[p.hero].name+' · '+Math.ceil(p.hp)+' HP'))
 };
 socket.onclose=()=>{
   if(d!==demo)return;
   cancelAnimationFrame(d.animation);
   if(!latest)label(score,'Gallery full or match unavailable. Return to Live stats to try again.');
   else if(latest.g.stage!=='over')label(score,'Broadcast ended · '+latest.g.score.join(' – '))
 }
}

// All names, cup titles and share links enter the page through textContent or value.
async function cupRequest(op,body={}){
 const reply=await fetch('/duel?competition=1',{method:'POST',credentials:'same-origin',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...body})});
 if(!reply.ok)throw new Error(({401:'Sign in again to play.',404:'That cup could not be found.',
  409:'The draw has changed, or the cup is not ready. Refresh the table.',429:'Please wait a moment and refresh.'})[reply.status]||'Check the details and try again.');
 return reply.json()
}
function cupError(box,e){
 if(box.isConnected)label(box,e instanceof TypeError?'Could not reach the game. Check your connection.':e.message)
}
function cupRow(parent,...cols){
 const line=document.createElement('div');line.className='cupRow';
 for(const col of cols){
   const span=document.createElement('span');span.textContent=col;line.append(span)
 }
 parent.append(line);return line
}
function cupButton(parent,text,go){
 const button=document.createElement('button');button.className='second';button.textContent=text;
 button.onclick=go;parent.append(button);return button
}
function cupLink(code){return location.origin+location.pathname+'#cup='+code}
function cupMenu(){
 modal('Invite cups','<div id="cupPage"><p>4–16 players · Three pairing rounds, then best-of-three finals. With eight or more players, the top four play semifinals.</p>'+
  '<label for="cupName">Cup name</label><input id="cupName" maxlength="40" placeholder="Friday night duel">'+
  '<label for="cupAt">Earliest start (optional, local time)</label><input id="cupAt" type="datetime-local">'+
  action('makeCup','Create invite link')+'<div id="cupNote" role="status"></div><h3>My cups</h3><div id="cupList"></div></div>',()=>rankedMenu());
 const box=$('cupNote'),list=$('cupList');
 on('makeCup',async()=>{
   const title=$('cupName').value.trim(),at=$('cupAt').value;
   if(title.length<2){label(box,'Use at least two characters for the name.');return}
   const button=$('makeCup');button.disabled=true;
   try{
     const data=await cupRequest('create',{title,at:at?Math.round(new Date(at).getTime()/1000):0});
     if(box.isConnected)openCup(data.code)
   }catch(e){button.disabled=false;cupError(box,e)}
 });
 cupRequest('mine').then(({cups})=>{
   if(!cups.length)label(list,'Cups you create or join will appear here.');
   for(const c of cups)cupButton(list,c.title+' · '+c.phase,()=>openCup(c.code))
 }).catch(e=>cupError(box,e))
}
function openCup(code){
 modal('Cup table','<div id="cupPage"><h3 id="cupTitle"></h3><p id="cupPhase"></p><div id="cupNext"></div>'+
  '<div id="cupNote" role="status">Loading pairings…</div><div class="cupActions">'+action('inviteCup','Copy link',true)+action('reloadCup','Refresh',true)+'</div>'+
  '<input id="cupURL" readonly aria-label="Cup invitation" hidden><div id="cupTable"></div>'+
  '<h3>Draw & results</h3><div id="cupDraw"></div><p class="sub">Ranked rules. Check in within three minutes of your pairing. Group ties use opponents’ wins, head-to-head wins and entry rating, in that order.</p></div>',cupMenu);
 const box=$('cupNote'),next=$('cupNext'),draw=$('cupDraw'),table=$('cupTable'),url=$('cupURL');
 let timer,seq=0;
 url.value=cupLink(code);
 on('inviteCup',async()=>{
   try{await navigator.clipboard.writeText(url.value);label(box,'Invitation copied.')}
   catch{url.hidden=false;url.select();label(box,'Copy the selected link.')}
 });
 on('reloadCup',()=>update());
 async function update(op='view'){
   if(!box.isConnected)return;
   clearTimeout(timer);const stamp=++seq;
   try{
     const c=await cupRequest(op,{code});
     if(!box.isConnected||stamp!==seq)return;
     label(box,'');label($('cupTitle'),c.title);
     label($('cupPhase'),c.champion?'Champion · '+c.champion:c.phase+' · '+c.table.length+' players'+
       (c.phase==='Open'&&c.at?' · '+new Date(c.at*1000).toLocaleString():''));
     next.replaceChildren();table.replaceChildren();draw.replaceChildren();
     if(c.phase==='Open'){
       if(!c.member)cupButton(next,'Join this cup',()=>update('join')).disabled=c.table.length>=16;
       else if(c.owner)cupButton(next,'Start cup',()=>update('start')).disabled=c.table.length<4||c.at>c.now;
       else label(next,'You’re in. Waiting for the organizer to start.')
     }
     const game=c.games.find(g=>g.fixture);
     if(game){
       const rival=game.names.find(n=>n!==playerAccount.name);
       const left=Math.max(0,game.deadline-c.now);
       cupButton(next,'Check in vs '+rival+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),()=>enterCup(game.fixture))
     }else if(c.phase!=='Open'&&c.phase!=='Complete'&&c.member)label(next,'No duel pending. The draw updates automatically.');
     cupRow(table,'Group table','Wins','Rivals’ wins');
     for(const [i,p] of c.table.entries())cupRow(table,(i+1)+'  '+p.name,p.wins,p.strength);
     for(const g of [...c.games,...c.past.slice().reverse()]){
       const names=g.names.filter(Boolean).join(' vs ');
       cupRow(draw,g.phase,names,g.reason==='bye'?'Bye':g.reason==='absent'?(g.winner||'No show'):g.score.join(' – ')+(g.winner?' · '+g.winner:''))
     }
     if(!draw.children.length)label(draw,'Pairings will appear here once the cup starts.');
     if(c.phase!=='Complete')timer=setTimeout(()=>update(),6000)
   }catch(e){cupError(box,e)}
 }
 update()
}
function cupReturn(fixture){menu();openCup(fixture.slice(0,12))}
function cupWaiting(fixture){
 modal('Cup duel','<p id="cupWait" role="status">Checked in. Waiting for your opponent…</p>'+action('returnCup','Back to cup',true),()=>cupReturn(fixture));
 on('returnCup',()=>cupReturn(fixture));
 const box=$('cupWait');
 async function refresh(){
   if(!box.isConnected)return;
   try{
     const info=await cupRequest('view',{code:fixture.slice(0,12)});
     if(!box.isConnected)return;
     if(!info.games.some(g=>g.fixture===fixture)){cupReturn(fixture);return}
   }catch(e){cupError(box,e)}
   setTimeout(refresh,5000)
 }
 setTimeout(refresh,5000)
}
function enterCup(fixture){
 cupWaiting(fixture);
 const box=$('cupWait');
 async function request(){
   if(!box.isConnected)return;
   try{
     const info=await cupRequest('fight',{fixture,code:fixture.slice(0,12)});
     if(!box.isConnected)return;
     if(!info.host&&!info.key){setTimeout(request,3000);return}
     ranked=true;format='classic';upgraded=false;guestArena=(homeArena+1)%venues.length;
     pair(info.host,info.key,false,fixture)
   }catch(e){cupError(box,e)}
 }
 request()
}
function cupFinished(fixture){
 if($('rival'))$('rival').hidden=true;
 if($('leave')){label($('leave'),'Cup table');$('leave').onclick=()=>cupReturn(fixture)}
}
async function openSeasons(){
 modal('Seasons','<div id="cupPage"><p id="seasonNow" role="status">Checking the season…</p><div id="archives"></div></div>',()=>rankedMenu());
 const box=$('seasonNow'),archives=$('archives');
 if(!canSync()){label(box,'Season standings are available in the hosted game.');return}
 try{
   const s=await cupRequest('seasons');
   if(!box.isConnected)return;
   const date=t=>new Date(t*1000).toLocaleDateString('en',{timeZone:'UTC',month:'short',year:'numeric',day:'numeric'});
   label(box,s.active?'Current season · '+date(s.start)+' – '+date(s.end)+' UTC':'Trial ladder · The first competitive season has not started.');
   for(const a of s.archives){
     const heading=document.createElement('h3');heading.textContent=date(a.start)+' – '+date(a.end);archives.append(heading);
     if(!a.players.length)cupRow(archives,'No placed players');
     for(const [i,p] of a.players.entries())cupRow(archives,(['Gold','Silver','Bronze'][i]||String(i+1))+' · '+p.name,p.wins+' W / '+p.losses+' L',p.rating)
   }
 }catch(e){cupError(box,e)}
}
