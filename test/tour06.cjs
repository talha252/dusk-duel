'use strict';
// Run with python3 test/check05.py tour06.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const WS = require('ws');

const port = Number(process.env.DUEL_TEST_PORT);
const origin = process.env.DUEL_TEST_ORIGIN;
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8')
const protocol = Number(html.match(/networkVersion=(\d+)/)[1]);
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const clients = [], errors = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let now = 1000;

function client(name, url, legacy = false) {
  const log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {url, pretendToBeVisual: true,
    runScripts: 'outside-only', virtualConsole: log});
  const sockets = new Set(), frames = new Map(), handshakes = [];
  let id = 0;
  w.performance.now = () => now;
  w.requestAnimationFrame = f => { frames.set(++id, f); return id; };
  w.cancelAnimationFrame = i => frames.delete(i);
  w.Element.prototype.animate = () => {
    const a = {};
    queueMicrotask(() => a.onfinish?.());
    return a;
  };
  w.localStorage.setItem('dusk.first.v1', '1'); // Not a first visit. first096.cjs covers that.
  delete w.RTCPeerConnection;
  delete w.webkitRTCPeerConnection;
  Object.assign(w, {TextEncoder, TextDecoder});
  Object.defineProperty(w, 'crypto', {value: require('node:crypto').webcrypto});
  w.WebSocket = class LocalSocket extends WS {
    constructor(address, protocols) {
      const target = new URL(address, w.location.href);
      assert.equal(target.protocol, 'wss:');
      assert.equal(target.host, w.location.host);
      assert.equal(target.pathname, '/duel');
      super('ws://127.0.0.1:' + port + '/duel' + target.search, protocols || [], {origin});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
      this.on('message', data => {
        const msg = JSON.parse(data);
        if (msg.k === 'ready') handshakes.push(msg);
      });
    }
    send(data, ...args) {
      if (legacy) {
        // Both v0.6 and the separate guest-fighter branch used protocol 6.
        // On the latter, the ready message omitted both arena fields.
        const msg = JSON.parse(data);
        if (msg.k === 'ready') {
          msg.version = 6;
          if (name === 'guest') { delete msg.venue; delete msg.format; }
          data = JSON.stringify(msg);
        }
      }
      return super.send(data, ...args);
    }
  };
  const el = id => w.document.getElementById(id);
  const c = {
    name, el, handshakes,
    visibility(hidden) {
      Object.defineProperty(w.document, 'hidden', {configurable: true, value: hidden});
      w.document.dispatchEvent(new w.Event('visibilitychange'));
    },
    get game() { return w.__tourTest(); },
    click(id) {
      const button = el(id);
      button?.closest('.subMenu[hidden]')?.previousElementSibling.click();
      assert.ok(button && !button.disabled && !button.closest('[hidden]'), name + ' cannot click #' + id);
      button.click();
    },
    frame() {
      for (const i of [...frames.keys()]) {
        const callback = frames.get(i);
        frames.delete(i);
        callback?.(now);
      }
    },
    close() {
      for (const socket of sockets) {
        socket.onclose = socket.onmessage = socket.onerror = null;
        socket.terminate();
      }
      w.close();
    }
  };
  clients.push(c);
  // Exercise the bundled client and record the venue passed to the renderer.
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  const fighter = {xp:4000, uses:[36,18,8], gear:[1,1,1], paths:[1,1,1]};
  w.localStorage.setItem('dusk.career.v1',JSON.stringify({v:1,fighters:Array(8).fill(fighter)}));
  w.eval(script.textContent + `
    let drawn;
    world = {collision(){}, place(){}, panorama(){},
      draw(g,seat,dt,reset,exhibit,site){ drawn = {round:g.round,site}; }};
    window.__tourTest = () => ({mode, me, state, format, route, peerReady, drawn});
  `);
  return c;
}

const both = test => clients.every(c => test(c.game, c));
async function waitFor(label, test, play = false) {
  // Drive both displays at 15 Hz while letting the real relay process packets.
  // Each display frame still runs four fixed 60 Hz combat ticks.
  for (let i = 0; i < (play ? 130 : 800); i++) {
    if (errors.length) throw errors[0];
    if (test()) return;
    if (play) {
      now += 1000 / 15;
      for (const c of clients) c.frame();
    }
    await delay(play ? 10 : 5);
  }
  assert.fail('Timed out waiting for ' + label);
}

async function ready(first, second, match, expected) {
  first.click('ready');
  await waitFor('first ready', () => second.game.peerReady);
  assert.ok(both(g => g.mode === (match ? 'over' : 'lobby')), 'One player started the tour alone');
  if (!match) assert.ok(first.el('site2').disabled, 'The guest can change a confirmed home');
  assert.equal(first.el('plan').textContent, second.el('plan').textContent);
  first.visibility(true);
  second.click('ready');
  await waitFor('countdown', () => both(g => g.mode === 'match'));
  await waitFor('pause on hidden tab', () => first.el('resume') &&
    second.el('paneltitle')?.textContent === 'Rival paused');
  const before = second.game.state.count;
  for (let i = 0; i < 25; i++) { now += 150; second.frame(); }
  assert.equal(second.game.state.count, before);
  first.visibility(false);
  first.click('resume');
  await waitFor('resume after switching tabs', () => both((g, c) => c.el('shade').hidden));
  console.log('PASS ' + first.name + ' changed tabs after ready, paused both clients and resumed');
  for (const c of clients) {
    const {state, format, route, me} = c.game;
    const last = c.handshakes.at(-1);
    assert.equal(last.n, match);
    assert.equal(last.venue, c.name === 'host' ? 0 : 3);
    assert.ok(c.handshakes.every(m => m.version === protocol && m.format === 'tour'));
    assert.ok(c.handshakes.every(m => m.upgraded), 'Upgrade flag mismatch');
    assert.ok(state.players.every(p => p.build.power === 4 && p.build.skills[0] === 5));
    assert.equal(format, 'tour');
    assert.deepEqual(Array.from(route), expected);
    assert.equal(me, c.name === 'host' ? 1 : 0);
    assert.deepEqual(Array.from(state.players, p => p.hero), [5, 1]);
    assert.equal(state.stage, 'ready');
    assert.deepEqual(Array.from(state.score), [0, 0]);
  }
}

