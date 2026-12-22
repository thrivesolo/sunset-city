'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,reefBottom,sunDiscs,allDiscs,discCount,driverHistory,
  overlapsHull,inWater,land,pod,Geometry,swell}=load(
  'reefBottom,sunDiscs,allDiscs,discCount,overlapsHull,inWater,pod,Geometry,swell');
const coast=worldData();
function swimmer(x,z,marine=false){
  const messages=[];
  const sim=game(coast,{},m=>messages.push(m)),s=sim.state;
  sim.action('KeyF');const p=sim.player();
  s.roster.length=1;s.crowd.length=0;
  Object.assign(p,{x,z});
  step(sim,.6667);
  if(marine)assert(p.swim);
  return {sim,s,p,messages};
}
function settle(sim,n=47){
  let cam;
  for(let i=0;i<n;i++)cam=sim.camera(1/60,16/9);
  return cam;
}

test('A pin survives the walk to the beach, then F collects a sun disc and clears the route',()=>{
  const sim=game(coast,{},()=>{}),s=sim.state,first=sunDiscs[0];
  for(const site of sunDiscs){
    assert(sim.navigate(site.x,site.z,site));
    const d=s.waypoint;
    assert.equal(d.diveSite,site);
    assert(land(d.x,d.z)&&d.leg?.length&&d.driveEnd&&d.walk>5,site.name);
  }
  assert(sim.navigate(first.x,first.z,first));
  sim.action('KeyF');
  const p=sim.player();Object.assign(p,{x:46,z:first.z});
  step(sim,.67);
  assert.equal(s.route.street,'Swim to the red flag');
  step(sim,2,'KeyD','ShiftLeft');
  assert(p.swim&&s.waypoint.marine);
  assert.equal(s.waypoint.diveSite,first);
  assert.equal(s.waypoint.x,first.x);
  assert(!sim.dive.nearest(p).ready);
  step(sim,1.32,'KeyD','Space','ShiftLeft');
  step(sim,.79,'Space');
  assert(sim.dive.nearest(p).ready&&p.dive>2);
  assert.equal(s.route.street,'Dive below the flag');
  sim.action('KeyF');step(sim,.15,'Space');
  assert.equal(s.profile.discs,1);
  assert(!s.waypoint&&s.skill.dirty);
  assert(!sim.dive.collect(p));
  step(sim,2);
  assert.equal(p.dive,0);
  assert(p.swim);
});

test('All nine sites can be collected and saved, with distinct local flags and geometry',()=>{
  assert.equal(sunDiscs.length,9);
  const {sim,s,p,messages}=swimmer(62,44,true);
  for(const [n,d] of sunDiscs.entries()){
    Object.assign(p,{x:d.x,z:d.z});
    assert(inWater(p.x,p.z,1));
    assert(!s.boats.some(b=>overlapsHull(b,p.x,p.z,1.4)));
    assert(!sim.dive.collect(p));
    step(sim,5,'Space');
    const item=sim.dive.nearest(p);
    assert(item.ready&&item.site===d,d.name);
    assert(p.y+1.38>reefBottom(p.x,p.z)+.94);
    assert(p.breath>.75&&p.breath<1);
    for(const mode of [0,1,2]){
      s.mode=mode;
      const cam=settle(sim);
      assert(cam.submerged>0&&cam.pos.every(Number.isFinite));
      assert(cam.pos[1]>=reefBottom(cam.pos[0],cam.pos[2]));
      if(mode===0){
        const meshes=sim.scene().filter(o=>o.sub);
        assert(meshes.length>30);
        for(const o of meshes)assert(o.g.n>0&&Number.isFinite(o.x+o.y+o.z+o.a));
        assert(cam.sparks.some(v=>v[1]<-.62&&v[6]>1.07),'bubbles');
      }
    }
    sim.action('KeyF');assert(!sim.dive.collect(p));
    assert.equal(discCount(s.profile),n+1);
    step(sim,5.21);assert.equal(p.dive,0);
    assert.equal(settle(sim).submerged,0);
  }
  assert.equal(s.profile.discs,allDiscs);
  assert(!sim.dive.nearest(p));
  assert(messages.some(m=>m.includes('Reef Blue')));
  assert(messages.some(m=>m.includes('Full collection')));
  const saved=driverHistory(JSON.parse(JSON.stringify(s.profile)));
  assert.equal(saved.discs,allDiscs);assert(saved.deepest>7&&saved.deepest<12);
  assert.equal(driverHistory({discs:-1}).discs,0);
  assert.equal(driverHistory({discs:allDiscs+1}).discs,0);
});

test('Exhaustion under a Marlin or Kestrel surfaces at an open side and requires a release',()=>{
  for(const small of [false,true]){
    const {sim,s,p,messages}=swimmer(81,90,true);
    const b=s.boats.find(b=>!b.crew&&!!b.body.g.kestrel===small&&b.x>58&&b.z>40);
    assert(b);
    step(sim,4,'Space');assert(p.dive>4);
    Object.assign(p,{x:b.x,z:b.z,breath:.017});
    for(let i=0;i<5/dt;i++){
      step(sim,dt,'Space');
      if(overlapsHull(b,p.x,p.z,.31)){
        assert(p.dive>1.53);
        const cam=settle(sim,1);
        if(overlapsHull(b,cam.pos[0],cam.pos[2],.15))assert(cam.pos[1]<b.y-.61);
      }
    }
    assert.equal(p.dive,0);
    assert(!overlapsHull(b,p.x,p.z,.31));
    assert(p.tired&&messages.some(m=>m.includes('air')));
    step(sim,5.68,'Space');assert.equal(p.dive,0);
    step(sim,.16);assert(!p.tired);
    step(sim,1.26,'Space');assert(p.dive>.6);
  }
});

test('Bow contact, camera clearance, wading and natural air recovery remain safe',()=>{
  const {sim,s,p}=swimmer(61.65,51.45,true);
  const cam=settle(sim);
  for(const b of s.boats){
    assert(!overlapsHull(b,p.x,p.z,.316));
    assert(!overlapsHull(b,cam.pos[0],cam.pos[2],.117));
  }
  assert(sim.closest()?.kind==='boat');
  Object.assign(p,{x:50,z:42});step(sim,1.25,'Space');
  assert(p.wading&&p.dive===0);
  Object.assign(p,{x:115,z:156});step(sim,37,'Space','ShiftLeft');
  assert(p.tired&&p.dive===0);step(sim,6);
  assert(p.breath===1&&!p.tired);
  step(sim,1.33,'Space');assert(p.dive>1);
  sim.action('KeyT');step(sim,.3);
  assert(!sim.player().swim&&!sim.player().dive);
});

test('Dolphins cross the wave surface together on continuous ballistic arcs',()=>{
  const geo=new Map();
  const get=(id,build)=>{
    if(!geo.has(id)){const g=new Geometry();build(g);geo.set(id,g)}
    return geo.get(id);
  };
  const arc=[];
  for(let i=-24;i<=24;i++){
    const t=2.781+i*dt,objects=[];
    pod(objects,get,t,261,16,true,0);
    assert(objects.length>=2);
    const o=objects[0];
    assert(o.g.n>0&&o.motion.every(Number.isFinite));
    arc.push(o.y+.42-swell(o.x,o.z,t,0)*.584);
  }
  assert(arc[24]>1);
  for(let i=1;i<arc.length-1;i++)
    assert(Math.abs((arc[i-1]+arc[i+1]-2*arc[i])/(dt*dt)+9.81)<.0001);
});
