'use strict';
// python3 test/check05.py usage086.cjs
// Real relay endpoint and packed game. Game packets travel over a simulated 60 ms line with jitter.
// Every report must equal two independent logs: the keys pressed here and the host's own combat events.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const origin = process.env.DUEL_TEST_ORIGIN, port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const errors = [], pending = new Set();
let now = 1000, seed = 20261224;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const settled = async () => { while (pending.size) await Promise.all(pending); await new Promise(setImmediate); };

function client(choice = 'on') {
  const log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {url:origin + '/', runScripts:'outside-only', pretendToBeVisual:true, virtualConsole:log});
  const frames = new Map(), sent = [];
  let id = 0;
  if (choice) w.localStorage.setItem('dusk.statistics.v1', choice);
  w.Math.random = random; // Bots and probes follow the same seed, so every run plays the same matches.
  w.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  w.cancelAnimationFrame = key => frames.delete(key);
  w.performance.now = () => now;
  w.Element.prototype.animate = () => ({});
  w.fetch = (input, options) => {
    const {pathname, search} = new URL(input, origin);
    if (search === '?profile=1') return Promise.resolve(Response.json({name:null}));
    assert.equal(pathname + search, '/duel?matches=1');
    assert.equal(options.method, 'POST');
    assert.equal(options.credentials, 'omit');
    const body = JSON.parse(options.body);
    if (body.op === 'played') { assert.equal(options.keepalive, true); sent.push(body); }
    const job = fetch('http://127.0.0.1:' + port + pathname + search, {method:'POST', body:options.body,
      headers:{...options.headers, Origin:origin}}).then(r => { assert.equal(r.status, 200); return r; });
    pending.add(job); job.catch(e => errors.push(e)).finally(() => pending.delete(job));
    return job;
  };
  w.eval([...w.document.scripts].at(-1).textContent +
    '\nworld={draw(){},place(){return true},collision(){},portraits:()=>[]};window.run=code=>eval(code);');
  const run = w.run, el = id => w.document.getElementById(id);
  const c = {w, run, el, sent, pressed:{}, get state() { return run('state'); }, get mode() { return run('mode'); },
    frame() { for (const [key, fn] of [...frames]) { frames.delete(key); fn(now); } },
    // Log a press only if the player could see a fight and was still standing.
    note(name) {
      const s = c.state, p = s.players[run('me')];
      if (run('playing()') && s.stage === 'fight' && p.hp > 0 && (name !== 'breaker' || p.hitStun))
        c.pressed[name] = (c.pressed[name] || 0) + 1;
    },
    key(code, down, name) {
      if (down && name) c.note(name);
      el('arena').dispatchEvent(new w.KeyboardEvent(down ? 'keydown' : 'keyup', {code, bubbles:true, cancelable:true}));
    },
    tap(index, name) {
      const b = w.document.querySelectorAll('.touchkeys button')[index];
      b.setPointerCapture = () => {};
      c.note(name);
      b.dispatchEvent(new w.Event('pointerdown', {bubbles:true, cancelable:true}));
      b.dispatchEvent(new w.Event('pointerup', {bubbles:true}));
    },
    close: () => w.close()};
  return c;
}

const offsets = [0, 8, -6, 10, -8, -4];
function connect(players) {
  const queues = players.map(() => []), seq = players.map((_, i) => i);
  return {
    send(from, packet) {
      const q = queues[from];
      q.push({due:Math.max(now + 30 + offsets[seq[from]++ % offsets.length], q.at(-1)?.due ?? 0), json:JSON.stringify(packet)});
      return true;
    },
    step() {
      now += 1000 / 60;
      queues.forEach((q, from) => {
        while (q.length && q[0].due <= now) {
          const packet = JSON.parse(q.shift().json);
          for (const to of from ? [players[0]] : players.slice(1)) {
            to.w.incoming = packet;
            to.run('teamMatch?receiveTeam(' + from + ',window.incoming):receive(window.incoming)');
          }
        }
      });
      for (const p of players) p.frame();
      if (errors.length) throw errors[0];
    }
  };
}

