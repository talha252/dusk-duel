// One flat-shaded, vertex-coloured mesh per rigid part. Units are metres.
// One material for skin, cloth, hair and steel. Each vertex carries aux: its shine, then what it is made of
// (1 skin, .6 hair, 0 to .4 cloth with that much grain, -1 metal). The CPU renderer keeps the plain Lambert.
function livingMaterial(lite) {
  const T=THREE,m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  if(lite)return m;
  m.extensions={derivatives:true}; // WebGL 1 asks for them by name
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 aux;varying vec2 vAux;varying vec3 vRest;\n'+
      s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAux=aux;vRest=position;');
    s.fragmentShader=`varying vec2 vAux;varying vec3 vRest;
      float skinny(){return smoothstep(.75,.95,vAux.y);}
      float metal(){return step(vAux.y,-.5);}
      float hairy(){return step(.5,vAux.y)*step(vAux.y,.65);}
      float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float noise(vec3 x){
        vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e.xyx),hash(i+e.yyx),f.x),f.y),
          mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+e.yyy),f.x),f.y),f.z);
      }\n`+s.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',T.ShaderChunk.lights_lambert_pars_fragment.replace(/float dotNL[\s\S]*?material\.diffuseColor \);/,`
        float d=dot(geometryNormal,directLight.direction),g=vAux.x;
        // Skin lets a little red light through past the edge of a shadow.
        vec3 w=skinny()*vec3(.42,.16,.08);
        reflectedLight.directDiffuse+=directLight.color*saturate((vec3(d)+w)/(1.+w))*BRDF_Lambert(material.diffuseColor)*(1.-.5*metal());
        // Broader, quieter highlights on skin. Hair has a soft sheen
        // across the locks and wet surfaces keep their small highlights.
        float skin=skinny(),hair=hairy();
        float n=exp2(3.+6.*g-1.15*skin-.5*hair),h=saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));
        g*=1.-.45*skin;
        g+=hair*.07;
        reflectedLight.directSpecular+=directLight.color*pow(h,n)*(n+8.)*.011*g*smoothstep(-.05,.25,d)*mix(vec3(.55),material.diffuseColor*2.2,metal());`))
      .replace('#include <normal_fragment_maps>',`
        // Pores and threads fade out before they get smaller than a pixel.
        float px=length(fwidth(vRest)),fine=1.-smoothstep(.0012,.0036,px),pore=skinny();
        float thread=step(-.01,vAux.y)*step(vAux.y,.45)*(1.-smoothstep(.16,.36,vAux.x));
        // Crossing yarns follow the local cut of a garment. Anchor the
        // pattern in the part's own coordinates so it turns with the limb.
        float grain=noise(vRest*mix(vec3(420.,130.,420.),vec3(330.),pore))-.5;
        float bias=vRest.x*910.+vRest.z*710.;
        float yarn=sin(bias+vRest.y*1370.)*sin(bias-vRest.y*1370.);
        float weave=thread*(.12+vAux.y)*(.72*grain+.38*yarn);
        float mottling=noise(vRest*46.)-.5;
        diffuseColor.rgb*=1.+fine*(grain*pore*.065+weave)+mottling*(pore*.085+thread*.09+metal()*.045);
        float bump=fine*(grain*(pore*.00009+thread*.00034)+weave*.00085);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1)*faceDirection;
        vec3 grainNormal=abs(det)*normal-sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2);
        if(abs(det)>1.e-14)normal=normalize(grainNormal);`)
      .replace('+ totalEmissiveRadiance;',`+ reflectedLight.directSpecular;
        vec3 eyeDir=normalize(vViewPosition);
        float away=1.-saturate(dot(normal,eyeDir)),edge=away*away*away;
        // Magic and hits glow along the outline, so a face stays a face.
        outgoingLight+=totalEmissiveRadiance*(.26+2.*pow(away,1.7));
        #if NUM_HEMI_LIGHTS > 0
          // A painted sky to mirror: dim ground, bright horizon, soft top.
          vec3 upDir=hemisphereLights[0].direction,sky=hemisphereLights[0].skyColor;
          float lift=dot(reflect(-eyeDir,normal),upDir);
          vec3 mirror=mix(hemisphereLights[0].groundColor*.1,sky*.34,smoothstep(-.3,.45,lift))+sky*.42*exp(-lift*lift*22.);
          outgoingLight+=mirror*vAux.x*mix(vec3(.02+.5*edge),diffuseColor.rgb*1.5,metal())*(1.-.8*hairy());
          outgoingLight+=sky*edge*.13*(.35+.65*saturate(dot(normal,upDir)+.4))*(.3+diffuseColor.rgb)*(1.-metal())*(1.-.7*hairy());
        #endif
        // Bright light rolls off instead of clipping to flat orange.
        outgoingLight=mix(outgoingLight,1.-.3*exp((.7-outgoingLight)/.3),step(.7,outgoingLight));`)
  };
  return m
}
// look names goods of the market by slot, see goods.js. Without any the fighter wears their own things.
function createFighter(hero,lite,look={}) {
  // A fighter without a body of their own yet borrows one: set look in the roster.
  // One from the admin panel wears a guest's clothes over a look of their own.
  const {look:body,like,made,skills}=roster[hero],index=made?made.wear:body??like;
  const T=THREE, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), PI=Math.PI, TAU=PI*2,
    {sin,cos,min,max}=Math, sat=x=>max(0,min(x,1)), mix=(a,b,t)=>a+(b-a)*t;
  const ease=x=>{x=sat(x);return x*x*(3-2*x)};
  // Everything about the person follows index: body and clothes. Weapon and motion follow own.
  const {style}=roster[hero],yura=style===1,guest=index>2,own=whoseMoves(hero),
    worn=slot=>ware[look[slot]]||null,outfit=worn('outfit'),hat=worn('hat'),clad=guest||!!outfit,laden=!!worn('back'),
    kit=moves[own],character=movementStyle[own],arm=worn('weapon')||arms[own],celebration=worn('victory')||{name:roster[hero].victory.name,win:kit.win},pair=!!kit.pair,stand=play(kit.stand,0,new Float64Array(channels)),
    ink=0x111626, leather=0x37273a,wood=0x823f29,glow=roster[hero].tint;
  const [dark,mid,cloth,silk,shade,steel,trim,gold,ribbon,sun,shadow]=[
    [0x152835,0x20515a,0x26707a,0x4296a0,0x19444d,0x3b5463,0xf3ae53,0xffdc84,0xe02a16,0xff5c25,0x951827],
    [0x2a2944,0x4b4970,0xe8e2d5,0xfff8eb,0x998fab,0x647198,0xe3d6ab,0xffefc6,0x28cef3,0x85faff,0x126095],
    [0x261937,0x522364,0x903e97,0xda82eb,0x471c4f,0x72688e,0xbec8e4,0xfaf5ff,0xb476ff,0xffceff,0x7331b6],
    [0x3b1f2d,0x7c3a4e,0xf1e6da,0xfffaf1,0xc6a49a,0x93706b,0xe9b872,0xffe6b4,0xe4557e,0xffa3bd,0x861f45],
    [0x3d3530,0x82705f,0xb09d8b,0xddcdb9,0x5f5148,0x8b9098,0xdcbf83,0xfff0c4,0xf0b92a,0xffe27a,0xa56c10],
    [0x2b2a22,0x4c4d39,0x666a4b,0x8f9269,0x393b2d,0x6d675a,0xbb8c50,0xf0cf8e,0x3da457,0x9de07c,0x17502c],
    [0x23222a,0x4a464e,0xc95a26,0xe98a4c,0x2c3a56,0x6c6a72,0xc98a4a,0xffd9a0,0xf0702c,0xffb070,0x8a3512],
    [0x1b2230,0x33445a,0x46607c,0x7e9ab8,0x202c3c,0x66707e,0xcaa257,0xffe3a4,0x2f7fe0,0x86c2ff,0x143f7d],
    [0x25271c,0x4a4d36,0x6f7458,0x9a9f80,0x33352a,0x6a6c62,0xb9a05a,0xf0dc9a,0xa8bd3a,0xd9ec7a,0x55641a],
    [0x161c2b,0x2a3852,0x33415c,0x6f86a8,0x1a2233,0x626c7c,0x9fb8c8,0xe4f4ff,0x2fbfa5,0x8ff0dc,0x136b5c],
    [0x1c2420,0x2b4a3a,0x1f7a4c,0x5fc592,0x15352a,0x666a70,0xc9a05a,0xf3dca6,0x8f1f3f,0x3f8fe0,0x4f1024]
  ][index].map((c,i)=>made&&i>7?new T.Color(glow).lerp(new T.Color([0,0xffffff,0][i-8]),[.12,.4,.55][i-8]).getHex():c);
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g
  }
  const root=group(), base=group(root), hip=group(base), chest=group(hip), head=group(chest,0,.748,0),
    pelvis=group(hip), skirt=group(pelvis);
  hip.name='Pelvis';chest.name='Torso';head.name='Head';
  const frame=[null,[.914,.991,.952],[.89,.968,.915],[.895,.97,.93],[.95,.975,.95],[1.05,1.015,1.03],[1.02,1,1.02],[1.03,1.01,1.01],[1.04,1,1.03],[1.03,1,1.02],[1.06,.995,1.04]][index];
  if(frame)base.scale.set(...frame);
  // Face, veil, hair and fitted goods all share this pivot. Leave the shoulder,
  // wrist and hip transforms alone so a change in build cannot move a blade.
  const build=made?null:[
    // Head, wrist, hand and boot widths, relative to the authored rig.
    [.90,.96,.91,.94], [.89,.90,.88,.88], [.90,.88,.90,.87],
    [.84,.90,.87,.82], [.84,.97,.94,.93], [.85,.91,.91,.91],
    [.86,.98,.95,.94], [.85,.96,.93,.94], [.85,.96,.95,.96],
    [.84,.91,.89,.90], [.84,1,.97,.98]
  ][index];
  if(build)head.scale.setScalar(build[0]);
  const mat=livingMaterial(lite),temper=[0x93b9d4,0x93b9d4,0xbc95ff,0xd8a0b6,0xe3bd55,0x93c79c,0xd99a6a,0x63bdf0,0xb9c96a,0x6fd9c4,0xd98a9c][index];
  // What each colour is made of: shine and kind
  const make=new Map([[steel,[.5,-1]],[trim,[.55,-1]],[gold,[.7,-1]],[0xf9fcff,[.95,-1]],[temper,[.9,-1]],[leather,[.32,0]],[wood,[.4,0]],[ink,[.2,.05]],[dark,[.5,0]],[silk,[.22,.1]],[cloth,[.06,.16]],...[0xe9a649,0xd18a3a,0xe0a047,0xd9973c,0xffcd75].map(c=>[c,[.1,.34]])]);
  const colors=new Map(), up=V(0,1,0), down=V(0,-1,0);
  let xyz=[],rgb=[],aux=[];
  function tri(a,b,c,col){
    if(!colors.has(col)) colors.set(col,new T.Color(col));
    const h=colors.get(col),[shine,kind]=make.get(col)||[.12,.08];
    for(const p of [a,b,c]) {xyz.push(p.x,p.y,p.z);rgb.push(h.r,h.g,h.b);aux.push(shine,kind)}
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col)}
  function bake(parent) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('aux',new T.Float32BufferAttribute(aux,2));
    g.computeVertexNormals();
    if(!lite){
      // Round what bends gently, keep the crisp edges: average the faces that meet within 52 degrees.
      const N=g.attributes.normal.array,meet=new Map(),flat=N.slice(),key=i=>Math.round(xyz[i]*4e3)+','+Math.round(xyz[i+1]*4e3)+','+Math.round(xyz[i+2]*4e3);
      const keys=Array.from({length:N.length/3},(_,k)=>key(3*k));
      keys.forEach((k,i)=>{if(!meet.has(k))meet.set(k,[]);meet.get(k).push(3*i)});
      keys.forEach((k,j)=>{
        const i=3*j;let x=0,y=0,z=0;
        for(const o of meet.get(k))if(flat[i]*flat[o]+flat[i+1]*flat[o+1]+flat[i+2]*flat[o+2]>.61){x+=flat[o];y+=flat[o+1];z+=flat[o+2]}
        N[i]=x;N[i+1]=y;N[i+2]=z
      });
      g.normalizeNormals()
    }
    xyz=[];rgb=[];aux=[];
    const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
  }
  function loop(y,rx,rz,n=10,x=0,z=0) {
    return Array.from({length:n},(_,i)=>V(x+rx*sin(TAU*(i+.5)/n),y,z+rz*cos(TAU*(i+.5)/n)))
  }
  function stitch(a,b,c,caps=true){
    for(let i=0,n=a.length;i<n;i++){
      const j=(i+1)%n;
      quad(a[i],a[j],b[j],b[i],Array.isArray(c)?c[i%c.length]:c);
      if(caps&&i>0&&j!==0){tri(a[0],a[j],a[i],Array.isArray(c)?c[0]:c);tri(b[0],b[i],b[j],Array.isArray(c)?c[0]:c)}
    }
  }
  function band(y,h,w,d,c,w2=w,d2=d,x=0,z=0,n=10,x2=x,z2=z) {
    if(!lite&&n>7)n=max(n,26);
    stitch(loop(y,w,d,n,x,z),loop(y+h,w2,d2,n,x2,z2),c)
  }
  function rod(a,b,r,col,s=r,n=6) {
    if(!lite&&n>4)n=max(n,12);
    const q=new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize());
    stitch(loop(0,r,r,n).map(v=>v.applyQuaternion(q).add(a)),loop(0,s,s,n).map(v=>v.applyQuaternion(q).add(b)),col)
  }
  function patch(x,y,z,w,h,c){
    quad(V(x-w,y,z),V(x,y+h,z),V(x+w,y,z),V(x,y-h,z),c)
  }
  const {person,looks,regalia,crownRest,alive,headwear,cape,limbs,length,offhand,sword,forged,blade,box,belt,trap,bow,ends,
    bladed,strings,arrow,fan}=
    makeCostume({lite,made,skills,index,T,V,TAU,style,yura,guest,own,worn,outfit,hat,clad,laden,arm,pair,ink,leather,wood,
      glow,dark,mid,cloth,silk,shade,steel,trim,gold,ribbon,sun,shadow,group,hip,chest,head,pelvis,skirt,mat,up,tri,quad,
      bake,loop,stitch,band,rod,patch});
  if(build)for(const {fore,hand,foot} of limbs){
    const [,wrist,grip,boot]=build;
    fore.scale.set(wrist,1,wrist);
    hand.scale.setScalar(grip);
    foot.scale.set(boot,1,.96)
  }
  const {tails,drape}=
    makeCloth({index,T,V,guest,ribbon,sun,shadow,group,root,chest,head,pelvis,mat,person,cape});
  const hues=made?{[index]:glow}:[0xff9f3c,0x57dcff,0xcc79ff,0xff7ba2,0xffcb3d,0x86e060,0xff8040,0x3fb4ff,0xb5c94a,0x4fd6b8,0xe8405f];
  const {sweep}=
    makeTrails({index,T,V,max,sat,mix,arm,root,base,hip,up,length,hues});
  const trails=[pair?sweep(-1):null,sweep(1)];
  // A small cold glint on the attacking hand marks the counter interval.
  const ready=kit.counter.hand[0]===0?0:1,readyHand=limbs[ready].hand;
  for(let j=0;j<4;j++){
    const a=j*PI*.25,x=cos(a),y=sin(a),r=j%2?.099:.181;
    quad(V(-x*r,-y*r,0),V(-.022*y,.022*x,0),V(x*r,y*r,0),V(.022*y,-.022*x,0),j%2?0x72eaff:0xfefcdd);
    if(j%2===0)quad(V(0,-x*r,-y*r),V(0,-.022*y,.022*x),V(0,x*r,y*r),V(0,.022*y,-.022*x),0xfff6aa)
  }
  const glint=bake(readyHand);
  glint.name='Counter cue';glint.castShadow=false;
  glint.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  glint.position.set(ready?.074:-.074,-.019,0);
  // Each finisher charges the equipped weapon. The accents are local to
  // the grip, so the charge and follow-through stay attached while pivoting.
  const chargeParts=[],charm=guest?new T.Color(hues[index]).multiplyScalar(.15):new T.Color(...[[.201,.021,0],[0,.092,.189],[.075,.021,.189]][style]);
  function aura(parent){
    const o=group(parent);
    if(guest){const own=new T.Color(hues[index]);for(let i=0;i<rgb.length;i+=3){const l=max(rgb[i],rgb[i+1],rgb[i+2]),w=min(rgb[i],rgb[i+1],rgb[i+2])*.8;rgb[i]=mix(own.r*l,l,w);rgb[i+1]=mix(own.g*l,l,w);rgb[i+2]=mix(own.b*l,l,w)}}
    const m=bake(o);
    m.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending});
    chargeParts.push(o);return o
  }
  if(style===0){
    const tall=length/1.374;
    for(let i=0;i<14;i++){
      const theta=TAU*i/14,x=sin(theta),z=cos(theta),k=tall*(.23+.97*((i*7)%13)/13);
      tri(V(.04*x,k,.04*z),V(.185*x,k+.24,.185*z),
          V(.035*x,k+.56+.12*sin(i),.068*z),i%2?0xff6d19:0xff370e);
      tri(V(0,k,0),V(.131*x,k+.23,.131*z),V(0,k+.484,0),0xffbd43)
    }
    rod(V(0,.215,0),V(0,1.79*tall,.079),.067,0xffdb62,.007,6);aura(sword)
  }else if(yura){
    for(let j=0;j<8;j++){
      const theta=TAU*j/8,pt=(r,a=theta)=>V(r*sin(a),r*cos(a),-.16);
      rod(pt(.34),pt(.34,theta+PI/4),.008,0x98ffff);
      tri(pt(.263),pt(.417,theta-.106),pt(j%2?.532:.688),0x42beff);
      tri(pt(.263),pt(.417,theta+.106),pt(j%2?.532:.688),0xcefaff)
    }
    aura(bow);rod(V(),V(0,0,-1.36),.062,0x72ecff,.004,6);aura(arrow)
  }else for(const w of pair?[sword,offhand]:[sword]){
    const tall=min(1.2,length/.884);
    for(const d of [-1,1]){
      tri(V(0,.12,0),V(d*.112,.593*tall,0),V(0,1.421*tall,0),0xce6cff);
      tri(V(d*.127,.415*tall,0),V(d*.174,.765*tall,0),V(d*.062,1.19*tall,0),0x9031ff)
    }
    rod(V(0,.15,0),V(0,1.4*tall,0),.046,0xffb4fc,.01,6);aura(w)
  }
  // Analytical two-link chain. A pole fixes the bend plane. Soft-limit
  // extensions to avoid snapping the elbow straight at maximum reach.
  function chain(a,b,start,end,pole,l,m){
    const dir=end.clone().sub(start),dist=max(.002,min(dir.length(),l+m-.00001));
    dir.normalize();const along=(dist*dist+l*l-m*m)/(2*dist);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const joint=start.clone().addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(max(0,l*l-along*along)));
    a.position.copy(start);a.quaternion.setFromUnitVectors(down,joint.clone().sub(start).normalize());
    b.position.copy(joint);b.quaternion.setFromUnitVectors(down,end.clone().sub(joint).normalize());
    b.scale.y=joint.distanceTo(end)/m
  }
  // How far the picture of a strike is behind, in seconds, some time after contact. It stops, then runs a little faster.
  const bite=(since,hold)=>min(since,hold)*(1-ease((since-hold)/.17));
  // How a body takes a blow: thrown back within three frames, then it swings past its balance and settles.
  const jolt=since=>since<=0||since>.8?0:ease(since/.05)*Math.exp(-3.8*since)*cos(5.2*since)*(1-ease((since-.5)/.3));
  const smooth=(a,b,x)=>ease((x-a)/(b-a)),slide=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));
  // Underdamped follower: weight arrives late and overshoots. Substeps keep slow frames stable.
  const follow=(o,target,dt,rate,damping)=>{
    if(!dt){o.x=target;o.v=0;return}
    for(let n=Math.ceil(dt*60),h=dt/n;n-->0;){o.v+=(rate*rate*(target-o.x)-2*damping*rate*o.v)*h;o.x+=o.v*h}
  };
  // Which way a weapon lies in the hand: straight, or turned so that its edge leads through the plane of a cut.
  const axisX=V(),axisZ=V(),frameOf=new T.Matrix4(),lead=new T.Quaternion(),lead2=new T.Quaternion(),half=new T.Quaternion();
  function wield(q,dir,turned,plane){
    if(plane){
      axisZ.crossVectors(dir,plane).normalize();axisX.crossVectors(dir,axisZ);
      return q.setFromRotationMatrix(frameOf.makeBasis(axisX,dir,axisZ))
    }
    return q.setFromUnitVectors(up,dir).multiply(half.setFromAxisAngle(up,turned))
  }
  const corners=[box.max.y,box.min.y].flatMap(y=>[V(0,y,box.min.z),V(0,y,box.max.z)]),
    bounds=[box.min.x,box.max.x].flatMap(x=>corners.map(q=>V(x,q.y,q.z))),corner=V();
  const spring=()=>({x:0,v:0}),leanX=spring(),leanZ=spring(),flareX=spring(),flareZ=spring(),cue={dust:0};
  let gait=0,motion=0,headingX=0,headingZ=0,land=0,airborne=false,clock=0,previous='',blend=1,from=null,lastTime=-1,previousPhase=-1,
    rush=0,flow=0,fell=0,hard=false,fall=reactions.falls.back,tumble=0,flipping=0,lastSpin=0,pairing=0;
  // What is left of a whole turn when a blow or a strike cuts it short
  const left={spin:0,flip:0,over:0};
  const lastHands=[V(),V()],lastDir=[V(),V()],turn=new T.Matrix4(),key=new Float64Array(channels),ahead=new Float64Array(channels);
  // How far a celebration is, in tenths of a second. It goes round in its loop for as long as anyone looks.
  const partyTime=p=>{const {loop:[start,end]}=(p.party||celebration).win,now=p.salute*10;return now<end?now:start+(now-start)%(end-start)};
  // What the face says about the fight. Each fighter falls back to a mood and a cheer of their own from the roster.
  function feeling(p,act){
    const {mood='stern',cheer='joy'}=roster[hero],a=p.action,t=p.phase||0;
    if(p.face)return p.face; // A close-up in an introduction asks for one.
    if(p.salute!=null){const now=partyTime(p);return (p.party||celebration).win.faces?.findLast(([at])=>at<=now)?.[1]||cheer}
    if(p.cheer!=null)return cheer;
    if(a==='dead')return t<.35&&!(p.hit<.2)?'pain':'out';
    if(a==='stun')return p.react==='heavy'||!p.hitStun&&t<.7?'shock':'pain';
    if(p.hit>.25)return 'pain';
    if(act==='nap')return t>.12&&t<.92?'sleep':mood;
    if(act==='called'||act==='calm')return 'smug';
    if(act==='deal')return 'proud';
    if(act==='horon'&&t<.86)return 'joy';
    if(a==='swing'||a==='skill'||a==='feint')return t<.86?'rage':mood;
    if(a==='draw'||a==='shoot')return 'aim';
    if(a==='guard'||a==='dash')return 'grit';
    return p.hp<roster[hero].life*.25?'worry':mood
  }
  // The two pairs of first strikes take turns. The second strike belongs to the first one.
  // A jump in time, as in the move viewer, starts with the first pair again. p.pairing asks for one.
  function pairOf(p,n){
    if(n===1&&previous&&!previous.startsWith('swing-1:1'))pairing^=1;
    return p.pairing??pairing
  }
  function pose(p,time,dt=.016,composure=0,seekSample=false){
    const cut=dt===0||time<lastTime-.13;
    if(!seekSample&&(dt===0||time<lastTime-.13)){
      // The move viewer can scrub to arbitrary frames in either direction.
      // Rebuild a short sweep from authored poses, never from a future frame.
      previous='';previousPhase=-1;blend=1;gait=motion=headingX=headingZ=land=rush=flow=fell=tumble=lastSpin=left.spin=left.flip=left.over=0;airborne=false;flipping=0;
      if(!(Math.abs(time-lastTime)<.13))pairing=0;
      // Seek samples advance the springs before the requested frame is drawn.
      // Start them from neutral even if the last frame was a moving dodge.
      for(const s of [leanX,leanZ,flareX,flareZ])s.x=s.v=0;
      clock=0;cue.dust=0;hard=false;
      for(const leg of limbs)leg.pin=null;
      for(const q of tails)q.live=false;
      for(const clear of trails)if(clear)clear(clock,0,null,0,0);
      if(p.duration&&(p.action==='swing'||p.action==='skill')&&p.phase>.14){
        const frame={...p},n=min(11,Math.floor(p.phase*p.duration*60));
        for(let i=n;i>0;i--){
          frame.phase=p.phase-i/(60*p.duration);
          pose(frame,time-i/60,1/60,composure,true)
        }
        dt=1/60
      }
    }
    lastTime=time;dt=max(0,min(.18,dt));clock+=dt;
    fell=p.action==='dead'?(p.phase<1?p.phase*.62:max(.62,fell+dt)):0;
    const spec=typeof moveSpec==='function'?moveSpec(p.hero==null?{...p,hero}:p):null;
    if(fell<.1)hard=p.react==='heavy';
    if(fell<.1||cut)fall=reactions.fall(p,p.yaw??0);
    const raw=sat(p.phase||0), a=p.action, yaw=p.attackYaw??p.yaw??0,vx=p.moveX||0,vz=p.moveZ||0,
      speed=Math.hypot(vx,vz),dx=(cos(yaw)*vx-sin(yaw)*vz)/max(1,speed),dz=(sin(yaw)*vx+cos(yaw)*vz)/max(1,speed),
      skill=a==='skill'?p.skill:-1,
      chainHit=a==='swing'?(p.combo||1):0,second=chainHit===2,finisher=chainHit===3,frost=finisher&&yura,
      act=skill<0?'':roster[hero].skills[skill].id,
      mirror=act==='mirror',slam=act==='cleave',
      volley=act==='fan',recoil=act==='recoil'||frost,snare=act==='snare'||act==='deadline',
      twin=act==='fangs',veil=act==='veil',dance=act==='dance',
      quarters=act==='quarters',crown=act==='promotion',skid=act==='drift',
      // 'encore' needs no pose of its own: the engine plays the skill it repeats.
      nap=act==='nap',horon=act==='horon',torch=act==='ember',camp=act==='camp',zip=act==='zip',
      attack=chainHit>0&&!finisher,counter=attack&&!!p.counterStrike,feint=a==='feint',
      // The fighter's own motion from moves.js. It covers strikes, counters, finishers and most skills of the friends.
      script=counter?kit.counter:attack?(pairOf(p,chainHit)?kit.more:kit.strikes)[chainHit-1]:finisher?kit.strikes[2]:skillMoves[act],
      firing=a==='shoot',aiming=a==='draw'||firing||volley||recoil||quarters||torch,
      hit=sat(p.hit||0),stun=a==='stun'?sin(PI*raw):hit*.18,dead=fall.down(fell),
      air=smooth(0,.47,p.y||0),breath=sin(time*character.breath+index);
    // Timings are normalized to the same clip as damage. Map the first
    // displayed frame crossing a contact to the precise authored instant.
    const kind=a+skill+':'+chainHit+(counter?'c':''), hits=spec?.hits||[],
      duration=spec?.duration||p.duration||.6;
    const contact=hits.find(h=>raw+1e-8>=h&&(
      (raw-h)*duration<1/60-1e-8||
      (kind===previous&&previousPhase<h-1e-8&&(raw-h)*duration<=min(.07,dt+.001))));
    // A strike that connects bites: the blade stays in the blow for a moment, then catches up. Only the picture waits.
    const bitten=a==='swing'&&p.landed?hits.findLast(h=>raw>=h):undefined;
    const t=contact??(bitten===undefined?raw:raw-bite((raw-bitten)*duration,p.landed==='heavy'?.075:.05)/duration);
    previousPhase=raw;
    const primary=spec?.impact??.46;
    const ramp=(x,y)=>smooth(x,y,t), pulse=(x,y,z,w)=>slide(x,y,z,w,t),
      guard=a==='guard'?1:mirror?pulse(0,.14,.85,1):0,
      // Recovery folds forward and settles into the lead foot. The direction
      // is deliberately opposite to a stagger after being struck.
      recover=a==='recover'?(1-ramp(.56,1))*(.48+.52*ramp(0,.23)):0,
      spent=recover*(1-.76*air),
      dash=a==='dash'?pulse(0,.29,.57,1):veil?pulse(.02,.24,.68,1):skid?pulse(.02,.12,.5,.66):0,
      drawAt=spec?.impact??(frost?.47:recoil?.45:.46),
      // Four shots in a row: which arrow just left, and which one is being drawn.
      shot=quarters?hits.filter(h=>h<=t+1e-9).pop():null,nextShot=quarters?hits.find(h=>h>t+1e-9):null,
      letGo=firing?t*.29:quarters?(shot!=null&&(nextShot==null||t-shot<.05)?t-shot:-1):volley||recoil||torch?t-drawAt:-1,
      aimingWeight=quarters?pulse(0,.17,.86,.99):volley||recoil||torch?pulse(0,.17,.66,.96):+aiming,
      release=letGo>=0?slide(0,.056,.078,.29,letGo):0,
      tension=aiming?(quarters?(nextShot==null?0:ramp(shot==null?.08:shot+.05,nextShot-.02)):volley||recoil||torch?ramp(.08,drawAt-.04):.18+.82*sat(p.charge||0))*(1-smooth(0,.045,letGo)):0;
    // Smooth interruptions (e.g. getting struck mid-draw) without delaying
    // contact frames. The final few frames of each move recover to neutral.
    if(previous!==kind){
      if(previous&&dt>0&&t<.23){
        from={hip:hip.position.clone(),body:chest.quaternion.clone(),head:head.quaternion.clone(),
              hands:lastHands.map(v=>v.clone()),dir:lastDir.map(v=>v.clone())};
        blend=0
      }else blend=1;
      previous=kind
    }
    blend=min(1,blend+dt/(a==='stun'||a==='dash'||firing||counter||feint?.047:finisher?.15:a==='idle'?.13:second?.1:.078));
    const fade=ease(blend);
    // Normalized vertical speed separates takeoff, apex and descent.
    const free=air*(skill<0&&!finisher&&!dead?1:0),rise=max(-1,min(1,(p.vy||0)/8.2)),
      tuck=free*(1-rise*rise),drop=free*max(0,-rise);
    if(airborne&&!(p.y>0)){land=1;cue.dust=1}
    // The full jump of a fast fighter is a somersault, unless they have a jump of their own. An attack or a hit unwinds it at once.
    if(!airborne&&(kit.jump==='twirl'||style===2&&!kit.jump)&&a==='idle'&&p.vy>6)flipping=dz>.4?1:-1;
    if(a!=='idle'||!(p.y>0))flipping=0;
    // Others turn around their own axis instead.
    if(flipping&&kit.jump==='twirl')left.spin=flipping*TAU*smooth(-.8,.7,-rise);
    else if(flipping)tumble=flipping*TAU*smooth(-.74,.62,-rise);
    else{const whole=TAU*Math.round(tumble/TAU);tumble=whole+(tumble-whole)*Math.exp(-dt*20);if(Math.abs(tumble-whole)<.01)tumble=0}
    airborne=p.y>0;land*=Math.exp(-dt*9);
    flow=mix(flow,+(attack&&!!p.queued),dt?1-Math.exp(-dt*26):1);
    // The engine's p.rest is a stamina timer. Only the renderer knows the stance.
    const rest=max(0,composure),slump=max(0,-composure);
    const locomotion=(skill>=0||finisher||a==='dash'||a==='recover'||feint?0:attack?.24:1)*(1-air)*(1-dead);
    motion=mix(motion,sat(speed/3.3)*locomotion,1-Math.exp(-dt*19));
    if(speed>.12){
      headingX=mix(headingX,dx,1-Math.exp(-dt*22));
      headingZ=mix(headingZ,dz,1-Math.exp(-dt*22))
    }
    const lunge=a==='dash'||veil||skid;
    follow(leanX,dx*(lunge?1.3:sat(speed/3.3)*locomotion),dt,15,.42);
    follow(leanZ,dz*(lunge?1.3:sat(speed/3.3)*locomotion),dt,15,.42);
    follow(flareX,leanX.x,dt,8.5,.2);follow(flareZ,leanZ.x,dt,8.5,.2);
    rush=mix(rush,a==='idle'&&!rest?sat(-1.5*headingZ-.3)*motion*(1-air):0,1-Math.exp(-dt*8));
    const calm=(a==='idle'?1:0)*(1-motion)*(1-air)*(1-rest),drift=sin(time*1.13+index*2),roam=sin(time*.71+index);
    // Retreats and lateral footwork use shorter steps, with a fighter's own
    // grounded cadence. The root still travels at the engine's exact speed.
    const stride=(1.36+.8*motion)*character.pace*mix(1,character.back,sat(headingZ))*mix(1,character.side,Math.abs(headingX));
    gait=(gait+dt*min(3.8,speed/stride)*locomotion)%1;
    const rhythm=TAU*gait,sway=sin(rhythm)*motion,step=cos(rhythm)*motion;
    const neutral=stand[6];
    const {sway:wide=1,bob=1,twist:hips=1,knee=1,lean=0,low=0}=kit.walk||{};
    const ceremony=Number.isFinite(p.salute);
    // Weight transfers through the hips while the soles remain anchored.
    // Use only neutral, guarded and recovery poses, never a contact frame.
    const presence=(a==='idle'||a==='guard')&&!ceremony&&!(p.cheer>=0&&p.cheer<2.4)?1:0,
      grounded=presence*(1-air)*(1-rest)*(1-dead),
      readyWeight=grounded*(1-motion),shiftBeat=sin(time*(1.16+.29/character.pace)+index*.63),
      shoulderBeat=sin(time*(character.breath*.6+.42)+index);
    const tired=grounded*smooth(52,8,p.sp??100);
    // The whole body in numbers. Every motion below adds its part, skillPoses in poses.js too.
    const b={
      lift:.896+stand[9]+.012*breath-(.042+low)*motion-.04*bob*motion*cos(2*rhythm-.72)-.045*rush
      -.21*land-.071*(mirror?guard:0)-.25*dash-.115*stun+.016*air+(style===2?.02*Math.abs(sin(time*4.4))*calm:0),
      shift:stand[11]+.026*wide*sway+.05*leanX.x+.034*drift*calm+character.weight*shiftBeat*readyWeight,drive:stand[10]+.075*leanZ.x+.05*stun-.081*(mirror?guard:0)+.016*roam*calm,
      pitch:stand[7]+(lean-.1)*motion+(leanZ.x<0?.2:.11)*leanZ.x-.1*rush-.4*dash+.27*stun
        -.14*(mirror?guard:0)+.014*breath-.3*land-(style===2?.75:.42)*tuck+.12*free*max(0,rise),
      twist:neutral+.27*hips*step-.21*stun+.07*roam*calm,
      roll:stand[8]-.16*leanX.x-.06*wide*sway-.13*stun-.034*drift*calm,spin:0,flip:0,over:0,hop:0,look:0,freed:0,home:0,stance:.042*guard,
      strideBias:0,snap:stand[25],sheathed:0,
      // Where the left hand holds the weapon and how firmly, where the right one does, and how the weapon lies in it.
      along:stand[12],holds:pair?0:stand[13],grip:stand[5],turned:stand[27],open:stand[26],pick:0
    };
    const hands=[V(stand[14],stand[15],stand[16]),V(stand[0],stand[1],stand[2])],dirs=[ray(stand[17],stand[18]),ray(stand[3],stand[4])],
      feet=[V(),V()],trailsPower=[0,0];
    const aim=(i,v,d,w=1)=>{
      hands[i].lerp(v,w);dirs[i].lerp(d,w).normalize();if(!i)b.holds*=1-w
    };
    const brace=(v,d,w,offset)=>{
      aim(1,v,d.normalize(),w);b.along=mix(b.along,offset,w);b.holds=mix(b.holds,1,w)
    };
    // Lay a motion from moves.js over the pose so far.
    // The body of a strike runs ahead of the arms by lead, so the hips pull the weapon through.
    const perform=(m,at,w=1,lead=0,power=1)=>{
      const k=play(m,at,key);
      if(lead){
        const body=play(m,at+lead,ahead);
        for(let c=6;c<12;c++)k[c]=body[c]*power
      }
      if(m.arms){
        aim(1,V(k[0],k[1],k[2]),ray(k[3],k[4]),w);
        // Two weapons in a motion for one move side by side.
        if(pair)aim(0,V(k[14],k[15],k[16]),k[13]?ray(k[3],k[4]):ray(k[17],k[18]),w);
        else{hands[0].lerp(V(k[14],k[15],k[16]),w);if(k[13])b.along=mix(b.along,k[12],b.holds>.01?w:1);b.holds=mix(b.holds,k[13],w)}
        b.grip=mix(b.grip,k[5],w);b.turned=mix(b.turned,k[27],w);b.open=mix(b.open,k[26],w);b.twist=mix(b.twist,k[6],w)
      }else b.twist+=k[6]*w;
      b.pitch+=k[7]*w;b.roll+=k[8]*w;b.lift+=k[9]*w;b.drive+=k[10]*w;b.shift+=k[11]*w;
      b.spin+=k[19];b.flip+=k[20];b.over+=k[21];b.hop+=k[22]*w;b.stance+=k[23]*w;b.strideBias+=k[24]*w;b.snap+=k[25]*w;b.look+=k[34]*w;b.pick+=k[35]*w;b.home+=k[36]*w;b.freed+=k[37]*w;
      for(const i of [0,1])for(const [j,axis] of ['x','y','z'].entries())feet[i][axis]+=k[(i?28:31)+j]*w
    };
    hands[0].z-=step*.218*character.carry;hands[0].y+=motion*.131;
    hands[1].z+=step*.139*character.carry;hands[1].y+=motion*.106;
    hands[0].y+=.018*breath;hands[1].y-=.022*breath;
    if(calm>0){
      // The point of the weapon keeps searching.
      hands[1].x+=.018*drift*calm;hands[0].x+=.018*drift*calm;
      dirs[1].add(V(.075*sin(time*1.31),.085*cos(time*1.73),0).multiplyScalar(calm)).normalize();
      // Now and then a gesture of their own while they wait, and right after they win a round.
      // A made fighter's clothes are borrowed, so the wait counts from their own number. It begins where a gesture has
      // just ended: a portrait is a pose at time 0, and a raised weapon would hide the face.
      const rhythm=kit.flair?.time||1,wait=made?rhythm+1.7*hero%(7.2-rhythm):1.7*index;
      const pause=(p.cheer??(time+wait)%7.3)/rhythm;
      if(kit.flair&&calm>.9&&pause<1&&!ceremony)perform(kit.flair,pause,smooth(0,kit.flair.from||.001,pause)*(1-smooth(kit.flair.to,1.0001,pause)))
    }
    if(kit.strum)b.pick+=.05*sin(time*7.1)*max(calm,rest);
    if(rush>0){
      // Sprinting carries the weapon out of the way. Backing off keeps the guard up.
      perform(kit.run,0,.95*rush);
      hands[1].z+=.05*step;hands[1].y+=.03*sway;
      const swing=rush*(pair?.2:1-b.holds);hands[0].z-=.33*step*swing;hands[0].y+=.08*step*swing
    }
    if(free>0){
      // Arms lift through takeoff, gather at the top and open for the landing.
      const w=free*(1-(style===2?.75:0)*sat(Math.abs(tumble)));
      aim(1,V(.5,.24+.2*rise,.03+.1*drop),V(.62,.42+.3*rise,.55),w);
      aim(0,V(-.5,.33+.17*rise,-.14-.12*tuck),V(-.75,.5,-.3),w);
      if(kit.jump==='star'){
        for(let i=0;i<2;i++){const d=2*i-1;aim(i,V(d*.5,.86,-.02),V(d*.5,.86,.1),tuck);feet[i].x+=.16*d*tuck;feet[i].y+=.18*tuck}
        b.pitch+=.3*tuck
      }else if(kit.jump==='split'){
        feet[1].z-=.34*tuck;feet[0].z+=.3*tuck;feet[0].y+=.12*tuck;feet[1].y+=.12*tuck;b.pitch+=.2*tuck
      }else if(kit.jump==='calm'){
        // Hands stay where they were. It is only a jump.
        aim(1,V(stand[0],stand[1],stand[2]),ray(stand[3],stand[4]),free*.85);aim(0,V(stand[14],stand[15],stand[16]),ray(stand[17],stand[18]),free*.85);
        b.pitch+=.25*tuck
      }else if(flipping&&kit.jump==='twirl'){for(let i=0;i<2;i++){const d=2*i-1;aim(i,V(d*.24,.4,-.3),V(d*.5,.8,-.1),tuck);feet[i].y+=.12*tuck}b.pitch+=.25*tuck}
      if(tumble)for(let i=0;i<2;i++){const d=2*i-1;aim(i,V(d*.3,.1,-.3),V(d*.85,.1,.45),free*sat(Math.abs(sin(tumble/2))*1.6))}
    }
    // Each fighter gets out of the way in their own manner. Skills with a dash keep the slide.
    const dodging=a==='dash'&&reactions.dodge(kit.dodge,{t:raw,w:dash,x:dx,z:dz,aim,feet},b);
    if(dodging)for(const k of ['spin','flip','over'])left[k]=b[k];
    else if(!(flipping&&kit.jump==='twirl'))for(const k of ['spin','flip','over']){
      left[k]=(left[k]-TAU*Math.round(left[k]/TAU))*Math.exp(-dt*30);
      if(Math.abs(left[k])<.01)left[k]=0
    }
    if(!dodging){
      for(const k of ['spin','flip','over'])b[k]+=left[k];
      // Nobody lands on their head: what is left of a roll finishes in the air.
      b.hop+=.6*sat(max(Math.abs(left.flip),Math.abs(left.over))/PI)
    }
    if(dash>0&&!dodging){
      const x=dx||.002;
      b.shift+=.138*x*dash;b.roll-=.54*x*dash;b.pitch+=.351*max(0,dz)*dash;
      b.twist+=.482*x*dash;b.drive+=.102*dz*dash;b.strideBias+=.21*dash;
      for(let i=0;i<2;i++){
        const d=i*2-1;
        aim(i,V(.426*d-.07*x,.139+.05*d,.088),V(.63*d,.126,.77),dash)
      }
      if(veil){b.pitch-=.19*dash;b.roll-=x*.21*dash}
    }
    if(mirror){
      const parry=sin(t*PI*3)*.15;b.twist=mix(b.twist,.42,guard);
      brace(V(.166,.414,-.461),V(-.88+parry,.53+parry,-.193),guard,.174)
    }else if(guard>0)perform(kit.guard,0,guard);
    if(grounded){
      // A heavy weapon settles with its owner; a light fighter floats
      // over the lead foot. Fatigue is visual and fades with real stamina.
      b.lift-=character.rock*(.5+.5*shoulderBeat)*readyWeight+.055*tired;
      b.pitch+=character.rock*1.6*shoulderBeat*readyWeight-.10*tired+character.guardLean*guard*grounded;
      b.roll-=character.weight*.85*shiftBeat*readyWeight;
      b.twist+=character.rock*1.5*shiftBeat*readyWeight;
      b.look+=character.head*.46*shoulderBeat*readyWeight;b.snap+=character.head*.37*shiftBeat*readyWeight+.05*tired;
      b.lift-=character.brace*guard*grounded;b.stance+=character.brace*.35*guard*grounded;
      // A guarded fighter tightens the grip without waving their blade.
      for(const hand of hands){hand.y+=.015*shoulderBeat*readyWeight-.035*tired}
    }
    // Sweeps have a separate wind-up, fast cut, deceleration and recovery.
    // Each strike's weapon passes the forward axis on its simulation frame.
    if(feint){
      // Halt the raised weapon, draw it close across the ribs, pull the
      // front knee back and settle. A feint never emits a damaging trail.
      const stop=pulse(0,.193,.45,1);
      b.twist+=.598*stop;b.pitch+=.16*stop;b.lift-=.136*stop;
      b.drive+=.145*stop;b.roll+=.113*stop;b.shift-=.068*stop;
      aim(1,V(.251,.474,-.316),V(.281,.921,.24),stop);
      aim(0,V(-.255,.308,-.406),V(-.966,-.128,-.243),stop)
    }
    // A queued follow-up keeps the finish of a strike as its own wind-up.
    const acting=script?(script.from?ramp(0,script.from):1)*(1-ramp(script.to,1.0001)*(1-(counter?0:flow))):0;
    if(script){
      perform(script,t,acting,attack?.028/duration:0,attack?1.35:1);
      if(attack){
        // The weight of the weapon carries the finish too far, then it comes back into the hands.
        const past=(t-primary)*duration-.05,sweep=script.sweep??=Math.sign(play(script,script.times.findLast(x=>x<.6),ahead)[6]-play(script,primary,ahead)[6]);
        if(past>0){
          const over=sweep*.4*Math.exp(-8*past)*sin(15*past)*acting;
          b.twist+=.7*over;b.roll-=.3*over;for(let i=0;i<2;i++)dirs[i].applyAxisAngle(up,over)
        }
      }
      if(script.arms&&spec.cone>0)hits.forEach((h,j)=>{
        const s=script.swing,who=script.hand[j%script.hand.length],power=pulse(h-s,h-.35*s,h+.6*s,h+1.8*s);
        for(const i of [0,1])if(who===i||who===2)trailsPower[i]=max(trailsPower[i],power)
      })
    }
    skillPoses[act]?.(b,{t,time,hits,primary,ramp,pulse,aim,brace,hands,trailsPower,pair,p});
    if(trap){trap.visible=act==='snare'&&t<primary;trap.position.copy(hands[1])}
    if(aiming){
      b.twist=mix(b.twist,-.871,aimingWeight);
      b.pitch=mix(b.pitch,-.022+.175*release,aimingWeight);
      b.roll+=.056*aimingWeight-.116*release;b.drive+=.086*release;
      const leanBack=tension*(1-air);
      b.drive+=.135*leanBack;b.shift+=.091*leanBack;
      b.pitch+=.154*leanBack;b.lift-=.05*leanBack;
      if(recoil&&!frost){b.lift-=.15*pulse(0,.092,.108,.238);b.pitch+=.14*pulse(.127,.352,.537,.826)}
      hands[0].lerp(V(-.062,.556+.056*release,-.655-.153*tension+.066*release),aimingWeight);
      hands[1].lerp(V(-.036,.536,-.394+.298*tension),aimingWeight);
      if(letGo>=0)hands[1].lerp(V(.282,.514,.111),smooth(0,.064,letGo)*aimingWeight)
      if(frost){
        const apex=pulse(.117,.387,.474,.766);
        b.pitch+=.174*release;b.roll-=.238*release;hands[0].y-=.12*apex;hands[1].y+=.05*apex
      }
    }
    if(recover>0){
      // Keep both knees flexed in flight. Height comes from the simulation.
      // On landing, absorb the last part of the drop before standing up.
      const settle=spent*(.96+.07*sin(PI*t*2)),drop=land*spent;
      b.lift-=.14*settle+.027*drop;
      b.drive-=.125*settle;b.shift-=.051*settle;
      b.pitch-=.616*settle+.096*drop;b.twist=mix(b.twist,.076,spent);
      b.roll+=.104*settle;b.stance+=.061*settle;
      b.strideBias+=.166*settle;
      b.lift-=.044*character.settle*settle;
      b.pitch-=.095*character.settle*settle;
      b.snap+=.06*character.settle*settle;
      // The weapon stays low and clear of the deck. The open hand braces
      // near the knee while the second blade of a paired set stays outside.
      aim(0,V(pair?-.416:-.236,pair?-.014:-.101,-.39),V(-.724,-.38,-.597),spent);
      aim(1,V(.451,-.034,-.426),V(.469,-.376,-.797),spent);
      if(air>.001){
        aim(0,V(-.491,.164,-.323),V(-.799,-.039,-.524),air*recover);
        aim(1,V(.513,.167,.057),V(.874,-.189,.348),air*recover);
      }
    }
    // Responses play over the outgoing attack rather than replacing its
    // contact on frame zero. The host supplies the side of the collision.
    const response=p.react||'',side=p.reactSide<0?-1:1;
    const kick=response&&!fell?slide(0,.044,.068,.24,.24-(p.reactTime||0)):0;
    if(stun){
      for(let i=0;i<2;i++)hands[i].lerp(V((2*i-1)*.456,.199,.229),stun);
      b.holds*=1-sat(2*stun);
      // A broken guard or a parried blade leaves the fighter reeling, wide open.
      const daze=a==='stun'&&p.duration>.5?pulse(.16,.38,.72,1):0;
      if(daze){
        b.pitch-=.62*daze;b.roll+=.12*sin(time*10)*daze;b.lift-=.09*daze;b.snap-=.3*daze;
        aim(1,V(.43,-.09,-.22),V(.48,(.19-b.lift)/length,-.78),daze);hands[0].lerp(V(-.4,-.05,-.2),daze)
      }
    }
    if(fell){
      // Off both feet, down in one of several ways, one bounce, then still.
      const {prone,hits:lands}=fall,knock=ease(fell/.1)*(1-dead),bounce=(hard?.1:.055)*sin(PI*sat((fell-lands)/.24)),face=prone?-1:1;
      const quiet=fall===reactions.falls.knees?.25:1;
      b.pitch+=.6*knock*quiet;b.twist-=.34*side*knock*quiet;b.roll-=.22*side*knock*quiet;b.drive+=.1*knock*quiet;
      b.lift+=(hard?.2:.06)*quiet*sin(PI*sat(fell/.4));
      if(quiet===1)for(let i=0;i<2;i++){const d=2*i-1;aim(i,V(d*.43,.5,-.4),V(d*.6,.62,-.5),ease(fell/.1))}
      fall.pose?.(b,fell,side,dead,feet,aim);
      b.lift=mix(b.lift,.2,dead)+bounce;b.drive=mix(b.drive,.3*face,dead);b.shift=mix(b.shift,0,dead);
      b.pitch=mix(b.pitch,1.46*face,dead)-1.5*bounce*face;
      b.twist=mix(b.twist,.16*side,dead);b.roll=mix(b.roll,-.12*side,dead);
      if(prone){b.look=mix(b.look,.8*side,dead);b.snap=mix(b.snap,0,dead)}
      for(let i=0;i<2;i++){
        const d=2*i-1;
        aim(i,V(d*(prone?.5:.6),.085-b.lift,prone?-.5-.2*i:.4+.16*i),V(d*.94,0,-.34),dead)
      }
      // The weapon drops flat on the deck.
      b.turned=mix(b.turned,PI/2,dead);
      if(fell>lands&&fell-dt<=lands)cue.dust=1.5
    }
    // The celebration of a match winner runs for as long as anyone looks. salute counts its seconds.
    if(ceremony){
      perform((p.party||celebration).win,partyTime(p)/100,ease(p.salute/.25))
    }else if(rest&&kit.intro)perform(kit.intro,rest,smooth(0,.15,rest));
    // The ronin sheathes his sword before a fight and after the last one.
    const sheath=arm.id==='katana'?ceremony?b.home:rest:0;
    if(sheath){
      // Flick the blade clean, carry it across and slide it home.
      const line=V(-.131,-.29,.995).normalize(),carry=smooth(.16,.34,sheath),turn=smooth(.32,.54,sheath),into=smooth(.54,.9,sheath);
      aim(1,V(.61,.2,-.32),V(.87,-.28,-.42),ceremony?0:slide(0,.1,.13,.3,sheath));
      aim(1,V(.06,.23,-.5),V(-.92,.12,-.37),carry);
      aim(1,V(-.234,.04,-.224).addScaledVector(line,-.1-.33*(1-into)),line,turn);
      hands[0].lerp(V(-.29,.03,-.2),smooth(.12,.4,sheath));b.holds*=1-smooth(0,.1,sheath);
      b.sheathed=smooth(.86,1,turn)*(1-(.33*(1-into)+.014)/1.228);
      b.twist=mix(b.twist,.62-.22*smooth(.9,1,sheath),carry);if(!ceremony){b.pitch-=.09*rest;b.lift+=.03*rest;b.snap-=.26*smooth(.55,1,rest)}
    }
    if(slump){
      b.pitch-=.24*slump;b.lift-=.05*slump;b.snap-=.42*slump;
      aim(1,V(.37,-.03,-.27),V(.34,-.8/length,-.75),slump);hands[0].lerp(V(-.33,-.06,-.1),slump);b.holds*=1-slump
    }
    blade.scale.y=1-b.sheathed;blade.position.y=.146*b.sheathed;
    if(kick){
      const k=side*kick;
      if(response==='hit'||response==='heavy'){
        const force=kick*(response==='heavy'?1.34:.81);
        b.shift+=side*.105*force;b.pitch+=.284*force;b.twist+=side*.431*force;
        b.roll-=side*.264*force;b.lift-=.116*force;b.drive+=.099*force;
        hands[side>0?1:0].y+=.197*force;b.snap+=.5*force
      }else if(response==='block'){
        b.lift-=.123*kick;b.pitch-=.244*kick;b.drive+=.131*kick;b.twist-=.193*k;
        for(const h of hands){h.z+=.154*kick;h.y-=.045*kick}
      }else if(response==='parry'){
        b.twist+=.497*k;b.roll+=.151*k;b.drive-=.117*kick;
        for(const h of hands){h.x+=.159*k;h.y+=.151*kick;h.z-=.13*kick}
        dirs[1].lerp(V(-.56*side,.743,-.399),kick).normalize()
      }else if(response==='deflect'||response==='rebound'){
        const deflect=response==='deflect',w=kick*(deflect?1:.72);
        b.drive+=.117*w;b.roll+=.239*w*side;b.twist-=.472*w*side;b.pitch+=.224*w;
        const i=pair&&side<0?0:1;
        aim(i,V((i?.49:-.49),deflect?.898:.71,-.196),V(side*.66,.755,deflect?.291:-.196),w);
        trailsPower[i]*=1-kick
      }
    }
    // The rest of a blow. The engine's stun ends sooner, so this lies over whatever the fighter does next and never delays it.
    const since=p.struck?time-p.struck.at+1/60:9;
    if(since>0&&since<.8&&!fell&&!dash&&!ceremony){
      const {heavy,blocked,attackYaw}=p.struck,turn=(attackYaw??yaw+PI)-yaw,
        force=(blocked?.42:heavy?1.4:p.struck.arrow?.7:1)*(a==='swing'||a==='skill'?.4:1)*(1-.5*air),
        now=jolt(since)*force,late=jolt(since-.045)*force,shake=.03*force*sin(130*since)*(1-ease(since/.11)),
        // Where the blow pushes: across, and back (+1) or forward when it came from behind.
        across=-sin(turn),away=-cos(turn);
      b.drive+=.13*now*away;b.shift+=.13*now*across+shake;b.lift-=.13*max(0,late);
      b.roll-=.3*now*across;b.stance+=.05*max(0,now);
      const loose=max(0,late)*(blocked?0:1);
      for(let i=0;i<2;i++){
        const d=2*i-1;
        hands[i].x+=.13*d*loose;hands[i].y+=(.1+.12*(d===side))*loose;hands[i].z+=(blocked?.2:.1)*late
      }
      reactions.flinch(p.struck,p.i||0,b,{now,late,side,away,aim,feet});
      b.holds*=1-min(1,1.5*loose);b.pitch=max(-.95,min(b.pitch,.95))
    }
    hip.position.set(b.shift,b.lift,b.drive);
    base.rotation.set(tumble+b.over,b.spin,b.flip,'YXZ');
    base.position.set(0,b.hop,0);
    // Somersaults pivot around the hips.
    const rolling=tumble||b.over||b.flip;
    if(rolling){const c=V(0,b.lift*base.scale.y,0);base.position.add(c).sub(c.clone().applyQuaternion(base.quaternion))}
    chest.rotation.set(b.pitch,b.twist,b.roll,'YXZ');
    pelvis.rotation.set(mix(.3,.94,dead)*b.pitch,.45*(b.twist-neutral),.42*b.roll,'YXZ');
    skirt.rotation.set(.3*(flareZ.x-leanZ.x)+.045*step*rush+.1*tuck,0,.3*(leanX.x-flareX.x));
    skirt.scale.set(1+.17*drop+.05*tuck,1-.16*drop,1+.17*drop+.05*tuck);
    // Composed fighters glance at the camera. The ronin keeps his hat down.
    const seen=index?.85*rest*(1-smooth(1.2,1.9,Math.abs(p.gaze||0))):0;
    head.rotation.set(-.067-.498*b.pitch*(1-.72*dead)-.352*spent+b.snap,mix(-b.twist*.682+.4*side*max(0,kick&&b.snap)*(1-rest),max(-.95,min(.95,(p.gaze||0)-b.twist)),seen)+b.look,-.376*b.roll+.032*breath);
    if(fade<1&&from){
      hip.position.lerp(from.hip,1-fade);
      chest.quaternion.slerp(from.body,1-fade);head.quaternion.slerp(from.head,1-fade);
      for(let i=0;i<2;i++){
        hands[i].lerp(from.hands[i],1-fade);dirs[i].lerp(from.dir[i],1-fade).normalize()
      }
    }
    const magic=finisher?pulse(.05,.286,frost?.47:.692,frost?.676:.957):0;
    for(const part of chargeParts){
      part.visible=magic>.01;
      if(!part.visible)continue;
      part.children[0].material.opacity=magic*(.81+.168*sin(t*53));
      const width=magic*(.94+.122*cos(t*42));
      if(frost){part.rotation.z=t*5.69;part.scale.set(width,width,1)}
      else{part.rotation.y=t*(style===0?11:6);part.scale.set(width,1,width)}
    }
    mat.emissive.setRGB(hit*.85+.048*guard+magic*charm.r,hit*.31+(mirror?.099:.007)*guard+magic*charm.g,hit*.196+(mirror?.148:.012)*guard+magic*charm.b);
    glint.visible=p.counter>0&&!dead;
    if(glint.visible){
      glint.material.opacity=sat(p.counter*9);
      glint.rotation.z=time*6.8;
      glint.scale.setScalar(1.03+.169*sin(time*25))
    }
    const whirl=Math.abs(b.spin-lastSpin)>.004;lastSpin=b.spin;
    // Lock the sole through the stance part of each stride. The return
    // phase lifts the trailing heel and travels forward on a curved path.
    for(let i=0;i<2;i++){
      const {d,thigh,shin,foot}=limbs[i];
      const phase=(gait+.5*i)%1, planted=character.plant, swing=sat((phase-planted)/(1-planted)),
        liftFoot=sin(PI*swing)**2*motion,
        travel=(phase<planted?planted*.5-phase:(ease(swing)-.5)*planted)*stride*motion,
        // Roll from the toe-off through a lifted toe to the heel strike.
        toe=.32*motion*(phase<planted?1-sat(phase/.07):smooth(.66,1,swing))-1.05*liftFoot*(1-.55*swing);
      const width=.218+stand[23]+b.stance;
      const ankle=V(d*width+travel*headingX*.57,
        .12+liftFoot*(.144+.094*motion)*knee+.17*rush*sin(PI*sat(swing*1.3)),
        -d*(stand[24]*(1-motion)+b.strideBias)+travel*headingZ).add(feet[i]);
      if(dash&&!dodging){
        // Push off one foot and slide on the other, split along the escape line.
        const lead=(Math.abs(dx)>.35?d*dx>0:i===1)?1:-1;
        ankle.x+=.35*dx*lead*dash;ankle.z+=(.37*dz*lead+.05*d)*dash;if(lead<0)ankle.y+=.11*dash
      }
      // Trail the legs on takeoff, tuck at the top, then reach for the deck.
      const leap=air-free;
      ankle.y+=leap*(i?.131:.294)+tuck*(i?.27:.38)-.045*free*max(0,rise)-.03*drop;
      ankle.z+=leap*(i?.163:-.223)+.2*free*max(0,rise)+tuck*(i?.13:-.17)-(i?.06:.21)*drop;
      if(a==='stun'){
        // Catch the push with two quick steps back, inside 0.3 s even when dazed for longer.
        const q=sat((raw*max(1,(p.duration||0)/.3)-(i===(side>0?1:0)?0:.44))/.52),up=sin(PI*q);
        ankle.y+=.17*up;ankle.z+=.24*ease(q)-.05
      }
      if(slam||script?.arms&&script.step){
        // Step into the blow. The other leg pushes from behind.
        const far=(script?script.step:1.3)*(attack?1.35:1),stepIn=primary*(primary>.5?.703:.796),plant=pulse(.008,stepIn,primary>.5?.722:.618,.972);
        if(i===(script?script.lead:1)){
          ankle.y+=(.163*pulse(.012,stepIn*.53,stepIn*.63,stepIn)+.082*pulse(.74,.809,.855,.965))*min(1.2,far);
          ankle.z-=plant*.178*far
        }else{
          ankle.z+=plant*.171*far;ankle.y+=.066*plant*far
        }
      }
      if(twin)ankle.y+=.157*(i?pulse(.008,.098,.147,.242):pulse(.318,.421,.488,.567));
      if(feint&&i===1){
        ankle.y+=.123*pulse(.019,.227,.353,.729);ankle.z+=.178*pulse(.027,.38,.507,.949)
      }
      if(dance)ankle.y+=.077*max(0,d*sin(b.spin));
      if(horon)hits.forEach((h,k)=>{if(k%2===i)ankle.y+=.24*pulse(h-.18,h-.08,h-.05,h)});
      if(zip){const k=pulse(.34,primary-.04,.75,.95);ankle.z-=(i?.88:.76)*k;ankle.y+=(i?.5:.37)*k;ankle.x*=1-.4*k}
      if(snare&&i===0)ankle.z+=.244*pulse(0,.26,.61,.928);
      if(fell){
        if(fall!==reactions.falls.knees){ankle.y+=.42*sin(PI*sat((fell-.08)/.4))*(1-.4*dead);ankle.z-=(fall.prone?-.1:.2)*sat(fell/.3)*(1-dead)}
        ankle.lerp(fall.prone?V(.17*d,.12,i?.62:.56):V(.2*d,i?.11:.115,i?-.5:-.26),dead)
      }
      // Keep a planted sole at a fixed arena coordinate through torso
      // rotation and root motion. Release on toe-off or beyond leg reach.
      const legPart=limbs[i],angle=yaw+b.spin,c=cos(angle),s=sin(angle);
      const footYaw=-d*.18-.3*motion*headingX;
      let localYaw=footYaw;
      if(ankle.y>.126||dance||whirl||rolling||fell||air||dash||b.hop>.004||!Number.isFinite(p.x)||!Number.isFinite(p.z))
        legPart.pin=null;
      else{
        const x=ankle.x*base.scale.x,z=ankle.z*base.scale.z;
        const tx=p.x+c*x+s*z,tz=p.z+c*z-s*x;
        const pin=legPart.pin??={x:tx,z:tz,yaw:angle+footYaw};
        const diff=pin.yaw-angle-footYaw,delta=Math.atan2(sin(diff),cos(diff));
        // A rival circling a stationary player can turn the root through
        // 180°. Step around one foot at a time before the ankles cross.
        // A teleport, e.g. a new round, starts with fresh ground contacts.
        if(Math.hypot(pin.x-p.x,pin.z-p.z)>1.1||Math.abs(delta)>1.39){
          legPart.pin={x:tx,z:tz,yaw:angle+footYaw}
        }else{
          if(!pin.turn&&motion<.12&&!limbs[1-i].pin?.turn&&
              (Math.abs(delta)>.55||a==='idle'&&Math.hypot(tx-pin.x,tz-pin.z)>.172))pin.turn=.001;
          if(pin.turn)pin.turn=min(1,pin.turn+dt/.118);
          const w=ease(pin.turn||0),ax=pin.x-p.x,az=pin.z-p.z;
          ankle.x=mix((ax*c-az*s)/base.scale.x,ankle.x,w);
          ankle.z=mix((ax*s+az*c)/base.scale.z,ankle.z,w);
          ankle.y+=.091*sin(PI*w);
          localYaw+=max(-.57,min(.57,delta))*(1-w);
          if(w===1)legPart.pin={x:tx,z:tz,yaw:angle+footYaw}
        }
      }
      ankle.sub(hip.position);
      const socket=V(.119*d,0,0);
      const leg=ankle.clone().sub(socket);
      const span=Math.sqrt(max(.001,.867**2-leg.y**2));
      if(Math.hypot(leg.x,leg.z)>span){
        const q=span/Math.hypot(leg.x,leg.z);ankle.x=socket.x+leg.x*q;ankle.z=leg.z*q;
        if(legPart.pin){
          const u=(ankle.x+hip.position.x)*base.scale.x,v=(ankle.z+hip.position.z)*base.scale.z;
          legPart.pin.x=p.x+u*c+v*s;legPart.pin.z=p.z+v*c-u*s
        }
      }
      chain(thigh,shin,socket,ankle,V(.363*d,0,-1).lerp(fall.prone?V(d,.15,-.1):V(.25*d,1,-.1),dead),.438,.414);
      foot.position.copy(ankle);
      foot.rotation.set(toe-.405*(air-free)-.75*free*max(0,rise)-.3*tuck+.2*drop+(fall.prone?-1.2:i?1.15:.05)*dead,localYaw,0,'YXZ');
      foot.userData.planted=!!legPart.pin&&!legPart.pin.turn;
    }
    // The right hand first: it carries the weapon that the left one may hold on to.
    const away=aiming||snare||crown||camp||zip||nap||b.freed>.5;
    // Use the actual blended, scaled hip rather than the target pose's height.
    // In a guard break the blend can be lower than the target for several frames.
    const floor=(.02-(p.y||0)-base.position.y)/base.scale.y-hip.position.y;
    for(let i=1;i>=0;i--){
      const {d,arm:upper,fore,hand}=limbs[i],weapon=i?sword:offhand;
      if(!i&&b.holds>.001&&!away)hands[0].lerp(corner.set(0,min(b.along,.9*length),0).applyQuaternion(sword.quaternion).add(sword.position),b.holds);
      const shoulder=V(d*.243,.552,0).applyQuaternion(chest.quaternion);
      const reach=hands[i].clone().sub(shoulder),dist=reach.length();
      if(dist>.629)hands[i].copy(shoulder).addScaledVector(reach,(.629+.072*Math.tanh((dist-.629)/.072))/dist);
      if(weapon&&(!away||zip)){
        const power=trailsPower[i],radius=spec?.reach||length*2,times=hits.length?hits:[primary];
        let separation=Infinity;
        if(power>0)for(let j=0;j<times.length;j++){
          const who=script?script.hand[j%script.hand.length]:pair&&(twin||dance)?1-j%2:2;
          if(who===i||who===2||!pair)separation=min(separation,Math.abs(t-times[j])*duration)
        }
        const correction=1-smooth(.0001,counter?.041:.065,separation);
        const extension=1-smooth(.014,counter?.069:.106,separation);
        if(correction>0){
          const target=V(0,1.05,-radius).applyAxisAngle(up,-b.spin).divide(base.scale)
            .sub(hip.position).sub(hands[i]).normalize();
          dirs[i].lerp(target,correction).normalize()
        }
        // Its edge leads through the plane of the nearest cut of this hand.
        let planes=null;
        if(script?.arms&&spec.cone>0&&acting>0)planes=cuttingPlanes(script,hits).map((n,j)=>[n,hits[j],script.hand[j%script.hand.length]]).filter(([,,who])=>who===i||who===2||!pair);
        for(let n=0;n<4;n++){
          wield(weapon.quaternion,dirs[i],i?b.turned:-b.turned);
          if(planes?.length){
            let j=0;while(j<planes.length-1&&t>(planes[j][1]+planes[j+1][1])/2)j++;
            const [plane,h]=planes[j],near=planes[t<h?j-1:j+1];
            wield(lead,dirs[i],i?b.turned:-b.turned,plane);
            if(near)lead.slerp(wield(lead2,dirs[i],i?b.turned:-b.turned,near[0]),.5-.5*sat(Math.abs(t-(h+near[1])/2)/.07));
            weapon.quaternion.slerp(lead,acting)
          }
          // Nothing sticks in the deck. Raise the end that would.
          let deep=1e-4,end=0;
          if(!rolling)for(const q of corners){
            const under=floor-hands[i].y+dirs[i].y*b.grip-corner.copy(q).applyQuaternion(weapon.quaternion).y;
            if(under>deep){deep=under;end=q.y-b.grip}
          }
          if(deep===1e-4)break;
          if(Math.abs(end)<.3||n===2)hands[i].y+=deep;
          else{dirs[i].y+=deep/end;dirs[i].normalize()}
        }
        weapon.position.copy(hands[i]).addScaledVector(dirs[i],-b.grip);
        // The final orientation is the one visible to the player. Ensure even
        // an interruption on the last iteration leaves the whole weapon clear.
        if(!rolling){
          let raise=0;
          for(const q of bounds)raise=max(raise,floor-weapon.position.y-corner.copy(q).applyQuaternion(weapon.quaternion).y);
          weapon.position.y+=raise;hands[i].y+=raise
        }
        if(i)hands[1].y+=b.pick;
        trails[i](clock,dt,weapon,power,radius,extension,correction)
      }else if(weapon)trails[i](clock,dt,null,0);
      if(weapon&&away){
        // Busy hands: the weapon hangs across the back. The kick at the end of a Zip Line still leaves its trail.
        wield(weapon.quaternion,dirs[i].clone().set(d*.56,.82,.05).normalize(),PI/2);
        weapon.position.copy(belt).applyQuaternion(weapon.quaternion).negate().add(V(0,.33,.25+box.max.x+(i?0:.03))).applyQuaternion(chest.quaternion);
        weapon.quaternion.premultiply(chest.quaternion)
      }
      chain(upper,fore,shoulder,hands[i],V(d*.69,aiming&&i?.44:-.99,.71),.343,.316);
      hand.position.copy(hands[i]);hand.quaternion.copy(fore.quaternion);
      lastHands[i].copy(hands[i]);lastDir[i].copy(dirs[i]);
    }
    forged[0]?.flex?.(b.open);forged[1]?.flex?.(b.open);
    sword.visible=!(aiming&&bladed);
    bow.visible=aiming||style<2&&!bladed&&!laden;
    if(aiming){
      bow.position.copy(hands[0]);bow.rotation.set(frost?-.431*air:.126*release,0,frost?-.96*air:volley?1.01:recoil?-.572:.117)
    }else{
      bow.position.set(.067,.364,.323).applyQuaternion(chest.quaternion);
      bow.rotation.set(0,PI,-.928);bow.quaternion.premultiply(chest.quaternion)
    }
    // Turn each palm so its fingers close around what it holds.
    for(const [i,{hand,fore}] of limbs.entries()){
      const held=aiming?1:away?0:i||pair?1:b.holds;
      if(!held)continue;
      const grip=V(0,1,0).applyQuaternion((aiming?bow:i?sword:offhand||sword).quaternion),wrist=V(0,1,0).applyQuaternion(fore.quaternion);
      grip.addScaledVector(wrist,-.6*grip.dot(wrist)).normalize();wrist.addScaledVector(grip,-wrist.dot(grip));
      if(wrist.lengthSq()>.01)hand.quaternion.slerp(half.setFromRotationMatrix(turn.makeBasis(grip,wrist.normalize(),V().crossVectors(grip,wrist))),held)
    }
    if(regalia){
      // In the ceremony she lifts the crown herself: from her hands to her head
      const crowning=ceremony&&(p.party||celebration).win===kit.win,held=crowning?b.freed*(1-b.home):0;
      regalia.visible=p.boost>0||rest>.4||crowning&&b.freed>.5;regalia.position.copy(crownRest);regalia.scale.setScalar(held?ease(2*b.freed-1):1);
      if(held>.001){
        root.updateMatrixWorld(true);
        const between=lastHands[0].clone().add(lastHands[1]).multiplyScalar(.5);between.y+=.06;
        regalia.position.lerp(regalia.parent.worldToLocal(limbs[0].hand.parent.localToWorld(between)),held)
      }
    }
    const nock=V(0,0,aiming?.199+.492*tension+.033*sin(85*letGo)*release:.186);
    arrow.visible=aiming&&letGo<0;arrow.position.copy(nock);
    for(let i=0;i<2;i++){
      if(fan[i])fan[i].visible=volley;
      const line=nock.clone().sub(ends[i]);strings[i].scale.y=line.length();
      strings[i].quaternion.setFromUnitVectors(up,line.normalize())
    }
    if(headwear)headwear.visible=!regalia?.visible;
    for(const move of alive)if(typeof move==='function')move(time);
    drape(time,dt);
    if(!seekSample)looks.feel(feeling(p,act),cut?0:dt)
  }
  pose({action:'idle'},0,0);
  return {hairs:looks.hairs,feel:looks.feel,root,pose,cue,voice:arm.voice,celebration}
}
;
