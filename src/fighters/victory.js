// A match already has a 3.2 s result. Leave one second for the deciding hit. What the winners do is in moves.js, and they go on
// behind the results for as long as those are open.
// The scene follows that clock, so a pause or resume cannot restart it. All times are seconds since its start.
const victoryDuration=2.2;
// The studio in the admin panel hands this to createFighter(), which no longer needs it. Celebrations are in moves.js.
/* exported victoryPose */
const victoryPose=undefined;
// Names and texts live in roster.js.
const victoryMoves=roster.map(({victory:{name,desc}})=>({name,desc}));

function victoryTime(g,run,training){
 if(training||g.stage!=='result'||g.winner<0||g.count>victoryDuration)return null;
 // Stops that can be retried and waves with a Continue button are not finals.
 const final=run?(run.kind==='tour'?g.winner===0&&run.wins+1===run.route.length:
   run.kind==='survival'&&g.winner===1):g.score[g.winner]>=(g.tour?5:2);
 return final?Math.min(victoryDuration,victoryDuration-g.count):null
}
function victoryFrame(g,t){
 const team=g.players.length===4;
 // Separate actors for the curtain call. A fallen teammate joins the portrait
 // without reviving, teleporting or changing the HP of a simulation player.
 const players=g.players.map(({hero,i})=>{
   const hidden=(team?i>>1:i)!==g.winner,side=team?(i%2?1:-1):0;
   return {hero,i,hidden,x:side*1.09,y:0,z:0,yaw:Math.PI-side*.13,
     hp:1,action:'idle',phase:0,moveX:0,moveZ:0,vy:0,hit:0,reactTime:0,
     counter:0,boost:0,salute:t}
 });
 return {players,stage:'result',winner:g.winner,score:g.score.slice(),celebration:t,
   t:2+t,round:g.round,count:0,arrows:[],traps:[],fx:[]}
}

function hideVictory(){
 $('victoryStage').hidden=true;game.classList.remove('celebrating')
}
function showVictory(scene){
 if(!$('victoryStage').hidden)return;
 const team=scene.players.length===4;
 const title=team?(scene.winner?'Red wins':'Blue wins'):solo?(scene.winner?'Survival champion':'World Tour champion'):'Victory';
 const result=solo?'':'  ·  '+scene.score[scene.winner]+' – '+scene.score[1-scene.winner];
 label($('victoryTitle'),title+result);
 const cast=$('victoryCast');
 cast.replaceChildren();
 for(const p of scene.players.filter(q=>!q.hidden)){
   const name=document.createElement('div'),move=document.createElement('small');
   name.style.setProperty('--accent',tones[p.hero]);
   name.textContent=roster[p.hero].name;move.textContent=(world.model?.(p.hero,p.i)||{}).celebration?.name||victoryMoves[p.hero].name;
   name.append(move);cast.append(name)
 }
 game.classList.add('celebrating');$('victoryStage').hidden=false;
 $('hurt').style.opacity=0;sound('fanfare')
}
// Sounds of a celebration, each at its moment and only once
function cheer(scene,before){
 for(const p of scene.players)if(!p.hidden)for(const [at,type] of (world.model?.(p.hero,p.i)||{}).celebration?.win.cues||[])if(at/10>before&&at/10<=p.salute)sound(type)
}
// The winners celebrate on beside the results. start() and menu() cancel the frame.
function curtainCall(venue){
 const still=reducedMotion();
 let last=performance.now(),t=victoryDuration,free=[0,0,1,1];
 game.classList.add('celebrating');
 const next=now=>{
   const dt=clamp((now-last)/1000,0,.1),before=t,box=panel.getBoundingClientRect();last=now;t+=dt;
   // The camera gives the panel its room: below on an upright screen, on the right of a wide one.
   const w=innerWidth,h=innerHeight,goal=h>w?[0,1-box.top/h,1,Math.max(.3,box.top/h)]:[box.left/w-1,0,Math.max(.3,box.left/w),1];
   free=free.map((v,i)=>v+(goal[i]-v)*(still?1:1-Math.exp(-7*dt)));
   const scene=victoryFrame(state,still?6:t);scene.aside=free;
   if(!still)cheer(scene,before);
   world.draw(scene,me,still?0:dt,false,null,venue);
   // ponytail: a forgotten results screen stops drawing after two minutes
   if(t<120)frameId=requestAnimationFrame(next)
 };
 frameId=requestAnimationFrame(next)
}
