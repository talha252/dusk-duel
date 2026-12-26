// Everything solid on a fighter: armour and hats of the first three, goods of the market, limbs, weapon, bow and arrow.
// The faces and clothes of the guests come from people.js. createFighter() hands over the joints and the tools that build a mesh.
function makeCostume(kit){
  const {sin,cos,PI}=Math;
  const {lite,made,skills,index,T,V,TAU,style,yura,guest,own,worn,outfit,hat,clad,laden,arm,pair,ink,leather,wood,glow,dark,
    mid,cloth,silk,shade,steel,trim,gold,ribbon,sun,shadow,group,hip,chest,head,pelvis,skirt,mat,up,tri,quad,bake,loop,
    stitch,band,rod,patch}=kit;
  const person=createPerson(index,mat,lite,made&&{...made,twin:style===2,crown:own===3||skills[1].id==='promotion'},outfit);
  const ronin=index===0,huntress=index===1,shinobi=index===2;
  // Section through a garment: height, two radii, then depth and lateral offsets.
  // Keep the joins open between sections so the light runs across them.
  function tailored(rows,tone,fold,n=lite?8:20){
    let last;
    rows.forEach(([y,w,r,z=0,x=0],j)=>{
      const line=loop(y,w,r,n,x,z);
      if(fold)line.forEach((p,i)=>fold(p,TAU*(i+.5)/n,j));
      const c=typeof tone==='function'?tone(j):tone;
      if(j)stitch(last,line,c,false);
      if(j===0||j===rows.length-1)for(let i=1;i<n-1;i++){
        if(j)tri(line[0],line[i],line[i+1],c);else tri(line[0],line[i+1],line[i],c)
      }
      last=line
    })
  }
  // Open armour plates wrap only the exposed face of a joint. Their rolled
  // lip casts a narrow shadow over the overlapping plate below.
  function panel(angle,span,y,h,w,r,flare,drop,c,edge,shift=0){
    const n=lite?6:12;
    const at=(u,v,lift=0)=>{
      const t=angle+u*span,bulge=1-u*u,q=flare*(1-v)+lift;
      return V((w+q)*sin(t),y+h*v-drop*bulge*(1-.34*v),shift+(r+q)*cos(t))
    };
    const section=(v,lift)=>Array.from({length:n+1},(_,i)=>at(2*i/n-1,v,lift));
    let below=section(0,lite?.003:-.009);
    const layers=lite?[[.16,0,edge],[1,0,c]]:[[0,.003,ink],[.12,.003,edge],[.16,0,edge],[1,0,c]];
    for(const [v,lift,tone] of layers){
      const above=section(v,lift);
      for(let i=0;i<n;i++)quad(below[i],below[i+1],above[i+1],above[i],tone);
      below=above
    }
    if(!lite)for(const u of [-.77,.77])rod(at(u,.36,-.003),at(u,.36,.004),.0065,trim,.004,4)
  }
  if(clad)person.torso(chest);else{
    const waist=huntress?.164:shinobi?.173:.183;
    tailored([[.02,.196,.142],[.147,waist,.133],[.24,waist+.011,.136],[.37,.221,.148],
      [.48,.245,.159],[.56,.254,.142],[.6,.213,.129],[.656,.133,.102],[.669,.088,.082]],
      j=>j<4?mid:cloth,(p,a,j)=>{
        p.y+=j>=5?.021*cos(a)**2:.008*sin(3*a+j);
        const fold=1+.022*sin(7*a+.82*j);
        p.x*=fold;p.z*=fold
      },lite?14:32);
    // The ronin carries a lacquered cuirass. Lower rows flare over one another.
    if(ronin){
      for(let j=0;j<4;j++){
        const y=.11+j*.073,w=.196+j*.013,z=.151+.005*j;
        tailored([[y,w+.011,z+.009],[y+.009,w+.011,z+.009],[y+.016,w+.007,z+.005],[y+.087,w+.005,z]],
          k=>k===1?j===0?trim:steel:k===2?mid:dark,(p,a)=>{p.y-=.025*cos(a)**4},lite?12:26);
        if(!lite)for(const a of [.34,.85,PI-.34,PI-.85])for(const s of [-1,1]){
          const at=(side,h)=>V(s*(w+.012)*sin(a+side),y+h-.025*cos(a)**4,(z+.01)*cos(a+side));
          for(const t of [-1,1])rod(at(t*.04,-.011),at(-t*.04,.035),.004,ribbon,.004,4)
        }
      }
      tailored([[.387,.245,.174],[.409,.255,.18],[.475,.258,.18],[.535,.245,.159],[.572,.202,.152]],
        j=>j===1?trim:j===4?mid:dark,(p,a)=>{p.y-=.021*cos(a)**6},lite?14:30);
      // A brass setting, a vermilion sun and a small horizon below.
      const boss=(z,r,c)=>rod(V(0,.475,z),V(0,.475,z-.008),r,c,r*.93,lite?8:18);
      boss(-.173,.065,trim);boss(-.181,.054,ink);boss(-.189,.035,ribbon);
      rod(V(-.054,.451,-.198),V(.054,.451,-.198),.005,gold,.005,4)
    }else if(huntress){
      // An ivory shoulder mantle above a quilted indigo bodice. The two
      // points of the hem sweep up at the sides, clear of the drawing arm.
      tailored([[.112,.192,.145],[.173,.18,.147],[.222,.185,.146],[.333,.222,.155],[.391,.232,.161]],
        j=>j===1?dark:mid,(p,a)=>{p.y-=.021*cos(a)**4});
      for(let j=0;j<3;j++)panel(PI,1.38,.164+j*.071,.084,.185+j*.016,.146+j*.005,.009,.025,mid,j===2?trim:steel);
      tailored([[.441,.256,.174],[.451,.26,.178],[.475,.258,.175],[.548,.271,.166],[.584,.233,.15],[.649,.157,.121]],
        j=>j===1?steel:j===2?trim:j===5?silk:cloth,(p,a,j)=>{
          p.y-=.087*Math.abs(cos(a))**5*(1-j/6);p.y+=.014*sin(a)
        },lite?16:34);
      for(const d of [-1,1]){
        rod(V(d*.139,.599,-.118),V(0,.405,-.181),.009,steel,.005,4);
        rod(V(d*.133,.608,-.12),V(0,.428,-.183),.005,trim,.004,4)
      }
      patch(0,.495,-.182,.041,.068,steel);patch(0,.495,-.184,.028,.055,sun);
      patch(0,.495,-.186,.073,.012,trim)
    }else{
      // Ren wears a close-fitting double wrap. Diagonal bands meet across
      // the chest and continue down the flanks to the sash.
      for(let i=0;i<5;i++){
        const y=.12+i*.067,w=.188+i*.015,r=.147+i*.007;
        tailored([[y,w+.007,r+.007],[y+.011,w+.008,r+.008],[y+.08,w,r]],k=>k===1?shade:dark,
          (p,a)=>{p.y+=.043*sin(a+.35)},lite?12:24)
      }
      for(const d of [-1,1]){
        const cord=[V(-d*.165,.602,-.106),V(-d*.112,.513,-.158),V(d*.004,.423,-.183),V(d*.113,.328,-.15),V(d*.196,.231,-.057)];
        for(let j=1;j<cord.length;j++)rod(cord[j-1],cord[j],.024,d===1?leather:shade,.024,4);
        rod(V(d*.078,.467,-.188),V(0,.412,-.211),.006,trim,.009,4)
      }
      patch(0,.411,-.214,.021,.041,ribbon)
    }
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
  if(!clad){
    // The lower fold hangs loose in front. The knot stays under the first
    // links of the simulated ribbons on the back of the left shoulder.
    const width=shinobi?.185:.175;
    tailored([[.581,width,.152],[.62,width+.016,.164],[.643,width,.156],
      [.659,width+.011,.169],[.694,width-.002,.158],[.713,width-.029,.142]],
      j=>[shadow,shadow,ribbon,shadow,ribbon,ribbon][j],(p,a,j)=>{
        p.y+=.021*sin(a+.64*j)-.04*Math.max(0,-cos(a))**3*(1-j/6);
        p.z+=.007*cos(a*4+j)
      },lite?14:30);
    band(.635,.087,.085,.062,ribbon,.066,.073,-.118,.145,6)
  }else if(!guest){
    // A purchased collar keeps its original clearance.
    band(.61,.109,.189,.152,shadow,.172,.141,0,0,12);
    band(.638,.074,.184,.154,ribbon,.192,.164,0,0,12);
    band(.695,.035,.194,.165,sun,.17,.15,0,0,12);
    band(.635,.087,.085,.062,ribbon,.066,.073,-.118,.145,6)
  }
  bake(chest);
  // Split overskirt, layers of black silk and braided belt.
  if(clad)person.skirt(skirt);else{
    // Split riding skirts, longer at the back. Ren has only short tabs.
    const fall=shinobi?.145:ronin?.305:.368;
    tailored([[-.154,.257,.176],[-.102,.25,.171],[.04,.207,.149]],dark,
      (p,a)=>{p.y+=.011*sin(4*a)});
    for(const d of [-1,1]){
      const at=(u,v)=>{
        const a=d*(.053+v*.128+(1.67-.21*v)*u);
        const pleat=.012*sin(u*5*PI)*v;
        // Give the skirt room over the moving thigh before it falls straight.
        const ease=(shinobi?.015:.061)*sin(Math.sqrt(v)*PI)*sin(u*PI*.74);
        return V((.212+.086*v+pleat+ease)*sin(a),.034-v*(fall-.095*u+.018*sin(u*PI)),(.151+.085*v+pleat+ease)*cos(a))
      };
      const n=lite?6:14;
      for(let j=0;j<n;j++){
        const s=j/n,t=(j+1)/n;
        const color=huntress?cloth:mid;
        quad(at(s,0),at(t,0),at(t,.137),at(s,.137),color);
        quad(at(s,.137),at(t,.137),at(t,.43),at(s,.43),color);
        quad(at(s,.43),at(t,.43),at(t,.86),at(s,.86),color);
        quad(at(s,.86),at(t,.86),at(t,.879),at(s,.879),ink);
        quad(at(s,.879),at(t,.879),at(t,.956),at(s,.956),color);
        quad(at(s,.956),at(t,.956),at(t,1),at(s,1),ronin?trim:shade);
      }
      rod(at(0,0),at(0,1),.006,ronin?steel:trim,.005,4)
    }
    bake(skirt)
  }
  band(.012,.114,.216,.166,leather,.208,.162);
  for(const y of [.012,.112])band(y,.012,.22,.17,trim);
  band(.053,.039,.223,.173,ribbon);
  for(const d of [-1,1]){
    const z=clad?.169:.177;
    patch(0,.07,d*z,.063,.063,gold);patch(0,.07,d*(z+.001),.039,.041,ink);
    if(!clad)patch(0,.07,d*(z+.002),.013,.022,ribbon)
  }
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
    // Anchor the chin cords inside the sloped underside of the brim.
    // They bend under the ear and tuck into the veil at the jaw.
    for(const s of [-1,1]){
      const tie=V(s*.174,.237,-.028),ear=V(s*.131,.066,-.038);
      rod(tie,ear,.0045,ribbon);
      rod(ear,V(s*.075,.01,-.05),.0045,ribbon);
      rod(V(s*.134,.076,-.037),V(s*.128,.061,-.039),.0075,trim,.0075,8)
    }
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
    if(clad)person.leg(thigh,shin,foot,d);else{
      person.shoe(foot);
      // A gathered trouser knee, and a wider seat behind the hip socket.
      tailored([[-.488,.061,.062],[-.449,.086,.091],[-.411,.094,.097],[-.376,.097,.098],
        [-.352,.108,.115],[-.328,.1,.116],[-.29,.113,.129],[-.153,.13,.144,.004],
        [-.059,.134,.151,.01],[.019,.099,.117,.018]],j=>j===4?mid:dark,
        (p,a,j)=>{p.y+=.006*sin(a*3+j);p.x*=1+.035*sin(6*a+j*.72)});
      // Only the outside thigh needs hard protection. The inside is free to
      // bend at the crease and the archer's coat has a lighter side guard.
      const side=d*1.82,count=ronin?4:huntress?3:1;
      // Yura bends her lead knee in Guard. Overlap her plates farther
      // down the thigh so the top edge stays clear of the blue sash.
      const top=huntress?-.147:-.066,spacing=huntress?.069:.077;
      for(let j=0;j<count;j++){
        const y=top-(count-1-j)*spacing;
        panel(side,1.03,y,.09,.13+j*.004,.141+j*.003,.023,.046,huntress?cloth:mid,j?steel:trim)
      }
      if(shinobi)for(const y of [-.305,-.262])band(y,.026,.115,.134,leather,.119,.139);
      bake(thigh);
      // Taper in from a high calf. A separate knee shell follows the shin.
      tailored([[-.414,.061,.073],[-.35,.068,.073,.002],[-.268,.076,.086,.008],
        [-.176,.093,.107,.014],[-.114,.099,.111,.012],[-.063,.091,.092,.002],
        [-.014,.092,.093],[.019,.078,.072],[.047,.048,.055]],j=>j===6?leather:ink);
      for(const [y,w,r] of [[-.341,.076,.082],[-.248,.088,.101],[-.115,.102,.117]]){
        band(y,.021,w,r,shinobi?shade:leather,w+.002,r+.003,0,.01,8)
      }
      panel(PI,1.14,-.286,.207,.101,.112,-.022,.039,ronin?steel:huntress?mid:shade,trim,-.005);
      panel(PI,1.29,-.057,.101,.11,.124,.004,.048,ronin?mid:huntress?cloth:dark,steel,-.008);
      if(!lite)rod(V(0,-.309,-.097),V(0,-.106,-.12),.004,steel,.008,4);
      bake(shin)
    }
    if(clad)person.limb(arm,fore,hand,d);else{
      // Rounded shoulder over a sleeve that narrows into the elbow. Yura
      // keeps the string side clear and carries a longer bow-arm guard.
      tailored([[-.377,.056,.059],[-.338,.075,.078],[-.292,.071,.08],
        [-.27,.081,.086],[-.246,.076,.085],[-.204,.086,.097,-.004],
        [-.112,.089,.104],[-.069,.101,.115],[-.015,.112,.124],
        [.034,.103,.105],[.072,.073,.079],[.086,.035,.048]],j=>j<3?leather:j===4?shade:cloth,
        (p,a,j)=>{p.x+=d*.006*cos(a*3+.65*j);p.y+=.007*sin(a*2+j)});
      const plates=ronin?3:huntress&&d<0?2:1;
      for(let j=0;j<plates;j++){
        const top=j===plates-1,y=-.053-(plates-1-j)*.069;
        panel(d*PI/2,1.37,y,.086,top?.117:.107,top?.135:.124,.025,.032,
          ronin?dark:huntress?cloth:mid,j?steel:trim)
      }
      if(ronin||huntress&&d<0)panel(d*PI/2,1.19,.04,.052,.071,.085,.053,.016,huntress?silk:mid,steel);
      if(shinobi)band(-.175,.031,.096,.106,leather);
      bake(arm);
      tailored([[-.313,.05,.057],[-.245,.056,.064],[-.175,.067,.074],
        [-.106,.084,.087],[-.058,.085,.093],[.006,.074,.072],[.038,.039,.044]],ink);
      const long=huntress&&d<0;
      panel(d*1.98,1.46,-.248,long?.231:.184,.09,.095,-.019,.024,
        long?cloth:ronin?mid:dark,trim);
      for(const y of [-.274,-.215,-.087]){
        const w=.067+(y+.27)*.157;
        band(y,.016,w,w+.007,y===-.274?trim:leather,undefined,undefined,0,0,8)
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
  const trap=yura?group(hip):null;
  if(trap){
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
  return {person,looks,regalia,crownRest,alive,headwear,cape,limbs,length,offhand,sword,forged,blade,box,belt,trap,bow,ends,
    bladed,strings,arrow,fan}
}
