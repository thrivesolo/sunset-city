'use strict';
// The Kite is a single-track vehicle. Input requests a lean and the rider
// steers through it. Tangential acceleration and cornering draw from the
// same rubber / road contact, split by the load carried at each axle.
function rideCycle(c,input,dt,wet,world){
  const cfg=roadSpec(c),v=c.speed,speed=abs(v),dir=Math.sign(v);
  const sn=sin(c.yaw),cs=cos(c.yaw),radius=cfg.axle*.5;
  const patch=c.patch??=[{},{},{},{}];
  let maxForce=0,drive=0;
  const front=clamp(.498-(c.ax||0)*cfg.cg/(9.81*cfg.axle)-c.wheelie*.62,.03,.94);
  for(let i=0;i<2;i++){
    const sign=i?-1:1,x=c.x+sn*radius*sign,z=c.z-cs*radius*sign;
    const tyre=patch[2*i];
    tyre.surface=roadSurface(x,z);tyre.wet=world.wetAt?.(x,z)??wet;
    tyre.load=(i?1-front:front)*(c.normal||1);
    tyre.grip=tyre.load*roadGrip(cfg,tyre.surface,tyre.wet);
    maxForce+=tyre.grip;
    if(i)drive=tyre.grip;
  }
  const leanRequest=input.gas>.36&&input.handbrake;
  const rearBrake=input.handbrake&&!leanRequest;
  const throttle=input.gas,brake=input.brake;
  if(brake<.05||throttle>.05)c.reverseDelay=0;
  else if(v<.14)c.reverseDelay+=dt;
  const backing=brake>0&&c.reverseDelay>.43&&v<.14&&!rearBrake;
  const braking=backing?0:throttle>0&&v<-.08?throttle:brake;
  c.braking=rearBrake||braking>.025;
  c.throttle=approach(c.throttle||0,braking>.05||rearBrake?0:throttle,throttle>.03?10.7:23,dt);
  const hand=rearBrake?min(4.9,drive):0;
  const maxBrake=min(cfg.braking,maxForce*.982);
  c.brakePressure=approach(c.brakePressure||0,braking*cfg.braking,24,dt);
  const pressure=min(maxBrake,hand+c.brakePressure);
  c.absPulse=approach(c.absPulse||0,c.brakePressure>maxBrake&&speed>3?.97:0,26,dt);
  const traction=drive*(c.shiftTime>0?.63:1),ratio=clamp(speed/cfg.top);
  const driveForce=c.throttle*cfg.thrust*(1-.842*ratio**1.56);
  const drag=.16+.00136*speed*speed+compounds[c.surface].drag+(!throttle?.93+speed*.027:0);
  const pull=backing?-2.86*brake:min(driveForce,traction);
  const gravity=9.81*((c.gradeZ||0)*cs-(c.grade||0)*sn)*clamp(speed*.93);
  const spin=clamp((driveForce-traction)/8);
  c.wheelspin=approach(c.wheelspin||0,spin,12,dt);
  // A short counter-steer initiates the bank. Neutral steering asks the
  // rider to return upright. At walking speeds the bars steer directly.
  const fast=ease01((speed-2)/6),lift=ease01(c.wheelie/.32);
  const intent=c.steer*(.749+.251*abs(c.steer));
  const lock=intent*cfg.lock;
  const lateralBudget=sqrt(max(0,maxForce**2-(pressure-pull)**2*.827));
  const latMax=min(10.62,1.085*maxForce),kinematic=v*Math.tan(lock)/cfg.axle;
  const desired=clamp(kinematic*v,-latMax*abs(intent),latMax*abs(intent))*(1-.77*lift);
  const hold=clamp(1-abs(intent)*.242*fast,.63,1);
  const torque=driveForce>0?min(pull,hold*maxForce):pull;
  const turnLimit=min(maxForce,sqrt(max(0,maxForce**2-torque**2*.78)));
  const lean=-atan2(desired,9.81)*fast;
  const response=mix(13.3,8.78,clamp(speed/33));
  c.leanRate=(c.leanRate+dt*response*response*(lean-c.lean))/(1+1.61*response*dt);
  c.lean=clamp(c.lean+dt*c.leanRate,-.904,.904);
  const ask=mix(kinematic*v,-9.81*Math.tan(c.lean),fast);
  const available=max(.08,min(turnLimit,lateralBudget)*(rearBrake?.74:1));
  const lat=clamp(ask,-available,available);
  const steerAtSpeed=lat/max(1.2,speed)*(dir||1);
  const shift=ease01((speed-2.8)/2.1);
  const yaw=clamp(mix(kinematic,steerAtSpeed,shift),-1.574,1.574);
  c.yawRate=approach(c.yawRate,yaw,17,dt);
  const direct=Math.atan(cfg.axle*c.yawRate/(speed<.2?1:v));
  c.rack=clamp(mix(lock,direct,shift)+fast*c.leanRate*.019,-cfg.lock,cfg.lock);
  // Apply the centripetal impulse in the old frame. driveVehicle rotates
  // both velocity components into the new frame after this contact step.
  const stabilise=(rearBrake?3.23:8.88)*(world.assist===undefined?1:.64+.36*world.assist);
  const correction=clamp(-c.lateral*stabilise,-available,available);
  const centripetal=clamp(c.yawRate*v+correction,-available,available);
  c.lateral+=centripetal*dt;
  c.lateral*=Math.exp(-dt*(speed<2?16:.513));
  c.spinRate*=Math.exp(-dt*(rearBrake?2.63:5.24));
  const usable=rearBrake?0:torque;
  const acceleration=usable+gravity;
  let next=v+dt*acceleration;
  next=Math.sign(next)*max(0,abs(next)-dt*(drag+pressure));
  if(braking>.04&&v*next<0||backing&&v>0||speed<.046&&!backing&&!throttle)next=0;
  const cap=c.surface==='sand'?15.1:c.surface==='grass'?23.4:cfg.top;
  if(next>cap)next=max(cap,next-dt*18.7);
  c.speed=max(-1.85,next);
  c.ax=approach(c.ax||0,(c.speed-v)/dt,10,dt);
  c.ay=approach(c.ay||0,lat,13,dt);
  const slip=clamp((abs(ask)-available)/4);
  c.slip=approach(c.slip||0,clamp((rearBrake?.84:0)*clamp(speed/6)+slip*.52+spin*.17),15,dt);
  const wheels=c.wheelPhase??=new Float32Array(4);
  for(let i=0;i<2;i++){
    const tyre=patch[i*2];
    tyre.scrub=i?c.slip:slip*.39;
    tyre.angle=i?0:c.rack;
    const metres=i?(rearBrake?0:v*(1+spin*.109)):v*(1-.835*lift);
    wheels[i*2]=wheels[i*2+1]=(wheels[i*2]-dt*metres/(i?.326:.312))%TAU;
    patch[i*2+1]=tyre;
  }
  return lat;
}

