/* The pass at sunset. All scenery is local, generated once, and seeded. */
function buildArena(scene) {
  const T = THREE, {PI, sin, cos, sqrt, abs, min, max, floor, pow} = Math, TAU = PI*2;
  let seed = 1070325;
  const rnd = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
  const rand = (a,b) => a + (b-a)*rnd(), pick = a => a[floor(rnd()*a.length)];
  const clamp = t => min(1,max(0,t)), mix = (a,b,t) => a+(b-a)*t;
  const col = hex => new T.Color(hex);
  const blend = (a,b,t) => col(a).lerp(col(b),clamp(t));
  const shade = (c,f) => col(c).multiplyScalar(f);
  const sunDir = new T.Vector3(-.298,.181,-.937).normalize();
  scene.background = col(0xffc690);
  scene.fog = new T.FogExp2(0xf6b58e, .009);
  const skyLight = new T.HemisphereLight(0xffede2,0xa3b2d1,1.74);
  const rim = new T.DirectionalLight(0xffc57a,2.45);
  rim.position.copy(sunDir).setY(.59).normalize().multiplyScalar(20);
  const fill = new T.DirectionalLight(0xc7e6ff,.79);
  fill.position.set(5,10,7);
  scene.add(skyLight,rim,fill);

  // A painted sky, with a bright disc that keeps its shape as the camera moves.
  const sky = new T.Mesh(new T.SphereGeometry(225,48,22), new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{sun:{value:sunDir}},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform vec3 sun;
      void main(){
        vec3 d=normalize(direction);
        float h=d.y;
        float proximity=max(dot(d,sun),0.);
        float l=length(d-sun);
        vec3 bottom=vec3(1.,.77,.575);
        vec3 a=mix(vec3(.96,.554,.427), vec3(1.,.606,.302),proximity);
        vec3 b=mix(vec3(.384,.421,.576),vec3(.765,.378,.342),proximity*proximity);
        vec3 c=mix(bottom,a,smoothstep(.00,.175,h));
        c=mix(c,b,smoothstep(.145,.415,h));
        c=mix(c,vec3(.059,.145,.265),smoothstep(.345,.81,h));
        c=mix(vec3(.34,.536,.585),c,smoothstep(-.38,-.025,h));
        c+=vec3(.095,.118,.016)*exp(-5.*l);
        c=mix(c,vec3(1.,.87,.514),.85*exp(-10.*max(0.,l-.061)));
        c=mix(c,vec3(1.,.984,.813),1.-smoothstep(.059,.061,l));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.renderOrder=-100; sky.frustumCulled=false; scene.add(sky);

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
  // Floating horizontal banks of cloud with narrow underlit rims.
  for(let n=0;n<42;n++){
    const a=rand(0,TAU), h=rand(.07,.35), r=179;
    const glow=clamp(-sin(a)*.298-cos(a)*.937);
    const base=blend(blend(0xf68e6d,0xbf6877,(h-.11)*4),0xffc66d,glow*.82);
    const top=blend(base,0x60385c,(h-.085)*2-.04);
    const span=rand(.11,.44), size=rand(.003,.018);
    const phase=rnd()*TAU;
    for(let l=0;l<2;l++){
      let p,q,v;
      for(let k=0;k<=18;k++){
        const u=k/18,b=a+(u-.5)*span+l*.07;
        const depth=sin(PI*u)*size*(l?.24:1);
        const low=h-depth*(.2+.19*sin(13*u+phase))-.025*u-l*.017;
        const high=low+depth*(1+.43*sin(18*u+phase)+.38*rnd());
        const p2=point(r,b,low*r),q2=point(r,b,high*r),v2=point(r,b,(low+.15*depth)*r);
        if(k) {
          quad(p,v,v2,p2,base);
          quad(v,q,q2,v2,base,top,top,base);
        }
        p=p2;q=q2;v=v2;
      }
    }
  }
  batch(false);
  // Successive crags have a varied skyline, warm rims and cool valley haze.
  const heights = [.092,.151,.17,.207,.114,.224,.304,.24,.126,.224,.097,.165,
                   .071,.152,.083,.042,.083,.187,.104,.199,.274,.087,.156,.224];
  for(let layer=0;layer<4;layer++){
    const R=[147,115,85,56][layer], sections=288;
    const dark=[0xbb7576,0x965f70,0x575676,0x223f57][layer];
    const light=[0xf4ab7c,0xe59372,0xb67170,0x657888][layer];
    const haze=[0xffc190,0xf5bc93,0xcc9c91,0x939299][layer];
    const foot=[0xdea790,0xb1a1a1,0x7294a2,0x5e8895][layer];
    const ridges=Array.from({length:48},()=>rand(-.03,.034));
    let prev, prevH, start, firstH;
    for(let k=0;k<=sections;k++){
      const a=k*TAU/sections,t=k/12;
      const H=mix(heights[floor(t)%24],heights[(floor(t)+1)%24],t%1);
      const rough=mix(ridges[floor(t*2)%48],ridges[(floor(t*2)+1)%48],t*2%1);
      const h=H*(1-layer*.13)+rough+rand(-.013,.013)-layer*.029+.022*cos(5*a+layer*4);
      const d=R*(1+.075*cos(11*a+1.87*layer)+rand(-.018,.018));
      const ring=[
        point(d,a,R*h), point(d*.946,a+rand(-.025,.025),R*(h*.64-.025)),
        point(d*.85,a-.02,R*(h*.25-.073)),point(d*.82,a,-R*.44)];
      const cur=k===sections ? start : ring;
      if(!k){start=ring;firstH=h;}
      if(prev){
        const facing=.43+.49*clamp((prevH-(k===sections ? firstH : h))*29+.48)*cos(a+.22);
        const tip=blend(dark,light,facing*.96+rand(-.05,.05));
        const mid=blend(tip,haze,.31), soft=blend(haze,foot,.42);
        quad(prev[0],cur[0],cur[1],prev[1],tip,tip,mid,mid);
        quad(prev[1],cur[1],cur[2],prev[2],mid,mid,soft,soft);
        quad(prev[2],cur[2],cur[3],prev[3],soft,soft,foot,foot);
      }
      prev=cur; prevH=h;
    }
  }
  batch(false);

  // The practice deck is painted directly onto a mipmapped wood surface.
  function deckTexture(){
    const N=2048, canvas=document.createElement('canvas');
    canvas.width=canvas.height=N;
    const q=canvas.getContext('2d');
    q.fillStyle='#3b2530';q.fillRect(0,0,N,N);
    const rows=48,b=N/rows;
    for(let j=0;j<rows;j++){
      let x=rand(-410,-28);
      const y=j*b;
      while(x<N){
        const w=rand(310,623);
        const tone=rand(0,1);
        const g=q.createLinearGradient(0,y,0,y+b);
        g.addColorStop(0,'rgb('+(163+tone*26)+','+(94+tone*25)+','+(65+tone*22)+')');
        g.addColorStop(1,'rgb('+(134+tone*29)+','+(70+tone*25)+','+(52+tone*24)+')');
        q.fillStyle=g;q.fillRect(x+1,y+.75,w-1.6,b-1.3);
        q.fillStyle='rgba(255,216,153,.3)';
        q.fillRect(x+1,y+.8,w-2,1.5);q.fillRect(x+2,y+1,1,b-2);
        const knot=x+w*rand(.15,.85),knotY=y+b*rand(.32,.68);
        q.save();q.beginPath();q.rect(x+1,y+1,w-2,b-2);q.clip();
        for(let m=0;m<48;m++){
          const h=y+rnd()*b, start=x+w*rand(-.25,.95),end=start+w*rand(.08,.72);
          q.strokeStyle=rnd()<.3 ? 'rgba(255,208,142,.132)' : 'rgba(52,21,24,.146)';
          q.lineWidth=rand(.38,1.8);
          q.beginPath();
          for(let s=start;s<=end;s+=8){
            const dx=(s-knot)/39,dy=(h-knotY)/11;
            q.lineTo(s,h+sin(s*.04+m)*.78+Math.sign(dy)*4.3*Math.exp(-dx*dx-dy*dy));
          }
          q.stroke();
        }
        q.restore();
        q.fillStyle='rgba(55,23,23,.43)';
        q.beginPath();q.ellipse(knot,knotY,rand(4,16),rand(1,3),0,0,TAU);q.fill();
        for(let u of [x+8,x+w-8]) for(let v of [y+7,y+b-7]){
          q.fillStyle='rgba(255,191,117,.4)';q.beginPath();q.arc(u,v+1,2.2,0,TAU);q.fill();
          q.fillStyle='#482e28';q.beginPath();q.arc(u,v,1.8,0,TAU);q.fill();
        }
        x+=w;
      }
    }
    const unit=N/28.6;
    q.save(); q.translate(N/2,N/2);q.scale(unit,unit);
    function ring(r,w,color,begin=0,end=TAU){
      q.strokeStyle=color;q.lineWidth=w;q.beginPath();q.arc(0,0,r,begin,end);q.stroke();
    }
    const gold='#ffdb89',umber='#50242a';
    q.globalAlpha=.49;
    ring(2.7,.21,umber);ring(2.84,.03,gold);ring(2.68,.05,gold);
    q.fillStyle=umber;
    q.beginPath();q.arc(0,0,2.44,0,TAU);q.fill();
    // Three curling droplets carved into a circular crest.
    q.fillStyle=gold;
    for(let i=0;i<3;i++){
      q.beginPath();q.moveTo(.1,-2.24);
      q.bezierCurveTo(1.65,-2.16,2.52,-.68,1.92,.61);
      q.bezierCurveTo(1.35,1.74,.04,.94,.45,-.04);
      q.bezierCurveTo(.71,-.68,1.45,-1.38,.1,-2.24);q.fill();q.rotate(TAU/3);
    }
    ring(2.365,.035,gold);ring(13.85,.36,umber);
    q.globalAlpha=.84;
    ring(13.97,.065,gold);ring(13.66,.04,gold);ring(13.51,.016,gold);
    for(let i=0;i<64;i++){
      q.save();q.rotate(TAU*i/64);q.translate(13.82,0);
      if(i%4===0){
        q.beginPath();q.moveTo(.1,0);q.lineTo(0,.31);q.lineTo(-.1,0);q.lineTo(0,-.31);q.fill();
      } else {q.fillRect(-.021,-.074,.042,.148);}
      q.restore();
    }
    q.restore();
    // Scuff the paint, lay in sunset reflections and cast shadows at the rim.
    for(let i=0;i<4200;i++){
      q.fillStyle=pick(['#ffe3af28','#743c372f','#43243935']);
      q.fillRect(rnd()*N,rnd()*N,rand(2,67),rand(.25,1.5));
    }
    q.save();
    q.translate(N*.5,N*.5);q.rotate(-.31);
    const glow=q.createLinearGradient(0,-N*.5,0,N*.49);
    glow.addColorStop(0,'rgba(255,218,141,.56)');
    glow.addColorStop(.49,'rgba(255,179,102,.15)');
    glow.addColorStop(1,'rgba(23,36,61,.26)');
    q.fillStyle=glow;q.fillRect(-N,-N,2*N,2*N);
    q.scale(.25,1.25);
    const refl=q.createRadialGradient(0,-N*.39,0,0,-N*.39,N*.62);
    refl.addColorStop(0,'#ffd68393');refl.addColorStop(1,'#ffb65d00');
    q.fillStyle=refl;q.fillRect(-N,-N,2*N,2*N);
    q.restore();
    const vignette=q.createRadialGradient(N/2,N/2,N*.28,N/2,N/2,N*.511);
    vignette.addColorStop(0,'#16244100');vignette.addColorStop(1,'#14234155');
    q.fillStyle=vignette;q.fillRect(0,0,N,N);
    for(let i=0;i<27;i++){
      const a=rand(0,TAU),x=(.5+.47*sin(a))*N,y=(.5+.47*cos(a))*N;
      const s=q.createRadialGradient(x,y,0,x,y,rand(91,370));
      s.addColorStop(0,'#101b3652');s.addColorStop(1,'#101b3600');q.fillStyle=s;q.fillRect(0,0,N,N);
    }
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
    return tex;
  }
  const deck=new T.Mesh(new T.CircleGeometry(14.3,144),new T.MeshBasicMaterial({map:deckTexture()}));
  deck.rotation.x=-PI/2;scene.add(deck);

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
  const ink=0x192336, black=0x151c29, red=0xcb4223, brass=0xe99b54, stone=0x445062;
  for(let i=0;i<72;i++){
    const a=TAU*i/72;
    frame(14.575*sin(a),14.575*cos(a),a);
    box(0,-.201,0,1.296,.324,.65,pick([0x574349,0x64474a,0x433944]));
    box(0,-.416,0,1.31,.16,.71,0x302731);
    box(.59,-.036,0,.054,.015,.63,brass);
    if(i%3===0)box(0,-1.72,0,.44,2.8,.44,ink);
  }
  frame(); pole(0,-14,0,10,14.7,13.4,0x23263a,72);
  batch();

  // Fractured cliffs with atmospheric fog painted down their sides.
  function rock(cx,y,cz,w,d,color,sides=13){
    let p,q,k,m,first;
    for(let i=0;i<=sides;i++){
      const a=TAU*i/sides,f=rand(.76,1.19),x=sin(a)*w,z=cos(a)*d;
      const pts=i===sides ? first : [
        [cx+x*f*.78,y+rand(-.35,.21),cz+z*f*.78],
        [cx+x*f,y-rand(.55,2.3),cz+z*f],
        [cx+x*(f+.065),y-rand(3.6,5.4),cz+z*(f+.065)],
        [cx+x*1.31,y-23,cz+z*1.31]
      ];
      const [P,Q,K,M]=pts;
      if(i){
        const c=shade(color,.83+.39*cos(a)*rightX+rand(-.21,.14));
        tri([cx,y,cz],p,P,shade(c,1.48));
        quad(p,q,Q,P,shade(c,1.22));
        const foot=blend(c,0x5b7986,.47);
        quad(q,k,K,Q,c,foot,foot,c);
        quad(k,m,M,K,foot,0x526f83,0x526f83,foot);
      } else first=pts;
      [p,q,k,m]=pts;
    }
  }
  // Flared, upturned tile roofs. Lower courses are wider and more curved.
  function roof(y,w,wall,c){
    const sample=(r,t,h)=>[t*r*w,y+(h+.154*pow(abs(t),3)*r*r)*w,r*w];
    for(let side=0;side<4;side++){
      const rot=([x,y,z])=>[[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][side];
      const tile=shade(c,[1,.71,.54,1.19][side]);
      for(let i=0;i<10;i++){
        const a=i/5-1,b=(i+1)/5-1;
        const A=rot(sample(1,a,0)),B=rot(sample(1,b,0));
        const C=rot(sample(.73,b,.082)),D=rot(sample(.73,a,.082));
        const E=rot(sample(wall,b,.225)),F=rot(sample(wall,a,.225));
        quad(A,B,C,D,shade(tile,1.46));quad(C,D,F,E,tile);
        quad(A,B,rot(sample(1,b,-.034)),rot(sample(1,a,-.034)),0x181d32);
        quad(rot(sample(1,a,-.034)),rot(sample(1,b,-.034)),rot(sample(.98,b,-.045)),rot(sample(.98,a,-.045)),0xc28254);
        tri(A,B,[0,y-w*.128,0],shade(tile,.61));
      }
    }
  }
  function shrine(a,r,h,s){
    frame(r*sin(a),r*cos(a),a+PI+.33);
    rock(0,h,0,s*7,s*7,0x222f49,22);
    box(0,h+.29*s,0,s*8.6,s*.65,s*8.6,0x343048);
    const levels=5;
    for(let i=0;i<levels;i++){
      const w=(5.98-i*.51)*s,y=h+(.55+i*2.76)*s,b=w*.55;
      box(0,y+s*.47,0,b*2,s*2.95,b*2,0x2f2538);
      box(0,y+s*.19,0,b*2.38,s*.24,b*2.38,ink);
      for(let k of [-1,1]){
        for(let j=-3;j<=3;j++){
          const lit=pick([0xdc7242,0xffcd76,0x8d4439,0xff994d]);
          box(j*b*.268,y+s*1.33,k*b,b*.18,s*1.17,.075,lit);
          box(k*b,y+s*1.33,j*b*.268,.075,s*1.17,b*.18,lit);
        }
        for(let j of [-1,1])box(j*b,y+s,k*b,.23,s*2.35,.23,0x942e22);
        box(0,y+s*1.25,k*b,b*2,.095,.1,ink);box(k*b,y+s*1.25,0,.1,.095,b*2,ink);
      }
      roof(y+2*s,w,i===levels-1?.06:.448,0x282b3e);
    }
    const tip=h+14.39*s;
    pole(0,tip,0,.19*s,.021*s,4.26*s,0x22243b);
    for(let i=0;i<7;i++)pole(0,tip+(.28+i*.33)*s,0,(.48-i*.041)*s,.09*s,.24*s,ink);
    pole(0,tip+2.84*s,0,.2*s,0,.43*s,brass);
  }
  shrine(2.19,62,-1.9,1.09);
  shrine(-2.5,66,-.8,1.04);
  shrine(-.71,53,-2.2,1.01);
  shrine(1.38,61,-4.6,1.27);
  batch();

  function pine(x,y,z,h,c){
    pole(x,y,z,h*.024,.012,h*.98,0x172439,5);
    const radial=h*rand(.13,.21);
    for(let i=0;i<4;i++){
      const w=radial*(1-i*.165);
      pole(x,y+h*(.23+i*.169),z,w,0,h*.318,shade(c,.82+i*.12),6);
    }
  }
  for(let k=0;k<34;k++){
    const a=k*TAU/34+rand(-.05,.05),r=rand(31,49);
    frame(r*sin(a),r*cos(a),a);
    const y=rand(-7,-.95),w=rand(3.2,8.1);
    rock(0,y,0,w,w,0x21374c);
    for(let i=0;i<8;i++)pine(rand(-w*.58,w*.58),y-.28,rand(-w*.4,w*.4),rand(2.7,8),pick([0x162f39,0x22394a,0x213c48]));
  }
  batch();

  function gate(a,R){
    frame(R*sin(a),R*cos(a),a+PI);
    rock(0,-.52,0,8.9,7,0x202a3c);
    box(0,-.49,0,11,.65,6.5,stone);
    box(0,-.325,4.9,7.3,.36,5.5,0x392f39);
    for(let i=0;i<12;i++){
      box(0,-.177,2.86+i*.428,7.41,.163,.41,0x774537);
      box(0,-.18,-3.4-i*.62,7.3,.26,.58,0x52464a);
    }
    for(let k of [-1,1]){
      box(3.396*k,.51,5,.136,.119,5.74,red);
      for(let i=0;i<4;i++)box(3.395*k,.21,2.49+i*1.64,.15,.999,.14,ink);
      const x=k*3.78;
      box(x,-.035,0,1.34,.33,1.44,0x2d343e);
      pole(x,.112,0,.787,.665,.39,stone,10);
      pole(x,.506,0,.556,.533,1.225,ink,12);
      pole(x,1.71,0,.526,.45,5.79,red,12);
      for(let y of [.61,1.71,5.63,6.38,7.15])pole(x,y,0,.566,.566,.106,y===1.71 ? brass : black,12);
      box(x,7.353,0,1.31,.26,1.233,ink);
      box(x,7.567,0,1.15,.23,1.11,red);
    }
    box(0,6.03,0,11.65,.496,.47,red);
    box(0,6.896,0,.53,1.414,.47,red);
    box(0,6.915,.295,1.05,1.76,.142,brass);
    box(0,6.915,.377,.91,1.61,.067,ink);
    for(let k=0;k<3;k++)box(0,6.62+k*.29,.419,[.36,.507,.213][k],.073,.015,brass);
    for(let k of [-1,1]){
      box(5.68*k,6.026,0,.34,.545,.52,ink);
      box(4.572*k,6.404,0,.223,.31,.43,0x9f2517);
    }
    const bend=(x,h,z)=>[x,h+.49*pow(x/7.08,4),z];
    for(let j=0;j<20;j++){
      const x1=(j-10)*.71,x2=x1+.71;
      quad(bend(x1,7.55,.46),bend(x2,7.55,.46),bend(x2,8.036,.46),bend(x1,8.036,.46),red);
      quad(bend(x1,8.036,.58),bend(x2,8.036,.58),bend(x2,8.409,.58),bend(x1,8.409,.58),black);
      quad(bend(x1,8.409,.58),bend(x2,8.409,.58),bend(x2,8.455,-.58),bend(x1,8.455,-.58),stone);
      quad(bend(x1,7.55,.46),bend(x2,7.55,.46),bend(x2,7.55,-.46),bend(x1,7.55,-.46),ink);
      quad(bend(x1,8.054,.593),bend(x2,8.054,.593),bend(x2,8.107,.593),bend(x1,8.107,.593),brass);
    }
    // Shimenawa rope and folded shide.
    const line=(x,h=0)=>[x,4.716+x*x*.061+h,.119];
    for(let i=0;i<40;i++){
      let a=(i-20)*.19,b=a+.19;
      quad(line(a),line(b),line(b,.112),line(a,.112),i%2?0xd49859:0xc77c3c);
    }
    for(let i=-3;i<=3;i++){
      for(let j=0;j<3;j++){
        const x=i*.922+j*.066,y=4.75+x*x*.061-j*.192;
        quad([x-.09,y,.1],[x+.091,y,.1],[x+.18,y-.214,.18],[x,y-.209,.18],0xffeacc);
      }
    }
  }
  gate(2.66,22.28);
  gate(.518,22.28);
  batch();

  // Wind-bent maples. Build tapered limbs and layer the red canopy from
  // broad clusters down to small breaks of light against the silhouette.
  const tmp=new T.Vector3(), upVec=new T.Vector3(0,1,0);
  function limb(start,end,r1,r2){
    const dir=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize();
    const axis=new T.Vector3().crossVectors(dir,upVec);
    if(axis.lengthSq()<.00001)axis.set(1,0,0);
    axis.normalize();
    const side=new T.Vector3().crossVectors(dir,axis);
    let p,q;
    for(let k=0;k<=6;k++){
      const t=k*TAU/6;
      tmp.copy(axis).multiplyScalar(sin(t)).addScaledVector(side,cos(t));
      const a=start.map((v,i)=>v+r1*tmp.getComponent(i));
      const b=end.map((v,i)=>v+r2*tmp.getComponent(i));
      if(k)quad(p,q,b,a,shade(0x342235,.83+.49*cos(t)));
      p=a;q=b;
    }
  }
  function crown(x,y,z,w,base,h){
    let edge,first;
    const tip=[x-w*.22,y+h,z],bottom=[x+w*.11,y-.65*h,z];
    for(let k=0;k<=8;k++){
      const a=TAU*k/8,r=rand(.79,1.18);
      const v=k===8?first:[x+w*r*sin(a),y+rand(-.25,.25)*h,z+w*r*.78*cos(a)];
      if(k){
        const c=shade(base,rand(.79,1.11));
        tri(v,edge,tip,c,c,shade(c,1.29));
        tri(v,bottom,edge,shade(c,.74),shade(c,.35),shade(c,.74));
      }else first=v;
      edge=v;
    }
  }
  function maple(a,r,s,side){
    frame(r*sin(a),r*cos(a),a+PI);
    rock(0,-.36,0,6.23,6.86,0x283042);
    const a0=[0,-.79,0],a1=[.56*side*s,2.88*s,.14],a2=[-.19*side*s,4.48*s,.26];
    limb(a0,a1,.585*s,.394*s);
    limb(a1,a2,.398*s,.32*s);
    for(let i=0;i<6;i++){
      const t=TAU*i/6;
      limb(a0,[2.17*sin(t),-.254,2.16*cos(t)],.465,.11);
    }
    const leaves=[0xcc281f,0xda3a1a,0xdd311e,0xf06421,0xb31c26,0xad1d21];
    for(let j=0;j<8;j++){
      const t=j*2.4,l=rand(2.4,4.75);
      const p=[s*(sin(t)*l*.5-.2*side),s*(j*.52+4.18),s*cos(t)*l*.36];
      const end=[s*(sin(t)*l-.665*side),p[1]+rand(.73,1.5)*s,s*cos(t)*l*.68];
      limb(j===0?a1:a2,p,.243*s,.136*s);limb(p,end,.143*s,.046*s);
      for(let k=0;k<3;k++){
        const tip=[end[0]+s*rand(-1.5,1.5),end[1]+s*rand(-.16,.9),end[2]+s*rand(-1.32,1.32)];
        limb(end,tip,.073*s,.022*s);
        const w=s*rand(1.34,2.23);
        crown(...tip,w,pick(leaves),s*rand(.62,.97));
        for(let d=0;d<5;d++){
          const a=rnd()*TAU;
          const x=tip[0]+w*.9*sin(a),y=tip[1]+s*rand(-.18,.18),z=tip[2]+w*.79*cos(a);
          crown(x,y,z,w*rand(.19,.43),pick(leaves),s*rand(.22,.51));
          for(let i=0;i<4;i++){
            const c=pick(leaves),u=rand(.078,.18)*s;
            const X=x+rand(-.86,.86)*s,Y=y+rand(-.49,.49)*s,Z=z+rand(-.68,.68)*s;
            tri([X-u,Y,Z],[X+u,Y+u*.59,Z],[X+u*.61,Y-u*.39,Z+u*.57],c);
          }
        }
      }
    }
  }
  for(let [a,r,s,d] of [[2.169,21.4,.99,1],[-2.19,21.9,1.17,-1],[.975,21.8,1.06,-1],[-.998,21.46,1.13,1],[-1.63,23,1.14,-1],[1.532,24,.95,1]]){
    maple(a,r,s,d);
    batch();
  }
  // Warm pools of light on the lacquered timber and quiet halos at dusk.
  const lampCanvas=document.createElement('canvas');
  lampCanvas.width=lampCanvas.height=96;
  const ctx=lampCanvas.getContext('2d');
  const radial=ctx.createRadialGradient(48,48,0,48,48,48);
  radial.addColorStop(0,'#ffeeb1');radial.addColorStop(.17,'#ff942cb0');
  radial.addColorStop(.48,'#ff611933');radial.addColorStop(1,'#fa322000');
  ctx.fillStyle=radial;ctx.fillRect(0,0,96,96);
  const glowMap=new T.CanvasTexture(lampCanvas);glowMap.colorSpace=T.SRGBColorSpace;
  const haloMat=new T.SpriteMaterial({map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.74});
  const poolMat=new T.MeshBasicMaterial({map:glowMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.36});
  const poolGeo=new T.PlaneGeometry(2.76,3.84);
  const lamps=[];
  for(let i=0;i<12;i++){
    const a=TAU*(i+.52)/12,x=14.55*sin(a),z=14.55*cos(a);
    frame(x,z,a+PI);
    box(0,.042,0,.604,.157,.61,stone);
    box(0,.309,0,.244,.559,.244,ink);
    box(0,.612,0,.574,.096,.574,black);
    box(0,.957,0,.432,.6,.432,0xffd077);
    for(let k of [-1,1]){
      for(let j of [-1,1])box(k*.216,.955,j*.216,.05,.596,.05,ink);
      box(k*.217,.955,0,.012,.6,.026,0x9f4632);box(0,.955,k*.217,.026,.6,.012,0x9f4632);
    }
    box(0,1.277,0,.59,.074,.59,black);
    roof(1.346,.424,.204,ink);
    pole(0,1.44,0,.056,.018,.106,brass,6);
    const lamp=batch();
    const glow=new T.Sprite(haloMat);glow.position.set(x*.977,.938,z*.977);
    glow.scale.set(2.96,2.96,1);
    const pool=new T.Mesh(poolGeo,poolMat);pool.rotation.x=-PI/2;pool.rotation.z=-a;
    pool.position.set(.99*x,.009,.99*z);
    scene.add(glow,pool);lamps.push({lamp,glow,pool,x,z});
  }
  // Windblown leaves are a single dynamic mesh; those at rest share one
  // static object. A distinctive, five-lobed maple silhouette.
  const leafShape=[[0,-1.16],[.27,-.49],[.83,-.62],[.57,-.11],[1.02,.13],[.2,.58],[0,1.04],[-.21,.51],[-.99,.16],[-.52,-.11],[-.86,-.7],[-.27,-.53]];
  const autumn=[0xbc4022,0xc12f18,0xf58020,0xe0441a,0xbd2322,0xed4f17];
  function leaf(x,y,z,size,t,c){
    const shape=leafShape.map(([a,b])=>[x+size*(a*cos(t)+b*sin(t)),y,z+size*(b*cos(t)-a*sin(t))]);
    for(let j=0;j<shape.length;j++)tri(shape[j],shape[(j+1)%shape.length],[x,y+size*.134,z],j<6?c:shade(c,.71));
  }
  for(let i=0;i<392;i++){
    const a=rand(0,TAU),r=14.11*(1-rnd()**2.77);
    leaf(r*sin(a),.012,r*cos(a),rand(.042,.106),rand(0,TAU),pick(autumn));
  }
  batch();
  const leaves=Array.from({length:106},()=>{
    leaf(0,0,0,rand(.058,.124),rand(0,TAU),pick(autumn));
    return {x:rand(-19,19),z:rand(-19,19),y:rand(0,13),speed:rand(.611,1.43),angle:rand(0,TAU)};
  });
  const wind=batch(),move=wind.geometry.attributes.position,rest=move.array.slice();
  wind.frustumCulled=false;move.setUsage(T.DynamicDrawUsage);
  return function updateArena(time,dt,camera){
    const eye=camera.position;
    sky.position.copy(eye);
    for(const {lamp,glow,pool,x,z} of lamps){
      const visible=(eye.x-x)**2+(eye.z-z)**2>3.3**2;
      lamp.visible=glow.visible=pool.visible=visible;
    }
    let k=0;
    for(const l of leaves){
      const t=time*l.speed+l.angle;
      const y=13-((time*.82*l.speed+l.y)%13);
      const x=((time*.66*l.speed+l.x+19)%38)-19+sin(t)*.86;
      const z=l.z+cos(t*1.7)*.72;
      const c=cos(t*2.12),s=sin(t*2.12),p=sin(t*1.31),q=cos(t*1.31);
      for(let j=0;j<leafShape.length*3;j++,k+=3){
        const u=rest[k],v=rest[k+2];
        move.array[k]=x+u*c-v*s;
        move.array[k+1]=y+(u*s+v*c)*p;
        move.array[k+2]=z+(u*s+v*c)*q;
      }
    }
    move.needsUpdate=true;
  };
}

;
