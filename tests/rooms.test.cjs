'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,roomAt,visibleDoors,chassis,nearestSeat}=load('roomAt,visibleDoors,nearestSeat');
const city=worldData();
const dining=city.rooms.find(q=>q.kind==='diner');
function arrive(r=dining){
  const sim=game(city,{},()=>{});
  sim.action('KeyF');step(sim,.871);
  const p=sim.player();
  Object.assign(p,{x:r.x,z:r.z+r.F+5.281,yaw:0});sim.state.offset=0;
  return sim;
}
test('Street doors open for a walker, stay clear of the camera and protect the room from cars',()=>{
  const {physics}=arrive();
  for(const r of city.rooms){
    const {x,z}=r.door;
    assert(roomAt(city,x-r.sn,.15,z-r.cs)===r);
    assert.equal(roomAt(city,x-r.sn,r.ceiling+r.y+.1,z-r.cs),undefined);
    assert.equal(roomAt(city,x+2*r.sn,.15,z+2*r.cs),undefined);
    assert(physics.clear(x,z,.337,.15));
    for(const j of [-1,1]){
      const u=j*(r.opening+.171),side=r.point(j*(r.u+.14),r.F-6);
      assert(!physics.clear(x+u*r.cs,z-u*r.sn,.316,.15));
      assert(!physics.clear(side.x,side.z,.316,.15));
    }
    for(const t of Object.values(chassis))assert(!physics.footprints(x,z,-r.a,t.width*.962,.15));
    const closed=r.panels.map(q=>[q.panel.x,q.panel.z]);
    const out=[];
    visibleDoors(out,[r],{x:x-3.9*r.sn,y:.14,z:z-3.9*r.cs},[x-.1*r.sn,1.57,z-.1*r.cs]);
    assert.equal(out.length,4);
    for(const [i,o] of out.entries()){
      assert(o.g.data.every(Number.isFinite));
      assert(Math.hypot(o.x-closed[i][0],o.z-closed[i][1])>r.opening);
    }
    assert.deepEqual(closed,r.panels.map(q=>[q.panel.x,q.panel.z]));
  }
});
test('A continuous walk through Starling lets the player sit, drink, stand and walk back outside',()=>{
  const sim=arrive(),p=sim.player(),s=sim.state;
  sim.changeWeather(2);
  step(sim,6.21,'KeyW');step(sim,.13);
  assert.equal(s.inside,dining);
  assert(sim.camera(1/60,1.777).indoor);
  assert.equal(sim.visits.near()?.kind,'seat');
  const start={x:p.x,z:p.z};
  sim.action('KeyF');step(sim,.832);
  assert.equal(s.visit.seat.kind,'counter');
  sim.action('KeyX');step(sim,1.42);
  assert(s.visit.sip>.44&&s.visit.sip<.6);
  sim.snapshot();sim.step(dt);
  const cam=sim.camera(1/60,1.777,null,.82);
  assert(cam.indoor&&cam.pos.every(Number.isFinite));
  const model=sim.scene(.82).find(o=>o.self);
  assert(model.g.n>84000&&model.g.data.every(Number.isFinite));
  step(sim,1.5);sim.action('KeyF');step(sim,.7);
  assert(!s.visit&&sim.physics.clear(p.x,p.z,.316,p.y));
  assert(Math.hypot(start.x-p.x,start.z-p.z)<.163);
  step(sim,5,'KeyS');
  assert(!s.inside&&p.z>dining.door.z+2);
  assert(!sim.camera(1/60,1.777).indoor);
});
test('The jukebox has its own record selection and seats cannot be used through glass',()=>{
  const sim=arrive(),s=sim.state,p=sim.player(),j=dining.jukebox;
  p.x=j.x+1.014;p.z=j.z;
  step(sim,.2);
  assert.equal(sim.visits.near()?.kind,'jukebox');
  for(const n of [2,0,1]){
    sim.action('KeyF');step(sim,.15);
    assert.equal(s.jukebox,n);assert.equal(s.station,0);assert(!s.visit);
  }
  for(const q of city.seats.filter(q=>q.inside==='diner'&&q.z>dining.door.z-1.2)){
    p.x=q.x;p.z=dining.z+dining.F+.17;
    assert.notEqual(nearestSeat(city.seats,sim.physics,p,2.2),q);
  }
});