function balanceCycle(c,slope,bank,dt,input,wasAirborne){
  const speed=abs(c.speed);
  c.setDown=approach(c.setDown??1,c.airborne?0:1-ease01((speed-.21)/2.51),9.3,dt);
  if(c.airborne){
    const kick=input.gas*.31-input.brake*.64;
    c.pitchRate=clamp((c.pitchRate+(kick-.241)*dt)*Math.exp(-.41*dt),-1.2,1.15);
    c.pitch=clamp(c.pitch+dt*c.pitchRate,-.51,.91);
    c.roll=approach(c.roll,c.lean,.91,dt);
    return;
  }
  const lifting=input.handbrake&&input.gas>.36&&input.brake<.06&&c.speed>2.48;
  const goal=lifting?(.213+.483*input.gas)*ease01((speed-2.48)/6.6)*(1-ease01((speed-34)/14)):0;
  const omega=lifting?6.2:8.6;
  c.liftRate=(c.liftRate+dt*omega*omega*(goal-c.wheelie))/(1+1.43*omega*dt);
  c.wheelie=clamp(c.wheelie+c.liftRate*dt,0,.825);
  if(!c.wheelie&&c.liftRate<0)c.liftRate=0;
  c.wheelRun=c.wheelie>.189?(c.wheelRun||0)+max(0,c.speed)*dt:0;
  const cfg=roadSpec(c),spring=16*(cfg.spring/bikeSpec.spring);
  const target=clamp(slope,-.33,.33)+c.wheelie+cfg.lean*clamp(c.ax*.0043,-.067,.031);
  if(wasAirborne)c.pitchRate=clamp(c.pitchRate,-1.1,.92);
  c.pitchRate=clamp((c.pitchRate+dt*spring*spring*(target-c.pitch))/(1+1.61*spring*dt),-3.46,2.9);
  c.pitch=clamp(c.pitch+c.pitchRate*dt,-.47,1);
  c.roll=approach(c.roll,c.lean+clamp(bank,-.18,.18)*.42,22.7,dt);
  c.tuck=approach(c.tuck||0,clamp((speed-20)/24)+c.wheelie*.416,5.13,dt);
  if(c.support){
    const offset=.742*sin(c.pitch-c.wheelie);
    for(let i=0;i<4;i++)c.travel[i]=clamp(c.travel[i]+(i<2?-offset:offset),-.087,.087);
  }
  c.miles=(c.miles||0)+speed*dt/1609.344;
}

