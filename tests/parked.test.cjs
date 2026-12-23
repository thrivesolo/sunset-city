'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,range2D,Geometry,openCabin,makeCar}=load('Geometry,openCabin,makeCar');
const city=worldData();
function parked(seed=987,empty=true){
  const chirps=[],events=[];
  const sim=game(city,{chirp:(level,pan)=>chirps.push({level,pan})},q=>events.push(q),undefined,seed);
  const s=sim.state,car=s.roster[1];
  if(empty){s.crowd.length=s.guests.length=s.staff.length=0;s.roster.splice(2)}
  sim.action('KeyF');step(sim,.81);
  const p=s.ped;
  Object.assign(p,{x:-8.657,y:0,z:40.38,yaw:Math.PI/2});s.offset=p.yaw;
  step(sim,.18);
  assert(s.focus?.target===car&&s.focus.kind==='search');
  return {sim,s,p,car,events,chirps};
}
test('An alarm rings and flashes on an empty street but no report means no patrol',()=>{
  const {sim,s,p,car,chirps}=parked();
  s.mode=2;sim.camera(dt,16/9);const normal=s.camera.pitch;
  const balance=s.profile.cash;
  step(sim,1.23,'KeyR');sim.camera(dt,16/9);
  assert(car.bell&&car.searchDoor?.open>.87&&s.incident.kind==='breakin'&&!s.incident.observed);
  assert(s.camera.firstPerson&&s.camera.pitch<normal-.4);
  assert(sim.scene(1).some(o=>o.g.openCabin));
  assert(!s.heat&&!s.call&&s.profile.cash===balance);
  step(sim,1.187,'KeyR');step(sim,.17);
  assert(s.profile.cash>balance&&car.searched&&!car.searchDoor);
  assert(!sim.encounters.focus(p,p.yaw));
  const after=s.profile.cash;step(sim,2.18,'KeyR');step(sim,4.16);
  assert(chirps.length>=7&&chirps.every(q=>q.level>0&&Math.abs(q.pan)<=1));
  assert(!car.bell&&!s.heat&&!s.pursuit.length&&!s.call&&s.profile.cash===after);
});
test('An observer facing away can turn toward an alarm and see a search still in progress',()=>{
  const {sim,s}=parked(5113);
  const w={x:-10.96,z:40.41,y:.109,yaw:-1.57,seed:8,wait:0,dir:-1,flee:0,motion:1,
    gait:1,base:-10.96};
  s.crowd.push(w);
  step(sim,.544,'KeyR');assert(!s.incident.observed&&!s.heat&&!s.call);
  step(sim,1,'KeyR');assert(s.incident.observed&&s.call?.witness===w&&!s.heat);
  step(sim,5);assert(s.heat&&s.pursuit.length>0&&!s.call);
});
test('A ringing car cannot report someone who broke off the search before anyone looked',()=>{
  const {sim,s,car,chirps}=parked(5113),cash=s.profile.cash;
  s.crowd.push({x:-10.96,z:40.41,y:.109,yaw:-1.57,seed:8,wait:0,dir:-1,flee:0,motion:1,
    gait:1,base:-10.96});
  step(sim,.437,'KeyR');assert(car.searchDoor.open>0&&chirps.length);
  step(sim,6.625);
  assert(!s.heat&&!s.call&&!car.searched&&!car.searchDoor&&s.profile.cash===cash);
  assert(s.focus?.target===car);
});
test('A clerk can see an open door from across the sidewalk and call. A silent car can be empty.',()=>{
  const {sim,s}=parked(987,false);
  step(sim,1.21,'KeyR');assert(s.call?.witness.merchant==='MAMBO'&&!s.heat);
  const other=parked(444);
  step(other.sim,2.03,'KeyR');step(other.sim,.39);
  assert(!other.chirps.length&&other.events.at(-1)==='Glove box empty');
  assert(other.car.searched&&!other.s.heat&&other.s.profile.cash===25);
});
test('No search through the trunk, a moving door or the player’s own parked car',()=>{
  const {sim,s,p,car}=parked();
  const focus=()=>sim.encounters.focus(p,p.yaw);
  p.z=38.22;assert(!focus());
  p.z=40.38;car.speed=3.1;assert(!focus());
  car.speed=0;assert(focus()?.target===car);
  s.parked={vehicle:car};assert(!focus());
  const original=s.roster[0];
  Object.assign(p,{x:original.x-1.62,z:original.z+.31});
  assert(!focus()&&range2D(p,original)<1.8);
});
test('Openings keep both wheel ranges and the closed model intact for other drivers',()=>{
  for(const kind of ['sedan','suv','van','taxi','classic','police']){
    const body=new Geometry();makeCar(body,kind,'#a94c2e');
    const n=body.n,source=body.data.slice();
    for(const side of [-1,1]){
      const copy=new Geometry();openCabin(copy,body,kind,side);
      assert(copy.openCabin&&copy.car&&copy.n%27===0&&copy.data.every(Number.isFinite));
      assert(body.n===n&&body.data.every((v,i)=>v===source[i]));
      assert.equal(body.parts.length,copy.parts.length);
      for(const [i,part] of copy.parts.entries()){
        assert(part[0]>=0&&part[1]>part[0]&&part[1]<=copy.n/9);
        assert.equal(part[1]-part[0],body.parts[i][1]-body.parts[i][0]);
      }
    }
  }
});
