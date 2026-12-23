'use strict';
// The water remains open past the last city block. Only the outer line of
// buoys is a swimming limit. The two parkway ramps and all bridge mouths
// also count as exits, even though they sit outside the rectangular grid.
const bayLimits={west:-960,east:310,north:-590,south:590};
function inBay(x,z){
  return x>bayLimits.west&&x<bayLimits.east&&z>bayLimits.north&&z<bayLimits.south;
}
function streetEnds(network){
  const ends=[];
  for(const node of network.nodes)for(const prev of node.next){
    const dx=Math.sign(node.x-prev.x),dz=Math.sign(node.z-prev.z);
    if(node.next.some(p=>(p.x-node.x)*dx+(p.z-node.z)*dz>0))continue;
    if(dz>0&&(node.x===0||node.x===-672))continue;
    const sides=node.next.filter(p=>p!==prev).map(p=>Math.sign((p.x-node.x)*-dz+(p.z-node.z)*dx));
    if(!sides.length)continue;
    ends.push({x:node.x,z:node.z,dx,dz,yaw:atan2(dx,-dz),sides});
  }
  return ends;
}

// A return assist is local to this player. It never edits the road network,
// the player's GPS pin, or the controller held down by the user.
function mapLimits(s,network,physics){
  const ends=streetEnds(network);
  let last=null,turn=null,coast=null,guide=null;
  function reset(){last=turn=coast=guide=null;s.boundary=null}
  function start(p){
    if(last!==p||s.practice||turn&&range2D(p,turn.end)>max(45,turn.distance+8)){
      reset();last=p;
    }
    if(!s.boundary)guide=null;
    s.boundary=null;
  }
  function hint(name,side,meters){
    s.boundary={name,side,meters:max(0,meters)};
  }
  // Reduce pedal pressure continuously as the braking envelope reaches
  // the end of the street. Cars keep their ABS, wheel loads and weather grip.
  function holdSpeed(p,u,speed){
    const error=p.speed-speed;
    u.gas=min(u.gas,clamp(.111-error*.62));
    if(error>.035){
      u.gas=0;
      u.brake=max(u.brake,clamp(.36*error));
    }
  }
  function street(p,u){
    if(p.tumble||p.overturned||s.service||s.practice||p.speed<-.25||u.handbrake){
      turn=null;return;
    }
    const speed=max(0,p.speed),bike=p.kind==='bike',cfg=roadSpec(p);
    const grip=min(roadGrip(cfg,'asphalt',s.wet),cfg.braking);
    const bend=bike?5.78:6.59;
    const decel=grip*.672;
    const distance=max(0,(speed*speed-bend*bend)/(2*decel))+speed*.44+18;
    if(!turn){
      for(const end of ends){
        const x=end.x-p.x,z=end.z-p.z;
        const ahead=x*end.dx+z*end.dz;
        if(ahead< -2||ahead>distance+6)continue;
        const offset=x*end.dz-z*end.dx;
        if(abs(offset)>8.3||abs(nearAngle(p.yaw,end.yaw))>.42)continue;
        if(ahead>34&&abs(offset+Math.tan(nearAngle(end.yaw,p.yaw))*min(38,ahead))>10)continue;
        turn={end,distance:ahead,side:0,offset};break;
      }
    }
    if(!turn)return;
    const {end}=turn,{dx,dz,sides}=end;
    const x=p.x-end.x,z=p.z-end.z;
    const d=-x*dx-z*dz,lateral=-x*dz+z*dx;
    const angle=nearAngle(end.yaw,p.yaw);
    if(d< -13||abs(lateral)>41||d>26&&(abs(lateral)>9.2||abs(angle)>.47)||
      abs(angle)>2.46||d>distance+11){
      turn=null;return;
    }
    const selected=abs(u.steer)>.19?Math.sign(u.steer):abs(p.indicator)===1?p.indicator:
      s.route&&s.route.distance<49?(s.route.turn==='left'?-1:s.route.turn==='right'?1:0):0;
    if(!turn.side||d>9&&selected){
      const side=selected||1;
      turn.side=sides.includes(side)?side:sides[0];
    }
    const side=turn.side,along=lateral*side;
    if(along>13&&abs(angle-side*PI/2)<.058&&abs(d-side*2.45)<1.45&&abs(p.yawRate)<.146){
      turn=null;return;
    }
    const radius=clamp(10.5-side*turn.offset*.45,7.8,12.4);
    // The right-hand lane of the exit lies 2.45 m from the centre line.
    const lane=side*2.45,entry=radius+lane;
    const target=sqrt(bend*bend+2*decel*max(0,d-entry-speed*.26));
    if(d<max(36,distance+1)&&speed>.2)hint('Road ends',side,d);
    if(d>entry+5.4){
      holdSpeed(p,u,target);return;
    }
    const leave=ease01((along-8.5)/5.5)*clamp(1.33-abs(d-lane)*.19);
    holdSpeed(p,u,mix(target,16,leave));
    // Follow a quarter circle with a look-ahead point on the outgoing
    // lane. Use the actual steering rack and tyre solver through the bend.
    const cx=side*turn.offset+radius;
    const progress=clamp(atan2(entry-d,cx-along),0,PI/2);
    const ahead=clamp(3.2+speed*(bike?.48:.32),3.2,7);
    const arc=progress*radius+ahead-max(0,d-entry);
    const a=clamp(arc/radius,0,PI/2);
    const forward=entry-d;
    const f=radius*sin(a)+min(0,arc)-forward;
    const l=cx-radius*cos(a)+max(0,arc-radius*PI/2)-along;
    const error=nearAngle(p.yaw,end.yaw+atan2(l*side,f));
    // If the driver joined halfway round, a straight aim at the arc's
    // endpoint would steer across both lanes before the rack could unwind.
    // Blend into heading and cross-track correction as the car comes round.
    const horizon=clamp(4.82+.32*speed,5.8,11.4);
    const goal=side*(PI/2+clamp(atan2(lane-d,horizon),-.59,.59));
    const recovery=2*sin(nearAngle(angle,goal))/horizon;
    const exiting=ease01((angle*side-1.28)/.36)*ease01((along-cx+6)/4);
    const curvature=mix(2*sin(error)/max(2.9,hypot(f,l)),recovery,exiting);
    const rack=Math.atan(cfg.axle*curvature);
    const steer=bike?mix(rack/cfg.lock,curvature*speed*speed/min(10.42,grip),ease01((speed-2)/6)):
      rack/steeringLimit(cfg,speed);
    const help=clamp(steer*1.12,-1,1);
    // Yield to a deliberate turn. A tap or a signal before the corner
    // chooses the exit. Holding the wheel lets the driver take over.
    if(abs(u.steer)<.15){
      u.steer=help;u.digital=false;
    }else if(d<6&&u.steer*side<0&&sides.length===1){
      u.steer=mix(u.steer,help,ease01((6-d)/6));
    }
  }
  // An off-road approach to the shoreline, including the sand by the
  // hotel, has no junction. Trace the actual land shape instead of using
  // a rectangle, so crossing a bridge never registers as leaving land.
  function shoreline(p,u){
    if(s.practice||p.tumble||p.overturned||p.airborne||turn||s.service)return;
    const sign=p.speed<-.3||p.speed<=.1&&u.brake? -1:1;
    const speed=abs(p.speed),yaw=p.yaw+(sign<0?PI:0);
    if(speed<.15&&!u.gas&&!u.brake)return;
    const sn=sin(yaw),cs=cos(yaw);
    const reach=clamp(12+speed*.54+speed*speed*.077,12,124);
    if(p.x<49-reach&&p.x>-407+reach&&abs(p.z)<419-reach||
       p.x< -543-reach&&p.x>-801+reach&&abs(p.z)<321-reach)return;
    if(onParkway(p.x,p.z)||onSpan(p.x,p.z)||p.x< -407&&p.x> -543)return;
    const inBounds=d=>land(p.x+sn*d,p.z-cs*d,.92);
    let ahead=2.3;
    while(ahead<reach&&inBounds(ahead))ahead+=1.4;
    if(ahead>=reach){coast=null;return}
    let behind=max(0,ahead-1.4);
    for(let i=0;i<6;i++){
      const mid=(behind+ahead)*.5;
      if(inBounds(mid))behind=mid;else ahead=mid;
    }
    if(!coast||abs(nearAngle(coast.yaw,yaw))>1.8){
      let best=-Infinity,side=1;
      for(const k of [-1,1]){
        let points=0;
        for(const angle of [.52,.99,1.49]){
          const a=yaw+k*angle;
          for(const d of [4,8,13,19]){
            const x=p.x+d*sin(a),z=p.z-d*cos(a);
            if(!physics.clear(x,z,1.32,p.y))break;
            points++;
          }
        }
        if(points>best){best=points;side=k}
      }
      coast={side,yaw};
    }
    if(ahead<max(19,reach*.95))hint('Shoreline',coast.side,ahead);
    if(sign>0)holdSpeed(p,u,sqrt(22+10*max(0,ahead-14)));
    // Only late, steep approaches need extra sand drag. Ordinary drivers
    // have already lifted and are steering well above walking speed.
    const relief=1.18*max(.58,ahead-2.28);
    if(speed>relief&&ahead<14){
      // Ease the last few metres even for a reverse entry.
      const excess=speed-relief;
      p.speed=sign*(speed-min(excess,max(.094,excess*clamp(1.36/(ahead-1.61),.048,1))));
    }
    if(ahead<18){
      const force=ease01((18-ahead)/9);
      u.steer=mix(u.steer,coast.side*sign,force);
      u.digital=false;
    }
  }
  function drive(p,u){street(p,u);shoreline(p,u)}
  function outer(p,reach){
    // The normal turns gradually in the corners of the bay.
    const a=bayLimits;
    const dx=min(p.x-a.west,a.east-p.x),dz=min(p.z-a.north,a.south-p.z);
    const d=min(dx,dz);
    if(d>=reach)return null;
    const x=(p.x>(a.west+a.east)/2?-1:1)*max(0,reach-dx);
    const z=(p.z>0?-1:1)*max(0,reach-dz);
    return {d,to:atan2(x,-z)};
  }
  function swim(p,desired){
    const edge=outer(p,12.5);
    if(!edge)return desired;
    const error=nearAngle(desired,edge.to);
    if(abs(error)<1.24)return desired;
    const dir=abs(error)>2.85&&guide?guide.dir:Math.sign(error)||1;
    guide={dir};
    hint('Bay limit',dir,edge.d);
    const amount=ease01((12.5-edge.d)/8.5);
    return desired+dir*(abs(error)-.87)*amount;
  }
  function walk(p,desired){
    if(p.swim)return swim(p,desired);
    if(p.club||s.inside||s.visit||p.airborne)return desired;
    // Deflect a runner at the far curb of the last block. Keep beach,
    // pier and tide-step entrances available to swimmers.
    const sn=sin(desired),cs=cos(desired);
    if(abs(p.z)<(p.x< -500?290:386)&&
       (p.x>-385&&p.x<2||p.x>-770&&p.x< -574))return desired;
    for(const end of ends){
      const x=p.x-end.x,z=p.z-end.z;
      const d=x*end.dx+z*end.dz,side=-x*end.dz+z*end.dx;
      if(d<3.6||d>38||abs(side)>37)continue;
      const committed=guide?.end===end;
      if(sn*end.dx-cs*end.dz<(committed?-.144:.43))continue;
      if(end.dx===1&&end.x===0||end.dx===-1&&end.x===-384&&bayStairs(p.x,p.z))continue;
      const reach=3+p.speed*.65;
      let left=0;
      while(left<reach&&physics.clear(p.x+sn*left,p.z-cs*left,.33,p.y))left+=.213;
      if(committed)left=min(left,guide.face-d);
      if(left>=reach)continue;
      // Keep a consistent shoulder even when a runner crosses x = 0.
      let dir=guide?.end===end?guide.dir:
        end.sides.includes(Math.sign(side))?Math.sign(side):end.sides[0];
      if(guide?.end!==end&&end.sides.length>1){
        const room=k=>{
          for(let n=1;n<10;n++)if(!physics.clear(p.x-end.dz*k*n,p.z+end.dx*k*n,.369,p.y))return n;
          return 10;
        };
        if(room(dir)<min(room(-dir),6))dir=-dir;
      }
      const face=committed?guide.face:d+left;
      guide={dir,end,face};
      const target=end.yaw+dir*1.935;
      hint('City limit',dir,left);
      return desired+nearAngle(desired,target)*ease01(1-left/(reach*1.31));
    }
    return desired;
  }
  function sea(p,u){
    if(p.rotor&&p.airborne&&!p.flight.to){
      const speed=hypot(p.flight.wx,p.flight.wz);
      const reach=23+speed*.62+speed*speed*.081;
      const edge=outer(p,reach);
      if(edge&&(u.gas>.01||u.brake>.01)){
        const error=nearAngle(p.yaw+(u.brake>u.gas?PI:0),edge.to);
        if(abs(error)>1.21){
          const dir=Math.sign(error)||1;
          u.steer=mix(u.steer,dir,ease01((reach-edge.d)/(reach*.35)));
          hint('Bay limit',dir,edge.d);
        }
      }
      return;
    }
    if(p.flight&&(p.airborne||p.flight.paved||p.rotor)){
      if(p.flight.turn)hint('Bay limit',p.flight.turn,outer(p,190)?.d||0);
      return;
    }
    const v=abs(p.speed),reverse=p.speed<-.25;
    const reach=19+v*1.28+v*v*.106;
    const edge=outer(p,reach);
    if(!edge)return;
    const error=nearAngle(p.yaw+(reverse?PI:0),edge.to);
    if(abs(error)<1.03)return;
    const dir=Math.sign(error)||1;
    const k=ease01((reach-edge.d)/max(3,reach*.32));
    u.steer=mix(u.steer,dir*(reverse?-1:1),k);
    if(!reverse)u.gas=min(u.gas,clamp((sqrt(19+5.7*max(0,edge.d-15))-v)*.31+.24));
    hint('Bay limit',dir,edge.d);
  }
  return {reset,start,drive,walk,sea,outer,ends};
}

