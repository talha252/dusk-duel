// Original, sparse phrases. Schedule a short window with the audio clock so
// rendering a busy frame never produces a burst of delayed notes.
const phrases=[
 [50,57,58,61,62,0,61,58,57,53,52,0,53,52,50,0],
 [47,0,54,0,59,0,62,61,59,0,54,52,50,0,54,0],
 [45,52,0,57,60,0,57,0,55,52,0,48,50,0,48,0],
 [50,0,54,57,59,0,62,0,66,64,62,0,59,57,54,0],
 [52,0,0,57,59,60,0,59,57,0,0,53,52,0,47,0],
 [57,0,60,62,64,0,62,60,59,0,57,0,55,57,0,0],
 [52,53,56,0,57,56,53,52,0,59,60,59,56,0,53,0],
 [50,0,0,57,0,60,59,0,55,0,57,0,0,52,50,0],
 [54,0,57,0,61,59,0,57,54,0,52,0,57,59,0,0],
 [52,0,55,57,0,59,57,55,0,54,52,0,55,54,52,0],
 [55,59,62,0,64,62,59,0,60,64,62,0,59,57,55,0],
 [50,0,57,0,62,0,60,57,0,53,0,55,57,0,0,0]
];
// The last phrase belongs to the title screen: quieter, and without the drum.
const menuTheme=phrases.length-1;
let musicBus=null,musicAt=0,beat=0,theme=-1;
function stopScore(){
 if(!musicBus)return;
 const bus=musicBus;
 bus.gain.cancelScheduledValues(ac.currentTime);
 bus.gain.setTargetAtTime(0,ac.currentTime,.025);
 setTimeout(()=>bus.disconnect(),180);
 musicBus=null
}
function scoreMusic(index){
 if(!ac||muted||ac.state!=='running')return;
 const now=ac.currentTime;
 if(!musicBus||theme!==index){
   stopScore();theme=index;musicBus=ac.createGain();musicBus.gain.value=index===menuTheme?.7:1;musicBus.connect(ac.destination);
   musicAt=now+.04;beat=0
 }
 function note(n,volume,duration,attack=0.012,type='sine'){
   const osc=ac.createOscillator(),gain=ac.createGain();
   osc.type=type;osc.frequency.value=440*2**((n-69)/12);
   gain.gain.setValueAtTime(.0001,musicAt);gain.gain.exponentialRampToValueAtTime(volume,musicAt+attack);
   gain.gain.exponentialRampToValueAtTime(.0001,musicAt+duration);
   osc.connect(gain);gain.connect(musicBus);osc.start(musicAt);osc.stop(musicAt+duration+.01)
 }
 musicAt=Math.max(musicAt,now);
 while(musicAt<now+.12){
   const phrase=phrases[index],n=phrase[beat%16],rate=[.34,.56,.4,.36,.55,.42,.38,.6,.3,.44,.32,.52][index];
   if(beat%8===0){
     note(phrase[0]-12,.025,rate*9,.29);
     note(phrase[0]-5,.012,rate*8,.37)
   }
   if(n&&beat%32<24){
     note(n,.034,rate*3,index===4||index===7||index===menuTheme?.08:.012,[0,2,5,6,8,9,10].includes(index)?'triangle':'sine');
     note(n+(index===1||index===7?19:12),.011,rate*1.6)
   }
   if(beat%4===0&&index!==menuTheme)note(35,.033,.19);
   beat++;musicAt+=rate
 }
}
