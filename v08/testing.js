// The TEST button on the test address: try other values, watch and save fights, read what testers answered.
const testing=location.hostname.startsWith('test-')||['localhost','127.0.0.1'].includes(location.hostname);
let myValues={},recorder=null,lastFight=null,replayRun=null;
const ownerOf=t=>skillById[t.name.split('.')[0]]?.name||roster[t.hero].name;
function rulesNote(){
 const changes=Object.keys(changedValues()).map(name=>{const t=tunables.get(name);return ownerOf(t)+' · '+t.label+' '+t.read()+' instead of '+t.base});
 return changes.length?'<p class="sub changedRules"><b>Changed rules</b>'+changes.join('<br>')+'</p>':''
}
// Each page of the test tools is a pair: its markup, and what makes it work once it is on the screen.
const valuesPage=hero=>'<p class="sub">Changed values also apply to a friend you host. These fights give no XP and count in no statistics or feedback.</p>'+
 '<label class="setting">Values of<select id="tuneHero">'+roster.map((r,i)=>'<option value="'+i+'"'+(i===hero?' selected':'')+'>'+r.name+'</option>').join('')+'</select></label>'+
 '<div id="tuneRows">'+[...tunables.values()].filter(t=>t.hero===hero).map((t,i,all)=>
   (i&&ownerOf(all[i-1])===ownerOf(t)?'':'<h3>'+ownerOf(t)+'</h3>')+
   '<label>'+t.label+'<output></output><input type="range" data-value="'+t.name+'" min="'+t.min+'" max="'+t.max+'" step="'+t.step+'" value="'+t.read()+'"></label>').join('')+'</div>'+
 '<div id="tuneSummary"></div>'+action('tuneReset','Back to normal',true)+action('tuneCopy','Copy for the lab',true);
function useValues(hero){
 const rows=[...panel.querySelectorAll('#tuneRows input')];
 const paint=()=>{
   for(const input of rows){
     const t=tunables.get(input.dataset.value),out=input.previousElementSibling;
     out.textContent=t.read();out.classList.toggle('changed',t.read()!==t.base)
   }
   $('tuneSummary').innerHTML=rulesNote();
   $('tuneReset').disabled=$('tuneCopy').disabled=!Object.keys(myValues).length
 };
 for(const input of rows)input.oninput=()=>{tune({...myValues,[input.dataset.value]:Number(input.value)});myValues=changedValues();paint()};
 $('tuneHero').onchange=e=>openTestTools(Number(e.target.value));
 on('tuneReset',()=>{myValues={};tune();openTestTools(hero)});
 on('tuneCopy',()=>{
   const line='node tools/lab.cjs --try '+Object.entries(myValues).map(v=>v.join('=')).join(',');
   navigator.clipboard?.writeText(line).then(()=>{$('tuneCopy').textContent='Copied'},()=>{});
   $('tuneSummary').innerHTML=rulesNote()+'<p class="sub"><code>'+line+'</code></p>'
 });
 paint()
}
const replaysPage=()=>'<p class="sub">The last fight you hosted or played alone. A file holds the controls, no names.</p>'+
 action('watchLast','Watch the last fight',true)+action('saveLast','Save the last fight',true)+
 '<label class="second filePick">Open a saved fight<input id="openFight" type="file" accept=".json,application/json"></label><p class="sub" id="replayNote" role="status"></p>';
function useReplays(){
 $('watchLast').disabled=$('saveLast').disabled=!lastFight;
 on('watchLast',()=>watchFight(lastFight));on('saveLast',()=>saveFight(lastFight));
 $('openFight').onchange=e=>e.target.files[0]?.text().then(text=>watchFight(JSON.parse(text))).catch(()=>label($('replayNote'),'This file is not a Dusk Duel replay.'))
}
function openTestTools(hero=preference){
 const pages={Values:valuesPage(hero),Replays:replaysPage(),Feedback:'<div id="votes" class="sub">Loading…</div>'},names=Object.keys(pages);
 modal('Test tools','<div class="switch">'+names.map(name=>'<button data-tab="'+name+'">'+name+'</button>').join('')+'</div>'+
   names.map(name=>'<section id="tools'+name+'">'+pages[name]+'</section>').join(''));
 const tabs=[...panel.querySelectorAll('[data-tab]')];
 const show=chosen=>{for(const b of tabs){b.setAttribute('aria-pressed',String(b.dataset.tab===chosen));$('tools'+b.dataset.tab).hidden=b.dataset.tab!==chosen}};
 for(const b of tabs)b.onclick=()=>show(b.dataset.tab);
 show('Values');useValues(hero);useReplays();showFeedback()
}
function saveFight(file){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));
 a.href=url;a.download='dusk-duel-'+file.heroes.map(h=>roster[h].name.toLowerCase().replaceAll(' ','')).join('-')+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1e4)
}
function watchFight(file,seat=file?.seat===1?1:0){
 if(!ensureWorld())return;
 replayRun=openReplay(file); // throws before it changes anything
 picks=[...file.heroes];solo=null;format='classic';route=[homeArena];start(seat)
}
function replayOver(){
 const {file,exact}=replayRun,seat=me;
 modal('End of the replay',(exact()?'':'<p class="sub">The end differs from the saved fight'+(file.version===gameVersion?', because this browser calculates slightly differently.':'. It was saved with '+file.version+'.')+'</p>')+
   action('again','Watch again')+action('swap','Watch from the other side',true)+action('keep','Save this fight',true)+action('exit','Main menu',true),menu);
 on('again',()=>watchFight(file,seat));on('swap',()=>watchFight(file,1-seat));on('keep',()=>saveFight(file));on('exit',menu)
}
// Training and replays share the pause menu: start over, change the speed, leave.
function specialPause(run){
 const speed=()=>'Speed · '+100*run.speed+'%';
 $('repeat').textContent=replayRun?'Start again':'Reset training';
 $('quit').textContent=replayRun?'Close replay':'Leave training';
 $('quit').insertAdjacentHTML('beforebegin',action('runSpeed',speed(),true)+(replayRun?'':action('pauseLog','Damage log',true)+action('changeHero','Change fighter',true)));
 on('runSpeed',()=>{run.speed=run.speed===.25?1:run.speed/2;$('runSpeed').textContent=speed()});
 if(replayRun){on('repeat',()=>watchFight(run.file,me));return}
 on('repeat',()=>startTraining(run.instant,run.habit));on('pauseLog',openDamageLog);
 on('changeHero',()=>{menu();setup('classic',false,false,true)})
}

