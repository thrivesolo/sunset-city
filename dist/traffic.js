'use strict';
// Traffic travels on directed lanes. Each junction is traversed with a quadratic
// curve tangent to both lanes, rather than a snap rotation at a corner.
function crossesWalk(route,column,junction,side){
  return route.b.x===column&&route.b.z===junction&&
    (Math.sign(route.a.x-column)===side||Math.sign(route.c.x-column)===side);
}
// A damaged car waiting at a light is still traffic. Only a settled wreck
// outside the traffic stream, or one resting on its roof, is safe to pass.
function stationaryWreck(c){
  return (c.overturned||c.tip||c.damage&&(!c.route||c.recovering))&&!c.airborne&&
    abs(c.speed||0)+abs(c.lateral||0)+abs(c.spinRate||0)<.18;
}
// The lamp, dash arrows and flasher relay share one clock. A manual turn
// cancels after the wheel unwinds. Hazards stay on if the driver gets out.
const flasherPeriod=.774;
function turnSignal(c,side,time,automatic=false){
  c.indicator=side;c.signalStart=time;c.swept=false;c.signalYaw=c.yaw;
  c.autoHazard=automatic;
}
function visibleSignal(c,time,active=false,route=null){
  let side=c.indicator||0;
  if(c.curb&&!c.recovering){
    const phase=c.curb.phase;
    side=phase==='pulling'?1:phase==='merging'||phase==='waiting'?-1:2;
  }else if(c.route&&!c.recovering){
    const r=c.route;
    const remaining=r.inlet.l-r.along;
    side=r.pass?(r.along<r.pass.at-6?1:r.along>r.pass.at+4?-1:0):remaining<31?r.turn:0;
  }else if(!side&&active&&route&&!route.curve&&route.distance<32){
    side=route.turn==='left'?-1:route.turn==='right'?1:0;
  }
  if(!side)return 0;
  const start=c.indicator?c.signalStart:c.route?-c.route.v*.314:0;
  return (time-start+flasherPeriod)%flasherPeriod<.393?side:0;
}
function updateSignal(c,s,sound){
  const time=s.elapsed;
  if(c.indicator===2){
    if(c.autoHazard&&roadSpeed(c)>6.72&&time-c.signalStart>3.42)turnSignal(c,0,time);
  }else if(c.indicator){
    const travel=c.indicator*nearAngle(c.signalYaw,c.yaw);
    if(travel>.461)c.swept=true;
    if(c.swept&&abs(c.rack)<.036||time-c.signalStart>13.8&&roadSpeed(c)>3.7)
      turnSignal(c,0,time);
  }
  const lamps=visibleSignal(c,time,true,s.route);
  if(lamps!==c.blink&&(lamps||c.blink))sound.indicator?.(!!lamps);
  c.blink=lamps;
}
// Hold-to-cruise gives keyboard players a partial throttle. It only manages
// the pedals on city streets. On the parkway we can follow a continuous
// lane until the exit. Moving the steering control always takes priority.
function cruiseControl(car,input,s,network,physics){
  const hold=car.cruiseHold;
  car.cruise='';car.cruiseHold=false;car.cruiseTarget=0;
  if(!input.fast||input.brake>.01||input.handbrake||s.practice||
     car.airborne||car.overturned||car.tumble||car.speed<-.18||s.heat)return;
  const speed=max(0,car.speed),sn=sin(car.yaw),cs=cos(car.yaw),cfg=roadSpec(car);
  const road=roadSurface(car.x,car.z),limit=road==='asphalt'?15.65:road==='sand'?6.2:7.8;
  let target=limit-abs(input.steer)*max(0,limit-8.55),message='Cruise';
  const bend=!input.steer&&onParkway(car.x,car.z);
  let assist=0;
  if(bend&&abs(bend.v)<5.16){
    const dot=sn*bend.dx-cs*bend.dz;
    if(abs(dot)>.835){
      assist=Math.sign(dot);
      input.steer=keySteering(car,bend,assist,2.47*assist);
      message='Lane assist';
    }
  }
  const horizon=max(42,speed*speed/10+speed*.52+10);
  function ahead(gap,lead,why){
    const free=max(0,gap-max(0,speed-lead)*.24);
    const desirable=min(lead+free*1.46,sqrt(lead*lead+9.76*free));
    if(desirable<target){target=desirable;message=why}
  }
  const alongX=abs(sn)>.953,alongZ=abs(cs)>.953;
  if(alongX||alongZ)for(const n of network.nodes){
    const dx=n.x-car.x,dz=n.z-car.z;
    const cross=alongX?abs(dz):abs(dx),dist=alongX?dx*Math.sign(sn):-dz*Math.sign(cs);
    if(cross>9.15||dist<15.22||dist>horizon+17||!signalAt(n.x,n.z))continue;
    const colour=signalState({x:n.x,z:n.z,axis:alongX?'x':'z'},s.elapsed);
    const clear=dist-16.28;
    if(colour===0||colour===1&&clear>speed*speed/15+speed*.23)ahead(clear,0,'Signal');
  }
  for(const other of s.roster){
    if(other===car||abs(car.x-other.x)>horizon||abs(car.z-other.z)>horizon||abs(other.y-car.y)>1.46)continue;
    const dx=other.x-car.x,dz=other.z-car.z;
    const d=dx*sn-dz*cs;
    if(d<.08||d>horizon)continue;
    const side=dx*cs+dz*sn;
    const delta=other.yaw-car.yaw,alignment=cos(delta),across=sin(delta);
    const extent=cfg.width+roadVehicles[other.kind].width*abs(alignment)+halfLength*abs(across)+.215;
    const lead=other.speed*alignment;
    const look=clamp((d-3)/max(1,speed-lead),0,1.72);
    const future=side+other.speed*across*look;
    if(abs(side)>extent&&abs(future)>extent&&future*side>0)continue;
    ahead(d-5.97-clamp(lead,0,speed)*.72,max(0,lead),'Following');
  }
  for(const w of s.crowd){
    const dx=w.x-car.x,dz=w.z-car.z;
    const d=dx*sn-dz*cs;
    if(d<0||d>horizon)continue;
    const side=dx*cs+dz*sn;
    const walk=side+(w.crossing?w.dir*sn*w.pace*clamp(d/max(speed,2),0,2):0);
    if(min(abs(walk),abs(side))<1.93||side*walk<0)ahead(d-4.3,0,'Crossing');
  }
  // Slow at a shoreline or building that closes off a street. Aim along
  // the nose, leaving steering and the choice of street to the player.
  for(let d=2.46;d<min(horizon,74);d+=1.15){
    const s=assist&&bend.s+d*assist;
    const probe=assist&&s>7&&s<keyway.total-7?keyway.point(s,mix(bend.v,2.47*assist,clamp(d/17))):
      {x:car.x+sn*d,z:car.z-cs*d,y:car.y};
    if(!physics.clear(probe.x,probe.z,cfg.width,probe.y)){
      ahead(d-3.62,0,'Obstacle');break;
    }
  }
  if(s.trip&&!s.trip.transfer){
    const q=s.trip.stage==='pickup'?s.trip.from:s.trip.to;
    const dx=q.x-car.x,dz=q.z-car.z,remaining=dx*sn-dz*cs;
    if(remaining>-2.4&&abs(dx*cs+dz*sn)<4.24)ahead(remaining,0,'Curb stop');
  }
  const error=target-speed;
  car.cruise=message;car.cruiseTarget=target;
  input.gas=clamp((error*2.4+.18+.00071*speed*speed+compounds[road].drag)/
    (cfg.thrust*(1-.61*clamp(speed/cfg.top)**1.58)),0,.52);
  input.brake=clamp((-error*4.73-.19)/cfg.braking,0,1);
  // Keep the car on its brakes while stopped. The walking speed
  // prediction changes as we slow down, so use a higher release threshold.
  if(target<(hold?1.1:.43)&&speed<.39){
    input.gas=input.brake=0;input.handbrake=true;
    car.cruiseHold=true;car.cruiseTarget=0;
  }
}

