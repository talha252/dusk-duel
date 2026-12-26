'use strict';
// node test/poses05.cjs                 numerical pose checks, no dependencies
// node test/poses05.cjs --render        also write the software-rendered boards
//                                      to tmp/ (requires @napi-rs/canvas)
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=require('../tools/source.cjs');
const bundle=['dist/index.html','src/template.html'].find(s=>fs.existsSync(path.join(root,s)));
const library=read(bundle).match(/<script>([\s\S]*?)<\/script>/)[1], T={};
Function('module','exports',library)({exports:T},T);
const modules=['engine','arms','moves','goods','people','fighters','arena','software','showcase']
  .map(f=>read(f+'.js')).join('\n;\n');
const {createDuel,moveSpec,createFighter,roster,makeSoftwareRenderer,sequence,moves,whoseMoves,FEELINGS}=Function('THREE',modules+
  '\n;return {createDuel,moveSpec,createFighter,roster,makeSoftwareRenderer,sequence,moves,whoseMoves,FEELINGS}')(T);
const V=(...a)=>new T.Vector3(...a),rate=60;
const models=roster.map((_,i)=>createFighter(i));
// Every surface is finite. The CPU renderer gets lighter guests.
const triangles=m=>{let n=0;m.root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,a=g.attributes;n+=(g.index||a.position).count/3;
  for(const k of ['position','normal','color','aux'])if(a[k]){
    assert.equal(a[k].count,a.position.count,'attribute size '+k);
    assert.ok(a[k].array.every(Number.isFinite),'nonfinite '+k+' in '+o.name)
  }});return n};
