'use strict';

// A foot rig uses metres, metres per second and the same 90 Hz clock as cars.
// One complete gait cycle is two foot strikes, even while changing speed.
const roadSpeed=c=>hypot(c.speed,c.lateral||0);
const strideLength=(run,low=false)=>low?1.02:mix(1.52,3.12,run);
// One whole cycle includes both steps. Give the player a real jog
// between the walking contact pattern and the shorter sprint stance.
const runnerStride=(jog,run)=>mix(mix(1.52,2.101,jog),3.93,run);
function resetWalker(p){
  Object.assign(p,{vx:0,vz:0,vy:0,speed:0,pace:0,gait:0,jog:0,run:0,phase:0,plant:0,
    lean:0,bank:0,look:0,crouch:false,low:0,landTime:0,jumpBuffer:0,jumpTime:0,
    stance:null,gesture:null,grace:0,airborne:false,reaction:null,immune:0,perch:null,wading:false,dive:0,breath:1,tired:false,sinkRate:0,glide:0});
}

// Rounded pedestrian capsule against the actual heading of each vehicle.
// Use the nearest face, including at a corner, so brushing past the bumper
// doesn't cancel the part of a step that runs parallel to the vehicle.
function bodyContact(p,c,r=.312){
  const x=p.x-c.x,z=p.z-c.z;
  if(abs(x)>3.1||abs(z)>3.1)return null;
  const sn=sin(c.yaw),cs=cos(c.yaw),width=roadVehicles[c.kind].width,length=halfBody(c);
  const u=x*cs+z*sn,v=x*sn-z*cs;
  let a=u-clamp(u,-width,width),b=v-clamp(v,-length,length);
  const d=hypot(a,b);
  if(d>=r)return null;
  let depth=r-d;
  if(d>.00001){a/=d;b/=d}
  else if(width-abs(u)<length-abs(v)){a=Math.sign(u)||1;depth+=width-abs(u)}
  else{b=Math.sign(v)||1;depth+=length-abs(v)}
  const nx=a*cs+b*sn,nz=a*sn-b*cs;
  const turn=(c.yawRate||0)+(c.spinRate||0);
  const closing=a*((c.lateral||0)+turn*v)+b*(c.speed-turn*u);
  return {nx,nz,depth,u,v,closing,front:b>.64};
}

