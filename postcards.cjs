'use strict';
// Optional macOS rebuild from local, original in-game stills. The finished
// contact sheet is embedded in dist so ordinary builds need only Node.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const extra=path.join(__dirname,'Play','Street Life','Gallery');
const sources={
  walk:'Ocean Drive on foot',boxing:'Coral Boxing',grove:'Grove Deli',mirage:'Mirage Hotel',
  kite:'Kite 9 on Ocean Drive',swift:'Mirage break',tern:'High Tide',star:'Starling at dusk',
  petrel:'Petrel over Coral Bay',catch:'Casting off Sundial Pier',arcade:'The Arcade',
  wash:'Suds at dusk',reef:'Sun disc garden',light:'Gannet Point',rescue:'Pier South',
  azure:'On short final',pool:'The rooftop at Mirage',wheel:'Sundial Pier',key:'Pelican Key',bay:'Baywalk'
};
const folder=path.resolve(process.argv[2]||path.join(__dirname,'Play','High Tide','Gallery'));
const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'coral-postcards-'));
const images=[];
try{
  for(const [id,file] of Object.entries(sources)){
    const pic=path.join(scratch,id+'.jpg');
    execFileSync('/usr/bin/sips',['-Z','864','-s','format','jpeg','-s','formatOptions','75',
      path.join(id==='boxing'?path.join(__dirname,'Play','Streetwise','Gallery'):
        ['walk','grove','mirage'].includes(id)?extra:folder,file+'.png'),'--out',pic],{stdio:'pipe'});
    const data=fs.readFileSync(pic).toString('base64');
    images.push("  "+id+":'data:image/jpeg;base64,"+data+"'");
    fs.unlinkSync(pic);
  }
  const script="'use strict';\n// In-game stills from the Streetwise, Street Life and High Tide galleries. See postcards.cjs.\nconst postcards={\n"+
    images.join(',\n')+'\n};\n';
  fs.writeFileSync(path.join(__dirname,'dist','postcards.js'),script);
  console.log(images.length,'local postcards,',script.length,'bytes');
}finally{
  if(fs.readdirSync(scratch).length===0)fs.rmdirSync(scratch);
}
