'use strict';
// metres, seconds, radians. Keep steering, propulsion and tyre slip in the
// simulation so the same inputs work at any display refresh rate.
// Chassis dimensions in metres. Front and driven are the fractions of
// static weight and engine torque at the front axle. The vehicles have
// their own weight distribution, steering rack, gear spacing and tyres.
const chassis={
  sport: {top:59,thrust:12.45,braking:14.5,grip:1.08,mass:1.29,width:1.041,axle:2.896,tyre:.363,response:12.8,spring:18,lean:.84,
    front:.444,driven:.31,cg:.443,lock:.604,inertia:1.67,corner:11.8,gears:[0,14.9,24.9,34.9,44.8,54.9,63.6]},
  classic:{top:48,thrust:10.4,braking:11.8,grip:.934,mass:1.39,width:.974,axle:2.754,tyre:.346,response:9.2,spring:12,lean:1.29,
    front:.537,driven:0,cg:.545,lock:.591,inertia:1.97,corner:8.7,gears:[0,16.6,28.7,40,53.7]},
  sedan: {top:46,thrust:7.44,braking:12.35,grip:.97,mass:1.57,width:.939,axle:2.82,tyre:.337,response:10.5,spring:14,lean:1.05,
    front:.606,driven:1,cg:.51,lock:.607,inertia:1.98,corner:10.1,gears:[0,11.6,19.3,27.5,35.2,43.1,51.7]},
  taxi:  {top:43,thrust:6.28,braking:11.26,grip:.965,mass:1.72,width:.939,axle:2.82,tyre:.337,response:9.5,spring:13,lean:1.12,
    front:.577,driven:.78,cg:.549,lock:.648,inertia:2.13,corner:9.6,gears:[0,10.9,18.8,26.1,35,46.6]},
  suv:   {top:39,thrust:6.08,braking:10.85,grip:.908,mass:2.09,width:.993,axle:2.86,tyre:.396,response:8.6,spring:11.3,lean:1.58,
    front:.549,driven:.46,cg:.724,lock:.577,inertia:2.42,corner:8.8,gears:[0,10.1,17.7,24.8,31.5,37.4,43.2]},
  van:   {top:36.4,thrust:5.71,braking:10.73,grip:.904,mass:2.36,width:1.011,axle:2.86,tyre:.396,response:8.49,spring:10.9,lean:1.66,
    front:.527,driven:.32,cg:.779,lock:.586,inertia:2.82,corner:8.71,gears:[0,9.73,16.23,22.67,29.6,35.8,42.9]},
  police:{top:53,thrust:10.18,braking:13.7,grip:1.03,mass:1.69,width:.957,axle:2.82,tyre:.337,response:11.2,spring:16,lean:.97,
    front:.532,driven:.39,cg:.517,lock:.625,inertia:2.04,corner:10.8,gears:[0,14.1,21.6,30.7,39.2,48,57.7]}
};
// Road users share collisions and engine gearing. Keep the four-wheel
// suspension specifications separate from the single-track controller.
const bikeSpec={top:53,thrust:13.56,braking:11.35,grip:.936,mass:.279,width:.393,
  half:1.074,axle:1.484,tyre:.326,front:.498,driven:0,cg:.643,lock:.564,
  response:13.2,spring:21,lean:1,gears:[0,15.8,23.9,31.9,40.1,48.8,57]};
const roadVehicles={...chassis,bike:bikeSpec};
const utilityBody=kind=>kind==='suv'||kind==='van';
const vehicleRoof=c=>c.kind==='van'?2.425:c.kind==='suv'?1.86:c.kind==='bike'?1.024:c.kind==='sport'?1.31:1.49;
// The fitted parts travel with one car. AI cars and stock vehicles use
// the original, shared specification without an allocation at each hub.
function roadSpec(c){
  return c.tune&&c.tune.kind===c.kind?c.tune:roadVehicles[c.kind];
}
function drivetrain(c,dt){
  const v=abs(c.speed),{tyre,gears}=roadSpec(c);
  c.spin=((c.spin||0)-dt*c.speed/tyre)%TAU;
  if(c.wheelPhase&&(c.airborne||c.overturned)){
    const free=c.freeRoll??=new Float32Array(4).fill(c.speed);
    for(let i=0;i<4;i++){
      free[i]*=Math.exp(-dt*(c.overturned?3.7:.33));
      c.wheelPhase[i]=(c.wheelPhase[i]-dt*free[i]/tyre)%TAU;
    }
  }
  let gear=clamp(c.gear||1,1,gears.length-1);
  c.shiftTime=max(0,(c.shiftTime||0)-dt);
  if(c.speed<-.12)gear=-1;
  else if(v<.12)gear=0;
  else if(gear<gears.length-1&&v>gears[gear]&&!c.shiftTime){
    gear++;c.shiftTime=c.kind==='classic'?.196:.119;
  }else if(gear>1&&v<gears[gear-1]*.815&&!c.shiftTime){
    gear--;c.shiftTime=.071;
  }
  c.gear=gear;
  const load=c.shiftTime>0?.88:1;
  const revs=clamp(v/(gear<0?9.84:gears[max(1,gear)]));
  const rpm=876+load*revs*6120+(c.wheelspin||0)*1270+(c.burnout||0)*4030;
  c.rpm=approach(c.rpm||876,min(7450,rpm),gear<1?8:14,dt);
}
function roadSurface(x,z){
  if(z>297){
    const k=onParkway(x,z);
    if(k)return keyLane(k.s,k.v)?'paving':'asphalt';
    if(onKey(x,z))return keyRoad(x,z)?'asphalt':keyRadius(x,z)>.834?'sand':'grass';
  }
  if(onSpan(x,z))return 'asphalt';
  if(headland(x,z))return 'paving';
  if(x>23.6)return pierDeck(x,z)?'timber':'sand';
  if(x>9)return 'paving';
  if(abs(x+48)<36.5&&abs(z-240)<36.5||x< -588&&x> -758&&z>107&&z<277)return 'asphalt';
  if(ground(x,z)<.04)return 'asphalt';
  if((abs(x+144)<34&&abs(z-144)<34||abs(z+48)<34&&(abs(x+240)<34||abs(x+720)<34))&&
      abs(x-round((x-48)/96)*96-48)>2&&abs(z-round((z-48)/96)*96-48)>2)return 'grass';
  return 'paving';
}
// The same surface coefficients feed tyre forces and the route's brake cue.
const compounds={
  asphalt:{dry:1,rain:.772,drag:0},
  paving:{dry:.91,rain:.678,drag:.33},
  timber:{dry:.795,rain:.521,drag:.46},
  sand:{dry:.51,rain:.568,drag:2.71},
  grass:{dry:.712,rain:.463,drag:1.58}
};
function roadGrip(cfg,surface,wet){
  const k=compounds[surface];
  const force=12.87*cfg.grip*mix(k.dry,k.rain,wet);
  if(!cfg.rubber)return force;
  // Each wheel can be in a different puddle or cross a different verge.
  const rubber=cfg.rubber;
  return force*(surface==='grass'||surface==='sand'?rubber.loose:mix(rubber.dry,rubber.rain,wet));
}
function approachDistance(c,wet,target=0){
  const cfg=roadSpec(c);
  if(!cfg)return 0;
  const decel=min(cfg.braking,roadGrip(cfg,c.surface||'asphalt',wet))*.91;
  return max(0,c.speed*c.speed-target*target)/(2*decel)+abs(c.speed)*.39;
}
// Speed advisor for the high crossing. Before the crest the driver still
// has four loaded tyres. Waiting until the downslope leaves little brake room.
function crestSpeed(c,wet,reaction=0){
  const local=c.x+480,heading=sin(c.yaw);
  if(abs(c.z)>9.08||abs(heading)<.94||abs(local)>225||local*heading>25)return Infinity;
  const cfg=roadSpec(c),distance=max(0,-local*heading-spanCrown-abs(c.speed)*reaction);
  const crest=42.4-4.36*wet;
  return sqrt(crest*crest+2*distance*min(roadGrip(cfg,'asphalt',wet),cfg.braking)*.808);
}
// Broad-phase boxes are axis aligned. For a turned platform or wall, resolve
// contact against its actual faces so a walker can get right up to the trim.
function orientBounds(b,a,w,d){
  const cs=cos(a),sn=sin(a);
  b.axes={cs,sn,w:w/2,d:d/2};
  b.w=(abs(cs)*w+abs(sn)*d)/2;b.d=(abs(sn)*w+abs(cs)*d)/2;
  return b;
}
function boxGap(b,x,z,point){
  let dx=x-b.x,dz=z-b.z;
  if(b.axes){
    const {cs,sn,w,d}=b.axes;
    const u=cs*dx-sn*dz,v=sn*dx+cs*dz;
    const du=u-clamp(u,-w,w),dv=v-clamp(v,-d,d);
    dx=du*cs+dv*sn;dz=dv*cs-du*sn;
  }else{
    dx-=clamp(dx,-b.w,b.w);dz-=clamp(dz,-b.d,b.d);
  }
  if(point){point.x=x-dx;point.z=z-dz}
  return dx*dx+dz*dz;
}
// Index the as-built street fixtures once, after any local scene edits.
// No wheel query allocates memory. The two lips of a patch are separate
// impulses, while a rounded cover rises gently over the contact patch.
function roadDetail(objects){
  const cells=new Map(),index=(x,z)=>floor(x/12)*256+floor(z/12);
  for(const o of objects||[])if(o.g.contactStrips){
    const cs=cos(o.a),sn=sin(o.a);
    for(const q of o.g.contactStrips){
      const x=o.x+cs*q.x+sn*q.z,z=o.z+cs*q.z-sn*q.x;
      const w=abs(cs)*q.w+abs(sn)*q.d,d=abs(cs)*q.d+abs(sn)*q.w;
      const strip={x,z,w,d,h:q.h,round:q.kind==='cover'};
      for(let i=floor((x-w-.12)/12);i<=floor((x+w+.12)/12);i++)
        for(let j=floor((z-d-.12)/12);j<=floor((z+d+.12)/12);j++){
          const id=i*256+j;
          if(!cells.has(id))cells.set(id,[]);
          cells.get(id).push(strip);
        }
    }
  }
  return (x,z)=>{
    const local=cells.get(index(x,z));
    if(!local)return 0;
    for(const q of local){
      const u=abs(x-q.x),v=abs(z-q.z);
      if(u>q.w+.12||v>q.d+.12)continue;
      const edge=q.round?q.w-sqrt(u*u+v*v):min(q.w-u,q.d-v);
      if(edge>-.12)return q.h*ease01((edge+.12)/.233);
    }
    return 0;
  };
}

