'use strict';

// Keep the boulevard, main shopping streets and the bridge approaches
// busier than the quieter residential blocks. New sessions vary the
// drivers, gaps, paint and routes without changing the physical map.
function localTraffic(network,traffic,roster,auto,physics,random){
  let added=0;
  const models=['sedan','suv','sedan','classic','taxi','sport','sedan','suv','classic','taxi','van','van'];
  const colors=['#f2f0e6','#202c38','#b85f3a','#799e9b','#9c3246','#e4c082',
    '#264a5d','#7983a5','#c3cacc','#34553f','#e5b241','#7f6770'];
  const choice=list=>list[floor(random()*list.length)];
  const {at}=network,by=a=>at.get(a.join(','));
  function populate(a,b,t,downtown,forced){
    if(!a||!b)return;
    const cruise=8.91+random()*5.41;
    const {route,x,z,yaw}=traffic.arrival(a,b,t,cruise);
    // No overlapping entrance queues, moving cars boxed into parked
    // vehicles, or passengers spawning in a junction or across a signal.
    for(const c of roster){
      const dx=x-c.x,dz=z-c.z;
      if(abs(dx)>21||abs(dz)>21)continue;
      const u=dx*route.inlet.dx+dz*route.inlet.dz;
      const v=dx*route.inlet.dz-dz*route.inlet.dx;
      if(abs(v)<2.676&&abs(u)<(c.route?downtown?18.12:20.35:7.12))return;
    }
    if(!physics.footprints(x,z,yaw,1.06,ground(x,z)))return;
    const kind=forced||choice(models);
    const paint=kind==='van'?choice(deliveryLiveries)[0]:kind==='taxi'?'#ffb821':choice(colors);
    const c=auto(kind,paint,x,z,yaw,route);
    c.speed=cruise*(.53+.286*random());
    route.downtown=downtown;
    roster.push(c);added++;
  }
  const onOcean=by([0,0]),mirage=by([0,96]);
  for(const [a,b,t,kind] of [[onOcean,mirage,9.842,'van'],[onOcean,mirage,52,'taxi'],
      [mirage,onOcean,52.84,'classic'],[mirage,onOcean,21.84,'suv']]){
    populate(a,b,t+random()*3.73,true,kind);
  }
  const main=network.edges.filter(({a,b})=>
    (a.x===b.x&&a.x>=-96&&abs(a.z)<245)||
    (a.z===b.z&&abs(a.z)<100&&a.x>=-288));
  const coasts=network.edges.filter(e=>e.length>115);
  const corridors=network.edges.filter(({a,b})=>
    (a.z===b.z&&bridges.includes(a.z))||(a.x===b.x&&[-384,-672].includes(a.x)));
  function seedLane(list,count,downtown=false){
    const end=added+count;
    for(let j=0;j<count*24&&added<end;j++){
      const link=choice(list);
      let {a,b,length}=link;
      if(random()<.5)[a,b]=[b,a];
      populate(a,b,20.88+(length-42.57)*random(),downtown);
    }
  }
  seedLane(main,29,true);seedLane(coasts,9);seedLane(corridors,19);
  seedLane(network.edges,max(0,105-added));
  for(const c of roster){
    if(!c.route)continue;
    c.driverSeed=c.bar?81:1+floor(random()*23);
    c.passengerSeed=c.bar||random()>.214?null:1+floor(random()*23);
  }
}

