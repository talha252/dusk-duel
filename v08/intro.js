// Introductions: a short film for every fighter, played by the game itself with its own fighters, fights and arenas.
// Each fighter's home arena, rival, faces and lines are the film in roster.js. The skills come from sequence() in
// showcase.js, so a changed skill changes its scene too. Presentation only: nothing here reaches a match.
const filmEase=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
// How each fighter walks on: [from tick, to tick, controls]. Presses last one tick. The third strike belongs to the finisher.
// A new fighter borrows the entrance of their style until they have one.
const entrances=[
 [[0,74,{z:.42}],[80,81,{atk:true}],[100,101,{atk:true}]],
 [[0,64,{z:1,x:-.35}],[26,27,{jump:true}],[74,128,{bow:true}]],
 [[0,96,{z:1}],[24,25,{jump:true}],[84,85,{dash:true}],[112,113,{atk:true}],[130,131,{atk:true}]],
 [[0,70,{z:.36}],[78,136,{bow:true}]],
 [[0,40,{z:1}],[40,60,{x:1,z:.4}],[42,43,{dash:true}],[70,90,{x:-1,z:.4}],[72,73,{dash:true}],[102,103,{atk:true}],[120,121,{atk:true}]],
 [[0,84,{z:.4}],[90,112,{guard:true}],[118,119,{atk:true}]],
 [[0,84,{z:1,x:.3}],[34,35,{jump:true}],[88,140,{bow:true}]],
 [[0,70,{z:.6}],[76,77,{atk:true}],[95,96,{atk:true}]],
 [[0,96,{z:.27}],[106,107,{atk:true}]],
 [[0,40,{z:.7}],[40,64,{x:-1}],[42,43,{dash:true}],[70,96,{z:.9}],[74,75,{jump:true}],[112,113,{atk:true}],[130,131,{atk:true}]],
 [[0,92,{z:.38}],[98,122,{guard:true}],[130,131,{atk:true}]]
];
// Where the camera goes: angle from and to, height from and to, closeness from and to. At angle 0 it stands behind the
// fighter and at PI in front. It always steps back far enough to show both fighters.
const rigs={
 side:[1.2,1.75,1.5,1.2,1.08,1],low:[2.02,2.4,.62,.45,1.06,.95],shoulder:[2.62,2.86,1.75,1.55,1.05,.97],
 behind:[.42,.74,2.1,1.6,1.08,1],crane:[.7,1.75,3.7,2.3,1.2,1.05]
};
// Skills that are about the fighter alone. The rival may stay out of the picture.
const alone=['camp','nap'];
const rigFor={mirror:'behind',flash:'side',cleave:'low',fan:'shoulder',recoil:'side',snare:'behind',fangs:'side',veil:'shoulder',dance:'crane',
 quarters:'shoulder',promotion:'low',deadline:'crane',drift:'crane',rollback:'side',bass:'low',calm:'side',ahead:'crane',ideas:'low',
 ember:'behind',camp:'low',zip:'side',wave:'side',afloat:'low',riptide:'shoulder',called:'side',nap:'low',sauce:'behind',
 crescendo:'low',note:'side',encore:'crane',deal:'side',horon:'crane',proper:'low'};
