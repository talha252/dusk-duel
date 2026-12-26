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
// One check for each part of a picture. count is the number of seats. validPlayers() goes first, since the others ask for its seats.
const numbers=(o,...keys)=>keys.every(k=>Number.isFinite(o[k])),
 seated=(i,count)=>Number.isInteger(i)&&i>=0&&i<count,
 // Up to `most` entries, none of them empty.
 list=(a,most,valid)=>Array.isArray(a)&&a.length<=most&&a.every(x=>x&&valid(x));
function validMatch(g,count){
 return Number.isInteger(g.round)&&g.round>=1&&g.round<=999&&[-1,0,1].includes(g.winner)&&
   ['ready','fight','result','over'].includes(g.stage)&&numbers(g,'t','clock','count')&&
   Array.isArray(g.score)&&g.score.length===2&&g.score.every(x=>Number.isInteger(x)&&x>=0&&x<=(g.tour?5:2))&&
   Array.isArray(g.players)&&g.players.length===count
}
function validPlayer(p,i,count){
 const side=seat=>Math.floor(seat/(count/2));
 return p.i===i&&p.hero===picks[i]&&
   numbers(p,'yaw','x','y','z','vy','hp','sp','hit','moveX','moveZ','phase','charge','chainTime','rooted','breakCd','counter','reactTime')&&
   ['feint','recover','skill','idle','swing','guard','dash','jump','draw','shoot','stun','dead'].includes(p.action)&&
   [0,1,2,3].includes(p.combo)&&(p.action!=='skill'||[0,1,2].includes(p.skill))&&
   Array.isArray(p.cool)&&p.cool.length===3&&p.cool.every(Number.isFinite)&&
   Array.isArray(p.uses)&&p.uses.length===3&&p.uses.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999)&&
   numbers(p,'boost')&&p.boost>=0&&p.boost<=4&&p.afloat>=0&&p.afloat<=3&&
   typeof p.hitStun==='boolean'&&typeof p.dodgeQueued==='boolean'&&(p.attackYaw===null||Number.isFinite(p.attackYaw))&&
   [-1,1].includes(p.reactSide)&&['','hit','heavy','block','parry','deflect','rebound'].includes(p.react)&&
   (p.stunId===undefined||Number.isSafeInteger(p.stunId)&&p.stunId>=0)&&
   seated(p.target,count)&&side(p.target)!==side(i)
}
const validPlayers=(players,count)=>players.every((p,i)=>p&&validPlayer(p,i,count))&&validDodges(players);
const validArrow=(b,count)=>seated(b.i,count)&&numbers(b,'x','y','z','vx','vy','vz');
const validTrap=(t,count)=>seated(t.i,count)&&numbers(t,'x','z','age','life')&&(!t.wave||numbers(t,'dx','dz'))&&
 ['late','wave','tide','held','fire','camp'].every(k=>t[k]===undefined||typeof t[k]==='boolean');
function validEffect(f,players){
 if(!seated(f.i,players.length)||f.hero!==players[f.i].hero||!numbers(f,'at','id','amount','x','y','z'))return false;
 if(f.type==='ice')return seated(f.source,players.length);
 return f.type!=='trace'||numbers(f,'attackYaw','reach','cone')&&f.reach>0&&f.reach<=5&&f.cone>=0&&f.cone<=180&&
   [0,1,2].includes(f.part)&&['hit','heavy','block','parry','miss'].includes(f.outcome)
}
// Only a public referee can report a crowd. The count is never part of the simulation.
let liveViewers=null;
const viewerCount=n=>Number.isInteger(n)&&n>=0&&n<=32?n:null;
function takeSnapshot(g,viewers){
 const count=teamMatch?4:2;
 if(!g||!validMatch(g,count)||!validPlayers(g.players,count)||!list(g.arrows,40,b=>validArrow(b,count))||
    !list(g.traps,16,t=>validTrap(t,count))||!list(g.fx,24,f=>validEffect(f,g.players)))return;
 if(g.tour&&(!Number.isInteger(g.stop)||g.stop<0||g.stop>4))return;
 const room=teamMatch||link;
 liveViewers=room?.listed&&room.judged?viewerCount(viewers):null;
 if(link?.judged&&g.verified&&g.tour&&playerAccount&&g.receipt!==g.match&&
    /^[0-9a-f]{20}$/.test(g.receipt)&&link.receipt!==g.receipt){
   link.receipt=g.receipt;
   queueReceipt({name:playerAccount.name,id:g.receipt,at:Date.now()})
 }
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
 if(m.k==='start'&&m.n===nextGame&&(!link.host||link.judged)&&localReady&&peerReady&&(mode==='lobby'||mode==='over')){
   if(!Array.isArray(m.pair)||m.pair.length!==2||!picks.every((v,i)=>v===m.pair[i])||
      !isRoute(m.route,format,homeArena,guestArena,nextGame,link.judged)){trouble('Match settings do not agree. Create a new invitation.');return}
   if(link.judged){
     duelBuilds=picks.map((_,i)=>cleanBuild(upgraded?m.builds?.[i]:null));
     link.looks=picks.map((_,i)=>cleanLook(m.looks?.[i]));rivalLook=link.looks[1-me]
   }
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
   takeSnapshot(m.g,m.viewers);if(state.stage==='over')finish()}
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