function createCollisionWorld(city){
  const props=city.bounds.concat(city.furniture||[]),grid=new Map(),cell=16;
  // Each simulation owns its broken fixtures. Authored objects and the
  // reusable spatial grid remain unchanged for other runs of this world.
  const tyreRise=roadDetail(city.objects);
  const removed=new Set();
  const active=b=>!removed.size||!removed.has(b);
  function disable(b,off=true){if(off)removed.add(b);else removed.delete(b)}
  // Populate every cell touched by a box padded for a car's full radius.
  function indexVolume(b,temporary=false){
    const slots=temporary?[]:null;
    for(let x=floor((b.x-b.w-3)/cell);x<=floor((b.x+b.w+3)/cell);x++){
      for(let z=floor((b.z-b.d-3)/cell);z<=floor((b.z+b.d+3)/cell);z++){
        let id=x*128+z;
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(b);
        if(slots)slots.push(grid.get(id));
      }
    }
    if(slots)return ()=>{
      for(const list of slots){
        const i=list.indexOf(b);if(i>=0)list.splice(i,1);
      }
    };
  }
  for(const b of props)indexVolume(b);
  const empty=[],near=(x,z)=>grid.get(floor(x/cell)*128+floor(z/cell))||empty;
  function clear(x,z,r,y=.1,water=false){
    if(!water&&!land(x,z,r))return false;
    for(let b of near(x,z)){
      if(y>=b.h||!active(b)||y<b.low||abs(x-b.x)>b.w+r||abs(z-b.z)>b.d+r)continue;
      if(boxGap(b,x,z)<r*r)return false;
    }
    return true;
  }
  function footprints(x,z,yaw,r,y,axle=1.294){
    const u=sin(yaw)*axle,v=cos(yaw)*axle;
    // Sliding entrances admit pedestrians. The motorcycle is narrower
    // than the opening, so check the leading tyre against the sill too.
    if(r<.83&&city.rooms){
      const scale=1+r/axle;
      if(roomAt(city,x+u*scale,y,z-v*scale)||roomAt(city,x-u*scale,y,z+v*scale))return false;
    }
    return clear(x,z,r,y)&&clear(x+u,z-v,r,y)&&clear(x-u,z+v,r,y);
  }
  function translate(p,dx,dz,r,yaw=p.yaw,vehicle=false,contact=null){
    const axle=vehicle?(p.kind==='bike'?.707:1.294):0;
    const rx=r+axle*abs(sin(yaw)),rz=r+axle*abs(cos(yaw));
    const test=(x,z)=>{
      if(vehicle?!footprints(x,z,yaw,r,p.y,axle):!clear(x,z,r,p.y))return false;
      // Test only the high faces. Approaching from the low end, the wheels
      // can ride the deck. A side impact must never snap up to the lip.
      if(!p.swim&&p.y<2.14)for(const q of city.ramps){
        const lateral=abs(x-q.x),along=z-q.z;
        if(lateral>3.4+rx||along < -5-rz||along>5)continue;
        const deck=.15+.198*min(10,5-along);
        if(p.y+.213>=deck)continue;
        if(z>p.z&&p.z<=q.z-5&&lateral<3.4+r)return false;
        if(lateral<abs(p.x-q.x)&&abs(p.x-q.x)>=3.4&&along>=-5)return false;
        if(lateral<=3.4&&along>=-5)return false;
      }
      return true;
    };
    const x=p.x+dx,z=p.z+dz;
    if(test(x,z)){p.x=x;p.z=z;return 1}
    const sx=test(x,p.z),sz=test(p.x,z);
    if(contact){
      // The same three discs used by footprints() give both the point
      // and the normal at a wall, the rounded corner of a lamp post, etc.
      const sn=sin(yaw),cs=cos(yaw);
      let depth=0;
      const point={};
      for(const d of [axle,0,-axle]){
        const u=x+d*sn,v=z-d*cs;
        for(const b of near(u,v)){
          if(p.y>=b.h||!active(b)||p.y<b.low)continue;
          const dist=sqrt(boxGap(b,u,v,point)),X=point.x,Z=point.z;
          if(dist>1e-6&&r-dist>depth){
            depth=r-dist;
            Object.assign(contact,{x:X,z:Z,nx:(u-X)/dist,nz:(v-Z)/dist,depth,box:b});
          }
        }
      }
      // A coastline or high side of a ramp has no obstacle box.
      if(!depth){
        const blockX=sx===sz?abs(dx)>abs(dz):!sx;
        const nx=blockX?-Math.sign(dx):0,nz=blockX?0:-Math.sign(dz);
        const d=-axle*Math.sign(nx*sn-nz*cs);
        Object.assign(contact,{x:p.x+d*sn-nx*r,z:p.z-d*cs-nz*r,nx,nz,depth:abs(dx*nx+dz*nz)});
      }
    }
    if(sx&&(!sz||abs(dx)>abs(dz))){p.x=x;return 1-abs(dz)/(hypot(dx,dz)||1)}
    if(sz){p.z=z;return 1-abs(dx)/(hypot(dx,dz)||1)}
    return 0;
  }
  function elevation(x,z){
    for(const q of city.ramps)if(abs(q.x-x)<3.4&&abs(q.z-z)<5.002)return .15+.198*(5+q.z-z);
    return ground(x,z);
  }
  // A long jump can clear a shelter then descend onto it. Use the same
  // discs as the side tests so the car cannot land inside a solid box.
  function landingHeight(c,level){
    const radius=roadSpec(c).width*.962;
    const sn=sin(c.yaw),cs=cos(c.yaw);
    const extent=c.kind==='bike'?.707:1.294;
    for(const d of [-extent,0,extent]){
      const x=c.x+d*sn,z=c.z-d*cs;
      for(const b of near(x,z)){
        if(b.h<=level||b.h>c.y||!active(b))continue;
        if(boxGap(b,x,z)<radius*radius)level=b.h;
      }
    }
    return level;
  }
  // Sweep from the subject towards the desired camera. Small curb furniture
  // can pass below the ray. A facade pulls the boom in before the lens clips.
  function cameraDistance(x,y,z,dx,dy,dz,len){
    for(let k=.24;k<len;k+=.228){
      let X=x+dx*k,Z=z+dz*k,Y=y+dy*k;
      for(let b of near(X,Z)){
        if(!active(b)||b.h<=Y-.13||Y<b.low||(!b.parasol&&b.w+b.d<=.42)||abs(b.x-X)>b.w+.226||abs(b.z-Z)>b.d+.226)continue;
        if(!b.axes||boxGap(b,X,Z)<.226**2)return max(.26,k-.294);
      }
    }
    return len;
  }
  const inside=(p,kind)=>roomAt(city,p.x,p.y,p.z)?.kind===kind;
  return {clear,near,footprints,translate,elevation,landingHeight,cameraDistance,active,disable,inside,tyreRise,indexVolume};
}

