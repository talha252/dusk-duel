// The player of replays, for development: it runs a saved fight again and shows stamina, cooldowns, controls and every move,
// and what would have happened with other values. tuning.js holds the part without a screen.
let replayRun=null,replayView=null;
const replaySpeeds=[.1,.25,.5,1,2,4];
function watchFight(file,seat=file?.seat===1?1:0){
 if(!isDeveloper()){toast('Replays are for developer accounts. Sign in with one, then open this again.');return}
 if(!ensureWorld())return;
 const real=studyReplay(file); // throws before it changes anything
 replayView={file,real,shown:real,plan:null,values:changedValues(),speed:1,tab:'',all:false};
 replayRun=openReplay(file);
 picks=[...file.heroes];solo=null;format='classic';route=[validVenue(file.venue)?file.venue:homeArena];start(seat);
 openReplayPlayer()
}
function closeReplay(){
 replayRun=replayView=null;$('replay')?.remove();$('replayCards')?.remove();game.classList.remove('watching')
}
// #replay= and the file as JSON, deflated, in base64url. Nothing after # is sent to a server. The admin panel makes these links.
async function openReplayLink(text){
 try{
   const bytes=Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
   watchFight(JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()))
 }catch(e){console.error(e);toast('This link holds no Dusk Duel replay.')}
}

function playReplay(on){
 // Pressing Play at the end starts over.
 if(on&&replayRun.g.stage==='over')seekReplay(0);
 replayView.playing=on;replayRun.speed=on?replayView.speed:0;initSound();
 $('replayPlay').innerHTML=on?icon('pause'):'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 6v20l16-10z" fill="currentColor"/></svg>';
 $('replayPlay').setAttribute('aria-label',on?'Pause':'Play')
}
// Going back means running the fight again from its start, which takes a few milliseconds.
function seekReplay(at){
 const {file,values,plan}=replayView;
 if(at<replayRun.at||plan!==replayRun.plan)replayRun=Object.assign(openReplay(file,{values,plan}),{plan});
 // The last tick is only over once the next one is asked for.
 while(replayRun.g.stage!=='over'&&(replayRun.at<at||at>=replayView.shown.total))replayRun.tick();
 replayRun.speed=replayView.playing?replayView.speed:0;
 sim=replayRun;state=sim.g;acc=0;heldPose=null;cheered=-1;lastRound=0; // A new round also puts the camera back.
 lastFX=state.fx.at(-1)?.id||0;$('feedback').innerHTML='';$('burst').textContent=''
}
function stepReplay(ticks){playReplay(false);seekReplay(clamp(replayRun.at+ticks,0,replayView.shown.total))}
function turnReplay(){me=1-me;nameBars();setupSpecials(picks[me]);$('chain').style.setProperty('--tone',tones[picks[me]]);lastRound=0;drawReplayChart()}
function replayKey(e){
 if(e.target.matches?.('input,select,button')&&e.code!=='Escape')return;
 const act={Space:()=>playReplay(!replayView.playing),ArrowLeft:()=>stepReplay(e.shiftKey?-1:-60),ArrowRight:()=>stepReplay(e.shiftKey?1:60)}[e.code];
 if(act){e.preventDefault();act()}else if(e.code==='KeyM'&&!e.repeat)toggleSound()
}

