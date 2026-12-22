'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {dt,tick,step,car,coast,street,load}=require('./simulation.cjs');
const {ground,game,worldData,deckLift,deckGrade,waterGraph,inWater,roadSurface,
  createCollisionWorld,reversingDistance,crestSpeed}=load('deckLift,deckGrade,waterGraph,inWater,reversingDistance,crestSpeed');
const city=worldData();
const close=(a,b,r)=>assert(Math.abs(a-b)<r,a+' differs from '+b);

test('Deck mesh, wheel height, traffic signs and the fairway use one continuous crossing',()=>{
  for(let d=-86;d<=86;d+=.3){
    close(ground(-480+d,0),deckLift(d)-.031,.000001);
    assert.equal(roadSurface(-480+d,0),'asphalt');
    close((deckLift(d+.001)-deckLift(d-.001))/.002,deckGrade(d),.00001);
  }
  const bridge=city.objects.find(o=>o.x===-480&&o.z===0&&o.r===85);
  let deck=0;
  for(let i=0;i<bridge.g.n;i+=9){
    const a=bridge.g.raw;
    if(a[i+6]!==3)continue;
    close(a[i+1],deckLift(a[i])-.034,.00001);deck++;
  }
  assert(deck>=84*6);
  const sea=waterGraph();
  for(const dir of [-1,1]){
    const start={x:-480,z:dir*42},end={x:-480,z:-dir*42};
    assert(sea.clear(start,end));assert.equal(sea.path(start,end).length,2);
    assert(!sea.clear({x:-498,z:dir*42},{x:-498,z:-dir*42}));
    for(const z of [-192,192])assert(!inWater(-480,z,1));
  }
  for(const b of city.boats)assert(inWater(b.x,b.z,4.25));
});

test('At cruising speed tyres follow the grade, at top speed the Vela leaves the crest once',()=>{
  for(const dir of [1,-1])for(const start of [89,89.18,89.5])for(const speed of [22,59]){
    const p=car('sport',{x:-480-dir*start,z:3,yaw:dir*Math.PI*.5,speed,gear:5});
    const knocks=[],landings=[];
    let peak=0,first=null,air=0,prev=false,tilt=0;
    for(let t=0;t<960&&(p.x+480)*dir<91;t++){
      tick(p,{gas:speed>50?1:.14},{
        contact(v,s,joint){if(joint)knocks.push(v)},
        impact(v,other,ground){if(ground)landings.push(v);else assert.fail('Clear bridge impact')}
      });
      const clearance=p.y-ground(p.x,p.z);
      peak=Math.max(peak,clearance);tilt=Math.max(tilt,p.pitch);
      if(p.airborne&&!prev){first=p.x;air++}
      if(p.airborne)assert.equal(p.normal,0);
      prev=p.airborne;
      assert(Math.abs(p.pitch)<.37&&Math.abs(p.roll)<.023);
    }
    assert((p.x+480)*dir>90&&!p.airborne);close(p.z,3,.003);
    assert(tilt>.1);
    if(speed===22){
      assert.equal(air,0);assert(peak<.027);assert(knocks.length>=8);
      assert.equal(landings.length,0);
    }else{
      close((first+480)*dir,-36,.68);
      assert(peak>.49&&peak<1.71);
      assert.equal(air,1);assert.equal(landings.length,1);
    }
  }
  const p=car('sport',{x:-390,z:3,yaw:-Math.PI*.5,speed:59});
  assert(crestSpeed(p,1,.48)<p.speed);
  p.yaw*=-1;assert.equal(crestSpeed(p,1,.48),Infinity);
});

test('A boat can cross under traffic and its swimmer cannot board a car through the deck',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,c=sim.player(),b=s.vehicle=s.boats[0];
  s.roster.length=1;s.crowd.length=0;
  Object.assign(c,{x:-484.58,z:0,y:ground(-484.58,0)});
  Object.assign(b,{x:-480,z:34,yaw:0,speed:10});
  sim.key.add('KeyW');
  let seen=false;
  for(let i=0;i<540&&b.z>-33;i++){
    sim.step(dt);
    const cam=sim.camera(dt,1.77);
    if(Math.abs(cam.pos[2])<9.75){
      assert(cam.pos[1]<deckLift(cam.pos[0]+480)-.8);seen=true;
    }
  }
  assert(b.z< -32&&seen);
  sim.key.clear();
  Object.assign(b,{x:-480,z:0,speed:0,yaw:0});
  sim.action('KeyF');assert(s.ped?.swim);assert.equal(sim.closest(),b);
  step(sim,4,'ShiftLeft','KeyW');
  assert(s.ped.z< -11&&s.ped.y<-.7&&s.ped.swim);
});

