// The simulation owns all hit tests. This layer only interpolates and draws them.
function makeWorld(canvas,looks=[]){
 const T=THREE,V=(...v)=>new T.Vector3(...v),scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.06,300);
 const {PI,sin,cos,max,min,abs}=Math, TAU=2*PI, up=V(0,1,0), tmp=V();
 const unit=x=>min(1,max(0,x)), eased=x=>{x=unit(x);return x*x*(3-2*x)}, envelope=(t,inTime=.14,outTime=.20)=>unit(t/inTime)*unit((1-t)/outTime);
 const short=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
 const tint=roster.map(r=>r.tint),light=roster.map(r=>r.light);
 const owner=[0,1],seats=[],which=q=>q.hero??q.i;
 // A committed strike can miss when its target sidesteps. Keep the camera
 // locked to the opponent while the weapon and its trails follow the strike.
 const facing=p=>p?.attackYaw??p?.yaw??0;
 let renderer,soft=false;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})||canvas.getContext('webgl',{alpha:false,antialias:true});
 if(gl){renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.55))}
 else {soft=true;renderer=makeSoftwareRenderer(canvas)}
 const env=arenaManager(scene),models=roster.map((_,i)=>createFighter(i,soft,looks[i])),arrows=[],worn=roster.map((_,i)=>JSON.stringify(looks[i]||{}));
 let width=0,height=0,camAngle=0,orbit=0,clock=0,lastT=-1;
 const kick={age:1,amount:0,yaw:0};
 const reduceMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const shade=document.createElement('canvas');shade.width=shade.height=96;
 const c=shade.getContext('2d'),gr=c.createRadialGradient(48,48,0,48,48,47);
 gr.addColorStop(0,'rgba(15,10,17,.98)');gr.addColorStop(.45,'rgba(15,10,17,.72)');gr.addColorStop(1,'rgba(15,10,17,0)');
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 const sg=new T.PlaneGeometry(2.36,1.62),map=new T.CanvasTexture(shade);
 map.colorSpace=T.SRGBColorSpace;
 for(const f of models){
   f.shadow=new T.Mesh(sg,new T.MeshBasicMaterial({map,transparent:true,opacity:.95,depthWrite:false}));
   f.shadow.rotation.x=-PI/2;
   f.path=[];f.ribbons=[];f.composure=0;
   scene.add(f.root,f.shadow);
 }
 // Dress a fighter in goods of the market. Building one takes a tenth of a second, so only a new look does it.
 function dress(hero,look={}){
   const key=JSON.stringify(look),old=models[hero];
   if(worn[hero]===key)return false;
   worn[hero]=key;scene.remove(old.root);
   old.root.traverse(o=>{o.geometry?.dispose();if(o.material!==glowing.mat)o.material?.dispose()});
   models[hero]=Object.assign(createFighter(hero,soft,look),{shadow:old.shadow,path:[],ribbons:old.ribbons,composure:0});
   scene.add(models[hero].root);lastT=-1;return true
 }
 // In a ranked duel both may choose the same fighter. The rival is then a second model, darker and with a red ring.
 let twin=null;
 const modelOf=q=>twin&&q.i===twin.seat&&which(q)===twin.hero?twin:models[which(q)];
 function double(seat,hero,look){
   if(twin){scene.remove(twin.root,twin.shadow);for(const r of twin.ribbons)scene.remove(r);
     twin.root.traverse(o=>{o.geometry?.dispose();if(o.material!==glowing.mat)o.material?.dispose()});twin.shadow.material.dispose()}
   twin=null;lastT=-1;if(hero===undefined)return;
   twin=Object.assign(createFighter(hero,soft,look),{seat,hero,shadow:new T.Mesh(sg,models[hero].shadow.material.clone()),path:[],ribbons:[],composure:0});
   twin.shadow.rotation.x=-PI/2;
   const dyes=new Set();twin.root.traverse(o=>{if(o.material?.color&&o.material!==glowing.mat)dyes.add(o.material)});
   for(const m of dyes)m.color.multiply(new T.Color(.9,.52,.5));
   scene.add(twin.root,twin.shadow)
 }
 // Geometry is shared between repeated effects. A mesh is checked out only
 // for the current frame, so a replay or roster swap cannot leave stale FX.
 const pools=[],byGeometry=new Map(),add=T.AdditiveBlending,over=T.NormalBlending;
 const gem=new T.OctahedronGeometry(1),puff=new T.IcosahedronGeometry(1,0);
 const ring=new T.RingGeometry(.966,1,64),fine=new T.RingGeometry(.987,1,72);
 const lane=new T.PlaneGeometry(1,1).translate(0,.5,0),landing=new T.RingGeometry(.86,1,40);
 const disk=new T.CircleGeometry(1,54),crescent=new T.RingGeometry(.944,1,24,1,0,2.01);
 const front=new T.CylinderGeometry(1,.79,1,64,1,true),band=new T.RingGeometry(.886,1,64);
 const facet=new T.RingGeometry(.89,1,6,1,PI/6),pane=new T.CircleGeometry(1,6,PI/6);
 const segment=new T.RingGeometry(.926,1,14,1,0,PI*.497);
 function geometry(coords,indices){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(indices);
   return geo;
 }
 // A six-point frost seal, a broken perimeter and radial fractures.
 function engraving(mode){
   const xyz=[],idx=[];
   function strip(x,y,u,v,r,s){
     const len=Math.hypot(u-x,v-y)||1,h=(v-y)/len,k=(x-u)/len,n=xyz.length/3;
     xyz.push(x+h*r,y+k*r,0,x-h*r,y-k*r,0,u+h*s,v+k*s,0,u-h*s,v-k*s,0);
     idx.push(n,n+1,n+2,n+2,n+1,n+3);
   }
   const n=mode===0?6:mode===1?16:10;
   for(let j=0;j<n;j++){
     const a=j*TAU/n,x=cos(a),y=sin(a);
     if(mode===0){
       strip(x*.1,y*.1,x*.86,y*.86,.018,.009);
       for(let s of [-1,1]){
         strip(x*.45,y*.45,x*.61-y*s*.14,y*.61+x*s*.14,.025,.005);
         strip(x*.36,y*.36,cos(a+s*PI/6)*.247,sin(a+s*PI/6)*.247,.009,.021);
       }
     }else if(mode===1){
       const b=a+.214;
       strip(x*.932,y*.932,cos(b)*.932,sin(b)*.932,.018,.007);
       if(j%2===0)strip(x*.99,y*.99,x*.836,y*.836,.026,0);
     }else{
       let u=x*.105,v=y*.105;
       for(let i=0;i<5;i++){
         const b=a+.158*sin(i*18+j*7),d=(.27+i*.167)*(.926+.064*cos(j*3));
         const X=d*cos(b),Y=d*sin(b);
         strip(u,v,X,Y,.018-i*.003,.014-i*.003);
         if(i===2)strip(u,v,u+.22*cos(a-.65),v+.22*sin(a-.65),.009,0);
         u=X;v=Y;
       }
     }
   }
   return geometry(xyz,idx);
 }
 const frost=engraving(0),teeth=engraving(1),faults=engraving(2);
 // A wave after Hokusai: striped back, hollow face, foam reaching out like claws. It runs towards -Z.
 const swell=(()=>{
   const rows=[[1.35,0,0x0f3a70],[.74,.3,0x17508f],[.3,.76,0x2670b0],[0,1.12,0x6fb7de],[-.26,1.3,0xf0faff],[-.53,1.24,0xffffff],[-.73,1.01,0xcfeaf7],[-.54,.9,0x5aa9d6],[-.33,.66,0x2a78b8],[-.27,.36,0x1a5595],[-.46,.1,0x8ecbe8],[-.86,0,0xffffff]];
   const n=18,xyz=[],rgb=[],c=new T.Color();
   const at=(i,j)=>{const u=i/n*2-1,h=max(.02,cos(u*1.53))**.6*(1+.07*sin(9*u+1));return V(1.95*u,rows[j][1]*h,rows[j][0]*(.5+.5*h)+.62*u*u)};
   const face=(hex,k,...p)=>{c.setHex(hex).multiplyScalar(k);for(const q of p){xyz.push(q.x,q.y,q.z);rgb.push(c.r,c.g,c.b)}};
   for(let i=0;i<n;i++){
     for(let j=0;j<rows.length-1;j++){
       const a=at(i,j),b=at(i+1,j),d=at(i,j+1),e=at(i+1,j+1),k=j<3?(i%3?1.12:.72):j>6&&j<10?(i%2?1.12:.82):1;
       face(rows[j+(j>3)][2],k,a,b,d);face(rows[j+1][2],k*.95,b,e,d)
     }
     for(const s of [.3,.8]){
       const q=t=>at(i,6).lerp(at(i+1,6),t),l=.12+.13*abs(sin(i*4.7+s*9)),m=q(s).add(V(0,-l*.62,-l)),r=q(s+.05).add(V(.02,-l*1.7,-l*.72));
       face(0xffffff,1,q(s-.26),q(s+.26),m);face(0xe4f5ff,1,q(s-.1),m,r)
     }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g
 })();
 // The crown of a splash, one unit wide and tall: clear at the foot, white at the tips.
 const splash=(()=>{
   const xyz=[],rgba=[],idx=[],n=36;
   for(let i=0;i<=n;i++){
     const a=TAU*i/n,h=[1,.42,.74,.36,.9,.5][i%6];
     for(const [r,y,k] of [[.7,0,0],[.76+.08*h,.5*h,1],[.86+.16*h,h,2]]){xyz.push(r*sin(a),y,r*cos(a));rgba.push(...[[.1,.42,.75,.5],[.3,.7,.95,.8],[1,1,1,.95]][k])}
     if(i)for(let j=0;j<2;j++){const q=i*3+j;idx.push(q-3,q-2,q,q,q-2,q+1)}
   }
   const g=geometry(xyz,idx);g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));return g
 })();
 // One licking tongue of fire, a unit tall: the body from orange to red, then its pale core.
 const [tongue,ember]=[[[1,.8,.3,0],[1,.7,.16,.95],[1,.5,.07,.95],[1,.33,.05,.92],[.93,.19,.04,.8],[.75,.08,.03,.1]],[[1,.97,.75,0],[1,.97,.72,1],[1,.9,.45,1],[1,.8,.26,.9],[1,.66,.15,.6],[1,.55,.1,0]]].map(tones=>{
   const xyz=[],rgba=[],idx=[],n=6;
   [[0,1.05],[.07,1],[.28,.86],[.54,.52],[.79,.21],[1,0]].forEach(([y,r],j)=>{for(let i=0;i<=n;i++){const a=TAU*i/n+y;xyz.push(.5*r*sin(a)+.13*sin(4.4*y),y,.5*r*cos(a)+.07*sin(3*y+1));rgba.push(...tones[j]);if(i&&j){const q=j*(n+1)+i;idx.push(q-n-2,q-n-1,q-1,q-1,q-n-1,q)}}});
   const g=geometry(xyz,idx);g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));return g
 });
 function flame(x,y,z,h,w,j=0){
   for(const g of [tongue,ember]){
     const k=g===ember?.56:1,o=fx(g,0xffffff,w,x,y,z,1,over);o.material.vertexColors=true;
     o.rotation.set(.13*sin(clock*7+j*2.3),clock*1.3+j*1.9,.13*cos(clock*6+j*3.1));o.scale.set(.46*h*k+.02,h*k*(g===ember?1.12:1),.46*h*k+.02)
   }
 }
 // Ferit's hearth: a ring of stones and four crossed logs, lit from inside.
 const hearth=(()=>{
   const xyz=[],rgb=[],c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion();
   const part=(geo,p,dir,s,hex)=>{
     const a=geo.toNonIndexed().applyMatrix4(m.compose(p,q.setFromUnitVectors(up,dir.normalize()),s)).attributes.position,v=[V(),V(),V()];
     for(let i=0;i<a.count;i+=3){
       v.forEach((w,k)=>w.fromBufferAttribute(a,i+k));const mid=v[0].clone().add(v[1]).add(v[2]).divideScalar(3),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
       const warm=max(0,-(n.x*mid.x+n.z*mid.z)/(Math.hypot(mid.x,mid.z)||1));
       c.setHex(hex).multiplyScalar(.5+.45*max(0,n.y));c.r+=.5*warm;c.g+=.17*warm;c.b+=.03*warm;
       for(const w of v){xyz.push(w.x,w.y,w.z);rgb.push(c.r,c.g,c.b)}
     }
   };
   for(let j=0;j<8;j++){const a=TAU*j/8;part(new T.IcosahedronGeometry(1,0),V(.44*sin(a),.055,.44*cos(a)),V(sin(j*3),2,cos(j*5)),V(.105+.02*sin(j*7),.085+.02*cos(j*4),.1),j%2?0x8b8791:0x6f6b78)}
   for(let j=0;j<4;j++){const a=TAU*j/4+.4;part(new T.CylinderGeometry(.036,.05,.62,7),V(.15*sin(a),.17,.15*cos(a)),V(-sin(a),.95,-cos(a)),V(1,1,1),j%2?0x7a4a2c:0x623a24)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g
 })();
 const line=new T.CylinderGeometry(1,1,2,6,1,true);
 // Signs that stand in the air: a note, a star, a tick, a crown and the tile of a chessboard.
 const sign=(...outlines)=>new T.ShapeGeometry(outlines.map(q=>new T.Shape(q.map(([x,y])=>new T.Vector2(x,y))))),
   round=(x,y,r,k=1)=>Array.from({length:14},(_,i)=>[x+r*cos(TAU*i/14),y+k*r*sin(TAU*i/14)]);
 const note=sign(round(-.22,-.62,.3,.78),[[.02,-.6],[.11,-.6],[.11,.75],[.02,.75]],[[.1,.75],[.55,.4],[.5,.05],[.4,.3],[.1,.42]]),
   star=sign(Array.from({length:10},(_,i)=>{const r=i%2?.42:1,a=PI/2+i*PI/5;return [r*cos(a),r*sin(a)]})),
   tick=sign([[-.9,.05],[-.6,.35],[-.25,-.1],[.7,.95],[.98,.68],[-.22,-.72]]),
   tiara=sign([[-.9,-.6],[.9,-.6],[1,.5],[.5,0],[0,.8],[-.5,0],[-1,.5]]),tile=new T.PlaneGeometry(1,1),
   zed=sign([[-.7,.8],[.7,.8],[.7,.55],[-.3,-.52],[.7,-.52],[.7,-.8],[-.7,-.8],[-.7,-.55],[.3,.52],[-.7,.52]]),half=new T.CircleGeometry(1,30,0,PI),
   leaf=sign([[0,1],[.16,.55],[.42,.72],[.4,.36],[.92,.42],[.66,.1],[.8,-.22],[.3,-.22],[.05,-.4],[.04,-.95],[-.04,-.95],[-.05,-.4],[-.3,-.22],[-.8,-.22],[-.66,.1],[-.92,.42],[-.4,.36],[-.42,.72],[-.16,.55]]);
 // A cone of light, one unit tall and wide, brightest at the lamp
 const cone=new T.CylinderGeometry(.07,1,1,26,1,true).translate(0,.5,0),fade=[];
 for(let i=0;i<cone.attributes.position.count;i++)fade.push(1,1,1,cone.attributes.position.getY(i)>.5?.9:.03);
 cone.setAttribute('color',new T.Float32BufferAttribute(fade,4));
 // A queen in green and the king of the other side. The light is painted on.
 const pieces=[[[[.13,0],[.135,.03],[.1,.06],[.055,.12],[.045,.24],[.06,.29],[.045,.31],[.075,.39],[.05,.38],[.025,.42],[0,.43]],0x54b83e],
   [[[.135,0],[.14,.035],[.1,.065],[.06,.13],[.05,.27],[.07,.33],[.05,.35],[.07,.42],[.03,.44],[.018,.46],[.018,.52],[0,.53]],0xe9dcc0]].map(([rim,hex])=>{
   const g=new T.LatheGeometry(rim.map(([x,y])=>new T.Vector2(x,y)),18),n=g.attributes.normal,rgb=[],c=new T.Color();
   for(let i=0;i<n.count;i++){c.setHex(hex).multiplyScalar(.34+.4*max(0,n.getY(i))+.62*max(0,.55*n.getX(i)+.8*n.getZ(i)));rgb.push(c.r,c.g,c.b)}
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g
 });
 // A forked bolt in the XY plane, one unit tall and striking the origin. First the core, then its glow.
 const bolts=[.0055,.0165].map(wide=>{
   const xyz=[],idx=[],strip=(p,w)=>p.forEach((q,i)=>{
     const a=p[max(0,i-1)],b=p[min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[1]-a[1])/l,v=(a[0]-b[0])/l,k=w*(1-.55*i/(p.length-1)),n=xyz.length/3;
     xyz.push(q[0]+u*k,q[1]+v*k,0,q[0]-u*k,q[1]-v*k,0);if(i)idx.push(n-2,n-1,n,n,n-1,n+1)
   });
   strip([[.2,1],[.15,.9],[.19,.86],[.09,.72],[.135,.68],[.04,.53],[.09,.49],[.02,.35],[.06,.31],[-.02,.16],[.02,.13],[0,0]],wide);
   strip([[.04,.53],[-.04,.47],[-.02,.44],[-.1,.35],[-.08,.32],[-.13,.22]],wide*.55);strip([[.135,.68],[.21,.6],[.19,.57],[.27,.47],[.25,.44],[.29,.36]],wide*.5);
   return geometry(xyz,idx)
 });
 // Running water on the deck, one unit long and fading towards +Z.
 const stream=(()=>{
   const xyz=[],rgba=[],idx=[];
   for(let i=0;i<=16;i++)for(let j=0;j<=8;j++){
     const v=j/8,edge=1-(i/8-1)**4;
     xyz.push((i/8-1)*(1+.05*sin(j*2.6+i)),0,v);rgba.push(1,1,1,edge*(1-v)*(i%3?.38:1));
     if(i&&j){const k=i*9+j;idx.push(k-10,k-9,k-1,k-1,k-9,k)}
   }
   const g=geometry(xyz,idx);g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));return g
 })();
 // Bending the shield around the fighter leaves their silhouette readable.
 function shieldArc(h){
   const xyz=[],idx=[];
   for(let i=0;i<=22;i++){
     const a=(i/22-.5)*2.67,r=1.022-.19*(1-cos(a)),w=h*(.27+.73*cos(a)),n=i*2;
     xyz.push(sin(a)*r,-w,-cos(a)*r,sin(a)*r,w,-cos(a)*r);
     if(i)idx.push(n-2,n-1,n+1,n+1,n,n-2);
   }
   return geometry(xyz,idx);
 }
 const shield=shieldArc(.59),edge=shieldArc(.026);
 // Guests share the finisher effects of their style in a color of their own.
 const flair=roster.map(r=>r.flair);let paint=0;
 function repaint(c){
   const [r,g,b]=[c>>16,c>>8&255,c&255],v=max(r,g,b),keep=1-min(r,g,b)/(v||1);
   return [16,8,0].reduce((sum,k)=>sum+(Math.round(v*(1-keep+keep*(paint>>k&255)/255))<<k),0)
 }
 function fx(geometry,color,opacity,x,y,z,scale=1,blend=add){
   let p=byGeometry.get(geometry);
   if(!p){p={items:[],count:0};byGeometry.set(geometry,p);pools.push(p)}
   let o=p.items[p.count++];
   if(!o){
     const m=new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,depthWrite:false,blending:blend});
     m.forceSinglePass=true;
     o=new T.Mesh(geometry,m);p.items.push(o);scene.add(o);
   }
   o.visible=opacity>.002;o.material.blending=blend;o.material.opacity=unit(opacity);
   o.material.color.setHex(paint?repaint(color):color);o.position.set(x,y,z);o.rotation.set(0,0,0,'XYZ');o.scale.setScalar(scale);
   return o;
 }
 function ground(geo,col,alpha,x,z,size,a=0,blend=add,y=.027){
   const m=fx(geo,col,alpha,x,y,z,size,blend);
   m.rotation.set(-PI/2,0,a);
   return m;
 }
 // Attack sectors are built in local XZ, with the centre pointing down -Z.
 // The outer edge is exactly one unit from the origin. Scaling by the
 // simulation reach gives the same boundary for previews and remote events.
 const sectors=new Map();
 function sector(angle){
   const cone=min(180,max(1,Math.round(angle))),key=cone;
   if(sectors.has(key))return sectors.get(key);
   const half=cone*PI/180,n=Math.ceil(half*20)+10;
   const xyz=[],idx=[],rgba=[];
   for(let i=0;i<=n;i++){
     const t=i/n,theta=(2*t-1)*half;
     const edge=cone===180?1:.12+.88*sin(t*PI)**.72;
     for(const [radius,alpha] of [[1,.96],[.986,.64],[.919,0]]){
       xyz.push(-sin(theta)*radius,0,-cos(theta)*radius);
       rgba.push(1,1,1,edge*alpha);
     }
     if(i)for(let j=0;j<2;j++){
       const k=i*3+j;idx.push(k-3,k-2,k,k,k-2,k+1);
     }
   }
   const rim=geometry(xyz,idx);
   rim.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
   const boundary=new T.RingGeometry(.983,1,n,1,PI/2-half,2*half);
   const obj={rim,boundary,half};
   sectors.set(key,obj);
   return obj;
 }
 function stroke(shape,color,alpha,x,y,z,r,yaw){
   const glow=fx(shape.rim,color,alpha,x,y,z,r);
   glow.material.vertexColors=true;
   glow.rotation.y=yaw;
   return glow;
 }
 function telegraph(p,hero){
   if((p.action!=='swing'&&p.action!=='skill')||typeof moveSpec!=='function')return;
   const spec=moveSpec(p.hero==null?{...p,hero}:p);
   if(!spec||!(spec.reach>0)||!(spec.cone>0))return;
   const due=spec.hits?.find(t=>t>p.phase)??spec.impact;
   const until=(due-p.phase)*spec.duration;
   if(!(until>0&&until<=.19))return;
   const {x,z}=p,yaw=facing(p),radius=spec.reach,shape=sector(spec.cone);
   const power=unit((.19-until)/.084),color=p.counterStrike?0xa5ffff:tint[hero];
   ground(shape.boundary,0x26172c,.42*power,x,z,radius,yaw,over,.024);
   stroke(shape,color,.63*power,x,.033,z,radius,yaw);
   if(spec.cone<180)for(const dir of [-1,1]){
     const a=yaw+dir*shape.half,dx=-sin(a),dz=-cos(a);
     shard(x+dx*(radius-.132),.047,z+dz*(radius-.132),.132*dx,0,.132*dz,.023,light[hero],power*.68);
   }
 }
 function trace(m,t,w){
   const {x,y,z,yaw,reach,cone,hero,move,part,outcome,counter}=m;
   const shape=sector(cone),miss=outcome==='miss',defended=outcome==='block'||outcome==='parry';
   const strength=miss?.37:defended?.48:.67;
   const color=counter?0xa8ffff:tint[hero];
   const side=(move==='follow'||part%2===1)?-1:1;
   // The fading edge stays at the committed radius while the fighter moves.
   // It thins and falls away, never reaching into a successful sidestep.
   const edge=stroke(shape,color,w*w*strength,x,y+.038-t*.108,z,reach,yaw);
   if(cone<100){
     edge.rotation.order='YXZ';
     edge.rotation.z=side*(move==='cleave'||move==='solar'?.024:.132);
     // Keep the horizontal footprint exactly at reach even on a tilted cut.
     edge.scale.x/=cos(edge.rotation.z);
   }
   ground(shape.boundary,color,w*w*(miss?.14:.32),x,z,reach,yaw,add,.035);
 }
 // The arena's sun casts real shadows. Its map follows the fighters, so it stays sharp.
 let sun=null,pace=1/60;
 const cast=soft?null:new T.Mesh(new T.CircleGeometry(14.3,72),new T.ShadowMaterial({color:0x140c1c,opacity:.46,depthWrite:false}));
 if(cast){renderer.shadowMap.enabled=true;cast.rotation.x=-PI/2;cast.position.y=.012;cast.receiveShadow=true;scene.add(cast)}
 function follow(x,z,reach,dt){
   if(soft)return;
   if(!sun?.parent?.parent){
     sun?.dispose();sun=null;
     scene.traverse(o=>{if(o.isDirectionalLight&&o.intensity>(sun?.intensity||0))sun=o});
     sun.userData.way=sun.position.clone().normalize();sun.castShadow=cast.visible;
     sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0007;sun.shadow.normalBias=.016;sun.shadow.radius=2.4;
     sun.parent.add(sun.target)
   }
   // A phone that cannot keep up drops the shadows for the rest of the visit.
   pace+=(dt-pace)*.012;
   if(cast.visible&&pace>.031)sun.castShadow=cast.visible=false;
   sun.target.position.set(x,.9,z);sun.position.copy(sun.userData.way).multiplyScalar(14).add(sun.target.position);
   const c=sun.shadow.camera;c.left=c.bottom=-reach;c.right=c.top=reach;c.near=.5;c.far=30;c.updateProjectionMatrix()
 }
 function clearFX(){
   for(const p of pools){
     for(let i=0;i<p.count;i++)p.items[i].visible=false;
     p.count=0;
   }
   for(const m of models){
     m.root.visible=m.shadow.visible=false;
     for(const r of m.ribbons)r.visible=false;
   }
   for(const a of arrows)a.visible=false;
 }
 function addArrow(){
   const a=new T.Group();
   function rod(r1,r2,h,y,color,opacity=1){
     const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,6),new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,blending:opacity<1?add:over}));
     m.position.y=y;a.add(m);return m;
   }
   rod(.022,.025,1,-.45,0x4a2825);
   a.tip=rod(.001,.069,.23,.092,0xfffaf2);
   a.feather=rod(.069,.03,.218,-.84,0xfed083);
   a.trail=rod(.044,.002,1.46,-1.545,0xffdd7e,.72);
   scene.add(a);arrows.push(a);return a;
 }
 // Sample the actual travelled path, including curved movement and a dodge
 // that stops short at the arena edge. The short tail then fades in place.
 const segments=8;
 function newTrail(color){
   const pos=new Float32Array((segments+1)*6),colors=[],indices=[];
   for(let j=0;j<=segments;j++){
     const a=1-j/segments,k=j*2;
     colors.push(1,1,1,a*.83,1,1,1,a*.16);
     if(j)indices.push(k-2,k-1,k,k,k-1,k+1);
   }
   const g=geometry(pos,indices);
   g.attributes.position.setUsage(T.DynamicDrawUsage);
   g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
   const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color,transparent:true,depthWrite:false,blending:add});
   m.forceSinglePass=true;
   const o=new T.Mesh(g,m);o.frustumCulled=false;scene.add(o);return o;
 }
 function trail(f,p,h,moving){
   const path=f.path;
   if(path.length&&clock-path[0].t>.22)path.length=0;
   if(moving&&(!path.length||clock-path[0].t>.013)){
     const yaw=facing(p),c=cos(yaw),s=sin(yaw);
     if(path.length&&Math.hypot(p.x-path[0].x,p.z-path[0].z)>3)path.length=0;
     const q=path.length>segments?path.pop():{};
     q.x=p.x;q.z=p.z;q.y=p.y;q.t=clock;q.s=s;q.c=c;path.unshift(q);
   }
   if(path.length<2)return;
   const fade=unit(1-(clock-path[0].t)/.185);
   if(fade<=0)return;
   for(let n=0;n<2;n++){
     const o=f.ribbons[n]||(f.ribbons[n]=newTrail(n?light[h]:tint[h]));
     const pos=o.geometry.attributes.position,v=pos.array;
     o.visible=true;o.material.opacity=fade*(n?.53:.86);
     for(let j=0,k=0;j<=segments;j++){
       const q=path[min(j,path.length-1)],side=n?-.32:.32,y=q.y+(n?.41:.91)+sin(q.t*26+n)*.06;
       const r=(1-j/segments)*(n?.038:.074),x=q.x+q.c*side,z=q.z-q.s*side;
       v[k++]=x;v[k++]=y+r;v[k++]=z;v[k++]=x;v[k++]=y-r;v[k++]=z;
     }
     pos.needsUpdate=true;
   }
 }
 // Contact events are separate from the pose-driven windups. A hit remains
 // anchored where it happened, even when the victim is instantly pushed away.
 const impacts=[],particles=[],pending=[];
 const finishTime={solar:.67,ice:.61,frost:.44,phantom:.37};
 const defenseTime={breaker:.47,perfect:.32,whiff:.3,feint:.216};
 const contactTime={touch:.2,hit:.178,cut:.181,block:.235,break:.32,parry:.29,reflect:.245};
 const burstTime={bass:.55,stamp:.4,paid:.55,deadline:.5,crown:.75,undo:.42,splash:.5,afloat:.7,kindle:.5,burn:.42,douse:.6,warm:.75};
 const kinds=new Set(['trace','wave','riptide',...Object.keys(burstTime),'dash','snare','smoke','rush',...Object.keys(contactTime),...Object.keys(finishTime),...Object.keys(defenseTime)]);
 function collision(e){if(kinds.has(e.type))pending.push(e)}
 function makeImpact(m){
   if(impacts.length>=24)impacts.shift();
   impacts.push(m);
 }
 function dust(x,z,count,power,random=Math.random){
   for(let i=0;i<count;i++){
     const a=TAU*(i+random())/count,s=power*(.7+random()),life=.32+.24*random();
     if(particles.length>=84)particles.shift();
     particles.push({x:x+.2*sin(a),y:.07,z:z+.2*cos(a),v:V(sin(a)*s,.3+.5*random(),cos(a)*s),age:0,life,color:0xd8b592,smoke:true,size:.5})
   }
 }
 function spray(x,z,count,power,yaw,random,pale=0xffffff,deep=0x9adcff){
   for(let i=0;i<count;i++){
     const a=TAU*random(),s=power*(.2+.8*random());
     if(particles.length>=84)particles.shift();
     particles.push({x:x+.5*sin(a),y:.12+.4*random(),z:z+.5*cos(a),v:V(sin(a)*s*.6-sin(yaw)*power*.5,power*(.7+.9*random()),cos(a)*s*.6-cos(yaw)*power*.5),
       age:0,life:.4+.4*random(),color:i%3?deep:pale})
   }
 }
 // Keep the opening stance separate from victory. A surviving fighter who
 // lost on time can slump, but a round alone never triggers a celebration.
 function composure(state,q){
   if(state.stage==='ready')return state.count>1.45?1:0;
   if(state.stage==='fight'||state.winner<0||q.action!=='idle'||state.count>2.4)return 0;
   return (state.players.length===4?q.i>>1:q.i)===state.winner?0:-1
 }
 function emit(e,elapsed=0,events=[]){
   const type=e.type;
   if(!kinds.has(type))return;
   // Deterministic bursts stay in place when a paused replay is scrubbed.
   let seed=(e.id||1)*7919+31;
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   // Match the roster confirmed by both seats. Ice impacts are emitted by the struck fighter.
   const hero=owner[type==='ice'?(e.source??1-e.i):e.i],fin=finishTime[type],smoke=type==='smoke',rush=type==='rush'||type==='dash';
   const snare=type==='snare',deflect=type==='parry'||type==='reflect',damage=type==='cut'||type==='hit';
   const color=snare?0x7aeaff:smoke?0xad6aff:deflect?0xffe09a:type==='block'?0x87eaff:type==='break'?0x58bcf3:rush||fin?tint[hero]:0xff952f;
   const actor=seats[e.i],yaw=e.attackYaw??facing(actor);
   if(type==='trace'){
     if(!(e.reach>0&&e.reach<30&&e.cone>0&&e.cone<=180))return;
     makeImpact({type,hero,yaw,x:e.x,y:e.y??1.05,z:e.z,reach:e.reach,cone:e.cone,
       move:e.move,counter:e.counter,part:e.part||0,outcome:e.outcome,age:elapsed,duration:e.outcome==='miss'?.142:.184});
     return;
   }
   if(elapsed<.05){const water={wave:[14,2.6],splash:[26,3.7],afloat:[16,2.7],riptide:[10,1.9]}[type];if(water)spray(e.x,e.z,...water,yaw,random);if(type==='kindle')spray(e.x,e.z,14,2.3,yaw,random,0xffe9a8,0xff8a2e);if(type==='douse')dust(e.x,e.z,9,1.5,random);if(type==='stuck')spray(e.x,e.z,18,2.1,yaw,random,0xe0533a,0x7a1d12)}
   if(type==='wave'||type==='riptide')return;
   if(burstTime[type]){
     makeImpact({type,x:e.x,y:e.y,z:e.z,hero,age:elapsed,duration:burstTime[type]});
     if(elapsed<.05&&type==='stamp')dust(e.x,e.z,9,2.4,random);
     if(elapsed<.05&&(type==='bass'||type==='deadline')){
       dust(e.x,e.z,type==='bass'?16:9,type==='bass'?3.6:2,random);
       if(!reduceMotion?.matches){kick.age=elapsed;kick.amount=.09;kick.yaw=yaw}
     }
     return;
   }
   if(defenseTime[type]){
     // Evasive moves have their own quieter visual language, without a
     // damage flash or a spray of hit sparks on the escaping player.
     makeImpact({type,x:e.x,y:e.y??1.1,z:e.z,i:e.i,yaw,age:elapsed,duration:defenseTime[type]});
     return;
   }
   // Attack magic follows its recorded strike line. Never use the current
   // location of a moving target to invent a contact point in a replay.
   const paired=fin&&events.find(q=>q.type==='trace'&&q.i===e.i&&q.at===e.at&&q.move===type);
   const reach=type==='solar'?(paired?.reach??3.9)*.59:type==='phantom'?(paired?.reach??3.45)*.6:type==='frost'?.53:0;
   const x=e.x-reach*sin(yaw),z=e.z-reach*cos(yaw),y=smoke||snare||rush||type==='solar'?.23:(e.y??1.15);
   if(damage&&elapsed<.09&&!reduceMotion?.matches){
     const amount=e.heavy?.165:type==='hit'?.055:.085;
     if(kick.age>.115||amount>=kick.amount){kick.age=elapsed;kick.amount=amount;kick.yaw=yaw}
   }
   if(rush&&elapsed<.05)dust(e.x,e.z,5,.9,random);
   if(!rush&&!smoke){
     makeImpact({type,x,y,z,color,hero,yaw,age:elapsed,heavy:!!e.heavy,
       duration:fin||(snare?.38:e.heavy&&damage?.276:contactTime[type]),
       flip:paired?.part%2===1?-1:1,miss:paired?.outcome==='miss'});
   }
   // Every weapon leaves its own mark on whoever it hits.
   if(type==='cut'){
     const blow=events.find(q=>q.type==='trace'&&q.at===e.at&&q.i!==e.i&&(q.outcome==='hit'||q.outcome==='heavy'));
     if(blow&&elapsed<.4)makeImpact({type:'sign',voice:models[owner[blow.i]].voice,hero:owner[blow.i],x,y,z,yaw:blow.attackYaw,heavy:!!e.heavy,flip:blow.part%2?-1:1,age:elapsed,duration:e.heavy?.6:.46})
   }
   // Casting a finisher only creates the spell itself. Sparks and camera
   // impulse come from resolved interactions, not from swings or releases.
   if(fin&&type!=='ice')return;
   const count=fin?14:smoke?8:rush?6:snare?13:deflect?9:type==='block'?5:e.heavy?13:7;
   for(let i=0;i<count;i++){
     const u=(i+random())/count;
     const a=damage?yaw+PI+(u-.5)*2.46:deflect||type==='block'?yaw+(u-.5)*2.81:TAU*u;
     const speed=fin?1+random()*5:smoke?.3+random()*1.95:snare?.7+random()*2:1.35+random()*(e.heavy?5.4:3.41);
     const vy=smoke?.23+random()*1.91:snare?2+random()*5:(random()-.18)*(rush?3.21:5.43);
     const c=smoke?(i%2?0x403354:0x716195):i%4===0?0xfff9ee:damage&&i%4===1?0xffd976:color;
     const v=V(sin(a)*speed,vy,cos(a)*speed),g=smoke?.86:16;
     const life=(smoke?.48:fin?.34:.15)+random()*.216;
     if(elapsed>=life)continue;
     if(particles.length>=84)particles.shift();
     particles.push({x:x+v.x*elapsed,y:y+vy*elapsed-.5*g*elapsed*elapsed,z:z+v.z*elapsed,v,age:elapsed,life,color:c,smoke,crystal:type==='ice'&&roster[hero].finisher!=='Signal Flare'&&i%3===2});
     v.y-=g*elapsed;
   }
 }
 function advanceContacts(dt){
   kick.age+=dt;
   for(let k=particles.length-1;k>=0;k--){
     const q=particles[k],v=q.v;q.age+=dt;
     if(q.age>=q.life){particles.splice(k,1);continue}
     const g=q.smoke?.86:16;
     q.x+=dt*v.x;q.y+=dt*v.y-.5*g*dt*dt;q.z+=dt*v.z;
     v.y-=dt*g;
     if(q.y<.042){q.y=.042;v.y=abs(v.y)*.21;v.x*=.65;v.z*=.65}
   }
   for(let k=impacts.length-1;k>=0;k--){
     const m=impacts[k];m.age+=dt;
     if(m.age>=m.duration)impacts.splice(k,1);
   }
 }
 function contacts(){
   for(const q of particles){
     const v=q.v,t=q.age/q.life,w=1-t;
     if(q.smoke){
       const o=fx(puff,q.color,.42*w,q.x,q.y,q.z,(.16+t*.42)*(q.size||1),over);
       o.rotation.set(t*2,q.z,t);o.scale.y*=.8;
     }else if(q.crystal){
       const o=fx(gem,0x83ebff,w*1.6,q.x,q.y,q.z,.046+.051*w,over);
       o.rotation.set(q.x+t*5,q.y+t*3,t);o.scale.y*=1.63;
     }else{
       const o=fx(gem,q.color,unit(w*2.1),q.x,q.y,q.z);
       o.quaternion.setFromUnitVectors(up,tmp.copy(v).normalize());
       o.scale.set(.027*w,.028+.025*w*v.length(),.027*w);
     }
   }
   for(let k=impacts.length-1;k>=0;k--){
     const m=impacts[k];
     const t=m.age/m.duration;
     if(t>=1){impacts.splice(k,1);continue}
     const w=1-t,r=1-w*w*w;
     if(m.type==='trace'){
       trace(m,t,w);
     }else if(defenseTime[m.type]){
       reaction(m,t,w,r);
     }else if(finishTime[m.type]){
       paint=flair[m.hero];finisher(m,t,w,r);paint=0;
     }else if(m.type==='sign'){
       signature(m,t,w,r);
     }else if(burstTime[m.type]){
       burst(m,t,w,r);
     }else if(m.type==='snare'){
       ground(frost,m.color,w,m.x,m.z,1.32);
       ground(ring,m.color,w,m.x,m.z,1.28*r,0,add,.073+t*.45);
     }else{
       contact(m,t,w,r);
     }
   }
 }
 // One look per guest skill, read from above and anchored where it happened.
 function burst({type,x,z,hero},t,w,r){
   const a=unit(w*1.7),color=tint[hero],shine=light[hero];
   if(type==='bass'){
     // Align the outer speaker ring and level bars with the actual move radius.
     const skill=roster[hero].skills[2];
     if(skill.id!=='bass')return;
     const radius=skill.reach;
     for(let j=0;j<4;j++){const q=unit(r*1.3-j*.2);if(q>0)ground(j?fine:ring,j%2?shine:color,a*(1-.2*j),x,z,radius*q,0,add,.05+.02*j)}
     for(let j=0;j<24;j++){
       const q=j*TAU/24,d=radius*unit(r*1.3),h=(.1+.62*abs(sin(j*2.4+9*t)))*a;
       shard(x+d*sin(q),h,z+d*cos(q),0,h,0,.055*a,j%3?color:shine,a);
     }
   }else if(type==='stamp'){
     // One ring for each stamp of the Horon, out to its real reach
     const radius=roster[hero].skills.find(k=>k.id==='horon')?.reach;if(!radius)return;
     for(let j=0;j<3;j++){const q=unit(r*1.3-j*.18);if(q>0)ground(j?fine:ring,[color,flair[hero],shine][j],a*(1-.2*j),x,z,radius*q,0,over,.05+.02*j)}
   }else if(type==='paid'){
     // The price comes off in coins.
     for(let j=0;j<9;j++){const q=j*2.4,d=.3+.7*r,o=fx(gem,j%2?0xffd76a:0xf0a93a,a,x+d*sin(q),1.25+.9*sin(PI*min(1,t*.8+.1))-1.1*t+.06*(j%3),z+d*cos(q),1,over);o.scale.set(.055,.055,.018);o.rotation.y=9*t+j}
   }else if(type==='deadline'){
     ground(disk,color,a*.5,x,z,1.7*unit(r*1.5));ground(teeth,shine,a,x,z,1.7,t);
     for(let j=0;j<12;j++){const q=j*TAU/12,h=(.35+.5*r)*a;shard(x+1.55*sin(q),h,z+1.55*cos(q),.2*sin(q),h,.2*cos(q),.07*a,j%2?color:shine,a)}
   }else if(type==='crown'){
     // Rings climb from the deck to the crown.
     for(let j=0;j<3;j++){const q=unit(r*1.25-j*.14);if(q>0)ground(j?fine:ring,j%2?0xfff0b8:0xffc24a,a,x,z,.95-.5*q,0,add,2.35*q)}
     for(let j=0;j<8;j++){const q=j*TAU/8+3*t,h=.2+2.1*r;shard(x+.55*sin(q),h,z+.55*cos(q),0,.16*a,0,.03,0xffdf8a,a)}
   }else if(type==='kindle'||type==='burn'){
     // It catches with a rush of flame, or licks at whoever stands in it.
     const big=type==='kindle';
     if(big){ground(ring,0xff8a3a,a,x,z,1.5*r,0,over,.05);ground(disk,0xffa04a,.4*a,x,z,1.1*r)}
     for(let j=0;j<(big?7:4);j++){
       const q=j*2.4+x,d=big?.25+.75*r:.4,h=(big?1.15:.75)*sin(PI*min(1,t*1.2+.12))*(.7+.3*sin(j*3));
       if(h>.02)flame(x+d*sin(q),big?.01:.15+.35*t,z+d*cos(q),h,a,j)
     }
   }else if(type==='douse'){
     for(let j=0;j<7;j++){const q=j*2.4,o=fx(puff,j%2?0xb9b2b0:0x857f82,.55*a,x+.3*sin(q)*(1+r),.15+r*(.7+.12*j),z+.3*cos(q)*(1+r),.14+.22*r,over);o.rotation.set(j+t,j*2,t)}
   }else if(type==='warm'){
     ground(fine,0xffc078,.8*a,x,z,.5+.5*r,0,over,.05);
     for(let j=0;j<7;j++){const q=j*2.4+2*t;shard(x+.5*sin(q),.3+1.5*r+.12*(j%3),z+.5*cos(q),0,.07*a,0,.025,j%2?0xffd9a0:0xffa655,a,over)}
   }else if(type==='splash'||type==='afloat'){
     // Two rings run out. Around the unsinkable one the water also climbs.
     for(let j=0;j<2;j++){const q=unit(r*1.2-j*.2);if(q>0)ground(j?fine:band,j?shine:0x59bcf2,a*(.8-.3*j),x,z,(type==='splash'?2.5:1.9)*q,0,over,.04+.02*j)}
     for(let j=0;j<2;j++){
       const h=(type==='splash'?1.25:.95)*(1-.3*j)*sin(PI*unit(t*1.12-.1*j)),q=(.5+.75*r)*(1-.3*j);if(h<.02)continue;
       const o=fx(splash,0xffffff,a,x,.02,z,1,over);o.material.vertexColors=true;o.scale.set(q,h,q);o.rotation.y=j+x
     }
   }else{
     // Time runs backwards: everything folds in.
     const q=1.7*w+.08;
     ground(ring,color,a,x,z,q);ground(crescent,shine,a,x,z,q*.8,9*w);ground(teeth,color,a*.8,x,z,q*1.1,-7*w);
     for(let j=0;j<10;j++){const n=j*TAU/10+5*w;shard(x+q*sin(n),.15+1.5*(j%5)/5,z+q*cos(n),.2*w*cos(n),.02,-.2*w*sin(n),.03,j%2?color:shine,a)}
   }
 }
 // Finisher bursts use the recorded contact point, so the front of the wave
 // stays put when the blow knocks a fighter away. All times are normalized.
 function shard(x,y,z,dx,dy,dz,size,color,alpha,blend=add){
   const o=fx(gem,color,alpha,x,y,z,1,blend);
   const len=tmp.set(dx,dy,dz).length();
   o.quaternion.setFromUnitVectors(up,tmp.normalize());o.scale.set(size,len,size);
   return o;
 }
 function sigil(geo,x,y,z,r,col,alpha,angle=0,blend=add){
   const o=fx(geo,col,alpha,x,y,z,r,blend);
   o.quaternion.copy(camera.quaternion);o.rotateZ(angle);return o;
 }
 // Contact position and weight come exclusively from a resolved interaction.
 // Keep these compact enough to see the fighter's own recoil through them.
 function contact(m,t,w,r){
   const {x,y,z,type,yaw,heavy}=m;
   const right=camera.matrixWorld.elements,side=sin(yaw)*right[0]+cos(yaw)*right[2];
   const sign=side<0?-1:1,bright=unit(w*1.62);
   const glint=(length,width,col,angle,power=1,blend=add)=>{
     const q=sigil(gem,x,y,z,1,col,power*bright,angle,blend);
     q.scale.set(width*w,length,.044);
   };
   if(type==='touch'){
     // The blade has connected. What comes of it is still on its way from the other player.
     for(const a of [.33,1.9])glint(.4*bright,.045,0xfff6df,a*sign)
   }else if(type==='block'){
     // A blue stop plate contracts towards the defender's blade.
     const radius=.21+.28*unit(t*6)*w;
     sigil(pane,x,y,z,radius,0x165179,w*.58,.13*sign,over);
     sigil(facet,x,y,z,radius,0x86eaff,bright,.13*sign);
     sigil(facet,x,y,z,radius*.69,0xb3f9ff,w*.58,.13*sign);
     glint(.27*w,.048,0xf5ffff,.11*sign);
   }else if(type==='parry'||type==='reflect'){
     // Gold crossed sparks and an outward twist read differently from the
     // closed plate of a block, even if all colours are removed.
     const color=type==='reflect'?0x7df5ff:0xffc340;
     const radius=.22+.57*r;
     for(const d of [-1,1]){
       sigil(crescent,x,y,z,radius,color,bright,d*PI/2+.92*sign*r);
       glint(.87*bright,.061,color,.79*d,.91);
     }
     glint(.42*w,.108,0xffffee,.012);
   }else if(type==='break'){
     // The blue plate visibly fragments, leaving the central point clear
     // for the separate damage flash that can follow on this same tick.
     for(let i=0;i<6;i++){
       const a=i*PI/3+.13;
       const part=sigil(gem,x,y,z,1,i%2===0?0x37c5f1:0xbbefff,bright,a+t*2.98,over);
       part.position.addScaledVector(tmp.set(cos(a),sin(a),0).applyQuaternion(camera.quaternion),.24+.69*r);
       part.position.y-=.35*t*t;
       part.scale.set(.052*w,.168*bright,.028);
     }
   }else{
     const arrow=type==='hit',size=heavy?1.33:1;
     const a=sign*(arrow?1.29:.74);
     const len=(arrow?.40:.651)*size*(.67+.69*r)*bright;
     glint(len,.094*size,0x752332,a,.71,over);
     glint(len*.97,.056*size,0xff9b31,a);
     glint(len*.83,.024*size,0xfff6ca,a);
     glint(.26*size*bright,.052,0xffd58c,a+PI/2);
     if(heavy){
       for(let i=0;i<3;i++)sigil(segment,x,y,z,.12+r*.66,0xff8f29,bright*.88,i*TAU/3+.38*sign);
     }
   }
 }
 // Each defensive cue has a different silhouette. The escape wave travels
 // over the deck, the perfect dodge cuts through a small upright ring, and
 // an overextended attack loses its last sparks near the ground.
 function reaction(m,t,w,r){
   const {x,y,z,type}=m;
   if(type==='breaker'){
     const f=.46+3.54*r,alpha=unit(w*1.48),crest=(.21+.65*w)*alpha;
     const surface=fx(front,0x0caaac,alpha*.38,x,.042+.5*crest,z,1,over);
     surface.scale.set(f,crest,f);
     ground(band,0x064459,.53*alpha,x,z,f*.825,.09,over);
     ground(ring,0x47fbd5,alpha,x,z,f*.82,.09,add,.067);
     ground(fine,0xffde80,alpha,x,z,f,0,add,crest+.037);
     ground(teeth,0xffda69,alpha*.87,x,z,f,.205*t,add,crest+.038);
     ground(fine,0x92fffa,.77*alpha,x,z,f*.68,.14,add,.124);
     for(let j=0;j<12;j++){
       const angle=j*TAU/12+.26*t,u=cos(angle),v=sin(angle),a=j%3===0;
       const d=f*(a?.904:.803);
       shard(x+d*u,crest*.58+.075,z+d*v,u*.123*f,crest*.59,v*.123*f,.064*alpha,a?0xffcc69:0x37f7cf,alpha);
     }
   }else if(type==='perfect'){
     const glow=unit(w*1.75),size=.22+.568*r,turn=.638+.56*t,yy=max(.73,y);
     sigil(ring,x,yy,z,size,0x236bbb,glow,0,over);
     sigil(fine,x,yy,z,size*1.036,0x90ffff,glow);
     for(const a of [turn,turn+PI]){
       sigil(crescent,x,yy,z,size*.84,0xffe58d,glow,a);
     }
     // A bright, tapered lens-shaped stroke bisects the ring. The depth
     // test keeps the part that passes behind the actual weapon hidden.
     const width=.09*glow,h=(.41+1.21*r)*glow;
     for(const [color,k] of [[0x6bceff,1],[0xffffff,.42]]){
       const cut=sigil(gem,x,yy,z,1,color,glow,-.97);
       cut.scale.set(width*k,h*(1.1-.22*k),width*k);
     }
     const glint=sigil(gem,x,yy,z,1,0xfff5b9,glow,.6);
     glint.scale.set(.039*glow,.52*glow,.037);
     for(let i=0;i<6;i++){
       const a=i*PI/3+.36,u=cos(a),v=sin(a),d=.29+.69*r;
       const star=sigil(gem,x+d*u,yy+d*v,z,1,i%2?0x90ffff:0xffeaaf,glow,a-.31);
       star.scale.set(.039*glow,.132*glow,.039*glow);
     }
   }else if(type==='feint'){
     // An unfinished sweep folds back towards the wrist, with no impact.
     const s=sin(m.yaw),c=cos(m.yaw),alpha=unit(w*1.6);
     for(let i=0;i<2;i++){
       const reach=.41+(1-r)*(.72+i*.26),width=.47-i*.12;
       const o=fx(segment,i?0xcdeaff:0xc6d5fa,alpha*(i?.41:.64),
         x-reach*s+.32*c,y-.08+.14*w,z-reach*c-.32*s,width*(.49+w*.64));
       o.rotation.set(-1.35,m.yaw,.53+.91*r,'YXZ');
     }
   }else{
     const q=seats[m.i];
     if(q?.y>.11)return;
     for(let j=0;j<5;j++){
       const a=m.yaw+PI+(j-2)*.57,d=.27+r*(j%2?.47:.63);
       const p=fx(puff,0xdab99a,w*.29,x+d*sin(a),.038+t*.119,z+d*cos(a),1,over);
       p.scale.set(.099+r*.127,.036+.054*r,.116+r*.119);p.rotation.y=a;
     }
   }
 }
 function beam(p,q,width,color,alpha,blend=add){
   const half=q.clone().sub(p).multiplyScalar(.5),o=fx(line,color,alpha,p.x+half.x,p.y+half.y,p.z+half.z,1,blend);
   o.quaternion.setFromUnitVectors(up,tmp.copy(half).normalize());o.scale.set(width,half.length()||.001,width);return o
 }
 // What a hit leaves in the air for half a second. t runs from 0 to 1, w fades and r spreads.
 function signature({x,y,z,hero,voice,yaw,heavy,flip},t,w,r){
   const a=unit(w*1.7),k=heavy?1.4:1,c=tint[hero],l=light[hero],s=sin(yaw),q=cos(yaw);
   // Bits that fly apart and fall
   const bits=(n,colors,speed,size,rise=1,blend=over)=>{
     for(let j=0;j<n;j++){
       const b=j*2.4+n,d=k*speed*t*(.5+.5*abs(sin(j*3.7))),h=rise*(.9+.5*sin(j*5))*t*2.2-3.4*t*t;
       shard(x+d*sin(b)-.35*s*t,max(.04,y+h),z+d*cos(b)-.35*q*t,.02*sin(b*2),size*1.6,.02*cos(b*3),size*k,colors[j%colors.length],a,blend)
     }
   };
   if(voice==='ice'){
     sigil(frost,x,y,z,(.2+.5*r)*k,0x9cf4ff,a,.6*t*flip);bits(8,[0xe9fdff,0x7fdcf7,0xb9f0ff],1.5,.045)
   }else if(voice==='fire'){
     for(let j=0;j<9;j++){const b=j*2.4,d=(.12+.6*r)*k*(.5+.5*abs(sin(j*3)));flame(x+d*sin(b),y-.25+.35*t+.3*sin(j*5)*r,z+d*cos(b),(.2+.34*k*a)*(1-.6*t),a,j)}
     sigil(ring,x,y,z,(.1+.75*r)*k,0xff9a3c,a);bits(10,[0xffe08a,0xff8a2a,0xe2340a],1.9,.032,1.5)
   }else if(voice==='storm'){
     const beat=Math.floor(t*9);for(let j=0;j<(heavy?6:4);j++){const b=j*TAU/(heavy?6:4)+beat*2.1,at=d=>V(x+d*sin(b+.7*d)*k,y+d*.8*cos(b*1.7+d),z+d*cos(b+.7*d)*k);beam(at(.05),at(.34),.016*a,0xffffff,a,over);beam(at(.34),at(.72),.011*a,0x8fb4ff,a,over)}
     sigil(star,x,y,z,(.18+.3*r)*k,0xe8f2ff,a,beat);sigil(ring,x,y,z,(.1+.7*r)*k,0x6f9cff,a)
   }else if(voice==='soul'){
     // What was inside leaves upwards.
     for(let j=0;j<7;j++){const b=j*2.4,d=(.1+.38*r)*k,h=(.15+.95*r)*(.6+.4*abs(sin(j*3)));shard(x+d*sin(b+3*t),y-.1+h,z+d*cos(b+3*t),0,.13*a,0,.045*a,j%2?0xf0fff6:l,a,over)}
     sigil(teeth,x,y,z,(.16+.55*r)*k,c,a,2*t*flip);sigil(disk,x,y,z,.2*w*k,0x0a0614,.5*a,0,over)
   }else if(voice==='iron'){
     sigil(ring,x,y,z,(.1+.95*r)*k,0xffd9a0,a);sigil(star,x,y,z,(.2+.3*r)*k,0xfff2d0,a,.5*flip,over);ground(faults,0x1c1416,.8*a,x,z,.9*k,flip,over,.03);bits(15,[0xffe8b0,0xffb04a,0xff7a2a],2.3,.022,1.4)
   }else if(voice==='hook'){
     for(let j=0;j<2;j++)sigil(crescent,x,y,z,(.3+.45*r)*k,j?l:c,a,flip*(1.2-2.6*r)+j*PI);
     sigil(disk,x,y,z,.3*w*k,0x2a0b40,.5*a,0,over)
   }else if(voice==='bell'){
     // A pin-prick of light and falling petals
     for(const [v,h] of [[0,.8],[PI/2,.42]]){const o=sigil(gem,x,y,z,1,0xfff3c4,a,v);o.scale.set(.028*a,h*k*(.5+r),.02)}
     sigil(fine,x,y,z,(.12+.42*r)*k,0xffc648,a);bits(9,[0xff8fb2,0xffd1df,0xffc24a],1.1,.032,.8)
   }else if(voice==='bass'){
     for(let j=0;j<3;j++){const v=unit(r*1.35-j*.22);if(v>0)sigil(j?fine:ring,x,y,z,(.12+.85*v)*k,j%2?l:c,a*(1-.2*j))}
     for(let j=0;j<12;j++){const b=j*TAU/12,d=(.3+.6*r)*k,h=(.08+.2*abs(sin(j*2.4+9*t)))*a,o=sigil(gem,x,y,z,1,j%3?c:l,a,b-PI/2);
       o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),d);o.scale.set(.03,h,.03)}
   }else if(voice==='wind'){
     for(let j=0;j<3;j++)sigil(crescent,x,y,z,(.25+.3*j+.4*r)*k,j%2?l:c,a*(.9-.2*j),flip*(4.2*r+j*2.1));
     bits(9,[0x9de07c,0x3da457,0xd8f2a8],1.6,.04,1.2)
   }else if(voice==='wood'){
     bits(13,[0xd8a066,0x8a5a34,0xf0c48a,0xff8a3c],1.7,.038,1.1);for(let j=0;j<4;j++)fx(puff,0xcaa27a,.35*a,x+.3*r*sin(j*2),y+.2*r*cos(j*3),z+.3*r*cos(j*2),(.08+.2*r)*k,over)
   }else if(voice==='water'){
     const o=fx(splash,0xffffff,a,x,y-.45,z,1,over),h=sin(PI*unit(t*1.1))*.52*k;o.material.vertexColors=true;o.scale.set((.2+.32*r)*k,h+.01,(.2+.32*r)*k);o.rotation.y=x+flip;
     bits(12,[0xffffff,0x9adcff,0x59bcf2],1.5,.034,1.3)
   }else if(voice==='bonk'){
     // Stars, of course
     for(let j=0;j<5;j++){const b=j*TAU/5+5*t*flip;sigil(star,x+.42*k*cos(b),y+.75+.06*sin(b*2),z+.42*k*sin(b),.085*k*(a*.6+.4*sin(PI*t)),j%2?0xfff3b0:0xffd23d,a,b,over)}
     sigil(star,x,y,z,(.15+.42*r)*k,0xfff0b8,a,-.3*flip);bits(8,[0xd8402a,0xc7291c,0xff8a4a],1.4,.036,1)
   }else if(voice==='chord'){
     for(let j=0;j<2;j++){const v=unit(r*1.2-j*.25);if(v>0)sigil(segment,x,y,z,(.2+.75*v)*k,j?l:c,a,.8+j*PI+flip*.4)}
     for(let j=0;j<(heavy?7:5);j++){const b=j*1.9+flip,d=k*(.2+.75*r);sigil(note,x+d*sin(b)*.8,y+.25+d*(.4+.5*abs(cos(b))),z+d*cos(b)*.8,(.1+.03*(j%3))*k,j%2?l:0xffffff,a,.35*sin(j*3+5*t),over)}
   }
 }
 // Finishers with a look of their own. before() plays while the blow is raised: v runs to 1 at the contact.
 // after() is the burst at m, and m.flip is -1 for the second of two blows.
 const shows={
  Eureka:{
   // Thoughts connect above his head. Then the wind takes everything.
   before(p,v,w){
     const at=j=>V(p.x+.62*sin(j*2.4+.5),p.y+2.25+.24*sin(j*4.1)+.12*v,p.z+.62*cos(j*2.4+.5));
     for(let j=0;j<7;j++){
       const on=unit(v*8-j);if(!on)continue;
       const n=at(j);sigil(disk,n.x,n.y,n.z,.05*on,0xf6ffd8,w,0,over);sigil(fine,n.x,n.y,n.z,.09*on,0x9de07c,w);
       if(j)beam(at(j-1),n,.009,0xc9ffa8,w*on)
     }
     ground(teeth,0x9de07c,.8*w,p.x,p.z,1.3-.4*v,1.5*v)
   },
   after({x,z},t,w,r,a){
     for(let j=0;j<6;j++)for(const d of [0,PI])ground(crescent,j%2?0xe8ffd0:0x7fdc62,a*(1-.1*j),x,z,(.42+.2*j)*(.45+.75*r),d+j*.8+9*t,over,.1+.42*j*unit(t*5));
     for(let j=0;j<20;j++){const n=(j*.37+1.2*t)%1,b=j*2.4+8*t,d=(.35+.75*n)*(.5+.8*r);shard(x+d*sin(b),.15+2.5*n,z+d*cos(b),.07*cos(b),.03,-.07*sin(b),.035,[0x3da457,0x9de07c,0xe2ffd4][j%3],a,over)}
     sigil(disk,x,2.55,z,.2+.12*sin(PI*t),0xfbffe0,a,0,over);sigil(teeth,x,2.55,z,.42+.3*r,0xd8ff9a,a,t)
   }
  },
  'As Planned':{
   // He drew it on the floor before you came
   before(p,v,w){
     const o=seats[p.target??1-p.i];if(!o)return;
     const n=Math.hypot(o.x-p.x,o.z-p.z)||1,ux=(o.x-p.x)/n,uz=(o.z-p.z)/n,run=unit(v*2)*(n-.9);
     for(let j=0;j<9;j++){const d=.45+(j+.5)*(n-1.3)/9;if(d<run+.45)shard(p.x+ux*d,.04,p.z+uz*d,.07*ux,0,.07*uz,.02,0xf2f8c8,w,over)}
     const on=unit(v*3-1.2);if(on)ground(teeth,0xd6e86a,w,o.x,o.z,.85*on,.6*v,over);
     for(const d of [-1,1]){const l=.42*unit(v*4-2.2-(d>0?.6:0));if(l>0)shard(o.x,.05,o.z,l*(ux+d*uz),0,l*(uz-d*ux),.05,0xff5d3a,w,over)}
   },
   after({x,y,z,miss},t,w,r,a){
     ground(disk,0xb8261a,.8*a,x,z,1.05*unit(r*1.5),0,over,.03);
     for(let j=0;j<9;j++){const b=j*2.4;ground(disk,j%2?0xd8402a:0xb8261a,.85*a,x+(.8+.55*abs(sin(j*3)))*unit(r*1.6)*sin(b),z+(.8+.55*abs(sin(j*3)))*unit(r*1.6)*cos(b),.1+.1*abs(sin(j*5)),0,over,.032)}
     for(let j=0;j<18;j++){const b=j*2.4,d=1.5*t*(.4+.6*abs(sin(j*3.7)));shard(x+d*sin(b),max(.05,.4+(3+1.2*sin(j*5))*t-6*t*t),z+d*cos(b),.02,.09,.02,.045,[0xd8402a,0xff7a3c,0xc7291c][j%3],a,over)}
     if(!miss){const pop=1.25*unit(t*7)-.25*unit(t*4-.5);sigil(disk,x,2.5,z,.42*pop,0x2d3a12,.75*a,0,over);sigil(tick,x,2.5,z,.27*pop,0xcdf06a,a,0,over)}
   }
  },
  'Full Send':{
   // The level meter goes into the red
   before(p,v,w){
     for(let j=0;j<16;j++){const b=j*TAU/16+1.5*v,h=(.12+.6*v*abs(sin(j*2.4+20*v)))*w;shard(p.x+1.05*sin(b),p.y+h,p.z+1.05*cos(b),0,h,0,.045,h>.42?0xff6a3a:j%3?0xffcf3a:0xfff3c4,w)}
     ground(ring,0xffcf3a,w,p.x,p.z,1.05)
   },
   after({x,y,z,flip},t,w,r,a){
     if(flip>0){
       for(let j=0;j<4;j++){const v=unit(r*1.4-j*.17);if(v>0)sigil(j?fine:ring,x,y,z,1.35*v,j%2?0xfff3c4:0xffcf3a,a*(1-.18*j))}
       for(let j=0;j<16;j++){const b=j*TAU/16,o=sigil(gem,x,y,z,1,j%3?0xffcf3a:0xfff3c4,a,b-PI/2);o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),.45+.8*r);o.scale.set(.045,.34*a,.045)}
       return
     }
     for(let j=0;j<4;j++){const v=unit(r*1.3-j*.18);if(v>0)ground(j?fine:ring,j%2?0xfff3c4:0xffcf3a,a*(1-.18*j),x,z,2.3*v,0,add,.05+.02*j)}
     for(let j=0;j<28;j++){const b=j*TAU/28,d=2.1*unit(r*1.2),h=(.1+.85*abs(sin(j*2.4+9*t)))*a;shard(x+d*sin(b),h,z+d*cos(b),0,h,0,.06*a,h>.6?0xff6a3a:j%3?0xffcf3a:0xfff3c4,a)}
     ground(faults,0x3a2a08,a,x,z,1.5,0,over);sigil(disk,x,.9,z,.7*w,0xfff6cc,.6*a)
   }
  },
  'Final Chord':{
   before(p,v,w){
     for(let j=0;j<7;j++){const b=j*TAU/7+3*v,d=1.15-.5*v;sigil(note,p.x+d*sin(b),p.y+1+.5*sin(j*2+4*v)+.6*v,p.z+d*cos(b),.13,j%2?0xd4fff4:0x4fd6b8,w,.3*sin(j+6*v),over)}
     for(let j=0;j<3;j++)ground(fine,j%2?0xd4fff4:0x4fd6b8,w,p.x,p.z,.5+.75*((v*1.5+j/3)%1))
   },
   after({x,y,z,flip},t,w,r,a){
     // Six strings ring out across the hit
     const e=camera.matrixWorld.elements,sx=e[0],sz=e[2],n=9,long=flip>0?1.3:2.1;
     for(let j=0;j<6;j++){
       let last=null;
       for(let i=0;i<=n;i++){
         const u=i/n*2-1,v=.2*(1-u*u)*sin(60*t+j*1.3+i*2.1)*w,q=V(x+long*u*sx,y+(j-2.5)*.12+v,z+long*u*sz);
         if(last)beam(last,q,.008+.004*(j<3),j%2?0xd4fff4:0x4fd6b8,a);last=q
       }
     }
     for(let j=0;j<(flip>0?6:14);j++){const b=j*2.4+flip,d=(.3+1.5*r)*(.5+.5*abs(sin(j*3)));sigil(note,x+d*sin(b),y+.1+d*.6*cos(j*1.7)+.5*t,z+d*cos(b),.12+.06*(j%3),[0xffffff,0x4fd6b8,0xd4fff4][j%3],a,.4*sin(j*3+6*t),over)}
     for(let j=0;j<2;j++){const v=unit(r*1.3-j*.25);if(v>0)sigil(j?fine:ring,x,y,z,long*.75*v,j?0xd4fff4:0x4fd6b8,a)}
   }
  },
  Checkmate:{
   before(p,v,w){
     const s=sin(facing(p)),c=cos(facing(p)),x=p.x-.7*s,y=p.y+1.42,z=p.z-.7*c;
     sigil(teeth,x,y,z,.25+.5*v,0xffc24a,w,2*v);sigil(fine,x,y,z,.2+.42*v,0xfff0b8,w);sigil(tiara,p.x,p.y+2.35+.1*v,p.z,.24*v,0xffd86a,w,0,over);
     for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)ground(tile,(i+j)%2?0xfff4dc:0xb8822a,.7*w*v,p.x+.5*i,p.z+.5*j,.47,0,over)
   },
   after({type,x,y,z,yaw},t,w,r,a){
     if(type==='frost'){
       const s=sin(yaw),c=cos(yaw);sigil(star,x-.5*s,y+.1,z-.5*c,.3+.7*r,0xffd86a,a,t);sigil(fine,x-.5*s,y+.1,z-.5*c,.3+1.1*r,0xfff0b8,a);return
     }
     // The board rises under the king. Mate.
     for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
       const pop=unit(t*9-.7*Math.hypot(i,j)),up=pop*(1-pop*.35)*.16*w;
       if(pop)ground(tile,(i+j)%2?0xfff4dc:0xb8822a,.92*a,x+.52*i,z+.52*j,.5*pop,0,over,.03+up)
     }
     sigil(tiara,x,2.35+.45*r,z,.5*unit(t*6),0xffd86a,a,0,over);sigil(teeth,x,2.35+.45*r,z,.8+.5*r,0xffc24a,a,t);
     for(let j=0;j<18;j++){const b=j*2.4,d=(.3+1.6*r)*(.5+.5*abs(sin(j*3)));shard(x+d*sin(b),1.1+1.2*cos(j*1.7)*r+.4*t,z+d*cos(b),.09*sin(b),.05,.09*cos(b),.034,j%3?0xffc24a:0xffffff,a)}
   }
  }
 };
 function sunWheel(x,y,z,r,w,turn){
   sigil(disk,x,y,z,r*.71,0xff4a0e,w*.32,0,over);
   sigil(disk,x,y,z,r*.56,0xff990c,w*.54);
   sigil(ring,x,y,z,r*.72,0xffd665,w*.98);
   sigil(fine,x,y,z,r*.86,0xff8520,w*.81);
   sigil(teeth,x,y,z,r,0xffcc45,w,turn);
 }
 function finisher(m,t,w,r){
   // Leave the committed motion visible on a miss, with a shorter and
   // dimmer wake. This never supplies the victim's hit flash or camera kick.
   if(m.miss)w*=.57*unit(1.26-t*2.1);
   if(w<=.003)return;
   const {x,y,z,type,yaw}=m,s=sin(yaw),c=cos(yaw),a=unit(w*1.48),show=shows[roster[m.hero].finisher];
   if(show){paint=0;show.after(m,t,w,r,a);return} // their own colors
   if(roster[m.hero].finisher==='Signal Flare'&&type!=='solar'){flare(x,y,z,t,a,r,type==='ice');return}
   if(type==='solar'){
     const rise=.21+.79*unit(t*5.7),base=.99*rise;
     ground(faults,0x942318,w*.95,x,z,base+.53,0,over);
     ground(faults,0xffb726,w,x,z,base+.48);
     ground(ring,0xff8040,w*.69,x,z,.24+1.08*r);
     sunWheel(x,1.27+.47*r,z,.48+.54*r,w*.71,-t*2.68);
     // A thin, hot core surrounded by broad orange arcs tapering to points.
     const h=3.24*(1-t*t)*rise+.21;
     shard(x,h*.49,z,0,h*.51,0,.31*a,0xff5f09,.45*a);
     shard(x,h*.49,z,0,h*.53,0,.122*a,0xffe997,.78*a);
     for(let i=0;i<8;i++){
       const q=i*TAU/8+1.16*t,b=.24+.49*r,d=h*(.219+.133*cos(i*7.12));
       const X=cos(q),Z=sin(q);
       shard(x+b*X,d+.025,z+b*Z,X*.16-Z*.21,d,Z*.16+X*.21,.171*a,0xfa490a,a*.68,over);
       shard(x+b*.87*X,d*.79,z+b*.87*Z,X*.11-Z*.21,d*.78,Z*.11+X*.21,.093*a,0xffca36,a);
     }
   }else if(type==='ice'){
     const spread=.29+.98*r;
     ground(frost,0x54ecff,w,x,z,spread*1.61,.19*t);
     ground(fine,0xb1ffff,a,x,z,spread*1.84);
     sigil(frost,x,y,z,1.73*spread,0x91eaff,.86*w,t*.49);
     for(let i=0;i<9;i++){
       const q=i*TAU/9+1.13,D=spread*(.65+.21*sin(i*3)),X=cos(q),Z=sin(q);
       const h=(.34+.44*(.5+.5*cos(i*2.7)))*unit(t*9+.22)*a;
       const dx=.24*X,dz=.24*Z,u=x+X*D,v=z+Z*D;
       shard(u,h,v,dx,h,dz,.166*a,0x388fbf,.91*a,over);
       shard(u+.04,h,v-.04,dx,h*1.07,dz,.112*a,0x97efff,.8*a);
     }
   }else if(type==='frost'){
     const u=x-.49*s,v=z-.49*c,b=.38+1.26*r;
     sigil(frost,u,y+.14,v,b,0x9cf9ff,w,1.07*t);
     sigil(fine,u,y+.14,v,b*.86,0x67cdff,w);
     ground(teeth,0x95f9ff,w,x,z,1.52+r,.61-t);
     for(let j=0;j<6;j++){
       const q=j*TAU/6+t,dx=cos(q)*b,dh=sin(q)*b;
       shard(u+dx*c,y+.14+dh,v-dx*s,-.46*s,.09,-.46*c,.061,0x9afaff,w);
     }
   }else{
     // Two delayed diagonal cuts. The leading edge stays bright as its
     // purple shadow peels away, making crossed blades legible in motion.
     sigil(disk,x,y,z,.46+.53*r,0x2f093c,w*.36,0,over);
     sigil(teeth,x,y,z,1.22*r,0xb26aff,w*.44,m.flip*r*1.8);
     // One diagonal per actual cut, crossing the fading first stroke.
     {
       const side=m.flip,f=unit(.15+t*8);
       const radius=(.21+f*1.36)*(.7+.3*a),rot=side*(.88-.19*t);
       for(let j=0;j<3;j++){
         const o=sigil(gem,x+.07*j*w,y+.03*side*j,z,1,[0x21082f,0xa337ff,0xffbcff][j],
            a*[.86,.72,.97][j],rot+j*.018,j===0?over:add);
         o.scale.set([.178,.096,.034][j]*w,radius*(j===2?1.11:1),.047);
       }
       if(roster[m.hero].finisher==='Perfect Storm')tempest(x,z,t,a,side);
       const q=side*r*1.51;
       fx(puff,0x290939,w*.56,x+c*q,y+.65*r,z-s*q,.21+.34*r,over);
     }
   }
 }
 // A distress flare: a hard white core, then streaks in every direction that burn out as they fall.
 function flare(x,y,z,t,a,r,hit){
   const size=hit?1:.4,open=eased(t*2.6);paint=0; // its own colors, not a tinted copy of the ice
   sigil(disk,x,y,z,size*(.2+.75*r),0xff7a2c,.42*a*(1-t),0,over);sigil(disk,x,y,z,size*.34*(1-open)+.04,0xfffaf0,a,0,over);
   sigil(fine,x,y,z,size*1.7*r,0xffb45a,a,0,over);if(hit){ground(disk,0xff9a45,.3*a,x,z,1.7*r);ground(fine,0xffb066,a,x,z,2.2*r,0,over)}
   for(let j=0;j<(hit?34:10);j++){
     const q=j*2.4,e=1-2*(j+.5)/(hit?34:10),k=Math.sqrt(1-e*e),d=size*(.2+1.65*open)*(.72+.28*abs(sin(j*5))),l=size*(.07+.3*(1-t)),fall=hit?1.5*t*t:0;
     shard(x+d*k*sin(q),y+.15+d*e-fall,z+d*k*cos(q),l*k*sin(q),l*e-fall*l,l*k*cos(q),(.036*a+.01)*size**.5,[0xff4a22,0xff9a2e,0xffd873,0xfff6d8][j%4],a,over)
   }
   if(hit)for(let j=0;j<5;j++){const q=j*TAU/5+1;fx(puff,j%2?0x8a7672:0x6a5c60,.34*a*unit(t*4),x+.6*r*sin(q),y+.4+.7*t+.2*sin(j*4),z+.6*r*cos(q),.16+.3*r,over).rotation.set(q,t,j)}
 }
 // One bolt per cut, and a gust of rain. The light fades evenly, it never flickers.
 function tempest(x,z,t,a,side){
   for(const j of [1,0]){const n=Math.atan2(camera.position.x-x,camera.position.z-z),d=j?0:.06,o=fx(bolts[j],j?0x3f9bff:0xffffff,j?.7*a:a,x+d*sin(n),0,z+d*cos(n),1,over);o.rotation.y=n;o.scale.set(5.4*side,5.4,1)}
   ground(disk,0xaadcff,.26*a,x,z,.4+.7*t);ground(fine,0xe6f5ff,a,x,z,.5+1.1*t);
   for(let j=0;j<18;j++){const q=j*2.4,d=.5+.13*j,y=3.4*((j*.37+3-2.1*t)%1);shard(x+d*sin(q),y,z+d*cos(q),.05*side,-.24,0,.011,0xcfeaff,.75*a)}
 }
 function comboWindup(p,h){
   const {x,y,z,phase:t}=p,yaw=facing(p),s=sin(yaw),c=cos(yaw);
   const spec=typeof moveSpec==='function'?moveSpec(p.hero==null?{...p,hero:h}:p):null;
   const form=roster[h].style,u=t/(spec?.impact??[.60,.47,.34][form]),v=unit(u),w=unit(u*5)*unit((1.08-u)*6),show=shows[roster[h].finisher];
   if(w<=0)return;
   if(show){paint=0;show.before(p,v,w);return}
   if(form===0){
     sunWheel(x+s*.23,y+1.98+.37*v,z+c*.23,.19+.52*v,w,v*1.37);
     ground(fine,0xffce60,w*.79,x,z,1.32-.43*v);
     for(let j=0;j<7;j++){
       const q=j*TAU/7+v*2.7,d=(1.12-.68*v);
       shard(x+cos(q)*d,y+v*1.98+.26*sin(j*4)+.25,z+sin(q)*d,0,.14,0,.026,0xffb720,w);
     }
   }else if(form===1&&roster[h].finisher==='Signal Flare'){
     // The flare already burns on the string.
     const ax=x-.64*s,az=z-.64*c;paint=0;
     sigil(disk,ax,y+1.42,az,.1+.1*v,0xfff4d0,w,0,over);sunWheel(ax,y+1.42,az,.16+.4*v,.8*w,v*3);
     for(let j=0;j<6;j++){const n=(clock*2.2+j/6)%1;shard(ax+.12*sin(j*2.4),y+1.4-.9*n,az+.12*cos(j*2.4),0,.06,0,.02,j%2?0xffd27a:0xff6a2a,w*(1-n))}
   }else if(form===1){
     const r=.25+v*.91,ax=x-.64*s,az=z-.64*c;
     sigil(frost,ax,y+1.42,az,r,0x89faff,w*.86,-v*1.35);
     sigil(fine,ax,y+1.42,az,r*.93,0xc0ffff,w);
     ground(frost,0x80ddff,w,x,z,1.56,v*.6);
   }else{
     for(let side of [-1,1]){
       const q=(.39+v*.56)*side;
       const a=fx(puff,0x300845,w*.57,x+q*c,y+1,z-q*s);
       a.scale.set(.29,.69,.29);
       shard(x+c*q,y+1.26,z-s*q,.54*side*c,.79,-.54*side*s,.076,0xe475ff,w);
     }
     // The seafarer brings his own weather.
     if(roster[h].finisher==='Perfect Storm')for(let j=0;j<7;j++){
       const q=j*TAU/7+.5*clock,d=j?.62:0,o=fx(puff,j%2?0x46566e:0x2c384c,w*.95,x-1.3*s+d*cos(q),y+2.75+.1*sin(j*3),z-1.3*c+d*sin(q),1,over);
       o.scale.set(.5*v+.1,.24*v+.05,.42*v+.1);o.rotation.y=q
     }
   }
 }
 function trap(q){
   const a=q.age??.38,arm=unit(a/.38),w=unit((q.life??1)/.35);
   const r=1.3,x=q.x,z=q.z,breathe=.86+.14*sin(7*clock);
   if(q.late){
     // A clock on the deck. The hand sweeps round once while the ring closes.
     const left=unit(q.life/1.2),who=owner[q.i]??3,hot=left<.35?0xff5d5d:tint[who],turn=TAU*left;
     ground(disk,0x3b0f1d,.42,x,z,1.7,0,over);ground(ring,hot,1,x,z,1.7);ground(fine,light[who],.95,x,z,max(.05,1.7*left));
     for(let j=0;j<12;j++){const a=j*TAU/12,s=sin(a),c=cos(a);shard(x+1.48*s,.05,z+1.48*c,.13*s,0,.13*c,.034,a<turn?light[who]:0x7a2f45,.95)}
     shard(x+.62*sin(turn),.07,z+.62*cos(turn),.62*sin(turn),0,.62*cos(turn),.045,0xffffff,1);
     return
   }
   if(q.wave){surf(q);return}
   if(q.fire||q.camp){
     const w=unit(a/.16)*unit(q.life/.35),n=q.camp?2.2:1.4,glow=.85+.15*sin(clock*9);
     if(q.camp){const o=fx(hearth,0xffffff,1,x,0,z,1,over);o.material.vertexColors=o.material.depthWrite=true;o.scale.setScalar(.55+.45*unit(a/.16))}
     else ground(disk,0x190a08,.66*w,x,z,1.36,0,over,.02);
     ground(disk,0xff8a36,(q.camp?.17:.3)*w*glow,x,z,n,0,add,.03);ground(fine,q.camp?0xffd9a0:0xff7a30,(q.camp?.6:1)*w,x,z,n,0,over,.035);
     flames(x,z,q.camp?.2:1.15,q.camp?7:26,(q.camp?.82:.86)*w,q.camp?.1:0);
     for(let j=0;j<8;j++){const m=(clock*.8+j*.29)%1,b=j*2.4+m*2,d=(q.camp?.16:.9)*(.4+.6*abs(sin(j*3)));shard(x+d*sin(b),.3+1.3*m,z+d*cos(b),0,.035,0,.016,j%2?0xffc65a:0xff7a2a,w*(1-m),over)}
     if(q.camp)for(let j=0;j<3;j++){const m=(clock*.4+j/3)%1;fx(puff,0xa59c9c,.2*w*sin(PI*m),x+.14*sin(j*4+m*2),.9+1.2*m,z+.1*cos(j*3),.1+.17*m,over).rotation.set(m*2,j,m)}
     return
   }
   if(q.tide){const o=seats[q.i],p=seats[q.target??1-q.i];if(o&&p)current(o,p,unit(q.life/.12)*unit(a/.05),q.held);return}
   const color=arm<1?0xffc36e:tint[owner[q.i]??1],p=arm<1?.52:breathe;
   ground(disk,0x073451,w*(.11+.22*arm),x,z,r,0,over);
   ground(ring,0x192d4a,w*.74,x,z,r,0,over);
   ground(fine,color,w,x,z,r);
   ground(teeth,color,w*p,x,z,r,clock*.61);
   ground(frost,color,w*p,x,z,r*(.3+.7*arm),a*.22);
   if(arm<1)ground(ring,0xffedbe,w*.75,x,z,r*(1.01-arm));
   else for(let k=0;k<3;k++){
     const t=k*TAU/3+clock*.61;
     const o=fx(gem,color,w*p,x+r*.82*cos(t),.105+.038*sin(k+clock*5),z+r*.82*sin(t));
     o.scale.set(.047,.125,.047);
   }
 }
 function flames(x,z,radius,n,height,y=0){
   for(let j=0;j<n;j++){
     const q=j*2.4+.6,d=radius*Math.sqrt((j+.35)/n),h=height*(.7+.3*sin(clock*(9+j%4)+j*2.1))*(1.12-.55*d/(radius||1));
     if(h>.02)flame(x+d*sin(q),y+.01,z+d*cos(q),h,unit(height*4),j)
   }
 }
 // From his hands to the hook. The line runs out, bites, and shortens as he flies in.
 function lifeline(p,o,t){
   const s=sin(facing(p)),c=cos(facing(p)),out=eased((t-.08)/.18),from=V(p.x-.46*s,p.y+1.42,p.z-.46*c),to=V(o.x,o.y+1.2,o.z);
   const reach=min(1,7.6/(from.distanceTo(to)||1))*out;to.sub(from).multiplyScalar(reach).add(from);to.y+=.5*sin(PI*out)*(1-out);
   const half=to.clone().sub(from).multiplyScalar(.5),w=unit((.72-t)*16);
   if(half.length()<.05||w<=0)return;
   beam(from,to,.017,0xffdca6,w,over);
   for(const d of [-1,1])shard(to.x+d*.06*c,to.y+.02,to.z-d*.06*s,d*.07*c,.1,-d*.07*s,.026,0xd9dee8,w,over)
 }
 function breaker(x,z,dx,dz,rise){
   const o=fx(swell,0xffffff,1,x,0,z,1,over);
   o.material.vertexColors=o.material.depthWrite=true;o.rotation.y=Math.atan2(-dx,-dz);o.scale.set(.45+.55*rise,rise,.6+.4*rise);
   return o
 }
 function water(x,z,dx,dz,width,length,color,alpha){
   const o=fx(stream,color,alpha,x,.031,z,1,over);
   o.material.vertexColors=true;o.rotation.y=Math.atan2(dx,dz);o.scale.set(width,1,length);
   return o
 }
 function surf({x,z,dx=0,dz=-1,age=0,life=1}){
   const rise=(.3+.7*eased(age/.17))*eased(life/.16)*(1+.035*sin(age*15)),show=unit(life/.16);
   breaker(x,z,dx,dz,rise);
   water(x-.3*dx,z-.3*dz,-dx,-dz,1.75,min(4.2,.4+8*age),0xa9e4ff,show);
   for(let j=0;j<15;j++){
     // Foam tumbles along the foot. Drops fly off the crest and fall behind.
     const u=j/7-1,h=cos(u*1.4)**.6,l=1.95*u,b=.62*u*u-.86*(.5+.5*h),n=(age*2.3+j*.37)%1;
     const o=fx(puff,j%2?0xffffff:0xd8f1ff,.92*show,x-dz*l-dx*b,.05+.07*abs(sin(age*13+j*2)),z+dx*l-dz*b,.085+.035*sin(j*5),over);o.rotation.set(age*7+j,j,0);
     shard(x-dz*l*.8+dx*(.2-1.1*n),rise*(1.15*h+.5*n-1.3*n*n)+.12,z+dx*l*.8+dz*(.2-1.1*n),-.05*dx,.05,-.05*dz,.026,0xffffff,show*(1-n))
   }
 }
 // The current runs from the rival to the caster, faster as it takes hold.
 function current(o,p,w,held){
   const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;
   water(o.x,o.z,ux,uz,1.1,min(8,d)*1.6,0x3fb0f0,w);
   for(let j=0;j<16;j++){
     const n=(clock*3.1+j*.31)%1,l=min(8,d)*(1-n),side=.62*sin(j*2.4)*(1-.7*n);
     shard(o.x+ux*l-uz*side,.05+.1*sin(PI*n),o.z+uz*l+ux*side,-.26*ux,.015,-.26*uz,.032,j%3?0xa9e2ff:0xffffff,w*sin(PI*n),over)
   }
   for(let j=0;j<3;j++)ground(crescent,j%2?0xe9f8ff:0x59bcf2,w,o.x,o.z,1.55-.36*j,-clock*(7+2*j)+j*2,over,.045+.01*j);
   if(held)for(let j=0;j<2;j++)ground(crescent,j?0xffffff:0x59bcf2,w,p.x,p.z,.85-.2*j,clock*9+j*PI,over,.05)
 }
 function poseFX(p,f,h){
   const {x,y,z,phase:t,action}=p,yaw=facing(p),s=sin(yaw),c=cos(yaw);
   const skill=action==='skill'?roster[h].skills[p.skill].id:'',color=tint[h],shine=light[h];
   const aura=envelope(t),pulse=.86+.14*sin(clock*13);
   const move=action==='dash'||mobility.includes(skill)||skill==='ideas'||action==='swing'&&p.combo===3;
   trail(f,p,h,move&&t<.84);
   if(p.counter>0&&p.hp>0){
     const ready=unit(p.counter*7)*(.84+.16*sin(clock*22)),a=clock*4.8;
     for(let j=0;j<2;j++){
       const turn=a+j*PI;
       ground(crescent,j?0xffe79f:0x88f7ff,ready,x,z,.773,turn,add,.086);
       const o=fx(gem,j?0xffe79f:0x88f7ff,ready,x+.75*cos(turn),.116,z-.75*sin(turn));
       o.scale.set(.048,.116,.048);
     }
   }
   if(p.rooted>0){
     const hold=unit(p.rooted*5);
     ground(frost,tint[1],hold,x,z,.91,clock*.4);
     for(let j=0;j<7;j++){
       const a=j*TAU/7,scale=(.31+.083*cos(4*j))*hold;
       const o=fx(gem,j%2?tint[1]:light[1],.78,x+.38*cos(a),.141,z+.38*sin(a),1,over);
       o.scale.set(.083,scale,.095);o.quaternion.setFromUnitVectors(up,tmp.set(.4*cos(a),1,.4*sin(a)).normalize());
     }
   }
   if(p.boost>0&&p.hp>0){
     const q=unit(p.boost*3);
     ground(teeth,0xffc24a,.55*q,x,z,.82,clock*.7);
     for(let j=0;j<3;j++){const a=j*TAU/3+clock*1.6,n=(clock*.6+j/3)%1;shard(x+.6*sin(a),y+.2+1.7*n,z+.6*cos(a),0,.07,0,.022,0xffe6a0,q*(1-n))}
   }
   if(p.afloat>0&&p.hp>0){
     // The sea holds him up: a collar of water, foam circling at his feet and drops that rise.
     const q=unit(p.afloat*2)*unit((3-p.afloat)*5+.2),o=fx(front,0x2f8fd6,.3*q,x,y+.32,z,1,over);
     o.scale.set(.86,.5+.05*sin(clock*6),.86);o.rotation.y=clock;
     for(let j=0;j<3;j++)ground(crescent,j?0xe4f6ff:0x59bcf2,q,x,z,.95-.1*j,(j%2?1:-1)*clock*(3.2+j)+j*2,over,y+.05+.13*j);
     for(let j=0;j<9;j++){const n=(clock*.55+j/9)%1,b=j*2.4+clock*2.2,e=.72+.1*sin(j);shard(x+e*sin(b),y+.1+1.75*n,z+e*cos(b),.03*cos(b),.06,-.03*sin(b),.026,j%3?0x9adcff:0xffffff,q*sin(PI*n),over)}
   }
   if(skill==='wave'&&t<.45){
     const n=eased(t/.45);
     if(n>.02)breaker(x-(.75+.35*n)*s,z-(.75+.35*n)*c,-s,-c,.3*n);
     ground(crescent,0xbfe9ff,n,x,z,1.5-.5*n,yaw+clock*5,over,.04)
   }
   if(skill==='zip'){const o=seats[p.target??1-p.i];if(o)lifeline(p,o,t)}
   if(skill==='camp'&&t>.18&&t<.58&&sin((t-.2)/.38*3*PI)**2>.72)for(let j=0;j<5;j++)shard(x-.52*s+.1*sin(j*2.4),y+.42+.05*j,z-.52*c+.1*cos(j*2.4),.05*sin(j*5),.05,.05*cos(j*5),.012,j%2?0xffffff:0xffc14a,1);
   if(skill==='riptide'&&t<.45){const o=seats[p.target??1-p.i];if(o)current(p,o,.55*eased(t/.4),false)}
   if(skill==='calm')for(let j=0;j<4;j++){
     // Ripples on still water. The steady ring marks the window.
     const n=(clock*.5+j/4)%1,on=aura*+(t<.88);
     ground(fine,j%2?0xe4fdff:0x7fdcff,on*(1-n),x,z,.5+1.9*n);if(!j)ground(ring,0x9df0ff,on*.9,x,z,.85,0,add,.06)
   }
   if(skill==='mirror'||action==='guard'){
     const guarding=skill!=='mirror',w=guarding?.29:aura,r=1;
     const panel=fx(shield,color,w*.163,x,y+1.13,z,r);
     panel.rotation.y=yaw;
     for(let j of [-1,1]){
       const o=fx(edge,j<0?color:shine,w*pulse,x,y+1.13+j*r*.504,z,r);
       o.rotation.y=yaw;
     }
     if(!guarding){
       ground(teeth,color,w*.61,x,z,r*1.02,clock*1.3);
       for(let j=-2;j<=2;j++){
         const a=yaw+.45*j,v=(j===0?.189:.093)*pulse;
         const o=fx(gem,j===0?shine:color,w*.79,x-r*sin(a),y+1.14+.043*sin(clock*9+j*2),z-r*cos(a));
         o.scale.set(v*.32,v,v*.32);o.rotation.y=a;
       }
     }
   }
   telegraph(p,h);
   if(action==='swing'&&p.combo===3){paint=flair[h];comboWindup(p,h);paint=0}
   if(action==='draw'||['fan','recoil','snare','quarters','deadline','ember'].includes(skill)){
     const hit=skill==='quarters'?moveSpec(p).hits.find(q=>q>t)??.001:skill==='recoil'?.45:.46;
     const w=action==='draw'?unit(p.charge):unit(t/hit)*unit((hit+.068-t)/.068);
     if(skill==='ember'&&w>.05)flame(x-.98*s,y+1.38,z-.98*c,.3*w*(.85+.15*sin(clock*40)),w,clock*3);
     if(w>.02)for(let i=skill==='fan'?-1:0;i<=(skill==='fan'?1:0);i++){
       const a=yaw+i*.26,r=.86;
       const o=fx(gem,i===0?shine:color,w*.9,x-r*sin(a),y+1.42,z-r*cos(a));
       o.scale.set(.045*w,.054*w,.21*w);o.rotation.y=a;
     }
   }
 }
 // Light and scenery of the celebrations, at the times of the motions in moves.js. t counts seconds for as long as anyone looks.
 // The same clock drives the rig, so a preview can be searched back and forth. The winner stands at x and looks towards +z.
 const since=(t,from,time)=>eased((t-from)/time),once=(t,from,time)=>{const s=(t-from)/time;return s>0&&s<1?s:0};
 // The point d metres behind the winner, as the audience sees it
 const rear=(x,d)=>{const u=x-camera.position.x,w=-camera.position.z,n=Math.hypot(u,w)||1;return [x+d*u/n,d*w/n]};
 // n small things sink slowly and start again at the top. With a negative speed they rise.
 function drift(n,speed,t,x,paint){
   for(let j=0;j<n;j++){
     const s=(j*.618+speed*t+99)%1,b=j*2.4;
     paint(x+1.35*((j*.382)%1*2-1)+.16*sin(1.7*t+b),3.3*(1-s),-1.2+1.7*((j*.724)%1),unit(8*s)*unit(8-8*s)*unit(1.5*t),j,1.3*t+b)
   }
 }
 function spotlight(x,z,lean,color,power,wide=.8){
   const o=fx(cone,color,power,x,0,z);o.material.vertexColors=true;o.rotation.z=lean;o.scale.set(wide,3.6,wide)
 }
 function firework(x,y,z,s,colors){
   const w=1-s,r=1-w*w*w;
   sigil(disk,x,y,z,.3*w+.02,0xfffaf0,w*w,0,over);
   for(let j=0;j<30;j++){
     const e=1-2*(j+.5)/30,k=Math.sqrt(1-e*e),b=j*2.4,d=.95*r*(.75+.25*abs(sin(j*5))),l=.05+.16*w;
     shard(x+d*k*sin(b),y+d*e-.55*s*s,z+.5*d*k*cos(b),l*k*sin(b),l*e-.12*s,.5*l*k*cos(b),.038*unit(w*2.5)+.003,colors[j%colors.length],unit(w*2),over)
   }
 }
 const honours={
  // For every celebration without scenery of its own
  Party(x,t){
    const on=since(t,.05,.3),colors=[0xff5c8a,0xffd23d,0x3ecbff,0x7fdc62,0xb48cff];
    for(let k=0;k<4;k++)spotlight(x+(k-1.5)*.5,-.8,.3*sin(1.5*t+k*1.8),colors[k],.36*on,.55);
    ground(disk,0xfff0c0,.2*on,x,0,1.05,0,over);ground(band,colors[Math.floor(2*t)%5],.9*on,x,0,1.1,0,over,.03);
    const pop=once(t,.05,1.3),w=1-pop;
    if(pop)for(let j=0;j<44;j++){const k=j%2?1:-1,b=j*2.4,o=fx(tile,colors[j%5],unit(3*w),x+k*(1.25-pop*(.5+.8*abs(sin(j*3.1)))),.1+(3.6+1.4*sin(j*5))*pop-2.6*pop*pop,-.3+.6*sin(b)*pop,1,over);o.scale.set(.07,.04,1);o.rotation.set(b+9*pop,b*2+7*pop,b)}
    drift(30,.13,t,x,(u,v,z,a,j,b)=>{const o=fx(tile,colors[j%5],a,u,v,z,1,over);o.scale.set(.055,.034,1);o.rotation.set(2*b,b,b)})
  },
  'Honor Bow'(x,t){
    // One stroke of the brush closes the circle, and the blossoms fall.
    const ink=since(t,.5,1.5),[u,v]=rear(x,1.1),y=1.35;
    for(let j=0;j<56;j++){
      const s=j/56;if(s>ink)break;
      const b=2.6+s*5.9,o=sigil(gem,u,y,v,1,j%4?0xa8141a:0xc8242a,.95*unit(5*(1.1-s)),b,over);
      o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),1.08+.012*sin(j*1.3));o.scale.set((.1-.075*s)*(.85+.15*sin(j*2.2)),.13,.01)
    }
    ground(fine,0xd8342a,ink,x,0,1.05,0,over);
    drift(26,.1,t,x,(u,v,z,a,j,b)=>{const o=fx(gem,[0xffd3de,0xff9db4,0xfff1f3][j%3],a,u,v,z,1,over);o.scale.set(.045,.03,.008);o.rotation.set(b,.8*b,b)})
  },
  'Blade Oath'(x,t){
    // The deck splits, and the swords of the fallen rise around the winner.
    const hit=once(t,1.08,.9),lit=since(t,1.08,.35);
    if(hit){const w=1-hit,r=1-w*w*w;for(let j=0;j<2;j++)ground(j?fine:band,j?0xffffff:0x9fd0ff,w,x,.3,.3+(1.8-.5*j)*r,0,over,.04+.01*j);for(let j=0;j<14;j++){const b=j*TAU/14,d=.3+1.2*r;shard(x+d*sin(b),.1+.6*w*hit,.3+d*cos(b),0,.06*w,0,.03*w,j%2?0xffffff:0x8fb8ff,w,over)}}
    ground(faults,0x0c1424,lit,x,.1,1.5,.4,over,.028);ground(faults,0x9fd0ff,lit*(.65+.3*sin(3*t)),x,.1,1.46,.4,add,.034);
    for(let j=0;j<9;j++){
      const b=2.05+j*.57+.1*sin(j*3),d=1.15+.5*abs(sin(j*2.3)),up1=since(t,1.25+.09*j,.6),l=.42+.12*(j%3),px=x+d*sin(b),pz=-.25+.8*d*cos(b)*.8,lean=.22*sin(j*4.1);if(!up1)continue;
      for(const [c,k,a] of [[0x2b4f8c,1.25,.45],[0xd8ebff,.85,.95]]){const o=fx(gem,c,a*up1,px+lean*.4,.02+l*up1-.06,pz,1,over);o.scale.set(.05*k,l*k**.3,.014*k);o.rotation.z=-lean}
      const o=fx(gem,0xbfdcff,up1,px+lean*.62,.02+l*up1*1.32,pz,1,over);o.scale.set(.13,.022,.026);o.rotation.z=-lean;const h=fx(gem,0x7fa8e0,up1,px+lean*.75,.02+l*up1*1.55,pz,1,over);h.scale.set(.022,.12,.022);h.rotation.z=-lean
    }
    drift(24,-.12,t,x,(u,v,z,a,j)=>{const o=fx(gem,j%3?0x9fd0ff:0xffffff,a*lit,u,v,z,1,over);o.scale.set(.012,.034,.012)})
  },
  Backflip(x,t){
    // Gone in smoke, back with a landing. Black feathers are all that is left.
    for(const [at,n,size] of [[.18,16,.3],[1.08,18,.34]]){const s=once(t,at,1.1);if(s)for(let j=0;j<n;j++){const b=j*2.4,d=(.25+1.05*(1-(1-s)**3))*(.5+.5*abs(sin(j*3.3)));fx(puff,j%3?0x4b4658:0x7a7290,.8*(1-s),x+d*sin(b),.12+.55*s*abs(sin(j*1.7)),d*cos(b),size*(.45+.6*s),over).rotation.set(b,s*2,j)}}
    const land=once(t,1.1,.7);if(land)ground(band,0xb48cff,1-land,x,0,.3+1.5*land,0,over,.04);
    ground(teeth,0x8f6bd8,.8*since(t,1.1,.5),x,0,1.02,.1*t);
    drift(18,.13,t,x,(u,v,z,a,j,b)=>{const o=fx(gem,j%3?0x17141f:0x6f5aa8,a,u,v,z,1,over);o.scale.set(.024,.085,.006);o.rotation.set(.8*sin(b),b,.9*sin(1.3*b))})
  },
  'War Cry'(x,t,palm,mouth){
    // The roar runs over the deck and through everyone who hears it.
    const n=Math.floor(max(0,t-.5)/4.5),u=t-4.5*n,cry=once(u,.76,1.5),lit=since(t,.8,.3);
    ground(faults,0x2a0808,lit,x,0,1.7,0,over,.028);ground(faults,0xff4a1c,lit*(.6+.35*sin(5*t)),x,0,1.64,0,add,.034);
    if(cry){const m=mouth();for(let j=0;j<4;j++){const s=unit(1.5*cry-.16*j),w=1-s;if(s>0){sigil(j%2?fine:ring,m.x,m.y,m.z+.05+.5*s,.12+1.5*s,j%2?0xffe0c0:0xff5a2a,w,0,over);ground(j%2?ring:band,j%2?0xffc08a:0xff4a1c,w,x,0,.4+2.1*s,0,over,.04+.008*j)}}
      for(let j=0;j<20;j++){const b=j*TAU/20,s=cry,d=.6+1.7*s;shard(x+d*sin(b),.12+.9*s*(1-s)*(1+.6*sin(j*5)),d*cos(b),0,.05,0,.05*(1-s),j%2?0x3a2420:0x7a4a38,1-s,over);if(j%2)fx(puff,0x9a7a68,.5*(1-s),x+d*sin(b),.1+.2*s,d*cos(b),.14+.25*s,over)}}
    for(let j=0;j<9;j++){const b=j*TAU/9+.3;flame(x+1.05*sin(b),.02,1.05*cos(b)-.1,(.35+.2*sin(9*t+j*2))*lit,.9*lit,j)}
    drift(18,-.16,t,x,(p,q,z,a,j)=>shard(p,q,z,0,.03,0,.014,j%2?0xffb060:0xff5a2a,a*lit,over))
  },
  'Never Look Back'(x,t){
    // It blows up behind the winner every time. Nobody turns round.
    const [u,v]=rear(x,2.3),lit=since(t,1.15,.2),n=Math.floor(max(0,t-1.15)/2.2),s=(t-1.15-2.2*n)/1.7,px=u+(n%3-1)*.75;
    if(t>1.15&&s<1){
      const w=1-s,r=1-w*w*w,y=.75+.45*s;
      if(s<.14)sigil(disk,px,y,v+.5,1.7*unit(s*14),0xfff6d8,1-s*7,0,over);
      for(let j=0;j<40;j++){const b=j*2.4,e=1-2*(j+.5)/40,k=Math.sqrt(1-e*e),d=(1.15+.4*sin(j*7))*r,hot=unit(1.75-2.1*s-.45*abs(sin(j*3)));
        fx(puff,hot>.7?0xffe69a:hot>.45?0xffa63a:hot>.2?0xf0641c:hot>.03?0xa8381c:0x5a4a48,unit(w*2)*(hot>.03?.96:.62),px+d*k*sin(b),max(.1,y+d*e*.9+.6*s*s),v+.45*d*k*cos(b),(.12+.24*r)*(1-.3*(j%3)),over).rotation.set(b,j+s,b)}
      for(let j=0;j<18;j++){const b=j*TAU/18+.2,d=2.5*r*(.6+.4*abs(sin(j*5)));shard(px+d*sin(b),max(.05,y+d*cos(b)*.8+.8*s-2*s*s),v+.4+.6*s,.09*sin(b),.09*cos(b),0,.035*w,j%3?0xffb84a:0x2c2628,w,over)}
      ground(band,0xffb060,w,px,v,.5+2.6*r,0,over,.03)
    }
    for(let k=-2;k<3;k++)flames(u+.72*k,v-.1*abs(k),.26,4,(.55+.25*sin(3*k+t))*lit);
    for(let j=0;j<10;j++){const q=(.28*t+j/10)%1;fx(puff,0x5a4a48,.4*lit*sin(PI*q),u+1.5*sin(j*2.4)+.3*q,.5+2.5*q,v-.2,.16+.34*q,over).rotation.set(j,q*2,j)}
    drift(22,-.2,t,x,(p,q,z,a,j)=>shard(p,q,z,0,.02,0,.014,j%2?0xffc060:0xff6a2a,a*lit,over))
  },
  'Dragon Kata'(x,t){
    // A dragon of light coils up around whoever calls it.
    const on=since(t,2.7,.6),at=(k,o=V())=>{const s=2.1*t-k*.105,h=.5+.5*sin(.55*s);return o.set(x+(1.12+.1*sin(1.7*s))*sin(s),.35+2*h,(1.12+.1*sin(1.7*s))*cos(s)-.1)},p=V(),q=V(),land=once(t,2.7,.8);
    for(const at0 of [.4,.7,1])  {const s=once(t,at0,.3);if(s)sigil(ring,x+(at0===.7?.05:-.05),1.4,.75,.12+.5*s,0xffe08a,1-s,0,over)}
    const arc=once(t,1.8,.6);if(arc)for(let j=0;j<3;j++)sigil(crescent,x,1.15,.1,.8+.16*j,j%2?0xffffff:0xffc648,1-arc,-9*arc+j*2.1);
    if(land){const w=1-land;ground(band,0xffd86a,w,x,0,.4+1.9*land,0,over,.04);ground(faults,0x2a1c06,w,x,0,1.4,0,over,.03)}
    if(on)for(let k=30;k>=0;k--){
      at(k,p);at(k-1,q).sub(p);const w=k?(.125*(1-k/33)**.6+.012)*on:.17*on,l=q.length();q.normalize();
      const body=fx(gem,k%2?0x1f9a5c:0x57d88a,on,p.x,p.y,p.z,1,over);body.quaternion.setFromUnitVectors(up,q);body.scale.set(w,max(l*1.15,w*1.1),w);
      const fin=fx(gem,k%2?0xff8a2a:0xffd84a,on,p.x,p.y+w*1.05,p.z,1,over);fin.scale.set(w*.3,w*.8,w*.3);
      if(!k){
        // Snout, open jaw, eyes, horns and whiskers
        const n=V(-q.z,0,q.x).normalize(),point=(f,s2,h)=>V(p.x+q.x*f+n.x*s2,p.y+q.y*f+h,p.z+q.z*f+n.z*s2),part=(at0,sx,sy,sz,c)=>{const o=fx(gem,c,on,at0.x,at0.y,at0.z,1,over);o.quaternion.setFromUnitVectors(up,q);o.scale.set(sx,sy,sz)};
        part(point(.2,0,.05),.1,.24,.075,0x57d88a);part(point(.17,0,-.09),.08,.19,.04,0xffd84a);part(point(.12,0,-.02),.075,.17,.05,0x9a1c14);
        for(const d of [-1,1]){const eye=point(.13,d*.075,.11);sigil(disk,eye.x,eye.y,eye.z,.032*on,0xfff2b0,on,0,over);const a0=point(-.04,d*.09,.13),b0=point(-.26,d*.15,.3);beam(a0,b0,.02*on,0xfff0c0,on,over);const c0=point(.34,d*.06,.03),e0=point(.3,d*.32,-.08+.05*sin(4*t+d));beam(c0,e0,.008*on,0xffd84a,on,over)}
      }
    }
    ground(teeth,0x57d88a,.8*on,x,0,1.35,.5*t);ground(ring,0xffd84a,on,x,0,1.45,0,over);
    drift(16,-.14,t,x,(u,v,z,a,j)=>{const o=fx(gem,j%2?0x9af0b8:0xffe08a,a*on,u,v,z,1,over);o.scale.set(.014,.036,.014)})
  },
  'Fire Seal'(x,t,palm){
    // Four signs of the hands, then the ground answers.
    const l=palm(0),r=palm(1),fire=since(t,1.8,.35),hit=once(t,1.8,1);
    [.36,.62,.86,1.1].forEach((at,k)=>{const s=once(t,at,.4),w=1-s;if(s){const mx=(l.x+r.x)/2,my=(l.y+r.y)/2,mz=(l.z+r.z)/2+.08;sigil([frost,teeth,star,teeth][k],mx,my,mz,.14+.34*s,[0xffd86a,0xff9a2e,0xff6a1c,0xffffff][k],w,2*s,over);sigil(ring,mx,my,mz,.1+.5*s,0xff8a2a,w,0,over)}});
    if(hit){const w=1-hit,q=1-w*w*w;sigil(disk,x,.6,.3,1.5*unit(hit*9),0xfff0c0,unit(1-hit*5),0,over);for(let j=0;j<2;j++)ground(j?ring:band,j?0xfff0c0:0xff7a1c,w,x,0,.3+2.2*q*(1-.2*j),0,over,.04+.01*j)}
    ground(disk,0x3a0f06,.75*fire,x,0,1.28,0,over,.024);ground(star,0xff6a1c,fire,x,0,1.02,.35*t,over,.03);ground(teeth,0xffb84a,fire,x,0,1.16,-.3*t,over,.032);ground(ring,0xffd86a,fire,x,0,1.26,0,over,.034);
    for(let j=0;j<14;j++){const b=j*TAU/14+.22,front=.5+.5*cos(b);flame(x+1.3*sin(b),.02,1.3*cos(b),(1.15-.72*front)*(.8+.2*sin(8*t+j*2.1))*fire*(1+.9*unit(1-3*abs(hit-.2))*!!hit),fire,j)}
    for(const p of [l,r])if(t>3)flame(p.x,p.y+.04,p.z,.26*since(t,3,.4),since(t,3,.4),p.x*9);
    drift(24,-.2,t,x,(u,v,z,a,j)=>shard(u,v,z,0,.03,0,.015,j%2?0xffd06a:0xff6a2a,a*fire,over))
  },
  'Floating Mind'(x,t){
    // A lotus opens under the one who floats, and thoughts become light.
    const open=since(t,1.2,1.1),lift=.5*since(t,1.3,1.1),[u,v]=rear(x,.7),y=1.35+lift*.7;
    for(let ring1=0;ring1<2;ring1++)for(let j=0;j<8;j++){const b=(j+.5*ring1)*TAU/8,d=(.36+.17*ring1)*open,o=fx(gem,ring1?0xff8fc0:0xffd0e4,.92*open,x+d*sin(b),.16+.35*lift+.05*(1-ring1),d*cos(b)-.05,1,over);o.scale.set(.12,.25,.035);o.rotation.order='YXZ';o.rotation.set((ring1?1.15:.72)*open,b,0)}
    ground(disk,0x7a3a9a,.3*open,x,0,1.1,0,over);for(let j=0;j<3;j++){const s=(.28*t+j/3)%1;ground(fine,j%2?0xffd0e4:0xc9a6ff,open*(1-s),x,0,.35+1.1*s,0,over,.03+.004*j)}
    sigil(disk,u,y,v,.6,0xffe6a8,.3*open,0,over);sigil(ring,u,y,v,.62,0xffd86a,open,0,over);for(let j=0;j<24;j++){const b=j*TAU/24+.12*t,o=sigil(gem,u,y,v,1,j%2?0xfff0c0:0xffc24a,open,b-PI/2,over);o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),.74+.03*sin(3*t+j));o.scale.set(.016,j%2?.14:.075,.01)}
    for(let j=0;j<9;j++){const b=j*TAU/9+.9*t,h=.75+lift+.32*sin(1.3*t+j*2.1),c=[0x9fe8ff,0xffd86a,0xff9ac4][j%3];sigil(disk,x+.98*sin(b),h,.98*cos(b)-.05,.05,c,open,0,over);sigil(disk,x+.98*sin(b),h,.98*cos(b)-.06,.11,c,.3*open,0,over)}
    drift(22,-.09,t,x,(p,q,z,a,j)=>sigil(disk,p,q,z,.012+.008*(j%3),[0xffffff,0xffd86a,0xffb0d4][j%3],a*open,0,over))
  },
  'Storm Caller'(x,t,palm){
    // The sky darkens, and the lightning takes the shortest way.
    const p=palm(1),dark=since(t,.5,.6),lit=since(t,1.36,.12),n=Math.floor(max(0,t-1.36)/1.7),s=(t-1.36-1.7*n)/.5,tip=V(p.x,p.y+.3,p.z+.05);
    for(let j=0;j<22;j++){const b=j*2.4,d=1.7*Math.sqrt((j+.5)/22);fx(puff,j%3?0x2b3046:0x4a5270,.92*dark,x+d*sin(b+.15*t),2.95+.16*sin(j*3+t),-1+.5*d*cos(b+.15*t),.3+.14*abs(sin(j*5)),over).rotation.set(j,.3*t+j,0)}
    if(t>1.36&&s<1){
      const w=1-s,on=sin(60*t)>-.55?1:.35,o1=1.05*(1+.1*sin(n*7));
      for(const [i,c,a] of [[1,0x6f9cff,.75],[0,0xffffff,1]]){const o=fx(bolts[i],c,a*w**.5*on,tip.x,tip.y,tip.z,1,over);o.quaternion.copy(camera.quaternion);o.scale.set((n%2?-1:1)*2.2*o1,max(.6,3.1-tip.y),1)}
      sigil(disk,tip.x,tip.y,tip.z,.26*w,0xdfeaff,.8*w,0,over);for(let j=0;j<3;j++){const o=sigil(gem,tip.x,tip.y,tip.z+.03,1,j?0x9dbcff:0xffffff,w,n+j*1.05,over);o.scale.set(.028*w,.62*w+.05,.01)}for(let j=0;j<2;j++)ground(j?fine:band,j?0xffffff:0x7fa8ff,w,x,0,.3+1.9*(1-w*w)*(1-.2*j),0,over,.04+.01*j)
    }
    if(lit){
      const beat=Math.floor(14*t);for(let j=0;j<4;j++){const b=j*TAU/4+beat*1.7,a=V(x+.75*sin(b),.05,.75*cos(b)),mid=V(x+.42*sin(b+.5),.75+.3*sin(beat+j*2),.42*cos(b+.5)),e=V(p.x+.06*sin(b),p.y-.1,p.z);if((beat*3+j*5)%4)for(const [f,g] of [[a,mid],[mid,e]])beam(f,g,.011,0xbcd6ff,.85,over)}
      ground(teeth,0x7fa8ff,.8*lit,x,0,1.05,-.4*t)
    }
    for(let j=0;j<34;j++){const q=(1.5*t+j*.618)%1;shard(x+2.6*((j*.382)%1-.5),3.1*(1-q),-1.1+1.8*((j*.724)%1),-.01,-.075,0,.006,0xb8ccf0,.65*dark*unit(6-6*q),over)}
  },
  'Sunset Oath'(x,t){
    // The sun comes up behind him. Once the sword is home, the cut shows.
    const up=since(t,.3,2.1),y=.42+1.3*up,cut=.1*since(t,2.76,.45),lean=-.5,flash=once(t,2.68,.5),[u,v]=rear(x,1.3);
    sigil(disk,u,y,v,1.24,0xff5a1c,.25*up,0,over);
    for(const k of [0,1])sigil(half,u,y,v+.03,.98,k?0xf2551f:0xff7a35,.96*up,lean+k*PI,over).position
      .addScaledVector(tmp.set(cos(lean),sin(lean),0).applyQuaternion(camera.quaternion),k?-cut:cut);
    for(let j=0;j<22;j++){const b=j*TAU/22+.07*t,d=1.2+.05*sin(3*t+j),o=sigil(gem,u,y,v,1,j%2?0xffd27a:0xff8a3c,up,b-PI/2,over);
      o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),d);o.scale.set(.022,j%2?.16:.09,.01)}
    if(flash){
      const w=1-flash,o=sigil(gem,u,y,v+.08,1,0xffffff,w,lean-PI/2,over);o.scale.set(.035*w,2.9*unit(flash*7),.01);
      for(const k of [0,PI/2]){const q=sigil(gem,x+.24,1.02,.3,1,0xfff4d0,w,k+.3,over);q.scale.set(.03*w,.5*w,.02)}
    }
    drift(18,.12,t,x,(u,v,z,a,j,b)=>fx(leaf,[0xd8401c,0xf0762c,0xb52a1a,0xf3a13c][j%4],a,u,v,z,.06+.02*(j%3),over).rotation.set(b,.7*b,1.3*b))
  },
  'North Star'(x,t,palm){
    // Her bow draws a ring of frost, the light flies up, and the star stays.
    const ring1=since(t,.35,.2)*(1-since(t,1.3,.4)),fly=once(t,2.62,.4),lit=since(t,2.95,.4),y=2.5,p=palm(0),[u,v]=rear(x,.95);
    for(let j=0;j<3;j++)ground(crescent,j%2?0xe9fdff:0x5bebff,ring1,x,0,1.02-.16*j,-15*t+j*2.1,add,2.03+.05*j);
    if(fly)shard(x,2.05+.5*fly,-.8*fly,0,.45*sin(PI*fly),-.2*fly,.035,0xffffff,1,over);
    const pop=lit*(1+.7*once(t,2.95,.7)*(1-once(t,2.95,.7)));
    sigil(disk,u,y,v-.05,.75*pop,0x1f8fd0,.3*lit,0,over);sigil(frost,u,y,v,.52*pop,0xc9f8ff,lit,.12*t,over);
    for(let j=0;j<8;j++){const o=sigil(gem,u,y,v+.05,1,j%2?0x8deaff:0xffffff,lit,j*PI/8,over);o.scale.set(.016+.012*!(j%4),pop*[1.02,.3,.44,.3][j%4]*(1+.06*sin(4*t+j)),.01)}
    drift(24,.085,t,x,(u,v,z,a,j,b)=>j%3?fx(gem,0xf2feff,a,u,v,z,.014+.006*(j%2),over):sigil(frost,u,v,z,.05+.02*(j%2),0xdffaff,a,.4*b,over));
    ground(frost,0x8defff,.8*since(t,.2,1),x,0,.95,.1*t);ground(fine,0xd1fcff,since(t,.2,1),x,0,1.05);
    const hold=since(t,4.1,.6);sigil(frost,p.x,p.y+.2+.02*sin(2*t),p.z+.05,.12*hold,0xffffff,hold,t,over);sigil(gem,p.x,p.y+.2+.02*sin(2*t),p.z+.05,.03*hold,0x5bebff,hold,0,over)
  },
  'Violet Eclipse'(x,t){
    // The moon goes dark behind him.
    const moon=since(t,.1,.7),cover=since(t,.9,1.6),dark=since(t,2.3,.5),y=1.75,land=once(t,.93,.7),air=unit(t*6)*(1-since(t,.8,.25)),[u,v]=rear(x,1.4);
    sigil(disk,u,y,v-.05,1.28+.03*sin(2*t),0x9a45f0,.42*dark,0,over);sigil(teeth,u,y,v-.02,1.3,0xd9a6ff,dark,.09*t);
    sigil(disk,u,y,v,.93,0xf3e6ff,moon,0,over);
    sigil(disk,u+1.4*(1-cover),y+.4*(1-cover),v+.05,.9,0x160820,.97*unit(3*cover-.5),0,over);
    for(let j=0;j<3;j++)sigil(crescent,x,1.05+1.05*sin(PI*unit(t/.95)),.1,.62+.13*j,j%2?0xf5deff:0xbd80ff,air,-14*t+j*2.1);
    if(land){
      const w=1-land,r=1-w*w*w;for(let j=0;j<2;j++)ground(j?fine:band,j?0xf5deff:0x8d3fe0,w,x,0,.3+(1.35-.4*j)*r,0,over,.03+.02*j);
      for(let j=0;j<9;j++){const b=j*TAU/9;fx(puff,j%2?0x4b2a66:0x6e4a8e,.6*w,x+(.4+.9*r)*sin(b),.08+.14*r,(.4+.9*r)*cos(b),.09+.06*r,over).rotation.set(b,land*2,j)}
    }
    drift(16,-.13,t,x,(u,v,z,a,j,b)=>{const o=fx(gem,j%3?0xb06aff:0xf5deff,a,u,v,z,1,over);o.scale.set(.016,.04,.016);o.rotation.z=.4*sin(b)});
    ground(teeth,0xbd80ff,.7*dark,x,0,1.02,-.12*t)
  },
  Coronation(x,t){
    // One light, one carpet, one queen
    const lit=since(t,.9,.8),crowned=since(t,2.25,.35),ping=once(t,2.25,.8),y=1.72,[u,v]=rear(x,.95);
    ground(disk,0x8a1538,.85*lit,x,0,1.06,0,over);ground(band,0xf0b840,lit,x,0,1.1,0,over,.03);ground(teeth,0xffe39a,lit,x,0,.92,.08*t,over,.034);
    spotlight(x,-.05,0,0xffdf8a,.2*lit,1.1);
    for(let j=0;j<20;j++){const b=j*TAU/20+.05*t,o=sigil(gem,u,y,v,1,j%2?0xfff0b0:0xffab1f,crowned,b-PI/2,over);
      o.position.addScaledVector(tmp.set(cos(b),sin(b),0).applyQuaternion(camera.quaternion),.6+.18*crowned);o.scale.set(.034,j%2?.3:.16,.01)}
    sigil(ring,u,y,v,.46,0xffc93a,crowned,0,over);
    if(ping){const w=1-ping,r=1-w*w*w;sigil(ring,x,y+.1,-.3,1.5*r,0xfff0b8,w);for(let j=0;j<16;j++){const b=j*TAU/16;shard(x+1.1*r*sin(b),y+.15+1.1*r*cos(b)-.3*ping*ping,.1,.07*sin(b),.07*cos(b),0,.026,j%2?0xffffff:0xffcf4a,w,over)}}
    drift(26,.11,t,x,(u,v,z,a,j,b)=>{const o=fx(gem,[0xff5f86,0xffb3c6,0xd92c56,0xffd86a][j%4],a*lit,u,v,z,1,over);o.scale.set(.05,.032,.007);o.rotation.set(b,.8*b,b)})
  },
  Encore(x,t){
    // 120 beats a minute. After the drop the floor joins in.
    const beat=2*t,n=Math.floor(beat),hit=(1-beat%1)**2,on=since(t,1.86,.12),drop=once(t,1.88,1),colors=[0xffcf3a,0xff5c8a,0x3ecbff,0x8f6bff];
    for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)ground(tile,colors[(i*3+j*5+n+40)%4],on*(.3+.6*hit*((i+j+n)%2?1:.35)),x+.47*i,.47*j,.45,0,over);
    for(let i=-6;i<=6;i++){const h=.12+(1.05-.08*abs(i))*abs(sin(i*2.4+n*1.7))*(.35+.65*hit),o=fx(tile,i%2?0xfff0b0:0xffc02c,.95*since(t,.05,.3),x+.18*i,.02+h,-1.1,1,over);o.scale.set(.13,2*h,1)}
    for(let k=0;k<4;k++)spotlight(x+(k-1.5)*.55,-.9,.34*sin(1.9*t+k*1.6),colors[k],.4*on,.55);
    for(const at of [.25,.5,.75,1]){const s=once(t,at+.02,.45);if(s)ground(ring,0xffe08a,1-s,x,0,.25+1.1*s,0,over)}
    const w=1-drop,r=1-w*w*w;
    if(drop){
      for(let j=0;j<3;j++){const v=unit(r*1.25-j*.16);if(v>0)ground(j?ring:band,j%2?0xffffff:0xffcf3a,w,x,0,2.7*v,0,over,.04+.02*j)}
      ground(faults,0x2a1c06,w,x,0,1.5,0,over,.05);
      for(let j=0;j<22;j++){const b=j*TAU/22,d=.6+1.9*r,h=.3*w*abs(sin(j*2.4+4));shard(x+d*sin(b),h,d*cos(b),0,h,0,.04*w,j%3?0xffcf3a:0xff6a3a,w,over)}
    }
    drift(20,.2,t,x,(u,v,z,a,j,b)=>{const o=fx(tile,colors[j%4],a*on,u,v,z,1,over);o.scale.set(.05,.03,1);o.rotation.set(2*b,b,b)})
  },
  'Last Move'(x,t,palm){
    // Three thoughts, all of them right. Then the last piece, and the king falls.
    const down=since(t,3,.28),p=palm(0),board=(i,j)=>since(t,.05+.09*Math.hypot(i,j),.35);
    for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)ground(tile,(i+j)%2?0xeef6d6:0x4b8a3c,.94*board(i,j),x+.46*i,.46*j+.2,.46*board(i,j),0,over);
    for(let k=0;k<3;k++){
      const s=since(t,1.55+.32*k,.22),pop=s*(1+.5*once(t,1.55+.32*k,.4)*(1-once(t,1.55+.32*k,.4))),u=x+.78+.05*k,v=2.02-.36*k;
      sigil(disk,u,v,.1,.155*pop,0x2f7d2a,s,0,over);sigil(fine,u,v,.11,.17*pop,0xd8ff9a,s,0,over);sigil(tick,u,v,.12,.095*pop,0xffffff,s,0,over)
    }
    const carry=since(t,2.35,.25),fall=unit((t-3.2)/.42)**2,rock=t>3.62?.12*Math.exp(-6*(t-3.62))*sin(22*(t-3.62)):0;
    const queen=fx(pieces[0],0xffffff,1,x+(p.x-x)*(1-down),max(.03,(p.y-.46)*(1-down)),p.z+(.66-p.z)*down,1.35*carry,over);
    const king=fx(pieces[1],0xffffff,1,x+.5,.03,.62,1.35*since(t,.5,.4),over);king.rotation.z=-1.36*fall+rock;
    for(const o of [queen,king])o.material.vertexColors=o.material.depthWrite=true;
    const ping=once(t,3.24,.7);if(ping){ground(ring,0xd8ff9a,1-ping,x,.66,.2+.9*ping,0,over,.05);ground(fine,0xffffff,1-ping,x,.66,.1+.7*ping,0,over,.05)}
    drift(14,.1,t,x,(u,v,z,a,j,b)=>fx(leaf,j%2?0x9de07c:0x4f9a3c,a,u,v,z,.05,over).rotation.set(b,.7*b,b))
  },
  Beacon(x,t,palm){
    // One spark thrown high, then a fire to come home to
    const p=palm(0),g=since(t,.25,.9),fly=once(t,1.3,.5),home=since(t,2.3,.6);
    if(t<1.32)flame(p.x,p.y+.05,p.z+.03,.1+.34*g,g);
    if(fly)for(let j=0;j<7;j++){const s=fly-.05*j;if(s>0)flame(x+.35-.15*s,1.95+.65*s,-.2-.5*s,.22-.025*j,1-.13*j,j)}
    const palette=[[0xff4a22,0xff9a2e,0xffd873],[0x35c8ff,0xffffff,0x7fe0ff],[0xffd23d,0xfff6d8,0xff8a2e],[0x8fe36a,0xf2ffd8,0x4fd6b8]],show=(t-1.78)/1.35;
    for(let k=0;k<2;k++){
      // Two are in the air at any time: one that opens while the one before it burns out.
      const n=Math.floor(show)-k,s=(show-n)/1.6;if(n<0||s>=1)continue;
      firework(x+(n?.75*sin(n*2.4):.2),2.52+(n?.22*sin(n*1.7):.08),-1.1,s,palette[n%4])
    }
    const next=show-Math.floor(show);
    if(show>.4&&next>.55){const n=Math.floor(show)+1,s=(next-.55)/.45;for(let j=0;j<4;j++)shard(x+.75*sin(n*2.4)*s,.5+(2+.22*sin(n*1.7))*s-.09*j,-1.1,0,.06,0,.02-.003*j,0xffd9a0,.9-.2*j,over)}
    if(home){
      const o=fx(hearth,0xffffff,1,x-.95,0,.35,.75*home,over);o.material.vertexColors=o.material.depthWrite=true;
      flames(x-.95,.35,.14,7,.6*home,.08);ground(disk,0xff8a36,.3*home,x-.95,.35,1.2,0,add,.03);
      for(let j=0;j<8;j++){const m=(t*.7+j*.29)%1;shard(x-.95+.14*sin(j*2.4+m*3),.4+1.5*m,.35+.1*cos(j*2),0,.03,0,.013,j%2?0xffc65a:0xff7a2a,home*(1-m),over)}
    }
  },
  'High Tide'(x,t){
    // He strikes the deck, and the sea stands up beside him.
    const whirl=since(t,.4,.2)*(1-since(t,1.3,.3)),hit=once(t,1.68,.95),up=since(t,1.72,.75),calm=since(t,1.7,.6);
    for(let j=0;j<3;j++)ground(crescent,j%2?0xffffff:0x59bcf2,whirl,x,0,1.05-.17*j,-15*t+j*2.1,over,2.02+.05*j);
    ground(disk,0x2a86c8,.5*calm,x,0,1.75*calm,0,over);
    for(let j=0;j<3;j++){const s=(.35*t+j/3)%1;ground(j%2?fine:ring,0xd9f2ff,calm*(1-s),x,0,.3+1.45*s,0,over,.03+.004*j)}
    if(up){
      const over=once(t,1.72,1.1),[u,v]=rear(x,1.25+.05*sin(1.1*t)),o=breaker(u,v,-u+x,-v,up);
      o.scale.set(.86,up*(1.86+.04*sin(1.5*t)+1.1*over*(1-over)),.9)
    }
    if(hit){
      const w=1-hit,r=1-w*w*w;for(let j=0;j<2;j++){const o=fx(splash,0xffffff,w*1.4,x,.02,.35,1,over);o.material.vertexColors=true;o.scale.set((.4+.75*r)*(1-.3*j),1.15*(1-.25*j)*sin(PI*unit(hit*1.1)),(.4+.75*r)*(1-.3*j));o.rotation.y=j+.4}
      ground(band,0xffffff,w,x,.35,2.1*r,0,over,.05)
    }
    if(calm)drift(18,.34,t,x,(u,v,z,a,j)=>{const o=fx(gem,j%2?0xe8f7ff:0x7cc9f5,a*calm,u,v,z,1,over);o.scale.set(.014,.034,.014)})
  },
  'Slow Clap'(x,t,palm,mouth){
    // Each clap pops, slowly. Then nobody is awake to hear the rest.
    const l=palm(0),r=palm(1),mx=(l.x+r.x)/2,my=(l.y+r.y)/2,mz=(l.z+r.z)/2,m=mouth(),yawn=since(t,.35,.3)*(1-since(t,1,.25));
    for(let j=0;j<3;j++)sigil(ring,m.x,m.y,m.z+.03,.1+.09*((1.6*t+j/3)%1),0xf2f8c8,yawn*(1-(1.6*t+j/3)%1),0,over);
    for(const at of [1.6,2.2,2.8]){
      const s=once(t,at-.03,.55),w=1-s;if(!s)continue;
      sigil(star,mx,my,mz+.1,.12+.3*s,0xfff0b8,w,.4*s,over);ground(ring,0xb5c94a,w,x,0,.3+.95*s,0,over);
      for(let j=0;j<8;j++){const b=j*TAU/8+at,d=.18+.42*s;shard(mx+d*cos(b),my+d*sin(b),mz+.1,.06*w*cos(b),.06*w*sin(b),0,.018,j%2?0xffffff:0xe0f07a,w,over)}
    }
    if(t>5.6){
      const u=5.4+(t-5.4)%4,sleep=u<8.28?1:0;
      for(let j=0;j<4;j++){const s=(u-5.7-.62*j)/1.5;if(sleep&&s>0&&s<1)sigil(zed,m.x+.16+.42*s+.05*sin(6*s),m.y+.26+.72*s,.15,.06+.1*s,j%2?0xe0f07a:0xffffff,sin(PI*s),.25*sin(5*s),over)}
      const blow=sleep*(.35+.65*abs(sin(1.35*(u-5.4))))*since(u,5.6,1.4);
      if(blow>.05){sigil(disk,m.x+.03,m.y+.05,m.z+.1*blow,.1*blow,0xbfe6ff,.55,0,over);sigil(ring,m.x+.03,m.y+.05,m.z+.1*blow+.01,.1*blow,0xffffff,.9,0,over)}
      const wake=once(u,8.28,.5);if(wake)for(let j=0;j<7;j++){const b=j*TAU/7;shard(m.x+(.3+.25*wake)*cos(b),m.y+.12+(.3+.25*wake)*sin(b),m.z-.1,.07*cos(b),.07*sin(b),0,.02,0xffe07a,1-wake,over)}
    }
    ground(teeth,0xb5c94a,.8*since(t,.2,.6),x,0,1,.05*t)
  },
  'Clean Hands'(x,t,palm){
    // The green hills above the Black Sea rise behind him. Dust first, then the dance.
    const up=since(t,.7,1.8),off=once(t,1.25,1.1),dance=since(t,4.4,.5);
    for(const [j,[dx,back,r,color]] of [[-.95,1.75,1.25,0x1d5a3a],[1.05,1.65,1.4,0x24704a],[.05,1.5,1.12,0x3a9a5c]].entries()){
      const [u,v]=rear(x+dx,back);sigil(half,u,-.15-r*(1-since(t,.7+.25*j,1.2)),v,r,color,.95*up,0,over)
    }
    if(off)for(const i of [0,1]){const p=palm(i);for(let j=0;j<6;j++){const b=j*2.4+i,k=(off*3+j/6)%1;fx(puff,0xe6d9c4,.5*(1-k)*unit(4-4*off),p.x+.3*k*sin(b),p.y-.4*k*k+.08*k,p.z+.12+.16*k*cos(b),.03+.07*k,over)}}
    ground(ring,tint[10],up,x,0,1.02);ground(fine,flair[10],up,x,0,1.18);
    // Three quick stamps, one long one, and the tune of the kemençe
    if(dance)for(const beat of [0,.25,.5,1]){const s=((t-4.6-beat)%1.5+1.5)%1.5/.45;if(s<1)ground(band,beat===1?flair[10]:tint[10],dance*(1-s),x,0,.3+1.25*s,0,over,.03)}
    if(dance)drift(12,-.16,t,x,(u,v,z,a,j,b)=>sigil(note,u,v+.3,z,.1+.03*(j%3),j%2?0xff7a92:0x8cc4ff,a*dance,.3*sin(b),over));
    drift(16,.1,t,x,(u,v,z,a,j,b)=>fx(leaf,[0x3fa45a,0x6fc46a,0x2c7d48][j%3],a*up,u,v,z,.05+.02*(j%3),over).rotation.set(b,.7*b,1.3*b))
  },
  'Curtain Call'(x,t){
    // A band of one, with the lights of a stadium
    const on=since(t,.1,.4),colors=[0x4fd6b8,0xff6fae,0xffd86a];
    for(let k=0;k<3;k++)spotlight(x+(k-1)*.62,-.7,.3*sin(1.3*t+k*2.1),colors[k],.42*on,.62);
    ground(disk,0xd4fff4,.22*on,x,0,1.05,0,over);ground(ring,0x4fd6b8,on,x,0,1.08,0,over);
    for(let j=0;j<9;j++){const b=(j-4)*.24;sigil(disk,x+1.2*sin(b),.06,1.15*cos(b)-.1,.05,j%2?0xffd86a:0xd4fff4,on*(.55+.45*sin(4*PI*t+j*2)),0,over)}
    for(const at of [.5,1,3.5]){const s=once(t,at,.6),w=1-s;if(s)for(let j=0;j<2;j++)sigil(j?fine:ring,x,1.12,.35,.2+(1.1-.3*j)*s,j?0xffffff:0x4fd6b8,w,0,over)}
    const jet=since(t,1.96,.08)*(1-since(t,3.3,.5));
    if(jet)for(const k of [-1,1])for(let j=0;j<16;j++){
      const s=(2.1*t+j/16)%1,b=j*2.4;shard(x+k*1.05+.24*s*sin(b),.05+2.5*s*(1.5-.75*s)*jet,-.5+.2*s*cos(b),.02*sin(b),.1*(1-s)+.02,0,.022*(1-s)+.006,[0xffffff,0xffe39a,0xffb040][j%3],jet*(1-s),over)
    }
    drift(18,-.17,t,x,(u,v,z,a,j,b)=>sigil(note,u,v,z,.075+.025*(j%3),[0x4fd6b8,0xffffff,0xff8fc0,0xffe07a][j%4],a,.3*sin(b),over))
  }
 };
 function victoryEffects(q,f,t){
   ground(fine,tint[q.hero],.7*since(t,0,.3),q.x,0,1.14,0,over);
   (honours[(q.party||f.celebration).name]||honours.Party)(q.x,t,i=>f.root.getObjectByName(i?'Right hand':'Left hand').getWorldPosition(V()),
     ()=>f.root.getObjectByName('Head').localToWorld(V(.01,.06,-.21)))
 }
 function resize(size){
    const w=size||canvas.clientWidth||globalThis.innerWidth||canvas.width||960;
    const h=size||canvas.clientHeight||globalThis.innerHeight||canvas.height||540;
    if(width!==w||height!==h){
      width=w;height=h;renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=width<height?68:57;camera.updateProjectionMatrix();
    }
 }
 function panorama(index,time,turn){
    env.select(index);resize();clearFX();
    camera.fov=43;camera.updateProjectionMatrix();
    camera.position.set(0,2.25,0);camera.lookAt(32*sin(turn),4.7,-32*cos(turn));
    env.render(time,0,camera);renderer.render(scene,camera)
 }
 let curtain=false;
 // What the poses need to know about a blow: when this fighter was last hit, and whether their own strike has connected.
 // Read from the events, so a paused replay shows the same picture and guests see what the host sees.
 function blows(q,events){
   const last=events?.findLast(e=>e.i===q.i&&(e.type==='cut'||e.type==='hit'||e.type==='block')&&e.at<=clock);
   const own=q.action==='swing'&&events?.findLast(e=>e.i===q.i&&e.type==='trace'&&e.at<=clock&&e.at>=clock-(q.elapsed||0)-1e-6);
   return {struck:last&&clock-last.at<.8?{at:last.at,heavy:last.heavy,arrow:last.type==='hit',blocked:last.type==='block',attackYaw:last.attackYaw}:null,
     landed:own&&['hit','heavy','block'].includes(own.outcome)?own.outcome:''}
 }
 function draw(state,me,dt,reset,exhibit,index=0){
    env.select(index);resize(exhibit?.size);
    // Panoramas and introductions bring their own lens.
    const lens=exhibit?.fov||(width<height?68:57);
    if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
    clearFX();
    const players=state.players,team=players.length===4;
    const watching=team&&!players[me].hp&&players[me^1].hp>0?me^1:me;
    const p=players[watching]||players[0],o=players[p.target??1-me]||p;
    dt=max(0,min(.2,dt||0));clock=state.t??clock+dt;
    const celebrating=Number.isFinite(state.celebration);
    const restart=reset||clock<lastT-.13||curtain!==celebrating;
    curtain=celebrating;
    // Orbiting a paused preview must preserve the exact pose from live playback.
    const cameraOnly=exhibit&&!restart&&dt===0&&clock===lastT;
    if(restart){
      camAngle=p?.yaw||0;kick.age=1;kick.amount=0;particles.length=impacts.length=0;
      for(const f of models)f.path.length=0;
    }
    lastT=clock;
    for(const q of players)if(q){owner[q.i]=which(q);seats[q.i]=q}
    // Advance old effects before consuming a new event. A 180ms frame
    // must not discard its own contact animation before it can be seen.
    advanceContacts(restart?0:dt);
    if(celebrating)pending.length=0;
    if(restart&&exhibit&&state.fx?.length){
      for(const event of state.fx){
        const elapsed=clock-event.at;
        if(elapsed>=0&&elapsed<.7)emit(event,elapsed,state.fx);
      }
    }else for(const event of pending){
      const age=Number.isFinite(event.at)?max(0,clock-event.at):0;
      emit(event,min(age,.045),state.fx?.length?state.fx:pending);
    }
    pending.length=0;
    if(celebrating&&!exhibit?.target){
      // Low and close at first, then back to the full picture and a slow swing around the winners. aside is the part of the
      // screen that the results leave free: its middle, from -1 to 1, and its size.
      const t=state.celebration,back=eased(t/1.6),[ax,ay,aw,ah]=state.aside||[0,0,1,1],tall=Math.tan(camera.fov*PI/360);
      const star=players.find(q=>!q.hidden).hero,side=star%2?1:-1,from=team?.3:.8,jump=play((players.find(q=>!q.hidden).party||models[star].celebration).win,t/10,new Float64Array(channels))[channel.hop];
      const angle=(exhibit?.turn||0)+side*(from*(1-back)+back*.2*cos(.42*max(0,t-1.6)));
      const distance=(.74+.26*back)*max((team?3.6:ah<1?2.95:3.3)/ah,(team?4.8:2.35)/(camera.aspect*aw))/(2*tall),y=1.28-.2*(1-back)+.6*jump;
      camera.position.set(sin(angle)*distance,y+distance*(.1*back-.13*(1-back)),cos(angle)*distance);camera.lookAt(0,y,0);
      camera.rotateX(-Math.atan(ay*tall));camera.translateX(-ax*distance*tall*camera.aspect);
    }else if(exhibit){
      const {angle,distance,height:y,target}=exhibit;
      camera.position.set(target.x+sin(angle)*distance,y,target.z+cos(angle)*distance);
      camera.lookAt(target.x,target.y,target.z);
    }else{
      const d=Math.hypot(p.x-o.x,p.z-o.z),close=unit((7-d)/5);
      camAngle+=short(camAngle,p.yaw)*(1-Math.exp(-dt*16));
      // Change the shoulder angle at sword range without changing zoom. The
      // opening, hit response and victory use the same radius as live combat.
      const aim=close*close*(3-2*close);
      orbit=restart?aim:orbit+(aim-orbit)*(1-Math.exp(-dt*13));
      const narrow=unit(camera.aspect),side=.55+.45*narrow;
      const back=(team?5.1:3.8)+(1-narrow)*2.6;
      const radius=Math.hypot(back,1.2*side);
      const recoil=kick.age<.135?kick.amount*Math.exp(-21*kick.age)*cos(44*kick.age):0;
      const angle=camAngle+Math.atan2((1.2+3.03*orbit)*side,back-2.95*orbit)
         +cos(kick.yaw-camAngle)*recoil/radius;
      camera.position.set(p.x+sin(angle)*radius,(team?3.55:2.8)+p.y*.54,p.z+cos(angle)*radius);
      const center=orbit*.48;
      const look=V(o.x+(p.x-o.x)*center,1.05+o.y*.5-(1-close)*min(1.9,d*.12)+p.y*.28,o.z+(p.z-o.z)*center);
      camera.lookAt(look);
    }
    camera.updateMatrixWorld();
    follow((p.x+o.x)/2,(p.z+o.z)/2,2+min(8,Math.hypot(p.x-o.x,p.z-o.z)/2),dt);
    for(const q of players){
       if(!q||q.hidden)continue;
       const hero=which(q),f=modelOf(q);
       f.root.visible=f.shadow.visible=true;
       f.root.position.set(q.x,q.y,q.z);f.root.rotation.y=facing(q);
       f.shadow.position.set(q.x,.014,q.z);f.shadow.rotation.z=facing(q);f.shadow.material.opacity=unit(.95-q.y*.31)*(cast?.visible?.5:1);
       // From a few steps away half the hairs look the same and cost half as much.
       if(f.hairs){
         const all=f.hairs.geometry.index.count,close=camera.position.distanceTo(f.root.position)<2.9;
         f.hairs.geometry.setDrawRange(0,close?all:all*.55|0);f.hairs.castShadow=close
       }
       const goal=celebrating?0:composure(state,q),step=dt*(state.stage==='fight'?5:.86);
       f.composure=restart?goal:f.composure+max(-step,min(step,goal-f.composure));
       const gaze=short(q.yaw+PI,Math.atan2(camera.position.x-q.x,camera.position.z-q.z));
       const cheer=!celebrating&&state.stage==='result'&&state.winner===(team?q.i>>1:q.i)&&state.count<2.4?2.4-state.count:undefined;
       if(!cameraOnly)f.pose({...q,...blows(q,state.fx),gaze,cheer,salute:celebrating?state.celebration:undefined},clock,restart?0:dt*knockoutPace(state),f.composure);
       if(celebrating){victoryEffects(q,f,state.celebration);continue}
       if(f.cue.dust){
         const down=q.action==='dead'?.4:0;
         dust(q.x+down*sin(q.yaw),q.z+down*cos(q.yaw),7,f.cue.dust);f.cue.dust=0
       }
       if(team&&q.hp&&state.stage==='fight'){
         ground(ring,q.i<2?0x5acaff:0xff6551,.85,q.x,q.z,.62);
         if(q.i===p.target)ground(teeth,0xffdf86,.9,q.x,q.z,.81,clock*.75)
       }
       if(f===twin&&state.stage==='fight')ground(ring,0xff6551,.85,q.x,q.z,.62);
       // Where your own shot will go when you aim by hand, with a mark as far away as the rival.
       // It shows through your fighter, who stands in the way of a shot to the left. The rival has to read it from the body.
       if(q.i===me&&q.action==='draw'&&q.attackYaw!=null){
         const yaw=facing(q),s=sin(yaw),c=cos(yaw),along=q.x*s+q.z*c,far=along+Math.sqrt(max(0,along*along+13.5*13.5-q.x*q.x-q.z*q.z)),d=Math.hypot(o.x-q.x,o.z-q.z);
         const show=(geo,color,a,at)=>{const m=ground(geo,color,a,q.x-at*s,q.z-at*c,1,yaw,over);m.material.depthTest=false;m.renderOrder=5;return m};
         for(const [w,color,a] of [[.2,tint[hero],.3],[.06,0xfff3db,.5+.3*unit(q.charge)]])show(lane,color,a,.8).scale.set(w,max(.1,far-.8),1);
         show(landing,0xfff3db,.5+.4*unit(q.charge),min(d,far)).scale.setScalar(.58)
       }
       if(q.action==='skill'&&q.build?.skills[q.skill]===5&&!reduceMotion?.matches)
         ground(teeth,light[hero],.62,q.x,q.z,.93+.11*sin(10*clock),-clock*2);
       poseFX(q,f,hero);
    }
    for(const q of state.traps||[])trap(q);
    for(let i=0;i<(state.arrows?.length||0);i++){
      const b=state.arrows[i],hero=owner[b.i]??1,a=arrows[i]||addArrow();
      a.visible=true;a.position.set(b.x,b.y,b.z);
      a.quaternion.setFromUnitVectors(up,tmp.set(b.vx,b.vy,b.vz).normalize());
      a.tip.material.color.setHex(light[hero]);a.feather.material.color.setHex(tint[hero]);
      a.trail.material.color.setHex(tint[hero]);a.trail.material.opacity=.62+.14*cos(i*5+clock*21);
      a.trail.scale.setScalar(b.frost?1.8:1);
      if(b.fire||b.frost&&roster[hero].finisher==='Signal Flare'){
        // Flames stream back from the head of the arrow.
        const way=tmp.set(-b.vx,-b.vy,-b.vz).normalize().clone();
        for(let j=0;j<8;j++){const n=j>>1,o=fx(j%2?ember:tongue,0xffffff,.95,b.x+way.x*.17*n,b.y+way.y*.17*n,b.z+way.z*.17*n,1,over),k=(b.frost?1.7:1)*(1-.17*n)*(j%2?.6:1);o.material.vertexColors=true;o.quaternion.setFromUnitVectors(up,way);o.rotateY(clock*14+n);o.scale.set(.24*k,(.5+.1*sin(clock*37+n))*k,.24*k)}
        if(b.frost){sigil(disk,b.x,b.y,b.z,.2,0xffffff,1,0,over);sigil(teeth,b.x,b.y,b.z,.62,0xffb050,.9,clock*9)}
      }else if(b.frost&&shows[roster[hero].finisher]){
        sigil(star,b.x,b.y,b.z,.34,0xffd86a,.95,clock*11);sigil(teeth,b.x,b.y,b.z,.55,0xfff0b8,.9,-clock*7);
        shard(b.x-b.vx*.02,b.y,b.z-b.vz*.02,b.vx*.03,b.vy*.03,b.vz*.03,.09,0xffc24a,.9)
      }else if(b.frost){
        paint=flair[hero];sigil(frost,b.x,b.y,b.z,.51,0x8dfaff,.93,clock*9);
        shard(b.x,b.y,b.z,b.vx*.021,b.vy*.021,b.vz*.021,.115,0xcdffff,.88);paint=0;
      }
    }
    contacts();
    env.render(reduceMotion?.matches?0:clock,dt,camera);renderer.render(scene,camera);
 }
 function place(el,x,y,z){
   const pos=tmp.set(x,y,z).project(camera);el.style.left=((pos.x+1)*width/2)+'px';el.style.top=((1-pos.y)*height/2)+'px';
   return pos.z>=-1&&pos.z<=1&&abs(pos.x)<.98&&abs(pos.y)<.99;
 }
 // A soft light in the dark behind a picture, drawn as vertex colors so it also works on the CPU
 function halo(color,size,dark=0x0c1722){
   const g=new T.PlaneGeometry(size,size,26,26),p=g.attributes.position,rgb=[],far=new T.Color(dark),near=new T.Color(color),c=new T.Color();
   for(let j=0;j<p.count;j++){const u=2*p.getX(j)/size+.17,v=2*p.getY(j)/size-.08;c.copy(far).lerp(near,Math.exp(-2.6*(u*u+v*v)));rgb.push(c.r,c.g,c.b)}
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}))
 }
 // The picker crops these squares to wide cards. Keep each face in the
 // middle 55%, with consistent light independent of the selected arena.
 // One fighter alone is for a card: down to the belt, in front of their own color.
 function portraits(size=240,only=-1,card=only>=0){
   clearFX();renderer.setSize(size,size,false);camera.aspect=1;camera.fov=25;camera.updateProjectionMatrix();
   const studio=new T.Scene(),key=new T.DirectionalLight(0xffe2cd,2.15),rim=new T.DirectionalLight(0xc5e4ff,1.7);
   key.position.set(2,4,-6);rim.position.set(-4,3,4);
   studio.add(key,rim,new T.HemisphereLight(0xfff7ed,0xb3cae2,1.5));
   if(!soft){key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.006;key.shadow.bias=-.0005;key.shadow.radius=3;studio.add(key.target)}
   const backdrop=halo(card?new T.Color(tones[only]).multiplyScalar(.42):0x456071,2);
   studio.add(backdrop);
   const shots=(only>=0?[only]:[...models.keys()]).map(hero=>{
     const f=models[hero];
     studio.add(f.root);f.hairs?.geometry.setDrawRange(0,Infinity);
     f.root.visible=true;f.root.position.set(0,0,0);f.root.rotation.y=0;
     f.pose({hero,action:'idle',x:0,y:0,z:0,yaw:0,phase:0,gaze:-.3},0,0,hero>2&&roster[hero].style!==2?1:0);f.root.updateMatrixWorld(true);
     const at=f.root.getObjectByName('Head').getWorldPosition(V()).add(V(0,roster[hero].portrait[0],0)),r=roster[hero].portrait[1];
     if(!soft){key.target.position.copy(at);key.position.set(2,3,-6).add(at);const c=key.shadow.camera;c.left=c.bottom=-.75;c.right=c.top=.75;c.near=1;c.far=14;c.updateProjectionMatrix()}
     const far=card?1.42*r:r;if(card)at.y-=.2;
     camera.position.set(at.x+.46*far,at.y+(hero?.05:-.2)*(card?.5:1)*far,at.z-.89*far); // look up under Kaien's hat
     camera.lookAt(at);camera.updateMatrixWorld();
     backdrop.position.set(0,0,-4).applyMatrix4(camera.matrixWorld);backdrop.quaternion.copy(camera.quaternion);
     renderer.render(studio,camera);
     f.root.visible=false;scene.add(f.root);return canvas.toDataURL('image/jpeg',.9)
   });
   backdrop.geometry.dispose();backdrop.material.dispose();key.dispose();
   width=height=0;return shots
 }
 // One thing from the market on its own, for the shelf, before a glow in its color. Armor hangs on whoever is shopping, a
 // celebration is shown by them in the forge.
 function picture(item,hero,color,size=208){
   if(item.slot==='victory'){
     const g=victoryFrame({players:[{hero,i:0},{hero:+!hero,i:1}],winner:0,score:[2,0]},item.at);g.players[0].party=item;draw(g,0,0,true,{size},'forge');
     lastT=-1;return canvas.toDataURL('image/jpeg',.88)
   }
   clearFX();renderer.setSize(size,size,false);camera.aspect=1;camera.fov=24;camera.updateProjectionMatrix();
   const studio=new T.Scene(),key=new T.DirectionalLight(0xffe9d6,2.4),rim=new T.DirectionalLight(new T.Color(color).lerp(new T.Color(0xffffff),.55),1.7),thing=new T.Group(),tools=workshop(livingMaterial(soft),soft);
   key.position.set(-2,4,-5);rim.position.set(3,2.5,3);studio.add(key,rim,new T.HemisphereLight(0xfff7ed,0x8d9cb8,1.45),thing);
   // From the front and a little above. Weapons lie across with their flat side to the camera, the back shows its back.
   const way=V(-.42,.28,-1);let near=1;
   if(item.slot==='outfit'){
     const on=()=>{const g=new T.Group();thing.add(g);return g},[chest,skirt]=[on(),on()],arms=[on(),on()],fores=arms.map(a=>{const g=new T.Group();g.position.y=-.343;g.rotation.x=.3;a.add(g);return g});
     const person=createPerson(whoseMoves(hero),livingMaterial(soft),soft,null,item);person.torso(chest);person.skirt(skirt);arms.forEach((a,i)=>{const d=i?1:-1;person.limb(a,fores[i],new T.Group(),d);a.position.set(d*.243,.552,0);a.rotation.z=d*.2});
     item.build?.(tools,{chest,skirt,arms,fores});way.set(-.38,.1,-1);near=.9
   }else if(item.cape){
     const g=new T.PlaneGeometry(.62,1,16,8),p=g.attributes.position,rgb=[],c=new T.Color();
     for(let i=0;i<p.count;i++){const [o,from,to,deep]=item.cape[i%17],v=.5-p.getY(i);p.setXYZ(i,o*(.2+.17*v),p.getY(i),3*deep*(.4+v));c.setHex(from).lerp(new T.Color(to),v);rgb.push(c.r,c.g,c.b)}
     g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));thing.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));way.set(.3,.1,1)
   }else{
     const move=item.build(tools,thing);if(item.slot==='weapon'){thing.rotation.x=-.8;way.set(1,.12,-.6)}else if(item.slot==='back')way.set(.35,.2,1);
     thing.updateMatrixWorld(true);if(typeof move==='function')move(.4)
   }
   thing.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(thing),middle=box.getCenter(V()),span=box.getSize(V()),shaft=item.slot==='weapon'&&item.trail[0]>.55;
   let wide=near*(item.slot==='weapon'?1.08*max(span.y,span.z):max(span.length()*.86,1.12*span.y));
   if(shaft){middle.add(V(0,.23*span.y,-.23*span.z));wide*=.62} // what matters sits at the end of a long shaft
   camera.position.copy(middle).addScaledVector(way.normalize(),wide/(2*Math.tan(camera.fov*PI/360)));camera.lookAt(middle);camera.updateMatrixWorld();
   const back=halo(new T.Color(color).multiplyScalar(.5),1.15*(wide+2*Math.tan(camera.fov*PI/360)*3),0x090b12);back.position.set(0,0,-3-camera.position.distanceTo(middle)).applyMatrix4(camera.matrixWorld);back.quaternion.copy(camera.quaternion);studio.add(back);
   renderer.render(studio,camera);const shot=canvas.toDataURL('image/jpeg',.88);
   studio.traverse(o=>{o.geometry?.dispose();if(o.material!==glowing.mat)o.material?.dispose()});
   width=height=0;lastT=-1;return shot
 }
 // Where a fighter's head is in the last picture, for a close-up.
 const headOf=hero=>models[hero].root.getObjectByName('Head').getWorldPosition(V());
 return {draw,headOf,collision,place,portraits,picture,dress,soft,panorama,double,model:(hero,i)=>modelOf({hero,i})};
}
;
