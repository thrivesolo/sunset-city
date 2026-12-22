'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,step,dt}=require('./simulation.cjs');
const {suds,sudsStop,soilBody,game,worldData,ground,driverHistory,damageBody,garageModels}
  =load('suds,sudsStop,soilBody,damageBody');
const city=worldData();
function drive(kind='sport',direction=1){
  const sim=game(city,{},()=>{}),p=sim.player();
  if(p.kind!==kind)assert.ok(sim.changeModel(kind));
  Object.assign(p,{x:suds.x+.18,z:suds.z+direction*3.9,y:ground(suds.x,suds.z),yaw:direction>0?.045:Math.PI+.045});
  step(sim,.57);
  damageBody(p,p.x+.37,p.z+2.21,0,-1,24,.5);
  p.soil=.86;assert.ok(p.damage);
  return {sim,p,s:sim.state};
}

test('loose surfaces coat the lower body faster and rain slowly rinses it off',()=>{
  const accrue=(surface,wet=0,soil=0)=>{
    const p={speed:12,kind:'sedan',soil,surface};
    for(let i=0;i<900;i++)soilBody(p,wet,dt);
    return p.soil;
  };
  assert.ok(accrue('sand')>.5&&accrue('grass')>.21);
  assert.ok(accrue('asphalt')<.008);
  assert.ok(accrue('asphalt',1,.82)<.82);
});

test('washing drives the carriage from the entry rail to the other end, cleans and releases the car',()=>{
  const {sim,p,s}=drive();
  const dest=sim.navigation.destination(suds.x,suds.z,sudsStop,p);
  assert.equal(dest.x,suds.x);assert.equal(dest.z,suds.z);
  assert.equal(sim.wash.offer(),'Wash & repair');
  sim.action('KeyF');assert.ok(s.service);
  step(sim,4.91);assert.ok(p.soap>.55&&p.rinse>.92&&p.soil<.55);
  const back=s.service.rail;
  sim.action('KeyC');assert.ok(sim.camera(dt,1.78).cockpit.rinse>.92);
  step(sim,3.33);assert.ok(s.service.rail>back+.98);
  sim.action('KeyC');
  const cam=sim.camera(dt,1.78);
  assert.ok(cam.pos.every(Number.isFinite)&&cam.sparks.length>0);
  step(sim,8);
  assert.equal(s.service,null);assert.equal(p.soil,0);assert.equal(p.soap,0);
  assert.equal(p.damage,null);assert.equal(s.profile.washes,1);
  assert.equal(driverHistory(s.profile).washes,1);
  assert.equal(sim.wash.offer(),undefined);
  step(sim,2.18,'KeyW');
  assert.ok(p.z<suds.z-15&&p.speed>9&&!p.damage);
});

test('both ends fit every garage car and leaving halfway does not award a repair',()=>{
  const {sim,p,s}=drive('suv',-1);
  for(const model of garageModels){
    assert.ok(sim.changeModel(model));
    assert.ok(sim.physics.footprints(suds.x,suds.z,0,1.097,.15));
  }
  sim.action('KeyF');step(sim,4.72);assert.ok(s.service);
  sim.action('KeyF');assert.ok(p.damage&&!s.service&&s.profile.washes===0);
  assert.ok(!p.soap&&!p.rinse);
  step(sim,.35);sim.action('KeyF');assert.ok(s.ped);
  const other=drive('classic',-1);
  other.sim.action('KeyF');step(other.sim,3.39,'Space');
  assert.ok(!other.s.service&&!other.p.damage);
  step(other.sim,2.5,'KeyW');assert.ok(other.p.z>suds.z+11);
});
