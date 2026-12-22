'use strict';
// Each offline bundle ends with ui.js. Replace just that startup script
// with the same scripted inputs and camera for both versions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const [, ,previous,current='Play/SunsetCircuit-v5.html',target='Play/Compare-v4-v5.html']=process.argv;
if(!previous)throw Error('Pass the path to the offline v4 HTML as the first argument.');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const base=read('compare.html'),studio=read('studio.js');
function engine(file,i){
  const input=fs.readFileSync(file,'utf8');
  const scripts=[...input.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  if(!scripts.pop()?.includes('function localDriver()')||!scripts.length)
    throw Error('Expected a standalone Sunset Circuit game in '+file);
  const body='function build'+i+'(view){\n'+scripts.join('\n;\n')+'\n;'+studio+'\n}';
  new vm.Script(body,{filename:file});
  return '<script>'+body+'</script>';
}
if([previous,current].some(name=>path.resolve(name)===path.resolve(target)))throw Error('Use a separate comparison output file.');
const html=base.replace('<!-- ENGINE -->',()=>[previous,current].map(engine).join('\n'));
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,html);
console.log('Comparison ready in',target);
