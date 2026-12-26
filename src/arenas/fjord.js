// A pier between snowbound cliffs, with longships at anchor under the northern lights.
function fjordScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,flames,rand,rnd,pick,point,PI,TAU,sin,cos,abs,min,max}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const rock=0x24344f,snow=0xc3d8ee,timber=0x4a3530,tar=0x2a2026,lamp=0xffc26a,red=0xa8342c;
  const fires=[];
  const light=(a,r,x,y,z,s)=>fires.push([sin(a)*r-x*cos(a)-z*sin(a),y,cos(a)*r+x*sin(a)-z*cos(a),s]);
  frame();
  pole(0,-2,0,173,173,1.02,0x10283f,64);
  for(let i=0;i<420;i++){
    const x=rand(-46,46),z=rand(-60,40),w=rand(.5,4.5);
    tri([x,-.964,z],[x+w,-.964,z+.04],[x+.6*w,-.964,z+.16],pick([0x1d4a5e,0x2b6f72,0x183450,0x1d4a5e,0x7fd9b4]))
  }
  batch().name='Reflecting water';
  for(let i=0;i<300;i++){
    const a=rand(0,TAU),e=rand(.1,1.35),s=rand(.2,.55),x=200*cos(e)*sin(a),y=200*sin(e),z=200*cos(e)*cos(a);
    tri([x-s,y,z-s*cos(a)],[x+s,y,z+s*cos(a)],[x,y+1.7*s,z],pick([0xffffff,0xcfe4ff,0xfff1cf]))
  }
  batch(false);

  // Two rings of cliffs open toward the moon at -z, and by a narrower gap behind.
  const turn=a=>abs(Math.atan2(sin(a),cos(a)));
  for(let j=0;j<2;j++){
    const rows=[],N=120;
    for(let i=0;i<N;i++){
      const a=TAU*i/N,gap=max(0,1-Math.exp(-(((PI-turn(a))/(j?.26:.5))**2))-.8*Math.exp(-((turn(a)/.3)**2)));
      const r=(j?94:54)+5*sin(a*5+j),h=gap*((j?40:16)+(j?13:6)*sin(a*9+j*3)*sin(a*4)+rand(-2,2))+.6;
      rows.push([point(r-rand(0,2),a,-1.1),point(r+4+rand(0,2),a,h*.45),point(r+8+rand(0,2),a,h*rand(.68,.84)),
        point(r+12,a,h+rand(-1,2)*gap),point(r+24,a,-1.1),h])
    }
    for(let i=0;i<N;i++){
      const p=rows[i],q=rows[(i+1)%N],lit=.8+.3*sin(TAU*i/N*17)+rand(0,.2),high=p[5]>(j?16:8);
      const stone=shade(blend(rock,0x40587a,.4*j),lit),ice=shade(blend(snow,0x7f9cc4,.35+.2*j),.62+.2*lit);
      quad(p[0],q[0],q[1],p[1],shade(stone,.8),shade(stone,.8),stone,stone);
      quad(p[1],q[1],q[2],p[2],stone,stone,shade(stone,1.25),shade(stone,1.25));
      quad(p[2],q[2],q[3],p[3],high?ice:shade(stone,1.3));
      quad(p[3],q[3],q[4],p[4],shade(stone,.6))
    }
    batch(!j)
  }
  // A lone peak far up the fjord.
  frame(-8,-150);
  for(let i=0;i<14;i++){
    const a=TAU*i/14,b=TAU*(i+1)/14,c=blend(i%2?0x8fb1d6:0x6f90b8,0x27445c,.35);
    tri([34*sin(a),-1,20*cos(a)],[34*sin(b),-1,20*cos(b)],[rand(-1,1),rand(48,52),0],c,c,0xdcebfa)
  }
  batch(false);

  // Skerries: dark rock under a cap of snow.
  function skerry(x,z,r,h){
    const rim=[];
    for(let j=0;j<10;j++){
      const a=TAU*j/10,v=rand(.8,1.2)*r,pt=(w,y)=>[x+sin(a)*v*w,y,z+cos(a)*v*w*.8];
      rim.push([pt(1.1,-1.8),pt(1,h-.3),pt(.8,h+rand(-.05,.15))])
    }
    for(let j=0;j<10;j++){
      const [a,b,c]=rim[j],[d,e,f]=rim[(j+1)%10];
      quad(a,d,e,b,shade(rock,rand(.7,1.3)));quad(b,e,f,c,shade(snow,.82));tri(c,f,[x,h+.3,z],shade(snow,rand(.92,1.05)))
    }
  }
  function pine(x,y,z,h){
    pole(x,y,z,.13,.1,h*.25,tar,5);
    for(let l=0;l<3;l++){
      pole(x,y+h*(.2+.25*l),z,h*(.3-.07*l),0,h*.42,shade(0x1f3d3f,1+.15*l),6);
      pole(x,y+h*(.44+.25*l),z,h*(.12-.03*l),0,h*.17,snow,6)
    }
  }
  function roof(x,y,z,w,h,d,c,over=.4){
    const a=[x-w/2-over,y,z+d/2+over],b=[x+w/2+over,y,z+d/2+over],e=[x+w/2+over,y,z-d/2-over],f=[x-w/2-over,y,z-d/2-over];
    const m=[x-w/2-over,y+h,z],n=[x+w/2+over,y+h,z];
    quad(a,b,n,m,c);quad(f,e,n,m,shade(c,.7));tri(a,f,m,shade(c,.85));tri(b,e,n,shade(c,.85));
    // Crossed gable boards.
    for(const s of [m,n])for(const d of [-1,1])quad([s[0],s[1]-.2,s[2]],[s[0],s[1],s[2]],[s[0],s[1]+.8,s[2]+d*.55],[s[0],s[1]+.6,s[2]+d*.6],tar)
  }
  // A village of turf-roofed halls on the left shore.
  face(PI-.78,31);
  skerry(0,0,11,-.2);
  for(const [x,z,w,d] of [[-4,0,7,3.4],[3.6,2.2,5,3],[1.5,-3.6,6,3.2]]){
    box(x,.75,z,w,1.9,d,timber);
    roof(x,1.7,z,w,1.7,d,0x3d4f47);roof(x,1.86,z,w,1.7,d,shade(snow,.92),.25);
    for(let n=0;n<w/1.5-1;n++)box(x-w/2+1.2+n*1.5,.9,z+d/2+.03,.45,.6,.08,lamp);
    box(x,.5,z+d/2+.05,.7,1.4,.1,tar)
  }
  for(let n=0;n<8;n++)pine(rand(-10,10),-.3,rand(-7,-2),rand(3,5.5));
  // A stave church on the right shore: three tiers under a spire.
  face(PI+.74,33);
  skerry(0,0,10,0);
  for(let n=0;n<3;n++){
    const w=6.4-1.9*n,y=.9+2.9*n;
    box(0,y,0,w,2.2,w*.8,n%2?tar:timber);
    roof(0,y+1.1,0,w,1.5,w*.8,tar,.55);roof(0,y+1.3,0,w,1.42,w*.8,shade(snow,.9),.3);
    if(n<2)for(const x of [-1,1])box(x*w*.28,y+.1,w*.4+.04,.34,.9,.08,lamp)
  }
  pole(0,9.3,0,.5,0,3.6,tar,4);box(0,.6,2.62,1,1.6,.1,red);
  for(let n=0;n<7;n++)pine(rand(-9,9),-.2,rand(-8,-3),rand(3,6));
  batch();
  for(const [a,r,s,h] of [[2.2,36,6,.6],[-2.3,34,5,.4],[1.5,30,4,.2],[-1.45,38,7,1.2],[.5,33,5,.5],[-.6,31,4,.3]]){
    face(a,r);skerry(0,0,s,h);
    for(let n=0;n<4;n++)pine(rand(-.5,.5)*s,h,rand(-.5,.5)*s,rand(2.5,5))
  }
  batch();
  // Pier posts, rope rails and braziers.
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    face(a,18.68);
    box(0,-.3,0,3.76,.3,1.5,timber);
    for(let n=-2;n<=2;n++)box(n*.75,-.12,0,.7,.08,1.52,shade(0x6f5a4c,n%2?1.1:.9));
    for(const x of [-1.84,1.84])pole(x,-2,0,.2,.17,2.9,tar,6);
    pole(1.84,.9,0,.24,.12,.16,snow,6);
    for(let n=0;n<8;n++){
      const u=-1.84+n*.46,v=u+.46,sag=x=>.62+.11*x*x;
      quad([u,sag(u),0],[v,sag(v),0],[v,sag(v)+.07,0],[u,sag(u)+.07,0],0xb9a27c)
    }
    if(i%4===1){
      for(const d of [-1,1])pole(d*.22,-.1,0,.05,.05,1.5,tar,4);
      pole(0,1.3,0,.22,.5,.34,tar,8);light(a,18.68,0,1.62,0,.85)
    }
    if(i%8===7)batch()
  }

  // The hull is lofted through stations that rise to stem and stern. Shields line the rail.
  const fleet=[];
  for(const [x,z,yaw,size] of [[-13,-30,.5,1],[16,-41,-.35,1.1],[-4,-66,.15,1.25],[27,-24,1.2,.9]]){
    const L=7.2,station=[];
    for(let i=0;i<=14;i++){
      const t=i/7-1,w=1.25*(1-t**4),keel=-.35+1.5*abs(t)**3,rail=.55+2.5*abs(t)**3.4;
      station.push([[L*t,keel,0],[L*t,keel+.35*(rail-keel),w*.8],[L*t,rail,w],[L*t,keel+.35*(rail-keel),-w*.8],[L*t,rail,-w]])
    }
    for(let i=0;i<14;i++){
      const p=station[i],q=station[i+1];
      quad(p[0],q[0],q[1],p[1],tar);quad(p[1],q[1],q[2],p[2],i%2?timber:shade(timber,1.25));
      quad(p[0],q[0],q[3],p[3],shade(tar,.8));quad(p[3],q[3],q[4],p[4],shade(timber,i%2?.7:.85));
      quad(p[1],q[1],q[3],p[3],shade(0x6f5a4c,.8));
      if(i>1&&i<12)for(const d of [1,-1]){
        const cx=(p[0][0]+q[0][0])/2,cy=(p[2][1]+q[2][1])/2-.2,cz=d*((p[2][2]+q[2][2])/2+.06),c=pick([red,0xd9b04a,0x2f5d7a,0xd8d2c0]);
        for(let s=0;s<6;s++)tri([cx,cy,cz],[cx+.34*sin(TAU*s/6),cy+.34*cos(TAU*s/6),cz],[cx+.34*sin(TAU*(s+1)/6),cy+.34*cos(TAU*(s+1)/6),cz],s%2?c:shade(c,.8))
      }
    }
    // Stem and stern posts curl upward. The prow carries a dragon's head.
    for(const d of [-1,1]){
      pole(d*L,2,0,.14,.1,1.5,tar,5);
      box(d*(L+.25),3.6,0,.7,.36,.24,d>0?red:tar);
      if(d>0){box(L+.62,3.5,0,.3,.14,.2,0xd9b04a);tri([L,3.75,0],[L-.5,4.3,0],[L+.2,3.8,0],tar)}
    }
    pole(0,-.1,0,.1,.07,6.4,timber,6);quad([-2.1,5.9,-1.58],[2.1,5.9,1.58],[2.1,6.04,1.58],[-2.1,6.04,-1.58],timber);
    for(let s=0;s<6;s++)for(let v=0;v<3;v++){
      // The yard is braced round, so the sail shows from abeam.
      const sail=(a,b)=>[4*a+.2*sin(PI*b),2.5+3.4*b,3*a+.6*sin(PI*b)*sin(PI*(a+.5))];
      const a=s/6-.5,b=v/3,c=shade(s%2?0xd8d2c0:red,.75+.2*v/3);
      quad(sail(a,b),sail(a+1/6,b),sail(a+1/6,b+1/3),sail(a,b+1/3),c)
    }
    box(-L+1.2,1.5,0,.3,.36,.3,lamp);
    const mesh=batch();
    mesh.position.set(x,-1.05,z);mesh.rotation.y=yaw;mesh.scale.setScalar(size);
    fleet.push(mesh)
  }

  // Curtains of light. Additive colour fades to black at the top, so no alpha is needed.
  const veils=[];
  for(const [from,span,r,low,tall,base,crown] of [[PI-1.25,1.9,150,40,62,0x2fe08a,0x2a1466],[PI-.2,1.5,165,60,50,0x39c7a5,0x5a1a6e],[PI+.9,1.1,140,34,44,0x58e07a,0x1a2a6e]]){
    let p,q;
    for(let i=0;i<=56;i++){
      const t=i/56,a=from+span*t,edge=min(1,6*min(t,1-t));
      const u=point(r,a,low),v=point(r,a,low+tall);
      const ray=edge*(.16+.2*rnd());
      if(i)quad(p,u,v,q,shade(base,ray),shade(base,ray),shade(crown,ray*.5),shade(crown,ray*.5));
      p=u;q=v
    }
    const veil=batch(false),at=veil.geometry.attributes.position;
    veil.material.transparent=true;veil.material.blending=T.AdditiveBlending;veil.material.depthWrite=false;
    veil.frustumCulled=false;at.setUsage(T.DynamicDrawUsage);
    veils.push({at,rest:at.array.slice(),low})
  }
  const fire=flames(fires);
  return time=>{
    fleet.forEach((ship,i)=>{
      ship.position.y=-1.05+.1*sin(time*.9+i*2);ship.rotation.z=.035*sin(time*.7+i*1.7);ship.rotation.x=.03*sin(time*.53+i)
    });
    for(const {at,rest,low} of veils){
      for(let i=0;i<at.count;i++){
        const x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2],a=Math.atan2(x,z),top=y>low+1;
        const wave=sin(a*9+time*.35)+.6*sin(a*23-time*.5),f=1+.05*wave;
        at.setXYZ(i,x*f,y+(top?9*sin(a*14+time*.42):4*wave),z*f)
      }
      at.needsUpdate=true
    }
    fire(time)
  }
}
sceneries[7]=fjordScenery;
