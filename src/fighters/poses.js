// How the body moves in each skill that has no motion of its own in moves.js, found by the ID of the skill.
// b is the body in numbers, see pose() in fighters.js: every function adds its part to what the general pose has set.
// t is the phase of the skill, hits its contacts and primary the first one. ramp(a,b) rises from 0 to 1 between two
// phases, pulse(a,b,c,d) rises and falls. aim() moves a hand (1 is the right one) and points its weapon, brace() uses both.
const skillPoses=(()=>{
  const {sin,cos,max,min,PI}=Math,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,
    sat=x=>max(0,min(x,1)),ease=x=>{x=sat(x);return x*x*(3-2*x)},smooth=(a,b,x)=>ease((x-a)/(b-a));
  // One cut from the right (1) or the left (-1). drawn starts it at the scabbard.
  function cut(b,{t,ramp,pulse,aim,hands,trailsPower,pair},side,at,span,drawn=false){
    const i=side>0?1:0,hand=pair?side:1;
    const w=ramp(at-span*2.42,at-.99*span)*(1-ramp(at+.93*span,at+2.72*span)),
      pass=smooth(at-span,at+span,t),theta=side*mix(1.66,-1.48,pass),
      slope=(drawn?.115:.565)*(1-2*pass),across=sin(theta),forward=cos(theta);
    if(w===0)return;
    const v=V(.076*hand+.401*across,.351+.342*slope,-.206-.39*forward);
    const d=V(across,slope,-forward);
    if(drawn){
      const draw=1-ramp(.39,.542);
      v.lerp(V(-.218,.083,-.216),draw);d.lerp(V(-.201,-.193,.952),draw)
    }
    const pindex=pair?i:1;
    aim(pindex,v,d,w);trailsPower[pindex]=pulse(at-span*(drawn?.61:.99),at-.08*span,at+span*.81,at+1.93*span);
    if(!pair){hands[0].lerp(V(-.305,.083,-.193),w);b.holds*=1-w}
    const bias=mix(-.563,.749,pass)*side;
    b.twist=mix(b.twist,bias,w);b.roll-=.148*w*side;
    b.shift+=.088*across*w;b.pitch-=w*(.08+.22*forward);
    b.lift-=w*(drawn?.214:.086);b.drive-=w*.211*max(0,forward);
    b.strideBias+=w*.183*side
  }
  const poses={
    fangs(b,m){
      const {hits,primary,pulse}=m;
      const nextHit=hits[1]??.65;
      cut(b,m,1,primary,.121);cut(b,m,-1,nextHit,.121);
      const load=pulse(.002,.133,primary-.124,primary),swap=pulse(primary,.436,nextHit-.087,nextHit);
      b.shift+=.116*(load-swap);b.roll-=.325*(load-swap);
      b.pitch-=.152*(load+swap);b.lift-=.083*(load+swap)
    },
    drift(b,m){
      const {primary,pulse,aim,p}=m;
      // Nose in, tail out. Both hammers trail through the slide, then cross.
      const swoop=pulse(.03,.16,.5,.64),lean=p.dx||1;
      for(let i=0;i<2;i++)aim(i,V((2*i-1)*.5,.16,.2),V((2*i-1)*.62,.06,.78),swoop);
      b.lift-=.27*swoop;b.pitch-=.2*swoop;b.roll-=.34*lean*swoop;b.twist+=.3*lean*swoop;b.stance+=.12*swoop;
      cut(b,m,1,primary,.09);cut(b,m,-1,primary+.03,.09)
    },
    flash(b,m){
      const {primary,pulse}=m;
      cut(b,m,-1,primary,.175,true);
      const tuck=pulse(.02,.19,.36,.53);b.pitch-=.302*tuck;b.lift-=.067*tuck;b.twist+=.52*tuck
    },
    cleave(b,{primary,ramp,pulse,brace,trailsPower}){
      const rise=ramp(.015,.344),fall=ramp(primary-.202,primary+.022),hard=pulse(.459,primary,.658,.912),
        w=rise*(1-ramp(.69,.995)),squat=pulse(.005,.098,.109,.288),
        angle=mix(2.22,-.741,fall),over=sin(angle);
      const at=V(.218-.174*fall,mix(.909,.321,fall),mix(-.196,-.688,fall));
      const d=V(.081*(1-fall),over,-cos(angle));
      brace(at,d,w,-.194);trailsPower[1]=pulse(.426,.55,.647,.791);
      b.twist=mix(b.twist,-.119,w);b.lift-=.154*squat+.188*hard;
      b.pitch+=.116*w-.724*hard-.226*squat;b.drive-=.149*hard;
      b.stance+=.103*w;b.strideBias+=.101*w
      const braceStep=pulse(.145,.338,.426,primary);
      b.drive+=.089*braceStep;b.shift-=.12*braceStep;b.lift-=.062*braceStep
    },
    bass(b,{primary,ramp,pulse,aim,trailsPower}){
      // Both hammers go up with the leap and come down together.
      const rise=ramp(.02,.3),fall=ramp(primary-.15,primary+.02),w=rise*(1-ramp(.76,.99)),land=pulse(primary-.02,primary+.03,.72,.95);
      for(let i=0;i<2;i++){
        const d=2*i-1;
        aim(i,V(d*mix(.2,.27,fall),mix(1.02,.08,fall),mix(.06,-.56,fall)),V(d*mix(.16,.3,fall),mix(.92,-.55,fall),mix(.35,-.78,fall)),w);
        trailsPower[i]=pulse(primary-.13,primary-.04,primary+.1,primary+.24)
      }
      b.pitch+=.24*w*(1-fall)-.62*land;b.lift-=.34*land+.16*pulse(0,.05,.07,.13);b.drive-=.1*land;b.stance+=.16*land;b.twist=mix(b.twist,0,w)
    },
    nap(b,{time,pulse,hands}){
      // He sits down where he stands, chin on his chest. The shoulders rise with each snore.
      const w=pulse(.02,.14,.9,1),snore=sin(time*2.4);
      for(let i=0;i<2;i++)hands[i].lerp(V((2*i-1)*.2,-.02+.012*snore,-.24),w);
      b.lift-=.5*w;b.pitch=mix(b.pitch,-.3+.03*snore,w);b.twist=mix(b.twist,0,w);b.roll=mix(b.roll,.08,w);b.snap+=.5*w;b.stance+=.1*w;b.holds*=1-w
    },
    deal(b,{pulse,aim,hands}){
      // Chest out, blade down, the open hand held out: shake on it.
      const w=pulse(0,.14,.88,1);
      aim(1,V(.44,-.02,.02),V(.4,-.8,.3),w);hands[0].lerp(V(-.1,.3,-.6),w);
      b.pitch=mix(b.pitch,.07,w);b.twist=mix(b.twist,.16,w);b.roll=mix(b.roll,0,w);b.lift-=.05*w;b.stance+=.11*w;b.snap+=.05*w
    },
    horon(b,{t,hits,pulse,aim,hands,trailsPower}){
      // Arms high, shoulders trembling, knees quick. The whole body drops into every stamp.
      const w=pulse(.02,.16,.86,1),shake=sin(t*PI*26)*w,beat=max(...hits.map(h=>pulse(h-.03,h,h+.02,h+.13))),up=max(...hits.map(h=>pulse(h-.17,h-.07,h-.05,h)));
      aim(1,V(.44+.018*shake,.78-.12*beat,-.16),V(.22,.95,-.2),w);hands[0].lerp(V(-.44+.018*shake,.8-.12*beat,-.16),w);
      b.twist=mix(b.twist,.1*shake,w);b.roll+=.035*shake;b.pitch=mix(b.pitch,-.04-.16*beat,w);b.lift+=.03*up-.17*beat;b.snap+=.08*w;
      trailsPower[1]=max(...hits.map(h=>pulse(h-.09,h-.02,h+.02,h+.09)))
    },
    proper(b,{t,primary,ramp,pulse,brace,trailsPower}){
      // Measure, lift, cut. The second try starts from where the first one ended.
      const redo=t>=.52,at=redo?.8:primary,start=redo?.52:0,u=(t-start)/(at-start),high=smooth(0,.56,u),fall=smooth(.64,1.04,u),
        w=(redo?1:smooth(0,.3,u))*(1-ramp(.88,1)),up=redo?high:1,level=up*(1-fall),hard=redo?smooth(.8,1,u)*(1-ramp(.86,.98)):smooth(.8,1,u)*(1-ramp(.42,.53)),
        angle=mix(-.741,2.22,level);
      brace(V(.044+.174*level,mix(.321,.909,level),mix(-.688,-.196,level)),V(.081*level,sin(angle),-cos(angle)),w,-.194);
      trailsPower[1]=pulse(at-.1,at-.04,at+.03,at+.1);
      b.twist=mix(b.twist,-.119,w);b.lift-=.17*hard;b.pitch+=.1*w*level-.6*hard;b.drive-=.13*hard;b.stance+=.1*w;b.strideBias+=.1*w
    },
    promotion(b,{pulse,hands}){
      // Two hands set the crown, then the arms open for the room.
      const up=pulse(.02,.36,.56,.76),open=pulse(.56,.74,.86,1);
      for(let i=0;i<2;i++){hands[i].lerp(V((2*i-1)*.19,1.06,-.07),up);hands[i].lerp(V((2*i-1)*.56,.27,-.16),open)}
      b.pitch=mix(b.pitch,.09,max(up,open));b.twist=mix(b.twist,0,max(up,open));b.lift+=.06*max(up,open)
    },
    rollback(b,{pulse,aim}){
      // Fold in, then unfold in the old place.
      const fold=pulse(0,.2,.38,.62);
      aim(0,V(.13,.4,-.33),V(-.62,.72,-.3),fold);aim(1,V(-.13,.45,-.36),V(.62,.72,-.3),fold);
      b.lift-=.24*fold;b.pitch-=.22*fold;b.twist=mix(b.twist,0,fold)
    },
    camp(b,{t,primary,ramp,pulse,hands}){
      // Down on one knee, three strikes of the flint, then warm hands.
      const w=pulse(.02,.2,.82,.99),lit=ramp(primary-.03,primary+.12),spark=sin(3*PI*sat((t-.2)/.38))**2*(1-lit);
      for(let i=0;i<2;i++){const d=2*i-1;hands[i].lerp(V(d*(mix(.075,.23,lit)+.07*spark),mix(-.1,.17,lit)+.09*spark*i,mix(-.45,-.52,lit)),w)}
      b.lift-=.31*w;b.pitch-=w*mix(.5,.27,lit);b.drive-=.05*w;b.stance+=.06*w;b.strideBias+=.26*w;b.twist=mix(b.twist,0,w);b.snap+=.14*w*lit
    },
    zip(b,{primary,ramp,pulse,hands,trailsPower}){
      // Throw the hook, lean back as the rope goes tight, then both boots lead the way.
      const throwing=pulse(.02,.14,.2,.32),hang=pulse(.2,.34,.74,.94),kick=pulse(.36,primary-.05,.76,.95);
      hands[1].lerp(V(.2,mix(.2,.66,ramp(.06,.18)),mix(.2,-.62,ramp(.06,.18))),throwing);hands[0].lerp(V(-.27,.28,-.3),throwing);
      for(let i=0;i<2;i++)hands[i].lerp(V((2*i-1)*.06,.5+.09*i,-.5+.1*i),hang);
      b.twist=mix(b.twist,0,max(throwing,hang));b.pitch+=.17*hang+.5*kick;b.lift-=.12*pulse(.1,.2,.27,.36)+.1*kick;b.drive+=.16*kick;b.snap-=.34*kick;
      trailsPower[1]=pulse(primary-.12,primary-.03,primary+.07,primary+.2)
    },
    dance(b,{t,hits,ramp,pulse,aim,trailsPower}){
      const w=pulse(.016,.181,.824,.995);
      // Three successive contacts alternate hands, then the feet pivot home.
      const [first=.26,next=.52,last=.78]=hits;
      b.spin=t<first?mix(-.35*ease(t/.078),PI*.5,ramp(.072,first)):
        t<next?(.5+(t-first)/(next-first))*PI:
        t<last?(1.5+(t-next)/(last-next))*PI:mix(2.5*PI,4*PI,ramp(last,1));
      b.pitch=mix(b.pitch,-.136,w);b.twist=mix(b.twist,0,w);b.lift-=.091*w+.062*sin(PI*t/.26)*w;
      for(let i=0;i<2;i++){
        const d=2*i-1,y=d*.18*cos(t*14);
        aim(i,V(d*.762,.412+y,-.119),V(d,y*1.36,-.017),w);
        trailsPower[i]=pulse(.139,.252,.786,.929);
      }
    },
    snare(b,{ramp,pulse,hands}){
      const w=pulse(.023,.295,.603,.94),toss=ramp(.229,.497);
      b.lift-=.255*w;b.pitch-=.382*w;b.twist=mix(b.twist,mix(-.457,.652,toss),w);
      hands[0].lerp(V(-.421,.329,.05),w);
      hands[1].lerp(V(.498-.421*toss,.057+.313*toss,.223-.923*toss),w);
      b.strideBias+=.206*w
    }
  };
  poses.deadline=poses.snare;
  return poses
})();
