// A helipad above a neon city in the rain.
function rooftopScenery(k){
  const {T,frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,PI,TAU,sin,cos,floor,min}=k;
  const face=(a,r)=>frame(sin(a)*r,cos(a)*r,a+PI);
  const neon=[0xff3fa4,0x34e5ff,0xffe14a,0x8a5bff,0x4dff9e],steel=0x3b4054,dark=0x171a2b,warm=0xffd9a0;
  frame();
  pole(0,-70,0,173,173,1,0x0d0f22,48);
  // Avenues glow between the blocks.
  for(let i=0;i<26;i++){
    const a=TAU*i/26+rand(-.1,.1),c=pick([0xffb45a,0xff6fb0,0x7fd6ff]);
    quad([28*sin(a),-68.9,28*cos(a)],[28*sin(a+.02),-68.9,28*cos(a+.02)],[170*sin(a+.01),-68.9,170*cos(a+.01)],[170*sin(a),-68.9,170*cos(a)],c)
  }
  // Our own tower: a roof slab around the helipad, with a lit edge.
  pole(0,-70,0,24,24,69.2,0x1b1d2e,40);pole(0,-.8,0,24.3,24.3,.4,0x2b2f3f,40);
  batch();

  // Towers stand in three rings. Lit windows face the arena, and some roofs carry a sign.
  const beacons=[];
  for(let n=0;n<118;n++){
    const ring=n%3,a=TAU*n/118+rand(-.02,.02),r=[36,62,100][ring]+rand(-6,14);
    const w=rand(7,13)+3*ring,d=rand(7,12),top=[rand(-24,7),rand(-8,30),rand(8,72)][ring],c=shade(pick([0x1c2038,0x232844,0x161a30,0x2a2644]),rand(.8,1.3));
    face(a,r);
    box(0,(top-70)/2,0,w,top+70,d,c);
    const pitch=1.35+.5*ring,cols=floor(w/pitch),rows=min(16,floor((top+40)/(pitch*1.6))),tone=pick([warm,warm,0xbfe3ff,0xffc8ef]);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      if(rnd()<.55)continue;
      const x=(i-(cols-1)/2)*pitch,y=top-1.8*pitch-j*pitch*1.6,u=pitch*.3;
      quad([x-u,y,d/2+.06],[x+u,y,d/2+.06],[x+u,y+pitch*.9,d/2+.06],[x-u,y+pitch*.9,d/2+.06],shade(tone,rand(.5,1.05)))
    }
    const hue=pick(neon);
    if(n%4===1){
      // A vertical sign of stacked tiles on the corner.
      box(w/2+.5,top-9,d/2-.4,.9,13,.3,dark);
      for(let j=0;j<6;j++)box(w/2+.5,top-4-j*2,d/2-.2,.66,1.5,.14,j%3===2?pick(neon):hue)
    }else if(n%4===3){
      box(0,top+.5,d/2,w,.5,.3,hue);
      if(ring<2){
        box(0,top+3.2,d/2-.5,w*.62,3.6,.3,dark);box(0,top+3.2,d/2-.3,w*.56,3,.12,shade(hue,.32));
        for(let j=0;j<4;j++)box((j-1.5)*w*.13,top+3.2,d/2-.2,w*.07,rand(.8,2.4),.1,pick(neon))
      }
    }else if(top>24){pole(0,top,0,.2,.06,7,steel,5);beacons.push([sin(a)*r,top+7.2,cos(a)*r])}
    if(n%20===19)batch()
  }
  batch();
  // A broadcast tower on a wooded hill.
  face(PI-.62,126);
  pole(0,-70,0,58,9,82,0x101a24,14);pole(0,12,0,1.6,.9,26,0x8d93a8,8);
  pole(0,38,0,2.6,3.6,1.4,0xc9cede,10);pole(0,39.4,0,3.6,3.2,2,0xff6fb0,10);pole(0,41.4,0,3.2,1,1.6,0xc9cede,10);
  pole(0,43,0,.5,.1,15,0x8d93a8,6);
  beacons.push([sin(PI-.62)*126,58.3,cos(PI-.62)*126]);
  batch(false);

  // Rooftop plant: parapet, vents, a water tank, a stair head and two hoardings.
  for(let i=0;i<40;i++){
    face(i*TAU/40,23.6);
    box(0,-.1,0,3.8,1,.4,0x343849);box(0,.44,0,3.84,.1,.5,steel);box(0,.2,.22,3.8,.07,.04,neon[1]);
    if(i%5===0){pole(0,.5,0,.07,.07,1.3,steel,4);box(0,1.9,0,.3,.22,.3,i%10?neon[0]:neon[1])}
  }
  for(const [a,r] of [[.5,20.2],[.85,19.6],[2.4,20.4],[-2.2,19.8],[-1.2,20.6],[-.55,19.9],[1.55,20.8]]){
    face(a,r);
    box(0,.2,0,2.4,1.5,1.6,0x596074);box(0,1,0,2.5,.12,1.7,steel);
    for(const x of [-.6,.6]){pole(x,1.06,0,.46,.46,.1,dark,10);box(x,1.14,0,.8,.04,.1,steel);box(x,1.14,0,.1,.04,.8,steel)}
    for(let n=0;n<5;n++)box(-.9+n*.45,.2,.82,.3,1,.04,dark)
  }
  face(-1.7,20.5);
  for(const x of [-1,1])for(const z of [-1,1])pole(x,-.6,z,.1,.1,2.4,steel,4);
  pole(0,1.8,0,1.6,1.6,2.6,0x6a4f43,12);pole(0,4.4,0,1.75,0,1,0x4d3a36,12);
  for(const y of [2.3,3.2,4])pole(0,y,0,1.63,1.63,.1,steel,12);
  face(1.15,20.6);
  box(0,1.2,0,3.4,3.2,3,0x41465a);box(0,2.86,0,3.7,.16,3.3,steel);box(0,.9,1.52,1.1,2.2,.08,dark);
  box(0,2.3,1.56,.5,.16,.1,warm);
  face(2.9,21);
  pole(0,-.6,0,.16,.08,11,steel,5);
  for(const y of [4,6.5,8.5])box(0,y,0,2.4-y*.18,.07,.07,steel);
  pole(1.6,-.6,.4,.06,.06,1.4,steel,4);
  for(let s=0;s<8;s++)tri([1.6,1,.4],[1.6+.8*sin(TAU*s/8),1.3+.5*cos(TAU*s/8),1],[1.6+.8*sin(TAU*(s+1)/8),1.3+.5*cos(TAU*(s+1)/8),1],shade(0xc9cede,.6+.05*s));
  beacons.push([sin(2.9)*21,10.6,cos(2.9)*21]);
  batch();
  // Hoardings in abstract light. The second one stutters.
  const boards=[];
  for(const [a,hue] of [[PI+.62,neon[0]],[PI-.7,neon[1]]]){
    face(a,22.2);
    for(const x of [-2.6,2.6])pole(x,-.6,0,.12,.12,3.2,steel,5);
    box(0,4.4,0,7.4,3.9,.3,dark);
    batch();face(a,22.2);
    for(const y of [2.6,6.2])box(0,y,.2,7.2,.12,.1,hue);
    for(const x of [-3.6,3.6])box(x,4.4,.2,.12,3.7,.1,hue);
    for(let s=0;s<14;s++){
      const t=TAU*s/14,u=TAU*(s+1)/14,ring=(r,v)=>[-1.9+r*sin(v),4.4+r*cos(v),.2];
      quad(ring(1.2,t),ring(1.2,u),ring(.95,u),ring(.95,t),neon[2])
    }
    for(let j=0;j<4;j++)box(.3+j*.85,4.4+.5*(j%2?-1:1),.2,.5,1.9-.3*j,.1,j%2?neon[3]:hue);
    boards.push(batch(false))
  }
  // Red warning lamps blink together.
  frame();
  for(const [x,y,z] of beacons)box(x,y,z,.7,.7,.7,0xff2a2a);
  const lamps=batch(false);

  // Rain falls in slanted streaks around the pad.
  const fall=[];
  for(let i=0;i<420;i++){
    const x=rand(-21,21),z=rand(-21,21),l=rand(.4,.8),c=shade(0x9fb4e6,rand(.6,1.1));
    quad([x,0,z],[x+.022,0,z],[x+.082,l,z],[x+.06,l,z],c);
    fall.push([rand(0,15),rand(13,19)])
  }
  const rain=batch(),at=rain.geometry.attributes.position,rest=at.array.slice();
  rain.frustumCulled=false;at.setUsage(T.DynamicDrawUsage);
  return time=>{
    for(let d=0,i=1;d<fall.length;d++){
      const y=15-(fall[d][0]+time*fall[d][1])%15;
      for(let j=0;j<6;j++,i+=3)at.array[i]=rest[i]+y
    }
    at.needsUpdate=true;
    lamps.visible=time%1.6<.8;
    boards[1].visible=(time*2.3)%7>.5&&(time*11)%13>1
  }
}
sceneries[8]=rooftopScenery;
