// Anonymous fighter statistics. Each browser reports its own player, once per finished match: fighter,
// rival, result, length and how often each control was used. Never a name, account, room or date.
// The same switch also turns off the match records in matchlog.js. They came later and may name a player, so everybody
// reads the new notice once. Who had said no before stays switched off.
const statsKey='dusk.statistics.v2';
let statsChoice='',tally=null;
try{statsChoice=localStorage.getItem(statsKey)||(localStorage.getItem('dusk.statistics.v1')==='off'?'off':'')}catch{}
function chooseStats(on){
 statsChoice=on?'on':'off';
 try{localStorage.setItem(statsKey,statsChoice)}catch{}
}
const statsSwitch=()=>'<label class="statsSwitch"><input type="checkbox" class="countMe"'+(statsChoice==='off'?'':' checked')+'> Count my matches</label>';
document.addEventListener('change',e=>{if(e.target.matches('.countMe'))chooseStats(e.target.checked)});
document.getElementById('touch').addEventListener('pointerdown',e=>{if(tally&&e.pointerType!=='mouse')tally.touch=true});

function openTally(){tally={touch:false,counts:{}}}
function addToTally(name){if(tally&&name)tally.counts[name]=(tally.counts[name]||0)+1}
// Count what the player presses, not what the fighter manages to do. The engine counts skills.
function countPress(id){
 const p=state.players[me];
 if(state.stage!=='fight'||p.hp<=0||id==='breaker'&&!p.hitStun)return;
 addToTally({atk:'strike',guard:'guard',dash:'dodge',jump:'jump',breaker:'breaker'}[id])
}
// Every player receives the same combat events, so hosts and guests count alike.
function countEvent(f){
 if(f.type==='hit'){if(f.source===me)addToTally('arrows');return}
 if(f.i!==me)return;
 if(f.type==='trace'){if(['hit','heavy'].includes(f.outcome))addToTally('cuts');return}
 if(f.type==='loose'){if('charge' in f)addToTally(f.charge===1?'full':'quick');return}
 addToTally({block:'blocks',parry:'parries',perfect:'perfect',breaker:'escapes'}[f.type])
}
// Returns the notice for the first result screen. Nothing is sent before a player has seen it.
function countMatch(won){
 const t=tally,p=state.players[me];tally=null;
 // A fighter against itself says nothing about balance.
 if(!t||!canSync()||statsChoice==='off'||!teamMatch&&picks[0]===picks[1])return '';
 if(!statsChoice){
   chooseStats(true);
   return '<div class="statsNotice"><div><strong>Match records</strong>'+statsSwitch()+'</div><p>Dusk Duel is still being developed. To find errors, it records every match you play: fighters, health, hits, controls and connection, with your player name if you are signed in. Solo and private matches count too. Only the developers see the records, for up to 30 days.</p></div>'
 }
 p.uses.forEach((n,i)=>{if(n)t.counts['skill'+(i+1)]=n});
 for(const k in t.counts)t.counts[k]=Math.min(5000,t.counts[k]);
 const report={op:'played',release:gameVersion,fighter:picks[me],rival:teamMatch?null:picks[1-me],mode:format,
   person:!!link||!!teamMatch&&teamMatch.humans.some(i=>(i>>1)!==(me>>1)),
   upgraded:!!(teamMatch?teamMatch.upgraded:!link||upgraded),won,touch:t.touch,
   seconds:clamp(Math.round(state.t),1,3600),counts:t.counts};
 askStats(report).catch(()=>{});
 return ''
}
async function askStats(body){
 const r=await fetch('/duel?matches=1',{method:'POST',credentials:'omit',cache:'no-store',keepalive:true,
   headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!r.ok)throw Error('unavailable');
 return r.json()
}

// Live stats · every fighter's record. Loaded with the tab and on refresh, not every five seconds.
async function fighterStats(visit,again=false){
 if(!canSync()||visit.fighters&&!again)return;
 visit.fighters=true;
 const data=await askStats({op:'totals'}).catch(()=>null);
 if(visit!==directoryVisit)return;
 if(data)drawFighterStats(data.releases);
 else $('fighterTotals').innerHTML='<div class="lobbyFootnote">Fighter statistics are unavailable right now.</div>'
}
const statsGroups={duel:'Duels between people',team:'Team Duel between people',gear:'People with full upgrades',cpu:'Against the computer'};
const enoughMatches=20;
// Sum the stored rows into the groups above. Leave out fighters whose numbers still say little.
function groupFighterStats(rows){
 const groups={};
 for(const [key,row] of Object.entries(rows)){
   const [hero,mode,rival,rules]=key.split('-');
   if(!roster[hero])continue;
   const group=rival==='computer'?'cpu':rules==='upgraded'?'gear':mode==='team'?'team':'duel';
   const sum=(groups[group]??={})[hero]??={hero:Number(hero),rivals:roster.map(()=>[0,0])};
   for(const k in row)if(k!=='rivals')sum[k]=(sum[k]||0)+row[k];
   row.rivals.slice(0,roster.length).forEach(([played,won],i)=>{sum.rivals[i][0]+=played;sum.rivals[i][1]+=won})
 }
 for(const group in groups){
   groups[group]=Object.values(groups[group]).filter(s=>s.matches>=enoughMatches).sort((a,b)=>b.wins/b.matches-a.wins/a.matches);
   if(!groups[group].length)delete groups[group]
 }
 return groups
}
function drawFighterStats(releases,release,group){
 const known=Object.keys(releases).filter(v=>/^v[\d.]+$/.test(v)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
   .map(v=>[v,groupFighterStats(releases[v])]).filter(([,groups])=>Object.keys(groups).length);
 const [version,groups]=known.find(([v])=>v===release)||known[0]||['',{}];
 const kinds=Object.keys(statsGroups).filter(k=>groups[k]);
 if(!groups[group])group=kinds[0];
 const rows=groups[group]||[];
 const menu=(id,name,list,value)=>'<select id="'+id+'" aria-label="'+name+'">'+list.map(([v,text])=>'<option value="'+v+'"'+(v===value?' selected':'')+'>'+text+'</option>').join('')+'</select>';
 const percent=(part,all)=>Math.round(100*part/all)+'%';
 const box=$('fighterTotals');
 box.innerHTML='<div class="dailyHeading"><strong>Fighters</strong>'+(rows.length?'<span>Played</span><span>Won</span>':'')+'</div>'+
   (rows.length?'<div class="statsMenus">'+menu('statsKind','Matches to show',kinds.map(k=>[k,statsGroups[k]]),group)+
     (known.length>1?menu('statsRelease','Game version',known.map(([v])=>[v,v]),version):'')+'</div>':'')+
   rows.map(s=>{
     const hero=s.hero;
     const each=k=>{const n=s[k]/s.matches;return n<10?n.toFixed(1):Math.round(n)};
     const facts=[...[['Strike','strike'],['Sword hits','cuts'],['Quick shots','quick'],['Full draws','full'],['Arrow hits','arrows'],['Guard','guard'],
       ['Blocks','blocks'],['Parries','parries'],['Dodge','dodge'],['Perfect dodges','perfect'],['Jump','jump'],['Breaker tries','breaker'],['Combos broken','escapes'],
       ...roster[hero].skills.map((skill,i)=>[skill.name,'skill'+(i+1)]),['Seconds','seconds']].map(([name,key])=>[name,each(key)]),['Touchscreen',percent(s.touch,s.matches)]];
     const rivals=s.rivals.flatMap(([played,won],i)=>played>=enoughMatches?[roster[i].name+' '+percent(won,played)]:[]);
     return '<details><summary class="dailyRow"><b style="color:'+tones[hero]+'">'+roster[hero].name+'</b><span>'+s.matches+'</span>'+
       '<span><i style="--fill:'+100*s.wins/s.matches+'%"></i>'+percent(s.wins,s.matches)+'</span></summary>'+
       '<div class="lobbyFootnote">Average per match</div><dl>'+facts.map(([name,value])=>'<div><dt>'+name+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'+
       (rivals.length?'<div class="lobbyFootnote">Won against '+rivals.join(', ')+'</div>':'')+'</details>'
   }).join('')+
   '<div class="lobbyFootnote">'+(rows.length?'Tap a fighter for details. With 100 matches, luck alone can move a win rate by 10 points. ':'')+
   'A fighter appears after '+enoughMatches+' finished matches. Solo and private matches count too. These totals hold no names or accounts.</div>'+statsSwitch();
 for(const id of ['statsKind','statsRelease'])if($(id))$(id).onchange=()=>{
   drawFighterStats(releases,$('statsRelease')?.value,$('statsKind').value);$(id)?.focus({preventScroll:true})
 }
}
