'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {game,worldData,step,range2D}=require('./simulation.cjs');
const city=worldData(),lobby=city.rooms.find(r=>r.kind==='lobby');
test('Walking west through the Mirage door reaches reception on the street level',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  sim.action('KeyF');step(sim,.88);
  const p=sim.player();
  Object.assign(p,{x:-13.774,z:65,y:.14,yaw:-Math.PI/2});s.offset=p.yaw;
  step(sim,2.84,'KeyW');step(sim,.24);
  assert(s.inside===lobby&&p.x<-19);
  assert(sim.camera(1/60,16/9).indoor);
  assert.equal(sim.lobby.people.length,2);
  assert(sim.lobby.people.every(w=>s.staff.includes(w)));
  assert(sim.lobby.travelers.every(w=>s.crowd.includes(w)));
  assert.equal(city.seats.filter(q=>q.inside==='lobby').length,4);
  assert(sim.scene().every(o=>Number.isFinite(o.x+o.z+o.y)));
});
test('The lift returns to the lobby, and each visitor can reach their next stop',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  sim.action('KeyF');step(sim,.83);const p=sim.player();
  Object.assign(p,lobby.lift);step(sim,.1);
  assert.equal(sim.visits.near()?.kind,'pool');
  sim.action('KeyF');step(sim,.8);
  assert(s.visit?.viaLobby&&p.y>14);
  sim.action('KeyF');step(sim,.68);
  assert(!s.visit&&s.inside===lobby&&range2D(p,lobby.lift)<.1);
  const origins=sim.lobby.travelers.map(w=>({x:w.x,z:w.z}));
  const distances=origins.map(()=>0);
  for(let i=0;i<40;i++){
    step(sim,.367);
    sim.lobby.travelers.forEach((w,j)=>{
      distances[j]=Math.max(distances[j],range2D(w,origins[j]));
      assert(sim.physics.clear(w.x,w.z,.24,.14));
    });
  }
  assert(distances.every(d=>d>1.44),distances.join(','));
});
