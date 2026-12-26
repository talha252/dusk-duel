'use strict';
// node test/looks180.cjs
// tools/looks.cjs has to notice a joint that moves by a millimetre, a color and a missing effect, and stay quiet otherwise.
const assert=require('node:assert/strict');
const {looks}=require('../tools/looks.cjs'),gameSource=require('../tools/source.cjs');
console.warn=()=>{};
const read=file=>gameSource(file);
// The game with one piece of text replaced in one file.
const changed=(name,from,to)=>file=>{
 const text=read(file);if(!file.endsWith('/'+name))return text;
 assert.equal(text.split(from).length,2,'Update test/looks180.cjs to match '+name);return text.replace(from,()=>to)
};
const only=s=>['Kaien, first skill','Kaien, faces'].includes(s.name);
let result=looks(read,read,{only});
assert.deepEqual(result.differences,[]);assert.equal(result.scenes,2);assert.ok(result.pictures>10);
for(const [name,from,to,said] of [
 ['fighters.js','shift=stand[11]+','shift=.001+stand[11]+',/first skill.*moved/],
 ['fighters.js','0xe02a16','0xe12a16',/another shape, color or light/],
 ['effects.js',"function collision(e){if(kinds.has(e.type))","function collision(e){if(e.type!=='reflect'&&kinds.has(e.type))",/first skill.*other things on screen/]
]){
 result=looks(read,changed(name,from,to),{only});
 assert.match(result.differences.join('\n'),said,name+' with '+to)
}
console.log('PASS the picture check notices a joint moved by a millimetre, a new color and a missing effect');
