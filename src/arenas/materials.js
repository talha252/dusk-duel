// Preferences are local to the display. Nothing about the chosen quality goes
// to another player. Auto favours detail on capable WebGL devices.
const sceneryKey='dusk.scenery.v1';
let sceneryChoice='auto';
try{
  const saved=globalThis.localStorage?.getItem(sceneryKey);
  if(saved==='light'||saved==='high')sceneryChoice=saved
}catch{}
function lightScenery(soft){
  const device=globalThis.navigator;
  return sceneryChoice==='light'||sceneryChoice==='auto'&&
    (soft||(device?.deviceMemory??8)<=4||(device?.hardwareConcurrency??8)<=4)
}

// A single repeating texture for the facades of one venue. A small patch in
// the first block stays clear of joints for trim, plaster and window panes.
// Use a separate seed so changing a texture cannot move anything.
function masonryAtlas(k,index){
  const {T,rand,pick}=k,n=256;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  const c=canvas.getContext('2d'),wood=[2,3,4,7].includes(index),panel=index===8||index===10;
  c.fillStyle='#efefef';c.fillRect(0,0,n,n);
  const h=wood?16:panel?64:index===1?16:32;
  for(let y=0;y<n;y+=h){
    const size=wood?256:panel?64:h*2;
    const offset=panel?0:(y/h%2)*size/2;
    for(let x=-offset;x<n;x+=size){
      c.fillStyle=pick(['#e2e2e2','#ededed','#d9d9d9','#f3f3f3','#eaeaea']);
      c.fillRect(x,y,Math.min(size,n-x),h);
      c.fillStyle=wood?'#888':'#999';
      c.fillRect(x,y,Math.min(size,n-x),1.6);c.fillRect(x,y,1.4,h);
      c.fillStyle='#fff';c.fillRect(x+1.6,y+1.6,Math.min(size,n-x)-1.6,1.15);
      if(wood)for(let j=0;j<8;j++){
        c.fillStyle=pick(['#331b0b21','#30251623','#ffffff50']);
        const u=x+rand(0,155);if(u<n)c.fillRect(u,y+rand(3,15),Math.min(90,n-u,rand(14,89)),rand(.4,1.4))
      }
    }
  }
  // Scatter highlights, pits and rough aggregate.
  for(let j=0;j<5800;j++){
    c.fillStyle=pick(['#17141a1a','#37241416','#ffffff9a']);
    c.fillRect(rand(0,n),rand(0,n),rand(.6,3),rand(.5,2))
  }
  c.fillStyle='#fff';c.fillRect(4,5,6,6);
  const tex=new T.CanvasTexture(canvas);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=2;
  return tex
}

// Project the weathering onto the dominant plane of each flat face. Avoid a
// second draw per building. The baked base shadow also reaches the CPU path.
function finishArchitecture(group,index,simple){
  const T=THREE,k=stageKit(group,index),texture=simple?null:masonryAtlas(k,index);
  group.traverse(mesh=>{
    const g=mesh.geometry,m=mesh.material;
    if(!mesh.isMesh||mesh.name==='Reflecting water'||g.index||!m?.fog||!m.vertexColors||m.transparent||m.map||
       g.attributes.position.usage===T.DynamicDrawUsage)return;
    const p=g.attributes.position.array,rgb=g.attributes.color.array;
    const uv=texture?new Float32Array(2*p.length/3):null;
    for(let j=0;j<p.length;j+=9){
      const ux=p[j+3]-p[j],uy=p[j+4]-p[j+1],uz=p[j+5]-p[j+2];
      const vx=p[j+6]-p[j],vy=p[j+7]-p[j+1],vz=p[j+8]-p[j+2];
      const a=Math.abs(uy*vz-uz*vy),b=Math.abs(uz*vx-ux*vz),c=Math.abs(ux*vy-uy*vx);
      const top=b>Math.max(a,c),span=a>c?2:0;
      const vertical=!top&&b<.075*(a+c),lit=rgb[j]>.86&&rgb[j+1]>.37;
      const jointed=vertical&&a+c>1.12&&!lit&&Math.max(Math.abs(uy),Math.abs(vy))>.63;
      for(let i=j;i<j+9;i+=3){
        const y=p[i+1];
        const shade=lit?1:top?.99:.72+.29*Math.min(1,Math.max(0,(y+.75)/5.5));
        rgb[i]*=shade;rgb[i+1]*=shade;rgb[i+2]*=shade+(1-shade)*.26;
        if(!uv)continue;
        uv[i/3*2]=jointed?p[i+span]/4:7/256;
        uv[i/3*2+1]=jointed?y/4:1-8/256
      }
    }
    if(texture){
      g.setAttribute('uv',new T.BufferAttribute(uv,2));
      m.map=texture
    }
  })
}

