'use strict';
// The game's source as text, for tests and tools. The game itself never loads this file.
// gameSource('v08/engine.js') reads the file as it is now. A second argument names another commit: 'main'.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
module.exports=(file,commit)=>commit?execFileSync('git',['show',commit+':'+file],{cwd:root,encoding:'utf8'})
 :fs.readFileSync(path.join(root,file),'utf8');
