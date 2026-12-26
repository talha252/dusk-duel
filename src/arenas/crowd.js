// Four local galleries, each with eight places for the public feed. The first
// row is filled from the middle out so a live scarf is visible over the rail.
// This kit has its own random stream. A gallery never alters the scenery seed.
function buildCrowd(k,index,lite){
  const {T,scene,frame,box,pole,tri,quad,shade,batch,rand,pick,PI,TAU,sin,cos,abs,min,max}=k;
  // Distance, bearings from +Z, foundation, woodwork, cloth and trim.
  const [radius,bearings,base,rail,cloth,trim]=[
    [17.8,[-2.78,2.78,-.36,.36],0x986c53,0x49333b,0x126272,0xf9bc6a],
    [17.55,[-2.69,2.545,.45,-.60],0x79393f,0x283359,0x9e2740,0xe8f3ff],
    [18.45,[2.61,-2.51,1.13,-.52],0x74402d,0x422928,0xa34631,0xf8c981],
    [18.2,[-1.96,1.91,.86,-.65],0x697269,0xad3127,0x842721,0xf7b95c],
    [16.4,[-2.48,2.48,.95,-.95],0x43303c,0x9d332f,0x5f2947,0xffdb9b],
    [16.4,[-2.48,2.48,.95,-.95],0xcd956e,0x6c3c2e,0x993730,0xffdfa4],
    [19.95,[-2.356,2.356,.785,-.785],0xc58c52,0x624539,0x186369,0xf9ce67],
    [19.95,[-2.55,2.16,.59,-.98],0x593b30,0x2e2630,0x923332,0xd8e3dd],
    [19.9,[-2.88,1.96,0,-.87],0x312e4a,0x171c32,0x483582,0xff65ba],
    [16.4,[-2.36,2.36,.8,-.8],0x8b796a,0x533833,0x813c31,0xe2bc82],
    [16.4,[-2.36,2.36,.78,-.78],0x586c86,0x294592,0x244698,0xf0f4fb]
  ][index];
  const deck=index===2?.58:.43,night=index===7||index===8;
  const stone=[0,1,5,6,9].includes(index),pagoda=index===3||index===4;
  const dark=shade(base,.41),lit=shade(base,1.42);
  // Keep open sight lines through the stands. Only the two end posts rise
  // above the spectators, leaving the main landmark in view from the deck.
  function stand(){
    frame();
    box(0,deck-.18,0,5.84,.32,1.65,base);
    box(0,deck-.025,0,5.98,.05,1.73,lit);
    box(0,deck+.26,-.42,5.8,.52,.8,dark);
    box(0,deck+.52,-.42,5.9,.08,.85,base);
    if(stone){
      box(0,-.76,0,5.74,1.8,1.45,dark);
      // Recessed arches with separate sunlit voussoirs and a keystone.
      for(const x of [-1.92,0,1.92]){
        const arch=(a,r)=>[x+r*cos(a),deck-1.35+r*sin(a),.755];
        for(let j=0;j<9;j++){
          const a=j*PI/9,b=a+PI/9;
          quad(arch(a,.69),arch(b,.69),arch(b,.91),arch(a,.91),j===4?lit:shade(base,rand(.72,1.08)))
        }
      }
      for(const x of [-2.78,-.96,.96,2.78])box(x,-.7,.69,.32,1.64,.16,base)
    }else{
      for(const x of [-2.68,-.89,.89,2.68])for(const z of [-.59,.59]){
        box(x,-.66,z,.19,1.95,.19,rail);
        for(const s of [-1,1]){
          if(abs(x+s*.64)>2.95)continue;
          quad([x,-.78,z],[x+.64*s,deck-.31,z],[x+.81*s,deck-.31,z],[x,-1.02,z],base)
        }
      }
    }
    // Slender balustrade with corner lights and individually folded hangings.
    const top=deck+.86;
    for(let i=-4;i<=4;i++){
      const x=i*.7;
      box(x,deck+.4,.755,.079,.87,.079,rail);
      if(!(i%2))box(x,top,.755,.135,.15,.136,trim)
    }
    box(0,top,.755,5.86,.085,.11,rail);
    box(0,top+.048,.755,5.9,.021,.12,trim);
    box(0,deck+.27,.755,5.76,.062,.08,rail);
    for(const x of [-2.1,-.7,.7,2.1]){
      for(const d of [-1,1]){
        const p=(u,y)=>[x+u*d,top-y,.866-.06*u];
        quad(p(0,0),p(.6,0),p(.6,.57),p(0,.76),cloth,shade(cloth,.63),shade(cloth,.46),cloth);
        quad(p(0,.68),p(.6,.49),p(.6,.53),p(0,.72),trim);
        const stitch=(u,y)=>[x+u*d,top-y,.875-.06*u];
        tri(stitch(0,.13),stitch(.19,.36),stitch(0,.56),d===1?trim:shade(trim,.56))
      }
    }
    if(index===8){
      for(const y of [deck-.11,deck+.09])box(0,y,.87,5.92,.046,.033,trim);
      for(const d of [-1,1])box(d*2.86,deck+1.46,-.69,.072,2.9,.072,0x73d8ef)
    }else if(index===10){
      for(const s of [-1,1])for(let i=0;i<3;i++){
        box(s*2.88,deck+.28*i,-.07-.26*i,.38,.16,.29,i===1?trim:rail)
      }
    }else for(const s of [-1,1]){
      const x=2.79*s,z=-.57,y=deck+1.98;
      box(x,deck+1,z,.146,2,.146,rail);
      if(index===6){
        pole(x,y-.42,z,.14,.31,.43,cloth,8);
        pole(x,y,z,.31,.31,.095,trim,8);
        pole(x,y+.095,z,.23,0,.24,base,4)
      }else if(index===2||index===5){
        box(x,y,z,.21,.18,.21,trim);
        tri([x,y,z],[x,y-.54,z],[x+s*.62,y-.28,z],cloth)
      }else{
        box(x,y,z,.39,.089,.39,rail);
        pole(x,y,z,.162,.185,.38,night?0xffb862:0xffedb3,6);
        pole(x,y+.38,z,.35,.055,.23,rail,6);
        pole(x,y+.6,z,.075,0,.17,trim,6);
        if(index===1||index===7)pole(x,y+.42,z,.341,.035,.23,trim,6);
        if(pagoda){
          for(const d of [-1,1]){
            const edge=(u,h)=>[x+u*d,y+h,z+.23];
            quad(edge(0,.56),edge(.5,.52),edge(.5,.45),edge(0,.39),0x26394a);
            tri(edge(.5,.45),edge(.5,.52),edge(.68,.68),trim)
          }
        }
      }
    }
    if(!lite){
      // Thin shaded joints and successive courses break up the front beam.
      for(let n=0;n<19;n++){
        const x=(n-9)*.305;
        quad([x-.15,deck-.31,.828],[x+.15,deck-.31,.828],[x+.15,deck-.05,.828],[x-.15,deck-.05,.828],
          dark,dark,shade(base,rand(.76,1.2)),lit)
      }
    }
    return batch()
  }

  // Indexed rings share their vertices along the fabric, skin and hair. Keep a
  // single position buffer per section, with joint ranges in the bind pose.
  function fabric(name,group,glow=false){
    const xyz=[],rgb=[],faces=[];
    function vertex(x,y,z,c,a=1){
      const i=xyz.length/3;
      if(typeof c==='number')c=new T.Color(c);
      xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);
      if(glow)rgb.push(a);
      return i
    }
    function profile(n,rows,closeBase=false){
      let first;
      for(const [y,w,d,c,x=0,z=0] of rows){
        const start=xyz.length/3;
        for(let i=0;i<n;i++){
          const t=(i+.5)*TAU/n;
          vertex(x+w*sin(t),y,z+d*cos(t),shade(c,.77+.26*cos(t)-.29*sin(t)))
        }
        if(first!==undefined)for(let i=0;i<n;i++){
          const j=(i+1)%n;
          faces.push(first+i,first+j,start+i,start+i,first+j,start+j)
        }
        else if(closeBase)for(let i=1;i<n-1;i++)faces.push(start,start+i,start+i+1);
        first=start
      }
    }
    function finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,glow?4:3));
      geo.setIndex(faces);
      // Bounds include raised arms, even when the first frame is a quiet one.
      geo.boundingSphere=new T.Sphere(new T.Vector3(0,1.55,0),3.68);
      const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:name==='Gallery audience'});
      if(glow){mat.transparent=true;mat.blending=T.AdditiveBlending;mat.depthWrite=false;mat.forceSinglePass=true}
      const mesh=new T.Mesh(geo,mat);
      mesh.name=name;group.add(mesh);
      const pos=geo.attributes.position,rest=pos.array.slice();
      return {mesh,pos,rest,array:pos.array}
    }
    return {vertex,profile,finish,faces,end:()=>xyz.length}
  }
  // A folded luminous collar, one loose end and a soft additive pool of light
  // on the wearer's chest. No player data or account identity enters the rig.
  function scarf(band,light){
    band.profile(8,[[1.27,.234,.206,0x00aaa9],[1.376,.237,.204,0x00ffda],[1.41,.138,.143,0xbcfff6]]);
    band.profile(4,[[.85,.083,.025,0x008d92,.127,.177],[.9,.087,.028,0xc7fffc,.124,.179],
      [.94,.086,.03,0x00fedd,.122,.177],[1.31,.092,.033,0x08e3d2,.086,.181]]);
    const tint=new T.Color(0x1bffe8),center=light.vertex(0,1.3,.24,tint,.59);
    for(let j=0;j<10;j++){
      const a=j*TAU/10;
      light.vertex(.455*sin(a),1.3+.44*cos(a),.25,tint,0);
      light.faces.push(center,center+1+j,center+1+(j+1)%10)
    }
  }
  function person(body,x,y,z){
    const coat=shade(pick([cloth,rail,0x745344,0x526274,0x6f464d,0x576447,0xa58259,0x464454]),rand(.62,1.42));
    const skin=shade(pick([0xc78358,0x965f48,0xeab68d,0xf3bf98,0x704131]),night?.72:1);
    const hair=pick([0x251d27,0x181727,0x492b28,0x5c4331,0x30202a,0x7a6861]),pants=shade(coat,.39);
    const n=lite?5:7,tube=lite?3:5,style=pick([0,1,2,3,4]);
    const patch=(c,...points)=>{
      const start=body.end()/3;
      for(const [u,v,w] of points)body.vertex(u,v,w,c);
      for(let j=2;j<points.length;j++)body.faces.push(start,start+j-1,start+j)
    };
    const first=body.end();
    for(const d of [-1,1]){
      body.profile(tube,[[0,.092,.13,pants,d*.132,.038],[.85,.108,.115,pants,d*.086]]);
    }
    const waist=body.end();
    body.profile(n,[[.65,.22,.15,shade(coat,.56)],[.96,.174,.132,coat],[1.305,.242,.156,coat],[1.39,.092,.101,shade(coat,1.43)]]);
    if(!lite){
      body.profile(n,[[.886,.205,.151,pants],[.93,.2,.148,pants]]);
      const seam=style%2?shade(trim,.48):shade(coat,1.42);
      for(const d of [-1,1]){
        patch(seam,[.124*d,1.38,.102],[.068*d,1.389,.115],[0,1.22,.17],[.02*d,1.16,.165]);
        if(style===2||style===4)patch(rail,[.12*d,1.37,.115],[.203*d,1.32,.094],
          [.136*d,.93,.123],[.018*d,.93,.151]);
        if(style===1)patch(seam,[.175*d,1.256,.117],[.175*d,1.213,.11],
          [0,1.18,.163],[0,1.223,.169]);
      }
    }
    body.profile(n,[[1.35,.074,.074,skin],[1.452,.081,.1,skin,0,.036],
      [1.55,.128,.129,skin,0,.029],[1.65,.118,.113,shade(skin,.78),0,.023]]);
    body.profile(n,[[1.576,.133,.137,hair,0,-.013],[1.685,.134,.134,hair,0,.012],
      [1.741,.012,.012,shade(hair,1.63)]]);
    if(index===1||index===7||index===2||index===10&&style<3){
      const felt=index===2?0x875137:shade(coat,1.35),rim=index===2?.265:.163;
      body.profile(n,[[1.607,rim,rim,felt],[1.651,.143,.15,felt],[1.759,.117,.095,felt],[1.785,.015,.015,felt]])
    }else if(!lite){
      if(style===1||style===3){
        body.profile(5,[[1.212,.119,.045,hair,0,-.143],[1.59,.141,.067,hair,0,-.074]]);
        for(const d of [-1,1])patch(hair,[.129*d,1.65,.064],[.136*d,1.354,.069],[.084*d,1.597,.137])
      }
      if(style===2)body.profile(5,[[1.69,.065,.06,hair,0,-.06],[1.76,.084,.08,hair,0,-.078],[1.81,.01,.01,hair,0,-.074]]);
      if(style===4)body.profile(n,[[1.584,.142,.149,cloth],[1.638,.143,.15,cloth]]);
      if(style===3||style===0)patch(hair,[-.117,1.632,.095],[-.069,1.562,.156],[.09,1.64,.148],[.03,1.675,.158])
    }
    if(!lite){
      for(const d of [-1,1]){
        patch(0x302129,[d*.028,1.556,.156],[d*.07,1.561,.139],[d*.051,1.54,.154]);
        patch(shade(skin,d<0?.68:1.12),[0,1.555,.151],[d*.025,1.516,.148],[0,1.513,.171])
      }
      patch(0x733737,[-.035,1.488,.146],[.033,1.488,.146],[0,1.476,.142])
    }
    const torso=body.end(),arms=[];
    for(const d of [-1,1]){
      const elbow=body.end();
      body.profile(tube,[[.99,.075,.075,coat,d*.247],[1.287,.088,.094,coat,d*.204],[1.357,.033,.044,shade(coat,1.39),d*.18]]);
      const wrist=body.end();
      body.profile(tube,[[.717,.056,.056,coat,d*.247],[1.039,.081,.08,coat,d*.247]]);
      body.profile(tube,[[.59,.032,.037,skin,d*.247],[.65,.065,.065,skin,d*.247],[.744,.047,.05,skin,d*.247]],true);
      arms.push({elbow,wrist,end:body.end(),d,bend:rand(.52,1.63),lift:rand(.62,1)})
    }
    return {x,y,z,first,waist,torso,arms,size:rand(.91,1.09),width:rand(.86,1.08),
      delay:rand(.07,.32),phase:rand(0,TAU),speed:rand(1.45,2.53)}
  }

  function section(a,number){
    const group=new T.Group(),sx=sin(a),sz=cos(a);
    group.name='Gallery '+(number+1);group.position.set(radius*sx,0,radius*sz);
    group.rotation.y=a+PI;scene.add(group);
    const structure=stand();structure.name='Gallery structure';group.add(structure);
    const bodies=fabric('Gallery audience',group),bands=fabric('Gallery scarves',group),lights=fabric('Gallery glow',group,true);
    const people=[];
    for(const seat of [3,4,2,5,1,6,0,7]){
      people.push(person(bodies,(seat-3.5)*.66+rand(-.035,.035),deck,rand(.27,.4)));
      scarf(bands,lights)
    }
    if(!lite)for(let j=-3;j<=3;j++)people.push(person(bodies,j*.67+rand(-.065,.065),deck+.56,rand(-.55,-.34)));
    const body=bodies.finish(),band=bands.finish(),glow=lights.finish();
    let previous=-1,lastFrame=-1;
    function seats(layer,live){
      const {mesh,array}=layer,geo=mesh.geometry;
      mesh.visible=live>0;
      geo.setDrawRange(0,live*geo.index.count/8);
      // The CPU renderer walks the entire buffer, including the unused tail.
      array.fill(0,live*array.length/8)
    }
    return (time,camera,viewers,impact,win)=>{
      const eye=camera?.position;
      group.visible=!eye||radius-eye.x*sx-eye.z*sz>3.4||abs(eye.x*sz-eye.z*sx)>5.6;
      const live=max(0,min(8,Math.ceil((viewers-number)/4)));
      if(live!==previous){seats(band,live);seats(glow,live)}
      // Animation is sampled, never integrated. Pauses, replays and reconnects
      // therefore reproduce the same spectator pose without a second clock.
      const frame=Math.floor(time*(lite?12:24));
      if(frame===lastFrame&&live===previous)return;
      lastFrame=frame;previous=live;
      for(let i=0;i<people.length;i++){
        const p=people[i],phase=time*p.speed+p.phase;
        const elapsed=impact?time-impact.at-p.delay:-1;
        const pulse=elapsed>0&&elapsed<1.05?sin(PI*elapsed/1.05)**2*(impact.heavy?1:.71):0;
        const cheer=max(pulse,win*(.81+.19*sin(phase*3.8)));
        const dx=.022*sin(phase)+.032*cheer*sin(phase*2);
        const dy=.014*cos(phase)+cheer*(.082+.041*cos(phase*4));
        const dz=.016*cos(phase*.78)+.07*pulse;
        const x=p.x+dx,y=p.y+dy,z=p.z+dz,w=p.width,h=p.size;
        function place(layer,start,end){
          const {rest:r,array:b}=layer;
          for(let j=start;j<end;j+=3){
            b[j]=x+r[j]*w;b[j+1]=y+r[j+1]*h;b[j+2]=z+r[j+2]*h
          }
        }
        for(let j=p.first;j<p.waist;j+=3){
          const r=body.rest,b=body.array,high=r[j+1]>0;
          b[j]=(high?x:p.x)+r[j]*w;b[j+1]=(high?y:p.y)+r[j+1]*h;b[j+2]=(high?z:p.z)+r[j+2]*h
        }
        place(body,p.waist,p.torso);
        if(i<live)for(const layer of [band,glow]){
          const step=layer.array.length/8;
          place(layer,i*step,(i+1)*step)
        }
        for(const arm of p.arms){
          const tilt=.23+.08*sin(phase+arm.d)+cheer*arm.lift*2.72;
          const bend=tilt+arm.bend*(1-cheer*.87)+.11*cos(phase*2);
          const c=cos(tilt),s=sin(tilt),C=cos(bend),S=sin(bend);
          const elbowY=1.29-.28*c,elbowZ=.28*s;
          const r=body.rest,b=body.array;
          for(let j=arm.elbow;j<arm.end;j+=3){
            const lower=j>=arm.wrist,u=r[j+1]-(lower?1.01:1.29),v=r[j+2];
            b[j]=x+r[j]*w;
            b[j+1]=y+h*(lower?elbowY+C*u+S*v:1.29+c*u+s*v);
            b[j+2]=z+h*(lower?elbowZ-S*u+C*v:-s*u+c*v)
          }
        }
      }
      body.pos.needsUpdate=true;
      if(live){band.pos.needsUpdate=true;glow.pos.needsUpdate=true}
    }
  }
  const sections=bearings.map(section);
  return (time,camera,state,viewers=0,reduced=false)=>{
    const at=reduced?0:time;
    const hit=!reduced&&state?.fx?.findLast(e=>e.at<=at&&e.at>at-1.4&&
      (e.type==='cut'||e.type==='hit'||e.type==='breaker'||e.type==='perfect'));
    const win=!reduced&&(Number.isFinite(state?.celebration)||state?.stage==='over'||state?.stage==='result'&&state.winner>=0);
    for(const update of sections)update(at,camera,viewers,hit,win?1:0)
  }
}
