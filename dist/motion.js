'use strict';

// A foot rig uses metres, metres per second and the same 90 Hz clock as cars.
// One complete gait cycle is two foot strikes, even while changing speed.
const ease01=x=>{x=clamp(x);return x*x*(3-2*x)};
const roadSpeed=c=>hypot(c.speed,c.lateral||0);
const strideLength=(run,low=false)=>low?1.02:mix(1.52,3.12,run);
function resetWalker(p){
  Object.assign(p,{vx:0,vz:0,vy:0,speed:0,pace:0,gait:0,run:0,phase:0,
    lean:0,bank:0,look:0,crouch:false,low:0,landTime:0,jumpBuffer:0,jumpTime:0,
    grace:0,airborne:false,reaction:null,immune:0,perch:null,wading:false});
}

// Rounded pedestrian capsule against the actual heading of each vehicle.
// Use the nearest face, including at a corner, so brushing past the bumper
// doesn't cancel the part of a step that runs parallel to the vehicle.
function bodyContact(p,c,r=.312){
  const x=p.x-c.x,z=p.z-c.z;
  if(abs(x)>3.1||abs(z)>3.1)return null;
  const sn=sin(c.yaw),cs=cos(c.yaw),width=chassis[c.kind].width;
  const u=x*cs+z*sn,v=x*sn-z*cs;
  let a=u-clamp(u,-width,width),b=v-clamp(v,-2.302,2.302);
  const d=hypot(a,b);
  if(d>=r)return null;
  let depth=r-d;
  if(d>.00001){a/=d;b/=d}
  else if(width-abs(u)<2.302-abs(v)){a=Math.sign(u)||1;depth+=width-abs(u)}
  else{b=Math.sign(v)||1;depth+=2.302-abs(v)}
  const nx=a*cs+b*sn,nz=a*sn-b*cs;
  const turn=(c.yawRate||0)+(c.spinRate||0);
  const closing=a*((c.lateral||0)+turn*v)+b*(c.speed-turn*u);
  return {nx,nz,depth,u,v,closing,front:b>.64};
}

