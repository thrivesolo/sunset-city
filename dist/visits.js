'use strict';
// Walk-up activities own the actor and camera for the length of a visit.
// A route, car pin and the time of day survive entry and exit.
function localVisits(state,city,physics,sound,notify,closest,fx){
  const locations=[boardClub(state,sound,notify,fx),heliStand(state,notify),lightTour(state,sound,notify),mirageClub(state,city,sound,notify),
    arcadeVisit(state,city,sound),jukePlayer(state,city,sound,notify),takeSeat(state,city,physics,sound,closest)];
  let place;
  function near(){
    const p=state.ped;
    if(!p||p.reaction||p.swim||state.heat||state.call||p.airborne||p.perch||state.ride||state.fishing||state.visit)return;
    // Let a rider recover a dropped motorcycle even at a doorway.
    const bike=state.parked?.vehicle;
    if(bike?.tip&&hypot(p.x-bike.x,p.z-bike.z)<2.84&&closest()===bike)return;
    return locations.find(q=>q.near(p));
  }
  function start(candidate){
    place=candidate;
    const p=state.ped;
    resetWalker(p);state.receipt=null;
    state.visit={kind:place.kind,name:place.name,...place.start(p)};
  }
  function leave(quiet=false){
    const p=state.ped,v=state.visit;
    if(!v)return;
    place.leave(v,p);
    resetWalker(p);state.visit=null;
    if(!quiet)notify(v.exit||'Back outside');
    place=null;
  }
  function step(dt,input){place.step(state.visit,state.ped,dt,input)}
  function interact(){return place.interact?.(state.visit,state.ped)}
  function action(key){return place.action(state.visit,state.ped,key)}
  function camera(p,aspect,photo,k){return place.camera(state.visit,p,aspect,photo,k)}
  return {near,start,leave,step,interact,action,camera};
}

