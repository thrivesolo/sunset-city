'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,car,advance,tick}=require('./simulation.cjs');
const {setupCode,roadTest,fitParts,roadSpec,roadVehicles,garageChoices,roadGrip,approachDistance,
  game,worldData,drivetrain}=load('setupCode,roadTest,fitParts,roadSpec,roadVehicles,garageChoices');
test('All 180 garage setups can launch and brake in the dry and rain with both unit systems',()=>{
  const before=JSON.stringify(roadVehicles);
  for(const kind of garageChoices)for(const t of '0123')for(const d of '012')for(const s of '012'){
    const id=t+d+s;
    for(const wet of [0,1])for(const metric of [true,false]){
      const result=roadTest(kind,id,wet,metric);
      assert(result.time>1.8&&result.time<10,kind+' '+id+' '+result.time);
      assert(result.metres>20&&result.metres<58,kind+' '+id+' '+result.metres);
    }
  }
  assert.equal(JSON.stringify(roadVehicles),before);
});
test('Grip, individual wet contact and brake guidance follow the tires on the player car only',()=>{
  const sport=car('sport',{speed:23}),rain=car('sport',{speed:23}),stock=car('sport',{speed:23});
  fitParts(sport,'100');fitParts(rain,'200');
  const weather={wet:0,wetAt:x=>Number(x>1.6)};
  for(const p of [sport,stock,rain])tick(p,{},weather);
  assert(sport.patch[0].limit>stock.patch[0].limit&&rain.patch[0].limit<stock.patch[0].limit);
  assert(sport.patch[1].limit<stock.patch[1].limit&&rain.patch[1].limit>stock.patch[1].limit);
  assert(approachDistance(rain,1)<approachDistance(stock,1));
  assert(approachDistance(stock,1)<approachDistance(sport,1));
  fitParts(sport,'300');
  assert(roadGrip(roadSpec(sport),'sand',0)>roadGrip(roadSpec(stock),'sand',0)*1.33);
  assert.equal(roadSpec(stock),roadVehicles.sport);
  const brake=(code,wet)=>roadTest('sport',code,wet).metres;
  assert(brake('200',1)<29&&brake('100',1)>39&&brake('100',0)<25);
});
test('Final drive changes upshift speed, revs and torque. Firm springs reduce brake dive',()=>{
  for(const kind of garageChoices){
    const p=car(kind),q=car(kind);
    fitParts(p,'011');fitParts(q,'022');
    assert(roadSpec(p).thrust>roadSpec(q).thrust&&p.top<q.top);
    p.speed=q.speed=roadVehicles[kind].gears[1];drivetrain(p,1/90);drivetrain(q,1/90);
    assert.equal(p.gear,2);assert.equal(q.gear,1);
    p.speed=q.speed=24;
    for(const c of [p,q])advance(c,52,{brake:1});
    assert(p.pitch<q.pitch-.006,kind);
    fitParts(p,'000');assert.equal(roadSpec(p),roadVehicles[kind]);
  }
});
test('Changing model cannot carry a stale fitment or overwrite a parked car',()=>{
  for(const code of [undefined,null,'2101','a','__proto__',[],212,'999','030','003'])assert.equal(setupCode(code),'000');
  const sim=game(worldData(),{},()=>{}),c=sim.player(),other=sim.state.roster.find(o=>o!==c&&o.kind==='sport');
  fitParts(c,'212');
  assert.equal(roadSpec(other),roadVehicles.sport);
  assert(sim.startRun('pelican'));sim.endRun();assert.equal(c.tune.code,'212');
  assert(sim.changeModel('suv'));assert.equal(roadSpec(c),roadVehicles.suv);
  assert.equal(c.top,roadVehicles.suv.top);assert.equal(roadSpec(other),roadVehicles.sport);
});
