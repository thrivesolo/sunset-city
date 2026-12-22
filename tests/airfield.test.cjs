'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,azure,onStrip,sights,aircraftRig,flightDynamics,driverHistory,
  landingWheels,Geometry,aircraftPoint}=load('azure,onStrip,sights,aircraftRig,flightDynamics,landingWheels,Geometry,aircraftPoint');
const world=worldData();

function board(weather=1){
  const sim=game(world,{},()=>{}),s=sim.state,p=s.trainer;
  sim.changeWeather(weather);
  sim.action('KeyF');Object.assign(s.ped,{x:p.x+2.85,z:p.z});
  step(sim,.69);
  assert.equal(sim.closest(),p);
  assert.equal(sim.physics.clear(p.x,p.z,.46),false);
  sim.action('KeyF');
  assert.equal(sim.player(),p);
  assert.ok(sim.physics.clear(p.x,p.z,.46));
  return {sim,s,p,f:p.flight};
}

test('Runway 36 GPS, parked hull, pilot, wheel contacts and launch all use the same strip',()=>{
  const {sim,s,p,f}=board();
  const target=sights.find(q=>q.name==='Runway 36');
  const d=sim.navigation.destination(target.x,target.z,target,s.roster[0]);
  assert.ok(d.walk>7&&d.leg&&d.driveEnd);
  const g=new Geometry();landingWheels(g);
  assert.deepEqual(g.parts.map(q=>q[2]),[47,48,49,50]);
  let low=1;
  for(let i=0;i<g.n;i+=9)low=Math.min(low,g.raw[i+1]);
  assert.ok(Math.abs(p.y+low)<.009&&onStrip(p.x,p.z));
  assert.ok(!sim.camera(dt,1.77).wake);
  step(sim,2,'KeyW');
  assert.ok(f.paved&&p.speed>8.3&&f.gear===1&&f.spin>6);
  step(sim,5,'KeyW');
  assert.ok(!f.paved&&p.airborne&&p.y>18&&f.gear===0);
  assert.ok(sim.trail.start());assert.equal(s.tour.index,0);
  sim.action('KeyT');
  assert.equal(s.tour,null);
  assert.ok(f.paved&&!p.airborne&&p.y===azure.earth&&p.x===azure.x);
});

test('a missed approach releases steering immediately, and a second approach can be flown to a stop',()=>{
  const {sim,s,p,f}=board(2);
  assert.ok(sim.practiceArrival());
  step(sim,3,'Space');
  assert.ok(f.approach&&f.gear>.99&&p.vy<0);
  step(sim,1.72,'KeyW');
  assert.ok(!f.approach&&f.gear===0&&p.vy>1);
  sim.practiceArrival();
  step(sim,16,'Space');
  assert.ok(!p.airborne&&f.paved&&f.gear===1&&Math.abs(p.speed)<.03);
  assert.ok(p.z>174&&p.z<240&&Math.abs(p.x-azure.x)<2.4);
  assert.ok(!sim.camera(dt,1.8).wake);
  assert.equal(s.profile.stripLandings,1);assert.ok(s.profile.bestArrival>35);
  assert.equal(driverHistory(s.profile).bestArrival,s.profile.bestArrival);
  sim.action('KeyF');step(sim,.79);
  assert.ok(s.ped&&!s.ped.swim&&!sim.physics.clear(p.x,p.z,.371));
  sim.action('KeyF');assert.equal(sim.player(),p);
  step(sim,7,'KeyW');assert.ok(p.airborne&&p.y>16);
});

test('late controls, offset approaches in both directions and crosswinds produce landings through the full force model',()=>{
  const {sim,s,p,f}=board();
  const flying=flightDynamics(p,sim.physics,s,{},()=>{},()=>{},()=>{});
  for(const rain of [0,.38,1])for(const x of [-31,24])for(const wait of [0,3.21])for(const yaw of [-.12,.134]){
    assert.ok(sim.practiceArrival());
    s.rain=s.wet=rain;s.elapsed=3.36;
    p.x=azure.x+x;p.yaw=yaw;
    const prior=s.profile.stripLandings;
    const cmd={gas:0,brake:0,steer:0,fast:false};
    for(let i=0;i<18*90&&!f.impact;i++){
      cmd.handbrake=i>=wait*90;s.elapsed+=dt;
      flying.step(dt,cmd);aircraftRig(p,dt,true,false);
      if(f.paved&&p.speed<.1)break;
    }
    assert.ok(f.paved&&p.speed<.11&&!f.impact&&onStrip(p.x,p.z),[rain,x,wait,yaw,p.x,p.z].join(','));
    assert.equal(s.profile.stripLandings,prior+1);
    assert.ok(aircraftPoint(p,0,1,0).every(Number.isFinite));
  }
});

test('flying over Sunset Causeway keeps the camera above the deck',()=>{
  const {sim,s,p}=board();
  step(sim,7,'KeyW');
  Object.assign(p,{x:-480,z:15.6,y:47,yaw:Math.PI,airborne:true});
  s.looking=0;s.offset=0;
  let eye;
  for(let i=0;i<137;i++)eye=sim.camera(1/60,1.78);
  assert.ok(eye.pos[1]>p.y&&Math.abs(eye.pos[2])<8,eye.pos.join(','));
});
