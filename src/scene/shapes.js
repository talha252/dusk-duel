// The shapes that effects are made of, and the brushes that put them into the picture for one frame.
function makeShapes(kit){
 const {PI,sin,cos,max,min,abs}=Math;
 const {T,V,scene,TAU,up,unit,now}=kit;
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
     o.rotation.set(.13*sin(now()*7+j*2.3),now()*1.3+j*1.9,.13*cos(now()*6+j*3.1));o.scale.set(.46*h*k+.02,h*k*(g===ember?1.12:1),.46*h*k+.02)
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
 const flair=roster.map(r=>r.flair);const brush={paint:0};
 function repaint(c){
   const [r,g,b]=[c>>16,c>>8&255,c&255],v=max(r,g,b),keep=1-min(r,g,b)/(v||1);
   return [16,8,0].reduce((sum,k)=>sum+(Math.round(v*(1-keep+keep*(brush.paint>>k&255)/255))<<k),0)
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
   o.material.color.setHex(brush.paint?repaint(color):color);o.position.set(x,y,z);o.rotation.set(0,0,0,'XYZ');o.scale.setScalar(scale);
   return o;
 }
 function ground(geo,col,alpha,x,z,size,a=0,blend=add,y=.027){
   const m=fx(geo,col,alpha,x,y,z,size,blend);
   m.rotation.set(-PI/2,0,a);
   return m;
 }
 return {pools,add,over,gem,puff,ring,fine,lane,landing,disk,crescent,front,band,facet,pane,segment,geometry,frost,teeth,
   faults,swell,splash,tongue,ember,flame,hearth,line,note,star,tick,tiara,tile,zed,half,leaf,cone,pieces,bolts,stream,
   shield,edge,flair,fx,ground,brush}
}