test('Parking sensors distinguish walls, angled cars and pedestrians, and yield to manual look-back',()=>{
  const p=car('sport',{z:0}),s={roster:[p],pursuit:[],crowd:[]};
  const world=createCollisionWorld({bounds:[{x:p.x,z:4.55,w:1,d:.5,h:2}],ramps:[]});
  close(reversingDistance(p,world,s).clearance,1.75,.146);
  s.pursuit=[car('sedan',{x:p.x+2.69,z:4.53,yaw:Math.PI/2})];
  const a=reversingDistance(p,street,s);
  assert.equal(a.side,1);close(a.clearance,1.29,.14);
  s.crowd=[{x:p.x-.92,z:3.2}];
  assert.equal(reversingDistance(p,street,s).side,-1);
  const sim=game(city,{},()=>{});
  step(sim,.97,'KeyS');
  const camera=()=>sim.camera(dt,1.778);
  assert(camera().rear);
  const {speed}=sim.player();assert(speed< -2.65&&speed> -4.7);
  sim.key.add('KeyV');assert(!camera().rear);sim.key.clear();
  step(sim,1.2,'Space');assert(!camera().rear);
  step(sim,.49,'KeyS','KeyD');
  assert(camera().rear.bend>.025);
  const photo={yaw:0,tilt:0,distance:9,fov:1,height:2};
  assert(!sim.camera(dt,1.778,photo).rear);
  sim.action('KeyT');assert(!camera().rear);
});

test('Every garage car reaches the practice kicker on its own power and returns the original driving state',()=>{
  for(const kind of ['sport','sedan','classic','suv'])for(const weather of [0,1,2]){
    const sim=game(city,{},()=>{});
    sim.changeModel(kind);sim.changeWeather(weather);
    const c=sim.player(),start={x:c.x,z:c.z};
    sim.action('KeyU');
    const {run}=sim.state.practice;
    assert.equal(c.speed,0);
    assert(run.meters>20&&run.meters<98);
    step(sim,8,'KeyW');
    assert.equal(run.done,'Full roll',kind+' in weather '+weather);
    assert.equal(run.degrees,360);
    assert(run.speed>23.5&&run.speed<25.6&&run.meters>21&&run.height>1.1);
    assert(!c.tumble&&!c.overturned);assert.equal(sim.state.profile.drive,0);
    sim.action('KeyU');
    assert(!sim.state.practice);
    close(c.x,start.x,.001);close(c.z,start.z,.001);
  }
});

test('a car close behind lifts chase view without moving cockpit or responding to an adjacent lane',()=>{
  const sim=game(city,{},()=>{}),s=sim.state,p=sim.player();
  const view=()=>sim.camera(1/60,16/9);
  const first=view(),other=s.roster.find(o=>o!==p);
  for(const v of s.roster)if(v!==p)Object.assign(v,{x:-165,z:210});
  const at=(back,side)=>Object.assign(other,{x:p.x-Math.sin(first.yaw)*back+Math.cos(first.yaw)*side,
    z:p.z+Math.cos(first.yaw)*back+Math.sin(first.yaw)*side,y:p.y});
  const settle=()=>{for(let i=0;i<100;i++)view();return view()};
  at(6,3.4);const clear=settle();
  at(6,0);const high=settle();
  assert.ok(high.pos[1]>clear.pos[1]+1.4);
  assert.ok(high.pitch<clear.pitch-.15);
  s.mode=3;const cabin=view();
  assert.ok(cabin.cockpit&&cabin.pos[1]<clear.pos[1]);
  s.mode=0;at(15,0);const open=settle();
  close(open.pos[1],clear.pos[1],.01);
});
