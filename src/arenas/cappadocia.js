// A valley of fairy chimneys with balloons rising into the sunrise.
function cappadociaScenery(k){
  const {frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,point,PI,TAU,sin,cos}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const tuff=0xe6c9a4,rose=0xd99a7c,cap=0x6b5348,lamp=0xffc56b,dark=0x3d2b2a;
  frame();
  pole(0,-2,0,173,173,1.02,0xcfa77e,64);
  for(let i=0;i<360;i++){
    const x=rand(-44,44),z=rand(-44,44),w=rand(.5,4.2);
    tri([x,-.964,z],[x+w,-.964,z+.3],[x+.6*w,-.964,z+rand(.4,1.3)],pick([0xdcb78d,0xb98d68,0xe7c9a0,0x9c9b5c]))
  }
  batch();

  // Table mountains in bands of pale and rose tuff. Each ring steps between two heights.
  for(let j=0;j<3;j++){
    const r=74+19*j,rows=[];
    for(let i=0;i<108;i++){
      const a=TAU*i/108,mesa=sin(a*3+j*2.1)+.5*sin(a*7+j)>.15?1:.38;
      const h=(8+6*j)*(mesa+.1*rnd());
      rows.push([0,.3,.55,.8,1].map(t=>point(r+(1-t)*(7+3*rnd()),a,-1+h*t)).concat([point(r+9,a,-1+h)]))
    }
    for(let i=0;i<108;i++){
      const p=rows[i],q=rows[(i+1)%108],light=.86+.2*sin(TAU*i/108+2.6)+.08*rnd();
      for(let s=0;s<4;s++)quad(p[s],q[s],q[s+1],p[s+1],shade(blend(s%2?0xf0d3b4:0xd89f82,0xc9b3c4,.22*j),light));
      quad(p[4],q[4],q[5],p[5],shade(blend(0xf3dcc0,0xd7c3cf,.22*j),1.08))
    }
  }
  batch();

  // The same vertical flutes continue through each tuff layer. The basalt
  // cap overhangs the softer rock and darkens the neck immediately below it.
  function chimney(x,z,s,rooms){
    const lean=rand(-.25,.25)*s,h=rand(5.2,9.4)*s,r=rand(1.15,1.7)*s,c=blend(tuff,rose,rnd());
    const basalt=shade(cap,rand(.85,1.2)),N=10,phase=h*4.6,dip=.09+.055*sin(phase);
    const flutes=Array.from({length:N},(_,i)=>{
      const a=TAU*i/N;
      return {u:sin(a),v:cos(a),groove:.1*sin(phase+3*a)+.064*cos(phase-4*a),
        tilt:.035*sin(a+phase)+.014*cos(3*a),light:.84+.23*cos(a+.94)+.13*sin(phase+4*a)}
    });
    let below;
    for(const [y,w,tint] of [[-1.2,1.72,shade(c,.62)],[.22*h,1.19,c],[.43*h,.99,shade(c,.94)],
      [.48*h,.91,shade(c,1.14)],[.76*h,.66,c],[.91*h,.54,shade(c,.9)],[h,.47,shade(c,.4)],
      [h,.88,shade(basalt,.46)],[h*(1+dip*.52),.91,basalt],[h*(1+dip),.53,shade(basalt,1.3)]]){
      const f=Math.max(0,y/h),cx=x+lean*f*2+.085*r*sin(phase+f*5);
      const ring=flutes.map(({u,v,groove,tilt})=>{
        const R=w*r*(1+groove*(y>=h?1.4:1));
        return [cx+u*R,y+h*tilt,z+v*R]
      });
      if(below)for(let i=0;i<N;i++){
        const j=(i+1)%N,t=shade(tint,flutes[i].light);
        quad(below[i],below[j],ring[j],ring[i],t,t,shade(t,1.12),shade(t,1.12))
      }
      below=ring
    }
    for(let i=0;i<N;i++)tri(below[i],below[(i+1)%N],[x+lean*2.5,h*(1.055+dip),z+.21*r],shade(basalt,1.35*flutes[i].light));
    for(let n=0;n<rooms;n++){
      const y=rand(.6,h*.42),R=r*(1.52-1.22*y/h),u=rand(-.41,.41)*R,front=z+Math.sqrt(R*R-u*u)-.1;
      const X=x+u+2*lean*y/h;
      box(X,y,front-.16,.48*s,.76*s,.66,shade(c,.62));
      box(X,y,front+.16,.36*s,.56*s,.12,n?lamp:dark);
      box(X,y+.36*s,front,.55*s,.106*s,.56,shade(c,.86))
    }
  }
  for(let i=0;i<30;i++){
    const a=TAU*i/30+rand(-.06,.06),r=rand(21.5,27)+(i%3)*4.2;
    // Leave a sightline to the stepped village in the middle of the valley.
    face(a,i===15?48:r);
    chimney(0,0,rand(.8,1.25),i%2?3:1);
    if(i%2)chimney(rand(2.2,3.4),rand(-1.5,1.5),rand(.5,.8),1);
    if(i%4===0)chimney(-rand(2.4,3.6),rand(-2,1),rand(.55,.9),2);
    if(i%6===5)batch()
  }
  batch();
  // A honeycombed castle rock stands toward the sunrise, with smaller outcrops farther round.
  for(const [a,r,s] of [[PI+.5,52,1],[.9,58,.7],[-1.5,56,.62]]){
    face(a,r);
    for(let n=0;n<9;n++){
      const x=rand(-9,9)*s,z=rand(-5,5)*s,h=(24-1.9*Math.abs(x)/s+rand(-3,3))*s,w=rand(3.5,5.5)*s,c=blend(tuff,rose,rnd());
      pole(x,-1.2,z,w*1.5,w,h*.5,shade(c,.88),7);pole(x,h*.5-1.2,z,w,w*.5,h*.4,c,7);pole(x,h*.9-1.2,z,w*.5,0,h*.2,shade(c,1.1),7);
      for(let m=0;m<7;m++){
        const y=rand(1,h*.62);
        box(x+rand(-.55,.55)*w,y,z+w*(1.4-.75*y/h),.5*s,.8*s,.4,m%3?dark:lamp)
      }
    }
  }
  batch();
  // Poplars along the valley floor.
  for(let i=0;i<34;i++){
    const a=rand(0,TAU),r=rand(24,48),h=rand(3.5,6.5),c=pick([0x7c9450,0x93a35a,0x64804c]);
    frame(sin(a)*r,cos(a)*r);
    pole(0,-1,0,.14,.1,1.4,0x6a4a3a,5);pole(0,.1,0,.75,0,h,c,6);pole(0,h*.4,0,.5,0,h*.75,shade(c,1.14),6)
  }
  // A low wall of cut tuff with pottery jars and lamps.
  for(let i=0;i<32;i++){
    face(i*TAU/32,18.68);
    box(0,-.3,0,3.76,.41,1.5,0xb08b6c);
    box(0,.2,0,3.7,.62,.5,shade(tuff,.92));box(0,.56,0,3.74,.12,.6,rose);
    if(i%2){
      const c=pick([0xb5562f,0xc9703a,0x8f4a3a]);
      pole(0,.62,0,.2,.42,.38,c,8);pole(0,1,0,.42,.3,.4,c,8);pole(0,1.4,0,.3,.17,.2,shade(c,1.15),8);pole(0,1.6,0,.17,.24,.1,shade(c,.8),8)
    }else{
      box(0,.95,0,.2,.66,.2,dark);box(0,1.45,0,.4,.42,.4,lamp);
      for(const d of [-1,1])for(const e of [-1,1])box(.2*d,1.45,.2*e,.06,.46,.06,dark);
      pole(0,1.66,0,.36,0,.3,dark,4)
    }
    if(i%8===7)batch()
  }

  // Gores alternate between the colours of each envelope. The sun sits low toward -z.
  const outline=[[.16,-1.55],[.5,-.95],[.84,-.25],[1,.45],[.9,1.05],[.6,1.5],[0,1.72]];
  const fleet=[];
  for(let n=0;n<15;n++){
    const colors=pick([[0xe2452f,0xffd25a],[0x2f79c4,0xf7f1e3,0xe2452f],[0xf08a2c,0x7b3fa0],[0x2fa58a,0xffe9a8],
      [0xd8345f,0xf7f1e3],[0xf2b632,0x2f5fb0,0xf7f1e3]]),R=3;
    for(let g=0;g<12;g++){
      const a=TAU*g/12,b=TAU*(g+1)/12,lit=.84-.3*cos((a+b)/2)-.1*sin((a+b)/2);
      for(let s=0;s<6;s++){
        const [r,y]=outline[s],[q,v]=outline[s+1],c=shade(s===3&&n%2?colors[(g+1)%colors.length]:colors[g%colors.length],lit+.05*s);
        quad([R*r*sin(a),R*y,R*r*cos(a)],[R*r*sin(b),R*y,R*r*cos(b)],[R*q*sin(b),R*v,R*q*cos(b)],[R*q*sin(a),R*v,R*q*cos(a)],c)
      }
    }
    box(0,-6.3,0,.8,.6,.8,0x7a5236);box(0,-5.96,0,.86,.08,.86,0x3f2a22);
    for(const d of [-1,1])for(const e of [-1,1])quad([.36*d,-6,.36*e],[.4*d,-6,.36*e],[.46*d,-4.65,.4*e],[.42*d,-4.65,.4*e],0x3f2a22);
    tri([-.16,-5.7,0],[.16,-5.7,0],[0,-4.9,0],0xffb347,0xffb347,0xfff0b0);
    const mesh=batch(),a=PI+rand(-2.3,2.3),r=rand(30,118);
    mesh.scale.setScalar(rand(.75,1.3));
    fleet.push({mesh,a,r,y:rand(9,22)+r*.22,phase:rand(0,7),drift:rand(-.004,.004)})
  }
  return time=>{
    for(const b of fleet){
      const a=b.a+b.drift*time;
      b.mesh.position.set(b.r*sin(a),b.y+1.3*sin(time*.23+b.phase),b.r*cos(a));
      b.mesh.rotation.y=.2*sin(time*.11+b.phase)
    }
  }
}
sceneries[5]=cappadociaScenery;