// Use the authored fork pivot and the two rolling radii, in metres.
const kitePaint='#ef5e19';
function bikeBody(g,paint){
  g.kite=true;
  const tint={'%#ef5e19':'%'+paint};
  sculpture(g,kiteModel.frame,tint);
  for(const [label,index,y,z] of [['front',40,.312,-.742],['rear',41,.326,.742],
                                 ['fork',42,.864,-.509],['panel',42,.864,-.509]])
    g.animate(index,[0,y,z],()=>sculpture(g,kiteModel[label],tint));
}

function bikeRider(g,hands=false){
  const hide='#152331',cloth='#117573',silk='#15958e',wool='#283447',belt='#232334';
  const creamStripe='#ffede0',gold='#ffbc58',zip=',#92a1a3',boot='#172131',sole='#d3cbbc',rubber='#0d141e';
  const rod=(a,b,r,t,col,n=9)=>g.rod(a,b,r,t,col,n);
  const pad=(a,x,y,z,paint,n=10)=>g.ball(...a,x,y,z,paint,n,6);
  const jacket=build=>g.animate(43,[0,.918,.178],build);
  if(!hands){
    for(let d of [-1,1]){
      // The left boot reaches the road when stationary. Preserve vertex
      // correspondence so the knee and ankle actually bend as it comes up.
      const start=g.n;
      function leg(down){
        const hip=[.114*d,.915,.163],knee=down?[d*.297,.51,.018]:[d*.252,.676,-.156];
        const ankle=down?[d*.339,.121,.101]:[d*.217,.427,.249];
        const foot=down?[d*.341,.077,.037]:[d*.219,.385,.169];
        rod(hip,knee,.119,.084,wool,12);
        pad(hip,.106,.109,.122,wool);pad(knee,.085,.086,.095,wool);
        rod(knee,ankle,.084,.052,wool,11);
        const mid=knee.map((x,i)=>mix(x,ankle[i],.67));
        rod(mid,ankle,.074,.064,boot);
        const [x,y,z]=knee;
        pad([x,y+.011,z-.057],.082,.079,.051,hide);
        for(let j=0;j<3;j++)g.box(x,y-.032+j*.027,z-.108,.096,.01,.008,'#304252');
        const [u,v,w]=foot;
        pad(ankle,.064,.079,.071,boot);
        pad(foot,.074,.06,.142,boot);
        pad([u,v-.038,w],.075,.024,.143,sole);
        pad([u,v+.008,w-.067],.074,.044,.079,'#364150');
        rod([u-.053,v+.043,w-.045],[u+.053,v+.043,w-.045],.008,.008,zip,6);
        g.box(u+d*.067,v+.033,w+.06,.015,.026,.07,gold);
      }
      if(d<0){
        leg(true);
        const lowered=g.raw.slice(start,g.n);
        g.n=start;
        g.animate(45,[0,0,0],()=>leg(false));
        const delta=new Float32Array((g.n-start)/3);
        for(let j=start,i=0;j<g.n;j+=9)for(let a=0;a<3;a++)delta[i++]=lowered[j-start+a]-g.raw[j+a];
        g.boot={start:start/9,delta};
      }else leg(false);
    }
    pad([0,.933,.148],.196,.112,.157,wool,14);
    jacket(()=>{
      const rows=[
        [.93,.161,.162,.118,wool],[.986,.139,.173,.128,belt],[1.013,.122,.172,.129,hide],
        [1.034,.112,.181,.132,cloth],[1.098,.081,.176,.126,cloth],[1.23,.011,.193,.135,cloth],
        [1.289,-.032,.209,.147,silk],[1.299,-.039,.215,.146,gold],[1.33,-.061,.239,.143,hide],
        [1.389,-.091,.236,.133,hide],[1.42,-.109,.161,.121,cloth],[1.443,-.119,.094,.096,hide]
      ];
      function vertex(r,j){
        const a=j*TAU/16;
        return [r[2]*cos(a),r[0]+r[3]*sin(a)*.41,r[1]+r[3]*sin(a)];
      }
      for(let i=1;i<rows.length;i++)for(let j=0;j<16;j++){
        const a=rows[i-1],b=rows[i];
        g.quad(vertex(a,j),vertex(a,j+1),vertex(b,j+1),vertex(b,j),a[4]);
      }
      rod([0,1.396,-.086],[0,1.49,-.135],.103,.079,rubber);
      for(let d of [-1,1]){
        rod([d*.143,1.378,.05],[0,1.347,.105],.01,.009,creamStripe);
        rod([d*.125,1.229,.102],[d*.126,1.086,.175],.004,.005,hide,6);
      }
      // Embroidered twin pennants, a continuation of the wing-shaped tank badge.
      const point=(x,y)=>[x,y,.208-(y-1.169)*.68-.32*abs(x)];
      for(let d of [-1,1]){
        g.quad(point(0,1.263),point(d*.106,1.209),point(d*.051,1.218),point(0,1.236),gold);
        g.tri(point(0,1.223),point(d*.047,1.203),point(0,1.13),creamStripe);
      }
    });
    g.animate(46,[0,1.592,-.194],()=>{
      g.pose(0,1.592,-.194);
      sculpture(g,kiteModel.helmet);g.pose();
    });
  }
  for(const d of [-1,1]){
    const shoulder=[.181*d,1.354,-.078],elbow=[.299*d,1.139,-.046],fist=[.346*d,1.051,-.364];
    g.animate(44,[0,.864,-.509],()=>{
      if(!hands){
        pad(shoulder,.102,.09,.105,hide);
        rod(shoulder,elbow,.092,.059,cloth,11);
        rod([d*.217,1.292,-.068],[d*.228,1.264,-.063],.091,.089,gold);
        pad(elbow,.068,.068,.079,hide);
      }
      rod(elbow,fist,.075,.041,hide,11);
      rod([d*.325,1.092,-.214],[d*.339,1.071,-.286],.061,.054,silk);
      rod([d*.331,1.079,-.264],[d*.334,1.076,-.275],.057,.056,gold);
      pad(fist,.063,.047,.057,rubber);
      for(let i=0;i<4;i++){
        const x=d*(.313+i*.023),z=-.386+i*.008;
        rod([x,1.066,z-.013],[x,1.015,z-.033],.012,.011,hide,6);
        pad([x,1.083,z],.011,.008,.018,zip,6);
      }
    });
  }
}

