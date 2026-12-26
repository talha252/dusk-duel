'use strict';
// The pose layer alone: individual stances, guard transitions and directional steps.
const assert=require('node:assert/strict'),read=require('../tools/source.cjs'),T={};
const library=read('src/template.html').match(/<script>([\s\S]*?)<\/script>/)[1];
Function('module','exports',library)({exports:T},T);
const modules=['engine','arms','moves','goods','people','fighters'].map(f=>read(f+'.js')).join('\n;\n');
const {roster,createFighter,movementStyle,whoseMoves}=Function('THREE',modules+
 '\n;return {roster,createFighter,movementStyle,whoseMoves}')(T);
assert.equal(movementStyle.length,11);
assert.equal(new Set(movementStyle.map(p=>JSON.stringify(p))).size,11);
const signatures=new Set(),point=o=>o.getWorldPosition(new T.Vector3());
for(const hero of roster.keys()){
 const m=createFighter(hero,true),pelvis=m.root.getObjectByName('Pelvis'),torso=m.root.getObjectByName('Torso'),
  head=m.root.getObjectByName('Head'),soles=['Right sole','Left sole'].map(n=>m.root.getObjectByName(n));
 const p={hero,action:'idle',combo:0,hp:roster[hero].life,sp:100,x:0,y:0,z:0,yaw:0,phase:0};
 assert.ok(movementStyle[whoseMoves(hero)],'fighter has a movement profile');
 function draw(t,dt=0){
  m.root.position.set(p.x,p.y,p.z);m.root.rotation.y=p.yaw;m.pose(p,t,dt);m.root.updateMatrixWorld();
  for(const o of [pelvis,torso,head,...soles])assert.ok(o.matrixWorld.elements.every(Number.isFinite),'nonfinite pose');
 }
 const signature=[];
 for(const action of ['idle','guard']){
  p.action=action;p.sp=100;
  for(const t of [.1,.6,1.2]){
   draw(t);signature.push(...pelvis.position.toArray(),...torso.quaternion.toArray(),...head.quaternion.toArray());
   const height=point(pelvis).y;p.sp=8;draw(t);
   assert.ok(height-point(pelvis).y>.025,roster[hero].name+' fatigue is not visible in '+action);
   p.sp=100;draw(t);
   assert.ok(Math.abs(height-point(pelvis).y)<1e-7,'seek retained fatigue');
  }
 }
 signatures.add(signature.map(n=>n.toFixed(4)).join());
 for(const hz of [15,60]){
  let t=0,pins=0,angularJump=0;
  Object.assign(p,{x:0,z:0,moveX:0,moveZ:0,action:'idle'});draw(t);
  for(const [action,x,z,seconds] of [
   ['idle',0,-3,.7],['idle',2.7,0,.7],['guard',0,0,.45],
   ['idle',0,2.7,.7],['idle',-2.7,0,.7],['idle',0,0,.45]
  ]){
   Object.assign(p,{action,moveX:x,moveZ:z});
   for(let frame=0;frame<Math.ceil(hz*seconds);frame++){
    const old=torso.quaternion.clone(),before=soles.map(point);
    p.x+=x/hz;p.z+=z/hz;t+=1/hz;draw(t,1/hz);
    angularJump=Math.max(angularJump,old.angleTo(torso.quaternion));
    soles.forEach((o,i)=>{if(o.userData.planted&&point(o).distanceTo(before[i])<1e-4)pins++});
   }
  }
  assert.ok(pins>hz*.3,roster[hero].name+' loses ground contact at '+hz+' Hz');
  assert.ok(angularJump<1.4,roster[hero].name+' snaps at '+hz+' Hz: '+angularJump);
 }
 console.log('PASS',roster[hero].name,'stance, guard, fatigue, four directions and transitions at 15/60 Hz');
}
assert.ok(signatures.size>=11,'built-in fighters share identical idle and guard movement');
console.log('PASS all eleven motion signatures are distinct');
