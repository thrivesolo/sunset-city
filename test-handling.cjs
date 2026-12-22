// Deterministic mechanics checks. Run with node test-handling.cjs.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const load=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const {chassis,createCollisionWorld,carContact,resolveCarContact,driveVehicle,
  resetDynamics,recoverVehicle,velocityAt}=Function(
  ['engine.js','keyway.js','headland.js','resorts.js','visits.js','world.js','routes.js','handling.js'].map(load).join('\n;\n')+
  '\nreturn {chassis,createCollisionWorld,carContact,resolveCarContact,driveVehicle,resetDynamics,recoverVehicle,velocityAt}'
)();
const dt=1/90;
const city=(...bounds)=>createCollisionWorld({bounds,ramps:[]});
const street=city(),coast={steer:0,gas:0,brake:0,handbrake:false};
const car=(props={})=>({kind:'sport',x:0,z:0,y:-.031,yaw:0,speed:0,lateral:0,
  roll:0,pitch:0,drift:0,steer:0,vy:0,...props});
function drive(c,n,input=coast,wet=0,collision=street){
  const events=[];
  for(let i=0;i<n;i++)driveVehicle(c,input,dt,{collision,wet,impact:(...e)=>events.push(e)});
  assert([c.x,c.z,c.y,c.yaw,c.speed,c.lateral,c.pitch,c.roll].every(Number.isFinite));
  return events;
}
const close=(x,y,eps=1e-7)=>assert(Math.abs(x-y)<eps,x+' differs from '+y);
function momentum(a,b){
  const aV=velocityAt(a,a.x,a.z),bV=velocityAt(b,b.x,b.z);
  return ['x','z'].map(k=>aV[k]*chassis[a.kind].mass+bV[k]*chassis[b.kind].mass);
}
function energy(c){
  const {mass,width}=chassis[c.kind];
  return .5*mass*(c.speed**2+c.lateral**2+(2.302**2+width**2)/3*(c.spinRate||0)**2);
}
function strike(a,b){
  const hit=carContact(a,b);
  assert(hit&&hit.approach>0);
  const before=momentum(a,b),total=energy(a)+energy(b);
  resolveCarContact(a,b,hit,street);
  assert(b.recovering&&!a.recovering);
  assert.equal(carContact(a,b),null);
  momentum(a,b).forEach((p,i)=>close(p,before[i]));
  assert(energy(a)+energy(b)<=total+.0001);
  return hit;
}
{
  const a=car({speed:23,z:4.59}),b=car();
  const hit=strike(a,b);
  close(hit.x,0);close(hit.z,2.295);close(hit.approach,23);close(hit.scrape,0);
  close(a.spinRate,0);close(b.spinRate,0);close(a.lateral,0);close(b.lateral,0);
  assert(b.speed>a.speed&&a.speed>0&&hit.deltaA>10);
  const heavy=car({kind:'suv'});
  strike(car({speed:23,z:4.59}),heavy);
  assert(heavy.speed<b.speed,'Equal impact moves a heavier vehicle less');
  const z=b.z;
  for(let i=0;i<270&&b.recovering;i++)recoverVehicle(b,dt,street,0);
  assert(!b.recovering&&b.z<z-3&&b.speed===0,'Parked car should move then brake to rest');
}
{
  for(const side of [-1,1]){
    const a=car({x:side*1.2,z:4.59,speed:24}),b=car();
    const hit=strike(a,b);
    close(hit.x,side*.6);
    assert(a.spinRate*side<-1&&b.spinRate*side<-1);
    assert(Math.abs(a.lateral)>1);
    const angle=a.yaw;
    drive(a,9);
    assert(Math.abs(a.yaw-angle)>.08,'Off-centre impact must keep rotating after contact');
    resetDynamics(a);close(a.spinRate,0);close(a.lateral,0);
  }
  const a=car({x:-3.32,yaw:Math.PI/2,speed:14}),b=car();
  const hit=strike(a,b);
  close(hit.approach,14);close(hit.nx,-1);
  assert(b.lateral>6&&Math.abs(b.speed)<.00001);
  const x=b.x;
  recoverVehicle(b,dt,street,.3);
  assert(b.x>x&&b.roll>0,'A side hit must cause lateral movement and body roll');
}
{
  const wall=city({x:0,z:-7,w:35,d:1,h:4});
  const straight=car({speed:26}),skimming=car({speed:26,yaw:Math.PI*.436});
  const front=drive(straight,16,coast,0,wall);
  assert(front.length===1&&front[0][0]>23&&straight.speed<0);
  close(front[0][3].z,-6);close(front[0][3].nz,1);
  const scrape=drive(skimming,93,coast,0,wall);
  assert(scrape.length&&scrape[0][3].scrape>20&&scrape[0][0]<6);
  assert(skimming.x>19&&skimming.z>-6&&skimming.speed>16);
  const pinned=car({speed:46});
  const events=drive(pinned,450,{...coast,gas:1},.55,wall);
  assert(events.length<=3&&pinned.z>-3.71&&Math.abs(pinned.speed)<.2);
  // V7 reverse ramps up gradually, like pulling out of a parking space.
  drive(pinned,104,{...coast,brake:1},.55,wall);
  assert(pinned.z>-2&&pinned.speed<0,'Backing out of wall contact must work');
}
{
  const kerb=car({x:8.81,z:30});
  drive(kerb,52);
  assert(kerb.roll>.045&&kerb.y>-.031&&kerb.y<.08&&!kerb.airborne);
  const plaza=createCollisionWorld({bounds:[],ramps:[{x:-48,z:250}]});
  for(const speed of [9,25,59]){
    const p=car({x:-48,z:262,y:.15,speed});
    const events=drive(p,360,{...coast,gas:1},.55,plaza);
    assert.equal(events.length,1);
    assert(events[0][2]&&!p.airborne&&p.z<215,'Clean launch and exactly one landing');
  }
  const airborne=car({speed:15,y:3,airborne:true,yawRate:.51,vy:2});
  drive(airborne,28,{...coast,gas:1,steer:-1,handbrake:true});
  close(airborne.x,0);close(airborne.z,-15*28/90);
  assert(airborne.yaw>0,'Airborne tyres cannot steer the velocity vector');
  const shelter=city({x:0,z:0,w:2,d:3,h:2.7});
  const above=car({y:3.3,airborne:true,vy:-2});
  drive(above,45,coast,0,shelter);
  close(above.y,2.7);
  drive(above,185,{...coast,gas:1},0,shelter);
  assert(above.z<-8&&above.y<.01&&!above.airborne,'Clear a roof and return to the street');
}
{
  const dry=car({speed:20}),rain=car({speed:20});
  const brake={...coast,brake:1};
  drive(dry,40,brake,0);drive(rain,40,brake,1);
  assert(rain.speed>dry.speed&&rain.z<dry.z&&dry.pitch<-.025);
  const coupe=car({speed:13}),suv=car({speed:13,kind:'suv'});
  drive(coupe,45,{...coast,steer:.55});drive(suv,45,{...coast,steer:.55});
  assert(coupe.yaw>suv.yaw&&suv.roll>coupe.roll);
  drive(coupe,180,{...coast,handbrake:true});
  assert(Math.abs(coupe.roll)+Math.abs(coupe.pitch)<.001);
}
{
  const inLane=()=>car({route:{inlet:{dx:0,dz:-1,l:96},along:20}});
  const b=inLane();
  strike(car({z:4.59,speed:21}),b);
  for(let i=0;i<360&&b.recovering;i++)recoverVehicle(b,dt,street,.5);
  assert(!b.recovering&&b.route.along>22);close(b.z,20-b.route.along);
  const clipped=inLane();
  strike(car({x:1.3,z:4.59,speed:17}),clipped);
  for(let i=0;i<360&&clipped.recovering;i++){
    const {x,z}=clipped;
    recoverVehicle(clipped,dt,street,.5);
    assert(Math.hypot(clipped.x-x,clipped.z-z)<.12,'No snap back onto the previous route');
  }
  assert(!clipped.recovering&&clipped.route&&clipped.speed>0);
  close(clipped.z,20-clipped.route.along);close(clipped.x,0);
  const blocked=inLane();
  strike(car({x:1.3,z:4.59,speed:9}),blocked);
  const obstacle=car({z:-6.8});
  for(let i=0;i<630&&blocked.recovering;i++)recoverVehicle(blocked,dt,street,.5,null,[obstacle]);
  assert(!blocked.recovering&&!blocked.route&&!carContact(blocked,obstacle));
  const pushed=inLane();
  strike(car({z:4.59,speed:5}),pushed);
  let released=0;
  for(let i=0;i<680;i++){
    pushed.speed=.3;
    recoverVehicle(pushed,dt,street,.5,()=>released++);
  }
  assert(!pushed.route&&released===1,'A pinned car must relinquish its intersection lock');
  const spun=inLane();
  strike(car({x:-3.32,yaw:Math.PI/2,speed:43}),spun);
  let unlocked=0;
  for(let i=0;i<360&&spun.recovering;i++)recoverVehicle(spun,dt,street,.5,()=>unlocked++);
  assert(spun.x>3&&!spun.route&&unlocked===1&&!spun.recovering);
}
console.log('Momentum, corner and side hits, pinned cars, wall scrapes, grip, suspension, jumps and traffic recovery passed');
