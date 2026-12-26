// Every sound but the music, which is in soundscape.js.
function initSound(){
 try{
   if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let b=noiseBuf.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
   if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
// One row per tone: pitch, pitch at its end, seconds, loudness, delay and wave. First the hit of each weapon, then the celebrations.
const tunes={
 steelHit:[[165,42,.3,.3],[4200,420,.3,.44,0,'noise'],[2350,2310,.34,.035]],
 iceHit:[[150,45,.26,.2],[6200,1900,.22,.3,0,'noise'],[2093,2070,.34,.05],[2794,2760,.32,.045,.03],[3520,3480,.4,.035,.07]],
 hookHit:[[180,60,.2,.2],[3600,900,.1,.4,0,'noise'],[4400,1200,.12,.36,.07,'noise'],[1250,620,.16,.05,.02,'triangle']],
 bellHit:[[170,60,.18,.16],[5200,2600,.12,.3,0,'noise'],[1568,1562,.7,.075],[3136,3120,.5,.035],[4700,4680,.3,.02]],
 bassHit:[[96,30,.5,.5],[190,60,.2,.22,0,'triangle'],[1800,240,.16,.3,0,'noise']],
 windHit:[[800,3800,.2,.3,0,'noise'],[3800,500,.26,.26,.08,'noise'],[240,90,.2,.18]],
 woodHit:[[260,84,.16,.3,0,'triangle'],[120,50,.22,.28],[1500,260,.2,.4,0,'noise'],[2600,1200,.06,.2,.09,'noise']],
 waterHit:[[330,92,.22,.22],[2800,260,.42,.4,0,'noise'],[900,1500,.09,.05,.1],[1100,1900,.08,.04,.17]],
 bonkHit:[[620,170,.2,.34],[930,300,.12,.16,0,'triangle'],[1500,1480,.26,.03,.02],[900,300,.08,.24,0,'noise']],
 chordHit:[[110,104,.55,.1,0,'sawtooth'],[165,160,.5,.07,0,'sawtooth'],[220,214,.5,.06,0,'sawtooth'],[330,322,.42,.04,.01,'sawtooth'],[3000,500,.16,.28,0,'noise']],
 fireHit:[[140,44,.3,.24],[500,2600,.28,.42,0,'noise'],[2400,300,.42,.32,.06,'noise'],[90,40,.4,.2,0,'sawtooth']],
 stormHit:[[120,40,.26,.26],[7000,900,.14,.5,0,'noise'],[90,58,.42,.12,0,'sawtooth'],[3400,300,.3,.24,.07,'noise'],[1800,120,.1,.1,.03,'square']],
 soulHit:[[130,48,.34,.24],[420,196,.6,.09,0,'triangle'],[448,205,.62,.07,.02,'triangle'],[900,2400,.5,.2,0,'noise']],
 ironHit:[[92,34,.42,.46],[310,96,.18,.26,0,'triangle'],[1240,1228,.55,.05],[1870,1850,.4,.035],[2200,300,.2,.42,0,'noise']],
 fanfare:[[392,392,.22,.1,0,'triangle'],[523,523,.22,.1,.13,'triangle'],[659,659,.22,.1,.26,'triangle'],[784,784,.75,.12,.39,'triangle'],[1047,1047,.75,.05,.39],[196,196,.8,.12,.39],[6000,3000,.7,.07,.39,'noise']],
 click:[[3200,1500,.05,.4,0,'noise'],[240,120,.09,.3,0,'triangle'],[1760,1740,.9,.03,.02]],
 beat:[[130,44,.2,.45],[2600,900,.05,.16,0,'noise']],
 tick:[[880,880,.1,.09,0,'triangle'],[1319,1319,.2,.09,.08,'triangle']],
 knock:[[420,150,.1,.4,0,'triangle'],[900,300,.06,.2,0,'noise']],
 yawn:[[210,330,.5,.07,0,'triangle'],[330,150,.7,.07,.5,'triangle']],
 gong:[[98,96,2.6,.24],[147,145,2.1,.12],[233,230,1.7,.07],[311,306,1.2,.04],[466,460,.8,.025],[1400,300,.12,.16,0,'noise']],
 roar:[[150,62,1.2,.16,0,'sawtooth'],[158,58,1.25,.13,.01,'sawtooth'],[226,84,.95,.08,0,'square'],[900,260,1.2,.36,0,'noise'],[70,36,1.1,.3]],
 blast:[[74,26,1.1,.6],[1900,110,1,.75,0,'noise'],[420,60,.6,.4,.05,'noise'],[140,40,.5,.3,0,'triangle']],
 flare:[[420,2600,.55,.5,0,'noise'],[2600,400,.8,.32,.35,'noise'],[88,40,.8,.36]],
 thunder:[[8000,900,.12,.7,0,'noise'],[1700,90,1.4,.6,.03,'noise'],[64,28,1.5,.5,.04],[240,60,.9,.3,.2,'noise']],
 clap:[[1700,900,.1,.6,0,'noise'],[1500,800,.09,.3,.012,'noise']],
 riff:[0,3,5,7,10,12,10,7,12,15,17,19].map((n,i)=>[330*2**(n/12),330*2**(n/12),i===11?.7:.15,.055,i*.1,'sawtooth'])
};
function sound(type){
 if(muted||!ac)return;
 const play=(f,to,d,amp,when=0,wave='sine')=>{
   const start=ac.currentTime+when, g=ac.createGain();let s;
   if(wave==='noise'){
     s=ac.createBufferSource();s.buffer=noiseBuf;
     const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(f,start);filter.frequency.exponentialRampToValueAtTime(to,start+d);s.connect(filter).connect(g)
   }else{
     s=ac.createOscillator();s.type=wave;s.frequency.setValueAtTime(f,start);s.frequency.exponentialRampToValueAtTime(to,start+d);s.connect(g)
   }
   g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(amp,start+.009);g.gain.exponentialRampToValueAtTime(.0001,start+d);g.connect(ac.destination);s.start(start);s.stop(start+d+.03)
 };
 for(const tone of tunes[type]||[])play(...tone);
 if(type==='breaker'){
   play(195,45,.45,.23);play(170,3400,.44,.31,0,'noise');
   for(const f of [392,588,784])play(f,f*1.027,.6,.057,.05)
 }
 if(type==='perfect'){play(812,1220,.21,.075);play(1624,1624,.39,.058,.04)}
 if(type==='whiff')play(970,220,.31,.13,0,'noise');
 if(type==='crown')[523,659,784,1047].forEach((f,i)=>play(f,f,.5,.09,i*.07,'triangle'));
 if(type==='mark')for(const k of [0,.4,.8,1.05])play(1250,1180,.05,.12,k,'triangle');
 if(type==='deadline'){play(230,48,.5,.34);play(2400,300,.32,.3,0,'noise')}
 if(type==='bass'){play(74,27,1.1,.6);play(148,40,.4,.24,0,'triangle');play(620,90,.4,.34,0,'noise')}
 if(type==='undo'){play(260,1500,.26,.12,0,'triangle');play(300,2600,.3,.16,0,'noise')}
 if(type==='calm')for(const f of [262,393,524])play(f,f*.998,1.1,.05)
 if(type==='wave'){play(95,48,1,.3);play(420,1700,1,.36,0,'noise')}
 if(type==='splash'){play(2900,320,.6,.42,0,'noise');play(120,44,.4,.3)}
 if(type==='riptide'){play(1900,240,.55,.36,0,'noise');play(390,110,.5,.13,0,'triangle')}
 if(type==='flint')for(const k of [.16,.27,.38])play(4200,2600,.05,.24,k,'noise');
 if(type==='kindle'){play(300,1500,.7,.32,0,'noise');for(const k of [.1,.19,.33,.41])play(3100,1900,.05,.2,k,'noise')}
 if(type==='burn')play(2700,800,.24,.16,0,'noise');
 if(type==='warm')play(523,528,.34,.05);
 // Haluk snores, rings a bell when he was right and spills the sauce. Arda strums.
 if(type==='nap')for(const k of [0,.95])play(120,72,.62,.1,k,'triangle');
 if(type==='called'){play(1320,1320,.5,.07,0,'triangle');play(1980,1980,.35,.03,0)}
 if(type==='stuck'){play(420,90,.3,.26,0,'noise');play(140,60,.25,.2)}
 if(type==='encore')[330,415,494,659].forEach((f,k)=>play(f,f,.5,.06,k*.035,'triangle'));
 // Sanjar strikes a bargain, fiddles a quick horon in seven and starts over when the work is not good enough.
 if(type==='deal')for(const f of [196,294,392])play(f,f*.998,.7,.06,0,'triangle');
 if(type==='paid')for(const [k,f] of [1568,2093].entries())play(f,f,.22,.07,k*.06,'triangle');
 if(type==='horon')[587,659,587,494,587,494,440].forEach((f,k)=>play(f,f*1.01,.13,.035,k*.125,'sawtooth'));
 if(type==='stamp'){play(105,38,.28,.38);play(760,130,.14,.2,0,'noise')}
 if(type==='redo')for(const k of [0,.09])play(740,700,.06,.1,k,'triangle');
 if(type==='douse')play(5400,600,.55,.22,0,'noise');
 if(type==='hook'){play(900,2500,.2,.09,.05,'triangle');play(3300,1500,.22,.13,.05,'noise')}
 if(type==='whistle'){play(620,2600,.62,.07);play(1500,4200,.5,.16,0,'noise')}
 if(type==='firework'){play(130,34,.8,.4);play(1800,160,.6,.4,0,'noise');for(const k of [.16,.23,.29,.38,.46,.57])play(3800,2300,.06,.17,k,'noise')}
 // A foghorn.
 if(type==='afloat')for(const f of [98,123,147])play(f,f*.985,1.15,.13,.02,'triangle');
 if(type==='storm'){play(5200,800,.14,.3,0,'noise');play(620,60,1.2,.42,.04,'noise');play(110,30,1.2,.36,.04)}
 if(type==='counter')play(300,930,.28,.19,0,'noise');
 if(type==='solar')play(1110,220,.38,.19,0,'noise');
 if(type==='feint')play(1550,470,.13,.11,0,'noise');
 if(type==='frost'||type==='ice')for(const h of [1046,1567,2093,2637])play(h,h*1.018,.56,.045,.03);
 if(type==='phantom')play(3400,220,.24,.17,0,'noise');
 if(type==='smoke'||type==='rush')play(1800,150,.45,.34,0,'noise');
 if(type==='snare'||type==='reflect'){
   const f=type==='snare'?880:1175;
   play(f,f*.89,.43,.08);play(f*1.5,f*1.5,.61,.055,.04)
 }
 if(type==='tap'){play(465,335,.17,.08);play(932,918,.23,.042)}
 if(type==='swing'||type==='dash'||type==='jump')play(440,2400,.38,type==='jump'?.08:.26,0,'noise');
 if(type==='loose'){play(480,100,.19,.16,0,'triangle');play(4500,1400,.28,.25,0,'noise')}
 if(type==='draw')play(180,490,.74,.07,0,'triangle');
 if(type==='break'){play(520,55,.46,.17,0,'sawtooth');for(const k of [0,.06,.13])play(2600,700,.09,.3,k,'noise')}
 if(type==='countered')for(const [k,f] of [660,990].entries())play(f,f*1.01,.3,.085,k*.07,'triangle');
 if(type==='cut'||type==='hit'){play(165,42,.31,.32);play(4200,420,.3,.46,0,'noise')}
 if(type==='touch')play(3600,1400,.07,.2,0,'noise');
 if(type==='block'){play(280,126,.17,.16,0,'triangle');play(1030,335,.15,.14,0,'noise')}
 if(type==='parry')for(const h of [980,1460,2430,3740])play(h,h*.985,.51,.072);
 if(type==='heavy')play(119,32,.32,.23,0,'triangle');
 if(type==='round'||type==='fight'){
   play(104,45,1.1,.42);play(830,120,.56,.28,0,'noise');
   for(let f of [196,294,391,491])play(f,f*.994,1.65,.065,.03)
 }
}
// Two finishers bring their own voice. The struck fighter reports the arrow's burst. cast lists the fighter in each seat.
// A cut sounds like the weapon that made it, which is told by the trace of the same moment in fx.
function eventSound(f,cast,fx){
 const by=roster[cast[f.type==='ice'?(f.source??1-f.i):f.i]].finisher,
   blow=f.type==='cut'&&fx.find(q=>q.type==='trace'&&q.at===f.at&&q.i!==f.i&&['hit','heavy'].includes(q.outcome)),voice=blow&&world.model?.(cast[blow.i]).voice;
 sound({'Perfect Storm':{phantom:'storm'},'Signal Flare':{frost:'whistle',ice:'firework'}}[by]?.[f.type]||(voice?voice+'Hit':f.type));
 if(f.heavy)sound('heavy')
}
document.addEventListener('pointerdown',e=>{initSound();if(e.target.closest('button')&&!e.target.closest('#touch'))sound('tap')},true);
// A quiet theme while no fight is on. Browsers allow sound after the first tap, so the tap starts it.
document.addEventListener('pointerdown',()=>setInterval(()=>{if(['home','lobby'].includes(mode)&&!film&&!document.hidden)scoreMusic(menuTheme)},60),{once:true});
function toggleSound(){
 if(!muted)stopScore();
 muted=!muted;const title=muted?'Enable sound':'Mute sound';
 $('sound').innerHTML=icon(muted?'mute':'volume');$('sound').setAttribute('aria-label',title);$('sound').title=title;if(!muted){initSound();sound('tap')}
}
on('sound',toggleSound);
