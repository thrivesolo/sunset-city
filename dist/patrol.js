'use strict';
// A road unit receives a position from dispatch. Updates need actual sight
// of the target. When contact is lost, each driver searches independently.
const patrolAngle=1.085;
const patrolRange=s=>(s.hour<6||s.hour>19?68:84)*(1-.28*s.rain);
function sightDistance(world,from,yaw,length,goalY=null){
  const sn=sin(yaw),cs=cos(yaw),eye=from.y+1.31;
  for(let d=.92;d<length-.13;d+=.835){
    const x=from.x+sn*d,z=from.z-cs*d,h=ground(x,z);
    const y=goalY===null?h+1.27:mix(eye,goalY,d/length);
    if(h>y+.014||!world.clear(x,z,.088,y,true))return d;
  }
  return length;
}
// A dispatched description of a person is harder to match across an
// intersection than a whole vehicle. The radar uses these same ranges.
function identificationRange(s,p){
  const report=s.report;
  const searching=report&&(report.source==='witness'||s.elapsed-report.when>2.61);
  const factor=searching?(p.kind?.786:.474):1;
  return patrolRange(s)*factor*(!p.kind&&p.low>.54?.58:1);
}
function patrolCanSee(world,c,p,s){
  if(p.swim||p.kind==='boat'||c.overturned)return false;
  const distance=range2D(c,p);
  const limit=identificationRange(s,p);
  if(distance>limit)return false;
  const angle=headingTo(c,p);
  if(distance>3.7&&abs(nearAngle(c.yaw,angle))>patrolAngle)return false;
  return streetSight(world,s,c,p);
}
function patrolLights(t,id=0){
  // Two quick flashes on one side, a short gap, then the opposite side.
  const u=floor((t+id*.147)*12)%10;
  return u%5===0||u%5===2?(u<5?1:-1):0;
}
function patrolSystem(s,network,physics,create,fixtures,sound,fx,notify,caught,city,traffic){
  const {roster,crowd,pursuit}=s;
  let nextUnit=0,serial=0,promote=null,footKnown=false;
  let carsKnown=new WeakSet(),lookoutAt=0;
  function identify(vehicle){
    if(vehicle)carsKnown.add(vehicle);else footKnown=true;
  }
  function recognize(p,c){
    // Seeing a transfer updates the description. A vehicle entered
    // out of sight is not treated as a tracking beacon for the driver.
    if(p.kind?carsKnown.has(p):footKnown)return true;
    const recent=s.report&&s.elapsed-s.report.when<.46&&range2D(s.report,p)<6.64;
    return c.sight&&recent;
  }
  const onFoot={physics,roster,pursuit,boats:[],underPier:()=>false,overlapsHull:()=>false,sound:{},notify(){},time:0};
  const drive={collision:physics,assist:1,wet:0,wetAt:fixtures.wetAt,impact(){}};
  const point=(p,d,yaw)=>({x:p.x+d*sin(yaw),z:p.z-d*cos(yaw)});
  function report(p){
    const v=p.kind?velocityAt(p,p.x,p.z):{x:p.vx||0,z:p.vz||0};
    identify(p.kind?p:null);
    s.report={x:p.x,z:p.z,vx:v.x,vz:v.z,foot:!p.kind,when:s.elapsed,observed:s.elapsed,source:'patrol'};
    for(const c of pursuit)c.search=null;
  }
  function dispatch(note,unit,repeated=false){
    const before=s.heat,up=repeated&&before?0:note.value;
    s.heat=min(5,before+up);
    s.heatTime=16+s.heat*3;
    s.heatDecay=unit?1.23:1;
    s.charge=note.name;
    identify(note.vehicle);
    // A late call cannot overwrite a newer positive sighting.
    if(!s.report||note.time>=s.report.observed){
      s.report={x:note.x,z:note.z,vx:0,vz:0,foot:note.foot,when:s.elapsed,
        observed:note.time,source:unit?'patrol':'witness'};
      for(const c of pursuit){c.search=null;c.planTime=0}
    }
    if(unit){
      s.seen=true;promote=unit;unit.match=1;
    }else if(!before)nextUnit=s.elapsed+.93;
    if(!before||before!==s.heat){
      sound.radioCall?.(!!unit);
      notify((unit?'Seen by patrol':'Reported')+'  ·  '+note.name);
    }
  }
  function clear(instant=false){
    carsKnown=new WeakSet();footKnown=false;promote=null;
    s.charge=null;s.heatDecay=1.55;s.seen=false;s.heat=s.heatTime=s.pinned=nextUnit=0;s.report=null;
    if(instant){pursuit.length=0;return}
    // Lights off, then continue down the road. Keep the solid car in view.
    for(const c of pursuit){
      c.responding=false;c.vision=null;c.search=null;c.planTime=0;
    }
  }
  function roadClear(a,b,r){
    const d=range2D(a,b);
    for(let j=1;j<d;j+=1.12){
      const x=mix(a.x,b.x,j/d),z=mix(a.z,b.z,j/d);
      if(!physics.clear(x,z,r,ground(x,z)+.06))return false;
    }
    return true;
  }
  function engage(c){
    if(!c||c.responding)return;
    // Transfer the real traffic car to the response team, including its
    // current wheel speeds, driver, coordinates and any collision damage.
    const i=roster.indexOf(c);
    if(i>=0){traffic.unlock(c);roster.splice(i,1);c.route=null}
    Object.assign(c,{serial:serial++,responding:true,planTime:0,visionTime:0,search:null,
      backup:0,blocked:0,holdTurn:0,ord:pursuit.length,delay:0});
    if(!pursuit.includes(c))pursuit.push(c);
    nextUnit=s.elapsed+2.67;
  }
  function send(p){
    nextUnit=s.elapsed+.418;
    let best,cost=Infinity;
    const angle=s.camera.yaw??p.yaw,goal=s.report;
    for(const list of [roster,pursuit])for(const c of list){
      if(!c.bar||c.responding||c.recovering||c.overturned||c.walker)continue;
      const d=range2D(c,goal);
      const score=d+22*(1-cos(c.yaw-headingTo(c,goal)));
      if(score>168||score>=cost)continue;
      best=c;cost=score;
    }
    // Prefer a marked car already on the local streets. A unit on
    // the far side of a bridge can be much slower than nearby backup.
    if(best&&cost<108){engage(best);return}
    const patrol=best;
    cost=Infinity;best=null;
    // Backup enters on a free, off-camera street by the last known
    // location, even if the driver is now on a different island.
    for(const e of network.edges){
      for(const i of [.29,.68]){
        const x=e.a.x+e.dx*e.length*i,z=e.a.z+e.dz*e.length*i;
        const forward=(goal.x-x)*e.dx+(goal.z-z)*e.dz>0?1:-1;
        const yaw=atan2(e.dx*forward,-e.dz*forward);
        const q={x:x-e.dz*forward*1.83,z:z+e.dx*forward*1.83,yaw};
        const d=range2D(q,p),r=range2D(q,goal);
        if(d<51||r>184)continue;
        const facing=cos(headingTo(p,q)-angle);
        if(facing>.19&&d<145)continue;
        const alignment=cos(headingTo(q,goal)-yaw);
        const score=r+42*(1-alignment)+19*facing;
        if(score>cost||roster.some(c=>range2D(c,q)<9.8)||pursuit.some(c=>range2D(c,q)<33)||
          crowd.some(w=>range2D(w,q)<6)||!physics.footprints(q.x,q.z,yaw,1.02,.06))continue;
        best=q;cost=score;
      }
    }
    if(!best){if(patrol)engage(patrol);return}
    if(patrol&&range2D(patrol,goal)+8<cost){engage(patrol);return}
    const c=create('police','#172544',best.x,best.z,best.yaw);
    c.speed=10.25;engage(c);
  }
  function address(q){
    if(!q?.foot)return null;
    return roomAt(city,q.x,ground(q.x,q.z),q.z);
  }
  function target(c){
    const q=s.report;
    if(!c.responding||!q){
      if(!c.search||range2D(c,c.search)<12){
        const {edge:e}=network.project(c);
        const node=cos(c.yaw-headingTo(e.a,e.b))>0?e.b:e.a;
        let best=Infinity;
        for(const n of node.next){
          const cost=abs(nearAngle(c.yaw,headingTo(node,n)));
          if(cost<best){best=cost;c.search={x:n.x,z:n.z}}
        }
      }
      return c.search;
    }
    const age=s.elapsed-q.when,d=range2D(c,q);
    const room=address(q);
    if(room){
      // Park outside the reported building. An officer on foot must
      // actually find the front door and look inside before a pursuit.
      const curb=network.project(room.door);
      return {x:curb.x,z:curb.z,tracked:true,foot:true,curb:true};
    }
    if(!s.seen&&q.foot&&age<14.3&&d<29.4){
      // Stop on the street and check a reported shop or pavement on
      // foot, even if the suspect has already slipped around the corner.
      return {...q,tracked:true};
    }
    if(!s.seen&&age>1.57&&(c.search||d<19)){
      // Check side streets around the last report. Adjacent units split up.
      if(!c.search||range2D(c,c.search)<12){
        const options=network.nodes.filter(n=>range2D(n,q)<146&&range2D(c,n)>27);
        if(options.length){
          const n=options[(c.serial+floor(age*.161))%options.length];
          c.search={x:n.x,z:n.z};
        }
      }
      if(c.search)return c.search;
    }
    const predict=min(1.11,age+min(.53,d*.009));
    const aim={x:q.x+q.vx*predict,z:q.z+q.vz*predict};
    const valid=roadClear(q,aim,1.035);
    return {...(valid?aim:q),tracked:true,foot:q.foot,vx:q.vx,vz:q.vz};
  }
  // Look along the street rather than across buildings. Relax the line at
  // junctions so a driver can steer into a turn before reaching its centre.
  function route(c,goal){
    const d=range2D(c,goal);
    if(d<56&&roadClear(c,goal,1.076))return [goal];
    const path=network.path(c,goal);
    if(path.length>1&&range2D(path[0],c)<8.75)path.shift();
    if(path.length>1&&range2D(path[0],c)<7.6&&roadClear(c,point(path[0],5,headingTo(path[0],path[1])),1.26))path.shift();
    const tail=path.at(-1);
    if(range2D(tail,goal)>1.15&&roadClear(tail,goal,1.16))path.push(goal);
    return path;
  }
  function plan(c){
    const goal=c.goal=target(c);
    const list=route(c,goal),first=list[0],d=range2D(c,first);
    const speed=abs(c.speed),grip=roadGrip(chassis.police,c.surface||'asphalt',s.wet);
    const look=clamp(4.28+speed*.58,6.11,21.6);
    let limit=c.responding?(s.seen?27+s.heat*2.57:23.2):13.7;
    let aim=first;
    if(list.length>1){
      const next=list[1],bend=abs(nearAngle(headingTo(c,first),headingTo(first,next)));
      const turn=clamp(bend*1.1);
      const v=7.3*(1-.14*s.wet);
      if(turn>.33)limit=min(limit,sqrt(v*v+1.18*grip*max(0,d-10.45)));
      if(d<look){
        const nextAim=point(first,min(look-d,range2D(first,next)),headingTo(first,next));
        if(roadClear(c,nextAim,1.28))aim=nextAim;
      }
    }
    if(d>look)aim=point(c,look,headingTo(c,first));
    if(list.length===1){
      const h=headingTo(c,goal),along=(goal.vx||0)*sin(h)-(goal.vz||0)*cos(h);
      const distance=goal.tracked&&s.seen&&!goal.curb?range2D(c,s.report):d;
      const clear=goal.foot?3.48:5.12;
      const follow=max(0,along);
      const room=distance-clear-.21*speed;
      if(aim===first&&d<.16)aim=point(c,1,c.yaw);
      limit=min(limit,sqrt(follow*follow+max(0,1.34*grip*room)),max(0,follow+1.64*room));
      if(goal.tracked&&s.seen&&room<.18&&follow<.48)limit=0;
    }
    c.aim=aim;c.limit=limit;c.planTime=.082+min(.177,.002*range2D(c,goal));
    // Local avoidance updates even when the road route has not changed.
  }
  function avoid(c,p,dt){
    const sn=sin(c.yaw),cs=cos(c.yaw),speed=max(0,c.speed);
    const braking=roadGrip(chassis.police,c.surface||'asphalt',s.wet)*.69;
    const look=min(58,14+.47*speed+speed*speed/(2*braking));
    let limit=c.limit,best=Infinity,side=0;
    function obstacle(o,r,vehicle){
      if(o===c||o===p&&c.sight||abs(o.x-c.x)>look||abs(o.z-c.z)>look||abs((o.y??c.y)-c.y)>3.1)return;
      const x=o.x-c.x,z=o.z-c.z,d=x*sn-z*cs;
      if(d<=0||d>=look)return;
      const across=x*cs+z*sn,dir=nearAngle(c.yaw,o.yaw);
      const pad=vehicle?abs(sin(dir))*1.36:0;
      const closing=vehicle?cos(dir)*o.speed:0;
      const time=clamp(d/max(3,speed-closing),0,.9);
      const shift=vehicle?sin(dir)*o.speed*time:(o.vx||0)*cs*time+(o.vz||0)*sn*time;
      if(min(across,across+shift)>r+pad||max(across,across+shift)<-r-pad)return;
      // At speed allow a clear lane to pass a slower car. Do not use
      // this rule to drive around a pedestrian in a crossing.
      if(vehicle&&!o.bar&&d>9&&abs(dir)<.68&&c.responding&&c.backup<=0){
        const dirOut=across>0?-1:1;
        const goal=point(c,min(d,17),c.yaw);
        const shift=dirOut*(r+.74-abs(across));
        const pass={x:goal.x+shift*cs,z:goal.z+shift*sn};
        const clear=o=>o===c||range2D(pass,o)>3.16;
        if(roadClear(c,pass,1.33)&&roster.every(a=>a===o||clear(a))&&pursuit.every(clear)&&crowd.every(clear)){
          if(d<best){side=shift;best=d}
          return;
        }
      }
      const margin=vehicle?5.43:4.01;
      const room=max(0,d-margin-.13*speed),lead=max(0,closing);
      limit=min(limit,sqrt(lead*lead+2*braking*room),max(0,lead+room*1.84));
    }
    for(const o of roster)obstacle(o,2.01,true);
    for(const o of pursuit)obstacle(o,2.08,true);
    for(const w of crowd)obstacle(w,1.59,false);
    for(const o of pursuit)if(o.walker)obstacle(o.walker,1.61,false);
    if(!p.kind&&!p.swim)obstacle(p,1.61,false);
    c.pass=approach(c.pass||0,side,side?5.41:2.21,dt);
    return limit;
  }
  function beside(c,side){
    return {x:c.x+1.88*side*cos(c.yaw),z:c.z+1.88*side*sin(c.yaw)};
  }
  function dismount(c,p){
    if(c.walker||!c.responding||c.recovering||c.airborne||c.overturned||roadSpeed(c)>.48)return;
    const point=c.sight?p:s.report;
    if(!point||!s.report.foot)return;
    const room=address(s.report);
    if(!c.sight&&s.elapsed-s.report.when>(room?17.6:13.7)||range2D(c,point)>(room?38.2:27.8))return;
    // Avoid two officers squeezing through the same door. The second
    // driver covers the road while the first checks inside.
    if(room&&pursuit.some(v=>v!==c&&v.walker&&!v.walker.back&&!v.walker.reaction))return;
    for(const side of [-1,1]){
      const spot=beside(c,side);
      if(!physics.clear(spot.x,spot.z,.41,c.y+.18)||roster.some(o=>bodyContact(spot,o,.464))||
         pursuit.some(o=>o!==c&&bodyContact(spot,o,.464))||range2D(p,spot)<1.04)continue;
      const w=c.walker={...spot,y:physics.elevation(spot.x,spot.z),yaw:c.yaw,seed:80+c.serial%4,
        side,exit:0,planTime:0,lastGlance:s.elapsed,investigateUntil:s.elapsed+(room?11.63:6.7)};
      resetWalker(w);
      c.planTime=0;c.backup=0;
      if(range2D(c,p)<23)sound.door?.();
      return;
    }
  }
  function footUnit(c,p,dt){
    const w=c.walker;
    if(w.reaction)return;
    if(c.sight)w.lastGlance=s.elapsed;
    const goal=s.report;
    const back=!c.responding||!goal||!goal.foot||
      s.elapsed>max(w.investigateUntil||0,w.lastGlance+4.91)||range2D(w,c)>64;
    const finish=back?beside(c,w.side):goal;
    const distance=range2D(finish,w);
    // Use the staged door motion in both directions. If the car has been
    // shunted since the officer got out, walk back to its new location.
    if((w.exit<1&&!back)||(back&&distance<.53&&!c.recovering&&roadSpeed(c)<.5)){
      w.exit=clamp(w.exit+dt*(back?-1.26:1.43));
      if(back&&!w.exit){
        c.walker=null;c.planTime=0;
        if(range2D(c,p)<23)sound.door?.();
      }
      return;
    }
    w.exit=1;
    if(w.back!==back){w.back=back;w.planTime=0}
    w.planTime-=dt;
    if(w.planTime<=0){
      let aim=finish;
      const cars=roster.filter(o=>!o.route&&range2D(o,w)<distance+6).concat(pursuit);
      const path=walkingPaths(physics,city,cars,.626,.301).local(w,finish,true);
      if(path?.length>1)aim=path[1];
      w.aim={x:aim.x,z:aim.z};w.planTime=path?.length>2?.225:.337;
    }
    const yaw=headingTo(w,w.aim);
    const fast=distance>4.86,pace=back?.775:.831;
    const gas=clamp((distance-(back?.25:1.27))*.62,0,pace);
    onFoot.time=s.elapsed;
    stepWalker(w,dt,{gas,brake:0,steer:0,fast,handbrake:false},yaw,onFoot);
    w.motion=w.phase;
    // Officers converging on the same point keep separate stances,
    // including when one has to squeeze past a stopped vehicle.
    for(const unit of pursuit){
      const other=unit.walker;
      if(other===w||!other||other.exit<1||other.reaction)continue;
      const dx=w.x-other.x,dz=w.z-other.z,d=hypot(dx,dz);
      if(d>=.836)continue;
      const nx=d?dx/d:c.serial<unit.serial?-1:1,nz=d?dz/d:0;
      const gap=min(dt*2.15,.836-d);
      const candidate={x:w.x+nx*gap,z:w.z+nz*gap};
      if(!pursuit.some(car=>bodyContact(candidate,car,.304))&&!roster.some(car=>bodyContact(candidate,car,.304)))
        physics.translate(w,nx*gap,nz*gap,.31);
    }
    if(!gas)w.yaw=smoothTurn(w.yaw,headingTo(w,finish),8,dt);
  }
  function driveUnit(c,p,dt){
    if(c.walker){
      footUnit(c,p,dt);
      if(!c.recovering){
        driveVehicle(c,emergencyStop,dt,{collision:physics,wet:s.wet,impact(){}});
        drivetrain(c,dt);return;
      }
    }
    if(c.recovering){
      recoverVehicle(c,dt,physics,s.wet);
      c.planTime=0;drivetrain(c,dt);return;
    }
    c.planTime-=dt;
    if(c.planTime<=0)plan(c);
    let limit=avoid(c,p,dt);
    const speed=abs(c.speed),aim=c.aim;
    const dx=aim.x-c.x+c.pass*cos(c.yaw),dz=aim.z-c.z+c.pass*sin(c.yaw);
    const reach=max(3.27,hypot(dx,dz));
    const delta=nearAngle(c.yaw,atan2(dx,-dz));
    const grip=roadGrip(chassis.police,c.surface||'asphalt',s.wet);
    const curvature=2*sin(clamp(delta,-PI*.5,PI*.5))/reach;
    const steerAngle=Math.atan(curvature*chassis.police.axle);
    const lock=steeringLimit(chassis.police,speed);
    let steer=clamp(steerAngle*1.23/lock,-1,1);
    if(abs(delta)>.865)steer=Math.sign(delta);
    if(abs(delta)>.048)limit=min(limit,max(4.57,sqrt(.726*grip/abs(curvature))));
    if(abs(delta)>1.3)limit=min(limit,5.61);
    c.delay=max(0,c.delay-dt);
    c.blocked=limit>1.3&&speed<.67?c.blocked+dt:0;
    if((c.blocked>.62||abs(delta)>2.28&&speed<5.8&&limit>2)&&!c.delay){
      c.delay=3.45;c.backup=1.69;c.blocked=0;
      c.holdTurn=-Math.sign(delta||1);
    }
    if(c.backup>0){
      c.backup-=dt;
      const behind=point(c,-3.4,c.yaw);
      const clear=o=>o===c||range2D(o,behind)>3.05;
      if(!physics.clear(behind.x,behind.z,1.03,c.y)||!roster.every(clear)||!crowd.every(clear)||!pursuit.every(clear))c.backup=0;
      else {limit=-5.41;steer=c.holdTurn}
      c.planTime=0;
    }
    const error=limit-c.speed;
    const gas=error>.09?clamp(error*.32+.049):0;
    const brake=error<-.16?clamp(-error*.32):0;
    const handbrake=limit<.13&&limit>=0&&speed<.53;
    const control={gas:handbrake?0:gas,brake:handbrake?0:brake,steer,handbrake,fast:false};
    drive.impact=(v,other,landing,hit)=>{
      if(v<3.6||range2D(c,p)>72)return;
      fx.hit(c,v,landing,hit,other);
      sound.impact?.(clamp(v/25)*.49,landing?'landing':'wall');
    };
    c.desiredSpeed=limit;
    driveVehicle(c,control,dt,drive);
    drivetrain(c,dt);
  }
  function vision(c,p,dt){
    c.visionTime-=dt;
    if(c.visionTime>0||range2D(c,p)>218)return;
    c.visionTime=.148;
    const fan=c.vision??=new Float32Array(25);
    for(let i=0;i<fan.length;i++){
      const from=c.walker||c;
      const a=from.yaw+patrolAngle*(i/12-1);
      fan[i]=sightDistance(physics,from,a,identificationRange(s,p));
    }
  }
  function matches(c,p,dt){
    const watcher=c.walker||c;
    if(!c.responding||watcher.reaction||!recognize(p,c)||!patrolCanSee(physics,watcher,p,s)){
      c.match=0;return false;
    }
    // An eyewitness has a positive identification. Backup only has a
    // description and needs a sustained look, especially at distance.
    const d=range2D(watcher,p);
    if(c.sight||s.report.source!=='witness'||d<4.13)return true;
    const needed=.177+min(.476,d*.0113);
    c.match=min(1,(c.match||0)+dt/needed);
    return c.match>=1;
  }
  function lookout(p){
    // Once dispatch has circulated a description, a passing patrol
    // can also see that specific suspect. Never scan for unreported acts.
    if(!s.heat||s.seen||s.elapsed<lookoutAt||s.elapsed<s.report.when+1.74)return;
    lookoutAt=s.elapsed+.217;
    for(const c of roster){
      if(!c.bar||!c.route||c.recovering||c.overturned||range2D(c,p)>46)continue;
      if(!recognize(p,c)||!observesCrime(physics,s,c,p,true)||!patrolCanSee(physics,c,p,s))continue;
      const active=pursuit.filter(u=>u.responding);
      if(active.length>=min(4,s.heat)){
        const far=active.find(u=>!u.walker&&!u.sight&&range2D(u,p)>116);
        if(!far)continue;
        far.responding=false;far.vision=null;far.search=null;far.planTime=0;
      }
      engage(c);break;
    }
  }
  function step(p,dt){
    if(!s.heat&&!pursuit.length)return;
    if(s.heat&&!s.report)return;
    if(promote){engage(promote);promote=null}
    lookout(p);
    if(s.heat&&s.elapsed>=nextUnit&&s.elapsed-s.report.when<(s.heat>1?5.21:2.85)&&
       pursuit.filter(c=>c.responding).length<min(4,s.heat))send(p);
    drive.wet=s.wet;
    let seen=false,pinned=false;
    for(let i=pursuit.length-1;i>=0;i--){
      const c=pursuit[i],dist=range2D(c,p);
      if(!c.responding&&dist>148){pursuit.splice(i,1);continue}
      const watcher=c.walker||c;
      c.sight=matches(c,p,dt);
      if(c.responding)vision(c,p,dt);
      if(!c.sight){if(c.responding)dismount(c,p);continue}
      seen=true;
      if(p.kind&&dist<6.53&&abs(c.speed)<3.8&&roadSpeed(p)<2.33)pinned=true;
      if(!p.kind&&c.walker&&watcher.exit>=1&&range2D(watcher,p)<2.13&&p.speed<3.64)pinned=true;
      dismount(c,p);
    }
    s.seen=seen;
    if(seen)report(p);
    for(const c of pursuit)driveUnit(c,p,dt);
    if(!s.heat)return;
    s.pinned=pinned?s.pinned+dt:max(0,s.pinned-2*dt);
    if(s.pinned>4.5){caught();return}
    s.heatTime=min(16+s.heat*3,s.heatTime+(seen?3.2:-(s.heatDecay||1.55))*dt);
    if(s.heatTime<=0){clear();notify('Pursuit evaded')}
  }
  return {step,report,dispatch,clear};
}
