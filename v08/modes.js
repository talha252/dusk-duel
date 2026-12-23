// Match formats sit outside combat. Team Duel runs in squad.js.
const venues=[
 {country:'Türkiye',name:'Bosphorus Fortress',place:'Istanbul',setting:'Golden hour',glyph:'M2 23h28M6 22V8h3v14m14 0V8h3v14M2 12l4-3m3 0q7 11 14 0m3 0 4 3M2 19h28M13 14v5m6-5v5'},
 {country:'Russia',name:'Frozen Kingdom',place:'Moscow',setting:'Blue hour',glyph:'M3 26h26M5 25V15h5v10m12 0V15h5v10m-14 0V12h6v13M13 12Q9 9 16 3q7 6 3 9zM5 15q-3-3 2-7 6 4 3 7zm17 0q-3-3 3-7 5 4 2 7z'},
 {country:'USA',name:'Last Frontier',place:'Old West',setting:'High desert',glyph:'M3 26h26M8 26V9a2 2 0 0 1 4 0v17m-4-7q-5 0-5-5v-2m9 9q5 0 5-5v-3M19 11a4 4 0 1 0 0-1M18 26l5-8h4l3 8'},
 {country:'China',name:"Dragon’s Passage",place:'Karst valley',setting:'Morning mist',glyph:'M16 3v3M5 8q3 3 11-3 8 6 11 3l-4 4H9zM11 12v4m10-4v4M3 15q4 3 13-2 9 5 13 2l-4 5H7zM9 21v5m14-5v5M4 27h24'},
 {country:'Japan',name:'Sakura Shrine',place:'Fuji foothills',setting:'Spring dusk',glyph:'M2 6q14 4 28 0l-2 4H4zM4 15h24M10 10 8 27m14-17 2 17M16 11v4M5 27h6m10 0h6'}
];
const validVenue=i=>Number.isInteger(i)&&i>=0&&i<venues.length;
const homeRoute=home=>venues.map((_,i)=>(home+i)%venues.length);
function versusRoute(kind,host,guest,match){
 if(kind==='classic')return [host];
 const others=homeRoute(host).filter(i=>i!==host&&i!==guest);
 const neutral=others[match%others.length];
 return [host,guest,neutral,...others.filter(i=>i!==neutral)]
}
function isRoute(route,kind,host,guest,match){
 if(!Array.isArray(route)||!validVenue(host)||!validVenue(guest)||!['classic','tour'].includes(kind))return false;
 if(kind==='tour'&&host===guest)return false;
 const expected=versusRoute(kind,host,guest,match);
 return route.length===expected.length&&expected.every((v,i)=>v===route[i])
}
const modeNames={team:'Team Duel',classic:'Classic Duel',tour:'World Tour',survival:'Survival'};
function soloFormat(kind,start,hero,opponent){
 const route=homeRoute(start);
 const run={kind,route,hero,opponent,wins:0,health:roster[hero].life,damage:0,hits:0};
 // Start at the requested rival and wrap in roster order. The same stop
 // (including a draw or a retry) keeps the same opponent and arena.
 const rivals=roster.map((_,i)=>(opponent+i)%roster.length).filter(i=>i!==hero);
 run.rival=()=>rivals[run.wins%rivals.length];
 run.venue=()=>route[run.wins%route.length];
 run.begin=build=>{
   const duel=createDuel([hero,run.rival()],[build]),g=duel.g;
   g.players[0].hp=run.health;
   const tick=duel.tick;
   duel.tick=inputs=>{
     // Let the KO animation finish before handing the result to the mode.
     if(g.stage==='result'&&g.count<=STEP){g.stage='over';return}
     const [p,q]=g.players,life=q.hp;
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
