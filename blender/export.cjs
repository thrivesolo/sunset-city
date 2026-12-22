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
const scripts = modules.filter(name=>name!=='placements'&&name!=='postcards').map(read);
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
// Give the static set pieces useful collections as they are assembled.
for(const [key,group] of Object.entries({
  dressCity:'Streets',seaside:'Beachfront',oceanDrive:'Ocean Drive',
  lightStation:'Gannet Point',tradingDistrict:'Shops',openRooms:'Interiors',
  roofDistrict:'Rooftops',buildParkway:'Pelican Parkway',buildBaywalk:'Baywalk',
  azureAirfield:'Port Azure'
})){
  const build=globalThis[key];
  globalThis[key]=function(objects,...args){
    const start=objects.length;
    const result=build(objects,...args);
    for(let i=start;i<objects.length;i++)objects[i].district??=group;
    return result;
  };
}
const origQuad=Geometry.prototype.quad,origLabel=Geometry.prototype.label;
Geometry.prototype.quad=function(...args){
  (this.quads??=new Set()).add(this.n);
  origQuad.apply(this,args);
};
Geometry.prototype.label=function(...args){
  const [text,x,y,z,w,h,yaw,fg,bg,style]=args;
  (this.signs??=[]).push([text,this.x+x*this.c+z*this.s,this.y+y,this.z+z*this.c-x*this.s,
    w,h,yaw+Math.atan2(this.s,this.c),fg,bg,style]);
  (this.quads??=new Set()).add(this.n);
  origLabel.apply(this,args);
};
// Replace the flat shader backing with an editable frame of the wave field.
openSea=()=>{};
const city=worldData(),sim=game(city,{},()=>{}),snapshot=sim.state;
const camera=sim.camera(1,16/9);
const parts=[];
const component=(name,group,build,object)=>{
  const g=new Geometry();build(g);
  parts.push({name,group,g,object});
};
for(const b of snapshot.boats){
  if(!b.crew&&!b.flight)continue;
  const group=b.flight?'Vehicles / Flight':'Vehicles / Shipping';
  const g=b.body.g;
  if(b.flight){
    if(b.rotor)sculpture(g,ternMeshes.glass);
    else{
      sculpture(g,petrelMeshes.glass);flightDials(g);
      if(b.flight.paved)landingWheels(g);
    }
  }
  parts.push({g,name:b.spec.name,group,object:b.body});
}
for(const o of city.boats)if(o.g.kestrel&&!o.g.hasGlass){
  sculpture(o.g,fleetMeshes.glass);o.g.hasGlass=true;
}
for(const room of city.rooms)for(const {panel} of room.panels)
  parts.push({g:panel.g,name:room.kind+' door',group:'Districts / Interiors',object:panel});
component('Carriage','Districts / Suds',g=>sculpture(g,sudsMeshes.trolley),{...suds,a:0});
for(const k of [-1,1])component('Rotary brush','Districts / Suds',g=>sculpture(g,sudsMeshes.brush),
  {...suds,x:suds.x+k*2.79,a:0});
