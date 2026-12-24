'use strict';
// Gives an engine the bow and sword rules of v0.8. With them, everything else must behave exactly as before v0.9.0.
const changes=[
 ['BOW={quick:.15,near:[4,8,4]','BOW={quick:.4,near:[99,99,99]'],
 ['stun:[0,5,3,2,2]','stun:[0,9,6,4,3]'],
 ["&&!(point?.near&&p.action==='skill')",''],
 ['strikeCost=[0,11,9,15]','strikeCost=[0,14,11,19]'],
 ['power:18,arrow:33','power:18,arrow:31']
];
module.exports=source=>changes.reduce((text,[now,before])=>{
 if(text.split(now).length!==2)throw Error('Update test/oldrules.cjs to match engine.js: '+now);
 return text.replace(now,()=>before)
},source);
