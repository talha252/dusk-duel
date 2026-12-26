'use strict';
// python3 test/check05.py lobby084.cjs
// Real relay, directory and packed game. Graphics, frame clock and sign-in are stubbed.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const WS = require('ws');
const origin = process.env.DUEL_TEST_ORIGIN, port = Number(process.env.DUEL_TEST_PORT);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535, 'Use python3 test/check05.py');
const loopback = '127.0.0.1:' + port;
const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const clients = [], errors = [], secrets = new Set();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const total = (report, metric) => report.days.reduce((n, d) => n + d[metric], 0);
let now = 1000;

function client(url = origin, relay = loopback, firstVisit = false) {
  const log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {url, pretendToBeVisual:true, runScripts:'outside-only', virtualConsole:log});
  const frames = new Map(), sockets = new Set(), reports = [];
  let handle = 0, published = false;
  w.requestAnimationFrame = f => { frames.set(++handle, f); return handle; };
  w.cancelAnimationFrame = id => frames.delete(id);
  w.performance.now = () => now;
  w.Element.prototype.animate = () => ({});
  if (!firstVisit) w.localStorage.setItem('dusk.first.v1', '1');
  w.WebSocket = class extends WS {
    constructor(address) {
      const target = new URL(address);
      assert.equal(target.origin, origin.replace(/^https:/, 'wss:'));
      assert.equal(target.pathname, '/duel');
      super('ws://' + relay + '/duel' + target.search, {origin});
      if (relay !== loopback) this.on('error', () => {});
      sockets.add(this);
      this.once('close', () => sockets.delete(this));
      this.on('message', raw => {
        const m = JSON.parse(raw);
        if (m.key) secrets.add(m.key);
        if (m.ticket) secrets.add(m.ticket);
        if (m.op === 'created' || m.op === 'lobby') published = true;
      });
    }
  };
  w.fetch = async (input, options) => {
    try {
      const u = new URL(input, origin);
      assert.equal(u.origin, origin);
      // Guest account boot is unrelated to the directory. Never use a real save.
      if (u.pathname + u.search === '/duel?profile=1') return Response.json({name:null});
      // Match records are private and tested in usage086.cjs.
      if (u.pathname + u.search === '/duel?profile=1&record=1') return Response.json({});
      assert.equal(u.pathname + u.search, '/duel?matches=1');
      assert.equal(options.method, 'POST');
      assert.equal(options.credentials, 'omit');
      const response = await fetch('http://' + loopback + '/duel?matches=1', {
        method:'POST', headers:{...options.headers, Origin:origin}, body:options.body,
        redirect:'error', signal:AbortSignal.timeout(3000)
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      const report = await response.clone().json();
      const raw = JSON.stringify(report);
      for (const secret of secrets) assert.ok(!raw.includes(secret), 'An invitation or seat ticket was published');
      assert.ok(!/"(?:ip|key|ticket|user|name|profile|address|token|session|email|cookie|sdp)":/i.test(raw),
        'Unexpected personal or connection data in public directory');
      // Fighter statistics share the address. Only answers to the lobby's own polls count here.
      if (JSON.parse(options.body).op === 'browse') reports.push(report);
      return response;
    } catch (error) {
      errors.push(error);
      throw error;
    }
  };
  const el = id => w.document.getElementById(id);
  const c = {
    el, reports, sockets, window:w,
    get game() { return w.__lobbyGame(); },
    get published() { return published; },
    click(id) {
      const button = el(id);
      button?.closest('.subMenu[hidden]')?.previousElementSibling.click();
      assert.ok(button && !button.disabled && !button.closest('[hidden]'), 'Cannot click #' + id);
      button.click();
    },
    frame() { for (const [id,f] of [...frames]) { frames.delete(id); f(now); } },
    close() {
      for (const ws of sockets) { ws.onclose = ws.onmessage = null; ws.terminate(); }
      w.close();
    }
  };
  clients.push(c);
  w.eval([...w.document.scripts].at(-1).textContent +
    '\nworld={draw(){},place(){return true},collision(){}};' +
    'window.__lobbyGame=()=>({mode,format,state,route,venues,picks,online:!!link,practice:!!quick?.practice,recording:!!(record||recorder||tally),xp:earnedXP(),guard:!!held.guard,ranked});' +
    'window.__quick=(poll,pause)=>{quickPoll=poll;quickPause=pause};');
  return c;
}

async function until(label, test, advance = false) {
  for (let i=0; i<(advance ? 120 : 500); i++) {
    if (errors.length) throw errors[0];
    if (test()) return;
    if (advance) {
      now += 80;
      clients.forEach(c => c.frame());
    }
    // Keep the relay's real packet limits in effect for every game client.
    await delay(advance ? 17 : 8);
  }
  assert.fail('Timed out waiting for ' + label + ' ' + clients.map(c=>[c.game.mode,c.game.state?.stage]));
}

async function browse(c, live = false) {
  const count = c.reports.length;
  if (count) await until('refresh enabled', () => !c.el('browseRefresh')?.disabled);
  c.click(count ? 'browseRefresh' : 'browse');
  await until('directory response', () => c.reports.length > count && !c.el('browseRefresh').disabled);
  if (live && c.el('liveTab') && c.el('liveTab').getAttribute('aria-pressed') !== 'true') c.click('liveTab');
  const report = c.reports.at(-1);
  const selector = live ? '#liveDuels .liveRoom' : '#openDuels .joinRoom';
  await until('directory cards', () => c.el('panel').querySelectorAll(selector).length ===
    (live ? report.live : report.waiting).length);
  assert.equal(c.el('openTab').querySelector('b').textContent, String(report.waiting.length));
  assert.equal(c.el('liveTab').querySelector('b').textContent, String(report.live.length));
  const rows = [...c.el('matchHistory').querySelectorAll('.dailyRow')];
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.map(row => ({
    date:row.querySelector('time').dateTime,
    started:Number(row.querySelector('span').textContent),
    completed:Number(row.querySelector('span:last-child').textContent)
  })), report.days);
  return report;
}

