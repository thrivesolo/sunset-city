'use strict';
// Standalone deterministic traffic and crowd checks. No browser or storage.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const files=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'ui.js');
const api=Function(files.map(read).join('\n;\n')+
  '\nreturn {trafficSystem,pedestrianSystem,makeRoadNetwork,rng,carContact,range2D,createCollisionWorld,worldData};')();
const terrain=api.createCollisionWorld(api.worldData());
const step=1/90;

function drive({edge=0,turned=false,blocker,clear=false,position=46,lateral=0,rotation,expectStop=false}={}){
  const roster=[],crowd=[];
  const traffic=api.trafficSystem(api.makeRoadNetwork(),roster,crowd,api.rng(1945));
  const c={...traffic.spawn(edge),kind:'sport',speed:10.4,y:-.031,steer:0,blocked:0};
  const r=c.route,a=r.inlet;
  const at=(t,side=0)=>({x:a.x+t*a.dx-side*a.dz,z:a.z+t*a.dz+side*a.dx});
  r.along=22;Object.assign(c,at(r.along));
  const wreck={...at(position,lateral),kind:'suv',y:c.y,yaw:c.yaw+(rotation??(turned?Math.PI/2:0)),speed:0,
    overturned:turned,damage:turned?null:{engine:.41}};
  roster.push(c,wreck);
  const parked={...at(46,4.29),kind:'sedan',y:c.y,yaw:c.yaw,speed:0};
  if(blocker==='car')roster.push(parked);
  if(blocker==='person')crowd.push(at(46,3.41));
  const side=()=>api.range2D(c,at(r.along));
  let peak=0,held=false;
  for(let i=0;i<16/step&&r.along<68;i++){
    if(blocker==='late'&&i===3/step)crowd.push(at(49,3.25));
    if(clear&&i===7/step)crowd.length=0;
    const previous={...c};
    traffic.update(c,step,i*step,null,[]);
    for(const other of roster)if(other!==c)assert(!api.carContact(c,other),'Vehicle contact during pass');
    for(const w of crowd)assert(api.range2D(c,w)>2.65,'Passed through a bystander');
    assert(terrain.footprints(c.x,c.z,c.yaw,1.01,c.y),'Car left the roadway');
    assert(api.range2D(c,previous)<.172,'Position discontinuity');
    peak=Math.max(peak,side());
    assert(peak<4.13,'Too far from the through lane');
    if(i>5/step&&i<7/step&&c.speed<.1)held=true;
  }
  if(blocker||expectStop)assert(held,'Driver should wait where passing is unsafe');
  if(blocker&&!clear||expectStop){
    assert(r.along<position-5&&peak<.01,'Driver squeezed past a fixed obstruction');
  }else{
    assert(peak>2.5&&r.along>=68,'Driver should clear the wreck');
    assert(!r.pass&&side()<.001,'Driver should rejoin the original lane');
  }
}
for(const edge of [0,1,2])for(const turned of [true,false])drive({edge,turned});
drive({blocker:'car'});drive({blocker:'person'});
drive({blocker:'person',clear:true});
drive({blocker:'late',clear:true});
// A skewed wreck can protrude from a neighbouring lane. Do not begin a
// manoeuvre with no room to steer, or without room to merge before a light.
for(const position of [30,65])for(const lateral of [-3,0,3]){
  drive({position,lateral,rotation:1.08,expectStop:true});
}

function witness(fallen){
  const w={x:14.39,z:23,base:14.39,yaw:Math.PI,seed:3,dir:1,pace:1.32,motion:0,limit:372};
  const person={x:15.18,z:26,base:14.39,reaction:{action:'impact'}};
  const car={x:10.2,z:23,kind:'sedan',overturned:true,speed:0};
  const event=fallen?person:car;
  const crowd=fallen?[w,person]:[w];
  const move=api.pedestrianSystem(crowd,fallen?[]:[car],terrain);
  const player={x:0,z:0};
  for(let i=0;i<8/step;i++){
    move(player,step,i*step,0);
    assert(api.range2D(w,event)>1.15);
    if(i===32){
      assert(!w.moving&&w.attention>0);
      assert(Math.abs(Math.PI-w.yaw)>.1,'Witness did not turn');
    }
  }
  assert(w.z>29&&!w.attention,'Witness should resume walking');
}
witness(false);witness(true);
console.log('Lane changes, blocked passes, yield and merge, and pedestrian reactions passed');
