// Each location has a seeded generator independent of combat and other arenas.
function stageKit(scene,index){
  const T = THREE, {PI, sin, cos, sqrt, abs, min, max, floor, pow} = Math, TAU = PI*2;
  let seed = 1070325 + 527*(index>=0?index:99);
  const rnd = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const rand = (a,b) => a + (b-a)*rnd(), pick = a => a[floor(rnd()*a.length)];
  const clamp = t => min(1,max(0,t));
  const col = hex => new T.Color(hex);
  const blend = (a,b,t) => col(a).lerp(col(b),clamp(t));
  const shade = (c,f) => col(c).multiplyScalar(f);
  // Batch the handcrafted silhouettes by layer. The meshes have directional
  // color baked into their vertices, so the full terrain needs few draw calls.
  let pos=[], rgb=[], baseX=0, baseZ=0, rightX=1, rightZ=0;
  const frame = (x=0,z=0,a=0) => {baseX=x; baseZ=z; rightX=cos(a); rightZ=-sin(a)};
  function vertex(p,c){
    pos.push(baseX+p[0]*rightX-p[2]*rightZ,p[1],baseZ+p[0]*rightZ+p[2]*rightX);
    if(typeof c==='number') c=col(c);
    rgb.push(c.r,c.g,c.b);
  }
  function tri(a,b,c,A,B=A,C=A){
    vertex(a,A); vertex(b,B); vertex(c,C);
  }
  function quad(a,b,c,d,A,B=A,C=A,D=A){
    tri(a,b,d,A,B,D); tri(b,c,d,B,C,D);
  }
  function batch(fog=true){
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog}));
    scene.add(m); pos=[]; rgb=[]; frame();
    return m;
  }
  const point = (r,a,y) => [r*sin(a),y,r*cos(a)];
  function box(x,y,z,w,h,d,c){
    let a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2];
    let p=[x+w/2,y-h/2,z+d/2],q=[x-w/2,y-h/2,z+d/2];
    const up=([x,y,z])=>[x,y+h,z],A=up(a),B=up(b),P=up(p),Q=up(q);
    const face=shade(c,1+.16*rightX), edge=shade(c,1+.37*rightZ);
    quad(p,q,Q,P,face); quad(a,b,B,A,shade(c,.68));quad(a,q,Q,A,edge);
    quad(b,p,P,B,shade(c,.56));quad(A,B,P,Q,shade(c,1.43));quad(a,b,p,q,shade(c,.42));
  }
  function pole(x,y,z,r1,r2,h,c,sides=8){
    let low,high;
    for(let i=0;i<=sides;i++){
      let s=sin(TAU*i/sides),d=cos(TAU*i/sides);
      const p=[x+s*r1,y,z+d*r1],q=[x+s*r2,y+h,z+d*r2];
      if(i){
        const color=shade(c,.84+.46*(rightX*d-s*rightZ));
        if(r2)quad(low,p,q,high,color);
        else tri(low,p,q,color);
        if(r2)tri(high,q,[x,y+h,z],shade(c,1.32));
      }
      low=p;high=q;
    }
  }
  // Flickering fire at [x,y,z,scale] in world coordinates. Call it after batching the solid scenery.
  function flames(spots){
    for(const [x,y,z,s=1] of spots){
      frame(x,z);
      for(const [w,h,c] of [[.26,.95,0xff7a2a],[.17,.62,0xffd070]]){
        tri([-w*s,y,0],[w*s,y,0],[0,y+h*s,0],c,c,0xffe9a0);
        tri([0,y,-w*s],[0,y,w*s],[0,y+h*s,0],c,c,0xffe9a0)
      }
    }
    const fire=batch(false),at=fire.geometry.attributes.position,rest=at.array.slice();
    at.setUsage(T.DynamicDrawUsage);
    return time=>{
      for(let i=2;i<at.count;i+=3){
        const f=floor(i/12),low=rest[i*3-2];
        at.setXYZ(i,rest[i*3]+.07*sin(time*11+f*2.3),low+(rest[i*3+1]-low)*(.82+.24*sin(time*8.3+f*1.9+i)),rest[i*3+2]+.07*cos(time*9+f))
      }
      at.needsUpdate=true
    }
  }
  return {T,scene,frame,box,pole,tri,quad,shade,blend,batch,flames,rand,rnd,pick,point,PI,TAU,sin,cos,abs,min,max,sqrt,pow,floor};
}