async function hostRoom(mode, size, hidden) {
  const c = client(), team = mode === 'team';
  c.click(mode === 'classic' ? 'host' : mode);
  if (mode === 'tour') c.click('versusTab');
  if (team) c.click(size === 4 ? 'teamPvP' : 'teamCoop');
  else c.click('site3');
  const toggle = team ? 'teamPrivate' : 'duelPrivate';
  assert.equal(c.el(toggle).checked, false, 'Public by default');
  if (hidden) c.click(toggle);
  if (hidden && !team) {
    for (const id of ['changeMode', 'changeMode', 'soloTab', 'versusTab']) {
      c.click(id);
      if (id !== 'soloTab') assert.equal(c.el(toggle).checked, true, 'Privacy lost after ' + id);
    }
  }
  if (size === 4) c.click('teamUpgrades');
  c.click(team ? 'teamGo' : 'makeInvite');
  await until('host acknowledgement', () => c.published);
  assert.equal(!!c.el(team ? 'teamCode' : 'code')?.value, hidden, 'Only private hosts need a link');
  return c;
}

async function start(players, team) {
  const ready = team ? 'teamReady' : 'ready';
  await until('ready buttons', () => players.every(c => c.el(ready)));
  for (const c of players) c.click(ready);
  await until('match start', () => players.every(c => c.game.mode === 'match'));
  await until('fight', () => players.every(c => c.game.state.stage === 'fight'), true);
}

