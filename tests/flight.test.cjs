'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {dt,step,load}=require('./simulation.cjs');
const {worldData,game,petrelStart,petrelSpec,petrelMeshes,unpackSculpture,
  inWater,inBay,clamp,nearAngle,headingTo,range2D,aircraftPoint,aircraftSeat,lightBasis,driverHistory}=load(
  'petrelStart,petrelSpec,petrelMeshes,unpackSculpture,inWater,inBay,aircraftPoint,aircraftSeat,lightBasis');
const city=worldData();
function taxi(weather=1){
  const log=[],sim=game(city,{},m=>log.push(m)),s=sim.state;
  s.roster.length=1;s.crowd.length=0;sim.changeWeather(weather);
  sim.action('KeyF');Object.assign(s.ped,{x:46.96,z:112});step(sim,.49);
  step(sim,1.81,'KeyD','ShiftLeft');
  assert(s.ped.swim);assert.equal(sim.closest(),s.plane);
  sim.action('KeyF');
  const p=sim.player();
  assert.equal(p,s.plane);assert.equal(p.spec,petrelSpec);
  assert.equal(sim.rescue.offers().length,0);
  return {sim,p,s,log};
}

test('The Petrel can be boarded from shore. Flight controls, camera and hull use one frame of reference',()=>{
  const {sim,p,s}=taxi();
  let faces=0;
  for(const a of Object.values(petrelMeshes)){
    const {points,index,slot,palette}=unpackSculpture(a);
    assert(points.every(Number.isFinite)&&index.every(i=>i<slot.length));
    assert(slot.every(i=>i<palette.length));
    faces+=index.length/3;
  }
  assert(faces>14500);
  assert.deepEqual(p.body.g.parts.map(v=>v[2]),[24,25,26,27,28]);
  step(sim,2.85,'KeyW');
  assert(!p.airborne&&p.speed>11&&sim.camera(dt,1.7).wake);
  step(sim,4.53,'KeyW');
  assert(p.airborne&&p.y>25&&p.vy>6);
  assert(!sim.camera(dt,1.7).wake);
  sim.action('KeyF');assert.equal(sim.player(),p);
  step(sim,3.94);
  assert(Math.abs(p.vy)<.45&&p.speed>21);
  const yaw=p.yaw;
  step(sim,1.81,'KeyD');
  assert(p.roll>.69&&p.yawRate>.35&&nearAngle(yaw,p.yaw)>.38);
  assert(p.flight.wingLoad>1.17);
  const left=aircraftPoint(p,5,2.86,0),right=aircraftPoint(p,-5,2.86,0);
  assert(left[1]>right[1]+6);
  sim.action('KeyC');sim.action('KeyC');assert.equal(s.mode,2);
  const cam=sim.camera(.12,1.77),lens=aircraftSeat(p);
  assert.deepEqual(cam.pos,lens.pos);
  assert.equal(cam.roll,lens.roll);
  const [r,u,f]=lightBasis(cam.yaw,cam.pitch,cam.roll);
  for(const v of [r,u,f])assert(Math.abs(Math.hypot(...v)-1)<1e-6);
  for(const o of sim.scene())assert(Number.isFinite(o.x+o.y+o.z+o.a));
  const aim=p.flight.flaps;
  sim.action('KeyT');step(sim,.14);
  assert(!p.airborne&&p.flight.flaps>aim&&p.x===petrelStart.x);
  sim.action('KeyF');assert(sim.player().swim);
});

test('Landing on the floats works in calm water, chop and at the point of a boundary turn',()=>{
  for(const weather of [1,2])for(const seconds of [6,8.5,9,10]){
    const {sim,p,s,log}=taxi(weather);
    step(sim,seconds,'KeyW');
    assert(p.airborne&&p.y>11);sim.key.add('Space');
    for(let i=0;i<35/dt&&p.airborne;i++)sim.step(dt);
    step(sim,2,'Space');
    assert.equal(s.profile.landings,1,log.join(', '));
    assert(p.speed<.5&&!p.airborne&&inWater(p.x,p.z,2.15));
    assert(s.profile.flight>50&&s.profile.peakHeight>11);
    assert(!log.some(m=>m.includes('Hard contact')));
    sim.action('KeyF');assert(s.ped.swim&&sim.closest()===p);
  }
});

test('Full throttle over the islands uses continuous banked return turns',()=>{
  const {sim,p,s,log}=taxi(2);
  let turned=false,changes=0,lastX=p.x,lastZ=p.z;
  sim.key.add('KeyW');sim.key.add('ShiftLeft');
  for(let i=0;i<97/dt;i++){
    sim.step(dt);
    if(p.flight.turn&&!turned)changes++;
    turned=!!p.flight.turn;
    assert(inBay(p.x,p.z));
    assert(Math.hypot(p.x-lastX,p.z-lastZ)<.48);
    assert(p.y<143&&Math.abs(p.roll)<1.2);
    lastX=p.x;lastZ=p.z;
  }
  assert(s.profile.flight>2370);assert(changes>=2&&changes<=6);
  assert(!log.some(m=>m.includes('Hard contact')));
});

test('Contact with a building ends the attempt, returns to a mooring and preserves the map pin',()=>{
  const {sim,p,s,log}=taxi();
  const saved={x:120,z:31,marine:true,name:'Blue water'};sim.setWaypoint(saved);
  step(sim,7,'KeyW');
  const roof=city.bounds.find(v=>v.h>61&&v.w>9);
  Object.assign(p,{x:roof.x,z:roof.z,y:roof.h*.71});
  step(sim,.04);
  assert(p.flight.impact>0);assert.equal(s.waypoint,saved);
  step(sim,1.29);
  assert(!p.airborne&&p.x===petrelStart.x);
  assert(log.some(m=>m.includes('Hard contact')));
  assert(s.profile.landings===0);
});
