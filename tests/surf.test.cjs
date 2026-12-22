'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,breaks,boardClub,driverHistory,surfCount,surfHeight,range2D,
  characterRenderer,Geometry,overlapsHull}=load('breaks,boardClub,surfCount,surfHeight,characterRenderer,Geometry,overlapsHull');
const city=worldData();

test('The five board racks support automatic takeoff, steering, weather and a return to the rack',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  const club=boardClub(s,{cue(){}},()=>{},{particle(){}});
  for(const b of breaks)for(const rain of [0,1])for(const carve of [false,true]){
    s.rain=rain;s.elapsed=0;
    const p={x:26.018,z:b.rack,y:-.06},origin={...p};
    assert.ok(club.near(p)&&sim.physics.clear(p.x,p.z,.305,p.y));
    const v=club.start(p);
    assert.equal(v.phase,'ready');
    for(let i=0;i<2000&&v.phase!=='end';i++){
      const u={steer:0,gas:0,brake:0,handbrake:true};
      if(carve&&v.phase==='ride'){
        u.handbrake=false;u.steer=v.time>1.52&&v.time<2.07?-b.dir:v.time>2.57&&v.time<3.12?b.dir:0;
      }
      const prevY=p.y;
      s.elapsed+=dt;club.step(v,p,dt,u);
      assert.ok(Math.abs(prevY-p.y)<.111,[b.name,i,rain,v.phase,prevY,p.y,v.heading,p.yaw,v.offset].join(' '));
      assert.ok(Math.abs(v.roll)<.64&&Math.abs(v.pitch)<.57);
      assert.ok(s.boats.every(o=>!overlapsHull(o,p.x,p.z,1)));
    }
    assert.ok(v.success&&v.distance>30&&v.score>545,[b.name,rain,carve,v.finish,v.score,v.distance].join(' '));
    assert.equal(v.chain,carve?2:0,[b.name,rain,carve,v.chain,v.score].join(' '));
    club.leave(v,p);
    assert.equal(range2D(p,origin),0);
  }
  const data=driverHistory(s.profile);
  assert.equal(surfCount(data),5);assert.equal(data.surfRides,20);assert.ok(data.surfBest>1100);
  assert.equal(surfCount(driverHistory({breaks:128})),0);
});

test('A missed wave allows a restart and the real player can carve, look around and exit',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  sim.action('KeyF');step(sim,.9);
  const p=s.ped,car=s.parked.vehicle;
  Object.assign(p,{x:26.018,y:-.06,z:78,yaw:Math.PI/2});
  sim.action('KeyF');const v=s.visit;
  assert.equal(v.kind,'surf');
  step(sim,.1,'Space');step(sim,3.4);
  assert.equal(v.finish,'Missed the wave');assert.equal(v.score,0);
  sim.action('KeyX');step(sim,4.71,'Space');step(sim,.631,'KeyA');
  assert.equal(v.phase,'ride');assert.equal(v.chain,1);
  assert.ok(surfHeight(p.x,p.z,v.wave)>.185);
  for(let i=0;i<3;i++){
    const cam=sim.camera(dt,1.777);
    assert.ok(cam.pos.every(Number.isFinite));assert.equal(cam.hideSubject,i===2);
    assert.ok(cam.wake&&cam.breaker[3]>0);
    sim.action('KeyC');
  }
  step(sim,8.7);assert.equal(v.phase,'end');assert.ok(v.success);
  sim.action('KeyF');step(sim,.2);
  assert.ok(!s.visit&&!p.club&&!p.surf);
  assert.equal(p.x,26.018);assert.equal(p.z,78);assert.equal(s.parked.vehicle,car);
});

test('The foot and hand topology stays continuous through a surf takeoff',()=>{
  const actors=characterRenderer(()=>new Geometry());
  const p={x:66,z:90,club:true,perch:true,rail:.632};
  let n;
  for(let j=0;j<=12;j++){
    actors.begin([63,2,91],.513);
    const g=actors.pose(Object.assign(p,{boardRise:j/12}),0,.261,1,'surf');
    if(!n)n=g.n;
    assert.ok(g.dynamic&&n===g.n&&g.data.every(Number.isFinite));
  }
});
