'use strict';
// Traffic travels on directed lanes. Each junction is traversed with a quadratic
// curve tangent to both lanes, rather than a snap rotation at a corner.
function crossesWalk(route,column,junction,side){
  return route.b.x===column&&route.b.z===junction&&
    (Math.sign(route.a.x-column)===side||Math.sign(route.c.x-column)===side);
}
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
    if(other?.has(c)&&(r.inlet.l-r.along<15.71||c.speed>1.47))return true;
    // Hold at the entry line, including when the occupied crosswalk is
    // around the bend at the far end of this car's turn.
    // The outer edge of the second driving lane is 4.4 m from centre.
    // Once the pedestrian is past it, a stopped car can start moving.
    for(let w of crowd){
      if(w.crossing&&(w.z-w.junction)*w.dir<4.4&&crossesWalk(r,w.column,w.junction,w.side))return false;
    }
    if(!other)locks.set(r.b,other=new Set());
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
    // The front bumper extends 2.302 m from the origin. Measure the
    // crossing at the painted line, with 27 cm of stopping clearance.
    const atLine=13.25+2.302;
    if(left<34&&route.turn)limit=min(limit,7.56+max(0,left-15)*.4);
    if(left>corner&&left<38){
      const phase=route.signal?signalState(route.signal,t):2;
      if(left>=atLine&&phase!==2&&!(phase===1&&c.speed>.94&&stopLine<c.speed*.61)){
        gap=max(0,stopLine);
      }else if(stopLine<6.6&&!reserve(c)){
        gap=max(0,stopLine);
      }
    }
    const avoid=other=>{
      if(other===c||abs(other.z-c.z)>29||abs(other.x-c.x)>29)return;
      const following=other.recovering?null:other.route;
      if(following?.a===route.a&&following.b===route.b&&following.along>route.along){
        const g=following.along-route.along;
        if(g<8.82)gap=min(gap,max(0,g-6.24));
      }
      const x=other.x-c.x,z=other.z-c.z,long=x*dx+z*dz;
      if(long<=0||long>27)return;
      const side=abs(x*dz-z*dx);
      const crossing=abs(dx*cos(other.yaw)+dz*sin(other.yaw));
      if(side>1.95+.79*crossing)return;
      const margin=crossing>.5?4.46:5.86;
      if(!following||other.speed<.5||long<margin+1)gap=min(gap,max(0,long-margin));
      else limit=min(limit,max(0,other.speed+(long-margin-2)*1.18));
      if(long<margin-.62)gap=0;
    };
    for(const car of roster)avoid(car);
    for(const car of police)avoid(car);
    function pedestrian(w){
      const x=w.x-c.x,z=w.z-c.z,long=x*dx+z*dz;
      if(long<=0||long>=19.6)return;
      const side=x*dz-z*dx;
      // Anticipate people who are about to enter this lane. Testing only
      // their present position lets vehicles edge onto the crosswalk.
      const future=side-(w.crossing?w.dir*dx*6.6:0);
      if(min(side,future)<2.05&&max(side,future)>-2.05)
        gap=min(gap,max(0,long-3.85));
    }

    for(const w of crowd)if((w.crossing||w.reaction||w.flee>0)&&abs(w.x-c.x)<18&&abs(w.z-c.z)<18)pedestrian(w);
    // A driver can brake for someone in the road but cannot stop in one
    // frame when a runner steps in front. Keep the hard limit for signals.
    const hardGap=gap;
    if(ped&&!ped.swim&&ped.perch!==c)pedestrian(ped);
    if(gap<Infinity)limit=min(limit,sqrt(2*6.7*gap));
    if(gap<.095)limit=0;
    c.blocked=limit<.1?c.blocked+dt:0;
    const before=c.speed;
    c.speed=clamp(limit,max(0,c.speed-10.27*dt),c.speed+3.81*dt);
    c.speed=min(c.speed,hardGap/dt);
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
function pedestrianSystem(crowd,roster,collision){
  // Group neighbors by pavement, once. Opposite flows keep to their right.
  const paths=crowd.map(w=>{
    const column=roadsX.reduce((a,b)=>abs(b-w.base)<abs(a-w.base)?b:a);
    const peers=crowd.filter(q=>q!==w&&abs(q.base-w.base)<4);
    w.side=Math.sign(w.base-column);w.column=column;
    return {w,column,peers,side:w.side};
  });
  return function moveCrowd(player,dt,time,horn){
    for(let {w,column,peers,side} of paths){
      if(w.reaction)continue;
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
      const crossing=abs(junction)<w.limit&&across<0&&across>-768&&(across<-576||across>-384||bridges.includes(junction));
      let stop=false;
      const atCurb=crossing&&offset>=9.72&&offset<10.94;
      if(atCurb&&!w.crossing){
        // Finish crossing before the perpendicular green. Never begin a
        // full street crossing on the last seconds of a walk phase.
        if(signal){
          const lamp={x:column,z:junction,axis:'z'};
          if(signalState(lamp,time)!==2||signalState(lamp,time+5.11)!==2)stop=true;
        }
        for(const c of roster){
          const r=c.route;
          if(r&&crossesWalk(r,column,junction,side)){
            const approach=r.inlet.l-r.along;
            if(approach<15.71||approach<22.55&&c.speed>1.47){stop=true;break}
          }
          if(abs(c.z-junction)<8.86&&abs(c.x-w.x)<(abs(c.speed)>1.47?10:2.89)){stop=true;break}
        }
      }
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
      const pace=urgent?3.94:crossing&&inStreet?max(1.84,w.pace):w.pace;
      // Aim through the crosswalk itself. Staying on the sidewalk's center
      // line would take a pedestrian right through a waiting car's front bumper.
      const scale=crossing?clamp((20-abs(offset))/8.45):0;
      const lane=mix(w.base,column+side*11.24,scale)-w.dir*.416;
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
          if(along>.0&&along<.69&&separation<.469)vz=0;
        }
      }
      if(nearCar&&!urgent&&roadSpeed(player)<3.25)vx=Math.sign(w.x-player.x||1)*1.68;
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
      if(w.dodge>0){
        const scale=4.58*ease01((.55-w.dodge)/.14);
        vx=scale*w.escapeX;vz=scale*w.escapeZ;
        if(!collision.clear(w.x+.17*vx,w.z+.17*vz,.28,.12)){
          vx=0;vz=w.dir*scale;
        }
      }
      if(w.wait>0)vz=vx=0;
      if(d<18&&!player.kind&&d<.97)vx=Math.sign(w.x-player.x||1)*1.7;
      const oldX=w.x,oldZ=w.z;
      if(abs(w.z+vz*dt)>max(w.limit,abs(w.z))){w.dir=-Math.sign(w.z);vz=0}
      else if(collision.clear(w.x+vx*dt,w.z+vz*dt,.26,.12)){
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
      w.look=approach(w.look||0,d<4.8||w.startle?clamp(nearAngle(w.yaw,headingTo(w,player)),-.81,.81):0,7,dt);
    }
  };
}
