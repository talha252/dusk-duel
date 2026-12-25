/* Everyone's face, hands and clothes. The friends start from their own proportions, skin tones and
   beards (FACES, below). Kaien and Yura wear a face averaged from all of them, and Ren wears a mask.
   Skin is one smooth mesh. Brows, lashes, beards and hair are drawn strand by
   strand, so the detail is geometry and both renderers show it. */
// How far each part of a face moves, for every feeling. [a, b] sets the fighter's left and right side apart.
// inner and outer lift the ends of the brows, knit draws them together. shut and low close the lids from above and
// below (1 meets in the middle, less than 0 opens them wide), slant closes the inner corners first. iris scales the iris.
// jaw opens the mouth, up and wide pull its corners, sneer and drop bare the upper and lower teeth.
const FEELINGS={
  calm:{},
  stern:{inner:-.55,outer:.3,knit:.6,slant:.25,shut:.1,low:.1},
  angry:{inner:-1.15,outer:.95,knit:1.2,slant:.45,shut:.08,low:.22,iris:.88,up:-1.05,wide:.4,sneer:.6,drop:.85,jaw:.05,flush:.45},
  smug:{inner:[-.35,.75],outer:[-.1,1.35],shut:[.38,.02],low:.25,up:[.35,1.25],wide:[0,.6],sneer:[0,.35]},
  proud:{inner:.35,outer:1.15,shut:.22,up:.75,wide:.3},
  grin:{inner:.35,outer:.5,low:.35,up:1,wide:.75,jaw:.16,sneer:.35,drop:.15},
  rage:{inner:-1.35,outer:1.2,knit:1.3,slant:.4,shut:-.35,low:-.1,iris:.72,jaw:.95,up:-.1,wide:.75,sneer:1.25,drop:1,flush:.75},
  grit:{inner:-1,outer:.4,knit:1,slant:.25,shut:.2,low:.4,jaw:.12,up:-.25,wide:1.15,sneer:1.05,drop:1.15,flush:.3},
  pain:{inner:[-.9,-.5],outer:[-.5,-.1],knit:1.2,shut:[.6,.42],low:[.4,.3],jaw:.6,up:-.7,wide:.8,sneer:1.1,drop:.9,flush:.35},
  shock:{inner:1.5,outer:1.35,shut:-1.15,low:-.7,iris:.62,jaw:1.25,up:-.25,wide:-.75},
  worry:{inner:1.35,outer:-.75,knit:.6,shut:-.35,slant:-.2,low:-.1,iris:.85,jaw:.12,up:-1,wide:.35,sneer:.1,drop:.6},
  aim:{inner:[-.9,-.2],outer:[-.5,.8],knit:.6,shut:[.62,-.1],low:[.36,.15],up:[.5,-.1],wide:[.45,-.1],sneer:[.35,0]},
  joy:{inner:.95,outer:1.15,shut:.12,low:.52,jaw:.85,up:1.25,wide:1.15,sneer:.75,flush:.2},
  gloat:{inner:-1.05,outer:1.15,knit:1,slant:.45,shut:.05,low:.35,iris:.88,jaw:.3,up:1.3,wide:1.2,sneer:.85,drop:.5,flush:.3},
  yawn:{inner:1.1,outer:.6,shut:.62,low:.36,jaw:1.45,up:-.3,wide:-.3},
  serene:{inner:.2,outer:.25,shut:.95,up:.3},
  sleep:{inner:.5,outer:-.1,shut:.8,low:.18,jaw:.28,up:.15,wide:-.2},
  out:{inner:[1.2,.3],outer:[-.4,.9],shut:[.75,-.7],low:[.2,-.4],iris:.55,jaw:.8,up:-.5,wide:.2,drop:.5,tongue:1}
};
// made is the look of a fighter from the admin panel: a face measured from a photo, colours, and the number of the
// guest whose hair, beard and clothes to use. Everything else follows from those. outfit comes from the market, see goods.js.
function createPerson(index,mat,lite=false,made=null,outfit=null){
  const T=THREE,{sin,cos,min,max,abs,sqrt,PI,exp,acos,atan2}=Math,TAU=PI*2,
    V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),
    sat=x=>max(0,min(x,1)),mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=sat(x);return x*x*(3-2*x)};
  let seed=9173*index+11;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647,rand=(a,b)=>mix(a,b,rnd());
  // The CPU renderer gets coarser sheets and fewer, wider hairs.
  const few=lite?.3:1,thick=lite?1.75:1;
  // Piecewise curve through [x, value] pairs
  const curve=(x,q)=>{let k=1;while(k<q.length-1&&q[k][0]<x)k++;return mix(q[k-1][1],q[k][1],sat((x-q[k-1][0])/(q[k][0]-q[k-1][0])))};
  // The faces were measured before the first three got theirs. Later ones follow in order.
  const face=index<3?index+5:index<8?index-3:index;
  const deep=(c,k)=>C(c).multiplyScalar(k),between=(a,b,t)=>C(a).lerp(C(b),t);
  // Light catches fair hair more than dark hair: black hair with pale tips would turn grey.
  const glint=made?.1+.14*sat(((made.hairTone>>16&255)*.2126+(made.hairTone>>8&255)*.7152+(made.hairTone&255)*.0722)/130):0;
  const who=made?{skin:made.skin,flush:between(made.skin,0xc8503c,.3),shade:between(made.skin,0x4a1e14,.45),lip:made.lip,brow:made.brow,
    iris:[C(made.iris),deep(made.iris,.35)],hair:deep(made.hairTone,.75),lock:between(made.hairTone,0xffffff,.3*glint),tip:between(made.hairTone,0xffe2c4,glint),silver:between(made.hairTone,0xffe2c4,glint),
    beard:[deep(made.beardTone,.8),between(made.beardTone,0xffffff,.05),between(made.beardTone,0xffe2c4,.25)],lash:made.lashes?.0078:.0036,ear:1.02}:[
    // Merve: dark curls pinned up high and falling over one side, full brows, brown eyes under winged liner.
    {skin:0xe8b397,flush:0xdd8b76,shade:0x98583f,lip:0xc06a62,brow:0x2c1c14,iris:[0x5e3d28,0x22130c],bold:1.22,wing:1,
      hair:0x1e130f,lock:0x483028,tip:0x80604f,lash:.0078,ear:.94},
    {skin:0xecb395,flush:0xe08a72,shade:0x9d5b46,lip:0xc4706a,brow:0x2b1c16,iris:[0x452c20,0x1a0f0b],
      hair:0x2a1c16,lock:0x4d382c,tip:0xb09c8a,lash:.0036,ear:1.08},
    {skin:0xeeb698,flush:0xe58c76,shade:0xa0604a,lip:0xd07a72,brow:0x2e1e17,iris:[0x8b9aa0,0x3b484e],
      hair:0x1f1612,lock:0x4a3426,tip:0x94704f,lash:.0036,ear:1.04},
    {skin:0xecb394,flush:0xdf8b75,shade:0x9f5f49,lip:0xc9756c,brow:0x211713,iris:[0x5c412d,0x27180f],
      hair:0x1f1613,lock:0x33251f,tip:0x4d3a30,lash:.0034,ear:1.02},
    {skin:0xf0b99b,flush:0xe58f7b,shade:0xa5654e,lip:0xd4807a,brow:0x1f1512,iris:[0x593826,0x24140d],
      hair:0x0f0c0b,lock:0x231b18,tip:0x5a4b41,lash:.004,ear:1.12},
    {skin:0xc98a63,flush:0xb8664b,shade:0x6d3d2c,lip:0xa86052,brow:0x15110f,iris:[0xd08a35,0x4a2409],
      hair:0x12100f,lock:0x2b2623,tip:0x77706a,lash:.0036,ear:1.04},
    {skin:0xc98563,flush:0xb9614c,shade:0x733e2e,lip:0xa95a52,brow:0x1c1210,iris:[0x86e6f7,0x1c7f9c],
      hair:0x15100f,lock:0x2f2420,tip:0x55453b,lash:.0088,ear:.9},{skin:0xc98563},
    // Haluk: a tall auburn sweep, heavy brows and a full red beard. Arda: loose dark curls shot with silver, stubble.
    {skin:0xeab596,flush:0xe0907a,shade:0x9f5f49,lip:0xc97a70,brow:0x4a2413,iris:[0x8fb0c4,0x2f4658],bold:1.5,
      hair:0x3f2014,lock:0x7a4022,tip:0xc07a40,beard:[0x7d3517,0xad5522,0xe09a55],lash:.0036,ear:1.02},
    {skin:0xdca585,flush:0xcf8068,shade:0x8a5440,lip:0xb86a62,brow:0x1c1512,iris:[0x6a4426,0x24140b],bold:1.25,
      hair:0x120f10,lock:0x2f2826,tip:0x5c5048,silver:0xc9c6c6,lash:.0036,ear:1},
    // Sanjar: a high bare forehead under short hair, a dense dark beard with a few grey hairs at the chin.
    {skin:0xebbaa1,flush:0xdd8a78,shade:0x96583f,lip:0xc0635c,brow:0x2a1b13,iris:[0x4a2f1f,0x180d08],bold:.82,
      hair:0x1d1511,lock:0x3a2a20,tip:0x6b5340,beard:[0x150f0c,0x2b1d15,0xa89a8c],lash:.0036,ear:1.06}
  ][face],twin=made?made.twin:index===4||index===7||index===9;
  // What someone wears decides the cut. An outfit from the market replaces it.
  const cut=outfit?.cut||{3:'tee',4:'hoodie',5:'shirt',6:'parka',7:'coat'}[index]||'jacket',
    jacket=['parka','coat','jacket'].includes(cut),hoodie=cut==='hoodie',sailor=cut==='coat';
  const skin=C(who.skin),flush=C(who.flush),shade=C(who.shade),lip=C(who.lip),white=C(0xffffff);
  const blend=(a,b,t)=>a.clone().lerp(b,sat(t)),vary=(c,k)=>c.clone().multiplyScalar(1+rand(-k,k));

  // One buffer for everything rigid. Skin gathers smooth normals, strands bring their own.
  // finish() sets the shine and kind of what is drawn next. See livingMaterial in fighters.js.
  let pos=[],tint=[],norm=[],aux=[],idx=[],coat=[.05,.1],starts=[],kin=[],own=0,root=-1;
  const finish=(shine,kind)=>coat=[shine,kind];
  const vert=(p,c,n)=>{pos.push(p.x,p.y,p.z);tint.push(c.r,c.g,c.b);norm.push(n?n.x:0,n?n.y:0,n?n.z:0);aux.push(...coat);kin.push(own,root<0?pos.length/3-1:root,n?1:0);return pos.length/3-1};
  const u3=V(),v3=V(),w3=V();
  function tri(a,b,c){
    u3.fromArray(pos,3*a);v3.fromArray(pos,3*b).sub(u3);w3.fromArray(pos,3*c).sub(u3);v3.cross(w3);
    for(const k of [a,b,c]){norm[3*k]+=v3.x;norm[3*k+1]+=v3.y;norm[3*k+2]+=v3.z}
    idx.push(a,b,c)
  }
  function bake(parent,loose=false){
    if(loose){
      const cut=starts.map((a,i)=>idx.slice(a,starts[i+1]));for(let i=cut.length;i>1;){const j=rnd()*i--|0;[cut[i],cut[j]]=[cut[j],cut[i]]}
      idx=idx.slice(0,starts[0]);for(const c of cut)for(const k of c)idx.push(k)
    }
    starts=[];
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.setAttribute('aux',new T.Float32BufferAttribute(aux,2));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.normalizeNormals();
    g.setIndex(idx);pos=[];tint=[];norm=[];aux=[];idx=[];finish(.05,.1);
    const m=new T.Mesh(g,mat);m.kin=kin;kin=[];m.castShadow=m.receiveShadow=true;parent.add(m);return m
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
    const n=path.length-1,side=V();let l,r;starts.push(idx.length);root=pos.length/3;
    path.forEach((p,k)=>{
      const o=out(p,k/n),c=tone.isColor?tone:tone(k/n);
      if(k===n){idx.push(l,r,vert(p,c,o));root=-1;return}
      side.copy(path[k+1]).sub(path[max(0,k-1)]).cross(o).setLength(width*thick*(1-(k/n)**3)/2);
      const a=vert(p.clone().sub(side),c,o),b=vert(p.clone().add(side),c,o);
      if(k)idx.push(l,r,b,l,b,a);l=a;r=b
    })
  }
  const spline=(q,n)=>new T.CatmullRomCurve3(q.map(p=>p.isVector3?p:V(...p)),false,'centripetal').getPoints(n);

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
    for(let i=0,j=0;i<raw.length;i+=3,j+=4)put(V(raw[i]/1e4,raw[i+1]/1e4,raw[i+2]/1e4),i<1404?[paint[j]/200,paint[j+1]/200,paint[j+2]/200]:[1,1,1],i<1404&&(made||index!==3&&index!==1)?paint[j+3]/255:0);
    for(let i=0;i<list.length;i+=3)F.push([list[i],list[i+1],list[i+2]]);
    const at=(q,t)=>{const x=sat(t)*(q.length-1),k=min(q.length-2,x|0);return P[q[k]].clone().lerp(P[q[k+1]],x-k)};

    // Skull: carry the outline of the face back over an ellipsoid.
    const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
      core=V(0,.127,.012),size=V([.122,.1265,.128,.122,.124,.124,.121,0,.123,.124,.1225][k0],[.15,.141,.167,.143,.168,.148,.148,0,.152,.156,.187][k0],.156),fade=[1,1,.75,.25,0,0,0,0],
      dome=[.1,.24,0,.12,0,.1,.1,0,.1,.08,.06][k0],jowl=[.003,.0095,.009,.009,.018,.01,.004,0,.011,.012,.006][k1],reach0=[.022,.045,.07];
    const polar=oval.map(i=>{const q=P[i].clone().sub(core).divide(size),l=q.length();return [acos(-q.z/l),atan2(q.y,q.x),l]});
    const over=(t,f,k)=>{const q=V(sin(t)*cos(f),sin(t)*sin(f),-cos(t)).multiplyScalar(k);q.x*=1-dome*max(0,q.y)**2;return q.multiply(size).add(core)};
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
    if(!lite){
      const fine=F.flatMap(([a,b,c])=>{const x=middle(a,b),y=middle(b,c),z=middle(c,a);return [[a,x,z],[x,b,y],[z,y,c],[x,y,z]]});
      F.length=0;F.push(...fine);N=normals()
    }
    // Nostrils: hollow and dark, where the photos show them.
    const nostrils=[[239,238,60,20],[459,458,290,250]].map(q=>q.reduce((s,i)=>s.add(P[i]),V()).multiplyScalar(.25).add(V(0,-.0012,0)));
    P.forEach((p,i)=>{p.hole=0;for(const h of nostrils)p.hole=max(p.hole,exp(-((p.distanceTo(h)/.0058)**2)));if(veiled)p.hole=0;p.addScaledVector(N[i],-.0045*p.hole)});

    // How hollow each point is, from its neighbours. Hollows darken, ridges catch light.
    const sum=P.map(()=>V()),links=P.map(()=>0),reach=P.map(()=>0);
    for(const f of F)for(let k=0;k<3;k++){const a=f[k],b=f[(k+1)%3],l=P[a].distanceTo(P[b]);sum[a].add(P[b]);links[a]++;reach[a]+=l;sum[b].add(P[a]);links[b]++;reach[b]+=l}
    const hollow=P.map((p,i)=>sum[i].multiplyScalar(1/links[i]).sub(p).dot(N[i])/(reach[i]/links[i]));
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
    const wash=[[4,.021,flush,.2],[205,.032,flush,.16],[425,.032,flush,.16],[9,.03,white,.04]],dark=C(0x240d08);
    const tones=P.map((p,i)=>{
      const c=toned(p),h=hollow[i];
      if(!p.b)for(const [k,r,q,s] of wash)c.lerp(q,s*exp(-(p.distanceToSquared(P[k])/(r*r))));
      c.lerp(shade,sat(h*1.5)*.42);c.lerp(white,sat(-h)*.08);
      if(p.lip)c.lerp(lip,p.lip*.34);
      c.lerp(dark,.93*p.hole);
      if(p.cloth)return blend(C(index?0x2a2944:0x7c1a12),C(index?0x5c5a86:0xd9402a),.35+.5*ridge(75*p.y+11*abs(p.x)));
      const s=scalp(p);if(s>.01)c.lerp(index===4?blend(skin,C(0x6f5d55),.8):blend(C(who.hair),skin,index===5?.16*(1-ease((p.y-.17)/.08)):0),s);
      return c
    });
    const id=P.map((p,i)=>{if(p.cloth)finish(.03,.2);else finish(p.lip>.5?.5:mix(mix(.3,.42,exp(-((p.x/.035)**2))*sat((p.y+.01)/.04)),.1,max(p.b,scalp(p))),1);own=p.side||0;return vert(p,tones[i])});own=0;
    for(const [a,b,c] of F)tri(id[a],id[b],id[c]);

    // Mouth: lips turn into a dark hollow with teeth and a tongue. At rest the lips hide them.
    finish(.3,.7);
    if(!veiled){
      const rings=[.001,.015].map(z=>rim.map((p,i)=>{own=i%10?i<10?UPPER:LOWER:0;return vert(p.clone().add(V(0,0,z)),C(z<.01?0x5a221d:0x32100e))}));own=JAW;
      const inside=vert(V(0,seam(0)-.004,P[13].z+.055),C(0x1c0706));own=0;
      for(let i=0;i<20;i++){const k=(i+1)%20,[a,b]=rings;tri(a[i],b[i],b[k]);tri(a[i],b[k],a[k]);tri(b[i],inside,b[k])}
      const lipZ=x=>curve(abs(x),rim.slice(0,6).reverse().map(p=>[abs(p.x),p.z])),wide=corner.x*.95,gum=C(0xa8433f),tooth=C(0xf4ead8);
      finish(.75,.7);
      for(const [kind,top,gap] of [[TEETH,.0145,.007],[JAW,-.0165,.0095]]){own=kind;
        sheet(60,4,(u,v)=>{const x=wide*(2*u-1);return V(x,seam(0)+top*(1-(kind===JAW?1.5:1.75)*v),lipZ(x)+gap+.0015*sin(PI*v))},
          (u,v)=>v<.3?gum:tooth.clone().multiplyScalar(.62+.38*sat(abs(sin(PI*(u*10+(kind===JAW?.5:0))))*3)),false)}
      own=TONGUE;finish(.6,.7);
      sheet(16,8,(u,v)=>V(.021*sin(PI*v)*cos(TAU*u),seam(0)-.021+.0065*sin(PI*v)*sin(TAU*u),P[13].z+.036-.021*cos(PI*v)),(u,v,p)=>blend(C(0xd96a68),C(0x8a2f33),abs(p.x)<.0025?.6:.1));
      own=0
    }

    // Ears: rim, groove, inner ridge, hollow
    const shell=[[0,.04],[.011,.053],[.026,.057],[.041,.05],[.049,.034],[.049,.014],[.042,-.006],[.03,-.024],[.019,-.04],[.006,-.044],[-.003,-.033],[.001,-.012],[.003,.014]],
      folds=[[.9,-.012,.2],[1.02,-.002,0],[1.01,.0075,0],[.91,.0095,.05],[.8,.0025,.5],[.66,.0062,.1],[.5,0,.55],[.28,-.0055,.85],[0,-.0065,1]],earY=[.083,.062,.083,.076,.071,.08,.08,0,.08,.08,.08][k0];
    finish(.22,1);own=FIXED;
    for(const d of [1,-1])sheet(26,8,(u,v)=>{
      const q=u*13,i=q|0,f=q-i,[s,t]=[0,1].map(c=>mix(shell[i%13][c],shell[(i+1)%13][c],f)),[k,h]=folds[Math.round(v*8)];
      return V(d*(size.x-.0035+(h+(.004+(s-.012)*k)*.42)*who.ear),earY+(.006+(t-.006)*k)*who.ear*.86,.006+(.016+(s-.016)*k)*who.ear*.92)
    },(u,v)=>blend(blend(skin,flush,.4),shade,folds[Math.round(v*8)][2]));

    // Eyes: pupil, iris, white. A shadow falls from the upper lid.
    for(const {d,upper,lower,lid,eye,front} of eyes){
      const rings=[0,.0043,.0047,.0075,.0099,.0109,.0119,.0165,.0208],lidY=x=>curve(d*x,[...upper].reverse().map(i=>[d*P[i].x,P[i].y]).sort((a,b)=>a[0]-b[0]));
      const [light,deep]=who.iris.map(C),pupil=C(0x080504),ball=C(0xebe1d9),wet=C(0xd5938a);
      finish(.8,.7);own=BALL;
      sheet(32,8,(u,v)=>{
        const r=rings[Math.round(v*8)],wide=mix(1,1.24,sat((r-.0119)/.008)),x=eye.x+r*wide*cos(TAU*u),y=eye.y+r*sin(TAU*u);return V(x,y,front(x,y))
      },(u,v,p)=>{
        const k=Math.round(v*8),spoke=.5+.5*sin(32*TAU*u*.36+index);
        const c=k<2?pupil.clone():k===2?deep.clone():k===3?blend(light,deep,.1+.35*spoke):k===4?blend(light,deep,.35+.35*spoke):k===5?blend(deep,pupil,.55):blend(ball,wet,sat((abs(p.x-eye.x)-.0145)/.009)*.85);
        return c.multiplyScalar(mix(1,.42,ease((p.y-lidY(p.x)+.0078)/.009)))
      });
      finish(0,.7);
      for(const [x,y,r] of [[-.0034,.0036,.0023],[.0036,-.0032,.001]]){
        const m=vert(V(eye.x+x,eye.y+y,front(eye.x+x,eye.y+y,.0009)),white,V(0,.3,-1));let last;
        for(let i=0;i<=8;i++){const e=vert(V(eye.x+x+r*cos(TAU*i/8),eye.y+y+r*sin(TAU*i/8),front(eye.x+x,eye.y+y,.0009)),white,V(0,.3,-1));if(i)idx.push(m,last,e);last=e}
      }
      // Lash line, lashes, the wet lower rim and the fold above the lid
      own=LID;const line=C(0x24140f),out=V(0,.2,-1).normalize(),female=soft,heavy=female?1:.6,wing=who.wing?.0062:0;
      sheet(16,1,(u,v)=>{const p=at(upper,u);return V(p.x+d*(.003*heavy+wing)*v*(1-u)**4,p.y+.55*wing*v*(1-u)**4+(.0008+.0027*heavy*sin(PI*min(1,u*.8+.16)))*v-.0006,p.z-.0009)},line,false);
      finish(.7,1);own=RIM;
      sheet(16,1,(u,v)=>{const p=at(lower,u);return V(p.x,p.y+mix(.0012,-.0006,v),p.z-.0004)},(u,v)=>blend(blend(skin,wet,.7),shade,v*.35),false);
      finish(.2,1);own=LID;
      const shut=u=>.52+.12*sin(PI*u);
      sheet(18,3,(u,v)=>{const a=at(upper,u),b=at(lid,u),p=a.clone().lerp(b,shut(u)+(v-.5)*.34*sin(PI*min(1,u*1.05+.02)));p.z-=.0011*(v===1||v===0?.3:1);return p},(u,v)=>{
        return blend(toned(P[lid[4]]),shade,(v>.2&&v<.8?.62:.06)*sin(PI*mix(.1,.9,u))**.5)},false);
      finish(.1,.6);
      for(let i=0;i<(female?26:18);i++){
        const u=(i+.5)/(female?26:18),p=at(upper,u),side=p.x-eye.x,l=who.lash*(.6+.55*sin(PI*(1-u)**.7))*rand(.85,1.15);
        strand([p.clone().add(V(0,.0004,-.0008)),p.clone().add(V(side*.16,l*.3,-l*.62)),p.clone().add(V(side*.36,l*.85,-l*.86))],female?.0014:.001,line,()=>out)
      }
    }

    own=0;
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
        strand(l<.007?[a,c]:[a,b,c],wide*rand(.7,1.25)*mix(.7,1,g),u=>blend(tone,coat[1],u*.35),()=>lean)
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
        // Crests face the sky and catch light, troughs fall into shade.
        strand(q,width*rand(.7,1.25),u=>tone(u).multiplyScalar(1+light),(p,k)=>{const u=k*long;return out(p).add(jitter).add(V(0,2.2*swing(u)*turn*cos(own+turn*u),0)).normalize()})
      }
    }
    function crown(x,z){return core.y+size.y*sqrt(max(0,1-(x/size.x)**2-((z-core.z)/size.z)**2))}
    // Short hair over the scalp: count, length range, width range, direction, two colours
    function crop(count,growth,[l0,l1],[w0,w1],way,a,b,stand=.4){
      grow(count,growth,(p,n)=>{
        const soft=mix(.35,1,ease(growth(p)*1.3)),l=rand(l0,l1)*soft,flow=way(p);flow.addScaledVector(n,-flow.dot(n)).normalize();
        const root=p.clone().addScaledVector(n,-.001),tip=p.clone().addScaledVector(flow,l).addScaledVector(n,l*stand);
        strand(l<.01?[root,tip]:[root,p.clone().addScaledVector(flow,l*.45).addScaledVector(n,l*stand*1.1),tip],rand(w0,w1)*mix(.7,1,soft),vary(blend(a,b,rnd()),.17),()=>n)
      })
    }

    // Kaien ties his hair up under the hat. Yura's frames her face inside the hood.
    function tied(){crop(1900,p=>scalp(p),[.012,.024],[.0014,.0026],p=>V(p.x*.5,.8,1),C(who.hair),C(who.lock),.3)}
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
  }
  }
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
      const w=curve(y,rows.map(r=>[r[0],r[1]])),z=curve(y,rows.map(r=>[r[0],r[2]])),q=2/2.35,x=sin(a),c=cos(a);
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
  // Bare arms with real hands. Fingers wrap a grip along the local x axis, thumb towards the blade.
  function limb(upper,fore,hand,d){
    const m=wear.arm,shirt=cut!=='tee'&&!wear.short,rich=wear.print?2:1,flex=(rows,cols,parent,tone,wrinkle)=>{
      sheet(cols,rows.length*2,(u,v)=>{
        const y=rows[0][0]+(rows.at(-1)[0]-rows[0][0])*v,r=curve(-y,rows.map(q=>[-q[0],q[1]])),a=TAU*u,f=wrinkle?wrinkle(a,y):0;
        return V((r+f)*sin(a),y,(r*1.04+f)*cos(a))
      },tone)
    };
    const flesh=(u,v)=>(finish(.24,1),blend(skin,shade,.1+.12*max(0,cos(TAU*u))+.1*(v>.9))),creases=(a,y)=>.0068*ridge(a+(shirt?21:15)*y+.9*sin(a-1)+index)*sat((.05-y)/.09)+.003*ridge(1.5*a-31*y)*sat((-.04-y)/.08),weave=(u,v,p)=>fabric(.36+creases(TAU*u,p.y)*70,wear.print?.(atan2(sin(TAU*u),cos(TAU*u)),p.y,'arm',d));
    if(!shirt)flex([[.05,.03],[.03,.06*m],[0,.071*m],[-.08,.068*m],[-.15,.067*m],[-.23,.058*m],[-.3,.051*m],[-.343,.052*m],[-.372,.034*m]],14,upper,flesh);
    const s=index>3||index<3?1:.8,hem=-.165;
    flex(shirt?[[.098,.004],[.09,.045],[.068,.072],[.03,.089],[-.02,.093],[-.1,.091],[-.2,.088],[-.29,.086],[-.345,.085],[-.375,.06]]
      :[[.096*s,0],[.088*s,.044*s],[.066*s,.07*s],[.03,.086*s],[-.02,.091*s],[-.1,.095*s],[hem+.012,.103*s],[hem,.104*s]],26*rich,upper,weave,creases);
    if(!shirt){sheet(20,2,(u,v)=>{const a=TAU*u,r=.104*s+[.0005,.004,-.006][Math.round(v*2)];return V(r*sin(a),hem+[.014,.002,.004][Math.round(v*2)],r*1.04*cos(a))},(u,v)=>fabric([.25,.75,.05][Math.round(v*2)]))}
    bake(upper);
    flex([[.034,.026],[.015,.047*m],[-.03,.055*m],[-.09,.057*m],[-.16,.05*m],[-.22,.042*m],[-.275,.037*m],[-.305,.037*m]],14,fore,(u,v,p)=>shirt&&p.y>-.1?weave(u,v,p):flesh(u,v)); // a sleeve stays a sleeve when the elbow opens
    if(shirt){
      flex([[.04,.05],[.01,.083],[-.05,.084],[-.085,.08]],22*rich,fore,(u,v,p)=>fabric(.36+creases(TAU*u,p.y)*70,wear.print?.(atan2(sin(TAU*u),cos(TAU*u)),p.y-.343,'arm',d)),creases);
      for(const y of [-.078,-.1])sheet(18,4,(u,v)=>{const a=TAU*u,r=.079+.011*sin(PI*v)+.002*ridge(3*a+30*y);return V(r*sin(a),y-.024*(v-.5),r*cos(a))},(u,v)=>fabric(.25+.6*sin(PI*v)))
    }
    // Forearm guard: laced leather, or linen wraps for the twin blades
    const cover=C(wear.guard),wrap=index===4,y0=-.125,y1=-.262;
    sheet(18,wrap?14:6,(u,v)=>{const a=TAU*u,y=mix(y0,y1,v),r=mix(.058,.043,v)*m+.0055+(wrap?.0028*abs(sin(PI*(7*v+u))):0);return V(r*sin(a),y,r*1.03*cos(a))},(u,v)=>{finish(wrap?.03:.32,wrap?.3:.04);return wrap?blend(cover,C(0xa8987f),1-abs(sin(PI*(7*v+u)))):blend(cover,C(0x140c0a),.35*ridge(TAU*u*1.5))});
    for(const y of wrap?[y0]:[y0,-.19,y1])sheet(18,2,(u,v)=>{const a=TAU*u,r=mix(.058,.043,(y-y0)/(y1-y0))*m+[.004,.011,.004][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.017,r*1.03*cos(a))},(u,v)=>gild(wear.band,v===.5?0:.5));
    bake(fore);finish(.24,1);
    palm(hand,d)
  }
  // Hands: bare skin for the friends, gloves for the others
  function palm(hand,d){
    const glove=index<3&&C([0x3a2a26,0x3b3350,0x2c1c38][index]),skin0=glove||skin,flush0=glove?glove.clone().multiplyScalar(1.5):flush,shade0=glove?glove.clone().multiplyScalar(.4):shade;
    finish(glove?.34:.24,glove?.05:1);
    // Hand: back of the palm, four curled fingers, thumb over the grip
    const k=[.88,1,1.08,1.05,1.05,1.06,.96,1,1,1,1.07][face]??1,h=(x,y,z)=>V(x*k,y*k,z*k*d);
    sheet(16,8,(u,v)=>{
      const a=TAU*u,y=mix(.066,-.03,v),w=mix(.036,.054,ease(v*1.25)),t=mix(.032,.02,v),c=mix(.004,.034,ease(v));return h(w*sin(a),y,c+t*cos(a)*(cos(a)<0?.8:1))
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
    sheet(96,7,(u,v)=>{
      const a=TAU*u,p=.012*ridge(11*a)*sat(v*2.5)+.007*ridge(3*a+2)*v,w=mix(.193,.298,v**.8)+p,z=mix(.139,.226,v**.8)+p;return V(w*sin(a),mix(.075,-.255+.012*cos(4*a),v),z*cos(a))
    },(u,v)=>dye(pants,.22+.62*ridge(11*TAU*u)*sat(v*2.5)+.12*(1-v)));
    bake(parent)
  }
  const loft=(rows,cols,tone,fold)=>sheet(cols,rows.length*2,(u,v)=>{
      const y=mix(rows[0][0],rows.at(-1)[0],v),k=i=>curve(-y,rows.map(q=>[-q[0],q[i]])),a=TAU*u,f=fold?fold(a,y):0;return V((k(1)+f)*sin(a),y,(k(2)+f)*cos(a))
    },tone);
  function leg(thigh,shin,foot,d){
    const drape=(a,y)=>.011*ridge(2*a+9*y+index)*sat(-y/.12)+.007*ridge(3*a-17*y)*sat((-y-.25)/.1);
    loft([[.07,.05,.05],[.04,.104,.108],[-.05,.116,.124],[-.2,.122,.132],[-.33,.13,.142],[-.41,.128,.138],[-.45,.106,.114],[-.49,.07,.076]],30,(u,v,p)=>dye(pants,.3+drape(TAU*u,p.y)*42),drape);
    const rows=index===4?3:4,x0=d*.05;
    for(let j=0;j<rows;j++){
      // Each row overlaps the next. Cords lace it from a gold rim.
      const top=.012-j*.079,r=.14+.0065*j;
      sheet(28,5,(u,v)=>{
        const a=d*PI/2+mix(-1.45,1.45,u),out=[0,.012,.015,.017,.0195,.01][Math.round(v*5)]+.0025*ridge(7*PI*u);return V(x0+(r+out)*sin(a),top-[0,.012,.04,.072,.088,.09][Math.round(v*5)],(r*1.12+out)*cos(a)*-1)
      },(u,v)=>v>.7?gild(wear.band,v===1?.7:0):dye(plate,.34+.34*ridge(7*PI*u)+.2*v,.55,.03),false);
      if(j<rows-1)for(let i=0;i<5;i++){
        const a=d*PI/2+mix(-1.1,1.1,i/4),at=y=>V(x0+(r+.0235)*sin(a),y,-(r*1.12+.0235)*cos(a));tube([at(top-.05),at(top-.066),at(top-.092).add(V(d*.004,0,0))],.0042,()=>dye(C(wear.guard),.5),5)
      }
    }
    bake(thigh);
    loft([[.045,.05,.055],[.01,.082,.092],[-.06,.088,.1],[-.14,.086,.1],[-.24,.07,.08],[-.33,.058,.064],[-.41,.06,.066],[-.43,.05,.055]],20,(u,v)=>(finish(.04,.2),blend(C(0x1c1a22),C(0x3a3640),.5*ridge(3*TAU*u))));
    sheet(34,6,(u,v)=>{
      const a=mix(-1.95,1.95,u),y=mix(.012,-.335,v)+(v===0?.035*cos(a*.8)**2:0),r=curve(v,[[0,.118],[.2,.112],[.55,.098],[1,.076]])+.0048*ridge(8.5*PI*u);return V(r*sin(a),y,-r*1.1*cos(a)-.004)
    },(u,v)=>v===0||v===1||u===0||u===1?gild(wear.band):dye(C(index===4?0x8b8f98:0x7b7674),.4+.5*ridge(8.5*PI*u),.5,-1),false);
    for(const y of [-.075,-.27])sheet(24,2,(u,v)=>{const a=TAU*u,r=curve(-y,[[0,.118],[.19,.103],[.335,.08]])+[.003,.0085,.003][Math.round(v*2)];return V(r*sin(a),y+(v-.5)*.028,-r*1.1*cos(a)-.003)},(u,v)=>(finish(.3,.04),blend(C(wear.guard),C(0x120b08),v===.5?0:.45)));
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
    loft([[.075,.07,.076],[.06,.078,.084],[.02,.076,.082],[-.03,.074,.08]],18,(u,v)=>dye(boot,.35+.3*v));
    bake(foot)
  }
  // Loose lengths down the back, for the cloth solver in fighters.js. Two columns make one strand.
  const tresses=made?.hair===3?[-.12,-.09,-.06,-.03,0,.03,.06,.09,.12].map((x,j)=>({hair:true,pin:V(x,-.05,.152-abs(x)*.62),side:x*1.5,long:.5+.05*((j*3)%4)-abs(x)*.9,wide:.036,tip:.35,weight:46,clear:.2,
    cols:Array.from({length:18},(_,m)=>{const k=m>>1;return [(k-4)/4,...[[who.hair,who.lock],[who.lock,who.tip],[who.hair,who.tip]].map(q=>q.map(c=>c.getHex()))[(k+j)%3],((k*5)%9-4)*.0035,(m%2*2-1)*(.0052+.0012*(k%3))]})})):null;
  // Ren's kitsune: one porcelain shell with a muzzle, cut eyes, painted strokes and tall ears
  function fox(parent){
    const pearl=C(0xf6eee6),blush=C(0xd3244b),black=C(0x130c16),glow=C(0xd9b4ff),gold=C(0xe6bd62),mid=.096;
    const rim=a=>curve(abs(a),[[0,.168],[.45,.176],[.8,.196],[1.12,.206],[1.42,.202],[1.75,.19],[2.15,.166],[2.6,.158],[PI,.168]]),peak=(x,y,a,b,c,d)=>exp(-(((x-a)/c)**2+((y-b)/d)**2));
    const at=(x,y,lift=0)=>{const u=abs(x);return V(x,y,-.196+3.1*x*x+.9*(y-.13)**2-.07*peak(u,y,0,.032,.05,.05)-.022*peak(u,y,0,.1,.022,.055)-.014*peak(u,y,.095,.176+.2*(u-.09),.065,.014)+.02*peak(u,y,.088,.126,.05,.02)-.012*peak(u,y,.105,.06,.045,.035)-lift)};
    const point=(a,v)=>{const r=rim(a)*v;return [r*sin(a),mid+r*cos(a)]};
    finish(.62,.04);
    sheet(72,20,(u,v)=>at(...point(TAU*u-PI,v**.9)),(u,v,p)=>blend(blend(pearl,C(0xb9a4b4),sat(3.4*(v-.72))*.55),C(0x8f7690),.55*peak(abs(p.x),p.y,.088,.123,.05,.018)));
    finish(.7,-1);tube(Array.from({length:73},(_,i)=>{const [x,y]=point(TAU*i/72-PI,1);return at(x,y,.002)}),.0048,gold,6);
    // A stroke of the brush lies on the shell: points, width along it, paint
    const painted=[],stroke=(q,w,c,shine=.5,lift=.0016)=>{finish(shine,.04);const from=pos.length;const l=spline(q.map(([x,y])=>[x,y,0]),18);sheet(18,3,(u,v)=>{const i=Math.round(u*18),a=l[max(0,i-1)],b=l[min(18,i+1)],n=V(b.y-a.y,a.x-b.x,0).normalize(),h=w(u)*(v-.5);return at(l[i].x+n.x*h,l[i].y+n.y*h,lift+.0006*sin(PI*v))},(u,v)=>c.isColor?c:c(u,v),false);painted.push([from,pos.length])},leaf=(k,p=1)=>u=>k*sin(PI*min(1,u**p))**.8;
    for(const d of [1,-1]){
      stroke([[d*.028,.098],[d*.06,.116],[d*.1,.138],[d*.15,.176]],leaf(.036,.8),black,.7);
      stroke([[d*.05,.111],[d*.075,.123],[d*.105,.14]],leaf(.0135),glow,0,.0032);
      stroke([[d*.03,.128],[d*.07,.152],[d*.115,.186],[d*.162,.224]],leaf(.0165,.7),blush);
      stroke([[d*.02,.186],[d*.045,.205],[d*.06,.23]],leaf(.012),blush);
      for(const [y,l] of [[.05,1],[.024,.86],[0,.7]])stroke([[d*.062,y],[d*(.062+.04*l),y+.012],[d*(.062+.085*l),y+.04*l]],leaf(.0105,.6),blush);
      stroke([[d*.002,-.012],[d*.02,-.02],[d*.044,-.008],[d*.058,.012]],leaf(.006,.8),black);
      // Ears: a shell that opens forward, red inside
      finish(.55,.04);
      sheet(22,9,(u,v)=>{
        const a=TAU*u,w=(1-v)**.72,open=max(0,-cos(a)),x=d*(.112+.1*v**1.15)+.058*w*sin(a),y=.205+.27*v-.03*w*abs(sin(a)),z=-.075+.05*v+(.036*cos(a)+.05*open*open)*w;return V(x,y,z)
      },(u,v)=>{const f=max(0,-cos(TAU*u));return f>.55&&v>.04?blend(blush,C(0x5c0f28),.6*(1-v)):v>.86?blush:blend(pearl,C(0xb9a4b4),.3*(1-f))})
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
    const at=(u,v,lift=0)=>{
      const a=mix(-2.5,2.5,u),top=max(0,cos(a)),low=ease((abs(a)-1.45)/1.05),r=curve(v,[[0,.147],[.12,.163],[.35,.183],[.62,.186],[.82,.15],[1,.02]])+lift+.0045*ridge(3.2*a+5*v)*sin(PI*sat(v*1.1)),z=curve(v,[[0,-.176],[.12,-.166],[.35,-.09],[.62,.06],[.82,.165],[1,.206]]);
      return V(r*sin(a)*mix(1,.92,low),.118+r*cos(a)*1.06+.016*top**6*(1-v)**2-low*.05*(1-.3*v),z-.034*top**5*(1-v)**4+.03*low*(1-v)+.02*low*v)
    };
    finish(.05,.2);
    sheet(56,20,(u,v)=>at(u,v),(u,v)=>dyed(.62+.3*ridge(3.2*mix(-2.5,2.5,u)+5*v)-.45*(v>.93)-.3*(u<.03||u>.97)),false);
    sheet(40,3,(u,v)=>at(u,.02+.17*v,-.007),(u,v)=>{finish(.04,.2);return blend(lining,fold,.25*(1-v))},false);
    finish(.12,.2);tube(Array.from({length:49},(_,i)=>at(i/48,0)),.0075,(u,v)=>dyed(.75+.25*cos(TAU*u)),7);
    // Silver clasp on the brow, and the band that holds the hood
    for(const [r,c] of [[.021,0xe9dfbe],[.0125,0x35d2f3]]){finish(.8,r>.02?-1:.04);const q=at(.5,.015,.004);sheet(4,2,(u,v)=>V(r*(1-v)*sin(TAU*u)*.8,q.y+.004+r*(1-v)*cos(TAU*u)*1.35,q.z-.006-.006*v-(r<.02?.004:0)),()=>C(c))}
    return bake(parent)
  }
  return {head,fox,hood,torso,limb,palm,skirt,leg,shoe,tresses}
}
// Shared triangles (MediaPipe Face Mesh layout, Apache 2.0), then for each guest 468 points and two
// iris centers in tenths of a millimetre. 16 bit integers in base 64. Merve's face was measured again from a newer photo.
// The first one stays in the lists, because Yura's face and the studio's average are made from them.
const FACES={merve:{points:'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',
  tones:'uo+QAKeNhgCPfXcA5OHiANm8uADi3uEA6OfnAIOFhgDi4NsA3dzZAOLj4gCUZmwAiGJnAJ1xeQCmbnkAyomdAM2QnwCieHoAhXV3AJuBgQCOiIgAuby8AHtxcgB/eHoAhHx+AICFhQB6b3AAsaunAJOFfgCxtLQApKepALC/wAC9u7YAj46MAKu2tQCquLQA2MvJALaemgCGY2gAnH1/AItydQCEY2gAgGtvAL69uwCxmJEA4M3HAKy1uADHycgAuKakALmsqADa298A5eLjAKmusgCutr4AwMbFALu4twBuaGUApJ2aALi7uwCZhYcAo5CQAHRjYgB2YmQAvcPFALS0uQCRjYsAvb/BANfY3ADKzs4A19rcALbAvgC5wL4Ak2xwAIZlagCAZmoAnYeJAHdmZQCZgYcAhnh5AIiHiACFcnUAlHh+AJhzegCWg4MAwJeZAMuWrAC0e4kAk2NtAHleZACKbXUApYeUAMCrsACxuLgAuLa4AJiGhgCGeHkAdF9iAKSWlQCyr7QAp5eVANXV0gDi4eIAt6+wAMzOzgDS1tcAwMPGAMjFvwDO0NEA2djbAN3j4gCIiYgAwNfaAHpvbgCalpIA1tXUAMK2sQC4zc0AzuDkANnZ2ADHwb4Ap6CcAJSMiQDk4uEAtru+AKCgnQCiiocAysPCALm7uwCwrKYAv7q9AHh0cQDEwsIAv8HCAHZsagDj4uQAq6qjAIyOkQCoqqYAr7awALC7twCemJYAlYaGAMi7uwC0yMgAh4mQAHpzdgCwoaIAsra7AIyKigCKiYsAjZGTANnY2QCKiYoAdG5xAHhucQByZ2gAssG/AIqFhACJg4EAnqCgAKarrgCXmZkAt7m5AIeKkACXhn0Atru/AJGHhwCvqqgA6OnoAJyclgCamJMAoJOUAJ+kpAB5cW8A3NvbAJSDiwCOiooAq7m+AJJsdQCac4EAq4aXAMGjqwCsoJgAgG90AH1rcQB9aW0Arq+sAMTCxgDX1tMAbmloAGxkYgCDdncAt7y1AMnHxgDDu7QA5OHjAObj5ADm5OYAzMrEAMCtrwDV0tEA1NTXALm5swDGwsUAv7+2AM/IxADEw8YAwri1AL2wrgC8vL0ArKylALOxqgC5s6wAtry7ALWxqgCvu7kAvbq1AN7c2ACZhoQAp4qJAMu+twCAencAlIuIALSztACzt7wAqKmqAIaCegCqsLEAt727AJ+ZlgCAfn4Ad3JyAHBpaACAd3IAuru8AKmQjwDd3dwAr5+aAJiIiACGhoYArZ6iAJqHhgCPiIkAfndzAJiQhwDEwbwAj46LAJiUkADk4eIAg4WGAJKLiwCWm5wAeXBxAH13eACEe30AgIWFAHhucACxq6cAk4V+ALK0tACkp6kAsL/AAL27tgCPjowAoK2sAKq4tADYy8kAtp6aAIRiZwCcfX8Ai3FzAIRiaACBbG8Avr27ALGYkQDgzccArra5AMfJyAC8qqgAwrSwANrb3wDl4uMAqa+yAK62vgCorq4Au7m4AG5oZQCknZoAuLu7AJiFhwCij44AdGNiAHZiZAC+w8UAvLm8AJGOiwDBw8YA19jcAL2/wADX2twAp62sAKaqqgCTbHAAhmVqAH9kagCdhogAd2ZlAJmBhwB+cXIAioiIAIVwdACTdnwAlm92AJaDgwDAl5kAy5asALR7iQCTY20AeV5jAIptdQClh5QAwKuwALG4uAC4trgAg3V2AHRfYgCklpUAsq+0AKWVlADV1dIA4uHiAL60tQDKzc0A0tbXAMDDxgDIxb8AztDRANnY2wDd4+IAiIiIAMDX2gB6b24AmpaSANfU0gDCtrEAs8fGAM7g5ADZ2dgAx8G+AKegnACUjIkA5OLhALa7vgCgoJ0Ao4qHAMrDwgC2uLgArqiiAMC6vgB1cm8AzczLAL/BwgB2bGoA5+foAKWjnQCMjpEApaejAKqxrACisKwAnpiWAJaHhwDIu7sAqr69AIeJkAB6c3YAsKGiALG4uwCMiooAiomLAH2BhAB0bnEAeG5xAHJnaACjsq8AioWEAImDgQCeoKAApquuAJeZmQCcoqMAh4qQALa7vwCSiIgAr6qoAJyclQCYl5EAoJOUAJ+kpAB5cW8A4+DeAI6KigCrub4Akmx1AJpzgQCrhpcAwaOrAKygmACAb3QAfWtxAHplaQCur6wAxMLGANjV0QBuaWgAa2RiAIV3eAC4vLUAycfGAMO7tADm5OQA2NfQANTU1wC5ubMAxsLFAL+/tgDPyMQAw8PGAMK4tQC9sK4AxsTEAKyspQCzsaoAubOsALa9vAC1saoArbm4AL26tQDk4d4AmYWEAKeJiADLvrcAgHp3AJSMiAC0s7QAs7i9AKipqgCGgnoApKusALe9uwCfmZYAgH5+AHdycgBwaWgAfnRvALq7vACokI8A5ePhAK+fmgCYiYkAiomJAKyeogCeiooAlIyMAH52cgCYkIcAwLy0AJaZmQCYlJAA'},
  tris:'fwAiAIsACwAAACUA6ADnAHgASAAlACcAgAB5AC8A6AB5AIAAaABFAEMArwCrAJQAdgAyAGUASQAnACgACQCXAGwAMABzAIMAwgDMANMASgAoALkAUAAqALcAKABcALoA5gDlAHYAygDUANYAUwASABEATAA9AJIAoAAdAB4AOACdAK0AagDMAMIAhwDWAMAAywClAGIAFQBHAEQAMwAtAAQAkAAYABcATQCSAFsAzQAyALsAyQDIABIAWwBqALYAWgBbALUAVQBUABEAzgDLACQAlACrAIwAXAAoACcAwQC9APQAnwCeABwA9wD2AKEA7AADAMQANgBEAGgAwQCoAAgAdQDkAB8AvQDBADcAYgBhAGMAfgAvAGQApgBPANoAmwCaABoA0QAxAIMAhwCIAJYALwB+ANkA3wA0ADUALQAzAIYA0wCqAIwAQwBFAGwAKwBqAFsA5gB3AHgA4gCCAPcAPwA1ADQA7gAUAPIALgBGAJwATgA+AGAALgA1AD8AjwAiAOMAewB1AG8ALAB9ABMA7ACGADMA2ADOAM0AmgCZABYAJwAlAKcAyADJANAAJACOAGQAOQDUAMoAFAA8AGMAHACeAJ0AIwDiAHEAoACfABsAzADKANIAcQDhAC4AKwDKAMwAPgBMAE0AiQB7AHQAKQAmAEgAywCBAI4AQABiAPAAMQBmAEAAKQBJAEoA1ADYAM8AKgBKALgAqQCqANMAqgCVALAAaQBCAEUAegAGAKgAewCTALsAYABNAFoAQQA3AGsAWQBaALQAZQBkAHgAPwBpAGgAXQCJAOMADwBWAFUAgQBmADEADgBXAFYANwAIAAkAZAAvAHkAkQAXABYAWABZALMABgB6AMQAWABfAGAAigCsAIgA1wA6AKwAcwAwANsAKgBQAFEAwwADADMAKwCSAD0AqwCvAMcAUQBSACYANQAuAOEAkACjAG4ANABBAEIA5QDkAHUAIgB/AOoAawBsAEUAbQBsAJcAMABAAOsAPgBOAL8AgQDRAH4AbwAjAI8AdQB7ADIA3gBBADQAEwB9AI0A3QA3AEEAAwDDAMUAGQAHACEA3ADtACwARgBHAIsAegDBAPUA9wCCACEARwAVAKIAqgCpAJYAvACuAMQA2AC6AFwAAgBhAKcAjQB9APEApACnACUASAAmAAwAJgBSAA0APwBEAEcA4gAjAG8AZQAyAM0AzgBcAKUA0QDGANkApQCnAGEA3ABzANoAhQBwAPMA7wDuAPEA1gCHAKkAvgCtAIUAqwDQACAAfQAsAO0AVgBXALIAVQBWALMAVABVALQAUwBUALUAyQBTALYAiQBdAIQATAA+ALcAPQBMALgAOQA9ALkA1AA5ALoA1gDPALsAIgCPAJwATwDvAO0AewCJALEALAABAAQAyQDCACAAQABmAIEA1QDXAIoAOwCmANsA8gBjAGEAAgBeAI0ASwA7AOsAGABuAOQAGQCCAOIAFwAYAOUAFgAXAOYAGgAWAOcAcAAaAOgAvQC+APMA3QA4AL4AHAA4AN0AGwAcAN4AHQAbAN8AHgAdAOAA9wAeAOEA7gBPABQApgA7AEsAPABLAPAAkwCxANcAFABPAKYAuwCTANUAcADpAPQA6QCAAPUAgAByALwAcgDZAK4AgwBzANwA2QDGAOwAxgCDAIYAsQCEADoAjwAjAHwAbgCjAAcA5ABuABkAZAGFAXABCwAuAQsBxAFeAV0BLgEvAQ0BZQFXARUBxAHFAWUBTQFMASkBrwCYAHkBWwFcAUoBLwEwAQ4BCQBQAVEBFgEXAWgBogEGAa8BMAGYAZkBNgGfAZcBDgGZAZoBwgFcAVsBpgGuAbIBOQE6AREAMgEzAXcBgwGEAQQBHgGeAY4BTwGWAaIBbAFvAaABpwFmAUcB+wAcASoBGQEFAAQAdQF2Af0AMwFAAUEBqQGrAZsBpQE5ARIAQQGVAZYBQAGUAZUBOwEQABEAqgGpAQoBeQGQAXEBQgGHAQ0BoQHRAdABggEBAQIB0gEEAYQByAGPAaMBHAFMAU0BoQEdAQgAWgFUAQUBnQG5AR0BRwHMAUgBYwFzAUkBiAG3AbYBfgFVAQABrQGkAWgBbAGKAXsBFQFXAbUBuwG8ARsBEwG4AWsBrwEGAXEBKQFSAVEBEQF3AUEBwgHDAV0BvgFWAdMBJQFOARoBygHNAc4BFAFhAX8BNAFEAUUBFAEsASUBdAFZAb8BYAFZAVQBEgEBABMAyAH4ABkBtAGrAakBfQEAAfwADQGHAYkByADHAKwBCgFKAUkBHwERAaYB+gDOAUgBAgEeAYABCQFhAVYBgwEDAQEBqAGvAa4BVgFhARQBEQFPAagBJAFFATMBbgG/AVkBDwEvAS4BpwEKAXMBJgHHAcwBFwEWASYBDwEQATABsAGyAasBEAGXAZgBigGuAa8BiwFxAZABTgFNASsBXwGhAagAYAEYAZsBRQE/AUABJwEoAVABPwGTAZQBSgFcAV0BJQEqAU0BQwHGAb8BDwAQADsBZgGtARcBDgAPADwBHQFQAQkASQFdAV4BdgF8AfwAPgGSAZMBBgDFAKMBPgE/AUUBbwFsAW0BswFvAY0BWAG2AbcBEAEPATcBwwAFABkBEQEfASMBjAGsAccANwEPAQwBGwG8Ab0BdQH+AFMBGgFOASgBwQFbAVoBCAG/AcYBUAEoASsBUgEKAJcAFgG3AccBJAGXAZ8BZgFzAWMBVAFZAXQBWgFbARgBugG7ARoBEwBeAHIBuQG6AScB+ACjAcUABwH/AGcBuAETARIBLAF/AXABXwGcAdEBBwHTAdIBLQFwAYUBiwF6AXsBnAFfAaMBtAGqAUIBAgCkAIkBcgHOAc0BpAAAAAsBLgELAAwADAEMAA0AJQEsAS0BvgEFAVQBSgEKAakBqgGnAYcBrQFjAbUBhwFHAUYBuAHJAbYBVQF+AWoBywHJAc0BsgGuAYoBngHPAWoBjAFxAQYBYgHNAckBPAGTAZIBOwGUAZMBOgGVAZQBOQGWAZUBpQGiAZYBbgGRAWkBMgGYAZcBIwGZAZgBHwGaAZkBsAG0AZoBsgGgAZsBCAFwAX8BNQG2AckBYAF4AZEBEgETAQQApQGsAQYBJgFHAWYBsQGgAW8BIQHHAbcBzgFyAUYBAgBGAXIBMQHMAccB/gDBAcAB/wAFAb4B/QDCAcEB/ADDAcIBAAHEAcMBVQHFAcQBnQHQAc8BuQGdAZ4BAgG6AbkBAQG7AboBAwG8AbsBBAG9AbwB0wFWAb0BywHKAfoAIQGIASIBIgFIAcwBeAGxAbMB+gAiAYgBmwGgAbEBVQHPAdABxQHQAdEBZQHRAZwBVwGcAY8BaAFrAbgBtQGPAcgBpAHIAWsBkQGzASABdAF/AWEBUwH/APkAwAEFAf8AhQDzAL4AhQCbAHAAIQD2APcAIQCCABkAjgGAAR4BagGOAZ4BagHPAVUBBwFnAdMBBwH5AP8A0gHTAQQBSwA8AKYA7gDvAE8AogB/AIsASAALACUAeQDoAHgASQBIACcAcgCAAC8A6QDoAIAAZwBoAEMAmACvAJQAdwB2AGUASgBJACgAawAJAGwAMQAwAIMAIADCANMAuABKALkAvwBQALcAuQAoALoAdwDmAHYA0gDKANYAVABTABEATQBMAJIAoQCgAB4AvgA4AK0AtgBqAMIAigCHAMAAgQDLAGIANgAVAEQABQAzAAQAkQCQABcAWgBNAFsAzwDNALsAUwDJABIAtQBbALYAtABaALUAEABVABEAzQDOACQAsACUAIwApQBcACcA9QDBAPQAGwCfABwAHgD3AKEArgDsAMQAZwA2AGgANwDBAAgAbwB1AB8A3QC9ADcA8ABiAGMAjgB+AGQA2wCmANoAcACbABoAxgDRAIMAqQCHAJYAcgAvANkA4ADfADUA3AAtAIYAIADTAIwAbQBDAGwAkgArAFsA5wDmAHgAcQDiAPcAaQA/ADQA8QDuAPIAfAAuAJwAXwBOAGAARgAuAD8AdACPAOMAdAB7AG8AAQAsABMAAwDsADMAzwDYAM0AGgCaABYApQAnAKcAxwDIANAAZQAkAGQAKwA5AMoA8gAUAGMAOAAcAJ0AfAAjAHEAHQCgABsA0wDMANIAfABxAC4AagArAMwAYAA+AE0A4wCJAHQASQApAEgAJADLAI4A6wBAAPAAMAAxAEAAKgApAEoA1gDUAM8AtwAqALgA0gCpANMAjACqALAAaABpAEUAwQB6AKgAMgB7ALsAWQBgAFoAQgBBAGsAswBZALQAdwBlAHgARAA/AGgA6gBdAOMAEAAPAFUA0QCBADEADwAOAFYAawA3AAkAeABkAHkAmQCRABYAsgBYALMAxQAGAMQAWQBYAGAAhwCKAIgAigDXAKwA2gBzANsAKQAqAFEABQDDADMAOQArAD0A0ACrAMcAKQBRACYA4AA1AOEAGACQAG4AaQA0AEIAdgDlAHUA4wAiAOoAQgBrAEUACgBtAJcA2wAwAOsAtwA+AL8AjgCBAH4AdABvAI8AdgB1ADIA3wDeADQAXgATAI0A3gDdAEEAxAADAMUALQDcACwAnABGAIsAvAB6APUAiwBHAKIAlQCqAJYAegC8AMQAzgDYAFwApAACAKcA8gCNAPEAAACkACUACwBIAAwADAAmAA0ARgA/AEcAHwDiAG8AJABlAM0AywDOAKUAfgDRANkAYgClAGEA7QDcANoA7QDvAPEA0gDWAKkAjACrACAA8QB9AO0AswBWALIAtABVALMAtQBUALQAtgBTALUAwgDJALYAsQCJAIQAuABMALcAuQA9ALgAugA5ALkA2ADUALoAwADWALsAiwAiAJwA2gBPAO0AkwB7ALEALQAsAAQA0ADJACAAYgBAAIEAwADVAIoA6wA7ANsAjQDyAGEAYQACAI0A8ABLAOsA5QAYAOQAHwAZAOIA5gAXAOUA5wAWAOYA6AAaAOcA6QBwAOgA9AC9APMAvQDdAL4A3gAcAN0A3wAbAN4A4AAdAN8A4QAeAOAAcQD3AOEAYwA8APAA1QCTANcAPAAUAKYAwAC7ANUA8wBwAPQA9ADpAPUA9QCAALwAvAByAK4AhgCDANwArgDZAOwA7ADGAIYA1wCxADoAnACPAHwAGQBuAAcAHwDkABkACAFkAXABAAALAAsBwwHEAV0BCwEuAQ0BXgFlARUBXgHEAWUBKwFNASkBjAGvAHkBGAFbAUoBDQEvAQ4BlwAJAFEBWAEWAWgBqAGiAa8BDgEwAZkBEAE2AZcBQgEOAZoBwQHCAVsBsAGmAbIBEgA5AREAIwEyAXcBAwGDAQQBqAFPAaIBsgFsAaABhwGnAUcBLQH7ACoBEwEZAQQA/gB1Af0AdwEzAUEBGAGpAZsByAClARIATwFBAZYBQQFAAZUBOgE7AREApwGqAQoBjAF5AXEBDgFCAQ0BnQGhAdABgQGCAQIB+ADIAaMBKgEcAU0BqAChAQgAwAFaAQUBoQGdAR0BRgFHAUgBFQFjAUkBNQGIAbYBfQF+AQABFwGtAWgBbQFsAXsBYwEVAbUBGgG7ARsBGQETAWsBiwGvAXEBKwEpAVEBTwERAUEBXAHCAV0BZwG+AdMBGwElARoB+gDKAc4BLAEUAX8BJAE0AUUBGwEUASUBCAF0Ab8BWgFgAVQBYgESARMAawHIARkBqgG0AakBfAF9AfwACwENAYkBpQHIAKwBcwEKAUkBsAEfAaYBIgH6AEgBgQECAYABvgEJAVYBggGDAQEBpgGoAa4BvQFWARQBpgERAagBMgEkATMBYAFuAVkBDAEPAS4BZgGnAXMBRwEmAcwBSwEXASYBLwEPATABtAGwAasBMAEQAZgBiwGKAa8BegGLAZABKAFOASsBBgBfAagAeAFgAZsBMwFFAUABHQEnAVABQAE/AZQBSQFKAV0BTgElAU0BbgFDAb8BPAEPADsBSwFmARcBPQEOADwBCAAdAQkAFQFJAV4B/QB2AfwAPwE+AZMBXwEGAKMBRAE+AUUBjQFvAW0BIAGzAY0BFgFYAbcBNgEQATcB+ADDABkBdwERASMBrwCMAccAOAE3AQwBFAEbAb0BhgF1AVMBJwEaASgBwAHBAVoBZAEIAcYBUQFQASsBUQFSAZcAJgEWAccBNAEkAZ8BrQFmAWMBCQFUAXQBYAFaARgBJwG6ARoBYgETAHIBHQG5AScBwwD4AMUAyQG4ARIBLQEsAXABoQFfAdEB+wAtAYUBigGLAXsBjwGcAaMBmgG0AUIBRgECAIkBYgFyAc0BiQGkAAsBDAEuAQwAOAEMAQ0AKgElAS0BCQG+AVQBGAFKAakBQgGqAYcBpAGtAbUBiQGHAUYBWAG4AbYBygHLAc0BbAGyAYoBrAGMAQYBEgFiAckBPQE8AZIBPAE7AZMBOwE6AZQBOgE5AZUBOQGlAZYBQwFuAWkBJAEyAZcBMgEjAZgBIwEfAZkBHwGwAZoBqwGyAZsBdAEIAX8BywE1AckBbgFgAZEBAQASAQQAogGlAQYBSwEmAWYBswGxAW8BiAEhAbcBSAHOAUYBXgACAHIBIQExAccBUwH+AMABZwH/AL4B/gD9AMEB/QD8AMIB/AAAAcMBAAFVAcQBngGdAc8BHgG5AZ4BHgECAbkBAgEBAboBAQEDAbsBAwEEAbwBBAHTAb0BNQHLAfoAMQEhASIBMQEiAcwBkQF4AbMBNQH6AIgBeAGbAbEBxQFVAdABZQHFAdEBVwFlAZwBtQFXAY8BWAFoAbgBpAG1AcgBaAGkAWsBaQGRASABCQF0AWEBhgFTAfkAUwHAAf8A',
 points:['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'],
 tones:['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'],
 brows:[[[.72,.62,.5,.42,.38,.34,.3],[.2,.27,.33,.38,.4,.4,.32],[.25,.45,.7,.85,.85,.8,.5]],
  [[-.14,-.02,.05,.18,.33,.39,.28],[.59,.71,.75,.86,.95,.94,.88],[.65,.8,.92,1,1,.95,.7]],
  [[.01,.08,.08,.14,.21,.11,0],[.62,.66,.66,.74,.78,.72,.6],[.5,.65,.85,.9,.95,.9,.5]],
  [[.01,.09,.17,.2,.24,.34,.27],[.62,.74,.84,.88,.89,.8,.75],[.65,.85,.95,1,1,.95,.6]],
  [[.2,.23,.29,.24,.1,.18,.1],[.5,.57,.66,.76,.79,.8,.72],[.55,.8,.95,1,1,.95,.6]],
  [[.1,.15,.2,.22,.24,.24,.18],[.6,.7,.78,.84,.86,.82,.7],[.6,.85,1,1,1,.9,.55]],
  [[.05,.1,.15,.2,.25,.3,.25],[.62,.74,.84,.9,.92,.86,.76],[.65,.85,.95,1,1,.95,.65]],
  [[.02,.1,.17,.2,.22,.24,.2],[.56,.68,.78,.84,.86,.82,.7],[.45,.75,.92,1,1,.9,.55]]]};
