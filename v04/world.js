// The simulation owns all hit tests. This layer only interpolates and draws them.
function makeWorld(canvas){
 const T=THREE,V=(...v)=>new T.Vector3(...v),scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.06,300);
 const {PI,sin,cos,max,min,abs,random}=Math, TAU=2*PI, up=V(0,1,0), tmp=V();
 const unit=x=>min(1,max(0,x)), envelope=(t,inTime=.14,outTime=.20)=>unit(t/inTime)*unit((1-t)/outTime);
 const short=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
 const tint=[0xff893d,0x5bebff,0xbd80ff],light=[0xffe5a1,0xd1fcff,0xf5deff];
 const owner=[0,1],seats=[],which=q=>q.hero??q.i;
 // A committed strike can miss when its target sidesteps. Keep the camera
 // locked to the opponent while the weapon and its trails follow the strike.
 const facing=p=>p?.attackYaw??p?.yaw??0;
 let renderer,soft=false;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})||canvas.getContext('webgl',{alpha:false,antialias:true});
 if(gl){renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.55))}
 else {soft=true;renderer=makeSoftwareRenderer(canvas)}
 const env=buildArena(scene),models=[0,1,2].map(i=>createFighter(i)),arrows=[];
 let width=0,height=0,camAngle=0,orbit=0,shake=0,clock=0,lastT=-1;
 const shade=document.createElement('canvas');shade.width=shade.height=96;
 const c=shade.getContext('2d'),gr=c.createRadialGradient(48,48,0,48,48,47);
 gr.addColorStop(0,'rgba(15,10,17,.98)');gr.addColorStop(.45,'rgba(15,10,17,.72)');gr.addColorStop(1,'rgba(15,10,17,0)');
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 const sg=new T.PlaneGeometry(2.36,1.62),map=new T.CanvasTexture(shade);
 map.colorSpace=T.SRGBColorSpace;
 for(const f of models){
   f.shadow=new T.Mesh(sg,new T.MeshBasicMaterial({map,transparent:true,opacity:.95,depthWrite:false}));
   f.shadow.rotation.x=-PI/2;
   f.path=[];f.ribbons=[];
   scene.add(f.root,f.shadow);
 }
 // Geometry is shared between repeated effects. A mesh is checked out only
 // for the current frame, so a replay or roster swap cannot leave stale FX.
 const pools=[],byGeometry=new Map(),add=T.AdditiveBlending,over=T.NormalBlending;
 const gem=new T.OctahedronGeometry(1),puff=new T.IcosahedronGeometry(1,0);
 const ring=new T.RingGeometry(.966,1,64),fine=new T.RingGeometry(.987,1,72);
 const disk=new T.CircleGeometry(1,54),crescent=new T.RingGeometry(.944,1,24,1,0,2.01);
 const front=new T.CylinderGeometry(1,.79,1,64,1,true),band=new T.RingGeometry(.886,1,64);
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
   o.material.color.setHex(color);o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.setScalar(scale);
   return o;
 }
 function ground(geo,col,alpha,x,z,size,a=0,blend=add,y=.027){
   const m=fx(geo,col,alpha,x,y,z,size,blend);
   m.rotation.set(-PI/2,0,a);
   return m;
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
 const defenseTime={breaker:.47,perfect:.32,whiff:.3};
 const kinds=new Set(['hit','cut','block','break','parry','dash','reflect','snare','smoke','rush',...Object.keys(finishTime),...Object.keys(defenseTime)]);
 function collision(e){if(kinds.has(e.type))pending.push(e)}
 function emit(e,elapsed=0){
   const type=e.type;
   if(!kinds.has(type))return;
   // Deterministic bursts stay in place when a paused replay is scrubbed.
   let seed=(e.id||1)*7919+31;
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const hero=type==='ice'?1:(e.hero??owner[e.i]??0),fin=finishTime[type],smoke=type==='smoke',rush=type==='rush'||type==='dash';
   const snare=type==='snare',counter=type==='parry'||type==='reflect';
   const color=snare?0x7aeaff:smoke?0xad6aff:counter||rush||fin?tint[hero]:type==='block'?0x9ae8ff:0xff932f;
   const actor=seats[e.i],other=seats[1-e.i],yaw=e.attackYaw??facing(actor);
   if(defenseTime[type]){
     // Evasive moves have their own quieter visual language, without a
     // damage flash or a spray of hit sparks on the escaping player.
     if(impacts.length>=12)impacts.shift();
     impacts.push({type,x:e.x,y:e.y??1.1,z:e.z,i:e.i,yaw,age:elapsed,duration:defenseTime[type]});
     if(type==='breaker'&&elapsed<.08)shake=max(shake,.082);
     return;
   }
   const distance=other?Math.hypot(other.x-e.x,other.z-e.z):2.3;
   const reach=type==='solar'?min(2.55,distance*.74):type==='phantom'?min(2.43,distance*.83):type==='frost'?.68:0;
   const x=e.x-reach*sin(yaw),z=e.z-reach*cos(yaw),y=smoke||snare||rush||type==='solar'?.23:(e.y??1.15);
   if(!rush&&!smoke)shake=max(shake,fin?.12:counter?.046:.059);
   if(!rush&&!smoke){
     if(impacts.length>=12)impacts.shift();
     impacts.push({type,x,y,z,color,yaw,age:elapsed,duration:fin||(snare?.38:counter?.27:.175),flip:actor?.phase>.48?-1:1});
   }
   const count=fin?22:smoke?9:rush?7:counter||snare?15:11;
   for(let i=0;i<count;i++){
     if(particles.length>=84)particles.shift();
     const a=TAU*(i+random())/count,speed=fin?1+random()*5:smoke?.3+random()*1.95:snare?.7+random()*2:1.55+random()*4.7;
     const vy=smoke?.23+random()*1.91:type==='solar'?2.5+random()*7:snare?2+random()*5:(random()-.18)*(rush?3.21:6.63);
     const c=smoke?(i%2?0x403354:0x716195):i%4===0?0xfff9ee:i%4===1?light[hero]:color;
     const v=V(sin(a)*speed,vy,cos(a)*speed),g=smoke?.86:16;
     particles.push({x:x+v.x*elapsed,y:y+vy*elapsed-.5*g*elapsed*elapsed,z:z+v.z*elapsed,v,age:elapsed,life:(smoke?.48:fin?.34:.15)+random()*.216,color:c,smoke,crystal:type==='ice'&&i%3===2});
     v.y-=g*elapsed;
   }
 }
 function contacts(dt){
   for(let k=particles.length-1;k>=0;k--){
     const q=particles[k],v=q.v;q.age+=dt;
     if(q.age>=q.life){particles.splice(k,1);continue}
     const t=q.age/q.life,w=(1-t);
     q.x+=dt*v.x;q.y+=dt*v.y;q.z+=dt*v.z;
     v.y-=dt*(q.smoke?.86:16);
     if(q.y<.042){q.y=.042;v.y=abs(v.y)*.21;v.x*=.65;v.z*=.65}
     if(q.smoke){
       const o=fx(puff,q.color,.42*w,q.x,q.y,q.z,.16+t*.42,over);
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
     const m=impacts[k];m.age+=dt;
     const t=m.age/m.duration;
     if(t>=1){impacts.splice(k,1);continue}
     const w=1-t,r=1-w*w*w;
     if(defenseTime[m.type]){
       reaction(m,t,w,r);
     }else if(finishTime[m.type]){
       finisher(m,t,w,r);
     }else if(m.type==='snare'){
       ground(frost,m.color,w,m.x,m.z,1.32);
       ground(ring,m.color,w,m.x,m.z,1.28*r,0,add,.073+t*.45);
     }else{
       const scale=m.duration>.2?.93:.474;
       const o=fx(ring,m.color,w*.91,m.x,m.y,m.z,scale*r+.031);
       o.quaternion.copy(camera.quaternion);
       if(m.type==='reflect'||m.type==='parry'){
         const flash=fx(teeth,0xfff2b4,w,m.x,m.y,m.z,1.17*r);
         flash.quaternion.copy(camera.quaternion);
       }
     }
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
 function sunWheel(x,y,z,r,w,turn){
   sigil(disk,x,y,z,r*.71,0xff4a0e,w*.32,0,over);
   sigil(disk,x,y,z,r*.56,0xff990c,w*.54);
   sigil(ring,x,y,z,r*.72,0xffd665,w*.98);
   sigil(fine,x,y,z,r*.86,0xff8520,w*.81);
   sigil(teeth,x,y,z,r,0xffcc45,w,turn);
 }
 function finisher(m,t,w,r){
   const {x,y,z,type,yaw}=m,s=sin(yaw),c=cos(yaw),a=unit(w*1.48);
   if(type==='solar'){
     const rise=.21+.79*unit(t*5.7),base=2.3*rise;
     ground(faults,0x942318,w*.95,x,z,base+.53,0,over);
     ground(faults,0xffb726,w,x,z,base+.48);
     ground(ring,0xff8040,w*.91,x,z,.38+2.49*r);
     sunWheel(x,1.27+.47*r,z,.58+.76*r,w*.76,-t*2.68);
     // A thin, hot core surrounded by broad orange arcs tapering to points.
     const h=3.73*(1-t*t)*rise+.21;
     shard(x,h*.49,z,0,h*.51,0,.41*a,0xff5f09,.52*a);
     shard(x,h*.49,z,0,h*.53,0,.152*a,0xffe997,.92*a);
     for(let i=0;i<10;i++){
       const q=i*TAU/10+1.16*t,b=.46+.78*r,d=h*(.24+.14*cos(i*7.12));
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
     sigil(disk,x,y,z,.55+.67*r,0x2f093c,w*.47,0,over);
     sigil(teeth,x,y,z,1.58*r,0xb26aff,w*.54,m.flip*r*1.8);
     for(const side of [-1,1]){
       const f=unit(.05+(t-(side===m.flip?0:.092))*7);
       if(f<.06)continue;
       const radius=(.21+f*1.77)*(.7+.3*a),rot=side*(.88-.19*t);
       for(let j=0;j<3;j++){
         const o=sigil(gem,x+.07*j*w,y+.03*side*j,z,1,[0x21082f,0xa337ff,0xffbcff][j],
            a*[.86,.72,.97][j],rot+j*.018,j===0?over:add);
         o.scale.set([.26,.145,.045][j]*w,radius*(j===2?1.11:1),.047);
       }
       const q=side*r*1.51;
       fx(puff,0x290939,w*.56,x+c*q,y+.65*r,z-s*q,.21+.34*r,over);
     }
   }
 }
 function comboWindup(p,h){
   const {x,y,z,phase:t}=p,yaw=facing(p),s=sin(yaw),c=cos(yaw);
   if(p.combo===2){
     const w=unit(1-abs(t-.38)/.24);
     if(w>0)ground(crescent,tint[h],.48*w,x,z,1.26+.65*t,yaw+6*t,add,y+.18);
     return;
   }
   const u=t/[.60,.47,.34][h],v=unit(u),w=unit(u*5)*unit((1.08-u)*6);
   if(w<=0)return;
   if(h===0){
     sunWheel(x+s*.23,y+1.98+.37*v,z+c*.23,.19+.52*v,w,v*1.37);
     ground(fine,0xffce60,w*.79,x,z,1.32-.43*v);
     for(let j=0;j<7;j++){
       const q=j*TAU/7+v*2.7,d=(1.12-.68*v);
       shard(x+cos(q)*d,y+v*1.98+.26*sin(j*4)+.25,z+sin(q)*d,0,.14,0,.026,0xffb720,w);
     }
   }else if(h===1){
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
   }
 }
 function trap(q){
   const a=q.age??.38,arm=unit(a/.38),w=unit((q.life??1)/.35);
   const r=1.3,x=q.x,z=q.z,breathe=.86+.14*sin(7*clock);
   const color=arm<1?0xffc36e:tint[1],p=arm<1?.52:breathe;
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
 function poseFX(p,f,h){
   const {x,y,z,phase:t,action}=p,yaw=facing(p),s=sin(yaw),c=cos(yaw);
   const skill=action==='skill'?h*10+p.skill:-1,color=tint[h],shine=light[h];
   const aura=envelope(t),pulse=.86+.14*sin(clock*13);
   const move=action==='dash'||skill===1||skill===11||skill===21||action==='swing'&&p.combo===3;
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
   if(skill===0||action==='guard'){
     const guarding=skill<0,w=guarding?.29:aura,r=1;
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
   if(skill===2||skill===1){
     // The narrow warning faces the attacker's current line of approach.
     const stop=skill===2?.62:.56;
     const w=envelope(t/stop,.32,.12),r=skill===2?2.57:1.56;
     if(w>0){
       for(let j of [-1,1]){
         const o=fx(gem,color,.53*w,x-r*.57*s+.343*j*c,.04,z-r*.57*c-.343*j*s);
         o.scale.set(.043,.025,r*.48);o.rotation.y=yaw;
       }
       const m=fx(gem,shine,w*.96,x-s*(r*.85),.067,z-c*(r*.85));
       m.rotation.y=yaw;m.scale.set(.13,.033,.24);
     }
   }
   if(skill===20||skill===22){
     const w=skill===22?max(0,1-min(abs(t-.26),abs(t-.52),abs(t-.78))/.18):max(0,1-min(abs(t-.3),abs(t-.65))/.134);
     for(let j=0;j<2;j++){
       const a=clock*9+j*PI,r=(skill===22?1.72:1.19)+w*.36;
       ground(crescent,color,w*.48,x,z,r,a,add,y+.142+j*.099);
     }
   }
   if(action==='swing'&&p.combo>=2)comboWindup(p,h);
   if(action==='draw'||skill===10||skill===11||skill===12){
     const hit=skill===11?.45:.46;
     const w=action==='draw'?unit(p.charge):unit(t/hit)*unit((hit+.068-t)/.068);
     if(w>.02)for(let i=skill===10?-1:0;i<=(skill===10?1:0);i++){
       const a=yaw+i*.26,r=.86;
       const o=fx(gem,i===0?shine:color,w*.9,x-r*sin(a),y+1.42,z-r*cos(a));
       o.scale.set(.045*w,.054*w,.21*w);o.rotation.y=a;
     }
   }
 }
 function draw(state,me,dt,reset,exhibit){
    const w=canvas.clientWidth||globalThis.innerWidth||canvas.width||960;
    const h=canvas.clientHeight||globalThis.innerHeight||canvas.height||540;
    if(width!==w||height!==h){
      width=w;height=h;renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=width<height?68:57;camera.updateProjectionMatrix();
    }
    clearFX();
    const players=state.players,p=players[me]||players[0],o=players[1-me]||p;
    dt=max(0,min(.2,dt||0));clock=state.t??clock+dt;
    const restart=reset||clock<lastT-.13;
    if(restart){
      camAngle=p?.yaw||0;shake=0;particles.length=impacts.length=0;
      for(const f of models)f.path.length=0;
    }
    lastT=clock;
    if(exhibit){
      const {angle,distance,height:y,target}=exhibit;
      camera.position.set(target.x+sin(angle)*distance,y,target.z+cos(angle)*distance);
      camera.lookAt(target.x,target.y,target.z);
    }else{
      const d=Math.hypot(p.x-o.x,p.z-o.z),close=unit((7-d)/5);
      camAngle+=short(camAngle,p.yaw)*(1-Math.exp(-dt*16));
      // Arc sideways at sword range, keeping the rival visible past the
      // player's shoulders. In a chase, ease back behind the controlled hero.
      const aim=close*close*(3-2*close);
      orbit=reset?aim:orbit+(aim-orbit)*(1-Math.exp(-dt*13));
      const u=sin(camAngle),v=cos(camAngle),narrow=unit(camera.aspect);
      const back=3.8-2.95*orbit+(1-narrow)*2.6,off=(1.2+3.03*orbit)*(.55+.45*narrow);
      const eye=2.45+orbit*.75+p.y*.54,jiggle=()=>shake*(random()-.5);
      camera.position.set(p.x+u*back+v*off+jiggle(),eye+jiggle(),p.z+v*back-u*off+jiggle());
      const center=orbit*.48;
      camera.lookAt(o.x+(p.x-o.x)*center,1.05+o.y*.5-(1-close)*min(1.9,d*.12)+p.y*.28,o.z+(p.z-o.z)*center);
    }
    camera.updateMatrixWorld();shake=max(0,shake-.54*dt);
    for(const q of players){
       if(!q||q.hidden)continue;
       const hero=which(q),f=models[hero];owner[q.i]=hero;seats[q.i]=q;
       f.root.visible=f.shadow.visible=true;
       f.root.position.set(q.x,q.y,q.z);f.root.rotation.y=facing(q);
       f.shadow.position.set(q.x,.014,q.z);f.shadow.rotation.z=facing(q);f.shadow.material.opacity=unit(.95-q.y*.31);
       f.pose(q,clock,dt);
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
      if(b.frost){
        sigil(frost,b.x,b.y,b.z,.51,0x8dfaff,.93,clock*9);
        shard(b.x,b.y,b.z,b.vx*.021,b.vy*.021,b.vz*.021,.115,0xcdffff,.88);
      }
    }
    if(restart&&exhibit&&state.fx?.length){
      for(const event of state.fx){
        const elapsed=clock-event.at;
        if(elapsed>=0&&elapsed<.7)emit(event,elapsed);
      }
    }else for(const event of pending)emit(event);
    pending.length=0;
    contacts(restart?0:dt);
    env(clock,dt,camera);renderer.render(scene,camera);
 }
 function place(el,x,y,z){
   const pos=tmp.set(x,y,z).project(camera);el.style.left=((pos.x+1)*width/2)+'px';el.style.top=((1-pos.y)*height/2)+'px';
 }
 return {draw,collision,place,soft};
}
;
