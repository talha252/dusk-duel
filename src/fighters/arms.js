// What the fighters hold and wear, built from simple shapes in metres.
// A weapon's grip is at the origin and it points up (+y). Its edge faces -z and its flat side x.
// The same workshop makes the goods of the market, see goods.js.
const glowing={}; // One unlit material for everything that shines by itself
function workshop(mat,lite=false){
 const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{PI,sin,cos,max,min,round}=Math;
 // Shine and kind of each stuff, see livingMaterial in fighters.js. glow needs no light.
 const stuffs={steel:[.55,-1],gold:[.72,-1],wood:[.34,.08],cloth:[.06,.2],leather:[.3,.04],gloss:[.85,.04],lacquer:[.4,.04],matt:[.1,.12],glow:null};
 const sets={lit:[[],[],[],[]],glow:[[],[],[],[]]},tone=new T.Color(),m=new T.Matrix4(),n3=new T.Matrix3(),q=new T.Quaternion(),e=new T.Euler();
 const few=n=>lite?max(3,round(n*.5)):n,centre=(p,i)=>V(p.getX(i)+p.getX(i+1)+p.getX(i+2),p.getY(i)+p.getY(i+1)+p.getY(i+2),p.getZ(i)+p.getZ(i+1)+p.getZ(i+2)).multiplyScalar(1/3);
 // A finished shape, moved into place. paint(point) can colour each vertex, or each triangle if flat.
 function put(geo,color,stuff='steel',{at=[0,0,0],turn=[0,0,0],size=1,paint,flat}={}){
   const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal,[xyz,nor,rgb,aux]=sets[stuffs[stuff]?'lit':'glow'];
   m.compose(V(...at),q.setFromEuler(e.set(...turn)),Array.isArray(size)?V(...size):V(size,size,size));n3.getNormalMatrix(m);
   const flip=m.determinant()<0,v=V();
   for(let i=0;i<p.count;i++){
     const k=flip?i-i%3+[0,2,1][i%3]:i;
     v.fromBufferAttribute(p,k);if(!flat)tone.set(paint?paint(v):color);else if(i%3===0)tone.set(paint(centre(p,i)));
     v.applyMatrix4(m);xyz.push(v.x,v.y,v.z);rgb.push(tone.r,tone.g,tone.b);
     v.fromBufferAttribute(n,k).applyMatrix3(n3).normalize();nor.push(v.x,v.y,v.z);aux.push(...(stuffs[stuff]||[0,0]))
   }
 }
 const box=(x,y,z,...rest)=>put(new T.BoxGeometry(x,y,z),...rest);
 const ball=(r,...rest)=>put(new T.SphereGeometry(r,few(18),few(12)),...rest);
 const rod=(r,s,h,...rest)=>put(new T.CylinderGeometry(s,r,h,few(14)),...rest);
 const ring=(r,thick,...rest)=>put(new T.TorusGeometry(r,thick,few(8),few(28)),...rest);
 // Turned on a lathe: [radius, height] from bottom to top
 const lathe=(profile,...rest)=>put(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(max(r,1e-4),y)),few(28)),...rest);
 // Sawn from a board: an outline of [forward, up] points, rounded if smooth. Its flat side faces x.
 function slab(outline,thick,color,stuff,{smooth=false,bevel=.008,holes=[],...rest}={}){
   const line=q=>smooth?new T.CatmullRomCurve3(q.map(([x,y])=>V(x,y,0)),true,'centripetal').getPoints(lite?20:44):q.map(([x,y])=>V(x,y,0));
   const shape=new T.Shape(line(outline).map(p=>new T.Vector2(p.x,p.y)));
   for(const h of holes)shape.holes.push(new T.Path(line(h).map(p=>new T.Vector2(p.x,p.y))));
   const g=new T.ExtrudeGeometry(shape,{depth:thick-2*bevel,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
   g.translate(0,0,bevel-thick/2);g.rotateY(PI/2);put(g,color,stuff,rest)
 }
 const curve=(points,steps=12)=>new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)),false,'centripetal').getPoints(few(steps));
 // A tube along a path. The radius can change from 0 to 1.
 function tube(path,radius,color,stuff,{sides=8,rest}={}){
   const g=new T.BufferGeometry(),pos=[],nor=[],idx=[],n=path.length-1,s=few(sides),t=V(),a=V(),b=V();
   path.forEach((p,i)=>{
     t.subVectors(path[min(n,i+1)],path[max(0,i-1)]).normalize();a.set(1,0,0);if(Math.abs(t.x)>.9)a.set(0,0,1);
     a.cross(t).normalize();b.crossVectors(t,a);const r=typeof radius==='function'?radius(i/n):radius;
     for(let k=0;k<=s;k++){const u=2*PI*k/s,d=V().addScaledVector(a,cos(u)).addScaledVector(b,sin(u));pos.push(p.x+d.x*r,p.y+d.y*r,p.z+d.z*r);nor.push(d.x,d.y,d.z)}
     if(i)for(let k=0;k<s;k++){const j=i*(s+1)+k;idx.push(j-s-1,j-s,j,j-s,j+1,j)}
   });
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);
   put(g,color,stuff,rest)
 }
 // A forged blade along a path in the yz plane: a cutting side, a back and a ridge on each flat side.
 function edge(path,width,thick,bright,dark,stuff='steel'){
   const g=new T.BufferGeometry(),pos=[],n=path.length-1,t=V(),side=V(),w=typeof width==='function'?width:()=>width,rows=path.map((p,i)=>{
     t.subVectors(path[min(n,i+1)],path[max(0,i-1)]).normalize();side.set(0,-t.z,t.y).multiplyScalar(-w(i/n)/2); // towards -z for a path that climbs
     const h=thick/2*min(1,w(i/n)/(w(.3)||1));
     return [p.clone().add(side),V(p.x+h,p.y,p.z),p.clone().sub(side),V(p.x-h,p.y,p.z)]
   });
   const tint=[];
   for(let i=0;i<n;i++)for(let k=0;k<4;k++){
     const [a,b,c,d]=[rows[i][k],rows[i][(k+1)%4],rows[i+1][(k+1)%4],rows[i+1][k]];
     for(const v of [a,c,b,a,d,c]){pos.push(v.x,v.y,v.z);tint.push(k===0||k===3?bright:dark)}
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
   let i=0;put(g,0,stuff,{paint:()=>tint[i++]})
 }
 // A bent surface: at(u,v) gives its points and paint(u,v,point) their colours.
 function sheet(cols,rows,at,paint,stuff='gloss',rest={}){
   const g=new T.BufferGeometry(),c=few(cols),r=few(rows),pos=[],tint=[],idx=[],w=c+1;
   for(let j=0;j<=r;j++)for(let i=0;i<=c;i++){
     const u=i/c,v=j/r,p=at(u,v),k=j*w+i;pos.push(p.x,p.y,p.z);tint.push(typeof paint==='function'?paint(u,v,p):paint);
     if(i&&j)idx.push(k-w-1,k-1,k-w,k-w,k-1,k)
   }
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
   // Where a surface closes, both sides of the seam share their light.
   const n=g.attributes.normal,a=V(),b=V();
   for(let j=0;j<=r;j++){const k=3*j*w,l=k+3*c;if(Math.hypot(pos[k]-pos[l],pos[k+1]-pos[l+1],pos[k+2]-pos[l+2])<1e-4){a.fromArray(n.array,k).add(b.fromArray(n.array,l)).normalize();a.toArray(n.array,k);a.toArray(n.array,l)}}
   let i=0;put(g,0,stuff,{...rest,paint:()=>tint[idx[i++]]})
 }
 // Light that moves: soft diamonds and ribbons whose corners change with every frame.
 function veil(parent,verts,idx){
   const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(verts*3),3),rgba=new T.BufferAttribute(new Float32Array(verts*4),4);
   g.setAttribute('position',pos);g.setAttribute('color',rgba);g.setIndex(idx);
   const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
   mesh.frustumCulled=false;parent.add(mesh);
   return {set(i,p,c,a){pos.setXYZ(i,p.x,p.y,p.z);rgba.setXYZW(i,c.r,c.g,c.b,a)},done(){pos.needsUpdate=rgba.needsUpdate=true}}
 }
 // Flames, cold breath or souls that leave a thing at the points at(0) to at(1), a little to its sides. They rise in the world,
 // however it is held.
 function blaze(parent,at,{n=16,size=.08,rise=.24,speed=1.2,wild=.03,side=.03,colors=[0xfff6cc,0xffa62e,0xe23408]}={}){
   n=few(n);
   const idx=[],tones=colors.map(c=>new T.Color(c)),from=Array.from({length:n},(_,i)=>at((i+.5)/n).add(V(i%2?side:-side))),turn=new T.Quaternion(),[up,x,z,p,q]=[0,0,0,0,0].map(()=>V()),c=new T.Color();
   for(let i=0;i<n;i++)for(const [l,r] of [[3,4],[5,6]])for(const f of [[0,1,l],[0,l,2],[0,2,r],[0,r,1]])idx.push(...f.map(k=>7*i+k));
   const air=veil(parent,7*n,idx);
   return t=>{
     parent.getWorldQuaternion(turn).invert();up.set(0,1,0).applyQuaternion(turn);x.set(1,0,0).applyQuaternion(turn);z.set(0,0,1).applyQuaternion(turn);
     for(let i=0;i<n;i++){
       const s=(speed*t+i*.618)%1,w=size*(.75+.35*sin(i*5.1))*sin(PI*min(1,.16+s))**.8*(1-.35*s),a=min(1,s*9)*(1-s)**.7,l=s*(tones.length-1),k=Math.floor(l);
       p.copy(from[i]).addScaledVector(up,rise*s).addScaledVector(x,wild*sin(7*t+i*2.4)*s).addScaledVector(z,wild*cos(6*t+i*3.1)*s);
       c.copy(tones[k]).lerp(tones[k+1]||tones[k],l-k);
       air.set(7*i,p,c,a);c.lerp(tones.at(-1),.6);
       [[up,-.55],[up,1.5],[x,-.5],[x,.5],[z,-.5],[z,.5]].forEach(([v,d],j)=>air.set(7*i+1+j,q.copy(p).addScaledVector(v,d*w),c,0))
     }
     air.done()
   }
 }
 // Lightning along a path of points. It finds a new way fifteen times a second.
 function arcs(parent,path,{n=3,wild=.05,width=.012,color=0xd4ecff,edge:far=0x4f7dff}={}){
   const m=path.length,idx=[],core=new T.Color(color),rim=new T.Color(far),p=V(),q=V(),rand=k=>{const v=Math.sin(k*127.1)*43758.5;return v-Math.floor(v)};
   for(let i=0;i<n;i++)for(let j=1;j<m;j++)for(let k=1;k<5;k++){const a=5*(i*m+j-1),b=a+5;idx.push(a,a+k,b,b,a+k,b+k)}
   const air=veil(parent,5*n*m,idx);
   return t=>{
     const beat=Math.floor(15*t);
     for(let i=0;i<n;i++){
       const on=rand(beat*3.7+i*11.3)>.3?1:.1;
       path.forEach((at,j)=>{
         const o=5*(i*m+j),r=k=>wild*(rand(beat+j*7.3+i*31.7+k)-.5)*2*min(1,3*j/(m-1),3*(1-j/(m-1)));p.copy(at);p.x+=r(1);p.y+=.4*r(2);p.z+=r(3);
         air.set(o,p,core,on);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dz],k)=>{q.copy(p);q.x+=dx*width;q.z+=dz*width;air.set(o+1+k,q,rim,0)})
       })
     }
     air.done()
   }
 }
 function bake(parent,name=''){
   let first=null;
   for(const kind of ['lit','glow']){
     const [xyz,nor,rgb,aux]=sets[kind];if(!xyz.length)continue;
     const g=new T.BufferGeometry();
     [['position',xyz,3],['normal',nor,3],['color',rgb,3],['aux',aux,2]].forEach(([key,list,size])=>g.setAttribute(key,new T.Float32BufferAttribute(list,size)));
     const mesh=new T.Mesh(g,kind==='lit'?mat:glowing.mat??=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
     mesh.castShadow=mesh.receiveShadow=kind==='lit';mesh.name=first?'':name;parent.add(mesh);first??=mesh;
     sets[kind]=[[],[],[],[]]
   }
   return first
 }
 return {T,V,PI,put,box,ball,rod,ring,lathe,slab,curve,tube,edge,sheet,blaze,arcs,bake,lite}
}

