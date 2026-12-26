'use strict';
// Run with: python3 test/check05.py defense05.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const WS = require('ws');

const port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const origin = process.env.DUEL_TEST_ORIGIN;
const endpoint = 'ws://127.0.0.1:' + port + '/duel';
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const protocol = Number(html.match(/networkVersion=(\d+)/)[1]);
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
      if ((packet.k === 'ctrl' && packet.a) || packet.k === 'ready') packets.push(packet);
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
      b?.closest('.subMenu[hidden]')?.previousElementSibling.click();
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
    const __ticks=[], __events=[], __words=[];
    const __newDuel=createDuel;
    createDuel=(...args)=>{
      const d=__newDuel(...args), tick=d.tick;
      d.tick=keys=>{
        const snap=()=>d.g.players.map(p=>({hp:p.hp,sp:p.sp,cd:p.breakCd,stun:p.hitStun,
          action:p.action,combo:p.combo,elapsed:p.elapsed,queued:p.queued,chainTime:p.chainTime}));
        const row={input:keys.map(k=>({...k})),before:snap()};
        tick(keys); row.after=snap(); __ticks.push(row);
      };
      return d;
    };
    world = { draw(){}, collision(e){__events.push({...e})}, place(el){__words.push(el.textContent)} };
    window.__testGame = () => ({mode, me, roster, state, ticks:__ticks, events:__events, words:__words, localPause, peerPause, localReady, peerReady});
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
  assert.ok(clients.every(c => c.el('faceoff').querySelectorAll('.fLevel').length === 2), 'Both cards show their mastery');
  await advance('fight countdown', () => fighting(1));
}
const tap = (client,key) => {client.key('keydown',key);client.key('keyup',key)};
const same = (seat, predicate) => both(g => predicate(g.state.players[seat]));
const idle = () => advance('action recovery',()=>both(g=>g.state.players.every(p=>p.action==='idle')),100);
function checkReset(){
  assert.ok(both(g=>g.state.players.map(p=>p.hero).join()==='0,2'));
  assert.ok(both(g=>g.state.players.every(p=>p.hp===g.roster[p.hero].life)));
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
  assert.ok(same(1,p=>p.hp===hp&&p.hp===host.game.roster[2].life));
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
  // the Dodge press would spend a dodge charge when the stun expires.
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
  assert.ok(same(0,p=>p.sp===100&&p.dodgeCharges<3&&p.hp===hp),'free dodge at full stamina');
  tap(host,'KeyJ');
  await advance('early counter',()=>same(0,p=>p.counterStrike&&p.action==='swing'&&p.duration===.38),6);
  assert.ok(clients.every(c=>events(c,'perfect',0)===before+1));
  console.log('PASS guest strike, host perfect dodge, 12 stamina refund and early counter mirrored');
}

async function feint(seat){
  const [host,guest]=clients,actor=clients[seat];
  await nearby();
  await advance('feint resources',()=>same(seat,p=>p.sp===100&&!p.cd&&!p.counter));
  const start=host.game.ticks.length,packet=guest.packets.length;
  const hp=player(host,1-seat).hp, before=events(host,'feint',seat);
  tap(actor,'KeyJ');
  await advance('normal first strike',()=>same(seat,p=>
    p.action==='swing'&&p.combo===1&&!p.counterStrike&&p.elapsed>=1/60),8);
  // Exercise both keyboard and the touch control, across a frame boundary.
  if(seat)actor.key('keydown','KeyL');
  else actor.pointer('pointerdown','KeyL');
  await advance('feint reaches both clients',()=>same(seat,p=>
    p.action==='feint'&&p.sp===89&&p.combo===0&&!p.queued),5);
  assert.ok(same(seat,p=>Math.abs(p.duration-.20)<1e-8));
  if(seat){
    actor.key('keydown','KeyL',true);
    await frame();
    actor.key('keyup','KeyL');
  }else actor.pointer('pointerup','KeyL');
  // No ability, dash or extra attack may cancel or queue out of the feint.
  for(const key of ['KeyJ','KeyQ','ShiftLeft'])tap(actor,key);
  await frames(8);
  const rows=host.game.ticks.slice(start), guards=rows.filter(r=>r.input[seat].guardTap===true);
  assert.equal(guards.length,1,'one fresh guard per press');
  const activation=guards[0],held=activation.input[seat];
  assert.equal(held.guard,true);
  assert.equal(activation.before[seat].action,'swing');
  assert.equal(activation.before[seat].combo,1);
  assert.ok(activation.before[seat].elapsed+1/60<.20,'guard sent before the feint deadline');
  assert.equal(activation.after[seat].action,'feint');
  const first=rows.indexOf(activation);
  assert.equal(rows.slice(first).findIndex(r=>r.after[seat].action!=='feint'),12,'exactly 200 ms at 60 Hz');
  assert.ok(rows.slice(first,first+12).every(r=>
    r.after[seat].sp===89&&!r.after[seat].queued&&!r.after[seat].chainTime));
  assert.ok(rows.slice(first,first+12).some(r=>
    r.input[seat].atk&&r.input[seat].dash&&r.input[seat].skill===0),'attempted interruptions reached the simulation');
  assert.equal(guest.packets.slice(packet).filter(m=>m.k==='ctrl'&&m.a.guardTap===true).length,seat);
  assert.ok(same(seat,p=>p.action==='idle'&&p.sp===89&&!p.cd&&!p.chainTime&&p.cool.every(c=>c===0)));
  assert.ok(same(1-seat,p=>p.hp===hp),'cancelled hit dealt damage');
  assert.ok(clients.every(c=>events(c,'feint',seat)===before+1));
  console.log('PASS',actor.name,seat?'keyboard':'touch','feint, single guard pulse, spent stamina, exact 200 ms recovery, no damage');
}

