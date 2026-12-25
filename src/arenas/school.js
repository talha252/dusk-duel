// The yard of Yomra Science High School, between the Black Sea and the hazelnut hills.
function schoolScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,point,PI,TAU,sin,cos,abs,min,max}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const red=0xc8202f,white=0xf4f1ea,steel=0x8d97a3,dark=0x26303a,leaf=[0x3f7d3c,0x558f42,0x2f6b3a,0x6da04a],roofs=[0xb5532f,0xc4683d,0x9d4630];
  // The school stands at -z with the sea behind it. Hills close the view to the south.
  const turn=a=>abs(Math.atan2(sin(a),cos(a)));
  function hip(x,y,z,w,d,h,c){
    const m=[x,y+h,z],p=[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
    p.forEach((q,i)=>tri(q,p[(i+1)%4],m,shade(c,[1.1,.85,.6,.75][i])))
  }
  frame();
  // Asphalt round the court, then grass, then the slope down to the shore.
  pole(0,-3,0,30,30,2,0x6f7680,56);
  pole(0,-3.2,0,52,46,2.02,0x6b9a4c,56);
  pole(0,-16,0,190,190,1,0x2f7d9c,64);
  for(let i=0;i<620;i++){
    const a=PI+rand(-1.45,1.45),r=rand(58,180),x=r*sin(a),z=r*cos(a),w=rand(1,6);
    tri([x,-14.9,z],[x+w,-14.9,z+.2],[x+w*.6,-14.9,z+rand(.3,1)],pick([0x4b9bb5,0x5fb0c4,0x276f8f,0xa9dce0]))
  }
  batch();
  // Hills run down to the water on both sides.
  for(let j=0;j<3;j++){
    const r=62+26*j,rows=[],Q=120;
    for(let i=0;i<Q;i++){
      const a=TAU*i/Q,v=max(0,min(1,(1.95-.12*j-turn(a))/1.1)),h=-17+v*(24+15*j+5*sin(a*5+j*2)+3*sin(a*11+j)+rand(-1,1));
      rows.push([point(r-16,a,-17),point(r-7,a,-17+(h+17)*.55),point(r,a,h),point(r+20,a,-17),v])
    }
    for(let i=0;i<Q;i++){
      const p=rows[i],q=rows[(i+1)%Q],c=blend(pick(leaf),0xb7d3dc,.12+.24*j);
      if(p[4]+q[4]===0)continue;
      quad(p[0],q[0],q[1],p[1],shade(c,1.1));quad(p[1],q[1],q[2],p[2],c);quad(p[2],q[2],q[3],p[3],shade(c,.8));
      // Rows of hazel, tea and scattered houses with red roofs.
      for(let n=0;n<(j<2?6:3)&&p[4]>.15;n++){
        const t=rnd(),u=rnd(),m=p[1].map((e,g)=>e+(p[2][g]-e)*t),o=q[1].map((e,g)=>e+(q[2][g]-e)*t),x=m[0]+(o[0]-m[0])*u,y=m[1]+(o[1]-m[1])*u,z=m[2]+(o[2]-m[2])*u;
        if(n===0&&rnd()<.6){
          frame(x,z,Math.atan2(x,z)+PI);const w=rand(2.2,3.6),h=pick([2,3,4.2]);
          box(0,y+h/2-.5,0,w,h+1,2.4,blend(pick([white,0xe8d3b0,0xdcb7a0,0xc9d6dc]),0xb7d3dc,.15*j));
          for(let e=0;e<h-1;e++)for(const d of [-.25,.25])box(w*d,y+.7+e,1.22,.45,.55,.05,dark);
          hip(0,y+h,0,w+.8,3.2,1.1,pick(roofs));frame()
        }else{const s=rand(.9,2);pole(x,y-.6,z,s,0,s*1.9,blend(pick(leaf),0xb7d3dc,.1+.22*j),5)}
      }
    }
    batch()
  }
  batch();
  // A freighter and fishing boats off the coast.
  const boats=[];
  for(const [a,r,s] of [[PI-1.12,150,2.4],[PI+1.02,112,1],[PI-1.0,96,.8],[PI+1.2,92,.7]]){
    quad([-5,0,0],[5,0,0],[6.4,1.8,0],[-5.6,1.8,0],s>2?0x9c2f2a:0x2a5f8c);box(0,2,0,11.6,.4,1.6,white);
    box(-3.4,3.2,0,2.6,2.2,1.4,white);box(-3.4,3.5,.74,2.1,.5,.06,dark);
    if(s>2)for(let n=0;n<4;n++)box(-.6+n*1.6,2.9,0,1.4,1.4,1.3,pick([0xd0703a,0x3c7f9e,0xd8b23f,0x5c8f58]));else pole(1,2.2,0,.08,.05,4,dark,4);
    const mesh=batch();mesh.position.set(r*sin(a),-15.2,r*cos(a));mesh.scale.setScalar(s);boats.push({mesh,a,r})
  }

  // A wall with framed windows, floor by floor. Colours go from the ground up.
  function wall(x,z,w,d,colors,cols,y0=-1,H=3.3){
    colors.forEach((c,j)=>{
      const y=y0+H*j,f=z+d/2;
      box(x,y+H/2,z,w,H,d,c);
      if(j)box(x,y,f+.02,w,.07,.06,shade(c,.86));
      for(let i=0;i<cols;i++){
        const u=x+w*((i+.5)/cols-.5),W=min(1.5,w/cols*.6);
        box(u,y+1.75,f+.03,W+.2,1.75,.08,white);
        for(const e of [-1,1]){
          const m=u+e*W/4,g=rnd()<.2?0xbfd8e2:0x4d6b7f;
          quad([m-W*.21,y+1,f+.09],[m+W*.21,y+1,f+.09],[m+W*.21,y+2.5,f+.09],[m-W*.21,y+2.5,f+.09],shade(g,.9),shade(g,.9),shade(g,1.35),shade(g,1.35))
        }
        box(u,y+2.05,f+.1,W,.06,.04,white);box(u,y+.84,f+.1,W+.3,.08,.18,shade(c,.8));
        if(rnd()<.12){box(u+W*.3,y+.45,f+.22,.8,.5,.36,white);pole(u+W*.3,y+.45,f+.4,.02,.02,.01,dark,4)}
      }
    });
    return y0+H*colors.length
  }
  // Standing seams run up the red sheet metal. The ridge follows the long side.
  function gable(x,y,z,w,d,h,c,over=.6){
    const W=w/2+over,D=d/2+over;
    box(x,y+.06,z,w+2*over,.14,d+2*over,white);
    for(const e of [1,-1])quad([x-W,y+.13,z+e*D],[x+W,y+.13,z+e*D],[x+W,y+h,z],[x-W,y+h,z],shade(c,e>0?1.05:.7));
    for(const e of [-1,1])tri([x+e*w/2,y+.1,z-D+.3],[x+e*w/2,y+.1,z+D-.3],[x+e*w/2,y+h-.1,z],shade(white,.86));
    for(let n=0;n<=w/1.1;n++){const u=x-W+.1+n*1.1;if(u<x+W)quad([u,y+.17,z+D],[u+.07,y+.17,z+D],[u+.07,y+h+.04,z],[u,y+h+.04,z],shade(c,.84))}
  }
  const sand=0xd9a468,blue=0x6d9fd6,sky=0x9cc6ea,roof=0x9e2436;
  // The teaching block: a sand and blue wing on the left, the entrance in the blue one before it.
  face(PI,34);
  let top=wall(-17,-3.4,9,9,[sand,sand,sand],5);
  wall(-7.6,-3.4,9.8,9.02,[blue,blue,blue],5);
  gable(-12.2,top,-3.4,18.7,9,2.5,roof);
  top=wall(4.2,-.6,14,10,[sand,blue,blue],0);
  wall(14.4,-.6,6.4,10,[sand,blue,blue],4);
  box(18.5,3.95,-.6,1.8,10.1,10.1,sky);box(17.75,3.95,-.55,.3,10.1,10.2,sand);
  gable(8.1,top,-.6,21.8,10,2.6,roof);
  batch();face(PI,34);
  // Windows of the entrance wing leave room for the door and the board.
  for(let j=0;j<3;j++)for(const x of j?[-1.6,1.1,5.4,7.2,9.6]:[7.2,9.6]){
    const y=-1+3.3*j,small=x===1.1;
    box(x,y+(small?2:1.75),4.43,small?1.2:1.55,small?.6:1.75,.08,white);box(x,y+(small?2:1.75),4.48,small?1:1.35,small?.42:1.55,.05,0x5d7f95);
    if(!small){box(x,y+1.75,4.52,.07,1.6,.04,white);box(x,y+2.1,4.52,1.35,.06,.04,white)}
  }
  box(4,1.9,4.44,4.1,3,.12,0xb9c0c6);box(4,1.8,4.52,3.7,2.8,.06,0x46525c);
  for(let n=0;n<9;n++)box(2.3+n*.425,1.8,4.57,.08,2.8,.05,white);
  for(const y of [1,2.4])box(4,y,4.57,3.7,.07,.05,white);
  box(4,3.75,5.3,5.2,.2,2,0x9e2436);for(const x of [1.6,6.4])pole(x,.4,6.1,.09,.09,3.3,steel,6);
  // The raised landing with its rail, and steps on the right.
  box(1.4,-.3,6.2,12.6,1.5,3.6,shade(sand,.93));box(1.4,.47,6.2,12.8,.08,3.8,shade(white,.8));
  for(let n=0;n<5;n++)box(8.3+n*.42,-.35-.15*n,6.2,.44,1.4-.3*n,3.4,shade(white,.72));
  for(let n=0;n<=10;n++)if(n<9)pole(-4.8+n*1.24,.5,7.9,.035,.035,.9,steel,4);
  for(const y of [.95,1.38])box(.16,y,7.9,10,.05,.05,steel);
  box(9.4,-.2,8.3,.9,1.7,.9,shade(white,.9));
  // Drainpipes.
  for(const x of [-2.75,11.1])pole(x,-1,4.5,.08,.08,9.9,shade(blue,.75),5);
  batch();

  // The board is drawn stroke by stroke, because the CPU renderer shows no textures on walls.
  face(PI,34);
  const strokes={A:[[0,0,.5,1,1,0],[.2,.36,.8,.36]],B:[[0,.52,.7,.52,.95,.72,.9,.9,.7,1,0,1,0,0,.75,0,1,.14,1,.36,.7,.52]],E:[[.95,0,0,0,0,1,.95,1],[0,.52,.8,.52]],F:[[0,0,0,1,.95,1],[0,.5,.8,.5]],
    I:[[.5,0,.5,1],[.5,1.2,.5,1.3]],L:[[0,1,0,0,.9,0]],M:[[0,0,0,1,.5,.35,1,1,1,0]],N:[[0,0,0,1,1,0,1,1]],O:[[.3,0,.7,0,1,.25,1,.75,.7,1,.3,1,0,.75,0,.25,.3,0]],R:[[0,0,0,1,.7,1,.98,.85,.98,.62,.7,.46,0,.46],[.5,.46,1,0]],
    S:[[0,.14,.25,0,.75,0,1,.16,1,.36,.75,.5,.25,.52,0,.66,0,.85,.25,1,.75,1,1,.86]],T:[[0,1,1,1],[.5,1,.5,0]],Y:[[0,1,.5,.48,1,1],[.5,.48,.5,0]],Z:[[0,1,1,1,0,0,1,0]]};
  function line(p,x,y,w,h,t,c,z=4.6){
    for(let i=0;i<p.length-2;i+=2){
      let a=x+p[i]*w,b=y+p[i+1]*h,d=x+p[i+2]*w,e=y+p[i+3]*h,l=Math.hypot(d-a,e-b)||1,u=(d-a)/l*t/2,v=(e-b)/l*t/2;
      a-=u*.8;b-=v*.8;d+=u*.8;e+=v*.8;
      quad([a-v,b+u,z],[d-v,e+u,z],[d+v,e-u,z],[a+v,b-u,z],c)
    }
  }
  function write(text,x,y,w,h,t,c){
    const step=w*1.42;x-=(text.length*step-w*.42)/2;
    for(const l of text){for(const p of strokes[l]||[])line(p,x,y,w,h,t,c);x+=step}
  }
  box(-.55,2.35,4.46,4.3,2.9,.1,white);box(-.55,2.35,4.5,4.12,2.72,.1,0xc9a92e);
  for(let n=0;n<28;n++)tri([-.55,2.98,4.58],[-.55+.58*sin(TAU*n/28),2.98+.58*cos(TAU*n/28),4.58],[-.55+.58*sin(TAU*(n+1)/28),2.98+.58*cos(TAU*(n+1)/28),4.58],0x1b2f8f);
  line([.36,1,.36,.62,0,0,1,0,.64,.62,.64,1],-.86,2.68,.62,.66,.055,white);line([.22,1,.78,1],-.86,2.7,.62,.66,.055,white);line([.2,.3,.8,.3],-.86,2.68,.62,.66,.05,white);
  write('TRABZON YOMRA',-.55,1.93,.2,.28,.05,dark);write('FEN LISESI',-.55,1.33,.27,.38,.072,dark);
  batch();

  // Tall cedars in front, as at the real gate, and spruces along the drive.
  function cedar(x,y,z,h,c=0x2c5a3c){
    pole(x,y,z,h*.03,h*.012,h*.9,0x6b4532,6);
    for(let l=0;l<8;l++){
      const t=l/8,R=h*(.21-.17*t)*rand(.8,1.15),Y=y+h*(.2+.78*t),n=7,tw=rand(0,TAU);
      for(let i=0;i<n;i++){
        const u=tw+TAU*i/n,v=.42;
        tri([x,Y+h*.09,z],[x+R*sin(u-v),Y-h*.03,z+R*cos(u-v)],[x+R*sin(u+v),Y-h*.03+rand(-.2,.1),z+R*cos(u+v)],shade(c,rand(.75,1.3)))
      }
    }
  }
  face(PI,34);
  for(const [x,z,h] of [[13.6,8.4,16.5],[17.5,9.5,11.5],[-9.4,5.5,9],[-13.2,6.2,11],[-16.6,5.4,9.6],[-20.4,6.4,12],[-23.4,3,10.5],[21.5,6.5,10]])cedar(x,-1,z,h);
  batch();

  // The rest of the campus and the neighbours.
  function flats(a,r,w,d,floors,c,e,yaw=0){
    face(a,r);frame(sin(a)*r,cos(a)*r,a+PI+yaw);
    const H=3,h=H*floors;box(0,h/2-3,0,w,h+4,d,c);
    for(const s of [-1,1])box(s*w*.36,h/2-3,.12,w*.2,h+4,d,e);
    for(let j=0;j<floors;j++)for(let i=0;i<4;i++){
      const x=w*((i+.5)/4-.5),y=j*H+.6;
      box(x,y,d/2+.17,w*.13,1.5,.06,white);box(x,y,d/2+.21,w*.105,1.3,.05,rnd()<.2?0xa9c6d4:0x56707f);
      if(i===1){box(0,y-1,d/2+.7,w*.26,.12,1.3,shade(c,.9));box(0,y-.5,d/2+1.3,w*.26,.9,.06,shade(e,1.1))}
    }
    box(0,h-.9,0,w+.7,.3,d+.7,white);hip(0,h-.75,0,w+1,d+1,2.2,pick(roofs));
    box(w*.2,h+.4,0,.8,1.6,.8,shade(e,.9))
  }
  flats(PI-.82,52,15,11,8,0xe7e4dd,0x9a6b50,-.1);flats(PI-1.12,60,13,10,6,0xe9d9bd,0xc4683d);
  flats(PI+.83,54,16,11,6,0xe3d6c4,0xb98a72,.15);flats(PI+.6,72,18,10,8,0xd6dde0,0x8f7f78);
  flats(PI-.62,74,14,10,9,0xe9e3d3,0x7f97a4);flats(PI+1.12,66,13,10,5,0xf0e6d2,0xd08a4a);
  batch();
  // Dormitory, sports hall and dining hall.
  face(PI-1.5,33);top=wall(0,0,15,8,[blue,blue,blue],6);box(-3.8,3.95,.1,2,10,8.1,sand);gable(0,top,0,15,8,2.2,roof);
  for(let n=0;n<3;n++)cedar(rand(-11,-8.5)+n*9.6,-1,5.5,rand(7,10));
  batch();face(PI+1.5,35);
  box(0,2.2,0,22,6.4,12,0xe2b64c);
  for(let n=0;n<6;n++){box(-9.2+n*3.68,1.9,6.03,2.7,5.2,.1,n%2?blue:shade(blue,1.1));box(-9.2+n*3.68,4.1,6.1,2.5,.8,.06,0x4d6b7f)}
  gable(0,5.4,0,22,12,2.8,0xb4bec6,.5);
  box(6,.6,6.15,2.4,3.2,.12,dark);
  batch();face(.62,34);
  top=wall(0,0,14,9,[blue,sand],7);box(0,top+.1,0,15.4,.25,10.4,white);
  for(let n=0;n<4;n++){const f=n/4,g=f+.25,at=(u,v,t)=>[u*(7.7-4.4*t),top+.2+2.8*t,v*5.2*(1-t)],c=shade(roof,n%2?1.05:.92);
    quad(at(-1,1,f),at(1,1,f),at(1,1,g),at(-1,1,g),c);quad(at(1,1,f),at(1,-1,f),at(1,-1,g),at(1,1,g),shade(c,.8));quad(at(-1,1,f),at(-1,-1,f),at(-1,-1,g),at(-1,1,g),shade(c,.72))}
  batch();
  // A football cage with green netting and floodlights.
  face(-.52,35);
  box(0,-.96,0,24,.08,14,0x3f9a4a);
  for(const x of [-12,12])box(x*.5,-.9,0,.1,.03,14,white);box(0,-.9,0,.1,.03,14,white);
  for(let n=0;n<=12;n++)for(const z of [-7,7])pole(-12+2*n,-1,z,.06,.06,5,0x2f6b4a,4);
  for(let n=0;n<=7;n++)for(const x of [-12,12])pole(x,-1,-7+2*n,.06,.06,5,0x2f6b4a,4);
  for(let j=0;j<9;j++)for(const z of [-7,7])box(0,-.6+j*.55,z,24,.025,.025,0x3b7d57);
  for(let n=0;n<48;n++)box(-11.75+n*.5,1.5,7,.02,5,.02,0x3b7d57);
  for(const [x,z] of [[-12.6,-7],[12.6,-7]]){pole(x,-1,z,.22,.12,13,steel,6);box(x,12.2,z,2.4,1.3,.3,steel);for(let n=0;n<6;n++)box(x-.8+.8*(n%3),11.9+.6*(n>2),z+.18,.55,.42,.06,0xfff6d8)}
  batch();
  // The blue arc of benches where classes sit outside.
  for(let j=0;j<3;j++)for(let n=0;n<16;n++){
    const u=PI-2.42+(n-7.5)*.021,r=25+1.1*j;face(u,r);box(0,-.75+.42*j,0,.62,.5,.9,shade(0x2f62c8,n%2?1.06:.94));box(0,-.47+.42*j,.1,.6,.06,.75,white);if(j===2)box(0,.55,.42,.62,.9,.1,0x3f78dc)
  }
  // Hoops at both ends of the court.
  for(const e of [-1,1]){
    frame(e*15.6,0,-e*PI/2);
    pole(0,-.1,-1,.13,.11,3.7,0x3557a5,8);box(0,3.45,-.5,.14,.14,1.2,0x3557a5);box(0,1,-1,.42,1.8,.42,0xd8b23f);
    box(0,3.55,.1,1.9,1.15,.07,white);box(0,3.35,.15,.66,.06,.03,red);box(0,3.83,.15,.66,.06,.03,red);for(const x of [-.33,.33])box(x,3.59,.15,.06,.5,.03,red);
    for(let n=0;n<12;n++){
      const u=TAU*n/12,v=TAU*(n+1)/12,q=(t,R,y)=>[R*sin(t),y,.55+R*cos(t)];
      quad(q(u,.3,3.1),q(v,.3,3.1),q(v,.3,3.17),q(u,.3,3.17),0xf0642c);
      if(n%2)quad(q(u,.29,3.1),q(u+.12,.29,3.1),q(u+.32,.17,2.65),q(u+.2,.17,2.65),white);else quad(q(u,.29,3.1),q(u+.12,.29,3.1),q(u-.08,.17,2.65),q(u-.2,.17,2.65),white)
    }
  }
  batch();

  // A kerb in yellow and white runs round the yard, with benches, bins and flower beds.
  for(let i=0;i<32;i++){
    const a=i*TAU/32;face(a,18.68);
    for(let n=0;n<4;n++)box(-1.39+n*.927,-.52,0,.92,1.1,.42,(i*4+n)%2?0xf2c21f:white);
    box(0,-.3,-.95,3.9,.3,1.5,0x4f8f42);
    const hoop=abs(cos(a))<.25;
    if(i%4===1&&!hoop){
      for(const x of [-1,1])box(x,.05,-.9,.1,.5,.5,dark);
      for(let n=0;n<3;n++)box(0,.32,-1.1+n*.2,2.5,.06,.16,0xa8683c);for(let n=0;n<2;n++)box(0,.6+n*.22,-1.24,2.5,.16,.05,0xa8683c)
    }else if(i%4===3&&!hoop){
      pole(0,-.2,-.9,.05,.04,3.6,dark,6);pole(0,3.4,-.9,.24,.24,.34,0xfff3cf,8);pole(0,3.74,-.9,.32,0,.2,dark,8)
    }else for(let n=0;n<9;n++){
      const x=rand(-1.7,1.7),z=rand(-1.4,-.5),h=rand(.2,.5);pole(x,-.16,z,.16,.05,h,pick(leaf),5);box(x,h-.12,z,.14,.12,.14,pick([red,0xf2c21f,white,0xe86f9c]))
    }
    if(i%8===7)batch()
  }
  // Round trees on the lawn, away from the front of the school.
  for(let i=0;i<30;i++){
    const a=rand(-1.9,1.9),r=rand(21.5,25);
    if(abs(a)>1.25&&abs(a)<1.85||abs(a-.72)<.2)continue;
    frame(sin(a)*r,cos(a)*r);const h=rand(2.8,4.6),c=pick(leaf);
    pole(0,-1,0,.16,.1,h*.6,0x6b4a35,6);pole(0,h*.12,0,h*.2,h*.36,h*.24,shade(c,.85),7);pole(0,h*.36,0,h*.36,h*.27,h*.24,c,7);pole(0,h*.6,0,h*.27,0,h*.22,shade(c,1.18),7)
  }
  batch();

  // The flag flies beside the entrance.
  face(PI,25.5);pole(6.7,-1,0,.09,.05,9.6,white,8);pole(6.7,8.6,0,.12,0,.2,0xd8b23f,6);batch();
  const cols=18,rows=10,w=3,h=2;
  const cell=(u,v)=>quad([u,v,0],[u+1/cols,v,0],[u+1/cols,v+1/rows,0],[u,v+1/rows,0],red);
  frame();for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)cell(i/cols,j/rows);
  // Crescent and star lie a hair in front of the cloth on either side.
  for(const z of [.02,-.02]){
    for(let n=0;n<24;n++){
      const ring=(t,cx,R)=>[(cx+R*cos(t))/w,(1+R*sin(t))/h,z],s=.7,t=s+(TAU-2*s)*n/24,q=s+(TAU-2*s)*(n+1)/24;
      const inner=t=>{const y=.5*sin(t),x=Math.sqrt(max(0,.16-min(.16,y*y)));return [(1.125-(cos(t)<.25?x:-x*.0+0))/w,(1+max(-.4,min(.4,y)))/h,z]};
      quad(ring(t,1,.5),ring(q,1,.5),inner(q),inner(t),white)
    }
    for(let n=0;n<5;n++){
      const p=(t,R)=>[(1.62+R*cos(t))/w,(1+R*sin(t))/h,z],t=PI+TAU*n/5;
      tri(p(t,.25),p(t+PI/5,.095),p(t-PI/5,.095),white);tri([1.62/w,1/h,z],p(t+PI/5,.095),p(t-PI/5,.095),white)
    }
  }
  const flag=batch(false),cloth=flag.geometry.attributes.position,flat=cloth.array.slice();
  cloth.setUsage(T.DynamicDrawUsage);flag.frustumCulled=false;flag.position.set(6.75,6.4,-25.5);

  // Every few seconds the graduates throw their caps.
  const caps=[];
  for(let n=0;n<18;n++){
    box(0,0,0,.62,.04,.62,0x1b1d24);pole(0,-.2,0,.2,.2,.2,0x15161c,8);
    box(.16,.03,.16,.34,.02,.03,red);box(.32,-.12,.32,.04,.3,.04,red);
    const mesh=batch();mesh.scale.setScalar(1.25);
    caps.push({mesh,x:rand(-10,12),z:rand(-24.5,-21.5),vx:rand(-.5,.5),v:rand(10.5,14.5),late:rand(0,.7),spin:rand(-4,4),tilt:rand(-3,3)})
  }
  return time=>{
    for(const c of caps){
      const t=time%11-1-c.late,y=.6+c.v*t-4.9*t*t;
      c.mesh.visible=t>0&&y>-.6;if(!c.mesh.visible)continue;
      c.mesh.position.set(c.x+c.vx*t,y,c.z);c.mesh.rotation.set(c.tilt*t,c.spin*t,.6*c.tilt*t)
    }
    for(let i=0;i<cloth.count;i++){
      const u=flat[i*3],v=flat[i*3+1],s=flat[i*3+2],wave=sin(u*7-time*5+v)*.24*u;
      cloth.setXYZ(i,u*w*.96,v*h-.28*u*u+.05*sin(time*3+u*4)*u,wave+s)
    }
    cloth.needsUpdate=true;
    for(const o of boats){const a=o.a+.03*sin(time*.012+o.r);o.mesh.position.set(o.r*sin(a),-15.2+.12*sin(time*.8+o.r),o.r*cos(a));o.mesh.rotation.y=a+PI}
  }
}
sceneries[10]=schoolScenery;
