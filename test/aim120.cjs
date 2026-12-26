'use strict';
// node test/aim120.cjs
// Shots aimed by hand: the angle in the engine for both seats, then the drag on the packed page.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const {leadAngle}=require('../tools/players.cjs');
const source=['engine','modes'].map(name=>require('../tools/source.cjs')(name+'.js')).join('\n;');
const {createDuel,trainingDuel,STILL,maxAim,roster}=Function(source+';return {createDuel,trainingDuel,STILL,maxAim,roster}')();
const near=(a,b,by=1e-6)=>assert.ok(Math.abs(a-b)<by,a+' is not '+b);

// Draw fully, release with this aim and return the arrow. change() may spoil single ticks.
function shoot(seat,aim,change=()=>({})){
 const {g,tick}=createDuel([0,1]);g.stage='fight';
 const p=g.players[seat],o=g.players[1-seat];
 for(let t=0;!g.arrows.length;t++){
   assert(t<200,'no arrow');
   const a={...STILL(),bow:p.charge<1,aim,...change(p)},ins=[STILL(),STILL()];ins[seat]=a;tick(ins)
 }
 return {g,p,o,b:g.arrows[0]}
}
// The turn to the shooter's right, measured from the line to the rival.
const turn=({p,o,b})=>{const n=Math.atan2(o.x-p.x,o.z-p.z)-Math.atan2(b.vx,b.vz);return Math.atan2(Math.sin(n),Math.cos(n))};
for(const seat of [0,1]){
 near(turn(shoot(seat,0)),0);
 for(const aim of [.3,-.3])near(turn(shoot(seat,aim)),aim);
 for(const [aim,limit] of [[9,maxAim],[-9,-maxAim],[NaN,0],['0.2',0],[undefined,0],[Infinity,0]])near(turn(shoot(seat,aim)),limit);
 const {p}=shoot(seat,.3);
 assert.equal(p.action,'shoot');near(p.yaw-p.attackYaw,.3);
 // Only the angle at the release counts, and dragging back gives the simple shot.
 near(turn(shoot(seat,.3,p=>p.charge>=1?{aim:0}:{})),0);
}
// A positive angle goes to the same side as a step to the right.
{
 const {g,tick}=createDuel([0,1]);g.stage='fight';
 tick([{...STILL(),x:1},STILL()]);const right=Math.sign(g.players[0].moveX);
 assert.equal(Math.sign(shoot(0,.3).b.vx),right);
}
// A skill cast while aiming starts straight.
{
 const {g,tick}=createDuel([0,1]);g.stage='fight';
 for(let t=0;t<20;t++)tick([{...STILL(),bow:true,aim:.4},STILL()]);
 assert.notEqual(g.players[0].attackYaw,null);
 tick([{...STILL(),bow:true,aim:.4,skill:0},STILL()]);
 assert.equal(g.players[0].action,'skill');assert.equal(g.players[0].attackYaw,null);
}
console.log('PASS angle, side, limits, bad values, changing your mind and skills in both seats');

// The reason for all this: a rival who walks sideways.
function hits(byHand){
 let hit=0;
 for(let n=0;n<40;n++){
   const {g,tick}=createDuel([n%roster.length,(n+1+(n>>4))%roster.length]),seat=n>>1&1,p=g.players[seat],o=g.players[1-seat],life=o.hp;g.stage='fight';
   p.z=seat?-4:4;o.z=-p.z;let shot=false;
   for(let t=0;t<160&&o.hp===life;t++){
     const a=STILL(),b={...STILL(),x:n&1?1:-1},ins=[a,b];if(seat)ins.reverse();
     a.bow=!shot&&!(p.charge>=1);shot||=p.charge>=1;if(byHand)a.aim=leadAngle(p,o);
     tick(ins)
   }
   hit+=o.hp<life
 }
 return hit/40
}
const simple=hits(false),aimed=hits(true);
assert.ok(simple<.2&&aimed>.9,'simple '+simple+', aimed '+aimed);
console.log('PASS a rival walking sideways at 8 m: '+100*simple+'% hits for the simple shot, '+100*aimed+'% when aimed ahead');
{
 const run=trainingDuel([1,0],null,true,'walk'),[,dummy]=run.g.players;let far=0;
 for(let t=0;t<600;t++){run.tick([STILL()]);far=Math.max(far,Math.abs(dummy.x))}
 assert.ok(far>1);assert.equal(dummy.hp,roster[0].life);
 console.log('PASS the dummy sidesteps')
}

// Manual aim on Quarterly Targets is a Training dummy experiment only.
for(const [sent,expected] of [[.24,.24],[-7,-maxAim],[Infinity,0],[undefined,0]]){
 const run=trainingDuel([3,2],null,true),[p]=run.g.players;
 run.tick([{...STILL(),skill:0,skillAim:sent}]);
 near(p.yaw-p.attackYaw,expected);
 const heading=p.attackYaw;
 for(let i=0;i<45;i++){
   run.tick([{...STILL(),aim:-.4}]);near(p.attackYaw,heading)
 }
 const duel=createDuel([3,2]);duel.g.stage='fight';duel.tick([{...STILL(),skill:0,skillAim:sent},STILL()]);
 const fighter=duel.g.players[0];near(fighter.attackYaw,fighter.yaw)
}
console.log('PASS training volley locks one heading and regular duels ignore experimental aim');

