'use strict';
// node test/latency082.cjs
// Exercise the packed game between lobby setup and match results. Use the real
// keyboard, animation frame, snapshot, interpolation, HUD and simulation paths.
// Only drawing and transport are stubs. The loopback suites cover real sockets.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {JSDOM, VirtualConsole} = require('jsdom');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');

let now = 1000;
const errors = [];
function bounds(){
  const source = ['engine','latency'].map(file =>
    fs.readFileSync(path.join(__dirname, '../v08/'+file+'.js'),'utf8')).join('\n;\n');
  const {makeLatencyMeter,createDuel,STEP} = Function(source+';return {makeLatencyMeter,createDuel,STEP}')();
  const meter = makeLatencyMeter([1,2,3]);
  const first = meter.probe(0);
  assert.equal(meter.probe(800), undefined);
  for(const bad of [null, String(first), {}, first-1])meter.accept(1,bad,20);
  meter.accept(0,first,30); // No remote allowance for the host's seat.
  meter.accept(2,first,-1);
  meter.accept(1,first,1001);
  assert.equal(meter.median(100),null);
  meter.accept(1,first,60);
  meter.accept(1,first,500); // A duplicate echo cannot replace the first.
  meter.accept(2,first,120);
  meter.accept(3,first,850);
  assert.equal(meter.median(900),120);
  assert.deepEqual([0,1,2,3].map(i=>meter.ticks(i,900)),[0,0,3,5]);
  const limits=makeLatencyMeter([1,2]);
  const token=limits.probe(0);
  limits.accept(1,token,75);
  limits.accept(2,token,133);
  assert.deepEqual([1,2].map(i=>limits.ticks(i,200)),[0,4]);
  for(let i=1;i<=4;i++){
    const probe=meter.probe(1000*i);
    meter.accept(1,first,1000*i+15);
    meter.accept(1,probe,1000*i+(i===2?530:60));
  }
  assert.equal(meter.median(5900),60,'Isolated spike or stale seat altered the budget');
  assert.equal(meter.median(9100),null);
  assert.equal(meter.ticks(1,9100),0);
  // Same charge, reach, combo input, total duration and damage. Delaying a
  // notice must never add travel or shift the quarter-swing input boundary.
  function strike(budget,feint=-1){
    const d=createDuel([0,1],[],budget);
    d.g.stage='fight';
    const [a,b]=d.g.players;
    a.z=1.5;b.z=-1.5;
    let end=-1;
    for(let i=0;i<80;i++){
      d.tick([{atk:i===0||i===9,guardTap:i===feint},{}]);
      if(end<0&&a.action==='idle')end=i;
    }
    return {end,hp:b.hp,sp:a.sp,z:a.z,feints:d.g.fx.filter(f=>f.type==='feint').length,
      hits:d.g.fx.filter(f=>f.type==='trace').map(f=>Math.round(f.at/STEP))};
  }
  const base=strike(null),capped=strike(()=>5000);
  assert.equal(base.hits.length,2);
  assert.deepEqual(capped,{...base,hits:base.hits.map(i=>i+5)});
  assert.deepEqual(strike(()=>NaN),base);
  assert.deepEqual(strike(()=>5,11),strike(null,11));
  assert.equal(strike(()=>5,11).feints,1);
  assert.equal(strike(()=>5,12).feints,0);
  console.log('PASS host-only timing, sample expiry, per-seat medians, 5-tick cap, combo and feint limits');
}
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
    window.testMatch = (heroes, seat, send, report, host) => {
      world = {draw(){}, place(){}, collision:report};
      teamMatch = link = null;
      if (heroes.length === 4) {
        beginTeam({picks:heroes, seat, host:seat===0, humans:[0,1,2,3], venue:0,
          builds:heroes.map(()=>cleanBuild()), upgraded:false, send});
      } else {
        format='classic'; picks=heroes; link={host, send};
        duelBuilds=heroes.map(()=>cleanBuild()); start(seat);
      }
    };
    window.readState = () => state;
    window.latency = duelLatency;
    window.deliver = (from, packet) => teamMatch ? receiveTeam(from,packet) : receive(packet);
  `);
  return {
    get state() { return w.readState(); },
    effects,
    latency:w.latency,
    begin(heroes, seat, send, host) {
      effects.length = 0;
      w.testMatch(heroes.slice(), seat, send, e => effects.push(e), host);
      assert.equal(w.latency(),null,'A new match retained an old RTT');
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
function wire(players, rtt, jitter, phases) {
  const queues = players.map(() => []);
  const seq = players.map((_,i) => phases ? phases[Number(i!==0)] : i);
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

function trial(players, rtt, jitter, defender, action, alternate=false, phases=null) {
  const {send,step} = wire(players,rtt,jitter,phases);
  const host = players[0], size = players.length / 2, attacker = defender ^ size;
  const hostSeat = Number(size===1 && alternate);
  const heroes = size === 1 ? [0,1] : [2,3,4,5];
  heroes[attacker] = 0; heroes[defender] = 1; // Kaien against Yura in either seat.
  players.forEach((p,i) => p.begin(heroes,i^hostSeat,packet => send(i,packet),i===0));
  host.state.stage = 'fight';
  host.state.players[Math.min(attacker,defender)].z = 1;
  host.state.players[Math.max(attacker,defender)].z = -1;
  const primer=phases?14:10;
  for (let i=0; i<primer; i++) step();
  assert(players.every(p => p.state.stage==='fight'));
  // Delivery is quantized to game frames. A probe and response can each
  // take one extra frame. Jitter contributes another +/- 10 ms each way.
  const latency=host.latency();
  assert(Number.isFinite(latency) && latency>=Math.max(0,rtt-20) && latency<=rtt+54,
    'Incorrect RTT estimate: '+latency);
  assert(players.slice(1).every(p=>p.latency()===null));
  players[attacker^hostSeat].key('KeyJ',true);
  players[attacker^hostSeat].key('KeyJ',false);
  const actor = players[defender^hostSeat];
  const guard = ['guard','late','tooLate'].includes(action);
  // Start the reaction clock from what the defender sees, never host time.
  // Keys pressed between two frames are first sampled on the following frame.
  // Guard at 33, 150 or 300 ms after windup, Dodge at 100 ms after the first
  // impact, Guard + Dodge at 150 ms after the first impact.
  let cue = -1, queued = false;
  const wait = action==='guard' ? 2 : action==='dodge' ? 6 : action==='tooLate' ? 18 : 9;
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
    if(action==='tooLate')assert(landed,'A late guard reversed a hit');
    else if(action==='late')assert.equal(outcome,'parry','Lost 150 ms reaction');
    else assert(!landed,'Guard lost');
  } else {
    assert(landed);
    if (action==='dodge' && defender===hostSeat) assert(queued,'Local dodge did not queue');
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
      if (type==='breaker' && events.length && defender!==hostSeat && rtt===120) {
        // Late token grace should work after 250 ms stun, never reverse damage.
        assert(events[0].at-at>.25 && events[0].at-at<=.4+1e-9);
      }
    }
  }
  return outcome;
}

bounds();
const clients = Array.from({length:4},client);
async function main() {
  await Promise.resolve(); // Finish the application's invitation check.
  for (const size of [2,4]) {
    const players = clients.slice(0,size);
    for (const [rtt,jitter] of [[0,false],[60,false],[120,false],[60,true],[120,true]]) {
      const outcomes = [];
      for (const seat of [0,size/2]) {
        for (const action of ['guard','late','dodge','breaker','tooLate']) {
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
        'guard, dodge, breaker, 300 ms punished. 150 ms guard (host/guest)',outcomes.join('/'));
    }
    // In a duel the host can occupy either slot. In the second lane of a
    // four-human room both fighters are guests, measured independently.
    for(const defender of size===2?[1,0]:[1,3])for(const action of ['late','tooLate']){
      trial(players,120,true,defender,action,true)
    }
    // A faster probe followed by a slower swing and reply exposed a lost
    // tick. Rotate both directions independently and shift the first swing.
    for(let h=0;h<offsets.length;h++)for(let g=0;g<offsets.length;g++){
      try { trial(players,120,true,size/2,'late',false,[h,g]); }
      catch(e) { console.error({size,hostJitter:h,guestJitter:g}); throw e; }
    }
  }
  console.log('PASS 180 trials including reversed seats, guest vs guest and 72 jitter combinations');
}
main().finally(()=>clients.forEach(c=>c.close()));
