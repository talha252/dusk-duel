const counterNames=["Dawn Cut","Crescent Turn","Shadow Fang"];
const tones=['#ff9864','#79e3fc','#d5a2ff'];
const glyphs={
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
 phantom:'M4 5l8 4 15 19-8-5zM28 5l-8 4-3 4m-4 6L5 28l8-5 2-3m5-3 8-12'
};
const mark=id=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+glyphs[id]+'"/></svg>';
const keys=['Q','E','R'];
const school=['Counter & close','Ranged control','Speed & combos'];
const chooseMarkup=(taken=-1)=>'<div class="segment roster">'+roster.map((s,j)=>'<button id="pick'+j+'" style="--tone:'+tones[j]+'" aria-pressed="'+(preference===j)+'"'+(taken===j?' disabled':'')+'>'+s.name+'<span>'+(taken===j?'Taken':s.title.replace('The ',''))+'</span></button>').join('')+'</div>';
function chooser(cb){
 roster.forEach((_,j)=>on('pick'+j,()=>{
   if(preference===j)return;
   const prev=preference;preference=j;
   if(sparring===j)sparring=prev;
   roster.forEach((_,k)=>$('pick'+k).setAttribute('aria-pressed',String(k===j)));cb()
 }));cb()
}
const finals=moveTable.map((t,h)=>({...t.chain[3],desc:[
 'Split a guard with a flaming overhead slash.',
 'Leap back and fire an enchanted ice arrow.',
 'Cross both blades in a double shadow strike.'
][h]}));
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
 $('quick').innerHTML='<b style="color:'+tones[preference]+'">'+school[preference]+'</b> · '+s.life+' HP<div class="quickMove">'+mark(finals[preference].id)+'<div><strong>'+s.finisher+'</strong> · Tap Strike three times in rhythm.</div><kbd>J ×3</kbd></div>'+s.skills.map((m,j)=>'<div class="quickMove">'+mark(m.id)+'<div><strong>'+m.name+'</strong> · '+m.desc+'</div><kbd>'+keys[j]+'</kbd></div>').join('')
}
// Run the actual match simulation at 60 Hz, then display any instant on demand.
function sequence(hero,slot,rival){
 if(!roster[rival]||rival===hero)rival=[1,0,0][hero];
 const d=createDuel([hero,rival]),g=d.g,move=lesson(hero,slot),at=20,frames=[];
 g.stage='fight';g.players[0].z=move.range/2;g.players[1].z=-move.range/2;
 for(let i=0;i<at+Math.ceil((move.duration+.78)*60);i++){
   const a=STILL(),b=STILL();
   if(slot===4){
     b.atk=i===at;a.dash=i===at+12;a.x=a.dash?1:0;a.atk=i===at+16
   }else if(slot===5){
     a.atk=i===at;a.guard=a.guardTap=i===at+8;b.guard=i>=at+10&&i<=at+23
   }else if(move.combo)a.atk=[0,19,50].includes(i-at);
   else if(i===at)a.skill=slot;
   if(move.id==='mirror')b.bow=i<at+19;
   if(move.id==='cleave')b.guard=true;
   if(move.id==='veil')b.bow=i<at;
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
 cancelAnimationFrame(demo.animation);demo=null;
 game.prepend($('arena'));panel.classList.remove('dojo');
 $('arena').setAttribute('aria-label','Third-person duel')
}
function fighters(){
 if(!ensureWorld())return;
 modal('Fighters & moves',chooseMarkup()+'<div class="training"><div><div id="stage"><div id="caption"></div><div id="rotate">Drag to rotate</div></div>'+
   '<div class="player"><button id="motion" aria-label="Pause preview">'+icon('pause')+'</button><input aria-label="Animation position" id="seek" type="range" min="0" value="0" step="1"><button id="speed" title="Playback speed">0.5×</button></div><div id="stats"></div><div id="lessons"><button id="view4"><b>Counter</b><kbd>Shift → J</kbd></button><button id="view5"><b>Feint</b><kbd>J → F</kbd></button></div><div id="hint"></div></div>'+
   '<div class="moves"><div id="intro"></div><div id="deck"></div></div></div>'+
   '<div class="spar"><label for="cpu">Rival<select id="cpu"></select></label>'+action('useHero','Host duel',true)+action('tryHero','Practice')+'</div>');
 panel.classList.add('dojo');
 const canvas=$('arena'),stage=$('stage'),slider=$('seek');
 stage.prepend(canvas);canvas.setAttribute('aria-label','Move preview. Drag to rotate.');
 const d=demo={animation:0,last:0,active:!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,rate:.5,time:0,turn:0,reset:true,slot:0};
 function replay(j){
   Object.assign(d,sequence(preference,j,sparring),{time:0,slot:j,reset:true,last:0,seen:0});
   slider.max=d.frames.length-1;slider.value=0;
   const target=d.frames.findIndex(g=>g.fx.some(e=>e.i===0&&e.at===g.t&&
     (j===5?e.type==='feint':j===4?e.type==='trace'&&e.counter:e.type===d.move.id||e.move===d.move.id)));
   if(!d.active)d.time=target>=0?target+(j===5?4:0):d.at+Math.ceil(d.move.duration*d.move.impact*60);
   label($('hint'),j===4?'Dodge just before impact. Tap Strike as the blade glints.':j===5?'Tap Guard within 200 ms of starting a strike. Recovery takes 200 ms.':'');
   for(let i=0;i<6;i++)$('view'+i).setAttribute('aria-pressed',String(i===j))
 }
 function motion(active){
   d.active=active;
   $('motion').innerHTML=active?icon('pause'):'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m9 5 17 11L9 27Z" fill="currentColor"/></svg>';
   $('motion').setAttribute('aria-label',active?'Pause preview':'Play preview')
 }
 chooser(()=>{
   const s=roster[preference];
   panel.style.setProperty('--tone',tones[preference]);
   $('intro').innerHTML='<b>'+s.title+'</b><span>'+school[preference]+'</span>';
   $('stats').innerHTML=[['Health',s.life],['Speed',s.speed+' m/s'],['Melee',s.power],['Bow',s.arrow]].map(([key,value])=>'<span>'+key+'<strong>'+value+'</strong></span>').join('');
   const fin=chainMove(preference);
   $('deck').innerHTML='<button id="view3" class="move finisher">'+mark(fin.id)+'<span><strong>'+fin.name+'</strong><span>'+fin.desc+'</span><small>Combo finisher · Tap Strike in rhythm</small></span><kbd>J ×3</kbd></button>'+s.skills.map((m,j)=>'<button id="view'+j+'" class="move">'+mark(m.id)+'<span><strong>'+m.name+'</strong><span>'+m.desc+'</span><small>'+m.cost+' stamina &nbsp; · &nbsp; '+m.cd+'s cooldown</small></span><kbd>'+keys[j]+'</kbd></button>').join('');
   $('cpu').innerHTML=roster.map((v,i)=>i===preference?'':'<option value="'+i+'">'+v.name+'</option>').join('');
   $('cpu').value=sparring;$('tryHero').textContent='Practice as '+s.name;
   for(let j=0;j<6;j++)on('view'+j,()=>replay(j));
   replay(3);
 });
 $('cpu').onchange=()=>{sparring=Number($('cpu').value);replay(d.slot)};
 motion(d.active);on('motion',()=>motion(!d.active));
 on('speed',()=>{d.rate=d.rate===.5?.25:d.rate===.25?1:.5;$('speed').textContent=d.rate+'×'});
 slider.oninput=()=>{motion(false);d.time=Number(slider.value);d.reset=true};
 let grip;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);grip=e.clientX};
 stage.onpointermove=e=>{if(stage.hasPointerCapture(e.pointerId)){d.turn-=(e.clientX-grip)*.011;grip=e.clientX}};
 on('tryHero',practice);on('useHero',hostMenu);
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
   const t=(idx-d.at)/60,k=d.move,u=t/k.duration;
   const last={mirror:.88,veil:.87,snare:.91}[k.id]||(k.combo?k.impact:k.hits?.at(-1))||k.impact;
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
    b.onclick=e=>{if(e.detail===0&&playing())pulses['s'+j]=true}
 }
}
function renderSpecials(p){
 roster[p.hero].skills.forEach((m,j)=>{
   const b=$('cast'+j),c=p.cool[j];
   const v=c>0?(c<=1?c.toFixed(1):Math.ceil(c)+'s'):p.sp<m.cost?'Low':p.rooted&&['flash','veil','recoil'].includes(m.id)?'Held':'';
   b.classList.toggle('empty',!!v);b.classList.toggle('casting',p.action==='skill'&&p.skill===j);
   label(b.querySelector('b'),v);b.style.setProperty('--left',Math.round(c/m.cd*100)+'%')
 })
}

function renderBreaker(p){
 const b=$('breaker'),c=p.breakCd,active=canBreak(p)&&state.stage==='fight',low=p.sp<DEFENSE.breakCost;
 b.hidden=state.stage!=='fight';
 b.classList.toggle('empty',c>0||low);b.classList.toggle('available',active);
 $('touch').classList.toggle('canEscape',active);
 label(b.querySelector('b'),c>0?(c<1?Math.max(.1,c).toFixed(1)+'s':Math.ceil(c)+'s'):low?'50 stamina':active?'Guard + Dodge':'Ready');
 b.style.setProperty('--charged',(100-100*c/DEFENSE.breakSeconds).toFixed(1)+'%')
}