async function publicMatch(mode, size, title) {
  const team = mode === 'team', tour = mode === 'tour';
  const host = await hostRoom(mode, size, false), players = [host];
  const observer = client(), before = await browse(observer);
  assert.equal(before.live.length, 0);
  for (let i=1; i<size; i++) {
    const guest = client(), report = await browse(guest);
    assert.equal(report.waiting.length, 1);
    const room = report.waiting[0];
    assert.equal(room.mode, mode);
    assert.equal(room.count, size);
    assert.equal(room.filled, i);
    assert.equal(room.venue, team ? 0 : 3);
    assert.equal(room.upgraded, size === 4);
    const join = guest.el('openDuels').querySelector('.joinRoom');
    assert.ok(!join.disabled && !join.closest('[hidden]'));
    assert.equal(join.dataset.room, room.id);
    assert.ok(join.closest('.openRoom').textContent.includes(title));
    join.click();
    await until('direct lobby entry', () => team ? guest.el('teamReady') : guest.el('ready'));
    assert.ok(!guest.el('teamAccept') && !guest.el('acceptInvite'));
    if (tour) {
      assert.equal(guest.el('site3').disabled, true, 'Guest must choose a distinct home arena');
      guest.click('site0');
    }
    players.push(guest);
  }
  const full = await browse(observer);
  assert.equal(full.waiting.length, 0, 'No open seats');
  assert.equal(full.live.length, 0, 'Ready checks are not active matches');
  if (process.env.DUEL_JUDGED) {
    const ready = team ? 'teamReady' : 'ready';
    await until('ready buttons', () => players.every(c => c.el(ready)));
    for (const c of players) c.click(ready);
    await until('server worlds', () => players.every(c => c.game.state?.verified));
    const id = host.game.state.match;
    assert.ok(players.every(c => c.game.state.match === id));
    if (tour) {
      assert.deepEqual(Array.from(host.game.route), [3,0,4,5,6]);
      assert.deepEqual(Array.from(host.game.route), Array.from(players[1].game.route));
    }
    if (team) assert.equal(host.game.state.players.length,4);
    host.game.state.players[0].hp = -42;
    await until('host receives authoritative health', () => host.game.state.players[0].hp>0);
    host.click('pauseGame');
    await until('pause all peers', () => players.every(c => c.el('quit')));
    host.click('resume');
    await until('resume all peers', () => players.every(c => !c.el('quit')));
    const guest = players.at(-1);
    [...guest.sockets][0].terminate();
    await until('hold', () => host.el('reconnect'));
    await until('return', () => players.every(c => !c.el('reconnect') && c.sockets.size===1));
    const time = guest.game.state.t;
    await until('resume ticking', () => players.every(c => c.game.state.t > time));
    assert.ok(players.every(c => c.game.state.match === id));
    players.forEach(c => c.frame());
    host.click('pauseGame');host.click('quit');
    await until('quit', () => players.every(c => !c.sockets.size));
    console.log('PASS judged '+mode+' ('+size+'): verified start, pause, reconnect, recovery and quit');
    return;
  }
  await start(players, team);
  if (tour) {
    for (const c of players) {
      assert.equal(c.game.format, 'tour');
      assert.deepEqual(Array.from(c.game.route).slice(0,3), [3,0,4]);
    }
    const opening = await browse(observer, true);
    assert.equal(opening.live[0].venue, 3, 'Tour starts in the host arena');
    assert.deepEqual(opening.live[0].score, [0,0]);
  }
  // Force a knockout but let both the game and the relay advance normally.
  const knockOut = () => { for (const p of host.game.state.players.slice(team ? 2 : 1)) p.hp = 0; };
  knockOut();
  await until('second round', () => players.every(c =>
    c.game.state.round === 2 && c.game.state.stage === 'fight'), true);
  const running = await browse(observer, true);
  assert.equal(running.waiting.length, 0);
  assert.equal(running.live.length, 1);
  const match = running.live[0];
  assert.equal(match.mode, mode);
  assert.equal(match.venue, tour ? 0 : host.game.route[0]);
  assert.equal(match.count, size);
  assert.equal(match.round, 2);
  assert.deepEqual(match.score, [1,0]);
  assert.ok(Number.isFinite(match.latency) && match.latency >= 0, 'Live round-trip sample');
  const card = observer.el('liveDuels').querySelector('.liveRoom');
  assert.ok(!card.closest('[hidden]'));
  assert.ok(card.textContent.includes(title));
  assert.ok(card.textContent.includes(host.game.venues[match.venue].name));
  assert.equal(card.querySelector('.liveScore b').textContent, '1 – 0');
  assert.equal(card.querySelector('.roomDelay').textContent, match.latency + ' ms');
  assert.equal(observer.sockets.size, 0, 'Viewing live data should not reserve a seat');
  assert.equal(total(running,'started'), total(before,'started') + 1);
  assert.equal(total(running,'completed'), total(before,'completed'));
  if (tour) {
    host.game.state.players[0].hp = 0;
    await until('neutral arena', () => players.every(c =>
      c.game.state.round === 3 && c.game.state.stage === 'fight'), true);
    const decider = await browse(observer, true);
    assert.equal(decider.live[0].venue, 4);
    assert.deepEqual(decider.live[0].score, [1,1]);
    assert.ok(observer.el('liveDuels').textContent.includes(host.game.venues[4].name));
  }
  knockOut();
  await until('results', () => players.every(c => c.game.mode === 'over'), true);
  const done = await browse(observer, true);
  assert.equal(done.waiting.length + done.live.length, 0);
  assert.equal(total(done,'started'), total(before,'started') + 1);
  assert.equal(total(done,'completed'), total(before,'completed') + 1);
  assert.ok(players.every(c => c.sockets.size === 1), 'Results keep rematch sockets, not live listings');
  host.click(team ? 'teamExit' : 'leave');
  await until('room closed', () => players.every(c => !c.sockets.size));
  console.log('PASS', title, 'public join, capacity, ready barrier, live venue, score, delay and completion');
}

