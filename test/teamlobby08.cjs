'use strict';
// Exercise the bundled UI and simulation through real loopback relay sockets.
// Run with python3 test/check05.py teamlobby08.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const WS = require('ws');
const origin = process.env.DUEL_TEST_ORIGIN, port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');

const errors = [], clients = [];
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
let now = 1000;

function client(url = origin) {
  const log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {url, pretendToBeVisual: true, runScripts: 'outside-only', virtualConsole: log});
  const frames = new Map(), sockets = new Set();
  let id = 0;
  w.performance.now = () => now;
  w.requestAnimationFrame = f => {frames.set(++id, f); return id;};
  w.cancelAnimationFrame = n => frames.delete(n);
  w.Element.prototype.animate = () => ({});
  w.WebSocket = class extends WS {
    constructor(address) {
      const target = new URL(address);
      assert.equal(target.origin, origin.replace(/^https:/, 'wss:'));
      assert.equal(target.pathname + target.search, '/duel?teams=1');
      super('ws://127.0.0.1:' + port + '/duel?teams=1', {origin});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
    }
  };
  // Maxed-out profiles expose any gear or skill leaking into balanced PvP.
  const fighter = {xp:50000, uses:[36,36,36], gear:[1,1,1], paths:[1,1,1]};
  w.localStorage.setItem('dusk.career.v1', JSON.stringify({v:1, fighters:Array(8).fill(fighter)}));
  const el = name => w.document.getElementById(name);
  const c = {
    el,
    get game() { return w.__teamTest(); },
    click(name) {
      const button = el(name);
      assert.ok(button && !button.disabled && !button.closest('[hidden]'), 'Cannot click #' + name);
      button.click();
    },
    change(name, value) {
      el(name).value = value;
      el(name).dispatchEvent(new w.Event('change'));
    },
    frame() {
      for (const [i,f] of [...frames]) {frames.delete(i);f(now);}
    },
    close() {
      for (const socket of sockets) {
        socket.onclose = socket.onmessage = null;
        socket.terminate();
      }
      w.close();
    }
  };
  clients.push(c);
  w.eval([...w.document.scripts].at(-1).textContent +
    '\nworld={place(){return true},draw(){},collision(){}};' +
    'window.__teamTest=()=>({mode,me,state,teamMatch,route,career:readCareer()});');
  return c;
}

async function until(label, test, playing = false) {
  for (let n = 0; n < (playing ? 110 : 500); n++) {
    if (errors.length) throw errors[0];
    if (test()) return;
    if (playing) {
      now += 90;
      clients.forEach(c => c.frame());
    }
    await delay(playing ? 15 : 6);
  }
  assert.fail('Timed out waiting for ' + label + ' ' + clients.map(c => [c.game.mode,c.el('paneltitle')?.textContent,c.game.state?.stage]));
}

async function teardown() {
  // Let the client's queued invitation check finish before closing its DOM.
  await delay(0);
  clients.splice(0).forEach(c => c.close());
  await delay(40);
}

