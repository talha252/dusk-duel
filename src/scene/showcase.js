// Each fighter's names, colors and texts live in roster.js.
const counterNames=roster.map(r=>r.counter);
const tones=roster.map(r=>r.tone);
const glyphs={
 called:'M16 4a12 12 0 1 0 .01 0M16 10a6 6 0 1 0 .01 0M16 15a1 1 0 1 0 .01 0M24 8l5-5M25 3h4v4',
 nap:'M3 24h26M5 24v-6h14a5 5 0 0 1 5 5M5 18a3 3 0 1 1 6 0M17 4h6l-6 7h6M25 11h4l-4 5h4',
 sauce:'M13 3h6v5l3 5v15H10V13l3-5zM10 17h12M13 8h6M4 29q4-3 8 0M20 29q4-3 8 0',
 crescendo:'M3 16 27 6M3 16l24 10M29 4v24M8 14v4M15 11v10M22 8v16',
 note:'M11 23a4 4 0 1 0 .01 0M15 23V5l11-2v6l-11 2M3 4l6 6M9 4l-6 6M23 19l6 6M29 19l-6 6',
 encore:'M26 16a10 10 0 1 1-4-8M22 3v6h6M13 12v8l7-4z',
 deal:'M16 4v24M10 28h12M5 9h22M5 9 1 18h8zM27 9l-4 9h8zM1 18a4 4 0 0 0 8 0M23 18a4 4 0 0 0 8 0',
 horon:'M8 9a2 2 0 1 0 .01 0M16 7a2 2 0 1 0 .01 0M24 9a2 2 0 1 0 .01 0M2 6l5 8 9-3 9 3 5-8M8 14v6l-3 6M8 20l4 5M16 11v8l-3 7M16 19l4 7M24 14v6l-4 5M24 20l3 6M3 30h26',
 proper:'M4 26 20 10l3 3L7 29zM18 8l5-4 5 5-4 5M4 12a8 8 0 0 1 9-7M10 2l3 3-3 3',
 signed:'M5 4h16l6 6v18H5zM21 4v6h6M10 15l4 4 8-8M10 24h12',
 planned:'M5 4h22v24H5zM9 10l2 2 4-4M9 17l2 2 4-4M9 24l2 2 4-4M19 11h5M19 18h5M19 25h5',
 chord:'M4 28 20 12M17 9l6 6M21 5a4 4 0 0 1 6 6l-3 3-6-6zM7 19l6 6M27 20v7M23 22v5M19 24v3',
 victory:'M8 4h16v6c0 6-4 10-8 10S8 16 8 10ZM8 7H3v2q0 7 7 7M24 7h5v2q0 7-7 7M16 20v5m-5 3h10m-8 0 3-3 3 3',
 mirror:'M14 3 4 6v9q1 8 10 13l4-3M14 9v12M29 20H18l9-11m-6 1 6-1 1 6',
 flash:'M3 25 16 13l-4-1L29 4 18 16l4 1L3 25ZM4 9h6M19 24h9',
 cleave:'M16 3v5m-5 0h10M13 8v10l3 6 3-6V8M9 20l-6 6h8m12-6 6 6h-8',
 fan:'M16 27V4m-4 4 4-4 4 4M12 24 3 10v6m0-6 6 2M20 24l9-14v6m0-6-6 2',
 recoil:'M6 24Q0 11 14 6m-5-3 5 3-4 5M12 24l16-12m-7-1 7 1-1 7M16 14q8 2 8 11',
 snare:'M4 13 16 6l12 7-12 8zM4 13v8l12 7 12-7v-8M10 10l12 7m0-7-12 7M16 21v7',
 fangs:'M5 23Q3 12 15 3l-4 13-4 5m1-1 5 3M7 22l-2 5M27 23q2-11-10-20l4 13 4 5m-1-1-5 3m6-1 2 5',
 veil:'M2 11h9M5 17h7M2 23h7M18 3l-5 10 9-4 7 4-5-10ZM14 16l7 4 7-4-1 7-6 5-6-5Z',
 dance:'M5 18A11 11 0 0 1 21 6l-6 3M27 14A11 11 0 0 1 11 26l6-3M3 25 21 10l7-3-3 6L3 25',
 solar:'M6 18a10 10 0 1 1 20 0M3 22h9l4 6 4-6h9M16 3v16m-5-6 5 6 5-6',
 frost:'M16 2v28M4 9l24 14M4 23 28 9M12 6l4 4 4-4m0 20-4-4-4 4M5 14l4-2-1-5m19 11-4 2 1 5M8 25l1-5-4-2m19-11-1 5 4 2',
 phantom:'M4 5l8 4 15 19-8-5zM28 5l-8 4-3 4m-4 6L5 28l8-5 2-3m5-3 8-12',
 quarters:'M3 28h26M6 28V19M13 28V14M20 28V10M27 28V4m-4 4 4-4 4 4',
 promotion:'M4 23 2 8l8 6 6-10 6 10 8-6-2 15ZM5 28h22',
 deadline:'M16 6a11 11 0 1 0 .01 0M16 10v7l5 3M12 2h8',
 drift:'M4 28C4 14 11 8 25 7M11 28c0-9 5-13 14-14M21 2l5 5-5 5',
 rollback:'M8 10a11 11 0 1 1-3 9M7 3v8h8M16 11v6l5 3',
 bass:'M16 10a6 6 0 1 0 .01 0M16 14a2 2 0 1 0 .01 0M7 5a15 15 0 0 0 0 22M25 5a15 15 0 0 1 0 22',
 calm:'M16 2c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11M4 24q6-4 12 0t12 0M8 29q4-3 8 0t8 0',
 ahead:'M3 8l7 8-7 8M11 8l7 8-7 8M22 5l7 5v12l-7 5',
 ideas:'M6 21a3 3 0 1 0 .01 0M16 5a3 3 0 1 0 .01 0M26 19a3 3 0 1 0 .01 0M8 21l7-10M18 10l6 9M9 25l14-2',
 ember:'M5 28 17 16M4 21l3 4 4 3M20 3c1 5 8 7 8 14a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 3 2 3 4 2-3 2-7 0-11Z',
 camp:'M4 27 28 20M4 20l24 7M16 3c1 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 2 3 2-2 2-5 1-8Z',
 zip:'M3 5 25 18M3 5v5M3 5h5M25 18a4 4 0 1 1-4 4M12 10v8l-4 5M12 18l7 1 4 5M14 7a2 2 0 1 0 .01 0',
 flare:'M16 13V3M16 19v10M13 16H3M19 16h10M13.5 13.5 7 7M18.5 18.5 25 25M18.5 13.5 25 7M13.5 18.5 7 25M16 14a2 2 0 1 0 .01 0',
 wave:'M2 27q5-3 9 0t9 0 10 0M3 22C4 11 12 4 22 6q7 2 7 9-3-4-7-3-5 2-4 9M24 12v4m-4 0-2 3',
 afloat:'M16 9v19M16 9a3 3 0 1 1 .01 0M10 13h12M4 19q1 9 12 9 11 0 12-9M4 19l-2 4m2-4 4 3M28 19l2 4m-2-4-4 3',
 riptide:'M29 6C18 3 6 7 6 16q0 9 9 9 8 0 8-7 0-5-6-5-4 0-4 4M2 27h9M20 28h9M29 6l-5-4m5 4-4 4',
 storm:'M8 17a6 6 0 0 1 1-12 8 8 0 0 1 15 2 5 5 0 0 1 0 10M17 12l-5 9h6l-4 9M7 21l-2 5M26 21l-2 5',
 checkmate:'M16 2v6m-3-3h6M9 29h14M11 25h10l-1-9q5-3 2-6-6-3-12 0-3 3 2 6Z',
 send:'M3 14 29 3 19 29l-5-10ZM14 19 29 3',
 eureka:'M11 22c0-4-4-5-4-11a9 9 0 0 1 18 0c0 6-4 7-4 11ZM12 26h8M14 30h4M16 22v-7l-3-3m3 3 3-3'
};
const mark=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+glyphs[id]+'"/></svg>';
const keys=['Q','E','R'];
const school=roster.map(r=>['Counter & close','Ranged control','Speed & combos'][r.style]);
let faces=[];
const chooseMarkup=(taken=-1)=>'<div class="segment roster">'+roster.map((s,j)=>{
 const photo=mode==='lobby'&&faces.length?'<img alt="" data-portrait="'+j+'" style="visibility:hidden">':
   faces[j]?'<img alt="" src="'+faces[j]+'">':'';
 return '<button id="pick'+j+'" style="--tone:'+tones[j]+'" aria-pressed="'+(preference===j)+'"'+(taken===j||ranked&&s.made?' disabled':'')+'>'+photo+s.name+'<span>'+(taken===j?'Taken':s.title.replace('The ',''))+'</span></button>'
}).join('')+'</div>';
function chooser(cb){
 roster.forEach((_,j)=>on('pick'+j,()=>{
   if(preference===j)return;
   selectFighter(j);
   roster.forEach((_,k)=>$('pick'+k).setAttribute('aria-pressed',String(k===j)));cb()
 }));cb();
 // A cold roster can take longer than the pairing timeout on a slow phone.
 // Send the choice first, then paint one portrait per frame while still here.
 const photos=[...panel.querySelectorAll('img[data-portrait]')];
 if(!photos.length)return;
 const next=()=>{
   const img=photos.shift();
   if(!img?.isConnected)return false;
   img.src=faces[img.dataset.portrait];img.style.visibility='';
   return true
 };
 if(pan)pan.portrait=next;
 else requestAnimationFrame(function paint(){
   if(next()&&photos.length)requestAnimationFrame(paint)
 })
}
const finals=roster.map((r,h)=>({...moveTable[h].chain[3],icon:r.finisherIcon,desc:r.finisherText}));
function chainMove(hero){
 const a=finals[hero],chain=moveTable[hero].chain;
 const lead=chain.slice(1,3).reduce((sum,v)=>sum+Math.ceil(v.duration/STEP)*STEP,0);
 const duration=lead+a.duration;
 return {...a,combo:true,name:roster[hero].finisher,duration,impact:(lead+a.duration*a.impact)/duration,range:2.3}
}
function lesson(hero,slot){
 if(slot<3)return roster[hero].skills[slot];
 if(slot===3)return chainMove(hero);
 if(slot===4)return {id:'counter',name:counterNames[hero],range:2.05,impact:.55,duration:.78};
 return {id:'feint',name:'Feint',range:2.25,impact:.40,duration:.5}
}
function quickProfile(){
 const s=roster[preference];
 $('quick').innerHTML='<b style="color:'+tones[preference]+'">'+school[preference]+'</b> · '+s.life+' HP<div class="quickMove">'+mark(finals[preference].icon)+'<div><strong>'+s.finisher+'</strong> · Tap Strike three times in rhythm.</div><kbd>J ×3</kbd></div>'+s.skills.map((m,j)=>'<div class="quickMove">'+mark(m.id)+'<div><strong>'+m.name+'</strong> · '+m.desc+'</div><kbd>'+keys[j]+'</kbd></div>').join('')
}
// Record combat at 60 Hz. The celebration is a display-only scene, just as in a match.
function sequence(hero,slot,rival){
 if(!roster[rival]||rival===hero)rival=hero?0:1;
 const d=createDuel([hero,rival]),g=d.g,frames=[];
 if(slot===6){
   const duration=moves[whoseMoves(hero)].win.loop[1]/10;
   g.stage='result';g.winner=0;g.score=[2,0];
   for(let i=0;i<=duration*60;i++)frames.push(victoryFrame(g,i/60));
   return {frames,at:0,move:{...victoryMoves[hero],id:'victory',duration}}
 }
 const move=lesson(hero,slot),id=move.id,at=id==='rollback'?62:20;
 g.stage='fight';g.players[0].z=move.range/2;g.players[1].z=-move.range/2;
 if(id==='camp'||id==='nap')g.players[0].hp-=24;
 for(let i=0;i<at+Math.ceil((move.duration+({deadline:1.4,wave:1.3,afloat:1.5,riptide:1.2,ember:2.6,camp:3.1,encore:1.9}[id]||.78))*60);i++){
   const a=STILL(),b=STILL();
   if(slot===4){
     b.atk=i===at;a.dash=i===at+12;a.x=a.dash?1:0;a.atk=i===at+16
   }else if(slot===5){
     a.atk=i===at;a.guard=a.guardTap=i===at+8;b.guard=i>=at+10&&i<=at+23
   }else if(move.combo)a.atk=[0,19,50].includes(i-at);
   // An Encore needs something to repeat: Crescendo first, then again.
   else if(id==='encore')a.skill=i===at?0:i===at+60?slot:-1;
   else if(i===at)a.skill=slot;
   if(move.id==='mirror')b.bow=i<at+19;
   if(move.id==='cleave')b.guard=true;
   if(move.id==='veil')b.bow=i<at;
   // Show what each guest skill is for: a guard to pass, a hit to undo, a strike to answer.
   if(id==='drift'||id==='sauce'||id==='note'||id==='proper')b.guard=true;
   if(id==='deal')b.atk=[at+8,at+27].includes(i);
   if(id==='calm'||id==='called'){b.atk=i===at+6;a.atk=g.players[0].counter>0}
   if(id==='promotion'){a.z=+(i>at+42&&i<at+62);a.atk=i===at+62}
   if(id==='afloat'){b.atk=[24,62].includes(i-at);a.atk=i===at+66}
   if(id==='riptide')a.atk=i===at+43;
   if(id==='rollback'&&i<at){a.z=+(i<26);b.atk=i===22}
   d.tick([a,b]);
   const frame=JSON.parse(JSON.stringify(g));
   for(const f of g.fx)if(f.type==='trace'&&f.at===g.t){
     const actor=frame.players[f.i],spec=moveSpec(actor);
     if(spec?.id===f.move)actor.phase=spec.hits[f.part]
   }
   frames.push(frame)
 }
 return {frames,at,move}
}
function exhibitView(g,aspect,move,turn=0){
 const [p,q]=g.players;
 const dx=p.x-q.x,dz=p.z-q.z,span=Math.hypot(dx,dz);
 const angle=1.91+turn+(move.id==='veil'?.31:0);
 const dy=move.id==='recoil'||move.id==='frost'?1.39:move.combo?1.23:1.08;
 const minDist=move.id==='recoil'||move.id==='frost'?4.4:move.combo?3.85:3.2;
 const dist=Math.max(minDist,(span+2.55)/Math.max(.66,aspect)*1.07);
 return {angle,distance:dist,height:dy+dist*.215,target:new THREE.Vector3((p.x+q.x)/2,dy,(p.z+q.z)/2)}
}
let demo=null;
function endDemo(){
 if(!demo)return;
 const {leave}=demo;
 cancelAnimationFrame(demo.animation);demo=null;leave?.();
 game.prepend($('arena'));panel.classList.remove('dojo','market');
 $('arena').setAttribute('aria-label','Third-person duel')
}
function fighters(){
 if(!ensureWorld())return;
 modal('Fighters & moves',chooseMarkup()+'<div class="training"><div><div id="stage"><div id="caption"></div><div id="rotate">Drag to rotate</div><button id="watchFilm"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m7 4 21 12L7 28Z" fill="currentColor"/></svg>Watch intro</button></div>'+
   '<div class="player"><button id="motion" aria-label="Pause preview">'+icon('pause')+'</button><input aria-label="Animation position" id="seek" type="range" min="0" value="0" step="1"><button id="speed" title="Playback speed">0.5×</button></div><div id="stats"></div>'+
   '<div id="lessons"><button id="view4"><b>Counter</b><kbd>Shift → J</kbd></button><button id="view5"><b>Feint</b><kbd>J → F</kbd></button>'+
   '<button id="view6"><b>Victory</b>'+mark('victory')+'</button></div><div id="hint" aria-live="polite"></div></div>'+
   '<div class="moves"><div id="intro"></div><div id="deck"></div></div></div>'+
   '<div class="spar"><label for="cpu">Rival<select id="cpu"></select></label>'+action('useHero','Host duel',true)+action('tryHero','Practice')+'</div>');
 panel.classList.add('dojo');
 const canvas=$('arena'),stage=$('stage'),slider=$('seek');
 stage.prepend(canvas);canvas.setAttribute('aria-label','Move preview. Drag to rotate.');
 const d=demo={animation:0,last:0,active:!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,rate:.5,time:0,turn:0,reset:true,slot:0};
 function replay(j){
   Object.assign(d,sequence(preference,j,sparring),{time:0,slot:j,reset:true,last:0,seen:0});
   slider.max=d.frames.length-1;slider.value=0;
   if(!d.active){
     if(j===6)d.time=d.frames.length-1;
     else{
       const target=d.frames.findIndex(g=>g.fx.some(e=>e.i===0&&e.at===g.t&&
         (j===5?e.type==='feint':j===4?e.type==='trace'&&e.counter:e.type===d.move.id||e.move===d.move.id)));
       d.time=target>=0?target+(j===5?4:0):d.at+Math.ceil(d.move.duration*d.move.impact*60)
     }
     slider.value=d.time
   }
   label($('hint'),j===6?d.move.desc:j===4?'Dodge just before impact. Tap Strike as the blade glints.':j===5?'Tap Guard within 200 ms of starting a strike. Recovery takes 200 ms.':'');
   for(let i=0;i<7;i++)$('view'+i).setAttribute('aria-pressed',String(i===j))
 }
 function motion(active){
   d.active=active;
   $('motion').innerHTML=active?icon('pause'):'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m9 5 17 11L9 27Z" fill="currentColor"/></svg>';
   $('motion').setAttribute('aria-label',active?'Pause preview':'Play preview')
 }
 chooser(()=>{
   const s=roster[preference];
   panel.style.setProperty('--tone',tones[preference]);
   $('intro').innerHTML='<b>'+s.title+'</b><span>'+ownArm(preference).name+' · '+school[preference]+'</span>';
   $('stats').innerHTML=[['Health',s.life],['Speed',s.speed+' m/s'],['Melee',s.power],['Bow',s.arrow]].map(([key,value])=>'<span>'+key+'<strong>'+value+'</strong></span>').join('');
   const fin=chainMove(preference);
   $('deck').innerHTML='<button id="view3" class="move finisher">'+mark(fin.icon)+'<span><strong>'+fin.name+'</strong><span>'+fin.desc+'</span><small>Combo finisher · Tap Strike in rhythm</small></span><kbd>J ×3</kbd></button>'+s.skills.map((m,j)=>'<button id="view'+j+'" class="move">'+mark(m.id)+'<span><strong>'+m.name+'</strong><span>'+m.desc+'</span><small>'+m.cost+' stamina &nbsp; · &nbsp; '+m.cd+'s cooldown</small></span><kbd>'+keys[j]+'</kbd></button>').join('');
   $('cpu').innerHTML=roster.map((v,i)=>i===preference?'':'<option value="'+i+'">'+v.name+'</option>').join('');
   $('cpu').value=sparring;$('tryHero').textContent='Practice as '+s.name;
   for(let j=0;j<7;j++)on('view'+j,()=>replay(j));
   replay(d.slot===6?6:3);
 });
 $('cpu').onchange=()=>{sparring=Number($('cpu').value);replay(d.slot)};
 motion(d.active);on('motion',()=>motion(!d.active));
 on('speed',()=>{d.rate=d.rate===.5?.25:d.rate===.25?1:.5;$('speed').textContent=d.rate+'×'});
 slider.oninput=()=>{motion(false);d.time=Number(slider.value);d.reset=true};
 let grip;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);grip=e.clientX};
 stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){d.turn-=(e.clientX-grip)*.011;grip=e.clientX}};
 on('tryHero',practice);on('useHero',hostMenu);
 // The stage captures a press to rotate. The button needs its own.
 on('watchFilm',()=>playFilm());$('watchFilm').onpointerdown=e=>e.stopPropagation();
 function render(now){
   if(d!==demo)return;
   d.animation=requestAnimationFrame(render);
   const dt=d.last?clamp((now-d.last)/1000,0,.13):0;d.last=now;
   if(d.active)d.time+=dt*60*d.rate;
   if(d.time>=d.frames.length){d.time=0;d.reset=true}
   const idx=Math.floor(d.time),g=d.frames[idx],w=stage.clientWidth,h=stage.clientHeight;
   if(!w||!h)return;
   if(!d.active&&!d.reset&&d.oldTurn===d.turn&&d.size===w+h)return;
   d.size=w+h;d.oldTurn=d.turn;
   if(d.slot===6){
     label($('caption'),d.move.name);slider.value=idx;
     world.draw(g,0,d.active?dt*d.rate:0,d.reset,{turn:d.turn});d.reset=false;
     return
   }
   const t=(idx-d.at)/60,k=d.move,u=t/k.duration;
   const last={mirror:.88,wave:.5,afloat:.9,riptide:.95,ember:.55,camp:.95,veil:.87,snare:.91,calm:.88,called:.88,deal:.88,proper:.38,nap:.95,deadline:.91}[k.id]||(k.combo?k.impact:k.hits?.at(-1))||k.impact;
   const phase=t<0?'Ready':u<Math.min(.22,k.impact-.07)?'Wind-up':u<last+.09?'Active':u<1?'Recovery':'Reset';
   const actor=g.players[0];
   const contact=g.fx.find(e=>e.i===0&&e.type==='trace'&&g.t-e.at<.055);
   const timing=contact?({heavy:'Heavy hit',hit:'Hit',miss:'Miss',parry:'Parried',block:'Blocked'}[contact.outcome]):
    k.id==='counter'?(actor.counterStrike?'Counter':actor.counter?'Perfect dodge':actor.action==='dash'?'Dodge':t<0?'Ready':u<.4?'Watch the blade':'Reset'):
    k.id==='feint'?(actor.action==='swing'?'Tap Guard':actor.action==='feint'?'Recovery':t<0?'Ready':'Reset'):k.combo&&actor.combo>0?(actor.combo===3?'Finisher':actor.queued?'Queued':actor.phase>=.25?'Tap again':'Strike '+actor.combo):phase;
   label($('caption'),k.name+'  ·  '+timing);slider.value=idx;
   if(d.reset)d.seen=0;
   for(const f of g.fx)if(f.id>d.seen){d.seen=f.id;if(g.t-f.at<.12)world.collision(f)}
   world.draw(g,0,d.active?dt*d.rate:0,d.reset,exhibitView(g,w/h,k,d.turn));d.reset=false
 }
 d.animation=requestAnimationFrame(render)
}
function setupSpecials(hero){
 const node=$('specials');node.style.setProperty('--tone',tones[hero]);
 node.innerHTML=roster[hero].skills.map((m,i)=>'<button id="cast'+i+'" aria-label="'+m.name+'" title="'+m.desc+'">'+mark(m.id)+'<span>'+m.name+'</span><kbd>'+keys[i]+'</kbd><b></b></button>').join('');
 $('breaker').className='';
 for(let j=0;j<3;j++){
    const b=$('cast'+j);
    b.onpointerdown=e=>{e.preventDefault();if(playing())pulses['s'+j]=true};
    if(trainingRun&&roster[hero].skills[j].id==='quarters')trainingVolley(b,j);
    b.onclick=e=>{if(e.detail===0&&playing())pulses['s'+j]=true}
 }
}
function renderSpecials(p){
 const off=unavailable(p);
 document.querySelectorAll('.touchkeys button').forEach((b,j)=>b.classList.toggle('spent',off[j]));
 roster[p.hero].skills.forEach((m,j)=>{
   const b=$('cast'+j),c=p.cool[j];
   const v=c>0?(c<=1?c.toFixed(1):Math.ceil(c)+'s'):p.sp<skillCost(p,j)?'Low':p.rooted&&mobility.includes(m.id)?'Held':'';
   b.classList.toggle('empty',!!v);b.classList.toggle('casting',p.action==='skill'&&p.skill===j);
   label(b.querySelector('b'),v);b.style.setProperty('--left',Math.round(c/skillCooldown(p,j)*100)+'%')
 })
}