// The weapon of each fighter, in roster order. long is the distance from the grip to the tip. trail says where along
// the weapon its light begins (0 grip, 1 tip) and how wide it is, hue its colour (else the fighter's). voice is the extra
// sound of a hit. build() gets the workshop and a parent to add to. It may return flex(open) for parts that open and close,
// or a function of the time, like every other thing here.
const arms=[
 {id:'katana',name:'Dawn Blade',long:1.374,tip:.094,trail:[.34,1],voice:'steel',build({V,rod,lathe,edge,box,bake},g){
   rod(.026,.026,.38,0x951827,'cloth',{at:[0,-.09,0]});
   for(let j=0;j<8;j++)box(.057,.011,.057,j%2?0xf3ae53:0x611019,'cloth',{at:[0,-.26+j*.045,0],turn:[0,Math.PI/4,0]});
   lathe([[.02,0],[.09,.004],[.094,.012],[.09,.02],[.02,.024]],0xf3ae53,'gold',{at:[0,.082,0]});
   rod(.03,.026,.045,0x823f29,'wood',{at:[0,.125,0]});bake(g);
   const at=t=>V(0,.146+1.228*t,.094*t*t);
   edge(Array.from({length:13},(_,i)=>at(i/12)),t=>t<.9?.08:.08*(1-t)/.1,.034,0xf9fcff,0x93b9d4);
   return bake(g,'Blade')
 }},
 {id:'frostbow',name:'Winter Bow',long:1.06,trail:[.5,1.1],voice:'ice',build({V,curve,tube,edge,rod,bake},g,unstrung){
   for(const s of [-1,1]){
     tube(curve([[0,0,0],[0,.16*s,.008],[0,.34*s,.042],[0,.55*s,.155],[0,.72*s,.21],[0,.84*s,.17]],14),t=>.03-.015*t,0x4b4970,'wood');
     for(const [y,z,r] of [[.13,.004,.031],[.33,.04,.029],[.56,.158,.026]])rod(r,r,.03,0xe3d6ab,'gold',{at:[0,y*s,z]});
     // A crescent of ice on each limb
     edge(curve([[0,.42*s,.02],[0,.62*s,.03],[0,.84*s,.07],[0,1.06*s,.2]],10),t=>.15*Math.sin(Math.PI*Math.min(.98,.12+.86*t))**.7,.034,...(s>0?[0xe9fdff,0x63d4f5]:[0x63d4f5,0xe9fdff]),'gloss');
     if(!unstrung)tube([V(0,.84*s,.17),V(0,0,.19)],.0032,0xd9fbff,'glow',{sides:4})
   }
   rod(.034,.034,.2,0x28cef3,'cloth');
   return bake(g,'Blade')
 }},
 {id:'kama',name:'Fox Sickles',long:.66,trail:[.4,1.25],voice:'hook',build({curve,tube,edge,rod,ring,bake,V},g){
   rod(.022,.026,.62,0x471c4f,'wood',{at:[0,.17,0]});
   for(let j=0;j<5;j++)ring(.026,.007,0xb476ff,'cloth',{at:[0,-.1+j*.05,0],turn:[Math.PI/2,0,0]});
   rod(.034,.034,.05,0xbec8e4,'gold',{at:[0,.47,0]});rod(.03,.012,.05,0xbec8e4,'gold',{at:[0,.505,0]});
   edge(curve([[0,.46,.05],[0,.5,-.06],[0,.5,-.2],[0,.42,-.34],[0,.27,-.44]],14),t=>.105*(1-t)**.55+.004,.026,0xbc95ff,0xf9fcff);
   tube(curve([[0,-.14,0],[.03,-.24,.02],[0,-.33,.05]],8),t=>.012*(1-.6*t),0xb476ff,'cloth',{sides:5});
   return bake(g,'Blade')
 }},
 {id:'rapier',name:'Queen’s Rapier',long:1.3,trail:[.62,.55],voice:'bell',build({V,curve,tube,edge,rod,lathe,ball,ring,bake},g){
   rod(.019,.022,.17,0x6d2f42,'leather',{at:[0,-.02,0]});
   for(let j=0;j<6;j++)ring(.022,.0035,0xffd98a,'gold',{at:[0,-.09+j*.028,0],turn:[Math.PI/2,0,0]});
   ball(.034,0xe9b872,'gold',{at:[0,-.135,0]});ball(.019,0xe4305e,'gloss',{at:[0,-.172,0]});
   // Cup, crossbar and the sweeps that guard her fingers
   lathe([[.02,.075],[.075,.082],[.105,.1],[.112,.125],[.106,.122],[.07,.092],[.02,.086]],0xffc648,'gold');
   tube(curve([[0,.09,.15],[0,.075,.05],[0,.075,-.05],[0,.11,-.16]],10),.009,0xffc648,'gold');
   tube(curve([[0,.09,-.1],[0,.02,-.125],[0,-.07,-.1],[0,-.13,-.02]],12),.008,0xffc648,'gold');
   tube(curve([[.03,.1,-.09],[.085,.05,-.06],[.07,-.02,-.05],[.02,-.1,-.02]],12),.006,0xffe6b4,'gold');
   for(const z of [.155,-.17])ball(.017,0xfff8ee,'gloss',{at:[0,z>0?.092:.114,z]});
   edge([V(0,.1,0),V(0,.5,0),V(0,.95,0),V(0,1.22,0),V(0,1.3,0)],t=>.052*(1-.62*t),.03,0xffffff,0xf1c9d8);
   return bake(g,'Blade')
 }},
 {id:'hammers',name:'Bass Hammers',long:.7,trail:[.62,1.5],voice:'bass',build({rod,box,ring,lathe,bake,PI},g){
   rod(.022,.022,.72,0x2d2a2c,'leather',{at:[0,.19,0]});
   for(let j=0;j<7;j++)ring(.0235,.0055,0xf0b92a,'cloth',{at:[0,-.12+j*.037,0],turn:[PI/2,0,0]});
   rod(.034,.03,.06,0x8b9098,'steel',{at:[0,-.19,0]});rod(.04,.04,.05,0x8b9098,'steel',{at:[0,.44,0]});
   // Each head is a loudspeaker with a cone at both ends
   box(.2,.2,.25,0x3a3638,'steel',{at:[0,.57,0]});
   for(const y of [.485,.655])box(.21,.022,.262,0xf0b92a,'steel',{at:[0,y,0]});
   for(const s of [-1,1]){
     lathe([[.108,0],[.118,.012],[.118,.05],[.104,.06],[.098,.05]],0x8b9098,'steel',{at:[0,.57,s*.115],turn:[s*PI/2,0,0]});
     lathe([[.1,.05],[.088,.056],[.03,.022],[.001,.022]],0x1b181a,'matt',{at:[0,.57,s*.115],turn:[s*PI/2,0,0]});
     lathe([[.036,.026],[.03,.04],[.001,.047]],0xffd84a,'glow',{at:[0,.57,s*.115],turn:[s*PI/2,0,0]});
     ring(.094,.006,0xffcf3a,'glow',{at:[0,.57,s*.17]})
   }
   rod(.05,.035,.03,0xf0b92a,'steel',{at:[0,.685,0]});
   return bake(g,'Blade')
 }},
 {id:'fan',name:'Thinker’s Fan',long:.92,trail:[.3,1.5],voice:'wind',build({T,V,rod,ball,box,edge,put,bake,PI},g){
   // Nine leaves on one pin. Closed they lie on each other like a baton, open they make a half moon.
   const leaves=[],n=9,a=.155;
   const leaf=new T.BufferGeometry(),xyz=[],rows=[[.3,1],[.42,1],[.56,1],[.7,1],[.82,1],[.86,1]],p=(r,u,x)=>[x,r*Math.cos(u*a/2)-.0,-r*Math.sin(u*a/2)];
   for(let j=0;j<rows.length-1;j++)for(const [u0,u1,x0,x1] of [[-1,0,0,.012],[0,1,.012,0]]){
     const A=p(rows[j][0],u0,x0),B=p(rows[j][0],u1,x1),C=p(rows[j+1][0],u1,x1),D=p(rows[j+1][0],u0,x0);xyz.push(...A,...C,...B,...A,...D,...C)
   }
   leaf.setAttribute('position',new T.Float32BufferAttribute(xyz,3));leaf.computeVertexNormals();
   for(let i=0;i<n;i++){
     const h=new T.Group();g.add(h);leaves.push(h);
     const green=[0x1d6b38,0x2f9350,0x3da457,0x9de07c,0xf0cf8e];
     put(leaf,0,'cloth',{paint:v=>{const r=Math.hypot(v.y,v.z);return r>.835?green[4]:r>.78?green[3]:r<.43?green[0]:green[1+((i+(r>.6?1:0))%2)]}});
     box(.014,.8,.02,i===0||i===n-1?0x3b261b:0x8a5a34,'wood',{at:[-.004,.45,0]});
     box(.016,.09,.026,0xf0cf8e,'gold',{at:[-.004,.87,0]});
     edge([V(0,.82,0),V(0,.92,0),V(0,.96,0)],t=>.05*(1-t),.018,0xffffff,0xb9e8b0);
     bake(h,i?'':'Blade')
   }
   rod(.026,.03,.16,0x3b261b,'wood',{at:[0,-.02,0]});ball(.03,0xf0cf8e,'gold',{at:[0,.06,0],size:[.8,1,1]});
   rod(.008,.002,.2,0x3da457,'cloth',{at:[0,-.2,.01]});bake(g);
   const flex=open=>leaves.forEach((h,i)=>{h.rotation.x=(i-(n-1)/2)*a*(.05+.95*open);h.position.x=(i-(n-1)/2)*.0022*(1-open)});flex(1);
   return {flex}
 }},
 {id:'axe',name:'Trail Axe',long:.92,trail:[.66,1.6],voice:'wood',build({curve,tube,slab,rod,ring,box,edge,bake,PI,V},g){
   tube(curve([[0,-.4,.05],[0,-.3,.01],[0,0,0],[0,.4,-.012],[0,.84,0]],14),t=>.024+.006*(t<.08),0xa86a3a,'wood');
   for(let j=0;j<8;j++)ring(.0275,.0065,j%2?0x33241c:0x5a3a28,'leather',{at:[0,-.13+j*.032,0],turn:[PI/2,0,0]});
   // Bearded head, a poll behind it and the orange band that finds it again in the snow
   slab([[-.075,.64],[.06,.66],[.13,.58],[.2,.47],[.235,.6],[.245,.74],[.21,.88],[.12,.82],[.06,.8],[-.075,.82]],.05,0x59606c,'steel',{bevel:.012});
   edge(curve([[0,.45,-.205],[0,.58,-.25],[0,.74,-.262],[0,.9,-.215]],8),t=>.062*Math.sin(PI*(.12+.76*t)),.03,0xffffff,0xcfd8e2);
   box(.062,.16,.075,0x3f434c,'steel',{at:[0,.73,.06]});
   rod(.031,.031,.045,0xf0702c,'gloss',{at:[0,.56,0]});rod(.031,.031,.02,0xffd9a0,'gloss',{at:[0,.51,0]});
   return bake(g,'Blade')
 }},
 {id:'trident',name:'Storm Trident',long:1.42,trail:[.68,1.1],voice:'water',build({V,curve,tube,edge,rod,ball,ring,lathe,bake,PI},g){
   rod(.021,.023,1.95,0x274a6e,'wood',{at:[0,.02,0]});
   for(let j=0;j<9;j++)ring(.0255,.0075,0xd9c190,'cloth',{at:[0,-.12+j*.03,0],turn:[PI/2,0,.2]});
   for(const y of [-.55,.5,.72])rod(.029,.029,.05,0xcaa257,'gold',{at:[0,y,0]});
   ball(.036,0xcaa257,'gold',{at:[0,-.97,0]});
   lathe([[.024,.92],[.05,.95],[.056,.99],[.03,1.03]],0xcaa257,'gold');ball(.034,0x45b4ff,'glow',{at:[0,.985,0],size:[1.35,1,1.35]});
   // The fork stands in the yz plane, so it reads from the side
   edge([V(0,1.02,0),V(0,1.2,0),V(0,1.36,0),V(0,1.46,0)],t=>t<.55?.036:.075*(1-t)/.45,.03,0xffffff,0x9fc7e6);
   for(const s of [-1,1]){
     tube(curve([[0,1,0],[0,1,.07*s],[0,1.05,.135*s],[0,1.14,.15*s]],10),.015,0xcaa257,'gold');
     edge(curve([[0,1.1,.15*s],[0,1.22,.155*s],[0,1.33,.14*s],[0,1.4,.125*s]],7),t=>t<.5?.03:.07*(1-t)/.5,.026,0xffffff,0x9fc7e6);
     edge([V(0,1.16,.15*s),V(0,1.115,.205*s),V(0,1.09,.23*s)],t=>.034*(1-t)+.002,.016,0xffffff,0x9fc7e6)
   }
   return bake(g,'Blade')
 }},
 {id:'ladle',name:'Secret Ladle',long:1.24,trail:[.7,1.7],voice:'bonk',build({curve,tube,rod,ball,ring,lathe,put,bake,T,PI},g){
   tube(curve([[0,-.3,.03],[0,-.2,0],[0,.3,0],[0,.8,0],[0,.98,.02],[0,1.04,.05]],18),t=>.021+.006*(t<.1),0x8a5a34,'wood');
   ring(.034,.009,0xb9a05a,'gold',{at:[0,-.335,.03],turn:[0,PI/2,0]});
   for(const y of [-.12,.12])rod(.026,.026,.03,0xb9a05a,'gold',{at:[0,y,0]});
   // A copper bowl that opens forward, brimful
   lathe([[.001,-.13],[.07,-.118],[.125,-.075],[.152,-.01],[.158,.03],[.166,.04],[.15,.036],[.143,.0]],0xd98a4e,'gold',{at:[0,1.13,.055],turn:[-PI/2,0,0],size:[1,1,1.08]});
   put(new T.CircleGeometry(.148,28),0xc7291c,'gloss',{at:[0,1.13,.028],turn:[0,PI,0],size:[1,1.08,1],paint:v=>Math.hypot(v.x-.04,v.y-.05)<.05?0xff8a4a:0xc7291c});
   for(const [x,y,r] of [[-.06,1.17,.018],[.05,1.1,.022],[.01,1.19,.012]])ball(r,0x7fae3a,'gloss',{at:[x,y,.024],size:[1,1,.5]});
   for(const [x,y,l] of [[.06,.99,.07],[-.035,.965,.11],[.1,1.03,.045]])ball(.016,0xc7291c,'gloss',{at:[x,y-l/2,-.0],size:[1,l/.022,1]});
   return bake(g,'Blade')
 }},
 {id:'guitar',name:'Axe Guitar',long:1.06,trail:[.46,1.7],voice:'chord',build({V,slab,box,rod,ball,edge,curve,bake,PI},g){
   // Held by the neck. The body has two horns and a steel rim that means it.
   slab([[.05,.42],[.17,.36],[.235,.42],[.2,.54],[.16,.62],[.2,.72],[.265,.86],[.2,.99],[.05,1.0],[0,.94],[-.05,1.0],[-.19,.99],[-.24,.86],[-.18,.72],[-.14,.62],[-.17,.55],[-.13,.45],[-.05,.47]],.075,0x14a38d,'gloss',{smooth:true,bevel:.016});
   slab([[.03,.52],[.12,.5],[.1,.62],[.14,.76],[.08,.84],[-.04,.8],[-.05,.6]],.086,0x0d1c22,'gloss',{smooth:true,bevel:.004});
   for(const y of [.6,.7])box(.094,.03,.1,0x1d1d21,'matt',{at:[0,y,.01]});
   for(const y of [.6,.7])box(.097,.006,.09,0xd6dee2,'steel',{at:[0,y,.01]});
   box(.098,.024,.1,0xd6dee2,'steel',{at:[0,.8,.01]});
   for(const [y,z] of [[.8,-.13],[.87,-.11],[.9,-.05]])rod(.015,.013,.1,0xf4fbff,'steel',{at:[0,y,z],turn:[0,0,PI/2]});
   box(.036,.94,.052,0xd9a866,'wood',{at:[0,.09,0]});box(.008,.94,.054,0x3a2218,'wood',{at:[.02,.09,0]});box(.008,.94,.054,0x3a2218,'wood',{at:[-.02,.09,0]});
   for(let i=0;i<11;i++)box(.05,.004,.054,0xd6dee2,'steel',{at:[0,.5-.082*i+.0022*i*i,0]});
   slab([[-.03,-.36],[.03,-.36],[.075,-.44],[.06,-.56],[-.02,-.6],[-.045,-.48]],.034,0x14a38d,'gloss',{bevel:.006});
   for(let i=0;i<3;i++)for(const s of [-1,1])ball(.013,0xf4fbff,'steel',{at:[0,-.43-.045*i,s*(.066-.004*i)],size:[.8,1,1.4]});
   for(let i=0;i<4;i++)for(const s of [-1,1])box(.0024,1.2,.0028,0xf6fbff,'glow',{at:[s*.05,.2,-.018+.012*i]});
   edge(curve([[0,.4,-.225],[0,.54,-.205],[0,.63,-.18],[0,.74,-.22],[0,.87,-.29],[0,1.02,-.2],[0,1.06,-.06]],20),t=>.062*Math.sin(PI*(.08+.84*t))**.5,.04,0xffffff,0x8ff0dc);
   return bake(g,'Blade')
 }},
 {id:'surmene',name:'Sürmene Blade',long:1.24,trail:[.4,1.35],voice:'steel',build({V,curve,tube,edge,rod,ring,ball,box,lathe,bake,PI},g){
   // The knife his coast is known for, forged as long as a sword: walnut and brass, a straight back and a full belly
   tube(curve([[0,-.23,.05],[0,-.17,.012],[0,-.06,0],[0,.06,0],[0,.13,0]],12),t=>.034-.02*Math.sin(PI*t)**2,0x5b321d,'wood',{rest:{size:[.85,1,1.15]}});
   ball(.044,0x3a1f12,'wood',{at:[0,-.235,.055],size:[.8,.85,1.2]});
   for(const y of [-.12,-.03,.06])for(const s of [-1,1])ball(.0085,0xf0c878,'gold',{at:[s*.018,y,0],size:[.6,1,1]});
   lathe([[.02,0],[.04,.004],[.046,.02],[.04,.036],[.02,.04]],0xcf9f4e,'gold',{at:[0,.125,0],size:[.8,1,1.35]});
   ring(.013,.004,0xcf9f4e,'gold',{at:[0,-.29,.06],turn:[0,PI/2,0]});
   // Claret and blue, as on every balcony at home
   for(const [k,c] of [0x9a1f3f,0x3f8fe0].entries())tube(curve([[0,-.3,.06],[.012-.024*k,-.38,.07],[.02-.04*k,-.47,.05+.03*k]],8),t=>.006+.007*t,c,'cloth',{sides:6});
   edge(curve([[0,.155,-.004],[0,.5,.0],[0,.85,-.012],[0,1.08,-.004],[0,1.24,.05]],20),t=>t<.62?.095+.055*t/.62:.15*(1-((t-.62)/.38)**2.2)+.002,.036,0xfbfdff,0x9aa7b8);
   for(let j=0;j<5;j++)box(.026,.012,.012,0xcf9f4e,'gold',{at:[0,.26+.075*j,.022],turn:[PI/4,0,0]});
   return bake(g,'Blade')
 }}
];
