/* Everyone's face, hands and clothes. The friends start from their own proportions, skin tones and
   beards (FACES in faces.js). Kaien and Yura wear a face averaged from all of them, and Ren wears a mask.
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
  smug:{inner:[-.23,.5],outer:[-.08,.86],shut:[.22,.02],low:.14,up:[.18,.86],wide:[0,.45],sneer:[0,.24]},
  proud:{inner:.25,outer:.81,shut:.13,up:.51,wide:.24},
  grin:{inner:.22,outer:.32,low:.12,up:.72,wide:.52,jaw:.095,sneer:.23,drop:.11},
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
  const T=THREE,{sin,cos,min,max,abs,PI}=Math,TAU=PI*2,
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
  let pos=[],tint=[],norm=[],aux=[],idx=[],coat=[.05,.1],starts=[],kin=[],root=-1;
  // How the vertices that are drawn next follow the face, see heads.js.
  const follow={as:0};
  const finish=(shine,kind)=>coat=[shine,kind];
  const vert=(p,c,n)=>{pos.push(p.x,p.y,p.z);tint.push(c.r,c.g,c.b);norm.push(n?n.x:0,n?n.y:0,n?n.z:0);aux.push(...coat);kin.push(follow.as,root<0?pos.length/3-1:root,n?1:0);return pos.length/3-1};
  const facet=(a,b,c)=>idx.push(a,b,c),drawn=()=>pos.length;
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

  const {ridge,torso,limb,palm,skirt,leg,shoe,tresses,fox,hood}=
    makeClothes({index,lite,made,outfit,TAU,V,C,sat,mix,ease,curve,face,deep,between,who,twin,cut,jacket,hoodie,sailor,skin,flush,
      shade,white,blend,finish,drawn,bake,sheet,tube,spline});
  const {head}=makeHead({index,lite,made,T,TAU,V,C,sat,mix,ease,rnd,rand,few,curve,face,who,skin,flush,shade,lip,white,blend,vary,
      follow,finish,vert,facet,u3,v3,tri,bake,sheet,tube,strand,spline,ridge});
  return {head,fox,hood,torso,limb,palm,skirt,leg,shoe,tresses}
}
