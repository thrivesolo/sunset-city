'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {load,dt,coast,step}=require('./simulation.cjs');
const {game,worldData,buoyancy,marineDrive,launchCraft,hullContact,swell,craftSpecs,
  overlapsHull,unpackSculpture,fleetMeshes,roadSpeed}=load('buoyancy,marineDrive,launchCraft,hullContact,swell,craftSpecs,overlapsHull,unpackSculpture,fleetMeshes,roadSpeed');
const city=worldData();
const craft=(kestrel,fields={})=>Object.assign(launchCraft({x:230,y:-.42,z:560,a:Math.PI,g:{kestrel}}),fields);
function run(b,duration,control={},rain=0,boats=[b]){
  let maxRoll=0,hits=0,air=0;
  for(let t=0;t<Math.round(duration/dt);t++){
    marineDrive(b,dt,{...coast,...control},boats,()=>hits++,rain);
    b.clock=(b.clock||0)+dt;
    buoyancy(b,b.clock,rain,dt,true,{});
    maxRoll=Math.max(maxRoll,Math.abs(b.roll));
    air+=+(b.airTime>0)*dt;
    assert([b.x,b.z,b.y,b.yaw,b.roll,b.pitch,b.speed,b.lateral,b.rpm].every(Number.isFinite));
    assert(b.x<310&&b.x> -960&&Math.abs(b.z)<590);
  }
  return {maxRoll,hits,air};
}

test('The original Blender model keeps split normals, moving parts and valid swatches',()=>{
  for(const asset of Object.values(fleetMeshes)){
    const {points,index,slot,palette}=unpackSculpture(asset);
    assert.equal(index.length%3,0);
    assert(index.every(i=>i<slot.length));assert(slot.every(i=>i<palette.length));
    for(let i=0;i<points.length;i+=6){
      assert(Math.abs(Math.hypot(...points.subarray(i+3,i+6))-1)<.00001);
    }
  }
  const meshes=city.boats.filter(o=>o.g.kestrel);
  assert.equal(meshes.length,9);
  assert.equal(new Set(meshes.map(o=>o.g)).size,3);
  const hull=meshes[0].g;
  assert(hull.n/27>17500);
  assert.deepEqual(hull.parts.map(a=>a[2]),[14,15,16,17,18,19]);
  assert(hull.data.every(Number.isFinite));
});

test('All moorings have hull clearance and the beach Kestrel can launch, stop, exit and reboard',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  for(const b of s.boats)assert.equal(hullContact(b,s.boats),null);
  sim.action('KeyF');Object.assign(s.ped,{x:52.1,z:-48});
  step(sim,.5);sim.action('KeyF');
  assert.equal(s.vehicle.spec,craftSpecs.kestrel);
  const b=sim.player();
  step(sim,2.6,'KeyW');
  assert(b.x>74);assert(roadSpeed(b)>17);
  step(sim,1.6,'Space');assert(roadSpeed(b)<.1);
  sim.action('KeyF');assert(s.ped.swim);assert.equal(sim.closest(),b);
  assert(!overlapsHull(b,s.ped.x,s.ped.z,.313));
  step(sim,.31);sim.action('KeyF');assert.equal(sim.player(),b);
  sim.action('KeyT');assert.equal(b.x,56);assert.equal(b.z,-48);
});

test('Power, bank, helm response, sliding, braking and reverse differ by hull',()=>{
  const k=craft(true),m=craft(false);
  for(const b of [m,k]){
    assert.equal(run(b,9,{gas:1}).hits,0);
    assert(b.speed>.9*b.spec.top&&b.speed<b.spec.top);
    assert(b.rpm>.835*b.spec.redline&&b.rpm<=b.spec.redline);
    assert(b.yaw===0);assert(b.pitch<.08);
    run(b,.14,{gas:1,steer:1});assert(b.yaw<.036);
    run(b,1.38,{gas:1,steer:1});assert(b.roll>.036);assert(b.lateral< -1);
  }
  assert(k.speed>m.speed+6);assert(k.yaw>1.26*m.yaw);assert(k.roll>m.roll);
  for(const b of [m,k]){
    run(b,2.6,{handbrake:true});assert(roadSpeed(b)<.05);
    const oldYaw=b.yaw;
    run(b,2.15,{steer:1,brake:1});
    assert(b.speed< -.55*b.spec.astern&&b.speed>=-b.spec.astern);assert(b.yaw<oldYaw-.18);
  }
});

test('Storm swell exceeds sheltered chop and impacts stay bounded at the shore and on another hull',()=>{
  let outside=0,sheltered=0,dry=0;
  for(let j=0;j<800;j++){
    outside+=swell(211,162,j*.12,1)**2;
    dry+=swell(211,162,j*.12,0)**2;
    sheltered+=swell(-480,73,j*.12,1)**2;
  }
  assert(outside>dry*4&&outside>sheltered*4);
  for(const small of [false,true]){
    const a=craft(small,{x:159,z:213,speed:23,yaw:-Math.PI/2});
    const b=craft(!small,{x:79,z:213});
    const collision=run(a,3.8,{gas:1},1,[a,b]);
    assert(collision.hits>0&&a.x>b.x+b.spec.beam);
    assert(!hullContact(a,[a,b]));
    const incoming=craft(small,{x:82,z:103,speed:25,yaw:-1.21});
    const {hits}=run(incoming,2.8,{gas:1});
    assert(hits>0&&incoming.x>49);assert(!hullContact(incoming,[incoming]));
    assert(incoming.z<91,'A glancing strike should slide along the shore');
    const rough=craft(small,{x:208,z:541,speed:25});
    const trial=run(rough,14,{gas:1},1);
    // The short planing craft clears wave tops. The longer, heavier
    // cruiser spans multiple crests and should stay substantially planted.
    if(small)assert(trial.air>.4&&trial.air<4);
    else assert(trial.air<.18);
    assert(trial.maxRoll>.05&&trial.maxRoll<.535);
    assert(rough.y> -1.72&&rough.y<1.8);
  }
});

test('Crewed boats finish a circuit, give way to a swimmer and resume',()=>{
  const {localShipping,coastLoop}=load('localShipping,coastLoop'),list=city.boats.map(launchCraft);
  let calls=0;
  const fleet=localShipping(list,{hail:()=>calls++}),b=fleet.traffic[0],sim={rain:0,elapsed:0};
  const swimmer={x:b.x,z:b.z+37,yaw:0,swim:true};
  let least=1000;
  for(let i=0;i<800;i++){
    sim.elapsed+=dt;fleet.step(dt,sim,swimmer);
    least=Math.min(least,Math.hypot(swimmer.x-b.x,swimmer.z-b.z));
  }
  assert(least>b.spec.length+2);assert(b.speed<.15);assert.equal(calls,1);
  let distance=0;
  for(let i=0;i<190*90;i++){
    sim.elapsed+=dt;fleet.step(dt,sim,{x:0,z:0});
    distance+=b.speed*dt;
    if(i%16===0)for(const launch of fleet.traffic)assert(!hullContact(launch,list));
  }
  assert(distance>coastLoop);assert(b.speed>11);
});
