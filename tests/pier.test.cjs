'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {worldData,game,land,ground,roadSurface,range2D,driverHistory,sights,
  pierFishing,fishCount,castingSpots,orientBounds,boxGap,createCollisionWorld}=load(
    'sights,pierFishing,fishCount,castingSpots,orientBounds,boxGap');
const city=worldData();
function player(){
  const sim=game(city,{},()=>{});sim.action('KeyF');step(sim,.7);return sim;
}
test('Angled edges support exact clearance, a matching collision normal and camera sweep',()=>{
  const a=.64,c=Math.cos(a),s=Math.sin(a);
  const b=orientBounds({x:0,z:0,h:4},a,16,5);
  const map=createCollisionWorld({bounds:[b],ramps:[]});
  assert(map.clear(-5,-4,.3),'Box corners outside the platform should be open');
  const p={x:2.82*s,z:2.82*c,yaw:0,y:.2},hit={};
  assert(map.clear(p.x,p.z,.3));
  assert(Math.abs(boxGap(b,p.x,p.z)-.32**2)<1e-7);
  map.translate(p,-s*.17,-c*.17,.3,0,false,hit);
  assert(Math.abs(hit.nx-s)<1e-7&&Math.abs(hit.nz-c)<1e-7);
  assert(map.cameraDistance(4*s,1,4*c,-s,0,-c,8)<1.5);
});

test('The two pier wings support the player, with rails around the perimeter',()=>{
  const {physics}=player();
  for(const sign of [-1,1]){
    const z=-76+sign*15.667;
    for(const x of [70,77,85,94]){
      assert(land(x,z));assert(ground(x,z)>.1);
      assert.equal(roadSurface(x,z),'timber');
      assert(physics.clear(x,z,.309));
    }
    assert(!land(74,-76+sign*20));
    assert(!physics.clear(74,-76+sign*19.266,.323));
    assert(!physics.clear(45,-76+sign*7.142,.323));
    assert(!physics.clear(102.136,-76+sign*3,.323));
  }
});

for(const chase of [0,2])test('Walk from Ocean Drive to the fishing rail with the '+(chase?'manual':'follow')+' camera',()=>{
  const sim=player(),p=sim.player(),s=sim.state,fish=sights.find(q=>q.symbol==='fish');
  assert(sim.navigate(fish.x,fish.z,fish));
  const path=s.waypoint.leg;
  assert(path.length>=3&&s.waypoint.walk>90);
  Object.assign(p,{...path[0],yaw:0});s.offset=0;
  // One pass keeps north up. The other releases the stick at each
  // corner and aims the new leg relative to the actual follow camera.
  s.chase=chase;
  for(const point of path.slice(1)){
    if(!chase){s.analog.x=s.analog.y=0;step(sim,.226)}
    const a=chase?0:sim.camera(dt,16/9).yaw;
    for(let i=0;i<3200;i++){
      const distance=range2D(p,point);
      if(distance<.159)break;
      const scale=1/Math.max(.7,distance);
      const dx=point.x-p.x,dz=point.z-p.z;
      s.analog.x=(dx*Math.cos(a)+dz*Math.sin(a))*scale;
      s.analog.y=(dz*Math.cos(a)-dx*Math.sin(a))*scale;
      sim.step(dt);assert(!p.swim);
    }
    assert(range2D(p,point)<.17,'Walking route obstructed at '+p.x+', '+p.z);
  }
  s.analog.x=s.analog.y=0;
  step(sim,.4);assert(sim.fishing.available(p));
  sim.action('KeyF');assert(s.fishing);step(sim,.6,'Space','KeyD');
  assert.equal(s.fishing.phase,'draw');assert(s.fishing.aim>.134);
  sim.action('KeyZ');sim.action('KeyX');
  assert(!p.reaction&&!p.crouch);
  step(sim,1.44);assert.equal(s.fishing.phase,'drift');
  sim.action('KeyC');assert.equal(s.fishing.view,1);
  sim.action('KeyF');assert(!s.fishing);assert(!p.airborne);
  assert(sim.physics.clear(p.x,p.z,.323));assert.equal(s.profile.catches,0);
  step(sim,.55);sim.action('KeyF');assert(s.fishing);
  sim.action('KeyT');assert(!s.fishing&&p.x<10);
});

function testFishing(){
  const state={ped:{},skill:{},profile:driverHistory(),elapsed:29,rain:0,hour:17};
  const task=pierFishing(state,{particle(){}},{},()=>{});
  function cast(mode,side=0,big=false,lean=false){
    task.begin(state.ped,castingSpots[side]);
    const f=state.fishing;
    let reeling=false,seconds=0;
    for(let i=0;i<3240&&!['lost','land'].includes(f.phase);i++){
      if(i%14===0){
        if(f.phase==='play'){
          if(mode==='hold')reeling=true;
          if(mode==='slack')reeling=false;
          if(mode==='manage'){
            if(f.tension<.406)reeling=true;
            if(f.tension>.622)reeling=false;
          }
        }else reeling=f.phase==='aim'||f.phase==='draw'&&f.time<(big?.902:.25)||f.phase==='bite'&&mode!=='miss';
      }
      if(f.phase==='play')seconds+=dt;
      task.step(dt,{handbrake:reeling,steer:lean&&f.phase==='play'?-Math.sign(f.turn):0});
      state.elapsed+=dt;
      assert(Number.isFinite(f.x+f.y+f.z+f.tension));
    }
    return {f,seconds};
  }
  return {state,cast,task};
}

test('A missed strike, a slack line and too much force do not award a catch',()=>{
  const {state,cast}=testFishing();
  assert.equal(cast('miss').f.note,'Missed the bite');
  assert.equal(cast('hold').f.note,'Line snapped');
  assert.equal(cast('slack').f.note,'Line went slack');
  assert.equal(state.profile.catches,0);assert.equal(state.profile.species,0);
});

test('Distinct fish, timer, daylight, catch records and automatic release',()=>{
  const {state,cast,task}=testFishing();
  let best=0,unlocks=0;
  for(let i=0;i<28;i++){
    state.rain=i%2;state.hour=i%3?14:21;
    const {f,seconds}=cast('manage',i%2,!!(i%4&2),i%5!==0);
    assert.equal(f.phase,'land');assert(seconds>.8&&seconds<23);
    assert(f.size>=f.fish.min&&f.size<=f.fish.max);
    best=Math.max(best,f.size);unlocks+=Number(f.unlock);
    for(const aspect of [.489,1,1.78,2.35]){
      const cam=task.camera(f,aspect,0,0);assert(cam.pos.every(Number.isFinite));
    }
    for(let j=0;j<440;j++)task.step(dt,{handbrake:true,steer:0});
    assert.equal(f.phase,'aim','Holding through release must not cast again');
  }
  const saved=driverHistory(state.profile);
  assert.equal(saved.catches,28);assert.equal(fishCount(saved),4);
  assert.equal(saved.bestFish,best);assert.equal(unlocks,1);
  assert.equal(driverHistory({species:64}).species,0);
});

test('Opposing a run improves leverage without making it essential',()=>{
  const a=testFishing().cast('manage',0,true,false);
  const b=testFishing().cast('manage',0,true,true);
  assert.equal(a.f.phase,'land');assert.equal(b.f.phase,'land');
  assert.equal(a.f.size,b.f.size);assert.equal(a.f.kind,b.f.kind);
  assert(b.seconds<a.seconds*.94);
});
