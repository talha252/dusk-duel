'use strict';
// Proves that a change leaves every picture as it was. Draws the same scenes with the files of another commit and with
// the files as they are now, and compares everything that would reach the screen: each joint, corner, color and light.
// Nothing is rendered, so it needs no graphics card. The game itself never loads this file.
const {parseArgs}=require('node:util'),{createHash}=require('node:crypto'),{availableParallelism}=require('node:os');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const gameSource=require('./source.cjs');
const help=`Check that fighters, moves, effects and celebrations look the same as in another commit.

  node tools/looks.cjs                 the files as they are now against main
  node tools/looks.cjs --base HEAD     against the last commit
  node tools/looks.cjs --only ren      only scenes with this in their name

It draws every move and celebration of every fighter, in full and light detail, every face, knockouts, whole fights
and the goods of the market. A difference is named with the scene, the picture and the part of the body or effect.`;
// The modules up to the move viewer, in the order in which the page runs them.
function modules(read){
 const pack=read('tools/pack.py'),list=pack.match(/modules = \[.*?"""([\s\S]*?)"""/)[1].trim().split(/\s+/);
 return list.filter(name=>/^(combat|arenas|fighters|scene)\//.test(name)&&!/\/(intro|soundscape|sounds)$/.test(name))
   .map(name=>read('src/'+name+'.js'))
}
function load(read,random){
 const T={},math=Object.create(Math);math.random=random;
 Function('module','exports',read('src/template.html').match(/<script>([\s\S]*?)<\/script>/)[1])({exports:T},T);
 let shot=null;
 // Stands in for the graphics card and keeps what it is asked to draw.
 const library={...T,WebGLRenderer:class{constructor(){this.shadowMap={}}setPixelRatio(){}setSize(){}render(scene,camera){shot=[scene,camera]}}};
 const context=()=>new Proxy(function(){},{get:(_,name)=>name==='getImageData'||name==='createImageData'?(x,y,w,h)=>({data:new Uint8ClampedArray(4*(w||x)*(h||y))}):context(),set:()=>true,apply:()=>context()});
 const canvas=()=>({width:960,height:540,clientWidth:960,clientHeight:540,style:{},getContext:kind=>kind==='webgl2'||kind==='2d'?context():null,toDataURL:()=>''});
 const document={createElement:canvas,querySelector:()=>null,getElementById:()=>null};
 const game=Function('THREE','Math','document','gameVersion','madeFighters',modules(read).join('\n;\n')+
   ';makeSoftwareRenderer=()=>new THREE.WebGLRenderer();return {createDuel,roster,sequence,exhibitView,victoryFrame,makeWorld,createFighter,ware,FEELINGS,venues}')(library,math,document,'v0',[]);
 return {...game,T,canvas,context,shot:()=>shot}
}
// The same numbers in the same order on every run.
const dice=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
// Corners change only together with their version number, so most of them are read once.
const known=new WeakMap();
function corners(a){
 const version=a.version??a.data?.version,old=known.get(a);
 if(old&&old[0]===version)return old[1];
 const data=a.array||a.data.array,sum=createHash('md5').update(Buffer.from(data.buffer,data.byteOffset,data.byteLength)).digest('base64');
 known.set(a,[version,sum]);return sum
}
const surface=m=>[m.type,m.color?.getHex(),m.emissive?.getHex(),m.emissiveIntensity,m.opacity,m.transparent,m.blending,m.side,m.depthTest,m.depthWrite,m.vertexColors,m.fog,m.roughness,m.metalness].join();
function name(o){
 const names=[];for(;o;o=o.parent)if(o.name)names.push(o.name);
 return names.reverse().join(' > ')||'something without a name'
}
// Everything visible, one entry each: its name and all that decides how it looks.
function visible([scene,camera]){
 const list=[];scene.updateMatrixWorld();
 list.push(['The camera',camera.matrixWorld.elements.join()+camera.projectionMatrix.elements.join()]);
 scene.traverseVisible(o=>{
   const parts=[o.type,o.matrixWorld.elements.join(),o.renderOrder,o.castShadow];
   if(o.isLight)parts.push(o.color.getHex(),o.intensity,o.groundColor?.getHex());
   const g=o.geometry;
   if(g)parts.push(Object.keys(g.attributes).map(k=>k+corners(g.attributes[k])).join(),g.index&&corners(g.index),g.drawRange.start,g.drawRange.count);
   if(o.instanceMatrix)parts.push(o.count,corners(o.instanceMatrix),o.instanceColor&&corners(o.instanceColor));
   if(o.material)parts.push([o.material].flat().map(surface).join());
   list.push([o,parts.join('|')])
 });
 return list
}
function difference(a,b){
 for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]?.[1]!==b[i]?.[1]){
   const [o,now]=b[i]||a[i],was=a[i]?.[1]?.split('|')||[],is=now.split('|');
   const what=!a[i]||!b[i]||was[0]!==is[0]?'there are other things on screen ('+a.length+' before, '+b.length+' now)':was[1]!==is[1]?'moved':'has another shape, color or light';
   return (typeof o==='string'?o:name(o))+' '+what
 }
 return ''
}
// Each scene is a name and a function that draws picture after picture.
function scenarios(game,world,light){
 const {roster,sequence,exhibitView,createDuel}=game,list=[],add=(name,play)=>list.push({name,play});
 const moves=['first skill','second skill','third skill','finisher','counter','feint','victory'];
 function* clip(world,hero,slot,step){
   const {frames,move}=sequence(hero,slot,(hero+1)%roster.length);let seen=0;
   for(let i=0;i<frames.length;i+=step){
     const g=frames[i];for(const f of g.fx)if(f.id>seen){seen=f.id;if(g.t-f.at<.12)world.collision(f)}
     world.draw(g,0,i?step/60:0,!i,slot===6?{turn:0}:exhibitView(g,16/9,move,0));yield game.shot()
   }
 }
 function* fight(heroes,seconds){
   const {g,tick}=createDuel(heroes);let seen=0;
   for(let n=0;n<seconds*60&&g.stage!=='over';n++){
     tick();for(const f of g.fx)if(f.id>seen){seen=f.id;world.collision(f)}
     if(n%6===0){world.draw(g,0,.1,!n,null,heroes[0]%game.venues.length);yield game.shot()}
   }
 }
 roster.forEach((r,hero)=>{
   moves.forEach((move,slot)=>{
     add(r.name+', '+move,()=>clip(world,hero,slot,4));
     add(r.name+', '+move+', light',()=>clip(light(),hero,slot,12))
   });
   add(r.name+', faces',function*(){
     const model=world.model(hero);
     for(const feeling of Object.keys(game.FEELINGS)){model.feel(feeling,0);yield [model.root,new game.T.Camera()]}
     model.feel('calm',0)
   });
   add(r.name+' against '+roster[(hero+4)%roster.length].name,()=>fight([hero,(hero+4)%roster.length],45))
 });
 add('Team fight',()=>fight([0,3,6,9],30));
 add('Team fight, the other seats',()=>fight([8,5,2,1],30));
 Object.values(game.ware).forEach((item,i)=>add('Good '+item.id,function*(){
   const hero=i%roster.length;
   world.dress(hero,{[item.slot]:item.id});
   const g=createDuel([hero,(hero+1)%roster.length]).g;
   for(const t of [0,.4]){world.draw(Object.assign(g,{t}),0,t,!t,null,0);yield game.shot()}
   world.dress(hero,{})
 }));
 add('Portraits',function*(){for(const hero of roster.keys()){world.portraits(240,hero);yield game.shot()}});
 return list
}
// before and now read a file as text. only picks scenes.
function looks(before,now,{only=()=>true}={}){
 const sides=[before,now].map(read=>{
   let random=dice(1);const game=load(read,()=>random());
   // Building a world takes seconds, so the light one waits until a scene needs it.
   const world=game.makeWorld(game.canvas());let plain;
   const light=()=>plain||=game.makeWorld({...game.canvas(),getContext:kind=>kind==='2d'?game.context():null});
   return {scenes:new Map(scenarios(game,world,light).map(s=>[s.name,s])),start:seed=>{random=dice(seed)}}
 });
 const [old,today]=sides,differences=[];let pictures=0,scenes=0,skipped=0,seed=7;
 for(const {name} of [...today.scenes.values()].filter(only)){
   seed++;
   if(!old.scenes.has(name)){skipped++;continue}
   scenes++;
   const runs=sides.map(side=>side.scenes.get(name).play());
   for(let k=1;;k++){
     // Each side rolls the same dice, whatever the other one does.
     const [a,b]=runs.map((run,i)=>{sides[i].start(seed*1e4+k);const next=run.next();return next.done?null:visible(next.value)});
     if(!a&&!b)break;
     const found=a&&b?difference(a,b):'one ends earlier than the other';
     pictures++;
     if(found){differences.push(name+', picture '+k+': '+found);break}
   }
 }
 return {scenes,skipped,pictures,differences}
}
module.exports={looks};
// One part of the scenes, since the whole takes minutes on one processor.
function part({base,only,share,of}){
 console.warn=()=>{};
 return looks(file=>gameSource(file,base),file=>gameSource(file),{only:(s,i)=>i%of===share&&(!only||s.name.toLowerCase().includes(only.toLowerCase()))})
}
if(!isMainThread&&workerData?.looks)parentPort.postMessage(part(workerData.looks));
else if(require.main===module)(async()=>{
 const {values}=parseArgs({options:{base:{type:'string',default:'main'},only:{type:'string'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log(help);return}
 const of=Math.min(4,availableParallelism()),parts=await Promise.all(Array.from({length:of},(_,share)=>new Promise((done,fail)=>
   new Worker(__filename,{workerData:{looks:{...values,share,of}}}).on('message',done).on('error',fail))));
 const sum=k=>parts.reduce((n,p)=>n+p[k],0),differences=parts.flatMap(p=>p.differences);
 const count=sum('scenes')+' scenes, '+(sum('skipped')?sum('skipped')+' more that '+values.base+' does not have, ':'')+sum('pictures').toLocaleString('en-US')+' pictures';
 if(!sum('scenes'))throw Error('No scene has this in its name');
 if(differences.length){console.log('Different from '+values.base+' in '+differences.length+' scenes ('+count+'):\n'+differences.join('\n'));process.exitCode=1}
 else console.log('Looks the same as '+values.base+': '+count)
})();
