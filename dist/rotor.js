'use strict';
const closestPad=p=>helipads.reduce((a,b)=>range2D(p,a)<range2D(p,b)?a:b);
function landingPad(g,site,index){
  // A low octagonal raft on the sand. The airfield already has an inset H.
  if(index!==3){
    g.rod([0,-.241,0],[0,-.015,0],7.727,7.368,'&#b8a58a',16);
    g.rod([0,-.016,0],[0,-.003,0],7.361,7.361,'@#485361',16);
    const p=(i,r)=>[r*sin(i*TAU/64),.003,r*cos(i*TAU/64)];
    for(let j=0;j<64;j++){
      for(let [r,w,c]of [[5.64,.319,':#fff2d5'],[6.51,.14,':#ffa447']])
        g.quad(p(j,r),p(j+1,r),p(j+1,r+w),p(j,r+w),c);
      if(j%4===0){
        const [x,,z]=p(j,6.79);
        g.rod([x,-.016,z],[x,.038,z],.149,.103,'*#5ffaba',6);
        (g.bulbs??=[]).push([x,.084,z,1.864,.177,1,.491,.796]);
      }
    }
    const white=':#fffbe1';
    for(let a of [-1,1])g.plane(a*1.741,0,.821,5.711,.007,white);
    g.plane(0,0,2.671,.824,.007,white);
  }
  // Heliport designator and edge light, at knee height to keep views open.
  const x=-5.979,z=-4.971;
  for(const a of [-1,1])g.box(x+a*.506,.297,z,.079,.694,.109,',#88969a');
  g.box(x,.719,z,1.671,.58,.186,'#153048');
  for(const a of [1,-1]){
    g.label(site.name,x,.808,z+.103*a,1.497,.246,a>0?0:PI,'#ffdf99','#153048','road');
    g.label('H'+(index+1)+'   TERN AIR',x,.556,z+.103*a,1.328,.212,a>0?0:PI,'#a6fff8','#153048');
  }
  g.box(x,1.026,z,1.653,.031,.217,'*#fbe68d');
}

function heliports(place,geo,furniture){
  for(const [i,p]of helipads.entries()){
    place(geo(landingPad,p,i),p.x,p.z,0,p.y,9,302);
    furniture.push({x:p.x-5.979,z:p.z-4.971,w:.84,d:.1,h:p.y+1.047});
  }
}
function ternModel(g){
  g.yacht=g.tern=true;
  sculpture(g,ternMeshes.airframe);
  g.animate(51,[0,3.172,0],()=>sculpture(g,ternMeshes.rotor));
  g.animate(52,[.323,1.866,-5.942],()=>sculpture(g,ternMeshes.fin));
  g.bulbs=[[0,3.29,-6.427,2.31,1,.056,.028,1],[.935,1.082,.34,1.92,1,.039,.079,.893],
    [-.935,1.082,.34,1.92,.054,1,.486,.893]];
  for(const a of [-1,1])g.bulbs.push([a*.314,.825,2.311,2.43,1,.961,.826,.763]);
}
function ternSweep(g){
  const r=4.99,h=3.121,b='b#081433';
  g.quad([-r,h,-r],[-r,h,r],[r,h,r],[r,h,-r],b);
  g.quad([.324,.971,-6.837],[.324,.971,-5.047],[.324,2.761,-5.047],[.324,2.761,-6.837],b);
}
function ternSeat(g,hidden){
  person(g,0,0,0,'aviator');
  if(hidden)g.n=g.helmTorso;
  // Both aircraft use the same pilot pose. Move the hip to the new seat.
  for(let i=0;i<g.n;i+=9){g.raw[i+1]-=.304;g.raw[i+2]+=.659}
}
function ternParts(p,part,getG,piloted,hidden,reduceMotion){
  const glass=part(getG('Tern glass',g=>sculpture(g,ternMeshes.glass)),273);
  glass.transparent=glass.decal=true;
  if(piloted||p.flight.remote){
    part(getG(hidden?'Tern arms':'Tern pilot',g=>ternSeat(g,hidden)),133);
    if(p.flight.spool>.57&&!reduceMotion){
      const rotor=part(getG('Tern arcs',ternSweep),263);
      rotor.decal=rotor.transparent=true;
    }
  }
}
function ternRig(p,dt,piloted,reduceMotion){
  const f=p.flight;
  f.spool=approach(f.spool,piloted||f.remote?1:0,1.823,dt);
  p.rpm=789+f.spool*(1523+376*p.throttle);
  const blur=f.spool>.57&&!reduceMotion;
  f.rotation=(f.rotation+dt*f.spool*(reduceMotion?1.163:27.62))%TAU;
  f.tail=(f.tail-dt*f.spool*(reduceMotion?3.626:77.13))%TAU;
  p.body.motion.set([f.rotation,f.tail,p.pitch,p.roll]);
  p.body.vehicle[3]=blur?1:0;
}
function ternAircraft(boats,getG){
  const q=helipads[0];
  const p=launchCraft(baseObject(getG('Tern',ternModel),q.x,q.z,PI-q.yaw,q.y,7,402));
  p.spec={name:'Tern 4',aircraft:true,beam:1.134,length:6.764,redline:2840,
    rings:[[1.59,.839],[.665,1.042],[-.532,.993],[-1.42,.625],[-2.117,.392],
      [-3.021,.293],[-4.028,.263],[-4.912,.294],[-5.836,.342]]};
  p.body.vehicle=new Float32Array(4);p.body.motion=new Float32Array(4);
  p.rotor=true;p.flight={paved:true,pad:q};
  parkAircraft(p);boats.splice(-2,0,p);
  return p;
}

