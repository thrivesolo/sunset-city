'use strict';
// The seaplane controller treats the floats as a small catamaran until
// enough air passes the wing. Local +Z points out of the windscreen.
const petrelSpec={
  aircraft:true,name:'Petrel 6',beam:1.56,length:3.59,probe:1.867,chine:1.178,
  rings:[[-2.272,1.318],[-1.233,1.54],[.024,1.579],[1.366,1.526],[2.156,1.337]],
  inertia:10.57,top:32.51,astern:4.84,thrust:6.65,rudder:.986,helm:4.671,turn:2.52,
  heave:5.876,float:-.461,plane:.114,reverse:8.871,redline:2840
};
const petrelStart={x:59.68,z:112,yaw:PI-.063};
function petrel(g,scheme={}){
  g.petrel=g.yacht=true;
  const part=k=>sculpture(g,petrelMeshes[k],{'%#fff3ce':'#eddab2','%#12696e':'%#0a5b66',...scheme});
  for(const k of ['cabin','tail','port','starboard','floats'])part(k);
  g.animate(24,[0,1.857,2.342],()=>part('prop'));
  g.animate(25,[0,2.822,-.731],()=>part('aileron'));
  g.animate(26,[0,2.681,-.782],()=>part('flap'));
  g.animate(27,[0,2.644,-4.861],()=>part('rudder'));
  g.animate(28,[0,2.081,-4.672],()=>part('elevator'));
  g.bulbs=[[6.31,3.05,.511,1.84,1,.149,.014,.99],[-6.31,3.05,.511,1.84,.044,1,.457,.99],
    [0,3.53,-4.729,1.69,1,.075,.024,.886]];
  for(const a of [-1,1])g.bulbs.push([a*2.9,2.768,1.296,1.91,1,.993,.81,.719]);
}
function flightDials(g){
  // The two seats get the same set of airspeed, altitude, rate of climb,
  // rpm, roll and pitch instruments. Local +Z points away from the pilot.
  for(const side of [-1,1])for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const x=side*(.197+.188*j),y=1.9-k*.184;
    const color=j===0?'*#ffb130':'*#fffcdd';
    g.animate(29+j+k*3,[x,y,.797],()=>{
      g.rod([x,y-.012,.796],[x,y+.065,.796],.0067,.0035,color,5);
      g.rod([x,y,.787],[x,y,.8],.011,.011,',#d8d4c7',8);
    });
    for(let i=0;i<=5;i++){
      const a=-2.177+i*.876;
      g.rod([x+.059*sin(a),y+.059*cos(a),.801],[x+.071*sin(a),y+.071*cos(a),.801],.0028,.0027,'*#b6dace',4);
    }
  }
}
function propSweep(g){
  const r=1.211,y=1.857,z=2.353;
  g.quad([-r,y-r,z],[r,y-r,z],[r,y+r,z],[-r,y+r,z],'b#16171b');
}
function floatplane(boats,getG){
  const {x,z,yaw}=petrelStart;
  const plane=launchCraft(baseObject(getG('petrel',petrel),x,z,PI-yaw,-.42,8,329));
  plane.body.vehicle=new Float32Array(4);
  plane.body.motion=new Float32Array(4);
  plane.flight={};
  parkAircraft(plane);
  boats.splice(-2,0,plane);
  return plane;
}
function parkAircraft(p){
  if(p.rotor)parkTern(p);
  p.airborne=false;p.airTime=p.runUp=p.prop=p.drift=p.pitchRate=p.rollRate=0;
  p.throttle=0;p.rpm=791;p.body.motion.fill(0);p.body.vehicle.fill(0);
  Object.assign(p.flight,{flaps:.483,rotation:0,trim:0,turn:0,bank:0,caution:'',impact:0,landing:0,climb:0,
    wingLoad:0,weather:0,timer:0,contact:0,stalled:false,gear:p.flight.paved?1:0,
    angular:0,spin:0,rolling:0,approach:false,runway:false,practice:false,brakeTime:0,steerAssist:0});
}
// Use the very same centre, axis order and signs as the mesh vertex shader.
function aircraftPoint(p,x,y,z){
  const a=p.pitch,b=p.roll,sn=sin(p.yaw),cs=cos(p.yaw);
  const h=(y-.48)*cos(a)-z*sin(a),f=(y-.48)*sin(a)+z*cos(a);
  const u=x*cos(b)-h*sin(b);
  return [p.x-cs*u+sn*f,p.y+.48+h*cos(b)+x*sin(b),p.z-sn*u-cs*f];
}
function aircraftSeat(p){
  const angle=-p.pitch,bank=p.roll;
  const pos=p.rotor?aircraftPoint(p,.341,2.082,.886):aircraftPoint(p,.288,2.386,.227);
  return {pos,pitch:Math.asin(clamp(sin(angle)*cos(bank),-1,1)),roll:bank,
    yaw:p.yaw+atan2(sin(angle)*sin(bank),cos(angle))};
}
function aircraftRig(p,dt,onPower,reduceMotion){
  const f=p.flight,m=p.body.motion;
  const open=f.paved||p.airborne&&(f.approach||f.gear>.471&&p.airTime<.92);
  f.gear=clamp(f.gear+dt*(open?.827:-.692));
  f.angular=f.paved?p.speed:approach(f.angular,0,1.48,dt);
  f.spin+=f.angular*dt;
  // A three-blade propeller has identical geometry every third turn.
  f.rotation=(f.rotation+dt*(onPower?8.7+21.81*p.throttle:0))%TAU;
  m[0]=f.rotation;m[1]=p.steer;m[2]=p.pitch;m[3]=p.roll;
  p.body.vehicle.set([f.flaps,f.trim,f.bank,onPower&&!reduceMotion?1:0]);
}
function airspace(p,physics,boats){
  // The most distant samples are warnings, never hard collisions. Wing
  // tips and the two pontoons are checked at their actual banked heights.
  function roof(x,z,r){
    let level=onStrip(x,z,-1.178)?-.174:land(x,z)?max(2.16,ground(x,z)+1.89):-1;
    for(const b of physics.near(x,z)){
      if(!physics.active(b)||abs(b.x-x)>b.w+r||abs(b.z-z)>b.d+r)continue;
      if(!b.axes||boxGap(b,x,z)<=r*r)level=max(level,b.h+(b.h>12?1.633:0));
    }
    if(abs(x+480)<71&&abs(z)<9.851)level=max(level,deckLift(x+480)+2.06);
    if(level<7)for(const b of boats){
      if(b!==p&&overlapsHull(b,x,z,r))level=max(level,b.body.g.kestrel?2.21:5.15);
    }
    return level;
  }
  const probes=[[0,1.58,2.488],[0,2.087,-4.215],[0,1.48,.1]];
  for(let side of [-1,1])probes.push([side*5.743,2.967,.551],[side*2.987,2.741,.416],
    [side*1.179,-.147,1.418],[side*1.179,-.145,-1.339]);
  function contact(){
    for(const a of probes){
      const [x,y,z]=aircraftPoint(p,...a);
      const h=roof(x,z,.721);
      if(h>=0&&h>y)return true;
    }
    return false;
  }
  function ahead(){
    const sn=sin(p.yaw),cs=cos(p.yaw);
    let height=-1;
    for(const d of [6,15,26,39,53,67,82]){
      const x=p.x+sn*d,z=p.z-cs*d;
      height=max(height,roof(x,z,2.66));
      if(d<53)height=max(height,roof(x+cs*4,z+sn*4,2),roof(x-cs*4,z-sn*4,2));
    }
    return height;
  }
  return {contact,ahead};
}
function flightDynamics(plane,physics,state,sound,notify,bump,reset){
  const p=plane,f=p.flight,sky=airspace(p,physics,state.boats);
  const profile=state.profile;
  function seaLevel(x=p.x,z=p.z){return -.42+swell(x,z,state.elapsed,state.rain)}
  function afloat(dt,input){
    const {rain,boats}=state;
    marineDrive(p,dt,input,boats,bump,rain);
    const groundRun=clamp((p.speed-11.74)/5);
    f.trim=approach(f.trim,.17*groundRun,3.6,dt);
    f.flaps=approach(f.flaps,.511+.261*groundRun,3.29,dt);
    f.bank=approach(f.bank,0,4.77,dt);
    f.caution='';f.climb=0;
    if(f.landing>0)f.landing=max(0,f.landing-dt);
    if(p.speed<16.94||input.gas<.41||input.handbrake||f.landing>.2)return;
    const trim=ease01((p.speed-14.5)/2.43);
    if(trim>.96&&p.speed>17.04+rain*.8){
      p.airborne=true;p.airTime=0;
      p.y=max(seaLevel(),p.y);p.vy=max(1.03,p.vy);
      p.pitch=-.182;p.roll*=.52;p.yawRate*=.68;p.rollRate=0;
      f.climb=2.46;f.turn=0;f.timer=0;
      sound.cue?.('arrive');notify('Airborne  ·  Release to level out');
    }
  }
  function recover(){
    if(f.impact)return;
    f.impact=1.16;p.speed=0;p.vy=0;
    f.caution='Airframe contact';bump(15.96,null,true);
    notify(f.homeStrip?'Hard contact  ·  Back to the runway':'Hard contact  ·  Returning to the floats');
  }
  function touchdown(energy,hard){
    if(hard){recover();return}
    f.paved=f.approach=f.practice=false;
    p.airborne=false;p.airTime=0;p.vy=max(0,energy*.186);
    p.y=seaLevel()+.068;p.yawRate*=.61;p.slam=clamp(energy*.188);p.roll*=.38;
    p.pitchRate=p.rollRate=f.turn=f.bank=f.timer=0;f.landing=1.61;
    p.speed*=1-.027*energy;p.prop*=.5;
    const gentle=energy<2.91;
    f.caution=gentle?'Smooth landing':'On the water';
    profile.landings++;state.skill.dirty=true;
    if(gentle)profile.softLandings++;
    sound.step?.('swim',true);
    notify(f.caution+'  ·  '+profile.landings+(profile.landings===1?' landing':' landings'));
  }
  // A level turn at full bank uses more than one g. Begin a return arc
  // before the remaining distance shrinks below the radius of that turn.
  function boundary(cmd,stopping,height){
    if(f.turn){
      const error=nearAngle(p.yaw,f.returnCourse);
      if(abs(error)>.583&&Math.sign(error)===f.turn)return f.turn;
      f.turn=0;
    }
    const v=p.speed;
    const border=clamp(.082*v*v+.627*v+14,stopping?109:78,146);
    // Keep the wings level if the current approach can finish and stop
    // inside the bay. Otherwise start a climbing turn while airspeed remains.
    if(stopping&&height<9&&p.vy<-.42){
      const clearance=min(310-p.x,p.x+960,590-abs(p.z));
      const run=v*(height/max(1.26,-p.vy*.646)+.086)+v*v/27.2+6.5;
      if(clearance>run)return cmd;
    }
    const axis=(x,a,b)=>x<a+border?1:x>b-border?-1:0;
    const x=axis(p.x,-960,310),z=axis(p.z,-590,590);
    if(!x&&!z)return cmd;
    const to=atan2(x,-z),error=nearAngle(p.yaw,to);
    if(abs(error)>1.47){
      f.turn=Math.sign(error);
      f.returnCourse=to;
      return f.turn;
    }
    return cmd;
  }
  function skyborne(dt,input){
    const {rain}=state;
    const {gas,brake,steer,handbrake:approachRun,fast}=input;
    const stop=approachRun||brake>.85;
    const wind=.31*sin(state.elapsed*.794)+.219*sin(state.elapsed*1.89+.147*p.z);
    const liftWind=rain*(.684*sin(state.elapsed*2.413)+.116*cos(.14*p.x));
    const final=runwayApproach(p,input);
    f.approach=!!final;
    const v=max(1,p.speed),h=final?p.y-azure.earth:p.y-seaLevel(),airSpeed=hypot(v,p.vy);
    f.timer-=dt;
    if(f.timer<=0){f.timer=.109;f.ahead=sky.ahead()}
    const shore=land(p.x,p.z)||!inWater(p.x,p.z,5.76);
    const obstructed=!final&&(shore||f.ahead>=0);
    const deck=obstructed?min(14,max(8.7,f.ahead+4.16)):0;
    const bankCmd=final?final.lateral:boundary(steer,stop,h),inward=!!f.turn;
    if(final)f.turn=0;
    const low=h<21&&obstructed;
    const landing=stop&&!obstructed&&!inward;
    const flare=landing?1-ease01((h-1.75)/13.8):0;
    const hold=approachRun&&obstructed;
    const sink=approachRun?min(7.58,.85+.281*max(h-1,.0)):brake*8.82;
    let target=final?final.target:approachRun?-sink:gas*9.671-sink;
    if(stop&&h<14)target=max(target,-1.46-.396*h);
    if(inward)target=max(target,clamp((16.38-h)*.92,0,9.43));
    if(hold)target=max(target,clamp((max(deck,f.ahead+11)-h)*.67,-7.7,10.4));
    if(low||p.airTime<1.38)target=max(target,clamp((deck-h)*1.71,-4.8,9.93),p.airTime<1.38?4.25:-8);
    target=clamp(target,-11.48,min(10.74,max(-9.1,(136-h)*.513)));
    f.climb=approach(f.climb,target,approachRun?2.47:2.88,dt);
    p.steer=approach(p.steer,bankCmd,5.62,dt);
    const authority=inward?clamp((h-.7)/9,.386,1):final?clamp(h/4,.43,1):clamp(h/8,.16,1);
    const aim=clamp(p.steer*(inward?1.124:.914)*authority+.054*rain*wind,-1.14,1.14);
    p.rollRate+=((aim-p.roll)*29.41-8.56*p.rollRate)*dt;
    p.roll=clamp(p.roll+p.rollRate*dt,-1.16,1.16);
    f.bank=clamp(-.417*(aim-p.roll)-.074*p.rollRate,-.436,.436);
    const path=atan2(p.vy-liftWind,v),bank=cos(p.roll);
    const flaps=clamp(.042+.741*(1-ease01((v-15.72)/8))+.197*flare);
    f.flaps=approach(f.flaps,flaps,2.684,dt);
    // q*S/m for a compact high-lift wing. The requested climb sets an
    // incidence target, then the forces, drag and stall set the actual path.
    const q=.0238*(1-.014*rain)*airSpeed*airSpeed;
    const liftDemand=clamp(9.81+(f.climb-p.vy)*2.07,1.78,17.71);
    const trim=(liftDemand/max(1,q*bank)-.391-.451*f.flaps)/4.86;
    const alphaTarget=clamp(trim,-.141,.268);
    const pitchAim=clamp(-(path+alphaTarget),-.58,.363);
    f.trim=clamp((p.pitch-pitchAim)*1.84,-.311,.311);
    p.pitchRate+=((pitchAim-p.pitch)*57.37-13.61*p.pitchRate)*dt;
    p.pitch=clamp(p.pitch+p.pitchRate*dt,-.633,.411);
    const alpha=clamp(-p.pitch-path,-.47,.521);
    const stall=ease01((abs(alpha)-.301)/.18);
    const coefficient=(.391+4.86*alpha+.451*f.flaps)*(1-.56*stall);
    const lift=clamp(q*coefficient,-13.76,25.47);
    f.wingLoad=lift/9.81;
    f.stalled=stall>.42||airSpeed<14.82;
    const desired=inward?23.88:landing?mix(20.23,16.32,flare):fast?34.19:25.3+3.27*gas;
    const drag=q*(.078+.064*coefficient*coefficient+.071*f.flaps+.113*stall);
    const force=clamp(drag+9.81*sin(path)+.986*(desired-airSpeed),0,8.796);
    p.throttle=approach(p.throttle,force/8.796,3.16,dt);
    const thrust=p.throttle*8.796;
    const speedBrake=clamp((airSpeed-desired)*.527,0,4.91);
    const up=lift*bank*cos(path)-thrust*sin(p.pitch)-9.81-drag*sin(path);
    const forward=thrust*cos(p.pitch)-lift*bank*sin(path)-drag*cos(path)-speedBrake;
    p.speed=clamp(v+dt*forward,9.2,40);
    p.vy=clamp(p.vy+dt*up,-18,15);
    p.y+=p.vy*dt;p.airTime+=dt;
    const yawRate=(lift*sin(p.roll)+.424*p.steer+wind*rain*.94)/max(13,v);
    p.yawRate=approach(p.yawRate,yawRate,7.68,dt);
    p.yaw+=p.yawRate*dt;
    p.lateral=approach(p.lateral,(.61+1.7*rain)*wind,1.29,dt);
    p.drift=atan2(p.lateral,p.speed);
    p.x+=(sin(p.yaw)*p.speed+cos(p.yaw)*p.lateral)*dt;
    p.z-=(cos(p.yaw)*p.speed-sin(p.yaw)*p.lateral)*dt;
    p.rpm=approach(p.rpm,1371+1457*p.throttle,6.13,dt);
    f.caution=inward?'Turning inland':f.stalled?'Stall · Climb':f.ahead>p.y-2&&f.ahead>6?'Pull up':
      hold?'Land on open water':low?'Coast clearance':landing?flare>.5?'Flare':'Approach':'';
    if(final)f.caution=final.flare?'Flare  ·  Hold to brake':f.gear<.98?'Extending wheels':'Runway 36  ·  Hold to land';
    else if(f.practice&&!f.impact&&p.z>272)f.caution='Hold landing control to line up';
    if(!inBay(p.x,p.z)||sky.contact()){recover();return}
    if(onStrip(p.x,p.z)&&p.y<=azure.earth-.492*p.pitch&&p.vy<0&&p.airTime>.33){
      landOnWheels(p,profile,state,notify,sound,recover);
      return;
    }
    if(p.y<=seaLevel()+.067&&p.vy<0&&p.airTime>.33){
      const energy=-p.vy+7.731*abs(p.roll);
      touchdown(energy,energy>8.18||!inWater(p.x,p.z,3.68)||p.pitch>.284);
    }
  }
  function step(dt,input){
    if(f.impact){
      f.impact-=dt;
      if(f.impact<=0)reset();
    }else if(p.airborne)skyborne(dt,input);
    else if(f.paved)pavedRoll(p,input,dt,state,sound,notify,recover);
    else afloat(dt,input);
    if(p.airborne)profile.peakHeight=max(profile.peakHeight,p.y+.42);
  }
  return {step};
}

function airRoute(player,target){
  const path=[player,target];
  const meters=range2D(player,target),turn='finish';
  const bearing=headingTo(player,target),angle=nearAngle(player.yaw,bearing);
  const cue=abs(angle)>1.931?'Turn back':abs(angle)>.238?(angle>0?'Bank right':'Bank left'):
    'Straight ahead';
  return {path,meters,distance:meters,street:cue,turn,angle};
}
