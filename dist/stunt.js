'use strict';

// A right-wheel kicker, only placed during closed-road practice. Keep
// dimensions shared between the deck and its collision surface.
const stuntDeck={x:6.74,z:32.5,half:.641,run:5.4,rise:1.82};
function practiceDeck(g){
  const {half:w,run:l,rise:h}=stuntDeck;
  const pitch=(x,t,y=0)=>[x,h*t+y,-l*t],stripe='!#ffb53e';
  const dark='#1e2633',steel=',#839399';
  g.quad(pitch(-w,0),pitch(w,0),pitch(w,1),pitch(-w,1),'#3a424a');
  g.box(0,h*.5,-l,w*2,h,.08,dark);
  for(const side of [-1,1]){
    const x=side*w;
    g.tri([x,0,0],[x,0,-l],[x,h,-l],dark);
    g.rod(pitch(x,0),pitch(x,1),.04,.04,stripe,6);
    for(let i=0;i<9;i++){
      const t=i/9,o=side*(w+.012);
      g.rod([o,0,-l*t],pitch(o,t+1/9),.035,.035,steel,6);
      g.rod([o,0,-l*(t+1/9)],pitch(o,t+1/9),.031,.031,steel,6);
      g.quad(pitch(0,t+.088,.009),pitch(x*.78,t+.045,.009),
        pitch(x*.78,t+.002,.009),pitch(0,t+.045,.009),i%2?stripe:'-#e1e6ea');
    }
    for(let i=1;i<6;i++){
      const a=side*1.76-.84,z=3.12*i;
      g.box(a,.048,z,.394,.087,.394,dark);
      g.rod([a,.067,z],[a,.542,z],.148,.03,'#ff5b17',10);
      g.rod([a,.248,z],[a,.337,z],.109,.086,'!#fff0d1',10);
    }
  }
}
function rampContact(c,dt){
  if(c.tumble||c.overturned)return;
  const deck=stuntDeck,cfg=chassis[c.kind];
  const sn=sin(c.yaw),cs=cos(c.yaw),a=cfg.axle*.5,w=cfg.width-.14;
  let best=0,side=0,nose=0;
  for(const axle of [a,-a])for(const offset of [-w,w]){
    const x=c.x+sn*axle+cs*offset,z=c.z-cs*axle+sn*offset;
    const t=(deck.z-z)/deck.run;
    if(t<0||t>1||abs(x-deck.x)>deck.half+.105)continue;
    const height=t*deck.rise*clamp((deck.half+.105-abs(x-deck.x))/.156);
    if(height>best){best=height;side=Math.sign(offset);nose=axle}
  }
  if(best>0&&cs>.6&&c.speed>0){
    // The first wheel compresses before lifting the chassis. The same
    // wheel speed determines angular velocity and vertical launch speed.
    c.travel.fill(0);
    const up=c.speed*cs*deck.rise/deck.run;
    const angle=Math.asin(clamp(best/(2*w),0,.94));
    c.roll=side*angle;c.y=ground(c.x,c.z)+.5*best;c.pitch=clamp(nose*best*.064,-.13,.13);
    if(best>.67&&up>3.46){
      c.speed*=.94;
      // A one-sided launch turns part of the normal impulse into roll.
      startTumble(c,side*up*.704,up*.577);
    }else c.deck={roll:c.roll,y:c.y,pitch:c.pitch};
  }else if(c.deck){
    Object.assign(c,c.deck);c.deck=null;
    startTumble(c,0,0);
  }
}

// Put the slower vehicles farther back on the same closed street.
// Measure acceleration with the real drivetrain and current weather on a
// disposable straight. No extra engine power or automatic launch is needed.
function stuntRunUp(car,wet,assist){
  if(car.kind==='sport'&&!car.tune)return HOME.z;
  const probe={...car,z:300,x:HOME.x,yaw:0,damage:null};
  resetDynamics(probe);
  const context={collision:createCollisionWorld({bounds:[],ramps:[]}),impact(){},wet,assist};
  const input={gas:1,steer:0,brake:0,handbrake:false};
  for(let i=0;i<800&&probe.speed<24.8;i++){
    driveVehicle(probe,input,1/90,context);drivetrain(probe,1/90);
  }
  return clamp(stuntDeck.z-.6+300-probe.z,HOME.z,142);
}
function logPractice(practice,c,dt){
  const run=practice.run;
  if(run.done)return;
  if(!run.at){
    if(c.tumble){
      run.at={x:c.x,z:c.z};
      run.speed=abs(c.speed)/.94;
    }else{
      run.meters=max(0,c.z-stuntDeck.z);
      if(c.z<stuntDeck.z-stuntDeck.run-3)run.done='Missed ramp';
      return;
    }
  }
  run.air+=dt;
  run.meters=range2D(run.at,c);
  run.height=max(run.height,c.y-ground(c.x,c.z));
  run.degrees=max(run.degrees,abs(c.roll)*180/PI);
  if(c.tumble)return;
  run.done=c.overturned?'On the roof':run.degrees>=338?'Full roll':'Back on tyres';
  if(!c.overturned&&run.degrees>=338)run.degrees=360*max(1,round(run.degrees/360));
}
