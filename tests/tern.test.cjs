'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {step,dt,load}=require('./simulation.cjs');
const {game,worldData,helipads,heliStops,closestPad,rotorFloor,range2D,ternRig,ground,aircraftSeat,driverHistory}
  =load('helipads,heliStops,closestPad,rotorFloor,ternRig,aircraftSeat');
const city=worldData();
function board(){
  const sim=game(city,{},()=>{}),s=sim.state,p=s.tern,f=p.flight;
  sim.action('KeyF');Object.assign(s.ped,heliStops[0]);step(sim,.611);
  assert.equal(sim.closest(),p);
  assert.equal(sim.physics.clear(p.x,p.z,.47,p.y+.3),false);
  sim.action('KeyF');assert.equal(sim.player(),p);
  assert.equal(sim.physics.clear(p.x,p.z,.47,p.y+.3),true);
  return {sim,s,p,f};
}

test('all four helipads have a curb, walking leg, open boarding point and rotor clearance',()=>{
  const {sim,s,p}=board();
  assert.equal(helipads.length,4);
  for(const [i,q]of heliStops.entries()){
    const d=sim.navigation.destination(q.x,q.z,q,s.roster[0]);
    assert.ok(d?.leg&&d.driveEnd&&d.walk>17);
    assert.equal(d.name,q.name);
    assert.ok(sim.physics.clear(q.x,q.z,.377,ground(q.x,q.z)));
    assert.ok(rotorFloor(sim.physics,helipads[i].x,helipads[i].z)<4);
    assert.ok(!city.seats.some(o=>range2D(helipads[i],o)<7.38));
  }
  assert.deepEqual(p.body.g.parts.map(a=>a[2]),[51,52]);
  assert.ok(!sim.practiceArrival()&&!sim.trail.start());
  assert.equal(sim.state.vehicle,p);
});

test('Tern rises, descends, hovers, banks with momentum and recovers to its base',()=>{
  const {sim,s,p,f}=board();
  step(sim,4.59,'ShiftLeft');step(sim,3.21);
  assert.ok(p.airborne&&p.y>31&&Math.abs(p.vy)<.19);assert.ok(!sim.camera(dt,1.78).wake);
  const top=p.y;
  step(sim,1.91,'KeyS','ShiftLeft');step(sim,2.66);
  assert.ok(p.y<top-10&&p.y>7&&Math.abs(p.vy)<.27);
  step(sim,3.2,'KeyW');assert.ok(p.speed>23&&Math.abs(p.pitch)>.08);
  step(sim,1.42,'KeyW','KeyA');assert.ok(Math.abs(p.roll)>.09&&Math.abs(p.lateral)>2);
  assert.ok(aircraftSeat(p).pos.every(Number.isFinite));
  sim.action('KeyF');assert.equal(sim.player(),p);
  step(sim,8.42);assert.ok(Math.abs(p.speed)<.25&&Math.abs(p.vy)<.45);
  step(sim,.32,'Space');assert.equal(f.to,closestPad(p));
  step(sim,.12,'KeyD');assert.equal(f.to,null);
  sim.action('KeyT');assert.ok(!p.airborne&&f.paved);
  assert.ok(p.x===helipads[0].x&&s.profile.peakHeight>31&&p.y===helipads[0].y);
});

test('guided flights cover every pairing and settle on the skids without hitting an obstruction',()=>{
  const {sim,s,p,f}=board();
  const idle={steer:0,gas:0,brake:0};
  for(const rain of [0,1]){
    s.rain=s.wet=rain;
    for(const i of [1,2,1,3,0,2,3,1,0,3,2,0]){
      const q=helipads[i];
      assert.ok(sim.taxi.go(q));
      let minimum=100,sink=0;
      for(let j=0;j<90*43;j++){
        s.elapsed+=dt;
        sim.taxi.step(dt,idle);ternRig(p,dt,true,false);
        if(range2D(p,closestPad(p))>6)minimum=Math.min(minimum,p.y-rotorFloor(sim.physics,p.x,p.z));
        if(p.y<q.y+1.5)sink=Math.min(sink,p.vy);
        if(!p.airborne&&j>90)break;
      }
      assert.ok(!p.airborne&&f.paved&&f.pad===q&&f.to===null);
      assert.ok(minimum>8&&sink>-1.5,[i,minimum,sink].join(', '));
      assert.equal(p.y,q.y);assert.equal(p.yaw,q.yaw);
    }
  }
  assert.equal(s.profile.airTaxis,24);assert.equal(driverHistory(s.profile).airTaxis,24);
});

test('an empty stop calls in a single flight and the same airframe can be boarded again',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,p=s.tern;
  sim.action('KeyF');Object.assign(s.ped,heliStops[2]);step(sim,.658);
  assert.equal(sim.visits.near()?.kind,'helipad');sim.action('KeyF');
  assert.equal(p.flight.remote,true);assert.equal(sim.closest(),null);
  step(sim,2);assert.ok(p.airborne&&p.y>3);
  step(sim,32);assert.equal(p.flight.pad,helipads[2]);
  assert.equal(s.profile.airTaxis,0);assert.equal(sim.closest(),p);
  sim.action('KeyF');assert.equal(sim.player(),p);
  step(sim,.599);sim.action('KeyF');assert.ok(s.ped&&!s.ped.swim);
  assert.ok(!sim.physics.clear(p.x,p.z,.431,p.y+.3));
});
