// Local, repeatable tests of the v6 scene and physical handoffs.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const files=[...read('index.html').matchAll(/<script src="([a-z]+\.js)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'ui.js');
const {game,worldData,ground,carContact,resolveCarContact,fallRig,range2D,ragMesh}=
  Function(files.map(read).join('\n;\n')+'\nreturn {game,worldData,ground,carContact,resolveCarContact,fallRig,range2D,ragMesh}')();
const city=worldData(),dt=1/90;
function setup(){
  const sim=game(city,{},()=>{}),s=sim.state,c=sim.player();
  const tick=(steps,...keys)=>{
    for(const key of keys)sim.key.add(key);
    for(let j=0;j<steps;j++)sim.step(dt);
    sim.key.clear();
  };
  return {sim,s,c,tick};
}
function frame(sim){
  sim.snapshot();
  const cam=sim.camera(dt,16/9,null,.5);
  assert(cam.pos.every(Number.isFinite)&&Number.isFinite(cam.pitch));
  const items=sim.scene(.5);
  for(const o of items)if(o.g.dynamic)assert(o.g.data.every(Number.isFinite));
  return items;
}
{
  const {s,c,sim,tick}=setup();
  const mesh=frame(sim).find(o=>o.car===c).g;
  assert(mesh.n/27>20000);
  const parts=n=>mesh.parts.filter(v=>v[2]===n);
  assert.equal(parts(1).length,4);
  assert.equal(parts(12).length,2);
  assert.equal(parts(13).length,4);
  assert(city.guests.some(g=>g.pose==='dine'));
  sim.action('KeyF');tick(26);
  const opening=frame(sim).filter(o=>o.vehicle===c.body.vehicle);
  assert.equal(opening.length,2);
  assert(c.body.vehicle[2]>.95&&c.body.vehicle[3]===-1);
  tick(45);assert(s.ped);sim.action('KeyF');tick(62);
  frame(sim);assert(s.vehicle===c&&c.body.vehicle[2]===0);
  sim.action('KeyN');assert(s.slow);assert(sim.startRun('ocean'));assert(!s.slow);
  sim.action('KeyN');sim.action('KeyU');assert(!s.slow&&!s.practice);sim.endRun();
}
{
  const {sim,s,c,tick}=setup(),traffic=s.roster[6],before={...traffic};
  const old={x:c.x,z:c.z,y:c.y},prior={kind:c.kind,panels:new Float32Array(16),lamps:new Float32Array(4)};
  c.damage=prior;sim.action('KeyU');
  assert(s.practice&&!s.race&&!c.damage&&!sim.dispatch.available());
  let max=0;
  for(let i=0;i<350;i++){
    tick(1,'KeyW');
    max=Math.max(max,c.roll);
    if(i%47===0)frame(sim);
  }
  assert(max>6.1&&!c.tumble&&!c.overturned&&c.speed>17,'Fast launch should return to wheels');
  assert(range2D(traffic,before)<.0001);
  sim.action('KeyT');tick(120,'KeyW');tick(510);
  assert(c.overturned&&!c.tumble&&Math.abs(c.roll)>3.1,'A shorter run should end on the roof');
  sim.action('KeyF');assert(s.vehicle===c);frame(sim);
  sim.action('KeyT');assert(!c.overturned&&!c.tumble&&!c.roll&&!c.speed);
  sim.action('KeyU');assert(!s.practice&&range2D(old,c)<.0001&&c.y===old.y&&c.damage===prior);
}
{
  const {c,sim,s,tick}=setup(),other=s.roster[1];
  s.roster.length=2;s.crowd.length=0;
  Object.assign(c,{x:-3.22,yaw:Math.PI/2,speed:51,z:48});
  Object.assign(other,{x:0,yaw:0,z:48});
  const hit=carContact(c,other);
  resolveCarContact(c,other,hit,sim.physics);
  assert(other.tumble&&other.airborne,'Side impulse should lift and roll the other car');
  tick(690);assert(!other.tumble&&Number.isFinite(other.roll));
}
{
  const {sim,s,c,tick}=setup();
  s.roster.splice(1);s.crowd.length=0;
  sim.action('KeyF');tick(60);
  const p=s.ped,from={...p},rig=fallRig(0);
  assert.equal(Object.keys(rig.points).length,18);
  for(const mode of ['standing','run','jump','roof','curb']){
    sim.action('KeyT');Object.assign(p,{x:from.x,y:from.y,z:from.z,yaw:0});
    if(mode==='roof')Object.assign(p,{x:c.x,z:c.z,y:c.y+1.31,perch:c});
    if(mode==='curb')Object.assign(p,{x:8.96,y:ground(8.96,c.z),yaw:1.57});
    if(mode==='run')tick(36,'ShiftLeft','KeyW');
    if(mode==='jump')tick(25,'Space','KeyW');
    const start={...p};
    sim.action('KeyZ');const d=p.reaction.doll;
    assert.equal(d.nodes.length,18);
    const y=d.q.hips[1];tick(1);assert(Math.abs(d.q.hips[1]-y)<.085);
    let low=Infinity;
    for(let j=0;p.reaction&&j<440;j++){
      tick(1);low=Math.min(low,d.q.head[1]);
      if(j%19===0){
        for(const n of d.nodes){
          assert(n.every(Number.isFinite));
          assert(n[1]>=sim.physics.elevation(n[0],n[2])+n.radius-.001);
        }
        for(const [a,b,l,h] of d.links){
          const length=Math.hypot(...a.map((v,k)=>v-b[k]));
          assert(length>=l-.09&&length<=h+.09,'Constrained joint length');
        }
        assert(ragMesh(d,p).data.every(Number.isFinite));
      }
    }
    assert(!p.reaction&&low<.63,mode+' must recover after falling');
    if(mode==='run')assert(range2D(start,p)>3);
    tick(20,'KeyW');assert(p.speed>0);
  }
}
{
  const {sim,s,c,tick}=setup();
  s.roster.splice(1);s.crowd.length=0;
  assert(sim.dispatch.accept(1));
  Object.assign(c,{x:s.trip.from.x,z:s.trip.from.z});tick(310);
  assert.equal(s.trip.stage,'driving');
  c.speed=24;s.trip.lastSpeed=24;tick(24,'KeyD');
  assert(s.trip.comfort<1&&s.trip.caution==='Sharp turn');
  assert(Math.abs(c.sway)>.02);
  const before=s.trip.comfort;sim.dispatch.impact(14);
  assert(s.trip.comfort<before&&s.trip.caution==='Collision');
}
console.log('V6 model, hinges, stunt practice, rollover, five physical falls, seat load and passenger feedback passed');
