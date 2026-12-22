'use strict';
// Each offline bundle ends with ui.js. Replace just that startup script
// with the same scripted inputs and camera for both versions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// No arguments builds v5/v6. Keep the original "path/to/v4.html" command
// for v4/v5. Prefix three optional path overrides with --v6 for a test copy.
const args=process.argv.slice(2);
const ocean=!args.length||args[0]==='--v6'||path.basename(args[0])==='SunsetCircuit-v5.html';
if(args[0]==='--v6')args.shift();
if(args.length>3)throw Error('Expected previous, current and output paths.');
const [previous=ocean?'Play/SunsetCircuit-v5.html':null,
  current=ocean?'Play/SunsetCircuit-v6.html':'Play/SunsetCircuit-v5.html',
  target=ocean?'Play/Compare-v5-v6.html':'Play/Compare-v4-v5.html']=args;
const versions=ocean?['v5','v6']:['v4','v5'];
const scenes=ocean?[
  ['Vela GT',6.41,1],['Driver',5.85,1],['Offset crash',2.89,.5],
  ['Impact &amp; recovery',3.41,.5],['Ocean Drive',8,1]
]:[
  ['Offset crash',2.76,.5],['On foot',5.65,1],
  ['Impact &amp; recovery',3.52,.5],['Ramp jump',2.72,.5]
];
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const base=read('compare.html'),studio=read(ocean?'ocean.js':'studio.js');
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
const html=base.replaceAll('{{older}}',versions[0]).replaceAll('{{newer}}',versions[1])
  .replace('<!-- SCENES -->',()=>scenes.map(([title,duration,rate],i)=>
    `<button data-seconds="${duration}" data-rate="${rate}"><small>0${i+1}</small>${title}</button>`
  ).join(''))
  .replace('<!-- ENGINE -->',()=>[previous,current].map(engine).join('\n'));
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target,html);
console.log('Comparison ready in',target);
