'use strict';
// Run with: python3 test/check05.py direct05.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const WS = require('ws');

const port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const origin = process.env.DUEL_TEST_ORIGIN;
const endpoint = 'ws://127.0.0.1:' + port + '/duel';
const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8');
// Isolate the client from all artwork, CSS and the bundled Three.js script.
const body = html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/,'')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const clients = [];
require('node:os').networkInterfaces=()=>({lo:[{address:'127.0.0.1',family:'IPv4',internal:true,netmask:'255.0.0.0'}]});
const {RTCPeerConnection:NodePeer}=require('werift');
class Peer extends NodePeer {
 constructor(){super({iceServers:[],iceAdditionalHostAddresses:['127.0.0.1'],iceUseIpv6:false,iceInterfaceAddresses:{udp4:'127.0.0.1'}})}
 async setLocalDescription(desc){for(let i of this.iceTransports)i.connection.stunServer=undefined;return super.setLocalDescription(desc)}
}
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
  const sockets = new Set();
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
  w.RTCPeerConnection=Peer;
  delete w.webkitRTCPeerConnection;
  Object.assign(w, {TextEncoder, TextDecoder});
  Object.defineProperty(w, 'crypto', {value: require('node:crypto').webcrypto});
  w.WebSocket = class LocalSocket extends WS {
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
    name, el, sockets,
    get game() { return w.__testGame(); },
    click(id) {
      const b = el(id);
      b?.closest('.subMenu[hidden]')?.previousElementSibling.click();
      assert.ok(b && !b.disabled && !b.closest('[hidden]'), name + ' cannot click #' + id);
      b.click();
    },
    key(type, code) {
      el('arena').dispatchEvent(new w.KeyboardEvent(type, {
        code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true
      }));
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
      c.game.link?.close();w.close();
    }
  };
  clients.push(c);
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  assert.ok(script, 'Missing inline game script');
  w.eval(script.textContent + `
    world = { draw(){}, collision(){}, place(){} };
    window.__testGame = () => ({mode, me, roster, state, localPause, peerPause, localReady, peerReady,link});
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
  await delay(33);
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
// A full draw across the starting distance of 14 m does 13 instead of 25 for Enes, and 20 instead of 33 for Yura.
// Every hit pushes the rival back, so later arrows do a little less.
async function arrow(shooter, damage) {
  const index = shooter.game.me;
  const target = 1 - index;
  const hp = shooter.game.state.players[target].hp;
  shooter.key('keydown','KeyK');
  await advance('both clients see full draw', () => both(g => {
    const p = g.state.players[index];
    return p.action === 'draw' && p.charge >= 1;
  }), 90);
  shooter.key('keyup','KeyK');
  await advance('arrow in flight on both clients', () =>
    both(g => g.state.arrows.some(a => a.i === index)), 30);
  await advance('matching arrow damage', () =>
    both(g => damage ? g.state.players[target].hp === hp - damage :
      g.state.players[target].hp < hp && same(target, p => p.hp)), 45);
}
const same = (seat, read) => new Set(clients.map(c => read(c.game.state.players[seat]))).size === 1;
async function knockOut(shooter) {
  while (shooter.game.state.players[1 - shooter.game.me].hp) await arrow(shooter);
}

async function main() {
  const host = client('host', origin + '/');
  host.click('host');
  host.click('pick1');
  host.click('duelPrivate');host.click('makeInvite');
  await waitFor('invitation', () => host.el('code')?.value);
  const invitation = new URL(host.el('code').value);
  assert.equal(invitation.origin, origin);
  assert.ok(invitation.hash.length > 1, 'Expected a secret in the URL fragment');
  const guest = client('guest', invitation.href);
  await waitFor('explicit acceptance', () => guest.el('acceptInvite'));
  assert.notEqual(host.game.mode, 'lobby');
  guest.click('acceptInvite');
  await waitFor('paired lobby', () => both((g,c) => g.mode === 'lobby' && c.el('ready')));
  guest.click('pick5');
  await waitFor('host confirms Enes', () => host.el('pairNames').textContent.includes('against Enes'));
  assert.equal(host.game.me, 1);
  assert.equal(guest.game.me, 0);
  assert.ok(both((g,c) => c.sockets.size === 1));
  console.log('PASS invite link, guest confirmation, lobby, opposite fighter seats');

  await waitFor('peer to peer path',()=>both(g=>g.link.direct),7500);
  console.log('PASS WebRTC upgrade for both players');
  await ready(host, guest);
  assert.ok(both(g => g.state.players[0].hero === 5 && g.state.players[1].hero === 1));
  guest.click('cast0');
  await advance('Still Water via WebRTC', () => both(g =>
    g.state.players[0].action === 'skill' && g.state.players[0].skill === 0), 30);
  await advance('Still Water recovery', () => both(g => g.state.players[0].action === 'idle'), 45);
  await arrow(guest, 13);
  await arrow(host, 20);
  console.log('PASS Still Water, bidirectional bow input, projectile and HP sync over WebRTC');
  assert.ok(both(g=>g.link.direct));
  [...guest.sockets][0].terminate();
  await waitFor('direct connection pause',()=>both((g,c)=>c.el('recoveryTime')));
  await waitFor('direct fallback',()=>both((g,c)=>!c.el('reconnect') && !g.link.direct && c.sockets.size===1));
  console.log('PASS direct gameplay and return to relay');
  guest.click('pauseGame');
  await waitFor('remote pause', () => guest.game.localPause && host.game.peerPause);
  const clock = host.game.state.clock;
  for (let i = 0; i < 20; i++) await frame();
  assert.equal(host.game.state.clock, clock);
  guest.click('resume');
  await waitFor('resume', () => both(g => !g.localPause && !g.peerPause));
  await advance('clock restart', () => both(g => g.state.clock < clock), 15);
  console.log('PASS guest pause freezes host clock, both resume');

  await knockOut(host);
  assert.ok(both(g => g.state.score.join() === '0,1'));
  await advance('round two', () => fighting(2), 220);
  assert.ok(both(g => g.state.players[0].hero === 5 && g.state.players[1].hero === 1 &&
    g.state.players.every(p => p.hp === g.roster[p.hero].life)));
  await knockOut(host);
  await advance('end of match', () => both(g => g.mode === 'over'));
  assert.ok(both(g => g.state.score.join() === '0,2' && g.state.winner === 1));
  assert.match(host.el('paneltitle').textContent, /victory/i);
  assert.match(guest.el('paneltitle').textContent, /defeat/i);
  console.log('PASS two full rounds, KO, health reset, 2–0 and matching winner');

  await ready(guest, host);
  assert.ok(both(g => g.state.players[0].hero === 5 && g.state.players[0].cool[0] === 0));
  await arrow(guest, 13);
  console.log('PASS rematch, fresh score and guest input');
  const dropped = host;
  const before = host.game.state, tick = before.t, frozenClock = before.clock;
  const hp = before.players.map(p => p.hp).join();
  const previous = [...dropped.sockets][0];
  previous.terminate();
  await waitFor('reconnect prompt', () => both((g,c) => c.el('recoveryTime')?.textContent.includes('15s')));
  for (let i=0;i<4;i++) await frame();
  assert.equal(host.game.state.t,tick);
  assert.equal(host.game.state.clock,frozenClock);
  await waitFor('auto resume', () => both((g,c) => !c.el('reconnect') && c.sockets.size===1));
  assert.ok(!dropped.sockets.has(previous));
  assert.ok(both(g => g.state.players.map(p => p.hp).join()===hp && g.state.score.join()==='0,0'));
  await arrow(host,20);
  console.log('PASS host lost transport, 15 s pause, same state, replacement socket and post-reconnect damage');
  guest.click('pauseGame');
  await waitFor('peer pause',()=>host.game.peerPause);
  guest.click('quit');
  await waitFor('explicit exit',()=>both((g,c)=>g.mode==='home'&&c.sockets.size===0));
  assert.ok(host.el('game').hidden && host.el('ending').textContent);
  if (errors.length) throw errors[0];
  console.log('PASS intentional leave ends the duel immediately');
}

main().catch(error => {
  console.error(error.stack || error);
  for (const c of clients) {
    try { console.error(c.describe()); } catch {}
  }
  process.exitCode = 1;
}).finally(() => {
  for (const c of clients) c.close();
});
