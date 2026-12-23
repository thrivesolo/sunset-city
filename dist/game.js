'use strict';
const garageModels=['sport','classic','sedan','suv'];
const garageChoices=[...garageModels,'bike'];
const carTitles={bike:'Kite 9',classic:'Cielo 72',sport:'Vela GT',boat:'Marlin 42',sedan:'Aero S',taxi:'City Cab',van:'Porter 26',suv:'Ridge LX',police:'Patrol'};
const standardPaints=['#e72a15','#f3ecdb','#078c88','#953042','#2356ad','#e4a720','#151b25','#93acbf','#6c3ea4'];
const pearlPaints=['#098a79','#ab2c42','#3648aa','#ef5427','#235584','#e7871c','#455774','#bb6a29','#d45491'];
const paints=standardPaints.concat(pearlPaints);
const paintFinish=paint=>pearlPaints.indexOf(paint)+1;
const paintNames=['Vermilion','Porcelain','Laguna','Merlot','Cobalt','Saffron','Obsidian','Titanium','Iris','Sea Glass','Fire Opal','Northern Lights','Rescue Orange','Reef Blue','Sunburst','Moonfish','Lighthouse Gold','Flamingo'];
const HOME={x:5.9,z:61.64,yaw:0};
const weatherNames=['After rain','Clear','Showers'];
const timeNames=['Morning','Midday','Golden hour','Blue hour','Night'];
const timePresets=[7.29,12.15,17.61,18.537,22.16];
const periodOf=hour=>hour<5.8||hour>=18.94?4:hour<10?0:hour<16?1:hour<18.17?2:3;
function game(city,sound,notify,profile=driverHistory(),seed=987){
  const stunts=stuntMeter(profile,sound);
  const random=rng(987),roster=[],crowd=[],pursuit=[],cache=new Map();
  const locals=rng(seed^31211),guests=city.guests.map(g=>({...g})),staff=[];
  // Geometry can be shared across sessions. A moving boat's transform, pose
  // and steering uniforms belong to the current simulation only.
  const moored=new Map(city.boats.map(o=>[o,{...o}]));
  const optic={...city.objects.find(o=>o.g.optic)};
  const shifts=restaurantStaff(city.rooms),pinball=arcadeAnimation(city.rooms);
  const objects=city.objects.map(o=>moored.get(o)||(o.g.optic?optic:o));
  const network=makeRoadNetwork(),physics=createCollisionWorld(city);
  const boats=Array.from(moored.values(),launchCraft),shipping=localShipping(boats,sound);
  const plane=floatplane(boats,getG),trainer=airportCraft(boats,getG);
  const tern=ternAircraft(boats,getG);
  wheelChocks(tern,physics,true);wheelChocks(trainer,physics,true);
  const navigation=createNavigation(network,city,physics,roster,boats);
  const traffic=trafficSystem(network,roster,crowd,random);
  const fx=roadEffects(),wake=wakeTrail(),wheel=wheelRide(objects);
  const state={
    profile,plane,trainer,tern,skill:stunts.meter,trip:null,rescue:null,receipt:null,departure:null,boats,hour:timePresets[2],wet:.57,rain:0,weather:0,elapsed:0,vehicle:null,ped:null,roster,crowd,pursuit,
    guests,staff,practice:null,slow:false,mode:0,chase:0,assist:1,parked:null,heat:0,heatTime:0,pinned:0,station:0,jukebox:1,enabled:true,camera:{},waypoint:null,route:null,dayCycle:true,
    looking:0,offset:0,tilt:0,started:false,shake:0,horn:0,odometer:0,reduceMotion:false,worldTime:0,
    visit:null,fishing:null,analog:{throttle:0,brake:0,x:0,y:0},ride:null
  };
  const limits=mapLimits(state,network,physics);
  const fixtures=streetLife(city,physics,state,fx,sound,notify,bump);
  const rig=drivingView(physics,state,sound),trail=walkingView(state);
  const shade=shadeClearance(city);
  const shoulderView=walkingBoom(state,physics,mobileCameraLimit,shade);
  const patrol=patrolSystem(state,network,physics,auto,fixtures,sound,fx,notify,()=>reset(true),city,traffic);
  const witnesses=witnessSystem(state,physics,patrol,rng(seed^0x92aff2),sound,notify);
  const flying=new Map([plane,trainer].map(aircraft=>[aircraft,flightDynamics(aircraft,physics,state,sound,notify,bump,reset)]));
  const dive=diving(state,fx,sound,notify);
  const fishing=pierFishing(state,fx,sound,notify);
  const wash=serviceBay(state,sound,notify,fx,physics);
  const taxi=state.taxi=scenicFlight(state,physics,sound,notify);
  const visits=localVisits(state,city,physics,sound,notify,closest,fx);
  const buoys=bayMarkers(getG);
  const marker=baseObject(getG('Bell buoy',bellBuoy),bell.x,bell.z,0,-.42,5,267);
  marker.sub=true;marker.motion=new Float32Array(4);
  const rescue=coastWatch(state,navigation,setWaypoint,sound,notify,fx);
  const dispatch=rideDispatch(state,network,sound,notify,setWaypoint);
  let follow=-.27,camHeight=1.899,arm=6.23,impact=0,seatCooldown=0,routeTimer=0;
  let cameraTarget=null,changeSeat=null,queueLift=0,peopleLift=0,framing=0;
  const characters=characterRenderer(getG,physics.elevation);
  const key=new Set(),down=(...codes)=>codes.some(k=>key.has(k)),dist=range2D;
  function controls(){
    const pad=state.analog;
    const gas=max(+down('KeyW','ArrowUp'),pad.throttle,-pad.y);
    const brake=max(+down('KeyS','ArrowDown'),pad.brake,pad.y);
    const h=+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    const left=down('KeyA','ArrowLeft')||pad.x<-.368||pad.brake>.338;
    const right=down('KeyD','ArrowRight')||pad.x>.368||pad.throttle>.338;
    return {gas,brake,left,right,steer:h||pad.x,digital:!!h,handbrake:down('Space'),fast:down('ShiftLeft','ShiftRight')};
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
      route,top:roadVehicles[kind].top,blocked:0,gear:0,rpm:876,spin:0,slip:0,roll:0,pitch:0};
    resetDynamics(car);
    body.car=car;body.motion=new Float32Array(4);body.vehicle=new Float32Array([0,1,0,0]);
    if(kind==='police')car.bar=baseObject(getG('bar0',g=>bar(g,0)),x,z,0,0,3,175);
    return car;
  }
  function bar(g,j){
    g.box(0,1.594,.136,1.223,.053,.212,',#333e48');
    for(let s of [-1,1]){
      g.box(s*.411,1.551,.136,.137,.118,.181,'#21282f');
      g.box(s*.322,1.695,.136,.553,.119,.239,s===j?(s>0?'!#ff1933':'!#47adff'):(s>0?'#721e30':'#132755'));
      if(s===j)for(let k=0;k<5;k++)g.box(s*(.128+.093*k),1.695,.136,.062,.054,.255,'!#f3f5ff');
    }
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
        // Keep simulated entities ordinary data objects. Making every
        // moving vehicle and local a JS prototype deoptimizes the next
        // physics ticks, even on frames where nobody is interpolated.
        t={view:{}};poses.set(item,t);
      }
      t.x=item.x;t.z=item.z;t.y=item.y;t.yaw=item.yaw;
      t.spin=item.spin;t.motion=item.motion;t.phase=item.phase;t.epoch=epoch;
      if(item.wheelPhase){
        (t.wheels??=new Float32Array(4)).set(item.wheelPhase);
        t.rack=item.rack;t.roll=item.roll;t.pitch=item.pitch;
      }
    }
    sample(p);
    for(let c of boats)if(c!==p)sample(c);
    if(!state.practice){
      for(let c of roster)if(c!==p&&(c.route||c.recovering)&&dist(p,c)<201)sample(c);
      for(let c of pursuit){sample(c);if(c.walker)sample(c.walker)}
      for(let w of crowd)if(dist(p,w)<93)sample(w);
    }
  }
  function pose(item,k){
    if(k>=1||prevTime<0)return item;
    const a=poses.get(item);
    if(!a||a.epoch!==epoch||abs(a.x-item.x)+abs(a.z-item.z)>3)return item;
    const v=Object.assign(a.view,item);
    v.x=mix(a.x,item.x,k);v.z=mix(a.z,item.z,k);
    v.yaw=a.yaw+nearAngle(a.yaw,item.yaw)*k;
    if(a.y!==undefined)v.y=mix(a.y,item.y,k);
    if(a.spin!==undefined)v.spin=a.spin+nearAngle(a.spin,item.spin)*k;
    if(item.wheelPhase&&a.wheels){
      v.wheelPhase=a.blended??=new Float32Array(4);
      for(let i=0;i<4;i++)v.wheelPhase[i]=a.wheels[i]+nearAngle(a.wheels[i],item.wheelPhase[i])*k;
      v.rack=mix(a.rack,item.rack,k);v.roll=a.roll+nearAngle(a.roll,item.roll)*k;v.pitch=mix(a.pitch,item.pitch,k);
    }
    if(a.phase!==undefined)v.phase=a.phase+nearAngle(a.phase,item.phase)*k;
    if(a.motion!==undefined)v.motion=mix(a.motion,item.motion,k);
    return v;
  }
  function renderTime(k){
    return prevTime<0?state.elapsed:mix(prevTime,state.elapsed,k);
  }
  function repaint(color){
    const car=state.vehicle;
    if(!car||!paints.includes(color)||!garageChoices.includes(car.kind))return false;
    car.color=color;car.body.g=getG(car.kind+color,g=>makeCar(g,car.kind,color));
    return true;
  }
  function changeModel(kind){
    const car=state.vehicle;
    if(!car||state.trip||state.practice||car.overturned||!garageChoices.includes(car.kind)||!garageChoices.includes(kind))return false;
    if(car.kind===kind)return true;
    if(state.heat||car.airborne||roadSpeed(car)>.31||changeSeat)return false;
    if(!physics.footprints(car.x,car.z,car.yaw,roadVehicles[kind].width*.946,car.y,kind==='bike'?.707:1.294))return false;
    const pose={...car,kind};
    if(roster.some(other=>other!==car&&carContact(pose,other)))return false;
    const switchRide=car.kind==='bike'||kind==='bike';
    car.kind=kind;car.tune=null;car.top=roadVehicles[kind].top;
    if(switchRide){
      settle(car);car.damage=null;
      if(kind==='bike'&&state.mode===3)state.mode=2;
    }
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
    // Street walkers use the inside edge of the grass verge at Baywalk.
    if(x< -396&&x> -398)x=-397.949;
    if(i===0)z=47;if(i===1)z=54;
    const open=()=>physics.clear(x,z,.39)&&!crowd.some(w=>abs(w.x-x)<.75&&abs(w.z-z)<.923);
    for(let j=0;j<18&&!open();j++)z+=.941;
    if(!physics.clear(x,z,.31))continue;
    const dir=i%3?1:-1;
    crowd.push({x,z,base:x,seed:1+i%16,motion:random()*TAU,dir,pace:.91+random()*.72,
      limit:x<-500?275:372,yaw:dir===1?PI:0,moving:true});
  }
  for(let i=0;i<7;i++){
    const {x,z,yaw,route}=traffic.coastal(i);
    const c=auto(['suv','classic','sport','sedan'][i%4],paints[(7+i*3)%9],x,z,yaw,route);
    c.speed=route.v;roster.push(c);
  }
  // A short walk from the Mirage, Sundial, Port Azure and the landing.
  for(const [x,z,yaw,paint] of [[-6.81,54.8,PI,12],[-6.788,-68,PI,8],[-761.41,42,0,7],[-214,478,PI,4]])
    park('bike',paints[paint],x,z,yaw);
  // Run parallel to the wharf, well inside the handrail. These are part
  // of the same crowd as the street walkers, including avoidance and falls.
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){
    const dir=j===1?-1:1,center=-336+96*i,x=-400.426-dir*.416;
    crowd.push({x,base:-400.426,z:center-25+j*23.54+i*.932,dir,motion:i+j*.5,
      loop:center,limit:372,seed:3+(i*3+j)%13,yaw:dir===1?PI:0,moving:true,
      pace:j===2?1.271:3.46+.146*((i+j)%4)});
  }
  // Build a second pass of local traffic after the original streets have
  // been populated. Leave room at junctions and for uphill braking.
  for(let i=0,n=0;i<280&&n<26;i++){
    const {x,z,yaw,route}=traffic.spawn(102+i);
    if(roster.some(c=>hypot(c.x-x,c.z-z)<(c.route?16.2:8.617)))continue;
    if(abs(x+480)<68||hypot(HOME.x-x,HOME.z-z)<29.81)continue;
    const kind=['sedan','suv','sport','sedan','classic','taxi'][i%6];
    const paint=kind==='taxi'?'#ffd136':paints[(i+5)%9];
    const c=auto(kind,paint,x,z,yaw,route);
    c.speed=route.v*.418;roster.push(c);n++;
  }
  // Split up the empty curb stretches. Marked bays are 7.14 metres
  // apart. Keep the ride stops, pedestrian entrances and stunt areas open.
  const streetSeed=rng(94779);
  for(const {a,b}of network.edges){
    if(range2D(a,b)>100||streetSeed()>.685||a.x===0&&b.x===0&&abs(a.z)<140)continue;
    const heading=headingTo(a,b)+(streetSeed()<.5?PI:0);
    const sn=sin(heading),cs=cos(heading);
    const t=24.43-7.14*floor(streetSeed()*8);
    const x=(a.x+b.x)*.5+6.942*cs+t*sn;
    const z=(a.z+b.z)*.5+6.942*sn-t*cs;
    if(rideStops.some(q=>range2D(q,{x,z})<10.46))continue;
    if(sights.some(q=>range2D(q,{x,z})<8.45)||hypot(HOME.x-x,HOME.z-z)<27)continue;
    const model=['classic','sedan','sport','suv'][floor(streetSeed()*4)];
    if(!physics.footprints(x,z,heading,1.029,ground(x,z)))continue;
    park(model,paints[floor(streetSeed()*9)],x,z,heading);
  }
  function localPatrol(minDistance){
    for(let i=0;i<67;i++){
      const {x,z,yaw,route}=traffic.spawn(803+i);
      if(abs(x+480)<90||hypot(player().x-x,player().z-z)<minDistance)continue;
      if(roster.some(o=>hypot(o.x-x,o.z-z)<(o.bar?119:o.route?17:8)))continue;
      if(!physics.footprints(x,z,yaw,1.04,ground(x,z)))continue;
      const c=auto('police','#172544',x,z,yaw,route);
      c.speed=route.v*.68;roster.push(c);return;
    }
  }
  for(let n=0;n<8;n++)localPatrol(77);
  localTraffic(network,traffic,roster,auto,physics,rng(seed^0x47fb965));
  let staffing=34;
  const walkers=pedestrianSystem(crowd,roster,physics,traffic.grid);
  const bathers=beachSwimmers(state,rng(seed^0x5a11c),fx);
  const visitors=visitorSystem(state,city,physics,rng(seed^0x14bc8));
  const districts=districtLife(state,city,network,physics,rng(seed^0x59c9487));
  const market=state.market=marketSystem(state,city,physics,witnesses,sound,notify,rng(seed^0x5ed85));
  const neighbors=streetGreetings(state,{guests},physics,navigate,sound,notify);
  const cabins=parkedCabins(state,physics,witnesses,sound,notify,rng(seed^0x7ab2040));
  const boxing=beachBoxing(state,physics,sound,getG);
  const onlookers=streetOnlookers(state,physics,rng(seed^0x18c34));
  const encounters=streetEncounters(state,physics,witnesses,neighbors,walkers,sound,notify,kick,rng(seed^0xb7051),visitors,cabins,onlookers,boxing);
  const errands=curbLife(state,city,network,physics,traffic,sound,rng(seed^0x5241bd),encounters);
  const lobby=lobbyLife(state,city,errands.tour);
  // Store the impact in world space. This gives the camera and occupants
  // the same impulse even if the driver is looking sideways at contact.
  const recoil={x:0,z:0,y:0,vx:0,vz:0,vy:0};
  function kick(nx,nz,strength,lift){
    state.shake=max(state.shake,strength);
    recoil.vx=clamp(recoil.vx-nx*strength*6,-7,7);
    recoil.vz=clamp(recoil.vz-nz*strength*6,-7,7);
    recoil.vy=clamp(recoil.vy-lift*strength,-6,6);
    state.pulse={strength,time:state.elapsed};
  }
  function spring(dt){
    for(const axis of ['x','y','z']){
      const v='v'+axis;
      recoil[v]-=dt*(310*recoil[axis]+18*recoil[v]);
      recoil[axis]+=dt*recoil[v];
    }
  }
  const hitTime=new WeakMap();
  function bump(force,other,landed=false,hit=null){
    if(force<1.9)return;
    const p=player(),source=other||p;
    const elapsed=state.elapsed,last=hitTime.get(source);
    if(last&&elapsed>=last.time&&elapsed-last.time<.235&&force<last.force+3)return;
    hitTime.set(source,{time:elapsed,force});
    if(!landed&&!state.practice){stunts.crash(force);dispatch.impact(force);rescue.impact(force)}
    const severity=clamp((hit?.deltaA??force)/21);
    const nx=hit?.nx||0,nz=hit?.nz||0;
    if(p.kind==='bike'&&!state.practice&&!landed&&(hit?.deltaA??0)>max(9.46,p.bail?.dv||0))
      p.bail={dv:hit.deltaA,nx,nz};
    const side=nx*cos(p.yaw)+nz*sin(p.yaw);
    const scrape=hit?.scrape||0;
    if(impact<=0||severity>state.shake+.19){
      impact=.118;kick(nx,nz,severity,landed?5.8:1.28);
      sound.impact?.(severity,landed?'landing':scrape>force*1.35?'scrape':other?'metal':'wall',-side,scrape);
    }
    if(p.kind&&p.kind!=='boat'){
      const old=p.damage?.engine||0;
      fx.hit(p,force,landed,hit,other);
      if(!old&&p.damage?.engine){
        state.repairHint=true;
        if(!state.practice&&p.indicator!==2)turnSignal(p,2,state.elapsed,true);
      }
    }
    if(other&&force>8.7&&(!other.bar||!other.responding)&&p.kind!=='boat')
      witnesses.record('collision',p,other);
  }
  function collisions(p,dt){
    const driver=p.kind&&p.kind!=='boat'?p:null;
    const cars=pursuit.length?roster.concat(pursuit):roster;
    // Sleeping parked cars and lane followers need no pairwise simulation
    // until a hit sets one in motion. Solve each active pair once per tick.
    if(driver)for(const other of cars){
      if(other===driver)continue;
      const hit=carContact(driver,other);
      if(!hit)continue;
      resolveCarContact(driver,other,hit,physics);
      bump(hit.approach,other,false,hit);
    }
    for(let i=0;i<cars.length;i++){
      const c=cars[i];
      if(!c.recovering&&(!c.bar||c.route)||c===driver)continue;
      for(let j=0;j<cars.length;j++){
        const o=cars[j];
        if(o===driver||o===c||(o.recovering||o.bar&&!o.route)&&j<i)continue;
        const hit=carContact(c,o);
        if(!hit)continue;
        resolveCarContact(c,o,hit,physics,driver);
        if(hit.approach>2.4&&dist(c,p)<64){
          fx.hit(c,hit.approach,false,hit,o);
          sound.impact?.(clamp(hit.approach/25)*.56,'metal');
        }
      }
    }
    const hazards=cars.filter(c=>c.bar&&!c.route||c.recovering);
    visitors.step(p,dt,hazards);
    bathers.step(p,dt);
    function contact(w,c){
      if(c===w.perch||abs(w.x-c.x)>3.1||abs(w.z-c.z)>3.1)return;
      const y=w===p?w.y:ground(w.x,w.z);
      if(y+1.57<c.y||y>c.y+1.41)return;
      const h=bodyContact(w,c);
      if(!h)return;
      if(h.closing<2||w.immune>0||w.reaction){
        const moved=physics.translate(w,h.nx*h.depth,h.nz*h.depth,.274);
        // A slow car can nudge somebody aside. If a chair or wall blocks
        // the step the car must yield, including during a light stumble.
        if(c===driver&&moved<.97&&h.closing>.05&&h.depth>.003&&!(w.rising<1)){
          const push=min(.31,h.depth*(1-moved));
          physics.translate(c,-h.nx*push,-h.nz*push,roadSpec(c).width*.96,c.yaw,true);
          const sn=sin(c.yaw),cs=cos(c.yaw);
          c.speed-=h.closing*(h.nx*sn-h.nz*cs)*.96;
          c.lateral=(c.lateral||0)-h.closing*(h.nx*cs+h.nz*sn)*.96;
        }
        return;
      }
      strikeWalker(w,c,h);
      const intensity=clamp(h.closing/19);
      if(w===p||c===driver){
        kick(h.nx,h.nz,intensity*(w===p?.78:.37),1.27);
        sound.impact?.(intensity,'body',clamp(h.u,-1,1));
        if(c===driver){
          stunts.crash(h.closing);dispatch.impact(h.closing);
          if(h.closing>5.4)witnesses.record('hit',p,w);
        }
      }
    }
    if(state.ped&&!state.ride&&!state.visit&&!state.fishing&&!p.swim){
      if(p.reaction)updateReaction(p,dt,physics,cars,sound);
      else if(!changeSeat)for(const c of cars){contact(p,c);if(p.reaction)break}
    }
    for(const unit of pursuit){
      const w=unit.walker;
      if(!w||w.exit<1)continue;
      if(w.reaction){updateReaction(w,dt,physics,cars,sound);continue}
      for(const c of cars){contact(w,c);if(w.reaction)break}
    }
    for(const w of crowd){
      if((w.shallows||w.reaction?.doll&&w.x>50)&&(w.walk||w.visitHome)&&bathers.recover(w,dt))continue;
      if(w.reaction){
        updateReaction(w,dt,physics,cars,sound);
        if(driver&&!w.reaction?.doll)contact(w,driver);
        continue;
      }
      if(driver)contact(w,driver);
      if(w.reaction||dist(w,p)>72)continue;
      if(state.ped&&!p.reaction&&!p.swim&&!state.ride&&!state.visit&&!state.fishing&&abs(w.x-p.x)<.61&&abs(w.z-p.z)<.61){
        const d=dist(p,w)||.001;
        if(d<.53&&p.y<ground(w.x,w.z)+.74){
          const nx=(w.x-p.x)/d,nz=(w.z-p.z)/d;
          const closing=p.vx*nx+p.vz*nz;
          if(closing>2.43&&!w.immune)encounters.bump(w,closing);
          if(closing>3.9&&!w.immune){
            strikeWalker(w,p,{closing:min(4.85,closing*.65),nx,nz,u:nx,front:false});
            p.vx*=.61;p.vz*=.61;sound.impact?.(.27,'body',nx);
            continue;
          }
          const push=.53-d;
          const moved=physics.translate(w,nx*push*.66,nz*push*.66,.26);
          physics.translate(p,-nx*push*(1-.66*moved),-nz*push*(1-.66*moved),.316);
        }
      }
      for(const c of w.flee>0?cars:hazards){
        if(c!==driver)contact(w,c);
        if(w.reaction)break;
      }
    }
  }
  function closest(){
    if(state.vehicle||state.ped?.reaction||state.ped?.dive>.317)return null;
    let best=null,nearest=Infinity;
    for(let car of roster.concat(boats)){
      if(car.bar||car.crew||car.airborne||car.flight?.remote||abs((car.y||0)-state.ped.y)>3.1)continue;
      let d=dist(car,state.ped);
      if(!car.overturned&&!car.tumble&&!(car.tip&&car.recovering)&&d<(car.kind==='boat'?(car.body.g.kestrel?5.67:car.flight?6.74:8.64):4.5)&&roadSpeed(car)<4.5&&d<nearest){
        nearest=d;best=car;
      }
    }
    return best;
  }
  function settle(c){
    if(!c.kind)resetWalker(c);else resetDynamics(c);
    if(c.kind==='boat')c.prop=c.runUp=c.slam=0;
    if(c.flight)parkAircraft(c);
    Object.assign(c,{speed:0,steer:0,slip:0,drift:0,pitch:0,roll:0,braking:false,yawRate:0,gear:0,
      shiftTime:0,vy:0,airborne:false,suspension:0,rpm:876});
  }
  function align(yaw){
    limits.reset();neighbors.close();encounters.clear();trail.reset();shoulderView.reset();framing=0;
    prevTime=-1;glance=0;wake.clear();stunts.reset();rig.clear();
    state.mode=0;state.offset=0;state.tilt=0;state.looking=0;follow=yaw;
    for(const k in recoil)recoil[k]=0;
    state.shake=impact=0;state.pulse=null;state.repairHint=false;seatCooldown=.28;routeTimer=0;
  }
  function rideAvailable(){
    return !!(!state.heat&&state.ped&&!state.ride&&wheel.near(state.ped)&&!closest());
  }
  function dismount(){
    state.ride=null;cameraTarget=null;
    align(state.ped.yaw);notify('Back on Sundial Pier');
  }
  function leaveVisit(){
    visits.leave();align(state.ped.yaw);cameraTarget=null;
    state.ped.heldJump=down('Space');
  }
  function enter(){
    if(seatCooldown>0||dispatch.transferring()||state.ped?.reaction)return;
    if(state.practice){notify('Leave stunt practice to exit the car');return}
    if(state.vehicle?.overturned){notify('Reset to right the car');return}
    if(state.ride){dismount();return}
    if(state.visit){if(!visits.interact())leaveVisit();return}
    const destination=visits.near();
    if(destination){
      if(destination.quick){destination.quick();return}
      changeSeat=cameraTarget=null;
      align(state.ped.yaw);visits.start(destination);
      return;
    }
    if(state.fishing){
      state.fishing=null;state.ped.heldJump=down('Space');cameraTarget=null;
      align(state.ped.yaw);notify('Back on Sundial Pier');return;
    }
    const spot=fishing.available(state.ped);
    if(spot){
      fishing.begin(state.ped,spot);changeSeat=cameraTarget=null;align(state.ped.yaw);return;
    }
    if(rideAvailable()){
      const p=state.ped;
      state.ride=wheel.board(state.elapsed);
      resetWalker(p);changeSeat=null;
      align(p.yaw);sound.cue?.('arrive');
      notify('Sundial Wheel  ·  Drag to look around');
      return;
    }
    let car=state.vehicle;
    if(car){
      if(roadSpeed(car)>4||car.airborne){notify('Slow down to exit');return}
      const yacht=car.kind==='boat';
      for(let side of [-1,1,2,0]){
        const ang=side*PI/2;
        const small=yacht&&car.body.g.kestrel;
        const w=car.kind==='bike'?(abs(side)===1?1.06:1.84):abs(side)===1?(car.flight?2.657:small?2.286:yacht?4.58:1.817):(car.flight?4.93:small?4.93:yacht?8.11:3.29);
        const x=car.x+sin(car.yaw+ang)*w,z=car.z-cos(car.yaw+ang)*w;
        if(!inBay(x,z)||!physics.clear(x,z,.371,.1,yacht))continue;
        if(roster.some(c=>c!==car&&abs(c.y-car.y)<2.82&&hypot(x-c.x,z-c.z)<2.44))continue;
        if(boats.some(b=>b!==car&&abs(car.y-b.y)<2.82&&overlapsHull(b,x,z,.43)))continue;
        if(underPier(x,z))continue;
        const swim=!land(x,z)||yacht&&inChannel(x,z);
        if(yacht&&land(x,z)&&!swim&&ground(x,z)>1.3)continue;
        if(state.trip)dispatch.cancel();
        settle(car);
        if(car.flight)wheelChocks(car,physics,true);
        if(car.indicator!==2)turnSignal(car,0,state.elapsed);
        // Keep the precise exit point. A GPS pin in the centre of a
        // parked car would produce a walking route through the bodywork.
        if(!yacht)state.parked={x,z,name:carTitles[car.kind],kind:car.kind,marine:false,vehicle:car,
          carX:car.x,carZ:car.z,carYaw:car.yaw,side};
        if(!yacht&&car.kind!=='bike'&&abs(side)===1&&!state.reduceMotion)
          changeSeat={car,x,z,side,t:0,entering:false,from:state.camera};
        state.vehicle=null;
        state.ped={x,z,y:swim?-1.79:physics.elevation(x,z),yaw:car.yaw,speed:0,vy:0,phase:0,pace:0,swim};
        resetWalker(state.ped);
        align(car.yaw);
        if(!yacht&&car.kind!=='bike')sound.door?.();
        else if(swim)notify('Swimming · Hold Shift for speed');
        return;
      }
      notify('Find space to exit');return;
    }
    car=closest();
    if(!car&&state.inside){notify(state.inside.hint);return}
    if(!car){notify(state.ped.swim?'Swim closer to a boat':'Move closer to a stopped car');return}
    boardVehicle(car);
  }
  function boardVehicle(car,direct=false){
    if(car.route){
      // Put the displaced driver on a walkable side of the vehicle.
      // They are an ordinary person in the world and can make a call.
      function evacuate(person,seat){
        for(const side of [seat,-seat])for(const offset of [0,-1.17,1.17]){
          const x=car.x+cos(car.yaw)*side*1.85+sin(car.yaw)*offset;
          const z=car.z+sin(car.yaw)*side*1.85-cos(car.yaw)*offset;
          if(!physics.clear(x,z,.339,car.y)||roster.some(c=>c!==car&&bodyContact({x,z},c,.394))||
             crowd.some(w=>abs(w.x-x)<.637&&abs(w.z-z)<.637))continue;
          const column=roadsX.reduce((a,b)=>abs(x-b)<abs(x-a)?b:a);
          Object.assign(person,{x,z,y:ground(x,z),base:column+(x>=column?12.85:-12.85),
            dir:locals()<.5?1:-1,motion:0,pace:1.35,limit:x<-500?275:372,
            yaw:headingTo({x,z},car),moving:true,loop:undefined,errand:null,inRoad:false});
          walkers.add(person);return person;
        }
        return null;
      }
      const passenger=errands.release(car);
      const driver=evacuate({seed:car.driverSeed||3+floor(locals()*13)},-1);
      if(passenger)evacuate(passenger,1);
      witnesses.record('theft',car,driver);traffic.unlock(car);
    }
    changeSeat=null;
    if(!direct&&car.kind!=='boat'&&car.kind!=='bike'&&!state.reduceMotion){
      const {x,z}=state.ped;
      const side=Math.sign((x-car.x)*cos(car.yaw)+(z-car.z)*sin(car.yaw))||-1;
      changeSeat={car,x,z,side,t:0,entering:true,from:state.camera};
    }
    if(car.flight)wheelChocks(car,physics,false);
    car.route=null;settle(car);state.vehicle=car;state.ped=null;
    if(state.parked?.vehicle===car){
      if(state.waypoint===state.parked||state.waypoint?.landGoal===state.parked)setWaypoint(null);
      state.parked=null;
    }
    align(car.yaw);
    if(direct){changeSeat=cameraTarget=null;return}
    if(car.kind==='bike'){sound.cue?.('arrive');notify('Kite 9  ·  Accelerate + rear brake for a wheelie');return}
    if(car.kind!=='boat')sound.door?.();
    if(car.rotor){notify('Tern 4  ·  Lift or choose a scenic flight');return}
    notify(vesselName(car)+(car.flight?'  ·  Accelerate to take off':''));
  }
  function roadSnapshot(c){
    const {x,y,z,yaw,damage,indicator,signalStart,signalYaw,swept,autoHazard,blink}=c;
    return {x,y,z,yaw,damage,indicator,signalStart,signalYaw,swept,autoHazard,blink};
  }
  function lineUp(){
    const car=player();
    settle(car);fx.clear();fx.repair(car);turnSignal(car,0,state.elapsed);hitTime.delete(car);
    Object.assign(car,HOME);car.z=stuntRunUp(car,state.wet,state.assist);
    car.y=ground(car.x,car.z);
    state.practice.run={at:null,degrees:0,height:0,air:0,speed:0,meters:car.z-stuntDeck.z,done:null};
    cameraTarget=changeSeat=null;align(0);arm=6.23;
    notify('Hold the accelerator · Lift off early for a shorter jump');
  }
  function practice(){
    const car=state.vehicle;
    if(state.practice){
      const saved=state.practice;
      state.practice=null;state.slow=false;
      settle(car);Object.assign(car,saved.car);fixtures.exchange(saved.street);fx.clear();align(car.yaw);
      state.elapsed=saved.elapsed;state.hour=saved.hour;state.mode=saved.mode;
      seatCooldown=0;follow=saved.follow;prevFollow=follow;
      setWaypoint(saved.waypoint);cameraTarget=null;notify('Free roam');return;
    }
    if(!car||car.kind==='boat'||car.kind==='bike'||state.trip||state.heat||witnesses.pending||car.airborne||car.overturned){
      notify('Stunt practice needs a car in free roam');return;
    }
    state.practice={car:roadSnapshot(car),street:fixtures.exchange(),elapsed:state.elapsed,hour:state.hour,
      mode:state.mode,waypoint:state.waypoint,follow};
    state.waypoint=state.route=state.receipt=state.departure=null;
    lineUp();
  }
  function reset(caught=false){
    if(state.service)wash.finish(false);
    if(state.practice){lineUp();return}
    if(state.trip)dispatch.cancel('');
    if(state.visit)visits.leave(true);
    const p=player();state.ride=state.fishing=null;changeSeat=null;hitTime.delete(p);
    if(state.rescue)rescue.cancel('');
    if(p.kind==='boat'&&!caught){
      if(p.flight)p.flight.paved=p.rotor||!!p.flight.homeStrip;
      [p.x,p.z,p.yaw]=p.home;p.y=p.flight?.paved?azure.earth:-.42;
      settle(p);align(p.yaw);seatCooldown=0;
      Object.assign(p.body,{x:p.x,z:p.z,a:PI-p.yaw,y:p.y});
      notify(p.rotor?'Back at '+p.flight.pad.name:p.flight?.paved?'Back on the runway':'Back at the mooring');return;
    }
    const seized=caught?encounters.caught():0;
    if(caught){
      patrol.clear(true);witnesses.clear();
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
    settle(p);fx.repair(p);if(p.kind)turnSignal(p,0,state.elapsed);
    Object.assign(p,{x:spot.x,z:spot.z,y:ground(spot.x,spot.z),yaw:spot.yaw,pace:0,swim:false});
    align(p.yaw);seatCooldown=0;fx.clear();cameraTarget=null;
    notify(caught?seized?'Caught  ·  $'+seized+' confiscated':'Caught · Back on Ocean Drive':'Back on the road');
  }
  const underPier=(x,z)=>!land(x,z)&&x>60.63&&x<99.37&&abs(z+76)<19.81;
  const footWorld={runner:true,limits,physics,roster,pursuit,boats,underPier,overlapsHull,sound,notify,time:0};
  function practiceArrival(){
    const p=state.vehicle;
    if(!p?.flight||p.rotor||state.heat||p.flight.impact)return false;
    if(boats.some(b=>b!==p&&!b.rotor&&b.flight?.paved&&b.z>161)){
      notify('An aircraft is parked on Runway 36');return false;
    }
    settle(p);
    Object.assign(p,{x:azure.x+9.5,z:477,y:36.4,speed:25.5,vy:-1.21,
      yaw:-.047,pitch:.018,airTime:6,airborne:true,rpm:2191,throttle:.31});
    Object.assign(p.flight,{paved:false,approach:false,practice:true,gear:0,climb:-1.21});
    setWaypoint(null);cameraTarget=changeSeat=null;align(p.yaw);
    sound.cue?.('count');notify('Runway 36  ·  Hold the landing control to fly the approach');
    return true;
  }
  function walk(p,dt,control){
    footWorld.time=state.elapsed;footWorld.rain=state.rain;footWorld.wet=state.wet;
    if(p.valveTime>0){
      p.valveTime=max(0,p.valveTime-dt);
      const bend=sin(PI*p.valveTime/.96);
      p.low=clamp(bend*1.68);p.lean=.18*bend;
      p.speed=p.pace=p.gait=p.vx=p.vz=0;
      if(!control.gas&&!control.brake&&!control.steer&&!p.reaction)return;
      p.valveTime=0;
    }
    const yaw=follow+state.offset;
    const input=trail.input(p,control,yaw,dt);
    const lock=state.mode!==2&&state.chase!==2&&!state.dragging&&state.looking<=0;
    stepWalker(p,dt,control,lock&&control.facing!=null?control.facing:input,footWorld);
    const manual=down('KeyQ','KeyE','KeyV')||state.dragging||neighbors.chat;
    const stopped=hypot(control.steer,control.gas-control.brake)<.11&&!p.swim&&!p.airborne;
    const talking=state.warning&&state.warning.defending?.kind!=='nudge'&&
      abs(nearAngle(p.yaw,headingTo(p,state.warning)))<1.48;
    const focus=state.rival||(stopped&&(p.gesture?.target||talking&&state.warning||state.afterHit?.actor));
    const framingTarget=focus&&!state.reduceMotion&&!manual&&state.looking<=0&&state.chase!==2&&state.mode!==2;
    framing=approach(framing,framingTarget?1:0,framingTarget?7.1:4.92,dt);
    if(state.mode!==2&&state.chase!==2)
      follow+=trail.step(p,yaw,dt,manual,focus);
    else if(state.boundary&&!state.reduceMotion&&!manual&&state.looking<=0&&
       control.gas>.3&&abs(control.steer)<.11&&!p.reaction){
      follow+=clamp(nearAngle(yaw,p.yaw)*5.4,-2.56,2.56)*dt;
    }
  }

  function setWaypoint(point){
    state.waypoint=point||null;routeTimer=0;
    state.route=navigation.describe(player(),point);
  }
  function navigate(x,z,site){
    if(state.practice||state.trip||state.rescue)return false;
    const dest=navigation.destination(x,z,site,player());
    if(!dest){notify('The low bridges block this route');return false}
    setWaypoint(dest);return true;
  }
  // A pileup can push a parked car away from its exit point. Keep the pin
  // on an accessible side of the car and preserve active waypoint identity.
  function trackParkedCar(goal){
    const car=goal.vehicle;
    if(car.x===goal.carX&&car.z===goal.carZ&&car.yaw===goal.carYaw)return;
    for(const side of new Set([goal.side,-1,1,2,0])){
      const angle=car.yaw+side*PI/2,d=car.kind==='bike'?(abs(side)===1?1.06:1.84):abs(side)===1?1.817:3.29;
      const x=car.x+sin(angle)*d,z=car.z-cos(angle)*d;
      if(!physics.clear(x,z,.371,car.y)||roster.some(c=>c!==car&&bodyContact({x,z},c,.371)))continue;
      Object.assign(goal,{x,z,carX:car.x,carZ:car.z,carYaw:car.yaw});
      if(state.waypoint?.landGoal===goal&&roadSpeed(car)<.1)setWaypoint(parkedTarget());
      break;
    }
  }
  function parkedTarget(){
    const goal=state.parked,p=player();
    if(!goal||state.trip||state.rescue)return null;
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
    if(p.flight&&(p.airborne||p.flight.paved)){
      if(dist(p,state.waypoint)<19){setWaypoint(null);notify('Over destination');return}
      state.route=airRoute(p,state.waypoint);return;
    }
    const marine=!!(p.kind==='boat'||p.swim);
    if(marine!==state.waypoint.marine){
      const target=state.waypoint;
      const next=target.diveSite?navigation.destination(target.diveSite.x,target.diveSite.z,target.diveSite,p):
        target.landGoal||(target===state.parked?parkedTarget():navigation.destination(target.x,target.z,null,p));
      if(!next){setWaypoint(null);notify('No water route through this bridge');return}
      setWaypoint(next===state.parked?next:{...next,name:target.name});
    }
    const diveSite=state.waypoint.diveSite;
    if(diveSite&&state.profile.discs&diveSite.mask){setWaypoint(null);return}
    if(!diveSite&&!state.trip&&!state.rescue&&!state.waypoint.landGoal&&dist(p,state.waypoint)<(p.kind==='boat'?11:p.kind?7.29:3.1)){
      setWaypoint(null);sound.cue?.('arrive');notify('Destination reached');return;
    }
    if(routeTimer<=0){
      state.route=navigation.describe(p,state.waypoint);
      if(state.route&&diveSite&&!p.kind&&dist(p,state.waypoint)<5.6){
        state.route.street=marine?'Dive below the flag':'Swim to the red flag';
        state.route.turn='finish';
        if(!marine){
          state.route.leg=[p,diveSite];
          state.route.distance=state.route.meters=dist(p,diveSite);
        }
      }
      if(state.waypoint.landGoal&&dist(p,state.waypoint)<14&&state.route){
        state.route.street=p.swim?'Swim ashore':'Leave the boat';
        state.route.turn='walk';
      }
      routeTimer=.125;
    }
  }
  function roadKnock(amount,side,joint){
    if(state.vehicle?.kind==='boat')return;
    sound.roadKnock?.(amount,side,joint);
    recoil.vy=clamp(recoil.vy+amount*(joint?.79:1.65),-3.5,3.5);
    if(side){
      const yaw=state.vehicle.yaw,strength=side*amount*.44;
      recoil.vx+=cos(yaw)*strength;recoil.vz+=sin(yaw)*strength;
    }
  }
  const context={collision:physics,wet:state.wet,impact:bump,contact:roadKnock,
    breakFixture:fixtures.breakFixture,wetAt:fixtures.wetAt};
  function step(dt){
    if(dt<=0)return;
    if(changeSeat){
      const duration=changeSeat.entering?.64:.59;
      const hurry=down('KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight')||abs(state.analog.x)+abs(state.analog.y)+state.analog.throttle>.12;
      changeSeat.t+=dt/(hurry?.34:duration);
      if(changeSeat.t>=1||abs(changeSeat.car.speed)>3.6)changeSeat=null;
    }
    state.elapsed+=dt;impact-=dt;seatCooldown-=dt;state.looking-=dt;state.horn-=dt;
    state.shake*=Math.exp(-8.81*dt);spring(dt);
    if(state.started&&state.dayCycle)state.hour=(state.hour+dt/62)%24;
    const p=player(),control=controls();
    limits.start(p);
    const room=state.ped&&roomAt(city,p.x,p.y,p.z);
    if(room!==state.inside){
      if(room?.kind==='diner'||room?.shop)sound.cue?.('arrive');
      state.inside=room;
    }
    state.boarding=!!changeSeat;
    shifts.step(p,dt,state.elapsed,state.visit);
    market.step(p,dt);
    lobby?.step(p,dt);
    cabins.step(p,dt);
    encounters.step(p,dt,follow+state.offset,down('KeyR'),control);
    onlookers.step(dt);boxing.step(p,dt);
    context.wet=state.wet;context.assist=state.assist;
    if(state.vehicle&&p.kind!=='boat'){
      cruiseControl(p,control,state,network,physics);
      limits.drive(p,control);
    }else if(state.vehicle)limits.sea(p,control);
    // The brake holds a parked car inside the pickup zone. A short tap of
    // the throttle or leaving the stop returns to normal reversing.
    if(state.trip?.inZone&&p.speed>=0&&p.speed<.17&&control.brake>0){
      control.brake=0;control.handbrake=true;
    }
    const serving=!!state.service;
    wash.update(p,dt,control);
    if(serving){
      if(!state.service){arm=5.61;cameraTarget=null;align(p.yaw)}
    }else if(state.ride){
      state.offset+=control.steer*dt*1.47;
      state.tilt=clamp(state.tilt+(control.brake-control.gas)*dt*.71,-.654,.32);
      if(state.elapsed>=state.ride.end)dismount();
    }else if(state.visit){
      visits.step(dt,control);
      if(state.visit.leave)leaveVisit();
    }else if(state.fishing)fishing.step(dt,control);
    else if(p.rotor)taxi.step(dt,control);
    else if(p.flight)flying.get(p).step(dt,control);
    else if(p.kind==='boat'){
      if(state.rescue?.transfer)Object.assign(control,{gas:0,brake:0,steer:0,handbrake:true});
      marineDrive(p,dt,control,boats,bump,state.rain);
    }
    else if(dispatch.transferring()){p.speed=0;p.braking=true}
    else if(state.vehicle){
      const rolled=p.overturned;
      if(p.kind==='bike')p.riderForward=p.speed;
      driveVehicle(p,control,dt,context);
      if(state.practice){rampContact(p,dt);drivetrain(p,dt);logPractice(state.practice,p,dt)}
      if(p.tumble||p.overturned){
        if(state.mode>1)state.mode=0;
        if(p.overturned&&!rolled)notify(state.practice?'T to try again · U to return':'T to recover your car');
      }
    }
    else walk(p,dt,control);
    if(!state.practice)traffic.grid.prepare();
    if(!state.practice)for(let c of roster){
      if(c.recovering){
        if(c.tip){slideCycle(c,dt,physics,state.wet,sound);continue}
        recoverVehicle(c,dt,physics,state.wet,traffic.unlock,roster);
        drivetrain(c,dt);continue;
      }
      if(c.route)traffic.update(c,dt,state.elapsed,state.ped,pursuit,state.wet);
      if(c.route||c===p)drivetrain(c,dt);
    }
    if((state.elapsed%4.351)<dt){
      const reach=dist(p,bell);
      if(reach<72)sound.buoy?.((1-reach/72)**1.34);
    }
    shipping.step(dt,state,p);
    if(tern.flight.remote&&p!==tern)taxi.step(dt);
    for(let b of boats){
      if(!b.flight||!b.airborne&&!b.flight.paved)buoyancy(b,state.elapsed,state.rain,dt,b===p,sound,p.surf?state.visit?.wave:null);
      if(b.rotor)ternRig(b,dt,b===p,state.reduceMotion);
      else if(b.flight)aircraftRig(b,dt,b===p,state.reduceMotion);
    }
    if(!state.practice){
      walkers(p,dt,state.elapsed,state.horn);
      districts(p,dt,state.horn);
      errands.step(p,dt);
      witnesses.step(dt);
      patrol.step(p,dt);collisions(p,dt);
      staffing-=dt;
      if(staffing<=0){
        staffing=27+locals()*18;
        if(!state.heat&&roster.length>40&&roster.filter(c=>c.route&&c.bar).length<8)localPatrol(218);
      }
      if(state.parked)trackParkedCar(state.parked);
      dispatch.step(p,dt);rescue.step(p,dt);if(!state.visit)updateRoute(p,dt);
    }
    neighbors.step(follow+state.offset,dt);
    if(p.kind&&p.kind!=='boat')updateSignal(p,state,sound);
    const meters=roadSpeed(p)*dt;
    if(state.repairHint&&p.damage?.engine&&roadSpeed(p)<2&&impact<-.9&&!state.trip){
      notify(garageChoices.includes(p.kind)?'Power reduced · Repair in the garage':'Power reduced · Reset to repair');
      state.repairHint=false;
    }
    if(!state.practice&&!state.ride){
      if(!p.surf)profile[p.flight&&(p.airborne||p.flight.paved)?'flight':p.kind==='boat'?'sail':p.kind?'drive':'walk']+=meters;
      if(p.kind==='bike'){
        profile.motorcycle+=meters;
        if(p.wheelRun>profile.bestWheelie){
          profile.bestWheelie=p.wheelRun;
          if(floor(p.wheelRun/10)>floor((p.wheelRun-meters)/10))state.skill.dirty=true;
        }
      }
      stunts.step(!state.trip&&p.kind&&p.kind!=='boat'?p:null,dt);
    }
    state.odometer+=meters;
    fixtures.step(dt,p);dive.step(p,dt);fx.step(dt,p,state,sound);wake.record(p,dt);
    rig.step(p,dt);
    const peek=state.vehicle?(+down('KeyE')-down('KeyQ'))*1.24:0;
    glance=state.reduceMotion?peek:approach(glance,peek,12.4,dt);
    if(p.flight&&p.airborne&&p.speed>0&&state.looking<0)follow=smoothTurn(follow,p.yaw,4.78,dt);
    if(!state.vehicle&&down('KeyQ','KeyE'))state.looking=.61;
    if(down('KeyQ')&&!state.vehicle)state.offset-=2.11*dt;
    if(down('KeyE')&&!state.vehicle)state.offset+=2.11*dt;
    if(state.ride&&!state.ride.view)state.offset=clamp(state.offset,-1.143,1.143);
    if(state.vehicle&&!state.dragging&&state.looking<0&&roadSpeed(p)>.45){
      const spin=clamp(abs(p.spinRate||0)/3);
      const guided=p.yaw-p.drift*(.41+.26*spin)+rig.view.lead;
      const close=!state.reduceMotion&&!state.mode&&!p.flight&&!p.tumble&&!p.overturned&&p.kind!=='boat';
      follow=smoothTurn(follow,guided,close?8.57-4.68*spin:6.45-3.35*spin,dt);
      state.offset=smoothTurn(state.offset,0,close?6.25:4.68,dt);
      state.tilt=approach(state.tilt,0,3.88,dt);
    }
    if(p.bail&&p===state.vehicle){
      const rider=separateRider(p);
      state.ped=rider;state.vehicle=null;changeSeat=cameraTarget=null;
      state.parked={x:p.x,z:p.z,side:-p.tip.side,name:carTitles[p.kind],kind:p.kind,marine:false,vehicle:p};
      trackParkedCar(state.parked);align(rider.yaw);
      notify('Rider down  ·  Return to the Kite to get back on');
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
      return abs(a*cos(q.yaw)+b*sin(q.yaw))<roadVehicles[q.kind].width+.076&&
        abs(a*sin(q.yaw)-b*cos(q.yaw))<halfBody(q)+.12;
    };
    function clip(q,radius,roof,test){
      if(abs(q.x-x)>limit+radius||abs(q.z-z)>limit+radius)return;
      for(let d=.096;d<limit;d+=.137){
        const height=y+dy*d;
        if(height>roof||q.kind==='boat'&&height<q.y-1.23)continue;
        if(test(q,x+dx*d,z+dz*d)){
          limit=max(.071,d-.171);break;
        }
      }
    }
    for(let b of boats)clip(b,8.41,b.y+4.47,nearBoat);
    for(let v of roster)if(v!==state.ped?.perch&&v!==state.ped?.reaction?.car)clip(v,2.9,v.y+(v.kind==='van'?2.597:v.kind==='suv'?2.031:1.68),nearCar);
    for(let v of pursuit)clip(v,2.9,v.y+1.82,nearCar);
    return limit;
  }

  function camera(dt,aspect,photo=null,k=1){
    if(state.ride){
      state.camera=wheel.camera(state.ride,renderTime(k),state.offset,state.tilt,aspect,photo,down('KeyV'));
      return state.camera;
    }
    if(state.visit){
      const actor=pose(state.ped,k);
      state.camera=visits.camera(actor,aspect,photo,k);
      if(actor.surf){state.camera.sparks=fx.sprites();state.camera.wake=wake.view(actor)}
      if(roomAt(city,...state.camera.pos))state.camera.indoor=true;
      return state.camera;
    }
    if(state.service&&!photo&&state.mode===0){
      state.camera=wash.camera(aspect);
      return state.camera;
    }
    if(state.fishing&&!photo){
      state.camera=fishing.camera(state.fishing,aspect,state.offset,state.tilt);
      return state.camera;
    }
    const oldArm=arm,oldHeight=camHeight,oldTarget=cameraTarget;
    const p=pose(player(),k),car=state.vehicle,far=state.mode===1;
    const bike=p.kind==='bike';
    const cabin=!bike&&!photo&&state.mode===3&&car&&!car.tumble&&!car.overturned&&p.kind!=='boat';
    const hood=!photo&&!p.tumble&&!p.overturned&&!p.reaction?.doll&&(state.mode===2||cabin);
    const behind=down('KeyV')?PI:0;
    const tilt=photo?photo.tilt:state.tilt;
    const travel=prevTime<0?follow:prevFollow+nearAngle(prevFollow,follow)*k;
    let yaw=photo?photo.yaw:(car&&hood?p.yaw:travel)+state.offset+behind+(behind?0:glance);
    if(!car&&!photo&&!hood&&!behind&&!state.reduceMotion)yaw+=neighbors.turn*clamp(aspect,.46,1);
    const zoom=clamp((1.48-aspect)*.65,0,.98);
    const boat=p.kind==='boat',speed=roadSpeed(p),motion=state.reduceMotion||photo?0:1;
    const reaction=p.reaction,progress=reaction?.progress||0;
    const downPose=reaction?.action==='impact'?ease01(progress/.24)*ease01((1-progress)/.38):0;
    const squat=car||p.swim?0:.36*p.low+.81*downPose+.104*sin(PI*p.landTime/.38);
    const sprint=!car&&!p.swim?p.run:0;
    let distance=car?(far?9.64:6.23)+zoom*3.89:far?5.91:3.04+zoom*.86+motion*.37*sprint;
    let height=car?(far?3.72:1.93+zoom*.54):far?2.51:1.832;
    let aim=car?(far?-.194:-.083):far?-.182:-.153;
    let center=car?1.04:(photo?.98:1.27)-squat;
    let offset=car?0:(far?.29:.46)*(1-downPose);
    if(!car){
      height-=squat*.72;
      if(!far&&!hood&&!photo&&!behind){
        height+=.193*framing;aim-=.129*framing;
        offset+=.053*framing;distance+=.083*framing;
      }
      if(reaction?.doll&&!photo){
        const q=reaction.doll.q;
        const mid=(q.hips[1]+q.chest[1])*.5-p.y;
        center=max(.35,mid);height=max(1.33,center+.83);
        aim=-.229;distance+=.72*downPose;
      }
      if(p.reaction?.car&&!photo&&!hood){
        height+=.87*downPose;aim-=.177*downPose;
      }
    }
    if(p.kind==='van'){
      distance=(far?10.65:7.35)+zoom*3.89;height=far?4.735:3.25+zoom*.52;
      center=1.438;aim=far?-.218:-.119;
    }
    if(bike){
      distance=(far?7.43:4.285)+zoom*2.33;height=far?2.775:1.76+zoom*.32;
      center=1.04;aim=far?-.176:-.11;
    }
    const runabout=boat&&p.body.g.kestrel;
    if(runabout){center=1.34;distance=(far?16.91:10.76)+zoom*4.56;height=far?6.86:4.36;aim=far?-.237:-.201}
    else if(boat){center=2.24;distance=(far?24.1:16.17)+zoom*5.44;height=far?9:6.52;aim=far?-.223:-.183}
    const depth=p.swim?ease01(p.dive/1.23):0;
    if(p.flight){
      center=1.891;distance=(far?24.7:15.638)+zoom*8.62;
      height=(far?8.764:5.872)+motion*p.pitch*7;
      aim=(far?-.261:-.225)-motion*p.pitch*.374;
    }
    if(p.swim){
      offset=.28*depth;center=mix(1.806,1.52,depth);
      height=mix(far?4.58:3.12,far?2.66:2.27,depth);
      distance=mix(distance,far?4.721:3.364,depth);
      aim=mix(-.263,-.211+motion*p.glide*.184,depth);
    }
    if(hood){
      distance=boat?-.29:cabin?.19:car?-.33:0;
      offset=0;height=boat?4.71:car?cabinHeight(p.kind)+(cabin?0:.216):p.swim?mix(2.18,1.608,depth):1.714-squat;
      aim=boat?-.202:cabin?-.146:-.067+depth*(p.glide*.277-.116);
      if(runabout){distance=.591;height=1.774;aim=-.226}
    }
    if(photo){
      distance=photo.distance;offset=0;aim=0;height=center+photo.height;
    }else if(!hood&&car){
      if(p.tumble||p.overturned){distance+=1.7;height+=.86;aim-=.113}
      distance+=motion*clamp(speed/62)*.67;
      if(!boat){
        offset+=motion*rig.view.side;
        distance+=motion*rig.view.surge;
        const grade=rig.view.grade*sin(yaw)-rig.view.gradeZ*cos(yaw);
        const acrossHill=grade*(far?.61:.71);
        height-=distance*acrossHill;
        aim+=acrossHill;
        height+=clamp((p.vy||0)*.069,-.51,.47);
        height-=motion*clamp((p.pitch-grade)*1.32,-.11,.12);
      }
      height+=min(.42,speed*.012);
      aim-=motion*min(.026,speed*.0007);
    }
    // A close following car can fill the bottom of the chase view. Look
    // over its roof, easing back down once the gap reopens. Only vehicles
    // in the line of sight affect the boom. Ignore adjacent lanes.
    if(!photo){
      if(!car||far||hood||boat||state.practice||state.reduceMotion)queueLift=0;
      else{
        const sn=sin(yaw),cs=cos(yaw);
        let rise=0;
        function clearance(v){
          if(v===car||abs(v.x-p.x)>16||abs(v.z-p.z)>16||abs(v.y-p.y)>1.83)return;
          const x=v.x-p.x,z=v.z-p.z;
          const along=z*cs-x*sn,across=abs(x*cs+z*sn-offset);
          if(along<1.23||along>distance+4||across>2.72)return;
          const margin=ease01((2.72-across)/1.32)*ease01((distance+4-along)/3.12);
          rise=max(rise,margin*clamp((v.kind==='van'?2.79:v.kind==='suv'?2.19:1.76)+v.y-p.y,.28,2.45));
        }
        for(const v of roster)clearance(v);
        for(const v of pursuit)clearance(v);
        queueLift=!cameraTarget?rise:approach(queueLift,rise,rise>queueLift?9.4:4.1,dt);
      }
    }
    if(!photo){
      // A passer-by can step between the camera and the player, especially
      // in a cafe queue. Lift over heads or an open umbrella smoothly.
      if(car||p.swim||hood||state.reduceMotion||state.practice)peopleLift=0;
      else{
        const sn=sin(yaw),cs=cos(yaw);
        let rise=0;
        for(const w of crowd){
          if(abs(w.x-p.x)>8||abs(w.z-p.z)>8||w.reaction||w.swim||w.rising<1)continue;
          const dx=w.x-p.x,dz=w.z-p.z,along=dz*cs-dx*sn;
          if(along<.22||along>distance+1.24)continue;
          const rain=hasUmbrella(w,w.seed)&&along>2.669,radius=rain?.926:.514;
          const across=abs(dx*cs+dz*sn-offset*clamp(along/distance,.45,1));
          if(across>radius+.531)continue;
          const y=personY(w)-p.y;
          if(abs(y)>1.01)continue;
          const margin=ease01((radius+.513-across)/.719)*ease01((along-.22)/.87)*ease01((distance+1.24-along)/1.29);
          const above=center+((rain?2.41:2.05)+y-center)*distance/max(1.24,along);
          rise=max(rise,margin*clamp(above-height,0,far?1.43:1.086));
        }
        peopleLift=cameraTarget?approach(peopleLift,rise,rise>peopleLift?6.45:3.78,dt):rise;
      }
    }
    let view=0;
    if(boat&&state.rescue&&!photo&&!hood&&!behind&&state.looking<=0&&abs(state.offset)<.05){
      const r=state.rescue;
      view=r.view*motion;
      const angle=-r.side*(.876+.32*ease01(r.transfer*1.79));
      yaw+=nearAngle(yaw,p.yaw+angle)*view;
      height+=(runabout?1.54:2.27)*view;
      aim-=(runabout?.149:.123)*view;
      distance+=view*(runabout?.38:1.62);
    }
    const side=offset*(aspect<.84?.68:1);
    const target=p.y+center;
    if(cameraTarget===null||photo||hood)camHeight=height+p.y;
    else camHeight=approach(camHeight,height+p.y,hood?31:car?10.96:16,dt);
    cameraTarget=p;
    let x=p.x+cos(yaw)*side,z=p.z+sin(yaw)*side,y=camHeight;
    let pitch=aim+tilt;
    if(!photo&&queueLift+peopleLift>.002){
      const before=Math.atan2(y-target,distance);
      y+=queueLift+peopleLift;pitch-=Math.atan2(y-target,distance)-before;
    }
    if(!hood&&!car&&!p.swim&&!photo){
      const length=max(.01,distance*cos(tilt)),slope=(y-.91*sin(tilt)*distance-target)/length;
      if(!oldTarget)shoulderView.reset();
      const boom=shoulderView.solve(p,target,yaw,side,slope,length,dt);
      pitch-=Math.atan(boom.slope)-Math.atan(slope);
      arm=oldTarget?min(boom.limit,approach(arm,boom.limit,7.66,dt)):boom.limit;
      distance=arm;
      x=p.x+cos(yaw)*boom.side*arm/length;
      z=p.z+sin(yaw)*boom.side*arm/length;
      const closed=clamp((1.921-arm)*.669);
      y=target+max(boom.slope*arm,.268*closed);
      pitch=mix(pitch,tilt-.21,closed);
    }else if(!hood){
      if(!photo)shoulderView.reset();
      const extension=distance*cos(tilt);
      const lift=-sin(tilt)*distance*(photo?1.:.91);
      let slope=(y+lift-target)/max(.01,extension);
      if(!boat){
        const under=shade(x,target,z,-sin(yaw),slope,cos(yaw),extension,!!photo);
        pitch+=Math.atan(slope)-Math.atan(under);slope=under;
      }
      let clip=physics.cameraDistance(x,target,z,-sin(yaw),slope,cos(yaw),extension);
      if(car&&!boat&&clip<min(4.2,extension)){
        // Lift the boom over low walls and parked equipment before
        // shortening it. A tall wall still stops the camera at its face.
        const raised=shade(x,target,z,-sin(yaw),slope+clamp((4.27-clip)*.31,0,.667),cos(yaw),extension);
        const high=physics.cameraDistance(x,target,z,-sin(yaw),raised,cos(yaw),extension);
        if(high>clip+.48){clip=high;pitch-=Math.atan(raised)-Math.atan(slope);slope=raised}
      }
      if(!car){
        const obstruction=mobileCameraLimit(x,target,z,-sin(yaw),slope,cos(yaw),clip);
        if(photo&&obstruction<min(1.73,clip)){
          // When the orbit runs into a nearby car, rise over its roof
          // instead of cutting to a close-up inside the character.
          const raised=(max(target+1.75,y+lift)-target)/max(.01,extension);
          const boom=physics.cameraDistance(x,target,z,-sin(yaw),raised,cos(yaw),extension);
          clip=mobileCameraLimit(x,target,z,-sin(yaw),raised,cos(yaw),boom);
          slope=raised;
        }else clip=obstruction;
      }
      arm=photo?clip:min(clip,approach(arm,clip,7.66,dt));
      distance=arm;
      y=target+slope*arm;
      if(!car&&!photo){
        const closed=clamp((1.921-arm)*.669);
        y=max(y,target+(p.swim?mix(.54,.074,depth):.268)*closed);
        pitch=mix(pitch,tilt-.21,closed);
      }
      if(photo)pitch=Math.atan2(target-y,max(.01,distance));
    }else{arm=distance;shoulderView.reset()}
    const shake=motion*state.shake;
    const impulse=motion*(hood?.38:1);
    const fore=sin(yaw)*recoil.x-cos(yaw)*recoil.z;
    const across=cos(yaw)*recoil.x+sin(yaw)*recoil.z;
    const bob=motion&&!car&&!p.swim&&!p.airborne?p.gait*(.009+.009*sprint)*sin(p.phase*2):0;
    const axis=hood&&car?p.yaw:yaw;
    x-=sin(axis)*distance;z+=cos(axis)*distance;
    if(view){
      const r=state.rescue;
      const k=view*.41*(1-ease01(r.transfer*1.7));
      x+=k*(r.caller.x-p.x);z+=k*(r.caller.z-p.z);
    }
    if(runabout&&hood){x+=.536*cos(p.yaw);z+=.536*sin(p.yaw)}
    if(cabin){x-=.34*cos(p.yaw);z-=.34*sin(p.yaw)}
    x+=impulse*recoil.x;z+=impulse*recoil.z;
    pitch+=motion*(fore*.104+recoil.y*.09+(car&&hood?(p.pitch||0)*(boat?-.72:.42):0));
    const afloat=p.swim||boat&&!p.airborne&&!p.flight?.paved;
    const under=afloat&&inChannel(x,z);
    let limit=depth>.01?-18:land(x,z)&&!under?physics.elevation(x,z)+.295:-.164;
    y=max(limit,y+bob+impulse*recoil.y+shake*.029*sin(state.elapsed*83));
    if(afloat&&abs(x+480)<31&&abs(z)<24){
      // Ease under the deck before the camera reaches the girder edge.
      const roof=deckLift(clamp(x+480,-16.8,16.8))-1.38;
      const y0=y;
      y=mix(y,min(y,roof),ease01((24-abs(z))/13)*ease01((31-abs(x+480))/13));
      if(!hood)pitch+=Math.atan2(y0-y,max(2.8,distance))*.86;
    }
    if(afloat&&z>349){
      const k=keyway.nearest(x,z,16.8);
      if(overWater(k)){
        const beneath=min(y,k.y-2.065),orig=y;
        y=mix(y,beneath,ease01((16.8-abs(k.v))/8));
        if(!hood)pitch+=Math.atan2(orig-y,max(2.8,distance))*.86;
      }
    }
    let submerged=0;
    if(depth>.01)({x,y,z,submerged}=diveCamera(x,y,z,p,renderTime(k),state.rain));
    let fov=photo?photo.fov:(car?1.04:.977)+motion*(car?min(.126,speed*.00238):.091*sprint)+zoom*.29;
    const firstPerson=hood&&!car&&!p.swim&&!p.reaction&&!state.fishing&&!state.ride&&!state.visit;
    if(firstPerson){
      // Keep a punch, a drink and the target in the same field of view.
      // The camera follows the player's body, with restrained head
      // motion and no snap when the strike clock ends.
      const io=state.interaction;
      const bend=io&&!io.target?.counter&&['loot','take'].includes(io.kind)?sin(PI*io.progress)**2:0;
      const reach=io?sin(PI*io.progress):0;
      const search=io?.kind==='search'?ease01(io.progress/.392)*ease01((1-io.progress)/.262):0;
      const hit=p.strike?sin(PI*clamp(p.strike.t/p.strike.duration))**2:0;
      const sip=p.consume?sin(PI*clamp(p.consume.t/p.consume.duration)):0;
      fov=1.092+motion*(.087*sprint+.026*hit)+zoom*.267;
      pitch-=.031+motion*(.105*hit+.058*reach+.072*sip+.389*bend);
      y-=.026+motion*(.041*hit+.394*bend);
      if(search){
        yaw+=motion*.872*search*nearAngle(yaw,p.yaw);
        pitch-=motion*.612*search;y-=motion*.357*search;fov+=motion*.146*search;
      }
      const lean=motion*(.077*hit+.157*bend+.029*sprint+.346*search);
      x+=lean*sin(p.yaw);z-=lean*cos(p.yaw);
    }
    if(runabout&&hood)fov=1.339+zoom*.133;
    if(p.flight&&hood){
      const seat=aircraftSeat(p);
      [x,y,z]=seat.pos;pitch=seat.pitch+tilt-.086;
      yaw+=nearAngle(p.yaw,seat.yaw);fov=1.388+zoom*.171;
    }
    if(bike&&hood){
      [x,y,z]=cycleSeat(p);
      pitch=tilt-.266+motion*clamp(p.pitch*.397,-.167,.231);
      fov=1.41+zoom*.114;
    }
    if(cabin)fov=1.274+zoom*.152+motion*min(.044,speed*.001);
    const cam={pos:[x,y,z],roll:bike&&!photo?p.roll*motion*(hood?.57:.072):p.flight&&!photo?p.roll*(hood?1:motion*.139):0,pitch:pitch+shake*.005*sin(state.elapsed*75),yaw:yaw-motion*across*.119,
      fov,submerged,firstPerson,subject:[p.x,target,p.z],speed:photo?0:speed,hideSubject:hood||(!photo&&distance<(car?2.39:.692)),
      sparks:fx.sprites(),wake:wake.view(p),pools:fixtures.pools};
    if(!car&&!photo&&!hood&&!p.swim&&!changeSeat&&!p.reaction?.doll)cam.onFootArm=distance;
    if(car&&!boat&&!photo&&!behind&&!p.tumble&&!p.overturned)
      cam.rear=rig.lens(p);
    if(cabin&&!behind)cam.cockpit={kind:p.kind,speed:p.speed,gear:p.gear,rpm:p.rpm,yaw:p.yaw,
      soap:p.soap,rinse:p.rinse,
      hour:state.hour,station:state.station,route:state.route,blink:p.blink};
    if(hood&&car&&!boat&&!bike&&!cabin&&!behind)cam.bonnet=true;
    if(hood&&bike){
      cam.helmet={kind:p.kind,speed:p.speed,gear:p.gear,rpm:p.rpm,yaw:p.yaw,
        hour:state.hour,station:state.station,route:state.route,blink:p.blink};
    }
    if(car&&!boat&&!p.tumble&&!p.overturned){
      cam.damage=p.damage;
      cam.headlamp=[p.x,p.z,sin(p.yaw),-cos(p.yaw)];
      const lamp=bike?.878:utilityBody(p.kind)?1.02:p.kind==='classic'?.664:p.kind==='sport'?.849:.79;
      cam.tailLight=[p.y+lamp,bike?.066:p.kind==='classic'?.581:.697,p.braking?1:0,p.speed<-.16?1:0];
    }
    cam.patrol=pursuit.some(c=>c.responding&&dist(c,p)<16)?1:0;
    if(changeSeat&&changeSeat.from.pos&&!photo){
      const {from,t}=changeSeat,k=t*t*(3-2*t);
      cam.pos=cam.pos.map((v,i)=>mix(from.pos[i],v,k));
      cam.yaw=from.yaw+nearAngle(from.yaw,yaw)*k;
      cam.pitch=mix(from.pitch,cam.pitch,k);
    }
    if(photo){arm=oldArm;camHeight=oldHeight;cameraTarget=oldTarget}
    cam.indoor=!!roomAt(city,...cam.pos);
    state.camera=cam;return cam;
  }

 function hasUmbrella(c,seed){
   return state.rain>.47&&seed>0&&seed<80&&c.moving!==undefined&&!c.visitHome&&!c.runner&&
     !c.lobby&&!(c.errand&&roomAt(city,c.x,c.y,c.z))&&!c.hello&&!c.talking&&!c.flee&&!(c.run>.38)&&((seed*173)%11<4)&&!c.pose&&
     (!c.walk||!['sand','beach'].includes(c.walk.kind));
 }
 function scene(k=1){
   const active=player();
   let p=pose(active,k),hidden=state.camera.hideSubject??(state.mode===2),out=objects.slice();
   const waterTime=renderTime(k);
   optic.a=waterTime*gannet.spin;
   marker.y=-.42+swell(bell.x,bell.z,waterTime,state.rain);
   marker.motion[2]=.104*sin(waterTime*1.362)*(.433+state.rain);
   marker.motion[3]=.127*sin(waterTime*1.907+.913)*(.54+state.rain);
   out.push(marker);buoys(out,p,waterTime,state.rain);
   visibleDoors(out,city.rooms,p,state.camera.pos,pursuit,errands.legs);
   pinball(p,state.visit,out,waterTime,k);
   wash.draw(out,p,getG);
   fixtures.draw(out,p);approachLights(out,getG,p);
   for(const b of boats){
     const t=pose(b,k);
     b.body.self=b===active;b.body.x=t.x;b.body.z=t.z;b.body.y=t.y;b.body.a=PI-t.yaw;
     if(b.crew||b.flight)out.push(b.body);
     const part=(shape,range=104)=>{
       const obj=baseObject(shape,t.x,t.z,PI-t.yaw,t.y,5,range);
       obj.motion=b.body.motion;obj.self=b===active;out.push(obj);return obj;
     };
     if(b===active&&state.rescue?.stage==='return'&&!state.rescue.transfer){
       const rider=state.rescue.seed;
       part(getG('rescued '+rider+!!b.body.g.kestrel,g=>passengerAboard(g,rider,b.body.g.kestrel)));
     }
     if(b.crew&&dist(b,p)<112){
       if(b.body.g.kestrel)part(getG('captain'+b.crew,g=>person(g,b.crew,0,0,'helm')));
       else for(let side of [-1,1])
         part(getG('cruise guest'+b.crew+':'+side,g=>passengerAboard(g,b.crew+side,false,side)));
     }
     if(b.rotor){
       ternParts(b,part,getG,b===active,b===active&&hidden,state.reduceMotion);
       continue;
     }
     if(b.flight){
       if(b.flight.gear>.002||b.flight.paved||b.airborne){
         const wheels=part(getG('Petrel wheels',landingWheels),124);
         wheels.motion=[b.flight.spin,b.flight.gear,t.pitch,t.roll];
       }
       const pane=part(getG('plane windshield',g=>sculpture(g,petrelMeshes.glass)),270);
       pane.decal=pane.transparent=true;
       const dials=part(getG('petrel instruments',flightDials),48);
       dials.vehicle=[clamp(t.speed/41),clamp((t.y+.42)/143),clamp(.5+t.vy*.034),clamp(t.rpm/2840)];
       if(b===active){
         part(getG(hidden?'pilot hands':'pilot',g=>{
           person(g,0,0,0,'aviator');if(hidden)g.n=g.helmTorso;
         }));
         if(!state.reduceMotion){
           const arc=part(getG('prop sweep',propSweep),73);
           arc.decal=arc.transparent=true;arc.vehicle=b.body.vehicle;
         }
       }
       continue;
     }
     if(!b.body.g.kestrel)continue;
     const pane=part(getG('runabout windscreen',g=>sculpture(g,fleetMeshes.glass)),190);
     pane.decal=pane.transparent=true;
     if(b===active){
       part(getG(hidden?'skipper arms':'skipper',g=>{
         person(g,0,0,0,'helm');
         if(hidden)g.n=g.helmTorso;
       }));
     }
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
     shell.damage=p.damage;shell.cabin=shell.self=true;shell.finish=paintFinish(paint);
     shell.motion=new Float32Array([state.rain&&!state.reduceMotion?1:0,p.patch?clamp(p.rack*3.14,-1.38,1.38):(p.steer||0)*1.15,0,0]);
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
   const closed=state.practice;
   if(state.practice){
     const {x,z}=stuntDeck;
     out.push(baseObject(getG('practice ramp',practiceDeck),x,z,0,ground(x,z),17,165));
   }
   for(let item of closed?[active]:roster.concat(pursuit)){
     if(dist(item,p)>195)continue;
     const c=pose(item,k);
     if(c.kind==='bike'){
       if(item!==active||!hidden||state.camera.helmet)
         drawCycle(c,item===active,!!state.camera.helmet,out,getG,item!==active);
       continue;
     }
     const vela=c.kind==='sport'&&(item===active||dist(c,p)<23||changeSeat?.car===item);
     c.body.self=c===p;
     c.shadow.alpha=c.airborne?clamp(.91-.211*(c.y-ground(c.x,c.z)),.095,.91):.91;
     c.body.vehicle[0]=c.braking?1:0;
     c.body.vehicle[1]=+(!c.overturned&&(!!c.route||c===p||!!c.bar));
     c.body.vehicle[2]=0;
     c.body.finish=paintFinish(c.color);
     c.body.blink=c.bell?cabins.lamp(c,renderTime(k)):visibleSignal(c,renderTime(k),item===active,state.route);
     c.body.reverse=c.speed<-.16;
     const passengerDoor=state.trip?.open&&item===active;
     const unitDoor=c.walker&&c.walker.exit<1;
     const curbDoor=c.curb?.open,search=c.searchDoor;
     if(search?.open||curbDoor||unitDoor||(changeSeat?.car===item||passengerDoor)&&!hidden){
       const side=search?search.side:curbDoor?1:unitDoor?c.walker.side:passengerDoor?1:changeSeat.side;
       const open=search?.open||curbDoor||(unitDoor?sin(PI*c.walker.exit):passengerDoor?state.trip.open:sin(PI*changeSeat.t));
       const x=side*roadVehicles[c.kind].width,z=c.kind==='classic'?-.719:-.827;
       c.body.vehicle[2]=open;c.body.vehicle[3]=side;
       if(!vela){
         const door=getG('door'+c.kind+c.color+side,g=>doorGeometry(g,c.kind,c.color,side));
         const frame=baseObject(door,c.x+x*cos(c.yaw)-z*sin(c.yaw),c.z+x*sin(c.yaw)+z*cos(c.yaw),
           -c.yaw+side*open*1.041,c.y,2.12,64);
         frame.finish=c.body.finish;out.push(frame);
       }
     }
     const rack=c.patch||c.route?c.rack:(c.steer||0)*.43;
     c.body.motion.set([c.spin||0,rack,c.pitch||0,c.roll||0]);
     c.body.wheels=c.wheelPhase;
     const toe=c.body.toe??=new Float32Array(2);
     const turning=Math.tan(rack),track=(roadVehicles[c.kind].width-.145)/roadVehicles[c.kind].axle;
     toe[0]=Math.atan(turning/(1+track*turning));
     toe[1]=Math.atan(turning/(1-track*turning));
     if((vela||c.kind==='classic')&&(item!==active||!hidden)){
       const detail=g=>{
         const o=baseObject(g,c.x,c.z,-c.yaw,c.y,3,155);
         o.self=c.body.self;o.motion=c.body.motion;out.push(o);
         return o;
       };
       const glass=detail(vela?getG('Vela glass',velaGlass):getG('Cielo glass',cieloGlass));
       if(vela)glass.vehicle=c.body.vehicle;
       glass.damage=c.damage;glass.decal=glass.transparent=true;
       if(item===active&&!changeSeat||item.route){
         const seed=item===active?0:item.driverSeed||9;
         function occupant(name,seed,seat){
           const o=detail(vela?getG('Vela '+name+seed,g=>velaOccupant(g,seed,seat)):
             getG(name+seed,g=>person(g,seed,0,0,seat)));
           if(item===active){
             const surge=sin(c.yaw)*recoil.x-cos(c.yaw)*recoil.z;
             const sway=cos(c.yaw)*recoil.x+sin(c.yaw)*recoil.z;
             const rider=seat==='passenger',load=state.reduceMotion?0:rider?1:.56;
             const guard=rider&&state.trip?.delay>0?ease01(state.trip.delay/.36):0;
             o.motion=new Float32Array([0,c.body.motion[1],
               c.pitch-clamp(surge*.79+(c.surge||0)*load+.041*guard,-.137,.137),
               c.roll-clamp(sway*.81+(c.sway||0)*load,-.097,.097)]);
           }
         }
         occupant('Convertible driver ',seed,'drive');
         const rider=item===active?state.trip?.stage==='driving'&&state.trip.seed:item.passengerSeed;
         if(rider)occupant('Passenger ',rider,'passenger');
       }
     }
     for(let o of [c.body,c.shadow,c.bar]){
      if(!o)continue;
      o.x=c.x;o.z=c.z;o.a=-c.yaw;o.y=o===c.shadow?ground(c.x,c.z)+.035:c.y;
      if(o===c.shadow){
        const road=onParkway(c.x,c.z),gradient=road?keyGrade(road):null;
        const grade=onSpan(c.x,c.z)?deckGrade(c.x+480):gradient?.x||0;
        const cross=gradient?.z||0;
        if(grade||cross)(o.motion??=new Float32Array(4)).set([0,0,
          grade*sin(c.yaw)-cross*cos(c.yaw),grade*cos(c.yaw)+cross*sin(c.yaw)]);
        else o.motion=null;
      }
      if(o===c.bar){
        const i=c.responding?patrolLights(state.elapsed,c.serial):0;
        o.g=getG('bar'+i,g=>bar(g,i));o.motion=c.body.motion;o.mesh=null;
      }
      if(item!==state.vehicle||!hidden||o===c.shadow){
        if(vela&&o===c.body)o={...o,g:getG('Vela '+c.color,g=>velaGT(g,c.color))};
        else if(o===c.body&&c.kind!=='sport'&&o.vehicle[2]>.063&&dist(p,c)<28){
          const side=o.vehicle[3],source=o.g;
          const g=getG('open '+c.kind+c.color+side,g=>openCabin(g,source,c.kind,side));
          o={...o,g,vehicle:[o.vehicle[0],o.vehicle[1],0,0]};
        }
        out.push(o);
      }
     }

   }
   characters.begin(state.camera.pos||[p.x,0,p.z],renderTime(k));
   function human(c,seed,yaw,phase,pace,y,action='walk'){
     if(neighbors.chat?.actor===c&&neighbors.chat.guest){c=neighbors.chat.guest;yaw=c.yaw;action='gait'}
     const crowdReaction=c.watching;
     if(crowdReaction&&crowdReaction.t>=0&&!c.calling&&!c.reaction&&!c.defending&&!c.threat){
       action=crowdReaction.type;pace=0;
       phase=TAU*clamp(crowdReaction.t/crowdReaction.span);
       if(action==='approach'){phase=c.motion;action='walk';pace=1}
     }
     if(c.calling&&!c.reaction){
       action=c.pose==='dine'||c.pose==='observe'?'phoneSeat':'phone';
       phase=(c.calling.elapsed*2.41)%TAU;pace=0;
     }
     const doll=c.reaction?.doll;
     const umbrella=action==='gait'&&hasUmbrella(c,seed);
     const fold=umbrella&&!p.kind&&!p.swim?ease01((3.624-dist(c,p))/1.614):0;
     const g=doll?ragMesh(doll,c):characters.pose(c,seed,phase,pace,action,umbrella,fold);
     const o=baseObject(g,c.x,c.z,doll?0:-yaw,y,2,87);o.self=!seed;
     if(!seed&&state.camera.firstPerson&&g.headStart)o.firstPerson=true;
     if(!doll&&state.camera.onFootArm!=null){
       const alpha=shoulderOpacity(state.camera,o,!seed);
       if(alpha<.999)o.lensAlpha=alpha;
     }
     if(c.swim&&c.dive>.042){
       const pitch=c.glide;
       o.motion=[0,0,pitch,0];o.sub=true;
       o.y+=.936*(1-cos(pitch));o.x+=.936*sin(pitch)*sin(yaw);o.z-=.936*sin(pitch)*cos(yaw);
     }
     out.push(o);
     if(y<-.5||c.perch||c.pool)return;
     const fallen=action==='impact';
     const feet=getG(fallen?'prone':'feet',g=>g.plane(0,0,1.14,fallen?2.46:.88,0,'_#221e2b'));
     const sh=baseObject(feet,c.x,c.z,-yaw,(!seed&&state.visit?.kind==='pool'?mirageSite.deck+.067:physics.elevation(c.x,c.z))+.044,2,70);
     const contact=clamp(1-(y-sh.y)*.84,.1,1);
     sh.alpha=contact*(fallen?.46:g.soles?.186:.315);
     sh.flat=sh.decal=true;out.push(sh);
     if(g.soles)for(const f of g.soles){
       // The daylight pass casts the whole silhouette. Add only a very
       // short contact shadow beneath the foot that carries the weight.
       if(f.height>.277)continue;
       const x=c.x+f.x*cos(yaw)-f.z*sin(yaw),z=c.z+f.x*sin(yaw)+f.z*cos(yaw);
       const sole=getG('sole',g=>g.plane(0,0,.316,.534,0,'_#231d29'));
       const foot=baseObject(sole,x,z,-yaw,physics.elevation(x,z)+.038,.38,23);
       foot.flat=foot.decal=true;foot.alpha=.51*contact*(1-ease01(f.height/.277));out.push(foot);
     }
   }
   function contactPhase(a){
     const phase=a.t<a.contact?.392*a.t/a.contact:.392+.608*(a.t-a.contact)/(a.duration-a.contact);
     return TAU*clamp(phase);
   }
   function walker(c,seed){
     const r=c.reaction,y=seed&&!r&&!c.staff&&!c.shallows?physics.elevation(c.x,c.z):c.y;
     if(r)human(c,seed,c.yaw,r.progress*TAU,0,y,r.action);
     else if(c.rising<1&&c.visitHome)human(c,seed,c.yaw,c.rising*TAU,0,y,c.visitHome.pose==='rest'?'unfold':'stand');
     else if(c.training&&!c.defending&&!c.threat&&!c.calling){
       const a=c.training;
       if(a.idle)human(c,seed,c.yaw,state.elapsed*4.67,0,y,'guard');
       else human(c,seed,c.yaw,contactPhase(a),a.side,y,a.hook?'hook':'cross');
     }
     else if(c.strike||c.counter){
       const a=c.strike||c.counter;
       human(c,seed,c.yaw,contactPhase(a),a.side,y,a.hook?'hook':c.counter||state.rival?'cross':'punch');
     }else if(c.gesture){
       const g=c.gesture;
       human(c,seed,c.yaw,clamp(g.t/g.duration)*TAU,0,y,g.action);
     }else if(c.defending&&c.defending.phase!=='fight'){
       const d=c.defending;
       human(c,seed,c.yaw,clamp(d.age/1.357)*TAU,0,y,d.phase==='truce'?'truce':'warn');
     }else if(c.defending||c.stance&&!c.crouch)human(c,seed,c.yaw,state.elapsed*4.67,0,y,'guard');
     else if(c.threat){
       const a=c.threat;
       human(c,seed,c.yaw,a.progress*TAU,0,y,a.kind==='till'?'drawer':'hands');
     }else if(!seed&&c.consume)human(c,seed,c.yaw,clamp(c.consume.t/c.consume.duration)*TAU,0,y,'refresh');
     else if(!seed&&state.interaction){
       const a=state.interaction;
       human(c,seed,c.yaw,a.progress*TAU,0,y,
         a.kind==='search'?'rummage':a.kind==='mug'||a.kind==='till'?'demand':
         a.kind==='shelf'||a.target?.counter?'reach':'pickup');
     }
     else if(c.dodge>0)human(c,seed,c.yaw,(1-c.dodge/.55)*TAU,1,y,'dodge');
     else if(c.parcel&&!c.activity)human(c,seed,c.yaw,c.motion,1,y,'carry');
     else if(c.activity){
       const a=c.activity;
       human(c,seed,c.yaw,clamp(a.elapsed/a.duration)*TAU,0,y,a.kind);
     }
     else if(c.swim&&!c.wading)human(c,seed,c.yaw,c.pace||c.dive>.317?c.phase:state.elapsed*1.32,c.dive>.317?1:c.pace,y,'swim');
     else if(c.airborne)human(c,seed,c.yaw,clamp(.5-c.vy/11.66)*TAU,0,y,'jump');
     else human(c,seed,c.yaw,seed?(c.motion??c.phase):c.phase,0,y,'gait');
   }
   if(changeSeat&&!hidden){
     const {car,side,t,entering,x,z}=changeSeat;
     const move=entering?1-t:t,k=ease01((move-.105)/.78);
     const sn=sin(car.yaw),cs=cos(car.yaw);
     const coupe=car.kind==='sport';
     const width=side*mix(coupe?.401:.413,1.73,k),along=(coupe?.203:.183)*(1-k);
     const finish=ease01((move-.58)/.42);
     const personAt={x:mix(car.x+width*cs-along*sn,entering?x:p.x,finish),
       z:mix(car.z+width*sn+along*cs,entering?z:p.z,finish)};
     const yaw=car.yaw+side*sin(k*PI)*1.23;
     if(coupe||move>.035||car.kind==='classic')human(personAt,0,yaw,move*TAU,side,
       car.y-(coupe?.52:.49)*(1-ease01((move-.21)/.56)),coupe?'coupeSeat':'seat');
   }else if(state.visit){
     if(state.visit.kind==='surf')surfRider(state.visit,p,out,human,getG,hidden);
     else if(!hidden&&state.visit.seat)seatedModel(state.visit,p,human,renderTime(k));
     else if(!hidden&&state.visit.kind==='pool'){
       if(p.pool)human(p,0,p.yaw,p.pace?p.phase:state.elapsed*1.32,p.pace,p.y,'swim');
       else walker(p,0);
     }else if(!hidden)human({...p,perch:true},0,p.yaw,0,0,p.y,'idle');
   }else if(state.fishing)fishing.draw(out,human,getG,renderTime(k));
   else if(state.ped&&(!hidden||state.camera.firstPerson&&!changeSeat))walker(p,0);
   if(!closed)for(const unit of pursuit){
     if(!unit.walker||dist(unit.walker,p)>89)continue;
     const w=pose(unit.walker,k);
     if(w.exit>=1){walker(w,w.seed);continue}
     const r=ease01((w.exit-.1)/.8),width=w.side*mix(.413,1.88,r);
     const loc={x:unit.x+width*cos(unit.yaw),z:unit.z+width*sin(unit.yaw)};
     human(loc,w.seed,unit.yaw+w.side*sin(PI*r)*1.23,w.exit*TAU,w.side,
       unit.y-.49*(1-ease01((w.exit-.19)/.58)),'seat');
   }
   if(!closed)dive.draw(out,p,getG,renderTime(k),state.camera);
   if(state.rescue)drawRescue(state.rescue,p,out,getG,human,renderTime(k),state.rain);
   if(!closed){
     const time=renderTime(k);
     errands.doors(out,human,p);
     coastalVisitors(p,time,guests,state.bathers,human,state.rain,p.surf?state.visit?.wave:null);
     shifts.draw(p,human,time);

     wheel.occupants(p,time,state.ride,human);
   }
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
     if(passenger&&dist(passenger,p)<87&&((passenger.bend||0)<.849||p.kind==='sport')){
       const coupe=p.kind==='sport';
       const y=ground(passenger.x,passenger.z)-(coupe?.52:.493)*(passenger.bend||0);
       if(passenger.bend)human(passenger,ticket.seed,p.yaw+sin(PI*passenger.bend)*1.23,
         (1-passenger.bend)*TAU,1,y,coupe?'coupeSeat':'seat');
       else human(passenger,ticket.seed,passenger.yaw,passenger.pace?passenger.phase:state.elapsed*1.176%TAU,
         passenger.pace||0,y,passenger.pace?'walk':'wave');
     }
   }
   if(state.departure){
     const a=state.departure;
     human(a,a.seed,a.yaw,a.phase,1,ground(a.x,a.z));
   }
   if(!closed){
     boxing.draw(out,p);market.draw(out,p,getG,walker);
     lobby?.draw(out,p,getG,walker);
     streetDrops(state,p,out,getG,renderTime(k));
   }
   if(!closed&&state.call){
     const w=state.call.witness;
     if(dist(w,p)<37){
       const y=eyeLevel(w)+(vehicleWitness(w)?1.133:.733)+(state.reduceMotion?0:.037*sin(5*state.elapsed));
       out.push(baseObject(getG('caller',phoneBeacon),w.x,w.z,-(state.camera.yaw??p.yaw),y,.774,39));
     }
   }
   if(!closed)for(let actor of crowd)if(dist(actor,p)<85){
     walker(pose(actor,k),actor.seed);
   }
   return out
 }
  function changeWeather(index){
    state.weather=index;state.wet=[.57,0,1][index];state.rain=index===2?1:0;
  }
  function action(code){
    state.started=true;
    if(state.service){
      if(code==='KeyF'){wash.finish(false);align(player().yaw);return}
      if(code==='KeyC'){
        state.mode=state.mode===0?3:0;cameraTarget=null;
        notify(state.mode?'Driver’s seat':'Wash camera');return;
      }
      if(['KeyU','KeyX','KeyZ'].includes(code))return;
    }
    if(code==='KeyJ'){
      if(!changeSeat)encounters.strike(follow+state.offset);
      return;
    }
    if(code==='KeyH'&&state.ped&&!changeSeat&&encounters.spar(follow+state.offset))return;
    if(code==='KeyF'&&state.ped&&encounters.buy())return;
    if(encounters.busy&&['KeyF','KeyH','KeyX','KeyZ'].includes(code))return;
    if(code==='KeyF'&&state.vehicle&&wash.start()){state.mode=0;return}
    if(state.visit&&['KeyX','KeyZ','KeyC','KeyU','KeyH'].includes(code)){
      visits.action(code);return;
    }
    if(state.fishing&&['KeyX','KeyZ','KeyC','KeyU'].includes(code)){
      if(code==='KeyC'){
        state.fishing.view=1-state.fishing.view;state.offset=state.tilt=0;
      }
      return;
    }
    if(code==='KeyU'){
      if(state.ped&&!state.ride&&!changeSeat)encounters.provoke(follow+state.offset);
      else practice();
      return;
    }
    if(code==='KeyN'){
      state.slow=!state.slow;
      notify(state.slow?'Slow motion · ¼ speed':'Normal speed');return;
    }
    if(code==='KeyZ'&&state.ped&&!state.ped.reaction&&!state.ped.swim&&!state.ride&&!changeSeat){
      const p=state.ped;
      if(state.mode===2)state.mode=0;
      beginFall(p,null,{nx:sin(p.yaw),nz:-cos(p.yaw),closing:0,u:0,lift:p.airborne?0:p.speed>4?1.85:.19});
      return;
    }
    if(code==='KeyF'&&dive.collect(state.ped))return;
    if(code==='KeyF'&&state.rescue){rescue.interact();return}
    if(code==='KeyF'&&!fixtures.turnOff(state.ped))enter();
    if(state.vehicle&&player().kind!=='boat'&&['Comma','Period','KeyX'].includes(code)){
      const c=player(),side=code==='KeyX'?2:code==='Comma'?-1:1;
      turnSignal(c,c.indicator===side?0:side,state.elapsed);
      if(side===2)notify(c.indicator?'Hazard lights on':'Hazard lights off');
      return;
    }
    if(code==='KeyX'&&state.ped&&!state.ride&&!state.ped.swim&&!state.ped.airborne&&!state.ped.reaction){
      state.ped.crouch=!state.ped.crouch;
    }
    if(code==='KeyC'&&state.ride){
      state.ride.view=1-state.ride.view;
      state.offset=state.tilt=0;
      notify(state.ride.view?'Wheel camera':'Skyline camera');return;
    }
    if(code==='KeyC'){
      if(player().tumble||player().overturned||player().reaction?.doll){
        state.mode=state.mode?0:1;return;
      }
      prevTime=-1;
      if(!state.vehicle){follow+=state.offset;trail.reset();shoulderView.reset()}
      state.mode=(state.mode+1)%(state.vehicle&&player().kind!=='boat'&&player().kind!=='bike'?4:3);state.tilt=state.offset=0;
      if(state.vehicle)follow=player().yaw;
      notify(['Chase camera','Wide camera',player().flight?'Flight deck':state.vehicle?.kind==='boat'?'Deck camera':state.vehicle?.kind==='bike'?'Helmet camera':state.vehicle?'Hood camera':'First person','Driver’s seat'][state.mode]);
    }
    if(code==='KeyH'&&state.vehicle){sound.horn?.();state.horn=.82}
    else if(code==='KeyH'&&!changeSeat){
      if(!encounters.apologize(state.ped)&&!state.rival)neighbors.ask(follow+state.offset,encounters.recognize);
    }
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
  const guide=travelGuide({s:state,physics,player,board:boardVehicle,practiceArrival,wash,navigate,
    enter(){seatCooldown=0;enter()},
    arrive(p){
      changeSeat=cameraTarget=null;state.receipt=state.departure=null;
      settle(p);align(p.yaw);seatCooldown=0;fx.clear();setWaypoint(null);
      state.inside=state.ped&&roomAt(city,p.x,p.y,p.z);
      state.started=true;state.slow=false;
    }});
  return {state,key,action,player,step,scene,camera,closest,reset,down,controls,network,navigation,guide,boxing,onlookers,
    physics,limits,patrol,witnesses,encounters,market,errands,lobby,neighbors,wash,dispatch,rescue,dive,fishing,visits,taxi,practiceArrival,fixtures,navigate,setWaypoint,parkedTarget,repaint,changeModel,changeWeather,snapshot,renderTime,rideAvailable};
}
