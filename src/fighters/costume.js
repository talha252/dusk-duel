// Everything solid on a fighter: armour and hats of the first three, goods of the market, limbs, weapon, bow and arrow.
// The faces and clothes of the guests come from people.js. createFighter() hands over the joints and the tools that build a mesh.
function makeCostume(kit){
  const {sin,cos,PI}=Math;
  const {lite,made,skills,index,T,V,TAU,style,yura,guest,own,worn,outfit,hat,clad,laden,arm,pair,ink,leather,wood,glow,dark,
    mid,cloth,silk,shade,steel,trim,gold,ribbon,sun,shadow,group,hip,chest,head,pelvis,skirt,mat,up,tri,quad,bake,loop,
    stitch,band,rod,patch}=kit;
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