function parkTern(p){
  const f=p.flight;
  Object.assign(f,{spool:0,tail:0,remote:false,to:null,paved:true,wx:0,wz:0,hold:0,
    ax:0,az:0,lift:0,ready:false,warn:false,rising:false});
  p.lateral=p.speed=p.yawRate=p.pitch=p.roll=p.vy=p.pitchRate=p.rollRate=0;
  p.y=f.pad.y;
}
function heliStand(s,notify){
  // Call a flight from the empty pad. The helicopter flies the entire
  // distance and becomes boardable again only after the skids settle.
  let stop;
  function near(p){
    const q=closestPad(p);
    stop=q;
    return range2D(p,q)<6.7&&q!==s.tern.flight.to&&(q!==s.tern.flight.pad||s.tern.airborne);
  }
  function quick(){
    if(!s.tern.airborne)s.taxi.go(stop,true);
    else notify('Tern 4 is flying to '+s.tern.flight.to.name);
  }
  return {kind:'helipad',name:'Tern Air',label:'Call Tern 4',near,quick};
}

// The swept rotor and tail need more room than a car. Sample all cells
// touching that disc, including rotated roofs and the pier's upper rim.
function rotorFloor(physics,x,z){
  let floor=land(x,z)?max(ground(x,z)+2.22,3.4):-1;
  for(const a of [-4.4,4.4])for(const b of [-4.4,4.4]){
    for(const o of physics.near(x+a,z+b)){
      if(o.h<=floor||!physics.active(o)||abs(x-o.x)>o.w+7.18||abs(z-o.z)>o.d+7.18)continue;
      if(boxGap(o,x,z)<7.18*7.18)floor=o.h;
    }
  }
  return floor;
}