// Mash the controls. Some players use keys, some the touch buttons.
const keys = [['KeyJ', 'strike'], ['KeyF', 'guard'], ['ShiftLeft', 'dodge'], ['Space', 'jump'], ['KeyK'], ['KeyQ'], ['KeyE'], ['KeyR'], ['KeyW'], ['KeyA'], ['KeyD']];
function mash(c, touch) {
  c.down ??= new Map();
  for (const [code, left] of c.down) if (left <= 0) { c.key(code, false); c.down.delete(code); } else c.down.set(code, left - 1);
  if (random() > .13) return;
  // Half of the time a stunned player tries the combo breaker.
  if (c.state.stage === 'fight' && c.state.players[c.run('me')].hitStun && random() < .5) {
    for (const code of ['KeyF', 'ShiftLeft']) { c.key(code, false); c.down.delete(code); }
    c.key('KeyF', true, 'guard'); c.key('ShiftLeft', true, 'dodge'); c.note('breaker');
    c.key('KeyF', false); c.key('ShiftLeft', false);
    return;
  }
  const [code, name] = keys[Math.floor(random() * keys.length)];
  if (touch && name) { c.tap({strike:0, guard:2, dodge:3, jump:4}[name], name); return; }
  if (c.down.has(code)) return;
  c.key(code, true, name);
  if (code === 'ShiftLeft' && c.down.has('KeyF') || code === 'KeyF' && c.down.has('ShiftLeft')) c.note('breaker');
  // Hold the bow long enough for some full draws, and Guard long enough to block.
  c.down.set(code, code === 'KeyK' ? 25 + Math.floor(random() * 65) : code === 'KeyW' || code === 'KeyF' ? 40 : Math.floor(random() * 20));
}

// Read every event the host's engine creates, at the tick it happens.
function record(host) {
  const events = new Map(), sim = host.run('sim'), tick = sim.tick;
  sim.tick = inputs => { tick(inputs); for (const f of sim.g.fx) if (!events.has(f.id)) events.set(f.id, {...f}); };
  return events;
}
function expected(c, events, seat, uses) {
  const want = {...c.pressed}, add = k => want[k] = (want[k] || 0) + 1;
  for (const f of events.values()) {
    if (f.type === 'hit' && f.source === seat) add('arrows');
    if (f.i !== seat) continue;
    if (f.type === 'trace' && (f.outcome === 'hit' || f.outcome === 'heavy')) add('cuts');
    if (f.type === 'loose' && f.charge !== undefined) add(f.charge < 1 ? 'quick' : 'full');
    for (const [type, name] of [['block', 'blocks'], ['parry', 'parries'], ['perfect', 'perfect'], ['breaker', 'escapes']]) if (f.type === type) add(name);
  }
  uses.forEach((n, i) => { if (n) want['skill' + (i + 1)] = n; });
  return want;
}

const seen = {};
function match(players, {heroes, humans = heroes.map((_, i) => i), upgraded = false, hostSeat = 0}) {
  const line = connect(players), team = heroes.length === 4;
  const seats = players.map((_, i) => team ? humans[i] : i ^ hostSeat);
  players.forEach((c, i) => {
    c.pressed = {}; c.sent.length = 0; c.down = new Map();
    c.w.config = {heroes:heroes.slice(), seat:seats[i], humans, upgraded, host:i === 0, send:p => line.send(team ? seats[i] : i, p)};
    c.run(team ?
      'link=null;beginTeam({picks:config.heroes,seat:config.seat,host:config.host,humans:config.humans,venue:0,builds:config.heroes.map(()=>cleanBuild()),upgraded:config.upgraded,send:config.send})' :
      'teamMatch=null;solo=null;format="classic";upgraded=config.upgraded;picks=config.heroes;link={host:config.host,send:config.send,close(){}};duelBuilds=[0,1].map(()=>cleanBuild());start(config.seat)');
  });
  const host = players[0], events = record(host);
  // Put the fighters within reach and end each round after six seconds.
  let round = 0, busy = 0;
  for (let i = 0; !players.every(c => c.mode === 'over'); i++) {
    assert.ok(i < 9000, 'The match never ended');
    const g = host.state;
    if (g.round !== round) { round = g.round; busy = 0; }
    if (host.mode === 'match' && g.stage === 'fight') {
      if (!busy) for (const p of g.players) p.z = p.z > 0 ? 1.4 : -1.4;
      if (++busy === 360) { g.players[random() < .5 ? 0 : g.players.length - 1].hp -= 9; g.clock = .001; }
    }
    players.forEach((c, i) => { if (c.mode === 'match') mash(c, i % 2 === 1); });
    line.step();
  }
  const g = host.state, blue = g.winner;
  if (blue === -1) return null;
  players.forEach((c, i) => {
    const seat = seats[i];
    assert.equal(c.sent.length, 1, 'One report per player and match');
    const {op, counts, seconds, ...rest} = c.sent[0], want = expected(c, events, seat, g.players[seat].uses);
    assert.deepEqual(counts, want);
    assert.deepEqual(rest, {release:c.run('gameVersion'), fighter:heroes[seat], rival:team ? null : heroes[1 - seat], mode:team ? 'team' : 'classic',
      person:team ? humans.some(h => h >> 1 !== seat >> 1) : true, upgraded, won:blue === (team ? seat >> 1 : seat), touch:i % 2 === 1});
    assert.ok(Math.abs(seconds - g.t) <= 1);
    for (const k in counts) seen[k] = (seen[k] || 0) + counts[k];
  });
  return players.map(c => c.sent[0]);
}