async function party(count, full) {
  const host = client();
  host.click('team');
  host.click(count === 2 ? 'teamCoop' : 'teamPvP');
  assert.equal(host.el('teamUpgrades').checked, false);
  if (host.el('teamUpgrades').checked !== full) host.click('teamUpgrades');
  host.change('teamVenue', '3');
  host.click('teamGo');
  await until('single team link', () => host.el('teamCode'));
  const url = host.el('teamCode').value;
  assert.match(new URL(url).hash, /^#team=[A-Za-z0-9_-]{32}$/);
  for (let i = 1; i < count; i++) {
    const guest = client(url);
    await until('invitation', () => guest.el('teamAccept'));
    guest.click('teamAccept');
    await until('assigned seat', () => guest.el('teamSeat'+i)?.textContent.includes('You'));
    assert.ok(guest.el('teamRules').textContent.startsWith(full ? 'Full upgrades' : 'Balanced'));
    assert.ok(!guest.el('teamCode'));
    assert.ok(guest.el('teamHero0').disabled, 'Host must keep their fighter');
  }
  const guest = clients[1];
  guest.click('teamHero7');
  await until('guest pick', () => host.el('teamSeat1').textContent.includes('Ahmet Hakan'));
  guest.click('teamReady');
  await until('lock', () => guest.el('teamReady').textContent === 'Cancel ready');
  assert.ok(guest.el('teamHero4').disabled);
  guest.click('teamReady');
  await until('unlock', () => !guest.el('teamHero4').disabled);
  for (let i = 1; i < count; i++) clients[i].click('teamReady');
  await until('ready barrier', () => host.el('teamRoom')?.textContent.includes((count-1)+' / '+count));
  assert.ok(clients.every(c => c.game.mode === 'lobby'));
  host.click('teamReady');
  await until('all clients start', () => clients.every(c => c.game.mode === 'match'));
  for (let i = 0; i < count; i++) {
    const {me, teamMatch:t, state, route} = clients[i].game;
    assert.equal(me, i);
    assert.equal(t.host, i === 0);
    assert.equal(t.upgraded, full);
    assert.equal(route[0], 3);
    assert.deepEqual(Array.from(t.picks), [0,7,2,3]);
    assert.deepEqual(Array.from(t.humans), count === 2 ? [0,1] : [0,1,2,3]);
    for (const p of state.players) {
      assert.equal(p.build.power, full && p.i < count ? 4 : 0);
      assert.equal(p.build.skills[0], full && p.i < count ? 5 : 1);
    }
  }
  return host;
}

async function main() {
  const solo = client();
  solo.click('team');
  solo.click('teamSeat1');
  solo.click('teamHero7');
  solo.click('teamGo');
  assert.equal(solo.game.teamMatch.send, null);
  assert.deepEqual(Array.from(solo.game.teamMatch.picks), [0,7,2,3]);
  assert.equal(solo.game.state.players[0].build.power, 4);
  assert.equal(solo.game.state.players[1].build.power, 0);
  await teardown();

  const coop = await party(2,true);
  await until('co-op combat', () => clients.every(c => c.game.state.stage === 'fight'), true);
  clients[1].click('pauseGame');
  await until('remote pause', () => coop.el('paneltitle')?.textContent === 'Player paused');
  clients[1].click('quit');
  await until('disconnect', () => coop.el('ending')?.textContent.includes('disconnected'));
  assert.equal(coop.game.career.fighters[0].matches,0);
  await teardown();

  const host = await party(4,false);
  await until('four-way combat', () => clients.every(c => c.game.state.stage === 'fight' && !c.el('swapTarget').disabled), true);
  const guest = clients[3], original = host.game.state.players[3].target;
  guest.click('swapTarget');
  await until('guest target change', () => clients.every(c => c.game.state.players[3].target !== original), true);
  guest.click('pauseGame');
  await until('shared pause', () => clients.every(c => !c.el('shade').hidden));
  guest.click('resume');
  await until('shared resume', () => clients.every(c => c.el('shade').hidden));
  // Force only host health. Every player must see both point awards and the result.
  for (const round of [1,2]) {
    host.game.state.players[2].hp = host.game.state.players[3].hp = 0;
    await until('team point', () => clients.every(c => c.game.state.score[0] === round), true);
    if (round === 1) await until('second round', () => clients.every(c => c.game.state.round === 2 && c.game.state.stage === 'fight'), true);
  }
  await until('team results', () => clients.every(c => c.game.mode === 'over'), true);
  host.click('teamExit');
  await delay(60);
  for (let i = 1; i < 4; i++) {
    assert.equal(clients[i].el('paneltitle').textContent, i === 1 ? 'Team victory' : 'Team defeat');
    const record = clients[i].game.career.fighters[[0,7,2,3][i]];
    assert.equal(record.matches,1);
    assert.equal(record.wins,i === 1 ? 1 : 0);
  }
  await teardown();
  await party(4,true);
  assert.deepEqual(errors,[]);
  console.log('PASS Team Duel solo, co-op, balanced and full upgrades, guest input, shared pause, results and disconnects');
}

main().catch(e => {console.error(e);process.exitCode=1;}).finally(teardown);
