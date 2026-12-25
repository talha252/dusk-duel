// A match already has a 3.2 s result. Leave one second for the deciding hit.
// The clip is sampled from that clock, so a pause or resume cannot restart it.
const victoryDuration=2.2;
const victoryMoves=[
 {name:'Sunset Oath',desc:'Kaien sweeps his blade aside and bows beneath the sun.'},
 {name:'North Star',desc:'Yura raises a frost star above her open hand.'},
 {name:'Violet Eclipse',desc:'Ren springs into a turning leap and lands with crossed blades.'},
 {name:'Coronation',desc:'Merve lifts her crown and opens her arms to the crowd.'},
 {name:'Encore',desc:'Talha conducts two beats and lifts his blades to the final chord.'},
 {name:'Last Move',desc:'Enes touches his temple, then places the winning move.'},
 {name:'Beacon',desc:'Ferit gathers a spark and throws it skyward.'},
 {name:'High Tide',desc:'Ahmet Hakan pulls a wave to his feet and parts it with both blades.'},
 {name:'Slow Clap',desc:'Haluk yawns behind his hand, then claps three slow times for the loser.'},
 {name:'Curtain Call',desc:'Arda plays a last bar on an air guitar and takes a small bow.'}
];

function victoryProgress(g,run,training){
 if(training||g.stage!=='result'||g.winner<0||g.count>victoryDuration)return null;
 // Stops that can be retried and waves with a Continue button are not finals.
 const final=run?(run.kind==='tour'?g.winner===0&&run.wins+1===run.route.length:
   run.kind==='survival'&&g.winner===1):g.score[g.winner]>=2;
 return final?Math.min(1,1-g.count/victoryDuration):null
}
function victoryFrame(g,progress){
 const team=g.players.length===4,t=Math.max(0,Math.min(1,progress));
 // Separate actors for the curtain call. A fallen teammate joins the portrait
 // without reviving, teleporting or changing the HP of a simulation player.
 const players=g.players.map(({hero,i})=>{
   const hidden=(team?i>>1:i)!==g.winner,side=team?(i%2?1:-1):0;
   return {hero,i,hidden,x:side*1.09,y:0,z:0,yaw:Math.PI-side*.13,
     hp:1,action:'idle',phase:0,moveX:0,moveZ:0,vy:0,hit:0,reactTime:0,
     counter:0,boost:hero===3&&t>.32?1:0,unarmed:[3,5,6,8,9].includes(hero),salute:t}
 });
 return {players,stage:'result',winner:g.winner,score:g.score.slice(),celebration:t,
   t:2+t*victoryDuration,round:g.round,count:0,arrows:[],traps:[],fx:[]}
}

