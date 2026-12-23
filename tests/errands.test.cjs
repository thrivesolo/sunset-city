'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,step,dt}=require('./simulation.cjs');
const {game,worldData,range2D,roadVehicles,visibleSignal,nearAngle,Geometry,person,roomAt,
  bodyContact,headingTo,carContact}=load('roadVehicles,visibleSignal,Geometry,person,roomAt,bodyContact,carContact');
const city=worldData(),visit=(seed=987)=>game(city,{},()=>{},undefined,seed);
const ocean=sim=>sim.errands.sites.find(q=>q.name==='Ocean Drive');
function until(sim,seconds,check){
  for(let i=0;i<seconds*90;i++){sim.step(dt);if(check())return true}
  return false;
}
test('Curb stops have walkable doorways and continuous paths to the pavement at all four shops',()=>{
  const sim=visit(),sites=sim.errands.sites;
  assert(sites.length>=23);assert.equal(sites.filter(q=>q.shop).length,4);
  for(const q of sites){
    assert(q.walk?.length>=2,q.name);
    for(const p of [q.stand,q.door,q.goal])assert(sim.physics.clear(p.x,p.z,.292,.128));
    if(q.shop)assert(roomAt(city,q.goal.x,.14,q.goal.z)===q.shop.room);
    assert(range2D(q.door,q.car)>roadVehicles.van.width+.62);
    assert(range2D(q.door,q.stand)<2.2&&range2D(q.walk.at(-1),q.goal)<.01);
  }
});
test('The first van signals, waits, opens its door, releases one person, and merges smoothly into traffic',()=>{
  const sim=visit(),s=sim.state,q=ocean(sim);step(sim,.1);
  const c=q.service.c,phases=new Set(),lights=new Set();
  assert.equal(c.kind,'van');
  let angle=c.yaw,open=0,w;
  const done=until(sim,23,()=>{
    const k=q.service;
    assert(Math.abs(nearAngle(angle,c.yaw))<.036);angle=c.yaw;
    for(const b of s.roster){
      if(c===b||range2D(c,b)>6.2)continue;
      assert(!carContact(c,b));
    }
    if(!k)return true;
    phases.add(k.phase);
    lights.add(visibleSignal(c,s.elapsed));
    if(k.open){
      open=Math.max(open,k.open);assert(c.speed<.03&&range2D(c,q.car)<.11);
    }
    if(q.person){
      w??=q.person;assert(w===q.person&&w.parcel&&!bodyContact(w,c,.279));
      assert(s.crowd.includes(w)&&sim.errands.legs.has(w));
    }
    return false;
  });
  assert(done&&w&&open>.988&&!c.curb&&c.route&&c.speed>1.3);
  for(const name of ['pulling','arrived','door','waiting','merging'])assert(phases.has(name),name);
  for(const signal of [1,2,-1])assert(lights.has(signal));
  assert(range2D(q.door,w)>3&&range2D(q.stand,w)<range2D(q.goal,q.stand));
  assert.equal(s.crowd.filter(a=>a===w).length,1);
  assert(!s.incident&&!s.heat&&!s.call);
});
test('Driving straight from the starting bay stays clear even when the delivery van is unloading',()=>{
  for(const [seed,delay] of [[987,0],[12217,1.42],[4431,4.26]]){
    const sim=visit(seed),p=sim.player();step(sim,delay);
    sim.key.add('KeyW');
    assert(until(sim,4,()=>p.z<18));
    assert(!p.damage&&p.speed>11&&Math.abs(p.x-5.9)<.51);
  }
});
test('Passengers keep the same identity from curb to seat. There is no duplicate person on the pavement',()=>{
  const sim=visit(),s=sim.state;
  let k,w;
  const boarding=until(sim,78,()=>{
    k=Array.from(sim.errands.transfers).find(a=>a.boarding&&a.site.person);
    return !!k;
  });
  assert(boarding);w=k.site.person;
  const stats=sim.encounters.details(w);stats.drained=true;
  assert(until(sim,16,()=>k.c.rider===w));
  assert(!sim.errands.legs.has(w)&&!s.crowd.includes(w)&&!k.site.person);
  assert(sim.encounters.details(k.c.rider)===stats&&k.c.passengerSeed===w.seed);
  assert(k.c.curb===k&&s.roster.includes(k.c)&&!s.heat);
});
test('A courier can walk around the player, lower a parcel and leave. A parcel can be looted just once',()=>{
  const sim=visit(),s=sim.state,q=ocean(sim);
  sim.action('KeyF');step(sim,.74);
  const p=s.ped;
  Object.assign(p,{x:-14.42,z:47.37,y:.121,yaw:-2.005});
  assert(until(sim,39,()=>s.drops.some(d=>d.parcel&&range2D(q.goal,d)<1.84)));
  const drop=s.drops.find(d=>d.parcel&&range2D(q.goal,d)<1.84);
  assert(!q.person.parcel&&q.person.errand.stage==='rise'&&drop.amount>0);
  // Remove the witnesses, so any immediate dispatch must be an error.
  s.crowd.length=s.guests.length=s.staff.length=0;s.roster.splice(1);
  Object.assign(p,{x:drop.x+1.1,z:drop.z,y:sim.physics.elevation(drop.x+1.1,drop.z)});
  s.offset=p.yaw=headingTo(p,drop);step(sim,.15);
  assert(s.focus?.target===drop&&s.focus.label==='Loot parcel');
  const cash=s.profile.cash;
  step(sim,.277,'KeyR');step(sim,.19);assert(s.drops.includes(drop)&&s.profile.cash===cash);
  step(sim,.91,'KeyR');step(sim,.17);
  assert.equal(s.profile.cash,cash+drop.amount);assert(!s.drops.includes(drop));
  assert(s.incident.kind==='parcel'&&!s.heat&&!s.call&&!s.incident.observed);
  step(sim,.89,'KeyR');assert.equal(s.profile.cash,cash+drop.amount);
});
test('Taking an occupied car gives both the driver and rider a physical place to stand',()=>{
  const sim=visit(),s=sim.state;
  const car=s.roster.find(c=>c.route&&c.passengerSeed&&c.kind==='sedan');
  const rider=car.rider={seed:car.passengerSeed};
  s.roster.splice(1);s.crowd.length=s.guests.length=s.staff.length=0;
  sim.action('KeyF');step(sim,.702);
  Object.assign(car,{x:2,z:41,y:-.031,yaw:0,speed:0});s.roster.push(car);
  Object.assign(sim.player(),{x:3.71,z:41,y:-.031});
  sim.action('KeyF');
  assert(s.vehicle===car&&s.crowd.includes(rider)&&!car.rider&&!car.passengerSeed);
  assert(s.crowd.length===2&&s.crowd.every(w=>!bodyContact(w,car,.265)));
  assert(!s.heat&&sim.witnesses.pending);
});
test('Arms and sleeves stay connected while carrying, crouching, and releasing a carton',()=>{
  const g=new Geometry();g.captureRig=true;
  for(const action of ['carry','lower','unload'])for(const seed of [1,7,16,24,29]){
    let size;
    for(const tick of [0,1.91,3.29,4.248,5.92,6.28]){
      g.n=0;person(g,seed,tick,action==='carry'?1:0,action,true);
      size??=g.n;assert(g.n===size&&g.data.every(Number.isFinite));
      for(const side of ['L','R']){
        const {points}=g.rig,a=points['elbow'+side],b=points['wrist'+side];
        const len=Math.hypot(...a.map((n,i)=>n-b[i]));
        assert(len>.185&&len<.362,action+' '+seed+' '+tick+' '+len);
      }
    }
  }
});
