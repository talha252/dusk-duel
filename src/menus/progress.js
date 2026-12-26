// Only counters and per-fighter choices are saved. Derive every bonus locally
// from the same tables used to show unlocks, even when loading a cloud profile.
const {readCareer,loadCareer,careerBuild,careerLevel,careerSummary,earnCareer,rewardView,earnedXP,openCareer}=(()=>{
 const maxCount=999999999,rankUses=[0,3,8,18,36];
 const rank=uses=>rankUses.filter(n=>uses>=n).length;
 const count=n=>Number.isSafeInteger(n)?Math.min(maxCount,Math.max(n,0)):0;
 const triple=(array,clean)=>[0,1,2].map(i=>clean(Array.isArray(array)?array[i]:0,i));
 const slots=['Weapon','Armor','Trinket'],stats=['Damage','Defense','Speed'];
 const symbols=['sword','guard','dash'];
 // Each row is one equipment slot. A pure item and two hybrids let a
 // player specialize without any combination exceeding the engine's 8% cap. Gear from the market comes on top, up to that cap.
 const inventory=[
   [{name:'Red Fang',level:2,stats:[4,0,0]},{name:'East Wind',level:6,stats:[3,0,2]},{name:'Iron Thorn',level:15,stats:[3,2,0]}],
   [{name:'Oak Guard',level:3,stats:[0,4,0]},{name:'Barbed Mail',level:8,stats:[2,3,0]},{name:'Silk Mantle',level:20,stats:[0,3,2]}],
   [{name:'Swift Coin',level:4,stats:[0,0,4]},{name:'Jade Seal',level:10,stats:[0,2,3]},{name:'Sun Shard',level:30,stats:[2,0,3]}]
 ];
 const rewards=inventory.flat().sort((a,b)=>a.level-b.level);
 function track(xp,need,step,cap){
   let level=1;
   while(level<cap&&xp>=need){xp-=need;level++;need+=step}
   return level===cap?{level,label:'Max',percent:100}:{level,label:xp+' / '+need+' XP',percent:100*xp/need}
 }
 const mastery=xp=>track(xp,60,20,30);
 const total=key=>fighters.reduce((n,f)=>n+f[key],0);
 const player=()=>track(total('xp'),120,15,100);
 const record=(wins,matches)=>wins+(wins===1?' win · ':' wins · ')+matches+(matches===1?' match':' matches');
 function cleanFighter(raw){
   const xp=count(raw?.xp),matches=count(raw?.matches),wins=Math.min(matches,count(raw?.wins));
   const uses=triple(raw?.uses,count),level=mastery(xp).level;
   const paths=triple(raw?.paths,(v,i)=>v===1&&rank(uses[i])>=3?1:0);
   const gear=triple(raw?.gear,(v,i)=>Number.isInteger(v)&&inventory[i][v-1]?.level<=level?v:0);
   return {xp,matches,wins,uses,paths,gear}
 }
 // Keep fighters from a newer version too, or an old tab would erase their progress.
 const cast=input=>Array.from({length:Math.max(roster.length,Math.min(input.length,99))},(_,i)=>cleanFighter(input[i]));
 let fighters=cast([]);
 const readCareer=()=>({v:1,fighters:fighters.map(cleanFighter)});
 function loadCareer(data){
   fighters=cast(data?.v===1&&Array.isArray(data.fighters)?data.fighters:[])
 }
 function careerBuild(hero){
   const f=fighters[hero]||cleanFighter(null);
   const worn=gearBonus(hero),[power,guard,speed]=stats.map((_,i)=>Math.min(8,f.gear.reduce((sum,item,slot)=>sum+(inventory[slot][item-1]?.stats[i]||0),worn[i])));
   return {power,guard,speed,skills:f.uses.map(rank),paths:[...f.paths]}
 }
 const careerLevel=hero=>mastery(fighters[hero].xp).level;
 function careerSummary(hero=preference){
   const {level,label}=mastery(fighters[hero].xp);
   return roster[hero].name+' · Lv '+level+' · '+label
 }
 const meter=(percent,start)=>`<span class="cMeter" aria-hidden="true"><i style="width:${percent}%${start==null?'':';--start:'+start+'%'}"></i></span>`;
 // The same progress display follows either a guest win or a verified server reply.
 function rewardView(hero){
   const f=fighters[hero];
   if(!f||!roster[hero])return null;
   const oldLevel=player().level,before=mastery(f.xp),previous=f.uses.map(rank);
   return gain=>describeGain(hero,gain,oldLevel,before,previous)
 }
 function earnCareer(hero,won,uses){
   const f=fighters[hero];
   if(!f)return '';
   const view=rewardView(hero),casts=triple(uses,n=>Math.min(count(n),99));
   const bonus=5*Math.min(6,casts.reduce((a,b)=>a+b,0)),gain=Math.min(maxCount-f.xp,60+(won?30:0)+bonus);
   f.matches=count(f.matches+1);if(won)f.wins=count(f.wins+1);
   f.xp+=gain;f.uses=f.uses.map((n,i)=>count(n+casts[i]));
   saveCareer();
   return view(gain)
 }
 function describeGain(hero,gain,oldLevel,before,previous){
   const f=fighters[hero],next=mastery(f.xp),advanced=next.level>before.level;
   const news=rewards.filter(r=>r.level>before.level&&r.level<=next.level).map(r=>r.name+' unlocked · Equip in Career');
   if(player().level>oldLevel)news.unshift('Player level '+player().level);
   f.uses.forEach((n,i)=>{
     const level=rank(n);
     if(level>previous[i]){
       const note=level===5?' · Awakened':previous[i]<3&&level>=3?' · Choose a path in Career':'';
       news.push(roster[hero].skills[i].name+' · Rank '+level+note)
     }
   });
   return `<div class="cResult" style="--tone:${tones[hero]}">
     <div><strong>+${gain} XP</strong><strong><span class="coin" aria-hidden="true"></span>+${gain}</strong><b>${roster[hero].name} · ${advanced?'Level up! ':''}Lv ${next.level}</b><span>${next.label}</span></div>
     ${meter(next.percent,advanced?0:before.percent)}
     ${news.map(line=>'<small>'+line+'</small>').join('')}
   </div>`
 }

 function skills(hero,build){
   const f=fighters[hero];
   return roster[hero].skills.map((skill,i)=>{
     const level=build.skills[i],awake=level===5,uses=f.uses[i],goal=rankUses[level],p={hero,build};
     const progress=awake?100:100*(uses-rankUses[level-1])/(goal-rankUses[level-1]);
     const paths=['Haste · −12% cooldown','Focus · −3 stamina'].map((label,path)=>
       `<button id="cPath${i}-${path}" data-slot="${i}" data-choice="${path}" aria-pressed="${f.paths[i]===path}" aria-label="${skill.name}, ${label}">${label}</button>`).join('');
     return `<section class="cSkill${awake?' cAwake':''}">
       <span class="cGlyph">${mark(skill.id)}<small>${keys[i]}</small></span>
       <div class="cDetail">
         <div class="cPair"><strong>${skill.name}</strong><b>Rank ${level}${awake?' · Awakened':''}</b></div>
         <div class="cPair"><span>${skillCost(p,i)} stamina · ${+skillCooldown(p,i).toFixed(2)}s cooldown</span><span>${awake?uses:uses+' / '+goal} uses</span></div>
         ${meter(progress)}
         ${level>=3?'<div class="cPaths">'+paths+'</div>':''}
       </div>
     </section>`
   }).join('')+`<div class="cTip">Cast skills to rank up. Each rank saves 1 stamina. Choose Haste or Focus at rank 3. Rank 5 adds an aura and cuts cooldown by 10%.</div>`
 }
 function equipment(hero,build){
   const f=fighters[hero];
   const bonuses=[build.power,build.guard,build.speed];
   return `<div class="cKit">${inventory.map((items,slot)=>`
     <section>
       <div class="cSlot">${icon(symbols[slot])}${slots[slot]}</div>
       ${items.map(({name,level,stats:values},index)=>{
         const selected=f.gear[slot]===index+1,locked=level>mastery(f.xp).level;
         const bonuses=values.map((v,i)=>v?'+'+v+'% '+stats[i].toLowerCase():'').filter(Boolean).join(' · ');
         return `<button id="cItem${slot}-${index}" data-slot="${slot}" data-choice="${index+1}" aria-pressed="${selected}" ${locked?'disabled':''}>
           <strong>${name}</strong><span>${bonuses}</span><b>${locked?'Unlock at Lv '+level:selected?'Equipped':'Equip'}</b>
         </button>`
       }).join('')}
     </section>`).join('')}</div>
     <div class="cStats">${stats.map((stat,i)=>`<span>${stat} <b>+${bonuses[i]}%</b></span>`).join('')}</div>
     <div class="cTip">Equip one item per slot. Select an equipped item to remove it. Defense reduces damage taken. Gear from the market is counted too, up to 8% each.</div>`
 }
 function openCareer(){
   if(!ensureWorld())return;
   let hero=preference,gear=false;
   const account=player();
   const list=roster.map((fighter,i)=>{
     const {level}=mastery(fighters[i].xp);
     return `<button id="cFighter${i}" style="--tone:${tones[i]}" aria-label="${fighter.name}, level ${level}">
       ${faces[i]?'<img alt="" src="'+faces[i]+'">':''}<span>${fighter.name}<small>Lv ${level}</small></span>
     </button>`
   }).join('');
   modal('Career',`<button id="careerAccount"></button>
     <div id="cRecord">
       <b>Player level ${account.level}</b><span>${account.label}</span>
       ${meter(account.percent)}
       <span>All fighters · ${record(total('wins'),total('matches'))}</span>
     </div>
     <div id="careerView">
       <div id="cRoster">${list}</div>
       <div id="cProfile">
         <div id="cMastery"></div>
         <div id="cTabs"><button id="cSkills">Skills</button><button id="cGear">Equipment</button></div>
         <div id="cPage"></div>
         <div class="cRule">Upgrades apply in solo play and full-upgrade rooms. Balanced rooms still earn XP.</div>
       </div>
     </div>`);
   $('careerAccount').textContent=accountStatus();
   on('careerAccount',()=>openAccount(openCareer));
   function showPage(){
     $('cSkills').setAttribute('aria-pressed',!gear);
     $('cGear').setAttribute('aria-pressed',gear);
     const build=careerBuild(hero);
     $('cPage').innerHTML=gear?equipment(hero,build):skills(hero,build);
   }
   $('cPage').onclick=e=>{
     const button=e.target.closest('button[data-slot]');
     if(!button||button.disabled)return;
     const slot=+button.dataset.slot,choice=+button.dataset.choice,f=fighters[hero];
     if(gear)f.gear[slot]=f.gear[slot]===choice?0:choice;
     else f.paths[slot]=choice;
     saveCareer();showPage();
     $(button.id).focus({preventScroll:true})
   }
   function select(i){
     hero=i;
     roster.forEach((_,j)=>$('cFighter'+j).setAttribute('aria-pressed',j===hero));
     const f=fighters[i],{level,label,percent}=mastery(f.xp),reward=rewards.find(r=>r.level>level);
     $('cProfile').style.setProperty('--tone',tones[i]);
     $('cMastery').innerHTML=`<div class="cName">
         <span>${roster[i].name}</span><small>${record(f.wins,f.matches)}</small>
       </div>
       <div class="cPair"><b>Mastery ${level} / 30</b><span>${label}</span></div>
       ${meter(percent)}
       <div class="cNext">${reward?'Next item · '+reward.name+' at Lv '+reward.level:'All equipment unlocked'}</div>`;
     showPage()
   }
   roster.forEach((_,i)=>on('cFighter'+i,()=>select(i)));
   on('cSkills',()=>{gear=false;showPage()});
   on('cGear',()=>{gear=true;showPage()});
   select(hero)
 }
 return {readCareer,loadCareer,careerBuild,careerLevel,careerSummary,earnCareer,rewardView,earnedXP:()=>total('xp'),openCareer}
})();
