'use strict';
// The game's source as text, for tests and tools. The game itself never loads this file.
// gameSource('v08/engine.js') reads the file as it is now. A second argument names another commit: 'main'.
// An engine comes with the fighters it needs: roster.js of the same folder first, where there is one.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const read=(file,commit,quiet)=>commit?execFileSync('git',['show',commit+':'+file],{cwd:root,encoding:'utf8',stdio:['ignore','pipe',quiet?'ignore':'inherit']})
 :fs.readFileSync(path.join(root,file),'utf8');
function fighters(file,commit){
 try{return read(file,commit,true)+'\n;\n'}catch{return ''}
}
module.exports=(file,commit)=>(file.endsWith('/engine.js')?fighters(file.replace('engine.js','roster.js'),commit):'')+read(file,commit);
