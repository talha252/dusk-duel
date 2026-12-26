// The light behind a weapon: a ribbon along its real path, and the bright edge that reaches as far as the blow does.
function makeTrails(kit){
  const {index,T,V,max,sat,mix,arm,root,base,hip,up,length,hues}=kit;
  // Sweep the actual weapon through time. The narrow bright edge tapers
  // into a longer fading ribbon. Samples stay in root space while spinning.
  const [inner,broad]=arm.trail;
  function sweep(side){
    const geo=new T.BufferGeometry(),steps=18,verts=(steps+1)*3;
    const pos=new T.BufferAttribute(new Float32Array(verts*3),3),tint=[],idx=[];
    const hue=new T.Color(arm.hue??hues[index]);
    for(let i=0;i<=steps;i++){
      const u=(i/steps)**.84;
      tint.push(hue.r,hue.g,hue.b,0,hue.r,hue.g,hue.b,u*.68,1,1,1,u);
      if(i>0)for(let j=0;j<2;j++){
        const a=i*3+j;idx.push(a-3,a-2,a,a-2,a+1,a)
      }
    }
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tint,4));geo.setIndex(idx);
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);
    // A weapon ends at its tip. A tapered luminous edge covers the
    // remaining distance, even on a single sampled frame without a trail.
    const edgeGeo=new T.BufferGeometry(),verts3=new T.BufferAttribute(new Float32Array(7*3),3);
    edgeGeo.setAttribute('position',verts3);
    edgeGeo.setIndex([0,1,2, 0,2,3, 0,3,4, 0,4,1, 5,1,2, 5,2,3, 5,3,4, 5,4,1,
      6,1,2, 6,2,3, 6,3,4, 6,4,1]);
    const rgba=[];
    for(const alpha of [.7,.81,1,.78,1,.96,.32])
      rgba.push(hue.r,hue.g,hue.b,alpha);
    edgeGeo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    const edge=new T.Mesh(edgeGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    edge.name=side>0?'Right edge':'Left edge';
    edge.frustumCulled=false;edge.visible=false;root.add(edge);
    const history=[];
    return function record(t,dt,weapon,power,reach,extension,alignment){
      if(power<=0||!weapon){history.length=0;edge.visible=mesh.visible=false;return}
      const at=weapon.position.clone().add(hip.position).multiply(base.scale).applyQuaternion(base.quaternion).add(base.position);
      const bladeTip=V(0,length,arm.tip||0).applyQuaternion(weapon.quaternion)
        .multiply(base.scale).applyQuaternion(base.quaternion).add(at);
      const axis=bladeTip.clone().sub(at).normalize();
      const target=V(0,1.05,-reach);
      // Cast the weapon's axis to the authored reach; never show an edge
      // beyond the simulation radius. At contact it traverses the centreline.
      const b=at.dot(axis),c=at.lengthSq()-reach*reach;
      const distance=max(length,Math.sqrt(max(0,b*b-c))-b);
      const to=bladeTip.clone().lerp(at.clone().addScaledVector(axis,distance),extension).lerp(target,alignment);
      to.y=max(.035,to.y);
      const startEdge=at.clone().lerp(bladeTip,.84);
      const mid=startEdge.clone().lerp(to,.36);
      const cross=V().crossVectors(axis,Math.abs(axis.y)<.94?up:V(1,0,0)).normalize();
      const cross2=V().crossVectors(axis,cross);
      const width=(.022+.044*extension)*broad;
      const coords=[startEdge,mid.clone().addScaledVector(cross,width),
        mid.clone().addScaledVector(cross2,width*.7),mid.clone().addScaledVector(cross,-width),
        mid.clone().addScaledVector(cross2,-width*.7),to,mid];
      for(let k=0;k<coords.length;k++)verts3.setXYZ(k,coords[k].x,coords[k].y,coords[k].z);
      verts3.needsUpdate=true;edge.visible=extension>.01;edge.material.opacity=power;
      if(!dt||dt>.16){history.length=0;mesh.visible=false}
      history.push({t,at,to});const span=.15;
      while(history.length>2&&history[1].t<t-span)history.shift();
      if(history.length<2)return;
      mesh.visible=true;mesh.material.opacity=power;
      const start=max(t-span,history[0].t),anchor=V(),tip=V();
      for(let i=0,j=0;i<=steps;i++){
        const u=i/steps,x=mix(start,t,u);
        while(j<history.length-2&&history[j+1].t<x)j++;
        const a=history[j],b=history[j+1],s=sat((x-a.t)/max(.0001,b.t-a.t));
        anchor.lerpVectors(a.at,b.at,s);
        axis.lerpVectors(a.to,b.to,s).sub(anchor);
        for(let k=0;k<3;k++){
          const r=k===0?mix(.93,inner,u):k===1?.96:1;
          tip.copy(anchor).addScaledVector(axis,r);
          pos.setXYZ(3*i+k,tip.x,max(.027,tip.y),tip.z)
        }
      }
      pos.needsUpdate=true
    }
  }
  return {sweep}
}