// Sample the parameter of a quadratic corner by metres travelled, not by
// Bezier parameter. Constant throttle should not cause a mid-turn slowdown.
const cornerTable=(()=>{
  const table=new Float64Array(65);
  let x=0,z=0,length=0;
  for(let i=1;i<=64;i++){
    const t=i/64,u=2*t-t*t,v=t*t;
    length+=hypot(u-x,v-z);table[i]=length;x=u;z=v;
  }
  const times=new Float32Array(65);
  for(let i=1,j=1;i<=64;i++){
    const d=length*i/64;
    while(j<64&&d>table[j])j++;
    times[i]=(j-1+(d-table[j-1])/(table[j]-table[j-1]))/64;
  }
  return times;
})();
function cornerTime(t){
  const x=clamp(t)*64,i=min(63,floor(x));
  return mix(cornerTable[i],cornerTable[i+1],x-i);
}
// A simple broad phase shared by drivers and the people at a kerb.
// Cells exceed the longest (39 m) sight test by more than any car can
// travel during the step. Reuse the buckets instead of allocating a new
// roster around each driver. The exact lane and bumper tests still run.
function trafficGrid(roster,crowd){
  const cells=new Map(),crossers=[];
  let epoch=0;
  const key=(x,z)=>floor(x/44)*128+floor(z/44);
  function bucket(id){
    let b=cells.get(id);
    if(!b)cells.set(id,b={cars:[],around:[],epoch:-1});
    return b;
  }
  function prepare(){
    epoch++;crossers.length=0;
    for(const b of cells.values())b.cars.length=0;
    for(const c of roster)bucket(key(c.x,c.z)).cars.push(c);
    for(const w of crowd)
      if(w.requestWalk||w.crossing||w.reaction||w.flee>0||w.inRoad)crossers.push(w);
  }
  function near(x,z){
    if(!epoch)return roster;
    const id=key(x,z),b=bucket(id);
    if(b.epoch!==epoch){
      b.epoch=epoch;b.around.length=0;
      for(let i=-128;i<=128;i+=128)for(let j=-1;j<=1;j++){
        const slot=cells.get(id+i+j);
        if(slot)for(const c of slot.cars)b.around.push(c);
      }
    }
    return b.around;
  }
  return {prepare,near,get walkers(){return epoch?crossers:crowd}};
}

