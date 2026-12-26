// Match formats sit outside combat. Team Duel runs in squad.js.
const venues=[
 {country:'Türkiye',name:'Bosphorus Fortress',place:'Istanbul',setting:'Golden hour',glyph:'M2 23h28M6 22V8h3v14m14 0V8h3v14M2 12l4-3m3 0q7 11 14 0m3 0 4 3M2 19h28M13 14v5m6-5v5'},
 {country:'Russia',name:'Frozen Kingdom',place:'Moscow',setting:'Blue hour',glyph:'M3 26h26M5 25V15h5v10m12 0V15h5v10m-14 0V12h6v13M13 12Q9 9 16 3q7 6 3 9zM5 15q-3-3 2-7 6 4 3 7zm17 0q-3-3 3-7 5 4 2 7z'},
 {country:'USA',name:'Last Frontier',place:'Old West',setting:'High desert',glyph:'M3 26h26M8 26V9a2 2 0 0 1 4 0v17m-4-7q-5 0-5-5v-2m9 9q5 0 5-5v-3M19 11a4 4 0 1 0 0-1M18 26l5-8h4l3 8'},
 {country:'China',name:"Dragon’s Passage",place:'Karst valley',setting:'Morning mist',glyph:'M16 3v3M5 8q3 3 11-3 8 6 11 3l-4 4H9zM11 12v4m10-4v4M3 15q4 3 13-2 9 5 13 2l-4 5H7zM9 21v5m14-5v5M4 27h24'},
 {country:'Japan',name:'Sakura Shrine',place:'Fuji foothills',setting:'Spring dusk',glyph:'M2 6q14 4 28 0l-2 4H4zM4 15h24M10 10 8 27m14-17 2 17M16 11v4M5 27h6m10 0h6'},
 {country:'Cappadocia',name:'Balloon Valley',place:'Göreme',setting:'Sunrise',glyph:'M16 3a7 7 0 0 1 7 7q0 5-5 9h-4q-5-4-5-9a7 7 0 0 1 7-7zM14 22h4v3h-4zM16 3v16M3 28l3-8 3 8M23 28l3-9 3 9'},
 {country:'Egypt',name:'Temple of the Sands',place:'Giza',setting:'Desert dusk',glyph:'M2 26h28M4 26 14 8l10 18M14 8l4 18M20 19l4-6 6 13M25 4a2 2 0 1 0 .1 0'},
 {country:'Norway',name:'Aurora Fjord',place:'Lofoten',setting:'Polar night',glyph:'M3 20q13 8 26 0M5 21q-3-4 0-8M27 21q3-4 0-8M16 22V5M16 6l8 4-8 4M2 27q4-3 7 0t7 0 7 0 7 0'},
 {country:'Korea',name:'Neon Rooftop',place:'Seoul',setting:'Rainy night',glyph:'M3 28V12h6v16M11 28V5h7v23M20 28V15h8v13M2 28h28M13 9h3M13 13h3M13 17h3M5 16h2M5 20h2M22 19h4M22 23h4M14.5 5V2'},
 {country:'Trabzon',name:'Sumela Monastery',place:'Maçka',setting:'Misty morning',glyph:'M3 28V12L10 3h13l6 9v16M7 28V15h18v13M6 15l3-3h14l3 3M11 19v2M16 19v2M21 19v2M11 24v2M16 24v2M21 24v2M2 28h28'},
 {country:'Yomra',name:'Science High School',place:'Yomra, Trabzon',setting:'After the last bell',glyph:'M12 3h8M13 3v9L4 26q-1 3 2 3h20q3 0 2-3l-9-14V3M8 20h16M13 24v1M18 23v1'}
];
const validVenue=i=>Number.isInteger(i)&&i>=0&&i<venues.length;
const homeRoute=home=>venues.map((_,i)=>(home+i)%venues.length);
function versusRoute(kind,host,guest,match){
 if(kind==='classic')return [host];
 const others=homeRoute(host).filter(i=>i!==host&&i!==guest);
 const neutral=others[match%others.length];
 return [host,guest,neutral,...others.filter(i=>i!==neutral)]
}
function isRoute(route,kind,host,guest,match,judged=false){
 if(!Array.isArray(route)||!validVenue(host)||!validVenue(guest)||!['classic','tour'].includes(kind))return false;
 if(kind==='tour'&&host===guest)return false;
 const expected=versusRoute(kind,host,guest,match);
 if(judged&&kind==='tour')expected.length=5;
 return route.length===expected.length&&expected.every((v,i)=>v===route[i])
}
const modeNames={team:'Team Duel',classic:'Classic Duel',tour:'World Tour',survival:'Survival'};
function soloFormat(kind,start,hero,opponent){
 // A tour stays five stops long however many arenas there are. Survival cycles through all of them.
 const route=homeRoute(start).slice(0,kind==='tour'?5:venues.length);
 const run={kind,route,hero,opponent,wins:0,health:roster[hero].life,damage:0,hits:0};
 // Start at the requested rival and wrap in roster order. The same stop
 // (including a draw or a retry) keeps the same opponent and arena.
 const rivals=roster.map((_,i)=>(opponent+i)%roster.length).filter(i=>i!==hero);
 run.rival=()=>rivals[run.wins%rivals.length];
 run.venue=()=>route[run.wins%route.length];
 run.begin=(build,watch)=>{
   const duel=createDuel([hero,run.rival()],[build],watch),g=duel.g;
   g.players[0].hp=run.health;
   const tick=duel.tick;
   duel.tick=inputs=>{
     // Let the KO animation finish before handing the result to the mode.
     if(g.stage==='result'&&g.count<=STEP){g.stage='over';return}
     const q=g.players[1],life=q.hp;
     let rival=null;
     if(g.stage==='fight'){
         // Early rivals pause before re-engaging. By the fifth stop the standard
         // bot reacts continuously. No input, damage or stamina multipliers.
         const rest=Math.max(0,4-run.wins)*.32;
         if(q.action==='idle'&&!q.chainTime&&!q.counter&&(75-g.clock)%3.35<rest)rival=STILL()
     }
     tick([inputs[0],rival]);
     if(q.hp<life){run.damage+=life-q.hp;run.hits++}
   };
   return duel
 };
 run.resolve=g=>{
   if(g.winner===-1)return 'draw';
   if(g.winner!==0)return 'lost';
   run.wins++;
   if(kind==='survival')run.health=Math.min(roster[hero].life,g.players[0].hp+20);
   return kind==='tour'&&run.wins===route.length?'complete':'next'
 };
 return run
}

