'use strict';
// Run with node test/first096.cjs after rebuilding the v0.8 client.
// The first lesson as a new player meets it: the offer, the three steps with real key presses, and the way out.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '../work/v08/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const asked = 'dusk.first.v1', progress = 'dusk.tutorial.done.v1';

async function player(saves = {}) {
  const errors = [], frames = new Map(), log = new VirtualConsole();
  log.on('jsdomError', e => errors.push(e.detail || e));
  log.on('error', e => errors.push(e));
  const {window: w} = new JSDOM(html, {
    url: 'https://duel.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: log
  });
  let now = 1000, serial = 0, held = [];
  w.performance.now = () => now;
  w.requestAnimationFrame = f => { frames.set(++serial, f); return serial; };
  w.cancelAnimationFrame = id => frames.delete(id);
  w.Element.prototype.animate = () => ({});
  w.fetch = () => Promise.reject(Error('offline'));
  for (const [key, value] of Object.entries(saves)) w.localStorage.setItem(key, value);
  const view = w.eval([...w.document.scripts].at(-1).textContent + `
    world = {collision(){}, place(){}, panorama(){}, draw(){}};
    () => ({mode, coach, quick, state, format, firstSteps, drillExample})
  `);
  await Promise.resolve();
  const el = id => w.document.getElementById(id);
  const key = (type, code) => w.document.dispatchEvent(new w.KeyboardEvent(type, {code, key: code, bubbles: true, cancelable: true}));
  const c = {
    w, el, view,
    text: () => el('panel').textContent,
    click(id) {
      const b = el(id);
      b?.closest('.subMenu[hidden]')?.previousElementSibling.click();
      assert.ok(b && !b.disabled && !b.closest('[hidden]'), 'Cannot click #' + id);
      b.click();
      if (errors.length) throw errors[0];
    },
    controls(a = {}) {
      const next = [a.atk && 'KeyJ', a.guard && 'KeyF'].filter(Boolean);
      for (const code of held) if (!next.includes(code)) key('keyup', code);
      for (const code of next) if (!held.includes(code)) key('keydown', code);
      held = next;
    },
    escape: () => key('keydown', 'Escape'),
    // Play the current step until its result appears.
    play(input) {
      const {coach} = view();
      for (let t = 0; t < 1200 && view().mode === 'match'; t++) {
        c.controls(input(t));
        now += 16.667 / (coach.slow ? .35 : 1);
        for (const [id, f] of [...frames]) if (frames.delete(id)) f(now);
        if (errors.length) throw errors[0];
      }
      c.controls();
      assert.equal(view().mode, 'over');
    },
    solve() {
      const {coach, firstSteps, drillExample} = view(), {index, riposte} = firstSteps[coach.first.step];
      c.play(t => drillExample(index, t, riposte));
    },
    done: () => JSON.parse(w.localStorage.getItem(progress) || '[]')
  };
  return c;
}

async function run() {
  // Play, learn, fail once, finish and go on to the match that was asked for.
  const a = await player();
  assert.ok(a.el('shade').hidden, 'The title screen opens as before');
  a.click('play');
  assert.ok(a.text().includes('Learn in one minute'));
  assert.equal(a.view().quick, null);
  a.click('firstLearn');
  assert.equal(a.view().coach.first.step, 0);
  assert.ok(!a.el('coachSkip'), 'A step cannot be skipped by itself');
  a.solve();
  assert.deepEqual(a.done(), ['strike']);
  assert.ok(a.text().includes('2 of 3'));
  a.click('firstNext');
  assert.ok(a.view().coach.slow, 'Defense starts in slow motion');
  a.play(() => ({}));
  assert.ok(a.text().includes('Try again') && a.text().includes('2 of 3'));
  assert.deepEqual(a.done(), ['strike']);
  a.click('firstNext');
  a.click('coachRetry');
  assert.equal(a.view().coach.first.step, 1, 'Retry stays in the lesson');
  a.solve();
  assert.ok(a.text().includes('3 of 3') && a.text().includes('Parry and counter'));
  a.click('firstNext');
  a.play(t => ({guard: t >= 115}));
  assert.ok(a.text().includes('let go of Guard'), 'A parry without a strike is not enough');
  a.click('firstNext');
  a.solve();
  assert.deepEqual(a.done(), ['strike', 'guard', 'parry']);
  assert.ok(a.text().includes('Guard stops a strike, a late Guard parries it, and a feint or a skill opens a Guard.'));
  a.click('firstPlay');
  assert.ok(a.view().quick, 'The match that was asked for');
  assert.equal(a.view().coach, null);
  a.click('closePanel');
  a.click('play');
  assert.ok(a.view().quick, 'Never asked twice');
  a.w.close();

  // Declining goes straight on, and the answer is kept for the next visit.
  const b = await player();
  b.click('survival');
  b.click('firstSkip');
  assert.equal(b.view().format, 'survival');
  assert.ok(b.el('playSolo'));
  const saves = {[asked]: b.w.localStorage.getItem(asked)};
  b.w.close();
  const again = await player(saves);
  again.click('practice');
  assert.ok(again.el('playSolo'));
  again.w.close();

  // Leaving in the middle, from the bar or from the pause menu, also leads to the match.
  for (const leave of [c => c.click('coachMenu'), c => { c.escape(); c.click('quit'); }]) {
    const c = await player();
    c.click('tour');
    c.click('firstLearn');
    leave(c);
    assert.equal(c.view().format, 'tour');
    assert.equal(c.view().coach, null);
    assert.ok(c.el('playSolo'));
    c.w.close();
  }

  // Someone who played before the lesson existed is not new.
  const match = JSON.stringify({v: 1, fighters: [{xp: 60, matches: 1, wins: 0}]});
  for (const old of [{'dusk.career.v1': match}, {[progress]: '["move"]'}, {'dusk.duel.survival.v1': '3'}]) {
    const c = await player(old);
    c.click('practice');
    assert.ok(c.el('playSolo'), JSON.stringify(old));
    c.w.close();
  }
  console.log('First lesson passed: the offer, three steps with retries, skipping, leaving and returning players');
}

run().catch(e => { console.error(e); process.exit(1); }).then(() => process.exit(0));