// Sky colors are sRGB bytes shared with the CPU renderer.
const skies=[
  {low:0xffd99f,mid:0xf58b64,high:0x50598a,top:0x172949,haze:0xf9b889,sun:0xfff8c8,light:0xffc587,fill:0xbed7ef},
  {low:0xffcad1,mid:0x988ccb,high:0x42539a,top:0x122343,haze:0xb6c2e0,sun:0xf2f5ff,light:0xffbfaa,fill:0xaacfff},
  {low:0xffdc8b,mid:0xf19650,high:0x9d4952,top:0x352342,haze:0xffb274,sun:0xffefae,light:0xffaf57,fill:0xf5c5b0},
  {low:0xf1e9bd,mid:0x9acac0,high:0x468da0,top:0x114363,haze:0xabcec7,sun:0xfffacf,light:0xffe693,fill:0xc5f3df},
  {low:0xffdeda,mid:0xfca9ab,high:0x947bb3,top:0x423e7d,haze:0xf3c3c9,sun:0xfff4ce,light:0xffcca0,fill:0xe1cbf7},
  {low:0xffe2b0,mid:0xf9a98a,high:0x7f8fc4,top:0x2c4a86,haze:0xf6c9a6,sun:0xfff6d2,light:0xffc890,fill:0xcfdcf5},
  {low:0xf7c98a,mid:0xdc8a52,high:0x8a4a4e,top:0x2e1f3d,haze:0xe2a66c,sun:0xffe2a0,light:0xffb060,fill:0xe9c3a0},
  {low:0x3b6f7a,mid:0x1d3f63,high:0x101f47,top:0x060b22,haze:0x27445c,sun:0xe8f1ff,light:0x9fd0ff,fill:0x6fa3c9},
  {low:0x4a3a6e,mid:0x2a2456,high:0x14143a,top:0x07081c,haze:0x3a2f5e,sun:0xcfd6ff,light:0xff6fb0,fill:0x5fd0ff},
  {low:0xf3ead2,mid:0xc3d3d0,high:0x7f9fb4,top:0x3f6585,haze:0xbccdca,sun:0xfff6da,light:0xffe2ae,fill:0xcfe6e2},
  {low:0xe6f3f3,mid:0xa6d3ed,high:0x559fdb,top:0x2465b0,haze:0xc3dde6,sun:0xfffbe6,light:0xffe9c0,fill:0xd5e9ff}
];
const skyRGB=n=>[n>>16,(n>>8)&255,n&255];
function paintSky(k,index,detailed=false){
  const {T,scene,TAU,PI,sin,cos,blend,point,quad,batch,rnd,rand}=k,s=skies[index];
  const sun=new T.Vector3(-.298,.181,-.937).normalize();
  const hemi=new T.HemisphereLight(0xfff5eb,s.fill,1.72);
  const rim=new T.DirectionalLight(s.light,2.3),fill=new T.DirectionalLight(s.fill,.87);
  rim.position.copy(sun).setY(.59).multiplyScalar(20);fill.position.set(5,10,7);
  scene.add(hemi,rim,fill);
  const uniforms={sun:{value:sun}};
  if(detailed){
    uniforms.field={value:skyField(stageKit(scene,index))};
    uniforms.wind={value:0}
  }
  for(const name of ['low','mid','high','top','disc'])uniforms[name]={value:new T.Vector3(...skyRGB(name==='disc'?s.sun:s[name])).divideScalar(255)};
  const sky=new T.Mesh(new T.SphereGeometry(240,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,uniforms,
    vertexShader:`varying vec3 skyDir;
      void main(){skyDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 skyDir;
      uniform vec3 low,mid,high,top,disc,sun;
      ${detailed?'uniform sampler2D field; uniform float wind;':''}
      void main(){
        vec3 d=normalize(skyDir); float h=d.y, l=distance(d,sun);
        vec3 c=mix(low,mid,smoothstep(.0,.19,h));
        c=mix(c,high,smoothstep(.14,.48,h));c=mix(c,top,smoothstep(.38,.82,h));
        c=mix(c,disc,exp(-5.*l)*.77);c=mix(c,disc,1.-smoothstep(.059,.061,l));
        ${detailed?`
        vec2 uv=d.xz*.139/(max(0.,h)+.083)+vec2(wind*.0024,0.);
        float density=texture2D(field,uv).r+.21*texture2D(field,uv*3.8).r;
        float cloud=smoothstep(.50,.83,density)*smoothstep(.015,.14,h);
        vec3 rim=mix(mid,low,.75)+disc*.26*exp(-2.5*l);
        c=mix(c,mix(rim,high,smoothstep(.56,1.,density)*.84),cloud*.58);`:''}
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
  // Tapered clouds, lit underneath. Keep the distant landscape below the landmarks.
  for(let n=0;n<40;n++){
    const a=rand(0,TAU),height=rand(.115,.48),span=rand(.09,.54),depth=rand(.003,.021);
    let p,q;
    for(let j=0;j<=15;j++){
      const t=j/15,b=a+span*t,w=depth*sin(PI*t),y=height-.016*t;
      const u=point(176,b,176*(y-w)),v=point(176,b,176*(y+w*(.7+rnd())));
      if(j&&!detailed)quad(p,u,v,q,blend(s.low,s.high,.23+height*.83));
      p=u;q=v
    }
  }
  for(let j=0;j<2;j++){
    const r=140-28*j;
    let p,q;
    for(let i=0;i<=168;i++){
      const a=TAU*i/168,scale=[.08,.035,.03,.11,.06,.05,.025,.03,.02,.02,.02][index]??.02;
      const y=scale*(1.1+.4*cos(a*7)+.21*sin(a*21)+.19*rnd())-.023*j;
      const u=point(r,a,r*y),v=point(r,a,-12);
      const color=blend(s.haze,s.high,.26+.15*j+.06*sin(a*16));
      if(i)quad(p,u,v,q,color,color,s.low,s.haze);
      p=u;q=v
    }
  }
  batch(false);
  return sky
}

function terrace(k,index,lite=false,soft=false){
  const {T,scene,rand,pick,PI,TAU,sin,cos,frame,box,pole,batch}=k;
  const N=1536,size=lite?768:N,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d'),wood=index===2||index===4||index===7;
  c.scale(size/N,size/N);
  const [stone,grout,ink,metal]=[
    ['#a88167','#71504a','#194756','#ffda8b'],
    ['#91a4c1','#617899','#304677','#fffadf'],
    ['#a3613a','#562f28','#4d2622','#ffd686'],
    ['#698880','#455c60','#133b3d','#ffe5a0'],
    ['#a86b66','#593341','#641f38','#ffe4cd'],
    ['#d9b995','#9a7458','#6b3b2e','#fff0c2'],
    ['#d2a468','#8a6238','#1f4a55','#ffd76a'],
    ['#6f5a4c','#33282a','#1c3044','#bfe9d8'],
    ['#5c6274','#343849','#16182c','#ff5fa8'],
    ['#a89c86','#6b6353','#5a2a24','#f0d08a'],
    ['#6d747c','#5a6068','#1b2f8f','#f7f5ee']
  ][index]??['#37323d','#17141b','#0c0a10','#ff8a3a'];
  c.fillStyle=grout;c.fillRect(0,0,N,N);
  const h=N/(wood?47:index===1?32:24);
  // The school yard is asphalt.
  if(index===10){c.fillStyle=stone;c.fillRect(0,0,N,N)}
  else for(let row=0;row*h<N;row++){
    const y=row*h;
    for(let x=rand(-220,0);x<N;){
      const w=wood?rand(267,502):Math.round(rand(1.2,2.45)*h);
      c.fillStyle=stone;c.fillRect(x+.7,y+.65,w-1.5,h-1.3);
      c.fillStyle=pick(['#fff4ce11','#100e280b','#fffef617','#400d2309']);
      c.fillRect(x+1,y+1,w-2,h-2);
      c.fillStyle='#fff3db5e';c.fillRect(x+1,y+1,w-2,1);c.fillRect(x+1,y+1,1,h-2);
      c.fillStyle='#20152736';c.fillRect(x+1,y+h-2,w-1,1.4);
      for(let j=0;j<(wood?16:8);j++){
        c.strokeStyle=pick(['#ffecbd23','#120d2521']);c.lineWidth=rand(.6,1.65);
        const xx=x+rand(1,w*.5),yy=y+rand(3,h-3);
        c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+.22*w,yy+rand(-5,5),xx+rand(.1,.46)*w,yy+rand(-2,2));c.stroke()
      }
      if(wood){c.fillStyle='#35252e80';for(let u of [x+6,x+w-6])for(let v of [y+5,y+h-5])c.fillRect(u,v,2.4,2.4)}
      x+=w
    }
  }
  if(index===1){
    for(let i=0;i<90;i++){
      const r=rand(60,270),x=rand(0,N),y=rand(0,N),g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#eef7ff52');g.addColorStop(1,'#eef7ff00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
    }
  }
  c.save();c.translate(N/2,N/2);c.scale(N/28.6,N/28.6);
  function ring(radius,width,color){
    c.beginPath();c.arc(0,0,radius,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  function repeat(n,draw){c.save();for(let j=0;j<n;j++){draw(j);c.rotate(TAU/n)}c.restore()}
  function lines(p,w=.035,color=metal){
    c.beginPath();for(const pt of p)c.lineTo(...pt);
    c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  c.globalAlpha=.73;ring(13.83,.62,ink);ring(13.48,.042,metal);ring(14.15,.05,metal);
  repeat(96,i=>{
    const w=i%4===0?.3:.14;
    lines([[-w,13.83],[0,13.83-w],[w,13.83],[0,13.83+w],[-w,13.83]],.033);
    if(i%4===0){c.fillStyle=metal;c.fillRect(-.08,13.75,.16,.16)}
  });
  if(index===10){
    // A basketball court. The hoops stand past both ends.
    c.save();c.beginPath();c.arc(0,0,13.1,0,TAU);c.clip();c.globalAlpha=.8;
    c.fillStyle='#b4573c';c.fillRect(-14,-7,28,14);c.fillStyle='#2f62a8';
    for(const e of [-1,1])c.fillRect(e>0?7.4:-13.2,-2.4,5.8,4.8);
    c.strokeStyle=metal;c.lineWidth=.11;c.strokeRect(-12.9,-7,25.8,14);lines([[0,-7],[0,7]],.11);
    for(const e of [-1,1]){
      c.strokeRect(e>0?7.4:-13.2,-2.4,5.8,4.8);
      c.beginPath();c.arc(e*7.4,0,1.8,0,TAU);c.stroke();
      c.beginPath();c.arc(e*12.2,0,6.5,e>0?PI/2:-PI/2,e>0?PI*1.5:PI/2);c.stroke()
    }
    c.restore()
  }
  c.globalAlpha=index===10?.9:.47;c.fillStyle=ink;c.beginPath();c.arc(0,0,2.54,0,TAU);c.fill();
  ring(2.65,.055,ink);ring(2.4,.045,metal);ring(2.76,.027,metal);
  c.globalAlpha=.64;
  if(index===0){
    repeat(8,()=>{lines([[0,-.36],[-.62,-1.45],[0,-2.25],[.62,-1.45],[0,-.36]],.064);
      lines([[-.68,-1.74],[0,-1.29],[.68,-1.74]],.04);
      lines([[0,-1.58],[-.15,-1.87],[0,-2.08],[.15,-1.87],[0,-1.58]])});
    ring(.34,.06,metal)
  }else if(index===1){
    repeat(6,()=>{lines([[0,0],[0,-2.2]],.085);
      for(const y of [-.55,-1.22,-1.67])lines([[-.46,y-.38],[0,y],[.46,y-.38]],.076);
      lines([[0,-1.04],[.88,-.52]],.04)})
  }else if(index===2){
    repeat(5,()=>{c.beginPath();c.moveTo(0,0);c.lineTo(-.57,-.79);c.lineTo(0,-2.11);c.lineTo(.57,-.79);c.fillStyle=metal;c.fill();
      c.beginPath();c.arc(0,-2.07,.15,0,TAU);c.fill();lines([[0,-1.95],[0,-.14]],.055,ink)});
    ring(1.66,.08,metal);ring(.48,.08,ink)
  }else if(index===3){
    repeat(4,()=>{lines([[-.94,-.94],[-.94,-1.88],[.91,-1.88],[.91,-1.24],[-.53,-1.24],[-.53,-1.54],[.56,-1.54]],.12);
      lines([[0,-.46],[-.46,-.46],[-.46,-.89],[.89,-.89],[.89,.1]],.105)});
    ring(.28,.1,metal)
  }else if(index===4){
    repeat(5,()=>{c.beginPath();c.moveTo(0,-.22);c.bezierCurveTo(-1.27,-1,-.53,-1.94,-.19,-2.14);
      c.lineTo(0,-1.86);c.lineTo(.19,-2.14);c.bezierCurveTo(.53,-1.94,1.27,-1,0,-.22);c.fillStyle=metal;c.fill()});
    ring(.33,.11,ink)
  }else if(index===5){
    // Kilim star.
    repeat(8,()=>{lines([[0,-.5],[-.42,-1.2],[0,-2.2],[.42,-1.2],[0,-.5]],.07);
      c.beginPath();c.moveTo(0,-1.5);c.lineTo(-.2,-1.2);c.lineTo(0,-.9);c.lineTo(.2,-1.2);c.fillStyle=metal;c.fill()});
    ring(.4,.09,metal);ring(1.75,.04,ink)
  }else if(index===6){
    // Sun disc with lotus petals.
    repeat(16,i=>{c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(-.3,-1.6,0,i%2?-1.9:-2.25);c.quadraticCurveTo(.3,-1.6,0,-1);
      c.fillStyle=i%2?ink:metal;c.fill()});
    c.beginPath();c.arc(0,0,.8,0,TAU);c.fillStyle=metal;c.fill();ring(.95,.06,ink)
  }else if(index===7){
    // Rune compass.
    repeat(8,i=>{lines([[0,-.3],[0,-2.2]],.07);
      if(i%2)lines([[-.3,-1.5],[0,-1.8],[.3,-1.5]],.06);
      else{lines([[-.32,-2.2],[.32,-2.2]],.06);lines([[-.25,-1.3],[.25,-1.3]],.06);lines([[-.25,-1.6],[.25,-1.6]],.06)}});
    ring(.3,.08,metal)
  }else if(index===9){
    // Interlaced circles, as on a Byzantine marble floor.
    repeat(8,i=>{c.beginPath();c.arc(0,-1.58,.52,0,TAU);c.lineWidth=.09;c.strokeStyle=metal;c.stroke();
      c.beginPath();c.arc(0,-1.58,.27,0,TAU);c.fillStyle=i%2?metal:'#2f5470';c.fill()});
    c.beginPath();c.arc(0,0,.86,0,TAU);c.fillStyle=ink;c.fill();ring(.95,.1,metal);
    repeat(8,()=>{c.beginPath();c.moveTo(0,-.16);c.quadraticCurveTo(-.24,-.46,0,-.76);c.quadraticCurveTo(.24,-.46,0,-.16);c.fillStyle=metal;c.fill()})
  }else if(index===10){
    // An Erlenmeyer flask inside an atom.
    repeat(3,()=>{c.beginPath();for(let j=0;j<=40;j++)c.lineTo(.78*sin(TAU*j/40),2.12*cos(TAU*j/40));c.lineWidth=.07;c.strokeStyle='#7fb2ff';c.stroke()});
    c.fillStyle=ink;c.beginPath();for(const p of [[-.3,-1],[-.3,-.3],[-.95,.8],[.95,.8],[.3,-.3],[.3,-1]])c.lineTo(...p);c.fill();
    lines([[-.26,-1],[-.26,-.3],[-.92,.8],[.92,.8],[.26,-.3],[.26,-1]],.13);lines([[-.45,-1.04],[.45,-1.04]],.13);
    c.fillStyle='#ffd23f';c.beginPath();for(const p of [[-.52,.25],[-.78,.7],[.78,.7],[.52,.25]])c.lineTo(...p);c.fill()
  }else if(index==='forge'){
    // The seal of the smiths: blades around an eye
    repeat(12,i=>{c.beginPath();c.moveTo(-.13,-.7);c.lineTo(0,i%2?-1.7:-2.28);c.lineTo(.13,-.7);c.lineTo(0,-.55);c.fillStyle=metal;c.fill()});
    ring(.42,.07,metal);c.beginPath();c.ellipse(0,0,.1,.3,0,0,TAU);c.fillStyle=metal;c.fill()
  }else{
    // Helipad.
    ring(2.1,.16,metal);
    for(const x of [-.75,.75])lines([[x,-1.15],[x,1.15]],.3,'#f4f6ff');
    lines([[-.75,0],[.75,0]],.3,'#f4f6ff')
  }
  c.restore();
  for(let j=0;j<(lite?3600:13000);j++){
    c.fillStyle=pick(['#fde6b924','#28152821']);c.fillRect(rand(0,N),rand(0,N),rand(1,wood?32:5),rand(.5,2))
  }
  const glow=c.createLinearGradient(0,0,N*.38,N);
  glow.addColorStop(0,index===1||index===7?'#f3eaff8a':index===8?'#ff6fd05c':'#ffd67b80');glow.addColorStop(.55,'#fcdfb409');glow.addColorStop(1,'#14203874');
  c.fillStyle=glow;c.fillRect(0,0,N,N);
  if(index!=='forge')ageFloor(c,k,index,wood,lite);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=lite?2:8;
  const deck=new T.Mesh(new T.CircleGeometry(14.3,120),floorSurface(T,texture,index,lite||soft));
  deck.name='Arena floor';
  deck.rotation.x=-PI/2;scene.add(deck);
  for(let i=0;i<84;i++){
    const a=TAU*i/84;frame(14.49*sin(a),14.49*cos(a),a);
    box(0,-.164,0,1.1,.32,.49,grout);box(0,-.34,0,1.11,.08,.55,ink);
    box(.48,-.08,0,.044,.16,.53,metal)
  }
  frame();pole(0,-5,0,13,14.47,4.61,grout,84);batch()
}

function drifting(k,index){
  const {T,rand,pick,tri,batch,cos,sin}=k;
  const colors=[[0xfce49f,0xf79e42],[0xffffff,0xd4e9ff],[0xffb248,0xe98c51],[0xffca56,0xffef98],[0xffc8d6,0xff94b5,0xffe6ec],
    [0xffe9b8,0xf7c48a],[0xf0c98a,0xd9a05c,0xffe0a8],[0xffffff,0xcfe8ff],[0xff8fd0,0x8fe6ff],[0xffffff,0xe6efe4,0xc9d79a],[0xf0c23a,0xd98a3a,0x9fb84a]][index]??[0x8a7672,0x5c4c4c];
  const specks=Array.from({length:[49,243,72,68,151,40,260,170,24,60,44][index]??60},()=>{
    const r=rand(.45,1.26)*([.033,.044,.039,.049,.089,.03,.036,.04,.03,.034,.05][index]??.02),c=pick(colors);
    tri([-r,0,0],[0,0,r*.5],[r,0,0],c);tri([-r,0,0],[0,0,-r*.56],[r,0,0],c);
    return {x:rand(0,36),z:rand(-18,18),y:rand(0,12),phase:rand(0,7),speed:rand(.7,1.54)}
  });
  const mesh=batch(),attr=mesh.geometry.attributes.position,base=attr.array.slice();
  mesh.frustumCulled=false;attr.setUsage(T.DynamicDrawUsage);
  return time=>{
    let i=0;
    for(const l of specks){
      const t=time*l.speed+l.phase,u=sin(t),v=cos(t);
      const x=(l.x+time*l.speed*([.68,.68,3,.68,.68,.4,4.2,1.1,.5,.8,1.4][index]??.3))%36-18+.63*u;
      const y=12-(l.y+time*l.speed*([.65,1.35,.65,.65,.65,.2,.3,1.2,.4,.35,.5][index]??.3))%12;
      for(let j=0;j<6;j++,i+=3){
        const a=base[i],b=base[i+2];
        attr.array[i]=x+a*u;attr.array[i+1]=y+(a*v+b)*sin(t*1.6);
        attr.array[i+2]=l.z+(a*v+b)*cos(t*1.6)+.4*v
      }
    }
    attr.needsUpdate=true
  }
}
// Later scene modules add themselves here by venue ID, so tools can load this file without them.
const sceneries=[];
// One live environment at a time, including the setup screen. Fighter meshes and
// combat FX remain owned by makeWorld and survive a venue change.
function arenaManager(scene,soft=false){
  let current=-1,group,sky,weather,animate,audience,light;
  function select(index){
    const lite=index!=='forge'&&lightScenery(soft);
    if(current===index&&lite===light)return;
    if(group){
      scene.remove(group);
      const resources=new Set();
      if(sky.material.uniforms.field)resources.add(sky.material.uniforms.field.value);
      group.traverse(o=>{
        if(o.geometry&&!o.isSprite)resources.add(o.geometry);
        if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
      });
      for(const item of resources)item.dispose()
    }
    current=index;light=lite;
    group=new THREE.Group();scene.add(group);
    const k=stageKit(group,index);
    scene.background=new THREE.Color(skies[index].low);
    scene.fog=new THREE.FogExp2(skies[index].haze,[.0078,.0078,.0078,.0105,.0078,.0066,.0112,.0062,.0085,.0068,.0052][index]??.012);
    scene.userData.sky=skies[index];
    const detailed=!soft&&!lite&&index!=='forge';
    sky=paintSky(k,index,detailed);
    animate=(sceneries[index]||[bosphorusScenery,winterScenery,frontierScenery,dragonScenery,sakuraScenery][index])(k);
    audience=null;
    if(index!=='forge'){
      detailLandmarks(stageKit(group,index),index,lite);
      audience=buildCrowd(stageKit(group,index),index,lite);
      finishArchitecture(group,index,lite||soft)
      const water=group.getObjectByName('Reflecting water');
      if(detailed&&water)waterLight(water,sky)
    }
    terrace(k,index,lite,soft);weather=drifting(k,index)
  }
  function render(time,dt,camera,state,viewers=0,reduced=false){
    sky.position.copy(camera.position);
    if(sky.material.uniforms.wind)sky.material.uniforms.wind.value=time;
    animate?.(time,dt,camera);weather(time);
    audience?.(time,camera,state,Number.isInteger(viewers)&&viewers>=0&&viewers<=32?viewers:0,reduced)
  }
  return {select,render}
}
