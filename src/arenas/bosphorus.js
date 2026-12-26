/* A courtyard on the strait. The two shores frame the long view down the
   channel. All moving objects share the match clock, including the ferries. */
function bosphorusScenery(k){
  const {frame,box,pole,tri,quad,shade,blend,batch,rand,rnd,pick,point,PI,TAU,sin,cos,abs,max}=k;
  const sea=-1.08, ink=0x203148, slate=0x374e61, cream=0xffdda2, gold=0xf4aa48;
  // Broad facets of reflected sky and broken highlights on the water.
  const rings=[12,15.8,18.7,21.2,24,28,33,41,52,76,105];
  const water=(a,j)=>blend(blend(0x17647c,0x65a2b4,j/9),0xffb878,.72*max(0,-cos(a-.31))**52);
  for(let j=1;j<rings.length;j++)for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64,r=rings[j-1],R=rings[j];
    quad(point(r,a,sea),point(r,b,sea),point(R,b,sea),point(R,a,sea),
      water(a,j-1),water(b,j-1),water(b,j),water(a,j))
  }
  for(let i=0;i<920;i++){
    const a=rand(0,TAU),r=rand(15,60),x=sin(a)*r,z=cos(a)*r;
    const s=rand(.35,2.3),h=rand(.08,.31);
    tri([x-s,sea+.014,z],[x,sea+.014,z+h],[x+s,sea+.014,z],
       pick([0x307990,0x8cc7cc,0x4898a7,0x327b94,0x9fced1]))
  }
  batch(false).name='Reflecting water';
  for(let i=0;i<270;i++){
    const r=rand(13,61),x=-.317*r+rand(-1,1)*rand(.7,.14*r),s=rand(.25,1.64);
    tri([x-s,sea+.052,-r],[x+s,sea+.051,-r],[x+.13,sea+.048,-r+rand(.07,.4)],
      pick([0xffc375,0xffedaa,0xffda86,0xfff9c8,0xffb967]))
  }
  const glints=batch(false);
  // Densely layered neighbourhoods on the hills. The farther silhouettes
  // leave room for the sun between the two bridge towers.
  for(let n=0;n<104;n++){
    const a=TAU*n/104,r=rand(72,81),w=rand(4,8);
    const h=rand(3,8)+4*sin(4*a)**2+3*sin(7*a)**2;
    frame(r*sin(a),r*cos(a),a+PI);
    const dark=pick([0x655566,0x564862,0x425069,0x755c6a]);
    box(0,h/2-2,0,w,h+2,5,dark);
    if(rnd()<.4)box(.5,h-.8,0,w*.58,2,3,dark);
    for(let j=0;j<5;j++){
      const x=rand(-.41,.41)*w,y=rand(.1,h-1.8);
      quad([x,y,2.55],[x+.44,y,2.55],[x+.44,y+.38,2.55],[x,y+.38,2.55],pick([cream,gold,0xf3884d]))
    }
  }
  batch();

  // Suspension span. Twin main cables follow parabolic arcs with vertical
  // hangers, framed by two steel portals and a line of amber running lights.
  frame(-3,-55,-.08);
  const road=7.35, span=25, crest=18.4, steel=0x38435b, rim=0xe68256;
  box(0,road,0,138,.76,2.88,steel);
  box(0,road-.4,0,138,.16,2.27,ink);
  for(const side of [-1,1]){
    const x=span*side;
    box(x,.1,0,3.25,3.2,5.32,slate);
    for(const z of [-1.58,1.58]){
      box(x,crest/2,z,1.05,crest+.4,.9,steel);
      box(x-.5,crest/2,z+.454,.092,crest+.4,.038,rim);
      box(x,crest+.25,z,.96,.29,.82,0x7e4246);
      box(x,crest+.56,z,.16,.36,.16,0xff4c27)
    }
    for(const y of [4.8,17.45])box(x,y,0,.99,.92,3.46,steel)
  }
  function cable(x){
    const u=abs(x)/span;
    return u<=1?road+1.71+(crest-road-1.71)*u*u:road+.31+(crest-road-.31)*max(0,2-u)**2
  }
  for(const z of [-1.31,1.31]){
    box(0,road+.38,z,135,.11,.12,rim);
    for(let i=-40;i<40;i++){
      const x=i*1.25,y=cable(x),X=x+1.25,Y=cable(X);
      quad([x,y,z],[x,y+.18,z],[X,Y+.18,z],[X,Y,z],steel);
      if(y>road+.5)quad([x,road,z],[x+.127,road,z],[x+.127,y,z],[x,y,z],slate);
      if(i%2===0)box(x,road+.59,z,.21,.16,.2,0xffd67d)
    }
  }
  batch();
  // Windows and roof lines on the painted timber waterfront houses.
  function windowPane(x,y,z,w,h,c){
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],c)
  }
  function yali(w,h,c){
    const roof=pick([0x933f30,0xa45139,0x714344,0xaa5d43]),t=h*.44;
    box(0,sea+.12,0,w+.9,.94,6.6,slate);
    box(0,t/2,0,w,t+1,5,c);
    box(0,t+(h-t)/2,.38,w+.19,h-t,5.4,c);
    box(0,t,.44,w+.38,.24,5.6,shade(c,.55));
    box(0,h,.41,w+.97,.23,5.98,ink);
    const d=w*.5+.57,b=w*.24;
    quad([-d,h+.1,3.46],[d,h+.1,3.46],[b,h+1.56,0],[-b,h+1.56,0],roof);
    quad([-d,h+.1,-2.66],[d,h+.1,-2.66],[b,h+1.56,0],[-b,h+1.56,0],shade(roof,.65));
    for(const s of [-1,1])tri([s*d,h+.1,3.46],[s*d,h+.1,-2.66],[s*b,h+1.56,0],shade(roof,1+s*.34));
    box(.29*w,h+.77,-.44,.58,1.9,.57,shade(c,.96));
    const columns=w>6.6?5:4;
    for(let j=0;j<columns;j++)for(const upper of [0,1]){
      const x=w*((j+.5)/columns-.5),y=upper?t+.39:.13,z=upper?3.12:2.54,high=upper?h-t-.92:t-.52;
      windowPane(x,y,z,.82,high,ink);
      windowPane(x,y+.13,z+.017,.62,high-.26,pick([0x5c5d68,cream,0xed9059,0xffc963,0xffedbd]));
      windowPane(x,y+high*.63,z+.026,.76,.074,ink)
    }
  }
  function cypress(x,y,z,h){
    const c=pick([0x112e36,0x1e4542,0x143540,0x1f4b45]);
    pole(x,y,z,.17,.13,h*.35,0x412e35,5);
    pole(x,y+h*.15,z,h*.065,h*.114,h*.28,c,7);
    pole(x,y+h*.43,z,h*.114,0,.63*h,shade(c,1.12),7);
  }
  for(let i=0;i<38;i++){
    const a=i*TAU/38,r=rand(52,57);
    frame(r*sin(a),r*cos(a),a+PI);
    box(0,-.86,0,10.5,1.94,7,slate);
    cypress(3.48,0,1.56,rand(5,10));
    if(i%5===0)cypress(-.9,0,0,rand(7,11));
    else yali(rand(4.62,7.28),rand(3.12,6.9),pick([0xba4b36,0xead1af,0xd48653,0xf5dbc1,0x659499,0xc2604c]));
  }
  batch();
  // Domed waterfront mosque and the needle points of its minarets.
  function dome(x,y,z,r){
    let last=r,low=y;
    for(let j=1;j<=6;j++){
      const a=PI*j/12,top=y+.91*r*sin(a),radius=j===6?0:r*cos(a);
      pole(x,low,z,last,radius,top-low,blend(0x35455d,0xa4adad,j/6),16);
      last=radius;low=top;
    }
    pole(x,low-.1,z,.08,.04,r*.34,gold,5);
    pole(x,low+r*.23,z,.16,0,.24,gold,6)
  }
  function minaret(x,z,h){
    pole(x,-1,z,1.26,.85,h*.28,0xc18b68);
    pole(x,h*.23,z,.68,.42,h*.67,0xf0c7a4,10);
    for(const f of [.56,.74]){
      pole(x,h*f-.49,z,.51,1,.5,0xaa735d,10);
      pole(x,h*f,z,1,1,.24,0xffd887,10);
      pole(x,h*f+.24,z,1,.9,.28,0x664451,10)
    }
    pole(x,h*.9,z,.65,.04,h*.16,slate,10);
    pole(x,h*1.06,z,.085,.01,.7,gold,5)
  }
  for(const [a,r,h] of [[.15,39,17.8],[-1.88,45,15.4]]){
    frame(r*sin(a),r*cos(a),a+PI+.27);
    box(0,sea,0,23,2.27,14,0x91685b);
    box(0,.058,0,23.17,.15,14.18,0xe1b17e);
    box(0,3.22,0,11,6.44,9,0xd59979);
    box(0,.5,0,11.4,.79,9.26,0xbf8661);
    for(const s of [-1,1]){
      minaret(8.5*s,.62,h);
      box(5.36*s,3.55,3.98,1.52,7.2,1.52,0xffd39e);
      dome(5.36*s,7.1,3.98,.83);
      cypress(10.8*s,.1,4,6.8)
    }
    for(let j=-2;j<=2;j++){
      const x=j*1.92;
      windowPane(x,1,4.56,1.32,3.26,slate);
      windowPane(x,1.18,4.6,.99,2.96,0xffc36b);
      tri([x-.65,4.26,4.57],[x+.65,4.26,4.57],[x,5.19,4.57],slate);
      tri([x-.46,4.14,4.61],[x+.46,4.14,4.61],[x,4.92,4.61],0xffc36b);
      windowPane(x,1,4.65,.09,3.43,slate)
    }
    for(let j=-3;j<=2;j++){
      box((j+.5)*1.92,3.27,4.52,.24,5.16,.22,0xf1c397);
      box((j+.5)*1.92,5.42,4.52,.37,.24,.3,cream)
    }
    box(0,5.92,0,11.34,.47,9.48,0xffd698);
    box(0,6.19,0,11.57,.18,9.73,0xaa7452);
    pole(0,6.3,0,5.81,5.13,1.63,0xaf735c,16);
    pole(0,7.76,0,5.39,5.34,.37,cream,16);
    dome(0,8.05,0,5.24);
    batch()
  }
  // Round Rumeli towers. Narrow arrow slits, projecting stone courses and
  // crenellations follow the facets of the masonry.
  function tower(a,r,h,w,roof){
    const x=r*sin(a),z=r*cos(a),stone=0xaa826b,trim=0xe1b27f;
    frame(x,z,a+PI);
    pole(0,sea-.2,0,w+1.6,w+.74,2.08,slate,14);
    pole(0,.39,0,w+.46,w,1.16,0x6d5c59,16);
    pole(0,.96,0,w,w,h-.96,stone,16);
    for(const y of [1.4,h-.72,h-.43])pole(0,y,0,w+.08,w+.17,.23,y>1.5?trim:slate,16);
    for(let j=0;j<16;j++){
      const u=a+PI+(j+.5)*TAU/16,face=w*cos(PI/16);
      frame(x,z,u);
      box(0,h+.27,w-.22,w*.22,.74,.56,shade(trim,.7+.24*cos(u+1)));
      if(j%2===0){
        windowPane(0,h-2.54,face+.018,.31,1.12,ink);
        windowPane(0,h-2.49,face+.029,.11,.92,0xe08542)
      }
      for(let m=0;m<9;m++){
        const X=rand(-.15,.15)*w,Y=rand(1.8,h-.95);
        windowPane(X,Y,face+.012,.27,.17,shade(stone,rand(.52,1.39)))
      }
    }
    frame(x,z,a+PI);
    if(roof){
      pole(0,h,0,w*.96,.08,4.7,0x31495c,16);
      pole(0,h+4.5,0,.15,.034,1.06,cream,6)
    }
    batch()
  }
  for(const side of [-1,1]){
    const a=side*PI/2;
    frame(26*sin(a),0,a+PI);
    box(0,1.24,0,34,5.52,4,0x7c6060);
    box(0,3.98,0,34,.26,4.33,0xd6a174);
    for(let j=-9;j<=9;j++){
      box(j*1.81,4.46,1.66,1.06,.83,.84,0xb48a70);
      if(j%2!==0){
        box(j*1.81,.82,2.31,.81,4.6,.89,0xb58265);
      }
    }
    box(0,-1.01,3.37,38,2.5,4.5,slate);
    box(0,.31,3.47,37,.2,4.54,0xd19a69);
    for(let j=-3;j<=3;j++){
      const x=3.62*j;
      windowPane(x,.32,2.66,1.9,1.94,ink);
      windowPane(x,.32,2.68,1.36,1.94,0x502e2d);
      for(let i=0;i<7;i++){
        const q=(k,r)=>[x+r*cos(PI*k/7),2.26+r*sin(PI*k/7),2.66];
        tri([x,2.26,2.66],q(i,.95),q(i+1,.95),ink);
        quad(q(i,.95),q(i,1.24),q(i+1,1.24),q(i+1,.95),i===3?cream:0xc88b67)
      }
      for(const d of [-1,1]){
        box(x+d*1.08,1.32,2.65,.28,1.9,.33,0xc88b67);
        box(x+d*1.08,2.24,2.65,.4,.16,.47,cream)
      }
      pole(x,.37,5.25,.39,.27,.65,ink,6);
      pole(x,1.02,5.25,.23,.23,.48,0xffca69,6);
      pole(x,1.5,5.25,.39,0,.44,ink,6)
    }
    for(let j=-4;j<=4;j++){
      const x=j*3.62+1.81,z=rand(3,4.33);
      cypress(x,.36,z,rand(3,9));
      pole(x,.39,z,rand(.79,1.41),.15,rand(.6,1.33),pick([0x3b5651,0x6c6551,0x294749]),6)
    }
    batch();
    tower(side*2.26,29,side<0?10.2:8.6,4.25,side<0);
    tower(side*.91,30,side<0?7.5:9.1,3.74,side>0)
  }
  // Model the crescent as the sliver between two intersecting circles,
  // keeping the white motif on both sides of a moving, double-sided flag.
  const flags=[];
  function flag(a,r,h,s){
    const x=r*sin(a),z=r*cos(a);
    frame(x,z,a+PI);
    pole(0,sea,0,1.51,1.31,1.81,slate,9);
    pole(0,.72,0,.74,.68,.22,cream,8);
    pole(0,.89,0,.52,.43,1.57,0x654649,8);
    pole(0,2.38,0,.61,.45,.24,gold,8);
    pole(0,2.57,0,.105,.069,h-2.34,ink,8);
    pole(0,h+.23,0,.155,0,.39,gold,6);
    const post=batch();
    const white=0xfffbef;
    const mark=(x,y,z)=>[x*s,h+(y-.5)*s,z];
    for(let j=0;j<32;j++){
      const u=1.5*j/32,v=1.5*(j+1)/32;
      quad(mark(u,.5,0),mark(v,.5,0),mark(v,-.5,0),mark(u,-.5,0),0xdf0c26)
    }
    const outer=Math.acos(.21125/.25),inner=Math.acos((.21125-.0625)/.2);
    for(const d of [-.022,.022]){
      let A,B;
      for(let i=0;i<=32;i++){
        const u=outer+(TAU-2*outer)*i/32,v=inner+(TAU-2*inner)*i/32;
        const a=mark(.5+.25*cos(u),.25*sin(u),d),b=mark(.5625+.2*cos(v),.2*sin(v),d);
        if(i)quad(A,B,b,a,white);
        A=a;B=b
      }
      const star=i=>{const u=PI+i*PI/5,r=i%2?.048:.125;return mark(.834+r*cos(u),r*sin(u),d)};
      for(let j=0;j<10;j++)tri(mark(.834,0,d),star(j),star(j+1),white)
    }
    const m=batch(false);m.position.set(x,0,z);m.rotation.y=a+PI;m.frustumCulled=false;
    const p=m.geometry.attributes.position;
    flags.push({p,base:p.array.slice(),a,s,x,z,m,post})
  }
  flag(-2.25,19.8,7.56,2.14);
  flag(2.29,20.6,6.8,2);
  flag(.69,20.3,7.54,2.18);
  flag(-.81,19.7,6.99,2.05);

  // Double-ended passenger ferries with long glazed saloons, black
  // waterlines, brass funnels and white bow waves.
  function ferry(){
    frame();
    for(const side of [-1,1]){
      quad([-4.83,0,side*1.32],[4.83,0,side*1.32],[5.5,.84,side*1.48],[-5.5,.84,side*1.48],ink);
      for(const d of [-1,1]){
        quad([d*4.83,0,side*1.32],[d*5.5,.84,side*1.48],[d*7.27,1.12,0],[d*6.4,0,0],slate);
        tri([d*5.5,.84,side*1.48],[d*7.27,1.12,0],[d*5.5,.84,0],cream);
        tri([d*6.8,.025,0],[d*4.23,.025,side*2.01],[d*5.3,.085,side*1.46],0xfff4cb)
      }
      for(let j=0;j<11;j++){
        windowPane(j*.78-3.9,1.22,1.323*side,.52,.42,slate);
        windowPane(j*.78-3.9,2.1,1.13*side,.57,.49,pick([ink,slate,slate,0xcd8349]))
      }
    }
    box(0,.92,0,11.25,.29,2.93,cream);
    box(0,1.49,0,9.63,.89,2.59,0xffedd5);
    box(0,1.91,0,10.48,.18,2.96,0xe19945);
    box(0,2.3,0,9.2,.82,2.21,0xffeace);
    box(0,2.8,0,9.71,.22,2.73,0xffeee2);
    box(-2.8,3.2,0,2.35,.73,1.94,cream);
    box(-2.8,3.37,0,2.16,.32,2.01,slate);
    box(-2.8,3.65,0,2.64,.14,2.23,ink);
    pole(.58,2.86,0,.51,.46,1.74,0xffa833,10);
    pole(.58,4.31,0,.48,.48,.43,ink,10);
    for(const x of [-3.74,3.44]){
      pole(x,2.8,0,.079,.038,2.87,ink,5);
      box(x,4.83,0,.096,.089,1.64,ink)
    }
    return batch()
  }
  const north=ferry(),south=ferry();
  const gulls=[];
  for(let i=0;i<7;i++){
    for(const d of [-1,1]){
      tri([0,0,-.165],[0,0,.205],[.45*d,.19,.04],0xffeed6);
      tri([.45*d,.19,.04],[.16*d,.064,.135],[.82*d,.099,.24],ink)
    }
    const bird=batch(false);
    gulls.push({bird,a:rand(0,TAU),r:rand(22,39),y:rand(4.8,10.4)})
  }
  return function traffic(t,dt,camera){
    glints.position.set(.27*sin(1.32*t),.013*cos(t*1.37),.28*cos(t*1.24));
    for(const {p,base,a,s,x,z,m,post} of flags){
      m.visible=post.visible=!camera||(camera.position.x-x)**2+(camera.position.z-z)**2>3**2;
      for(let j=0;j<base.length;j+=3){
        const u=base[j]/s,v=t*3.07+2*a-u*5.75;
        p.array[j+1]=base[j+1]+s*u*(.029*sin(v)-.054);
        p.array[j+2]=base[j+2]+s*u*.094*sin(v+.48*sin(.83*t))
      }
      p.needsUpdate=true
    }
    // The far channel has room to turn. The narrower quay ferry reverses
    // between stops to keep both bows clear of the mosque and towers.
    const u=t*.043+.6,x=-14.1*sin(t*.049-.95);
    north.position.set(17.8*sin(u),sea+.046*sin(1.73*t),-31.2+3.1*cos(u));
    north.rotation.y=Math.atan2(-3.1*sin(u),-17.8*cos(u));
    north.rotation.z=.008*sin(1.91*t);
    south.position.set(x,sea+.046*cos(1.69*t),26.2-.09*x);
    south.rotation.y=Math.atan(.09);
    south.rotation.z=.008*cos(1.85*t);
    for(const {bird,a,r,y} of gulls){
      const u=a+t*.096;
      bird.position.set(r*sin(u),y+.84*sin(t*.72+a),r*cos(u));
      bird.rotation.set(.07,u-PI/2,.16+.21*cos(t+a))
    }
  }
}
