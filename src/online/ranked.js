// Ranked duels. The relay keeps the results and calculates every rating, see deploy/ranked.py. This file only shows them.
let ranked=false,rivals=null,rankedNews='',seeking=null;
const settledAfter=10,pauseTotal=30000,consentKey='dusk.ranked.v1';
const ranks=[[1200,'Legend'],[1100,'Dusk'],[1000,'Blaze'],[900,'Flame'],[-Infinity,'Ember']];
const rankOf=rating=>ranks.find(([from])=>rating>=from)[1];
const knownName=name=>typeof name==='string'&&/^[A-Za-z0-9_-]{3,24}$/.test(name);
const signed=n=>(n>0?'+':n<0?'−':'±')+Math.abs(n);

function endRanked(){
 clearTimeout(seeking?.timer);seeking?.controller?.abort();seeking=null;
 ranked=false;rivals=null;rankedNews='';stopPauseClock()
}
// Everyone who plays for points has an account and has agreed that others see the name.
function rankedGate(go,invited=false){
 const intro=invited?'<p>Your friend invited you to a ranked duel.</p>':'';
 if(!canSync()){
   modal('Ranked','<p>Ranked duels need the hosted game. Solo modes work offline.</p>'+action('rankedBack','Back'),menu);
   on('rankedBack',menu);return
 }
 if(!playerAccount){
   modal('Ranked',intro+'<p>Ranked duels need an account, so that your rating stays with you.</p>'+action('rankedSignIn','Sign in or create account')+action('rankedBack','Back',true),menu);
   on('rankedSignIn',()=>openAccount(()=>playerAccount?rankedGate(go,invited):rankedMenu()));on('rankedBack',menu);return
 }
 if(stored(consentKey)===playerAccount.name){go();return}
 modal('Before your first ranked duel',intro+'<ul class="rankedRules"><li><b>Everyone can see</b> your player name, your rating and your ranked results.</li>'+
   '<li>Both players fight with base stats and may choose the same fighter.</li><li>If you leave a duel that has begun, you lose it.</li></ul>'+
   action('rankedAgree','Agree and continue')+action('rankedBack','Back',true),menu);
 on('rankedBack',menu);
 on('rankedAgree',()=>{try{localStorage.setItem(consentKey,JSON.stringify(playerAccount.name))}catch{}go()})
}
function rankedMenu(notice=''){
 modal('Ranked','<div id="rankedMenu"><div id="lobbyNotice" role="alert" hidden></div><div id="rankedSelf" class="rankedSelf" role="status"></div>'+
   action('rankedFind','Find a rival')+action('rankedInvite','Invite a friend',true)+action('rankedBoard','Leaderboard',true)+
   '<div class="cupActions">'+action('rankedCups','Invite cups',true)+action('rankedSeasons','Seasons',true)+'</div>'+
   '<details class="moveList"><summary>Rules</summary><ul class="rankedRules"><li>One Classic Duel, first to two rounds, with base stats. Both players may take the same fighter.</li>'+
   '<li>Everyone starts at 1000. Beating a stronger player gives more points.</li><li>After '+settledAfter+' duels you get a place on the leaderboard.</li>'+
   '<li>Five duels a day against the same rival count.</li><li>Leaving a duel loses it. So does pausing for more than '+pauseTotal/1000+' seconds in total.</li>'+
   '<li>'+ranks.map(([from,name])=>name+(from>0?' from '+from:'')).join(' · ')+'</li></ul></details></div>',menu);
 if(notice){$('lobbyNotice').hidden=false;label($('lobbyNotice'),notice)}
 on('rankedFind',()=>rankedGate(findRanked));
 on('rankedInvite',()=>rankedGate(()=>{ranked=true;format='classic';upgraded=false;guestArena=(homeArena+1)%venues.length;pair(true,null,false)}));
 on('rankedBoard',leaderboard);
 on('rankedCups',()=>rankedGate(cupMenu));
 on('rankedSeasons',openSeasons);
 const box=$('rankedSelf');
 if(!canSync()||!playerAccount){label(box,'Sign in to earn a rating.');return}
 const name=playerAccount.name;
 label(box,name);
 askStats({op:'ranked',name}).then(({player})=>{
   if($('rankedSelf')!==box)return;
   const rating=player?.rating??1000,played=player?player.wins+player.losses:0;
   box.innerHTML='<strong>'+rating+'</strong><span>'+rankOf(rating)+'</span><small>'+name+' · '+played+(played===1?' duel':' duels')+(played<settledAfter?' · New':'')+'</small>'
 }).catch(()=>{if($('rankedSelf')===box)label(box,'Ratings are unavailable right now.')})
}
// Join a ranked duel that waits, or post one. No computer steps in, and two rooms that wait for each other find together.
async function findRanked(){
 clearTimeout(seeking?.timer);
 const q=seeking={};initSound();
 modal('Ranked','<p class="quickNote" role="status">Looking for a rival…</p>',menu);
 const rooms=await openDuelRooms(q,true);
 if(seeking!==q)return;
 if(!rooms){menu();rankedMenu('Could not reach the lobby. Check your connection and try again.');return}
 ranked=true;format='classic';upgraded=false;guestArena=(homeArena+1)%venues.length;
 pair(!rooms.length,rooms[0]?.id??null,true)
}
function lookAgain(peer){
 const q=seeking;if(!q)return;
 clearTimeout(q.timer);
 q.timer=setTimeout(async()=>{
   const waiting=()=>seeking===q&&peer===link&&!peer.started;
   if(!waiting())return;
   const rooms=await openDuelRooms(q,true);
   if(!waiting())return;
   if(rooms?.length>1){disconnect();q.timer=setTimeout(()=>{if(seeking===q)findRanked()},400*Math.random()+200)}
   else lookAgain(peer)
 },2500+4000*Math.random())
}
const facePair=()=>{
 if(!ranked||!rivals)return '';
 const [mine,theirs]=link.host?rivals:[...rivals].reverse();
 return '<div class="rankedPair">'+[mine,theirs].map((p,i)=>'<div><small>'+(i?'Rival':'You')+'</small><b>'+p.name+'</b><span>'+p.rating+' · '+(p.duels<settledAfter?'New':rankOf(p.rating))+'</span></div>').join('<i>vs</i>')+'</div>'
};
const validRivals=list=>Array.isArray(list)&&list.length===2&&list.every(p=>knownName(p?.name)&&Number.isInteger(p.rating)&&Number.isInteger(p.duels))?list:null;
// The relay sends this once the duel is written down, also when the rival has left.
function rankedResult(m){
 if(!ranked||![m.before,m.after,m.duels].every(Number.isInteger)||typeof m.won!=='boolean')return;
 const gone=m.ended==='left',text=m.state==='disputed'?'The two games reported different results, so this duel does not count for now. The owner of the game decides.':
   m.state==='extra'?'You two have already played five ranked duels today. This one does not count.':
   (gone?m.won?'Your rival left. You win the duel. ':'You left or paused for too long, so you lose the duel. ':'')+
   (m.duels<settledAfter?m.duels+' of '+settledAfter+' duels until you join the leaderboard.':'');
 rankedNews='<div class="rankedNews" id="rankedNews" role="status">'+(m.state==='ok'?'<b class="'+(m.won?'up':'down')+'">'+signed(m.after-m.before)+'</b>':'')+
   '<strong>'+m.after+' · '+rankOf(m.after)+'</strong><p>'+text+'</p></div>';
 if(rivals)Object.assign(rivals[link?.host?0:1],{rating:m.after,duels:m.duels});
 if($('rankedNews'))$('rankedNews').outerHTML=rankedNews
}
const rankedStrip=()=>!ranked?'':rankedNews||'<div class="rankedNews" id="rankedNews" role="status"><p>Updating your rating…</p></div>';

