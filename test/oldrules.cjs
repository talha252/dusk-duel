'use strict';
// Gives an engine the bow, sword, dodge and Quarterly Targets rules of v0.8. With them, everything else must behave exactly as before v0.9.0.
const legacyDodge=[
 ['else if(style===1&&danger&&dodgeReady(p)&&r<(has(1,"promotion")?.5:.4))a.dash=true;',''],
 ['dodgeCharges:DODGE.max,dodgeRecharge:0,dodgeLockout:0,',''],
 ["'rest','wait'","'rest','cd','wait'"],
 ['for(const p of pl)if(p.hp)tickDodge(p);',''],
 ['spendDodge(p);','p.cd=.85;fatigue(p,22);'],
 ['dodgeReady(p)&&r<.55','p.cd===0&&p.sp>=22&&r<.55'],
 ['d<4.5&&dodgeReady(p)&&r<.56','d<4.5&&r<.56'],
 ['a.dash=dodgeReady(p)','a.dash=!p.cd'],
 ['spareDodge(p)&&p.sp>=strikeCost[1]','!p.cd&&p.sp>=45'],
 ['r<.79&&spareDodge(p)','r<.79&&!p.cd'],
 ['r>.91&&spareDodge(p)','r>.91']
];
const changes=[
 ['BOW={quick:.15,near:[4,8,4]','BOW={quick:.4,near:[99,99,99]'],
 ['stun:[0,5,3,2,2]','stun:[0,9,6,4,3]'],
 ["&&!(point?.near&&p.action==='skill')",''],
 ['strikeCost=[0,11,9,15]','strikeCost=[0,14,11,19]'],
 ['power:18,arrow:33','power:18,arrow:31'],
 ["'recoil','quarters','snare'","'recoil','snare'"]
];
const restore=rules=>source=>rules.reduce((text,[now,before])=>{
 if(text.split(now).length!==2)throw Error('Update test/oldrules.cjs to match engine.js and roster.js: '+now);
 return text.replace(now,()=>before)
},source);
module.exports=restore([...changes,...legacyDodge]);
module.exports.staminaDodge=restore(legacyDodge);
module.exports.oldWeapons=restore(changes);
