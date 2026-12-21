'use strict';
const garageModels=['sport','classic','sedan','suv'];
const carTitles={classic:'Cielo 72',sport:'Vela GT',boat:'Marlin 42',sedan:'Aero S',taxi:'City Cab',suv:'Ridge LX',police:'Patrol'};
const standardPaints=['#e72a15','#f3ecdb','#078c88','#953042','#2356ad','#e4a720','#151b25','#93acbf','#6c3ea4'];
const pearlPaints=['#098a79','#ab2c42','#3648aa'];
const paints=standardPaints.concat(pearlPaints);
const paintFinish=paint=>pearlPaints.indexOf(paint)+1;
const paintNames=['Vermilion','Porcelain','Laguna','Merlot','Cobalt','Saffron','Obsidian','Titanium','Iris','Sea Glass','Fire Opal','Northern Lights'];
const HOME={x:5.9,z:61.64,yaw:0};
const weatherNames=['After rain','Clear','Showers'];
const timeNames=['Morning','Midday','Golden hour','Blue hour','Night'];
const timePresets=[7.29,12.15,17.61,18.537,22.16];
const periodOf=hour=>hour<5.8||hour>=18.94?4:hour<10?0:hour<16?1:hour<18.17?2:3;
const inBay=(x,z)=>x>-960&&x<310&&abs(z)<590;
function game(city,sound,notify,profile=driverHistory()){
  const stunts=stuntMeter(profile,sound);
  const random=rng(987),{objects}=city,roster=[],crowd=[],pursuit=[],cache=new Map();
  const network=makeRoadNetwork(),physics=createCollisionWorld(city);
  const navigation=createNavigation(network,city,physics,roster);
  const traffic=trafficSystem(network,roster,crowd,random);
  const fx=roadEffects(),wake=wakeTrail(),wheel=wheelRide(objects);
  const boats=city.boats.map(o=>({
    kind:'boat',x:o.x,z:o.z,y:o.y,yaw:PI-o.a,speed:0,steer:0,drift:0,body:o,home:[o.x,o.z,PI-o.a]
  }));
  const state={
    profile,skill:stunts.meter,trip:null,receipt:null,departure:null,boats,hour:timePresets[2],wet:.57,rain:0,weather:0,elapsed:0,vehicle:null,ped:null,roster,crowd,pursuit,
    mode:0,parked:null,heat:0,heatTime:0,pinned:0,station:0,enabled:true,camera:{},waypoint:null,route:null,dayCycle:true,
    looking:0,offset:0,tilt:0,started:false,shake:0,horn:0,odometer:0,reduceMotion:false,worldTime:0,
    analog:{throttle:0,brake:0,x:0,y:0},race:null,ride:null,showGhost:true
  };
  const dispatch=rideDispatch(state,network,sound,notify,setWaypoint);
  let follow=-.27,camHeight=1.899,arm=6.23,impact=0,seatCooldown=0,routeTimer=0,wasJump=false;
  let cameraTarget=null,changeSeat=null,returnTo=null;
  const poseBuffers=[],closePoses=new Map();
  // Near poses are sampled into reusable buffers. Bound the CPU keyframe cache
  // while keeping shared crowd meshes on the GPU for distant pedestrians.
  function closePose(name,make){
    if(closePoses.has(name))return closePoses.get(name);
    const g=new Geometry();
    make(g);g.raw=g.data.slice();
    if(closePoses.size>=118)closePoses.delete(closePoses.keys().next().value);
    closePoses.set(name,g);return g;
  }
  const key=new Set(),down=(...codes)=>codes.some(k=>key.has(k)),dist=range2D;
  function controls(){
    const pad=state.analog;
    const gas=max(+down('KeyW','ArrowUp'),pad.throttle,-pad.y);
    const brake=max(+down('KeyS','ArrowDown'),pad.brake,pad.y);
    const h=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    return {gas,brake,steer:h||pad.x,handbrake:down('Space'),fast:down('ShiftLeft','ShiftRight')};
  }
  function getG(name,fn){
    if(!cache.has(name)){let g=new Geometry();fn(g);cache.set(name,g)}
    return cache.get(name);
  }
  function auto(kind,color,x,z,yaw,route=null){
    const shape=getG(kind+color,g=>makeCar(g,kind,color)),body=baseObject(shape,x,z,-yaw,ground(x,z),3,192);
    const shadow=baseObject(getG('carShadow',g=>g.plane(0,0,3.63,7.42,0,'_#0a0811')),x,z,-yaw,.006,3,85);
    shadow.flat=shadow.decal=true;shadow.alpha=.91;
    const car={kind,color,x,z,yaw,y:ground(x,z),body,shadow,speed:0,steer:0,drift:0,vy:0,
      route,top:chassis[kind].top,blocked:0,gear:0,rpm:876,spin:0,slip:0,roll:0,pitch:0};
    body.car=car;body.motion=new Float32Array(4);body.vehicle=new Float32Array([0,1,0,0]);
    if(kind==='police')car.bar=baseObject(getG('bar0',g=>bar(g,0)),x,z,0,0,3,175);
    return car;
  }
  function bar(g,j){
    for(let s of [-1,1])g.box(s*.322,1.695,.136,.553,.128,.246,(s>0)===!!j?(s>0?'!#ff1933':'!#47adff'):(s>0?'#851e30':'#13299d'));
  }
  function player(){return state.vehicle||state.ped}
  // Record the final simulation interval only. Interpolate a separate view
  // of the poses so rendering between ticks never changes collision state.
  const poses=new WeakMap();
  let epoch=0,prevFollow=follow,prevTime=-1,glance=0;
  function snapshot(){
    epoch++;prevFollow=follow;prevTime=state.elapsed;
    const p=player();
    function sample(item){
      let t=poses.get(item);
      if(!t){
        t={view:Object.create(item)};poses.set(item,t);
      }
      t.x=item.x;t.z=item.z;t.y=item.y;t.yaw=item.yaw;
      t.spin=item.spin;t.motion=item.motion;t.phase=item.phase;t.epoch=epoch;
    }
    sample(p);
    for(let c of boats)if(c!==p)sample(c);
    if(!state.race){
      for(let c of roster)if(c!==p&&c.route&&dist(p,c)<201)sample(c);
      for(let c of pursuit)sample(c);
      for(let w of crowd)if(dist(p,w)<93)sample(w);
    }
  }
  function pose(item,k){
    if(k>=1||prevTime<0)return item;
    const a=poses.get(item);
    if(!a||a.epoch!==epoch||abs(a.x-item.x)+abs(a.z-item.z)>3)return item;
    const v=a.view;
    v.x=mix(a.x,item.x,k);v.z=mix(a.z,item.z,k);
    v.yaw=a.yaw+nearAngle(a.yaw,item.yaw)*k;
    if(a.y!==undefined)v.y=mix(a.y,item.y,k);
    if(a.spin!==undefined)v.spin=a.spin+nearAngle(a.spin,item.spin)*k;
    if(a.phase!==undefined)v.phase=a.phase+nearAngle(a.phase,item.phase)*k;
    if(a.motion!==undefined)v.motion=mix(a.motion,item.motion,k);
    return v;
  }
  function renderTime(k){
    return prevTime<0?state.elapsed:mix(prevTime,state.elapsed,k);
  }
  function repaint(color){
    const car=state.vehicle;
    if(!car||!paints.includes(color)||!garageModels.includes(car.kind))return false;
    car.color=color;car.body.g=getG(car.kind+color,g=>makeCar(g,car.kind,color));
    return true;
  }
  function changeModel(kind){
    const car=state.vehicle;
    if(!car||state.trip||state.race||!garageModels.includes(car.kind)||!garageModels.includes(kind))return false;
    if(car.kind===kind)return true;
    if(state.heat||car.airborne||abs(car.speed)>.31||changeSeat)return false;
    if(!physics.footprints(car.x,car.z,car.yaw,chassis[kind].width*.946,car.y))return false;
    const pose={...car,kind};
    if(roster.some(other=>other!==car&&carContact(pose,other)))return false;
    car.kind=kind;car.top=chassis[kind].top;
    return repaint(car.color);
  }
  function park(kind,paint,x,z,yaw){
    if(roster.every(c=>hypot(x-c.x,z-c.z)>6))roster.push(auto(kind,paint,x,z,yaw));
  }
  state.vehicle=auto('sport',paints[0],HOME.x,HOME.z,HOME.yaw);roster.push(state.vehicle);
  park('sedan',paints[1],-6.85,41,PI);park('sport',paints[2],-6.88,18.6,PI);
  park('classic',paints[1],-6.79,-54.28,PI);
  park('suv',paints[6],-6.8,-25,PI);park('taxi','#ffd136',-6.7,74,PI);
  for(let x of roadsX)for(let z=-244;z<=270;z+=96)if(x!==0||abs(z)>105){
    park(['sedan','suv','sport','taxi'][floor(random()*4)],standardPaints[floor(random()*standardPaints.length)],x===0?-6.91:x+6.91,z,x===0?PI:0);
  }
  // Car placement is seeded so that cold starts and tests agree.
  for(let i=0;i<79;i++){
    const {x,z,yaw,route}=traffic.spawn(i);
    if(roster.some(c=>hypot(c.x-x,c.z-z)<8.1))continue;
    const c=auto(i%16===11?'classic':['sedan','taxi','suv','sport','sedan'][i%5],paints[(i+1)%9],x,z,yaw,route);
    c.speed=route.v*.625;roster.push(c);
  }
  for(let i=0;i<146;i++){
    let x=i<31?i%2?-12.87:14.39:roadsX[floor(random()*8)]+(random()>.5?-12.96:12.92);
    let z=(random()-.5)*(x<-500?510:714);
    if(i===0)z=47;if(i===1)z=54;
    const open=()=>physics.clear(x,z,.39)&&!crowd.some(w=>abs(w.x-x)<.75&&abs(w.z-z)<.923);
    for(let j=0;j<18&&!open();j++)z+=.941;
    if(!physics.clear(x,z,.31))continue;
    const dir=i%3?1:-1;
    crowd.push({x,z,base:x,seed:1+i%16,motion:random()*TAU,dir,pace:.91+random()*.72,
      limit:x<-500?275:372,yaw:dir===1?PI:0,moving:true});
  }
  const walkers=pedestrianSystem(crowd,roster,physics);
  function bump(force,other,landed=false){
    if(!landed&&!state.race){stunts.crash(force);dispatch.impact(force)}
    if(impact>0||force<1.91)return;
    const p=player();
    impact=landed?.22:.36;
    state.shake=clamp(force/25);
    sound.impact?.(clamp(force/24));
    if(force>4&&p.kind&&p.kind!=='boat')fx.hit(p,force,landed);
    if(other&&force>8.7&&other.kind!=='police')heat(1);
  }
  function heat(amount){
    const prev=state.heat;
    state.heat=min(5,prev+amount);
    state.heatTime=16+state.heat*3;
    if(prev!==state.heat)notify(state.heat===1?'Police alerted':'Pursuit intensified');
  }
  function collide(c){
    for(let other of [...roster,...pursuit]){
      if(other===c)continue;
      const hit=carContact(c,other);
      if(!hit)continue;
      const {nx,nz,depth,approach}=hit;
      let x=c.x+nx*(depth+.018),z=c.z+nz*(depth+.018);
      if(physics.footprints(x,z,c.yaw,chassis[c.kind].width*.947,c.y)){
        c.x=x;c.z=z;
      }
      if(approach<=0)continue;
      let mass=chassis[other.kind].mass/chassis[c.kind].mass;
      const normal=sin(c.yaw)*nx-cos(c.yaw)*nz;
      const restitution=other.route?.76:1.18;
      c.speed+=approach*normal*restitution*clamp(mass,.88,1.11);
      c.speed=clamp(c.speed,-12,c.top);
      c.drift*=.27;c.yawRate*=.4;c.suspension=min(.063,approach*.0021);
      if(other.route){other.speed*=.34;other.braking=true}
      bump(approach,other);
    }
  }
  function closest(){
    if(state.vehicle)return null;
    let best=null,nearest=Infinity;
    for(let car of roster.concat(boats)){
      let d=dist(car,state.ped);
      if(d<(car.kind==='boat'?8.64:4.5)&&abs(car.speed)<4.5&&d<nearest){
        nearest=d;best=car;
      }
    }
    return best;
  }
  function settle(c){
    Object.assign(c,{speed:0,steer:0,slip:0,drift:0,pitch:0,roll:0,braking:false,yawRate:0,gear:0,
      shiftTime:0,vy:0,airborne:false,suspension:0,rpm:876});
  }
  function align(yaw){
    prevTime=-1;glance=0;wake.clear();stunts.reset();
    state.mode=0;state.offset=0;state.tilt=0;state.looking=0;follow=yaw;
    state.shake=0;seatCooldown=.28;routeTimer=0;
  }
  function rideAvailable(){
    return !!(!state.heat&&state.ped&&!state.ride&&wheel.near(state.ped)&&!closest());
  }
  function dismount(){
    state.ride=null;cameraTarget=null;
    align(state.ped.yaw);notify('Back on Sundial Pier');
  }
  function enter(){
    if(seatCooldown>0||dispatch.transferring())return;
    if(state.race){notify('Finish or leave the run first');return}
    if(state.ride){dismount();return}
    if(rideAvailable()){
      const p=state.ped;
      state.ride=wheel.board(state.elapsed);
      p.pace=p.speed=p.vy=0;changeSeat=null;
      align(p.yaw);sound.cue?.('arrive');
      notify('Sundial Wheel  ·  Drag to look around');
      return;
    }
    let car=state.vehicle;
    if(car){
      if(abs(car.speed)>4||car.airborne){notify('Slow down to exit');return}
      const yacht=car.kind==='boat';
      for(let side of [-1,1,2,0]){
        const ang=side*PI/2;
        const w=abs(side)===1?(yacht?4.58:1.817):(yacht?8.11:3.29);
        const x=car.x+sin(car.yaw+ang)*w,z=car.z-cos(car.yaw+ang)*w;
        if(!inBay(x,z)||!physics.clear(x,z,.371,.1,yacht))continue;
        if(roster.some(c=>c!==car&&hypot(x-c.x,z-c.z)<2.44))continue;
        if(boats.some(b=>b!==car&&overlapsHull(b,x,z,.43)))continue;
        if(underPier(x,z))continue;
        const swim=!land(x,z);
        if(state.trip)dispatch.cancel();
        settle(car);
        // Keep the precise exit point. A GPS pin in the centre of a
        // parked car would produce a walking route through the bodywork.
        if(!yacht)state.parked={x,z,name:carTitles[car.kind],kind:car.kind,marine:false,vehicle:car};
        if(!yacht&&abs(side)===1&&!state.reduceMotion)
          changeSeat={car,x,z,side,t:0,entering:false,from:state.camera};
        state.vehicle=null;
        state.ped={x,z,y:swim?-1.79:physics.elevation(x,z),yaw:car.yaw,speed:0,vy:0,phase:0,pace:0,swim};
        align(car.yaw);
        if(!yacht)sound.door?.();
        else if(swim)notify('Swimming · Hold Shift for speed');
        return;
      }
      notify('Find space to exit');return;
    }
    car=closest();
    if(!car){notify(state.ped.swim?'Swim closer to a boat':'Move closer to a stopped car');return}
    if(car.route){heat(1);traffic.unlock(car)}
    if(car.kind!=='boat'&&!state.reduceMotion){
      const {x,z}=state.ped;
      const side=Math.sign((x-car.x)*cos(car.yaw)+(z-car.z)*sin(car.yaw))||-1;
      changeSeat={car,x,z,side,t:0,entering:true,from:state.camera};
    }
    car.route=null;settle(car);state.vehicle=car;state.ped=null;
    if(state.parked?.vehicle===car){
      if(state.waypoint===state.parked||state.waypoint?.landGoal===state.parked)setWaypoint(null);
      state.parked=null;
    }
    align(car.yaw);
    if(car.kind!=='boat')sound.door?.();
    notify(carTitles[car.kind]);
  }
  function startRun(id,previous=null){
    const course=runCatalog.find(c=>c.id===id);
    if(!course||state.trip||!state.vehicle||state.vehicle.kind==='boat'||state.heat)return false;
    const p=player();
    // A closed road time trial is temporary. Keep the parked car, the GPS
    // pin, the street clock and the rest of the traffic where the player left.
    state.receipt=state.departure=null;
    if(!state.race)returnTo={x:p.x,y:p.y,z:p.z,yaw:p.yaw,hour:state.hour,elapsed:state.elapsed,
      mode:state.mode,waypoint:state.waypoint,offset:state.offset,tilt:state.tilt,follow};
    state.started=true;state.race=makeRun(course,previous);state.race.kind=p.kind;
    state.waypoint=null;
    gridPosition();sound.cue?.('count');
    return true;
  }
  function gridPosition(){
    const run=state.race,p=player();
    settle(p);
    Object.assign(p,gatePosition(run));p.y=ground(p.x,p.z);
    changeSeat=cameraTarget=null;fx.clear();align(p.yaw);arm=6.23;
    run.wrongWay=run.missed=false;
    state.route=runDirections(run,p,navigation);
  }
  function endRun(){
    if(!state.race)return false;
    const p=player(),saved=returnTo;
    state.race=returnTo=null;
    settle(p);
    Object.assign(p,{x:saved.x,y:saved.y,z:saved.z,yaw:saved.yaw});
    fx.clear();align(saved.yaw);cameraTarget=null;arm=6.23;
    state.mode=saved.mode;state.hour=saved.hour;state.elapsed=saved.elapsed;
    state.tilt=saved.tilt;state.offset=saved.offset;follow=saved.follow;
    setWaypoint(saved.waypoint);notify('Free roam');
    return true;
  }
  function advanceRun(dt,p,control){
    const run=state.race;
    if(run.done)return;
    if(run.countdown>0){
      const was=Math.ceil(run.countdown);
      run.countdown=max(0,run.countdown-dt);
      if(run.countdown<1e-6)run.countdown=0;
      if(was!==Math.ceil(run.countdown))sound.cue?.(run.countdown?'count':'go');
      p.rpm=approach(p.rpm,876+control.gas*3230,7,dt);
      p.braking=true;
      return;
    }
    const before={x:p.x,z:p.z},index=run.index;
    driveVehicle(p,control,dt,context);
    drivetrain(p,dt);
    timeRun(run,before,p,dt,sound);
    routeTimer-=dt;
    if(routeTimer<=0||index!==run.index){
      state.route=runDirections(run,p,navigation);
      routeTimer=.06;
    }
  }
  function reset(caught=false){
    const run=state.race;
    if(run){
      if(run.done||run.countdown>0)return;
      run.time+=3;run.penalty+=3;run.penaltyFlash=2;run.flash=0;
      gridPosition();sound.cue?.('count');return;
    }
    if(state.trip)dispatch.cancel('');
    const p=player();state.ride=null;changeSeat=null;wasJump=false;
    if(p.kind==='boat'&&!caught){
      [p.x,p.z,p.yaw]=p.home;p.y=-.42;settle(p);align(p.yaw);seatCooldown=0;
      Object.assign(p.body,{x:p.x,z:p.z,a:PI-p.yaw,y:p.y});notify('Back at the mooring');return;
    }
    if(caught){
      pursuit.length=0;state.heat=state.heatTime=state.pinned=0;
    }
    const q=network.project(caught?HOME:p);
    const pos={x:q.x,z:q.z};
    const nearest=network.edges.flatMap(e=>{
      const yaw=atan2(e.dx,-e.dz);
      const sign=cos(yaw-p.yaw)>=0?1:-1;
      return [22,42,66].flatMap(t=>[2.18,5.89].map(offset=>({
        x:e.a.x+e.dx*t-e.dz*sign*offset,z:e.a.z+e.dz*t+e.dx*sign*offset,
        yaw:sign===1?yaw:yaw+PI
      })));
    }).sort((a,b)=>dist(a,pos)-dist(b,pos));
    const spot=nearest.find(o=>physics.footprints(o.x,o.z,o.yaw,1.02,.05)&&
      roster.every(c=>c===p||dist(c,o)>6.7))||HOME;
    settle(p);
    Object.assign(p,{x:spot.x,z:spot.z,y:ground(spot.x,spot.z),yaw:spot.yaw,pace:0,swim:false});
    align(p.yaw);seatCooldown=0;fx.clear();cameraTarget=null;
    notify(caught?'Caught · Back on Ocean Drive':'Back on the road');
  }
  // Tapered footprint of the Marlin. Walkers cannot swim through the hull
  // and bow/stern strikes register even when two vessels meet end on.
  function overlapsHull(b,x,z,r){
    const dx=x-b.x,dz=z-b.z;
    if(abs(dx)>8+r||abs(dz)>8+r)return false;
    const u=dx*sin(b.yaw)-dz*cos(b.yaw);
    const v=abs(dx*cos(b.yaw)+dz*sin(b.yaw));
    const w=2.26-.443*max(0,u-2.75)-.148*max(0,-u-4.12);
    return hypot(max(0,abs(u)-7.45),max(0,v-max(.26,w)))<=r;
  }
  const hull=[[-5.94,1.951],[-3.04,2.21],[0,2.28],[2.97,1.94],[5.41,1.37],[6.84,.67]];
  function sail(p,dt,control){
    const {gas,brake,steer,handbrake}=control;
    const throttle=gas-brake;
    p.speed=clamp(p.speed+throttle*(p.speed*throttle<0?14:8.4)*dt,-10,34);
    p.speed=Math.sign(p.speed)*max(0,abs(p.speed)-dt*(handbrake?16.91:.55+.065*abs(p.speed)));
    p.steer=approach(p.steer,steer,4.27,dt);
    const yaw=p.yaw+p.steer*dt*(p.speed<0?-1:1)*(1.21-abs(p.speed)*.016)*clamp(abs(p.speed)*.4);
    const x=p.x+sin(yaw)*p.speed*dt,z=p.z-cos(yaw)*p.speed*dt;
    const afloat=hull.every(([l,r])=>{
      const u=x+l*sin(yaw),v=z-l*cos(yaw);
      return inWater(u,v,r)&&boats.every(b=>b===p||!overlapsHull(b,u,v,r));
    });
    if(!afloat){
      if(abs(p.speed)>5)bump(abs(p.speed)*.63,null);
      p.speed*=-.253;
    }else{
      p.x=x;p.z=z;p.yaw=yaw;
    }
    p.roll=approach(p.roll,p.steer*clamp(p.speed/117,-.11,.16),3,dt);
    p.pitch=approach(p.pitch,clamp(-p.speed*.0024,-.076,0),2,dt);
  }
  const underPier=(x,z)=>!land(x,z)&&x>60.63&&x<99.37&&abs(z+76)<19.81;
  function walk(p,dt,control){
    const {gas,brake,steer,fast,handbrake}=control;
    let forward=gas-brake;
    const total=hypot(steer,forward),active=total>.08;
    p.pace=active?fast?2:1:0;
    const stride=(fast?6.78:2.78)*clamp(total)*(p.swim?.688:1.);
    p.speed=approach(p.speed,stride,active?14:23,dt);
    if(p.speed<.038)p.speed=0;
    if(active){
      const dir=follow+state.offset+atan2(steer,forward);
      p.yaw=smoothTurn(p.yaw,dir,16.44,dt);
      const oldX=p.x,oldZ=p.z,dx=sin(dir)*dt*p.speed,dz=-cos(dir)*dt*p.speed;
      if(!land(p.x+dx,p.z+dz,.354)){
        if(inBay(p.x+dx,p.z+dz)&&physics.clear(p.x+dx,p.z+dz,.31,p.y,true)){p.x+=dx;p.z+=dz}
      }else physics.translate(p,dx,dz,.344);
      for(let c of roster.concat(pursuit)){
        let x=p.x-c.x,z=p.z-c.z;
        if(abs(x*cos(c.yaw)+z*sin(c.yaw))<1.275&&abs(x*sin(c.yaw)-z*cos(c.yaw))<2.589&&p.y<c.y+1.22){
          p.x=oldX;p.z=oldZ;
        }
      }
      if(underPier(p.x,p.z)||boats.some(b=>overlapsHull(b,p.x,p.z,.312))){
        p.x=oldX;p.z=oldZ;
      }
      const moved=hypot(p.x-oldX,p.z-oldZ);
      p.phase=(p.phase+moved*(p.swim?2.86:fast?2.89:4.23))%TAU;
      if(moved<.0001)p.pace=p.speed=0;
    }
    let water=!land(p.x,p.z);
    if(water&&!p.swim){notify('Swim close to a boat to board');sound.step?.('swim',true)}
    p.swim=water;
    if(water){
      wasJump=handbrake;
      // Wade down the exposed shelf before switching to a front crawl.
      const depth=abs(p.z)<419&&abs(p.z+76)>7.1?clamp((p.x-49)/2.967):1;
      p.wading=p.x>49&&depth<.787;
      const y=-1.783+.039*sin(state.elapsed*3.6)+swell(p.x,p.z,state.elapsed);
      p.y=p.x>49?mix(-.06,y,depth):y;
      p.vy=0;return;
    }
    p.wading=false;
    const y=physics.elevation(p.x,p.z);
    if(handbrake&&!wasJump&&p.y<=y+.045)p.vy=5.72;
    wasJump=handbrake;
    p.vy-=15.45*dt;p.y=max(y,p.y+p.vy*dt);if(p.y===y)p.vy=0;
  }


  function planPursuit(c,p){
    const to=network.project(p);
    const path=network.path(c,p);
    const far=path.find(v=>dist(c,v)>7.36);
    const straight=directPath(c,p,1.061);
    c.aim=straight&&dist(c,p)<61?p:far||to;
    c.aimTime=.29+random()*.115;
  }
  function directPath(a,b,r){
    const n=dist(a,b)/2.11;
    for(let j=1;j<n;j++){
      if(!physics.clear(mix(a.x,b.x,j/n),mix(a.z,b.z,j/n),r,.1))return false;
    }
    return true;
  }
  function police(dt){
    if(!state.heat)return;
    const p=player();
    let nearest=Infinity,seen=false;
    if(pursuit.length<min(4,state.heat)){
      // Spawn on a legal edge, preferentially behind the camera.
      const angle=state.camera.yaw??p.yaw;
      let candidate,score=-Infinity;
      for(let edge of network.edges){
        const pos={x:edge.a.x+edge.dx*edge.length*.5,z:edge.a.z+edge.dz*edge.length*.5};
        const d=dist(pos,p);
        if(d<31||d>179||roster.some(c=>dist(c,pos)<7)||pursuit.some(c=>dist(c,pos)<23))continue;
        const merit=-d+61*cos(headingTo(pos,p)-angle);
        if(merit>score){candidate=pos;score=merit}
      }
      if(candidate){
        const c=auto('police','#172544',candidate.x,candidate.z,headingTo(candidate,p));
        c.speed=8.43;c.aimTime=0;c.immobile=0;pursuit.push(c);
      }
    }
    for(let c of pursuit){
      const l=dist(c,p);
      nearest=min(l,nearest);
      if(l<47&&directPath(c,p,.208))seen=true;
      c.aimTime-=dt;
      if(c.aimTime<=0||dist(c,c.aim)<4.6)planPursuit(c,p);
      let desired=headingTo(c,c.aim),difference=nearAngle(c.yaw,desired);
      if(c.immobile>.47){
        c.backup=.84;c.immobile=0;c.aimTime=0;
      }
      const reverse=c.backup>0;
      if(reverse)c.backup-=dt;
      c.steer=clamp(difference*1.93,-1,1);
      c.yaw+=clamp(difference,-dt*2.64,dt*2.64);
      const limit=min(l<18?max(0,(l-3.42)*1.6):32+state.heat*3.07,
        8+max(0,dist(c,c.aim)-5)*1.06,45/(1+abs(difference)*2.8));
      const target=reverse?-5.4:limit;
      c.braking=target<c.speed;
      c.speed=approach(c.speed,target,target<c.speed?5.16:1.89,dt);
      const dx=sin(c.yaw)*dt*c.speed,dz=-cos(c.yaw)*dt*c.speed;
      if(l>3.46||reverse){
        const oldX=c.x,oldZ=c.z;
        let amount=physics.translate(c,dx,dz,.884,c.yaw,true);
        for(const o of [...roster,...pursuit]){
          if(o===c||o===p||abs(o.x-c.x)>5.32||abs(o.z-c.z)>5.32)continue;
          if(carContact(c,o)){
            c.x=oldX;c.z=oldZ;amount=0;
            c.yaw+=.74*dt;
            break;
          }
        }
        if(amount<.5)c.speed*=.41;
        c.immobile=amount<.25&&!reverse?c.immobile+dt:0;
      }else c.speed=0;
      c.y=ground(c.x,c.z);drivetrain(c,dt);
    }
    const atSea=p.swim||p.kind==='boat';
    state.pinned=!atSea&&seen&&nearest<5.41&&abs(p.speed)<2.6?state.pinned+dt:max(0,state.pinned-1.6*dt);
    if(state.pinned>4.5){reset(true);return}
    state.seen=seen&&!atSea;
    state.heatTime-=dt*(state.seen?(nearest<12?.083:.541):1.55);
    if(state.heatTime<=0){
      state.heat=state.pinned=state.heatTime=0;
      pursuit.length=0;notify('Pursuit evaded');
    }
  }
  function setWaypoint(point){
    state.waypoint=point||null;routeTimer=0;
    state.route=navigation.describe(player(),point);
  }
  function navigate(x,z,site){
    if(state.race||state.trip)return false;
    const dest=navigation.destination(x,z,site,player());
    if(!dest){notify('The low bridges block this route');return false}
    setWaypoint(dest);return true;
  }
  function parkedTarget(){
    const goal=state.parked,p=player();
    if(!goal||state.race||state.trip)return null;
    if(!p.swim&&p.kind!=='boat')return goal;
    const water=navigation.sea;
    const landing=water.shoreline(goal).find(q=>water.path(p,q));
    if(!landing)return null;
    const d=dist(landing,goal);
    const step=6.3;
    // Pick the first walkable point inland. When a pier intervenes the
    // shoreline can be oblique to the car, so try either side as well.
    let shore=null;
    for(let angle of [0,.48,-.48,.91,-.91,1.26,-1.26,1.57,-1.57,PI]){
      const dir=headingTo(landing,goal)+angle;
      const x=landing.x+sin(dir)*step,z=landing.z-cos(dir)*step;
      if(physics.clear(x,z,.36,.09)){shore={x,z,yaw:dir};break}
    }
    const onward=shore?navigation.describe(shore,goal):null;
    const leg=onward?[landing,...onward.path]:[landing,goal];
    return {...landing,marine:true,name:goal.name,landGoal:goal,leg,walk:onward?onward.meters+step:d};
  }
  function updateRoute(p,dt){
    routeTimer-=dt;
    if(!state.waypoint){state.route=null;return}
    const marine=!!(p.kind==='boat'||p.swim);
    if(marine!==state.waypoint.marine){
      const target=state.waypoint;
      const next=target.landGoal||(target===state.parked?parkedTarget():navigation.destination(target.x,target.z,null,p));
      if(!next){setWaypoint(null);notify('No water route through this bridge');return}
      setWaypoint(next===state.parked?next:{...next,name:target.name});
    }
    if(!state.trip&&!state.waypoint.landGoal&&dist(p,state.waypoint)<(p.kind==='boat'?11:p.kind?7.29:3.1)){
      setWaypoint(null);sound.cue?.('arrive');notify('Destination reached');return;
    }
    if(routeTimer<=0){
      state.route=navigation.describe(p,state.waypoint);
      if(state.waypoint.landGoal&&dist(p,state.waypoint)<14&&state.route){
        state.route.street=p.swim?'Swim ashore':'Leave the boat';
        state.route.turn='walk';
      }
      routeTimer=.125;
    }
  }
  const context={collision:physics,wet:state.wet,impact:bump};
  function step(dt){
    if(dt<=0||state.race?.done)return;
    if(changeSeat){
      changeSeat.t+=dt/.39;
      if(changeSeat.t>=1||abs(changeSeat.car.speed)>3.6)changeSeat=null;
    }
    state.elapsed+=dt;impact-=dt;seatCooldown-=dt;state.looking-=dt;state.horn-=dt;
    state.shake*=Math.exp(-8.81*dt);
    if(state.started&&state.dayCycle&&!state.race)state.hour=(state.hour+dt/62)%24;
    const p=player(),control=controls();
    context.wet=state.wet;
    // The brake holds a parked car inside the pickup zone. A short tap of
    // the throttle or leaving the stop returns to normal reversing.
    if(state.trip?.inZone&&p.speed>=0&&p.speed<.17&&control.brake>0){
      control.brake=0;control.handbrake=true;
    }
    if(state.ride){
      state.offset+=control.steer*dt*1.47;
      state.tilt=clamp(state.tilt+(control.brake-control.gas)*dt*.71,-.654,.32);
      if(state.elapsed>=state.ride.end)dismount();
    }else if(state.race)advanceRun(dt,p,control);
    else if(p.kind==='boat')sail(p,dt,control);
    else if(dispatch.transferring()){p.speed=0;p.braking=true}
    else if(state.vehicle){driveVehicle(p,control,dt,context);collide(p)}
    else walk(p,dt,control);
    if(!state.race)for(let c of roster){
      if(c.route)traffic.update(c,dt,state.elapsed,state.ped,pursuit);
      if(c.route||c===p)drivetrain(c,dt);
    }
    for(let b of boats){
      const phase=state.elapsed*1.586+b.x*.034+b.z*.093;
      b.y=-.422+(.048+state.rain*.057)*sin(phase)+swell(b.x,b.z,state.elapsed);
      const motion=b.body.motion??=new Float32Array(4);
      motion[2]=(b.pitch||0)+.012*sin(phase+.37);
      motion[3]=(b.roll||0)+.019*sin(phase*.82);
      Object.assign(b.body,{x:b.x,z:b.z,a:PI-b.yaw,y:b.y});
    }
    if(!state.race){
      walkers(p,dt,state.elapsed,state.horn);
      police(dt);dispatch.step(p,dt);updateRoute(p,dt);
    }
    const meters=abs(p.speed)*dt;
    if(!state.race&&!state.ride){
      profile[p.kind==='boat'?'sail':p.kind?'drive':'walk']+=meters;
      stunts.step(!state.trip&&p.kind&&p.kind!=='boat'?p:null,dt);
    }
    state.odometer+=meters;
    fx.step(dt,p,state,sound);wake.record(p,dt);
    const peek=state.vehicle?(+down('KeyE')-down('KeyQ'))*1.24:0;
    glance=state.reduceMotion?peek:approach(glance,peek,12.4,dt);
    if(down('KeyQ')&&!state.vehicle)state.offset-=2.11*dt;
    if(down('KeyE')&&!state.vehicle)state.offset+=2.11*dt;
    if(state.ride&&!state.ride.view)state.offset=clamp(state.offset,-1.143,1.143);
    if(state.vehicle&&state.looking<0&&abs(p.speed)>.45){
      const guided=p.yaw-p.drift*.52;
      follow=smoothTurn(follow,guided,6.45,dt);
      state.offset=smoothTurn(state.offset,0,4.68,dt);
      state.tilt=approach(state.tilt,0,3.88,dt);
    }
  }

  // Test moving obstructions separately from the fixed street grid. A camera
  // at the swimmer's shoulder must stay on their side of a hull, including
  // the narrow stern. Keep the return smooth after clearing the obstacle.
  function mobileCameraLimit(x,y,z,dx,dy,dz,len){
    let limit=len;
    const nearBoat=(q,u,v)=>overlapsHull(q,u,v,.19);
    const nearCar=(q,u,v)=>{
      const a=u-q.x,b=v-q.z;
      return abs(a*cos(q.yaw)+b*sin(q.yaw))<chassis[q.kind].width+.076&&
        abs(a*sin(q.yaw)-b*cos(q.yaw))<2.422;
    };
    function clip(q,radius,roof,test){
      if(abs(q.x-x)>limit+radius||abs(q.z-z)>limit+radius)return;
      for(let d=.096;d<limit;d+=.137){
        if(y+dy*d>roof)continue;
        if(test(q,x+dx*d,z+dz*d)){
          limit=max(.071,d-.171);break;
        }
      }
    }
    for(let b of boats)clip(b,8.41,b.y+4.47,nearBoat);
    for(let v of roster)clip(v,2.9,v.y+(v.kind==='suv'?2.031:1.68),nearCar);
    for(let v of pursuit)clip(v,2.9,v.y+1.82,nearCar);
    return limit;
  }

  function camera(dt,aspect,photo=null,k=1){
    if(state.ride){
      state.camera=wheel.camera(state.ride,renderTime(k),state.offset,state.tilt,aspect,photo,down('KeyV'));
      return state.camera;
    }
    const oldArm=arm,oldHeight=camHeight,oldTarget=cameraTarget;
    const p=pose(player(),k),car=state.vehicle,far=state.mode===1;
    const cabin=!photo&&state.mode===3&&car&&p.kind!=='boat';
    const hood=!photo&&(state.mode===2||cabin);
    const behind=down('KeyV')?PI:0;
    const tilt=photo?photo.tilt:state.tilt;
    const travel=prevTime<0?follow:prevFollow+nearAngle(prevFollow,follow)*k;
    const yaw=photo?photo.yaw:(car&&hood?p.yaw:travel)+state.offset+behind+(behind?0:glance);
    const zoom=clamp((1.48-aspect)*.65,0,.98);
    const boat=p.kind==='boat',speed=abs(p.speed),motion=state.reduceMotion?0:1;
    let distance=car?(far?9.64:6.23)+zoom*3.89:far?5.91:3.65+zoom*.61;
    let height=car?(far?3.72:1.93+zoom*.54):far?2.51:1.965;
    let aim=car?(far?-.194:-.083):far?-.182:-.135;
    let center=car?1.04:1.39;
    let offset=car?0:.451;
    if(boat){center=2.24;distance=(far?24.1:16.17)+zoom*5.44;height=far?9:6.52;aim=far?-.223:-.183}
    if(p.swim){offset=0;center=1.806;height=far?4.58:3.12;aim=-.263}
    if(hood){
      distance=boat?-.29:cabin?.19:car?-.33:0;
      offset=0;height=boat?4.71:car?cabinHeight(p.kind)+(cabin?0:.216):p.swim?2.18:1.714;
      aim=boat?-.202:cabin?-.146:-.067;
    }
    if(photo){
      distance=photo.distance;offset=0;aim=0;height=center+photo.height;
    }else if(!hood&&car){
      distance+=motion*clamp(speed/62)*.67;
      height+=min(.42,speed*.012);
      aim-=motion*min(.026,speed*.0007);
    }
    const side=offset*(aspect<.84?.68:1);
    const target=p.y+center;
    if(cameraTarget===null||photo||hood)camHeight=height+p.y;
    else camHeight=approach(camHeight,height+p.y,hood?31:car?10.96:16,dt);
    cameraTarget=p;
    let x=p.x+cos(yaw)*side,z=p.z+sin(yaw)*side,y=camHeight;
    let pitch=aim+tilt;
    if(!hood){
      const extension=distance*cos(tilt);
      const lift=-sin(tilt)*distance*(photo?1.:.91);
      const slope=(y+lift-target)/max(.01,extension);
      let clip=physics.cameraDistance(x,target,z,-sin(yaw),slope,cos(yaw),extension);
      if(!car)clip=mobileCameraLimit(x,target,z,-sin(yaw),slope,cos(yaw),clip);
      arm=photo?clip:min(clip,approach(arm,clip,7.66,dt));
      distance=arm;
      y=target+slope*arm;
      if(!car&&!photo){
        const closed=clamp((1.921-arm)*.669);
        y=max(y,target+(p.swim?.54:.268)*closed);
        pitch=mix(pitch,tilt-.21,closed);
      }
      if(photo)pitch=Math.atan2(target-y,max(.01,distance));
    }else arm=distance;
    const shake=motion*state.shake*(photo?0:1);
    const bob=motion&&!car&&p.pace&&!p.swim&&!photo?.014*sin(p.phase*2):0;
    const axis=hood&&car?p.yaw:yaw;
    x-=sin(axis)*distance;z+=cos(axis)*distance;
    if(cabin){x-=.34*cos(p.yaw);z-=.34*sin(p.yaw)}
    let limit=land(x,z)?physics.elevation(x,z)+.295:-.164;
    y=max(limit,y+bob+shake*.126*sin(state.elapsed*113));
    let fov=photo?photo.fov:(car?1.04:1.02)+motion*min(.126,speed*.00238)+zoom*.29;
    if(cabin)fov=1.274+zoom*.152+motion*min(.044,speed*.001);
    const cam={pos:[x,y,z],pitch:pitch+shake*.0182*sin(state.elapsed*97),yaw:yaw+shake*.013*sin(state.elapsed*129),
      fov,subject:[p.x,target,p.z],speed:photo?0:speed,hideSubject:hood||(!photo&&distance<(car?2.39:.692)),
      sparks:fx.sprites(),wake:wake.view(p)};
    if(cabin)cam.cockpit={kind:p.kind,speed:p.speed,gear:p.gear,rpm:p.rpm,yaw:p.yaw,
      hour:state.hour,station:state.station,route:state.route};
    if(hood&&car&&!boat&&!cabin)cam.bonnet=true;
    if(car&&!boat){
      cam.headlamp=[p.x,p.z,sin(p.yaw),-cos(p.yaw)];
      const lamp=p.kind==='suv'?1.02:p.kind==='classic'?.664:p.kind==='sport'?.849:.79;
      cam.tailLight=[p.y+lamp,p.kind==='classic'?.581:.697,p.braking?1:0,p.speed<-.16?1:0];
    }
    cam.patrol=pursuit.some(c=>dist(c,p)<16)?1:0;
    if(changeSeat&&changeSeat.from.pos&&!photo){
      const {from,t}=changeSeat,k=t*t*(3-2*t);
      cam.pos=cam.pos.map((v,i)=>mix(from.pos[i],v,k));
      cam.yaw=from.yaw+nearAngle(from.yaw,yaw)*k;
      cam.pitch=mix(from.pitch,cam.pitch,k);
    }
    if(photo){arm=oldArm;camHeight=oldHeight;cameraTarget=oldTarget}
    state.camera=cam;return cam;
  }

 function scene(k=1){
   const active=player();
   let p=pose(active,k),hidden=state.camera.hideSubject??(state.mode===2),out=objects.slice();
   for(const b of boats){
     const t=pose(b,k);
     b.body.self=b===active;b.body.x=t.x;b.body.z=t.z;b.body.y=t.y;b.body.a=PI-t.yaw;
   }
   out.push(...fx.stamps);
   out.push(coastalFlight(getG('flight',g=>airTaxi(g,true)),renderTime(k)));
   if(state.camera.rail){
     const {x,y,z,a}=state.camera.rail;
     const rail=baseObject(getG('rail',wheelRail),x,z,a,y,3.1,12);
     rail.cabin=rail.self=true;out.push(rail);
   }
   if(state.camera.cockpit||state.camera.bonnet){
     const cockpit=!!state.camera.cockpit,paint=p.kind==='taxi'?'#ffb821':p.kind==='police'?'#192439':p.color||'#263044';
     const shape=getG((cockpit?'cabin':'hood')+p.kind+paint,g=>{
       if(cockpit)driverCabin(g,p.kind,paint);
       else{
         bonnet(g,p.kind,paint,cabinHeight(p.kind)+.216,0);
         g.smoothFinish=true;
       }
     });
     const [x,y,z]=state.camera.pos;
     const shell=baseObject(shape,x,z,-p.yaw,y,3,12);
     shell.cabin=shell.self=true;shell.finish=paintFinish(paint);
     shell.motion=new Float32Array([state.rain&&!state.reduceMotion?1:0,(p.steer||0)*1.15,0,0]);
     out.push(shell);
   }
   // Coastal gulls circle offshore, alternately flapping and gliding.
   for(let i=0;i<15;i++){
    let phase=state.elapsed*.22+i*1.847,group=floor(i/5),x=34+21*cos(phase)+group*4,z=-64+sin(phase)*22+(group===1?-165:group===2?245:0);
    if(hypot(x-p.x,z-p.z)>206)continue;
    let pose=round(3+sin(phase*39)*3*clamp(2.1*sin(phase*3)));
    let gull=getG('gull'+pose,g=>{
     for(let s of [-1,1]){
       g.tri([0,0,-.24],[s*.46,.19,-.059],[0,0,.19],'#fff2d9');
       g.tri([0,0,.19],[s*.46,.19,-.059],[s*.93,.09+.067*(pose-3),.19],'#52425e')
     }
    });
    out.push(baseObject(gull,x,z,-phase,12+i%5*1.04+sin(phase)*1.2,1,205))
   }
   const run=state.race;
   if(run&&!run.done){
     if(run.ghost&&state.showGhost){
       const ghost=sampleTrace(run.previous.trace,run.time-(1-k)/90);
       if(ghost){
         const gap=dist(p,ghost),[cx,,cz]=state.camera.pos||[p.x,0,p.z];
         const fade=clamp((gap-3.4)*.208)*clamp((138-gap)*.026)*
           clamp((hypot(cx-ghost.x,cz-ghost.z)-3.6)*.26);
         if(fade>0){
           const kind=Object.hasOwn(chassis,run.previous.kind)?run.previous.kind:'sport';
           const body=getG(kind+paints[0],g=>makeCar(g,kind,paints[0]));
           const car=baseObject(body,ghost.x,ghost.z,-ghost.yaw,ground(ghost.x,ghost.z),3,142);
           car.ghost=fade;car.transparent=true;
           out.push(car);
         }
       }
     }
     for(let i=run.index;i<min(run.course.gates.length,run.index+2);i++){
       const g=run.course.gates[i];
       if(range2D(g,p)>238)continue;
       const shape=getG('gate'+g.finish,geo=>timingGate(geo,g.finish));
       out.push(baseObject(shape,g.x,g.z,-g.yaw,ground(g.x,g.z),10.32,248));
     }
   }
   for(let item of run?[active]:roster.concat(pursuit)){
     if(dist(item,p)>195)continue;
     const c=pose(item,k);
     c.body.self=c===p;
     c.shadow.alpha=c.airborne?clamp(.91-.211*(c.y-ground(c.x,c.z)),.095,.91):.91;
     c.body.vehicle[0]=c.braking?1:0;
     c.body.vehicle[1]=+(!!c.route||c===p||!!c.bar);
     c.body.vehicle[2]=0;
     c.body.finish=paintFinish(c.color);
     const turn=c.route?c.route.inlet.l-c.route.along<31?c.route.turn:0:
       item===active&&state.route&&state.route.distance<32?
         (state.route.turn==='left'?-1:state.route.turn==='right'?1:0):0;
     c.body.blink=turn&&renderTime(k)% .806<.411?turn:0;
     c.body.reverse=c.speed<-.16;
     const passengerDoor=state.trip?.open&&item===active;
     if((changeSeat?.car===item||passengerDoor)&&!hidden){
       const side=passengerDoor?1:changeSeat.side;
       const open=passengerDoor?state.trip.open:sin(PI*changeSeat.t),x=side*chassis[c.kind].width,z=c.kind==='classic'?-.719:-.827;
       c.body.vehicle[2]=open;c.body.vehicle[3]=side;
       const door=getG('door'+c.kind+c.color+side,g=>doorGeometry(g,c.kind,c.color,side));
       const frame=baseObject(door,c.x+x*cos(c.yaw)-z*sin(c.yaw),c.z+x*sin(c.yaw)+z*cos(c.yaw),
         -c.yaw+side*open*1.041,c.y,2.12,64);
       frame.finish=c.body.finish;out.push(frame);
     }
     c.body.motion.set([c.spin||0,(c.steer||0)*.43,c.pitch||0,c.roll||0]);
     if(c.kind==='classic'&&(item!==active||!hidden)){
       const detail=g=>{
         const o=baseObject(g,c.x,c.z,-c.yaw,c.y,3,155);
         o.self=c.body.self;o.motion=c.body.motion;out.push(o);
         return o;
       };
       const glass=detail(getG('Cielo glass',cieloGlass));
       glass.decal=glass.transparent=true;
       if(item===active&&!changeSeat||item.route){
         const seed=item===active?0:9;
         detail(getG('Convertible driver '+seed,g=>person(g,seed,0,0,'drive')));
         if(item===active&&state.trip?.stage==='driving'){
           const rider=state.trip.seed;
           detail(getG('Passenger '+rider,g=>person(g,rider,0,0,'passenger')));
         }
       }
     }
     for(let o of [c.body,c.shadow,c.bar]){
      if(!o)continue;
      o.x=c.x;o.z=c.z;o.a=-c.yaw;o.y=o===c.shadow?ground(c.x,c.z)+.035:c.y;
      if(o===c.bar){let i=floor(state.elapsed*8)%2;o.g=getG('bar'+i,g=>bar(g,i));o.mesh=null}
      if(item!==state.vehicle||!hidden||o===c.shadow)out.push(o)
     }

   }
   let poseIndex=0;
   const [cx,,cz]=state.camera.pos||[p.x,0,p.z];
   function human(c,seed,yaw,phase,pace,y,action='walk'){
     const frames=seed?10:action==='idle'?12:18;
     const span=phase/TAU*frames;
     const index=floor(span)%frames;
     const near=!seed||((cx-c.x)**2+(cz-c.z)**2<12.6**2&&poseIndex<12);
     const keyFrame=f=>(near&&seed?closePose:getG)('person-'+seed+'-'+pace+'-'+action+'-'+f,
       g=>person(g,seed,f*TAU/frames,pace,action,near));
     let g=keyFrame(index);
     if(near){
       const poseBuffer=poseBuffers[poseIndex++]??=new Geometry();
       poseBuffer.dynamic=true;
       const next=keyFrame((index+1)%frames);
       if(g.n===next.n){
         if(poseBuffer.raw.length<g.n)poseBuffer.raw=new Float32Array(g.n);
         const k=span-floor(span),v=poseBuffer.raw;
         poseBuffer.n=g.n;v.set(g.data);
         for(let i=0;i<g.n;i+=9)for(let j=i;j<i+3;j++)v[j]=mix(g.raw[j],next.raw[j],k);
         g=poseBuffer;
       }
     }
     const o=baseObject(g,c.x,c.z,-yaw,y,2,87);o.self=!seed;
     out.push(o);
     if(y<-.5)return;
     let sh=baseObject(getG('feet',g=>g.plane(0,0,1.14,.88,0,'_#221e2b')),c.x,c.z,-yaw,ground(c.x,c.z)+.044,2,70);
     sh.flat=sh.decal=true;out.push(sh);
   }
   if(changeSeat&&!hidden){
     const {car,side,t,entering}=changeSeat;
     const k=entering?1-t:t;
     const x=car.x+side*1.681*cos(car.yaw),z=car.z+side*1.681*sin(car.yaw);
     const personAt={x:mix(car.x+side*.724*cos(car.yaw),entering?x:p.x,k),
       z:mix(car.z+side*.724*sin(car.yaw),entering?z:p.z,k)};
     if(k>.17)human(personAt,0,car.yaw-side*(1-k)*1.18,k*PI,1,car.y-.516*(1-k));
   }else if(state.ped&&!hidden){
     const action=p.swim&&!p.wading?'swim':abs(p.vy)>.12?'jump':p.pace?'walk':'idle';
     const phase=action==='idle'||action==='swim'&&!p.pace?(state.elapsed*1.27)%TAU:p.phase;
     human(p,0,p.yaw,phase,p.pace,p.y,action);
   }
   if(!run)coastalVisitors(p,renderTime(k),city.guests,boats,human);
   if(state.trip){
     const ticket=state.trip,marker=state.waypoint,passenger=ticket.person;
     if(marker&&!ticket.transfer&&dist(marker,p)<109){
       const post=baseObject(getG('curbMarker',curbMarker),marker.x,marker.z,0,.048,6,113);
       post.flat=true;out.push(post);
       const pos=ticket.stage==='pickup'?passenger:marker;
       const lift=(ticket.stage==='pickup'?2.32:2.55)+(state.reduceMotion?0:.103*sin(state.elapsed*3.526));
       if(!(ticket.inZone&&ticket.stage!=='pickup'))
         out.push(baseObject(getG('beacon',passengerBeacon),pos.x,pos.z,-state.camera.yaw,lift,1,105));
     }
     if(passenger&&dist(passenger,p)<87&&(passenger.bend||0)<.849){
       const y=ground(passenger.x,passenger.z)-.493*(passenger.bend||0);
       human(passenger,ticket.seed,passenger.yaw,passenger.pace?passenger.phase:state.elapsed*1.176%TAU,
         passenger.pace||0,y,passenger.pace?'walk':'wave');
     }
   }
   if(state.departure){
     const a=state.departure;
     human(a,a.seed,a.yaw,a.phase,1,ground(a.x,a.z));
   }
   if(!run)for(let actor of crowd)if(dist(actor,p)<85){
     const w=pose(actor,k);
     human(w,w.seed,w.yaw,w.moving?w.motion:0,w.moving?1:0,ground(w.x,w.z));
   }
   return out
 }
  function changeWeather(index){
    state.weather=index;state.wet=[.57,0,1][index];state.rain=index===2?1:0;
  }
  function action(code){
    state.started=true;
    if(code==='KeyF')enter();
    if(code==='KeyC'&&state.ride){
      state.ride.view=1-state.ride.view;
      state.offset=state.tilt=0;
      notify(state.ride.view?'Wheel camera':'Skyline camera');return;
    }
    if(code==='KeyC'){
      prevTime=-1;
      if(!state.vehicle)follow+=state.offset;
      state.mode=(state.mode+1)%(state.vehicle&&player().kind!=='boat'?4:3);state.tilt=state.offset=0;
      if(state.vehicle)follow=player().yaw;
      notify(['Chase camera','Wide camera',state.vehicle?.kind==='boat'?'Deck camera':state.vehicle?'Hood camera':'First person','Driver’s seat'][state.mode]);
    }
    if(code==='KeyH'&&state.vehicle){sound.horn?.();state.horn=.82}
    if(code==='KeyR'){
      state.station=(state.station+1)%3;
      notify(['Radio off','93.7  ·  Nightwave','106.2  ·  Calypso FM'][state.station]);
    }
    if(code==='KeyT')reset();
    if(code==='KeyL'){
      const period=(periodOf(state.hour)+1)%timePresets.length;state.hour=timePresets[period];notify(timeNames[period]);
    }
    if(code==='KeyG'){changeWeather((state.weather+1)%3);notify(weatherNames[state.weather])}
  }
  return {state,key,action,player,step,scene,camera,closest,reset,down,controls,network,navigation,
    physics,dispatch,navigate,setWaypoint,parkedTarget,repaint,changeModel,changeWeather,startRun,endRun,snapshot,renderTime,rideAvailable};
}
