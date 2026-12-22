'use strict';
// Snapshot the same geometry and deterministic spawn lists as the browser.
const fs = require('node:fs'), path = require('node:path');
const vm = require('node:vm'), zlib = require('node:zlib');
const read = file => fs.readFileSync(path.join(__dirname,'..','dist',file+'.js'),'utf8');
// Match the browser load order as character and physics modules evolve.
// Export the original city and apply placement overrides once, below.
const html = fs.readFileSync(path.join(__dirname,'..','dist','index.html'),'utf8');
const modules = [...html.matchAll(/<script src="([a-z]+)\.js"><\/script>/g)].map(m=>m[1]);
if(modules.pop()!=='ui'||!modules.includes('game'))throw Error('Expected game modules followed by ui.js');
const scripts = modules.filter(name=>name!=='placements').map(read);
const placements = vm.runInNewContext(read('placements')+'; globalThis.SC_PLACEMENTS || {}', {});
const source = scripts.join('\n;\n') + `
function tagged(fn, describe){
  return (g,...args)=>{
    g.info=describe(...args);
    return fn(g,...args);
  }
}
building=tagged(building,(style,w,d,h,variant,name)=>['Buildings / '+style, name, variant]);
for(const [key,value] of Object.entries({
  palm:'Palm', umbrella:'Parasol', lifeguard:'Lifeguard', yacht:'Boat',
  streetlight:'Light',signal:'Signal',kiosk:'Kiosk',ferris:'Ferris wheel'
})) globalThis[key]=tagged(globalThis[key],(seed=0)=>['Props / '+value,value,seed]);
const origQuad=Geometry.prototype.quad,origLabel=Geometry.prototype.label;
Geometry.prototype.quad=function(...args){
  (this.quads??=new Set()).add(this.n);
  origQuad.apply(this,args);
};
Geometry.prototype.label=function(...args){
  if(this.x||this.y||this.z||this.s||this.c!==1)throw new Error('Expected label in local coordinates');
  (this.signs??=[]).push(args);
  (this.quads??=new Set()).add(this.n);
  origLabel.apply(this,args);
};
const city=worldData(),sim=game(city,{},()=>{}),snapshot=sim.state;
const camera=sim.camera(1,16/9);
const pedestrian=(seed,angle,pace,action)=>{
  const g=new Geometry();
  person(g,seed,angle,pace,action);
  return g;
};
const coupe=new Geometry();
velaGT(coupe,snapshot.vehicle.color);
velaGlass(coupe);
snapshot.vehicle.body.g=coupe;
const patrol=new Geometry();makeCar(patrol,'police','#172544');
for(const q of [-1,1])patrol.box(q*.322,1.695,.136,.553,.128,.246,q>0?'!#ff1933':'!#47adff');
({city,snapshot,camera,pedestrian,patrol,ground,labelList,simpleMode});
`;
const {city,snapshot,camera,pedestrian,patrol,ground,labelList,simpleMode} = vm.runInNewContext(source,{}, {timeout:30000});
const data={version:1,camera,palette:[],meshes:[],objects:[]};
const instances=new WeakMap(),sameMesh=new Map(),swatches=new Map();
const q=n=>Math.round(n*1e5)/1e5;
function palette(hex,mode=0){
  if(!/^#[a-f0-9]{6}$/i.test(hex)) throw Error('Invalid paint '+hex);
  const key=hex+':'+mode;
  if(!swatches.has(key))swatches.set(key,data.palette.push([hex,mode])-1);
  return swatches.get(key);
}
function meshID(g) {
  if(instances.has(g))return instances.get(g);
  const verts=[],faces=[],colors=[],weld=new Map(),a=g.data;
  function point(i){
    const p=[q(a[i]),q(a[i+1]),q(a[i+2])],k=p.join(',');
    if(!p.every(Number.isFinite))throw Error('Invalid vertex '+k);
    if(!weld.has(k))weld.set(k,verts.push(p)-1);
    return weld.get(k);
  }
  for(let i=0;i<a.length;){
    const mode=a[i+6],quad=g.quads?.has(i);
    let face=[point(i),point(i+9),point(i+18)];
    if(quad)face.push(point(i+45));
    face=Array.from(new Set(face));
    if(face.length>=3){
      const hex=mode>=10?labelList[mode-10][2]:'#'+[3,4,5].map(j=>Math.round(a[i+j]*255).toString(16).padStart(2,'0')).join('');
      if(mode>=10)face.reverse();
      faces.push(face);
      colors.push(palette(hex,mode>=10?0:simpleMode(mode)));
    }
    i+=quad?54:27;
  }
  const signs=(g.signs||[]).map(([text,x,y,z,w,h,yaw,fg])=>[text,x,y,z,w,h,yaw,palette(fg,1)]);
  const mesh={verts,faces,colors,signs};
  const key=JSON.stringify(mesh);
  if(!sameMesh.has(key))sameMesh.set(key,data.meshes.push(mesh)-1);
  const index=sameMesh.get(key);
  instances.set(g,index);
  return index;
}
const transform=o=>[o.x,o.y,o.z,o.a];
function add(g,group,name,pose,meta={}){
  data.objects.push({group,name,pose,mesh:meshID(g),...meta});
}
const matched=new Set(),mapped=new Set();
city.objects.forEach((o,i)=>{
  let info=o.g.info;
  if(!info && o.y===.17 && o.r===8)info=['Props / Aircraft','Airplane',0];
  const [group,name,variant]=info||['Infrastructure',
    o.flat?(o.r>1000?'Terrain and coast':'Lane markings'):
    o.r===85?'Bridge':o.r===46?'Pier':'City block',0];
  const base=transform(o), prior=placements[i];
  let meta={variant},pose=base;
  if(info){
    const bound=city.bounds.findIndex((b,j)=>!matched.has(j)&&Math.abs(b.x-o.x)<.001&&Math.abs(b.z-o.z)<(name==='Airplane'?.41:.001));
    const footprint=city.mapFootprints.findIndex(([x,z])=>x===o.x&&z===o.z);
    if(bound!==-1)matched.add(bound);
    if(footprint!==-1)mapped.add(footprint);
    if(prior){
      if(prior.bound!==bound || prior.footprint!==footprint) throw Error('Placement no longer matches map: '+i);
      pose=transform(prior);
    }
    Object.assign(meta,{id:i,base,bound,footprint});
  }
  add(o.g,group,name+' · '+i,pose,meta);
});
if(matched.size!==city.bounds.length||mapped.size!==city.mapFootprints.length)
  throw Error('Missing collision or minimap match: '+[matched.size,city.bounds.length,mapped.size,city.mapFootprints.length]);
for(const id of Object.keys(placements))
  if(!data.objects.find(o=>String(o.id)===id))throw Error('Stale placement '+id);
const hero=snapshot.vehicle;
snapshot.roster.forEach((car,i)=>{
  const group=car===hero?'Vehicles / Player':car.route?'Vehicles / Traffic':'Vehicles / Parked';
  add(car.body.g,group,car.kind+' · '+i,[car.x,car.y,car.z,-car.yaw]);
});
add(patrol,'Study models','Police interceptor',[hero.x-4,hero.y,hero.z+5,0]);
add(pedestrian(0,0,0),'Study models','Player on foot',[hero.x-1.86,hero.y,hero.z,0]);
const poses=new Map();
snapshot.crowd.forEach((w,i)=>{
  const n=Math.floor(w.motion/(Math.PI*2)*10)%10;
  const key=w.seed+':'+n;
  if(!poses.has(key))poses.set(key,pedestrian(w.seed,n*Math.PI/5,1));
  add(poses.get(key),'Pedestrians','Walker '+i,[w.x,ground(w.x,w.z),w.z,w.dir===1?-Math.PI:0],{variant:w.seed});
});
city.guests.forEach((w,i)=>{
  if(w.x < -25 || w.x>1 || w.z<0 || w.z>96)return;
  const key=w.seed+':'+w.pose;
  if(!poses.has(key))poses.set(key,pedestrian(w.seed,0,0,w.pose));
  add(poses.get(key),'Ocean Drive',w.pose+' · '+i,[w.x,w.y,w.z,-w.yaw],{variant:w.seed});
});
const compressed = zlib.gzipSync(JSON.stringify(data),{level:7});
fs.writeFileSync(process.argv[2]||path.join(__dirname,'city.json.gz'),compressed);
console.log({
  objects:data.objects.length,editable:data.objects.filter(o=>o.id!==undefined).length,
  sharedMeshes:data.meshes.length,materials:data.palette.length,walkers:snapshot.crowd.length,
  cars:snapshot.roster.length,bytes:compressed.length,camera
});
