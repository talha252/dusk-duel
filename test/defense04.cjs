'use strict';
// Run with: python3 test/check04.py
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const WS = require('ws');

const origin = 'https://duel.021c3e6c.nip.io';
const endpoint = 'ws://127.0.0.1:18194/duel';
const html = fs.readFileSync(path.join(__dirname, '../work/v04/index.html'), 'utf8');
// Isolate the client from all artwork, CSS and the bundled Three.js script.
const body = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const clients = [];
const errors = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let now = 1000;

function client(name, url) {
  const consoleForTest = new VirtualConsole();
  consoleForTest.on('jsdomError', e => errors.push(e.detail || e));
  consoleForTest.on('error', e => errors.push(e));
  const dom = new JSDOM(body, {url, pretendToBeVisual: true, runScripts: 'outside-only',
    virtualConsole: consoleForTest});
  const w = dom.window;
  const sockets = new Set(), packets = [];
  const frames = new Map();
  let frameId = 0;
  w.requestAnimationFrame = f => { frames.set(++frameId, f); return frameId; };
  w.cancelAnimationFrame = id => frames.delete(id);
  w.performance.now = () => now;
  w.Element.prototype.animate = () => {
    const a = {};
    queueMicrotask(() => a.onfinish?.());
    return a;
  };
  w.Element.prototype.setPointerCapture = () => {};
  // Some versions of jsdom expose pointer properties only as expandos.
  // Bridge those events to the game's actual handler in that case only.
  for(const name of ['pointerdown','pointerup'])if(!('on'+name in w.HTMLElement.prototype))
    w.document.addEventListener(name,e=>e.target['on'+name]?.(e));
  delete w.RTCPeerConnection;
  delete w.webkitRTCPeerConnection;
  Object.assign(w, {TextEncoder, TextDecoder});
  Object.defineProperty(w, 'crypto', {value: require('node:crypto').webcrypto});
  w.WebSocket = class LocalSocket extends WS {
    send(data, ...rest) {
      const packet = JSON.parse(data);
      if (packet.k === 'ctrl' || packet.k === 'ready') packets.push(packet);
      return super.send(data,...rest);
    }
    constructor(url, protocols) {
      const target = new URL(url, w.location.href);
      assert.equal(target.protocol, 'wss:');
      assert.equal(target.host, w.location.host);
      assert.equal(target.pathname, '/duel');
      super(endpoint + target.search, protocols || [], {origin});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
    }
  };
  const el = id => w.document.getElementById(id);
  const c = {
    name, el, sockets, packets,
    get game() { return w.__testGame(); },
    click(id) {
      const b = el(id);
      assert.ok(b && !b.disabled && !b.closest('[hidden]'), name + ' cannot click #' + id);
      b.click();
    },
    key(type, code, repeat=false) {
      el('arena').dispatchEvent(new w.KeyboardEvent(type, {
        code, repeat, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true
      }));
    },
    pointer(type,code){
      const guard=code==='KeyL', b=w.document.querySelector('.touchkeys').children[guard?2:3];
      assert.ok(b && !b.disabled && !b.closest('[hidden]'),name+' cannot activate '+code);
      assert.match(b.textContent,guard?/Guard/:/Dodge/);
      const e=new w.MouseEvent(type,{bubbles:true,cancelable:true,detail:1});
      Object.defineProperties(e,{pointerId:{value:guard?31:32},pointerType:{value:'touch'}});
      b.dispatchEvent(e);
    },
    frame() {
      const current = [...frames.keys()];
      for (const id of current) {
        const cb = frames.get(id);
        frames.delete(id);
        cb?.(now);
      }
    },
    describe() {
      const {mode, state: s} = c.game;
      return [name, mode, s?.stage, s?.round, s?.score, s?.players.map(p => p.hp),
        ...['paneltitle','error','ending','rival'].map(id => el(id)?.textContent)].filter(Boolean).join(' / ');
    },
    close() {
      for (const socket of sockets) {
        socket.onclose=socket.onmessage=socket.onerror=null;
        socket.terminate();
      }
      w.close();
    }
  };
  clients.push(c);
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  assert.ok(script, 'Missing inline game script');
  w.eval(script.textContent + `
    // Use the real game loop and simulation. Observe inputs at the tick
    // boundary before the application clears the pending remote pulse.
    const __ticks=[], __events=[];
    const __newDuel=createDuel;
    createDuel=(...args)=>{
      const d=__newDuel(...args), tick=d.tick;
      d.tick=keys=>{
        const snap=()=>d.g.players.map(p=>({hp:p.hp,sp:p.sp,cd:p.breakCd,stun:p.hitStun,action:p.action}));
        const row={input:keys.map(k=>({...k})),before:snap()};
        tick(keys); row.after=snap(); __ticks.push(row);
      };
      return d;
    };
    world = { draw(){}, collision(e){__events.push({...e})}, place(){} };
    window.__testGame = () => ({mode, me, state, ticks:__ticks, events:__events, localPause, peerPause, localReady, peerReady});
  `);
  return c;
}

