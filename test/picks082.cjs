'use strict';
// Run with node test/picks082.cjs after rebuilding the client.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '../dist/index.html'), 'utf8')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
  .replace(/<script>!\s*\/\*\*[\s\S]*?<\/script>/, '')
  .replace(/src="data:image\/[^"]+"/gi, 'src=""');
const errors = [], log = new VirtualConsole();
log.on('jsdomError', e => errors.push(e.detail || e));
log.on('error', e => errors.push(e));
const {window: w} = new JSDOM(html, {
  url: 'https://duel.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: log
});
w.requestAnimationFrame = () => 1;
w.localStorage.setItem('dusk.first.v1', '1'); // Not a first visit. first096.cjs covers that.
w.Element.prototype.animate = () => ({});
const view = w.eval([...w.document.scripts].at(-1).textContent + `
  world = {draw(){}, place(){}, collision(){}};
  function coldLobby(events,tour) {
    mode='lobby';
    faces=roster.map(()=>null);
    for (const i of roster.keys()) Object.defineProperty(faces,i,{get(){
      events.push(i);
      return 'data:image/jpeg;base64,AA=='
    }});
    modal('Choose your fighter',chooseMarkup(),null);
    if(tour)pan={};
    chooser(()=>events.push('pick'));
    return pan
  }
  () => ({roster, picks, state, demo, mode, finish, coldLobby, hideModal, career:readCareer()})
`);
const el = id => w.document.getElementById(id);
function click(id) {
  const b = el(id);
  b?.closest('.subMenu[hidden]')?.previousElementSibling.click();
  assert.ok(b && !b.disabled && !b.closest('[hidden]'), 'Cannot click #' + id);
  b.click();
  if (errors.length) throw errors[0];
}
function rival(id, hero) {
  el(id).value = String(hero);
  el(id).dispatchEvent(new w.Event('change'));
  assert.equal(el(id).value, String(hero));
}
function leave() {
  click('pauseGame');
  click('quit');
  assert.equal(view().mode, 'home');
}
function teamAs(hero) {
  click('team');
  click('teamHero' + hero);
  click('teamGo');
  assert.equal(view().state.players[0].hero, hero);
  leave();
}
function match(hero, rival) {
  const {picks, state, roster, mode} = view();
  assert.equal(mode, 'match');
  assert.deepEqual([...picks], [hero, rival]);
  assert.deepEqual(Array.from(state.players, p => p.hero), [hero, rival]);
  assert.equal(el('mine').querySelector('b').textContent, roster[hero].name);
  assert.equal(el('theirs').querySelector('b').textContent, roster[rival].name);
  roster[hero].skills.forEach((skill, i) => assert.equal(el('cast' + i).getAttribute('aria-label'), skill.name));
}
async function run() {
  await Promise.resolve(); // Let the invitation check finish.
  // Yura is both the initial practice rival and the new Team Duel fighter.
  for (const id of ['practice', 'tour', 'survival', 'select']) {
    teamAs(1);
    click(id);
    assert.equal(el('pick1').getAttribute('aria-pressed'), 'true');
    const preview = id === 'select';
    const picker = el(preview ? 'cpu' : 'opponent');
    assert.equal(picker.value, '0', id + ' must display Kaien as the rival');
    assert.ok(!picker.querySelector('option[value="1"]'));
    if (preview) assert.deepEqual(Array.from(view().demo.frames[0].players, p => p.hero), [1, 0]);
    click(preview ? 'tryHero' : 'playSolo');
    match(1, 0);
    leave();
    teamAs(0);
  }
  // Keep a chosen rival when switching to an unrelated team fighter.
  click('practice');
  rival('opponent', 7);
  click('closePanel');
  teamAs(3);
  click('select');
  assert.equal(el('cpu').value, '7');
  click('pick7');
  assert.equal(el('cpu').value, '3');
  rival('cpu', 6);
  click('tryHero');
  match(7, 6);
  const {state, finish} = view();
  state.winner = 0;
  state.score = [2, 0];
  finish();
  assert.deepEqual(Array.from(view().career.fighters, f => f.matches), Array.from(view().roster, (_, hero) => +(hero === 7)));
  click('swap');
  match(6, 7);
  leave();
  // Check every possible collision between the saved rival and a team pick.
  for (const hero of view().roster.keys()) {
    const old = (hero + 1) % view().roster.length;
    click('practice');
    click('pick' + old);
    rival('opponent', hero);
    click('closePanel');
    teamAs(hero);
    click('practice');
    assert.equal(el('opponent').value, String(old));
    click('playSolo');
    match(hero, old);
    leave();
  }
  assert.deepEqual(errors, []);
  console.log('PASS team to practice, tour, survival and viewer, every rival collision, skill labels, XP and swaps');
  const events=[], frames=[];
  w.requestAnimationFrame=fn=>frames.push(fn);
  const lobby=view();
  lobby.coldLobby(events,false);
  assert.deepEqual(events,['pick']);
  frames.shift()();
  assert.deepEqual(events,['pick',0]);
  assert.ok(el('pick0').querySelector('img').src);
  lobby.hideModal();
  frames.shift()();
  assert.deepEqual(events,['pick',0]);
  events.length=0;
  const tour=lobby.coldLobby(events,true);
  assert.deepEqual(events,['pick']);
  for(const i of lobby.roster.keys()){
    assert.ok(tour.portrait());
    assert.equal(events.at(-1),i);
  }
  assert.equal(tour.portrait(),false);
  assert.equal(frames.length,0);
  console.log('PASS online pick before portraits, cancellation and World Tour portrait queue');
}
run().finally(() => w.close()).catch(e => { console.error(e); process.exitCode = 1; });