function trafficSystem(network,roster,crowd,random){
  const grid=trafficGrid(roster,crowd);
  const lane=2.13,corner=9.45,locks=new Map();
  function laneInfo(a,b){
    const l=range2D(a,b),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
    return {x:a.x-lane*dz,z:a.z+lane*dx,dx,dz,l};
  }
  const east=network.at.get('0,384'),west=network.at.get('-672,288');
  const opposite=n=>n===east?west:n===west?east:null;
  function choose(a,b){
    const exit=opposite(b);
    if(exit&&exit!==a&&random()<(a.x===b.x?.61:.29))return exit;
    if(a===exit&&random()<.75)return network.at.get(b.x+','+(b.z-96));
    const options=b.next.filter(v=>v!==a);
    const straight=options.find(v=>v.x===a.x||v.z===a.z);
    if(straight&&random()<.54)return straight;
    return options[floor(random()*options.length)]||a;
  }
  function segment(route,a,b,start,option=null){
    // A single curved link connects the two south entrances. Its tangents
    // at both junctions are straight, so other cars can reserve and merge
    // using exactly the same crossing rules as at every city intersection.
    const c=option||choose(a,b),arc=opposite(a)===b;
    const inlet=arc?{x:b.x+lane,z:b.z+keyway.total,dx:0,dz:-1,l:keyway.total}:laneInfo(a,b);
    const exit=opposite(b)===c?{x:b.x-lane,z:b.z,dx:0,dz:1}:laneInfo(b,c);
    route.parkway=arc?(a===east?1:-1):0;
    const {x,z,dx,dz,l}=inlet;
    const turn=dx*exit.dz-dz*exit.dx;
    const arcLength=turn===0?2*corner:1.62322524*(corner-turn*lane);
    const entry={x:x+dx*(l-corner),z:z+dz*(l-corner)};
    // For a through lane the two tangents coincide. Adding both normal
    // offsets here would put a spurious S-bend in every intersection.
    const control=turn?{x:b.x-lane*(dz+exit.dz),z:b.z+lane*(dx+exit.dx)}:
      {x:b.x-lane*dz,z:b.z+lane*dx};
    const end={x:exit.x+corner*exit.dx,z:exit.z+corner*exit.dz};
    Object.assign(route,{a,b,c,inlet,turn,arcLength,entry,control,end,along:start,amber:undefined,
      signal:signalAt(b.x,b.z)?{x:b.x,z:b.z,axis:abs(dx)>.5?'x':'z'}:null});
  }
  function spawn(i){
    const edges=network.edges;
    let {a,b}=edges[floor(random()*edges.length)];
    if(i%2===1)[a,b]=[b,a];
    if(i===0){a=network.at.get('0,0');b=network.at.get('0,96')}
    if(i===1){a=network.at.get('0,0');b=network.at.get('0,-96')}
    if(i===2){a=network.at.get('-96,0');b=network.at.get('0,0')}
    const v=8.2+random()*6.37;
    const route={v,style:(v-8.2)/6.37,reaction:0};
    segment(route,a,b,i===0?24:i===1?34:i===2?57:19+random()*(range2D(a,b)-38));
    const {x,z,dx,dz}=route.inlet;
    return {route,x:x+dx*route.along,z:z+dz*route.along,yaw:atan2(dx,-dz)};
  }
  function arrival(a,b,t,v){
    const route={v,style:clamp((v-8.2)/6.37),reaction:0};
    segment(route,a,b,t);
    const car={route};pose(car);
    return car;
  }
  function coastal(i){
    const route={v:12.1+.6*(i%5),style:.48+.065*(i%5),reaction:0};
    const t=[58,861,393,340,818,927,615][i];
    segment(route,i%2?west:east,i%2?east:west,t);
    const c={route};pose(c);return c;
  }
  // Return the available braking distance, Infinity on a clear pass or
  // null if this car does not obstruct the straight portion of our route.
  function wreckClearance(c,wreck,ped,police){
    const r=c.route,a=r.inlet;
    // Project onto the straight road. The right-hand lane runs alongside
    // this one, 4 metres further from the centre line. Never use oncoming
    // traffic space, crosswalks or a junction as part of the manoeuvre.
    const along=o=>(o.x-a.x)*a.dx+(o.z-a.z)*a.dz;
    const across=o=>(o.z-a.z)*a.dx-(o.x-a.x)*a.dz;
    const at=along(wreck),distance=at-r.along;
    if(distance<=0||distance>27||r.along>=a.l-corner)return null;
    const lateral=across(wreck);
    const width=halfLength*abs(a.dx*cos(wreck.yaw)+a.dz*sin(wreck.yaw))+
      roadVehicles[wreck.kind].width*abs(a.dx*sin(wreck.yaw)-a.dz*cos(wreck.yaw));
    if(abs(lateral)>width+roadVehicles[c.kind].width+.16)return null;
    const stop=max(0,distance-6.04);
    if(distance<12.6||distance>22||r.along<14.8||at+18>a.l-16.2)return stop;
    const offset=max(2.76,lateral+width+roadVehicles[c.kind].width+.41);
    const bend=min(12.5,distance-5.5);
    if(offset>4.12||bend<offset*2.63)return stop;
    const start=at-5.5-bend,end=at+18;
    // Enclose the swept path including the rotated bumper at its greatest
    // steering angle. Check both the passing lane and the merge back in.
    const occupied=(o,margin,reach=margin)=>{
      const t=along(o),side=across(o);
      return t>start-2.65-margin&&t<end+2.65+margin&&side> -1.99-reach&&side<offset+1.99+reach;
    };
    const car=o=>o!==c&&o!==wreck&&occupied(o,2.56,
      halfLength*abs(a.dx*cos(o.yaw)+a.dz*sin(o.yaw))+roadVehicles[o.kind].width);
    // Keep enough run-up for a safe turn if the adjacent lane clears.
    if(roster.some(car)||police.some(car)||ped&&occupied(ped,.66)||crowd.some(w=>occupied(w,.66)))return max(0,distance-16.65);
    r.pass={wreck,at,bend,offset,end};
    return Infinity;
  }
  function passPose(r,t){
    const {at,bend,offset}=r.pass,a=r.inlet;
    const before=t<at,length=before?bend:12.5;
    const u=clamp(1-(abs(t-at)-5.5)/length);
    const side=offset*u*u*(3-2*u);
    const slope=(before?1:-1)*offset*6*u*(1-u)/length;
    return {x:a.x+a.dx*t-a.dz*side,z:a.z+a.dz*t+a.dx*side,
      yaw:atan2(a.dx-a.dz*slope,-a.dz-a.dx*slope)};
  }
  function pose(c){
    const r=c.route,{inlet:a,along:t,entry:p,control:q,end:k}=r;
    if(c.curb&&!r.pass&&abs(t-c.curb.stop)<curbBend){
      curbPose(c,r,t);return;
    }
    if(r.parkway&&t<a.l-corner){
      const d=r.parkway,q=keyway.point(d>0?t:a.l-t,d*lane);
      c.x=q.x;c.z=q.z;c.y=q.y;c.yaw=q.yaw+(d>0?0:PI);
      return;
    }
    if(r.pass){
      if(t<r.pass.end){
        Object.assign(c,passPose(r,t));c.y=ground(c.x,c.z);return;
      }
      r.pass=null;
    }
    let dx,dz;
    if(t<a.l-corner){
      dx=a.dx;dz=a.dz;c.x=a.x+dx*t;c.z=a.z+dz*t;
    }else{
      const s=clamp((t-a.l+corner)/r.arcLength);
      const v=r.turn?cornerTime(s):s,u=1-v;
      c.x=u*u*p.x+2*v*u*q.x+v*v*k.x;c.z=u*u*p.z+2*v*u*q.z+v*v*k.z;
      dx=u*(q.x-p.x)+v*(k.x-q.x);dz=u*(q.z-p.z)+v*(k.z-q.z);
    }
    c.yaw=atan2(dx,-dz);c.y=ground(c.x,c.z);
  }
  function unlock(c){
    const intersection=c.route?.b;c.committed=null;
    if(!intersection)return;
    let holder=locks.get(intersection);
    if(holder){holder.delete(c);if(!holder.size)locks.delete(intersection)}
  }
  // Leave a full car length beyond the zebra crossing. Cars already in
  // the turn each need a place too. A freely moving lane can keep going.
  function exitAvailable(r,other){
    let space=21.96;
    if(other)for(const q of other)if(q.route?.c===r.c)space+=6.4;
    for(const q of grid.near(r.b.x,r.b.z)){
      const ahead=q.route;
      if(ahead?.a!==r.b||ahead.b!==r.c||q.recovering||q.speed>4.75)continue;
      if(q.curb&&abs(q.curb.stop-ahead.along)<3.81&&q.curb.phase!=='merging')continue;
      if(ahead.along+q.speed*2.22<space)return false;
    }
    return true;
  }
  function reserve(c){
    let r=c.route,other=locks.get(r.b);
    // The preferred stop is ~15.90 m from the centre. Once the leading
    // driver has permission to move, keep that decision from the first
    // few millimetres of acceleration. Otherwise the same walker and car
    // can both give way, miss the green and repeat on the next cycle.
    if(other?.has(c)&&(r.inlet.l-r.along<16.46||c.speed>1.47))return true;
    // Hold at the entry line, including when the occupied crosswalk is
    // around the bend at the far end of this car's turn.
    // A turn onto the near lane may start once the pedestrian is safely
    // across that lane. The far lane remains reserved for the full walk.
    for(let w of grid.walkers){
      if(!(w.requestWalk||w.crossing)||!crossesWalk(r,w.column,w.junction,w.side))continue;
      const exiting=r.turn&&r.a.x===w.column;
      if(w.requestWalk&&exiting)return false;
      const clearAt=exiting?(r.end.z-w.junction)*w.dir+2.31:4.4;
      // A stopped driver has to cross the junction before reaching the
      // outgoing crosswalk. Account for at most 2.47 s of walking distance,
      // less on the inside turn, and none for a stationary walker.
      const lead=exiting&&w.moving&&c.speed<4?(c.speed>1.45?1.74:r.turn<0?4.54:3.19):0;
      if(w.crossing&&(w.z-w.junction)*w.dir+lead<clearAt)return false;
    }
    if(!other)locks.set(r.b,other=new Set());
    for(let car of other){
      const route=car.route;
      if(!route)continue;
      // Opposing approaches can share the junction unless a left turn
      // crosses the centre line. A right turn stays in its own quadrant.
      const opposing=route.inlet.dx*r.inlet.dx+route.inlet.dz*r.inlet.dz<-.995;
      if(route.a===r.a||opposing&&r.turn>=0&&route.turn>=0)continue;
      return false;
    }
    if(!exitAvailable(r,other))return false;
    // Leave a gap in a steady stream at an unsignalled junction. The
    // driver at the head of a side street should eventually get a turn.
    if(!r.signal){
      for(const q of grid.near(r.b.x,r.b.z)){
        const t=q.route;
        if(t?.b!==r.b||t.a===r.a||q.blocked<11.6||q.blocked<=c.blocked||q.committed)continue;
        if(t.inlet.l-t.along>16.54||!exitAvailable(t,other))continue;
        const opposed=t.inlet.dx*r.inlet.dx+t.inlet.dz*r.inlet.dz<-.995;
        if(!opposed||t.turn<0||r.turn<0)return false;
      }
    }
    if(r.signal||c.blocked<18||r.turn>=0){
      // A vehicle that missed a full light cycle gets priority over a
      // newly arrived opposing turn, once the crosswalk is clear.
      for(const q of grid.near(r.b.x,r.b.z)){
        if(q===c||q.route?.b!==r.b||q.route.a===r.a)continue;
        if(q.route.turn<0){
          if(q.blocked<18||q.blocked+1<c.blocked||r.turn<0&&c.blocked>=18)continue;
        }else if(!r.signal||r.turn>=0||q.blocked<max(24,c.blocked+1.01))continue;
        const a=q.route.inlet;
        if(a.l-q.route.along<16.5&&a.dx*r.inlet.dx+a.dz*r.inlet.dz<-.995&&exitAvailable(q.route,other))return false;
      }
    }
    other.add(c);c.committed=r.b;return true;
  }
  function update(c,dt,t,ped,police,wet=0){
    const route=c.route,cfg=roadVehicles[c.kind];
    const style=route.style??.5;
    const brake=(5.48+1.09*style)*(1-.18*wet);
    const accel=min(.586*cfg.thrust,2.91+1.15*style)*(1-.09*wet);
    const dx=sin(c.yaw),dz=-cos(c.yaw);
    let limit=route.v*(1-.063*wet);
    if(route.parkway){
      const end=route.inlet.l-route.along;
      limit+=min(3.12,3.12*clamp((end-43)/36));
    }
    let gap=Infinity;
    const curb=c.curb;
    if(curb&&!route.pass){
      if(curb.phase==='pulling'){
        const space=max(0,curb.stop-route.along);
        limit=min(limit,sqrt(6.51**2+max(0,space-curbBend)*brake*1.46));
        gap=space;
      }else if(curb.phase==='merging')limit=min(limit,7.15);
      else gap=0;
    }
    const left=route.inlet.l-route.along,stopLine=left-15.82;
    // The front bumper extends 2.302 m from the origin. Measure the
    // crossing at the painted line, with 27 cm of stopping clearance.
    const atLine=13.25+2.302;
    if(left<39&&route.turn){
      const arc=corner-route.turn*lane;
      const v=sqrt(arc*(5.58+.7*style)*(1-.21*wet));
      limit=min(limit,sqrt(v*v+max(0,left-12.82)*brake*1.56));
    }
    if(left>corner&&left<48){
      const phase=route.signal?signalState(route.signal,t):2;
      // A local waiting to turn across traffic may decide to carry on
      // down this street and take the next turn. Change the route only
      // while stopped at red, never while committed or inside the bend.
      if(route.turn&&phase===0&&c.blocked>13.5&&left<16.5&&!c.committed&&!route.parkway){
        const {a,b,inlet}=route;
        const straight=b.next.find(q=>q!==a&&abs(q.x-b.x-inlet.dx*96)<.1&&abs(q.z-b.z-inlet.dz*96)<.1);
        if(straight)segment(route,a,b,route.along,straight);
      }
      // At a stop without signals, take an open side street if the
      // current exit has stayed backed up for an entire queue cycle.
      if(!route.signal&&!c.committed&&!route.parkway&&left<16.5&&c.blocked>19&&
         !exitAvailable(route,locks.get(route.b))){
        const {a,b}=route;
        for(const next of b.next){
          if(next===a||next===route.c||opposite(b)===next)continue;
          if(exitAvailable({b,c:next},locks.get(b))){
            segment(route,a,b,route.along,next);break;
          }
        }
      }
      const stopRoom=c.speed*c.speed/(2*brake)+c.speed*.32;
      // Commit once, at the transition. Reconsidering every tick as the
      // car slows for a turn can switch a late go decision to a panic stop.
      if(phase!==1)route.amber=undefined;
      else if(route.amber===undefined){
        const entrySpeed=route.turn?min(c.speed,6.84):c.speed;
        const arrival=t+(max(0,stopLine)+.587)/max(1,entrySpeed)+.15;
        // Even a car just pulling away can be too close to the stripe
        // to stop smoothly. Use its remaining bumper clearance as well.
        const beyondStop=c.speed*c.speed>2*brake*max(0,left-atLine-.012)&&c.speed>.19;
        route.amber=c.committed===route.b&&(c.speed>1.36||beyondStop)&&stopLine<stopRoom&&
          signalState(route.signal,arrival)===1;
      }
      const red=left>=atLine&&phase!==2&&!route.amber;
      const check=max(6.6,stopRoom+1.61);
      if(red||stopLine<check&&!reserve(c)){
        gap=min(gap,max(0,stopLine));
        if(red&&left>=atLine)unlock(c);
      }
    }
    const avoid=other=>{
      if(other===c||abs(other.z-c.z)>39||abs(other.x-c.x)>39)return;
      if(abs(other.y-c.y)>3.44)return;
      if(!curb&&!route.parkway&&stationaryWreck(other)){
        if(route.pass?.wreck===other)return;
        if(!route.pass){
          const clearance=wreckClearance(c,other,ped,police);
          if(clearance!==null){gap=min(gap,clearance);return}
        }
      }
      const following=other.recovering?null:other.route;
      if(following?.a===route.a&&following.b===route.b&&following.along>route.along){
        const g=following.along-route.along;
        if(curb&&curb.phase!=='merging'&&abs(curb.stop-route.along)<3.81)return;
        // Let following traffic pass when the entire vehicle has
        // cleared the lane. Reserve headway when it signals to merge.
        if(!curb&&other.curb){
          if(other.curb.phase==='merging')gap=min(gap,max(0,g-6.51));
          else if(abs(other.curb.stop-following.along)<3.81)return;
        }
        if(g<8.82)gap=min(gap,max(0,g-6.24));
      }
      const x=other.x-c.x,z=other.z-c.z,long=x*dx+z*dz;
      if(long<=0||long>37)return;
      const side=abs(x*dz-z*dx);
      const crossing=abs(dx*cos(other.yaw)+dz*sin(other.yaw));
      if(side>1.95+.79*crossing)return;
      const margin=crossing>.5?4.46:5.86;
      const velocity=max(0,other.speed*cos(other.yaw-c.yaw));
      const free=max(0,long-margin);
      if(!following||velocity<.5||long<margin+1)gap=min(gap,free);
      else{
        const buffer=max(0,free-.11*c.speed);
        const headway=(.832-.264*style+.108*wet)*min(c.speed,velocity);
        limit=min(limit,sqrt(velocity*velocity+2*brake*buffer),max(0,velocity+(free-headway)*1.17));
      }
      if(long<margin-.62)gap=0;
    };
    for(const car of grid.near(c.x,c.z))avoid(car);
    for(const car of police)avoid(car);
    if(route.pass){
      limit=min(limit,5.62);
      // A new obstacle can enter after commitment. Test the actual curve
      // ahead even if the car is currently pointing away from it.
      const blocked=o=>o!==c&&abs(o.x-check.x)<5.6&&abs(o.z-check.z)<5.6&&carContact(check,o);
      const person=w=>abs(w.x-check.x)<3&&abs(w.z-check.z)<3&&range2D(w,check)<2.99;
      let check;
      for(let i=.35;i<5.7;i+=.35){
        check=passPose(route,route.along+i);
        check.kind=c.kind;check.y=c.y;
        if(roster.some(blocked)||police.some(blocked)||crowd.some(person)||ped&&person(ped)){
          gap=min(gap,i-.35);break;
        }
      }
    }
    function pedestrian(w){
      const x=w.x-c.x,z=w.z-c.z,long=x*dx+z*dz;
      if(long<=0||long>=19.6||abs(c.y-(w.y||0))>3.1)return;
      const side=x*dz-z*dx;
      // Anticipate people who are about to enter this lane. Testing only
      // their present position lets vehicles edge onto the crosswalk.
      const future=side-(w.crossing?w.dir*dx*6.6:0);
      if(min(side,future)<2.05&&max(side,future)>-2.05)
        gap=min(gap,max(0,long-3.85));
    }

    for(const w of grid.walkers)if((w.crossing||w.reaction||w.flee>0||w.inRoad)&&abs(w.x-c.x)<18&&abs(w.z-c.z)<18)pedestrian(w);
    for(const car of police)if(car.walker)pedestrian(car.walker);
    // A driver can brake for someone in the road but cannot stop in one
    // frame when a runner steps in front. Keep the hard limit for signals.
    // The preferred stop is 27 cm before the stripe. Keep that last
    // fraction of a metre available for a smooth final brake application.
    const hardGap=gap===max(0,stopLine)&&left>=atLine?max(gap,left-atLine-.012):gap;
    if(ped&&!ped.swim&&ped.perch!==c)pedestrian(ped);
    if(gap<Infinity)limit=min(limit,sqrt(2*brake*gap),gap*3.16);
    if(gap<.087)limit=0;
    if(limit<.09&&c.speed<.38)route.reaction=.19+.218*(1-style);
    else if(route.reaction>0){
      route.reaction=max(0,route.reaction-dt);
      if(c.speed<.38)limit=0;
    }
    c.blocked=limit<.1&&(!curb||curb.phase==='pulling'||curb.phase==='merging')?c.blocked+dt:0;
    const before=c.speed;
    const demand=clamp((limit-c.speed)/dt,-10.11*(1-.13*wet),accel);
    const rise=demand>0?9.72:21.3;
    // Ease into the accelerator. A short stopping distance still takes
    // priority over comfort, and a blocked crossing is a hard boundary.
    const prior=c.driveAccel||0;
    let change=clamp(demand,prior-rise*dt,prior+rise*dt);
    if(demand<0&&c.speed>=limit)change=min(change,max(-brake,demand));
    if(abs(limit-c.speed)<=.069)change=demand;
    c.speed=max(0,min(c.speed+dt*change,hardGap/dt));
    c.driveAccel=clamp((c.speed-before)/dt,-10.11,accel);
    c.braking=c.driveAccel<-.43||c.speed<.3;
    route.along+=dt*c.speed;
    const oldYaw=c.yaw;
    if(left-c.speed*dt<=corner-route.arcLength){
      unlock(c);
      const remaining=route.along-(route.inlet.l-corner+route.arcLength);
      segment(route,route.b,route.c,corner+remaining);
    }
    pose(c);
    c.yawRate=nearAngle(oldYaw,c.yaw)/dt;
    const rack=Math.atan(cfg.axle*c.yawRate/max(.22,c.speed));
    c.rack=approach(c.rack||0,clamp(rack,-cfg.lock,cfg.lock),16,dt);
    c.steer=c.rack/cfg.lock;
    // Recovery uses the tyre solver. Release its per-wheel angles once
    // safely back in the lane so the returning driver's wheels keep rolling.
    c.wheelPhase=c.patch=null;
    const k=route.parkway&&onParkway(c.x,c.z),slope=k&&keyGrade(k);
    const grade=onSpan(c.x,c.z)?deckGrade(c.x+480):slope?.x||0,cross=slope?.z||0;
    c.roll=approach(c.roll||0,clamp(c.speed*c.yawRate*.00453*cfg.lean,-.081,.081)+grade*cos(c.yaw)+cross*sin(c.yaw),11,dt);
    c.pitch=approach(c.pitch||0,clamp(c.driveAccel*.0031*cfg.lean,-.049,.022)+grade*sin(c.yaw)-cross*cos(c.yaw),12,dt);
    // Give up a stale approach lock when e.g. a parked car blocks the road.
    if(c.blocked>2&&route.along<route.inlet.l-corner)unlock(c);
  }
  return {spawn,coastal,arrival,update,unlock,grid};
}