const replayTabs={log:'Moves',damage:'Damage',values:'What if'};
function openReplayPlayer(){
 $('replay')?.remove();$('replayCards')?.remove();
 game.insertAdjacentHTML('beforeend','<div id="replayCards"><div></div><div></div></div>'+
   '<div id="replay"><section id="replaySheet" hidden></section><p id="replayNote" role="status"></p>'+
   '<div id="replayTrack"><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"></svg><input id="replayAt" type="range" min="0" step="1" aria-label="Time in the replay"></div>'+
   '<div id="replayKeys"><button id="replayBack" aria-label="One tick back" title="One tick back (Shift + ←)">−1</button><button id="replayPlay"></button><button id="replayNext" aria-label="One tick forward" title="One tick forward (Shift + →)">+1</button>'+
   '<select id="replaySpeed" aria-label="Speed">'+replaySpeeds.map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select><output id="replayTime"></output>'+
   Object.entries(replayTabs).map(([id,name])=>'<button data-sheet="'+id+'" aria-pressed="false">'+name+'</button>').join('')+
   '<button id="replayTurn">Other side</button><button id="replaySave">Save</button><button id="replayClose">Close</button></div></div>');
 on('replayBack',()=>stepReplay(-1));on('replayNext',()=>stepReplay(1));
 on('replayPlay',()=>playReplay(!replayView.playing));
 on('replayTurn',turnReplay);on('replaySave',()=>saveFight(replayView.file));on('replayClose',menu);
 $('replaySpeed').value='1';
 $('replaySpeed').onchange=e=>{replayView.speed=Number(e.target.value);if(replayView.playing)replayRun.speed=replayView.speed};
 $('replayAt').oninput=e=>{const at=Number(e.target.value);playReplay(false);seekReplay(at)};
 for(const b of $('replayKeys').querySelectorAll('[data-sheet]'))b.onclick=()=>openReplaySheet(replayView.tab===b.dataset.sheet?'':b.dataset.sheet);
 // Jump to a line of the log.
 $('replaySheet').addEventListener('click',e=>{const row=e.target.closest('[data-at]');if(row){playReplay(false);seekReplay(Number(row.dataset.at))}});
 showStudy();playReplay(true);paintReplay()
}
function replayWarning(){
 const {file,real,shown}=replayView;
 if(!real.exact)return 'This is not the fight as it was played. '+(file.version===gameVersion?'This browser calculates slightly differently.':'It was saved with '+file.version+', and this is '+gameVersion+'.');
 const cut=shown.rounds.flatMap((r,i)=>r.cut?[i+1]:[]);
 return shown===real?'':'Changed values. '+(cut.length?'In round '+cut.join(' and ')+' the recorded controls ran out, so more health won.':'Both fighters still press what they pressed in the real fight.')
}
// Everything that depends on the whole fight. Runs once per fight and after every changed value.
function showStudy(){
 $('replayAt').max=replayView.shown.total;label($('replayNote'),replayWarning());
 $('replayNote').hidden=!$('replayNote').textContent;
 drawReplayChart();openReplaySheet(replayView.tab)
}
// Health as a thick line, stamina as a thin one, a stroke where a round begins and a dot for every hit.
function drawReplayChart(){
 const {samples,total,rounds,log}=replayView.shown,x=at=>(1000*at/(total||1)).toFixed(1),life=picks.map(h=>roster[h].life);
 const line=(k,most)=>{
   let path='',last;
   for(let at=0;at<=total;at+=k>1?6:1){const v=samples[at]?.[k];if(v!==undefined&&v!==last){path+=(path?'H'+x(at)+'V':'M'+x(at)+' ')+(88-84*v/most).toFixed(1);last=v}}
   return path+'H1000'
 };
 $('replayTrack').firstChild.innerHTML=rounds.map(r=>'<path d="M'+x(r.at)+' 0V100" class="round"/>').join('')+
   [0,1].map(i=>'<g style="--tone:'+seatTone(i)+'"><path class="sp" d="'+line(2*i+1,100)+'"/><path class="hp" d="'+line(2*i,life[i])+'"/>'+
     log.filter(e=>e.kind==='hit'&&e.i===i).map(e=>'<path class="blow" d="M'+x(e.at)+' 92V100"/>').join('')+'</g>').join('')
}
const replayClock=(round,seconds)=>'R'+round+' '+seconds.toFixed(2)+' s';
const replayName=i=>'<b style="color:'+seatTone(i)+'">'+faceName(i)+(picks[0]===picks[1]?' '+(i+1):'')+'</b>';
function openReplaySheet(tab){
 const sheet=$('replaySheet'),{shown,all}=replayView;
 replayView.tab=tab;sheet.hidden=!tab;sheet.dataset.tab=tab;
 for(const b of $('replayKeys').querySelectorAll('[data-sheet]'))b.setAttribute('aria-pressed',String(b.dataset.sheet===tab));
 if(tab==='log'){
   const rows=shown.log.filter(e=>all||e.kind!=='move');
   sheet.innerHTML='<label class="replayAll"><input type="checkbox"'+(all?' checked':'')+'> Also strikes and skills that did not hit</label><div class="replayRows">'+
     (rows.map(e=>'<button data-at="'+e.at+'" class="'+e.kind+'"><time>'+replayClock(e.round,e.seconds)+'</time><span>'+replayName(e.i)+' '+e.text+(e.burn?' (burn)':'')+'</span>'+
       (e.kind==='hit'?'<strong>−'+e.amount+' <small>→ '+e.left+'</small></strong>':'')+'</button>').join('')||'<p>Nothing happened.</p>')+'</div>';
   sheet.querySelector('input').onchange=e=>{replayView.all=e.target.checked;openReplaySheet('log')};
   sheet.rowAt=-1
 }
 if(tab==='damage')sheet.innerHTML=[me,1-me].map(i=>{
   const sums=new Map();let total=0;
   for(const e of shown.log)if(e.kind==='hit'&&e.i===i){const s=sums.get(e.text)||[0,0];s[0]+=e.amount;s[1]++;sums.set(e.text,s);total+=e.amount}
   return '<h3>'+replayName(i)+' · '+total+' damage</h3>'+[...sums].sort((a,b)=>b[1][0]-a[1][0]).map(([name,[sum,hits]])=>
     '<div class="share" style="--share:'+100*sum/total+'%;--tone:'+seatTone(i)+'"><span>'+name+'</span><small>'+hits+' hit'+(hits===1?'':'s')+'</small><strong>'+sum+'</strong></div>').join('')
 }).join('');
 // The sliders stay while one of them is being moved.
 if(tab==='values'){if(!sheet.querySelector('.tuneRows'))replayValues();else $('replayOutcome').innerHTML=replayOutcome()}
}
function replayOutcome(){
 const {real,shown}=replayView;
 const how=r=>!r?'–':(r.done?r.winner<0?'Draw':replayName(r.winner):'Not finished')+' <small>'+r.hp.join(' – ')+' · '+r.seconds.toFixed(1)+' s</small>';
 const count=Math.max(real.rounds.length,shown.rounds.length);
 return '<table><tr><th></th><th>As played</th><th>With changes</th></tr>'+
   Array.from({length:count},(_,k)=>'<tr><th>'+(k+1)+'</th><td>'+how(real.rounds[k])+'</td><td>'+how(shown.rounds[k])+'</td></tr>').join('')+
   '<tr><th>Score</th><td>'+real.score.join(' – ')+'</td><td>'+shown.score.join(' – ')+'</td></tr></table>'
}
function replayValues(){
 const sheet=$('replaySheet');
 sheet.innerHTML='<div id="replayOutcome">'+replayOutcome()+'</div><button id="replayReset">Values as played</button>'+[...new Set(picks)].map(h=>'<div class="tuneRows">'+valueRows(h)+'</div>').join('')+
   '<p>Real players would react to a change. This shows its effect on this one fight, not whether it is fair.</p>';
 const inputs=[...sheet.querySelectorAll('.tuneRows input')];
 inputs.forEach(paintValue);
 for(const input of inputs)input.oninput=()=>{changeReplay({...replayView.values,[input.dataset.value]:Number(input.value)});paintValue(input)};
 on('replayReset',()=>{changeReplay(replayView.file.values);replayValues()})
}
function changeReplay(values){
 const {file,real}=replayView,at=replayRun.at;
 tune(values);replayView.values=changedValues();
 tune(file.values);const same=JSON.stringify(changedValues())===JSON.stringify(replayView.values);
 replayView.plan=same?null:real.rounds;
 replayView.shown=same?real:studyReplay(file,{values,plan:real.rounds});
 playReplay(false);replayRun.plan=undefined; // The running one still has the old values.
 seekReplay(Math.min(at,replayView.shown.total));showStudy()
}