models.forEach((m,i)=>{
  const full=triangles(m),light=triangles(createFighter(i,true));
  assert.ok(light<full*(i<3?.9:.5),'light fighter '+i);
});
// Every feeling moves every face, stays finite and leaves no trace once the face is calm again.
models.forEach((m,i)=>{
  const skin=()=>{const all=[];m.root.getObjectByName('Head').traverse(o=>{if(o.isMesh)all.push(o.geometry.attributes.position.array.slice())});return all};
  m.feel('calm',0);const calm=skin();
  const apart=()=>{let far=0;skin().forEach((a,n)=>a.forEach((v,k)=>{assert.ok(Number.isFinite(v),'nonfinite face');far=Math.max(far,Math.abs(v-calm[n][k]))}));return far};
  for(const name of Object.keys(FEELINGS)){
    m.feel(name,0);const far=apart();
    assert.ok(name==='calm'?far<1e-6:far>.003&&far<.09,roster[i].name+' '+name+' moves the face by '+far)
  }
  m.feel('calm',0);assert.ok(apart()<1e-6,roster[i].name+' keeps a trace of the last feeling');
  for(let k=0;k<30;k++)m.feel('rage',1/60);const eased=apart();m.feel('calm',0);m.feel('rage',0);
  assert.ok(Math.abs(eased-apart())<1e-6,roster[i].name+' never arrives at a feeling')
});
const pose=(hero,over={})=>({hero,action:'idle',combo:0,hp:roster[hero].life,x:0,y:0,z:0,yaw:0,phase:0,...over});
const strike=(hero,n,extra={})=>pose(hero,{action:'swing',combo:n,...extra});
const skill=(hero,slot)=>pose(hero,{action:'skill',skill:slot});
const part=(m,id)=>m.root.getObjectByName(id);
let frames=0,contacts=0;
function draw(m,p,time=0,dt=0,composure=0){
  m.root.position.set(p.x,p.y,p.z);m.root.rotation.y=p.attackYaw??p.yaw;
  m.pose(p,time,dt,composure);m.root.updateMatrixWorld();
  m.root.traverseVisible(n=>{
    assert.ok(n.matrixWorld.elements.every(Number.isFinite),'nonfinite matrix '+n.name);
    if(n.isMesh&&!n.frustumCulled)assert.ok(n.geometry.attributes.position.array.every(Number.isFinite),'nonfinite dynamic geometry');
  });
  frames++;
}
function contact(m,p,s){
  const ok=['Right edge','Left edge'].some(name=>{
    const edge=part(m,name);if(!edge?.visible||edge.material.opacity<.4)return false;
    const tip=V().fromBufferAttribute(edge.geometry.attributes.position,5).applyMatrix4(edge.matrixWorld);
    const yaw=p.attackYaw??p.yaw;
    return tip.distanceTo(V(p.x-s.reach*Math.sin(yaw),p.y+1.05,p.z-s.reach*Math.cos(yaw)))<1e-4
  });
  assert.ok(ok,roster[p.hero].name+' '+s.id+' at '+p.phase+' missing visible edge at '+s.reach+' m');
  contacts++;
}
for(const hero of roster.keys()){
  const m=models[hero], clips=[strike(hero,1),strike(hero,2),strike(hero,1,{pairing:1}),strike(hero,2,{pairing:1}),strike(hero,3),strike(hero,1,{counterStrike:true}),
    skill(hero,0),skill(hero,1),skill(hero,2)];
  for(const p of clips){
    const s=moveSpec(p);p.duration=s.duration;p.x=-1.91;p.z=3.12;p.yaw=-.46;p.attackYaw=1.14;
    for(const hz of [15,30,60]){
      let prev=-1;
      for(let j=0;j<=Math.ceil(s.duration*hz);j++){
        p.phase=Math.min(1,j/(hz*s.duration));
        draw(m,p,j/hz,j?1/hz:0);
        for(const t of s.hits)if(s.cone>0&&t>prev+1e-7&&t<=p.phase+1e-7)contact(m,p,s);
        prev=p.phase
      }
    }
    for(const t of [...s.hits].reverse()){
      p.phase=t;draw(m,p,t*s.duration,0);if(s.cone>0)contact(m,p,s)
    }
  }
  const signatures=new Set();
  for(const react of ['hit','heavy','block','parry','rebound','deflect']){
    const a=['parry','block'].includes(react)?'guard':react==='rebound'?'swing':'stun';
    const v=pose(hero,{action:a,combo:a==='swing'?1:0,phase:.23,react,reactTime:.18,reactSide:1});
    draw(m,v,.06,0);
    signatures.add(part(m,'Torso').quaternion.toArray().map(x=>x.toFixed(3)).join());
    const roll=part(m,'Torso').rotation.z;
    v.reactSide=-1;draw(m,v,.06,0);
    assert.ok(Math.abs(roll-part(m,'Torso').rotation.z)>.01||
      ['block','parry','rebound'].includes(react),'directional flinch');
  }
  assert.equal(signatures.size,6,'distinct outcomes');
  draw(m,pose(hero,{counter:.15}));assert.ok(part(m,'Counter cue').visible);
  const ph=pose(hero,{action:'feint',duration:.2});
  for(let i=0;i<=12;i++){
    ph.phase=i/12;draw(m,ph,i/60,i?1/60:0);
    assert.ok(!part(m,'Counter cue').visible);
    assert.ok(!part(m,'Right edge').visible&&!part(m,'Left edge')?.visible);
  }
  const p=pose(hero);draw(m,p);
  const soles=['Right sole','Left sole'].map(name=>part(m,name));
  const pins=soles.map(o=>o.getWorldPosition(V()));
  for(let n=1;n<=6;n++){
    p.z=-n*.01;p.yaw=n*.021;draw(m,p,n/60,1/60);
    soles.forEach((o,i)=>assert.ok(o.getWorldPosition(V()).distanceTo(pins[i])<1e-6,'stationary foot slid with body'))
  }
  let locked=0;
  for(let i=0;i<120;i++){
    p.moveZ=-4.1;p.z-=4.1/60;
    const prev=soles.map(o=>o.getWorldPosition(V()));
    draw(m,p,.1+i/60,1/60);
    soles.forEach((o,j)=>{if(o.userData.planted&&o.getWorldPosition(V()).distanceTo(prev[j])<.0001)locked++})
  }
  assert.ok(locked>34,'insufficient ground contacts during run, '+locked);
  const pivot=pose(hero);draw(m,pivot);
  let lifted=0;
  for(let j=1;j<=114;j++){
    pivot.yaw=Math.min(j/90,1)*Math.PI;
    draw(m,pivot,j/60,1/60);
    assert.ok(soles.some(o=>o.userData.planted),'both feet airborne while turning');
    if(soles.some(o=>o.getWorldPosition(V()).y>.16))lifted++;
    const [right,left]=soles.map(o=>m.root.worldToLocal(o.getWorldPosition(V())));
    assert.ok(right.x>left.x,'crossed ankles while turning')
  }
  assert.ok(lifted>10,'missing pivot steps');
  console.log('PASS',roster[hero].name,'15/30/60 fps, reverse seeking, counter cue, feint, six reactions, half-turn and',locked,'locked run frames');
}
// A camera drag redraws the same paused frame. Prior movement must not change it.
for(const hero of roster.keys()){
  const m=models[hero],{frames}=sequence(hero,4);
  const seek=i=>{
    const g=frames[i];
    draw(m,g.players[0],g.t,0);
    const matrices=[];
    m.root.traverseVisible(o=>matrices.push(...o.matrixWorld.elements));
    return matrices
  };
  assert.equal(frames[33].players[0].action,'dash');
  assert.ok(frames[41].players[0].counterStrike);
  seek(33);
  const frozen=seek(41);
  assert.deepEqual(seek(41),frozen,roster[hero].name+' moved during paused redraw');
  seek(53);
  assert.deepEqual(seek(41),frozen,roster[hero].name+' changed after reverse seek')
}
console.log('PASS paused counter redraw and reverse seek for all fighters');
// A blow that lands holds the weapon at its contact for a moment, and a struck body swings and comes to rest.
for(const hero of roster.keys()){
  const m=models[hero],torso=()=>part(m,'Torso').quaternion.clone(),apart=(a,b)=>a.angleTo(b);
  for(const base of [strike(hero,1),strike(hero,2),strike(hero,1,{pairing:1}),strike(hero,2,{pairing:1}),strike(hero,1,{counterStrike:true})]){
    const s=moveSpec(base),h=s.hits[0],p={...base,duration:s.duration};
    const at=(since,landed)=>{draw(m,{...p,phase:h+since/s.duration,landed},9,0);return part(m,'Right hand').getWorldPosition(V())};
    const start=at(0,''),free=at(.04,'').distanceTo(start),held=at(.04,'hit').distanceTo(start);
    assert.ok(held<free*.35,roster[hero].name+' does not bite: '+held+' of '+free);
    assert.ok(at(.3,'').distanceTo(at(.3,'hit'))<1e-6,'a held strike never catches up')
  }
  draw(m,pose(hero),1,0);const calm=torso();
  // Four frames in a row give every way to take a blow.
  for(const [turn,heavy] of [[Math.PI,false],[Math.PI,true],[0,true],[0,false],[Math.PI/2,true]])for(let n=0;n<4;n++){
    const at=1+n/60,blow={...pose(hero),struck:{at,heavy,attackYaw:turn}};
    draw(m,blow,at+.08,0);const far=apart(calm,torso());
    assert.ok(far>.15&&far<1.35,roster[hero].name+' recoils by '+far);
    draw(m,{...blow},at+.08,0);assert.ok(Math.abs(apart(calm,torso())-far)<1e-6,'a paused recoil moves');
    draw(m,pose(hero),at+.9,0);const rest=torso();draw(m,blow,at+.9,0);assert.ok(apart(rest,torso())<1e-6,'the recoil never ends');
    if(turn!==Math.PI/2){draw(m,pose(hero),at+.08,0);const hip=part(m,'Pelvis').getWorldPosition(V()).z;draw(m,blow,at+.08,0);
      assert.equal(part(m,'Pelvis').getWorldPosition(V()).z>hip,turn===Math.PI,'pushed the wrong way')}
  }
  for(let n=0;n<4;n++)for(let i=0;i<=54;i++){draw(m,{...pose(hero),action:i<15?'stun':'idle',phase:i<15?i/15:0,struck:{at:1+n/60,heavy:n>1,attackYaw:Math.PI}},1+(n+i)/60,i?1/60:0);checkBlades(m,hero)}
}
// Every way to dodge, in eight directions: finite, over the deck, and upright again at the end, also when a counter cuts it short.
for(const hero of roster.keys())for(const hz of [15,30,60])for(let n=0;n<8;n++){
  const m=models[hero],dt=1/hz,x=Math.sin(n*Math.PI/4),z=Math.cos(n*Math.PI/4),upright=()=>V(0,1,0).transformDirection(part(m,'Pelvis').matrixWorld).y,
    move={moveX:14*x,moveZ:14*z};
  for(const until of [.26,.13]){
    draw(m,pose(hero),0,0);let t=0;
    for(;t<until-1e-9;){t+=dt;draw(m,pose(hero,{...move,action:'dash',duration:.26,phase:Math.min(1,t/.26)}),t,dt);
      assert.ok(part(m,'Head').getWorldPosition(V()).y>.12,roster[hero].name+' dodges into the deck at '+part(m,'Head').getWorldPosition(V()).y)}
    for(let i=0;i<hz*.6;i++){t+=dt;draw(m,pose(hero),t,dt)}
    assert.ok(upright()>.98,roster[hero].name+' does not stand after a dodge: '+upright())
  }
}
// Every way to fall, by frame of the blow, weight and direction.
for(const hero of roster.keys())for(const heavy of [false,true])for(const turn of [Math.PI,0])for(let n=0;n<3;n++){
  const m=models[hero],at=1+n/60;let t=at;
  draw(m,pose(hero),t,0);
  for(let i=1;i<=66;i++){t+=1/60;draw(m,pose(hero,{action:'dead',hp:0,react:heavy?'heavy':'hit',phase:Math.min(1,i/37.2),struck:{at,heavy,attackYaw:turn}}),t,1/60)}
  const flat=Math.abs(V(0,1,0).transformDirection(part(m,'Torso').matrixWorld).y),hip=part(m,'Pelvis').getWorldPosition(V()).y;
  assert.ok(hip<.3&&hip>.1&&flat<.25,roster[hero].name+' does not lie down: '+hip+' '+flat);
  assert.ok(part(m,'Head').getWorldPosition(V()).y>.08,'head under the deck')
}
console.log('PASS dodges in eight directions and every fall');
console.log('PASS strikes bite on contact, bodies recoil away from the blow and settle');

