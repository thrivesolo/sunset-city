'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,createCollisionWorld,observesCrime,streetSight,ground,person,Geometry,range2D}=load(
  'observesCrime,streetSight,person,Geometry');
const city=worldData(),pi=Math.PI;
function quiet(foot=false){
  const events=[];
  const sim=game(city,{},e=>events.push(e)),s=sim.state;
  const patrol=s.roster.find(c=>c.bar);
  s.roster.splice(1);s.crowd.length=s.guests.length=s.staff.length=0;
  if(foot){sim.action('KeyF');step(sim,.7)}
  const p=sim.player();
  Object.assign(p,{x:2,y:ground(2,54),z:54,yaw:0});s.hour=13;s.rain=0;
  return {sim,s,p,events,patrol};
}
const caller=()=>({x:2,z:46,y:-.031,yaw:pi,staff:true,seed:8});
test('An unwitnessed incident never generates a report, even after a patrol arrives in the area',()=>{
  const {sim,s,p,patrol}=quiet();
  sim.witnesses.record('hit',p);
  assert(!s.heat&&!s.report&&!s.incident.observed&&!sim.witnesses.pending);
  patrol.route=null;Object.assign(patrol,{x:2,z:31,y:-.031,yaw:pi,speed:0});s.roster.push(patrol);
  step(sim,6);
  assert(!s.heat&&!s.call&&!s.pursuit.length);
});
test('Field of view, illumination, low walls, moving vehicles and thin partitions constrain initial sight',()=>{
  const wall={x:0,z:5,d:.051,w:1,h:1.91};
  const physics=createCollisionWorld({bounds:[wall],ramps:[]});
  const s={hour:12,rain:0,roster:[],pursuit:[]},w={x:0,z:10,yaw:0},p={x:0,z:0,yaw:0};
  const seen=()=>observesCrime(physics,s,w,p,false);
  assert(!seen());wall.h=.864;assert(seen());
  w.yaw=pi;assert(!seen());w.yaw=0;
  s.roster.push({x:0,z:4.62,y:0,yaw:.51,kind:'suv'});assert(!seen());s.roster.length=0;
  w.z=17;assert(seen());s.hour=1;assert(!seen());
  s.hour=14;s.rain=1;assert(!seen());
  w.z=3;w.yaw=pi;assert(!observesCrime(physics,s,w,p,true));
  w.yaw=0;assert(observesCrime(physics,s,w,p,true));w.reaction={};assert(!seen());
});
test('A civilian has to complete the phone call. Police go to the reported place, not the player',()=>{
  const {sim,s,p,events}=quiet();
  const w=caller();s.staff.push(w);
  sim.witnesses.record('till',p);
  assert.equal(s.call.witness,w);assert(s.call.duration>=2.73);
  const {x,z}=p;
  step(sim,s.call.duration-.15);assert(!s.heat&&!s.report&&!s.pursuit.length);
  Object.assign(p,{x:-670,z:63,y:ground(-670,63)});
  step(sim,.23);
  assert.equal(s.heat,2);assert(!s.seen&&!s.call&&!s.pursuit.length);
  assert.equal(s.report.x,x);assert.equal(s.report.z,z);assert.equal(s.report.source,'witness');
  assert.match(events.at(-1),/Reported/);
  step(sim,1.34);
  assert.equal(s.pursuit.length,1);assert(!s.seen);
  assert(range2D(s.pursuit[0],s.report)<185);
  assert(range2D(s.pursuit[0],p)>435);
  assert.equal(s.report.x,x);assert.equal(s.report.z,z);
});
test('An incapacitated sole witness cannot complete the call and a late passerby cannot inherit it',()=>{
  const {sim,s,p}=quiet();
  const w=caller();s.staff.push(w);
  sim.witnesses.record('assault',p);step(sim,1);
  assert(w.calling);
  w.reaction={action:'impact'};s.staff.push(caller());step(sim,5);
  assert(!sim.witnesses.pending&&!w.calling&&!s.heat&&!s.report&&!s.pursuit.length);
});
test('Only a second witness present at the incident can take over an interrupted call',()=>{
  const {sim,s,p}=quiet();
  s.staff.push(caller(),{...caller(),x:3});
  sim.witnesses.record('mug',p);
  const first=s.call.witness;
  first.reaction={action:'impact'};sim.step(dt);
  assert(s.call.witness!==first);
  step(sim,4.3);assert(s.heat);
});
test('An actual patrolling unit with clear sight keeps its body and position when it responds',()=>{
  const {sim,s,p,patrol}=quiet();
  Object.assign(patrol,{x:p.x,z:p.z+25,y:-.031,speed:9,yaw:0});s.roster.push(patrol);
  sim.witnesses.record('theft',p);
  assert(s.seen&&s.heat===1);assert(!s.call);
  const {z}=patrol;
  // A route update normally happens before the incident during the tick.
  sim.patrol.step(p,dt);
  assert.equal(s.pursuit.length,1);assert.equal(s.pursuit[0],patrol);
  assert(!s.roster.includes(patrol)&&!patrol.route&&patrol.responding);
  assert(Math.abs(patrol.z-z)<.15);
});
test('Switching cars out of sight does not hand the new coordinates to a searching unit',()=>{
  const {sim,s,p,patrol}=quiet();
  const fresh=game(city,{},()=>{}).state.roster[1];
  sim.patrol.dispatch({x:p.x,z:p.z,time:0,vehicle:p,foot:false,name:'Vehicle taken',value:1},null);
  step(sim,1.2);assert(s.pursuit.length>0);
  const c=s.pursuit[0],old=s.report;
  Object.assign(p,{x:-193,z:-62});step(sim,.64);assert(!s.seen);
  Object.assign(c,{x:2,z:70,yaw:0,speed:1,planTime:0});
  Object.assign(fresh,{x:2,z:42,yaw:0,y:-.031});s.roster.push(fresh);s.vehicle=fresh;
  step(sim,.4);
  assert(!s.seen);assert.equal(s.report,old);assert.notEqual(s.report.z,fresh.z);
  sim.witnesses.record('collision',fresh,c);step(sim,.1);assert(s.seen);
});
test('Collision gameplay produces no instant alert against an empty parked car in a deserted street',()=>{
  const {sim,s,p}=quiet();
  const parked=game(city,{},()=>{}).state.roster[1];
  Object.assign(parked,{x:2,z:45,y:ground(2,45),speed:0,yaw:0});s.roster.push(parked);
  p.speed=19;step(sim,.77);
  assert(s.incident?.kind==='collision'&&!s.call&&!s.heat);
});
test('An occupied car leaves its driver behind, with a real delay before dispatch',()=>{
  const sim=game(city,{},()=>{}),s=sim.state;
  const car=s.roster.find(c=>c.route&&!c.bar&&!c.passengerSeed&&c.kind==='sedan');
  // Isolate the displaced driver. Mambo has a view across this street.
  s.roster.splice(1);s.crowd.length=s.guests.length=s.staff.length=0;
  sim.action('KeyF');step(sim,.67);
  Object.assign(car,{x:2,z:41,y:-.031,yaw:0,speed:0});s.roster.push(car);
  Object.assign(sim.player(),{x:3.71,z:41,y:-.031});
  sim.action('KeyF');
  assert.equal(s.vehicle,car);assert(!s.heat);
  assert.equal(s.crowd.length,1);assert(sim.witnesses.pending);
  step(sim,1.41);assert(!s.heat);assert(s.call?.witness===s.crowd[0]);
  step(sim,4.24);assert(s.heat&&!s.call);
});
test('Both standing and seated phone poses contain finite, stable geometry',()=>{
  for(const action of ['phone','phoneSeat'])for(const near of [false,true]){
    const g=new Geometry();
    let size;
    for(const phase of [0,.58,2.19,5.9]){
      g.n=0;person(g,3,phase,0,action,near);
      size??=g.n;assert.equal(g.n,size);assert(g.data.every(Number.isFinite));
    }
  }
});
