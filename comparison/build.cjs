'use strict';
// Each offline bundle ends with ui.js. Replace just that startup script
// with the same scripted inputs and camera for both versions.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Older comparison builds remain available with --v6 and --v5.
const args=process.argv.slice(2);
const version=args[0]?.match(/^--v([567])$/);
const release=version?Number(version[1]):!args.length?7:
  (path.basename(args[0])==='SunsetCircuit-v6.html'?7:path.basename(args[0])==='SunsetCircuit-v5.html'?6:5);
if(version)args.shift();
if(args.length>3)throw Error('Expected previous, current and output paths.');
const versions=['v'+(release-1),'v'+release];
const [previous='Play/SunsetCircuit-'+versions[0]+'.html',
  current='Play/SunsetCircuit-'+versions[1]+'.html',
  target='Play/Compare-'+versions.join('-')+'.html']=args;
const high=release===7,ocean=release===6;
const scenes=high?[
  ['Ocean Drive',7.5,1],['60 – 0 mph',3.7,.5],['Causeway',7.2,1],['Sundial Pier',6.5,1],
  ['The Starling',6,1],['Gannet Point',6.7,1],['Skyline',7.7,1],['Pelican Key',7.4,1]
]:ocean?[
  ['Vela GT',6.41,1],['Driver',5.85,1],['Offset crash',2.89,.5],
  ['Impact &amp; recovery',3.41,.5],['Ocean Drive',8,1]
]:[
  ['Offset crash',2.76,.5],['On foot',5.65,1],
  ['Impact &amp; recovery',3.52,.5],['Ramp jump',2.72,.5]
];
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const base=read(high?'high.html':'compare.html'),studio=read(high?'tide.js':ocean?'ocean.js':'studio.js');
function engine(file,i){
  const input=fs.readFileSync(file,'utf8');
  const scripts=[...input.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  if(!scripts.pop()?.includes('function localDriver()')||!scripts.length)
    throw Error('Expected a standalone Sunset Circuit game in '+file);
  // The guide photos do not appear in these scripted views.
  if(high)for(let k=scripts.length-1;k>=0;k--)if(/^const postcards=/m.test(scripts[k]))scripts.splice(k,1);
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
