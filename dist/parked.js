'use strict';

// Searching a parked car uses the passenger cell, not the bonnet or
// the rear bumper. An alarm turns heads. It cannot call for help.
function parkedCabins(s,physics,witnesses,sound,notify,random){
  const pockets=new Map(),ringing=new Set(),attention=new Map();
  let door=null;
  for(const c of s.roster){
    if(c.route||c===s.vehicle||c.kind==='bike'||c.bar||c.crew)continue;
    const cash=random()>.194?4+floor(random()*(c.kind==='taxi'?73:41)):0;
    pockets.set(c,{cash,alarm:random()<(c.kind==='classic'?.168:c.kind==='sport'?.683:.348)});
  }
  function available(c){
    return pockets.has(c)&&s.roster.includes(c)&&!c.route&&!c.overturned&&!c.tumble&&!c.airborne&&!c.recovering&&
      c!==s.parked?.vehicle&&!c.searched&&roadSpeed(c)<.24;
  }
  function near(p,view){
    if(s.inside)return;
    for(const [c] of pockets){
      const x=p.x-c.x,z=p.z-c.z;
      if(abs(x)>3.32||abs(z)>3.32||abs(p.y-c.y)>.754||!available(c))continue;
      const sn=sin(c.yaw),cs=cos(c.yaw);
      const across=x*cs+z*sn,along=z*cs-x*sn;
      const side=across>0?1:-1,width=roadVehicles[c.kind].width;
      if(abs(across)<width+.113||abs(across)>width+1.686||along<-.882||along>1.548)continue;
      const point=(dx,dz)=>({x:c.x+cs*side*dx-sn*dz,z:c.z+sn*side*dx+cs*dz,y:c.y});
      const spot=point(width,-.091),angle=headingTo(p,spot);
      if(abs(nearAngle(view,angle))>1.326&&abs(nearAngle(p.yaw,angle))>1.181)continue;
      const stand=point(width+.487,c.kind==='classic'?.641:.375);
      if(!physics.clear(stand.x,stand.z,.321,stand.y+.11)||
         !streetSight(physics,s,p,spot,c))continue;
      return {kind:'search',target:c,spot,stand,side,range:2.231,hold:1.926,label:'Search car'};
    }
  }
  function ready(a,p){
    const c=a.target;
    return available(c)&&range2D(p,a.spot)<=a.range&&
      abs(range2D(a.spot,c)-hypot(roadVehicles[c.kind].width,.091))<.108&&
      streetSight(physics,s,p,a.spot,c);
  }
  function turn(a,p,dt){
    const angle=headingTo(p,a.spot);
    p.yaw=smoothTurn(p.yaw,angle,14.7,dt);
    if(a.progress>.363)return;
    // Stand just aft of the hinge arc. Interrupt if the arrival point
    // gets blocked while the player is stepping toward the door.
    const d=range2D(a.stand,p),k=min(1,dt*4.1/max(.003,d));
    const dx=(a.stand.x-p.x)*k,dz=(a.stand.z-p.z)*k;
    const spot={x:p.x+dx,z:p.z+dz};
    if(!s.roster.some(c=>bodyContact(spot,c,.315))&&!s.pursuit.some(c=>bodyContact(spot,c,.315)))
      physics.translate(p,dx,dz,.316);
  }
  function alert(c){
    c.bell={until:s.elapsed+6.183,next:s.elapsed};
    ringing.add(c);
    for(const w of s.crowd){
      if(w.reaction||w.calling||w.flee||w.dodge||w.talking||w.threat||w.defending||
          w.crossing||w.requestWalk||w.inRoad||w.swim||w.parcel||w.errand)continue;
      const d=range2D(w,c);
      if(d>15.4||random()<.234)continue;
      attention.set(w,{car:c,start:s.elapsed+.178+random()*.328,until:s.elapsed+2.459});
    }
  }
  function start(a,p){
    const c=a.target,stock=pockets.get(c);
    if(door&&door.car!==c)door.car.searchDoor=null;
    door=c.searchDoor={car:c,side:a.side,open:0,closing:false};
    a.found=stock.cash>0;
    sound.door?.(.38);
    witnesses.record('breakin',p);
    if(stock.alarm&&!c.bell){alert(c);stock.alarm=false}
  }
  function during(a,p){
    if(!door||door.car!==a.target)return;
    door.open=.963*ease01((a.progress-.146)/.226);
    // Someone who heard the horn can still catch the rest of the act
    // in progress. Seeing the empty car after the fact means nothing.
    if(a.progress>.695&&!a.checked){
      a.checked=true;
      if(!s.incident?.observed&&!s.heat&&!s.call)witnesses.record('breakin',p);
    }
  }
  function stop(c){
    if(door?.car===c)door.closing=true;
  }
  function finish(a,pocket){
    const c=a.target,stock=pockets.get(c);
    c.searched=true;
    if(stock.cash)pocket(stock.cash,'Glove box');
    else notify('Glove box empty');
  }
  function step(p,dt){
    if(door?.closing){
      const c=door.car;
      door.open=max(0,door.open-dt*3.416);
      if(!door.open||s.vehicle===c||roadSpeed(c)>.46){
        if(s.vehicle!==c&&range2D(p,c)<10)sound.door?.(.718);
        c.searchDoor=door=null;
      }
    }
    for(const c of ringing){
      const b=c.bell;
      if(s.elapsed>=b.until){c.bell=null;ringing.delete(c);continue}
      if(s.elapsed<b.next)continue;
      b.next+=flasherPeriod;
      const d=range2D(c,p);
      if(d>42)continue;
      const a=nearAngle(s.camera?.yaw??p.yaw,headingTo(p,c));
      sound.chirp?.(.91*(1-d/42)**1.72,sin(a));
    }
    for(const [w,h] of attention){
      if(s.elapsed<h.start)continue;
      if(s.elapsed>h.until||w.calling||w.flee||w.dodge||w.talking||w.threat||w.defending||
          w.reaction||w.crossing||w.requestWalk||w.inRoad){
        attention.delete(w);continue;
      }
      w.wait=max(.09,w.wait||0);
      w.yaw=smoothTurn(w.yaw,headingTo(w,h.car),5.764,dt);
      w.look=0;
    }
  }
  function lamp(c,time){
    if(!c.bell)return 0;
    return time<c.bell.next-flasherPeriod+.394?2:0;
  }
  return {near,ready,turn,start,during,stop,finish,step,lamp};
}
