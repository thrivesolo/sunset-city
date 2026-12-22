'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,pinballState,ripStep,ripFlipper,ripNudge,driverHistory,sights,
  Geometry,riptideMoving,ripRails,labelList,ripContact}=load(
  'pinballState,ripStep,ripFlipper,ripNudge,sights,Geometry,riptideMoving,ripRails,labelList,ripContact');
const city=worldData();
test('All 75 plunger settings feed the orbit, pass the gate and return to the flippers',()=>{
  for(let i=1;i<=75;i++){
    const q=pinballState();ripStep(q,dt,{});
    for(let j=0;j<i;j++)ripStep(q,dt,{handbrake:true});
    assert(q.z>=934&&q.z<=1015);
    let top=901,passed=false;
    for(let t=0;t<90*34;t++){
      ripStep(q,dt,{});
      if(q.stage==='lost')break;
      assert.equal(q.stage,'live');
      top=Math.min(top,q.z);
      if(q.x<475&&q.z>=827)passed=true;
      assert(q.x>0&&q.x<536&&q.z>0&&q.z<=1084);
      assert(Math.hypot(q.vx,q.vz)<3971);
    }
    assert(top<57&&passed&&q.stage==='lost','Launch '+i);
  }
});
test('Both flippers transfer a mirrored impulse to the ball and allow independent catches',()=>{
  const results=[];
  for(const side of [-1,1]){
    const q=Object.assign(pinballState(),{stage:'live',x:246+side*57,z:927,vz:451});
    for(let i=0;i<5;i++)ripStep(q,dt,{left:side<0,right:side>0});
    assert.equal(q.bats[side<0?0:1].angle,ripFlipper.high);
    assert.equal(q.bats[side>0?0:1].angle,ripFlipper.low);
    assert(q.bounce>0&&q.vz<-1400);
    results.push(q);
  }
  assert(Math.abs(results[0].x+results[1].x-492)<1e-6);
  assert(Math.abs(results[0].vz-results[1].vz)<1e-6);
});
test('The four switches score once each, pay the bank and do not repeat on a single touch',()=>{
  const q=Object.assign(pinballState(),{stage:'live'});
  for(const t of ripRails.filter(q=>q.type==='target')){
    const hit=()=>{
      const dir=t.ax<240?1:-1;
      q.x=(t.ax+t.bx)/2+dir*14;q.z=(t.az+t.bz)/2;q.vx=-431*dir;q.vz=0;
      ripContact(q,t.ax,t.az,t.bx,t.bz,t.r,t.type,t.n,null,null,t.q);
    };
    hit();const n=q.score;hit();assert.equal(q.score,n);
  }
  assert.equal(q.bonus,1);assert.equal(q.hits,4);assert.equal(q.targets,0);
  assert(q.score>=6000);
  ripNudge(q);ripNudge(q);
  assert(!q.tilt);
  for(let j=0;j<2;j++){q.nudgeReady=0;ripNudge(q)}
  assert(q.tilt>2);
  ripStep(q,dt,{left:true,right:true});
  assert(q.bats.every(b=>!b.hit));
});
test('All three balls drain without input and each has at most one automatic save',()=>{
  const q=pinballState();
  for(let j=0;j<90*160&&q.stage!=='over';j++){
    ripStep(q,dt,{handbrake:q.stage==='ready'&&q.phase>.041&&q.phase<.562});
  }
  assert.equal(q.stage,'over');assert.equal(q.ball,3);assert(q.plunges>3&&q.plunges<=6);
  assert(q.score>0);
  const g=new Geometry(),n=labelList.length;
  for(let j=0;j<32;j++){
    q.score=j*8459;riptideMoving(g,q,0,.5);
    assert(g.data.every(Number.isFinite));
  }
  assert.equal(labelList.length,n);
});
test('The Arcade marker leads to Riptide. Launch, tilt, local score, replay and exit work on foot',()=>{
  const tones=[];
  const sim=game(city,{pin:k=>tones.push(k)},()=>{}),s=sim.state;
  const site=sights.find(q=>q.name==='The Arcade');
  assert(sim.navigate(site.x,site.z,site));
  assert(s.waypoint.leg?.length);
  sim.action('KeyF');step(sim,.8);
  const p=sim.player();
  Object.assign(p,{x:site.x,z:site.z,yaw:0});s.offset=0;
  step(sim,3.8,'KeyW');step(sim,.36);
  assert.equal(s.inside?.kind,'arcade');
  assert.equal(sim.visits.near()?.kind,'arcade');
  const start=[p.x,p.z];
  sim.action('KeyF');step(sim,.2);
  assert.equal(s.visit.kind,'arcade');
  step(sim,.467,'Space');const q=s.visit.board;
  assert(q.drawback>.5&&q.drawback<1);step(sim,2.99);
  sim.snapshot();sim.step(dt);
  for(const a of [.46,.5625,.75,1,1.78,2.27]){
    const cam=sim.camera(1/60,a,null,.71);
    assert(cam.indoor&&cam.hideSubject);
    assert(cam.pos.every(Number.isFinite)&&Number.isFinite(cam.fov));
    assert(sim.scene(.71).some(o=>o.g.pinball&&o.g.data.every(Number.isFinite)));
  }
  assert(tones.includes('launch')&&q.score>0);
  step(sim,.162,'KeyA','KeyD');
  assert(q.bats.every(b=>b.hit));
  sim.action('KeyX');assert(q.nudges>0);
  q.ball=3;q.save=0;q.x=246;q.z=1082;q.vz=1041;
  step(sim,1.82);
  assert.equal(q.stage,'over');assert.equal(s.profile.pinGames,1);
  assert.equal(driverHistory(s.profile).pinBest,q.score);
  assert.equal(driverHistory({pinBest:Infinity}).pinBest,0);
  step(sim,.312,'Space');step(sim,.021);
  assert.equal(s.visit.board.stage,'live');
  assert.equal(s.visit.board.ball,1);
  sim.action('KeyF');step(sim,.04);
  assert.equal(s.visit,null);
  assert(Math.hypot(start[0]-p.x,start[1]-p.z)<.05);
});
