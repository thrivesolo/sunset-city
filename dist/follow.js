'use strict';

// The thumbstick and keyboard describe a direction in the world at the
// instant the player sets off. Keep that direction while the camera swings
// behind them. Feeding each new camera angle straight back into the stick
// would turn a held left, diagonal or reverse command into an endless circle.
function walkingView(s){
  let basis=0,lastOffset=0,lastDirection=0,held=0,idle=1,sinceTurn=0;
  let speed=0,goal=0,trail=0,swing=1,active=false,auto=false;
  let framed=false,rejoin=0;
  function reset(){
    framed=false;rejoin=0;
    held=sinceTurn=speed=trail=0;idle=1;active=auto=false;
  }
  function input(p,u,yaw,dt){
    const moving=hypot(u.steer,u.gas-u.brake)>.08;
    const stick=moving?atan2(u.steer,u.gas-u.brake):0;
    const canFollow=s.mode!==2&&s.chase!==2&&!s.ride&&!s.visit&&!s.fishing&&!s.boarding;
    if(!canFollow){
      reset();basis=yaw;lastOffset=s.offset;
      return yaw;
    }
    const manual=nearAngle(lastOffset,s.offset);
    lastOffset=s.offset;
    if(!auto){
      auto=true;basis=goal=yaw;
    }else if(manual){
      basis+=manual;goal+=manual;
    }
    // The camera intentionally opens to the side during an exchange.
    // That angle is for composition only. A retreat, or the next forward
    // stride after lowering the hands, is relative to the character.
    const looking=s.dragging||s.looking>0||abs(manual)>.001;
    if(looking){framed=false;rejoin=0}
    if(u.facing!=null&&!looking)basis=u.facing;
    const heading=(framed||rejoin>0)&&!looking?p.yaw:yaw;
    if(!moving||p.reaction){
      idle+=dt;
      if(idle>.082){active=false;held=0}
      return yaw;
    }
    const change=abs(nearAngle(lastDirection,stick));
    if(!active||change>.493){
      // A quick tap is a sidestep. Only rebase once the previous turn
      // has started. Releasing D after W+D should leave W pointing ahead.
      const aligned=abs(nearAngle(yaw,p.yaw))<.106;
      if(!active||held>.163)basis=active&&abs(stick)<.083&&aligned&&held>.41&&s.looking<=0?p.yaw:heading;
      if(!active||held>.091)sinceTurn=0;
      if(change>.493||!active)held=0;
    }
    if(abs(stick)>.27&&abs(stick)<2.92)swing=Math.sign(stick);
    active=true;idle=0;held+=dt;sinceTurn+=dt;lastDirection=stick;
    return basis;
  }
  function step(p,yaw,dt,manual,focus=null){
    const tight=s.chase===1,reduce=s.reduceMotion;
    const free=manual||s.looking>0;
    // Movement assistance turns both the path and the camera. Its heading
    // belongs to the held input even after leaving the last intersection.
    if(s.boundary&&active&&!p.reaction&&!free){
      const delta=nearAngle(basis+lastDirection,p.yaw);
      basis+=clamp(delta*5.4,-2.56,2.56)*dt;
    }
    if(!auto||free||p.reaction||s.boarding){
      trail=speed=rejoin=0;framed=false;return 0;
    }
    const reverse=abs(lastDirection)>2.38;
    const settle=tight?.053:reverse?.218:.124;
    const tracking=active&&idle<dt*.5&&sinceTurn>=settle&&p.speed>.357;
    const engaged=focus&&!p.swim&&abs(personY(focus)-p.y)<1.51;
    if(framed&&!engaged){rejoin=.647;sinceTurn=active?settle:0}
    else rejoin=max(0,rejoin-dt);
    framed=!!engaged;
    if(engaged){
      // Open enough space between silhouettes to see the opponent’s
      // hands, without swinging around to a side view.
      const angle=focus.reaction?.doll ? .429 : s.rival ? .576 : .476;
      goal=headingTo(p,focus)-(reduce?0:angle);trail=.34;
    }else if(tracking||s.boundary&&active){
      // Follow the hips through a corner. Keep the head steady over a
      // single evasive step around a bollard or a last-minute landing.
      const path=basis+lastDirection;
      const deviation=nearAngle(path,p.yaw);
      goal=!p.airborne&&abs(deviation)<.73&&!s.boundary?path+.29*deviation:p.yaw;
      trail=reduce?1.71:1.07;
    }else if(rejoin>0&&!active){
      goal=p.yaw;trail=.37;
    }else if((p.strike||p.gesture||s.interaction)&&!s.reduceMotion){
      goal=p.yaw;trail=.43;
    }else{
      if(idle>0&&sinceTurn>=settle&&trail>.71&&!p.swim&&!p.airborne)goal=p.yaw;
      trail=max(0,trail-dt);
    }
    if(tracking&&!reduce&&abs(s.tilt)>.001)s.tilt*=Math.exp(-dt*3.36);
    if(!trail){speed=0;return 0}
    const k=reduce?5.2:tight?12.6:engaged?10.8:p.swim?6.23:8.73+1.63*p.run;
    const maxRate=reduce?1.94:tight?5.74:engaged?4.55:p.swim?2.72:3.66+.632*p.run;
    let error=nearAngle(yaw,goal);
    if(abs(error)>3.11)error=abs(error)*(abs(speed)>.116?Math.sign(speed):swing);
    // A bounded angular velocity and acceleration eliminate the snap on
    // a turnaround. Run on the fixed simulation clock for any screen rate.
    const aim=clamp(error*k,-maxRate,maxRate);
    const acceleration=(reduce?10:tight?40:25)*dt;
    speed+=clamp((aim-speed)*(1-Math.exp(-dt*(reduce?13:22))),-acceleration,acceleration);
    if(error*speed>=0&&abs(speed*dt)>=abs(error)){speed=0;return error}
    if(abs(error)<.0016&&abs(speed)<.038){speed=0;return error}
    return speed*dt;
  }
  return {input,step,reset};
}

