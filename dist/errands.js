'use strict';

// The exact same carton is carried, lowered onto the pavement and
// picked up, so the size and position match at the handoff.
function parcelBox(g,x=0,y=0,z=0,detail=true){
  g.box(x,y+.153,z,.437,.306,.346,'#c58647');
  g.box(x,y+.282,z,.448,.061,.355,'#dfa265');
  g.box(x,y+.181,z,.051,.259,.359,'#99603b');
  g.box(x,y+.315,z,.053,.006,.358,'#a36a42');
  for(const side of [-1,1]){
    g.box(x+.113*side,y+.192,z-.175,.136,.091,.009,side>0?'#e8e1bd':'#164643');
    g.box(x+.113*side,y+.19,z-.181,.078,.017,.006,side>0?'#526172':'#fba32d');
  }
  if(!detail)return;
  g.box(x-.115,y+.315,z+.026,.108,.006,.184,'#fff4d5');
  for(let i=0;i<10;i++)g.box(x-.15+i*.0078,y+.319,z-.022,i%3?.002:.005,.005,.048,'#3d342d');
  for(let i=0;i<3;i++)g.box(x-.123,y+.32,z+.075-i*.019,.064-i*.008,.005,.009,'#826c59');
  for(const sign of [-1,1]){
    g.box(x+.22*sign,y+.226,z,.012,.026,.111,'#68391f');
    g.box(x+.22*sign,y+.082,z-.014,.009,.038,.172,'#eac187');
  }
}

// At the kerb the car is still on the same directed street. Its longitudinal
// distance and the other drivers' stopping distances stay in lane coordinates.
// The lateral curve has zero slope at the lane, the stop and the merge.
const curbOffset=4.316,curbBend=16.268;
function curbPose(c,r,along){
  const k=c.curb,a=r.inlet,t=(along-k.stop)/curbBend;
  const u=clamp(1-abs(t)),side=curbOffset*ease01(u);
  const slope=-Math.sign(t)*6*u*(1-u)*curbOffset/curbBend;
  c.x=a.x+a.dx*along-a.dz*side;
  c.z=a.z+a.dz*along+a.dx*side;
  c.yaw=atan2(a.dx,-a.dz)+Math.atan(slope);
  c.y=ground(c.x,c.z);
}
function curbSites(s,network,physics){
  const sites=[];
  // Survey an approach, a parked car and the entire pull-out. No one
  // should get out into a planter, a parked bike or a crossing.
  function place(name,x,z,nx,nz,shop=null,requested=null){
    const dx=nz,dz=-nx;
    const X=round(x/96)*96,Z=round(z/96)*96;
    const ax=dx?(dx>0?floor(x/96):Math.ceil(x/96))*96:X;
    const az=dz?(dz>0?floor(z/96):Math.ceil(z/96))*96:Z;
    const a=network.at.get(ax+','+az),b=network.at.get((ax+96*dx)+','+(az+96*dz));
    if(!a||!b||!a.next.includes(b)||sites.some(q=>q.a===a&&q.b===b))return;
    const point=(along,across)=>({x:ax+along*dx+across*nx,z:az+along*dz+across*nz});
    const start=requested??clamp((x-ax)*dx+(z-az)*dz,37,58);
    for(let j=0;j<24;j++){
      const stop=start+(j%2?-1:1)*Math.ceil(j/2)*1.922;
      if(stop<29.71||stop>58.1)continue;
      const stand=point(stop,10.49),door=point(stop,8.446),car=point(stop,6.446);
      const site={name,a,b,nx,nz,dx,dz,point,stand,car,door,stop,shop,cool:0,
        service:null,person:null,goal:null};
      if(!physics.clear(stand.x,stand.z,.522,.114)||!physics.clear(door.x,door.z,.334,.123))continue;
      let clear=true;
      const check={kind:'van',curb:site};
      const inlet={dx,dz,...point(0,2.13)};
      for(let t=-curbBend;t<=curbBend+.75;t+=.77){
        curbPose(check,{inlet},stop+t);
        if(!physics.footprints(check.x,check.z,check.yaw,1.055,check.y)||
           s.roster.some(q=>!q.route&&abs(q.x-check.x)<6.21&&abs(q.z-check.z)<6.21&&
             (carContact(check,q)||range2D(check,q)<3.35))){clear=false;break}
      }
      if(!clear)continue;
      if(shop)site.goal={x:shop.front.x+.93*shop.cs+1.12*shop.sn,z:shop.front.z-.93*shop.sn+1.12*shop.cs};
      else{
        for(const side of [1,-1])for(const lateral of [15.75,13.72,11.874,10.53]){
          const goal=point(stop+side*18.55,lateral);
          if(!site.goal&&physics.clear(goal.x,goal.z,.48,.14))site.goal=goal;
        }
      }
      if(!site.goal||!physics.clear(site.goal.x,site.goal.z,.34,.14))continue;
      sites.push(site);break;
    }
  }
  for(const shop of s.market.shops)if(shop.room){
    const {x,z}=shop.room.door;
    place(shop.title,x,z,0,-Math.sign(shop.cs),shop);
  }
  place('Ocean Drive',0,30,-1,0,null,30.04);
  place('Sundial Pier',0,-52,1,0,null,55.3);
  place('Coral Sands',0,-134,1,0);
  place('Board Rentals',0,-241,1,0);
  place('North Beach',0,-331,1,0);
  place('Promenade',0,143,1,0);
  place('South Beach',0,244,1,0);
  place('Palms',0,337,1,0);
  for(const [name,x,z,sign] of [
    ['Lagoon Park',-96,144,-1],['Starling',-96,45,-1],['Midtown',-192,-53,-1],
    ['Clubs',-288,53,-1],['The Arcade',-288,-146,-1],['Marina',-384,135,-1],
    ['Azure Quay',-576,-45,-1],['Skyline',-672,-142,-1],['Airfield',-672,142,-1],
    ['Bayshore',-384,-151,-1],['Pier West',-672,46,-1],['Lido',-192,140,-1]
  ])place(name,x,z,sign,0);
  return sites;
}