// How the damage log and tools/lab.cjs call each source of damage.
const moveNames=hero=>new Map([['swing','Strike'],['follow','Follow-up'],['bow','Bow'],
 ...['solar','frost','phantom'].map(id=>[id,roster[hero].finisher]),...roster[hero].skills.map(s=>[s.id,s.name])]);

// What the dummy does. Only the first three keep it in place.
const dummyHabits={still:'Stands still',guard:'Guards',shoot:'Shoots',walk:'Sidesteps',dodge:'Dodges',fight:'Fights back'};
// Use the same hits and status effects as a duel. Anchor the target after
// each step and restore health before the next one.
function trainingDuel(pair,build,instant,habit='still'){
 const {g,tick}=createDuel(pair,[build],{damage:record,trainingAim:true}),[hero,dummy]=g.players;
 const run={g,instant,habit,speed:1,lead:null,last:0,hits:0,combo:0,dps:0,total:0,sources:new Map(),log:[],samples:[]};
 const fighter=roster[hero.hero],names=moveNames(hero.hero);
 // The engine reports each landed hit, even when several arrive on the same tick.
 function record(target,id,amount,at,burn){
   if(target!==dummy.i||amount<=0)return;
   if(at-lastAt>2)run.hits=run.combo=0;
   lastAt=at;run.last=amount;run.hits++;run.combo+=amount;run.total+=amount;
   if(!run.sources.has(id))run.sources.set(id,{id,name:names.get(id)||id,total:0,hits:0,index:run.sources.size});
   const source=run.sources.get(id);
   source.hits++;source.total+=amount;
   run.log.push({at,source,amount,burn});
   if(!burn)landed=source;
   if(run.log.length>200)run.log.shift()
 }
 // Compare cumulative damage with the same point one simulation second ago.
 const history=new Array(Math.round(1/STEP)).fill(0);
 let cursor=0;
 let lastAt=-Infinity;
 let landed=null,contact=null,ticks=0,answered=0,side=1; // landed is the move that did damage in this step
 function dummyMove(){
   const a=STILL(),attack=moveSpec(hero);
   if(habit==='fight')return null;
   if(habit==='guard')a.guard=true;
   if(habit==='shoot')a.bow=dummy.action==='draw'?dummy.charge<1:!dummy.wait;
   if(habit==='walk'){if(Math.random()<.015)side=-side;a.x=side}
   // One roll per attack, a fifth of a second after it starts.
   if(!attack||hero.elapsed<answered)answered=0;
   if(habit==='dodge'&&attack&&!answered&&hero.elapsed>=.2){a.dash=true;a.x=ticks%2?1:-1;answered=hero.elapsed}
   return a
 }
 // Who can act first after a blow or a block? Positive: the player, by this many seconds.
 function measureLead(){
   if(g.fx.some(f=>f.at===g.t&&f.i===dummy.i&&['cut','hit','block','parry','break'].includes(f.type)))contact={source:landed};
   landed=null;
   if(!contact)return;
   for(const [who,p] of [['hero',hero],['dummy',dummy]])if(contact[who]===undefined&&(p.action==='idle'||who==='dummy'&&p.action==='guard'&&!p.kx))contact[who]=ticks;
   if(contact.hero===undefined||contact.dummy===undefined)return;
   run.lead=(contact.dummy-contact.hero)*STEP;
   if(contact.source)contact.source.lead=run.lead;
   contact=null
 }
 g.stage='fight';g.count=0;
 hero.z=habit==='walk'?7:2;dummy.z=0;
 run.tick=inputs=>{
   tick([inputs[0],dummyMove()]);
   ticks++;measureLead();
   g.clock=75;
   dummy.hp=roster[dummy.hero].life;hero.hp=fighter.life;
   if(habit==='guard'||habit==='dodge'){dummy.sp=100;dummy.dodgeCharges=DODGE.max;dummy.dodgeRecharge=0;dummy.cd=dodgeCooldown(dummy)}
   if(['still','guard','shoot'].includes(habit))dummy.x=dummy.z=dummy.kx=dummy.kz=0;
   if(instant){hero.cool.fill(0);hero.sp=100}
   run.dps=run.total-history[cursor];
   history[cursor]=run.total;
   cursor=(cursor+1)%history.length;
   // Retain every tick so brief peaks survive even if rendering drops frames.
   run.samples.push(run.dps);
   if(run.samples.length>20*history.length)run.samples.shift()
 };
 return run
}