async function waitFor(desc, test, ms = 4000) {
  const start = Date.now();
  while (!test()) {
    if (errors.length) throw errors[0];
    if (Date.now() - start > ms) throw Error('Timed out waiting for ' + desc);
    await delay(5);
  }
}
// Advance both RAF queues on the same 30 Hz clock. Yield for real relay IO.
async function frame() {
  now += 1000 / 30;
  for (const c of clients) c.frame();
  // The real relay limits each socket to 150 messages per wall-clock second.
  await delay(13);
  if (errors.length) throw errors[0];
}
async function advance(desc, test, max = 160) {
  for (let i = 0; i < max; i++) {
    if (test()) return;
    await frame();
  }
  assert.ok(test(), 'Never reached ' + desc);
}
const both = predicate => clients.every(c => predicate(c.game, c));
const fighting = round => both(g => g.mode === 'match' && g.state.round === round && g.state.stage === 'fight');
async function ready(first, second) {
  first.click('ready');
  await waitFor('rival ready', () => second.game.peerReady);
  assert.notEqual(first.game.mode, 'match', 'One player started the duel alone');
  second.click('ready');
  await waitFor('match', () => both(g => g.mode === 'match'));
  assert.ok(both(g => g.state.stage === 'ready' && g.state.score.join() === '0,0'));
  await advance('fight countdown', () => fighting(1));
}
const tap = (client,key) => {client.key('keydown',key);client.key('keyup',key)};
const same = (seat, predicate) => both(g => predicate(g.state.players[seat]));
const idle = () => advance('action recovery',()=>both(g=>g.state.players.every(p=>p.action==='idle')),100);
function checkReset(){
  assert.ok(both(g=>g.state.players.map(p=>p.hero).join()==='0,2'));
  assert.ok(both(g=>g.state.players.map(p=>p.hp).join()==='110,95'));
  assert.ok(both(g=>g.state.players.every(p=>p.sp===100&&p.cool.join()==='0,0,0'&&p.skill===-1)));
}
const player=(c,i)=>c.game.state.players[i];
const events=(c,type,i)=>c.game.events.filter(f=>f.type===type&&f.i===i).length;
async function frames(n){ for(let i=0;i<n;++i)await frame(); }
async function nearby(){
  await idle();
  // Let the short follow-up window expire before starting a new chain.
  await advance('neutral stance',()=>both(g=>g.state.players.every(p=>!p.chainTime&&p.sp>=50)));
  const close=()=>both(g=>{
    const [a,b]=g.state.players;
    return Math.hypot(a.x-b.x,a.z-b.z)<2.1;
  });
  if(close())return;
  for(const c of clients)c.key('keydown','KeyW');
  await advance('melee range',close,80);
  for(const c of clients)c.key('keyup','KeyW');
  await frames(3);
}
async function incoming(i){
  const hp=player(clients[0],i).hp;
  tap(clients[1-i],'KeyJ');
  await advance('a real melee hit on seat '+i,()=>same(i,p=>p.hp<hp&&p.action==='stun'&&p.hitStun===true),18);
}
async function defenseReset(){
  // Guest snapshots arrive between frames. Let the HUD consume the fight transition.
  await frame();
  checkReset();
  for(const c of clients){
    const indicator=c.el('breaker');
    assert.ok(indicator && !indicator.closest('[hidden]'),'Breaker absent from match');
    assert.equal(indicator.querySelector('b').textContent,'Ready');
    assert.ok(!indicator.matches('button,a,[role=button]')&&!indicator.onclick&&!indicator.onpointerdown,
      'The breaker readout is informational only');
    assert.ok(c.game.state.players.every(p=>p.breakCd===0&&!p.hitStun),'defense did not reset');
  }
}
async function whiff(){
  const [host]=clients, before=events(host,'whiff',0);
  for(const step of [1,2,3]){
    tap(host,'KeyJ');
    await advance('distant swing '+step,()=>same(0,p=>p.combo===step&&p.phase>.3),30);
  }
  await advance('Solar Rift missed at long range',()=>same(0,p=>p.action==='recover'),35);
  assert.ok(same(0,p=>Math.abs(p.duration-.5)<1e-6&&!p.hitStun));
  const hp=player(host,1).hp;
  for(const key of ['KeyJ','KeyE'])tap(host,key);
  await frames(4);
  assert.ok(same(0,p=>p.action==='recover'&&p.breakCd===0),'whiff recovery cannot be broken');
  assert.ok(same(1,p=>p.hp===hp&&p.hp===95));
  await idle();
  assert.ok(clients.every(c=>events(c,'whiff',0)===before+1));
  console.log('PASS missed third strike, 500 ms recovery, no premature ability, both clients receive whiff');
}
// Deliberately span a display frame with the first input held. Simultaneous
// events in the same JS task alone would miss order-dependent failures.
async function chord(client,method,dodgeFirst,stagger=true){
  const keys=dodgeFirst?['ShiftLeft','KeyL']:['KeyL','ShiftLeft'];
  const press=(code,on)=>method==='touch'?
    client.pointer(on?'pointerdown':'pointerup',code):
    client.key(on?'keydown':'keyup',code);
  press(keys[0],true);
  if(stagger)await frame();
  press(keys[1],true);
  return ()=>{
    press(keys[1],false);press(keys[0],false);
  };
}
async function breakout(seat,method,dodgeFirst){
  const [host,guest]=clients, defender=clients[seat];
  await nearby();
  await advance('full stamina before escape',()=>same(seat,p=>p.sp===100));
  await incoming(seat);
  // HUD consumes snapshots on the following display frame.
  await frame();
  const start=host.game.ticks.length, packets=guest.packets.length;
  const before=events(host,'breaker',seat), indicator=defender.el('breaker');
  assert.ok(indicator.classList.contains('available'),'hit-stun HUD indication');
  assert.equal(indicator.querySelector('b').textContent,'Guard + Dodge');
  assert.match(defender.el('status').textContent,/Guard \+ Dodge/);
  const charged=indicator.textContent;
  if(method==='key'){
    tap(defender,'KeyB');
    await frames(2);
    assert.ok(same(seat,p=>p.hitStun&&!p.breakCd&&p.sp===100),'B alone must do nothing');
    assert.ok(host.game.ticks.slice(start).every(r=>!r.input[seat].breaker),'B sent a breakout request');
  }
  const release=await chord(defender,method,dodgeFirst);
  await advance(defender.name+' escapes stun',()=>same(seat,p=>p.action!=='stun'&&!p.hitStun&&p.breakCd>0),5);
  const immediately=player(host,seat).breakCd;
  for(let j=0;j<6;j++){
    if(method==='key'){
      defender.key('keydown','KeyL',true);
      defender.key('keydown','ShiftLeft',true);
    }
    await frame();
  }
  release();
  const pulses=host.game.ticks.slice(start).filter(row=>row.input[seat].breaker===true);
  assert.equal(pulses.length,1,method+' must deliver only one pulse');
  const row=pulses[0];
  assert.equal(row.before[seat].stun,true);
  assert.equal(row.before[seat].action,'stun');
  assert.equal(row.after[seat].hp,row.before[seat].hp);
  assert.equal(row.before[seat].sp-row.after[seat].sp,BREAK_COST);
  assert.ok(Math.abs(row.after[seat].cd-BREAK_CD)<.02);
  assert.equal(guest.packets.slice(packets).filter(m=>m.k==='ctrl'&&m.a.breaker===true).length,seat);
  assert.ok(same(seat,p=>p.breakCd>BREAK_CD-.5&&p.breakCd<immediately));
  assert.ok(Math.abs(player(host,seat).breakCd-player(guest,seat).breakCd)<.105);
  assert.ok(clients.every(c=>events(c,'breaker',seat)===before+1));
  assert.ok(same(seat,p=>!p.dodgeQueued&&p.cd===0),'successful escape also triggered a dash');
  assert.notEqual(indicator.textContent,charged,'cooldown HUD did not change');
  assert.equal(indicator.querySelector('b').textContent,'12s');
  assert.ok(!indicator.classList.contains('available')&&indicator.classList.contains('empty'));
  console.log('PASS',defender.name,method,dodgeFirst?'Dodge + Guard':'Guard + Dodge',
    'single activation, stamina, FX, cooldown and HUD',method==='key'?'(B ignored)':'(two pointers)');
}
async function rejectSecondAndDodge(seat){
  const host=clients[0],defender=clients[seat];
  await nearby();
  await advance('defense available except breaker',()=>same(seat,p=>p.sp>=30&&p.cd===0&&p.inv===0));
  const amount=events(host,'breaker',seat),cd=player(host,seat).breakCd;
  assert.ok(cd>1);
  await incoming(seat);
  // Hit the chord inside the normal dodge buffer window. Failure to consume
  // the Dodge press would spend another 22 stamina when the stun expires.
  await advance('inside dodge buffer',()=>player(host,seat).phase>=.4,6);
  const rejectAt=host.game.ticks.length;
  const release=await chord(defender,'key',false,false);
  await frame();release();
  await idle();
  assert.ok(same(seat,p=>p.breakCd<cd&&p.cd===0&&!p.dodgeQueued),'cooldown bypass or accidental dodge');
  assert.ok(!host.game.ticks.slice(rejectAt).some(r=>r.after[seat].action==='dash'||r.after[seat].sp<r.before[seat].sp),
    'Rejected chord consumed stamina or started a dodge');
  await nearby();
  await incoming(seat);
  await advance('last portion of hit stun',()=>player(host,seat).phase>.48,6);
  assert.equal(player(host,seat).action,'stun');
  const pos=host.game.ticks.length;
  tap(defender,'ShiftLeft');
  await advance('queued dodge at end of stun',()=>same(seat,p=>p.action==='dash'&&p.cd>0),12);
  const rows=host.game.ticks.slice(pos);
  const sent=rows.find(r=>r.input[seat].dash);
  assert.equal(sent.before[seat].action,'stun');
  assert.equal(sent.after[seat].action,'stun','dodge should not cancel stun');
  assert.ok(rows.some(r=>!r.input[seat].dash&&r.after[seat].action==='dash'));
  assert.ok(clients.every(c=>events(c,'breaker',seat)===amount));
  console.log('PASS cooling breaker rejected, dodge queued during stun and executed on recovery');
}
async function endRound(){
  const host=clients[0];
  for(let j=0;j<6&&host.game.state.stage==='fight';j++){
    await nearby();
    const hp=player(host,1).hp;
    tap(host,'KeyJ');
    await advance('clean hit to finish round',()=>same(1,p=>p.hp<hp),17);
  }
  assert.ok(both(g=>g.state.stage==='result'&&g.state.winner===0));
}
async function perfect(){
  const [host,guest]=clients;
  await nearby();
  await advance('perfect dodge resources',()=>same(0,p=>p.sp===100&&!p.cd&&!p.inv));
  const hp=player(host,0).hp, before=events(host,'perfect',0);
  tap(guest,'KeyJ');
  await advance('last 5 ticks before melee damage',()=>player(host,1).combo===1&&player(host,1).elapsed*60>=9.9,12);
  tap(host,'ShiftLeft');
  await advance('perfect dodge counter window',()=>same(0,p=>p.perfected&&p.counter>0),8);
  assert.ok(same(0,p=>p.sp===90&&p.hp===hp),'22 SP dodge minus 12 refund');
  tap(host,'KeyJ');
  await advance('early counter',()=>same(0,p=>p.counterStrike&&p.action==='swing'&&p.duration===.38),6);
  assert.ok(clients.every(c=>events(c,'perfect',0)===before+1));
  console.log('PASS guest strike, host perfect dodge, 12 stamina refund and early counter mirrored');
}

