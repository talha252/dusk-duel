// Resize the drawing buffer only. Measure wall time so a replay speed or a
// slow-motion lesson cannot change the quality decision. A long pause resets
// the sample. Two bad windows drop one step, five good ones restore it.
function frameBudget(touch){
 let level=0,previous=null,count=0,slow=0,fast=0,windows=0,choice;
 return function ratio(w,h,detail,now,dpr){
   if(choice!==detail){choice=detail;level=0;previous=null}
   const elapsed=previous===null||now===null?0:now-previous;
   previous=now;
   if(!elapsed||elapsed<0||elapsed>500){
     count=slow=fast=windows=0
   }else if(detail==='auto'||detail==='auto-light'){
     if(elapsed>30)slow++;
     if(elapsed<21)fast++;
     if(++count===24){
       if(slow>=14)windows=Math.max(0,windows)+1;
       else if(fast>=22)windows=Math.min(0,windows)-1;
       else windows=0;
       if(windows>=2){level=Math.min(level+1,2);windows=0}
       if(windows<=-5){level=Math.max(level-1,0);windows=0}
       count=slow=fast=0
     }
   }
   const native=Math.min(dpr||1,1.55);
   if(detail==='high')return native;
   const lite=detail==='light'||detail==='auto-light';
   const base=Math.min(native,lite?1:touch?1.35:1.55);
   const cap=lite?480000:touch?780000:Infinity;
   return Math.min(base,Math.max(.8,Math.min(base,Math.sqrt(cap/(w*h)))*(level===0?1:level===1?.82:.67)))
 }
}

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
 const touch=!!globalThis.matchMedia?.('(pointer: coarse)').matches;
 const budget=frameBudget(touch);
 let scale=Math.min(globalThis.devicePixelRatio||1,1.55);
 const env=arenaManager(scene,soft),models=Array(roster.length),arrows=[],worn=roster.map((_,i)=>JSON.stringify(looks[i]||{}));
 let width=0,height=0,camAngle=0,orbit=0,clock=0,lastT=-1;
 const kick={age:1,amount:0,yaw:0};
 const reduceMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const shade=document.createElement('canvas');shade.width=shade.height=96;
 const c=shade.getContext('2d'),gr=c.createRadialGradient(48,48,0,48,48,47);
 gr.addColorStop(0,'rgba(15,10,17,.98)');gr.addColorStop(.45,'rgba(15,10,17,.72)');gr.addColorStop(1,'rgba(15,10,17,0)');
 c.fillStyle=gr;c.fillRect(0,0,96,96);
 const sg=new T.PlaneGeometry(2.36,1.62),map=new T.CanvasTexture(shade);
 map.colorSpace=T.SRGBColorSpace;
 // Reserve the original draw order with inexpensive shadows. Build a fighter
 // only when it joins a scene or needs a portrait.
 const shadows=roster.map(()=>{
   const shadow=new T.Mesh(sg,new T.MeshBasicMaterial({map,transparent:true,opacity:.95,depthWrite:false}));
   shadow.rotation.x=-PI/2;
   shadow.visible=false;scene.add(shadow)
   return shadow
 });
 function attach(f,hero){
   f.shadow=shadows[hero];f.path=[];f.ribbons=[];f.composure=0;
   f.root.visible=false;scene.add(f.root);
   // The painter draws equal-depth surfaces in scene order. Keep each root
   // immediately before its shadow, even when the arena already exists.
   const children=scene.children;
   children.splice(children.indexOf(f.shadow),0,children.pop())
 }
 function modelFor(hero,look=looks[hero]){
   if(!models[hero])attach(models[hero]=createFighter(hero,soft,look),hero);
   return models[hero]
 }
 // Dress a fighter in goods of the market. Building one takes a tenth of a second, so only a new look does it.
 function dress(hero,look={}){
   const key=JSON.stringify(look),old=models[hero];
   if(worn[hero]===key)return false;
   worn[hero]=key;
   if(!old){modelFor(hero,look);return true}
   scene.remove(old.root);
   old.root.traverse(o=>{o.geometry?.dispose();if(o.material!==glowing.mat)o.material?.dispose()});
   models[hero]=Object.assign(createFighter(hero,soft,look),{shadow:old.shadow,path:[],ribbons:old.ribbons,composure:0});
   scene.add(models[hero].root);lastT=-1;return true
 }
 // In a ranked duel both may choose the same fighter. The rival is then a second model, darker and with a red ring.
 let twin=null;
 const modelOf=q=>twin&&q.i===twin.seat&&which(q)===twin.hero?twin:modelFor(which(q));
 function double(seat,hero,look){
   if(twin){scene.remove(twin.root,twin.shadow);for(const r of twin.ribbons)scene.remove(r);
     twin.root.traverse(o=>{o.geometry?.dispose();if(o.material!==glowing.mat)o.material?.dispose()});twin.shadow.material.dispose()}
   twin=null;lastT=-1;if(hero===undefined)return;
   twin=Object.assign(createFighter(hero,soft,look),{seat,hero,shadow:new T.Mesh(sg,shadows[hero].material.clone()),path:[],ribbons:[],composure:0});
   twin.shadow.rotation.x=-PI/2;
   const dyes=new Set();twin.root.traverse(o=>{if(o.material?.color&&o.material!==glowing.mat)dyes.add(o.material)});
   for(const m of dyes)m.color.multiply(new T.Color(.9,.52,.5));
   scene.add(twin.root,twin.shadow)
 }
 const {pools,add,over,gem,puff,ring,fine,lane,landing,disk,crescent,front,band,facet,pane,segment,geometry,frost,teeth,
   faults,swell,splash,tongue,ember,flame,hearth,line,note,star,tick,tiara,tile,zed,half,leaf,cone,pieces,bolts,stream,
   shield,edge,flair,fx,ground,brush}=
   makeShapes({T,V,scene,TAU,up,unit,now:()=>clock});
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
     if(!m)continue;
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
 const {impacts,particles,pending,collision,dust,composure,emit,advanceContacts,contacts,shard,sigil,beam,shows,trap,flames,
   breaker,poseFX}=
   makeEffects({T,V,scene,camera,TAU,up,tmp,unit,eased,envelope,tint,light,owner,seats,facing,models,kick,reduceMotion,add,
     over,gem,puff,ring,fine,disk,crescent,front,band,facet,pane,segment,geometry,frost,teeth,faults,swell,splash,flame,
     hearth,line,note,star,tick,tiara,tile,bolts,stream,shield,edge,flair,fx,ground,now:()=>clock,brush});
 const {victoryEffects}=
   makeHonours({V,camera,TAU,up,tmp,unit,eased,tint,add,over,gem,puff,ring,fine,disk,crescent,band,frost,teeth,faults,splash,
     flame,hearth,note,star,tick,tile,zed,half,leaf,cone,pieces,bolts,flair,fx,ground,shard,sigil,beam,flames,breaker});
 function resize(size,playing=false){
    const w=size||canvas.clientWidth||globalThis.innerWidth||canvas.width||960;
    const h=size||canvas.clientHeight||globalThis.innerHeight||canvas.height||540;
    if(!soft){
      const choice=sceneryChoice==='auto'&&lightScenery(false)?'auto-light':sceneryChoice;
      const next=budget(w,h,choice,playing?performance.now():null,globalThis.devicePixelRatio);
      if(next!==scale){scale=next;renderer.setPixelRatio(scale)}
    }
    if(width!==w||height!==h){
      width=w;height=h;renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=width<height?68:57;camera.updateProjectionMatrix();
    }
 }
 function panorama(index,time,turn){
    env.select(index);resize();clearFX();
    camera.fov=43;camera.updateProjectionMatrix();
    camera.position.set(0,2.25,0);camera.lookAt(32*sin(turn),4.7,-32*cos(turn));
    env.render(time,0,camera,null,0,!!reduceMotion?.matches);renderer.render(scene,camera)
 }
 let curtain=false;
 // What the poses need to know about a blow: when this fighter was last hit, and whether their own strike has connected.
 // Read from the events, so a paused replay shows the same picture and guests see what the host sees.
 function blows(q,events){
   const last=events?.findLast(e=>e.i===q.i&&(e.type==='cut'||e.type==='hit'||e.type==='block')&&e.at<=clock);
   const own=q.action==='swing'&&events?.findLast(e=>e.i===q.i&&e.type==='trace'&&e.at<=clock&&e.at>=clock-(q.elapsed||0)-1e-6);
   return {struck:last&&(clock-last.at<.8||q.action==='dead')?{at:last.at,heavy:last.heavy,arrow:last.type==='hit',blocked:last.type==='block',attackYaw:last.attackYaw}:null,
     landed:own&&['hit','heavy','block'].includes(own.outcome)?own.outcome:''}
 }
 function draw(state,me,dt,reset,exhibit,index=0,viewers=0){
    env.select(index);resize(exhibit?.size,!exhibit&&dt>0&&!reset);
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
      for(const f of models)if(f)f.path.length=0;
    }
    lastT=clock;
    for(const q of players)if(q){
      owner[q.i]=which(q);seats[q.i]=q;
      if(!models[owner[q.i]])modelFor(owner[q.i])
    }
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
        brush.paint=flair[hero];sigil(frost,b.x,b.y,b.z,.51,0x8dfaff,.93,clock*9);
        shard(b.x,b.y,b.z,b.vx*.021,b.vy*.021,b.vz*.021,.115,0xcdffff,.88);brush.paint=0;
      }
    }
    contacts();
    env.render(reduceMotion?.matches?0:clock,dt,camera,state,viewers,!!reduceMotion?.matches);renderer.render(scene,camera);
 }
 function place(el,x,y,z){
   const pos=tmp.set(x,y,z).project(camera);el.style.left=((pos.x+1)*width/2)+'px';el.style.top=((1-pos.y)*height/2)+'px';
   return pos.z>=-1&&pos.z<=1&&abs(pos.x)<.98&&abs(pos.y)<.99;
 }
 const {portraits:renderPortraits,picture}=
   makePortraits({canvas,T,V,scene,camera,models,clearFX,draw,renderer,soft,refit:()=>width=height=0,restart:()=>lastT=-1});
 // Keep the indexed, writable face list used by the picker and market. A player
 // going straight into a duel only needs two portraits. Draw the rest on demand.
 function portraits(size=240,only=-1,card=only>=0){
   if(only>=0){modelFor(only);return renderPortraits(size,only,card)}
   const faces=Array(roster.length);
   for(const hero of roster.keys()){
     let value;
     Object.defineProperty(faces,hero,{enumerable:true,configurable:true,
       get(){return value??=portraits(size,hero,card)[0]},
       set(image){value=image}
     })
   }
   return faces
 }
 // Where a fighter's head is in the last picture, for a close-up.
 const headOf=hero=>modelFor(hero).root.getObjectByName('Head').getWorldPosition(V());
 return {draw,headOf,collision,place,portraits,picture,dress,soft,panorama,double,model:(hero,i)=>modelOf({hero,i})};
}
;