// 30 seconds of pause per duel. The relay gives the duel to the rival after 40, so a hidden tab cannot hold it up either.
let pauseLeft=pauseTotal,pausedAt=0,pauseClock=0;
function stopPauseClock(){
 if(pausedAt)pauseLeft-=Date.now()-pausedAt;
 pausedAt=0;clearInterval(pauseClock);pauseClock=0
}
function runPauseClock(){
 if(!ranked||!localPause){stopPauseClock();return}
 pausedAt||=Date.now();clearInterval(pauseClock);
 $('resume').insertAdjacentHTML('beforebegin','<p id="pauseLeft" class="sub"></p>');$('quit').textContent='Leave and lose the duel';
 const tick=()=>{
   const left=Math.ceil((pauseLeft-(Date.now()-pausedAt))/1000);
   if($('pauseLeft'))label($('pauseLeft'),'The duel goes on in '+Math.max(0,left)+' s.');
   if(left<=0&&!document.hidden)resume()
 };
 pauseClock=setInterval(tick,250);tick()
}

const placeRow=(p,place)=>'<button class="placeRow" data-name="'+p.name+'"><i>'+place+'</i><b>'+p.name+'</b><span>'+rankOf(p.rating)+'<small>'+(roster[p.fighter]?.name||'')+'</small></span><span>'+p.wins+' – '+p.losses+'</span><strong>'+p.rating+'</strong></button>';
async function leaderboard(){
 modal('Leaderboard','<div id="leaderboard"><p class="quickNote" role="status">Loading…</p></div>'+action('rankedBack','Back',true),rankedMenu);
 on('rankedBack',()=>rankedMenu());
 const box=$('leaderboard'),data=canSync()&&await askStats({op:'ranking'}).catch(()=>null);
 if($('leaderboard')!==box)return;
 if(!data){box.innerHTML='<p>The leaderboard is unavailable right now.</p>';return}
 const fair=list=>(Array.isArray(list)?list:[]).filter(p=>knownName(p?.name)&&[p.rating,p.wins,p.losses].every(Number.isInteger));
 const placed=fair(data.players),fresh=fair(data.new);
 const season=Number.isSafeInteger(data.seasonEnd)?'Season ends '+new Date(data.seasonEnd*1000).toLocaleDateString('en',{timeZone:'UTC'})+' UTC.':'Trial season. Rules and fighters may still change.';
 box.innerHTML='<p class="sub">'+season+'</p>'+
   (placed.length?placed.map((p,i)=>placeRow(p,i+1)).join(''):'<p>Nobody has played '+settledAfter+' ranked duels yet. The first places are free.</p>')+
   (fresh.length?'<div class="eyebrow">New · fewer than '+settledAfter+' duels</div>'+fresh.map(p=>placeRow(p,'–')).join(''):'');
 box.querySelectorAll('.placeRow').forEach(row=>{
   if(row.dataset.name===playerAccount?.name)row.classList.add('mine');
   row.onclick=()=>playerPage(row.dataset.name)
 })
}
async function playerPage(name){
 modal(name,'<div id="playerPage"><p class="quickNote" role="status">Loading…</p></div>'+action('rankedBack','Back',true),leaderboard);
 on('rankedBack',leaderboard);
 const box=$('playerPage'),data=await askStats({op:'ranked',name}).catch(()=>null);
 if($('playerPage')!==box)return;
 const p=data?.player;
 if(!p){box.innerHTML='<p>No ranked duels to show.</p>';return}
 const note={extra:'not counted',disputed:'disputed',dropped:'dropped'};
 box.innerHTML='<div class="rankedSelf"><strong>'+p.rating+'</strong><span>'+rankOf(p.rating)+'</span><small>'+p.wins+' wins · '+p.losses+' losses</small></div>'+
   p.duels.map(d=>'<div class="duelRow '+(d.won?'up':'down')+'"><b>'+(d.won?'Won':'Lost')+' '+Number(d.score[0])+' – '+Number(d.score[1])+'</b><span>'+
     (knownName(d.rival)?d.rival:'Deleted player')+'<small>'+(roster[d.fighters[0]]?.name||'?')+' vs '+(roster[d.fighters[1]]?.name||'?')+(d.ended==='left'?' · left early':'')+'</small></span>'+
     '<time>'+new Date(d.at*1000).toLocaleDateString('en',{month:'short',day:'numeric'})+'</time><strong>'+(note[d.state]||signed(Number(d.change)))+'</strong></div>').join('')
}
