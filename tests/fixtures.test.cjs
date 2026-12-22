'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {step,game,worldData,ground,dt,range2D,runCatalog}=require('./simulation.cjs');
const city=worldData();
const prop=(fixture,z)=>city.furniture.find(o=>o.fixture===fixture&&Math.abs(o.x)<11&&o.z===z);
function setup(box,speed=20,margin=9){
  assert(box,'missing test street fixture');
  const sim=game(city,{},()=>{}),s=sim.state,c=sim.player();
  s.roster.splice(1);s.crowd.length=0;sim.changeWeather(1);
  const side=Math.sign(box.x);
  Object.assign(c,{x:box.x-margin*side,z:box.z,speed,yaw:side*Math.PI*.5});
  return sim;
}
test('A light tap stops at a hydrant, a hard strike shears it, the facade beyond stays solid',()=>{
  const box=prop('hydrant',17);
  const tap=setup(box,3,3.6);
  step(tap,2);
  assert(tap.physics.active(box));assert(tap.player().x>box.x+2);assert(!tap.fixtures.active.size);
  const fast=setup(box);step(fast,.35);
  assert(!fast.physics.active(box));assert(fast.physics.clear(box.x,box.z,.05));
  assert(fast.player().speed>13&&fast.player().speed<19);
  assert(tap.physics.active(box));assert(!tap.physics.clear(box.x,box.z,.05));
  step(fast,3);
  assert(fast.player().x>box.x-4);assert(Math.abs(fast.player().speed)<1);
  assert(fast.player().damage.engine);
});
test('Water spreads, affects grip, has a stable mesh when paused, and can be shut off by hand',()=>{
  const box=prop('hydrant',17),sim=setup(box),f=sim.fixtures;
  step(sim,1);
  const q=f.active.get(box);assert(q&&q.pressure>.99);assert(!f.wetAt(box.x+3,box.z));
  assert(f.soundLevel>.54);
  step(sim,6);assert(f.wetAt(box.x+3,box.z)>.9);assert(!f.wetAt(box.x+6,box.z));
  assert.equal(f.pools[2],Math.fround(q.radius));
  sim.camera(dt,16/9);
  const a=sim.scene();
  assert(a.includes(q.stream)&&a.includes(q.valve)&&!a.includes(q.o));
  const g=q.stream.g.data.slice();
  assert(g.length>5000&&g.every(Number.isFinite));
  sim.scene();
  assert.deepEqual(g,q.stream.g.data);
  sim.action('KeyF');
  const p=sim.player();
  assert(!p.kind);
  Object.assign(p,{x:box.x+.51,z:box.z+.7});assert.equal(f.valve(p),q);
  sim.action('KeyF');step(sim,.39);
  assert.equal(sim.player(),p);assert(p.low>.75);assert(!f.valve(p));
  step(sim,.97);assert(!q.pressure);assert(q.radius>3);
  assert(!sim.scene().includes(q.stream));assert.equal(f.soundLevel,0);
  step(sim,1,'KeyS');assert(range2D(p,box)>1.42);
});
test('Lamps pivot, fall and stop. A post beside a tree has a much shorter arc',()=>{
  for(const box of [prop('lamp',20),prop('sign',38),prop('lantern',66)]){
    const sim=setup(box);
    step(sim,1);
    const q=sim.fixtures.active.get(box);
    assert(q&&q.tilt>0&&q.spec.hinge);
    step(sim,4);
    assert(q.rest&&q.tilt<=Math.PI*.5);
    assert(q.y>=ground(q.x,q.z));assert(q.y<q.o.y+q.spec.h);
    if(box.fixture==='sign')assert(q.tilt<.4);
    if(box.fixture==='lamp'){
      assert(q.tilt>1.4);
      const scene=sim.scene();
      assert(!scene.includes(city.objects[box.partner]));assert(scene.includes(q.body));
      assert(q.body.g.n>q.o.g.n);
    }
  }
});
test('A knocked bin sheds paper. The street is restored only once both objects are out of view',()=>{
  const box=prop('bin',73),sim=setup(box);
  step(sim,.62);
  const f=sim.fixtures,q=f.active.get(box);
  assert(q&&q.scraps.length>=6&&q.vy!==0);
  assert(sim.scene().includes(q.paper));
  for(let i=0;i<65*90;i++)f.step(dt,sim.player());
  assert(!q.paper&&q.rest);assert(!sim.physics.active(box));
  sim.player().x=box.x+310;
  f.step(dt,sim.player());
  assert(sim.physics.active(box));assert.equal(f.active.size,0);
  assert(sim.scene().includes(q.o));
});

test('Time trials and stunt practice have their own street state and restore the flasher',()=>{
  const box=prop('hydrant',17),sim=setup(box),car=sim.player();
  step(sim,2.3);
  const q=sim.fixtures.active.get(box),age=q.age,radius=q.radius;
  assert.equal(car.indicator,2);
  for(const event of ['trial','stunt']){
    if(event==='trial')assert(sim.startRun(runCatalog[0].id));
    else sim.action('KeyU');
    assert(!sim.fixtures.active.size&&sim.physics.active(box));
    assert(!sim.fixtures.pools[3]&&!car.indicator);
    step(sim,3.6);
    if(event==='trial')assert(sim.endRun());else sim.action('KeyU');
    assert.equal(sim.fixtures.active.get(box),q);
    assert.equal(q.age,age);assert.equal(q.radius,radius);
    assert(!sim.physics.active(box));assert(sim.fixtures.pools[3]>.64);
    assert.equal(car.indicator,2);
  }
});
