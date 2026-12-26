'use strict';
// node tools/matrix.cjs tmp/balance-1729.json [other lab reports...]
// Use decided rounds as the denominator for wins. Include draws in duration and damage.
const fs=require('node:fs');
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const pct=(a,b)=>(100*a/b).toFixed(1);
function summary(report,k){
 const {version,seed,learn,tickRate,values}=report,rows=report.rows.filter(r=>r.rules===k);
 const fighters=[...new Set(rows.flatMap(r=>r.pair))],styles=[...new Set(rows.map(r=>r.style))];
 const matches=sum(rows.map(r=>r.matches)),rounds=sum(rows.map(r=>r.rounds)),wins=sum(rows.map(r=>sum(r.won)));
 const t=sum(rows.map(r=>r.ticks))/tickRate;
 function record(name,style,rival){
   const slice=rows.filter(r=>r.pair.includes(name)&&(!style||style===r.style)&&(!rival||r.pair.includes(rival)));
   let won=0,played=0,stun=0,rounds=0;
   const moves={};
   for(const r of slice){
     const i=r.pair.indexOf(name);
     won+=r.won[i];played+=sum(r.won);stun+=r.stun[i];rounds+=r.rounds;
     for(const [move,n] of Object.entries(r.damage[i]))moves[move]=(moves[move]||0)+n
   }
   const top=Object.entries(moves).sort((a,b)=>b[1]-a[1]).slice(0,3);
   return {rate:played?100*won/played:NaN,stun:stun/(tickRate*rounds),top:top.map(([m,n])=>m+' '+(n/rounds).toFixed(1)).join(', ')}
 }
 const lines=['### '+version+' · seed '+seed+' · learn '+learn+' · '+(Object.entries(values[k]).map(v=>v.join(' ')).join(', ')||report.base||'baseline'),'',
   matches+' matches, '+rounds+' rounds ('+(rounds-wins)+' draws). Seat 1 won '+pct(sum(rows.map(r=>r.won[0])),wins)+'% of decided rounds. Mean fight time per round was '+(t/rounds).toFixed(2)+' s.',''];
 const table=row=>lines.push('| '+row.join(' | ')+' |');
 table(['Fighter',...styles,'All','Stun s/round','Damage per round from leading moves']);
 table(Array(styles.length+4).fill('---'));
 for(const name of fighters){
   const {rate,stun,top}=record(name);
   table([name,...styles.map(style=>record(name,style).rate.toFixed(1)),rate.toFixed(1),stun.toFixed(2),top])
 }
 const outside=[];
 for(const a of fighters)for(const b of fighters){
   if(a===b)continue;
   const high=styles.filter(style=>record(a,style,b).rate>65);
   if(high.length>styles.length/2)outside.push(a+' over '+b+' ('+high.length+'/'+styles.length+')')
 }
 lines.push('','Pairings above 65% for a majority of styles, pooling seat orders and training groups ('+outside.length+')','',
   outside.join(', ')||'None','');
 return lines.join('\n')
}
if(require.main===module){
 if(!process.argv[2])throw Error('Supply one or more files from tools/lab.cjs --report');
 for(const file of process.argv.slice(2)){
   const report=JSON.parse(fs.readFileSync(file,'utf8'));
   for(let k=0;k<report.values.length;k++)console.log(summary(report,k))
 }
}
module.exports={summary};
