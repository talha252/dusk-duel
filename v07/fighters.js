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
        float n=exp2(3.+6.*g),h=saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));
        reflectedLight.directSpecular+=directLight.color*pow(h,n)*(n+8.)*.011*g*smoothstep(-.05,.25,d)*mix(vec3(.55),material.diffuseColor*2.2,metal());`))
      .replace('#include <normal_fragment_maps>',`
        // Pores and threads fade out before they get smaller than a pixel.
        float px=length(fwidth(vRest)),fine=1.-smoothstep(.0012,.0036,px),pore=skinny();
        float thread=step(-.01,vAux.y)*step(vAux.y,.45)*(1.-smoothstep(.16,.36,vAux.x));
        float grain=noise(vRest*mix(vec3(420.,130.,420.),vec3(330.),pore))-.5;
        diffuseColor.rgb*=1.+fine*grain*(pore*.07+thread*(.1+vAux.y));
        diffuseColor.rgb*=1.+pore*.09*(noise(vRest*46.)-.5);
        float bump=fine*grain*(pore*.00014+thread*.0008);
        vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1)*faceDirection;
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2));`)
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
    kit=moves[own],arm=worn('weapon')||arms[own],celebration=worn('victory')||{name:roster[hero].victory.name,win:kit.win},pair=!!kit.pair,stand=play(kit.stand,0,new Float64Array(channels)),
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
  const person=createPerson(index,mat,lite,made&&{...made,twin:style===2,crown:own===3||skills[1].id==='promotion'},outfit);
  // Silk cords hold the plates together.
  function lace(y,h,w,d,n,x=0,w2=w,d2=d){
    if(!lite)for(let i=0;i<n;i++){const a=TAU*(i+.5)/n,p=(k,r,q)=>V(x+(r+.0045)*sin(a),y+k*h,(q+.0045)*cos(a));rod(p(0,w,d),p(1,w2,d2),.0068,ribbon,.0068,4)}
  }
  if(clad)person.torso(chest);else{
  // Layered wrap, breastplate and straps.
  band(.01,.36,.17,.129,shade,.24,.147);
  band(.37,.218,.24,.147,cloth,.282,.15);
  band(.588,.107,.282,.15,silk,.14,.103);
  for(const d of [-1,1])rod(V(d*.2,.21,.074),V(-d*.174,.638,.102),.043,leather,.036,4);
  for(let i=0;i<4;i++){
    const w=.20+i*.016, y=.112+i*.079;
    band(y,.081,w,.154,dark,w-.005,.15);
    band(y,.009,w+.004,.158,i===3?trim:steel);
    for(const s of [-1,1])patch(s*.091,y+.037,-.15,.009,.019,ribbon);
    if(i)lace(y-.02,.052,w,.156,14)
  }
  band(.426,.137,.257,.163,yura?mid:dark,.26,.155);
  band(.556,.013,.262,.161,trim);band(.423,.011,.266,.171,trim,.265,.17);
  patch(0,.49,-.164,.059,.062,gold);patch(0,.49,-.165,.038,.041,dark);
  band(.57,.173,.093,.088,ink)
  }
  // The fast ones keep their bow out of sight until they draw it. Everyone else carries it on the back,
  // unless something from the market already hangs there.
  if(laden);else if(style<2){
  const q0=V(-.075,.021,.162), q1=V(.274,.625,.203);
  rod(q0,q1,.073,leather,.098,8);
  rod(V(.25,.581,.2),q1,.105,trim,.104,8);
  for(let i=0;i<5;i++){
    const a=V(.25+.049*cos(i*2.5),.576,.211+.049*sin(i*2.5)),
      b=V(.405+.043*cos(i*2.5),.812+.04*sin(i*11)+(yura?.167:0),.225+.057*sin(i*2.5)),
      e=b.clone().lerp(a,.39);
    rod(a,b,.005,trim,.005,4);rod(e,b,.022,i%2?ribbon:gold,.012,4)
  }} else if(index===2){
    // Crossed blade sheaths below the tips of the scarf.
    for(const d of [-1,1]){
      const a=V(-d*.26,.027,.18),b=V(d*.32,.664,.194);
      rod(a,b,.052,d>0?shade:mid,.049);
      for(const t of [.02,.23,.79,.956])rod(a.clone().lerp(b,t),a.clone().lerp(b,t+.049),.054,trim)
    }
    patch(0,.33,.25,.096,.101,trim);patch(0,.33,.252,.071,.073,shadow);
    patch(0,.33,.254,.033,.056,sun)
  }
  if(!guest){
    // Thick knotted cloth scarf.
    band(.61,.109,.189,.152,shadow,.172,.141,0,0,12);
    band(.638,.074,.184,.154,ribbon,.192,.164,0,0,12);
    band(.695,.035,.194,.165,sun,.17,.15,0,0,12);
    band(.635,.087,.085,.062,ribbon,.066,.073,-.118,.145,6)
  }
  bake(chest);
  // Split overskirt, layers of black silk and braided belt.
  if(clad)person.skirt(skirt);else band(-.25,.32,.289,.219,mid,.19,.131,0,0,14);
  if(!clad)for(const s of [-1,1]){
    const a=V(s*.205,.049,.108),b=V(s*.018,.049,.149),c=V(s*.055,-.363,.233),d=V(s*.263,-.319,.151);
    quad(a,b,c,d,cloth);rod(d,c,.009,trim);
    rod(c,b,.006,silk);
    patch(.142*s,-.239,.218,.038,.06,yura?mid:trim)
  }
  if(!clad)bake(skirt);
  band(.012,.114,.216,.166,leather,.208,.162);
  for(const y of [.012,.112])band(y,.012,.22,.17,trim);
  band(.053,.039,.223,.173,ribbon);
  for(const d of [-1,1]){patch(0,.07,d*.169,.063,.063,gold);patch(0,.07,d*.17,.039,.041,ink)}
  // Lacquered scabbard for the ronin's sword and the queen's rapier, and his companion knife.
  for(let i=0;i<2;i++)if(i?index===0:arm.id==='katana'||own===3){
    const a=V(-.234-i*.046,.04-i*.044,-.224),b=V(-.365-i*.046,-.25+i*.14,.771-i*.396);
    rod(a,b,.035,ink,.026,8);rod(a.clone().lerp(b,-.006),a.clone().lerp(b,.077),.037,trim);
    rod(b.clone().lerp(a,.036),b.clone().lerp(a,-.006),.029,trim);
    if(i){rod(a,V(-.255,.033,-.425),.021,leather);rod(a,V(-.281,.00,-.24),.057,trim)}
  }
  bake(pelvis);
  const looks=index===2?person.fox(head):person.head(head,hat),regalia=looks.crown,crownRest=regalia?.position.clone();
  if(!guest&&(index===2||!hat)){
  if(index===2){
    // Porcelain kitsune mask. Two folded ears, carved muzzle and long eyes.
    band(-.028,.12,.078,.103,ink,.134,.129);
    band(.086,.156,.134,.129,ink,.143,.141);
    band(-.014,.149,.105,.107,mid,.191,.15,0,.022);
    band(.135,.123,.191,.15,shade,.14,.138,0,.022);
    band(.258,.054,.14,.138,mid,.043,.061,0,.022);
    for(const d of [-1,1]){
      for(let j=0;j<5;j++){
        const a=V(d*(.05+j*.031),.215-j*.032,.075),b=V(d*(.075+.036*j),.112-.06*j,.235-.01*j);
        rod(a,b,.058,j%2?shade:mid,.006,8)
      }
      rod(V(d*.185,.09,-.04),V(d*.021,.132,.191),.0085,ribbon);rod(V(d*.185,.09,-.04),V(d*.2,-.06,-.03),.006,ribbon,.006);
      band(-.1,.05,.004,.004,ribbon,.014,.014,d*.2,-.03,8)
    }
    patch(0,.132,.194,.04,.056,sun)
  } else if(index===1) {
    person.hood(head);patch(0,.053,.24,.033,.056,trim)
  } else {
    // Woven kasa. Alternating wedges and concentric bindings show the weave.
    const n=48, rim=loop(.202,.462,.462,n), cap=loop(.402,.065,.065,n);
    stitch(rim,cap,[0xe9a649,0xd18a3a,0xe0a047,0xd9973c],false);
    stitch(loop(.181,.461,.461,n),rim,0x70311d,false);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      tri(rim[i],V(0,.251,0),rim[j],wood);
      if(i%3===0)rod(rim[i],cap[i],.004,0xffcd75,.003,4)
    }
    band(.175,.009,.464,.464,trim,.466,.466,0,0,n);
    band(.200,.01,.465,.465,gold,.451,.451,0,0,n);
    band(.237,.012,.397,.397,wood,.375,.375,0,0,n);
    band(.372,.019,.13,.13,leather,.093,.093,0,0,24);
    band(.387,.026,.098,.098,trim,.048,.048,0,0,16);
    band(.413,.014,.048,.048,dark,.034,.034,0,0,12);
    for(const s of [-1,1])rod(V(s*.2,.2,-.02),V(s*.118,.03,-.03),.005,ribbon);
  }
  bake(head)
  }
  // Goods for the head and the back. What a build returns moves its parts with the time.
  const tools=workshop(mat,lite),alive=[],headwear=hat&&group(head);
  if(index===2&&worn('face')){
    // Another mask takes the place of the fox. Behind it there are only two eyes.
    looks.mask.visible=false;Object.assign(looks.fit,{eye:V(.0505,.122,-.076),nose:V(0,.072,-.165),lip:V(0,.03,-.145)});
    for(const d of [-1,1])tools.ball(1,glow,'glow',{at:[d*.05,.122,-.128],size:[.02,.0085,.012],turn:[0,-d*.3,d*.3]});tools.bake(head)
  }
  const {core,size,eye}=looks.fit;
  if(hat){
    // Hats are made for one head size, with their origin where the brim sits.
    headwear.position.copy(core).add(V(0,.45*size.y+.6*looks.fit.tall,-.002));headwear.rotation.x=-.1;headwear.scale.set(size.x/.124,size.y/.155,1.28);
    alive.push(hat.build(tools,headwear))
  }
  if(worn('face')){
    // Glasses are 9 cm wide from eye to eye. What sits on the nose or the lip gets a place of its own.
    const g=group(head,0,eye.y,eye.z),{spot,build}=worn('face');g.scale.setScalar(Math.abs(eye.x)/.045);
    if(spot)g.position.copy(looks.fit[spot]);alive.push(build(tools,g))
  }
  const cape=worn('back')?.cape;
  if(laden&&!cape)alive.push(worn('back').build(tools,group(chest,0,.4,guest||clad?.215:.2)));
  // Separate leg, foot, arm and glove meshes, all pivoting around real joints.
  const limbs=[];
  for(const d of [-1,1]){
    const thigh=group(hip), shin=group(hip), foot=group(hip), arm=group(hip),
      fore=group(hip),hand=group(hip);
    if(clad)person.leg(thigh,shin,foot,d);else{person.shoe(foot);
    band(-.447,.385,.144,.155,yura?mid:dark,.122,.124);
    band(-.47,.088,.102,.11,mid,.152,.158);
    for(let j=0;j<(index===2?2:4);j++){
      const y=-.337+j*.078,x=d*(.076-j*.003);
      band(y,.079,.136,.186,yura?cloth:mid,.12,.165,x,0,8);
      band(y-.003,.012,.138,.188,j===0?trim:yura?shade:steel,.137,.185,x,0,8);
      if(j)lace(y-.022,.05,.135,.185,9,x)
    }
    bake(thigh);
    band(-.413,.414,.068,.078,ink,.111,.111);
    band(-.306,.27,.083,.101,steel,.126,.134,0,-.01,8);
    for(const j of [-.316,-.258,-.072])band(j,.026,.094+(j+.3)*.17,.11+(j+.3)*.15,j===-.072?trim:leather,undefined,undefined,0,-.009,8);
    bake(shin);
    }
    if(clad)person.limb(arm,fore,hand,d);else{
      band(-.343,.317,.103,.109,yura?shade:mid,.105,.123);
      band(-.357,.078,.1,.104,leather,.111,.118);
      band(-.052,.144,.13,.143,cloth,.075,.091);
      for(let j=0;j<(index===2?1:3);j++){
        const y=-.171+.077*j, x=d*.044;
        band(y,.081,.114,.142,yura?cloth:index===2?mid:dark,.097,.131,x,0,8);
        band(y-.003,.015,.116,.144,j===0?trim:steel,.112,.143,x,0,8);
        if(j)lace(y-.022,.05,.113,.141,8,x)
      }
      bake(arm);
      band(-.3,.315,.054,.066,ink,.086,.089);
      band(-.261,.208,.068,.075,dark,.099,.108);
      for(const y of [-.273,-.201,-.142,-.071]){
        const w=.072+(y+.27)*.147;
        band(y,.014,w,w+.01,y===-.201||y===-.142?steel:trim)
      }
      bake(fore);
      band(.036,.03,.05,.055,dark,.062,.067);band(.062,.012,.066,.071,trim);bake(hand);person.palm(hand,d)
    }
    hand.name=d>0?'Right hand':'Left hand';
    foot.name=d>0?'Right sole':'Left sole';
    limbs.push({d,thigh,shin,foot,arm,fore,hand,pin:null})
  }
  if(outfit?.build)alive.push(outfit.build(tools,{chest,skirt,arms:limbs.map(l=>l.arm),fores:limbs.map(l=>l.fore)}));
  // Weapons come from arms.js: the grip at the origin, the tip along local +Y, the edge towards -Z.
  const length=arm.long,[offhand,sword]=[pair,true].map(held=>held?group():null);
  const forged=[offhand,sword].map(g=>g&&arm.build(tools,g)),blade=sword.getObjectByName('Blade');
  alive.push(...forged);
  // The box around a weapon keeps it above the deck, and centres it on the back while the hands are busy.
  const box=new T.Box3().setFromObject(sword),belt=box.getCenter(V());
  for(const g of [sword,offhand])if(g)hip.add(g);
  let trap;
  if(yura){
    trap=group(hip);
    band(-.032,.064,.14,.14,steel,.143,.143,0,0,6);
    band(-.011,.022,.149,.149,sun,.149,.149,0,0,6);
    for(let i=0;i<6;i++)rod(V(),V(.178*sin(i*PI/3),.07,.178*cos(i*PI/3)),.049,gold,.002,4);
    bake(trap)
  }
  const bow=group(hip), ends=[],bladed=arm.id==='frostbow';
  if(bladed){arm.build(tools,bow,true);for(const s of [-1,1])ends.push(V(0,.84*s,.17))}
  else for(const s of [-1,1]){
    const path=[[0,0],[.164,.008],[.342,.042],[.552,.155],[.714,.206],[.807,.182]].map(([y,z])=>V(0,y*s,z));
    for(let j=0;j<5;j++){
      const w=.029-j*.004;
      rod(path[j],path[j+1],w,j===0?leather:j===4?trim:yura?mid:wood,w-.004);
      rod(path[j],path[j].clone().lerp(path[j+1],.133),w+.003,trim,w+.002)
    }
    ends.push(path[5]);
  }
  if(!bladed)bake(bow);
  const strings=ends.map(e=>{
    rod(V(),up,.003,gold,.003,4);const m=bake(bow);m.position.copy(e);return m
  });
  const arrow=group(bow);
  rod(V(),V(0,0,-.979),.009,trim);rod(V(0,0,-.954),V(0,0,-1.066),.035,steel,0,4);
  rod(V(0,0,-.025),V(0,0,-.126),.027,ribbon,.012,4);
  const shaft=bake(arrow),fan=[];
  if(yura)for(const d of [-1,1]){
    const m=shaft.clone();m.rotation.y=.17*d;fan.push(m);arrow.add(m)
  }
  // Scarves, sashes and long hair are chains in arena space. A breeze streams
  // them behind the fighter. Dashes, spins and falls pull them along.
  // Each column across a strand: offset, colour, colour at the tip, depth.
  const cloth4=[[-1,shadow],[-.78,ribbon],[.77,ribbon],[1,sun]];
  const strands=person.tresses?person.tresses.map(q=>({...q,on:head})):guest?[
    {side:.3,long:.84,wide:.058,x:.09},{side:-.1,long:.66,wide:.05,x:.06}
  ].map(({x,...q})=>({...q,on:pelvis,pin:V(x,.07,.173),cols:cloth4,tip:.12,weight:20,clear:0})):[0,1].map(j=>(
    {on:chest,pin:V(-.121,.687,.166),side:index===2&&j?.52:-.38,long:index===2?(j?1.316:1.524):(j?.878:1.19),
      wide:j&&index!==2?.046:.076,cols:cloth4,tip:.318,weight:12,clear:.24}));
  if(cape)strands.push({on:chest,pin:V(0,.655,.15),side:0,long:1.24,wide:.235,cols:cape,tip:-.5,weight:40,clear:.27,flat:true});
  const tails=[],banner=group(root),knot=V(),along=V(),flat=V(),wide=V(),move=V(),wind=V();
  banner.matrixAutoUpdate=false;
  for(const [j,strand] of strands.entries()){
    const geo=new T.BufferGeometry(), steps=14, n=strand.cols.length, count=(steps+1)*n;
    const pos=new T.BufferAttribute(new Float32Array(count*3),3), nor=strand.hair&&new T.BufferAttribute(new Float32Array(count*3),3), tint=[],ind=[];
    for(let i=0;i<=steps;i++){
      for(const [,c,end=c] of strand.cols){
        const soft=strand.hair||strand.flat,h=new T.Color(!soft&&i===steps-2?sun:c).lerp(new T.Color(end),soft?i/steps:0);tint.push(h.r,h.g,h.b)
      }
      if(i>0)for(let k=0;k<n-1;k+=nor?2:1){const a=n*i+k;ind.push(a-n,a-n+1,a,a-n+1,a+1,a)}
    }
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    geo.setIndex(ind);if(nor)geo.setAttribute('normal',nor);
    const m=new T.Mesh(geo,nor?mat:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    m.frustumCulled=false;banner.add(m);
    const nodes=()=>Array.from({length:steps+1},()=>V());
    tails.push({...strand,j,pos,nor,steps,link:strand.long/steps,at:nodes(),vel:nodes(),live:false})
  }
  function drape(time,dt){
    chest.updateWorldMatrix(true,false);banner.matrix.copy(root.matrixWorld).invert();
    const core=V(0,.36,.02).applyMatrix4(chest.matrixWorld),behind=V(0,0,1).transformDirection(root.matrixWorld);
    for(const q of tails){
      const {j,at,vel,link,steps,pos,nor,cols,on,side,clear,weight}=q,n4=cols.length;
      on.updateWorldMatrix(true,false);knot.copy(q.pin).applyMatrix4(on.matrixWorld);
      const right=V(1,0,0).transformDirection(on.matrixWorld),
        outward=V(0,-.1,1).transformDirection(on.matrixWorld).addScaledVector(right,side).normalize();
      // Start from a settled shape after a cut, a new round or a scrub.
      const fresh=!q.live||!dt||at[0].distanceTo(knot)>1.5;
      if(fresh)for(let k=0;k<=steps;k++){at[k].copy(knot).addScaledVector(outward,k*link);vel[k].set(0,0,0)}
      q.live=true;
      const n=fresh?45:Math.ceil(dt*60-1e-6),h=fresh?1/60:dt/n,from=at[0].clone(),
        // Retreating slackens the cloth. It should not wrap around the neck.
        retreat=fresh?0:max(0,min(16,move.subVectors(knot,from).dot(behind)/dt));
      for(let s=1;s<=n;s++){
        const t=time-(n-s)*h;
        wind.copy(behind).multiplyScalar(2.7+.85*retreat+.6*sin(t*.93+j)+.35*sin(t*2.6+index)).addScaledVector(right,side);wind.x+=.5;
        at[0].lerpVectors(from,knot,s/n);
        for(let k=1;k<=steps;k++){
          const p=at[k],v=vel[k].clampLength(0,20),u=k/steps;
          along.subVectors(wind,v);
          const flow=along.length(),wave=min(3.4,flow)*(1.3+4.6*u)*sin(t*(5+min(5,.6*flow))-.42*k+2.1*j);
          // Light cloth: strong air drag, some gravity, a ripple across the airflow.
          move.copy(along).multiplyScalar(11);move.y-=weight-.5*wave;
          move.x+=wave*along.z/(flow||1);move.z-=wave*along.x/(flow||1);
          move.multiplyScalar(h).add(v).multiplyScalar(h).add(p);
          // Cloth resists folding, most of all where it leaves the knot.
          along.copy(at[k-1]);if(k>1)along.add(at[k-1]).sub(at[k-2]);else along.addScaledVector(outward,link);
          move.lerp(along,k>1?.12+.2/k:.6);
          flat.copy(move);
          move.sub(at[k-1]).setLength(link).add(at[k-1]);
          // Slide around the torso instead of passing through it.
          const dx=move.x-core.x,dz=move.z-core.z,r=Math.hypot(dx,dz);
          if(r<clear&&Math.abs(move.y-core.y)<.6){move.x=core.x+dx*clear/(r||1);move.z=core.z+dz*clear/(r||1)}
          move.y=max(.035,move.y);
          // Hand the momentum of each length correction back up the chain.
          vel[k-1].addScaledVector(flat.sub(move),.8/h);
          v.subVectors(move,p).divideScalar(h);p.copy(move)
        }
      }
      flat.copy(right);
      for(let k=0;k<=steps;k++){
        const u=k/steps;
        along.subVectors(at[min(steps,k+1)],at[max(0,k-1)]).normalize();
        move.set(-along.z,0,along.x);if(move.dot(flat)<0)move.negate();
        flat.lerp(move,.5).normalize();wide.crossVectors(flat,along).normalize();
        const roll=(q.flat?.2:.75)*u*sin(3.1*time-.5*k+2*j);
        // Cloth flies edge on like a flag. Hair and capes hang flat against the back.
        const lies=nor||q.flat,over=lies?flat:wide,through=lies?wide:flat;
        for(let m=0;m<n4;m++){
          const [o,,,deep=0,edge=0]=cols[m],h=o*q.wide*(1-q.tip*u)+edge*(1-u**4)+(nor?.016*u*sin(9*u+(m>>1)*.45+j*1.7):0);
          move.copy(at[k]).addScaledVector(over,h*cos(roll)).addScaledVector(through,h*sin(roll)+deep*(1-.6*u)).toArray(pos.array,3*(n4*k+m));
          if(nor)move.copy(through).multiplyScalar(-1).addScaledVector(over,.5*o+deep*50).normalize().toArray(nor.array,3*(n4*k+m))
        }
      }
      pos.needsUpdate=true;if(nor)nor.needsUpdate=true
    }
  }
  const hues=made?{[index]:glow}:[0xff9f3c,0x57dcff,0xcc79ff,0xff7ba2,0xffcb3d,0x86e060,0xff8040,0x3fb4ff,0xb5c94a,0x4fd6b8,0xe8405f];
  // Sweep the actual weapon through time. The narrow bright edge tapers
  // into a longer fading ribbon. Samples stay in root space while spinning.
  const [inner,broad]=arm.trail;
  function sweep(side){
    const geo=new T.BufferGeometry(),steps=18,verts=(steps+1)*3;
    const pos=new T.BufferAttribute(new Float32Array(verts*3),3),tint=[],idx=[];
    const hue=new T.Color(arm.hue??hues[index]);
    for(let i=0;i<=steps;i++){
      const u=(i/steps)**.84;
      tint.push(hue.r,hue.g,hue.b,0,hue.r,hue.g,hue.b,u*.68,1,1,1,u);
      if(i>0)for(let j=0;j<2;j++){
        const a=i*3+j;idx.push(a-3,a-2,a,a-2,a+1,a)
      }
    }
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tint,4));geo.setIndex(idx);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);
    // A weapon ends at its tip. A tapered luminous edge covers the
    // remaining distance, even on a single sampled frame without a trail.
    const edgeGeo=new T.BufferGeometry(),verts3=new T.BufferAttribute(new Float32Array(7*3),3);
    edgeGeo.setAttribute('position',verts3);
    edgeGeo.setIndex([0,1,2, 0,2,3, 0,3,4, 0,4,1, 5,1,2, 5,2,3, 5,3,4, 5,4,1,
      6,1,2, 6,2,3, 6,3,4, 6,4,1]);
    const rgba=[];
    for(const alpha of [.7,.81,1,.78,1,.96,.32])
      rgba.push(hue.r,hue.g,hue.b,alpha);
    edgeGeo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    const edge=new T.Mesh(edgeGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    edge.name=side>0?'Right edge':'Left edge';
    edge.frustumCulled=false;edge.visible=false;root.add(edge);
    const history=[];
    return function record(t,dt,weapon,power,reach,extension,alignment){
      if(power<=0||!weapon){history.length=0;edge.visible=mesh.visible=false;return}
      const at=weapon.position.clone().add(hip.position).multiply(base.scale).applyQuaternion(base.quaternion).add(base.position);
      const bladeTip=V(0,length,arm.tip||0).applyQuaternion(weapon.quaternion)
        .multiply(base.scale).applyQuaternion(base.quaternion).add(at);
      const axis=bladeTip.clone().sub(at).normalize();
      const target=V(0,1.05,-reach);
      // Cast the weapon's axis to the authored reach; never show an edge
      // beyond the simulation radius. At contact it traverses the centreline.
      const b=at.dot(axis),c=at.lengthSq()-reach*reach;
      const distance=max(length,Math.sqrt(max(0,b*b-c))-b);
      const to=bladeTip.clone().lerp(at.clone().addScaledVector(axis,distance),extension).lerp(target,alignment);
      to.y=max(.035,to.y);
      const startEdge=at.clone().lerp(bladeTip,.84);
      const mid=startEdge.clone().lerp(to,.36);
      const cross=V().crossVectors(axis,Math.abs(axis.y)<.94?up:V(1,0,0)).normalize();
      const cross2=V().crossVectors(axis,cross);
      const width=(.022+.044*extension)*broad;
      const coords=[startEdge,mid.clone().addScaledVector(cross,width),
        mid.clone().addScaledVector(cross2,width*.7),mid.clone().addScaledVector(cross,-width),
        mid.clone().addScaledVector(cross2,-width*.7),to,mid];
      for(let k=0;k<coords.length;k++)verts3.setXYZ(k,coords[k].x,coords[k].y,coords[k].z);
      verts3.needsUpdate=true;edge.visible=extension>.01;edge.material.opacity=power;
      if(!dt||dt>.16){history.length=0;mesh.visible=false}
      history.push({t,at,to});const span=.15;
      while(history.length>2&&history[1].t<t-span)history.shift();
      if(history.length<2)return;
      mesh.visible=true;mesh.material.opacity=power;
      const start=max(t-span,history[0].t),anchor=V(),tip=V();
      for(let i=0,j=0;i<=steps;i++){
        const u=i/steps,x=mix(start,t,u);
        while(j<history.length-2&&history[j+1].t<x)j++;
        const a=history[j],b=history[j+1],s=sat((x-a.t)/max(.0001,b.t-a.t));
        anchor.lerpVectors(a.at,b.at,s);
        axis.lerpVectors(a.to,b.to,s).sub(anchor);
        for(let k=0;k<3;k++){
          const r=k===0?mix(.93,inner,u):k===1?.96:1;
          tip.copy(anchor).addScaledVector(axis,r);
          pos.setXYZ(3*i+k,tip.x,max(.027,tip.y),tip.z)
        }
      }
      pos.needsUpdate=true
    }
  }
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
  const corners=[box.max.y,box.min.y].flatMap(y=>[V(0,y,box.min.z),V(0,y,box.max.z)]),corner=V();
  const spring=()=>({x:0,v:0}),leanX=spring(),leanZ=spring(),flareX=spring(),flareZ=spring(),cue={dust:0};
  let gait=0,motion=0,headingX=0,headingZ=0,land=0,airborne=false,clock=0,previous='',blend=1,from=null,lastTime=-1,previousPhase=-1,
    rush=0,flow=0,fell=0,hard=false,tumble=0,flipping=0,lastSpin=0;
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
  function pose(p,time,dt=.016,composure=0,seekSample=false){
    const cut=dt===0||time<lastTime-.13;
    if(!seekSample&&(dt===0||time<lastTime-.13)){
      // The move viewer can scrub to arbitrary frames in either direction.
      // Rebuild a short sweep from authored poses, never from a future frame.
      previous='';previousPhase=-1;blend=1;gait=motion=headingX=headingZ=land=rush=flow=fell=tumble=lastSpin=0;airborne=false;flipping=0;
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
    if(fell<.1)hard=p.react==='heavy';
    const spec=typeof moveSpec==='function'?moveSpec(p.hero==null?{...p,hero}:p):null;
    const raw=sat(p.phase||0), a=p.action, yaw=p.attackYaw??p.yaw??0,vx=p.moveX||0,vz=p.moveZ||0,
      speed=Math.hypot(vx,vz),dx=(cos(yaw)*vx-sin(yaw)*vz)/max(1,speed),dz=(sin(yaw)*vx+cos(yaw)*vz)/max(1,speed),
      skill=a==='skill'?p.skill:-1,
      chainHit=a==='swing'?(p.combo||1):0,second=chainHit===2,finisher=chainHit===3,frost=finisher&&yura,
      act=skill<0?'':roster[hero].skills[skill].id,
      mirror=act==='mirror',flash=act==='flash',slam=act==='cleave',
      volley=act==='fan',recoil=act==='recoil'||frost,snare=act==='snare'||act==='deadline',
      twin=act==='fangs',veil=act==='veil',dance=act==='dance',
      quarters=act==='quarters',crown=act==='promotion',skid=act==='drift',undo=act==='rollback',
      // 'encore' needs no pose of its own: the engine plays the skill it repeats.
      bass=act==='bass',nap=act==='nap',deal=act==='deal',horon=act==='horon',proper=act==='proper',torch=act==='ember',camp=act==='camp',zip=act==='zip',
      attack=chainHit>0&&!finisher,counter=attack&&!!p.counterStrike,feint=a==='feint',
      // The fighter's own motion from moves.js. It covers strikes, counters, finishers and most skills of the friends.
      script=counter?kit.counter:chainHit?kit.strikes[chainHit-1]:skillMoves[act],
      firing=a==='shoot',aiming=a==='draw'||firing||volley||recoil||quarters||torch,
      hit=sat(p.hit||0),stun=a==='stun'?sin(PI*raw):hit*.18,dead=sat((fell-.09)/.36)**2,
      air=smooth(0,.47,p.y||0),breath=sin(time*(style===2?3.69:2.95)+index);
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
    blend=min(1,blend+dt/(a==='stun'||firing||counter||feint?.047:finisher?.15:a==='idle'?.13:second?.1:.078));
    const fade=ease(blend);
    // Normalized vertical speed separates takeoff, apex and descent.
    const free=air*(skill<0&&!finisher&&!dead?1:0),rise=max(-1,min(1,(p.vy||0)/8.2)),
      tuck=free*(1-rise*rise),drop=free*max(0,-rise);
    if(airborne&&!(p.y>0)){land=1;cue.dust=1}
    // The full jump of a fast fighter is a somersault. An attack or a hit unwinds it at once.
    if(!airborne&&style===2&&a==='idle'&&p.vy>6)flipping=dz>.4?1:-1;
    if(a!=='idle'||!(p.y>0))flipping=0;
    if(flipping)tumble=flipping*TAU*smooth(-.74,.62,-rise);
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
    const stride=1.36+.8*motion;
    gait=(gait+dt*min(3.8,speed/stride)*locomotion)%1;
    const rhythm=TAU*gait,sway=sin(rhythm)*motion,step=cos(rhythm)*motion;
    const neutral=stand[6];
    let lift=.896+stand[9]+.012*breath-.042*motion-.04*motion*cos(2*rhythm-.72)-.045*rush
      -.21*land-.071*(mirror?guard:0)-.25*dash-.115*stun+.016*air+(style===2?.02*Math.abs(sin(time*4.4))*calm:0),
      shift=stand[11]+.026*sway+.05*leanX.x+.034*drift*calm,drive=stand[10]+.075*leanZ.x+.05*stun-.081*(mirror?guard:0)+.016*roam*calm,
      pitch=stand[7]-.1*motion+(leanZ.x<0?.2:.11)*leanZ.x-.1*rush-.4*dash+.27*stun
        -.14*(mirror?guard:0)+.014*breath-.3*land-(style===2?.75:.42)*tuck+.12*free*max(0,rise),
      twist=neutral+.27*step-.21*stun+.07*roam*calm,
      roll=stand[8]-.16*leanX.x-.06*sway-.13*stun-.034*drift*calm,spin=0,flip=0,over=0,hop=0,look=0,freed=0,home=0,stance=.042*guard,
      strideBias=0,snap=stand[25],sheathed=0;
    // Where the left hand holds the weapon and how firmly, where the right one does, and how the weapon lies in it.
    let along=stand[12],holds=pair?0:stand[13],grip=stand[5],turned=stand[27],open=stand[26],pick=0;
    const hands=[V(stand[14],stand[15],stand[16]),V(stand[0],stand[1],stand[2])],dirs=[ray(stand[17],stand[18]),ray(stand[3],stand[4])],
      feet=[V(),V()],trailsPower=[0,0];
    const aim=(i,v,d,w=1)=>{
      hands[i].lerp(v,w);dirs[i].lerp(d,w).normalize();if(!i)holds*=1-w
    };
    const brace=(v,d,w,offset)=>{
      aim(1,v,d.normalize(),w);along=mix(along,offset,w);holds=mix(holds,1,w)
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
        else{hands[0].lerp(V(k[14],k[15],k[16]),w);if(k[13])along=mix(along,k[12],holds>.01?w:1);holds=mix(holds,k[13],w)}
        grip=mix(grip,k[5],w);turned=mix(turned,k[27],w);open=mix(open,k[26],w);twist=mix(twist,k[6],w)
      }else twist+=k[6]*w;
      pitch+=k[7]*w;roll+=k[8]*w;lift+=k[9]*w;drive+=k[10]*w;shift+=k[11]*w;
      spin+=k[19];flip+=k[20];over+=k[21];hop+=k[22]*w;stance+=k[23]*w;strideBias+=k[24]*w;snap+=k[25]*w;look+=k[34]*w;pick+=k[35]*w;home+=k[36]*w;freed+=k[37]*w;
      for(const i of [0,1])for(const [j,axis] of ['x','y','z'].entries())feet[i][axis]+=k[(i?28:31)+j]*w
    };
    hands[0].z-=step*.218;hands[0].y+=motion*.131;
    hands[1].z+=step*.139;hands[1].y+=motion*.106;
    hands[0].y+=.018*breath;hands[1].y-=.022*breath;
    const ceremony=Number.isFinite(p.salute);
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
    if(kit.strum)pick+=.05*sin(time*7.1)*max(calm,rest);
    if(rush>0){
      // Sprinting carries the weapon out of the way. Backing off keeps the guard up.
      perform(kit.run,0,.95*rush);
      hands[1].z+=.05*step;hands[1].y+=.03*sway;
      const swing=rush*(pair?.2:1-holds);hands[0].z-=.33*step*swing;hands[0].y+=.08*step*swing
    }
    if(free>0){
      // Arms lift through takeoff, gather at the top and open for the landing.
      const w=free*(1-(style===2?.75:0)*sat(Math.abs(tumble)));
      aim(1,V(.5,.24+.2*rise,.03+.1*drop),V(.62,.42+.3*rise,.55),w);
      aim(0,V(-.5,.33+.17*rise,-.14-.12*tuck),V(-.75,.5,-.3),w);
      if(tumble)for(let i=0;i<2;i++){const d=2*i-1;aim(i,V(d*.3,.1,-.3),V(d*.85,.1,.45),free*sat(Math.abs(sin(tumble/2))*1.6))}
    }
    if(dash>0){
      const x=dx||.002;
      shift+=.138*x*dash;roll-=.54*x*dash;pitch+=.351*max(0,dz)*dash;
      twist+=.482*x*dash;drive+=.102*dz*dash;strideBias+=.21*dash;
      for(let i=0;i<2;i++){
        const d=i*2-1;
        aim(i,V(.426*d-.07*x,.139+.05*d,.088),V(.63*d,.126,.77),dash)
      }
      if(veil){pitch-=.19*dash;roll-=x*.21*dash}
    }
    if(mirror){
      const parry=sin(t*PI*3)*.15;twist=mix(twist,.42,guard);
      brace(V(.166,.414,-.461),V(-.88+parry,.53+parry,-.193),guard,.174)
    }else if(guard>0)perform(kit.guard,0,guard);
    // Sweeps have a separate wind-up, fast cut, deceleration and recovery.
    // Each strike's weapon passes the forward axis on its simulation frame.
    if(feint){
      // Halt the raised weapon, draw it close across the ribs, pull the
      // front knee back and settle. A feint never emits a damaging trail.
      const stop=pulse(0,.193,.45,1);
      twist+=.598*stop;pitch+=.16*stop;lift-=.136*stop;
      drive+=.145*stop;roll+=.113*stop;shift-=.068*stop;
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
          twist+=.7*over;roll-=.3*over;for(let i=0;i<2;i++)dirs[i].applyAxisAngle(up,over)
        }
      }
      if(script.arms&&spec.cone>0)hits.forEach((h,j)=>{
        const s=script.swing,who=script.hand[j%script.hand.length],power=pulse(h-s,h-.35*s,h+.6*s,h+1.8*s);
        for(const i of [0,1])if(who===i||who===2)trailsPower[i]=max(trailsPower[i],power)
      })
    }
    if(twin||flash||skid){
      const cut=(side,at,span)=>{
        const i=side>0?1:0,hand=pair?side:1;
        const w=ramp(at-span*2.42,at-.99*span)*(1-ramp(at+.93*span,at+2.72*span)),
          pass=smooth(at-span,at+span,t),theta=side*mix(1.66,-1.48,pass),
          slope=(flash?.115:.565)*(1-2*pass),across=sin(theta),forward=cos(theta);
        if(w===0)return;
        const v=V(.076*hand+.401*across,.351+.342*slope,-.206-.39*forward);
        const d=V(across,slope,-forward);
        if(flash){
          const draw=1-ramp(.39,.542);
          v.lerp(V(-.218,.083,-.216),draw);d.lerp(V(-.201,-.193,.952),draw)
        }
        const pindex=pair?i:1;
        aim(pindex,v,d,w);trailsPower[pindex]=pulse(at-span*(flash?.61:.99),at-.08*span,at+span*.81,at+1.93*span);
        if(!pair){hands[0].lerp(V(-.305,.083,-.193),w);holds*=1-w}
        const bias=mix(-.563,.749,pass)*side;
        twist=mix(twist,bias,w);roll-=.148*w*side;
        shift+=.088*across*w;pitch-=w*(.08+.22*forward);
        lift-=w*(flash?.214:.086);drive-=w*.211*max(0,forward);
        strideBias+=w*.183*side
      };
      if(twin){
        const nextHit=hits[1]??.65;
        cut(1,primary,.121);cut(-1,nextHit,.121);
        const load=pulse(.002,.133,primary-.124,primary),swap=pulse(primary,.436,nextHit-.087,nextHit);
        shift+=.116*(load-swap);roll-=.325*(load-swap);
        pitch-=.152*(load+swap);lift-=.083*(load+swap)
      }else if(skid){
        // Nose in, tail out. Both hammers trail through the slide, then cross.
        const swoop=pulse(.03,.16,.5,.64),lean=p.dx||1;
        for(let i=0;i<2;i++)aim(i,V((2*i-1)*.5,.16,.2),V((2*i-1)*.62,.06,.78),swoop);
        lift-=.27*swoop;pitch-=.2*swoop;roll-=.34*lean*swoop;twist+=.3*lean*swoop;stance+=.12*swoop;
        cut(1,primary,.09);cut(-1,primary+.03,.09)
      }else{
        cut(-1,primary,.175);
        const tuck=pulse(.02,.19,.36,.53);pitch-=.302*tuck;lift-=.067*tuck;twist+=.52*tuck
      }
    }
    if(slam){
      const rise=ramp(.015,.344),fall=ramp(primary-.202,primary+.022),hard=pulse(.459,primary,.658,.912),
        w=rise*(1-ramp(.69,.995)),squat=pulse(.005,.098,.109,.288),
        angle=mix(2.22,-.741,fall),over=sin(angle);
      const at=V(.218-.174*fall,mix(.909,.321,fall),mix(-.196,-.688,fall));
      const d=V(.081*(1-fall),over,-cos(angle));
      brace(at,d,w,-.194);trailsPower[1]=pulse(.426,.55,.647,.791);
      twist=mix(twist,-.119,w);lift-=.154*squat+.188*hard;
      pitch+=.116*w-.724*hard-.226*squat;drive-=.149*hard;
      stance+=.103*w;strideBias+=.101*w
      const braceStep=pulse(.145,.338,.426,primary);
      drive+=.089*braceStep;shift-=.12*braceStep;lift-=.062*braceStep
    }
    if(bass){
      // Both hammers go up with the leap and come down together.
      const rise=ramp(.02,.3),fall=ramp(primary-.15,primary+.02),w=rise*(1-ramp(.76,.99)),land=pulse(primary-.02,primary+.03,.72,.95);
      for(let i=0;i<2;i++){
        const d=2*i-1;
        aim(i,V(d*mix(.2,.27,fall),mix(1.02,.08,fall),mix(.06,-.56,fall)),V(d*mix(.16,.3,fall),mix(.92,-.55,fall),mix(.35,-.78,fall)),w);
        trailsPower[i]=pulse(primary-.13,primary-.04,primary+.1,primary+.24)
      }
      pitch+=.24*w*(1-fall)-.62*land;lift-=.34*land+.16*pulse(0,.05,.07,.13);drive-=.1*land;stance+=.16*land;twist=mix(twist,0,w)
    }
    if(nap){
      // He sits down where he stands, chin on his chest. The shoulders rise with each snore.
      const w=pulse(.02,.14,.9,1),snore=sin(time*2.4);
      for(let i=0;i<2;i++)hands[i].lerp(V((2*i-1)*.2,-.02+.012*snore,-.24),w);
      lift-=.5*w;pitch=mix(pitch,-.3+.03*snore,w);twist=mix(twist,0,w);roll=mix(roll,.08,w);snap+=.5*w;stance+=.1*w;holds*=1-w
    }
    if(deal){
      // Chest out, blade down, the open hand held out: shake on it.
      const w=pulse(0,.14,.88,1);
      aim(1,V(.44,-.02,.02),V(.4,-.8,.3),w);hands[0].lerp(V(-.1,.3,-.6),w);
      pitch=mix(pitch,.07,w);twist=mix(twist,.16,w);roll=mix(roll,0,w);lift-=.05*w;stance+=.11*w;snap+=.05*w
    }
    if(horon){
      // Arms high, shoulders trembling, knees quick. The whole body drops into every stamp.
      const w=pulse(.02,.16,.86,1),shake=sin(t*PI*26)*w,beat=max(...hits.map(h=>pulse(h-.03,h,h+.02,h+.13))),up=max(...hits.map(h=>pulse(h-.17,h-.07,h-.05,h)));
      aim(1,V(.44+.018*shake,.78-.12*beat,-.16),V(.22,.95,-.2),w);hands[0].lerp(V(-.44+.018*shake,.8-.12*beat,-.16),w);
      twist=mix(twist,.1*shake,w);roll+=.035*shake;pitch=mix(pitch,-.04-.16*beat,w);lift+=.03*up-.17*beat;snap+=.08*w;
      trailsPower[1]=max(...hits.map(h=>pulse(h-.09,h-.02,h+.02,h+.09)))
    }
    if(proper){
      // Measure, lift, cut. The second try starts from where the first one ended.
      const redo=t>=.52,at=redo?.8:primary,start=redo?.52:0,u=(t-start)/(at-start),high=smooth(0,.56,u),fall=smooth(.64,1.04,u),
        w=(redo?1:smooth(0,.3,u))*(1-ramp(.88,1)),up=redo?high:1,level=up*(1-fall),hard=redo?smooth(.8,1,u)*(1-ramp(.86,.98)):smooth(.8,1,u)*(1-ramp(.42,.53)),
        angle=mix(-.741,2.22,level);
      brace(V(.044+.174*level,mix(.321,.909,level),mix(-.688,-.196,level)),V(.081*level,sin(angle),-cos(angle)),w,-.194);
      trailsPower[1]=pulse(at-.1,at-.04,at+.03,at+.1);
      twist=mix(twist,-.119,w);lift-=.17*hard;pitch+=.1*w*level-.6*hard;drive-=.13*hard;stance+=.1*w;strideBias+=.1*w
    }
    if(crown){
      // Two hands set the crown, then the arms open for the room.
      const up=pulse(.02,.36,.56,.76),open=pulse(.56,.74,.86,1);
      for(let i=0;i<2;i++){hands[i].lerp(V((2*i-1)*.19,1.06,-.07),up);hands[i].lerp(V((2*i-1)*.56,.27,-.16),open)}
      pitch=mix(pitch,.09,max(up,open));twist=mix(twist,0,max(up,open));lift+=.06*max(up,open)
    }
    if(undo){
      // Fold in, then unfold in the old place.
      const fold=pulse(0,.2,.38,.62);
      aim(0,V(.13,.4,-.33),V(-.62,.72,-.3),fold);aim(1,V(-.13,.45,-.36),V(.62,.72,-.3),fold);
      lift-=.24*fold;pitch-=.22*fold;twist=mix(twist,0,fold)
    }
    if(camp){
      // Down on one knee, three strikes of the flint, then warm hands.
      const w=pulse(.02,.2,.82,.99),lit=ramp(primary-.03,primary+.12),spark=sin(3*PI*sat((t-.2)/.38))**2*(1-lit);
      for(let i=0;i<2;i++){const d=2*i-1;hands[i].lerp(V(d*(mix(.075,.23,lit)+.07*spark),mix(-.1,.17,lit)+.09*spark*i,mix(-.45,-.52,lit)),w)}
      lift-=.31*w;pitch-=w*mix(.5,.27,lit);drive-=.05*w;stance+=.06*w;strideBias+=.26*w;twist=mix(twist,0,w);snap+=.14*w*lit
    }
    if(zip){
      // Throw the hook, lean back as the rope goes tight, then both boots lead the way.
      const throwing=pulse(.02,.14,.2,.32),hang=pulse(.2,.34,.74,.94),kick=pulse(.36,primary-.05,.76,.95);
      hands[1].lerp(V(.2,mix(.2,.66,ramp(.06,.18)),mix(.2,-.62,ramp(.06,.18))),throwing);hands[0].lerp(V(-.27,.28,-.3),throwing);
      for(let i=0;i<2;i++)hands[i].lerp(V((2*i-1)*.06,.5+.09*i,-.5+.1*i),hang);
      twist=mix(twist,0,max(throwing,hang));pitch+=.17*hang+.5*kick;lift-=.12*pulse(.1,.2,.27,.36)+.1*kick;drive+=.16*kick;snap-=.34*kick;
      trailsPower[1]=pulse(primary-.12,primary-.03,primary+.07,primary+.2)
    }
    if(dance){
      const w=pulse(.016,.181,.824,.995);
      // Three successive contacts alternate hands, then the feet pivot home.
      const [first=.26,next=.52,last=.78]=hits;
      spin=t<first?mix(-.35*ease(t/.078),PI*.5,ramp(.072,first)):
        t<next?(.5+(t-first)/(next-first))*PI:
        t<last?(1.5+(t-next)/(last-next))*PI:mix(2.5*PI,4*PI,ramp(last,1));
      pitch=mix(pitch,-.136,w);twist=mix(twist,0,w);lift-=.091*w+.062*sin(PI*t/.26)*w;
      for(let i=0;i<2;i++){
        const d=2*i-1,y=d*.18*cos(t*14);
        aim(i,V(d*.762,.412+y,-.119),V(d,y*1.36,-.017),w);
        trailsPower[i]=pulse(.139,.252,.786,.929);
      }
    }
    if(snare){
      const w=pulse(.023,.295,.603,.94),toss=ramp(.229,.497);
      lift-=.255*w;pitch-=.382*w;twist=mix(twist,mix(-.457,.652,toss),w);
      hands[0].lerp(V(-.421,.329,.05),w);
      hands[1].lerp(V(.498-.421*toss,.057+.313*toss,.223-.923*toss),w);
      strideBias+=.206*w
    }
    if(trap){trap.visible=act==='snare'&&t<primary;trap.position.copy(hands[1])}
    if(aiming){
      twist=mix(twist,-.871,aimingWeight);
      pitch=mix(pitch,-.022+.175*release,aimingWeight);
      roll+=.056*aimingWeight-.116*release;drive+=.086*release;
      const leanBack=tension*(1-air);
      drive+=.135*leanBack;shift+=.091*leanBack;
      pitch+=.154*leanBack;lift-=.05*leanBack;
      if(recoil&&!frost){lift-=.15*pulse(0,.092,.108,.238);pitch+=.14*pulse(.127,.352,.537,.826)}
      hands[0].lerp(V(-.062,.556+.056*release,-.655-.153*tension+.066*release),aimingWeight);
      hands[1].lerp(V(-.036,.536,-.394+.298*tension),aimingWeight);
      if(letGo>=0)hands[1].lerp(V(.282,.514,.111),smooth(0,.064,letGo)*aimingWeight)
      if(frost){
        const apex=pulse(.117,.387,.474,.766);
        pitch+=.174*release;roll-=.238*release;hands[0].y-=.12*apex;hands[1].y+=.05*apex
      }
    }
    if(recover>0){
      // Keep both knees flexed in flight. Height comes from the simulation.
      // On landing, absorb the last part of the drop before standing up.
      const settle=spent*(.96+.07*sin(PI*t*2)),drop=land*spent;
      lift-=.14*settle+.027*drop;
      drive-=.125*settle;shift-=.051*settle;
      pitch-=.616*settle+.096*drop;twist=mix(twist,.076,spent);
      roll+=.104*settle;stance+=.061*settle;
      strideBias+=.166*settle;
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
      holds*=1-sat(2*stun);
      // A broken guard or a parried blade leaves the fighter reeling, wide open.
      const daze=a==='stun'&&p.duration>.5?pulse(.16,.38,.72,1):0;
      if(daze){
        pitch-=.62*daze;roll+=.12*sin(time*10)*daze;lift-=.09*daze;snap-=.3*daze;
        aim(1,V(.43,-.09,-.22),V(.48,(.19-lift)/length,-.78),daze);hands[0].lerp(V(-.4,-.05,-.2),daze)
      }
    }
    if(fell){
      // Thrown off both feet, flat on the back, one bounce, then still.
      const knock=ease(fell/.1),bounce=(hard?.1:.055)*sin(PI*sat((fell-.45)/.24));
      lift=mix(lift+(hard?.2:.06)*sin(PI*sat(fell/.4)),.2,dead)+bounce;
      drive=mix(drive+.1*knock,.3,dead);shift=mix(shift,0,dead);
      pitch=mix(pitch+.6*knock,1.46,dead)-1.5*bounce;
      twist=mix(twist-.34*side*knock,.16*side,dead);roll=mix(roll-.22*side*knock,-.12*side,dead);
      for(let i=0;i<2;i++){
        const d=2*i-1;
        aim(i,V(d*.43,.5,-.4),V(d*.6,.62,-.5),knock);
        aim(i,V(d*.6,.085-lift,.4+.16*i),V(d*.94,0,-.34),dead)
      }
      // The weapon drops flat on the deck.
      turned=mix(turned,PI/2,dead);
      if(fell>.45&&fell-dt<=.45)cue.dust=1.5
    }
    // The celebration of a match winner runs for as long as anyone looks. salute counts its seconds.
    if(ceremony){
      perform((p.party||celebration).win,partyTime(p)/100,ease(p.salute/.25))
    }else if(rest&&kit.intro)perform(kit.intro,rest,smooth(0,.15,rest));
    // The ronin sheathes his sword before a fight and after the last one.
    const sheath=arm.id==='katana'?ceremony?home:rest:0;
    if(sheath){
      // Flick the blade clean, carry it across and slide it home.
      const line=V(-.131,-.29,.995).normalize(),carry=smooth(.16,.34,sheath),turn=smooth(.32,.54,sheath),into=smooth(.54,.9,sheath);
      aim(1,V(.61,.2,-.32),V(.87,-.28,-.42),ceremony?0:slide(0,.1,.13,.3,sheath));
      aim(1,V(.06,.23,-.5),V(-.92,.12,-.37),carry);
      aim(1,V(-.234,.04,-.224).addScaledVector(line,-.1-.33*(1-into)),line,turn);
      hands[0].lerp(V(-.29,.03,-.2),smooth(.12,.4,sheath));holds*=1-smooth(0,.1,sheath);
      sheathed=smooth(.86,1,turn)*(1-(.33*(1-into)+.014)/1.228);
      twist=mix(twist,.62-.22*smooth(.9,1,sheath),carry);if(!ceremony){pitch-=.09*rest;lift+=.03*rest;snap-=.26*smooth(.55,1,rest)}
    }
    if(slump){
      pitch-=.24*slump;lift-=.05*slump;snap-=.42*slump;
      aim(1,V(.37,-.03,-.27),V(.34,-.8/length,-.75),slump);hands[0].lerp(V(-.33,-.06,-.1),slump);holds*=1-slump
    }
    blade.scale.y=1-sheathed;blade.position.y=.146*sheathed;
    if(kick){
      const k=side*kick;
      if(response==='hit'||response==='heavy'){
        const force=kick*(response==='heavy'?1.34:.81);
        shift+=side*.105*force;pitch+=.284*force;twist+=side*.431*force;
        roll-=side*.264*force;lift-=.116*force;drive+=.099*force;
        hands[side>0?1:0].y+=.197*force;snap+=.5*force
      }else if(response==='block'){
        lift-=.123*kick;pitch-=.244*kick;drive+=.131*kick;twist-=.193*k;
        for(const h of hands){h.z+=.154*kick;h.y-=.045*kick}
      }else if(response==='parry'){
        twist+=.497*k;roll+=.151*k;drive-=.117*kick;
        for(const h of hands){h.x+=.159*k;h.y+=.151*kick;h.z-=.13*kick}
        dirs[1].lerp(V(-.56*side,.743,-.399),kick).normalize()
      }else if(response==='deflect'||response==='rebound'){
        const deflect=response==='deflect',w=kick*(deflect?1:.72);
        drive+=.117*w;roll+=.239*w*side;twist-=.472*w*side;pitch+=.224*w;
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
      drive+=.13*now*away;shift+=.13*now*across+shake;lift-=.13*max(0,late);
      pitch+=.42*now*away;roll-=.3*now*across;twist+=side*.42*now;
      snap+=.62*late*away-.3*max(0,now-late)*away;stance+=.05*max(0,now);
      const loose=max(0,late)*(blocked?0:1);
      for(let i=0;i<2;i++){
        const d=2*i-1;
        hands[i].x+=.13*d*loose;hands[i].y+=(.1+.12*(d===side))*loose;hands[i].z+=(blocked?.2:.1)*late
      }
      holds*=1-min(1,1.5*loose);pitch=min(pitch,.95)
    }
    hip.position.set(shift,lift,drive);
    base.rotation.set(tumble+over,spin,flip,'YXZ');
    base.position.set(0,hop,0);
    // Somersaults pivot around the hips.
    const rolling=tumble||over||flip;
    if(rolling){const c=V(0,lift*base.scale.y,0);base.position.add(c).sub(c.clone().applyQuaternion(base.quaternion))}
    chest.rotation.set(pitch,twist,roll,'YXZ');
    pelvis.rotation.set(mix(.3,.94,dead)*pitch,.45*(twist-neutral),.42*roll,'YXZ');
    skirt.rotation.set(.3*(flareZ.x-leanZ.x)+.045*step*rush+.1*tuck,0,.3*(leanX.x-flareX.x));
    skirt.scale.set(1+.17*drop+.05*tuck,1-.16*drop,1+.17*drop+.05*tuck);
    // Composed fighters glance at the camera. The ronin keeps his hat down.
    const seen=index?.85*rest*(1-smooth(1.2,1.9,Math.abs(p.gaze||0))):0;
    head.rotation.set(-.067-.498*pitch*(1-.72*dead)-.352*spent+snap,mix(-twist*.682+.4*side*max(0,kick&&snap)*(1-rest),max(-.95,min(.95,(p.gaze||0)-twist)),seen)+look,-.376*roll+.032*breath);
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
    const whirl=Math.abs(spin-lastSpin)>.004;lastSpin=spin;
    // Lock the sole through the stance part of each stride. The return
    // phase lifts the trailing heel and travels forward on a curved path.
    for(let i=0;i<2;i++){
      const {d,thigh,shin,foot}=limbs[i];
      const phase=(gait+.5*i)%1, planted=.345, swing=sat((phase-planted)/(1-planted)),
        liftFoot=sin(PI*swing)**2*motion,
        travel=(phase<planted?planted*.5-phase:(ease(swing)-.5)*planted)*stride*motion,
        // Roll from the toe-off through a lifted toe to the heel strike.
        toe=.32*motion*(phase<planted?1-sat(phase/.07):smooth(.66,1,swing))-1.05*liftFoot*(1-.55*swing);
      const width=.218+stand[23]+stance;
      const ankle=V(d*width+travel*headingX*.57,
        .12+liftFoot*(.144+.094*motion)+.17*rush*sin(PI*sat(swing*1.3)),
        -d*(stand[24]*(1-motion)+strideBias)+travel*headingZ).add(feet[i]);
      if(dash){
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
      if(dance)ankle.y+=.077*max(0,d*sin(spin));
      if(horon)hits.forEach((h,k)=>{if(k%2===i)ankle.y+=.24*pulse(h-.18,h-.08,h-.05,h)});
      if(zip){const k=pulse(.34,primary-.04,.75,.95);ankle.z-=(i?.88:.76)*k;ankle.y+=(i?.5:.37)*k;ankle.x*=1-.4*k}
      if(snare&&i===0)ankle.z+=.244*pulse(0,.26,.61,.928);
      if(fell){
        ankle.y+=.42*sin(PI*sat((fell-.08)/.4))*(1-.4*dead);ankle.z-=.2*sat(fell/.3)*(1-dead);
        ankle.lerp(V(.2*d,i?.11:.115,i?-.5:-.26),dead)
      }
      // Keep a planted sole at a fixed arena coordinate through torso
      // rotation and root motion. Release on toe-off or beyond leg reach.
      const legPart=limbs[i],angle=yaw+spin,c=cos(angle),s=sin(angle);
      const footYaw=-d*.18-.3*motion*headingX;
      let localYaw=footYaw;
      if(ankle.y>.126||dance||whirl||rolling||fell||air||dash||hop>.004||!Number.isFinite(p.x)||!Number.isFinite(p.z))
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
      chain(thigh,shin,socket,ankle,V(.363*d,0,-1).lerp(V(.25*d,1,-.1),dead),.438,.414);
      foot.position.copy(ankle);
      foot.rotation.set(toe-.405*(air-free)-.75*free*max(0,rise)-.3*tuck+.2*drop+(i?1.15:.05)*dead,localYaw,0,'YXZ');
      foot.userData.planted=!!legPart.pin&&!legPart.pin.turn;
    }
    // The right hand first: it carries the weapon that the left one may hold on to.
    const away=aiming||snare||crown||camp||zip||nap||freed>.5,floor=.02-lift-(p.y||0)-hop;
    for(let i=1;i>=0;i--){
      const {d,arm:upper,fore,hand}=limbs[i],weapon=i?sword:offhand;
      if(!i&&holds>.001&&!away)hands[0].lerp(corner.set(0,min(along,.9*length),0).applyQuaternion(sword.quaternion).add(sword.position),holds);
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
          const target=V(0,1.05,-radius).applyAxisAngle(up,-spin).divide(base.scale)
            .sub(hip.position).sub(hands[i]).normalize();
          dirs[i].lerp(target,correction).normalize()
        }
        // Its edge leads through the plane of the nearest cut of this hand.
        let planes=null;
        if(script?.arms&&spec.cone>0&&acting>0)planes=cuttingPlanes(script,hits).map((n,j)=>[n,hits[j],script.hand[j%script.hand.length]]).filter(([,,who])=>who===i||who===2||!pair);
        for(let n=0;n<4;n++){
          wield(weapon.quaternion,dirs[i],i?turned:-turned);
          if(planes?.length){
            let j=0;while(j<planes.length-1&&t>(planes[j][1]+planes[j+1][1])/2)j++;
            const [plane,h]=planes[j],near=planes[t<h?j-1:j+1];
            wield(lead,dirs[i],i?turned:-turned,plane);
            if(near)lead.slerp(wield(lead2,dirs[i],i?turned:-turned,near[0]),.5-.5*sat(Math.abs(t-(h+near[1])/2)/.07));
            weapon.quaternion.slerp(lead,acting)
          }
          // Nothing sticks in the deck. Raise the end that would.
          let deep=1e-4,end=0;
          if(!rolling)for(const q of corners){
            const under=floor-hands[i].y-corner.set(q.x,q.y-grip,q.z).applyQuaternion(weapon.quaternion).y;
            if(under>deep){deep=under;end=q.y-grip}
          }
          if(deep===1e-4)break;
          if(Math.abs(end)<.3||n===2)hands[i].y+=deep;
          else{dirs[i].y+=deep/end;dirs[i].normalize()}
        }
        weapon.position.copy(hands[i]).addScaledVector(dirs[i],-grip);
        if(i)hands[1].y+=pick;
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
    forged[0]?.flex?.(open);forged[1]?.flex?.(open);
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
      const held=aiming?1:away?0:i||pair?1:holds;
      if(!held)continue;
      const grip=V(0,1,0).applyQuaternion((aiming?bow:i?sword:offhand||sword).quaternion),wrist=V(0,1,0).applyQuaternion(fore.quaternion);
      grip.addScaledVector(wrist,-.6*grip.dot(wrist)).normalize();wrist.addScaledVector(grip,-wrist.dot(grip));
      if(wrist.lengthSq()>.01)hand.quaternion.slerp(half.setFromRotationMatrix(turn.makeBasis(grip,wrist.normalize(),V().crossVectors(grip,wrist))),held)
    }
    if(regalia){
      // In the ceremony she lifts the crown herself: from her hands to her head
      const crowning=ceremony&&(p.party||celebration).win===kit.win,held=crowning?freed*(1-home):0;
      regalia.visible=p.boost>0||rest>.4||crowning&&freed>.5;regalia.position.copy(crownRest);regalia.scale.setScalar(held?ease(2*freed-1):1);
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
