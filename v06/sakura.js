// A lakeside shrine beneath the flowering cherry trees.
function sakuraScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,PI,TAU,sin,cos,abs,pow}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const red=0xe54327,ink=0x24263b,gilt=0xeeb560,stone=0x726573;
  frame();
  pole(0,-2,0,173,173,1.02,0x476381,64);
  for(let i=0;i<422;i++){
    const x=rand(-38,38),z=rand(-38,38),w=rand(.3,3.71);
    tri([x,-.964,z],[x+w,-.964,z+.04],[x+.7*w,-.964,z+.14],pick([0x8ab6cd,0xedb0bb,0x6787ae]))
  }
  batch();

  // Snow fans follow the fluted sides of the volcano. A flat, uneven lip
  // at the summit breaks the otherwise gently swept silhouette.
  frame(6,-108);
  const summit=[];
  for(let i=0;i<52;i++){
    const a=TAU*i/52,s=sin(a),c=cos(a),h=rand(32.8,33.49);
    const pt=(r,y)=>[s*r,y,c*r*.53];
    const snow=rand(.18,.65)+(i%2?.25:0);
    summit.push([pt(rand(5.4,6.2),h),pt(rand(11,14),h-5),pt(27-snow*14,h-15+snow*10),
      pt(rand(29,34),h-18),pt(rand(64,69),-3)])
  }
  for(let i=0;i<summit.length;i++){
    const a=summit[i],b=summit[(i+1)%summit.length];
    const light=sin(TAU*i/52-.3)*.34+rand(.21,.64);
    const base=blend(0x746a90,0xa592b3,light),snow=blend(0xc6d2f2,0xfff8eb,light);
    quad(a[0],b[0],b[1],a[1],snow);
    quad(a[1],b[1],b[2],a[2],snow,shade(snow,.94),snow,shade(snow,.89));
    tri(a[2],b[2],a[3],base);
    tri(a[3],b[2],b[3],shade(base,.8));
    quad(a[3],b[3],b[4],a[4],base,base,0xdbc1cd,0xdbc1cd)
  }
  batch(false);
  // Layered silhouettes of cedars behind the gardens.
  for(let j=0;j<12;j++){
    face(j*TAU/12,56);
    for(let i=0;i<15;i++){
      const x=i*2.25-15.6,z=rand(-4,5),h=rand(4,13)*(j===6?.51:1);
      const c=pick([0x39586b,0x3a4c62,0x4d5f79]);
      for(let l=0;l<3;l++)pole(x,h*l*.29-1.55,z,h*(.26-l*.061),0,h*.52,shade(c,1+.11*l),5)
    }
    if(j%3===2)batch()
  }
  // Irregular granite boulders and the thick banks of moss above them.
  function island(x,z,r,h=0){
    const rim=[];
    for(let j=0;j<11;j++){
      const a=TAU*j/11,v=rand(.84,1.16)*r;
      const pt=(w,y)=>[x+sin(a)*v*w,y,z+cos(a)*v*w*.81];
      rim.push([pt(1.08,-1.82),pt(1,h-.23),pt(.83,h+rand(-.06,.15))])
    }
    for(let j=0;j<rim.length;j++){
      const [a,b,c]=rim[j],[d,e,f]=rim[(j+1)%rim.length];
      quad(a,d,e,b,shade(0x48485e,rand(.65,1.22)));
      quad(b,e,f,c,0x536c5c);
      tri(c,f,[x,h+.23,z],shade(0x738356,rand(.83,1.11)))
    }
  }
  // Curved kasagi beams, bound posts and hanging strips of folded paper.
  const paper=[];
  function torii(a,r,s,rope){
    face(a,r);
    island(0,0,6.97*s,-.35);
    for(const d of [-1,1]){
      const x=d*3.47*s;
      pole(x,-.29,0,.92*s,.79*s,.68,stone,10);
      pole(x,.33,0,.57*s,.52*s,1.14*s,ink,10);
      pole(x,1.18*s,0,.48*s,.416*s,5.84*s,red,10);
      for(const y of [1.25,5.11,6.46])pole(x,y*s,0,.557*s,.557*s,.109*s,y===1.25?gilt:ink,10);
      box(x,6.67*s,0,1.33*s,.26*s,1.14*s,ink);
      box(x,6.87*s,0,1.04*s,.21*s,1.02*s,red)
    }
    box(0,5.54*s,0,10.84*s,.48*s,.42*s,red);
    box(0,6.31*s,0,.69*s,1.63*s,.45*s,red);
    box(0,6.21*s,.299*s,1.19*s,1.74*s,.17*s,gilt);
    box(0,6.21*s,.394*s,1.03*s,1.61*s,.081*s,ink);
    // Diamond motif on the central tablet.
    const corner=t=>[.34*s*sin(t),s*(6.21+.59*cos(t)),.45*s];
    for(let j=0;j<4;j++)tri(corner(PI*j/2),corner(PI*(j+1)/2),[0,6.21*s,.46*s],shade(gilt,1-j*.15));
    const beam=(x,y,z)=>[x*s,(y+.52*pow(x/6.4,4))*s,z*s];
    for(let i=0;i<18;i++){
      const x=(i-9)*.73,u=x+.73;
      for(const [y,Y,c,z] of [[6.96,7.37,red,.45],[7.37,7.46,gilt,.5],[7.46,7.81,ink,.55]]){
        quad(beam(x,y,z),beam(u,y,z),beam(u,Y,z),beam(x,Y,z),c);
      }
      quad(beam(x,7.81,.55),beam(u,7.81,.55),beam(u,7.81,-.55),beam(x,7.81,-.55),stone);
      quad(beam(x,6.96,.45),beam(u,6.96,.45),beam(u,6.96,-.45),beam(x,6.96,-.45),ink);
    }
    if(!rope)return;
    const strand=(x,h)=>[s*x,s*(4.11+.077*x*x+h),s*.13];
    for(let j=0;j<48;j++){
      const x=(j-24)*.144;
      quad(strand(x,0),strand(x+.144,0),strand(x+.144,.156),strand(x,.156),j%2?0x9a653c:0xcc9350)
    }
    batch();
    face(a,r);
    for(let i=-3;i<=3;i++){
      const x=.86*i,y=4.12+.077*x*x;
      for(let j=0;j<4;j++){
        const A=x+.075*(j%2),B=x+.075*(1-j%2),h=y-j*.184;
        const p=(u,v,z)=>[u*s,v*s,z*s];
        quad(p(A-.08,h,.16),p(A+.08,h,.16),p(B+.08,h-.19,.22),p(B-.08,h-.19,.22),j%2?0xfff7e4:0xe2ccd0)
      }
    }
    const strips=batch(),coord=strips.geometry.attributes.position,rest=coord.array.slice();
    coord.setUsage(T.DynamicDrawUsage);
    paper.push(time=>{
      for(let i=0;i<coord.count;i++){
        const strip=Math.floor(i/24),row=Math.floor(i%24/6)+(i%6===2||i%6>3?1:0);
        const u=sin(time*3.04+strip*.91-row*.31)*.073*row;
        coord.setXYZ(i,rest[i*3]+sin(a)*u,rest[i*3+1]+abs(u)*.2,rest[i*3+2]+cos(a)*u)
      }
      coord.needsUpdate=true
    })
  }
  torii(PI+.348,23.29,1.12,true);
  torii(.4,23.81,1.05,true);
  // A descending avenue of torii beside the shrine.
  for(let j=0;j<5;j++)torii(1.57,22.31+j*4.16,.72-j*.032,false);
  batch();

  function hall(a,r,s){
    face(a,r);
    island(0,0,11*s);
    box(0,.35,0,15*s,.7,8*s,stone);
    box(0,2.76*s,0,12*s,4.3*s,6*s,0x492338);
    for(let i=-4;i<=4;i++){
      const x=1.32*i*s;
      box(x,2.91*s,3.08*s,1.07*s,2.91*s,.12,pick([0xffcf8a,0xffdea2,0xffa560]));
      box(x,2.91*s,3.18*s,.064,3*s,.066,ink);
      box(x+.64*s,2.7*s,3.37*s,.18*s,4.07*s,.25,red)
    }
    for(const y of [1.31,2.15,3.05,3.94,4.55])box(0,y*s,3.22*s,12*s,.085,.074,ink);
    for(let i=-3;i<=3;i++)box(i*2.22*s,s,4*s,.16,1.58*s,.18,red);
    box(0,1.67*s,4*s,13.75*s,.18,.18,red);
    box(0,2.56*s,3.45*s,3.2*s,3.26*s,.21*s,0x702530);
    for(const hand of [-1,1]){
      box(hand*1.61*s,2.67*s,3.58*s,.23*s,3.83*s,.36*s,red);
      box(hand*.17*s,2.53*s,3.599*s,.157*s,.37*s,.14*s,gilt);
      box(hand*1.61*s,4.48*s,3.58*s,.64*s,.24*s,.47*s,gilt)
    }
    box(0,2.56*s,3.58*s,.082*s,3.26*s,.039*s,ink);
    box(0,4.11*s,3.69*s,3.41*s,.38*s,.27*s,ink);
    for(let j=0;j<6;j++)box(0,.84*s-j*.16,4.52*s+j*.48,3.61*s,.24,.53,stone);
    for(let j=0;j<2;j++){
      const base=j?7.01:4.67,w=j?5.33:7.73,d=j?3.01:4.33;
      if(j)box(0,6.42*s,0,9*s,2.36*s,5.02*s,0xb34629);
      const roof=(t,f,y=0)=>[s*t*w,s*(base+y+2.38*f+.5*f*f+.62*t**6),s*d*(1-f)];
      for(let i=-8;i<8;i++){
        const u=i/8,v=(i+1)/8;
        for(const f of [0,.5]){
          const c=shade(j?0x383c54:0x253b52,i%2?1.09:.88);
          quad(roof(u,f),roof(v,f),roof(v,f+.5),roof(u,f+.5),c)
        }
        quad(roof(u,0),roof(v,0),roof(v,0,-.23),roof(u,0,-.23),ink);
        quad(roof(u,0,-.21),roof(v,0,-.21),roof(v,0,-.34),roof(u,0,-.34),gilt);
        quad(roof(u,1),roof(v,1),roof(v,1,.27),roof(u,1,.27),ink)
      }
      for(const n of [-1,1])tri(roof(n,0),roof(n,1),[s*n*w,s*base,-s*d],0x9c3428)
    }
    batch()
  }
  hall(-.137,35,1.17);hall(-1.54,30,.89);

  // Curved, branching trunks and tiered cloud-like blossoms. The lit
  // crowns and mauve undersides share an irregular edge.
  const up=new T.Vector3(0,1,0);
  function limb(p,q,r,R){
    const dir=new T.Vector3(...q).sub(new T.Vector3(...p)).normalize();
    const axis=dir.clone().cross(up).normalize(),other=dir.clone().cross(axis);
    let lo,hi;
    for(let i=0;i<=5;i++){
      const t=TAU*i/5,v=axis.clone().multiplyScalar(cos(t)).addScaledVector(other,sin(t));
      const a=p.map((x,j)=>x+r*v.getComponent(j)),b=q.map((x,j)=>x+R*v.getComponent(j));
      if(i)quad(lo,a,b,hi,shade(0x45283c,.88+.47*cos(t)));
      lo=a;hi=b
    }
  }
  function puff(x,y,z,w,h,c){
    const apex=[x-w*.21,y+h,z],bottom=[x+w*.08,y-.66*h,z];
    let prev,first;
    for(let i=0;i<=6;i++){
      const a=TAU*i/6,r=rand(.79,1.19)*w;
      const p=i===6?first:[x+sin(a)*r,y+h*rand(-.4,.4),z+cos(a)*r*.85];
      if(i){
        const light=shade(c,rand(.83,1.17));
        tri(prev,p,apex,light,light,blend(light,0xffffda,.59));
        tri(prev,bottom,p,shade(c,.67),0x82506b,shade(c,.68))
      }else first=p;
      prev=p
    }
  }
  function cherry(a,r,s,d){
    face(a,r);
    island(0,0,s*5.79);
    const p=[0,-.18,0],q=[d*.69*s,2.71*s,.12],v=[.14*d,4.22*s,.19];
    limb(p,q,.56*s,.41*s);limb(q,v,.41*s,.22*s);
    for(let j=0;j<5;j++)limb(p,[2*sin(j*1.25),.18,1.82*cos(j*1.25)],.41,.035);
    for(let i=0;i<9;i++){
      const t=i*2.39,reach=rand(2.59,5.6)*s;
      const joint=[sin(t)*reach*.54,(3.28+i*.459)*s,cos(t)*reach*.46];
      const tip=[sin(t)*reach-d*.71*s,joint[1]+rand(.45,1.98)*s,cos(t)*reach*.77];
      limb(i<3?q:v,joint,.22*s,.13*s);limb(joint,tip,.135*s,.05*s);
      for(let j=0;j<3;j++){
        const x=tip[0]+rand(-1.39,1.39)*s,y=tip[1]+rand(-.66,.79)*s,z=tip[2]+rand(-1.47,1.47)*s,w=rand(1.33,2.29)*s;
        const c=pick([0xf7afbc,0xffc9d7,0xffe0dc,0xffc2cd,0xfb92af]);
        puff(x,y,z,w,.64*w,c);
        for(let m=0;m<4;m++){
          const u=TAU*m/4+rand(-.35,.35),X=x+sin(u)*w*.94,Y=y+rand(-.38,.51)*s,Z=z+cos(u)*w*.82;
          puff(X,Y,Z,.44*w,.24*w,pick([c,0xffd8e2,0xf6a6c0]));
          for(let n=0;n<4;n++){
            const x0=X+rand(-.76,.76),y0=Y+rand(-.77,.77),z0=Z+rand(-.59,.59);
            tri([x0-.13,y0,z0],[x0+.123,y0+.18,z0+.14],[x0+.28,y0-.094,z0+.26],pick([0xffdae1,0xfff0e8,0xec92ad]))
          }
        }
      }
    }
    batch()
  }
  for(const [a,r,s,d] of [[2.57,22.4,1.14,1],[-2.38,23.1,1.02,-1],[2.06,24.8,1.04,-1],
    [-1.98,24.5,1.13,1],[-1.05,22.8,1.25,-1],[-.55,23.7,.97,1],[.84,23.5,1.11,1],[1.18,29,.94,-1]]){
    cherry(a,r,s,d)
  }
  // Stone lanterns lining the low vermilion rail.
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    face(a,18.68);
    box(0,-.3,0,3.76,.41,1.55,stone);
    box(0,.61,0,3.72,.125,.13,red);
    box(0,.25,0,3.72,.12,.12,red);
    if(i%2){
      box(0,.36,0,.18,1,.18,red);
      box(0,.89,0,.24,.094,.24,ink)
    }else{
      pole(0,-.13,0,.52,.39,.36,stone,6);
      pole(0,.18,0,.24,.16,.81,0x55515e,6);
      box(0,.97,0,.74,.14,.74,stone);
      box(0,1.303,0,.504,.58,.5,0xffdc90);
      for(const d of [-1,1])for(const e of [-1,1])box(.257*d,1.33,.26*e,.08,.61,.076,ink);
      pole(0,1.61,0,.71,.16,.36,ink,6);
      pole(0,1.96,0,.12,0,.255,gilt,6)
    }
    if(i%8===7)batch()
  }
  return time=>{for(const sway of paper)sway(time)}
}
