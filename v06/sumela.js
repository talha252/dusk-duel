// The terrace below Sumela, a monastery built into a cliff above a misty spruce valley.
function sumelaScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,flames,rand,rnd,pick,point,PI,TAU,sin,cos,abs,min,max}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const plaster=0xd9c7a3,stone=0x9c8f7a,tile=0xa04c31,wood=0x5b3a27,dark=0x2a2322,lamp=0xffc46a,leaf=[0x2f5a3d,0x3b6b41,0x274e3a,0x4c7a45];
  const fires=[];
  // Angles are measured from the cliff at -z. The valley opens behind.
  const turn=a=>abs(Math.atan2(-sin(a),-cos(a)));
  const ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
  function spruce(x,y,z,h,c=pick(leaf)){
    pole(x,y,z,h*.03,h*.02,h*.25,0x3b2c25,4);
    for(let l=0;l<3;l++)pole(x,y+h*(.14+.25*l),z,h*(.23-.055*l),0,h*(.42-.02*l),shade(c,.82+.2*l),6)
  }

  // The shelf carries the terrace. On the valley side it breaks off into the depth.
  const N=120,shelf=[];
  for(let i=0;i<N;i++){
    const a=TAU*i/N,s=1-ease((turn(a)-1.25)/.55),r=20.5+25*s+rand(-.6,.6);
    shelf.push([point(12,a,-1),point(r,a,-1.05+rand(-.1,.1)),point(r+rand(1,3),a,-7),point(r+rand(5,8),a,-22),point(r+30,a,-62)])
  }
  for(let i=0;i<N;i++){
    const p=shelf[i],q=shelf[(i+1)%N],l=rand(.8,1.15);
    [0x7f8262,0x77705f,0x5d6350,0x3c5a44].forEach((c,n)=>quad(p[n],q[n],q[n+1],p[n+1],shade(c,l)))
  }
  batch();
  // The rock face: a hollow holds the monastery, the overhang above it leans out.
  const profile=[[-1.2,41],[6,42],[13,42],[19,37],[27,36],[38,41],[50,45],[66,52]],M=112,wall=[];
  for(let i=0;i<=M;i++){
    const d=(i/M-.5)*3.9,a=PI+d,e=1-ease((abs(d)-1.05)/.85),rib=1.4*sin(d*31)+.9*sin(d*67+2);
    wall.push(profile.map(([y,r],n)=>{
      const h=n?y*e*(1+.05*sin(d*13+n))-3*(1-e):y-4*(1-e);
      return point(r+rib*(.4+.12*n)+rand(-.7,.7)+(1-e)*8,a,h+(n?rand(-.9,.9):0))
    }))
  }
  for(let i=0;i<M;i++)for(let n=0;n<profile.length-1;n++){
    const p=wall[i],q=wall[i+1],streak=.86+.09*sin(i*1.9+n)+.1*sin(i*.7+n*1.7)+rand(-.06,.06);
    // Rust and ochre stains run down the grey limestone. The hollow lies in shadow.
    const c=blend(blend(0x8f8b82,0xb39470,.36+.36*sin(i*.31+n*1.3)),0x5b6a55,rnd()<.1?.4:.08),v=[.86,.8,.66,.98,1.08,1.1,1.05][n];
    quad(p[n],q[n],q[n+1],p[n+1],shade(c,streak*v),shade(c,streak*v),shade(c,streak*(v+.08)),shade(c,streak*(v+.08)))
  }
  batch();
  // Shrubs and small spruces hold on to the ledges, a wood grows along the top.
  for(let i=2;i<M-1;i++){
    const row=wall[i];
    if(abs(i/M-.5)>.17&&rnd()<.5){const [x,y,z]=row[pick([2,3,4])];spruce(x*.985,y-.3,z*.985,rand(1.6,3.6))}
    const [x,y,z]=row[5];if(rnd()<.55)spruce(x*.99,y-.3,z*.99,rand(2.2,4.5));
    const t=row[7];spruce(t[0],t[1]-1,t[2],rand(5,9))
  }
  batch();

  // A hipped roof with courses of tile over a timber eave.
  function roof(x,y,z,w,d,h){
    box(x,y+.12,z,w+1.1,.24,d+1.1,wood);
    const W=w/2+.7,D=d/2+.7,r=max(0,W-D),at=(u,v,t)=>[x+u*(W-(W-r)*t),y+.24+h*t,z+v*D*(1-t)];
    for(let n=0;n<5;n++){
      const s=n/5,t=s+.2,c=shade(tile,n%2?1.02:.86);
      quad(at(-1,1,s),at(1,1,s),at(1,1,t),at(-1,1,t),shade(c,1.15));quad(at(-1,-1,s),at(1,-1,s),at(1,-1,t),at(-1,-1,t),shade(c,.6));
      quad(at(1,1,s),at(1,-1,s),at(1,-1,t),at(1,1,t),shade(c,.85));quad(at(-1,1,s),at(-1,-1,s),at(-1,-1,t),at(-1,1,t),shade(c,.75))
    }
  }
  function arch(x,y,z,w,h,c,rim=stone){
    // An opening with a round head, drawn just in front of a wall.
    const R=w/2,fan=(r,zz,col)=>{
      quad([x-r,y,zz],[x+r,y,zz],[x+r,y+h-R,zz],[x-r,y+h-R,zz],col);
      for(let s=0;s<8;s++){const b=PI*s/8,e=PI*(s+1)/8;tri([x,y+h-R,zz],[x+r*cos(b),y+h-R+r*sin(b),zz],[x+r*cos(e),y+h-R+r*sin(e),zz],col)}
    };
    fan(R+.16*min(1,w),z+.03,shade(rim,1.25));fan(R,z+.06,c)
  }
  // Plastered storeys on a stone foot. Rows of small windows look out over the valley.
  function house(x,z,w,d,foot,top,rows,cols,c=plaster){
    box(x,(foot-2)/2,z,w+.5,foot+2,d+.5,stone);
    for(let n=0;n<w*1.6;n++)box(x+rand(-.47,.47)*w,rand(-.6,foot-.4),z+d/2+.27,rand(.5,1.2),rand(.25,.45),.06,shade(stone,rand(.75,1.2)));
    box(x,(foot+top)/2,z,w,top-foot,d,c);
    const f=z+d/2,H=(top-foot)/rows;
    for(let j=0;j<rows;j++){
      const y=foot+H*j;
      if(j)box(x,y,f+.04,w,.1,.1,shade(c,.78));
      for(let i=0;i<cols;i++){
        const u=x+w*((i+.5)/cols-.5),lit=rnd()<.24;
        arch(u,y+H*.22,f,min(.82,w/cols*.5),H*.56,lit?lamp:dark,0xb7a78a);
        box(u,y+H*.45,f+.08,.05,H*.42,.03,wood);box(u,y+H*.2,f+.12,min(1.05,w/cols*.64),.09,.22,stone)
      }
    }
    // Weather has washed the plaster in long streaks.
    for(let n=0;n<w*1.5;n++){
      const u=x+rand(-.48,.48)*w,l=rand(.8,2.6),v=rand(.06,.2);
      tri([u-v,top-.1,f+.02],[u+v,top-.1,f+.02],[u,top-l,f+.02],shade(c,rand(.82,.98)))
    }
    roof(x,top,z,w,d,min(2.4,d*.34))
  }
  face(PI+.02,33.5);
  house(3.5,-5.2,10,4,6,17.6,3,7,shade(plaster,.9));
  house(-9.2,-3.8,8,4.5,5,13.4,2,5,shade(plaster,.86));
  house(-1.5,0,15,5.5,3.4,14.6,4,9);
  house(-13.4,.6,8,4.6,2.6,9.4,2,5,shade(plaster,.95));
  house(10.4,.4,8,5,2.8,11.6,3,5,shade(plaster,1.03));
  batch();face(PI+.02,33.5);
  // Buttresses, a gate with steps, and a timber balcony under the eaves.
  for(const x of [-8.6,-5.2,2.4,5.8])for(let n=0;n<3;n++)box(x,.1+n*1.1,3.7-.35*n,1,1.4,1.5-.5*n,shade(stone,1.05));
  arch(-1.4,-1,3.02,1.9,3.5,wood);box(-1.4,.5,3.12,.08,3,.05,dark);
  for(let n=0;n<4;n++)box(-1.4,-.95+.17*n,4.9-.45*n,3.6-.3*n,.2,.9,shade(stone,1.12));
  box(10.4,8.5,3.5,7.4,.2,1.5,wood);box(10.4,11.4,3.6,7.8,.16,1.8,tile);
  for(let n=0;n<=6;n++){const x=6.9+n*1.166;box(x,9.95,4.15,.14,2.9,.14,wood);if(n<6)box(x+.58,7.95,3.3,.12,.9,.9,wood)}
  box(10.4,9.5,4.16,7.2,.12,.1,wood);for(let n=0;n<22;n++)box(6.95+n*.33,9.05,4.16,.06,.85,.06,wood);
  // Chimneys.
  for(const [x,y,z] of [[-5,15.6,-.6],[2.5,15.8,.4],[8.8,12.7,0],[-13,10.4,.2],[5.5,18.6,-5]]){box(x,y,z,.7,1.8,.7,stone);box(x,y+1,z,.95,.16,.95,tile)}
  batch();

  // The aqueduct climbs along the cliff on tall arches, and the narrow stair runs before it.
  const span=2.9;
  for(let i=0;i<9;i++){
    const a=PI+.62+i*.083,top=10.2-i*.42;face(a,36);
    const s=min(1.16,(top-3)*.17);
    box(-span/2,(top-1.2)/2,0,.95,top+1.2,1.7,shade(stone,1.12));
    if(i===8)box(span/2,(top-1.2)/2,0,.95,top+1.2,1.7,shade(stone,1.12));
    // The ring of the arch, filled up to the channel.
    const R=span/2-.45,Y=top-1.1-R;
    for(let n=0;n<8;n++){
      const b=PI*n/8,e=PI*(n+1)/8,u=R*cos(b),v=R*cos(e),p=Y+R*sin(b),q=Y+R*sin(e);
      quad([u,p,.85],[v,q,.85],[v,top,.85],[u,top,.85],shade(stone,n%2?1.2:1.08));
      quad([u,p,.85],[v,q,.85],[v,q,-.85],[u,p,-.85],shade(stone,.55))
    }
    box(0,top+.15,0,span+.3,.5,1.9,shade(stone,1.25));
    for(let n=0;n<7;n++)box(rand(-1.7,-1.2),rand(0,top-2),.87,rand(.3,.6),rand(.2,.36),.05,shade(stone,rand(.8,1.3)));
    if(s>.6&&i%3===1)box(-span/2,top*.45,.9,1.2,.3,.2,shade(stone,.9));
    if(i===4)batch()
  }
  batch();
  for(let n=0;n<44;n++){
    const u=n/43,a=PI+1.24-.8*u,r=31.5-.4*u,y=-1+6.2*u;
    face(a,r);
    box(0,(y-1.2)/2,0,.72,y+1.3,1.9,shade(stone,n%2?1.1:.98));
    if(n%4===0){pole(0,y,1,.05,.05,1,wood,4)}
    box(0,y+.98,1,.76,.07,.07,wood)
  }
  batch();

  // The Rock Church: a painted wall under the lip of its cave. The figures are only hinted at.
  face(PI-.8,35);
  const lip=[];
  for(let n=0;n<=16;n++){const b=PI*n/16,j=rand(-.35,.35);lip.push([[8.4*cos(b),-1+11.6*sin(b)**.8,1.8],[6.3*cos(b)+j,-1+9.2*sin(b)**.8+j,2.6],[5.8*cos(b),-1+8.8*sin(b)**.8,-3.4]])}
  for(let n=0;n<16;n++){
    const p=lip[n],q=lip[n+1],c=shade(0x8f8574,rand(.8,1.15));
    quad(p[0],q[0],q[1],p[1],c);quad(p[1],q[1],q[2],p[2],shade(c,.42));tri(p[2],q[2],[0,-1,-3.4],0x2b2420)
  }
  box(0,2.2,-1.5,9.4,6.6,2.6,0xcdb48a);roof(0,5.5,-1.5,9.4,2.6,1.1);
  const robes=[0x8c2f2a,0x2f5077,0xb98235,0x4d6b4a,0x6b3550],ochre=0xd2a24c;
  for(let row=0;row<3;row++){
    const y=.05+1.78*row;
    box(0,y+.86,-.17,9.1,1.68,.05,[0x35557a,0x7c3a2c,0x2f5470][row]);
    box(0,y+1.74,-.13,9.2,.1,.06,ochre);
    for(let i=0;i<9;i++){
      const x=-4.05+i*1.01,c=pick(robes),h=rand(.95,1.1);
      if(row===0&&i>2&&i<6)continue;
      if(i%3===0)box(x-.5,y+.86,-.13,.06,1.68,.05,ochre);
      quad([x-.33,y+.04,-.1],[x+.33,y+.04,-.1],[x+.2,y+h,-.1],[x-.2,y+h,-.1],shade(c,.9),shade(c,.9),shade(c,1.3),shade(c,1.3));
      tri([x-.12,y+.1,-.08],[x+.12,y+.1,-.08],[x,y+h*.9,-.08],0xe3cfa2);
      for(const [r,q,z] of [[.27,0xe8b94f,-.08],[.135,0xb98660,-.06]])for(let s=0;s<10;s++)
        tri([x,y+h+.16,z],[x+r*sin(TAU*s/10),y+h+.16+r*cos(TAU*s/10),z],[x+r*sin(TAU*(s+1)/10),y+h+.16+r*cos(TAU*(s+1)/10),z],q)
    }
  }
  // Time has taken patches of the paint.
  for(let n=0;n<26;n++){const x=rand(-4.4,4.4),y=rand(.1,5),r=rand(.08,.3);tri([x-r,y,-.04],[x+r,y+rand(-.1,.1),-.04],[x+rand(-.1,.1),y+r*1.5,-.04],0xcdb48a)}
  arch(0,-1,-.12,1.7,2.9,dark,ochre);
  for(const x of [-1.6,1.6]){pole(x,-1,.9,.1,.07,1.5,wood,6);pole(x,.5,.9,.18,.32,.2,0xb58a3a,8);const a=PI-.8;fires.push([sin(a)*35-x*cos(a)-.9*sin(a),.68,cos(a)*35+x*sin(a)-.9*cos(a),.5])}
  batch();

  // A dry-stone parapet with lanterns.
  for(let i=0;i<32;i++){
    const a=i*TAU/32;face(a,18.68);
    box(0,-.3,0,3.76,.41,1.5,0x857a68);
    box(0,.3,0,3.7,.8,.44,shade(stone,.6));
    for(let n=0;n<4;n++){box(-1.38+n*.92,.14,0,rand(.82,.9),.5,.62,shade(stone,rand(.82,1.16)));box(-1.4+n*.93,.54,0,rand(.8,.9),.3,.56,shade(stone,rand(.86,1.2)))}
    box(0,.76,0,3.74,.14,.78,shade(stone,1.2));
    if(i%4===2){
      box(0,1.2,0,.42,.8,.42,shade(stone,1.05));box(0,1.63,0,.6,.1,.6,stone);
      box(0,1.92,0,.3,.42,.3,lamp);for(const d of [-1,1])for(const e of [-1,1])box(.17*d,1.92,.17*e,.05,.48,.05,dark);
      pole(0,2.16,0,.33,0,.28,tile,4)
    }else if(i%4===0&&turn(a)>.5){for(let n=0;n<5;n++)pole(rand(-1.5,1.5),.8,rand(-.2,.2),.12,.02,rand(.12,.3),pick(leaf),5)}
    if(i%8===7)batch()
  }
  // Spruces on the shelf, clear of the view of the monastery.
  for(let i=0;i<64;i++){
    const a=rand(0,TAU),t=turn(a);
    if(t<1.05)continue;
    const r=t>1.35?rand(21,24):rand(23,33);
    frame(sin(a)*r,cos(a)*r);spruce(0,t>1.6?-rand(2,7):-1.1,0,rand(5,10.5))
  }
  batch();

  // Ridge after ridge of forest fades into the haze across the valley.
  const haze=0xb9cbc9;
  frame();pole(0,-66,0,176,176,1,blend(leaf[0],haze,.55),48);
  for(let j=0;j<4;j++){
    const r=58+25*j,rows=[],Q=132,fade=.2+.2*j;
    for(let i=0;i<Q;i++){
      const a=TAU*i/Q,v=1-Math.exp(-(((PI-turn(a))/.33)**2))*(.75-.12*j);
      const h=-30+(20+15*j+(9+3*j)*sin(a*4+j*2.2)+5*sin(a*9+j)+rand(-1.5,1.5))*v+8*j*v;
      rows.push([point(r-14,a,-64),point(r-5+rand(-2,2),a,-64+(h+64)*.55),point(r,a,h),point(r+16,a,-64)])
    }
    for(let i=0;i<Q;i++){
      const p=rows[i],q=rows[(i+1)%Q],c=blend(pick(leaf),haze,fade),low=blend(pick(leaf),0xd9e2dc,min(.9,fade+.38));
      quad(p[0],q[0],q[1],p[1],low);quad(p[1],q[1],q[2],p[2],low,low,c,c);quad(p[2],q[2],q[3],p[3],shade(c,.8));
      const a=TAU*i/Q;
      if(turn(a)<.9&&j<2)continue;
      for(let n=0;n<(j<2?7:3);n++){
        const t=n/(j<2?7:3),u=rand(0,1),h=rand(3.4,6)*(1+.12*j),m=p[1].map((e,g)=>e+(p[2][g]-e)*(1-t)),o=q[1].map((e,g)=>e+(q[2][g]-e)*(1-t));
        const x=m[0]+(o[0]-m[0])*u,y=m[1]+(o[1]-m[1])*u,z=m[2]+(o[2]-m[2])*u,g=blend(pick(leaf),haze,min(.9,fade+t*.3)),s=h*.26,w=cos(a)*s,e=-sin(a)*s;
        // A flat tree is enough out here: a light and a dark half that face the arena.
        tri([x-w,y-1,z-e],[x,y-1,z],[x,y+h,z],shade(g,1.16));tri([x,y-1,z],[x+w,y-1,z+e],[x,y+h,z],shade(g,.84))
      }
    }
    batch()
  }

  // Banks of mist drift through the valley.
  const banks=[];
  for(let n=0;n<16;n++){
    const w=rand(20,38),h=rand(2.2,5),c=pick([0xe9efec,0xdbe5e4,0xf5efe2]);
    for(let s=0;s<14;s++){
      const u=s/14*2-1,v=(s+1)/14*2-1,f=t=>h*Math.sqrt(max(0,1-t*t))*(1+.22*sin(t*9+n));
      quad([u*w,-f(u)*.5,0],[v*w,-f(v)*.5,0],[v*w,f(v),0],[u*w,f(u),0],c)
    }
    const mesh=batch(false),m=mesh.material;
    m.transparent=true;m.opacity=rand(.26,.44);m.depthWrite=false;
    banks.push({mesh,a:rand(-1.35,1.35),r:rand(44,104),y:rand(-14,6),speed:rand(.01,.027)*pick([-1,1]),phase:rand(0,7)})
  }
  // Swifts circle in front of the cliff.
  const birds=[];
  for(let n=0;n<11;n++){
    tri([0,0,-.3],[0,0,.3],[-.95,.16,-.16],dark);tri([0,0,-.3],[0,0,.3],[.95,.16,-.16],0x3a3230);
    const mesh=batch();
    birds.push({mesh,r:rand(5,13),y:rand(15,25),speed:rand(.32,.6),phase:rand(0,TAU),x:rand(-9,9)})
  }
  const fire=flames(fires);
  return time=>{
    for(const b of banks){
      // Swing to and fro on the valley side, so no bank ever crosses the rock.
      const a=b.a+.35*sin(time*b.speed+b.phase);
      b.mesh.position.set(b.r*sin(a),b.y+.8*sin(time*.13+b.phase),b.r*cos(a));b.mesh.rotation.y=a+PI
    }
    for(const b of birds){
      const a=time*b.speed+b.phase;
      b.mesh.position.set(b.x+b.r*sin(a),b.y+1.2*sin(a*1.7),-22+b.r*.6*cos(a));b.mesh.rotation.set(0,a+PI/2,.35);
      b.mesh.scale.y=1+4*sin(time*7+b.phase)
    }
    fire(time)
  }
}
sceneries[9]=sumelaScenery;
