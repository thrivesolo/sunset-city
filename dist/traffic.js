'use strict';
// Traffic travels on directed lanes. Each junction is traversed with a quadratic
// curve tangent to both lanes, rather than a snap rotation at a corner.
function trafficSystem(network,roster,crowd,random){
  const lane=2.13,corner=9.45,locks=new Map();
  function laneInfo(a,b){
    const l=range2D(a,b),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
    return {x:a.x-lane*dz,z:a.z+lane*dx,dx,dz,l};
  }
  function choose(a,b){
    const options=b.next.filter(v=>v!==a);
    const straight=options.find(v=>v.x===a.x||v.z===a.z);
    if(straight&&random()<.54)return straight;
    return options[floor(random()*options.length)]||a;
  }
  function segment(route,a,b,start){
    const c=choose(a,b),inlet=laneInfo(a,b),exit=laneInfo(b,c);
    const {x,z,dx,dz,l}=inlet;
    const turn=dx*exit.dz-dz*exit.dx;
    const arcLength=turn===0?2*corner:1.622*(corner-turn*lane);
    const entry={x:x+dx*(l-corner),z:z+dz*(l-corner)};
    const control={x:b.x-lane*(dz+exit.dz),z:b.z+lane*(dx+exit.dx)};
    const end={x:exit.x+corner*exit.dx,z:exit.z+corner*exit.dz};
    Object.assign(route,{a,b,c,inlet,turn,arcLength,entry,control,end,along:start,
      signal:signalAt(b.x,b.z)?{x:b.x,z:b.z,axis:abs(dx)>.5?'x':'z'}:null});
  }
  function spawn(i){
    const edges=network.edges;
    let {a,b}=edges[floor(random()*edges.length)];
    if(i%2===1)[a,b]=[b,a];
    if(i===0){a=network.at.get('0,0');b=network.at.get('0,96')}
    if(i===1){a=network.at.get('0,0');b=network.at.get('0,-96')}
    if(i===2){a=network.at.get('-96,0');b=network.at.get('0,0')}
    const route={v:8.2+random()*6.37};
    segment(route,a,b,i===0?24:i===1?34:i===2?57:19+random()*(range2D(a,b)-38));
    const {x,z,dx,dz}=route.inlet;
    return {route,x:x+dx*route.along,z:z+dz*route.along,yaw:atan2(dx,-dz)};
  }
  function pose(c){
    const r=c.route,{inlet:a,along:t,entry:p,control:q,end:k}=r;
    let dx,dz;
    if(t<a.l-corner){
      dx=a.dx;dz=a.dz;c.x=a.x+dx*t;c.z=a.z+dz*t;
    }else{
      const v=clamp((t-a.l+corner)/r.arcLength),u=1-v;
      c.x=u*u*p.x+2*v*u*q.x+v*v*k.x;c.z=u*u*p.z+2*v*u*q.z+v*v*k.z;
      dx=u*(q.x-p.x)+v*(k.x-q.x);dz=u*(q.z-p.z)+v*(k.z-q.z);
    }
    c.yaw=atan2(dx,-dz);c.y=ground(c.x,c.z);
  }
  function unlock(c){
    const intersection=c.route?.b;
    if(!intersection)return;
    let holder=locks.get(intersection);
    if(holder){holder.delete(c);if(!holder.size)locks.delete(intersection)}
  }
  function reserve(c){
    let r=c.route,other=locks.get(r.b);
    if(!other)locks.set(r.b,other=new Set());
    if(other.has(c))return true;
    for(let car of other){
      const route=car.route;
      if(!route)continue;
      // Opposing through traffic and following cars can share an intersection.
      if(route.a===r.a||(!r.turn&&!route.turn&&route.c===r.a))continue;
      return false;
    }
    other.add(c);return true;
  }
  function update(c,dt,t,ped,police){
    const route=c.route;
    const dx=sin(c.yaw),dz=-cos(c.yaw);
    let limit=route.v;
    let gap=Infinity;
    const left=route.inlet.l-route.along,stopLine=left-15.82;
    if(left<34&&route.turn)limit=min(limit,7.56+max(0,left-15)*.4);
    if(left>corner&&left<38){
      const phase=route.signal?signalState(route.signal,t):2;
      if(stopLine>=-.17&&phase!==2&&!(phase===1&&stopLine<c.speed*.61)){
        gap=max(0,stopLine);
      }else if(stopLine<6.6&&!reserve(c)){
        gap=max(0,stopLine);
      }
    }
    const avoid=other=>{
      if(other===c||abs(other.z-c.z)>29||abs(other.x-c.x)>29)return;
      const x=other.x-c.x,z=other.z-c.z,long=x*dx+z*dz;
      if(long<=0||long>27)return;
      const side=abs(x*dz-z*dx);
      const crossing=abs(dx*cos(other.yaw)+dz*sin(other.yaw));
      if(side>1.95+.79*crossing)return;
      const margin=crossing>.5?4.46:5.86;
      if(!other.route||other.speed<.5||long<margin+1)gap=min(gap,max(0,long-margin));
      else limit=min(limit,max(0,other.speed+(long-margin-2)*1.18));
      if(long<margin-.62)gap=0;
    };
    for(const car of roster)avoid(car);
    for(const car of police)avoid(car);
    function pedestrian(w){
      const x=w.x-c.x,z=w.z-c.z,long=x*dx+z*dz;
      if(long>0&&long<17&&abs(x*dz-z*dx)<1.74)gap=min(gap,max(0,long-3.85));
    }
    if(ped)pedestrian(ped);
    for(const w of crowd)if(w.crossing&&abs(w.x-c.x)<18&&abs(w.z-c.z)<18)pedestrian(w);
    if(gap<Infinity)limit=min(limit,sqrt(2*6.7*gap));
    if(gap<.095)limit=0;
    c.blocked=limit<.1?c.blocked+dt:0;
    const before=c.speed;
    c.speed=clamp(limit,max(0,c.speed-10.27*dt),c.speed+3.81*dt);
    c.speed=min(c.speed,gap/dt);
    c.braking=c.speed<before-.001||c.speed<.3;
    route.along+=dt*c.speed;
    const oldYaw=c.yaw;
    if(left-c.speed*dt<=corner-route.arcLength){
      unlock(c);
      const remaining=route.along-(route.inlet.l-corner+route.arcLength);
      segment(route,route.b,route.c,corner+remaining);
    }
    pose(c);
    c.steer=approach(c.steer,clamp(nearAngle(oldYaw,c.yaw)/(1.16*dt),-1,1),10,dt);
    c.roll=c.steer*.027;
    c.pitch=approach(c.pitch||0,clamp((c.speed-before)*.002/dt,-.034,.022),10,dt);
    // Give up a stale approach lock when e.g. a parked car blocks the road.
    if(c.blocked>2&&route.along<route.inlet.l-corner)unlock(c);
  }
  return {spawn,update,unlock};
}

