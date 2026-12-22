'use strict';
// Masses in tonnes, lengths in metres. A light bin travels with a glancing
// nudge. A heavy pole needs much more energy at its mounting before it yields.
const fixtureSpec={
  bin:     {mass:.029,release:1.17,h:.95,r:.341,throw:.93},
  hydrant: {mass:.113,release:6.48,h:.86,r:.193,throw:.62},
  sign:    {mass:.037,release:3.31,h:3.17,r:.097,hinge:true},
  bench:   {mass:.136,release:5.16,h:1.06,r:.38,throw:.44},
  lantern: {mass:.157,release:8.77,h:4.221,r:.233,hinge:true},
  lamp:    {mass:.233,release:11.62,h:7.11,r:.183,hinge:true}
};

// Rebase around the centre of mass once at impact. Local +Z follows the
// blow. The same rigid transform carries the sign face, post and its trim.
function looseFixture(o,spec,angle,partner){
  const g=new Geometry(o.g.n/9+(partner?.g.n||0)/9);
  function append(source){
    const a=source.g.data,c=cos(source.a-angle),s=sin(source.a-angle);
    for(let i=0;i<a.length;i+=9){
      const mode=a[i+6],bright=mode===8||mode===1;
      const tint=bright?[.28,.294,.318,0]:[a[i+3],a[i+4],a[i+5],mode];
      g.vertex([a[i]*c+a[i+2]*s,a[i+1]-spec.h*.5+.48,a[i+2]*c-a[i]*s],tint,a[i+7],a[i+8]);
    }
  }
  append(o);if(partner)append(partner);
  return g;
}

// A pressure jet starts as a narrow column, entrains air and then breaks
// apart. Each drop keeps its launch speed and drift while in the air.
function sprayMesh(stream,pressure,time){
  const g=stream.g;g.n=0;
  const flow=sqrt(pressure),jet=flow*10.1;
  for(let i=0;i<8;i++){
    const q=i*2.3999,u=sin(q),v=cos(q);
    const speed=jet*(.84+.13*cos(i*12.28+time*4.86));
    let a,b;
    for(let j=0;j<=16;j++){
      const t=j*.042*flow*(1+.22*cos(33.3*i));
      if(t>time)break;
      const age=time-t,air=.47+.42*sin(i+t*17-age*12);
      const bend=.98*t*flow+.128*t*sin(age*23);
      const x=u*bend*air+t*t*.23+.054*t*sin(age*16+i);
      const z=v*bend*air+.058*t*cos(19*age+i*9);
      const y=.126+t*(speed-4.905*t);
      const r=(.054+.11*t+.074*air)*(1-j*.043)*flow;
      const c=[x-r*v,y,z+r*u],d=[x+r*v,y,z-r*u];
      if(j&&y>.108&&j<14+3*sin(time*8.8+i*16))g.quad(a,b,d,c,'u#bbe4ec');
      a=c;b=d;
    }
  }
  // Use fixed seeds instead of fresh random samples every render. The plume
  // can be replayed, photographed or paused without the drops crawling.
  const count=round(676*flow);
  for(let i=0;i<count;i++){
    const q=i*2.39996,u=sin(q),v=cos(q);
    const broken=i%7===0;
    const k=(.5+.5*cos(5.111*i)),angle=(broken?.46+.61*k:.022+k*k*.236);
    const speed=jet*(.83+.24*sin(i*23.74))* (broken?.67:1);
    const vy=speed*cos(angle),vx=speed*sin(angle);
    const life=2*vy/9.81;
    const t=(time+life*.61803399*i)%life;
    if(t>time)continue;
    const r=vx*t*(.87+.121*sin(i*61+time-t));
    const x=u*r+t*t*.32,z=v*r;
    const y=.115+t*(vy-4.905*t),fall=vy-9.81*t;
    const w=flow*(.007+.018*(.5+.5*sin(i*61.96)));
    const l=.004+w*.49;
    const dx=l*(vx*u+.64*t),dy=l*fall,dz=l*vx*v;
    const left=[x-w*v,y,z+w*u],right=[x+w*v,y,z-w*u];
    g.quad([x-dx,y-dy-w,z-dz],left,[x+dx,y+dy+w,z+dz],right,'u#dfefff');
  }
}