function checkBlades(m,hero){
  let blades=0,low=Infinity;
  const vertex=V();
  m.root.traverseVisible(o=>{
    if(o.name!=='Blade')return;
    blades++;
    const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++)low=Math.min(low,vertex.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).y)
  });
  assert.equal(blades,moves[whoseMoves(hero)].pair?2:1);
  assert.ok(low>=-1e-5,roster[hero].name+' blade below deck at '+low+' m')
}
// Check real staggers, including the deeper knee bend on landing.
for(const hero of roster.keys())for(const hz of [15,30,60])for(const seat of [0,1]){
  for(const scenario of ['parry','landing','break']){
    const m=models[hero],pair=[hero,hero===0?1:0];
    const {g,tick}=createDuel(seat?pair.reverse():pair),p=g.players[seat];
    g.stage='fight';g.players[0].z=.8;g.players[1].z=-.8;
    const broken=scenario==='break',start=scenario==='landing'?-19:0;
    if(broken)p.sp=13;
    draw(m,p);
    let checked=0;
    for(let i=start;i<72;i++){
      const a=broken?{guard:i<16}:{jump:i===-19,atk:i===0};
      const b=broken?{atk:i===0}:{guard:i>=9};
      tick(seat?[b,a]:[a,b]);
      if((i-start+1)%(60/hz))continue;
      draw(m,p,g.t,1/hz);
      if(p.action==='stun'){checkBlades(m,hero);checked++}
    }
    assert.ok(g.fx.some(e=>e.type===(broken?'break':'parry')),'missing '+scenario);
    assert.ok(checked>=hz*.45,'expected a sustained stagger')
  }
}
console.log('PASS blade clearance during parries, landings and guard breaks in both seats at 15/30/60 fps');

