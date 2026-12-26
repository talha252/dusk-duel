// Up to eight portraits fit in one row. A larger cast shares the space over several.
document.documentElement.style.setProperty('--cast',Math.ceil(roster.length/Math.ceil(roster.length/8)));
// The same canvas is used by the panorama, move viewer and fight.
let homeArena=0,guestArena=1,format='classic',route=[0],solo=null,pan=null;
function currentVenue(){return coach?coach.venue:solo?solo.venue():route[(state?.stop??((state?.round||1)-1))%route.length]}
const venueName=i=>venues[i].country+' · '+venues[i].name;
function stopPan(){
 panel.classList.remove('journey');
 if(!pan)return;
 cancelAnimationFrame(pan.handle);pan=null;
 game.prepend($('arena'));$('arena').setAttribute('aria-label','Third-person duel')
}
function sceneryControl(){
 return '<label class="sceneryChoice">Arena detail<select id="scenery" aria-label="Arena detail">'+
   ['auto','high','light'].map((v,i)=>'<option value="'+v+'"'+(sceneryChoice===v?' selected':'')+'>'+['Auto','High','Light'][i]+'</option>').join('')+'</select></label>'
}
function bindScenery(){
 $('scenery').onchange=e=>{
   sceneryChoice=e.target.value;
   try{localStorage.setItem(sceneryKey,sceneryChoice)}catch{}
   if(pan)pan.last=-1
 }
}
function arenaMarkup(title,blocked=-1){
 return '<section class="dest"><div id="viewPort"><div class="postcard"><small id="locale"></small><strong id="landmark"></strong></div><span id="spinHint">Drag to explore</span></div>'+
 '<div class="arenaHeading"><div class="eyebrow">'+title+'</div>'+sceneryControl()+'</div><div id="countries">'+venues.map((v,i)=>
 '<button id="site'+i+'" type="button" title="'+v.name+'" '+(i===blocked?'disabled':'')+'><svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+v.glyph+'"/></svg>'+v.country+'</button>').join('')+'</div></section>'
}
function showVenues(selected,update){
 const viewport=$('viewPort'),canvas=$('arena');
 panel.classList.add('journey');
 bindScenery();
 const d=pan={index:selected,offset:0,last:-1,start:performance.now(),time:0};
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const redraw=()=>{
   const v=venues[d.index];
   label($('locale'),v.place+' · '+v.setting);label($('landmark'),v.name);
   venues.forEach((_,i)=>$('site'+i).setAttribute('aria-pressed',String(i===d.index)));
   d.last=-1
 };
 venues.forEach((_,i)=>on('site'+i,()=>{d.index=i;d.offset=0;d.start=performance.now();redraw();update(i)}));
 redraw();
 if(!world?.panorama)return;
 viewport.prepend(canvas);canvas.setAttribute('aria-label','Arena preview. Drag to look around.');
 let drag=null;
 viewport.onpointerdown=e=>{viewport.setPointerCapture(e.pointerId);drag=e.clientX};
 viewport.onpointermove=e=>{
   if(drag===null||!viewport.hasPointerCapture(e.pointerId))return;
   d.offset+=(drag-e.clientX)*.009;drag=e.clientX;d.last=-1
 };
 viewport.onlostpointercapture=()=>{drag=null};
 function render(now){
   if(pan!==d)return;
   d.handle=requestAnimationFrame(render);
   if(document.hidden||!viewport.clientWidth)return;
   // The tour picker shares this canvas. Restore the arena before displaying the frame.
   if(d.portrait?.())d.last=-1;
   else d.portrait=null;
   const size=viewport.clientWidth+'x'+viewport.clientHeight;
   if(d.last>=0&&d.size===size&&(reduce||now-d.last<(world.soft?85:42)))return;
   d.size=size;d.last=now;
   const t=reduce?0:(now-d.start)/1000;
   world.panorama(d.index,t+1,d.offset+.085*Math.sin(t*.36))
 }
 d.handle=requestAnimationFrame(render)
}
function routeBar(list,done=0){
 return '<div class="itinerary">'+list.map((id,i)=>'<span class="'+(i<done?'passed':i===done?'nextStop':'')+'">'+(i<done?'✓ ':'')+venues[id].country+'</span>').join('')+'</div>'
}
function moveDetails(){
 return '<details class="moveList"><summary>Fighter moves</summary><div id="quick"></div></details>'
}
// Team seats and the solo picker share one preferred fighter. When we take
// the previous rival, leave the old fighter in their place for the next duel.
function selectFighter(hero=preference){
 const previous=preference;
 if(!Number.isInteger(hero)||!roster[hero])hero=0;
 preference=hero;
 if(sparring===hero)sparring=previous;
 if(sparring===hero||!Number.isInteger(sparring)||!roster[sparring])sparring=hero===0?1:0
}
let dummyHabit='still';
function setup(kind,online=false,privateRoom=false,training=false){
 if(!ensureWorld())return;
 selectFighter();
 format=kind;solo=null;
 const tour=kind==='tour',survival=kind==='survival';
 const tabs=!survival;
 const note=training?'Unlimited time, no XP. Pause for slow motion or another fighter.':tour?'Beat five different rivals. Recover fully between stops and retry a lost stop.':
   survival?'One life. Face every rival in rotation and recover up to 20 HP per win.':
   'Fight a computer rival in a first-to-two duel.';
 const right=(tabs?'<div class="switch"><button id="soloTab" aria-pressed="'+(!online&&!training)+'">Solo</button>'+(kind==='classic'?'<button id="trainingTab" aria-pressed="'+training+'">Training</button>':'')+'<button id="versusTab" aria-pressed="'+online+'">Online</button></div>':'')+
 '<div class="eyebrow">Your fighter</div>'+chooseMarkup()+'<div id="identity"></div>'+
 (online?moveDetails():'<label class="setting">'+(training?'Dummy':tour||survival?'First rival':'Rival')+'<select id="opponent"></select></label>')+
 (training?'<label class="setting">What it does<select id="dummyHabit">'+Object.entries(dummyHabits).map(([k,text])=>'<option value="'+k+'"'+(k===dummyHabit?' selected':'')+'>'+text+'</option>').join('')+'</select></label>':'')+
 (online?'<label class="duelUpgrade"><input type="checkbox" id="duelUpgrades"> Full upgrades <small>Off for balanced play</small></label>':'')+
 (training?'<label class="duelUpgrade"><input type="checkbox" id="instantSkills" checked> Instant skill recharge</label>':'')+
 (online?(tour?'<p class="rules">First to five wins. A new lead moves the duel to the next stop.</p>':'')+privacyChoice('duel'):'<p class="rules">'+note+'</p>')+rulesNote()+
 (survival?'<div class="record">Best streak <b>'+bestWave()+'</b></div>':'')+
 action(online?'makeInvite':'playSolo',online?'Host public match':training?'Start training':tour?'Start tour':survival?'Start survival':'Fight')+
 (online?'<button class="alt" id="changeMode">'+(tour?'Switch to Classic Duel':'Switch to World Tour')+'</button>':'');
 modal(modeNames[kind],'<div class="atlas">'+arenaMarkup(online&&tour?'Your home arena':tour||survival?'Starting arena':'Arena')+'<div class="settings">'+right+'</div></div>',menu);
 showVenues(homeArena,v=>homeArena=v);
 // Changing the format or accidentally tapping the same tab must never
 // turn an invite-only room into a public listing.
 const privacy=()=>online?$('duelPrivate').checked:privateRoom;
 if(tabs){
   if(kind==='classic')on('trainingTab',()=>!training&&setup(kind,false,privacy(),true));
   on('soloTab',()=>(online||training)&&setup(kind,false,privacy()));on('versusTab',()=>!online&&setup(kind,true,privacy()))
 }
 chooser(()=>{
   const hero=roster[preference];
   $('identity').innerHTML='<b style="color:'+tones[preference]+'">'+hero.life+' HP</b> · '+school[preference]+' · '+hero.finisher;
   if(online){quickProfile();return}
   $('opponent').innerHTML=roster.map((s,i)=>preference===i?'':'<option value="'+i+'">'+s.name+'</option>').join('');
   $('opponent').value=String(sparring);
 });
 if(online){
   on('changeMode',()=>setup(tour?'classic':'tour',true,privacy()));
   $('duelPrivate').checked=privateRoom;
   bindPrivacy('duel','makeInvite','Create match link');
   on('makeInvite',()=>{upgraded=$('duelUpgrades').checked;guestArena=(homeArena+1)%venues.length;pair(true,null,!$('duelPrivate').checked)})
 }else{
   $('opponent').onchange=e=>sparring=Number(e.target.value);
   on('playSolo',()=>training?startTraining($('instantSkills').checked,dummyHabit=$('dummyHabit').value):startSolo(kind))
 }
}
function startSolo(kind){
 selectFighter();
 format=kind;route=[homeArena];solo=kind==='classic'?null:soloFormat(kind,homeArena,preference,sparring);
 if(solo){continueRun();return}
 picks=[preference,sparring];start(0)
}
function continueRun(){
 picks=[solo.hero,solo.rival()];start(0)
}
function runResult(){
 const outcome=solo.resolve(state);
 if(outcome==='draw'){continueRun();return}
 const {wins,kind,damage}=solo,survival=kind==='survival';
 const next=outcome==='next',complete=outcome==='complete';
 const title=survival?(next?'Wave cleared':'Survival ended'):complete?'World Tour champion':next?'Stop cleared':'Tour paused';
 const best=survival?bestWave(wins):0;
 const result=survival?'<p class="title">'+wins+' win'+(wins===1?'':'s')+' · Best '+best+'</p>':
   routeBar(solo.route,wins);
 const summary=next?'<p>Next up · '+venueName(solo.venue())+'</p><p>'+roster[solo.rival()].name+' awaits. You start with '+solo.health+' HP.</p>':
   '<p>'+damage+' damage dealt · '+solo.hits+' hits</p>';
 const retry=!survival&&!complete;
 modal(title,result+rewards+summary+action('again',next?'Continue':retry?'Retry this stop':'Play again')+action('exit','Main menu',true),menu);
 on('again',next||retry?continueRun:()=>startSolo(kind));on('exit',menu)
}
