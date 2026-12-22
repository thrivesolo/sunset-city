'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {game,worldData,car,tick,advance,step,dt,load,ground}=require('./simulation.cjs');
const {roadVehicles,carContact,garageChoices,cycleAnchor}=load('roadVehicles,carContact,garageChoices,cycleAnchor');

test('Kite 9 has motorcycle dimensions, rolling radii and a distinct traction limit in the wet',()=>{
  assert.ok(garageChoices.includes('bike'));
  assert.ok(roadVehicles.bike.mass<roadVehicles.sedan.mass*.3);
  const a=car('bike');
  assert.equal(carContact(a,car('bike',{x:a.x+1.24})),null);
  assert.ok(carContact(a,car('sedan',{x:a.x+1.24})));
  function run(wet){
    const c=car('bike');
    let t=0;
    while(c.speed<26.82&&t<6){tick(c,{gas:1},{wet});t+=dt}
    assert.ok(c.speed>=26.82);
    const start=c.z;
    let n=0;
    while(c.speed>.02&&n++<360)tick(c,{brake:1},{wet});
    assert.ok(Math.abs(c.speed)<.04);
    assert.ok(c.pitch<-.024&&c.braking);
    assert.notEqual(c.wheelPhase[0],c.wheelPhase[2]);
    return {t,d:start-c.z};
  }
  const dry=run(0),wet=run(1);
  assert.ok(dry.t>2.53&&dry.t<3.16&&wet.t>dry.t+.69);
  assert.ok(dry.d>25&&dry.d<30&&wet.d>dry.d+3);
});

test('a fast turn begins with counter-steer, settles onto the bank and unwinds',()=>{
  for(const d of [-1,1]){
    const c=car('bike',{speed:20});
    advance(c,6,{steer:d});
    assert.ok(c.rack*d<0&&c.lean*d<0);
    advance(c,65,{steer:d});
    assert.ok(c.roll*d<-.65&&Math.abs(c.roll)<.91);
    assert.ok(c.yawRate*d>.43&&c.rack*d>0);
    assert.ok(Math.abs(c.yawRate*c.speed+Math.tan(c.roll)*9.81)<.57);
    const a=cycleAnchor(c,c.pitch,c.roll);
    assert.ok(a.y<c.y&&Math.hypot(a.x-c.x,a.z-c.z)>.24);
    advance(c,85,{});
    assert.ok(Math.abs(c.roll)<.006&&Math.abs(c.yawRate)<.005);
  }
});

const city=worldData();
test('wheelies lift and land progressively, and the driver log keeps the distance',()=>{
  const sim=game(city,{},()=>{});
  assert.ok(sim.changeModel('bike'));
  const c=sim.player(),s=sim.state;
  step(sim,.31,'KeyW','Space');
  assert.ok(c.wheelie<.02);
  step(sim,2.1,'KeyW','Space');
  assert.ok(c.pitch>.5&&c.wheelRun>17);
  const best=s.profile.bestWheelie;
  assert.equal(best,c.wheelRun);
  assert.ok(s.skill.score>0&&s.profile.motorcycle>best);
  assert.ok(!sim.changeModel('sport'));
  assert.ok(!sim.dispatch.available());
  step(sim,1.5);
  assert.equal(c.wheelRun,0);
  assert.ok(Math.abs(c.pitch)<.03&&s.profile.bestWheelie>=best);
  step(sim,2.5,'KeyS');
  assert.ok(c.speed>=-1.851);
});

test('a hard wall hit separates rider and moving bike and keeps the lift prompt at the hotel',()=>{
  const sim=game(city,{},()=>{});
  assert.ok(sim.changeModel('bike'));
  const c=sim.player(),s=sim.state;
  Object.assign(c,{x:-2,z:65,yaw:-Math.PI/2,speed:16,y:ground(-2,65)});
  step(sim,1.08);
  assert.ok(s.ped?.reaction?.doll&&c.tip&&c.recovering);
  assert.equal(s.vehicle,null);
  assert.equal(s.parked.vehicle,c);
  sim.action('KeyF');assert.equal(s.vehicle,null);
  step(sim,3.3);
  assert.ok(!s.ped.reaction&&c.tip.hit&&Math.abs(c.roll)>1&&!c.recovering);
  assert.ok(Math.hypot(s.ped.x-c.x,s.ped.z-c.z)>.8);
  Object.assign(s.ped,{x:s.parked.x,z:s.parked.z});
  assert.equal(sim.closest(),c);
  assert.ok(!sim.visits.near());
  sim.action('KeyF');
  assert.equal(s.vehicle,c);
  assert.ok(!s.parked&&!c.tip&&!c.roll);
});

test('a minor bump stays rideable and a high-speed collision transfers momentum to another vehicle',()=>{
  for(const speed of [5,20]){
    const sim=game(city,{},()=>{});
    sim.changeModel('bike');
    const c=sim.player(),s=sim.state;
    const o=s.roster.find(q=>q!==c&&q.kind==='sedan'&&!q.route);
    s.roster.splice(0,s.roster.length,c,o);
    Object.assign(o,{x:2,y:c.y,z:52,yaw:0,speed:0});
    Object.assign(c,{x:2,z:57,yaw:0,speed});
    step(sim,.6);
    assert.ok(o.z<51.999);
    assert.equal(!!s.ped?.reaction,speed>10);
    if(speed>10){
      step(sim,2.9);
      assert.ok(c.tip.hit&&!s.ped.reaction&&s.ped.z<c.z-3);
    }
  }
});