const BREAK_COST=50,BREAK_CD=12;
async function main(){
  const host=client('host',origin+'/');
  host.click('host');
  host.click('pick0');
  host.click('makeInvite');
  await waitFor('private match invitation',()=>host.el('code')?.value);
  const url=new URL(host.el('code').value);
  assert.equal(url.origin,origin);
  const guest=client('guest',url.href);
  await waitFor('invite',()=>guest.el('acceptInvite'));
  guest.click('acceptInvite');
  await waitFor('guest selection',()=>guest.el('pick2'));
  guest.click('pick2');
  await waitFor('paired fighters',()=>host.el('pairNames')?.textContent.includes('Kaien against Ren'));
  assert.equal(host.game.me,0);assert.equal(guest.game.me,1);
  await ready(host,guest);
  for(const c of clients){
    const messages=c.packets.filter(p=>p.k==='ready');
    assert.ok(messages.length&&messages.every(p=>p.version===4),'protocol v4');
  }
  await defenseReset();
  console.log('PASS real relay, version 4, distinct fighters, readiness and fresh HUD');
  await whiff();
  await breakout(1,'key',false);
  await rejectSecondAndDodge(1);
  await breakout(0,'touch',true);
  await endRound();
  await advance('round 2 fight',()=>fighting(2),240);
  await defenseReset();
  assert.ok(both(g=>g.state.score.join()==='1,0'));
  await breakout(0,'key',true);
  await breakout(1,'touch',false);
  await perfect();
  await endRound();
  await advance('match over',()=>both(g=>g.mode==='over'));
  assert.ok(both(g=>g.state.score.join()==='2,0'&&g.state.winner===0));
  await ready(guest,host);await defenseReset();
  console.log('PASS round reset, mirrored 2–0 outcome, rematch with both cooldowns cleared');
  guest.click('pauseGame');
  await waitFor('host sees guest pause',()=>host.game.peerPause);
  guest.click('quit');
  await waitFor('closed sockets',()=>both((g,c)=>g.mode==='home'&&c.sockets.size===0));
  if(errors.length)throw errors[0];
  console.log('PASS clean peer disconnect');
}
main().catch(error=>{
  console.error(error.stack||error);
  for(const c of clients){
    try{
      console.error(c.describe(),c.el('breaker')?.outerHTML);
      console.error(c.game.state?.players.map(({i,hp,sp,breakCd,action,phase,hitStun,inv})=>
        ({i,hp,sp,breakCd,action,phase,hitStun,inv})));
    }catch{}
  }
  process.exitCode=1;
}).finally(()=>{for(const c of clients)c.close()});
