// The fighters and their skills, one block each. Values only: no rules, nothing a data file could not hold.
// A fighter's place in this list is its number in saves, statistics and network messages. Add new ones at the end.
// Distances in metres, times in seconds. Only the host advances the 60 Hz simulation.
// style picks the weapon, moves, finisher and bot: 0 heavy, 1 ranged, 2 fast. The first three fighters set the speed, power,
// arrow, draw and reach of their style. A later fighter takes them from there and names only what differs.
// tone colors the menus. tint, light and flair color the fighter's effects. portrait is the height and distance of the camera.
// mood is the face a fighter falls back to and cheer the one for a victory, both from FEELINGS in people.js.
// victory.name also picks the scenery in honours.js. guide is the handbook's text.
// film is the introduction: the arena by its number in modes.js, the rival, two faces for the close-up and the lines that open
// it, bring the fighter on and close it.
// A skill: impact is a fraction of the animation, range the starting distance in the demo. amount is the main number of a
// skill without a blade: damage, healing or seconds. hits are all contacts as fractions, if there are several.
// A blade has reach, cone in degrees to each side, damage, push (8 if left out) and breaker. mobile skills travel, and a snare stops them.
const roster=[
 {name:"Kaien",title:"The Ronin",style:0,life:115,speed:5.4,power:23,arrow:25,draw:1.05,reach:3.1,
  finisher:"Solar Rift",finisherIcon:"solar",finisherText:"Split a guard with a flaming overhead slash.",
  counter:"Dawn Cut",tone:"#ff9864",tint:0xff893d,light:0xffe5a1,flair:0x000000,portrait:[0.065,2.08],mood:"stern",cheer:"grin",
  victory:{name:"Sunset Oath",desc:"Kaien slides his sword home while the sun rises and falls in two."},
  film:{venue:4,rival:1,faces:["stern","rage"],lines:["They told him to put the sword down.","He bowed. Then he drew it.","The sun sets. He does not."]},
  guide:{plan:"Reflect a shot, then close the gap with Flash Cut. Save Mountain Cleave for a rival who keeps blocking.",
   defend:"Hold your shot until Mirror Edge fades. Dodge sideways when Kaien raises his sword overhead.",
   finish:"A flaming overhead cut breaks through Guard. Stay close until the blade falls.",
   skills:[
    "Send incoming arrows back at the shooter for 1.2 seconds.",
    "Dash straight ahead and slash. Start when your rival is moving toward you.",
    "Bring the blade down for 34 damage. Even a timed parry fails against this blow."]},
  skills:[
   {id:"mirror",name:"Mirror Edge",desc:"Reflect incoming arrows back at the shooter for 1.2 seconds.",cd:6,cost:16,duration:1.2,impact:0.5,range:7},
   {id:"flash",name:"Flash Cut",desc:"Dash forward and draw your sword in one swift cut.",cd:5,cost:24,duration:0.7,impact:0.56,range:6,reach:2.95,cone:31,damage:25,mobile:true},
   {id:"cleave",name:"Mountain Cleave",desc:"Break through a guard with a heavy overhead strike.",cd:8,cost:32,duration:1.1,impact:0.62,range:2.7,reach:3.35,cone:29,damage:34,push:12,breaker:true}
  ]},
 {name:"Yura",title:"The Huntress",style:1,life:100,speed:6.1,power:18,arrow:33,draw:0.78,reach:2.9,
  finisher:"Frostfall",finisherIcon:"frost",finisherText:"Leap back and fire an enchanted ice arrow.",
  counter:"Crescent Turn",tone:"#79e3fc",tint:0x5bebff,light:0xd1fcff,flair:0x000000,portrait:[0.115,2.05],mood:"stern",cheer:"joy",
  victory:{name:"North Star",desc:"Yura whirls her bow and lights a star of frost in the sky."},
  film:{venue:1,rival:0,faces:["calm","aim"],lines:["Out here, the cold does the talking.","She only needs one arrow.","Keep running. She likes a moving target."]},
  guide:{plan:"Set Snare on your retreat path. Draw your bow while your rival runs into the trap.",
   defend:"Circle around the trap or jump over it. Sidestep once the arrow leaves the bow.",
   finish:"Leap back and fire an ice arrow. Use the new distance to draw your bow again.",
   skills:[
    "Fire three arrows in a fan. The middle one hits hardest and the outer two cover sidesteps.",
    "Leap back and shoot at the top of the jump. Leave room behind you.",
    "Set a trap ahead. It arms after 0.38 seconds and holds a rival in place for 1.6 seconds."]},
  skills:[
   {id:"fan",name:"Fan Volley",desc:"Loose three arrows in a spread to catch a sidestep.",cd:5,cost:23,amount:20,duration:0.8,impact:0.46,range:7.5},
   {id:"recoil",name:"Recoil Shot",desc:"Leap backward and shoot from the top of the jump.",cd:6,cost:25,amount:23,duration:0.96,impact:0.45,range:4.5,arc:{begin:0.13,end:0.78,top:1.43},mobile:true},
   {id:"snare",name:"Snare",desc:"Set a trap ahead. It arms in 0.38 seconds and roots a rival for 1.6 seconds.",cd:8,cost:19,amount:1.6,duration:0.74,impact:0.46,range:2.3}
  ]},
 {name:"Ren",title:"The Shinobi",style:2,life:95,speed:6.7,power:17,arrow:22,draw:0.92,reach:2.75,
  finisher:"Phantom Cross",finisherIcon:"phantom",finisherText:"Cross both sickles in a double shadow strike.",
  counter:"Shadow Fang",tone:"#d5a2ff",tint:0xbd80ff,light:0xf5deff,flair:0x000000,portrait:[0.15,2.15],mood:"smug",cheer:"gloat",
  victory:{name:"Violet Eclipse",desc:"Ren somersaults twice, crosses his sickles and turns the moon dark."},
  film:{venue:3,rival:7,faces:["smug","rage"],lines:["You heard nothing.","That was the warning.","Look behind you."]},
  guide:{plan:"Slip past a slow swing with Veil Step. Close in for Twin Fangs while the rival recovers.",
   defend:"Back away when Ren starts spinning. If you stay close, guard through all three cuts.",
   finish:"Cross your sickles for two hits. A rival who drops Guard after the first can still take the second.",
   skills:[
    "Land two quick cuts at close range, each worth 13 damage.",
    "Hold left or right to slip through attacks in a cloud of smoke for 0.44 seconds.",
    "Spin through three cuts in all directions. Catch a rival circling behind you."]},
  skills:[
   {id:"fangs",name:"Twin Fangs",desc:"Strike twice in quick succession, one sickle after the other.",cd:4,cost:20,duration:0.7,impact:0.3,range:2.4,hits:[0.3,0.65],reach:2.9,cone:37,damage:13,push:3},
   {id:"veil",name:"Veil Step",desc:"Vanish into smoke and slip sideways through incoming attacks.",cd:5,cost:18,duration:0.44,impact:0.5,range:3,mobile:true},
   {id:"dance",name:"Blade Dance",desc:"Spin through three cuts that sweep all around you.",cd:8,cost:30,duration:1.12,impact:0.26,range:2.6,hits:[0.26,0.52,0.78],reach:3.35,cone:180,damage:11,push:2.6}
  ]},
 {name:"Merve",title:"The Queen",style:1,life:100,
  finisher:"Checkmate",finisherIcon:"checkmate",finisherText:"Leap back and end the game with one golden arrow.",
  counter:"Overruled",tone:"#ff9db8",tint:0xff7fa6,light:0xffe0ea,flair:0xffc24a,portrait:[0.13,2],mood:"proud",cheer:"joy",
  victory:{name:"Coronation",desc:"Merve salutes, puts on her crown and waves to her people."},
  film:{venue:0,rival:8,faces:["proud","joy"],lines:["Every kingdom needs a deadline.","She sets them.","Long live the Queen."]},
  guide:{plan:"Use Promotion, then mark the ground with Deadline. Fire Quarterly Targets when your rival cannot step aside.",
   defend:"Leave the marked circle immediately. Step sideways when she draws. All four arrows fly the same way.",
   finish:"Jump back and fire a golden arrow. Finish the combo before Promotion wears off.",
   skills:[
    "Shoot four arrows in sequence. All of them fly where you aimed at the start.",
    "Spend 10 stamina, then regain 20 when the crown appears. Deal 20% more damage for four seconds.",
    "Mark the ground under a rival within 9 m. The blast comes 1.2 seconds later. A hit pins them for one second."]},
  skills:[
   {id:"quarters",name:"Quarterly Targets",desc:"Aim once and fire four arrows in a row.",cd:7,cost:28,amount:7,duration:1.05,impact:0.3,range:7,hits:[0.3,0.45,0.6,0.75]},
   {id:"promotion",name:"Promotion",desc:"Put on the crown. Recover stamina and hit 20% harder for four seconds.",cd:16,cost:10,amount:4,duration:0.7,impact:0.5,range:4.5},
   {id:"deadline",name:"Deadline",desc:"Mark the ground under the rival. It goes off in 1.2 seconds and roots anyone still inside.",cd:10,cost:24,amount:16,duration:0.7,impact:0.46,range:4.5}
  ]},
 {name:"Talha",title:"The Maker",style:2,life:98,
  finisher:"Full Send",finisherIcon:"send",finisherText:"Swing both hammers and hold nothing back.",
  counter:"Hotfix",tone:"#ffdb5e",tint:0xffcf3a,light:0xfff3c4,flair:0xffd23d,portrait:[0.08,1.74],mood:"grin",cheer:"joy",
  victory:{name:"Encore",desc:"Talha counts in with both hammers, drops the bass and dances on the beat."},
  film:{venue:8,rival:2,faces:["grin","joy"],lines:["It worked on his machine.","Now it works on you.","Ship it."]},
  guide:{plan:"Use Drift against a held Guard. Save Rollback for a big hit while your old position is still safe.",
   defend:"Tap Guard less than 190 ms before Drift hits. Jump before Bass Drop lands. Watch where Talha stood two seconds ago.",
   finish:"One hammer follows the other. Start the third swing close enough to land both.",
   skills:[
    "Steer left or right to circle past a held Guard. A well-timed parry can still stop you.",
    "Return to your position two seconds ago. Escape a snare and recover up to 20 HP lost since then.",
    "Leap and slam both hammers into the ground. The shockwave reaches 4.3 m in every direction."]},
  skills:[
   {id:"drift",name:"Drift",desc:"Circle past a held guard. A timed parry stops the cut.",cd:6,cost:24,duration:0.8,impact:0.66,range:4,reach:3.05,cone:40,damage:20,push:6,mobile:true},
   {id:"rollback",name:"Rollback",desc:"Return to where you stood two seconds ago and win back up to 20 lost health.",cd:10,cost:24,amount:20,duration:0.5,impact:0.4,range:4.6},
   {id:"bass",name:"Bass Drop",desc:"Leap and slam both hammers. The shockwave hits all around. Jump over it.",cd:9,cost:32,duration:1,impact:0.6,range:3.6,arc:{begin:0.08,end:0.6,top:1.5},reach:4.3,cone:180,damage:22,push:13}
  ]},
 {name:"Enes",title:"The Strategist",style:0,life:107,
  finisher:"Eureka",finisherIcon:"eureka",finisherText:"Split a guard with one bright idea from above.",
  counter:"Second Thought",tone:"#97e27d",tint:0x7fdc62,light:0xe2ffd4,flair:0xa4f26c,portrait:[0.116,1.99],mood:"smug",cheer:"gloat",
  victory:{name:"Last Move",desc:"Enes opens his fan, ticks off three thoughts and sets down the last piece."},
  film:{venue:6,rival:4,faces:["smug","gloat"],lines:["He already knows how this ends.","He came anyway, to be polite.","Your move. He knows which one."]},
  guide:{plan:"Deflect a strike with Still Water and tap Strike to counter. Chase a retreat with Two Moves Ahead.",
   defend:"Feint to draw out Still Water, then wait for it to end. Dodge or parry as Enes reappears.",
   finish:"A heavy blow from above breaks Guard. Wait for your rival to spend their last dodge before committing.",
   skills:[
    "Deflect one attack, regain 15 stamina and open a brief chance to counter with Strike.",
    "Teleport behind a rival within 7.5 m and cut. From farther away you only travel 5 m.",
    "Cut from three angles in quick succession. Hold left or right to pick the starting side."]},
  skills:[
   {id:"calm",name:"Still Water",desc:"Stand calm for a moment. Turn the next attack aside and open a counter.",cd:10,cost:18,duration:0.9,impact:0.5,range:2.6},
   {id:"ahead",name:"Two Moves Ahead",desc:"Vanish, appear behind the rival and cut.",cd:9,cost:28,duration:0.75,impact:0.62,range:6,reach:3.1,cone:36,damage:14,mobile:true},
   {id:"ideas",name:"Chain of Ideas",desc:"Cut three times in a row, each from a new angle.",cd:9,cost:32,duration:1.05,impact:0.24,range:3.6,hits:[0.24,0.5,0.76],reach:3.05,cone:38,damage:7,push:3}
  ]},
 {name:"Ferit",title:"The Trailblazer",style:1,life:100,arrow:31,
  finisher:"Signal Flare",finisherIcon:"flare",finisherText:"Leap back and fire a distress flare that bursts on the rival.",
  counter:"Switchback",tone:"#ff8f56",tint:0xff7a3c,light:0xffdcc4,flair:0xff8a45,portrait:[0.085,1.78],mood:"calm",cheer:"joy",
  victory:{name:"Beacon",desc:"Ferit throws a spark into the sky, rests his axe by the fire and watches the fireworks."},
  film:{venue:2,rival:3,faces:["calm","joy"],lines:["No map. No trail. No problem.","He did bring matches.","Follow the smoke."]},
  guide:{plan:"Set fire to the ground behind your rival, then kick them back into it with Zip Line. Heal at Campfire while they keep away.",
   defend:"Step out of the flames, because Guard does not stop them. Run at Campfire to stamp it out. Block or sidestep the kick.",
   finish:"Leap back and fire a distress flare. Use the distance to set up Firestarter again.",
   skills:[
    "Shoot a burning arrow for 12 damage. The ground where it lands burns for 4 more every half second, for three seconds.",
    "Light a fire just ahead of you. Stay within 2.2 m to regain 2 HP every half second, up to 20 in total.",
    "Hook a rival within 8 m and swing in with both boots for 20 damage. You fly over low attacks on the way."]},
  skills:[
   {id:"ember",name:"Firestarter",desc:"Shoot a burning arrow. The ground stays on fire for three seconds where it lands.",cd:7,cost:24,amount:12,duration:0.78,impact:0.46,range:7},
   {id:"camp",name:"Campfire",desc:"Light a fire and win back up to 20 health beside it. A rival can stamp it out.",cd:16,cost:18,amount:20,duration:0.8,impact:0.6,range:6.4},
   {id:"zip",name:"Zip Line",desc:"Hook a rival up to 8 metres away and swing in feet first.",cd:8,cost:27,duration:0.9,impact:0.68,range:6.4,arc:{begin:0.28,end:0.76,top:1.05},reach:2.6,cone:40,damage:20,push:13,mobile:true}
  ]},
 {name:"Ahmet Hakan",title:"The Seafarer",style:2,life:104,
  finisher:"Perfect Storm",finisherIcon:"storm",finisherText:"Two crossing cuts call down the lightning.",
  counter:"Sea Legs",tone:"#74b2ff",tint:0x4d9bff,light:0xd3e6ff,flair:0x6cb0ff,portrait:[0.112,1.97],mood:"stern",cheer:"joy",
  victory:{name:"High Tide",desc:"Ahmet Hakan strikes the deck with his trident and makes the sea stand up."},
  film:{venue:7,rival:6,faces:["stern","grin"],lines:["They told him to wait out the storm.","He brought it with him.","Mind the tide."]},
  guide:{plan:"Drag a rival in with Riptide and start your combo. Put up Unsinkable when they answer.",
   defend:"Jump over the wave or step aside. Guard as the current turns. Back away from Unsinkable until it wears off.",
   finish:"The trident strikes twice and calls down lightning each time. Start close enough to land both.",
   skills:[
    "Send a wave straight ahead for 20 damage. It throws your rival about two metres back.",
    "Take half damage, keep your footing and stay above zero health for three seconds. A broken guard still stuns you.",
    "Pull a rival in from up to 8 m away for 12 damage. They land in sword range, still off balance."]},
  skills:[
   {id:"wave",name:"Rogue Wave",desc:"Send a wave rolling across the deck to throw a rival back. Jump it or dodge aside.",cd:7,cost:26,amount:20,duration:0.8,impact:0.45,range:6.4},
   {id:"afloat",name:"Unsinkable",desc:"Take half damage, keep your footing and stay above zero health for three seconds.",cd:16,cost:22,amount:3,duration:0.5,impact:0.2,range:2.6},
   {id:"riptide",name:"Riptide",desc:"Drag a rival up to 8 metres onto your trident. Guard, jump or dodge to escape.",cd:9,cost:24,amount:12,duration:0.7,impact:0.45,range:6.4}
  ]},
 {name:"Haluk",title:"The Mastermind",style:0,life:112,
  finisher:"As Planned",finisherIcon:"planned",finisherText:"One slow overhead cut. He told you three moves ago.",
  counter:"Told You So",tone:"#b8c95a",tint:0xb5c94a,light:0xf2f8c8,flair:0xb5c94a,portrait:[0.1,1.9],mood:"angry",cheer:"gloat",
  victory:{name:"Slow Clap",desc:"Haluk yawns, claps three slow times for the loser and falls asleep on his ladle."},
  film:{venue:5,rival:9,faces:["angry","rage"],lines:["He is not angry. This is his face.","All right. He is a little angry.","Everything went as planned."]},
  guide:{plan:"Let them come to you. Turn an attack aside with Called It, then hit harder while it lasts. Stick them to the floor with Secret Sauce and nap when they keep away.",
   defend:"Do not swing into Called It. Walk around him until it ends. A hit or a full arrow wakes him from Power Nap. Dodge the low sweep, because Guard does not stop it.",
   finish:"A slow blow from above that breaks Guard. Land it on a rival who is stuck in the sauce.",
   skills:[
    "Stand and wait for 0.7 seconds. Turn the next blade aside or send an arrow back, stun a swordsman and hit 20% harder for three seconds.",
    "Sit down for almost two seconds and regain 4 HP four times. Anything that staggers you ends the nap.",
    "Step in and sweep for 24 damage. It breaks Guard and holds a rival who is hit in place for 1.2 seconds."]},
  skills:[
   {id:"called",name:"Called It",desc:"Wait for the attack you saw coming. Turn it aside and hit 20% harder for three seconds.",cd:11,cost:18,amount:3,duration:0.8,impact:0.5,range:2.6},
   {id:"nap",name:"Power Nap",desc:"Sit down in the middle of the fight and win back up to 16 health. A hit wakes you.",cd:18,cost:8,amount:16,duration:1.9,impact:0.3,range:8},
   {id:"sauce",name:"Secret Sauce",desc:"Sweep through a guard. A rival who is hit sticks to the spot for 1.2 seconds.",cd:9,cost:30,amount:1.2,duration:1.05,impact:0.6,range:2.8,reach:3.3,cone:34,damage:24,push:5,breaker:true}
  ]},
 // rise multiplies the damage of each contact.
 {name:"Arda",title:"The Virtuoso",style:2,life:102,
  finisher:"Final Chord",finisherIcon:"chord",finisherText:"Two crossing cuts ring out like the last chord of the night.",
  counter:"Offbeat",tone:"#5fd8c0",tint:0x4fd6b8,light:0xd4fff4,flair:0x4fd6b8,portrait:[0.125,2.02],mood:"smug",cheer:"joy",
  victory:{name:"Curtain Call",desc:"Arda leaps into a solo on his knees and takes a small bow."},
  film:{venue:8,rival:5,faces:["smug","joy"],lines:["One night only.","He plays it by ear. Then by the neck.","No refunds. One encore."]},
  guide:{plan:"Look harmless and stay close. Open with Crescendo, slip False Note past a guard, then play the better of the two again with Encore.",
   defend:"Step out of Crescendo before the third cut, which hits hardest. Start Guard late against False Note. After an Encore he has little stamina left.",
   finish:"Swing the guitar twice for the last chord. Start close enough to land both.",
   skills:[
    "Three cuts for 7, 11 and 18 damage. Stay close enough for the last one.",
    "A fake, then a cut for 24 damage from the other side. For a moment during the fake nothing can hit you. A held guard does not stop the cut, a timed parry does.",
    "Play Crescendo or False Note again, whichever you used last, even while it recharges. Before either, it plays Crescendo."]},
  skills:[
   {id:"crescendo",name:"Crescendo",desc:"Cut three times. Each cut hits harder than the last.",cd:5,cost:24,duration:0.95,impact:0.25,range:2.5,hits:[0.25,0.47,0.7],reach:3.1,cone:40,damage:7,push:3,rise:[1,1.5,2.5]},
   {id:"note",name:"False Note",desc:"Fake a cut, then strike from the other side. It slips past a held guard. A timed parry stops it.",cd:7,cost:22,duration:0.85,impact:0.68,range:3.6,reach:3.1,cone:40,damage:24,push:6},
   {id:"encore",name:"Encore",desc:"Play your last skill again at once, even while it recharges.",cd:10,cost:22,duration:0.95,impact:0.25,range:2.5}
  ]},
 // Slow, and never satisfied with his own work: that is his flaw, and Done Properly is built on it.
 {name:"Sanjar",title:"The Craftsman",style:0,life:122,speed:4.9,
  finisher:"Signed Off",finisherIcon:"signed",finisherText:"One clean overhead cut. The job is finished.",
  counter:"No Shortcuts",tone:"#f0647c",tint:0xe8405f,light:0xffd9df,flair:0x3f8fe0,portrait:[0.1,1.95],mood:"calm",cheer:"joy",
  victory:{name:"Clean Hands",desc:"Sanjar dusts off his hands, bows with one on his heart and dances the horon in front of green hills."},
  film:{venue:0,rival:8,faces:["calm","joy"],lines:["From Trabzon. First one in, last one out.","He is slow. He checks everything twice.","Good work. He will still redo it tomorrow."]},
  guide:{plan:"Take a blow on Fair Trade and let the rival pay for it. Dance in with Horon, then use Done Properly on a rival who blocks.",
   defend:"Keep your distance, because nobody is slower. Hold your blows while Fair Trade lasts. Jump over the stamps of Horon. If the first cut of Done Properly misses you, a second one is coming.",
   finish:"A heavy overhead cut that breaks Guard. Stay close, since you are too slow to chase.",
   skills:[
    "For just over a second you take half of every blow and stay on your feet. The rival pays the full price for each one, arrows included.",
    "Dance forward and stamp three times for 8, 8 and 14 damage. The stamps hit all around you. A rival can jump over them.",
    "An overhead cut for 27 damage that breaks Guard. If it misses, you do the job again at once. If it lands, you are finished early."]},
  skills:[
   {id:"deal",name:"Fair Trade",desc:"Stand firm and take half of every blow. The rival pays the full price for it.",cd:8,cost:18,duration:1.25,impact:0.5,range:2.6},
   {id:"horon",name:"Horon",desc:"Dance forward and stamp three times. The ground shakes all around. Jump over it.",cd:8,cost:28,duration:1.15,impact:0.3,range:3.2,hits:[0.3,0.54,0.78],reach:2.7,cone:180,damage:8,push:3,rise:[1,1,1.75],mobile:true},
   {id:"proper",name:"Done Properly",desc:"Break through a guard with one careful cut. If it misses, do it again.",cd:9,cost:32,duration:1.35,impact:0.38,range:2.7,hits:[0.38,0.8],reach:3.3,cone:30,damage:27,push:10,breaker:true}
  ]}
];
roster.forEach((fighter,i)=>{
 const {speed,power,arrow,draw,reach}=roster[fighter.style];
 roster[i]={speed,power,arrow,draw,reach,...fighter}
});
// Fighters made in the admin panel, from deploy/guests.py. pack.py puts them into the page as madeFighters.
// Each keeps the number it got when it was added (at), so a hand-written fighter who arrives later goes behind it.
// That is why like, and not the place in this list, says whose victory and body a fighter has.
roster.forEach((fighter,i)=>{fighter.like=i});
function madeFighter(m){
 const written=roster.filter(r=>!r.made),base=written[m.like],owners=m.skills.map((id,j)=>written.find(r=>r.skills[j].id===id));
 const mixed=(c,to,t)=>[16,8,0].reduce((n,b)=>n|Math.round((c>>b&255)*(1-t)+(to>>b&255)*t)<<b,0),tint=parseInt(m.tone.slice(1),16);
 const skills=owners.map((r,j)=>({...r.skills[j]})),[a,b,c]=skills.map(s=>s.name);
 return {...base,name:m.name,title:m.title,life:m.life,mood:m.mood,tone:m.tone,tint,light:mixed(tint,0xffffff,.75),flair:tint,
  portrait:written[m.look.hair].portrait,made:m.look,skills,
  victory:{...base.victory,desc:base.victory.desc.replaceAll(base.name,m.name).replace(/\b(his|her)\b/g,'their')},
  film:{...base.film,faces:[m.mood,'rage'],lines:['There is a new name on the list.','Nobody told '+m.name+' the rules.','Remember the name.']},
  guide:{plan:'Open with '+a+'. Use '+b+' when the rival changes the distance, and save '+c+' for the moment they run out of stamina.',
   defend:['Bait the heavy swing and step aside.','Keep moving sideways and close the gap between arrows.','Guard through the quick cuts and answer after the last one.'][base.style]+' Watch for '+c+'.',
   finish:base.finisherText,skills:owners.map((r,j)=>r.guide.skills[j])}}
}
for(const m of typeof madeFighters==='undefined'?[]:madeFighters)roster.splice(m.at,0,madeFighter(m));
// Which made fighters this page knows, as a number. Two duelists compare it, so an old tab is asked to refresh.
const castMark=roster.reduce((n,r,i)=>r.made?[...JSON.stringify([i,r.name,r.life,r.like,r.skills.map(s=>s.id)])].reduce((h,c)=>Math.imul(h,31)+c.codePointAt()|0,n):n,0);