// The pin under the tyre stays on the asphalt when the chassis banks.
// Lifting rotates the frame around the rear contact, shortening the wheelbase.
function cycleAnchor(c,pitch,roll){
  const lift=c.wheelie||0;
  const lean=-.407*sin(roll);
  const height=.407*(cos(roll)-1)+.742*sin(lift)*cos(roll);
  const back=.742*(1-cos(lift))+.154*sin(lift);
  return {x:c.x+lean*cos(c.yaw)-back*sin(c.yaw),z:c.z+lean*sin(c.yaw)+back*cos(c.yaw),
    y:c.y+height-.154*(1-cos(lift))};
}
function cycleSeat(c){
  const a=cycleAnchor(c,c.pitch,c.roll);
  const tuck=c.tuck||0;
  let h=1.525-.48-tuck*.088,b=.144-.111*tuck;
  const y=h*cos(c.pitch)-b*sin(c.pitch),z=h*sin(c.pitch)+b*cos(c.pitch);
  const x=-y*sin(c.roll);
  return [a.x+x*cos(c.yaw)-z*sin(c.yaw),a.y+.48+y*cos(c.roll),a.z+x*sin(c.yaw)+z*cos(c.yaw)];
}

function drawCycle(c,active,helmet,out,getG,parked=false){
  const roll=c.tip?.angle??(parked?.089:c.roll),pitch=c.pitch||0;
  const {x,y,z}=cycleAnchor(c,pitch,roll);
  const motion=c.body.motion;
  motion.set([c.spin,c.rack||0,pitch,roll]);
  const vehicle=c.body.vehicle;
  vehicle.set([+c.braking,+active,c.tuck||0,c.setDown??1]);
  const part=g=>{
    const o=baseObject(g,x,z,-c.yaw,y,2.33,117);
    o.motion=motion;o.vehicle=vehicle;o.self=active;
    out.push(o);return o;
  };
  const main=part(c.body.g);
  main.car=c;main.finish=paintFinish(c.color);main.blink=c.blink;
  main.wheels=c.wheelPhase;
  if(active)part(helmet?getG('Kite hands',g=>bikeRider(g,true)):getG('Kite rider',bikeRider));
  if(active&&helmet)part(getG('Kite gauges',bikePanel));
  if(!active&&!c.tip)part(getG('Kite kickstand',g=>sculpture(g,kiteModel.stand)));
  const floor=ground(c.x,c.z);
  const shadow=baseObject(getG('Kite shadow',g=>g.plane(0,0,1.62,3.94,0,'_#090c12')),c.x,c.z,-c.yaw,floor+.038,2.4,80);
  const q=onParkway(c.x,c.z),gradient=q&&keyGrade(q);
  const dx=gradient?.x||(onSpan(c.x,c.z)?deckGrade(c.x+480):0),dz=gradient?.z||0;
  if(dx||dz)shadow.motion=new Float32Array([0,0,dx*sin(c.yaw)-dz*cos(c.yaw),dx*cos(c.yaw)+dz*sin(c.yaw)]);
  shadow.flat=shadow.decal=true;shadow.alpha=clamp(.94-(c.y-floor)*.27,.14,.94);
  out.push(shadow);
}