function streetLife(city,world,s,fx,sound,notify,impact){
  const active=new Map(),sprays=[],random=rng(27721);
  const pools=new Float32Array(8);
  const stub=new Geometry();
  stub.rod([0,0,0],[0,.048,0],.211,.211,',#4c555d',12);
  stub.rod([0,.051,0],[0,.143,0],.126,.118,'#91462d',12);
  stub.rod([0,.144,0],[0,.148,0],.103,.103,'#19242b',12);
  for(let i=0;i<6;i++)stub.box(.166*sin(i*TAU/6),.061,.166*cos(i*TAU/6),.054,.037,.056,',#8a8c84');
  const shadow=new Geometry();shadow.plane(0,0,1.7,1.4,0,'_#100e14');
  function breakFixture(c,hit){
    const {box,nx,nz,approach:v}=hit;
    const spec=fixtureSpec[box.fixture];
    if(!spec||active.has(box)||v<spec.release||c.y>box.h||active.size>=48)return false;
    const o=city.objects[box.index],cfg=roadVehicles[c.kind];
    const arm=(hit.x-c.x)*nz-(hit.z-c.z)*nx;
    const invI=3/(cfg.mass*(halfLength*halfLength+cfg.width*cfg.width));
    const response=1/cfg.mass+invI*arm*arm;
    // Include the energy needed to shear the mount. Solve the short normal
    // impulse at the actual point of contact instead of reversing the car.
    const transfer=v/(response+1/spec.mass);
    const shear=(v-sqrt(max(0,v*v-spec.release*spec.release)))/response;
    const impulse=min(.89*v/response,transfer+shear*.58);
    const dv=impulse/cfg.mass,sn=sin(c.yaw),cs=cos(c.yaw);
    c.speed+=dv*(nx*sn-nz*cs);c.lateral+=dv*(nx*cs+nz*sn);
    c.spinRate=clamp((c.spinRate||0)+impulse*arm*invI,-3.9,3.9);
    c.pitchRate=clamp(c.pitchRate-dv*.081,-1.48,1.48);
    const angle=atan2(-nx,-nz),power=min(18,transfer/spec.mass);
    const g=looseFixture(o,spec,angle,box.partner===undefined?null:city.objects[box.partner]);
    const body=baseObject(g,o.x,o.z,angle,o.y+spec.h*.5-.48,spec.h+1,126);
    body.motion=new Float32Array(4);
    const shade=baseObject(shadow,o.x,o.z,angle,o.y+.036,2,66);
    shade.decal=shade.flat=true;
    const life={box,spec,o,body,shade,age:0,tilt:0,rest:0,bounces:0,
      u:-nx,v:-nz,omega:spec.hinge?min(4.6,.41+.84*power/spec.h):1.2+.39*power,
      vx:-nx*power*(spec.throw||0),vz:-nz*power*(spec.throw||0),vy:spec.hinge?0:min(4.4,.82+.24*power),
      x:o.x,z:o.z,y:o.y+spec.h*.5};
    if(spec.hinge){
      // The arm of a streetlamp can touch down before the post itself.
      // Find the first contact of the raised trim with the pavement, then
      // stop earlier if the pole would land against a tree or facade.
      let limit=PI*.5-.012;
      for(let i=0;i<g.n;i+=9){
        const y=g.raw[i+1]+spec.h*.5-.48,z=g.raw[i+2];
        if(y<spec.h*.21||z<=0)continue;
        const d=hypot(y,z),height=ground(o.x+d*life.u,o.z+d*life.v)-o.y;
        limit=min(limit,atan2(y,z)-Math.asin(clamp(height/d,-.33,.33)));
      }
      life.limit=max(.072,limit);
    }
    if(box.fixture==='hydrant'){
      life.valve=baseObject(stub,o.x,o.z,0,o.y,.38,84);
      life.stream=baseObject(new Geometry(4940),o.x,o.z,0,o.y,6,114);
      life.stream.g.dynamic=life.stream.decal=true;
      life.pressure=life.radius=0;life.until=28;life.next=0;sprays.push(life);
    }
    world.disable(box);active.set(box,life);
    hit.deltaA=dv;
    const strength=dv+(spec.hinge?1.64:.88);
    if(strength>=1.9)impact(strength,null,false,hit);
    else sound.roadKnock?.(.72,Math.sign(arm),false);
    if(box.fixture==='bin')scatter(life,8);
    if(box.fixture==='lamp'||box.fixture==='lantern')scatter(life,10,true);
    return true;
  }

  function scatter(q,count,sparks=false){
    q.scraps=[];
    for(let i=0;i<count;i++){
      const a=random()*TAU,k=2+random()*(sparks?5.9:3.6);
      const shade=sparks?'!#ffcb78':['#efe3ce','#d28246','#b8d5d6','#ede4a9','#def4da'][i%5];
      q.scraps.push({x:q.x,z:q.z,y:q.o.y+.58,vx:sin(a)*k+q.vx*.48,vz:cos(a)*k+q.vz*.48,
        vy:1.16+random()*(sparks?4.2:3.04),roll:a,spin:random()*14-7,shade,sparks,life:sparks?.33+random()*.51:7+random()*3.4});
    }
    const o=baseObject(new Geometry(count*12),q.x,q.z,0,0,21,77);
    o.g.dynamic=o.flat=true;q.paper=o;
  }
  function debris(q,dt){
    for(let p of q.scraps){
      p.life-=dt;
      if(p.life<=0||p.rest)continue;
      p.vy-=dt*(p.sparks?9.81:4.16);p.roll+=dt*p.spin;
      p.vx*=1-dt*.9;p.vz*=1-dt*.9;
      p.x+=dt*p.vx;p.z+=dt*p.vz;p.y+=dt*p.vy;
      const floorY=ground(p.x,p.z)+.019;
      if(p.y<floorY){p.y=floorY;p.rest=true;p.roll=0}
    }
    if(q.scraps.every(p=>p.life<=0))q.scraps=q.paper=null;
  }
  function papers(q){
    const g=q.paper.g;g.n=0;
    for(const p of q.scraps){
      if(p.life<=0)continue;
      const x=p.x-q.o.x,z=p.z-q.o.z,r=(p.sparks?.016:.099)*min(1,p.life*4);
      const v=r*sin(p.roll),a=r*cos(p.roll);
      g.quad([x-a,p.y-v,z-r],[x+a,p.y+v,z-r*.8],[x+a,p.y+v,z+r],[x-a,p.y-v,z+r*.64],p.shade);
      if(!p.sparks)g.tri([x-a,p.y-v,z-r],[x-a,p.y-v,z+r*.64],[x-1.34*a,p.y-v+r*.52,z],p.shade);
    }
  }

  function tumble(q,dt,p){
    if(q.rest)return;
    const {spec,o}=q,L=spec.h*.5;
    if(spec.hinge){
      // A hinged post falls around the foot and rebounds at the tip.
      q.omega+=dt*1.5*9.81/spec.h*sin(q.tilt);
      const prev=q.tilt;
      q.tilt=clamp(q.tilt+q.omega*dt,0,q.limit);
      if(q.omega>0)for(let length=spec.h;length>.52;length-=.484){
        const reach=length*sin(q.tilt);
        const x=o.x+reach*q.u,z=o.z+reach*q.v;
        if(!world.clear(x,z,.111,o.y+length*cos(q.tilt),true)){
          q.tilt=q.limit=prev;break;
        }
      }
      if(q.tilt>=q.limit&&q.omega>0){
        q.omega*=-.224;
        if(q.bounces++===0&&range2D(p,q)<29)sound.roadKnock?.(.91,0,false);
        if(abs(q.omega)<.209||q.bounces>4||q.limit<1.31)q.rest=1;
      }
      q.x=o.x+L*sin(q.tilt)*q.u;q.z=o.z+L*sin(q.tilt)*q.v;
      q.y=o.y+L*cos(q.tilt)+.06;
    }else{
      // Short objects rotate around the centre until an end or the rim
      // touches down. The ground impulse also changes angular velocity.
      q.vy-=9.81*dt;q.y+=q.vy*dt;
      const x=q.x+q.vx*dt,z=q.z+q.vz*dt;
      if(world.clear(x,z,spec.r*.73,q.y-L*.63,true)){q.x=x;q.z=z}
      else{q.vx*=-.25;q.vz*=-.25}
      q.tilt+=q.omega*dt;
      const a=sin(q.tilt),b=cos(q.tilt);
      const support=abs(b)*L+abs(a)*spec.r;
      const height=ground(q.x,q.z)+support;
      if(q.y<height){
        const lever=Math.sign(b)*a*L-Math.sign(a)*b*spec.r;
        const invI=3/(L*L+spec.r*spec.r);
        const down=max(0,-q.vy-lever*q.omega);
        const impulse=down*(down>1.06?1.25:1)/(1+lever*lever*invI);
        q.y=height;q.vy+=impulse;
        q.omega=(q.omega+lever*impulse*invI)*.944;
        const k=max(0,1-.39*impulse/max(.001,hypot(q.vx,q.vz)));
        q.vx*=k;q.vz*=k;
        if(down>2.4&&q.bounces++<2&&range2D(p,q)<18)sound.roadKnock?.(min(.83,down*.133),0,false);
        if(abs(q.vy)+abs(q.omega)+hypot(q.vx,q.vz)<.244||q.age>5.7){
          q.rest=1;
          q.tilt=round(q.tilt/(PI*.5))*PI*.5;
          q.y=ground(q.x,q.z)+(abs(cos(q.tilt))>.5?L:spec.r);
        }
      }
    }
  }

  function hydraulic(q,dt,p){
    const open=q.age<q.until;
    q.pressure=approach(q.pressure,open?1:0,open?7.5:4.6,dt);
    if(!open&&q.pressure<.005)q.pressure=0;
    q.radius=approach(q.radius,open?4.62:0,open?.49:.093,dt);
    if(!open&&q.radius<.06)q.radius=0;
    q.next-=dt;
    if(q.next<=0&&q.pressure>.056&&range2D(q.o,p)<49){
      q.next=.033;
      const a=random()*TAU;
      for(let i=0;i<2;i++){
        const k=random()*(i?2.84:1.81),v=sqrt(q.pressure)*(i?3.6+random()*4.8:9.23+random()*1.29);
        fx.particle(q.o.x,q.o.y+.18,q.o.z,sin(a)*k+.21,v,cos(a)*k,-9.81,.094+random()*.185,
          2*v/9.81,[.8,.93,1,.55]);
      }
    }
  }
  let soundLevel=0;
  function step(dt,p){
    soundLevel=0;pools.fill(0);
    let a=0;
    for(const [box,q] of active){
      q.age+=dt;
      if(q.scraps)debris(q,dt);
      tumble(q,dt,p);
      if(q.stream){
        hydraulic(q,dt,p);
        const distance=range2D(q.o,p);
        soundLevel=max(soundLevel,q.pressure*clamp(1-distance/22));
        if(q.radius>.07&&a<8&&distance<66){
          pools.set([box.x,box.z,q.radius,clamp(q.radius*.63)],a);a+=4;
        }
      }
      if(q.age<62||range2D(p,q.o)<126||range2D(p,q)<126)continue;
      if(s.roster.some(c=>range2D(c,q.o)<3.7)||s.crowd.some(w=>range2D(w,q.o)<1.54))continue;
      active.delete(box);world.disable(box,false);
      if(q.stream)sprays.splice(sprays.indexOf(q),1);
    }
  }
  function wetAt(x,z){
    let wet=s.wet;
    if(sprays.length)for(const q of sprays){
      if(q.radius>0&&abs(q.o.x-x)<q.radius&&abs(q.o.z-z)<q.radius)
        wet=max(wet,clamp((q.radius-hypot(q.o.x-x,q.o.z-z))*1.31));
    }
    return wet;
  }
  function valve(p){
    if(!p||p.swim||p.airborne||p.reaction||s.ride)return null;
    return sprays.find(q=>q.age<q.until&&range2D(p,q.o)<2.07)||null;
  }
  function turnOff(p){
    const q=valve(p);
    if(!q)return false;
    q.until=q.age;sound.cue?.('arrive');notify('Water shut off');
    p.yaw=headingTo(p,q.o);p.valveTime=.96;return true;
  }
  function draw(out,p){
    if(!active.size)return;
    const omit=[];
    for(const q of active.values()){
      const {body,box,shade}=q;
      body.x=q.x;body.y=q.y-.48;body.z=q.z;body.motion[2]=q.tilt;
      out[box.index]=body;
      if(box.partner!==undefined)omit.push(box.partner);
      if(!q.spec.hinge){
        shade.x=q.x;shade.z=q.z;shade.y=ground(q.x,q.z)+.039;
        shade.alpha=.74*clamp(1.63-q.y+shade.y);
        out.push(shade);
      }
      if(q.paper&&range2D(q.o,p)<77){papers(q);out.push(q.paper)}
      if(q.stream){
        out.push(q.valve);
        if(q.pressure>.032&&range2D(q.o,p)<121){
          sprayMesh(q.stream,q.pressure,q.age);out.push(q.stream);
        }
      }
    }
    for(let i of omit.sort((a,b)=>b-a))out.splice(i,1);
  }
  // Closed events have their own street state. A geyser should be at
  // exactly the same pressure when the driver returns to free roam.
  function exchange(saved=null){
    const previous={items:[...active],pools:pools.slice(),level:soundLevel};
    for(const box of active.keys())world.disable(box,false);
    active.clear();sprays.length=0;
    if(saved){
      for(const [box,q] of saved.items){
        active.set(box,q);world.disable(box);
        if(q.stream)sprays.push(q);
      }
      pools.set(saved.pools);soundLevel=saved.level;
    }else{pools.fill(0);soundLevel=0}
    return previous;
  }
  return {step,draw,breakFixture,active,wetAt,valve,turnOff,pools,exchange,get soundLevel(){return soundLevel}};
}
