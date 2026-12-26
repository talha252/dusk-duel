// What a body does between its own blows: getting out of the way, taking a hit, falling and jumping. Pictures only.
// b is the body in numbers and aim() moves a hand, see pose() in fighters.js. feet are offsets from where the feet stand.
const reactions=(()=>{
  const {sin,cos,max,min,abs,round,PI}=Math,TAU=2*PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,
    sat=x=>max(0,min(x,1)),ease=x=>{x=sat(x);return x*x*(3-2*x)},smooth=(a,b,x)=>ease((x-a)/(b-a));
  const both=(aim,v,d,w)=>{for(const i of [0,1]){const s=2*i-1;aim(i,V(s*v[0],v[1],v[2]),V(s*d[0],d[1],d[2]).normalize(),w)}};
  // A whole turn towards x (right) or z (back), whichever is the longer way.
  const turnOver=(b,x,z,turn)=>{if(abs(x)>abs(z))b.flip-=Math.sign(x)*TAU*turn;else b.over+=(z<0?-1:1)*TAU*turn};
  // Ways to dodge. t runs from 0 to 1, w fades the pose in and out, x and z are the direction. A slide is the plain way.
  const dodges={
    roll(b,{t,w,x,z,aim,feet}){
      turnOver(b,x,z,smooth(.02,.9,t));
      b.lift-=.6*w;b.pitch-=1.3*w;b.snap-=.5*w;b.hop+=.1*w+.62*smooth(0,.24,t)*(1-smooth(.36,.66,t));
      both(aim,[.3,.02,-.4],[.75,.1,-.6],w);
      for(const f of feet){f.y+=.3*w;f.z-=.2*w}
    },
    flip(b,{t,w,x,z,aim,feet}){
      turnOver(b,x,z,smooth(.02,.92,t));
      b.lift-=.34*w;b.pitch-=.8*w;b.hop+=.5*sin(PI*sat(t));
      both(aim,[.34,.1,-.3],[.85,.1,.45],w);
      for(const f of feet){f.y+=.34*w;f.z-=.1*w}
    },
    cartwheel(b,{t,w,x,z,aim,feet}){
      b.flip-=(x<0?-1:1)*TAU*smooth(0,.94,t);
      b.hop+=.42*sin(PI*sat(t));b.stance+=.26*w;b.pitch=mix(b.pitch,0,w);
      both(aim,[.42,1.02,-.04],[.6,.8,0],w);
      feet[0].y+=.1*w;feet[1].y+=.1*w
    },
    spin(b,{t,w,x,z,aim,feet}){
      const s=x<0||abs(x)<.35&&z>0?1:-1;
      b.spin+=s*TAU*smooth(.02,.94,t);b.lift-=.12*w;b.hop+=.05*w;b.roll+=.16*s*w;b.pitch-=.08*w;
      both(aim,[.52,.34,-.06],[.86,.12,-.3],w);
      feet[0].y+=.16*w;feet[0].x+=.12*w
    },
    hop(b,{t,w,x,z,aim,feet}){
      const up=sin(PI*sat(t));
      b.hop+=.24*up;b.lift-=.12*w;b.pitch-=(.4+.12*z)*w;b.roll-=.24*x*w;
      both(aim,[.44,.36,-.24],[.7,.45,-.5],w);
      for(const f of feet){f.y+=.12*up;f.z-=.3*z*w;f.x-=.2*x*w}
    },
    // Just far enough, and not a step further
    lean(b,{t,w,x,z}){
      b.pitch+=(z<-.35?-.3:.52)*w;b.roll-=.55*x*w;b.twist+=.34*x*w;b.lift-=.13*w;b.drive+=.1*w;b.snap-=.22*w;b.stance+=.05*w
    },
    knees(b,{w,aim,feet}){
      b.lift-=.62*w;b.pitch+=.12*w;b.snap+=.25*w;b.drive-=.06*w;b.stance+=.1*w;
      aim(1,V(.36,.42,-.2),V(.3,.9,-.2).normalize(),w);
      for(const f of feet){f.z+=.36*w;f.y+=.02*w}
    }
  };
  // Ways to fall. t counts seconds, side is where the blow came from, down goes from 0 to 1 when the body reaches the deck.
  // feet get the place where the legs come to rest. prone fighters lie on their front.
  const falls={
    back:{hits:.45,down:t=>sat((t-.09)/.36)**2},
    prone:{prone:true,hits:.45,down:t=>sat((t-.09)/.36)**2,pose(b,t,side,down){b.pitch=mix(b.pitch-.5*ease(t/.12),b.pitch,down)}},
    // Turned around by the blow and down on the face
    whirl:{prone:true,hits:.5,down:t=>sat((t-.14)/.36)**2,pose(b,t,side){b.spin+=side*PI*smooth(0,.4,t);b.hop+=.12*sin(PI*sat(t/.42))}},
    // Knees first. For a moment it looks as if they might get up again.
    knees:{prone:true,hits:.94,down:t=>sat((t-.62)/.3)**2,pose(b,t,side,down,feet,aim){
      const w=smooth(.02,.26,t)*(1-down);
      b.lift=mix(b.lift,.5,w);b.pitch+=(.18-.4*smooth(.3,.6,t))*w;b.roll+=.08*side*sin(9*t)*w;b.snap-=.4*smooth(.25,.5,t)*w;
      both(aim,[.34,-.12,-.1],[.5,-.2,-.8],w);
      for(const f of feet)f.z+=.4*w
    }},
    // Head over heels
    tumble:{hits:.55,down:t=>sat((t-.16)/.39)**2,pose(b,t){b.over+=TAU*smooth(0,.52,t);b.hop+=.5*sin(PI*sat(t/.52))}}
  };
  // What a hit does to the body. now is the blow, late follows it, side is where it came from, away is 1 for a push backwards.
  const flinches={
    snap(b,{now,late,side,away}){
      b.pitch+=.42*now*away;b.twist+=.42*side*now;b.snap+=.62*late*away-.3*max(0,now-late)*away
    },
    // Folded around the blow, hips first
    fold(b,{now,late,side,away,aim}){
      if(away<.3)return flinches.snap(b,{now,late,side,away});
      b.pitch-=1.05*max(0,now)-.2*min(0,now);b.drive+=.2*now;b.lift-=.06*max(0,now);b.snap+=.35*late;b.twist+=.15*side*now;
      aim(0,V(-.16,.16,-.3),V(-.6,.3,-.7).normalize(),.75*sat(late))
    },
    // Half turned away
    turn(b,{now,late,side,away}){
      b.pitch+=.16*now*away;b.twist+=1.15*side*now;b.roll-=.3*side*now;b.snap+=.2*late;b.look+=.5*side*late
    },
    // One knee gives way
    buckle(b,{now,late,side,away,feet}){
      b.lift-=.24*max(0,late);b.pitch+=.12*now*away;b.roll+=.42*side*now;b.twist+=.3*side*now;b.snap-=.3*late;
      feet[side>0?1:0].z+=.2*max(0,late)
    }
  };
  // The same blow always gives the same picture, on both screens and in a paused replay.
  const pick=(list,at,i)=>list[(abs(round(at*60))+3*i)%list.length];
  return {
    dodge([front,back,side],o,b){
      const name=abs(o.x)>abs(o.z)?side:o.z<0?front:back;
      if(!dodges[name])return false;
      // The general pose crouches for a slide. The others start from a straight back.
      b.lift+=.25*o.w;b.pitch+=.4*o.w;dodges[name](b,o);return true
    },
    // From behind a body falls on its face. A heavy blow sends it flying.
    fall(p,yaw){
      const s=p.struck;
      if(!s)return falls.back;
      if(cos((s.attackYaw??yaw+PI)-yaw)>.3)return falls.prone;
      return falls[pick(s.heavy?['tumble','whirl','back']:['back','knees','whirl'],s.at,p.i||0)]
    },
    flinch(s,i,b,o){flinches[s.blocked||s.arrow?'snap':s.heavy?pick(['snap','turn'],s.at,i):pick(['snap','fold','turn','buckle'],s.at,i)](b,o)},
    dodges,falls,flinches
  }
})();
