'use strict';
const vesselName=c=>c.spec?.name||carTitles[c.kind];
function kestrel(g,paint){
  g.yacht=g.kestrel=true;
  sculpture(g,fleetMeshes.kestrel,paint);
  g.animate(14,[0,0,-3.42],()=>sculpture(g,fleetMeshes.outboard,paint));
  g.animate(15,[0,-.395,-4.095],()=>sculpture(g,fleetMeshes.propeller));
  g.animate(16,[-.536,1.171,-.13],()=>sculpture(g,fleetMeshes.wheel));
  for(const [i,dial] of ['speed','rev','trim'].entries())
    g.animate(17+i,[-.756+i*.217,1.187,.104],()=>sculpture(g,fleetMeshes[dial]));
  g.bulbs=[[0,2.417,-2.393,1.31,1,.913,.734,.85]];
  for(let s of [-1,1]){
    g.bulbs.push([s*.791,1.254,2.682,1.11,s>0?1:.11,s>0?.097:.96,s>0?.031:.426,.82]);
    g.bulbs.push([s*.79,.197,-3.484,1.17,.13,.693,1,.672]);
    g.bulbs.push([s*.649,2.218,-2.472,1.03,1,.661,.219,.613]);
  }
}

// Samples along the keel. Each pair is a station and the horizontal radius at
// its waterline, in metres. Narrow bows can come alongside a larger vessel.
const craftSpecs={
  marlin:{name:'Marlin 42',beam:2.28,length:7.86,probe:4.51,chine:1.546,
    rings:[[-6.12,1.758],[-4.15,2.16],[-2,2.231],[0,2.28],[2.17,2.064],[3.83,1.761],[5.34,1.186],[6.49,.796],[7.197,.294]],
    inertia:18.6,top:27.5,astern:6.92,thrust:7.18,rudder:.987,helm:4.32,turn:2.36,heave:5.48,
    float:-.54,plane:.182,reverse:9.71,redline:4750},
  kestrel:{name:'Kestrel 25',beam:1.26,length:4.22,probe:2.219,chine:.912,
    rings:[[-3.774,.448],[-3.463,.701],[-2.643,1.17],[-1.291,1.243],[0,1.257],[1.289,1.107],[2.442,.809],[3.217,.405],[3.609,.243]],
    inertia:5.97,top:39.3,astern:8.46,thrust:9.41,rudder:1.343,helm:5.614,turn:3.47,heave:7.61,
    float:-.517,plane:.166,reverse:11.51,redline:6270}
};
function launchCraft(o){
  const spec=o.g.petrel?petrelSpec:o.g.kestrel?craftSpecs.kestrel:craftSpecs.marlin;
  return {
    kind:'boat',spec,x:o.x,z:o.z,y:o.y,yaw:PI-o.a,speed:0,lateral:0,steer:0,drift:0,
    prop:0,rpm:795,throttle:0,vy:0,yawRate:0,roll:0,pitch:0,rollRate:0,pitchRate:0,
    runUp:0,slam:0,airTime:0,body:o,home:[o.x,o.z,PI-o.a]
  };
}
function overlapsHull(b,x,z,r){
  if(b.flight&&b.airborne&&b.y>3.61)return false;
  const dx=x-b.x,dz=z-b.z;
  const reach=b.spec.length+r+.38;
  if(abs(dx)>reach||abs(dz)>reach)return false;
  const u=dx*sin(b.yaw)-dz*cos(b.yaw);
  const v=dx*cos(b.yaw)+dz*sin(b.yaw);
  // The swim platform has square outside corners behind the rounded hull.
  if(b.spec===craftSpecs.marlin&&u< -5.922&&u>=-7.988-r&&abs(v)<1.82+r)return true;
  return b.spec.rings.some(([f,w])=>(u-f)**2+v*v<(w+r)**2);
}
// Resolve the deepest contact first. A glancing touch keeps tangential
// momentum. An off-centre hit turns the nose away from the obstruction.
function hullContact(p,boats){
  // On wheels or in flight the pontoons have left the water. The
  // aircraft's ground contacts or wing probes resolve collisions instead.
  if(p.flight&&(p.airborne||p.flight.paved))return null;
  const sn=sin(p.yaw),cs=cos(p.yaw);
  let best=null;
  function hit(f,dx,dz,r,other){
    const d2=dx*dx+dz*dz;
    if(d2>=r*r)return;
    const d=sqrt(d2),depth=r-d;
    if(best&&depth<=best.depth)return;
    const nx=d>1e-6?dx/d:-Math.sign(f||1)*sn,nz=d>1e-6?dz/d:Math.sign(f||1)*cs;
    best={nx,nz,depth,f,other};
  }
  const limit=p.spec.length+.7;
  for(const [l,r,t,b] of waterBarriers){
    if(p.x<l-limit||p.x>r+limit||p.z<t-limit||p.z>b+limit)continue;
    for(const [f,w] of p.spec.rings){
      const x=p.x+f*sn,z=p.z-f*cs;
      hit(f,x-clamp(x,l,r),z-clamp(z,t,b),w);
    }
  }
  if(p.x< -960+limit||p.x>310-limit||abs(p.z)>590-limit){
    for(const [f,w] of p.spec.rings){
      const x=p.x+f*sn,z=p.z-f*cs;
      if(x< -960+w)hit(f,max(.001,x+960),0,w);
      if(x>310-w)hit(f,min(-.001,x-310),0,w);
      if(abs(z)>590-w)hit(f,0,-Math.sign(z)*max(.001,590-abs(z)),w);
    }
  }
  for(const o of boats){
    const dx=p.x-o.x,dz=p.z-o.z;
    if(o===p||o.flight&&(o.flight.paved||o.airborne&&o.y>3.61)||dx*dx+dz*dz>(limit+o.spec.length)**2)continue;
    const s=sin(o.yaw),c=cos(o.yaw);
    for(const [f,r] of p.spec.rings){
      const x=dx+sn*f,z=dz-cs*f;
      for(const [q,w] of o.spec.rings)hit(f,x-s*q,z+c*q,r+w,o);
    }
  }
  return best;
}
function marineDrive(p,dt,control,boats,impact,rain=0){
  const spec=p.spec,small=spec===craftSpecs.kestrel;
  const {gas,brake,steer,handbrake}=control;
  const drive=handbrake?0:gas-brake,v=p.speed,speed=abs(v);
  p.steer=approach(p.steer,steer,spec.helm,dt);
  p.prop=approach(p.prop,drive,drive*v<0?11:drive?6.8:4.75,dt);
  const thrust=p.prop>0?spec.thrust:spec.thrust*.735;
  const turnLoss=abs(p.yawRate)*clamp(speed/21)*.244;
  const maxSpeed=(v>=0?spec.top:spec.astern)*(1-rain*.059);
  const power=thrust*(1-turnLoss),reversing=drive*v<0&&speed>.29;
  const drag=(v>=0?spec.thrust:spec.thrust*.735)*(.264*speed/maxSpeed+.736*(v/maxSpeed)**2);
  const loading=1-clamp(p.airTime*7)*.896;
  let accel=reversing?drive*spec.reverse:p.prop*power*loading;
  // Extra resistance at displacement speed falls off once the bow clears.
  const hump=1.138*Math.exp(-(((speed-5.86)/3.265)**2));
  const resistance=(drag+hump+.191+(handbrake?12.86+speed*.053:0))*dt;
  let powered=v+accel*dt;
  powered=Math.sign(powered)*max(0,abs(powered)-resistance);
  if(reversing&&powered*v<0)powered=0;
  const speedFraction=clamp(speed/spec.top);
  const limit=spec.rudder*(1-.613*speedFraction);
  const authority=clamp(speed/4.81)*(.87+.13*abs(p.prop))+.13*abs(p.prop)*clamp(1-speed/6);
  const rudder=p.steer*limit*authority*Math.sign(v||p.prop);
  p.yawRate=approach(p.yawRate,rudder,spec.turn*(1+.67*speedFraction)*loading,dt);
  const angle=p.yawRate*dt,c=cos(angle),s=sin(angle);
  // Rotate the hull underneath its previous world velocity. Keel drag then
  // catches the stern. A short outward slide is strongest at planing speed.
  p.speed=powered*c+p.lateral*s;
  const side=clamp(p.lateral*c-powered*s,-8.43,8.43);
  p.lateral=side*Math.exp(-(small?3.92:3.21)*(1-.27*speedFraction)*dt*loading);
  p.yaw+=angle;
  const sn=sin(p.yaw),cs=cos(p.yaw);
  bayCurrent(p);
  p.x+=(sn*p.speed+cs*p.lateral)*dt;p.z+=(-cs*p.speed+sn*p.lateral)*dt;
  for(let i=0;i<4;i++){
    const hit=hullContact(p,boats);
    if(!hit)break;
    const {nx,nz,depth,f,other}=hit;
    const fore=nx*sn-nz*cs,sideways=nx*cs+nz*sn,lever=sideways*f;
    const closing=-p.speed*fore-p.lateral*sideways-p.yawRate*lever;
    p.x+=nx*(depth+.001);p.z+=nz*(depth+.001);
    if(closing<=0)continue;
    const impulse=closing*(1+(closing>2?.167:0))/(1+lever*lever/spec.inertia);
    p.speed+=fore*impulse;p.lateral+=sideways*impulse;
    p.yawRate=clamp(p.yawRate+lever*impulse/spec.inertia,-1.71,1.71);
    if(other){
      other.rollRate-=clamp(impulse*.04,-1,1)*(nx*cos(other.yaw)+nz*sin(other.yaw));
      other.vy-=min(.69,impulse*.047);
    }
    if(closing>2.89){
      impact(closing*.696,null,false,hit);p.slam=max(p.slam,clamp(closing/18));
      p.rollRate+=sideways*min(1.6,impulse*.099);
    }
  }
  p.throttle=abs(p.prop);
  p.drift=clamp(atan2(-p.lateral,abs(p.speed)+1.74),-.44,.44);
  p.runUp=approach(p.runUp,clamp((p.speed-v)/dt,-12,9),4.25,dt);
  const load=clamp(speedFraction*.743+.253*p.throttle+p.airTime*1.65);
  p.rpm=approach(p.rpm,795+(spec.redline-795)*load,8.53,dt);
}
// Sample four corners in world coordinates. Pitch and roll settle on their
// own time scales, so chop rolls the beam while longer swells lift the hull.
function buoyancy(b,time,rain,dt,active,sound,wave=null){
  const spec=b.spec,s=sin(b.yaw),c=cos(b.yaw),x=b.x,z=b.z;
  const f=spec.probe,r=spec.chine;
  const sea=(a,l)=>{
    const u=x+a*s+l*c,v=z-a*c+l*s;
    return swell(u,v,time,rain)+(wave?surfHeight(u,v,wave):0);
  };
  const fp=sea(f,-r),fs=sea(f,r),ap=sea(-f,-r),as=sea(-f,r);
  const water=(fp+fs+ap+as)*.25;
  const fac=spec.heave,small=spec===craftSpecs.kestrel;
  const plane=ease01((b.speed-3.18)/9.71),bank=b.yawRate*b.speed;
  const target=spec.float+water+spec.plane*plane;
  const pitch=(ap+as-fp-fs)/max(3,4*f)-plane*.053-clamp(b.runUp*.008,-.056,.077);
  const roll=(fp+ap-fs-as)/max(3,4*r)+clamp(bank*(small?.0165:.0112),-.361,.361);
  b.pitchRate+=((pitch-b.pitch)*fac*fac*1.67-1.71*fac*b.pitchRate)*dt;
  b.rollRate+=((roll-b.roll)*fac*fac*1.22-1.39*fac*b.rollRate)*dt;
  b.pitch=clamp(b.pitch+dt*b.pitchRate,-.329,.248);
  b.roll=clamp(b.roll+dt*b.rollRate,-.574,.574);
  const up=(target-b.y)*fac*fac*1.864-b.vy*fac*1.795;
  b.slam=max(0,b.slam-dt*1.897);
  if(up< -9.81&&active)b.airTime+=dt;
  else{
    if(b.airTime>.117&&b.vy< -1.31){
      b.slam=clamp(-b.vy*.24);
      if(active)sound.step?.('swim',true);
    }
    b.airTime=0;
  }
  b.vy+=clamp(up,-9.81,27.6)*dt;
  b.y+=b.vy*dt;
  if(b.y<target-.279){b.y=target-.279;b.vy=max(0,b.vy)}
  const m=b.body.motion??=new Float32Array(4);
  m[0]=clamp(roadSpeed(b)/spec.top);m[1]=b.steer*.564;m[2]=b.pitch;m[3]=b.roll;
  Object.assign(b.body,{x:b.x,z:b.z,a:PI-b.yaw,y:b.y});
}

