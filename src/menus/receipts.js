// Server tickets pin one set of rules, starting equipment and random choices for a solo game.
// The same generator runs in the browser and in a short-lived replay worker in deploy/solo.py.
function soloRandom(seed){
 let s=seed>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
const proofButtons=['bow','guard','guardTap','atk','jump','dash','breaker','swap'];
// Only the player's own input is submitted. Never take AI inputs, stats, starting HP or a score from a replay.
function verifySoloFight(ticket,proof){
 const {heroes,mode,build}=ticket,{ticks,rows}=proof;
 if(ticket.version!==networkVersion||!Number.isInteger(ticks)||ticks<1||ticks>60000||
    !Array.isArray(rows)||!rows.length||rows.length>ticks)return null;
 let last=0;
 for(const row of rows){
   if(!Array.isArray(row)||row.length!==8||!row.every(Number.isFinite))return null;
   const [n,keys,x,z,skill,hit,aim,target]=row;
   if(!Number.isInteger(n)||n<=last||n>ticks||!Number.isInteger(keys)||keys<0||keys>255||
      Math.max(Math.abs(x),Math.abs(z),Math.abs(aim))>1||![-1,0,1,2].includes(skill)||
      !Number.isSafeInteger(hit)||hit<0||![-1,0,1,2,3].includes(target))return null;
   last=n
 }
 if(rows[0][0]!==1)return null;
 const watch={random:soloRandom(ticket.seed)};
 let fight;
 if(mode==='tour'||mode==='survival'){
   // The ticket already names the current opponent. The run's wins determine the bot's reaction time.
   const run=soloFormat(mode,0,heroes[0],heroes[1]);run.rival=()=>heroes[1];run.wins=ticket.wins;
   if(ticket.health!==null)run.health=ticket.health;
   fight=run.begin(build,watch)
 }else fight=createDuel(heroes,[build],watch);
 const {g}=fight;
 let t=0,at=0,input=STILL();
 for(let step=0;step<70000&&g.stage!=='over';step++){
   if(g.stage==='fight'){
     if(++t>ticks)return null;
     if(rows[at]?.[0]===t){
       const [,keys,x,z,skill,hitToken,aim,target]=rows[at++];
       input={x,z,skill,hitToken,aim,aimAt:target<0?undefined:target};
       proofButtons.forEach((k,b)=>input[k]=!!(keys&(1<<b)))
     }
   }
   fight.tick([input])
 }
 if(g.stage!=='over'||g.winner<0||t!==ticks)return null;
 return {won:g.winner===0,uses:g.players[0].uses,carry:Math.min(roster[heroes[0]].life,g.players[0].hp+20)}
}
/* exported verifySoloFight */

// Per-result storage avoids two tabs overwriting one another's pending games.
const pendingReceipts=new Map(),receiptPrefix=name=>'dusk.award.v1.'+name+'.';
let receiptRetry,receiptSending=null,soloProof=null;
function restoreReceipts(){
 clearTimeout(receiptRetry);
 if(!playerAccount)return;
 const prefix=receiptPrefix(playerAccount.name);
 try{
   for(let i=0;i<localStorage.length;i++){
     const key=localStorage.key(i);
     if(!key?.startsWith(prefix))continue;
     const item=stored(key);
     if(item?.name===playerAccount.name&&key===prefix+item.id)pendingReceipts.set(key,item)
   }
 }catch{}
 flushReceipts()
}
function queueReceipt(item){
 const key=receiptPrefix(item.name)+item.id;
 pendingReceipts.set(key,item);
 try{localStorage.setItem(key,JSON.stringify(item))}
 catch{toast('Storage is full. Keep this tab open until the result syncs.')}
 return flushReceipts()
}
function updateAward(data){
 // Receipts can arrive during a preference conflict. Keep both local choices and the pending conflict intact.
 const local=readCareer();
 for(const [i,f] of data.career.fighters.entries()){
   if(!local.fighters[i])local.fighters[i]=f;
   else if(local.fighters[i].matches<=f.matches)Object.assign(local.fighters[i],{xp:f.xp,matches:f.matches,wins:f.wins,uses:f.uses})
 }
 loadCareer(local);
 if(Number.isInteger(data.best))bestRecord=Math.max(bestRecord,data.best);
 if(data.looks?.owned)looks.owned=[...new Set([...looks.owned,...data.looks.owned])];
 if(conflict&&conflict.data){
   const other=conflict.data.career.fighters;
   if(Number.isInteger(data.best))conflict.data.best=Math.max(data.best,conflict.data.best);
   if(data.looks?.owned){
     conflict.data.looks??={owned:[],worn:[]};
     conflict.data.looks.owned=[...new Set([...conflict.data.looks.owned,...data.looks.owned])]
   }
   data.career.fighters.forEach((f,i)=>{
     if(other[i]&&other[i].matches>f.matches)return;
     if(other[i])Object.assign(other[i],{xp:f.xp,matches:f.matches,wins:f.wins,uses:f.uses});
     else other[i]=f
   })
 }
 refreshCareer()
}
function reportReceipt(id,message){
 const box=$('receipt-'+id);
 if(box)label(box,message);else toast(message)
}
function flushReceipts(){
 if(!playerAccount||!canSync())return;
 if(receiptSending)return receiptSending;
 const account=playerAccount;
 if(![...pendingReceipts.values()].some(p=>p.name===account.name))return;
 clearTimeout(receiptRetry);
 receiptSending=(async()=>{
   for(const [key,item] of pendingReceipts){
     if(playerAccount!==account)break;
     if(item.name!==account.name)continue;
     try{
       const answer=await accountRequest('claim',item);
       if(answer.id!==item.id||!answer.data)throw Error('Waiting for the referee');
       if(playerAccount===account){
         const box=$('receipt-'+item.id),view=box&&rewardView(answer.hero);
         updateAward(answer.data);
         if(view&&Number.isSafeInteger(answer.xp))box.innerHTML=view(answer.xp);
         else reportReceipt(item.id,'+'+answer.xp+' XP · +'+answer.xp+' coins')
       }
     }catch(e){
       if(![400,410,413,422].includes(e.status)){
         if(e.status===401){
           cloudWarning='Session ended. Sign in again to collect your pending XP.';
           reportReceipt(item.id,cloudWarning);break
         }
         else if(e.status===409&&!item.proof&&Date.now()-item.at>300000){
           reportReceipt(item.id,'No result found. Check your account after reconnecting.')
         }else{
           const box=$('receipt-'+item.id);
           if(box)label(box,'XP pending · Retrying automatically');
           continue
         }
       }else reportReceipt(item.id,e.status===410?'Reward expired or rules changed.':'Could not verify this fight. No XP was added.')
     }
     pendingReceipts.delete(key);
     try{localStorage.removeItem(key)}catch{}
   }
 })().finally(()=>{
   receiptSending=null;
   if(playerAccount!==account)flushReceipts();
   else if(!cloudWarning?.startsWith('Session ended')&&[...pendingReceipts.values()].some(p=>p.name===account.name))receiptRetry=setTimeout(flushReceipts,5000);
   refreshCareer()
 });
 return receiptSending
}
// Request a ticket during the countdown. If offline, continue locally with a normal bot.
function openSoloProof(watch,builds=[]){
 soloProof=null;
 if(!playerAccount||quick?.practice||link||teamMatch?.send||coach||trainingRun||replayRun||rulesNote())return;
 const request={name:playerAccount.name,mode:format,heroes:[...picks],upgraded:!teamMatch||teamMatch.upgraded,
   previous:solo?.previousAward??null};
 const current=soloProof={rows:[],ticks:0,ticket:null,playing:false};
 const recordMoves=watch.moves;
 watch.random=()=>current.random?current.random():Math.random();
 watch.moves=(inputs,t)=>{
   recordMoves(inputs,t);current.playing=true;
   if(!current.ticket)return;
   const a=inputs[0],keys=proofButtons.reduce((n,k,bit)=>a[k]===true?n|1<<bit:n,0);
   const row=[keys,a.x||0,a.z||0,a.skill??-1,a.hitToken||0,a.aim||0,a.aimAt??-1],key=row.join();
   current.ticks++;
   if(current.last!==key){current.rows.push([current.ticks,...row]);current.last=key}
 };
 (async()=>{
   try{
     if(request.previous&&receiptSending)await receiptSending;
     const {ticket}=await accountRequest('solo',request);
     if(current!==soloProof||mode!=='match')return;
     if(!current.playing&&ticket?.version===networkVersion&&ticket.wins===(solo?.wins||0)){
       current.ticket=ticket;current.random=soloRandom(ticket.seed);
       Object.assign(state.players[0].build,cleanBuild(ticket.build));
       builds[0]=ticket.build;
       return
     }
   }catch{}
   if(current===soloProof&&mode==='match')toast('Practice only · Connect before starting to earn account XP.')
 })()
}
function matchReward(won){
 const online=link||teamMatch?.send;
 if(online&&!(link?.judged||teamMatch?.judged))return '<p class="sub">Practice · No XP</p>';
 if(!playerAccount)return earnCareer(picks[me],won,state.players[me].uses);
 const id=online?state.match:soloProof?.ticket?.id;
 if(!/^[0-9a-f]{20}$/.test(id)||online&&!state.verified)return '<p class="sub">Practice · No account XP</p>';
 const item={name:playerAccount.name,id,at:Date.now()};
 if(!online){
   item.proof={won,ticks:soloProof.ticks,rows:soloProof.rows};
   if(solo&&won)solo.previousAward=id
 }
 queueReceipt(item);
 return '<div class="sub" role="status" id="receipt-'+id+'">Checking reward…</div>'
}
