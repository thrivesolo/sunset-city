'use strict';
// metres, seconds, radians. Keep steering, propulsion and tyre slip in the
// simulation so the same inputs work at any display refresh rate.
const chassis={
  // Mass in tonnes, width measured from centre to bodywork. Each car has a
  // steering response rate, suspension frequency and load-transfer scale.
  classic:{top:48,thrust:11.94,braking:21.31,grip:.934,mass:1.39,width:.974,axle:2.754,tyre:.346,response:8.7,spring:12,lean:1.29},
  sport: {top:59,thrust:13.9,braking:25.7,grip:1.08,mass:1.29,width:1.041,axle:2.896,tyre:.363,response:11.8,spring:18,lean:.84},
  sedan: {top:46,thrust:10.6,braking:22.2,grip:.97,mass:1.57,width:.939,axle:2.82,tyre:.337,response:9.5,spring:14,lean:1.05},
  taxi:  {top:43,thrust:9.3,braking:20.7,grip:.965,mass:1.72,width:.939,axle:2.82,tyre:.337,response:9,spring:13,lean:1.12},
  suv:   {top:39,thrust:8.61,braking:19.6,grip:.908,mass:2.09,width:.993,axle:2.86,tyre:.396,response:7.9,spring:11.3,lean:1.58},
  police:{top:53,thrust:12.4,braking:24.2,grip:1.03,mass:1.69,width:.957,axle:2.82,tyre:.337,response:10.7,spring:16,lean:.97}
};
const gears=[0,12.1,21.4,31.9,43.1,53,65];
function drivetrain(c,dt){
  const v=abs(c.speed),tyre=chassis[c.kind].tyre;
  c.spin=((c.spin||0)-dt*c.speed/tyre)%TAU;
  let gear=max(1,c.gear||1);
  c.shiftTime=max(0,(c.shiftTime||0)-dt);
  if(c.speed<-.12)gear=-1;
  else if(v<.12)gear=0;
  else if(gear<6&&v>gears[gear]){
    gear++;c.shiftTime=.104;
  }else if(gear>1&&v<gears[gear-1]-2.37)gear--;
  c.gear=gear;
  const load=c.shiftTime>0?.86:1;
  const rpm=876+load*clamp(v/(gears[max(1,gear)]||13))*6120+(c.slip||0)*625;
  c.rpm=approach(c.rpm||876,rpm,14,dt);
}
function roadSurface(x,z){
  if(x>23.6&&abs(z+76)>7.44)return 'sand';
  if([[ -144,144],[-240,-48],[-720,-48]].some(([a,b])=>abs(x-a)<34&&abs(z-b)<34))return 'grass';
  return ground(x,z)>.04?'paving':'asphalt';
}
function createCollisionWorld(city){
  const props=city.bounds.concat(city.furniture||[]), grid=new Map(),cell=16;
  // Populate every cell touched by a box padded for a car's full radius.
  for(let b of props){
    for(let x=floor((b.x-b.w-3)/cell);x<=floor((b.x+b.w+3)/cell);x++){
      for(let z=floor((b.z-b.d-3)/cell);z<=floor((b.z+b.d+3)/cell);z++){
        let id=x*128+z;
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(b);
      }
    }
  }
  const empty=[],near=(x,z)=>grid.get(floor(x/cell)*128+floor(z/cell))||empty;
  function clear(x,z,r,y=.1,water=false){
    if(!water&&!land(x,z,r))return false;
    for(let b of near(x,z)){
      if(y>=b.h)continue;
      const dx=max(0,abs(x-b.x)-b.w),dz=max(0,abs(z-b.z)-b.d);
      if(dx*dx+dz*dz<r*r)return false;
    }
    return true;
  }
  function footprints(x,z,yaw,r,y){
    const u=sin(yaw)*1.294,v=cos(yaw)*1.294;
    return clear(x,z,r,y)&&clear(x+u,z-v,r,y)&&clear(x-u,z+v,r,y);
  }
  function translate(p,dx,dz,r,yaw=p.yaw,vehicle=false,contact=null){
    const axle=vehicle?1.294:0;
    const rx=r+axle*abs(sin(yaw)),rz=r+axle*abs(cos(yaw));
    const test=(x,z)=>{
      if(vehicle?!footprints(x,z,yaw,r,p.y):!clear(x,z,r,p.y))return false;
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
      for(const d of [axle,0,-axle]){
        const u=x+d*sn,v=z-d*cs;
        for(const b of near(u,v)){
          if(p.y>=b.h)continue;
          const X=clamp(u,b.x-b.w,b.x+b.w),Z=clamp(v,b.z-b.d,b.z+b.d);
          const dist=hypot(u-X,v-Z);
          if(dist>1e-6&&r-dist>depth){
            depth=r-dist;
            Object.assign(contact,{x:X,z:Z,nx:(u-X)/dist,nz:(v-Z)/dist,depth});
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
    const radius=chassis[c.kind].width*.962;
    const sn=sin(c.yaw),cs=cos(c.yaw);
    for(const d of [-1.294,0,1.294]){
      const x=c.x+d*sn,z=c.z-d*cs;
      for(const b of near(x,z)){
        if(b.h<=level||b.h>c.y)continue;
        const dx=max(0,abs(x-b.x)-b.w),dz=max(0,abs(z-b.z)-b.d);
        if(dx*dx+dz*dz<radius*radius)level=b.h;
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
        if(b.h>Y-.13&&b.w+b.d>1.7&&abs(b.x-X)<b.w+.226&&abs(b.z-Z)<b.d+.226)return max(.26,k-.294);
      }
    }
    return len;
  }
  return {clear,near,footprints,translate,elevation,landingHeight,cameraDistance};
}

// Longitudinal velocity and lateral velocity are stored in the car's own
// reference frame. Yaw is positive clockwise looking down at the street.
function resetDynamics(c){
  c.lateral=c.spinRate=c.pitchRate=c.rollRate=c.slide=0;
  c.recovering=false;c.rejoin=null;c.recoveryTime=0;
  c.overturned=false;c.tumble=c.deck=null;
  c.surge=c.sway=0;c.rideRate=0;c.travel=new Float32Array(4);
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
function carContact(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  if(abs(x)>5.36||abs(z)>5.36||abs(a.y-b.y)>1.45)return null;
  const fa=[sin(a.yaw),-cos(a.yaw)],ra=[-fa[1],fa[0]];
  const fb=[sin(b.yaw),-cos(b.yaw)],rb=[-fb[1],fb[0]];
  const wa=chassis[a.kind].width,wb=chassis[b.kind].width;
  const support=(axis,f,r,w)=>halfLength*abs(f[0]*axis[0]+f[1]*axis[1])+w*abs(r[0]*axis[0]+r[1]*axis[1]);
  let depth=Infinity,nx,nz,normal;
  for(let axis of [fa,ra,fb,rb]){
    const d=x*axis[0]+z*axis[1];
    const reach=support(axis,fa,ra,wa);
    const overlap=reach+support(axis,fb,rb,wb)-abs(d);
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
    project(f,halfLength);project(r,w);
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
    const cfg=chassis[c.kind],inv=1/cfg.mass;
    const inertia=3*inv/(halfLength*halfLength+cfg.width*cfg.width);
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
    if(!c.tumble&&!c.overturned&&!c.bar&&abs(du)>(c.kind==='suv'?14:18)){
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
  const ia=1/chassis[a.kind].mass,ib=1/chassis[b.kind].mass;
  function separate(c,d){
    // Check ramp faces too. Only accept the whole displacement along the
    // normal, so a blocked car cannot slide through its neighbour.
    const p={x:c.x,y:c.y,z:c.z};
    if(collision.translate(p,nx*d,nz*d,chassis[c.kind].width*.962,c.yaw,true)<1)return 0;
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
  const cfg=chassis[c.kind],k=cfg.spring;
  const pitch=slope+cfg.lean*clamp(acceleration*.0021,-.049,.033);
  const roll=bank+cfg.lean*clamp(lateral*.00234,-.068,.068);
  c.pitchRate=((c.pitchRate||0)+dt*k*k*(pitch-c.pitch))/(1+1.27*k*dt);
  c.rollRate=((c.rollRate||0)+dt*k*k*(roll-c.roll))/(1+1.18*k*dt);
  c.pitch=clamp(c.pitch+dt*c.pitchRate,-.31,.28);
  c.roll=clamp(c.roll+dt*c.rollRate,-.18,.18);
}

function rideHeight(c,collision,here,dt,speed,impact){
  c.travel?.fill(0);
  const surface=collision.elevation(c.x,c.z);
  const level=c.airborne||c.y>surface+.209?collision.landingHeight(c,surface):surface;
  if(c.airborne||level<here-.209){
    // Integrate the complete arc, even when the last step in the air is
    // only a few centimetres. Otherwise the landing impulse can be lost.
    c.vy-=9.81*dt;c.y+=c.vy*dt;
    c.airborne=c.y>level;
    if(c.airborne)return [clamp(atan2(c.vy,max(8,speed))*.72,-.239,.195),0];
    if(c.vy<-4.8){
      c.pitchRate=max(-2.74,c.vy*.25);
      impact(-c.vy*.76,null,true);
    }
    c.vy=0;
  }
  c.airborne=false;
  if(level>surface){
    c.y=level;c.vy=0;
    return [0,0];
  }
  const sn=sin(c.yaw),cs=cos(c.yaw);
  if(level>.15){
    // Keep the ramp's deck continuous until the centre passes the lip.
    c.y=level;c.vy=clamp((level-here)/dt,-8,11);
    return [.195*cs,-.195*sn];
  }
  // Support the chassis at all four tyres across kerbs and the beach edge.
  // A front or side pair climbs first, loading the opposite suspension.
  const cfg=chassis[c.kind],a=cfg.axle*.5,t=cfg.width-.145;
  const wheel=(i,j)=>ground(c.x+sn*i+cs*j,c.z-cs*i+sn*j);
  const fl=wheel(a,-t),fr=wheel(a,t),rl=wheel(-a,-t),rr=wheel(-a,t);
  const rest=.25*(fl+fr+rl+rr);
  // Body heave lags the contact patches as a tyre climbs a kerb.
  const spring=cfg.spring*1.32;
  c.rideRate=((c.rideRate||0)+dt*spring*spring*(rest-c.y))/(1+1.39*spring*dt);
  c.y=clamp(c.y+c.rideRate*dt,rest-.108,rest+.108);c.vy=0;
  const travel=c.travel??=new Float32Array(4);
  travel[0]=fl-c.y;travel[1]=fr-c.y;travel[2]=rl-c.y;travel[3]=rr-c.y;
  return [(fl+fr-rl-rr)/4/a,(fr+rr-fl-rl)/4/t];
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
  const cfg=chassis[c.kind],t=c.tumble,invI=3/(cfg.width**2+.67**2);
  const roof=c.kind==='suv'?1.84:c.kind==='sport'||c.kind==='classic'?1.31:1.49;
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
     chassis[c.kind].width*.962,c.yaw,true)<1)c.speed=c.lateral=0;
}

function driveVehicle(c,control,dt,context){
  if(c.tumble)return rollChassis(c,dt,context);
  if(c.overturned)return slideRoof(c,dt,context);
  const {collision,wet,impact}=context;
  const cfg=chassis[c.kind],speed=abs(c.speed),v0=c.speed;
  const here=max(c.y,collision.elevation(c.x,c.z)),off=c.airborne;
  const surface=c.surface=roadSurface(c.x,c.z);
  const rough=surface==='sand'||surface==='grass';
  const {steer,gas,brake,handbrake}=control;
  const damage=c.damage?.engine||0;
  const pedal=gas-brake,stopping=(pedal*c.speed<0&&speed>.085)||gas*brake>.01;
  const grip=cfg.grip*(1-.165*wet)*(rough?.671:surface==='paving'?.928:1);
  c.steer=approach(c.steer,steer,steer===0?12:cfg.response*.76,dt);
  c.braking=!!(handbrake||stopping||(brake>0&&c.speed>=0));
  const slide=handbrake?clamp((speed-2)/8):0;
  c.slide=approach(c.slide||0,slide,handbrake?12:6*grip,dt);
  if(!off){
    if(stopping){
      const decel=cfg.braking*max(brake,gas)*(rough?.7:1-wet*.114);
      c.speed=Math.sign(c.speed)*max(0,speed-decel*dt);
    }else if(pedal){
      const force=pedal<0?8.41:cfg.thrust*(1-.32*damage)*(1-.39*(speed/cfg.top)**2);
      c.speed+=pedal*force*(c.shiftTime>0?.53:1)*(rough?.72:1)*dt;
    }
    const powerSlide=handbrake&&gas>.37&&abs(c.steer)>.28&&speed>5;
    const loss=handbrake?(powerSlide?5+.18*speed:gas>0&&speed>5?16.13:18.2):rough?2.1+speed*.133:pedal?.234+speed*.031:1.77+speed*.064;
    c.speed=Math.sign(c.speed)*max(0,abs(c.speed)-dt*loss);
    const limit=surface==='sand'?16:surface==='grass'?26:cfg.top*(1-.23*damage);
    if(c.speed>limit)c.speed=max(limit,c.speed-dt*22);
    // A collision can send a car backwards faster than the reverse gear.
    if(c.speed< -12.6)c.speed=min(-12.6,c.speed+dt*19);
    const turnRate=speed*Math.tan(.559*c.steer)/cfg.axle;
    const maxRate=2.18*grip/(1+pow(speed/26,1.61));
    const turn=clamp(turnRate,-maxRate*abs(c.steer),maxRate*abs(c.steer));
    const rot=(turn+c.slide*c.steer*.92)*Math.sign(c.speed);
    c.yawRate=approach(c.yawRate||0,rot,cfg.response*grip,dt);
    if(speed<.15)c.yawRate=0;
    c.speed*=1-dt*min(.36,.026*abs(c.yawRate)+.124*abs(c.drift));
  }

  // Rotate the vehicle frame under the actual velocity, including while
  // airborne. Leaning on the brakes leaves less grip for changing direction.
  const spin=c.spinRate||0,angle=((c.yawRate||0)+spin)*dt;
  const yaw=c.yaw+angle,side=c.lateral||0;
  const lateral=side*cos(angle)-c.speed*sin(angle);
  c.speed=c.speed*cos(angle)+side*sin(angle);
  c.lateral=lateral;
  if(!off){
    const stiffness=mix(1.39*cfg.response,4.48,c.slide)*grip;
    const budget=grip*33*(1-(stopping?.19:0));
    const force=clamp(-lateral*stiffness,-budget,budget);
    c.lateral+=force*dt;
    if(abs(c.lateral)<.007)c.lateral=0;
    // Rolling tyres redirect motion. As the back steps out, a larger
    // fraction of that energy is dissipated by scrubbing across the road.
    const ratio=abs(lateral)/(abs(c.speed)+.5);
    const retain=clamp(1-max(0,ratio-.17-.53*c.slide)*1.3-.09*c.slide-abs(spin)*.26);
    c.speed=Math.sign(c.speed)*sqrt(max(0,c.speed*c.speed+(lateral*lateral-c.lateral*c.lateral)*retain));
    c.spinRate=Math.sign(spin)*max(0,abs(spin)-dt*(1.19+2.52*abs(spin))*grip);
  }
  c.drift=atan2(-c.lateral*(Math.sign(c.speed)||1),max(.8,abs(c.speed)));
  c.slip=clamp((handbrake?speed/9:0)+max(0,abs(c.drift)-.122)*1.83+(stopping?clamp((speed-19)/15)*.47:0));
  const dx=(sin(yaw)*c.speed+cos(yaw)*c.lateral)*dt;
  const dz=(-cos(yaw)*c.speed+sin(yaw)*c.lateral)*dt;
  const hit={},radius=cfg.width*.962;
  const moved=collision.translate(c,dx,dz,radius,yaw,true,hit);
  if(moved===1||collision.footprints(c.x,c.z,yaw,radius,c.y))c.yaw=yaw;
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
  const [slope,bank]=rideHeight(c,collision,here,dt,speed,impact);
  suspension(c,dt,slope,bank,off?0:(c.speed-v0)/dt,(c.lateral-lateral)/dt);
  // Seat belts restrain the hips. Filter longitudinal and lateral load
  // separately for a short passenger lean under braking and cornering.
  c.surge=approach(c.surge||0,clamp((v0-c.speed)/dt*.0039,-.034,.11),11,dt);
  c.sway=approach(c.sway||0,clamp((lateral-c.lateral)/dt*.0036,-.097,.097),9,dt);
  if(c.travel&&!c.airborne&&c.y<.193){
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
      if(collision.footprints(next.x,next.z,next.yaw,chassis[c.kind].width*.962,c.y)&&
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