function bikePanel(g){
  // The instrument reads from the live display. Each little mirror sees its
  // own part of the rear camera, including moving traffic and the horizon.
  g.animate(42,[0,.864,-.509],()=>{
    const dash=colorInfo(')#223348');
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      const t=.5-v;
      g.vertex([.087*(2*u-1),1.036+.063*t,-.496-.059*t],dash,.003+u*.493,.006+.988*v);
    }
    const glass=colorInfo('(#456670');
    for(const side of [-1,1]){
      const uv=a=>[cos(a)*.069,sin(a)*.037];
      for(let j=0;j<18;j++){
        for(const [x,y] of [[0,0],uv(j*TAU/18),uv((j+1)*TAU/18)])
          g.vertex([side*.353+x,1.195+y,-.395],glass,.5+side*.215+x*2.01,.5-y*9.41);
      }
    }
  });
}

// A side swipe or wall strike separates the rider from the machine. Pass
// the pre-impact travel to the articulated fall, and let the bike coast down
// independently on the wet or dry pavement.
function separateRider(c){
  const {x,z,yaw}=c,sn=sin(yaw),cs=cos(yaw);
  const {nx,nz,dv}=c.bail;
  const side=Math.sign(nx*cs+nz*sn)||Math.sign(c.lean)||1;
  c.tip={side,angle:c.roll,omega:side*(1.61+clamp(dv/13)),hit:false};
  c.recovering=true;c.bail=null;c.braking=false;c.wheelie=0;c.wheelRun=0;
  c.pitchRate=0;c.slip=0;c.indicator=c.blink=0;
  const p={x,z,y:c.y+.13,yaw,swim:false};
  resetWalker(p);
  beginFall(p,c,{nx,nz,bikeRider:true,closing:dv,u:side*.6,front:false});
  const doll=p.reaction.doll;
  const pass=clamp(.7-dv*.009,.32,.63),speed=clamp(c.riderForward||0,-2,31);
  const along=pass*speed,across=side*(1.51+.073*min(18,dv));
  for(const [name,point] of Object.entries(doll.q)){
    const left=name.endsWith('L'),part=name.replace(/[LR]$/,'');
    const foot=part==='ankle'||part==='toe',knee=part==='knee';
    const forward=foot?-.116:knee?.294:part==='wrist'?.485:part==='head'?.276:.025;
    const out=(left?-1:1)*(knee||foot?.131:0);
    point[0]+=forward*sn+out*cs;
    point[1]+=foot?.405:knee?.211:0;
    point[2]+=out*sn-forward*cs;
    const weight=clamp((point[1]-p.y)/1.63);
    point.v[0]=along*sn+across*cs+nx*(1.32-weight);
    point.v[1]=1.36+1.88*weight;
    point.v[2]=-along*cs+across*sn+nz*(1.32-weight);
    point.old=point.slice();
  }
  c.speed=clamp(c.speed*.72,-12,17);c.lateral=clamp(c.lateral*.74,-11,11);
  return p;
}
function slideCycle(c,dt,physics,wet,sound){
  const t=c.tip,contact=1.213;
  const spin=c.spinRate;
  const angle=spin*dt,cosA=cos(angle),sinA=sin(angle);
  const v=c.speed*cosA+c.lateral*sinA,u=c.lateral*cosA-c.speed*sinA;
  const force=(wet?4.82:6.1)*(t.hit?1:.48);
  const friction=max(0,1-force*dt/max(.001,hypot(u,v)));
  c.speed=v*friction;c.lateral=u*friction;c.spinRate*=Math.exp(-dt*2.17);
  t.omega+=t.side*(9.81/.591)*dt*max(.34,sin(abs(t.angle)));
  t.angle+=dt*t.omega;
  if(t.side*t.angle>=contact){
    if(!t.hit)sound.impact?.(.29,'scrape');
    t.angle=t.side*contact;
    t.omega=abs(t.omega)<1.07?0:-t.omega*.194;
    t.hit=true;
  }
  c.pitch=approach(c.pitch,0,11.7,dt);c.roll=t.angle;
  if(physics.footprints(c.x,c.z,c.yaw+angle,.395,c.y,.707))c.yaw+=angle;
  const sn=sin(c.yaw),cs=cos(c.yaw);
  const dx=(c.speed*sn+c.lateral*cs)*dt,dz=(c.lateral*sn-c.speed*cs)*dt;
  if(physics.translate(c,dx,dz,.397,c.yaw,true)<1){
    c.speed*=.39;c.lateral*=.38;c.spinRate*=.83;
  }
  const level=physics.elevation(c.x,c.z);
  c.vy-=9.81*dt;c.y=max(level,c.y+c.vy*dt);
  if(c.y<=level+.015){c.vy=0;c.airborne=false}
  if(t.hit&&t.omega===0&&c.y===level&&roadSpeed(c)<.044&&abs(c.spinRate)<.13){
    c.recovering=false;c.speed=c.lateral=c.spinRate=0;
  }
}
