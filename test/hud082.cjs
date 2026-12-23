'use strict';
// Run after packing v0.8. The HUD must use the same timings as the simulation.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const html=fs.readFileSync(path.join(__dirname,'../work/v08/index.html'),'utf8')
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
 window.testHud=(heroes,seat)=>{
   if(heroes.length===4)beginTeam({picks:heroes,seat,venue:0,humans:[seat],host:true,builds:[]});
   else{teamMatch=null;picks=heroes;start(seat)}
   state.stage='fight';state.clock=72;
   return {sim,hud,button,paint(){frame(lastFrame+1)}}
 };
`);
const el=id=>w.document.getElementById(id);
const status=()=>el('status').textContent;
const highlighted=()=>el('touch').classList.contains('canRoll');
function check(heroes,seat){
 const {sim,hud,button}=w.testHud(heroes,seat);
 const p=sim.g.players[seat],r=sim.g.players[p.target];
 // Kaien breaks Yura's held guard. She has enough stamina for a roll only.
 p.sp=70;
 const direction=Math.sign(p.z);
 p.z=direction*1.25;r.z=-p.z;
 const tick=(input={},skill=-1)=>sim.tick(heroes.map((_,i)=>i===seat?input:i===r.i?{skill}:{}));
 for(let t=0;t<60&&!p.hitStun;t++)tick({guard:true},t===0?2:-1);
 assert.equal(p.duration,.65);assert(p.hitStun&&p.sp<50&&p.sp>=22);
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
 for(const [key,value] of [['sp',21],['cd',.5],['rooted',.5]]){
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
async function run(){
 // Allow the URL check from startup to finish before closing the DOM.
 await new Promise(resolve=>setImmediate(resolve));
 for(const size of [2,4])for(let seat=0;seat<size;seat++){
   const heroes=size===2?[1,0]:[1,2,0,3];
   check(heroes.map((_,j)=>heroes[j^seat]),seat)
 }
 const {sim,paint}=w.testHud([0,1,2,3],0);
 sim.g.clock=74.6;paint();
 assert.equal(el('announcer').textContent,'Fight');
 sim.g.fx.push({type:'crown',id:100,i:3,hero:3,x:1,y:1.2,z:0});
 paint();assert.equal(el('feedback').textContent,'Promoted');
 assert.equal(el('announcer').textContent,'');
 assert(el('tag3').classList.contains('reporting'));
 assert.deepEqual(errors,[]);
 console.log('PASS Dodge cue and recovery across six seats, held guard, stamina, root, cooldown, queued roll and opening feedback')
}
run().finally(()=>w.close());
