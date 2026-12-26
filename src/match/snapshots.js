// What arrives from the other browser: its checks, and the picture between two snapshots.
// Protocol 11 hosts before the rework send only a cooldown in seconds.
function validDodges(players){
 const legacy=players[0].dodgeCharges===undefined;
 const bounded=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 return players.every(p=>{
   const {dodgeCharges:n,dodgeRecharge:r,dodgeLockout:l,cd}=p;
   if(legacy)return n===undefined&&r===undefined&&l===undefined&&Number.isFinite(cd)&&cd>=0;
   return bounded(n,DODGE.max)&&bounded(r,DODGE.recharge)&&bounded(l,DODGE.lockout)&&
     (n===DODGE.max)===(r===0)&&cd===dodgeCooldown(p)
 })
}
function takeSnapshot(g){
 const count=teamMatch?4:2,seat=i=>Number.isInteger(i)&&i>=0&&i<count;
 if(!g||!Number.isInteger(g.round)||g.round<1||g.round>999||![-1,0,1].includes(g.winner)||!Array.isArray(g.players)||g.players.length!==count||!Array.isArray(g.arrows)||!Array.isArray(g.fx)||g.arrows.length>40||g.fx.length>24||!Array.isArray(g.score)||g.score.length!==2||g.score.some(x=>!Number.isInteger(x)||x<0||x>2))return;
 if(!['ready','fight','result','over'].includes(g.stage)||!['t','clock','round','count','winner'].every(k=>Number.isFinite(g[k]))||g.players.some((p,i)=>!p||p.i!==i||p.hero!==picks[i]||![0,1,2,3].includes(p.combo)||!Number.isFinite(p.chainTime)||!Array.isArray(p.cool)||p.cool.length!==3||!p.cool.every(Number.isFinite)||!Number.isFinite(p.rooted)||!Number.isFinite(p.boost)||p.boost<0||p.boost>4||!(p.afloat>=0&&p.afloat<=3)||(p.action==='skill'&&![0,1,2].includes(p.skill))||!Number.isFinite(p.breakCd)||!Number.isFinite(p.counter)||typeof p.hitStun!=='boolean'||typeof p.dodgeQueued!=='boolean'||(p.attackYaw!==null&&!Number.isFinite(p.attackYaw))||!['feint','recover','skill','idle','swing','guard','dash','jump','draw','shoot','stun','dead'].includes(p.action)||!['yaw','x','y','z','vy','hp','sp','hit','moveX','moveZ','phase','charge'].every(k=>Number.isFinite(p[k]))))return;
 if(!validDodges(g.players))return;
 if(g.players.some(p=>!Number.isFinite(p.reactTime)||![-1,1].includes(p.reactSide)||
    !['','hit','heavy','block','parry','deflect','rebound'].includes(p.react)))return;
 if(g.players.some(p=>p.stunId!==undefined&&(!Number.isSafeInteger(p.stunId)||p.stunId<0)))return;
 if(!Array.isArray(g.traps)||g.traps.length>16||g.traps.some(t=>!t||['late','wave','tide','held','fire','camp'].some(k=>t[k]!==undefined&&typeof t[k]!=='boolean')||!seat(t.i)||!['x','z','age','life',...t.wave?['dx','dz']:[]].every(k=>Number.isFinite(t[k]))))return;
 if(g.arrows.some(b=>!b||!seat(b.i)||!['x','y','z','vx','vy','vz'].every(k=>Number.isFinite(b[k])))||g.fx.some(f=>!f||f.hero!==g.players[f.i]?.hero||!seat(f.i)||!Number.isFinite(f.at)||!Number.isFinite(f.id)||!Number.isFinite(f.amount)||!['x','y','z'].every(k=>Number.isFinite(f[k]))))return;
 if(g.fx.some(f=>f.type==='trace'&&(!Number.isFinite(f.attackYaw)||!Number.isFinite(f.reach)||
    f.reach<=0||f.reach>5||!Number.isFinite(f.cone)||f.cone<0||f.cone>180||
    ![0,1,2].includes(f.part)||!['hit','heavy','block','parry','miss'].includes(f.outcome))))return;
 if(g.players.some((p,i)=>!seat(p.target)||Math.floor(p.target/(count/2))===Math.floor(i/(count/2))||
   !Array.isArray(p.uses)||p.uses.length!==3||p.uses.some(n=>!Number.isSafeInteger(n)||n<0||n>9999)))return;
 if(g.fx.some(f=>f.type==='ice'&&!seat(f.source)))return;
 // The winner portrait is always built locally from the validated score.
 delete g.celebration;
 for(const p of g.players)p.build=(teamMatch?teamMatch.builds:duelBuilds)[p.i];
 previous=buffer&&buffer.round===g.round?buffer:null;
 stableDelta=previous?clamp(g.t-previous.t,.016,.1):.04;
 // Keep the weapon, recoil, HUD and sound on one contact frame, even when
 // interpolating two snapshots. Never defer defensive input to the next frame.
 blend=g.fx.some(f=>f.id>lastFX&&['trace','cut','hit','block','parry','reflect','perfect','breaker','undo','deadline','crown','splash','riptide','afloat','kindle','burn','douse','warm','touch','called','stuck','encore','paid','stamp'].includes(f.type))?1:0;
 buffer=g;state=g
}
function receive(m){
 if(!m||typeof m!=='object'||!link)return;
 if(m.k==='bye'){trouble('Your rival left the duel. You can create a fresh invitation to play again.');return}
 if(m.k==='ready'&&(mode==='lobby'||mode==='over')){agree(m);return}
 if(m.k==='start'&&m.n===nextGame&&!link.host&&localReady&&peerReady&&(mode==='lobby'||mode==='over')){
   if(!Array.isArray(m.pair)||m.pair.length!==2||!picks.every((v,i)=>v===m.pair[i])||
      !isRoute(m.route,format,homeArena,guestArena,nextGame)){trouble('Match settings do not agree. Create a new invitation.');return}
   route=m.route;start(me);return
 }
 if(mode!=='match')return;
 const now=performance.now();lastIn=now;
 measureRoute(1-me,m);
 if(m.k==='ping')link.send({k:'pong',v:m.v});
 if(m.k==='pong'&&m.v===pingAt)ping=Math.round(now-m.v);
 if(m.k==='pause'&&typeof m.v==='boolean'&&peerPause!==m.v){peerPause=m.v;clearControls();pauseMenu()}
 if(m.k==='ctrl'&&decides(link)&&m.a&&typeof m.a==='object')readInput(remote,m.a);
 if(m.k==='world'&&!decides(link)){
   // The server adds the controls of the whole duel to its last picture, for the match record.
   if(link.host&&m.replay)recorder={save:()=>m.replay};
   takeSnapshot(m.g);if(state.stage==='over')finish()}
}
function interp(dt){
 if(!previous||!buffer)return state;
 blend=Math.min(1,blend+dt/stableDelta);
 let f=blend;
 return {...buffer,t:previous.t+(buffer.t-previous.t)*f,players:buffer.players.map((b,i)=>{
   const a=previous.players[i],q={...b};
   for(let k of ['x','y','z'])q[k]=a[k]+(b[k]-a[k])*f;
   q.yaw=a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*f;
   if(a.action===b.action&&a.skill===b.skill&&a.combo===b.combo)q.phase=a.phase+(b.phase-a.phase)*f;
   // Your own aim follows the finger, not the host's answer.
   if(i===me&&b.action==='draw'&&held.bow)q.attackYaw=aim?q.yaw-aim:null;
   return q
 })}
}