function hoodHeight(c){
  return c.kind==='suv'?1.09:c.kind==='sport'?.72:c.kind==='classic'?.78:.88;
}
function stepWalker(p,dt,control,view,world){
  const {physics,roster,pursuit,boats,underPier,overlapsHull,sound,notify,time}=world;
  const {gas,brake,handbrake,fast,steer}=control;
  const forward=gas-brake,total=hypot(steer,forward),active=total>.08;
  const jump=handbrake&&!p.heldJump;
  p.heldJump=handbrake;
  p.immune=max(0,p.immune-dt);
  if(p.reaction)return;
  if(p.swim||fast||jump)p.crouch=false;
  p.low=approach(p.low,+p.crouch,12,dt);
  p.landTime=max(0,p.landTime-dt);
  p.jumpBuffer=jump?.135:max(0,p.jumpBuffer-dt);
  const grounded=!p.airborne&&!p.swim;
  p.grace=grounded?.082:max(0,p.grace-dt);
  if(p.jumpBuffer&&p.grace&&p.landTime<.32){
    p.jumpBuffer=p.grace=p.landTime=p.jumpTime=0;
    p.vy=5.83;p.airborne=true;p.perch=null;
    sound.step?.(roadSurface(p.x,p.z),true);
  }
  const desired=view+atan2(steer,forward);
  const prevYaw=p.yaw,oldSpeed=p.speed,oldX=p.x,oldZ=p.z;
  const surface=roadSurface(p.x,p.z);
  const cap=p.swim?(fast?4.15:p.wading?2.39:1.88):p.crouch?1.45:fast?6.74:2.54;
  const target=active?cap*clamp(total)*(surface==='sand'&&!p.swim?.96:1):0;
  // A deliberate change of direction first plants the leading foot. Clamp
  // the change in the horizontal velocity vector, including when airborne.
  const dx=target*sin(desired)-p.vx,dz=-target*cos(desired)-p.vz;
  const reversing=dx*p.vx+dz*p.vz<0;
  // The first few ticks of takeoff still have the push of the rear foot.
  const accel=p.airborne&&p.jumpTime>.066?(active?4.8:.78):p.swim?7.8:
    (reversing?23:fast?15.8:16.4)*(p.landTime>.22?.64:1);
  const delta=min(1,accel*dt/max(.0001,hypot(dx,dz)));
  p.vx+=dx*delta;p.vz+=dz*delta;
  if(active){
    const aim=p.airborne?atan2(p.vx,-p.vz):desired;
    const limit=(p.airborne?3.2:p.swim?5.7:oldSpeed>4?7.9:11.8)*dt;
    p.yaw+=clamp(nearAngle(p.yaw,aim)*(1-Math.exp(-17*dt)),-limit,limit);
  }
  const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
  if(!land(x,z,.354)){
    if(inBay(x,z)&&physics.clear(x,z,.31,p.y,true)){p.x=x;p.z=z}
  }else physics.translate(p,p.vx*dt,p.vz*dt,.323);
  let y=physics.elevation(p.x,p.z),perch=null;
  const checkCar=c=>{
    const hit=bodyContact(p,c);
    if(!hit||p.y+1.63<c.y)return;
    // A jump from the front can land on a stationary bonnet, then step up
    // along the windshield. Walking off the edge starts a real fall.
    const height=hoodHeight(c),roof=c.kind==='suv'?1.86:c.kind==='sport'?1.31:1.49;
    const level=c.y+mix(height,roof,ease01((1.48-abs(hit.v+.08))/.86));
    if(roadSpeed(c)<.47&&p.y>=level-(p.perch===c?.18:.045)){
      if(level>y){y=level;perch=c}
      return;
    }
    if(hit.closing>1.95&&!p.immune)return; // resolved after traffic moves
    const u=p.x+hit.nx*hit.depth,v=p.z+hit.nz*hit.depth;
    if(physics.clear(u,v,.306,p.y)){p.x=u;p.z=v}
    else{p.x=oldX;p.z=oldZ}
    const inward=min(0,p.vx*hit.nx+p.vz*hit.nz);
    p.vx-=hit.nx*inward;p.vz-=hit.nz*inward;
  };
  for(const c of roster)checkCar(c);
  for(const c of pursuit)checkCar(c);
  if(underPier(p.x,p.z)||boats.some(b=>overlapsHull(b,p.x,p.z,.312))){
    p.x=oldX;p.z=oldZ;
  }
  const moved=hypot(p.x-oldX,p.z-oldZ);
  if(abs(p.x-oldX)<.00001)p.vx=0;
  if(abs(p.z-oldZ)<.00001)p.vz=0;
  p.speed=min(moved/dt,7);
  p.look=approach(p.look,active?clamp(nearAngle(p.yaw,desired),-.68,.68):0,14,dt);
  p.bank=approach(p.bank,clamp((p.yaw-prevYaw)/dt*p.speed*.012,-.235,.235),9,dt);
  p.lean=approach(p.lean,clamp((p.speed-oldSpeed)/dt*.009,-.139,.158),10,dt);
  p.run=approach(p.run,clamp((p.speed-2.18)/3.94),15,dt);
  p.gait=approach(p.gait,clamp(p.speed/(p.crouch?1.1:1.65)),19,dt);
  p.pace=p.speed<.05?0:p.speed>3.89?2:1;
  if(!p.airborne)p.phase=(p.phase+moved*(p.swim?2.86:TAU/strideLength(p.run,p.crouch)))%TAU;
  const water=!land(p.x,p.z);
  if(water&&!p.swim){notify('Swim close to a boat to board');sound.step?.('swim',true)}
  p.swim=water;
  if(water){
    const depth=abs(p.z)<419&&abs(p.z+76)>7.1?clamp((p.x-49)/2.967):1;
    p.wading=p.x>49&&depth<.787;
    const level=-1.783+.039*sin(time*3.6)+swell(p.x,p.z,time);
    p.y=p.x>49?mix(-.06,level,depth):level;
    p.vy=0;p.airborne=false;p.perch=null;p.jumpBuffer=p.grace=0;
    return;
  }
  p.wading=false;
  if(!p.airborne&&p.y-y>.214){p.airborne=true;p.jumpTime=.39}
  p.perch=perch;
  if(p.airborne){
    p.jumpTime+=dt;
    p.vy-=(p.vy>0&&!handbrake?22.6:15.2)*dt;
    p.y+=p.vy*dt;
    if(p.y>y)return;
    if(p.vy< -2.4){
      p.landTime=.38;
      sound.step?.(surface,true);
      if(p.vy< -5)sound.impact?.(clamp(-p.vy/24),'step');
    }
  }
  p.airborne=false;p.y=y;p.vy=0;
}

