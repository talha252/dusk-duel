'use strict';
// Run with node test/tutorial07.cjs after rebuilding the v0.8 client.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const progress = 'dusk.tutorial.done.v1', record = 'dusk.duel.survival.v1';
const log = new VirtualConsole();
const errors = [];
log.on('jsdomError', e => errors.push(e.detail || e));
log.on('error', e => errors.push(e));
const {window: w} = new JSDOM(html, {
  url: 'https://duel.invalid/#tutorial/breaker', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: log
});
const el = id => w.document.getElementById(id);
const frames = new Map();
let now = 1000, serial = 0;
w.performance.now = () => now;
w.requestAnimationFrame = f => { frames.set(++serial, f); return serial; };
w.cancelAnimationFrame = id => frames.delete(id);
w.Element.prototype.animate = () => ({});
w.WebSocket = class { constructor() { errors.push(Error('Unexpected network access')); } };
w.localStorage.setItem(record, '12');
w.localStorage.setItem(progress, '{broken');
function done() {
  const raw = w.localStorage.getItem(progress);
  return !raw || raw === '{broken' ? [] : JSON.parse(raw);
}
function frame(count = 1, rate = 1) {
  while (count--) {
    // Keep each frame just over 1/60 s so rounding cannot swallow a key press.
    now += 16.667 / rate;
    for (const [id, f] of [...frames]) if (frames.delete(id)) f(now);
    if (errors.length) throw errors[0];
  }
}
function accessible(id) {
  const btn = el(id);
  return !!btn && !btn.disabled && !btn.closest('[hidden]') && !['game','home','tools'].some(
    block => el(block).inert && el(block).contains(btn));
}
function click(id) {
  el(id)?.closest('.subMenu[hidden]')?.previousElementSibling.click();
  assert.ok(accessible(id), 'Cannot click #' + id);
  el(id).click();
  if (errors.length) throw errors[0];
}
function key(type, code) {
  w.document.dispatchEvent(new w.KeyboardEvent(type, {code, key: code, bubbles: true, cancelable: true}));
}
// Replay demonstrations as physical inputs, including bow release and the two-key breaker chord.
let held = [];
function controls(a = {}) {
  const next = [a.x < 0 && 'KeyA', a.x > 0 && 'KeyD', a.z > 0 && 'KeyW', a.z < 0 && 'KeyS',
    a.atk && 'KeyJ', a.bow && 'KeyK', (a.guard || a.guardTap || a.breaker) && 'KeyF',
    (a.dash || a.breaker) && 'ShiftLeft', a.jump && 'Space', ['KeyQ','KeyE','KeyR'][a.skill]].filter(Boolean);
  for (const code of held) if (!next.includes(code)) key('keyup', code);
  for (const code of next) if (!held.includes(code)) key('keydown', code);
  held = next;
}
async function run() {
  const script = [...w.document.scripts].filter(s => !s.hasAttribute('src')).at(-1);
  // Stub just the renderer. Drive the actual client through its buttons, input handlers and clock.
  const view = w.eval(script.textContent + `
    let draws = 0;
    world = {collision(){}, place(){}, panorama(){}, draw(){ draws++; }};
    () => ({mode, coach, state, solo, format, link, localPause, preference, sparring, homeArena,
            roster, venues, modeNames, drillList, drillExample, draws})
  `);
  w.THREE = {Vector3: class {}};
  await Promise.resolve(); // Let the client's queued invitation check run before interacting.
  const {roster, venues, modeNames, drillList, drillExample} = view();
  assert.equal(el('lesson11').getAttribute('aria-pressed'), 'true');
  assert.equal(w.location.hash, '');
  assert.equal(view().coach, null);
  assert.equal(view().link, null);
  click('closePanel');
  click('practice');
  click('site3');
  click('pick4');
  click('closePanel');
  const selected = () => [view().preference, view().sparring, view().homeArena];
  const original = selected();

  click('how');
  assert.ok(accessible('lesson0'));
  const contains = text => assert.ok(el('panel').textContent.includes(text), 'Missing ' + text);
  contains(drillList[0].title);
  click('tKeys');
  contains('Shift');
  click('tStages');
  for (const [i, venue] of venues.entries()) {
    click('site' + i);
    assert.ok(el('tPlaces').querySelector('article:not([hidden])').textContent.includes(venue.name));
  }
  for (const name of Object.values(modeNames)) contains(name);
  click('tInvite');
  contains('Create match link');
  contains('Join match');
  assert.equal(view().link, null);
  click('tRoster');
  for (const [i, hero] of roster.entries()) {
    click('tHero' + i);
    for (const [j, move] of [...hero.skills.map(m => m.name), hero.finisher].entries()) {
      contains(move);
      assert.ok(accessible('tSkill' + j));
    }
  }
  assert.deepEqual(selected(), original);
  click('tSkill3');
  Object.defineProperties(el('tFilm'), {clientWidth: {value: 480}, clientHeight: {value: 270}});
  assert.equal(el('arena').parentElement, el('tFilm'));
  frame(30);
  const previewDraws = view().draws;
  assert.ok(previewDraws > 0 && el('tDemoCue').textContent);
  click('tPlay');
  frame(5);
  assert.equal(view().draws, previewDraws);
  click('tPlay');
  frame(210);
  assert.ok(view().draws > previewDraws);
  assert.deepEqual(done(), []);
  click('tStart');
  assert.equal(el('arena').parentElement, el('game'));
  assert.equal(frames.size, 1, 'Preview leaked into training');
  assert.equal(view().state.players[0].hero, roster.length - 1);
  assert.equal(drillList[view().coach.index].slot, 3);
  click('coachMenu');
  click('tLearn');
  click('lesson0');
  contains(drillList[0].tip);
  click('tStart');
  assert.equal(view().coach.index, 0);
  const stickTouch = () => el('stick').dispatchEvent(new w.Event('touchstart', {bubbles: true, cancelable: true}));
  assert.equal(stickTouch(), false, 'Holding a stick through completion must suppress the synthetic tap');
  assert.equal(view().state, view().coach.run.g);
  assert.equal(view().link, null);
  assert.equal(view().solo, null);
  frame(10);
  assert.equal(el('coachCue').textContent, view().coach.run.cue);
  const start = view().state.t;
  frame(20);
  const normal = view().state.t;
  click('coachSpeed');
  frame(20);
  const slow = view().state.t - normal;
  assert.ok(slow > 0 && slow < normal - start);
  click('coachSpeed');
  const first = view().coach.run;
  click('coachRetry');
  assert.notEqual(view().coach.run, first);
  assert.equal(view().coach.index, 0);
  click('coachSkip');
  assert.equal(view().coach.index, 1);
  assert.deepEqual(done(), []);
  click('coachMenu');
  assert.ok(accessible('tLearn'));

  function pausedHelp() {
    click('pauseGame');
    const {state, solo} = view();
    const paused = JSON.stringify(state);
    click('showHelp');
    contains('Shift');
    assert.ok(!accessible('tLearn'));
    click('tRoster');
    click('tHero3');
    assert.ok(!accessible('tSkill0') && !accessible('tStart'));
    click('tInvite');
    assert.ok(!accessible('tHost'));
    click('tStages');
    assert.ok(!accessible('site0'));
    frame(10);
    click('closePanel');
    assert.ok(view().localPause);
    assert.equal(JSON.stringify(view().state), paused);
    assert.equal(view().solo, solo);
    click('resume');
    assert.ok(!view().localPause);
    frame(10);
    assert.notEqual(JSON.stringify(view().state), paused);
  }

  click('lesson0');
  click('tStart');
  pausedHelp();
  key('keydown', 'Escape');
  click('quit');
  assert.ok(accessible('lesson0'));
  assert.deepEqual(done(), []);

  function complete(index) {
    const {id} = drillList[index];
    const {coach} = view();
    assert.equal(coach.index, index, id);
    for (let tick = 0; tick < 600 && !accessible('tReturn'); tick++) {
      controls(drillExample(index, tick));
      frame(1, coach.slow ? 0.35 : 1);
    }
    controls();
    assert.ok(coach.run.done && accessible('tReturn'), id + ' did not finish');
    assert.ok(done().includes(id), id + ' was not saved');
  }
  click('lesson0');
  click('tStart');
  complete(0);
  click('tRetry');
  complete(0);
  assert.deepEqual(done(), [drillList[0].id]);
  click('tReturn');
  click('closePanel');
  click('how');
  assert.equal(el('lesson1').getAttribute('aria-pressed'), 'true', 'Reopen at the first unfinished lesson');
  for (let i = 1; i < drillList.length; i++) {
    click(i === 1 ? 'tStart' : 'tNext');
    if (drillList[i].id === 'guard') {
      // Standing still through a hit offers another attempt without awarding credit.
      frame(160);
      assert.ok(view().coach.run.miss && !accessible('tNext'));
      assert.equal(done().length, i);
      click('tSlow');
      assert.ok(view().coach.slow);
    }
    complete(i);
    if (drillList[i].id === 'strike') {
      // A very short touch that ends before the next frame must still register.
      click('tRetry');
      const strike = [...w.document.querySelectorAll('.touchkeys button')].find(b => b.textContent === 'Strike');
      strike.setPointerCapture = () => {};
      strike.onpointerdown({pointerId: 1, preventDefault() {}});
      strike.onpointerup({pointerId: 1});
      frame(100);
      assert.ok(accessible('tReturn') && view().coach.run.done);
      assert.equal(done().length, i + 1);
    }
  }
  contains('All lessons complete');
  click('tReturn');
  click('closePanel');
  assert.equal(view().mode, 'home');
  assert.deepEqual(selected(), original);
  assert.equal(done().length, drillList.length);
  const finished = done();

  // Help during an ordinary match must never replace the duel or change its participants.
  for (const [button, kind] of [['practice','classic'], ['tour','tour'], ['survival','survival']]) {
    click(button);
    click('playSolo');
    frame(15);
    assert.equal(stickTouch(), false, 'A held movement stick must not synthesize a tap');
    const gesture = (node, name) => node.dispatchEvent(new w.Event(name, {bubbles:true, cancelable:true}));
    const strike = el('touch').querySelector('button');
    for (const node of [strike,el('arena'),el('cast0')]) {
      for (let i=0; i<8; i++) assert.equal(gesture(node,'touchstart'),false);
      assert.equal(gesture(node,'dblclick'),false);
      assert.equal(gesture(node,'gesturestart'),false);
    }
    assert.equal(gesture(el('pauseGame'),'touchstart'),true,'Preserve click-based controls');
    assert.equal(gesture(el('how'),'dblclick'),true,'Scope gestures to the fight');
    assert.equal(view().format, kind);
    assert.equal(view().coach, null);
    assert.equal(!!view().solo, kind !== 'classic');
    assert.ok(!accessible('coachRetry'));
    assert.deepEqual(Array.from(view().state.players, p => p.hero), original.slice(0, 2));
    pausedHelp();
    if (kind==='classic') {
      for (let i=0;i<2;i++) {
        frame(170);
        assert.equal(view().state.stage, 'fight');
        view().state.players[1].hp=0;
        frame(195);
      }
      assert.equal(view().mode,'over');
      const pair=Array.from(view().state.players,p=>p.hero);
      assert.equal(el('again').textContent,'Rematch');
      click('again');
      assert.deepEqual(Array.from(view().state.players,p=>p.hero),pair);
      assert.deepEqual(Array.from(view().state.score),[0,0]);
      assert.equal(view().state.stage,'ready');
    }
    click('pauseGame');
    click('quit');
    assert.equal(view().mode, 'home');
    assert.ok(accessible('how'));
    assert.equal(frames.size, 0);
  }
  assert.deepEqual(done(), finished);
  assert.equal(w.localStorage.getItem(record), '12');
  console.log('Bundled tutorial passed:', drillList.length, 'drills, progress, reference, pause and solo modes');
}

run().finally(() => w.close());
