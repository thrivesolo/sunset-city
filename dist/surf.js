'use strict';
// Five beach breaks, one for each of the existing board racks. Pick a
// direction that leaves room for a clean natural line past the moorings.
// Rack z, takeoff x/z, peel direction, velocity, height.
const breaks=[
  [-233,94,-221, 1,3.59,1.96,'North Dunes'],
  [-49,80,-34,-1,3.24,1.72,'Pier South'],
  [78,77,99,1,3.31,1.81,'Mirage'],
  [214,96,219,-1,3.94,2.22,'South Cut'],
  [339,91,358,-1,3.55,2.08,'Last Light']
].map(([rack,x,z,dir,c,height,name],id)=>({rack,x,z,dir,c,height,name,id}));
const surfCount=p=>breaks.reduce((n,b)=>n+((p.breaks>>b.id)&1),0);
function waveOffset(x,z,w){
  const a=z-w[1];
  return x-w[0]+a*w[2]+.00104*a*a;
}
function surfHeight(x,z,w){
  if(!w[3])return 0;
  const u=waveOffset(x,z,w);
  const k=u<0?.205:.064;
  const amplitude=w[3]*ease01((68-abs(z-w[1]))/21)*ease01((x-49)/6);
  return amplitude/(1+k*u*u);
}
function boardClub(s,sound,notify,fx){
  function near(p){
    return abs(p.x-27.977)<2.81&&breaks.some(b=>abs(p.z-b.rack)<3.708);
  }
  function launch(v,p){
    const b=v.beach;
    const start=[0,6,-6,13,-13,19,-19].map(d=>({x:b.x,z:b.z+d}))
      .find(q=>s.boats.every(o=>range2D(q,o)>o.spec.length+6.5));
    if(!start){v.leave=true;v.exit='The break is busy';return}
    Object.assign(p,{x:start.x,z:start.z,yaw:-PI/2,club:true,surf:true,speed:0,pace:0,phase:0});
    Object.assign(v,{phase:'ready',time:0,pressed:false,lean:0,arc:0,paddle:0,charge:0,lift:0,
      wave:[p.x+9.43,p.z,b.dir*.057,0],track:b.dir,paid:0,yaw:p.yaw+.68*b.dir,side:b.dir,heading:0,
      clip:0,rise:0,sharp:0,pump:0,flair:0,chain:0,distance:0,score:0,combo:0,fade:0,
      roll:0,pitch:0,record:false,rail:0,pop:0,balance:0,tip:'',spark:0});
    s.offset=s.tilt=0;
    stance(v,p,1);
  }
  function start(p){
    const beach=breaks.find(b=>abs(p.z-b.rack)<3.708);
    const v={beach,origin:{x:p.x,y:p.y,z:p.z},leaveLabel:'Return board',exit:'Board returned',
      best:s.profile.surfBest,view:0,completed:surfCount(s.profile)};
    launch(v,p);sound.step?.('swim',false);
    return v;
  }
  function leave(v,p){
    Object.assign(p,v.origin,{yaw:PI/2,club:false,surf:false,swim:false});
    s.offset=s.tilt=0;
  }
  function action(v,p,key){
    if(key==='KeyC'){v.view=(v.view+1)%3;s.offset=s.tilt=0}
    if(key==='KeyX')launch(v,p);
  }
  function end(v,p,message,success=false){
    v.phase='end';v.finish=message;v.success=success;v.time=0;
    if(success)v.score+=175;
    v.score=round(v.score);v.record=v.score>v.best;
    v.best=s.profile.surfBest=max(v.score,v.best);
    s.profile.surfLong=max(s.profile.surfLong,v.distance);
    if(success){s.profile.surfRides++;s.profile.breaks|=1<<v.beach.id}
    s.skill.dirty=true;
    const n=surfCount(s.profile);
    if(n===5&&v.completed<5)notify('All five breaks  ·  Sunset deck unlocked');
    v.completed=n;
    sound.cue?.(success?'best':'gate');sound.step?.('swim',true);
    for(let i=0;i<21;i++)spray(v,p,1.7,i);
  }
  function spray(v,p,flow,i){
    const sn=sin(p.yaw),cs=cos(p.yaw),a=sin(i*2.36),side=i%2?1:-1;
    const u=.271*side,z=.52+.392*a,d=(1.94+1.18*cos(i*3.48))*flow;
    fx.particle(p.x+cs*u-sn*z,p.y+.094,p.z+sn*u+cs*z,
      cs*side*d+.36*sn*p.speed,(1.57+.65*a)*flow,sn*side*d-.36*cs*p.speed,-9.21,
      .112+.179*flow,.34+.14*a,[.883,.97,.99,.327*flow]);
  }
  function stance(v,p,dt){
    const sn=sin(p.yaw),cs=cos(p.yaw);
    function height(l,d){
      const x=p.x+sn*l+cs*d,z=p.z-cs*l+sn*d;
      return -.42+swell(x,z,s.elapsed,s.rain)+surfHeight(x,z,v.wave);
    }
    // Sample both rails and the ends. An abrupt change in water level
    // pitches the nose first, with the rear foot acting as the pivot.
    const bow=height(.784,0),tail=height(-.784,0),left=height(0,-.274),right=height(0,.274);
    const water=max((bow+tail)*.5,(left+right)*.5);
    const surf=v.phase==='ride'?1:0;
    const pitch=Math.atan((bow-tail)/1.568)+.026+v.pump*.091;
    const roll=Math.atan((right-left)/.548)-v.lean*.283*surf;
    v.pitch=approach(v.pitch,clamp(pitch,-.548,.514),16,dt);
    v.roll=approach(v.roll,clamp(roll,-.627,.627),13,dt);
    p.y=water+.071+.073*abs(v.roll)+.016*surf;
    v.track=approach(v.track,v.side,2.556,dt);
    v.yaw=smoothTurn(v.yaw,p.yaw+(v.phase==='ride'?.29:.68)*v.side,3.746,dt);
    p.phase=(p.phase+dt*(v.phase==='paddle'?6.59:1.37))%TAU;
  }
  function step(v,p,dt,input){
    const {steer,gas,brake,handbrake}=input;
    const b=v.beach,w=v.wave,pressed=handbrake&&!v.pressed;
    v.pressed=handbrake;v.time+=dt;v.fade=max(0,v.fade-dt);
    if(v.phase==='end'){
      w[0]-=dt*b.c;w[3]=max(0,w[3]-dt*2.71);
      p.speed=approach(p.speed,0,6.7,dt);
      v.rise=approach(v.rise,0,5.4,dt);v.lean=approach(v.lean,0,4,dt);
      if(pressed&&v.time>.49){launch(v,p);v.phase='paddle';v.pressed=true}
      stance(v,p,dt);
      return;
    }
    if(v.phase==='ready'){
      if(handbrake||gas>.32){
        v.phase='paddle';v.time=0;v.charge=0;sound.cue?.('count');
        if(abs(steer)>.35)v.side=Math.sign(steer);
      }else{stance(v,p,dt);return}
    }
    w[0]-=dt*b.c;
    w[3]=b.height*(1+.106*s.rain)*(v.phase==='ride'?1:ease01(v.time/1.45))*ease01((w[0]-48)/6);
    const u=waveOffset(p.x,p.z,w);
    v.offset=u;
    if(v.phase==='paddle'){
      const paddle=handbrake||gas>.27;
      v.charge=clamp(v.charge+(paddle?dt*.758:-dt*.526));
      p.speed=approach(p.speed,.26+v.charge*1.166,3.7,dt);
      if(abs(steer)>.39)v.side=Math.sign(steer);
      p.yaw=smoothTurn(p.yaw,-PI/2+.18*v.side,4,dt);
      v.clip=max(0,v.clip-dt);
      // Holding through the catch is a reliable beginner line. A separate
      // press on the rising face earns a cleaner, faster takeoff.
      if(pressed&&u> -3.72&&u< -.96)v.clip=.741;
      if(u>=-2.24&&u<-.447&&v.charge>.437){
        v.phase='ride';v.heading=.29*v.side;v.time=0;
        v.pop=v.clip>0?1:0;
        v.score=v.pop?160:70;v.tip=v.pop?'Clean takeoff':'Up on the face';v.fade=1.214;
        p.speed=b.c+.36+v.pop*.414;
        sound.cue?.('gate');
      }else if(u>-.441){end(v,p,'Missed the wave');return}
    }else{
      v.rise=ease01(v.time/.534);
      v.lean=approach(v.lean,steer,5.242,dt);
      v.pump=max(0,v.pump-dt*2.097);
      if(pressed&&v.pump===0&&v.rise>.873){
        v.pump=1;
        const good=u> -3.324&&u< -1.095;
        p.speed=min(8.12,p.speed+(good?1.368:.351));
        v.tip=good?'Pump  +30':'Pump on the face';v.fade=.591;
        if(good)v.score+=30;
      }
      // Steer through an arc. Releasing the rail gradually trims across
      // the face, using a little more angle when outrunning the pocket.
      if(abs(steer)>.13){
        v.heading=clamp(v.heading+dt*v.lean*(1.777+.061*p.speed),-1.477,1.477);
        if(abs(v.heading)>.292)v.side=Math.sign(v.heading);
      }else{
        const trim=clamp(.872-(u+2.265)*.228,.428,1.242);
        v.heading=approach(v.heading,v.side*trim,2.126,dt);
      }
      p.yaw=-PI/2+v.heading;
      const along=cos(v.heading);
      const slope=(surfHeight(p.x+.38,p.z,w)-surfHeight(p.x-.38,p.z,w))/.76;
      const pull=9.81*slope*along+1.667+gas*.802-brake*5.776;
      const drag=.1108*p.speed*p.speed+.49*abs(v.lean);
      p.speed=clamp(p.speed+(pull-drag)*dt,0,8.86);
      v.distance+=p.speed*dt;
      const rail=Math.sign(v.lean);
      if(abs(v.lean)>.419&&rail&&v.rise>.65){
        if(v.rail!==rail){v.arc=0;v.rail=rail}
        v.arc+=dt*abs(v.lean);
        if(v.arc>.394&&v.arc<2&&!v.paid&&abs(v.heading)<1.397){
          v.chain++;v.paid=rail;v.combo=min(5,v.chain);
          v.score+=v.combo*65;v.tip='Carve  ×'+v.combo;v.fade=.933;sound.cue?.('bank');
        }
        if(v.paid!==rail)v.paid=0;
      }else v.arc=0;
      v.balance=clamp(1-abs(u+2.12)/3.16);
      v.score+=dt*p.speed*(6.63+6.36*v.balance);
      if(p.x<52.293||p.x<54.85&&u>=-.071){end(v,p,'Rode to shore',true);return}
      if(u>-.084||p.speed<.85||abs(p.z-w[1])>61.5){end(v,p,'Over the back');return}
      if(u< -6.662){end(v,p,'Lost the wave');return}
    }
    const x=p.x+p.speed*dt*sin(p.yaw),z=p.z-p.speed*dt*cos(p.yaw);
    if(land(x,z)||s.boats.some(o=>abs(o.x-x)<10&&abs(o.z-z)<10&&overlapsHull(o,x,z,1.526))){
      end(v,p,'Pulled up clear');return;
    }
    p.x=x;p.z=z;
    stance(v,p,dt);
    if(v.phase==='ride'&&p.speed>2&&v.spark++%2===0)
      spray(v,p,.456+.086*p.speed+.37*abs(v.lean),v.spark>>1);
  }
  function camera(v,p,aspect,photo){
    const wide=clamp((1.424-aspect)*.81),eye=v.view===2&&!photo;
    const height=.36+.471*v.rise,subject=[p.x,p.y+height,p.z];
    const angle=v.view===1?-PI/2-1.447*v.track:v.yaw;
    const yaw=photo?photo.yaw:eye?p.yaw+s.offset:angle+s.offset;
    const dist=eye?0:photo?photo.distance:4.823+wide*1.121;
    const tilt=photo?photo.tilt:eye?-.236+s.tilt:-.313+s.tilt+.061*v.rise;
    const x=p.x-dist*sin(yaw),z=p.z+dist*cos(yaw);
    const floor=-.42+swell(x,z,s.elapsed,s.rain)+surfHeight(x,z,v.wave);
    const y=eye?p.y+.679+.783*v.rise:
      max(floor+.592,p.y+height-dist*Math.tan(clamp(tilt,-1.17,.81))+(photo?photo.height:0));
    return {subject,pos:[x,y,z],yaw,pitch:eye?tilt:atan2(p.y+height-y,dist),
      fov:photo?photo.fov:(eye?1.247:1.033)+wide*.196,speed:photo?0:p.speed,hideSubject:eye,
      roll:eye&&!s.reduceMotion?.339*v.roll:0,breaker:v.wave};
  }
  return {near,start,leave,action,step,camera,name:'Swift 74',kind:'surf',label:'Rent a surfboard'};
}

function surfRider(v,p,out,human,getG,hidden){
  const special=v.completed===5;
  const deck=getG('Swift 74 '+special,g=>sculpture(g,swiftModel.deck,
    special?{'#e44830':'#db3688','#ffbe28':'#6fe3eb','#036e79':'#532768'}:{}));
  const board=baseObject(deck,p.x,p.z,-p.yaw,p.y,1.461,124);
  board.motion=[0,0,v.pitch,v.roll];
  out.push(board);
  if(hidden)return;
  const rider=Object.assign(Object.create(p),{perch:true,boardRise:v.rise,rail:v.lean});
  human(rider,0,p.yaw,p.phase,1,p.y+.068,'surf');
  out.at(-1).motion=board.motion;
}
