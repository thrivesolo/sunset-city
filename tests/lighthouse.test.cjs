'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,ground,land,driverHistory,sights,gannet:q,lookoutCount,lookouts}=load('gannet,sights,lookoutCount,lookouts');
const city=worldData();

function walk(){
  const sim=game(city,{},()=>{});
  sim.action('KeyF');step(sim,.7);
  return sim;
}
function enter(){
  const sim=walk();
  Object.assign(sim.player(),{x:q.door-.11,z:q.z,yaw:Math.PI/2});
  step(sim,.7);sim.action('KeyF');
  assert.equal(sim.state.visit.kind,'light');
  return sim;
}

test('A foot route across the breakwater reaches solid ground and the entrance',()=>{
  const sim=walk(),p=sim.player(),s=sim.state;
  const to=sights.find(k=>k.symbol==='light');
  assert(sim.navigate(to.x,to.z,to));
  const path=s.waypoint.leg;
  Object.assign(p,{...path[0],yaw:0});s.offset=0;
  for(const pt of path.slice(1)){
    for(let i=0;i<2600&&Math.hypot(pt.x-p.x,pt.z-p.z)>.156;i++){
      const scale=1/Math.max(.7,Math.hypot(pt.x-p.x,pt.z-p.z));
      s.analog.x=(pt.x-p.x)*scale;s.analog.y=(pt.z-p.z)*scale;
      sim.step(dt);assert(!p.swim);
    }
    assert(Math.hypot(pt.x-p.x,pt.z-p.z)<.16,'Obstructed at '+p.x+', '+p.z);
  }
  s.analog.x=s.analog.y=0;
  step(sim,.42);assert(land(p.x,p.z));
  assert.equal(ground(p.x,p.z),q.y);
  assert(!sim.physics.clear(q.x,q.z,.33));
  assert(!sim.physics.clear(q.east-.23,q.z,.33));
  assert(!land(q.east+2,q.z));assert(!land(54,q.z+5));
  sim.action('KeyF');assert(s.visit);
  step(sim,3);assert.equal(s.visit.phase,'stairs');
  step(sim,4,'KeyS');assert(!s.visit);
  assert.equal(s.profile.visits,0);assert(sim.physics.clear(p.x,p.z,.322));
});

test('The spiral climbs 144 steps, releases the pitch control and walks back down',()=>{
  const sim=enter(),s=sim.state,v=s.visit;
  let previous=-1,steps=new Set();
  sim.key.add('KeyW');
  for(let i=0;i<4500&&v.phase!=='gallery';i++){
    sim.step(dt);
    assert(v.height>=previous);previous=v.height;
    steps.add(v.step);
    if(i%23===0){
      const cam=sim.camera(dt,.49);assert(cam.pos.every(Number.isFinite));
      assert(Math.abs(cam.pos[1]-sim.player().y-1.625)<.025);
    }
  }
  assert.equal(steps.size,145);assert.equal(v.phase,'gallery');
  assert(Math.abs(v.height-27.36)<1e-7);
  step(sim,2,'KeyW');assert.equal(s.tilt,0,'Holding to climb should not tilt up');
  step(sim,.27);step(sim,.42,'KeyW');assert(s.tilt>.1);
  assert.equal(s.profile.visits,1);
  step(sim,1.2,'KeyD');sim.action('KeyX');
  step(sim,45);assert(!s.visit);
  assert(Math.abs(sim.player().x-q.door)<.2);
});

test('Keeper’s log requires real alignment and saves three separate targets',()=>{
  const sim=enter(),s=sim.state,v=s.visit;
  step(sim,1.1,'Space');assert.equal(v.phase,'gallery');assert(!v.scope);
  step(sim,.1);sim.action('KeyC');step(sim,2);
  assert(v.scope);assert.equal(v.focus,0);assert.equal(lookoutCount(s.profile),0);
  step(sim,.2,'Space');step(sim,.12);assert(!v.scope);
  for(let n=0;n<3;n++){
    assert.equal(v.target.name,lookouts[n].name);
    for(let j=0;j<560&&Math.abs(v.turn)>.033;j++)step(sim,dt,v.turn<0?'KeyA':'KeyD');
    sim.action('KeyC');
    for(let j=0;j<500&&v.aim>.008;j++){
      const keys=[];
      if(Math.abs(v.delta)>.005)keys.push(v.delta<0?'KeyA':'KeyD');
      if(Math.abs(v.pitchDelta)>.005)keys.push(v.pitchDelta<0?'KeyS':'KeyW');
      step(sim,dt,...keys);
    }
    assert(v.aim<.01&&v.focus>0&&v.scope);
    step(sim,1.56);assert(!v.scope);
    assert.equal(lookoutCount(s.profile),n+1);
  }
  assert(!v.target);
  assert.equal(driverHistory(s.profile).lookouts,7);
  assert.equal(driverHistory({lookouts:8}).lookouts,0);
  sim.action('KeyF');assert(!s.visit);
  assert(sim.physics.clear(sim.player().x,sim.player().z,.324));
  step(sim,1.2);sim.action('KeyF');sim.action('KeyC');step(sim,.12);
  assert.equal(s.visit.scanned,3);
  sim.action('KeyT');assert(!s.visit);assert(sim.player().x<10);
});