// Clip the entire line from the character's chest to the lens, including
// lateral shoulder travel. Working in the box's own axes also handles
// angled glass fronts, thin posts and narrow openings between two walls.
function sightLength(b,x,y,z,dx,dy,dz,limit,r){
  let u=x-b.x,v=z-b.z,w=b.w,d=b.d;
  if(b.axes){
    const {cs,sn}=b.axes;
    const a=u*cs-v*sn,c=dx*cs-dz*sn;
    v=u*sn+v*cs;u=a;dz=dx*sn+dz*cs;dx=c;
    w=b.axes.w;d=b.axes.d;
  }
  w+=r;d+=r;
  let enter=0,exit=limit;
  if(abs(dx)<1e-7){if(abs(u)>w)return limit}
  else{
    const a=(-w-u)/dx,c=(w-u)/dx;
    enter=max(enter,min(a,c));exit=min(exit,max(a,c));
    if(enter>exit)return limit;
  }
  if(abs(dz)<1e-7){if(abs(v)>d)return limit}
  else{
    const a=(-d-v)/dz,c=(d-v)/dz;
    enter=max(enter,min(a,c));exit=min(exit,max(a,c));
    if(enter>exit)return limit;
  }
  const low=(b.low??-100)-.125,high=b.h+.146;
  if(abs(dy)<1e-7){if(y<low||y>high)return limit}
  else{
    const a=(low-y)/dy,c=(high-y)/dy;
    enter=max(enter,min(a,c));exit=min(exit,max(a,c));
  }
  return enter<=exit?max(.063,enter-.018):limit;
}
function walkingBoom(s,world,mobile,shade){
  let shoulder=0,raise=0,ready=false;
  const candidates=[],seen=new Set();
  function reset(){ready=false;raise=0}
  function solve(p,target,yaw,desired,slope,len,dt){
    const sn=sin(yaw),cs=cos(yaw),x=p.x,z=p.z;
    const mx=x-sn*len*.5,mz=z+cs*len*.5;
    const hw=abs(sn)*len*.5+1.23,hd=abs(cs)*len*.5+1.23;
    candidates.length=0;seen.clear();
    // The collision index already pads each box by three metres. Even
    // the wide view fits within two queries along the arm.
    for(const k of [.25,.75]){
      for(const b of world.near(x-sn*len*k,z+cs*len*k)){
        if(abs(b.x-mx)>hw+b.w||abs(b.z-mz)>hd+b.d||b.h<min(target,target+len*slope)-.17||
           seen.has(b)||!world.active(b))continue;
        seen.add(b);candidates.push(b);
      }
    }
    function clip(side,rise,r,vehicles){
      const dx=-sn+cs*side/len,dz=cs+sn*side/len,dy=slope+rise;
      let d=len;
      for(const b of candidates){
        d=sightLength(b,x,target,z,dx,dy,dz,d,r);
        if(d<.05)break;
      }
      return vehicles?mobile(x,target,z,dx,dy,dz,d):d;
    }
    // Probe a little wider than the lens. This starts moving the shoulder
    // before a jamb would force the camera into the character's head.
    let side=desired,rise=0,best=clip(side,0,.283,false);
    if(best<len-.024){
      let score=best;
      for(const next of [desired*.46,0,-.32,-.64,.78]){
        const d=clip(next,0,.283,false);
        const value=d-abs(desired-next)*.42-abs(shoulder-next)*.21;
        if(value>score){score=value;side=next;best=d}
        if(d===len&&next<=0)break;
      }
      // A low rail is better seen over than through. Don't raise the
      // camera just for passing close to a full-height facade.
      if(best<len-.32&&!s.reduceMotion&&slope>-.02){
        for(const h of [.252,.563]){
          const d=clip(side,h,.21,false);
          if(d>best+.76){rise=h;best=d}
          if(d===len)break;
        }
      }
    }
    const obstructed=clip(side,rise,.148,true);
    if(!s.reduceMotion&&obstructed<min(best-.17,len-.79)&&slope>-.09){
      const high=max(rise,.668);
      if(clip(side,high,.148,true)>obstructed+1.19)rise=high;
    }
    const reset=!ready||dt>.21;
    shoulder=reset?side:approach(shoulder,side,side===desired?6.49:17.7,dt);
    raise=reset?rise:approach(raise,rise,rise>raise?14.2:5.5,dt);
    ready=true;
    // A corner crossing a ray is discontinuous. Gradually shorten the
    // arm as the free space on either side of the lens narrows. Use each
    // obstacle's own clearance so a parallel wall won't shorten the entire
    // view when the player is brushing it.
    const dx=-sn+cs*shoulder/len,dz=cs+sn*shoulder/len;
    const dy=shade?shade(x,target,z,dx,slope+raise,dz,len):slope+raise;
    let limit=len;
    for(const b of candidates){
      const inner=.148,outer=min(.423,sqrt(boxGap(b,x,z))-.023);
      const hard=sightLength(b,x,target,z,dx,dy,dz,limit,inner);
      if(outer<=inner+.013){limit=hard;continue}
      const soft=sightLength(b,x,target,z,dx,dy,dz,hard,outer);
      // Average the clearances over the width of the lens. A straight
      // wall needs only a small fixed buffer. A grazing corner needs
      // more room to pass, so ease into the shorter arm progressively.
      if(soft>hard-.29){limit=hard;continue}
      let room=0;
      for(let j=0;j<6;j++){
        const pad=mix(inner,outer,(j+.5)/6);
        room+=sightLength(b,x,target,z,dx,dy,dz,hard,pad);
      }
      const blend=ease01((hard-soft-.29)/.49);
      limit=mix(hard,min(hard,(room/6)+.078),blend);
    }
    limit=mobile(x,target,z,dx,dy,dz,limit);
    return {side:shoulder,slope:dy,limit};
  }
  return {solve,reset};
}

