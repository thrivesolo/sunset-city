// Run the same world and simulation scripts as the browser. No browser,
// packages or local save are needed. Pass --long for ten minutes of traffic.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const files=[...read('index.html').matchAll(/<script src="(.*?)"/g)].map(m=>m[1]);
assert.equal(files.pop(),'ui.js');
const sources=files.map(read).join('\n;\n');
const api=Function(sources+'\nreturn {worldData,game,rideStops,roadsX,bridges,poi,driverHistory,'+
  'range2D,carContact,crestSpeed,signalState,garageModels,paints,headingTo,nearAngle,clamp,'+
  'readController,analogAxes};')();
const {worldData,game,rideStops,range2D,carContact,signalState,clamp}=api;
const dt=1/90;
const close=(a,b,epsilon=.00001)=>assert(Math.abs(a-b)<epsilon,a+' differs from '+b);
const audio={impact(){},door(){},horn(){}};
function spawn(){
  const city=worldData();
  const sim=game(city,audio,()=>{});
  const run=(seconds,...keys)=>{
    for(const code of keys)sim.key.add(code);
    for(let k=0;k<Math.round(seconds/dt);k++)sim.step(dt);
    for(const code of keys)sim.key.delete(code);
  };
  return {sim,city,s:sim.state,p:sim.player(),run};
}
function world(){
  const {sim,city,s,p,run}=spawn();
  assert.deepEqual(api.roadsX,[-768,-672,-576,-384,-288,-192,-96,0]);
  assert.deepEqual(api.bridges,[-192,0,192]);
  assert.deepEqual([city.mapFootprints.length,api.poi.length,city.ramps.length,city.boats.length],[169,8,4,29]);
  assert.deepEqual([sim.network.nodes.length,sim.network.edges.length],[66,111]);
  // Fingerprint of the original map from 5f1debc. A count alone would
  // miss moved landmarks or changes to the size of an existing building.
  const layout={roadsX:api.roadsX,bridges:api.bridges,poi:api.poi,ramps:city.ramps,buildings:city.mapFootprints};
  const digest=require('node:crypto').createHash('sha256').update(JSON.stringify(layout)).digest('hex');
  assert.equal(digest,'b00f2b5368677b774db621bb482d8683794770b5777d8474a037fbd4bffa6874',
    'The original streets, sites, ramps or building footprints changed');
  for(const dest of api.poi){
    assert(sim.navigate(dest.x,dest.z,dest));
    assert(s.route.meters>0&&(s.route.path.length>=2||s.route.leg?.length>=2),dest.name);
    if(s.route.leg)assert(s.route.meters>=range2D(p,s.waypoint)-1,dest.name);
  }
  const sea=sim.navigation.sea,start={x:59,z:58},north={x:59,z:-138};
  const path=sea.path(start,north);
  assert(path.length>2&&path.some(pt=>pt.x>103),'A boat must go around the pier');
  for(let i=1;i<path.length;i++)assert(sea.clear(path[i-1],path[i]));
  assert.equal(sea.path(start,{x:-477,z:83}),null,'Low bridges divide the water');
  for(const kind of api.garageModels){
    assert(sim.changeModel(kind));
    assert.equal(p.kind,kind);
    assert(p.body.g.data.every(Number.isFinite));
  }
  for(const color of api.paints)assert(sim.repaint(color));
  assert(!sim.repaint('invalid'));
  run(.4,'KeyW');
  assert(!sim.changeModel('classic'),'No changing vehicles at speed');
  sim.snapshot();sim.step(dt);
  const before=[p.x,p.z,p.yaw];
  for(const k of [0,.5,1]){
    const cam=sim.camera(1/60,1.78,null,k);
    assert(cam.pos.every(Number.isFinite));
    assert(sim.scene(k).every(o=>[o.x,o.z,o.y,o.a].every(Number.isFinite)));
  }
  assert.deepEqual(before,[p.x,p.z,p.yaw],'Interpolation must leave physics alone');
  console.log('World, GPS, boat clearances, vehicle changes and interpolation passed');
}
function walks(){
  const {sim,s,run}=spawn();
  const launch=api.poi[0];
  sim.navigate(launch.x,launch.z,launch);
  assert.equal(s.route.turn,'park');
  assert(s.route.meters>42&&s.route.meters<50);
  sim.action('KeyF');run(.42);
  assert.equal(s.route.turn,'walk');
  const leg=s.route.path;
  assert(leg.length>2,'Guide the driver around their own car');
  for(let i=1;i<leg.length;i++){
    const a=leg[i-1],b=leg[i];
    for(let j=0;j<=100;j++){
      const x=a.x+(b.x-a.x)*j/100,z=a.z+(b.z-a.z)*j/100;
      assert(sim.physics.clear(x,z,.35,.09),'A walking path crosses an obstacle');
      assert(Math.abs(x-5.9)>=1.275||Math.abs(z-61.64)>=2.589,'Path crosses parked car');
    }
  }
  close(leg.at(-1).x,launch.x);close(leg.at(-1).z,launch.z);
  Object.assign(s.ped,{x:47,z:58});run(.28);
  assert.equal(s.waypoint,null,'Clear only when the player has reached the beach');
  const parked=s.parked;
  Object.assign(s.ped,{x:53,z:58});run(.49);sim.action('KeyF');run(.58);
  assert.equal(s.vehicle.kind,'boat');
  sim.setWaypoint(sim.parkedTarget());
  assert.equal(s.waypoint.landGoal,parked);
  assert(s.route.meters>50&&s.route.leg.length>=2);
  sim.action('KeyF');run(.72);assert(s.ped.swim);
  Object.assign(s.ped,{x:46,z:58});run(.17);
  assert.equal(s.waypoint,parked);assert.equal(s.route.turn,'walk');
  Object.assign(s.ped,{x:parked.x,z:parked.z});run(.39);sim.action('KeyF');
  assert(s.vehicle===parked.vehicle&&!s.parked&&!s.waypoint);
  console.log('Beach path, boating, shoreline handoff and return to the parked car passed');
}
function rides(){
  const {sim,s,run}=spawn();
  for(const q of rideStops){
    assert(sim.physics.footprints(q.x,q.z,0,.98,.12),q.name);
    assert(sim.physics.clear(q.curb,q.z,.33,.12),q.name);
  }
  sim.navigate(-719,-50,api.poi[4]);
  const pin=s.waypoint;
  assert.equal(sim.dispatch.offers().length,3);
  assert(sim.dispatch.accept(1));
  assert(!sim.navigate(0,300));
  assert(sim.dispatch.cancel(''));
  assert.equal(s.waypoint,pin);
  assert(sim.dispatch.accept(1));
  run(1.61,'KeyW');run(3.7,'Space');
  assert.equal(s.trip?.stage,'driving');
  run(3.23,'KeyW');run(4.5,'Space');
  assert.equal(s.receipt?.total,36);
  assert.equal(s.profile.fares,1);
  assert.equal(s.waypoint,pin);
  assert.equal(s.trip,null);
  console.log('All',rideStops.length,'curbs, a pickup, drop-off, payment and waypoint restore passed');
}
function wheel(){
  const {sim,s,run}=spawn();
  sim.action('KeyF');
  Object.assign(s.ped,{x:63,z:-76,y:.14,yaw:Math.PI*.5});
  run(.5);sim.action('KeyF');
  assert(s.ride);run(37);
  assert(sim.camera(1/60,1.78).pos[1]>39);
  run(41);assert.equal(s.ride,null);
  close(s.ped.x,63);close(s.ped.z,-76);
  sim.action('KeyF');run(1);sim.action('KeyF');
  assert(!s.ride);
  console.log('Wheel ride, summit, automatic return and early exit passed');
}
function stunts(){
  const {s,p,run}=spawn();
  // Isolate the plaza from passing traffic.
  s.roster.splice(1);
  Object.assign(p,{x:-40,z:241,y:.15,speed:12});
  run(4.72,'KeyW','KeyD','Space');run(2.9,'Space');
  assert(s.profile.bestChain>500&&s.profile.bestDrift>40);
  Object.assign(p,{x:-48,z:262,y:.15,speed:25,yaw:0,drift:0,steer:0,yawRate:0});
  run(2.3);run(2.94,'Space');
  assert(s.profile.bestJump>12);
  Object.assign(p,{x:-48,z:238,y:.15,yaw:Math.PI,speed:18});
  run(1.2);assert(p.y<.25&&!p.airborne,'The back of the ramp is a wall');
  console.log('Banking, controlled drift, takeoff, landing and ramp collision passed');
}
function traffic(seconds){
  const {sim,s}=spawn(),cars=s.roster.filter(c=>c.route);
  let passed=0,longest=0;
  const last=new Map();
  for(let i=0;i<seconds*90;i++){
    sim.step(dt);
    for(const c of cars){
      longest=Math.max(longest,c.blocked);
      const r=c.route,remaining=r.inlet.l-r.along;
      const line=13.25+2.302;
      if(r.signal&&remaining<line&&remaining+c.speed*dt>=line){
        assert.notEqual(api.signalState(r.signal,s.elapsed),0,'Ran a red light');
        passed++;
      }
    }
    // The higher-cost checks sample all pairs five times per second.
    if(i%18)continue;
    for(let j=0;j<cars.length;j++){
      const a=cars[j];
      assert(sim.physics.footprints(a.x,a.z,a.yaw,.93,a.y),'A car cut a corner');
      for(let k=0;k<j;k++){
        const b=cars[k];
        if(Math.abs(a.x-b.x)>5.6||Math.abs(a.z-b.z)>5.6)continue;
        assert(!carContact(a,b),'Traffic overlap at '+s.elapsed);
      }
      for(const w of s.crowd){
        const dx=w.x-a.x,dz=w.z-a.z;
        if(Math.abs(dx)>3||Math.abs(dz)>3)continue;
        const sn=Math.sin(a.yaw),cs=Math.cos(a.yaw);
        assert(Math.abs(dx*sn-dz*cs)>=2.34||Math.abs(dx*cs+dz*sn)>=1.12,
          'Pedestrian inside vehicle at '+s.elapsed);
      }
    }
    for(let j=0;j<s.crowd.length;j++){
      const w=s.crowd[j],p=last.get(w);
      // A trainer holds position at the bag. Keep the same person in
      // all vehicle and neighbour overlap checks below.
      if(w===sim.boxing.coach){
        assert(range2D(w,sim.boxing.bag)<2.4,'Coach left the unattended gym');
      }else if(!p||range2D(w,p)>1.8)last.set(w,{x:w.x,z:w.z,t:s.elapsed});
      else assert(s.elapsed-p.t<37,'Pedestrian unable to proceed');
      for(let k=0;k<j;k++){
        const other=s.crowd[k];
        if(Math.abs(other.x-w.x)>.5||Math.abs(other.z-w.z)>.5)continue;
        assert(range2D(w,other)>.4,'Overlapping pedestrians');
      }
    }
  }
  assert(passed>seconds&&longest<50,'Traffic jam');
  console.log(seconds+'s traffic simulation,',passed,'signal entries, longest wait',longest.toFixed(1)+'s');
}
function controls(){
  assert.deepEqual(api.analogAxes(.03,-.04),{x:0,y:-0});
  const pad={connected:true,mapping:'standard',axes:[1,-1,0,0],
    buttons:Array.from({length:16},(_,i)=>({pressed:i===3,value:i===7?.57:0}))};
  const drive=api.readController(pad,false),walk=api.readController(pad,true);
  assert(drive.pressed.has(3)&&drive.y===0&&drive.x>.7);
  close(drive.throttle,.57);
  assert(walk.y<-.7&&walk.throttle===0);
  pad.connected=false;assert.equal(api.readController(pad,false),null);
  const history=api.driverHistory({bestJump:NaN,drive:18,tips:-80,bad:15});
  assert.equal(history.drive,18);assert.equal(history.tips,0);
  assert.equal(history.bestJump,0);assert(!('bad' in history));
  const {sim,s,run}=spawn();
  for(let i=0;i<3;i++){
    sim.changeWeather(i);run(.15,'KeyW');
    assert.equal(s.weather,i);assert.equal(s.rain,+(i===2));
    for(let j=0;j<4;j++){
      sim.action('KeyC');
      const cam=sim.camera(1/60,1.78);
      assert(cam.pos.every(Number.isFinite));
      assert.equal(!!cam.cockpit,s.mode===3);
    }
  }
  console.log('Controller mapping, profile validation, weather and cameras passed');
}
function localRecords(){
  // Use the normal storage code with an in-memory stand-in, never a player's data.
  const profileCode=read('ui.js').split('function start(){')[0];
  const init=Function('localStorage','matchMedia',sources+'\n;'+profileCode+'\nreturn localDriver();');
  const load=storage=>init(storage,()=>({matches:false}));
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
  let d=load(storage);
  d.options.model='classic';d.options.metric=true;d.options.chase=1;d.store();
  d.profile.fares=4;d.storeLog();
  d=load(storage);
  assert.equal(d.options.model,'classic');assert(d.options.metric);
  assert.equal(d.profile.fares,4);
  assert.equal(d.options.chase,1);
  values.set('sunset-circuit.v9.log','incomplete');
  assert.equal(load(storage).profile.fares,0);
  // Read a legacy profile once. Writes in this version must leave v8 alone.
  values.clear();
  const legacy=JSON.stringify({fares:7}),prefs=JSON.stringify({model:'sport',metric:true});
  values.set('sunset-circuit.v8.log',legacy);values.set('sunset-circuit.v8.preferences',prefs);
  d=load(storage);assert.equal(d.profile.fares,7);assert.equal(d.options.chase,0);assert(d.options.metric);
  d.profile.fares++;d.storeLog();d.options.metric=false;d.store();
  assert.equal(values.get('sunset-circuit.v8.log'),legacy);
  assert.equal(values.get('sunset-circuit.v8.preferences'),prefs);
  d=load(storage);assert.equal(d.profile.fares,8);assert(!d.options.metric);
  const blocked=()=>{throw Error('Unavailable')};
  d=load({getItem:blocked,setItem:blocked});
  assert(!d.saved());d.store();d.storeLog();
  assert(!d.saved());
  console.log('Local save, reload, malformed data and session-only records passed');
}
localRecords();world();controls();walks();rides();stunts();wheel();
traffic(process.argv.includes('--long')?600:60);
