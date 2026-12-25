// A guide opened from pause can only read the fight. A lesson owns its own duel.
let coach=null, tutorialFilm=null;
const lessonRecord='dusk.tutorial.done.v1', completedDrills=new Set();
try{
 const saved=JSON.parse(localStorage.getItem(lessonRecord));
 if(Array.isArray(saved))for(const d of drillList)if(saved.includes(d.id))completedDrills.add(d.id)
}catch{}
function stopTutorialView(){
 panel.classList.remove('tutorial');
 if(!tutorialFilm)return;
 cancelAnimationFrame(tutorialFilm.frame);tutorialFilm=null;
 game.prepend($('arena'));$('arena').setAttribute('aria-label','Third-person duel')
}
const lessonNo=i=>String(i+1).padStart(2,'0');
const trainingVenue=(d,arena)=>d.group==='fighter'?d.hero%venues.length:arena;
function openTutorial(tab='learn',reference=false,index){
 if(!reference&&(link||mode!=='home'||!ensureWorld()))return;
 if(index===undefined)index=Math.max(0,drillList.findIndex(d=>!completedDrills.has(d.id)));
 const page={reference,index,hero:reference?picks[me]:preference,venue:reference?currentVenue():homeArena};
 function show(tab,focus){
   if(reference&&tab==='learn')return;
   const tabs=[
     ['learn','target','Lessons'],['roster','mask','Fighters'],
     ['keys','book','Controls'],['stages','join','Arenas & modes'],
     ['invite','swords','Online']
   ].filter(([t])=>t!=='learn'||!reference);
   const tabId=t=>'t'+t[0].toUpperCase()+t.slice(1);
   const head='<div class="tTabs">'+tabs.map(([t,s,label])=>'<button id="'+tabId(t)+'" aria-pressed="'+(t===tab)+'">'+icon(s)+label+'</button>').join('')+'</div>';
   modal(reference?'Quick reference':'Tutorial',head+'<div id="tBody"></div>',reference?pauseMenu:hideModal);
   panel.classList.add('tutorial');
   for(const [t] of tabs)on(tabId(t),()=>show(t,tabId(t)));
   const choose=i=>{page.index=i;show('learn','tStart')};
   if(tab==='learn')lessonPicker(page,choose);
   if(tab==='roster')fighterGuide(page,choose);
   if(tab==='keys')controlGuide();
   if(tab==='stages')arenaGuide(page);
   if(tab==='invite')onlineGuide(reference);
   if(focus)$(focus).focus({preventScroll:true})
 }
 show(tab)
}
function lessonPicker(page,choose){
 const {index}=page,d=drillList[index],n=completedDrills.size;
 const groups={0:'First steps',4:'Defense & timing'};
 const rows=drillList.map((l,i)=>{
   const heading=groups[i]||(l.slot===0&&roster[l.hero].name);
   const done=completedDrills.has(l.id);
   return (heading?'<div class="tGroup">'+heading+'</div>':'')+
     '<button id="lesson'+i+'" aria-pressed="'+(index===i)+'" class="'+(done?'tDone':'')+'">'+
     '<span>'+lessonNo(i)+'</span>'+l.title+(done?'<b aria-label="Completed">✓</b>':'')+'</button>'
 }).join('');
 const hero=roster[d.hero].name;
 $('tBody').innerHTML='<div class="tGrid">'+
   '<section class="tCourse"><div class="tCount">Completed <b>'+n+' / '+drillList.length+'</b></div>'+
   '<div class="tProgress"><i style="width:'+100*n/drillList.length+'%"></i></div><div id="tList">'+rows+'</div></section>'+
   '<section class="tLesson" style="--tone:'+tones[d.hero]+'">'+
   '<div id="tFilm"><span>'+hero+' <small>vs</small> '+roster[d.rival].name+'</span><button id="tPlay"></button><div id="tDemoCue"></div></div>'+
   '<div class="tHeadline"><span class="eyebrow">Lesson '+lessonNo(index)+'</span>'+
   '<strong>'+d.title+'</strong></div>'+
   '<div class="tKeys"><kbd>'+d.keys+'</kbd><span>Touch · '+d.touch+'</span></div>'+
   '<p>'+d.tip+'</p>'+action('tStart',icon('target')+'Try it'+(d.timed?' · 0.35×':''))+
   '</section></div>';
 const list=$('tList'),active=$('lesson'+index);
 const target=active.offsetTop-list.clientHeight*.35;
 const start=Array.from(list.children).find(el=>el.offsetTop>=target);
 list.scrollTop=target>0&&start?start.offsetTop:0;
 drillList.forEach((_,i)=>on('lesson'+i,()=>choose(i)));
 on('tStart',()=>launchDrill(index));
 runFilm(index,trainingVenue(d,homeArena))
}
// Use a second instance of the lesson for the demonstration. No stored video,
// synthetic hit events, player inputs, sound or completion writes.
function runFilm(index,venue){
 const stage=$('tFilm'),canvas=$('arena'),d=drillList[index];
 const play=$('tPlay'),reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let active=!reduced,run=createDrill(index),tick=0,elapsed=0,seen=0,hold=0,last=0,size='',reset=true;
 const film=tutorialFilm={};
 stage.prepend(canvas);canvas.setAttribute('aria-label','Demonstration · '+d.title);
 function toggle(){
   play.innerHTML=active?icon('pause'):'<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M9 5 26 16 9 27Z"/></svg>';
   play.setAttribute('aria-label',active?'Pause preview':'Play preview')
 }
 toggle();on('tPlay',()=>{active=!active;last=0;toggle()});
 if(!window.THREE)return;
 const advance=()=>run.tick(drillExample(index,tick++));
 if(reduced)while(!run.done&&!run.miss)advance();
 function draw(now){
   if(film!==tutorialFilm)return;
   film.frame=requestAnimationFrame(draw);
   const w=stage.clientWidth,h=stage.clientHeight,newSize=w+'x'+h;
   if(document.hidden||!w||!h||(!active&&!reset&&size===newSize))return;
   size=newSize;
   const dt=last&&active?clamp((now-last)/1000,0,.2):0;last=now;
   const start=run.g.t;
   if(run.done||run.miss){
     hold+=dt;
     if(hold>=.85){
       run=createDrill(index);tick=seen=elapsed=hold=0;reset=true
     }
   }else{
     elapsed+=dt*(d.timed ? .35 : .7);
     while(elapsed>=STEP&&!run.done&&!run.miss){advance();elapsed-=STEP}
   }
   for(const f of run.g.fx)if(f.id>seen){world.collision(f);seen=f.id}
   const view=exhibitView(run.g,w/h,{id:d.move||d.id,combo:d.slot===3});
   world.draw(run.g,0,reset?0:run.g.t-start,reset,view,venue);reset=false;
   label($('tDemoCue'),run.done?d.keys:run.cue)
 }
 film.frame=requestAnimationFrame(draw)
}

