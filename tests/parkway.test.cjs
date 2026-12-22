'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,car,tick,dt,step,clamp,roadSurface,ground,game,worldData,cruiseControl,garageModels}=require('./simulation.cjs');
const {keyway:k,keyBanks,keyPace,keySteering,inWater,inChannel,waterGraph,sights,carContact}=
  load('keyway,keyBanks,keyPace,keySteering,inWater,inChannel,waterGraph,sights,carContact');
const city=worldData();
const start=()=>game(city,{},()=>{});
const close=(a,b,tolerance)=>assert(Math.abs(a-b)<tolerance,a+' differs from '+b);

test('The survey matches both traffic lanes, deck heights, curb barriers and two navigation channels',()=>{
  const {physics}=start(),sea=waterGraph();
  close(k.total,990,.1);
  for(let s=0;s<=k.total;s+=.72)for(let v of [-4.85,-2.43,0,2.43,4.85]){
    const {x,y,z,yaw}=k.point(s,v);
    assert.equal(roadSurface(x,z),'asphalt');
    close(y,ground(x,z),.009);
    assert(physics.footprints(x,z,yaw,1.023,y),'lane blocked at '+s+' / '+v);
  }
  for(const s of [74,184,435,619,822])for(const v of [-8.41,8.41]){
    const {x,y,z}=k.point(s,v);
    assert(!physics.clear(x,z,.28,y+.44));
  }
  for(const s of [117,156,194,524,555,667,767,848]){
    const {x,z}=k.point(s);
    assert(ground(x,z)>8.5&&inChannel(x,z)&&inWater(x,z,2.7));
    assert(sea.clear(k.point(s,-22),k.point(s,22)));
  }
  for(const {x,z} of keyBanks.columns)assert(!inWater(x,z));
  for(const s of [45,235,443,905])assert(!sea.clear(k.point(s,-22),k.point(s,22)));
});

test('The navigator uses the nearer entrance, follows the curved deck and recognizes a wrong-way approach',()=>{
  const sim=start(),p=sim.player(),site=sights.find(a=>a.parkway);
  for(const s of [0,5,49,173,457,810,k.total-4,k.total]){
    Object.assign(p,k.point(s,2.45));
    if(s>k.key)p.yaw+=Math.PI;
    assert(sim.navigate(site.x,site.z,site));
    const route=sim.state.route;
    assert.equal(route.turn,'finish');assert.equal(route.street,site.name);
    close(route.meters,Math.abs(k.key-s),.4);
    for(const {x,z} of route.path)assert.equal(roadSurface(x,z),'asphalt');
    p.yaw+=Math.PI;sim.navigate(site.x,site.z,site);
    assert.equal(sim.state.route.turn,'uturn');
  }
});

test('Hold-to-cruise takes every garage car across the parkway in either direction in rain',()=>{
  const {physics,network}=start(),empty={roster:[],crowd:[],elapsed:0};
  for(let kind of garageModels)for(let dir of [1,-1]){
    const p=car(kind,k.point(dir>0?0:k.total,dir*2.27));
    if(dir<0)p.yaw+=Math.PI;
    let worst=0;
    for(let t=0;t<75;t+=dt){
      const input={fast:true,steer:0,gas:0,brake:0};
      cruiseControl(p,input,empty,network,physics);
      tick(p,input,{collision:physics,wet:1,assist:1});empty.elapsed+=dt;
      const q=k.nearest(p.x,p.z,16);
      if(!q){if(t>1)break;continue}
      worst=Math.max(worst,Math.abs(q.v-2.47*dir));
    }
    assert(worst<.63,kind+' off by '+worst);
    const exit=k.point(dir>0?k.total:0,dir*2.47);
    close(p.z,exit.z,.23);close(p.x,exit.x,.18);
    Object.assign(p,k.point(475,2.28));
    const override={fast:true,steer:-.72,gas:0,brake:0};
    cruiseControl(p,override,empty,network,physics);
    assert.equal(override.steer,-.72);
  }
});

test('Pelican Dash can be won through real steering and pedals, saves a ghost, and restores free roam',()=>{
  for(let weather of [0,1,2]){
    const sim=start(),p=sim.player(),s=sim.state;
    sim.changeWeather(weather);
    const {x,z,yaw}=p;
    const saved=s.roster.map(c=>[c.x,c.z,c.speed]);
    assert(sim.startRun('pelican'));
    const r=s.race;
    assert.notEqual(p.kind,r.rival.kind);assert(!carContact(p,r.rival));
    step(sim,3,'KeyW');
    assert.equal(r.rivalArc,0);
    for(let i=0;i<90*52&&!r.done;i++){
      // Sample steering and throttle at 10 Hz, as discrete keyboard presses.
      if(i%9===0){
        const q=k.nearest(p.x,p.z)||{...k.at(0),v:2.45};
        const steer=keySteering(p,q,1,2.45);
        const error=keyPace(p,q,s.wet,2.45,31,.72)-p.speed;
        sim.key.clear();
        if(Math.abs(steer)>.47)sim.key.add(steer<0?'KeyA':'KeyD');
        if(error>-.3)sim.key.add('KeyW');else if(error< -1)sim.key.add('KeyS');
      }
      sim.step(dt);
    }
    assert(r.done&&r.won&&r.record&&r.unlocked);
    assert.equal(r.splits.length,9);assert(r.time<40&&r.rivalArc>770);
    assert.equal(s.profile.duels,1);assert.equal(s.heat,0);
    assert(sim.startRun('pelican',{time:r.time,splits:r.splits,kind:r.kind,trace:r.trace}));
    sim.key.clear();step(sim,7);
    assert(s.race.ghost);assert(s.race.rival.speed>6);
    sim.endRun();
    assert.deepEqual([p.x,p.z,p.yaw],[x,z,yaw]);
    assert.deepEqual(s.roster.map(c=>[c.x,c.z,c.speed]),saved);
  }
});

test('Sol actually finishes and brakes past the line. A slower drive gets a result and no win reward',()=>{
  const sim=start(),p=sim.player(),s=sim.state;
  sim.startRun('pelican');const r=s.race;
  step(sim,4);
  for(let i=0;i<90*72&&!r.done;i++){
    const q=k.nearest(p.x,p.z)||{...k.at(0),v:2.22};
    s.analog.x=keySteering(p,q,1,2.22);
    s.analog.throttle=clamp((18-p.speed)*.36+.094);
    s.analog.brake=clamp((p.speed-18)*.34);
    sim.step(dt);
  }
  assert(r.done&&!r.won&&!r.unlocked);
  assert(r.rivalTime>40&&r.rivalTime<46);assert.equal(s.profile.duels,0);
  assert(r.rival.z<288&&r.rival.z>224);close(r.rival.speed,0,.05);
});