// The impact normal and closure speed decide between a stagger, an airborne
// knockdown and a brief ride up the hood. The hit car stays a moving support
// until the hips roll clear. No part of the recovery teleports to a waypoint.
function strikeWalker(p,c,hit){
  const {closing:v,nx,nz,u,front}=hit;
  const heavy=v>5.4,carry=heavy&&front&&v>8.2&&abs(u)<chassis[c.kind].width*.94;
  const side=Math.sign(u)||((p.seed||0)%2?1:-1);
  const height=p.seed?0:max(0,p.y-ground(p.x,p.z));
  const speed=heavy?min(11,v*.56):v*.83;
  p.reaction={action:heavy?'impact':'stumble',t:0,progress:0,duration:heavy?2.39+min(.47,v*.016):.73,
    fallTime:carry?clamp(.355-v*.004,.186,.317):clamp(.52-v*.006,.29,.49),
    vx:nx*speed,vz:nz*speed,vy:heavy?min(4.72,1.6+v*.098):0,
    spin:side*(carry?-.86:heavy?1.56:.43),yaw:carry?c.yaw+side*.26:atan2(-nx,nz),car:carry?c:null,
    side,u,height,startHeight:height,release:.37+min(.16,v*.005)};
  p.vx=p.vz=p.speed=p.vy=0;
  // Crowd pace is the actor's normal cruising speed, not the hero's input.
  if(p.seed)p.y=ground(p.x,p.z);
  else p.pace=0;
  p.airborne=p.crouch=false;p.perch=null;p.gait=p.lean=p.bank=p.low=0;
  p.moving=p.crossing=false;p.dodge=p.flee=0;
  if(c.kind)c.speed*=heavy?.937:.976;
}
function updateReaction(p,dt,physics){
  const r=p.reaction,c=r.car;
  r.t+=dt;
  // Hips fold onto a moving bonnet faster than a fall to ground level.
  // Retiming only the descent leaves the plant and rise unhurried.
  r.progress=clamp(r.action==='stumble'?r.t/r.duration:r.t<r.fallTime?
    .24*r.t/r.fallTime:.24+.76*(r.t-r.fallTime)/(r.duration-r.fallTime));
  r.yaw+=r.spin*dt;
  r.spin*=Math.exp(-2.96*dt);
  p.yaw=smoothTurn(p.yaw,r.yaw,20,dt);
  if(c){
    const k=clamp(r.t/r.release),sn=sin(c.yaw),cs=cos(c.yaw);
    const side=mix(r.u,r.side*(chassis[c.kind].width+.59),ease01((k-.23)/.77));
    const front=2.56-.76*ease01(k*1.68);
    const x=c.x+front*sn+side*cs,z=c.z-front*cs+side*sn;
    if(hypot(x-p.x,z-p.z)<1.5&&physics.clear(x,z,.245,.15)){
      p.x=x;p.z=z;
      const folded=ease01((r.progress-.012)/.225);
      const hood=hoodHeight(c)+1.6*c.pitch-side*c.roll;
      r.height=max(0,mix(r.startHeight,hood,folded)+.037*sin(PI*k)-.189*ease01((k-.74)/.26));
    }else r.car=null;
    if(k>=1||!r.car){
      r.car=null;r.vy=-1.84;
      r.vx=sn*min(6,c.speed*.38)+cs*r.side*2.65;
      r.vz=-cs*min(6,c.speed*.38)+sn*r.side*2.65;
    }
  }else{
    const result=physics.translate(p,r.vx*dt,r.vz*dt,.284);
    r.vy-=14.6*dt;r.height+=r.vy*dt;
    if(r.height<=0){
      r.height=0;r.vy=r.vy< -3?-r.vy*.114:0;
    }
    const drag=Math.exp(-dt*(r.height>.02?1.29:5.96))*(result<.3?.23:1);
    r.vx*=drag;r.vz*=drag;
  }
  p.y=physics.elevation(p.x,p.z)+r.height;
  if(r.t>=r.duration){
    p.reaction=null;p.immune=.68;p.vy=0;p.y=physics.elevation(p.x,p.z);
    if(p.seed){p.flee=1.36;p.wait=0;p.avoid=0}
  }
}
