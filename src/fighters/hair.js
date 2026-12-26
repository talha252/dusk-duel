// How each guest wears their hair, from stubble to long waves. head() in heads.js hands over the skull and where hair grows on it.
// The number in the look of a fighter picks one of them.
function makeHair(kit){
  const {sin,cos,min,max,abs,sqrt,PI,exp}=Math;
  const {index,core,size,angle,above,fringe,scalp,grow,lite,made,T,TAU,V,C,sat,mix,ease,rnd,rand,few,curve,who,blend,vary,
    sheet,strand,spline,ridge}=kit;
  // Hair is combed in clumps: strands leave the scalp together, wave together and gather towards one tip.
  function clump(path,{count,spread,gather=.7,width,tone,steps=9,wave=0,from=0,turn=8,phase=rand(0,TAU),out,ragged=.18}){
    const line=new T.CatmullRomCurve3(path.map(p=>p.isVector3?p:V(...p)),false,'centripetal'),hub=out(line.points[0]);
    if(lite)steps=steps>>1;
    for(let i=0;i<count*few;i++){
      const off=V(rand(-1,1),rand(-.6,.6),rand(-1,1)).multiplyScalar(spread),jitter=V(rand(-.3,.3),rand(-.2,.2),rand(-.3,.3)),light=rand(-.2,.2),own=phase+rand(-.4,.4),long=1-ragged*rnd()**2;
      off.addScaledVector(hub,-.6*off.dot(hub));
      const swing=u=>wave*ease((u-from)/(1-from)*1.6);
      const q=Array.from({length:steps+1},(_,k)=>{
        const u=k/steps*long,p=line.getPoint(u),n=out(p);
        return p.addScaledVector(off,mix(.38,1,ease(u*2.6))*(1-gather*u*u)).addScaledVector(n,swing(u)*sin(own+turn*u)).add(V(-n.z,0,n.x).multiplyScalar(.7*swing(u)*cos(own*1.3+turn*.8*u)))
      });
      // Dark roots and a narrow band of light across the bend of a lock.
      // Its location varies with the clump, keeping neighbouring strands together.
      const sheen=.42+.17*sin(phase)+.04*light;
      strand(q,width*rand(.7,1.25),u=>tone(u).multiplyScalar((1+light)*(.56+.37*ease(u*4)+.32*exp(-(((u-sheen)/.135)**2)))),
        (p,k)=>{const u=k*long;return out(p).add(jitter).add(V(0,2.2*swing(u)*turn*cos(own+turn*u),0)).normalize()})
    }
  }
  function crown(x,z){return core.y+size.y*sqrt(max(0,1-(x/size.x)**2-((z-core.z)/size.z)**2))}
  // Short hair over the scalp: count, length range, width range, direction, two colours
  function crop(count,growth,[l0,l1],[w0,w1],way,a,b,stand=.4){
    grow(count,growth,(p,n)=>{
      const soft=mix(.35,1,ease(growth(p)*1.3)),l=rand(l0,l1)*soft,flow=way(p);flow.addScaledVector(n,-flow.dot(n)).normalize();
      const root=p.clone().addScaledVector(n,-.001),tip=p.clone().addScaledVector(flow,l).addScaledVector(n,l*stand);
      const width=rand(w0,w1)*mix(.7,1,soft),tone=vary(blend(a,b,rnd()),.17);
      strand(l<.01?[root,tip]:[root,p.clone().addScaledVector(flow,l*.45).addScaledVector(n,l*stand*1.1),tip],width,
        u=>tone.clone().multiplyScalar(.55+.61*ease(u*1.55)),()=>n)
    })
  }

  // Kaien ties his hair up under the hat. Yura's frames her face inside the hood.
  function tied(){
    crop(1900,p=>scalp(p),[.012,.024],[.0014,.0026],p=>V(p.x*.5,.8,1),C(who.hair),C(who.lock),.3);
    // Swept-back sideburns emerge below the hat without covering the scar.
    const out=p=>p.clone().sub(core).normalize();
    for(const d of [-1,1])for(let j=0;j<4;j++){
      const x=.104+.004*j,z=-.09+.013*j;
      clump([[d*x,.195,z+.025],[d*(x+.009),.155,z],[d*(x+.012),.12,z+.014],[d*(x+.008),.061+j*.008,z+.019]],
        {count:9,spread:.008,width:.0026,gather:.8,steps:6,wave:.002,out,tone:u=>blend(C(who.hair),C(who.lock),.75*u)})
    }
  }
  function framed(){
    const out=p=>p.clone().sub(core).normalize();
    crop(1500,p=>scalp(p),[.016,.03],[.0014,.0026],p=>V(p.x*1.4,-1,.4),C(who.hair),C(who.lock),.3);
    for(const d of [1,-1])for(let i=0;i<7;i++){
      const t=i/6,x=d*mix(.012,.07,t);
      clump([[x,crown(x,-.1)-.004,-.1],[x+d*.022,mix(.222,.2,t),-.134+.03*t],[x+d*.046,mix(.188,.165,t),-.13+.045*t],[d*mix(.094,.116,t),.128,-.1+.05*t],[d*mix(.104,.122,t),.07,-.082+.05*t]],{count:11,spread:.009,gather:.5,width:.0032,steps:9,wave:.002,out,tone:u=>blend(C(who.hair),C(who.tip),.5*sin(PI*u))})
    }
  }
  // Shaved to stubble at the sides
  function shaved(){crop(3000,p=>scalp(p),[.0025,.0055],[.0009,.0015],p=>V(p.x*.4,-1,.7),C(0x59483f),C(0xa89a8e),.35)}
  // Cropped sides under a bare crown
  function buzz(){crop(5200,p=>scalp(p)**1.2,[.005,.009],[.0012,.002],p=>V(p.x*.6,-1,.9),C(who.hair),C(who.lock))}
  // Short all round, thin above the forehead, and never combed
  function cropped(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip);
    crop(9000,p=>scalp(p)*(1-.6*ease((p.y-.27)/.03)),[.006,.012],[.0011,.002],p=>V(p.x*.8,-1,.9),root,mid,.4);
    crop(5200,p=>scalp(p)*ease((p.y-.245)/.03),[.01,.022],[.001,.0018],p=>V(p.x*3+rand(-.8,.8),.5,rand(-.5,.9)),root,mid,.6);
    crop(700,p=>scalp(p)*ease((p.y-.265)/.03),[.02,.032],[.0009,.0015],p=>V(rand(-1,1),.5,rand(-.8,.8)),mid,tip,.8)
  }
  // A plain short cut for a fighter from the admin panel: clipped sides, and a top that lies flat and is brushed forward
  function clipped(){
    const root=C(who.hair),mid=C(who.lock),top=p=>max(ease((p.y-.25)/.03),1-ease((angle(p)-36)/14));
    crop(6400,p=>scalp(p)*(1-top(p)),[.008,.015],[.0012,.0022],p=>V(p.x*1.1,-1,.95),root,mid,.4);
    crop(7200,p=>scalp(p)*top(p),[.013,.024],[.0012,.0022],p=>V(.3+p.x*1.6,.2,-1),root,mid,.3);
    crop(1500,fringe,[.01,.018],[.0009,.0016],p=>V(.5,.9,-.25),root,mid,.5)
  }
  // Roots for the long hair on top: evenly spread without rows, front to back
  function roots(count,edge,lock){
    for(let i=0;i<count;i++){
      const t=(i*.7548776662+.5)%1,x=edge*(2*((i*.5698402910+.5)%1)-1)*(1-.08*t),z=mix(-.106+abs(x)*.44,.105,t);
      lock(t,x,z,V(x,crown(x,z)-.004,z))
    }
  }
  // Clipped sides, and a top that was pushed up with both hands
  function ruffled(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>p.clone().sub(core).add(V(0,.02,0)).normalize();
    crop(6400,p=>scalp(p)*(1-ease((p.y-.255)/.03))*ease((angle(p)-36)/14),[.009,.017],[.0012,.0022],p=>V(p.x*1.1,-1,.95),root,mid,.4);
    crop(1700,fringe,[.016,.03],[.0009,.0016],p=>V(p.x*.9,1,.3),root,mid,.55);
    roots(190,.101,(t,x,z,p)=>{
      // It parts softly left of the middle, stands up, then folds over to both sides and back.
      const side=abs(x)/.101,way=mix(-.052,.06,ease((x+.03)/.07))*rand(.55,1.3),h=mix(.074,.026,t**.75)*(1-.5*side**2.2)*rand(.78,1.16),back=mix(.034,.058,t)*rand(.8,1.25),wild=rand(-.01,.01);
      const path=[[0,0,0],[.06,.5,-.012*(1-t)],[.26,.93,-.004*(1-t)],[.58,1.1,back*.42],[.88,.98,back*.85],[1.1,.72,back*1.25]].map(([a,b,c],j)=>{
        const q=p.clone().add(V(way*a*(1-.45*side*side)+wild*j*.3,h*b,c)),past=max(0,abs(q.x)-.112);q.y-=past*1.2;q.x-=Math.sign(q.x)*past*.5;return q});
      clump(path,{count:15,spread:.0128,gather:.3,width:.0029,steps:8,wave:.0062,from:.18,turn:8.5,ragged:.38,out,tone:u=>u<.4?blend(root,mid,u*1.8):blend(mid,tip,(u-.4)*1.25)})
    })
  }
  // Loose curls: every lock leaves the scalp, winds round itself and tumbles over its neighbours
  function curls(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),silver=C(who.silver),out=p=>p.clone().sub(core).add(V(0,.02,0)).normalize();
    crop(6400,p=>scalp(p)*(1-ease((p.y-.255)/.03))*ease((angle(p)-36)/14),[.012,.024],[.0012,.0022],p=>V(p.x*1.1,-1,.95),blend(root,silver,.12),blend(mid,silver,.35),.4);
    crop(1700,fringe,[.016,.03],[.0009,.0016],p=>V(p.x*.9,1,.3),root,mid,.55);
    const lock=(p,n,long,drop,pale)=>{
      const x=V(-n.z,.2,n.x).normalize(),y=V().crossVectors(n,x).normalize(),a0=rand(0,TAU),spin=(rnd()<.5?-1:1)*rand(1.3,1.9)*TAU,r=rand(.0085,.0145);
      const path=Array.from({length:lite?7:13},(_,k)=>{
        const u=k/(lite?6:12),a=a0+spin*u,q=p.clone().addScaledVector(n,long*sin(PI*.62*u)),wide=r*ease(u*3);
        q.addScaledVector(x,wide*cos(a)).addScaledVector(y,wide*sin(a));q.x+=p.x*.2*u;q.y-=drop*u*u;const past=max(0,abs(q.x)-.112);q.x-=Math.sign(q.x)*past*.6;q.y-=past*.8;return q});
      clump(path,{count:17,spread:.0058,gather:.3,width:.0023,steps:14,wave:0,ragged:.12,out:q=>q.clone().sub(p.clone().addScaledVector(n,long*.45)).addScaledVector(n,.012).normalize(),
        tone:u=>blend(blend(root,mid,u*1.5),pale?silver:tip,pale?.15+.5*u:.6*sin(PI*u))})
    };
    roots(230,.101,(t,x,z,p)=>{const n=out(p),s=abs(x)/.101;n.x*=1-.45*s;n.normalize();lock(p,n,mix(.078,.05,t)*(1-.5*s*s)*rand(.75,1.25),mix(.014,.04,s)*rand(.6,1.3),rnd()<.05+.22*s)});
    // A few fall onto the forehead.
    for(let i=0;i<9;i++){const x=mix(-.07,.07,(i+.5)/9)+rand(-.006,.006),z=-.104+abs(x)*.4;lock(V(x,crown(x,z)-.002,z),V(x*3,.35,-1).normalize(),rand(.03,.042),rand(.024,.05),i===2)}
  }
  // Thick black lengths that rise off the forehead, roll over to one side and rest on the temples
  function swept(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>p.clone().sub(core).add(V(0,.02,0)).normalize();
    crop(5800,p=>scalp(p)*(1-ease((p.y-.255)/.03))*ease((angle(p)-40)/14),[.013,.03],[.0014,.0026],p=>V(p.x*.7,-1,.8),root,mid,.4);
    crop(1700,fringe,[.018,.032],[.0009,.0016],p=>V(.6,1,.25),root,mid,.55);
    roots(180,.103,(t,x,z,p)=>{
      const fall=ease((-.062-x)/.03),h=mix(.056,.022,t**.8)*(1-.2*(x/.103)**2)*rand(.86,1.1)*(index===8?1.75:1),far=mix(.098,.055,t)*rand(.84,1.14);
      const side=[[0,0,0],[-.012,.024,-.008*(1-t)],[-.03,.02,.006],[-.043,-.01,.016],[-.045,-.048,.024],[-.038,-.082,.028]],
        roll=[0,.12,.32,.58,.82,1].map((k,j)=>{
          const X=x+far*k,w=z+mix(.045,.06,t)*k-.015*(1-t)*sin(PI*min(1,k*2)),past=max(0,X-.1);
          return [min(X,.1)+past*.55-x,crown(min(X,.104)*.96,min(.13,w+.01))+h*[-.05,.64,1,.98,.8,.5][j]-past*1.1-p.y,w-z]
        });
      clump(roll.map((q,j)=>p.clone().add(V(...q.map((v,c)=>mix(v,side[j][c],fall))))),{count:15,spread:.0125,gather:.32,width:.0031,steps:8,wave:.003,from:.2,turn:7,ragged:.2,out,
        tone:u=>blend(blend(root,mid,.1+.8*sin(PI*u)),tip,(index===8?.7:.42)*exp(-(((u-.42)/.13)**2)))})
    })
  }

  // Curls pinned up in a loose knot. The left side lies back and shows an ear with a pearl, the right side has come loose.
  function pinned(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>p.clone().sub(core).add(V(0,.02,0)).normalize(),knot=V(-.012,.262,.142);
    const tone=k=>u=>u<.45?blend(root,mid,k+u*1.5):blend(mid,tip,(u-.45)*k*2.2);
    // A curl winds around the line it falls along, wider towards its end.
    const curl=(line,r,turns,{count=14,spread=.0062,width=.0023,k=.35}={})=>{
      const path=new T.CatmullRomCurve3(line.map(q=>q.isVector3?q:V(...q)),false,'centripetal'),n=lite?10:22,a0=rand(0,TAU),way=rnd()<.5?-1:1;
      const centre=Array.from({length:n+1},(_,i)=>path.getPoint(i/n)),near=q=>centre.reduce((b,c)=>c.distanceToSquared(q)<b.distanceToSquared(q)?c:b);
      clump(centre.map((c,i)=>{const u=i/n,a=a0+way*turns*TAU*u,w=r*ease(u*2.4)*(.75+.5*u);return c.clone().add(V(w*cos(a),.3*w*sin(2*a),w*sin(a)))}),
        {count,spread,gather:.2,width,steps:22,ragged:.14,out:q=>q.clone().sub(near(q)).multiplyScalar(1/r).addScaledVector(out(q),.7).normalize(),tone:tone(k)})
    };
    crop(7000,p=>scalp(p)*ease(above(p)/.016),[.03,.055],[.0013,.0024],p=>V(p.x*.25,.35,1),root,mid,.12);
    crop(900,fringe,[.01,.02],[.0004,.0008],p=>V(p.x*3,.8,.9),mid,mid,.12);
    // Up from the hairline with a lot of air, then back to the knot
    for(let layer=0;layer<3;layer++)for(let i=0;i<34;i++){
      const a=mix(-2,2,(i+.5*(layer%2)+rand(-.2,.2))/33.5),side=abs(sin(a)),y=curve(abs(a),[[0,.255],[.55,.248],[.95,.216],[1.3,.17],[1.7,.13],[2,.105]])+.012*layer;
      const h=sqrt(max(0,1-((y-core.y)/size.y)**2)),p=V(size.x*h*sin(a),y,core.z-size.z*h*cos(a)),n=out(p),air=mix(.058,.034,ease(side*1.1-.1))*rand(.75,1.2)+.007*layer;
      const over=q=>{const d=out(q);return q.addScaledVector(d,air)},sweep=(1-side)*(p.x>-.035?1:-1)*rand(.8,1.2),b=over(p.clone().lerp(V(p.x*.9,crown(p.x*.8,-.03),-.03),.62)).add(V(.052*sweep,0,0)),c=over(V(p.x*.72+.03*sweep,mix(crown(p.x*.72,.06),y+.05,side**3),mix(.05,.075,side)));
      clump([p.clone().addScaledVector(n,-.007),p.clone().addScaledVector(n,air*.62).add(V(.024*sweep,.01*(1-side),0)),b,c,knot.clone().add(V(p.x*.28,rand(-.02,.02),rand(-.012,.01)))],
        {count:17,spread:.011,gather:.3,width:.0027,steps:13,wave:.007,from:.1,turn:9,ragged:.2,out,tone:tone(.25+.12*layer)})
    }
    // The knot: loops of curls around its middle, with ends that stick out
    for(let i=0;i<(lite?14:30);i++){
      const n=V(rand(-1,1),rand(-.7,1),rand(-.25,1)).normalize(),x=V(n.z,rand(-.4,.4),-n.x).normalize(),y=V().crossVectors(n,x),r=rand(.02,.032),turn=rand(.7,1.15)*TAU;
      clump(Array.from({length:10},(_,j)=>{const a=turn*j/9;return knot.clone().addScaledVector(n,rand(.026,.034)+.014*(j===9)).addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a))}),
        {count:14,spread:.0075,gather:.25,width:.0026,steps:14,ragged:.15,out:q=>q.clone().sub(knot).normalize(),tone:tone(rand(.2,.6))})
    }
    // Loose on the right, from the temple to behind the ear, down to the collar
    for(let i=0;i<44;i++){
      const t=(i*.618+.3)%1,inner=i%3===0,z=mix(-.108,.05,t),x=curve(t,[[0,.074],[.3,.106],[.7,.122],[1,.118]]),y=curve(t,[[0,.222],[.35,.2],[1,.185]])+rand(-.012,.02),far=(inner?.004:.02)+rand(0,.034),end=mix(-.02,-.125,rnd())+.02*(t<.2);
      curl([[x-.022,y+.036,z+.012],[x+.012+far*.4,y+.02,z-.006],[x+.022+far,y-.05,z-.008],[x+.02+far*1.3,mix(y,end,.6),z],[x+.004+far*1.2+rand(-.014,.02),end,z+rand(-.012,.02)]],rand(.012,.021),rand(2,3.4),{count:18,spread:.0056,k:rand(.25,.65)})
    }
    // Two locks fall past the right brow.
    curl([[.05,.262,-.112],[.078,.25,-.142],[.106,.2,-.132],[.117,.14,-.112],[.128,.075,-.1]],.011,1.9,{count:13,spread:.005,k:.6});
    curl([[.062,.255,-.108],[.093,.235,-.126],[.12,.18,-.11],[.142,.11,-.092],[.138,.03,-.088],[.152,-.05,-.09]],.016,2.6,{count:15,spread:.005,k:.6});
    // A few short ones escape at the nape and behind the left ear.
    for(const d of [0,1,2,3,4])curl([[-.112,.1-.008*d,.03+.014*d],[-.13-.004*d,.055,.03+.012*d],[-.14-.006*d,-.005,.02+.012*d],[-.118-.01*d,-.04-.013*d,.01+.012*d]],rand(.013,.019),rand(1.6,2.5),{count:13,spread:.005,k:.55});
    for(let i=0;i<11;i++){
      const t=i/10,a=mix(1.75,4.05,t),x=.112*sin(a),z=.012-.128*cos(a);
      curl([[x*.86,.1,z*.88],[x*1.04,.055,z*1.04],[x*1.1,.01,z*1.1],[x*1.02+rand(-.012,.012),rand(-.05,-.015),z*1.08]],rand(.011,.017),rand(1.4,2.3),{count:10,spread:.005,width:.0019,k:.5})
    }
    // Soft waves over the left temple, tucked behind the ear
    for(let i=0;i<9;i++){const t=i/8;clump([[-.082-.022*t,.232-.05*t,-.098+.045*t],[-.112-.014*t,.238-.05*t,-.085+.04*t],[-.139,.2-.03*t,-.06+.03*t],[-.142,.15-.012*t,-.022+.02*t],[-.126,.112,.03+.008*t]],{count:13,spread:.0095,gather:.3,width:.0026,steps:12,wave:.0065,from:.1,turn:9,out,tone:tone(.4)})}
    // Hairs that no pin holds
    for(let i=0;i<90*few;i++){
      const a=rand(-1.5,1.5),p=V(.105*sin(a),rand(.24,.3),-.07*cos(a)+rand(-.02,.08)),n=out(p),l=rand(.035,.075);
      p.y=max(p.y,crown(min(.11,abs(p.x)),p.z)+.02);
      strand(spline([p,p.clone().addScaledVector(n,l*.5).add(V(rand(-.01,.01),0,.008)),p.clone().addScaledVector(n,l*.72).add(V(rand(-.03,.03),rand(-.01,.012),.026))],6),.0011,blend(mid,tip,rnd()*.7),()=>n)
    }
    pearls()
  }
  // Centre parting, waves over the right shoulder, the left side tucked behind an ear with a pearl.
  function longHair(){
    const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>V(p.x*1.2,max(0,p.y-.14)*1.5+.02,p.z*.9).normalize();
    const front=[[.005,.268,-.088],[.042,.262,-.106],[.078,.228,-.111],[.103,.176,-.096],[.124,.1,-.078],[.14,.025,-.068],[.153,-.055,-.076],[.162,-.135,-.1],[.15,-.215,-.13],[.13,-.29,-.145]],
      tucked=[[.005,.268,-.088],[.042,.262,-.106],[.078,.228,-.109],[.106,.176,-.086],[.129,.112,-.034],[.146,.045,.026],[.155,-.03,.05],[.165,-.1,.054],[.162,-.17,.05],[.146,-.24,.06]],
      middle=[[.004,.284,-.02],[.055,.276,-.02],[.104,.238,-.01],[.139,.175,.004],[.156,.1,.016],[.167,.02,.022],[.176,-.06,.02],[.182,-.13,.012],[.17,-.2,.01],[.15,-.27,.02]],
      rear=[[.003,.276,.06],[.045,.274,.09],[.09,.242,.118],[.118,.18,.135],[.13,.1,.144],[.135,.02,.145],[.136,-.06,.144],[.135,-.13,.146],[.128,-.2,.15],[.115,-.27,.154]],
      nape=[[0,.276,.07],[.008,.266,.12],[.022,.217,.16],[.034,.14,.177],[.042,.06,.177],[.048,-.02,.17],[.052,-.09,.164],[.053,-.16,.164],[.052,-.22,.167],[.05,-.28,.17]];
    const lines=[front,middle,rear,nape];
    // A measured forehead can be lower than the one this hair was made for. Short hairs from the hairline cover the scalp.
    if(made)crop(7200,p=>scalp(p)*(1-ease((angle(p)-80)/20)),[.05,.09],[.0013,.0024],p=>V(p.x<0?-1:1,-.25-3*abs(p.x),.45),root,mid,.06);
    // A dark underlayer closes the gaps behind the neck.
    sheet(90,6,(u,v)=>{const a=mix(1.92,TAU-1.92,u),r=.121+.014*v;return V(r*sin(a),mix(.17,-.24+.05*abs(sin(9*u)),v),-r*cos(a)*1.12+.012)},(u,v)=>blend(root,mid,.5*ridge(41*u+2*v)*rand(.5,1)),false);
    for(const d of [1,-1])for(let layer=0;layer<3;layer++)for(let i=0;i<15;i++){
      const r=(i+.5*(layer%2))/14.5*3,k=min(2,r|0),f=r-k,set=d<0?[tucked,middle,rear,nape]:lines,lift=.004+.0105*layer,drift=rand(-.014,.014);
      const path=set[k].map((p,j)=>{
        const q=V(...p).lerp(V(...set[k+1][j]),f),n=out(q);q.x*=d;n.x*=d;
        return q.addScaledVector(n,lift*min(1,.25+j*.25)).add(V(drift*sat(j/6),j>6?rand(-.02,.02):0,drift*.6*sat(j/6)))
      });
      clump(path,{count:[13,15,18][layer],spread:.0142,gather:.55,width:[.0042,.0038,.0033][layer],steps:[11,14,17][layer],wave:.02,from:.26,turn:15,phase:1.1*layer+1.9*r+rand(-.45,.45),ragged:.28,out,
        tone:u=>u<.5?blend(root,mid,u*1.5+.1*layer):blend(mid,tip,(u-.5)*1.35+.07*layer)})
    }
    pearls()
  }
  function pearls(){
    for(const d of [1,-1])sheet(12,8,(u,v)=>V(d*.127+.0082*sin(PI*v)*cos(TAU*u),.036+.0082*cos(PI*v),.004+.0082*sin(PI*v)*sin(TAU*u)),(u,v)=>blend(C(0xfffaf0),C(0xd9c6b8),v-.2))
  }
  return {tied,framed,shaved,buzz,cropped,clipped,ruffled,curls,swept,pinned,longHair}
}
