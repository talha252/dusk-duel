// What surrounds the celebration of a match winner. makeWorld() hands over its shapes and brushes.
function makeHonours(kit){
 const {PI,sin,cos,max,abs}=Math;
 const {V,camera,TAU,up,tmp,unit,eased,tint,add,over,gem,puff,ring,fine,disk,crescent,band,frost,teeth,faults,splash,flame,
   hearth,note,star,tick,tile,zed,half,leaf,cone,pieces,bolts,flair,fx,ground,shard,sigil,beam,flames,breaker}=kit;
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
 return {victoryEffects}
}
