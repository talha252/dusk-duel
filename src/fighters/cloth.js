// What hangs loose from a fighter: scarves, sashes, capes and long hair. drape(time,dt) lets them fly.
// Every strand has a knot on the body, and tails holds what they remember from one picture to the next.
function makeCloth(kit){
  const {sin,cos,min,max}=Math;
  const {index,T,V,guest,ribbon,sun,shadow,group,root,chest,head,pelvis,mat,person,cape}=kit;
  // Scarves, sashes and long hair are chains in arena space. A breeze streams
  // them behind the fighter. Dashes, spins and falls pull them along.
  // Each column across a strand: offset, colour, colour at the tip, depth.
  // A turned hem, a raised seam and a folded centre. The back of each
  // sash catches the same light as the costume to which it is attached.
  const cloth4=[[-1,shadow],[-.9,sun,ribbon,.003],[-.74,ribbon,shadow,.004],
    [.06,ribbon,ribbon,-.006],[.76,ribbon,shadow,.004],[.91,sun,ribbon,.003],[1,shadow]];
  const strands=person.tresses?person.tresses.map(q=>({...q,on:head})):guest?[
    {side:.3,long:.84,wide:.058,x:.09},{side:-.1,long:.66,wide:.05,x:.06}
  ].map(({x,...q})=>({...q,on:pelvis,pin:V(x,.07,.173),cols:cloth4,tip:.12,weight:20,clear:0})):[0,1].map(j=>(
    {on:chest,pin:V(-.121,.687,.166),side:index===2&&j?.52:-.38,long:index===2?(j?1.316:1.524):(j?.878:1.19),
      wide:j&&index!==2?.046:.076,cols:cloth4,tip:.318,weight:12,clear:.24}));
  if(cape)strands.push({on:chest,pin:V(0,.655,.15),side:0,long:1.24,wide:.235,cols:cape,tip:-.5,weight:40,clear:.27,flat:true});
  const tails=[],banner=group(root),knot=V(),along=V(),flat=V(),wide=V(),move=V(),wind=V();
  banner.matrixAutoUpdate=false;
  for(const [j,strand] of strands.entries()){
    const geo=new T.BufferGeometry(), steps=14, n=strand.cols.length, count=(steps+1)*n;
    const pos=new T.BufferAttribute(new Float32Array(count*3),3), nor=new T.BufferAttribute(new Float32Array(count*3),3), tint=[],ind=[],aux=[];
    for(let i=0;i<=steps;i++){
      for(const [,c,end=c] of strand.cols){
        const soft=strand.hair||strand.flat,h=new T.Color(!soft&&i===steps-2?sun:c).lerp(new T.Color(end),i/steps);
        h.multiplyScalar(strand.hair?1:.76+.22*i/steps);tint.push(h.r,h.g,h.b);
        if(strand.hair)aux.push(.13,.6);else aux.push(.09,.12)
      }
      if(i>0)for(let k=0;k<n-1;k+=strand.hair?2:1){const a=n*i+k;ind.push(a-n,a-n+1,a,a-n+1,a+1,a)}
    }
    geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    geo.setIndex(ind);geo.setAttribute('normal',nor);
    geo.setAttribute('aux',new T.Float32BufferAttribute(aux,2));
    const m=new T.Mesh(geo,mat);
    m.frustumCulled=false;banner.add(m);
    const nodes=()=>Array.from({length:steps+1},()=>V());
    tails.push({...strand,j,pos,nor,steps,link:strand.long/steps,at:nodes(),vel:nodes(),live:false})
  }
  function drape(time,dt){
    chest.updateWorldMatrix(true,false);banner.matrix.copy(root.matrixWorld).invert();
    const core=V(0,.36,.02).applyMatrix4(chest.matrixWorld),behind=V(0,0,1).transformDirection(root.matrixWorld);
    for(const q of tails){
      const {j,at,vel,link,steps,pos,nor,cols,on,side,clear,weight}=q,n4=cols.length;
      on.updateWorldMatrix(true,false);knot.copy(q.pin).applyMatrix4(on.matrixWorld);
      const right=V(1,0,0).transformDirection(on.matrixWorld),
        outward=V(0,-.1,1).transformDirection(on.matrixWorld).addScaledVector(right,side).normalize();
      // Start from a settled shape after a cut, a new round or a scrub.
      const fresh=!q.live||!dt||at[0].distanceTo(knot)>1.5;
      if(fresh)for(let k=0;k<=steps;k++){at[k].copy(knot).addScaledVector(outward,k*link);vel[k].set(0,0,0)}
      q.live=true;
      const n=fresh?45:Math.ceil(dt*60-1e-6),h=fresh?1/60:dt/n,from=at[0].clone(),
        // Retreating slackens the cloth. It should not wrap around the neck.
        retreat=fresh?0:max(0,min(16,move.subVectors(knot,from).dot(behind)/dt));
      for(let s=1;s<=n;s++){
        const t=time-(n-s)*h;
        wind.copy(behind).multiplyScalar(2.7+.85*retreat+.6*sin(t*.93+j)+.35*sin(t*2.6+index)).addScaledVector(right,side);wind.x+=.5;
        at[0].lerpVectors(from,knot,s/n);
        for(let k=1;k<=steps;k++){
          const p=at[k],v=vel[k].clampLength(0,20),u=k/steps;
          along.subVectors(wind,v);
          const flow=along.length(),wave=min(3.4,flow)*(1.3+4.6*u)*sin(t*(5+min(5,.6*flow))-.42*k+2.1*j);
          // Light cloth: strong air drag, some gravity, a ripple across the airflow.
          move.copy(along).multiplyScalar(11);move.y-=weight-.5*wave;
          move.x+=wave*along.z/(flow||1);move.z-=wave*along.x/(flow||1);
          move.multiplyScalar(h).add(v).multiplyScalar(h).add(p);
          // Cloth resists folding, most of all where it leaves the knot.
          along.copy(at[k-1]);if(k>1)along.add(at[k-1]).sub(at[k-2]);else along.addScaledVector(outward,link);
          move.lerp(along,k>1?.12+.2/k:.6);
          flat.copy(move);
          move.sub(at[k-1]).setLength(link).add(at[k-1]);
          // Slide around the torso instead of passing through it.
          const dx=move.x-core.x,dz=move.z-core.z,r=Math.hypot(dx,dz);
          if(r<clear&&Math.abs(move.y-core.y)<.6){move.x=core.x+dx*clear/(r||1);move.z=core.z+dz*clear/(r||1)}
          move.y=max(.035,move.y);
          // Hand the momentum of each length correction back up the chain.
          vel[k-1].addScaledVector(flat.sub(move),.8/h);
          v.subVectors(move,p).divideScalar(h);p.copy(move)
        }
      }
      flat.copy(right);
      for(let k=0;k<=steps;k++){
        const u=k/steps;
        along.subVectors(at[min(steps,k+1)],at[max(0,k-1)]).normalize();
        move.set(-along.z,0,along.x);if(move.dot(flat)<0)move.negate();
        flat.lerp(move,.5).normalize();wide.crossVectors(flat,along).normalize();
        const roll=(q.flat?.2:.75)*u*sin(3.1*time-.5*k+2*j);
        // Cloth flies edge on like a flag. Hair and capes hang flat against the back.
        const lies=q.hair||q.flat,over=lies?flat:wide,through=lies?wide:flat;
        for(let m=0;m<n4;m++){
          const [o,,,deep=0,edge=0]=cols[m],h=o*q.wide*(1-q.tip*u)+edge*(1-u**4)+(q.hair?.016*u*sin(9*u+(m>>1)*.45+j*1.7):0);
          move.copy(at[k]).addScaledVector(over,h*cos(roll)).addScaledVector(through,h*sin(roll)+deep*(1-.6*u)).toArray(pos.array,3*(n4*k+m));
          if(q.hair)move.copy(through).multiplyScalar(-1).addScaledVector(over,.5*o+deep*50).normalize().toArray(nor.array,3*(n4*k+m));
          else{
            const a=cols[max(0,m-1)],b=cols[min(n4-1,m+1)];
            const slope=((b[3]||0)-(a[3]||0))*(1-.6*u)/max(.001,(b[0]-a[0])*q.wide*(1-q.tip*u));
            // Normal to the spun strip, including the changing fold across it.
            move.copy(through).multiplyScalar(cos(roll)).addScaledVector(over,-sin(roll)-slope)
              .multiplyScalar(lies?-1:1).normalize().toArray(nor.array,3*(n4*k+m))
          }
        }
      }
      pos.needsUpdate=true;nor.needsUpdate=true
    }
  }
  return {tails,drape}
}
