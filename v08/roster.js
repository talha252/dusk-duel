// Distances in metres. Only the host advances the 60 Hz simulation.
// impact is a fraction of the animation. range is the starting distance in the demo.
// amount is the main number of a skill without a blade: damage, healing or seconds.
const roster=[
 {name:"Kaien",style:0,finisher:"Solar Rift",title:"The Ronin",life:115,speed:5.4,power:23,arrow:25,draw:1.05,reach:3.1,skills:[
   {id:"mirror",name:"Mirror Edge",desc:"Reflect incoming arrows back at the shooter for 1.2 seconds.",cd:6,cost:16,duration:1.2,impact:.5,range:7},
   {id:"flash",name:"Flash Cut",desc:"Dash forward and draw your sword in one swift cut.",cd:5,cost:24,duration:.7,impact:.56,range:6},
   {id:"cleave",name:"Mountain Cleave",desc:"Break through a guard with a heavy overhead strike.",cd:8,cost:32,duration:1.1,impact:.62,range:2.7}
 ]},
 {name:"Yura",style:1,finisher:"Frostfall",title:"The Huntress",life:100,speed:6.1,power:18,arrow:33,draw:.78,reach:2.9,skills:[
   {id:"fan",name:"Fan Volley",desc:"Loose three arrows in a spread to catch a sidestep.",cd:5,cost:23,amount:20,duration:.8,impact:.46,range:7.5},
   {id:"recoil",name:"Recoil Shot",desc:"Leap backward and shoot from the top of the jump.",cd:6,cost:25,amount:23,duration:.96,impact:.45,range:4.5,
    arc:{begin:.13,end:.78,top:1.43}},
   {id:"snare",name:"Snare",desc:"Set a trap ahead. It arms in 0.38 seconds and roots a rival for 1.6 seconds.",cd:8,cost:19,amount:1.6,duration:.74,impact:.46,range:2.3}
 ]},
 {name:"Ren",style:2,finisher:"Phantom Cross",title:"The Shinobi",life:95,speed:6.7,power:17,arrow:22,draw:.92,reach:2.75,skills:[
   {id:"fangs",name:"Twin Fangs",desc:"Strike twice in quick succession with paired blades.",cd:4,cost:20,duration:.7,impact:.30,range:2.4},
   {id:"veil",name:"Veil Step",desc:"Vanish into smoke and slip sideways through incoming attacks.",cd:5,cost:18,duration:.44,impact:.5,range:3},
   {id:"dance",name:"Blade Dance",desc:"Spin through three cuts that sweep all around you.",cd:8,cost:30,duration:1.12,impact:.26,range:2.6}
 ]}
];
// style picks the weapon, moves, finisher and bot: 0 heavy, 1 ranged, 2 fast.
// Guests inherit their style's movement and weapons, with independent health and skills. The last entry overrides more.
for(const [style,name,title,finisher,life,skills,own] of [
 [1,"Merve","The Queen","Checkmate",100,[
   {id:"quarters",name:"Quarterly Targets",desc:"Fire four arrows in a row. Each one takes aim again.",cd:7,cost:28,amount:7,duration:1.05,impact:.3,range:7},
   {id:"promotion",name:"Promotion",desc:"Put on the crown. Recover stamina and hit 20% harder for four seconds.",cd:16,cost:10,amount:4,duration:.7,impact:.5,range:4.5},
   {id:"deadline",name:"Deadline",desc:"Mark the ground under the rival. It goes off in 1.2 seconds and roots anyone still inside.",cd:10,cost:24,amount:16,duration:.7,impact:.46,range:4.5}
 ]],
 [2,"Talha","The Maker","Full Send",98,[
   {id:"drift",name:"Drift",desc:"Circle past a held guard. A timed parry stops the cut.",cd:6,cost:24,duration:.8,impact:.66,range:4},
   {id:"rollback",name:"Rollback",desc:"Return to where you stood two seconds ago and win back up to 20 lost health.",cd:10,cost:24,amount:20,duration:.5,impact:.4,range:4.6},
   {id:"bass",name:"Bass Drop",desc:"Leap and slam both blades. The shockwave hits all around. Jump over it.",cd:9,cost:32,duration:1,impact:.6,range:3.6,
    arc:{begin:.08,end:.6,top:1.5}}
 ]],
 [0,"Enes","The Strategist","Eureka",107,[
   {id:"calm",name:"Still Water",desc:"Stand calm for a moment. Turn the next attack aside and open a counter.",cd:10,cost:18,duration:.9,impact:.5,range:2.6},
   {id:"ahead",name:"Two Moves Ahead",desc:"Vanish, appear behind the rival and cut.",cd:9,cost:28,duration:.75,impact:.62,range:6},
   {id:"ideas",name:"Chain of Ideas",desc:"Cut three times in a row, each from a new angle.",cd:9,cost:32,duration:1.05,impact:.24,range:3.6}
 ]],
 [1,"Ferit","The Trailblazer","Signal Flare",100,[
   {id:"ember",name:"Firestarter",desc:"Shoot a burning arrow. The ground stays on fire for three seconds where it lands.",cd:7,cost:24,amount:12,duration:.78,impact:.46,range:7},
   {id:"camp",name:"Campfire",desc:"Light a fire and win back up to 20 health beside it. A rival can stamp it out.",cd:16,cost:18,amount:20,duration:.8,impact:.6,range:6.4},
   {id:"zip",name:"Zip Line",desc:"Hook a rival up to 8 metres away and swing in feet first.",cd:8,cost:27,duration:.9,impact:.68,range:6.4,
    arc:{begin:.28,end:.76,top:1.05}}
 ],{arrow:31}],
 [2,"Ahmet Hakan","The Seafarer","Perfect Storm",104,[
   {id:"wave",name:"Rogue Wave",desc:"Send a wave rolling across the deck to throw a rival back. Jump it or dodge aside.",cd:7,cost:26,amount:20,duration:.8,impact:.45,range:6.4},
   {id:"afloat",name:"Unsinkable",desc:"Take half damage, keep your footing and stay above zero health for three seconds.",cd:16,cost:22,amount:3,duration:.5,impact:.2,range:2.6},
   {id:"riptide",name:"Riptide",desc:"Drag a rival up to 8 metres onto your blades. Guard, jump or dodge to escape.",cd:9,cost:24,amount:12,duration:.7,impact:.45,range:6.4}
 ]]
])roster.push({...roster[style],name,title,finisher,life,skills,...own});
