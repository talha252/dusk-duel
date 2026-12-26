// What a person wears from the neck down, the hair that hangs loose, and the two that hide the face: Ren's fox mask and Yura's hood.
// createPerson() in people.js hands over its brushes and who is being dressed.
function makeClothes(kit){
  const {sin,cos,min,max,abs,PI,exp,atan2}=Math;
  const {index,lite,made,outfit,TAU,V,C,sat,mix,ease,curve,face,deep,between,who,twin,cut,jacket,hoodie,sailor,skin,flush,shade,
    white,blend,finish,drawn,bake,sheet,tube,spline}=kit;
  // Clothes from the photos: a claret tee with a sky blue and white collar, a grey hoodie, a dark button-up shirt, a striped knit under
  // a hooded jacket, a navy coat over a black tee, here with brass buttons, rope and an anchor,
  // a green shearling coat over a brick red knit with a bottle of the Secret Sauce, and a midnight jacket
  // lined in teal over a black tee with an equaliser and a golden note, a green felt jacket
  // with a black collar over a black tee, with a small kemençe from Trabzon.
  const ownWear=[
    {cloth:0x86283c,fold:0x3b0f1b,light:0xb55a6c,ring:[0x6cc4e2,0xf6f1f4],neck:.063,arm:.8,guard:0x5a2436,band:0xe3b56c,pants:0x352733,plate:0xd8c9b8,boot:0x43202b,loose:.35,
      rows:[[.02,.186,.138],[.1,.192,.146],[.18,.192,.146],[.28,.203,.15],[.37,.216,.172],[.45,.224,.166],[.52,.229,.146],[.57,.212,.133],[.61,.166,.12],[.64,.126,.108],[.655,.112,.1]],dip:.062},
    {cloth:0xa29c95,fold:0x5a5551,light:0xcdc8c1,neck:.084,arm:1.06,guard:0xe9dfcd,band:0xc78d1c,pants:0x3d3c42,plate:0x8a6a2c,boot:0x33291f,loose:.9,lining:0xb9b3ab,
      rows:[[-.05,.214,.17],[-.028,.226,.18],[-.01,.252,.2],[.05,.256,.204],[.12,.248,.198],[.2,.244,.194],[.3,.245,.187],[.4,.255,.185],[.48,.266,.179],[.54,.268,.164],[.58,.25,.15],[.612,.2,.136],[.64,.147,.121],[.66,.12,.109]],dip:.104},
    {cloth:0x4a4136,fold:0x231e18,light:0x685c4c,neck:.084,arm:1.1,guard:0x3b261b,band:0xb98a4e,pants:0x35362b,plate:0x5b6141,boot:0x2b221b,loose:.6,
      rows:[[.02,.206,.156],[.09,.222,.172],[.17,.232,.18],[.27,.238,.178],[.37,.252,.182],[.46,.266,.178],[.53,.27,.163],[.575,.256,.15],[.61,.206,.134],[.64,.146,.118],[.66,.118,.106]],dip:0},
    {cloth:0x3f3c42,fold:0x1b1a1f,light:0x65616a,neck:.084,arm:1.1,guard:0x33241c,band:0xc98a4a,pants:0x2f3850,plate:0xc25a26,boot:0x25232a,loose:.7,
      lining:0x8b8379,knit:[[.6,0x2b3c5c],[.38,0xd9591f],[.22,0xaebfc9],[-1,0x2b3c5c]],
      rows:[[.02,.206,.158],[.09,.222,.174],[.17,.232,.182],[.27,.238,.18],[.37,.25,.182],[.46,.262,.178],[.53,.266,.163],[.575,.252,.15],[.61,.204,.136],[.64,.146,.12],[.665,.116,.107]],dip:.012},
    {cloth:0x2c3a4c,fold:0x111924,light:0x4d6076,neck:.083,arm:1.08,guard:0x2c2019,band:0xcaa257,pants:0x23262e,plate:0x3d5670,boot:0x1e1c20,loose:.55,
      lining:0x1c2634,knit:[[-1,0x17161a]],
      rows:[[.02,.204,.154],[.09,.218,.168],[.17,.228,.175],[.27,.236,.176],[.37,.25,.181],[.46,.263,.177],[.53,.267,.162],[.575,.253,.149],[.61,.204,.134],[.64,.144,.118],[.66,.116,.106]],dip:.018},
    {cloth:0x4a6238,fold:0x1f2c17,light:0x7d9a5c,lapel:0xf0e2c2,badge:'sauce',neck:.085,arm:1.1,guard:0x2e2a22,band:0xb8c95a,pants:0x34352f,plate:0x565a40,boot:0x26221d,loose:.85,
      lining:0x55593f,knit:[[-1,0x9c3420]],
      rows:[[.02,.208,.16],[.09,.224,.176],[.17,.234,.184],[.27,.24,.182],[.37,.252,.184],[.46,.264,.178],[.53,.268,.163],[.575,.254,.15],[.61,.205,.135],[.64,.146,.119],[.66,.117,.106]],dip:.014},
    {cloth:0x232c52,fold:0x0d1124,light:0x4a5a92,lapel:0x1fa891,badge:'note',neck:.084,arm:1.06,guard:0x1c1a1e,band:0x5fd8c0,pants:0x2a2c33,plate:0x33415c,boot:0x1c1b1f,loose:.6,
      lining:0x141b2a,knit:[[-1,0x1c1b20]],
      rows:[[.02,.204,.154],[.09,.218,.168],[.17,.228,.175],[.27,.236,.176],[.37,.25,.181],[.46,.262,.176],[.53,.266,.161],[.575,.252,.148],[.61,.204,.134],[.64,.144,.118],[.66,.116,.106]],dip:.016},
    {cloth:0x159a58,fold:0x07452a,light:0x45c583,lapel:0x1b1b20,badge:'fiddle',neck:.086,arm:1.12,guard:0x33241b,band:0xc9a05a,pants:0x24262d,plate:0x7a1f3a,boot:0x1f1b1a,loose:.7,
      lining:0x1a1a1e,knit:[[-1,0x17171b]],
      rows:[[.02,.21,.16],[.09,.226,.176],[.17,.236,.184],[.27,.242,.182],[.37,.254,.184],[.46,.267,.178],[.53,.271,.163],[.575,.257,.15],[.61,.207,.135],[.64,.147,.119],[.66,.118,.106]],dip:.03}
  ],wear=ownWear[index-3]||{cloth:0,fold:0,light:0,neck:.084,arm:1.06,guard:0x2c2019,band:0xd9b062,pants:[0x152835,0x3a3860,0x2b1a3d][index],plate:[0x20515a,0x8d88a8,0x522364][index],boot:[0x0f1c24,0x24233a,0x1d1228][index]};
  if(made)Object.assign(wear,{cloth:C(made.cloth),fold:deep(made.cloth,.45),light:between(made.cloth,0xffffff,.28),ring:0});
  if(outfit){
    // The cloth hangs on the wearer's own build: the measures of whoever owns that cut, slimmer for Merve.
    const {rows,dip,loose}=ownWear[{hoodie:1,shirt:2}[cut]??6],slim=index===3?.9:1;
    Object.assign(wear,cut===(index===3?'tee':'')?{}:{rows:rows.map(([y,x,z])=>[y,x*slim,z*slim]),dip:cut==='tee'?.024:dip,loose},{lapel:0,badge:'',ring:0},outfit)
  }
  const cloth=C(wear.cloth),crease=C(wear.fold),sheen=C(wear.light);
  // The eight original guest outfits. The fit follows the garment rather
  // than the motion set. A bought outfit always brings its own cut and print.
  const fit=!made&&!outfit&&[
    {sleeve:1,waist:.013,hem:.19,thigh:.83,plates:3,calf:.84,panel:0x79bfd5,shin:0x65404a}, // Merve, club colours
    {sleeve:1.08,waist:.003,hem:.14,thigh:.93,plates:2,calf:.95,panel:0x635d56,shin:0x544632}, // Talha, canvas
    {sleeve:.93,waist:.017,hem:.22,thigh:.88,plates:3,calf:.92,panel:0x786249,shin:0x35352c}, // Enes, brushed cotton
    {sleeve:1.04,waist:.006,hem:.18,thigh:.94,plates:2,calf:.98,panel:0xc95924,shin:0x434c5a}, // Ferit, expedition shell
    {sleeve:.97,waist:.014,hem:.29,thigh:.89,plates:3,calf:.91,panel:0x172235,shin:0x263849}, // Ahmet Hakan, naval wool
    {sleeve:1.09,waist:.005,hem:.24,thigh:.98,plates:3,calf:1,panel:0xede0c3,shin:0x493829}, // Haluk, shearling
    {sleeve:.92,waist:.018,hem:.16,thigh:.84,plates:2,calf:.87,panel:0x218e83,shin:0x25303c}, // Arda, satin piping
    {sleeve:1.04,waist:.011,hem:.27,thigh:.98,plates:4,calf:1,panel:0x302b28,shin:0x56372c} // Sanjar, saddle leather
  ][index-3];
  // Fabric gathers in ridges with a lit crest and a dark valley.
  // A print brings its own colours. It asks for the angle around the body (0 in front), the height and the part.
  const ridge=x=>(1-abs(sin(x)))**1.6,fabric=(f,print)=>{
    finish(...wear.finish||[.03,hoodie?.32:.14]);
    if(print!=null){const c=C(print);return f<.5?c.multiplyScalar(.42+1.16*f):blend(c,white,(f-.5)*.3)}
    return f<.5?blend(crease,cloth,f*2):blend(cloth,sheen,f*2-1)};
  const hide=(f)=>{finish(.3,.04);return blend(C(0x5b3a28),C(0x2b1912),f)},turned=c=>wear.lapel?(finish(.02,index===8?.4:.12),blend(C(wear.lapel).multiplyScalar(.35+.5*c.g/cloth.g),C(wear.lapel),.45)):c,gild=(c,f=0)=>{finish(.62,-1);return blend(C(c),C(0x3a2413),f)};
  function torso(parent){
    const {rows,dip,loose}=wear,shirt=cut==='shirt',rich=wear.print?2:1;
    const fold=(a,y)=>{
      const s=abs(atan2(sin(a),cos(a))),side=exp(-(((s-1.5)/.62)**2));
      return .009*ridge(6.5*a+.7*sin(9*y))*exp(-(((y-.115)/.065)**2))+.0075*ridge(11*y+2.6*abs(s-1.5)+index)*side*exp(-(((y-.38)/.15)**2))
        +.011*loose*ridge(2.5*a+1.4*sin(3.4*y)+index)*sat((.56-y)/.16)*sat(y/.12)+.004*ridge(5*a-13*y)*sat((y-.42)/.08)*sat((.62-y)/.05)
    };
    const skinAt=(a,y,lift=0)=>{
      const dart=fit?fit.waist*exp(-(((y-.224)/.135)**2)):0;
      const w=curve(y,rows.map(r=>[r[0],r[1]]))-dart,z=curve(y,rows.map(r=>[r[0],r[2]]))-.55*dart,q=2/2.35,x=sin(a),c=cos(a);
      return V(Math.sign(x)*abs(x)**q*(w+lift),y-dip*ease((y-.5)/.15)*max(0,c)**(hoodie?3.4:2),-Math.sign(c)*abs(c)**q*(z*(c<0?.96:1)+lift))
    };
    const shade2=(a,y)=>fabric(hoodie&&y<-.012?.2+.45*ridge(26*a):.42+fold(a,y)*46-(hoodie?0:.3*sat((.13-y)/.06)),wear.print?.(atan2(sin(a),cos(a)),y,'body'));
    // The shirt opens in a V. Tees close at a ribbed collar.
    const knit=(f,y)=>{finish(.02,sailor?.12:.34);const c=C(wear.knit.find(k=>y>k[0])[1]);return c.multiplyScalar(.55+f*.8+.1*(Math.round(y*150)%2))};
    const ribbed=(c,v)=>{finish(.03,.34);return C(c).multiplyScalar(.86+.14*(Math.round(v*48)%2))};
    const gap=y=>shirt?.62*ease((y-.45)/.2)+.012:0,top=rows.at(-1)[0];
    sheet(76*rich,34*rich,(u,v)=>{const y=mix(rows[0][0],top,v**.92),g=gap(y),a=mix(g,TAU-g,u);return skinAt(a,y,fold(a,y))},(u,v)=>{const y=mix(rows[0][0],top,v**.92),g=gap(y),a=mix(g,TAU-g,u);return jacket?knit(.42+fold(a,y)*30,y):shade2(a,y)},!shirt);
    // Neck, collarbones and the hollow between them
    finish(.24,1);
    const N=wear.neck,neck=[[.3,.18,.12,0],[.42,.17,.115,0],[.55,.17,.112,0],[.6,.142,.104,.004],[.635,.104,.092,.01],[.665,N*1.12,N*1.08,.014],[.71,N,N,.018],[.77,N*.98,N,.022],[.83,N*1.04,N*1.08,.022]];
    sheet(36,30,(u,v)=>{
      const y=mix(.3,.83,v),a=TAU*u,s=abs(atan2(sin(a),cos(a))),k=i=>curve(y,neck.map(r=>[r[0],r[i]]));
      const cord=.0055*exp(-(((s-mix(.16,1.25,sat((y-.63)/.17)))/.17)**2))*sat((y-.61)/.03),bone=.006*exp(-(((y-.607-.022*sat(s/1.2))/.009)**2))*exp(-(((s-.75)/.55)**2)),apple=index>3&&!made?.lashes?.0045*exp(-((s/.17)**2)-(((y-.725)/.018)**2)):0;
      return V((k(1)+cord+bone)*sin(a),y,k(3)-(k(2)+cord+bone+apple)*cos(a))
    },(u,v)=>{
      const y=mix(.3,.83,v),a=TAU*u,s=abs(atan2(sin(a),cos(a))),notch=exp(-((s/.16)**2)-(((y-.628)/.016)**2)),under=ease((y-.7)/.07)*.5,groove=exp(-(((s-mix(.4,1.55,sat((y-.63)/.17)))/.15)**2))*.16*sat((y-.62)/.03);
      const c=blend(blend(skin,flush,.12),shade,notch*.35+under+groove);
      return index>3&&(!made||made.beard)?c.lerp(C(who.hair),[.5,.55,.3,.26,.34,.3,.42][index-4]*ease((y-(hoodie?.69:.725))/.05)*max(0,cos(a))**.6):c
    });
    if(shirt){
      // Stand collar with folded points, a placket and pale buttons
      for(const d of [1,-1]){
        sheet(18,6,(u,v)=>{
          const k=Math.round(v*6),point=(1-u)**5,a=d*(mix(.6,PI,u)+(k>3?.24*point*(k-3)/3:0)),y=mix(.645,.695,ease(u*1.7));
          const shut=k<3?sat((.16-u)/.1):0,r=mix([.103,.108,.111,.118,.133,.15,.166][k],.117,shut),fall=mix([-.03,.004,.026,.027,.008,-.018,-.044][k],.025,shut)-(k>3?.034*point*(k-3)/3:0);
          return V(r*sin(a),y+fall,.012-r*.94*cos(a))
        },(u,v)=>fabric([.12,.25,.7,.95,.62,.5,u<.06?.3:.4][Math.round(v*6)]),false);
        // Turned edges of the opening
        const edge=Array.from({length:12},(_,i)=>{const y=mix(.44,.645,i/11);return skinAt(d*(gap(y)+.02),y,.005)});
        sheet(2,11,(u,v)=>edge[Math.round(v*11)].clone().add(V(d*mix(-.006,.026,u),0,-.003*sin(PI*u))),(u,v)=>fabric(u===0?.2:u===1?.45:.78),false)
      }
      sheet(4,22,(u,v)=>{const y=mix(.03,.46,v),a=mix(-.1,.1,u);return skinAt(a,y,.0065+.0025*(u>.1&&u<.9)+.003*ridge(9*y))},(u,v)=>fabric(u===0||u===1?.12:.72),false);
      for(const y of [.13,.21,.29,.37,.44]){
        const p=skinAt(0,y,.012);
        sheet(10,3,(u,v)=>{const r=[.0088,.0088,.0062,0][Math.round(v*3)];return p.clone().add(V(r*sin(TAU*u),r*cos(TAU*u),[.003,-.0025,-.0018,-.0014][Math.round(v*3)]))},(u,v)=>{finish(.6,.04);return C([0x8d8072,0xe6dccb,0xb9ab98,0x6b5d50][Math.round(v*3)])})
      }
    }else if(jacket)tube(Array.from({length:49},(_,i)=>{const a=TAU*i/48;return skinAt(a,top,.001)}),v=>.0085,(u,v)=>knit(.35+.35*(Math.round(v*48)%2),top),7);
    else if(!hoodie)tube(Array.from({length:49},(_,i)=>{const a=TAU*i/48;return skinAt(a,top,.001).add(V(0,.001,0))}),v=>.0058,(u,v)=>wear.ring?ribbed(wear.ring[0],v):fabric(.42+.2*(Math.round(v*48)%2)),7);
    // A second, white line runs around the chest below the ribbed collar
    if(wear.ring)sheet(48,2,(u,v)=>skinAt(TAU*u,top-.016-.007*v,.0045),(u,v)=>ribbed(wear.ring[1],u));
    if(hoodie){
      // Pouch pocket, then the hood: crossed over at the throat, rising round the neck to a soft heap behind
      sheet(22,9,(u,v)=>{const y=mix(.03,.2,v),half=mix(.68,.36,ease((v-.3)/.7)),a=mix(-half,half,u);return skinAt(a,y,.005+.006*sin(PI*u)**.4*sin(PI*v)**.4+fold(a,y))},(u,v)=>fabric(u===0||u===1?.05:v===0||v===1?.22:.5+.25*ridge(3*u+5*v)-.2*(u<.1||u>.9)),false);
      const lining=C(wear.lining);
      sheet(80,11,(u,v)=>{
        // The roll follows the neckline: a flat overlap at the throat, thick folds behind.
        const a=mix(-.42,TAU+.42,u),b=ease((1-cos(a))*.62),t=mix(-.9,3.5,v),r=mix(.0135,.064,b**1.25)*(1+.08*sin(3*a+1)),e=skinAt(a,top,0),o=V(e.x*1.02,0,e.z).normalize(),lap=.012*ease((u-.9)/.05);
        return e.addScaledVector(o,mix(.006,.03,b)+r*cos(t)*.95+lap+.0045*ridge(4*a+3*v)*b).add(V(0,mix(-.004,.026,b)+r*sin(t)*mix(1.25,.9,b)-lap*.4+.01*sin(2*a)*b,0))
      },(u,v)=>{const f=.5+.4*ridge(5*TAU*u+4*v)-.35*(v<.08)-.4*(v>.94);const c=fabric(f);return v>.52?blend(c,lining,.35):c},false)
    }
    if(jacket){
      // An open jacket: shell, zip edges and either a slumped hood or a folded collar.
      const hood=cut==='parka',part=y=>mix(.3,.85,ease((y-.12)/.5)),lining=C(wear.lining),low=.0,high=.638,lift=y=>.017+.012*ease((.2-y)/.2);
      const shell=(a,y,k=0)=>skinAt(a,y,lift(y)+fold(a,y)*.8+k);
      sheet(84*rich,30*rich,(u,v)=>{const y=mix(low,high,v),g=part(y);return shell(mix(g,TAU-g,u),y)},(u,v)=>{const y=mix(low,high,v),g=part(y);return shade2(mix(g,TAU-g,u),y)},false);
      sheet(60,2,(u,v)=>{const g=part(low);return shell(mix(g,TAU-g,u),low+[-.012,.01,.034][Math.round(v*2)],.006)},(u,v)=>fabric([.1,.7,.25][Math.round(v*2)]),false);
      for(const d of [1,-1]){
        // Lapel turned out over the shell, then the metal zip along the edge
        const at=(v,s)=>{const y=mix(.03,high,v),wide=(hood?.05+.2*ease((v-.45)/.5):.05+.26*ease((v-.58)/.3))*s;return skinAt(d*(part(y)+wide),y,lift(y)+.004+.008*sin(PI*s))};
        sheet(6,26,(u,v)=>at(v,u),(u,v)=>{const c=fabric(u===0?.15:sailor?(u===1?.95:.66):.62);return hood&&v>.42?blend(lining,crease,u===0?.5:.3*ridge(30*v+6*u)):turned(c)},false);
        tube(Array.from({length:22},(_,i)=>at(i/21,0).add(V(0,0,-.002))),.0042,(u,v)=>{if(!hood)return fabric(.2);finish(.5,-1);return C(Math.round(v*21)%2?0x4a464e:0x7d7883)},5);
        // Two rows of brass buttons
        if(sailor)for(const y of [.1,.185,.27,.355]){
          const p=skinAt(d*(part(y)+.17),y,lift(y)+.006),n=V(p.x*.9,0,p.z).normalize(),x=V(-n.z,0,n.x);
          sheet(14,4,(u,v)=>{const r=[.0165,.0165,.0125,.0105,0][Math.round(v*4)];return p.clone().addScaledVector(x,r*sin(TAU*u)).add(V(0,r*cos(TAU*u),0)).addScaledVector(n,[-.002,.004,.0065,.005,.0062][Math.round(v*4)])},(u,v)=>gild(0xf0c465,v===.75?.45:0))
        }
        const pocket=[.95,1.2,1.45].map(a=>shell(d*a,.13+.05*(a-.95),.004));tube(pocket,.004,crease,5)
      }
      if(hood)sheet(52,10,(u,v)=>{
        // The hood lies in a thick roll behind the neck and opens at the throat.
        const a=mix(.62,TAU-.62,u),b=ease((1-cos(a))/2),t=mix(-.9,3.6,v),r=mix(.026,.062,b),c=mix(.128,.158,b);
        const w=c+r*cos(t)*.95+.004*ridge(5*a+3*v);return V(w*sin(a),mix(.655,.688,b)+r*sin(t)*mix(1,.85,b),.014-w*mix(.95,1,b)*cos(a))
      },(u,v)=>v>.5?blend(lining,crease,.15+.45*ridge(9*u*TAU+4*v)*.5+(v>.9?.4:0)):fabric(.35+.4*v),false);
      else for(const d of [1,-1])sheet(20,6,(u,v)=>{
        const k=Math.round(v*6),point=(1-u)**4,a=d*(mix(.72,PI,u)+(k>3?.2*point*(k-3)/3:0)),y=mix(.65,.7,ease(u*1.7));
        const r=[.112,.117,.121,.13,.148,.168,.188][k],fall=[-.02,.012,.033,.036,.014,-.014,-.042][k]-(k>3?.04*point*(k-3)/3:0);return V(r*sin(a),y+fall,.012-r*.95*cos(a))
      },(u,v)=>turned(fabric([.1,.2,.55,.95,.68,.55,.2][Math.round(v*6)])),false)
    }
    // Cut the shoulders against the surface of the fitted torso. Yokes
    // continue over the back so they also read from behind the player.
    if(fit){
      const panel=C(fit.panel),edge=(a,y,h=0)=>skinAt(a,y,(jacket?.021:.004)+fold(a,y)+h);
      if(hoodie){
        // The hood's knotted cords cast a shadow on the cotton.
        for(const d of [-1,1]){
          const path=spline([edge(.49*d,.626,.019),edge(.45*d,.53,.023),edge(.35*d,.44,.019),edge(.31*d,.37+d*.023,.017)],9);
          finish(.07,.28);tube(path,.0058,C(0xeae2d4),6);
          tube([path[8],path[9]],.007,()=>gild(wear.band),6)
        }
      }else for(const d of [-1,1]){
        const yoke=(u,v)=>{
          const a=mix(jacket?1.04:.57,PI,u),end=index===6?.403:index===8?.514:index===3?.592:.483;
          const seam=mix(.565,end,ease(u*3))+.028*sin(PI*u)-.042*ease((u-.7)/.3);
          return edge(d*a,mix(seam,.633,v),.004*sin(PI*v))
        };
        sheet(26,5,yoke,(u,v)=>{
          const border=v===0||v===1,nap=index===8;
          finish(index===10?.29:.08,nap?.36:.16);
          const color=index===5||index===9?cloth:panel;
          return border?blend(color,crease,.55):color.clone().multiplyScalar(.79+.21*sin(v*PI)+.14*ridge(20*u+3*v))
        },false);
        if(!lite||index===9){
          const seam=Array.from({length:18},(_,i)=>yoke(i/17,0));
          finish(.12,.16);tube(seam,index===9?.006:.0035,index===3?white:index===9?panel:crease,5)
        }
        if(index===5||index===10){
          // Angled breast pocket with a folded flap and snap.
          const at=(u,v,h=0)=>edge(d*mix(index===5?.22:.85,index===5?.72:1.28,u),.427-.129*v+.013*u,.004+h);
          sheet(8,6,(u,v)=>at(u,v,.009*sin(PI*u)*sin(PI*v)),(u,v)=>fabric(.34+.28*sin(PI*u)*sin(PI*v)),false);
          sheet(8,3,(u,v)=>at(u,v*(.25+.08*sin(PI*u)),.014),(u,v)=>fabric(v===1?.28:.7),false);
          const snap=at(.5,.19,.018);
          sheet(8,2,(u,v)=>snap.clone().add(V(.008*(1-v)*cos(u*TAU),.008*(1-v)*sin(u*TAU),-.003*v)),()=>gild(wear.band))
        }
      }
    }
    // Harness for the quiver or the twin sheaths: a straight line over the cloth, from shoulder to waist
    const strap=(x0,x1,back,w)=>{
      const peak=curve(-abs(x0),rows.slice(-5).map(r=>[-r[1],r[0]])),lean=V(peak-.11,x1-x0,0).normalize();
      const point=(u,v)=>{
        const y=mix(peak,.11,v),x=mix(x0,x1,v),half=curve(y,rows.map(r=>[r[0],r[1]])),a=Math.asin(max(-1,min(1,Math.sign(x)*(abs(x)/half)**1.175)));
        return skinAt(back?PI-a:a,y,(jacket?.036+.012*ease((.2-y)/.2):hoodie?.021:.0135)+.003*sin(PI*u)).addScaledVector(lean,(u-.5)*w)
      };
      // Rope for the sailor, leather for everyone else
      if(index===7)tube(Array.from({length:40},(_,i)=>point(.5,(i/39)**2)),.0125,(u,v)=>{finish(.05,.36);return blend(C(0xd9c190),C(0x6d5530),1.15*ridge(PI*(2*u+46*v))**.7)},10);
      else sheet(4,34,(u,v)=>point(u,v*v),(u,v)=>hide(u===0||u===1?.95:.3*ridge(40*v)),false)
    };
    for(const back of [false,true]){strap(.165,-.185,back,twin?.034:.046);if(twin)strap(-.165,.185,back,.034)}
    const b=skinAt(-.01,.352,jacket?.05:hoodie?.028:.021);
    // A bow tie sits right under the chin.
    if(wear.bow)for(const d of [1,-1])sheet(16,6,(u,v)=>{const p=skinAt(0,top-.012,.016),w=.012+.024*sat(v*1.6);return p.add(V(d*(.006+.058*v),w*cos(TAU*u),.011*sin(TAU*u)))},(u,v)=>{finish(.4,.04);return blend(C(wear.bow),C(0),.45*ridge(TAU*u*1.5)*(1-v))});
    if(index===7){
      // The anchor he came home with
      const rope=(q,r)=>tube(q.map(([x,y])=>b.clone().add(V(x,y,-.008))),r,()=>gild(0xf4cd72),8),turn=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
      rope(turn(16,u=>[.0125*sin(TAU*u),.05+.0125*cos(TAU*u)]),.0036);rope([[0,.038],[0,0],[0,-.046]],.0058);rope([[-.027,.022],[0,.0235],[.027,.022]],.0046);
      rope(turn(14,u=>{const a=mix(-1.22,1.22,u);return [.041*sin(a),-.007-.041*cos(a)]}),v=>.0052*(1-.35*abs(2*v-1)));
      for(const d of [1,-1])rope([[d*.024,-.012],[d*.0395,.006],[d*.0465,-.022]],.0036)
    }else if(index===6){
      // A trailblazer finds the way: a brass compass on the strap, red needle north
      const dial=(r,z)=>(u,v)=>b.clone().add(V(r*v*sin(TAU*u),r*v*cos(TAU*u),z));
      sheet(26,3,(u,v)=>{const r=[.038,.038,.032,.03][Math.round(v*3)];return b.clone().add(V(r*sin(TAU*u),r*cos(TAU*u),[.008,-.009,-.012,-.006][Math.round(v*3)]))},(u,v)=>gild(0xe9b75a,v>.9?.5:0));
      finish(.8,.04);sheet(26,1,dial(.0305,-.0065),()=>C(0xf4efe2));
      for(const [d,c] of [[1,0xe0402a],[-1,0x2b3a4c]])sheet(2,1,(u,v)=>b.clone().add(V(.0052*(1-v)*(2*u-1)+d*.013*v,d*.0235*v,-.0085)),()=>C(c),false);
      gild(0xf0c46a);sheet(8,1,dial(.0042,-.0095),()=>gild(0xf0c46a))
    }else if(wear.badge==='sauce'){
      // The Secret Sauce travels on the strap: a red bottle with a cream label and a pointed cap
      const shape=[[0,-.062],[.019,-.062],[.0215,-.05],[.0215,.022],[.017,.034],[.0125,.038]],cap=[[.015,.036],[.015,.048],[.006,.058],[.0035,.076],[0,.077]],hang=(q,tone)=>sheet(18,q.length-1,(u,v)=>{const [r,y]=q[Math.round(v*(q.length-1))];return b.clone().add(V(r*sin(TAU*u)-.12*y,y,-.02-r*cos(TAU*u)))},tone);
      hang(shape,()=>(finish(.75,.04),C(0xd3230f)));hang(cap,()=>(finish(.6,.04),C(0xf6c12e)));
      hang([[.0222,-.036],[.0225,-.035],[.0225,.008],[.0222,.009]],()=>(finish(.1,.1),C(0xf7ecd2)));
      hang([[.0229,-.022],[.0231,-.021],[.0231,-.006],[.0229,-.005]],(u)=>C(abs(u-.5)>.36?0x3f6b2a:0xf7ecd2));
      hang([[.0224,.013],[.026,.017],[.0224,.021]],()=>gild(wear.band,.2))
    }else if(wear.badge==='note'){
      // The beat across the chest and a golden pair of notes where the straps cross
      const beat=[.45,.8,.55,1,.7,.9,.5,.75,.4];
      beat.forEach((k,i)=>{const a=(i-4)*.105;for(let j=0;j<Math.round(k*7);j++)sheet(3,1,(u,v)=>skinAt(a+(u-.5)*.075,.405+.017*j+.0115*v,.004),()=>(finish(.5,.7),blend(C(0x23cdb0),C(0xd8fff4),j/7)),false)});
      const rope=(q,r)=>tube(q.map(([x,y])=>b.clone().add(V(x,y,-.012))),r,()=>gild(0xffd166),8);
      rope([[.024,-.026],[.024,.04]],.0046);rope([[-.022,-.036],[-.022,.03]],.0046);rope([[-.024,.028],[.026,.039]],.0075);
      for(const [x,y] of [[.0325,-.028],[-.0135,-.038]])sheet(14,8,(u,v)=>b.clone().add(V(x+.0155*sin(PI*v)*sin(TAU*u),y+.0115*cos(PI*v)+.004*sin(PI*v)*sin(TAU*u),-.012-.009*sin(PI*v)*cos(TAU*u))),()=>gild(0xffd166))
    }else if(wear.badge==='fiddle'){
      // A kemençe hangs on the strap, the narrow fiddle of the Black Sea coast: long box, short neck, three strings
      const hang=(q,tone)=>sheet(18,q.length-1,(u,v)=>{const [w,y,d=.55]=q[Math.round(v*(q.length-1))];return b.clone().add(V(w*sin(TAU*u)-.3*y,y,-.022-w*d*cos(TAU*u)))},tone);
      const wood=(c,f)=>(finish(.5,.04),blend(C(c),C(0x2a1109),f));
      hang([[0,-.082],[.021,-.081],[.0235,-.07],[.025,-.02],[.0225,.028],[.018,.036],[0,.037]],(u,v)=>wood(0xa5562a,.3*abs(sin(TAU*u))+.15*(v>.8)));
      hang([[.0085,.034,.8],[.008,.072,.8],[.0165,.08,.6],[.0175,.096,.6],[.009,.106,.6],[0,.107]],()=>wood(0x6b2f18,.2));
      finish(.8,.04);
      for(const k of [-1,0,1])tube([V(k*.006+.021,-.07,-.0375),V(k*.006+.004,-.012,-.041),V(k*.0035-.024,.08,-.033)].map(q=>q.add(b)),.0011,()=>C(0xf5efe0),5);
      for(const k of [-1,1])tube([V(k*.0115+.012,-.026,-.0355),V(k*.0115+.004,.004,-.0355)].map(q=>q.add(b)),.0016,()=>C(0x1a0b06),5)
    }else sheet(4,2,(u,v)=>{const a=TAU*(u+.125),r=[.036,.036,.022][Math.round(v*2)];return b.clone().add(V(r*sin(a)*.9,r*cos(a),[.006,-.004,-.002][Math.round(v*2)]))},(u,v)=>gild(wear.band,v===1?.6:0));
    return bake(parent)
  }
  // Upper arms taper into the elbow. An armband follows the moving
  // sleeve, independent of the chest and the rolled forearm cuff.
  function limb(upper,fore,hand,d){
    const m=wear.arm,shirt=cut!=='tee'&&!wear.short,rich=wear.print?2:1,flex=(rows,cols,parent,tone,wrinkle)=>{
      sheet(cols,rows.length*2,(u,v)=>{
        const y=rows[0][0]+(rows.at(-1)[0]-rows[0][0])*v,r=curve(-y,rows.map(q=>[-q[0],q[1]])),a=TAU*u,f=wrinkle?wrinkle(a,y):0;
        const sleeve=fit&&wrinkle?fit.sleeve:1;
        const belly=fit&&parent===upper?.008*sin(PI*sat(-y/.32))-.009*ease((-y-.22)/.11):0;
        return V((r+f+belly)*sleeve*sin(a),y,(r*1.04+f+belly)*sleeve*cos(a))
      },tone)
    };
    const flesh=(u,v)=>(finish(.24,1),blend(skin,shade,.1+.12*max(0,cos(TAU*u))+.1*(v>.9))),creases=(a,y)=>.0068*ridge(a+(shirt?21:15)*y+.9*sin(a-1)+index)*sat((.05-y)/.09)+.003*ridge(1.5*a-31*y)*sat((-.04-y)/.08),weave=(u,v,p)=>fabric(.36+creases(TAU*u,p.y)*70,wear.print?.(atan2(sin(TAU*u),cos(TAU*u)),p.y,'arm',d));
    if(!shirt)flex([[.05,.03],[.03,.06*m],[0,.071*m],[-.08,.068*m],[-.15,.067*m],[-.23,.058*m],[-.3,.051*m],[-.343,.052*m],[-.372,.034*m]],14,upper,flesh);
    const s=index>3||index<3?1:.8,hem=-.165;
    flex(shirt?[[.098,.004],[.09,.045],[.068,.072],[.03,.089],[-.02,.093],[-.1,.091],[-.2,.088],[-.29,.086],[-.345,.085],[-.375,.06]]
      :[[.096*s,0],[.088*s,.044*s],[.066*s,.07*s],[.03,.086*s],[-.02,.091*s],[-.1,.095*s],[hem+.012,.103*s],[hem,.104*s]],26*rich,upper,weave,creases);
    if(!shirt){sheet(20,2,(u,v)=>{const a=TAU*u,r=.104*s+[.0005,.004,-.006][Math.round(v*2)];return V(r*sin(a),hem+[.014,.002,.004][Math.round(v*2)],r*1.04*cos(a))},(u,v)=>fabric([.25,.75,.05][Math.round(v*2)]))}
    if(fit){
      // Club stripes, a navigator's rank braid, expedition arm stripe,
      // folded shearling cuffs and a split teal stripe on the stage jacket.
      const bands=index===3||index===7||index===9?2:1;
      for(let i=0;i<bands;i++){
        const height=index===3||index===9?.012:index===7?.019:index===6?.051:.036;
        const center=index===3?-.117-i*.022:index===7?-.219-.034*i:index===8?-.305:-.15-i*.024;
        sheet(24,4,(u,v)=>{
          const a=u*TAU,y=center+height*(.5-v)+(index===9?.037*sin(a)*d:0);
          const r=((shirt?.094:.080)+.008*sin(PI*sat(-y/.32))-.009*ease((-y-.22)/.11)+creases(a,y)+.004*sin(v*PI))*fit.sleeve;
          return V(r*sin(a),y,r*1.04*cos(a))
        },(u,v)=>{
          if(index===7)return gild(wear.band,v===0||v===1?.42:.07);
          finish(.09,index===8?.38:.2);
          return C(i&&index===3?0xfaf4ea:fit.panel).multiplyScalar(.68+.35*sin(PI*v)+.08*ridge(TAU*5*u))
        })
      }
    }
    bake(upper);
    flex([[.034,.026],[.015,.047*m],[-.03,.055*m],[-.09,.057*m],[-.16,.05*m],[-.22,.042*m],[-.275,.037*m],[-.305,.037*m]],14,fore,(u,v,p)=>shirt&&p.y>-.1?weave(u,v,p):flesh(u,v)); // a sleeve stays a sleeve when the elbow opens
    if(shirt){
      flex([[.04,.05],[.01,.083],[-.05,.084],[-.085,.08]],22*rich,fore,(u,v,p)=>fabric(.36+creases(TAU*u,p.y)*70,wear.print?.(atan2(sin(TAU*u),cos(TAU*u)),p.y-.343,'arm',d)),creases);
      for(const y of [-.078,-.1])sheet(18,4,(u,v)=>{const a=TAU*u,r=(.079+.011*sin(PI*v)+.002*ridge(3*a+30*y))*(fit?fit.sleeve:1);return V(r*sin(a),y-.024*(v-.5),r*cos(a))},(u,v)=>fabric(.25+.6*sin(PI*v)))
    }
    // Forearm guard: laced leather, or linen wraps for the twin blades
    const cover=C(wear.guard),wrap=index===4,y0=-.125,y1=-.262;
    sheet(18,wrap?14:6,(u,v)=>{const a=TAU*u,y=mix(y0,y1,v),r=mix(.058,.043,v)*m+.0055+(wrap?.0028*abs(sin(PI*(7*v+u))):0);return V(r*sin(a),y,r*1.03*cos(a))},(u,v)=>{finish(wrap?.03:.32,wrap?.3:.04);return wrap?blend(cover,C(0xa8987f),1-abs(sin(PI*(7*v+u)))):blend(cover,C(0x140c0a),.35*ridge(TAU*u*1.5))});
    for(const y of wrap?[y0]:[y0,-.19,y1])sheet(18,2,(u,v)=>{const a=TAU*u,r=mix(.058,.043,(y-y0)/(y1-y0))*m+[.004,.011,.004][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.017,r*1.03*cos(a))},(u,v)=>gild(wear.band,v===.5?0:.5));
    if(fit&&!lite&&!wrap)for(let j=0;j<3;j++)for(const s of [-1,1]){
      const cross=[0,.5,1].map(v=>{
        const t=.1+.25*j+.23*v,r=mix(.058,.043,t)*m+.009;
        return V(d*r,mix(y0,y1,t),.017*s*(2*v-1))
      });
      finish(.12,.16);tube(cross,.0028,C(0xb79976),5)
    }
    bake(fore);finish(.24,1);
    palm(hand,d)
  }
  // Hands: bare skin for the friends, gloves for the others
  function palm(hand,d){
    const glove=index<3&&C([0x3a2a26,0x3b3350,0x2c1c38][index]),skin0=glove||skin,flush0=glove?glove.clone().multiplyScalar(1.5):flush,shade0=glove?glove.clone().multiplyScalar(.4):shade;
    finish(glove?.34:.24,glove?.05:1);
    // Hand: back of the palm, four curled fingers, thumb over the grip
    const k=([.88,1,1.08,1.05,1.05,1.06,.96,1,1,1,1.07][face]??1)*(fit?.96:1),h=(x,y,z)=>V(x*k,y*k,z*k*d);
    sheet(16,8,(u,v)=>{
      const a=TAU*u,y=mix(.066,-.03,v),w=mix(.036,.054,ease(v*1.25)),t=mix(.032,.02,v),c=mix(.004,.034,ease(v));
      const tendons=fit?.0042*max(0,cos(a))*ridge(PI*(w*sin(a)/.0262+.5))*ease(v):0;
      return h(w*sin(a),y,c+t*cos(a)*(cos(a)<0?.8:1)+tendons)
    },(u,v)=>blend(skin0,v>.8?flush0:shade0,v>.8?.35:.12*abs(sin(TAU*u*2))));
    for(let i=0;i<4;i++){
      const x=.0395-.0262*i,len=[.97,1.04,1,.9][i],r=[.0142,.0148,.014,.0124][i];
      const bend=[-62,-32,-4,24,52,82,112,146].map(q=>{const a=q*PI/180,l=(.0365+.0035*exp(-(((q-2)/18)**2))+.002*exp(-(((q-78)/16)**2))-.006*sat((q-90)/55))*(q>0?len:1);return h(x+.002*(i-1.5)*sat(-q/50),-l*cos(a),-l*sin(a))});
      const path=spline(bend,14);
      tube(path,v=>k*r*(1+.1*exp(-(((v-.3)/.07)**2))+.07*exp(-(((v-.67)/.06)**2)))*(v>.93?.72:1),(u,v)=>blend(blend(skin0,flush0,.35*exp(-(((v-.3)/.09)**2))+(v>.85?.3:0)),shade0,.4*exp(-(((v-.02)/.05)**2))+.12),8)
    }
    tube(spline([h(.03,.048,.012),h(.055,.03,-.002),h(.057,.008,-.022),h(.042,-.014,-.04),h(.018,-.024,-.044)],12),v=>k*(.0185-.0035*v)*(v>.95?.6:1)*(1+.09*exp(-(((v-.55)/.09)**2))),(u,v)=>blend(blend(skin0,flush0,v>.8?.3:.1),shade0,.12),8);
    bake(hand)
  }
  // Pleated trousers, laced plates over the thigh, splinted shins and soft boots
  const dye=(c,f,shine=.05,kind=.16)=>(finish(shine,kind),f<.5)?blend(c.clone().multiplyScalar(.45),c,f*2):blend(c,white,(f-.5)*.2);
  const pants=C(wear.pants),plate=C(wear.plate),boot=C(wear.boot);
  function skirt(parent){
    const coat=fit&&(index===7||index===10);
    sheet(96,7,(u,v)=>{
      const a=TAU*u,p=.012*ridge(11*a)*sat(v*2.5)+.007*ridge(3*a+2)*v,w=mix(.193,fit?.263+.022*fit.thigh:.298,v**.8)+p,z=mix(.139,fit?.192:.226,v**.8)+p;
      const hem=fit?coat?-.14:-fit.hem:-.255;
      return V(w*sin(a),mix(.075,hem+.012*cos(4*a),v),z*cos(a))
    },(u,v)=>dye(pants,.22+.62*ridge(11*TAU*u)*sat(v*2.5)+.12*(1-v)));
    // On the longer coats the two tails overlap the trousers, then
    // part at the front and vent behind the legs for a longer stride.
    if(coat)for(const d of [-1,1]){
      sheet(32,8,(u,v)=>{
        const a=mix(.23+.58*v,.997*PI-.13*v*v,u);
        const flare=v**.75,w=mix(.213,.317,flare),z=mix(.166,.236,flare)+.009*ridge(7*a);
        const hem=-fit.hem-.038*sin(a)+.047*(1-u)**6;
        return V(d*w*sin(a),mix(.051,hem,v),-z*cos(a))
      },(u,v)=>u===0||u===1||v===1?hide(.28):fabric(.39+.32*ridge(7*PI*u)+.08*v),false)
    }
    bake(parent)
  }
  const loft=(rows,cols,tone,fold)=>sheet(cols,rows.length*2,(u,v)=>{
      const y=mix(rows[0][0],rows.at(-1)[0],v),k=i=>curve(-y,rows.map(q=>[-q[0],q[i]])),a=TAU*u,f=fold?fold(a,y):0;return V((k(1)+f)*sin(a),y,(k(2)+f)*cos(a))
    },tone);
  function leg(thigh,shin,foot,d){
    const drape=(a,y)=>.011*ridge(2*a+9*y+index)*sat(-y/.12)+.007*ridge(3*a-17*y)*sat((-y-.25)/.1);
    const width=fit?fit.thigh:1,calf=fit?fit.calf:1;
    // Taper the trouser from the seat into a shaped knee, then gather a
    // fold above the shin guard. Keep the leg protectors close to the cut.
    const trouser=fit?[[.07,.05,.05],[.04,.104,.108],[-.05,.128,.139],[-.2,.121,.134],[-.31,.105,.114],[-.36,.113,.126],[-.425,.093,.103],[-.486,.066,.07]].map(([y,x,z])=>[y,x*width,z*width]):
      [[.07,.05,.05],[.04,.104,.108],[-.05,.116,.124],[-.2,.122,.132],[-.33,.13,.142],[-.41,.128,.138],[-.45,.106,.114],[-.49,.07,.076]];
    loft(trouser,30,(u,v,p)=>dye(pants,.3+drape(TAU*u,p.y)*42),drape);
    const rows=fit?fit.plates:index===4?3:4,x0=d*(fit?.022:.05);
    for(let j=0;j<rows;j++){
      // Each row overlaps the next. Cords lace it from a gold rim.
      const top=.012-j*.079,r=fit?(.14+.002*j)*width:.14+.0065*j;
      sheet(28,5,(u,v)=>{
        const a=d*PI/2+mix(-1.45,1.45,u),out=[0,.012,.015,.017,.0195,.01][Math.round(v*5)]+.0025*ridge(7*PI*u);return V(x0+(r+out)*sin(a),top-[0,.012,.04,.072,.088,.09][Math.round(v*5)],(r*1.12+out)*cos(a)*-1)
      },(u,v)=>v>.7?gild(wear.band,v===1?.7:0):dye(plate,.34+.34*ridge(7*PI*u)+.2*v,fit?.34:.55,.03),false);
      if(j<rows-1)for(let i=0;i<5;i++){
        const a=d*PI/2+mix(-1.1,1.1,i/4),at=y=>V(x0+(r+.0235)*sin(a),y,-(r*1.12+.0235)*cos(a));tube([at(top-.05),at(top-.066),at(top-.092).add(V(d*.004,0,0))],.0042,()=>dye(C(wear.guard),.5),5)
      }
    }
    bake(thigh);
    loft([[.045,.05,.055],[.01,.082,.092],[-.06,.088,.1],[-.14,.086,.1],[-.24,.07,.08],[-.33,.058,.064],[-.41,.06,.066],[-.43,.05,.055]].map(([y,x,z])=>[y,x*calf,z*calf]),20,(u,v)=>(finish(.04,.2),blend(C(0x1c1a22),C(0x3a3640),.5*ridge(3*TAU*u))));
    const guard=C(fit?fit.shin:index===4?0x8b8f98:0x7b7674),ribs=fit?fit.plates+.5:8.5;
    sheet(34,6,(u,v)=>{
      const a=mix(-1.95,1.95,u),y=mix(.012,-.335,v)+(v===0?.035*cos(a*.8)**2:0),r=calf*curve(v,[[0,.118],[.2,.112],[.55,.098],[1,.076]])+.0048*ridge(ribs*PI*u);return V(r*sin(a),y,-r*1.1*cos(a)-.004)
    },(u,v)=>v===0||v===1||u===0||u===1?gild(wear.band):dye(guard,.4+.5*ridge(ribs*PI*u),fit?.36:.5,fit?.04:-1),false);
    for(const y of [-.075,-.27])sheet(24,2,(u,v)=>{const a=TAU*u,r=calf*curve(-y,[[0,.118],[.19,.103],[.335,.08]])+[.003,.0085,.003][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.028,-r*1.1*cos(a)-.003)},(u,v)=>(finish(.3,.04),blend(C(wear.guard),C(0x120b08),v===.5?0:.45)));
    if(fit){
      // Form the knee guard around the bent joint with a rolled leather rim.
      const cap=blend(plate,guard,.56);
      sheet(22,6,(u,v)=>{
        const a=TAU*u,r=sin(PI*v/2)*calf,c=cos(a),s=sin(a);
        return V(.084*r*s*(1+.21*c),.006+.077*r*c,-calf*(.126+.028*cos(PI*v/2)-.029*s*s*v-.017*ease((v-.8)/.2)))
      },(u,v)=>v>.8?dye(boot,.55,.31,.04):dye(cap,.52+.22*cos(TAU*u)*v,.38,-1))
    }
    bake(shin);
    shoe(foot)
  }
  function shoe(foot){
    // Boot: rounded sections from heel to toe over a darker sole
    const shape=[[.112,.045,.05],[.1,.066,.1],[.05,.078,.128],[-.01,.082,.13],[-.07,.088,.098],[-.13,.094,.078],[-.19,.086,.062],[-.235,.056,.046],[-.25,.02,.022]];
    sheet(20,16,(u,v)=>{
      const z=mix(shape[0][0],shape.at(-1)[0],v),w=curve(-z,shape.map(q=>[-q[0],q[1]])),h=curve(-z,shape.map(q=>[-q[0],q[2]])),a=TAU*u,c=cos(a);return V(w*sin(a)*(c<0?1:.95),-.12+(c>0?.034+(h-.034)*c:.034*(1+Math.sign(c)*abs(c)**.4)),z)
    },(u,v,p)=>p.y<-.088?(finish(.1,.1),C(0x1b1512)):dye(boot,.42+.2*ridge(24*v)*sat((p.y+.09)/.03),.26,.04));
    for(const [z,w,h] of [[-.055,.09,.108],[-.012,.086,.133]])tube(Array.from({length:13},(_,i)=>{const a=mix(-1.5,1.5,i/12);return V((w+.004)*sin(a),-.12+.034+(h-.03)*cos(a),z-.02*cos(a))}),.0085,()=>dye(C(index<3?[0x3b5463,0x647198,0x72688e][index]:wear.guard),.5),5);
    if(fit){
      // Leather welt at the sole and a curved toe cap seam.
      const welt=shape.map(([z,w])=>V(w+.001,-.086,z));
      const loop=[...welt,...welt.slice().reverse().map(p=>V(-p.x,p.y,p.z)),welt[0]];
      finish(.19,.05);tube(loop,.004,blend(boot,C(0xcfa77d),.35),5);
      tube(Array.from({length:13},(_,i)=>{const a=mix(-1.52,1.52,i/12);return V(.091*sin(a),-.086+.043*cos(a),-.145-.012*cos(a))}),.0031,blend(boot,C(0xcfa77d),.28),5)
    }
    loft([[.075,.07,.076],[.06,.078,.084],[.02,.076,.082],[-.03,.074,.08]],18,(u,v)=>dye(boot,.35+.3*v));
    bake(foot)
  }
  // Loose lengths down the back, for the cloth solver in fighters.js. Two columns make one strand.
  const tresses=made?.hair===3?[-.12,-.09,-.06,-.03,0,.03,.06,.09,.12].map((x,j)=>({hair:true,pin:V(x,-.05,.152-abs(x)*.62),side:x*1.5,long:.5+.05*((j*3)%4)-abs(x)*.9,wide:.036,tip:.35,weight:46,clear:.2,
    cols:Array.from({length:18},(_,m)=>{const k=m>>1;return [(k-4)/4,...[[who.hair,who.lock],[who.lock,who.tip],[who.hair,who.tip]].map(q=>q.map(c=>c.getHex()))[(k+j)%3],((k*5)%9-4)*.0035,(m%2*2-1)*(.0052+.0012*(k%3))]})})):null;
  // Ren's kitsune: one porcelain shell with a muzzle, cut eyes, painted strokes and tall ears
  function fox(parent){
    const pearl=C(0xf6eee6),blush=C(0xb41937),black=C(0x130c16),glow=C(0xe9d6ff),gold=C(0xe6bd62),mid=.096;
    const rim=a=>curve(abs(a),[[0,.168],[.45,.176],[.8,.196],[1.12,.206],[1.42,.202],[1.75,.19],[2.15,.166],[2.6,.158],[PI,.168]]),peak=(x,y,a,b,c,d)=>exp(-(((x-a)/c)**2+((y-b)/d)**2));
    const at=(x,y,lift=0)=>{const u=abs(x);return V(x,y,-.196+3.1*x*x+.9*(y-.13)**2-.07*peak(u,y,0,.032,.05,.05)-.022*peak(u,y,0,.1,.022,.055)-.014*peak(u,y,.095,.176+.2*(u-.09),.065,.014)+.02*peak(u,y,.088,.126,.05,.02)-.012*peak(u,y,.105,.06,.045,.035)-lift)};
    const point=(a,v)=>{const r=rim(a)*v;return [r*sin(a),mid+r*cos(a)]};
    // Warm porcelain in a dark rim, with recessed sockets and a rolled gilt edge.
    const plum=C(0x665471),brass=C(0x916039),shade=C(0xaaa0ae);
    finish(.5,.02);
    sheet(80,24,(u,v)=>at(...point(TAU*u-PI,v**.9)),(u,v,p)=>{
      const x=abs(p.x),socket=peak(x,p.y,.084,.13+.49*(x-.084),.062,.028),muzzle=peak(x,p.y,.057,.011,.054,.03);
      return blend(blend(pearl,shade,.7*ease((v-.7)/.3)),plum,.76*socket+.31*muzzle)
    });
    finish(.7,-1);
    const lip=(u,s,z)=>{const [x,y]=point(TAU*u-PI,s);return at(x,y,z)};
    sheet(80,3,(u,v)=>lip(u,1+.02*sin(PI*v),mix(.002,-.012,v)),(u,v)=>blend(brass,black,v));
    tube(Array.from({length:81},(_,i)=>lip(i/80,1,.002)),.0048,(u,v)=>blend(brass,gold,.65+.33*cos(TAU*u)),6);
    // The fine border is stationary when the painted expression changes.
    sheet(80,1,(u,v)=>lip(u,.922+.017*v,.003),gold);
    // A stroke of the brush lies on the shell: points, width along it, paint
    const painted=[],stroke=(q,w,c,shine=.5,lift=.0016)=>{finish(shine,.04);const from=drawn();const l=spline(q.map(([x,y])=>[x,y,0]),18);sheet(18,3,(u,v)=>{const i=Math.round(u*18),a=l[max(0,i-1)],b=l[min(18,i+1)],n=V(b.y-a.y,a.x-b.x,0).normalize(),h=w(u)*(v-.5);return at(l[i].x+n.x*h,l[i].y+n.y*h,lift+.0006*sin(PI*v))},(u,v)=>c.isColor?c:c(u,v),false);painted.push([from,drawn()])},leaf=(k,p=1)=>u=>k*sin(PI*min(1,u**p))**.8;
    for(const d of [1,-1]){
      stroke([[d*.028,.098],[d*.06,.116],[d*.1,.138],[d*.15,.176]],leaf(.036,.8),black,.28,.003);
      stroke([[d*.05,.111],[d*.075,.123],[d*.105,.14]],leaf(.0135),(u,v)=>blend(plum,glow,.36+.64*sin(PI*u)),0,.0056);
      stroke([[d*.03,.128],[d*.07,.152],[d*.115,.186],[d*.162,.224]],leaf(.0165,.7),blush);
      stroke([[d*.02,.186],[d*.045,.205],[d*.06,.23]],leaf(.012),blush);
      for(const [y,l] of [[.05,1],[.024,.86],[0,.7]])stroke([[d*.062,y],[d*(.062+.04*l),y+.012],[d*(.062+.085*l),y+.04*l]],leaf(.0105,.6),blush);
      stroke([[d*.002,-.012],[d*.02,-.02],[d*.044,-.008],[d*.058,.012]],leaf(.006,.8),black);
      // Ears: a shell that opens forward, red inside
      finish(.55,.04);
      sheet(22,9,(u,v)=>{
        const a=TAU*u,w=(1-v)**.72,open=max(0,-cos(a)),x=d*(.112+.1*v**1.15)+.058*w*sin(a),y=.205+.27*v-.03*w*abs(sin(a)),z=-.075+.05*v+(.036*cos(a)+.05*open*open)*w;return V(x,y,z)
      },(u,v)=>{const f=max(0,-cos(TAU*u));return f>.55&&v>.04?blend(blush,C(0x4c1129),.83*(1-v)*f):v>.86?blush:blend(pearl,shade,.56*(1-f))})
    }
    stroke([[0,.232],[0,.2],[0,.166]],leaf(.03),blush);stroke([[0,.215],[0,.2],[0,.184]],leaf(.012),pearl);
    finish(.8,.04);sheet(16,8,(u,v)=>{const a=TAU*u,b=PI*v,p=at(0,.034);return V(.0155*sin(b)*sin(a),.036+.0105*cos(b),p.z+.002-.011*sin(b)*abs(cos(a)))},()=>black);
    // A porcelain face cannot move, but its paint can: eyes, brow strokes and the thin mouth.
    const mask=bake(parent),paint=mask.geometry.attributes.position,calm=paint.array.slice();
    let shown='',left=0;
    const feel=(name,dt=0)=>{
      if(!FEELINGS[name])name='calm';
      if(name!==shown){shown=name;left=.22}
      if(left<=0)return;
      left=dt>0?left-dt:0;const k=left<=0?1:1-exp(-20*dt),f=FEELINGS[name],get=(n,d)=>{const v=f[n]||0;return v.length?v[d>0?0:1]:v};
      for(const [from,to] of painted)for(let i=from;i<to;i+=3){
        const x=calm[i],y=calm[i+1],u=abs(x),d=x<0?-1:1,line=.098+.6*(u-.028),eye=u>.02&&u<.156&&y>.085&&abs(y-line)<.034,top=y>.118&&!eye;
        let to=y;
        if(eye)to=line+(y-line)*max(.12,1-.95*get('shut',d)-.4*get('low',d))+.012*get('inner',d)*(1-u/.15);
        else if(top)to+=.022*mix(get('inner',d),get('outer',d),ease((u-.02)/.14))*(get('inner',d)>0?.35:1);
        else if(y<.02&&u<.06)to+=.02*get('up',d)*ease(u/.055)-.012*(f.jaw||0)*(1-u/.06);
        const goal=[x,to,calm[i+2]+at(x,to).z-at(x,y).z-(name==='calm'?0:.003)];
        for(let c=0;c<3;c++)paint.array[i+c]+=(goal[c]-paint.array[i+c])*k
      }
      paint.needsUpdate=true
    };
    return {crown:null,mask,feel,fit:{core:V(0,.127,.012),size:V(.142,.182,.166),eye:V(.0905,.125,-.176),nose:V(0,.04,-.262),lip:V(0,-.004,-.236),tall:0}}
  }
  // Yura's hood: one soft shell from the edge around her face to the back of the head, open over the collar
  function hood(parent){
    const cloth=C(0xe9e3d8),fold=C(0x9d92a6),light=C(0xffffff),lining=C(0x5a5880),dyed=f=>f<.5?blend(fold,cloth,2*f):blend(cloth,light,2*f-1);
    // The two cheeks turn under the chin. Below the back of the head their
    // edges meet, then the cloth gathers at a closed dart above the scarf.
    const angle=(u,v)=>(2*u-1)*mix(2.5,PI,ease((v-.38)/.36));
    const at=(u,v,lift=0)=>{
      const a=angle(u,v),top=max(0,cos(a)),low=ease((abs(a)-1.45)/1.05)*(1-ease((v-.8)/.2)),
        r=curve(v,[[0,.147],[.12,.163],[.35,.183],[.62,.186],[.82,.15],[.95,.075],[1,0]])+lift+.0045*ridge(3*a+5*v)*sin(PI*sat(v*1.1)),
        z=curve(v,[[0,-.176],[.12,-.166],[.35,-.09],[.62,.06],[.82,.165],[.95,.201],[1,.212]]);
      return V(r*sin(a)*mix(1,.92,low),.118+r*cos(a)*1.06+.016*top**6*(1-v)**2-low*.05*(1-.3*v),z-.034*top**5*(1-v)**4+.03*low*(1-v)+.02*low*v)
    };
    finish(.05,.2);
    sheet(56,20,(u,v)=>at(u,v),(u,v)=>dyed(.62+.3*ridge(3*angle(u,v)+5*v)-.12*ease((v-.88)/.12)-.3*(u<.03||u>.97)),false);
    sheet(40,3,(u,v)=>at(u,.02+.17*v,-.007),(u,v)=>{finish(.04,.2);return blend(lining,fold,.25*(1-v))},false);
    finish(.12,.2);tube(Array.from({length:49},(_,i)=>at(i/48,0)),.0075,(u,v)=>dyed(.75+.25*cos(TAU*u)),7);
    // Silver clasp on the brow, and the band that holds the hood
    for(const [r,c] of [[.021,0xe9dfbe],[.0125,0x35d2f3]]){finish(.8,r>.02?-1:.04);const q=at(.5,.015,.004);sheet(4,2,(u,v)=>V(r*(1-v)*sin(TAU*u)*.8,q.y+.004+r*(1-v)*cos(TAU*u)*1.35,q.z-.006-.006*v-(r<.02?.004:0)),()=>C(c))}
    return bake(parent)
  }
  return {ridge,torso,limb,palm,skirt,leg,shoe,tresses,fox,hood}
}