// Walkable strips on the cross streets. Use the real collision geometry,
// including awnings, benches and planters. Cache only the static result,
// never the people, random stream or their activity from a previous visit.
const pavementPlans=new WeakMap();
function districtPavements(city,network,world){
  if(pavementPlans.has(city))return pavementPlans.get(city);
  const plan=[];
  function open(x,z,width){
    return world.clear(x,z,width,.11)&&!city.guests.some(g=>
      abs(g.x-x)<width+.39&&abs(g.z-z)<width+.39);
  }
  function strip(x,z,length,north,radius,kind,level=0){
    // Leave space on both ends to round a corner rather than spin in place.
    let start=null;
    for(let u=0;u<=length+.41;u+=.41){
      const a=north?x:x+u,b=north?z+u:z;
      const valid=u<length&&open(a,b,radius+.374)&&ground(a,b)>level;
      if(valid&&start===null)start=u;
      if(!valid&&start!==null){
        const span=u-start-.41;
        if(span>(kind==='street'?23:14.2)){
          plan.push({x:north?x:x+start,z:north?z+start:z,north,span,radius,kind});
        }
        start=null;
      }
    }
  }
  for(const {a,b,length} of network.edges){
    if(a.z!==b.z||length!==96)continue;
    for(const sign of [-1,1]){
      strip(min(a.x,b.x)+16.75,a.z+sign*12.568,62.5,false,.517,'street');
    }
  }
  // Promenade on the inland side of the palms, then the paved beachfront.
  strip(16.633,-401,801,true,.546,'promenade');
  strip(22.457,-401,801,true,.535,'promenade');
  for(const [start,end] of [[-401,-88],[-63,399]]){
    strip(26.154,start,end-start,true,.566,'beach',-.082);
    strip(39.782,start,end-start,true,.523,'sand',-.082);
    strip(47.054,start,end-start,true,.527,'runner',-.082);
  }
  plan.push({x:26.771,z:-76,north:false,span:37.58,radius:2.726,kind:'pier'});
  pavementPlans.set(city,plan);
  return plan;
}