async function guestCounter(){
  const [host,guest]=clients;
  await nearby();
  await advance('guest ready to dodge',()=>same(1,p=>p.sp===100&&!p.cd&&!p.inv&&!p.counter));
  const before=events(host,'perfect',1), counters=events(host,'counter',1);
  const hp=player(host,1).hp, packet=guest.packets.length;
  tap(host,'KeyJ');
  // Contact follows after 15 ticks. The press counts by what the guest sees, so wait for the last six.
  await advance('host attack wind-up',()=>player(guest,0).combo===1&&player(guest,0).elapsed*60>=10,12);
  tap(guest,'ShiftLeft');
  await advance('guest perfect dodge',()=>same(1,p=>p.perfected&&p.counter>0),8);
  assert.ok(same(1,p=>p.sp===100&&p.dodgeCharges<3&&p.hp===hp),'guest spent only a dodge charge');
  tap(guest,'KeyJ');
  await advance('guest riposte mirrored',()=>same(1,p=>p.counterStrike&&p.action==='swing'&&p.duration===.38),8);
  await frame();
  assert.ok(clients.every(c=>events(c,'perfect',1)===before+1&&events(c,'counter',1)===counters+1));
  const controls=guest.packets.slice(packet).filter(m=>m.k==='ctrl');
  assert.equal(controls.filter(m=>m.a.dash).length,1);
  assert.equal(controls.filter(m=>m.a.atk).length,1);
  const feints=events(host,'feint',1);
  tap(guest,'KeyL');
  await advance('committed counter contact',()=>both(g=>g.state.fx.some(f=>
    f.type==='trace'&&f.i===1&&f.move==='swing'&&f.counter===true)),12);
  assert.ok(clients.every(c=>events(c,'feint',1)===feints),'guard cancelled a counter');
  console.log('PASS guest perfect dodge, stamina refund and fast counter through the relay');
}

async function contactOutcomes(){
  const [host,guest]=clients;
  for(const outcome of ['hit','block','parry']){
    await nearby();
    await advance('fresh arms and guard',()=>both(g=>g.state.players.every(p=>!p.inv&&p.sp===100&&!p.counter)));
    const hp=player(host,1).hp, start=host.game.ticks.length;
    const stamp=host.game.state.t;
    const trace=g=>g.state.fx.find(e=>e.at>stamp&&e.type==='trace'&&e.i===0&&e.move==='swing');
    if(outcome==='block'){
      guest.key('keydown','KeyL');
      await advance('settled guest guard',()=>same(1,p=>p.action==='guard'),6);
    }
    tap(host,'KeyJ');
    if(outcome==='hit'){
      // This press arrives on or after tick 12, before the tick 15 impact.
      await advance('feint deadline',()=>player(host,0).elapsed*60>=10.99&&player(host,0).combo===1,9);
      tap(host,'KeyL');
    }
    if(outcome==='parry'){
      await advance('guest sees the wind-up',()=>player(guest,0).elapsed*60>=6&&player(guest,0).combo===1,9);
      guest.key('keydown','KeyL');
    }
    await advance(outcome+' effect reaches guest',()=>both(g=>trace(g)?.outcome===outcome),16);
    assert.ok(same(1,p=>p.react===outcome&&p.reactTime>0&&p.hp===hp-(outcome==='hit'?23:0)));
    for(const c of clients){
      const event=trace(c.game);
      assert.equal(event.counter,false);
      assert.ok(event.reach===3.1&&event.cone===35&&Number.isFinite(event.attackYaw));
    }
    if(outcome==='hit'){
      const press=host.game.ticks.slice(start).find(row=>row.input[0].guardTap);
      assert.ok(press&&press.before[0].elapsed*60>=10.99&&press.before[0].elapsed*60<14.99);
      assert.equal(press.after[0].action,'swing','late guard cancelled the swing');
    }else{
      guest.key('keyup','KeyL');
      assert.ok(same(0,p=>p.react===(outcome==='block'?'rebound':'deflect')));
    }
  }
  console.log('PASS late guard rejected, mirrored hit, block and parry traces and reactions');
}
// Both screens name every outcome alike. Only the dodger also reads the stamina bonus.
async function sameWords(){
  const [host]=clients;
  await nearby();
  await advance('Mountain Cleave is ready',()=>same(0,p=>p.sp===100&&!p.cool[2]),900);
  clients[1].key('keydown','KeyL');
  await advance('settled guest guard',()=>same(1,p=>p.action==='guard'),6);
  tap(host,'KeyR');
  await advance('broken guard on both screens',()=>clients.every(c=>events(c,'break',1)),60);
  clients[1].key('keyup','KeyL');
  await frames(3);
  const [seen,mirrored]=clients.map(c=>c.game.words.map(t=>t.replace(' +12','')).filter(t=>/^(Blocked|Parried|Guard broken|Dodged|Countered)$/.test(t)));
  assert.equal(mirrored.join(),seen.join());
  for(const word of ['Blocked','Parried','Guard broken','Dodged','Countered'])assert.ok(seen.includes(word),'Never saw '+word);
  console.log('PASS both screens show',seen.join(', '));
}

const BREAK_COST=50,BREAK_CD=12;
async function main(){
  const host=client('host',origin+'/');
  host.click('host');
  host.click('pick0');
  host.click('duelPrivate');host.click('makeInvite');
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
    assert.ok(messages.length&&messages.every(p=>p.version===protocol),'protocol v'+protocol);
  }
  await defenseReset();
  console.log('PASS real relay, same version, distinct fighters, readiness and fresh HUD');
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
  await feint(1);
  await feint(0);
  await guestCounter();
  await contactOutcomes();
  await sameWords();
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
