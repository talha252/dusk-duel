// A frontier town ringed by eroded sandstone and the open desert.
function frontierScenery(k){
  const {frame,box,pole,tri,quad,shade,batch,rand,rnd,pick,point,PI,TAU,sin,cos}=k;
  const plank=0x855039,oak=0x5b3230,ink=0x332538,rust=0xb55532,iron=0x3b3240,
    cream=0xffd998,canvas=0xe6bd87,straw=0xdf8c3d,glass=0xffad51;
  function panel(x,y,z,w,h,c){
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c)
  }
  // Bars lie in the local XY plane, for diagonals on signs, braces and wheels.
  function bar(x,y,u,v,z,width,c){
    const t=width/(2*Math.hypot(x-u,y-v)),a=(y-v)*t,b=(u-x)*t;
    quad([x+a,y+b,z],[u+a,v+b,z],[u-a,v-b,z],[x-a,y-b,z],c)
  }
  function shadow(x,z,w,d,c=0x8b473d){
    quad([x-w,-.361,z-d],[x+w,-.361,z-d],[x+w+d,-.361,z+d],[x-w+d,-.361,z+d],c)
  }
  frame();
  for(let i=0;i<84;i++){
    const a=i*TAU/84,b=(i+1)*TAU/84,t=pick([0xd58049,0xd6834c,0xd37943]);
    quad(point(13,a,-.42),point(13,b,-.42),point(94,b,-.42),point(94,a,-.42),t,t,rust,rust)
  }
  for(let i=0;i<500;i++){
    const [x,y,z]=point(rand(15,47),rnd()*TAU,-.409);
    tri([x-2,y,z],[x+rand(.6,4),y,z-.17],[x+.5,y,z+.37],pick([0xe28e50,0xb8603a,0xe79654]))
  }
  // Layered scree, steep shaded faces, a warm broken shelf and a flat cap.
  // The same vertical fissures cut across each stratum.
  function butte(x,z,w,h,depth,distant=false){
    const side=Array.from({length:16},(_,j)=>{
      const a=TAU*j/16,f=rand(.81,1.14);
      return {x:w*f*sin(a),z:depth*f*cos(a),light:rand(.69,1.05)+.24*sin(a),lift:rand(-.025,.025)}
    });
    const levels=[[-.08,1.96,0x9f4844],[.16,1.13,0xa55043],[.22,.95,0xd67a51],
      [.27,.83,0xab4f41],[.7,.76,0xa64738],[.76,.81,0xf28c45],[.81,.75,0x783338],
      [.942,.71,0xbc4d32],[1,.68,0xe16c3b]];
    let prev;
    for(const [height,width,c] of levels){
      const row=side.map(p=>[x+p.x*width,h*(p.lift+height),z+p.z*width]);
      if(prev)for(let j=0;j<16;j++){
        const n=(j+1)%16;
        const color=shade(distant?0x86404b:c,side[j].light);
        quad(prev[j],prev[n],row[n],row[j],color);
        if(height===1)tri(row[j],row[n],[x,h+.18,z],straw)
      }
      prev=row
    }
  }
  for(let i=0;i<15;i++){
    const a=i*TAU/15;
    butte(78*sin(a),78*cos(a),rand(10,19),rand(5,15),rand(9,16),true)
  }
  batch();
  // The main street looks down a notch between two mitten-shaped formations.
  for(const [a,r,w,h,d] of [[PI+.14,56,7,15,6],[PI-.21,60,8.1,17,6.6],[-1.19,59,11,18,7.5],
    [-.14,57,8,16,6.6],[.61,48,6.5,12,7.4],[1.8,54,11.9,20,7.3],[2.44,53,6,13,4],[-2.3,58,12,18,8]]){
    frame(r*sin(a),r*cos(a),a+PI);
    const side=sin(a)>0?1:-1;
    butte(0,0,w,h,d);
    butte(w*side,1,w*.21,h*.83,d*.68);
    butte(w*side*.65,2,w*.39,h*.5,d*.9);
    batch()
  }
  // Painted sign letters are shallow geometry, readable in the CPU renderer too.
  const letters={
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],E:[31,16,16,30,16,16,31],
    F:[31,16,16,30,16,16,16],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
    K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],N:[17,25,25,21,19,19,17],
    O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],
    S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4]
  };
  function sign(word,y,z,w){
    const dx=w/(word.length*6+1),dy=.158;
    panel(0,y-.84,z,w+.63,1.68,canvas);
    panel(0,y-.74,z+.012,w+.45,1.48,oak);
    panel(0,y-.64,z+.024,w+.23,1.28,0x482637);
    for(let i=0;i<word.length;i++){
      const x=(i-(word.length-1)/2)*dx*6;
      letters[word[i]].forEach((row,j)=>{
        for(let l=0;l<5;l++)if(row&(16>>l)){
          let r=l;
          while(r<4&&(row&(16>>(r+1))))r++;
          panel(x+((l+r)/2-2)*dx,y+(2.5-j)*dy,z+.044,dx*(r-l+1.04),dy*1.05,cream);
          l=r
        }
      })
    }
    for(const s of [-1,1]){
      const x=s*(w*.5+.87),p=i=>{
        const r=i%2?.22:.49;
        return [x+r*sin(i*PI/5),y+r*cos(i*PI/5),z+.02]
      };
      for(let j=0;j<10;j++)tri([x,y,z+.024],p(j),p(j+1),j%2?cream:straw)
    }
  }
  function windowPane(x,y,lit){
    panel(x,y-.14,2.61,1.52,1.97,oak);
    panel(x,y,2.64,1.28,1.69,lit?glass:0x4a3850);
    panel(x,y,2.69,.094,1.69,ink);
    panel(x,y+.84,2.69,1.28,.075,ink);
    box(x,y-.06,2.69,1.62,.13,.33,canvas);
    box(x,y+1.73,2.69,1.6,.09,.33,canvas)
  }
  function building(a,r,w,paint,trim,word,upper){
    frame(r*sin(a),r*cos(a),a+PI);
    const h=upper?6.18:3.48;
    shadow(0,1,w*.52,4.55);
    box(0,h/2-.29,0,w,h+.49,5,paint);
    box(0,h,0,w+.58,.2,5.55,ink);
    box(0,h+.65,2.47,w,2.15,.22,paint);
    for(let j=.27;j<h+1.7;j+=.34){
      panel(0,j,2.597,w,.031,shade(paint,.5));
      const u=sin(j*3.8+a)*.36*w;
      panel(u,j+.19,2.599,w*.19,.026,shade(paint,1.24))
    }
    for(const s of [-1,1]){
      box(s*(w/2-.12),(h+1.62)/2,2.68,.24,h+1.62,.18,trim);
      box(s*(w/2-.12),h+1.85,2.68,.41,.52,.3,trim);
      windowPane(s*w*.31,.72,rnd()>.26);
      if(upper){windowPane(s*w*.3,3.84,true);windowPane(s*w*.096,3.84,rnd()>.4)}
    }
    box(0,h+1.76,2.59,w+.48,.21,.5,trim);
    box(0,h+1.53,2.64,w+.28,.14,.36,oak);
    sign(word,h+.69,2.74,Math.min(w-3.55,word.length*1.18));
    // Raised wooden boardwalk, false front and shaded gallery.
    box(0,-.086,3.31,w+.31,.65,2.23,oak);
    box(0,.224,3.31,w+.49,.105,2.32,plank);
    box(0,-.13,4.66,2.6,.33,.64,plank);
    box(0,-.31,5.1,2.85,.18,.5,oak);
    box(0,3.22,3.53,w+.47,.23,2.27,trim);
    box(0,3.03,4.33,w+.23,.19,.32,oak);
    panel(0,.2,2.64,2.06,2.61,ink);
    for(const s of [-1,1]){
      panel(s*.488,.84,2.66,.939,1.28,plank);
      for(let j=0;j<5;j++)panel(s*.488,.97+j*.23,2.7,.81,.09,canvas);
      panel(s*.966,.28,2.68,.1,2.48,trim)
    }
    for(let j=-3;j<=3;j+=2){
      const x=j*(w-.32)/6;
      box(x,1.61,4.25,.18,3.31,.23,trim);
      bar(x,2.39,x-(j>0?1:-1)*.69,3,4.32,.145,trim);
      if(upper)box(x,4.54,4.26,.14,2.47,.15,oak)
    }
    if(upper){
      box(0,5.89,3.55,w+.25,.23,2.01,oak);
      box(0,4.23,4.32,w+.06,.115,.19,trim);
      for(let j=-11;j<=11;j++)panel(j*w/23,3.28,4.29,.087,.96,trim);
      // Striped canvas shades and carved cornices break up the timber facades.
      if(word==='HOTEL'||word==='BANK'){
        for(let j=0;j<17;j++){
          const left=w*(j/17-.5),right=left+w/17,c=j%2?0x943525:0xe9b16a;
          quad([left,6.38,2.67],[right,6.38,2.67],[right,5.85,4.73],[left,5.85,4.73],c);
          panel((left+right)/2,5.68,4.73,w/17,.18,shade(c,.71))
        }
      }else{
        for(let j=-5;j<=5;j++)box(j*w/12,h+1.93,2.58,.34,.47,.32,trim)
      }
    }
    batch()
  }
  for(const row of [
    [-2.62,28,12.3,0xa4462c,canvas,'SALOON',true],[2.59,28,10.9,0x3b696b,0xe09957,'HOTEL',true],
    [-1.94,28,10.9,0x91553d,0xe09152,'SHERIFF',false],[-1.47,27,9.69,0xaa803e,oak,'BANK',true],
    [-.61,29,12.1,0x895047,canvas,'STORE',false],[.41,27,11.55,0x497275,canvas,'SALOON',true],
    [1.05,26.7,10,0xb86933,oak,'POST',false],[1.91,29,11.7,0xab4e31,canvas,'STABLE',false]
  ])building(...row);
  // Fully braced timber trestle holding a coopered water tank.
  function tank(a,r){
    frame(r*sin(a),r*cos(a),a+PI);shadow(0,0,2.55,2.72);
    for(const side of [-1,1]){
      for(const t of [-1,1])box(side*1.69,3.23,t*1.69,.32,7.63,.32,oak);
      for(let j=0;j<2;j++){
        bar(side*1.69,j*3.36,-side*1.69,j*3.36+3.36,1.73,.21,plank);
        box(0,j*3.36,side*1.69,3.62,.14,.33,plank)
      }
    }
    box(0,6.93,0,5.23,.36,5.23,oak);
    pole(0,7.06,0,2.41,2.34,4.02,0xb56334,16);
    for(let i=0;i<5;i++)pole(0,7.29+i*.88,0,2.45,2.45,.14,iron,16);
    pole(0,11.06,0,2.86,.085,1.66,0x604049,16);
    batch()
  }
  tank(-.264,28);tank(2.85,33);
  // A windpump faces the street. The rotor has its own pivot at the hub.
  function windmill(a,r){
    const x=r*sin(a),z=r*cos(a);
    frame(x,z,a+PI);
    for(const side of [-1,1]){
      bar(1.24*side,-.42,.15*side,10.54,0,.17,iron);
      for(let j=0;j<4;j++)bar(side*(1.24-.25*j),j*2.5,side*(-1+.25*j),j*2.5+2.5,.01,.091,iron)
    }
    box(0,10.47,0,.77,.6,.81,oak);batch();
    const spoke=(angle,r)=>[cos(angle)*r,sin(angle)*r,0];
    for(let j=0;j<15;j++){
      const a=j*TAU/15;
      bar(0,0,cos(a)*2.6,sin(a)*2.6,0,.054,iron);
      quad(spoke(a,1.29),spoke(a+.22,1.29),spoke(a+.26,2.86),spoke(a-.034,2.91),0xb1adb2,0xe6b28b,0xaea0a2,0x795866)
    }
    const rotor=batch();
    rotor.position.set(x*.982,10.47,z*.982);rotor.rotation.order='YXZ';rotor.rotation.y=a+PI;
    return rotor
  }
  const fans=[windmill(-2.886,31),windmill(1.44,26.2)];
  // Thin, sagging telegraph wires cross the road on the far side of town.
  for(const a of [-1.08,.02,1.82]){
    frame(31*sin(a),31*cos(a),a+PI);
    for(const side of [-1,1]){
      const x=side*9.5;
      box(x,3.24,0,.21,7.65,.23,oak);
      for(const y of [5.92,6.68]){
        box(x,y,0,2.41,.15,.19,plank);
        for(const t of [-1,1])pole(x+t*.87,y,0,.14,.079,.35,0x55636d,5)
      }
    }
    for(const y of [6.21,6.97]){
      const sag=t=>y-1.04*(1-t*t);
      for(let i=-12;i<12;i++){
        const u=i/12,v=(i+1)/12;
        bar(u*8.65,sag(u),v*8.65,sag(v),0,.051,iron)
      }
    }
  }
  batch();
  // Spoked wagon wheels, plank beds, barrels and casks.
  function wheel(x,z,r){
    const y=r-.38;
    for(let j=0;j<18;j++){
      const a=TAU*j/18,b=TAU*(j+1)/18;
      const p=(a,d)=>[x+cos(a)*d,y+sin(a)*d,z];
      quad(p(a,r),p(b,r),p(b,r-.155),p(a,r-.155),oak);
      if(j%2===0)bar(x,y,x+cos(a)*r,y+sin(a)*r,z+.02,.086,0x6c422c)
    }
    box(x,y,z,.28,.28,.26,iron)
  }
  for(let a of [-2.32,.67,1.7,-.846]){
    frame(20.9*sin(a),20.9*cos(a),a+PI+.28);shadow(0,0,2.12,1.15);
    for(const s of [-1,1])for(const t of [-1,1])wheel(1.25*s,t*.91,.83);
    box(0,.58,0,3.98,.33,1.61,oak);
    for(let i=0;i<3;i++)box(0,.88+i*.209,0,3.9,.182,1.58,plank);
    for(const x of [-1.68,0,1.68])box(x,.96,.81,.095,.96,.091,iron);
    for(let j=0;j<3;j++){
      const x=2.45+j*.78,z=rand(-.2,.61);
      pole(x,-.4,z,.34,.41,.58,plank,9);
      pole(x,.18,z,.41,.34,.58,0xb07441,9);
      for(const y of [-.27,.15,.61])pole(x,y,z,.407,.407,.069,iron,9)
    }
    batch()
  }
  function cactus(a,r,h){
    frame(r*sin(a),r*cos(a),a+PI+rand(-.6,.6));
    const cactus=pick([0x3d6c50,0x346351,0x626e39]),w=h*.058;
    shadow(0,0,w*2,h*.255);
    pole(0,-.42,0,w,w,h,cactus,7);pole(0,h-.42,0,w,.018,w,0x789348,7);
    for(const s of [-1,1]){
      const y=rand(.29,.58)*h-.4,H=h*rand(.191,.338),x=s*w*3.24;
      box(x*.5,y,0,Math.abs(x),w*1.37,1.31*w,cactus);
      pole(x,y-w*.24,0,.77*w,.72*w,H,cactus,7);pole(x,y-w*.24+H,0,w*.72,0,w*.71,0x7b9a4d,7);
      if(rnd()<.45)pole(x,y+H,0,w*.44,0,w*.79,0xff3825,5)
    }
  }
  for(const a of [-3,-2.76,-2.21,-1.73,-1.13,-.87,-.262,-.09,.16,.86,1.39,1.67,2.28,2.89]){
    const r=rand(19.1,21.7);
    cactus(a,r,rand(2.17,4.86));cactus(a+.073,r+.82,rand(1.44,2.57))
  }
  batch();
  for(let j=0;j<42;j++){
    const a=TAU*(j+rnd())/42,r=rand(16.92,21);
    frame(r*sin(a),r*cos(a),a+PI);
    const s=rand(.24,.81);
    for(let u=0;u<3;u++){
      pole(rand(-1.27,1.27),-.43,rand(-.81,.58),s*.7,.19,s*rand(.4,.8),pick([oak,plank,0x955232]),6)
    }
    for(let u=0;u<17;u++){
      const x=rand(-1,1)*s;
      tri([x*.24-.072,-.4,0],[x*.24+.073,-.4,.04],[x,-.37+rand(.25,1.25)*s,rand(-.42,.52)],pick([0xe69538,0x884939,0x91683b]))
    }
  }
  batch();
  // Two tangles of dry stems roll along the shoulder of the road.
  const weeds=[];
  for(let j=0;j<2;j++){
    for(let n=0;n<46;n++){
      const a=TAU*rnd(),b=TAU*rnd(),r=rand(.34,.68),x=r*cos(a),y=r*sin(a),z=rand(-.37,.37);
      const color=pick([plank,oak,0xc98c4b,straw]);
      tri([x,y,z],[x+.071,y+.025,z+.039],[r*cos(b),r*sin(b),-z],color);
      tri([x,y,z],[x-.03,y+.055,z-.071],[.14,.17,z*.09],color)
    }
    const weed=batch();weed.rotation.order='YXZ';weeds.push(weed)
  }
  return time=>{
    for(const f of fans)f.rotation.z=.36*time+.09*sin(time*.72);
    weeds.forEach((weed,j)=>{
      const a=j*PI+.145*time+.021*sin(time*1.5),r=16.48+.33*sin(time+j);
      weed.position.set(r*sin(a),.21+.19*Math.abs(sin(6*time)),r*cos(a));
      weed.rotation.y=a;weed.rotation.z=-a*r/.62
    })
  }
}