// Longitudinal velocity and lateral velocity are stored in the car's own
// reference frame. Yaw is positive clockwise looking down at the street.
function resetDynamics(c){
  c.lateral=c.spinRate=c.yawRate=c.pitchRate=c.rollRate=c.slide=0;
  c.recovering=false;c.rejoin=null;c.recoveryTime=0;
  c.overturned=false;c.tumble=c.deck=null;
  c.surge=c.sway=c.rideRate=c.heave=c.airTime=c.grade=c.gradeZ=c.lastStrike=0;
  c.travel=new Float32Array(4);c.support=null;c.loadPulse=null;c.normal=1;
  c.ax=c.ay=c.rack=c.throttle=c.brakePressure=c.reverseDelay=c.driftHold=0;
  if(c.kind==='bike'){
    c.lean=c.leanRate=c.wheelie=c.liftRate=c.tuck=c.wheelRun=c.riderForward=0;
    c.tip=null;c.bail=null;c.setDown=1;
  }
  c.burnout=c.wheelspin=c.frontSlip=c.rearSlip=c.gripUse=c.absPulse=0;
  c.patch=null;c.wheelPhase=null;c.freeRoll=null;c.cruise='';c.cruiseHold=false;c.cruiseTarget=0;
}

function velocityAt(c,x,z){
  const sn=sin(c.yaw),cs=cos(c.yaw),side=c.lateral||0;
  const omega=(c.yawRate||0)+(c.spinRate||0);
  return {x:sn*c.speed+cs*side-omega*(z-c.z),z:-cs*c.speed+sn*side+omega*(x-c.x)};
}

function contactSpeed(hit,a,b){
  const va=velocityAt(a,hit.x,hit.z),vb=b?velocityAt(b,hit.x,hit.z):{x:0,z:0};
  const dx=vb.x-va.x,dz=vb.z-va.z;
  hit.approach=dx*hit.nx+dz*hit.nz;
  hit.tangent=dz*hit.nx-dx*hit.nz;
  hit.scrape=abs(hit.tangent);
  return hit;
}

// Separating axis test. Find the midpoint of the overlapping support
// faces along the tangent. At an angle one face reduces to a single corner,
// so a clipped bumper produces a very different spin from a centred shunt.
const halfLength=2.302;
const halfBody=c=>c.kind==='bike'?bikeSpec.half:halfLength;
function carContact(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  if(abs(x)>5.36||abs(z)>5.36||abs(a.y-b.y)>1.45)return null;
  const fa=[sin(a.yaw),-cos(a.yaw)],ra=[-fa[1],fa[0]];
  const fb=[sin(b.yaw),-cos(b.yaw)],rb=[-fb[1],fb[0]];
  const wa=roadVehicles[a.kind].width,wb=roadVehicles[b.kind].width;
  const support=(axis,f,r,w,length)=>length*abs(f[0]*axis[0]+f[1]*axis[1])+w*abs(r[0]*axis[0]+r[1]*axis[1]);
  let depth=Infinity,nx,nz,normal;
  for(let axis of [fa,ra,fb,rb]){
    const d=x*axis[0]+z*axis[1];
    const reach=support(axis,fa,ra,wa,halfBody(a));
    const overlap=reach+support(axis,fb,rb,wb,halfBody(b))-abs(d);
    if(overlap<=0)return null;
    if(overlap<depth){
      depth=overlap;nx=axis[0]*(d<0?-1:1);nz=axis[1]*(d<0?-1:1);
      normal=overlap*.5-reach;
    }
  }
  function face(c,f,r,w,sign){
    let mid=(c.z-a.z)*nx-(c.x-a.x)*nz,span=0;
    function project(axis,length){
      const alignment=axis[0]*nx+axis[1]*nz;
      const extent=length*(axis[1]*nx-axis[0]*nz);
      if(abs(alignment)<.035)span+=abs(extent);
      else mid+=extent*Math.sign(alignment)*sign;
    }
    project(f,halfBody(c));project(r,w);
    return {lo:mid-span,hi:mid+span};
  }
  const u=face(a,fa,ra,wa,-1),v=face(b,fb,rb,wb,1);
  const t=.5*(max(u.lo,v.lo)+min(u.hi,v.hi));
  return contactSpeed({x:a.x+nx*normal-nz*t,z:a.z+nz*normal+nx*t,nx,nz,depth},a,b);
}

// Each body receives equal and opposite impulses at the same world point.
// Angular inertia is that of a rectangle about its centre. A wall contributes
// zero inverse mass. Sliding friction is limited by the normal impulse.
function collisionImpulse(a,b,hit){
  const {x,z,nx,nz,approach,tangent}=hit;
  if(approach<=0)return;
  const bodies=b?[a,b]:[a];
  let kn=0,kt=0,crossTerm=0;
  const contacts=bodies.map(c=>{
    const cfg=roadSpec(c),inv=1/cfg.mass;
    const inertia=3*inv/(halfBody(c)**2+cfg.width*cfg.width);
    const rx=x-c.x,rz=z-c.z;
    const rn=rx*nz-rz*nx,rt=rx*nx+rz*nz;
    kn+=inv+rn*rn*inertia;
    kt+=inv+rt*rt*inertia;
    crossTerm+=rn*rt*inertia;
    return {c,inv,inertia,rn,rt};
  });
  const bounce=clamp((approach-.9)/4)*mix(.21,.085,clamp(approach/31));
  // Solve normal and tangential response together. Applying friction
  // afterwards can turn a corner impact back into a closing contact.
  const target=(1+bounce)*approach;
  const j=kt*target-crossTerm*tangent,t=kn*tangent-crossTerm*target;
  const friction=b ? .13 : .23;
  const ratio=j>0?clamp(t/j,-friction,friction):Math.sign(t)*friction;
  const jn=target/(kn+ratio*crossTerm),jt=jn*ratio;
  const jx=jn*nx-jt*nz,jz=jn*nz+jt*nx;
  for(const {c,inv,inertia,rn,rt} of contacts){
    const sign=c===a?1:-1,sn=sin(c.yaw),cs=cos(c.yaw);
    const dv=sign*inv*(jx*sn-jz*cs),du=sign*inv*(jx*cs+jz*sn);
    c.speed+=dv;c.lateral=(c.lateral||0)+du;
    c.spinRate=clamp((c.spinRate||0)+sign*inertia*(rn*jn+rt*jt),-5.8,5.8);
    c.pitchRate=clamp((c.pitchRate||0)+dv*.122,-3.15,3.15);
    c.rollRate=clamp((c.rollRate||0)+du*.16,-3.9,3.9);
    if(c.kind!=='bike'&&!c.tumble&&!c.overturned&&!c.bar&&abs(du)>(c.kind==='van'?12.5:c.kind==='suv'?14:18)){
      startTumble(c,clamp(du*.286,-7.3,7.3),min(4.58,abs(du)*.175));
    }
    hit[c===a?'deltaA':'deltaB']=hypot(dv,du);
  }
}

