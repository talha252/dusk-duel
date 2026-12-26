'use strict';
const assert=require('node:assert/strict');
const read=require('../tools/source.cjs');
const frameBudget=Function(read('src/scene/world.js')+';return frameBudget')();
let now=0;
const phone=frameBudget(true);
function frames(count,ms,setting='auto'){
 let ratio;
 while(count--)ratio=phone(390,844,setting,now+=ms,3);
 return ratio
}
const first=frames(1,16);
assert.equal(first,1.35);
assert.equal(frames(24,42),first);
assert.equal(frames(1,2000),first,'backgrounding must restart a sample');
assert.equal(frames(47,42),first);
const lower=frames(1,42);
assert.ok(lower<first);
const lowest=frames(48,42);
assert.ok(lowest>=.8&&lowest<lower);
assert.equal(frames(96,16),lowest);
assert.equal(frames(24,16),lower);
assert.equal(frames(120,16),first);
assert.equal(frames(85,42,'high'),1.55);
assert.equal(frames(85,42,'light'),1);
assert.equal(frames(85,42,'auto-light'),.82);
assert.equal(frames(1,16),first);
assert.equal(phone(844,390,'auto',null,3),first);
assert.equal(frameBudget(false)(1920,1080,'auto',0,2),1.55);
assert.equal(phone(390,844,'auto',0,1),1);
assert.ok(phone(820,1180,'auto',0,3)**2*820*1180<=780001);
console.log('PASS mobile resolution limits, slow frames, pause, recovery, orientation and manual overrides');