// The packed page with real pointer events.
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8')
 .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'').replace(/src="data:image\/[^"]+"/gi,'src=""');
const {window:w}=new JSDOM(html,{url:'https://duel.invalid/',runScripts:'outside-only',pretendToBeVisual:true});
w.Element.prototype.animate=()=>({});w.HTMLElement.prototype.setPointerCapture=()=>{};
w.fetch=()=>Promise.reject(Error('offline'));w.requestAnimationFrame=()=>0;
const page=w.eval([...w.document.scripts].at(-1).textContent+`
 world={collision(){},place(){},panorama(){},draw(){},portraits(){return []}};
 ({input:localInput,clear:clearControls,read(a){const i=STILL();readInput(i,a);return i.aim},
   train(){trainingRun=trainingDuel([3,2],null,true);state=trainingRun.g;setupSpecials(3)},
   play(){mode='match';shade.hidden=true;recovering=false;localPause=peerPause=false;state=createDuel([0,1]).g}})`);
page.play();
const bow=w.document.querySelectorAll('.touchkeys button')[1],arena=w.document.getElementById('arena');
function send(el,type,x,pointerId,pointerType='touch',button=0){
 const e=new w.Event(type,{bubbles:true,cancelable:true});
 for(const [k,value] of Object.entries({clientX:x,clientY:50,pointerId,pointerType,button}))Object.defineProperty(e,k,{value});
 el.dispatchEvent(e)
}
for(const [el,down,up,who] of [[bow,'pointerdown','pointerup',[5]],[arena,'pointerdown','pointerup',[1,'mouse',2]]]){
 const span=el===bow?90:180;
 send(el,down,200,...who);
 let a=page.input();assert.ok(a.bow);assert.equal(a.aim,0);
 send(el,'pointermove',200+.19*span,...who);assert.equal(page.input().aim,0,'a shaky thumb keeps the simple shot');
 send(el,'pointermove',200+.6*span,...who);near(page.input().aim,maxAim/2);
 send(el,'pointermove',200-9*span,...who);near(page.input().aim,-maxAim);
 send(el,'pointermove',500,99);near(page.input().aim,-maxAim); // another finger, such as the one on the stick
 send(el,up,200-9*span,...who);
 a=page.input();assert.equal(a.bow,false);near(a.aim,-maxAim); // the release carries the angle
 send(el,down,400,...who);assert.equal(page.input().aim,0,'every shot starts simple');
 send(el,'pointermove',400+span,...who);page.clear();assert.equal(page.input().aim,0)
}
// Release, pause and changing orientation must retire a held finger. A late event
// arriving in the next fight cannot move the stick or interrupt a new draw.
const stick=w.document.getElementById('stick');
stick.getBoundingClientRect=()=>({x:0,y:0,width:100,height:100});
send(stick,'pointerdown',90,10);
send(stick,'pointerdown',10,11);
assert.equal(page.input().x,1);
send(stick,'pointercancel',90,11);assert.equal(page.input().x,1);
send(stick,'pointerup',90,10);assert.equal(page.input().x,0);
send(stick,'pointerdown',90,12);send(bow,'pointerdown',200,20);
page.clear();page.play();
send(stick,'pointermove',90,12);assert.equal(page.input().x,0);
send(bow,'pointerdown',200,21);send(bow,'pointermove',290,21);
send(bow,'lostpointercapture',200,20);send(bow,'pointerdown',500,22);
const fresh=page.input();assert.equal(fresh.bow,true);near(fresh.aim,maxAim);
send(bow,'pointerup',290,21);assert.equal(page.input().bow,false);
w.document.dispatchEvent(new w.KeyboardEvent('keydown',{code:'KeyK'}));
assert.equal(page.input().aim,0,'a keyboard draw after a swipe begins with auto aim');
console.log('PASS touch ownership, cancellation, stale releases, keyboard after touch');
for(const [sent,read] of [[.3,.3],[7,1],['x',0],[null,0],[undefined,0]])assert.equal(page.read({aim:sent}),read);
console.log('PASS drag by finger and mouse, dead zone, limits, second finger, release and pause');
page.clear();page.train();
const volley=w.document.getElementById('cast0');
send(volley,'pointerdown',200,10);
send(volley,'pointermove',254,10);assert.equal(volley.dataset.turn,'→ 15°');
assert.equal(page.input().skill,-1);
send(volley,'pointerup',254,10);
const shot=page.input();assert.equal(shot.skill,0);near(shot.skillAim,maxAim/2);
send(volley,'pointerdown',200,11);send(volley,'pointerup',201,11);
const tap=page.input();assert.equal(tap.skill,0);assert.equal(tap.skillAim,undefined);
send(volley,'pointerdown',200,12);send(volley,'pointercancel',210,12);
assert.equal(page.input().skill,-1);assert.equal(volley.dataset.turn,undefined);
send(volley,'pointerdown',200,13);page.clear();send(volley,'pointerup',230,13);
assert.equal(page.input().skill,-1);
console.log('PASS dummy-only swipe, tap, interruption and pause');
w.close();
