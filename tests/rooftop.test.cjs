'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,driverHistory,range2D,sights,lapPool,mirageSite,mirageClub,
  createCollisionWorld,channelForms,labelList}=load('sights,lapPool,mirageSite,mirageClub,channelForms,labelList');
const city=worldData(),pin=sights.find(q=>q.symbol==='pool');
function visit(){
  const sim=game(city,{},()=>{});
  sim.action('KeyF');step(sim,.634);
  Object.assign(sim.player(),{x:pin.x,z:pin.z});step(sim,.299);
  sim.action('KeyF');step(sim,.133);
  assert.equal(sim.state.visit.kind,'pool');
  return sim;
}

test('Ocean Drive has individual hotels with walkable entrances and a separate Mirage roof',()=>{
  const hotels=city.objects.filter(o=>o.g.front?.style==='hotel');
  const ocean=hotels.filter(o=>o.x===-31);
  assert.equal(hotels.length,45);
  assert.equal(new Set(hotels.map(o=>o.g.front.design)).size,6);
  assert.equal(new Set(ocean.map(o=>o.g.front.name)).size,ocean.length);
  const physics=createCollisionWorld(city);
  for(const o of hotels){
    assert(o.g.data.every(Number.isFinite));
    assert(o.g.roofs.length);
    if(o.x!==-31)continue;
    for(const ch of o.g.front.name.replaceAll(' ',''))assert(channelForms[ch],ch);
    assert(physics.clear(o.x+o.g.front.d/2+1.322,o.z,.31,.15));
    assert(!physics.clear(o.x,o.z,.31,.15));
  }
  assert(city.rooftop.boxes.length>=30);
  assert(physics.clear(pin.x,pin.z,.41));
  assert(!physics.clear(-41.927,72.5,.38,mirageSite.deck+1.23));
  assert(labelList.length<512);
});

test('The Mirage map pin reaches the door. Visit, walk, swim, and leave in street clothes',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  assert(sim.navigate(pin.x,pin.z,pin));
  assert(range2D(s.waypoint.leg.at(-1),pin)<.01);
  sim.action('KeyF');step(sim,.693);
  const p=sim.player();Object.assign(p,s.waypoint.leg.at(-1));
  step(sim,.367);sim.action('KeyF');step(sim,1);
  assert(p.club&&!p.pool&&p.y>15);
  assert.equal(s.visit.kind,'pool');
  step(sim,4,'KeyW');
  assert(p.pool&&p.y<lapPool.level-1.1);
  assert.equal(p.swim,false);
  assert.equal(p.breath,1);
  sim.action('KeyC');sim.camera(dt,1.785);assert(s.camera.hideSubject);
  assert(s.camera.pos[1]>lapPool.level);
  sim.action('KeyC');
  step(sim,2.8,'KeyS','ShiftLeft');
  assert(!p.pool&&p.y>=mirageSite.deck);
  sim.action('KeyF');step(sim,.3);
  assert(!s.visit&&!p.club&&!p.pool&&!p.swim&&!p.airborne);
  assert(sim.physics.clear(p.x,p.z,.323,p.y)&&range2D(p,pin)<.031);
});

test('Sprint and jump into the rail from either side without falling into street traffic',()=>{
  const sim=visit(),p=sim.player(),s=sim.state;
  for(let dir of [-1,1]){
    Object.assign(p,{x:-37.521,z:65,y:mirageSite.deck+.061});
    s.offset=(dir===1?Math.PI:0)-s.visit.yaw;
    step(sim,1.456,'KeyW','ShiftLeft');
    step(sim,2.727,'KeyW','ShiftLeft','Space');
    assert(p.z>51.6&&p.z<78.41&&p.y>=mirageSite.deck);
    sim.camera(dt,1.78);assert(s.camera.pos.every(Number.isFinite));
  }
});

test('The clock requires input and a complete 50 m. Aborting or exiting keeps the previous record',()=>{
  const sim=visit(),s=sim.state,v=s.visit;
  sim.action('KeyX');step(sim,4.695);
  assert.equal(v.covered,0);assert.equal(v.phase,'swim');
  step(sim,3,'Space');assert(v.covered>2);
  sim.action('KeyX');assert.equal(v.phase,'deck');
  assert.equal(s.profile.swims,0);assert.equal(s.profile.bestSwim,0);
  sim.action('KeyX');step(sim,33,'Space');
  assert.equal(v.phase,'finish');assert.equal(v.covered,50);
  assert.equal(s.profile.swims,1);
  const record=s.profile.bestSwim;
  assert(record>24&&record<30);
  assert.equal(driverHistory(s.profile).bestSwim,record);
  sim.action('KeyX');step(sim,5,'Space');
  sim.action('KeyF');assert(!s.visit);
  assert.equal(s.profile.swims,1);assert.equal(s.profile.bestSwim,record);
  sim.action('KeyT');assert(!s.visit&&!sim.player().club);
});

test('Three timed pushes beat continuous swimming and rapid tapping over the same distance',()=>{
  const s={profile:driverHistory(),skill:{},elapsed:0},p={};
  const club=mirageClub(s,city,{},()=>{});
  function trial(method){
    const v=club.start(p);club.action(v,p,'KeyX');
    for(let i=0;i<90*70&&v.phase!=='finish';i++){
      const press=method==='taps'?v.wall||v.stroke>=.59||v.turn<.18&&v.turn:method==='hold'||i%method===0;
      const prevZ=p.z;
      s.elapsed+=dt;club.step(v,p,dt,{handbrake:!!press});
      assert(Math.abs(p.z-prevZ)<.047);
      assert(Math.abs(p.z-lapPool.z)<8.334);
      assert.equal(p.x,lapPool.x);
    }
    assert.equal(v.phase,'finish');assert.equal(v.leg,3);
    return v;
  }
  const tapped=trial('taps'),hold=trial('hold');
  assert.equal(tapped.turns,3);
  assert(tapped.clock<hold.clock&&hold.clock<trial(26).clock);
  assert(hold.clock<trial(8).clock);
  assert.equal(s.profile.bestSwim,tapped.clock);
  assert.equal(s.profile.swims,4);
});
