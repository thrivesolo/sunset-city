'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load,dt,step}=require('./simulation.cjs');
const {game,worldData,ground,range2D,person,Geometry,vehicleRoof,streetSight,deliveryLiveries,carContact,
  walkwayPoint}=load('person,Geometry,vehicleRoof,streetSight,deliveryLiveries,carContact,walkwayPoint');
const city=worldData();
const visit=(seed=987)=>game(city,{},()=>{},undefined,seed);
const moving=s=>s.roster.filter(c=>c.route);
test('Residential blocks, shopping streets, beaches and approaches carry physical locals from the first frame',()=>{
  const sim=visit(),s=sim.state,cars=moving(s);
  assert(cars.length>=200);assert(s.crowd.length>=436);
  assert(cars.filter(c=>c.bar).length>=6);
  assert(cars.filter(c=>range2D(c,sim.player())<80).length>=5);
  assert(s.crowd.filter(w=>range2D(w,sim.player())<80).length>26);
  const groups=['street','promenade','beach','sand','runner','pier'];
  for(const kind of groups)assert(s.crowd.filter(w=>w.walk?.kind===kind).length>=7,kind);
  const paths=new Set(s.crowd.filter(w=>w.walk).map(w=>w.walk)),a={},b={};
  for(const path of paths){
    for(let u=0;u<path.lap;u+=.29){
      walkwayPoint(path,u,a);
      assert(sim.physics.clear(a.x,a.z,.252,.115),path.kind+' '+a.x+', '+a.z);
      assert(Math.abs(Math.hypot(a.dx,a.dz)-1)<1e-8);
    }
    walkwayPoint(path,0,a);walkwayPoint(path,path.lap-1e-5,b);
    assert(range2D(a,b)<1.1e-5);
    assert(a.dx*b.dx+a.dz*b.dz>.999);
  }
  for(let i=0;i<cars.length;i++){
    const c=cars[i];assert(c.driverSeed&&c.speed>0);
    for(let j=0;j<i;j++)assert(!carContact(c,cars[j]));
  }
});
test('Session seeds vary daily traffic, local activity and outfits without mutating the map',()=>{
  function describe(seed){
    const sim=visit(seed),s=sim.state;
    const vans=moving(s).filter(c=>c.kind==='van');
    assert(vans.length>=2);
    return {vans:vans.map(c=>[c.x,c.z,c.color,c.driverSeed]),
      beach:s.crowd.filter(w=>w.walk?.kind==='promenade').map(w=>[w.x,w.z,w.seed,w.activity?.kind])};
  }
  const a=describe(91725),b=describe(817),c=describe(91725);
  assert.notDeepEqual(a.vans,b.vans);assert.notDeepEqual(a.beach,b.beach);
  assert.deepEqual(a,c);
});
test('New walkers stop, gesture, acknowledge other people and move on with no player input',()=>{
  const sim=visit(),s=sim.state,people=s.crowd.filter(w=>w.walk);
  const kinds=new Set(),start=people.map(w=>({x:w.x,z:w.z}));
  let chats=0;
  for(let i=0;i<90*17;i++){
    sim.step(dt);
    if(i%19)continue;
    for(const w of people){
      assert(Number.isFinite(w.x+w.z+w.yaw+w.motion));
      assert(!w.dodge&&!w.flee,'A parked car must not keep startling pedestrians');
      assert(sim.physics.clear(w.x,w.z,.232,.16));
      if(w.activity){
        kinds.add(w.activity.kind);
        if(w.activity.partner){
          assert(range2D(w,w.activity.partner)<2.54);
          chats++;
        }
      }
    }
  }
  assert(chats>3);
  for(const kind of ['talk','listen','selfie','refresh','check','stretch'])assert(kinds.has(kind),kind);
  assert(people.filter((w,i)=>range2D(w,start[i])>3).length>.88*people.length);
});
test('A real horn interrupts a promenade activity and the startled local can move again',()=>{
  const sim=visit(),s=sim.state,p=sim.player();
  const w=s.crowd.find(w=>w.walk?.kind==='promenade'&&w.activity&&w.x<18&&Math.abs(w.z)<318);
  assert(w);
  Object.assign(p,{x:8.45,z:w.z,y:ground(8.45,w.z),yaw:Math.PI/2});
  sim.action('KeyH');step(sim,.17);
  assert(!w.activity&&w.dodge>0&&w.startle>0&&w.flee>0);
  assert(!s.heat&&!s.call);
  step(sim,3.2);assert(!w.startle&&!w.flee);assert(sim.physics.clear(w.x,w.z,.253,.16));
});
test('A tall delivery van has a cargo box, elevated chase camera and opaque roof between eyewitnesses',()=>{
  const sim=visit(),s=sim.state,van=s.roster.find(c=>c.kind==='van');
  assert(deliveryLiveries.some(q=>q[0]===van.color));assert(vehicleRoof(van)>2.1);
  Object.assign(van,{x:2.1,z:44,yaw:0,y:ground(2.1,44),route:null,speed:0});
  const a={x:-.9,z:45.1,yaw:Math.PI/2},b={x:5.1,z:45.1,yaw:-Math.PI/2};
  assert(!streetSight(sim.physics,s,a,b));
  assert(streetSight(sim.physics,s,a,b,van));
  s.vehicle=van;
  for(let i=0;i<40;i++)sim.camera(1/30,16/9,null,1);
  assert(s.camera.pos[1]>van.y+2.91);
});
test('First-person actions render both arms while preserving a full body for reflections and shadows',()=>{
  const sim=visit(),s=sim.state;
  sim.action('KeyF');step(sim,.77);s.mode=2;
  sim.action('KeyJ');step(sim,.167);sim.camera(1/60,16/9,null,.6);
  const arm=sim.scene(.6).find(o=>o.firstPerson);
  assert(arm?.self);assert(arm.g.armsBegin>0);
  assert(arm.g.headStart>9*arm.g.armsBegin&&arm.g.headStart<arm.g.n);
  assert(arm.g.data.every(Number.isFinite));
  s.mode=0;sim.camera(1/60,16/9,null,.6);
  assert(!sim.scene(.6).some(o=>o.firstPerson));
});
test('Local gestures, grips and rain gear keep constant triangle counts and connected elbows',()=>{
  const g=new Geometry();g.captureRig=true;
  for(const action of ['selfie','talk','listen','check','refresh','stretch','walk']){
    for(const seed of [2,7,15,19,28]){
      let size=null;
      for(const phase of [0,.72,2.483,3.52,4.81,6.23]){
        g.n=0;person(g,seed,phase,1,action,true,false,action==='walk');
        assert(g.data.every(Number.isFinite));
        size??=g.n;assert.equal(size,g.n);
        const joints=g.rig.points;
        for(const side of ['L','R']){
          const a=joints['elbow'+side],b=joints['wrist'+side];
          assert(a&&b);
          const length=Math.hypot(...a.map((q,i)=>q-b[i]));
          assert(length>.175&&length<.36,action+' '+seed+' '+length);
        }
      }
    }
  }
});