const lookouts=[
  {name:'Sundial Wheel',x:82,y:23.11,z:-76},
  {name:'Marina Tower',x:-4,y:90.81,z:-405},
  {name:'Bell buoy 8',x:183.5,y:2.417,z:-274.7}
];
const bell=lookouts[2];
const lookoutCount=log=>lookouts.reduce((n,_,i)=>n+((log.lookouts>>i)&1),0);
function lightTour(s,sound,notify){
  const q=gannet,stair=TAU/q.turn,top=q.steps,roof=top+7;
  function near(p){return abs(p.z-q.z)<2.181&&abs(p.x-q.door)<2.325}
  function start(p){
    const v={progress:-15,phase:'entry',speed:0,scope:false,angle:0,returning:false,step:0,
      target:null,focus:0,scanned:0,heading:0,delta:0,eye:0,skipHeld:false,
      pitch:0,located:false,yaw:PI/2,exit:'Gannet Point'};
    locate(v,p);
    sound.door?.();
    return v;
  }
  function leave(v,p){Object.assign(p,{x:q.door,z:q.z,y:q.y,yaw:-PI/2})}
  function locate(v,p){
    const progress=v.progress,phase=v.phase;
    const height=clamp(progress,0,top)*q.rise;
    const landing=phase==='gallery';
    let x,z,yaw,pitch;
    if(landing){
      yaw=-PI/2-PI/24+v.angle;
      x=3.31*sin(yaw);z=-3.31*cos(yaw);pitch=-.144;
    }else if(progress<0){
      const t=(progress+15)/15;
      x=mix(q.door-q.x,-1.511,t);
      z=.521*ease01(t*2.831)*(1-ease01((t-.737)/.263));
      yaw=PI/2-.99*ease01((t-.529)/.471);
      pitch=mix(-.044,.262,ease01(t));
    }else if(progress<top){
      const a=progress*stair;
      x=-1.511*cos(a);z=-1.511*sin(a);
      yaw=a+.589-1.633*ease01((progress-top+4)/4);
      pitch=.296-.219*ease01((progress-top+5)/5);
    }else{
      const u=(progress-top)/7;
      x=mix(-1.511,-3.31*cos(PI/24),u);z=-.467*sin(PI*u)+3.31*sin(PI/24)*ease01(u);
      yaw=mix(-1.044,-PI/2-PI/24,ease01(u));pitch=mix(.077,-.144,ease01(u));
    }
    const descent=v.speed<0||v.returning;
    // Look along the same helix when walking down it, without a 180
    // degree snap if the player only backs up a step to a window.
    const target=descent&&!landing?PI:0;
    const face=v.heading+nearAngle(v.heading,target);
    v.heading=s.reduceMotion?0:mix(v.heading,face,.044);
    const facing=yaw+v.heading;
    v.yaw=facing;v.pitch=landing?pitch:mix(pitch,-pitch-.112,abs(sin(v.heading*.5)));
    const y=q.y+height;
    p.x=x+q.x;p.z=z+q.z;p.y=y;p.yaw=facing;
    v.eye=y+1.625;
    v.step=round(clamp(progress,0,top));
    v.height=height;
  }
  function gallery(v,p){
    v.phase='gallery';v.progress=roof;v.speed=v.heading=v.angle=0;
    v.returning=false;v.waitStick=true;
    s.offset=s.tilt=0;
    if(!v.located){
      s.profile.visits++;v.located=true;s.skill.dirty=true;
      sound.cue?.('arrive');notify('Gannet Point  ·  Lantern gallery');
    }
    locate(v,p);sight(v,p,0);
  }
  function descend(v){
    v.returning=true;v.scope=false;v.focus=0;
    s.offset=s.tilt=0;
    v.angle=nearAngle(0,v.angle);
  }
  function action(v,p,key){
    if(key==='KeyC'){
      if(v.phase!=='gallery'){gallery(v,p);return true}
      v.scope=!v.scope;v.returning=false;
      v.focus=0;
      if(!v.scope)s.offset=s.tilt=0;
      sound.reel?.('pull');
      return true;
    }
    if(key==='KeyX'){
      if(v.phase==='gallery'&&v.returning)v.returning=false;
      else if(v.phase==='gallery')descend(v);
      else if(v.returning){v.returning=false;v.speed=0}
      else gallery(v,p);
      return true;
    }
    return false;
  }
  function sight(v,p,dt){
    const index=lookouts.findIndex((_,i)=>!(s.profile.lookouts&(1<<i)));
    v.target=lookouts[index];v.scanned=lookoutCount(s.profile);
    if(!v.target){v.focus=v.delta=0;return}
    const k=v.target,d=range2D(p,k);
    const heading=headingTo(p,k);
    v.delta=nearAngle(v.yaw+s.offset,heading);
    v.pitchDelta=atan2(k.y-v.eye,d)-(v.pitch+s.tilt);
    v.aim=hypot(v.delta,v.pitchDelta);
    const enough=abs(nearAngle(v.yaw,heading))<1.346;
    v.turn=nearAngle(v.yaw,heading);
    if(v.scope&&enough&&v.aim<.066)v.focus+=dt*.837;
    else v.focus=max(0,v.focus-1.81*dt);
    if(v.focus>=1){
      s.profile.lookouts|=1<<index;
      v.scanned=lookoutCount(s.profile);s.skill.dirty=true;
      const done=v.scanned===lookouts.length;
      sound.cue?.(done?'best':'bank');
      notify(done?'Keeper’s log complete  ·  Lighthouse Gold unlocked':k.name+'  ·  Logged');
      v.focus=0;v.scope=false;s.offset=s.tilt=0;
    }
  }
  function step(v,p,dt,input){
    const {handbrake,gas,brake,steer,fast}=input;
    if(abs(gas-brake)<.09)v.waitStick=false;
    const vertical=v.waitStick?0:gas-brake;
    const skip=handbrake&&!v.skipHeld;
    v.skipHeld=handbrake;
    if(v.phase==='gallery'){
      if(skip&&v.scope){v.scope=false;v.focus=0;s.offset=s.tilt=0;return}
      if(v.returning){
        if(abs(v.angle)<dt*.971){
          v.phase='stairs';v.angle=0;
        }else v.angle-=Math.sign(v.angle)*dt*.971;
      }else if(v.scope){
        // Sight at low speed near the mark. A held key moves through the
        // centre, so both a short tap and a pressure-sensitive stick work.
        const slow=v.aim<.201?.421:1;
        s.offset=clamp(s.offset+steer*dt*.797*slow,-1.452,1.452);
        s.tilt=clamp(s.tilt+vertical*dt*.669*slow,-.811,.961);
      }else{
        const move=steer*(fast?1.342:.677)*dt;
        v.angle=nearAngle(0,v.angle+move);
        s.tilt=clamp(s.tilt+vertical*dt*.556,-.799,.916);
        if(abs(move)>.0001){s.offset=approach(s.offset,0,8,dt);s.tilt=approach(s.tilt,0,4,dt)}
        if(skip&&!v.returning){v.scope=true;sound.reel?.('pull')}
      }
      locate(v,p);sight(v,p,dt);
      return;
    }
    if(skip){gallery(v,p);return}
    const u=v.progress;
    const desired=v.returning?-1:v.phase==='entry'?1:gas-brake;
    const limit=u<0||u>=top?6.765:fast?7.973:4.115;
    v.speed=approach(v.speed,desired*limit,12.131,dt);
    if(abs(v.speed)<.003)v.speed=0;
    v.progress=clamp(u+v.speed*dt,-15,roof);
    if(v.phase==='entry'&&v.progress>=0)v.phase='stairs';
    if(v.progress>=roof){gallery(v,p);return}
    if(v.progress<=-15&&v.phase==='stairs'){v.leave=true;return}
    if(floor(v.progress)!==floor(u)&&(u>0&&u<top||floor(u)%2===0))
      sound.step?.('metal',fast);
    s.offset=clamp(s.offset+steer*dt*1.44,-1.57,1.57);
    locate(v,p);
  }
  function camera(v,p,aspect,photo){
    let yaw=v.yaw+s.offset,pitch=v.pitch+s.tilt;
    const wide=clamp((1.49-aspect)*.71),zoom=photo?0:v.scope;
    const fov=photo?photo.fov:zoom?.263+wide*.061:1.192+wide*.173;
    const y=v.eye+(s.reduceMotion||v.progress<0||v.progress>top?0:.017*sin(v.progress*PI));
    if(photo){
      yaw=photo.yaw;pitch=photo.tilt;
      if(v.phase==='gallery'){
        const pos=[p.x-sin(yaw)*photo.distance,y+photo.height-photo.distance*sin(pitch),
          p.z+cos(yaw)*photo.distance];
        // Wall and lantern obstruct an orbit on the inside of the ring.
        if(hypot(pos[0]-q.x,pos[2]-q.z)>2.46&&cos(yaw-v.yaw)<.446)
          return {pos,yaw,pitch:atan2(p.y+1.49-pos[1],photo.distance),fov,
            subject:[p.x,p.y+1.128,p.z],hideSubject:false,speed:0};
      }
    }
    return {pos:[p.x,y,p.z],yaw,pitch:clamp(pitch,-1.279,1.11),fov,speed:0,indoor:v.phase!=='gallery',
      subject:[p.x+sin(yaw),y,p.z-cos(yaw)],hideSubject:true};
  }
  return {near,start,leave,action,step,camera,kind:'light',name:q.title,label:'Climb lighthouse'};
}

