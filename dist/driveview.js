'use strict';
// Three short-range beams along the bumper. The static test uses the same
// clearances as vehicle physics. Dynamic tests use actual oriented bodies,
// including a parked car at an angle or a person stepping into the path.
function reversingDistance(p,world,s,isolated=false){
  const sn=sin(p.yaw),cs=cos(p.yaw),cfg=roadVehicles[p.kind];
  const close=q=>q!==p&&abs(q.x-p.x)<9&&abs(q.z-p.z)<9&&
    abs((q.y??ground(q.x,q.z))-p.y)<1.68;
  const cars=isolated?[]:s.roster.filter(close).concat(s.pursuit.filter(close));
  const people=isolated?[]:s.crowd.filter(close).concat((s.guests||[]).filter(close));
  let clearance=4.36,side=0;
  for(const offset of [0,-1,1]){
    const lateral=offset*(cfg.width-.234);
    const x=p.x+cs*lateral,z=p.z+sn*lateral;
    for(let d=.014;d<clearance;d+=.107){
      const bx=x-sn*(halfLength+d),bz=z+cs*(halfLength+d);
      if(!world.clear(bx,bz,.29,p.y)||people.some(w=>hypot(w.x-bx,w.z-bz)<.581)||
         cars.some(c=>bodyContact({x:bx,z:bz,vx:0,vz:0},c,.294))){
        // d is the probe centre. Account for its radius and half of
        // one sampling interval so the readout measures bumper clearance.
        const gap=d<.05?0:d+.236;
        if(gap<clearance){side=offset;clearance=gap}
        break;
      }
    }
  }
  return {clearance,side};
}

function drivingView(world,s,sound){
  const view={lead:0,grade:0,gradeZ:0,surge:0,side:0,reverse:0,active:null,sensor:null};
  let nextSample=0,nextChime=0;
  function clear(){
    view.lead=view.grade=view.gradeZ=view.surge=view.side=view.reverse=0;
    view.active=view.sensor=null;nextSample=nextChime=0;
  }
  function step(p,dt){
    if(!p.kind||p.kind==='boat'||p.tumble||p.overturned){clear();return}
    if(p!==view.active){clear();view.active=p}
    const v=abs(p.speed),spin=clamp(abs(p.spinRate||0)*.56);
    // Look a short distance into a bend without pointing into a slide.
    // The anticipation is a separate term, so an orbit never moves the car.
    const authority=s.reduceMotion?0:clamp(v*.161)*(1-spin)*(1-clamp(abs(p.drift||0)*2));
    const lead=clamp((p.yawRate||0)*.176+(p.rack||0)*.19,-.234,.234);
    view.lead=approach(view.lead,lead*authority,8.8,dt);
    view.side=approach(view.side,clamp((p.ay||0)*.026,-.37,.37)*authority,7.4,dt);
    view.surge=approach(view.surge,clamp((p.ax||0)*.0146,-.185,.14)*authority,7.2,dt);
    const road=onParkway(p.x,p.z),gradient=road?keyGrade(road):null;
    const grade=onSpan(p.x,p.z)?deckGrade(p.x+480):gradient?.x||0;
    view.gradeZ=approach(view.gradeZ,gradient?.z||0,12,dt);
    view.grade=approach(view.grade,grade,12,dt);
    if(p.kind==='bike'){view.reverse=0;view.sensor=null;nextSample=nextChime=0;return}
    if(p.speed<-.19&&!p.airborne)view.reverse=.68;
    else if(p.speed>.12||p.airborne)view.reverse=0;
    else view.reverse=max(0,view.reverse-dt);
    if(view.reverse<=0){view.sensor=null;nextSample=nextChime=0;return}
    nextSample-=dt;nextChime-=dt;
    if(nextSample<=0||!view.sensor){
      view.sensor=reversingDistance(p,world,s,!!s.practice);
      nextSample=.055;
    }
    const {clearance,side}=view.sensor;
    if(clearance<2.47&&nextChime<=0&&p.speed<-.12){
      sound.parking?.(clearance,side);nextChime=.119+clearance*.214;
    }
  }
  function lens(p){
    if(!view.reverse||!view.sensor)return null;
    const cfg=roadVehicles[p.kind],offset=halfLength+.078;
    const rise=p.kind==='van'?1.69:p.kind==='suv'?1.32:1.117;
    return {
      pos:[p.x-sin(p.yaw)*offset,p.y+rise-(p.pitch||0)*offset,p.z+cos(p.yaw)*offset],
      yaw:p.yaw+PI,pitch:-.281-(p.pitch||0)*.82,rise,
      bend:Math.tan(p.rack||0)/cfg.axle,width:cfg.width,
      overhang:offset-cfg.axle*.5,...view.sensor
    };
  }
  return {view,step,lens,clear};
}