function resolveCarContact(a,b,hit,collision,player=a){
  const {nx,nz,depth}=hit;
  for(const c of [a,b]){
    if(c===player)continue;
    if(c.recovering){
      if(c.rejoin)c.rejoin.path=null;
      continue;
    }
    if(c.route)c.rejoin={x:c.x,z:c.z,yaw:c.yaw,wait:0};
    c.recovering=true;
  }
  collisionImpulse(a,b,hit);
  // Share penetration correction by inverse mass. If the second vehicle
  // is against a building, give the remaining displacement to the first.
  const ia=1/roadVehicles[a.kind].mass,ib=1/roadVehicles[b.kind].mass;
  function separate(c,d){
    // Check ramp faces too. Only accept the whole displacement along the
    // normal, so a blocked car cannot slide through its neighbour.
    const p={kind:c.kind,x:c.x,y:c.y,z:c.z};
    if(collision.translate(p,nx*d,nz*d,roadSpec(c).width*.962,c.yaw,true)<1)return 0;
    c.x=p.x;c.z=p.z;return d;
  }
  const push=depth+.005;
  const moved=separate(a,push*ia/(ia+ib));
  const left=push-moved+separate(b,moved-push);
  if(left>.0001)separate(a,left);
}

// Two damped rotational springs return to load-dependent ride angles.
// An impact changes their velocities, leaving a short compression/rebound.
function suspension(c,dt,slope,bank,acceleration,lateral){
  const cfg=roadSpec(c),k=cfg.spring;
  const pitch=slope+cfg.lean*clamp(acceleration*.00317,-.066,.047);
  const roll=bank+cfg.lean*clamp(lateral*.00474,-.104,.104);
  c.pitchRate=((c.pitchRate||0)+dt*k*k*(pitch-c.pitch))/(1+1.27*k*dt);
  c.rollRate=((c.rollRate||0)+dt*k*k*(roll-c.roll))/(1+1.18*k*dt);
  c.pitch=clamp(c.pitch+dt*c.pitchRate,-.31,.28);
  c.roll=clamp(c.roll+dt*c.rollRate,-.18,.18);
}

// Measure the rise under each tyre independently. Load knocks feed back to
// the force calculation next tick. Keep deck height separate from heave so
// damping cannot leave the body behind on the way up a long incline.
function rideHeight(c,collision,here,dt,speed,impact,contact){
  c.travel?.fill(0);
  if(c.deck){
    // The right-wheel practice ramp supplies its own corner heights.
    // Don't mistake its rising side for a ledge dropped into free fall.
    c.airborne=false;c.vy=0;c.heave=c.rideRate=0;
    c.support=c.loadPulse=null;c.normal=1;
    return [c.deck.pitch,c.deck.roll];
  }
  const surface=collision.elevation(c.x,c.z);
  const level=c.airborne||c.y>surface+.209?collision.landingHeight(c,surface):surface;
  const sn=sin(c.yaw),cs=cos(c.yaw);
  const span=onSpan(c.x,c.z),local=c.x+480;
  const vx=sn*c.speed+cs*c.lateral;
  const parkway=onParkway(c.x,c.z),raised=span||!!parkway;
  const riseVector=parkway?keyGrade(parkway):null;
  const grade=span?deckGrade(local):riseVector?.x||0;
  const vz=-cs*c.speed+sn*c.lateral;
  c.grade=grade;c.gradeZ=riseVector?.z||0;
  const vertical=grade*vx+c.gradeZ*vz;
  const curvature=span?(abs(local)<spanCrown?-spanGrade/spanCrown:
    abs(local)>spanHalf-spanToe?spanGrade/spanToe:0):0;
  // The Vela's aerodynamic load grows with dynamic pressure. A road
  // car loses contact sooner at equal speed, but has a lower top speed.
  const gravity=9.81+(c.kind==='sport'?.00058:.00017)*speed*speed;
  let normal=1+vx*vx*curvature/gravity;
  if(parkway){
    const {s,dx,dz}=parkway;
    const curve=(keyway.elevation(s+3)+keyway.elevation(s-3)-2*parkway.y)/9;
    normal+=curve*(vx*dx+vz*dz)**2/gravity;
  }
  c.normal=clamp(normal,.17,1.39);
  // A fast enough pass over the convex crest physically unloads all four
  // tyres. Leave along the previous tangent and land on the downslope.
  let airStep=dt;
  if(normal<0&&parkway&&!c.airborne&&vertical>.25){
    c.airborne=true;c.y=max(here,c.y);c.vy=vertical;
  }else if(normal<0&&span&&!c.airborne&&vertical>.25&&abs(local-vx*dt)>=spanCrown-1e-7){
    // Take off exactly at the transition to the convex curve. Using a
    // whole time step here would make launch depend on sampling phase.
    c.airborne=true;c.y=deckLift(spanCrown)-.031;
    c.vy=deckGrade(Math.sign(local)*spanCrown)*vx;
    airStep=clamp((spanCrown-abs(local))/abs(vx),1e-6,dt);
  }
  if(c.airborne||level<here-.209){
    c.y+=(c.vy-.5*gravity*airStep)*airStep;c.vy-=gravity*airStep;
    c.airborne=c.y>level;
    if(c.airborne){
      c.airTime=(c.airTime||0)+dt;c.support=null;c.loadPulse=null;c.heave=0;
      c.normal=0;return [0,0];
    }
    const closing=max(0,vertical-c.vy);
    if(closing>4.8){
      c.pitchRate=max(-2.74,-closing*.25);
      impact(closing*.76,null,true);
    }
    c.y=level;c.vy=0;c.heave=0;c.rideRate=-min(3.66,closing*.57);
    c.lastLanding=closing;
  }
  c.airborne=false;c.airTime=0;
  if(level>surface){
    c.y=level;c.vy=0;c.support=null;c.loadPulse=null;c.heave=c.rideRate=0;
    return [0,0];
  }
  if(level>.15&&!raised&&!onKey(c.x,c.z)){
    c.y=level;c.vy=clamp((level-here)/dt,-8,11);
    c.support=null;c.loadPulse=null;c.heave=c.rideRate=0;
    return [.195*cs,-.195*sn];
  }
  const cfg=roadSpec(c),a=cfg.axle*.5,t=cfg.width-.145;
  const first=!c.support;
  const h=c.support??=new Float32Array(4);
  const pulse=c.loadPulse??=new Float32Array(4);
  // The bridge has transverse movement joints. A swept contact also
  // catches a narrow joint passed entirely between two physics samples.
  const approach=span||abs(local)<76&&abs(abs(c.z)-192)<8.91;
  let rise=0,strike=0,side=0,joint=0;
  for(let i=0;i<4;i++){
    const fore=i<2?a:-a,right=c.kind==='bike'?0:i%2?t:-t;
    const x=c.x+sn*fore+cs*right,z=c.z-cs*fore+sn*right;
    let y=ground(x,z);
    if(approach)for(const pos of spanJoints){
      const offset=x+480-pos;
      if(offset*(offset-vx*dt)<=0&&abs(vx)>2)joint=max(joint,clamp(abs(vx)/50));
      if(abs(offset)<.225)y-=.012*(1-abs(offset)/.225);
    }
    if(!raised&&y===-.031&&collision.tyreRise){
      const height=collision.tyreRise(x,z);
      y+=height;
      // Only mark the leading edge, to avoid a double clunk per axle.
      if(!first&&height>.005&&height>h[i]+.038&&speed>3.6){
        const strength=clamp(height*speed*1.37,.06,.824);
        if(strength>joint){joint=strength;side=c.kind==='bike'?0:i%2?1:-1}
      }
    }
    const lift=first?0:y-h[i]-vertical*dt;
    if(abs(lift)>.052&&!span&&speed>.32){
      const intensity=clamp((abs(lift)-.046)*6.9)*clamp(speed/13);
      if(intensity>strike){strike=intensity;side=i%2?1:-1}
      rise+=max(0,lift);
    }
    pulse[i]=clamp(pulse[i]*Math.exp(-dt*(lift<0?14:22))+lift*4.9,-.73,.72);
    h[i]=y;
  }
  if(rise>0){
    // Work done climbing a kerb comes from kinetic energy. At a crawl
    // the engine can still pull the car up without an artificial hard stop.
    const factor=sqrt(max(.77,1-.5*9.81*rise/max(.36,speed*speed)));
    c.speed*=factor;c.lateral*=factor;
  }
  c.lastStrike=max(0,(c.lastStrike||0)-dt);
  if(!c.lastStrike&&(strike>.055||joint>.04)){
    contact?.(strike||joint*.29,side,joint>0);
    c.lastStrike=joint?.036:.057;
  }
  const rest=(h[0]+h[1]+h[2]+h[3])*.25;
  const spring=cfg.spring*1.32;
  const base=raised?surface:0,goal=rest-base;
  const deflection=raised?(c.heave||0):c.y;
  c.rideRate=((c.rideRate||0)+dt*spring*spring*(goal-deflection))/(1+1.39*spring*dt);
  c.y=clamp(base+deflection+c.rideRate*dt,rest-.108,rest+.108);
  c.heave=c.y-surface;c.vy=vertical;
  const travel=c.travel??=new Float32Array(4);
  for(let i=0;i<4;i++)travel[i]=h[i]-c.y;
  return [(h[0]+h[1]-h[2]-h[3])/4/a,(h[1]+h[3]-h[0]-h[2])/4/t];
}