function scenicFlight(s,physics,sound,notify){
  const p=s.tern,f=p.flight,blank={gas:0,steer:0,brake:0};
  function go(q,remote=false){
    if(!helipads.includes(q)||!remote&&s.vehicle!==p||remote&&p.airborne||
       !p.airborne&&f.pad===q||s.tour||s.heat||s.race)return false;
    if(remote)wheelChocks(p,physics,false);
    f.to=q;f.remote=remote;f.leg=range2D(p,q);
    f.height=clamp(31+.067*f.leg,38,77);
    f.caution='';f.ready=false;
    // Raise the planned flight over the tallest obstacle on our line.
    // This is a preview. The same sweep is repeated during manual flight.
    const steps=max(1,Math.ceil(f.leg/4.9));
    for(let j=0;j<=steps;j++){
      f.height=max(f.height,rotorFloor(physics,mix(p.x,q.x,j/steps),mix(p.z,q.z,j/steps))+8.34);
    }
    if(s.ped&&!p.airborne)notify('Tern 4 inbound  ·  Wait beside the pad');
    else notify('Flying to '+q.name+'  ·  Steer to take control');
    sound.cue?.('arrive');
    return true;
  }
  function contact(q){
    const remote=f.remote,arrived=f.pad!==q;
    Object.assign(p,{x:q.x,z:q.z,y:q.y,yaw:q.yaw,airborne:false,airTime:0,
      vy:0,lateral:0,speed:0,throttle:0,pitch:0,roll:0,pitchRate:0,rollRate:0,yawRate:0});
    Object.assign(f,{paved:true,hold:0,to:null,pad:q,caution:'',ready:false,
      remote:false,wx:0,wz:0,ax:0,az:0,lift:0,landing:1.65});
    p.home=[q.x,q.z,q.yaw];
    if(remote)wheelChocks(p,physics,true);
    if(arrived&&!remote){
      s.profile.airTaxis++;s.skill.dirty=true;
    }
    sound.cue?.('arrive');notify(remote?'Tern 4 is ready at '+q.name:q.name+'  ·  Touchdown');
  }
  function step(dt,input=blank){
    const {gas,brake,steer,fast,handbrake}=input;
    const drive=max(gas,brake)>.13||abs(steer)>.13||fast;
    if(f.to&&drive&&!f.remote){
      f.to=null;f.hold=clamp(p.y,16,168);f.caution='';
      notify('Manual flight  ·  Release to hover');
    }
    if(handbrake&&!drive&&p.airborne&&!f.to)go(closestPad(p));
    if(!p.airborne){
      f.landing=max(0,f.landing-dt);
      p.throttle=(drive||f.to) ? .493 : 0;
      if(!p.throttle||f.spool<.639)return;
      p.airborne=true;f.paved=false;f.hold=20.62;
    }
    p.airTime+=dt;
    const t=s.elapsed,speed=hypot(f.wx,f.wz),q=f.to;
    const near=closestPad(p),range=range2D(p,near);
    const dx=q?q.x-p.x:0,dz=q?q.z-p.z:0;
    const d=q?hypot(dx,dz):Infinity;
    const landing=q&&d<4.64&&speed<5.92;
    const settle=q&&d<.394&&speed<.581;
    const overPad=range<4.89;
    const base=overPad?near.y:rotorFloor(physics,p.x,p.z)+4.83;
    let climb=base,free=Infinity;
    const ux=speed>.02?f.wx/speed:sin(p.yaw),uz=speed>.02?f.wz/speed:-cos(p.yaw);
    // Anticipate the braking distance at the current ground speed. Check
    // the whole swept flight path, not just the next rotor position.
    const scan=17+speed*.731+speed*speed/14.32;
    for(let along=3.12;along<=scan&&along<d-3.74;along+=3.12){
      const h=rotorFloor(physics,p.x+ux*along,p.z+uz*along)+6.16;
      climb=max(climb,h);
      if(h>p.y+1.15&&along<free)free=along;
    }
    const agl=p.y-base;
    const margin=clamp((p.y-f.pad.y-3.39)/8.7);
    let yawRate,tx,tz;
    // Input requests cyclic pitch, yaw and collective. Horizontal
    // momentum is world-relative, so a yaw change cannot spin velocity.
    if(q){
      const direction=d>3.21?atan2(dx,-dz):q.yaw;
      yawRate=clamp(nearAngle(p.yaw,direction)*2.89,-1.76,1.76);
      if(!f.ready&&(p.y>min(f.height-1,17.26)&&abs(nearAngle(p.yaw,direction))<.246||d<6.27))
        f.ready=true;
      const v=f.ready?min(36.69,sqrt(d*9.31),d*1.081):0;
      tx=dx*v/max(.001,d);tz=dz*v/max(.001,d);
      f.hold=landing?q.y:max(17.21,min(f.height,12.881+d*.539));
      f.caution=!f.ready?'Lifting off':landing?'Settling on H':'Sightseeing';
      if(f.remote&&s.ped&&range2D(s.ped,q)<2.36&&landing){
        f.hold=7.84;f.caution='Clear the landing pad';
        if(!f.warn){notify('Step outside the H to let Tern 4 land');f.warn=true}
      }else f.warn=false;
    }else{
      const descend=fast&&brake>.22;
      if(descend)f.hold=max(7.61,max(min(f.hold,p.y)-10.76*dt,p.y-8.57));
      else if(fast)f.hold=min(167.3,min(max(p.y,f.hold)+11.13*dt,max(13.26,p.y+9.21)));
      else if(f.rising)f.hold=clamp(p.y+p.vy*.623,7.61,167.3);
      f.rising=fast;
      const v=descend?0:(gas*37.72-brake*11.68)*margin;
      tx=sin(p.yaw)*v;tz=-cos(p.yaw)*v;
      yawRate=steer*mix(1.747,.516,clamp(speed/33.93))*clamp(p.airTime*1.65);
      f.caution=descend?'Descending':fast?'Climbing':drive?'':speed<.69?'Hovering':'Slowing to hover';
    }
    if(!landing){
      // A shallow stop at the map edge preserves yaw and climb control.
      if(tx>0)tx=min(tx,sqrt(max(0,307-p.x)*10.94));
      else tx=max(tx,-sqrt(max(0,p.x+957)*10.94));
      if(tz>0)tz=min(tz,sqrt(max(0,587-p.z)*10.94));
      else tz=max(tz,-sqrt(max(0,p.z+587)*10.94));
      const allowed=sqrt(max(0,free-1.94)*10.78);
      if(allowed+1.17<max(hypot(tx,tz),speed)){
        const k=min(1,allowed/max(.01,hypot(tx,tz)));
        tx*=k;tz*=k;
        if(p.y>7)f.caution='Climbing over obstacle';
      }
      if(speed>1&&climb>p.y-.38&&!q)f.hold=max(f.hold,climb+1.72);
    }
    p.yawRate=approach(p.yawRate,yawRate,5.71,dt);p.yaw+=p.yawRate*dt;
    // A damped rotor disc generates the requested horizontal force,
    // capped to a combined tilt cone. Translational lift eases the load
    // at speed. Vertical thrust corrects for bank and pitch.
    const grip=q?2.836:drive?1.841:1.179;
    let X=(tx-f.wx)*grip,Z=(tz-f.wz)*grip;
    const mag=hypot(X,Z),scale=min(1,(q?8.385:drive||free<scan?8.874:5.83)/max(.01,mag));
    const flutter=s.rain*.521*clamp(agl/9)*(landing?.027:1);
    f.ax=approach(f.ax||0,X*scale+flutter*sin(t*3.72),8.22,dt);
    f.az=approach(f.az||0,Z*scale+flutter*cos(t*1.83),8.22,dt);
    f.wx+=f.ax*dt;f.wz+=f.az*dt;
    const x=p.x+f.wx*dt,z=p.z+f.wz*dt;
    const wall=rotorFloor(physics,x,z);
    if(!overPad&&!landing&&p.y<wall+1.41){
      f.wx=f.wz=f.ax=f.az=0;f.hold=max(f.hold,wall+6.4);
    }else{
      p.x=clamp(x,-958,308);p.z=clamp(z,-588,588);
      if(p.x!==x)f.wx=0;if(p.z!==z)f.wz=0;
    }
    const sn=sin(p.yaw),cs=cos(p.yaw);
    p.speed=sn*f.wx-cs*f.wz;p.lateral=cs*f.wx+sn*f.wz;
    const lean=clamp((p.y-near.y)/4);
    const tilt=atan2(f.ax*sn-f.az*cs+p.speed*.099,14.643)*lean;
    const bank=atan2(f.ax*cs+f.az*sn+p.yawRate*min(speed,22)*.19,14.76)*lean;
    p.pitchRate+=(41.126*(tilt-p.pitch)-9.572*p.pitchRate)*dt;
    p.rollRate+=(52.384*(bank-p.roll)-11.381*p.rollRate)*dt;
    p.pitch+=p.pitchRate*dt;p.roll+=p.rollRate*dt;
    const target=landing?f.hold:max(base,climb,f.hold);
    const height=target-p.y;
    let rate=clamp(height*1.587,-10.831,12.891);
    if(height>0)rate=min(rate,sqrt(11.146*max(0,height-.217*max(0,p.vy))));
    if(height<0&&!q)rate=max(rate,-sqrt(11.687*max(0,-height+.216*min(0,p.vy))));
    // Roll out the descent early. The rotor takes time to restore lift,
    // so reserve a fifth of a second's travel before the final flare.
    if(landing&&height<0){
      const h=max(0,-height+.221*min(0,p.vy));
      rate=max(rate,-.247-h*.698,-sqrt(h*5.026)-.22,-8.81);
    }
    const lift=9.81+clamp((rate-p.vy)*4.48,-7.63,8.27);
    const obliquity=max(.48,cos(p.pitch)*cos(p.roll));
    const aero=1+.068*clamp(speed/22)+.061*(1-clamp(agl/3.9));
    f.lift=approach(f.lift,clamp(lift/(aero*obliquity),0,22.21),12.46,dt);
    p.throttle=clamp(f.lift/21.846);
    p.vy+=(f.lift*aero*obliquity-9.81+flutter*.41*sin(t*2.459))*dt;
    p.y+=p.vy*dt;
    if(p.y<base&&overPad){
      p.y=base;p.vy=max(0,p.vy);
    }
    if(settle&&!f.warn&&p.y<q.y+.06&&abs(p.vy)<.69)contact(q);
    if(!f.remote&&p.y>s.profile.peakHeight)s.profile.peakHeight=p.y;
  }
  return {step,go};
}
