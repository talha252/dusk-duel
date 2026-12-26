'use strict';
// Run after building the page. The HUD must use the same timings as the simulation.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8')
 .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'')
 .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'')
 .replace(/src="data:image\/[^"]+"/gi,'src=""');
const errors=[],log=new VirtualConsole();
log.on('jsdomError',e=>errors.push(e.detail||e));
log.on('error',e=>errors.push(e));
const {window:w}=new JSDOM(html,{url:'https://duel.invalid/',pretendToBeVisual:true,
 runScripts:'outside-only',virtualConsole:log});
w.requestAnimationFrame=()=>0;
w.Element.prototype.animate=()=>({});
w.eval([...w.document.scripts].at(-1).textContent+`
 world={draw(){},collision(){},place(el){el.style.top='250px';el.style.left='350px';return true}};
 window.validDodges=validDodges;
 window.testHud=(heroes,seat)=>{
   if(heroes.length===4)beginTeam({picks:heroes,seat,venue:0,humans:[seat],host:true,builds:[]});
   else{teamMatch=null;picks=heroes;start(seat)}
   state.stage='fight';state.clock=72;
   return {sim,hud,button,paint(){frame(lastFrame+1)}}
 };
 window.testCards={openCards,loadCareer,get picked(){return preference},level(level){
   link={host:true};agree({version:networkVersion,cast:castMark,hero:1,venue:0,format:'classic',upgraded,level});link=null;return rivalLevel
 }};
`);
const el=id=>w.document.getElementById(id);
const status=()=>el('status').textContent;
const highlighted=()=>el('touch').classList.contains('canRoll');
function check(heroes,seat){
 const {sim,hud,button}=w.testHud(heroes,seat);
 const p=sim.g.players[seat],r=sim.g.players[p.target];
 // Kaien breaks Yura's held guard. She can roll even at zero stamina.
 p.sp=70;
 const direction=Math.sign(p.z);
 p.z=direction*1.25;r.z=-p.z;
 const tick=(input={},skill=-1)=>sim.tick(heroes.map((_,i)=>i===seat?input:i===r.i?{skill}:{}));
 for(let t=0;t<60&&!p.hitStun;t++)tick({guard:true},t===0?2:-1);
 assert.equal(p.duration,.65);assert(p.hitStun&&p.sp<50);p.sp=0;
 for(let t=0;t<30;t++){
   hud();
   assert.equal(status(),'Stunned','A premature Dodge cue appeared on tick '+t);
   assert(!highlighted()&&!p.dodgeQueued);
   tick({dash:t===28});
 }
 hud();assert.equal(status(),'Dodge now');assert(highlighted());
 // A held guard would convert the press into an unaffordable combo breaker.
 button('guard',true);hud();assert.equal(status(),'Release Guard');assert(!highlighted());
 button('guard',false);
 for(const [key,value] of [['dodgeCharges',0],['cd',.5],['rooted',.5]]){
   const old=p[key];p[key]=value;hud();
   assert.equal(status(),'Stunned');assert(!highlighted());p[key]=old
 }
 const before=p.sp;
 p.sp=50;hud();assert.equal(status(),'Guard + Dodge');assert(!highlighted());
 p.breakCd=3;hud();assert.equal(status(),'Dodge now');assert(highlighted());
 p.sp=before;
 tick({dash:true});hud();
 assert(p.dodgeQueued);assert.equal(status(),'Dodge queued');assert(!highlighted());
 for(let t=0;t<8;t++)tick();
 hud();assert.equal(p.action,'dash');assert(!highlighted());
 assert(!el('status').classList.contains('stunned'))
}
// A faded button must mean that the engine refuses the move, and a bright one that it starts.
const moves=['atk','bow','guard','dash','jump'];
const faded=()=>[...w.document.querySelectorAll('.touchkeys button')].map(b=>b.classList.contains('spent'));
function fades(heroes,seat){
 const {sim,hud}=w.testHud(heroes,seat),p=sim.g.players[seat];
 const tick=input=>sim.tick(heroes.map((_,i)=>i===seat?input:{}));
 const rested={dodgeCharges:3,dodgeRecharge:0,dodgeLockout:0,hp:90,sp:100,y:0,vy:0,cd:0,wait:0,rooted:0,rest:0,counter:0,combo:0,chain:0,chainTime:0,queued:false,
   action:'idle',phase:0,elapsed:0,duration:0,charge:0,inv:0,attackYaw:null,counterStrike:false,hitStun:false,stunId:0};
 for(const change of [...[100,22,21,17,16,12,11,10,7,6,0].map(sp=>({sp})),{cd:.45,dodgeLockout:27},{cd:2,dodgeCharges:0,dodgeRecharge:120},{wait:.5},{rooted:.5},
   {sp:13,counter:.3},{sp:11,counter:.3},...[9,8].map(sp=>({sp,chain:1,chainTime:.3})),...[15,14].map(sp=>({sp,chain:2,chainTime:.3}))])
   moves.forEach((move,i)=>{
     tick({});Object.assign(p,rested,change);hud();const off=faded()[i];
     tick({[move]:true});
     const began=move==='jump'?p.vy>0:p.action==={atk:'swing',bow:'draw',guard:'guard',dash:'dash'}[move];
     assert.equal(off,!began,'seat '+seat+' '+move+' '+JSON.stringify(change))
   });
 // The next strike has its own price. Keep the button honest while the current one lands.
 for(const [sp,next] of [[20,true],[19,false]]){
   tick({});Object.assign(p,rested,{sp});tick({atk:true});hud();
   assert.equal(faded()[0],!next);
   while(p.phase<.3)tick({});
   tick({atk:true});assert.equal(p.queued,next)
 }
 // A held Guard or Bow is paid for, so it stays bright to the last drop of stamina.
 for(const [move,action] of [['guard','guard'],['bow','draw']]){
   tick({});Object.assign(p,rested);tick({[move]:true});p.sp=3;hud();
   assert.equal(p.action,action);assert(!faded()[moves.indexOf(move)]);
   tick({[move]:true});assert.equal(p.action,action)
 }
 // The breaker needs Guard + Dodge even when a roll is impossible.
 Object.assign(p,rested,{action:'stun',duration:.5,hitStun:true,sp:60,cd:.5,rooted:.5});hud();
 assert(el('touch').classList.contains('canEscape'));assert(!faded()[2]&&!faded()[3])
}
function charges(){
 const {sim,hud}=w.testHud([0,1,2,3],2),players=sim.g.players;
 const meter=el('unit2').querySelector('.dodgeMeter'),button=el('dodgeButton');
 for(let t=0;t<=180;t++){
   sim.tick(players.map((_,i)=>({dash:i===2&&[0,27,54].includes(t)})));
   assert(w.validDodges(JSON.parse(JSON.stringify(players))));
   if(t===60){
     hud();assert.equal(meter.getAttribute('aria-valuenow'),'0');
     assert.equal(button.dataset.time,'2.0s');assert(button.classList.contains('empty'));
     assert.equal(el('unit0').querySelectorAll('.stocked').length,3)
   }
 }
 hud();assert.equal(meter.querySelectorAll('.stocked').length,1);
 assert(!button.classList.contains('empty'));
 for(const bad of [{dodgeCharges:4},{dodgeCharges:1.5},{dodgeLockout:-1},{dodgeRecharge:181},{dodgeRecharge:0},{cd:2}]){
   const copy=JSON.parse(JSON.stringify(players));Object.assign(copy[2],bad);assert(!w.validDodges(copy))
 }
 for(const p of players){delete p.dodgeCharges;delete p.dodgeRecharge;delete p.dodgeLockout}
 assert(w.validDodges(players));players[2].sp=21;hud();assert(meter.hidden&&faded()[3]);
 players[2].sp=22;hud();assert(!faded()[3])
}
function outcomes(){
 // A word for each outcome, at the fighter it happened to. A sweep in Team Duel can counter two.
 const {sim,paint}=w.testHud([0,1,2,3],0);sim.g.stage='fight';
 let id=100;
 const words=(...events)=>{
   el('feedback').innerHTML='';
   for(const [type,i,more] of events)sim.g.fx.push({type,id:++id,i,hero:i,x:0,y:1.2,z:0,amount:0,at:sim.g.t,...more});
   paint();const seen=[...el('feedback').querySelectorAll('.defenseFX')].map(e=>e.dataset.seat+' '+e.textContent);
   sim.g.fx.length=0;return seen
 };
 const cut=i=>['cut',i,{amount:9}],trace=(outcome,counter=true)=>['trace',0,{outcome,counter,move:'swing',part:0}];
 assert.deepEqual(words(['block',2],['parry',3],['break',2],['perfect',3],['perfect',0]),
   ['2 Blocked','3 Parried','2 Guard broken','3 Dodged','0 Dodged +12']);
 assert.deepEqual(words(['counter',0],cut(2),trace('hit'),cut(3),trace('heavy')),['2 Countered','3 Countered']);
 assert.deepEqual(words(['block',2],trace('block')),['2 Blocked']);
 assert.deepEqual(words(['break',2],cut(2),trace('hit')),['2 Guard broken']);
 assert.deepEqual(words(cut(2),trace('hit',false),trace('miss')),[])
}
function aiming(){
 // While drawing, the status line tells whether the arrow will arrive at full strength.
 for(const [heroes,near] of [[[0,1],4],[[1,0],8],[[2,1],4],[[6,0],8]])for(const seat of [0,1]){
   const {sim,hud}=w.testHud(seat?[...heroes].reverse():heroes,seat),p=sim.g.players[seat],o=sim.g.players[1-seat];
   const read=(metres,charge)=>{Object.assign(p,{action:'draw',charge,z:metres/2});o.z=-metres/2;hud();return status()};
   assert.deepEqual([read(near,.5),read(near,1),read(near+.1,.5),read(near+.1,1)],
     ['Drawing bow','Full draw · Release','Far · Less damage','Full draw · Less damage'])
 }
}
function cards(){
 const {openCards,loadCareer,level}=w.testCards,read=(root,part)=>[...root.querySelectorAll(part)].map(e=>e.textContent);
 // Mastery runs from 70 to 99. Equipment shows up in the values it changes.
 loadCareer({v:1,fighters:[0,60,99999,0,0,0,0,0].map((xp,i)=>({xp,matches:1,wins:0,uses:[0,0,0],paths:[0,0,0],gear:[Number(i===1),0,0]}))});
 openCards();
 assert.deepEqual(read(el('cardAlbum'),'.fLevel').slice(0,4),['70','71','99','70']);
 assert.deepEqual(read(el('cardAlbum'),'.fStats i'),['+4','+4']);
 el('card2').click();
 assert.equal(el('paneltitle').textContent,'Fighters & moves');assert.equal(w.testCards.picked,2);
 // Both cards show during the first countdown only. A computer has no mastery.
 const {sim,hud}=w.testHud([2,1],0),shown=(stage,round,count)=>{Object.assign(sim.g,{stage,round,count});hud();return !el('faceoff').hidden};
 assert.deepEqual(read(el('faceoff'),'strong'),['Ren','Yura']);assert.deepEqual(read(el('faceoff'),'.fLevel'),['99']);
 assert(shown('ready',1,2.7));
 for(const later of [['ready',1,.2],['fight',1,0],['ready',2,2.7],['result',1,3]])assert(!shown(...later));
 w.testHud([0,1,2,3],0);assert.equal(el('faceoff').children.length,0);
 // The rival's number comes from the other browser.
 assert.deepEqual([undefined,'<b>9</b>',2.5,-4,0,12,30,999].map(level),[0,0,0,0,0,12,30,30])
}
async function run(){
 // Allow the URL check from startup to finish before closing the DOM.
 await new Promise(resolve=>setImmediate(resolve));
 for(const size of [2,4])for(let seat=0;seat<size;seat++){
   const heroes=size===2?[1,0]:[1,2,0,3];
   const lineup=heroes.map((_,j)=>heroes[j^seat]);
   check(lineup,seat);fades(lineup,seat)
 }
 const {sim,paint}=w.testHud([0,1,2,3],0);
 sim.g.clock=74.6;paint();
 assert.equal(el('announcer').textContent,'Fight');
 sim.g.fx.push({type:'crown',id:100,i:3,hero:3,x:1,y:1.2,z:0});
 paint();assert.equal(el('feedback').textContent,'Promoted');
 assert.equal(el('announcer').textContent,'');
 assert(el('tag3').classList.contains('reporting'));
 charges();outcomes();aiming();cards();
 assert.deepEqual(errors,[]);
 console.log('PASS Dodge cue and recovery across six seats, held guard, stamina, root, cooldown, queued roll, faded buttons, shooting distance, opening feedback, a word for every outcome and fighter cards')
}
async function testMark(){
 const open=(host,script)=>{
   const {window:t}=new JSDOM(html,{url:'https://'+host+'/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:log});
   t.requestAnimationFrame=()=>0;t.Element.prototype.animate=()=>({});
   // A browser stops when the game sets a name it never declared. jsdom adds it to the window instead, so look there.
   const known=new Set([...Object.keys(t),'t']),close=t.close.bind(t);
   t.eval(script);
   t.close=()=>{const extra=Object.keys(t).filter(name=>!known.has(name));close();assert.deepEqual(extra,[],'undeclared names')};
   return t
 };
 const page=(host,script)=>{
   const t=open(host,script),seen=[t.document.getElementById('testMark')?.textContent,t.document.title.startsWith('TEST')];
   t.close();return seen
 };
 const script=[...w.document.scripts].at(-1).textContent;
 assert.deepEqual(page('test-duel.invalid',script),['TEST',true]);
 for(const host of ['duel.invalid','latest-duel.invalid','duel.test-site.invalid'])assert.deepEqual(page(host,script),[undefined,false]);
 console.log('PASS Only a test address shows TEST');
 // Values and replays work there. The live address keeps its rules, whatever another browser says.
 const tools=script+`
 world={draw(){},collision(){},place(){return true}};
 window.t={openTestTools,watchFight,role(role){playerAccount={name:'Tester',revision:1,role}},startSolo,menu,frame,get run(){return sim},get last(){return lastFight},get replay(){return replayRun},get note(){return rulesNote()},draw(){frame(lastFrame+16)},fight(){while(sim.g.stage!=='over')sim.tick([]);frame(lastFrame+16)},
   pick(a,b){selectFighter(a);sparring=b},drift:()=>skillById.drift.damage,
   agree(values,host){picks=[1,0];me=host?0:1;link={host,send(m){this.sent=m}};confirmPick(0);const {sent}=link;
     agree({version:networkVersion,cast:castMark,hero:0,venue:0,format:'classic',upgraded,level:0,values});link=null;return sent.values},
   end(){sim.g.score=[1,0];sim.g.players[1].hp=0;for(let n=0;n<600&&mode==='match';n++)frame(lastFrame+16)}};
`;
 const t=open('test-duel.invalid',tools),at=id=>t.document.getElementById(id),text=()=>at('panel').textContent;
 // Replays are for developers, on the test address too.
 for(const role of [undefined,'player']){
   t.t.role(role);at('testMark').click();assert(!at('watchLast')&&at('tuneHero'));t.t.watchFight(null);assert(!t.t.replay)
 }
 t.t.role('developer');at('testMark').click();at('tuneHero').value='4';at('tuneHero').onchange({target:at('tuneHero')});
 const slider=t.document.querySelector('[data-value="drift.damage"]');
 slider.value='16';slider.dispatchEvent(new t.Event('input'));
 assert(text().includes('Drift · Damage 16 instead of 20'));assert.equal(t.t.drift(),16);assert(at('watchLast').disabled);
 at('tuneCopy').click();assert(text().includes('node tools/lab.cjs --try drift.damage=16'));
 // A fight with changed values gives no XP and asks for no feedback. It can be watched again.
 t.t.pick(4,1);t.t.startSolo('classic');t.t.fight();
 assert(text().includes('Changed rules')&&!/\bXP\b/.test(text()));assert(!t.document.querySelector('.feedback'));
 const same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b)); // the page has its own kind of objects
 same([t.t.last.heroes,t.t.last.values],[[4,1],{'drift.damage':16}]);
 at('watchThis').click();assert(t.t.replay&&t.t.run===t.t.replay);
 // The player of replays: numbers of both fighters, every line of the log leads to its moment, and other values change this fight alone.
 const move=(el,value)=>{el.value=value;el.dispatchEvent(new t.Event('input'))},total=Number(at('replayAt').max);
 assert(total>60);assert(at('replayNote').hidden);
 move(at('replayAt'),200);t.t.draw();assert.equal(t.t.replay.at,200);
 assert(/Health \d+\/\d+/.test(at('replayCards').textContent)&&/Stamina \d+/.test(at('replayCards').textContent));
 at('replayNext').click();assert.equal(t.t.replay.at,201);at('replayBack').click();assert.equal(t.t.replay.at,200);
 at('replayKeys').querySelector('[data-sheet=log]').click();at('replaySheet').querySelector('input').click();
 const row=at('replaySheet').querySelector('[data-at]');row.click();assert.equal(t.t.replay.at,Number(row.dataset.at));
 at('replayKeys').querySelector('[data-sheet=values]').click();
 move(at('replaySheet').querySelector('[data-value="yura.health"]'),60);
 assert(!at('replayNote').hidden);assert.equal(t.t.replay.g.players[1].hp<=60,true);same(t.t.last.values,{'drift.damage':16});
 at('replayReset').click();assert(at('replayNote').hidden);assert.equal(t.t.drift(),16);
 move(at('replayAt'),total);t.t.draw();assert.equal(t.t.replay.g.stage,'over');assert(at('replay'),'the player stays open at the end');
 at('replayPlay').click();assert.equal(t.t.replay.at,0);
 at('replayClose').click();assert(!t.t.replay&&!at('replay')&&!at('replayCards'));assert.equal(t.t.drift(),16);
 // The host sends its values, and the guest takes them until it leaves.
 same(t.t.agree(undefined,true),{'drift.damage':16});
 assert.equal(t.t.agree({'drift.damage':25},false),undefined);assert.equal(t.t.drift(),25);t.t.menu();assert.equal(t.t.drift(),16);
 at('testMark').click();at('tuneReset').click();assert.equal(t.t.note,'');
 t.t.role();t.t.startSolo('classic');t.t.end();assert(!at('watchThis'));t.t.menu();t.t.role('developer');
 t.t.startSolo('classic');t.t.end();
 assert.equal(t.document.querySelectorAll('.feedback button').length,11);assert(at('watchThis'));t.t.menu();
 // Watching in the middle of a World Tour would end it. The test tools still have the fight.
 t.t.startSolo('tour');t.t.end();
 assert(t.document.querySelector('.feedback')&&!at('watchThis'));t.t.menu();
 at('testMark').click();assert(!at('watchLast').disabled);t.close();
 const live=open('duel.invalid',tools);
 assert.equal(live.t.agree({'drift.damage':25},true),undefined);live.t.agree({'drift.damage':25},false);assert.equal(live.t.drift(),20);
 live.t.pick(4,1);live.t.startSolo('classic');live.t.end();
 assert(/\bXP\b/.test(live.document.getElementById('panel').textContent)&&!live.document.querySelector('.feedback'));live.close();
 assert.deepEqual(errors,[]);
 console.log('PASS Changed values, replays and feedback stay on the test address')
 // The feedback link on the title screen.
 const sent=[];
 let answer=500;
 const title=url=>{
   const {window:t}=new JSDOM(html,{url,pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:log});
   t.requestAnimationFrame=()=>0;t.Element.prototype.animate=()=>({});
   t.fetch=async(address,options)=>{
     if(address==='/duel?matches=1')sent.push(JSON.parse(options.body));
     return {ok:answer===200,status:answer,json:async()=>({name:null})}
   };
   t.eval(script);return t
 };
 const online=title('https://duel.invalid/'),by=id=>online.document.getElementById(id);
 const submit=async()=>{by('noteForm').dispatchEvent(new online.Event('submit',{bubbles:true,cancelable:true}));await new Promise(done=>setTimeout(done))};
 assert(!by('tellUs').hidden);by('tellUs').click();
 assert.equal(by('noteText').maxLength,500);assert.equal(online.document.activeElement,by('noteText'));
 by('noteText').value='  ';await submit();assert.deepEqual(sent,[]);
 // A failed try keeps the text. The next one sends it with the version and nothing else.
 by('noteText').value='Sword is fun';await submit();
 assert(by('noteError').textContent&&by('noteText').value==='Sword is fun'&&!by('noteForm').querySelector('.action').disabled);
 answer=200;await submit();
 assert.deepEqual(sent.at(-1),{op:'note',release:online.document.querySelector('footer>small').textContent,text:'Sword is fun'});assert.equal(sent.length,2);
 assert(by('shade').hidden&&!by('notice').hidden);
 // The downloaded game has nowhere to send it.
 const offline=title('file:///game.html');
 assert(offline.document.getElementById('tellUs').hidden);
 offline.close();online.close();assert.deepEqual(errors,[]);
 console.log('PASS The feedback link sends one text with the version')
}
run().then(testMark).finally(()=>w.close());
