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
const served=[...read('deploy/reconnect.py').match(/^FIGHTERS = \((.*)\)$/m)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]),written=served.length;
// The server's copy also holds fighters from its admin panel.
const held=JSON.parse(read('deploy/guests.py').match(/^GUESTS = json\.loads\(r'''(.*?)'''\)$/ms)[1]);
for(const m of held)served.splice(m.at,0,m.name);
const {JSDOM,VirtualConsole}=require('jsdom');
const fighter=xp=>({xp,matches:3,wins:2,uses:[3,0,0],paths:[0,0,0],gear:[0,0,0]});
function open(more,saved,change=html=>html){
 const errors=[],log=new VirtualConsole();
 log.on('jsdomError',e=>errors.push(e.detail||e));log.on('error',e=>errors.push(e));
 const html=change(more?crowd(page,more):page).replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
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
 const ids=Array.from(run('roster.filter(r=>!r.made).flatMap(r=>r.skills.map(s=>s.id))'));
 assert.equal(new Set(ids).size,3*written,'Every skill needs its own ID');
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
 w.document.getElementById('cFighter'+last).click();assert.match(all('.cName span')[0].textContent,new RegExp('Guest '+(written+more)));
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
 const {createFighter,cast}=Function('THREE',[after(read('v08/engine.js'),roster,guests(8)),read('v08/arms.js'),read('v08/moves.js'),read('v08/goods.js'),read('v07/people.js'),read('v07/fighters.js')].join('\n;\n')+
  ';return {createFighter,cast:roster}')(T);
 const count=m=>{let n=0;m.root.traverse(o=>{if(o.isMesh)n+=o.geometry.attributes.position.count});return n};
 const base=written;
 for(const [hero,lite] of [[base,false],[base+3,true],[base+7,false]]){
  const m=createFighter(hero,lite);assert.equal(count(m),count(createFighter(hero-base,lite)));
  for(const action of ['idle','swing','skill'])m.pose({hero,action,combo:1,skill:0,hp:cast[hero].life,x:0,y:0,z:0,yaw:0,phase:.4},.1,1/60,0);
  m.root.updateMatrixWorld();m.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
}
console.log('PASS a new fighter can borrow a body until it has its own');
{
 // Fighters from the admin panel, one per style, join a page like any other. One has a face of its own: here an existing one.
 const colours={skin:0xd9a07c,hairTone:0x5a3018,beardTone:0x6a3a20,brow:0x241a15,iris:0x4a7030,lip:0xb87468,cloth:0x7a2f3a},first=served.length;
 const file=(i,name,like,skills,look)=>({id:'abc'[i].repeat(12),at:first+i,name,title:'The Tester',life:100,tone:'#12ab9f',mood:'grin',like,skills,
  look:{lashes:false,glasses:false,phones:false,...colours,...look}});
 const guests=[file(0,'Mia',0,['called','nap','ideas'],{hair:3,beard:0,wear:5,lashes:true,glasses:true}),
  file(1,'Ozan',3,['fan','promotion','zip'],{hair:9,beard:5,wear:6,phones:true}),
  file(2,'Çınar',9,['crescendo','note','encore'],{hair:4,beard:8,wear:3})];
 const FACES=Function(read('v07/people.js')+';return FACES')();
 Object.assign(guests[1].look,{points:FACES.points[1],tones:FACES.tones[1]});
 const all=JSON.stringify([...held,...guests]);
 const {w,run,errors}=open(0,null,html=>html.replace(/madeFighters=\[.*\];$/m,()=>'madeFighters='+all+';'));
 const n=first+3;
 assert.equal(run('roster.length'),n);
 assert.deepEqual(Array.from(run(`roster.slice(0,${first}).map(r=>r.name)`)),served);
 for(const list of lists)assert.equal(run(list+'.length'),n,'One entry per made fighter in '+list);
 for(let hero=first;hero<n;hero++){
  const own=run(`drillList.filter(d=>d.hero===${hero}).map(d=>d.id)`);
  assert.equal(new Set(own).size,own.length);assert.ok(own.length>=4,'Lessons for '+hero);
  assert.ok(run(`tunables.has(roster[${hero}].name.toLowerCase()+roster[${hero}].skills[0].id+'.cooldown')`),'Test sliders for '+hero);
  // Their skills work in a fight, against each other and against everyone's favourite.
  for(let slot=0;slot<3;slot++)assert.ok(run(`(()=>{const {g,tick}=createDuel([${hero},0]);g.stage='fight';for(let i=0;i<30;i++){const a=STILL();if(!i)a.skill=${slot};tick([a,STILL()]);if(g.players[0].action==='skill')return true}})()`),'Skill '+slot+' of '+hero);
  run(`teamMatch=null;solo=null;picks=[${hero},${hero===first?0:hero-1}];start(0);state.stage='fight';for(let i=0;i<900;i++)sim.tick();hud()`);run('menu()')
 }
 // A duelist whose page lacks these fighters is asked to refresh. One with the same list is not.
 const refused=cast=>run(`(()=>{const old=trouble;let said='';trouble=t=>{said=t};try{agree({version:networkVersion,cast:${cast}})}finally{trouble=old}return said})()`);
 assert.match(refused(0),/Refresh/);assert.match(refused('undefined'),/Refresh/);assert.equal(refused('castMark'),'');
 run('openCards()');run('openCareer()');run("openTutorial('roster')");
 assert.deepEqual(errors,[]);w.close();
 // Their bodies hold together in every action and feeling.
 const library=page.match(/<script>([\s\S]*?)<\/script>/)[1],T={};Function('module','exports',library)({exports:T},T);
 const {createFighter,roster,FEELINGS}=Function('THREE','const madeFighters='+all+';\n'+[read('v08/engine.js'),...['v08/arms.js','v08/moves.js','v08/goods.js','v07/people.js','v07/fighters.js'].map(f=>read(f)),read('v08/victory.js')].join('\n;\n')+
  ';return {createFighter,roster,FEELINGS}')(T);
 for(let hero=first;hero<n;hero++)for(const lite of [false,true]){
  const m=createFighter(hero,lite),whole=()=>{m.root.updateMatrixWorld();m.root.traverse(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite));if(o.isMesh)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),roster[hero].name)})};
  const base={hero,hp:100,x:0,y:0,z:0,yaw:0,combo:1,skill:0};
  for(const action of ['idle','swing','guard','dash','draw','stun','dead'])m.pose({...base,action,phase:.4},.1,1/60,0);
  for(let skill=0;skill<3;skill++){m.pose({...base,action:'skill',skill,phase:.5},.2,1/60,0);whole()}
  for(const name of Object.keys(FEELINGS)){m.feel(name,0);whole()}
  for(const t of [.2,1,2.5]){m.pose({...base,action:'idle',salute:t/2.6},t,1/60,0);whole()}
 }
 // The studio in the admin panel draws its preview with these six parts of the page and nothing else.
 const parts=page.split(/^\/\/ v\d\d\/(\w+)\.js$/m),part=name=>parts[parts.indexOf(name)+1].split('</script>')[0];
 const studio=Function('THREE','const madeFighters=[];\n'+['roster','engine','people','fighters','software','victory'].map(part).join('\n')+
  '\n;return {roster,madeFighter,createFighter,victoryPose,makeSoftwareRenderer,FACES}')(T);
 const drawn=made=>{
  const hero=studio.roster.length;studio.roster[hero]=studio.madeFighter(structuredClone(made));
  const m=studio.createFighter(hero,false,studio.victoryPose),p={hero,action:'idle',x:0,y:0,z:0,yaw:0,phase:0,gaze:0,hp:made.life};
  m.pose(p,1,1/60,1);m.pose({...p,salute:.5,unarmed:false,boost:0},1.1,1/60,0);assert.ok(m.root.getObjectByName('Head'));studio.roster.pop();
  let points=0;m.root.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite),made.name);points+=o.geometry.attributes.position.count}});
  return points
 };
 for(const made of guests)drawn(made);
 // A portrait is a pose at time 0. It must not catch the gesture of someone who waits, whatever the clothes: a raised hammer hides the face.
 const hands=m=>{m.root.updateMatrixWorld();return ['Left hand','Right hand'].flatMap(name=>m.root.getObjectByName(name).getWorldPosition(new T.Vector3()).toArray())};
 const cast=studio.roster.length;
 for(const like of [2,4,7,9])for(let wear=3;wear<10;wear++){
  const hero=studio.roster.length,p={hero,action:'idle',x:0,y:0,z:0,yaw:0,phase:0,gaze:-.3};
  studio.roster[hero]=studio.madeFighter({...guests[0],like,skills:studio.roster[like].skills.map(s=>s.id),look:{...guests[0].look,wear}});
  const m=studio.createFighter(hero,true,studio.victoryPose);m.pose(p,0,0,0);
  const still=hands(m);m.pose({...p,cheer:99},0,0,0);
  assert.deepEqual(still,hands(m),'A gesture in the portrait of '+studio.roster[like].name+"'s body in clothes "+wear);
  // Later they make it like everyone else.
  const moved=t=>{m.pose(p,t,0,0);const waiting=hands(m);m.pose({...p,cheer:99},t,0,0);return hands(m).some((v,i)=>v!==waiting[i])};
  assert.ok(Array.from({length:73},(_,i)=>i/10).some(moved),'No gesture while waiting for '+hero)
 }
 studio.roster.length=cast;
 // A studio can also measure the brows and where the beard grows, and knows a plain short cut on the head of a swept one.
 const wears=look=>drawn({...guests[1],look:{...guests[1].look,hair:7,...look}}),pack=list=>Buffer.from(Uint8Array.from(list,v=>Math.round(255*v))).toString('base64');
 const brows=pack(Array.from({length:7},(_,j)=>[(FACES.brows[3][0][j]+1)/3,FACES.brows[3][1][j]/2,FACES.brows[3][2][j]]).flat());
 const grown=Buffer.from(FACES.tones[1],'base64').filter((_,i)=>i%4===3),fuzz=f=>Buffer.from(grown.map(f)).toString('base64');
 assert.ok(wears({crop:true})<wears({}),'The short cut has less hair than the swept one');
 assert.ok(wears({brows,fuzz:fuzz(()=>0)})<wears({brows,fuzz:fuzz(v=>v)}),'A beard grows where the file says');
}
console.log('PASS fighters from the admin panel have every list, lesson, slider and skill, and a body that holds together');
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