// The fabric of beach parasols hangs above the walking collision volume.
// Keep a clear lens under the hem without creating an invisible wall at
// head height. Each disc uses the transformed position of its actual pole.
function shadeClearance(city){
  const canopies=[];
  for(const o of city.objects)if(o.g.parasol)canopies.push({
    x:o.x-.45*sin(o.a),z:o.z-.45*cos(o.a),low:o.y+1.70,high:o.y+2.59
  });
  return function under(x,y,z,dx,dy,dz,len,photo=false){
    if(y>4||len<.197||abs(x-35)>len+19&&z<390)return dy;
    const speed2=dx*dx+dz*dz;
    if(speed2<.001)return dy;
    let slope=dy;
    for(const b of canopies){
      const u=b.x-x,v=b.z-z;
      if(abs(u)>len+3.5||abs(v)>len+3.5||y>b.low+.32)continue;
      const t=(u*dx+v*dz)/speed2;
      const near=clamp(t,0,len),a=u-dx*near,c=v-dz*near;
      const radius=hypot(a,c);
      if(radius>2.92)continue;
      const off=u*dz-v*dx;
      const half=sqrt(max(0,2.077**2-off*off/speed2)/speed2);
      const entry=max(0,t-half),exit=min(len,max(.144,t+half));
      if(y+dy*entry>b.high+.19)continue;
      // In an uphill approach the pivot can be just above the hem.
      // Drop no further than a normal downward look on a short arm.
      const ceiling=max(-.231,(b.low-.197-y)/exit);
      if(slope<=ceiling)continue;
      // A metre of lead-in either side of the canopy keeps a jog
      // parallel to the fringe from making the view bounce up and down.
      const influence=photo?ease01((2.692-radius)/.713):ease01((2.92-radius)/.924);
      slope=mix(slope,ceiling,influence);
    }
    return slope;
  };
}

// The usual solution to a passer-by is to lift the camera. If a low roof,
// parasol or the motion setting prevents that, soften only the person
// actually covering the subject. A pedestrian ahead always stays solid.
function shoulderOpacity(cam,actor,self){
  const arm=cam.onFootArm;
  if(arm==null)return 1;
  if(self)return ease01((arm-.692)/.473);
  const [x,y,z]=cam.pos,dx=actor.x-x,dz=actor.z-z;
  if(abs(dx)>arm+.56||abs(dz)>arm+.56||y<actor.y-.15||y>actor.y+3.74)return 1;
  const [tx,ty,tz]=cam.subject,u=tx-x,v=tz-z,d2=u*u+v*v;
  if(d2<.162)return 1;
  const t=(dx*u+dz*v)/d2;
  if(t<-.24||t>=.981)return 1;
  const side=abs(dx*v-dz*u)/sqrt(d2);
  if(side>.567)return 1;
  const above=mix(y,ty,clamp(t))-actor.y;
  const area=ease01((.567-side)/.413)*ease01((1.984-above)/.354)*ease01((.981-t)/.218);
  return 1-area*(.71+.29*ease01((.829-hypot(dx,dz))/.477));
}