// The body keeps its angular momentum in flight. Throttle and brake change
// wheel speed and impart a small counter-torque, leaving the flight path alone.
function aerialPose(c,dt,control){
  const unload=clamp((c.airTime||0)*5);
  const torque=(control.gas*.163-control.brake*.267-.246)*unload;
  c.pitchRate=clamp(((c.pitchRate||0)+dt*torque)*Math.exp(-dt*1.33),-.74,.405);
  c.rollRate=clamp((c.rollRate||0)*Math.exp(-dt*1.45),-.88,.88);
  c.pitch=clamp(c.pitch+c.pitchRate*dt,-.32,.318);
  c.roll=clamp(c.roll+c.rollRate*dt,-.49,.49);
  if(c.travel)for(let i=0;i<4;i++)c.travel[i]=-.059*unload;
  c.slip=approach(c.slip||0,0,12,dt);
  c.absPulse=0;c.braking=control.brake>.1;
  if(c.freeRoll){
    const cfg=roadSpec(c);
    for(let i=0;i<4;i++){
      const driven=i<2?cfg.driven:1-cfg.driven;
      const target=control.gas*cfg.top*1.13;
      c.freeRoll[i]=approach(c.freeRoll[i],target,control.brake*8+control.gas*driven*1.48,dt);
    }
  }
}

// A wheel trip or a severe side impulse can unload the opposite side.
// Once airborne, wheel forces and the normal suspension solver relinquish
// control until the car is resting on its tyres again.
function startTumble(c,omega,lift){
  c.deck=null;c.airborne=true;c.travel?.fill(0);
  c.vy=lift;c.rollRate=omega;c.pitchRate=clamp(c.pitchRate||0,-.56,.56);
  c.tumble={time:0,stable:0,last:-1};c.yawRate=0;
}
function rollChassis(c,dt,{collision,impact,wet}){
  const cfg=roadSpec(c),t=c.tumble,invI=3/(cfg.width**2+.67**2);
  const roof=c.kind==='van'?2.409:c.kind==='suv'?1.84:c.kind==='sport'||c.kind==='classic'?1.31:1.49;
  const h=dt*.5;
  c.slip=0;c.braking=false;
  for(let i=0;i<2;i++){
    t.time+=h;
    const sn=sin(c.yaw),cs=cos(c.yaw),hit={};
    const dx=h*(sn*c.speed+cs*c.lateral),dz=h*(-cs*c.speed+sn*c.lateral);
    if(collision.translate(c,dx,dz,cfg.width*.962,c.yaw,true,hit)<1){
      contactSpeed(hit,c,null);collisionImpulse(c,null,hit);
      if(hit.approach>2)impact(hit.approach,null,false,hit);
    }
    const turn=c.spinRate*h;
    if(collision.footprints(c.x,c.z,c.yaw+turn,cfg.width*.962,c.y)){
      const old=c.speed;
      c.yaw+=turn;c.speed=old*cos(turn)+c.lateral*sin(turn);
      c.lateral=c.lateral*cos(turn)-old*sin(turn);
    }
    c.vy-=9.81*h;c.y+=c.vy*h;c.roll+=c.rollRate*h;
    c.pitch=clamp(c.pitch+c.pitchRate*h,-.27,.27);c.pitchRate*=.979;
    const sr=sin(c.roll),cr=cos(c.roll),sp=sin(c.pitch),cp=cos(c.pitch);
    let overlap=-Infinity,lever=0,fore=0;
    function probe(u,v,z){
      const localY=(v-.48)*cp-z*sp;
      const x=u*cr-localY*sr,y=u*sr+localY*cr+.48;
      const level=collision.elevation(c.x+cs*x-sn*z,c.z+sn*x+cs*z);
      const depth=level-c.y-y;
      if(depth>overlap){overlap=depth;lever=x;fore=-z*cr}
    }
    for(let side of [-1,1])for(let end of [-1,1]){
      probe(side*(cfg.width-.098),0,end*cfg.axle*.5);
      probe(side*cfg.width,.378,end*1.914);
      probe(side*cfg.width*.94,.74,end*1.9);
      probe(side*cfg.width*.691,roof,end*.804);
    }
    if(overlap<0){if(overlap<-.01)t.stable=0;continue}
    c.y+=overlap;
    const down=max(0,-c.vy-lever*c.rollRate-fore*c.pitchRate);
    const impulse=(down>1.8?1.19:1)*down/(1+lever*lever*invI+fore*fore*.428);
    c.vy+=impulse;
    c.rollRate=clamp(c.rollRate+lever*impulse*invI,-8.9,8.9);
    c.pitchRate=clamp(c.pitchRate+fore*impulse*.428,-1.34,1.34);
    const drag=min(1,impulse*(.73-.219*wet)/max(.01,hypot(c.speed,c.lateral)));
    c.speed*=1-drag;c.lateral*=1-drag;c.spinRate*=1-min(1,impulse*.16);
    c.rollRate*=Math.exp(-h*1.4);c.pitchRate*=.937;
    if(down>3.1&&t.time-t.last>.18){
      t.last=t.time;
      const scrape=abs(c.speed);
      if(cr<.63){
        const sign=Math.sign(sr)||1;
        impact(down+scrape*.19,null,false,{x:c.x-sign*cs*cfg.width,z:c.z-sign*sn*cfg.width,
          nx:sign*cs,nz:sign*sn,scrape,deltaA:down+scrape*.27});
      }else impact(down*.81,null,true);
    }
    t.stable=abs(c.vy)<.76&&abs(c.rollRate)<.72?t.stable+h:0;
    // A very slow roll can balance on a sill. Tip it over the loaded
    // edge and let the next support settle it, without snapping 90 degrees.
    if((t.stable>.077||t.time>4.3)&&t.time<7&&abs(sr)>.116){
      c.rollRate+=Math.sign(sr)*(cr>.29?-1:1)*h*27;
      continue;
    }
    if(t.stable>.077||t.time>5.5){
      c.overturned=cr<.54;
      c.roll=c.overturned?Math.sign(c.roll||1)*PI:0;
      c.rideRate=c.surge=c.sway=0;
      c.y=collision.elevation(c.x,c.z)+(c.overturned?roof-.96:0);
      c.rollRate=c.pitchRate=c.pitch=c.vy=0;
      c.tumble=null;c.airborne=false;
      return;
    }
  }
}
function slideRoof(c,dt,{collision,wet}){
  const k=max(0,1-dt*(7.5-wet*2.1)/max(.001,hypot(c.speed,c.lateral)));
  c.speed*=k;c.lateral*=k;c.spinRate*=max(0,1-dt*8);
  const sn=sin(c.yaw),cs=cos(c.yaw);
  if(collision.translate(c,(sn*c.speed+cs*c.lateral)*dt,(-cs*c.speed+sn*c.lateral)*dt,
     roadSpec(c).width*.962,c.yaw,true)<1)c.speed=c.lateral=0;
}