// Four day boats share a coastwise lane. Advance by arc length so both ends
// of the loop have the same speed as the straights. The turn away from the
// beach leaves space for the jetty and the boats at anchor.
const coastTurn=58,coastLeg=694,coastArc=PI*coastTurn;
const coastLoop=2*(coastArc+coastLeg);
function cruisePose(d){
  const leg=d%(coastLeg+coastArc),side=d%coastLoop<coastLeg+coastArc?1:-1;
  const bend=leg>=coastLeg?(leg-coastLeg)/coastTurn:0;
  const x=187-side*coastTurn*cos(bend);
  const z=side*(min(leg,coastLeg)-coastLeg*.5+coastTurn*sin(bend));
  return {x,z,yaw:(side===1?PI:0)-bend,radius:leg>coastLeg?coastTurn:0};
}
function localShipping(boats,sound){
  const traffic=[];
  for(let i=0;i<4;i++){
    const small=i%2===1;
    const model=boats.filter(o=>!!o.body.g.kestrel===small)[i+1].body.g;
    const along=328+i*coastLoop/4,q=cruisePose(along);
    const body=baseObject(model,q.x,q.z,PI-q.yaw,-.42,small?5:9,318);
    const b=launchCraft(body);
    b.crew=2+i;b.along=along;b.speed=11.3;b.warned=0;
    traffic.push(b);
  }
  // Keep the two marked beach launches at the end of the public list.
  boats.splice(boats.length-2,0,...traffic);
  function step(dt,state,p){
    const swimmer=p.swim?p:null;
    for(const b of traffic){
      let target=11.9-state.rain*3.32+.69*sin(state.elapsed*.146+b.crew);
      const sn=sin(b.yaw),cs=cos(b.yaw);
      b.warned=max(0,b.warned-dt);
      function yieldTo(o,r){
        const dx=o.x-b.x,dz=o.z-b.z,along=dx*sn-dz*cs;
        if(along<0||along>64)return;
        const wing=abs(dx*cs+dz*sn);
        const space=along-b.spec.length-r-2.86;
        // Wider CPA for a swimmer or someone stopped to collect a survivor.
        const clearance=(o.swim?7.3:o===p?5.51:2.33)+b.spec.beam+r*.58;
        if(wing>clearance+.049*along)return;
        const safe=sqrt(2*3.42*max(0,space));
        if(safe>=target)return;
        target=safe;
        if(o===p&&b.warned<=0&&b.speed>1.86){
          b.warned=8.4;sound.hail?.((dx*cos(p.yaw)+dz*sin(p.yaw))/max(1,along));
        }
      }
      for(const o of boats)if(o!==b&&!o.airborne&&abs(o.x-b.x)<70&&abs(o.z-b.z)<70)yieldTo(o,o.spec.length);
      if(swimmer)yieldTo(swimmer,1);
      if(state.rescue?.stage==='locate')yieldTo(state.rescue.caller,1);
      const prior=b.along,v=b.speed;
      b.speed+=clamp(target-v,-4.13*dt,1.41*dt);
      b.along=(b.along+dt*(v+b.speed)*.5)%coastLoop;
      const q=cruisePose(b.along),previousYaw=b.yaw;
      b.x=q.x;b.z=q.z;b.yaw+=nearAngle(b.yaw,q.yaw);
      if(hullContact(b,boats)||swimmer&&overlapsHull(b,swimmer.x,swimmer.z,1.86)){
        b.along=prior;
        const prev=cruisePose(prior);
        b.x=prev.x;b.z=prev.z;b.yaw=previousYaw;b.speed=0;
      }
      b.yawRate=(b.yaw-previousYaw)/dt;
      b.steer=approach(b.steer,b.yawRate*1.26,4,dt);
      b.runUp=approach(b.runUp,clamp((b.speed-v)/dt,-5,2),4.53,dt);
    }
  }
  return {traffic,step};
}
// The boat rolls around its waterline, so the passengers need to be part
// of the same local coordinate system as their seats.
function passengerAboard(g,seed,small,seat=1){
  person(g,seed,0,0,'passenger',true);
  const x=small?.536:seat*1.062,y=small?.546:1.19,z=small?-.56:-6.041;
  for(let i=0;i<g.n;i+=9){
    const a=g.raw;
    a[i]=x-(a[i]-.401);a[i+1]+=y;a[i+2]=z-(a[i+2]-.226);
    if(a[i+7]>8){a[i+7]=20-a[i+7];a[i+8]-=6*Math.sign(a[i+8])}
  }
}