// The state of both fighters in this tick. Runs with every picture, so it only touches what changed.
const replayKeyNames={atk:'Strike',bow:'Bow',guard:'Guard',dash:'Dodge',jump:'Jump',breaker:'Breaker'};
function replayCard(p){
 const fighter=roster[p.hero],spec=moveSpec(p),a=replayRun.now[p.i],busy=spec?moveNames(p.hero).get(spec.id):{idle:'Ready',dash:'Dodge',draw:'Draws the bow '+Math.round(100*p.charge)+'%',
   shoot:'Bow',stun:'Stunned',dead:'Knocked out',guard:'Guard',feint:'Feint',recover:'Recovers from a miss'}[p.action]||p.action;
 const left=p.duration&&p.phase<1?' <small>'+Math.max(0,p.duration-p.elapsed).toFixed(2)+' s left</small>':'';
 const flags=[p.inv>0&&'Untouchable',p.rooted>0&&'Snared',p.counter>0&&'Counter ready',p.boost>0&&'Stronger',p.afloat>0&&'Unsinkable',p.breakCd>0&&'Breaker '+p.breakCd.toFixed(1)+' s'].filter(Boolean);
 const direction=(a.z>.3?'↑':a.z<-.3?'↓':'')+(a.x<-.3?'←':a.x>.3?'→':'');
 const keys=[direction,...Object.entries(replayKeyNames).filter(([k])=>a[k]).map(([,name])=>name),fighter.skills[a.skill]?.name].filter(Boolean);
 return '<div class="numbers"><span>Health <b>'+p.hp+'</b>/'+fighter.life+'</span><span>Stamina <b>'+Math.floor(p.sp)+'</b></span><span>Dodges <b>'+p.dodgeCharges+'</b></span></div>'+
   '<div class="now">'+busy+left+'</div><ul>'+fighter.skills.map((s,j)=>{
     const cost=skillCost(p,j),wait=p.cool[j]>0;
     return '<li class="'+(wait?'wait':p.sp<cost?'tired':'')+'">'+s.name+' <b>'+(wait?p.cool[j].toFixed(1)+' s':p.sp<cost?'needs '+cost:'ready')+'</b></li>'
   }).join('')+'</ul><div class="flags">'+flags.map(f=>'<i>'+f+'</i>').join('')+'</div><div class="pressed">'+keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</div>'
}
function paintReplay(){
 const {shown,tab,playing}=replayView,{at,g}=replayRun;
 if(g.stage==='over'&&playing)playReplay(false);
 [me,1-me].forEach((k,n)=>{
   const card=$('replayCards').children[n],text=replayCard(g.players[k]);
   if(card.shown!==text){card.innerHTML=card.shown=text;card.style.setProperty('--tone',seatTone(k))}
 });
 $('replayAt').value=at;$('replayTrack').style.setProperty('--at',at/(shown.total||1));
 const round=shown.rounds.findLast(r=>r.at<=at);
 label($('replayTime'),g.stage==='ready'?'Round '+g.round+' begins':round?replayClock(shown.rounds.indexOf(round)+1,Math.min(round.seconds,(at-round.at)*STEP)):'');
 if(tab==='log'){
   // Mark the newest line and keep it in view while the fight runs.
   const sheet=$('replaySheet'),rows=[...sheet.querySelectorAll('[data-at]')],now=rows.findLastIndex(r=>r.dataset.at<=at);
   if(now!==sheet.rowAt){
     rows[sheet.rowAt]?.classList.remove('here');rows[now]?.classList.add('here');
     if((playing||sheet.rowAt===-1)&&rows[now]){const list=rows[now].parentElement;list.scrollTop=rows[now].offsetTop-list.offsetTop-list.clientHeight/2}
     sheet.rowAt=now
   }
 }
}
