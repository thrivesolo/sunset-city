'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,nearestSeat,range2D,ground}=load('nearestSeat');
const city=worldData();
function walk(sound={}){
  const sim=game(city,sound,()=>{});
  sim.action('KeyF');step(sim,.741);return sim;
}
function go(sim,x,z){
  const p=sim.player();
  Object.assign(p,{x,z,y:ground(x,z)});step(sim,.323);sim.action('KeyF');step(sim,.612);
}
function frame(sim){
  sim.snapshot();sim.step(dt);sim.camera(1/60,1.782,null,.32);
  const view=sim.state.camera;
  assert(view.pos.every(Number.isFinite));
  assert(Number.isFinite(view.yaw+view.pitch));
  if(!view.hideSubject){
    const actor=sim.scene(.32).find(o=>o.self);
    assert(actor.g.n>84000&&actor.g.data.every(Number.isFinite));
  }
  return view;
}

test('Every offered chair has an open approach separate from the seated guests',()=>{
  const sim=walk(),p=sim.player();
  assert(city.seats.length>300);
  for(const seat of city.seats){
    assert(!city.guests.some(g=>Math.abs(g.y-seat.y)<1&&range2D(g,seat)<.53));
    let found=false;
    approach:for(const r of [.72,1.081,1.448,1.69]){
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        p.x=seat.x+Math.sin(a)*r;p.z=seat.z-Math.cos(a)*r;p.y=ground(p.x,p.z);
        if(!sim.physics.clear(p.x,p.z,.329,p.y))continue;
        if(nearestSeat(city.seats,sim.physics,p)!==seat)continue;
        if(sim.visits.near()?.kind==='seat'){found=true;break approach}
      }
    }
    assert(found,'No approach to '+seat.kind+' at '+seat.x+' '+seat.z);
  }
});

test('The promenade bench advances daylight only on command and releases its occupant if broken',()=>{
  const sim=walk(),s=sim.state;
  s.dayCycle=false;
  go(sim,18.31,59.11);
  const v=s.visit,b=v.seat.fixture;
  assert.equal(v.seat.kind,'bench');
  assert(!frame(sim).hideSubject);
  sim.action('KeyC');assert(frame(sim).hideSubject);
  const initial=s.hour;
  step(sim,1.2,'Space');const end=s.hour;
  assert(end-initial>1.56);step(sim,.558);assert.equal(end,s.hour);
  assert(!s.dayCycle);
  sim.physics.disable(b);step(sim,.1);
  assert(!s.visit&&!s.ped.perch);assert(!sim.visits.near());
  sim.physics.disable(b,false);assert.equal(sim.visits.near().kind,'seat');
});

test('The café and rooftop bar use the same drink, camera and stand-up controls',()=>{
  const heard=[],sim=walk({drink:k=>heard.push(k)}),s=sim.state;
  go(sim,-11.61,33.44);
  for(const kind of ['cafe','bar']){
    if(kind==='bar'){
      go(sim,-14.68,65);assert.equal(s.visit.kind,'pool');
      Object.assign(s.ped,{x:-39.09,z:58.1});step(sim,.281);
      sim.action('KeyF');step(sim,.17);frame(sim);
    }
    assert.equal(s.visit.seat.kind,kind);assert(!frame(sim).hideSubject);
    sim.action('KeyX');step(sim,1.258);
    assert(s.visit.sip>.37);assert(!frame(sim).hideSubject);
    step(sim,1.631);assert.equal(s.visit.sip,0);
    sim.action('KeyF');step(sim,.33);
    assert(!s.ped.perch&&!s.visit?.seat);
  }
  assert.equal(s.visit.kind,'pool');sim.action('KeyF');step(sim,.32);
  assert(!s.visit&&!s.ped.club);
  assert.deepEqual(heard,['glass','sip','glass','glass','sip','glass']);
});

test('A beach chair faces the sea, supports photos and returns to a clear patch of sand',()=>{
  const sim=walk(),s=sim.state;
  go(sim,32.37,66.931);assert.equal(s.visit.seat.kind,'lounge');
  assert(!frame(sim).hideSubject);
  sim.camera(dt,.56,{distance:3.577,height:.82,yaw:2.411,tilt:-.217,fov:1.24});
  assert.equal(s.camera.fov,1.24);
  sim.action('KeyF');step(sim,.62);assert(!s.visit&&!s.ped.swim);
  assert(sim.physics.clear(s.ped.x,s.ped.z,.32,s.ped.y));
});
