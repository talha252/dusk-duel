'use strict';
// A signed-in player keeps their progress through lost requests, lost answers and a closed tab.
const assert=require('node:assert/strict');
const source=['engine','arms','moves','goods','showcase','progress','market','cloud'].map(file=>
  require('../tools/source.cjs')(file+'.js')).join('\n;');
const copy=value=>JSON.parse(JSON.stringify(value));
const settle=async()=>{for(let i=0;i<20;i++)await new Promise(setImmediate)};
let server,disk;

// Each call opens the game again in the same browser.
async function tab(){
  const nodes={},timers=new Map();
  let id=0;
  const page={
    setTimeout:(run,ms)=>{timers.set(++id,{run,ms});return id},
    clearTimeout:key=>timers.delete(key),
    localStorage:{getItem:key=>disk[key]??null,setItem:(key,value)=>{disk[key]=value},removeItem:key=>{delete disk[key]}},
    $:key=>['authForm','accountDetail','careerView','careerAccount'].includes(key)?null:
      nodes[key]??={textContent:'',classList:{toggle(){}}},
    async fetch(_,{body}){
      const {op,revision,data}=JSON.parse(body);
      if(server.down)throw TypeError('offline');
      let status=200,reply={name:'Duelist',revision:server.revision,data:server.data};
      if(op==='save'){
        if(server.expired)status=401;
        else if(revision!==server.revision)status=409;
        else{server.data=server.correct?.(data)||data;reply={revision:++server.revision,...server.correct&&{data:server.data}}}
      }
      reply=copy(reply);
      if(server.loseAnswer){server.loseAnswer=false;throw TypeError('answer lost')}
      return {ok:status===200,status,json:async()=>reply}
    }
  };
  const game=Function(...Object.keys(page),'window','location',source+`
   const preference=0,mode='home',world=null,drillList=[],completedDrills=new Set(),lessonRecord='dusk.tutorial.done.v1';
   const label=(el,text)=>el.textContent=text,toast=()=>{};
   return {win:()=>earnCareer(0,true,[0,0,0]),wins:()=>readCareer().fighters[0].wins,buy:id=>{buy(id);wear(0,ware[id].slot,id);saveCareer()},wearing:()=>myLook(0),coins,xp:earnedXP,status:accountStatus,ready:bootCareer()}
  `)(...Object.values(page),{addEventListener(){}},{protocol:'https:'});
  await game.ready;await settle();
  return {...game,win:async()=>{game.win();await settle()},
    // Only the retry waits exactly 15 seconds. Requests time out after 12.
    retry:async()=>{const next=[...timers.values()].find(t=>t.ms===15000);assert.ok(next,'No retry is waiting');next.run();await settle()},
    waiting:()=>[...timers.values()].some(t=>t.ms===15000)}
}
const saved=()=>server.data.career.fighters[0].wins;
const pending=()=>Object.keys(disk).filter(key=>key.startsWith('dusk.pending'));
function reset(){
  disk={};
  server={revision:1,data:{career:null,lessons:[],best:0}}
}

(async()=>{
  reset();
  let game=await tab();
  await game.win();
  assert.equal(saved(),1);
  server.down=true;await game.win();
  assert.equal(game.status(),'Duelist · Saving…');
  server.down=false;await game.retry();
  assert.equal(saved(),2,'A lost request is sent again');
  server.down=true;await game.win();
  server.down=false;await game.win();
  assert.equal(saved(),4,'The next match does not wait for the timer');
  assert.equal(game.status(),'Duelist · Synced');
  assert.deepEqual(pending(),[]);
  assert.equal(game.waiting(),false);
  console.log('PASS failed saves retry by themselves');

  server.down=true;await game.win();await game.win();
  server.down=false;game=await tab();
  assert.equal(game.wins(),6);assert.equal(saved(),6,'A closed tab loses nothing');
  assert.deepEqual(pending(),[]);
  console.log('PASS progress survives a tab that closed while offline');

  server.loseAnswer=true;await game.win();
  assert.equal(saved(),7);
  await game.win();
  assert.equal(saved(),8,'Our own earlier save is not another device');
  assert.equal(game.status(),'Duelist · Synced');
  server.loseAnswer=true;await game.win();game=await tab();
  assert.equal(saved(),9);assert.equal(game.status(),'Duelist · Synced');
  console.log('PASS a lost answer is not reported as a conflict');

  assert.equal('looks' in server.data,false,'Nothing bought, nothing new in the save');
  const purse=game.coins();server.down=true;game.buy('kasa');await settle();
  server.down=false;game=await tab();
  assert.deepEqual([game.wearing(),server.data.looks.owned,purse-game.coins()],[{hat:'kasa'},['kasa'],100]);
  console.log('PASS a hat bought while offline is still there, and paid for once');

  // The account decides. A page that claims more, or bought something without the coins, shows what the server says.
  const before=copy(server.data);server.correct=()=>before;
  const xp=game.xp();game.buy('gi');await game.win();
  assert.deepEqual([game.xp(),game.wearing(),server.data.looks.owned,game.status()],[xp,{hat:'kasa'},['kasa'],'Duelist · Synced']);
  assert.deepEqual(pending(),[]);server.correct=null;
  console.log('PASS the page takes over what the server counted');

  const other=copy(server.data);other.career.fighters[1].wins=other.career.fighters[1].matches=1;
  server.data=other;server.revision++;
  await game.win();
  assert.equal(game.status(),'Duelist · Check save');
  assert.equal(game.waiting(),false);
  await game.win();game=await tab();
  assert.equal(game.status(),'Duelist · Check save','A reload still asks');
  assert.equal(game.wins(),11);
  assert.deepEqual(server.data,other,'Another device is never overwritten without asking');
  console.log('PASS a save from another device still asks the player');

  reset();game=await tab();
  server.expired=true;await game.win();
  assert.equal(game.status(),'Duelist · Check save');
  assert.equal(game.waiting(),false);
  assert.equal(pending().length,1);
  console.log('PASS an ended session keeps the progress until the player signs in')
})().catch(error=>{console.error(error);process.exitCode=1});