function bellBuoy(g){
  const red='#d23921',cream='#fff0cb',edge=',#26313d',metal=',#bb904c';
  const pipe=(a,b,u,v,c,n=16)=>g.rod([0,a,0],[0,b,0],u,v,c,n);
  pipe(-1.351,-.491,.486,1.329,edge);pipe(-.491,.379,1.329,1.326,red);
  pipe(.379,.488,1.356,1.358,edge);pipe(.485,.871,1.303,.794,red);
  pipe(.871,1.26,.772,.699,cream);pipe(1.248,1.396,.751,.751,red);
  for(let j=0;j<6;j++){
    const p=(i,y,r)=>[r*sin(i*PI/3),y,r*cos(i*PI/3)];
    g.rod(p(j,1.286,.656),p(j,3.362,.382),.056,.048,red,7);
    g.rod(p(j,1.326,.671),p(j+1,2.292,.556),.034,.032,cream,6);
    g.rod(p(j,2.292,.556),p(j+1,3.324,.384),.034,.032,red,6);
  }
  pipe(2.662,2.718,.611,.613,edge);pipe(3.347,3.462,.598,.59,red);
  pipe(1.859,1.933,.395,.355,metal);pipe(1.933,2.211,.348,.214,metal);
  pipe(2.211,2.344,.219,.177,metal);pipe(2.344,2.689,.054,.056,edge);
  g.ball(0,1.814,0,.071,.101,.071,metal,8,4);
  pipe(3.458,3.996,.274,.176,'!#ff261b');pipe(3.991,4.116,.259,.173,edge);
  for(let a of [0,PI/2,PI,-PI/2])g.label('8',.753*sin(a),1.046,.753*cos(a),.483,.338,a,red,cream);
  g.bulbs=[[0,3.831,0,6.7,1,.171,.057,.961]];
}
