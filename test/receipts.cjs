// Exercise the browser's actual proof recorder and offline queue with fake storage and an isolated account.
'use strict';
const assert=require('node:assert/strict'),source=require('../tools/source.cjs');
const parts=['engine','modes','receipts'].map(name=>source(name+'.js')).join('\n;\n');
const version=Number(source('deploy/reconnect.py').match(/^VERSION = (\d+)/m)[1]);
const disk=new Map();
const store={get length(){return disk.size},key:i=>[...disk.keys()][i],getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v),removeItem:k=>disk.delete(k)};
function tab(ticket,send){
 const api=Function('networkVersion','ticket','localStorage','send',parts+`
 const playerAccount={name:'Ada'},mode='match',picks=ticket.heroes,format=ticket.mode,trainingRun=null,coach=null,quick=null,link=null,replayRun=null;
 const teamMatch=format==='team'?{upgraded:true}:null,solo=['tour','survival'].includes(format)?soloFormat(format,0,...picks):null;
 const recorder=null,me=0,rulesNote=()=>'',toast=()=>{},$=()=>null,refreshCareer=()=>{},canSync=()=>true;
 const stored=k=>JSON.parse(localStorage.getItem(k)),setTimeout=()=>1,clearTimeout=()=>{};
 const accountRequest=async(op,p)=>op==='solo'?{ticket}:send(p);
 const blank=()=>({xp:0,matches:0,wins:0,uses:[0,0,0],gear:[0,0,0],paths:[0,0,0]});
 let cloudWarning='',bestRecord=0,career={v:1,fighters:roster.map(blank)},conflict=null,looks={owned:[]};
 const readCareer=()=>career,loadCareer=v=>career=v;
 const watch={moves(){}};
 if(solo){solo.rival=()=>picks[1];solo.wins=ticket.wins;if(ticket.health!==null)solo.health=ticket.health}
 const sim=solo?solo.begin(ticket.build,watch):createDuel(picks,[ticket.build],watch),state=sim.g;
 return {async fight(){
   // Install the proof hook before a real game creates the bot.
   openSoloProof(watch);await Promise.resolve();
   const run=solo?solo.begin(ticket.build,watch):createDuel(picks,[ticket.build],watch),g=run.g;
   for(let t=0;t<50000&&g.stage!=='over';t++)run.tick([{...STILL(),z:1,atk:t%3===0}]);
   assertThat(g.stage==='over'&&g.winner>=0);
   const proof={ticks:soloProof.ticks,rows:soloProof.rows,won:g.winner===0};
   const actual=verifySoloFight(ticket,proof);
   assertThat(actual?.won===proof.won&&String(actual.uses)===String(g.players[0].uses));
   assertThat(!verifySoloFight(ticket,{...proof,ticks:proof.ticks-1}));
   assertThat(!verifySoloFight(ticket,{...proof,rows:[[1,0,100,0,-1,0,0,-1]]}));
   return proof
 },queue:queueReceipt,restore:async()=>{restoreReceipts();await receiptSending},xp:()=>career.fighters[0].xp,
   pending:()=>pendingReceipts.size,conflict:()=>{conflict={data:{career:structuredClone(career)}}},other:()=>conflict.data.career.fighters[0].xp};
 function assertThat(condition){if(!condition)throw Error('Client and verifier disagreed: '+ticket.mode)}
 `)(version,ticket,store,send);
 return api
}
async function run(){
 if(process.argv[2]==='simulate'){
   const ticket=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
   process.stdout.write(JSON.stringify(await tab(ticket).fight()));return
 }
 const sample={mode:'classic',version,heroes:[0,1],wins:0,health:null,seed:173,id:'a'.repeat(20),build:null};
 for(const mode of ['classic','tour','survival','team']){
   const ticket={...sample,mode,heroes:mode==='team'?[0,1,2,3]:[0,1]};
   await tab(ticket).fight();
   console.log('PASS same inputs and seeded bot give the same verified '+mode+' result')
 }
 const server=new Map();
 let down=true;
 const send=async item=>{
   server.set(item.id,90);
   if(down)throw Error('Answer lost');
   const n=server.size;
   return {id:item.id,xp:90,data:{career:{fighters:[{xp:n*90,wins:n,matches:n,uses:[0,0,0]}]}}}
 };
 const one=tab(sample,send),two=tab(sample,send);
 await Promise.all([one.queue({id:'a'.repeat(20),name:'Ada'}),two.queue({id:'b'.repeat(20),name:'Ada'})]);
 assert.equal(disk.size,2);
 down=false;
 const again=tab(sample,send);again.conflict();
 await again.restore();
 assert.equal(again.xp(),180);assert.equal(again.other(),180);assert.equal(again.pending(),0);
 assert.equal(server.size,2);assert.equal(disk.size,0);
 await again.queue({id:'a'.repeat(20),name:'Ada'});
 assert.equal(again.xp(),180);
 console.log('PASS two tabs, two lost replies, restart, both conflict choices and retries')
}
run().catch(error=>{console.error(error);process.exitCode=1});