async function privateMatches() {
  const observer = client(), before = await browse(observer);
  const solo = await hostRoom('classic', 2, true), coop = await hostRoom('team', 2, true);
  const waiting = await browse(observer);
  assert.equal(waiting.waiting.length + waiting.live.length, 0);
  for (const [host, team] of [[solo,false],[coop,true]]) {
    const guest = client(host.el(team ? 'teamCode' : 'code').value);
    const accept = team ? 'teamAccept' : 'acceptInvite';
    await until('private invitation', () => guest.el(accept));
    guest.click(accept);
    await start([host,guest], team);
  }
  const live = await browse(observer, true);
  assert.equal(live.waiting.length + live.live.length, 0);
  for (const metric of ['started','completed']) assert.equal(total(live,metric), total(before,metric));
  console.log('PASS private Classic and co-op stay outside the browser, live telemetry and daily totals');
}

// Nobody was invited yet, so a host without a connection must not read that the invitation ended.
async function offline() {
  for (const [mode, go, box] of [['host', 'makeInvite', 'duelPrivate'], ['team', 'teamGo', 'teamPrivate']]) {
    for (const hidden of [false, true]) {
      const c = client(origin, '127.0.0.1:1');
      c.click(mode);
      if (mode === 'team') c.click('teamCoop');
      if (hidden) c.click(box);
      c.click(go);
      const notice = hidden ? 'ending' : 'lobbyNotice';
      await until('connection notice', () => c.el(notice)?.textContent);
      assert.match(c.el(notice).textContent, /^Could not reach the (arena|team lobby)\. Check your connection/);
      assert.ok(!c.el('panel').textContent.includes('Duel ended'));
    }
  }
  console.log('PASS hosting without a connection says so, in public and private');
}

