'use strict';
function roadEffects(){
  const random=rng(82731),stamps=[],particles=[];
  const mark=new Geometry(),foot=new Geometry();
  mark.plane(0,0,.252,1.02,0,'-#0d0f16');
  foot.plane(0,0,.155,.32,0,'_#775137');
  let lastMark=null,lastStep=-1,emit=0,travel=0;
  function decal(g,x,z,yaw,life){
    let o=baseObject(g,x,z,-yaw,ground(x,z)+.049,1.15,57);
    o.decal=o.flat=true;o.life=o.maxLife=life;
    stamps.push(o);
    if(stamps.length>124)stamps.shift();
  }
  function particle(x,y,z,vx,vy,vz,gravity,radius,ttl,color){
    if(particles.length<145)particles.push({x,y,z,vx,vy,vz,gravity,radius,ttl,life:ttl,color});
  }
  function hit(c,force,landed=false){
    const f=sin(c.yaw),g=-cos(c.yaw);
    for(let i=0;i<min(26,force);i++){
      const side=random()-.5;
      const t=landed?-1.3:2.145;
      particle(c.x+f*t+g*side,c.y+.245,c.z+g*t-f*side,
        f*random()*3.-g*side*8.,1.+random()*3.44,g*random()*3.+f*side*8.,
        -9.7,.101+random()*.221,.227+random()*.43,[1,.482+random()*.25,.138,1.12]);
    }
  }
  function step(dt,p,state,sound){
    for(let i=stamps.length-1;i>=0;i--){
      const o=stamps[i];o.life-=dt;
      if(o.life<=0)stamps.splice(i,1);
      else o.alpha=min(.78,o.life/3);
    }
    for(let i=particles.length-1;i>=0;i--){
      const q=particles[i];
      q.life-=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;
      q.vy+=q.gravity*dt;q.y+=q.vy*dt;
      if(q.life<0||q.y<-.6)particles.splice(i,1);
    }
    const walk=!p.kind,water=!!(p.swim||p.kind==='boat'),onGround=!p.airborne;
    const slide=(p.slip||0)>.19&&onGround,wet=state.wet>.36;
    const s=abs(p.speed),cs=cos(p.yaw),sn=sin(p.yaw);
    if(!walk&&!water&&slide&&s>3&&p.y<.213){
      if(!lastMark||range2D(lastMark,p)>.7){
        for(let sign of [-1,1]){
          let x=p.x-sn*1.363+sign*.889*cs,z=p.z+cs*1.363+sign*.889*sn;
          decal(mark,x,z,p.yaw-p.drift,wet?4.73:11.51);
        }
        lastMark={x:p.x,z:p.z};
      }
    }else lastMark=null;
    if(walk&&p.pace){
      let stride=floor((p.phase+.32)/PI);
      if(lastStep!==stride&&(water||p.y<=ground(p.x,p.z)+.15)){
        if(!water&&p.x>23.4&&p.y<0){
          const side=stride%2?.116:-.116;
          decal(foot,p.x+cs*side,p.z+sn*side,p.yaw,13);
        }
        if(sound.step)sound.step(water?'swim':roadSurface(p.x,p.z),p.pace===2);
        lastStep=stride;
      }
    }
    emit-=dt;
    if(emit>0||s<.54||!onGround)return;
    const spray=water||wet&&s>12;
    if(!walk&&!spray&&!slide&&p.surface!=='sand')return;
    if(walk&&!water)return;
    emit=water?.035:slide?.025:.061;
    travel=(travel+s*emit)%9;
    for(let sign of [-1,1]){
      const shift=sign*(walk?.302:water?1.88:.921);
      const t=walk?.27:water?5.96:1.54;
      const x=p.x-sn*t+cs*shift,z=p.z+cs*t+sn*shift;
      const v=sign*(.41+random()*(water?3.4:1.44));
      if(spray){
        particle(x,water?-.31:p.y+.13,z,cs*v-sn*s*.074,random()*(walk?.89:2.16),sn*v+cs*s*.074,-3.1,
          (walk?.13:water?.69:.38)+random()*.276,.32+random()*.34,[.669,.772,.793,water?(walk?.17:.32):.18]);
      }else if(slide||p.surface==='sand'){
        particle(x,p.y+.088,z,cs*v,random()*.994+.56,sn*v,-.271,.76+random()*.683,
          .651+random()*.58,p.surface==='sand'?[.793,.569,.316,.36]:[.518,.55,.61,.32]);
      }
    }
  }
  function sprites(){
    const buffer=[];
    for(let q of particles){
      const f=q.life/q.ttl,c=q.color,scale=q.gravity< -5?1:.71+2.31*(1.-f);
      buffer.push([q.x,q.y,q.z,q.radius*scale,c[0],c[1],c[2],c[3]*f]);
    }
    return buffer;
  }
  function clear(){stamps.length=particles.length=0;lastMark=null;lastStep=-1}
  return {step,stamps,hit,sprites,clear};
}


// A short strip of recent bow positions stays in world space. The water
// shader uses it to bend the wash around turns and let it dissipate at rest.
function wakeTrail(){
  const samples=new Float32Array(13*4);
  let owner=null,age=0;
  function bow(p){
    const lead=p.kind==='boat'?(p.speed<-.35?-6.8:5.05):.21;
    return [p.x+lead*sin(p.yaw),p.z-lead*cos(p.yaw)];
  }
  function record(p,dt){
    if(!p.swim&&p.kind!=='boat'){owner=null;return}
    const [x,z]=bow(p);
    if(owner!==p||hypot(x-samples[0],z-samples[1])>7){
      owner=p;age=0;
      for(let i=0;i<samples.length;i+=4)samples.set([x,z,0,0],i);
    }
    age+=dt;
    if(age>=.149){
      samples.copyWithin(4,0,samples.length-4);
      age-=.149;
    }
    samples[0]=x;samples[1]=z;
    samples[2]=clamp(abs(p.speed)/(p.swim?2.5:17));
    samples[3]=0;
    for(let i=4;i<samples.length;i+=4)samples[i+3]=min(1,samples[i+3]+dt*.58);
  }
  function view(p){
    if(!owner)return null;
    const [x,z]=bow(p);
    const trail=samples.slice();
    trail[0]=x;trail[1]=z;
    return {trail,kind:p.swim?2:1};
  }
  return {record,view,clear(){owner=null}};
}
