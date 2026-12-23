'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,step,dt}=require('./simulation.cjs');
const {outings,outingPin,postcards,game,worldData,range2D}=load('outings,outingPin,postcards');
const city=worldData();

test('Every local city guide photo has a matching free roam destination and useful GPS route',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  assert.equal(outings.length,20);
  assert.equal(new Set(outings.map(q=>q.id)).size,outings.length);
  for(const q of outings){
    const image=postcards[q.id];
    assert.match(image,/^data:image\/jpeg;base64,\/9j\//);
    assert.ok(!image.includes('http:'));
    assert.equal(q.hints.length,3);
    const pin=outingPin(q);
    assert.ok(sim.navigate(pin.x,pin.z,pin),q.name);
    assert.ok(s.waypoint&&s.route,q.name);
  }
});

test('Each activity starts with the right seat, vehicle or event and leaves a way back',()=>{
  for(const q of outings){
    const sim=game(city,{},()=>{}),s=sim.state;
    const player=sim.player(),original={x:player.x,z:player.z};
    assert.equal(sim.guide.reason(q),'',q.id);
    assert.ok(sim.guide.go(q),q.id);
    step(sim,.381);
    const cam=sim.camera(1/60,1.778);
    assert.ok(cam.pos.every(Number.isFinite),q.name);
    if(q.visit)assert.equal(s.visit?.kind,q.visit,q.name);
    if(q.ride)assert.ok(s.ride);
    if(q.fish)assert.ok(s.fishing);
    if(q.id==='mirage')assert.equal(s.inside?.kind,'lobby');
    if(q.id==='walk')assert.ok(s.ped&&!s.inside);
    if(q.id==='grove')assert.equal(s.inside?.shop?.id,'grove');
    if(q.dive)assert.equal(s.waypoint?.diveSite.id,0);
    if(q.target==='bike')assert.equal(sim.player().kind,'bike');
    if(q.target==='kestrel')assert.equal(sim.player().spec.name,'Kestrel 25');
    if(q.target==='plane')assert.equal(sim.player(),s.plane);
    if(q.target==='tern')assert.equal(sim.player(),s.tern);
    const blocked=!!(s.visit||s.ride||s.fishing||s.service||q.approach);
    assert.equal(!!sim.guide.busy(),blocked,q.name);
    if(q.wash){
      assert.equal(s.service.car,player);sim.wash.finish();continue;
    }else{
      assert.equal(sim.guide.returning(),player,q.name);
      if(q.approach){
        assert.ok(s.trainer.flight.practice);
        step(sim,18,'Space');assert.equal(s.trainer.airborne,false);
        step(sim,2,'KeyS');sim.reset();
      }
      if(q.visit||q.ride||q.fish){sim.action('KeyF');step(sim,.49)}
      assert.ok(!s.visit&&!s.ride&&!s.fishing,q.name);
      const back={target:'return'};
      assert.equal(sim.guide.reason(back),'',q.name);
      assert.ok(sim.guide.go(back),q.name);
      assert.ok(!s.ped,q.name);
    }
    assert.equal(sim.player(),player,q.name);
    assert.ok(range2D(player,original)<.014,q.name);
  }
});

test('Guide travel respects a pursuit, an active trip, a rolling car and blocked arrivals',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,p=sim.player();
  const q=outings.find(o=>o.id==='star');
  for(const k of ['heat','trip','rescue','practice','service']){
    const value=s[k];s[k]=1;
    assert.equal(sim.guide.go(q),false);assert.equal(sim.player(),p);s[k]=value;
  }
  p.speed=7;assert.equal(sim.guide.go(q),false);p.speed=0;
  const other=s.roster[1];Object.assign(other,{x:q.spot[0],z:q.spot[1]});
  assert.equal(sim.guide.go(q),false);
  assert.equal(sim.player(),p);assert.ok(!s.parked&&!s.visit);
  assert.ok(!sim.guide.go({spot:[1,0,0]}));
});

test('Returning from the bike leaves the same painted car and damage in the same space',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,car=sim.player(),initial=[car.x,car.z,car.yaw];
  const dent={engine:.144};car.damage=dent;car.soil=.543;
  assert.ok(sim.guide.go(outings.find(q=>q.id==='kite')));
  assert.equal(sim.player().kind,'bike');
  assert.equal(s.parked.vehicle,car);
  assert.ok(sim.guide.go({target:'return'}));
  assert.equal(car.damage,dent);assert.equal(car.soil,.543);
  assert.deepEqual([car.x,car.z,car.yaw],initial);
  assert.equal(sim.player(),car);
});

test('only a known gallery selection can open a guide card',()=>{
  const api=load('guideLink,outings');
  for(const q of api.outings)assert.equal(api.guideLink('#guide='+q.id),q);
  for(const value of ['#guide=','',undefined,'#guide=kite&go','kite','#guide=return','#guide=other'])
    assert.equal(api.guideLink(value),undefined);
});
