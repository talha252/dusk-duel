'use strict';
// node test/same093.cjs
// tools/same.cjs has to notice a change. A guard that never fails protects nothing.
const assert=require('node:assert/strict');
const gameSource=require('../tools/source.cjs'),{same}=require('../tools/same.cjs');
// A few of the fights are enough here: Kaien and Yura in both seats, and Kaien's six previews.
const few={only:s=>s.preview?s.preview[0]===0:s.heroes.length===2&&s.heroes.every(h=>h<2)};
const changed=(name,before,after)=>file=>{
 const text=gameSource(file);
 if(file!==name)return text;
 assert.equal(text.split(before).length,2,before+' once in '+name);
 return text.replace(before,after)
};
let result=same(gameSource,gameSource,few);
assert.deepEqual(result.differences,[]);
assert.deepEqual([result.scenarios,result.tables],[8,8]);
assert(result.steps>5000);
console.log('PASS the same files give the same fights, previews and menu tables');

result=same(gameSource,changed('v08/engine.js','life:115','life:114'),few);
assert(result.differences.includes('Kaien against Yura, step 1: players.0.hp was 115 and is 114'),result.differences.join('\n'));
assert(result.differences.includes('Menu: sliders.0.base was 115 and is 114'),result.differences.join('\n'));
console.log('PASS one point of health less shows in the first step of a fight and in the menu tables');

result=same(gameSource,changed('v08/engine.js','reach:2.95,cone:31,damage:25','reach:2.95,cone:31,damage:24'),few);
assert(result.differences.some(d=>d.startsWith('Preview of Kaien, move 2, step ')),result.differences.join('\n'));
console.log('PASS one point of damage less shows in the preview of that skill');

result=same(gameSource,changed('v08/engine.js','"Dawn Cut"','"Dawn Cat"'),few);
assert.deepEqual(result.differences,['Menu: counters.0 was "Dawn Cut" and is "Dawn Cat"']);
console.log('PASS a changed name shows in the menu tables and nowhere else');