// Walkers keep to the sidewalk or the marked crossing and step aside for a
// fast vehicle. Their path is independent of the player's viewing direction.
function pedestrianSystem(crowd,roster,collision,grid){
  // Group neighbors by pavement, once. Opposite flows keep to their right.
  function path(w){
    const column=roadsX.reduce((a,b)=>abs(b-w.base)<abs(a-w.base)?b:a);
    const peers=crowd.filter(q=>q!==w&&abs(q.base-w.base)<4);
    w.side=Math.sign(w.base-column);w.column=column;
    return {w,column,peers,side:w.side};
  }
  const paths=crowd.map(path);
  function moveCrowd(player,dt,time,horn){
    const incidents=[];
    for(const car of roster)if(stationaryWreck(car))incidents.push(car);
    for(const person of crowd)if(person.reaction?.action==='impact')incidents.push(person);
    if(player.reaction?.action==='impact')incidents.push(player);
    for(let {w,column,peers,side} of paths){
      if(w.reaction)continue;
      if(w.calling||w.threat||w.defending||w.watching?.t>=0){
        w.moving=false;w.gait=approach(w.gait??1,0,15,dt);continue;
      }
      w.immune=max(0,(w.immune||0)-dt);
      w.flee=max(0,(w.flee||0)-dt);
      w.dodge=max(0,(w.dodge||0)-dt);
      w.startle=max(0,(w.startle||0)-dt);
      const d=range2D(w,player);
      w.wait=max(0,(w.wait||0)-dt);
      const junction=round(w.z/N)*N;
      const signal=signalAt(column,junction);
      const offset=(junction-w.z)*w.dir;
      const inStreet=abs(offset)<9.72;
      // On the outside of the island and along the sand there is no cross
      // street. Keep walking past these junctions and the gaps between bridges.
      const across=column+side*12;
      const crossing=w.loop===undefined&&abs(junction)<w.limit&&across<0&&across>-768&&(across<-576||across>-384||bridges.includes(junction));
      let stop=false;
      const atCurb=crossing&&offset>=9.72&&offset<10.94;
      const waiting=crossing&&offset>=9.72&&offset<13.8;
      // Look once at a nearby crash or fall. People in a crosswalk finish
      // crossing before they stop. Stagger each witness's response slightly.
      let scene=null,nearest=9.4;
      for(const incident of incidents){
        const distance=range2D(w,incident);
        if(distance<nearest){scene=incident;nearest=distance}
      }
      if(scene!==w.witnessed){
        w.witnessed=scene;
        w.attention=scene?2.18+.139*(w.seed%5):0;
      }
      w.attention=max(0,(w.attention||0)-dt);
      w.requestWalk=false;
      if(atCurb&&!w.crossing){
        // Finish crossing before the perpendicular green. Never begin a
        // full street crossing on the last seconds of a walk phase.
        if(signal){
          const lamp={x:column,z:junction,axis:'z'};
          if(walkWindow(lamp,time)<=clearanceTime)stop=true;
          // Ask uncommitted turns to yield if the walker has already
          // waited through a phase. Cars inside the junction finish first.
          // Queue the request during the preceding all-red second. Cars
          // update before walkers, so waiting until green would give every
          // newly permitted turn a head start on a waiting pedestrian.
          if(w.curbWait>4.24&&(!stop||signalState(lamp,time+.86)===2&&signalState(lamp,time)===0))
            w.requestWalk=true;
        }
        for(const c of grid?grid.near(column,junction):roster){
          const r=c.route;
          // A driver from this side may queue *past* the stripes while
          // waiting to finish a turn. Their junction lock still belongs
          // to them, but the crosswalk behind the rear bumper is clear.
          if(r&&!c.recovering&&r.b.x===column&&r.b.z===junction&&
              r.inlet.dx*side<-.99&&(w.x-c.x)*side>3.14)continue;
          if(r&&crossesWalk(r,column,junction,side)){
            const approach=r.inlet.l-r.along;
            // If turns have missed a green phase, hold
            // fresh arrivals on the curb for the first seconds of green.
            // Never interrupt a pedestrian already in the crossing.
            if(signal&&r.turn&&r.a.x===column&&approach<16.42&&c.blocked>16.42&&
               w.curbWait<9.91&&signalClock({x:column,z:junction},time+1.081)<3.62){
              w.requestWalk=false;stop=true;break;
            }
            // A car held just short of the painted stop bar can yield.
            // Include its full bumper length, as in update() above.
            if(c.committed===r.b||approach<13.25+2.302||approach<22.55&&c.speed>1.47){stop=true;break}
          }
          // Release the crosswalk after a turning car's rear bumper clears
          // it. Applying the full approach buffer to departing traffic can
          // consume the whole walk phase even after the crossing is clear.
          // A vehicle travelling parallel to the crossing, one or two
          // lanes away, cannot reach the stripes unless it turns. The
          // route check above already covers a turn into this crossing.
          if(r&&!c.recovering&&abs(r.inlet.dz)>.99&&abs(c.x-w.x)>5.4)continue;
          const passed=r&&!c.recovering&&(c.x-w.x)*side>3.04&&r.inlet.dx*side>.99;
          if(!passed&&abs(c.z-junction)<8.86&&abs(c.x-w.x)<(abs(c.speed)>1.47?10:2.89)){stop=true;break}
        }
      }
      w.curbWait=waiting&&!w.crossing?(w.curbWait||0)+dt:0;
      // Predict a sweep through this pedestrian's path. A passing car on
      // the roadway should not send everybody on the sidewalk running.
      const car=player.kind&&player.kind!=='boat',nearCar=car&&d<4.1;
      if(car&&d<24&&!w.startle){
        const x=w.x-player.x,z=w.z-player.z;
        const v=velocityAt(player,player.x,player.z),speed=hypot(v.x,v.z);
        const along=(x*v.x+z*v.z)/(speed||1);
        const side=(z*v.x-x*v.z)/(speed||1);
        const warning=horn>0&&d<11.8;
        if(warning||speed>3.25&&along>1.9&&along<2+speed*(.55+.035*(w.seed%5))&&abs(side)<2.13){
          w.startle=1.87;w.dodge=.55;w.flee=1.49;
          const sign=Math.sign(side)||w.dir;
          w.escapeX=speed>1?-sign*v.z/speed:x/(d||1);
          w.escapeZ=speed>1?sign*v.x/speed:z/(d||1);
        }
      }
      const urgent=w.flee>0;
      const pace=urgent?3.94:crossing&&(inStreet||w.crossing||waiting&&!stop&&w.curbWait>2.1)?max(2.039,w.pace):w.pace;
      // Aim through the crosswalk itself. Staying on the sidewalk's center
      // line would take a pedestrian right through a waiting car's front bumper.
      // Turn onto Baywalk a few metres later. Its pair of light posts
      // flank the marked route on both sides of the bridge approaches.
      const scale=!crossing?0:column===-384&&side<0?
        clamp((16.38-abs(offset))/5.24):clamp((20-abs(offset))/8.45);
      // Both walking directions bend around the Mirage planters together.
      // Independently sidestepping here can trap two groups head-on.
      const beds=column===0&&side<0?min(abs(w.z-52.692),abs(w.z-77.308)):Infinity;
      const lane=mix(w.base,column+side*11.24,scale)-w.dir*.416+.53*ease01(clamp((5.51-beds)/2.85));
      let vz=stop?0:w.dir*pace;
      let vx=clamp((lane-w.x)*2.13,-1.58,1.58);
      for(let other of peers){
        const along=(other.z-w.z)*w.dir;
        if(along<-.52||along>3.126)continue;
        const separation=abs(other.x-w.x);
        if(w.dir===other.dir){
          if(along>0&&separation<.68)
            vz=w.dir*min(abs(vz),max(0,(along-.791)*2.55));
        }else if(along<1.89&&separation<.641){
          // Separate head-on paths before trying to pass, including at a kerb.
          const pass=(w.x-other.x)*w.dir>.084?1:-1;
          vx+=pass*w.dir*(.684-separation)*3.08;
          if(along>0&&along<.69&&separation<.469){
            // Lane tracking can exactly cancel a sidestep when the path
            // bends. Finish a single clear step before moving on.
            const sign=pass*w.dir;
            vx=sign*max(.835,sign*vx);
            vz=0;
          }
        }
      }
      if(nearCar&&!urgent&&roadSpeed(player)<3.25)vx=Math.sign(w.x-player.x||1)*1.68;
      const clear=(x,z,r)=>{
        if(!collision.clear(x,z,r,.12))return false;
        if(!scene)return true;
        // A toppled person occupies more space than a standing walker.
        // Always allow a step away if the incident began right beside us.
        const distance=hypot(x-scene.x,z-scene.z);
        return distance>=nearest||distance>(scene.kind?2.87:1.19);
      };
      if(!stop&&!clear(w.x+vx*dt,w.z+w.dir*.658,.29)){
        // Keep the same side until fully past a planter or bench.
        if(!w.avoid){
          w.avoid=clear(w.x-.68,w.z+w.dir*.57,.276)?-1:1;
        }
        vx=w.avoid*pace;vz=0;
        if(!clear(w.x+vx*dt,w.z,.294)){
          w.dir*=-1;w.avoid=0;
        }
      }else if(w.avoid){
        vx=0;
        if(clear(w.x-w.avoid*.65,w.z,.29))w.avoid=0;
      }
      if(w.dodge>0){
        const scale=4.58*ease01((.55-w.dodge)/.14);
        vx=scale*w.escapeX;vz=scale*w.escapeZ;
        if(!collision.clear(w.x+.17*vx,w.z+.17*vz,.28,.12)){
          vx=0;vz=w.dir*scale;
        }
      }
      if(w.wait>0)vz=vx=0;
      if(scene&&w.attention>1.84&&!w.crossing&&!inStreet&&!atCurb&&!urgent&&nearest>1.54){
        vx=vz=0;
        w.yaw=smoothTurn(w.yaw,headingTo(w,scene),5,dt);
      }
      if(w.talking&&!w.crossing&&!urgent&&!w.dodge&&!player.kind&&(!crossing||!inStreet&&!atCurb)){
        vx=vz=0;w.yaw=smoothTurn(w.yaw,headingTo(w,player),6.9,dt);
      }
      // Read the person in the walking lane early. Pass on the usual
      // side, leaving room for an oncoming neighbour to use the other.
      // Respect a pause to talk, a confrontation or a deliberate sprint.
      if(!player.kind&&!player.swim&&d<3.17&&!urgent&&!w.wait&&!w.talking&&
         abs(player.y-ground(w.x,w.z))<1.06){
        const along=(player.z-w.z)*w.dir,offset=w.x-player.x;
        if(along>-.76&&abs(offset)<1.084&&player.speed<4.14){
          const side=abs(offset)>.676?Math.sign(offset):-w.dir;
          const ahead=clamp(along,-.12,.691)*w.dir;
          const pick=k=>clear(player.x+.808*k,w.z+ahead,.289);
          const aim=pick(side)?side:pick(-side)?-side:Math.sign(offset)||side;
          const pull=ease01((3.17-d)/1.77);
          vx=mix(vx,clamp((aim*.88-offset)*3.57,-2.04,2.04),pull);
          if(along>0&&along<.84&&abs(offset)<.562)vz*=clamp((along-.418)/.424);
        }else if(d<.911&&player.speed<4.14)vx=Math.sign(offset||-w.dir)*1.7;
      }
      // A last-moment sidestep around a bench can override the normal
      // following speed. Keep the tangential motion and trim only the
      // component that would push this walker through a neighbour.
      for(const other of peers){
        const x=other.x-w.x,z=other.z-w.z;
        if(abs(x)>.64||abs(z)>.64)continue;
        const distance=hypot(x,z)||.001;
        const closing=(x*vx+z*vz)/distance;
        const excess=closing-max(0,distance-.454)/dt;
        if(excess>0){vx-=x*excess/distance;vz-=z*excess/distance}
      }
      const oldX=w.x,oldZ=w.z;
      const pathZ=w.z-(w.loop??0);
      // Give a walker at a dead end room to turn out of a queue. Two
      // people slowing to pass can otherwise pin one another at a post.
      const edge=w.loop===undefined&&pathZ*w.dir>w.limit-1.63;
      if(edge&&abs(vz)<.092&&w.wait<=0){
        w.dir*=-1;w.avoid=0;vz=0;
      }
      if(abs(pathZ+vz*dt)>max(w.loop===undefined?w.limit:34.37,abs(pathZ))){
        w.dir=-Math.sign(pathZ);vz=0;
        if(w.loop!==undefined&&!urgent)w.wait=w.pace<2?1.47:.261;
      }
      else if(clear(w.x+vx*dt,w.z+vz*dt,.26)){
        w.x+=vx*dt;w.z+=vz*dt;
      }else if(abs(w.x-w.base)>2.1){
        w.dir=-w.dir;w.avoid=0;
      }
      // Reserve the walk from the first step off the curb. A turning car
      // may have the same green, but must let this person finish first.
      w.junction=junction;
      w.crossing=crossing&&(inStreet||atCurb&&!stop&&(w.crossing||abs(vz)>.09));
      const travel=hypot(w.x-oldX,w.z-oldZ);
      w.moving=travel>dt*.053;
      w.run=approach(w.run||0,clamp((travel/dt-2)/2.36),13,dt);
      w.gait=approach(w.gait??1,+w.moving,12,dt);
      if(w.moving){
        w.motion+=TAU*travel/strideLength(w.run);
        w.yaw=smoothTurn(w.yaw,atan2(vx,-vz),w.dodge?15:8,dt);
      }
      const focus=urgent||w.startle?player:scene&&w.attention>0?scene:d<4.8?player:null;
      w.look=approach(w.look||0,focus?clamp(nearAngle(w.yaw,headingTo(w,focus)),-.81,.81):0,7,dt);
    }
  }
  moveCrowd.add=w=>{
    const entry=path(w);
    for(const q of paths)if(entry.peers.includes(q.w))q.peers.push(w);
    crowd.push(w);paths.push(entry);
  };
  return moveCrowd;
}
