'use strict';
// node test/cast094.cjs               the game with 1, 4 and 12 more fighters than it has. Pack v0.8 first
// node test/cast094.cjs --page 4 F    write such a page to F, to look at the menus
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=require('../tools/source.cjs');
const page=read('work/v08/index.html');
// These lists need one entry per fighter. All but measured follow from the blocks in v08/roster.js.
const lists=['measured','counterNames','tones','finals','victoryMoves','handbook.fighters'];
const roster=' roster[i]={speed,power,arrow,draw,reach,...fighter}\n});\n';
const start='let preference=0, me=0, link=null';
function after(text,mark,extra){
 assert.equal(text.split(mark).length,2,'Update the marker '+mark);
 return text.replace(mark,()=>mark+extra)
}
const guests=more=>`for(let i=0;i<${more};i++)roster.push({...roster[i%8],name:'Guest '+(roster.length+1),look:i%8});\n`;
const crowd=(html,more)=>after(html,roster,guests(more))
 .replace(start,()=>`for(const list of [${lists}])while(list.length<roster.length)list.push(list[(list.length-8)%8]);\n`+start);
if(process.argv[2]==='--page'){fs.writeFileSync(process.argv[4],crowd(page,+process.argv[3]));return}

// The relay keeps its own list. It decides which fighters a room accepts and names them in reports.
const served=[...read('deploy/reconnect.py').match(/^FIGHTERS = \((.*)\)$/m)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]);
const {JSDOM,VirtualConsole}=require('jsdom');
const fighter=xp=>({xp,matches:3,wins:2,uses:[3,0,0],paths:[0,0,0],gear:[0,0,0]});
function open(more,saved){
 const errors=[],log=new VirtualConsole();
 log.on('jsdomError',e=>errors.push(e.detail||e));log.on('error',e=>errors.push(e));
 const html=(more?crowd(page,more):page).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'').replace(/src="data:image\/[^"]+"/gi,'src=""');
 const {window:w}=new JSDOM(html,{url:'http://duel.invalid/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:log});
 w.requestAnimationFrame=()=>0;w.Element.prototype.animate=()=>({});
 if(saved)w.localStorage.setItem('dusk.career.v1',JSON.stringify(saved));
 w.eval([...w.document.scripts].at(-1).textContent+'\nworld={draw(){},collision(){},place(){return true},portraits:()=>[]};window.run=code=>eval(code);');
 return {w,run:w.run,errors,all:q=>[...w.document.querySelectorAll(q)]}
}
{
 const {run}=open(0),n=run('roster.length');
 assert.deepEqual(served,Array.from(run('roster.map(r=>r.name)')),'Add the fighter to FIGHTERS in deploy/reconnect.py');
 for(const list of lists)assert.equal(run(list+'.length'),n,'One entry per fighter in '+list);
 const ids=Array.from(run('roster.flatMap(r=>r.skills.map(s=>s.id))'));
 assert.equal(new Set(ids).size,3*n,'Every skill needs its own ID');
 for(const id of ids)assert.ok(run('glyphs')[id],'No icon for '+id);
 console.log('PASS every list covers all '+n+' fighters, also on the relay')
}
for(const more of [1,4,12]){
 const n=served.length+more,last=n-1,{w,run,errors,all}=open(more);
 assert.equal(run('roster.length'),n);
 run('preference='+last);
 for(const kind of ['classic','tour','survival']){run(`setup('${kind}')`);assert.equal(all('.roster button').length,n,kind)}
 assert.equal(all('.roster [aria-pressed=true]').length,1);
 run('selectFighter('+last+');openCards()');assert.equal(all('#cardAlbum .fCard').length,n);
 run('openCareer()');assert.equal(all('#cRoster button').length,n);
 w.document.getElementById('cFighter'+last).click();assert.match(all('.cName span')[0].textContent,new RegExp('Guest '+n));
 run('teamMenu()');assert.equal(all('#teamDesk .roster button').length,n);
 run("openTutorial('roster')");assert.equal(all('.tFaces button').length,n);
 // Survival meets everyone else once before anyone returns.
 const rivals=run(`(()=>{const s=soloFormat('survival',0,${last},0),seen=[];for(s.wins=0;s.wins<${last};s.wins++)seen.push(s.rival());return seen})()`);
 assert.deepEqual([...rivals].sort((a,b)=>a-b),[...Array(last).keys()]);
 for(const [a,b] of [[last,0],[0,last],[last,last-1]]){
  run(`teamMatch=null;solo=null;picks=[${a},${b}];start(0);state.stage='fight';for(let i=0;i<900;i++)sim.tick();hud()`);
  assert.ok(run('state.t')>5&&run('state.players').every(p=>Number.isFinite(p.x+p.z+p.hp)));run('menu()')
 }
 run(`beginTeam({picks:[${last},0,1,${last-1}],seat:0,venue:0,humans:[0],host:true,builds:[]});hud()`);
 assert.deepEqual(errors,[]);
 w.close()
}
console.log('PASS menus, cards, career, teams, Survival and fights with '+[1,4,12].map(more=>served.length+more).join(', ')+' fighters');
{
 // A borrowed look brings the body. Weapons and motion still follow the style.
 const library=page.match(/<script>([\s\S]*?)<\/script>/)[1],T={};
 Function('module','exports',library)({exports:T},T);
 const {createFighter,cast}=Function('THREE',[after(read('v08/engine.js'),roster,guests(8)),read('v07/people.js'),read('v07/fighters.js')].join('\n;\n')+
  ';return {createFighter,cast:roster}')(T);
 const count=m=>{let n=0;m.root.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count});return n};
 const base=served.length;
 for(const [hero,lite] of [[base,false],[base+3,true],[base+7,false]]){
  const m=createFighter(hero,lite);assert.equal(count(m),count(createFighter(hero-base,lite)));
  for(const action of ['idle','swing','skill'])m.pose({hero,action,combo:1,skill:0,hp:cast[hero].life,x:0,y:0,z:0,yaw:0,phase:.4},.1,1/60,0);
  m.root.updateMatrixWorld();m.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
}
console.log('PASS a new fighter can borrow a body until it has its own');
{
 // Progress outlives a visit to a version that does not know the newest fighters.
 const more=served.length+2,saved={v:1,fighters:Array.from({length:more},(_,i)=>fighter(60*i))};
 const {w,run,errors}=open(0,saved);
 run("loadCareer(guestData().career);earnCareer(0,true,[1,0,0])");
 const after=JSON.parse(w.localStorage.getItem('dusk.career.v1')).fighters;
 assert.equal(after.length,more);assert.ok(after[0].xp>0);assert.deepEqual(after.slice(1),saved.fighters.slice(1));
 run("restoreProfile({career:readCareer(),lessons:['move','finisher-"+(more-1)+"','<b>'],best:1})");
 assert.deepEqual([...run('profileData().lessons')],['move','finisher-'+(more-1)]);
 // Statistics of a newer version may name them too.
 const row={matches:30,wins:20,rivals:Array(more).fill([25,10])};
 const groups=run('groupFighterStats')({[(more-1)+'-classic-person-balanced']:row,'0-classic-person-balanced':row});
 assert.deepEqual([groups.duel.length,groups.duel[0].rivals.length],[1,served.length]);
 assert.deepEqual(errors,[]);w.close()
}
console.log('PASS older pages keep the progress of newer fighters');
