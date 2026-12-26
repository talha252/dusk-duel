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
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8')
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
      // Port 1 refuses the connection, like a phone without a signal.
      super('ws://127.0.0.1:' + (c.away ? 1 : port) + '/duel?teams=1', {origin});
      this.on('error', () => {});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
    }
  };
  // The first two skills are maxed and the third is one use from rank 2.
  const fighter = {xp:50000, uses:[36,36,2], gear:[1,1,1], paths:[1,1,0]};
  w.localStorage.setItem('dusk.career.v1', JSON.stringify({v:1, fighters:Array(8).fill(fighter)}));
  const el = name => w.document.getElementById(name);
  const c = {
    el, sockets,
    get game() { return w.__teamTest(); },
    click(name) {
      const button = el(name);
      button?.closest('.subMenu[hidden]')?.previousElementSibling.click();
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
    'window.__teamTest=()=>({mode,me,state,roster,teamMatch,route,career:readCareer()});');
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

async function lobbyReturns() {
  const host = client();
  host.click('team');host.click('teamCoop');host.click('teamPrivate');host.click('teamHero7');host.click('teamGo');
  await until('team link', () => host.el('teamCode'));
  const url = host.el('teamCode').value;
  host.away = true;
  [...host.sockets][0].terminate();
  await until('lost lobby', () => host.el('paneltitle') && !host.el('teamCode'));
  const guest = client(url);
  await until('invitation', () => guest.el('teamAccept'));
  guest.click('teamAccept');
  await until('early guest', () => guest.el('searching'));
  host.away = false;
  await until('same link', () => host.el('teamCode')?.value === url);
  assert.ok(host.el('teamSeat0').textContent.includes('Ahmet Hakan'), 'The host keeps their fighter');
  for (let n = 0; n < 4 && !guest.el('teamSeat1'); n++) await delay(2500);
  assert.ok(guest.el('teamSeat1')?.textContent.includes('You'));
  await teardown();
  console.log('PASS a host who visits another app keeps the same team link');
}

async function party(count, full) {
  const host = client();
  host.click('team');
  host.click(count === 2 ? 'teamCoop' : 'teamPvP');
  assert.equal(host.el('teamUpgrades').checked, false);
  if (host.el('teamUpgrades').checked !== full) host.click('teamUpgrades');
  host.change('teamVenue', '3');
  host.click('teamPrivate');host.click('teamGo');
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

async function finishMatch(winner) {
  const host = clients[0], before = clients.map(c => JSON.parse(JSON.stringify(c.game.career.fighters[c.game.teamMatch.picks[c.game.me]])));
  const playing = () => clients.every(c => c.game.state.stage === 'fight');
  await until('team combat', playing, true);
  for (const round of [1,2]) {
    if (round === 2) {
      // End with a live cooldown. No cooldown or cast counts should carry over.
      clients.forEach(c => c.click('cast2'));
      await until('human casts', () => clients.every((_,i) => host.game.state.players[i].uses[2] === 1), true);
    }
    // Force KOs on the authority only. Scoring and XP use the production path.
    for (const p of host.game.state.players) if ((p.i >> 1) !== winner) p.hp = 0;
    // An eliminated teammate joins the winning lineup without being revived.
    if (round === 2) host.game.state.players[2*winner+1].hp = 0;
    await until('team point', () => clients.every(c => c.game.state.score[winner] === round), true);
    if (round === 1) await until('second round', () => {
      assert.ok(clients.every(c => c.el('victoryStage').hidden), 'A single point must not trigger the team celebration');
      return playing() && host.game.state.round === 2;
    }, true);
  }
  await until('team celebration', () => clients.every(c => !c.el('victoryStage').hidden), true);
  for (const c of clients) {
    assert.equal(c.game.state.stage, 'result');
    assert.equal(c.game.state.players[2*winner+1].hp, 0);
    assert.equal(c.el('victoryTitle').textContent.replace(/\s+/g,' '), (winner ? 'Red' : 'Blue')+' wins · 2 – 0');
    assert.deepEqual(Array.from(c.el('victoryCast').children, div => div.firstChild.textContent),
      winner ? ['Ren','Merve'] : ['Kaien','Ahmet Hakan']);
  }
  console.log('PASS both winning fighters, including a fallen teammate, on',clients.length,'screen(s)');
  await until('team results', () => clients.every(c => c.game.mode === 'over'), true);
  for (const [i,c] of clients.entries()) {
    assert.ok(c.el('victoryStage').hidden);
    const won = (i >> 1) === winner, record = c.game.career.fighters[c.game.teamMatch.picks[i]];
    assert.equal(c.el('paneltitle').textContent, won ? 'Team victory' : 'Team defeat');
    if (c.game.teamMatch.send && !c.game.teamMatch.judged) {
      // The local transport fixture has no server simulation. Its matches are practice.
      assert.match(c.el('panel').textContent, /Practice · No XP/);
      assert.deepEqual(JSON.parse(JSON.stringify(record)), before[i]);
      continue;
    }
    assert.equal(record.matches,before[i].matches+1);
    assert.equal(record.wins,before[i].wins+Number(won));
    assert.equal(record.uses[2],before[i].uses[2]+1);
    assert.ok(record.xp > before[i].xp);
  }
}

async function rematch(order) {
  const count = clients.length, {venue,upgraded} = clients[0].game.teamMatch;
  const sockets = clients.map(c => [...c.sockets][0]);
  const records = clients.map(c => JSON.stringify(c.game.career));
  for (const [n,i] of order.entries()) {
    clients[i].click('teamRematch');
    if (n === count-1) break;
    clients[i].el('teamRematch').click(); // A double tap must only count once.
    // The host must deduplicate an already counted guest even if the client resends its vote.
    if (i > 0) sockets[i].send(JSON.stringify({k:'ctrl',rematch:true,matchNo:0}));
    await until('rematch votes', () => clients.every(c =>
      c.el('rematchCount')?.textContent.replace(/\s/g,'').includes((n+1)+'/'+count)));
    assert.ok(clients.every(c => c.game.mode === 'over'), 'Still waiting for the other humans');
  }
  await until('same-room rematch', () => clients.every(c => c.game.mode === 'match'));
  for (const [i,c] of clients.entries()) {
    const {state,me,route,teamMatch:t,roster,career} = c.game;
    assert.equal(c.sockets.size, count === 1 ? 0 : 1);
    if (count > 1) assert.ok(c.sockets.has(sockets[i]), 'Original socket must still be open');
    assert.equal(me,i);
    assert.equal(t.host,i===0);
    assert.deepEqual(Array.from(t.humans),order.slice().sort());
    assert.deepEqual(Array.from(t.picks), [0,7,2,3]);
    assert.equal(route[0],venue);
    assert.equal(t.upgraded,upgraded);
    assert.equal(state.stage,'ready');
    assert.ok(c.el('victoryStage').hidden, 'Victory scene must reset for a rematch');
    assert.deepEqual(Array.from(state.score),[0,0]);
    assert.equal(state.clock,75);
    assert.equal(state.round,1);
    assert.equal(state.winner,-1);
    assert.equal(state.arrows.length + state.traps.length,0);
    assert.equal(JSON.stringify(career),records[i],'Voting must not grant more XP');
    for (const p of state.players) {
      const benefits = upgraded && p.i < count;
      assert.equal(p.hero,t.picks[p.i]);
      assert.equal(p.hp,roster[p.hero].life);
      assert.equal(p.sp,100);
      assert.equal(p.target,p.i^2);
      assert.deepEqual(Array.from(p.cool),[0,0,0]);
      assert.deepEqual(Array.from(p.uses),[0,0,0]);
      assert.equal(p.build.power,benefits ? 4 : 0);
      assert.deepEqual(Array.from(p.build.skills),benefits ? [5,5,count === 1 || t.judged ? 2 : 1] : [1,1,1]);
    }
  }
  await until('rematch combat', () => clients.every(c => c.game.state.stage === 'fight' && !c.el('swapTarget').disabled), true);
  const seat = count-1, previous = clients[seat].game.state.players[seat].target;
  clients[seat].click('swapTarget');
  await until('rematch target input', () => clients.every(c => c.game.state.players[seat].target !== previous), true);
  // The health bar selects an absolute seat. Repeated taps must keep that lock.
  clients[seat].click('unit'+previous);
  await until('rematch target bar', () => clients.every(c => c.game.state.players[seat].target === previous), true);
  clients[seat].click('unit'+previous);
  const clock = clients[0].game.state.clock;
  await until('repeat target bar tap', () => clients.every(c => c.game.state.clock < clock - 0.4), true);
  assert.ok(clients.every(c => c.game.state.players[seat].target === previous));
}

async function reconnect(seat){
  const host=clients[0], old=[...clients[seat].sockets][0];
  const state=()=>JSON.stringify([host.game.state.t,host.game.state.clock,host.game.state.score,
    host.game.state.players.map(p=>[p.hp,p.target,p.sp,p.cool,p.hero,p.x,p.z])]);
  const before=state();
  old.terminate();
  await until('match on hold',()=>clients.every(c=>c.el('recoveryTime')?.textContent.includes('15s')));
  for(let n=0;n<5;n++){now+=90;clients.forEach(c=>c.frame())}
  assert.equal(state(),before);
  await until('reconnected',()=>clients.every(c=>!c.el('reconnect') && c.sockets.size===1));
  assert.ok(!clients[seat].sockets.has(old));
  assert.equal(state(),before);
  await until('host snapshot',()=>clients.every(c=>c.game.state.t===host.game.state.t));
  assert.ok(clients.every((c,i)=>c.game.me===i && c.game.mode===host.game.mode));
  console.log('PASS reconnect seat',seat,'of',clients.length,'freeze, state and seats retained');
}

async function main() {
  await lobbyReturns();
  const solo = client();
  solo.click('team');
  solo.click('teamSeat1');
  solo.click('teamHero7');
  solo.click('teamGo');
  assert.equal(solo.game.teamMatch.send, null);
  assert.deepEqual(Array.from(solo.game.teamMatch.picks), [0,7,2,3]);
  assert.equal(solo.game.state.players[0].build.power, 4);
  assert.equal(solo.game.state.players[1].build.power, 0);
  await finishMatch(0);
  await rematch([0]);
  await teardown();

  const coop = await party(2,true);
  await reconnect(1);
  await finishMatch(1);
  await rematch([1,0]);
  clients[1].click('pauseGame');
  await until('remote pause', () => coop.el('paneltitle')?.textContent === 'Player paused');
  clients[1].click('quit');
  await until('disconnect', () => coop.el('ending')?.textContent.includes('disconnected'));
  assert.equal(coop.game.career.fighters[0].matches,0,'Practice and a disconnected rematch earn no credit');
  await teardown();

  const host = await party(4,false);
  await until('four-way combat', () => clients.every(c => c.game.state.stage === 'fight' && !c.el('swapTarget').disabled), true);
  const guest = clients[3], original = host.game.state.players[3].target;
  guest.click('swapTarget');
  await until('guest target change', () => clients.every(c => c.game.state.players[3].target !== original), true);
  await reconnect(3);
  guest.click('pauseGame');
  await until('shared pause', () => clients.every(c => !c.el('shade').hidden));
  await reconnect(0);
  assert.ok(clients.every(c=>!c.el('shade').hidden));
  guest.click('resume');
  await until('shared resume', () => clients.every(c => c.el('shade').hidden));
  await finishMatch(0);
  await rematch([0,3,1,2]);
  await finishMatch(1);
  // A delayed vote from the first match must not count towards the next match.
  [...clients[1].sockets][0].send(JSON.stringify({k:'ctrl',rematch:true,matchNo:0}));
  guest.click('teamRematch');
  await until('new vote after rematch', () => host.el('rematchCount')?.textContent.replace(/\s/g,'').includes('1/4'));
  assert.deepEqual(Array.from(host.game.teamMatch.votes),[3]);
  host.click('teamExit');
  await until('room closed', () => clients.slice(1).every(c => !c.sockets.size && c.el('teamRematch')?.disabled));
  for (let i = 1; i < 4; i++) {
    assert.equal(clients[i].el('paneltitle').textContent, i === 1 ? 'Team defeat' : 'Team victory');
    const record = clients[i].game.career.fighters[[0,7,2,3][i]];
    assert.equal(record.matches,0);
    assert.equal(record.wins,0);
  }
  await teardown();
  await party(4,true);
  assert.deepEqual(errors,[]);
  console.log('PASS Team Duel solo, co-op and 4-player rematches, votes, same sockets, fresh builds, guest input, pause, rewards and disconnects');
}

main().catch(e => {console.error(e);process.exitCode=1;}).finally(teardown);
