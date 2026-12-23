'use strict';
// Each stop has a safe curb inside the existing street grid. The arrows on
// the road describe northbound and southbound approaches respectively.
const rideStops=[
  ['Mirage Hotel',0,34,1],['Sundial Pier',0,-63,1],['Coral Sands',0,-149,1],
  ['North Beach',0,-328,1],['South Palms',0,224,-1],['Drift Plaza',-96,251,1],
  ['Lagoon Park',-96,145,-1],['Skyline',-96,-340,-1],['Orchid Avenue',-192,-42,-1],
  ['The Arcade',-288,-149,-1],['West Marina',-384,125,1],['Azure Quay',-576,-45,1],
  ['Port Azure',-672,-149,-1],['Airfield',-672,161,1],['Hangar 04',-672,244,-1],
  ['Surf Street',-192,313,1],['Midtown',-288,-240,-1],['Bayshore',-384,-334,1]
].map(([name,x,z,side],id)=>({name,id,x:x+side*5.93,z,curb:x+side*9.63,side,marine:false}));
const passengerNames=['Marina','Jonah','Rosa','Teo','Gia','Ari','Sol','Ravi','Lena','Cam','Mateo','Eden'];

function rideDispatch(s,network,sound,notify,setWaypoint){
  const stopRadius=4.65;
  const walkSpeed=2.518;
  const available=()=>!!(s.vehicle&&s.vehicle.kind!=='boat'&&s.vehicle.kind!=='bike'&&!s.heat&&!s.practice&&!s.vehicle.overturned&&!s.ride);
  function offers(){
    if(!available()||s.trip)return [];
    const p=s.vehicle;
    const free=rideStops.filter(q=>!s.roster.some(c=>c!==p&&!c.route&&range2D(c,q)<5.32));
    const distance=q=>{
      const angle=abs(nearAngle(p.yaw,headingTo(p,q)));
      return range2D(q,p)+min(range2D(q,p)*.54,angle*16);
    };
    free.sort((a,b)=>distance(a)-distance(b));
    const from=free[0];
    if(!from)return [];
    const measures=free.slice(1).map(q=>{
      const path=network.path(from,q);
      let length=0;
      for(let i=1;i<path.length;i++)length+=range2D(path[i-1],path[i]);
      return {to:q,length};
    }).filter(item=>item.length>=72).sort((a,b)=>a.length-b.length);
    const list=[];
    for(let [k,target] of [98,355,816].entries()){
      const score=m=>abs(m.length-target)*(.976+.16*cos(m.to.id*3.85+s.profile.fares*1.096));
      measures.sort((a,b)=>score(a)-score(b));
      if(!measures.length)break;
      const {to,length}=measures.shift();
      const seed=(from.id+k*5+s.profile.fares*7)%passengerNames.length;
      const fare=round(11+length*.145);
      list.push({from,to,length,seed:seed+1,rider:passengerNames[seed],fare,
        bonus:round(fare*.45),targetTime:20+length*.088});
    }
    return list;
  }
  function accept(toId){
    const match=offers().find(q=>q.to.id===toId);
    if(!match)return false;
    s.receipt=null;s.started=true;
    s.trip={...match,stage:'pickup',pending:0,rideTime:0,comfort:1,delay:0,damageWait:0,
      lastSpeed:0,backup:s.waypoint,person:{x:match.from.curb,z:match.from.z,yaw:-match.from.side*PI/2,phase:0}};
    setWaypoint(match.from);sound.cue?.('arrive');return true;
  }
  function cancel(note='Trip cancelled'){
    if(!s.trip)return false;
    const back=s.trip.backup;
    s.trip=null;setWaypoint(back);
    if(note)notify(note);
    return true;
  }
  function finish(){
    const r=s.trip;
    const punctuality=clamp(1-max(0,r.rideTime-r.targetTime)/max(r.targetTime,42));
    const tip=round(r.bonus*r.comfort*punctuality);
    const total=r.fare+tip;
    s.receipt={tip,total,ttl:5,rider:r.rider,rating:r.comfort,base:r.fare,time:r.rideTime};
    s.profile.fares++;s.profile.tips+=total;changeCash(s,total);
    s.skill.dirty=true;
    // Continue away along the footway after the door closes.
    s.departure={...r.person,seed:r.seed,age:0,side:r.to.side};
    s.trip=null;setWaypoint(r.backup);
    sound.cue?.('best');
  }
  function impact(force){
    const r=s.trip;
    if(!r||r.stage!=='driving'||r.damageWait>0||force<3)return;
    r.comfort=max(0,r.comfort-min(.52,force*.023));r.damageWait=.697;
    r.caution='Collision';r.delay=1.672;
  }
  const transferring=()=>s.trip?.stage==='boarding'||s.trip?.stage==='leaving';
  function begin(r,p,isPickup){
    // Approach the passenger door from the sidewalk. When the car is
    // pointing the other way, route around its nearer end first.
    const target=isPickup?r.from:r.to;
    const start={x:target.curb,z:target.z};
    const sn=sin(p.yaw),cs=cos(p.yaw);
    const local=(x,z)=>({x:p.x+x*cs-z*sn,z:p.z+x*sn+z*cs});
    const side=(start.x-p.x)*cs+(start.z-p.z)*sn;
    const along=-(start.x-p.x)*sn+(start.z-p.z)*cs;
    const end=along>0?3.063:-3.063;
    const path=[start];
    if(side<1.463)path.push(local(side<0?-1.618:side,end),local(1.795,end));
    path.push(local(1.821,-.12));
    if(!isPickup)path.reverse();
    const lengths=path.slice(1).map((b,i)=>range2D(path[i],b));
    const distance=lengths.reduce((a,b)=>a+b,0);
    const walk=s.reduceMotion?.204:clamp(distance/walkSpeed,.31,4.61);
    r.stage=isPickup?'boarding':'leaving';r.pending=0;r.nearby=false;
    r.transfer={path,lengths,walk,distance,door:s.reduceMotion?.193:.623,time:0};
    if(!isPickup)sound.door?.();
    p.speed=0;p.braking=true;p.drift=p.yawRate=0;
  }
  function exchange(r,dt){
    const f=r.transfer,entering=r.stage==='boarding';
    f.time+=dt;
    const t=f.time-(entering?0:f.door),u=clamp(t/f.walk);
    const door=clamp((f.time-(entering?f.walk:0))/f.door);
    r.open=sin(door*PI);
    const seated=entering?door:1-door;
    let n=f.distance*u,i=0;
    while(i<f.lengths.length-1&&n>f.lengths[i])n-=f.lengths[i++];
    const a=f.path[i],b=f.path[i+1],k=clamp(n/max(f.lengths[i],.01));
    const p=s.vehicle;
    const x=mix(a.x,b.x,k),z=mix(a.z,b.z,k);
    const walkYaw=headingTo(a,b),yaw=seated>.04?p.yaw:walkYaw;
    const seat=p.kind==='sport'?{x:.401,z:.203}:{x:.434,z:0};
    r.person={x:mix(x,p.x+seat.x*cos(p.yaw)-seat.z*sin(p.yaw),seated),z:mix(z,p.z+seat.x*sin(p.yaw)+seat.z*cos(p.yaw),seated),
      phase:(u*f.distance*4.32)%TAU,yaw,bend:seated,pace:1};
    if(f.time<f.walk+f.door)return;
    r.transfer=null;r.open=0;
    if(entering){
      r.person=null;r.stage='driving';r.lastSpeed=0;
      sound.door?.();setWaypoint(r.to);
    }else finish();
  }
  function step(p,dt){
    if(s.receipt&&(s.receipt.ttl-=dt)<0)s.receipt=null;
    if(s.departure){
      const a=s.departure;
      a.age+=dt;a.yaw=a.side>0?0:PI;a.phase=(a.phase+dt*6.13)%TAU;
      a.z-=dt*1.28*a.side;
      a.x=approach(a.x,a.x-a.side*(abs(a.x-round(a.x/96)*96)-12.79),2.047,dt);
      if(a.age>10||range2D(p,a)>68)s.departure=null;
    }
    const r=s.trip;
    if(!r)return;
    if(!available()){cancel('Trip ended');return}
    if(transferring()){exchange(r,dt);return}
    const pickup=r.stage==='pickup';
    const target=pickup?r.from:r.to;
    const dist=range2D(p,target);
    r.nearby=dist<14.15;r.inZone=dist<stopRadius&&!p.airborne;
    if(!pickup){
      r.rideTime+=dt;
      r.delay=max(0,r.delay-dt);r.damageWait=max(0,r.damageWait-dt);
      const jerk=abs(r.lastSpeed-p.speed)/dt;
      const slide=abs(p.drift)>.281&&abs(p.speed)>7;
      const swerve=abs(p.ay||0)>6.45||abs(p.speed*(p.yawRate||0))>13.36;
      if((slide||swerve||jerk>14.5||p.airborne)&&r.damageWait<=0){
        r.comfort=max(0,r.comfort-dt*(slide?.21:.147));
        r.caution=slide?'Drifting':p.airborne?'Airtime':swerve?'Sharp turn':'Hard braking';r.delay=.689;
      }
      r.lastSpeed=p.speed;
    }
    // Slow and stationary must be sustained. Merely crossing the marker
    // never changes state or pays a fare.
    r.pending=r.inZone&&roadSpeed(p)<.87?r.pending+dt:0;
    if(r.pending>=.316)begin(r,p,pickup);
  }
  return {available,offers,accept,cancel,step,impact,transferring};
}

function curbMarker(g){
  const lit='!#72ffcf',dark='#114d54';
  for(let j=0;j<4;j++){
    g.pose(0,0,0,j*PI/2);
    const point=(i,r)=>[cos(i*.076)*r,0,sin(i*.076)*r];
    for(let i=0;i<17;i++){
      if(i===1||i===8||i===15){
        const a=point(i,4.43),b=point(i+1,4.43);
        g.quad(a,b,[b[0],.156,b[2]],[a[0],.156,a[2]],lit);
      }
      for(let [r,d,col] of [[4.169,.449,dark],[4.24,.321,lit]]){
        const a=point(i,r),b=point(i+1,r),c=point(i+1,r+d),e=point(i,r+d);
        if(col===lit)for(let v of [a,b,c,e])v[1]=.009;
        g.quad(a,b,c,e,col);
      }
    }
  }
  g.pose();
}
function passengerBeacon(g){
  for(let j of [-1,1]){
    g.rod([0,0,0],[j*.277,.296,0],.062,.061,'!#7cf9c4',5);
    g.rod([0,.184,0],[j*.277,.493,0],.055,.054,'!#7cf9c4',5);
  }
}
