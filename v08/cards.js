// Fighter cards. Every row was measured in the engine: damage without arrows, damage with arrows, running
// speed with the travel of skills, health with healing, seconds of protection, time a rival is held or pushed.
// After a balance change test/cards087.cjs fails and prints the new rows.
const measured=[
 [124,23.81,5.88,115,1.2,0.94],
 [31,110.31,6.46,100,0,2.08],
 [116,23.91,7.27,95,0.45,1.24],
 [58.2,95.31,6.1,100,0,1.74],
 [99,23.91,7.38,118,0.3,0.92],
 [100,23.81,6.45,107,0.93,1.15],
 [51,100.74,6.57,120,0,0.78],
 [89,23.91,6.7,104,1.5,1.79],
 [89,23.81,5.55,128,0.72,1.35],
 [153,23.91,7.07,102,0.3,1.48]
];
const attributes=['Power','Bow','Speed','Health','Guard','Control'];
// The best fighter at something gets 95, the weakest 55. Equipment adds its own percent on top.
function cardStats(hero,build){
 const bonus=[build?.power,build?.power,build?.speed,0,build?.guard,0];
 return attributes.map((name,k)=>{
   const all=measured.map(row=>row[k]),low=Math.min(...all),plus=bonus[k]||0;
   return {name,plus,value:Math.min(99,Math.round(55+40*(measured[hero][k]-low)/(Math.max(...all)-low))+plus)}
 })
}
// The frame and the number show the player's own mastery: 70 at level 1, 99 at level 30.
const cardMetals=[[30,'dusk'],[20,'gold'],[10,'silver'],[0,'bronze']];
const cardArt=[];
function fighterCard(hero,{level=0,build,id}={}){
 const r=roster[hero],stats=cardStats(hero,build),art=cardArt[hero]||faces[hero],tag=id?'button':'div';
 return '<'+tag+(id?' id="'+id+'" aria-label="'+r.name+', mastery '+(69+level)+'. '+stats.map(s=>s.name+' '+s.value).join(', ')+'"':'')+
   ' class="fCard" data-hero="'+hero+'" data-metal="'+cardMetals.find(([from])=>level>=from)[1]+'" style="--tone:'+tones[hero]+'"><span class="fBody">'+
   (art?'<img alt="" src="'+art+'">':'')+
   (level?'<span class="fLevel"><b>'+(69+level)+'</b></span>':'')+'<span class="fWeapon">'+icon(['sword','bow','swords'][r.style])+'</span>'+
   '<span class="fInfo"><strong'+(r.name.length>8?' class="long"':'')+'>'+r.name+'</strong><small>'+r.title+'</small>'+
   '<span class="fStats">'+stats.map(s=>'<span style="--fill:'+2*(s.value-50)+'%">'+s.name+(s.plus?'<i>+'+s.plus+'</i>':'')+'<b>'+s.value+'</b></span>').join('')+'</span>'+
   '<span class="fMoves">'+[finals[hero].icon,...r.skills.map(k=>k.id)].map(mark).join('')+'</span></span></span></'+tag+'>'
}
// Larger pictures are drawn when a card first needs them. Without a graphics chip the small ones stay.
function drawCardArt(hero){
 if(cardArt[hero]||!world?.portraits||world.soft)return;
 cardArt[hero]=world.portraits(320,hero)[0];
 document.querySelectorAll('.fCard[data-hero="'+hero+'"] img').forEach(img=>img.src=cardArt[hero])
}
function openCards(){
 if(!ensureWorld())return;
 modal('Cards','<p class="sub">The big number is your mastery. Play a fighter to raise it from 70 to 99. The other six are measured from real moves.</p><div id="cardAlbum">'+
   roster.map((_,i)=>fighterCard(i,{level:careerLevel(i),build:careerBuild(i),id:'card'+i})).join('')+'</div>');
 roster.forEach((_,i)=>on('card'+i,()=>{selectFighter(i);fighters()}));
 // One picture per frame keeps the screen responsive.
 let next=0;
 const draw=()=>{if($('cardAlbum')&&next<roster.length){drawCardArt(next++);requestAnimationFrame(draw)}};
 requestAnimationFrame(draw)
}
// Both cards meet during the first countdown of a duel.
let rivalLevel=0;
function faceOff(){
 const pair=teamMatch||coach?[]:[me,1-me];
 for(const i of pair)drawCardArt(picks[i]);
 $('faceoff').innerHTML=pair.map(i=>fighterCard(picks[i],{level:i===me?careerLevel(picks[me]):link?rivalLevel:0,build:state.players[i].build})).join('')
}
