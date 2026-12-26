// Still pictures: the faces of the picker and the cards, and the goods of the market.
// refit makes the next match set its own size again, restart makes it start without old effects.
function makePortraits(kit){
 const {PI,max}=Math;
 const {canvas,T,V,scene,camera,models,clearFX,draw,renderer,soft,refit,restart}=kit;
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
   refit();return shots
 }
 // One thing from the market on its own, for the shelf, before a glow in its color. Armor hangs on whoever is shopping, a
 // celebration is shown by them in the forge.
 function picture(item,hero,color,size=208){
   if(item.slot==='victory'){
     const g=victoryFrame({players:[{hero,i:0},{hero:+!hero,i:1}],winner:0,score:[2,0]},item.at);g.players[0].party=item;draw(g,0,0,true,{size},'forge');
     restart();return canvas.toDataURL('image/jpeg',.88)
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
   refit();restart();return shot
 }
 return {portraits,picture}
}