async function round(host, number, site, winner, score) {
  await waitFor('fight ' + number, () => both(g => g.mode === 'match' &&
    g.state.stage === 'fight' && g.state.round === number), true);
  for (const {game: g} of clients) {
    assert.equal(g.drawn.round, number);
    assert.equal(g.drawn.site, site);
    assert.ok(g.state.players.every(p => p.hp > 0));
  }
  if (number === 1) {
    const guest = clients.find(c => c.name === 'guest');
    assert.equal(guest.el('cast0').getAttribute('aria-label'), 'Still Water');
    guest.click('cast0');
    await waitFor('Enes skill on both screens', () => both(g =>
      g.state.players[0].action === 'skill' && g.state.players[0].skill === 0), true);
  }
  // Only induce a KO on the authoritative client. Scoring, round transitions
  // and guest snapshots must all be handled by the production game.
  for (const p of host.game.state.players) if (p.i !== winner) p.hp = 0;
  await waitFor('round result', () => both(g => g.state.stage === 'result'), true);
  for (const {game: g} of clients) {
    assert.equal(g.mode, 'match');
    assert.equal(g.state.winner, winner);
    assert.deepEqual(Array.from(g.state.score), score);
  }
}

async function main() {
  const host = client('host', origin + '/');
  for (const id of ['tour', 'versusTab', 'pick1', 'site3', 'duelUpgrades', 'duelPrivate', 'makeInvite']) host.click(id);
  await waitFor('invitation', () => host.el('code')?.value);
  const invite = new URL(host.el('code').value);
  assert.equal(invite.origin, origin);
  const guest = client('guest', invite.href);
  await waitFor('invitation prompt', () => guest.el('acceptInvite'));
  guest.click('acceptInvite');
  await waitFor('paired lobby', () => both((g, c) => g.mode === 'lobby' && c.el('ready')));
  assert.equal(guest.el('site3').disabled, true, 'The guest must choose a different home');
  assert.ok(guest.el('pick1').disabled);
  guest.click('pick5');
  guest.click('site0');
  await ready(guest, host, 0, [3, 0, 4, 5, 6, 7, 8, 9, 10, 1, 2]);
  console.log('PASS v13 full upgrades invitation, Enes vs Yura, separate home choices, ready barrier and shared World Tour route');

  await round(host, 1, 3, 1, [0, 1]);
  await round(host, 2, 0, 0, [1, 1]);
  await round(host, 3, 4, 1, [1, 2]);
  await waitFor('match winner', () => both(g => g.mode === 'over'), true);
  assert.ok(both(g => g.state.winner === 1 && g.state.score.join() === '1,2'));
  assert.match(host.el('paneltitle').textContent, /victory/i);
  assert.match(guest.el('paneltitle').textContent, /defeat/i);
  console.log('PASS host and guest homes, neutral decider and synchronized 2–1 result');

  await ready(host, guest, 1, [3, 0, 5, 4, 6, 7, 8, 9, 10, 1, 2]);
  await round(host, 1, 3, 0, [1, 0]);
  await round(host, 2, 0, 1, [1, 1]);
  await round(host, 3, 5, -1, [1, 1]);
  await round(host, 4, 4, 0, [2, 1]);
  await waitFor('rematch winner', () => both(g => g.mode === 'over'), true);
  assert.ok(both(g => g.state.winner === 0 && g.state.score.join() === '2,1'));
  console.log('PASS rematch keeps seats, rotates neutral venues and plays on after a double KO');
  for (const oldHost of [true, false]) {
    for (const c of clients.splice(0)) c.close();
    const host = client('host', origin + '/', oldHost);
    host.click('host');
    host.click('duelPrivate');host.click('makeInvite');
    await waitFor('legacy invitation', () => host.el('code')?.value);
    const guest = client('guest', host.el('code').value, !oldHost);
    await waitFor('legacy join prompt', () => guest.el('acceptInvite'));
    guest.click('acceptInvite');
    const current = oldHost ? guest : host;
    await waitFor('version mismatch', () => current.el('ending')?.textContent);
    assert.match(current.el('ending').textContent, /v\d+\.\d+.*refresh/i);
    assert.ok(both(g => g.mode !== 'match'));
  }
  console.log('PASS both incompatible v6 handshakes rejected with a refresh prompt');
}

main().catch(error => {
  console.error(error.stack || error);
  for (const c of clients) {
    try {
      const {mode, format, route, state} = c.game;
      console.error(c.name, mode, format, route, state?.stage, state?.round, state?.score,
        c.el('paneltitle')?.textContent, c.el('ending')?.textContent);
    } catch {}
  }
  process.exitCode = 1;
}).finally(() => {
  for (const c of clients) c.close();
});
