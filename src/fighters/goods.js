// Everything the market sells. Reach and timing always stay with the fighter; only a small bonus counts, and only in matches
// with full upgrades (see market.js).
// id is what saves and messages carry, so never reuse one. price is in coins, and a match brings about a hundred.
//  weapon    a weapon as in arms.js. It follows the fighter's own moves, and those with two weapons get two.
//  hat       build(workshop,parent): the origin is where the brim sits, the head is 11.8 cm wide to each side there and ends
//            at y .085. bare leaves the hair as it is and sits on top of it, snug says how close the hair lies (1 is the skin).
//  outfit    a cut (tee, shirt, hoodie, jacket, parka, coat) with its colours, and print(angle, height, part) for a pattern.
//            build(workshop,{chest,skirt,arms,fores}) puts armor over it. arms and fores are left, right.
//  face      the origin lies between the eyes. spot moves it to the nose or the lip.
//  back      the origin lies between the shoulder blades, +z points away. cape gives the colours of a cloth instead.
//  victory   a celebration: win as in moves.js, with the scenery of the same name in world.js. at is the second for its picture.
// A build may return a function of the time that moves its parts.
// A motion with bare hands: the weapon waits on the back from the first key to the last.
const hands=(keys,options)=>motion(keys.map(([t,right,body,left,more])=>[t,right,body,left,{free:100,...more}]),options);
const goods=(()=>{
// Shapes that several goods share
const line=(f,n=14)=>Array.from({length:n+1},(_,i)=>f(i/n));
const facets=g=>{if(g.index)g=g.toNonIndexed();g.computeVertexNormals();return g};
// Height and radius 1, with a point at the far end
const crystal=(T,sides=6)=>facets(new T.LatheGeometry([[0,0],[.75,.06],[1,.28],[.62,.76],[0,1]].map(([x,y])=>new T.Vector2(x,y)),sides));
// Turns +y towards an angle around the y axis (0 is the back), and lift upwards from there
const outward=(a,lift=0)=>[Math.PI/2-lift,0,-a];
// The grip of a samurai sword: ray skin under a crossed silk cord, a cap and a collar
function hilt({rod,box,PI},cord,skin,metal,long=.38){
 rod(.025,.027,long,skin,'leather',{at:[0,.1-long/2,0]});
 for(let j=0,n=Math.round(long/.03);j<n;j++)box(.057,.01,.057,cord,'cloth',{at:[0,.1-long+.024+.03*j,0],turn:[j%2?.26:-.26,PI/4,0]});
 rod(.031,.028,.036,metal,'gold',{at:[0,.1-long,0]});rod(.031,.031,.026,metal,'gold',{at:[0,.112,0]})
}
function skull({ball,box,PI},[x,y,z],r,eye,bone=0xe9dfc6){
 ball(r,bone,'matt',{at:[x,y,z],size:[.86,.92,1]});box(r*1.02,r*.62,r*.7,bone,'matt',{at:[x,y-.72*r,z-.52*r]});
 for(const d of [-1,1]){ball(r*.3,0x120c10,'matt',{at:[x+d*.36*r,y-.08*r,z-.8*r],size:[1,1.05,.7]});ball(r*.13,eye,'glow',{at:[x+d*.36*r,y-.08*r,z-.96*r]})}
 ball(r*.13,0x120c10,'matt',{at:[x,y-.42*r,z-.9*r],size:[.8,1.3,.6]});for(let i=-2;i<3;i++)box(r*.16,r*.26,r*.1,0xf7f0dc,'gloss',{at:[x+i*.19*r,y-.98*r,z-.86*r]})
}
// The bowl of a samurai helmet with its ribs, a peak over the brow, a laced neck guard and the plates turned back at its ends
function kabuto({V,PI,sheet,tube,slab,ball},{bowl,rib,lace,rim,plate=bowl,rows=4}){
 sheet(96,12,(u,v)=>{const a=2*PI*u,b=v*PI/2,r=.139*Math.cos(b)**.72*(1+.016*Math.abs(Math.cos(8*a))**8);return V(r*Math.sin(a),-.004+.152*Math.sin(b),-r*Math.cos(a))},(u,v)=>v>.92?rim:Math.abs(Math.cos(16*PI*u))>.9?rib:bowl,'lacquer');
 ball(.017,rim,'gold',{at:[0,.15,0],size:[1,.9,1]});tube(line(t=>V(.142*Math.sin(2*PI*t),.002,-.142*Math.cos(2*PI*t)),48),.0062,rim,'gold',{sides:6});
 sheet(28,4,(u,v)=>{const a=(u-.5)*2.5,r=.141+.052*v*Math.cos(.9*a);return V(r*Math.sin(a),.012-.026*v*Math.cos(.8*a),-r*Math.cos(a))},(u,v)=>v>.8?rim:plate,'lacquer');
 for(let j=0;j<rows;j++)sheet(52,4,(u,v)=>{const a=1.15+(2*PI-2.3)*u,r=.146+.02*(j+v)+.005*(1-v);return V(r*Math.sin(a),.004-.033*j-.037*v,-r*Math.cos(a)/1.12)},(u,v)=>v>.9?rim:v<.2?plate:Math.round(u*52)%2?lace:plate,'lacquer');
 for(const d of [-1,1]){const at=[d*.143,-.012,-.078],turn=[0,PI/2-d*.62,0];slab([[-.03,-.035],[.03,-.03],[.045,.005],[.035,.045],[-.02,.05],[-.035,.0]].map(([x,y])=>[x*d,y]),.012,rim,'gold',{at,turn,bevel:.003});slab([[-.022,-.026],[.023,-.022],[.036,.005],[.027,.036],[-.014,.04],[-.026,.0]].map(([x,y])=>[x*d,y]),.0165,plate,'gloss',{at,turn,bevel:.003});ball(.009,rim,'gold',{at:[d*.152,-.006,-.09]})}
}
// A family crest: three drops in a ring, looking to the front
function crest({ring,ball},[x,y,z],r,metal,ground,tip=0){
 ball(r,ground,'gloss',{at:[x,y,z],size:[1,1,.3],turn:[tip,0,0]});ring(r,r*.16,metal,'gold',{at:[x,y,z],turn:[tip,0,0]});
 for(let i=0;i<3;i++){const a=i*2.094,u=.42*r*Math.sin(a),v=.42*r*Math.cos(a);ball(r*.3,metal,'gold',{at:[x+u,y+v*Math.cos(tip)+.3*r*Math.sin(tip),z+v*Math.sin(tip)-.3*r*Math.cos(tip)],size:[1,1,.45]})}
}
// A carved demon face, or only what lies below the height half. Returns its surface: at(angle around the head, height above the eyes).
// frown pulls the corners of the mouth down, long is the length of the horns, big the size of the teeth.
function demon({T,V,PI,sheet,tube,curve,ball,put,box},{half,skin,deep,lip,tooth,eye,brow,horn,ice,tusk=0,beak,frown=0,long=1,big=1}){
 const peak=(x,y,a,b,c,d)=>Math.exp(-(((x-a)/c)**2+((y-b)/d)**2)),mouth=u=>-.098-frown*u*u,wide=.05+.004*Math.abs(frown),
   at=(a,y)=>{
     const x=(.131-.048*Math.max(0,(-y-.05)/.1)**1.6-.012*Math.max(0,y/.1)**2)*Math.sin(a),u=Math.abs(x),low=mouth(u);
     return V(x,y,.024-(.121+.006*peak(0,y,0,-.07,1,.06)-.01*Math.max(0,y/.1)**2)*Math.max(0,Math.cos(a))**.92-.024*peak(u,y,.052,.036-.12*(.05-u),.042,.013)+.017*peak(u,y,.048,.001,.022,.012)
       -.016*peak(u,y,0,.002,.013,.03)-(beak?0:.04*peak(u,y,0,-.041,.021,.019)+.02*peak(u,y,.025,-.047,.012,.011)+.017*peak(u,y,.02,low+.024,wide,.009)+.018*peak(u,y,.01,low-.024,wide*.9,.01)-.018*peak(u,low,0,y,wide,.012)+.02*peak(u,y,0,-.146,.03,.016))
       -.02*peak(u,y,.079,-.036,.027,.026)-.0035*Math.sin(165*y+30*u)*peak(u,y,0,.078,.075,.022))
   };
 sheet(72,44,(u,v)=>{const a=(u-.5)*3.04,s=Math.abs(2*u-1),low=-.158+.062*s**3,top=half?half-.026*Math.min(1,s/.36)**1.5-.014*s*s:.112-.075*s**3.2;return at(a,top+(low-top)*v)},(u,v,p)=>{
   const x=Math.abs(p.x),y=p.y,low=mouth(x),c=new T.Color(skin);
   if(!beak&&peak(x,low,0,y,wide,.0105)>.5)return 0x160607;if(peak(x,y,.048,.001,.021,.0115)>.42)return deep;
   if(!beak&&(peak(x,y,.02,low+.022,wide,.008)>.55||peak(x,y,.01,low-.022,wide*.9,.008)>.55))return lip;
   c.lerp(new T.Color(deep),Math.min(.75,.55*peak(x,y,.05,.018,.05,.012)+.5*peak(x,y,.052,-.06,.016,.02)+(Math.sin(165*y+30*x)<-.3?.45*peak(x,y,0,.078,.075,.022):0)+.8*Math.max(0,Math.abs(u-.5)*2-.86,half?0:.05-v,v-.95)/.14));return c.lerp(new T.Color(0xffffff),.16*peak(x,y,.079,-.03,.018,.014)).getHex()
 });
 const tooth3=(a,y,l,r,up,lean=0)=>{const p=at(a,y);put(facets(ice?crystal(T,5):new T.CylinderGeometry(up?0:r,up?r:0,l,6)),tooth,'gloss',{at:[p.x,p.y+(ice?0:up?l/2:-l/2),p.z-.004],turn:[lean+(ice&&!up?PI:0),0,-Math.sign(a)*.12*Math.abs(lean)],size:ice?[r,l,r]:1})};
 if(!beak)for(let i=-4;i<5;i++){const a=i*.092,u=Math.abs(.125*Math.sin(a));tooth3(a,mouth(u)+.0115,(Math.abs(i)===3?.026:.0135)*big,.0062,false);tooth3(a+.02,mouth(u)-.012,(Math.abs(i)===2&&!tusk?.022:.011)*big,.006,true)}
 if(tusk)for(const d of [-1,1]){const p=at(d*.43,-.112);tube(curve([[p.x,p.y,p.z+.006],[p.x+d*.012,p.y+.02*tusk,p.z-.026],[p.x+d*.014,p.y+.062*tusk,p.z-.024]],10),t=>.0092*(1-t)**.7+.0008,tooth,'gloss',{sides:7})}
 if(half)return at;
 for(const d of [-1,1]){
   const p=at(d*.385,.002);ball(1,eye,'glow',{at:[p.x,p.y,p.z-.001],size:[.0175,.0092,.007],turn:[0,-d*.35,d*.42]});ball(1,0x120506,'matt',{at:[p.x-d*.002,p.y-.001,p.z-.0075],size:[.0042,.0064,.002]});
   if(brow)tube(line(t=>at(d*(.07+.72*t),.024+.034*Math.sin(2.2*t)).add(V(0,0,-.004)),14),t=>.0085*Math.sin(PI*(.18+.78*t))**.8,brow,'gloss',{sides:7});
   if(horn&&ice)for(const [o,l,r] of [[0,.2,.024],[.035,.12,.016],[-.03,.1,.014]])put(crystal(T),0,'gloss',{flat:true,paint:v=>v.y>.5?horn[0]:Math.sin(3*Math.atan2(v.x,v.z))>0?0xc4ecff:horn[1],at:[d*(.066+o),.074,-.062],size:[r,l,r],turn:[.12,0,-d*(.42+5*o)]});
   else if(horn)tube(curve([[d*.06,.07,-.074],[d*.082,.07+.05*long,-.098],[d*.112,.07+.105*long,-.085],[d*.1,.07+.16*long,-.055]],20),t=>.0205*(1-t)**.8+.001+.0011*Math.sin(66*t)*(1-t),0,'gloss',{sides:9,rest:{paint:v=>v.y>.07+.12*long?horn[1]:horn[0]}})
 }
 return at
}
// Armor. body gives a point out of the chest: a is the angle around it (0 is the front), y the height above the hips.
const body=(V,a,y,out=0)=>{const w=y<.46?.214+.12*y:.27-1.1*(y-.46)**1.45,q=.85,x=Math.sin(a),c=Math.cos(a);return V(Math.sign(x)*Math.abs(x)**q*(w+out),y,-Math.sign(c)*Math.abs(c)**q*((c<0?.178:.186)-.35*Math.max(0,y-.46)+out))};
// The surface of a smooth breastplate, which bulges a little
const plate=(V,a,y,lift=0)=>{const k=Math.sin(Math.PI*Math.min(1,Math.max(0,(y-.09)/.43)));return body(V,a,y,.022+.012*k+.01*Math.max(0,Math.cos(a))**6*k+lift)};
// The parts of a suit share a style: lac is the lacquer, lace the cords, rim the edges, glow makes those shine.
function cuirass({V,PI,sheet,tube,box},on,{lac,lace,rim,plain,glow}){
 const metal=glow?'glow':'gold';
 if(plain)sheet(72,16,(u,v)=>{const a=2*PI*u;return plate(V,a,.09+.43*v)},(u,v)=>v<.05||v>.96?rim:lac,'lacquer');
 else for(let j=0;j<6;j++)sheet(96,3,(u,v)=>body(V,2*PI*u,.56-.075*j-.088*v,.02+.01*v),(u,v)=>v>.88?rim:v<.12?lac:Math.round(u*96)%3===1?lace:lac,'lacquer');
 for(const y of [.095,.525])tube(line(t=>body(V,2*PI*t,y,.026),56),.007,rim,metal,{sides:6});
 for(const d of [-1,1]){tube(line(t=>V(d*(.13+.012*Math.sin(PI*t)),.52+.115*Math.sin(PI*t),-.205+.4*t),16),.019,lac,'gloss',{sides:8});box(.045,.02,.02,rim,metal,{at:[d*.13,.53,-.212]})}
}
function collar({V,PI,sheet},{lac,lace,rim}){
 for(let j=0;j<3;j++)sheet(48,3,(u,v)=>{const a=2*PI*u,r=.112+.026*(j+v);return V(r*Math.sin(a),.69-.02*j-.03*v-.012*j*Math.max(0,Math.cos(a)),.01-r*1.02*Math.cos(a))},(u,v)=>v>.88?rim:Math.round(u*48)%2?lace:lac,'lacquer')
}
// Wide plates that hang from the shoulders
function shoulders({V,PI,sheet,tube,bake},on,{lac,lace,rim,rows,wide=1,flare=.02,glow}){
 on.arms.forEach((g,i)=>{
   const d=i?1:-1,at=(j,u,v)=>{const a=d*PI/2+(u-.5)*2.15*wide,r=.13+flare*(j+v)*.6+.008*v;return V(d*.018+r*1.02*Math.sin(a),.088-.062*j-.07*v+.012*Math.cos((u-.5)*PI)*(j?0:1-v),-r*1.12*Math.cos(a))};
   sheet(20,5,(u,v)=>{const p=at(0,u,0);return V(p.x*(.35+.65*v)+d*.012*(1-v),p.y+.034*(1-v*v),p.z*(.45+.55*v))},(u,v)=>v>.85?rim:lac,'lacquer');
   for(let j=0;j<rows;j++)sheet(30,3,(u,v)=>at(j,u,v),(u,v)=>v>.88||j===rows-1&&(u<.03||u>.97)?rim:v<.12?lac:Math.round(u*30)%3===1?lace:lac,'lacquer');
   tube(line(t=>at(rows-1,t,1),20),.0055,rim,glow?'glow':'gold',{sides:5});bake(g)
 })
}
// Laced plates around the hips
function tassets({V,PI,sheet,bake},{skirt},{lac,lace,rim,rows}){
 for(let k=0;k<7;k++)for(let j=0;j<rows;j++)sheet(9,3,(u,v)=>{const a=(k+.5)*2*PI/7+PI+(u-.5)*.8,r=.03*(j+v);return V((.228+r)*Math.sin(a),.05-.058*j-.066*v,(.182+r)*Math.cos(a))},(u,v)=>v>.88||u<.05||u>.95?rim:v<.12?lac:Math.round(u*9)%3===1?lace:lac,'lacquer');
 bake(skirt)
}
function bracers({V,PI,T,sheet,put,bake},on,{lac,rim,spikes,ice}){
 on.fores.forEach((g,i)=>{
   const d=i?1:-1;sheet(26,6,(u,v)=>{const a=2*PI*u;return V((.073-.017*v+.004*Math.cos(6*a))*Math.sin(a),-.095-.18*v,(.076-.017*v+.004*Math.cos(6*a))*Math.cos(a))},(u,v)=>v<.1||v>.9||Math.abs(v-.5)<.05?rim:lac,'lacquer');
   for(let j=0;j<3;j++){const y=-.125-.052*j;if(spikes!=null)put(facets(new T.CylinderGeometry(0,.015,.06-.008*j,5)),spikes,'gloss',{at:[d*(.092-.006*j),y,.02],turn:[0,0,-d*1.25]});else ice?.(.075-.012*j,.017,[d*(.06-.004*j),y,.01],[0,0,-d*1.2],j)}bake(g)
 })
}
// A sash knotted at the side
function sash({V,PI,sheet,tube,curve,ball},on,color){
 sheet(48,4,(u,v)=>{const a=2*PI*u;return body(V,a,.13-.075*v,.045+.006*Math.sin(PI*v)+.003*Math.sin(5*a+9*v))},(u,v)=>new THREE.Color(color).multiplyScalar(.6+.6*Math.abs(Math.sin(7*v+3*Math.sin(2*PI*u)))).getHex(),'cloth');
 ball(.032,color,'cloth',{at:[-.13,.09,-.235],size:[1,.9,.7]});for(const [x,l] of [[-.15,.3],[-.105,.24]])tube(curve([[-.13,.09,-.24],[x,-.03,-.27],[x-.02,.09-l,-.25]],10),t=>.013+.01*t,color,'cloth',{sides:5})
}
// A pair of feathered wings that beat slowly
function wings({T,ball,tube,curve,bake,PI},g,{tones,bone,size,glow}){
 const sides=[-1,1].map(d=>{
   const h=new T.Group(),stuff=glow?'glow':'cloth';h.position.set(d*.05,.1,.02);h.scale.setScalar(size);g.add(h);
   for(let i=0;i<11;i++){const u=i/10,l=.15+.24*Math.sin(PI*(.22+.62*u)),x=.5-.42*u,y=.3-.12*u-.16*u*u;ball(1,tones[1],stuff,{at:[d*(x+.1),y-l*.66,.028+.01*(i%3)],size:[.047,l,.009],turn:[0,0,d*(.62-.56*u)],paint:v=>v.y>.35-.12*(i%2)?tones[0]:v.y<-.62+.1*(i%2)?tones[2]:glow&&i%2?0xff9a34:tones[1]});
     ball(1,tones[0],stuff,{at:[d*(x*.86+.07),y-.05,.014],size:[.045,.13,.016],turn:[0,0,d*(.8-.5*u)],paint:v=>v.y<-.5?tones[1]:tones[0]})}
   tube(curve([[0,0,0],[d*.14,.24,.01],[d*.34,.35,.02],[d*.56,.27,.03]],12),t=>.034*(1-t)+.012,bone,glow?'glow':'cloth',{sides:9});bake(h);return h
 });
 return t=>sides.forEach((h,i)=>{const d=2*i-1;h.rotation.y=d*(-.34-.24*Math.sin(2.3*t));h.rotation.z=d*.08*Math.sin(2.3*t+.6)})
}
// A flag that waves from its upper edge: paint(u,v) from the top left, wide and high in metres
function flag({T,V,bake,sheet,lite},g,[x,y,z],wide,high,paint){
 const h=new T.Group();h.position.set(x,y,z);g.add(h);sheet(44,88,(u,v)=>V(-wide*u,-high*v,0),paint,'cloth');const p=bake(h).geometry.attributes.position,rest=p.array.slice();
 return t=>{for(let i=0;i<p.count;i++){const u=-rest[3*i]/wide,v=-rest[3*i+1]/high;p.setZ(i,(.02+.075*v)*Math.sin(3.6*t-5*v-2.4*u)*(.35+.65*u))}p.needsUpdate=true}
}
return [
 // Weapons
 {slot:'weapon',id:'bokken',name:'Oak Bokken',price:120,long:1.3,tip:.07,trail:[.4,1],voice:'wood',build({V,rod,edge,ring,bake,PI},g){
   rod(.024,.028,.4,0x8a5a2c,'wood',{at:[0,-.1,0]});for(let j=0;j<7;j++)ring(.027,.0048,j%3===1?0xe6d3a0:0x5a1c1c,'cloth',{at:[0,.05+.011*j,0],turn:[PI/2,0,0]});
   edge(line(t=>V(0,.1+1.2*t,.07*t*t)),t=>t<.93?.062:.062*(1-t)/.07+.004,.046,0xe0b070,0x9a6430,'wood');return bake(g,'Blade')
 }},
 {slot:'weapon',id:'kanabo',name:'Oni Kanabo',price:380,hue:0xff9a5c,long:1.16,trail:[.62,1.9],voice:'iron',build({T,put,rod,ring,lathe,bake,PI},g){
   rod(.022,.026,.42,0x7a1a16,'cloth',{at:[0,-.04,0]});for(let j=0;j<9;j++)ring(.0265,.005,0x2a0c0c,'cloth',{at:[0,-.2+.04*j,0],turn:[PI/2+.2,0,0]});ring(.03,.009,0xc89a4a,'gold',{at:[0,-.285,0],turn:[0,PI/2,0]});
   const r=y=>.05+.036*(y-.24)/.86;
   put(facets(new T.CylinderGeometry(.086,.05,.86,8)),0x34363f,'steel',{at:[0,.67,0]});
   for(const y of [.25,.53,.81,1.09])rod(r(y)+.008,r(y)+.006,.035,0xb88636,'gold',{at:[0,y,0]});lathe([[.086,1.1],[.07,1.14],[.03,1.165],[0,1.17]],0x34363f,'steel');
   for(let j=0;j<8;j++)for(let i=0;i<8;i++){const a=(i+.5*(j%2))*PI/4,y=.31+.105*j,q=r(y)+.012;if([.53,.81].some(b=>Math.abs(y-b)<.035))continue;put(facets(new T.CylinderGeometry(0,.017,.05,4)),0xc4c9d2,'steel',{at:[q*Math.sin(a),y,q*Math.cos(a)],turn:outward(a)})}
   put(facets(new T.CylinderGeometry(0,.03,.09,4)),0xc4c9d2,'steel',{at:[0,1.2,0]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'moonsplitter',name:'Moonsplitter',price:440,hue:0xdfe9ff,long:1.54,tip:.13,trail:[.3,1.1],voice:'steel',build(w,g){
   const {V,PI,slab,edge,tube,curve,bake}=w,at=t=>V(0,.14+1.42*t,.13*t*t),wide=t=>t<.92?.08:.08*(1-t)/.08;
   hilt(w,0xe8edf6,0x1b2338,0xc6d2e4,.5);
   const arc=(r,x)=>line(t=>{const a=PI*(.62+1.76*t);return [x+r*Math.sin(a),.108+r*Math.cos(a)]},16);slab([...arc(.105,0),...arc(.086,.034).reverse()],.03,0xdfe8f4,'gold',{bevel:.004});
   edge(line(at,20),wide,.032,0xffffff,0x7f93b4);edge(line(t=>at(t*.97).add(V(0,0,-.016+.005*Math.sin(70*t))),40),t=>wide(t*.97)*.42,.0335,0xffffff,0xeaf3ff);
   for(let j=0;j<4;j++)tube(curve([[0,-.4,0],[.012*(j-1.5),-.5,.03],[.02*(j-1.5),-.66-.03*j,.045]],8),t=>.007*(1-.4*t),j%2?0x3f64b8:0xe8edf6,'cloth',{sides:5});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'viper',name:'Viper Kris',price:480,hue:0x9df05a,long:1.32,trail:[.4,1.7],voice:'hook',build(w,g){
   const {V,PI,ball,edge,tube,curve,blaze,bake}=w,at=t=>V(0,.13+1.22*t,.05*Math.sin(5.5*PI*t)*(1-.45*t));
   hilt(w,0x1d4a2a,0x0f1712,0xb99a3e);
   edge(line(at,44),t=>.094*(1-t)**.4+.003,.032,0xe8ffd2,0x2c6b3a);for(const s of [-1,1])tube(line(t=>at(.03+.8*t).add(V(s*.0165,0,.004)),40),t=>.004*(1-.5*t),0x9dff4a,'glow',{sides:4});
   // The snake winds round the grip and lifts its head over the guard
   tube(line(t=>{const a=PI*(.4+4.2*t),r=.036+.03*Math.max(0,t-.8)*5;return V(r*Math.sin(a),-.22+.36*t,-r*Math.cos(a))},60),t=>.013+.006*t,0,'gloss',{sides:7,rest:{paint:v=>Math.sin(150*v.y+3*Math.atan2(v.x,v.z))>.2?0x1c5a2c:0x5fae3e}});
   ball(.03,0x3f8f3a,'gloss',{at:[0,.15,-.085],size:[.95,.7,1.45]});for(const d of [-1,1])ball(.0065,0xffd23d,'glow',{at:[d*.022,.163,-.1]});for(const d of [-1,1])tube(curve([[d*.01,.14,-.125],[d*.01,.115,-.13]],3),t=>.004*(1-t)+.0006,0xfff6e0,'gloss',{sides:5});
   bake(g,'Blade');return blaze(g,t=>at(.15+.85*t).add(V(0,0,-.03)),{n:9,size:.036,rise:-.42,speed:.75,wild:.004,side:.004,colors:[0xf2ffc0,0x8fe83e,0x2f8a1e]})
 }},
 {slot:'weapon',id:'nightfall',name:'Nightfall',price:560,hue:0xa06bff,long:1.36,trail:[.32,1.5],voice:'steel',build(w,g){
   const {V,slab,edge,bake}=w,at=t=>V(0,.13+1.23*t,.02*t);
   hilt(w,0x3a2a5e,0x08070c,0x6f648c);
   slab([[-.07,.095],[-.06,.075],[.06,.075],[.13,.05],[.1,.1],[.07,.125],[-.06,.125]],.075,0x17131f,'steel',{bevel:.006});
   edge(line(at),t=>t<.86?.085:.085*(1-t)/.14,.034,0x3d2f60,0x15111d);edge(line(t=>at(t).add(V(0,0,-.037*(t<.86?1:(1-t)/.14)))),t=>t<.88?.017:.017*(1-t)/.12,.016,0xf0e2ff,0x8a4dff,'glow');
   // Chips along the back, like broken black glass
   for(let j=0;j<8;j++)slab([[-.03,.24+.115*j],[-.078+.012*(j%3),.345+.115*j],[-.03,.335+.115*j]],.018,j%2?0x1a1426:0x0d0a14,'gloss',{bevel:.003});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'spine',name:'Spine Cleaver',price:780,hue:0xffe2b0,long:1.4,trail:[.4,1.9],voice:'wood',build(w,g){
   const {T,V,PI,put,rod,ring,ball,slab,edge,bake}=w,bone=[0xf0e7d0,0xcfc09a];
   rod(.024,.028,.34,0x3d2219,'leather',{at:[0,-.08,0]});for(let j=0;j<8;j++)ring(.0275,.005,0x6e3a24,'leather',{at:[0,-.21+.036*j,0],turn:[PI/2+.25,0,0]});skull(w,[0,-.29,0],.045,0xff4a2a);
   for(let j=0;j<11;j++){
     const y=.13+.102*j,k=1-.05*j;ball(.052*k,bone[j%2],'matt',{at:[0,y,0],size:[.75,.8,1.05]});ball(.034*k,0x4a1512,'gloss',{at:[0,y+.05,0],size:[.8,1,1]});
     slab([[.02,y-.05*k],[.17*k,y+.055],[.13*k,y+.065],[.02,y+.05*k]],.026*k,bone[(j+1)%2],'matt',{bevel:.006});put(facets(new T.CylinderGeometry(0,.02*k,.13*k,5)),bone[0],'matt',{at:[0,y+.03,.075*k],turn:[.95,0,0]});
     for(const d of [-1,1])put(facets(new T.CylinderGeometry(0,.014*k,.07*k,5)),bone[1],'matt',{at:[d*.05*k,y+.012,0],turn:[0,0,-d*1.1]})
   }
   edge(line(t=>V(0,1.2+.24*t,-.05*t+.09*t*t)),t=>.085*(1-t)**.7+.002,.034,0xfff8e6,0xb9a67e,'matt');return bake(g,'Blade')
 }},
 {slot:'weapon',id:'glaive',name:'Dragon Glaive',price:920,hue:0xffc65a,long:1.5,trail:[.64,1.7],voice:'iron',build(w,g){
   const {T,PI,curve,tube,edge,slab,rod,ring,ball,put,bake}=w,gold=0xe2a93c;
   rod(.02,.022,1.86,0x8a1712,'gloss',{at:[0,-.05,0]});for(let j=0;j<8;j++)ring(.0245,.0065,0x1a1214,'cloth',{at:[0,-.12+.034*j,0],turn:[PI/2,0,.2]});for(const y of [-.5,.42,.62])rod(.028,.028,.05,gold,'gold',{at:[0,y,0]});rod(.024,.002,.16,gold,'gold',{at:[0,-1.05,0],turn:[PI,0,0]});
   edge(curve([[0,1.0,0],[0,1.14,-.035],[0,1.3,-.03],[0,1.44,.04],[0,1.52,.16]],20),t=>.2*Math.sin(PI*(.22+.78*t))**.8+.002,.034,0xffffff,0x7e92a8);
   // The dragon that holds the blade in its jaws
   const scaly={rest:{paint:v=>Math.sin(120*v.y+5*Math.atan2(v.x,v.z))>.25?0xb87a22:v.y>1.12?0xffd37a:gold}};
   tube(curve([[0,.7,0],[0,.82,.004],[0,.93,-.03],[0,1.02,-.075],[0,1.1,-.11],[0,1.17,-.125]],26),t=>.026+.034*Math.sin(PI*Math.min(1,.1+1.05*t))**1.3,0,'gold',{sides:12,...scaly});tube(curve([[0,.88,.02],[0,.98,.062],[0,1.07,.088],[0,1.13,.092]],12),t=>.036*(1-.62*t),0,'gold',{sides:10,...scaly});
   for(const d of [-1,1]){
     ball(.022,gold,'gold',{at:[d*.038,1.0,-.088],size:[.8,1.3,.9]});ball(.012,0xff3a1c,'glow',{at:[d*.05,1.004,-.094]});ball(.013,gold,'gold',{at:[d*.018,1.165,-.142]});
     tube(curve([[d*.034,.95,-.07],[d*.07,.9,-.02],[d*.085,.89,.08],[d*.075,.95,.17],[d*.06,1.05,.2]],16),t=>.0165*(1-t)**.8+.0015,0xf6e3b0,'gloss',{sides:8});tube(curve([[d*.026,1.14,-.13],[d*.08,1.15,-.19],[d*.1,1.08,-.23],[d*.085,1.0,-.25]],12),t=>.0052*(1-.75*t),0xffe39a,'gold',{sides:5});
     for(let i=0;i<4;i++){put(facets(new T.CylinderGeometry(0,.0065,.036-.004*i,5)),0xfff6e0,'gloss',{at:[d*.026,1.14-.036*i,-.083+.022*i],turn:[PI/2+.3,0,0]});put(facets(new T.CylinderGeometry(0,.0055,.028,5)),0xfff6e0,'gloss',{at:[d*.018,1.115-.036*i,.062-.012*i],turn:[-PI/2-.3,0,0]})}
     for(let i=0;i<4;i++)slab([[0,-.018],[-.1+.012*i,-.045-.02*i],[0,.02]],.008,i%2?0xd8231a:0x9a120e,'cloth',{bevel:.002,at:[d*(.03+.006*i),.93-.035*i,.02],turn:[0,d*.45,0]})
   }
   for(let i=0;i<9;i++)tube(curve([[0,.78,0],[.05*Math.sin(i*2.1),.7,.05*Math.cos(i*2.1)],[.06*Math.sin(i*2.1+.4),.52-.02*(i%3),.06*Math.cos(i*2.1+.4)+.02]],8),t=>.012*(1-.55*t),i%2?0xd8231a:0x9a120e,'cloth',{sides:5});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'reaper',name:'Soul Reaper',price:980,hue:0x5df0a8,long:1.3,trail:[.6,2.2],voice:'soul',build(w,g){
   const {V,PI,curve,tube,edge,ring,rod,blaze,bake}=w,back=curve([[0,1.03,.06],[0,1.2,-.06],[0,1.26,-.28],[0,1.17,-.54],[0,.94,-.78]],24),n=back.length-1,wide=t=>.17*(1-t)**.62+.004;
   tube(curve([[0,-.62,.09],[0,-.36,.02],[0,0,0],[0,.45,0],[0,.8,.035],[0,1.1,.04]],22),t=>.024-.003*Math.abs(Math.sin(19*t)),0x241a24,'wood');for(let j=0;j<8;j++)ring(.0265,.006,0x5e5866,'cloth',{at:[0,-.13+.036*j,0],turn:[PI/2+.2,0,0]});
   for(const [y,z] of [[.55,.006],[.72,.026],[-.42,.034]])rod(.031,.031,.03,0xb9a67e,'matt',{at:[0,y,z]});
   edge(back,wide,.034,0x9fe8c4,0x1b1c25);edge(back.map((p,i)=>{const t=i/n,q=back[Math.min(n,i+1)].clone().sub(back[Math.max(0,i-1)]).normalize();return p.clone().add(V(0,q.z,-q.y).multiplyScalar(.45*wide(t)))}),t=>.02*(1-t)**.4+.002,.014,0xf0fff4,0x3cf09a,'glow');
   skull(w,[0,1.1,.0],.075,0x6dffb0);for(const d of [-1,1])tube(curve([[d*.05,1.15,.02],[d*.1,1.2,.06],[d*.1,1.28,.12]],8),t=>.014*(1-t)+.001,0x2b2430,'gloss',{sides:6});
   bake(g,'Blade');return blaze(g,t=>back[Math.floor((.12+.8*t)*n)].clone(),{n:18,size:.13,rise:.28,speed:.7,wild:.05,colors:[0xeafff2,0x4df0a4,0x0b6a4c]})
 }},
 {slot:'weapon',id:'frostfang',name:'Frostfang',price:1500,hue:0x7fe4ff,long:1.42,trail:[.32,1.9],voice:'ice',build(w,g){
   const {T,V,PI,put,edge,ball,blaze,bake}=w,ice=[0xffffff,0xd9f6ff,0xa6e0fa,0x66bcec,0x3488cc],
     shard=(l,r,at,turn=[0,0,0],k=0)=>put(crystal(T),0,'gloss',{at,turn,size:[r*.62,l,r],flat:true,paint:v=>ice[Math.floor((Math.atan2(v.x,v.z)/PI+1)*3+(v.y>.5?1:v.y>.2?0:2)+k)%5]});
   hilt(w,0x2b5486,0xe2eef6,0xc4d8e6);shard(.6,.075,[0,.1,0],[0,0,0],1);shard(1.12,.066,[0,.32,-.006]);
   for(let j=0;j<8;j++){const s=j%2?1:-1;shard(.3-.018*j,.036-.002*j,[0,.2+.115*j,s*.028],[s*(.5-.02*j),0,0],j)}
   for(let j=0;j<7;j++){const a=j*2*PI/7;shard(.15,.03,[0,.1,0],outward(a,.35),j)}
   edge(line(t=>V(0,.26+1.14*t,-.05*(1-t)-.004)),t=>.014*(1-t)+.002,.012,0xffffff,0x9ff0ff,'glow');ball(.022,0xc9fbff,'glow',{at:[0,.125,0],size:[1.7,1,1.7]});
   bake(g,'Blade');return blaze(g,t=>V(0,.2+1.15*t,-.02),{n:20,size:.11,rise:-.24,speed:.5,wild:.05,side:.045,colors:[0xffffff,0xc4f1ff,0x74cdf5]})
 }},
 {slot:'weapon',id:'stormcutter',name:'Stormcutter',price:1700,hue:0x9db8ff,long:1.44,trail:[.3,1.8],voice:'storm',build(w,g){
   const {V,PI,edge,slab,box,ball,ring,arcs,bake}=w;
   hilt(w,0x2f367c,0x0f111d,0x93a2cc);
   // Two blades and the storm between them
   for(const s of [-1,1])edge(line(t=>V(0,.17+(s<0?1.27:1.12)*t,s*(.052+.03*Math.sin(PI*t)-.03*t**5)),20),t=>t<.84?.056:.056*(1-t)/.16+.002,.034,...(s<0?[0xffffff,0x3d467c]:[0x3d467c,0xffffff]));
   slab([[0,.08],[.1,.1],[.17,.2],[.1,.18],[.05,.22],[-.05,.22],[-.1,.18],[-.17,.2],[-.1,.1]],.044,0x2a2f58,'steel',{bevel:.008});ball(.034,0xe4f2ff,'glow',{at:[0,.158,0],size:[1.05,1,1]});ring(.038,.007,0x93a2cc,'gold',{at:[0,.158,0],turn:[0,PI/2,0]});
   for(let i=0;i<5;i++)for(const s of [-1,1])for(const d of [-1,1])box(.005,.05,.009,0x86b4ff,'glow',{at:[d*.0165,.36+.16*i,s*(.056+.027*Math.sin(PI*(.15+.13*i)))],turn:[s*.5,0,0]});
   bake(g,'Blade');return arcs(g,line(t=>V(0,.2+1.14*t,0),9),{n:3,wild:.045,width:.016})
 }},
 {slot:'weapon',id:'hellfire',name:'Hellfire Katana',price:1900,hue:0xff7a1c,long:1.44,tip:.1,trail:[.3,1.9],voice:'fire',build(w,g){
   const {V,PI,slab,edge,tube,ball,blaze,bake}=w,at=t=>V(0,.14+1.3*t,.1*t*t),end=t=>t<.88?1:(1-t)/.12;
   hilt(w,0xc22a12,0x0d090b,0x54362a);
   slab(line(t=>{const i=Math.round(t*15),a=i*PI/8+(i%2?0:.24),r=i%2?.06:.12;return [r*Math.sin(a),r*Math.cos(a)]},15),.022,0x2a1c1c,'steel',{at:[0,.095,0],turn:[0,0,PI/2],bevel:.005});ball(.014,0xffb02e,'glow',{at:[.032,.112,0]});ball(.014,0xffb02e,'glow',{at:[-.032,.112,0]});
   edge(line(at,20),t=>.092*end(t),.038,0x4a2016,0x0f0a0c);edge(line(t=>at(t).add(V(0,0,-.038*end(t))),20),t=>.026*end(t),.022,0xfff6c4,0xff7212,'glow');
   for(const s of [-1,1])tube(line(t=>at(.03+.84*t).add(V(s*.0185,0,.006+.013*Math.sin(21*t)+.007*Math.sin(47*t+s))),44),t=>.0042*(1-.5*t),0xff5a10,'glow',{sides:4});
   bake(g,'Blade');return blaze(g,t=>at(.04+.95*t).add(V(0,0,-.03)),{n:34,size:.15,rise:.3,side:.024})
 }},
 {slot:'weapon',id:'voideater',name:'Void Eater',price:2600,hue:0xb060ff,long:1.48,trail:[.3,2.2],voice:'soul',build(w,g){
   const {T,V,slab,tube,ball,blaze,bake,curve}=w,front=[[.1,.2],[.125,.42],[.098,.52],[.135,.76],[.103,.88],[.12,1.1],[.07,1.32],[0,1.48]],rear=[[-.055,1.28],[-.085,1.1],[-.07,.88],[-.1,.74],[-.076,.52],[-.098,.4],[-.085,.2]];
   hilt(w,0x54308a,0x0b0812,0x8f74bc,.48);
   for(const s of [-1,1])slab([[0,.085],[s*.1,.07],[s*.2,.12],[s*.25,.27],[s*.17,.2],[s*.08,.18],[0,.2]],.05,0x2a1f3c,'steel',{bevel:.01});
   slab([...front,...rear],.044,0x17111f,'steel',{bevel:.013});slab([[.05,.24],[.062,.5],[.05,.9],[.02,1.24],[-.03,.9],[-.045,.5],[-.045,.24]],.05,0x2c2040,'steel',{bevel:.006});
   tube(front.map(([f,y])=>V(0,y,-f-.002)),.0065,0xc98bff,'glow',{sides:5});
   for(const s of [-1,1]){for(const [f,b] of [[.03,.012],[-.028,-.02],[.004,.03]])tube(curve([[s*.026,.42,-.2*f],[s*.026,.6,-f],[s*.026,.78,-b],[s*.0245,1.02,-f*.5]],16),t=>.0045*(1-t)+.0005,0xa24dff,'glow',{sides:4});ball(.052,0x120a1c,'gloss',{at:[s*.012,.34,0],size:[.42,1.15,.92]});ball(.042,0xf4d8ff,'glow',{at:[s*.018,.34,0],size:[.42,1.05,.8]})}
   bake(g,'Blade');
   // It looks for its next meal.
   const eye=new T.Group();g.add(eye);for(const s of [-1,1]){ball(.024,0x8a22ff,'glow',{at:[s*.029,.34,0],size:[.42,1,1]});ball(.018,0x0a0410,'matt',{at:[s*.0325,.34,0],size:[.4,1.15,.4]})}bake(eye);
   const burn=blaze(g,t=>V(0,.22+1.2*t,-.09+.05*t),{n:26,size:.14,rise:.28,speed:.8,wild:.05,colors:[0xf0d8ff,0x9a3cff,0x3a1078]});
   return t=>{burn(t);eye.position.set(0,.008*Math.sin(.9*t),.013*Math.sin(2.1*Math.sin(.7*t)))}
 }},
 // Helmets
 {slot:'hat',id:'kasa',name:'Ronin Kasa',price:100,build({V,PI,sheet,ring,rod,tube,curve,ball,bake},g){
   const at=(u,v)=>{const a=2*PI*u,r=.01+.345*v;return V(r*Math.sin(a),.2-.2*v**.86+.006*Math.sin(24*a)*v,-r*Math.cos(a)/1.2)};
   sheet(96,16,at,(u,v)=>(Math.floor(48*u)+Math.floor(16*v))%2?0xb98d4c:Math.floor(16*v)%5===4?0x6b4a22:0xd2a963,'wood');
   tube(line(t=>at(t,1),72),.0075,0x3a2414,'leather',{sides:6});for(const v of [.3,.62])tube(line(t=>at(t,v).add(V(0,.003,0)),60),.004,0x4a2f1a,'cloth',{sides:5});
   ball(.02,0x7a1a16,'cloth',{at:[0,.206,0]});
   for(const d of [-1,1])tube(curve([[d*.13,.05,-.02],[d*.127,-.06,-.02],[d*.09,-.17,-.055],[0,-.215,-.07]],10),.0052,0x7a1a16,'cloth',{sides:5});bake(g)
 }},
 {slot:'hat',id:'jingasa',name:'Iron Jingasa',price:180,build(w,g){
   const {V,PI,sheet,tube,ball,bake}=w;
   const at=(u,v)=>{const a=2*PI*u,r=.004+.262*v,lift=.018*Math.max(0,Math.cos(2*a))*v*v;return V(r*Math.sin(a),.152*(1-v**1.5)+.004+lift,-r*Math.cos(a)/1.16)};
   sheet(64,14,at,(u,v)=>v>.93?0xc8963a:Math.abs(((u*8)%1)-.5)>.47?0x3a3c46:0x1a1b22,'gloss');sheet(64,3,(u,v)=>at(u,1-.35*v).add(V(0,-.007,0)),0x6e1414,'gloss');
   ball(.018,0xe2a93c,'gold',{at:[0,.158,0],size:[1,.7,1]});crest(w,[0,.082,-.158],.034,0xe2a93c,0x1a1b22,-.72);
   for(const d of [-1,1])tube(line(t=>V(d*(.128-.03*t),.04-.21*t,-.02-.05*t*t),8),.005,0x9a1a16,'cloth',{sides:5});bake(g)
 }},
 {slot:'hat',id:'horns',name:'Oni Horns',price:300,bare:true,build({V,curve,tube,ring,ball,bake,PI},g){
   for(const d of [-1,1]){
     const p=curve([[d*.07,.03,-.05],[d*.105,.1,-.07],[d*.15,.18,-.06],[d*.155,.27,-.03],[d*.12,.36,-.02]],24);
     tube(p,t=>.032*(1-t)**.8+.0015+.0016*Math.sin(60*t)*(1-t),0,'gloss',{sides:10,rest:{paint:v=>{const t=(v.y-.03)/.33;return t<.12?0x4a0f0c:t<.45?0x7a1812:t<.75?0x2a1214:0x120b0f}}});ring(.034,.006,0xc8963a,'gold',{at:[d*.083,.052,-.056],turn:[PI/2-.35,0,-d*.45]});
   }bake(g)
 }},
 {slot:'hat',id:'viking',name:'Raider Helm',price:380,build({V,PI,sheet,lathe,ring,ball,box,tube,curve,rod,bake},g){
   sheet(40,10,(u,v)=>{const a=2*PI*u,b=v*PI/2,r=.136*Math.cos(b)**.8;return V(r*Math.sin(a),-.006+.15*Math.sin(b),-r*Math.cos(a))},(u,v)=>Math.abs(((u*4+.125)%1)-.125)<.045?0x8a5f28:Math.floor(u*40)%2?0x6a707c:0x787f8c,'steel');
   ring(.136,.014,0x9a6c2e,'gold',{at:[0,.004,0],turn:[PI/2,0,0]});for(let i=0;i<12;i++){const a=i*PI/6;ball(.008,0xe0b45c,'gold',{at:[.148*Math.sin(a),.005,.148*Math.cos(a)]})}
   box(.03,.1,.02,0x8a5f28,'gold',{at:[0,-.035,-.137],turn:[.06,0,0]});ball(.02,0x6a707c,'steel',{at:[0,.147,0],size:[1,1.6,1]});
   for(const d of [-1,1]){tube(curve([[d*.12,.055,0],[d*.2,.075,-.005],[d*.255,.14,-.02],[d*.262,.235,-.035]],22),t=>.034*(1-t)**.75+.0015,0,'gloss',{sides:10,rest:{paint:v=>Math.abs(v.x)>.25&&v.y>.17?0x2a2018:Math.sin(140*v.x+90*v.y)>.4?0xcdb98d:0xe9dcb8}});rod(.036,.04,.03,0x9a6c2e,'gold',{at:[d*.135,.056,0],turn:[0,0,-d*1.35]})}bake(g)
 }},
 {slot:'hat',id:'crescent',name:'Crescent Kabuto',price:520,build(w,g){
   kabuto(w,{bowl:0x1d2230,rib:0x4a5470,lace:0x2f5ac0,rim:0xd9a441});const {PI,slab,ball,bake}=w;
   // The long moon of the one-eyed dragon
   const arc=thin=>line(t=>{const a=PI*(.56+1.78*t),r=.215-thin*Math.sin(PI*t)**.75;return [r*Math.sin(a),r*Math.cos(a)]},26);
   slab([...arc(0),...arc(.068).reverse().slice(1,-1)],.009,0xffcf5a,'gold',{bevel:.0025,at:[0,.225,-.135],turn:[0,PI/2,0]});ball(.022,0xffcf5a,'gold',{at:[0,.055,-.142],size:[1.2,1,.5]});bake(g)
 }},
 {slot:'hat',id:'stag',name:'Stag Kabuto',price:840,build(w,g){
   kabuto(w,{bowl:0x17171c,rib:0x3a3a44,lace:0x7a1a16,rim:0xc8963a});const {curve,tube,ball,bake}=w,horn=(p,r)=>tube(curve(p,14),t=>r*(1-.8*t)+.001,0,'wood',{sides:8,rest:{paint:v=>Math.sin(70*v.x+110*v.y+40*v.z)>.5?0x5a3b20:0x7d5530}});
   for(const d of [-1,1]){horn([[d*.09,.07,-.07],[d*.15,.17,-.1],[d*.2,.29,-.06],[d*.18,.42,-.02],[d*.22,.52,0]],.019);horn([[d*.138,.15,-.095],[d*.13,.22,-.16],[d*.14,.29,-.18]],.013);horn([[d*.195,.27,-.07],[d*.26,.33,-.09],[d*.285,.42,-.09]],.013);horn([[d*.187,.39,-.03],[d*.13,.45,-.02],[d*.115,.52,-.03]],.011);ball(.026,0xc8963a,'gold',{at:[d*.09,.07,-.072],size:[1,.8,1]})}
   crest(w,[0,.078,-.142],.042,0xe2a93c,0x17171c);bake(g)
 }},
 {slot:'hat',id:'beastskull',name:'Beast Skull',price:900,build(w,g){
   const {V,PI,sheet,ball,tube,curve,put,T,blaze,bake}=w,bone=0xe6dabd,old=0xb39d72,peak=(x,y,a,b,c,d)=>Math.exp(-(((x-a)/c)**2+((y-b)/d)**2));
   // Upper skull of something big. The fighter looks out from under its teeth.
   sheet(48,22,(u,v)=>{const a=2*PI*u,b=v*PI,k=Math.sin(b),f=Math.max(0,Math.cos(a)),x=(.152-.05*f**2)*k**.8*Math.sin(a),z=-(.15+.13*f**3)*k*Math.cos(a),y=.05+.125*Math.cos(b);return V(x,Math.max(-.012+.018*f,y-.055*f**3*(1-v)*1.6),z)},(u,v,p)=>{const x=Math.abs(p.x);return peak(x,p.z,.07,-.12,.028,.034)*(p.y>.02)>.45?0x1a0f10:peak(x,p.z,.018,-.25,.01,.018)>.5?0x1a0f10:Math.sin(60*p.x+90*p.z)*Math.sin(75*p.y)>.55?old:bone},'matt');
   for(const d of [-1,1]){
     ball(.03,0x120a0c,'matt',{at:[d*.07,.072,-.132],size:[.9,.8,.8]});ball(.0105,0xff3a1a,'glow',{at:[d*.072,.078,-.15]});tube(curve([[d*.03,.098,-.17],[d*.07,.118,-.145],[d*.115,.098,-.1]],8),.013,bone,'matt',{sides:7});
     const horn=curve([[d*.1,.11,-.02],[d*.18,.17,.03],[d*.26,.14,.08],[d*.275,.05,.05],[d*.235,.0,-.02],[d*.21,.03,-.07]],30);tube(horn,t=>.04*(1-t)**.7+.002+.0022*Math.sin(75*t)*(1-t),0,'gloss',{sides:10,rest:{paint:v=>v.z<-.02&&v.y<.06?0x1a1416:0x4a3a30}});
     for(let i=0;i<6;i++){const t=i/5;put(facets(new T.CylinderGeometry(.0105-.0008*i,0,.05-.004*(i%3)+(i===1?.022:0),5)),0xfbf4e0,'gloss',{at:[d*(.022+.085*t**.8),-.012,-.268+.17*t**1.5]})}
   }bake(g);return blaze(g,t=>V((t<.5?-1:1)*.072,.08,-.15),{n:6,size:.05,rise:.1,speed:1.1,side:.004,wild:.01,colors:[0xffc08a,0xff3a1a,0x7a1010]})
 }},
 {slot:'hat',id:'sunlord',name:'Sun Kabuto',price:1040,build(w,g){
   kabuto(w,{bowl:0x8e1512,rib:0xe2a93c,lace:0x1a1114,rim:0xf0bc4a,plate:0x8e1512});const {PI,slab,ball,ring,bake}=w;
   for(let i=0;i<13;i++){const a=(i-6)*.255,l=i%2?.2:.29,q=(r,o)=>[r*Math.sin(a+o),r*Math.cos(a+o)];slab([q(.055,-.11),q(.055,.11),q(l*.8,.035),q(l,0),q(l*.8,-.035)],.008,i%2?0xffdf86:0xf0b03a,'gold',{bevel:.0025,at:[0,.1,-.132],turn:[0,PI/2,0]})}
   ball(.062,0xd8241a,'gloss',{at:[0,.1,-.135],size:[1,1,.32]});ring(.062,.008,0xf0bc4a,'gold',{at:[0,.1,-.137]});
   for(const d of [-1,1])for(let i=0;i<4;i++)slab([[0,0],[.13-.018*i,.1+.03*i],[.155-.02*i,.16+.02*i],[.07,.09],[0,.05]].map(([x,y])=>[x*d,y]),.008,i%2?0xffdf86:0xe2a93c,'gold',{bevel:.0025,at:[d*.105,.02+.012*i,-.05+.022*i],turn:[0,PI/2+d*.35,0]});bake(g)
 }},
 {slot:'hat',id:'embercrown',name:'Crown of Embers',price:1600,bare:true,build(w,g){
   const {T,V,PI,lathe,put,ball,ring,blaze,bake}=w,r=.128,peaks=11;
   lathe([[r,.0],[r+.008,.004],[r+.012,.03],[r+.004,.056],[r-.006,.054],[r-.008,.0]],0,'steel',{flat:true,paint:v=>Math.sin(9*Math.atan2(v.x,v.z)+40*v.y)>.86?0xff6a18:0x1f1a1e});
   for(let i=0;i<peaks;i++){const a=PI+i*2*PI/peaks,h=i%2===0?.17-.05*Math.min(1,Math.abs(i>5?peaks-i:i)/4):.075;put(facets(new T.CylinderGeometry(0,.03,h,4)),i%2?0x2c2529:0x1a1519,'steel',{at:[r*1.03*Math.sin(a),.045+h/2,r*1.03*Math.cos(a)],turn:[.14*Math.cos(a),0,-.14*Math.sin(a)],size:[1,1,.62]});ball(.0085,0xff9a2e,'glow',{at:[(r+.013)*Math.sin(a),.03,(r+.013)*Math.cos(a)]})}
   ring(r+.004,.0045,0xff7a1c,'glow',{at:[0,.055,0],turn:[PI/2,0,0]});bake(g);
   return blaze(g,t=>{const a=t*2*PI;return V(r*Math.sin(a),.05,r*Math.cos(a))},{n:30,size:.13,rise:.26,speed:1.1,side:0})
 }},
 {slot:'hat',id:'dragonhelm',name:'Dragon Kabuto',price:2000,build(w,g){
   kabuto(w,{bowl:0x14251f,rib:0x2f6a4c,lace:0xd9a441,rim:0xf0bc4a,rows:5});const {T,V,PI,sheet,ball,tube,curve,put,slab,blaze,bake}=w,gold=0xf0b03a,dark=0xb0741e;
   // A golden dragon lies along the bowl and looks over the brow
   sheet(24,16,(u,v)=>{const a=2*PI*u,wide=.056+.012*Math.sin(PI*v)-.024*v;return V(wide*Math.sin(a),.168-.045*v*v-.012*v+wide*.72*Math.cos(a),-.05-.2*v)},(u,v)=>Math.sin(40*v)*Math.sin(2*PI*u*6)>.25?dark:gold,'gold');
   ball(.045,gold,'gold',{at:[0,.112,-.25],size:[1,.62,.9]});ball(.034,0x7a1210,'gloss',{at:[0,.088,-.235],size:[1.1,.4,1.1]});slab([[.13,.052],[.25,.058],[.275,.072],[.25,.08],[.13,.075]],.07,gold,'gold',{bevel:.01});
   for(const d of [-1,1]){
     ball(.014,0xff4a1c,'glow',{at:[d*.043,.158,-.17]});tube(curve([[d*.02,.182,-.2],[d*.05,.186,-.165],[d*.066,.17,-.12]],8),.0105,gold,'gold',{sides:7});ball(.009,0x3a1a0c,'matt',{at:[d*.018,.128,-.285]});
     for(let i=0;i<4;i++)put(facets(new T.CylinderGeometry(.0065,0,.03+(i===0?.014:0),5)),0xfff6e0,'gloss',{at:[d*(.018+.01*i),.095,-.278+.024*i]});for(let i=0;i<3;i++)put(facets(new T.CylinderGeometry(0,.0055,.024,5)),0xfff6e0,'gloss',{at:[d*(.022+.004*i),.092,-.262+.03*i]});
     tube(curve([[d*.045,.2,-.09],[d*.09,.27,-.05],[d*.1,.33,.05],[d*.075,.4,.12]],18),t=>.021*(1-t)**.8+.0015,0,'gloss',{sides:8,rest:{paint:v=>v.y>.34?0x2a1a10:Math.sin(160*v.y)>.3?0xd9c79a:0xf2e4c0}});tube(curve([[d*.075,.255,-.06],[d*.13,.28,-.06],[d*.15,.33,-.05]],8),t=>.011*(1-t)+.001,0xf2e4c0,'gloss',{sides:6});
     tube(curve([[d*.036,.115,-.275],[d*.1,.09,-.3],[d*.15,.13,-.27],[d*.185,.1,-.2]],16),t=>.005*(1-.75*t),0xffdf86,'gold',{sides:5});
     for(let i=0;i<4;i++)slab([[0,-.02],[.1-.012*i,.035+.028*i],[0,.026]].map(([x,y])=>[-x,y]),.007,i%2?0xd8231a:0xa3130f,'gloss',{bevel:.002,at:[d*(.06+.004*i),.165+.012*i,-.1+.02*i],turn:[0,d*.55,0]})
   }
   for(let i=0;i<6;i++)slab([[.03,0],[-.035,.075-.006*i],[-.03,0]],.008,i%2?0xd8231a:0xf0b03a,'gold',{bevel:.002,at:[0,.2-.004*i-(i>3?.012*(i-3)**2:0),-.13+.05*i]});
   bake(g);return blaze(g,t=>V(0,.1,-.29-.04*t),{n:7,size:.055,rise:.13,speed:1.3,side:.018})
 }},
 // A few hats just for fun
 {slot:'hat',id:'simit',fun:true,name:'Simit',price:90,bare:true,build({ring,ball,bake,PI},g){
   ring(.128,.037,0xb0601c,'gloss',{at:[0,.045,0],turn:[PI/2,0,0],paint:v=>Math.sin(9*Math.atan2(v.y,v.x)+60*v.z)>.2?0xc87a2c:0x9a4c14});
   for(let i=0;i<90;i++){const a=i*2.4,b=-.3+2.2*((i*.618)%1),r=.128+.038*Math.cos(b);ball(.0062,i%3?0xf6e3b4:0xe6c98a,'matt',{at:[r*Math.sin(a),.045+.038*Math.sin(b),r*Math.cos(a)],size:[.8,.6,1.4]})}bake(g)
 }},
 {slot:'hat',id:'cone',fun:true,name:'Traffic Cone',price:140,build({lathe,box,bake},g){
   box(.31,.022,.31,0xe8501c,'gloss',{at:[0,.002,0]});
   lathe(Array.from({length:13},(_,i)=>[.122-.0083*i,.012+.03*i]),0,'gloss',{flat:true,paint:v=>v.y>.12&&v.y<.2||v.y>.27&&v.y<.33?0xf7f6f2:0xff5f1f});lathe([[.022,.37],[0,.372]],0x5a1c08,'matt');bake(g)
 }},
 {slot:'hat',id:'duck',fun:true,name:'Rubber Duck',price:160,bare:true,build({ball,bake},g){
   ball(.078,0xffd21f,'gloss',{at:[0,.135,.01],size:[1,.78,1.22]});ball(.05,0xffd21f,'gloss',{at:[0,.222,-.045]});ball(.03,0xffd21f,'gloss',{at:[0,.165,.1],size:[.8,.7,1],turn:[-.6,0,0]});
   for(const d of [-1,1]){ball(.04,0xf6bf10,'gloss',{at:[d*.07,.14,.02],size:[.35,.7,1.2]});ball(.0095,0x101014,'gloss',{at:[d*.026,.235,-.085]});ball(.0035,0xffffff,'glow',{at:[d*.0285,.239,-.0925]})}
   for(const y of [-.006,.006])ball(.026,0xf0701c,'gloss',{at:[0,.215+y,-.098],size:[1,.28,1.05]});bake(g)
 }},
 {slot:'hat',id:'melon',fun:true,name:'Melon Helmet',price:220,build({lathe,ring,bake,PI},g){
   lathe(Array.from({length:10},(_,i)=>[.15*Math.cos(i*PI/18)**.8,-.02+.185*Math.sin(i*PI/18)]),0,'gloss',{flat:true,paint:v=>Math.sin(9*Math.atan2(v.x,v.z)+1.4*Math.sin(60*v.y))>.15?0x1f6b2a:0x67b84a});
   ring(.143,.0085,0xf2f6dc,'gloss',{at:[0,-.022,0],turn:[PI/2,0,0]});ring(.131,.009,0xe8384f,'gloss',{at:[0,-.02,0],turn:[PI/2,0,0]});bake(g)
 }},
 {slot:'hat',id:'disco',fun:true,name:'Disco Head',price:900,snug:.6,build({T,put,rod,bake,PI},g){
   const h=new T.Group();h.position.set(0,-.055,-.008);h.scale.set(1,1,.86);g.add(h);
   const n=lite=>lite?1:3,geo=new T.SphereGeometry(.205,n()*9,n()*6).toNonIndexed();geo.computeVertexNormals();
   put(geo,0,'steel',{flat:true,paint:v=>{const k=Math.abs(Math.sin(Math.floor((Math.atan2(v.x,v.z)/PI+1)*13.5)*12.9+Math.floor(v.y*57)*78.2)*43758)%1;return k>.86?0xffffff:k>.6?0xcfe2ff:k>.3?0x9fb6d8:0xd8c4ff}});rod(.02,.026,.04,0xd6dee2,'steel',{at:[0,.21,0]});bake(h);
   return t=>h.rotation.y=.9*t
 }},
 // Masks
 {slot:'face',id:'blindfold',name:'Blind Master',price:90,build({V,PI,sheet,tube,curve,bake},g){
   const at=(u,v)=>{const a=2*PI*u;return V((.1255+.002*Math.sin(3*a+9*v))*Math.sin(a),.004+.026*(1-2*v)*(1-.25*Math.sin(a)**2)+.01*Math.max(0,-Math.cos(a)),.118-(.176+.006*Math.sin(PI*v))*Math.cos(a))};
   sheet(64,6,at,(u,v)=>{const k=.5+.5*Math.sin(26*v+9*Math.sin(2*PI*u));return k>.72?0x1d1c22:v<.1||v>.9?0x111014:0x2f2d35},'cloth');
   for(const s of [-1,1])tube(curve([[s*.012,.01,.3],[s*.035,-.03,.325],[s*.05,-.13,.31],[s*.06,-.2,.33]],10),t=>.012*(1-.4*t),0x2f2d35,'cloth',{sides:5});bake(g)
 }},
 {slot:'face',id:'tsuba',name:'Tsuba Eyepatch',price:130,build({PI,put,T,ring,ball,box,bake},g){
   const at=[-.047,-.001,-.058],turn=[0,.2,0];
   put(new T.CylinderGeometry(.036,.036,.008,24),0x1b1a20,'steel',{at,turn:[PI/2,0,.2]});ring(.036,.0045,0xd9a441,'gold',{at,turn});for(let i=0;i<4;i++){const a=PI/4+i*PI/2;ball(.0085,0x070608,'matt',{at:[at[0]+.021*Math.sin(a),.021*Math.cos(a),-.062+.004*Math.sin(a)],size:[1,1,.4]})}box(.008,.02,.006,0xd9a441,'gold',{at:[-.047,-.001,-.064],turn});
   ring(.1245,.0045,0x17161d,'leather',{at:[0,.018,.118],turn:[PI/2-.1,.1,0],size:[1,1.36,1]});bake(g)
 }},
 {slot:'face',id:'shroud',name:'Shadow Wrap',price:160,build(w,g){
   const {V,PI,sheet,tube,curve,bake}=w;
   sheet(56,16,(u,v)=>{const a=(u-.5)*2*PI,x=Math.abs((u-.5)*2),y=.0-.185*v-.012*Math.min(1,3*x)*(1-v),f=Math.max(0,Math.cos(a)),n=Math.exp(-((a/.24)**2))*Math.exp(-(((y+.04)/.03)**2)),r=.0042*Math.sin(34*v+5*Math.sin(2*a)+2*a);
     return V((.13-.02*v**2+r)*Math.sin(a),y,.118-(.21-.03*Math.max(0,v-.55)*2+r)*(f>0?1:.82)*Math.cos(a)-.028*n)},(u,v)=>{const k=Math.sin(34*v+5*Math.sin(4*PI*(u-.5))+4*PI*(u-.5));return v<.05?0x3a3f57:k>.55?0x353a52:k<-.5?0x13151f:0x232739},'cloth');
   for(const s of [-1,1])tube(curve([[s*.015,-.03,.29],[s*.05,-.06,.33],[s*.05,-.2,.35],[s*.07,-.3,.37]],10),t=>.016*(1-.5*t),0x232739,'cloth',{sides:5});bake(g)
 }},
 {slot:'face',id:'menpo',name:'Iron Menpo',price:340,build(w,g){
   const at=demon(w,{half:-.004,skin:0x24262e,deep:0x0c0d12,lip:0xb23122,tooth:0xe9c25a,frown:1.2}),{V,tube,curve,sheet,bake}=w;
   for(const d of [-1,1])for(let i=0;i<7;i++)tube(curve([at(d*(.09+.05*i),-.064),at(d*(.2+.08*i),-.07-.004*i).add(V(0,0,-.012)),at(d*(.36+.1*i),-.094-.009*i).add(V(d*.006,0,-.012))],8),t=>.0042*(1-.8*t),i%2?0xf4f1ea:0xc9c6c0,'cloth',{sides:5});
   for(let j=0;j<3;j++)sheet(30,3,(u,v)=>{const a=(u-.5)*2.5;return V((.1+.014*(j+v))*Math.sin(a),-.155-.026*j-.03*v,.012-(.118+.012*(j+v))*Math.cos(a))},(u,v)=>v>.85?0xd9a441:Math.round(u*30)%2?0xb23122:0x24262e,'lacquer');bake(g)
 }},
 {slot:'face',id:'bonejaw',name:'Bone Jaw',price:390,build(w,g){
   const at=demon(w,{half:-.044,skin:0xe6dabd,deep:0x5a4326,lip:0xb39d72,tooth:0xfffaf0,frown:-2.2,big:1.7}),{V,tube,curve,ball,bake}=w;
   for(const d of [-1,1]){tube(curve([at(d*.46,-.078),at(d*.7,-.07),at(d*.95,-.062),at(d*1.2,-.06)].map(p=>p.add(V(0,0,-.002))),10),t=>.0105*Math.sin(Math.PI*(.2+.8*t))+.001,0xe6dabd,'matt',{sides:7});tube(curve([at(d*.62,-.12),at(d*.7,-.1),at(d*.66,-.085)],6),t=>.0022*(1-t)+.0004,0x3a2a18,'matt',{sides:4});ball(.012,0x3a2a18,'matt',{at:at(d*.95,-.092).toArray(),size:[1.4,1,.5]})}bake(g)
 }},
 {slot:'face',id:'karasu',name:'Crow Tengu',price:720,build(w,g){
   const {V,PI,sheet,slab,bake}=w,at=demon(w,{skin:0x232a44,deep:0x0c0f1c,lip:0x232a44,eye:0xffc21f,brow:0x0c0f1c,beak:true});
   // The beak opens a little below a hooked tip.
   for(const [o,l,r,c] of [[0,.2,.046,0xe8a62c],[1,.15,.034,0xb8741a]])sheet(22,12,(u,v)=>{const a=2*PI*u,k=(1-v)**.62+.02;return V(r*k*Math.sin(a),-.034-o*.03-(o?.03:.07)*v**2.4+(o?.5:.82)*r*k*Math.cos(a),-.098-l*v)},(u,v)=>v>.86?0x2a1a10:Math.abs(Math.cos(2*PI*u))<.12?0x8a5414:c);
   for(const d of [-1,1]){for(let i=0;i<9;i++){const p=at(d*(.42+.12*i),.062-.014*i);slab([[0,-.014],[.07+.012*(i%3),.012],[0,.016]].map(([x,y])=>[-x,y]),.006,i%2?0x2f3a63:0x141a2e,'cloth',{bevel:.0015,at:[p.x+d*.004,p.y,p.z],turn:[.5-.2*i,d*(.55+.03*i),0]})}
     for(let i=0;i<4;i++){const p=at(d*(.1+.17*i),.084-.004*i);slab([[0,-.012],[.05,.03+.012*i],[.004,.014]].map(([x,y])=>[-x,y]),.006,i%2?0x2f3a63:0x141a2e,'cloth',{bevel:.0015,at:[p.x,p.y,p.z],turn:[.0,d*.35,0]})}}
   bake(g)
 }},
 {slot:'face',id:'oni',name:'Crimson Oni',price:800,build(w,g){demon(w,{skin:0xb5191a,deep:0x3d0708,lip:0x6e0f10,tooth:0xffe7a8,eye:0xffc93a,brow:0xe2a93c,horn:[0xf4e6c4,0x6b4a22],tusk:1});w.bake(g)}},
 {slot:'face',id:'hannya',name:'Hannya',price:880,build(w,g){demon(w,{skin:0xeadfc8,deep:0x8a4a34,lip:0xb5241c,tooth:0xf0b83a,eye:0xffc93a,brow:0x2a1c18,horn:[0xf0d9a0,0x9a6a24],long:1.35,frown:-4.2,big:1.15});w.bake(g)}},
 {slot:'face',id:'frostoni',name:'Frozen Oni',price:1400,build(w,g){
   demon(w,{skin:0x9fdcf4,deep:0x1f4f8c,lip:0x3f86c6,tooth:0xffffff,eye:0xf2ffff,brow:0xeafaff,horn:[0xffffff,0x4fa8e2],ice:true,tusk:1.15});w.bake(g);
   return w.blaze(g,t=>w.V(.1*(t-.5),-.1,-.13),{n:12,size:.075,rise:-.13,speed:.55,wild:.05,side:.01,colors:[0xffffff,0xc4f1ff,0x74cdf5]})
 }},
 {slot:'face',id:'demonking',name:'Demon King',price:1900,build(w,g){
   const at=demon(w,{skin:0x1c1416,deep:0x070405,lip:0x3a1410,tooth:0xffd9a0,eye:0xfff0a0,brow:0x3a1c14,horn:[0x2a1c1c,0xff5a14],long:1.5,tusk:1.3}),{V,tube,curve,blaze,bake}=w;
   for(const d of [-1,1])for(const way of [[[.2,.1],[.3,.07],[.24,.05]],[[.95,.03],[.75,-.01],[.82,-.05],[.62,-.08]],[[.62,.09],[.72,.05],[1.05,.07]],[[1.2,-.05],[.98,-.09],[1.02,-.13]],[[.12,-.13],[.3,-.15]],[[.33,-.045],[.55,-.05],[.6,-.03]]])tube(curve(way.map(([a,y])=>at(d*a,y).add(V(d*.001,0,-.001))),10),t=>.0034*(1-.6*t),0xff6416,'glow',{sides:4});
   bake(g);return blaze(g,t=>{const d=t<.5?-1:1;return V(d*(.044+.012*Math.sin(40*t)),.004,-.106)},{n:14,size:.07,rise:.13,speed:1.2,wild:.012,side:.004})
 }},
 // Armor
 {slot:'outfit',id:'gi',name:'Training Gi',price:160,cut:'jacket',cloth:0xe9e6dc,fold:0x8f8d92,light:0xffffff,lining:0xcfcac0,pants:0xe2dfd4,plate:0xcfcac0,band:0x2b2b33,guard:0x2b2b33,boot:0x2b2b33,knit:[[-1,0xf4f1e8]],build(w,on){sash(w,on,0x17171c);w.bake(on.chest)}},
 {slot:'outfit',id:'ronin',name:'Ronin Robe',price:260,cut:'coat',cloth:0x2c3350,fold:0x10131f,light:0x5a648c,lining:0x5a1a1c,pants:0x2a2b36,plate:0x3a3230,band:0x8a6a3a,guard:0x3a2a22,boot:0x2b2420,knit:[[-1,0x8d8478]],
   build(w,on){const {V,sheet,bake}=w;sash(w,on,0x7a1a16);
     // A straw cape against the rain, worn over one shoulder
     sheet(60,5,(u,v)=>{const a=-3.5+3.2*u,r=.16+.2*v+.012*Math.sin(60*u)*v;return V(r*Math.sin(a),.655-.05*v-.17*v*v-.02*Math.sin(37*u)*v,.01-r*.82*Math.cos(a))},(u,v)=>Math.round(u*60)%2?0x9a7a42:v>.9?0x5a431f:0xcaa565,'cloth');bake(on.chest)}},
 {slot:'outfit',id:'shinobi',name:'Shinobi Garb',price:440,cut:'hoodie',cloth:0x1c1e2a,fold:0x07080d,light:0x3f445c,lining:0x5a1216,pants:0x16171f,plate:0x23252f,band:0x6b7080,guard:0x23252f,boot:0x121318,
   print:(a,y,part)=>part==='arm'&&y<-.17?((Math.floor(a*9+100)+Math.floor(y*60+100))%2?0x3a3e52:0x0c0d13):null,
   build(w,on){const {PI,box,slab,bake}=w;sash(w,on,0x9a1a1c);
     // Throwing knives across the chest, steel on the shoulders and forearms
     for(let i=0;i<5;i++){const x=.115-.058*i,y=.475-.062*i,z=-.196+.9*x*x;slab([[-.011,.0],[.011,.0],[.013,.03],[0,.075],[-.013,.03]].map(([a,b])=>[a,-b]),.008,0xc4cad6,'steel',{bevel:.002,at:[x,y,z],turn:[0,PI/2,.0]});box(.012,.05,.012,0x7a1a16,'cloth',{at:[x,y+.028,z]});box(.05,.024,.016,0x3a2a22,'leather',{at:[x,y-.012,z-.003],turn:[0,0,-.8]})}
     bake(on.chest);shoulders(w,on,{lac:0x23252f,lace:0x7a1a16,rim:0x8b91a4,rows:2,wide:.86});bracers(w,on,{lac:0x2f3342,rim:0x8b91a4})}},
 {slot:'outfit',id:'ashigaru',name:'Ashigaru Plate',price:480,cut:'shirt',cloth:0x39405a,fold:0x161a28,light:0x6a7498,pants:0x2f3346,plate:0x23262f,band:0xb0803a,guard:0x23262f,boot:0x23201e,
   build(w,on){cuirass(w,on,{lac:0x2b2e38,rim:0xb0803a,lace:0x3f5a9a,plain:true});crest(w,[0,.41,-.232],.058,0xe2b04a,0x2b2e38);w.bake(on.chest);shoulders(w,on,{lac:0x2b2e38,lace:0x3f5a9a,rim:0xb0803a,rows:3,wide:.9});tassets(w,on,{lac:0x2b2e38,lace:0x3f5a9a,rim:0xb0803a,rows:3});bracers(w,on,{lac:0x2b2e38,rim:0xb0803a})}},
 {slot:'outfit',id:'crimson',name:'Crimson Samurai',price:920,cut:'shirt',cloth:0x1d1a20,fold:0x08070a,light:0x3f3844,pants:0x1f1b22,plate:0x8e1512,band:0xe2a93c,guard:0x6e100e,boot:0x1b1614,
   build(w,on){const style={lac:0xa81814,lace:0x17141a,rim:0xe2a93c};cuirass(w,on,style);crest(w,[0,.44,-.236],.052,0xf0bc4a,0x17141a);collar(w,style);w.bake(on.chest);shoulders(w,on,{...style,rows:5});tassets(w,on,{...style,rows:4});bracers(w,on,style)}},
 {slot:'outfit',id:'shogun',name:'Black Shogun',price:1080,cut:'shirt',cloth:0x5a1216,fold:0x24070a,light:0x9a2a2c,pants:0x4a1014,plate:0x15151a,band:0xe2a93c,guard:0x15151a,boot:0x15120f,
   build(w,on){const style={lac:0x17171d,lace:0xc8963a,rim:0xf0bc4a},{V,PI,tube,ball,sheet,bake}=w;cuirass(w,on,{...style,plain:true});collar(w,style);
     // Two golden dragons meet over the heart
     for(const d of [-1,1])tube(line(t=>{const a=d*(.12+.95*t),y=.45-.3*t+.045*Math.sin(9*t+.4);return plate(V,a,y,.004)},40),t=>.0125*Math.sin(PI*Math.min(1,.12+.88*t))**.6+.001,0,'gold',{sides:7,rest:{paint:v=>Math.sin(160*v.x+190*v.y)>.2?0xc8862a:0xffcf5a}});
     ball(.024,0xe0251a,'gloss',{at:[0,.455,-.25],size:[1,1,.6]});
     // A black fur collar
     sheet(90,7,(u,v)=>{const a=2*PI*u,t=PI*(v*1.1-.05),k=.013*Math.sin(41*a+5*v)+.01*Math.sin(67*a+11*v),b=.5-.5*Math.cos(a);return V((.168+.02*b+(.045+k)*Math.sin(t))*Math.sin(a),.625+.028*b+(.045+k)*Math.cos(t),.012-(.155+.02*b+(.045+k)*Math.sin(t))*Math.cos(a))},(u,v)=>Math.round(u*90)%2?0x0d0c10:0x2e2a34,'cloth');
     bake(on.chest);shoulders(w,on,{...style,rows:4,flare:.05});tassets(w,on,{...style,rows:4});bracers(w,on,style)}},
 {slot:'outfit',id:'bonelord',name:'Bonelord Armor',price:1160,cut:'hoodie',cloth:0x2a1f22,fold:0x0e090b,light:0x564248,lining:0x120c0e,pants:0x201719,plate:0xcdbd98,band:0x5a3a24,guard:0xcdbd98,boot:0x1d1412,
   build(w,on){const {V,tube,curve,ball,slab,put,T,bake}=w,bone=0xe9dfc6,old=0xbfae84;
     for(const d of [-1,1])for(let i=0;i<6;i++)tube(line(t=>{const a=d*(.1+1.5*t),y=.5-.066*i-.05*Math.sin(2*t)+.03*t;return V((.264-.004*i)*Math.sin(a),y,-(.236-.012*(i>3?i-3:0))*Math.cos(a))},18),t=>.0145*(1-.35*t),i%2?old:bone,'matt',{sides:7});
     for(let i=0;i<7;i++)ball(.022,i%2?old:bone,'matt',{at:[0,.51-.052*i,-.244+.004*i],size:[1,.95,.7]});skull(w,[0,.56,-.215],.052,0xff4a2a);
     for(let i=0;i<8;i++){ball(.027,i%2?old:bone,'matt',{at:[0,.58-.062*i,.212],size:[1,.85,.8]});put(facets(new T.CylinderGeometry(0,.013,.085-.005*i,5)),bone,'matt',{at:[0,.59-.062*i,.255],turn:[1.15,0,0]})}bake(on.chest);
     on.arms.forEach((g,i)=>{const d=i?1:-1;skull(w,[d*.085,.055,-.02],.088,0xff4a2a);for(const [x,y,z,l,t] of [[.1,.12,.03,.17,-.5],[.145,.09,.02,.14,-1],[.06,.125,.035,.13,-.1]])tube(curve([[d*x,y,z],[d*(x-Math.sin(t)*l*.5),y+Math.cos(t)*l*.5,z+.02],[d*(x-Math.sin(t*1.5)*l),y+Math.cos(t*.6)*l,z+.01]],10),t=>.017*(1-t)**.8+.001,0x3a2a22,'gloss',{sides:7});
       for(let j=0;j<3;j++)slab([[-.05,0],[.05,0],[.03,-.055],[0,-.075],[-.03,-.055]],.016,j%2?old:bone,'matt',{bevel:.005,at:[d*(.108+.004*j),-.05-.05*j,0],turn:[0,0,d*.12]});bake(g)});
     bracers(w,on,{lac:0xcdbd98,rim:0x5a3a24,spikes:bone})}},
 {slot:'outfit',id:'glacier',name:'Glacier Armor',price:1900,cut:'shirt',cloth:0x2b4f80,fold:0x10233f,light:0x6f9fd0,pants:0x24426e,plate:0x8fd0ee,band:0xeafaff,guard:0x5fa8d8,boot:0x1d3252,
   build(w,on){const style={lac:0x7cc4ea,lace:0xe6f8ff,rim:0xf4fdff},{T,V,put,ball,blaze,bake}=w,ice=[0xffffff,0xcdf1ff,0x8fd4f6,0x57aee4],shard=(l,r,at,turn,k=0)=>put(crystal(T),0,'gloss',{at,turn,size:[r,l,r],flat:true,paint:v=>ice[Math.floor((Math.atan2(v.x,v.z)/Math.PI+1)*3+(v.y>.5?1:0)+k)%4]});
     cuirass(w,on,{...style,plain:true});collar(w,style);for(let i=0;i<7;i++){const a=(i-3)*.42;shard(.12-.012*Math.abs(i-3),.024,[.03*Math.sin(a),.42+.02*Math.cos(a),-.236],[0,0,-a*1.0],i)}ball(.028,0xe8fdff,'glow',{at:[0,.415,-.252],size:[1,1,.6]});for(const d of [-1,1])for(let i=0;i<3;i++)shard(.2-.03*i,.03,[d*(.07+.05*i),.52-.02*i,.18],[.75,0,-d*(.35+.35*i)],i);bake(on.chest);
     shoulders(w,on,{...style,rows:3});on.arms.forEach((g,i)=>{const d=i?1:-1;for(const [x,z,l,r,t,k] of [[.07,-.03,.23,.042,.45,0],[.11,.04,.19,.036,.8,1],[.12,-.06,.14,.03,1.0,2],[.04,.05,.15,.03,.15,3],[.13,.0,.15,.032,1.25,1]])shard(l,r,[d*x,.07,z],[z*3,0,-d*t],k);bake(g)});tassets(w,on,{...style,rows:3});bracers(w,on,{...style,ice:shard});
     return blaze(on.chest,t=>V(.34*(2*t-1),.6-.05*Math.abs(2*t-1),.03),{n:14,size:.12,rise:-.3,speed:.4,wild:.06,side:.0,colors:[0xffffff,0xc4f1ff,0x74cdf5]})}},
 {slot:'outfit',id:'dragonplate',name:'Dragon Armor',price:2200,cut:'shirt',cloth:0x14251f,fold:0x060d0a,light:0x2f5a48,pants:0x12201b,plate:0x1f5a40,band:0xf0bc4a,guard:0x1f5a40,boot:0x141512,
   build(w,on){const {V,PI,T,sheet,tube,curve,ball,slab,put,bake}=w,scale=(u,v,n,m)=>{const j=Math.floor(v*m),q=(u*n+.5*(j%2))%1,k=(v*m)%1;return k>.75||Math.abs(q-.5)>.4*(1-k*.5)?0x0e2a1e:k<.25?0xf0bc4a:0x2c8a5c},style={lac:0x1f5a40,lace:0xf0bc4a,rim:0xf0bc4a};
     // Overlapping scales, a belly of gold and the pearl every dragon guards
     sheet(120,60,(u,v)=>{const y=.09+.47*v,a=2*PI*u;return body(V,a,y,.02+.004*((v*11)%1))},(u,v)=>{const s=Math.min(u,1-u)*2*PI;return s<.46?((v*11)%1<.2?0x9a6a1e:0xf4d076):scale(u,1-v,40,11)});collar(w,style);
     ball(.036,0xffe9b0,'glow',{at:[0,.45,-.236],size:[1,1,.55]});for(let i=0;i<5;i++){const a=(i-2)*.62;tube(curve([[.06*Math.sin(a),.45+.06*Math.cos(a),-.236],[.04*Math.sin(a),.45+.042*Math.cos(a),-.262],[.018*Math.sin(a),.45+.02*Math.cos(a),-.264]],8),t=>.011*(1-t)+.0015,0xf0bc4a,'gold',{sides:6})}
     for(let i=0;i<8;i++)slab([[.0,-.03],[-.085+.005*i,.03],[0,.035]],.012,i%2?0xd8231a:0xf0bc4a,'gold',{bevel:.003,at:[0,.6-.062*i,.205]});bake(on.chest);
     // Dragon heads on both shoulders
     on.arms.forEach((g,i)=>{const d=i?1:-1;ball(.1,0x1f6a48,'gloss',{at:[d*.055,.045,.01],size:[1.05,.8,1.15]});ball(.062,0x2c8a5c,'gloss',{at:[d*.075,.045,-.115],size:[1,.62,1.05]});ball(.05,0x7a1210,'gloss',{at:[d*.075,.018,-.1],size:[1.05,.5,1.1]});slab([[.07,-.03],[.16,-.022],[.185,-.008],[.16,.0],[.07,-.002]],.09,0x1f6a48,'gloss',{bevel:.012,at:[d*.075,.0,0]});
       for(const s of [-1,1]){ball(.013,0xffd23d,'glow',{at:[d*.075+s*.045,.075,-.105]});tube(curve([[d*.075+s*.03,.092,-.14],[d*.075+s*.052,.1,-.1],[d*.075+s*.06,.088,-.05]],8),.011,0xf0bc4a,'gold',{sides:7});tube(curve([[d*.075+s*.04,.1,-.04],[d*.075+s*.065,.16,.02],[d*.075+s*.055,.2,.1]],12),t=>.018*(1-t)**.8+.001,0xf2e4c0,'gloss',{sides:7});for(let j=0;j<4;j++)put(facets(new T.CylinderGeometry(.007,0,.03+(j?0:.012),5)),0xfff6e0,'gloss',{at:[d*.075+s*(.026+.009*j),.018,-.17+.022*j]})}
       for(let j=0;j<4;j++)sheet(26,3,(u,v)=>{const a=d*PI/2+(u-.5)*2.7,r=.118+.012*j+.012*v;return V(d*.03+r*Math.sin(a),-.03-.05*j-.06*v,-r*1.08*Math.cos(a))},(u,v)=>v>.9?0xf0bc4a:Math.round(u*26)%2?0x2c8a5c:0x1a4a34);bake(g)});
     tassets(w,on,{...style,rows:4});bracers(w,on,{...style,spikes:0xf2e4c0})}},
 {slot:'outfit',id:'inferno',name:'Inferno Armor',price:2400,cut:'shirt',cloth:0x1a1214,fold:0x080506,light:0x3a2a2c,pants:0x171012,plate:0x1f1719,band:0xff7a1c,guard:0x1f1719,boot:0x120d0c,
   build(w,on){const {V,T,tube,curve,ball,put,blaze,bake}=w,style={lac:0x1d1517,lace:0xc23a10,rim:0xff8a2c,glow:true};
     cuirass(w,on,{...style,plain:true});collar(w,style);
     // The fire inside shows through every crack.
     for(const d of [-1,1])for(const way of [[[0,.47],[.18,.4],[.12,.33],[.3,.24],[.26,.14]],[[.18,.4],[.42,.42],[.6,.36],[.85,.4]],[[.3,.24],[.55,.22],[.72,.14]],[[.6,.36],[.75,.28],[1.1,.26]],[[2.6,.5],[2.35,.4],[2.6,.3],[2.4,.18]],[[2.35,.4],[2.0,.42],[1.8,.33]]])tube(curve(way.map(([a,y])=>plate(V,d*a,y,.002)),14),t=>.0058*(1-.5*t),0xff7418,'glow',{sides:4});
     ball(.034,0xfff0b8,'glow',{at:[0,.47,-.238],size:[1,1.15,.5]});ball(.046,0xff7a1c,'glow',{at:[0,.47,-.232],size:[1,1.15,.4]});bake(on.chest);
     shoulders(w,on,{...style,rows:3,flare:.04});on.arms.forEach((g,i)=>{const d=i?1:-1;for(const [x,z,l,t] of [[.05,-.05,.2,.25],[.09,.0,.25,.55],[.06,.06,.18,.3],[.125,-.03,.17,.95],[.125,.05,.15,.95]])put(facets(new T.CylinderGeometry(0,.032,l,5)),0x1a1214,'steel',{at:[d*(x+l/2*Math.sin(t)),.06+l/2*Math.cos(t),z],turn:[z*2,0,-d*t]});bake(g)});tassets(w,on,{...style,rows:3});bracers(w,on,{...style,spikes:0x1a1214});
     const fires=on.arms.map((g,i)=>blaze(g,t=>V((i?1:-1)*(.04+.1*t),.1,.09*Math.sin(17*t)),{n:14,size:.13,rise:.28,side:.0})),core=blaze(on.chest,t=>V(.05*(2*t-1),.5,-.25),{n:6,size:.07,rise:.16,side:0});
     return t=>{for(const f of fires)f(t);core(t)}}},
 // Backs
 {slot:'back',id:'banner',name:'War Banner',price:190,build(w,g){
   const {PI,rod,ball,box,bake}=w;rod(.011,.011,1.5,0x4a2f1a,'wood',{at:[0,.62,.03]});rod(.009,.009,.42,0x4a2f1a,'wood',{at:[-.2,1.36,.03],turn:[0,0,PI/2]});ball(.02,0xe2a93c,'gold',{at:[0,1.38,.03]});box(.1,.16,.05,0x2a1c14,'leather',{at:[0,-.02,.02]});bake(g);
   return flag(w,g,[-.01,1.35,.03],.38,1.0,(u,v)=>{const x=Math.abs(u-.5)*.38,y=Math.abs(v-.32),r=Math.hypot(x,y);return v<.025||v>.975||u<.05||u>.95||r<.125&&r>.1||x/.045+y/.075<1?0xe2a93c:v>.62&&v<.65||v>.69&&v<.72?0xb3201a:0x17141b})
 }},
 {slot:'back',id:'katanas',name:'Twin Katana',price:300,build(w,g){
   const {T,PI,rod,lathe,box,bake}=w;
   for(const d of [-1,1]){const h=new T.Group();h.rotation.z=d*.72;h.position.set(0,-.06,.035+.03*(d>0));g.add(h);rod(.026,.022,.92,d>0?0x15151b:0x6e1210,'lacquer',{at:[0,-.12,0]});for(const y of [.32,.12,-.56])rod(.03,.03,.03,0xd9a441,'gold',{at:[0,y,0]});lathe([[.02,0],[.07,.003],[.072,.01],[.02,.016]],0xd9a441,'gold',{at:[0,.35,0]});rod(.021,.023,.28,0xe8e2d0,'leather',{at:[0,.5,0]});for(let j=0;j<8;j++)box(.045,.009,.045,d>0?0x8e1512:0x1c1c24,'cloth',{at:[0,.39+.031*j,0],turn:[j%2?.25:-.25,PI/4,0]});rod(.026,.024,.03,0xd9a441,'gold',{at:[0,.65,0]});bake(h)}
 }},
 {slot:'back',id:'warcape',name:'Crimson War Cape',price:350,cape:Array.from({length:17},(_,i)=>[(i-8)/8,...i%16?[i%2?0xa0141c:0x6e0c14,i%2?0xc8241f:0x8a141a]:[0xd9a441,0xf0c060],.03*Math.sin(i*1.9)-.03*Math.cos(i/16*2*Math.PI)])},
 {slot:'back',id:'nightshroud',name:'Night Shroud',price:420,cape:Array.from({length:17},(_,i)=>[(i-8)/8,...i%16?[i%2?0x1c1a26:0x0e0d14,i%2?0x4a2f7e:0x2a1a4c]:[0x6f5aa8,0xa87bf0],.034*Math.sin(i*2.3)-.03*Math.cos(i/16*2*Math.PI)])},
 {slot:'back',id:'arsenal',name:'Seven Weapons',price:820,build(w,g){
   const {T,V,PI,rod,ball,edge,curve,slab,ring,put,box,bake}=w,wood=0x4a2a1a,steel=[0xf4f8fc,0x7f8fa4];
   // The monk Benkei never left the house with fewer.
   const spot=(i,f)=>{const h=new T.Group(),a=(i-3)*.3;h.rotation.z=-a;h.position.set(.05*(i-3),-.16,.03+.012*(i%3));g.add(h);f();bake(h)};
   spot(0,()=>{rod(.015,.015,1.2,wood,'wood',{at:[0,.3,0]});edge(curve([[0,.86,0],[0,.98,-.13],[0,.9,-.3]],10),t=>.09*(1-t)**.6+.003,.02,...steel)});
   spot(1,()=>{rod(.016,.016,1.25,0x7a1a16,'wood',{at:[0,.35,0]});put(new T.CylinderGeometry(.075,.075,.17,10),0x34363f,'steel',{at:[0,1.0,0],turn:[PI/2,0,0]});for(const z of [-.08,.08])ring(.075,.009,0xd9a441,'gold',{at:[0,1.0,z]})});
   spot(2,()=>{rod(.014,.014,1.3,wood,'wood',{at:[0,.4,0]});for(const s of [-1,0,1])edge(line(t=>V(s*.065*Math.min(1,3*t),1.02+(.22-.05*Math.abs(s))*t,0),6),t=>.034*(1-t)**.5+.002,.02,...steel);box(.15,.02,.02,0xd9a441,'gold',{at:[0,1.05,0]})});
   spot(3,()=>{rod(.013,.013,1.5,0x15151b,'lacquer',{at:[0,.5,0]});edge(line(t=>V(0,1.2+.34*t,-.05*Math.sin(PI*t)),10),t=>.075*Math.sin(PI*(.2+.8*t))+.003,.02,...steel);for(let j=0;j<5;j++)ball(.02,0xb3201a,'cloth',{at:[.02*Math.sin(j*2.1),1.13-.02*j,.02*Math.cos(j*2.1)],size:[.7,1.8,.7]})});
   spot(4,()=>{rod(.024,.022,.95,0x15151b,'lacquer',{at:[0,.3,0]});ring(.05,.012,0xd9a441,'gold',{at:[0,.79,0],turn:[PI/2,0,0]});rod(.021,.021,.26,0x8e1512,'cloth',{at:[0,.93,0]})});
   spot(5,()=>{rod(.016,.018,1.15,wood,'wood',{at:[0,.3,0]});slab([[-.02,.72],[.09,.66],[.2,.62],[.21,.76],[.19,.9],[.09,.83],[-.02,.84]],.026,0x59606c,'steel',{bevel:.006,turn:[0,PI/2,0]})});
   spot(6,()=>{rod(.03,.024,1.1,0x6b4422,'wood',{at:[0,.32,0]});for(let j=0;j<12;j++){const a=j*2.4;put(facets(new T.CylinderGeometry(0,.011,.035,4)),0xc4c9d2,'steel',{at:[.034*Math.sin(a),.52+.028*j,.034*Math.cos(a)],turn:outward(a)})}rod(.034,.034,.03,0xd9a441,'gold',{at:[0,.88,0]})});
   for(const y of [-.1,.02])box(.34,.03,.05,0x2a1c14,'leather',{at:[0,y,.02]});bake(g)
 }},
 {slot:'back',id:'magatama',name:'Spirit Beads',price:880,build(w,g){
   const {T,V,PI,ball,tube,ring,blaze,bake}=w,wheel=new T.Group();wheel.position.set(0,.14,.1);g.add(wheel);
   for(let i=0;i<9;i++){const a=i*2*PI/9,h=new T.Group();h.position.set(.46*Math.sin(a),.46*Math.cos(a),0);h.rotation.z=-a+.5;wheel.add(h);
     tube(line(t=>{const b=-.4+3.4*t;return V(.06*Math.sin(b)-.016,.06*Math.cos(b),0)},16),t=>.052*(1-t)**.62+.003,0,'gloss',{sides:9,rest:{paint:v=>v.x<0?0x1f9a7a:0x58e6b4}});for(const s of [-1,1])ball(.018,0xf4fff0,'glow',{at:[-.037,.053,s*.034]});bake(h)}
   ring(.46,.0028,0x9affd8,'glow',{});bake(wheel);const burn=blaze(wheel,t=>{const a=t*2*PI;return V(.46*Math.sin(a),.46*Math.cos(a),0)},{n:18,size:.09,rise:.13,speed:.8,side:.01,colors:[0xf0fff6,0x52e8b0,0x0c5c4c]});
   return t=>{wheel.rotation.z=-.5*t;burn(t)}
 }},
 {slot:'back',id:'raven',name:'Raven Wings',price:960,build(w,g){return wings(w,g,{tones:[0x0e0f16,0x1c2030,0x2f3a5c],bone:0x0a0a10,size:1.35})}},
 {slot:'back',id:'demonwings',name:'Demon Wings',price:1050,build({T,V,sheet,tube,curve,bake,PI},g){
   const sides=[-1,1].map(d=>{
     const h=new T.Group();h.position.set(d*.05,.1,.02);h.scale.setScalar(1.5);g.add(h);
     const root=V(0,0,0),wrist=V(d*.24,.4,0),tips=[[.68,.34],[.66,-.02],[.48,-.3],[.24,-.38]].map(([x,y])=>V(d*x,y,0)),fan=[...tips,V(d*.05,-.22,0)];
     // Skin hangs between the fingers, with a hollow edge
     for(let i=0;i<fan.length-1;i++)sheet(8,8,(u,v)=>{const from=i===fan.length-2?wrist.clone().lerp(root,u):wrist,p=fan[i].clone().lerp(fan[i+1],u),cut=.24*Math.sin(PI*u);return from.clone().lerp(p,v*(1-cut)).add(V(0,0,.05*Math.sin(PI*u)*v))},(u,v)=>v>.9?0x2a0608:Math.sin(14*u+9*v)>.75?0x5a0c10:v<.3?0x3a080c:0x8e1a16,'leather');
     tube(curve([root,V(d*.1,.24,.01),wrist],10),t=>.026-.008*t,0x1b1014,'leather');for(const p of tips)tube(curve([wrist,wrist.clone().lerp(p,.5).add(V(d*.02,.035,-.004)),p],10),t=>.015*(1-t)+.003,0x1b1014,'leather',{sides:6});
     for(const p of [wrist,...tips.slice(0,3)])tube(curve([p,p.clone().add(V(d*.03,.05,0)),p.clone().add(V(d*.02,.1,0))],6),t=>.013*(1-t)+.001,0xe9dfcd,'gloss',{sides:6});bake(h);return h
   });
   return t=>sides.forEach((h,i)=>{const d=2*i-1;h.rotation.y=d*(-.42-.24*Math.sin(2.6*t));h.rotation.z=d*.09*Math.sin(2.6*t+.7)})
 }},
 {slot:'back',id:'thunderdrums',name:'Thunder Drums',price:1800,build(w,g){
   const {T,V,PI,put,ring,ball,tube,box,arcs,bake}=w,r=.5,n=8,y=.2;tube(line(t=>{const a=.5+5.28*t;return V(r*Math.sin(a+PI),y+r*Math.cos(a+PI),.06)},50),.014,0xd9a441,'gold',{sides:7});
   for(let i=0;i<n;i++){const a=PI+.5+5.28*i/(n-1),x=r*Math.sin(a),z=r*Math.cos(a);put(new T.CylinderGeometry(.078,.078,.09,18),0x7a1210,'lacquer',{at:[x,y+z,.06],turn:[PI/2,0,0]});
     for(const s of [-1,1]){put(new T.CylinderGeometry(.068,.068,.012,18),0xefe2c2,'matt',{at:[x,y+z,.06+s*.047],turn:[PI/2,0,0]});ring(.074,.008,0xd9a441,'gold',{at:[x,y+z,.06+s*.045]});if(s>0)for(let k=0;k<3;k++){const b=a+k*2.094;ball(.018,0x22222c,'matt',{at:[x+.026*Math.sin(b),y+z+.026*Math.cos(b),.06+s*.053],size:[1,1,.25]})}}}
   box(.05,.09,.04,0x3a2418,'leather',{at:[0,-.02,.04]});for(const d of [-1,1])tube(line(t=>V(d*.24*t,-.02-.18*t,.05),4),.012,0xd9a441,'gold',{sides:6});bake(g);
   return arcs(g,line(t=>{const a=PI+.5+5.28*t;return V(r*Math.sin(a),y+r*Math.cos(a),.06)},28),{n:3,wild:.09,width:.018})
 }},
 {slot:'back',id:'phoenix',name:'Phoenix Wings',price:2300,build(w,g){
   const {V,blaze}=w,[flap]=[wings(w,g,{tones:[0xc22a0c,0xff7a1c,0xffd860],bone:0x7a1408,size:1.42,glow:true})];
   const fires=g.children.filter(h=>h.isGroup).map((h,i)=>blaze(h,t=>V((i?1:-1)*(.08+.48*t),.3-.12*t,.02),{n:16,size:.11,rise:.22,side:.02}));
   return t=>{flap(t);for(const f of fires)f(t)}
 }},
 // Celebrations of warriors. With bare hands the weapon waits on the back, and any weapon does for the others.
 {slot:'victory',id:'honorbow',at:3.9,name:'Honor Bow',price:150,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[6,[17,-8,-12],[0,3,0,2],[-17,-8,-12],{stance:-8,nod:4}],[14,[16,-22,-28],[0,-46,0,-3,8],[-16,-22,-28],{stance:-8,nod:-24}],[22,[16,-22,-28],[0,-47,0,-3,8],[-16,-22,-28],{stance:-8,nod:-24}],
   [30,[17,-8,-10],[0,4,0,3],[-17,-8,-10],{stance:-6,nod:6}],[38,[-13,37,-28],[0,4,0,3],[13,33,-23],{nod:8}],[54,[-13,38,-28],[0,6,0,4],[13,34,-23],{nod:11}],[70,[-13,37,-28],[0,4,0,3],[13,33,-23],{nod:8}]],{loop:[38,70],cues:[[13,'gong'],[37,'clap']],faces:[[0,'calm'],[32,'proud']]})},
 {slot:'victory',id:'bladeoath',at:2.6,name:'Blade Oath',price:380,win:motion([[0,[32,14,-26,10,50],[0,0],[-30,10,-10]],[5,[14,84,-20,0,96],[0,10,0,5],-12,{nod:16}],[8,[14,88,-18,0,100],[0,13,0,6],-12,{nod:20}],[11,[3,-48,-42,0,-90],[0,-20,0,-42,4],-11,{stride:34,nod:-6}],
   [18,[3,-48,-42,0,-90],[0,-16,0,-44,4],-11,{stride:34,nod:-22}],[34,[3,-48,-42,0,-90],[0,-13,0,-43,4],-11,{stride:34,nod:-16}],[50,[3,-48,-42,0,-90],[0,-16,0,-44,4],-11,{stride:34,nod:-22}]],{loop:[18,50],cues:[[7,'swing'],[10.7,'heavy'],[11,'gong']],faces:[[0,'stern'],[16,'calm']]})},
 {slot:'victory',id:'backflip',at:.76,name:'Backflip',price:400,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[3,[34,-14,24],[0,-26,0,-34],[-34,-14,24],{nod:14}],[5,[20,100,-14],[0,12,0,8],[-20,100,-14],{hop:26,tumble:36}],[7.6,[24,10,-36],[0,-12,0,-6],[-24,10,-36],{hop:116,tumble:190,rf:[0,30,-12],lf:[0,30,-12]}],
   [10,[42,30,-22],[0,-8,0,-6],[-42,30,-22],{hop:24,tumble:346,rf:[0,8,-6],lf:[0,8,-6]}],[11.2,[48,8,-30],[0,-26,0,-36],[-48,8,-30],{tumble:360,nod:10}],[15,[20,104,-6],[0,8,0,6],[-20,104,-6],{tumble:360,nod:14}],[22,[20,103,-6],[0,8,0,6],[-20,103,-6],{tumble:360,nod:14}],
   ...sway(28,60,8,[[34,84,-16],[-8,2,0,4],[-34,40,-26],{tumble:360,nod:8}],[[34,40,-26],[8,2,0,0],[-34,84,-16],{tumble:360,nod:8}])],{loop:[28,60],cues:[[4,'jump'],[11,'heavy'],[15,'clap']]})},
 {slot:'victory',id:'warcry',at:1.2,name:'War Cry',price:560,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[5,[14,22,-30],[0,-30,0,-30],[-14,22,-30],{nod:-10,stance:12}],[8,[60,46,2],[0,18,0,-16],[-60,46,2],{nod:32,stance:24}],
   ...sway(10,22,8,[[61,48,2],[2,20,1,-16],[-59,45,2],{nod:35,stance:24}],[[59,45,3],[-2,19,-1,-17],[-61,48,2],{nod:32,stance:24}]),...sway(27,45,8,[[8,40,-28],[-9,-3,0,-13],[-46,22,-16],{nod:4,stance:18}],[[46,22,-16],[9,-3,0,-13],[-8,40,-28],{nod:4,stance:18}]),
   [50,[14,22,-30],[0,-30,0,-30],[-14,22,-30],{nod:-10,stance:12}]],{loop:[5,50],cues:[[7.5,'roar'],[8,'heavy'],...[27,29.2,31.5,33.7,36,38.2,40.5,42.7,45].map(t=>[t,'beat'])],faces:[[0,'stern'],[6,'rage'],[24,'grit'],[48,'rage']]})},
 {slot:'victory',id:'neverlook',at:1.45,name:'Never Look Back',price:760,win:motion([[0,[32,14,-26,10,50],[0,0],[-30,10,-10]],[4,[40,44,-24,70,70],[-10,4,0,1],[-28,8,-10]],[8,[25,29,-19,172,42],[6,4,3,2],[-27,3,-3],{nod:4,look:-14}],
   ...sway(12,60,4,[[25,30,-19,172,42],[8,5,3,2],[-27,3,-3],{nod:6,look:-16}],[[25,29,-19,172,44],[4,4,-3,1],[-27,3,-3],{nod:2,look:12}])],{loop:[12,60],cues:[[7,'swing'],[11.5,'blast'],[33.5,'blast'],[55.5,'blast']],faces:[[0,'smug']]})},
 {slot:'victory',id:'dragonkata',at:3.9,name:'Dragon Kata',price:880,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[4,[20,12,8],[-26,-4,0,-14],[-6,42,-60],{stance:14,stride:10}],[7,[4,44,-66],[30,-6,0,-14],[-20,12,8],{stance:14}],[10,[20,12,8],[-30,-4,0,-14],[-4,46,-66],{stance:14}],
   [14,[30,40,-30],[0,16,0,2],[-30,40,-30],{rf:[-4,104,-62],nod:6}],[18,[34,30,-10],[0,-6,0,-12],[-34,30,-10],{spin:150}],[22,[30,50,-20],[0,0,0,2],[-44,30,0],{spin:300,hop:36,lf:[14,84,-36]}],[27,[50,10,-30],[0,-16,0,-36],[-50,10,-30],{spin:360,stance:26}],
   [32,[20,86,-30],[-16,4,0,-25],[-34,20,-48],{spin:360,stance:26,nod:4}],[48,[20,88,-30],[-13,6,0,-26],[-34,18,-48],{spin:360,stance:26,nod:7}],[64,[20,86,-30],[-16,4,0,-25],[-34,20,-48],{spin:360,stance:26,nod:4}]],{loop:[32,64],cues:[[4,'swing'],[7,'swing'],[10,'swing'],[14,'heavy'],[18,'jump'],[27,'heavy'],[31,'roar']],faces:[[0,'stern'],[13,'grit'],[30,'angry']]})},
 {slot:'victory',id:'fireseal',at:2.35,name:'Fire Seal',price:980,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[3.6,[3,36,-34],[0,0],[-3,36,-34],{nod:-8}],[5,[3,36,-34],[0,0],[-3,36,-34],{nod:-8}],[6.2,[6,44,-32],[4,0],[-6,33,-34],{nod:-8}],[7.4,[6,44,-32],[4,0],[-6,33,-34],{nod:-8}],[8.6,[7,33,-34],[-4,0],[-5,45,-31],{nod:-8}],[9.8,[7,33,-34],[-4,0],[-5,45,-31],{nod:-8}],[11,[3,50,-32],[0,2],[-3,50,-32],{nod:-6}],[12.6,[3,50,-32],[0,2],[-3,50,-32],{nod:-6}],
   [15.5,[20,96,-14],[0,12,0,5],[-20,96,-14],{nod:12}],[18,[15,-46,-46],[0,-46,0,-42],[-15,-46,-46],{stance:14,nod:18}],[26,[15,-46,-46],[0,-44,0,-42],[-15,-46,-46],{stance:14,nod:20}],[34,[52,32,-16],[0,6,0,0],[-52,32,-16],{nod:6,stance:10}],[50,[54,37,-16],[0,8,0,1],[-54,37,-16],{nod:10,stance:10}],[66,[52,32,-16],[0,6,0,0],[-52,32,-16],{nod:6,stance:10}]],
   {loop:[34,66],cues:[[3.6,'clap'],[6.2,'clap'],[8.6,'clap'],[11,'clap'],[17.6,'heavy'],[18,'flare']],faces:[[0,'stern'],[16,'grit'],[32,'gloat']]})},
 {slot:'victory',id:'floatingmind',at:3.4,name:'Floating Mind',price:1400,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[7,[20,-4,-26],[0,-4,0,-49,6],[-20,-4,-26],{stance:9}],[13,[27,-14,-24],[0,2,0,-50,6],[-27,-14,-24],{stance:9,nod:-8}],[24,[27,-13,-24],[0,4,0,-50,6],[-27,-13,-24],{hop:52,stance:9,nod:-6}],
   ...sway(34,74,4,[[27,-12,-24],[0,4,0,-50,6],[-27,-12,-24],{hop:62,stance:9,nod:-4}],[[27,-14,-24],[0,3,0,-50,6],[-27,-14,-24],{hop:50,stance:9,nod:-8}])],{loop:[34,74],cues:[[12,'gong'],[24,'tick'],[34,'tick']],faces:[[0,'calm'],[14,'serene']]})},
 {slot:'victory',id:'stormcaller',at:1.42,name:'Storm Caller',price:1600,win:motion([[0,[32,14,-26,10,50],[0,0],[-30,10,-10]],[6,[38,-10,10,40,-30],[-14,-14,0,-18],[-36,24,-30],{stance:12}],[10,[14,100,-6,0,90],[0,12,0,6],[-46,-2,2],{nod:26}],[13,[14,98,-6,0,90],[0,14,0,5],[-46,-2,2],{nod:28}],[14.6,[14,88,-10,0,90],[0,-8,0,-16],[-46,8,-10],{nod:14,stance:12}],[22,[14,102,-6,0,90],[0,14,0,6],[-48,8,6],{nod:28}],
   ...sway(30,70,4,[[15,102,-6,0,90],[2,14,0,6],[-50,12,6],{nod:28}],[[14,99,-7,0,90],[-2,11,0,4],[-47,4,4],{nod:24}])],{loop:[30,70],cues:[[9,'swing'],[13.6,'thunder'],[30.5,'thunder'],[47.5,'thunder'],[64.5,'thunder']],faces:[[0,'grit'],[13,'rage'],[22,'gloat']]})},
]})();
const ware=Object.fromEntries(goods.map(g=>[g.id,g]));