// A passenger can leave a car, do an errand, then flag down another
// car. Retain their identity, cash, and any witness report across the ride.
function curbLife(s,city,network,physics,traffic,sound,random,encounters){
  const paths=walkingPaths(physics,city,s.roster,.681,.294);
  const sites=curbSites(s,network,physics),legs=new Map(),transfers=new Set();
  const byLane=new Map(),seen=new WeakMap();
  const stats={arrivals:0,deliveries:0,pickups:0,merges:0,visits:0};
  const startCount=s.crowd.length;
  let timer=0;
  function point(site,t){
    const path=site.walk;
    let left=pathLength(path)*t;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=range2D(a,b);
      if(left<=length)return {x:mix(a.x,b.x,left/length),z:mix(a.z,b.z,left/length)};
      left-=length;
    }
    return site.goal;
  }
  function path(w,to){
    const h=w.errand;
    h.to=to;h.route=null;h.delay=0;h.still=0;
    h.wait=0;w.activity=null;
  }
  function recruit(site,where,c,initial=false){
    const parcel=c?.kind==='van';
    const w=c?.rider||{seed:c?.passengerSeed||1+floor(random()*31)};
    if(c){c.passengerSeed=null;c.rider=null}
    const heading=c?atan2(site.nx,-site.nz):headingTo(where,site.goal);
    Object.assign(w,{x:where.x,z:where.z,y:ground(where.x,where.z),yaw:heading,
      base:where.x,dir:1,moving:true,motion:random()*TAU,pace:1.13+.473*random(),
      gait:1,run:0,wait:0,flee:0,dodge:0,immune:0,startle:0,speed:1.22,
      walk:null,look:0,perch:null,parcel,inRoad:!!c});
    site.person=w;
    w.errand={site,stage:initial?'inbound':'alight',wait:0};
    if(site.shop)site.shop.customer=w;
    legs.set(w,w.errand);s.crowd.push(w);
    path(w,initial?site.goal:site.stand);
    if(!initial){
      stats.arrivals++;
      if(parcel)stats.deliveries++;
    }
    return w;
  }
  for(const site of sites){
    const walk=paths.local(site.stand,site.goal);
    if(!walk)continue;
    site.walk=walk;
    let map=byLane.get(site.a);
    if(!map)byLane.set(site.a,map=new Map());
    map.set(site.b,site);
    if(site.name!=='Ocean Drive'&&random()<(site.shop?.602:.292)){
      const at=point(site,site.shop?.66:.15+random()*.7);
      if(!s.crowd.some(w=>range2D(w,at)<.81))recruit(site,at,null,true);
    }
  }
  function tour(stops,seed){
    const site={goal:stops[1],stand:stops[0],car:{x:-6.446,z:65},nx:-1,nz:0};
    const w=recruit(site,stops[0],null,true),h=w.errand;
    w.seed=seed;w.lobby=true;
    h.stops=stops;h.index=0;
    arrive(w,h);
    return w;
  }
  function blocked(w){
    return w.reaction||w.calling||w.threat||w.defending||w.talking||w.flee>0||w.dodge>0;
  }
  // Get the distance in each direction along the lane, allowing for
  // closing speed. A merging driver waits for a gap in both directions.
  function shoulderBusy(site,c){
    for(const q of traffic.grid.near(site.car.x,site.car.z)){
      if(q===c||q.route&&!q.recovering)continue;
      const x=q.x-site.car.x,z=q.z-site.car.z;
      if(abs(x*site.nx+z*site.nz)>2.473)continue;
      const along=x*site.dx+z*site.dz;
      // Check the blind spot too. A parked car can start rolling
      // after the van has already switched its indicator on.
      if(along<8&&along>-(roadSpeed(q)>.27?38:9.32))return true;
    }
    return false;
  }
  function clear(site,c,merge){
    const reach=merge?29:22;
    for(const list of [traffic.grid.near(site.car.x,site.car.z),s.pursuit])for(const q of list){
      if(q===c)continue;
      const x=q.x-site.car.x,z=q.z-site.car.z;
      const along=site.dx*x+site.dz*z;
      if(abs(along)>reach)continue;
      const across=site.nx*x+site.nz*z;
      const lane=across+curbOffset;
      if(abs(across)<2.86&&abs(along)<(q.route||roadSpeed(q)>.27?12.64:9.32))return false;
      if(merge&&abs(lane)<2.46){
        const v=q.speed*(sin(q.yaw)*site.dx-cos(q.yaw)*site.dz);
        if(along<0&&-along<7.86+max(0,v)*1.61||along>=0&&along<9.67)return false;
      }
    }
    return true;
  }
  function claim(c,site){
    const r=c.route;
    if(!site||site.cool>0||site.service||r.pass||c.recovering||c.damage||
        (s.trip&&(range2D(site.car,s.trip.to)<8||range2D(site.car,s.trip.from)<8)))return;
    const w=site.person;
    let boarding=false;
    if(w){
      if(c.kind==='van'||c.passengerSeed||w.errand.stage!=='hail'||blocked(w)||
         range2D(site.stand,w)>1.48||c.kind!=='taxi'&&random()<.59)return;
      boarding=true;
    }else if(c.kind!=='van'&&!c.passengerSeed&&c.kind!=='taxi')return;
    if(shoulderBusy(site,c)||!clear(site,c,false))return;
    const stage={c,site,stop:site.stop,phase:'pulling',boarding,clock:0,open:0,
      rider:null};
    site.service=c.curb=stage;transfers.add(stage);
    if(w){w.errand.wait=12;w.activity={kind:'wave',elapsed:0,duration:1.35}}
    else if(!c.passengerSeed)c.passengerSeed=1+floor(random()*26);
  }
  function offer(){
    for(const c of s.roster){
      const r=c.route;
      if(!r||c.bar||c.curb||r.parkway||r.pass||c.recovering||c.kind==='classic'||c.kind==='sport')continue;
      if(c.kind!=='taxi'&&c.kind!=='van'&&!c.passengerSeed&&c.kind!=='sedan')continue;
      const site=byLane.get(r.a)?.get(r.b);
      if(!site||r.along<10||r.along>site.stop-curbBend+.04)continue;
      if(seen.get(c)===r.inlet)continue;
      seen.set(c,r.inlet);claim(c,site);
    }
  }
  function finish(k){
    const {site,c}=k;
    transfers.delete(k);site.cool=6.3+random()*13.1;site.service=c.curb=null;
    if(site.person?.errand.stage==='board'){
      const w=site.person;
      w.errand.stage='inbound';path(w,site.goal);
    }
  }
  function beginMerge(k){
    k.phase='waiting';k.clock=k.open=0;
  }
  function transfer(k,p,dt){
    const {site,c,boarding,stop}=k,r=c.route,w=site.person;
    if(!r||c.recovering||c===s.vehicle||r.pass||r.a!==site.a||r.b!==site.b||!s.roster.includes(c)){
      // A collision or the player taking the car interrupts the door.
      if(k.rider&&!site.person&&(!boarding&&k.clock>.26||boarding&&k.clock<.394)){
        c.rider=k.rider;recruit(site,site.door,c);
      }
      finish(k);return;
    }
    k.clock+=dt;
    if(k.phase==='pulling'){
      if(stop-r.along>curbBend-.146&&shoulderBusy(site,c)){finish(k);return}
      if(stop-r.along>.105||c.speed>.015)return;
      if(boarding){
        if(!w||blocked(w)||w.errand.stage!=='hail'){beginMerge(k);return}
        w.errand.stage='board';path(w,site.door);k.phase='approach';
      }else k.phase='arrived';
      k.clock=0;
    }else if(k.phase==='approach'){
      if(!w||blocked(w)||k.clock>3.83){
        if(w){w.errand.stage='inbound';path(w,site.goal)}
        beginMerge(k);return;
      }
      if(range2D(w,site.door)>.213)return;
      legs.delete(w);site.person=null;
      if(site.shop)site.shop.customer=null;
      const i=s.crowd.indexOf(w);if(i>=0)s.crowd.splice(i,1);
      w.errand=null;w.inRoad=false;k.rider=w;
      k.phase='door';k.clock=0;
    }else if(k.phase==='arrived'){
      if(k.clock<.337)return;
      if(range2D(site.door,p)<(p.kind?2.9:1.12)||s.crowd.some(q=>range2D(q,site.door)<.838)){
        if(k.clock>3.2)beginMerge(k);
        return;
      }
      k.rider=c.rider||{seed:c.passengerSeed};
      k.phase='door';k.clock=0;
    }else if(k.phase==='door'){
      k.open=sin(PI*clamp(k.clock/.794));
      if(k.clock<.794)return;
      if(boarding){
        c.rider=k.rider;c.passengerSeed=c.rider.seed;stats.pickups++;
      }else{
        c.rider=k.rider;recruit(site,site.door,c);
      }
      const d=range2D(c,p);
      if(d<23)sound?.door?.(.481*(1-d/23)**1.32);
      k.rider=null;beginMerge(k);
    }else if(k.phase==='waiting'){
      if(k.clock>.688&&clear(site,c,true)){
        k.phase='merging';k.clock=0;
      }
    }else if(r.along>=stop+curbBend){
      stats.merges++;finish(k);
    }
  }
  function wait(w,h,stage,kind,duration){
    h.stage=stage;h.wait=duration;h.route=h.to=null;
    w.activity={kind,elapsed:0,duration};
  }
  function arrive(w,h){
    const {site}=h;
    if(h.stops){
      const q=h.stops[h.index];
      if(q.face)w.yaw=headingTo(w,q.face);
      wait(w,h,'visiting',q.kind,max(.022,q.stay));return;
    }
    if(h.stage==='alight'){
      h.stage='inbound';path(w,site.goal);
    }else if(h.stage==='inbound'){
      const target=site.shop?.clerk||site.point(site.stop+12,16.2);
      w.yaw=headingTo(w,target);
      stats.visits++;
      if(w.parcel)wait(w,h,'setDown','lower',.816);
      else wait(w,h,'browse',site.shop?'check':random()<.55?'selfie':'stretch',2.57+random()*3.6);
    }else if(h.stage==='outbound'){
      wait(w,h,'hail','check',4.37+random()*8.23);
    }
  }
  function task(w,h,dt){
    const {site,stage}=h;
    if(h.wait>0){
      h.wait=max(0,h.wait-dt);
      if(stage==='hail'&&site.service?.boarding&&site.service.phase==='pulling'&&site.service.clock<19)
        h.wait=max(.54,h.wait);
      if(w.activity){
        w.activity.elapsed+=dt;
        if(w.activity.elapsed>=w.activity.duration)w.activity=null;
      }
      const target=h.stops?h.stops[h.index].face||w:stage==='hail'?(site.service?.c||site.car):(site.shop?.clerk||site.goal);
      if(range2D(w,target)>.24)w.yaw=smoothTurn(w.yaw,headingTo(w,target),5,dt);
      if(h.wait>0)return;
      w.activity=null;
      if(h.stops){
        h.index=(h.index+1)%h.stops.length;
        h.stage='inbound';path(w,h.stops[h.index]);return;
      }
      if(stage==='setDown'){
        leaveParcel(w,false);wait(w,h,'rise','unload',.579);return;
      }
      if(stage==='rise'){wait(w,h,'buy','talk',2.3);return}
      if(stage==='browse'&&site.shop&&!site.shop.upset&&!site.shop.clerk.threat){
        wait(w,h,'buy','refresh',2.91);return;
      }
      if(stage==='hail'){
        h.stage='inbound';path(w,site.goal);
      }else{
        h.stage='outbound';path(w,site.stand);
      }
    }
    if(!h.to)return;
    if(!h.route){
      h.delay-=dt;
      if(h.delay>0)return;
      const route=paths.local(w,h.to,h.still>.8);
      h.delay=1.18+random();
      if(!route)return;
      h.route=route;h.at=1;h.still=0;
    }
    const q=h.route[h.at],d=range2D(w,q);
    if(d<.069){
      if(++h.at===h.route.length){h.route=null;h.to=null;arrive(w,h)}
      return;
    }
    const dir=headingTo(w,q);
    w.yaw=smoothTurn(w.yaw,dir,10,dt);
    return {dir,speed:min(d/dt,w.pace*(stage==='board'?1.36:w.parcel?.912:1))};
  }
  // Keep both the caller and their neighbours on their own feet on a
  // crowded pavement. If a door is occupied, walk around it or wait.
  function separate(w){
    for(const q of s.crowd){
      const x=w.x-q.x,z=w.z-q.z;
      if(q===w||abs(x)>.641||abs(z)>.641||q.swim||abs(w.y-personY(q))>1.26)continue;
      const d=hypot(x,z)||.001;
      if(d>=.594)continue;
      const push=(.594-d)/d;
      const moved=physics.translate(w,x*push,z*push,.268);
      if(moved<.93&&!q.reaction&&!q.threat&&!q.calling)physics.translate(q,-x*push,-z*push,.266);
    }
  }
  function leaveParcel(w,fall){
    if(!w.parcel)return;
    w.parcel=false;
    encounters.deliver(w,11+floor(random()*31),fall);
  }
  function move(w,h,p,dt){
    if(w.parcel&&blocked(w)&&!w.talking)leaveParcel(w,true);
    if(w.reaction||w.calling||w.threat||w.defending||w.talking){
      w.activity=null;h.route=null;w.speed=0;w.moving=false;w.gait=approach(w.gait,0,13,dt);return;
    }
    w.immune=max(0,w.immune-dt);w.flee=max(0,w.flee-dt);
    w.startle=max(0,w.startle-dt);w.dodge=max(0,w.dodge-dt);w.wait=max(0,w.wait-dt);
    const site=h.site,d=range2D(w,p),riding=vehicleWitness(p);
    if(d<14&&riding&&!w.startle){
      const v=velocityAt(p,p.x,p.z),speed=roadSpeed(p),dx=w.x-p.x,dz=w.z-p.z;
      const along=(dx*v.x+dz*v.z)/(speed||1),side=(dz*v.x-dx*v.z)/(speed||1);
      if(s.horn>0&&d<9.5||speed>3.12&&along>.5&&along<speed*.69+2.29&&abs(side)<2.11){
        w.startle=2.1;w.dodge=.55;w.flee=2.85;
        const sign=Math.sign(side)||1;
        w.escapeX=speed>1?-sign*v.z/speed:dx/(d||1);w.escapeZ=speed>1?sign*v.x/speed:dz/(d||1);
      }
    }
    const x=w.x,z=w.z;
    let move;
    if(w.flee||w.dodge){
      w.activity=null;leaveParcel(w,true);
      if(h.stops)h.index=0;
      h.stage='outbound';path(w,site.stand);
      const outward=headingTo(p,w);
      const yaw=w.dodge?atan2(w.escapeX,-w.escapeZ):outward;
      for(const offset of [0,.683,-.683,1.36,-1.36,2.06,-2.06]){
        const dir=yaw+offset,dx=sin(dir),dz=-cos(dir);
        const toward=site.nx*(x-site.car.x)+site.nz*(z-site.car.z);
        if(toward<3&&site.nx*dx+site.nz*dz<0)continue;
        if(!physics.clear(x+dx*.59,z+dz*.59,.301,.12))continue;
        move={dir,speed:w.dodge?4.45:3.77};w.yaw=smoothTurn(w.yaw,dir,11,dt);break;
      }
    }else move=task(w,h,dt);
    const speed=w.wait?0:move?.speed||0;
    w.speed=approach(w.speed,speed,speed>w.speed?9.57:16,dt);
    if(move&&speed>.01){
      const stride=dt*min(speed,w.speed);
      let dir=move.dir;
      // Use a tangent around a stopped player. If the last step is
      // occupied, do business beside them instead of walking in place.
      const passing=!p.kind&&abs(p.y-w.y)<1.6&&d<1.722;
      if(passing&&h.to&&!w.flee&&range2D(p,h.to)<.72&&range2D(w,h.to)<.969&&
         (h.stage==='inbound'||h.stage==='outbound')){
        h.to=h.route=null;arrive(w,h);
      }else{
        if(passing){
          const face=headingTo(w,p),angle=nearAngle(face,dir);
          const turn=Math.asin(clamp(.807/d));
          if(abs(angle)<turn){
            const side=Math.sign(angle)||1;
            const a=face+side*(turn+.031);
            dir=physics.clear(w.x+.396*sin(a),w.z-.396*cos(a),.299,.111)?
              a:face-side*(turn+.031);
            w.yaw=smoothTurn(w.yaw,dir,16,dt);
          }
        }
        const dx=stride*sin(dir),dz=-stride*cos(dir),next={x:w.x+dx,z:w.z+dz};
        if(!traffic.grid.near(w.x,w.z).some(c=>bodyContact(next,c,.351))&&
           (!passing||range2D(next,p)>=min(.735,d)))physics.translate(w,dx,dz,.272);
      }
    }
    separate(w);
    w.y=ground(w.x,w.z);w.inRoad=site.nx*(w.x-site.car.x)+site.nz*(w.z-site.car.z)<2.58;
    const travel=hypot(w.x-x,w.z-z);
    if(travel<dt*.094&&speed>.34){
      h.still+=dt;
      if(h.still>.83){h.route=null;h.delay=.73}
    }else if(travel>dt*.277)h.still=0;
    w.moving=travel>.06*dt;
    w.run=approach(w.run,clamp((travel/dt-1.91)/1.81),9,dt);
    w.gait=approach(w.gait,+w.moving,14,dt);
    w.motion+=TAU*travel/strideLength(w.run);
    const gaze=d<4.6||w.flee;
    w.look=approach(w.look,gaze?clamp(nearAngle(w.yaw,headingTo(w,p)),-.81,.81):0,8,dt);
  }
  function step(p,dt){
    if(s.crowd.length<startCount)return;
    for(const site of sites)site.cool=max(0,site.cool-dt);
    timer-=dt;
    if(timer<=0){timer=.168;offer()}
    for(const k of transfers)transfer(k,p,dt);
    for(const [w,h] of legs)move(w,h,p,dt);
  }
  function doors(out,human,p){
    for(const k of transfers){
      if(!k.rider||range2D(p,k.c)>68)continue;
      const {c,site}=k;
      const t=clamp(k.clock/.794),f=k.boarding?1-t:t;
      const u=ease01((f-.092)/.795),width=mix(.424,2,u);
      const loc={x:c.x+width*site.nx,z:c.z+width*site.nz};
      human(loc,k.rider.seed,c.yaw+1.23*sin(PI*u),f*TAU,1,
        c.y-.477*(1-ease01((f-.23)/.51)),'seat');
    }
  }
  function release(c){
    const k=c.curb;
    const seated=k?.rider||c.rider||(c.passengerSeed?{seed:c.passengerSeed}:null);
    if(k)finish(k);
    c.rider=c.passengerSeed=null;
    return seated;
  }
  return {step,doors,sites,legs,stats,transfers,release,tour};
}
