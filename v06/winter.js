// Moscow at blue hour. A frozen square between the city walls and the river.
function winterScenery(k){
  const {T,scene,frame,box,pole,tri,quad,shade,batch,rand,rnd,pick,point,PI,TAU,sin,cos}=k;
  const brick=0x9e3941,red=0xc64a3a,snow=0xd6eeff,shadeSnow=0x95b4dc,
    dark=0x16253f,cedar=0x116057,gold=0xfabe55,cream=0xffebad;
  function face(x,y,z,w,h,c){
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c)
  }
  function arch(x,y,z,w,h,c){
    const lintel=y+h-w/2;
    face(x,y,z,w,h-w/2,c);
    const arc=t=>[x+w*.5*cos(t),lintel+w*.5*sin(t),z];
    for(let i=0;i<6;i++)tri([x,lintel,z],arc(i*PI/6),arc((i+1)*PI/6),c)
  }
  // A rippled sheet of ice. Windbreaks leave long streaks of snow on the surface.
  frame();
  for(let i=0;i<72;i++){
    const a=i*TAU/72,b=(i+1)*TAU/72,ice=pick([0x7da2ce,0x7598c4,0x83a6ca]);
    quad(point(13,a,-.42),point(13,b,-.42),point(65,b,-.42),point(65,a,-.42),ice,ice,shadeSnow,shadeSnow)
  }
  for(let i=0;i<280;i++){
    const [x,y,z]=point(rand(15,33),rnd()*TAU,-.39),w=rand(.32,3.2);
    tri([x-w,y,z],[x+w,y,z-.15],[x+.1,y,z+rand(.06,.31)],pick([0xa7cae9,0x688cb8,0xc1dbf5]))
  }
  batch();
  // A strand of contrasting glass tiles twists around each bulb. The ridge
  // alternates in radius to keep the fluted profile visible from the sides.
  function dome(x,y,z,r,palette,twist){
    const rings=[[.53,0],[.85,.25],[1,.56],[.95,.92],[.74,1.23],[.4,1.51],[.14,1.76],[.03,2.04]];
    const step=TAU/20;
    for(let j=1;j<rings.length;j++){
      const at=(n,i)=>{
        const [w,h]=rings[n],a=i*step+twist*h*.65,b=r*w*(i%2?.933:1);
        return [x+b*sin(a),y+h*r,z+b*cos(a)]
      };
      for(let i=0;i<20;i++){
        const a=(i+.5)*step+twist*rings[j][1]*.65;
        const light=(.84+.33*cos(a+.65))*(i%2?1.13:.81)*(j===1?.66:1);
        quad(at(j-1,i),at(j-1,i+1),at(j,i+1),at(j,i),shade(palette[(i+(twist?0:j))%2],light))
      }
    }
    const head=y+2.04*r;
    pole(x,head-.1,z,.15*r,.08*r,.25*r,gold,6);
    box(x,head+.45*r,z,.072*r,.8*r,.065*r,cream);
    box(x,head+.61*r,z,.47*r,.072*r,.07*r,cream)
  }
  function cathedral(angle,radius,scale,alt){
    frame(radius*sin(angle),radius*cos(angle),angle+PI);
    const s=scale,stone=0xf6d4ac;
    box(0,1.5*s,0,18*s,5*s,7*s,brick);
    box(0,3.5*s,0,18.7*s,.33*s,7.7*s,stone);
    box(0,4*s,0,18.9*s,.32*s,7.9*s,snow);
    for(let j=-4;j<=4;j++){
      arch(j*1.95*s,-.5,3.54*s,1.78*s,3.74*s,stone);
      arch(j*1.95*s,-.5,3.58*s,1.31*s,3.47*s,dark);
      arch(j*1.95*s,-.5,3.62*s,.78*s,3*s,j%3===0?0xfa9048:0x553340);
      if(j%3===0){
        face(j*1.95*s,-.5,3.66*s,.095*s,2.98*s,dark);
        face(j*1.95*s,1.64*s,3.66*s,.92*s,.097*s,dark)
      }
    }
    const colors=[[0x32ab88,0xffdf6c],[0xe23938,0xfff1d5],[0x2183df,0xe5f4ee],[0x1b905b,0xd9f571],[0xd83966,0xfee879]];
    for(const [dx,dz,w,h,i] of [[0,-2,2.56,8.7,0],[-4.48,-1.6,2.06,8.46,3],[4.33,-1.9,1.93,8.3,2],
       [-8.26,0,1.71,6.8,2],[8.09,.46,1.84,6.12,0],[-2.15,2,1.59,6.39,1],[1.68,2.1,1.54,6.88,3],[5.46,2,1.13,5.51,4]]){
      const x=dx*s,z=dz*s,b=h*s,r=w*s;
      pole(x,2*s,z,r*.92,r*.92,b-2*s,red,8);
      pole(x,b-2.1*s,z,r*.94,r*1.04,.26*s,stone,8);
      pole(x,b-1.84*s,z,r*1.08,r*.77,.59*s,cedar,8);
      pole(x,b-1.28*s,z,r*.82,r*.79,.18*s,snow,8);
      pole(x,b-.18*s,z,r*.93,r*.91,.23*s,stone,8);
      for(const side of [-1,0,1]){
        const xx=x+side*.53*r,zz=z+(side?.81:.936)*r;
        arch(xx,b-1.07*s,zz,.34*r,.91*s,stone);
        arch(xx,b-1.05*s,zz+.04,.21*r,.74*s,side?dark:cream)
      }
      if(!dx){
        pole(x,b,z,r,r*.33,4.22*s,cedar,8);
        for(let j=0;j<4;j++)pole(x,b+j*s+.21*s,z,r*(1.05-j*.16),r*(.96-j*.16),.26*s,gold,8);
        dome(x,b+4.23*s,z,.96*s,[gold,cream],.38)
      }else dome(x,b,z,r,alt?[gold,0xe18335]:colors[i],[-.86,1,0,-1,.63][i])
    }
    batch()
  }
  // Red masonry and forked merlons run all the way around the square.
  for(let i=0;i<20;i++){
    const a=i*TAU/20,h=3.9;
    frame(44*sin(a),44*cos(a),a+PI);
    box(0,1.46,0,14.26,4.88,.72,pick([brick,0xa9454c,0x993541]));
    face(0,.27,.39,14,.4,0x622e44);face(0,3.44,.4,14,.14,0xf5a673);
    box(0,h,0,14.22,.16,.88,snow);
    for(let j=-5;j<=5;j++){
      const x=1.27*j;
      for(const side of [-1,1]){
        const a=x+.43*side;
        quad([x,h,.43],[a,h,.43],[a,h+.84,.43],[x,h+.58,.43],red);
        quad([x,h+.54,.45],[a,h+.8,.45],[a,h+.94,.45],[x,h+.68,.45],snow)
      }
      if(j%2===0){
        arch(x,.64,.4,1.79,2.62,0x6e2a3c);
        arch(x,.64,.43,1.39,2.31,0x923840);
        face(x,2.2,.46,.22,.49,dark)
      }
    }
    // Gabled apartments behind the parapet.
    for(let j=-1;j<2;j++){
      const x=j*5,h=rand(4,7.1)+(i===5||i===14?2.1:0);
      box(x,2,-5,4.87,2*h-4,4,pick([0x514960,0x93585a,0x745166]));
      box(x,h,-5,5.1,.27,4.2,shadeSnow);box(x+1,h+.3,-5,.7,1.45,.84,0x66455b);
      for(let u=-1;u<=1;u++)face(x+1.24*u,h-1.25,-2.95,.57,.86,rnd()<.46?gold:dark)
    }
    if(i%5===4)batch()
  }
  function tower(angle,r,clock){
    frame(r*sin(angle),r*cos(angle),angle+PI);
    const h=clock?9.82:rand(6.7,8.3),w=clock?4.91:4;
    box(0,h/2-.4,0,w,h+.8,w,brick);
    const z=w*.5;
    for(let side of [-1,1]){
      box(side*(z-.18),h/2,0,.37,h,w+.22,red);
      face(side*(z-.18),1,z+.13,.14,h-.75,0xffcb95)
    }
    for(const y of [3.76,h-.67,h]){
      box(0,y,0,w+.44,.29,w+.44,0xd89b82);
      box(0,y+.15,0,w+.51,.12,w+.51,snow)
    }
    arch(0,-.41,z+.05,2.7,3.85,0xead0bb);arch(0,-.42,z+.08,2.3,3.57,dark);
    for(let j=-1;j<2;j++){
      const y=clock?4.98:4.23;
      tri([j*.72-.31,y,z+.04],[j*.72,y+.45,z+.04],[j*.72+.31,y,z+.04],snow);
      tri([j*.72-.31,y,z+.04],[j*.72,y-.45,z+.04],[j*.72+.31,y,z+.04],0xe3905e)
    }
    if(clock){
      const center=h-2.94;
      for(let i=0;i<40;i++){
        const p=(j,r,d)=>[sin(j*TAU/40)*r,center+cos(j*TAU/40)*r,z+d];
        tri(p(0,0,.07),p(i,1.95,.07),p(i+1,1.95,.07),gold);
        tri(p(0,0,.09),p(i,1.78,.09),p(i+1,1.78,.09),dark)
      }
      for(let i=0;i<12;i++){
        const a=TAU*i/12;
        face(1.54*sin(a),center+1.54*cos(a)-.11,z+.14,.14,.22,cream)
      }
      for(const [x,y] of [[-.92,.54],[1.17,.74]]){
        tri([-.15,center-.12,z+.16],[.14,center+.17,z+.16],[x,center+y,z+.16],cream);
        tri([-.15,center+.16,z+.16],[.14,center-.17,z+.16],[x,center+y,z+.16],cream)
      }
    }else for(let j=-1;j<=1;j++)arch(j*.91,h-2.51,z+.03,.42,1.35,j?dark:gold);
    box(0,h+.9,0,w*.73,1.64,w*.73,red);
    for(let j=-1;j<=1;j++)arch(j*w*.22,h+.3,w*.37,.54,1.22,cream);
    const v=h+1.88;
    box(0,v,0,w*.86,.36,w*.86,snow);
    pole(0,v,0,w*.59,.15,w*1.07,cedar,8);
    for(let j=0;j<4;j++){
      const width=w*(.56-j*.12);
      pole(0,v+w*(.1+j*.22),0,width,width-.11,.16,shadeSnow,8)
    }
    pole(0,v+w*1.05,0,.24,.02,1.51,gold,6);
    const star=(a,f)=>[sin(a)*f,v+w*1.05+1.24+cos(a)*f,0];
    for(let i=0;i<10;i++)tri(star(0,0),star(i*PI/5,i%2?.22:.62),star((i+1)*PI/5,i%2?.62:.22),0xff792c);
    batch()
  }
  cathedral(PI-.205,35,1,false);
  cathedral(-.53,34,.88,true);
  tower(PI+.479,40,true);tower(.235,39,true);
  for(const a of [-.99,-1.87,-2.28,1.08,1.72,2.42])tower(a,42.5,false);
  // Irregular skirts of snow weigh down the branches of each spruce.
  frame();
  function spruce(x,z,h){
    pole(x,-.48,z,.17,.13,h*.54,0x3a2a3a,5);
    for(let j=0;j<4;j++){
      const y=h*(.074+j*.18),r=h*(.246-j*.041),height=h*(.39-j*.031);
      const tint=pick([0x14394c,0x133449,0x205264]);
      pole(x,y,z,r,0,height,tint,8);
      const pale=pick([shadeSnow,0xcde7f8]);
      const rim=i=>{
        const a=i*TAU/16,f=.5+.5*cos(a*5+j+x);
        const d=r*(i%2?.83+.14*f:.7);
        return [x+d*sin(a),y+height*(i%2?.25-.23*f:.38),z+d*cos(a)]
      };
      for(let i=0;i<16;i++)tri(rim(i),rim(i+1),[x,y+height*1.08,z],shade(pale,.8+.37*cos(i*TAU/16+.8)))
    }
    pole(x,-.45,z,h*.31,h*.15,.5,shadeSnow,8)
  }
  for(let i=0;i<12;i++){
    const a=(i+.49)*TAU/12;
    for(let j=0;j<3;j++){
      const b=a+rand(-.084,.084),r=rand(21.74,28.6);
      spruce(r*sin(b),r*cos(b),rand(2.6,i%3?6.3:7.8))
    }
    if(i%3===2)batch()
  }
  // A chain of warm bulbs winds between the lamps beside the ice.
  for(let i=0;i<12;i++){
    if(i===5||i===11)continue;
    const a=(i+.36)*TAU/12,b=a+TAU/12;
    const at=(t,h)=>[19.8*((1-t)*sin(a)+t*sin(b)),h+2.35-3.2*t*(1-t),19.8*((1-t)*cos(a)+t*cos(b))];
    for(let j=0;j<18;j++){
      const u=j/18,v=(j+1)/18;
      quad(at(u,0),at(u,.027),at(v,.027),at(v,0),dark);
      if(j%2){
        const [x,y,z]=at(u,0);
        const c=j%4===1?gold:cream;
        pole(x,y-.24,z,.093,.068,.21,c,4)
      }
    }
  }
  batch();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'#fff5bc');gradient.addColorStop(.18,'#ffb13997');gradient.addColorStop(1,'#ec721400');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  const glow=new T.CanvasTexture(canvas);glow.colorSpace=T.SRGBColorSpace;
  const light=new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  const lamps=[];
  for(let i=0;i<12;i++){
    const a=(i+.36)*TAU/12,x=19.8*sin(a),z=19.8*cos(a);
    frame(x,z,a+PI);
    pole(0,-.45,0,.68,.31,.66,shadeSnow,8);
    pole(0,.18,0,.16,.074,2.11,dark,6);
    pole(0,2.1,0,.13,.39,.26,dark,6);
    pole(0,2.36,0,.29,.35,.68,cream,6);
    for(let j=0;j<6;j++)box(.32*sin(j*PI/3),2.69,.32*cos(j*PI/3),.048,.71,.047,dark);
    pole(0,3.04,0,.49,.09,.35,dark,6);pole(0,3.1,0,.46,.07,.35,snow,6);
    const lamp=batch(),halo=new T.Sprite(light);
    halo.position.set(x*.983,2.7,z*.983);halo.scale.set(3.1,3.1,1);
    scene.add(halo);lamps.push({lamp,halo,x,z})
  }
  return (time,dt,camera)=>{
    const eye=camera.position;
    for(const {lamp,halo,x,z} of lamps)lamp.visible=halo.visible=(eye.x-x)**2+(eye.z-z)**2>3.3**2
  }
}
