// Everything the market sells. None of it changes a fight: reach, damage and timing stay with the fighter.
// id is what saves and messages carry, so never reuse one. price is in coins, and a match brings about a hundred.
//  weapon    a weapon as in arms.js. It follows the fighter's own moves, and those with two weapons get two.
//  hat       build(workshop,parent): the origin is where the brim sits, the head is 11.8 cm wide to each side there and ends
//            at y .085. bare leaves the hair as it is and sits on top of it, snug says how close the hair lies (1 is the skin).
//  outfit    a cut (tee, shirt, hoodie, jacket, parka, coat) with its colours, and print(angle, height, part) for a pattern
//  face      the origin lies between the eyes. spot moves it to the nose or the lip.
//  back      the origin lies between the shoulder blades, +z points away. cape gives the colours of a cloth instead.
//  victory   a celebration: win as in moves.js, with the scenery of the same name in world.js. at is the second for its picture.
// A build may return a function of the time that moves its parts.
// Repeats a small motif over a print: paint gets the distance to the nearest centres, the direction and a number of its own.
function scatter(u,v,cell,paint){
 const i=Math.floor(u/cell),j=Math.floor(v/cell),rand=(x,y)=>Math.abs(Math.sin(x*127.1+y*311.7)*43758.5)%1;
 for(let x=i-1;x<=i+1;x++)for(let y=j-1;y<=j+1;y++){
   const a=u-(x+.5+.7*(rand(x,y)-.5))*cell,b=v-(y+.5+.7*(rand(y,x+9)-.5))*cell,c=paint(Math.hypot(a,b),Math.atan2(b,a),rand(x+3,y+5));
   if(c!=null)return c
 }
 return null
}
// A motion with bare hands: the weapon waits on the back from the first key to the last.
const hands=(keys,options)=>motion(keys.map(([t,right,body,left,more])=>[t,right,body,left,{free:100,...more}]),options);
const goods=[
 // Hats
 {slot:'hat',id:'party',name:'Party Hat',price:80,bare:true,build({lathe,ball,ring,bake,PI},g){
   lathe(Array.from({length:13},(_,i)=>[.088*(1-i/12)+.001,.05+.022*i]),0,'matt',{flat:true,paint:v=>[0xffd23d,0xff5c8a,0x3ecbff][Math.floor((Math.atan2(v.x,v.z)/PI*3+v.y*24+60)%3)]});
   ring(.088,.011,0xffffff,'cloth',{at:[0,.052,0],turn:[PI/2,0,0]});ball(.03,0xffffff,'cloth',{at:[0,.32,0]});bake(g)
 }},
 {slot:'hat',id:'beanie',name:'Beanie',price:100,build({lathe,ball,ring,bake,PI},g){
   lathe([[.128,0],[.132,.03],[.126,.08],[.1,.13],[.055,.163],[0,.172]],0,'cloth',{flat:true,paint:v=>Math.floor(v.y*42)%3?0x2f7fe0:0xf4f1ea});
   for(const y of [-.006,.014,.034])ring(.129,.015,0x1f5fb0,'cloth',{at:[0,y,0],turn:[PI/2,0,0]});
   ball(.038,0xf4f1ea,'cloth',{at:[0,.19,0]});bake(g)
 }},
 {slot:'hat',id:'cap',name:'Backwards Cap',price:120,build({lathe,ball,ring,box,bake,PI},g){
   lathe([[.127,-.004],[.127,.04],[.114,.085],[.08,.122],[.035,.142],[0,.145]],0xd8402a,'cloth');ring(.127,.006,0xa52a18,'cloth',{turn:[PI/2,0,0]});
   ball(.105,0x232733,'cloth',{at:[0,.0,.115],size:[1.02,.1,.95],turn:[.12,0,0]});ball(.012,0x232733,'cloth',{at:[0,.146,0]});
   for(let k=0;k<6;k++)for(let j=0;j<5;j++){const a=k*PI/3+.3,y=.02+.024*j,r=.129*Math.sqrt(Math.max(0,1-(y/.147)**2))+.001;box(.003,.02,.003,0xf6d6c8,'cloth',{at:[r*Math.sin(a),y,r*Math.cos(a)],turn:[-.6*j/3*Math.cos(a),0,.6*j/3*Math.sin(a)]})}
   box(.03,.012,.004,0xf4f1ea,'cloth',{at:[0,.03,-.128]});bake(g)
 }},
 {slot:'hat',id:'fez',name:'Fez',price:120,build({lathe,tube,curve,rod,bake},g){
   lathe([[.122,-.006],[.124,0],[.101,.155],[.096,.162],[0,.163]],0xb3202c,'cloth');
   tube(curve([[0,.164,0],[.05,.172,.01],[.098,.162,.014],[.116,.12,.016],[.121,.07,.016]]),.0042,0x15131a,'cloth',{sides:5});rod(.006,.013,.06,0x15131a,'cloth',{at:[.122,.045,.016],turn:[Math.PI,0,0]});bake(g)
 }},
 {slot:'hat',id:'santa',name:'Winter Hat',price:150,build({tube,curve,ring,ball,bake,PI},g){
   tube(curve([[0,-.005,0],[0,.06,0],[.004,.13,.006],[.04,.2,.03],[.11,.21,.06],[.17,.14,.075]],16),t=>.125*(1-t**1.35)+.014,0xc8202c,'cloth',{sides:22});
   for(let i=0;i<18;i++){const a=i*PI/9;ball(.031,0xf7f3ec,'cloth',{at:[.122*Math.sin(a),.004+.004*(i%2),.122*Math.cos(a)],size:[1,.95,1]})}
   ball(.043,0xf7f3ec,'cloth',{at:[.18,.11,.078]});bake(g)
 }},
 {slot:'hat',id:'pan',name:'Saucepan',price:140,build({lathe,rod,ring,ball,bake,PI},g){
   lathe([[.128,-.03],[.134,-.026],[.134,.115],[.126,.13],[0,.134]],0xb9c2cc,'steel');ring(.133,.006,0xe6edf2,'steel',{at:[0,-.028,0],turn:[PI/2,0,0]});
   rod(.016,.013,.26,0x1d1d21,'leather',{at:[.27,.06,0],turn:[0,0,PI/2+.12]});for(const y of [-.014,.014])ball(.006,0xe6edf2,'steel',{at:[.146,.045+y,0]});bake(g)
 }},
 {slot:'hat',id:'egg',name:'Fried Egg',price:90,bare:true,build({ball,bake},g){
   for(const [x,z,r] of [[0,0,.105],[.07,.04,.062],[-.075,.02,.066],[.02,-.075,.06],[-.03,.075,.058],[.085,-.03,.045]])ball(r,0xfbf8f2,'gloss',{at:[x,.09-1.9*(x*x+z*z),z],size:[1,.17,1]});
   ball(.046,0xffb020,'gloss',{at:[.01,.108,-.005],size:[1,.72,1]});bake(g)
 }},
 {slot:'hat',id:'simit',name:'Simit',price:90,bare:true,build({ring,ball,bake,PI},g){
   ring(.128,.037,0xb0601c,'gloss',{at:[0,.045,0],turn:[PI/2,0,0],paint:v=>Math.sin(9*Math.atan2(v.y,v.x)+60*v.z)>.2?0xc87a2c:0x9a4c14});
   for(let i=0;i<90;i++){const a=i*2.4,b=-.3+2.2*((i*.618)%1),r=.128+.038*Math.cos(b);ball(.0062,i%3?0xf6e3b4:0xe6c98a,'matt',{at:[r*Math.sin(a),.045+.038*Math.sin(b),r*Math.cos(a)],size:[.8,.6,1.4]})}bake(g)
 }},
 {slot:'hat',id:'cone',name:'Traffic Cone',price:140,build({lathe,box,bake},g){
   box(.31,.022,.31,0xe8501c,'gloss',{at:[0,.002,0]});
   lathe(Array.from({length:13},(_,i)=>[.122-.0083*i,.012+.03*i]),0,'gloss',{flat:true,paint:v=>v.y>.12&&v.y<.2||v.y>.27&&v.y<.33?0xf7f6f2:0xff5f1f});lathe([[.022,.37],[0,.372]],0x5a1c08,'matt');bake(g)
 }},
 {slot:'hat',id:'duck',name:'Rubber Duck',price:160,bare:true,build({ball,bake},g){
   ball(.078,0xffd21f,'gloss',{at:[0,.135,.01],size:[1,.78,1.22]});ball(.05,0xffd21f,'gloss',{at:[0,.222,-.045]});ball(.03,0xffd21f,'gloss',{at:[0,.165,.1],size:[.8,.7,1],turn:[-.6,0,0]});
   for(const d of [-1,1]){ball(.04,0xf6bf10,'gloss',{at:[d*.07,.14,.02],size:[.35,.7,1.2]});ball(.0095,0x101014,'gloss',{at:[d*.026,.235,-.085]});ball(.0035,0xffffff,'glow',{at:[d*.0285,.239,-.0925]})}
   for(const y of [-.006,.006])ball(.026,0xf0701c,'gloss',{at:[0,.215+y,-.098],size:[1,.28,1.05]});bake(g)
 }},
 {slot:'hat',id:'propeller',name:'Propeller Cap',price:200,build({T,lathe,ball,rod,ring,bake,PI},g){
   lathe(Array.from({length:9},(_,i)=>[.127*Math.cos(i*PI/16)**.8,.14*Math.sin(i*PI/16)]),0,'cloth',{flat:true,paint:v=>[0xe23b3b,0xffd23d,0x2f8fe0,0x3fb45a][Math.floor((Math.atan2(v.x,v.z)/PI+1)*3+.01)%4]});
   ball(.09,0xe23b3b,'cloth',{at:[0,.004,-.112],size:[1.1,.1,.95],turn:[-.1,0,0]});rod(.006,.006,.06,0xd6dee2,'steel',{at:[0,.165,0]});ring(.127,.006,0x1d1d21,'cloth',{turn:[PI/2,0,0]});bake(g);
   const p=new T.Group();p.position.y=.198;g.add(p);for(const d of [-1,1])ball(.075,d>0?0xffd23d:0xe23b3b,'gloss',{at:[d*.07,0,0],size:[1,.09,.3],turn:[d*.35,0,0]});ball(.014,0xf4f1ea,'gloss');bake(p);
   return t=>p.rotation.y=8*t
 }},
 {slot:'hat',id:'chef',name:'Chef’s Hat',price:180,build({lathe,ball,bake,PI},g){
   lathe([[.123,-.004],[.126,0],[.126,.1],[.12,.105]],0xf3f1ec,'cloth');
   for(let i=0;i<11;i++){const a=i*PI*2/11;ball(.066,i%2?0xf8f7f3:0xe9e6df,'cloth',{at:[.108*Math.sin(a),.175,.108*Math.cos(a)],size:[1,1.12,1]})}ball(.13,0xf8f7f3,'cloth',{at:[0,.185,0],size:[1,.62,1]});bake(g)
 }},
 {slot:'hat',id:'melon',name:'Melon Helmet',price:220,build({lathe,ring,bake,PI},g){
   lathe(Array.from({length:10},(_,i)=>[.15*Math.cos(i*PI/18)**.8,-.02+.185*Math.sin(i*PI/18)]),0,'gloss',{flat:true,paint:v=>Math.sin(9*Math.atan2(v.x,v.z)+1.4*Math.sin(60*v.y))>.15?0x1f6b2a:0x67b84a});
   ring(.143,.0085,0xf2f6dc,'gloss',{at:[0,-.022,0],turn:[PI/2,0,0]});ring(.131,.009,0xe8384f,'gloss',{at:[0,-.02,0],turn:[PI/2,0,0]});bake(g)
 }},
 {slot:'hat',id:'bunny',name:'Bunny Ears',price:180,bare:true,build({tube,curve,ball,bake},g){
   tube(curve([[-.135,-.03,.0],[-.115,.075,.0],[0,.125,.0],[.115,.075,.0],[.135,-.03,.0]],18),.0085,0xf6f2ee,'cloth');
   for(const d of [-1,1]){const lean=d>0?.42:-.1;for(const [r,c,z,k] of [[.043,0xf6f2ee,0,1],[.028,0xff9fb8,-.014,.86]]){ball(r,c,'cloth',{at:[d*.055+.03*lean,.235,z],size:[1,3.1*k,.34],turn:[0,0,-d*.14-lean*.4]})}
     if(d>0)ball(.042,0xf6f2ee,'cloth',{at:[.155,.34,-.028],size:[1.5,.85,.4],turn:[0,.3,-.9]})}
   bake(g)
 }},
 {slot:'hat',id:'grad',name:'Graduation Cap',price:240,build({lathe,box,ball,tube,curve,rod,bake,PI},g){
   lathe([[.124,-.004],[.126,.0],[.12,.07],[.09,.1]],0x17161d,'cloth');box(.31,.012,.31,0x1d1c25,'cloth',{at:[0,.112,0],turn:[.04,PI/4,0]});ball(.012,0xf0b92a,'cloth',{at:[0,.12,0]});
   tube(curve([[0,.122,0],[.08,.124,-.05],[.15,.118,-.1],[.165,.07,-.11],[.166,.02,-.11]]),.0042,0xf0b92a,'cloth',{sides:5});rod(.005,.014,.07,0xf0b92a,'cloth',{at:[.166,-.015,-.11],turn:[PI,0,0]});bake(g)
 }},
 {slot:'hat',id:'cactus',name:'Cactus Pot',price:240,bare:true,build({lathe,put,T,ball,tube,curve,bake,PI},g){
   lathe([[.0,.06],[.078,.062],[.1,.155],[.112,.156],[.114,.19],[.1,.19],[.098,.175],[0,.176]],0xc4633a,'matt');
   const green=v=>Math.sin(9*Math.atan2(v.x,v.z))>.3?0x5bb04a:0x2f7d38;
   put(new T.CapsuleGeometry(.05,.15,6,27),0,'gloss',{at:[0,.28,0],paint:green});
   for(const [d,y,h] of [[-1,.26,.1],[1,.3,.07]]){tube(curve([[d*.03,y,0],[d*.095,y+.005,0],[d*.115,y+.04,0],[d*.115,y+h,0]]),t=>.027*(t>.97?.6:1),0x4a9e42,'gloss',{sides:10});ball(.026,0x4a9e42,'gloss',{at:[d*.115,y+h,0]})}
   for(let i=0;i<5;i++)ball(.02,0xff7fb0,'cloth',{at:[.02*Math.sin(i*1.257),.415,.02*Math.cos(i*1.257)],size:[1,.6,1]});ball(.012,0xffd23d,'cloth',{at:[0,.426,0]});bake(g)
 }},
 {slot:'hat',id:'cowboy',name:'Cowboy Hat',price:280,build({T,lathe,put,ring,bake,PI},g){
   const brim=new T.RingGeometry(.112,.255,34,4).rotateX(-PI/2),p=brim.attributes.position;
   for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,1.55*x*x+.3*z*z)}brim.computeVertexNormals();put(brim,0x8a5a34,'leather');
   const top=new T.LatheGeometry([[.12,0],[.116,.05],[.108,.12],[.088,.152],[.05,.158],[0,.13]].map(([x,y])=>new T.Vector2(x+1e-4,y)),28),q=top.attributes.position;
   for(let i=0;i<q.count;i++){const y=q.getY(i),k=Math.max(0,y-.05)/.1;q.setX(i,q.getX(i)*(1-.34*k*Math.max(0,-q.getZ(i)*9)))}top.computeVertexNormals();put(top,0x9a663c,'leather');
   ring(.12,.011,0x4a2a16,'leather',{at:[0,.014,0],turn:[PI/2,0,0]});bake(g)
 }},
 {slot:'hat',id:'tophat',name:'Top Hat',price:300,build({lathe,bake},g){
   lathe([[.118,.004],[.19,.0],[.205,.012],[.2,.02],[.16,.012],[.12,.014],[.113,.08],[.118,.2],[.13,.245],[.127,.25],[0,.25]],0x15141b,'leather');lathe([[.1215,.016],[.1175,.056]],0x8f1d34,'gloss');bake(g)
 }},
 {slot:'hat',id:'pirate',name:'Pirate Hat',price:320,build({lathe,slab,tube,curve,ball,box,rod,bake,PI},g){
   lathe([[.124,-.004],[.122,.05],[.09,.11],[0,.13]],0x17161d,'leather');
   const edge=[[-.27,.05],[-.2,.105],[-.11,.18],[0,.215],[.11,.18],[.2,.105],[.27,.05]];
   for(const d of [-1,1]){slab([...edge,[.16,-.005],[0,-.022],[-.16,-.005]],.02,0x1f1d27,'leather',{smooth:true,at:[0,0,d*.118],turn:[-d*.12,PI/2,0]});tube(curve(edge.map(([x,y])=>[x,y+.002,d*(.118-.12*y)]),20),.0065,0xe5b04a,'gold',{sides:6})}
   ball(.036,0xf4efe2,'gloss',{at:[0,.1,-.128],size:[1,.95,.5]});box(.032,.022,.022,0xf4efe2,'gloss',{at:[0,.067,-.128]});for(const d of [-1,1]){ball(.0095,0x17161d,'matt',{at:[d*.014,.1,-.145]});rod(.006,.006,.13,0xf4efe2,'gloss',{at:[0,.045,-.128],turn:[0,0,d*1.1]})}bake(g)
 }},
 {slot:'hat',id:'viking',name:'Viking Helmet',price:380,build({lathe,ring,ball,tube,curve,box,bake,PI},g){
   lathe([[.128,-.006],[.13,.03],[.117,.085],[.08,.13],[.03,.152],[0,.155]],0x9aa6b2,'steel');ring(.13,.0125,0xc98a3a,'gold',{at:[0,.006,0],turn:[PI/2,0,0]});
   for(const a of [0,PI/2])tube(curve(Array.from({length:9},(_,i)=>{const b=-1.45+2.9*i/8,x=.133*Math.sin(b),y=.158*Math.cos(b);return a?[x,y,0]:[0,y,x]}),18),.0085,0xc98a3a,'gold',{sides:6});
   for(let i=0;i<14;i++){const a=i*PI/7;ball(.0065,0xffe2a0,'gold',{at:[.142*Math.sin(a),.006,.142*Math.cos(a)]})}
   box(.024,.075,.014,0xc98a3a,'gold',{at:[0,-.03,-.13]});
   for(const d of [-1,1]){tube(curve([[d*.115,.045,0],[d*.19,.055,0],[d*.235,.12,-.01],[d*.24,.21,-.03]],14),t=>.037*(1-t)+.003,0xf0e4c8,'gloss',{sides:12});ring(.038,.008,0xc98a3a,'gold',{at:[d*.132,.047,0],turn:[0,PI/2,0]})}bake(g)
 }},
 {slot:'hat',id:'sombrero',name:'Sombrero',price:340,build({lathe,ring,ball,bake,PI},g){
   lathe([[.118,.002],[.2,.0],[.31,.028],[.355,.075],[.352,.085],[.3,.042],[.2,.014],[.12,.016],[.112,.09],[.085,.19],[.05,.215],[0,.218]],0xe0b464,'cloth');
   for(const [r,y,c] of [[.356,.08,0xc8202c],[.27,.02,0x1f8f5a],[.1175,.035,0xc8202c],[.109,.1,0x1f8f5a]])ring(r,.007,c,'cloth',{at:[0,y,0],turn:[PI/2,0,0]});
   for(let i=0;i<20;i++){const a=i*PI/10;ball(.014,i%2?0xffd23d:0xf4f1ea,'cloth',{at:[.36*Math.sin(a),.064,.36*Math.cos(a)]})}bake(g)
 }},
 {slot:'hat',id:'wizard',name:'Wizard Hat',price:420,build({T,tube,curve,lathe,put,ring,ball,bake,PI},g){
   lathe([[.118,.0],[.2,-.004],[.265,.012],[.262,.02],[.2,.008],[.12,.016]],0x3b2a78,'cloth');
   tube(curve([[0,-.005,0],[0,.08,0],[.0,.17,.005],[.02,.26,.03],[.07,.32,.075],[.12,.315,.12]],18),t=>.131*(1-t)**.85+.006,0x4a3594,'cloth',{sides:22});ring(.128,.011,0xf0b92a,'gold',{at:[0,.016,0],turn:[PI/2,0,0]});
   const star=new T.Shape(Array.from({length:10},(_,i)=>{const r=i%2?.009:.022,a=PI/2+i*PI/5;return new T.Vector2(r*Math.cos(a),r*Math.sin(a))}));
   for(const [a,y,r,k] of [[3.1,.075,.104,1.2],[2.2,.13,.082,.9],[4.1,.12,.086,1],[.4,.09,.098,1.1],[1.3,.06,.108,.9],[5.2,.05,.112,.8],[3.3,.175,.06,.8]])put(new T.ShapeGeometry(star),0xffe07a,'glow',{at:[r*Math.sin(a),y,r*Math.cos(a)],turn:[-.35,a,0],size:k});
   ball(.017,0xffe07a,'glow',{at:[.125,.315,.125]});bake(g)
 }},
 {slot:'hat',id:'halo',name:'Halo',price:480,bare:true,build({T,ring,bake,PI},g){
   const h=new T.Group();g.add(h);ring(.115,.012,0xffe98a,'glow',{turn:[PI/2,0,0]});ring(.115,.004,0xffffff,'glow',{at:[0,.012,0],turn:[PI/2,0,0]});bake(h);
   return t=>{h.position.y=.215+.012*Math.sin(2.2*t);h.rotation.z=.06*Math.sin(1.3*t)}
 }},
 {slot:'hat',id:'disco',name:'Disco Head',price:900,snug:.6,build({T,put,rod,bake,PI},g){
   const h=new T.Group();h.position.set(0,-.055,-.008);h.scale.set(1,1,.86);g.add(h);
   const n=lite=>lite?1:3,geo=new T.SphereGeometry(.205,n()*9,n()*6).toNonIndexed();geo.computeVertexNormals();
   put(geo,0,'steel',{flat:true,paint:v=>{const k=Math.abs(Math.sin(Math.floor((Math.atan2(v.x,v.z)/PI+1)*13.5)*12.9+Math.floor(v.y*57)*78.2)*43758)%1;return k>.86?0xffffff:k>.6?0xcfe2ff:k>.3?0x9fb6d8:0xd8c4ff}});rod(.02,.026,.04,0xd6dee2,'steel',{at:[0,.21,0]});bake(h);
   return t=>h.rotation.y=.9*t
 }},
 // Faces
 {slot:'face',id:'shades',name:'Aviators',price:120,build({slab,tube,curve,bake,PI},g){
   for(const d of [-1,1]){
     const lens=[[-.03,.019],[0,.023],[.03,.019],[.036,.002],[.024,-.026],[0,-.034],[-.024,-.022],[-.034,0]].map(([x,y])=>[x*d,y]);
     slab(lens,.005,0x16202a,'gloss',{smooth:true,bevel:.0015,at:[d*.046,-.002,-.05],turn:[0,PI/2-d*.16,0]});
     tube(curve([...lens,lens[0]].map(([x,y])=>[d*.046+x*.987,y-.002,-.051+d*x*.16]),30),.0026,0xe9b75a,'gold',{sides:6});tube(curve([[d*.08,.012,-.044],[d*.121,.012,.02],[d*.124,.004,.12]],8),.0022,0xe9b75a,'gold',{sides:5})
   }
   tube(curve([[-.016,.012,-.054],[0,.016,-.057],[.016,.012,-.054]],6),.0024,0xe9b75a,'gold',{sides:5});tube(curve([[-.05,.022,-.053],[0,.026,-.06],[.05,.022,-.053]],8),.0024,0xe9b75a,'gold',{sides:5});bake(g)
 }},
 {slot:'face',id:'pixel',name:'Pixel Shades',price:200,build({box,bake},g){
   const px=.0125,rows=['###############','.#w#####w#####.','..#w###.#w###..','...###...###...'];
   rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=='.')box(px,px,.012,c==='w'?0xffffff:0x0b0b0f,c==='w'?'glow':'gloss',{at:[(7-i)*px,.022-j*px,-.056+.0022*Math.abs(i-7)**1.35]})}));
   for(const d of [-1,1])box(.007,.0125,.15,0x0b0b0f,'gloss',{at:[d*.112,.022,.036]});bake(g)
 }},
 {slot:'face',id:'hearts',name:'Heart Glasses',price:160,build({slab,tube,curve,bake,PI},g){
   for(const d of [-1,1]){
     const heart=[[0,.016],[.012,.03],[.028,.03],[.037,.014],[.028,-.008],[0,-.034],[-.028,-.008],[-.037,.014],[-.028,.03],[-.012,.03]];
     slab(heart,.01,0xff4f86,'gloss',{bevel:.003,at:[d*.047,.0,-.052],turn:[0,PI/2-d*.14,0]});slab(heart.map(([x,y])=>[x*1.2,y*1.2]),.006,0xf7e9ee,'gloss',{bevel:.002,at:[d*.047,.0,-.049],turn:[0,PI/2-d*.14,0]});
     tube(curve([[d*.085,.012,-.042],[d*.122,.012,.02],[d*.124,.004,.12]],8),.0032,0xf7e9ee,'gloss',{sides:5})
   }
   tube(curve([[-.014,.008,-.052],[0,.012,-.056],[.014,.008,-.052]],6),.0036,0xf7e9ee,'gloss',{sides:5});bake(g)
 }},
 {slot:'face',id:'monocle',name:'Monocle',price:140,build({ring,tube,curve,bake},g){
   ring(.03,.0042,0xe9b75a,'gold',{at:[.047,-.002,-.048],turn:[0,-.16,0]});
   tube(curve([[.076,-.006,-.043],[.094,-.06,-.02],[.09,-.14,-.02],[.06,-.2,-.03]],14),.0018,0xffe2a0,'gold',{sides:4});bake(g)
 }},
 {slot:'face',id:'patch',name:'Eye Patch',price:90,build({slab,ring,bake,PI},g){
   slab([[-.032,.022],[0,.026],[.032,.022],[.03,-.012],[0,-.036],[-.03,-.012]],.008,0x17161d,'leather',{smooth:true,bevel:.003,at:[-.046,.0,-.049],turn:[0,PI/2+.16,0]});
   ring(.124,.0042,0x17161d,'leather',{at:[0,.018,.122],turn:[PI/2-.1,.1,0],size:[1,1.3,1]});bake(g)
 }},
 {slot:'face',id:'moustache',name:'Grand Moustache',price:110,spot:'lip',build({tube,curve,bake},g){
   for(const d of [-1,1])tube(curve([[0,.012,-.007],[d*.022,.018,-.012],[d*.05,.006,-.004],[d*.074,.01,.012],[d*.084,.032,.016],[d*.071,.043,.012]],20),t=>.0145*Math.sin(Math.PI*(.36+.6*t))**.8+.0012,0x3a2418,'matt',{sides:9});bake(g)
 }},
 {slot:'face',id:'nose',name:'Red Nose',price:60,spot:'nose',build({ball,bake},g){ball(.031,0xe0202c,'gloss',{at:[0,.002,.002]});bake(g)}},
 {slot:'face',id:'snorkel',name:'Snorkel',price:220,build({slab,tube,curve,ring,bake,PI},g){
   const rim=[[-.088,.03],[-.05,.044],[0,.04],[.05,.044],[.088,.03],[.09,-.012],[.05,-.036],[.018,-.034],[0,-.012],[-.018,-.034],[-.05,-.036],[-.09,-.012]];
   slab(rim.map(([x,y])=>[x*1.12,y*1.2]),.04,0xff7a2c,'gloss',{smooth:true,bevel:.008,at:[0,.0,-.04],turn:[0,PI/2,0]});slab(rim.map(([x,y])=>[x*.94,y*.9]),.012,0x6fd0ee,'gloss',{smooth:true,bevel:.002,at:[0,.0,-.062],turn:[0,PI/2,0]});
   ring(.132,.008,0x17161d,'cloth',{at:[0,.0,.13],turn:[PI/2,0,0],size:[1,1.27,1]});
   tube(curve([[.03,-.085,-.07],[.09,-.09,-.05],[.142,-.05,.0],[.15,.05,.05],[.15,.2,.07],[.15,.24,.07]],20),.0125,0xff7a2c,'gloss',{sides:10});tube(curve([[.15,.2,.07],[.15,.243,.07]],2),.0145,0xf4f1ea,'gloss',{sides:10});bake(g)
 }},
 // Backs
 {slot:'back',id:'redcape',name:'Hero Cape',price:350,cape:Array.from({length:17},(_,i)=>[(i-8)/8,...i%16?[i%2?0xc01c28:0x8f1220,i%2?0xe0402c:0xa81c24]:[0xf0b92a,0xffd86a],.03*Math.sin(i*1.9)-.03*Math.cos(i/16*2*Math.PI)])},
 {slot:'back',id:'nightcape',name:'Starry Cape',price:450,cape:Array.from({length:17},(_,i)=>[(i-8)/8,...i%16?[i%2?0x27357e:0x161e52,i%2?0x7a4fd0:0x46309a]:[0xd6dee2,0xffffff],.03*Math.sin(i*1.9)-.03*Math.cos(i/16*2*Math.PI)])},
 {slot:'back',id:'angel',name:'Angel Wings',price:600,build({T,ball,tube,curve,bake},g){
   const wings=[-1,1].map(d=>{
     const w=new T.Group();w.position.set(d*.05,.1,.02);w.scale.setScalar(1.3);g.add(w);
     for(let i=0;i<9;i++){const u=i/8,l=.17+.2*Math.sin(Math.PI*(.25+.6*u)),a=.5+1.75*u;ball(1,i%2?0xffffff:0xe8edf6,'cloth',{at:[d*(.42*(1-u*.55)+.1),.3-.16*u*u-.1*u-l*.62,.03+.012*(i%3)],size:[.05,l,.012],turn:[0,0,d*(.5-.42*u)]});
       ball(1,0xf6f8fc,'cloth',{at:[d*(.34*(1-u*.6)+.06),.3-.15*u-.07,.012],size:[.042,.12,.018],turn:[0,0,d*(.7-.2*a*.3)]})}
     tube(curve([[0,0,0],[d*.14,.24,.01],[d*.32,.34,.02],[d*.5,.27,.03]],12),t=>.034*(1-t)+.012,0xf6f8fc,'cloth',{sides:10});bake(w);return w
   });
   return t=>wings.forEach((w,i)=>{w.rotation.y=(2*i-1)*(-.34-.26*Math.sin(2.6*t));w.rotation.z=(2*i-1)*.08*Math.sin(2.6*t+.6)})
 }},
 {slot:'back',id:'bat',name:'Bat Wings',price:600,build({T,slab,tube,curve,bake,PI},g){
   const wings=[-1,1].map(d=>{
     const w=new T.Group();w.position.set(d*.05,.1,.02);w.scale.setScalar(1.25);g.add(w);
     const tips=[[.62,.16],[.52,-.2],[.32,-.36],[.1,-.3]],top=[.26,.36];
     slab([[0,0],[.12,.22],top,tips[0],[.5,.02],tips[1],[.4,-.16],tips[2],[.2,-.2],tips[3]].map(([x,y])=>[x*d,y]),.01,0x5a1f3f,'leather',{bevel:.002,turn:[0,PI/2,0]});
     tube(curve([[0,0,0],[d*.12,.22,0],[d*top[0],top[1],0]],8),.02,0x24121c,'leather');for(const [x,y] of tips)tube(curve([[d*top[0],top[1],0],[d*(top[0]+x)/2+d*.03,(top[1]+y)/2+.03,.004],[d*x,y,0]],8),t=>.013*(1-t)+.003,0x24121c,'leather',{sides:6});
     tube(curve([[d*top[0],top[1],0],[d*(top[0]+.02),top[1]+.07,0]],3),t=>.012*(1-t)+.001,0xe9dfcd,'gloss',{sides:6});bake(w);return w
   });
   return t=>wings.forEach((w,i)=>{w.rotation.y=(2*i-1)*(-.36-.34*Math.sin(3.4*t));w.rotation.z=(2*i-1)*.1*Math.sin(3.4*t+.7)})
 }},
 {slot:'back',id:'key',name:'Wind-up Key',price:260,build({T,rod,ring,ball,bake,PI},g){
   ring(.052,.014,0x8f6a2a,'gold',{at:[0,0,-.02]});const k=new T.Group();g.add(k);
   rod(.02,.02,.2,0xf0b92a,'gold',{at:[0,0,.08],turn:[PI/2,0,0]});for(const d of [-1,1])ring(.066,.02,0xf0b92a,'gold',{at:[d*.082,0,.2],size:[1.1,1,.8]});ball(.034,0xf0b92a,'gold',{at:[0,0,.2],size:[1,1,.7]});bake(k);
   return t=>k.rotation.z=1.7*t
 }},
 {slot:'back',id:'jetpack',name:'Jetpack',price:700,build({T,lathe,ball,box,rod,ring,bake,PI},g){
   for(const d of [-1,1]){lathe([[.05,-.22],[.075,-.2],[.075,.14],[.055,.2],[.02,.245],[0,.25]],0xd6dee2,'steel',{at:[d*.095,0,.07]});for(const y of [-.12,.06])ring(.076,.007,0xe0402c,'gloss',{at:[d*.095,y,.07],turn:[PI/2,0,0]});
     lathe([[.032,-.21],[.06,-.29],[.052,-.29],[.026,-.21]],0x3a3d45,'steel',{at:[d*.095,0,.07]})}
   box(.13,.24,.06,0x3a3d45,'steel',{at:[0,-.01,.05]});ball(.03,0xe0402c,'gloss',{at:[0,.05,.085]});rod(.006,.006,.1,0x3a3d45,'steel',{at:[0,.16,.06]});ball(.012,0xffd23d,'glow',{at:[0,.215,.06]});bake(g);
   const f=new T.Group();f.position.set(0,-.29,.07);g.add(f);for(const d of [-1,1]){lathe([[0,-.3],[.028,-.12],[.048,-.02],[.04,0]],0xff8a2e,'glow',{at:[d*.095,0,0]});lathe([[0,-.19],[.018,-.08],[.03,-.01],[.024,.004]],0xfff0b0,'glow',{at:[d*.095,.002,.004]})}bake(f);
   return t=>f.scale.set(1,.72+.2*Math.sin(31*t)+.1*Math.sin(47*t),1)
 }},
 {slot:'back',id:'balloons',name:'Balloons',price:240,build({T,ball,tube,curve,lathe,bake},g){
   const b=new T.Group();g.add(b);
   [[0,.98,.08,0xe23b3b],[-.2,.86,.12,0x2f8fe0],[.2,.88,.06,0xffd23d],[-.09,.78,-.02,0x3fb45a],[.11,.74,.2,0xb45fe0]].forEach(([x,y,z,c])=>{ball(.125,c,'gloss',{at:[x,y,z],size:[1,1.18,1]});lathe([[.018,-.012],[.004,.006]],c,'gloss',{at:[x,y-.148,z]});tube(curve([[0,0,0],[x*.35,y*.4,z*.5],[x,y-.15,z]],10),.0022,0xf4f1ea,'cloth',{sides:4})});bake(b);
   return t=>{b.rotation.z=.09*Math.sin(1.3*t);b.rotation.x=.07*Math.sin(1.7*t+1)+.08}
 }},
 {slot:'back',id:'shell',name:'Turtle Shell',price:320,build({T,put,ring,bake,PI},g){
   const cell=v=>{const u=Math.atan2(v.x,v.y),r=Math.hypot(v.x,v.y),k=r<.4?0:1;return k?Math.abs(((u/PI*3+6.5)%1)-.5)>.43||r>.86&&r<.9?0x1f4a22:0x4f9a3c:r>.36?0x1f4a22:0x6fbf4a};
   put(new T.SphereGeometry(1,40,16,0,PI*2,0,PI/2).rotateX(PI/2),0,'gloss',{flat:true,size:[.24,.29,.15],at:[0,-.03,.0],paint:cell});ring(.245,.02,0xe6d3a0,'gloss',{at:[0,-.03,.004],size:[1,1.2,1]});bake(g)
 }},
 {slot:'back',id:'surf',name:'Surfboard',price:300,build({slab,box,bake,PI},g){
   const board=k=>Array.from({length:22},(_,i)=>{const a=i*PI/11;return [k*.19*Math.sin(a)*(1-.12*Math.cos(a)),k*.72*Math.cos(a)]}),put={turn:[0,PI/2,.34]};
   slab(board(1),.036,0xf7f3ea,'gloss',{smooth:true,bevel:.012,at:[0,.02,.07],...put});slab(board(.86),.04,0x25b0c4,'gloss',{smooth:true,bevel:.004,at:[0,.02,.071],...put});slab(board(.62),.044,0xffc93a,'gloss',{smooth:true,bevel:.003,at:[0,.02,.072],...put});slab(board(.36),.048,0xff6a3a,'gloss',{smooth:true,bevel:.003,at:[0,.02,.073],...put});
   slab([[0,0],[.1,-.02],[.09,.07],[.03,.1]],.012,0x1d2430,'gloss',{at:[.19,-.5,.09],turn:[0,0,.34]});bake(g)
 }},
 {slot:'back',id:'pack',name:'Hiking Pack',price:200,build({box,rod,ball,ring,bake,PI},g){
   ball(1,0x2f7a6a,'cloth',{at:[0,-.02,.08],size:[.17,.23,.1]});ball(1,0x3f9884,'cloth',{at:[0,.13,.09],size:[.16,.09,.1]});ball(1,0x27665a,'cloth',{at:[0,-.09,.15],size:[.12,.11,.06]});
   rod(.055,.055,.4,0xc8702c,'cloth',{at:[-.2,-.22,.1],turn:[0,0,-PI/2]});for(const x of [-.12,.12])ring(.057,.008,0x3a2418,'leather',{at:[x,-.22,.1],turn:[0,PI/2,0]});rod(.03,.03,.16,0xd6dee2,'steel',{at:[.17,-.05,.09]});rod(.022,.022,.03,0xe0402c,'gloss',{at:[.17,.05,.09]});
   for(const x of [-.06,.06])box(.018,.3,.012,0x3a2418,'leather',{at:[x,.02,.185],turn:[.12,0,0]});bake(g)
 }},
 // Outfits
 {slot:'outfit',id:'holiday',name:'Holiday Shirt',price:300,cut:'shirt',short:true,cloth:0x12958f,fold:0x0a4a4c,light:0x4fd0c4,pants:0xe6d9b8,
   print:(a,y,part)=>scatter(a*(part==='arm'?.085:.23),y,.088,(d,w,h)=>d<.008?0xffd23d:d<.037*(.58+.42*Math.abs(Math.cos(2.5*w)))?(h>.55?0xff5c8a:h>.25?0xfff2e6:0xffa53d):d<.043&&Math.cos(2*w+h*9)>.72?0x0b5c3a:null)??0x149a94},
 {slot:'outfit',id:'melontee',name:'Melon Tee',price:220,cut:'tee',cloth:0xe8384f,fold:0x8a1626,light:0xff7a86,
   print:(a,y,part)=>part==='arm'?(y<-.145?0x2f8a3c:y<-.13?0xeaf5d8:0xe8384f):y<.075?(Math.sin(11*a)>.2?0x1f6b2a:0x4fa744):y<.1?0xeaf5d8:scatter(a*.23,y,.07,(d,w)=>d<.011*(1+.5*Math.sin(w))?0x1a0f12:null)??0xe8384f},
 {slot:'outfit',id:'kit',name:'Number Ten',price:280,cut:'tee',cloth:0xf4f1ea,fold:0x8b8a92,light:0xffffff,pants:0x1c3f8f,
   print:(a,y,part)=>{
     if(part==='arm')return y<-.14?0xffffff:0x1c3f8f;
     const ten=(s,mid,px)=>{const i=Math.floor(s/px+5.5),j=Math.floor((mid-y)/px+3.5);return ['.#...###.','##..#...#','.#..#...#','.#..#...#','.#..#...#','.#..#...#','###..###.'][j]?.[i-1]==='#'};
     const back=Math.PI-Math.abs(a);
     return (back<1.1&&ten(Math.sign(a)*back*.24,.31,.026))||(Math.abs(a-.38)<.3&&ten(-(a-.38)*.25,.45,.0105))?0xffd23d:Math.floor((a+7.07)*2.54)%2?0x1c3f8f:0x2f64c8}},
 {slot:'outfit',id:'pyjamas',name:'Pyjamas',price:260,cut:'shirt',cloth:0xdfeaf6,fold:0x7f93b0,light:0xffffff,pants:0x9db9dc,
   print:(a,y,part)=>Math.sin(a*(part==='arm'?6:15))>.35?0x6f9bd6:scatter(a*(part==='arm'?.085:.23),y,.12,(d,w,h)=>d<.015&&h>.4?0xffd86a:null)??0xe6eef8},
 {slot:'outfit',id:'sweater',name:'Ugly Sweater',price:320,cut:'sweater',cloth:0xb81f2c,fold:0x5c0c14,light:0xe2525a,pants:0x24422f,
   print:(a,y,part)=>{
     const rows=['w.w.w.w.','wwwwwwww','gggggggg','...w....','..www...','.wwwww..','wwwwwww.','...y....','gggggggg','wwwwwwww','.w.w.w.w','........'],px=.0172,
       i=((Math.floor(a*(part==='arm'?.088:.23)/px)%8)+8)%8,j=((Math.floor(-y/px)%12)+12)%12;
     return {w:0xf6f2ea,g:0x1f7a45,y:0xffd23d}[rows[j][i]]??0xb81f2c}},
 {slot:'outfit',id:'roadcrew',name:'Road Crew Vest',price:240,cut:'tee',cloth:0xff6a1a,fold:0x9a3608,light:0xffa15c,pants:0x26344f,
   print:(a,y,part)=>{
     if(part==='arm')return y<-.06&&y>-.1?0xe6eef0:y<-.15?0xd8ff3a:0xff6a1a;
     const s=Math.min(Math.abs(a),Math.PI-Math.abs(a)),band=Math.min(Math.abs(y-.17),Math.abs(y-.33),y>.33?Math.abs(s-.62)*.23:1);return band<.02?0xe6eef0:band<.031?0xd8ff3a:0xff6a1a}},
 {slot:'outfit',id:'tracksuit',name:'Tracksuit',price:300,cut:'jacket',cloth:0x1f7a6a,fold:0x0c3a34,light:0x4fb8a4,lining:0x155a4e,pants:0x1f7a6a,plate:0x1f7a6a,knit:[[-1,0xf4f1ea]],
   print:(a,y,part,d)=>{
     if(part==='arm'){const s=Math.abs(a-d*Math.PI/2);return s>.08&&s<.3?0xf4f1ea:0x1f7a6a}
     return y>.475?0xf0b92a:y>.45?0xf4f1ea:0x1f7a6a}},
 {slot:'outfit',id:'kitchen',name:'Kitchen Whites',price:280,cut:'coat',cloth:0xf1efe9,fold:0x9d9aa2,light:0xffffff,lining:0xd8d5cf,pants:0x2b2d36,knit:[[-1,0xc8202c]]},
 {slot:'outfit',id:'bones',name:'Bone Hoodie',price:380,cut:'hoodie',cloth:0x1b1b22,fold:0x08080b,light:0x3a3a46,lining:0x111116,pants:0x15151a,
   print:(a,y,part,d)=>{
     if(part==='arm'){const s=Math.abs(a-d*.9),k=((-y+.02)%.33+.33)%.33;return y<.02&&s<(k<.04||k>.27?.34:.17)&&k<.3?0xf1ede2:null}
     const s=Math.min(Math.abs(a),Math.PI-Math.abs(a));
     if(y<.56&&y>.06&&s<.1)return (y*40)%1<.72?0xf1ede2:null;
     const r=y-.055*s*s+.012,k=((r-.2)%.066+.066)%.066;return r>.2&&r<.52&&s>.16&&s<1.18&&k<.034?0xf1ede2:null}},
 {slot:'outfit',id:'leopard',name:'Leopard Coat',price:480,cut:'coat',cloth:0xcf9850,fold:0x6b4420,light:0xf0c98a,lining:0x5a1f2c,pants:0x1d1a1c,knit:[[-1,0x17161a]],
   print:(a,y,part)=>scatter(a*(part==='arm'?.09:.24),y,.052,(d,w,h)=>{const r=.013+.006*h;return d<r?0x9a6228:d<r+.0085&&Math.cos(2*w+h*20)>-.72?0x2a180d:null})??0xcf9850},
 {slot:'outfit',id:'folk',name:'Zeybek Vest',price:420,cut:'jacket',cloth:0x2b3f7e,fold:0x121c3e,light:0x5670b8,lining:0xb3202c,pants:0x24305c,knit:[[.02,0xf4f1ea],[-1,0xb3202c]],
   print:(a,y,part)=>{
     if(part==='arm')return y<-.02?0xf4f1ea:Math.sin(60*y+3*a)>.3?0xe9b75a:0x2b3f7e;
     const s=Math.abs(a),edge=s-(.3+.55*Math.min(1,Math.max(0,(y-.12)/.5))**1.5);
     return edge<.42&&edge>.05&&Math.sin(70*y+5*Math.sin(16*edge))>.25||y<.075&&Math.sin(24*a)>0||s>2.3&&Math.hypot((Math.PI-s)*.24,y-.36)<.1&&Math.sin(8*Math.atan2(y-.36,Math.PI-s)+90*Math.hypot((Math.PI-s)*.24,y-.36))>.1?0xe9b75a:0x2b3f7e}},
 {slot:'outfit',id:'tuxedo',name:'Tuxedo',price:650,cut:'jacket',cloth:0x16161c,fold:0x050507,light:0x3a3a46,lining:0x2a2a35,pants:0x131318,plate:0x1f1f27,band:0xd6dee2,guard:0x121216,knit:[[-1,0xf7f6f2]],bow:0x9a1424},
 {slot:'outfit',id:'space',name:'Moon Suit',price:720,cut:'hoodie',cloth:0xe9ecef,fold:0x858d99,light:0xffffff,lining:0xf08a2c,pants:0xdfe3e8,plate:0xb8c0ca,boot:0x9aa3ae,guard:0x8d96a2,finish:[.4,.04],
   print:(a,y,part)=>{
     if(part==='arm')return y>-.17&&y<-.13?0xd8402a:y>-.23&&y<-.19?0x2f64c8:0xe9ecef;
     if(Math.abs(a)<.62&&y>.27&&y<.43){const i=Math.floor((a+.62)/.177),j=Math.floor((y-.27)/.053);return (a+.62)%.177<.035||(y-.27)%.053<.011?0x5c6672:[0xd8402a,0xffd23d,0x3fb45a,0x2f8fe0,0xf4f1ea,0x3a4350,0xff9f3c][(i*3+j*5)%7]}
     return y<.05?0xf08a2c:0xe9ecef}},
 {slot:'outfit',id:'glitter',name:'Glitter Shirt',price:850,cut:'shirt',cloth:0xd6b8ff,fold:0x5a3f8a,light:0xffffff,pants:0x3a2a5c,finish:[.95,-1],
   print:(a,y)=>{const k=Math.abs(Math.sin(Math.floor(a*20)*12.9+Math.floor(y*62)*78.2)*43758)%1;return k>.9?0xffffff:k>.68?0xff8fd0:k>.42?0x8fd0ff:k>.2?0xb48cff:0x6f4fc0}},
 // Weapons. The ones of the other fighters join them below.
 {slot:'weapon',id:'baguette',name:'Baguette',price:250,long:1.02,trail:[.5,1.6],voice:'wood',build({lathe,box,rod,bake,PI},g){
   const n=26,r=t=>.062*Math.sin(PI*(.06+.88*t))**.32;
   lathe(Array.from({length:n+1},(_,i)=>[i%n?r(i/n):0,-.24+1.26*i/n]),0,'matt',{size:[1,1,.86],paint:v=>{const t=(v.y+.24)/1.26,k=.5+.5*Math.sin(t*PI);return v.x>.02?(k>.5?0xc98338:0xb06d2a):k>.7?0xd99a4c:0xb87430}});
   for(let i=0;i<7;i++)box(.062,.014,.1,0xf3d59a,'matt',{at:[.028,.14+.115*i,0],turn:[.62,0,0]});
   rod(.069,.071,.36,0xf4efe2,'cloth',{at:[0,-.06,0],size:[1,1,.88]});for(let i=0;i<4;i++)box(.144,.012,.128,0x2f64c8,'cloth',{at:[0,-.19+.085*i,0],turn:[0,0,.18]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'skillet',name:'Frying Pan',price:280,long:1.0,trail:[.62,2],voice:'bonk',build({lathe,box,rod,ring,ball,bake,PI},g){
   box(.028,.5,.05,0x1d1d21,'leather',{at:[0,.1,0]});rod(.017,.017,.2,0x6b747f,'steel',{at:[0,.42,0]});ring(.02,.007,0x6b747f,'steel',{at:[0,-.17,0],turn:[0,PI/2,0]});
   lathe([[0,-.02],[.16,-.02],[.192,.03],[.2,.034],[.198,.024],[.166,-.03],[0,-.03]],0x2b2e36,'steel',{at:[0,.71,0],turn:[-PI/2,0,0]});
   ball(.09,0xfbf8f2,'gloss',{at:[.02,.72,-.012],size:[1,1.05,.12]});ball(.062,0xfbf8f2,'gloss',{at:[-.06,.68,-.012],size:[1,1,.14]});ball(.036,0xffb020,'gloss',{at:[.015,.725,-.024],size:[1,1,.6]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'tuna',name:'Tuna',price:320,long:1.05,trail:[.5,2],voice:'water',build({lathe,ball,slab,bake,PI},g){
   const n=26,r=t=>.022+.118*Math.sin(PI*Math.min(1,t*.93+.04))**1.25;
   lathe(Array.from({length:n+1},(_,i)=>[i===n?0:r(i/n),-.08+1.13*i/n]),0,'gloss',{size:[.62,1,1],paint:v=>v.z<-.012?0xe6eef4:v.z<.03?0x9fb6c8:0x24466e});
   slab([[0,.02],[.13,-.2],[.075,-.2],[0,-.08],[-.075,-.2],[-.13,-.2]],.014,0x24466e,'gloss',{bevel:.003});
   slab([[-.09,.42],[-.2,.34],[-.11,.55]],.01,0xf0b92a,'gloss',{bevel:.002});slab([[.09,.36],[.21,.3],[.13,.56]],.01,0x24466e,'gloss',{bevel:.002});
   for(const d of [-1,1]){ball(.02,0xffffff,'gloss',{at:[d*.055,.93,-.015],size:[.5,1,1]});ball(.011,0x0b0d14,'gloss',{at:[d*.064,.932,-.016],size:[.5,1,1]});slab([[-.02,.72],[-.1,.6],[.0,.66]],.008,0x315a86,'gloss',{bevel:.002,at:[d*.075,0,0],turn:[0,d*.35,0]})}
   for(let i=0;i<7;i++)slab([[.09-.008*i,.2+.03*i],[.108-.008*i,.21+.03*i],[.088-.008*i,.222+.03*i]],.008,0xf0b92a,'gloss',{bevel:.001,at:[0,-.12,-.03]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'brolly',name:'Umbrella',price:260,long:1.12,trail:[.6,1.3],voice:'wind',build({lathe,rod,tube,curve,ball,bake,PI},g){
   lathe([[.01,1.02],[.022,.98],[.05,.72],[.062,.42],[.05,.24],[.034,.2],[.05,.17],[.03,.16]],0,'cloth',{flat:true,paint:v=>Math.floor((Math.atan2(v.x,v.z)/PI+1)*4+.01+v.y*.6)%2?0xc8202c:0x7f111b});
   rod(.007,.005,.14,0xd6dee2,'steel',{at:[0,1.07,0]});rod(.034,.034,.018,0xf0b92a,'gold',{at:[0,.27,0],size:[1.35,1,1.35]});rod(.012,.012,.3,0xd6dee2,'steel',{at:[0,.06,0]});
   tube(curve([[0,.1,0],[0,-.16,0],[0,-.25,.03],[0,-.27,.08],[0,-.23,.12],[0,-.19,.12]],20),.019,0x7a4526,'wood',{sides:10});ball(.019,0x7a4526,'wood',{at:[0,-.19,.12]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'candy',name:'Candy Cane',price:240,long:1.1,trail:[.5,1.5],voice:'bell',build({tube,curve,ball,bake},g){
   const path=curve([[0,-.26,0],[0,0,0],[0,.5,0],[0,.88,0],[0,1.04,-.04],[0,1.09,-.14],[0,1.02,-.24],[0,.9,-.25]],70);
   tube(path,.034,0,'gloss',{sides:12,rest:{flat:true,paint:v=>Math.floor((v.y-v.z*.6+Math.atan2(v.x,v.z)*.016)*16+40)%2?0xf7f6f2:0xd8202c}});for(const p of [path[0],path.at(-1)])ball(.034,0xf7f6f2,'gloss',{at:p.toArray()});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'slugger',name:'Baseball Bat',price:220,long:1.02,trail:[.55,1.3],voice:'wood',build({lathe,ring,bake,PI},g){
   lathe([[0,-.27],[.034,-.268],[.036,-.25],[.02,-.235],[.019,.1],[.03,.4],[.046,.72],[.05,.94],[.04,1.0],[0,1.02]],0,'wood',{paint:v=>Math.sin(40*v.x+3*Math.sin(7*v.y))>.3?0xc98f4e:0xdca863});
   for(let i=0;i<9;i++)ring(.0205,.0065,0x1d1d21,'leather',{at:[0,-.2+.034*i,0],turn:[PI/2+.2,0,0]});for(const y of [.6,.66])ring(.044,.003,0xc8202c,'gloss',{at:[0,y,0],turn:[PI/2,0,0]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'plunger',name:'Plunger',price:150,long:.98,trail:[.6,1.6],voice:'water',build({rod,lathe,ball,bake},g){
   rod(.018,.018,1.0,0xc98f4e,'wood',{at:[0,.26,0]});ball(.022,0xc98f4e,'wood',{at:[0,-.24,0]});
   lathe([[.022,.74],[.045,.75],[.062,.79],[.1,.83],[.125,.9],[.128,.96],[.12,.98],[.112,.95],[.08,.86],[0,.84]],0xb8282c,'gloss');return bake(g,'Blade')
 }},
 {slot:'weapon',id:'pencil',name:'Giant Pencil',price:200,long:1.16,trail:[.5,1.1],voice:'wood',build({T,put,rod,bake},g){
   const six=(r,s,h,y,color,stuff,paint)=>put(new T.CylinderGeometry(s,r,h,6,1),color,stuff,{at:[0,y,0],flat:!!paint,paint});
   six(.042,.042,1.06,.33,0,'gloss',v=>Math.floor((Math.atan2(v.x,v.z)/Math.PI+1)*3+.01)%2?0xffc21f:0xf0a80c);six(.042,.012,.2,.96,0xf0cf9a,'wood');six(.013,.001,.07,1.095,0x22242c,'matt');
   rod(.044,.044,.07,0xc9d2da,'steel',{at:[0,-.235,0]});rod(.042,.04,.07,0xf28fa2,'matt',{at:[0,-.305,0]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'drumstick',name:'Drumstick',price:260,long:.96,trail:[.5,2],voice:'bonk',build({lathe,rod,ball,bake},g){
   rod(.026,.024,.62,0xf3ead6,'gloss',{at:[0,.08,0]});for(const d of [-1,1])ball(.036,0xf3ead6,'gloss',{at:[0,-.24,d*.024]});
   lathe([[.028,.24],[.05,.28],[.1,.42],[.15,.6],[.155,.74],[.12,.88],[.06,.95],[0,.965]],0,'gloss',{paint:v=>{const k=Math.sin(19*v.x+3)*Math.sin(17*v.y)*Math.sin(21*v.z+1);return k>.18?0xe0964a:k<-.2?0x8a4a1c:0xb8682a}});ball(.036,0xf7dfb8,'gloss',{at:[.09,.72,-.09],size:[1,1.6,.5],turn:[0,.7,.3]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'broom',name:'Broom',price:180,long:1.24,trail:[.7,1.8],voice:'wind',build({rod,ball,ring,lathe,put,T,bake,PI},g){
   rod(.018,.018,1.18,0x8a5a34,'wood',{at:[0,.3,0]});ball(.02,0xc8202c,'gloss',{at:[0,-.29,0]});
   lathe([[.03,.8],[.05,.84],[.058,.92],[.09,1.06],[.112,1.23],[.1,1.24],[0,1.2]],0,'matt',{size:[.6,1,1.35],flat:true,paint:v=>Math.sin(36*Math.atan2(v.x,v.z))>0?0xe6c06a:0xb98a3a});
   for(const y of [.845,.885])ring(.054,.008,0xc8202c,'cloth',{at:[0,y,0],turn:[PI/2,0,0],size:[.7,1.25,1]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'doner',name:'Döner Spit',price:520,long:1.12,trail:[.55,2],voice:'bonk',build({T,put,rod,ring,ball,lathe,bake,PI},g){
   rod(.02,.02,.3,0x7a4526,'wood',{at:[0,-.09,0]});rod(.009,.006,1.3,0xe6edf2,'steel',{at:[0,.47,0]});lathe([[0,.08],[.09,.084],[.098,.1],[.09,.106],[0,.108]],0xc9d2da,'steel');
   const meat=new T.CylinderGeometry(.17,.1,.74,26,20),p=meat.attributes.position;
   for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),y=p.getY(i),k=1+.05*Math.sin(21*y*PI+1.2*Math.sin(3*a))+.04*Math.sin(5*a+9*y);if(Math.hypot(p.getX(i),p.getZ(i))>.02){p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}}
   meat.computeVertexNormals();put(meat,0,'gloss',{at:[0,.49,0],flat:true,paint:v=>{const k=Math.sin(62*v.y+2*Math.sin(3*Math.atan2(v.x,v.z)))+.6*Math.sin(17*v.x+11*v.z+30*v.y);return k>.8?0xd99a5a:k>0?0xa85e2c:k>-.8?0x8a4520:0x5e2c14}});
   ball(.066,0xe0321f,'gloss',{at:[0,.91,0],size:[1,.8,1]});ball(.03,0x3f8f3a,'gloss',{at:[0,.965,0],size:[1.2,.4,1.2]});return bake(g,'Blade')
 }},
 {slot:'weapon',id:'neon',name:'Neon Blade',price:680,long:1.28,trail:[.2,1.6],voice:'ice',build({T,rod,ring,box,bake,PI},g){
   rod(.024,.026,.34,0x1a1c26,'leather',{at:[0,-.06,0]});for(let i=0;i<5;i++)ring(.026,.005,0x3a4056,'steel',{at:[0,-.18+.055*i,0],turn:[PI/2,0,0]});box(.05,.03,.17,0x2a2e3e,'steel',{at:[0,.125,0]});
   for(const z of [-.05,.05])box(.03,.98,.012,0xff4fc8,'glow',{at:[0,.64,z]});box(.03,.012,.112,0xff4fc8,'glow',{at:[0,1.13,0]});box(.012,.98,.086,0x3a1238,'gloss',{at:[0,.64,0]});
   for(let i=0;i<6;i++)box(.032,.055,.012,0x6ff0ff,'glow',{at:[0,.26+.15*i,0],turn:[.7,0,0]});box(.03,.17,.012,0x6ff0ff,'glow',{at:[0,1.2,-.022],turn:[.32,0,0]});box(.03,.17,.012,0x6ff0ff,'glow',{at:[0,1.2,.022],turn:[-.32,0,0]});return bake(g,'Blade')
 }}
,
 // Celebrations. Anyone can do them, so the weapon goes on the back first.
 {slot:'victory',id:'dab',at:0.9,name:'Dab',price:200,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[4,[-12,66,-28],[14,-8,14,-4,0,-4],[-70,90,-6],{nod:-24,look:-24}],[17,[-12,67,-28],[14,-8,14,-4,0,-4],[-71,91,-6],{nod:-24,look:-24}],
   [22,[70,90,-6],[-14,-8,-14,-4,0,4],[12,66,-28],{nod:-24,look:24}],[34,[71,91,-6],[-14,-8,-14,-4,0,4],[12,67,-28],{nod:-24,look:24}],[39,[-12,66,-28],[14,-8,14,-4,0,-4],[-70,90,-6],{nod:-24,look:-24}]],{loop:[4,39],cues:[[3,'clap'],[21,'clap']]})},
 {slot:'victory',id:'floss',at:0.42,name:'Floss',price:350,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],...sway(4,44,16,[[-8,-10,-34],[-12,-2,-8,-7,0,10],[-48,-8,14],{look:10}],[[48,-8,14],[12,-2,8,-7,0,-10],[8,-10,-34],{look:-10}])],{loop:[4,44],cues:Array.from({length:16},(_,i)=>[4+2.5*i,i%2?'clap':'beat'])})},
 {slot:'victory',id:'robot',at:2.5,name:'The Robot',price:300,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],...[[[36,62,-26],[24,0,0,0],[-36,4,-28],{look:-26}],[[36,4,-28],[-24,0,0,0],[-36,62,-26],{look:26}],[[26,36,-50],[0,-8,0,-6],[-26,36,-50],{nod:-14}],[[64,44,-6],[0,4,0,2],[-64,44,-6],{nod:8}],
   [[64,16,-10],[0,2,12,-2],[-62,72,-10],{look:-20}],[[62,72,-10],[0,2,-12,-2],[-64,16,-10],{look:20}],[[36,62,-26],[24,0,0,0],[-36,4,-28],{look:-26}]].flatMap((k,i)=>[[4+6*i,...k],[8.4+6*i,...k]])],{loop:[4,40],cues:Array.from({length:7},(_,i)=>[3.5+6*i,'knock']),faces:[[0,'calm']]})},
 {slot:'victory',id:'backflip',at:0.76,name:'Backflip',price:400,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[3,[34,-14,24],[0,-26,0,-34],[-34,-14,24],{nod:14}],[5,[20,100,-14],[0,12,0,8],[-20,100,-14],{hop:26,tumble:36}],[7.6,[24,10,-36],[0,-12,0,-6],[-24,10,-36],{hop:116,tumble:190,rf:[0,30,-12],lf:[0,30,-12]}],
   [10,[42,30,-22],[0,-8,0,-6],[-42,30,-22],{hop:24,tumble:346,rf:[0,8,-6],lf:[0,8,-6]}],[11.2,[48,8,-30],[0,-26,0,-36],[-48,8,-30],{tumble:360,nod:10}],[15,[20,104,-6],[0,8,0,6],[-20,104,-6],{tumble:360,nod:14}],[22,[20,103,-6],[0,8,0,6],[-20,103,-6],{tumble:360,nod:14}],
   ...sway(28,60,8,[[34,84,-16],[-8,2,0,4],[-34,40,-26],{tumble:360,nod:8}],[[34,40,-26],[8,2,0,0],[-34,84,-16],{tumble:360,nod:8}])],{loop:[28,60],cues:[[4,'jump'],[11,'heavy'],[15,'clap']]})},
 {slot:'victory',id:'halay',at:1.05,name:'Halay',price:450,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],...Array.from({length:17},(_,i)=>{
   const a=i*Math.PI/2,b=i%4,kick=[{},{lf:[4,16,-30]},{},{rf:[-4,16,-30]}][b];return [5+2.5*i,[40+9*Math.cos(a),96+5*Math.sin(a),-12],[[0,8,0,-8][b],[0,5,0,5][b],[0,4,0,-4][b],[-9,3,-9,3][b],0,[-7,-9,7,9][b]],[-50,34+4*(b%2),-12],{...kick,nod:4,look:[0,-8,0,8][b]}]})],{loop:[5,45],cues:Array.from({length:16},(_,i)=>[5+2.5*i,i%4===3?'clap':i%2?'tick':'beat'])})},
 {slot:'victory',id:'zeybek',at:0.8,name:'Zeybek',price:550,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[8,[66,50,-12],[-6,5,0,2],[-66,50,-12],{nod:12}],[16,[66,46,-14],[-10,4,-8,-6,0,8],[-64,60,-14],{nod:12,spin:60,rf:[4,22,-20]}],[23,[64,60,-14],[10,4,8,-6,0,-8],[-66,46,-14],{nod:12,spin:150,lf:[-4,22,-20]}],[31,[66,50,-12],[0,5,0,3],[-66,50,-12],{nod:12,spin:270}],
   [37,[60,56,-12],[0,3,0,4],[-60,56,-12],{nod:8,spin:360}],[42,[24,-52,-34],[-8,-34,0,-50,6],[-62,44,2],{nod:20,spin:360,stride:22,stance:6}],[49,[24,-52,-34],[-8,-34,0,-50,6],[-62,46,2],{nod:22,spin:360,stride:22,stance:6}],[57,[66,58,-10],[0,8,0,4],[-66,58,-10],{nod:16,spin:360}],[70,[66,50,-12],[-6,5,0,2],[-66,50,-12],{nod:12,spin:360}]],{loop:[8,70],cues:[[8,'tick'],[16,'beat'],[23,'beat'],[31,'tick'],[42,'heavy'],[57,'clap']],faces:[[0,'proud']]})},
 {slot:'victory',id:'tea',at:2.4,name:'Tea Break',price:380,win:hands([[0,[30,10,-10],[0,0],[-30,10,-10]],[7,[24,12,-32],[0,-4,0,-49,6],[-28,-2,-26],{stance:9}],[12,[20,20,-36],[0,2,0,-50,6],[-28,-2,-26],{stance:9,nod:-10}],[20,[9,55,-29],[0,6,0,-50,6],[-28,-2,-26],{stance:9,nod:8}],[27,[9,57,-28],[0,9,0,-50,6],[-28,-2,-26],{stance:9,nod:16}],
   [34,[24,24,-38],[-4,4,0,-50,6],[-28,-2,-26],{stance:9,nod:6,look:14}],[50,[24,24,-38],[4,4,0,-50,6],[-28,-2,-26],{stance:9,nod:6,look:-16}],[62,[20,20,-36],[0,2,0,-50,6],[-28,-2,-26],{stance:9,nod:-10}]],{loop:[12,62],cues:[[8,'knock'],[33,'yawn']],faces:[[0,'calm'],[31,'yawn'],[40,'calm']]})}
];
// Every fighter's own weapon is for sale to the other nine.
for(const a of arms)goods.push({slot:'weapon',price:500,...a});
const ware=Object.fromEntries(goods.map(g=>[g.id,g]));