// One tap per answer after a match. The server keeps sums per version and matchup, nothing else.
// It could not tell changed rules from normal ones, so those fights do not ask.
const votes={fair:'Fair',unfair:'Unfair',fun:'Fun',dull:'Not fun'};
const strongMoves=hero=>({'strong-strike':'Strikes','strong-finisher':roster[hero].finisher,'strong-bow':'Bow','strong-dodge':'Dodging',
 ...Object.fromEntries(roster[hero].skills.map((s,i)=>['strong-skill'+(i+1),s.name]))});
function afterFight(){
 // Watching would end a run that is still going. The test tools keep the fight for later.
 const watch=link||solo||!lastFight?'':action('watchThis','Watch the replay',true);
 if(rulesNote())return watch;
 const rival=picks[1-me],tap=list=>'<div>'+Object.entries(list).map(([k,text])=>'<button type="button" data-answer="'+k+'">'+text+'</button>').join('')+'</div>';
 return '<div class="feedback"><strong>Help us test</strong><p>How was it?</p>'+tap({fair:votes.fair,unfair:votes.unfair})+tap({fun:votes.fun,dull:votes.dull})+
   '<p>What felt too strong about '+roster[rival].name+'?</p>'+tap(strongMoves(rival))+'</div>'+watch
}
document.addEventListener('click',e=>{
 if(e.target.id==='watchThis'){watchFight(lastFight);return}
 const b=e.target.closest?.('.feedback button');
 if(!b||b.disabled)return;
 for(const other of b.parentElement.children)other.disabled=true;
 b.classList.add('chosen');
 askStats({op:'feedback',release:gameVersion,fighter:picks[me],rival:picks[1-me],answer:b.dataset.answer}).catch(()=>{})
});
// Feedback in the footer of the title screen: one text with the game version. Only the admin panel shows it.
document.getElementById('tellUs').hidden=!canSync();
document.getElementById('tellUs').onclick=()=>{
 modal('Feedback','<form id="noteForm"><label for="noteText">What should we know?</label><textarea id="noteText" maxlength="500" required aria-describedby="noteInfo"></textarea>'+
   '<p class="sub" id="noteInfo">We store only your text and the game version. Please leave out names and contact details.</p>'+
   '<p class="error" id="noteError" role="alert"></p><button class="action">Send</button></form>');
 const form=$('noteForm'),text=$('noteText'),send=form.querySelector('.action');
 form.onsubmit=async e=>{
   e.preventDefault();
   if(!text.value.trim()){text.value='';text.reportValidity();return}
   send.disabled=true;$('noteError').textContent='';
   try{await askStats({op:'note',release:gameVersion,text:text.value})}
   catch{
     send.disabled=false;
     if(form.isConnected)$('noteError').textContent='This could not be sent. Your text is still here, so try again later.';
     return
   }
   if(form.isConnected)hideModal();
   toast('Thank you! Your feedback was sent.')
 };
 text.focus()
};
async function showFeedback(){
 const data=await askStats({op:'votes'}).catch(()=>null),box=$('votes');
 if(!box)return;
 const rows=Object.entries(data?.votes||{}).flatMap(([release,pairs])=>Object.entries(pairs).map(([pair,n])=>{
   const [hero,rival]=pair.split('-').map(Number);
   if(!roster[hero]||!roster[rival])return [];
   const strong=strongMoves(rival);
   const count=(good,bad)=>(n[good]||n[bad])?votes[good]+' '+(n[good]||0)+' of '+((n[good]||0)+(n[bad]||0)):'';
   const worst=Object.keys(strong).filter(k=>n[k]).sort((a,b)=>n[b]-n[a]).map(k=>strong[k]+' '+n[k]).join(', ');
   return '<p><b>'+roster[hero].name+' against '+roster[rival].name+'</b> '+release+'<br>'+[count('fair','unfair'),count('fun','dull'),worst&&'Too strong: '+worst].filter(Boolean).join(' · ')+'</p>'
 }));
 box.innerHTML=rows.join('')||(data?'No answers yet. Every finished match here asks for them.':'Feedback is unavailable right now.')
}