function hoodHeight(c){
  return c.kind==='bike'?.821:utilityBody(c.kind)?1.09:c.kind==='sport'?.72:c.kind==='classic'?.78:.88;
}
// A short, local change of course around a palm, lamp or bollard.
// No repulsion near walls, counters, other people or intentional jumps.
function sidestep(p,desired,physics){
  const sn=sin(desired),cs=cos(desired),look=clamp(1.34+p.speed*.32,1.54,4.34);
  let nearest=look,turn=0;
  for(const b of physics.near(p.x+sn*look*.51,p.z-cs*look*.51)){
    if(b.w>2.59||b.d>2.59||p.y>=b.h||p.y<b.low||!physics.active(b))continue;
    const dx=b.x-p.x,dz=b.z-p.z;
    const d=dx*sn-dz*cs-abs(sn)*b.w-abs(cs)*b.d;
    if(d<.02||d>=nearest)continue;
    const side=dx*cs+dz*sn,w=.436+abs(cs)*b.w+abs(sn)*b.d;
    if(abs(side)>=w||w-abs(side)>1.071)continue;
    const pull=side>0?-1:1;
    const angle=clamp(atan2(w-abs(side)+.108,d)*1.94,0,.647)*ease01((look-d)/1.83);
    const a=desired+angle*pull;
    if(physics.clear(p.x+sin(a)*min(1.47,d+.23),p.z-cos(a)*min(1.47,d+.23),.333,p.y)){
      turn=pull*angle;nearest=d;
    }
  }
  return desired+turn;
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
  let desired=view+atan2(steer,forward);
  if(active&&world.limits)desired=world.limits.walk(p,desired);
  if(active&&world.runner&&fast&&grounded&&!p.perch&&p.speed>1.42)
    desired=sidestep(p,desired,physics);
  const prevYaw=p.yaw,oldSpeed=p.speed,oldX=p.x,oldZ=p.z;
  const surface=roadSurface(p.x,p.z);
  const runner=!!world.runner&&!p.swim&&!p.crouch;
  const cap=p.swim?(p.dive>.52?(fast?4.573:2.504):fast?4.15:p.wading?2.39:1.88):p.crouch?1.45:
    runner?(fast?9.04:3.16):fast?6.74:2.54;
  const target=active?cap*clamp(total)*(surface==='sand'&&!p.swim?(runner?.89:.96):1):0;
  // A deliberate change of direction first plants the leading foot. Clamp
  // the change in the horizontal velocity vector, including when airborne.
  const dx=target*sin(desired)-p.vx,dz=-target*cos(desired)-p.vz;
  const reversing=dx*p.vx+dz*p.vz<0;
  // The first few ticks of takeoff still have the push of the rear foot.
  const travel=oldSpeed>.13?atan2(p.vx,-p.vz):p.yaw;
  const bend=active?nearAngle(travel,desired):0;
  // Plant to turn. A hairpin sheds forward speed first, while a shallow
  // course change can carry most of the runner's momentum through the arc.
  const plant=runner&&grounded&&oldSpeed>1.8?
    clamp((oldSpeed-1.8)/4.9)*(active?ease01((abs(bend)-.45)/1.95):1):0;
  const push=fast?mix(17.72,5.21,ease01((oldSpeed-2.7)/6.62)):14.32;
  const braking=active?mix(15.72,25.76,plant):23.8;
  const grip=runner?(surface==='sand'?.88:1-(world.wet||0)*.054):1;
  const effort=runner?(reversing?braking:push)*grip:reversing?23:fast?15.8:16.4;
  const accel=p.airborne&&p.jumpTime>.066?(active?4.8:.78):p.swim?7.8:
    effort*(p.landTime>.22?.64:1);
  const delta=min(1,accel*dt/max(.0001,hypot(dx,dz)));
  p.vx+=dx*delta;p.vz+=dz*delta;
  if(control.facing!=null){
    p.yaw=smoothTurn(p.yaw,control.facing,14.27,dt);
  }else if(active){
    const bearing=atan2(p.vx,-p.vz);
    const lead=clamp(nearAngle(bearing,desired),-.397,.397);
    const aim=p.airborne?bearing:runner&&oldSpeed>2.8?bearing+lead:desired;
    const limit=(p.airborne?3.2:p.swim?5.7:oldSpeed>4?7.9:runner?14.6:11.8)*dt;
    p.yaw+=clamp(nearAngle(p.yaw,aim)*(1-Math.exp(-(runner?21:17)*dt)),-limit,limit);
  }
  const x=p.x+p.vx*dt,z=p.z+p.vz*dt;
  // Stay on the current level at the high bridge. A swimmer passes
  // below the traffic. A person on the deck cannot walk through its rail.
  if(p.swim&&(abs(x+480)<76&&abs(z)<21.4||keyPassage(x,z)||keyPassage(p.x,p.z))){
    if(inWater(x,z,.33)){p.x=x;p.z=z}
  }else if(onSpan(p.x,p.z)&&!p.swim&&abs(p.x+480)<76.1){
    if(abs(z)<8.81||abs(z)<abs(p.z))physics.translate(p,p.vx*dt,p.vz*dt,.323);
    else physics.translate(p,p.vx*dt,0,.323);
  }else if(!land(x,z,.354)){
    if(inBay(x,z)&&physics.clear(x,z,.31,p.y,true)){p.x=x;p.z=z}
  }else physics.translate(p,p.vx*dt,p.vz*dt,.323);
  let y=physics.elevation(p.x,p.z),perch=null;
  const checkCar=c=>{
    const hit=bodyContact(p,c);
    if(!hit||p.y+1.63<c.y)return;
    // A jump from the front can land on a stationary bonnet, then step up
    // along the windshield. Walking off the edge starts a real fall.
    const height=hoodHeight(c),roof=vehicleRoof(c);
    const level=c.y+mix(height,roof,ease01((1.48-(c.kind==='van'?hit.v:abs(hit.v+.08)))/.86));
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
  if(underPier(p.x,p.z)){p.x=oldX;p.z=oldZ}
  // Side contact takes out only the normal component, so a swimmer can
  // keep making progress along a hull while holding a diagonal input.
  if(p.dive<1.83)for(const b of boats){
    if(abs(b.y-p.y)>3.31||!overlapsHull(b,p.x,p.z,.372))continue;
    if(overlapsHull(b,oldX,oldZ,.372))continue; // resolved in surfaceClearance
    const dx=p.x-oldX,dz=p.z-oldZ;
    const u=dx*sin(b.yaw)-dz*cos(b.yaw);
    const v=dx*cos(b.yaw)+dz*sin(b.yaw);
    const x=oldX+sin(b.yaw)*u,z=oldZ-cos(b.yaw)*u;
    if(!overlapsHull(b,x,z,.372)){p.x=x;p.z=z}
    else{
      p.x=oldX+cos(b.yaw)*v;p.z=oldZ+sin(b.yaw)*v;
      if(overlapsHull(b,p.x,p.z,.372)){p.x=oldX;p.z=oldZ}
    }
  }
  const moved=hypot(p.x-oldX,p.z-oldZ);
  if(abs(p.x-oldX)<.00001)p.vx=0;
  if(abs(p.z-oldZ)<.00001)p.vz=0;
  p.speed=min(moved/dt,runner?9.08:7);
  p.look=approach(p.look,active?clamp(nearAngle(p.yaw,desired),-.68,.68):0,14,dt);
  p.plant=approach(p.plant||0,plant,plant>.1?23:12,dt);
  const lateral=runner?nearAngle(travel,atan2(p.vx,-p.vz)):p.yaw-prevYaw;
  p.bank=approach(p.bank,clamp(lateral/dt*p.speed*.016,-.271,.271),10.8,dt);
  p.lean=approach(p.lean,clamp((p.speed-oldSpeed)/dt*.011,-.168,.176),11.4,dt);
  p.run=approach(p.run,runner?ease01((p.speed-3.27)/4.13):clamp((p.speed-2.18)/3.94),16,dt);
  p.jog=approach(p.jog||0,runner?ease01((p.speed-1.6)/1.34):0,21,dt);
  p.gait=approach(p.gait,clamp(p.speed/(p.crouch?1.1:1.65)),19,dt);
  p.pace=p.speed<.05?0:p.speed>3.89?2:1;
  const stride=runner?runnerStride(p.jog,p.run):strideLength(p.run,p.crouch);
  if(!p.airborne)p.phase=(p.phase+moved*(p.swim?2.86:TAU/stride))%TAU;
  if(world.waterLevel?.(p,dt))return;
  const water=!land(p.x,p.z)||underSpan(p);
  if(water&&!p.swim){notify('Swim to a boat or dive by a flag');sound.step?.('swim',true)}
  p.swim=water;
  if(water){
    const key=p.z>431&&p.x> -328&&p.x< -141;
    const sand=key?keyShore(p.x,p.z):Infinity;
    const depth=key?ease01(sand/4.792):abs(p.z)<419&&abs(p.z+76)>7.1?clamp((p.x-49)/2.967):1;
    const steps=bayStairs(p.x,p.z),drop=-407-p.x;
    p.wading=(key||p.x>49)&&depth<.787||steps&&drop<1.827&&p.dive<.38;
    const level=diveMotion(p,dt,world,handbrake,fast);
    p.y=key?mix(.036,level,depth):p.x>49?mix(-.06,level,depth):level;
    if(steps&&p.dive<.421)p.y=mix(-.72*drop,level,ease01((drop-1.48)/.96));
    p.vy=0;p.airborne=false;p.perch=null;p.jumpBuffer=p.grace=0;
    return;
  }
  p.wading=false;p.dive=p.sinkRate=p.glide=0;p.tired=false;p.breath=1;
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

// Light hits leave the feet in control. Larger impulses transfer the
// actor's current pose, direction and velocity to the articulated solver.
function beginFall(p,c,hit){
  const doll=newFall(p,hit,c);
  p.reaction={action:'impact',t:0,progress:0,car:doll.support,doll,
    duration:c?2.42+min(.52,hit.closing*.017):2.26};
  pauseWalker(p);
}
function pauseWalker(p){
  p.vx=p.vz=p.speed=p.vy=0;
  if(p.seed)p.y=ground(p.x,p.z);
  else p.pace=0;
  p.airborne=p.crouch=false;p.perch=null;p.gait=p.lean=p.bank=p.low=p.run=0;
  p.moving=p.crossing=false;p.dodge=p.flee=0;
}
function strikeWalker(p,c,hit){
  const {closing:v,nx,nz}=hit;
  if(v>5.4)beginFall(p,c,hit);
  else{
    p.reaction={action:'stumble',t:0,progress:0,duration:.73,vx:nx*v*.83,vz:nz*v*.83,
      yaw:atan2(-nx,nz),height:p.seed?0:max(0,p.y-ground(p.x,p.z)),vy:0};
    pauseWalker(p);
  }
  if(c.kind)c.speed*=v>5.4?.937:.976;
}
function updateReaction(p,dt,physics,cars=[],sound){
  const r=p.reaction;
  r.t+=dt;
  if(r.doll){
    if(!stepFall(p,dt,physics,cars,sound))return;
  }else{
    r.progress=clamp(r.t/r.duration);
    p.yaw=smoothTurn(p.yaw,r.yaw,20,dt);
    const moved=physics.translate(p,r.vx*dt,r.vz*dt,.284);
    r.vy-=14.6*dt;r.height=max(0,r.height+r.vy*dt);
    const drag=Math.exp(-dt*(r.height>.02?1.29:5.96))*(moved<.3?.23:1);
    r.vx*=drag;r.vz*=drag;
    p.y=physics.elevation(p.x,p.z)+r.height;
    if(r.t<r.duration)return;
  }
  p.reaction=null;p.immune=.68;p.vy=0;p.y=physics.elevation(p.x,p.z);
  if(p.seed){p.flee=p.defending?0:1.36;p.wait=0;p.avoid=0}
}
