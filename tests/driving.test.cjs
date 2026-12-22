'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {car,dt,street,coast,tick,advance,garageModels,chassis,tyreTracks,roadSurface,approachDistance,
  makeRoadNetwork,cruiseControl,createCollisionWorld}=require('./simulation.cjs');
const sixty=26.8224;
const between=(v,lo,hi)=>assert(v>=lo&&v<=hi,v+' outside ['+lo+', '+hi+']');

test('All chassis have a distinct acceleration curve, braking distance and weight transfer',()=>{
  const times={};
  for(const kind of Object.keys(chassis)){
    const distances=[];
    for(const wet of [0,1]){
      const p=car(kind),cfg=chassis[kind];
      let gears=new Set(),i=0;
      while(p.speed<sixty&&i<990){
        tick(p,{gas:1},{wet});i++;gears.add(p.gear);
        if(i===72)assert(p.patch[0].load+p.patch[1].load<cfg.front-.033);
      }
      assert(gears.size>=2);assert(p.speed>=sixty);
      if(!wet)times[kind]=i*dt;
      const c=car(kind,{speed:sixty}),cue=approachDistance(c,wet);
      for(let j=0;j<400&&c.speed>.005;j++){
        tick(c,{brake:1},{wet});
        if(j===43){
          assert(c.pitch<-.018&&c.patch[0].load+c.patch[1].load>cfg.front+.08);
          assert(c.braking);
          if(wet)assert(c.absPulse>0);
        }
      }
      const distance=300-c.z;
      assert(cue>distance&&cue<distance+22);
      between(distance,25,44);distances.push(distance);
      between(c.speed,0,.01);
      advance(c,17,{brake:1},{wet});
      assert.equal(c.speed,0,'Braking to a stop should not throw the car into reverse');
      advance(c,42,{brake:1},{wet});assert(c.speed<-.7);
    }
    assert(distances[1]>distances[0]*1.12,kind+' should need more space in rain');
  }
  between(times.sport,2.36,3.3);
  assert(times.sport<times.classic&&times.classic<times.sedan&&times.sedan<times.suv);
});

test('Steering release settles under power, including high-speed digital taps and wet roads',()=>{
  for(const kind of Object.keys(chassis))for(const wet of [0,.57,1])for(const speed of [13,24,chassis[kind].top]){
    const p=car(kind,{speed,gear:Math.max(1,Math.floor(speed/10)),x:-2,z:100});
    advance(p,10,{steer:1,digital:true,gas:1},{wet});
    assert(p.patch[1].angle>p.patch[0].angle&&p.patch[0].angle>0,'Inner tyre turns more sharply');
    assert(p.patch[0].load>p.patch[1].load,'Cornering loads the outside tyres');
    advance(p,170,{gas:1},{wet});
    between(p.yaw,.006,speed>30?.095:.153);
    between(Math.abs(p.drift),0,.026);
    between(Math.abs(p.yawRate),0,.034);
  }
});

test('Every contact obeys its combined grip budget on mixed surfaces under power, ABS and drift',()=>{
  for(const kind of Object.keys(chassis))for(const assist of [1,.48,.08]){
    const c=car(kind,{x:8.79,z:53,speed:18});
    tick(c);
    assert.deepEqual(c.patch.map(q=>q.surface),['asphalt','paving','asphalt','paving']);
    for(let i=0;i<620;i++){
      tick(c,{steer:Math.sin(i*.017),brake:i>178&&i<269?1:0,
        gas:i<=178||i>=269?1:0,handbrake:i>320&&i<395},{wet:.8,assist});
      between(Math.abs(c.roll),0,.19);
      between(c.patch.reduce((a,q)=>a+q.load,0),.99999,1.00001);
      for(const q of c.patch){
        between(Math.hypot(q.long,q.side),0,q.limit+1e-6);
        assert(q.limit>0&&Number.isFinite(q.angle)&&Number.isFinite(q.slip));
      }
    }
  }
  assert.equal(roadSurface(32,62),'sand');
  assert.equal(roadSurface(-130,128),'grass');
});

