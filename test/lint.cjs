'use strict';
// node test/lint.cjs (after npm ci --prefix test and packing v0.8)
// Finds mistakes without running the game: a name that nobody declared, code that nothing uses.
// The browser runs all modules of the game as one script, so they are checked as one script too,
// the one inside the built page. Tests and tools are checked file by file.
// No style rules: old engines and test/oldrules.cjs depend on the exact text of the code.
const fs=require('node:fs'),path=require('node:path');
const {ESLint}=require('eslint'),js=require('@eslint/js'),globals=require('globals');
const root=path.join(__dirname,'..');
const rules={...js.configs.recommended.rules,
 'no-empty':['error',{allowEmptyCatch:true}],
 'no-unused-vars':['error',{args:'none',caughtErrors:'none',ignoreRestSiblings:true}]};
const eslint=(sourceType,names)=>new ESLint({cwd:root,overrideConfigFile:true,
 overrideConfig:[{languageOptions:{ecmaVersion:'latest',sourceType,globals:names},rules}]});
(async()=>{
 const found=[];
 // pack.py writes the name of each file above its lines. That tells where a line of the page comes from.
 const page=fs.readFileSync(path.join(root,'work/v08/index.html'),'utf8');
 const script=page.slice(page.lastIndexOf('<script>')+8,page.lastIndexOf('</script>')),from=[];
 let file='work/v08/index.html',start=0,modules=0;
 script.split('\n').forEach((line,i)=>{
   const name=line.match(/^\/\/ (v\d\d\/[\w.-]+\.js)( for fighters\.js)?$/);
   if(name){file=name[1];start=i+1;modules++}
   from.push(file+':'+(i+1-start))
 });
 if(modules<30)throw Error('Pack v0.8 first. The page does not name its '+modules+' modules.');
 const [game]=await eslint('script',{...globals.browser,THREE:'readonly'}).lintText(script,{filePath:path.join(root,'work/v08/game.js')});
 for(const m of game.messages)found.push(from[m.line-1]+'  '+(m.ruleId||'syntax')+'  '+m.message);
 const others=await eslint('commonjs',globals.node).lintFiles(['test/*.cjs','tools/*.cjs']);
 for(const result of others)for(const m of result.messages)
   found.push(path.relative(root,result.filePath).replaceAll(path.sep,'/')+':'+m.line+'  '+(m.ruleId||'syntax')+'  '+m.message);
 if(found.length){console.error(found.join('\n')+'\nESLint: '+found.length+' to fix');process.exit(1)}
 console.log('PASS ESLint finds nothing in the '+modules+' modules of the game or in '+others.length+' tests and tools')
})();
