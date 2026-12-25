// The forge under the blood moon, where the market has its stall. Nobody fights here, so it has a name instead of the number of
// a venue: world.draw(..., 'forge'). What arena.js looks up by number falls back to the values of the forge.
function forgeScenery(k){
  const {T,frame,box,pole,tri,quad,shade,batch,flames,rand,pick,PI,TAU,sin,cos,abs}=k;
  const iron=0x211c24,red=0x7c1614,gold=0xc8903a,wood=0x3a231b,steel=0x9aa6b8;
  // A lake of lava far below, with a dark crust
  pole(0,-3.4,0,96,96,.6,0x3a0c0a,48);
  for(let i=0;i<420;i++){
    const a=rand(0,TAU),r=rand(16,70),w=rand(.5,3.4);frame(r*sin(a),r*cos(a),rand(0,PI));
    tri([-w,-2.76,0],[w,-2.76,rand(-.5,.5)],[rand(-w,w),-2.76,rand(.06,.42)],pick([0xff5a16,0xff8a24,0xd8380e,0xffc24a]))
  }
  // Black peaks with glowing veins. They leave the moon free.
  for(let i=0;i<34;i++){
    const a=i*TAU/34+rand(-.08,.08),r=rand(48,84),w=rand(7,14),h=rand(12,30)*(abs(a-PI-.308)<.34?.3:1),lean=rand(-2,2);
    frame(r*sin(a),r*cos(a),a+PI);
    tri([-w,-3,0],[lean,h,0],[w*.12,-3,1.6],0x1a0f18,0x35202c,0x140b12);tri([w*.12,-3,1.6],[lean,h,0],[w,-3,0],0x2e1218,0x3a1f28,0x230e14);
    for(let j=0,y=h*.8,x=lean;j<4;j++){const v=y-h*rand(.13,.24),u=x+rand(-1,1);quad([x-.09,y,1.9],[x+.09,y,1.9],[u+.16,v,2],[u-.16,v,2],0xff6a1c,0xff6a1c,0xc22a0c,0xc22a0c);y=v;x=u}
  }
  batch();
  // Gates lead to the moon, one behind the other.
  [[-9.5,1],[-16,1.08],[-23,1.16],[-31,1.24]].forEach(([z,s],i)=>{
    const dim=1-.17*i,c=n=>shade(n,dim);frame(z*.31,z);
    for(const d of [-1,1]){pole(d*3.5*s,-.1,0,.42*s,.34*s,6.4*s,c(red),12);pole(d*3.5*s,-.1,0,.52*s,.5*s,.8,c(iron),12);pole(d*3.5*s,4.5*s,0,.41*s,.4*s,.2,c(gold),12)}
    box(0,5.2*s,0,8.6*s,.42*s,.5*s,c(red));box(0,6.45*s,0,10.4*s,.5*s,.7*s,c(red));box(0,6.85*s,0,11*s,.24*s,.95*s,c(iron));
    for(const d of [-1,1]){box(d*5.4*s,6.98*s,0,.7*s,.3*s,.98*s,c(gold));box(d*4.35*s,5.2*s,0,.16,.46*s,.54*s,c(gold))}
    box(0,5.83*s,0,.9*s,.84*s,.2,c(gold));box(0,5.83*s,.08,.7*s,.66*s,.2,c(iron))
  });
  // War banners around the platform
  for(const a of [2.35,2.75,3.75,4.15,5.2,.2,1.1]){
    const r=10.5;frame(r*sin(a),r*cos(a),a+PI);pole(-.75,-.2,0,.06,.05,7,wood,6);box(0,6.6,0,1.7,.08,.08,wood);
    const fall=(y,s)=>[[-.7,y,.05*s],[.7,y,-.05*s]];for(let j=0;j<8;j++){const [p,q]=fall(6.5-.62*j,sin(j)),[u,v]=fall(5.88-.62*j,sin(j+1)),c=shade(red,.55+.55*abs(sin(j*1.3+a)));quad(p,q,v,u,c)}
    pole(0,5.2,.12,.001,.001,.001,gold,3);for(let j=0;j<16;j++){const b=j*TAU/16,e=(j+1)*TAU/16;quad([.42*sin(b),4.9+.42*cos(b),.12],[.42*sin(e),4.9+.42*cos(e),.12],[.3*sin(e),4.9+.3*cos(e),.12],[.3*sin(b),4.9+.3*cos(b),.12],gold)}
    for(let i=0;i<3;i++){const b=i*TAU/3,x=.13*sin(b),y=4.9+.13*cos(b);tri([x-.1,y-.06,.13],[x+.1,y-.06,.13],[x,y+.11,.13],gold)}
  }
  // Racks with blades that wait for a buyer
  for(const [a,r] of [[2.42,5.6],[3.86,5.6],[1.35,6.4],[4.95,6.4]]){
    frame(r*sin(a),r*cos(a),a+PI);
    for(const d of [-1,1]){box(d*1.35,.85,0,.12,1.75,.14,wood);box(d*1.35,.05,0,.18,.14,.8,wood)}for(const y of [.55,1.35])box(0,y,.02,2.7,.1,.1,wood);
    for(let i=0;i<6;i++){const x=-1.05+.42*i,l=rand(1.3,1.75),c=i%3===1?0xc8d2e0:steel;quad([x-.035,.3,.12],[x+.035,.3,.12],[x+.03,.3+l,.1],[x-.03,.3+l,.1],shade(c,.45),shade(c,.7),c,shade(c,.75));tri([x-.03,.3+l,.1],[x+.03,.3+l,.1],[x+.03,.42+l,.1],c);box(x,.3,.12,.16,.04,.1,gold);box(x,.14,.12,.05,.3,.06,pick([0x5a1414,0x1c1c26,0x26324a]))}
  }
  // The furnace and its anvil
  frame(-6.6,-1.4,1.8);box(0,1,0,2.6,2,1.8,0x2f2830);box(0,2.3,0,2,.8,1.4,0x27212a);pole(0,2.6,0,.62,.42,3,0x27212a,10);quad([-.7,.35,.92],[.7,.35,.92],[.55,1.4,.92],[-.55,1.4,.92],0xffd070,0xffb040,0xff6a1c,0xff7a24);
  frame(-4.9,-.6,1.8);box(0,.3,0,.5,.6,.4,wood);box(0,.72,0,1.1,.22,.42,0x3c4250);box(.62,.76,0,.35,.12,.2,0x3c4250);
  // Bowls of fire
  const bowls=[[2.7,-3.4,1.15],[-3.5,-3.2,1.15],[5.4,1.6,1],[-4.4,3.9,1],[1.2,6,1],[4.2,-8,1.5],[-8.8,-8.2,1.5]];
  for(const [x,z,s] of bowls){frame(x,z);for(let i=0;i<3;i++){const b=i*TAU/3;box(.2*s*sin(b),.45*s,.2*s*cos(b),.06,.9*s,.06,iron)}pole(0,.82*s,0,.2*s,.46*s,.26*s,iron,12);pole(0,1.06*s,0,.48*s,.48*s,.05*s,gold,12);pole(0,1.08*s,0,.4*s,.4*s,.02,0xff7a1c,12)}
  batch();
  const burn=flames([...bowls.flatMap(([x,z,s])=>[[x,1.08*s,z,s],[x+.17*s,1.06*s,z+.08*s,.68*s],[x-.15*s,1.06*s,z-.1*s,.72*s]]),[-6,.5,-1.2,.9]]);
  // Sparks rise from the fire.
  const sparks=Array.from({length:90},()=>({x:rand(-9,9),z:rand(-11,6),y:rand(0,8),v:rand(.35,1.1),s:rand(.012,.034),p:rand(0,7)}));
  sparks.forEach(()=>tri([0,0,0],[0,0,0],[0,0,0],pick([0xffd878,0xff9a34,0xff6418])));
  const cloud=batch(false),at=cloud.geometry.attributes.position;cloud.frustumCulled=false;at.setUsage(T.DynamicDrawUsage);
  return time=>{
    burn(time);
    sparks.forEach((q,i)=>{const y=(q.y+q.v*time)%8,x=q.x+.35*sin(.9*time+q.p),z=q.z+.3*cos(.7*time+q.p),s=q.s*(1-y/9);at.setXYZ(3*i,x-s,y,z);at.setXYZ(3*i+1,x+s,y,z);at.setXYZ(3*i+2,x,y+2.2*s,z)});at.needsUpdate=true
  }
}
skies.forge={low:0x7a2418,mid:0x3a121c,high:0x170b1a,top:0x07050c,haze:0x35121a,sun:0xff9a5c,light:0xff8a4c,fill:0x9fb0dc};
sceneries.forge=forgeScenery;