// Work in the body frame, forward is -Z at zero yaw. Each tyre sees a
// different velocity, load and material. Longitudinal and cornering forces
// compete for that tyre's grip, then contribute force and torque at its hub.
function drivePatches(c,control,dt,wet,assist=1,wetAt=null){
  const {gas,brake,handbrake}=control,cfg=roadSpec(c);
  const v=c.speed,u=c.lateral||0,speed=abs(v),spin=c.spinRate||0;
  const turn=c.yawRate||0,omega=turn+spin,dir=Math.sign(v);
  const sn=sin(c.yaw),cs=cos(c.yaw),half=cfg.width-.145,base=cfg.axle;
  const a=base*(1-cfg.front),b=base*cfg.front;
  const ax=c.ax||0,ay=c.ay||0,delta=c.rack;
  // Smooth normal loads over the suspension response, with both axles
  // retaining a small contact load until the chassis lifts off the ground.
  const load=clamp(cfg.front-ax*cfg.cg/(base*9.81)*.79,.248,.806);
  const side=clamp(.5+ay*cfg.cg/(2*half*9.81)*.733,.143,.857);
  const pulseLoad=c.loadPulse;
  const sum=pulseLoad?1+load*(side*pulseLoad[0]+(1-side)*pulseLoad[1])+
    (1-load)*(side*pulseLoad[2]+(1-side)*pulseLoad[3]):1;
  const both=gas*brake>.01,opposite=(gas-brake)*v<0&&speed>.025;
  if(brake<.01||gas>brake)c.reverseDelay=0;
  else if(v>.22)c.reverseDelay=.33;
  else c.reverseDelay=max(0,(c.reverseDelay||0)-dt);
  const stop=opposite||both||c.reverseDelay>0;
  const drift=handbrake&&gas>.25&&!stop&&abs(c.steer)>.22&&speed>3.9;
  const target=stop||handbrake&&!drift?0:gas-brake;
  if(target*(c.throttle||0)<0)c.throttle=0;
  c.throttle=approach(c.throttle||0,target,target===0?27:18,dt);
  c.driftHold=drift?(c.driftHold||0)+dt:0;
  // Hold the brakes at a standstill to spin just the driven axle.
  const preload=gas>.54&&handbrake&&speed<.76&&abs(u)<.4;
  c.burnout=approach(c.burnout||0,preload?gas:0,preload?3.86:11,dt);
  c.braking=!!(stop||handbrake||brake>0&&v>=0);
  c.brakePressure=approach(c.brakePressure||0,stop?max(brake,gas):handbrake&&!drift?1:0,stop?25:34,dt);
  const slide=handbrake?clamp((speed-2.4)/6):0;
  c.slide=approach(c.slide||0,slide,handbrake?15:5.2,dt);
  const reduce=c.damage?.engine||0;
  const road=compounds[c.surface];
  const ratio=speed/(v<0?9.19:cfg.top*(1-.25*reduce));
  // A short reverse ratio and softer throttle leave time to judge a
  // parking gap. The brake pedal retains full force when stopping.
  const reverseEffort=3.18+.109*cfg.thrust;
  const effort=(target<0?reverseEffort:cfg.thrust)*(1-.41*reduce);
  const engine=target?effort*c.throttle*(1-.61*clamp(ratio)**1.58)*(c.shiftTime>0?.44:1):0;
  const braking=c.brakePressure*cfg.braking;
  const brakeBias=handbrake?clamp(load-.049,.43,.73):clamp(load+.027,.46,.774);
  // Electronic brake balance leaves some cornering authority under ABS.
  // A locked rear axle during a handbrake turn loses almost all of it.
  const cutoff=clamp((speed-1.3)*.22);
  const brakeSign=braking>0?dir:0;
  const resistance=.184+.00071*speed*speed+road.drag*(.72+speed*.053)+
    (abs(target)<.02&&braking<.04?.92*clamp(speed*.3)+speed*.018:0)+
    (drift?(1.21+.18*speed)*c.slide:0);
  let longitudinal=0,lateral=0,moment=0,spinLoss=0,skid=0,absPulse=0,usage=0;
  const patch=c.patch??=Array.from({length:4},()=>({}));
  const wheels=c.wheelPhase??=new Float32Array(4).fill(c.spin||0);
  const free=c.freeRoll??=new Float32Array(4);
  for(let i=0;i<4;i++){
    const front=i<2,right=i%2!==0;
    const arm=front?a:-b,offset=right?half:-half;
    // x,z are measured from the mesh centre. The torque arm above
    // is measured from the centre of mass, which varies between cars.
    const hub=front?base*.5:-base*.5;
    const x=c.x+sn*hub+cs*offset,z=c.z-cs*hub+sn*offset;
    const point=patch[i],surface=roadSurface(x,z);
    const axleLoad=front?load:1-load,across=right?1-side:side;
    const weight=axleLoad*across*(1+(pulseLoad?.[i]||0))/sum;
    point.wet=wetAt?wetAt(x,z):wet;
    const grip=roadGrip(cfg,surface,point.wet);
    // A loaded outside tyre gains force a little more slowly than load.
    const capacity=grip*(c.normal||1)*weight*clamp(1.067-.26*weight,.87,1.046);
    const toe=front?Math.atan(Math.tan(delta)/(1-offset*Math.tan(delta)/base)):0;
    const st=sin(toe),ct=cos(toe);
    const f=v-omega*offset,r=u+omega*arm;
    const along=f*ct+r*st,sideways=r*ct-f*st;
    const slip=atan2(-sideways,max(3.8,abs(along)));
    const axleTorque=front?cfg.driven:1-cfg.driven;
    const axleBrake=front?brakeBias:1-brakeBias;
    const ask=engine*axleTorque*mix(.5,across,.53);
    const pressure=brakeSign*braking*axleBrake*across;
    const lock=front?0:c.slide*(drift?.74*Math.exp(-c.driftHold*9):1);
    const absActive=!handbrake&&braking>.5;
    const response=cfg.corner*(front?1:1.066);
    const demand=Math.tanh(slip*response);
    const reserve=clamp(abs(demand)+abs(c.steer)*.5);
    const tc=front||cfg.driven>.6?.81:drift?.702:mix(.18,c.kind==='classic'?.74:.869,assist);
    // The classic can saturate its rear tyres at half throttle. Reserve
    // a little lateral force through the last part of a steering correction
    // or the axle can stay sideways long after the wheel has centred.
    const catchup=!front&&cfg.driven<.12&&!drift?
      clamp((abs(slip)*21+abs(turn)*1.55+abs(c.steer)*1.3))*.713*assist:0;
    const powerCap=capacity*sqrt(max(.03,1-max(tc*reserve*reserve,catchup)));
    const applied=clamp(ask,-powerCap,powerCap);
    const brakeCap=capacity*(absActive?.99-.163*reserve*reserve:1);
    let fx=clamp(applied-pressure,-brakeCap,brakeCap);
    const wheelSlip=abs(ask)>0?clamp((abs(ask)-capacity)/(capacity+.2)):0;
    const slipLoss=clamp((abs(slip)-.168)/.457)*.161+wheelSlip*(front?.066:.16);
    let fy=capacity*demand*sqrt(max(0,1-(fx/capacity)**2))*(1-slipLoss)*(1-lock*.91);
    // Keep handbrake drag limited to the rear contact patches on a slide.
    if(drift&&!front){
      fx=mix(fx,-dir*capacity*.29,lock);
      fy=clamp(fy,-sqrt(max(0,capacity*capacity-fx*fx)),sqrt(max(0,capacity*capacity-fx*fx)));
    }
    const fore=fx*ct-fy*st,cross=fy*ct+fx*st;
    longitudinal+=fore;lateral+=cross;moment+=arm*cross-offset*fore;
    const pulse=absActive?clamp((abs(pressure)-brakeCap*.88)/(capacity*.32))*cutoff:0;
    const spinRatio=wheelSlip*(1-.69*assist);
    const burnout=axleTorque>.5?c.burnout:0;
    const turnSpeed=along*(1+spinRatio*1.55+(drift&&!front?.46:0))*(1-lock)*(1-.143*pulse)+burnout*16.2;
    free[i]=turnSpeed;
    wheels[i]=(wheels[i]-dt*turnSpeed/cfg.tyre)%TAU;
    point.x=x;point.z=z;point.surface=surface;point.load=weight;
    point.slip=slip;point.angle=toe;point.long=fx;point.side=fy;point.limit=capacity;
    const scrub=max(lock,spinRatio,drift&&!front?.87:0,clamp((abs(slip)-.104)*3.07),pulse*.263);
    point.scrub=max(burnout,scrub*cutoff);
    skid=max(skid,point.scrub);spinLoss=max(spinLoss,spinRatio,burnout);
    absPulse=max(pulse,absPulse);usage=max(usage,hypot(fx,fy)/capacity);
  }
  c.wetPatch=max(patch[0].wet,patch[1].wet,patch[2].wet,patch[3].wet);
  c.absPulse=absPulse;c.gripUse=clamp(usage);c.wheelspin=spinLoss;
  c.frontSlip=(patch[0].slip+patch[1].slip)*.5;
  c.rearSlip=(patch[2].slip+patch[3].slip)*.5;
  c.slip=approach(c.slip||0,skid,18,dt);
  // Electronic stability trims excessive yaw only after the rear steps
  // out. Leave room for countersteer and a wider, controllable power slide.
  const beta=atan2(-u*(dir||1),max(2.2,speed));
  const grip=roadGrip(cfg,c.surface,wet);
  const yawLimit=min(2.37,grip*1.13/max(speed,4));
  const safeYaw=clamp(v*Math.tan(delta)/base,-yawLimit,yawLimit);
  const fast=clamp((speed-10)/29);
  const unstable=clamp((abs(beta)-.042)*6.1);
  const damping=mix(.43,6.2,unstable)*assist;
  const travelRate=(lateral*cos(beta)+longitudinal*sin(beta))*(dir||1)/max(4,hypot(v,u));
  const sideways=clamp((abs(beta)-.036)*6);
  const recovery=beta*(c.kind==='classic'?1.1:1.62)*(1-.59*abs(c.steer));
  const stabilised=mix(safeYaw,travelRate-recovery,sideways);
  let yawAcc=moment/cfg.inertia-(turn-stabilised)*damping*(1-c.slide);
  // Speed-sensitive rack damping and a corrective yaw moment keep a
  // brief steering tap from building into a second swing at motorway speed.
  const traction=clamp((abs(beta)-.025)*9);
  const counter=beta*(2.2+1.95*(1-abs(c.steer)));
  const reference=mix(Math.sign(v)*yawLimit*c.steer,travelRate-counter,traction);
  yawAcc-=(turn-reference)*fast*(3.1+4.9*assist)*(1-c.slide);
  yawAcc-=turn*(.23+.75*(1-cutoff));
  if(c.slide>0){
    // The initial handbrake tug unloads the rear tyres. With power on,
    // catch the slide and blend into a controlled drift around the bend.
    if(drift){
      const goal=travelRate+clamp((c.steer*.334-beta)*5.3,-1.9,1.9);
      yawAcc=mix(yawAcc,(goal-turn)*9.8,c.slide*(.73+.19*assist));
    }else yawAcc+=c.slide*((safeYaw-turn)*5.11-6.5*beta);
  }
  let rate=clamp(turn+yawAcc*dt,-2.81,2.81);
  const low=1-clamp((speed-1.5)/3.8);
  const gravity=9.81*(c.grade||0)*clamp(speed*.91);
  const crossGravity=9.81*(c.gradeZ||0)*clamp(speed*.91);
  const newV=v+(longitudinal-gravity*sn+crossGravity*cs)*dt;
  let forward=Math.sign(newV)*max(0,abs(newV)-dt*resistance);
  // Brake pressure takes time to bleed off. Even on a fast pedal
  // change, that residual pressure must not drive the car backwards.
  if((stop||handbrake&&!drift||braking>.01)&&v*newV<0)forward=0;
  if(stop&&abs(v)<.025)forward=0;
  if(!target&&abs(forward)<.038)forward=0;
  const limit=c.surface==='sand'?15.7:c.surface==='grass'?25.6:cfg.top*(1-.25*reduce);
  if(forward>limit)forward=max(limit,forward-dt*17.3);
  if(forward< -9.19)forward=min(-9.19,forward+dt*16);
  // At parking speed the no-slip geometric solution is well conditioned.
  // Blend into it instead of dividing by a vanishing forward velocity.
  const parking=forward*Math.tan(delta)/base;
  rate=mix(rate,parking,low*clamp(dt*22));
  c.speed=forward;c.lateral=u+(lateral-gravity*cs-crossGravity*sn)*dt;
  c.yawRate=abs(forward)<.035?0:rate;
  if(low>0&&abs(spin)<.15)c.lateral=mix(c.lateral,b*parking,low*clamp(dt*14));
  if(abs(c.lateral)<.006)c.lateral=0;
  c.spinRate=Math.sign(spin)*max(0,abs(spin)-dt*(.99+1.94*abs(spin))*grip/12.87);
  c.ax=approach(ax,clamp((forward-v)/dt,-18,16),cfg.spring,dt);
  c.ay=approach(ay,lateral,cfg.spring,dt);
  return lateral;
}