// Jumps, falls, composed stances and cloth, at every display rate.
for(const hero of roster.keys())for(const hz of [15,30,60]){
  const m=models[hero],dt=1/hz,p=pose(hero,{vy:0,moveX:0,moveZ:0}),up=()=>V(0,1,0).transformDirection(part(m,'Pelvis').matrixWorld).y;
  const tails=[];m.root.traverse(o=>{if(o.isMesh&&!o.frustumCulled&&o.geometry.index&&o.geometry.attributes.position.count%15===0)tails.push(o)});
  assert.ok(tails.length>=2);
  // Fifteen rows each, four columns of cloth or a sheaf of hair.
  const length=o=>{let sum=0;const a=V(),b=V(),q=o.geometry.attributes.position,n=q.count/15;
    for(let k=1;k<15;k++)sum+=a.fromBufferAttribute(q,n*k+1).distanceTo(b.fromBufferAttribute(q,n*k-n+1));return sum};
  draw(m,p);const slack=tails.map(length);
  const cloth=()=>tails.forEach((o,i)=>{
    assert.ok(length(o)<slack[i]*1.25,'cloth stretched');
    const q=o.geometry.attributes.position;for(let k=0;k<q.count;k++)assert.ok(q.getY(k)>-.12,'cloth under the deck')});
  // Bend of the legs: tucked at the top of a jump, long at takeoff and landing.
  const reach=()=>part(m,'Right sole').getWorldPosition(V()).distanceTo(part(m,'Pelvis').getWorldPosition(V()));
  let t=0,least=9,first=0,inverted=false;
  p.vy=8.2;
  while(p.vy>-8.2){
    p.vy-=20*dt;p.y=Math.max(.001,p.y+p.vy*dt);p.moveZ=-5;p.z-=5*dt;t+=dt;draw(m,p,t,dt);cloth();
    first||=reach();least=Math.min(least,reach());inverted||=up()<-.5
  }
  assert.ok(first-least>.14,roster[hero].name+' tucks the legs in flight: '+(first-least));assert.equal(inverted,roster[hero].style===2&&!moves[whoseMoves(hero)].jump,'only fast fighters without a jump of their own somersault');
  p.y=p.vy=p.moveZ=0;for(let i=0;i<hz/2;i++)draw(m,p,t+=dt,dt);
  assert.ok(up()>.999,'upright after landing');
  for(const goal of [1,-1]){
    for(let i=1;i<=hz;i++){
      draw(m,p,t+=dt,dt,goal*i/hz);
      if(goal<0)checkBlades(m,hero)
    }
    assert.ok(up()>.999)
  }
  for(const react of ['hit','heavy']){
    draw(m,p);t=0;
    for(let i=1;i<=hz;i++){draw(m,{...p,action:'dead',hp:0,react,phase:Math.min(1,i*dt/.62)},t+=dt,dt);cloth()}
    assert.ok(part(m,'Pelvis').getWorldPosition(V()).y<.3,'body reaches the deck');
    assert.ok(Math.abs(V(0,1,0).transformDirection(part(m,'Torso').matrixWorld).y)<.25,'lies flat')
    draw(m,{...p,action:'dead',hp:0,phase:1},t,0);
    assert.ok(part(m,'Pelvis').getWorldPosition(V()).y<.3,'paused knockout stays down')
  }
}
console.log('PASS jumps, somersault, composed stances, knockout falls and cloth length at 15/30/60 fps');
function sample(hero,slot,distance){
  const d=createDuel([hero,hero===0?2:0]),{g}=d,[p,q]=g.players;
  g.stage='fight';p.z=distance/2;q.z=-distance/2;
  const s=moveSpec(skill(hero,slot)),tick=Math.ceil(s.duration*s.impact*rate-1e-6);
  const seq=[];
  for(let j=0;j<=tick+6;j++){
    d.tick([{skill:j?-1:slot},{}]);
    seq.push(g.players.map(a=>({...a})))
  }
  const pair=seq[tick];
  return {s,seq,tick,gap:pair[0].z-pair[1].z,hit:pair[1].hp<roster[q.hero].life};
}
const boards=[];
for(const [hero,slot] of [[0,2],[2,0]]){
  const probe=sample(hero,slot,10),maxRange=10-probe.gap+probe.s.reach;
  for(const delta of [-.000001,.01]){
    const x=sample(hero,slot,maxRange+delta),p=x.seq[x.tick][0];
    assert.ok(Math.abs(x.gap-x.s.reach-delta)<1e-6);
    assert.equal(x.hit,delta<0,'damage boundary '+x.s.id);
    draw(models[hero],p,x.tick/60,0);contact(models[hero],p,x.s);
    if(hero===2){
      assert.ok(p.rest>0,'expected stamina recovery delay during Twin Fangs');
      const pelvis=part(models[hero],'Pelvis');
      assert.ok(V(0,1,0).transformDirection(pelvis.matrixWorld).y>.99,'Ren flipped during Twin Fangs');
      const head=part(models[hero],'Head').getWorldPosition(V());
      draw(models[hero],{...p,rest:0},x.tick/60,0);
      assert.ok(head.distanceTo(part(models[hero],'Head').getWorldPosition(V()))<1e-6,'stamina changed the review pose')
    }
    boards.push(x);
  }
  console.log('PASS',probe.s.name,'at reach and 1 cm outside');
}
console.log('Validated',frames,'poses and',contacts,'individual contacts');
if(process.argv.includes('--render'))render();
function render(){
  const {createCanvas}=require('@napi-rs/canvas'),out=path.join(root,'tmp');
  fs.mkdirSync(out,{recursive:true});
  const w=400,h=282,panel=createCanvas(w,h),renderer=makeSoftwareRenderer(panel);
  renderer.setSize(w,h);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,w/h,.03,40);
  const board=createCanvas(800,800),b=board.getContext('2d');
  b.fillStyle='#283241';b.fillRect(0,0,800,800);b.strokeStyle='#434759';b.lineWidth=1.5;
  for(let i=0;i<800;i+=40){b.beginPath();b.moveTo(0,i);b.lineTo(800,i);b.moveTo(i,0);b.lineTo(i,800);b.stroke()}
  const deck=new T.Mesh(new T.CircleGeometry(10,48),new T.MeshBasicMaterial({map:new T.CanvasTexture(board)}));
  deck.rotation.x=-Math.PI/2;scene.add(deck);
  const bg=new T.Mesh(new T.CylinderGeometry(7,7,18,32,1,true),new T.MeshBasicMaterial({color:0x192438,side:T.DoubleSide,fog:false}));
  scene.add(bg);
  for(const m of models)scene.add(m.root);
  function sheet(cols,rows,title,build){
    const c=createCanvas(cols*(w+2)+34,rows*(h+36)+78),ctx=c.getContext('2d');
    ctx.fillStyle='#0d1520';ctx.fillRect(0,0,c.width,c.height);
    ctx.font='bold 23px sans-serif';ctx.fillStyle='#ffe5bf';ctx.fillText(title,18,36);
    function panelAt(x,y,label,cast,yaw=1.21){
      for(const m of models)m.root.visible=false;
      for(const q of cast){
        const m=models[q.hero];m.root.visible=true;
        draw(m,q,q.elapsed??(q.duration||1)*q.phase,0)
      }
      const z=cast.length>1?(cast[0].z+cast[1].z)/2:-.54;
      camera.position.set(5.73*Math.sin(yaw),2.31,z+5.73*Math.cos(yaw));camera.lookAt(0,1.26,z);
      renderer.render(scene,camera);
      const u=17+(w+2)*x,v=56+(h+36)*y;
      ctx.drawImage(panel,u,v);ctx.fillStyle='#d5e3ef';ctx.font='16px sans-serif';ctx.fillText(label,u+2,v+h+23)
    }
    build(panelAt);return c.toBuffer('image/png')
  }
  const save=(name,bytes)=>{fs.writeFileSync(path.join(out,name),bytes);console.log('Rendered tmp/'+name)};
  save('poses05-contact.png',sheet(4,4,'Opening, contact, follow-through and reverse angle',add=>{
    boards.forEach(({s,tick,seq,hit},j)=>{
      const label=s.name+(hit?' · in range':' · 1 cm out');
      [tick-5,tick,tick+5,tick].forEach((n,i)=>add(i,j,label+' · tick '+n,seq[n],i===3?-1.86:1.26))
    })
  }));
  save('poses05-counters.png',sheet(4,roster.length,'Counter poses and feint recovery',add=>{
    for(const i of roster.keys()){
      const p=strike(i,1,{counterStrike:true,duration:.38}),s=moveSpec(p);
      [.21,s.impact,.61,.41].forEach((phase,j)=>{
        const q=j===3?pose(i,{action:'feint',phase,duration:.2}):{...p,phase};
        add(j,i,roster[i].name+' · '+['Windup','Contact','Follow-through','Feint'][j],[q],1.77)
      })
    }
  }));
  save('poses05-reactions.png',sheet(3,2,'Directional impact reactions',add=>{
    ['hit','heavy','deflect','block','parry','rebound'].forEach((react,i)=>{
      const action=i===5?'swing':i>2?'guard':'stun';
      add(i%3,Math.floor(i/3),react,[pose(0,{action,react,reactSide:1,reactTime:.18,phase:.27,combo:i===5?1:0})],2.33)
    })
  }));
}
