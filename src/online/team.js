// The relay assigns seats. Online teams receive the same simulation as their opponents.
function teamMenu(){teamLobby.setup()}
function teamJoin(key){teamLobby.invitation(key)}
function teamDisconnect(){teamLobby.close()}

const teamLobby=(()=>{
 let connection=null,until=0;
 const tabs=['teamSolo','teamCoop','teamPvP'],counts=[1,2,4];
 const keyOK=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{32}$/.test(value);
 const titles=['AI partner','Co-op','Four players'];
 const notes=[
   'Fight two AI rivals with an AI partner. Select any seat to change its fighter.',
   'Two players on Blue face two AI rivals.',
   'Four players. Guests can switch teams before the match.'
 ];
 function close(){
   const c=connection;connection=null;
   if(!c)return;
   clearTimeout(c.timer);
   if(c.ws){c.ws.onopen=c.ws.onclose=c.ws.onmessage=null;c.ws.close()}
 }
 function setup(){
   close();if(!ensureWorld())return;
   const c=connection={picks:[0,1,2,3].map(i=>(preference+i)%roster.length),
     seat:0,venue:homeArena,humans:[0],ready:[false],offers:[-1],upgraded:true,edit:0};
   desk(c,false)
 }
 function invitation(key){
   close();
   if(!keyOK(key)){trouble('This team link is incomplete. Ask the host for the full link.');return}
   modal('Join Team Duel','<p>Your friend invited you to a private 2v2 match. Check the teams and upgrade rules before you ready up.</p>'+
     action('teamAccept','Join lobby'),menu);
   on('teamAccept',()=>{if(ensureWorld())connect({op:'join',key})})
 }
 function send(c,data){
   const ws=c.ws;
   if(connection!==c||ws?.readyState!==1||ws.bufferedAmount>192000)return false;
   try{ws.send(JSON.stringify(data));return true}catch{return false}
 }
 function dropped(c,reason){
   if(connection!==c)return;
   close();
   if(c.playing){teamDropped();return}
   if(!reason&&Date.now()<until){search(c.hello);return}
   if(c.listed){menu();browseDuels(false,reason||'The team lobby closed. Try another match.');return}
   trouble(reason||'The host left or the connection ended. Create a new team link to try again.')
 }
 // Like a duel invitation: the host reopens the same lobby and guests wait for it.
 function search(hello){
   const host=hello.op==='host';
   if(!$('searching'))modal('Team Duel','<p id="searching" role="status">'+(host?'Reopening your lobby…</p>':
     'The host is not in the lobby right now. They may still be in the app they sent the link from.</p><p class="sub">Keep this open. You join as soon as they return. If nothing happens, ask for a new link.</p>'),menu);
   connection={timer:setTimeout(()=>connect(hello,true),host?1500:8000)}
 }
 function connect(hello,again){
   close();mode='lobby';
   if(!again){until=0;modal('Team Duel','<p role="status">Connecting to the team lobby…</p>',menu)}
   const c=connection={hello,listed:hello.public===true||!!hello.id};
   if(!['https:','http:'].includes(location.protocol)){
     dropped(c,'Open the hosted game to invite friends. Team Duel with an AI partner also works offline.');return
   }
   try{c.ws=new MatchSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/duel?teams=1')}
   catch{dropped(c,'Could not open a team connection. Please try again.');return}
   const unreachable=again?'':'Could not reach the team lobby. Check your connection and try again.';
   c.timer=setTimeout(()=>dropped(c,unreachable),13000);
   c.ws.onclose=()=>dropped(c,c.picks?'':unreachable);
   c.ws.onopen=()=>{if(!send(c,{...hello,account:playerAccount?.name,version:networkVersion}))dropped(c)};
   c.ws.onmessage=event=>{
     if(connection!==c)return;
     let data;
     try{data=JSON.parse(event.data)}catch{return}
     if(data?.op==='error'){
       if(data.reason==='expired'&&hello.op==='join'&&!c.listed)until||=Date.now()+inviteLife;
       dropped(c,({
         expired:c.listed?'This team match has started or closed.':hello.op==='join'?'':'The invitation expired. Create a fresh link.',
         account:'Your signed-in account changed. Refresh before joining.',
         self:'Each teammate needs a separate account or guest tab.',
         unavailable:'Team matches are temporarily unavailable.',
         full:'This team lobby is full. Try another match.',
         version:'Everyone needs Dusk Duel '+gameVersion+'. Refresh the game and try a fresh team link.',
         limit:'The session reached its limit. Start a new Team Duel to continue.'
       })[data.reason]);return
     }
     if(c.playing){
       if(c.judged){if(data?.source==='judge')receiveTeam(-1,data.msg);return}
       if(c.humans.includes(data?.from)&&(c.seat===0?data.from!==0:data.from===0)&&data.msg?.k)
         receiveTeam(data.from,data.msg);
       return
     }
     if(!valid(data,hello.op==='host')){dropped(c,'The team settings did not match. Please create a new invitation.');return}
     clearTimeout(c.timer);
     const first=!c.picks,changedSeat=data.seat!==c.seat;
     if(data.op==='start'&&(first||changedSeat||c.upgraded!==data.upgraded||data.picks[c.seat]!==c.picks[c.seat])){
       dropped(c,'Your team changed while starting. Please create a new match.');return
     }
     if(changedSeat)c.edit=data.seat;
     Object.assign(c,data);
     // The public list shows a returning host again. Its guests pick from there.
     if(c.ticket||hello.op==='join'&&!c.listed)until||=Date.now()+inviteLife;
     if(hello.op==='host')Object.assign(hello,{ticket:c.ticket,picks:c.picks});
     if(c.op==='start'){launch(c);return}
     if(first)desk(c,true);else paint(c)
   }
 }
 function valid(d,host){
   return d?.version===networkVersion&&['lobby','start'].includes(d.op)&&typeof d.upgraded==='boolean'&&validVenue(d.venue)&&
     Array.isArray(d.picks)&&d.picks.length===4&&new Set(d.picks).size===4&&d.picks.every(i=>Number.isInteger(i)&&roster[i])&&
     Array.isArray(d.ready)&&[2,4].includes(d.ready.length)&&d.ready.every(v=>typeof v==='boolean')&&
     Array.isArray(d.humans)&&d.humans.includes(0)&&d.humans.includes(d.seat)&&d.humans.every(i=>Number.isInteger(i)&&i>=0&&i<d.ready.length)&&
     Array.isArray(d.offers)&&d.offers.length===d.ready.length&&(d.seat===0)===host&&
     (d.op==='start'?d.humans.length===d.ready.length&&d.ready.every(Boolean)&&Array.isArray(d.builds)&&d.builds.length===4:!host||keyOK(d.key))
 }
 function launch(c){
   c.playing=true;selectFighter(c.picks[c.seat]);homeArena=c.venue;
   teamLooks=c.picks.map((_,i)=>c.humans.includes(i)&&cleanLook(c.looks?.[i]));
   const builds=c.picks.map((hero,i)=>cleanBuild(c.upgraded&&c.humans.includes(i)?
       (c.ws?c.builds[i]:careerBuild(hero)):null));
   beginTeam({judged:c.judged===true,listed:c.listed,picks:c.picks.slice(),seat:c.seat,host:c.seat===0,humans:c.humans.slice(),
     venue:c.venue,upgraded:c.upgraded,builds,send:c.ws?msg=>send(c,msg):null})
 }
 function submit(c,msg){
   if(!send(c,msg))dropped(c,'Could not reach the team lobby. Please reconnect.')
 }
 function desk(c,online){
   const options=online?'<div id="teamRoom" class="eyebrow"></div>':
     '<div class="switch" id="teamTabs">'+tabs.map((id,i)=>'<button id="'+id+'">'+titles[i]+'</button>').join('')+'</div>';
   const invite=online&&!c.listed&&c.seat===0?
     '<div id="teamInvite"><input id="teamCode" aria-label="Private team link" readonly>'+
     '<button id="teamCopy">'+icon('copy')+'Copy link</button></div>':'';
   const sides=['Blue','Red'].map((name,side)=>'<section class="teamSide"><div class="eyebrow">'+name+' team</div>'+
     [side*2,side*2+1].map(i=>'<button id="teamSeat'+i+'"><img alt="" hidden><span><small></small><b></b></span></button>').join('')+'</section>').join('');
   const rosterHTML=roster.map((h,i)=>'<button id="teamHero'+i+'" style="--tone:'+tones[i]+'">'+
     (faces[i]?'<img alt="" src="'+faces[i]+'">':'')+h.name+'<span></span></button>').join('');
   const venue=online?'<div id="teamPlace"></div>':
     '<label class="setting">Arena<select id="teamVenue">'+venues.map((v,i)=>'<option value="'+i+'">'+v.country+' · '+v.name+'</option>').join('')+'</select></label>';
   const upgrade=online?'':'<label id="teamUpgradeLine"><input type="checkbox" id="teamUpgrades">Full upgrades</label>';
   modal('Team Duel','<div id="teamDesk"><div>'+options+'<div class="teamSides">'+sides+'</div>'+
     '<p class="rules" id="teamNote" role="status"></p>'+venue+invite+'</div>'+
     '<div class="teamChoices"><div class="eyebrow" id="teamEditing"></div><div class="segment roster">'+rosterHTML+'</div>'+
     upgrade+(online?'':privacyChoice('team'))+'<div id="teamRules"></div>'+(online?action('teamReady','Ready'):action('teamGo','Fight'))+'</div></div>',menu);
   if(!online){
     tabs.forEach((id,i)=>on(id,()=>{
       if(c.ready.length===counts[i])return;
       c.ready=Array(counts[i]).fill(false);c.edit=0;c.upgraded=counts[i]===1;paint(c)
     }));
     $('teamVenue').value=String(c.venue);
     $('teamVenue').onchange=e=>c.venue=Number(e.target.value);
     $('teamUpgrades').onchange=e=>{c.upgraded=e.target.checked;paint(c)};
     bindPrivacy('team','teamGo','Create team link');
     on('teamGo',()=>{
       if(c.ready.length===1){launch(c);return}
       connect({op:'host',public:!$('teamPrivate').checked,venue:c.venue,count:c.ready.length,picks:c.picks,upgraded:c.upgraded})
     })
   }else{
     if(invite){
       const url=location.origin+location.pathname+'#team='+c.key;
       const box=$('teamCode');box.value=url;box.onfocus=()=>box.select();
       on('teamCopy',async()=>{
         try{await navigator.clipboard.writeText(url);toast('Team link copied')}
         catch{box.focus();box.select();let copied=false;try{copied=document.execCommand('copy')}catch{}toast(copied?'Team link copied':'Link selected. Choose Copy.')}
       })
     }
     on('teamReady',()=>{
       const value=!c.ready[c.seat],hero=c.picks[c.seat];
       submit(c,{op:'ready',seat:c.seat,hero,value,look:myLook(hero),build:value&&c.upgraded?cleanBuild(careerBuild(hero)):undefined})
     })
   }
   c.picks.forEach((_,seat)=>on('teamSeat'+seat,()=>{
     if(seat===c.seat||seat>=c.ready.length){c.edit=seat;paint(c)}
     else submit(c,{op:'move',seat})
   }));
   roster.forEach((_,hero)=>on('teamHero'+hero,()=>{
     if(c.picks[c.edit]===hero)return;
     if(online){submit(c,{op:'pick',seat:c.edit,hero});return}
     const other=c.picks.indexOf(hero);
     if(other>=0)c.picks[other]=c.picks[c.edit];
     c.picks[c.edit]=hero;paint(c)
   }));
   paint(c)
 }
 function paint(c){
   const count=c.ready.length,seat=c.seat,locked=c.ready[seat],index=counts.indexOf(count);
   const swap=c.offers.indexOf(seat);
   if(c.ws){
     $('teamRoom').textContent=titles[index]+' · '+c.ready.filter(Boolean).length+' / '+count+' ready';
     $('teamPlace').textContent=venueName(c.venue);
     $('teamNote').textContent=seat===0?
       (c.humans.length<count?c.listed?'Listed in Duel lobby · '+c.humans.length+' of '+count+' players. Waiting for others to join.':'Share the private link with '+(count===2?'your partner':'three friends')+'. Expires in 15 minutes.':'Everyone joined. The match starts when all players are ready.'):
       count===2?'You and the host fight on Blue against two AI rivals.':
       locked?'Waiting for everyone. Cancel ready to make changes.':
       swap>=0?'Select P'+(swap+1)+' to accept their swap request.':
       c.offers[seat]>=0?'Swap requested. Select the same seat to cancel.':
       'Choose an open seat or select another guest to request a swap.';
     $('teamReady').textContent=locked?'Cancel ready':'Ready';
     $('teamReady').className=locked?'second':'action'
   }else{
     tabs.forEach((id,i)=>$(id).setAttribute('aria-pressed',String(i===index)));
     $('teamNote').textContent=notes[index];$('teamPrivacy').hidden=count===1;
     $('teamGo').textContent=count===1?'Fight':$('teamPrivate').checked?'Create team link':'Host public match';
     $('teamUpgradeLine').hidden=count===1;$('teamUpgrades').checked=c.upgraded
   }
   $('teamRules').textContent=c.upgraded?'Full upgrades · Equipped gear and skill levels apply.':'Balanced · Gear and skill bonuses are off.';
   $('teamEditing').textContent=c.edit===seat?'Your fighter':'Choose fighter · AI '+(c.edit+1);
   c.picks.forEach((hero,i)=>{
     const bot=i>=count,occupied=c.humans.includes(i),mine=i===seat,show=occupied||bot;
     const button=$('teamSeat'+i),img=button.querySelector('img');
     const canMove=seat!==0&&i!==0&&!bot&&!mine&&!c.ready[i];
     button.disabled=locked||!(mine||bot&&seat===0||canMove);
     button.setAttribute('aria-pressed',String(i===c.edit));
     button.dataset.ready=String(!!c.ready[i]);
     button.querySelector('small').textContent='P'+(i+1)+' · '+(mine?'You':bot?'AI':!occupied?'Open':i===0?'Host':
       swap===i?'Swap?':c.offers[seat]===i?'Asked':'Guest')+(c.ready[i]?' ✓':'');
     button.querySelector('b').textContent=show?roster[hero].name:canMove?'Take seat':'Waiting';
     img.hidden=!show||!faces[hero];
     if(!img.hidden&&img.dataset.hero!==String(hero)){img.src=faces[hero];img.dataset.hero=String(hero)}
   });
   roster.forEach((h,i)=>{
     const button=$('teamHero'+i),used=c.picks.indexOf(i),taken=used!==c.edit&&c.humans.includes(used);
     button.disabled=locked||taken;
     button.setAttribute('aria-pressed',String(c.picks[c.edit]===i));
     button.querySelector('span').textContent=taken?'P'+(used+1)+' · Taken':h.title.replace('The ','')
   })
 }
 return {setup,invitation,close,joinPublic:id=>{if(ensureWorld())connect({op:'join',id})}}
})();
