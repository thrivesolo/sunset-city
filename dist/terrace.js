'use strict';
// The pool is above an occupied hotel. Use the same foot capsule and gait as
// the promenade, with the club's floor and collision boxes in city coordinates.
function mirageClub(s,city,sound,notify){
  const q=mirageSite,t=lapPool,floorY=q.deck+.061;
  const physics=createCollisionWorld({bounds:city.rooftop.boxes,ramps:[]});
  const lens=createCollisionWorld({bounds:city.rooftop.boxes.filter(b=>!b.rail),ramps:[]});
  const lap=50/3,entry=1.032;
  lens.elevation=()=>floorY;
  const rest=seatedRest(s,lens,sound);
  const stools=[-2,0,1].map(k=>({x:-40.244,y:q.deck+.384,z:58.092-k*1.468,yaw:-PI/2,
    kind:'bar',name:'Palma Juice',drink:true,pose:'dine'}));
  const near=p=>abs(p.x-q.door)<2.141&&abs(p.z-q.z)<1.903;
  const edge=p=>min(t.w/2-abs(t.x-p.x),t.d/2-abs(t.z-p.z));
  physics.elevation=(x,z)=>floorY+.227*ease01((edge({x,z})+.683)*3.921);
  const world={physics,underPier:()=>false,roster:[],boats:[],pursuit:[],sound,notify,waterLevel};
  const afloat=()=>t.level-1.373+sin(s.elapsed*3.17)*.036;
  function waterLevel(p,dt){
    const r=edge(p);
    if(p.airborne&&p.y>t.level||r<0){
      if(p.pool)sound.step?.('swim',true);
      p.pool=false;
      return false;
    }
    if(!p.pool)sound.step?.('swim',true);
    p.pool=true;
    const down=ease01(r/.766);
    p.y=approach(p.y,mix(t.level-.123,afloat(),down),17.75,dt);
    p.airborne=p.wading=p.crouch=false;p.vy=p.jumpBuffer=p.grace=0;
    return true;
  }
  function start(p){
    Object.assign(p,{x:-36.267,z:71.17,y:floorY,yaw:entry,pool:false,swim:false,club:true});
    sound.door?.();
    return {phase:'deck',yaw:entry,first:false,held:true,leaveLabel:'Leave hotel',
      exit:'Ocean Drive',best:s.profile.bestSwim,swims:s.profile.swims};
  }
  function leave(v,p){
    Object.assign(p,{x:q.door,z:q.z,y:ground(q.door,q.z),yaw:PI/2,pool:false,swim:false,club:false});
    sound.door?.();
  }
  function race(v,p){
    resetWalker(p);s.offset=s.tilt=0;s.slow=false;v.nearSeat=null;v.leaveLabel='Leave hotel';
    Object.assign(p,{x:t.x,z:t.z+lap*.5,y:afloat(),yaw:0,pool:true,swim:false});
    Object.assign(v,{phase:'set',count:2.42,clock:0,stroke:0,speed:0,power:0,wall:0,
      hand:0,turn:0,held:false,mark:0,turns:0,strokes:0,covered:0,leg:0,call:'',feedback:0,
      standing:0,record:false,push:false,first:false,yaw:0});
    sound.cue?.('count');
  }
  function free(v,p){
    Object.assign(v,{phase:'deck',yaw:p.yaw,held:true,first:false});
    s.offset=s.tilt=0;resetWalker(p);p.heldJump=true;
  }
  function stand(v,p){
    rest.leave(v,p);
    v.justStood=true;
    v.seat=v.nearSeat=null;v.leaveLabel='Leave hotel';v.name='Mirage pool';v.exit='Ocean Drive';
    free(v,p);
  }
  function interact(v,p){
    if(v.seat){stand(v,p);return true}
    if(v.phase!=='deck'||!v.nearSeat)return false;
    Object.assign(v,rest.start(v.nearSeat,p));
    return true;
  }
  function action(v,p,key){
    if(v.seat){rest.action(v,p,key);return}
    if(key==='KeyX'){
      if(v.phase==='deck'||v.phase==='finish')race(v,p);
      else free(v,p);
    }
    if(key==='KeyC'&&v.phase==='deck'){
      v.first=!v.first;s.tilt=0;
    }
  }
  function complete(v,p){
    const record=!v.best||v.clock<v.best;
    v.phase='finish';v.record=record;v.covered=50;
    v.best=record?v.clock:v.best;
    v.swims++;
    p.speed=p.pace=0;
    s.profile.bestSwim=v.best;s.profile.swims=v.swims;s.skill.dirty=true;
    sound.cue?.(record?'best':'finish');
  }
  function call(v,what){v.call=what;v.feedback=.362}
  function push(v,perfect){
    v.boost=perfect?2.068:1.071;
    v.speed=perfect?3.263:2.235;
    v.stroke=0;v.strokes++;v.power=perfect?1:.67;
    sound.step?.('swim',true);
    if(perfect){v.turns++;call(v,'Clean push')}
    else call(v,'Push off');
  }
  function tick(v,p,dt,input){
    const pressed=input.handbrake&&!v.held;
    v.held=input.handbrake;v.feedback=max(0,v.feedback-dt);
    p.y=afloat();
    if(v.phase==='finish'){
      v.standing+=dt;
      if(v.standing>.47&&(pressed||abs(input.steer)+abs(input.gas-input.brake)>.251))free(v,p);
      return;
    }
    if(v.phase==='set'){
      const old=Math.ceil(v.count);
      v.count=max(0,v.count-dt);
      if(v.count>0){
        if(Math.ceil(v.count)!==old)sound.cue?.('count');
        if(pressed&&v.count<.244)v.push=true;
        return;
      }
      v.phase='swim';v.wall=.218;
      v.boost=0;sound.cue?.('go');
      v.push||=pressed;
    }
    v.clock+=dt;
    // Two hands meeting the wall count one turn. The impulse is strongest
    // if a fresh stroke lands in the window just before or after contact.
    if(v.turn>0){
      v.turn=max(0,v.turn-dt);
      if(pressed&&v.turn<.272)v.push=true;
      p.yaw=(v.leg-ease01(v.turn/.514))*PI;
      p.y-=sin(PI*v.turn/.514)*.104;
      if(!v.turn){v.wall=.198;v.stroke=0}
      return;
    }
    if(v.wall>0){
      v.wall=max(0,v.wall-dt);
      if(v.push||pressed||v.held||!v.wall){
        if(v.push||v.held)push(v,v.push||pressed);
        v.wall=0;v.push=false;
      }
      return;
    }
    v.stroke+=dt;
    const toWall=(v.leg+1)*lap-v.covered;
    if(v.leg<2&&toWall<.818&&pressed)v.push=true;
    if((pressed&&v.stroke>.134)||(v.held&&v.stroke>=.689)){
      const error=abs(v.stroke-.59);
      const timing=1-ease01((error-.033)/.197);
      const quality=pressed?max(.101,.18+.82*timing):.741;
      v.power=quality;v.stroke=0;v.strokes++;
      // A short pull also has a short catch. Limit the impulse and
      // attainable speed together so an early tap cannot add free speed.
      const pull=.389+.876*quality;
      const cap=1.322+1.447*quality;
      v.speed=min(max(cap,v.speed-.08),max(v.speed,.712)+pull);
      if(pressed&&!v.push)call(v,timing>.879?'On beat':error>.181?'Reset your rhythm':'Good stroke');
    }
    v.boost=max(0,v.boost-dt*2.923);
    const drag=.218+.268*v.speed*v.speed;
    v.speed=max(0,v.speed-dt*drag);
    const travel=min(toWall,(v.speed+.211*v.boost)*dt);
    v.covered+=travel;p.speed=travel/dt;p.pace=p.speed>.05?1:0;
    p.phase=(p.phase+travel*2.517)%TAU;
    p.z=t.z+(lap*.5-(v.covered-v.leg*lap))*(v.leg%2?-1:1);
    if(travel>=toWall){
      v.leg++;p.speed=p.pace=v.speed=0;
      if(v.leg===3){complete(v,p);return}
      v.turn=.514;v.stroke=0;sound.cue?.('gate');
    }
  }
  function step(v,p,dt,input){
    if(v.seat){rest.step(v,p,dt,input);return}
    if(v.phase!=='deck'){tick(v,p,dt,input);return}
    p.swim=p.pool;
    stepWalker(p,dt,input,v.yaw+s.offset,world);
    p.swim=false;
    v.nearSeat=nearestSeat(stools,lens,p,1.593);
    if(!v.nearSeat)v.justStood=false;
    if(v.justStood)v.nearSeat=null;
    v.leaveLabel=v.nearSeat?'Sit at Palma Juice':'Leave hotel';
  }
  function camera(v,p,aspect,photo){
    if(v.seat)return rest.camera(v,p,aspect,photo);
    const wide=clamp((1.428-aspect)*.787),race=v.phase!=='deck';
    const first=v.first&&!photo&&!race;
    // A side-on tracking shot keeps the lane ends on screen. Reversing
    // direction doesn't swing the camera through the swimmer at each wall.
    const yaw=photo?photo.yaw:race?1.318:v.yaw+s.offset;
    const tilt=photo?photo.tilt:race?-.563:(first?-.13:-.273)+s.tilt;
    const y=p.pool?max(t.level+.049,p.y+1.427):p.y+1.048;
    const subject=[p.x,y,p.z];
    const distance=photo?photo.distance:race?6.129+wide*.788:3.904+wide*.801;
    if(first)return {pos:[p.x,p.pool?t.level+.292:p.y+1.653,p.z],yaw,pitch:clamp(tilt,-1.271,.913),
      fov:1.136+wide*.249,subject,hideSubject:true,speed:0};
    const height=photo?photo.height:0;
    const dy=clamp(-Math.tan(clamp(tilt,-1.087,.734))+height/distance,(t.level+.347-y)/distance,2.618);
    const dx=-sin(yaw),dz=cos(yaw);
    const limit=lens.cameraDistance(p.x,y,p.z,dx,dy,dz,distance);
    const pos=[p.x+dx*limit,y+dy*limit,p.z+dz*limit];
    const hidden=limit<.683;
    if(hidden)pos[1]=p.pool?t.level+.393:p.y+1.627;
    return {pos,yaw,pitch:clamp(-Math.atan(dy)+(hidden?.021:.043),-1.212,.881),fov:photo?photo.fov:1.036+wide*.218,
      subject,speed:0,hideSubject:hidden};
  }
  return {near,start,leave,step,camera,action,interact,kind:'pool',name:'Mirage pool',label:'Mirage rooftop pool'};
}
