// Produce an offline copy. All game source is local to the Site.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'dist');
const get=f=>fs.readFileSync(path.join(src,f),'utf8');
const target=path.resolve(process.argv[2]||path.join(__dirname,'..','outputs','SunsetCircuit.html'));
let html=get('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+get('style.css')+'\n</style>');
let n=0;
html=html.replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,file)=>{
  const text=get(file);
  if(/<\/script/i.test(text)) throw Error('Inline script terminator in '+file);
  new vm.Script(text,{filename:file});n++;
  return '<script>\n'+text+'\n</script>';
});
if(/src="|<link rel="stylesheet"/.test(html)||n!==12)throw Error('Unresolved resource');
fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,html);
console.log(n,'scripts in one offline file',fs.statSync(target).size,'bytes');