// Unusual entry angles can leave less room than the normal turning circle
// (for example after a sideswipe). Bleed off only the outward velocity
// component over the remaining distance. A tangential course stays free.
function bayCurrent(p){
  const r=p.spec.length+.41,a=bayLimits;
  const left=p.x-a.west-r,right=a.east-p.x-r,top=p.z-a.north-r,bottom=a.south-p.z-r;
  if(min(left,right,top,bottom)>41)return;
  const sn=sin(p.yaw),cs=cos(p.yaw);
  const x=p.speed*sn+p.lateral*cs,z=-p.speed*cs+p.lateral*sn;
  const vx=clamp(x,-1.16*max(0,left),1.16*max(0,right));
  const vz=clamp(z,-1.16*max(0,top),1.16*max(0,bottom));
  if(vx===x&&vz===z)return;
  p.speed=vx*sn-vz*cs;p.lateral=vx*cs+vz*sn;
}

// Reflective amber signs on the far side of each terminal intersection.
// No obstruction across the beach, the pedestrian gaps or a bridge lane.
function streetEndSigns(ends,place,geo){
  const types=new Map();
  function sign(g,left,right){
    const amber='*#ffc22e',ink='#24212a',aluminum=',#68716e';
    g.rod([0,-.24,0],[0,3.41,0],.073,.064,aluminum,8);
    g.rod([0,-.084,0],[0,.111,0],.163,.139,',#393f40',8);
    for(let i=0;i<4;i++)g.box(0,.47+i*.347,.069,.061,.162,.018,i%2?amber:'#fff1c9');
    g.box(0,2.873,.096,2.496,1.22,.091,aluminum);
    g.box(0,2.873,.147,2.438,1.163,.024,amber);
    g.box(0,2.873,.164,2.357,1.083,.017,ink);
    g.box(0,2.873,.178,2.302,1.023,.015,amber);
    g.box(0,2.873,.198,1.4,.193,.016,ink);
    for(const dir of [-1,1])if(dir===-1?left:right){
      g.tri([dir*.561,3.233,.213],[dir*.561,2.513,.213],[dir*1.032,2.873,.213],ink);
    }
    g.box(0,2.046,.079,2.103,.36,.086,aluminum);
    g.label('ROAD ENDS',0,2.046,.13,2.045,.337,0,ink,amber,'road');
    for(const dir of [-1,1]){
      g.box(dir*1.013,3.498,.104,.196,.069,.201,ink);
      g.box(dir*1.013,3.619,.104,.139,.191,.137,'*#ffac19');
    }
  }
  for(const e of ends){
    const left=e.sides.includes(-1),right=e.sides.includes(1),id=+left+2*right;
    if(!types.has(id))types.set(id,geo(sign,left,right));
    const curb=e.dz<0&&e.z===-384?8.95:9.59;
    const x=e.x+curb*e.dx-3.32*e.dz,z=e.z+curb*e.dz+3.32*e.dx;
    place(types.get(id),x,z,-e.yaw,ground(x,z),4,137);
  }
}
function bayMarkers(getG){
  const stations=[],{west,east,north,south}=bayLimits;
  const mesh=getG('fairwater',g=>{
    const tube=(a,b,r,t,c)=>g.rod([0,a,0],[0,b,0],r,t,c,12);
    const red='#ed5713',white='#fff3d3',steel=',#3a4348';
    tube(-1.23,-.25,.206,.597,steel);tube(-.25,.53,.597,.539,red);
    tube(.53,.61,.591,.591,steel);tube(.61,.964,.528,.169,red);
    tube(.957,2.08,.184,.159,white);tube(1.274,1.613,.191,.183,red);
    tube(2.03,2.164,.234,.231,steel);tube(2.164,2.422,.157,.112,'!#ff9624');
    tube(2.422,2.481,.134,.132,steel);
    g.bulbs=[[0,2.289,0,4,1,.521,.116,.72]];
  });
  function add(x,z){
    const o=baseObject(mesh,x,z,0,-.42,3.4,212);
    o.motion=new Float32Array(4);o.sub=true;stations.push(o);
  }
  for(let i=0;i<45;i++){
    const k=i/45;
    add(mix(west+1,east-1,k),north+1);add(mix(east-1,west+1,k),south-1);
    add(west+1,mix(south-1,north+1,k));add(east-1,mix(north+1,south-1,k));
  }
  return (out,p,time,rain)=>{
    for(const o of stations){
      if(abs(p.x-o.x)>217||abs(p.z-o.z)>217)continue;
      const a=time*1.88+o.x*.116+o.z*.217;
      o.y=-.42+swell(o.x,o.z,time,rain);
      o.motion[2]=(.057+rain*.086)*sin(a);o.motion[3]=(.09+rain*.13)*cos(a*.859);
      out.push(o);
    }
  };
}
