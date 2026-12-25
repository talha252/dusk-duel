// A torch-lit temple court between the dunes, with the pyramids behind a veil of sand.
function egyptScenery(k){
  const {frame,box,pole,tri,quad,shade,blend,batch,flames,rand,rnd,pick,point,PI,TAU,sin,cos}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const sand=0xd9aa68,stone=0xcfa06a,teal=0x2f8f8f,red=0xb8432f,gilt=0xffd76a,granite=0xb0705a,ink=0x3a2a30;
  const fires=[];
  // Remember a brazier in world coordinates while a face() frame is active.
  const light=(a,r,x,y,z,s)=>fires.push([sin(a)*r-x*cos(a)-z*sin(a),y,cos(a)*r+x*sin(a)-z*cos(a),s]);
  frame();
  pole(0,-2,0,173,173,1.02,sand,64);
  for(let i=0;i<380;i++){
    const x=rand(-42,42),z=rand(-42,42),w=rand(1,5);
    tri([x,-.964,z],[x+w,-.964,z+.12],[x+.5*w,-.964,z+rand(.2,.6)],pick([0xe6ba78,0xc4935a,0xefc98a]))
  }
  // Crescent dunes: a long lit slope up to the crest and a short shaded slip face behind it.
  for(let j=0;j<3;j++){
    const r=44+24*j,rows=[];
    for(let i=0;i<96;i++){
      const a=TAU*i/96,h=(2.6+2.4*j)*(.25+sin(a*(4+j)+j*1.7)**2)+rand(0,.5);
      rows.push([point(r-11,a,-1.02),point(r-4,a,-1+h*.55),point(r+.8*sin(a*9),a,-1+h),point(r+5,a,-1.02)])
    }
    for(let i=0;i<96;i++){
      const p=rows[i],q=rows[(i+1)%96],lit=1+.12*sin(TAU*i/96+1);
      quad(p[0],q[0],q[1],p[1],shade(0xe2b473,lit));quad(p[1],q[1],q[2],p[2],shade(0xf0c684,lit));
      quad(p[2],q[2],q[3],p[3],shade(0xa9763f,lit))
    }
  }
  batch();

  // The fog would swallow the pyramids, so their haze is painted in. Courses alternate slightly in tone.
  function pyramid(x,z,s,turn){
    frame(x,z,turn);
    const h=1.27*s,corner=[[-s,-s],[s,-s],[s,s],[-s,s]];
    for(let f=0;f<4;f++){
      const [ax,az]=corner[f],[bx,bz]=corner[(f+1)%4],lit=[.62,.8,1.12,.92][f];
      for(let n=0;n<12;n++){
        const t=n/12,u=(n+1)/12,c=blend(shade(0xd8a868,lit*(n%2?1:.94)),0xe2a66c,.3);
        quad([ax*(1-t),-1+h*t,az*(1-t)],[bx*(1-t),-1+h*t,bz*(1-t)],[bx*(1-u),-1+h*u,bz*(1-u)],[ax*(1-u),-1+h*u,az*(1-u)],n===11?blend(gilt,0xe2a66c,.3):c)
      }
    }
  }
  pyramid(-62,-92,30,.5);pyramid(-104,-92,36,.5);pyramid(-136,-58,22,.5);
  batch(false);

  // Sloping masonry: the top is narrower than the base by taper.
  function slab(x,y,z,w,h,d,taper,c){
    const W=w-taper,D=d-taper*.6;
    const b=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
    const t=[[x-W/2,y+h,z-D/2],[x+W/2,y+h,z-D/2],[x+W/2,y+h,z+D/2],[x-W/2,y+h,z+D/2]];
    for(let i=0;i<4;i++)quad(b[i],b[(i+1)%4],t[(i+1)%4],t[i],shade(c,[.58,.8,1.1,.86][i]));
    quad(t[0],t[1],t[2],t[3],shade(c,1.3))
  }
  // The gateway: two pylons, a lintel with the winged sun, flag masts and seated colossi.
  face(PI,31);
  for(const d of [-1,1]){
    slab(d*7.4,-1,0,10.5,14.5,4,2,stone);
    box(d*7.4,13.75,0,9.1,.5,3.3,shade(stone,1.1));box(d*7.4,14.2,0,9.5,.4,3.7,gilt);
    for(const [y,c] of [[3.2,teal],[6.4,red],[9.6,teal]])box(d*7.4,y,2-.0414*(y+1),10-.138*(y+1),.34,.12,c);
    // Tall figures in sunk relief.
    for(const x of [-2.2,0,2.2]){
      box(d*7.4+x,5,1.78,.7,1.9,.12,shade(stone,.72));box(d*7.4+x,6.25,1.73,.46,.5,.12,shade(stone,.72));
      box(d*7.4+x+.5*d,5.5,1.76,.9,.14,.12,shade(stone,.72))
    }
    pole(d*3.4,-1,2.6,.2,.12,19,0x6d4a35,6);
    quad([d*3.4,17.6,2.6],[d*3.4,16.4,2.6],[d*3.4+2.6,16.7,2.9],[d*3.4+2.6,17.3,2.9],red,red,0xe36a3a,0xe36a3a);
    // Colossus on a throne.
    const x=d*5.2,z=5.2;
    box(x,-.2,z,2.6,1.6,3,granite);box(x,1.5,z-.7,2.2,1.9,1.4,shade(granite,.9));
    box(x,1,z+.6,1.9,.7,1.5,shade(granite,1.06));box(x,.1,z+1.2,1.7,1.2,.6,granite);
    box(x,3.3,z-.5,1.8,2,1,granite);box(x,4.75,z-.45,.86,.95,.86,shade(granite,1.1));
    box(x,4.7,z-.72,1.5,1.5,.5,teal);box(x,5.5,z-.45,1,.46,1,gilt);
    light(PI,31,d*2.2,1.3,8,1.5);
    pole(d*2.2,-1,8,.5,.3,1.9,stone,8);pole(d*2.2,.9,8,.3,.62,.4,ink,8)
  }
  box(0,8.6,0,5.4,2.2,3,stone);box(0,9.9,0,5.8,.4,3.4,gilt);
  for(let i=0;i<10;i++)tri([0,8.6,1.56],[.62*sin(TAU*i/10),8.6+.62*cos(TAU*i/10),1.56],[.62*sin(TAU*(i+1)/10),8.6+.62*cos(TAU*(i+1)/10),1.56],gilt);
  for(const d of [-1,1])for(let n=0;n<3;n++)quad([d*.6,8.5+.14*n,1.55],[d*2.5,8.95-.2*n,1.55],[d*2.5,8.75-.2*n,1.55],[d*.6,8.3+.14*n,1.55],[teal,red,gilt][n]);
  batch();
  // Obelisks beside the gate.
  for(const d of [-1,1]){
    face(PI+d*.46,25.5);
    box(0,-.6,0,2.3,.8,2.3,stone);slab(0,-.2,0,1.5,12,1.5,.72,granite);pole(0,11.8,0,.56,0,1.1,gilt,4);
    for(let n=0;n<7;n++)box(0,1.2+1.4*n,.74-.036*n*1.4,.34,.5,.06,shade(granite,.66))
  }
  // Papyrus columns in three arcs around the court.
  for(let i=0;i<24;i++){
    if(i%8>4||i===12||i===11||i===13)continue;
    face(i*TAU/24+.13,22.6);
    for(const x of [-1.55,1.55]){
      box(x,-.75,0,1.7,.5,1.7,shade(stone,.86));
      pole(x,-.5,0,.72,.62,6.2,stone,10);
      for(const [y,c] of [[1.2,red],[1.45,teal],[5.1,gilt]])pole(x,y,0,.71-.016*y,.705-.016*y,.2,c,10);
      pole(x,5.7,0,.62,1.08,1,i%2?teal:red,10);pole(x,6.7,0,1.08,1.1,.12,gilt,10);
      box(x,7.02,0,1.3,.4,1.3,stone)
    }
    box(0,7.6,0,5.6,.76,1.45,stone);box(0,8.1,0,5.9,.26,1.7,gilt);
    for(let n=-2;n<=2;n++)box(n*1.05,7.6,.75,.5,.46,.06,n%2?teal:red);
    if(i%6===4)batch()
  }
  batch();
  // An oasis: a pool ringed by palms with drooping fronds.
  face(1.95,31);
  pole(0,-1.1,0,6.2,5.6,.16,0x9c8a52,18);pole(0,-.96,0,4.6,4.6,.03,0x3f8a8f,18);
  for(let n=0;n<9;n++){
    const a=TAU*n/9+rand(-.2,.2),x=sin(a)*rand(4.6,6.4),z=cos(a)*rand(4.6,6.4),h=rand(4.5,7.5),lean=rand(-.9,.9);
    for(let s=0;s<5;s++)pole(x+lean*(s/5)**2,-1+h*s/5,z,.26-.022*s,.24-.022*s,h/5+.05,shade(0x7a5a3c,.9+.06*(s%2)),6);
    const tx=x+lean,ty=h-1;
    for(let f=0;f<9;f++){
      const b=TAU*f/9+rand(-.2,.2),l=rand(2,3),c=shade(pick([0x4f7a3a,0x5f8a3f,0x3f6a38]),rand(.85,1.2));
      const mid=[tx+sin(b)*l*.55,ty+.75,z+cos(b)*l*.55],tip=[tx+sin(b)*l,ty-.7,z+cos(b)*l],w=.34;
      quad([tx,ty,z],[mid[0]+cos(b)*w,mid[1],mid[2]-sin(b)*w],tip,[mid[0]-cos(b)*w,mid[1],mid[2]+sin(b)*w],c,c,shade(c,.7),c)
    }
  }
  batch();
  // A sandstone wall with bowls of fire.
  for(let i=0;i<32;i++){
    const a=i*TAU/32;
    face(a,18.68);
    box(0,-.3,0,3.76,.41,1.55,shade(stone,.8));
    box(0,.22,0,3.72,.66,.56,stone);box(0,.48,.29,3.72,.1,.04,teal);box(0,.61,0,3.76,.12,.66,shade(stone,1.16));
    if(i%2){
      pole(0,.66,0,.3,.2,.9,stone,8);pole(0,1.56,0,.2,.5,.32,ink,8);
      light(a,18.68,0,1.8,0,.8)
    }else{
      box(0,1,0,.5,.66,.5,stone);pole(0,1.33,0,.36,0,.5,gilt,4)
    }
    if(i%8===7)batch()
  }
  return flames(fires)
}
sceneries[6]=egyptScenery;
