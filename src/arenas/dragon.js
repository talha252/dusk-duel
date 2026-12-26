// A limestone river valley. Everything beyond the deck is scenery.
function dragonScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,PI,TAU,sin,cos,abs,sqrt,max}=k;
  const ink=0x182f37,red=0xb42f22,gold=0xf3ac45,stone=0x8a9684;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const at=(x,y,z,r,t)=>[x+sin(t)*r,y,z+cos(t)*r];

  // Pale edges on the river and short, broken reflections under the bridge.
  frame();
  pole(0,-3,0,98,98,1.55,0x27625e,56);
  for(let i=0;i<480;i++){
    const x=rand(-42,42),z=rand(-42,42),w=rand(.38,2.2),c=pick([0x6fcbb8,0x57a398,0x3a937d,0x469795]);
    tri([x,-1.42,z],[x+w,-1.42,z-.05],[x+.35*w,-1.42,z+rand(.04,.23)],c)
  }
  batch().name='Reflecting water';

  // Paint the columnar slopes with green shoulders and a misty waterline.
  const ledges=[];
  function crag(x,z,h,w,far=false){
    const n=far?9:12,lean=rand(-.36,.36)*w;
    const sides=Array.from({length:n},()=>rand(.75,1.18));
    const colors=Array.from({length:n},(_,i)=>shade(far?0x51888a:0x315959,rand(.54,1.22)+.34*sin(TAU*i/n)));
    let lower;
    for(const [height,radius,fog,moss] of [[-3,1.26,.71,0],[.18,1,.35,0],[.74,.78,.08,.12],[.91,.59,0,.65],[1,.31,0,1]]){
      const y=height<0?height:height*h;
      const upper=sides.map((v,i)=>at(x+lean*max(0,height),y+h*rand(-.046,.046),z,w*v*radius*rand(.89,1.11),TAU*i/n));
      if(lower)for(let i=0;i<n;i++){
        const j=(i+1)%n,c=blend(colors[i],0xcbe4c8,fog);
        const top=blend(c,shade(0x75a552,rand(.46,1.18)),moss);
        quad(lower[i],lower[j],upper[j],upper[i],c,c,top,shade(top,.92));
        if(height===1)tri(upper[i],upper[j],[x+lean,h*1.03,z],top);
      }
      lower=upper
    }
    if(h>4&&!far)ledges.push([x+lean,z,h,w])
  }
  for(let i=0;i<38;i++){
    const a=i*TAU/38+rand(-.05,.05),r=rand(72,99);
    // Leave a gap in the ridge for the sun.
    const height=rand(11,36);
    crag(r*sin(a),r*cos(a),abs(a-PI-.308)<.13?height*.32:height,rand(5,12),true);
    if(i%10===9||i===37)batch()
  }
  for(let i=0;i<16;i++){
    const a=(i+.48)*TAU/16,r=rand(42,60);
    crag(r*sin(a),r*cos(a),rand(7,20),rand(4.6,8.3));
    if(i%4===3)batch()
  }
  // Pines clinging to the summit. Use fixed angles to leave the skyline
  // independent of any later changes to the order of scenery generation.
  for(const [x,z,h,w] of ledges){
    for(let j=-2;j<=2;j++){
      const sx=x+j*w*.118,sz=z+.21*w*sin(j*4),y=h*.96,d=w*(.25+.09*sin(x+z+j*2.73));
      pole(sx,y,sz,.081,.041,d,0x253c3b,4);
      for(let l=0;l<3;l++)pole(sx+sin(j+l)*.3,y+d*(.43+l*.26),sz,d*(.61-.13*l),0,.42*d,l===2?0x7c9a41:0x346244,6)
    }
  }
  batch();

  // Water pours off a ledge in translucent-looking ribbons. Each little
  // highlight slides down its own thread, accelerating under gravity.
  const jets=[];
  function cataract(a,r,h,w){
    face(a,r);
    crag(0,-w*1.41,h-.23,w*.97);
    for(const d of [-1,1])crag(d*w*.94,-w*.33,h*rand(.76,1.29),w*rand(.41,.54));
    for(let j=-6;j<=6;j++){
      const x=j*w*.094,top=h*(1+.027*cos(j*4.7)),z=-.77+.22*sin(j*1.92);
      box(x,top*.5-1,z-w*.42,w*.113,top+2,w*.84,shade(0x375658,.8+.25*cos(j*2)));
      box(x,top-.15,z-w*.39,w*.121,.46,w*.81,0x5a8144)
    }
    const layer=(x,y,depth)=>[x,y,depth+1.65*sqrt(1-y/h)];
    for(let i=0;i<26;i++){
      const x=w*(i/26-.5),b=x+w/25.6,z=rand(.16,.53);
      const c=pick([0x90dbcc,0x74c4c3,0xd0f1da,0x4ea5ab]);
      const top=[x,h,-w*.5],crest=layer(x,h,z),mid=layer(x,.88*h,z),base=layer(x,-1.39,z);
      quad(top,[b,h,-w*.5],layer(b,h,z),crest,c);
      quad(crest,layer(b,h,z),layer(b,.88*h,z),mid,0xe6f4ce,0xe6f4ce,c,c);
      quad(mid,layer(b,.88*h,z),layer(b,-1.39,z),base,c,c,0xc5f8e5,0xc5f8e5)
    }
    box(0,h-.35,-w*.42,w*1.2,.61,w,0x567550);
    for(let i=0;i<35;i++)pole(rand(-w*.6,w*.6),-1.46,rand(1.64,3.1),rand(.25,.82),0,rand(.24,1.44),pick([0xb1e8d8,0x8bd4c6,0xc6eed5]),5);
    batch();
    face(a,r);
    for(let i=0;i<65;i++)tri([0,0,0],[0,0,0],[0,0,0],pick([0xf1fff1,0xc0f4e3,0xfffce5]));
    const water=batch(),p=water.geometry.attributes.position;
    water.frustumCulled=false;p.setUsage(T.DynamicDrawUsage);
    const sa=sin(a),ca=cos(a);
    const set=(i,x,y,z)=>p.setXYZ(i,sa*(r-z)-ca*x,y,ca*(r-z)+sa*x);
    const threads=Array.from({length:p.count/3},()=>({x:rand(-.48,.48)*w,speed:rand(.56,1.11),offset:rnd()}));
    jets.push(time=>{
      let i=0;
      for(const f of threads){
        const u=(time*f.speed+f.offset)%1,y=h-(h+1.54)*u*u,z=.62+1.65*u;
        set(i++,f.x,y,z);set(i++,f.x+.084,y,z);set(i++,f.x+.042,y+.27+1.24*u,z-.097)
      }
      p.needsUpdate=true
    })
  }
  cataract(PI+.04,45,13,7.75);
  cataract(.48,37,11.4,6.1);
  cataract(-1.44,34,8.8,7.1);

  // Curved ceramic tile courses rise to a brass finial at every corner.
  function roof(y,w){
    for(let side=0;side<4;side++){
      const f=(u,r,v)=>{
        const x=u*r*w,z=r*w,h=y+w*(v+.25*u**6*r*r);
        return [[x,h,z],[z,h,-x],[-x,h,-z],[-z,h,x]][side]
      };
      const tile=shade(0x196158,[1,.78,.57,1.1][side]);
      for(let j=0;j<12;j++){
        const l=j/6-1,r=(j+1)/6-1;
        const c=shade(tile,j%2?1.3:1);
        quad(f(l,1,0),f(r,1,0),f(r,.67,.07),f(l,.67,.07),c);
        quad(f(l,.67,.07),f(r,.67,.07),f(r,.29,.31),f(l,.29,.31),shade(c,.79));
        tri(f(l,.29,.31),f(r,.29,.31),[0,y+.54*w,0],c);
        quad(f(l,1,0),f(r,1,0),f(r,1,-.034),f(l,1,-.034),gold);
        tri(f(l,1,-.034),f(r,1,-.034),[0,y-.18*w,0],0x482d26)
      }
      const [x,h,z]=f(1,1,0);
      pole(x,h,z,.095,0,.43,gold,5);
      quad(f(.96,.98,.03),f(1,1,.019),f(1,1.14,.078),f(.99,1.09,.08),gold)
    }
    pole(0,y+.47*w,0,.21,0,.94,gold,6)
  }
  function lantern(x,y,z,s){
    const ring=(u,r,t)=>at(x,y+s*u,z,s*r,t*TAU/8);
    for(let i=0;i<8;i++){
      for(const [u,v,a,b] of [[-.52,-.25,.26,.49],[-.25,.25,.49,.49],[.25,.52,.49,.26]]){
        const c=i%2?0xff742f:0xf64a24;
        quad(ring(u,a,i),ring(u,a,i+1),ring(v,b,i+1),ring(v,b,i),v===.25?c:0xd32817)
      }
      quad(ring(-.027,.491,i),ring(-.027,.491,i+1),ring(.027,.491,i+1),ring(.027,.491,i),0xffc653)
    }
    box(x,y+.56*s,z,.52*s,.1*s,.52*s,ink);
    box(x,y-.55*s,z,.48*s,.1*s,.48*s,gold);
    tri([x-.064*s,y-.56*s,z],[x+.09*s,y-.56*s,z],[x,y-1.12*s,z],0xe8401a)
  }
  function tower(x,z,h,levels,a,s){
    frame(x,z,a);
    crag(0,0,h,4.93*s);
    box(0,h*.5-1,0,6.76*s,h+1.98,6.76*s,0x49594e);
    for(const j of [-1,1])box(j*3.18*s,h*.5-1,3.38*s,.42*s,h+1.97,.42*s,stone);
    box(0,h,0,7.3*s,.6,7.3*s,stone);
    for(let i=0;i<levels;i++){
      const w=(4.95-i*.55)*s,y=h+.26+i*3.38*s,b=w*.59;
      box(0,y+.12,0,2.5*b,.28,2.5*b,ink);
      box(0,y+.32,0,2.38*b,.15,2.38*b,gold);
      if(levels>1){
        box(0,y+1.76*s,0,1.93*b,3.03*s,1.93*b,0x712a26);
        for(const d of [-1,1])for(const j of [-1,0,1]){
          box(j*b*.55,y+1.81*s,d*b,.35*b,1.48*s,.036,0xffbb5c);
          box(d*b,y+1.81*s,j*b*.55,.036,1.48*s,.35*b,0xe4883e)
        }
      }
      for(const d of [-1,1])for(const j of [-1,1]){
        box(j*b,y+1.73*s,d*b,.35*s,2.96*s,.35*s,red);
        box(j*b,y+2.84*s,d*b,.66*s,.31*s,.66*s,gold);
        if(i===0)lantern(j*b*1.16,y+2.42*s,d*b*1.16,.85*s)
      }
      box(0,y+3.15*s,0,b*2.36,.43*s,b*2.36,red);
      roof(y+3.46*s,w)
    }
    batch()
  }
  tower(-13,-23,1.26,1,.2,1.11);
  tower(13,-23,1.26,1,-.2,1.11);
  tower(0,31,.53,3,PI+.25,1.21);
  tower(32,3,.08,2,1.32,1);
  tower(-27,14,.55,1,-1.43,.88);

  // The moon bridge frames the waterfall without crossing the fighting area.
  frame(0,-23);
  const deck=x=>1.52+3.53*(1+cos(PI*x/11))*.5;
  const arch=x=>-1.69+5.54*sqrt(Math.max(0,1-x*x/37));
  for(let i=0;i<44;i++){
    const a=i*.5-11,b=a+.5,A=deck(a),B=deck(b),C=arch(a),D=arch(b);
    const brick=shade(stone,rand(.84,1.05));
    quad([a,A,2],[b,B,2],[b,D,2],[a,C,2],brick);
    quad([a,C,2],[b,D,2],[b,D,-2],[a,C,-2],0x405554);
    quad([a,A,2],[b,B,2],[b,B,-2],[a,A,-2],0xafbfa2);
    quad([a,C,2.03],[b,D,2.03],[b,D+.4,2.03],[a,C+.4,2.03],0xc6cbb0);
    for(const d of [-1,1]){
      const z=d*1.86;
      for(const y of [.31,.84])quad([a,A+y,z],[b,B+y,z],[b,B+y+.13,z],[a,A+y+.13,z],red);
      if(i%3===1){
        box(a,A+.43,z,.19,1.42,.19,0x92291d);
        box(a,A+1.21,z,.23,.16,.23,gold)
      }
    }
  }
  batch();

  // Drooping silk lantern strings flank the quieter stretches of river.
  for(const a of [.86,-.65,1.91,-1.96]){
    face(a,21);
    for(const d of [-1,1]){
      box(d*5,.96,0,.22,6.44,.22,red);
      box(d*5,4.26,0,.44,.15,.44,gold);
      pole(d*5,-1.54,0,.68,.5,1.97,ink,7)
    }
    const cord=(x,offset)=>[x,3.17+x*x*.039+offset,0];
    for(let j=0;j<20;j++){
      const x=j*.5-5;
      quad(cord(x,0),cord(x+.5,0),cord(x+.5,.044),cord(x,.044),ink);
      if(j%3===1)lantern(x,cord(x,-.53)[1],0,.89)
    }
    batch()
  }
  // Bamboo silhouettes, foliage and stones along the riverbank.
  for(let i=0;i<15;i++){
    const a=(i+.5)*TAU/15;
    if(abs(a-PI)<.38||abs(a-1.44)<.22||abs(a-4.85)<.21||abs(a-.48)<.22)continue;
    face(a,rand(22,27));
    crag(0,0,.39,3.72);
    for(let j=0;j<15;j++){
      const x=rand(-2.85,2.85),z=rand(-1,1),h=rand(2,6.8);
      pole(x,0,z,.06,.025,h,0x3b642e,4);
      for(let l=0;l<12;l++){
        const y=h*rand(.47,1),dx=rand(-1.09,1.09);
        tri([x,y,z],[x+.62*dx,y+.27,z+.11],[x+dx,y+rand(-.3,.48),z+.36],pick([0x2e5c39,0x78a33d,0x527d3e,0x8fb955]))
      }
    }
    batch()
  }
  return time=>{for(const run of jets)run(time)}
}
