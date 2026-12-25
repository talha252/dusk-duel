'use strict';
// Run with node test/intro105.cjs after rebuilding the client and npm ci --prefix test.
// Every fighter has a complete introduction, and its player starts, pauses, ends and leaves cleanly.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const page=fs.readFileSync(process.argv[2]||path.join(__dirname,'../work/v08/index.html'),'utf8');
const html=page.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'').replace(/src="data:image\/[^"]+"/gi,'src=""');
const errors=[],log=new VirtualConsole();
log.on('jsdomError',e=>errors.push(e.detail||e));log.on('error',e=>errors.push(e));
const {window:w}=new JSDOM(html,{url:'https://duel.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:log});
let step;w.requestAnimationFrame=fn=>{step=fn;return 1};
w.localStorage.setItem('dusk.first.v1','1');w.Element.prototype.animate=()=>({});
for(const side of ['clientWidth','clientHeight'])Object.defineProperty(w.HTMLElement.prototype,side,{get:()=>600});
w.THREE={Vector3:class{constructor(x,y,z){Object.assign(this,{x,y,z})}}};
const drawn=[];w.seen=(...a)=>drawn.push(a);
const view=w.eval([...w.document.scripts].at(-1).textContent+`
  world={draw(...a){seen(...a)},place(){},collision(){}};
  () => ({roster,venues,FEELINGS,film,demo,mode,preference,makeFilm,filmCamera,between})
`);
const el=id=>w.document.getElementById(id),click=id=>{assert.ok(el(id),'No #'+id);el(id).click();if(errors.length)throw errors[0]};
const {roster,venues,FEELINGS,makeFilm,filmCamera,between}=view(),times=[];
roster.forEach((r,hero)=>{
 const f=r.film,film=makeFilm(hero),names=film.shots.map(s=>s.name);
 assert.ok(venues[f.venue]&&f.faces.every(x=>FEELINGS[x])&&f.lines.length===3&&f.lines.every(x=>x.trim()),r.name+' needs an arena, two faces and three lines');
 for(const name of [...r.skills.map(k=>k.name),r.counter,r.finisher])assert.ok(names.includes(name),r.name+' never shows '+name);
 assert.ok(film.length>25*60&&film.length<45*60,r.name+' runs '+film.length/60+' s');times.push(film.length/60);
 let at=0;
 for(const s of film.shots){
   const what=r.name+', '+(s.name||s.kind);
   assert.equal(s.start,at,what);at+=s.track.length;
   assert.ok(s.track.length>=90,what+' is too short to read');
   assert.ok(s.cast[0]===hero&&(s.frames[0].players[1].hidden||s.cast[1]!==hero),what+' has the wrong cast');
   s.track.forEach((k,i)=>assert.ok(k>=0&&k<=s.frames.length-1&&(!i||k>=s.track[i-1]),what+' leaves its recording'));
   for(const aspect of [2.1,.5])for(const u of [0,.5,1]){
     const c=filmCamera(film,s,s.track[Math.floor(u*(s.track.length-1))],u,aspect);
     assert.ok([c.angle,c.distance,c.height,c.fov,c.target.x,c.target.y,c.target.z].every(Number.isFinite)&&c.distance>1&&c.height>.05,what+' loses the camera')
   }
   // The move itself has to be in the scene: cast by the fighter, or landing on the rival.
   if(s.kind==='move'||s.kind==='finisher')
     assert.ok(s.track.some(k=>['skill','swing'].includes(between(s.frames,k).players[0].action)),what+' shows no move')
 }
});
// The player, from the button to the last frame and back.
click('select');click('watchFilm');
let d=view().film;
assert.ok(d?.active&&!view().demo,'Watch intro starts the film');
step(1000);for(let t=1;t<=30;t++)step(1000+t*100);
assert.ok(Math.abs(d.time-180)<2,'Three seconds play as three seconds');
click('filmMotion');const held=d.time;step(5000);step(5500);assert.equal(d.time,held,'Pause holds the film');
click('filmMotion');for(let t=0;view().film.active&&t<900;t++)step(6000+t*100);
assert.equal(d.time,d.length-1);assert.equal(el('filmEnd').hidden,false,'The end offers what to do next');
click('filmNext');d=view().film;assert.equal(d.hero,1);assert.equal(view().preference,1);assert.equal(d.time,0);
click('closePanel');assert.equal(view().film,null);assert.ok(view().demo,'Closing returns to the moves');
click('watchFilm');click('filmPlay');assert.equal(view().film,null);assert.equal(view().mode,'match');
if(errors.length)throw errors[0];
console.log('PASS '+roster.length+' introductions of '+Math.min(...times).toFixed(0)+' to '+Math.max(...times).toFixed(0)+' s show every skill, counter, finisher and victory, and the player starts, pauses, ends and closes');
process.exit(0);
