'use strict';
// node test/roster093.cjs
// Lists everything a fighter or a skill still lacks. Add the block to src/combat/roster.js, run this and work through the list.
// It cannot judge looks or fairness: eyes and tools/lab.cjs do that.
const gameSource=require('../tools/source.cjs');
const files=['engine.js','modes.js','victory.js','showcase.js','handbook.js','drills.js','tuning.js','cards.js','people.js'];
const {roster,createDuel,STILL,glyphs,FEELINGS,drillList,tunables,handbook,victoryMoves,measured,finals}=Function('gameVersion',
 files.map(file=>gameSource(file)).join('\n;\n')+';return {roster,createDuel,STILL,glyphs,FEELINGS,drillList,tunables,handbook,victoryMoves,measured,finals}')('v0');
const gaps=[],poses=gameSource('fighters.js'),own=gameSource('moves.js');
const text=v=>typeof v==='string'&&v.trim().length>0,number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const color=v=>Number.isInteger(v)&&v>=0&&v<=0xffffff;
roster.forEach((r,hero)=>{
 const who=text(r.name)?r.name:'Fighter '+hero,lack=(ok,what)=>{if(!ok)gaps.push(who+': '+what)};
 for(const key of ['name','title','finisher','finisherText','counter'])lack(text(r[key]),'no '+key+' (src/combat/roster.js)');
 lack([0,1,2].includes(r.style),'style must be 0, 1 or 2');
 lack(number(r.life,50,200),'life must be 50 to 200');
 lack(number(r.speed,3,9)&&number(r.power,5,40)&&number(r.arrow,5,50)&&number(r.draw,.3,2)&&number(r.reach,2,4),'speed, power, arrow, draw or reach is missing or out of range');
 lack(/^#[0-9a-f]{6}$/.test(r.tone),'tone must be a color like #ff9864');
 lack(color(r.tint)&&color(r.light)&&color(r.flair),'tint, light and flair must be colors like 0xff893d');
 lack(Array.isArray(r.portrait)&&number(r.portrait[0],0,.3)&&number(r.portrait[1],1,3),'portrait must be [height, distance]');
 lack(FEELINGS[r.mood]&&FEELINGS[r.cheer],'mood and cheer must be feelings (FEELINGS in src/fighters/people.js)');
 lack(text(glyphs[r.finisherIcon]),'no icon "'+r.finisherIcon+'" for the finisher (glyphs in src/scene/showcase.js)');
 lack(text(r.victory?.name)&&text(r.victory?.desc)&&victoryMoves[hero]?.name===r.victory?.name,'no victory name and text');
 lack(r.film?.lines?.length===3&&r.film.lines.every(text)&&r.film.faces?.length===2&&r.film.faces.every(f=>FEELINGS[f]),'no film with two faces and three lines for the introduction (src/combat/roster.js)');
 lack(text(r.guide?.plan)&&text(r.guide?.defend)&&text(r.guide?.finish)&&handbook.fighters[hero]===r.guide,'no plan, defend or finish text in guide');
 lack(Array.isArray(measured[hero])&&measured[hero].length===6,'no card row. node test/cards087.cjs prints it (src/menus/cards.js)');
 lack(finals[hero]?.hits?.length>0,'no finisher for this style');
 lack(drillList.some(d=>d.id==='finisher-'+hero),'no finisher lesson (src/lessons/drills.js)');
 for(const name of ['health','speed','strike','arrow','draw'])
   lack(tunables.has(who.toLowerCase().replaceAll(' ','')+'.'+name),'no test slider for '+name+' (src/reports/tuning.js)');
 const skills=Array.isArray(r.skills)?r.skills:[];
 lack(skills.length===3,'needs exactly three skills, has '+skills.length);
 skills.forEach((k,slot)=>{
   const miss=(ok,what)=>lack(ok,'skill "'+k.id+'" '+what);
   miss(/^[a-z]+$/.test(k.id),'needs an id of small letters');
   miss(roster.every((o,h)=>o.skills.every((x,j)=>x.id!==k.id||(h===hero&&j===slot))),'shares its id with another skill');
   miss(text(k.name)&&text(k.desc),'has no name or desc');
   miss(number(k.cd,1,30)&&number(k.cost,0,60)&&number(k.duration,.2,2)&&number(k.impact,0,1)&&number(k.range,1,12),'has cd, cost, duration, impact or range missing or out of range');
   miss(Array.isArray(k.hits)&&k.hits.every((h,n)=>number(h,0,1)&&(!n||h>k.hits[n-1]))&&k.hits[0]===k.impact,'needs hits that rise and start at impact');
   miss(!k.damage||number(k.reach,1,6)&&number(k.cone,0,180),'has a blade without reach or cone');
   miss(text(r.guide?.skills?.[slot]),'has no handbook text (guide.skills in src/combat/roster.js)');
   miss(text(glyphs[k.id]),'has no icon (glyphs in src/scene/showcase.js)');
   miss(drillList.some(d=>d.id===k.id&&d.hero===hero&&text(d.tip)),'has no lesson (coaching in src/lessons/drills.js)');
   miss(tunables.has(k.id+'.cooldown')&&tunables.has(k.id+'.stamina'),'has no test sliders (src/reports/tuning.js)');
   miss(poses.includes("'"+k.id+"'")||new RegExp('^ +'+k.id+'\\(b','m').test(poses)||new RegExp('\\b'+k.id+':motion').test(own),'has no pose (src/fighters/poses.js) or motion (src/fighters/moves.js)');
   // Cast it once in a real duel. Something has to happen.
   const {g,tick}=createDuel([hero,hero?0:1]),[p,q]=g.players;
   g.stage='fight';p.z=(k.range||2)/2;q.z=-(k.range||2)/2;
   const start=[p.x,p.z,p.hp,q.hp];let happened=false,cast=false;
   for(let n=0;n<Math.ceil(((k.duration||1)+3)*60);n++){
     const a=STILL();if(!n)a.skill=slot;
     tick([a,STILL()]);
     cast||=p.action==='skill';
     happened||=g.arrows.length>0||g.traps.length>0||p.inv>0||p.boost>0||p.afloat>0||q.hp<start[3]||p.hp!==start[2]||
       Math.hypot(p.x-start[0],p.z-start[1])>.2||g.fx.some(f=>f.i===0&&!['fight','jump'].includes(f.type))
   }
   miss(cast,'cannot be cast');
   miss(!cast||happened,'does nothing when cast (src/combat/techniques.js or engine.js)')
 })
});
// The relay, the statistics and Team Duel read one list of names. Saves keep any number of fighters.
{
 const found=gameSource('deploy/reconnect.py').match(/^FIGHTERS = \((.*)\)$/m);
 const served=found?[...found[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]):[];
 if(!found)gaps.push('deploy/reconnect.py: FIGHTERS is no longer where this test looks for it');
 else if(served.join()!==roster.map(r=>r.name).join())gaps.push('deploy/reconnect.py: FIGHTERS must name the fighters of src/combat/roster.js in the same order');
}
if(gaps.length){console.error(gaps.join('\n')+'\n'+gaps.length+' gaps to close');process.exit(1)}
console.log('PASS '+roster.length+' fighters and '+roster.length*3+' skills are complete, and the relay expects '+roster.length+' fighters');
