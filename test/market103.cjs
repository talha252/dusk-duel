'use strict';
// node test/market103.cjs   the goods of the market, coins, saves and what other players see. Pack v0.8 first
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
const page=read('work/v08/index.html');
{
 // Every one of the goods on two fighters, with the simpler models of the CPU renderer.
 const T={},library=page.match(/<script>([\s\S]*?)<\/script>/)[1];
 Function('module','exports',library)({exports:T},T);
 const {createDuel,createFighter,createPerson,goods,moves,roster,ware,workshop}=Function('THREE',['v08/engine','v08/arms','v08/moves','v08/goods','v07/people','v07/fighters'].map(f=>read(f+'.js')).join('\n;\n')+
  ';return {createDuel,createFighter,createPerson,goods,moves,roster,ware,workshop}')(T);
 assert.equal(Object.keys(ware).length,goods.length,'Two goods share an id');
 const fine=root=>{let n=0;root.updateMatrixWorld(true);root.traverse(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite));if(o.isMesh){n++;assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))}});return n};
 for(const [i,item] of goods.entries()){
  assert.match(item.id,/^[a-z0-9-]{1,30}$/);assert.ok(item.name&&Number.isInteger(item.price)&&item.price>0,item.id);
  if(item.slot==='weapon')assert.ok(item.long>.5&&item.voice&&item.trail.length===2,item.id);
  if(item.slot==='victory')assert.ok(item.win.loop[1]/100<=item.win.to+1e-9&&item.at>0,item.id);
  for(const hero of [i%roster.length,(i+3)%roster.length]){
   const m=createFighter(hero,true,{[item.slot]:item.id}),p={hero,action:'idle',hp:1,x:0,y:0,z:0,yaw:0,phase:0,moveX:0,moveZ:0,reactTime:0,counter:0,boost:0};
   m.pose(p,1,1/60,0);assert.ok(fine(m.root)>10,item.id);
   m.pose({...p,action:'swing',combo:3,phase:.4,duration:.8},1.2,1/60,0);m.pose({...p,salute:item.at||3},2,1/60,0);fine(m.root);
   if(item.slot==='weapon'){assert.equal(m.voice,item.voice);let blades=0;m.root.traverse(o=>blades+=+(o.name==='Blade'));assert.ok(blades>=(moves[hero].pair?2:1),item.id)}
   if(item.slot==='victory')assert.equal(m.celebration.win,item.win)
  }
 }
 const names=Object.groupBy(goods,g=>g.slot);
 assert.deepEqual(Object.keys(names).sort(),['back','face','hat','outfit','victory','weapon']);
 // A look is only paint: the simulation has never heard of it.
 assert.doesNotMatch(read('v08/engine.js'),/ware|look\b.*goods/);assert.ok(createDuel&&createPerson&&workshop);
 console.log('PASS '+goods.length+' goods, each worn, swung and danced')
}
const {JSDOM,VirtualConsole}=require('jsdom');
function open(store={}){
 const errors=[],log=new VirtualConsole();log.on('jsdomError',e=>errors.push(e.detail||e));log.on('error',e=>errors.push(e));
 const html=page.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'').replace(/src="data:image\/[^"]+"/gi,'src=""');
 const {window:w}=new JSDOM(html,{url:'http://duel.invalid/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:log});
 w.requestAnimationFrame=()=>0;w.Element.prototype.animate=()=>({});
 for(const [k,v] of Object.entries(store))w.localStorage.setItem(k,JSON.stringify(v));
 w.eval([...w.document.scripts].at(-1).textContent+'\nconst dressed={};world={draw(){},collision(){},place(){return true},portraits:()=>[],picture:()=>"",dress(hero,look){const next=JSON.stringify(look),was=dressed[hero];dressed[hero]=next;return was!==next}};window.run=code=>eval(code);');
 return {w,errors,run:w.run,plain:code=>JSON.parse(JSON.stringify(w.run(code)??null)),click:id=>w.document.getElementById(id).click(),shelf:id=>w.document.querySelector('[data-good="'+id+'"]').click()}
}
{
 const {w,run,plain,click,shelf,errors}=open();
 assert.ok(run("goods.every(g=>slots[g.slot]&&(g.slot!=='weapon'||tunes[g.voice+'Hit']))"),'A slot or a sound is missing');
 assert.equal(run('coins()'),300);
 run("preference=4;openMarket()");shelf('fez');
 assert.deepEqual(plain('looks.owned'),[],'Trying on is free');assert.equal(run('dressed[4]'),'{"hat":"fez"}');
 click('mBuy');assert.equal(run('coins()'),180);assert.deepEqual(plain('myLook(4)'),{hat:'fez'});assert.deepEqual(plain('myLook(5)'),{});
 shelf('disco');assert.ok(w.document.getElementById('mBuy').disabled);assert.ok(!run("buy('disco')"));assert.ok(!run("buy('fez')"));assert.equal(run('coins()'),180);
 click('closePanel');assert.equal(run('dressed[4]'),'{"hat":"fez"}','A hat nobody paid for goes back on the shelf');
 run('earnCareer(4,true,[0,0,0])');assert.equal(run('coins()'),270,'A win brings as many coins as XP');
 // The same after a reload, and for a fighter who takes it off
 const store=Object.fromEntries(['dusk.career.v1','dusk.looks.v1'].map(k=>[k,JSON.parse(w.localStorage.getItem(k))]));
 const again=open(store);assert.equal(again.run('coins()'),270);assert.deepEqual(again.plain('myLook(4)'),{hat:'fez'});
 again.run("preference=4;openMarket()");again.click('mBuy');assert.deepEqual(again.plain('looks'),{owned:['fez'],worn:[{},{},{},{},{}]});
 assert.deepEqual([errors,again.errors],[[],[]]);
 // Goods of a newer version stay in the save and out of sight. Nobody wears what they do not own.
 const later=open({'dusk.looks.v1':{owned:['fez','hoverboard','<b>',7],worn:[{hat:'fez',feet:'hoverboard',face:'shades'},null,5]}});
 assert.deepEqual(later.plain('myLook(0)'),{hat:'fez'});later.run('saveCareer()');
 assert.deepEqual(JSON.parse(later.w.localStorage.getItem('dusk.looks.v1')),{owned:['fez','hoverboard'],worn:[{hat:'fez',feet:'hoverboard',face:'shades'},{},{}]});
 // A save from before the market, or without anything bought, looks as it always did.
 const old=open();old.run("restoreProfile({career:readCareer(),lessons:[],best:0})");assert.deepEqual(Object.keys(old.plain('profileData()')),['career','lessons','best']);
 assert.deepEqual([...later.errors,...old.errors],[]);
 console.log('PASS trying on, buying, wearing, coins, reloads and saves of other versions')
}
{
 const {run,plain,errors}=open({'dusk.looks.v1':{owned:['duck'],worn:[{hat:'duck'}]}});
 run("window.sent=[];link={host:true,send:m=>(window.sent.push(m),true),close(){}};me=0;picks=[0,1];mode='lobby';confirmPick(-1)");
 assert.deepEqual(plain("window.sent[0].look"),{hat:'duck'});
 run("agree({k:'ready',n:-1,hero:3,version:networkVersion,cast:castMark,format:'classic',venue:0,upgraded:false,level:4,look:{hat:'halo',weapon:'fez',back:'<img>',shoes:'x',face:9}})");
 assert.deepEqual(plain('rivalLook'),{hat:'halo'},'Only known goods in their own slot');
 run('start(0)');assert.deepEqual([run('dressed[0]'),run('dressed[3]')],['{"hat":"duck"}','{"hat":"halo"}']);
 run('menu()');assert.equal(run('dressed[3]'),'{}','Back home everyone wears your own choice');
 run("teamLooks=[{face:'nose'},{},false,false];beginTeam({picks:[2,0,3,4],seat:1,venue:0,humans:[0,1],host:false,builds:[],send:()=>true})");
 assert.deepEqual([2,0,3].map(h=>run('dressed['+h+']')),['{"face":"nose"}','{"hat":"duck"}','{}']);
 assert.deepEqual(errors,[]);
 console.log('PASS both players see each other in their own look, in duels and teams')
}
