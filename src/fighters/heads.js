// The head: a measured face over a skull, with eyes, mouth, ears, brows and beard, and how it moves with every feeling.
// createPerson() in people.js hands over its brushes and whose head it is. The hair is in hair.js.
function makeHead(kit){
  const {sin,cos,min,max,abs,sqrt,PI,exp,acos,atan2}=Math;
  const {index,lite,made,T,TAU,V,C,sat,mix,ease,rnd,rand,few,curve,face,who,skin,flush,shade,lip,white,blend,vary,follow,
    finish,vert,facet,u3,v3,tri,bake,sheet,tube,strand,spline,ridge}=kit;
  // How a vertex follows the face: by its place, with one lip, with a lid, with the jaw, or not at all
  const UPPER=1,LOWER=-1,LID=2,RIM=3,BALL=4,JAW=5,TONGUE=6,FIXED=7,TEETH=8;
  function head(parent,hat){
    if(made)return build(made.hair,made.hair<8?made.hair-3:made.hair);
    return build(index,face);
    // Hair, hairline and skull belong together, so they all come from the guest who wears that hair.
    function build(index,k0){
    const beard=made?made.beard:index>3?index:0,k1=made?(beard<8?max(0,beard-3):beard):k0,soft=made?made.lashes:index===3||index===1,crowned=made?made.crown:index===3;
    const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),read=s=>new Int16Array(bytes(s).buffer),list=read(FACES.tris),mine=index>7?index-3:k0;
    // A face of nobody in particular: everyone, weighted
    const share=made?!made.points&&[.16,.14,.14,.14,.14,.14,.14]:[[0,.25,.25,.25,.25],[.28,.12,.2,.2,.2]][index],pool=(q,f)=>share?f(q[0]).map((_,i)=>share.reduce((t,w,j)=>t+w*f(q[j])[i],0)):f(q[mine]);
    const once=f=>{const seen=new Map();return x=>seen.get(x)||(seen.set(x,f(x)),seen.get(x))};
    const self=index===3&&!made&&FACES.merve,raw=self?read(self.points):made?.points?read(made.points):pool(FACES.points,once(read)),paint=self?bytes(self.tones):made?madeTones():pool(FACES.tones,once(bytes)),P=[],F=[],
      brow=[[[.05,.08,.12,.18,.24,.24,.18],[.62,.7,.76,.84,.88,.84,.7],[.6,.85,1,1,1,.9,.55]],[[.7,.62,.52,.45,.4,.36,.32],[.2,.27,.34,.39,.4,.38,.28],[.3,.55,.8,.95,.95,.85,.5]]][index]||(made?.brows?madeBrows():FACES.brows[made?made.lashes?0:3:mine]);
    // The studio measures a brow like the photos were measured: centre line, half width and density, as bytes.
    function madeBrows(){const b=bytes(made.brows),row=(k,f)=>Array.from({length:7},(_,j)=>f(b[3*j+k]/255));return [row(0,x=>3*x-1),row(1,x=>2*x),row(2,x=>x)]}
    // The photo gives the colours. Where a beard grows comes from the photo too, or else from the guest who wears it.
    function madeTones(){
      const rgb=made.tones&&bytes(made.tones),own=beard&&made.fuzz&&bytes(made.fuzz),grown=beard&&bytes(FACES.tones[k1>7?k1-3:k1]);
      return Array.from({length:1872},(_,i)=>i%4<3?rgb?rgb[(i>>2)*3+i%4]:200:own?own[i>>2]:grown?grown[i]:0)
    }
    // Every measured point carries its tone (a factor on the skin colour) and how much beard grows there.
    const put=(p,t,b)=>{p.t=t;p.b=b;return P.push(p)-1};
    // The last two points are isolated iris markers. Only the 468 connected
    // points have skin, neighbours for the curvature calculation and normals.
    for(let i=0,j=0;i<1404;i+=3,j+=4)put(V(raw[i]/1e4,raw[i+1]/1e4,raw[i+2]/1e4),[paint[j]/200,paint[j+1]/200,paint[j+2]/200],made||index!==3&&index!==1?paint[j+3]/255:0);
    for(let i=0;i<list.length;i+=3)F.push([list[i],list[i+1],list[i+2]]);
    const at=(q,t)=>{const x=sat(t)*(q.length-1),k=min(q.length-2,x|0);return P[q[k]].clone().lerp(P[q[k+1]],x-k)};

    // Shallow relief in millimetres, relative to each person's own landmarks.
    // Keep the eyes, lips and silhouette of a measured face together as they move.
    // Brow ridge, cheekbone, lower cheek width, chin, shadow in the eye socket.
    const [browDepth,cheekDepth,jawWidth,chinDepth,socket]=made?[0,0,0,0,.12]:[
      [6,3,2,0,.32],[1,5,-3,0,.14],null,[1,4,-4,1,.12],[4,2,4,2,.23],
      [3,5,1,4,.19],[5,1,5,1,.28],[2,3,-1,3,.17],[5,6,2,5,.24],
      [2,2,3,1,.16],[4,4,-2,6,.21]
    ][index];
    const bell=(x,w)=>exp(-((x/w)**2)),eyeHeight=(P[33].y+P[263].y)*.5;
    if(!made)for(const p of P){
      const x=abs(p.x),y=p.y-eyeHeight,cheek=bell(x-.074,.031)*bell(y+.042,.026),
        ridge=bell(x-.046,.041)*bell(y-.032,.017),chin=bell(x,.041)*bell(p.y+.045,.027);
      p.z-=.001*(cheekDepth*cheek+browDepth*ridge+chinDepth*chin);
      p.x+=.001*jawWidth*Math.sign(p.x)*bell(x-.09,.032)*bell(p.y+.005,.04)
    }

    // Skull: carry the outline of the face back over an ellipsoid.
    const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
      core=V(0,.127,.012),size=V([.122,.1265,.128,.122,.124,.124,.121,0,.123,.124,.1225][k0],[.15,.141,.167,.143,.168,.148,.148,0,.152,.156,.187][k0],.156),fade=[1,1,.75,.25,0,0,0,0],
      dome=[.1,.24,0,.12,0,.1,.1,0,.1,.08,.06][k0],jowl=[.003,.0095,.009,.009,.018,.01,.004,0,.011,.012,.006][k1],reach0=[.022,.045,.07];
    const polar=oval.map(i=>{const q=P[i].clone().sub(core).divide(size),l=q.length();return [acos(-q.z/l),atan2(q.y,q.x),l]});
    const bare=index===4&&!made;
    const over=(t,f,k)=>{const q=V(sin(t)*cos(f),sin(t)*sin(f),-cos(t)).multiplyScalar(k);q.x*=1-(bare?.075:dome)*max(0,q.y)**2;return q.multiply(size).add(core)};
    let ring=oval;
    const back=(a,b,c)=>{const n=P[b].clone().sub(P[a]).cross(P[c].clone().sub(P[a]));F.push(n.dot(P[a].clone().sub(core))>0?[a,b,c]:[a,c,b])};
    for(let j=1;j<8;j++){
      const next=polar.map(([t,f,l],i)=>{const o=P[oval[i]],w=o.b>0?fade[j]:max(0,1-j/3);
        const q=over(mix(t,PI,j/8),f,mix(l,1,ease(j/5))),full=jowl*ease((.016-o.y)/.045);
        // The jaw stays full behind the chin line before it turns into the neck.
        if(full&&j<4)q.lerp(V(o.x,o.y-.03,0).setLength(full*[1,.92,.5][j-1]).add(o).add(V(0,0,reach0[j-1])),[1,.8,.35][j-1]*ease((.02-o.y)/.03));
        return put(q,o.t.map(x=>mix(1,x,w)),o.b*fade[j])});
      for(let i=0;i<36;i++){const k=(i+1)%36;back(ring[i],ring[k],next[k]);back(ring[i],next[k],next[i])}
      ring=next
    }
    const pole=put(over(PI,0,1),[1,1,1],0);for(let i=0;i<36;i++)back(ring[i],ring[(i+1)%36],pole);

    // Eyeballs sit behind the measured lids. The lids are then laid onto them.
    const eyes=[[1,[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133],[130,247,30,29,27,28,56,190,243]],
      [-1,[263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362],[359,467,260,259,257,258,286,414,463]]].map(([d,upper,lower,lid])=>{
      const a=P[upper[0]],b=P[upper[8]],top=P[upper[4]],low=P[lower[4]],ball=V(.0265,.0215,.0215),
        eye=V((a.x+b.x)/2,mix(low.y,top.y,.52),min(top.z,low.z)+.0215+.0005);
      const front=(x,y,lift=0)=>eye.z-ball.z*sqrt(max(.1,1-((x-eye.x)/ball.x)**2-((y-eye.y)/ball.y)**2))-lift;
      for(const i of new Set([...upper,...lower]))P[i].z=front(P[i].x,P[i].y,.0014);
      return {d,upper,lower,lid,eye,front}
    });

    // A full beard has body: it lifts off the jaw before the hairs start.
    const lipSet=new Set([61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146,76,62,184,183,74,42,73,41,72,38,11,12,302,268,303,271,304,272,408,407,306,292,77,96,90,89,180,179,85,86,16,15,315,316,404,403,320,319,307,325,
      78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191]);
    P.forEach((p,i)=>p.lip=+lipSet.has(i));
    const fit={core,size,eye:eyes[0].eye.clone(),nose:P[4].clone(),lip:P[0].clone()};
    // A veil over nose and mouth: the lower face itself, a little thicker and in folds
    const veiled=index<2,hem=p=>.097-.42*max(0,abs(p.x)-.02)*(abs(p.x)<.09)-.029*(abs(p.x)>=.09),veil=p=>veiled?ease((hem(p)-p.y)/.007):0;
    const normals=()=>{const N=P.map(()=>V()),n=V(),m=V();for(const [a,b,c] of F){n.copy(P[b]).sub(P[a]).cross(m.copy(P[c]).sub(P[a]));N[a].add(n);N[b].add(n);N[c].add(n)}return N.map(q=>q.normalize())};
    let N=normals();
    const bulk=[0,.0125,.0105,.004,.001,0,0,0,.0135,.0015,.0105][k1],under=p=>ease((.022-p.y)/.07);
    P.forEach((p,i)=>{if(p.b&&!p.lip){p.addScaledVector(N[i],bulk*p.b*(.45+.55*under(p)));p.y-=bulk*.35*p.b*under(p)}
      const w=veil(p);if(!w)return;
      // Stretched from the nose to the chin, so nothing of the mouth shows through
      p.b=p.lip=0;p.addScaledVector(N[i],.006*w);
      const span=mix(P[4].z-.004,P[199].z-.013,sat((P[4].y-p.y)/(P[4].y-P[199].y)))+6.5*p.x*p.x;if(p.z<-.02)p.z=min(p.z,mix(p.z,span,w));
      p.z-=.0042*w*max(0,sin(210*(p.y+.55*abs(p.x))+.8))*sat(abs(p.x)/.03)*sat((.14-abs(p.x))/.05)*sat((p.y+.01)/.03);
      // Below the scarf it only has to stay out of the way.
      const tuck=ease((.004-p.y)/.05);p.z+=.045*tuck*(p.z<0);p.x*=1-.16*tuck});N=normals();
    // Which lip a point belongs to, from the inner rim of the mouth. Points between two of them follow both.
    const rim=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95].map(i=>P[i]);
    P.forEach(p=>p.side=0);rim.forEach((p,i)=>p.side=i%10?i<10?UPPER:LOWER:0);
    const corner=V((P[78].x-P[308].x)/2,(P[78].y+P[308].y)/2,(P[78].z+P[308].z)/2),
      line=[5,4,3,2,1,0].map(i=>[(abs(rim[i].x)+abs(rim[10-i].x))/2,(rim[i].y+rim[10-i].y+rim[(20-i)%20].y+rim[10+i].y)/4]),seam=x=>curve(abs(x),line);
    // One round of Phong tessellation rounds the measured mesh.
    const mids=new Map(),middle=(a,b)=>{
      const key=min(a,b)*4096+max(a,b);if(mids.has(key))return mids.get(key);
      const m=P[a].clone().add(P[b]).multiplyScalar(.5),q=m.clone();
      for(const k of [a,b])q.addScaledVector(N[k],.375*P[k].clone().sub(m).dot(N[k]));
      q.lip=(P[a].lip+P[b].lip)/2;q.side=Math.sign(P[a].side+P[b].side);put(q,P[a].t.map((x,i)=>(x+P[b].t[i])/2),(P[a].b+P[b].b)/2);mids.set(key,P.length-1);return P.length-1
    };
    if(!lite||bare){
      // Talha's bare crown has no hair to hide its silhouette. On the light
      // mesh split only edges with both ends above the temples. A boundary
      // triangle gets the same new vertex as its neighbour on the crown.
      const fine=F.flatMap(f=>{
        if(lite){
          const high=f.filter(i=>P[i].y>.176);
          if(high.length<2)return [f];
          if(high.length===2){
            const k=f.findIndex(i=>P[i].y<=.176),a=f[(k+1)%3],b=f[(k+2)%3],m=middle(a,b);
            return [[a,m,f[k]],[m,b,f[k]]]
          }
        }
        const [a,b,c]=f,x=middle(a,b),y=middle(b,c),z=middle(c,a);return [[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
      });
      F.length=0;F.push(...fine);N=normals()
    }
    // Nostrils: hollow and dark, where the photos show them.
    const nostrils=[[239,238,60,20],[459,458,290,250]].map(q=>q.reduce((s,i)=>s.add(P[i]),V()).multiplyScalar(.25).add(V(0,-.0012,0)));
    P.forEach((p,i)=>{p.hole=0;for(const h of nostrils)p.hole=max(p.hole,exp(-((p.distanceTo(h)/.0058)**2)));if(veiled)p.hole=0;p.addScaledVector(N[i],-.0045*p.hole)});

    // How hollow each point is, from its neighbours. Hollows darken, ridges catch light.
    const sum=P.map(()=>V()),links=P.map(()=>0),reach=P.map(()=>0);
    for(const f of F)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],l=P[a].distanceTo(P[b]);sum[a].add(P[b]);links[a]++;reach[a]+=l;sum[b].add(P[a]);links[b]++;reach[b]+=l}
    const hollow=P.map((p,i)=>reach[i]?sum[i].addScaledVector(p,-links[i]).dot(N[i])/reach[i]:0);
    const hemEdges=[];
    if(veiled){
      // The scarf ends in a sharp line. Triangles across it are cut in two, and each part gets its own colour.
      const below=p=>hem(p)-p.y,cuts=new Map(),edge=(a,b)=>{
        const key=min(a,b)*1e5+max(a,b);if(cuts.has(key))return cuts.get(key);
        const k=below(P[a])/(below(P[a])-below(P[b])),pair=[0,.0022].map((lift,cloth)=>{
          const n=N[a].clone().lerp(N[b],k).normalize(),q=P[a].clone().lerp(P[b],k).addScaledVector(n,lift);
          q.hole=q.lip=q.side=0;q.cloth=!!cloth;N.push(n);hollow.push(0);return put(q,P[a].t,0)});
        cuts.set(key,pair);return pair};
      P.forEach(p=>p.cloth=below(p)>0);
      for(const f of F.splice(0)){
        const n=f.filter(i=>P[i].cloth).length;if(!(n%3)){F.push(f);continue}
        const k=f.findIndex(i=>P[i].cloth===(n===1)),[a,b,c]=[0,1,2].map(j=>f[(k+j)%3]),x=edge(a,b),y=edge(a,c),i=+P[a].cloth;
        hemEdges.push([x[1],y[1]]);
        F.push([a,x[i],y[i]],[x[1-i],b,c],[x[1-i],c,y[1-i]])
      }
    }

    // Where head hair grows. Angle 0 is the face, 90 degrees the ear.
    const angle=p=>atan2(abs(p.x),-p.z+.004)*180/PI;
    // The long hair was made for a low forehead between two curtains. A measured face keeps its own, higher one.
    const open3=[[0,.246],[.045,.244],[.07,.236],[.088,.216],[.1,.185],[.11,.145],[.118,.1],[.13,.05]];
    const front=index===3?open3:{0:[[0,.236],[.05,.24],[.085,.222],[.1,.18],[.108,.13],[.115,.09]],1:[[0,.226],[.05,.222],[.085,.19],[.102,.145],[.112,.1],[.118,.07]],
      5:[[0,.238],[.022,.236],[.045,.247],[.074,.25],[.088,.24],[.099,.222],[.105,.195],[.1105,.16],[.1155,.115],[.118,.07]],
      7:[[0,.244],[.045,.243],[.07,.238],[.086,.225],[.096,.2],[.102,.17],[.1075,.14],[.112,.112],[.1145,.095]],
      8:[[0,.24],[.045,.24],[.07,.236],[.088,.222],[.098,.198],[.104,.168],[.109,.14],[.113,.112],[.116,.095]],
      9:[[0,.244],[.022,.243],[.045,.25],[.074,.25],[.09,.238],[.1,.22],[.106,.195],[.1115,.16],[.116,.115],[.119,.07]],
      10:[[0,.297],[.03,.296],[.05,.291],[.068,.281],[.083,.266],[.096,.245],[.106,.215],[.1145,.16],[.118,.115],[.12,.07]]}[index],rear=[[84,index===7?.094:.06],[94,.112],[104,.118],[120,.05],[180,-.035]];
    const above=p=>{const a=angle(p);return p.y-mix(curve(abs(p.x),front),curve(a,rear),ease((a-80)/10))},fringe=p=>ease(above(p)/.006)*(1-ease((above(p)-.012)/.016))*(1-ease((angle(p)-52)/18));
    const scalp=index===4?p=>{const a=angle(p);return .3*ease((a-66)/16)*(1-ease((p.y-.16)/.06))*ease((p.y-.02)/.04)*(1-p.b)}
      :index===6?p=>{const a=angle(p),b=a-max(0,p.y-.17)*60;return .92*ease((b-60)/12)*ease((a-68)/10)*ease((p.y-.03)/.04)*(1-.6*ease((p.y-.215)/.04)*(1-ease((a-120)/40)))}
      :p=>ease(.5+above(p)/.014);

    const toned=p=>{
      const c=C(who.skin),k=p.b?[1,1.05,1.05,1,1.9,1,1,1,1,1.3,1][k1]:1,grey=(p.t[0]+p.t[1]+p.t[2])/3,[r,g,b]=p.t.map((x,i)=>mix(x,grey*[1.06,.98,.96][i],sat(p.b*1.6)*.75)**k);
      c.r*=r;c.g*=g;c.b*=b;return c
    };
    const wash=[[4,.021,flush,.28],[205,.032,flush,.24],[425,.032,flush,.24],[9,.03,white,.026]],dark=C(0x240d08);
    const roots=beard?C(who.beard?.[0]??who.hair):null;
    const warp=C(index?0x1c203d:0x56171a),weft=C(index?0x626797:0xd04830);
    const tones=P.map((p,i)=>{
      const c=toned(p),h=hollow[i],x=abs(p.x),y=p.y-eyeHeight;
      if(p.cloth){
        // Tension across the nose, gathering into bias folds at the ears.
        const along=hem(p)-p.y,fold=ridge((index?95:72)*along+sin(32*x)+(index?14:-9)*p.x);
        return blend(warp,weft,.23+.59*fold+.14*bell(along,.004)).multiplyScalar(1-.33*ease((along-.048)/.064))
      }
      if(!p.b)for(const [k,r,q,s] of wash)c.lerp(q,s*exp(-(p.distanceToSquared(P[k])/(r*r))));
      c.lerp(shade,sat(h*1.5)*.42);c.lerp(white,sat(-h)*.08);
      // Form shadows stay attached to the surface on the light renderer too.
      if(p.z<-.04){
        const orbit=bell(x-.052,.033)*bell(y-.004,.021),
          trough=bell(x-.048,.025)*bell(y+.018+.16*(x-.05),.009),
          fold=bell(x-.031+.48*(p.y-.058),.008)*bell(p.y-.036,.029);
        c.lerp(shade,socket*(orbit+.6*trough)+.16*fold*(1-p.b));
        if(p.lip){
          const above=p.y-seam(x);
          c.lerp(lip,p.lip*.56).multiplyScalar(1-p.lip*(.28*bell(above,.003)+.16*ease(above/.006)))
        }
      }
      if(roots&&p.b)c.lerp(roots,.56*sat(p.b*1.36)**1.4*(1-p.lip));
      c.lerp(dark,.93*p.hole);
      const s=scalp(p);if(s>.01)c.lerp(index===4?blend(skin,C(0x6f5d55),.8):blend(C(who.hair),skin,index===5?.16*(1-ease((p.y-.17)/.08)):0),s);
      return c
    });
    const id=P.map((p,i)=>{if(p.cloth)finish(.03,.2);else finish(p.lip>.5?.5:mix(mix(.3,.42,exp(-((p.x/.035)**2))*sat((p.y+.01)/.04)),.1,max(p.b,scalp(p))),1);follow.as=p.side||0;return vert(p,tones[i])});follow.as=0;
    for(const [a,b,c] of F)tri(id[a],id[b],id[c]);
    if(veiled){
      // Rolled edging follows the actual cut line, including the nose bridge.
      const edges=new Map(),border=C(index?0x979cbd:0xee8454);
      finish(.16,.16);
      const hemPoint=i=>{
        if(!edges.has(i)){
          const p=P[i],n=N[i],row=[[.0004,-.001,warp],[.0002,.0014,border],[-.0038,.002,weft],[-.005,0,warp]];
          edges.set(i,row.map(([y,z,c])=>vert(p.clone().addScaledVector(n,z).add(V(0,y,0)),c,n)))
        }
        return edges.get(i)
      };
      for(const [a,b] of hemEdges){
        const r=hemPoint(a),s=hemPoint(b);
        for(let i=0;i<3;i++){facet(r[i],s[i],s[i+1]);facet(r[i],s[i+1],r[i+1])}
      }
    }

    // Mouth: lips turn into a dark hollow with teeth and a tongue. At rest the lips hide them.
    finish(.3,.7);
    if(!veiled){
      const rings=[.001,.015].map(z=>rim.map((p,i)=>{follow.as=i%10?i<10?UPPER:LOWER:0;return vert(p.clone().add(V(0,0,z)),C(z<.01?0x5a221d:0x32100e))}));follow.as=JAW;
      const inside=vert(V(0,seam(0)-.004,P[13].z+.055),C(0x1c0706));follow.as=0;
      for(let i=0;i<20;i++){const k=(i+1)%20,[a,b]=rings;tri(a[i],b[i],b[k]);tri(a[i],b[k],a[k]);tri(b[i],inside,b[k])}
      const lipZ=x=>curve(abs(x),rim.slice(0,6).reverse().map(p=>[abs(p.x),p.z])),wide=corner.x*.95,gum=C(0xa8433f),tooth=C(0xf4ead8);
      finish(.75,.7);
      for(const [kind,top,gap] of [[TEETH,.0145,.007],[JAW,-.0165,.0095]]){follow.as=kind;
        sheet(60,4,(u,v)=>{const x=wide*(2*u-1);return V(x,seam(0)+top*(1-(kind===JAW?1.5:1.75)*v),lipZ(x)+gap+.0015*sin(PI*v))},
          (u,v)=>v<.3?gum:tooth.clone().multiplyScalar((.62+.38*sat(abs(sin(PI*(u*10+(kind===JAW?.5:0))))*3))*(.93-.27*abs(2*u-1)**2-.2*(1-v))),false)}
      follow.as=TONGUE;finish(.6,.7);
      sheet(16,8,(u,v)=>V(.021*sin(PI*v)*cos(TAU*u),seam(0)-.021+.0065*sin(PI*v)*sin(TAU*u),P[13].z+.036-.021*cos(PI*v)),(u,v,p)=>blend(C(0xd96a68),C(0x8a2f33),abs(p.x)<.0025?.6:.1));
      follow.as=0
    }

    // Ears: rim, groove, inner ridge, hollow
    const shell=[[0,.04],[.011,.053],[.026,.057],[.041,.05],[.049,.034],[.049,.014],[.042,-.006],[.03,-.024],[.019,-.04],[.006,-.044],[-.003,-.033],[.001,-.012],[.003,.014]],
      folds=[[.9,-.012,.2],[1.02,-.002,0],[1.01,.0075,0],[.91,.0095,.05],[.8,.0025,.5],[.66,.0062,.1],[.5,0,.55],[.28,-.0055,.85],[0,-.0065,1]],earY=[.083,.062,.083,.076,.071,.08,.08,0,.08,.08,.08][k0];
    finish(.22,1);follow.as=FIXED;
    for(const d of [1,-1])sheet(26,8,(u,v)=>{
      const q=u*13,i=q|0,f=q-i,[s,t]=[0,1].map(c=>mix(shell[i%13][c],shell[(i+1)%13][c],f)),[k,h]=folds[Math.round(v*8)];
      return V(d*(size.x-.0035+(h+(.004+(s-.012)*k)*.42)*who.ear),earY+(.006+(t-.006)*k)*who.ear*.86,.006+(.016+(s-.016)*k)*who.ear*.92)
    },(u,v)=>blend(blend(skin,flush,.4),shade,folds[Math.round(v*8)][2]));

    // Eyes: pupil, iris, white. A shadow falls from the upper lid.
    for(const {d,upper,lower,lid,eye,front} of eyes){
      const rings=[0,.0043,.0047,.0075,.0099,.0109,.0119,.0165,.0208],lidY=x=>curve(d*x,[...upper].reverse().map(i=>[d*P[i].x,P[i].y]).sort((a,b)=>a[0]-b[0]));
      const [light,deep]=who.iris.map(C),pupil=C(0x090709),ball=C(0xe0d9ce),wet=C(0xc67e78);
      finish(.8,.7);follow.as=BALL;
      sheet(32,8,(u,v)=>{
        const r=rings[Math.round(v*8)],wide=mix(1,1.24,sat((r-.0119)/.008)),x=eye.x+r*wide*cos(TAU*u),y=eye.y+r*sin(TAU*u);return V(x,y,front(x,y))
      },(u,v,p)=>{
        const k=Math.round(v*8),spoke=.5+.32*sin(11*TAU*u+index)+.18*sin(7*TAU*u+d);
        const c=k<2?pupil.clone():k===2?deep.clone():k===3?blend(light,deep,.05+.38*spoke):k===4?blend(light,deep,.23+.45*spoke):k===5?blend(deep,pupil,.66):blend(ball,wet,sat((abs(p.x-eye.x)-.0145)/.009)*.85);
        const lightBelow=k>1&&k<5?1.1-.27*sin(TAU*u):1;
        return c.multiplyScalar(lightBelow*mix(1,.32,ease((p.y-lidY(p.x)+.0078)/.009)))
      });
      finish(0,.7);
      for(const [x,y,r] of [[-.0034,.0036,.00175],[.0036,-.0032,.00072]]){
        const m=vert(V(eye.x+x,eye.y+y,front(eye.x+x,eye.y+y,.0009)),white,V(0,.3,-1));let last;
        for(let i=0;i<=8;i++){
          const a=eye.x+x+r*cos(TAU*i/8),b=eye.y+y+r*sin(TAU*i/8),
            e=vert(V(a,b,front(a,b,.0009)),white,V(0,.3,-1));
          if(i)facet(m,last,e);last=e
        }
      }
      // Lash line, lashes, the wet lower rim and the fold above the lid
      follow.as=LID;const line=C(0x24140f),out=V(0,.2,-1).normalize(),female=soft,heavy=female?1:.6,wing=who.wing?.0062:0;
      sheet(16,1,(u,v)=>{const p=at(upper,u);return V(p.x+d*(.003*heavy+wing)*v*(1-u)**4,p.y+.55*wing*v*(1-u)**4+(.0008+.0027*heavy*sin(PI*min(1,u*.8+.16)))*v-.0006,p.z-.0009)},line,false);
      finish(.7,1);follow.as=RIM;
      sheet(16,2,(u,v)=>{const p=at(lower,u);return V(p.x,p.y+mix(.0012,-.0011,v),p.z-.0004-.0006*sin(PI*v))},
        (u,v)=>blend(blend(skin,wet,.55+.42*u**5),v===.5?ball:shade,v===.5?.22:.26),false);
      finish(.2,1);follow.as=LID;
      const shut=u=>.52+.12*sin(PI*u);
      sheet(18,3,(u,v)=>{const a=at(upper,u),b=at(lid,u),p=a.clone().lerp(b,shut(u)+(v-.5)*.34*sin(PI*min(1,u*1.05+.02)));p.z-=.0011*(v===1||v===0?.3:1);return p},(u,v)=>{
        return blend(toned(P[lid[4]]),shade,(v>.2&&v<.8?.62:.06)*sin(PI*mix(.1,.9,u))**.5)},false);
      finish(.1,.6);
      for(let i=0;i<(female?26:18);i++){
        const u=(i+.5)/(female?26:18),p=at(upper,u),side=p.x-eye.x,l=who.lash*(.6+.55*sin(PI*(1-u)**.7))*rand(.85,1.15);
        strand([p.clone().add(V(0,.0004,-.0008)),p.clone().add(V(side*.16,l*.3,-l*.62)),p.clone().add(V(side*.36,l*.85,-l*.86))],female?.0014:.001,line,()=>out)
      }
    }

    follow.as=0;
    // Brows: centre line, half width and density come from the photos, seven steps from tail to nose.
    finish(.14,.6);const browLine=[];
    for(const [low,high] of [[[46,53,52,65,55],[70,63,105,66,107]],[[276,283,282,295,285],[300,293,334,296,336]]]){
      const six=(q,t)=>{const x=sat(t)*6,i=min(5,x|0);return mix(q[i],q[i+1],x-i)};
      const spot=(t,s,lift)=>{const a=at(low,t),b=at(high,t),n=V(a.x*3,.3,-1).normalize(),w=six(brow[1],t)*(who.bold||1)*(1-.55*ease((t-.86)/.14)-.35*ease((.12-t)/.12));return [a.lerp(b,six(brow[0],t)+w*s).addScaledVector(n,lift),n]};
      sheet(16,4,(u,v)=>spot(mix(.02,.97,u),mix(-.95,.95,v),.0009+.0014*sin(PI*v))[0],(u,v)=>blend(skin,C(who.brow),.72*sin(PI*v)*six(brow[2],mix(.02,.97,u))),false);
      browLine.push(Array.from({length:7},(_,i)=>{const p=spot(1-i/6,0,0)[0];return [abs(p.x),p.y]}));
      for(let i=0;i<900*few;i++){
        const t=rnd()**.92,s=(rnd()+rnd()-1)*1.12;if(rnd()>six(brow[2],t)+.1)continue;
        const [p,n]=spot(t,s,.0014),l=rand(.008,.0145)*(1-.25*t)*(1-.4*s*s),along=spot(t-.12,s*.6,0)[0].sub(spot(t+.1,s,0)[0]).normalize();
        // Hairs rise near the nose, lie flat along the arch and close in towards the middle.
        const flow=along.add(V(0,1.5*ease((t-.62)/.36)+.42*(.1-s)*(1-ease((t-.7)/.3)),-.08)).normalize();
        strand([p,p.clone().addScaledVector(flow,l*.5).addScaledVector(n,.0019),p.clone().addScaledVector(flow,l).addScaledVector(n,.0005)],rand(.0006,.001),vary(C(who.brow),.34),()=>n)
      }
    }
    // Kaien's old scar runs through the brow and on below the eye
    if(index===0){
      const near=(x,y)=>P.reduce((b,p)=>p.z<-.06&&Math.hypot(p.x-x,p.y-y)<Math.hypot(b.x-x,b.y-y)?p:b),line=[[-.077,.196],[-.071,.176],[-.065,.157],[-.0595,.139]],lower=[[-.0475,.101],[-.045,.093],[-.0425,.084]];
      finish(.42,1);for(const q of [line,lower])strand(spline(q.map(([x,y])=>{const p=near(x,y);return V(x,y,p.z-.0026)}),6),.0046,u=>C(0xe0a282),()=>V(-.3,.1,-1).normalize())
    }
    const flesh=bake(parent);

    const {tied,framed,shaved,buzz,cropped,clipped,ruffled,curls,swept,pinned,longHair}=
      makeHair({index,core,size,angle,above,fringe,scalp,grow,lite,made,T,TAU,V,C,sat,mix,ease,rnd,rand,few,curve,who,blend,
        vary,sheet,strand,spline,ridge});
    // Scatter short hairs over the skin, weighted by a growth map.
    function grow(count,growth,hair){
      const total=[],rich=P.map(growth);let sum=0;
      for(const [a,b,c] of F){sum+=(rich[a]+rich[b]+rich[c])*u3.copy(P[b]).sub(P[a]).cross(v3.copy(P[c]).sub(P[a])).length();total.push(sum)}
      for(let i=0;i<count*few;i++){
        const x=rnd()*sum;let l=0,r=total.length-1;while(l<r){const m=l+r>>1;total[m]<x?l=m+1:r=m}
        const [a,b,c]=F[l];let s=rnd(),t=rnd();if(s+t>1){s=1-s;t=1-t}
        const w=f=>f(P[a],N[a])*(1-s-t)+f(P[b],N[b])*s+f(P[c],N[c])*t,p=V(w(q=>q.x),w(q=>q.y),w(q=>q.z));p.lip=0;p.b=w(q=>q.b);
        hair(p,V(w((_,n)=>n.x),w((_,n)=>n.y),w((_,n)=>n.z)).normalize())
      }
    }
    if(beard){
      // [hairs, cheek length, chin length, moustache length, width, share of light hairs]
      const [count,cheek,chin,tash,wide,grey]={4:[13500,.0125,.022,.0165,.0011,.13],5:[13000,.0112,.0235,.0155,.0011,.1],6:[10500,.0042,.012,.0115,.0011,.06],7:[15000,.004,.005,.0062,.0011,.02],
        8:[17000,.0135,.031,.0185,.00115,.12],9:[14000,.0036,.0052,.0056,.0011,.1],10:[24000,.0075,.021,.0205,.0011,.07]}[beard];
      const coat=(who.beard||[who.hair,who.lock,who.tip]).map(C),tache=p=>p.y>.012&&abs(p.x)<.062;
      finish(.16,.6);
      grow(count,p=>p.lip?0:p.b**(beard===8?.75:beard===10?1.9:1.35)*(tache(p)?beard===10?2.6:1.7:1),(p,n)=>{
        const g=sat(p.b*1.15),low=under(p),mouth=tache(p),l=(mouth?tash:mix(cheek,chin,low))*rand(.72,1.12)*mix(.45,1,g);
        const flow=mouth?V(Math.sign(p.x)*(.35+abs(p.x)*17),-1,-.12):V(p.x*mix(1.4,3.2,low)+rand(-.24,.24),-1,-.28-.2*low);
        flow.addScaledVector(n,-flow.dot(n)*.9).normalize();
        const a=p.clone().addScaledVector(n,-.001),b=p.clone().addScaledVector(flow,l*.5).addScaledVector(n,l*mix(.34,.2,low)),c=p.clone().addScaledVector(flow,l).addScaledVector(n,l*mix(.3,.06,low));
        c.x+=rand(-.2,.2)*l;
        const pale=rnd()<grey*(.4+1.2*low*exp(-((p.x/.06)**2))),tone=vary(pale?coat[2]:coat[rnd()<.42?1:0],.22),lean=n.clone().add(V(rand(-.5,.5),rand(-.3,.3),0)).normalize();
        const tips=blend(tone,coat[1],.28);
        strand(l<.007?[a,c]:[a,b,c],wide*rand(.7,1.25)*mix(.7,1,g),u=>blend(tone,tips,u).multiplyScalar(.54+.53*u),()=>lean)
      })
    }
    finish(.13,.6);
    (made?.crop?clipped:{0:tied,1:framed,3:made?longHair:pinned,4:shaved,5:ruffled,6:buzz,7:swept,8:swept,9:curls,10:cropped}[index])();
    const hairs=bake(parent,true);
    const [glasses,phones]=made?[made.glasses,made.phones]:[index===9,index===9];
    let set;if(glasses||phones){headset();set=bake(parent)}
    // What a hat covers stays inside it: hair lies flat, and the forehead gives way in every feeling. The brim sits at .45,
    // a little lower in front (fighters.js). What sits on top of the hair asks how tall it stands.
    const covers=hat&&!hat.bare,press=(v,snug,from)=>{
      v.sub(core).divide(size);const l=v.length(),w=ease((v.y-.1*v.z-from)/(.46-from));
      if(w&&l>snug)v.multiplyScalar(mix(1,snug/l,w));return v.multiply(size).add(core)};
    fit.tall=0;
    if(hat)for(const m of [hairs,set])if(m){
      const at=m.geometry.attributes.position,v=V();
      for(let i=0;i<at.count;i++){
        if(covers){press(v.fromBufferAttribute(at,i),hat.snug??1.03,.2);at.setXYZ(i,v.x,v.y,v.z)}
        else if(Math.hypot(at.getX(i),at.getZ(i)-core.z)<.04)fit.tall=max(fit.tall,at.getY(i)-core.y-size.y)
      }
    }
    const feel=expressive([flesh,hairs]);
    if(!crowned)return {hairs,fit,feel};
    // The queen's crown: five points, pearls on the tips, stones around the band.
    // On pinned hair it sits further back. Under a hat the hair lies flat, and it sits where it does on everyone.
    const high=index===3&&!made&&!covers,seat=high?V(0,.034,.038):V(),fits=high?.9:1,gold=C(0xffc648),deep=C(0x9a6114),peak=u=>abs(cos(2.5*TAU*u))**1.4,at3=(u,v,lift=0)=>{
      const a=TAU*u,r=(.097+.016*v)*fits+lift;return V(r*sin(a),mix(.266,.306+.07*fits*peak(u)*(.8+.2*cos(a)),v)-.012*cos(a),.004-r*1.14*cos(a)).add(seat)};
    finish(.75,-1);
    sheet(80,3,(u,v)=>at3(u,v),(u,v)=>blend(gold,deep,.12+.5*(1-peak(u))*v));
    sheet(60,3,(u,v)=>at3(u,0,.004+.004*sin(PI*v)).add(V(0,.018*v,0)),(u,v)=>v%1?gold:deep);finish(1,.7);
    for(let i=0;i<5;i++)for(const [u,v,s,c] of [[i/5,1,.0085,0xfff8ee],[i/5,.32,.0075,0xe0486e],[(i+.5)/5,.28,.0055,0x7fd8ff]]){
      const q=at3(u,v,v===1?0:.006);sheet(8,5,(a,b)=>V(s*sin(PI*b)*sin(TAU*a),s*cos(PI*b)*(v===1?1:1.35),s*sin(PI*b)*cos(TAU*a)).add(q),C(c))
    }
    return {hairs,fit,feel,crown:bake(parent)};

    // The face follows a feeling: every vertex slides over the skull by where it sits. Hairs move with their roots.
    function expressive(meshes){
      const lids=eyes.map(({d,upper,lower})=>[upper,lower].map(q=>q.map(i=>[d*P[i].x,P[i].y]).sort((a,b)=>a[0]-b[0])));
      const bell=(x,w)=>exp(-((x/w)**2));
      function slide(p,k,f){
        const q=p.clone(),x=abs(p.x),d=p.x<0?-1:1,blur=ease(.5+p.x/.036);
        const get=n=>{const v=f[n]||0;return v.length?mix(v[1],v[0],blur):v},jaw=(f.jaw||0)*.044;
        if(k===FIXED)return q;
        if(k===TEETH||k===JAW){
          // Both rows bend with a smile, so they fill it to the corners
          const c=bell(max(0,corner.x-x),.034);q.y+=c*.016*get('up');q.x+=d*c*.013*get('wide');q.z+=.006*c*max(0,get('wide'));if(k===TEETH)return q
        }
        if(k===JAW||k===TONGUE){q.y-=jaw;q.z+=jaw*.2;if(k===TONGUE&&f.tongue){const s=sat((P[13].z+.057-p.z)/.042);q.z-=.056*s*f.tongue;q.y+=(.025-.042*s**3)*f.tongue}return q}
        const j=d>0?0:1,{eye,front}=eyes[j],[over,below]=lids[j],inEye=((p.x-eye.x)/.0265)**2;
        if(k===BALL){
          const r=Math.hypot(p.x-eye.x,p.y-eye.y),s=1+((f.iris||1)-1)*(1-ease((r-.0119)/.007));
          q.x=eye.x+(p.x-eye.x)*s;q.y=eye.y+(p.y-eye.y)*s;q.z+=front(q.x,q.y)-front(p.x,p.y);return q
        }
        const top=curve(x,over),low=curve(x,below),ahead=ease((-p.z-.025)/.045);
        // Brows, and the forehead and lids they drag along
        const line=browLine[j],tail=line.at(-1)[0],by=curve(x,line),along=sat((x-line[0][0])/(tail-line[0][0]));
        const w=ahead*bell(p.y-by,p.y>by?.034:.02)*(1-ease((x-tail)/.03))*(k===LID||k===RIM?0:ease((p.y-top)/.011));
        const lift=mix(get('inner'),get('outer'),ease(along*1.15-.1)),knit=get('knit');
        q.y+=.0175*lift*w;q.x-=d*.0075*w*knit*(1-along)*ease(x/.014);q.z-=w*(.004*knit*(1-along)+.0025*max(0,-lift));
        q.z+=.0055*knit*ahead*bell(x-.0085,.004)*bell(p.y-line[0][1],.016);
        // Lids slide over the eyeball
        const u=sat((x-over[0][0])/(over.at(-1)[0]-over[0][0])),gap=max(0,top-low),above=k===LID||k!==RIM&&p.y>(top+low)/2;
        // but never past the white of the eye
        const rim=.0172*sqrt(max(0,1-((x-abs(eye.x))/.0262)**2)),wish=above?-gap*(get('shut')+get('slant')*(1-2*u)):gap*get('low');
        const go=above?min(wish,max(0,eye.y+rim-top))*(1-ease((p.y-top)/.032)):max(wish,min(0,eye.y-rim-low))*(1-ease((low-p.y)/.03));
        if(go&&ahead){
          const y=p.y+go;q.y+=go;if(inEye<1)q.z+=front(p.x,y)-front(p.x,p.y);
          if(!k&&inEye<1)q.z=min(q.z,front(p.x,q.y)-.0012)
        }
        // Cheeks rise with a smile or a sneer
        const up=get('up'),cheek=ahead*bell(x-.064,.03)*bell(p.y-.074,.026),puff=max(0,up)+.4*get('sneer');
        q.y+=.009*cheek*puff;q.z-=.0075*cheek*puff;
        if(veiled){q.y-=jaw*.42*ease((.085-p.y)/.13)*ahead;return q}
        // Mouth: corners, then the jaw, then each lip
        const cy=corner.y,cx=corner.x,r=Math.hypot(x-cx,p.y-cy),c=ahead*bell(r,.034),part=1-bell(r,.012);
        const upper=k===UPPER||k!==LOWER&&p.y>seam(x),wide=get('wide');
        q.x+=d*c*.0165*wide;q.y+=c*.021*up;q.z+=c*(.01*max(0,wide)-.004*max(0,-wide));
        const edge=.42*bell(r,.03),down=upper&&x<cx||p.y>=cy&&x>=cx?0:ease(max(0,atan2(cy-p.y,x-cx))/(PI*.5))*ease(r/(.75*cx));
        const drop=jaw*(edge+(1-edge)*(x<cx&&!upper?ease(r/(.75*cx)):down))*ease((-p.z+.012)/.07);
        q.y-=drop;q.z+=drop*.2;
        const show=ahead*part*bell(max(0,x-.012),.03);
        if(upper)q.y+=.0125*get('sneer')*show*bell(p.y-seam(x),.03);
        else q.y-=.0115*get('drop')*show*bell(p.y-seam(x),.022);
        return q
      }
      const parts=meshes.map(m=>{
        const g=m.geometry,kin=m.kin,[at,normal,color]=['position','normal','color'].map(n=>g.attributes[n]),list=[],roots=[],number=new Map(),bare=[],index=g.index.array;
        // Only what can move is worth the work: the front of the head, up to the hairline
        for(let i=0;i<at.count;i++){
          const o=kin[3*i+1],y=at.array[3*o+1];if(kin[3*o]===FIXED||at.array[3*o+2]>0||y>.235)continue;
          if(!number.has(o)){number.set(o,roots.length);roots.push(o)}
          list.push(i,number.get(o));if(!kin[3*i+2])bare.push(i)
        }
        return {at,normal,color,rest:[at,normal,color].map(a=>a.array.slice()),now:new Float32Array(3*roots.length),faces:index.filter((_,i)=>!kin[3*index[i-i%3]+2]),kin,list,roots,bare}
      });
      // Where one feeling takes the face. It pauses often, so a game can prepare it over many frames.
      const goals={},heat=C(0xd8452e);
      function* prepare(name){
        const f=FEELINGS[name],out=[];
        for(const {rest:[pos,nor,col],kin,list,roots,bare,faces} of parts){
          const move=new Float32Array(3*roots.length),p=V(),n=V(),a=V(),b=V(),c=C(0);
          for(let i=0;i<roots.length;i++){
            const o=roots[i];p.fromArray(pos,3*o);const q=slide(p,kin[3*o],f);if(covers)press(q,1.06,.34);q.sub(p).toArray(move,3*i);if(i%900===899)yield
          }
          if(!bare.length){out.push({move});continue}
          yield;
          const xyz=pos.slice(),sum=new Float32Array(pos.length),shine=new Float32Array(3*bare.length),blush=new Float32Array(3*bare.length);
          for(let i=0;i<list.length;i+=2)for(let e=0;e<3;e++)xyz[3*list[i]+e]+=move[3*list[i+1]+e];
          for(let i=0;i<faces.length;i+=3){
            n.fromArray(xyz,3*faces[i]);a.fromArray(xyz,3*faces[i+1]).sub(n);b.fromArray(xyz,3*faces[i+2]).sub(n);a.cross(b);
            for(let e=0;e<3;e++){const k=3*faces[i+e];sum[k]+=a.x;sum[k+1]+=a.y;sum[k+2]+=a.z}
          }
          yield;
          bare.forEach((i,j)=>{
            const k=3*i,l=Math.hypot(sum[k],sum[k+1],sum[k+2]);for(let e=0;e<3;e++)shine[3*j+e]=l?sum[k+e]/l:nor[k+e];
            // Blood rises into bare skin: cheeks, nose and forehead
            c.fromArray(col,k);p.fromArray(pos,k);
            if(f.flush&&!veiled&&!kin[k])c.lerp(heat,f.flush*.55*max(bell(abs(p.x)-.062,.034)*bell(p.y-.078,.03),bell(p.x,.022)*bell(p.y-.085,.03),.7*bell(p.x,.07)*bell(p.y-.205,.03))*sat((-p.z-.04)/.04));
            c.toArray(blush,3*j)
          });
          out.push({move,shine,blush})
        }
        goals[name]=out
      }
      const waiting=Object.keys(FEELINGS);
      let shown='',left=0,work=null;
      return (name,dt=0)=>{
        if(!FEELINGS[name])name='calm';
        if(dt>0&&(work||waiting.length)){
          if(!work){const next=waiting.shift();if(!goals[next])work=prepare(next)}
          if(work?.next().done)work=null
        }
        if(name!==shown){shown=name;left=.22}
        if(left<=0)return;
        if(!goals[name]){const all=prepare(name);while(!all.next().done);}
        left=dt>0?left-dt:0;const k=left<=0?1:1-exp(-20*dt);
        parts.forEach(({at,normal,color,rest,now,list,bare},n)=>{
          const {move,shine,blush}=goals[name][n],xyz=at.array,pos=rest[0];
          for(let i=0;i<now.length;i++)now[i]+=(move[i]-now[i])*k;
          for(let i=0;i<list.length;i+=2){const v=3*list[i],o=3*list[i+1];xyz[v]=pos[v]+now[o];xyz[v+1]=pos[v+1]+now[o+1];xyz[v+2]=pos[v+2]+now[o+2]}
          at.needsUpdate=true;if(!shine)return;
          for(const [a,to] of [[normal,shine],[color,blush]]){
            const v=a.array;bare.forEach((i,j)=>{for(let e=0;e<3;e++)v[3*i+e]+=(to[3*j+e]-v[3*i+e])*k});a.needsUpdate=true
          }
        })
      }
    }

    // Arda keeps his round glasses and his studio headphones on.
    function headset(){
      const frame=C(0x17171a),pad=C(0xb9b3ac),shell=C(0x1d1d21);
      finish(.45,.04);
      const rims=glasses&&eyes.map(({d,eye})=>{
        const c=V(eye.x*1.03,eye.y-.003,eye.z-.047),r=.0355;
        tube(Array.from({length:29},(_,i)=>c.clone().add(V(r*cos(TAU*i/28),r*.94*sin(TAU*i/28),.5*(r*cos(TAU*i/28)*d)**2/.06))),.0026,frame,6);
        // The arm runs from the hinge back over the ear.
        tube([c.clone().add(V(d*r,.008,.001)),V(d*(size.x-.004),c.y+.012,-.07),V(d*(size.x+.002),earY+.034,.0)],.002,frame,5);
        return c
      });
      if(rims)tube([rims[0].clone().add(V(-.034,.012,.002)),V(0,rims[0].y+.017,rims[0].z-.012),rims[1].clone().add(V(.034,.012,.002))],.0026,frame,6);
      if(!phones)return;
      // Open-backed cups with velour pads, and a band over the curls.
      for(const d of [1,-1]){
        sheet(28,5,(u,v)=>{
          const k=Math.round(v*5),r=[.03,.05,.054,.052,.05,0][k],x=[.004,.004,.016,.034,.046,.048][k],a=TAU*u;
          return V(d*(size.x-.008+x),earY+.004+r*1.12*cos(a),.014+r*.92*sin(a))
        },(u,v)=>{const k=Math.round(v*5);finish(k<3?.03:.5,k<3?.34:.04);return k<3?blend(pad,C(0x6d6863),k===1?.5:0):blend(shell,C(0x55555c),k===4?.5:0)});
        // The yoke that holds the cup
        tube([V(d*(size.x+.036),earY+.004-.058,.014),V(d*(size.x+.05),earY+.004,.014),V(d*(size.x+.036),earY+.004+.058,.014),V(d*(size.x+.026),earY+.09,.014)],.0042,shell,6)
      }
      finish(.3,.04);
      const top=core.y+size.y+.062,side=size.x+.026;
      tube(Array.from({length:25},(_,i)=>{const a=mix(-1.32,1.32,i/24);return V(side*sin(a)/sin(1.32),earY+.09+(top-earY-.09)*(cos(a)-cos(1.32))/(1-cos(1.32)),.014)}),v=>.0058+.003*sin(PI*v),shell,7)
    }
    }
  }
  return {head}
}