async function online() {
  const four = Array.from({length:4}, () => client()), reports = [];
  await settled();
  for (let n = 0; n < 8; n++)
    reports.push(...match(four.slice(0, 2), {heroes:[n % 8, (n + 3) % 8], hostSeat:n >> 1 & 1, upgraded:n === 5}) || []);
  for (const humans of [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1]])
    reports.push(...match(four.slice(0, humans.length), {heroes:[0, 1, 2, 3].map(i => (i + reports.length) % 8), humans}) || []);
  for (const k of ['strike', 'guard', 'dodge', 'jump', 'breaker', 'skill1', 'skill2', 'skill3', 'quick', 'full', 'cuts', 'arrows', 'blocks', 'parries', 'escapes'])
    assert.ok(seen[k] > 0, 'The mashing never produced: ' + k);
  if (process.env.SHOW) console.log(JSON.stringify(seen));
  console.log('PASS', reports.length, 'reports from hosts and guests match the pressed keys and the host’s combat log');
  await settled();
  // The relay added up the same numbers.
  const {releases} = await (await fetch('http://127.0.0.1:' + port + '/duel?matches=1', {method:'POST', body:'{"op":"totals"}',
    headers:{'Content-Type':'application/json', Origin:origin}})).json();
  const rows = releases[reports[0].release], total = k => Object.values(rows).reduce((n, row) => n + row[k], 0);
  assert.equal(total('matches'), reports.length);
  assert.equal(total('wins'), reports.filter(r => r.won).length);
  assert.equal(total('seconds'), reports.reduce((n, r) => n + r.seconds, 0));
  for (const k in seen) assert.equal(total(k), seen[k], k);
  console.log('PASS the relay stored exactly these totals');
  four.forEach(c => c.close());
}

function play(c, limit = 9000) {
  for (let i = 0; c.mode === 'match' && i < limit; i++) { now += 1000 / 60; c.frame(); if (errors.length) throw errors[0]; }
}
const knockOut = (c, loser) => {
  for (let i = 0; c.mode === 'match' && i < 6; i++) {
    for (let n = 0; c.state.stage !== 'fight' && c.mode === 'match' && n < 900; n++) { now += 1000 / 60; c.frame(); }
    if (c.mode === 'match') { c.state.players[loser].hp = 0; for (let n = 0; c.mode === 'match' && c.state.stage !== 'ready' && n < 900; n++) { now += 1000 / 60; c.frame(); } }
  }
};
async function alone() {
  // First result: a notice and nothing sent. The next match counts.
  const c = client(null);
  await settled();
  c.run('setup("classic")'); c.el('playSolo').click(); knockOut(c, 1);
  assert.equal(c.mode, 'over');
  assert.deepEqual(c.sent, []);
  const notice = c.el('panel').querySelector('.statsNotice');
  assert.match(notice.textContent, /From your next match on.*Solo and private matches count too\. No names or accounts\./);
  assert.ok(notice.querySelector('.countMe').checked);
  c.el('again').click(); knockOut(c, 0);
  assert.equal(c.sent.length, 1);
  assert.ok(!c.el('panel').querySelector('.statsNotice'), 'The notice shows once');
  const {mode, person, won, rival, touch} = c.sent[0];
  assert.deepEqual({mode, person, won, rival, touch}, {mode:'classic', person:false, won:false, rival:c.run('sparring'), touch:false});
  // Survival and World Tour count each fight.
  for (const kind of ['survival', 'tour']) {
    c.sent.length = 0;
    c.run('menu();setup("' + kind + '")'); c.el('playSolo').click(); knockOut(c, 1);
    assert.deepEqual(c.sent.map(r => [r.mode, r.person, r.won]), [[kind, false, true]]);
    c.el('again').click(); knockOut(c, 1);
    assert.equal(c.sent.length, 2);
    assert.notEqual(c.sent[1].rival, c.sent[0].rival);
  }
  // Draws, lessons, matches left early and a switched-off browser send nothing.
  c.sent.length = 0;
  c.run('menu();setup("survival")'); c.el('playSolo').click();
  for (let n = 0; c.state.stage !== 'fight' && n < 900; n++) { now += 1000 / 60; c.frame(); }
  c.state.players.forEach(p => p.hp = 0);
  const run = c.run('sim');
  for (let n = 0; c.run('sim') === run && n < 900; n++) { now += 1000 / 60; c.frame(); }
  assert.notEqual(c.run('sim'), run, 'A draw repeats the fight');
  c.run('menu()');
  c.run('launchDrill(1)'); play(c, 400);
  c.run('menu();setup("classic")'); c.el('playSolo').click(); play(c, 400); c.run('menu()');
  assert.deepEqual(c.sent, []);
  c.run('openTutorial("invite")');
  const box = c.el('panel').querySelector('.countMe');
  assert.ok(box.checked);
  box.click();
  assert.equal(c.w.localStorage.getItem('dusk.statistics.v1'), 'off');
  c.run('menu();setup("classic")'); c.el('playSolo').click(); knockOut(c, 1);
  assert.equal(c.mode, 'over');
  assert.deepEqual(c.sent, []);
  c.close();
  console.log('PASS notice before the first report, solo modes, and silence for draws, lessons, early exits and the switch');
}