function steeringLimit(cfg,speed){
  return cfg.lock/(1+speed*speed/104)+.036*clamp(speed/12)/(1+speed*speed/1210);
}
function driveVehicle(c,control,dt,context){
  if(c.tumble)return rollChassis(c,dt,context);
  if(c.overturned)return slideRoof(c,dt,context);
  const {collision,wet,impact}=context;
  const cfg=roadSpec(c),speed=abs(c.speed),v0=c.speed;
  const here=max(c.y,collision.elevation(c.x,c.z)),off=c.airborne;
  c.surface=roadSurface(c.x,c.z);
  const bike=c.kind==='bike';
  const input=control.steer;
  const centre=input===0||input*c.steer<0;
  const rate=centre?16:cfg.response*(control.digital?.735:1);
  c.steer=approach(c.steer,input,rate,dt);
  // A short tap at motorway speed is a lane correction. At low speed the
  // same key reaches full steering lock. The wheels use this actual angle.
  const gain=abs(c.steer);
  const lock=steeringLimit(cfg,speed);
  const catchSlide=clamp((c.drift||0)*.95,-.53,.53);
  c.rack=clamp(c.steer*(.797+.203*gain)*lock-(c.slide||0)*catchSlide,-cfg.lock,cfg.lock);
  const accel=off?0:bike?rideCycle(c,control,dt,wet,context):drivePatches(c,control,dt,wet,context.assist,context.wetAt);
  // Rotating the chassis must never rotate its velocity in the air.
  const angle=((c.yawRate||0)+(c.spinRate||0))*dt;
  const yaw=c.yaw+angle,side=c.lateral||0;
  const lateral=side*cos(angle)-c.speed*sin(angle);
  c.speed=c.speed*cos(angle)+side*sin(angle);c.lateral=lateral;
  c.drift=atan2(-c.lateral*(Math.sign(c.speed)||1),max(.8,abs(c.speed)));
  const dx=(sin(yaw)*c.speed+cos(yaw)*c.lateral)*dt;
  const dz=(-cos(yaw)*c.speed+sin(yaw)*c.lateral)*dt;
  const radius=cfg.width*.962;
  let hit={};
  const originX=c.x,originZ=c.z;
  let moved=collision.translate(c,dx,dz,radius,yaw,true,hit);
  // A light fixture can yield before a rigid wall impulse is applied.
  // Retry just the untravelled part. A wall immediately behind it is solid.
  if(moved<1&&hit.box?.fixture&&context.breakFixture){
    contactSpeed(hit,c,null);
    if(context.breakFixture(c,hit)){
      hit={};
      moved=collision.translate(c,originX+dx-c.x,originZ+dz-c.z,radius,yaw,true,hit);
    }
  }
  if(moved===1||collision.footprints(c.x,c.z,yaw,radius,c.y,bike?.707:1.294))c.yaw=yaw;
  else {
    // A wall can prevent rotation, but must not rotate the velocity too.
    const v=c.speed,u=c.lateral;
    c.speed=v*cos(angle)-u*sin(angle);c.lateral=v*sin(angle)+u*cos(angle);
    c.yawRate=c.spinRate=0;
  }
  if(moved<1){
    contactSpeed(hit,c,null);
    collisionImpulse(c,null,hit);
    if(hit.approach>1.9)impact(hit.approach,null,false,hit);
  }
  if(c.tumble)return;
  const [slope,bank]=rideHeight(c,collision,here,dt,speed,impact,context.contact);
  if(bike)return balanceCycle(c,slope,bank,dt,control,off);
  if(c.airborne)aerialPose(c,dt,control);
  else suspension(c,dt,slope,bank,off?0:(c.speed-v0)/dt,accel);
  // Seat belts restrain the hips. Filter longitudinal and lateral load
  // separately for a short passenger lean under braking and cornering.
  c.surge=approach(c.surge||0,clamp((v0-c.speed)/dt*.0039,-.034,.11),11,dt);
  c.sway=approach(c.sway||0,clamp(-accel*.0059,-.097,.097),9,dt);
  if(c.travel&&!c.airborne&&c.support){
    const front=cfg.axle*.5*sin(c.pitch),side=(cfg.width-.145)*sin(c.roll);
    for(let i=0;i<4;i++)c.travel[i]=clamp(c.travel[i]+(i<2?-front:front)+(i%2?-side:side),-.128,.128);
  }
  c.miles=(c.miles||0)+hypot(c.speed,c.lateral)*dt/1609.344;
}