// Walkers keep to the sidewalk or the marked crossing and step aside for a
// fast vehicle. Their path is independent of the player's viewing direction.
function moveCrowd(crowd,roster,player,city,collision,dt,time,horn){
  for(let w of crowd){
    const d=range2D(w,player);
    w.wait=max(0,(w.wait||0)-dt);
    const junction=round(w.z/N)*N;
    const column=roadsX.reduce((a,b)=>abs(b-w.base)<abs(a-w.base)?b:a);
    const signal=signalAt(column,junction);
    const offset=(junction-w.z)*w.dir;
    const inStreet=abs(offset)<9.72;
    const alongside=abs(w.base-column)<16.4;
    let stop=false;
    if(alongside&&offset>=9.72&&offset<10.94){
      if(signal&&signalState({x:column,z:junction,axis:'z'},time)!==2)stop=true;
      for(const c of roster){
        if(abs(c.z-junction)<8.86&&abs(c.x-w.x)<10&&abs(c.speed)>1.47){stop=true;break}
      }
    }
    const nearCar=player.kind&&d<5.07,urgent=player.kind&&(horn>0&&d<13.74||nearCar&&abs(player.speed)>4.83);
    const pace=urgent?3.84:inStreet?max(1.65,w.pace):w.pace;
    let vz=stop?0:w.dir*pace;
    let vx=clamp((w.base-w.x)*1.54,-1.45,1.45);
    if(nearCar||urgent)vx=Math.sign(w.x-player.x||1)*(urgent?3.89:1.68);
    if(!stop&&!collision.clear(w.x+vx*dt,w.z+w.dir*.658,.29,.12)){
      // Keep the same side until fully past a planter or bench.
      if(!w.avoid){
        w.avoid=collision.clear(w.x-.68,w.z+w.dir*.57,.276,.12)?-1:1;
      }
      vx=w.avoid*pace;vz=0;
      if(!collision.clear(w.x+vx*dt,w.z,.294,.12)){
        w.dir*=-1;w.avoid=0;
      }
    }else if(w.avoid){
      vx=0;
      if(collision.clear(w.x-w.avoid*.65,w.z,.29,.12))w.avoid=0;
    }
    if(w.wait>0)vz=vx=0;
    if(d<18&&!player.kind&&d<.97)vx=Math.sign(w.x-player.x||1)*1.7;
    if(abs(w.z+vz*dt)>w.limit)w.dir=-Math.sign(w.z);
    else if(collision.clear(w.x+vx*dt,w.z+vz*dt,.26,.12)){
      w.x+=vx*dt;w.z+=vz*dt;
    }else if(abs(w.x-w.base)>2.1){
      w.dir=-w.dir;w.avoid=0;
    }
    w.crossing=inStreet&&alongside;
    w.moving=!!(vx||vz);
    if(w.moving){
      w.motion+=dt*hypot(vx,vz)*4.13;
      w.yaw=smoothTurn(w.yaw??(w.dir>0?PI:0),atan2(vx,-vz),8,dt);
    }
  }
}