component('Bell buoy','Props / Boat',bellBuoy,{...bell,y:-.42,a:0});
const gardens=new Map(),reefObjects=new Set(),diver=diving(snapshot,{}, {},()=>{});
const getReef=(key,build)=>{
  if(!gardens.has(key)){
    const g=new Geometry();build(g);g.reefName=key;gardens.set(key,g);
  }
  return gardens.get(key);
};
for(const d of sunDiscs){
  const out=[];
  diver.draw(out,d,getReef,0,{submerged:true,pos:[d.x,d.y,d.z]});
  component(d.name+' flag','Reefs / Buoys',diveMarker,{x:d.x,y:-.42+swell(d.x,d.z,0),z:d.z,a:.21});
  for(const o of out){
    const key=[o.g.reefName,o.x,o.y,o.z,o.a].join(':');
    if(reefObjects.has(key))continue;
    reefObjects.add(key);
    parts.push({g:o.g,name:o.g.reefName||'Seabed',group:'Reefs / '+d.name,object:o});
  }
}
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
({city,snapshot,camera,pedestrian,parts,patrol,ground,labelList,simpleMode,swell,seaDistance});
`;
const {city,snapshot,camera,pedestrian,parts,patrol,ground,labelList,simpleMode,swell,seaDistance} = vm.runInNewContext(source,{}, {timeout:30000});
const data={version:7,camera,palette:[],meshes:[],objects:[]};
const instances=new WeakMap(),sameMesh=new Map(),swatches=new Map();
const q=n=>Math.round(n*1e5)/1e5;
function palette(hex,mode=0){
  hex=hex.slice(hex.indexOf('#'));
  if(hex.length===4)hex='#'+hex.slice(1).replace(/./g,'$&$&');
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
      colors.push(palette(hex,mode>=10?0:mode===-23?10:mode===-36?4:mode===-37?3:simpleMode(mode)));
    }
    i+=quad?54:27;
  }
  const signs=(g.signs||[]).map(([text,x,y,z,w,h,yaw,fg,bg,style])=>[text,x,y,z,w,h,yaw,palette(fg,1),style==='blade']);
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
  // The baked tide has its own linked mesh instead of repeated shader grids.
  if(o.g.shore||!o.g.n)return;
  let info=o.g.info;
  if(!info&&o.g.kestrel)info=['Props / Boat','Kestrel 25',0];
  if(!info && o.y===.17 && o.r===8)info=['Props / Aircraft','Airplane',0];
  const groupName=o.district?'Districts / '+o.district:o.x===-78.076&&o.z===240?'Districts / Suds':'Infrastructure';
  const [group,name,variant]=info||[groupName,
    o.flat?(o.r>1000?'Terrain and coast':'Lane markings'):
    o.r===85?'Bridge':o.r===46?'Pier':o.g.fixture||o.g.lighting?.kind||o.district||'City block',0];
  const base=transform(o), prior=placements[i];
  let meta={variant},pose=base;
  if(info&&i<city.editableObjects){
    const bound=city.bounds.findIndex((b,j)=>j<city.editableBounds&&!matched.has(j)&&Math.abs(b.x-o.x)<.001&&Math.abs(b.z-o.z)<(name==='Airplane'?.41:.001));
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
if(matched.size!==city.editableBounds||mapped.size!==city.mapFootprints.length)
  throw Error('Missing collision or minimap match: '+[matched.size,city.editableBounds,mapped.size,city.mapFootprints.length]);
for(const id of Object.keys(placements))
  if(!data.objects.find(o=>String(o.id)===id))throw Error('Stale placement '+id);
for(const {g,name,group,object} of parts)add(g,group,name,transform(object));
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
  add(poses.get(key),'Pedestrians','Walker '+i,[w.x,ground(w.x,w.z),w.z,-w.yaw],{variant:w.seed});
});
city.guests.forEach((w,i)=>{
  const key=w.seed+':'+w.pose;
  if(!poses.has(key))poses.set(key,pedestrian(w.seed,0,0,w.pose));
  add(poses.get(key),'Guests',w.pose+' · '+i,[w.x,w.y,w.z,-w.yaw],{variant:w.seed});
});
// The water material reads a point attribute. Increase sampling around the
// surf line, attenuate large waves near the quays, and weld tile seams.
function tideMesh(){
  const verts=[],faces=[],colors=[],tint=[],xs=[],zs=[];
  const water=palette('#187e9b',11);
  for(let x=-990;x<=380;x+=x>=48&&x<82?.5:x>=-566&&x< -380||x>0?3:7)xs.push(x);
  for(let z=-606;z<=616;z+=3)zs.push(z);
  xs.unshift(-3200);xs.push(2600);zs.unshift(-2800);zs.push(2800);
  for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length;j++){
    const x=xs[i],z=zs[j],d=seaDistance(x,z);
    const far=Math.min(1,d/92),crest=x>50&&x<92&&Math.abs(z)<412;
    const y=swell(x,z,0);
    const foam=crest?Math.max(Math.min(1,(y-.123)*6),d<2.48?.939:0):0;
    const hue=[32+53*(1-far)**2,96+113*(1-far)**2,135+53*(1-far)];
    tint.push(hue.map(v=>Math.round(v+(248-v)*foam)));
    const index=verts.push([q(x),q(y-.42),z])-1;
    if(!i||!j)continue;
    faces.push([index-zs.length-1,index-zs.length,index,index-1]);
    colors.push(water);
  }
  data.objects.push({group:'Coast',name:'Tide at sunrise',pose:[0,0,0,0],
    mesh:data.meshes.push({verts,faces,colors,tint,signs:[]})-1});
}
tideMesh();
const compressed = zlib.gzipSync(JSON.stringify(data),{level:7});
fs.writeFileSync(process.argv[2]||path.join(__dirname,'city-v7.json.gz'),compressed);
console.log({
  objects:data.objects.length,editable:data.objects.filter(o=>o.id!==undefined).length,
  sharedMeshes:data.meshes.length,materials:data.palette.length,walkers:snapshot.crowd.length,
  cars:snapshot.roster.length,bytes:compressed.length,camera
});
