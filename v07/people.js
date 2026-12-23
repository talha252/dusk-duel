/* The guests. Each face starts from the person's own proportions (FACES, below).
   Skin is one smooth mesh. Brows, lashes, beards and hair are drawn strand by
   strand, so the detail is geometry and both renderers show it. */
function createGuest(index,mat,lite=false){
  const T=THREE,{sin,cos,min,max,abs,sqrt,PI,exp,acos,atan2}=Math,TAU=PI*2,
    V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),
    sat=x=>max(0,min(x,1)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=sat(x);return x*x*(3-2*x)};
  let seed=9173*index+11;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rand=(a,b)=>mix(a,b,rnd());
  // The CPU renderer gets coarser sheets and fewer, wider hairs.
  const few=lite?.3:1,thick=lite?1.75:1;
  // Piecewise curve through [x, value] pairs
  const curve=(x,q)=>{let k=1;while(k<q.length-1&&q[k][0]<x)k++;return mix(q[k-1][1],q[k][1],sat((x-q[k-1][0])/(q[k][0]-q[k-1][0])))};
  const who=[
    {skin:0xe9b592,flush:0xdd8f72,shade:0x9c5f45,lip:0xc67c6a,brow:0x432b1c,iris:[0x8a7348,0x46341f],
      hair:0x321e13,lock:0x74492c,tip:0xbb8857,browWidth:1,lash:.0078,ear:.94},
    {skin:0xf0b89b,flush:0xe58d75,shade:0xa8634c,lip:0xcc7168,brow:0x45302a,iris:[0x75523a,0x2f1d14],
      hair:0x4c382e,lock:0x5d463a,tip:0x76594a,browWidth:1.12,lash:.0036,ear:1.12},
    {skin:0xecb497,flush:0xe08c73,shade:0x9f5f49,lip:0xc6736a,brow:0x2b1c15,iris:[0x664930,0x2b1b12],
      hair:0x1d1411,lock:0x38281f,tip:0x5c4434,browWidth:1.1,lash:.0038,ear:1},
    {skin:0xecb394,flush:0xdf8b75,shade:0x9f5f49,lip:0xc9756c,brow:0x211713,iris:[0x5c412d,0x27180f],
      hair:0x1f1613,lock:0x33251f,tip:0x4d3a30,browWidth:1.4,lash:.0034,ear:1.02},
    {skin:0xedb799,flush:0xe08f77,shade:0xa0614a,lip:0xc77a6c,brow:0x241915,iris:[0x5f4430,0x29190f],
      hair:0x110d0c,lock:0x1f1816,tip:0x473b35,browWidth:1.15,lash:.0038,ear:1.12}
  ][index-3],twin=index===4||index===7,jacket=index>5;
  const skin=C(who.skin),flush=C(who.flush),shade=C(who.shade),lip=C(who.lip),white=C(0xffffff);
  const blend=(a,b,t)=>a.clone().lerp(b,sat(t)),vary=(c,k)=>c.clone().multiplyScalar(1+rand(-k,k));

  // One buffer for everything rigid. Skin gathers smooth normals, strands bring their own.
  let pos=[],tint=[],norm=[],idx=[];
  const vert=(p,c,n)=>{pos.push(p.x,p.y,p.z);tint.push(c.r,c.g,c.b);norm.push(n?n.x:0,n?n.y:0,n?n.z:0);return pos.length/3-1};
  const u3=V(),v3=V(),w3=V();
  function tri(a,b,c){
    u3.fromArray(pos,3*a);v3.fromArray(pos,3*b).sub(u3);w3.fromArray(pos,3*c).sub(u3);v3.cross(w3);
    for(const k of [a,b,c]){norm[3*k]+=v3.x;norm[3*k+1]+=v3.y;norm[3*k+2]+=v3.z}
    idx.push(a,b,c)
  }
  function bake(parent){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.normalizeNormals();
    g.setIndex(idx);pos=[];tint=[];norm=[];idx=[];
    const m=new T.Mesh(g,mat);parent.add(m);return m
  }
  // A smooth sheet. Closed sheets wrap around in the first direction.
  function sheet(cols,rows,at,tone,closed=true){
    if(lite){if(cols>12)cols>>=1;if(rows>8)rows>>=1}
    const w=cols+!closed,id=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<w;i++){const p=at(i/cols,j/rows);id.push(vert(p,tone.isColor?tone:tone(i/cols,j/rows,p)))}
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=id[j*w+i],b=id[j*w+(i+1)%w],c=id[(j+1)*w+(i+1)%w],d=id[(j+1)*w+i];tri(a,b,c);tri(a,c,d)
    }
  }
  function tube(path,r,tone,sides=6){
    const n=path.length-1,axis=V(),x=V(),y=V();
    sheet(sides,n,(u,v)=>{
      const k=Math.round(v*n);axis.copy(path[min(n,k+1)]).sub(path[max(0,k-1)]).normalize();
      x.set(0,1,0);if(abs(axis.y)>.9)x.set(1,0,0);x.cross(axis).normalize();y.crossVectors(axis,x);
      return path[k].clone().addScaledVector(x,(r.call?r(v):r)*cos(TAU*u)).addScaledVector(y,(r.call?r(v):r)*sin(TAU*u))
    },tone)
  }
  // A flat hair that tapers to its tip and faces along out(point).
  function strand(path,width,tone,out){
    const n=path.length-1,side=V();let l,r;
    path.forEach((p,k)=>{
      const o=out(p,k/n),c=tone.isColor?tone:tone(k/n);
      if(k===n){idx.push(l,r,vert(p,c,o));return}
      side.copy(path[k+1]).sub(path[max(0,k-1)]).cross(o).setLength(width*thick*(1-(k/n)**3)/2);
      const a=vert(p.clone().sub(side),c,o),b=vert(p.clone().add(side),c,o);
      if(k)idx.push(l,r,b,l,b,a);l=a;r=b
    })
  }
  const spline=(q,n)=>new T.CatmullRomCurve3(q.map(p=>p.isVector3?p:V(...p)),false,'centripetal').getPoints(n);

  function head(parent){
    const read=s=>new Int16Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),raw=read(FACES.points[index-3]),list=read(FACES.tris);
    const P=[],F=[];
    for(let i=0;i<raw.length;i+=3)P.push(V(raw[i]/1e4,raw[i+1]/1e4,raw[i+2]/1e4));
    for(let i=0;i<list.length;i+=3)F.push([list[i],list[i+1],list[i+2]]);
    const at=(q,t)=>{const x=sat(t)*(q.length-1),k=min(q.length-2,x|0);return P[q[k]].clone().lerp(P[q[k+1]],x-k)};

    // Skull: carry the outline of the face back over an ellipsoid.
    const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
      core=V(0,.127,.012),size=V(.122,[.15,.142,.148,.143,.146][index-3],.156);
    const polar=oval.map(i=>{const q=P[i].clone().sub(core).divide(size),l=q.length();return [acos(-q.z/l),atan2(q.y,q.x),l]});
    const over=(t,f,k)=>V(sin(t)*cos(f),sin(t)*sin(f),-cos(t)).multiplyScalar(k).multiply(size).add(core);
    let ring=oval;
    const back=(a,b,c)=>{const n=P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a]));F.push(n.dot(P[a].clone().sub(core))>0?[a,b,c]:[a,c,b])};
    for(let j=1;j<8;j++){
      const next=polar.map(([t,f,l])=>P.push(over(mix(t,PI,j/8),f,mix(l,1,ease(j/5))))-1);
      for(let i=0;i<36;i++){const k=(i+1)%36;back(ring[i],ring[k],next[k]);back(ring[i],next[k],next[i])}
      ring=next
    }
    const pole=P.push(over(PI,0,1))-1;for(let i=0;i<36;i++)back(ring[i],ring[(i+1)%36],pole);

    // Eyeballs sit behind the measured lids. The lids are then laid onto them.
    const eyes=[[1,[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
      [-1,[263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362]]].map(([d,upper,lower])=>{
      const a=P[upper[0]],b=P[upper[8]],top=P[upper[4]],low=P[lower[4]],ball=V(.0265,.0215,.0215),
        eye=V((a.x+b.x)/2,mix(low.y,top.y,.52),min(top.z,low.z)+.0215+.0005);
      const front=(x,y,lift=0)=>eye.z-ball.z*sqrt(max(.1,1-((x-eye.x)/ball.x)**2-((y-eye.y)/ball.y)**2))-lift;
      for(const i of new Set([...upper,...lower]))P[i].z=front(P[i].x,P[i].y,.0014);
      return {d,upper,lower,eye,front}
    });

    // One round of Phong tessellation rounds the measured mesh.
    const lipSet=new Set([61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146,76,62,184,183,74,42,73,41,72,38,11,12,302,268,303,271,304,272,408,407,306,292,77,96,90,89,180,179,85,86,16,15,315,316,404,403,320,319,307,325,
      78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191]);
    P.forEach((p,i)=>p.lip=+lipSet.has(i));
    const normals=()=>{const N=P.map(()=>V()),n=V(),m=V();for(const [a,b,c] of F){n.copy(P[b]).sub(P[a]).cross(m.copy(P[c]).sub(P[a]));N[a].add(n);N[b].add(n);N[c].add(n)}return N.map(q=>q.normalize())};
    let N=normals();
    const mids=new Map(),middle=(a,b)=>{
      const key=min(a,b)*4096+max(a,b);if(mids.has(key))return mids.get(key);
      const m=P[a].clone().add(P[b]).multiplyScalar(.5),q=m.clone();
      for(const k of [a,b])q.addScaledVector(N[k],.375*P[k].clone().sub(m).dot(N[k]));
      q.lip=(P[a].lip+P[b].lip)/2;mids.set(key,P.push(q)-1);return P.length-1
    };
    if(!lite){
      const fine=F.flatMap(([a,b,c])=>{const x=middle(a,b),y=middle(b,c),z=middle(c,a);return [[a,x,z],[x,b,y],[z,y,c],[x,y,z]]});
      F.length=0;F.push(...fine);N=normals()
    }

    // How hollow each point is, from its neighbours. Hollows darken, ridges catch light.
    const sum=P.map(()=>V()),links=P.map(()=>0),reach=P.map(()=>0);
    for(const f of F)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],l=P[a].distanceTo(P[b]);sum[a].add(P[b]);links[a]++;reach[a]+=l;sum[b].add(P[a]);links[b]++;reach[b]+=l}
    const hollow=P.map((p,i)=>sum[i].multiplyScalar(1/links[i]).sub(p).dot(N[i])/(reach[i]/links[i]));

    // Where hair grows. Angle 0 is the face, 90 degrees the ear.
    const angle=p=>atan2(abs(p.x),-p.z+.004)*180/PI;
    const cheekLine=index===5?[[0,.046],[24,.046],[34,.022],[48,.032],[62,.05],[72,.074],[80,.15],[110,.17]]:[[0,.046],[22,.046],[34,.016],[50,.024],[64,.044],[74,.08],[82,.15],[110,.15]];
    // Sixth guest: a full moustache and goatee, thin stubble along the jaw.
    const tache=p=>p.y>.012&&abs(p.x)<.06,goatee=p=>index!==6?1:mix(.42,1,tache(p)?1:exp(-((p.x/.052)**4+((p.y+.05)/.048)**4)));
    const beard=p=>{
      if(index===3)return 0;
      const a=angle(p),y=p.y-curve(a,cheekLine),bare=exp(-(((abs(p.x)-.027)/.011)**2+((p.y+.012)/.007)**2));
      return goatee(p)*ease(sat(.5-y/.016))*(1-ease((a-80)/8))*(1-p.lip)*(1-.85*bare)*ease((p.y+(p.z>-.05?.05:.2))/.02+1)*(p.y>.04&&abs(p.x)<.02&&index!==6?.6:1)*(index===6&&tache(p)?1-.7*ease((abs(p.x)-.036)/.014):1)
    };
    const hairLine=index===7?[[0,.207],[20,.21],[38,.198],[50,.175],[60,.14],[70,.1],[80,.066],[90,.06],[97,.12],[108,.12],[120,.05],[180,-.03]]:index===5?[[0,.214],[20,.216],[38,.2],[52,.165],[66,.14],[80,.12],[92,.135],[104,.13],[118,.05],[180,-.03]]
      :index===3?[[0,.228],[25,.22],[45,.18],[62,.13],[80,.11],[100,.05],[180,-.04]]:[[0,.9],[72,.9],[84,.19],[100,.19],[180,.19]];
    const scalp=index===4?p=>{const a=angle(p);return .42*ease((a-70)/16)*(1-ease((p.y-.13)/.09))*ease((p.y+.02)/.04)}
      :index===6?p=>{const a=angle(p),b=a-max(0,p.y-.17)*60;return .92*ease((b-60)/12)*ease((p.y-.03)/.04)*(1-.6*ease((p.y-.215)/.04)*(1-ease((a-120)/40)))}
      :p=>ease(.5+(p.y-curve(angle(p),hairLine))/.02);

    const wash=[[205,.03,flush,.5],[425,.03,flush,.5],[4,.02,flush,.35],[199,.02,flush,.16],[9,.03,white,.05],
      ...[229,449,230,450].map(i=>[i,.012,shade,.16]),...[29,259,27,257].map(i=>[i,.011,shade,index===3?.32:.22])];
    const hairShade=blend(skin,C(who.hair),[.6,.6,.88,.88,.62][index-3]);
    const tones=P.map((p,i)=>{
      const c=skin.clone(),h=hollow[i];
      for(const [k,r,q,s] of wash)c.lerp(q,s*exp(-(p.distanceToSquared(P[k])/(r*r))));
      c.lerp(shade,sat(h*1.5)*.75);c.lerp(white,sat(-h)*.12);
      if(p.lip)c.lerp(p.y<P[14].y?blend(lip,white,.08*exp(-((p.x/.02)**2))):blend(lip,shade,.2),p.lip*.78);
      c.lerp(hairShade,beard(p)*(index===5?.95:.8));
      if(scalp(p)>.01)c.lerp(index===4?blend(skin,C(0x6d5a55),.75):C(who.hair),scalp(p));
      return c
    });
    const id=P.map((p,i)=>vert(p,tones[i]));
    for(const [a,b,c] of F)tri(id[a],id[b],id[c]);

    // Mouth: a dark inside, and teeth for a smile
    const rim=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95].map(i=>P[i]),
      inside=vert(V(0,P[13].y*.6+P[14].y*.4,P[13].z+.016),C(0x4a1c1a)),edge=rim.map(p=>vert(p.clone().add(V(0,0,.004)),C(0x6a2b26)));
    edge.forEach((e,i)=>tri(e,inside,edge[(i+1)%20]));
    if(index===4){
      const enamel=C(0xebe0cf),gap=C(0xb79f8c);
      sheet(48,4,(u,v)=>{
        const x=mix(-.041,.041,u),lift=curve(abs(x),[[0,0],[.02,.0008],[.035,.004],[.043,.0075]]),q=(u*8)%1;
        return V(x,mix(P[13].y+.004,P[13].y-.0125+.0012*abs(sin(4*TAU*u)),v)+lift,P[13].z+.0045+x*x*9-.0012*sin(PI*q)*(1-.4*v))
      },(u,v)=>{const q=(u*8)%1;return blend(enamel,gap,max(q<.08||q>.92?.75:0,abs(u-.5)*.8-.1))},false)
    }

    // Ears
    const shell=[[0,.04],[.011,.053],[.026,.057],[.041,.05],[.049,.034],[.049,.014],[.042,-.006],[.03,-.022],[.021,-.038],[.008,-.045],[-.002,-.035],[.001,-.012],[.003,.014]],
      folds=[[.88,-.014],[1.02,.002],[1,.0095],[.89,.0115],[.78,.006],[.62,-.004],[.34,-.0095],[0,-.0105]];
    for(const d of [1,-1])sheet(26,7,(u,v)=>{
      const q=u*13,i=q|0,f=q-i,[s,t]=[0,1].map(c=>mix(shell[i%13][c],shell[(i+1)%13][c],f)),[k,h]=folds[Math.round(v*7)];
      return V(d*(.1155+(h+(.012+s*k)*.36)*who.ear),.083+t*k*who.ear*.86,.004+(.014+(s-.014)*k)*who.ear*.95)
    },(u,v)=>blend(blend(skin,flush,.45),shade,[.1,0,0,.08,.35,.7,.95,1][Math.round(v*7)]));

    // Eyes: pupil, iris, white. A shadow falls from the upper lid.
    for(const {d,upper,lower,eye,front} of eyes){
      const rings=[0,.0043,.0047,.0075,.0101,.0112,.0121,.0165,.0208],lidY=x=>curve(d*x,[...upper].reverse().map(i=>[d*P[i].x,P[i].y]).sort((a,b)=>a[0]-b[0]));
      const [light,dark]=who.iris.map(C),pupil=C(0x0d0807),ball=C(0xf3ebe4),wet=C(0xd9a59a);
      sheet(28,8,(u,v)=>{
        const r=rings[Math.round(v*8)],wide=mix(1,1.24,sat((r-.0121)/.008)),x=eye.x+r*wide*cos(TAU*u),y=eye.y+r*sin(TAU*u);return V(x,y,front(x,y))
      },(u,v,p)=>{
        const k=Math.round(v*8),spoke=.5+.5*sin(28*TAU*u*.36+index);
        const c=k<2?pupil.clone():k===2?dark.clone():k===3?blend(light,dark,.15+.3*spoke):k===4?blend(light,dark,.5+.3*spoke):k===5?blend(dark,pupil,.45):blend(ball,wet,sat((abs(p.x-eye.x)-.0155)/.009)*.7);
        return c.multiplyScalar(mix(1,.5,ease((p.y-lidY(p.x)+.0075)/.0085)))
      });
      for(const [x,y,r] of [[-.0034,.0036,.0024],[.0036,-.0032,.0011]]){
        const m=vert(V(eye.x+x,eye.y+y,front(eye.x+x,eye.y+y,.0009)),white,V(0,.3,-1));let last;
        for(let i=0;i<=8;i++){const e=vert(V(eye.x+x+r*cos(TAU*i/8),eye.y+y+r*sin(TAU*i/8),front(eye.x+x,eye.y+y,.0009)),white,V(0,.3,-1));if(i)idx.push(m,last,e);last=e}
      }
      // Lash line, lashes and the fold above
      const line=C(0x24140f),out=V(0,.2,-1).normalize(),heavy=index===3?1:.55;
      sheet(16,1,(u,v)=>{const p=at(upper,u);return V(p.x+d*.003*v*(1-u)**4*heavy,p.y+(.0008+.0027*heavy*sin(PI*min(1,u*.8+.16)))*v-.0006,p.z-.0009)},line,false);
      sheet(16,1,(u,v)=>{const p=at(lower,u);return V(p.x,p.y-.0011*v,p.z-.0005)},blend(shade,line,index===3?.45:.25),false);
      for(let i=0;i<(index===3?26:18);i++){
        const u=(i+.5)/(index===3?26:18),p=at(upper,u),side=p.x-eye.x,l=who.lash*(.6+.55*sin(PI*(1-u)**.7))*rand(.85,1.15);
        strand([p.clone().add(V(0,.0004,-.0008)),p.clone().add(V(side*.16,l*.3,-l*.62)),p.clone().add(V(side*.36,l*.85,-l*.86))],index===3?.0014:.001,line,()=>out)
      }
    }

    // Brows follow the measured arches: a soft shadow, then hair by hair.
    for(const [low,high] of [[[46,53,52,65,55],[70,63,105,66,107]],[[276,283,282,295,285],[300,293,334,296,336]]]){
      const span=t=>who.browWidth*(.3+.62*sin(PI*min(1,t*.66+.12))),spot=(t,s,lift)=>{const p=at(low,t).lerp(at(high,t),mix(.55,s,span(t))-[.14,.12,.42,.2,.2][index-3]),n=V(p.x*3,.3,-1).normalize();if(index===5&&p.x<0)p.y+=.0055*sin(PI*min(1,t*.9+.05));return [p.addScaledVector(n,lift),n]};
      sheet(14,2,(u,v)=>spot(mix(.04,.95,u),mix(.12,.88,v),.0012+.0008*(v===.5))[0],(u,v)=>blend(skin,C(who.brow),v===.5?.8:.42),false);
      for(let i=0;i<260*few;i++){
        const t=rnd()**.9,s=rnd(),[p,n]=spot(t,s,.0014),l=rand(.009,.016)*(1-.2*t),
          flow=spot(t-.12,.5,0)[0].sub(spot(t+.12,.5,0)[0]).normalize().add(V(0,1.1*ease((t-.6)/.4)+.5*(.5-s),-.1)).normalize();
        strand([p,p.clone().addScaledVector(flow,l*.5).addScaledVector(n,.0016),p.clone().addScaledVector(flow,l).addScaledVector(n,.0004)],rand(.0009,.0017),vary(C(who.brow),.22),()=>n)
      }
    }

    // Scatter short hairs over the skin, weighted by a growth map.
    function grow(count,growth,hair){
      const total=[],rich=P.map(growth);let sum=0;
      for(const [a,b,c] of F){sum+=(rich[a]+rich[b]+rich[c])*u3.copy(P[b]).sub(P[a]).cross(v3.copy(P[c]).sub(P[a])).length();total.push(sum)}
      for(let i=0;i<count*few;i++){
        const x=rnd()*sum;let l=0,r=total.length-1;while(l<r){const m=l+r>>1;total[m]<x?l=m+1:r=m}
        const [a,b,c]=F[l];let s=rnd(),t=rnd();if(s+t>1){s=1-s;t=1-t}
        const w=(q,i)=>q[a][i]*(1-s-t)+q[b][i]*s+q[c][i]*t,p=V(w(P,'x'),w(P,'y'),w(P,'z'));p.lip=0;
        hair(p,V(w(N,'x'),w(N,'y'),w(N,'z')).normalize())
      }
    }
    if(index!==3){
      const full=index===5,trim=index===6,coat=[C(who.hair),C(who.lock),C(full?0x5a3b29:who.tip)];
      grow(full?4000:trim?8200:index===7?8000:5200,p=>beard(p)**(full?1.2:1.5)*(tache(p)?[1,2.6,index===6&&abs(p.x)<.036?6.5:3,2.4][index-4]:1),(p,n)=>{
        const g=beard(p),chin=exp(-((p.x/.04)**2+((p.y+.05)/.04)**2)),tash=tache(p);
        const l=(full?rand(.011,.018)*(tash?.95:mix(.5+.5*sat((.035-p.y)/.08),1.35,chin)):trim?mix(.0038,rand(.009,.014),ease((g-.4)*2.5)):rand(.0034,.0058))*mix(.45,1,g);
        const flow=tash?V(Math.sign(p.x)*(.3+abs(p.x)*18),-1,-.1):V(p.x*2.2,-1,-.3);
        flow.addScaledVector(n,-flow.dot(n)).normalize();
        const a=p.clone().addScaledVector(n,-.001),tip=p.clone().addScaledVector(flow,l).addScaledVector(n,l*(full?.42:.2));
        tip.x+=rand(-.12,.12)*l;
        strand(full?[a,p.clone().addScaledVector(flow,l*.5).addScaledVector(n,l*.4),tip]:[a,tip],(full?rand(.0015,.0029):trim?rand(.0011,.0021):rand(.0009,.0015))*mix(.6,1,g),
          blend(hairShade,vary(coat[rnd()<(full?.1+.35*chin:.3)?2:rnd()<.5?1:0],.15),mix(.45,1,g)),()=>n)
      })
    }
    ({3:longHair,4:glasses,5:quiff,6:buzz,7:quiff})[index]();
    bake(parent);
    if(index!==3)return;
    // The queen's crown: five points, pearls on the tips, stones around the band.
    const gold=C(0xffc648),deep=C(0x9a6114),peak=u=>abs(cos(2.5*TAU*u))**1.4,at3=(u,v,lift=0)=>{
      const a=TAU*u,r=.088+.017*v+lift;return V(r*sin(a),mix(.252,.292+.07*peak(u)*(.8+.2*cos(a)),v),.004-r*1.12*cos(a))};
    sheet(80,3,(u,v)=>at3(u,v),(u,v)=>blend(gold,deep,.12+.5*(1-peak(u))*v));
    sheet(60,3,(u,v)=>at3(u,0,.004+.004*sin(PI*v)).add(V(0,.018*v,0)),(u,v)=>v%1?gold:deep);
    for(let i=0;i<5;i++)for(const [u,v,s,c] of [[i/5,1,.0085,0xfff8ee],[i/5,.32,.0075,0xe0486e],[(i+.5)/5,.28,.0055,0x7fd8ff]]){
      const q=at3(u,v,v===1?0:.006);sheet(8,5,(a,b)=>V(s*sin(PI*b)*sin(TAU*a),s*cos(PI*b)*(v===1?1:1.35),s*sin(PI*b)*cos(TAU*a)).add(q),C(c))
    }
    return bake(parent);

    // Hair is combed in clumps: strands leave the scalp together, wave together and gather towards one tip.
    function clump(path,{count,spread,gather=.7,width,tone,steps=9,wave=0,from=0,turn=8,phase=rand(0,TAU),out,ragged=.18}){
      const line=new T.CatmullRomCurve3(path.map(p=>p.isVector3?p:V(...p)),false,'centripetal'),hub=out(line.points[0]);
      if(lite)steps=steps>>1;
      for(let i=0;i<count*few;i++){
        const off=V(rand(-1,1),rand(-.6,.6),rand(-1,1)).multiplyScalar(spread),jitter=V(rand(-.4,.4),rand(-.3,.3),rand(-.4,.4)),light=rand(-.17,.17),own=phase+rand(-.4,.4),long=1-ragged*rnd()**2;
        off.addScaledVector(hub,-.6*off.dot(hub));
        const swing=u=>wave*ease((u-from)/(1-from)*1.6);
        const q=Array.from({length:steps+1},(_,k)=>{
          const u=k/steps*long,p=line.getPoint(u),n=out(p);
          return p.addScaledVector(off,1-gather*u*u).addScaledVector(n,swing(u)*sin(own+turn*u)).add(V(-n.z,0,n.x).multiplyScalar(.7*swing(u)*cos(own*1.3+turn*.8*u)))
        });
        // Crests face the sky and catch light, troughs fall into shade.
        strand(q,width*rand(.7,1.25),u=>tone(u).multiplyScalar(1+light),(p,k)=>{const u=k*long;return out(p).add(jitter).add(V(0,2.2*swing(u)*turn*cos(own+turn*u),0)).normalize()})
      }
    }
    function crown(x,z){return core.y+size.y*sqrt(max(0,1-(x/size.x)**2-((z-core.z)/size.z)**2))}

    // Centre parting, waves over the right shoulder, the left side tucked behind an ear with a pearl.
    function longHair(){
      const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>V(p.x*1.2,max(0,p.y-.14)*1.5+.02,p.z*.9).normalize();
      const front=[[.005,.268,-.088],[.042,.262,-.106],[.078,.228,-.111],[.103,.176,-.096],[.124,.1,-.078],[.14,.025,-.068],[.153,-.055,-.076],[.162,-.135,-.1],[.15,-.215,-.13],[.13,-.29,-.145]],
        tucked=[[.005,.268,-.088],[.042,.262,-.106],[.078,.228,-.109],[.106,.176,-.086],[.129,.112,-.034],[.146,.045,.026],[.155,-.03,.05],[.165,-.1,.054],[.162,-.17,.05],[.146,-.24,.06]],
        middle=[[.004,.284,-.02],[.055,.276,-.02],[.104,.238,-.01],[.139,.175,.004],[.156,.1,.016],[.167,.02,.022],[.176,-.06,.02],[.182,-.13,.012],[.17,-.2,.01],[.15,-.27,.02]],
        rear=[[.003,.276,.06],[.045,.274,.09],[.09,.242,.118],[.118,.18,.135],[.13,.1,.144],[.135,.02,.145],[.136,-.06,.144],[.135,-.13,.146],[.128,-.2,.15],[.115,-.27,.154]],
        nape=[[0,.276,.07],[.008,.266,.12],[.022,.217,.16],[.034,.14,.177],[.042,.06,.177],[.048,-.02,.17],[.052,-.09,.164],[.053,-.16,.164],[.052,-.22,.167],[.05,-.28,.17]];
      const lines=[front,middle,rear,nape];
      // A dark underlayer closes the gaps behind the neck.
      sheet(90,6,(u,v)=>{const a=mix(1.92,TAU-1.92,u),r=.121+.014*v;return V(r*sin(a),mix(.17,-.24+.05*abs(sin(9*u)),v),-r*cos(a)*1.12+.012)},(u,v)=>blend(root,mid,.5*ridge(41*u+2*v)*rand(.5,1)),false);
      for(const d of [1,-1])for(let layer=0;layer<3;layer++)for(let i=0;i<15;i++){
        const r=(i+.5*(layer%2))/14.5*3,k=min(2,r|0),f=r-k,set=d<0?[tucked,middle,rear,nape]:lines,lift=.004+.0105*layer,drift=rand(-.014,.014);
        const path=set[k].map((p,j)=>{
          const q=V(...p).lerp(V(...set[k+1][j]),f),n=out(q);q.x*=d;n.x*=d;
          return q.addScaledVector(n,lift*min(1,.25+j*.25)).add(V(drift*sat(j/6),j>6?rand(-.02,.02):0,drift*.6*sat(j/6)))
        });
        clump(path,{count:[6,7,9][layer],spread:.0122,gather:.62,width:[.0092,.0084,.0072][layer],steps:[11,14,17][layer],wave:.02,from:.26,turn:15,phase:1.1*layer+1.9*r+rand(-.45,.45),ragged:.28,out,
          tone:u=>u<.5?blend(root,mid,u*1.5+.1*layer):blend(mid,tip,(u-.5)*1.35+.07*layer)})
      }
      for(const d of [1,-1])sheet(12,8,(u,v)=>V(d*.127+.0082*sin(PI*v)*cos(TAU*u),.036+.0082*cos(PI*v),.004+.0082*sin(PI*v)*sin(TAU*u)),(u,v)=>blend(C(0xfffaf0),C(0xd9c6b8),v-.2))
    }

    // Wire frames, traced from the photo.
    function glasses(){
      const wire=C(0x3a2f2e),rimAt=[[.99,.55],[.93,.86],[.45,1],[-.1,1],[-.62,.92],[-.9,.6],[-1,.14],[-.9,-.4],[-.62,-.86],[-.14,-1],[.33,-.95],[.7,-.74],[.93,-.38],[1,.1]];
      const veil=[],alpha=[];
      for(const {d,eye} of eyes){
        const lens=(x,y)=>{const px=d*(.0535+.0425*x);return V(px,eye.y-.004+.034*y,-.1475+px*px*2.1)};
        const loop=new T.CatmullRomCurve3(rimAt.map(([x,y])=>lens(x,y)),true).getPoints(40);
        tube(loop,.00135,wire,6);
        const hinge=lens(1.02,.5);
        tube(spline([hinge,[d*.1085,hinge.y+.001,-.1],[d*.1235,.139,-.045],[d*.129,.134,.012],[d*.129,.106,.04],[d*.126,.08,.048]],14),.0016,wire,6);
        tube([lens(-.86,-.12),lens(-.98,-.18).add(V(0,-.002,.006)),lens(-1.02,-.36).add(V(0,-.003,.012))],.0018,C(0xc9a08c),6);
        for(let i=0;i<40;i++)for(const p of [lens(0,0),loop[i],loop[i+1]]){veil.push(p.x,p.y,p.z);alpha.push(.78,.76,1,p.y>eye.y+.012?.2:.045)}
      }
      const bridge=[1,.5,0,-.5,-1].map(x=>V(x*.012,eyes[0].eye.y+.013+.0035*(1-x*x),-.1475-.004*(1-x*x)));
      tube(bridge,.0016,wire,6);
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(veil,3));g.setAttribute('color',new T.Float32BufferAttribute(alpha,4));
      parent.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})))
    }

    // Cropped sides under a bare crown
    function buzz(){
      const root=C(who.hair),mid=C(who.lock);
      grow(5200,p=>scalp(p)**1.2,(p,n)=>{
        const l=rand(.005,.009),flow=V(p.x*.6,-1,.9);flow.addScaledVector(n,-flow.dot(n)).normalize();
        strand([p.clone().addScaledVector(n,-.001),p.clone().addScaledVector(flow,l).addScaledVector(n,l*.4)],rand(.0012,.002),vary(blend(root,mid,rnd()),.15),()=>n)
      })
    }

    // Thick waves swept up from the left and over to the right, short at the sides.
    function quiff(){
      const root=C(who.hair),mid=C(who.lock),tip=C(who.tip),out=p=>p.clone().sub(core).add(V(0,.03,0)).normalize(),sleek=index===7;
      grow(sleek?3000:1900,p=>scalp(p)*(1-.8*ease((p.y-.225)/.03))*ease((angle(p)-46)/16),(p,n)=>{
        const l=sleek?rand(.012,.02):rand(.022,.036),flow=V(p.x*1.2,-1,1.05);flow.addScaledVector(n,-flow.dot(n)).normalize();
        strand([p.clone().addScaledVector(n,-.001),p.clone().addScaledVector(flow,l*.45).addScaledVector(n,l*.46),p.clone().addScaledVector(flow,l).addScaledVector(n,l*.42)],sleek?rand(.002,.0036):rand(.003,.005),vary(blend(root,mid,rnd()*.7),.15),()=>n)
      });
      if(sleek){
        // Smooth lengths rise off the forehead, roll over and lie back to one side.
        for(let row=0;row<10;row++)for(let i=0;i<13;i++){
          const t=row/9,x=mix(-.1,.098,(i+.5*(row%2))/12.5)*(1-.12*t),z=mix(-.116+abs(x)*.42,.1,t),h=mix(.064,.02,t**.8)*(1-.35*(x/.1)**2)*(x>0?1.08:.88)*rand(.92,1.08),far=mix(.074,.045,t);
          const path=[0,.12,.3,.55,.8,1].map((k,j)=>{
            const q=max(-.112,min(.112,x+far*k)),w=z+mix(.085,.07,t)*k-.012*(1-t)*sin(PI*min(1,k*2.2));
            return V(q+max(0,x+far*k-.112)*.35,crown(q*.97,min(.13,w+.01))+h*[-.06,.62,1,.92,.55,.16][j]-max(0,x+far*k-.1)*.5,w)
          });
          clump(path,{count:10,spread:.0105,gather:.35,width:.0056,steps:6,wave:.0012,from:.2,ragged:.12,out,tone:u=>blend(blend(root,mid,.15+.75*sin(PI*u)),tip,.55*exp(-(((u-.42)/.16)**2)))})
        }
        return
      }
      for(let row=0;row<9;row++)for(let i=0;i<12;i++){
        const t=row/8,x=mix(-.104,.104,(i+.5*(row%2))/11.5)*(1-.16*t),z=mix(-.112+abs(x)*.52,.11,t),p=V(x,crown(x,z)-.004,z),n=out(p),edge=sat((x+.02)/.1);
        const h=mix(.072,.034,t)*(1-.78*(x/.11)**2)*rand(.86,1.14),sweep=mix(.05,.026,t)*rand(.8,1.2)*(1-.55*edge),back=mix(.055,.06,t);
        clump([p,p.clone().addScaledVector(n,h*.55).add(V(-.006,0,-.014*(1-t))),p.clone().addScaledVector(n,h).add(V(sweep*.4,0,back*.25)),p.clone().addScaledVector(n,h*.96).add(V(sweep,-.002,back*.75)),p.clone().addScaledVector(n,h*.6).add(V(sweep*1.35,-.012,back*1.3))],
          {count:9,spread:.0125,gather:.7,width:.0066,steps:6,wave:.008,from:.1,out,tone:u=>blend(blend(root,mid,.2+u*.8),tip,(u-.45)*.65)})
      }
    }
  }
  // Clothes from the photos: a white tee, a loose taupe tee, a dark button-up shirt,
  // a striped knit under a hooded jacket, a work jacket over a black tee.
  const wear=[
    {cloth:0xd9d2c8,fold:0x8f8583,light:0xf0ebe3,neck:.063,arm:.8,guard:0x6d2f42,band:0xe3b56c,pants:0x6e3044,plate:0xd8c9b8,boot:0x43202b,loose:.35,
      rows:[[.02,.186,.138],[.1,.192,.146],[.18,.192,.146],[.28,.203,.15],[.37,.216,.172],[.45,.224,.166],[.52,.229,.146],[.57,.212,.133],[.61,.166,.12],[.64,.126,.108],[.655,.112,.1]],dip:.062},
    {cloth:0xb79a86,fold:0x7d6355,light:0xd2b7a2,neck:.077,arm:1,guard:0xe9dfcd,band:0xc78d1c,pants:0x4a4038,plate:0x7d6047,boot:0x382b23,loose:1,
      rows:[[-.075,.27,.216],[0,.25,.2],[.09,.238,.188],[.17,.24,.187],[.27,.236,.176],[.37,.248,.176],[.46,.262,.172],[.53,.268,.16],[.575,.252,.147],[.61,.2,.132],[.64,.142,.116],[.66,.114,.104]],dip:.04},
    {cloth:0x4a4136,fold:0x231e18,light:0x685c4c,neck:.084,arm:1.1,guard:0x3b261b,band:0xb98a4e,pants:0x35362b,plate:0x5b6141,boot:0x2b221b,loose:.6,
      rows:[[.02,.206,.156],[.09,.222,.172],[.17,.232,.18],[.27,.238,.178],[.37,.252,.182],[.46,.266,.178],[.53,.27,.163],[.575,.256,.15],[.61,.206,.134],[.64,.146,.118],[.66,.118,.106]],dip:0},
    {cloth:0x3f3c42,fold:0x1b1a1f,light:0x65616a,neck:.084,arm:1.1,guard:0x33241c,band:0xc98a4a,pants:0x2f3850,plate:0xc25a26,boot:0x25232a,loose:.7,
      lining:0x8b8379,knit:[[.6,0x2b3c5c],[.38,0xd9591f],[.22,0xaebfc9],[-1,0x2b3c5c]],
      rows:[[.02,.206,.158],[.09,.222,.174],[.17,.232,.182],[.27,.238,.18],[.37,.25,.182],[.46,.262,.178],[.53,.266,.163],[.575,.252,.15],[.61,.204,.136],[.64,.146,.12],[.665,.116,.107]],dip:.012},
    {cloth:0x2c3a4c,fold:0x111924,light:0x4d6076,neck:.083,arm:1.08,guard:0x2c2019,band:0xcaa257,pants:0x23262e,plate:0x3d5670,boot:0x1e1c20,loose:.55,
      lining:0x1c2634,knit:[[-1,0x17161a]],
      rows:[[.02,.204,.154],[.09,.218,.168],[.17,.228,.175],[.27,.236,.176],[.37,.25,.181],[.46,.263,.177],[.53,.267,.162],[.575,.253,.149],[.61,.204,.134],[.64,.144,.118],[.66,.116,.106]],dip:.018}
  ][index-3];
  const cloth=C(wear.cloth),crease=C(wear.fold),sheen=C(wear.light);
  // Fabric gathers in ridges with a lit crest and a dark valley.
  const ridge=x=>(1-abs(sin(x)))**1.6,fabric=f=>f<.5?blend(crease,cloth,f*2):blend(cloth,sheen,f*2-1);
  function torso(parent){
    const {rows,dip,loose}=wear,shirt=index===5,brass2=C(wear.band);
    const fold=(a,y)=>{
      const s=abs(atan2(sin(a),cos(a))),side=exp(-(((s-1.5)/.62)**2));
      return .009*ridge(6.5*a+.7*sin(9*y))*exp(-(((y-.115)/.065)**2))+.0075*ridge(11*y+2.6*abs(s-1.5)+index)*side*exp(-(((y-.38)/.15)**2))
        +.011*loose*ridge(2.5*a+1.4*sin(3.4*y)+index)*sat((.56-y)/.16)*sat(y/.12)+.004*ridge(5*a-13*y)*sat((y-.42)/.08)*sat((.62-y)/.05)
    };
    const skinAt=(a,y,lift=0)=>{
      const w=curve(y,rows.map(r=>[r[0],r[1]])),z=curve(y,rows.map(r=>[r[0],r[2]])),q=2/2.35,x=sin(a),c=cos(a);
      return V(Math.sign(x)*abs(x)**q*(w+lift),y-dip*ease((y-.5)/.15)*max(0,c)**2,-Math.sign(c)*abs(c)**q*(z*(c<0?.96:1)+lift))
    };
    const shade2=(a,y)=>fabric(.42+fold(a,y)*46-(index===4?.25*(y<-.066):.3*sat((.13-y)/.06)));
    // The shirt opens in a V. Tees close at a ribbed collar.
    const knit=(f,y)=>{const c=C(wear.knit.find(k=>y>k[0])[1]);return c.multiplyScalar(.55+f*.8+.1*(Math.round(y*150)%2))};
    const gap=y=>shirt?.62*ease((y-.45)/.2)+.012:0,top=rows.at(-1)[0];
    sheet(76,34,(u,v)=>{const y=mix(rows[0][0],top,v**.92),g=gap(y),a=mix(g,TAU-g,u);return skinAt(a,y,fold(a,y))},(u,v)=>{const y=mix(rows[0][0],top,v**.92),g=gap(y),a=mix(g,TAU-g,u);return jacket?knit(.42+fold(a,y)*30,y):shade2(a,y)},!shirt);
    // Neck, collarbones and the hollow between them
    const N=wear.neck,neck=[[.3,.18,.12,0],[.42,.17,.115,0],[.55,.17,.112,0],[.6,.142,.104,.004],[.635,.104,.092,.01],[.665,N*1.12,N*1.08,.014],[.71,N,N,.018],[.77,N*.98,N,.022],[.83,N*1.04,N*1.08,.022]];
    sheet(36,30,(u,v)=>{
      const y=mix(.3,.83,v),a=TAU*u,s=abs(atan2(sin(a),cos(a))),k=i=>curve(y,neck.map(r=>[r[0],r[i]]));
      const cord=.0055*exp(-(((s-mix(.16,1.25,sat((y-.63)/.17)))/.17)**2))*sat((y-.61)/.03),bone=.006*exp(-(((y-.607-.022*sat(s/1.2))/.009)**2))*exp(-(((s-.75)/.55)**2)),apple=index>3?.0045*exp(-((s/.17)**2)-(((y-.725)/.018)**2)):0;
      return V((k(1)+cord+bone)*sin(a),y,k(3)-(k(2)+cord+bone+apple)*cos(a))
    },(u,v)=>{
      const y=mix(.3,.83,v),a=TAU*u,s=abs(atan2(sin(a),cos(a))),notch=exp(-((s/.16)**2)-(((y-.628)/.016)**2)),under=ease((y-.7)/.07)*.5,groove=exp(-(((s-mix(.4,1.55,sat((y-.63)/.17)))/.15)**2))*.16*sat((y-.62)/.03);
      const c=blend(blend(skin,flush,.12),shade,notch*.35+under+groove);
      return index===4?c.lerp(C(0x6d5a55),.4*ease((y-.7)/.06)*max(0,cos(a))):index===5?c.lerp(C(who.hair),.6*ease((y-.735)/.04)*max(0,cos(a))**.5):c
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
        sheet(10,3,(u,v)=>{const r=[.0088,.0088,.0062,0][Math.round(v*3)];return p.clone().add(V(r*sin(TAU*u),r*cos(TAU*u),[.003,-.0025,-.0018,-.0014][Math.round(v*3)]))},(u,v)=>C([0x8d8072,0xe6dccb,0xb9ab98,0x6b5d50][Math.round(v*3)]))
      }
    }else if(jacket)tube(Array.from({length:49},(_,i)=>{const a=TAU*i/48;return skinAt(a,top,.001)}),v=>.0085,(u,v)=>knit(.35+.35*(Math.round(v*48)%2),top),7);
    else tube(Array.from({length:49},(_,i)=>{const a=TAU*i/48;return skinAt(a,top,.001).add(V(0,.001,0))}),v=>.0058,(u,v)=>fabric(.42+.2*(Math.round(v*48)%2)),7);
    if(jacket){
      // An open jacket: shell, zip edges and either a slumped hood or a folded collar.
      const hood=index===6,part=y=>mix(.3,.85,ease((y-.12)/.5)),lining=C(wear.lining),low=.0,high=.638,lift=y=>.017+.012*ease((.2-y)/.2);
      const shell=(a,y,k=0)=>skinAt(a,y,lift(y)+fold(a,y)*.8+k);
      sheet(84,30,(u,v)=>{const y=mix(low,high,v),g=part(y);return shell(mix(g,TAU-g,u),y)},(u,v)=>{const y=mix(low,high,v),g=part(y);return shade2(mix(g,TAU-g,u),y)},false);
      sheet(60,2,(u,v)=>{const g=part(low);return shell(mix(g,TAU-g,u),low+[-.012,.01,.034][Math.round(v*2)],.006)},(u,v)=>fabric([.1,.7,.25][Math.round(v*2)]),false);
      for(const d of [1,-1]){
        // Lapel turned out over the shell, then the metal zip along the edge
        const at=(v,s)=>{const y=mix(.03,high,v),wide=(hood?.05+.2*ease((v-.45)/.5):.04)*s;return skinAt(d*(part(y)+wide),y,lift(y)+.004+.008*sin(PI*s))};
        sheet(5,22,(u,v)=>at(v,u),(u,v)=>hood&&v>.42?blend(lining,crease,u===0?.5:.3*ridge(30*v+6*u)):fabric(u===0?.15:.62),false);
        tube(Array.from({length:22},(_,i)=>at(i/21,0).add(V(0,0,-.002))),.0042,(u,v)=>hood?C(0x232026):blend(brass2,crease,.5*(Math.round(v*21)%2)),5);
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
      },(u,v)=>fabric([.1,.2,.55,.95,.68,.55,.2][Math.round(v*6)]),false)
    }
    // Harness for the quiver or the twin sheaths: a straight line over the cloth, from shoulder to waist
    const strap=(x0,x1,back,w)=>{
      const peak=curve(-abs(x0),rows.slice(-5).map(r=>[-r[1],r[0]])),lean=V(peak-.11,x1-x0,0).normalize();
      sheet(4,34,(u,v)=>{
        const y=mix(peak,.11,v),x=mix(x0,x1,v),half=curve(y,rows.map(r=>[r[0],r[1]])),a=Math.asin(max(-1,min(1,Math.sign(x)*(abs(x)/half)**1.175)));
        return skinAt(back?PI-a:a,y,(jacket?.036+.012*ease((.2-y)/.2):.0135)+.003*sin(PI*u)).addScaledVector(lean,(u-.5)*w)
      },(u,v)=>blend(C(0x5b3a28),C(0x2b1912),u===0||u===1?.95:.3*ridge(40*v)),false)
    };
    for(const back of [false,true]){strap(.165,-.185,back,twin?.034:.046);if(twin)strap(-.165,.185,back,.034)}
    const b=skinAt(-.02,.352,jacket?.044:.021),brass=C(wear.band);
    sheet(4,2,(u,v)=>{const a=TAU*(u+.125),r=[.036,.036,.022][Math.round(v*2)];return b.clone().add(V(r*sin(a)*.9,r*cos(a),[.006,-.004,-.002][Math.round(v*2)]))},(u,v)=>blend(brass,crease,v===1?.6:0));
    return bake(parent)
  }
  // Bare arms with real hands. Fingers wrap a grip along the local x axis, thumb towards the blade.
  function limb(upper,fore,hand,d){
    const m=wear.arm,shirt=index>4,flex=(rows,cols,parent,tone,wrinkle)=>{
      sheet(cols,rows.length*2,(u,v)=>{
        const y=rows[0][0]+(rows.at(-1)[0]-rows[0][0])*v,r=curve(-y,rows.map(q=>[-q[0],q[1]])),a=TAU*u,f=wrinkle?wrinkle(a,y):0;
        return V((r+f)*sin(a),y,(r*1.04+f)*cos(a))
      },tone)
    };
    const flesh=(u,v)=>blend(skin,shade,.1+.12*max(0,cos(TAU*u))+.1*(v>.9)),creases=(a,y)=>.0068*ridge(a+(shirt?21:15)*y+.9*sin(a-1)+index)*sat((.05-y)/.09)+.003*ridge(1.5*a-31*y)*sat((-.04-y)/.08),weave=(u,v,p)=>fabric(.36+creases(TAU*u,p.y)*70);
    if(!shirt)flex([[.05,.03],[.03,.06*m],[0,.071*m],[-.08,.068*m],[-.15,.067*m],[-.23,.058*m],[-.3,.051*m],[-.343,.052*m],[-.372,.034*m]],14,upper,flesh);
    const s=[.8,1.06,1,1,1][index-3],hem=[-.165,-.225,-.36,-.36,-.36][index-3];
    flex(shirt?[[.098,.004],[.09,.045],[.068,.072],[.03,.089],[-.02,.093],[-.1,.091],[-.2,.088],[-.29,.086],[-.345,.085],[-.375,.06]]
      :[[.096*s,.004],[.088*s,.044*s],[.066*s,.07*s],[.03,.086*s],[-.02,.091*s],[-.1,.095*s],[hem+.012,.103*s],[hem,.104*s]],26,upper,weave,creases);
    if(!shirt){sheet(20,2,(u,v)=>{const a=TAU*u,r=.104*s+[.0005,.004,-.006][Math.round(v*2)];return V(r*sin(a),hem+[.014,.002,.004][Math.round(v*2)],r*1.04*cos(a))},(u,v)=>fabric([.25,.75,.05][Math.round(v*2)]))}
    bake(upper);
    flex([[.034,.026],[.015,.047*m],[-.03,.055*m],[-.09,.057*m],[-.16,.05*m],[-.22,.042*m],[-.275,.037*m],[-.305,.037*m]],14,fore,flesh);
    if(shirt){
      flex([[.04,.05],[.01,.083],[-.05,.084],[-.085,.08]],22,fore,weave,creases);
      for(const y of [-.078,-.1])sheet(18,4,(u,v)=>{const a=TAU*u,r=.079+.011*sin(PI*v)+.002*ridge(3*a+30*y);return V(r*sin(a),y-.024*(v-.5),r*cos(a))},(u,v)=>fabric(.25+.6*sin(PI*v)))
    }
    // Forearm guard: laced leather, or linen wraps for the twin blades
    const hide=C(wear.guard),wrap=index===4,edge=C(wear.band),y0=-.125,y1=-.262;
    sheet(18,wrap?14:6,(u,v)=>{const a=TAU*u,y=mix(y0,y1,v),r=mix(.058,.043,v)*m+.0055+(wrap?.0028*abs(sin(PI*(7*v+u))):0);return V(r*sin(a),y,r*1.03*cos(a))},(u,v)=>wrap?blend(hide,C(0xa8987f),1-abs(sin(PI*(7*v+u)))):blend(hide,C(0x140c0a),.35*ridge(TAU*u*1.5)));
    for(const y of wrap?[y0]:[y0,-.19,y1])sheet(18,2,(u,v)=>{const a=TAU*u,r=mix(.058,.043,(y-y0)/(y1-y0))*m+[.004,.011,.004][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.017,r*1.03*cos(a))},(u,v)=>blend(edge,C(0x3a2413),v===.5?0:.5));
    bake(fore);
    // Hand: back of the palm, four curled fingers, thumb over the grip
    const k=[.88,1,1.08,1.05,1.05][index-3],h=(x,y,z)=>V(x*k,y*k,z*k*d);
    sheet(16,8,(u,v)=>{
      const a=TAU*u,y=mix(.066,-.03,v),w=mix(.036,.054,ease(v*1.25)),t=mix(.032,.02,v),c=mix(.004,.034,ease(v));return h(w*sin(a),y,c+t*cos(a)*(cos(a)<0?.8:1))
    },(u,v)=>blend(skin,v>.8?flush:shade,v>.8?.35:.12*abs(sin(TAU*u*2))));
    for(let i=0;i<4;i++){
      const x=.0395-.0262*i,len=[.97,1.04,1,.9][i],r=[.0142,.0148,.014,.0124][i];
      const bend=[-62,-32,-4,24,52,82,112,146].map(q=>{const a=q*PI/180,l=(.0365+.0035*exp(-(((q-2)/18)**2))+.002*exp(-(((q-78)/16)**2))-.006*sat((q-90)/55))*(q>0?len:1);return h(x+.002*(i-1.5)*sat(-q/50),-l*cos(a),-l*sin(a))});
      const path=spline(bend,14);
      tube(path,v=>k*r*(1+.1*exp(-(((v-.3)/.07)**2))+.07*exp(-(((v-.67)/.06)**2)))*(v>.93?.72:1),(u,v)=>blend(blend(skin,flush,.35*exp(-(((v-.3)/.09)**2))+(v>.85?.3:0)),shade,.4*exp(-(((v-.02)/.05)**2))+.12),8)
    }
    tube(spline([h(.03,.048,.012),h(.055,.03,-.002),h(.057,.008,-.022),h(.042,-.014,-.04),h(.018,-.024,-.044)],12),v=>k*(.0185-.0035*v)*(v>.95?.6:1)*(1+.09*exp(-(((v-.55)/.09)**2))),(u,v)=>blend(blend(skin,flush,v>.8?.3:.1),shade,.12),8);
    bake(hand)
  }
  // Pleated trousers, laced plates over the thigh, splinted shins and soft boots
  const dye=(c,f)=>f<.5?blend(c.clone().multiplyScalar(.45),c,f*2):blend(c,white,(f-.5)*.2);
  const pants=C(wear.pants),plate=C(wear.plate),boot=C(wear.boot),brass=C(wear.band);
  function skirt(parent){
    sheet(96,7,(u,v)=>{
      const a=TAU*u,p=.012*ridge(11*a)*sat(v*2.5)+.007*ridge(3*a+2)*v,w=mix(.193,.298,v**.8)+p,z=mix(.139,.226,v**.8)+p;return V(w*sin(a),mix(.075,-.255+.012*cos(4*a),v),z*cos(a))
    },(u,v)=>dye(pants,.22+.62*ridge(11*TAU*u)*sat(v*2.5)+.12*(1-v)));
    bake(parent)
  }
  function leg(thigh,shin,foot,d){
    const loft=(rows,cols,tone,fold)=>sheet(cols,rows.length*2,(u,v)=>{
      const y=mix(rows[0][0],rows.at(-1)[0],v),k=i=>curve(-y,rows.map(q=>[-q[0],q[i]])),a=TAU*u,f=fold?fold(a,y):0;return V((k(1)+f)*sin(a),y,(k(2)+f)*cos(a))
    },tone);
    const drape=(a,y)=>.011*ridge(2*a+9*y+index)*sat(-y/.12)+.007*ridge(3*a-17*y)*sat((-y-.25)/.1);
    loft([[.07,.05,.05],[.04,.104,.108],[-.05,.116,.124],[-.2,.122,.132],[-.33,.13,.142],[-.41,.128,.138],[-.45,.106,.114],[-.49,.07,.076]],30,(u,v,p)=>dye(pants,.3+drape(TAU*u,p.y)*42),drape);
    const rows=index===4?3:4,x0=d*.05;
    for(let j=0;j<rows;j++){
      // Each row overlaps the next. Cords lace it from a gold rim.
      const top=.012-j*.079,r=.14+.0065*j;
      sheet(28,5,(u,v)=>{
        const a=d*PI/2+mix(-1.45,1.45,u),out=[0,.012,.015,.017,.0195,.01][Math.round(v*5)]+.0025*ridge(7*PI*u);return V(x0+(r+out)*sin(a),top-[0,.012,.04,.072,.088,.09][Math.round(v*5)],(r*1.12+out)*cos(a)*-1)
      },(u,v)=>v>.7?blend(brass,crease,v===1?.7:0):dye(plate,.34+.34*ridge(7*PI*u)+.2*v),false);
      if(j<rows-1)for(let i=0;i<5;i++){
        const a=d*PI/2+mix(-1.1,1.1,i/4),at=y=>V(x0+(r+.0235)*sin(a),y,-(r*1.12+.0235)*cos(a));tube([at(top-.05),at(top-.066),at(top-.092).add(V(d*.004,0,0))],.0042,C(wear.guard),5)
      }
    }
    bake(thigh);
    loft([[.045,.05,.055],[.01,.082,.092],[-.06,.088,.1],[-.14,.086,.1],[-.24,.07,.08],[-.33,.058,.064],[-.41,.06,.066],[-.43,.05,.055]],20,(u,v)=>blend(C(0x1c1a22),C(0x3a3640),.5*ridge(3*TAU*u)));
    sheet(34,6,(u,v)=>{
      const a=mix(-1.95,1.95,u),y=mix(.012,-.335,v)+(v===0?.035*cos(a*.8)**2:0),r=curve(v,[[0,.118],[.2,.112],[.55,.098],[1,.076]])+.0048*ridge(8.5*PI*u);return V(r*sin(a),y,-r*1.1*cos(a)-.004)
    },(u,v)=>v===0||v===1||u===0||u===1?brass:dye(C(index===4?0x8b8f98:0x7b7674),.3+.5*ridge(8.5*PI*u)),false);
    for(const y of [-.075,-.27])sheet(24,2,(u,v)=>{const a=TAU*u,r=curve(-y,[[0,.118],[.19,.103],[.335,.08]])+[.003,.0085,.003][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.028,-r*1.1*cos(a)-.003)},(u,v)=>blend(C(wear.guard),C(0x120b08),v===.5?0:.45));
    bake(shin);
    // Boot: rounded sections from heel to toe over a darker sole
    const shape=[[.112,.045,.05],[.1,.066,.1],[.05,.078,.128],[-.01,.082,.13],[-.07,.088,.098],[-.13,.094,.078],[-.19,.086,.062],[-.235,.056,.046],[-.25,.02,.022]];
    sheet(20,16,(u,v)=>{
      const z=mix(shape[0][0],shape.at(-1)[0],v),w=curve(-z,shape.map(q=>[-q[0],q[1]])),h=curve(-z,shape.map(q=>[-q[0],q[2]])),a=TAU*u,c=cos(a);return V(w*sin(a)*(c<0?1:.95),-.12+(c>0?.034+(h-.034)*c:.034*(1+Math.sign(c)*abs(c)**.4)),z)
    },(u,v,p)=>p.y<-.088?C(0x1b1512):dye(boot,.42+.2*ridge(24*v)*sat((p.y+.09)/.03)));
    for(const [z,w,h] of [[-.055,.09,.108],[-.012,.086,.133]])tube(Array.from({length:13},(_,i)=>{const a=mix(-1.5,1.5,i/12);return V((w+.004)*sin(a),-.12+.034+(h-.03)*cos(a),z-.02*cos(a))}),.0085,C(wear.guard),5);
    loft([[.075,.07,.076],[.06,.078,.084],[.02,.076,.082],[-.03,.074,.08]],18,(u,v)=>dye(boot,.35+.3*v));
    bake(foot)
  }
  // Loose lengths down the back, for the cloth solver in fighters.js. Two columns make one strand.
  const tresses=index===3?[-.12,-.09,-.06,-.03,0,.03,.06,.09,.12].map((x,j)=>({hair:true,pin:V(x,-.05,.152-abs(x)*.62),side:x*1.5,long:.5+.05*((j*3)%4)-abs(x)*.9,wide:.036,tip:.35,weight:46,clear:.2,
    cols:Array.from({length:18},(_,m)=>{const k=m>>1;return [(k-4)/4,...[[0x40281a,0x7d5133],[0x5a3824,0x9a6d47],[0x4a2e1e,0x8b5f3d]][(k+j)%3],((k*5)%9-4)*.0035,(m%2*2-1)*(.0052+.0012*(k%3))]})})):null;
  return {head,torso,limb,skirt,leg,tresses}
}
// Shared triangles (MediaPipe Face Mesh layout, Apache 2.0), then for each guest 468 points and two
// iris centers in tenths of a millimetre. 16 bit integers in base 64.
const FACES={tris:'fwAiAIsACwAAACUA6ADnAHgASAAlACcAgAB5AC8A6AB5AIAAaABFAEMArwCrAJQAdgAyAGUASQAnACgACQCXAGwAMABzAIMAwgDMANMASgAoALkAUAAqALcAKABcALoA5gDlAHYAygDUANYAUwASABEATAA9AJIAoAAdAB4AOACdAK0AagDMAMIAhwDWAMAAywClAGIAFQBHAEQAMwAtAAQAkAAYABcATQCSAFsAzQAyALsAyQDIABIAWwBqALYAWgBbALUAVQBUABEAzgDLACQAlACrAIwAXAAoACcAwQC9APQAnwCeABwA9wD2AKEA7AADAMQANgBEAGgAwQCoAAgAdQDkAB8AvQDBADcAYgBhAGMAfgAvAGQApgBPANoAmwCaABoA0QAxAIMAhwCIAJYALwB+ANkA3wA0ADUALQAzAIYA0wCqAIwAQwBFAGwAKwBqAFsA5gB3AHgA4gCCAPcAPwA1ADQA7gAUAPIALgBGAJwATgA+AGAALgA1AD8AjwAiAOMAewB1AG8ALAB9ABMA7ACGADMA2ADOAM0AmgCZABYAJwAlAKcAyADJANAAJACOAGQAOQDUAMoAFAA8AGMAHACeAJ0AIwDiAHEAoACfABsAzADKANIAcQDhAC4AKwDKAMwAPgBMAE0AiQB7AHQAKQAmAEgAywCBAI4AQABiAPAAMQBmAEAAKQBJAEoA1ADYAM8AKgBKALgAqQCqANMAqgCVALAAaQBCAEUAegAGAKgAewCTALsAYABNAFoAQQA3AGsAWQBaALQAZQBkAHgAPwBpAGgAXQCJAOMADwBWAFUAgQBmADEADgBXAFYANwAIAAkAZAAvAHkAkQAXABYAWABZALMABgB6AMQAWABfAGAAigCsAIgA1wA6AKwAcwAwANsAKgBQAFEAwwADADMAKwCSAD0AqwCvAMcAUQBSACYANQAuAOEAkACjAG4ANABBAEIA5QDkAHUAIgB/AOoAawBsAEUAbQBsAJcAMABAAOsAPgBOAL8AgQDRAH4AbwAjAI8AdQB7ADIA3gBBADQAEwB9AI0A3QA3AEEAAwDDAMUAGQAHACEA3ADtACwARgBHAIsAegDBAPUA9wCCACEARwAVAKIAqgCpAJYAvACuAMQA2AC6AFwAAgBhAKcAjQB9APEApACnACUASAAmAAwAJgBSAA0APwBEAEcA4gAjAG8AZQAyAM0AzgBcAKUA0QDGANkApQCnAGEA3ABzANoAhQBwAPMA7wDuAPEA1gCHAKkAvgCtAIUAqwDQACAAfQAsAO0AVgBXALIAVQBWALMAVABVALQAUwBUALUAyQBTALYAiQBdAIQATAA+ALcAPQBMALgAOQA9ALkA1AA5ALoA1gDPALsAIgCPAJwATwDvAO0AewCJALEALAABAAQAyQDCACAAQABmAIEA1QDXAIoAOwCmANsA8gBjAGEAAgBeAI0ASwA7AOsAGABuAOQAGQCCAOIAFwAYAOUAFgAXAOYAGgAWAOcAcAAaAOgAvQC+APMA3QA4AL4AHAA4AN0AGwAcAN4AHQAbAN8AHgAdAOAA9wAeAOEA7gBPABQApgA7AEsAPABLAPAAkwCxANcAFABPAKYAuwCTANUAcADpAPQA6QCAAPUAgAByALwAcgDZAK4AgwBzANwA2QDGAOwAxgCDAIYAsQCEADoAjwAjAHwAbgCjAAcA5ABuABkAZAGFAXABCwAuAQsBxAFeAV0BLgEvAQ0BZQFXARUBxAHFAWUBTQFMASkBrwCYAHkBWwFcAUoBLwEwAQ4BCQBQAVEBFgEXAWgBogEGAa8BMAGYAZkBNgGfAZcBDgGZAZoBwgFcAVsBpgGuAbIBOQE6AREAMgEzAXcBgwGEAQQBHgGeAY4BTwGWAaIBbAFvAaABpwFmAUcB+wAcASoBGQEFAAQAdQF2Af0AMwFAAUEBqQGrAZsBpQE5ARIAQQGVAZYBQAGUAZUBOwEQABEAqgGpAQoBeQGQAXEBQgGHAQ0BoQHRAdABggEBAQIB0gEEAYQByAGPAaMBHAFMAU0BoQEdAQgAWgFUAQUBnQG5AR0BRwHMAUgBYwFzAUkBiAG3AbYBfgFVAQABrQGkAWgBbAGKAXsBFQFXAbUBuwG8ARsBEwG4AWsBrwEGAXEBKQFSAVEBEQF3AUEBwgHDAV0BvgFWAdMBJQFOARoBygHNAc4BFAFhAX8BNAFEAUUBFAEsASUBdAFZAb8BYAFZAVQBEgEBABMAyAH4ABkBtAGrAakBfQEAAfwADQGHAYkByADHAKwBCgFKAUkBHwERAaYB+gDOAUgBAgEeAYABCQFhAVYBgwEDAQEBqAGvAa4BVgFhARQBEQFPAagBJAFFATMBbgG/AVkBDwEvAS4BpwEKAXMBJgHHAcwBFwEWASYBDwEQATABsAGyAasBEAGXAZgBigGuAa8BiwFxAZABTgFNASsBXwGhAagAYAEYAZsBRQE/AUABJwEoAVABPwGTAZQBSgFcAV0BJQEqAU0BQwHGAb8BDwAQADsBZgGtARcBDgAPADwBHQFQAQkASQFdAV4BdgF8AfwAPgGSAZMBBgDFAKMBPgE/AUUBbwFsAW0BswFvAY0BWAG2AbcBEAEPATcBwwAFABkBEQEfASMBjAGsAccANwEPAQwBGwG8Ab0BdQH+AFMBGgFOASgBwQFbAVoBCAG/AcYBUAEoASsBUgEKAJcAFgG3AccBJAGXAZ8BZgFzAWMBVAFZAXQBWgFbARgBugG7ARoBEwBeAHIBuQG6AScB+ACjAcUABwH/AGcBuAETARIBLAF/AXABXwGcAdEBBwHTAdIBLQFwAYUBiwF6AXsBnAFfAaMBtAGqAUIBAgCkAIkBcgHOAc0BpAAAAAsBLgELAAwADAEMAA0AJQEsAS0BvgEFAVQBSgEKAakBqgGnAYcBrQFjAbUBhwFHAUYBuAHJAbYBVQF+AWoBywHJAc0BsgGuAYoBngHPAWoBjAFxAQYBYgHNAckBPAGTAZIBOwGUAZMBOgGVAZQBOQGWAZUBpQGiAZYBbgGRAWkBMgGYAZcBIwGZAZgBHwGaAZkBsAG0AZoBsgGgAZsBCAFwAX8BNQG2AckBYAF4AZEBEgETAQQApQGsAQYBJgFHAWYBsQGgAW8BIQHHAbcBzgFyAUYBAgBGAXIBMQHMAccB/gDBAcAB/wAFAb4B/QDCAcEB/ADDAcIBAAHEAcMBVQHFAcQBnQHQAc8BuQGdAZ4BAgG6AbkBAQG7AboBAwG8AbsBBAG9AbwB0wFWAb0BywHKAfoAIQGIASIBIgFIAcwBeAGxAbMB+gAiAYgBmwGgAbEBVQHPAdABxQHQAdEBZQHRAZwBVwGcAY8BaAFrAbgBtQGPAcgBpAHIAWsBkQGzASABdAF/AWEBUwH/APkAwAEFAf8AhQDzAL4AhQCbAHAAIQD2APcAIQCCABkAjgGAAR4BagGOAZ4BagHPAVUBBwFnAdMBBwH5AP8A0gHTAQQBSwA8AKYA7gDvAE8AogB/AIsASAALACUAeQDoAHgASQBIACcAcgCAAC8A6QDoAIAAZwBoAEMAmACvAJQAdwB2AGUASgBJACgAawAJAGwAMQAwAIMAIADCANMAuABKALkAvwBQALcAuQAoALoAdwDmAHYA0gDKANYAVABTABEATQBMAJIAoQCgAB4AvgA4AK0AtgBqAMIAigCHAMAAgQDLAGIANgAVAEQABQAzAAQAkQCQABcAWgBNAFsAzwDNALsAUwDJABIAtQBbALYAtABaALUAEABVABEAzQDOACQAsACUAIwApQBcACcA9QDBAPQAGwCfABwAHgD3AKEArgDsAMQAZwA2AGgANwDBAAgAbwB1AB8A3QC9ADcA8ABiAGMAjgB+AGQA2wCmANoAcACbABoAxgDRAIMAqQCHAJYAcgAvANkA4ADfADUA3AAtAIYAIADTAIwAbQBDAGwAkgArAFsA5wDmAHgAcQDiAPcAaQA/ADQA8QDuAPIAfAAuAJwAXwBOAGAARgAuAD8AdACPAOMAdAB7AG8AAQAsABMAAwDsADMAzwDYAM0AGgCaABYApQAnAKcAxwDIANAAZQAkAGQAKwA5AMoA8gAUAGMAOAAcAJ0AfAAjAHEAHQCgABsA0wDMANIAfABxAC4AagArAMwAYAA+AE0A4wCJAHQASQApAEgAJADLAI4A6wBAAPAAMAAxAEAAKgApAEoA1gDUAM8AtwAqALgA0gCpANMAjACqALAAaABpAEUAwQB6AKgAMgB7ALsAWQBgAFoAQgBBAGsAswBZALQAdwBlAHgARAA/AGgA6gBdAOMAEAAPAFUA0QCBADEADwAOAFYAawA3AAkAeABkAHkAmQCRABYAsgBYALMAxQAGAMQAWQBYAGAAhwCKAIgAigDXAKwA2gBzANsAKQAqAFEABQDDADMAOQArAD0A0ACrAMcAKQBRACYA4AA1AOEAGACQAG4AaQA0AEIAdgDlAHUA4wAiAOoAQgBrAEUACgBtAJcA2wAwAOsAtwA+AL8AjgCBAH4AdABvAI8AdgB1ADIA3wDeADQAXgATAI0A3gDdAEEAxAADAMUALQDcACwAnABGAIsAvAB6APUAiwBHAKIAlQCqAJYAegC8AMQAzgDYAFwApAACAKcA8gCNAPEAAACkACUACwBIAAwADAAmAA0ARgA/AEcAHwDiAG8AJABlAM0AywDOAKUAfgDRANkAYgClAGEA7QDcANoA7QDvAPEA0gDWAKkAjACrACAA8QB9AO0AswBWALIAtABVALMAtQBUALQAtgBTALUAwgDJALYAsQCJAIQAuABMALcAuQA9ALgAugA5ALkA2ADUALoAwADWALsAiwAiAJwA2gBPAO0AkwB7ALEALQAsAAQA0ADJACAAYgBAAIEAwADVAIoA6wA7ANsAjQDyAGEAYQACAI0A8ABLAOsA5QAYAOQAHwAZAOIA5gAXAOUA5wAWAOYA6AAaAOcA6QBwAOgA9AC9APMAvQDdAL4A3gAcAN0A3wAbAN4A4AAdAN8A4QAeAOAAcQD3AOEAYwA8APAA1QCTANcAPAAUAKYAwAC7ANUA8wBwAPQA9ADpAPUA9QCAALwAvAByAK4AhgCDANwArgDZAOwA7ADGAIYA1wCxADoAnACPAHwAGQBuAAcAHwDkABkACAFkAXABAAALAAsBwwHEAV0BCwEuAQ0BXgFlARUBXgHEAWUBKwFNASkBjAGvAHkBGAFbAUoBDQEvAQ4BlwAJAFEBWAEWAWgBqAGiAa8BDgEwAZkBEAE2AZcBQgEOAZoBwQHCAVsBsAGmAbIBEgA5AREAIwEyAXcBAwGDAQQBqAFPAaIBsgFsAaABhwGnAUcBLQH7ACoBEwEZAQQA/gB1Af0AdwEzAUEBGAGpAZsByAClARIATwFBAZYBQQFAAZUBOgE7AREApwGqAQoBjAF5AXEBDgFCAQ0BnQGhAdABgQGCAQIB+ADIAaMBKgEcAU0BqAChAQgAwAFaAQUBoQGdAR0BRgFHAUgBFQFjAUkBNQGIAbYBfQF+AQABFwGtAWgBbQFsAXsBYwEVAbUBGgG7ARsBGQETAWsBiwGvAXEBKwEpAVEBTwERAUEBXAHCAV0BZwG+AdMBGwElARoB+gDKAc4BLAEUAX8BJAE0AUUBGwEUASUBCAF0Ab8BWgFgAVQBYgESARMAawHIARkBqgG0AakBfAF9AfwACwENAYkBpQHIAKwBcwEKAUkBsAEfAaYBIgH6AEgBgQECAYABvgEJAVYBggGDAQEBpgGoAa4BvQFWARQBpgERAagBMgEkATMBYAFuAVkBDAEPAS4BZgGnAXMBRwEmAcwBSwEXASYBLwEPATABtAGwAasBMAEQAZgBiwGKAa8BegGLAZABKAFOASsBBgBfAagAeAFgAZsBMwFFAUABHQEnAVABQAE/AZQBSQFKAV0BTgElAU0BbgFDAb8BPAEPADsBSwFmARcBPQEOADwBCAAdAQkAFQFJAV4B/QB2AfwAPwE+AZMBXwEGAKMBRAE+AUUBjQFvAW0BIAGzAY0BFgFYAbcBNgEQATcB+ADDABkBdwERASMBrwCMAccAOAE3AQwBFAEbAb0BhgF1AVMBJwEaASgBwAHBAVoBZAEIAcYBUQFQASsBUQFSAZcAJgEWAccBNAEkAZ8BrQFmAWMBCQFUAXQBYAFaARgBJwG6ARoBYgETAHIBHQG5AScBwwD4AMUAyQG4ARIBLQEsAXABoQFfAdEB+wAtAYUBigGLAXsBjwGcAaMBmgG0AUIBRgECAIkBYgFyAc0BiQGkAAsBDAEuAQwAOAEMAQ0AKgElAS0BCQG+AVQBGAFKAakBQgGqAYcBpAGtAbUBiQGHAUYBWAG4AbYBygHLAc0BbAGyAYoBrAGMAQYBEgFiAckBPQE8AZIBPAE7AZMBOwE6AZQBOgE5AZUBOQGlAZYBQwFuAWkBJAEyAZcBMgEjAZgBIwEfAZkBHwGwAZoBqwGyAZsBdAEIAX8BywE1AckBbgFgAZEBAQASAQQAogGlAQYBSwEmAWYBswGxAW8BiAEhAbcBSAHOAUYBXgACAHIBIQExAccBUwH+AMABZwH/AL4B/gD9AMEB/QD8AMIB/AAAAcMBAAFVAcQBngGdAc8BHgG5AZ4BHgECAbkBAgEBAboBAQEDAbsBAwEEAbwBBAHTAb0BNQHLAfoAMQEhASIBMQEiAcwBkQF4AbMBNQH6AIgBeAGbAbEBxQFVAdABZQHFAdEBVwFlAZwBtQFXAY8BWAFoAbgBpAG1AcgBaAGkAWsBaQGRASABCQF0AWEBhgFTAfkAUwHAAf8A',
 points:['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']};