function renderBreaker(p){
 const b=$('breaker'),c=p.breakCd,active=canBreak(p)&&state.stage==='fight',low=p.sp<DEFENSE.breakCost;
 b.hidden=state.stage!=='fight';
 b.classList.toggle('empty',c>0||low);b.classList.toggle('available',active);
 label(b.querySelector('b'),c>0?(c<1?Math.max(.1,c).toFixed(1)+'s':Math.ceil(c)+'s'):low?'50 stamina':active?'Guard + Dodge':'Ready');
 b.style.setProperty('--charged',(100-100*c/DEFENSE.breakSeconds).toFixed(1)+'%');

 // Read the host's stun clock, never the interpolated animation phase.
 // A held Guard converts a Dodge press to a breaker, even on cooldown.
 const stunned=state.stage==='fight'&&p.action==='stun';
 const remaining=p.duration-p.elapsed;
 const ready=stunned&&dodgeReady(p);
 const queued=ready&&p.dodgeQueued;
 const release=ready&&!active&&!queued&&held.guard;
 const dodge=ready&&!active&&!queued&&!release&&remaining<=DEFENSE.buffer+1e-9;
 const status=$('status'),touch=$('touch');
 touch.classList.toggle('canEscape',active&&!queued);
 touch.classList.toggle('canRoll',dodge);
 status.classList.toggle('stunned',stunned);
 status.classList.toggle('escapeNow',dodge||active);
 status.classList.toggle('rollQueued',queued);
 if(!stunned)return '';
 status.style.setProperty('--recovery',clamp(p.elapsed/p.duration,0,1)*100+'%');
 return queued?'Dodge queued':active?'Guard + Dodge':release?'Release Guard':dodge?'Dodge now':'Stunned'
}
