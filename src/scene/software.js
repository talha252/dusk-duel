/* Local fallback for browsers where the GPU is unavailable. It consumes the
   same 3D meshes, camera and painted textures as the WebGL renderer. */
function makeSoftwareRenderer(canvas) {
  const T=THREE, {min,max,ceil,floor,sqrt,abs,exp}=Math;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw new Error('Canvas 2D is unavailable.');
  let W=0,H=0,cx,cy,fx,fy,image,pixels,depth,wantedW,wantedH,limit=952;
  let average=0,frames=0;
  const gamma=new Uint8Array(4097);
  for(let i=0;i<=4096;i++){
    const x=i/4096;
    gamma[i]=Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055));
  }
  const channel=v=>gamma[max(0,min(4096,(v*4096+.5)|0))];
  const pack=(r,g,b)=>0xff000000|(r|0)|((g|0)<<8)|((b|0)<<16);
  const clip=v=>min(1,max(0,v));
  const smooth=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)};
  const surfaceCache=new WeakMap();
  // Keep textures in CPU memory for perspective-correct sampling.
  function surface(map){
    let s=surfaceCache.get(map);
    if(!s){
      const c=map.image;
      if(!c || !c.getContext)return null;
      const src=c.getContext('2d').getImageData(0,0,c.width,c.height);
      s={data:new Uint32Array(src.data.buffer),w:c.width,h:c.height};
      surfaceCache.set(map,s);
    }
    return s;
  }
  function resize(){
    const scale=min(1,limit/wantedW,limit*.81/wantedH,sqrt(limit*limit*.585/(wantedW*wantedH)));
    const nw=max(1,Math.round(wantedW*scale)),nh=max(1,Math.round(wantedH*scale));
    if(W===nw&&H===nh)return;
    canvas.width=W=nw;canvas.height=H=nh;
    cx=W*.5;cy=H*.5;
    image=ctx.createImageData(W,H);pixels=new Uint32Array(image.data.buffer);
    depth=new Float32Array(W*H);
  }
  function setSize(w,h){wantedW=max(1,w);wantedH=max(1,h);resize()}
  const world=new T.Matrix4(), transform=new T.Matrix4(), norm=new T.Matrix3();
  const frustum=new T.Frustum(), sun=new T.Vector3(-.298,.181,-.937).normalize();
  const sunPos=new T.Vector3(), temp=new T.Vector3(), tmpInv=new T.Matrix4();
  const opaque=[],transparent=[],shadows=[],billboards=[];
  let palette,mist,deck,near,additive=false,alphaSlopeX=0,alphaSlopeY=0;
  function collect(o){
    if(o.isSprite){billboards.push(o);return}
    if(!o.isMesh||!o.material.visible||o.material.opacity<=0)return;
    if(o.material.isShaderMaterial)return;
    if(o.frustumCulled&&!frustum.intersectsObject(o))return;
    if(o.material.map&&o.geometry.type==='CircleGeometry'){deck=o;return}
    if(o.material.map&&o.geometry.type==='PlaneGeometry'){shadows.push(o);return}
    if(o.material.transparent)transparent.push(o);else opaque.push(o);
  }
  // Horizontal scanlines intersect the deck at constant depth. Precompute
  // the ray increments for a whole row rather than a divide for every pixel.
  function backdrop(cam){
    const m=cam.matrixWorld.elements,eye=cam.position;
    const [lo,mi,hi,top,disc]=palette;
    const tex=deck&&surface(deck.material.map);
    const radius=deck?deck.geometry.parameters.radius:0;
    const r2=radius*radius,ratio=tex?tex.w/(2*radius):0;
    sunPos.copy(sun).transformDirection(cam.matrixWorldInverse);
    const face=clip(-sunPos.z),sx=cx-sunPos.x*fx/sunPos.z,sy=cy+sunPos.y*fy/sunPos.z;
    const sr=fy*.062/max(.33,face),sr2=sr*sr;
    const haze=new Float32Array(W);
    for(let x=0;x<W;x++)haze[x]=face>.15?exp(-((x-sx)**2)/(sr2*6.8)):0;
    for(let y=0,k=0;y<H;y++){
      const v=(cy-y-.5)/fy,dy=v*m[5]-m[9];
      const h=dy/sqrt(1+v*v),low=smooth(0,.175,h),high=smooth(.145,.415,h),deep=smooth(.345,.81,h);
      const mixChannel=i=>{
        const a=lo[i]+(mi[i]-lo[i])*low,b=a+(hi[i]-a)*high;
        return b+(top[i]-b)*deep
      };
      const r=mixChannel(0),g=mixChannel(1),b=mixChannel(2);
      const iny=(y-sy)**2,halo=face>.15?exp(-iny/(sr2*6.8)):0;
      const c=pack(r,g,b);
      if(halo<.004) pixels.fill(c,k,k+W);
      else for(let x=0;x<W;x++){
        const light=halo*haze[x];
        pixels[k+x]=(x-sx)*(x-sx)+iny<sr2?pack(...disc):
          pack(r+(disc[0]-r)*light,g+(disc[1]-g)*light,b+(disc[2]-b)*light);
      }
      if(tex&&dy<-.0001){
        const d=-eye.y/dy, inv=1/d;
        if(d>near&&d<60){
          const dx=d*m[0]/fx,dz=d*m[2]/fx;
          let X=eye.x+d*(m[4]*v-m[8])+(.5-cx)*dx,Z=eye.z+d*(m[6]*v-m[10])+(.5-cx)*dz;
          for(let x=0;x<W;x++,X+=dx,Z+=dz){
            if(X*X+Z*Z>r2)continue;
            const i=(X*ratio+tex.w*.5)|0,j=(Z*ratio+tex.h*.5)|0;
            pixels[k+x]=tex.data[j*tex.w+i];depth[k+x]=inv;
          }
        }
      }
      k+=W;
    }
  }
  function tint(i,c,a,add){
    const d=pixels[i],q=add?1:1-a;
    pixels[i]=pack(min(255,(d&255)*q+(c&255)*a),min(255,((d>>>8)&255)*q+((c>>>8)&255)*a),min(255,((d>>>16)&255)*q+((c>>>16)&255)*a));
  }
  // Projected translucent textures, including soft contact shadows.
  function decal(mesh,cam){
    const tex=surface(mesh.material.map);if(!tex)return;
    const mw=mesh.matrixWorld.elements,m=cam.matrixWorld.elements,eye=cam.position;
    const {width:w,height:h}=mesh.geometry.parameters;
    const inv=tmpInv.copy(mesh.matrixWorld).invert().elements;
    const opacity=mesh.material.opacity,add=mesh.material.blending===T.AdditiveBlending;
    let minX=W,minY=H,maxX=0,maxY=0;
    for(let x of [-w/2,w/2])for(let y of [-h/2,h/2]){
      temp.set(x,y,0).applyMatrix4(mesh.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      if(temp.z>=-near){minX=0;minY=0;maxX=W;maxY=H;continue}
      const u=cx-fx*temp.x/temp.z,v=cy+fy*temp.y/temp.z;
      minX=min(u,minX);maxX=max(u,maxX);minY=min(v,minY);maxY=max(v,maxY);
    }
    minX=max(0,floor(minX));minY=max(0,floor(minY));maxX=min(W,ceil(maxX));maxY=min(H,ceil(maxY));
    for(let y=minY;y<maxY;y++){
      const v=(cy-y-.5)/fy,dy=v*m[5]-m[9];if(dy>=0)continue;
      const d=(mw[13]-eye.y)/dy,dx=d*m[0]/fx,dz=d*m[2]/fx;
      let X=eye.x+d*(m[4]*v-m[8])+(minX+.5-cx)*dx,Z=eye.z+d*(m[6]*v-m[10])+(minX+.5-cx)*dz;
      for(let x=minX,k=y*W+minX;x<maxX;x++,k++,X+=dx,Z+=dz){
        const a=((X*inv[0]+Z*inv[8]+inv[12])/w+.5)*tex.w;
        const b=(.5-(X*inv[1]+Z*inv[9]+inv[13])/h)*tex.h;
        if(a<0||a>=tex.w||b<0||b>=tex.h||depth[k]===0)continue;
        const c=tex.data[floor(b)*tex.w+floor(a)];
        tint(k,c,(c>>>24)*opacity/255,add);
      }
    }
  }
  // For close-ups, interpolate each fighter's lit vertex colours over the
  // projected triangle. Tiny features use the usual single-colour path.
  const lit=new Float64Array(9),ramp=new Float64Array(9);
  function lightVertex(slot,i,colors,normal,n,sign,mat,fog){
    const x=normal[i],y=normal[i+1],z=normal[i+2];
    let nx=n[0]*x+n[3]*y+n[6]*z,ny=n[1]*x+n[4]*y+n[7]*z,nz=n[2]*x+n[5]*y+n[8]*z;
    const unit=sign/(sqrt(nx*nx+ny*ny+nz*nz)||1);
    nx*=unit;ny*=unit;nz*=unit;
    const key=max(0,-.26*nx+.52*ny-.81*nz),fill=max(0,.38*nx+.76*ny+.53*nz);
    const r=channel(colors[i]*mat.color.r*(.48+.15*ny+.86*key+.19*fill)+mat.emissive.r);
    const g=channel(colors[i+1]*mat.color.g*(.48+.14*ny+.66*key+.25*fill)+mat.emissive.g);
    const b=channel(colors[i+2]*mat.color.b*(.54+.11*ny+.52*key+.31*fill)+mat.emissive.b);
    lit[slot]=r+(mist[0]-r)*fog;lit[slot+1]=g+(mist[1]-g)*fog;lit[slot+2]=b+(mist[2]-b)*fog
  }
  // Sort triangle endpoints top to bottom, then interpolate reciprocal
  // camera-space depth across contiguous pixel spans.
  function triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,color,alpha,gradient=false){
    let swap;
    if(y0>y1){swap=x0;x0=x1;x1=swap;swap=y0;y0=y1;y1=swap;swap=z0;z0=z1;z1=swap}
    if(y0>y2){swap=x0;x0=x2;x2=swap;swap=y0;y0=y2;y2=swap;swap=z0;z0=z2;z2=swap}
    if(y1>y2){swap=x1;x1=x2;x2=swap;swap=y1;y1=y2;y2=swap;swap=z1;z1=z2;z2=swap}
    const top=max(0,ceil(y0-.5)),middle=ceil(y1-.5),bottom=min(H,ceil(y2-.5));
    if(top>=bottom)return;
    const ax=(x2-x0)/(y2-y0),az=(z2-z0)/(y2-y0);
    const part=x1-x0-(y1-y0)*ax;
    if(abs(part)<1e-6)return;
    const dzdx=(z1-z0-(y1-y0)*az)/part;
    const bx=(x1-x0)/(y1-y0),cx2=(x2-x1)/(y2-y1);
    let a=x0+(top+.5-y0)*ax,z=z0+(top+.5-y0)*az;
    for(let y=top;y<bottom;y++,a+=ax,z+=az){
      const b=y<middle?x0+(y+.5-y0)*bx:x1+(y+.5-y1)*cx2;
      const l=max(0,ceil(min(a,b)-.5)),r=min(W,ceil(max(a,b)-.5));
      let d=z+dzdx*(l+.5-a),end=y*W+r;
      if(gradient){
        const x=l+.5,v=y+.5;
        let red=ramp[0]+x*ramp[1]+v*ramp[2],green=ramp[3]+x*ramp[4]+v*ramp[5],blue=ramp[6]+x*ramp[7]+v*ramp[8];
        for(let i=y*W+l;i<end;i++,d+=dzdx,red+=ramp[1],green+=ramp[4],blue+=ramp[7]){
          if(d>=depth[i]){depth[i]=d;pixels[i]=pack(red,green,blue)}
        }
        continue
      }
      for(let i=y*W+l;i<end;i++,d+=dzdx)if(d>=depth[i]){
        if(additive)tint(i,color,clip(alpha+alphaSlopeX*(i-y*W+.5)+alphaSlopeY*(y+.5)),true);
        else if(alpha>=.999){depth[i]=d;pixels[i]=color}
        else tint(i,color,alpha,false);
      }
    }
  }
  const clipped=new Float64Array(12),source=new Float64Array(9);
  function clipTriangle(ax,ay,az,bx,by,bz,dx,dy,dz,color,alpha){
    const a=source,b=clipped;
    a[0]=ax;a[1]=ay;a[2]=az;a[3]=bx;a[4]=by;a[5]=bz;a[6]=dx;a[7]=dy;a[8]=dz;
    let n=0;
    for(let i=0,j=6;i<9;j=i,i+=3){
      const za=a[j+2],zb=a[i+2];
      if((za>=near)!==(zb>=near)){
        const t=(near-za)/(zb-za);
        b[n++]=cx+fx*(a[j]+t*(a[i]-a[j]))/near;
        b[n++]=cy-fy*(a[j+1]+t*(a[i+1]-a[j+1]))/near;b[n++]=1/near;
      }
      if(zb>=near){b[n++]=cx+fx*a[i]/zb;b[n++]=cy-fy*a[i+1]/zb;b[n++]=1/zb}
    }
    for(let i=6;i<n;i+=3)triangle(b[0],b[1],b[2],b[i-3],b[i-2],b[i-1],b[i],b[i+1],b[i+2],color,alpha);
  }
  function geometry(mesh,camera){
    const g=mesh.geometry,mat=mesh.material,attr=g.attributes;
    const e=transform.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements;
    const p=attr.position.array,index=g.index?g.index.array:null,count=index?index.length:p.length/3;
    const colors=mat.vertexColors&&attr.color?attr.color.array:null;
    const rgba=colors&&attr.color.itemSize===4;
    additive=mat.blending===T.AdditiveBlending;alphaSlopeX=alphaSlopeY=0;
    const normal=mat.isMeshLambertMaterial&&attr.normal?attr.normal.array:null;
    const n=norm.getNormalMatrix(mesh.matrixWorld).elements;
    const cr=mat.color.r,cg=mat.color.g,cb=mat.color.b;
    const er=mat.emissive?.r||0,eg=mat.emissive?.g||0,eb=mat.emissive?.b||0;
    const fog=mat.fog,opacity=mat.opacity;
    const smoothFighter=normal&&colors&&attr.aux&&!additive&&!rgba&&opacity===1;
    const px=cx/fx,py=cy/fy;
    for(let j=0;j<count;j+=3){
      const i=index?index[j]*3:j*3,k=index?index[j+1]*3:i+3,l=index?index[j+2]*3:i+6;
      const x=p[i],y=p[i+1],z=p[i+2],u=p[k],v=p[k+1],w=p[k+2],f=p[l],h=p[l+1],o=p[l+2];
      const a=-(e[2]*x+e[6]*y+e[10]*z+e[14]),b=-(e[2]*u+e[6]*v+e[10]*w+e[14]),c=-(e[2]*f+e[6]*h+e[10]*o+e[14]);
      if(a<near&&b<near&&c<near)continue;
      const X=e[0]*x+e[4]*y+e[8]*z+e[12],U=e[0]*u+e[4]*v+e[8]*w+e[12],F=e[0]*f+e[4]*h+e[8]*o+e[12];
      if((X<-px*a&&U<-px*b&&F<-px*c)||(X>px*a&&U>px*b&&F>px*c))continue;
      const Y=e[1]*x+e[5]*y+e[9]*z+e[13],V=e[1]*u+e[5]*v+e[9]*w+e[13],J=e[1]*f+e[5]*h+e[9]*o+e[13];
      if((Y<-py*a&&V<-py*b&&J<-py*c)||(Y>py*a&&V>py*b&&J>py*c))continue;
      const ia=1/a,ib=1/b,ic=1/c,xa=cx+fx*X*ia,ya=cy-fy*Y*ia,xb=cx+fx*U*ib,yb=cy-fy*V*ib,xc=cx+fx*F*ic,yc=cy-fy*J*ic;
      const area=(xb-xa)*(yc-ya)-(yb-ya)*(xc-xa);
      const cut=a<near||b<near||c<near;
      if(!cut&&(abs(area)<.051||ceil(min(ya,yb,yc)-.5)===ceil(max(ya,yb,yc)-.5)))continue;
      if(smoothFighter&&!cut&&abs(area)>10){
        const sign=area<0?1:-1,d=a+b+c,t=fog?min(.78,d*d*.00000723):0;
        lightVertex(0,i,colors,normal,n,sign,mat,t);
        lightVertex(3,k,colors,normal,n,sign,mat,t);
        lightVertex(6,l,colors,normal,n,sign,mat,t);
        for(let ch=0;ch<3;ch++){
          const ab=lit[ch+3]-lit[ch],ac=lit[ch+6]-lit[ch];
          const sx=(ab*(yc-ya)-ac*(yb-ya))/area,sy=(ac*(xb-xa)-ab*(xc-xa))/area;
          ramp[3*ch]=lit[ch]-sx*xa-sy*ya;ramp[3*ch+1]=sx;ramp[3*ch+2]=sy
        }
        triangle(xa,ya,ia,xb,yb,ib,xc,yc,ic,0,1,true);continue
      }
      let r=cr,g=cg,bv=cb,alpha=opacity;
      if(rgba){
        const ii=i/3*4,kk=k/3*4,ll=l/3*4;
        r*=(colors[ii]+colors[kk]+colors[ll])/3;
        g*=(colors[ii+1]+colors[kk+1]+colors[ll+1])/3;
        bv*=(colors[ii+2]+colors[kk+2]+colors[ll+2])/3;
        const aa=opacity*colors[ii+3],ab=opacity*colors[kk+3],ac=opacity*colors[ll+3];
        if(!cut&&additive){
          alphaSlopeX=((ab-aa)*(yc-ya)-(ac-aa)*(yb-ya))/area;
          alphaSlopeY=((ac-aa)*(xb-xa)-(ab-aa)*(xc-xa))/area;
          alpha=aa-alphaSlopeX*xa-alphaSlopeY*ya;
        }else{alphaSlopeX=alphaSlopeY=0;alpha=(aa+ab+ac)/3}
      }else if(colors){
        r*=(colors[i]+colors[k]+colors[l])/3;
        g*=(colors[i+1]+colors[k+1]+colors[l+1])/3;
        bv*=(colors[i+2]+colors[k+2]+colors[l+2])/3;
      }
      if(normal){
        const x=normal[i],y=normal[i+1],z=normal[i+2];
        let nx=n[0]*x+n[3]*y+n[6]*z,ny=n[1]*x+n[4]*y+n[7]*z,nz=n[2]*x+n[5]*y+n[8]*z;
        const inv=(area<0?1:-1)/(sqrt(nx*nx+ny*ny+nz*nz)||1);
        nx*=inv;ny*=inv;nz*=inv;
        const key=max(0,-.26*nx+.52*ny-.81*nz),fill=max(0,.38*nx+.76*ny+.53*nz);
        if(smoothFighter){
          r=r*(.48+.15*ny+.86*key+.19*fill)+er;
          g=g*(.48+.14*ny+.66*key+.25*fill)+eg;
          bv=bv*(.54+.11*ny+.52*key+.31*fill)+eb
        }else{
          r=r*(.52+.15*ny+.96*key+.19*fill)+er;
          g=g*(.52+.14*ny+.58*key+.25*fill)+eg;
          bv=bv*(.59+.11*ny+.28*key+.31*fill)+eb
        }
      }
      let R=channel(r),G=channel(g),B=channel(bv);
      if(fog){
        const d=a+b+c,t=min(.78,d*d*.00000723);
        R+=(mist[0]-R)*t;G+=(mist[1]-G)*t;B+=(mist[2]-B)*t;
      }
      const col=pack(R,G,B);
      if(cut)clipTriangle(X,Y,a,U,V,b,F,J,c,col,alpha);
      else triangle(xa,ya,ia,xb,yb,ib,xc,yc,ic,col,alpha);
    }
  }
  function sprite(o,cam){
    if(!o.material.map)return;
    const tex=surface(o.material.map);if(!tex)return;
    const p=temp.setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
    if(p.z>=-near)return;
    const d=-1/p.z,x=cx+fx*p.x*d,y=cy-fy*p.y*d,s=fy*o.scale.x*d;
    const l=max(0,ceil(x-s/2)),r=min(W,ceil(x+s/2)),end=min(H,ceil(y+s/2));
    const f=tex.w/s,a=o.material.opacity;
    for(let j=max(0,ceil(y-s/2));j<end;j++){
      const v=floor((j-y+s/2)*f)*tex.w;
      for(let i=l,k=j*W+l;i<r;i++,k++){
        if(depth[k]>d)continue;
        const c=tex.data[v+floor((i-x+s/2)*f)];
        if(c>>>24)tint(k,c,(c>>>24)*a/255,true);
      }
    }
  }
  function render(scene,camera){
    const start=performance.now();
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(world.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    fx=cx*camera.projectionMatrix.elements[0];fy=cy*camera.projectionMatrix.elements[5];near=camera.near;
    deck=null;opaque.length=transparent.length=shadows.length=billboards.length=0;
    scene.traverseVisible(collect);
    const sky=scene.userData.sky||skies[0];
    palette=[sky.low,sky.mid,sky.high,sky.top,sky.sun].map(skyRGB);mist=skyRGB(sky.haze);
    depth.fill(0);backdrop(camera);
    for(const mesh of shadows)decal(mesh,camera);
    for(const mesh of opaque)geometry(mesh,camera);
    for(const mesh of transparent)geometry(mesh,camera);
    for(const obj of billboards)sprite(obj,camera);
    ctx.putImageData(image,0,0);
    const dt=performance.now()-start;
    average=average*.92+min(100,dt)*.08;
    if(++frames>=(average>37?18:80)){
      if(average>37&&limit>612){limit=max(612,limit-112);resize()}
      else if(average<17&&limit<952){limit=min(952,limit+72);resize()}
      frames=0;
    }
  }
  return {setSize,render};
}

;
