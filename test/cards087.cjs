'use strict';
// node test/cards087.cjs (after packing v0.8)
// The attributes on the cards must follow from what the engine really does.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '../v08', file), 'utf8');
const {createDuel, roster, STILL} = Function(read('engine.js') + ';return {createDuel,roster,STILL}')();
const round = n => Math.round(n * 100) / 100;

// Take a wound, then use a move once against a rival who stands still. Watch both fighters.
function use(hero, range, input, seconds) {
  const {g, tick} = createDuel([hero, hero ? 0 : 1]), [p, q] = g.players, seen = new Set();
  g.stage = 'fight'; p.z = range / 2; q.z = -range / 2;
  for (let i = 0; i < 60; i++) { if (i === 40) p.hp -= 30; tick([STILL(), STILL()]); }
  const start = {hp:p.hp, x:p.x, z:p.z, life:q.hp, rx:q.x, rz:q.z}, o = {cut:0, arrow:0, held:0, safe:0, travel:0, boost:false};
  for (let i = 0; i < seconds * 60; i++) {
    const a = STILL(); input(a, i, p); tick([a, STILL()]);
    const id = p.action === 'skill' ? roster[hero].skills[p.skill].id : '';
    if (q.action === 'stun' || q.rooted > 0) o.held += 1 / 60;
    if (p.inv > 0 || id === 'mirror' || id === 'calm' && p.phase < .88) o.safe += 1 / 60;
    if (p.afloat > 0) o.safe += .5 / 60; // Half the damage still gets through.
    o.travel = Math.max(o.travel, Math.hypot(p.x - start.x, p.z - start.z));
    o.boost ||= p.boost > 0;
    for (const f of g.fx) if (!seen.has(f.id)) {
      seen.add(f.id);
      if (f.i === 1 && f.type === 'cut') o.cut += f.amount;
      if (f.i === 1 && f.type === 'hit' && f.source === 0) o.arrow += f.amount;
    }
  }
  return {...o, damage:start.life - q.hp, heal:p.hp - start.hp, push:Math.hypot(q.x - start.rx, q.z - start.rz)};
}
const measured = roster.map((r, hero) => {
  const combo = use(hero, 2.3, (a, i) => { a.atk = [0, 19, 50].includes(i); }, 2.5);
  const skills = r.skills.map((k, j) => use(hero, k.range, (a, i) => { if (!i) a.skill = j; }, k.duration + (k.id === 'camp' ? 5 : 3.2)));
  const sum = f => skills.reduce((n, s) => n + f(s), 0);
  return [combo.cut + sum(s => s.arrow ? 0 : s.damage) + (skills.some(s => s.boost) ? .2 * combo.damage : 0),
    r.arrow / r.draw + combo.arrow + sum(s => s.arrow ? s.damage : 0), r.speed + sum(s => s.travel) / 10,
    r.life + sum(s => s.heal), sum(s => s.safe), sum(s => s.held + s.push / 5)].map(round);
});
const {shown, cardStats, attributes} = Function('roster', read('cards.js') + ';return {shown:measured,cardStats,attributes}')(roster);
if (JSON.stringify(shown) !== JSON.stringify(measured)) {
  console.error('The cards no longer match the engine. New rows for v08/cards.js:\nconst measured=[\n ' +
    measured.map(row => JSON.stringify(row)).join(',\n ') + '\n];');
  process.exit(1);
}
console.table(Object.fromEntries(roster.map((r, i) => [r.name, Object.fromEntries(cardStats(i).map(s => [s.name, s.value]))])));