function notes(rows){
 return rows.map(r=>'<article><strong>'+r.title+'</strong><div>'+r.body+'</div></article>').join('')
}
function controlGuide(){
 const combat=handbook.topics[0];
 $('tBody').innerHTML='<div class="tColumns"><section><div class="eyebrow">Keyboard & mouse · Touch</div>'+
   handbook.controls.map(c=>'<article><div class="tControls"><strong>'+c.action+'</strong><kbd>'+c.key+'</kbd><small>'+c.touch+'</small></div><div>'+c.help+'</div></article>').join('')+
   '</section><section><div class="eyebrow">'+combat.title+'</div>'+notes(combat.rows)+'</section></div>'
}
function fighterGuide(page,choose){
 $('tBody').innerHTML='<div class="tFaces">'+roster.map((h,i)=>
   '<button id="tHero'+i+'" style="--tone:'+tones[i]+'">'+(faces[i]?'<img alt="" src="'+faces[i]+'">':'')+h.name+'</button>').join('')+'</div><div id="tProfile"></div>';
 function detail(hero){
   page.hero=hero;
   roster.forEach((_,i)=>$('tHero'+i).setAttribute('aria-pressed',String(i===hero)));
   const f=roster[hero],guide=handbook.fighters[hero],profile=$('tProfile');
   profile.style.setProperty('--tone',tones[hero]);
   const moves=[...f.skills,{name:f.finisher,id:finals[hero].icon}];
   profile.innerHTML='<section><div class="tName">'+f.name+' <small>'+f.title+'</small></div>'+
     '<div class="tStats">'+f.life+' HP · '+f.speed+' m/s · Reach '+f.reach+' m</div>'+
     notes([{title:'Game plan',body:guide.plan},
            {title:'How to defend',body:guide.defend}])+
     '<article><strong>Counter · '+counterNames[hero]+'</strong>Shift → J · Dodge → Strike</article></section>'+
     '<section>'+moves.map((m,i)=>{
       const caption=i===3?'Combo finisher':m.cost+' stamina · '+m.cd+'s cooldown';
       const body=mark(m.id)+'<span><strong>'+m.name+'</strong><span>'+(i===3?guide.finish:guide.skills[i])+'</span><small>'+caption+'</small></span><kbd>'+(keys[i]||'J ×3')+'</kbd>';
       return page.reference?'<div class="move">'+body+'</div>':'<button class="move" id="tSkill'+i+'">'+body+'</button>'
     }).join('')+(page.reference?'':'<p class="sub">Choose a move to see it in action and practice it.</p>')+'</section>';
   if(!page.reference)moves.forEach((_,slot)=>on('tSkill'+slot,()=>choose(drillList.findIndex(d=>d.hero===hero&&d.slot===slot))))
 }
 roster.forEach((_,i)=>on('tHero'+i,()=>detail(i)));detail(page.hero)
}
function arenaGuide(page){
 const modes=handbook.topics[1],title='Arenas';
 const places=venues.map((v,i)=>({title:venueName(i),body:handbook.arenas[i]}));
 $('tBody').innerHTML='<div class="tColumns"><section>'+(page.reference?'':arenaMarkup(title))+
   '<div id="tPlaces">'+notes(places)+'</div></section>'+
   '<section><div class="eyebrow">'+modes.title+'</div>'+notes(modes.rows)+'</section></div>';
 if(page.reference)return;
 function select(i){
   page.venue=i;
   Array.from($('tPlaces').children).forEach((a,j)=>a.hidden=j!==i)
 }
 select(page.venue);
 showVenues(page.venue,select);
 panel.classList.remove('journey');
}
function onlineGuide(reference){
 const rows=handbook.topics[2].rows;
 $('tBody').innerHTML='<div class="tColumns"><section><div class="eyebrow">Invite a friend</div>'+notes(rows.slice(0,4))+
   (reference?'':action('tHost',icon('swords')+'Set up a duel'))+
   '</section><section><div class="eyebrow">Connection & rematches</div>'+notes(rows.slice(4))+'</section></div>';
 if(!reference)on('tHost',hostMenu)
}

