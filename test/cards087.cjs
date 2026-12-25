'use strict';
// node test/cards087.cjs (after packing v0.8)
// The attributes on the cards must follow from what the engine really does.
const read = file => require('../tools/source.cjs')('v08/' + file);
const {roster, shown, cardStats, measureFighter} = Function(read('engine.js') + ';' + read('cards.js') +
  ';return {roster,shown:measured,cardStats,measureFighter}')();
const measured = roster.map((_, hero) => measureFighter(hero));
if (JSON.stringify(shown) !== JSON.stringify(measured)) {
  console.error('The cards no longer match the engine. New rows for v08/cards.js:\nconst measured=[\n ' +
    measured.map(row => JSON.stringify(row)).join(',\n ') + '\n];');
  process.exit(1);
}
console.table(Object.fromEntries(roster.map((r, i) => [r.name, Object.fromEntries(cardStats(i).map(s => [s.name, s.value]))])));