const standing=(hero,seconds,face)=>Array.from({length:Math.round(seconds*60)},(_,i)=>{
 const p={i:0,hero,x:0,y:0,z:0,yaw:0,hp:roster[hero].life,action:'idle',phase:0,moveX:0,moveZ:0,vy:0,hit:0,reactTime:0,counter:0,boost:0,face:face(i/60/seconds)};
 return {players:[p,{...p,i:1,hidden:true}],stage:'ready',count:9,winner:-1,score:[0,0],round:1,t:1+i/60,arrows:[],traps:[],fx:[]}
});
function walkOn(hero){
 const d=createDuel([hero,hero?0:1]),g=d.g,[p,q]=g.players,script=entrances[roster[hero].like]??entrances[roster[hero].style],frames=[];
 g.stage='fight';p.z=5;q.z=-8.5;
 for(let i=0;i<script.at(-1)[1]+38;i++){
   const a=STILL();
   for(const [from,to,input] of script)if(i>=from&&i<to)Object.assign(a,input);
   d.tick([a,STILL()]);
   // The rival only gives a direction. Nobody sees them, or what hits them.
   const frame=JSON.parse(JSON.stringify(g)),[me,other]=frame.players;
   Object.assign(other,{hidden:true,x:me.x,z:me.z});frame.fx=frame.fx.filter(f=>f.i===0);
   frames.push(frame)
 }
 return frames
}
// The frame of the hardest blow the rival takes, or else the moment the move takes effect.
function climax(s,from){
 let at=s.at+Math.round(s.move.duration*s.move.impact*60),most=0;
 for(let i=from+1;i<s.frames.length;i++){
   const loss=s.frames[i-1].players[1].hp-s.frames[i].players[1].hp;
   if(loss>most+.01){most=loss;at=i}
 }
 return at
}
// A track lists the frame of the recording to show at each 1/60 s of the film. Close to the climax it moves slowly.
function filmShot(kind,frames,{from=0,to=frames.length-1,rate=1,slow=-1,pace=.2,hold=0,solo=false,...rest}){
 const track=[];
 for(let k=from;k<to;){
   track.push(k);
   const near=slow<0?0:filmEase((k-slow+16)/9)*(1-filmEase((k-slow-7)/12));
   k+=rate+(pace-rate)*near
 }
 for(let i=0;i<hold*60;i++)track.push(to);
 // Follow the middle of the two, smoothed over a third of a second, so no dash, jump or throw jerks the camera.
 const pairs=frames.map(({players:[p,q]})=>q.hidden||solo?[p.x,p.z,0,p.y*.8]:[(p.x+q.x)/2,(p.z+q.z)/2,Math.hypot(p.x-q.x,p.z-q.z),Math.max(p.y,q.y)*.5]);
 const path=pairs.map((_,i)=>[0,1,2,3].map(k=>{
   let sum=0;for(let j=-10;j<=10;j++)sum+=pairs[clamp(i+j,0,pairs.length-1)][k];return sum/21
 }));
 const [p,q]=frames[from].players;
 return {kind,frames,track,path,axis:q.hidden?0:Math.atan2(p.x-q.x,p.z-q.z),cast:frames[0].players.map(o=>o.hero),flip:1,...rest}
}
function makeFilm(hero){
 const r=roster[hero],f=r.film,rival=roster.findIndex(o=>!o.made&&o.like===f.rival),v=venues[f.venue];
 const shots=[
   filmShot('place',standing(hero,4.2,()=>f.faces[0]),{small:v.place+' · '+v.setting,text:f.lines[0]}),
   filmShot('name',standing(hero,3.4,u=>f.faces[+(u>.52)]),{small:r.title,name:r.name}),
   filmShot('line',walkOn(hero),{text:f.lines[1]})
 ];
 const scene=(slot,small,rig,more)=>{
   const s=sequence(hero,slot,rival),k=s.move;
   // Crescendo comes first in the demo of an Encore. The film shows only its repetition.
   if(k.id==='encore')s.at+=60;
   const from=k.id==='rollback'?6:s.at-12,peak=climax(s,from);
   const to=Math.min(s.frames.length-1,Math.max(peak+42,s.at+Math.ceil(k.duration*60)+20,k.id==='camp'?s.at+150:0));
   shots.push(filmShot('move',s.frames,{from,to,slow:peak,rate:.72,solo:alone.includes(k.id),small,name:k.name,text:k.desc,glyph:k.icon||k.id,rig:rigs[rig],flip:shots.length%2?1:-1,...more}))
 };
 r.skills.forEach((k,j)=>scene(j,'Skill',rigFor[k.id]));
 scene(4,'Counter','side',{glyph:'phantom',text:'Dodge just before the blade lands, then strike back.'});
 scene(3,'Finisher',r.style===1?'behind':'low',{glyph:'',kind:'finisher',pace:.16});
 const win=sequence(hero,6,rival);
 shots.push(filmShot('end',win.frames,{to:moves[whoseMoves(hero)].win.loop[0]*6,hold:.6,small:r.title,name:r.name,text:f.lines[2],glyph:'victory'}));
 let at=0;
 for(const s of shots){s.start=at;at+=s.track.length}
 return {hero,venue:f.venue,shots,length:at}
}
// The recording between two of its frames, so slow motion stays smooth.
function between(frames,k){
 const a=frames[Math.floor(k)],b=frames[Math.ceil(k)],f=k%1;
 if(!f)return a;
 const mix=(q,p,keys)=>{const o={...q};for(const key of keys)if(Number.isFinite(p[key])&&Number.isFinite(q[key]))o[key]=p[key]+(q[key]-p[key])*f;return o};
 const t=a.t+(b.t-a.t)*f;
 return {...a,t,...(a.celebration!=null&&{celebration:a.celebration+(b.celebration-a.celebration)*f}),
  players:a.players.map((p,i)=>{
    const q=b.players[i];
    // A teleport and a new move are cuts.
    if(p.action!==q.action||p.skill!==q.skill||p.combo!==q.combo||q.phase<p.phase||Math.hypot(p.x-q.x,p.z-q.z)>.9)return p;
    const o={...p,...mix({x:q.x,y:q.y,z:q.z,phase:q.phase,elapsed:q.elapsed,charge:q.charge,salute:q.salute},p,['x','y','z','phase','elapsed','charge','salute'])};
    o.yaw=p.yaw+Math.atan2(Math.sin(q.yaw-p.yaw),Math.cos(q.yaw-p.yaw))*f;return o
  }),
  arrows:a.arrows.length===b.arrows.length?a.arrows.map((p,i)=>mix(b.arrows[i],p,['x','y','z'])):a.arrows,
  traps:a.traps.length===b.traps.length?a.traps.map((p,i)=>mix(b.traps[i],p,['x','z','age','life'])):a.traps}
}
function filmCamera(film,shot,k,u,aspect){
 const mix=(a,b)=>a+(b-a)*filmEase(u),i=Math.floor(k),n=Math.min(i+1,shot.path.length-1);
 const [x,z,span,up]=shot.path[i].map((v,j)=>v+(shot.path[n][j]-v)*(k-i)),r=roster[film.hero];
 const at=(angle,distance,rise,look,fov,X=x,Z=z)=>({angle,distance,height:look+rise+up,target:new THREE.Vector3(X,look+up,Z),fov});
 // A tall screen needs more distance for the same width.
 const wide=(width,height,fov)=>Math.max(width/Math.max(.55,aspect),height)/2/Math.tan(fov*Math.PI/360);
 if(shot.kind==='place')return at(mix(.62,.2),mix(12.5,wide(3.2,3.5,42)),mix(4.6,.2),mix(1.9,1.55),42);
 if(shot.kind==='name'){
   // Look up under a hat, as the portraits do.
   const head=shot.head||{x:0,y:1.5,z:0},d=wide(.78,.94,26)*mix(1.12,.92);
   return at(Math.PI-mix(.62,.3),d,(r.like?-.03:-.2)*d,head.y+r.portrait[0]-.05,26,head.x+(aspect>1?.17:0),head.z)
 }
 if(shot.kind==='line')return at(Math.PI-mix(.95,.42),wide(2.3,2.75,38)*mix(1.25,.92),mix(-.35,.1),1.12,38);
 if(shot.kind==='end')return at(mix(-.42,.16),wide(2.5,2.95,38)*mix(1.12,.98),mix(-.3,.12),1.2,38);
 // Two distant fighters fit a tall screen one behind the other. Side by side they would push the camera out of the arena.
 const [a0,a1,h0,h1,c0,c1]=aspect<.8&&shot.path[0][2]>4?rigs.shoulder:shot.rig,turn=mix(a0,a1),across=Math.abs(Math.sin(turn)),fov=44,look=shot.kind==='finisher'?.72:.86;
 const distance=(wide(span*across+2.5,shot.kind==='finisher'?3.5:3.1,fov)+span*Math.abs(Math.cos(turn))/2+up)*mix(c0,c1);
 return at(shot.axis+shot.flip*turn,distance,mix(h0,h1)-look,look,fov)
}
let film=null;
function endFilm(){
 if(!film)return;
 cancelAnimationFrame(film.animation);film=null;stopScore();
 game.prepend($('arena'));panel.classList.remove('film');panel.removeAttribute('style');
 $('arena').setAttribute('aria-label','Third-person duel')
}
function playFilm(hero=preference){
 if(!ensureWorld())return;
 selectFighter(hero);hero=preference;
 const r=roster[hero],next=(hero+1)%roster.length;
 modal('Introduction · '+r.name,'<div id="reel"><div id="filmFlash"></div><div id="filmText" aria-live="polite"></div><div id="filmBlack"></div></div>'+
   '<div id="filmEnd" hidden>'+action('filmPlay','Play as '+r.name)+action('filmAgain','Watch again',true)+action('filmNext','Next: '+roster[next].name,true)+'</div>'+
   '<div class="player"><button id="filmMotion"></button><input id="filmSeek" aria-label="Film position" type="range" min="0" value="0" step="1"></div>',fighters);
 panel.classList.add('film');panel.style.setProperty('--tone',tones[hero]);
 const reel=$('reel'),text=$('filmText'),slider=$('filmSeek'),canvas=$('arena');
 reel.prepend(canvas);canvas.setAttribute('aria-label','Introduction of '+r.name);
 const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const d=film={...makeFilm(hero),animation:0,last:0,time:0,active:true,shot:null,seen:0,reset:true,clock:0};
 slider.max=d.length-1;
 function motion(active){
   d.active=active;d.last=0;if(!active)stopScore();
   $('filmMotion').innerHTML=active?icon('pause'):'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m9 5 17 11L9 27Z" fill="currentColor"/></svg>';
   $('filmMotion').setAttribute('aria-label',active?'Pause film':'Play film')
 }
 const seek=t=>{d.time=t;d.reset=true;d.dirty=true};
 function title(s){
   text.className='film-'+s.kind;text.style.setProperty('--letters',Math.max(4,...(s.name||'').split(' ').map(w=>w.length)));
   text.innerHTML=(s.glyph?mark(s.glyph):'')+(s.small?'<small>'+s.small+'</small>':'')+(s.name?'<strong>'+s.name+'</strong>':'')+(s.text?'<p>'+s.text+'</p>':'')
 }
 // Draws the film at d.time. Everything on screen follows from that number, so pausing and seeking need no extra state.
 d.draw=()=>{
   const time=Math.min(Math.floor(d.time),d.length-1),shot=d.shots.findLast(s=>s.start<=time),local=time-shot.start,size=shot.track.length;
   const cut=shot!==d.shot;
   if(cut){d.shot=shot;title(shot)}
   const reset=cut||d.reset,k=shot.track[local],g=between(shot.frames,k);
   // Skip what already happened before a cut or a jump, so its sound does not play late.
   if(reset)d.seen=g.fx.reduce((n,f)=>g.t-f.at>.05?Math.max(n,f.id):n,0);
   for(const f of g.fx)if(f.id>d.seen){d.seen=f.id;world.collision(f);if(d.active)eventSound(f,shot.cast,g.fx)}
   if(shot.kind==='end'&&d.active)cheer(g,reset?g.celebration:d.party);d.party=g.celebration;
   if(cut&&d.active&&['name','finisher'].includes(shot.kind))sound('round');
   const dt=reset?0:Math.max(0,g.t-d.clock),u=still?.6:local/size;
   const show=()=>world.draw(g,0,dt,reset,filmCamera(d,shot,k,u,reel.clientWidth/(reel.clientHeight||1)),d.venue);
   show();
   // Heads sit at different heights, and Ren kneels. Find this one once the fighter stands, then frame it.
   if(shot.kind==='name'&&!shot.head&&world.headOf){shot.head=world.headOf(hero);show()}
   d.clock=g.t;d.reset=d.dirty=false;
   const last=shot===d.shots.at(-1),set=(name,v)=>panel.style.setProperty(name,v.toFixed(3));
   set('--in',still?1:filmEase((local-(shot.kind==='place'?36:5))/26));
   set('--out',last?1:filmEase((size-local)/12));
   set('--slide',still?0:local/size);
   set('--flash',still||shot.kind==='place'?0:.5*(1-filmEase(local/9)));
   set('--black',shot.kind==='place'?1-filmEase(local/42):0);
   slider.value=time;$('filmEnd').hidden=time<d.length-1
 };
 on('filmMotion',()=>{if(d.time>=d.length-1)seek(0);motion(!d.active)});
 slider.oninput=()=>{motion(false);seek(Number(slider.value))};
 on('filmPlay',practice);on('filmNext',()=>playFilm(next));on('filmAgain',()=>{seek(0);motion(true)});
 motion(true);$('filmMotion').focus({preventScroll:true});
 function render(now){
   if(d!==film)return;
   d.animation=requestAnimationFrame(render);
   const size=reel.clientWidth+'x'+reel.clientHeight;
   if(!reel.clientWidth||!d.active&&!d.dirty&&d.size===size)return;
   if(d.active){
     d.time+=d.last?clamp((now-d.last)/1000,0,.1)*60:0;d.last=now;scoreMusic(d.venue);
     if(d.time>=d.length-1){d.time=d.length-1;motion(false)}
   }
   d.size=size;d.draw()
 }
 d.animation=requestAnimationFrame(render)
}