// Grain at several scales, mineral inclusions and worn plank grain. Work on
// a small tile once, then stamp it across the painted deck in a few passes.
function ageFloor(c,k,index,wood,lite){
  const {rand,pick,TAU}=k,n=1536;
  c.save();
  if(!lite){
    const grain=document.createElement('canvas');grain.width=grain.height=256;
    const ctx=grain.getContext('2d'),image=ctx.createImageData(256,256);
    for(let i=0;i<image.data.length;i+=4){
      const value=rand(26,231);
      image.data[i]=image.data[i+1]=image.data[i+2]=value;image.data[i+3]=255
    }
    ctx.putImageData(image,0,0);
    c.globalCompositeOperation='overlay';
    for(const [width,height,amount] of [[256,256,.16],[wood?2048:768,wood?96:768,.095],[2611,wood?360:2100,.08]]){
      c.globalAlpha=amount;
      for(let y=0;y<n;y+=height)for(let x=0;x<n;x+=width)c.drawImage(grain,x,y,width,height)
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    if(!wood&&index!==8&&index!==10){
      for(let i=0;i<106;i++){
        let x=rand(0,n),y=rand(0,n),angle=rand(0,TAU);
        c.beginPath();c.moveTo(x,y);
        for(let j=0;j<8;j++){
          angle+=rand(-.86,.86);
          x+=Math.cos(angle)*rand(2,11);y+=Math.sin(angle)*rand(2,11);c.lineTo(x,y)
        }
        c.lineWidth=rand(.6,1.65);c.strokeStyle=pick(['#1d151436','#29181527','#efe8d731']);c.stroke()
      }
    }
  }
  // A damp helipad and winter ice catch the surrounding lights.
  if(index===1||index===8){
    for(let j=0;j<10;j++){
      c.save();c.translate(rand(0,n),rand(0,n));c.scale(1,3);
      const glow=c.createRadialGradient(0,0,1,0,0,rand(68,202));
      glow.addColorStop(0,index===1?'#f6fbff61':j%2?'#ff55ba6c':'#4bdfff52');glow.addColorStop(1,'#d5e0ff00');
      c.fillStyle=glow;c.fillRect(-206,-206,412,412);c.restore()
    }
  }
  const edge=c.createRadialGradient(768,768,428,768,768,768);
  edge.addColorStop(0,'#100a1900');edge.addColorStop(.83,'#100a1924');edge.addColorStop(1,'#100a1959');
  c.fillStyle=edge;c.fillRect(0,0,n,n);c.restore()
}
function floorSurface(T,texture,index,simple){
  if(simple||index==='forge')return new T.MeshBasicMaterial({map:texture});
  const wet=index===1||index===8,wood=[2,4,7].includes(index);
  // The same map drives the very shallow relief. One texture allocation per floor.
  return new T.MeshPhongMaterial({map:texture,bumpMap:texture,bumpScale:wet?.023:wood?.041:.064,
    specular:wet?0x99aacc:wood?0x584738:0x353033,shininess:wet?29:wood?25:12,
    emissive:0x38303b,emissiveMap:texture})
}

// A seamless turbulence tile shared by the high sky and the water. Build the
// octaves once per venue so the GPU samples one field instead of evaluating
// layered noise for every pixel on each frame.
function skyField(k){
  const {T,rnd}=k,n=256,samples=new Float32Array(n*n);
  for(let dim=4,amp=.48;dim<=n;dim*=2,amp*=.55){
    const cell=Float32Array.from({length:dim*dim},()=>rnd()-.5),mask=dim-1;
    const scale=dim/n;
    for(let y=0;y<n;y++){
      const v=y*scale,y0=(v|0)*dim,y1=(((v|0)+1)&mask)*dim,t=v%1,b=t*t*(3-2*t);
      for(let x=0;x<n;x++){
        const u=x*scale,x0=u|0,x1=x0+1&mask,f=u%1,a=f*f*(3-2*f);
        const low=cell[y0+x0]*(1-a)+cell[y0+x1]*a,high=cell[y1+x0]*(1-a)+cell[y1+x1]*a;
        samples[y*n+x]+=amp*((1-b)*low+b*high)
      }
    }
  }
  const pixels=new Uint8Array(n*n*4);
  for(let j=0;j<samples.length;j++){
    const v=Math.min(255,Math.max(0,Math.round(127.5+samples[j]*350)));
    pixels[j*4]=pixels[j*4+1]=pixels[j*4+2]=v;pixels[j*4+3]=255
  }
  const texture=new T.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture
}

// Keep the original vertex colours below the ripples. A cool, soft reflection
// near the horizon and the broken path of the sun vary with the camera angle.
function waterLight(mesh,sky){
  const T=THREE,uniforms=sky.material.uniforms;
  mesh.material.dispose();
  mesh.material=new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,uniforms,
    vertexShader:`varying vec3 surface,base;
      void main(){surface=position; base=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 surface,base;
      uniform vec3 sun,disc,low;
      uniform sampler2D field;
      uniform float wind;
      void main(){
        vec3 ray=normalize(surface-cameraPosition);
        vec2 uv=surface.xz*vec2(.075,.46);
        float swell=texture2D(field,uv*.33+vec2(.009,.048)*wind).r;
        float n=texture2D(field,uv-vec2(.025,.095)*wind+swell*.14).r;
        float reflected=pow(max(0.,dot(normalize(ray.xz),sun.xz)),48.);
        float sheen=smoothstep(.39,.8,n)*reflected;
        vec3 color=mix(base*(.74+.48*swell),pow(low,vec3(2.2)),.16*n);
        color+=disc*sheen*.93;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
  })
}
