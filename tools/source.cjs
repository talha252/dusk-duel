'use strict';
// The game's source as text, for tests and tools. The game itself never loads this file.
// gameSource('engine.js') finds the file in src/ by its name, so moving it breaks no test. A path such as
// 'dist/index.html' is read as it is. A second argument names another commit: 'main'.
// A file that was split comes with the files it needs, as far as the commit has them.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:1e8});
const lists=new Map();
function files(commit){
 if(!lists.has(commit))lists.set(commit,commit?git('ls-tree','-r','--name-only',commit).split('\n')
  :fs.readdirSync(path.join(root,'src'),{recursive:true}).map(f=>'src/'+f.replaceAll(path.sep,'/')));
 return lists.get(commit)
}
// Up to v0.16.0 the folders named a release. The newest one held the file that players loaded.
const find=(name,commit)=>files(commit).filter(f=>/^(src|v0\d)\//.test(f)&&f.endsWith('/'+name)).sort((a,b)=>a.startsWith('src/')-b.startsWith('src/')||(a<b?-1:1)).at(-1);
function read(name,commit){
 const file=name.includes('/')?name:find(name,commit);
 if(!file)throw Error('No '+name+' in '+(commit||'src'));
 return commit?git('show',commit+':'+file):fs.readFileSync(path.join(root,file),'utf8')
}
const before={'engine.js':['roster.js','bot.js','techniques.js'],
 'fighters.js':['poses.js','reactions.js','costume.js','cloth.js','trails.js'],
 'people.js':['faces.js','clothes.js','heads.js','hair.js'],
 'world.js':['shapes.js','effects.js','honours.js','portraits.js']};
module.exports=(name,commit)=>[...(before[name]||[]).filter(f=>find(f,commit)),name].map(f=>read(f,commit)).join('\n;\n');