// Two lanes joined by smooth semicircles, parameterised by distance. A
// person may fall, stop for directions, take a photo, or leave the group.
// Each individual owns their position and resumes from that same point.
function walkwayPoint(path,u,out){
  const {x,z,span,half,radius,north}=path;
  const sign=u<half?1:-1,t=sign===1?u:u-half;
  const turn=t>span?(t-span)/radius:0;
  const sn=turn?sin(turn):0,cs=turn?cos(turn):1;
  const length=sign>0?min(span,t):span-min(t,span);
  const along=length+sign*radius*sn,across=-sign*radius*cs;
  out.x=x+(north?-across:along);out.z=z+(north?along:across);
  out.dx=sign*(north?-sn:cs);out.dz=sign*(north?cs:sn);
  out.curve=turn>0;
}
function districtLife(s,city,network,world,random){
  const point={},people=[];
  const actors=['check','refresh','selfie'];
  for(const strip of districtPavements(city,network,world)){
    const {kind,x,z,span,radius}=strip;
    const half=span+radius*PI,lap=half*2,path={...strip,half,lap,members:[]};
    const busy=x>=-306&&abs(z)<222;
    const amount=kind==='street'?1+(random()<(busy?.92:.44)?1:0)+(busy&&span>51&&random()<.46?1:0):
      kind==='pier'?11:max(1,round(span/(kind==='promenade'?18.47:kind==='sand'?34:kind==='runner'?44:32)));
    const interval=lap/amount,origin=random()*interval;
    const pace=kind==='runner'?3.473:1.097+random()*.356;
    for(let i=0;i<amount;i++){
      const distance=(origin+interval*(i+random()*.27))%lap;
      walkwayPoint(path,distance,point);
      const runner=kind==='runner'||kind==='promenade'&&random()<.208;
      const seed=runner?17+floor(random()*6):1+floor(random()*32);
      const w={walk:path,seed,x:point.x,z:point.z,base:point.x,yaw:atan2(point.dx,-point.dz),
        motion:random()*TAU,pace:runner?3.071+random()*.914:pace*(.888+.226*random()),
        dir:1,distance,moving:true,run:runner?.71:0,gait:1,runner,
        restIn:random()*(runner?34:15.1),speed:pace,activity:null,wait:0,
        immune:0,flee:0,startle:0,dodge:0,look:0};
      path.members.push(w);people.push(w);s.crowd.push(w);
    }
  }
  function pause(w,kind,duration,yaw,partner){
    w.activity={kind,duration,yaw,elapsed:0,partner};
    w.restIn=duration+9.9+random()*(w.runner?34:17.92);
  }
  // Start in the middle of life on the promenade. A new visit should
  // not make every local begin walking on the same beat.
  for(const w of people)if(w.restIn<2.409&&!w.runner){
    visit(w,null);
    const act=w.activity;
    act.elapsed=act.duration*(.219+random()*.531);
    w.yaw=act.yaw;w.speed=0;w.gait=0;w.moving=false;
  }
  function interrupt(w){
    const other=w.activity?.partner;
    if(other?.activity?.partner===w)other.activity=null;
    w.activity=null;
  }
  function visit(w,near){
    const path=w.walk;
    // A pair meeting on opposite sides of the walk can stop to talk.
    if(near&&!near.activity&&!near.runner&&!near.flee&&!near.talking&&!near.reaction&&
        !near.threat&&!near.calling&&!near.defending&&range2D(near,w)<2.16){
      const seconds=3.96+random()*4.69;
      pause(w,'talk',seconds,0,near);pause(near,'listen',seconds,0,w);
      return;
    }
    const kind=w.runner?'stretch':actors[floor(random()*3)];
    const yaw=kind==='selfie'?path.kind==='street'?Math.sign(path.z-round(path.z/96)*96)*PI/2:
        path.kind==='pier'?0:-PI/2:w.yaw+random()*.924-.462;
    pause(w,kind,kind==='refresh'?2.73:kind==='selfie'?3.05+random()*1.2:2.42+random()*2.84,yaw);
  }
  // Low-speed shuffling on a turn and a brief pause at a lookout have
  // different footwork. Measure displacement after avoidance to avoid
  // skating whenever a runner catches up with a strolling couple.
  function advance(w,p,dt,horn){
    const path=w.walk;
    if(w.shallows)return;
    if(w.reaction||w.calling||w.threat||w.defending||w.watching?.t>=0){
      if(w.activity)interrupt(w);
      w.speed=0;w.moving=false;w.gait=approach(w.gait,0,15,dt);return;
    }
    w.immune=max(0,w.immune-dt);w.flee=max(0,w.flee-dt);
    w.startle=max(0,w.startle-dt);w.dodge=max(0,w.dodge-dt);
    w.wait=max(0,w.wait-dt);w.restIn-=dt;
    walkwayPoint(path,w.distance,point);
    const dx=w.x-p.x,dz=w.z-p.z,dist2=dx*dx+dz*dz;
    const near=dist2<18*18&&abs(p.y-world.elevation(w.x,w.z))<2.6;
    if(near&&!w.startle&&!w.talking&&!w.flee){
      const speed=roadSpeed(p);
      const vehicle=p.kind&&p.kind!=='boat',blast=vehicle&&horn>0&&dist2<10.6**2;
      if(blast||speed>(vehicle?3.04:4.61)){
        const v=velocityAt(p,p.x,p.z),along=(dx*v.x+dz*v.z)/(speed||1);
        const side=(dz*v.x-dx*v.z)/(speed||1);
        if(blast||along>.62&&along<speed*.62+(vehicle?2.4:1.18)&&abs(side)<(vehicle?2.25:1.016)){
          w.startle=2.08;w.dodge=.55;w.flee=1.36;
          const sign=Math.sign(side)||1;
          w.escapeX=speed>1?-sign*v.z/speed:dx/(sqrt(dist2)||1);
          w.escapeZ=speed>1?sign*v.x/speed:dz/(sqrt(dist2)||1);
        }
      }
    }
    const urgent=w.flee>0;
    if(urgent&&!w.runningAway){
      // The calling and combat systems can set a north/south escape
      // direction. Project it onto this actual sidewalk instead.
      if(dx*point.dx+dz*point.dz<0)w.dir=-1;
      else w.dir=1;
    }
    w.runningAway=urgent;
    if(!urgent&&w.dir<0)w.dir=1;
    const busy=urgent||w.talking||w.dodge||w.wait;
    if(busy&&w.activity)interrupt(w);
    let gap=Infinity,friend=null,passing=0;
    for(const other of path.members){
      if(other===w||abs(w.x-other.x)>4.5||abs(w.z-other.z)>4.5)continue;
      const x=other.x-w.x,z=other.z-w.z;
      const along=(x*point.dx+z*point.dz)*w.dir;
      const lat=x*point.dz-z*point.dx;
      if(abs(lat)>.719&&along>.48&&along<1.46&&!friend)friend=other;
      if(along>0&&abs(lat)<.69)gap=min(gap,along);
      if(along>-.54&&along<2.16&&abs(lat)<.58&&other.dir!==w.dir)passing=-w.dir*.466;
    }
    if(!busy&&!w.activity&&!point.curve){
      if(friend&&w.restIn<6.21&&!w.runner&&friend.restIn<7.59)visit(w,friend);
      else if(w.restIn<=0&&gap>2.36)visit(w,null);
    }
    const act=w.activity;
    if(act&&(act.elapsed+=dt)>=act.duration)w.activity=null;
    const turn=point.curve?min(1.35,path.radius*2.02):Infinity;
    const pace=urgent?4.16:w.pace*(s.rain>.3&&!w.runner?1.24:1);
    const target=(act||w.talking||w.wait||w.dodge)?0:min(turn,pace,max(0,(gap-.954)*2.5));
    w.speed=approach(w.speed,target,target>w.speed?5.49:12.93,dt);
    const onTrack=hypot(point.x-w.x,point.z-w.z);
    const travel=min(w.speed*dt,max(0,gap-.795))*(onTrack>1.13?.31:1);
    w.distance=(w.distance+w.dir*travel+path.lap)%path.lap;
    walkwayPoint(path,w.distance,point);
    let avoid=passing;
    if(near&&dist2<(p.kind?4.31:1.71)**2&&!w.talking&&!w.dodge){
      const side=dx*point.dz-dz*point.dx;
      const safe=p.kind?1.98:.819;
      const separation=safe-abs(side);
      if(separation>0)avoid=(Math.sign(side)||1)*min(separation,.83);
    }
    const gx=point.x+point.dz*avoid,gz=point.z-point.dx*avoid;
    const vx=gx-w.x,vz=gz-w.z;
    const amount=min(1,dt*max(2.29,w.speed+.55)/(hypot(vx,vz)||1));
    let mx=vx*amount,mz=vz*amount;
    if(w.dodge>0){
      const scale=3.914*dt*ease01((.55-w.dodge)/.13);
      mx=scale*w.escapeX;mz=scale*w.escapeZ;
    }
    // Remain clear of the railing and furniture even after being pushed
    // off the ordinary pre-checked path by a vehicle.
    if((near||onTrack>.41||avoid)&&!world.clear(w.x+mx,w.z+mz,.27,.108)){
      mx=mz=0;
    }
    w.x+=mx;w.z+=mz;
    const v=hypot(mx,mz)/dt;
    w.moving=v>.056;w.gait=approach(w.gait,+w.moving,12,dt);
    w.run=approach(w.run,clamp((v-1.86)/1.81),9.62,dt);
    if(w.moving)w.motion+=TAU*v*dt/strideLength(w.run);
    const face=act?.partner||w.talking&&p;
    const heading=face?headingTo(w,face):act?act.yaw:w.moving?atan2(mx,-mz):w.yaw;
    w.yaw=smoothTurn(w.yaw,heading,w.dodge?12:8.1,dt);
    const attention=!act&&near&&(urgent||dist2<4.78**2);
    w.look=approach(w.look,attention?clamp(nearAngle(w.yaw,headingTo(w,p)),-.83,.83):0,7.63,dt);
  }
  return (p,dt,horn)=>{
    if(s.crowd.length>=people.length)for(const w of people)advance(w,p,dt,horn);
  };
}
