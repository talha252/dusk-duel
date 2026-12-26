// Everything that a blow, a skill or a finisher leaves in the air and on the ground.
// now() is the time of the picture. A color in brush.paint tints what is drawn until it is 0 again.
function makeEffects(kit){
 const {PI,sin,cos,max,min,abs}=Math;
 const {T,V,scene,camera,TAU,up,tmp,unit,eased,envelope,tint,light,owner,seats,facing,models,kick,reduceMotion,add,over,gem,
   puff,ring,fine,disk,crescent,front,band,facet,pane,segment,geometry,frost,teeth,faults,swell,splash,flame,hearth,line,
   note,star,tick,tiara,tile,bolts,stream,shield,edge,flair,fx,ground,now,brush}=kit;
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
   if(path.length&&now()-path[0].t>.22)path.length=0;
   if(moving&&(!path.length||now()-path[0].t>.013)){
     const yaw=facing(p),c=cos(yaw),s=sin(yaw);
     if(path.length&&Math.hypot(p.x-path[0].x,p.z-path[0].z)>3)path.length=0;
     const q=path.length>segments?path.pop():{};
     q.x=p.x;q.z=p.z;q.y=p.y;q.t=now();q.s=s;q.c=c;path.unshift(q);
   }
   if(path.length<2)return;
   const fade=unit(1-(now()-path[0].t)/.185);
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
       brush.paint=flair[m.hero];finisher(m,t,w,r);brush.paint=0;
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
   if(show){brush.paint=0;show.after(m,t,w,r,a);return} // their own colors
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
   const size=hit?1:.4,open=eased(t*2.6);brush.paint=0; // its own colors, not a tinted copy of the ice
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
   if(show){brush.paint=0;show.before(p,v,w);return}
   if(form===0){
     sunWheel(x+s*.23,y+1.98+.37*v,z+c*.23,.19+.52*v,w,v*1.37);
     ground(fine,0xffce60,w*.79,x,z,1.32-.43*v);
     for(let j=0;j<7;j++){
       const q=j*TAU/7+v*2.7,d=(1.12-.68*v);
       shard(x+cos(q)*d,y+v*1.98+.26*sin(j*4)+.25,z+sin(q)*d,0,.14,0,.026,0xffb720,w);
     }
   }else if(form===1&&roster[h].finisher==='Signal Flare'){
     // The flare already burns on the string.
     const ax=x-.64*s,az=z-.64*c;brush.paint=0;
     sigil(disk,ax,y+1.42,az,.1+.1*v,0xfff4d0,w,0,over);sunWheel(ax,y+1.42,az,.16+.4*v,.8*w,v*3);
     for(let j=0;j<6;j++){const n=(now()*2.2+j/6)%1;shard(ax+.12*sin(j*2.4),y+1.4-.9*n,az+.12*cos(j*2.4),0,.06,0,.02,j%2?0xffd27a:0xff6a2a,w*(1-n))}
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
       const q=j*TAU/7+.5*now(),d=j?.62:0,o=fx(puff,j%2?0x46566e:0x2c384c,w*.95,x-1.3*s+d*cos(q),y+2.75+.1*sin(j*3),z-1.3*c+d*sin(q),1,over);
       o.scale.set(.5*v+.1,.24*v+.05,.42*v+.1);o.rotation.y=q
     }
   }
 }
 function trap(q){
   const a=q.age??.38,arm=unit(a/.38),w=unit((q.life??1)/.35);
   const r=1.3,x=q.x,z=q.z,breathe=.86+.14*sin(7*now());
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
     const w=unit(a/.16)*unit(q.life/.35),n=q.camp?2.2:1.4,glow=.85+.15*sin(now()*9);
     if(q.camp){const o=fx(hearth,0xffffff,1,x,0,z,1,over);o.material.vertexColors=o.material.depthWrite=true;o.scale.setScalar(.55+.45*unit(a/.16))}
     else ground(disk,0x190a08,.66*w,x,z,1.36,0,over,.02);
     ground(disk,0xff8a36,(q.camp?.17:.3)*w*glow,x,z,n,0,add,.03);ground(fine,q.camp?0xffd9a0:0xff7a30,(q.camp?.6:1)*w,x,z,n,0,over,.035);
     flames(x,z,q.camp?.2:1.15,q.camp?7:26,(q.camp?.82:.86)*w,q.camp?.1:0);
     for(let j=0;j<8;j++){const m=(now()*.8+j*.29)%1,b=j*2.4+m*2,d=(q.camp?.16:.9)*(.4+.6*abs(sin(j*3)));shard(x+d*sin(b),.3+1.3*m,z+d*cos(b),0,.035,0,.016,j%2?0xffc65a:0xff7a2a,w*(1-m),over)}
     if(q.camp)for(let j=0;j<3;j++){const m=(now()*.4+j/3)%1;fx(puff,0xa59c9c,.2*w*sin(PI*m),x+.14*sin(j*4+m*2),.9+1.2*m,z+.1*cos(j*3),.1+.17*m,over).rotation.set(m*2,j,m)}
     return
   }
   if(q.tide){const o=seats[q.i],p=seats[q.target??1-q.i];if(o&&p)current(o,p,unit(q.life/.12)*unit(a/.05),q.held);return}
   const color=arm<1?0xffc36e:tint[owner[q.i]??1],p=arm<1?.52:breathe;
   ground(disk,0x073451,w*(.11+.22*arm),x,z,r,0,over);
   ground(ring,0x192d4a,w*.74,x,z,r,0,over);
   ground(fine,color,w,x,z,r);
   ground(teeth,color,w*p,x,z,r,now()*.61);
   ground(frost,color,w*p,x,z,r*(.3+.7*arm),a*.22);
   if(arm<1)ground(ring,0xffedbe,w*.75,x,z,r*(1.01-arm));
   else for(let k=0;k<3;k++){
     const t=k*TAU/3+now()*.61;
     const o=fx(gem,color,w*p,x+r*.82*cos(t),.105+.038*sin(k+now()*5),z+r*.82*sin(t));
     o.scale.set(.047,.125,.047);
   }
 }
 function flames(x,z,radius,n,height,y=0){
   for(let j=0;j<n;j++){
     const q=j*2.4+.6,d=radius*Math.sqrt((j+.35)/n),h=height*(.7+.3*sin(now()*(9+j%4)+j*2.1))*(1.12-.55*d/(radius||1));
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
     const n=(now()*3.1+j*.31)%1,l=min(8,d)*(1-n),side=.62*sin(j*2.4)*(1-.7*n);
     shard(o.x+ux*l-uz*side,.05+.1*sin(PI*n),o.z+uz*l+ux*side,-.26*ux,.015,-.26*uz,.032,j%3?0xa9e2ff:0xffffff,w*sin(PI*n),over)
   }
   for(let j=0;j<3;j++)ground(crescent,j%2?0xe9f8ff:0x59bcf2,w,o.x,o.z,1.55-.36*j,-now()*(7+2*j)+j*2,over,.045+.01*j);
   if(held)for(let j=0;j<2;j++)ground(crescent,j?0xffffff:0x59bcf2,w,p.x,p.z,.85-.2*j,now()*9+j*PI,over,.05)
 }
 function poseFX(p,f,h){
   const {x,y,z,phase:t,action}=p,yaw=facing(p),s=sin(yaw),c=cos(yaw);
   const skill=action==='skill'?roster[h].skills[p.skill].id:'',color=tint[h],shine=light[h];
   const aura=envelope(t),pulse=.86+.14*sin(now()*13);
   const move=action==='dash'||mobility.includes(skill)||skill==='ideas'||action==='swing'&&p.combo===3;
   trail(f,p,h,move&&t<.84);
   if(p.counter>0&&p.hp>0){
     const ready=unit(p.counter*7)*(.84+.16*sin(now()*22)),a=now()*4.8;
     for(let j=0;j<2;j++){
       const turn=a+j*PI;
       ground(crescent,j?0xffe79f:0x88f7ff,ready,x,z,.773,turn,add,.086);
       const o=fx(gem,j?0xffe79f:0x88f7ff,ready,x+.75*cos(turn),.116,z-.75*sin(turn));
       o.scale.set(.048,.116,.048);
     }
   }
   if(p.rooted>0){
     const hold=unit(p.rooted*5);
     ground(frost,tint[1],hold,x,z,.91,now()*.4);
     for(let j=0;j<7;j++){
       const a=j*TAU/7,scale=(.31+.083*cos(4*j))*hold;
       const o=fx(gem,j%2?tint[1]:light[1],.78,x+.38*cos(a),.141,z+.38*sin(a),1,over);
       o.scale.set(.083,scale,.095);o.quaternion.setFromUnitVectors(up,tmp.set(.4*cos(a),1,.4*sin(a)).normalize());
     }
   }
   if(p.boost>0&&p.hp>0){
     const q=unit(p.boost*3);
     ground(teeth,0xffc24a,.55*q,x,z,.82,now()*.7);
     for(let j=0;j<3;j++){const a=j*TAU/3+now()*1.6,n=(now()*.6+j/3)%1;shard(x+.6*sin(a),y+.2+1.7*n,z+.6*cos(a),0,.07,0,.022,0xffe6a0,q*(1-n))}
   }
   if(p.afloat>0&&p.hp>0){
     // The sea holds him up: a collar of water, foam circling at his feet and drops that rise.
     const q=unit(p.afloat*2)*unit((3-p.afloat)*5+.2),o=fx(front,0x2f8fd6,.3*q,x,y+.32,z,1,over);
     o.scale.set(.86,.5+.05*sin(now()*6),.86);o.rotation.y=now();
     for(let j=0;j<3;j++)ground(crescent,j?0xe4f6ff:0x59bcf2,q,x,z,.95-.1*j,(j%2?1:-1)*now()*(3.2+j)+j*2,over,y+.05+.13*j);
     for(let j=0;j<9;j++){const n=(now()*.55+j/9)%1,b=j*2.4+now()*2.2,e=.72+.1*sin(j);shard(x+e*sin(b),y+.1+1.75*n,z+e*cos(b),.03*cos(b),.06,-.03*sin(b),.026,j%3?0x9adcff:0xffffff,q*sin(PI*n),over)}
   }
   if(skill==='wave'&&t<.45){
     const n=eased(t/.45);
     if(n>.02)breaker(x-(.75+.35*n)*s,z-(.75+.35*n)*c,-s,-c,.3*n);
     ground(crescent,0xbfe9ff,n,x,z,1.5-.5*n,yaw+now()*5,over,.04)
   }
   if(skill==='zip'){const o=seats[p.target??1-p.i];if(o)lifeline(p,o,t)}
   if(skill==='camp'&&t>.18&&t<.58&&sin((t-.2)/.38*3*PI)**2>.72)for(let j=0;j<5;j++)shard(x-.52*s+.1*sin(j*2.4),y+.42+.05*j,z-.52*c+.1*cos(j*2.4),.05*sin(j*5),.05,.05*cos(j*5),.012,j%2?0xffffff:0xffc14a,1);
   if(skill==='riptide'&&t<.45){const o=seats[p.target??1-p.i];if(o)current(p,o,.55*eased(t/.4),false)}
   if(skill==='calm')for(let j=0;j<4;j++){
     // Ripples on still water. The steady ring marks the window.
     const n=(now()*.5+j/4)%1,on=aura*+(t<.88);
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
       ground(teeth,color,w*.61,x,z,r*1.02,now()*1.3);
       for(let j=-2;j<=2;j++){
         const a=yaw+.45*j,v=(j===0?.189:.093)*pulse;
         const o=fx(gem,j===0?shine:color,w*.79,x-r*sin(a),y+1.14+.043*sin(now()*9+j*2),z-r*cos(a));
         o.scale.set(v*.32,v,v*.32);o.rotation.y=a;
       }
     }
   }
   telegraph(p,h);
   if(action==='swing'&&p.combo===3){brush.paint=flair[h];comboWindup(p,h);brush.paint=0}
   if(action==='draw'||['fan','recoil','snare','quarters','deadline','ember'].includes(skill)){
     const hit=skill==='quarters'?moveSpec(p).hits.find(q=>q>t)??.001:skill==='recoil'?.45:.46;
     const w=action==='draw'?unit(p.charge):unit(t/hit)*unit((hit+.068-t)/.068);
     if(skill==='ember'&&w>.05)flame(x-.98*s,y+1.38,z-.98*c,.3*w*(.85+.15*sin(now()*40)),w,now()*3);
     if(w>.02)for(let i=skill==='fan'?-1:0;i<=(skill==='fan'?1:0);i++){
       const a=yaw+i*.26,r=.86;
       const o=fx(gem,i===0?shine:color,w*.9,x-r*sin(a),y+1.42,z-r*cos(a));
       o.scale.set(.045*w,.054*w,.21*w);o.rotation.y=a;
     }
   }
 }
 return {impacts,particles,pending,collision,dust,composure,emit,advanceContacts,contacts,shard,sigil,beam,shows,trap,flames,
   breaker,poseFX}
}