async function board() {
  const c = client('on'), row = (matches, wins, extra) => ({matches, wins, seconds:matches * 50, touch:matches / 2,
    ...Object.fromEntries(['strike', 'guard', 'dodge', 'jump', 'breaker', 'skill1', 'skill2', 'skill3', 'quick', 'full', 'cuts', 'arrows', 'blocks', 'parries', 'perfect', 'escapes'].map(k => [k, matches])),
    rivals:Array.from({length:8}, () => [0, 0]), ...extra});
  const rivals = Array.from({length:8}, (_, i) => i === 1 ? [25, 20] : i === 2 ? [15, 1] : [0, 0]);
  const releases = {
    'v0.8.6':{'0-classic-person-balanced':row(30, 12, {strike:660, rivals}), '0-tour-person-balanced':row(10, 9), '1-classic-person-balanced':row(40, 30),
      '2-classic-person-balanced':row(19, 19), '3-team-person-balanced':row(20, 5), '0-classic-person-upgraded':row(500, 500), '0-survival-computer-upgraded':row(100, 80)},
    'v0.10.0':{'4-classic-computer-upgraded':row(20, 10)}, 'v0.11.0':{'4-classic-computer-upgraded':row(19, 10)}};
  const real = c.w.fetch;
  c.w.fetch = (input, options) => options.body === '{"op":"totals"}' ? Promise.resolve(Response.json({releases})) : real(input, options);
  await settled();
  c.run('browseDuels(true)');
  for (let i = 0; !c.el('statsKind') && i < 50; i++) await settled();
  const rows = () => [...c.el('fighterTotals').querySelectorAll('summary')].map(s => [...s.children].map(x => x.textContent).join(' '));
  assert.deepEqual([...c.el('statsRelease').options].map(o => o.value), ['v0.10.0', 'v0.8.6'], 'Newest version with enough matches first');
  assert.deepEqual(rows(), ['Talha 20 50%']);
  const pick = (id, value) => { c.el(id).value = value; c.el(id).dispatchEvent(new c.w.Event('change', {bubbles:true})); };
  pick('statsRelease', 'v0.8.6');
  assert.deepEqual([...c.el('statsKind').options].map(o => o.value), ['duel', 'team', 'gear', 'cpu']);
  pick('statsKind', 'duel');
  assert.deepEqual(rows(), ['Yura 40 75%', 'Kaien 40 53%'], 'Both duel modes add up, 19 matches stay hidden');
  const kaien = c.el('fighterTotals').querySelectorAll('details')[1].textContent;
  assert.match(kaien, /Strike17Sword hits1\.0/);
  assert.match(kaien, /Won against Yura 80%$/);
  pick('statsKind', 'team');
  assert.deepEqual(rows(), ['Merve 20 25%']);
  pick('statsKind', 'cpu');
  assert.deepEqual(rows(), ['Kaien 100 80%']);
  c.run('drawFighterStats({})');
  assert.match(c.el('fighterTotals').textContent, /^FightersA fighter appears after 20 finished matches\./);
  c.w.fetch = () => Promise.resolve(new Response('', {status:503}));
  c.el('browseRefresh').disabled = false; c.el('browseRefresh').click();
  for (let i = 0; i < 5; i++) await settled();
  assert.match(c.el('fighterTotals').textContent, /unavailable right now/);
  c.close();
  console.log('PASS Live stats groups, versions, minimum matches, averages, pairings and an unreachable relay');
}

async function main() {
  await online();
  await alone();
  await board();
  assert.deepEqual(errors, []);
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => process.exit());
