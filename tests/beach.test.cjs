'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {dt,step,load}=require('./simulation.cjs');
const {game,worldData,ground,bodyContact,range2D,roadSpec,resetDynamics,halfBody,overlapsHull,
  beachSwimmers,rng}=load('bodyContact,roadSpec,halfBody,overlapsHull,beachSwimmers,rng');
const city=worldData();
const onSand=w=>w.x>23.5&&w.x<49;
const make=()=>game(city,{},()=>{});
function approach(sim,w,kind,speed,delay,index){
  const c=sim.state.vehicle;
  c.kind=kind;
  const length=halfBody(c),r=roadSpec(c).width,axle=kind==='bike'?.707:1.294;
  const d=length+.325+Math.abs(speed)*delay;
  // Find a real, unobstructed approach along or across the beach. Start
  // from alternating sides of each parasol and turn clear of furniture.
  for(let j=0;j<32;j++){
    const yaw=(j%2?Math.ceil(j/2):-j/2)*Math.PI/16+Math.PI*(index%2);
    const dx=Math.sin(yaw),dz=-Math.cos(yaw),x=w.x-d*dx,z=w.z-d*dz,y=ground(x,z);
    if(!sim.physics.footprints(x,z,yaw,r+.016,y,axle))continue;
    let free=true;
    for(let l=d;l>length+(w.pose==='rest'?1.69:.344);l-=.12){
      if(!sim.physics.footprints(w.x-l*dx,w.z-l*dz,yaw,r,y,axle)){free=false;break}
    }
    if(!free)continue;
    Object.assign(c,{x,z,y,yaw:yaw+(speed<0?Math.PI:0),speed,roll:0,vy:0,pitch:0,gear:0,damage:null});
    resetDynamics(c);return;
  }
  assert.fail('No clear vehicle approach for '+index);
}

test('Every standing and reclining beachgoer reacts, with one body per visitor and real bumper impacts',()=>{
  const sim=make(),s=sim.state,c=s.vehicle;
  const original=s.guests.filter(onSand),outfits=original.map(w=>w.seed);
  assert.equal(original.length,70);
  const immutable=city.guests.filter(onSand).map(w=>[w.x,w.z,w.pose,w.seed]);
  const approaches=[['sport',14,.26],['suv',-8,.26],['van',17,.22],['bike',12,.092]];
  let standing=0,hits=0;
  // Isolate each occupied spot without removing the chairs, parasol poles
  // or static map. Use the normal 90 Hz vehicle and human solvers.
  s.roster.splice(1);s.crowd.length=s.guests.length=0;sim.changeWeather(2);
  for(let i=0;i<original.length;i++){
    const w=original[i],from={...w},[kind,speed,delay]=approaches[(i+Math.floor(i/4))%4];
    s.guests.push(w);s.vehicle=c;s.ped=null;
    approach(sim,w,kind,speed,delay,i);
    let touched=false;
    for(let j=0;j<59;j++){
      sim.step(dt);
      if(w.reaction?.doll)touched=true;
      assert(!w.pose||!bodyContact(w,c));
      assert(Number.isFinite(w.x+w.z+w.y));
    }
    assert(s.crowd.includes(w)&&!s.guests.includes(w));
    assert.equal(s.crowd.filter(q=>q===w).length,1);
    assert.equal(w.seed,outfits[i]);
    assert(w.reaction||range2D(from,w)>.24);
    if(from.pose==='idle'){
      standing++;if(touched)hits++;
    }
  }
  assert.equal(standing,32);assert.equal(hits,standing);
  assert.deepEqual(city.guests.filter(onSand).map(w=>[w.x,w.z,w.pose,w.seed]),immutable);
});

test('A near miss can be dodged, and the original three people return to their own spots and conversation',()=>{
  const sim=make(),s=sim.state,c=s.vehicle;
  const group=s.guests.filter(w=>w.x>38&&w.x<47&&w.z>40&&w.z<59);
  assert.equal(group.length,3);
  const before=group.map(w=>[w.x,w.z,w.pose,w.seed]);
  Object.assign(c,{x:44.6,z:57.82,y:-.06,speed:12,yaw:0});
  step(sim,.46);
  assert(group.every(w=>!w.pose&&w.visitHome&&w.rising>.91));
  assert(group.every(w=>!w.reaction));assert(!s.heat&&!s.call);
  step(sim,1.04);
  Object.assign(c,{x:5.9,y:-.031,z:54,speed:0,yaw:0});
  step(sim,23);
  assert.deepEqual(group.map(w=>[w.x,w.z,w.pose,w.seed]),before);
  for(const w of group)assert(s.guests.includes(w)&&!s.crowd.includes(w));
});

test('A shoreline runner and a walker on the sand are both vulnerable to late contact',()=>{
  for(const kind of ['sand','runner']){
    const sim=make(),s=sim.state,c=s.vehicle;
    const w=s.crowd.find(w=>w.walk?.kind===kind&&w.x<47.4&&Math.abs(w.z)<329&&
      sim.physics.footprints(w.x,w.z+2.7,0,1.02,-.06));
    assert(w);Object.assign(c,{x:w.x,z:w.z+2.708,y:-.06,yaw:0,speed:13.68});
    step(sim,.16);
    assert(w.reaction?.doll,kind);
    assert.equal(s.incident?.kind,'hit');
    step(sim,5);assert(!w.reaction&&Number.isFinite(w.x+w.z));
  }
});

test('An approaching launch causes a dive and the same swimmer resurfaces, without teleporting',()=>{
  const sim=make(),s=sim.state,w=s.bathers.find(w=>w.low===5);
  const c=s.boats.find(b=>b.x>51&&b.x<56.5);
  s.vehicle=c;Object.assign(c,{speed:18,x:w.x,z:w.z+19,yaw:0});
  let deep=0;
  sim.key.add('KeyW');
  for(let i=0;i<340;i++){
    const x=w.x,z=w.z;
    sim.step(dt);deep=Math.max(deep,w.dive);
    assert(Math.hypot(w.x-x,w.z-z)<.027);
    if(overlapsHull(c,w.x,w.z,.34))assert(w.dive>1.18);
  }
  assert(deep>1.87&&w.dive<.05&&s.bathers.includes(w));
  assert.equal(s.bathers.length,15);
});

test('A person knocked into deep water swims back through the shallows before resuming their walk',()=>{
  const s={elapsed:0,rain:0,boats:[]},swimmers=beachSwimmers(s,rng(184),{particle(){}});
  const w={x:53.61,z:29,y:-.02,reaction:{doll:{}},yaw:1.15};
  let swam=false,waded=false;
  for(let j=0;j<355;j++){
    s.elapsed+=dt;
    if(!swimmers.recover(w,dt))break;
    if(w.swim&&!w.wading)swam=true;
    if(w.wading)waded=true;
  }
  assert(swam&&waded&&!w.swim&&!w.shallows&&!w.reaction&&w.x<49);
  assert.equal(w.y,-.06);
});