// An empty lobby starts unrecorded practice while the public seat remains open.
async function quickMatches() {
  const alone = client(origin, loopback, true), observer = client();
  alone.window.__quick(5000, 40);
  const opening = now;
  alone.click('play'); alone.click('firstSkip');
  await until('practice starts', () => alone.published && alone.game.practice);
  await until('playable practice', () => alone.game.state.stage === 'fight', true);
  assert.ok(now-opening < 30000, 'Simulated time through skipped introduction and warm-up');
  assert.ok(alone.el('quickLeave'));
  assert.equal(alone.game.recording, false);
  assert.equal(alone.game.ranked, false);
  assert.equal(alone.game.online, false);
  assert.notEqual(alone.game.picks[0], alone.game.picks[1]);
  const listed = await browse(observer);
  assert.equal(listed.waiting.length, 1);
  assert.deepEqual([listed.waiting[0].mode, listed.waiting[0].upgraded], ['classic', false]);
  const practice = alone.game.state, xp = alone.game.xp;
  practice.winner = 0; practice.score = [2,0]; practice.stage = 'over';
  await until('next practice', () => alone.game.state !== practice, true);
  assert.equal(alone.game.xp, xp);
  assert.equal(alone.game.recording, false);
  alone.click('pauseGame'); alone.click('repeat');
  assert.equal(alone.game.practice, true);
  assert.equal(alone.game.recording, false);
  alone.click('quickLeave');
  await until('cancelled search', () => !alone.sockets.size && alone.game.mode === 'home');
  const after = await browse(observer);
  assert.deepEqual([after.waiting.length, after.live.length], [0, 0]);
  for (const metric of ['started','completed']) assert.equal(total(after,metric),total(listed,metric));
  await teardown();

  // A failed directory does not need a socket, and solo is an ordinary local match.
  const offline = client();
  offline.window.__quick(5000, 30);
  offline.window.fetch = async () => { throw Error('offline'); };
  offline.click('play');
  await until('offline solo', () => offline.game.mode === 'match');
  assert.equal(offline.game.practice || offline.game.online || offline.game.ranked, false);
  assert.equal(offline.sockets.size, 0);
  assert.equal(offline.game.recording, true);
  await teardown();

  // A stale directory listing gets a single fresh lookup.
  const retry = client(), lookup = retry.window.fetch;
  retry.window.__quick(5000, 40);
  let searches = 0;
  retry.window.fetch = async (url, options) => {
    if (url.includes('matches') && ++searches === 1)
      return Response.json({waiting:[{mode:'classic',count:2,filled:1,upgraded:false,venue:0,id:'a'.repeat(22)}]});
    return lookup(url, options);
  };
  retry.click('play');
  await until('retry opens a new waiting room', () => retry.game.practice && retry.published);
  assert.equal(searches,2);
  retry.click('pauseGame'); retry.click('quit');
  await until('pause cancellation', () => !retry.sockets.size);
  assert.equal(retry.game.state, null);
  retry.window.fetch = async () => Response.json({reason:'version'},{status:409});
  retry.click('play');
  await until('stale version notice', () => retry.el('quickReload'));
  assert.match(retry.el('panel').textContent,/Reload Dusk Duel/);
  assert.equal(retry.sockets.size,0);
  retry.click('quickSolo');
  await until('stale client can play solo', () => retry.game.mode === 'match' && !retry.game.online);
  await teardown();

  // An ordinary public host gets the quick player. Only the quick side readies by itself.
  const host = await hostRoom('classic', 2, false), guest = client();
  guest.window.__quick(5000, 40);
  guest.click('play');
  await until('ready screens', () => host.el('ready') && guest.el('ready'));
  assert.equal(guest.el('paneltitle').textContent, 'Rival found');
  await until('quick ready', () => guest.el('ready').disabled || guest.game.mode === 'match');
  assert.equal(host.game.mode, 'lobby', 'The host still decides when to start');
  host.click('ready');
  await until('match start', () => [host, guest].every(c => c.game.mode === 'match' && c.game.online));
  await teardown();

  // A human can join mid-practice. No held inputs, score or practice auto-rematches follow them.
  const first = client(), second = client();
  for (const c of [first, second]) c.window.__quick(5000, 70);
  first.click('play');
  await until('first room', () => first.published && first.game.practice);
  await until('practice fight', () => first.game.state.stage === 'fight', true);
  first.game.state.score[0] = 1;
  first.window.document.dispatchEvent(new first.window.KeyboardEvent('keydown',{code:'KeyL'}));
  assert.equal(first.game.guard,true);
  second.click('play');
  await until('late ready screens', () => [first, second].every(c => c.el('ready')));
  assert.equal(first.game.guard || first.game.practice, false);
  assert.equal(first.el('quickLeave'), null);
  await until('match start', () => [first, second].every(c => c.game.mode === 'match' && c.game.online));
  assert.equal(String(first.game.route), String(second.game.route));
  assert.deepEqual(Array.from(first.game.state.score),[0,0]);
  for (let round=1; round<=2; round++) {
    await until('round '+round, () => first.game.state.round === round && first.game.state.stage === 'fight',true);
    first.game.state.players[1].hp = 0;
  }
  await until('quick rematch', () => [first,second].every(c => c.game.mode === 'over'),true);
  await delay(110);
  assert.ok([first,second].every(c => !c.el('ready').disabled));
  first.click('ready'); second.click('ready');
  await until('quick rematch start', () => [first,second].every(c => c.game.mode === 'match' && c.game.online));
  await teardown();

  // Both first requests see an empty directory, then both list a waiting room.
  const waiting = [client(),client()];
  let release;
  const both = new Promise(resolve => { release = resolve; });
  for (const c of waiting) {
    c.window.__quick(250, 50);
    const fetch = c.window.fetch;
    c.window.fetch = async (url, options) => {
      const response = await fetch(url, options);
      if (url.includes('matches') && c.reports.length === 1) await both;
      return response;
    };
    c.click('play');
  }
  await until('simultaneous empty searches', () => waiting.every(c => c.reports.length === 1));
  release();
  await until('both hosts posted', () => waiting.every(c => c.published));
  await until('hosts converge', () => waiting.every(c => c.game.mode === 'match' && c.game.online));
  assert.ok(waiting.every(c => c.sockets.size === 1 && !c.game.practice));
  console.log('PASS Play: practice, no progress, cancel, offline, retry, late join, rematch and simultaneous hosts');
}

async function teardown() {
  clients.splice(0).forEach(c => c.close());
  await delay(45);
}
async function main() {
  if(process.env.DUEL_ONLY_QUICK){await quickMatches();assert.deepEqual(errors,[]);return}
  for (const [mode, size, title] of [
    ['classic', 2, 'Classic Duel'], ['tour', 2, 'World Tour'],
    ['team', 2, 'Co-op vs AI'], ['team', 4, 'Team Duel']
  ]) {
    await publicMatch(mode, size, title);
    await teardown();
  }
  if (process.env.DUEL_JUDGED) { assert.deepEqual(errors, []); return; }
  await privateMatches();
  await teardown();
  await offline();
  await teardown();
  await quickMatches();
  await teardown();
  assert.deepEqual(errors, []);
}
main().catch(error => { console.error(error); process.exitCode=1; }).finally(teardown);
