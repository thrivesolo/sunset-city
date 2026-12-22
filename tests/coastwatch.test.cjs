'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {game,worldData,headingTo,nearAngle,range2D,clamp,dt,step,load}=require('./simulation.cjs');
const city=worldData();
function launch(i){
  const sim=game(city,{},()=>{}),s=sim.state;
  s.vehicle=s.boats.at(i);
  // The boat tests retain all vessel traffic. Road vehicles and street
  // crowds have their own tests and do not enter this stretch of open sea.
  s.roster.length=1;s.crowd.length=0;
  return sim;
}
test('Both beach craft can finish Coast Watch calls using the actual controls and route',()=>{
  for(const [index,id,weather] of [[-1,0,1],[-1,1,1],[-2,0,1],[-1,0,2],[-2,2,2]]){
    const sim=launch(index),s=sim.state,b=s.vehicle,control=s.analog;
    sim.changeWeather(weather);
    const saved={x:212,z:193,name:'Sunset',marine:true};
    sim.setWaypoint(saved);
    const offer=sim.rescue.offers().find(q=>q.to.id===id);
    assert(offer);assert(sim.rescue.accept(id));assert(!sim.navigate(12,36));
    let actions=0;
    for(let i=0;i<82/dt&&s.rescue;i++){
      const r=s.rescue,route=s.route.path,way=route[1]||s.waypoint;
      const angle=nearAngle(b.yaw,headingTo(b,way)),stop=Math.min(6.75,b.spec.length+1.29);
      const turning=4.4+18*Math.max(0,Math.cos(1.4*Math.min(Math.abs(angle),2.4)))**2;
      const braking=Math.sqrt(16*Math.max(0,range2D(b,way)-stop));
      const desired=Math.min(31-Math.abs(angle)*4,turning,Math.max(route.length>2?5.18:0,braking));
      control.x=clamp((angle-b.yawRate*.48)*1.97,-1,1);
      control.throttle=clamp((desired-b.speed)*.55);
      if(b.speed>desired+.8||r.approach)sim.key.add('Space');
      else sim.key.delete('Space');
      if(r.ready){
        assert(Math.abs(b.speed)<1.28);
        sim.action('KeyF');actions++;
        control.throttle=control.x=0;
      }
      sim.step(dt);
      if(i%60===0&&r.transfer){
        const camera=sim.camera(dt,1.777);
        assert(camera.pos.every(Number.isFinite));
        for(const o of sim.scene())assert(Number.isFinite(o.x+o.y+o.z+o.a));
      }
    }
    assert(!s.rescue,'Rescue did not reach the green marks');
    assert.equal(actions,2);assert.equal(s.vehicle,b);
    assert.equal(s.profile.rescues,1);assert(s.receipt.rescue);
    assert(s.profile.rescuePay>=offer.fare&&s.profile.rescuePay<=offer.fare+offer.bonus);
    assert.equal(s.waypoint,saved);assert(s.skill.dirty);
    if(index===-1&&id===0)assert.equal(s.profile.cleanRescues,1);
  }
});

test('Active calls lock the route, reset and cancellation never pay, GPS avoids a moored vessel',()=>{
  const {fairway,waterGraph}=load('fairway,waterGraph');
  const sim=launch(-1),s=sim.state,b=s.vehicle;
  sim.rescue.accept(0);sim.action('KeyF');
  assert(s.rescue&&!s.rescue.transfer&&s.vehicle===b);
  sim.rescue.cancel();assert(!s.rescue&&!s.waypoint);assert.equal(s.profile.rescues,0);
  sim.rescue.accept(0);step(sim,1.41,'KeyW');sim.action('KeyT');
  assert.equal(b.x,b.home[0]);assert(!s.rescue&&!s.receipt&&!s.waypoint);
  const before=[{x:166,z:80},{x:166,z:170}],sea=waterGraph();
  const other={...s.boats[0],x:166,z:131,yaw:0};
  const path=fairway(before.slice(),b,[other],sea.clear);
  assert.equal(path.length,4);
  for(let i=1;i<path.length;i++){
    const a=path[i-1],end=path[i];
    assert(sea.clear(a,end));
    for(let t=0;t<=1;t+=.025){
      const d=range2D({x:a.x+t*(end.x-a.x),z:a.z+t*(end.z-a.z)},other);
      assert(d>other.spec.length+b.spec.beam);
    }
  }
});
