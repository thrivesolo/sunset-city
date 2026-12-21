'use strict';
// metres, seconds, radians. Keep steering, propulsion and tyre slip in the
// simulation so the same inputs work at any display refresh rate.
const chassis={
  classic:{top:48,thrust:11.94,braking:21.31,grip:.934,mass:1.39,width:.974,axle:2.754,tyre:.346},
  sport: {top:59,thrust:13.9,braking:25.7,grip:1.08,mass:1.29,width:1.041,axle:2.896,tyre:.363},
  sedan: {top:46,thrust:10.6,braking:22.2,grip:.97,mass:1.57,width:.939,axle:2.82,tyre:.337},
  taxi:  {top:43,thrust:9.3,braking:20.7,grip:.965,mass:1.72,width:.939,axle:2.82,tyre:.337},
  suv:   {top:39,thrust:8.61,braking:19.6,grip:.908,mass:2.09,width:.993,axle:2.86,tyre:.396},
  police:{top:53,thrust:12.4,braking:24.2,grip:1.03,mass:1.69,width:.957,axle:2.82,tyre:.337}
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
  function translate(p,dx,dz,r,yaw=p.yaw,vehicle=false){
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
    if(sx&&(!sz||abs(dx)>abs(dz))){p.x=x;return 1-abs(dz)/(hypot(dx,dz)||1)}
    if(sz){p.z=z;return 1-abs(dx)/(hypot(dx,dz)||1)}
    return 0;
  }
  function elevation(x,z){
    for(const q of city.ramps)if(abs(q.x-x)<3.4&&abs(q.z-z)<5.002)return .15+.198*(5+q.z-z);
    return ground(x,z);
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
  return {clear,near,footprints,translate,elevation,cameraDistance};
}

// Separating-axis contact between two oriented vehicles. It works at side
// impacts as well as nose to tail, including oblique, low-speed scrapes.
function carContact(a,b){
  const x=a.x-b.x,z=a.z-b.z;
  if(abs(x)>5.36||abs(z)>5.36||abs(a.y-b.y)>1.45)return null;
  const fa=[sin(a.yaw),-cos(a.yaw)],ra=[-fa[1],fa[0]];
  const fb=[sin(b.yaw),-cos(b.yaw)],rb=[-fb[1],fb[0]];
  const wa=chassis[a.kind].width,wb=chassis[b.kind].width;
  const support=(axis,f,r,w)=>2.302*abs(f[0]*axis[0]+f[1]*axis[1])+w*abs(r[0]*axis[0]+r[1]*axis[1]);
  let depth=Infinity,nx,nz;
  for(let axis of [fa,ra,fb,rb]){
    const d=x*axis[0]+z*axis[1];
    const overlap=support(axis,fa,ra,wa)+support(axis,fb,rb,wb)-abs(d);
    if(overlap<=0)return null;
    if(overlap<depth){
      depth=overlap;nx=axis[0]*(d<0?-1:1);nz=axis[1]*(d<0?-1:1);
    }
  }
  const approach=(b.speed*fb[0]-a.speed*fa[0])*nx+(b.speed*fb[1]-a.speed*fa[1])*nz;
  return {depth,nx,nz,approach};
}

function driveVehicle(c,control,dt,context){
  const {collision,wet,impact}=context;
  const cfg=chassis[c.kind],speed=abs(c.speed),v0=c.speed;
  const here=collision.elevation(c.x,c.z),off=c.y>here+.078&&(c.airborne||c.vy!==0);
  const surface=c.surface=roadSurface(c.x,c.z);
  const rough=surface==='sand'||surface==='grass';
  const {steer,gas,brake,handbrake}=control;
  const pedal=gas-brake,stopping=(pedal*c.speed<0&&speed>.085)||gas*brake>.01;
  const grip=cfg.grip*(1-.137*wet)*(rough?.671:surface==='paving'?.928:1);
  let yaw=c.yaw,rot=0;
  c.steer=approach(c.steer,steer,steer===0?11.9:abs(steer)>.75?7.8:10,dt);
  c.braking=!!(handbrake||stopping||(brake>0&&c.speed>=0));
  if(!off){
    // Apply the brakes before selecting reverse. No discontinuous change of
    // sign on the frame the car comes to rest.
    if(stopping){
      const decel=cfg.braking*max(brake,gas)*(rough?.7:1-wet*.102);
      c.speed=Math.sign(c.speed)*max(0,speed-decel*dt);
    }else if(pedal){
      const force=pedal<0?8.41:cfg.thrust*(1-.39*(speed/cfg.top)**2);
      c.speed+=pedal*force*(c.shiftTime>0?.53:1)*(rough?.72:1)*dt;
    }
    const powerSlide=handbrake&&gas>.37&&abs(c.steer)>.28&&speed>5;
    const loss=handbrake?(powerSlide?max(5.8,6.38+.207*speed):gas>0&&speed>5?16.13:18.2):rough?2.1+speed*.133:pedal?.234+speed*.031:1.77+speed*.064;
    c.speed=Math.sign(c.speed)*max(0,abs(c.speed)-dt*loss);
    const limit=surface==='sand'?16:surface==='grass'?26:cfg.top;
    if(c.speed>limit)c.speed=max(limit,c.speed-dt*22);
    c.speed=clamp(c.speed,-12.6,cfg.top);
    const turnRate=speed*Math.tan(.559*c.steer)/cfg.axle;
    // Gentle steering at speed, full lock for parking. Handbrake reduces
    // rear grip and adds yaw before the tyres settle back into line.
    const maxRate=2.18*grip/(1+pow(speed/26,1.61));
    const slide=handbrake?clamp((speed-2)/8):0;
    rot=clamp(turnRate,-maxRate*abs(c.steer),maxRate*abs(c.steer))*Math.sign(c.speed);
    rot+=slide*c.steer*Math.sign(c.speed)*1.03;
    c.yawRate=approach(c.yawRate||0,rot,9.7*grip,dt);
    if(speed<.15)c.yawRate=0;
    yaw+=c.yawRate*dt;
    const slip=c.yawRate*(.064+.034*wet)+slide*c.steer*.587*Math.sign(c.speed);
    c.drift=approach(c.drift,slip,slide?4.8:7.8*grip,dt);
    c.speed*=1-dt*min(.36,.026*abs(c.yawRate)+.184*abs(c.drift));
  }
  c.slip=clamp((handbrake?speed/9:0)+max(0,abs(c.drift)-.105)*1.92+(stopping?clamp((speed-19)/15)*.47:0));
  const direction=yaw-c.drift,dx=sin(direction)*c.speed*dt,dz=-cos(direction)*c.speed*dt;
  const moved=collision.translate(c,dx,dz,cfg.width*.962,yaw,true);
  if(moved===1||collision.footprints(c.x,c.z,yaw,cfg.width*.962,c.y))c.yaw=yaw;
  else c.yawRate=0;
  if(moved<.992&&speed>.02){
    const force=speed*(1-moved);
    if(force>2.23)impact(force,null);
    if(moved<.39){
      c.speed*=-.219;c.drift=0;
    }else{
      c.speed*=1-clamp(.62*(1-moved));
      // Deflect along the wall when most of the velocity was tangential.
      const axis=abs(dx)>abs(dz)?Math.sign(sin(yaw))*PI/2:cos(yaw)>0?0:PI;
      c.yaw=smoothTurn(c.yaw,axis,8,dt);
    }
  }
  const level=collision.elevation(c.x,c.z),lastVy=c.vy;
  if(!off&&level>=here-.209){
    c.y=level;
    c.vy=level>.24?max(-8,min(11,(level-here)/dt)):0;
  }else{
    c.vy-=19.3*dt;c.y+=c.vy*dt;
    if(c.y<=level){
      c.y=level;c.vy=0;
      if(lastVy<-4.8){c.suspension=.074;impact(-lastVy*.687,null,true)}
    }
  }
  c.airborne=c.y>level+.079;
  c.suspension=approach(c.suspension||0,0,7,dt);
  const slope=c.airborne?clamp(atan2(c.vy,max(8,speed))*.661,-.239,.195):
    level>.24?.195*cos(c.yaw):0;
  const acceleration=clamp((c.speed-v0)/dt,-25,15);
  c.pitch=approach(c.pitch||0,slope+.00146*acceleration-(c.suspension||0),7.96,dt);
  c.roll=approach(c.roll||0,clamp((c.yawRate||0)*c.speed*.00175,-.064,.064)*(c.kind==='suv'?1.47:1),7.78,dt);
  c.miles=(c.miles||0)+abs(c.speed)*dt/1609.344;
}