// Pose in local rig coordinates. A planted foot remains in the leg solver.
// Each clip anticipates its accent, follows through, then holds a readable pose.
function victoryPose(hero,t,b,aim,V){
 const ramp=(a,z)=>{const k=Math.max(0,Math.min(1,(t-a)/(z-a)));return k*k*(3-2*k)};
 const beat=(a,z,c,d)=>ramp(a,z)*(1-ramp(c,d));
 const open=ramp(0,.21);
 const hand=(i,x,y,z,dx,dy,dz,w=open)=>aim(i,V(x,y,z),V(dx,dy,dz).normalize(),w);
 b.twist*=1-open;b.pitch*=1-open;
 if(hero===0){
   const sweep=ramp(.18,.42),bow=ramp(.43,.7)-.39*ramp(.78,.97);
   hand(1,-.15,.31,-.5,-.75,.48,-.45);
   hand(1,.48,.13,-.27,.34,-.52,-.86,sweep);
   hand(0,-.19,.33,-.25,-1,0,0);
   b.twist+=.42*open-.58*sweep;b.pitch-=.55*bow;b.snap-=.31*bow;
   b.drive-=.08*bow;b.lift-=.046*bow
 }else if(hero===1){
   const reach=ramp(.23,.58),settle=ramp(.63,.86);
   hand(1,.41,.14,-.14,.32,-.56,-.91);
   hand(0,-.17,.24,-.44,-1,0,0);
   hand(0,-.57,.97-.19*settle,-.27,-1,0,0,reach);
   b.pitch+=.13*reach-.08*settle;b.roll+=.095*reach;
   b.twist-=.35*reach;b.snap+=.26*reach-.15*settle;b.lift-=.13*beat(0,.17,.21,.43)
 }else if(hero===2){
   const coil=beat(0,.15,.17,.29),turn=ramp(.21,.61),land=ramp(.54,.68);
   const air=Math.max(0,Math.min(1,(t-.19)/.44));
   b.hop=4*air*(1-air)*.82;b.spin=Math.PI*2*turn;
   b.lift-=.19*coil+.29*land-.12*ramp(.7,.94);
   b.stance+=.11*land;b.pitch-=.39*coil+.32*land;b.snap+=.18*land;
   for(const i of [0,1]){
     const s=2*i-1;
     hand(i,s*.64,.48,.07,s*.87,.36,.25);
     hand(i,s*.26,.25,-.46-i*.105,-s*.84,.54,-.13,land)
   }
 }else if(hero===3){
   const rise=ramp(.09,.34),welcome=ramp(.39,.73);
   for(const i of [0,1]){
     const s=2*i-1;
     hand(i,s*.22,.96,-.145,s,1,0,rise);
     hand(i,s*.806,.51+.12*Math.sin(welcome*Math.PI),-.192,s,0,0,welcome)
   }
   b.lift-=.105*beat(.02,.2,.29,.48);b.snap-=.32*rise-.44*welcome;
   b.pitch+=.073*welcome;b.roll+=.038*welcome
 }else if(hero===4){
   const left=beat(.02,.16,.19,.37),right=beat(.28,.41,.44,.59),up=ramp(.53,.79);
   b.lift-=.133*(left+right)+.101*beat(.45,.53,.58,.72)-.055*up;
   b.roll+=.21*(right-left);b.shift+=.103*(left-right);b.snap+=.19*up;
   for(const i of [0,1]){
     const s=2*i-1,beatHeight=i?right:left;
     hand(i,s*.48,.25+.51*beatHeight,-.3,s*.71,.65,-.31);
     hand(i,s*.49,.96,-.146,s*.33,.94,-.09,up)
   }
 }else if(hero===5){
   const think=ramp(0,.23),play=ramp(.34,.63),follow=ramp(.67,.93);
   hand(0,-.22,.066,-.09,-1,0,0);
   hand(1,.227,.792,-.157,.43,.873,-.15,think);
   hand(1,.083,.229,-.629,.15,-.4,-.9,play);
   hand(1,.142,.425,-.363,.23,.7,-.31,follow);
   b.snap-=.18*think-.24*follow;b.twist+=.31*play;
   b.pitch-=.25*play-.22*follow;b.drive-=.108*(play-follow)
 }else if(hero===6){
   const toss=ramp(.26,.52),rest=ramp(.55,.88),load=beat(0,.2,.24,.44);
   hand(0,-.11,.2,-.45,-1,0,0);hand(1,.12,.21,-.44,1,0,0);
   hand(1,.53,1.04,-.19,.29,.95,-.1,toss);
   hand(0,-.61,.25,.14,-1,0,0,toss);hand(1,.45,.6,-.27,.8,.5,0,rest);
   b.lift-=.211*load;b.pitch+=.19*toss-.153*rest-.27*load;
   b.snap+=.43*toss-.34*rest;b.twist+=.34*load-.31*toss;b.roll-=.184*(toss-rest)
 }else if(hero===8){
   // A yawn behind the hand, then three slow claps. He was never worried.
   const yawn=beat(.04,.2,.32,.44),clap=ramp(.44,.54),shrug=ramp(.88,.98);
   const meet=.5+.5*Math.cos(Math.PI*6*Math.max(0,Math.min(1,(t-.5)/.36)));
   hand(1,.05,.74,-.3,-.3,.9,-.2,yawn);hand(0,-.3,.2,-.2,-1,0,0,yawn);
   for(const i of [0,1]){
     const s=2*i-1;
     hand(i,s*(.035+.22*(1-meet)),.42,-.42,s*.2,.9,-.3,clap*(1-shrug));
     hand(i,s*.52,.3,-.2,s,.35,0,shrug)
   }
   b.snap-=.3*yawn;b.pitch+=.1*yawn;b.roll+=.07*clap*(1-shrug);b.lift+=.02*shrug
 }else if(hero===9){
   // A last bar on an air guitar, then a hand on the heart and a small bow.
   const play=beat(.04,.16,.5,.62),bow=ramp(.62,.82)-.3*ramp(.9,1),strum=Math.sin(Math.PI*8*t);
   hand(0,-.42,.5,-.28,-1,.3,0,play);
   hand(1,.14,.2+.07*strum,-.36,.2,-.9,-.3,play);
   hand(1,.02,.42,-.3,-.6,.5,-.4,bow);hand(0,-.3,.12,-.1,-1,-.3,0,bow);
   b.roll+=.08*play*strum;b.twist+=.2*play;b.pitch-=.42*bow;b.snap-=.2*bow;b.lift-=.04*bow
 }else{
   const gather=ramp(.06,.37),part=ramp(.39,.69),fall=ramp(.71,.96);
   b.stance+=.105*open;b.lift-=.201*gather-.176*part;b.pitch-=.36*gather-.41*part;
   b.snap+=.19*part-.14*fall;
   for(const i of [0,1]){
     const s=2*i-1;
     hand(i,s*.11,.09,-.537,s*.33,-.66,-.69,gather);
     hand(i,s*.74,.724-.395*fall,-.156,s*.53,.57-.97*fall,.8,part)
   }
 }
 return b
}

function hideVictory(){
 if($('victoryStage').hidden)return;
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
   name.textContent=roster[p.hero].name;move.textContent=victoryMoves[p.hero].name;
   name.append(move);cast.append(name)
 }
 game.classList.add('celebrating');$('victoryStage').hidden=false;
 $('hurt').style.opacity=0
}