// Temporarily hand traffic to the same chassis solver as the player. A car
// shoved ahead on its straight keeps that progress. Rejoin only within a
// short distance and with room to manoeuvre. A spin across the intersection
// leaves a stationary, enterable vehicle and frees its old signal reservation.
const emergencyStop={steer:0,gas:0,brake:0,handbrake:true};
function recoverVehicle(c,dt,collision,wet,unlock,roster){
  c.recoveryTime=(c.recoveryTime||0)+dt;
  // A car being continually pushed into a wall cannot keep an intersection
  // reserved forever. It still receives physical impulses after losing AI.
  if(c.route&&c.recoveryTime>7){
    unlock?.(c);c.route=c.rejoin=null;
  }
  const goal=c.rejoin,r=c.route;
  if(!goal?.path){
    driveVehicle(c,emergencyStop,dt,{collision,wet,impact(){}});
    if(c.airborne||abs(c.speed)+abs(c.lateral)+abs(c.spinRate)>.039)return;
    if(c.overturned){
      unlock?.(c);c.route=c.rejoin=null;c.recovering=false;
      c.speed=c.drift=c.lateral=c.spinRate=0;
      return;
    }
    c.speed=c.drift=c.slip=c.pitch=c.roll=c.yawRate=c.lateral=c.spinRate=0;
  }
  if(goal&&r){
    const {dx,dz,l}=r.inlet;
    if(!goal.path){
      const forward=(c.x-goal.x)*dx+(c.z-goal.z)*dz;
      const progress=clamp(forward,0,max(0,l-15.82-r.along));
      goal.x+=progress*dx;goal.z+=progress*dz;r.along+=progress;
      const d=range2D(c,goal),angle=abs(nearAngle(c.yaw,goal.yaw));
      if(d>.012||angle>.008){
        // A cubic with end tangents along the current heading and the
        // lane. Never cross a signal line while off the traffic controller.
        const length=max(3.7,d*2.8,angle*7.25);
        if(d<2.7&&angle<1.08&&r.along+length<l-15.82){
          goal.path={length,along:0,x:c.x,z:c.z,dx:sin(c.yaw),dz:-cos(c.yaw),
            endX:goal.x+dx*length,endZ:goal.z+dz*length};
        }else{
          unlock?.(c);c.route=null;
        }
      }
    }
    const path=goal.path;
    if(path){
      const {length}=path;
      const step=min(length-path.along,dt*min(3.45,c.speed+3.5*dt));
      const t=(path.along+step)/length,u=1-t,s=t*t*(3-2*t);
      const next={
        x:mix(path.x,path.endX,s)+length*u*t*(u*path.dx-t*dx),
        z:mix(path.z,path.endZ,s)+length*u*t*(u*path.dz-t*dz),kind:c.kind
      };
      next.y=ground(next.x,next.z);
      next.yaw=t>=1?goal.yaw:headingTo(c,next);
      if(collision.footprints(next.x,next.z,next.yaw,roadSpec(c).width*.962,c.y)&&
          !roster?.some(o=>o!==c&&carContact(next,o))){
        c.steer=approach(c.steer,clamp(nearAngle(c.yaw,next.yaw)/dt,-1,1),9,dt);
        c.speed=step/dt;c.braking=false;
        path.along+=step;r.along+=step;goal.x+=dx*step;goal.z+=dz*step;
        Object.assign(c,next);
        if(t<1)return;
      }else{
        c.speed=0;c.braking=true;goal.wait+=dt;
        if(goal.wait<3)return;
        unlock?.(c);c.route=null;
      }
    }
  }
  c.braking=false;
  resetDynamics(c);
}
