// Match records, for finding errors while the game is in development. Each browser reports what its own player
// was shown: health, hits, waits for the other browser and errors. The host's browser adds the exact moves and the controls.
let record=null,waitingRecords=[],sendingRecords=false;
// Records stay in the browser until the server has them, also when the page closes. Two tabs may send one twice, which the server ignores.
const recordsKey='dusk.records';
try{const kept=JSON.parse(localStorage.getItem(recordsKey));if(Array.isArray(kept))waitingRecords=kept}catch{}
function keepRecords(){
 // Browsers allow about 5 MB. The controls are most of it, and a match is worth keeping without them.
 for(const list of [waitingRecords,waitingRecords.map(r=>({...r,replay:null})),[]])try{
   if(list.length)localStorage.setItem(recordsKey,JSON.stringify(list));else localStorage.removeItem(recordsKey);
   return
 }catch{}
}
const mostRecordRows=600,quietAfter=400,longestRecord=590000;
const tidyTime=t=>Math.round(t*100)/100;
const healthNow=()=>state.players.map(p=>p.hp);
const recordId=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(n=>n.toString(16).padStart(2,'0')).join('');
function addRow(list,row){if(record&&record.data[list].length<mostRecordRows)record.data[list].push(row)}

// Lessons, training and replays are no matches.
function openRecord(builds){
 sendRecords();
 if(coach||trainingRun||replayRun||!canSync())return;
 const online=!!(link||teamMatch?.send),host=online&&!!(link||teamMatch).host,deciding=!online||!!(teamMatch?host&&!teamMatch.judged:decides(link));
 // Both browsers of an online match note the same number, which the host passes on with the fight.
 if(deciding)state.match=recordId();
 record={online,deciding,round:0,quiet:null,frames:0,data:{id:recordId(),match:'',release:gameVersion,mode:format,venue:currentVenue(),
   role:online?(host?'host':'guest'):'solo',ranked,upgraded:!!(teamMatch?teamMatch.upgraded:!link||upgraded),
   seat:me,heroes:[...picks],builds:builds.map(b=>b||null),wave:solo?solo.wins+1:0,
   score:[0,0],result:'open',ended:'',seconds:0,rounds:[],hits:[],waits:[],slow:[],errors:[]}}
}
// The browser that decides the hits knows every move by name. Pass this to createDuel() with the replay's recorder.
const watchFightFor=film=>({
 moves:(inputs,t)=>film?.moves(inputs,t),
 damage(target,move,amount,t){if(record?.deciding)addRow('hits',[state.round,tidyTime(t),target,move||'',amount,state.players[target].hp])}
});
// A guest only sees events. A cut finds its move in the trace of the same moment.
function recordEvent(f){
 if(!record||record.deciding||!f.amount||!['cut','hit','burn','paid'].includes(f.type))return;
 const blow=f.type==='cut'&&state.fx.find(q=>q.type==='trace'&&q.at===f.at&&q.i!==f.i&&['hit','heavy'].includes(q.outcome));
 addRow('hits',[state.round,tidyTime(f.at),f.i,blow?blow.move:f.type,f.amount,state.players[f.i].hp])
}
// Runs with every picture, before anything else can skip it.
function recordFrame(now){
 if(!record)return;
 const r=record,d=r.data,took=now-lastFrame;
 if(!d.match&&/^[0-9a-f]{20}$/.test(state.match))d.match=state.match;
 if(state.stage==='fight'&&r.round!==state.round){r.round=state.round;d.rounds.push([state.round,tidyTime(state.t),healthNow(),null,-1])}
 const last=d.rounds.at(-1);
 if(last&&!last[3]&&['result','over'].includes(state.stage)){last[3]=healthNow();last[4]=state.winner}
 r.frames++;
 if(localPause||peerPause){r.quiet=null;return}
 if(!recovering&&state.stage==='fight'&&took>250)addRow('slow',[state.round,tidyTime(state.t),Math.round(took)]);
 if(!r.online)return;
 // The other browser fell silent. Keep what this screen showed before and after.
 const quiet=now-lastIn;
 if(quiet>quietAfter){r.quiet??={round:state.round,t:state.t,hp:healthNow()};r.quiet.ms=Math.round(quiet)}
 else if(r.quiet){addRow('waits',[r.quiet.round,tidyTime(r.quiet.t),r.quiet.ms,r.quiet.hp,healthNow()]);r.quiet=null}
}
function noteError(text){if(record&&record.data.errors.length<10)record.data.errors.push(String(text).slice(0,300))}
window.addEventListener('error',e=>noteError((e.message||'Error')+' · line '+(e.lineno||0)));
window.addEventListener('unhandledrejection',e=>noteError(e.reason?.message||e.reason||'Rejected promise'));

function recordNow(ended){
 const {data,quiet,frames}=record,side=teamMatch?me>>1:me;
 // A match is decided while the winner still celebrates. A player may leave or start again from there.
 const decided=state.stage==='over'||state.stage==='result'&&(!!solo||Math.max(...state.score)>1);
 return {...data,ended,score:[...state.score],seconds:Math.round(state.t),frames,
   waits:quiet?[...data.waits,[quiet.round,tidyTime(quiet.t),quiet.ms,quiet.hp,healthNow()]]:data.waits,
   result:decided?(state.winner===-1?'draw':state.winner===side?'won':'lost'):'open',
   // Replays know two fighters, and the test tools can play them.
   replay:recorder&&!teamMatch?recorder.save(state):null}
}
// Call this before anything replaces the state or the recorder of the match.
function closeRecord(ended){
 if(!record)return;
 const done=recordNow(ended);record=null;
 if(statsChoice==='off')return;
 waitingRecords.push(done);if(waitingRecords.length>20)waitingRecords.shift();
 keepRecords();sendRecords()
}
// Nothing leaves before the player has read the notice, and nothing at all if they said no.
async function sendRecords(){
 if(statsChoice==='off'){waitingRecords=[];keepRecords();return}
 if(!statsChoice||sendingRecords||!canSync())return;
 sendingRecords=true;
 const tried=new Set();
 for(let one;statsChoice==='on'&&(one=waitingRecords.find(r=>!tried.has(r)));){
   tried.add(one);
   if(await sendRecord(one)){waitingRecords=waitingRecords.filter(r=>r!==one);keepRecords()}
 }
 sendingRecords=false
}
// The address of the account, because proxies take the cookie off every other request.
async function sendRecord(one,leaving=false){
 let body=JSON.stringify(one);
 // A closing page may send 64 KB at most.
 if(one.replay&&body.length>(leaving?60000:longestRecord))body=JSON.stringify({...one,replay:null});
 try{
   const r=await fetch('/duel?profile=1&record=1',{method:'POST',credentials:'same-origin',cache:'no-store',keepalive:body.length<=60000,
     signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body});
   // A record that the server cannot read still says that there was a match.
   if([400,413].includes(r.status)&&!one.errors.includes(refusedRecord))
     return sendRecord({...one,rounds:[],hits:[],waits:[],slow:[],builds:[],errors:[refusedRecord],replay:null},leaving);
   await r.text(); // Chrome cancels an answer that nobody reads.
   return r.status<500&&r.status!==429
 }catch{return false}
}
const refusedRecord='The server refused the full record';
// A phone may close the page without another word, so send what there is. The finished record replaces it.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&statsChoice==='on'&&record)sendRecord(recordNow('hidden'),true);
 sendRecords()
});
addEventListener('online',sendRecords);
setTimeout(sendRecords); // What the last visit could not send.
