'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,dt}=require('./simulation.cjs');
const {footTrails,ground,boxingClub}=load('footTrails,boxingClub');
function shore(){
  const trail=footTrails(),sounds=[],spray=[];
  const p={x:46.1,z:57,y:-.06,yaw:0,phase:0,run:0,pace:1};
  const s={rain:0,crowd:[]};
  const tick=(frames=1)=>{
    p.y=ground(p.x,p.z);
    for(let i=0;i<frames;i++)trail.tick(dt,p,s,(...a)=>spray.push(a),{step:(...a)=>sounds.push(a)});
  };
  return {trail,sounds,spray,s,p,tick};
}
test('Heel strikes alternate left and right. A still foot cannot stamp twice, and motion is batched and fades',()=>{
  const {trail,p,tick,sounds}=shore();
  tick(53);assert.equal(sounds.length,1);assert.equal(sounds[0][0],'sand');
  p.phase=Math.PI+.022;p.z-=1.04;tick(3);
  const batch=trail.mesh(),data=batch.g.data;
  assert(batch.flat&&batch.decal&&batch.g.dynamic&&data.length===2*6*9);
  assert(data[7]>0&&data[54+7]<0);
  assert(data.every(Number.isFinite));assert.equal(sounds.length,2);
  p.pace=0;tick(14.3*90);assert.equal(trail.mesh(),null);
});
test('The mat stays clean, rain on paving gives a splash and a short ring, wet shoes leave only prints indoors',()=>{
  const {trail,sounds,spray,p,s,tick}=shore();
  p.x=boxingClub.x;p.z=boxingClub.z+2.28;tick();
  assert.equal(sounds[0][0],'mat');assert(!trail.mesh());
  s.rain=1;p.x=14.2;p.run=1;p.pace=2;p.phase=Math.PI;tick();
  assert(sounds[1][2]&&spray.length===4);
  assert.equal(Math.round(trail.mesh().g.data[6]),-44);
  s.inside={};p.phase=0;tick(41);
  assert(!sounds[2][2]&&spray.length===4);
  assert.equal(Math.round(trail.mesh().g.data[6]),-43);
  p.pace=0;tick(580);assert(!trail.mesh());
});
test('Nearby pedestrians leave independent prints without a second sound, with a fixed memory limit',()=>{
  const {trail,sounds,p,s,tick}=shore();
  p.pace=0;
  const w={x:44,z:52,y:-.06,yaw:1,moving:true,motion:0};
  s.crowd.push(w);tick(6);assert(!trail.mesh());
  w.motion=Math.PI+.04;tick(6);assert(trail.mesh()&&!sounds.length);
  w.reaction={};w.motion=0;tick(6);assert.equal(trail.mesh().g.n,54);
  w.reaction=null;p.pace=2;
  for(let j=0;j<260;j++){p.phase=j%2*Math.PI;tick()}
  assert.equal(trail.mesh().g.n,180*6*9);trail.clear();assert(!trail.mesh());
});
