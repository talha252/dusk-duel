'use strict';
// node test/latency082.cjs
// Exercise the packed game between lobby setup and match results. Use the real
// keyboard, animation frame, snapshot, interpolation, HUD and simulation paths.
// Only drawing and transport are stubs. The loopback suites cover real sockets.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {JSDOM, VirtualConsole} = require('jsdom');
const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');

let now = 1000;
const errors = [];
function client() {
  const log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {url:'https://duel.test/', runScripts:'outside-only',
    pretendToBeVisual:true, virtualConsole:log});
  const frames = new Map(), effects = [];
  let id = 0;
  w.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  w.cancelAnimationFrame = key => frames.delete(key);
  w.performance.now = () => now;
  w.Element.prototype.animate = () => ({});
  w.eval([...w.document.scripts].at(-1).textContent + `
    window.testMatch = (heroes, seat, send, report) => {
      world = {draw(){}, place(){}, collision:report};
      teamMatch = link = null;
      if (heroes.length === 4) {
        beginTeam({picks:heroes, seat, host:seat===0, humans:[0,1,2,3], venue:0,
          builds:heroes.map(()=>cleanBuild()), upgraded:false, send});
      } else {
        format='classic'; picks=heroes; link={host:seat===0, send};
        duelBuilds=heroes.map(()=>cleanBuild()); start(seat);
      }
    };
    window.readState = () => state;
    window.deliver = (from, packet) => teamMatch ? receiveTeam(from,packet) : receive(packet);
  `);
  return {
    get state() { return w.readState(); },
    effects,
    begin(heroes, seat, send) {
      effects.length = 0;
      w.testMatch(heroes.slice(), seat, send, e => effects.push(e));
    },
    deliver: w.deliver,
    key(code, down) {
      w.document.getElementById('arena').dispatchEvent(new w.KeyboardEvent(down?'keydown':'keyup',
        {code, bubbles:true, cancelable:true}));
    },
    frame() {
      for (const [key,fn] of [...frames]) { frames.delete(key); fn(now); }
    },
    close: () => w.close()
  };
}

// Repeatable one-way jitter, in ms. Serialize immediately so a delayed snapshot
// cannot accidentally observe a later HP, stun ID or outcome by reference.
const offsets = [0,8,-6,10,-8,-4];
function wire(players, rtt, jitter) {
  const queues = players.map(() => []);
  const seq = players.map((_,i) => i);
  function send(from, packet) {
    const q = queues[from];
    const delay = rtt/2 + (jitter ? offsets[seq[from]++ % offsets.length] : 0);
    q.push({due:Math.max(now + delay, q.at(-1)?.due ?? 0), json:JSON.stringify(packet)});
    return true;
  }
  function step() {
    // Deliver packets before each 60 Hz frame. Even on a zero-delay link, the
    // remote peer first acts on a packet on its next frame.
    now += 16.666667;
    queues.forEach((q,from) => {
      while (q.length && q[0].due <= now) {
        const {json} = q.shift();
        const recipients = from === 0 ? players.slice(1) : [players[0]];
        for (const to of recipients) to.deliver(from, JSON.parse(json));
      }
    });
    for (const player of players) player.frame();
    if (errors.length) throw errors[0];
  }
  return {send, step};
}

function trial(players, rtt, jitter, defender, action) {
  const {send,step} = wire(players,rtt,jitter);
  const host = players[0], seat = players.length / 2, attacker = seat - defender;
  const heroes = seat === 1 ? [0,1] : [0,2,1,3];
  heroes[attacker] = 0; heroes[defender] = 1; // Kaien against Yura in either seat.
  players.forEach((p,i) => p.begin(heroes,i,packet => send(i,packet)));
  host.state.stage = 'fight';
  host.state.players[0].z = 1;
  host.state.players[seat].z = -1;
  for (let i=0; i<10; i++) step();
  assert(players.every(p => p.state.stage==='fight'));
  players[attacker].key('KeyJ',true);
  players[attacker].key('KeyJ',false);
  const actor = players[defender];
  const guard = action==='guard' || action==='late';
  // Start the reaction clock from what the defender sees, never host time.
  // Keys pressed between two frames are first sampled on the following frame.
  // Guard at 33 or 150 ms after windup, Dodge at 100 ms after the first
  // impact, Guard + Dodge at 150 ms after the first impact.
  let cue = -1, queued = false;
  const wait = action==='guard' ? 2 : action==='dodge' ? 6 : 9;
  for (let i=0; i<55; i++) {
    step();
    const seen = actor.state.players;
    if (cue<0 && (guard ? seen[attacker].action==='swing' : seen[defender].hitStun)) cue = i;
    if (cue>=0 && i===cue+wait-1) {
      if (action!=='dodge') actor.key('KeyL',true);
      if (!guard) {
        actor.key('ShiftLeft',true);
        actor.key('ShiftLeft',false);
        actor.key('KeyL',false);
      }
    }
    queued ||= host.state.players[defender].dodgeQueued;
  }
  assert(cue>=0,'Defender never saw attack');
  const contacts = host.effects.filter(e=>e.type==='trace');
  assert.equal(contacts.length,1);
  const {outcome,at} = contacts[0], landed = outcome==='hit';
  if (guard) {
    assert(['block','parry','hit'].includes(outcome));
    // At 120 ms RTT a remote 150 ms reaction can arrive after contact.
    // Report that boundary without requiring a host advantage in future builds.
    if (!defender || rtt<=60 || action==='guard') assert(!landed,'Guard lost');
  } else {
    assert(landed);
    if (action==='dodge' && !defender) assert(queued,'Local dodge did not queue');
  }
  for (const p of players) {
    const target = p.state.players[defender];
    assert.equal(target.hp,landed?77:100);
    if (guard) assert.equal(target.action,'guard','Held guard was dropped');
    assert.deepEqual(p.effects.filter(e=>e.type==='trace').map(e=>e.outcome),[outcome]);
    assert.equal(target.breakCd>0,action==='breaker');
    for (const type of ['dash','breaker']) {
      const events = p.effects.filter(e=>e.type===type && e.i===defender);
      assert.equal(events.length,Number(type==='dash' ? action==='dodge' : action==='breaker'));
      if (type==='breaker' && events.length && defender && rtt===120) {
        // Late token grace should work after 250 ms stun, never reverse damage.
        assert(events[0].at-at>.25 && events[0].at-at<=.4+1e-9);
      }
    }
  }
  return outcome;
}

const clients = Array.from({length:4},client);
async function main() {
  await Promise.resolve(); // Finish the application's invitation check.
  for (const size of [2,4]) {
    const players = clients.slice(0,size);
    for (const [rtt,jitter] of [[0,false],[60,false],[120,false],[60,true],[120,true]]) {
      const outcomes = [];
      for (const seat of [0,size/2]) {
        for (const action of ['guard','late','dodge','breaker']) {
          try {
            const result = trial(players,rtt,jitter,seat,action);
            if (action==='late') outcomes.push(result);
          } catch (e) {
            console.error({size,rtt,jitter,seat,action});
            throw e;
          }
        }
      }
      console.log('PASS',size===2?'1v1':'2v2',rtt+' ms RTT',jitter?'with jitter':'fixed',
        'guard, dodge, breaker. 150 ms guard (host/guest)',outcomes.join('/'));
    }
  }
}
main().finally(()=>clients.forEach(c=>c.close()));
