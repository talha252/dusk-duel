// Fit the masonry, trim and outbuildings to the local frames of the original
// landmarks. Their own stageKit keeps the weather and traffic seeds intact.
function detailLandmarks(k,index,lite){
  const {frame,box,pole,tri,quad,shade,blend,batch,rand,pick,PI,sin,cos,abs}=k;
  const face=(a,r)=>frame(r*sin(a),r*cos(a),a+PI);
  const sides=[-1,1];
  function pane(x,y,z,w,h,low,high=low){
    quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],low,low,high,high)
  }
  function brace(x,y,u,v,z,width,c){
    const t=width/(2*Math.hypot(u-x,v-y)),a=(v-y)*t,b=(x-u)*t;
    quad([x+a,y+b,z],[u+a,v+b,z],[u-a,v-b,z],[x-a,y-b,z],c)
  }
  // Stone voussoirs around the opening. The darker inside of the vault
  // projects from the wall, so it is visible when viewed from the side.
  function arch(x,y,z,r,w,d,c,steps=9){
    const pt=(j,R,Z)=>[x+R*cos(PI*j/steps),y+R*sin(PI*j/steps),z+Z];
    for(let j=0;j<steps;j++){
      const key=j===(steps-1)/2,h=r+w*(key?1.3:1),t=shade(c,key?1.28:1-.19*cos(PI*j/steps)-.07*(j%2));
      quad(pt(j,r,d),pt(j+1,r,d),pt(j+1,h,d),pt(j,h,d),t);
      if(!lite){
        quad(pt(j,r,0),pt(j+1,r,0),pt(j+1,r,d),pt(j,r,d),shade(t,.38));
        quad(pt(j,h,0),pt(j+1,h,0),pt(j+1,h,d),pt(j,h,d),shade(t,1.08))
      }
    }
  }
  // Deep-set sash under a stone or timber lintel.
  function windowBay(x,y,z,w,h,c,glass){
    const dark=shade(c,.29),W=w*.48;
    pane(x,y,z,w,h,dark);
    pane(x,y+.085,z+.024,w-.15,h-.17,glass,shade(glass,.48));
    pane(x,y+h*.62,z+.05,w,.065,dark);
    pane(x,y,z+.051,.057,h,dark);
    if(!lite){
      for(const d of sides){
        const u=x+W*d;
        quad([u,y,z],[u,y+h,z],[u,y+h,z+.18],[u,y,z+.18],shade(c,d>0?.44:.76));
        pane(u,y,z+.18,.086,h,c)
      }
      box(x,y,z+.1,w+.25,.12,.29,c);
      box(x,y+h,z+.1,w+.16,.105,.23,shade(c,.85))
    }
  }
  function bosphorus(){
    const timber=0x57393a,slate=0x2b374e;
    // Steel cross bracing lies underneath the roadway, above the ferries.
    frame(-3,-55,-.08);
    box(0,6.22,0,104,.17,2.74,slate);
    for(let i=-40;i<40;i++){
      const x=i*1.25;
      brace(x,i%2?6.19:7,x+1.25,i%2?7:6.19,1.31,.11,0x474459);
      if(!lite&&i%2===0){
        pane(x,7.74,1.43,.088,.56,slate);
        pane(x,6.85,1.47,.51,.17,0xffb463)
      }
    }
    pane(0,8.22,1.44,105,.087,slate);
    // Yalı façades on stone landing stages. Leave the channel open at centre.
    for(const d of sides){
      frame(17*d,-41,-d*.31);
      const wall=d>0?0xac5142:0xf3d5a6,trim=d>0?0xffe0b8:0x6e3b3a;
      box(0,-.65,0,12.1,1.65,8,0x6b6060);
      box(0,.15,0,12.35,.18,8.3,0xe1b47d);
      box(0,1.47,0,9.1,2.57,5,shade(wall,.79));
      box(0,4,.13,9.5,2.82,5.52,wall);
      box(0,4.05,3.03,3.1,2.78,1.22,wall);
      for(const [z,w,y] of [[2.57,9.35,.24],[2.94,9.68,2.62],[3.68,3.33,2.66]]){
        box(0,y+.03,z-.05,w,.18,.36,timber);
        pane(0,y+2.21,z,w-.26,.43,shade(wall,.86),shade(wall,.36))
      }
      for(let n=-3;n<=3;n++){
        const x=n*1.27;
        if(n)windowBay(x,.72,2.55,.78,1.37,trim,0x5b5353);
        windowBay(x,3.02,abs(n)<2?3.68:2.93,.84,1.82,trim,pick([0xffbb60,0x764d42,0xffdd9c]));
        if(!lite&&n)brace(x-.22,1.86,x+.08,2.63,2.83,.14,timber)
      }
      for(const j of sides){
        pane(j*.45,.24,2.61,.86,2.13,timber);
        pane(j*.45,1.42,2.64,.55,.7,0xf9b361);
        box(j*4.64,3.93,2.95,.14,2.86,.21,trim);
        for(const n of [3,5.1])pole(j*n,-1.11,4.08,.21,.19,1.83,slate,6)
      }
      box(0,5.4,.4,10.44,.23,7,slate);
      quad([-5.24,5.51,3.93],[5.24,5.51,3.93],[2,7,0],[-2,7,0],0x933836);
      quad([-5.24,5.51,-3.1],[5.24,5.51,-3.1],[2,7,0],[-2,7,0],0x63333a);
      for(const j of sides)tri([j*5.24,5.51,3.93],[j*5.24,5.51,-3.1],[j*2,7,0],0x7c3435);
      box(d*3.45,6.3,.42,.65,1.84,.64,timber);
      box(d*3.45,7.21,.42,.83,.17,.74,trim)
    }
  }
  function winter(){
    // Snow cornices, limestone piers and a vaulted passage at each cathedral.
    for(const [a,r,s] of [[PI-.205,35,1],[-.53,34,.88]]){
      face(a,r);
      for(let n=-4;n<=4;n++){
        const x=n*1.95*s;
        arch(x,2.815*s-.5,3.6*s,.685*s,.22*s,.34,0xf2c58d);
        if(!lite)for(const side of sides){
          const p=x+side*.78*s;
          box(p,1*s-.35,3.76*s,.18*s,2.5*s,.3,0xeab782);
          box(p,2.81*s-.5,3.76*s,.34*s,.18,.38,0xffedb4);
          box(p,.05,3.74*s,.31*s,.64,.41,0xb17b70)
        }
        pane(x,3.33*s,3.89*s,1.9*s,.36*s,0x995547,0x612c3c)
      }
      box(0,3.74*s,3.88*s,18.85*s,.22*s,.39,0xffe7c6);
      box(0,3.9*s,3.95*s,18.91*s,.16*s,.42,0xd5e9ff);
      if(!lite)for(let n=0;n<65;n++){
        const x=rand(-9,9)*s,y=3.88*s;
        tri([x-.045,y,4.12*s],[x+.052,y,4.12*s],[x,y-rand(.13,.54),4.09*s],0xcde3ff)
      }
    }
    for(const [a,r] of [[PI+.479,40],[.235,39]]){
      face(a,r);
      arch(0,2.01,2.54,1.2,.32,.41,0xf4c58f);
      for(const d of sides){
        box(d*1.37,.86,2.73,.34,2.4,.51,0xddae87);
        box(d*1.37,2,2.78,.61,.2,.66,0xd8e8ff);
        pane(d*.57,-.36,2.57,1.09,2.38,0x663635,0x281e38)
      }
      if(!lite)for(let j=-5;j<=5;j++)pane(j*.19,-.39,2.6,.054,2.27,0x221f33)
    }
  }
  function frontier(){
    const wood=0x673623,iron=0x2a2030;
    for(const [a,r,w,upper] of [[-2.62,28,12.3,true],[2.59,28,10.9,true],[-1.94,28,10.9,false],[-1.47,27,9.69,true],
      [-.61,29,12.1,false],[.41,27,11.55,true],[1.05,26.7,10,false],[1.91,29,11.7,false]]){
      face(a,r);
      // Rafters cast deep shade over the false fronts. Preserve the signs.
      for(const h of upper?[3.03,5.71]:[3.03]){
        pane(0,h-.79,2.605,w-.45,.89,0x7c412a,0x341d25);
        if(!lite)for(let n=-5;n<=5;n++)box(n*w/11,h+.03,3.72,.14,.22,2.34,wood)
      }
      for(const d of sides){
        const u=d*(w-.32)/6,x=d*w*.329;
        box(u,.52,4.26,.33,.53,.35,wood);
        box(u,2.86,4.26,.39,.13,.36,wood);
        box(x,1.13,4.32,w*.31,.115,.14,wood);
        for(let j=-3;j<=3;j++)pane(x+j*.039*w,.29,4.34,.094,.83,0xb87843);
        if(lite)continue;
        // Wrought iron lamps flanking the entrance.
        pane(d*1.14,2.54,4.54,.06,.61,iron);
        box(d*1.14,2.31,4.54,.28,.43,.25,0xffb547);
        box(d*1.14,2.09,4.54,.35,.08,.32,iron);
        pole(d*1.14,2.52,4.54,.27,.07,.18,iron,5);
        const h=upper?6.18:3.48;
        for(let j=0;j<11;j++)pane(x-w*.145+j*w*.029,h+1.22,2.72,.14,.28,0xde9a5a)
      }
    }
  }
  function dragon(){
    // Stone wedges follow the elliptical moon bridge. The colour changes on
    // the inner bevel and top ledge make the opening readable in silhouette.
    frame(0,-23);
    const vault=(u,s,z)=>[(6.085+s)*cos(u),-1.69+(5.54+s)*sin(u),z];
    const n=lite?17:31;
    for(let j=0;j<n;j++){
      const a=j*PI/n,b=(j+1)*PI/n,key=j===(n-1)/2;
      const c=key?0xe3ba6a:shade(0xbcc2a3,rand(.74,1.15)),w=key?.81:.57;
      quad(vault(a,.06,2.11),vault(b,.06,2.11),vault(b,w,2.11),vault(a,w,2.11),c);
      quad(vault(a,.06,2.11),vault(b,.06,2.11),vault(b,.06,1.86),vault(a,.06,1.86),0x3c5042);
      if(!lite)quad(vault(a,.08,2.13),vault(a+.009,.08,2.13),vault(a+.009,w,2.13),vault(a,w,2.13),0x555c52)
    }
    for(const d of sides){
      const rim=(x,h)=>[x*d,1.52+1.765*(1+cos(PI*x/11))+h,2.18];
      for(let j=0;j<22;j++){
        const x=j*.5;
        quad(rim(x,-.18),rim(x+.5,-.18),rim(x+.5,0),rim(x,0),0xd4c89f);
        if(!lite&&j>12)for(let l=0;l<4;l++){
          const y=rand(-1,.98),u=d*(x+rand(-.2,.2));
          pane(u,y,2.06,.36,.19,shade(0x8d9686,rand(.58,1.25)))
        }
      }
    }
    for(const [x,z,h,levels,a,s] of [[-13,-23,1.26,1,.2,1.11],[13,-23,1.26,1,-.2,1.11],[0,31,.53,3,PI+.25,1.21],
      [32,3,.08,2,1.32,1],[-27,14,.55,1,-1.43,.88]]){
      frame(x,z,a);
      for(let j=0;j<levels;j++){
        const b=(4.95-j*.55)*s*.59,y=h+.26+j*3.38*s;
        pane(0,y+2.72*s,b*1.16,b*2.15,.29*s,0x99322a,0x45261f);
        for(const d of sides){
          brace(d*b,y+2.12*s,d*.69*b,y+2.86*s,b+.12,.16,0xffb046);
          pane(d*.5*b,y+.51,b*1.16,b*.97,.12,0xbf3823);
          if(!lite)for(let p=1;p<7;p++)pane(d*p*b/7,y+.21,b*1.16,.074,.39,0xbd441f)
        }
        if(levels>1&&!lite)for(const p of [-1,0,1]){
          const u=p*b*.55;
          pane(u,y+1.07*s,b+.04,.065,1.48*s,0x52231d);
          for(const row of [1.4,2.1])pane(u,y+row*s,b+.05,.35*b,.07,0x52231d)
        }
      }
    }
  }
  function sakura(){
    const ink=0x382638,gilt=0xd89046;
    // A stone approach through the two great gates.
    for(const [a,r,s] of [[PI+.348,23.29,1.12],[.4,23.81,1.05]]){
      face(a,r);
      for(let j=0;j<12;j++){
        const z=1.38-.79*j,y=-.19+j*.11;
        box(0,(y-1.14)*.5,z,3.87,1.14+y,.8,j%2?0x776470:0x8b7477);
        if(j%3===0)for(const d of sides){
          const x=d*1.87;
          box(x,y+.33,z,.25,.72,.27,ink);
          box(x,y+.94,z,.45,.56,.44,0xffd484);
          pole(x,y+1.2,z,.56,.07,.34,ink,4);
          if(!lite)for(const side of sides)pane(x+.2*side,y+.64,z+.24,.06,.63,ink)
        }
      }
      for(const d of sides){
        const x=d*3.47*s;
        for(const y of [1.54,4.82,6.19])pole(x,y*s,0,.49*s,.5*s,.047,gilt,10)
      }
    }
    for(const [a,r,s] of [[-.137,35,1.17],[-1.54,30,.89]]){
      face(a,r);
      for(const [w,y,z] of [[7.73,4.67,4.33],[5.33,7.01,3.01]]){
        box(0,(y+2.98)*s,0,2*w*s,.21,.42,ink);
        for(const d of sides){
          pole(w*d*s,(y+3.44)*s,0,.19,.018,.56,gilt,6);
          if(lite)continue;
          for(let j=0;j<16;j++){
            const x=w*j/16*d,h=(y+.62*(x/w)**6)*s;
            brace(x*s,h-.22,x*s,h+.06,z*s+.02,.09,ink)
          }
        }
      }
      for(const d of sides)for(const j of [1,2,3]){
        const x=d*(1.1+j*1.39)*s,z=4.28*s;
        box(x,4.04*s,z,.056,1.08*s,.056,ink);
        pole(x,2.94*s,z,.36,.36,.83*s,0xff983f,8);
        for(const y of [2.89,3.74])pole(x,y*s,z,.34,.34,.093,ink,8)
      }
    }
  }
  function cappadocia(){
    // Stone cave hotels climb the valley floor in terraces. No two parapets
    // have the same height. Bedrock runs beneath the steps and courtyards.
    for(const [a,r,rows] of [[PI,37,3],[PI-.89,40,2],[-1.17,36,3],[.23,37,2],[1.46,34,2]]){
      face(a,r);
      for(let j=0;j<rows;j++){
        const y=j*2.95-.84,z=-j*3.65,w=15.2-j*2.5,c=pick([0xd7ab83,0xf3ce9c,0xc18365]);
        box(0,(y+1.85)*.5,z-2.8,w,y+4.34,5.6,c);
        pane(0,y+2.39,z+.02,w,.59,c,shade(c,.46));
        box(0,y+3.04,z-.04,w+.41,.17,.53,0xffdfb6);
        box(0,y+3.34,z-.04,w,.54,.35,shade(c,.91));
        for(let n=-2;n<=2;n++){
          const x=n*w*.19,base=y+(n?.79:0),rise=y+1.84;
          const glass=n&&rand(0,1)>.4?0xffb35a:0x433037;
          pane(x,base,z+.04,1.14,rise-base,glass,shade(glass,.62));
          for(let l=0;l<5;l++){
            const arc=t=>[x+.59*cos(t*PI/5),rise+.59*sin(t*PI/5),z+.04];
            tri([x,rise,z+.04],arc(l),arc(l+1),shade(glass,.62))
          }
          arch(x,rise,z+.06,.56,.17,.13,shade(c,1.18),5);
          if(!lite){
            for(const d of sides)pane(x+d*.64,base,z+.19,.17,rise-base,shade(c,1.06));
            pane(x,base,z+.082,.069,rise-base+.49,0x39242b);
            if(n)pane(x,rise-.26,z+.083,1.14,.076,0x39242b)
          }
        }
        if(!lite){
          const u=(j%2?-.29:.29)*w;
          pane(u,y+1.86,z+.33,1.34,1.85,0x8c2c25);
          for(const d of sides){
            pane(u+d*.52,y+1.91,z+.35,.071,1.77,0xf6ba72);
            brace(u,y+2.04,u+d*.39,y+2.83,z+.35,.12,0xf6ba72);
            brace(u,y+3.57,u+d*.39,y+2.83,z+.35,.12,0xf6ba72)
          }
          box(-u,y+3.76,z-1,.49,1.6,.56,c);
          box(-u,y+4.54,z-1,.78,.14,.72,0x89472f)
        }
      }
    }
  }
  function egypt(){
    const gold=0xf7c063,lapis=0x15434a,clay=0xa86846;
    face(PI,31);
    // A second, shadowed hypostyle hall behind the opening.
    box(0,2.55,-6,11,7.24,1.8,0x533536);
    box(0,1.95,-5.02,2.7,5.78,.2,0x301f26);
    for(let j=0;j<7;j++)box(0,-.93+j*.12,5.87-.72*j,5.81,.2,.78,j%2?0xc78247:0xe4ad68);
    for(const d of sides){
      for(const z of [-4,-1.8,.4]){
        pole(1.81*d,-.25,z,.48,.4,7.52,shade(clay,.64),8);
        pole(1.81*d,6.8,z,.43,.72,.72,shade(gold,.47),8)
      }
      // The tapered pylons carry a high frieze of polychrome lotus flowers.
      const p=(x,y,depth=.035)=>[d*7.4+x,y,2-.6*(y+1)/14.5+depth];
      const band=(x,y,w,h,c)=>quad(p(x-w/2,y),p(x+w/2,y),p(x+w/2,y+h),p(x-w/2,y+h),c);
      band(0,12.89,8.6,.48,0x895133);
      band(0,12.66,8.6,.18,lapis);
      for(let n=-4;n<=4;n++){
        const x=n*.91;
        band(x,10.04,.097,.96,0x936034);
        for(const e of sides){
          tri(p(x,10.83),p(x+.41*e,11.73),p(x,11.47),lapis);
          tri(p(x,11.49),p(x+.24*e,11.81),p(x,12.34),0xbe4932)
        }
      }
      if(!lite)for(let j=0;j<10;j++){
        const y=j*.88+.09;
        for(let n=-2;n<=2;n++){
          const x=1.73*n+(j%2)*.7;
          if(j===4||j===5)continue;
          band(x,y,1.61,.039,0xb58050);
          band(x-.84,y,.044,.86,0xb58050)
        }
      }
      // Sculpt the nemes and the folded arms over each throne.
      const x=5.2*d;
      for(const e of sides){
        const u=x+.63*e;
        quad([x+.42*e,5.25,4.99],[x+.69*e,5.25,4.91],[x+e,3.66,5.37],[x+.49*e,3.48,5.32],lapis);
        for(let j=0;j<6;j++){
          const y=5.12-.24*j;
          pane(u+.02*e*j,y,5.04+.067*j,.28+.021*j,.073,gold)
        }
        pane(x+e*.18,4.83,5.203,.23,.068,0x43292c);
        pole(x+e*.85,1.89,5.17,.23,.28,1.82,clay,6);
        box(x+e*.72,1.86,5.75,.46,.41,1.57,clay);
        box(x+e*.43,.87,6.34,.61,1.72,.65,clay)
      }
      pane(x,4.51,5.21,.32,.053,0x6e3b2c);
      box(x,4.69,5.23,.14,.23,.15,0xbd7352);
      pole(x,4.04,5.23,.13,.092,.41,lapis,5)
    }
  }
  function fjord(){
    // Overlapping timber gables against the three snow-covered tiers.
    const tar=0x231b22,wood=0x975438,snow=0xd1e9ff;
    face(PI+.74,33);
    for(let j=0;j<3;j++){
      const w=6.4-1.9*j,y=.9+2.9*j,z=.4*w+.09;
      pane(0,y+.66,z,w,.44,0x55332c,tar);
      for(const d of sides){
        box(d*w*.45,y,z,.22,2.21,.23,0x633524);
        brace(d*w*.42,y+.04,d*w*.23,y+1.09,z+.03,.14,wood);
        if(j<2)windowBay(d*w*.28,y-.44,z+.06,.57,1.16,wood,0xffbd59)
      }
      const h=y+1.14,W=.31*w;
      tri([-W,h,z],[W,h,z],[0,h+1.86,z],wood);
      for(const d of sides){
        brace(d*W,h,-d*.29,h+1.86+.54/w,z+.1,.21,tar);
        brace(d*(W+.03),h+.18,0,h+2.05,z+.1,.107,snow);
        quad([d*W,h,z],[0,h+1.86,z],[0,h+1.86,0],[d*W,h,0],d>0?0x869bbf:0xacc2d5)
      }
      if(!lite)for(let n=-3;n<=3;n++)pane(n*W*.17,h,z+.03,.082,1.4-.27*abs(n),tar)
    }
    face(PI-.78,31);
    for(const [x,z,w,d] of [[-4,0,7,3.4],[3.6,2.2,5,3],[1.5,-3.6,6,3.2]]){
      const f=z+d*.5;
      for(const e of sides){
        box(x+e*.49,.76,f+.13,.16,1.84,.24,wood);
        brace(x+e*.73,1.27,x,2.07,f+.26,.22,snow);
        if(!lite)for(let j=0;j<10;j++)pane(x+e*w*.25,.13*j+.13,f+.02,w*.5,.04,tar)
      }
      box(x-w*.26,3,z,.54,2.38,.56,tar);
      box(x-w*.26,4.17,z,.66,.13,.69,snow)
    }
  }
  function rooftop(){
    const dark=0x151627,steel=0x505477,glow=0x6eecff;
    // Stepped glass towers with a lit service floor and structural fins.
    for(const [a,r,w,h,c] of [[PI-.35,48,10,14,glow],[PI+.34,51,12,19,0xff6593],[1.46,49,11,18,0x9376ff],
       [-.64,44,9,13,glow],[.23,52,13,24,0xff7e9c]]){
      face(a,r);
      for(let n=0;n<2;n++){
        const W=w*(n?.66:1),y=n?h-5:-19,H=h-5+5*n-y,f=W*.5;
        box(0,y+H*.5,0,W,H,W,dark);
        pane(0,y,f+.02,W,H,0x191b32,blend(0x293055,c,.065));
        for(const d of sides){
          box(d*f,y+H/2,f,.21,H,.27,steel);
          pane(d*(f-.18),y,f+.17,.097,H,c)
        }
        for(let j=1;j<H;j+=1.42){
          pane(0,y+j,f+.046,W,.18,0x13162b);
          if(!lite)for(let l=-3;l<=3;l++){
            const tint=pick([0x445484,0x272744,0x2e2f55,0x584474,0xc0b7a4,0x7398b8]);
            pane(l*W*.13,y+j-.67,f+.051,W*.108,.51,tint,shade(tint,.6))
          }
        }
        box(0,y+H,0,W+.36,.26,W+.36,steel);
        pane(0,y+H-.21,f+.21,W,.13,c)
      }
      pole(w*.18,h,0,.08,.046,3.77,steel,5);
      box(w*.18,h+3.81,0,.27,.2,.27,0xff6144)
    }
    for(const a of [PI+.62,PI-.7]){
      face(a,22.2);
      box(0,2.37,.18,7.82,.18,1.4,steel);
      for(const d of sides)brace(d*2.6,-.4,-d*2.6,2.32,.04,.14,dark);
      if(!lite)for(let j=0;j<12;j++)pane(0,2.86+.27*j,.166,7,.11,0x27223f)
    }
  }
  function sumela(){
    const timber=0x5b3729,stone=0xc5af88;
    face(PI+.02,33.5);
    arch(-1.4,1.55,3.11,.965,.28,.38,stone);
    for(const d of sides){
      box(-1.4+d*1.1,.24,3.29,.32,2.72,.4,stone);
      box(-1.4+d*1.1,1.51,3.3,.54,.23,.58,0xe1c9a8);
      for(let j=0;j<3;j++)pane(-1.4+d*.54,.1+j*.61,3.17,.73,.075,0x2b2226)
    }
    for(const [x,z,w,y] of [[-1.5,2.75,15,14.6],[-13.4,2.9,8,9.4],[10.4,2.9,8,11.6]]){
      pane(x,y-.72,z+.045,w,.69,0xd9c7a3,0x71543d);
      if(!lite)for(let j=0;j<w;j++)box(x+j+.5-w/2,y-.17,z+.26,.14,.31,.68,timber)
    }
    // Timber oriel supported by diagonal struts under the plaster storeys.
    for(const x of [-6.38,3.38]){
      for(const d of sides)brace(x+d*1.52,8.09,x+d*1.05,8.97,3.31,.16,timber);
      box(x,8.98,3.32,3.57,.2,1.33,timber);
      box(x,10.24,3.3,3.18,2.41,1.22,0x935333);
      box(x,11.43,3.34,3.64,.19,1.66,timber);
      for(const u of [-1,0,1])windowBay(x+u,9.54,3.96,.76,1.55,0x83482a,u?0x443232:0xf7ab5a)
    }
    for(let j=0;j<9;j++){
      face(PI+.62+j*.083,36);
      const y=10.2-j*.42-2.1;
      arch(0,y,.884,1.01,.31,.18,stone,7);
      box(-1.45,y,.95,1.12,.23,.48,0xbaa680)
    }
  }
  function school(){
    const steel=0x495561,white=0xe3e1d8;
    face(PI,34);
    // Shadow lines beneath the eaves. Reflections in the glazed staircase
    // follow the existing levels and leave the school board unobstructed.
    for(const [x,z,w] of [[-12.2,1.14,18.76],[8.12,4.46,21.85]]){
      pane(x,8.19,z,w,.67,0x6d9fd6,0x385771);
      box(x,8.84,z+.48,w+1.16,.19,.22,steel);
      box(x,5.59,z,w,.16,.27,white);
      if(x<0)box(x,2.29,z,w,.16,.27,white);
      else box(12.8,2.29,z,12.24,.16,.27,white);
      if(!lite)for(const d of sides)for(let i=0;i<5;i++)pane(x+d*(w*.5-.12),i*1.93,z+.22,.27,.085,steel)
    }
    for(const x of [7.2,9.6,-1.6,5.4]){
      for(let j=x<6?1:0;j<3;j++){
        const y=3.3*j;
        box(x,y-.14,4.53,1.78,.12,.37,white);
        for(const d of sides){
          const u=x+.327*d;
          pane(u,y+.05,4.514,.57,.96,0x506882,0x89acbc);
          if(!lite)tri([u-.28,y+.98,4.52],[u+.27,y+.98,4.52],[u-.28,y+.28,4.52],0xa6bec7)
        }
      }
    }
    // The doorway has an aluminium canopy with a shaded soffit.
    box(4,3.61,5.38,5.23,.1,2.06,steel);
    box(4,3.73,6.36,5.5,.32,.17,0x942135);
    for(const d of sides){
      box(4+d*2.41,2.04,6.08,.18,3.08,.21,steel);
      brace(4+d*2.41,2.97,4+d*1.84,3.58,6.08,.123,steel);
      pane(4+d*.17,1.3,4.65,.07,.56,white)
    }
    if(!lite)for(let n=-5;n<=5;n++)box(4+.46*n,3.53,5.4,.07,.13,1.93,white);
    for(const x of [-6.6,11.88]){
      box(x,-.6,7.64,3.4,.8,1.12,0xb3896d);
      box(x,-.21,7.64,3.58,.17,1.3,white);
      for(let j=0;j<15;j++){
        const p=x+rand(-1.4,1.4),z=rand(7.32,8),h=rand(.54,1.11);
        pole(p,-.14,z,.3,.11,h,pick([0x284933,0x427343,0x59833f]),5);
        if(!lite)pole(p,h-.14,z,.14,0,.19,pick([0xe2313f,0xf5d03c,0xf7eee5]),5)
      }
    }
  }
  [bosphorus,winter,frontier,dragon,sakura,cappadocia,egypt,fjord,rooftop,sumela,school][index]();
  batch().name='Landmark details'
}
