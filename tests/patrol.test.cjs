'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {dt,step,load,game,worldData,ground,range2D,nearAngle,createCollisionWorld}=require('./simulation.cjs');
const {patrolCanSee,patrolLights,carContact,bodyContact,person,Geometry}=load('patrolCanSee,patrolLights,carContact,bodyContact,person,Geometry');
const city=worldData();
function scenario(foot=false,weather=0){
  const events=[];
  const sim=game(city,{},m=>events.push(m)),s=sim.state;
  s.roster.splice(1);s.crowd.length=0;
  if(foot)sim.action('KeyF');
  sim.changeWeather(weather);s.heat=1;s.heatTime=19;s.hour=13;
  sim.patrol.report(sim.player());
  return {sim,s,p:sim.player(),events};
}
test('Daylight, weather, bearing and cover constrain sight and a low barrier can be seen over',()=>{
  const block={x:1.89,z:44,w:2,d:2.3,h:4},world=createCollisionWorld({bounds:[block],ramps:[]});
  const s={hour:12,rain:0},unit={x:1.87,z:75,y:0,yaw:0},p={x:2,z:3,y:0,kind:'sport'};
  const canSee=()=>patrolCanSee(world,unit,p,s);
  assert(!canSee());block.h=.45;assert(canSee());
  s.hour=21;assert(!canSee());s.hour=13;s.rain=1;assert(!canSee());
  s.rain=0;unit.yaw=Math.PI;assert(!canSee());
  p.z=72;assert(canSee());p.swim=true;assert(!canSee());
  assert.deepEqual(Array.from({length:10},(_,i)=>patrolLights((i+.5)/12)),[1,0,1,0,0,-1,0,-1,0,0]);
});
test('The unit approaches from outside the near field, uses four tyre contacts and stops with bumper clearance',()=>{
  for(let weather of [0,1,2]){
    const {s,p,sim,events}=scenario(false,weather);
    sim.step(dt);
    const c=s.pursuit[0];assert(range2D(c,p)>51&&c.z>p.z);
    let high=0,braking=false;
    for(let i=0;i<7*90;i++){
      const yaw=c.yaw;
      sim.step(dt);
      high=Math.max(high,c.speed);
      braking||=c.braking&&range2D(c,p)>14;
      assert(!carContact(c,p));assert(Math.abs(nearAngle(yaw,c.yaw))<=.032);
      assert.equal(c.patch.length,4);assert(c.gripUse<=1.000001);
    }
    assert(s.pinned>2);assert(braking&&high>16);
    assert(range2D(c,p)>4.746&&c.speed<.5);
    step(sim,3);
    assert.equal(s.heat,0);assert(!s.seen&&!s.report&&!s.pursuit.length);
    assert.match(events.at(-1),/Caught/);
  }
});
test('A real turn around a block involves braking and a change of direction while moving',()=>{
  const {sim,s,p}=scenario();
  Object.assign(p,{x:-96,z:-90,y:ground(-96,-90)});sim.patrol.report(p);sim.step(dt);
  const c=s.pursuit[0];
  Object.assign(c,{x:0,z:-48,yaw:0,speed:13,planTime:0,y:ground(0,-48)});
  let turn=false,brake=false,hidden=false;
  for(let i=0;i<920;i++){
    const yaw=c.yaw;
    sim.step(dt);
    assert(!c.recovering&&!carContact(c,p));
    if(!s.seen)hidden=true;
    if(c.braking&&c.z>-89)brake=true;
    if(Math.abs(c.yaw)>.27&&Math.abs(c.yaw)<1.2){
      assert(c.speed<11&&c.speed>1.2&&c.z<-85);turn=true;
    }
    assert(Math.abs(nearAngle(yaw,c.yaw))<dt*2.85);
  }
  assert(brake&&hidden&&turn&&s.seen);
  assert(range2D(c,p)<7.4);
});
test('After losing sight patrols have the old report, then leave with their lights off',()=>{
  const {sim,s,p,events}=scenario();
  step(sim,.22);
  const {x,z}=s.report;assert(s.seen);
  Object.assign(p,{x:-286,z:270,y:ground(-286,270)});
  step(sim,3.8);
  assert(!s.seen&&s.heat>0);
  assert.equal(s.report.x,x);assert.equal(s.report.z,z);
  assert.equal(s.pursuit.length,1);
  const c=s.pursuit[0];
  step(sim,10);
  assert(!s.heat&&!c.responding&&!s.pinned&&!s.report);
  assert.match(events.at(-1),/evaded/);
});
test('On foot, officers leave the unit, walk around parked cars, and return when the driver moves off',()=>{
  const {sim,s,p}=scenario(true);
  const parked=s.roster[0];
  // Stand at the far door so the parked car blocks a straight approach.
  p.x=parked.x+1.38;
  let exit=false,walk=false;
  for(let i=0;i<90*12&&!s.pinned;i++){
    sim.step(dt);
    const w=s.pursuit[0].walker;
    if(!w)continue;
    if(w.exit>0&&w.exit<1)exit=true;
    if(w.exit===1&&w.speed>.1)walk=true;
    assert(!w.reaction&&!bodyContact(w,parked,.295));
    if(i%37===0){
      sim.camera(dt,16/9);const scene=sim.scene();
      assert(scene.every(o=>!o.g.dynamic||o.g.data.every(Number.isFinite)));
    }
  }
  assert(exit&&walk&&s.pinned>0);
  const c=s.pursuit[0];
  sim.action('KeyF');assert.equal(sim.player(),parked);
  step(sim,7,'KeyW');assert(!c.walker);assert.equal(s.pinned,0);
});
test('Uniform details remain valid while crossing each animation detail distance',()=>{
  for(let seed=80;seed<84;seed++)for(let near of [true,false]){
    for(let action of ['idle','walk','seat','stumble','impact']){
      const g=new Geometry();
      person(g,seed,2.42,action==='seat'?-1:1,action,near);
      assert(g.n>900&&g.data.every(Number.isFinite));
    }
  }
});