function clearCoach(){
 $('coachHud')?.remove();game.classList.remove('practicing');
 game.querySelectorAll('.tHint').forEach(b=>b.classList.remove('tHint'));coach=null
}
function backToLessons(){
 const {index,first}=coach;
 if(first){menu();first.go();return}
 menu();openTutorial('learn',false,index)
}
function repeatDrill(){launchDrill(coach.index,coach.slow,coach.first)}
function nextDrill(){
 if(coach.index+1===drillList.length)backToLessons();
 else launchDrill(coach.index+1)
}
// The first lesson. A new player is asked once, before the first match, and go() opens what they had chosen.
const firstRecord='dusk.first.v1';
let firstAsked=false;
try{firstAsked=!!localStorage.getItem(firstRecord)}catch{}
function offerFirst(go){
 const played=completedDrills.size||bestRecord||readCareer().fighters.some(f=>f.matches);
 if(firstAsked||played){go();return}
 firstAsked=true;
 try{localStorage.setItem(firstRecord,'1')}catch{}
 modal('New here?','<p>Strike, block and parry. Three short exercises, then you fight.</p>'+
   action('firstLearn','Learn in one minute')+action('firstSkip','Skip',true));
 on('firstLearn',()=>launchFirst(0,go));on('firstSkip',()=>{hideModal();go()})
}
function launchFirst(step,go){
 // Defense is about timing, so both of its steps start in slow motion.
 launchDrill(firstSteps[step].index,step>0,{step,go})
}
// Between two steps, show what comes next. Nothing moves until the player has read it.
function firstResult(){
 const {index,run,slow,first:{step,go}}=coach,last=step===firstSteps.length-1;
 if(run.done&&last){
   modal('You are ready','<p>Guard stops a strike, a late Guard parries it, and a feint or a skill opens a Guard.</p>'+
     action('firstPlay','Play')+action('firstHome','Main menu',true),menu);
   on('firstPlay',backToLessons);on('firstHome',menu);return
 }
 const n=run.done?step+1:step,d={...drillList[firstSteps[n].index],...firstSteps[n]};
 modal(run.done?'Well done':'Try again','<div class="eyebrow">'+(n+1)+' of '+firstSteps.length+' · '+d.title+'</div>'+
   (run.miss?'<p>'+run.cue+'</p>':'')+'<p>'+d.tip+'</p>'+
   '<div class="tKeys"><kbd>'+d.keys+'</kbd><span>Touch · '+d.touch+'</span></div>'+
   action('firstNext',run.done?'Continue':slow?'Retry':'Retry in slow motion')+action('firstSkip','Skip lesson',true),menu);
 on('firstNext',()=>run.done?launchFirst(n,go):launchDrill(index,true,{step,go}));on('firstSkip',backToLessons)
}
function launchDrill(index,slow=drillList[index].timed,first=null){
 if(link||(!coach&&mode!=='home')||!ensureWorld())return;
 clearCoach();solo=null;
 const step=first&&firstSteps[first.step],d={...drillList[index],...step};
 coach={index,slow,first,run:createDrill(index,step?.riposte),venue:trainingVenue(d,homeArena)};
 picks=[d.hero,d.rival];
 game.classList.add('practicing');
 start(0);
 const end=index===drillList.length-1;
 game.insertAdjacentHTML('beforeend','<section id="coachHud" aria-label="Lesson controls">'+
   '<div class="tBar"><button id="coachMenu">'+icon('book')+(first?'Skip lesson':'Lessons')+'</button>'+
   '<button id="coachSpeed" title="Change speed" aria-label="Slow motion"></button>'+
   '<button id="coachRetry">Retry</button>'+(first?'':'<button id="coachSkip">'+(end?'Done':'Skip')+'</button>')+'</div>'+
   '<div class="tAdvice"><div class="tObjective"><b>'+(first?first.step+1+' of '+firstSteps.length:lessonNo(index))+' · '+d.title+'</b><kbd>'+d.keys+'</kbd>'+
   (d.title===d.touch?'':'<span>'+d.touch+'</span>')+'</div><div id="coachTip">'+d.tip+'</div></div>'+
   '<div id="coachCue" role="status">'+coach.run.cue+'</div></section>');
 function rate(){
   $('coachSpeed').textContent=coach.slow?'0.35×':'1×';
   $('coachSpeed').setAttribute('aria-pressed',String(!!coach.slow))
 }
 rate();on('coachMenu',backToLessons);if(!first)on('coachSkip',nextDrill);on('coachRetry',repeatDrill);
 on('coachSpeed',()=>{coach.slow=!coach.slow;rate();$('arena').focus({preventScroll:true})});
 const touch=document.querySelectorAll('.touchkeys button');
 ['Strike','Bow','Guard','Dodge','Jump'].forEach((name,i)=>{
   if(d.touch.includes(name))touch[i].classList.add('tHint')
 });
 if(d.touch.includes('Stick'))$('stick').classList.add('tHint');
 if(d.slot<3)$('cast'+d.slot).classList.add('tHint')
}
function coachPause(){
 const first=coach.first;
 modal('Lesson paused','<p>'+(first&&firstSteps[first.step].tip||drillList[coach.index].tip)+'</p>'+action('resume','Resume')+
   action('showHelp','Quick reference',true)+action('repeat','Restart lesson',true)+
   action('toggle',muted?'Enable sound':'Mute sound',true)+action('quit',first?'Skip lesson':'Back to lessons',true),resume);
 on('resume',resume);on('repeat',repeatDrill);on('quit',backToLessons);
 on('showHelp',()=>openTutorial('keys',true));on('toggle',()=>{toggleSound();coachPause()})
}
function updateCoach(now){
 const {index,run}=coach;
 label($('coachCue'),run.cue);
 if(!run.done&&!run.miss)return false;
 if(coach.resultAt===undefined){
   coach.resultAt=now+550;
   if(run.done){
     completedDrills.add(drillList[index].id);
     try{localStorage.setItem(lessonRecord,JSON.stringify([...completedDrills]))}catch{}
   }
   $('coachCue').classList.add(run.done?'tWin':'tMiss')
 }
 if(now<coach.resultAt)return false;
 mode='over';clearControls();stopScore();
 if(coach.first){firstResult();return true}
 const d=drillList[index],next=drillList[index+1],finished=completedDrills.size===drillList.length;
 const title=run.done?(finished?'All lessons complete':'Lesson complete'):'Try again';
 const feedback=run.done?completedDrills.size+' of '+drillList.length+' complete':run.cue;
 const advance=run.done&&next;
 modal(title,'<div class="eyebrow">'+lessonNo(index)+' · '+d.title+'</div><p>'+feedback+'</p>'+
   (run.miss?'<p>'+d.tip+'</p>':'')+(advance?action('tNext','Next · '+next.title):'')+
   action('tRetry',run.done?'Practice again':'Retry',!!advance)+
   (run.miss&&!coach.slow?action('tSlow','Try in slow motion',true):'')+
   action('tReturn','Back to lessons',true),backToLessons);
 if(advance)on('tNext',nextDrill);
 if($('tSlow'))on('tSlow',()=>launchDrill(index,true));
 on('tRetry',repeatDrill);on('tReturn',backToLessons);
 return true
}
