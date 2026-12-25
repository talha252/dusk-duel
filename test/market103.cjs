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
 // The simulation has never heard of the market. All it gets is the build.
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
 assert.ok(run("goods.every(g=>slots[g.slot]&&(g.slot!=='weapon'||tunes[g.voice+'Hit'])&&!(g.win?.cues||[]).some(([,type])=>!tunes[type]&&typeof type!=='string'))"),'A slot or a sound is missing');
 assert.equal(run('coins()'),300);
 run("preference=4;openMarket('hat')");shelf('kasa');
 assert.deepEqual(plain('looks.owned'),[],'Trying on is free');assert.equal(run('dressed[4]'),'{"hat":"kasa"}');
 click('mBuy');assert.equal(run('coins()'),200);assert.deepEqual(plain('myLook(4)'),{hat:'kasa'});assert.deepEqual(plain('myLook(5)'),{});
 shelf('dragonhelm');assert.ok(w.document.getElementById('mBuy').disabled);assert.ok(!run("buy('dragonhelm')"));assert.ok(!run("buy('kasa')"));assert.equal(run('coins()'),200);
 click('closePanel');assert.equal(run('dressed[4]'),'{"hat":"kasa"}','A hat nobody paid for goes back on the shelf');
 run('earnCareer(4,true,[0,0,0])');assert.equal(run('coins()'),290,'A win brings as many coins as XP');
 // The same after a reload, and for a fighter who takes it off
 const store=Object.fromEntries(['dusk.career.v1','dusk.looks.v1'].map(k=>[k,JSON.parse(w.localStorage.getItem(k))]));
 const again=open(store);assert.equal(again.run('coins()'),290);assert.deepEqual(again.plain('myLook(4)'),{hat:'kasa'});
 again.run("preference=4;openMarket('hat')");again.click('mBuy');assert.deepEqual(again.plain('looks'),{owned:['kasa'],worn:[{},{},{},{},{}]});
 assert.deepEqual([errors,again.errors],[[],[]]);
 // Gear counts a little with full upgrades, never above the engine's 8% together with the career, and never in balanced matches.
 const set={weapon:'hellfire',face:'demonking',hat:'dragonhelm',outfit:'ronin',back:'warcape',victory:'warcry'},strong=open({'dusk.looks.v1':{owned:Object.values(set),worn:[set,{hat:'duck'},{hat:'oni'}]}});
 assert.deepEqual([0,1,2].map(h=>strong.plain('gearBonus('+h+')')),[[4,3,1],[0,0,0],[0,0,0]]);
 const build=()=>{const b=strong.plain('careerBuild(0)');return [b.power,b.guard,b.speed]};assert.deepEqual(build(),[4,3,1]);
 strong.run("loadCareer({v:1,fighters:[{xp:99999,gear:[1,2,3]}]})");assert.deepEqual(build(),[8,6,4],'4+2+2+4 damage stops at 8');
 const sent=full=>strong.plain("(()=>{link={host:true,send:m=>(window.sent=m,true),close(){}};me=0;picks=[0,1];upgraded="+full+";sendPick();return ['power','guard','speed'].map(k=>window.sent.build[k])})()");
 assert.deepEqual([sent(false),sent(true)],[[0,0,0],[8,6,4]]);assert.deepEqual(strong.errors,[]);
 // Goods of another version stay in the save and out of sight, and cost nothing here. Nobody wears what they do not own.
 const later=open({'dusk.looks.v1':{owned:['kasa','hoverboard','<b>',7],worn:[{hat:'kasa',feet:'hoverboard',face:'tsuba'},null,5]}});
 assert.deepEqual(later.plain('myLook(0)'),{hat:'kasa'});assert.equal(later.run('coins()'),200,'What the market no longer sells gives its coins back');later.run('saveCareer()');
 assert.deepEqual(JSON.parse(later.w.localStorage.getItem('dusk.looks.v1')),{owned:['kasa','hoverboard'],worn:[{hat:'kasa',feet:'hoverboard',face:'tsuba'},{},{}]});
 // A save from before the market, or without anything bought, looks as it always did.
 const old=open();old.run("restoreProfile({career:readCareer(),lessons:[],best:0})");assert.deepEqual(Object.keys(old.plain('profileData()')),['career','lessons','best']);
 assert.deepEqual([...later.errors,...old.errors],[]);
 console.log('PASS trying on, buying, wearing, coins, reloads and saves of other versions')
}
{
 const {run,plain,errors}=open({'dusk.looks.v1':{owned:['duck'],worn:[{hat:'duck'}]}});
 run("window.sent=[];link={host:true,send:m=>(window.sent.push(m),true),close(){}};me=0;picks=[0,1];mode='lobby';confirmPick(-1)");
 assert.deepEqual(plain("window.sent[0].look"),{hat:'duck'});
 run("agree({k:'ready',n:-1,hero:3,version:networkVersion,cast:castMark,format:'classic',venue:0,upgraded:false,level:4,look:{hat:'crescent',weapon:'kasa',back:'<img>',shoes:'x',face:9}})");
 assert.deepEqual(plain('rivalLook'),{hat:'crescent'},'Only known goods in their own slot');
 run('start(0)');assert.deepEqual([run('dressed[0]'),run('dressed[3]')],['{"hat":"duck"}','{"hat":"crescent"}']);
 run("world.double=(...a)=>window.doubled=a;window.doubled=[1]");run('menu()');assert.equal(run('dressed[3]'),'{}','Back home everyone wears your own choice');
 assert.deepEqual(plain('window.doubled'),[],'The rival of a mirror duel must not stay in the menus');
 run("teamLooks=[{face:'oni'},{},false,false];beginTeam({picks:[2,0,3,4],seat:1,venue:0,humans:[0,1],host:false,builds:[],send:()=>true})");
 assert.deepEqual([2,0,3].map(h=>run('dressed['+h+']')),['{"face":"oni"}','{"hat":"duck"}','{}']);
 assert.deepEqual(errors,[]);
 console.log('PASS both players see each other in their own look, in duels and teams')
}