test('Burnout spins only the driven wheels and tread marks expire',()=>{
  for(const kind of garageModels){
    const p=car(kind);
    advance(p,125,{gas:1,handbrake:true});
    assert.equal(p.speed,0);assert(p.burnout>.98&&p.rpm>4490);
    const front=chassis[kind].driven>.5;
    for(let i=0;i<4;i++)assert((Math.abs(p.freeRoll[i])>6)===(i<2?front:!front));
    advance(p,96,{gas:1});assert(p.speed>4&&p.burnout<.01);
  }
  const c=car('sport',{speed:23}),track=tyreTracks();
  for(let i=0;i<110;i++){
    tick(c,{handbrake:true,steer:.67});track.step(dt,c,.2);
  }
  between(track.mesh().g.n/9,24,640*6);track.step(20,null,0);
  assert.equal(track.mesh(),null);
});

const network=makeRoadNetwork();
function assisted(p,s,seconds,collision=street,onTick){
  for(let i=0;i<Math.round(seconds/dt);i++){
    const input={...coast,fast:true};
    cruiseControl(p,input,s,network,collision);s.elapsed+=dt;
    tick(p,input,{wet:1,collision,impact(){assert.fail('Cruise hit an obstacle')}});
    onTick?.(p);
  }
}
test('Cruise holds a red light on all approaches and pulls away on green',()=>{
  for(const kind of garageModels)for(const yaw of [0,Math.PI,Math.PI*.5,-Math.PI*.5]){
    const sn=Math.sin(yaw),cs=Math.cos(yaw),eastWest=Math.abs(sn)>.5,x=eastWest?-192:0;
    const p=car(kind,{yaw,x:x+5.94*cs-62*sn,z:5.94*sn+62*cs});
    const s={roster:[p],crowd:[],elapsed:eastWest?8.9:13};
    const distance=()=>p.z*cs-(p.x-x)*sn;
    assisted(p,s,10);
    between(distance(),16,17.3);assert.equal(p.speed,0);assert(p.cruiseHold);
    const d=distance();assisted(p,s,.8);
    assert.equal(distance(),d);
    assisted(p,s,5);assert(p.speed>8&&distance()<0&&!p.cruiseHold);
  }
});

test('Cruise controls the pedals only, following, stopping at fares and yielding to people',()=>{
  for(const kind of garageModels)for(const why of ['Following','Crossing','Curb stop','Obstacle']){
    const p=car(kind,{x:5.9,z:69}),q={x:p.x,z:30};
    const s={roster:[p],crowd:[],elapsed:0};
    let world=street;
    if(why==='Following')s.roster.push(car('sedan',q));
    if(why==='Crossing')s.crowd.push(q);
    if(why==='Curb stop')s.trip={stage:'pickup',from:q};
    if(why==='Obstacle')world=createCollisionWorld({bounds:[{...q,h:4,w:8,d:1}],ramps:[]});
    assisted(p,s,10,world);assert.equal(p.cruise,why);
    assert.equal(p.speed,0);assert.equal(p.steer,0);
    between(p.z-q.z,why==='Curb stop'?0:4,why==='Curb stop'?.65:7);
    const input={...coast,fast:true,steer:-1,brake:.6};
    cruiseControl(p,input,s,network,world);
    assert.equal(p.cruise,'');assert.equal(input.brake,.6);assert.equal(input.steer,-1);
  }
  const p=car('sport',{x:5.9,z:69}),lead=car('suv',{x:5.9,z:36,speed:5});
  assisted(p,{roster:[p,lead],crowd:[],elapsed:0},8,street,()=>{lead.z-=lead.speed*dt});
  between(p.z-lead.z,8.8,10.5);between(p.speed,4.9,5.3);
});
